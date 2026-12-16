import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import {
  Catalog,
  CATALOG_DATABASE,
  CATALOG_V3_DATABASE,
  type Section,
} from '../src/catalog'

const path = 'assets/catalog-v3.db'
const db = new DatabaseSync(path, { readOnly: true })
const v2 = new DatabaseSync('assets/catalog.db', { readOnly: true })
after(() => {
  db.close()
  v2.close()
})
function reader(sqlite: DatabaseSync) {
  return new Catalog({
    getAllSync<T>(sql: string, params: (string | number)[]) {
      return sqlite.prepare(sql).all(...params) as T[]
    },
  })
}
const catalog = reader(db)
const previous = reader(v2)
const get = (id: string) => {
  const result = catalog.get(id)
  assert.ok(result, id)
  return result
}
const row = (line: number) =>
  String(db.prepare('SELECT id FROM entry WHERE source_line=?').get(line)?.id)
const link = (id: string, to: string) => {
  const edge = get(id).links?.find((e) => e.id === to)
  assert.ok(edge, id + ' → ' + to)
  return edge
}
const sections = (query: string, section: Section) =>
  catalog.search(query, 'source', 100, 0, section)
const portra = 'film-portra-400',
  gold = 'film-gold-200',
  fuji = 'film-fujicolor-c200',
  tri = 'film-tri-x-400'
const lucky120 = 'c6cdb442b65a4e83ac71331c8fffe6f8',
  lucky135 = '417dc63303e24ed58b36a4fbe55ab0cc'
const truth = '4986ebbbced349e880b7dd92d9649c6c',
  charm = '698e4d8dc2ef4a5d8ea7c8d0e0d9f727',
  horse = '42a87df7b7af411488e419c49eaafaae'
const mail = '483191da2aa742bba3343cbe9f296477'

test('V3 keeps all v2 IDs, observations and old assertions. Only replaceable text goes in the asset', () => {
  assert.equal(CATALOG_DATABASE, 'silver-catalog-v2.db')
  assert.equal(CATALOG_V3_DATABASE, 'silver-catalog-v3.db')
  assert.equal(db.prepare('PRAGMA user_version').get()?.user_version, 3)
  assert.equal(
    db.prepare('PRAGMA integrity_check').get()?.integrity_check,
    'ok',
  )
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), [])
  assert.throws(() => db.exec("UPDATE entry SET title='x'"), /readonly/)
  assert.deepEqual(
    db
      .prepare(
        "SELECT name FROM sqlite_schema WHERE type='table' ORDER BY name",
      )
      .all()
      .map((r) => r.name),
    ['entry', 'provenance'],
  )
  assert.equal(
    db.prepare('SELECT 1 FROM entry WHERE machine_executable<>0').get(),
    undefined,
  )
  assert.deepEqual(previous.search('', 'source', 26, 0, 'story'), [])
  assert.equal(previous.get('F011')?.links, undefined)
  db.prepare('ATTACH DATABASE ? AS old').run('file:assets/catalog.db?mode=ro')
  assert.equal(db.prepare('SELECT count(*) n FROM old.entry').get()?.n, 8920)
  assert.deepEqual(
    db
      .prepare(
        `SELECT a.id FROM old.entry a LEFT JOIN main.entry b ON a.id=b.id
    WHERE b.id IS NULL OR a.kind<>b.kind OR a.title<>b.title OR a.duplicate_of IS NOT b.duplicate_of
    OR a.source_line IS NOT b.source_line OR (a.kind='raw' AND a.detail<>b.detail)
    OR json_extract(a.detail,'$.facts') IS NOT json_extract(b.detail,'$.facts')
    OR json_extract(a.detail,'$.observations') IS NOT json_extract(b.detail,'$.observations')`,
      )
      .all(),
    [],
  )
  const data = readFileSync(path)
  assert.ok(
    data.length - readFileSync('assets/catalog.db').length < 1024 * 1024,
  )
  assert.doesNotMatch(
    data.toString('latin1'),
    /%PDF-|data:image|;base64,|<html|<!doctype|\/Users\/|research\.sqlite|turn\d+(?:view|search)/i,
  )
})

