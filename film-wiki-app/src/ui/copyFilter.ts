import type { ReadingLink } from '../catalog'

// Keep technical audit artifacts (git hashes, scan filenames, internal repo codes)
// out of user-facing reading surfaces while preserving human-readable citations.
const ARCHIVE_NOISE_FACT_LABELS = new Set([
  '实物定位',
  '目录对照',
  '盒上条码',
  '档案品名',
  '执行标准号',
  '版面线索',
  '折页归属待核',
])

const FRIENDLY_FACT_LABELS: Record<string, string> = {
  '有效期（档案）': '标示有效期',
  标称感光度: '感光度',
  历史曝光指数: '历史曝光指数',
  目录对照: '历史目录线索',
  实物定位: '档案收录编号',
}

export function isArchivalMetadataFact(label: string): boolean {
  return ARCHIVE_NOISE_FACT_LABELS.has(label.trim())
}

export function friendlyFactLabel(label: string): string {
  return FRIENDLY_FACT_LABELS[label.trim()] ?? label
}

export function cleanLocator(locator: string): string {
  return locator
    .split(' · ')
    .map((part) => part.trim())
    .filter(
      (part) =>
        part &&
        !/^[0-9a-f]{7,40}$/i.test(part) &&
        !/^\d{4,6}_\d{3}$/.test(part) &&
        !/^(?:FPA|dekuNukem|只读)$/i.test(part) &&
        !/^wiki_payload\.json/i.test(part),
    )
    .join(' · ')
}

export function cleanStatus(status: string): string {
  return status.replace(/\s*·\s*只读\s*$/u, '').trim()
}

const DEFAULT_RELATION_LABELS: Record<ReadingLink['relation'], string> = {
  same: '同版',
  candidate: '待确认同款',
  different: '版本或规格不同',
  series: '同系列',
  context: '延伸阅读',
  documented: '文献记载',
}

const GENERIC_LINK_LABELS = new Set([
  '候选',
  '对读',
  '读故事',
  '背景对读',
  '文献记载',
  '追出处',
  '相关胶片',
  '胶片专题',
  '包装实物',
  '档案出处',
])

// Avoid awkward duplicated badges like "[候选关联] 候选" or "[背景对读] 读故事".
export function formatLinkBadge(link: ReadingLink): string {
  const custom = link.label.trim()
  if (custom && !GENERIC_LINK_LABELS.has(custom)) return custom
  if (link.relation === 'context' && custom === '读故事') return '延伸故事'
  return DEFAULT_RELATION_LABELS[link.relation]
}
