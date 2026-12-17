import type { Summary } from '../catalog'

export const papers: Record<string, [string, string, string, string]> = {
  'film-portra-160': ['#f5d78c', '#18191b', '#b62227', '160'],
  'film-portra-800': ['#f3c679', '#18191b', '#b62227', '800'],
  'film-ektar-100': ['#991e27', '#fffaf1', '#ffcc31', 'EKTAR'],
  'film-ultramax-400': ['#214d96', '#fffaf1', '#ffcc31', 'MAX 400'],
  'film-colorplus-200': ['#ffc531', '#18191b', '#b62227', 'COLOR+'],
  'film-proimage-100': ['#edc58b', '#18191b', '#b62227', 'PRO 100'],
  'film-tmax-100': ['#242425', '#fffaf1', '#ffcc31', '100TMX'],
  'film-tmax-400': ['#272429', '#fffaf1', '#ffcc31', '400TMY'],
  'film-double-x-5222': ['#ffd142', '#18191b', '#b62227', '5222'],
  'film-ektachrome-e100': ['#184f97', '#fffaf1', '#ffcc31', 'E100'],
  'film-vision3-50d-5203': ['#ffc833', '#18191b', '#b62227', '5203'],
  'film-vision3-500t-5219': ['#fdb52c', '#18191b', '#b62227', '5219'],
  'film-fp4-plus': ['#faf9f4', '#18191b', '#215589', 'FP4+'],
  'film-delta-100': ['#232426', '#fffaf1', '#4da1ca', 'DELTA100'],
  'film-delta-400': ['#222324', '#fffaf1', '#d079be', 'DELTA400'],
  'film-delta-3200': ['#202123', '#fffaf1', '#ef5353', 'D3200'],
  'film-sfx-200': ['#f8f7ed', '#18191b', '#bc3430', 'SFX'],
  'film-harman-phoenix-200': ['#e15524', '#18191b', '#ba2527', 'PHOENIX'],
  'film-acros-100-ii': ['#212321', '#fffaf1', '#269655', 'ACROS II'],
  'film-fujifilm-200': ['#eef5ee', '#18191b', '#269655', 'FUJI 200'],
  'film-fujifilm-400': ['#e4f2ea', '#18191b', '#269655', 'FUJI 400'],
  'film-fomapan-100': ['#264e87', '#fffaf1', '#f5bf4d', 'FOMA100'],
  'film-fomapan-400': ['#9c2227', '#fffaf1', '#f5bf4d', 'FOMA400'],
  'film-cinestill-800t': ['#171b25', '#fffaf1', '#ea5136', '800T'],
  'film-cinestill-400d': ['#f3dfb9', '#18191b', '#b82622', '400D'],
  'film-ektachrome-e100vs': ['#174188', '#fffaf1', '#ffcc31', 'E100VS'],
  'film-kodachrome-64': ['#ffca33', '#18191b', '#b62227', 'K64'],
  'film-kodak-bw400cn': ['#272726', '#fffaf1', '#ffcc31', 'BW400CN'],
  'film-kodak-technical-pan': ['#e7ded1', '#18191b', '#b62227', 'TECH PAN'],
  'film-fuji-natura-1600': ['#dcf1e8', '#18191b', '#269655', 'NATURA'],
  'film-fuji-pro-160ns': ['#e7efeb', '#18191b', '#269655', '160NS'],
  'film-fuji-superia-venus-800': ['#164e32', '#fffaf1', '#269655', 'VENUS'],
  'film-agfa-vista-plus-200': ['#b52c29', '#fffaf1', '#f5bf4d', 'VISTA'],
  'film-agfa-apx-100': ['#212328', '#fffaf1', '#f5bf4d', 'APX100'],
  'film-polaroid-type-55': ['#262626', '#fffaf1', '#72bad4', '55 P/N'],
  'film-shanghai-gp3-135': ['#191f24', '#fffaf1', '#25a7c9', 'GP3 135'],
  'film-shanghai-gp3-120': ['#181d22', '#fffaf1', '#25a7c9', 'GP3 120'],
  'film-lucky-shd-100': ['#f8f3e4', '#18191b', '#ba2527', 'SHD100'],
  'film-lucky-shd-400': ['#f6eddd', '#18191b', '#ba2527', 'SHD400'],
  'film-era-100': ['#ece5ce', '#18191b', '#ba2527', 'ERA 100'],
  // Ilford / Harman
  'pdf-hp5': ['#f7f6ef', '#151817', '#1d9a48', 'HP5'],
  F003: ['#f9f9f6', '#191a18', '#2a7cb5', 'PAN F'],
  F007: ['#f8f8f4', '#141414', '#d93d35', 'XP2'],
  // Kodak
  F001: ['#ffca35', '#291c16', '#be3823', '250D'],
  F002: ['#f1ae31', '#2c221e', '#db4331', '2460'],
  F009: ['#ffd142', '#33271d', '#ce3a1b', '2383'],
  F010: ['#ffc92d', '#181b18', '#b72f32', '2238'],
  F011: ['#19539b', '#ffffff', '#ffc327', '100D'],
  'film-portra-400': ['#f5d78c', '#231b15', '#cf4b27', 'PORTRA'],
  'film-gold-200': ['#ffcb2f', '#1d1612', '#c82b23', 'GOLD'],
  'film-tri-x-400': ['#1d1d1b', '#faf6e8', '#f5c02e', '400TX'],
  // Foma / Adox / ORWO / Bergger
  F004: ['#254d93', '#faf9e6', '#ef3931', 'R100'],
  F005: ['#25292d', '#fafafa', '#8eb5d9', 'SCALA'],
  F006: ['#f5f3ed', '#181718', '#db3020', 'CMS 20'],
  F008: ['#275fa8', '#f6f6ef', '#f7be38', 'UN54'],
  F012: ['#242425', '#ffffff', '#df823c', '400'],
  // Chinese film heritage: Lucky / Shanghai / Daidaihong
  'film-lucky-br100': ['#f8f2e2', '#1d201d', '#cc2a24', 'BR100'],
  'film-lucky-c200': ['#faf4e4', '#1a1c19', '#c92822', 'C200'],
  'film-lucky-c400': ['#f4ebd6', '#191b1a', '#b92622', 'C400'],
  'film-gp3-127': ['#1a1e21', '#f6f3e8', '#25a7c9', 'GP3 127'],
  'film-gp3-220': ['#1a1e21', '#f6f3e8', '#25a7c9', 'GP3 220'],
  'film-gp3-bw400': ['#1b1d1f', '#f7f4e8', '#d64733', 'GP3 400'],
  'film-gp3-color': ['#f7f0df', '#1e201f', '#d9482c', 'C400'],
  'film-ddh-negative': ['#a82722', '#fff7e5', '#f2c144', 'DDH NEG'],
  'film-ddh-positive': ['#8f201c', '#fff7e5', '#eab844', 'DDH POS'],
  // Fujifilm C200
  'film-fujicolor-c200': ['#eef5ee', '#123823', '#16874a', 'C200'],
  // Fujichrome (E-6 Reversal)
  'fuji05-fujichrome-velvia-50': ['#0e7a43', '#fafaf2', '#c7a455', 'RVP 50'],
  'fuji05-fujichrome-velvia-100': ['#0c7442', '#fafaf2', '#d2456c', 'RVP 100'],
  'fuji05-fujichrome-velvia-100f': ['#0c7442', '#fafaf2', '#2663c7', 'RVP100F'],
  'fuji05-fujichrome-provia-100f': ['#edf2ec', '#122b22', '#197b52', 'RDP III'],
  'fuji05-fujichrome-provia-400f': ['#e8efe9', '#122720', '#2b5ea8', 'RHP III'],
  'fuji05-fujichrome-astia-100f': ['#f4f2ea', '#1b2b24', '#c95c7c', 'RAP100F'],
  'fuji05-fujichrome-64t-type-ii': ['#1c3b63', '#f7f8f2', '#4db0d9', '64T II'],
  'fuji05-fujichrome-sensia-100': ['#eef3ef', '#173026', '#218b55', 'SENSIA'],
  'fuji05-fujichrome-sensia-200': ['#edf2ee', '#162f25', '#2a7bb8', 'SEN 200'],
  'fuji05-fujichrome-sensia-400': ['#e8eee9', '#142a22', '#7050a8', 'SEN 400'],
  // Fujicolor Pro / Press / NPL
  'fuji05-fujicolor-pro-160s': ['#f5f6f0', '#162820', '#1d8a51', 'PRO160S'],
  'fuji05-fujicolor-pro-160c': ['#f5f6f0', '#162820', '#d14c2b', 'PRO160C'],
  'fuji05-fujicolor-pro-400h': ['#edf4f1', '#142b23', '#158c64', 'PRO400H'],
  'fuji05-fujicolor-pro-800z': ['#e9f0ec', '#152720', '#3164a8', 'PRO800Z'],
  'fuji05-fujicolor-npl-160': ['#22385a', '#f5f6ef', '#38a07a', 'NPL 160'],
  'fuji05-fujicolor-press-400': ['#f2f4ec', '#15261e', '#17884b', 'PRESS400'],
  'fuji05-fujicolor-press-800': ['#eef2ea', '#15261e', '#2668a8', 'PRESS800'],
  // Fujicolor Superia / Reala / True Definition
  'fuji05-fujicolor-superia-100': ['#0e7a43', '#f8faf4', '#e04832', 'SUP 100'],
  'fuji05-fujicolor-superia-200': ['#0e7a43', '#f8faf4', '#f2b82e', 'SUP 200'],
  'fuji05-fujicolor-superia-x-tra-400': ['#0c7540', '#f8faf4', '#e53e30', 'X-TRA400'],
  'fuji05-fujicolor-superia-x-tra-800': ['#0b6a3b', '#f8faf4', '#2e88d6', 'X-TRA800'],
  'fuji05-fujicolor-superia-1600': ['#123c2a', '#f8faf4', '#f0a72e', 'SUP1600'],
  'fuji05-fujicolor-superia-reala': ['#0f6e42', '#f7faf2', '#52b886', 'REALA'],
  'fuji05-fujicolor-true-definition-400': ['#127345', '#f8faf4', '#df6c2e', 'TRUEDEF'],
  // Fujifilm Neopan B&W
  'fuji05-neopan-100-acros': ['#1b1f1d', '#f6f6ee', '#1ca058', 'ACROS'],
  'fuji05-neopan-400-professional': ['#1e2120', '#f6f6ee', '#2c9361', 'NEO 400'],
  'fuji05-neopan-1600-professional': ['#181b1a', '#f6f6ee', '#d85a32', 'NEO1600'],
  // Japan film history expansion (Konica / Sakura / Fuji Velvia RVP50 & REALA)
  'film-konica-gx3200': ['#183b8c', '#f8f9fc', '#e2462d', 'GX3200'],
  'film-konica-impresa50': ['#1e2536', '#f7f5ee', '#c89b45', 'IMPRESA'],
  'film-konica-ir750': ['#153978', '#f6f8fc', '#d8362a', 'IR 750'],
  'film-reala-500d': ['#0e6b40', '#f7faf4', '#e3a52d', '8592'],
  'film-reala-ace': ['#0e7442', '#f7faf4', '#d8452a', 'REALA'],
  'film-sakura-natural': ['#c22b36', '#fff8f2', '#f4c552', 'SAKURA'],
  'film-velvia-rvp50': ['#0d7942', '#fafaf2', '#c8a351', 'RVP50'],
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
  processCode: string
  formatSpec: string
}

