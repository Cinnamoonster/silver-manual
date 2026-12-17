import test from 'node:test'
import assert from 'node:assert/strict'
import { quickPlan, recipeIssues, type Roll, type Snapshot } from '../src/domain'
import { checkedPlan } from '../src/runtime/engine'
import {
  applyPushPull,
  applyTempCompensation,
  buildAgitationCues,
  classifyFilm,
  compileManuscriptToRecipe,
  defaultManuscript,
  describePushPullGuidance,
  effectivePushEi,
  overexposedEi,
  PROCESS_TEMPLATES,
  rankProcessesForFilm,
  resolveManuscriptSteps,
  warningsForSelection,
} from '../src/processLibrary'

function makeRoll(partial: Partial<Roll> = {}): Roll {
  return {
    id: 'roll-1',
    name: 'ILFORD HP5 Plus',
    format: '135',
    articleId: 'pdf-hp5',
    version: 1,
    photo: '',
    fields: { rated: 'ISO 400' },
    updated: '2026-12-17T00:00:00.000Z',
    ...partial,
  }
}

test('classifyFilm distinguishes B&W, C-41, C-41 B&W (XP2), E-6, ECN-2, and K-14', () => {
  const hp5 = classifyFilm(makeRoll())
  assert.equal(hp5.filmClass, 'bw-neg')
  assert.equal(hp5.nominalIso, 400)
  assert.equal(hp5.filmKey, 'hp5')
  assert.equal(hp5.hasRemjet, false)

  const xp2 = classifyFilm(makeRoll({ name: 'ILFORD XP2 SUPER', articleId: 'F007', fields: {} }))
  assert.equal(xp2.filmClass, 'c41-bw')

  const v5207 = classifyFilm(
    makeRoll({ name: 'Kodak VISION3 250D 5207', articleId: 'F001', fields: {} }),
  )
  assert.equal(v5207.filmClass, 'ecn2')
  assert.equal(v5207.hasRemjet, true)

  const velvia = classifyFilm(
    makeRoll({ name: 'FUJICHROME Velvia 50', articleId: 'film-velvia-rvp50', fields: {} }),
  )
  assert.equal(velvia.filmClass, 'e6')
  assert.equal(velvia.nominalIso, 50)

  const k14 = classifyFilm(makeRoll({ name: 'Kodachrome 64', articleId: '', fields: {} }))
  assert.equal(k14.filmClass, 'k14-historic')
})

test('rankProcessesForFilm recommends official process and surfaces high-risk warnings', () => {
  const xp2 = classifyFilm(makeRoll({ name: 'ILFORD XP2 SUPER', articleId: 'F007', fields: {} }))
  const rankedXp2 = rankProcessesForFilm(xp2)
  assert.equal(rankedXp2.defaultTemplateId, 'std-c41')

  const bwTpl = PROCESS_TEMPLATES.find((t) => t.id === 'std-bw-neg')!
  const xp2Warnings = warningsForSelection(xp2, bwTpl, {
    ...defaultManuscript(xp2),
    templateId: 'std-bw-neg',
  })
  assert.ok(xp2Warnings.some((w) => w.id === 'xp2-needs-c41' && w.severity === 'danger'))

  const v5207 = classifyFilm(
    makeRoll({ name: 'Kodak VISION3 250D 5207', articleId: 'F001', fields: {} }),
  )
  const c41Tpl = PROCESS_TEMPLATES.find((t) => t.id === 'std-c41')!
  const remjetWarnings = warningsForSelection(v5207, c41Tpl, {
    ...defaultManuscript(v5207),
    templateId: 'std-c41',
    remjetPrewash: false,
  })
  assert.ok(remjetWarnings.some((w) => w.id === 'remjet-missing' && w.severity === 'danger'))
})

test('push/pull adjusts ONLY the primary developer bath, leaving stop/fix/wash unchanged', () => {
  const roll = makeRoll()
  const profile = classifyFilm(roll)
  const base = defaultManuscript(profile)
  const normal = resolveManuscriptSteps(base, profile)
  const pushed = resolveManuscriptSteps({ ...base, pushStops: 2 }, profile)

  const normalDev = normal.steps.find((s) => s.isPrimaryDev)!
  const pushedDev = pushed.steps.find((s) => s.isPrimaryDev)!
  assert.equal(normalDev.duration_s, 780) // HP5 + D-76 1+1 = 13'00"
  assert.equal(pushedDev.duration_s, 1560) // +2 EV = x2.0 = 26'00"

  const normalFix = normal.steps.find((s) => s.key === 'fix')!
  const pushedFix = pushed.steps.find((s) => s.key === 'fix')!
  assert.equal(normalFix.duration_s, pushedFix.duration_s)
  assert.equal(effectivePushEi(400, 2), 1600)
})

