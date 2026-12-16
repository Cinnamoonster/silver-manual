import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hash, localProposal } from '../src/domain'
import { DEFAULT_BUDGET, plan, saveProfile, type ProviderCapabilityReport } from '../src/planner'
import { TaskTools } from '../src/planner/tools'
import { exampleSnapshot } from './fixture'

const input = exampleSnapshot()
const recipe = input.recipes[0]
const catalog = { search: () => [], get: () => null, assertions: () => [] }
const origin = { planner_session_id: 'session', provider_profile_id: 'profile', model_id: 'protocol-double' }
function scoped() {
  const tools = new TaskTools(input, catalog, origin)
  let i = 0
  const call = (name: string, args: unknown = {}, call_id = String(i++)) =>
    tools.run({ name, arguments: JSON.stringify(args), call_id })
  return { tools, call }
}
test('planner / 无外部访问、运行权限，拒绝越权实体、类型错误与多余参数', () => {
  const { call } = scoped()
  for (const name of ['fetch', 'start', 'advance', 'read_key', 'exec', 'sql', 'toString', '__proto__']) {
    assert.equal(call(name).error_code, 'UNKNOWN_TOOL')
  }
  assert.equal(call('read_roll_context', { id: 'not-my-roll' }).error_code, 'BAD_ARGUMENTS')
  assert.equal(call('read_recipe_version', { recipe_version_id: 'other' }).error_code, 'NOT_AUTHORIZED')
  assert.equal(call('read_film_revision', { id: 'other' }).error_code, 'NOT_AUTHORIZED')
  assert.equal(call('read_source_assertions', { assertion_ids: ['a:1'] }).error_code, 'NOT_AUTHORIZED')
  assert.equal(call('search_film_catalog', { query: 'A'.repeat(81) }).error_code, 'BAD_ARGUMENTS')
  assert.equal(
    call('propose_plan_draft', { ...localProposal(input, recipe), approved: true }).error_code,
    'BAD_ARGUMENTS',
  )
})
test('planner / 计算依据和条件检查、同一次提交幂等', () => {
  const { tools, call } = scoped()
  const p = localProposal(input, recipe)
  assert.equal(call('propose_plan_draft', p).error_code, 'READ_ROLL_FIRST')
  call('read_roll_context')
  call('read_chemistry_equipment')
  call('read_recipe_version', { recipe_version_id: recipe.id })
  assert.equal(call('propose_plan_draft', p).error_code, 'CHECK_CONDITIONS_FIRST')
  call('check_applicability', { recipe_version_id: recipe.id, input_snapshot_id: input.id })
  const parts = { total_ml: 200, parts: 1, water_parts: 3 }
  p.calculations.push({ ...parts, rule_id: 'dilution-parts-v1', rounding: '0.01 ml', output_ml: 50 })
  assert.equal(call('propose_plan_draft', p).error_code, 'CALCULATE_FIRST')
  assert.equal(call('calculate_dilution', { ...parts, unit: 'l' }).ok, false)
  assert.equal(call('calculate_dilution', parts).ok, true)
  const result = call('propose_plan_draft', p, 'unique')
  assert.equal(result.ok, true)
  assert.deepEqual(call('propose_plan_draft', p, 'unique'), result)
  assert.equal(call('propose_plan_draft', { ...p, explanation: 'new' }, 'unique').error_code, 'REPLAY')
  assert.equal(tools.drafts.length, 1)
  assert.equal(
    call('validate_plan_draft', { plan_draft_id: tools.drafts[0].plan_draft_id, revision: 1 }).ok,
    true,
  )
})

