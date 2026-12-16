export const VISUAL_PACK_SCHEMA = 'silver-visual-pack/1' as const

export type VisualDisplayMode = 'vector' | 'photo'

export function resolveEffectiveVisualMode(
  preferred: VisualDisplayMode,
  hasPack: boolean,
): VisualDisplayMode {
  return preferred === 'photo' && hasPack ? 'photo' : 'vector'
}

export type BrandKey =
  | 'adox'
  | 'agfa'
  | 'bergger'
  | 'cinestill'
  | 'daidaihong'
  | 'efke'
  | 'era'
  | 'ferrania'
  | 'foma'
  | 'fujifilm'
  | 'harman'
  | 'ilford'
  | 'kentmere'
  | 'kodak'
  | 'konica'
  | 'lomography'
  | 'lucky'
  | 'orwo'
  | 'polaroid'
  | 'rollei'
  | 'sakura'
  | 'shanghai'
  | 'svema'

export const ALL_BRAND_KEYS: readonly BrandKey[] = [
  'adox',
  'agfa',
  'bergger',
  'cinestill',
  'daidaihong',
  'efke',
  'era',
  'ferrania',
  'foma',
  'fujifilm',
  'harman',
  'ilford',
  'kentmere',
  'kodak',
  'konica',
  'lomography',
  'lucky',
  'orwo',
  'polaroid',
  'rollei',
  'sakura',
  'shanghai',
  'svema',
]

export type BoxFaceTextures = {
  front?: string
  back?: string
  end?: string
  leftEnd?: string
  top?: string
  /** 'net' = cropped from an unfolded flat box scan; 'photo' = assembled box photo */
  sourceKind?: 'net' | 'photo'
}

export type VisualPackData = {
  schema: typeof VISUAL_PACK_SCHEMA
  version: string
  generatedAt: string
  note?: string
  films: Record<string, BoxFaceTextures>
  brands: Record<string, string>
}

export type VisualPackSummary = {
  version: string
  generatedAt: string
  filmCount: number
  packagingCount: number
  brandCount: number
  totalEntries: number
}

