// Build the replaceable reading database in memory. Never open an installed user database.
import { DatabaseSync } from 'node:sqlite'
import { createHash } from 'node:crypto'
import { readFileSync, renameSync, writeFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { strict as assert } from 'node:assert'
import { parse } from 'csv-parse/sync'
import { key } from '../src/catalog/search.ts'
import { prepareArticles } from './import-articles.mjs'
import { loadResearch } from './import-research.mjs'

const args = process.argv.slice(2)
const visual = args.length === 1 && args[0] === '--visual'
const candidate = args.length === 1 && args[0] === '--reading'
assert(
  !args.length || visual || candidate,
  'Usage: npm run import [-- --visual | --reading]',
)

const root = resolve(
  import.meta.dirname,
  '../../reference/developer_handoff_v1.0',
)
const bytes = (path) => {
  const file = resolve(root, path)
  assert(file.startsWith(root + sep))
  return readFileSync(file)
}
const json = (path) => JSON.parse(bytes(path))
const hash = (data) => createHash('sha256').update(data).digest('hex')
function verify(entries, expected) {
  assert.equal(new Set(entries.map((f) => f.path)).size, expected)
  for (const file of entries) {
    const data = bytes(file.path)
    assert.equal(data.byteLength, file.size_bytes, file.path)
    assert.equal(hash(data), file.sha256, file.path)
  }
}
const manifest = json('HANDOFF_MANIFEST.json')
verify(manifest.files, 32)
const index = json(manifest.reference_index)
verify(index.files, 26)
const input = index.canonical_sources
const csv = bytes(input.upstream_identity)
const snapshot = json('data/upstream/source_snapshot_metadata.json')
const aliases = json('data/seed/source_id_aliases.json')
const stats = json('validation/data_validation_v0.1.json')
assert.equal(hash(csv), stats.raw_snapshot_sha256)
const payload = json(input.editorial_seed)
const docs = json(
  'evidence/manufacturer-originals/Sources_Manifest.json',
).documents
verify(docs, 4)
assert.deepEqual(
  [
    payload.films.length,
    payload.processes.length,
    payload.sources.length,
    payload.works.length,
  ],
  [12, 33, 109, 6],
)
assert(payload.processes.every((p) => p.machine_executable === false))
const research = loadResearch(
  resolve(root, '../research-2026-12-15'),
  docs,
  json('data/census-v0.3/Census_Sources_v0.3.json'),
  hash,
)
const archive = resolve(root, '../visual-2026-12-15')
const reading = candidate
  ? (await import('./import-reading.mjs')).readingNotes(archive, hash)
  : null
const articles = prepareArticles(payload, docs, research, reading?.extend)
const licence = bytes('data/upstream/LICENSE_AND_ATTRIBUTION.md').toString()
const metadata = {
  snapshot,
  aliases,
  licence,
  actual_counts: index.actual_content_counts,
  modification:
    '保留原始目录和研究摘要，增加中文检索、关联、原件定位、版次勘误、反转研究记录、历史片号线索和富士 2005 年资料摘要。派生资料库沿用 CC BY-SA 4.0。',
  csv_sha256: hash(csv),
  editorial_sha256: hash(bytes(input.editorial_seed)),
  pdf_records: research.documents.map(
    ({ sha256, url, checked_on, version }) => ({
      sha256,
      url,
      download_date: checked_on,
      document_version: version,
    }),
  ),
  research: research.provenance,
}
if (reading) {
  metadata.reading = reading.provenance
  metadata.modification +=
    ' 增补厂商版次、中文故事、品牌与包装文字展签和有范围的对照关系。'
}
const db = new DatabaseSync(':memory:')
db.exec(`
  PRAGMA user_version=2;
  PRAGMA foreign_keys=ON;
  CREATE TABLE provenance (name TEXT PRIMARY KEY,value TEXT NOT NULL);
  CREATE TABLE entry (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('film','work','process','source','raw')),
    origin TEXT NOT NULL CHECK (origin IN ('csv','editorial','supplement')),
    priority INTEGER NOT NULL,
    title TEXT NOT NULL,subtitle TEXT NOT NULL,summary TEXT NOT NULL,tags TEXT NOT NULL,
    title_key TEXT NOT NULL,search_key TEXT NOT NULL,detail TEXT NOT NULL,
    source_line INTEGER UNIQUE,duplicate_of TEXT REFERENCES entry(id),
    machine_executable INTEGER NOT NULL DEFAULT 0 CHECK (machine_executable=0),
    CHECK ((kind='raw')=(source_line IS NOT NULL))
  );
  BEGIN;
`)
const meta = db.prepare('INSERT INTO provenance VALUES(?,?)')
for (const [k, v] of Object.entries(metadata)) meta.run(k, JSON.stringify(v))
const insert = db.prepare(`INSERT INTO entry(
  id,kind,origin,priority,title,subtitle,summary,tags,title_key,search_key,detail,source_line,duplicate_of
) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`)
const priorities = { film: 0, process: 1, work: 2, source: 3, raw: 4 }
function save(
  { id, kind, origin, title, subtitle, summary, tags, detail },
  fields,
  sourceLine = null,
  duplicate = null,
) {
  const contents = JSON.stringify(detail)
  assert(
    !/turn\d+(?:search|view|fetch)|data:image|\/workspace\/scratch|\/Users\/|drive\.google\.com|%PDF-/.test(
      contents,
    ),
    id,
  )
  const search = [title, ...fields].filter(Boolean).map(key).join('|')
  insert.run(
    id,
    kind,
    origin,
    priorities[kind],
    title,
    subtitle,
    summary,
    JSON.stringify(tags),
    key(title),
    search,
    contents,
    sourceLine,
    duplicate,
  )
}
for (const item of articles) {
  const { subtitle, summary, tags, detail, keywords } = item
  save(item, [
    subtitle,
    summary,
    ...tags,
    ...keywords,
    ...detail.facts.map((f) => f.value),
    ...(detail.observations ?? []).flatMap((o) => [
      o.owner,
      o.date,
      o.film,
      o.process_label,
      o.outcome_reported,
    ]),
    ...(detail.documents ?? []).map((d) => d.title),
    ...(detail.chronology ?? []).map((c) => c.code),
  ])
}

// The first physical line is the header. info.lines is the physical line number
// even if quoted fields contain newlines. No trim, implicit casts or row merges.
const headers = [
  'DX extract',
  'DX full',
  'Name',
  'Original Film or informations',
  'Manufacturer',
  'reliability',
  'Country',
  'Beginning year',
  'End year',
  'Distributor',
  'Ava',
  'Pic',
]
const rows = parse(csv, {
  delimiter: ';',
  columns: (fields) => {
    assert.deepEqual(fields, headers)
    return fields
  },
  skip_empty_lines: true,
  info: true,
})
assert.equal(rows.length, 8710)
const seen = new Map()
let duplicates = 0
for (const { record, info } of rows) {
  const values = Object.values(record)
  const fingerprint = hash(JSON.stringify(values))
  const first = seen.get(fingerprint)
  // An unchanged observation keeps its ID after row reordering. Duplicate
  // occurrences have distinct IDs and retain a pointer to their first row.
  const id = 'row-' + fingerprint + (first ? '-' + ++first.count : '')
  if (first) duplicates++
  else seen.set(fingerprint, { id, count: 1, line: info.lines })
  const subtitle =
    '原始目录 · 第 ' +
    info.lines +
    ' 行' +
    (first ? ' · 与第 ' + first.line + ' 行相同' : '')
  save(
    {
      id,
      kind: 'raw',
      origin: 'csv',
      title: record.Name,
      subtitle,
      summary:
        record['Original Film or informations'] ||
        record.Manufacturer ||
        'Dxdatabase · 身份待核',
      tags: ['未经逐项核验'],
      detail: record,
    },
    [
      values[0],
      values[1],
      values[3],
      values[4],
      values[6],
      values[7],
      values[8],
      values[9],
      reading?.rawAliases[info.lines],
    ],
    info.lines,
    first?.id,
  )
}
assert.equal(duplicates, 7)
reading?.connect(db)
let page
if (visual) {
  const { addVisualArchive, renderArchive } =
    await import('./import-visual.mjs')
  addVisualArchive(db, archive, hash)
  page = renderArchive(db)
}
db.exec('CREATE INDEX entry_kind ON entry(kind); COMMIT;')
assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0)
const output = visual
  ? resolve(archive, 'research.sqlite')
  : resolve(
      import.meta.dirname,
      candidate ? '../assets/catalog-v3.db' : '../assets/catalog.db',
    )
const tmp = output + '.' + process.pid + '.tmp'
const html = resolve(archive, 'research.html')
if (visual) writeFileSync(tmp + '.html', page, { flag: 'wx' })
db.prepare('VACUUM INTO ?').run(tmp)
db.close()
renameSync(tmp, output)
if (visual) renameSync(tmp + '.html', html)
console.log({
  output,
  manifest: manifest.files.length,
  references: index.files.length,
  pdfs:
    research.documents.length +
    Object.keys(reading?.provenance.documents ?? {}).length,
  csv: rows.length,
  duplicates,
  entries: Object.fromEntries(
    ['film', 'process', 'work', 'source'].map((kind) => [
      kind,
      articles.filter((a) => a.kind === kind).length,
    ]),
  ),
  supplements: articles.filter((a) => a.origin === 'supplement').length,
  executable: 0,
  sha256: hash(readFileSync(output)),
})
