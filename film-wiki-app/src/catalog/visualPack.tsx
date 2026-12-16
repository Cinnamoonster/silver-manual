import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { Platform } from 'react-native'
import { Directory, File, Paths } from 'expo-file-system'
import {
  parseVisualPack,
  resolveBrandLogo,
  resolveEffectiveVisualMode,
  resolveFilmTextures,
  summarizeVisualPack,
  validateVisualPackUrl,
  type BoxFaceTextures,
  type VisualDisplayMode,
  type VisualPackData,
  type VisualPackSummary,
} from './visualPackLogic'

export type {
  BoxFaceTextures,
  VisualDisplayMode,
  VisualPackData,
  VisualPackSummary,
} from './visualPackLogic'

type VisualPackAPI = {
  pack: VisualPackData | null
  hasPack: boolean
  summary: VisualPackSummary | null
  mode: VisualDisplayMode
  effectiveMode: VisualDisplayMode
  setMode: (next: VisualDisplayMode) => void
  busy: boolean
  status: string
  error: string
  importFromJsonText: (text: string) => Promise<VisualPackSummary>
  importFromFile: () => Promise<VisualPackSummary | null>
  importFromUrl: (url: string) => Promise<VisualPackSummary>
  clearPack: () => void
  texturesFor: (id: string, relatedIds?: readonly string[]) => BoxFaceTextures | undefined
  brandLogoFor: (id: string, title?: string) => string | undefined
}

const PACK_DIR_NAME = 'silver-visual-pack'
const PACK_INDEX_NAME = 'index.json'
const PACK_PREFS_NAME = 'prefs.json'
const WEB_MODE_KEY = 'silver-visual-display-mode'

function packDir() {
  return new Directory(Paths.document, PACK_DIR_NAME)
}

function indexFile() {
  return new File(packDir(), PACK_INDEX_NAME)
}

function prefsFile() {
  return new File(packDir(), PACK_PREFS_NAME)
}

function loadSavedMode(hasInitialPack: boolean): VisualDisplayMode {
  try {
    if (Platform.OS === 'web') {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(WEB_MODE_KEY) : null
      if (raw === 'vector' || raw === 'photo') return raw
      return hasInitialPack ? 'photo' : 'vector'
    }
    const f = prefsFile()
    if (f.exists) {
      const parsed = JSON.parse(f.textSync()) as { mode?: string }
      if (parsed.mode === 'vector' || parsed.mode === 'photo') return parsed.mode
    }
  } catch {
    // ignore preference read failure
  }
  return hasInitialPack ? 'photo' : 'vector'
}

function saveMode(mode: VisualDisplayMode) {
  try {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.setItem(WEB_MODE_KEY, mode)
      return
    }
    const dir = packDir()
    if (!dir.exists) dir.create({ idempotent: true, intermediates: true })
    const f = prefsFile()
    f.create({ overwrite: true })
    f.write(JSON.stringify({ mode }))
  } catch {
    // ignore preference write failure
  }
}

function decodeBase64ToBytes(b64: string): Uint8Array {
  const clean = b64.replace(/\s+/g, '')
  if (typeof globalThis.atob === 'function') {
    const bin = globalThis.atob(clean)
    const out = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
    return out
  }
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  const lookup = new Uint8Array(256).fill(255)
  for (let i = 0; i < alphabet.length; i++) lookup[alphabet.charCodeAt(i)] = i
  const len = clean.length
  let padding = 0
  if (clean.endsWith('==')) padding = 2
  else if (clean.endsWith('=')) padding = 1
  const out = new Uint8Array(((len * 3) >> 2) - padding)
  let p = 0
  for (let i = 0; i < len; i += 4) {
    const a = lookup[clean.charCodeAt(i)]
    const b = lookup[clean.charCodeAt(i + 1)]
    const c = lookup[clean.charCodeAt(i + 2)]
    const d = lookup[clean.charCodeAt(i + 3)]
    const triple = (a << 18) | (b << 12) | ((c & 63) << 6) | (d & 63)
    if (p < out.length) out[p++] = (triple >> 16) & 255
    if (p < out.length) out[p++] = (triple >> 8) & 255
    if (p < out.length) out[p++] = triple & 255
  }
  return out
}

