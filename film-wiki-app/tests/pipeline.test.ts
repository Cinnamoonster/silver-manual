import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { Catalog } from '../src/catalog'
import { boxPalette } from '../src/ui/motion'
import { cleanLocator, formatLinkBadge, friendlyFactLabel, isArchivalMetadataFact } from '../src/ui/copyFilter'
import manifest from '../src/catalog/manifest.json'

test('Active catalog manifest matches SQLite DB on disk and enforces single-asset static binding', () => {
  const bytes = readFileSync(manifest.assetFile)
  const sha = createHash('sha256').update(bytes).digest('hex')
  assert.equal(bytes.length, manifest.bytes)
  assert.equal(sha, manifest.sha256)

  const db = new DatabaseSync(manifest.assetFile, { readOnly: true })
  try {
    assert.equal(db.prepare('PRAGMA user_version').get()?.user_version, manifest.version)
    assert.equal(db.prepare('PRAGMA integrity_check').get()?.integrity_check, 'ok')
    assert.equal(db.prepare('SELECT count(*) n FROM entry').get()?.n, manifest.counts.total)
    assert.equal(db.prepare("SELECT count(*) n FROM entry WHERE kind='film'").get()?.n, manifest.counts.film)
  } finally {
    db.close()
  }

  // Metro/Expo must only statically require ONE catalog DB asset to avoid double-bundling.
  const activeTs = readFileSync('src/catalog/active.ts', 'utf8').replace(/\/\/.*$/gm, '')
  const requires = activeTs.match(/\brequire\s*\(/g) ?? []
  assert.equal(requires.length, 1, 'src/catalog/active.ts must contain strictly one require()')
  assert.ok(activeTs.includes(manifest.databaseName))

  // App.tsx must bind through ACTIVE_CATALOG rather than hardcoding catalog.db.
  const appTsx = readFileSync('App.tsx', 'utf8')
  assert.ok(appTsx.includes('ACTIVE_CATALOG'))
  assert.doesNotMatch(appTsx, /require\(['"]\.\/assets\/catalog/)
})

test('V3 new film topics and future Chinese film stocks get authentic box palettes', () => {
  const db = new DatabaseSync(manifest.assetFile, { readOnly: true })
  try {
    const catalog = new Catalog({
      getAllSync<T>(sql: string, params: (string | number)[]) {
        return db.prepare(sql).all(...params) as T[]
      },
    })
    if (manifest.version >= 3) {
      for (const [id, expectedCode] of [
        ['film-portra-400', 'PORTRA'],
        ['film-gold-200', 'GOLD'],
        ['film-fujicolor-c200', 'C200'],
        ['film-tri-x-400', '400TX'],
      ] as const) {
        const entry = catalog.get(id)
        assert.ok(entry, 'Missing v3 film topic ' + id)
        const pal = boxPalette(entry)
        assert.equal(pal.code, expectedCode)
        assert.ok(pal.base.startsWith('#') && pal.accent.startsWith('#'))
      }
    }
    // Verify future Chinese film stocks work out-of-the-box without editing motion.ts
    for (const [title, expectedBrand] of [
      ['乐凯 C200', 'LUCKY'],
      ['公元 100', 'ERA'],
      ['上海 GP3 100', 'SHANGHAI'],
      ['Polaroid GridFilm', 'POLAROID'],
    ] as const) {
      const pal = boxPalette({
        id: 'future-test',
        kind: 'film',
        title,
        subtitle: '彩色负片',
        summary: '',
        tags: ['ISO 200'],
      })
      assert.equal(pal.brand, expectedBrand)
    }
  } finally {
    db.close()
  }
})

test('Copy filter strips internal hashes, scan filenames, and duplicated relation labels', () => {
  assert.equal(
    cleanLocator('00021_000 · 盒面与档案规格 · dekuNukem · FPA · a1bc0a51'),
    '盒面与档案规格',
  )
  assert.equal(
    cleanLocator('第 1 页 · 120 五卷装公告 · 文内订货日 2022-03-21'),
    '第 1 页 · 120 五卷装公告 · 文内订货日 2022-03-21',
  )
  assert.equal(
    formatLinkBadge({
      id: 'x',
      relation: 'candidate',
      label: '候选',
      scope: '',
      direction: 'forward',
      evidence_ids: [],
    }),
    '待确认同款',
  )
  assert.equal(
    formatLinkBadge({
      id: 'x',
      relation: 'different',
      label: '规格不同',
      scope: '',
      direction: 'forward',
      evidence_ids: [],
    }),
    '规格不同',
  )
  assert.equal(
    formatLinkBadge({
      id: 'x',
      relation: 'context',
      label: '读故事',
      scope: '',
      direction: 'forward',
      evidence_ids: [],
    }),
    '延伸故事',
  )
  assert.equal(isArchivalMetadataFact('实物定位'), true)
  assert.equal(isArchivalMetadataFact('张数冲突'), false)
  assert.equal(friendlyFactLabel('有效期（档案）'), '标示有效期')
})
