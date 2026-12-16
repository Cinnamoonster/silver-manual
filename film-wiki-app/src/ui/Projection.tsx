import React, { useId } from 'react'
import Svg, {
  Circle,
  ClipPath,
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

// Original subject illustrations, drawn inside a vertical four-perforation strip.
// Neither illustration samples a film frame or purports to simulate its colour.
function Lantern({ uid }: { uid: string }) {
  return (
    <G>
      <Defs>
        <LinearGradient id={uid + 'night'} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#111834" />
          <Stop offset=".55" stopColor="#482642" />
          <Stop offset="1" stopColor="#ab4027" />
        </LinearGradient>
        <RadialGradient id={uid + 'paper'} cx=".52" cy=".58" rx=".54" ry=".57">
          <Stop offset="0" stopColor="#fff6d4" />
          <Stop offset=".45" stopColor="#ffdc96" />
          <Stop offset=".87" stopColor="#f68a48" />
          <Stop offset="1" stopColor="#b54121" />
        </RadialGradient>
        <RadialGradient id={uid + 'halo'}>
          <Stop offset="0" stopColor="#ff7127" stopOpacity=".96" />
          <Stop offset="1" stopColor="#ff8648" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect width={240} height={174} fill={'url(#' + uid + 'night)'} />
      <Path d="M0 12L240 146V174H155L0 50Z M67 0L200 174H137L38 0" fill="#7353a3" opacity={0.24} />
      <Path
        d="M-10 33Q115 120 251 18 M-10 12Q126 69 250 -9"
        stroke="#251934"
        strokeWidth={1.5}
        fill="none"
      />
      {Array.from({ length: 14 }, (_, i) => {
        const x = i * 19,
          y = 73 - 0.0033 * (x - 114) ** 2
        return (
          <G key={i}>
            <Circle cx={x} cy={y} r={4 + (i % 3)} fill="#ff9e49" opacity={0.22} />
            <Circle cx={x} cy={y} r={2.6} fill="#ffcd86" />
            <Circle cx={x + 7} cy={y * 0.4 + 4} r={1.4} fill="#e89a7b" />
          </G>
        )
      })}
      {[
        [12, 98, 25],
        [234, 24, 21],
        [100, 32, 17],
        [180, 84, 55],
      ].map(([x, y, r]) => (
        <G key={x} transform={'translate(' + x + ' ' + y + ') scale(' + r / 54 + ')'}>
          <Path d="M0 -340V-51" stroke="#161329" strokeWidth={1.75} />
          <Circle r={103} cx={0} cy={0} fill={'url(#' + uid + 'halo)'} />
          <Ellipse cx={0} cy={0} rx={54} ry={51} fill={'url(#' + uid + 'paper)'} />
          {Array.from({ length: 23 }, (_, j) => {
            const v = (j - 11) * 4.15,
              w = Math.sqrt(1 - (v / 51) ** 2) * 54
            return (
              <Path
                key={j}
                d={'M' + -w + ' ' + v + 'Q0 ' + (v + v * 0.16 + 5) + ' ' + w + ' ' + v}
                stroke="#8a301b"
                strokeWidth={0.92}
                opacity={0.39}
                fill="none"
              />
            )
          })}
          <Path
            d="M-11 -50Q-26 -1 -9 50 M13 -50Q38 2 10 50"
            fill="none"
            stroke="#a24628"
            strokeWidth={0.7}
            opacity={0.3}
          />
          <Ellipse cx={0} cy={-50} rx={12} ry={2} fill="#551c19" />
          <Ellipse cx={0} cy={50} rx={10} ry={2} fill="#ffb653" />
        </G>
      ))}
      <Path d="M0 163 Q50 137 240 156V180H0" fill="#331430" opacity={0.6} />
      {Array.from({ length: 18 }, (_, i) => (
        <Circle
          key={i}
          cx={(i * 37) % 245}
          cy={112 + ((i * 47) % 75)}
          r={3 + (i % 8)}
          fill={['#ee5c51', '#3e84a6', '#ff9f53'][i % 3]}
          opacity={0.23 + (i % 3) * 0.09}
        />
      ))}
    </G>
  )
}

function Lisbon({ uid }: { uid: string }) {
  return (
    <G>
      <Defs>
        <LinearGradient id={uid + 'sky'} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#528a9e" />
          <Stop offset=".67" stopColor="#f1dfb2" />
          <Stop offset="1" stopColor="#f8bb72" />
        </LinearGradient>
      </Defs>
      <Rect width={240} height={174} fill={'url(#' + uid + 'sky)'} />
      <Circle cx={99} cy={54} r={21} fill="#fff8cf" />
      <Path d="M0 129L31 102L73 106L113 88L174 113L235 87V171H0Z" fill="#748d8d" />
      <Path d="M47 174L105 132H122L183 174" fill="#f6cb8b" />
      <Path d="M80 123H135V133H80" fill="#65a0a3" />
      {Array.from({ length: 19 }, (_, i) => {
        const h = 5 + ((i * 7) % 11)
        return (
          <G key={i}>
            <Rect x={i * 9} y={123 - h} width={9} height={h} fill={i % 2 ? '#f2c282' : '#fbddab'} />
            <Path d={'M' + i * 9 + ' ' + (123 - h) + 'l5 -4l5 4z'} fill="#ae5541" />
          </G>
        )
      })}
      {[
        [73, 73, 0.31],
        [139, 68, 0.42],
        [185, 37, 0.75],
        [11, 26, 0.85],
        [235, 12, 1.15],
        [-18, -17, 1.2],
      ].map(([x, y, k], i) => {
        const left = x < 104,
          wall = ['#edab63', '#d17a5f', '#ddaa54', '#f5ca83', '#fae1ad', '#ba6746'][i]
        return (
          <G
            transform={'translate(' + x + ' ' + y + ') scale(' + (left ? -k : k) + ' ' + k + ')'}
            key={i}
          >
            <Path d="M-41 12L45 -12V189H-41Z" fill={wall} />
            <Path d="M-41 12L45 -12V3L-41 20Z" fill="#663c38" opacity={0.34} />
            <Path d="M-51 13L-20 -9L45 -34L48 -10Z" fill="#9d4832" />
            <Path d="M-51 13L48 -12" stroke="#653831" strokeWidth={3} />
            {Array.from({ length: 3 }, (_, floor) =>
              [0, 1, 2].map((col) => (
                <G
                  key={floor + '-' + col}
                  transform={'translate(' + (-32 + col * 28) + ' ' + (32 + floor * 50 - col * 4) + ')'}
                >
                  <Rect x={-2} y={-3} width={19} height={34} fill="#f4d9a0" />
                  <Rect width={15} height={29} fill="#263941" />
                  <Path d="M7 1V29M0 10H15" stroke="#e3c695" strokeWidth={1.2} />
                  <Rect x={-5} width={5} height={29} fill="#416565" />
                  <Rect x={15} width={5} height={29} fill="#294a4a" />
                  <Path d="M-8 32H23L16 39H-4Z" fill="#6f473a" opacity={0.43} />
                  <Path
                    d="M-7 32H23 M-6 20H21 M-4 20V32 M1 20V32 M6 20V32 M11 20V32 M16 20V32 M20 20V32"
                    stroke="#182936"
                    strokeWidth={1.5}
                  />
                </G>
              )),
            )}
          </G>
        )
      })}
      <Path
        d="M-4 10Q152 81 250 5M-4 35Q78 93 254 45M26 -7L113 175 M46 -6L122 175"
        stroke="#2d3338"
        strokeWidth={1.05}
        fill="none"
      />
      <Path
        d="M103 29l5 -2l4 2l4 -4l5 1 M126 21l5 -2l4 1l5 -3"
        stroke="#14292e"
        strokeWidth={1.15}
        fill="none"
      />
    </G>
  )
}

export function Projection({ second, compact = false }: { second: boolean; compact?: boolean }) {
  const uid = 'cin' + useId().replace(/[^a-z0-9]/gi, '')
  return (
    <Svg width="100%" height={compact ? 88 : 222} viewBox="0 0 350 222">
      <Defs>
        <ClipPath id={uid + 'gate'}>
          <Rect width={240} height={174} rx={5} />
        </ClipPath>
      </Defs>
      <Rect x={25} width={300} height={222} fill="#110f11" />
      <Rect x={47} width={1} height={222} fill="#352725" />
      <Rect x={302} width={1} height={222} fill="#352725" />
      <Rect x={55} width={240} height={12} rx={3} fill={second ? '#49575a' : '#612d3b'} />
      <Rect x={55} y={210} width={240} height={12} rx={3} fill={second ? '#d3b173' : '#271e39'} />
      {[31, 305].map((x) =>
        Array.from({ length: 5 }, (_, i) => (
          <Rect key={x + '-' + i} x={x} y={i * 46 + 11} width={14} height={15} rx={3} fill="#eee8d5" />
        )),
      )}
      <G transform="translate(55 24)">
        <G clipPath={'url(#' + uid + 'gate)'}>{second ? <Lisbon uid={uid} /> : <Lantern uid={uid} />}</G>
      </G>
      <Letter fill="#e6c189" x={32} y={49} fontSize={9} fontWeight="700">
        {second ? '02' : '01'}
      </Letter>
      <Path d="M307 181h11l-5 8Z" fill="#dfad72" />
    </Svg>
  )
}
