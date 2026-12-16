import React, { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, PanResponder, Platform, Pressable, Text, View } from 'react-native'
import { Rotate3D, RotateCcw } from 'lucide-react-native'
import type { Article } from '../catalog'
import { useVisualPack } from '../catalog/visualPack'
import { Carton } from './Carton'
import { C, style as s } from './kit'
import { objectOf } from './LibraryEntries'
import { ObjectArt } from './Objects'
import { projectFlingSteps, rubberBand, stepSpring, type SpringState } from './motion'
import { measureNode, useSharedTransition } from './SharedTransition'

const cartons = ['正面', '端面', '背面', '侧面']
const cards = ['正面', '背面']
const formats = {
  box: '纸盒',
  '135': '135',
  '120': '120',
  sheet: '页片',
  can: '片罐',
  slide: '片框',
  card: '档案卡',
}
type Format = keyof typeof formats
const objectHeight = { box: 212, card: 182 }
const controlsHeight = 44

const yawSpringCfg = { stiffness: 185, damping: 18, precision: 0.12 }
const tiltSpringCfg = { stiffness: 170, damping: 17, precision: 0.08 }
const liftSpringCfg = { stiffness: 220, damping: 20, precision: 0.05 }

function Turntable({ item, card, sources }: { item: Article; card: boolean; sources: () => void }) {
  const faces = card ? cards : cartons
  const targets = card ? [12, 175] : [26, 82, 166, 264]
  const index = (turn: number) => ((turn % faces.length) + faces.length) % faces.length
  const yaw = (turn: number) => Math.floor(turn / faces.length) * 360 + targets[index(turn)]
  const [face, setFace] = useState(0)
  const [pose, draw] = useState({ angle: yaw(0), tilt: 0, lift: 0, glare: 0 })
  const stageBox = useRef({ w: 320, h: 212 })
  const motion = useRef<{
    turn: number
    start: number
    dist: number
    frame: number
    lastTs: number
    reduced: boolean
    dragging: boolean
    yaw: SpringState
    tilt: SpringState
    lift: SpringState
    glare: SpringState
    targetYaw: number
    targetTilt: number
    targetLift: number
    targetGlare: number
  }>({
    turn: 0,
    start: yaw(0),
    dist: 0,
    frame: 0,
    lastTs: 0,
    reduced: true,
    dragging: false,
    yaw: { value: yaw(0), velocity: 0 },
    tilt: { value: 0, velocity: 0 },
    lift: { value: 0, velocity: 0 },
    glare: { value: 0, velocity: 0 },
    targetYaw: yaw(0),
    targetTilt: 0,
    targetLift: 0,
    targetGlare: 0,
  }).current

  const syncDraw = () =>
    draw({
      angle: motion.yaw.value,
      tilt: motion.tilt.value,
      lift: motion.lift.value,
      glare: motion.glare.value,
    })

  const runSpring = () => {
    if (motion.frame) return
    motion.lastTs = performance.now()
    const tick = (now: number) => {
      motion.frame = 0
      const dt = (now - motion.lastTs) / 1000
      motion.lastTs = now
      if (motion.reduced || motion.dragging) return
      const rY = stepSpring(motion.yaw, motion.targetYaw, dt, yawSpringCfg)
      const rT = stepSpring(motion.tilt, motion.targetTilt, dt, tiltSpringCfg)
      const rL = stepSpring(motion.lift, motion.targetLift, dt, liftSpringCfg)
      const rG = stepSpring(motion.glare, motion.targetGlare, dt, tiltSpringCfg)
      motion.yaw = rY.state
      motion.tilt = rT.state
      motion.lift = rL.state
      motion.glare = rG.state
      syncDraw()
      if (rY.settled && rT.settled && rL.settled && rG.settled) {
        motion.turn = index(motion.turn)
        motion.targetYaw = yaw(motion.turn)
        motion.yaw = { value: motion.targetYaw, velocity: 0 }
        setFace(motion.turn)
        syncDraw()
        return
      }
      motion.frame = requestAnimationFrame(tick)
    }
    motion.frame = requestAnimationFrame(tick)
  }

  useEffect(() => {
    let live = true
    AccessibilityInfo.isReduceMotionEnabled().then((on) => {
      if (live) motion.reduced = on
    })
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (on) => {
      motion.reduced = on
    })
    return () => {
      live = false
      sub.remove()
      cancelAnimationFrame(motion.frame)
    }
  }, [motion])

  const settle = (turn: number, releaseDegPerSec = 0) => {
    cancelAnimationFrame(motion.frame)
    motion.frame = 0
    motion.dragging = false
    motion.turn = turn
    const to = yaw(turn)
    setFace(index(turn))
    if (motion.reduced) {
      motion.turn = index(turn)
      motion.targetYaw = yaw(motion.turn)
      motion.yaw = { value: motion.targetYaw, velocity: 0 }
      motion.tilt = { value: 0, velocity: 0 }
      motion.lift = { value: 0, velocity: 0 }
      motion.glare = { value: 0, velocity: 0 }
      motion.targetTilt = 0
      motion.targetLift = 0
      motion.targetGlare = 0
      syncDraw()
      return
    }
    motion.targetYaw = to
    motion.targetTilt = 0
    motion.targetLift = 0
    motion.targetGlare = 0
    motion.yaw.velocity = Math.max(-540, Math.min(540, releaseDegPerSec))
    runSpring()
  }

  const [gesture] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => {
        if (g.numberActiveTouches !== 1) return false
        const absX = Math.abs(g.dx)
        const absY = Math.abs(g.dy)
        if (absX < 6 && absY < 10) return false
        if (absX < absY * 1.1) return false
        motion.dist = g.dx
        return true
      },
      onPanResponderGrant: () => {
        cancelAnimationFrame(motion.frame)
        motion.frame = 0
        motion.dragging = true
        motion.start = motion.yaw.value
        motion.lift = { value: 7, velocity: 0 }
        syncDraw()
      },
      onPanResponderMove: (_, g) => {
        const distance = motion.dist + g.dx
        const direction = distance < 0 ? 1 : -1
        const next = yaw(motion.turn + direction)
        const progress = Math.min(1.45, Math.abs(distance) / 132)
        motion.yaw = { value: motion.start + (next - motion.start) * progress, velocity: 0 }
        motion.tilt = { value: rubberBand(-g.dy, 28, 84), velocity: 0 }
        motion.glare = { value: Math.max(-1, Math.min(1, distance / 110)), velocity: 0 }
        motion.lift = { value: 7, velocity: 0 }
        syncDraw()
      },
      onPanResponderRelease: (_, g) => {
        const distance = motion.dist + g.dx
        const vxPxPerSec = g.vx * 1000
        const deltaSteps = motion.reduced
          ? Math.abs(distance) > 32
            ? -Math.sign(distance)
            : 0
          : projectFlingSteps(distance, vxPxPerSec, 32, faces.length > 2 ? 2 : 1)
        const degPerSec = -vxPxPerSec * 0.42
        settle(motion.turn + deltaSteps, degPerSec)
      },
      onPanResponderTerminate: () => settle(motion.turn),
    }),
  )

  // Subtle pointer-driven specular tilt panel on desktop/trackpad hover with spring return.
  const onHoverMove = (e: { nativeEvent: unknown }) => {
    const ne = e.nativeEvent as {
      pointerType?: string
      offsetX?: number
      offsetY?: number
      locationX?: number
      locationY?: number
    }
    if (Platform.OS !== 'web' || motion.reduced || motion.dragging || ne.pointerType !== 'mouse') return
    const { w, h } = stageBox.current
    if (!w || !h) return
    const px = ne.offsetX ?? ne.locationX ?? w / 2
    const py = ne.offsetY ?? ne.locationY ?? h / 2
    const nx = Math.max(-1, Math.min(1, (px / w) * 2 - 1))
    const ny = Math.max(-1, Math.min(1, (py / h) * 2 - 1))
    motion.targetYaw = yaw(motion.turn) + nx * 10
    motion.targetTilt = -ny * 12
    motion.targetLift = 3.5
    motion.targetGlare = nx * 0.95
    runSpring()
  }
  const onHoverLeave = () => {
    if (Platform.OS !== 'web' || motion.dragging) return
    motion.targetYaw = yaw(motion.turn)
    motion.targetTilt = 0
    motion.targetLift = 0
    motion.targetGlare = 0
    if (!motion.reduced) runSpring()
  }

  const isBack = faces[face] === '背面' && item.sources.length > 0
  return (
    <View>
      <View
        testID="library-object"
        onLayout={(e) => {
          stageBox.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height }
        }}
        onPointerMove={onHoverMove}
        onPointerLeave={onHoverLeave}
        {...gesture.panHandlers}
        style={Platform.OS === 'web' ? ({ touchAction: 'pan-y', cursor: 'grab' } as object) : undefined}
      >
        <Pressable
          testID="library-box"
          accessibilityRole="button"
          accessibilityLabel={item.title + '，' + faces[face]}
          accessibilityHint={isBack ? '查看这款胶片的出处' : '查看下一面'}
          onPress={() => (isBack ? sources() : settle(motion.turn + 1, 180))}
        >
          <View pointerEvents="none">
            <Carton
              item={item}
              angle={pose.angle}
              tilt={pose.tilt}
              glare={pose.glare}
              lift={pose.lift}
              card={card}
              height={card ? objectHeight.card : objectHeight.box}
            />
          </View>
        </Pressable>
      </View>
      <View style={[s.spread, { paddingHorizontal: 12, gap: 3, minHeight: controlsHeight }]}>
        <Pressable
          testID="library-reset"
          accessibilityLabel="复位"
          accessibilityRole="button"
          onPress={() => settle(0)}
          style={[s.row, { minHeight: 44, paddingHorizontal: 4, gap: 5 }]}
        >
          <RotateCcw color={C.hint} size={16} />
          <Text style={s.meta}>复位</Text>
        </Pressable>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <View style={[s.row, { gap: 6 }]}>
            <Text testID="library-face" accessibilityLiveRegion="polite" style={s.meta}>
              {faces[face]}
            </Text>
            {isBack && (
              <Pressable
                testID="library-box-sources"
                accessibilityRole="button"
                hitSlop={10}
                onPress={sources}
              >
                <Text style={{ color: C.green, fontWeight: '700', fontSize: 13 }}>查出处 ↓</Text>
              </Pressable>
            )}
          </View>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {faces.map((v, i) => (
              <View
                key={v}
                style={{
                  height: 3,
                  width: i === face ? 14 : 5,
                  backgroundColor: i === face ? C.accent : '#bec4bc',
                }}
              />
            ))}
          </View>
        </View>
        <Pressable
          testID="library-turn"
          accessibilityLabel={'转到' + faces[(face + 1) % faces.length]}
          accessibilityRole="button"
          onPress={() => settle(motion.turn + 1)}
          style={[s.row, { minHeight: 44, paddingHorizontal: 4, gap: 5 }]}
        >
          <Rotate3D size={19} color={C.ink} />
          <Text style={[s.meta, { color: C.ink }]}>{card ? '翻面' : '转面'}</Text>
        </Pressable>
      </View>
    </View>
  )
}

