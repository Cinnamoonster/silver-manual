import React, { useId } from 'react'
import { View, Text } from 'react-native'
import Svg, {
  G,
  Path,
  Rect,
  Circle,
  Ellipse,
  Defs,
  LinearGradient,
  Stop,
  Text as Letter,
  RadialGradient,
} from 'react-native-svg'

import { papers } from './motion'
export { papers } from './motion'
export function Mark() {
  return (
    <Svg width={30} height={30} viewBox="0 0 30 30">
      <Path d="M3 0H27Q30 0 30 3V27Q30 30 27 30H3Q0 30 0 27V3Q0 0 3 0" fill="#e34820" />
      <Path d="M5 8H23L19 13H5ZM5 17H25V22H5Z" fill="white" />
      <Path d="M9 5H12V25H9ZM16 5H19V25H16Z" fill="#e34820" />
    </Svg>
  )
}
// Original specimen labels. Only the format in view determines the object.
export function ObjectArt({
  id,
  variant,
  width = 120,
  height = 88,
}: {
  id: string
  variant: '135' | '120' | 'can' | 'slide' | 'sheet'
  width?: number | '100%'
  height?: number
}) {
  const uid = 'p' + useId().replace(/[^a-z0-9]/gi, '')
  const [paper, ink, accent, code] = papers[id] ?? [
    '#eef0e5',
    '#242725',
    '#de542d',
    variant === '120' ? '120' : variant === '135' ? '135' : 'FILM',
  ]
  const url = (n: string) => 'url(#' + uid + n + ')'
  const stamp = (x: number, y: number, size: number, t: string, c = ink, spacing = 0) => (
    <Letter
      x={x}
      y={y}
      fontFamily="Helvetica Neue,Arial,sans-serif"
      fontSize={size}
      letterSpacing={spacing}
      fontWeight="900"
      fill={c}
    >
      {t}
    </Letter>
  )
  const shadow = (x: number, y: number, rx: number, ry: number) => (
    <Ellipse cx={x} cy={y} rx={rx} ry={ry} fill={url('shade')} />
  )
  const can = (
    <G transform="rotate(-13 160 94)">
      <Ellipse cx={160} cy={103} rx={106} ry={64} fill="#2f302d" />
      <Path d="M54 78H266V105A106 62 0 0 1 54 105Z" fill={url('foil')} />
      <Path
        d="M54 95A106 62 0 0 0 266 95M54 100A106 62 0 0 0 266 100"
        fill="none"
        stroke="#121413"
        strokeWidth={2}
      />
      <Ellipse cx={160} cy={80} rx={106} ry={62} fill={url('steel')} stroke="#67675f" strokeWidth={2} />
      {[102, 94, 89, 80].map((r, i) => (
        <Ellipse
          key={r}
          cx={160}
          cy={80}
          rx={r}
          ry={r * 0.58}
          fill="none"
          stroke={i % 2 ? '#17191a' : 'white'}
          opacity=".55"
          strokeWidth={1.6}
        />
      ))}
      <G transform="translate(160 80) scale(1 .59) rotate(25)">
        <Circle r={77} fill={paper} />
        <Rect x={-69} y={-31} width={138} height={13} fill={accent} />
        {stamp(-45, -39, 15, id === 'F001' ? 'VISION3' : 'CINE', ink, 1)}
        {stamp(-61, 20, 43, code, ink, -2)}
        {stamp(-42, 46, 16, id === 'F001' ? '5207 / 7207' : 'MOTION', ink, 1)}
        <Path d="M-64 28H64" stroke={ink} />
      </G>
    </G>
  )
  const backing = (
    <G transform="translate(16 -1) rotate(-6 146 86)">
      <Path
        d="M143 31C190 15 225 43 251 25L251 143C224 163 185 133 146 151Z"
        fill="#d2b686"
        stroke="#b39364"
        strokeWidth=".8"
      />
      <Path
        d="M147 30C187 21 223 46 251 25V144C222 164 179 134 147 151Z"
        fill={url('foil')}
        opacity=".17"
      />
      {[55, 85, 115].map((y, i) => (
        <G key={i}>
          <Path d={'M179 ' + y + ' h63'} stroke="#6b402b" strokeDasharray="2 3" opacity=".55" />
          <Circle cx={207 + i * 9} cy={y + 3} r={7 - i} fill="#64402e" />
          {stamp(204 + i * 9, y + 6, 9, String(i + 1), '#ffedc5')}
        </G>
      ))}
      <Path d="M247 29Q251 26 251 25V143L247 146Z" fill="#f1d9b1" />
      <G transform="translate(2 0)">
        <Rect x={84} y={22} width={87} height={137} rx={6} fill="#d9c59a" />
        <Rect x={84} y={22} width={87} height={137} rx={6} fill={url('foil')} opacity=".29" />
        <Rect x={84} y={58} width={87} height={59} fill={paper} />
        <Rect x={84} y={61} width={87} height={5} fill={accent} />
        {stamp(94, 91, 25, code, ink, -1)}
        {stamp(96, 107, 11, '120   →', ink, 1)}
        <Rect x={84} y={58} width={87} height={59} fill={url('foil')} opacity=".16" />
        {[16, 152].map((y) => (
          <G key={y}>
            <Rect x={79} y={y} width={97} height={10} rx={4} fill={url('foil')} />
            <Ellipse cx={127.5} cy={y} rx={48} ry={3.8} fill="#242625" />
          </G>
        ))}
        <Ellipse cx={127} cy={15} rx={13} ry={2.5} fill="#070a0a" />
      </G>
    </G>
  )
  const cassette = (
    <G>
      {variant === '135' && (
        <G>
          <Path d="M175 50Q223 34 257 61V150Q215 126 175 142Z" fill="#48291b" />
          {Array.from({ length: 7 }, (_, i) =>
            [51, 129].map((y) => (
              <Rect
                key={i + y}
                x={187 + i * 10}
                y={y + i * i * 0.35}
                width={5}
                height={6}
                rx={1}
                fill="#e6e5dc"
              />
            )),
          )}
        </G>
      )}
      <G transform="translate(0 0)">
        <Rect x={131} y={12} width={39} height={29} rx={4} fill={url('foil')} />
        <Ellipse cx={150} cy={13} rx={19} ry={4} fill="#131519" />
        <Rect x={98} y={34} width={105} height={119} fill={paper} />
        <Rect x={98} y={57} width={105} height={20} fill={accent} />
        {stamp(109, 72, 14, '35 mm', ink, 1)}
        {stamp(104, 109, code.length > 4 ? 20 : 32, code, ink, -1)}
        {stamp(108, 132, 12, '135', ink, 1)}
        <Rect x={98} y={34} width={105} height={119} fill={url('foil')} opacity=".38" />
        {[28, 146].map((y) => (
          <G key={y}>
            <Rect x={91} y={y} width={119} height={15} rx={6} fill={url('foil')} />
            <Ellipse cx={150} cy={y + 2} rx={58} ry={3} fill="#181919" />
          </G>
        ))}
      </G>
    </G>
  )
  return (
    <Svg width={width} height={height} viewBox="0 0 320 180">
      <Defs>
        <RadialGradient id={uid + 'shade'}>
          <Stop stopColor="#17100a" stopOpacity=".5" />
          <Stop offset="1" stopColor="#271c11" stopOpacity="0" />
        </RadialGradient>
        {['foil', 'steel'].map((name, i) => (
          <LinearGradient key={name} id={uid + name} x1="0" x2="1" y1="0" y2={i ? '1' : '0'}>
            {(i
              ? ['#e7e5d9', '#656461', '#9f9c8e', '#454643', '#2c2d29']
              : ['#101212', '#565850', '#090b0a', '#353632', '#111311']
            ).map((color, j) => (
              <Stop key={j} offset={j / 4} stopColor={color} />
            ))}
          </LinearGradient>
        ))}
      </Defs>
      {shadow(157, 154, 125, 18)}
      {variant === 'can' ? (
        can
      ) : variant === '120' ? (
        backing
      ) : variant === '135' ? (
        cassette
      ) : variant === 'sheet' ? (
        <G transform="rotate(-6 160 90)">
          <Path
            d="M103 12H173a4 4 0 0 0 8 0H190a4 4 0 0 0 8 0H217V169H103Z"
            fill={url('steel')}
            stroke="#383c34"
          />
          <Path d="M112 24H208V156H112Z" fill="#253127" opacity=".48" />
          {stamp(122, 146, 15, 'SHEET', '#efefe6', 1)}
        </G>
      ) : (
        <G transform="rotate(-8 160 90)">
          <Rect x={89} y={19} width={144} height={144} fill="#aba999" />
          <Rect x={88} y={16} width={144} height={144} fill={'#fffdf4'} rx={3} />
          <Rect
            x={104}
            y={51}
            width={112}
            height={74}
            fill={url('steel')}
            stroke="#15171a"
            strokeWidth={3}
          />
          {stamp(104, 41, 14, code, accent)}
          {stamp(106, 146, 9, 'FILM INDEX', accent, 2)}
        </G>
      )}
    </Svg>
  )
}
export function Memo({ id, format }: { id: string; format: string }) {
  const [paper, ink, accent, code] = papers[id] ?? ['#ffe881', '#111', '#e43', 'FILM']
  return (
    <View style={{ backgroundColor: '#383935', padding: 5, width: 88, borderRadius: 5 }}>
      <View
        style={{
          backgroundColor: paper,
          padding: 5,
          borderTopColor: accent,
          borderTopWidth: 5,
          transform: [{ rotate: '-2deg' }],
        }}
      >
        <Text style={{ fontSize: 17, fontWeight: '900', color: ink, letterSpacing: -0.6 }}>{code}</Text>
        <Text style={{ color: ink, fontSize: 11 }}>{format || '—'}</Text>
      </View>
      <View
        style={{
          height: 9,
          marginTop: -4,
          marginHorizontal: 2,
          backgroundColor: '#171919',
          borderTopWidth: 1,
          borderTopColor: '#72736f',
        }}
      />
    </View>
  )
}
