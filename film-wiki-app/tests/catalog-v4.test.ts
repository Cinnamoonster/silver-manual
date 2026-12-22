import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { after, test } from 'node:test'
import { Catalog, type Section } from '../src/catalog'
import { papers, boxPalette } from '../src/ui/motion'
import { stories } from '../../docs/film-stories-curated-v2.json'

const db = new DatabaseSync('assets/catalog-v4.db', { readOnly: true })
after(() => db.close())
const reader = new Catalog({
  getAllSync<T>(sql: string, params: (string | number)[]) {
    return db.prepare(sql).all(...params) as T[]
  },
})
function get(id: string) {
  const item = reader.get(id)
  assert.ok(item, id)
  return item
}
const films = reader.search('', 'film', 100)
const section = (name: Section) => reader.search('', 'source', 100, 0, name)
const forbidden =
  /只读|断言|核对状态|关联边界|不含扫描图|研究库|交接包|导入器|原码|machine_executable|wiki_payload|film_database\.csv|research\.sqlite|\bFPA\b|dekuNukem|\b[a-f\d]{8,40}\b|\d{5}_\d{3}|不得生成配方|盒面/i
const expected = `portra-160:kodak
portra-800:kodak
ektar-100:kodak
ultramax-400:kodak
colorplus-200:kodak
proimage-100:kodak
tmax-100:kodak
tmax-400:kodak
double-x-5222:kodak
ektachrome-e100:kodak
vision3-50d-5203:kodak
vision3-500t-5219:kodak
fp4-plus:ilford
delta-100:ilford
delta-400:ilford
delta-3200:ilford
sfx-200:ilford
harman-phoenix-200:harman
acros-100-ii:fujifilm
fujifilm-200:fujifilm
fujifilm-400:fujifilm
fomapan-100:foma
fomapan-400:foma
cinestill-800t:cinestill
cinestill-400d:cinestill
ektachrome-e100vs:kodak
kodachrome-64:kodak
kodak-bw400cn:kodak
kodak-technical-pan:kodak
fuji-natura-1600:fujifilm
fuji-pro-160ns:fujifilm
fuji-superia-venus-800:fujifilm
agfa-vista-plus-200:agfa
agfa-apx-100:agfa
polaroid-type-55:polaroid
shanghai-gp3-135:shanghai
shanghai-gp3-120:shanghai
lucky-shd-100:lucky
lucky-shd-400:lucky
era-100:era`.split('\n')

test('v4 preserves both generations of entries and all raw details', () => {
  assert.equal(db.prepare('PRAGMA user_version').get()?.user_version, 4)
  assert.equal(db.prepare('SELECT id FROM entry WHERE machine_executable IS NOT 0').get(), undefined)
  for (const [name, path] of [
    ['v2', 'catalog.db'],
    ['v3', 'catalog-v3.db'],
  ]) {
    db.prepare('ATTACH DATABASE ? AS ' + name).run('file:assets/' + path + '?mode=ro')
    assert.equal(
      db
        .prepare(
          `SELECT a.id FROM ${name}.entry a LEFT JOIN main.entry b ON a.id=b.id
 WHERE a.kind IS NOT b.kind OR (a.kind='raw' AND a.detail IS NOT b.detail)`,
        )
        .get(),
      undefined,
    )
  }
  for (const [kind, n] of Object.entries({ film: 100, work: 13, raw: 8710 })) {
    assert.equal(db.prepare('SELECT count(*) n FROM main.entry WHERE kind=?').get(kind)?.n, n)
  }
  assert.equal(section('brand').length, 23)
  assert.equal(section('packaging').length, 72)
  assert.equal(films.length, 100)
  assert.equal(expected.length, 40)
})