test('Formal topics rank first with independently paged catalogue clues and exact package sections', () => {
  for (const [q, id, n, story] of [
    ['炮塔４００', portra, 5, '29'],
    ['柯达金200', gold, 5, '30'],
    ['Fujicolor C200', fuji, 3, '31'],
    ['富士 C200', fuji, 3, '31'],
    ['Tri-X 400', tri, 5, '32'],
  ] as const) {
    assert.equal(catalog.search(q)[0].id, id)
    assert.equal(catalog.search(q, 'film').length, 1)
    assert.deepEqual(catalog.search(q, 'raw'), previous.search(q, 'raw'))
    assert.ok(catalog.search(q, 'raw').length)
    const packages = sections(q, 'packaging')
    assert.equal(packages.length, n)
    for (const p of packages)
      assert.ok(['candidate', 'different'].includes(link(id, p.id).relation))
    assert.ok(sections(q, 'story').some((s) => s.id === 'story-' + story))
    assert.ok(get(id).related.some((s) => s.id === 'story-' + story))
  }
  assert.equal(sections('富士 C200 135', 'packaging').length, 3)
  assert.equal(sections('Gold 200 135', 'packaging').length, 3)
  for (const [q, num] of [
    ['柯达', '13'],
    ['乐凯', '14'],
    ['富士', '01'],
    ['代代红', '17'],
    ['灰楔', '27'],
  ]) {
    assert.ok(sections(q, 'story').some((s) => s.id === 'story-' + num))
  }
  for (const [section, n] of [
    ['brand', 22],
    ['packaging', 66],
    ['story', 50],
  ] as const) {
    const ids: string[] = []
    for (let offset = 0; offset < n; offset += 25) {
      const page = catalog.search('', 'source', 26, offset, section)
      assert.ok(page.every((s) => s.section === section && !('facts' in s)))
      ids.push(...page.slice(0, 25).map((s) => s.id))
    }
    assert.equal(new Set(ids).size, n)
    assert.deepEqual(
      ids,
      sections('', section).map((s) => s.id),
    )
  }
})

test('Every editorial fact resolves. Every typed link has a reciprocal path, evidence, label and scope', () => {
  const rows = db
    .prepare("SELECT id FROM main.entry WHERE kind<>'raw' OR links IS NOT NULL")
    .all()
  const cards = new Map(rows.map((r) => [String(r.id), get(String(r.id))]))
  let count = 0,
    edges = 0
  const sources = new Set<string>()
  for (const item of cards.values()) {
    if (item.section === 'packaging') {
      assert.match(item.id, /^[0-9a-f]{32}$/)
      for (const f of item.facts.filter((x) => x.label === '有效期（档案）'))
        assert.match(f.value, /^\d{4}-(0[1-9]|1[0-2])$/)
    }
    if (item.section === 'story') {
      assert.equal(item.facts.length, 1)
      assert.equal(item.facts[0].assertion_id, item.id + ':body')
      assert.ok(
        item.sources.length && item.facts[0].value.startsWith(item.summary),
      )
    }
    if (item.kind !== 'raw') {
      const ids = item.facts.map((f) => f.assertion_id)
      const claims = catalog.assertions(ids)
      assert.deepEqual(
        claims.map((c) => c.id),
        ids,
      )
      count += claims.length
      for (const source of item.sources) {
        sources.add(source.id)
        assert.ok(cards.get(source.id)?.related.some((r) => r.id === item.id))
      }
      for (const c of claims) {
        assert.ok(
          c.excerpt && c.status && c.locator && c.source_ids.length,
          c.id,
        )
        for (const sid of c.source_ids) {
          assert.equal(cards.get(sid)?.kind, 'source')
          assert.ok(sid === item.id || item.sources.some((s) => s.id === sid))
        }
      }
    }
    for (const l of item.links ?? []) {
      edges++
      assert.ok(l.scope && l.label && l.evidence_ids.length)
      assert.notEqual(l.relation, 'same')
      assert.ok([...item.sources, ...item.related].some((s) => s.id === l.id))
      const inverse = cards.get(l.id)?.links?.find((t) => t.id === item.id)
      assert.ok(inverse, l.id)
      assert.notEqual(l.direction, inverse.direction)
      assert.equal(l.relation, inverse.relation)
      assert.deepEqual(l.evidence_ids, inverse.evidence_ids)
      assert.deepEqual(
        catalog.assertions(l.evidence_ids).map((a) => a.id),
        l.evidence_ids,
      )
    }
  }
  assert.equal(count, 1385)
  assert.equal(sources.size, 102)
  assert.equal(edges, 762)
})

