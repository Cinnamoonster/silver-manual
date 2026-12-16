import React, { useEffect, useId, useRef, useState } from 'react'
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native'
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as Ink,
  Use,
} from 'react-native-svg'

// Diagram coordinates only. ILFORD's edge sequence (doc-hp5 p.1) stays fixed
// on the film as the camera aperture changes (S027, Roll Film, printed p.110).
const edges = Array.from({ length: 19 }, (_, n) => n + 1)
const span = 12 * 92
const accent = '#ffae55'
const web = Platform.OS === 'web'
const digits = (n: number) => String(n).padStart(2, '0')

function Spool({ count, selected, compact }: { count: number; selected: number; compact: boolean }) {
  const id = 'roll' + useId().replace(/[^a-z0-9]/gi, '')
  const paint = (name: string) => 'url(#' + id + name + ')'
  const step = span / count
  const width = (88 * 12) / count
  const center = (selected + 0.5) * step
  const motion = useRef({ x: center, reduced: true }).current
  const [x, slide] = useState(center)
  useEffect(() => {
    if (compact) return
    const change = (value: boolean) => {
      motion.reduced = value
    }
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', change)
    AccessibilityInfo.isReduceMotionEnabled().then(change)
    return () => subscription.remove()
  }, [compact, motion])
  useEffect(() => {
    const start = performance.now()
    const from = motion.x
    let frame = 0
    const advance = () => {
      const t =
        compact || motion.reduced || from === center ? 1 : Math.min(1, (performance.now() - start) / 170)
      motion.x = center + (from - center) * (1 - t) ** 3
      slide(motion.x)
      if (t < 1) frame = requestAnimationFrame(advance)
    }
    advance()
    return () => cancelAnimationFrame(frame)
  }, [compact, center, motion])

  const offset = 193 - x
  const near = Math.floor(x / step)
  const frames = [near - 2, near - 1, near, near + 1, near + 2].filter((n) => n >= 0 && n < count)
  const gradient = (name: string, colors: string[], vertical = false) => (
    <LinearGradient id={id + name} x1="0" x2={vertical ? '0' : '1'} y1="0" y2={vertical ? '1' : '0'}>
      {colors.map((color, i) => (
        <Stop key={i} offset={i / (colors.length - 1)} stopColor={color} />
      ))}
    </LinearGradient>
  )

  return (
    // Android caches the gate's clip path. Recreate it when the aperture changes.
    <Svg
      key={count}
      width="100%"
      height={compact ? 88 : 146}
      viewBox={compact ? '0 -5 277 160' : '0 0 332 146'}
    >
      <Defs>
        {gradient('rim', ['#070b0a', '#414748', '#191d1d', '#080b0b', '#202425', '#070b09'])}
        {gradient('paper', ['#9e8458', '#ead8ab', '#ddc497', '#a4906e', '#dfc496'])}
        {gradient('turn', ['#463527', '#bca377', '#f6deaf', '#e2c895', '#c4a46c', '#7d633b', '#342718'])}
        {gradient('base', ['#172324', '#31403b', '#253331', '#0d1715'])}
        {gradient('sky', ['#73827d', '#c9d3c5', '#eff0db'], true)}
        {gradient('shade', ['#000', '#2c2a21', '#edeac7', '#f8f3d6', '#898673', '#030404', '#000'])}
        <ClipPath id={id + 'strip'}>
          <Rect x={50} y={15} width={267} height={108} />
        </ClipPath>
        <ClipPath id={id + 'gate'}>
          <Rect x={-width / 2} width={width} height={88} />
        </ClipPath>
        {/* Original engraved landscape, repeated like a contact strip. */}
        <G id={id + 'hills'}>
          <Rect width={132} height={88} fill={paint('sky')} />
          <Circle cx={91} cy={23} r={12} fill="#faf9e4" />
          <Path d="M0 30L13 23L25 33L36 30L53 42L72 30L83 36L109 22L132 37V88H0Z" fill="#84948e" />
          <Path d="M0 52L28 33L51 48L69 53L92 46L132 28V88H0Z" fill="#526562" />
          <Path d="M0 44L38 55L53 51L89 65L132 46V88H0Z" fill="#263b3c" />
          <Path d="M0 64H132V88H0Z" fill="#b4c3ba" />
          <Path d="M0 64L36 74L53 71L88 65L132 79V64Z" fill="#718982" />
          <Path d="M64 68h26m-6 3h17M46 78h40m-57-5h25" stroke="#ebf1de" opacity=".8" />
          <Path d="M0 69L38 76L71 88H0ZM90 88L132 73V88Z" fill="#102424" />
          <Path d="M35 75l-7-1 4-8h-2l5-16 5 16h-2l4 10zM45 79l-4-1 4-15 5 17z" fill="#102424" />
        </G>
      </Defs>
      <G transform={compact ? 'rotate(-9 136 74)' : undefined}>
        {/* Paper is behind the translucent film. Only its rolled edge peeks out below. */}
        <Path d="M40 23Q187 31 309 21L309 128Q231 140 163 131T40 134Z" fill="#806447" />
        <Path d="M40 23Q187 31 309 21L309 126Q231 138 163 129T40 132Z" fill={paint('paper')} />
        <Path d="M82 125Q112 122 161 128T307 126" stroke="#fbefd7" opacity=".7" fill="none" />
        <G clipPath={paint('strip')}>
          <Rect x={50} y={15} width={267} height={108} fill={paint('base')} />
          <G transform={'translate(' + offset + ' 0)'}>
            {[-28, span + 28].map((end) => (
              <G key={end} transform={'translate(' + end + ' 63)'}>
                <Ink textAnchor="middle" fontSize={11} fontWeight="800" fill="#cbd7bc">
                  HP5 PLUS
                </Ink>
                <Path d="M-23 8H10V5L23 9L10 13V10H-23Z" fill="#cbd7bc" />
              </G>
            ))}
            {/* Crop the landscape to the chosen gate without stretching the scene. */}
            {frames.map((n) => (
              <G key={n} transform={`translate(${(n + 0.5) * step} 27)`} clipPath={paint('gate')}>
                <G transform={n % 2 ? 'translate(66 0) scale(-1 1)' : 'translate(-66 0)'}>
                  <Use href={'#' + id + 'hills'} />
                  {n % 3 === 1 && (
                    <Path d="M56 74h14l-3 3h-8zm7-2V59l-6 13zm1 0V61l5 11z" fill="#1a3131" />
                  )}
                </G>
              </G>
            ))}
            {edges.map((n) => {
              const edge = ((n - 0.5) * span) / edges.length
              return edge + offset > 52 && edge + offset < 329 ? (
                <Ink
                  key={n}
                  x={edge}
                  y={24}
                  textAnchor="middle"
                  fontSize={9}
                  fontWeight="700"
                  fill="#edecd5"
                >
                  {n}
                </Ink>
              ) : null
            })}
          </G>
          <Rect x={50} y={15} width={267} height={108} fill={paint('shade')} opacity=".14" />
          <Path d="M50 15H317V123H50" stroke="#d4ddd4" strokeOpacity=".5" fill="none" />
        </G>
        <Path
          d={`M${193 - width / 2 + 6} 26h-7v7m0 76v7h7 M${193 + width / 2 - 6} 26h7v7m0 76v7h-7`}
          stroke={accent}
          strokeWidth={1.8}
          fill="none"
        />
        {/* Flanges, paper plies and a recessed spool key. */}
        <Ellipse cx={46} cy={137} rx={39} ry={7} fill="#000" opacity=".31" />
        <Rect x={15} y={127} width={62} height={10} rx={4} fill={paint('rim')} />
        <Ellipse cx={46} cy={128} rx={31} ry={5} fill="#1c2221" stroke="#575d55" />
        <Rect x={18} y={15} width={56} height={114} rx={4} fill={paint('turn')} />
        <Path d="M18 42Q45 45 74 42V98Q45 101 18 98Z" fill="#f7f7ed" />
        <Path d="M18 47Q45 50 74 47V52Q45 55 18 52Z" fill="#1f9652" />
        <Ink x={46} y={76} textAnchor="middle" fontSize={21} fontWeight="900" fill="#168749">
          HP5
        </Ink>
        <Ink x={46} y={91} textAnchor="middle" fontSize={11} fontWeight="900" fill="#1b2422">
          120
        </Ink>
        <Rect x={18} y={42} width={56} height={59} fill={paint('shade')} opacity=".42" />
        <Rect x={15} y={11} width={62} height={10} rx={4} fill={paint('rim')} />
        <Ellipse cx={46} cy={12} rx={31} ry={6} fill="#353e3b" stroke="#8a958c" strokeWidth=".8" />
        <Ellipse cx={46} cy={12} rx={24} ry={4} fill="#212827" stroke="#545f57" strokeWidth=".8" />
        <Ellipse cx={46} cy={11} rx={10} ry={2.8} fill="#080c0b" />
        <Path d="M35 9L56 12" stroke="#666d63" strokeWidth={1.4} />
      </G>
    </Svg>
  )
}

