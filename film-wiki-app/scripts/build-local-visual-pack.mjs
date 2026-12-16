#!/usr/bin/env node
/**
 * Builds a local, user-imported real packaging & brand visual pack (`silver-visual-pack/1`)
 * from gitignored local reference archives (`../reference/visual-2026-12-15/`).
 *
 * Output: `dist-local-visual-pack/silver-visual-pack.json` (gitignored).
 * NEVER commit generated packs or upstream copyrighted scans to the public repo.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const appRoot = resolve(__dirname, '..')
const repoRoot = resolve(appRoot, '..')
const refRoot = resolve(process.env.VISUAL_REF_DIR || join(repoRoot, 'reference', 'visual-2026-12-15'))
const catalogPath = resolve(appRoot, 'assets', 'catalog-v3.db')
const outDir = resolve(appRoot, 'dist-local-visual-pack')
const outFile = join(outDir, 'silver-visual-pack.json')

if (!existsSync(refRoot)) {
  console.error(`Reference directory not found: ${refRoot}`)
  console.error('Place your local visual reference archive there or set VISUAL_REF_DIR.')
  process.exit(1)
}
if (!existsSync(catalogPath)) {
  console.error(`Catalog DB not found: ${catalogPath}`)
  process.exit(1)
}

const magickBin = (() => {
  for (const bin of ['/opt/homebrew/bin/magick', '/usr/local/bin/magick', 'magick']) {
    try {
      execFileSync(bin, ['-version'], { stdio: 'ignore' })
      return bin
    } catch {
      // try next
    }
  }
  console.error('ImageMagick (`magick`) is required to build the local visual pack.')
  process.exit(1)
})()

const tmp = mkdtempSync(join(tmpdir(), 'silver-vpack-'))

function runMagick(args) {
  return execFileSync(magickBin, args, { maxBuffer: 12 * 1024 * 1024 })
}

function fileToDataUri(filePath, mime) {
  const b64 = readFileSync(filePath).toString('base64')
  return `data:${mime};base64,${b64}`
}

function getDimensions(filePath) {
  const out = runMagick(['identify', '-format', '%w %h', filePath]).toString('utf8').trim()
  const [w, h] = out.split(/\s+/).map(Number)
  return { w, h }
}

// Explicit per-UUID orientation fixes for inverted flatbed scans in the local FPA archive
const FPA_ROTATE_180 = new Set([
  '0b11ba38c9a34f58a2f13d696b05637f', // HARMAN Phoenix 200 120 (scanned upside down)
])
const FPA_FRONT_ROW_OVERRIDE = {
  '0e16f7ae50164c658acd22b8d62e52aa': 0, // Shanghai GP3 100 127 (Row 0 is upright front)
}

/**
 * Smartly splits an unfolded FPA film box die-cut net scan into front, end, leftEnd, top, and back faces.
 * Detects the two vertical spine creases via edge projection, slices the 4 horizontal box panels,
 * and picks the printed end-flap row (highest side-flap ink contrast) as the hero upright front face.
 */
