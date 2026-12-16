import { Platform } from 'react-native'
import { Directory, File, Paths } from 'expo-file-system'
import { defaultDatabaseDirectory, deleteDatabaseSync, openDatabaseSync } from 'expo-sqlite'
import { ACTIVE_CATALOG, type CatalogManifest } from './active'
import {
  isAllowedGitHubUrl,
  isRemoteManifestNewer,
  parseRemoteManifest,
  verifyCatalogBytes,
  type DataPackInfo,
} from './updates'

export type ActiveCatalogSpec = {
  source: 'bundled' | 'ota'
  databaseName: string
  assetSource?: { assetId: number }
  manifest: CatalogManifest
  releaseTag?: string
  installedAt?: string
}

type PersistedOtaState = {
  databaseName: string
  manifest: CatalogManifest
  releaseTag: string
  installedAt: string
}

const OTA_STATE_FILENAME = 'silver-catalog-ota.json'
const OTA_DB_PREFIX = 'silver-catalog-ota-'

export function bundledCatalogSpec(): ActiveCatalogSpec {
  return {
    source: 'bundled',
    databaseName: ACTIVE_CATALOG.databaseName,
    assetSource: ACTIVE_CATALOG.assetSource,
    manifest: ACTIVE_CATALOG.manifest,
  }
}

function stateFile(): File {
  return new File(Paths.document, OTA_STATE_FILENAME)
}

function sqliteDir(): Directory {
  return new Directory(String(defaultDatabaseDirectory))
}

function safeDeleteFile(file: File) {
  try {
    if (file.exists) file.delete()
  } catch {}
}

function cleanupOldOtaDatabases(keepName?: string) {
  if (Platform.OS === 'web') return
  try {
    const dir = sqliteDir()
    if (!dir.exists) return
    for (const item of dir.list()) {
      if (item instanceof File && item.name.startsWith(OTA_DB_PREFIX) && item.name.endsWith('.db')) {
        if (item.name === keepName) continue
        try {
          deleteDatabaseSync(item.name)
        } catch {
          safeDeleteFile(item)
        }
      }
    }
  } catch {}
}

/**
 * Synchronously resolve which catalog DB to mount on startup.
 * Automatically falls back to the bundled DB if the OTA file is missing,
 * corrupted, or older than a newly upgraded bundled APK.
 */
export function loadActiveCatalogSpec(): ActiveCatalogSpec {
  const bundled = bundledCatalogSpec()
  if (Platform.OS === 'web') return bundled
  try {
    const meta = stateFile()
    if (!meta.exists) return bundled
    const raw = JSON.parse(meta.textSync()) as Partial<PersistedOtaState>
    const manifest = parseRemoteManifest(raw.manifest)
    if (
      !manifest ||
      typeof raw.databaseName !== 'string' ||
      !raw.databaseName.startsWith(OTA_DB_PREFIX) ||
      !raw.databaseName.endsWith('.db')
    ) {
      safeDeleteFile(meta)
      return bundled
    }
    // If the user upgraded to an APK with an even newer bundled catalog, prefer bundled.
    if (isRemoteManifestNewer(manifest, bundled.manifest)) {
      safeDeleteFile(meta)
      cleanupOldOtaDatabases()
      return bundled
    }
    const dbFile = new File(sqliteDir(), raw.databaseName)
    if (!dbFile.exists || dbFile.size !== manifest.bytes) {
      safeDeleteFile(meta)
      cleanupOldOtaDatabases()
      return bundled
    }
    return {
      source: 'ota',
      databaseName: raw.databaseName,
      manifest,
      releaseTag: typeof raw.releaseTag === 'string' ? raw.releaseTag : undefined,
      installedAt: typeof raw.installedAt === 'string' ? raw.installedAt : undefined,
    }
  } catch {
    return bundled
  }
}

export type DownloadStage =
  | { stage: 'downloading'; received: number; total: number }
  | { stage: 'verifying' }
  | { stage: 'installing' }

export async function installDataPack(
  pack: DataPackInfo,
  onProgress?: (status: DownloadStage) => void,
): Promise<ActiveCatalogSpec> {
  if (Platform.OS === 'web') {
    throw new Error('网页预览不支持原地替换数据包，请在 Android 或 iOS 应用中使用')
  }
  if (!isAllowedGitHubUrl(pack.dbUrl)) {
    throw new Error('数据包下载地址不在受信任的 GitHub 域名白名单内')
  }

  const shortSha = pack.manifest.sha256.slice(0, 8)
  const tmpFile = new File(Paths.cache, `silver-ota-${shortSha}.tmp`)
  const targetDbName = `${OTA_DB_PREFIX}v${pack.manifest.version}-${shortSha}.db`
  const dbDir = sqliteDir()
  const targetFile = new File(dbDir, targetDbName)

  safeDeleteFile(tmpFile)
  try {
    onProgress?.({ stage: 'downloading', received: 0, total: pack.manifest.bytes })
    const task = File.createDownloadTask(pack.dbUrl, tmpFile, {
      onProgress: ({ bytesWritten, totalBytes }) => {
        onProgress?.({
          stage: 'downloading',
          received: bytesWritten,
          total: totalBytes > 0 ? totalBytes : pack.manifest.bytes,
        })
      },
    })
    await task.downloadAsync()

    onProgress?.({ stage: 'verifying' })
    const buf = await tmpFile.arrayBuffer()
    const check = verifyCatalogBytes(new Uint8Array(buf), pack.manifest)
    if (!check.ok) {
      throw new Error(check.reason)
    }

    onProgress?.({ stage: 'installing' })
    if (!dbDir.exists) dbDir.create({ idempotent: true, intermediates: true })
    safeDeleteFile(targetFile)
    await tmpFile.copy(targetFile)
    safeDeleteFile(tmpFile)

    // Smoke-open the SQLite database to confirm integrity before switching live.
    const testDb = openDatabaseSync(targetDbName, { useNewConnection: true })
    try {
      const integrity = testDb.getFirstSync<{ integrity_check: string }>('PRAGMA integrity_check')
      if (integrity?.integrity_check !== 'ok') {
        throw new Error('新数据包 SQLite 完整性校验失败')
      }
      const row = testDb.getFirstSync<{ n: number }>('SELECT count(*) AS n FROM entry')
      if (!row || row.n < 100) {
        throw new Error('新数据包条目数量异常，已中止切换')
      }
    } finally {
      testDb.closeSync()
    }

    const installedAt = new Date().toISOString()
    const persisted: PersistedOtaState = {
      databaseName: targetDbName,
      manifest: pack.manifest,
      releaseTag: pack.releaseTag,
      installedAt,
    }
    const meta = stateFile()
    if (!meta.exists) meta.create({ intermediates: true, overwrite: true })
    meta.write(JSON.stringify(persisted, null, 2))
    cleanupOldOtaDatabases(targetDbName)

    return {
      source: 'ota',
      databaseName: targetDbName,
      manifest: pack.manifest,
      releaseTag: pack.releaseTag,
      installedAt,
    }
  } catch (error) {
    safeDeleteFile(tmpFile)
    safeDeleteFile(targetFile)
    throw error
  }
}

export function resetToBundledCatalog(): ActiveCatalogSpec {
  if (Platform.OS !== 'web') {
    safeDeleteFile(stateFile())
    cleanupOldOtaDatabases()
  }
  return bundledCatalogSpec()
}