test('applyTempCompensation shortens warmer water and lengthens cooler water around 20C', () => {
  assert.equal(applyTempCompensation(600, 20), 600)
  assert.ok(applyTempCompensation(600, 23) < 600)
  assert.ok(applyTempCompensation(600, 18) > 600)
  assert.equal(applyPushPull(195, 1, { kind: 'seconds-per-stop', pushSec: 30, pullSec: 25 }), 225)
  assert.equal(applyPushPull(195, -1, { kind: 'seconds-per-stop', pushSec: 30, pullSec: 25 }), 170)
})

test('stage-0 toggles and agitation patterns compile into valid Recipe and hash-verified quickPlan', () => {
  const roll = makeRoll({ name: 'Kodak VISION3 250D 5207', articleId: 'F001', fields: { rated: 'ISO 250' } })
  const profile = classifyFilm(roll)
  const ms = {
    ...defaultManuscript(profile),
    templateId: 'comm-ecn2-c41',
    remjetPrewash: true,
    pushStops: 1,
    agitation: 'c41-gentle' as const,
  }
  const recipe = compileManuscriptToRecipe(ms, roll, profile)
  assert.equal(recipeIssues(recipe).length, 0)
  assert.equal(recipe.steps[0]!.name, 'Remjet 碳层脱碳预洗')
  const cdStep = recipe.steps[1]!
  assert.equal(cdStep.duration_s, 225) // 195 + 30s push
  assert.ok(cdStep.cues.length >= 5)
  assert.ok(cdStep.cues.every((c) => c.at_s < cdStep.duration_s!))

  const snap: Snapshot = {
    id: 'snap-1',
    rolls: [roll],
    goal: { process: '交叉冲洗', polarity: '负片', color: '彩色', priority: '' },
    chemicals: [],
    equipment: null,
    recipes: [],
    assertions: [],
  }
  const plan = quickPlan(snap, recipe)
  const verified = checkedPlan(plan)
  assert.equal(verified.resolved_steps.length, recipe.steps.length)
  assert.equal(verified.kind, 'experimental')

  const standCues = buildAgitationCues(3600, 'stand-60m')
  assert.deepEqual(
    standCues.map((c) => c.at_s),
    [60, 1800],
  )
})

test('expired E100VS (ISO 100, shot at EI 25, E-6 pull -2) resolves accurately with clear darkroom guidance', () => {
  const e100vsRoll = makeRoll({
    id: 'roll-e100vs',
    name: 'Kodak E100VS（过期卷）',
    articleId: '',
    fields: { ei: '25' },
  })
  const profile = classifyFilm(e100vsRoll)
  assert.equal(profile.filmClass, 'e6')
  assert.equal(profile.nominalIso, 100)
  assert.equal(overexposedEi(profile.nominalIso, 2), 25)

  const ms = {
    ...defaultManuscript(profile),
    expiredMode: true,
    expiredOverexposeStops: 2,
    expiredStrategy: 'overexpose-and-pull' as const,
    pushStops: -2,
  }
  const resolved = resolveManuscriptSteps(ms, profile)
  assert.equal(resolved.template.id, 'std-e6')
  const firstDev = resolved.steps.find((s) => s.isPrimaryDev)!
  // Standard E-6 1st dev 360s -> -2 stops = 180s (3'00")
  assert.equal(firstDev.duration_s, 180)
  // Color dev stays untouched at 360s
  const colorDev = resolved.steps.find((s) => s.key === 'cd')!
  assert.equal(colorDev.duration_s, 360)

  const guidance = describePushPullGuidance(
    resolved.template,
    profile,
    ms,
    resolved.baseDevInfo.baseSeconds,
    firstDev.duration_s,
  )
  assert.ok(guidance.shootingRule.includes('EI 25'))
  assert.ok(guidance.devEffect.includes("3'00\""))
  assert.ok(guidance.visualEffects.some((x) => x.includes('灰雾')))

  const recipe = compileManuscriptToRecipe(ms, e100vsRoll, profile)
  assert.equal(recipeIssues(recipe).length, 0)
  assert.ok(recipe.title.includes('过期修正'))
  assert.ok(recipe.title.includes('拉冲 -2'))
})

