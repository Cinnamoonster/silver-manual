import { hash, uid, type RunPlan, type Step } from '../domain'

export type VoiceMode = 'essential' | 'companion' | 'explain'
export type Clock = { utc: number; mono: number; origin: string }
export const actions = ['fill_start', 'fill_end', 'drain_start', 'drain_end'] as const
export type Action = (typeof actions)[number]
export const labels: Record<Action, string> = {
  fill_start: '开始注入',
  fill_end: '注入完成',
  drain_start: '开始排出',
  drain_end: '排出完成',
}
export const physical = ['等待注入', '正在注入', '正在处理', '正在排出']
export type EventKind =
  | Action
  | 'start'
  | 'correction'
  | 'recovery'
  | 'abort'
  | 'note'
  | 'mode'
  | 'mute'
  | 'quiet'
  | 'display'
  | 'temperature'
  | 'audio'
  | 'alarm'
  | 'cue'
  | 'target'
  | 'interrupt'
export type RunEvent = {
  id: string
  session_id: string
  plan_revision: number
  step_id: string
  kind: EventKind
  occurred_at: Clock
  received_at: Clock
  persisted_at: number
  origin: 'touch' | 'voice' | 'retrospective' | 'platform' | 'local'
  uncertainty: string | null
  text: string
  idempotency_key: string
  expected_state_version: number
  supersedes_event_id: string | null
  correction_reason: string | null
  control_effect: 'accepted' | 'none'
}
export type RunSession = {
  id: string
  plan: RunPlan
  status: 'active' | 'completed' | 'aborted'
  index: number
  phase: number
  version: number
  events: RunEvent[]
  mode: VoiceMode
  mute: boolean
  quiet: boolean
  black: boolean
  capabilities: string
  anchor: Clock | null
  end: Clock | null
  estimated: boolean
}
type Command = {
  kind: EventKind
  text?: string
  version: number
  key?: string
  origin?: RunEvent['origin']
  occurred?: Clock
  received?: Clock
  correct?: string
  elapsedMs?: number
  recoveryAction?: { received: Clock; agoMs: number }
}

function immutable<T>(v: T): T {
  if (v && typeof v === 'object' && !Object.isFrozen(v)) {
    Object.values(v).forEach(immutable)
    Object.freeze(v)
  }
  return v
}
export function checkedPlan(plan: RunPlan) {
  const { hash: digest, ...body } = plan
  if (plan.status !== 'selected' || !plan.resolved_steps.length || hash(body) !== digest)
    throw Error('计划校验失败，请重新审阅')
  return immutable(JSON.parse(JSON.stringify(plan)) as RunPlan)
}
export function createSession(
  plan: RunPlan,
  now: Clock,
  mode: VoiceMode = 'companion',
  capabilities = '未检测',
) {
  const seed: RunSession = {
    id: uid(),
    plan: checkedPlan(plan),
    status: 'active',
    index: 0,
    phase: 0,
    version: 0,
    events: [],
    mode,
    mute: false,
    quiet: false,
    black: false,
    capabilities,
    anchor: null,
    end: null,
    estimated: false,
  }
  return apply(seed, { kind: 'start', version: 0, text: plan.title }, now)
}
export const stepOf = (s: RunSession) => s.plan.resolved_steps[s.index]!
export const expected = (s: RunSession) => actions[s.phase]!
export function comparable(a: Clock, b: Clock) {
  return !!a.origin && a.origin === b.origin && a.mono <= b.mono
}
export function timing(s: RunSession, now: Clock) {
  const { anchor, end } = s
  const duration = stepOf(s).duration_s
  const elapsed = anchor && comparable(anchor, end ?? now) ? (end ?? now).mono - anchor.mono : null
  const remaining = duration !== null && elapsed !== null ? duration * 1000 - elapsed : null
  return { elapsed, remaining, due: remaining !== null && remaining <= 0 && !end }
}
export function recovery(s: RunSession, now: Clock) {
  const last = s.events[s.events.length - 1]!
  const continuous =
    comparable(last.received_at, now) && (!s.anchor || !!s.end || comparable(s.anchor, now))
  const requiresEstimate = !!s.anchor && !s.end && !continuous
  const lastAction = [...s.events]
    .reverse()
    .find((e) => isAction(e.kind) || e.kind === 'correction' || e.kind === 'start')!
  return { continuous, requiresEstimate, lastAction }
}
export const isAction = (k: EventKind): k is Action => (actions as readonly string[]).includes(k)
function byAction(events: RunEvent[], step: Step, action: Action) {
  let record: RunEvent | undefined
  for (const e of events)
    if (e.step_id === step.step_id && (e.kind === action || e.supersedes_event_id === record?.id))
      record = e
  return record
}
function validateOrder(s: RunSession, cmd: Command, now: Clock) {
  const at = cmd.occurred ?? now
  if (!Number.isFinite(at.mono) || !Number.isFinite(at.utc) || !comparable(at, now))
    throw Error('时间超出本次时基')
  const step = stepOf(s)
  const history = actions.map((action) => byAction(s.events, step, action))
  const pos = cmd.correct ? history.findIndex((e) => e?.id === cmd.correct) : s.phase
  if (pos < 0 || (cmd.kind === 'correction' && (!cmd.correct || !cmd.text?.trim() || !cmd.occurred)))
    throw Error('请核对更正对象与原因')
  const prior =
    history[pos - 1] ??
    (s.index === 0 ? s.events[0] : byAction(s.events, s.plan.resolved_steps[s.index - 1]!, 'drain_end'))
  const next = history[pos + 1]
  if (
    (prior?.occurred_at.origin === now.origin && !comparable(prior.occurred_at, at)) ||
    (next && !comparable(at, next.occurred_at))
  )
    throw Error('补记时间与相邻操作冲突')
  if (
    prior &&
    prior.occurred_at.origin !== now.origin &&
    s.anchor?.origin === now.origin &&
    !comparable(s.anchor, at)
  )
    throw Error('补记早于核对的计时起点')
  if (cmd.correct && history[pos]?.occurred_at.origin !== now.origin)
    throw Error('跨时基的旧操作请追加偏差说明')
  return actions[pos]!
}

