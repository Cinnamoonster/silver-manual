import type { Summary } from '../catalog'

export const papers: Record<string, [string, string, string, string]> = {
  'pdf-hp5': ['#f7f6ef', '#151817', '#46ae56', 'HP5'],
  F001: ['#ffca35', '#291c16', '#be3823', '250D'],
  F002: ['#f1ae31', '#2c221e', '#db4331', '2460'],
  F003: ['#f9f9f6', '#191a18', '#4894be', 'PAN F'],
  F004: ['#254d93', '#faf9e6', '#ef3931', 'R100'],
  F005: ['#25292d', '#fafafa', '#95bbda', 'SCALA'],
  F006: ['#f5f3ed', '#181718', '#db3020', 'CMS 20'],
  F007: ['#f8f8f4', '#141414', '#e4493d', 'XP2'],
  F008: ['#3680c8', '#f2f2ec', '#ffbc38', 'UN54'],
  F009: ['#ffd142', '#33271d', '#ce3a1b', '2383'],
  F010: ['#ffc92d', '#181b18', '#b72f32', '2238'],
  F011: ['#19539b', '#fff', '#ffc327', '100D'],
  F012: ['#282728', '#fff', '#e48341', '400'],
  'film-portra-400': ['#f5d78c', '#231b15', '#cf4b27', 'PORTRA'],
  'film-gold-200': ['#ffcb2f', '#261a12', '#d22d22', 'GOLD'],
  'film-fujicolor-c200': ['#eef5ee', '#123823', '#16874a', 'C200'],
  'film-tri-x-400': ['#1e1e1c', '#faf6e8', '#f5c02e', '400TX'],
}

export type SpringConfig = {
  stiffness: number
  damping: number
  precision?: number
}

export type SpringState = {
  value: number
  velocity: number
}

// Semi-implicit Euler spring-damper integrator with clamped dt for frame stability.
export function stepSpring(
  state: SpringState,
  target: number,
  dtSeconds: number,
  config: SpringConfig,
): { state: SpringState; settled: boolean } {
  const dt = Math.min(0.032, Math.max(0.001, dtSeconds))
  const precision = config.precision ?? 0.08
  const displacement = state.value - target
  const acceleration = -config.stiffness * displacement - config.damping * state.velocity
  const velocity = state.velocity + acceleration * dt
  const value = state.value + velocity * dt
  if (Math.abs(value - target) < precision && Math.abs(velocity) < precision * 4) {
    return { state: { value: target, velocity: 0 }, settled: true }
  }
  return { state: { value, velocity }, settled: false }
}

// Predict natural release landing step from drag displacement + release angular velocity.
export function projectFlingSteps(
  displacementPx: number,
  velocityPxPerSec: number,
  thresholdPx = 32,
  maxSteps = 2,
): number {
  const projected = displacementPx + Math.max(-240, Math.min(240, velocityPxPerSec * 0.12))
  if (Math.abs(projected) < thresholdPx) return 0
  const hardFling =
    maxSteps >= 2 && Math.abs(displacementPx) >= 210 && Math.abs(velocityPxPerSec) >= 950
  return -Math.sign(projected) * (hardFling ? 2 : 1)
}

// Smooth rubber-band resistance for secondary tilt axis so vertical page scrolling stays calm.
export function rubberBand(delta: number, maxDegrees: number, scale = 90): number {
  return maxDegrees * Math.tanh(delta / scale)
}

export type BoxPalette = {
  base: string
  ink: string
  accent: string
  code: string
  brand: string
  speed: string
  typeTag: string
}

