import { Platform } from 'react-native'

/**
 * Silver Manual Global Visual System
 *
 * Methodology:
 * 1. Strict 2-Font Editorial Pairing (Swiss Technical Sheet × Film Contact Sheet)
 *    - Sans (`FONT.sans`): Clean system humanist sans for all Chinese titles, labels, and prose.
 *      No OS KaiTi / cursive mixing on headings.
 *    - Mono (`FONT.mono`): Unified technical monospace (with tabular-nums) for all numeric data,
 *      durations, temperatures, ISO/EI codes, serial numbers, and rubber stamps.
 *
 * 2. Restrained 4-Tone Silver-Gelatin Palette
 *    - Paper / Baryta Canvas: `#F6F5F0` -> crisp card `#FFFFFF` -> subtle well `#EEECE5`
 *    - Carbon Ink Hierarchy: `#181A18` (primary), `#5C5A54` (secondary), `#8A867D` (tertiary)
 *    - Single Primary Accent: `#C43B23` (safelight vermilion for push/pull & warnings)
 *    - Secondary Status Accent: `#215C43` (archival emerald for recommended / on-target)
 */
export const FONT = {
  sans: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: "-apple-system, BlinkMacSystemFont, 'PingFang SC', 'Noto Sans SC', 'Helvetica Neue', sans-serif",
  }),
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: "'SF Mono', 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace",
  }),
} as const

export const PALETTE = {
  canvas: '#F6F5F0',
  card: '#FFFFFF',
  paperWarm: '#FAF9F5',
  well: '#EFECE4',
  wellStrong: '#E6E2D8',
  border: '#E4E0D6',
  borderStrong: '#D3CEC1',
  ink: '#181A18',
  inkSoft: '#353734',
  hint: '#64625B',
  muted: '#8D8980',
  accent: '#C43B23',
  accentBg: '#FBECE8',
  accentBorder: '#E5A396',
  green: '#215C43',
  greenBg: '#E6F1EC',
  greenBorder: '#97C0AE',
  amber: '#8C5414',
  amberBg: '#FBF1DF',
  amberBorder: '#DFBE87',
  slate: '#35485C',
  slateBg: '#EBF0F5',
  slateBorder: '#B3C2D1',
} as const

export const TYPE = {
  pageTitle: {
    fontFamily: FONT.sans,
    fontSize: 26,
    fontWeight: '800' as const,
    letterSpacing: -0.6,
    color: PALETTE.ink,
  },
  sectionTitle: {
    fontFamily: FONT.sans,
    fontSize: 16,
    fontWeight: '700' as const,
    letterSpacing: -0.2,
    color: PALETTE.ink,
  },
  cardTitle: {
    fontFamily: FONT.sans,
    fontSize: 18,
    fontWeight: '700' as const,
    letterSpacing: -0.3,
    color: PALETTE.ink,
  },
  body: {
    fontFamily: FONT.sans,
    fontSize: 14,
    lineHeight: 21,
    color: PALETTE.inkSoft,
  },
  caption: {
    fontFamily: FONT.sans,
    fontSize: 12,
    lineHeight: 18,
    color: PALETTE.hint,
  },
  kicker: {
    fontFamily: FONT.mono,
    fontSize: 11,
    fontWeight: '700' as const,
    letterSpacing: 1.0,
    color: PALETTE.hint,
  },
  data: {
    fontFamily: FONT.mono,
    fontWeight: '700' as const,
    color: PALETTE.ink,
    fontVariant: ['tabular-nums'] as ['tabular-nums'],
  },
  note: {
    fontFamily: FONT.sans,
    fontSize: 14,
    lineHeight: 22,
    fontStyle: 'italic' as const,
    color: PALETTE.inkSoft,
  },
} as const