function inferProcessCode(item: Summary, typeTag: string): string {
  const hay = [item.title, item.subtitle, ...item.tags].join(' ')
  if (/ECN-?2/i.test(hay) || /5207|7207/.test(hay)) return 'ECN-2'
  if (/ECP-?2/i.test(hay) || /2383|3383/.test(hay)) return 'ECP-2'
  if (/AN-?6/i.test(hay)) return 'C-41 / AN-6'
  if (/C-?41|CN-?16/i.test(hay)) return 'C-41'
  if (/E-?6|CR-?56/i.test(hay)) return 'E-6'
  if (typeTag === '反转' && /彩/.test(hay)) return 'E-6'
  if (typeTag === '彩负') return 'C-41'
  if (typeTag === '黑白') return 'B&W'
  if (typeTag === '电影') return 'CINE'
  return 'FILM'
}

function inferFormatSpec(item: Summary): string {
  const hay = [item.subtitle, ...item.tags].join(' ')
  const exp = hay.match(/(135|35\s*mm)[^\d]{0,3}(36|24)/i)
  if (exp) return `135-${exp[2]}`
  if (/\b127\b/.test(hay)) return '127'
  if (/\b220\b/.test(hay)) return '220'
  if (/\b135\b/.test(hay) && /\b120\b/.test(hay)) return '135 / 120'
  if (/\b120\b/.test(hay)) return '120'
  if (/\b135\b/.test(hay)) return '135-36'
  if (/35\s*mm|5207|5294|2383|2238/i.test(hay)) return '35mm'
  return '135 / 120'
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
  const processCode = inferProcessCode(item, typeTag)
  const formatSpec = inferFormatSpec(item)

  const known = papers[item.id]
  if (known) {
    const [base, ink, accent, code] = known
    return { base, ink, accent, code, brand, speed, typeTag, processCode, formatSpec }
  }

  // Derive realistic darkroom packaging palettes for curated stocks without hand-tuned entries.
  const lower = cleanTitle.toLowerCase()
  const shortCode =
    item.tags.find((t) => /^[A-Z]{2,5}\d{0,4}[A-Z]?$/.test(t) && !/^(ISO|EI)/.test(t)) ||
    (rest ? rest.split(/\s+/).slice(0, 2).join(' ') : brand).slice(0, 10).toUpperCase()

  if (/乐凯|lucky|shd|br100|保定|代代红/.test(lower))
    return { base: '#f7f1e3', ink: '#1d221f', accent: '#c93326', code: shortCode, brand: 'LUCKY', speed, typeTag, processCode, formatSpec }
  if (/公元|era|汕头/.test(lower))
    return { base: '#f4efe2', ink: '#1b2620', accent: '#236e4c', code: shortCode, brand: 'ERA', speed, typeTag, processCode, formatSpec }
  if (/上海|shanghai|gp3/.test(lower))
    return { base: '#212529', ink: '#f8f5ea', accent: '#25a7c9', code: shortCode, brand: 'SHANGHAI', speed, typeTag, processCode, formatSpec }
  if (/polaroid|宝丽来/.test(lower))
    return { base: '#f8f7f2', ink: '#1c1d1f', accent: '#2b70b8', code: shortCode, brand: 'POLAROID', speed, typeTag, processCode, formatSpec }
  if (/velvia/.test(lower))
    return { base: '#0e7a43', ink: '#f8f7ef', accent: '#cf3c6e', code: shortCode, brand: 'FUJICHROME', speed, typeTag, processCode, formatSpec }
  if (/provia|astia|sensia|trebi|fortia|rtp|t64/.test(lower))
    return { base: '#f4f4ec', ink: '#172b24', accent: '#1e7e57', code: shortCode, brand: 'FUJICHROME', speed, typeTag, processCode, formatSpec }
  if (/neopan|acros|presto/.test(lower))
    return { base: '#1f2321', ink: '#f6f5ee', accent: '#3c996b', code: shortCode, brand: 'FUJIFILM', speed, typeTag, processCode, formatSpec }
  if (/fuji|superia|pro\s*400|pro\s*160|natura|reala|venus|c200|press/.test(lower))
    return { base: '#f5f5ed', ink: '#14261d', accent: '#18844c', code: shortCode, brand: 'FUJICOLOR', speed, typeTag, processCode, formatSpec }
  if (/portra|ektar|gold|ultramax|colorplus|kodak|tri-x|tmax|t-max|double-x|vision/.test(lower))
    return { base: '#f6c73c', ink: '#241b15', accent: '#c93822', code: shortCode, brand: 'KODAK', speed, typeTag, processCode, formatSpec }
  if (/ilford|delta|fp4|hp5|sfx|ortho|pan/.test(lower))
    return { base: '#f6f5ee', ink: '#181a19', accent: '#257c4b', code: shortCode, brand: 'ILFORD', speed, typeTag, processCode, formatSpec }
  if (/agfa|vista|apx/.test(lower))
    return { base: '#f7f4ec', ink: '#221c19', accent: '#d94826', code: shortCode, brand: 'AGFA', speed, typeTag, processCode, formatSpec }
  if (/foma|retropan/.test(lower))
    return { base: '#214887', ink: '#f8f6ea', accent: '#e23b2c', code: shortCode, brand: 'FOMA', speed, typeTag, processCode, formatSpec }
  if (/orwo|wolfen/.test(lower))
    return { base: '#2f6ab0', ink: '#f7f7f0', accent: '#f4ba37', code: shortCode, brand: 'ORWO', speed, typeTag, processCode, formatSpec }
  if (/cinestill|silbersalz|lomography|lomo/.test(lower))
    return { base: '#242426', ink: '#faf8f0', accent: '#e35a2b', code: shortCode, brand: brand.toUpperCase(), speed, typeTag, processCode, formatSpec }

  return {
    base: sub.includes('黑白') ? '#262927' : '#f4f2e8',
    ink: sub.includes('黑白') ? '#f6f5ef' : '#1b201d',
    accent: sub.includes('反转') ? '#2c6c9e' : '#cf401b',
    code: shortCode,
    brand: brand.toUpperCase(),
    speed,
    typeTag,
    processCode,
    formatSpec,
  }
}
