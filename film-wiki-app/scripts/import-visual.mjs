// Optional, private input to the existing in-memory build. No network or app asset writes.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parse } from 'csv-parse/sync'

const pins = {
  'dx-tree.json':
    'e0e90cf5a9f759cff4656c7690b83e5c1a07b7ce55c8b78617c745790f5cb98e',
  'fpa-tree.json':
    '8a7f6362ed7b2ccea13ccc5ebee05b7d5d450f4cd6307c021f85f4ed6e2b6706',
  'fpa-commit.csv':
    '3f8ce796e55bf3a338452c0df02b1b6a2f917f259d8437fe5b18ebe2c3f55357',
  'dx-decode.tsv':
    '8ddcc207fcfb23ee4039b8c66c8be20344415adda128c71cead6680a328a45e3',
  'fpa-20261216-decode.tsv':
    '7e0374d80b4d0bf5b7e2a6e7c718e88d67e1cfaa40457f7700f9d9b15918e166',
  'fpa-preview-20261216-decode.tsv':
    '36cd33fc36db8ee08e8dccffd9006af2adab36646e6f380f654c929e9b8a2040',
  'logos-20261216-sha256.txt':
    '4a196640911a47f3d86553b6e7dbd9e704b508aee96c80302b6292410daaeb7a',
}
const dxCommit = '9aa38907a07552285f6c1187d5409f602504c7cc'
export const fpaCommit = 'a1bc0a518350e336d94fc4cc9b8cf5f18884a3a7'
const fpaSite = 'https://fp-archive.com/film_packaging/'

export function packagingRows(csv, hash) {
  assert.equal(hash(csv), pins['fpa-commit.csv'])
  const scans = parse(csv, { columns: true })
  assert.equal(scans.length, 1506)
  return scans
}

export function visualEditorial(name, count, hashes, hash) {
  const data = readFileSync(
    resolve(import.meta.dirname, '../../docs/visual-audit', name),
  )
  hashes[name] = hash(data)
  const rows = parse(data, { columns: true, delimiter: '\t' })
  assert.equal(rows.length, count, name)
  return rows
}

