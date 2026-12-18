import React, { useState, useRef, useEffect } from 'react'
import { Linking, Platform, Pressable, View, Text } from 'react-native'
import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import { Cpu, Database, HardDrive, Image as ImageIcon, Volume2 } from 'lucide-react-native'
import appConfig from '../../app.json'
import { edition } from '../edition'
import { type Journal } from '../storage'
import { type Catalog } from '../catalog'
import {
  bundledCatalogSpec,
  installDataPack,
  resetToBundledCatalog,
  type ActiveCatalogSpec,
  type DownloadStage,
} from '../catalog/ota'
import {
  checkGitHubUpdates,
  GITHUB_RELEASES_WEB,
  type UpdateCheckResult,
} from '../catalog/updates'
import { useVisualPack } from '../catalog/visualPack'
import { VoiceCheck, type VoiceMode } from '../runtime'
import {
  DEFAULT_BUDGET,
  saveProfile,
  deleteCredential,
  probe,
  type ProviderProfile,
  type ProviderCapabilityReport,
  type Budget,
} from '../planner'
import { NARRATION_TONES, type NarrationTone } from '../planner/narration'
import { description } from '../planner/profile'
import { Body, Page, Fold, Btn, Field, Choice, C, style as s, Link } from './kit'
import { FONT, PALETTE, TYPE } from './theme'

const titles = {
  turns: '模型轮数',
  tools: '工具次数',
  deadlineSeconds: '总截止时间（秒）',
  requestSeconds: '单次超时（秒）',
  toolSeconds: '工具超时（秒）',
  outputTokens: '单次输出 token',
  totalTokens: '任务总 token',
  retries: '重试次数（0–2）',
}
const tests = {
  connection: '连接与鉴权',
  tool_roundtrip: '工具往返',
  native_tool_schema: '原生工具约束',
  native_output_schema: '原生结构化输出',
  application_validation: '本地草稿校验',
}
const statuses = { passed: '通过', failed: '失败', not_tested: '未测', unsupported: '不支持' }
const voices: Record<VoiceMode, string> = { essential: '仅关键提醒', companion: '标准陪冲', explain: '详细讲解' }

async function exportJournal(j: Journal) {
  const name = 'silver-' + Date.now() + '.json',
    body = j.exportData()
  if (Platform.OS === 'web') {
    const a = document.createElement('a')
    const url = URL.createObjectURL(new Blob([body], { type: 'application/json' }))
    a.href = url
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  } else {
    const file = new File(Paths.cache, name)
    file.create()
    file.write(body)
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' })
  }
}

function SettingsCard({
  icon,
  kicker,
  title,
  children,
}: {
  icon: React.ReactNode
  kicker: string
  title: string
  children: React.ReactNode
}) {
  return (
    <View
      style={{
        backgroundColor: PALETTE.card,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: PALETTE.border,
        padding: 15,
        gap: 13,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          paddingBottom: 9,
          borderBottomWidth: 1,
          borderBottomColor: PALETTE.border,
        }}
      >
        <View
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            backgroundColor: PALETTE.well,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {icon}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={TYPE.kicker}>{kicker}</Text>
          <Text style={TYPE.sectionTitle}>{title}</Text>
        </View>
      </View>
      {children}
    </View>
  )
}

