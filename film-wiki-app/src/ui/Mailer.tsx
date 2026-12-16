import React, { useEffect, useId, useRef, useState } from 'react'
import { AccessibilityInfo, Platform, Pressable, View } from 'react-native'
import Svg, {
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text,
} from 'react-native-svg'

type Stage = 0 | 1 | 2 | 3
type Props = { stage: Stage; onAdvance: () => void; compact?: boolean }
const red = '#b52e18'
const ink = '#2c1e13'
const ivory = '#fff7dd'
const radians = Math.PI / 180
const ramp = (n: number, start: number, end: number) => {
  const t = Math.max(0, Math.min(1, (n - start) / (end - start)))
  return t * t * (3 - 2 * t)
}
const matrix = (...values: number[]) => 'matrix(' + values.map((v) => v.toFixed(4)).join(' ') + ')'
const print = (x: number, y: number, label: string, size: number, fill = ink, tracking = 0) => (
  <Text
    fontFamily="sans-serif"
    x={x}
    y={y}
    fontWeight="800"
    letterSpacing={tracking}
    fontSize={size}
    fill={fill}
  >
    {label}
  </Text>
)

// Original lettering and layout. The short inscriptions refer to the three
// photographs of the box and its mailer cited in film-stories, story 02.
function BoxPrint({ front }: { front: boolean }) {
  return front ? (
    <G>
      <Rect width={188} height={39} fill="#c63216" />
      {print(10, 27, 'KODACHROME', 22, ivory, -0.65)}
      {print(11, 57, 'COLOUR FILM', 10.5)}
      {print(11, 71, 'DAYLIGHT', 9, ink, 1)}
      <Path d="M11 82H89 M11 109H89" stroke={ink} strokeWidth={1.6} />
      {print(10, 103, '20', 21)}
      {print(37, 101, 'EXPOSURES', 8)}
      <Path
        d="M99 69C99 41 140 41 140 67C140 81 124 88 118 98H140V110H98C98 87 126 79 126 67C126 58 113 58 113 69Z M146 49H181V61H158L157 72C170 66 183 74 183 90C183 118 144 117 143 94H157C159 103 170 101 170 90C170 79 160 79 157 85H144Z"
        fill="#af2815"
      />
    </G>
  ) : (
    <G>
      <Path d="M0 0H188V10H0Z M0 102H188V123H0Z" fill={red} />
      {print(10, 32, 'FILM PRICE INCLUDES', 13.2, red)}
      {print(10, 50, 'PROCESSING BY KODAK', 13.2, red)}
      <Path d="M10 60H178 M11 68H177V93H11Z M117 68V93" fill="none" stroke={ink} />
      {print(17, 84, 'KM135-20P', 12)}
      {print(126, 84, 'ASA 25', 11)}
      {print(12, 116, 'MADE IN ENGLAND', 9, ivory, 1)}
    </G>
  )
}

