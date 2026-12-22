import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import manifest from '../src/catalog/manifest.json'
import {
  checkGitHubUpdates,
  compareSemver,
  describeCatalogDelta,
  isAllowedGitHubUrl,
  isRemoteManifestNewer,
  parseRemoteManifest,
  verifyCatalogBytes,
  type GitHubRelease,
} from '../src/catalog/updates'

test('Semver comparator and GitHub HTTPS allowlist behave strictly', () => {
  assert.ok(compareSemver('v1.0.1', '1.0.0') > 0)
  assert.ok(compareSemver('v1.2.0', 'v1.1.9') > 0)
  assert.equal(compareSemver('v1.0.1', '1.0.1'), 0)
  assert.ok(compareSemver('1.0.0', 'v2.0.0') < 0)

  assert.equal(
    isAllowedGitHubUrl(
      'https://github.com/Cinnamoonster/silver-manual/releases/download/v1.0.1/SilverManual-1.0.1-arm64-v8a.apk',
    ),
    true,
  )
  assert.equal(
    isAllowedGitHubUrl('https://objects.githubusercontent.com/github-production-release-asset/foo.db'),
    true,
  )
  assert.equal(isAllowedGitHubUrl('http://github.com/Cinnamoonster/silver-manual'), false)
  assert.equal(isAllowedGitHubUrl('https://evil.example.com/catalog.db'), false)
  assert.equal(isAllowedGitHubUrl('file:///etc/passwd'), false)
})

test('verifyCatalogBytes validates real v3 SQLite file and rejects tampering or HTML responses', () => {
  const realBytes = new Uint8Array(readFileSync(manifest.assetFile))
  assert.deepEqual(verifyCatalogBytes(realBytes, manifest), { ok: true })

  // Flipped bit fails SHA-256 verification
  const tampered = new Uint8Array(realBytes)
  tampered[tampered.length - 1] ^= 0xff
  const badHash = verifyCatalogBytes(tampered, manifest)
  assert.equal(badHash.ok, false)

  // Non-SQLite HTML page with matching length fails SQLite magic header check
  const fakeHtml = new Uint8Array(2048)
  fakeHtml.set(new TextEncoder().encode('<!doctype html><html>404</html>'))
  const badMagic = verifyCatalogBytes(fakeHtml, { bytes: 2048, sha256: '0'.repeat(64) })
  assert.equal(badMagic.ok, false)

  // Oversized or malformed remote manifest rejected
  assert.equal(parseRemoteManifest({ ...manifest, bytes: 999_999_999 }), null)
  assert.equal(parseRemoteManifest({ ...manifest, sha256: 'not-a-hash' }), null)
  assert.ok(parseRemoteManifest(manifest))
})

test('checkGitHubUpdates detects both APK updates and standalone OTA catalog data packs', async () => {
  const nextManifest = {
    ...manifest,
    sha256: 'b'.repeat(64),
    syncedAt: new Date(Date.parse(manifest.syncedAt) + 86_400_000).toISOString(),
    counts: { ...manifest.counts, film: manifest.counts.film + 4 },
    sections: { ...manifest.sections, story: manifest.sections.story + 6 },
  }
  assert.equal(isRemoteManifestNewer(manifest, nextManifest), true)
  assert.equal(isRemoteManifestNewer(manifest, manifest), false)
  assert.match(describeCatalogDelta(manifest, nextManifest), /\+4 款胶片专题.*\+6 篇故事/)

  const releases: GitHubRelease[] = [
    {
      tag_name: 'data-v3.2',
      name: '资料数据包 data-v3.2',
      body: '新增国产胶片专题与故事',
      html_url: 'https://github.com/Cinnamoonster/silver-manual/releases/tag/data-v3.2',
      published_at: '2026-12-20T00:00:00Z',
      assets: [
        {
          name: 'catalog-manifest.json',
          size: 720,
          browser_download_url:
            'https://github.com/Cinnamoonster/silver-manual/releases/download/data-v3.2/catalog-manifest.json',
        },
        {
          name: 'catalog-v3.db',
          size: nextManifest.bytes,
          browser_download_url:
            'https://github.com/Cinnamoonster/silver-manual/releases/download/data-v3.2/catalog-v3.db',
        },
      ],
    },
    {
      tag_name: 'v1.2.0',
      name: '银盐手册 v1.2.0',
      body: '支持在线更新数据包',
      html_url: 'https://github.com/Cinnamoonster/silver-manual/releases/tag/v1.2.0',
      published_at: '2026-12-19T00:00:00Z',
      assets: [
        {
          name: 'SilverManual-1.2.0-arm64-v8a.apk',
          size: 36_000_000,
          browser_download_url:
            'https://github.com/Cinnamoonster/silver-manual/releases/download/v1.2.0/SilverManual-1.2.0-arm64-v8a.apk',
        },
      ],
    },
  ]

  const result = await checkGitHubUpdates({
    currentAppVersion: '1.0.1',
    currentManifest: manifest,
    fetchImpl: async (url) => {
      if (url.includes('/releases?')) {
        return new Response(JSON.stringify(releases), { status: 200 })
      }
      if (url.endsWith('catalog-manifest.json')) {
        return new Response(JSON.stringify(nextManifest), { status: 200 })
      }
      return new Response('not found', { status: 404 })
    },
  })

  assert.equal(result.app?.hasUpdate, true)
  assert.equal(result.app?.version, '1.2.0')
  assert.equal(result.app?.apkName, 'SilverManual-1.2.0-arm64-v8a.apk')
  assert.equal(result.dataPack?.hasUpdate, true)
  assert.equal(result.dataPack?.releaseTag, 'data-v3.2')
  assert.equal(result.dataPack?.manifest.sha256, nextManifest.sha256)
})