// The reducer has no access to clocks, speech, the DB, or model services.
export function apply(s: RunSession, cmd: Command, now: Clock): RunSession {
  const key = cmd.key ?? uid()
  if (
    s.status !== 'active' ||
    s.version !== cmd.version ||
    s.events.some((e) => e.idempotency_key === key)
  )
    return s
  const step = stepOf(s)
  const { kind } = cmd
  const control = isAction(kind) || ['correction', 'recovery', 'abort', 'start'].includes(kind)
  const state = { ...s, version: s.version + Number(control) }
  if (isAction(kind) || kind === 'correction') {
    if (isAction(kind) && kind !== expected(s)) return s
    const action = validateOrder(s, cmd, now)
    if (action === step.start) {
      state.anchor = cmd.occurred ?? now
      state.estimated = !!cmd.occurred || cmd.origin === 'voice'
    }
    if (action === step.end) state.end = cmd.occurred ?? now
    if (isAction(kind)) {
      if (kind === 'drain_end') {
        if (s.index + 1 === s.plan.resolved_steps.length) state.status = 'completed'
        else {
          state.index++
          state.phase = 0
          state.anchor = state.end = null
          state.estimated = false
        }
      } else state.phase++
    }
  } else if (kind === 'recovery') {
    if (recovery(s, now).requiresEstimate) {
      const elapsed = cmd.elapsedMs
      if (elapsed === undefined || !Number.isFinite(elapsed) || elapsed < 0 || elapsed > 604800000)
        throw Error('请先核对实际状态，填写估计经过秒数')
      state.anchor = { ...now, utc: now.utc - elapsed, mono: now.mono - elapsed }
      state.estimated = true
    }
    state.black = false
  } else if (kind === 'abort') state.status = 'aborted'
  else if (
    kind === 'mode' &&
    (cmd.text === 'explain' || cmd.text === 'companion' || cmd.text === 'essential')
  )
    state.mode = cmd.text
  else if (kind === 'mute' || kind === 'quiet' || kind === 'display')
    state[kind === 'display' ? 'black' : kind] = cmd.text === 'on'
  const ev: RunEvent = {
    id: uid(),
    session_id: s.id,
    step_id: step.step_id,
    plan_revision: s.plan.review?.revision ?? 1,
    kind,
    occurred_at: cmd.occurred ?? now,
    received_at: cmd.received ?? now,
    persisted_at: now.utc,
    origin: cmd.origin ?? 'touch',
    uncertainty:
      cmd.origin === 'retrospective'
        ? '事后估计'
        : cmd.origin === 'voice'
          ? '口述近似时点'
          : isAction(kind)
            ? '按键报告'
            : kind === 'recovery' && state.estimated
              ? '经过时间由用户估计'
              : null,
    idempotency_key: key,
    expected_state_version: cmd.version,
    supersedes_event_id: cmd.correct ?? null,
    correction_reason: cmd.correct ? (cmd.text ?? null) : null,
    text: cmd.text ?? (isAction(kind) ? labels[kind] : ''),
    control_effect: control ? 'accepted' : 'none',
  }
  const next = { ...state, events: [...s.events, ev] }
  if (kind === 'recovery' && cmd.recoveryAction) {
    // Reconciliation and the reported physical event share a single durable commit.
    const { received, agoMs } = cmd.recoveryAction
    if (!comparable(received, now) || !Number.isFinite(agoMs) || agoMs < 0) throw Error('补记时间有误')
    return apply(
      next,
      {
        kind: expected(s),
        version: next.version,
        origin: 'retrospective',
        received,
        occurred: { ...received, mono: received.mono - agoMs, utc: received.utc - agoMs },
      },
      now,
    )
  }
  return next
}

// Synchronous durable store writes must succeed before the UI commits a transition.
export function commit(s: RunSession, next: RunSession, save: (s: RunSession) => void): RunSession {
  if (next !== s) save(next)
  return next
}
export function displayMs(ms: number) {
  const sec = Math.ceil(Math.abs(ms) / 1000)
  const p = (x: number) => String(x).padStart(2, '0')
  return (
    (sec >= 3600 ? p(Math.floor(sec / 3600)) + ':' : '') +
    p(Math.floor((sec % 3600) / 60)) +
    ':' +
    p(sec % 60)
  )
}
export function summarize(s: RunSession): string[] {
  return s.plan.resolved_steps.map((step) => {
    const a = byAction(s.events, step, step.start),
      b = byAction(s.events, step, step.end)
    if (!a || !b) return step.name + ' · 未完整记录'
    if (!comparable(a.occurred_at, b.occurred_at)) return step.name + ' · 跨时基，实际时长未核实'
    const seconds = Math.round((b.occurred_at.mono - a.occurred_at.mono) / 1000)
    const delta = step.duration_s === null ? null : seconds - step.duration_s
    return (
      step.name +
      ' · 报告约 ' +
      displayMs(seconds * 1000) +
      (delta === null ? ' · 手动终止' : ' · 偏差 ' + (delta > 0 ? '+' : '') + delta + ' 秒')
    )
  })
}
