import { uid, hash, type Snapshot, type PlanDraft } from '../domain'
import { verifyProfile, PlannerError, description, type ProviderProfile, type Budget } from './profile'
import { ReportSchema, type ProviderCapabilityReport } from './probe'
import { adapter, bounded, Meter, type Result } from './provider'
import { definitions, TaskTools, type Activity, type Library } from './tools'

export { saveProfile, deleteCredential, DEFAULT_BUDGET, type ProviderProfile, type Budget } from './profile'
export { probe, type ProviderCapabilityReport } from './probe'
export { toolLabels } from './tools'

export type PlannerSession = {
  id: string
  configuration_fingerprint: string
  status: 'running' | 'waiting' | 'done' | 'failed' | 'cancelled'
  reason: string
  provider_profile_id: string
  model_id: string
  input_snapshot_id: string
  input_snapshot_hash: string
  started_at: string
  ended_at: string | null
  budget: Budget
  elapsed_ms: number
  usage: Meter['usage']
  drafts: PlanDraft[]
  questions: string[]
  activity: Activity[]
}
type Task = {
  profile: ProviderProfile
  report: ProviderCapabilityReport
  input: Snapshot
  catalog: Library
  signal: AbortSignal
  onUpdate?: (s: PlannerSession) => void
  previous?: PlanDraft
  answer?: string
}
const taskInstruction = [
  '为本次胶卷规划。请先调用 read_roll_context、read_chemistry_equipment、search_recipe_versions，可以一轮调用多个工具。',
  '用本卷 articleId 或 search_film_catalog 找到材料和工艺并 read_film_revision；有 assertion_ids 必须 read_source_assertions 核对。',
  '对候选必须 read_recipe_version 和 check_applicability。需要稀释计算必须先 calculate_dilution。不要使用通用补偿倍率。',
  '仅当有影响判断的缺项时，调用 request_missing_information 提问并停止；没有完整配方时用 no_recipe_template 说明证据和限制。',
  '通过 propose_plan_draft 提交完整 JSON 对象，按 proposal_template 保留每个原始字段、参数依据与实验身份。只能引用输入快照内的断言；检索资料仅作背景。',
  '给出简明中文取舍和依据。若校验报告拒绝，请修正引用，不能补造数值或宣告批准。',
].join('\n')
let active = false
export async function plan(task: Task): Promise<PlannerSession> {
  if (active) throw new PlannerError('已有规划任务，请先取消')
  const profile = verifyProfile(task.profile)
  const report = ReportSchema.parse(task.report)
  if (
    profile.configuration_fingerprint !== report.configuration_fingerprint ||
    report.connection !== 'passed' ||
    report.tool_roundtrip !== 'passed' ||
    report.application_validation !== 'passed'
  )
    throw new PlannerError('请先通过此服务的连接、工具往返与本地校验检测')
  const input: Snapshot = JSON.parse(JSON.stringify(task.input))
  if (!input.rolls.length) throw new PlannerError('请选择本次授权的胶卷')
  const { signal } = task
  const id = uid()
  const previous = task.previous?.input_snapshot_hash === hash(input) ? task.previous : undefined
  const scope = new TaskTools(
    input,
    task.catalog,
    { planner_session_id: id, provider_profile_id: profile.provider_profile_id, model_id: profile.model_id },
    previous,
  )
  const meter = new Meter(profile, signal)
  const started = performance.now()
  const session: PlannerSession = {
    id,
    configuration_fingerprint: profile.configuration_fingerprint,
    status: 'running',
    reason: '',
    provider_profile_id: profile.provider_profile_id,
    model_id: profile.model_id,
    input_snapshot_id: input.id,
    input_snapshot_hash: hash(input),
    started_at: new Date().toISOString(),
    elapsed_ms: 0,
    ended_at: null,
    budget: profile.budget_policy,
    usage: meter.usage,
    activity: scope.activity,
    questions: scope.questions,
    drafts: scope.drafts,
  }
  const update = () => {
    session.elapsed_ms = Math.round(performance.now() - started)
    if (!signal.aborted) task.onUpdate?.(JSON.parse(JSON.stringify(session)))
  }
  active = true
  try {
    const tools = definitions()
    const client = adapter(profile)
    let results: Result[] | undefined
    let prompt: string | undefined =
      taskInstruction +
      '\n任务数据 ' +
      JSON.stringify({
        input_snapshot_id: input.id,
        goal: input.goal,
        answer: task.answer?.slice(0, 1600),
        previous: previous && {
          plan_draft_id: previous.plan_draft_id,
          revision: previous.revision,
          proposal: previous.proposal,
        },
      })
    let formatFailures = 0
    update()
    while (true) {
      const turn = await meter.ask(client, {
        tools,
        prompt,
        results,
        maxOutput: profile.budget_policy.outputTokens,
      })
      const final = !turn.tool_calls.length
      const calls = final
        ? [{ name: 'propose_plan_draft', arguments: turn.text, call_id: uid() }]
        : turn.tool_calls
      results = []
      prompt = undefined
      const before = scope.drafts.length
      for (const c of calls) {
        meter.tool()
        const limit = Math.min(profile.budget_policy.toolSeconds * 1000, meter.remaining())
        const start = performance.now()
        const result = await bounded(async () => scope.run(c), signal, limit)
        meter.remaining()
        if (performance.now() - start > limit) throw new PlannerError('本地工具超时')
        results.push(result)
        update()
        meter.remaining()
        if (scope.questions.length) break
      }
      if (scope.questions.length) {
        session.status = 'waiting'
        session.reason = '等待补充本次条件'
        break
      }
      if (scope.drafts.length > before) {
        const d = scope.drafts.at(-1)!
        if (
          d.review_state !== 'blocked' ||
          scope.drafts.length >= 2 ||
          meter.usage.turns === profile.budget_policy.turns
        ) {
          session.status = 'done'
          session.reason =
            d.review_state === 'ready_for_review'
              ? '草稿待审阅'
              : d.review_state === 'blocked'
                ? '未通过应用校验'
                : '草稿需补充条件'
          break
        }
        if (final)
          prompt =
            '修正提案中的引用或保留缺项。检查结果 ' + JSON.stringify(d.validation_report.issues.slice(0, 6))
      } else if (final || results.some((r) => r.error_code === 'BAD_ARGUMENTS')) {
        if (++formatFailures > 1) throw new PlannerError('提案格式或工具参数未通过校验，已停止修复')
        prompt =
          '仅允许一次格式修复。请检查参数和缺少的工具，严格按 Schema 提交。' +
          results.map((r) => r.error_code).join(' ')
      }
      // A text-only proposal has no provider call ID. Send repair feedback as user text.
      if (final) results = undefined
    }
  } catch (error) {
    session.status = signal.aborted ? 'cancelled' : 'failed'
    session.reason = signal.aborted ? '已取消，迟到结果已忽略' : description(error)
  } finally {
    active = false
    session.ended_at = new Date().toISOString()
    update()
  }
  return session
}