function persistPackNative(parsed: VisualPackData): VisualPackData {
  const dir = packDir()
  try {
    if (dir.exists) dir.delete()
  } catch {
    // ignore stale cleanup failure
  }
  dir.create({ idempotent: true, intermediates: true })

  const writeImage = (stem: string, uri: string): string => {
    if (uri.startsWith('file://')) return uri
    const match = uri.match(/^data:image\/(jpeg|jpg|png|webp);base64,([\s\S]+)$/i)
    if (!match) return uri
    const ext = match[1].toLowerCase() === 'png' ? 'png' : match[1].toLowerCase() === 'webp' ? 'webp' : 'jpg'
    const safeName = stem.replace(/[^a-z0-9_-]/gi, '_') + '.' + ext
    const file = new File(dir, safeName)
    file.create({ overwrite: true })
    file.write(decodeBase64ToBytes(match[2]))
    return file.uri
  }

  const films: Record<string, BoxFaceTextures> = {}
  for (const [id, faces] of Object.entries(parsed.films)) {
    const out: BoxFaceTextures = {}
    if (faces.front) out.front = writeImage(`f_${id}_front`, faces.front)
    if (faces.back) out.back = writeImage(`f_${id}_back`, faces.back)
    if (faces.end) out.end = writeImage(`f_${id}_end`, faces.end)
    if (faces.leftEnd) out.leftEnd = writeImage(`f_${id}_left`, faces.leftEnd)
    if (faces.top) out.top = writeImage(`f_${id}_top`, faces.top)
    if (faces.sourceKind) out.sourceKind = faces.sourceKind
    films[id] = out
  }

  const brands: Record<string, string> = {}
  for (const [id, uri] of Object.entries(parsed.brands)) {
    brands[id] = writeImage(`b_${id}`, uri)
  }

  const persisted: VisualPackData = {
    ...parsed,
    films,
    brands,
  }
  const idx = indexFile()
  idx.create({ overwrite: true })
  idx.write(JSON.stringify(persisted))
  return persisted
}

function loadSavedNativePack(): VisualPackData | null {
  if (Platform.OS === 'web') return null
  try {
    const idx = indexFile()
    if (!idx.exists) return null
    const raw = idx.textSync()
    return parseVisualPack(JSON.parse(raw))
  } catch {
    return null
  }
}

function removeNativePack() {
  if (Platform.OS === 'web') return
  try {
    const dir = packDir()
    if (dir.exists) dir.delete()
  } catch {
    // ignore
  }
}

const noopAsync = async () => {
  throw new Error('VisualPackProvider not mounted')
}

const VisualPackContext = createContext<VisualPackAPI>({
  pack: null,
  hasPack: false,
  summary: null,
  mode: 'vector',
  effectiveMode: 'vector',
  setMode: () => {},
  busy: false,
  status: '',
  error: '',
  importFromJsonText: noopAsync,
  importFromFile: async () => null,
  importFromUrl: noopAsync,
  clearPack: () => {},
  texturesFor: () => undefined,
  brandLogoFor: () => undefined,
})

export const useVisualPack = () => useContext(VisualPackContext)

