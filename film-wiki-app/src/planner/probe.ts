import { z } from 'zod'
import { draft, localProposal, ProposalSchema, uid, type Snapshot } from '../domain'
import { PlannerError, description, verifyProfile, type ProviderProfile } from './profile'
import { adapter, Meter, parse, type Tool } from './provider'

const status = z.enum(['passed', 'failed', 'unsupported', 'not_tested'])
const label = z.string().min(1).max(256)
export const ReportSchema = z.strictObject({
  report_id: label,
  configuration_fingerprint: label,
  tested_at: label,
  probe_method: label,
  connection: status,
  tool_roundtrip: status,
  native_tool_schema: status,
  native_output_schema: status,
  application_validation: status,
  limitations: z.array(label).max(12),
  errors: z.array(label).max(12),
})
export type ProviderCapabilityReport = z.infer<typeof ReportSchema>
const probeInput = z.strictObject({
  nonce: z
    .string()
    .regex(/^[\w-]+$/)
    .max(80),
  maxOutput: z.number().int().positive().max(256),
})
function localCheck() {
  const sample: Snapshot = {
    id: 'probe',
    goal: { color: '未知', polarity: '未知', process: '连接检测', priority: '测试' },
    rolls: [
      {
        id: 'probe-roll',
        name: '空罐',
        articleId: '',
        format: '',
        photo: '',
        version: 1,
        fields: {},
        updated: '',
      },
    ],
    recipes: [],
    chemicals: [],
    assertions: [],
    equipment: null,
  }
  const origin = { planner_session_id: sample.id, provider_profile_id: null, model_id: null }
  const good = localProposal(sample)
  return (
    draft(sample, good, origin).review_state === 'needs_information' &&
    !ProposalSchema.safeParse({ ...good, goal: undefined }).success &&
    !ProposalSchema.safeParse({ ...good, tradeoffs: 1 }).success &&
    !ProposalSchema.safeParse({ ...good, approved: true }).success &&
    draft(sample, { ...good, recipe_version_id: 'absent' }, origin).review_state === 'blocked'
  )
}
const nonceResponse = (s: string) => z.strictObject({ nonce: z.literal(s) })
export async function probe(
  profile: ProviderProfile,
  signal: AbortSignal,
): Promise<ProviderCapabilityReport> {
  const p = verifyProfile(profile)
  const meter = new Meter(p, signal)
  const report: ProviderCapabilityReport = {
    report_id: uid(),
    configuration_fingerprint: p.configuration_fingerprint,
    tested_at: new Date().toISOString(),
    connection: 'not_tested',
    tool_roundtrip: 'not_tested',
    native_tool_schema: 'not_tested',
    native_output_schema: 'not_tested',
    application_validation: 'not_tested',
    probe_method: '合成任务 · 随机挑战与回执 · strict 工具和输出分别测试 · 本地正反例',
    limitations: [
      'Schema 通过仅表示服务接受参数并返回匹配样本，无法证明服务端强制约束。',
      '原文语义和化学效果仍需核对。',
    ],
    errors: [],
  }
  const { nonce, maxOutput } = probeInput.parse({
    nonce: uid(),
    maxOutput: Math.min(256, p.budget_policy.outputTokens),
  })
  async function test(
    name:
      | 'connection'
      | 'tool_roundtrip'
      | 'native_tool_schema'
      | 'native_output_schema'
      | 'application_validation',
    check: () => Promise<boolean>,
  ) {
    try {
      if (!(await check())) throw new PlannerError('响应未通过检测')
      report[name] = 'passed'
    } catch (e) {
      if (signal.aborted) throw new PlannerError('检测已取消')
      report[name] =
        e instanceof PlannerError && [400, 422].includes(e.status ?? 0) && name !== 'connection'
          ? 'unsupported'
          : 'failed'
      report.errors.push(description(e))
    }
  }
  await test('application_validation', async () => localCheck())
  await test('connection', async () => {
    const turn = await meter.ask(adapter(p), { prompt: '连接检测，仅回复 OK。', tools: [], maxOutput })
    return !turn.tool_calls.length && !!turn.text.trim()
  })
  if (report.connection !== 'passed') return ReportSchema.parse(report)
  function shape(value: string) {
    return {
      type: 'object',
      properties: { nonce: { type: 'string', enum: [value] } },
      additionalProperties: false,
      required: ['nonce'],
    }
  }
  const tool: Tool = {
    name: 'capability_echo',
    description: '获取临时回执',
    parameters: { ...shape(nonce), properties: { nonce: { type: 'string' } } },
  }
  await test('tool_roundtrip', async () => {
    const client = adapter(p)
    const first = await meter.ask(client, {
      prompt:
        '工具检测，调用 capability_echo 一次，nonce 为 ' +
        nonce +
        '。收到工具结果后仅按 JSON 返回结果 value 中的 nonce。',
      tools: [tool],
      maxOutput,
    })
    const c = first.tool_calls[0]
    if (first.tool_calls.length !== 1 || c.name !== tool.name) return false
    meter.tool()
    if (!nonceResponse(nonce).safeParse(parse(c.arguments)).success) return false
    const receipt = uid()
    const next = await meter.ask(client, {
      tools: [tool],
      maxOutput,
      results: [{ call_id: c.call_id, ok: true, value: { nonce: receipt }, error_code: null }],
    })
    return !next.tool_calls.length && nonceResponse(receipt).safeParse(parse(next.text)).success
  })
  await test('native_tool_schema', async () => {
    const challenge = uid()
    const turn = await meter.ask(adapter(p), {
      prompt: '工具约束检测，调用 capability_echo，nonce 取 Schema 中唯一允许的值。',
      tools: [{ ...tool, strict: true, parameters: shape(challenge) }],
      maxOutput,
    })
    const c = turn.tool_calls[0]
    return (
      turn.tool_calls.length === 1 &&
      c.name === tool.name &&
      nonceResponse(challenge).safeParse(parse(c.arguments)).success
    )
  })
  await test('native_output_schema', async () => {
    const challenge = uid()
    const turn = await meter.ask(adapter(p), {
      prompt: '结构化输出检测，返回符合指定 Schema 的 JSON。',
      tools: [],
      format: { name: 'capability', strict: true, schema: shape(challenge) },
      maxOutput,
    })
    return !turn.tool_calls.length && nonceResponse(challenge).safeParse(parse(turn.text)).success
  })
  return ReportSchema.parse(report)
}