function cropFpaBoxNet(srcPath, stem, uuid = '') {
  const trimmed = join(tmp, `${stem}_trim.jpg`)
  const preArgs = [srcPath]
  if (FPA_ROTATE_180.has(uuid)) preArgs.push('-rotate', '180')
  preArgs.push('-fuzz', '9%', '-trim', '+repage', '-quality', '92', trimmed)
  runMagick(preArgs)
  const { w, h } = getDimensions(trimmed)
  if (!w || !h || w < 80 || h < 80) return null

  // 1. Sample 80x80 grayscale + Sobel vertical-edge map in one fast pass
  const W = 80
  const H = 80
  const grayRaw = runMagick([
    trimmed,
    '-colorspace',
    'Gray',
    '-resize',
    `${W}x${H}!`,
    '-depth',
    '8',
    'gray:-',
  ])
  if (grayRaw.length < W * H) return null

  const lum = (x, y) => grayRaw[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))]

  // Find true vertical body bounds [topY..botY] excluding tiny top/bottom glue tabs
  // A glue tab row has very narrow non-white span or sits in the top/bottom 9%
  const rowDarkSpan = []
  for (let y = 0; y < H; y++) {
    let minX = W
    let maxX = -1
    for (let x = 0; x < W; x++) {
      if (lum(x, y) < 244) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
      }
    }
    rowDarkSpan.push(maxX >= minX ? maxX - minX + 1 : 0)
  }
  const maxDarkSpan = Math.max(...rowDarkSpan)
  // Trim top/bottom tiny glue flaps (<52% width) only at the extreme top/bottom 12%
  let bodyY0 = 0
  while (bodyY0 < Math.floor(H * 0.14) && rowDarkSpan[bodyY0] < maxDarkSpan * 0.56) bodyY0++
  let bodyY1 = H - 1
  while (bodyY1 > Math.floor(H * 0.86) && rowDarkSpan[bodyY1] < maxDarkSpan * 0.56) bodyY1--
  if (bodyY1 - bodyY0 < H * 0.55) {
    bodyY0 = 0
    bodyY1 = H - 1
  }

  // 2. Detect left & right vertical fold creases [cx0, cx1] via horizontal gradient sum
  // In standard 135/120 nets, left crease is in [18%..36%] and right crease is in [64%..82%]
  const colEdge = new Float64Array(W)
  for (let x = 2; x < W - 2; x++) {
    let sum = 0
    for (let y = bodyY0; y <= bodyY1; y++) {
      sum += Math.abs(lum(x + 1, y) - lum(x - 1, y))
    }
    colEdge[x] = sum
  }
  const argmaxRange = (arr, a, b) => {
    let bestI = a
    let bestV = -1
    for (let i = a; i <= b; i++) {
      if (arr[i] > bestV) {
        bestV = arr[i]
        bestI = i
      }
    }
    return bestI
  }
  const cx0 = argmaxRange(colEdge, Math.floor(W * 0.19), Math.floor(W * 0.35))
  const cx1 = argmaxRange(colEdge, Math.floor(W * 0.65), Math.floor(W * 0.82))

  // 3. Divide [bodyY0..bodyY1] into 4 horizontal panels (with fine crease snapping around 25/50/75%)
  const rowEdge = new Float64Array(H)
  for (let y = bodyY0 + 2; y < bodyY1 - 2; y++) {
    let sum = 0
    for (let x = cx0 + 2; x < cx1 - 2; x++) {
      sum += Math.abs(lum(x, y + 1) - lum(x, y - 1))
    }
    rowEdge[y] = sum
  }
  const bodyH = bodyY1 - bodyY0
  const cuts = [bodyY0]
  for (const frac of [0.25, 0.5, 0.75]) {
    const guess = Math.round(bodyY0 + bodyH * frac)
    const win = Math.max(2, Math.round(bodyH * 0.05))
    cuts.push(argmaxRange(rowEdge, Math.max(bodyY0 + 3, guess - win), Math.min(bodyY1 - 3, guess + win)))
  }
  cuts.push(bodyY1)

  // 4. Score each of the 4 panels by side-flap ink energy (printed end flaps have strong ink/contrast,
  //    whereas top/bottom dust flaps are plain or blank white!)
  const panelScores = [0, 1, 2, 3].map((idx) => {
    const py0 = cuts[idx] + 1
    const py1 = cuts[idx + 1] - 1
    let dark = 0
    let variance = 0
    let samples = 0
    for (let y = py0; y <= py1; y++) {
      // Sample left flap [2..cx0-2] and right flap [cx1+2..W-3]
      for (let x = 2; x < cx0 - 2; x++) {
        const v = lum(x, y)
        if (v < 220) dark++
        variance += Math.abs(v - lum(x + 1, y))
        samples++
      }
      for (let x = cx1 + 2; x < W - 2; x++) {
        const v = lum(x, y)
        if (v < 220) dark++
        variance += Math.abs(v - lum(x - 1, y))
        samples++
      }
    }
    const darkRatio = samples ? dark / samples : 0
    const edgeAvg = samples ? variance / samples : 0
    // Slight preference for rows 1 & 2 (most standard upright nets put front on row 1 or 2)
    const posBias = idx === 1 ? 1.18 : idx === 2 ? 1.1 : 1.0
    return (darkRatio * 60 + edgeAvg) * posBias
  })

  let frontIdx = 1
  if (uuid && Object.prototype.hasOwnProperty.call(FPA_FRONT_ROW_OVERRIDE, uuid)) {
    frontIdx = FPA_FRONT_ROW_OVERRIDE[uuid]
  } else {
    let bestScore = -1
    for (let i = 0; i < 4; i++) {
      if (panelScores[i] > bestScore) {
        bestScore = panelScores[i]
        frontIdx = i
      }
    }
  }

  const toPxX = (gx) => Math.max(0, Math.min(w, Math.round((gx / W) * w)))
  const toPxY = (gy) => Math.max(0, Math.min(h, Math.round((gy / H) * h)))

  const cropFace = (px0, py0, px1, py1, faceName, maxW = 360, rotateDeg = 0) => {
    const cw = Math.max(1, px1 - px0)
    const ch = Math.max(1, py1 - py0)
    if (cw < 24 || ch < 24) return undefined
    const ix = Math.round(cw * 0.025)
    const iy = Math.round(ch * 0.025)
    const fx = px0 + ix
    const fy = py0 + iy
    const fw = Math.max(16, cw - ix * 2)
    const fh = Math.max(16, ch - iy * 2)
    const out = join(tmp, `${stem}_${faceName}.jpg`)
    const args = [trimmed, '-crop', `${fw}x${fh}+${fx}+${fy}`, '+repage']
    if (rotateDeg) args.push('-rotate', String(rotateDeg))
    args.push('-resize', `${maxW}x${maxW}>`, '-strip', '-quality', '80', out)
    runMagick(args)
    return fileToDataUri(out, 'image/jpeg')
  }

  const xL = toPxX(cx0)
  const xR = toPxX(cx1)
  const yF0 = toPxY(cuts[frontIdx])
  const yF1 = toPxY(cuts[frontIdx + 1])

  const faces = { sourceKind: 'net' }
  faces.front = cropFace(xL, yF0, xR, yF1, 'front', 380)

  // Right and left end flaps on the same row as front
  if (w - xR > w * 0.12) faces.end = cropFace(xR, yF0, w, yF1, 'end', 240)
  if (xL > w * 0.12) faces.leftEnd = cropFace(0, yF0, xL, yF1, 'left', 240)
  if (!faces.end && faces.leftEnd) faces.end = faces.leftEnd

  // Top & back faces from adjacent rows in the central column
  // If frontIdx is 0 or 1: top = frontIdx - 1 (if exists), back = frontIdx + 1
  // If frontIdx is 2 or 3: top = frontIdx + 1 (if exists), back = frontIdx - 1 (rotated 180° for upright reading)
  const topIdx = frontIdx <= 1 ? (frontIdx > 0 ? frontIdx - 1 : 2) : frontIdx < 3 ? frontIdx + 1 : 1
  const backIdx = frontIdx <= 1 ? frontIdx + 1 : frontIdx - 1

  if (topIdx >= 0 && topIdx <= 3 && topIdx !== frontIdx) {
    faces.top = cropFace(xL, toPxY(cuts[topIdx]), xR, toPxY(cuts[topIdx + 1]), 'top', 320)
  }
  if (backIdx >= 0 && backIdx <= 3 && backIdx !== frontIdx) {
    faces.back = cropFace(xL, toPxY(cuts[backIdx]), xR, toPxY(cuts[backIdx + 1]), 'back', 340)
  }

  return faces.front ? faces : null
}

