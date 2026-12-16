import React from 'react'
import { Image, View } from 'react-native'
import Svg, { Circle, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg'
import { useVisualPack } from '../catalog/visualPack'
import { inferBrandId, type BrandKey } from '../catalog/visualPackLogic'

type BrandTheme = {
  bg: string
  fg: string
  accent: string
  mark: string
  sub?: string
  /** Real official logo PNG in local pack is white-on-transparent and needs a dark backing */
  whiteLogo?: boolean
}

export const BRAND_THEMES: Record<BrandKey, BrandTheme> = {
  kodak: { bg: '#f7c626', fg: '#1e1610', accent: '#cf241c', mark: 'K', sub: 'KODAK' },
  fujifilm: { bg: '#0c7c45', fg: '#ffffff', accent: '#e1251b', mark: 'FUJI', sub: 'FILM' },
  ilford: { bg: '#161817', fg: '#ffffff', accent: '#259e50', mark: 'ILFORD', sub: 'PHOTO' },
  agfa: { bg: '#1b1b1d', fg: '#ffffff', accent: '#dc291e', mark: 'AGFA', sub: '◆' },
  orwo: { bg: '#1e4e96', fg: '#ffffff', accent: '#f6ba2d', mark: 'ORWO', whiteLogo: true },
  konica: { bg: '#133e8c', fg: '#ffffff', accent: '#4ea0e0', mark: 'KONICA' },
  svema: { bg: '#8c2224', fg: '#f8f3e6', accent: '#e7b949', mark: 'СВЕМА', sub: 'SVEMA' },
  foma: { bg: '#1c4488', fg: '#ffffff', accent: '#e33b2d', mark: 'FOMA', sub: '1921', whiteLogo: true },
  lucky: { bg: '#c82622', fg: '#fff9eb', accent: '#f6c844', mark: '乐凯', sub: 'LUCKY' },
  ferrania: { bg: '#213a34', fg: '#f8f5ec', accent: '#d9532f', mark: 'FERRANIA' },
  polaroid: { bg: '#f7f6f0', fg: '#191a1c', accent: '#e4422c', mark: 'POLAROID' },
  adox: { bg: '#19191a', fg: '#ffffff', accent: '#d93025', mark: 'ADOX' },
  lomography: { bg: '#232026', fg: '#ffffff', accent: '#f04e30', mark: 'LOMO' },
  rollei: { bg: '#1b1d20', fg: '#f5f4ef', accent: '#c9a45c', mark: 'Rollei', whiteLogo: true },
  sakura: { bg: '#c42636', fg: '#fff8f2', accent: '#f6c852', mark: '樱花', sub: 'SAKURA' },
  efke: { bg: '#26466d', fg: '#f8f6ee', accent: '#e26a3b', mark: 'efke' },
  shanghai: { bg: '#1c2023', fg: '#f6f2e4', accent: '#2da5c9', mark: '上海', sub: 'GP3' },
  bergger: { bg: '#232322', fg: '#ffffff', accent: '#c78c3a', mark: 'BERGGER', whiteLogo: true },
  cinestill: { bg: '#1b1b1f', fg: '#ffffff', accent: '#e84a27', mark: 'CineStill' },
  harman: { bg: '#1d1e20', fg: '#ffffff', accent: '#eb6528', mark: 'HARMAN' },
  kentmere: { bg: '#252728', fg: '#ffffff', accent: '#6fb3d2', mark: 'K', sub: 'KENTMERE' },
  era: { bg: '#1f5c41', fg: '#f8f4e8', accent: '#e1aa3e', mark: '公元', sub: 'ERA' },
  daidaihong: { bg: '#a92420', fg: '#fff7e6', accent: '#f1c24b', mark: '代代红', sub: 'CINE' },
}

const SIZES = {
  sm: { w: 46, h: 28, r: 6 },
  md: { w: 58, h: 38, r: 8 },
  lg: { w: 124, h: 52, r: 10 },
} as const

function VectorBrandGlyph({ brand }: { brand: BrandKey }) {
  const t = BRAND_THEMES[brand]
  switch (brand) {
    case 'kodak':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 84 44">
          <Rect width="84" height="44" rx="6" fill={t.bg} />
          <Path d="M10 8H28L19 22L28 36H10V8Z" fill={t.accent} />
          <Path d="M18 22L31 11V17L24 22L31 27V33Z" fill={t.bg} />
          <SvgText x="33" y="28" fill={t.accent} fontSize="14" fontWeight="900" letterSpacing="-0.5">
            KODAK
          </SvgText>
        </Svg>
      )
    case 'fujifilm':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 84 44">
          <Rect width="84" height="44" rx="6" fill={t.bg} />
          <Rect x="0" y="36" width="84" height="8" fill={t.accent} />
          <SvgText x="42" y="26" textAnchor="middle" fill={t.fg} fontSize="14.5" fontWeight="900" letterSpacing="0.4">
            FUJIFILM
          </SvgText>
        </Svg>
      )
    case 'ilford':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 84 44">
          <Rect width="84" height="44" rx="6" fill={t.bg} />
          <Rect x="7" y="33" width="70" height="4" fill={t.accent} />
          <SvgText x="42" y="26" textAnchor="middle" fill={t.fg} fontSize="16" fontWeight="900" letterSpacing="0.6">
            ILFORD
          </SvgText>
        </Svg>
      )
    case 'agfa':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 84 44">
          <Rect width="84" height="44" rx="6" fill="#f7f5ee" stroke="#d5d2c7" strokeWidth="1" />
          <Polygon points="68,12 76,22 68,32 60,22" fill={t.accent} />
          <SvgText x="10" y="28" fill="#18181a" fontSize="17" fontWeight="900" letterSpacing="0.5">
            AGFA
          </SvgText>
        </Svg>
      )
    case 'polaroid':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 84 44">
          <Rect width="84" height="44" rx="6" fill="#faf9f4" stroke="#d6d4cb" strokeWidth="1" />
          <Rect x="7" y="33" width="14" height="5" fill="#e5392a" />
          <Rect x="21" y="33" width="14" height="5" fill="#f38d20" />
          <Rect x="35" y="33" width="14" height="5" fill="#f4cb2a" />
          <Rect x="49" y="33" width="14" height="5" fill="#2ea44f" />
          <Rect x="63" y="33" width="14" height="5" fill="#2178c5" />
          <SvgText x="42" y="25" textAnchor="middle" fill="#18191b" fontSize="13.5" fontWeight="900" letterSpacing="-0.3">
            Polaroid
          </SvgText>
        </Svg>
      )
    case 'adox':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 84 44">
          <Rect width="84" height="44" rx="6" fill="#f5f3ec" stroke="#d4d1c7" strokeWidth="1" />
          <Circle cx="42" cy="22" r="16" fill="none" stroke="#181819" strokeWidth="2.4" />
          <Circle cx="42" cy="22" r="12.5" fill="none" stroke="#181819" strokeWidth="1" />
          <SvgText x="42" y="26.5" textAnchor="middle" fill="#181819" fontSize="11.5" fontWeight="900" letterSpacing="0.5">
            ADOX
          </SvgText>
        </Svg>
      )
    case 'foma':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 84 44">
          <Rect width="84" height="44" rx="6" fill={t.bg} />
          <Circle cx="42" cy="22" r="16" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeOpacity="0.82" />
          <SvgText x="42" y="25" textAnchor="middle" fill="#ffffff" fontSize="12.5" fontWeight="900" letterSpacing="0.8">
            FOMA
          </SvgText>
          <SvgText x="42" y="34" textAnchor="middle" fill="#f7d06b" fontSize="6.5" fontWeight="700">
            1921
          </SvgText>
        </Svg>
      )
    case 'orwo':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 84 44">
          <Rect width="84" height="44" rx="6" fill={t.bg} />
          <Rect x="6" y="6" width="72" height="32" rx="4" fill="none" stroke={t.accent} strokeWidth="2" />
          <SvgText x="42" y="28" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="900" letterSpacing="1.2">
            ORWO
          </SvgText>
        </Svg>
      )
    case 'lucky':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 84 44">
          <Rect width="84" height="44" rx="6" fill={t.bg} />
          <Rect x="0" y="34" width="84" height="10" fill="#1b1c1e" />
          <SvgText x="42" y="26" textAnchor="middle" fill={t.fg} fontSize="17" fontWeight="900" letterSpacing="1.5">
            乐凯
          </SvgText>
          <SvgText x="42" y="42" textAnchor="middle" fill={t.accent} fontSize="7.5" fontWeight="800" letterSpacing="1.6">
            LUCKY
          </SvgText>
        </Svg>
      )
    case 'shanghai':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 84 44">
          <Rect width="84" height="44" rx="6" fill={t.bg} />
          <Rect x="0" y="0" width="8" height="44" fill={t.accent} />
          <SvgText x="46" y="23" textAnchor="middle" fill={t.fg} fontSize="15.5" fontWeight="900" letterSpacing="1.2">
            上海
          </SvgText>
          <SvgText x="46" y="36" textAnchor="middle" fill={t.accent} fontSize="8" fontWeight="800" letterSpacing="1.1">
            SHANGHAI
          </SvgText>
        </Svg>
      )
    case 'era':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 84 44">
          <Rect width="84" height="44" rx="6" fill={t.bg} />
          <Rect x="5" y="5" width="74" height="34" rx="4" fill="none" stroke={t.accent} strokeWidth="1.4" />
          <SvgText x="42" y="24" textAnchor="middle" fill={t.fg} fontSize="15" fontWeight="900" letterSpacing="1.5">
            公元
          </SvgText>
          <SvgText x="42" y="35" textAnchor="middle" fill={t.accent} fontSize="8" fontWeight="800" letterSpacing="2">
            ERA
          </SvgText>
        </Svg>
      )
    case 'daidaihong':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 84 44">
          <Rect width="84" height="44" rx="6" fill={t.bg} />
          <Path d="M4 9H80 M4 35H80" stroke={t.accent} strokeWidth="1.5" strokeDasharray="4 3" />
          <SvgText x="42" y="27.5" textAnchor="middle" fill={t.fg} fontSize="14.5" fontWeight="900" letterSpacing="1">
            代代红
          </SvgText>
        </Svg>
      )
    case 'konica':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 84 44">
          <Rect width="84" height="44" rx="6" fill={t.bg} />
          <Circle cx="18" cy="22" r="9" fill={t.accent} />
          <Path d="M11 22H25 M13 17H23 M13 27H23" stroke={t.bg} strokeWidth="1.6" />
          <SvgText x="55" y="26.5" textAnchor="middle" fill={t.fg} fontSize="12.5" fontWeight="900">
            Konica
          </SvgText>
        </Svg>
      )
    default: {
      const fontSize = t.mark.length >= 8 ? 11.5 : t.mark.length >= 6 ? 13 : 15
      return (
        <Svg width="100%" height="100%" viewBox="0 0 84 44">
          <Rect width="84" height="44" rx="6" fill={t.bg} />
          <Rect x="0" y="37" width="84" height="7" fill={t.accent} />
          <SvgText
            x="42"
            y={t.sub ? '22' : '26'}
            textAnchor="middle"
            fill={t.fg}
            fontSize={fontSize}
            fontWeight="900"
            letterSpacing="0.4"
          >
            {t.mark}
          </SvgText>
          {!!t.sub && (
            <SvgText x="42" y="33" textAnchor="middle" fill={t.fg} fillOpacity="0.82" fontSize="7.5" fontWeight="700" letterSpacing="1">
              {t.sub}
            </SvgText>
          )}
        </Svg>
      )
    }
  }
}

