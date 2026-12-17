import test from 'node:test'
import assert from 'node:assert/strict'
import type { Summary } from '../src/catalog'
import {
  classifySummaryCategory,
  DEFAULT_FILM_FILTER,
  filterFilms,
  formatProductionStatusBadge,
} from '../src/filmFilter'
import { classifyFilm, defaultManuscript, resolveBaseDevInfo, PROCESS_TEMPLATES } from '../src/processLibrary'

const sampleFilms: Summary[] = [
  {
    id: 'pdf-hp5',
    kind: 'film',
    title: 'ILFORD HP5 Plus',
    subtitle: '黑白负片 · ISO 400',
    summary: '',
    tags: ['ISO 400', '135', '120'],
    productionStatus: { state: 'active', discontinued_year: null, latest_known_expiry: null },
  },
  {
    id: 'film-ektachrome-e100vs',
    kind: 'film',
    title: 'Kodak EKTACHROME E100VS',
    subtitle: '彩色反转片 · ISO 100',
    summary: '',
    tags: ['彩色反转片', 'ISO 100', 'E-6'],
    productionStatus: {
      state: 'discontinued',
      discontinued_year: 2012,
      latest_known_expiry: '2014',
    },
  },
  {
    id: 'F001',
    kind: 'film',
    title: 'Kodak VISION3 250D 5207',
    subtitle: '电影彩色负片',
    summary: '',
    tags: ['5207', 'ECN-2', 'ISO 250'],
    productionStatus: { state: 'active', discontinued_year: null, latest_known_expiry: null },
  },
  {
    id: 'film-fuji-natura-1600',
    kind: 'film',
    title: 'FUJICOLOR NATURA 1600',
    subtitle: '彩色负片 · ISO 1600',
    summary: '',
    tags: ['彩色负片', 'ISO 1600', 'C-41'],
    productionStatus: {
      state: 'discontinued',
      discontinued_year: 2018,
      latest_known_expiry: '2020',
    },
  },
]

test('filterFilms filters by production status, category, and ISO band accurately', () => {
  assert.equal(filterFilms(sampleFilms, DEFAULT_FILM_FILTER).length, 4)

  const discontinued = filterFilms(sampleFilms, { ...DEFAULT_FILM_FILTER, status: 'discontinued' })
  assert.deepEqual(
    discontinued.map((f) => f.id),
    ['film-ektachrome-e100vs', 'film-fuji-natura-1600'],
  )

  const e6 = filterFilms(sampleFilms, { ...DEFAULT_FILM_FILTER, category: 'e6' })
  assert.deepEqual(
    e6.map((f) => f.id),
    ['film-ektachrome-e100vs'],
  )

  const highIso = filterFilms(sampleFilms, { ...DEFAULT_FILM_FILTER, iso: 'high' })
  assert.deepEqual(
    highIso.map((f) => f.id),
    ['film-fuji-natura-1600'],
  )

  assert.equal(classifySummaryCategory(sampleFilms[2]!), 'cine')
  const badge = formatProductionStatusBadge(sampleFilms[1]!.productionStatus)
  assert.equal(badge.tone, 'amber')
  assert.ok(badge.full.includes('2012') && badge.full.includes('2014'))
})

test('resolveBaseDevInfo prefers catalog devTimes over hardcoded defaults when available', () => {
  const bwTpl = PROCESS_TEMPLATES.find((t) => t.id === 'std-bw-neg')!
  const profile = classifyFilm({
    id: 'r1',
    name: 'ILFORD FP4 Plus',
    format: '135',
    articleId: 'film-fp4-plus',
    version: 1,
    photo: '',
    fields: { rated: 'ISO 125' },
    updated: '2026-12-17T00:00:00.000Z',
  })
  const info = resolveBaseDevInfo(bwTpl, profile, 'd76-1+1', [
    {
      process: 'bw',
      developer: 'Kodak D-76',
      dilution: '1+1',
      temp_c: 20,
      seconds: 660,
      source_note: 'ILFORD FP4 Plus 官方技术表',
    },
  ])
  assert.equal(info.exactMatch, true)
  assert.equal(info.baseSeconds, 660)
  assert.ok(info.referenceNote.includes('ILFORD FP4 Plus 官方技术表'))

  const id11Stock = [
    {
      process: 'bw' as const,
      developer: 'ILFORD ID-11',
      dilution: '原液',
      temp_c: 20,
      seconds: 510,
      source_note: 'ILFORD 黑白卷片显影表 · 按标称速度',
    },
  ]
  const ms = defaultManuscript(profile, id11Stock)
  assert.equal(ms.developerId, 'd76-stock')
  const stockInfo = resolveBaseDevInfo(bwTpl, profile, ms.developerId, id11Stock)
  assert.equal(stockInfo.baseSeconds, 510)
  assert.equal(stockInfo.exactMatch, true)
  assert.ok(stockInfo.bathName.includes('ID-11'))
})
