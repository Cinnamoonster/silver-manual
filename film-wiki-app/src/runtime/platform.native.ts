import { requireOptionalNativeModule } from 'expo'
import { Platform } from 'react-native'
import * as Speech from 'expo-speech'
import * as Alerts from 'expo-notifications'
import { ExpoSpeechRecognitionModule as STT } from 'expo-speech-recognition'
import { previewDevice, probeAudio, type Device } from './device'
import type { Clock } from './engine'

type NativeClock = {
  reading(): { origin: string; mono: number }
  route(): string
  darkroomBars?: Device['darkroomBars']
  speechFocus?(enable: boolean): boolean
  offlineVoices(): Promise<string[]>
  mandarinAvailable(): boolean
  addListener(
    name: 'onAudio',
    fn: (e: { event: 'route' | 'interrupted' | 'resumed'; route: string }) => void,
  ): { remove(): void }
}
const native = requireOptionalNativeModule<NativeClock>('FilmClock')
const channel = 'film-target'
let selected: string | undefined
let speaking = 0
let release: (() => void) | undefined
let alarmQueue = Promise.resolve(false)
let alarmVersion = 0
let focusTimeout: ReturnType<typeof setTimeout> | undefined

function releaseFocus() {
  clearTimeout(focusTimeout)
  native?.speechFocus?.(false)
}