// Two equal leaves. The yellow half folds over the address panel when the
// mailer goes into the carton. On turning it over, the punched hole moves too.
function Letter({ at, id }: { at: number; id: string }) {
  const lift = ramp(at, 0.63, 1)
  const flat = ramp(at, 1.26, 2)
  const turn = ramp(at, 2, 3)
  const reverse = turn > 0.5
  const width = Math.abs(Math.cos(turn * Math.PI))
  const fold = Math.cos(flat * Math.PI)
  const angle = (7 - flat * 12 + turn * 9) * radians
  const size = 0.91 + flat * 0.09
  const c = Math.cos(angle) * size,
    s = Math.sin(angle) * size
  const x = 173 - 5 * flat
  const y = 166 - 74 * lift + 15 * flat - 9 * Math.sin(turn * Math.PI)
  const url = (key: string) => 'url(#' + id + key + ')'
  const yellowLeaf = (
    <G transform={matrix(reverse ? 1 : fold, 0, 0, 1, 0, 0)}>
      <Path
        d="M0 0H144V166H0Z M119 83a6 6 0 1 0 12 0a6 6 0 1 0 -12 0"
        fillRule="evenodd"
        fill={url('gold')}
        stroke="#9e651e"
        strokeWidth={0.8}
      />
      <Rect x={99} width={10} height={166} fill={red} />
      <Path
        d="M112 2V164"
        stroke="#9f5e0f"
        strokeOpacity={0.6}
        strokeWidth={0.8}
        strokeDasharray="2 3"
      />
      <Path d="M115 5H139 M116 161H138" stroke="#915b11" strokeWidth={1.2} />
      <Path d="M119 83a6 6 0 0 1 12 0" stroke="#a55c18" strokeWidth={1.6} fill="none" />
      <G transform={reverse || fold > 0 ? undefined : 'matrix(-1 0 0 1 144 0)'}>
        {reverse || fold > 0 ? (
          <G>
            {print(13, 26, 'SAFETY FILM', 9, red, 0.45)}
            <Path d="M13 33H85 M13 36H85" stroke={red} strokeWidth={1} />
            <Path d="M14 118H85V151H14Z M22 126H38V144H22Z" fill={red} fillRule="evenodd" />
            {print(44, 141, 'FILM', 12, ivory)}
          </G>
        ) : (
          <G>
            <Rect x={58} y={59} width={63} height={47} stroke={red} strokeWidth={1} fill="none" />
            {print(66, 78, '1', 15, red)}
            {print(77, 78, 'FILM', 10, red)}
            {print(67, 96, 'ONLY', 14, red, 0.6)}
          </G>
        )}
      </G>
      <Rect y={50} width={144} height={12} fill={url('crease')} />
      <Rect y={106} width={144} height={12} fill={url('crease')} />
      <Rect width={10} height={166} fill={url('spine')} />
    </G>
  )
  return (
    <G transform={matrix(c, s, -s, c, x, y)}>
      <G transform={matrix(width, 0.08 * Math.sin(turn * Math.PI), 0, 1, -width * 72 * (1 - flat), -83)}>
        <G transform={reverse ? 'translate(-144 0)' : undefined}>
          <Rect y={1.5} width={144} height={166} fill="#ac8643" />
          <Rect width={144} height={166} fill="#faf0d6" stroke="#cfb893" />
          <Path d="M1 0H143V166H1Z" stroke="#fdf6dd" fill="none" />
          {reverse ? (
            <G>
              {print(10, 37, 'FROM', 25, red, -0.7)}
              {print(12, 51, 'NAME AND ADDRESS', 9, red, 0.85)}
              <Rect x={11} y={61} width={121} height={90} stroke={red} strokeWidth={3} fill="none" />
              <Path d="M20 84H124 M20 106H124 M20 128H124" stroke={red} strokeWidth={0.9} />
            </G>
          ) : (
            <G>
              <Rect x={61} y={9} width={74} height={40} stroke={red} strokeWidth={1.1} fill="none" />
              {print(67, 21, 'Filled in your', 8.5, red)}
              {print(67, 31, 'name and address?', 7.2, red)}
              {print(67, 43, 'STAMPS HERE', 8, red)}
              {print(11, 46, 'TO', 21, red)}
              <Rect x={8} y={61} width={127} height={96} stroke={red} strokeWidth={3.5} fill="none" />
              {print(15, 78, 'PROCESSING', 10.7, red, 0.65)}
              {print(15, 90, 'LABORATORY', 10.7, red, 0.65)}
              <Path d="M15 97H127 M16 116H126 M16 135H126" stroke={red} strokeWidth={0.9} />
            </G>
          )}
          <Rect y={50} width={144} height={12} fill={url('crease')} />
          <Rect y={106} width={144} height={12} fill={url('crease')} />
          <Rect width={144} height={166} fill={url('paper')} />
          {fold > 0 && <Rect width={144 * fold} height={166} fill="#5b370c" opacity={0.23} />}
        </G>
        {yellowLeaf}
      </G>
    </G>
  )
}

