import React, { createContext, useContext, useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, StyleSheet, View } from 'react-native'
import type { Summary } from '../catalog'
import { Carton } from './Carton'
import { stepSpring, type SpringState } from './motion'

export type ScreenRect = { x: number; y: number; width: number; height: number }

export type HeroLaunch = {
  item: Summary
  from: ScreenRect
  fromAngle: number
  fromTilt: number
  card: boolean
}

type TransitionAPI = {
  flyingId: string | null
  launch: (payload: HeroLaunch) => void
  land: (id: string, to: ScreenRect) => void
  cancel: () => void
}

const noop = () => {}
const TransitionContext = createContext<TransitionAPI>({
  flyingId: null,
  launch: noop,
  land: noop,
  cancel: noop,
})

export const useSharedTransition = () => useContext(TransitionContext)

// Measure a RN View in window coordinates safely on Web, iOS and Android.
export function measureNode(node: View | null, done: (rect: ScreenRect | null) => void) {
  if (!node || typeof node.measureInWindow !== 'function') {
    done(null)
    return
  }
  try {
    node.measureInWindow((x, y, width, height) => {
      if (Number.isFinite(x) && Number.isFinite(y) && width > 4 && height > 4) {
        done({ x, y, width, height })
      } else {
        done(null)
      }
    })
  } catch {
    done(null)
  }
}

type Flight = HeroLaunch & {
  to: ScreenRect | null
  progress: number
}

export function SharedTransitionProvider({ children }: { children: React.ReactNode }) {
  const [flight, setFlight] = useState<Flight | null>(null)
  const reduced = useRef(false)
  const frame = useRef(0)
  const spring = useRef<SpringState>({ value: 0, velocity: 0 })
  const lastTs = useRef(0)
  const watchdog = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    let live = true
    AccessibilityInfo.isReduceMotionEnabled().then((on) => {
      if (live) reduced.current = on
    })
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (on) => {
      reduced.current = on
    })
    const onScroll = () => {
      if (frame.current || watchdog.current) stop()
    }
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('scroll', onScroll, true)
    }
    return () => {
      live = false
      sub.remove()
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('scroll', onScroll, true)
      }
      cancelAnimationFrame(frame.current)
      if (watchdog.current) clearTimeout(watchdog.current)
    }
  }, [])

  const stop = () => {
    cancelAnimationFrame(frame.current)
    frame.current = 0
    if (watchdog.current) {
      clearTimeout(watchdog.current)
      watchdog.current = null
    }
    setFlight(null)
  }

  const launch = (payload: HeroLaunch) => {
    if (reduced.current) return
    cancelAnimationFrame(frame.current)
    frame.current = 0
    if (watchdog.current) clearTimeout(watchdog.current)
    spring.current = { value: 0, velocity: 0.6 }
    setFlight({ ...payload, to: null, progress: 0 })
    // Never leave the overlay stuck if the target article has no Specimen.
    watchdog.current = setTimeout(stop, 420)
  }

  const land = (id: string, to: ScreenRect) => {
    setFlight((current) => {
      if (!current || current.item.id !== id || current.to) return current
      if (watchdog.current) {
        clearTimeout(watchdog.current)
        watchdog.current = setTimeout(stop, 380)
      }
      lastTs.current = performance.now()
      const cfg = { stiffness: 290, damping: 27, precision: 0.015 }
      const tick = (now: number) => {
        frame.current = 0
        const dt = (now - lastTs.current) / 1000
        lastTs.current = now
        const res = stepSpring(spring.current, 1, dt, cfg)
        spring.current = res.state
        if (res.settled) {
          stop()
          return
        }
        setFlight((prev) => (prev ? { ...prev, progress: res.state.value } : null))
        frame.current = requestAnimationFrame(tick)
      }
      frame.current = requestAnimationFrame(tick)
      return { ...current, to }
    })
  }

  const lerp = (a: number, b: number, t: number) => a + (b - a) * t
  const overlay = (() => {
    if (!flight || !flight.to) return null
    const t = flight.progress
    const clamped = Math.max(0, Math.min(1.08, t))
    const left = lerp(flight.from.x, flight.to.x, clamped)
    const top = lerp(flight.from.y, flight.to.y, clamped)
    const width = Math.max(40, lerp(flight.from.width, flight.to.width, clamped))
    const height = Math.max(40, lerp(flight.from.height, flight.to.height, clamped))
    const targetAngle = flight.card ? 12 : 26
    const angle = lerp(flight.fromAngle, targetAngle, clamped)
    const tilt = lerp(flight.fromTilt, 0, clamped)
    const lift = Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 14
    const glare = Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 0.9
    return (
      <View testID="library-hero-flight" pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View
          style={{
            position: 'absolute',
            left,
            top,
            width,
            height,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Carton
            item={flight.item}
            card={flight.card}
            angle={angle}
            tilt={tilt}
            lift={lift}
            glare={glare}
            height={height}
          />
        </View>
      </View>
    )
  })()

  return (
    <TransitionContext.Provider
      value={{
        flyingId: flight?.to ? flight.item.id : null,
        launch,
        land,
        cancel: stop,
      }}
    >
      <View style={{ flex: 1 }}>
        {children}
        {overlay}
      </View>
    </TransitionContext.Provider>
  )
}
