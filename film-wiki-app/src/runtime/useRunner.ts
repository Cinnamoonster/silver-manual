import { useEffect, useRef, useState } from 'react'
import { AppState, BackHandler, Vibration } from 'react-native'
import type { RunPlan } from '../domain'
import type { NarrationScript } from '../planner/narration'
import {
  apply,
  checkedPlan,
  commit,
  createSession,
  expected,
  labels,
  recovery,
  stepOf,
  timing,
  type Clock,
  type RunSession,
  type VoiceMode,
} from './engine'
import { device } from './platform'
import { playDarkroomCue } from './beep'
import { answer, dueCue, understand } from './voice'
import { suspendPreview, type Capabilities } from './device'

export type RuntimeProps = {
  plan: RunPlan
  saved?: RunSession | null
  mode?: VoiceMode
  narration?: NarrationScript | null
  onBack: () => void
  onSave: (s: RunSession) => void
  onFinish: (s: RunSession) => void
}
type Mutation = Parameters<typeof apply>[1]
export function useRunner(props: RuntimeProps) {
  const [state, setState] = useState(() => props.saved ?? null)
  const active = useRef(state)
  const [pending, setPending] = useState(state?.status === 'active')
  const withheld = useRef(pending)
  const [clock, setClock] = useState(device.clock)
  const [error, setError] = useState('')
  const [receipt, setReceipt] = useState('')
  const [listening, setListening] = useState(false)
  const [alarm, setAlarm] = useState(false)
  const [late, setLate] = useState<{ received: Clock; seconds?: number } | null>(null)
  const [caps, setCaps] = useState<Capabilities>()
  const callbacks = useRef(props)
  callbacks.current = props
  const mounted = useRef(true)
  const lastTouch = useRef(-Infinity)
  const priorityUntil = useRef(-Infinity)
  const lastCue = useRef('')
  const integrity = useRef(true)
  function update(cmd: Mutation) {
    const current = active.current
    if (!current || !mounted.current || !integrity.current) return false
    try {
      const now = device.clock()
      const next = commit(current, apply(current, cmd, now), callbacks.current.onSave)
      if (current === next) return false
      active.current = next
      setState(next)
      setClock(now)
      if (next.version !== current.version) {
        device.cancel()
        device.stop()
        priorityUntil.current = -Infinity
        setError('')
        setLate(null)
      }
      return true
    } catch (e) {
      const known = e instanceof Error && /^(请先核对|请核对|补记|时间超出|跨时基)/.test(e.message)
      setError(
        known ? String((e as Error).message) : '写入失败，本次操作未保存。实际时间继续，请核对后补记。',
      )
      return false
    }
  }
  function speak(text: string, critical = false) {
    const current = active.current
    const t = device.clock()
    if (!current || current.mute || withheld.current || current.status !== 'active' || !device.native)
      return
    if (!critical && t.mono < priorityUntil.current) return
    if (critical) priorityUntil.current = t.mono + 3000
    device.cancel()
    if (!caps?.voice) return
    device.speak(text, (result) => {
      if (!mounted.current || active.current?.version !== current.version) return
      if (result.includes('失败') || result.includes('没有'))
        setReceipt(critical ? text + ' · ' + result : result)
      update({
        kind: 'audio',
        version: current.version,
        text: result + ' · ' + text,
        origin: 'platform',
      })
    })
  }
  function start(mode: VoiceMode) {
    if (active.current) return
    try {
      const first = createSession(props.plan, device.clock(), mode, caps?.summary)
      props.onSave(first)
      active.current = first
      setState(first)
      setClock(device.clock())
      setError('')
      device.stop()
    } catch (e) {
      setError(
        e instanceof Error && e.message.includes('计划校验')
          ? e.message
          : '无法保存会话，请先检查本机存储。',
      )
    }
  }
  function confirm(s: RunSession, origin: 'touch' | 'voice', at?: Clock) {
    if (withheld.current || s.version !== active.current?.version) return
    const now = device.clock()
    if (now.mono - lastTouch.current < 650) return
    const kind = expected(s)
    if (!update({ kind, version: s.version, origin, occurred: at })) return
    lastTouch.current = now.mono
    const next = active.current!
    const msg = '已记录 · ' + labels[kind] + (kind === stepOf(s).start ? '，计时开始' : '')
    setReceipt(msg)
    if (next.status === 'active') {
      const nextStep = stepOf(next)
      const intro =
        kind === 'drain_end' ? callbacks.current.narration?.steps[nextStep.step_id]?.intro : undefined
      speak(msg + (kind === 'drain_end' ? '。' + (intro || '下一步，' + nextStep.name) : ''))
    }
  }
  function listen(s: RunSession) {
    if (withheld.current || device.clock().mono < priorityUntil.current) {
      setReceipt('关键提醒优先，请稍后再说或使用按钮')
      return
    }
    if (listening) {
      device.cancel()
      return
    }
    setListening(true)
    const version = s.version
    device.listen(
      (text, confidence, spoken) => {
        if (withheld.current || !mounted.current) return
        const current = active.current!
        const now = device.clock()
        const intent = understand(current, text, confidence, version)
        const selected = intent.type
        if (selected === 'action') return confirm(current, 'voice', spoken ?? now)
        if (selected === 'late') setLate({ received: now, seconds: intent.seconds })
        let msg = answer(current, now, selected)
        const change = (kind: Mutation['kind'], value: string) =>
          update({ kind, text: value, version, origin: 'voice' })
        switch (selected) {
          case 'negative':
            change('note', '尚未确认 · ' + labels[expected(current)])
            break
          case 'missed':
            if (!change('note', '本轮搅拌未做')) return
            break
          case 'quiet':
            if (!change('quiet', 'on')) return
            msg = '讲解已暂停，保留关键提示'
            device.stop()
            break
          case 'mute':
            if (!change('mute', 'on')) return
            device.stop()
            msg = '已静音，时间继续记录'
            break
          case 'resume':
            if (!change('mute', 'off') || !change('quiet', 'off')) return
            msg = '恢复播报'
            break
          case 'essential':
            if (!change('mode', 'essential')) return
            msg = '仅保留必要提醒'
            break
        }
        setReceipt(msg)
        speak(msg)
      },
      (msg) => {
        if (mounted.current) {
          setListening(false)
          if (msg) setReceipt(msg)
        }
      },
    )
  }
  function hold(text: string) {
    const s = active.current
    if (!s || s.status !== 'active' || !mounted.current) return
    withheld.current = true
    setPending(true)
    setLate(null)
    device.stop()
    device.cancel()
    if (!recovery(s, device.clock()).requiresEstimate)
      update({ kind: 'interrupt', text, version: s.version, origin: 'platform' })
    setReceipt(text)
  }
  function resume(s: RunSession, elapsedMs?: number, recoveryAction?: Mutation['recoveryAction']) {
    const text =
      (recoveryAction ? '补记 · ' + labels[expected(s)] : '核对状态 · 上次记录仍适用') +
      (elapsedMs === undefined ? '' : ' · 用户估计经过 ' + elapsedMs / 1000 + ' 秒')
    if (update({ kind: 'recovery', version: s.version, text, elapsedMs, recoveryAction })) {
      setPending(false)
      withheld.current = false
      setReceipt(text)
      const next = active.current!
      if (next.status === 'active') speak(answer(next, device.clock(), 'status'))
    }
  }
  useEffect(() => {
    mounted.current = true
    const saved = active.current
    if (saved) {
      try {
        checkedPlan(saved.plan)
      } catch {
        integrity.current = false
        setError('已保存计划摘要不符，请保留原始档案并停止使用此计时器。')
      }
      void device
        .inspect()
        .then((c) => {
          if (mounted.current) setCaps(c)
        })
        .catch(() => setReceipt('请使用屏幕按钮'))
    }
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (active.current?.status !== 'active') callbacks.current.onBack()
      return true
    })
    const sub = AppState.addEventListener('change', (stage) => {
      if (stage === 'background') {
        hold('离开前台，语音与操作需要核对')
        suspendPreview()
      }
      if (stage === 'active') setClock(device.clock())
    })
    return () => {
      mounted.current = false
      back.remove()
      sub.remove()
      device.cancel()
      device.stop()
    }
  }, [])
  useEffect(() => {
    if (!state || state.status !== 'active') return
    if (!withheld.current && state.events.length === 1) {
      const opening = callbacks.current.narration?.opening
      speak(opening || '等待开始注入。' + stepOf(state).check)
    }
    return device.observe(state.id, (event, text) => {
      if (event === 'alarm') {
        const s = active.current!
        if (!withheld.current) update({ kind: 'alarm', text, version: s.version, origin: 'platform' })
      } else
        hold(
          { route: '音频路由变化', interrupted: '音频中断', resumed: '中断结束' }[event] + ' · ' + text,
        )
    })
  }, [state?.id, state?.status])
  useEffect(() => {
    if (!state || !device.native || !integrity.current) return
    const left = state.status === 'active' && !state.end ? timing(state, device.clock()).remaining : null
    if (pending && state.status === 'active') return
    let keep = true
    setAlarm(false)
    void device.alarm(state.id, left, state.mute).then((ok) => {
      if (keep) setAlarm(ok)
    })
    return () => {
      keep = false
    }
  }, [state?.id, state?.status, state?.anchor, state?.end, state?.mute, pending])
  useEffect(() => {
    if (!state || state.status !== 'active') return
    const timer = setInterval(() => {
      const s = active.current!
      const now = device.clock()
      setClock(now)
      if (withheld.current || !integrity.current || s.status !== 'active') return
      if (recovery(s, now).requiresEstimate) return hold('计时域变化，请核对')
      const cue = dueCue(s, now, callbacks.current.narration)
      if (!cue || lastCue.current === cue.id) return
      lastCue.current = cue.id
      update({
        kind: cue.id.endsWith(':target') ? 'target' : 'cue',
        version: s.version,
        text: cue.text,
        origin: 'local',
        key: cue.id,
      })
      setReceipt(cue.text)
      if (cue.critical) {
        const tone = cue.id.endsWith(':target')
          ? 'target'
          : cue.id.endsWith(':prepare')
            ? 'prepare'
            : 'agitation'
        playDarkroomCue(tone, s.mute)
      }
      speak(cue.text, cue.critical)
    }, 200)
    return () => clearInterval(timer)
  }, [state?.id, state?.status, caps?.voice])
  return {
    state,
    clock,
    error,
    pending,
    receipt,
    listening,
    alarm,
    late,
    caps,
    update,
    speak,
    start,
    confirm,
    listen,
    resume,
    setReceipt,
    setLate,
    setCaps,
  }
}
