import React, { useEffect, useState } from 'react'
import {
  KeyboardAvoidingView,
  StatusBar,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'
import { useKeepAwake } from 'expo-keep-awake'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowUpFromLine,
  Check,
  Eye,
  Mic,
  Moon,
  RotateCcw,
  Sun,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react-native'
import {
  displayMs,
  expected,
  isAction,
  labels,
  physical,
  recovery,
  stepOf,
  summarize,
  timing,
  type Action,
  type VoiceMode,
} from './engine'
import { answer, cueInPhase, following, modes } from './voice'
import { useRunner, type RuntimeProps } from './useRunner'
import { device } from './platform'
import type { Capabilities } from './device'
import { WindTimer } from './WindTimer'
import { Memo } from '../ui/Objects'

const yellow = '#FFDB44',
  amber = '#FFB830',
  lime = '#C8F560',
  dark = '#121718',
  text = '#F3F6F3',
  dim = '#ACB9BB'
const actionColor: Record<Action, string> = {
  fill_start: yellow,
  fill_end: yellow,
  drain_start: amber,
  drain_end: lime,
}
function actionIcon(action: Action) {
  const Icon =
    action === 'fill_start'
      ? ArrowDownToLine
      : action === 'fill_end'
        ? Timer
        : action === 'drain_start'
          ? ArrowUpFromLine
          : Check
  return <Icon size={21} color={dark} strokeWidth={2.4} />
}
const ui = StyleSheet.create({
  page: { backgroundColor: dark, flex: 1 },
  pad: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, gap: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9, flexWrap: 'wrap' },
  label: { fontSize: 13, fontWeight: '600', letterSpacing: 1.2, color: dim },
  body: { fontSize: 16, lineHeight: 24, color: text },
  hint: { fontSize: 14, lineHeight: 21, color: dim },
  title: { fontSize: 27, fontWeight: '700', color: text, letterSpacing: -0.5 },
  line: { height: StyleSheet.hairlineWidth, backgroundColor: '#506063' },
  button: {
    minHeight: 48,
    backgroundColor: '#273133',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    flexGrow: 1,
  },
  buttonText: { color: text, fontSize: 15, fontWeight: '600' },
  input: {
    fontSize: 17,
    color: text,
    backgroundColor: '#1E2729',
    paddingHorizontal: 14,
    minHeight: 50,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#536063',
  },
  panel: { padding: 16, gap: 10, borderRadius: 14, backgroundColor: '#20292B' },
  error: {
    backgroundColor: '#65302A',
    color: '#FFF5E7',
    padding: 14,
    borderRadius: 12,
    lineHeight: 22,
  },
  dock: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#3D4648',
  },
})
function Button({
  label,
  icon,
  onPress,
  primary = false,
  accent,
  disabled = false,
  plain = false,
}: {
  label: string
  icon?: React.ReactNode
  onPress: () => void
  primary?: boolean
  accent?: string
  disabled?: boolean
  plain?: boolean
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        ui.button,
        primary && { backgroundColor: accent ?? yellow, minHeight: 58 },
        plain && { paddingHorizontal: 0, backgroundColor: 'transparent', flexGrow: 0 },
        (disabled || pressed) && { opacity: 0.5 },
      ]}
    >
      {icon}
      <Text style={[ui.buttonText, primary && { fontSize: 19, color: dark }]}>{label}</Text>
    </Pressable>
  )
}
function Modes({ mode, change }: { mode: VoiceMode; change: (mode: VoiceMode) => void }) {
  return (
    <View style={ui.row}>
      {(Object.keys(modes) as VoiceMode[]).map((key) => (
        <Pressable
          key={key}
          accessibilityRole="button"
          accessibilityState={{ selected: key === mode }}
          onPress={() => change(key)}
          style={[ui.button, mode === key && { borderColor: yellow, borderWidth: 1 }]}
        >
          <Text style={[ui.buttonText, mode === key && { color: yellow }]}>{modes[key]}</Text>
        </Pressable>
      ))}
    </View>
  )
}
export function VoiceCheck({
  onCheck,
  tone = 'dark',
}: {
  onCheck?: (caps: Capabilities) => void
  tone?: 'dark' | 'light'
} = {}) {
  const [caps, set] = useState<Capabilities>()
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState('')
  const [listening, setListening] = useState(false)
  const mounted = React.useRef(true)
  const light = tone === 'light'
  function tryMic() {
    if (listening) {
      device.cancel()
      setResult('')
      return
    }
    setListening(true)
    setResult('请说「还有多久」')
    device.listen(
      (text, confidence) => {
        if (!mounted.current) return
        const recognized = /还有多久/.test(text)
        setResult(
          recognized
            ? '已识别「还有多久」' + (confidence < 0.7 ? '，本次置信度不足以确认动作。' : '。')
            : '未听到指定口令，请再试一次。',
        )
      },
      (msg) => {
        if (!mounted.current) return
        setListening(false)
        if (msg) setResult(msg)
      },
    )
  }
  function check(request = false) {
    setBusy(true)
    void device
      .inspect(request)
      .then((c) => {
        if (!mounted.current) return
        set(c)
        onCheck?.(c)
      })
      .catch(() => {
        if (mounted.current) setResult('无法检测音频，请使用按钮')
      })
      .finally(() => {
        if (mounted.current) setBusy(false)
      })
  }
  useEffect(() => {
    mounted.current = true
    check()
    return () => {
      mounted.current = false
      device.cancel()
      device.stop()
    }
  }, [])
  return (
    <View
      style={
        light
          ? {
              padding: 12,
              gap: 8,
              borderRadius: 10,
              backgroundColor: '#FAF9F5',
              borderWidth: 1,
              borderColor: '#E4E0D6',
            }
          : ui.panel
      }
    >
      <Text style={light ? { fontSize: 12, fontWeight: '700', color: '#64625B' } : ui.label}>
        本机语音与提醒能力
      </Text>
      <Text style={light ? { fontSize: 13.5, lineHeight: 20, color: '#181A18' } : ui.body}>
        {caps?.summary ?? '正在检测本机能力'}
      </Text>
      {device.native && (
        <View style={ui.row}>
          <Button label="授权并检测" disabled={busy || listening} onPress={() => check(true)} />
          <Button
            label="中文试播"
            disabled={listening || !caps?.voice}
            onPress={() => device.speak('试播。请核对瓶签和光照要求。', setResult)}
          />
          {!!caps?.listen && <Button label={listening ? '停止试说' : '试说口令'} onPress={tryMic} />}
        </View>
      )}
      {!!result && (
        <Text style={light ? { fontSize: 12.5, lineHeight: 18, color: '#64625B' } : ui.hint}>
          {result} · 请自行确认是否听清
        </Text>
      )}
      <Text style={light ? { fontSize: 12, lineHeight: 18, color: '#64625B' } : ui.hint}>
        陪冲时请保持前台运行；装片入罐前请开启「全黑装片保护」或将手机放在遮光环境外。
      </Text>
    </View>
  )
}
const seconds = (s: string) => (/^\d{1,6}(\.\d+)?$/.test(s.trim()) ? Number(s) * 1000 : undefined)
const measuredTemp = (s: string) => {
  const t = s.trim()
  return /^\d{1,3}(\.\d+)?$/.test(t) && Number(t) > 0 && Number(t) <= 100 ? t : undefined
}

