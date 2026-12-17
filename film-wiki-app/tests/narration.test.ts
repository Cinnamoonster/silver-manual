import test from 'node:test'
import assert from 'node:assert/strict'
import { buildOfflineNarration } from '../src/planner/narration'
import { classifyFilm, compileManuscriptToRecipe, defaultManuscript } from '../src/processLibrary'
import { createSession, apply, type Clock } from '../src/runtime/engine'
import { dueCue } from '../src/runtime/voice'
import { quickPlan, type Roll, type Snapshot } from '../src/domain'

const roll: Roll = {
  id: 'r-hp5',
  name: 'ILFORD HP5 Plus',
  format: '135',
  articleId: 'pdf-hp5',
  version: 1,
  photo: '',
  fields: { rated: 'ISO 400' },
  updated: '2026-12-17T00:00:00.000Z',
}

test('buildOfflineNarration generates distinct technician, companion, and minimal scripts for every step', () => {
  const profile = classifyFilm(roll)
  const ms = { ...defaultManuscript(profile), pushStops: 2 }
  const recipe = compileManuscriptToRecipe(ms, roll, profile)

  const tech = buildOfflineNarration({
    filmName: roll.name,
    processTitle: recipe.title,
    isCommunity: false,
    pushStops: 2,
    steps: recipe.steps,
    tone: 'technician',
  })
  const comp = buildOfflineNarration({
    filmName: roll.name,
    processTitle: recipe.title,
    isCommunity: false,
    pushStops: 2,
    steps: recipe.steps,
    tone: 'companion',
  })
  const min = buildOfflineNarration({
    filmName: roll.name,
    processTitle: recipe.title,
    isCommunity: false,
    pushStops: 2,
    steps: recipe.steps,
    tone: 'minimal',
  })

  assert.equal(tech.source, 'offline')
  assert.equal(Object.keys(tech.steps).length, recipe.steps.length)
  assert.notEqual(tech.opening, comp.opening)
  assert.ok(min.opening.length < comp.opening.length)
  assert.ok(comp.steps[recipe.steps[0]!.step_id]!.mid.includes('迫冲'))
})

test('dueCue uses custom narration mid-line when non-critical, while critical cues always take priority', () => {
  const profile = classifyFilm(roll)
  const recipe = compileManuscriptToRecipe(defaultManuscript(profile), roll, profile)
  const snap: Snapshot = {
    id: 'snap-n',
    rolls: [roll],
    goal: { process: '标准冲洗', polarity: '负片', color: '黑白', priority: '' },
    chemicals: [],
    equipment: null,
    recipes: [],
    assertions: [],
  }
  const plan = quickPlan(snap, recipe)
  const narration = buildOfflineNarration({
    filmName: roll.name,
    processTitle: recipe.title,
    isCommunity: false,
    pushStops: 0,
    steps: plan.resolved_steps,
    tone: 'companion',
  })
  const firstStepId = plan.resolved_steps[0]!.step_id
  narration.steps[firstStepId]!.mid = '自定义暗房陪冲中段播报。'

  const c0: Clock = { utc: 1_700_000_000_000, mono: 10_000, origin: 'test' }
  let session = createSession(plan, c0, 'companion')
  session = apply(session, { kind: 'fill_start', version: session.version }, { ...c0, mono: 11_000 })
  session = apply(session, { kind: 'fill_end', version: session.version }, { ...c0, mono: 12_000 })

  // At +3.5s elapsed (phase 2), non-critical narration should use our custom mid-line
  const cueMid = dueCue(session, { ...c0, mono: 14_500 }, narration)
  assert.ok(cueMid)
  assert.equal(cueMid.critical, false)
  assert.equal(cueMid.text, '自定义暗房陪冲中段播报。')

  // At target time, critical cue MUST still fire with critical: true
  const durMs = plan.resolved_steps[0]!.duration_s! * 1000
  const cueDue = dueCue(session, { ...c0, mono: 11_000 + durMs }, narration)
  assert.ok(cueDue)
  assert.equal(cueDue.critical, true)
})
