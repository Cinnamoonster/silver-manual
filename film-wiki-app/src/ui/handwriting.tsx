import React from 'react'
import { Platform, Text, View, type TextStyle, type ViewStyle } from 'react-native'
import Svg, { Path, Rect } from 'react-native-svg'

export const PAPER = {
  bg: '#f5efe1',
  card: '#fbf7ee',
  well: '#ede5d2',
  rule: '#e2d9c4',
  ink: '#1f2320',
  hint: '#655f52',
  blueInk: '#204570',
  stampRed: '#b8351f',
  stampRedBg: '#fae8e3',
  stampGreen: '#1f6343',
  stampGreenBg: '#e2efe7',
  stampAmber: '#8f5210',
  stampAmberBg: '#f9edd8',
  marginLine: '#dfc1b6',
} as const

export const FONT = {
  hand: Platform.select({
    android: 'cursive',
    ios: 'Noteworthy',
    default: "'Bradley Hand', 'Segoe Script', 'Kaiti SC', 'STKaiti', 'KaiTi', cursive",
  }),
  serif: Platform.select({
    android: 'serif',
    ios: 'Songti SC',
    default: "'Kaiti SC', 'STKaiti', 'Songti SC', 'Noto Serif SC', Georgia, serif",
  }),
  mono: Platform.select({
    android: 'monospace',
    ios: 'Courier New',
    default: "'SF Mono', 'JetBrains Mono', ui-monospace, Menlo, monospace",
  }),
} as const

export function RubberStamp({
  label,
  tone = 'red',
  rotate = -3,
  compact = false,
}: {
  label: string
  tone?: 'red' | 'green' | 'blue' | 'amber'
  rotate?: number
  compact?: boolean
}) {
  const palette = {
    red: { fg: PAPER.stampRed, bg: PAPER.stampRedBg, border: '#cf6b58' },
    green: { fg: PAPER.stampGreen, bg: PAPER.stampGreenBg, border: '#5c9a7c' },
    blue: { fg: PAPER.blueInk, bg: '#e6edf6', border: '#6b8ab3' },
    amber: { fg: PAPER.stampAmber, bg: PAPER.stampAmberBg, border: '#c48d48' },
  }[tone]

  return (
    <View
      style={{
        alignSelf: 'flex-start',
        borderWidth: 1.5,
        borderColor: palette.border,
        backgroundColor: palette.bg,
        borderRadius: 5,
        paddingHorizontal: compact ? 6 : 9,
        paddingVertical: compact ? 2 : 3,
        transform: [{ rotate: `${rotate}deg` }],
      }}
    >
      <Text
        style={{
          fontFamily: FONT.mono,
          fontSize: compact ? 10 : 11,
          fontWeight: '800',
          letterSpacing: 0.9,
          color: palette.fg,
        }}
      >
        {label}
      </Text>
    </View>
  )
}

export function HandNoteText({
  children,
  style,
  numberOfLines,
}: {
  children: React.ReactNode
  style?: TextStyle
  numberOfLines?: number
}) {
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        {
          fontFamily: FONT.serif,
          fontSize: 15,
          lineHeight: 23,
          color: PAPER.blueInk,
        },
        style,
      ]}
    >
      {children}
    </Text>
  )
}

export function HandNumText({
  children,
  style,
}: {
  children: React.ReactNode
  style?: TextStyle
}) {
  return (
    <Text
      style={[
        {
          fontFamily: FONT.hand,
          fontWeight: '700',
          color: PAPER.ink,
          fontVariant: ['tabular-nums'],
        },
        style,
      ]}
    >
      {children}
    </Text>
  )
}

export function HandUnderline({
  width = 110,
  color = PAPER.stampRed,
}: {
  width?: number
  color?: string
}) {
  return (
    <Svg width={width} height={7} viewBox={`0 0 ${width} 7`}>
      <Path
        d={`M 2 4.5 Q ${width * 0.28} 1.4, ${width * 0.55} 4.2 T ${width - 2} 3.2`}
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        fill="none"
        opacity={0.78}
      />
    </Svg>
  )
}

export function SprocketStrip({ holes = 10, style }: { holes?: number; style?: ViewStyle }) {
  const step = 22
  const h = holes * step
  return (
    <View pointerEvents="none" style={[{ width: 16, alignItems: 'center', overflow: 'hidden' }, style]}>
      <Svg width={14} height={h} viewBox={`0 0 14 ${h}`}>
        {Array.from({ length: holes }).map((_, i) => (
          <Rect
            key={i}
            x={2.5}
            y={i * step + 6}
            width={9}
            height={11}
            rx={2.5}
            fill="#e5dcc9"
            stroke="#cfc4ac"
            strokeWidth={0.9}
          />
        ))}
      </Svg>
    </View>
  )
}

export function ManuscriptCard({
  children,
  style,
  testID,
  holes = 8,
}: {
  children: React.ReactNode
  style?: ViewStyle
  testID?: string
  holes?: number
}) {
  return (
    <View
      testID={testID}
      style={[
        {
          flexDirection: 'row',
          backgroundColor: PAPER.card,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: PAPER.rule,
          overflow: 'hidden',
          shadowColor: '#3a3122',
          shadowOpacity: 0.06,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 3 },
          elevation: 2,
        },
        style,
      ]}
    >
      <View
        style={{
          width: 22,
          backgroundColor: PAPER.bg,
          borderRightWidth: 1,
          borderRightColor: PAPER.marginLine,
          alignItems: 'center',
          paddingTop: 10,
        }}
      >
        <SprocketStrip holes={holes} />
      </View>
      <View style={{ flex: 1, padding: 14, gap: 12 }}>{children}</View>
    </View>
  )
}