test('Works and original sources stay scoped to the relevant scenes. Historic packaging and written captions round-trip', () => {
  for (const [work, sid] of [
    ['W001', 'S047'],
    ['W002', 'S048'],
  ]) {
    assert.ok(link('F011', work).evidence_ids.includes(work + ':note'))
    assert.ok(get(work).sources.some((s) => s.id === sid))
    assert.ok(get(sid).related.some((s) => s.id === work))
    assert.ok(get('story-03').related.some((s) => s.id === work))
  }
  assert.ok(!get('W001').related.some((r) => r.id === 'proc-c41'))
  assert.equal(link('W002', 'proc-e6').relation, 'documented')
  assert.equal(link('pdf-hp5', 'doc-hp5').label, '原厂文献')
  assert.equal(link('story-10', 'pdf-hp5').direction, 'forward')
  assert.ok(get('S005').related.some((s) => s.id === mail))
  assert.equal(link(mail, 'story-02').direction, 'reverse')
  assert.equal(link(mail, 'proc-k14').relation, 'context')
  assert.equal(link('S099', 'era').label, '品牌')
  assert.deepEqual(
    get('story-01').sources.map((s) => s.id),
    ['S099', 'S001'],
  )
  const clues = link('era', row(1770)).evidence_ids
  for (const n of [3, 9, 11]) assert.ok(clues.includes(row(1770) + ':' + n))
  assert.ok(link(portra, row(4997)).evidence_ids.includes(row(4997) + ':7'))
  assert.equal(link(tri, row(5535)).relation, 'series')
  assert.equal(link('story-18', row(4139)).relation, 'context')
})

test('Format, date, EI and edition are separate. A source mismatch never turns into a confirmed product', () => {
  assert.deepEqual(
    new Set(sections('乐凯 C200', 'packaging').map((p) => p.id)),
    new Set([lucky120, lucky135, truth, charm, horse]),
  )
  assert.equal(link(lucky120, lucky135).relation, 'different')
  for (const id of [lucky120, lucky135]) {
    assert.ok(get(id).facts.some((f) => f.label.includes('有效期')))
    assert.equal(link(id, 'proc-c41').relation, 'context')
    assert.ok(!get(id).related.some((s) => s.id === fuji))
  }
  assert.equal(link(lucky120, row(6242)).label, '规格不同')
  assert.equal(link(lucky135, row(6242)).label, '型号对照')
  for (const p of sections('Gold 200', 'packaging')) {
    const refs = catalog.assertions(link(p.id, gold).evidence_ids)
    assert.ok(
      refs.some((r) =>
        r.source_ids.includes(
          p.subtitle.includes('120') ? 'doc-gold-120' : 'doc-e7022',
        ),
      ),
    )
  }
  assert.equal(
    link(fuji, '5f2a25eea5ed4846862cce7ae96c2585').relation,
    'different',
  )
  assert.equal(link(tri, '4064ecb41a56469a8c8aebb32e7dd9af').relation, 'series')
  assert.ok(
    get(tri).facts.some(
      (f) => f.label === '标称感光度' && f.value.includes('ISO 400'),
    ),
  )
  assert.ok(get(tri).facts.some((f) => f.value.includes('EI 1600')))
  for (const id of [
    '5f2a25eea5ed4846862cce7ae96c2585',
    'f7f99b9d46a4491c9cbfda4f030f88c5',
    '96dd905b730e446fbe34b5daef15ac3c',
  ]) {
    assert.ok(
      catalog
        .assertions(get(id).facts.map((f) => f.assertion_id))
        .some((a) => a.conflicts.length),
    )
  }
})

