#!/usr/bin/env node
/**
 * Silver Manual — Catalog Content Pipeline
 *
 * Automates auditing, diffing, switching, and rolling back offline SQLite
 * catalog drops (v2, v3, v4, ...) without touching Codex's data-mining
 * scripts or manually editing App.tsx / QA runners.
 *
 * Commands:
 *   node scripts/catalog-pipeline.mjs status
 *   node scripts/catalog-pipeline.mjs check [--use v3 | --use assets/catalog-v4.db | --latest]
 *   node scripts/catalog-pipeline.mjs sync  [--use v3 | --use assets/catalog-v4.db | --latest] [--rev-hash]
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'

const APP_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ASSETS_DIR = join(APP_ROOT, 'assets')
const MANIFEST_PATH = join(APP_ROOT, 'src', 'catalog', 'manifest.json')
const ACTIVE_TS_PATH = join(APP_ROOT, 'src', 'catalog', 'active.ts')
const BASELINE_DB = join(ASSETS_DIR, 'catalog.db')

const SECTION_TAGS = {
  story: '故事',
  brand: '品牌',
  packaging: '包装',
}

const VALID_RELATIONS = new Set([
  'same',
  'candidate',
  'different',
  'series',
  'context',
  'documented',
])

const FORBIDDEN_PATTERN =
  /%PDF-|data:image|;base64,|<html|<!doctype|\/Users\/|research\.sqlite|turn\d+(?:view|search)/i

// Strict reader-facing copy hygiene: block developer/audit jargon and internal hashes
// from leaking into user-facing titles, subtitles, and summaries.
const READER_COPY_JARGON =
  /只读|断言|核对状态|关联边界|不含扫描图|研究库|交接包|导入器|wiki_payload|film_database\.csv|machine_executable|\bFPA\b|\bdekuNukem\b|\b00\d{3}_\d{3}\b/i
const PROSE_COMMIT_HASH = /(?:·|\s)[0-9a-f]{8,40}(?:\s|$)/i
const AUDIT_SCOPE_CLUTTER = /另核|待核|不推断乳剂|未确认同版|档案分类与实物印字分别保留/

function sha256File(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex')
}

function discoverDatabases() {
  if (!existsSync(ASSETS_DIR)) return []
  return readdirSync(ASSETS_DIR)
    .filter((name) => /^catalog.*\.db$/i.test(name))
    .map((name) => {
      const fullPath = join(ASSETS_DIR, name)
      const stat = statSync(fullPath)
      const db = new DatabaseSync(fullPath, { readOnly: true })
      try {
        const version = Number(db.prepare('PRAGMA user_version').get()?.user_version ?? 0)
        return { name, fullPath, bytes: stat.size, mtimeMs: stat.mtimeMs, version }
      } finally {
        db.close()
      }
    })
    .sort((a, b) => a.version - b.version || a.name.localeCompare(b.name))
}

function inspectDatabase(filePath) {
  const bytes = statSync(filePath).size
  const sha256 = sha256File(filePath)
  const db = new DatabaseSync(filePath, { readOnly: true })
  try {
    const version = Number(db.prepare('PRAGMA user_version').get()?.user_version ?? 0)
    const tables = db
      .prepare("SELECT name FROM sqlite_schema WHERE type='table' ORDER BY name")
      .all()
      .map((r) => String(r.name))
    const columns = db
      .prepare('PRAGMA table_info(entry)')
      .all()
      .map((r) => String(r.name))
    const hasLinksColumn = columns.includes('links')

    const kindRows = db
      .prepare('SELECT kind, count(*) AS n FROM entry GROUP BY kind ORDER BY kind')
      .all()
    const counts = { total: 0, film: 0, process: 0, work: 0, source: 0, raw: 0 }
    for (const row of kindRows) {
      const n = Number(row.n)
      counts.total += n
      if (row.kind in counts) counts[row.kind] = n
    }

    const sections = {}
    for (const [sec, tag] of Object.entries(SECTION_TAGS)) {
      const row = db
        .prepare("SELECT count(*) AS n FROM entry WHERE kind='source' AND instr(tags, ?)=1")
        .get('[' + JSON.stringify(tag))
      sections[sec] = Number(row?.n ?? 0)
    }

    let facts = 0
    let linkEdges = 0
    const relationCounts = {}
    const editorialRows = db
      .prepare(
        hasLinksColumn
          ? "SELECT id, kind, detail, links FROM entry WHERE kind<>'raw' OR links IS NOT NULL"
          : "SELECT id, kind, detail, NULL AS links FROM entry WHERE kind<>'raw'",
      )
      .all()
    for (const row of editorialRows) {
      if (row.kind !== 'raw') {
        const detail = JSON.parse(String(row.detail))
        facts += Array.isArray(detail.facts) ? detail.facts.length : 0
      }
      if (row.links) {
        const links = JSON.parse(String(row.links))
        for (const l of links) {
          linkEdges++
          relationCounts[l.relation] = (relationCounts[l.relation] ?? 0) + 1
        }
      }
    }

    let modification = ''
    const modRow = db.prepare("SELECT value FROM provenance WHERE name='modification'").get()
    if (modRow?.value) {
      try {
        modification = String(JSON.parse(String(modRow.value)))
      } catch {
        modification = String(modRow.value)
      }
    }

    return {
      assetFile: relative(APP_ROOT, filePath).replaceAll('\\', '/'),
      version,
      bytes,
      sha256,
      tables,
      hasLinksColumn,
      counts,
      sections,
      facts,
      links: {
        directedEdges: linkEdges,
        bidirectionalPairs: Math.floor(linkEdges / 2),
        relations: relationCounts,
      },
      modification,
    }
  } finally {
    db.close()
  }
}

function validateFilm(id, { status, dev_times: times }, errors) {
  const nonempty = value => typeof value === 'string' && value.trim().length > 0
  const year = status?.discontinued_year
  const expiry = status?.latest_known_expiry
  if (!['active', 'discontinued', 'revived', 'unknown'].includes(status?.state) ||
      !nonempty(status?.note) ||
      !(year === null || (Number.isInteger(year) && year >= 1800 && year <= new Date().getFullYear())) ||
      !(expiry === null || (typeof expiry === 'string' && /^\d{4}(?:–\d{4})?$/.test(expiry))) ||
      (status?.state === 'active' && (year !== null || expiry !== null))) {
    errors.push(`Invalid film status on ${id}`)
  }
  if (!Array.isArray(times) || times.some(t =>
    !['bw', 'c41', 'e6', 'ecn2'].includes(t?.process) ||
    !Number.isInteger(t.seconds) || t.seconds <= 0 ||
    !Number.isFinite(t.temp_c) || t.temp_c < 10 || t.temp_c > 50 ||
    ![t.developer, t.dilution, t.source_note].every(nonempty))) {
    errors.push(`Invalid dev_times on ${id}`)
  }
}

function validateDatabase(filePath, info) {
  const errors = []
  const warnings = []
  const db = new DatabaseSync(filePath, { readOnly: true })
  try {
    const integrity = db.prepare('PRAGMA integrity_check').get()?.integrity_check
    if (integrity !== 'ok') errors.push(`SQLite integrity_check failed: ${integrity}`)

    const fk = db.prepare('PRAGMA foreign_key_check').all()
    if (fk.length > 0) errors.push(`foreign_key_check returned ${fk.length} violation(s)`)

    for (const reqTable of ['entry', 'provenance']) {
      if (!info.tables.includes(reqTable)) errors.push(`Missing required table: ${reqTable}`)
    }
    if (info.version < 2) errors.push(`Unsupported PRAGMA user_version=${info.version} (expected >= 2)`)

    const execRow = db.prepare('SELECT id FROM entry WHERE machine_executable<>0 LIMIT 1').get()
    if (execRow) errors.push(`Read-only contract violation: entry ${execRow.id} has machine_executable<>0`)

    // Payload hygiene check (no bundled PDFs, base64 images, HTML, local paths)
    const rawBuf = readFileSync(filePath)
    const leak = rawBuf.toString('latin1').match(FORBIDDEN_PATTERN)
    if (leak) errors.push(`Forbidden artifact marker detected in DB: ${leak[0]}`)

    // Baseline continuity check against v2 catalog.db
    if (existsSync(BASELINE_DB) && resolve(filePath) !== resolve(BASELINE_DB)) {
      db.prepare('ATTACH DATABASE ? AS baseline').run(`file:${BASELINE_DB}?mode=ro`)
      const missing = db
        .prepare(
          `SELECT a.id, a.kind FROM baseline.entry a
           LEFT JOIN main.entry b ON a.id=b.id
           WHERE b.id IS NULL OR a.kind<>b.kind
           LIMIT 10`,
        )
        .all()
      if (missing.length > 0) {
        errors.push(
          `Baseline continuity broken (${missing.length}+ entries missing/changed kind): ${missing
            .map((m) => m.id)
            .join(', ')}`,
        )
      }
      const baseBytes = statSync(BASELINE_DB).size
      const deltaMiB = (info.bytes - baseBytes) / (1024 * 1024)
      if (deltaMiB > 4) {
        warnings.push(
          `DB grew by ${deltaMiB.toFixed(2)} MiB over v2 baseline; verify no scans/PDFs slipped in.`,
        )
      }
    }

    // Typed links & section invariants
    const allIds = new Set(
      db
        .prepare('SELECT id FROM entry')
        .all()
        .map((r) => String(r.id)),
    )
    const linkMap = new Map()
    const assertionIdsByEntry = new Map()
    const brands = new Set()
    const films = []
    let timedFilms = 0

    const rows = db
      .prepare(
        info.hasLinksColumn
          ? "SELECT id, kind, title, subtitle, summary, tags, detail, links FROM entry WHERE kind<>'raw' OR links IS NOT NULL"
          : "SELECT id, kind, title, subtitle, summary, tags, detail, NULL AS links FROM entry WHERE kind<>'raw'",
      )
      .all()

    let auditScopeWarnings = 0
    for (const row of rows) {
      const id = String(row.id)
      const tags = JSON.parse(String(row.tags))
      const detail = row.kind === 'raw' ? null : JSON.parse(String(row.detail))
      const isReaderEntry =
        row.kind === 'film' ||
        row.kind === 'work' ||
        (row.kind === 'source' &&
          (tags[0] === SECTION_TAGS.story ||
            tags[0] === SECTION_TAGS.brand ||
            tags[0] === SECTION_TAGS.packaging))

      if (isReaderEntry) {
        const visibleText = `${row.title ?? ''} ${row.subtitle ?? ''} ${row.summary ?? ''}`
        const jargonMatch = visibleText.match(READER_COPY_JARGON)
        if (jargonMatch) {
          errors.push(
            `Reader copy hygiene violation on ${id}: "${jargonMatch[0]}" must not appear in title/subtitle/summary (see docs/CONTENT_STYLE_RULES.md)`,
          )
        }
        const hashMatch = visibleText.match(PROSE_COMMIT_HASH)
        if (hashMatch) {
          errors.push(
            `Internal hash leaked in reader copy on ${id}: "${hashMatch[0].trim()}" (see docs/CONTENT_STYLE_RULES.md)`,
          )
        }
      }

      if (detail) {
        if (info.version >= 4 && row.kind === 'film') {
          films.push(id)
          validateFilm(id, detail, errors)
          if (detail.dev_times?.length) timedFilms++
        }
        if (row.kind === 'source' && tags[0] === SECTION_TAGS.brand) brands.add(id)
        const factIds = new Set()
        for (const f of detail.facts ?? []) {
          if (f.assertion?.id === f.assertion_id) factIds.add(f.assertion_id)
        }
        assertionIdsByEntry.set(id, factIds)

        if (row.kind === 'source' && tags[0] === SECTION_TAGS.story) {
          if (!detail.facts?.some((f) => f.assertion_id === `${id}:body`)) {
            errors.push(`Story ${id} missing required ${id}:body fact`)
          }
          if (!detail.source_ids?.length) {
            errors.push(`Story ${id} has no source_ids`)
          }
        }
        if (row.kind === 'source' && tags[0] === SECTION_TAGS.packaging) {
          if (!/^[0-9a-f]{32}$/.test(id)) {
            errors.push(`Packaging entry ${id} is not a 32-char lowercase hex UUID`)
          }
        }
      }

      if (row.links) {
        const links = JSON.parse(String(row.links))
        linkMap.set(id, links)
        for (const l of links) {
          if (!allIds.has(l.id)) errors.push(`Broken link target: ${id} -> ${l.id}`)
          if (!VALID_RELATIONS.has(l.relation)) {
            errors.push(`Unknown link relation "${l.relation}" on ${id} -> ${l.id}`)
          }
          if (!l.label || !l.scope) errors.push(`Link ${id} -> ${l.id} missing label or scope`)
          if (l.scope && AUDIT_SCOPE_CLUTTER.test(l.scope)) auditScopeWarnings++
          if (!Array.isArray(l.evidence_ids) || l.evidence_ids.length === 0) {
            errors.push(`Link ${id} -> ${l.id} has empty evidence_ids`)
          }
        }
      }
    }

    if (info.version >= 4) {
      if (films.length < 100 || timedFilms < 45) errors.push('Insufficient v4 film or dev_times coverage')
      for (const id of films) {
        if (!linkMap.get(id)?.some(l => brands.has(l.id) && l.relation === 'context' &&
            l.label === '所属品牌' && l.scope === '所属制造商/品牌档案')) {
          errors.push(`Missing brand link on ${id}`)
        }
      }
    }

    // Reciprocity & evidence resolution
    for (const [id, links] of linkMap.entries()) {
      for (const l of links) {
        const reciprocal = linkMap.get(l.id)?.find((t) => t.id === id)
        if (!reciprocal) {
          errors.push(`Non-reciprocal link: ${id} -> ${l.id}`)
        } else if (reciprocal.relation !== l.relation || reciprocal.direction === l.direction) {
          errors.push(`Mismatched reciprocal link metadata: ${id} <-> ${l.id}`)
        }
        if (info.version >= 4 && reciprocal &&
            JSON.stringify(l.evidence_ids) !== JSON.stringify(reciprocal.evidence_ids)) {
          errors.push(`Mismatched reciprocal evidence: ${id} <-> ${l.id}`)
        }
        if (!Array.isArray(l.evidence_ids)) continue
        for (const eid of l.evidence_ids) {
          const owner = String(eid).split(':')[0]
          if (info.version >= 4 && !assertionIdsByEntry.get(owner)?.has(eid)) {
            errors.push(`Missing non-raw assertion ${eid} on link ${id} -> ${l.id}`)
          }
          if (!allIds.has(owner)) {
            errors.push(`Evidence owner missing for ${eid} on link ${id} -> ${l.id}`)
          }
        }
      }
    }

    if (info.counts.film < 40) warnings.push(`Film topic count (${info.counts.film}) is below v2 baseline (40)`)
    if (auditScopeWarnings > 0) {
      warnings.push(
        `${auditScopeWarnings} link scope note(s) use audit-style phrasing (另核/待核/未确认同版); consider natural Chinese wording per docs/CONTENT_STYLE_RULES.md.`,
      )
    }
  } finally {
    db.close()
  }
  return { ok: errors.length === 0, errors, warnings }
}

function resolveTarget(dbs, { useArg, latest }) {
  if (latest) {
    if (!dbs.length) throw new Error('No assets/catalog*.db files found.')
    return dbs[dbs.length - 1]
  }
  if (useArg) {
    const clean = useArg.trim()
    const versionMatch = clean.match(/^v?(\d+)$/i)
    if (versionMatch) {
      const ver = Number(versionMatch[1])
      const match = dbs.filter((d) => d.version === ver).at(-1)
      if (!match) throw new Error(`No catalog DB with PRAGMA user_version=${ver} found in assets/`)
      return match
    }
    const asPath = resolve(APP_ROOT, clean)
    if (existsSync(asPath)) {
      const found = dbs.find((d) => resolve(d.fullPath) === asPath)
      if (found) return found
      const db = new DatabaseSync(asPath, { readOnly: true })
      const version = Number(db.prepare('PRAGMA user_version').get()?.user_version ?? 0)
      db.close()
      return { name: basename(asPath), fullPath: asPath, bytes: statSync(asPath).size, mtimeMs: 0, version }
    }
    const byName = dbs.find((d) => d.name === clean)
    if (byName) return byName
    throw new Error(`Could not resolve catalog target "${useArg}".`)
  }
  if (existsSync(MANIFEST_PATH)) {
    const cur = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'))
    const byManifest = dbs.find((d) => d.name === basename(cur.assetFile))
    if (byManifest) return byManifest
  }
  return dbs[dbs.length - 1]
}

function buildDatabaseName(version, sha256, revHash) {
  return revHash
    ? `silver-catalog-v${version}-${sha256.slice(0, 8)}.db`
    : `silver-catalog-v${version}.db`
}

function writeActiveFiles(info, databaseName) {
  const manifest = {
    schema: 'silver-catalog-manifest/1',
    version: info.version,
    databaseName,
    assetFile: info.assetFile,
    sha256: info.sha256,
    bytes: info.bytes,
    counts: info.counts,
    sections: info.sections,
    facts: info.facts,
    links: info.links,
    syncedAt: new Date().toISOString(),
  }
  writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8')

  const relFromActive = relative(dirname(ACTIVE_TS_PATH), resolve(APP_ROOT, info.assetFile)).replaceAll('\\', '/')
  const activeSource = `// AUTO-GENERATED by scripts/catalog-pipeline.mjs — do not edit manually.
// To switch or ingest a new catalog DB (e.g. v4), run:
//   npm run catalog:sync -- --latest
// To roll back to v2, run:
//   npm run catalog:sync -- --use v2
//
// Strictly keeps a SINGLE static require() so Metro/Expo never bundles two DBs.
import manifestJson from './manifest.json'

export type CatalogManifest = typeof manifestJson

export const CATALOG_MANIFEST: CatalogManifest = manifestJson
export const ACTIVE_CATALOG_DATABASE = ${JSON.stringify(databaseName)} as const
export const ACTIVE_CATALOG_ASSET = {
  assetId: require(${JSON.stringify(relFromActive)}),
} as const
export const ACTIVE_CATALOG = {
  databaseName: ACTIVE_CATALOG_DATABASE,
  assetSource: ACTIVE_CATALOG_ASSET,
  manifest: CATALOG_MANIFEST,
} as const
`
  writeFileSync(ACTIVE_TS_PATH, activeSource, 'utf8')
  return manifest
}

function formatBytes(n) {
  return `${(n / (1024 * 1024)).toFixed(2)} MiB (${n.toLocaleString('en-US')} B)`
}

function printSummary(label, info, databaseName) {
  console.log(`\n[${label}] ${info.assetFile}  (v${info.version} → ${databaseName})`)
  console.log(`  Size   : ${formatBytes(info.bytes)}`)
  console.log(`  SHA256 : ${info.sha256.slice(0, 16)}…`)
  console.log(
    `  Entries: ${info.counts.total} total (film=${info.counts.film}, process=${info.counts.process}, work=${info.counts.work}, source=${info.counts.source}, raw=${info.counts.raw})`,
  )
  console.log(
    `  V3+    : story=${info.sections.story}, brand=${info.sections.brand}, packaging=${info.sections.packaging}, facts=${info.facts}, links=${info.links.bidirectionalPairs} pairs`,
  )
}

function parseArgs(argv) {
  const args = {
    command: 'status',
    useArg: '',
    tag: '',
    repo: 'Cinnamoonster/silver-manual',
    latest: false,
    revHash: false,
    force: false,
  }
  const rest = [...argv]
  if (rest[0] && !rest[0].startsWith('-')) args.command = rest.shift()
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i]
    if (a === '--latest') args.latest = true
    else if (a === '--rev-hash') args.revHash = true
    else if (a === '--force') args.force = true
    else if (a === '--use' && rest[i + 1]) args.useArg = rest[++i]
    else if (a.startsWith('--use=')) args.useArg = a.slice(6)
    else if (a === '--tag' && rest[i + 1]) args.tag = rest[++i]
    else if (a.startsWith('--tag=')) args.tag = a.slice(6)
    else if (a === '--repo' && rest[i + 1]) args.repo = rest[++i]
    else if (a.startsWith('--repo=')) args.repo = a.slice(7)
    else throw new Error(`Unknown option: ${a}`)
  }
  return args
}

function main() {
  const args = parseArgs(process.argv.slice(2))
  const dbs = discoverDatabases()
  const activeManifest = existsSync(MANIFEST_PATH)
    ? JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'))
    : null

  if (args.command === 'status') {
    console.log('=== Silver Manual Catalog Pipeline Status ===')
    if (activeManifest) {
      console.log(
        `Active : v${activeManifest.version} (${activeManifest.assetFile} → ${activeManifest.databaseName}, sha=${activeManifest.sha256.slice(0, 12)})`,
      )
    } else {
      console.log('Active : (not initialized — run `npm run catalog:sync -- --latest`)')
    }
    console.log(`\nDiscovered ${dbs.length} database(s) in assets/:`)
    for (const d of dbs) {
      const info = inspectDatabase(d.fullPath)
      const isCurrent = activeManifest && activeManifest.sha256 === info.sha256
      const marker = isCurrent ? 'ACTIVE' : `v${info.version}`
      printSummary(marker, info, buildDatabaseName(info.version, info.sha256, false))
    }
    return
  }

  const target = resolveTarget(dbs, args)
  const info = inspectDatabase(target.fullPath)
  const sameVersionUpdated =
    activeManifest &&
    activeManifest.version === info.version &&
    activeManifest.sha256 !== info.sha256
  const databaseName = buildDatabaseName(info.version, info.sha256, args.revHash || Boolean(sameVersionUpdated))

  printSummary(args.command.toUpperCase(), info, databaseName)
  const check = validateDatabase(target.fullPath, info)
  for (const w of check.warnings) console.warn(`  WARN : ${w}`)
  for (const e of check.errors) console.error(`  FAIL : ${e}`)

  if (!check.ok && !args.force) {
    console.error(`\nCatalog validation failed (${check.errors.length} error(s)). Aborting.`)
    process.exit(1)
  }
  console.log(`  Check  : PASS (${check.warnings.length} warning(s))`)

  if (args.command === 'check') return

  if (args.command === 'sync') {
    if (activeManifest) {
      const df = info.counts.film - (activeManifest.counts?.film ?? 0)
      const ds = info.sections.story - (activeManifest.sections?.story ?? 0)
      const dbCount = info.sections.brand - (activeManifest.sections?.brand ?? 0)
      const dp = info.sections.packaging - (activeManifest.sections?.packaging ?? 0)
      const dBytes = info.bytes - (activeManifest.bytes ?? 0)
      const fmt = (n) => (n >= 0 ? `+${n}` : `${n}`)
      console.log(
        `  Delta  : film ${fmt(df)}, story ${fmt(ds)}, brand ${fmt(dbCount)}, packaging ${fmt(dp)}, size ${fmt(Math.round(dBytes / 1024))} KiB`,
      )
    }
    writeActiveFiles(info, databaseName)
    console.log(`\nSynced active catalog → ${relative(APP_ROOT, ACTIVE_TS_PATH)} & ${relative(APP_ROOT, MANIFEST_PATH)}`)
    if (sameVersionUpdated && !args.revHash) {
      console.log(
        `  Note : Same user_version (v${info.version}) with new content hash detected; automatically suffixed databaseName (${databaseName}) so installed Expo SQLite refreshes cleanly.`,
      )
    }
    return
  }

  if (args.command === 'publish') {
    const tag = args.tag || `data-v${info.version}-${info.sha256.slice(0, 8)}`
    const manifest = writeActiveFiles(info, databaseName)
    const stageDir = join(tmpdir(), `silver-catalog-publish-${Date.now()}`)
    mkdirSync(stageDir, { recursive: true })
    const dbFileName = basename(info.assetFile)
    const stagedDb = join(stageDir, dbFileName)
    const stagedManifest = join(stageDir, 'catalog-manifest.json')
    copyFileSync(target.fullPath, stagedDb)
    writeFileSync(stagedManifest, JSON.stringify(manifest, null, 2) + '\n', 'utf8')

    let releaseExists = false
    try {
      execFileSync('gh', ['release', 'view', tag, '--repo', args.repo], { stdio: 'ignore' })
      releaseExists = true
    } catch {
      releaseExists = false
    }

    if (releaseExists) {
      execFileSync(
        'gh',
        ['release', 'upload', tag, stagedDb, stagedManifest, '--clobber', '--repo', args.repo],
        { stdio: 'inherit' },
      )
      console.log(`\nUploaded data pack assets (${dbFileName}, catalog-manifest.json) to existing release ${tag}.`)
    } else {
      const notes = [
        `## 银盐手册离线资料数据包 · ${tag}`,
        '',
        `- 版本：v${manifest.version}（SHA-256: \`${manifest.sha256.slice(0, 16)}…\`）`,
        `- 内容：${manifest.counts.film} 胶片专题 · ${manifest.sections.story} 篇故事 · ${manifest.sections.brand} 个品牌 · ${manifest.sections.packaging} 件包装档案 · ${manifest.counts.raw} 条历史目录`,
        `- 体积：${(manifest.bytes / (1024 * 1024)).toFixed(2)} MiB`,
        '',
        '在 App 内「设置 → 检查 GitHub 更新与数据包」即可一键校验并热切换，无需重装 APK。',
      ].join('\n')
      execFileSync(
        'gh',
        [
          'release',
          'create',
          tag,
          stagedDb,
          stagedManifest,
          '--repo',
          args.repo,
          '--title',
          `资料数据包 ${tag}`,
          '--notes',
          notes,
        ],
        { stdio: 'inherit' },
      )
      console.log(`\nPublished new GitHub data pack release ${tag}.`)
    }
    return
  }

  throw new Error(`Unknown command "${args.command}". Use status, check, sync, or publish.`)
}

main()