function encodePhoto(srcPath, stem, maxW = 360) {
  const out = join(tmp, `${stem}_photo.jpg`)
  runMagick([srcPath, '-fuzz', '6%', '-trim', '+repage', '-resize', `${maxW}x${maxW}>`, '-strip', '-quality', '80', out])
  return fileToDataUri(out, 'image/jpeg')
}

function encodeBrandLogo(srcPath, stem) {
  const out = join(tmp, `logo_${stem}.png`)
  let input = srcPath
  if (srcPath.toLowerCase().endsWith('.svg')) {
    const svg = readFileSync(srcPath, 'utf8')
      .replace(/currentColor/g, '#161b18')
      .replace(/fill="white"/gi, 'fill="#161b18"')
      .replace(/fill="#fff(?:fff)?"/gi, 'fill="#161b18"')
    const patched = join(tmp, `logo_${stem}.svg`)
    writeFileSync(patched, svg, 'utf8')
    input = patched
  }
  runMagick([
    '-background',
    'none',
    input,
    '-trim',
    '+repage',
    '-resize',
    '220x88>',
    '-strip',
    `png:${out}`,
  ])
  return fileToDataUri(out, 'image/png')
}

// Explicit curated Dxdatabase photo fallbacks for formal films without a linked FPA net
const DX_FILM_MAP = {
  F001: 'CinestyleVision3-250D.jpg',
  F003: 'ILfordPanF2018.jpg',
  F004: 'FomapanR100.jpg',
  F005: 'AdoxScala160.jpg',
  F006: 'AdoxCMS20II.jpg',
  F007: 'IlfordXP2super2018.jpg',
  F008: 'OrwoUN54.jpg',
  F009: 'KodakVision2383.jpg',
  F010: 'Kodak2238.jpg',
  F011: 'Ektachrome100D-Roll.jpg',
  'film-gp3-220': 'ShanghaiGP3-100.jpg',
  'film-gp3-bw400': 'ShanghaiGP3-400.jpg',
  'fuji05-fujichrome-64t-type-ii': 'Fujichrome64T-RTP2.jpg',
  'fuji05-fujichrome-astia-100f': 'FujiAstia100F.jpg',
  'fuji05-fujichrome-provia-100f': 'Provia100F.jpg',
  'fuji05-fujichrome-provia-400f': 'Provia400F-RHPIII.jpg',
  'fuji05-fujichrome-sensia-100': 'FujichromeSensia100RA.jpg',
  'fuji05-fujichrome-sensia-200': 'FujiSensia200.jpg',
  'fuji05-fujichrome-sensia-400': 'FujichromeSensiaII400.jpg',
  'fuji05-fujichrome-velvia-100': 'FujiVelvia100.jpg',
  'fuji05-fujichrome-velvia-100f': 'FujiVelvia100F.jpg',
  'fuji05-fujicolor-npl-160': 'FujicolorNPL160.jpg',
  'fuji05-fujicolor-press-400': 'FujiPress400.jpg',
  'fuji05-fujicolor-press-800': 'FujiPress800.jpg',
  'fuji05-fujicolor-pro-160c': 'FujiPro160C.jpg',
  'fuji05-fujicolor-pro-160s': 'FujiPro160S.jpg',
  'fuji05-fujicolor-pro-400h': 'FujiPro400H.jpg',
  'fuji05-fujicolor-pro-800z': 'FujicolorPro800Z.jpg',
  'fuji05-fujicolor-superia-100': 'FujicolorSuperia100.jpg',
  'fuji05-fujicolor-superia-1600': 'FujiSuperia1600.jpg',
  'fuji05-fujicolor-superia-200': 'FujiSuperia200generic.jpg',
  'fuji05-fujicolor-superia-reala': 'FujiSuperiaReala100.jpg',
  'fuji05-fujicolor-superia-x-tra-400': 'FujiSuperiaXtra400.jpg',
  'fuji05-fujicolor-superia-x-tra-800': 'FujiSuperiaXtra800.jpg',
  'fuji05-fujicolor-true-definition-400': 'FujiTrueDefinition.jpg',
  'fuji05-neopan-100-acros': 'Acros100.jpg',
  'fuji05-neopan-1600-professional': 'FujiNeopan1600Pro.jpg',
  'fuji05-neopan-400-professional': 'FujiNeopan400.jpg',
  'film-konica-gx3200': 'KonicaGX3200.jpg',
  'film-konica-impresa50': 'KonicaImpresa50.jpg',
  'film-konica-ir750': 'KonicaIR750.jpg',
  'film-reala-500d': 'FujiReala8592.jpg',
  'film-reala-ace': 'FujiRealaAce.jpg',
  'film-sakura-natural': 'SakuraColorFirst.jpg',
  'film-velvia-rvp50': 'Velvia50RVP.jpg',
}