export function Specimen({
  a,
  sources,
  packagingMode = false,
}: {
  a: Article
  sources: () => void
  packagingMode?: boolean
}) {
  const { texturesFor } = useVisualPack()
  const hasRealPhoto = Boolean(texturesFor(a.id, a.links?.map((l) => l.id))?.front)
  const origin: Format = packagingMode ? 'box' : objectOf(a.id)
  const choices: Format[] = packagingMode
    ? ['box']
    : a.id === 'pdf-hp5'
      ? ['box', '135', '120', 'sheet']
      : origin === 'can' || origin === 'slide'
        ? [origin, 'box']
        : [origin]
  const [format, set] = useState<Format>(origin)
  const rotatable = format === 'box' || format === 'card'
  const stageRef = useRef<View>(null)
  const { flyingId, land } = useSharedTransition()
  const hiding = flyingId === a.id && rotatable
  useEffect(() => {
    if (!rotatable) return
    const timer = requestAnimationFrame(() => {
      measureNode(stageRef.current, (rect) => {
        if (rect) land(a.id, rect)
      })
    })
    return () => cancelAnimationFrame(timer)
  }, [a.id, rotatable])
  return (
    <View style={{ gap: 7 }}>
      <View style={{ backgroundColor: '#e9ece6', borderRadius: 12, paddingTop: 8, paddingBottom: 5 }}>
        <View style={[s.spread, { paddingHorizontal: 14, paddingTop: 4 }]}>
          <Text style={s.meta}>
            {format === 'box' && hasRealPhoto
              ? '实拍外盒 · 3D 纸盒'
              : format === 'card'
                ? '资料摘录 · 档案卡'
                : '物件示意 · ' + formats[format]}
          </Text>
          {rotatable && (
            <Text style={s.meta} numberOfLines={1}>
              ↔ 拖转 / 倾看
            </Text>
          )}
        </View>
        <View ref={stageRef} collapsable={false} style={{ opacity: hiding ? 0 : 1 }}>
          {rotatable ? (
            <Turntable key={format} item={a} sources={sources} card={format === 'card'} />
          ) : (
            <ObjectArt
              id={a.id}
              variant={format}
              width="100%"
              height={(origin === 'box' ? objectHeight.box : objectHeight.card) + controlsHeight}
            />
          )}
        </View>
      </View>
      {choices.length > 1 && (
        <View style={[s.row, { gap: 4, backgroundColor: C.muted, borderRadius: 10, padding: 3 }]}>
          {choices.map((v) => (
            <Pressable
              key={v}
              accessibilityRole="button"
              accessibilityState={{ selected: format === v }}
              onPress={() => set(v)}
              style={{
                minHeight: 44,
                flex: 1,
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: format === v ? C.ink : undefined,
                borderRadius: 8,
              }}
            >
              <Text style={{ fontSize: 15, fontWeight: '600', color: format === v ? 'white' : C.ink }}>
                {formats[v]}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  )
}
