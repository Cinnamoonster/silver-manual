import { sha256 } from '@noble/hashes/sha2.js'
import type { CatalogManifest } from './active'

export const GITHUB_REPO = 'Cinnamoonster/silver-manual'
export const GITHUB_RELEASES_API = `https://api.github.com/repos/${GITHUB_REPO}/releases?per_page=10`
export const GITHUB_RELEASES_WEB = `https://github.com/${GITHUB_REPO}/releases`

const ALLOWED_DOWNLOAD_HOSTS = new Set([
  'github.com',
  'api.github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
  'raw.githubusercontent.com',
])

const SQLITE_MAGIC = 'SQLite format 3\0'
const MAX_CATALOG_BYTES = 64 * 1024 * 1024

export type GitHubReleaseAsset = {
  name: string
  size: number
  browser_download_url: string
}

export type GitHubRelease = {
  tag_name: string
  name?: string | null
  body?: string | null
  draft?: boolean
  prerelease?: boolean
  published_at?: string | null
  html_url: string
  assets: GitHubReleaseAsset[]
}

export type AppReleaseInfo = {
  tag: string
  version: string
  title: string
  notes: string
  htmlUrl: string
  publishedAt: string | null
  apkUrl: string | null
  apkName: string | null
  apkBytes: number
  hasUpdate: boolean
}

export type DataPackInfo = {
  releaseTag: string
  htmlUrl: string
  publishedAt: string | null
  manifest: CatalogManifest
  dbUrl: string
  dbName: string
  hasUpdate: boolean
  summary: string
}

export type UpdateCheckResult = {
  checkedAt: string
  app: AppReleaseInfo | null
  dataPack: DataPackInfo | null
}

export function isAllowedGitHubUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl)
    return parsed.protocol === 'https:' && ALLOWED_DOWNLOAD_HOSTS.has(parsed.hostname.toLowerCase())
  } catch {
    return false
  }
}

export function parseSemver(raw: string): [number, number, number] | null {
  const m = raw.trim().match(/^v?(\d+)\.(\d+)\.(\d+)(?:-[0-9A-Za-z.-]+)?$/)
  if (!m) return null
  return [Number(m[1]), Number(m[2]), Number(m[3])]
}

export function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a)
  const pb = parseSemver(b)
  if (!pa || !pb) return 0
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i]
  }
  return 0
}

export function parseRemoteManifest(raw: unknown): CatalogManifest | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  if (obj.schema !== 'silver-catalog-manifest/1') return null
  if (typeof obj.version !== 'number' || !Number.isInteger(obj.version) || obj.version < 2) return null
  if (typeof obj.sha256 !== 'string' || !/^[0-9a-f]{64}$/i.test(obj.sha256)) return null
  if (
    typeof obj.bytes !== 'number' ||
    !Number.isInteger(obj.bytes) ||
    obj.bytes <= 1024 ||
    obj.bytes > MAX_CATALOG_BYTES
  ) {
    return null
  }
  if (typeof obj.databaseName !== 'string' || !obj.databaseName.endsWith('.db')) return null
  if (typeof obj.assetFile !== 'string' || !obj.assetFile.endsWith('.db')) return null
  const counts = obj.counts as Record<string, unknown> | undefined
  const sections = obj.sections as Record<string, unknown> | undefined
  if (
    !counts ||
    typeof counts.total !== 'number' ||
    typeof counts.film !== 'number' ||
    !sections ||
    typeof sections.story !== 'number'
  ) {
    return null
  }
  return {
    ...(obj as CatalogManifest),
    sha256: obj.sha256.toLowerCase(),
  }
}

export function bytesToHex(bytes: Uint8Array): string {
  let out = ''
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0')
  }
  return out
}

export function verifyCatalogBytes(
  data: Uint8Array,
  manifest: Pick<CatalogManifest, 'bytes' | 'sha256'>,
): { ok: true } | { ok: false; reason: string } {
  if (data.byteLength !== manifest.bytes) {
    return {
      ok: false,
      reason: `文件大小不匹配（期望 ${manifest.bytes} 字节，实际 ${data.byteLength} 字节）`,
    }
  }
  if (data.byteLength < SQLITE_MAGIC.length) {
    return { ok: false, reason: '文件过短，不是有效的 SQLite 资料库' }
  }
  for (let i = 0; i < SQLITE_MAGIC.length; i++) {
    if (data[i] !== SQLITE_MAGIC.charCodeAt(i)) {
      return { ok: false, reason: '文件头校验失败，不是有效的 SQLite 资料库' }
    }
  }
  const actualHash = bytesToHex(sha256(data))
  if (actualHash !== manifest.sha256.toLowerCase()) {
    return { ok: false, reason: 'SHA-256 校验未通过，文件可能已损坏或被篡改' }
  }
  return { ok: true }
}