function SegmentedRow<T extends string>({
  label,
  hint,
  value,
  options,
  onChange,
  testID,
}: {
  label: string
  hint?: string
  value: T
  options: Array<{ key: T; label: string }>
  onChange: (next: T) => void
  testID?: string
}) {
  return (
    <View testID={testID} style={{ gap: 6 }}>
      <View style={{ gap: 2 }}>
        <Text style={{ fontSize: 13.5, fontWeight: '700', color: PALETTE.ink }}>{label}</Text>
        {!!hint && <Text style={TYPE.caption}>{hint}</Text>}
      </View>
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: PALETTE.well,
          padding: 3,
          borderRadius: 10,
          gap: 3,
        }}
      >
        {options.map((opt) => {
          const active = opt.key === value
          return (
            <Pressable
              key={opt.key}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              onPress={() => onChange(opt.key)}
              style={{
                flex: 1,
                minHeight: 37,
                borderRadius: 8,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 6,
                backgroundColor: active ? PALETTE.card : 'transparent',
                borderWidth: active ? 1 : 0,
                borderColor: PALETTE.border,
              }}
            >
              <Text
                style={{
                  fontFamily: FONT.sans,
                  fontSize: 12.5,
                  fontWeight: active ? '700' : '600',
                  color: active ? PALETTE.ink : PALETTE.hint,
                }}
                numberOfLines={1}
              >
                {opt.label}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

export function Settings({
  j,
  catalog,
  catalogSpec = bundledCatalogSpec(),
  onCatalogChange,
  back,
}: {
  j: Journal
  catalog: Catalog
  catalogSpec?: ActiveCatalogSpec
  onCatalogChange?: (next: ActiveCatalogSpec) => void
  back: () => void
}) {
  const appVersion = appConfig.expo.version
  const activeManifest = catalogSpec.manifest
  const [config, update] = useState(() => j.read('provider') ?? {})
  const [mode, voice] = useState<VoiceMode>(j.read('prefs')?.mode ?? 'companion')
  const [narrationTone, setNarrationTone] = useState<NarrationTone>(
    j.read('prefs')?.narrationTone ?? 'technician',
  )
  const [strictLab, setStrictLab] = useState<boolean>(Boolean(j.read('prefs')?.strictLab))
  const p = config.profile
  const [name, N] = useState(p?.display_name ?? '个人服务'),
    [url, U] = useState(p?.base_url ?? ''),
    [model, M] = useState(p?.model_id ?? ''),
    [key, K] = useState('')
  const [responses, R] = useState(p?.protocol === 'openai_responses'),
    [local, L] = useState(p?.transport_mode === 'trusted_local'),
    [auth, A] = useState(p?.auth_mode !== 'none')
  const [max, X] = useState(p?.provider_options.chat_token_field === 'max_tokens')
  const [budget, B] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(p?.budget_policy ?? DEFAULT_BUDGET).map(([k, v]) => [k, String(v)])),
  )
  const [busy, W] = useState(false),
    [testing, setTesting] = useState(false),
    [message, Z] = useState(''),
    [dirty, F] = useState(!p),
    [exp, EX] = useState(''),
    [importText, setImportText] = useState(''),
    [importMsg, setImportMsg] = useState(''),
    [checkingUpdates, setCheckingUpdates] = useState(false),
    [updateResult, setUpdateResult] = useState<UpdateCheckResult | null>(null),
    [updateErr, setUpdateErr] = useState(''),
    [downloadStage, setDownloadStage] = useState<DownloadStage | null>(null),
    [otaMsg, setOtaMsg] = useState(''),
    [vpackUrl, setVpackUrl] = useState('')
  const vpack = useVisualPack()
  const abort = useRef<AbortController | null>(null)
  const updateAbort = useRef<AbortController | null>(null)
  const fileInput = useRef<HTMLInputElement | null>(null)
  const vpackFileInput = useRef<HTMLInputElement | null>(null)
  useEffect(
    () => () => {
      abort.current?.abort()
      updateAbort.current?.abort()
    },
    [],
  )
  async function handleCheckUpdates() {
    if (checkingUpdates || downloadStage) return
    const ctrl = (updateAbort.current = new AbortController())
    setCheckingUpdates(true)
    setUpdateErr('')
    setOtaMsg('')
    try {
      const res = await checkGitHubUpdates({
        currentAppVersion: appVersion,
        currentManifest: activeManifest,
        signal: ctrl.signal,
      })
      if (!ctrl.signal.aborted) setUpdateResult(res)
    } catch (e) {
      if (!ctrl.signal.aborted) {
        setUpdateErr(e instanceof Error ? e.message : '检查更新失败，请确认网络可用')
      }
    } finally {
      setCheckingUpdates(false)
      updateAbort.current = null
    }
  }
  async function handleInstallDataPack() {
    const pack = updateResult?.dataPack
    if (!pack || downloadStage) return
    setUpdateErr('')
    setOtaMsg('')
    try {
      const next = await installDataPack(pack, setDownloadStage)
      setOtaMsg(`数据包 ${pack.releaseTag} 已校验并切换生效。`)
      onCatalogChange?.(next)
    } catch (e) {
      setUpdateErr(e instanceof Error ? e.message : '数据包下载或校验失败')
    } finally {
      setDownloadStage(null)
    }
  }
  function handleResetCatalog() {
    const bundled = resetToBundledCatalog()
    setOtaMsg('已恢复应用内置资料库。')
    onCatalogChange?.(bundled)
  }
  function runImport(raw: string) {
    try {
      const { imported, skipped } = j.importData(raw)
      setImportMsg('导入完成：新增或更新 ' + imported + ' 条，跳过相同记录 ' + skipped + ' 条。')
      setImportText('')
    } catch (e) {
      setImportMsg(e instanceof Error ? e.message : '导入失败，请确认文件为银盐手册导出的 JSON')
    }
  }
  const touch = (fn: (x: string) => void) => (x: string) => {
    fn(x)
    F(true)
    Z('')
  }
  function set(profile?: ProviderProfile, report?: ProviderCapabilityReport) {
    const next = { profile, report }
    j.put('provider', next)
    update(next)
  }
  async function handle(op: 'test' | 'save' | 'delete') {
    if (busy) return
    W(true)
    Z('')
    try {
      if (op === 'save') {
        const data = await saveProfile(
          {
            display_name: name,
            base_url: url,
            model_id: model,
            protocol: responses ? 'openai_responses' : 'chat_completions',
            transport_mode: local ? 'trusted_local' : 'public_https',
            auth_mode: auth ? 'bearer_secret' : 'none',
            budget_policy: Object.fromEntries(
              Object.entries(budget).map(([k, v]) => [k, Number(v)]),
            ) as Budget,
            provider_options: { chat_token_field: max ? 'max_tokens' : 'max_completion_tokens' },
          },
          key,
          p,
          (profile) => set(profile),
        )
        U(data.base_url)
        F(false)
        Z('配置已保存。检测会发送合成请求。')
      } else if (op === 'delete' && p) {
        await deleteCredential(p)
        set()
        F(true)
        Z('已移除本机凭据及关联配置')
      } else if (op === 'test' && p) {
        const ctrl = (abort.current = new AbortController())
        setTesting(true)
        const report = await probe(p, ctrl.signal)
        if (!ctrl.signal.aborted) set({ ...p, capability_report_id: report.report_id }, report)
      }
    } catch (e) {
      Z(description(e))
    } finally {
      K('')
      W(false)
      setTesting(false)
      abort.current = null
    }
  }
  const report = config.report
  const providerBadge = !p
    ? '未配置 · 离线可用'
    : report?.connection === 'passed'
      ? p.model_id
      : '已填待检'
  const providerBadgeTone = !p ? 'muted' : report?.connection === 'passed' ? 'ok' : 'warn'

  return (
    <Page title="设置" back={back}>
      {/* Card 1: Darkroom & Voice Preferences */}
      <SettingsCard
        icon={<Volume2 size={15} color={PALETTE.ink} />}
        kicker="DARKROOM & VOICE"
        title="暗房与语音偏好"
      >
        <SegmentedRow
          label="计时播报详略"
          hint="控制冲洗过程中语音提醒的频率与详细程度"
          value={mode}
          options={(Object.keys(voices) as VoiceMode[]).map((k) => ({ key: k, label: voices[k] }))}
          onChange={(m) => {
            const cur = j.read('prefs') ?? { mode: 'companion' as const, stars: [] as string[] }
            j.put('prefs', { ...cur, mode: m })
            voice(m)
          }}
        />
        <SegmentedRow
          label="默认陪冲旁白口吻"
          hint={NARRATION_TONES[narrationTone].desc}
          value={narrationTone}
          options={(Object.keys(NARRATION_TONES) as NarrationTone[]).map((k) => ({
            key: k,
            label: NARRATION_TONES[k].label,
          }))}
          onChange={(tone) => {
            const cur = j.read('prefs') ?? { mode: 'companion' as const, stars: [] as string[] }
            j.put('prefs', { ...cur, narrationTone: tone })
            setNarrationTone(tone)
          }}
        />
        <SegmentedRow
          label="工艺手稿启动方式"
          hint={
            strictLab
              ? '启动前逐项校验设备容积、药液批次与完整审阅记录'
              : '核对好每浴时长与温度即可一键加载定时器（设备与药液为可选记录）'
          }
          value={strictLab ? 'strict' : 'quick'}
          options={[
            { key: 'quick', label: '暗房快启（推荐）' },
            { key: 'strict', label: '严格实验室校验' },
          ]}
          onChange={(v) => {
            const next = v === 'strict'
            const cur = j.read('prefs') ?? { mode: 'companion' as const, stars: [] as string[] }
            j.put('prefs', { ...cur, strictLab: next })
            setStrictLab(next)
          }}
        />
        <Fold title="本机语音播报与口令检测">
          <VoiceCheck tone="light" />
        </Fold>
      </SettingsCard>

      {/* Card 2: Visual Packaging Appearance */}
      <SettingsCard
        icon={<ImageIcon size={15} color={PALETTE.ink} />}
        kicker="VISUAL PACKAGING"
        title="外观与外盒展示"
      >
        <SegmentedRow
          testID="settings-visual-mode-choice"
          label="胶片外盒与品牌图样"
          hint="已导入的本地实拍图包会保留在手机内，可随时一键切换回矢量盒标"
          value={vpack.mode}
          options={[
            { key: 'vector', label: '矢量盒标（内置）' },
            { key: 'photo', label: '实拍外盒（本地图包）' },
          ]}
          onChange={(m) => vpack.setMode(m)}
        />
        <View
          testID="settings-visual-pack-status"
          style={{
            backgroundColor: PALETTE.paperWarm,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: PALETTE.border,
            padding: 11,
            gap: 4,
          }}
        >
          <Text style={{ fontSize: 13.5, fontWeight: '700', color: PALETTE.ink }}>
            {vpack.effectiveMode === 'photo' && vpack.summary
              ? `实拍外盒已启用 · ${vpack.summary.filmCount} 款胶片 / ${vpack.summary.packagingCount} 件包装`
              : vpack.hasPack && vpack.summary
                ? '当前显示内置矢量盒标（实拍图包已缓存，可随时切回）'
                : `当前显示内置矢量盒标与 ${activeManifest.sections.brand} 家品牌标识`}
          </Text>
          <Text style={TYPE.caption}>
            {vpack.summary
              ? `本机实拍图包 v${vpack.summary.version} · 含 ${vpack.summary.brandCount} 个品牌原标`
              : '如需在 3D 纸盒和胶卷架上覆盖实拍外盒图，可导入本地生成的图包文件'}
          </Text>
        </View>
        {Platform.OS === 'web' && (
          <input
            ref={vpackFileInput}
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (!file) return
              void file.text().then((txt) => vpack.importFromJsonText(txt)).catch(() => {})
            }}
          />
        )}
        <Btn
          muted
          disabled={vpack.busy}
          label={
            vpack.busy
              ? '正在载入实拍图包…'
              : vpack.hasPack
                ? '替换本地实拍图包'
                : '导入本地实拍图包'
          }
          action={() => {
            if (Platform.OS === 'web') {
              vpackFileInput.current?.click()
            } else {
              void vpack.importFromFile().catch(() => {})
            }
          }}
        />
        <Fold title="通过局域网链接拉取或管理缓存">
          <Body muted>可在电脑端构建实拍图包后，经由局域网地址拉取到手机。</Body>
          <Field
            label="图包地址"
            hint="http://192.168.1.x:8080/silver-visual-pack.json"
            value={vpackUrl}
            change={setVpackUrl}
          />
          <Btn
            muted
            disabled={vpack.busy || !vpackUrl.trim()}
            label="拉取并载入图包"
            action={() => {
              void vpack.importFromUrl(vpackUrl).catch(() => {})
            }}
          />
          {vpack.hasPack && (
            <Btn muted disabled={vpack.busy} label="清除本机实拍图包缓存" action={vpack.clearPack} />
          )}
        </Fold>
        {!!vpack.status && <Body css={{ color: C.green }}>{vpack.status}</Body>}
        {!!vpack.error && <Body css={{ color: C.accent }}>{vpack.error}</Body>}
      </SettingsCard>

      {/* Card 3: App Updates & Offline Catalog */}
      <SettingsCard
        icon={<Database size={15} color={PALETTE.ink} />}
        kicker="CATALOG & UPDATES"
        title={edition.channel === 'play' ? 'Google Play 与离线资料库' : '应用更新与离线资料库'}
      >
        <View
          testID="settings-catalog-manifest"
          style={{
            flexDirection: 'row',
            gap: 8,
          }}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: PALETTE.paperWarm,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: PALETTE.border,
              padding: 10,
              gap: 3,
            }}
          >
            <Text style={TYPE.kicker}>应用版本</Text>
            <Text style={{ fontFamily: FONT.mono, fontSize: 16, fontWeight: '800', color: PALETTE.ink }}>
              v{appVersion}
            </Text>
          </View>
          <View
            style={{
              flex: 1.7,
              backgroundColor: PALETTE.paperWarm,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: PALETTE.border,
              padding: 10,
              gap: 3,
            }}
          >
            <Text style={TYPE.kicker}>
              离线资料库 v{activeManifest.version}
              {catalogSpec.source === 'ota' ? ' · OTA' : ' · 内置'}
            </Text>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: PALETTE.ink }}>
              {activeManifest.counts.film} 胶片 · {activeManifest.sections.story} 故事 ·{' '}
              {activeManifest.sections.packaging} 包装
            </Text>
          </View>
        </View>
        <Btn
          muted
          disabled={checkingUpdates || !!downloadStage}
          label={
            checkingUpdates
              ? '正在检查更新…'
              : edition.channel === 'play'
                ? '检查离线资料更新'
                : '检查 GitHub 新版本与资料数据包'
          }
          action={() => {
            void handleCheckUpdates()
          }}
        />
        {!!updateErr && <Body css={{ color: C.accent }}>{updateErr}</Body>}
        {!!otaMsg && <Body css={{ color: C.green }}>{otaMsg}</Body>}
        {downloadStage && (
          <View testID="settings-ota-progress" style={s.box}>
            <Body>
              {downloadStage.stage === 'downloading'
                ? `正在下载数据包… ${Math.min(
                    100,
                    Math.round((downloadStage.received / Math.max(1, downloadStage.total)) * 100),
                  )}%`
                : downloadStage.stage === 'verifying'
                  ? '正在校验 SHA-256 与 SQLite 文件头…'
                  : '正在切换离线资料库…'}
            </Body>
          </View>
        )}
        {updateResult && (
          <View
            testID="settings-update-result"
            style={{
              backgroundColor: PALETTE.paperWarm,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: PALETTE.border,
              padding: 12,
              gap: 10,
            }}
          >
            {edition.channel === 'play' ? (
              <Body muted>应用版本由 Google Play 更新。</Body>
            ) : (
              <View style={{ gap: 4 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: PALETTE.ink }}>
                  {updateResult.app?.hasUpdate
                    ? `发现新版应用 · v${updateResult.app.version}`
                    : `应用已是最新版（v${appVersion}）`}
                </Text>
                {updateResult.app?.hasUpdate && updateResult.app.apkUrl && (
                  <>
                    <Body muted>
                      {updateResult.app.apkName}（{(updateResult.app.apkBytes / (1024 * 1024)).toFixed(1)}{' '}
                      MiB）
                    </Body>
                    <Btn
                      label="下载新版 Android APK"
                      action={() => {
                        void Linking.openURL(updateResult.app!.apkUrl!)
                      }}
                    />
                  </>
                )}
              </View>
            )}
            <View style={[s.divider, { paddingTop: 10, gap: 6 }]}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: PALETTE.ink }}>
                {!updateResult.dataPack
                  ? '尚未发布独立资料数据包'
                  : updateResult.dataPack.hasUpdate
                    ? `发现新版资料数据包 · ${updateResult.dataPack.releaseTag}`
                    : `离线资料库已是最新（${updateResult.dataPack.releaseTag}）`}
              </Text>
              {updateResult.dataPack && <Body muted>{updateResult.dataPack.summary}</Body>}
              {updateResult.dataPack?.hasUpdate &&
                (Platform.OS === 'web' ? (
                  <Link title="前往 GitHub 下载数据包" url={updateResult.dataPack.htmlUrl} />
                ) : (
                  <Btn
                    disabled={!!downloadStage}
                    label="下载并切换最新数据包"
                    action={() => {
                      void handleInstallDataPack()
                    }}
                  />
                ))}
            </View>
            {edition.channel === 'community' && (
              <Link title="查看全部 GitHub 发布记录" url={GITHUB_RELEASES_WEB} />
            )}
          </View>
        )}
        <Fold title="资料库明细、署名与重置">
          <Text style={TYPE.caption}>
            收录 {activeManifest.counts.film} 款胶片专题、{activeManifest.sections.story} 篇故事、
            {activeManifest.sections.brand} 个品牌、{activeManifest.sections.packaging} 件包装档案与{' '}
            {activeManifest.counts.raw} 条历史目录（{(activeManifest.bytes / (1024 * 1024)).toFixed(2)} MiB）
          </Text>
          {catalogSpec.source === 'ota' && (
            <Btn muted disabled={!!downloadStage} label="恢复应用内置资料库" action={handleResetCatalog} />
          )}
          <Body muted>{catalog.attribution().replace(/^#+ /gm, '')}</Body>
          <Link title="Dxdatabase" url="https://github.com/dxdatabase/Open-source-film-database" />
          <Link title="CC BY-SA 4.0" url="https://creativecommons.org/licenses/by-sa/4.0/" />
        </Fold>
      </SettingsCard>

      {/* Card 4: Personal Backup & Optional AI Model */}
      <SettingsCard
        icon={<HardDrive size={15} color={PALETTE.ink} />}
        kicker="DATA & AI"
        title="个人档案与 AI 服务"
      >
        <View style={{ gap: 8 }}>
          <Text style={TYPE.caption}>
            所有胶卷记录、工艺手稿与冲后档案均保存在本机；导出 JSON 不含外部模型凭据。
          </Text>
          <Btn
            muted
            label="导出个人档案备份（JSON）"
            action={() =>
              exportJournal(j)
                .then(() => EX('已生成导出文件，请妥善保存'))
                .catch(() => EX('导出未完成'))
            }
          />
          {!!exp && <Body css={{ color: C.green }}>{exp}</Body>}
        </View>

        <Fold title="从 JSON 备份恢复个人档案">
          <Body muted>仅恢复档案与常用预设，不导入外部模型凭据。已有不可变历史记录若冲突将自动中止。</Body>
          {Platform.OS === 'web' && (
            <>
              <input
                ref={fileInput}
                type="file"
                accept="application/json,.json"
                style={{ display: 'none' }}
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  if (!file) return
                  void file.text().then(runImport, () => setImportMsg('无法读取所选文件'))
                }}
              />
              <Btn muted label="选择档案 JSON 文件导入" action={() => fileInput.current?.click()} />
            </>
          )}
          <Field
            label="粘贴导出的 JSON 内容"
            hint='{"schema":"silver-notes/1",...}'
            value={importText}
            change={setImportText}
            multi
            maxLength={500000}
          />
          <Btn
            muted
            disabled={!importText.trim()}
            label="校验并导入 JSON"
            action={() => runImport(importText)}
          />
          {!!importMsg && <Body>{importMsg}</Body>}
        </Fold>

        <Fold
          title="个人 AI 模型服务"
          badge={providerBadge}
          badgeTone={providerBadgeTone}
        >
          <View style={[s.row, { gap: 6 }]}>
            <Cpu size={14} color={PALETTE.hint} />
            <Text style={[TYPE.caption, { flex: 1 }]}>
              浏览、手稿规划、离线旁白与计时均无需配置模型。如需 AI 定制陪冲旁白或辅助查证，可接入自己的 OpenAI 兼容接口。
            </Text>
          </View>
          <View pointerEvents={busy ? 'none' : 'auto'} style={s.stack}>
            <Choice
              value={responses ? 'Responses' : 'Chat Completions'}
              options={['Chat Completions', 'Responses']}
              change={touch((v) => R(v === 'Responses'))}
            />
            <Field label="服务名称" value={name} change={touch(N)} />
            <Field label="API 地址" hint="https://…/v1" value={url} change={touch(U)} />
            <Field label="模型名称" hint="服务提供的模型 ID" value={model} change={touch(M)} />
            <Choice
              value={local ? '可信局域网' : '公网 HTTPS'}
              options={['公网 HTTPS', '可信局域网']}
              change={touch((v) => {
                L(v === '可信局域网')
                A(true)
              })}
            />
            {local && (
              <>
                <Body css={{ color: C.accent }}>
                  仅限明确授权的私网或回环 IPv4。HTTP 明文可能被系统拦截，请勿传送敏感内容。当前目的地址{' '}
                  {url.split('?')[0].split('@').at(-1)}
                </Body>
                <Choice
                  options={['使用凭据', '无鉴权']}
                  value={auth ? '使用凭据' : '无鉴权'}
                  change={touch((v) => A(v === '使用凭据'))}
                />
              </>
            )}
            {auth && (
              <Field
                secret
                label="个人凭据"
                value={key}
                change={touch(K)}
                hint={p?.credential_ref ? '已设置，留空可沿用原端点凭据' : '仅发送至上面指定的服务'}
              />
            )}
            <Fold title="超时与预算">
              {!responses && (
                <Choice
                  value={max ? 'max_tokens' : 'max_completion_tokens'}
                  options={['max_completion_tokens', 'max_tokens']}
                  change={touch((v) => X(v === 'max_tokens'))}
                />
              )}
              {Object.entries(titles).map(([k, label]) => (
                <Field
                  key={k}
                  label={label}
                  value={budget[k]}
                  keyboard="numeric"
                  change={touch((v) => B({ ...budget, [k]: v }))}
                />
              ))}
              <Body muted>预算按用量或估算值控制，不等同于服务方账单上限。</Body>
            </Fold>
            <Btn label="保存服务配置" action={() => handle('save')} />
          </View>
          {!!message && <Body>{message}</Body>}
          {p && (
            <>
              <Body muted>
                {dirty
                  ? '修改后请先保存并重新检测。'
                  : '测试会发起多次小型合成请求，可能计费。仅文本成功时无法自动规划。'}
              </Body>
              <Btn
                muted
                disabled={!testing && (dirty || busy)}
                label={testing ? '取消检测' : '检测连接与能力'}
                action={() => (testing ? abort.current?.abort() : handle('test'))}
              />
              {!dirty && report && (
                <View style={s.box}>
                  {(Object.keys(tests) as (keyof typeof tests)[]).map((k) => (
                    <View key={k} style={s.spread}>
                      <Body>{tests[k]}</Body>
                      <Text style={{ color: report[k] === 'passed' ? C.green : C.accent }}>
                        {statuses[report[k]]}
                      </Text>
                    </View>
                  ))}
                  <Body muted>
                    {new Date(report.tested_at).toLocaleString()}　{report.probe_method}
                  </Body>
                  {[...report.limitations, ...report.errors].map((x, i) => (
                    <Body key={i} muted>
                      {x}
                    </Body>
                  ))}
                </View>
              )}
              <Fold title="移除凭据">
                <Btn muted disabled={busy} label="删除本机凭据和连接配置" action={() => handle('delete')} />
              </Fold>
            </>
          )}
        </Fold>
      </SettingsCard>
    </Page>
  )
}