export function boxPalette(item: Summary): BoxPalette {
  const cleanTitle = item.title.split('：')[0].trim()
  const parts = cleanTitle.split(/\s+/)
  const brand = parts[0] || cleanTitle
  const rest = parts.slice(1).join(' ')
  const speed = item.tags.find((t) => /^(?:ISO|EI)\s*\d+/i.test(t)) ?? ''
  const sub = item.subtitle.split(' · ')[0] || ''
  const typeTag = /电影/.test(sub)
    ? '电影'
    : /反转/.test(sub)
      ? '反转'
      : /黑白/.test(sub)
        ? '黑白'
        : /彩/.test(sub)
          ? '彩负'
          : /反转/.test(item.title)
            ? '反转'
            : '胶片'

  const known = papers[item.id]
  if (known) {
    const [base, ink, accent, code] = known
    return { base, ink, accent, code, brand, speed, typeTag }
  }

  // Derive realistic darkroom packaging palettes for curated stocks without hand-tuned entries.
  const lower = cleanTitle.toLowerCase()
  const shortCode =
    item.tags.find((t) => /^[A-Z]{2,5}\d{0,4}[A-Z]?$/.test(t) && !/^(ISO|EI)/.test(t)) ||
    (rest ? rest.split(/\s+/).slice(0, 2).join(' ') : brand).slice(0, 10).toUpperCase()

  if (/乐凯|lucky|shd|br100|保定|代代红/.test(lower))
    return { base: '#f7f1e3', ink: '#1d221f', accent: '#c93326', code: shortCode, brand: 'LUCKY', speed, typeTag }
  if (/公元|era|汕头/.test(lower))
    return { base: '#f4efe2', ink: '#1b2620', accent: '#236e4c', code: shortCode, brand: 'ERA', speed, typeTag }
  if (/上海|shanghai|gp3/.test(lower))
    return { base: '#212529', ink: '#f8f5ea', accent: '#c84231', code: shortCode, brand: 'SHANGHAI', speed, typeTag }
  if (/polaroid|宝丽来/.test(lower))
    return { base: '#f8f7f2', ink: '#1c1d1f', accent: '#2b70b8', code: shortCode, brand: 'POLAROID', speed, typeTag }
  if (/velvia/.test(lower))
    return { base: '#1a4f3a', ink: '#f8f7ef', accent: '#cf3c6e', code: shortCode, brand: 'FUJICHROME', speed, typeTag }
  if (/provia|astia|sensia|trebi|fortia|rtp|t64/.test(lower))
    return { base: '#f4f4ec', ink: '#172b24', accent: '#1e7e57', code: shortCode, brand: 'FUJICHROME', speed, typeTag }
  if (/neopan|acros|presto/.test(lower))
    return { base: '#1f2321', ink: '#f6f5ee', accent: '#3c996b', code: shortCode, brand: 'FUJIFILM', speed, typeTag }
  if (/fuji|superia|pro\s*400|pro\s*160|natura|reala|venus|c200|press/.test(lower))
    return { base: '#f5f5ed', ink: '#14261d', accent: '#18844c', code: shortCode, brand: 'FUJICOLOR', speed, typeTag }
  if (/portra|ektar|gold|ultramax|colorplus|kodak|tri-x|tmax|t-max|double-x|vision/.test(lower))
    return { base: '#f6c73c', ink: '#241b15', accent: '#c93822', code: shortCode, brand: 'KODAK', speed, typeTag }
  if (/ilford|delta|fp4|hp5|sfx|ortho|pan/.test(lower))
    return { base: '#f6f5ee', ink: '#181a19', accent: '#257c4b', code: shortCode, brand: 'ILFORD', speed, typeTag }
  if (/agfa|vista|apx/.test(lower))
    return { base: '#f7f4ec', ink: '#221c19', accent: '#d94826', code: shortCode, brand: 'AGFA', speed, typeTag }
  if (/foma|retropan/.test(lower))
    return { base: '#214887', ink: '#f8f6ea', accent: '#e23b2c', code: shortCode, brand: 'FOMA', speed, typeTag }
  if (/orwo|wolfen/.test(lower))
    return { base: '#2f6ab0', ink: '#f7f7f0', accent: '#f4ba37', code: shortCode, brand: 'ORWO', speed, typeTag }
  if (/cinestill|silbersalz|lomography|lomo/.test(lower))
    return { base: '#242426', ink: '#faf8f0', accent: '#e35a2b', code: shortCode, brand: brand.toUpperCase(), speed, typeTag }

  return {
    base: sub.includes('黑白') ? '#262927' : '#f4f2e8',
    ink: sub.includes('黑白') ? '#f6f5ef' : '#1b201d',
    accent: sub.includes('反转') ? '#2c6c9e' : '#cf401b',
    code: shortCode,
    brand: brand.toUpperCase(),
    speed,
    typeTag,
  }
}