export function RuntimeScreen(props: RuntimeProps) {
  useKeepAwake('film-session', { suppressDeactivateWarnings: true })
  const runner = useRunner(props)
  const { width, height, fontScale } = useWindowDimensions()
  const [viewport, setViewport] = useState(0)
  // Use the usable area above the controls, including changes to audio prompts and safe areas.
  const room = viewport || height - 180
  const short = room < 310
  const { state: s, error, clock, pending, receipt, late, caps, update, speak, setReceipt } = runner
  const [mode, setMode] = useState<VoiceMode>(props.mode ?? 'companion')
  const [estimate, setEstimate] = useState('')
  const [note, setNote] = useState('')
  const [ending, setEnding] = useState(false)
  const [lateSeconds, setLateSeconds] = useState('')
  const [correctionSeconds, setCorrectionSeconds] = useState('')
  const [temp, setTemp] = useState('')
  const [showLog, setShowLog] = useState(false)
  const [redSafe, setRedSafe] = useState(false)
  const [darkLoading, setDarkLoading] = useState(false)
  const black = (s?.status === 'active' && s.black && !pending && !error) || darkLoading
  useEffect(() => {
    device.darkroomBars?.(black || redSafe ? 'black' : 'dark')
  }, [black, redSafe])
  useEffect(() => () => device.darkroomBars?.('normal'), [])
  useEffect(() => {
    setLateSeconds(late?.seconds?.toString() ?? '')
  }, [late])
  const plan = s?.plan ?? props.plan
  const drill = plan.kind === 'drill'
  const running = s?.status === 'active' && !pending && !late
  const film = plan.rolls[0]
  const keepAwakePill = (
    <View
      testID="runtime-keep-awake-badge"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 99,
        backgroundColor: redSafe ? '#210706' : '#1f3028',
        borderWidth: 1,
        borderColor: redSafe ? '#6b1e17' : '#35604b',
      }}
    >
      <Sun size={11} color={redSafe ? '#e04f3e' : '#85e0a3'} />
      <Text
        style={{
          fontSize: 11,
          fontWeight: '700',
          color: redSafe ? '#e04f3e' : '#9ee8b6',
        }}
      >
        常亮中
      </Text>
    </View>
  )
  const redSafeBtn = s?.status === 'active' && !pending && !late && (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={redSafe ? '退出红黑护眼' : '暗房红黑护眼'}
      testID="runtime-redsafe-toggle"
      onPress={() => setRedSafe((v) => !v)}
      style={({ pressed }) => ({
        minWidth: 44,
        minHeight: 44,
        paddingHorizontal: 9,
        borderRadius: 10,
        backgroundColor: redSafe ? '#360b08' : '#242E30',
        borderWidth: redSafe ? 1 : 0,
        borderColor: '#9e2b20',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        opacity: pressed ? 0.55 : 1,
      })}
    >
      <Eye size={15} color={redSafe ? '#f05545' : text} />
      {!short && (
        <Text style={{ color: redSafe ? '#f05545' : text, fontSize: 12, fontWeight: '600' }}>
          {redSafe ? '常规' : '红黑'}
        </Text>
      )}
    </Pressable>
  )
  const blackBtn = s?.status === 'active' && !pending && !late && (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="黑屏显示"
      testID="runtime-black-quick"
      onPress={() => update({ kind: 'display', version: s.version, text: 'on' })}
      style={({ pressed }) => ({
        minWidth: 44,
        minHeight: 44,
        paddingHorizontal: 10,
        borderRadius: 10,
        backgroundColor: redSafe ? '#1d0605' : '#242E30',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 5,
        opacity: pressed ? 0.55 : 1,
      })}
    >
      <Moon size={16} color={redSafe ? '#d94d3f' : text} />
      {!short && (
        <Text style={{ color: redSafe ? '#d94d3f' : text, fontSize: 12, fontWeight: '600' }}>黑屏</Text>
      )}
    </Pressable>
  )
  const header =
    running && film && short ? (
      <View style={[ui.row, { flexWrap: 'nowrap' }]}>
        <Text style={[ui.label, { flex: 1, color: redSafe ? '#c9493b' : dim }]} numberOfLines={1}>
          {film.name}
        </Text>
        {keepAwakePill}
        {redSafeBtn}
        {blackBtn}
      </View>
    ) : running && film ? (
      <View
        style={[
          ui.row,
          {
            flexWrap: 'nowrap',
            gap: 8,
            paddingBottom: 10,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: redSafe ? '#4f1712' : '#444641',
          },
        ]}
      >
        <View style={{ width: 58, height: 42, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ transform: [{ scale: 0.66 }] }}>
            <Memo id={film.articleId} format={film.format} />
          </View>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text
            style={{
              fontSize: 16,
              fontWeight: '700',
              color: redSafe ? '#e65647' : text,
            }}
            numberOfLines={1}
          >
            {film.name}
          </Text>
          <View style={[ui.row, { flexWrap: 'nowrap', gap: 6 }]}>
            {keepAwakePill}
            <Text
              style={{
                fontSize: 12,
                fontWeight: '500',
                color: redSafe ? '#a83c31' : drill ? yellow : dim,
                flexShrink: 1,
              }}
              numberOfLines={1}
            >
              {drill ? '空罐演练' : plan.title}
            </Text>
          </View>
        </View>
        {redSafeBtn}
        {blackBtn}
      </View>
    ) : (
      <View style={ui.row}>
        {s?.status === 'active' ? (
          <Text style={ui.label}>●　{pending ? '等待核对' : '本机记录'}</Text>
        ) : (
          <Button plain label="返回" onPress={props.onBack} icon={<ArrowLeft size={20} color={text} />} />
        )}
        {keepAwakePill}
        <Text style={[ui.label, { flex: 1, textAlign: 'right', color: drill ? yellow : dim }]}>
          {drill ? '空罐演练 · 无胶片 / 无药液' : plan.title}
        </Text>
      </View>
    )
  function frame(body: React.ReactNode, dock?: React.ReactNode) {
    return (
      <SafeAreaView style={[ui.page, redSafe && { backgroundColor: '#000000' }]}>
        <StatusBar barStyle="light-content" />
        <KeyboardAvoidingView
          behavior="padding"
          style={{ flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center' }}
        >
          <ScrollView
            key={pending ? 'pending' : late ? 'late' : s?.status + '-' + s?.index}
            onLayout={(event) => setViewport(event.nativeEvent.layout.height)}
            contentContainerStyle={[ui.pad, running && { gap: short ? 5 : room < 550 ? 8 : 12 }]}
            keyboardShouldPersistTaps="handled"
          >
            {header}
            {body}
          </ScrollView>
          {(!!error || dock) && (
            <View style={ui.dock}>
              {!!error && (
                <Text accessibilityRole="alert" style={ui.error}>
                  {error}
                </Text>
              )}
              {s?.status === 'active' && /写入失败|摘要不符/.test(error) && (
                <Button label="保留最后记录并离开" onPress={props.onBack} />
              )}
              {dock}
            </View>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    )
  }
  if (darkLoading)
    return (
      <Pressable
        testID="runtime-dark-load-screen"
        accessibilityRole="button"
        accessibilityLabel="长按退出全黑装片保护"
        style={{
          flex: 1,
          backgroundColor: '#000000',
          justifyContent: 'flex-end',
          alignItems: 'center',
          paddingBottom: 38,
        }}
        onLongPress={() => setDarkLoading(false)}
        onPress={() => setDarkLoading(false)}
      >
        <StatusBar hidden />
        <Text style={{ fontSize: 12, color: '#3b100c', letterSpacing: 1 }}>
          全黑装片保护中 · 装罐盖紧后点按恢复
        </Text>
      </Pressable>
    )
  if (!s)
    return frame(
      <>
        <Text style={ui.title}>冲前检查</Text>
        <Text style={ui.body}>
          {drill ? '保持空罐，只模拟进液和排液动作。' : plan.rolls.map((r) => r.name).join('、')}
        </Text>
        {props.narration && (
          <View
            testID="runtime-narration-preview"
            style={[ui.panel, { borderWidth: 1, borderColor: '#3a4a4d' }]}
          >
            <Text style={[ui.label, { color: yellow }]}>
              {props.narration.source === 'ai' ? 'AI 定制陪冲旁白 · 已离线加载' : '暗房陪冲旁白 · 已离线加载'}
            </Text>
            <Text style={ui.body}>「{props.narration.opening}」</Text>
          </View>
        )}
        {plan.resolved_steps.map((st, i) => (
          <View key={st.step_id} style={{ gap: 6 }}>
            <Text style={[ui.body, { fontWeight: '700' }]}>
              {i + 1}　{st.name} ·{' '}
              {st.duration_s === null ? '按条件结束' : displayMs(st.duration_s * 1000)}
            </Text>
            <Text style={ui.hint}>
              {st.bath}
              {st.temperature_c !== null
                ? ' · ' + st.temperature_point + ' ' + st.temperature_c + ' °C'
                : ''}{' '}
              · {st.light}
              {'\n'}从{labels[st.start]}计至{labels[st.end]} · {st.check}
              {'\n'}
              {st.agitation} · {st.completion}
            </Text>
            <View style={ui.line} />
          </View>
        ))}
        <Modes mode={mode} change={setMode} />
        <VoiceCheck onCheck={runner.setCaps} />
        <Text style={ui.hint}>
          陪冲期间屏幕自动保持常亮。装片入罐前可先点下方「全黑装片保护」避免漏光；只有你确认动作后才会切换步骤。
        </Text>
      </>,
      <View style={{ gap: 8 }}>
        {!drill && (
          <Button
            label="全黑装片保护（装罐防漏光）"
            icon={<Moon size={17} color={text} />}
            onPress={() => setDarkLoading(true)}
          />
        )}
        <Button
          primary
          label={drill ? '进入空罐演练' : '进入冲洗工作台'}
          onPress={() => runner.start(mode)}
        />
      </View>,
    )
  if (s.status !== 'active')
    return frame(
      <>
        <Text style={ui.title}>{s.status === 'completed' ? '操作记录完成' : '已提前结束记录'}</Text>
        {summarize(s).map((v, i) => (
          <Text style={ui.body} key={i}>
            {v}
          </Text>
        ))}
        <Text style={ui.hint}>原计划和每次实际操作将随档案保留。</Text>
      </>,
      <Button primary label="保存冲后档案" onPress={() => props.onFinish(s)} />,
    )
  const step = stepOf(s),
    action = expected(s),
    version = s.version
  const { elapsed, remaining, due } = timing(s, clock)
  const { requiresEstimate, lastAction } = recovery(s, clock)
  const abort = (
    <>
      {ending ? (
        <View style={ui.panel}>
          <Text style={ui.body}>提前结束会保留已有记录。罐内实际过程不会随之停止。</Text>
          <View style={ui.row}>
            <Button label="继续记录" onPress={() => setEnding(false)} />
            <Button
              label="确认结束记录"
              onPress={() => update({ kind: 'abort', version, text: '用户提前结束记录' })}
            />
          </View>
        </View>
      ) : (
        <Button plain label="提前结束记录" onPress={() => setEnding(true)} />
      )}
    </>
  )
  const backMs = seconds(lateSeconds)
  const correctionMs = seconds(correctionSeconds)
  if (pending)
    return frame(
      <>
        <Text style={ui.title}>先核对罐内状态</Text>
        {!!receipt && <Text style={ui.hint}>{receipt}</Text>}
        <View style={ui.panel}>
          <Text style={ui.label}>
            {step.name} · {physical[s.phase]}
          </Text>
          <Text style={ui.body}>
            最后记录　{lastAction.text} · {new Date(lastAction.received_at.utc).toLocaleTimeString()}
          </Text>
          <Text style={ui.body}>
            {requiresEstimate
              ? '计时基准无法核实，经过时间未知。'
              : elapsed === null
                ? '本步尚未开始计时。'
                : '记录区间 ' + (s.estimated ? '约 ' : '') + displayMs(elapsed)}
          </Text>
        </View>
        {requiresEstimate && (
          <TextInput
            style={ui.input}
            keyboardType="decimal-pad"
            accessibilityLabel="估计经过秒数"
            placeholderTextColor={dim}
            value={estimate}
            onChangeText={setEstimate}
            placeholder="从本步起点至今，估计经过秒数"
          />
        )}
        <Text style={ui.body}>
          若已做了「{labels[action]}」，请按补记操作核对时间。没有继续操作时，可直接恢复提示。
        </Text>
        {late ? (
          <View style={ui.panel}>
            <Text style={ui.body}>补记「{labels[action]}」</Text>
            <Text style={ui.hint}>
              相对 {new Date(late.received.utc).toLocaleTimeString()} 估计时间。开始和完成请分别补记。
            </Text>
            <TextInput
              style={ui.input}
              value={lateSeconds}
              keyboardType="decimal-pad"
              accessibilityLabel="多少秒前"
              onChangeText={setLateSeconds}
              placeholder="多少秒前"
              placeholderTextColor={dim}
            />
            <Button label="取消补记" onPress={() => runner.setLate(null)} />
          </View>
        ) : (
          <Button label="需要补记操作" onPress={() => runner.setLate({ received: device.clock() })} />
        )}
        {abort}
      </>,
      <Button
        primary
        label={late ? '补记并恢复提示' : '状态未变，恢复提示'}
        disabled={
          (requiresEstimate && seconds(estimate) === undefined) || (!!late && backMs === undefined)
        }
        onPress={() =>
          runner.resume(
            s,
            requiresEstimate ? seconds(estimate) : undefined,
            late && backMs !== undefined ? { received: late.received, agoMs: backMs } : undefined,
          )
        }
      />,
    )
  if (black)
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="点按恢复显示"
        style={{ flex: 1, backgroundColor: 'black' }}
        onLongPress={caps?.listen ? () => runner.listen(s) : undefined}
        onPress={() => update({ kind: 'display', version, text: 'off' })}
      >
        <StatusBar hidden />
      </Pressable>
    )
  // Round once for both displays. Countdown rounds up, elapsed time counts full seconds.
  const passed = elapsed === null ? null : 1000 * (s.end ? Math.round : Math.floor)(elapsed / 1000)
  const shown =
    s.end || step.duration_s === null
      ? passed
      : remaining === null
        ? step.duration_s * 1000
        : due
          ? Math.floor(-remaining / 1000) * 1000
          : remaining
  const label = s.end
    ? '计时结束 · 用时'
    : elapsed === null
      ? labels[step.start] + '起计'
      : due
        ? '已超时 · 待确认'
        : remaining === null
          ? '观察 · 已过时间'
          : '距离' + labels[step.end]
  const compact = room < 506 || fontScale > 1.18
  const dialSize = Math.min(width - 40, compact ? 350 : (room - 270) / 1.06, 360)
  const progress =
    step.duration_s && elapsed !== null ? Math.min(1, Math.max(0, elapsed / (step.duration_s * 1000))) : null
  const nextCue =
    !s.end && !due
      ? [...step.cues]
          .sort((a, b) => a.at_s - b.at_s)
          .find((c) => cueInPhase(s.phase, c.text) && (elapsed === null || c.at_s * 1000 > elapsed))
      : undefined
  const last = [...s.events]
    .reverse()
    .find((e) => e.step_id === step.step_id && (isAction(e.kind) || e.kind === 'correction'))
  const dock = (
    <>
      <Text
        numberOfLines={3}
        style={[ui.hint, { color: redSafe ? '#d94d3f' : yellow }]}
        accessibilityLiveRegion="polite"
      >
        {receipt || '按实际动作确认，计时到零不会自动推进。'}
      </Text>
      {!late && (
        <Button
          primary
          accent={redSafe ? '#b53125' : actionColor[action]}
          icon={actionIcon(action)}
          label={labels[action]}
          onPress={() => runner.confirm(s, 'touch')}
        />
      )}
      <View style={ui.row}>
        {!!caps?.listen && (
          <Button
            label={runner.listening ? '聆听中' : '说话'}
            onPress={() => runner.listen(s)}
            icon={<Mic color={runner.listening ? yellow : text} size={18} />}
          />
        )}
        <Button
          label="重复"
          icon={<RotateCcw color={text} size={17} />}
          onPress={() => {
            const msg = answer(s, device.clock(), 'repeat')
            setReceipt(msg)
            speak(msg)
          }}
        />
        <Button
          label={s.mute ? '取消静音' : '静音'}
          icon={s.mute ? <Volume2 color={text} size={18} /> : <VolumeX color={text} size={18} />}
          onPress={() => {
            if (update({ kind: 'mute', version, text: s.mute ? 'off' : 'on' })) {
              device.stop()
              setReceipt(s.mute ? '恢复播报' : '已静音，实际时间继续记录')
            }
          }}
        />
      </View>
    </>
  )
  return frame(
    <>
      <View style={[ui.row, { alignItems: 'baseline' }]}>
        <Text
          style={[
            ui.title,
            { flex: 1, fontSize: short ? 19 : width < 355 ? 20 : 25 },
            redSafe && { color: '#e65647' },
          ]}
        >
          {physical[s.phase]} · {step.bath}
        </Text>
        <Text style={[ui.hint, { maxWidth: '34%' }, redSafe && { color: '#a83c31' }]} numberOfLines={1}>
          {step.name}
        </Text>
        <Text style={[ui.label, { color: redSafe ? '#b83e32' : '#dbd9c9' }]}>
          {String(s.index + 1).padStart(2, '0')} / {String(plan.resolved_steps.length).padStart(2, '0')}
        </Text>
      </View>
      {late ? (
        <View style={ui.panel}>
          <Text style={ui.body}>补记「{labels[action]}」</Text>
          <Text style={ui.hint}>
            相对 {new Date(late.received.utc).toLocaleTimeString()}{' '}
            估计动作发生时间。不确定时可只记录偏差。
          </Text>
          <TextInput
            style={ui.input}
            value={lateSeconds}
            keyboardType="decimal-pad"
            accessibilityLabel="多少秒前"
            onChangeText={setLateSeconds}
            placeholder="多少秒前"
            placeholderTextColor={dim}
          />
          <Button
            label={'确认补记' + labels[action]}
            disabled={backMs === undefined}
            primary
            onPress={() => {
              if (backMs === undefined) return
              const at = late.received
              if (
                update({
                  kind: action,
                  version,
                  origin: 'retrospective',
                  received: at,
                  occurred: { ...at, utc: at.utc - backMs, mono: at.mono - backMs },
                })
              )
                setReceipt('已补记 · ' + labels[action] + '，时间为估计值')
            }}
          />
          <Button label="取消补记" onPress={() => runner.setLate(null)} />
        </View>
      ) : (
        <>
          <View style={short ? [ui.row, { flexWrap: 'nowrap' }] : { gap: room < 550 ? 8 : 10 }}>
            <WindTimer
              size={short ? Math.min(270, width * 0.46) : dialSize}
              shown={shown}
              over={due}
              label={label}
              compact={compact}
              progress={progress}
            />
            <View style={{ gap: 6, flexShrink: 1 }}>
              <View
                testID="runtime-step-brief"
                style={{
                  backgroundColor: redSafe ? '#120403' : '#1B2325',
                  borderRadius: 11,
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                  gap: 4,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: redSafe ? '#4f1712' : '#364346',
                }}
              >
                <View style={[ui.row, { justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }]}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: text }} numberOfLines={1}>
                    {step.temperature_c !== null
                      ? step.temperature_c + ' °C · ' + step.temperature_point
                      : step.light}
                  </Text>
                  <Text style={[ui.hint, { fontSize: 12 }]} numberOfLines={1}>
                    {s.mute ? '已静音' : s.quiet ? '仅关键提示' : modes[s.mode]}
                  </Text>
                </View>
                <Text style={[ui.hint, { color: '#D7E0E1', fontSize: 13 }]} numberOfLines={2}>
                  {step.agitation}
                  {nextCue ? '　·　下个提示 +' + displayMs(nextCue.at_s * 1000) + ' ' + nextCue.text : ''}
                </Text>
              </View>
              <View style={[ui.row, { justifyContent: 'space-between', flexWrap: 'nowrap' }]}>
                <Text style={[ui.hint, { flexShrink: 1 }]} numberOfLines={1}>
                  待确认 <Text style={{ fontWeight: '700', color: text }}>{labels[action]}</Text>
                </Text>
                <Text style={[ui.hint, { flexShrink: 1, textAlign: 'right' }]} numberOfLines={1}>
                  下步 {following(s)}
                </Text>
              </View>
            </View>
          </View>
          <View style={ui.line} />
          <View style={[ui.row, { justifyContent: 'space-between' }]}>
            <Text style={[ui.hint, { fontVariant: ['tabular-nums'] }]}>
              {s.estimated ? '估计' : '已过'} {passed === null ? '—' : displayMs(passed)}
            </Text>
            <Text style={ui.hint}>
              {labels[step.start]} → {labels[step.end]}
            </Text>
          </View>
        </>
      )}
      <View style={ui.panel}>
        <Text style={ui.label}>
          本步条件 · {step.name}
          {step.temperature_c !== null
            ? '　·　' + step.temperature_point + ' ' + step.temperature_c + ' °C'
            : ''}
        </Text>
        <Text style={ui.body}>
          {step.agitation} · {step.light}
          {'\n'}
          {step.check} · {step.completion}
        </Text>
        <Text style={ui.hint}>
          {drill ? '演练参考' : '同罐胶卷'} · {plan.rolls.map((r) => r.name).join('、')}
        </Text>
        {step.cues.map((cue, i) => (
          <Text key={i} style={ui.hint}>
            +{displayMs(cue.at_s * 1000)}　{cue.text}
          </Text>
        ))}
        {step.temperature_c !== null && (
          <View style={ui.row}>
            <TextInput
              style={[ui.input, { flex: 1 }]}
              value={temp}
              onChangeText={setTemp}
              placeholderTextColor={dim}
              placeholder="实测 °C"
              keyboardType="decimal-pad"
            />
            <Button
              label="记实测温度"
              disabled={measuredTemp(temp) === undefined}
              onPress={() => {
                const value = measuredTemp(temp)
                if (
                  value &&
                  update({
                    kind: 'temperature',
                    version,
                    text: step.temperature_point + ' 实测 ' + value + ' °C',
                  })
                ) {
                  setTemp('')
                  setReceipt('已记录实测温度')
                }
              }}
            />
          </View>
        )}
      </View>
      {!late && (
        <Button
          label="刚才已操作，补记时间"
          onPress={() => runner.setLate({ received: device.clock() })}
        />
      )}
      <Text style={ui.label}>操作与偏差</Text>
      <TextInput
        style={ui.input}
        value={note}
        onChangeText={setNote}
        maxLength={500}
        placeholderTextColor={dim}
        placeholder="记录实际动作、偏差或更正原因"
      />
      <Button
        label="追加记录"
        disabled={!note.trim()}
        onPress={() => {
          if (update({ kind: 'note', version, text: note })) {
            setNote('')
            setReceipt('已保存记录')
          }
        }}
      />
      {last && !late && (
        <View style={ui.panel}>
          <Text style={ui.hint}>更正最近动作「{last.text}」· 填写上方原因与下方秒数，原事件保留。</Text>
          <TextInput
            style={ui.input}
            placeholderTextColor={dim}
            value={correctionSeconds}
            onChangeText={setCorrectionSeconds}
            keyboardType="decimal-pad"
            placeholder="实际发生在多少秒前"
          />
          <Button
            label="追加时间更正"
            disabled={correctionMs === undefined || !note.trim()}
            onPress={() => {
              if (correctionMs === undefined) return
              const at = device.clock()
              if (
                update({
                  kind: 'correction',
                  version,
                  text: note,
                  origin: 'retrospective',
                  correct: last.id,
                  occurred: { ...at, utc: at.utc - correctionMs, mono: at.mono - correctionMs },
                })
              ) {
                setReceipt('已追加更正')
                setCorrectionSeconds('')
                setNote('')
              }
            }}
          />
        </View>
      )}
      <Button label={showLog ? '收起记录' : '查看操作记录'} onPress={() => setShowLog(!showLog)} />
      {showLog &&
        s.events
          .filter((e) => !['audio', 'mode', 'quiet', 'display', 'mute'].includes(e.kind))
          .map((e) => (
            <Text key={e.id} style={ui.hint}>
              {new Date(e.occurred_at.utc).toLocaleTimeString()}　{e.text} {e.uncertainty}
            </Text>
          ))}
      <View style={ui.line} />
      <Modes mode={s.mode} change={(m) => update({ kind: 'mode', version, text: m })} />
      <Text style={ui.hint}>
        {runner.alarm && !due ? '已提交系统到时提醒，送达可能延迟。' : '请保持前台，当前无待发系统提醒。'}
        黑屏不能替代遮光，点按可恢复显示。{caps?.listen ? '黑屏时长按即可说话。' : ''}
      </Text>
      <View style={ui.row}>
        <Button
          label={s.quiet ? '恢复讲解' : '暂停讲解'}
          onPress={() => {
            if (update({ kind: 'quiet', version, text: s.quiet ? 'off' : 'on' })) {
              device.stop()
              setReceipt(s.quiet ? '讲解恢复' : '讲解暂停，保留关键提醒')
            }
          }}
        />
        <Button label="黑屏显示" onPress={() => update({ kind: 'display', version, text: 'on' })} />
      </View>
      {abort}
    </>,
    dock,
  )
}
