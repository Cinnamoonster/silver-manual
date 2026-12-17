import type { Evidence } from '../domain'
import { terms } from './search'

export const CATALOG_DATABASE = 'silver-catalog-v2.db'
export const CATALOG_V3_DATABASE = 'silver-catalog-v3.db'

export type Kind = 'film' | 'process' | 'work' | 'source' | 'raw'
const sections = { story: '故事', brand: '品牌', packaging: '包装' } as const
export type Section = keyof typeof sections
export type ReadingLink = {
  id: string
  relation:
    'same' | 'candidate' | 'different' | 'series' | 'context' | 'documented'
  label: string
  scope: string
  direction: 'forward' | 'reverse'
  evidence_ids: string[]
}
export type ProductionStatus = {
  state: 'active' | 'discontinued' | 'revived' | 'unknown'
  discontinued_year?: number | null
  latest_known_expiry?: string | null
  note?: string
}
export type ReferenceDevTime = {
  process: 'bw' | 'c41' | 'e6' | 'ecn2'
  developer: string
  dilution: string
  temp_c: number
  seconds: number
  source_note: string
}
export type Summary = {
  id: string
  kind: Kind
  section?: Section
  title: string
  subtitle: string
  summary: string
  tags: string[]
  productionStatus?: ProductionStatus
}
export type Assertion = {
  id: string
  entity_id: string
  field_path: string
  excerpt: string
  source_ids: string[]
  version: string | null
  locator: string
  conditions: string[]
  status: string
  conflicts: string[]
  missing_fields?: string[]
  evidence_type?: string
}
type Fact = {
  label: string
  value: string
  source_ids: string[]
  assertion_id: string
}
export type Observation = {
  id: string
  assertion_id: string
  date: string
  owner: string
  film: string
  process_label: string
  source_ids: string[]
  outcome_reported: string
  missing_fields: string[]
  parameters: {
    key: string
    label: string
    value: string | number | boolean | null
    unit?: string
  }[]
  machine_executable: false
}
export type ResearchDocument = {
  id: string
  title: string
  basis: string
  version: string | null
  pages: number
  sha256: string
  url: string
  checked_on: string
}
export type CodeReference = {
  code: string
  locators: { year: string; bullet: number; offset: number }[]
  needs_review: boolean
}
type Research = {
  stages: string[]
  observations: Observation[]
  documents: ResearchDocument[]
  chronology: CodeReference[]
}
export type Article = Summary &
  Research & {
    facts: Fact[]
    questions: string[]
    sources: Summary[]
    related: Summary[]
    links?: ReadingLink[]
    devTimes?: ReferenceDevTime[]
    url: string | null
  }

type SummaryRow = Omit<Summary, 'tags' | 'productionStatus'> & {
  tags: string
  film_detail?: string | null
}
type Entry = SummaryRow & {
  detail: string
  links?: string | null
  source_line: number | null
  duplicate_of: string | null
}
type Detail = Partial<Research> & {
  facts: (Fact & { assertion: Assertion })[]
  source_ids: string[]
  related_ids: string[]
  questions: string[]
  url: string | null
  status?: ProductionStatus
  dev_times?: ReferenceDevTime[]
}

// This is the only database capability the reader needs (Expo SQLiteDatabase).
type Reader = { getAllSync<T>(sql: string, params: (string | number)[]): T[] }
const columns = "id, kind, title, subtitle, summary, tags, CASE WHEN kind='film' THEN detail ELSE NULL END AS film_detail"
const sectionKeys = Object.keys(sections) as Section[]
function parseStatusFromDetail(raw?: string | null): ProductionStatus | undefined {
  if (!raw) return undefined
  try {
    const parsed = JSON.parse(raw) as { status?: ProductionStatus }
    if (
      parsed?.status &&
      ['active', 'discontinued', 'revived', 'unknown'].includes(parsed.status.state)
    ) {
      return parsed.status
    }
  } catch {}
  return undefined
}
function summary(row: SummaryRow): Summary {
  const tags: string[] = JSON.parse(row.tags)
  const section =
    row.kind === 'source'
      ? sectionKeys.find((key) => tags[0] === sections[key])
      : undefined
  const productionStatus =
    row.kind === 'film' ? parseStatusFromDetail(row.film_detail) : undefined
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    subtitle: row.subtitle,
    summary: row.summary,
    tags,
    ...(section ? { section } : {}),
    ...(productionStatus ? { productionStatus } : {}),
  }
}
// CSV column order defines the existing numeric assertion IDs.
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
function readDetail(row: Entry): Detail {
  if (row.kind !== 'raw') return JSON.parse(row.detail)
  const data: Record<string, string> = JSON.parse(row.detail)
  const source_ids = ['S001']
  const facts = Object.entries(labels).flatMap(([field_path, label], i) => {
    const value = data[field_path]
    if (!value) return []
    const assertion: Assertion = {
      id: row.id + ':' + i,
      entity_id: row.id,
      field_path,
      excerpt: value,
      source_ids,
      version: 'Dxdatabase · 0b8c630e8b4ae318f8d78e41413aa154b0493198',
      locator:
        'film_database.csv · 第 ' + row.source_line + ' 行 · ' + field_path,
      conditions: ['目录观察，原始编码未解释'],
      status: '未经逐项核验',
      conflicts: [],
    }
    return [
      {
        label,
        value,
        source_ids,
        assertion_id: assertion.id,
        assertion,
      },
    ]
  })
  return {
    facts,
    source_ids,
    questions: ['原厂型号和批次仍需独立证据。Ava 与 reliability 仅保留原码。'],
    related_ids: row.duplicate_of ? [row.duplicate_of] : [],
    url: null,
  }
}