const HEX_UUID_RE = /^[0-9a-f]{32}$/i
const SAFE_DATA_IMAGE_RE = /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=\s]+$/
const SAFE_FILE_URI_RE = /^file:\/\/[^\s"'<>]+$/i

export function isSafeVisualUri(uri: unknown): uri is string {
  if (typeof uri !== 'string' || uri.length < 10 || uri.length > 2_500_000) return false
  return SAFE_DATA_IMAGE_RE.test(uri) || SAFE_FILE_URI_RE.test(uri)
}

export function parseVisualPack(raw: unknown): VisualPackData {
  if (!raw || typeof raw !== 'object') {
    throw new Error('图包格式无效：根节点必须是 JSON 对象')
  }
  const obj = raw as Record<string, unknown>
  if (obj.schema !== VISUAL_PACK_SCHEMA) {
    throw new Error(`不支持的图包格式（期望 ${VISUAL_PACK_SCHEMA}）`)
  }
  const version = typeof obj.version === 'string' && obj.version.trim() ? obj.version.trim() : '1.0'
  const generatedAt =
    typeof obj.generatedAt === 'string' && obj.generatedAt.trim()
      ? obj.generatedAt.trim()
      : new Date().toISOString()
  const note = typeof obj.note === 'string' ? obj.note.trim() : undefined

  const films: Record<string, BoxFaceTextures> = {}
  if (obj.films && typeof obj.films === 'object') {
    for (const [id, entry] of Object.entries(obj.films as Record<string, unknown>)) {
      if (!id || !entry || typeof entry !== 'object') continue
      const rec = entry as Record<string, unknown>
      const clean: BoxFaceTextures = {}
      if (isSafeVisualUri(rec.front)) clean.front = rec.front
      if (isSafeVisualUri(rec.back)) clean.back = rec.back
      if (isSafeVisualUri(rec.end)) clean.end = rec.end
      if (isSafeVisualUri(rec.leftEnd)) clean.leftEnd = rec.leftEnd
      if (isSafeVisualUri(rec.top)) clean.top = rec.top
      if (rec.sourceKind === 'net' || rec.sourceKind === 'photo') clean.sourceKind = rec.sourceKind
      if (clean.front || clean.back || clean.end || clean.leftEnd || clean.top) {
        films[id] = clean
      }
    }
  }

  const brands: Record<string, string> = {}
  if (obj.brands && typeof obj.brands === 'object') {
    for (const [id, uri] of Object.entries(obj.brands as Record<string, unknown>)) {
      if (id && isSafeVisualUri(uri)) {
        brands[id.toLowerCase()] = uri
      }
    }
  }

  if (Object.keys(films).length === 0 && Object.keys(brands).length === 0) {
    throw new Error('图包中未包含有效的包装图或品牌标识')
  }

  return { schema: VISUAL_PACK_SCHEMA, version, generatedAt, note, films, brands }
}

export function summarizeVisualPack(pack: VisualPackData): VisualPackSummary {
  let filmCount = 0
  let packagingCount = 0
  for (const id of Object.keys(pack.films)) {
    if (HEX_UUID_RE.test(id)) packagingCount++
    else filmCount++
  }
  const brandCount = Object.keys(pack.brands).length
  return {
    version: pack.version,
    generatedAt: pack.generatedAt,
    filmCount,
    packagingCount,
    brandCount,
    totalEntries: filmCount + packagingCount + brandCount,
  }
}

export function resolveFilmTextures(
  pack: VisualPackData | null,
  id: string,
  relatedIds?: readonly string[],
): BoxFaceTextures | undefined {
  if (!pack) return undefined
  if (pack.films[id]) return pack.films[id]
  if (relatedIds) {
    for (const rel of relatedIds) {
      if (pack.films[rel]) return pack.films[rel]
    }
  }
  return undefined
}

const brandSet = new Set<string>(ALL_BRAND_KEYS)

export function inferBrandId(id: string, title?: string): BrandKey | null {
  const lowerId = id.toLowerCase().trim()
  if (brandSet.has(lowerId)) return lowerId as BrandKey

  const hay = `${id} ${title ?? ''}`.toLowerCase()
  if (/lucky|乐凯|br100|shd/.test(hay)) return 'lucky'
  if (/shanghai|上海|gp3/.test(hay)) return 'shanghai'
  if (/daidaihong|代代红|ddh/.test(hay)) return 'daidaihong'
  if (/era\b|公元|汕头/.test(hay)) return 'era'
  if (/kodak|柯达|portra|gold\s*200|tri-x|vision3?|aerocolor|ektachrome|2238|2383|2460|5207|5294/.test(hay))
    return 'kodak'
  if (/fuji|富士|velvia|provia|astia|sensia|superia|neopan|acros|fujicolor|fujichrome/.test(hay))
    return 'fujifilm'
  if (/ilford|伊尔福|hp5|pan\s*f|xp2|fp4|delta\s*(?:100|400|3200)/.test(hay)) return 'ilford'
  if (/kentmere|肯特米尔/.test(hay)) return 'kentmere'
  if (/harman|哈曼|phoenix/.test(hay)) return 'harman'
  if (/agfa|爱克发|vista|apx/.test(hay)) return 'agfa'
  if (/orwo|奥尔沃|wolfen|un54/.test(hay)) return 'orwo'
  if (/foma|福马|fomapan|retropan/.test(hay)) return 'foma'
  if (/adox|爱多克斯|scala|cms\s*20/.test(hay)) return 'adox'
  if (/bergger|贝格|pancro/.test(hay)) return 'bergger'
  if (/polaroid|宝丽来/.test(hay)) return 'polaroid'
  if (/rollei|禄来/.test(hay)) return 'rollei'
  if (/cinestill/.test(hay)) return 'cinestill'
  if (/lomography|lomo\b|乐魔/.test(hay)) return 'lomography'
  if (/sakura|樱花|さくら|六樱社/.test(hay)) return 'sakura'
  if (/konica|柯尼卡|小西六/.test(hay)) return 'konica'
  if (/ferrania|费拉尼亚/.test(hay)) return 'ferrania'
  if (/efke|艾福克/.test(hay)) return 'efke'
  if (/svema|свема/.test(hay)) return 'svema'
  return null
}

export function resolveBrandLogo(
  pack: VisualPackData | null,
  id: string,
  title?: string,
): string | undefined {
  if (!pack) return undefined
  const key = inferBrandId(id, title)
  if (!key) return undefined
  return pack.brands[key]
}

export function validateVisualPackUrl(rawUrl: string): URL {
  let parsed: URL
  try {
    parsed = new URL(rawUrl.trim())
  } catch {
    throw new Error('请输入有效的 http:// 或 https:// 图包链接')
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('仅支持 http:// 或 https:// 协议的图包链接')
  }
  return parsed
}