export function addVisualArchive(db, root, hash) {
  db.exec(readFileSync(new URL('./visual.sql', import.meta.url), 'utf8'))
  const provenance = {
    dxCommit,
    fpaCommit,
    pins,
    editorial: {},
    scope: 'research_only',
    snapshot: '2026-12-16',
    attribution:
      'Dxdatabase © 2018 · CC BY-SA 4.0（目录）。包装扫描来自 Film Packaging Archive，作者见 scan.author。品牌标识见 brand.source。图像单独管理，仅作本地研究。',
  }
  function pinned(name) {
    const data = readFileSync(resolve(root, name))
    assert.equal(hash(data), pins[name], name)
    return data
  }
  function editorial(name, count) {
    return visualEditorial(name, count, provenance.editorial, hash)
  }
  function upstream(name) {
    const tree = JSON.parse(pinned(name)).tree
    const blobs = new Map(tree.map((file) => [file.path, file.sha]))
    return (path, data) => {
      const sha = createHash('sha1')
        .update('blob ' + data.length + '\0')
        .update(data)
        .digest('hex')
      assert.equal(sha, blobs.get(path), path)
    }
  }
  const dxBlob = upstream('dx-tree.json')
  const fpaBlob = upstream('fpa-tree.json')
  const csv = pinned('fpa-commit.csv')
  fpaBlob('film_packaging/database.csv', csv)
  const scans = packagingRows(csv, hash)
  const md5s = new Map(scans.map((s) => [s.filename, s.md5]))
  const asset = db.prepare(
    'INSERT INTO visual_asset(path,sha256,bytes,width,height,source_url) VALUES(?,?,?,?,?,?)',
  )
  const originals = new Set()
  function pictures(report, dir, count) {
    const rows = parse(pinned(report), { delimiter: '\t', quote: false })
    assert.equal(rows.length, count, report)
    for (const [name, type, width, height] of rows) {
      assert.equal(type, 'JPEG', name)
      assert(!name.includes('/'))
      const path = dir + name
      const data = readFileSync(resolve(root, path))
      let url
      if (dir === 'Images/') {
        dxBlob(path, data)
        url =
          'https://github.com/dxdatabase/Open-source-film-database/blob/' +
          dxCommit +
          '/Images/' +
          encodeURIComponent(name)
      } else {
        const source = (dir === 'fpa/' ? 'archive/' : 'lowres/') + name
        fpaBlob('film_packaging/' + source, data)
        if (dir === 'fpa/') {
          assert.equal(
            createHash('md5').update(data).digest('hex'),
            md5s.get(name),
            path,
          )
          originals.add(name)
        }
        url = fpaSite + source
      }
      asset.run(
        path,
        hash(data),
        data.length,
        Number(width),
        Number(height),
        url,
      )
    }
  }
  pictures('dx-decode.tsv', 'Images/', 2799)
  pictures('fpa-preview-20261216-decode.tsv', 'fpa/preview/', 1149)
  pictures('fpa-20261216-decode.tsv', 'fpa/', 65)

  const marks = new Map()
  for (const line of pinned('logos-20261216-sha256.txt')
    .toString()
    .trimEnd()
    .split('\n')) {
    const [, sha, path] = line.match(/^([a-f0-9]{64})  (logos\/.+)$/)
    const data = readFileSync(resolve(root, path))
    assert.equal(hash(data), sha, path)
    marks.set(path, { sha, bytes: data.length })
  }
  const brand = db.prepare('INSERT INTO brand VALUES(?,?,?,?,?,?,?)')
  const brands = new Set()
  for (const row of editorial('brand-marks.tsv', 20)) {
    const id = row.品牌.toLowerCase()
    const path = row.本地文件 ? 'logos/' + row.本地文件 : null
    if (path) {
      assert(marks.has(path) && row.出处.startsWith('https://'), row.品牌)
      const { sha, bytes } = marks.get(path)
      asset.run(path, sha, bytes, null, null, row.出处)
    }
    brand.run(
      id,
      row.品牌,
      row.检索别名,
      row.标识类型,
      path,
      row.出处,
      row.图样说明,
    )
    brands.add(id)
  }

  const specimens = new Map()
  const specimen = db.prepare(
    'INSERT INTO specimen VALUES(?,?,?,?,?,?,?,?,?,?,?)',
  )
  const scan = db.prepare('INSERT INTO scan VALUES(?,?,?,?,?,?,?,?,?,?)')
  for (const s of scans) {
    const brandId = s.brand.toLowerCase()
    if (!brands.has(brandId)) continue
    assert.match(s.uuid, /^[0-9a-f]{32}$/)
    const fields = [
      brandId,
      s.product,
      s.film_format,
      s.film_speed_iso,
      s.process,
      s.expiry_date,
      s.item_subtype,
      s.quantity,
      s.unit,
    ]
    const part = Number(s.sub_index)
    const original = originals.has(s.filename) ? 'fpa/' + s.filename : null
    if (part === 0) {
      specimens.set(s.index, { id: s.uuid, fields, parts: 0, full: !!original })
      specimen.run(s.uuid, Number(s.index), ...fields)
    }
    const item = specimens.get(s.index)
    assert.deepEqual(item.fields, fields, s.filename)
    assert.equal(item.parts++, part, s.filename)
    assert.equal(
      item.full,
      !!original,
      'Incomplete set of originals for ' + s.index,
    )
    scan.run(
      s.uuid,
      item.id,
      part,
      s.item_type,
      'fpa/preview/' + s.filename,
      original,
      s.md5,
      s.author,
      s.notes,
      s.date_added,
    )
  }

  const inspect = db.prepare('INSERT INTO inspection VALUES(?,?,?,?,?,?,?,?)')
  const link = db.prepare('INSERT INTO catalog_link VALUES(?,?,?)')
  const hold = db.prepare('INSERT INTO photo_hold VALUES(?,?)')
  const raw = db.prepare(
    "SELECT id, json_extract(detail,'$.Pic') pic FROM entry WHERE kind='raw' AND source_line=?",
  )
  const outside = db.prepare(
    "SELECT p.brand_id,a.width,a.height FROM scan s JOIN specimen p ON p.id=s.uuid JOIN visual_asset a ON a.path=s.preview WHERE s.uuid=? AND s.kind='film_box_outside' AND s.original=?",
  )
  for (const row of editorial('brand-samples.tsv', 35)) {
    const uuid = row.FPA_UUID
    const page = outside.get(uuid, 'fpa/' + row.外侧文件)
    assert.equal(page?.brand_id, row.品牌.toLowerCase(), row.扫描样本)
    assert.equal(page.width, Number(row.预览宽))
    assert.equal(page.height, Number(row.预览高))
    const box = [row.左, row.上, row.右, row.下].map(Number)
    const [x, y, right, bottom] = box
    assert(
      box.every(Number.isInteger) &&
        0 <= x &&
        x < right &&
        right <= page.width &&
        0 <= y &&
        y < bottom &&
        bottom <= page.height,
      uuid,
    )
    inspect.run(
      uuid,
      row.建议检索词,
      row.扫描样本,
      row.规格,
      row.盒上标识,
      JSON.stringify(box),
      row.核查结论,
      row.核查日期,
    )
    const lines = row['对照目录行（非绑定）'].split(' / ')
    for (const [n, line] of lines.entries()) {
      const entry = raw.get(Number(line))
      if (!n) assert.equal(entry.pic, row.对照小图, line)
      link.run(uuid, entry.id, row.对照性质)
    }
  }
  for (const row of editorial('photo-holds.tsv', 11)) {
    const entry = raw.get(Number(row.目录行))
    assert.equal(entry.pic, row.原始Pic, row.目录行)
    hold.run(entry.id, row.复核提示)
  }

  db.prepare("INSERT INTO provenance VALUES('visual',?)").run(
    JSON.stringify(provenance),
  )
  const summary = db
    .prepare(
      `
    SELECT count(*) items, sum(pages) scans, sum(originals) originals,
      sum(outsides>0 AND insides>0) paired,
      count(DISTINCT CASE WHEN reviewed_scan IS NOT NULL THEN brand_id END) reviewed_brands
    FROM packaging`,
    )
    .get()
  assert.deepEqual(
    { ...summary },
    {
      items: 616,
      scans: 1149,
      originals: 65,
      paired: 196,
      reviewed_brands: 20,
    },
  )
  const photos = db
    .prepare(
      `
    SELECT count(brand_hint) candidates, count(matched_path) exact,
      count(thumbnail) visible, count(hold) held FROM catalog_image`,
    )
    .get()
  assert.deepEqual(
    { ...photos },
    { candidates: 4559, exact: 3233, visible: 3230, held: 11 },
  )
  console.log({ ...summary, ...photos })
}