test('film search, box palettes, brand and process navigation work through Catalog', () => {
  for (const line of expected) {
    const [slug, brand] = line.split(':')
    const item = get('film-' + slug)
    assert.equal(item.kind, 'film')
    assert.ok(
      item.links?.some((l) => l.id === brand),
      item.id,
    )
    assert.doesNotMatch(
      [item.title, item.subtitle, item.summary, ...item.facts.map((f) => f.value)].join(' '),
      forbidden,
    )
  }
  for (const film of films) {
    const item = get(film.id)
    assert.ok(
      reader.search(film.title.split('：')[0], 'film', 100).some((x) => x.id === film.id),
      film.id,
    )
    const links = item.links ?? []
    assert.ok(
      links.some((l) => get(l.id).kind === 'process'),
      film.id,
    )
    const brands = links.filter((l) => get(l.id).section === 'brand')
    assert.equal(brands.length, 1, film.id)
    assert.equal(brands[0].relation, 'context')
    assert.equal(brands[0].label, '所属品牌')
    assert.equal(brands[0].scope, '所属制造商/品牌档案')
    const palette = papers[film.id]
    assert.ok(palette, film.id)
    for (const color of palette.slice(0, 3)) assert.match(color, /^#[\da-f]{6}$/i)
    assert.ok(palette[3].trim())
    assert.equal(boxPalette(item).code, palette[3])
  }
})

test('film status, dated withdrawals and developer bath limits', () => {
  const years: Record<string, number> = {
    'ektachrome-e100vs': 2012,
    'kodachrome-64': 2009,
    'kodak-bw400cn': 2014,
    'kodak-technical-pan': 2004,
    'fuji-natura-1600': 2018,
    'fuji-pro-160ns': 2021,
    'fuji-superia-venus-800': 2019,
    'agfa-vista-plus-200': 2018,
    'agfa-apx-100': 2005,
    'polaroid-type-55': 2008,
  }
  let coverage = 0
  for (const film of films) {
    const { status: s, dev_times: times } = JSON.parse(
      String(db.prepare('SELECT detail FROM main.entry WHERE id=?').get(film.id)?.detail),
    )
    assert.ok(['active', 'discontinued', 'revived', 'unknown'].includes(s.state))
    assert.ok(s.note.trim())
    assert.doesNotMatch(s.note, forbidden)
    const year = years[film.id.slice(5)]
    if (year) {
      assert.equal(s.state, 'discontinued')
      assert.equal(s.discontinued_year, year)
    }
    if (s.state === 'active') {
      assert.equal(s.discontinued_year, null)
      assert.equal(s.latest_known_expiry, null)
    }
    if (s.state === 'discontinued' && !s.latest_known_expiry) assert.match(s.note, /待补充/)
    if (film.id === 'film-polaroid-type-55') assert.equal(s.latest_known_expiry, '2010')
    assert.ok(Array.isArray(times))
    if (
      /黑白/.test(film.subtitle) ||
      ['F006', 'film-konica-ir750', 'F001', 'F011', 'film-portra-400'].includes(film.id)
    )
      assert.ok(times.length, film.id)
    if (times.length) coverage++
    for (const t of times) {
      assert.ok(['bw', 'e6', 'c41', 'ecn2'].includes(t.process))
      assert.ok(t.developer.trim() && t.dilution.trim() && t.source_note.trim())
      assert.doesNotMatch(t.source_note, /digitaltruth/i, film.id)
      assert.ok(Number.isInteger(t.seconds) && t.seconds > 0)
      assert.ok(Number.isFinite(t.temp_c) && t.temp_c >= 10 && t.temp_c <= 50)
    }
  }
  assert.equal(
    db
      .prepare(
        "SELECT count(*) n FROM main.entry WHERE id NOT IN ('S006','S007') AND (detail LIKE '%digitaltruth%' OR title LIKE '%Digitaltruth%')",
      )
      .get()?.n,
    0,
  )
  assert.ok(coverage >= 45)
})

test('all article and directory links resolve in both directions to non-raw evidence', () => {
  for (const { id } of db
    .prepare("SELECT id FROM main.entry WHERE kind!='raw' OR links IS NOT NULL")
    .all()) {
    const item = get(String(id))
    for (const source of item.sources) {
      if (item.kind !== 'raw')
        assert.ok(
          get(source.id).related.some((x) => x.id === id),
          String(id),
        )
    }
    for (const l of item.links ?? []) {
      const back = get(l.id).links?.find((b) => b.id === id)
      assert.ok(back, l.id)
      assert.equal(back.relation, l.relation)
      assert.notEqual(back.direction, l.direction)
      assert.deepEqual(back.evidence_ids, l.evidence_ids)
      assert.ok([...item.sources, ...item.related].some((r) => r.id === l.id))
      assert.ok(l.evidence_ids.length)
      assert.deepEqual(
        reader.assertions(l.evidence_ids).map((a) => a.id),
        l.evidence_ids,
      )
      for (const eid of l.evidence_ids) assert.notEqual(get(eid.split(':')[0]).kind, 'raw')
    }
  }
})

test('24 curated stories, with manuscript parity and navigation for new stories', () => {
  const md = readFileSync('../docs/film-stories-curated-v2.md', 'utf8')
  assert.equal(stories.length, 12)
  assert.equal(section('story').length, 24)
  for (let i = 1; i <= 24; i++) {
    const item = get('story-curated-' + String(i).padStart(2, '0'))
    assert.equal(item.section, 'story')
    assert.equal(item.facts.length, 1)
    const [{ value, assertion_id }] = item.facts
    assert.equal(assertion_id, item.id + ':body')
    assert.ok(item.sources.length && value.startsWith(item.summary))
    assert.equal(value.split('\n\n').length, 3, item.id)
    assert.ok(value.length >= 420 && value.length <= 550, item.id)
    assert.doesNotMatch([item.title, item.subtitle, item.summary, value].join(' '), forbidden)
    if (i <= 12) continue
    const story = stories[i - 13]
    assert.equal(story.id, item.id)
    assert.equal(value, story.body)
    assert.ok(md.includes(value))
    const related = item.links?.map((l) => get(l.id)) ?? []
    assert.ok(related.some((x) => x.section === 'brand'))
    assert.ok(related.some((x) => x.kind === 'film'))
  }
})
