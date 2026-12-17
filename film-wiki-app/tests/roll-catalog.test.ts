import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { Catalog } from '../src/catalog'
import { extractCatalogDefaults, popularRollFilms, searchRollFilms } from '../src/ui/rollCatalog'

const dbPath = fileURLToPath(new URL('../assets/catalog-v3.db', import.meta.url))
const db = new DatabaseSync(dbPath, { readOnly: true })
const catalog = new Catalog({
  getAllSync: (sql, params) => db.prepare(sql).all(...params) as never[],
})

test('popularRollFilms returns curated formal films from catalog-v3.db', () => {
  const list = popularRollFilms(catalog, 6)
  assert.equal(list.length, 6)
  assert.ok(list.every((item) => item.kind === 'film'))
  assert.ok(list.some((item) => item.id === 'pdf-hp5'))
  assert.ok(list.some((item) => item.id === 'film-gold-200'))
})

test('searchRollFilms returns formal topics first and historical raw catalog entries on query', () => {
  const initial = searchRollFilms(catalog, '')
  assert.ok(initial.formal.length >= 16)
  assert.equal(initial.raw.length, 0)

  const gold = searchRollFilms(catalog, '金200')
  assert.equal(gold.formal[0]?.id, 'film-gold-200')
  assert.ok(gold.raw.length > 0)

  const konica = searchRollFilms(catalog, 'GX3200')
  assert.equal(konica.formal[0]?.id, 'film-konica-gx3200')
})

test('extractCatalogDefaults derives safe metadata without inventing shot EI or ambiguous format', () => {
  const hp5 = catalog.get('pdf-hp5')!
  const hp5Def = extractCatalogDefaults(hp5)
  assert.equal(hp5Def.articleId, 'pdf-hp5')
  assert.equal(hp5Def.name, 'ILFORD HP5 Plus')
  assert.equal(hp5Def.rated, 'ISO 400')
  // HP5 supports 135, 120, and sheet -> must NOT guess a single format
  assert.equal(hp5Def.suggestedFormat, '')

  const c200 = catalog.get('film-lucky-c200')!
  const c200Def = extractCatalogDefaults(c200)
  assert.equal(c200Def.name, '乐凯 C200')
  assert.equal(c200Def.rated, 'ISO 200')
  assert.equal(c200Def.suggestedFormat, '135')

  const cine = catalog.get('film-reala-500d')!
  const cineDef = extractCatalogDefaults(cine)
  assert.equal(cineDef.suggestedFormat, '电影片')
  assert.equal(cineDef.rated, 'EI 500')
})
