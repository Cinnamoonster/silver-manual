import React, { useState, useRef, useEffect } from 'react'
import { Platform, View, Text } from 'react-native'
import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import { type Journal } from '../storage'
import { type Catalog } from '../catalog'
import { CATALOG_MANIFEST } from '../catalog/active'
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
export function Settings({ j, catalog, back }: { j: Journal; catalog: Catalog; back: () => void }) {
  const [config, update] = useState(() => j.read('provider') ?? {})
  const [mode, voice] = useState<VoiceMode>(j.read('prefs')?.mode ?? 'companion')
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
    [importMsg, setImportMsg] = useState('')
  const abort = useRef<AbortController | null>(null)
  const fileInput = useRef<HTMLInputElement | null>(null)
  useEffect(() => () => abort.current?.abort(), [])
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
      <H>语音与提示</H>
      <Choice
        value={voices[mode]}
        options={Object.values(voices)}
        change={(v) => {
          const m = (Object.keys(voices) as VoiceMode[]).find((x) => voices[x] === v)!
          j.put('prefs', { stars: j.read('prefs')?.stars ?? [], mode: m })
          voice(m)
        }}
      />
      <VoiceCheck />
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
      <Fold title="资料版本与署名">
        <View testID="settings-catalog-manifest" style={[s.box, { gap: 6 }]}>
          <Text style={[s.body, { fontWeight: '700' }]}>
            离线资料库 · v{CATALOG_MANIFEST.version}
          </Text>
          <Body muted>
            收录 {CATALOG_MANIFEST.counts.film} 款胶片专题、{CATALOG_MANIFEST.sections.story} 篇故事、
            {CATALOG_MANIFEST.sections.brand} 个品牌、{CATALOG_MANIFEST.sections.packaging} 件包装档案与{' '}
            {CATALOG_MANIFEST.counts.raw} 条历史目录
          </Body>
          <Text style={[s.meta, { letterSpacing: 0 }]}>
            {CATALOG_MANIFEST.databaseName} · {(CATALOG_MANIFEST.bytes / (1024 * 1024)).toFixed(2)} MiB
          </Text>
        </View>
        <Body>{catalog.attribution().replace(/^#+ /gm, '')}</Body>
        <Link title="Dxdatabase" url="https://github.com/dxdatabase/Open-source-film-database" />
        <Link title="CC BY-SA 4.0" url="https://creativecommons.org/licenses/by-sa/4.0/" />
      </Fold>
    </Page>
  )
}
