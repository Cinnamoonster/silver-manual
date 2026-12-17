import type { ProductionStatus, Summary } from './catalog'
import { parseNominalIso } from './processLibrary'

export type FilmStatusFilter = 'all' | 'active' | 'discontinued'
export type FilmCategoryFilter = 'all' | 'c41' | 'bw' | 'e6' | 'cine'
export type FilmIsoFilter = 'all' | 'low' | 'mid' | 'high'

export type FilmFilterState = {
  status: FilmStatusFilter
  category: FilmCategoryFilter
  iso: FilmIsoFilter
}

export const DEFAULT_FILM_FILTER: FilmFilterState = {
  status: 'all',
  category: 'all',
  iso: 'all',
}

export function classifySummaryCategory(item: Summary): Exclude<FilmCategoryFilter, 'all'> {
  const hay = [item.id, item.title, item.subtitle, ...item.tags].join(' ')
  if (
    item.id === 'F001' ||
    item.id === 'F009' ||
    item.id === 'film-reala-500d' ||
    item.id === 'film-ddh-negative' ||
    item.id === 'film-ddh-positive' ||
    /vision3|5207|5219|5203|5222|ecn-?2|ecp-?2|cinestill|电影|remjet/i.test(hay)
  ) {
    return 'cine'
  }
  if (
    item.id === 'F011' ||
    item.id === 'film-velvia-rvp50' ||
    item.id === 'film-sakura-natural' ||
    item.id.startsWith('fuji05-fujichrome-') ||
    /fujichrome|ektachrome|kodachrome|velvia|provia|astia|sensia|\be100(?:vs|g)?\b|彩色反转|正片|e-?6/i.test(
      hay,
    )
  ) {
    return 'e6'
  }
  if (
    item.id === 'F002' ||
    item.id === 'film-gold-200' ||
    item.id === 'film-portra-400' ||
    item.id === 'film-fujicolor-c200' ||
    item.id === 'film-gp3-color' ||
    item.id.startsWith('film-lucky-c') ||
    item.id === 'film-lucky-br100' ||
    item.id.startsWith('fuji05-fujicolor-') ||
    /彩色负片|彩负|portra|gold|ultramax|colorplus|ektar|pro\s*image|superia|fujicolor|aerocolor|phoenix|lomo.*color|agfa.*vista|natura|pro\s*160|pro\s*400h/i.test(
      hay,
    )
  ) {
    return 'c41'
  }
  return 'bw'
}

export function extractSummaryIso(item: Summary): number | null {
  return parseNominalIso([item.title, item.subtitle, ...item.tags].join(' '))
}

export function formatProductionStatusBadge(status?: ProductionStatus): {
  short: string
  full: string
  tone: 'green' | 'amber' | 'blue' | 'muted'
} {
  if (!status || status.state === 'unknown') {
    return { short: '待核实', full: '产线状态待核实', tone: 'muted' }
  }
  if (status.state === 'active') {
    return { short: '在产', full: '在产供应中', tone: 'green' }
  }
  if (status.state === 'revived') {
    return { short: '复产', full: '复产 / 恢复供应', tone: 'blue' }
  }
  const yr = status.discontinued_year ? ` · ${status.discontinued_year}` : ''
  const exp = status.latest_known_expiry ? ` · 常见最晚保质期 ${status.latest_known_expiry}` : ''
  return {
    short: `停产${yr}`,
    full: `已停产${status.discontinued_year ? `（${status.discontinued_year}）` : ''}${exp}`,
    tone: 'amber',
  }
}

export function isFilmFilterActive(filter: FilmFilterState): boolean {
  return filter.status !== 'all' || filter.category !== 'all' || filter.iso !== 'all'
}

export function filterFilms(items: Summary[], filter: FilmFilterState): Summary[] {
  if (!isFilmFilterActive(filter)) return items
  return items.filter((item) => {
    if (filter.status !== 'all') {
      const state = item.productionStatus?.state ?? 'unknown'
      if (filter.status === 'active' && state !== 'active' && state !== 'revived') return false
      if (filter.status === 'discontinued' && state !== 'discontinued') return false
    }
    if (filter.category !== 'all') {
      if (classifySummaryCategory(item) !== filter.category) return false
    }
    if (filter.iso !== 'all') {
      const iso = extractSummaryIso(item)
      if (iso === null) return false
      if (filter.iso === 'low' && iso > 100) return false
      if (filter.iso === 'mid' && (iso <= 100 || iso > 400)) return false
      if (filter.iso === 'high' && iso <= 400) return false
    }
    return true
  })
}
