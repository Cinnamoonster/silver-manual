import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'

const path = '../reference/visual-2026-12-15/research.sqlite'

test('the mobile catalog contains no private research assets', () => {
  const app = new DatabaseSync('assets/catalog.db', { readOnly: true })
  try {
    assert.equal(
      app
        .prepare(
          "SELECT 1 FROM sqlite_schema WHERE name IN ('scan','visual_asset','brand','packaging','catalog_image')",
        )
        .get(),
      undefined,
    )
    assert.equal(
      app.prepare("SELECT 1 FROM provenance WHERE name='visual'").get(),
      undefined,
    )
  } finally {
    app.close()
  }
})

test(
  'offline archive keeps the catalog, scans, editorial work and display holds separate',
  { skip: !existsSync(path) && 'requires the local visual archive' },
  () => {
    const db = new DatabaseSync(path, { readOnly: true })
    const one = (sql: string) => ({ ...db.prepare(sql).get() })
    try {
      assert.deepEqual(one('PRAGMA integrity_check'), { integrity_check: 'ok' })
      assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), [])
      db.prepare('ATTACH DATABASE ? AS mobile').run(
        'file:assets/catalog.db?mode=ro',
      )
      for (const [a, b] of [
        ['main', 'mobile'],
        ['mobile', 'main'],
      ]) {
        assert.deepEqual(
          db
            .prepare(`SELECT * FROM ${a}.entry EXCEPT SELECT * FROM ${b}.entry`)
            .all(),
          [],
        )
      }
      assert.deepEqual(
        one(`SELECT count(*) paths, count(distinct sha256) hashes,
        sum(scope != 'research_only' OR path LIKE '/%' OR instr(path,'..')>0) unsafe FROM visual_asset`),
        { paths: 4026, hashes: 4025, unsafe: 0 },
      )
      assert.deepEqual(
        one(`SELECT count(*) items,count(distinct brand_id) brands,sum(pages) scans,
        sum(outsides>0) outside,sum(outsides>0 AND insides>0) paired,count(reviewed_scan) reviewed,
        sum(originals) originals,sum(originals>0 AND originals<>pages) incomplete FROM packaging`),
        {
          items: 616,
          brands: 20,
          scans: 1149,
          outside: 607,
          paired: 196,
          reviewed: 35,
          originals: 65,
          incomplete: 0,
        },
      )
      assert.deepEqual(
        one(`SELECT sum(mark_kind='brand') regular, sum(mark_kind='seasonal') seasonal,
        sum(mark_kind='organization') context, sum(mark_path IS NULL) pending FROM brand`),
        { regular: 10, seasonal: 1, context: 2, pending: 7 },
      )
      assert.deepEqual(
        one(`SELECT count(*) n, count(distinct entry_id) entries,
        sum(relation='规格不同') different FROM catalog_link`),
        { n: 48, entries: 40, different: 6 },
      )
      // Short suffix 52aa occurs on both GP3 and Natura. A catalog comparison is not an edition match.
      assert.deepEqual(
        one(
          "SELECT count(distinct brand_id) n FROM packaging WHERE id LIKE '%52aa'",
        ),
        { n: 2 },
      )
      assert.deepEqual(
        one(`SELECT format,count(*) n FROM packaging p JOIN catalog_link l ON l.scan_uuid=p.id
        JOIN entry e ON l.entry_id=e.id WHERE p.brand='Shanghai' AND l.relation='规格不同'
        AND e.source_line IN (7750,7752) GROUP BY format`),
        { format: '127', n: 2 },
      )
      assert.deepEqual(
        one(`SELECT count(distinct format) formats FROM packaging
        WHERE brand='Lucky' AND product='C200' AND reviewed_scan IS NOT NULL`),
        { formats: 2 },
      )
      assert.deepEqual(
        one(`SELECT count(*) n, count(brand_hint) hints, count(matched_path) exact,
        count(thumbnail) shown, count(hold) held, sum(pic<>'' AND matched_path IS NULL) missing
        FROM catalog_image`),
        {
          n: 8710,
          hints: 4559,
          exact: 3233,
          shown: 3230,
          held: 11,
          missing: 8,
        },
      )
      assert.deepEqual(
        one(`SELECT count(*) n FROM catalog_image WHERE source_line IN (640,1454,6833,6838,6839,6841,7574,7576)
        AND matched_path IS NULL AND hold IS NOT NULL`),
        { n: 8 },
      )
      assert.deepEqual(
        one(`SELECT count(*) held FROM catalog_image WHERE source_line IN (1738,7943,8085)
        AND matched_path IS NOT NULL AND hold IS NOT NULL AND thumbnail IS NULL`),
        { held: 3 },
      )
      assert.deepEqual(
        one(
          'SELECT thumbnail,references_count n FROM catalog_image WHERE source_line=1725',
        ),
        { thumbnail: 'Images/EfkeKB25.jpg', n: 2 },
      )
      assert.deepEqual(
        db
          .prepare(
            'SELECT dx FROM catalog_image WHERE source_line IN (4998,4999) ORDER BY source_line',
          )
          .all()
          .map((x) => x.dx),
        ['015290', '015450'],
      )
    } finally {
      db.close()
    }
  },
)
