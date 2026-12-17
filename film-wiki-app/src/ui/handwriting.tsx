import React from 'react'
import { Text, View, type TextStyle, type ViewStyle } from 'react-native'
import Svg, { Path, Rect } from 'react-native-svg'
import { FONT, PALETTE, TYPE } from './theme'

export { FONT, PALETTE, TYPE }

/** Back-compatible alias mapped to the unified silver-gelatin archival palette. */
export const PAPER = {
  bg: PALETTE.paperWarm,
  card: PALETTE.card,
  well: PALETTE.well,
  rule: PALETTE.border,
  ink: PALETTE.ink,
  hint: PALETTE.hint,
  blueInk: PALETTE.slate,
  stampRed: PALETTE.accent,
  stampRedBg: PALETTE.accentBg,
  stampGreen: PALETTE.green,
  stampGreenBg: PALETTE.greenBg,
  stampAmber: PALETTE.amber,
  stampAmberBg: PALETTE.amberBg,
  marginLine: PALETTE.border,
} as const

export function RubberStamp({
  label,
  tone = 'red',
  rotate = -2,
  compact = false,
}: {
  label: string
  tone?: 'red' | 'green' | 'blue' | 'amber'
  rotate?: number
  compact?: boolean
}) {
  const palette = {
    red: { fg: PALETTE.accent, bg: PALETTE.accentBg, border: PALETTE.accentBorder },
    green: { fg: PALETTE.green, bg: PALETTE.greenBg, border: PALETTE.greenBorder },
    blue: { fg: PALETTE.slate, bg: PALETTE.slateBg, border: PALETTE.slateBorder },
    amber: { fg: PALETTE.amber, bg: PALETTE.amberBg, border: PALETTE.amberBorder },
  }[tone]

  return (
    <View
      style={{
        alignSelf: 'flex-start',
        borderWidth: 1.4,
        borderColor: palette.border,
        backgroundColor: palette.bg,
        borderRadius: 5,
        paddingHorizontal: compact ? 6 : 8,
        paddingVertical: compact ? 2 : 3,
        transform: [{ rotate: `${rotate}deg` }],
      }}
    >
      <Text
        style={{
          fontFamily: FONT.mono,
          fontSize: compact ? 10 : 11,
          fontWeight: '800',
          letterSpacing: 0.8,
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
    <Text numberOfLines={numberOfLines} style={[TYPE.note, style]}>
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
  return <Text style={[TYPE.data, style]}>{children}</Text>
}

export function HandUnderline({
  width = 88,
  color = PALETTE.accent,
}: {
  width?: number
  color?: string
}) {
  return (
    <Svg width={width} height={5} viewBox={`0 0 ${width} 5`}>
      <Path
        d={`M 1 3 L ${width - 1} 2.2`}
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        fill="none"
        opacity={0.7}
      />
    </Svg>
  )
}

export function SprocketStrip({ holes = 10, style }: { holes?: number; style?: ViewStyle }) {
  const step = 22
  const h = holes * step
  return (
    <View pointerEvents="none" style={[{ width: 14, alignItems: 'center', overflow: 'hidden' }, style]}>
      <Svg width={12} height={h} viewBox={`0 0 12 ${h}`}>
        {Array.from({ length: holes }).map((_, i) => (
          <Rect
            key={i}
            x={2}
            y={i * step + 6}
            width={8}
            height={10}
            rx={2}
            fill="#EAE7DF"
            stroke="#D8D4C9"
            strokeWidth={0.8}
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
          backgroundColor: PALETTE.card,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: PALETTE.border,
          overflow: 'hidden',
          shadowColor: '#181A18',
          shadowOpacity: 0.04,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 2 },
          elevation: 1,
        },
        style,
      ]}
    >
      <View
        style={{
          width: 18,
          backgroundColor: PALETTE.paperWarm,
          borderRightWidth: 1,
          borderRightColor: PALETTE.border,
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