test('Chinese manufacturing stories link to a bounded claim and a source, including unresolved accounts', () => {
  for (let i = 33; i <= 50; i++) {
    const id = 'story-' + i
    const s = get(id)
    assert.ok(s.links?.length, id)
    assert.ok(
      s.sources.every((r) => get(r.id).url?.startsWith('http')),
      id,
    )
  }
  const provenance = JSON.parse(
    String(
      db.prepare("SELECT value FROM provenance WHERE name='reading'").get()
        ?.value,
    ),
  )
  assert.equal(Object.keys(provenance.web_sha256).length, 17)
  for (const [id, digest] of Object.entries(provenance.web_sha256)) {
    assert.ok(get(id).url, id)
    assert.match(String(digest), /^[0-9a-f]{64}$/)
  }
  const [doc] = get('ref-era-lin').documents
  assert.equal(doc.pages, 25)
  assert.equal(doc.sha256, provenance.documents['ref-era-lin'])
  assert.equal(link('story-33', row(1777)).relation, 'context')
  assert.deepEqual(
    catalog.search('公元 PSS', 'raw').map((r) => r.id),
    [row(1777)],
  )
  assert.deepEqual(
    catalog
      .search('公元', 'raw')
      .map((r) => r.id)
      .sort(),
    [1769, 1770, 1771, 1776, 1777].map(row).sort(),
  )
  assert.equal(link('era', 'work-han-2006').relation, 'context')
  assert.ok(!get('work-han-2006').related.some((s) => s.kind === 'film'))
  assert.equal(catalog.search('蚕花姑娘', 'work')[0].id, 'work-can-hua-print')
  assert.ok(!get('work-can-hua-print').related.some((s) => s.kind === 'film'))
  assert.equal(link('work-can-hua-print', 'story-37').relation, 'context')
  for (const [id, pattern] of [
    ['story-35:body', /1958.*1961/],
    ['story-42:body', /1984.*1985/],
    ['story-44:body', /BR100.*GBR100/],
    ['work-games-1990:film_or_process', /GBR100.*BR100/],
  ] as const)
    assert.match(catalog.assertions([id])[0].conflicts.join(' '), pattern)
})

test('GP3 has independent 127, 220, monochrome and colour topics. A SKU does not supply film format', () => {
  const mono = 'film-gp3-bw400',
    color = 'film-gp3-color'
  const gp127 = 'film-gp3-127',
    gp220 = 'film-gp3-220'
  for (const q of ['上海 GP3 400', '上海GP3４００', 'Shanghai GP3 400']) {
    assert.deepEqual(
      new Set(catalog.search(q, 'film').map((s) => s.id)),
      new Set([mono, color]),
    )
  }
  assert.deepEqual(
    catalog
      .search('上海 GP3 400', 'raw')
      .map((s) => s.id)
      .sort(),
    [row(7748), row(7751)].sort(),
  )
  assert.equal(catalog.search('上海 GP3 400 黑白')[0].id, mono)
  assert.equal(catalog.search('上海 GP3 400 彩色')[0].id, color)
  assert.equal(link(mono, color).relation, 'different')
  assert.equal(link(color, 'proc-c41').relation, 'documented')
  assert.ok(!get(mono).related.some((s) => s.id === 'proc-c41'))
  assert.equal(link('story-40', row(7749)).relation, 'context')
  assert.match(
    get(color).facts.find((f) => f.label === '规格')!.value,
    /135.*36 张/,
  )
  assert.match(catalog.assertions(['story-41:body'])[0].locator, /400-136/)
  assert.equal(link(gp127, gp220).relation, 'different')
  assert.equal(
    link(gp127, '0e16f7ae50164c658acd22b8d62e52aa').relation,
    'candidate',
  )
  assert.equal(link(gp220, row(7752)).relation, 'candidate')
  assert.equal(link(gp127, row(7752)).relation, 'different')
  assert.match(get(gp127).facts[2].value, /12 张.*16 张/)
})

