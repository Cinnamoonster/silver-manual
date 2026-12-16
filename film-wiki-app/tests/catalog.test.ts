import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { Catalog, CATALOG_DATABASE } from '../src/catalog'

const db = new DatabaseSync('assets/catalog.db', { readOnly: true })
const all = <T>(sql: string, params: (string | number)[] = []) =>
  db.prepare(sql).all(...params) as T[]
const catalog = new Catalog({ getAllSync: all })
after(() => db.close())

test('Verified handoff counts, independent supplemental notes and zero executable cards', () => {
  const counts = all<{ kind: string; n: number }>(
    "SELECT kind,count(*) n FROM entry WHERE origin<>'supplement' GROUP BY kind",
  )
  assert.deepEqual(Object.fromEntries(counts.map((x) => [x.kind, x.n])), {
    raw: 8710,
    film: 12,
    process: 33,
    source: 109,
    work: 6,
  })
  assert.equal(CATALOG_DATABASE, 'silver-catalog-v2.db')
  assert.equal(db.prepare('PRAGMA user_version').get()?.user_version, 2)
  const extra = all<{ kind: string; n: number }>(
    "SELECT kind,count(*) n FROM entry WHERE origin='supplement' GROUP BY kind",
  )
  assert.deepEqual(Object.fromEntries(extra.map((x) => [x.kind, x.n])), {
    film: 28,
    source: 22,
  })
  for (const id of ['pdf-hp5', 'doc-hp5', 'doc-cs41'])
    assert.ok(catalog.get(id))
  assert.equal(
    all('SELECT id FROM entry WHERE machine_executable<>0').length,
    0,
  )
  assert.equal(all('PRAGMA foreign_key_check').length, 0)
  assert.throws(() => db.exec('UPDATE entry SET title=title'), /readonly/)
})
test('Raw identities retain 12 fields including Pic, duplicate links, and their actual CSV line', () => {
  const [record] = all<{ source_line: number; detail: string }>(
    'SELECT source_line,detail FROM entry WHERE source_line=4',
  )
  const row = JSON.parse(record.detail)
  assert.equal(Object.keys(row).length, 12)
  assert.equal(row.Pic, '3Rings100DX.jpg')
  assert.equal(row.Ava, '0')
  assert.equal(row.reliability, '')
  const extras = all<{ id: string; duplicate_of: string }>(
    `SELECT d.id,d.duplicate_of FROM entry d JOIN entry first ON d.duplicate_of=first.id WHERE d.detail=first.detail AND first.source_line<d.source_line`,
  )
  assert.equal(extras.length, 7)
  for (const { id, duplicate_of } of extras)
    assert.equal(catalog.get(id)?.related[0].id, duplicate_of)
  assert.deepEqual(
    all<{ start: number; end: number }>(
      'SELECT min(source_line) start,max(source_line) end FROM entry',
    ).map((x) => [x.start, x.end]),
    [[2, 8711]],
  )
  const [raw] = catalog.search('HP5', 'raw')
  const article = catalog.get(raw.id)!
  assert.equal(article.sources[0].id, 'S001')
  assert.match(
    catalog.assertions([article.facts[0].assertion_id])[0].locator,
    /film_database.csv · 第 \d+ 行/,
  )
})
test('Raw labels and assertion IDs follow CSV fields even when detail keys are reversed', () => {
  const labels = {
    'DX extract': 'DX 摘要',
    'DX full': 'DX 完整编码',
    Name: '原名',
    'Original Film or informations': '原片或补充说明',
    Manufacturer: '制造商原文',
    reliability: 'reliability 原码',
    Country: '国家或产地原文',
    'Beginning year': '起始年原文',
    'End year': '终止年原文',
    Distributor: '经销商',
    Ava: 'Ava 原码',
    Pic: 'Pic 文件名',
  }
  const fields = Object.keys(labels).reverse().map((name) => [name, name])
  const detail = JSON.stringify(Object.fromEntries(fields))
  const reader = new Catalog({
    getAllSync<T>(sql: string, params: (string | number)[]) {
      return all<T>(sql, params).map((row) => ({ ...row, detail }))
    },
  })
  const [raw] = catalog.search('', 'raw', 1)
  const facts = reader.get(raw.id)!.facts
  assert.deepEqual(Object.fromEntries(facts.map((f) => [f.value, f.label])), labels)
  const ids = Object.keys(labels).map((_, i) => raw.id + ':' + i)
  assert.deepEqual(reader.assertions(ids).map((a) => a.field_path), Object.keys(labels))
})
test('Search, Chinese aliases, original film codes and special processes exclude generated identity collisions', () => {
  const agfa = catalog.search('爱克發100', 'raw')
  assert.ok(agfa.length)
  assert.deepEqual(agfa, catalog.search('agfa 100', 'raw'))
  assert.equal(catalog.search('5207')[0].id, 'F001')
  assert.equal(catalog.search('柯达 5207')[0].id, 'F001')
  assert.equal(
    catalog.search('１２０', 'film').some((x) => x.id === 'pdf-hp5'),
    true,
  )
  assert.equal(catalog.search('伊尔福 HP5+')[0].id, 'pdf-hp5')
  assert.equal(catalog.search('HP5')[0].id, 'pdf-hp5')
  assert.equal(
    catalog
      .search('正冲', 'process')
      .some((x) => x.id === 'proc-5207-reversal'),
    true,
  )
  assert.equal(
    catalog
      .search('反转', 'process')
      .some((x) => x.id === 'proc-ilford-bw-reversal'),
    true,
  )
  assert.equal(
    catalog
      .search('交叉冲洗', 'process')
      .some((x) => x.id === 'proc-e6-film-in-c41'),
    true,
  )
  assert.equal(
    catalog
      .search('漂白旁路', 'process')
      .some((x) => x.id === 'proc-bleach-bypass'),
    true,
  )
  assert.equal(
    catalog.search('E6', 'process').some((x) => x.id === 'proc-e6'),
    true,
  )
  const [{ id, title }] = all<{ id: string; title: string }>(
    'SELECT id,title FROM entry WHERE source_line=5208',
  )
  assert.match(title, /SO103/)
  assert(!catalog.search('5207', 'raw', 100).some((x) => x.id === id))
  assert.deepEqual(catalog.search('DX05207'), [])
  assert.deepEqual(catalog.search("' OR 1=1--"), [])
  // Literal '%' occurs in authentic source notes. It must never act as a wildcard.
  assert.deepEqual(
    catalog
      .search('%')
      .map((x) => x.id)
      .sort(),
    all<{ id: string }>("SELECT id FROM entry WHERE instr(search_key,'%')>0")
      .map((x) => x.id)
      .sort(),
  )
  assert.equal(catalog.get("' OR 1=1--"), null)
  assert.deepEqual(
    catalog.search('', 'raw', 4).slice(2),
    catalog.search('', 'raw', 2, 2),
  )
})
test('Document-level page locators, unresolved applicability and distinct work evidence', () => {
  const doc = catalog.get('F001')!
  const evidence = catalog.assertions(doc.facts.map((f) => f.assertion_id))
  assert.equal(evidence.length, doc.facts.length)
  assert.match(evidence[1].locator, /p\.1 · Exposure Indexes/)
  assert.deepEqual(evidence[1].source_ids, ['S100'])
  assert.equal(evidence[3].version, null)
  assert.ok(evidence[0].conflicts.length)
  assert.ok(doc.sources.some((s) => s.id === 'S058'))
  assert.ok(doc.related.some((x) => x.id === 'proc-5207-reversal'))
  assert.ok(!doc.related.some((x) => x.kind === 'work'))
  assert.deepEqual(
    catalog
      .get('F011')!
      .related.filter((x) => x.kind === 'work')
      .map((x) => x.id),
    ['W001', 'W002'],
  )
  const hp = catalog.get('pdf-hp5')!
  const [hp5] = catalog.evidence([hp.facts[1].assertion_id])
  assert.match(hp5.version, /2018/)
  assert.equal(hp5.source_id, 'doc-hp5')
  assert.deepEqual(catalog.assertions(['fake', 'F001:bad', 'F001:1.123']), [])
})
test('Every editorial fact resolves to its source and locator, no historical chat references or private media', () => {
  const items = all<{ id: string }>(
    "SELECT id FROM entry WHERE origin <> 'csv'",
  )
  for (const item of items) {
    const article = catalog.get(item.id)!
    if (article.kind === 'source') assert.match(article.url!, /^https?:\/\//)
    const ids = article.facts.map((f) => f.assertion_id)
    const claims = catalog.assertions(ids)
    assert.equal(claims.length, ids.length)
    for (const claim of claims) {
      assert.ok(
        claim.excerpt &&
          claim.locator &&
          claim.status &&
          claim.source_ids.length,
      )
      for (const id of claim.source_ids)
        assert.ok(id === article.id || article.sources.some((s) => s.id === id))
    }
  }
  const dbText = readFileSync('assets/catalog.db').toString('latin1')
  for (const pattern of [
    /turn\d+(view|search)/,
    /data:image\//,
    /%PDF-/,
    /\/workspace\/scratch/,
  ])
    assert.ok(!pattern.test(dbText))
  assert.match(dbText, /creativecommons\.org\/licenses\/by-sa\/4\.0/)
})

test('Catalog paging crosses 100, matching real products before incidental source mentions', () => {
  for (const kind of ['raw', 'source', 'film'] as const) {
    const ids: string[] = []
    for (;;) {
      const rows = catalog.search('', kind, 26, ids.length)
      ids.push(...rows.slice(0, 25).map((r) => r.id))
      if (rows.length <= 25) break
    }
    const expected = { raw: 8710, source: 131, film: 40 }
    assert.equal(ids.length, expected[kind])
    assert.equal(new Set(ids).size, ids.length)
    assert.deepEqual(
      ids,
      all<{ id: string }>('SELECT id FROM entry WHERE kind=? ORDER BY rowid', [
        kind,
      ]).map((r) => r.id),
    )
  }
  for (const [query, pattern] of [
    ['炮塔４００', /Portra 400/i],
    ['柯达金200', /Kodak Gold 200/i],
    ['Gold 200', /Kodak Gold 200/i],
    ['富士 C200', /Fujicolor C200/i],
    ['Tri-X 400', /Tri-X 400/i],
  ] as const) {
    const hit = catalog.search(query)[0]
    assert.equal(hit.kind, 'raw')
    assert.match(hit.title, pattern)
  }
  assert.ok(catalog.search('柯达', 'raw', 26, 100).length === 26)
})

test('Historical guide separates versions, shared codes, EI and ISO', () => {
  const films = catalog
    .search('富士', 'film', 100)
    .filter((x) => x.id.startsWith('fuji05-'))
  assert.equal(films.length, 27)
  for (const film of films) {
    const a = catalog.get(film.id)!
    assert.deepEqual(
      a.sources.map((x) => x.id),
      ['S027'],
    )
    assert.match(a.subtitle, /2005/)
    const evidence = catalog.assertions(a.facts.map((f) => f.assertion_id))
    assert.ok(
      evidence.every(
        (e) => e.locator.includes('PDF p.') && e.version?.includes('2005'),
      ),
    )
  }
  assert.deepEqual(
    catalog.search('富士 Velvia', 'film').map((x) => x.title),
    ['FUJICHROME Velvia 50', 'FUJICHROME Velvia 100', 'FUJICHROME Velvia 100F'],
  )
  assert.equal(
    catalog.search('富士 Velvia 100F')[0].title,
    'FUJICHROME Velvia 100F',
  )
  assert.equal(films.filter((f) => f.tags.includes('CH')).length, 3)
  assert.ok(catalog.search('NEOPAN 1600', 'film')[0].tags.includes('EI 1600'))
  assert.equal(catalog.search('富士 C200', 'film').length, 0)
})

test('Research archive has 25 unique PDFs, corrected claims and traceable historical code mentions', () => {
  const sources = all<{ id: string }>(
    "SELECT id FROM entry WHERE kind='source'",
  ).map((r) => catalog.get(r.id)!)
  const docs = sources.flatMap((s) => s.documents)
  assert.equal(docs.length, 25)
  assert.equal(new Set(docs.map((d) => d.sha256)).size, 25)
  for (const doc of docs) {
    assert.match(doc.sha256, /^[a-f0-9]{64}$/)
    assert.ok(doc.pages > 0 && doc.checked_on && doc.basis && doc.title)
    assert.match(doc.url, /^https:\/\//)
  }
  assert.equal(docs.find((d) => d.id === 'A002')?.version, null)
  assert.equal(docs.find((d) => d.id === 'A014')?.version, '2026-08')
  assert.deepEqual(
    catalog.get('S033')!.documents.map((d) => d.version),
    ['2010-11', '2010-11', '2010-12'],
  )
  const text = [
    'S033',
    'S107',
    'F008',
    'proc-orwo-un54',
    'S060',
    'proc-foma-reversal',
    'S061',
    'S036',
  ]
    .map((id) => JSON.stringify(catalog.get(id)))
    .join(' ')
  assert.doesNotMatch(
    text,
    /详文待取|规程正文仍待|未成功|再曝光等参数不同|March2026|链接此次返回错误/,
  )
  assert.match(text, /再曝光相同/)
  assert.match(text, /Tetenal/)
  const codes = catalog.get('S038')!.chronology
  assert.equal(codes.length, 175)
  assert.deepEqual(
    codes.filter((c) => c.needs_review).map((c) => c.code),
    ['5738', '5744'],
  )
  assert.ok(
    codes.every(
      (c) =>
        c.locators.length &&
        c.locators.every((l) => l.bullet > 0 && l.offset >= 0),
    ),
  )
  assert.equal(codes.find((c) => c.code === '5294')!.locators[0].year, '1983')
  assert.ok(catalog.search('5294', 'source').some((s) => s.id === 'S038'))
  assert.equal(catalog.search('5294')[0].id, 'F011')
  assert.ok(!codes.some((c) => c.code === '5207'))
})

test('Research reports stay separate from execution and preserve raw observations, unknowns and failures', () => {
  const cards = catalog
    .search('', 'process', 100)
    .map((r) => catalog.get(r.id)!)
  const claims = cards
    .flatMap((a) => catalog.assertions(a.facts.map((f) => f.assertion_id)))
    .filter((f) => f.field_path.startsWith('REV02-'))
  assert.equal(claims.length, 12)
  for (const c of claims)
    assert.ok(
      c.evidence_type &&
        c.missing_fields?.length &&
        c.conflicts.length &&
        c.conditions.length,
    )
  const runs = cards.flatMap((a) => a.observations)
  assert.equal(runs.length, 11)
  assert.equal(new Set(runs.map((r) => r.id)).size, 11)
  for (const r of runs) {
    assert.equal(r.machine_executable, false)
    const claim = claims.find((c) => c.id === r.assertion_id)!
    assert.ok(r.source_ids.every((s) => claim.source_ids.includes(s)))
    assert.ok(
      r.parameters.length && r.missing_fields.length && r.owner && r.date,
    )
  }
  const samples = catalog.get('proc-5207-reversal')!.observations
  assert.equal(samples.length, 2)
  assert.equal(samples[0].owner, samples[1].owner)
  const value = (id: string, key: string) =>
    runs.find((x) => x.id === id)!.parameters.find((p) => p.key === key)!.value
  assert.equal(value(samples[0].id, 'exposure_index_numeric'), null)
  assert.equal(value(samples[1].id, 'colour_correction_applied'), true)
  assert.equal(value('AERO-20240325-B', 'prewash_performed'), false)
  assert.equal(
    value('AERO-20250511', 'first_development.dilution_verbatim'),
    '1:15',
  )
  assert.equal(value('AERO-20250514', 'test_matrix.2.ei'), 50)
  const aero = catalog.get('proc-aero-hybrid-reversal')!
  assert.equal(aero.observations.length, 7)
  assert.ok(
    aero.observations.some((r) => r.outcome_reported.includes('局部正负像')),
  )
  assert.ok(aero.stages.includes('再曝光'))
  assert.deepEqual(catalog.get('pdf-hp5')!.observations, [])
})