export function RollWindow({ format, compact = false }: { format: '6×6' | '6×9'; compact?: boolean }) {
  const count = format === '6×6' ? 12 : 8
  // Preserve the physical spot on the roll when changing the camera gate.
  const [at, setAt] = useState(0)
  const selected = Math.min(count - 1, Math.floor(at * count))
  const strip = useRef(0)
  const scrub = ({ nativeEvent }: GestureResponderEvent) => {
    if (!strip.current || !Number.isFinite(nativeEvent.locationX) || nativeEvent.touches.length > 1)
      return
    const frame = Math.min(
      count - 1,
      Math.max(0, Math.floor((count * nativeEvent.locationX) / strip.current)),
    )
    setAt((frame + 0.5) / count)
  }
  const spool = <Spool {...{ count, selected, compact }} />
  if (compact) return spool
  return (
    <View style={{ height: 222, width: '100%', alignItems: 'center' }}>
      {spool}
      <View
        testID="library-roll-strip"
        onLayout={(e) => {
          strip.current = e.nativeEvent.layout.width
        }}
        onStartShouldSetResponderCapture={() => true}
        onResponderGrant={(e) => {
          scrub(e)
          return true
        }}
        onResponderMove={scrub}
        // Android can coalesce the last move before touch-up on a fast drag.
        onResponderRelease={web ? undefined : scrub}
        onResponderTerminationRequest={() => false}
        style={{
          width: '92%',
          maxWidth: 338,
          height: 50,
          justifyContent: 'center',
          ...(web ? { touchAction: 'none' } : { pointerEvents: 'box-only' as const }),
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', height: 14, pointerEvents: 'none' }}>
          {edges.map((n) => (
            <Text
              key={n}
              allowFontScaling={false}
              style={{
                flex: 1,
                textAlign: 'center',
                color: '#c4ceb8',
                fontSize: 10,
                fontWeight: '600',
                userSelect: 'none',
              }}
            >
              {n}
            </Text>
          ))}
        </View>
        <View style={{ flexDirection: 'row' }}>
          {Array.from({ length: count }, (_, i) => (
            <Pressable
              key={i}
              testID={'library-roll-frame-' + (i + 1)}
              accessibilityRole="button"
              accessibilityLabel={'第 ' + (i + 1) + ' 格'}
              accessibilityState={{ selected: i === selected }}
              onPress={({ nativeEvent }) => {
                // A pointer click after dragging must not reselect the starting cell.
                if (web && nativeEvent && 'detail' in nativeEvent && nativeEvent.detail !== 0) return
                setAt((i + 0.5) / count)
              }}
              style={{ flex: 1, paddingHorizontal: 1, paddingVertical: 2 }}
            >
              <View
                style={{
                  width: '100%',
                  aspectRatio: 12 / count,
                  backgroundColor: i === selected ? accent : '#41554e',
                  borderWidth: 1,
                  borderColor: i === selected ? '#ffdcad' : '#758b80',
                }}
              />
            </Pressable>
          ))}
        </View>
      </View>
      <Text
        testID="library-roll-position"
        accessibilityLiveRegion="polite"
        maxFontSizeMultiplier={1.2}
        style={{
          color: '#e3eadc',
          fontVariant: ['tabular-nums'],
          fontSize: 13,
          fontWeight: '600',
          letterSpacing: 1,
        }}
      >
        {digits(selected + 1) + ' / ' + digits(count)}
      </Text>
    </View>
  )
}
