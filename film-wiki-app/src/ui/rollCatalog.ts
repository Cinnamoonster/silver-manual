import type { Catalog, Summary } from '../catalog'

export const POPULAR_ROLL_FILM_IDS = [
  'pdf-hp5',
  'film-gold-200',
  'film-portra-400',
  'film-tri-x-400',
  'film-fujicolor-c200',
  'fuji05-fujichrome-velvia-50',
  'film-lucky-c200',
  'film-gp3-bw400',
] as const

export type CatalogRollDefaults = {
  articleId: string
  name: string
  candidates: string
  rated: string
  suggestedFormat: '' | '135' | '120' | '页片' | '电影片' | '其他'
}

export function shortFilmTitle(title: string): string {
  return title.split('：')[0].trim()
}

// Extract factual catalog metadata without ever fabricating user-specific exposure (EI),
// expiry dates, batch numbers, or storage history (P0-03/04/05 invariant).
export function extractCatalogDefaults(item: Summary): CatalogRollDefaults {
  const cleanName = shortFilmTitle(item.title)
  const rated =
    item.tags.find((t) => /^(?:ISO|EI|DIN)\s*\d+/i.test(t)) ??
    item.subtitle.match(/\b(?:ISO|EI|DIN)\s*\d+\b/i)?.[0] ??
    ''

  const hay = `${item.subtitle} ${item.tags.join(' ')}`
  const has135 = /\b135\b/.test(hay)
  const has120 = /\b120\b/.test(hay)
  const hasSheet = /页片/.test(hay)
  const hasCine = /电影/.test(hay)
  const hasOther = /\b(?:127|220|110|APS)\b/i.test(hay)

  let suggestedFormat: CatalogRollDefaults['suggestedFormat'] = ''
  const formatFlags = [has135, has120, hasSheet, hasCine, hasOther].filter(Boolean).length
  if (formatFlags === 1) {
    if (hasCine) suggestedFormat = '电影片'
    else if (has135) suggestedFormat = '135'
    else if (has120) suggestedFormat = '120'
    else if (hasSheet) suggestedFormat = '页片'
    else if (hasOther) suggestedFormat = '其他'
  }

  return {
    articleId: item.id,
    name: cleanName,
    candidates: cleanName,
    rated,
    suggestedFormat,
  }
}

export function popularRollFilms(catalog: Catalog, limit = 8): Summary[] {
  const picked: Summary[] = []
  const seen = new Set<string>()
  for (const id of POPULAR_ROLL_FILM_IDS) {
    const art = catalog.get(id)
    if (art && art.kind === 'film' && !seen.has(art.id)) {
      picked.push({
        id: art.id,
        kind: art.kind,
        title: art.title,
        subtitle: art.subtitle,
        summary: art.summary,
        tags: art.tags,
      })
      seen.add(art.id)
    }
    if (picked.length >= limit) return picked
  }
  for (const item of catalog.search('', 'film', 24, 0)) {
    if (picked.length >= limit) break
    if (!seen.has(item.id)) {
      picked.push(item)
      seen.add(item.id)
    }
  }
  return picked
}

export function searchRollFilms(
  catalog: Catalog,
  query: string,
): { formal: Summary[]; raw: Summary[] } {
  const q = query.trim()
  if (!q) {
    const top = popularRollFilms(catalog, 8)
    const seen = new Set(top.map((x) => x.id))
    const more = catalog.search('', 'film', 25, 0).filter((x) => !seen.has(x.id))
    return { formal: [...top, ...more].slice(0, 20), raw: [] }
  }
  return {
    formal: catalog.search(q, 'film', 16, 0),
    raw: catalog.search(q, 'raw', 10, 0),
  }
}