test('Daidaihong camera negative, print stock and edge sample have separate identities', () => {
  const negative = 'film-ddh-negative',
    positive = 'film-ddh-positive',
    fox = 'work-fox-1978'
  assert.equal(catalog.search('代代红 正片', 'film')[0].id, positive)
  assert.equal(catalog.search('代代红 负片', 'film')[0].id, negative)
  assert.equal(catalog.search('狐狸打猎人', 'work')[0].id, fox)
  assert.equal(link(negative, positive).relation, 'different')
  assert.equal(link(fox, negative).relation, 'documented')
  assert.ok(!get(fox).related.some((s) => s.id === positive))
  assert.doesNotMatch(get(fox).facts[0].value, /DDH|5241/)
  assert.equal(link(positive, row(6237)).relation, 'context')
  assert.equal(link('story-18', positive).direction, 'forward')
  assert.ok(sections('代代红 5241', 'story').some((s) => s.id === 'story-18'))
  assert.equal(link('daidaihong', 'lucky').relation, 'context')
})

test('Lucky C200 index names, printed titles, exposures and attributed press photos stay distinct', () => {
  const br = 'film-lucky-br100',
    c200 = 'film-lucky-c200',
    c400 = 'film-lucky-c400'
  for (const [q, id] of [
    ['乐凯 BR100', br],
    ['乐凯 C200', c200],
    ['乐凯 C400', c400],
  ]) {
    assert.equal(catalog.search(q)[0].id, id)
    assert.equal(link(id, 'lucky').label, '品牌')
    assert.equal(link(id, 'proc-c41').relation, 'documented')
    assert.ok(!get(id).related.some((s) => s.id === 'kodak'))
  }
  assert.equal(link(br, 'work-games-1990').relation, 'documented')
  const press = catalog.assertions([
    br + ':spec-3',
    br + ':spec-4',
    c200 + ':spec-4',
    c400 + ':spec-4',
  ])
  assert.equal(press.length, 4)
  for (const claim of press) {
    assert.doesNotMatch(claim.version ?? '', /#00|135-/)
    assert.match(claim.version ?? '', /1990|2026/)
  }
  assert.match(catalog.assertions([br + ':spec-1'])[0].version ?? '', /#00690/)
  assert.equal(link(br, row(6227)).relation, 'different')
  assert.equal(link(br, row(6230)).relation, 'context')
  assert.deepEqual(catalog.search('乐凯 GBR100', 'film'), [])
  assert.ok(sections('乐凯 GBR100', 'story').some((s) => s.id === 'story-44'))
  assert.equal(link(c200, lucky120).relation, 'different')
  assert.equal(link(c200, lucky135).relation, 'documented')
  assert.equal(link(c200, horse).relation, 'documented')
  for (const box of [charm, truth]) {
    assert.equal(link(c200, box).relation, 'context')
    assert.ok(link(c200, box).evidence_ids.includes(box + ':print-1'))
  }
  assert.equal(link(charm, row(6224)).relation, 'candidate')
  assert.equal(link('story-47', charm).relation, 'context')
  assert.equal(
    get(charm).facts.find((f) => f.label === '有效期（档案）')?.value,
    '2013-01',
  )
  assert.equal(link(c200, c400).relation, 'different')
  assert.match(get('story-50').facts[0].value, /1\/250 秒.*1\/500 秒/)
})