export function BrandMark({
  brandId,
  title,
  size = 'md',
}: {
  brandId: string
  title?: string
  size?: keyof typeof SIZES
}) {
  const { brandLogoFor } = useVisualPack()
  const key = inferBrandId(brandId, title)
  const dims = SIZES[size]
  const realUri = brandLogoFor(brandId, title)

  if (realUri) {
    const theme = key ? BRAND_THEMES[key] : undefined
    const darkBg = Boolean(theme?.whiteLogo)
    return (
      <View
        testID={`brand-logo-real-${key ?? brandId}`}
        style={{
          width: dims.w,
          height: dims.h,
          borderRadius: dims.r,
          backgroundColor: darkBg ? theme?.bg ?? '#1c2022' : '#ffffff',
          borderWidth: 1,
          borderColor: darkBg ? 'rgba(255,255,255,0.16)' : '#d6d4cb',
          paddingHorizontal: size === 'sm' ? 4 : 7,
          paddingVertical: size === 'sm' ? 3 : 5,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <Image
          source={{ uri: realUri }}
          resizeMode="contain"
          style={{ width: '100%', height: '100%' }}
        />
      </View>
    )
  }

  return (
    <View
      testID={`brand-logo-vector-${key ?? brandId}`}
      style={{
        width: dims.w,
        height: dims.h,
        borderRadius: dims.r,
        overflow: 'hidden',
      }}
    >
      <VectorBrandGlyph brand={key ?? 'kodak'} />
    </View>
  )
}
