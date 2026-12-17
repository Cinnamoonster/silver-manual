import { Platform, Vibration } from 'react-native'

export type DarkroomCueTone = 'agitation' | 'prepare' | 'target'

let audioCtx: AudioContext | null = null

function webPip(freq: number, startOffsetS: number, durS: number, gain = 0.08) {
  if (typeof window === 'undefined') return
  const Ctor =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return
  if (!audioCtx) audioCtx = new Ctor()
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {})
  }
  const now = audioCtx.currentTime + startOffsetS
  const osc = audioCtx.createOscillator()
  const amp = audioCtx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(freq, now)
  amp.gain.setValueAtTime(0.0001, now)
  amp.gain.exponentialRampToValueAtTime(gain, now + 0.015)
  amp.gain.exponentialRampToValueAtTime(0.0001, now + durS)
  osc.connect(amp)
  amp.connect(audioCtx.destination)
  osc.start(now)
  osc.stop(now + durS + 0.02)
}

/**
 * Plays distinct darkroom audio pips on web and distinct tactile vibration
 * patterns on native Android/iOS so the photographer can distinguish agitation,
 * 10-second warning, and bath completion even when TTS speech is muted.
 */
export function playDarkroomCue(tone: DarkroomCueTone, muted: boolean): void {
  if (Platform.OS === 'web') {
    if (muted) return
    try {
      if (tone === 'agitation') {
        webPip(520, 0, 0.11)
        webPip(520, 0.16, 0.11)
      } else if (tone === 'prepare') {
        webPip(660, 0, 0.18)
      } else {
        webPip(880, 0, 0.16, 0.1)
        webPip(880, 0.22, 0.16, 0.1)
        webPip(1046, 0.44, 0.24, 0.11)
      }
    } catch {}
    return
  }
  try {
    if (tone === 'agitation') {
      Vibration.vibrate([0, 110, 80, 110])
    } else if (tone === 'prepare') {
      Vibration.vibrate([0, 180])
    } else {
      Vibration.vibrate([0, 260, 110, 260, 110, 340])
    }
  } catch {}
}
