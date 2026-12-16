import { uid } from '../domain'
import type { Clock } from './engine'

// Some Android speech services never resolve when the engine or language pack
// is unavailable. Only use this for passive checks, never a permission dialog.
export async function probeAudio<T>(read: () => Promise<T>, limitMs = 4000): Promise<T | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      read(),
      new Promise<undefined>((resolve) => {
        timer = setTimeout(() => resolve(undefined), limitMs)
      }),
    ])
  } catch {
    return undefined
  } finally {
    clearTimeout(timer)
  }
}

export type Capabilities = {
  voice: string | null
  listen: boolean
  notifications: boolean
  summary: string
}
export type Device = {
  native: boolean
  darkroomBars?: (mode: 'normal' | 'dark' | 'black') => void
  clock: () => Clock
  inspect: (request?: boolean) => Promise<Capabilities>
  speak: (text: string, onResult: (msg: string) => void) => void
  stop: () => void
  listen: (
    onFinal: (text: string, confidence: number, spoken?: Clock) => void,
    onEnd: (reason: string) => void,
  ) => void
  cancel: () => void
  observe: (
    sessionId: string,
    onEvent: (event: 'route' | 'interrupted' | 'resumed' | 'alarm', text: string) => void,
  ) => () => void
  alarm: (sessionId: string, remaining: number | null, mute: boolean) => Promise<boolean>
}
let domain = 'js-' + uid()
// The fallback clock does not attest continuity across tab or OS suspension.
export function suspendPreview() {
  domain = 'js-' + uid()
}
export const previewDevice: Device = {
  native: false,
  clock: () => ({ utc: Date.now(), mono: performance.now(), origin: domain }),
  inspect: async () => ({
    voice: null,
    listen: false,
    notifications: false,
    summary: '网页预览仅支持前台计时与按钮。语音、音频路由和系统提醒请在开发构建中检测。',
  }),
  speak: () => {},
  stop: () => {},
  listen: (_, end) => end('请使用按钮'),
  cancel: () => {},
  observe: () => () => {},
  alarm: async () => false,
}