async function setup() {
  const profile = await saveProfile(
    {
      display_name: '本地测试替身',
      model_id: 'double',
      transport_mode: 'trusted_local',
      base_url: 'http://127.0.0.1:59380',
      auth_mode: 'none',
      protocol: 'chat_completions',
      budget_policy: { ...DEFAULT_BUDGET, tools: 2 },
    },
    '',
  )
  const report: ProviderCapabilityReport = {
    report_id: 'test',
    configuration_fingerprint: profile.configuration_fingerprint,
    tested_at: 'today',
    probe_method: '仅测试',
    application_validation: 'passed',
    connection: 'passed',
    tool_roundtrip: 'passed',
    native_output_schema: 'unsupported',
    native_tool_schema: 'unsupported',
    limitations: [],
    errors: [],
  }
  return { profile, report, input, catalog, signal: new AbortController().signal }
}
test('planner / 等待用户时立即结束请求，拒绝旧能力报告', async (t) => {
  const opts = await setup()
  const call = (name: string, args: object) => ({
    id: name,
    type: 'function',
    function: { name, arguments: JSON.stringify(args) },
  })
  const answer = {
    choices: [
      {
        finish_reason: 'tool_calls',
        message: {
          role: 'assistant',
          tool_calls: [
            call('read_roll_context', {}),
            call('request_missing_information', {
              questions: [
                {
                  field_path: 'equipment',
                  question: '实际容积是多少？',
                  reason: '会影响用量',
                  blocking: true,
                  answer_type: 'ml',
                },
              ],
            }),
          ],
        },
      },
    ],
  }
  const f = t.mock.method(globalThis, 'fetch', async () => Response.json(answer))
  const session = await plan(opts)
  assert.equal(session.status, 'waiting')
  assert.equal(session.questions.length, 1)
  assert.equal(session.input_snapshot_hash, hash(input))
  assert.equal(session.configuration_fingerprint, opts.profile.configuration_fingerprint)
  await assert.rejects(plan({ ...opts, report: { ...opts.report, configuration_fingerprint: 'old' } }))
  assert.equal(f.mock.callCount(), 1)
})
test('planner / 禁用与未知工具均计入限额，提案格式只允许修复一次', async (t) => {
  const opts = await setup()
  const f = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: 'malformed' } }],
    }),
  )
  const bad = await plan(opts)
  assert.equal(bad.status, 'failed')
  assert.match(bad.reason, /修复/)
  assert.equal(bad.drafts.length, 0)
  assert.equal(f.mock.callCount(), 2)
  f.mock.mockImplementation(async () =>
    Response.json({
      choices: [
        {
          finish_reason: 'tool_calls',
          message: {
            role: 'assistant',
            tool_calls: ['sql', 'fetch', 'run'].map((name) => ({
              type: 'function',
              id: name,
              function: { name, arguments: '{}' },
            })),
          },
        },
      ],
    }),
  )
  const result = await plan(opts)
  assert.equal(result.status, 'failed')
  assert.match(result.reason, /工具次数/)
  assert.equal(result.activity.length, 2)
  assert.equal(result.usage.tools, 2)
})
test('planner / 取消后即使服务返回数据也不会修改会话', async (t) => {
  const controller = new AbortController()
  const opts = await setup()
  t.mock.method(globalThis, 'fetch', async () => {
    controller.abort()
    return Response.json({
      choices: [
        {
          finish_reason: 'stop',
          message: { role: 'assistant', content: JSON.stringify(localProposal(input, recipe)) },
        },
      ],
    })
  })
  const result = await plan({ ...opts, signal: controller.signal })
  assert.equal(result.status, 'cancelled')
  assert.equal(result.drafts.length, 0)
  assert.equal(result.activity.length, 0)
})
test('planner / 读取其他条目的证据不能代替本卷或具体引用的证据', () => {
  const snapshot = exampleSnapshot()
  snapshot.assertions = ['src:1', 'src:2'].map((id) => ({
    id,
    source_id: 'src',
    version: '1',
    locator: id,
    conditions: '测试',
    excerpt: '测试',
    status: '研究',
  }))
  const unrelated = {
    id: 'other:1',
    entity_id: 'other',
    source_ids: ['other'],
    field_path: 'name',
    excerpt: '其他条目',
    version: '1',
    locator: '1',
    conditions: [],
    status: '测试',
    conflicts: [],
  }
  const tools = new TaskTools(
    snapshot,
    {
      ...catalog,
      get: (id) => ({
        id,
        title: '测试',
        subtitle: '',
        kind: 'film',
        tags: [],
        summary: '',
        questions: [],
        documents: [],
        observations: [],
        stages: [],
        chronology: [],
        facts: [{ label: 'name', value: '其他', source_ids: ['other'], assertion_id: unrelated.id }],
        related: [],
        sources: [],
        url: null,
      }),
      assertions: () => [unrelated],
    },
    origin,
  )
  let i = 0
  const call = (name: string, args: unknown = {}) =>
    tools.run({ name, arguments: JSON.stringify(args), call_id: String(i++) })
  call('read_roll_context')
  call('search_recipe_versions')
  call('read_film_revision', { id: snapshot.rolls[0].articleId })
  assert.equal(call('read_source_assertions', { assertion_ids: [unrelated.id] }).ok, true)
  const p = localProposal(snapshot)
  p.known_facts.push({ entity_id: snapshot.rolls[0].id, field_path: 'name', assertion_ids: ['src:2'] })
  assert.equal(call('propose_plan_draft', p).error_code, 'READ_EVIDENCE_FIRST')
  call('read_source_assertions', { assertion_ids: ['src:1'] })
  assert.equal(call('propose_plan_draft', p).error_code, 'READ_CITED_EVIDENCE_FIRST')
  call('read_source_assertions', { assertion_ids: ['src:2'] })
  assert.equal(call('propose_plan_draft', p).ok, true)
})
