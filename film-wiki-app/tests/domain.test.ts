import { test } from 'node:test'
import assert from 'node:assert/strict'
import { exampleSnapshot } from './fixture'
import {
  draft,
  localProposal,
  select,
  hash,
  drill,
  JournalExportSchema,
  recipeIssues,
  recipeSkeletons,
} from '../src/domain'
const origin = { planner_session_id: 'local', provider_profile_id: null, model_id: null }
function setup() {
  const i = exampleSnapshot(),
    r = i.recipes[0],
    p = localProposal(i, r)
  return { i, r, p, d: () => draft(i, p, origin) }
}
test('两套四浴骨架只提供结构，未录入参数时逐浴拦截', () => {
  const skeletons = recipeSkeletons()
  assert.deepEqual(
    skeletons.map((s) => s.id),
    ['bw-4bath', 'color-c41-4bath'],
  )
  assert.deepEqual(
    skeletons.map((s) => s.steps.map((step) => step.name)),
    [
      ['显影', '停显', '定影', '水洗'],
      ['彩显', '漂白定影', '水洗', '稳定'],
    ],
  )
  for (const skeleton of skeletons) {
    assert.ok(skeleton.title && skeleton.summary)
    assert.doesNotMatch(JSON.stringify(skeleton), /duration_s|temperature_c|秒|分钟|℃|°C|%/)
    for (const step of skeleton.steps) {
      assert.deepEqual(Object.keys(step).sort(), [
        'agitation',
        'bath',
        'check',
        'completion',
        'end',
        'light',
        'name',
        'start',
      ])
      assert.ok(step.bath && step.light)
      assert.ok(['fill_start', 'fill_end'].includes(step.start))
      assert.ok(['drain_start', 'drain_end'].includes(step.end))
    }
    const { r } = setup()
    r.steps = skeleton.steps.map((step, i) => ({
      ...step,
      step_id: String(i),
      duration_s: null,
      temperature_c: null,
      temperature_point: '测点',
      agitation: '测试',
      check: '测试',
      cues: [],
    }))
    const issues = recipeIssues(r)
    for (const i of r.steps.keys()) {
      const missing = issues.filter(
        (issue) => issue.field_path === 'steps.' + i && issue.severity === 'needs_input',
      )
      assert.ok(missing.some((issue) => issue.message.includes('温度')))
      assert.ok(missing.some((issue) => issue.message.includes('时长')))
    }
  }
  skeletons[0].steps[0].name = '编辑副本'
  assert.equal(recipeSkeletons()[0].steps[0].name, '显影')
})
test('归档 Schema 限制版本、必需数组、记录结构和 ID，剔除设置并兼容旧版', () => {
  const legacy = { schema: 'silver-notes/1', roll: [], recipe: [], plan: [], run: [], outcome: [] }
  const parsed = JournalExportSchema.parse({ ...legacy, prefs: [{}], provider: [{}] })
  assert.deepEqual(parsed, { ...legacy, equipment_preset: [], chemical_preset: [] })
  const { i, r } = setup()
  const plan = drill(i)
  for (const patch of [
    { schema: 'silver-notes/2' },
    { roll: undefined },
    { recipe: {} },
    { plan: null },
    { run: undefined },
    { outcome: undefined },
    { chemical_preset: null },
    { equipment_preset: {} },
    { roll: [{ ...i.rolls[0], id: '  ' }] },
    { recipe: [{ ...r, id: 1 }] },
    { plan: [{ ...plan, run_plan_id: '' }] },
    { outcome: [{ id: 'incomplete' }] },
    { equipment_preset: [{ ...i.equipment, capacity_ml: '3' }] },
    { chemical_preset: [{ ...i.chemicals[0], id: '' }] },
    { roll: [{ ...i.rolls[0], fields: { constructor: 'bad' } }] },
    { ['__proto__']: {} },
  ]) {
    assert.equal(JournalExportSchema.safeParse({ ...legacy, ...patch }).success, false)
  }
  for (const key of Object.keys(parsed).filter((k) => k !== 'schema')) {
    const oversized = { ...legacy, [key]: Array(2001).fill({}) }
    assert.throws(() => JournalExportSchema.parse(oversized), /数组过长/)
  }
})
test('P0-01 选定与变更隔离，禁止冻结已过期审阅', () => {
  const { d, i, r } = setup(),
    a = d(),
    plan = select(i, a, a)
  assert.equal(a.review_state, 'ready_for_review')
  r.steps[0].duration_s = 501
  assert.equal(plan.resolved_steps[0].duration_s, 12)
  const { hash: digest, ...rest } = plan
  assert.equal(hash(rest), digest)
  assert.throws(() => select(i, a, a))
  assert.equal(drill(i).kind, 'drill')
})
test('P0-02 未核验规则、伪造引用、自我批准被拦截', () => {
  const { i, d, p } = setup()
  assert.throws(() => draft(i, { ...p, approved: true }, origin))
  p.parameter_evidence[0].assertion_ids = ['made-up']
  assert.equal(d().review_state, 'blocked')
  p.parameter_evidence[0].assertion_ids = ['recipe']
  p.proposed_changes.push({
    step_id: 'first',
    field_path: 'temperature_c',
    original_value: 1,
    proposed_value: 5,
    unit: '°C',
    reason: '测试',
    basis_type: 'assertion',
    assertion_ids: [],
    rule_version: null,
  })
  assert.equal(d().review_state, 'needs_information')
})
test('P0-03/04/05 复用暗盒、日期及 EI 互不推断，不补偿', () => {
  const { i, d } = setup()
  i.rolls[0].fields = {
    dx: '400',
    candidates: '未知 A 或 B',
    ei: '800',
    compensation: '1',
    repacked: '约2020',
  }
  const a = d(),
    plan = select(i, a, a)
  assert.deepEqual(plan.rolls[0].fields, i.rolls[0].fields)
  assert.equal(plan.resolved_steps[0].duration_s, 12)
  assert.ok(a.validation_report.issues.some((x) => x.code === 'UNKNOWN'))
})
test('P0-20 不能把未知批次同罐、容量不足或含糊稀释比例当成匹配', () => {
  const { i, p, d } = setup()
  i.rolls.push({ ...i.rolls[0], id: 'second', format: '135' })
  p.physical_roll_ids.push('second')
  assert.equal(d().review_state, 'blocked')
  i.rolls.pop()
  p.physical_roll_ids.pop()
  i.chemicals[0].volume_ml = 4
  assert.equal(d().review_state, 'needs_information')
  i.chemicals[0].volume_ml = 2
  i.chemicals[0].dilution = '1:1'
  assert.equal(d().review_state, 'needs_information')
})
test('缺温度、时长与终止规则不能选定', () => {
  const { r, d } = setup()
  const s = r.steps[0]
  s.temperature_c = null
  assert.equal(d().review_state, 'needs_information')
  s.temperature_c = 1
  s.duration_s = null
  s.completion = '到时'
  assert.equal(d().review_state, 'needs_information')
})
test('工艺名相同也不跨正负片或颜色目标执行', () => {
  const { r, d } = setup()
  r.polarity = '负片'
  assert.equal(d().review_state, 'needs_information')
  r.polarity = '未知'
  r.color = '彩色'
  assert.equal(d().review_state, 'needs_information')
})
test('稀释比例语义、手动结束观察与模型事实字段受限', () => {
  const { i, d, r, p } = setup()
  for (const a of ['1.0:1.0', '未知', '1/1', '1+0', '0+5']) {
    i.chemicals[0].dilution = a
    assert.equal(d().review_state, 'needs_information')
  }
  i.chemicals[0].dilution = '1+1'
  assert.equal(d().review_state, 'ready_for_review')
  r.steps[0].duration_s = null
  r.steps[0].completion = '等到时间到了'
  assert.equal(d().review_state, 'needs_information')
  p.known_facts = [{ entity_id: 'roll', field_path: 'photo', assertion_ids: ['recipe'] }]
  assert.equal(d().review_state, 'blocked')
})