export function isRemoteManifestNewer(
  current: Pick<CatalogManifest, 'version' | 'sha256' | 'syncedAt'>,
  remote: Pick<CatalogManifest, 'version' | 'sha256' | 'syncedAt'>,
): boolean {
  if (remote.sha256.toLowerCase() === current.sha256.toLowerCase()) return false
  if (remote.version !== current.version) return remote.version > current.version
  const curTs = Date.parse(current.syncedAt || '')
  const remTs = Date.parse(remote.syncedAt || '')
  if (Number.isFinite(curTs) && Number.isFinite(remTs)) return remTs > curTs
  return true
}

export function describeCatalogDelta(
  current: CatalogManifest,
  remote: CatalogManifest,
): string {
  const parts: string[] = []
  const df = remote.counts.film - current.counts.film
  const ds = remote.sections.story - current.sections.story
  const dbCount = remote.sections.brand - current.sections.brand
  const dp = remote.sections.packaging - current.sections.packaging
  if (df > 0) parts.push(`+${df} 款胶片专题`)
  if (ds > 0) parts.push(`+${ds} 篇故事`)
  if (dbCount > 0) parts.push(`+${dbCount} 个品牌`)
  if (dp > 0) parts.push(`+${dp} 件包装档案`)
  const sizeMb = (remote.bytes / (1024 * 1024)).toFixed(2)
  if (!parts.length) {
    return `v${remote.version} 内容修订（共 ${remote.counts.film} 专题 · ${remote.sections.story} 故事 · ${sizeMb} MiB）`
  }
  return `${parts.join('、')}（共 ${sizeMb} MiB）`
}

export function findLatestAppRelease(
  releases: GitHubRelease[],
  currentVersion: string,
): AppReleaseInfo | null {
  const candidates = releases
    .filter((r) => !r.draft && !r.prerelease && parseSemver(r.tag_name))
    .sort((a, b) => compareSemver(b.tag_name, a.tag_name))
  const top = candidates[0]
  if (!top) return null
  const apk = top.assets.find(
    (a) => a.name.toLowerCase().endsWith('.apk') && isAllowedGitHubUrl(a.browser_download_url),
  )
  const version = top.tag_name.replace(/^v/i, '')
  return {
    tag: top.tag_name,
    version,
    title: top.name?.trim() || top.tag_name,
    notes: (top.body ?? '').trim(),
    htmlUrl: isAllowedGitHubUrl(top.html_url) ? top.html_url : GITHUB_RELEASES_WEB,
    publishedAt: top.published_at ?? null,
    apkUrl: apk?.browser_download_url ?? null,
    apkName: apk?.name ?? null,
    apkBytes: apk?.size ?? 0,
    hasUpdate: compareSemver(version, currentVersion) > 0,
  }
}

export function findDataPackRelease(releases: GitHubRelease[]): {
  release: GitHubRelease
  manifestAsset: GitHubReleaseAsset
  dbAsset: GitHubReleaseAsset
} | null {
  for (const r of releases) {
    if (r.draft || r.prerelease) continue
    const manifestAsset = r.assets.find(
      (a) =>
        a.name === 'catalog-manifest.json' && isAllowedGitHubUrl(a.browser_download_url),
    )
    const dbAsset = r.assets.find(
      (a) =>
        /^catalog.*\.db$/i.test(a.name) && isAllowedGitHubUrl(a.browser_download_url),
    )
    if (manifestAsset && dbAsset) {
      return { release: r, manifestAsset, dbAsset }
    }
  }
  return null
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

export async function checkGitHubUpdates({
  currentAppVersion,
  currentManifest,
  fetchImpl = fetch,
  signal,
}: {
  currentAppVersion: string
  currentManifest: CatalogManifest
  fetchImpl?: FetchLike
  signal?: AbortSignal
}): Promise<UpdateCheckResult> {
  const res = await fetchImpl(GITHUB_RELEASES_API, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'SilverManual-App',
    },
    signal,
  })
  if (!res.ok) {
    throw new Error(`无法连接 GitHub Releases（HTTP ${res.status}）`)
  }
  const releases = (await res.json()) as GitHubRelease[]
  if (!Array.isArray(releases)) {
    throw new Error('GitHub 返回的发布列表格式无效')
  }

  const app = findLatestAppRelease(releases, currentAppVersion)
  let dataPack: DataPackInfo | null = null
  const match = findDataPackRelease(releases)
  if (match) {
    const mRes = await fetchImpl(match.manifestAsset.browser_download_url, {
      headers: { Accept: 'application/json', 'User-Agent': 'SilverManual-App' },
      signal,
    })
    if (mRes.ok) {
      const parsed = parseRemoteManifest(await mRes.json())
      if (parsed) {
        const hasUpdate = isRemoteManifestNewer(currentManifest, parsed)
        dataPack = {
          releaseTag: match.release.tag_name,
          htmlUrl: isAllowedGitHubUrl(match.release.html_url)
            ? match.release.html_url
            : GITHUB_RELEASES_WEB,
          publishedAt: match.release.published_at ?? null,
          manifest: parsed,
          dbUrl: match.dbAsset.browser_download_url,
          dbName: match.dbAsset.name,
          hasUpdate,
          summary: describeCatalogDelta(currentManifest, parsed),
        }
      }
    }
  }

  return {
    checkedAt: new Date().toISOString(),
    app,
    dataPack,
  }
}
