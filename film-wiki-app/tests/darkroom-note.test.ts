import test from 'node:test'
import assert from 'node:assert/strict'
import { quickPlan, type Roll, type Snapshot } from '../src/domain'
import { apply, createSession, type Clock } from '../src/runtime/engine'
import { classifyFilm, compileManuscriptToRecipe, defaultManuscript } from '../src/processLibrary'
import { buildDarkroomNoteData, buildDarkroomNoteSvg } from '../src/darkroomNote'

test('buildDarkroomNoteData computes planned vs actual bath timing diffs and stamp metadata', () => {
  const roll: Roll = {
    id: 'r-note-1',
    name: 'ILFORD HP5 Plus',
    format: '135',
    articleId: 'pdf-hp5',
    version: 1,
    photo: '',
    fields: { rated: 'ISO 400', ei: '1600' },
    updated: '2026-12-17T00:00:00.000Z',
  }
  const profile = classifyFilm(roll)
  const ms = {
    ...defaultManuscript(profile),
    pushStops: 2,
    photographerNote: '雨夜街拍，迫冲两档保留颗粒质感',
  }
  const recipe = compileManuscriptToRecipe(ms, roll, profile)
  const snap: Snapshot = {
    id: 'snap-note',
    rolls: [roll],
    goal: { process: '推或拉', polarity: '负片', color: '黑白', priority: '' },
    chemicals: [],
    equipment: null,
    recipes: [],
    assertions: [],
  }
  const plan = quickPlan(snap, recipe)
  let t = 10_000
  const tick = (sec: number): Clock => {
    t += sec * 1000
    return { utc: 1_700_000_000_000 + t, mono: t, origin: 'test' }
  }
  let session = createSession(plan, tick(0), 'companion')
  // Step 1 (primary dev): planned 1560s, simulate actual 1572s (+12s late)
  session = apply(session, { kind: 'fill_start', version: session.version }, tick(1))
  session = apply(session, { kind: 'fill_end', version: session.version }, tick(10))
  session = apply(
    session,
    { kind: 'temperature', version: session.version, text: '入罐液温 实测 20.5 °C' },
    tick(20),
  )
  session = apply(session, { kind: 'drain_start', version: session.version }, tick(1542))
  session = apply(session, { kind: 'drain_end', version: session.version }, tick(10))
  // Abort remaining steps for test brevity
  session = apply(session, { kind: 'abort', version: session.version, text: '测试提前结束' }, tick(1))

  const data = buildDarkroomNoteData(
    session,
    {
      id: session.id,
      notes: '第二分钟多倒置一次',
      observation: '反差凌厉，暗部细节保留不错',
      rating: '很满意，下次继续用 D-76 1+1',
      scans: [],
    },
    ms,
  )

  assert.equal(data.rows[0]!.planned_s, 1560)
  assert.equal(data.rows[0]!.actual_s, 1572)
  assert.equal(data.rows[0]!.delta_s, 12)
  assert.equal(data.rows[0]!.status, 'late')
  assert.equal(data.tempLogs.length, 1)
  assert.equal(data.preNote, ms.photographerNote)

  const svg = buildDarkroomNoteSvg(data)
  assert.ok(svg.startsWith('<?xml'))
  assert.ok(svg.includes('SILVER MANUAL'))
  assert.ok(svg.includes('ILFORD HP5 Plus'))
  assert.ok(svg.includes('+12s'))
  assert.ok(svg.includes('反差凌厉'))
})
