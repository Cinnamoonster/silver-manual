import React, { memo, useId } from 'react'
import { Text, View } from 'react-native'
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as Letter,
} from 'react-native-svg'
import { displayMs } from './engine'

// A fixed 60-second scale. Only the index turns, leaving the readout upright.
const turn = (r: number, degree: number) => {
  const a = (Math.PI * degree) / 180
  return [+(r * Math.sin(a)).toFixed(2), +(-r * Math.cos(a)).toFixed(2)]
}
// Batch the radial strokes so that knurling costs two paths per edge.
function strokes(n: number, from: number, to: number, phase = 0) {
  return Array.from({ length: n }, (_, i) => {
    const angle = (i * 360) / n + phase
    return 'M' + turn(from, angle) + 'L' + turn(to, angle)
  }).join('')
}
const flutes = strokes(160, 93, 101)
const lip = strokes(196, 153, 158)
const ticks = strokes(60, 129, 139)
const fifths = strokes(12, 125, 140)
const quarters = strokes(4, 125, 140)
const crown = Array.from({ length: 19 }, (_, i) => 'M' + (-18 + i * 2) + ' -180v14').join('')
const silver = ['#545554', '#f0efe5', '#757776', '#3d3e3b', '#bdbfb8', '#454847']
const black = ['#494c4b', '#252625', '#111312', '#2d2e2c', '#131412']
const hands = ['#ff9d62', '#ff5929', '#c6280a']
const Case = memo(function Case({ size }: { size: number }) {
  const id = 'timer' + useId().replace(/[^a-z0-9]/gi, '')
  const fill = (name: string) => 'url(#' + id + name + ')'
  const finish = (name: string, colors: string[], x = 0.25, y = 1) => (
    <LinearGradient id={id + name} x1="0%" y1="0%" x2={x * 100 + '%'} y2={y * 100 + '%'}>
      {colors.map((color, i) => (
        <Stop key={i} offset={i / (colors.length - 1)} stopColor={color} />
      ))}
    </LinearGradient>
  )
  return (
    <Svg width={size} height={size * 1.06} viewBox="0 0 340 360.4">
      <Defs>
        {finish('rim', silver, 0.58)}
        {finish('side', silver, 1, 0)}
        {finish('shell', black)}
        {finish('bevel', ['#d4d4c9', '#82847d', '#302f2d', '#080807'], 0.48)}
        {finish('paper', ['#b4b09f', '#e6e2d0', '#f3efdf', '#e2dfd1', '#bab5a5'], 0.5)}
        {finish('cap', ['#5d5e59', '#292a27', '#1c1d1b', '#151614', '#101110'], 0.38)}
        {finish('knurl', ['#b5b7ad', '#51524e', '#161715', '#6a6b65', '#1f211f'], 0.79)}
        <RadialGradient id={id + 'face'} cx="39%" cy="13%" rx="82%" ry="90%">
          <Stop offset={0} stopColor="#30312e" />
          <Stop offset={0.76} stopColor="#1c1d1b" />
          <Stop offset={1} stopColor="#141512" />
        </RadialGradient>
        <RadialGradient id={id + 'shadow'} cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset={0.72} stopColor="#000" stopOpacity={0.87} />
          <Stop offset={1} stopColor="#000" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <G transform="translate(170 185)">
        <Ellipse cy={10} rx={170} ry={165} fill={fill('shadow')} />
        {/* Turned stem and fluted winding crown */}
        <Rect x={-11} y={-168} width={22} height={17} rx={3} fill={fill('side')} />
        <Rect x={-21} y={-182} width={42} height={18} rx={5} fill={fill('side')} stroke="#0c0d0c" />
        <Path d={crown} stroke="#1c1c18" strokeWidth={1.1} opacity={0.85} />
        <Path d="M-19 -180H18" stroke="#fffef3" opacity={0.6} />
        <Path d="M-18 -165H18" stroke="#171815" opacity={0.6} />
        {/* The rolled edge stands proud of the dial and casts an inner shadow. */}
        <Circle cy={4} r={159} fill="#050604" />
        <Circle r={159} fill={fill('shell')} stroke="#060604" />
        <Path d={lip} stroke={fill('knurl')} strokeWidth={2.1} />
        <Circle r={154} fill={fill('rim')} stroke="#0b0d0b" strokeWidth={1.25} />
        <Circle r={150} fill={fill('shell')} stroke="#151613" />
        <Circle r={146} fill={fill('bevel')} />
        <Circle r={144.5} fill="#090a08" />
        <Circle r={142.5} fill={fill('paper')} />
        <Circle r={141} fill="none" stroke="#332e24" strokeOpacity={0.23} strokeWidth={3} />
        <G stroke="#242522">
          <Path d={ticks} strokeWidth={1.45} />
          <Path d={fifths} strokeWidth={2.5} />
          <Path d={quarters} strokeWidth={3.6} />
        </G>
        <Path d="M-4 -140H4L0 -124Z" fill="#e43d13" />
        {Array.from({ length: 12 }, (_, i) => {
          const [x, y] = turn(114, i * 30)
          return (
            <Letter
              key={i}
              x={x}
              y={y + 5.5}
              fill={i ? '#232421' : '#cc3614'}
              fontSize={16}
              fontWeight="800"
              textAnchor="middle"
            >
              {String(i * 5)}
            </Letter>
          )
        })}
        {/* Fine ridges in the dark bakelite, with a recessed enamel centre. */}
        <Circle cy={2.3} r={103} fill="#110f09" opacity={0.45} />
        <Circle r={102} fill={fill('cap')} stroke="#111210" strokeWidth={1.5} />
        <Path d={flutes} stroke="#050603" strokeWidth={2.5} />
        <Path d={flutes} transform="rotate(0.8)" stroke={fill('knurl')} strokeWidth={1.15} />
        <Circle r={94} fill={fill('bevel')} stroke="#0c0e0a" strokeWidth={1.2} />
        <Circle r={92.5} fill={fill('cap')} />
        <Circle r={86} fill={fill('face')} stroke="#0b0c09" strokeWidth={1.5} />
        <Path d="M-76 42A87 87 0 0 0 75 44" stroke="#fbf1db" opacity={0.19} fill="none" />
        <G transform="translate(-10 -67)" fill="#f56135">
          <Path d="M0 0H4V5H0ZM7 0H11V5H7ZM14 0H18L14 5ZM0 9H4V14H0ZM7 9H11V14H7ZM14 9H20V14H14Z" />
        </G>
        <Path d="M-41 56h18M23 56h18" stroke="#77776d" strokeWidth={1} />
        <Letter
          x={0}
          y={60}
          fontSize={11}
          fontWeight="600"
          letterSpacing={1.4}
          textAnchor="middle"
          fill="#b8b8aa"
        >
          SEC
        </Letter>
      </G>
    </Svg>
  )
})