function Scene({ at, compact }: { at: number; compact: boolean }) {
  const id = 'mail' + useId().replace(/[^a-z0-9]/gi, '')
  const url = (key: string) => 'url(#' + id + key + ')'
  const spin = ramp(at, 0, 0.53)
  const lid = ramp(at, 0.51, 0.75)
  const exit = ramp(at, 1, 1.4)
  const yaw = (-25 - 132 * spin) * radians
  const bank = (-7 + 10 * spin) * radians
  const pitch = (14 - 3 * spin) * radians
  const scale = 1 - 0.13 * spin
  // Orthographic basis shared by the walls, the slot and the lid hinge.
  const axis = (x: number, y: number) => [
    scale * (x * Math.cos(bank) - y * Math.sin(bank)),
    scale * (x * Math.sin(bank) + y * Math.cos(bank)),
  ]
  const X = axis(Math.cos(yaw), Math.sin(yaw) * Math.sin(pitch))
  const Z = axis(-Math.sin(yaw), Math.cos(yaw) * Math.sin(pitch))
  const Y = axis(0, Math.cos(pitch))
  const plane = (x: number, y: number, z: number, u: number[], v: number[]) =>
    matrix(
      u[0],
      u[1],
      v[0],
      v[1],
      168 + X[0] * x + Y[0] * y + Z[0] * z,
      110 + 30 * spin + 222 * exit + X[1] * x + Y[1] * y + Z[1] * z,
    )
  const front = Math.cos(yaw) > 0
  const sign = front ? 1 : -1
  const top = plane(-94, -61.5, -56, X, Z)
  const shadow = 1 - exit
  return (
    <Svg width="100%" height={compact ? 88 : 222} viewBox={compact ? '10 -4 316 230' : '0 0 336 222'}>
      <Defs>
        <ClipPath id={id + 'slot'}>
          <Rect width={336} height={182 + 40 * exit} />
        </ClipPath>
        <LinearGradient id={id + 'gold'} x1="0" y1="0" x2=".8" y2="1">
          <Stop offset="0" stopColor="#ffe07a" />
          <Stop offset=".27" stopColor="#ffca32" />
          <Stop offset=".77" stopColor="#f9bd2d" />
          <Stop offset="1" stopColor="#dda12d" />
        </LinearGradient>
        <LinearGradient id={id + 'paper'} x1="0" y1=".3" x2="1" y2=".55">
          <Stop offset="0" stopColor="#fffef0" stopOpacity=".38" />
          <Stop offset=".04" stopColor="#fffef0" stopOpacity=".05" />
          <Stop offset=".79" stopColor="#f9e3c0" stopOpacity="0" />
          <Stop offset="1" stopColor="#713d0d" stopOpacity=".17" />
        </LinearGradient>
        <LinearGradient id={id + 'crease'} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#653615" stopOpacity="0" />
          <Stop offset=".48" stopColor="#653615" stopOpacity=".20" />
          <Stop offset=".57" stopColor="#fffddd" stopOpacity=".48" />
          <Stop offset="1" stopColor="#fffddd" stopOpacity="0" />
        </LinearGradient>
        <LinearGradient id={id + 'spine'} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#8d5111" stopOpacity=".43" />
          <Stop offset="1" stopColor="#8d5111" stopOpacity="0" />
        </LinearGradient>
        <RadialGradient id={id + 'ground'} cx=".5" cy=".5" rx=".5" ry=".5">
          <Stop offset="0" stopColor="#281c0c" stopOpacity=".42" />
          <Stop offset=".53" stopColor="#281c0c" stopOpacity=".23" />
          <Stop offset="1" stopColor="#281c0c" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={164} cy={193} rx={130} ry={24} fill={url('ground')} opacity={shadow} />
      <Ellipse cx={170} cy={193} rx={155} ry={18} fill={url('ground')} opacity={exit} />
      {exit < 1 && (
        <G>
          <G transform={top}>
            <Rect width={188} height={112} fill="#472414" stroke="#ffde94" strokeWidth={4} />
          </G>
          <G
            transform={plane(
              -94,
              -61.5,
              56,
              X,
              Z.map((z, i) => -z * (1 - lid) - Y[i] * lid * 0.52),
            )}
          >
            <Rect width={188} height={112} fill={lid < 0.5 ? '#ffcf50' : '#e4ad64'} />
            <Path d="M7 2V108H178V2" stroke="#9f5017" strokeWidth={1.2} fill="none" />
            <Path d="M12 10V100 M17 10V100" stroke={red} strokeWidth={2} />
            {!front && (
              <Path
                d="M18 106H170V116Q170 129 155 129H30Q18 129 18 116Z"
                fill="#d1974e"
                stroke="#926136"
              />
            )}
            {front && (
              <G transform="matrix(1 0 0 -1 0 112)">{print(37, 75, 'KM135-20P', 23, red, 0.8)}</G>
            )}
          </G>
        </G>
      )}
      {at > 0.63 && (
        <G clipPath={url('slot')}>
          <Letter at={at} id={id} />
        </G>
      )}
      {exit < 1 && (
        <G>
          <G transform={plane(-94, -61.5, -56, Z, Y)}>
            <Rect width={112} height={123} fill="#d78a12" stroke="#864a16" />
            <Path d="M1 4H101L110 14V111L100 120H1Z" fill="#e89a18" stroke="#925312" />
            <Path d="M0 0L14 19V106L0 123 M112 0L98 19V106L112 123" stroke="#ae680f" fill="none" />
            <Rect x={17} y={19} width={78} height={71} fill="#a72c16" />
            {print(26, 62, '25', 48, ivory)}
            {print(27, 79, 'DAYLIGHT', 11, ivory)}
            {print(22, 108, 'KM135-20P', 12)}
          </G>
          <G
            transform={plane(
              -94 * sign,
              -61.5,
              56 * sign,
              X.map((x) => x * sign),
              Y,
            )}
          >
            <Rect width={188} height={123} fill="#ffb315" />
            <BoxPrint front={front} />
            <Rect width={188} height={123} fill={url('paper')} />
            <Path d="M0 123V0H188" stroke="#fff7c9" strokeOpacity={0.84} fill="none" />
            <Path d="M0 123H188V0" stroke="#804412" fill="none" />
          </G>
        </G>
      )}
    </Svg>
  )
}