// Direct FPA UUID preference for formal films that have crisp FPA box nets
const FPA_FILM_MAP = {
  'pdf-hp5': 'ddf9b76e633f43718144af7dcb89efad',
  'film-gold-200': 'e7fb9bd0f50c401dbf51f7c858167d4b',
  'fuji05-fujichrome-velvia-50': '1974745503d74dcc9b73e13fb4a3a73a',
  'film-velvia-rvp50': '1974745503d74dcc9b73e13fb4a3a73a',
  'film-konica-ir750': '25b1c5f73455417384b6ef1a78b06b0e',
  F012: '0d9fee6b29f445f089acde3247d1f619',
  'film-gp3-127': '0e16f7ae50164c658acd22b8d62e52aa',
}

const catDb = new DatabaseSync(catalogPath, { readOnly: true })
const resDb = new DatabaseSync(join(refRoot, 'research.sqlite'), { readOnly: true })

try {
  const scansByUuid = new Map()
  for (const row of resDb.prepare('SELECT uuid, preview FROM scan WHERE preview IS NOT NULL').all()) {
    const abs = join(refRoot, row.preview)
    if (existsSync(abs)) scansByUuid.set(row.uuid, abs)
  }

  const filmsOut = {}
  const brandsOut = {}

  // 1. All 13 real brand logos from research.sqlite
  for (const row of resDb.prepare('SELECT id, mark_path FROM brand WHERE mark_path IS NOT NULL').all()) {
    const abs = join(refRoot, row.mark_path)
    if (!existsSync(abs)) continue
    try {
      brandsOut[row.id.toLowerCase()] = encodeBrandLogo(abs, row.id)
    } catch (err) {
      console.warn(`Skip brand logo ${row.id}:`, err.message)
    }
  }

  // 2. All packaging entries in catalog-v3.db matched to FPA unfolded box nets
  const pkgRows = catDb
    .prepare(`SELECT id, title FROM entry WHERE kind = 'source' AND tags LIKE '%"包装"%' ORDER BY id`)
    .all()
  const pkgTexturesCache = new Map()
  for (const row of pkgRows) {
    const scanPath = scansByUuid.get(row.id)
    if (!scanPath) continue
    try {
      const faces = cropFpaBoxNet(scanPath, `pkg_${row.id.slice(0, 8)}`, row.id)
      if (faces) {
        filmsOut[row.id] = faces
        pkgTexturesCache.set(row.id, faces)
      }
    } catch (err) {
      console.warn(`Skip packaging ${row.id}:`, err.message)
    }
  }

  // 3. All 53 formal films: prefer linked/curated FPA net -> fallback to Dxdatabase photo
  const filmRows = catDb.prepare(`SELECT id, title, links FROM entry WHERE kind = 'film' ORDER BY id`).all()
  let fpaFilmHits = 0
  let dxFilmHits = 0
  for (const row of filmRows) {
    const links = row.links ? JSON.parse(row.links) : []
    const preferredUuid =
      FPA_FILM_MAP[row.id] ||
      links.map((l) => l.id).find((lid) => pkgTexturesCache.has(lid) || scansByUuid.has(lid))

    if (preferredUuid) {
      let faces = pkgTexturesCache.get(preferredUuid)
      if (!faces && scansByUuid.has(preferredUuid)) {
        try {
          faces = cropFpaBoxNet(scansByUuid.get(preferredUuid), `film_${row.id}`, preferredUuid)
        } catch {
          faces = null
        }
      }
      if (faces) {
        filmsOut[row.id] = faces
        fpaFilmHits++
        continue
      }
    }

    const dxName = DX_FILM_MAP[row.id]
    if (dxName) {
      const dxPath = join(refRoot, 'Images', dxName)
      if (existsSync(dxPath)) {
        try {
          filmsOut[row.id] = {
            front: encodePhoto(dxPath, `dx_${row.id}`, 320),
            sourceKind: 'photo',
          }
          dxFilmHits++
        } catch (err) {
          console.warn(`Skip dx photo ${row.id}:`, err.message)
        }
      }
    }
  }

  const pack = {
    schema: 'silver-visual-pack/1',
    version: '1.0.0-local',
    generatedAt: new Date().toISOString(),
    note: 'Local personal reference visual pack generated from local reference archive. Do not redistribute.',
    films: filmsOut,
    brands: brandsOut,
  }

  mkdirSync(outDir, { recursive: true })
  const json = JSON.stringify(pack)
  writeFileSync(outFile, json, 'utf8')
  const mb = (Buffer.byteLength(json) / (1024 * 1024)).toFixed(2)
  console.log(`Built local visual pack -> ${outFile} (${mb} MiB)`)
  console.log(
    `  Films: ${fpaFilmHits + dxFilmHits}/${filmRows.length} (${fpaFilmHits} FPA multi-face nets + ${dxFilmHits} Dxdatabase photos)`,
  )
  console.log(`  Packaging: ${pkgTexturesCache.size}/${pkgRows.length}`)
  console.log(`  Brands: ${Object.keys(brandsOut).length} logos`)
} finally {
  catDb.close()
  resDb.close()
  rmSync(tmp, { recursive: true, force: true })
}
