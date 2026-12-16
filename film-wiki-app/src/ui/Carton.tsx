import React, { useId } from 'react'
import Svg, {
  ClipPath,
  Defs,
  Ellipse,
  G,
  Image as SvgImage,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as Type,
} from 'react-native-svg'
import type { Summary, Article } from '../catalog'
import { useVisualPack, type BoxFaceTextures } from '../catalog/visualPack'
import { boxPalette } from './motion'

// Orthographic projection of a 3D film carton. Opposite faces have opposite local reading
// directions. All three visible planes share their edges, including mid-turn. When a local
// visual pack is loaded, real scanned box panels are projected directly onto each face with
// live studio lighting, directional shade, and coated-paper specular sheen.
const rad = Math.PI / 180
const W = 224
const H = 120
const D = 86

export function Carton({
  item,
  angle = 26,
  tilt = 0,
  glare = 0,
  lift = 0,
  height = 226,
  card = false,
  dark = false,
  textures: explicitTextures,
}: {
  item: Summary & Partial<Pick<Article, 'sources' | 'links'>>
  angle?: number
  tilt?: number
  glare?: number
  lift?: number
  height?: number
  card?: boolean
  dark?: boolean
  textures?: BoxFaceTextures
}) {
  const uid = 'stock' + useId().replace(/[^a-z0-9]/gi, '')
  const { texturesFor } = useVisualPack()
  const relatedIds = item.links?.map((l) => l.id)
  const tex = card ? undefined : explicitTextures ?? texturesFor(item.id, relatedIds)
  const pal = boxPalette(item)
  const [base, ink, accent, code] = card
    ? ['#f8f6e9', '#132d25', '#207256', '']
    : [pal.base, pal.ink, pal.accent, pal.code]
  const hp = item.id === 'pdf-hp5'
  const title = item.title.split('：')[0]
  const speed = item.tags.find((t) => /^(?:ISO|EI)\s*\d+$/.test(t))
  const tags = item.tags.slice(1).join(' / ')
  const over = title.indexOf(' ')
  const label = over > 0 ? title.slice(0, over) : title
  const name = over > 0 ? title.slice(over + 1) : ''
  const wide = (line: string, size: number, w: number) =>
    Math.min(
      size,
      w /
        Math.max(
          1,
          Array.from(line).reduce((n, c) => n + (/[^\x00-\x7F]/.test(c) ? 1.05 : 0.76), 0),
        ),
    )
  const type = (x: number, y: number, t: string, size: number, c = ink, tracking = 0, weight = '800') => (
    <Type
      x={x}
      y={y}
      fill={c}
      fontFamily="sans-serif"
      fontSize={size}
      fontWeight={weight}
      letterSpacing={tracking}
    >
      {t}
    </Type>
  )
  const yaw = angle * rad
  const a = Math.cos(yaw),
    b = Math.sin(yaw)
  const pitchDeg = Math.max(-24, Math.min(62, (card ? 9 : 15 + 2 * a) + tilt))
  const pitch = rad * pitchDeg
  const p = Math.cos(pitch),
    q = Math.sin(pitch)
  const bank = rad * ((card ? -7 : -15) * a + tilt * 0.14)
  const c = Math.cos(bank),
    s = Math.sin(bank)
  const depth = card ? 3 : D
  const h = card ? 136 : H
  // Rotate the basis, then project. The third component is used for culling and light.
  const axis = (x: number, y: number, z: number) => [x * c - y * s, x * s + y * c, z]
  const X = axis(a, b * q, b * p),
    Y = axis(0, p, -q),
    Z = axis(-b, a * q, a * p)
  const neg = (v: number[]) => v.map((t) => -t)
  // Directional studio light shifts subtly with interactive tilt & glare sweep.
  const lightX = -0.34 + Math.max(-0.5, Math.min(0.5, glare * 0.36 + b * 0.14))
  const lightY = -0.54 - Math.max(-0.4, Math.min(0.4, tilt * 0.014))
  const lightZ = 0.77
  const lightLen = Math.hypot(lightX, lightY, lightZ)
  const lx = lightX / lightLen,
    ly = lightY / lightLen,
    lz = lightZ / lightLen

  const surface = (
    faceKey: string,
    u: number[],
    v: number[],
    normal: number[],
    w: number,
    l: number,
    d: number,
    art: React.ReactNode,
    textureUri?: string,
    overlayArt?: React.ReactNode,
  ) => {
    if (normal[2] < 0.001) return null
    const start = (i: number) => (i === 0 ? 160 : 111 - lift) + (normal[i] * d - u[i] * w - v[i] * l) / 2
    const matrix = [u[0], u[1], v[0], v[1], start(0), start(1)].map((t) => t.toFixed(5)).join(' ')
    const dot = normal[0] * lx + normal[1] * ly + normal[2] * lz
    const shade = Math.min(0.5, Math.max(0, 0.31 - 0.33 * dot))
    // Specular sheen band slides across coated paper surfaces as the box tilts or rotates.
    const hx = lx,
      hy = ly,
      hz = lz + 1
    const hLen = Math.hypot(hx, hy, hz)
    const specDot = Math.max(0, (normal[0] * hx + normal[1] * hy + normal[2] * hz) / hLen)
    const sheenOpacity = Math.min(0.4, Math.pow(specDot, 4.5) * 0.45)
    const clipId = uid + 'clip' + faceKey
    return (
      <G transform={'matrix(' + matrix + ')'}>
        <Rect x={-0.22} y={-0.22} width={w + 0.44} height={l + 0.44} fill={base} />
        {textureUri ? (
          <G clipPath={`url(#${clipId})`}>
            <SvgImage
              href={textureUri}
              x={0}
              y={0}
              width={w}
              height={l}
              preserveAspectRatio="xMidYMid slice"
            />
            {overlayArt}
          </G>
        ) : (
          art
        )}
        <Rect width={w} height={l} fill={'url(#' + uid + 'stock)'} />
        {sheenOpacity > 0.02 && (
          <Rect width={w} height={l} fill={'url(#' + uid + 'sheen)'} opacity={sheenOpacity} />
        )}
        <Rect width={w} height={l} fill="#101b23" opacity={shade} />
        <Path d={'M0 ' + l + 'V0H' + w} stroke="#fff" strokeOpacity=".68" fill="none" strokeWidth={1.1} />
        <Path
          d={'M0 ' + (l - 0.4) + 'H' + (w - 0.4) + 'V0'}
          stroke="#110f09"
          strokeOpacity=".42"
          fill="none"
          strokeWidth={0.9}
        />
      </G>
    )
  }

  const front = card ? (
    <G>
      <Path d="M0 0H224V29H0Z" fill={accent} />
      {type(11, 20, label, wide(label, 15, 180), 'white', 1)}
      {type(11, 65, name, wide(name, 28, 201), ink, -0.5)}
      {type(12, 85, item.subtitle, wide(item.subtitle, 11, 198), ink, 0, '600')}
      <Path d="M12 96H212" stroke={accent} />
      {type(12, 117, tags, wide(tags, 12, 198), accent)}
      <Path d="M0 110H85Q112 124 139 110H224V136H0Z" fill="#c2d7d1" opacity=".42" stroke="#fff" />
    </G>
  ) : (
    <G>
      {type(10, 24, label.toUpperCase(), 19, ink, -0.5, '900')}
      {speed && type(152, 23, speed, 13, ink, -0.25)}
      {hp ? (
        <G>
          {/* Original block lettering with an open counter on the P. */}
          <Path
            fill="#179646"
            fillRule="evenodd"
            d="M10 30H27V52H50V30H67V93H50V68H27V93H10Z M73 30H109Q134 30 134 53T109 76H91V93H73Z M91 45V61H108Q116 61 116 53T108 45Z M141 30H196V45H156L155 52Q162 49 172 49C213 49 210 94 169 94Q148 94 137 85L145 72Q154 79 168 79C189 79 187 61 168 62Q158 62 152 68L139 64Z"
          />
          <Path d="M207 30H215V93H207Z" fill={ink} />
        </G>
      ) : (
        <G>
          <Rect y={30} width={W} height={6} fill={accent} />
          {type(9, 86, code, wide(code, 58, 200), ink, -1.4, '900')}
          <Path d="M211 43V88" stroke={accent} strokeWidth={4} />
        </G>
      )}
      <Rect y={99} height={21} width={W} fill={ink} />
      {type(11, 114, hp ? 'PLUS' : pal.processCode, 11, base, hp ? 2 : 0.8)}
      {type(110, 113, hp ? 'BLACK & WHITE' : pal.formatSpec + ' · ' + pal.typeTag, 9.5, base, 0.8, '700')}
    </G>
  )

  const fields = [item.subtitle, item.tags.join('  /  ')]
  const references = item.sources?.map((row) => row.id).join('  /  ')
  const back = (
    <G>
      <Rect width={W} height={7} fill={accent} />
      {type(12, 26, references ? '出处' : '银盐手册     /     FILM INDEX', 10, ink, 1)}
      {!!references && type(45, 26, references, wide(references, 10, 168), ink)}
      {type(11, 55, title, wide(title, 22, 200), ink, -0.3)}
      <Path d="M12 65H212" stroke={ink} strokeWidth={0.7} />
      {fields.map((line, i) => (
        <G key={i}>{type(12, 84 + 20 * i, line, wide(line, 12, 200), ink, 0, '600')}</G>
      ))}
    </G>
  )

  // Unobtrusive archival source strip overlaid at bottom of a real-scanned back face
  const backTextureOverlay = references ? (
    <G>
      <Rect x={0} y={h - 20} width={W} height={20} fill="#121614" opacity={0.78} />
      {type(10, h - 6, '出处 · ' + references, wide('出处 · ' + references, 10, W - 20), '#f6f6ee', 0.4, '700')}
    </G>
  ) : undefined

  const end = (right: boolean) =>
    card ? null : (
      <G>
        <Rect width={D} height={H} fill={right ? ink : base} />
        <Path
          d="M1 6H74Q83 6 83 15V105Q83 114 74 114H1"
          stroke={right ? base : ink}
          opacity=".46"
          fill="none"
        />
        <Path d="M0 1L8 6M0 119L8 114M85 1L79 7M85 119L79 113" stroke="#141412" strokeWidth={2} />
        <Rect y={12} width={D - 5} height={6} fill={accent} />
        {type(7, 35, pal.brand, wide(pal.brand, 10.5, 68), right ? base : ink)}
        {type(6, 65, code, wide(code, 28, 70), right ? base : ink, -0.6, '900')}
        {type(7, 83, speed || pal.processCode, 10.5, right ? base : ink)}
        {type(7, 98, pal.formatSpec, 8.5, right ? base : ink, 0.4, '700')}
        <Path d="M7 106H72M7 109H52" stroke={accent} strokeWidth={1.2} />
        <Path d="M84 41Q74 60 84 79" fill="#000" opacity=".35" />
      </G>
    )

  const topArt = card ? null : (
    <G>
      <Path
        d="M9 2V84M215 2V84M12 4V82M212 4V82"
        stroke={ink}
        strokeWidth={0.8}
        opacity=".42"
        fill="none"
      />
      <Rect x={15} y={12} width={5} height={62} fill={accent} />
      {type(30, 48, pal.brand, wide(pal.brand, 26, 170), ink, 0, '900')}
      {type(30, 68, [code, speed, pal.processCode].filter(Boolean).join(' · '), 11, ink, 0.5, '700')}
    </G>
  )

  const sheenPos = 0.5 + Math.max(-0.38, Math.min(0.38, glare * 0.32 + b * 0.22 + tilt * 0.009))
  const s0 = Math.max(0, sheenPos - 0.28)
  const s1 = Math.max(0.02, Math.min(0.98, sheenPos))
  const s2 = Math.min(1, sheenPos + 0.28)

  return (
    <Svg width="100%" height={height} viewBox="0 0 320 246">
      <Defs>
        <ClipPath id={uid + 'cliptop'}>
          <Rect x={0} y={0} width={W} height={depth} />
        </ClipPath>
        <ClipPath id={uid + 'clipfront'}>
          <Rect x={0} y={0} width={W} height={h} />
        </ClipPath>
        <ClipPath id={uid + 'clipback'}>
          <Rect x={0} y={0} width={W} height={h} />
        </ClipPath>
        <ClipPath id={uid + 'clipright'}>
          <Rect x={0} y={0} width={depth} height={h} />
        </ClipPath>
        <ClipPath id={uid + 'clipleft'}>
          <Rect x={0} y={0} width={depth} height={h} />
        </ClipPath>
        <LinearGradient id={uid + 'stock'} x1="0" y1="0" x2="1" y2=".46">
          <Stop offset="0" stopColor="#fff" stopOpacity=".22" />
          <Stop offset=".03" stopColor="#fffbef" stopOpacity=".05" />
          <Stop offset=".39" stopColor="#fff" stopOpacity=".015" />
          <Stop offset=".92" stopColor="#151828" stopOpacity=".07" />
          <Stop offset="1" stopColor="#202124" stopOpacity=".16" />
        </LinearGradient>
        <LinearGradient id={uid + 'sheen'} x1="0" y1="0" x2="1" y2="0.65">
          <Stop offset={String(s0)} stopColor="#fff" stopOpacity="0" />
          <Stop offset={String(s1)} stopColor="#fffef4" stopOpacity="0.95" />
          <Stop offset={String(s2)} stopColor="#fff" stopOpacity="0" />
        </LinearGradient>
        <RadialGradient id={uid + 'shade'} cx=".5" cy=".5" rx=".5" ry=".5">
          <Stop offset="0" stopColor="#02080b" stopOpacity={dark ? '.89' : '.45'} />
          <Stop offset=".58" stopColor="#02080b" stopOpacity={dark ? '.36' : '.16'} />
          <Stop offset="1" stopColor="#02080b" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse
        cx={160 - b * 10}
        cy={221 + Math.min(10, Math.max(-8, tilt * 0.25))}
        rx={60 + Math.abs(a) * 76 + lift * 0.9}
        ry={17 + Math.abs(tilt) * 0.14}
        fill={'url(#' + uid + 'shade)'}
        opacity={Math.max(0.25, 1 - lift / 28)}
      />
      {surface('top', X, Z, neg(Y), W, depth, h, topArt, tex?.top)}
      {surface('right', neg(Z), Y, X, depth, h, W, end(true), tex?.end)}
      {surface('left', Z, Y, neg(X), depth, h, W, end(false), tex?.leftEnd ?? tex?.end)}
      {surface('back', neg(X), Y, neg(Z), W, h, depth, back, tex?.back, backTextureOverlay)}
      {surface('front', X, Y, Z, W, h, depth, front, tex?.front)}
    </Svg>
  )
}
