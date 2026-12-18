import {
  actions,
  expected,
  labels,
  physical,
  stepOf,
  timing,
  type Action,
  type Clock,
  type RunSession,
} from './engine'
import type { NarrationScript } from '../planner/narration'

export const modes = { essential: '必要提醒', companion: '陪冲', explain: '讲解' }
type Intent =
  | { type: 'action'; action: Action }
  | { type: 'late'; seconds?: number }
  | {
      type:
        | 'mute'
        | 'quiet'
        | 'resume'
        | 'essential'
        | 'repeat'
        | 'status'
        | 'why'
        | 'next'
        | 'negative'
        | 'clarify'
        | 'missed'
    }
export function understand(s: RunSession, text: string, confidence: number, version: number): Intent {
  const t = text.replace(/[，。！,.!\s]/g, '')
  if (version !== s.version || s.status !== 'active') return { type: 'clarify' }
  // A recognizer can supply no confidence (-1). Permit only read-only questions
  // in that case. Never turn a question into an imperative action.
  if (/^(这一步为什么这样做|为什么要这样|为什么|解释一下)[?？]?$/.test(t)) return { type: 'why' }
  if (/^(还有多久|还剩多久|现在到哪一步了?|还剩多少时间)[?？]?$/.test(t)) return { type: 'status' }
  if (/^(接下来准备什么|下一步是什么|下一步)[?？]?$/.test(t)) return { type: 'next' }
  if (/^(重复一下|重复|再说一遍|再说一次)[?？]?$/.test(t)) return { type: 'repeat' }
  if (!Number.isFinite(confidence) || confidence < 0.7 || confidence > 1 || /[?？]/.test(t))
    return { type: 'clarify' }
  if (/^(静音|别说话|关闭声音)$/.test(t)) return { type: 'mute' }
  if (/^(暂停讲解|暂停一下|暂停|等一下|先暂停|暂停说话)$/.test(t)) return { type: 'quiet' }
  if (/^(继续|继续讲解|取消静音|打开声音)$/.test(t)) return { type: 'resume' }
  if (/^(少说一点|安静一点|简洁模式)$/.test(t)) return { type: 'essential' }
  if (/^(这一轮)?搅拌(漏了|没做)$/.test(t)) return { type: 'missed' }
  if (/[没不未别否]/.test(t)) return { type: 'negative' }
  if (/刚才|已经|秒前|分钟前|早就/.test(t)) {
    const m = t.match(/(\d{1,5})(秒|分钟)前/)
    return { type: 'late', seconds: m ? Number(m[1]) * (m[2] === '分钟' ? 60 : 1) : undefined }
  }
  const action = actions.find((a) => labels[a] === t)
  return action === expected(s) ? { type: 'action', action } : { type: 'clarify' }
}
export function following(s: RunSession) {
  const n = s.plan.resolved_steps[s.index + 1]
  return n ? n.name + ' · ' + n.bath : '核对记录，保存冲后档案'
}
export function answer(s: RunSession, now: Clock, intent: Intent['type']) {
  const { elapsed, remaining, due } = timing(s, now)
  const step = stepOf(s)
  const status = step.name + '，' + physical[s.phase] + '。'
  const command = '请在实际操作时确认「' + labels[expected(s)] + '」。'
  const time =
    elapsed === null
      ? '本步尚未开始计时。'
      : s.end
        ? '本步计时区间已结束。'
        : due
          ? '已到目标时间。'
          : remaining === null
            ? '按条件结束，' + step.completion + '。'
            : '还有约' + Math.ceil(remaining / 1000) + '秒。'
  if (intent === 'negative') return '没有推进。' + status + time
  if (intent === 'clarify') return '请核对操作。' + status + command
  if (intent === 'late') return '请核对发生的动作并补记实际时间。'
  if (intent === 'missed') return '已记录本轮未搅拌。'
  if (intent === 'next') return '下一步，' + following(s) + '。' + time
  if (intent === 'why' && !due)
    return (
      '按本次计划，从' + labels[step.start] + '计至' + labels[step.end] + '。检查要求，' + step.check
    )
  return status + time + command
}
export type Cue = { id: string; text: string; critical: boolean }
// Editable marker survives the standard text editor, immutable plans and JSON backups.
export const processingOnly = '【处理中】'
export function cueInPhase(phase: number, text: string) {
  return phase === 2 || !text.startsWith(processingOnly)
}

export function dueCue(s: RunSession, now: Clock, narration?: NarrationScript | null): Cue | null {
  if (s.status !== 'active' || !s.anchor || s.end) return null
  const { elapsed, remaining, due } = timing(s, now)
  if (elapsed === null) return null
  const st = stepOf(s)
  const stepScript = narration?.steps[st.step_id]
  const id = s.id + ':' + st.step_id + ':'
  const fresh = (key: string) => !s.events.some((e) => e.idempotency_key === id + key)
  if (due)
    return fresh('target')
      ? {
          id: id + 'target',
          text: '目标时间已到，核对实际操作。' + labels[expected(s)] + '后请确认。',
          critical: true,
        }
      : null
  // Only select cues inside their current window. Do not queue missed actions after resume.
  const hits = st.cues
    .filter((c) => cueInPhase(s.phase, c.text))
    .filter((c) => elapsed >= c.at_s * 1000 && elapsed < c.at_s * 1000 + 1500)
    .sort((a, b) => b.at_s - a.at_s)
  if (hits[0]) {
    const key = 'at' + hits[0].at_s
    return fresh(key)
      ? {
          id: id + key,
          text: hits
            .filter((c) => c.at_s === hits[0]!.at_s)
            .map((c) => (c.text.startsWith(processingOnly) ? c.text.slice(processingOnly.length) : c.text))
            .join('。'),
          critical: true,
        }
      : null
  }
  if (remaining !== null && remaining <= 10000 && remaining > 9000 && fresh('prepare'))
    return {
      id: id + 'prepare',
      text: stepScript?.closing
        ? '还有约十秒。' + stepScript.closing
        : '还有约十秒。请准备' + labels[st.end] + '。',
      critical: true,
    }
  if (
    !s.quiet &&
    s.mode !== 'essential' &&
    s.phase === 2 &&
    elapsed >= 3000 &&
    elapsed < 4500 &&
    (remaining === null || remaining > 20000) &&
    fresh('companion')
  ) {
    return {
      id: id + 'companion',
      text:
        s.mode === 'explain'
          ? answer(s, now, 'why')
          : stepScript?.mid || '请核对' + st.check + '。下一步，' + following(s),
      critical: false,
    }
  }
  return null
}