export function VisualPackProvider({ children }: { children: React.ReactNode }) {
  const [pack, setPack] = useState<VisualPackData | null>(() => loadSavedNativePack())
  const [mode, setModeState] = useState<VisualDisplayMode>(() => loadSavedMode(Boolean(pack)))
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  const setMode = useCallback((next: VisualDisplayMode) => {
    setModeState(next)
    saveMode(next)
    setError('')
    setStatus(next === 'vector' ? '已切换至内置原创矢量盒标与品牌标识' : '')
  }, [])

  const installParsed = useCallback((parsed: VisualPackData): VisualPackSummary => {
    const active = Platform.OS === 'web' ? parsed : persistPackNative(parsed)
    const info = summarizeVisualPack(active)
    setPack(active)
    setModeState('photo')
    saveMode('photo')
    setError('')
    setStatus(`已载入并启用实拍图包：${info.filmCount} 款胶片 · ${info.packagingCount} 件包装 · ${info.brandCount} 个品牌`)
    return info
  }, [])

  const importFromJsonText = useCallback(
    async (text: string): Promise<VisualPackSummary> => {
      setBusy(true)
      setError('')
      setStatus('正在解析并载入图包…')
      try {
        const parsed = parseVisualPack(JSON.parse(text))
        return installParsed(parsed)
      } catch (e) {
        const msg = e instanceof Error ? e.message : '图包解析失败，请确认为银盐手册生成的 JSON 图包'
        setError(msg)
        setStatus('')
        throw new Error(msg)
      } finally {
        setBusy(false)
      }
    },
    [installParsed],
  )

  const importFromFile = useCallback(async (): Promise<VisualPackSummary | null> => {
    if (Platform.OS === 'web') return null
    setBusy(true)
    setError('')
    setStatus('正在选择本地图包…')
    try {
      const picked = await File.pickFileAsync({
        mimeTypes: ['application/json', 'text/plain', '*/*'],
      })
      if (picked.canceled || !picked.result) {
        setStatus('')
        return null
      }
      setStatus('正在解包并校验图片…')
      const text = await picked.result.text()
      const parsed = parseVisualPack(JSON.parse(text))
      return installParsed(parsed)
    } catch (e) {
      const msg = e instanceof Error ? e.message : '导入本地图包失败'
      setError(msg)
      setStatus('')
      throw new Error(msg)
    } finally {
      setBusy(false)
    }
  }, [installParsed])

  const importFromUrl = useCallback(
    async (rawUrl: string): Promise<VisualPackSummary> => {
      setBusy(true)
      setError('')
      setStatus('正在拉取图包…')
      try {
        const url = validateVisualPackUrl(rawUrl)
        const res = await fetch(url.toString())
        if (!res.ok) throw new Error(`拉取失败（HTTP ${res.status}）`)
        const text = await res.text()
        const parsed = parseVisualPack(JSON.parse(text))
        return installParsed(parsed)
      } catch (e) {
        const msg = e instanceof Error ? e.message : '无法从该地址拉取图包'
        setError(msg)
        setStatus('')
        throw new Error(msg)
      } finally {
        setBusy(false)
      }
    },
    [installParsed],
  )

  const clearPack = useCallback(() => {
    removeNativePack()
    setPack(null)
    setModeState('vector')
    saveMode('vector')
    setError('')
    setStatus('已移除本地实拍图包，当前显示原创矢量盒标')
  }, [])

  // Allow local dev/QA preview tools on Web to load a user-generated pack cleanly.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return
    const win = window as unknown as {
      __SILVER_LOAD_VISUAL_PACK__?: (raw: unknown) => VisualPackSummary
      __SILVER_SET_VISUAL_MODE__?: (m: VisualDisplayMode) => void
      __SILVER_CLEAR_VISUAL_PACK__?: () => void
    }
    win.__SILVER_LOAD_VISUAL_PACK__ = (raw: unknown) => installParsed(parseVisualPack(raw))
    win.__SILVER_SET_VISUAL_MODE__ = setMode
    win.__SILVER_CLEAR_VISUAL_PACK__ = clearPack
    return () => {
      delete win.__SILVER_LOAD_VISUAL_PACK__
      delete win.__SILVER_SET_VISUAL_MODE__
      delete win.__SILVER_CLEAR_VISUAL_PACK__
    }
  }, [clearPack, installParsed, setMode])

  const hasPack = Boolean(pack)
  const effectiveMode = resolveEffectiveVisualMode(mode, hasPack)
  const activePack = effectiveMode === 'photo' ? pack : null
  const summary = useMemo(() => (pack ? summarizeVisualPack(pack) : null), [pack])
  const texturesFor = useCallback(
    (id: string, relatedIds?: readonly string[]) => resolveFilmTextures(activePack, id, relatedIds),
    [activePack],
  )
  const brandLogoFor = useCallback(
    (id: string, title?: string) => resolveBrandLogo(activePack, id, title),
    [activePack],
  )

  const value = useMemo<VisualPackAPI>(
    () => ({
      pack,
      hasPack,
      summary,
      mode,
      effectiveMode,
      setMode,
      busy,
      status,
      error,
      importFromJsonText,
      importFromFile,
      importFromUrl,
      clearPack,
      texturesFor,
      brandLogoFor,
    }),
    [
      pack,
      hasPack,
      summary,
      mode,
      effectiveMode,
      setMode,
      busy,
      status,
      error,
      importFromJsonText,
      importFromFile,
      importFromUrl,
      clearPack,
      texturesFor,
      brandLogoFor,
    ],
  )

  return <VisualPackContext.Provider value={value}>{children}</VisualPackContext.Provider>
}
