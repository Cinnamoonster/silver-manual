import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import {
  ALL_BRAND_KEYS,
  inferBrandId,
  isSafeVisualUri,
  parseVisualPack,
  resolveBrandLogo,
  resolveEffectiveVisualMode,
  resolveFilmTextures,
  summarizeVisualPack,
  validateVisualPackUrl,
  VISUAL_PACK_SCHEMA,
} from '../src/catalog/visualPackLogic'
import { boxPalette, papers } from '../src/ui/motion'

const SAMPLE_JPG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/'
const SAMPLE_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB'

test('isSafeVisualUri allows safe raster data URIs and file URIs, rejects unsafe schemes', () => {
  assert.equal(isSafeVisualUri(SAMPLE_JPG), true)
  assert.equal(isSafeVisualUri(SAMPLE_PNG), true)
  assert.equal(isSafeVisualUri('file:///data/user/0/silver/box.jpg'), true)
  assert.equal(isSafeVisualUri('data:image/svg+xml;base64,PHN2Zz4='), false)
  assert.equal(isSafeVisualUri('javascript:alert(1)'), false)
  assert.equal(isSafeVisualUri('https://example.com/box.jpg'), false)
  assert.equal(isSafeVisualUri(''), false)
})

test('parseVisualPack validates schema, filters unsafe entries, and summarizes counts', () => {
  const pack = parseVisualPack({
    schema: VISUAL_PACK_SCHEMA,
    version: '1.0.0-local',
    generatedAt: '2026-12-16T00:00:00Z',
    films: {
      'pdf-hp5': {
        front: SAMPLE_JPG,
        end: SAMPLE_JPG,
        back: 'javascript:evil()',
        sourceKind: 'net',
      },
      '0417faf4f5be42538db49741140bc671': {
        front: SAMPLE_JPG,
        sourceKind: 'net',
      },
      'bad-entry': {
        front: 'https://remote.example/not-allowed.jpg',
      },
    },
    brands: {
      kodak: SAMPLE_PNG,
      evil: 'data:image/svg+xml;base64,PHN2Zz4=',
    },
  })

  assert.equal(pack.films['pdf-hp5']?.front, SAMPLE_JPG)
  assert.equal(pack.films['pdf-hp5']?.back, undefined)
  assert.equal(pack.films['bad-entry'], undefined)
  assert.equal(pack.brands.kodak, SAMPLE_PNG)
  assert.equal(pack.brands.evil, undefined)

  const sum = summarizeVisualPack(pack)
  assert.equal(sum.filmCount, 1)
  assert.equal(sum.packagingCount, 1)
  assert.equal(sum.brandCount, 1)
  assert.equal(sum.totalEntries, 3)

  // Direct and related resolution
  assert.equal(resolveFilmTextures(pack, 'pdf-hp5')?.front, SAMPLE_JPG)
  assert.equal(
    resolveFilmTextures(pack, 'film-tri-x-400', ['0417faf4f5be42538db49741140bc671'])?.front,
    SAMPLE_JPG,
  )
  assert.equal(resolveBrandLogo(pack, 'kodak'), SAMPLE_PNG)
  assert.equal(resolveBrandLogo(pack, 'film-gold-200', 'KODAK GOLD 200'), SAMPLE_PNG)
})

test('parseVisualPack rejects invalid schema or empty payloads', () => {
  assert.throws(() => parseVisualPack({ schema: 'wrong/1', films: {}, brands: {} }))
  assert.throws(() => parseVisualPack({ schema: VISUAL_PACK_SCHEMA, films: {}, brands: {} }))
})

test('resolveEffectiveVisualMode gates photo mode on an installed local visual pack', () => {
  assert.equal(resolveEffectiveVisualMode('vector', false), 'vector')
  assert.equal(resolveEffectiveVisualMode('vector', true), 'vector')
  assert.equal(resolveEffectiveVisualMode('photo', false), 'vector')
  assert.equal(resolveEffectiveVisualMode('photo', true), 'photo')
})

test('validateVisualPackUrl accepts http/https and rejects other protocols', () => {
  assert.equal(validateVisualPackUrl('http://192.168.1.5:8080/pack.json').protocol, 'http:')
  assert.equal(validateVisualPackUrl('https://example.com/pack.json').protocol, 'https:')
  assert.throws(() => validateVisualPackUrl('file:///etc/passwd'))
  assert.throws(() => validateVisualPackUrl('not-a-url'))
})

test('inferBrandId resolves all 22 catalog brands and common film names', () => {
  for (const key of ALL_BRAND_KEYS) {
    assert.equal(inferBrandId(key), key)
  }
  assert.equal(inferBrandId('film-gold-200', 'KODAK GOLD 200'), 'kodak')
  assert.equal(inferBrandId('fuji05-fujichrome-velvia-50', 'FUJICHROME Velvia 50'), 'fujifilm')
  assert.equal(inferBrandId('film-lucky-c200', '乐凯 C200'), 'lucky')
  assert.equal(inferBrandId('film-gp3-127', '上海 GP3 100 · 127'), 'shanghai')
  assert.equal(inferBrandId('film-ddh-negative', 'Daidaihong 彩色电影负片'), 'daidaihong')
})

test('every formal film in catalog-v3.db has a dedicated box colorway and technical label specs', () => {
  const dbPath = fileURLToPath(new URL('../assets/catalog-v3.db', import.meta.url))
  const db = new DatabaseSync(dbPath, { readOnly: true })
  try {
    const films = db
      .prepare(`SELECT id, title, subtitle, summary, tags FROM entry WHERE kind = 'film' ORDER BY id`)
      .all() as { id: string; title: string; subtitle: string; summary: string; tags: string }[]
    assert.ok(films.length >= 53, `Expected >= 53 formal films, got ${films.length}`)
    for (const row of films) {
      assert.ok(papers[row.id], `Missing bespoke papers entry for film ${row.id} (${row.title})`)
      const pal = boxPalette({
        id: row.id,
        kind: 'film',
        title: row.title,
        subtitle: row.subtitle,
        summary: row.summary,
        tags: JSON.parse(row.tags || '[]'),
      })
      assert.ok(pal.code.length > 0, `Empty box code for ${row.id}`)
      assert.ok(pal.processCode.length > 0, `Empty processCode for ${row.id}`)
      assert.ok(pal.formatSpec.length > 0, `Empty formatSpec for ${row.id}`)
    }
  } finally {
    db.close()
  }
})