export function Mailer({ stage, onAdvance, compact = false }: Props) {
  const [at, paint] = useState<number>(stage)
  const [reduced, setReduced] = useState(true)
  const position = useRef<number>(stage)
  const pull = useRef({ x: 0, y: 0, rise: 0, side: 0 }).current
  useEffect(() => {
    if (compact) return
    let live = true
    const reduce = (on: boolean) => {
      if (live) setReduced(on)
    }
    AccessibilityInfo.isReduceMotionEnabled().then(reduce)
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', reduce)
    return () => {
      live = false
      sub.remove()
    }
  }, [compact])
  useEffect(() => {
    if (compact) return
    const start = performance.now(),
      from = position.current
    let frame = 0
    function tick() {
      const t =
        reduced || Math.abs(stage - from) > 1.5 || stage === from
          ? 1
          : Math.min(1, (performance.now() - start) / (stage === 3 ? 400 : 680))
      position.current = t === 1 ? stage : from + (stage - from) * t
      paint(position.current)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(frame)
  }, [stage, compact, reduced])
  const resetPull = () => {
    position.current = 1
    paint(1)
  }
  if (compact)
    return (
      <View pointerEvents="none" accessible={false}>
        <Scene at={stage} compact />
      </View>
    )
  return (
    <View style={{ height: 222 }}>
      <Pressable
        testID="library-mail-object"
        accessibilityRole="button"
        aria-busy={!reduced && at !== stage}
        accessibilityLabel={['打开胶片盒', '展开黄信封', '翻看寄件人面', '收回信封'][stage]}
        onPress={onAdvance}
        style={({ pressed }) => ({ height: 222, opacity: pressed ? 0.92 : 1 })}
      >
        <View pointerEvents="none">
          <Scene at={reduced ? stage : at} compact={false} />
        </View>
      </Pressable>
      {/* Only the protruding paper owns the upward drag. The rest of the
          scene remains a tap target and permits vertical page scrolling. */}
      {stage === 1 && (reduced || at >= 1) && (
        <View
          onStartShouldSetResponderCapture={() => true}
          onResponderGrant={({ nativeEvent: e }) => {
            pull.x = e.pageX
            pull.y = e.pageY
            pull.rise = pull.side = 0
            return true
          }}
          onResponderTerminationRequest={() => false}
          onResponderMove={({ nativeEvent: e }) => {
            pull.rise = pull.y - e.pageY
            pull.side = Math.abs(e.pageX - pull.x)
            if (!reduced) {
              position.current = 1 + Math.min(0.55, Math.max(0, pull.rise / 135))
              paint(position.current)
            }
          }}
          onResponderRelease={() => {
            const tap = Math.abs(pull.rise) < 8 && pull.side < 8
            if (tap || pull.rise > Math.max(24, pull.side)) onAdvance()
            else resetPull()
          }}
          onResponderTerminate={resetPull}
          style={{
            position: 'absolute',
            width: '41%',
            maxWidth: 135,
            height: 92,
            top: 8,
            alignSelf: 'center',
            ...(Platform.OS === 'web' ? { touchAction: 'none' } : {}),
          }}
        />
      )}
    </View>
  )
}