export class Catalog {
  constructor(private readonly db: Reader) {}

  attribution(): string {
    return this.db
      .getAllSync<{ value: string }>(
        "SELECT value FROM provenance WHERE name IN ('licence','modification') ORDER BY name",
        [],
      )
      .map((row) => JSON.parse(row.value))
      .join('\n\n')
  }

  /** Search authentic fields only. Generated IDs are valid for lookup, never stock codes. */
  search(
    query: string,
    kind?: Kind,
    limit = 40,
    offset = 0,
    section?: Section,
  ): Summary[] {
    const words = terms(query)
    if ((query.trim() && !words.length) || words.length > 12) return []
    const where = words.map(() => 'instr(search_key,?)>0')
    const args: (string | number)[] = [...words]
    if (kind) {
      where.push('kind=?')
      args.push(kind)
    }
    if (section) {
      // Reserved first tag on source entries. Works on v2 without JSON1.
      where.push("kind='source' AND instr(tags,?)=1")
      args.push('[' + JSON.stringify(sections[section]))
    }
    // Keep the editorial tiers. Among index entries, rank a title match above
    // an incidental mention in a bibliography, then prefer contiguous names.
    const titleTerms = words.length > 1 ? [...words, words.join('')] : words
    const rank = titleTerms.map(
      () => 'CASE WHEN instr(title_key,?)>0 THEN 0 ELSE 1 END',
    )
    args.push(
      ...titleTerms,
      Math.min(100, Math.max(1, Math.floor(limit))),
      Math.max(0, Math.floor(offset)),
    )
    const rows = this.db.getAllSync<SummaryRow>(
      'SELECT ' +
        columns +
        ' FROM entry ' +
        (where.length ? 'WHERE ' + where.join(' AND ') : '') +
        ' ORDER BY ' +
        (rank.length ? 'MIN(priority,3), ' + rank.join('+') + ',' : '') +
        ' priority, rowid LIMIT ? OFFSET ?',
      args,
    )
    return rows.map(summary)
  }
  private summaries(ids: string[]): Summary[] {
    if (!ids.length) return []
    const rows = this.db.getAllSync<SummaryRow>(
      'SELECT ' +
        columns +
        ' FROM entry WHERE id IN (' +
        ids.map(() => '?').join(',') +
        ')',
      ids,
    )
    const map = new Map(rows.map((r) => [r.id, summary(r)]))
    return ids.flatMap((id) => map.get(id) ?? [])
  }
  get(id: string): Article | null {
    const [row] = this.db.getAllSync<Entry>(
      // Only a single detail lookup needs the optional v3 links column.
      'SELECT * FROM entry WHERE id=?',
      [id],
    )
    if (!row) return null
    const detail = readDetail(row)
    const links: ReadingLink[] = row.links ? JSON.parse(row.links) : []
    const related = new Set(detail.related_ids)
    for (const link of links)
      if (!detail.source_ids.includes(link.id)) related.add(link.id)
    return {
      ...summary({ ...row, film_detail: row.kind === 'film' ? row.detail : null }),
      questions: detail.questions,
      url: detail.url,
      stages: detail.stages ?? [],
      observations: detail.observations ?? [],
      documents: detail.documents ?? [],
      chronology: detail.chronology ?? [],
      facts: detail.facts.map(({ label, value, source_ids, assertion_id }) => ({
        label,
        value,
        source_ids,
        assertion_id,
      })),
      sources: this.summaries(detail.source_ids),
      related: this.summaries([...related]),
      ...(links.length ? { links } : {}),
      ...(Array.isArray(detail.dev_times) && detail.dev_times.length ? { devTimes: detail.dev_times } : {}),
    }
  }
  assertions(ids: string[]): Assertion[] {
    const keys = [
      ...new Set(ids.filter((id) => /^[\w-]+:[\w-]+$/.test(id))),
    ].slice(0, 64)
    if (!keys.length) return []
    const articles = [...new Set(keys.map((id) => id.split(':')[0]))]
    const rows = this.db.getAllSync<Entry>(
      'SELECT ' +
        columns +
        ',detail,source_line,duplicate_of FROM entry WHERE id IN (' +
        articles.map(() => '?').join(',') +
        ')',
      articles,
    )
    const assertions = new Map(
      rows.flatMap((row) =>
        readDetail(row).facts.map(
          (f) => [f.assertion_id, f.assertion] as const,
        ),
      ),
    )
    return keys.flatMap((id) => assertions.get(id) ?? [])
  }
  evidence(ids: string[]): Evidence[] {
    return this.assertions(ids).map((a) => ({
      id: a.id,
      source_id: a.source_ids.join(','),
      version: a.version ?? '原件未标日期',
      locator: a.locator,
      excerpt: a.excerpt,
      conditions: [
        ...a.conditions,
        ...a.conflicts,
        ...(a.missing_fields?.length
          ? ['待核对：' + a.missing_fields.join('、')]
          : []),
      ].join(' · '),
      status: a.status,
    }))
  }
}