const Index = memo(function Index({
  size,
  second,
  compact,
  progress,
  over,
}: {
  size: number
  second: number
  compact: boolean
  progress?: number | null
  over: boolean
}) {
  const id = 'pointer' + useId().replace(/[^a-z0-9]/gi, '')
  const r = 89.5
  const circumference = 2 * Math.PI * r
  const ratio = over ? 1 : progress === null || progress === undefined ? 0 : Math.max(0, Math.min(1, progress))
  return (
    <View style={{ position: 'absolute', top: 0 }}>
      <Svg width={size} height={size * 1.06} viewBox="0 0 340 360.4">
        <Defs>
          <LinearGradient id={id} x1="0%" x2="100%" y1="0%" y2="0%">
            {hands.map((c, i) => (
              <Stop key={i} offset={i / 2} stopColor={c} />
            ))}
          </LinearGradient>
        </Defs>
        {(ratio > 0 || over) && (
          <Circle
            cx={170}
            cy={185}
            r={r}
            fill="none"
            stroke={over ? '#ffcc5b' : '#ff7045'}
            strokeWidth={compact ? 5.5 : 3.2}
            strokeLinecap="round"
            strokeDasharray={circumference + ' ' + circumference}
            strokeDashoffset={circumference * (1 - ratio)}
            transform="rotate(-90 170 185)"
            opacity={over ? 0.92 : 0.78}
          />
        )}
        <G transform={'translate(170 185) rotate(' + second * 6 + ')'}>
          {/* Leave the numeral band clear even when pointing exactly at zero. */}
          <Path d="M-10 -85L0 -105L10 -85Z" fill="#090a08" opacity={0.5} transform="translate(2 2)" />
          <Path
            d="M-10 -85L-2 -104H2L10 -85Z M-4 -125L-1 -141H1L4 -125Z"
            fill={'url(#' + id + ')'}
            stroke="#b93212"
            strokeWidth={0.7}
          />
          {second % 5 !== 0 && <Path d="M-2 -103H2L3.8 -126H-3.8Z" fill={'url(#' + id + ')'} />}
          <Path d="M0 -103V-86" stroke="#ff7c40" strokeWidth={1.5} />
          {compact && (
            <G>
              <Path d="M-7 20L-3 -86H3L7 20Z" fill={'url(#' + id + ')'} />
              <Circle r={13} fill="#191a17" stroke="#d6d3c0" strokeWidth={3} />
              <Circle r={6} fill="#fd5929" />
            </G>
          )}
        </G>
      </Svg>
    </View>
  )
})

export function WindTimer({
  size,
  shown,
  over,
  label,
  compact,
  progress,
}: {
  size: number
  shown: number | null
  over: boolean
  label: string
  compact: boolean
  progress?: number | null
}) {
  const digits = shown === null ? '—:—' : (over ? '+' : '') + displayMs(shown)
  const second = over || shown === null ? 0 : Math.ceil(shown / 1000) % 60
  const diameter = compact ? Math.min(119, size * 0.36) : size
  return (
    <View
      style={{
        alignItems: 'center',
        alignSelf: 'center',
        justifyContent: 'center',
        width: size,
        flexDirection: 'row',
      }}
      accessible
      accessibilityLabel={label + ' ' + digits}
    >
      <View
        pointerEvents="none"
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Case size={diameter} />
        <Index size={diameter} second={second} compact={compact} progress={progress} over={over} />
      </View>
      <View
        style={[
          { alignItems: 'center' },
          compact ? { flex: 1 } : { position: 'absolute', top: size * 0.425, width: size * 0.49 },
        ]}
      >
        <Text
          style={{
            color: over ? '#ffb570' : '#d3d2c6',
            fontWeight: '500',
            fontSize: compact ? 16 : Math.max(12, size * 0.041),
          }}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {label}
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{
            color: over ? '#ffcc5b' : '#fffef2',
            fontVariant: ['tabular-nums'],
            fontSize: (size * (compact ? 1.06 : 0.835)) / Math.max(5, digits.length),
            letterSpacing: -size * 0.005,
            fontWeight: '600',
            lineHeight: size * (compact ? 0.247 : 0.21),
          }}
        >
          {digits}
        </Text>
      </View>
    </View>
  )
}
