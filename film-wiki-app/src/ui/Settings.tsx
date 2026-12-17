import React, { useState, useRef, useEffect } from 'react'
import { Linking, Platform, View, Text } from 'react-native'
import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import appConfig from '../../app.json'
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
import { Body, H, Page, Fold, Btn, Field, Choice, C, style as s, Link } from './kit'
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
const voices: Record<VoiceMode, string> = { essential: '必要提醒', companion: '陪冲', explain: '讲解' }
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
  return (
    <Page title="设置" back={back}>
      <H>语音与暗房偏好</H>
      <Choice
        value={voices[mode]}
        options={Object.values(voices)}
        change={(v) => {
          const m = (Object.keys(voices) as VoiceMode[]).find((x) => voices[x] === v)!
          const cur = j.read('prefs') ?? { mode: 'companion' as const, stars: [] as string[] }
          j.put('prefs', { ...cur, mode: m })
          voice(m)
        }}
      />
      <Body muted>默认陪冲旁白风格（工艺手稿页可随时按卷切换）</Body>
      <Choice
        value={NARRATION_TONES[narrationTone].label}
        options={(Object.keys(NARRATION_TONES) as NarrationTone[]).map((k) => NARRATION_TONES[k].label)}
        change={(label) => {
          const tone = (Object.keys(NARRATION_TONES) as NarrationTone[]).find(
            (k) => NARRATION_TONES[k].label === label,
          )!
          const cur = j.read('prefs') ?? { mode: 'companion' as const, stars: [] as string[] }
          j.put('prefs', { ...cur, narrationTone: tone })
          setNarrationTone(tone)
        }}
      />
      <Body muted>工艺手稿启动定时器的校验方式</Body>
      <Choice
        value={strictLab ? '严格实验室校验' : '暗房快启（默认）'}
        options={['暗房快启（默认）', '严格实验室校验']}
        change={(v) => {
          const next = v === '严格实验室校验'
          const cur = j.read('prefs') ?? { mode: 'companion' as const, stars: [] as string[] }
          j.put('prefs', { ...cur, strictLab: next })
          setStrictLab(next)
        }}
      />
      <VoiceCheck />
      <H>外观与包装展示</H>
      <Body muted>
        自由切换全量原创矢量盒标（内置）或本地实拍外盒图包（覆盖 3D 可旋转纸盒、胶卷架与品牌标识）。已导入图包会保留在本机，随时可切回矢量模式。
      </Body>
      <View testID="settings-visual-mode-choice">
        <Choice
          value={vpack.mode === 'photo' ? '实拍外盒（图包）' : '矢量盒标（内置）'}
          options={['矢量盒标（内置）', '实拍外盒（图包）']}
          change={(v) => {
            vpack.setMode(v === '实拍外盒（图包）' ? 'photo' : 'vector')
          }}
        />
      </View>
      <View testID="settings-visual-pack-status" style={[s.box, { gap: 6 }]}>
        <Text style={[s.body, { fontWeight: '700' }]}>
          {vpack.effectiveMode === 'photo' && vpack.summary
            ? `当前生效：实拍外盒 · ${vpack.summary.filmCount} 款胶片 · ${vpack.summary.packagingCount} 件包装 · ${vpack.summary.brandCount} 个品牌`
            : vpack.hasPack && vpack.summary
              ? `当前生效：原创矢量盒标（本机已缓存图包，可随时切回实拍）`
              : vpack.mode === 'photo'
                ? '尚未导入本地实拍图包（当前暂以矢量盒标展示）'
                : `当前生效：原创矢量盒标与 ${activeManifest.sections.brand} 家品牌标识`}
        </Text>
        <Text style={[s.meta, { letterSpacing: 0 }]}>
          {vpack.summary
            ? `本机图包 v${vpack.summary.version} · ${vpack.summary.filmCount} 款胶片 / ${vpack.summary.packagingCount} 件包装 / ${vpack.summary.brandCount} 个品牌`
            : '请先在下方导入本地生成的 silver-visual-pack.json 图包'}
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
            ? '正在载入图包…'
            : vpack.hasPack
              ? '重新导入 / 替换本地图包 JSON'
              : '选择本地图包 JSON 导入'
        }
        action={() => {
          if (Platform.OS === 'web') {
            vpackFileInput.current?.click()
          } else {
            void vpack.importFromFile().catch(() => {})
          }
        }}
      />
      <Fold title="从局域网或链接拉取图包">
        <Body muted>可在电脑运行图包构建脚本后通过局域网 HTTP 或个人地址拉取至手机。</Body>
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
      </Fold>
      {vpack.hasPack && (
        <Fold title="删除本机缓存的实拍图包">
          <Body muted>清除已解包到本机的实拍图片缓存并恢复矢量模式，不影响个人冲洗记录。</Body>
          <Btn muted disabled={vpack.busy} label="删除本机图包缓存" action={vpack.clearPack} />
        </Fold>
      )}
      {!!vpack.status && <Body css={{ color: C.green }}>{vpack.status}</Body>}
      {!!vpack.error && <Body css={{ color: C.accent }}>{vpack.error}</Body>}
      <H>本地档案</H>
      <Body muted>导出含私人备注、胶卷、预设、实验版本、计划、事件和结果，不含模型凭据与收藏。图片仅保留本机路径。</Body>
      <Btn
        muted
        label="导出个人档案 JSON"
        action={() =>
          exportJournal(j)
            .then(() => EX('已生成导出文件，请妥善保存'))
            .catch(() => EX('导出未完成'))
        }
      />
      {!!exp && <Body css={{ color: C.green }}>{exp}</Body>}
      <Fold title="从 JSON 恢复个人档案">
        <Body muted>仅恢复档案与常用预设，不导入外部模型凭据或设置。已有不可变历史记录若冲突将自动中止。</Body>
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
      <H>模型服务</H>
      <Body muted>
        浏览、录卷、手工配方和计时可离线使用。
        {Platform.OS === 'web'
          ? '网页预览凭据仅在内存，刷新后须重填。'
          : '个人凭据仅保存在本机系统安全存储。'}
      </Body>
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
      <H>应用更新与资料数据包</H>
      <Body muted>
        当前应用 v{appVersion} ·{' '}
        {catalogSpec.source === 'ota'
          ? `已下载数据包 v${activeManifest.version}${catalogSpec.releaseTag ? ' (' + catalogSpec.releaseTag + ')' : ''}`
          : `内置资料库 v${activeManifest.version}`}
        （{activeManifest.counts.film} 胶片专题 · {activeManifest.sections.story} 篇故事 ·{' '}
        {activeManifest.sections.packaging} 件包装档案）
      </Body>
      <Btn
        muted
        disabled={checkingUpdates || !!downloadStage}
        label={checkingUpdates ? '正在检查 GitHub 更新…' : '检查 GitHub 更新与数据包'}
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
        <View testID="settings-update-result" style={[s.box, { gap: 10 }]}>
          <View style={{ gap: 4 }}>
            <Text style={[s.body, { fontWeight: '700' }]}>
              {updateResult.app?.hasUpdate
                ? `发现新版应用 · v${updateResult.app.version}`
                : `应用已是最新版（v${appVersion}）`}
            </Text>
            {updateResult.app?.hasUpdate && updateResult.app.apkUrl && (
              <>
                <Body muted>
                  {updateResult.app.apkName}（
                  {(updateResult.app.apkBytes / (1024 * 1024)).toFixed(1)} MiB）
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
          <View style={[s.divider, { paddingTop: 10, gap: 6 }]}>
            <Text style={[s.body, { fontWeight: '700' }]}>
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
          <Link title="查看全部 GitHub 发布记录" url={GITHUB_RELEASES_WEB} />
        </View>
      )}
      {catalogSpec.source === 'ota' && (
        <Fold title="恢复内置资料库">
          <Body muted>移除已下载的数据包，回退至安装包自带的离线资料库。个人记录不受影响。</Body>
          <Btn muted disabled={!!downloadStage} label="恢复内置资料库" action={handleResetCatalog} />
        </Fold>
      )}
      <Fold title="资料版本与署名">
        <View testID="settings-catalog-manifest" style={[s.box, { gap: 6 }]}>
          <Text style={[s.body, { fontWeight: '700' }]}>
            离线资料库 · v{activeManifest.version}
            {catalogSpec.source === 'ota' ? '（已更新数据包）' : '（内置）'}
          </Text>
          <Body muted>
            收录 {activeManifest.counts.film} 款胶片专题、{activeManifest.sections.story} 篇故事、
            {activeManifest.sections.brand} 个品牌、{activeManifest.sections.packaging} 件包装档案与{' '}
            {activeManifest.counts.raw} 条历史目录
          </Body>
          <Text style={[s.meta, { letterSpacing: 0 }]}>
            {catalogSpec.databaseName} · {(activeManifest.bytes / (1024 * 1024)).toFixed(2)} MiB
          </Text>
        </View>
        <Body>{catalog.attribution().replace(/^#+ /gm, '')}</Body>
        <Link title="Dxdatabase" url="https://github.com/dxdatabase/Open-source-film-database" />
        <Link title="CC BY-SA 4.0" url="https://creativecommons.org/licenses/by-sa/4.0/" />
      </Fold>
    </Page>
  )
}