// A read-only projection for file:// browsers. Nothing fetches a database at runtime.
export function renderArchive(db) {
  const all = (query) => db.prepare(query).all()
  const projection = {
    brands: all('SELECT * FROM brand ORDER BY rowid'),
    packs: all(`
      SELECT p.* FROM packaging p LEFT JOIN inspection i ON p.id=i.scan_uuid
      ORDER BY i.rowid IS NULL, i.rowid, p.brand_id, p.product, p.source_index`),
    scans: all(`
      SELECT s.uuid,s.specimen_id,s.kind,s.preview,s.original,s.author,s.notes,
             a.width,a.height,i.box
      FROM scan s JOIN visual_asset a ON a.path=s.preview
      LEFT JOIN inspection i ON i.scan_uuid=s.uuid ORDER BY s.specimen_id,s.part`),
    catalog: all(`
      SELECT c.id,c.source_line,c.brand_hint,c.thumbnail,c.hold,c.duplicate_of,e.detail
      FROM catalog_image c JOIN entry e ON c.id=e.id ORDER BY c.source_line`).map(
      ({ detail, ...row }) => ({ ...row, raw: JSON.parse(detail) }),
    ),
    links: all('SELECT * FROM catalog_link ORDER BY rowid'),
  }
  const html = readFileSync(new URL('./visual.html', import.meta.url), 'utf8')
  assert.equal(html.split('__ARCHIVE_DATA__').length, 2)
  return html.replace('__ARCHIVE_DATA__', () =>
    JSON.stringify(projection).replaceAll('<', '\\u003c'),
  )
}
