import { DatabaseSync } from 'node:sqlite'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { SQLiteDatabase } from 'expo-sqlite'
import { Journal } from '../src/storage'
import { draft, drill, hash, localProposal, select } from '../src/domain'
import { apply, createSession, checkedPlan } from '../src/runtime/engine'
import { exampleSnapshot } from './fixture'

function localJournal() {
  const db = new DatabaseSync(':memory:')
  const adapter = {
    execSync: (q: string) => db.exec(q),
    runSync: (q: string, p: string[]) => db.prepare(q).run(...p),
    getAllSync: (q: string, p: string[] = []) => db.prepare(q).all(...p),
    withTransactionSync: (fn: () => void) => {
      db.exec('BEGIN')
      try {
        fn()
        db.exec('COMMIT')
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
    },
  } as unknown as SQLiteDatabase
  return () => new Journal(adapter)
}
test('P0-22 同卷扫描与反相独立，实际处理和原方案保持不变，导出隔离设置', () => {
  const reopen = localJournal(),
    j = reopen(),
    input = exampleSnapshot(),
    plan = drill(input)
  j.put('roll', input.rolls[0], 'roll')
  j.put('plan', plan, plan.run_plan_id)
  const t = { utc: 1100, mono: 100, origin: 'test' }
  let run = createSession(plan, t)
  for (const kind of ['fill_start', 'fill_end', 'drain_start', 'drain_end'] as const) {
    run = apply(run, { kind, version: run.version }, t)
    j.put('run', run, run.id)
  }
  const scans = ['甲', '乙'].map((x) => ({
    settings: '扫描' + x,
    inversion: '反相' + x,
    photo: 'local-' + x,
  }))
  j.put('outcome', { id: run.id, notes: '测试', observation: '未冲片', rating: '仅主观', scans }, run.id)
  j.put('prefs', { mode: 'companion', stars: ['secret-bookmark'] })
  const read = reopen()
  assert.deepEqual(read.read('outcome', run.id)?.scans, scans)
  assert.equal(hash(read.read('run', run.id)), hash(run))
  assert.equal(checkedPlan(read.read('plan', plan.run_plan_id)!).hash, plan.hash)
  assert.deepEqual(read.read('roll', 'roll'), input.rolls[0])
  assert.doesNotMatch(read.exportData(), /secret-bookmark|credential_ref/)
})
test('选定计划与实验版本禁止覆盖，组合写入失败时回滚', () => {
  const j = localJournal()(),
    plan = drill(exampleSnapshot())
  j.put('plan', plan, 'immutable')
  assert.throws(() =>
    j.atomic(() => {
      j.put('prefs', { mode: 'explain', stars: [] })
      j.put('plan', plan, 'immutable')
    }),
  )
  assert.equal(j.read('prefs'), undefined)
})

const now = { utc: 1100, mono: 100, origin: 'test' }
function formalArchive() {
  const input = exampleSnapshot()
  const recipe = input.recipes[0]
  recipe.steps[0].check = '  保留原始空格  '
  const review = draft(input, localProposal(input, recipe), {
    planner_session_id: 'local',
    provider_profile_id: null,
    model_id: null,
  })
  const plan = select(input, review, review)
  const run = createSession(plan, now)
  const outcome = {
    id: run.id,
    notes: '测试',
    observation: '',
    rating: '',
    scans: [{ photo: 'local', settings: '甲', inversion: '乙' }],
  }
  return { input, recipe, review, plan, run, outcome }
}

test('设备和药液预设按类型独立保存、重开与删除', () => {
  const reopen = localJournal()
  const j = reopen()
  const { equipment, chemicals } = exampleSnapshot()
  const chemical = { ...chemicals[0], id: equipment!.id }
  j.put('equipment_preset', equipment!, chemical.id)
  j.put('chemical_preset', chemical, chemical.id)
  const read = reopen()
  assert.deepEqual(read.read('equipment_preset', chemical.id), equipment)
  assert.equal(read.remove('equipment_preset', chemical.id), true)
  assert.equal(read.remove('equipment_preset', chemical.id), false)
  assert.deepEqual(read.all('chemical_preset'), [chemical])
  assert.equal(read.remove('chemical_preset', chemical.id), true)
  assert.deepEqual(reopen().all('chemical_preset'), [])
})

test('只允许删除可变文档和演练，保护版本、审阅、计划与正式记录', () => {
  const j = localJournal()()
  const { input, recipe, review, plan, run, outcome } = formalArchive()
  const practice = createSession(drill(input), now)
  j.put('recipe', recipe, recipe.id)
  j.put('review', { id: 'review', input, draft: review }, 'review')
  j.put('plan', plan, plan.run_plan_id)
  j.put('run', run, run.id)
  j.put('run', practice, practice.id)
  for (const [key, id] of [
    ['recipe', recipe.id],
    ['review', 'review'],
    ['plan', plan.run_plan_id],
  ] as const) {
    assert.throws(() => j.remove(key, id), /不可删除受保护的历史记录/)
    assert.ok(j.read(key, id))
  }
  assert.throws(() => j.remove('run', run.id), /正式冲洗记录受保护，不可删除/)
  assert.equal(j.remove('run', practice.id), true)
  assert.equal(j.remove('run', practice.id), false)
  assert.deepEqual(j.all('run'), [run])
  j.put('roll', input.rolls[0])
  j.put('setup', input)
  j.put('outcome', outcome)
  j.put('prefs', { mode: 'essential', stars: [] })
  j.put('provider', {})
  for (const key of ['roll', 'setup', 'outcome', 'prefs', 'provider'] as const) {
    assert.equal(j.remove(key), true)
    assert.equal(j.remove(key), false)
    assert.equal(j.read(key), undefined)
  }
})

test('七类档案完整往返，重复导入全部跳过，设置和凭据双向隔离', () => {
  const j = localJournal()()
  const { input, recipe, plan, run, outcome } = formalArchive()
  const roll = input.rolls[0]
  j.put('roll', roll, roll.id)
  j.put('roll', { ...roll, id: 'second' }, 'second')
  j.put('recipe', recipe, recipe.id)
  j.put('plan', plan, plan.run_plan_id)
  j.put('run', run, run.id)
  j.put('outcome', outcome, outcome.id)
  j.put('equipment_preset', input.equipment!, input.equipment!.id)
  j.put('chemical_preset', input.chemicals[0], input.chemicals[0].id)
  j.put('prefs', { mode: 'companion', stars: ['secret-bookmark'] })
  j.put('provider', {})
  const raw = j.exportData()
  assert.doesNotMatch(raw, /secret-bookmark|credential_ref|"prefs"|"provider"/)
  const reopen = localJournal()
  const target = reopen()
  const prefs = { mode: 'essential' as const, stars: ['local'] }
  target.put('prefs', prefs)
  target.put('provider', {})
  const injected = JSON.stringify({
    ...JSON.parse(raw),
    prefs: [{ id: 'main', mode: 'explain', stars: [] }],
    provider: [{ id: 'main', credential_ref: 'external' }],
  })
  assert.deepEqual(target.importData(injected), { imported: 8, skipped: 0 })
  assert.deepEqual(reopen().all('prefs'), [prefs])
  assert.deepEqual(reopen().all('provider'), [{}])
  assert.deepEqual(JSON.parse(reopen().exportData()), JSON.parse(raw))
  assert.deepEqual(reopen().read('plan', plan.run_plan_id), plan)
  assert.deepEqual(reopen().read('run', run.id), run)
  assert.deepEqual(reopen().importData(raw), { imported: 0, skipped: 8 })

  j.put('outcome', { ...outcome, notes: '更新' }, outcome.id)
  j.put('equipment_preset', { ...input.equipment!, name: '新设备' }, input.equipment!.id)
  j.put('chemical_preset', { ...input.chemicals[0], lot: '新批次' }, input.chemicals[0].id)
  assert.deepEqual(target.importData(j.exportData()), { imported: 3, skipped: 5 })
  assert.deepEqual(JSON.parse(reopen().exportData()), JSON.parse(j.exportData()))
})

test('本地配方、计划或正式冲洗冲突时，回滚同批新增及覆盖', () => {
  const { input, recipe, plan, run } = formalArchive()
  const source = localJournal()()
  source.put('roll', input.rolls[0], 'roll')
  source.put('recipe', recipe, recipe.id)
  source.put('plan', plan, plan.run_plan_id)
  source.put('run', run, run.id)
  const raw = source.exportData()
  for (const key of ['recipe', 'plan', 'run'] as const) {
    const target = localJournal()()
    target.put('roll', { ...input.rolls[0], name: '本地' }, 'roll')
    if (key === 'recipe') target.put(key, { ...recipe, title: '本地版本' }, recipe.id)
    if (key === 'plan') {
      const { hash: _, ...body } = plan
      body.title = '本地计划'
      target.put(key, { ...body, hash: hash(body) }, plan.run_plan_id)
    }
    if (key === 'run') target.put(key, { ...run, mute: true }, run.id)
    const before = target.exportData()
    const reason = key === 'run' ? /导入记录与本地正式冲洗档案冲突/ : /导入记录与本地不可变档案冲突/
    assert.throws(() => target.importData(raw), reason)
    assert.equal(target.exportData(), before)
  }
})

test('导入允许更新演练与其他可变记录，旧版缺少预设时仍可恢复', () => {
  const j = localJournal()()
  const input = exampleSnapshot()
  input.goal.process = ''
  const run = createSession(drill(input), now)
  const roll = input.rolls[0]
  j.put('run', run, run.id)
  j.put('roll', roll, roll.id)
  const next = apply(run, { kind: 'fill_start', version: run.version }, now)
  const raw = JSON.stringify({
    schema: 'silver-notes/1',
    roll: [{ ...roll, name: '更新' }],
    recipe: [],
    plan: [],
    run: [next],
    outcome: [],
  })
  assert.deepEqual(j.importData(raw), { imported: 2, skipped: 0 })
  assert.deepEqual(j.read('run', run.id), next)
  assert.equal(j.read('roll', roll.id)?.name, '更新')
})

test('独立计划与运行内的快照都校验摘要、选定状态和非空步骤', () => {
  const { plan, run, input } = formalArchive()
  const target = localJournal()()
  const empty = JSON.parse(target.exportData())
  const { hash: _, ...body } = plan
  const unselected = { ...body, status: 'editing' }
  const noSteps = { ...body, resolved_steps: [] }
  for (const invalid of [
    { ...plan, hash: '0'.repeat(64) },
    { ...plan, title: '篡改正文' },
    { ...unselected, hash: hash(unselected) },
    { ...noSteps, hash: hash(noSteps) },
  ]) {
    for (const patch of [{ plan: [invalid] }, { run: [{ ...run, plan: invalid }] }]) {
      assert.throws(() => target.importData(JSON.stringify({ ...empty, roll: input.rolls, ...patch })))
    }
  }
  assert.deepEqual(JSON.parse(target.exportData()), empty)
})

test('拒绝超长、非 JSON 和藏在忽略字段中的危险键', () => {
  const target = localJournal()()
  const raw = target.exportData()
  assert.deepEqual(target.importData(raw.padEnd(5_000_000)), { imported: 0, skipped: 0 })
  assert.throws(() => target.importData(raw.padEnd(5_000_001)), /档案过大/)
  assert.throws(() => target.importData('{'))
  for (const key of ['__proto__', 'constructor', 'prototype']) {
    const bad = { ...JSON.parse(raw), prefs: [{ nested: { [key]: {} } }] }
    assert.throws(() => target.importData(JSON.stringify(bad)), /危险键/)
  }
})