export const device: Device = {
  native: true,
  darkroomBars: (mode) => native?.darkroomBars?.(mode),
  clock() {
    const read = native?.reading()
    return read ? { ...read, utc: Date.now() } : previewDevice.clock()
  },
  async inspect(request = false) {
    const local =
      Platform.OS === 'android'
        ? ((native && (await probeAudio(() => native.offlineVoices()))) ?? [])
        : null
    const voices = local?.length === 0 ? [] : ((await probeAudio(Speech.getAvailableVoicesAsync)) ?? [])
    const voice = voices.find(
      (v) =>
        /^zh[-_](CN|Hans)/i.test(v.language) &&
        (local === null || local?.some((id) => id === v.identifier)),
    )
    selected = voice?.identifier
    let mic = false,
      installed = false,
      notifications = false
    try {
      mic = (
        request
          ? await STT.requestMicrophonePermissionsAsync()
          : await STT.getMicrophonePermissionsAsync()
      ).granted
      installed =
        Platform.OS === 'ios'
          ? native?.mandarinAvailable() === true
          : STT.isRecognitionAvailable() &&
            STT.supportsOnDeviceRecognition() &&
            (await probeAudio(() => STT.getSupportedLocales({})))?.installedLocales.some((lang) =>
              /^zh[-_](CN|Hans)/i.test(lang),
            ) === true
    } catch {}
    try {
      if (request && Platform.OS === 'android')
        await Alerts.setNotificationChannelAsync(channel, {
          name: '本步到时',
          importance: Alerts.AndroidImportance.HIGH,
          sound: 'default',
        })
      notifications = (
        request ? await Alerts.requestPermissionsAsync() : await Alerts.getPermissionsAsync()
      ).granted
    } catch {}
    let output = '音频输出未检测'
    try {
      output = native?.route() ?? output
    } catch {}
    const summary = [
      voice ? '中文音色 · ' + voice.name + '，请断网试播' : '未发现中文音色',
      mic ? '麦克风已允许' : '麦克风未授权',
      installed ? '支持本机中文识别，实际可用性请试说' : '本机中文识别未确认，请使用按钮',
      notifications ? '系统提醒已允许' : '未开启系统提醒',
      output,
      native ? '设备连续时钟' : '仅前台时钟，切后台后请核对',
    ].join(' · ')
    return { voice: selected ?? null, listen: mic && installed, notifications, summary }
  },
  stop() {
    speaking++
    releaseFocus()
    void Speech.stop().catch(() => {})
  },
  speak(text, result) {
    const token = ++speaking
    releaseFocus()
    const finish = (message: string) => {
      if (token !== speaking) return
      speaking++
      releaseFocus()
      result(message)
    }
    void Speech.stop()
      .then(() => {
        if (token !== speaking) return
        if (!selected) {
          finish('没有可用中文音色')
          return
        }
        if (native?.speechFocus?.(true) === false) return finish('播放失败，音频被占用，请看屏幕')
        // A faulty synthesizer can fail to send its terminal callback.
        if (Platform.OS === 'android')
          focusTimeout = setTimeout(() => {
            if (token !== speaking) return
            void Speech.stop().catch(() => {})
            finish('播放失败，语音服务超时，请看屏幕')
          }, 30000)
        Speech.speak(text, {
          voice: selected,
          language: 'zh-CN',
          onStart: () => {
            if (token === speaking) result('开始播放')
          },
          onDone: () => finish('播放结束'),
          onStopped: () => finish('播放中断'),
          onError: () => finish('播放失败，请看屏幕'),
        })
      })
      .catch(() => finish('播放失败，请看屏幕'))
  },
  cancel() {
    release?.()
  },
  listen(final, end) {
    if (release) return
    const subscriptions: { remove: () => void }[] = []
    const timeout = setTimeout(() => finish('识别超时，请用按钮'), 12000)
    const finish = (msg: string) => {
      if (release !== cancel) return
      release = undefined
      clearTimeout(timeout)
      subscriptions.forEach((l) => l.remove())
      try {
        STT.abort()
      } catch {}
      end(msg)
    }
    const cancel = () => finish('')
    release = cancel
    const token = ++speaking
    releaseFocus()
    void Speech.stop()
      .then(async () => {
        await new Promise<void>((resolve) => setTimeout(resolve, 250))
        if (token !== speaking || release !== cancel) return cancel()
        if ((await STT.getStateAsync()) !== 'inactive') return finish('麦克风占用中，请使用按钮')
        if (release !== cancel || token !== speaking) return cancel()
        let spoken: Clock | undefined
        subscriptions.push(
          STT.addListener('speechend', () => {
            spoken = device.clock()
          }),
          STT.addListener('result', (r) => {
            if (!r.isFinal || release !== cancel) return
            const value = r.results[0]
            finish('')
            if (value) final(value.transcript, value.confidence, spoken)
          }),
          STT.addListener('end', () => finish('没有听清，请使用按钮')),
          STT.addListener('error', () => finish('本机识别不可用，请使用按钮')),
        )
        STT.start({
          lang: 'zh-CN',
          requiresOnDeviceRecognition: true,
          continuous: false,
          interimResults: false,
          iosVoiceProcessingEnabled: true,
          recordingOptions: { persist: false },
        })
      })
      .catch(() => finish('本机识别未开启，请使用按钮'))
  },
  observe(id, listener) {
    const audio = native?.addListener('onAudio', (e) => listener(e.event, e.route))
    const alarm = Alerts.addNotificationResponseReceivedListener((e) => {
      if (e.notification.request.content.data?.sessionId === id) listener('alarm', '用户操作了到时通知')
    })
    return () => {
      audio?.remove()
      alarm.remove()
    }
  },
  alarm(id, ms, mute) {
    // Serial updates prevent an earlier scheduling call surviving a new step.
    const revision = ++alarmVersion
    const target = device.clock().mono + (ms ?? 0)
    alarmQueue = alarmQueue
      .then(async () => {
        if (revision !== alarmVersion) return false
        const identifier = 'film-' + id
        await Alerts.cancelScheduledNotificationAsync(identifier)
        const seconds = Math.ceil((target - device.clock().mono) / 1000)
        if (ms === null || seconds < 1 || mute || revision !== alarmVersion) return false
        if (!(await Alerts.getPermissionsAsync()).granted) return false
        await Alerts.scheduleNotificationAsync({
          identifier,
          content: {
            title: '本步已到计划时间',
            body: '请核对罐内实际状态，返回应用记录操作。',
            sound: 'default',
            data: { sessionId: id },
          },
          trigger: {
            type: Alerts.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds,
            channelId: channel,
            repeats: false,
          },
        })
        return true
      })
      .catch(() => false)
    return alarmQueue
  },
}
