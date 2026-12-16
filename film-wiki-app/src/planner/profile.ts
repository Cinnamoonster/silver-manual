import { z } from 'zod'
import { hash, uid } from '../domain'
import { load, put, remove } from './platform'

export const DEFAULT_BUDGET = Object.freeze({
  turns: 8,
  tools: 16,
  deadlineSeconds: 120,
  requestSeconds: 30,
  toolSeconds: 5,
  outputTokens: 4096,
  totalTokens: 40000,
  retries: 2,
})
const int = (max: number, min = 1) => z.number().int().min(min).max(max)
const budget = z.strictObject({
  turns: int(20),
  tools: int(64),
  deadlineSeconds: int(600),
  requestSeconds: int(180),
  toolSeconds: int(15),
  outputTokens: int(16384, 64),
  totalTokens: int(250000, 256),
  retries: int(2, 0),
})
export type Budget = z.infer<typeof budget>
const label = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[^\x00-\x1f\x7f]+$/)
const settings = z.strictObject({
  display_name: label,
  protocol: z.enum(['chat_completions', 'openai_responses']),
  base_url: z.string().trim().max(500),
  model_id: label,
  auth_mode: z.enum(['bearer_secret', 'none']),
  transport_mode: z.enum(['public_https', 'trusted_local']),
  budget_policy: budget,
  provider_options: z
    .strictObject({ chat_token_field: z.enum(['max_tokens', 'max_completion_tokens']) })
    .default({ chat_token_field: 'max_completion_tokens' }),
})
type Settings = z.input<typeof settings>
const hex = z.string().regex(/^[0-9a-f]{64}$/)
const refSchema = z.string().regex(/^filmwiki\.[a-zA-Z0-9-]{1,100}$/)
const profileSchema = settings.extend({
  provider_profile_id: label,
  configuration_fingerprint: hex,
  credential_ref: refSchema.nullable(),
  trusted_local_scope: z.strictObject({ origin: label }).nullable(),
  created_at: label,
  updated_at: label,
  capability_report_id: label.nullable(),
})
export type ProviderProfile = z.infer<typeof profileSchema>
// Short local test tokens commonly match URL segments or protocol field names.
export function shouldScanCredential(mode: Settings['transport_mode'], token: string) {
  return mode === 'public_https' || token.length >= 8
}

export class PlannerError extends Error {
  constructor(
    message: string,
    readonly retryMs?: number,
    readonly status?: number,
  ) {
    super(message)
  }
}
export const description = (e: unknown) =>
  e instanceof PlannerError ? e.message : '请求未完成，请检查配置或响应格式'

/** Use a strict URL subset to agree across RN, web, iOS and Android parsers. No DNS in LAN mode. */
function endpoint(s: Settings) {
  const parts = /^(https?):\/\/([a-zA-Z0-9.-]+)(?::([1-9]\d{0,4}))?((?:\/[a-zA-Z0-9_.~-]+)*)\/?$/.exec(
    s.base_url,
  )
  if (!parts || Number(parts[3]) > 65535 || parts[4].split('/').some((x) => x === '.' || x === '..')) {
    throw new PlannerError('请填写完整 API 地址，移除查询参数、账号和密钥')
  }
  const [, scheme, raw, port, path] = parts
  const host = raw.toLowerCase()
  const local = s.transport_mode === 'trusted_local'
  if (local) {
    const ipv4 = host.split('.')
    const [a, b] = ipv4.map(Number)
    if (
      ipv4.length !== 4 ||
      !ipv4.every((p) => String(+p) === p && Number.isInteger(+p) && +p >= 0 && +p <= 255) ||
      !(a === 10 || a === 127 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31))
    ) {
      throw new PlannerError('可信本地服务只接受内网或回环 IPv4 地址')
    }
  } else if (
    scheme !== 'https' ||
    s.auth_mode !== 'bearer_secret' ||
    !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host) ||
    /\.(?:local|internal|localhost|lan|home|arpa)$/.test(host)
  ) {
    throw new PlannerError('公网请使用 HTTPS 域名和个人凭据')
  }
  const origin = scheme + '://' + host + (port ? ':' + port : '')
  const suffix = s.protocol === 'chat_completions' ? '/chat/completions' : '/responses'
  if (path === suffix) return { url: origin + path, base: origin + path, scope: local ? { origin } : null }
  const base = origin + (path.endsWith(suffix) ? path.slice(0, -suffix.length) : path || '/v1')
  return { url: base + suffix, base, scope: local ? { origin } : null }
}
const fingerprint = (s: Settings, ref: string | null) =>
  hash([s.protocol, s.base_url, s.model_id, s.auth_mode, s.transport_mode, s.provider_options, ref])

export function verifyProfile(data: unknown): ProviderProfile {
  const parsed = profileSchema.safeParse(data)
  if (!parsed.success) throw new PlannerError('配置不完整，请重新保存')
  const p = parsed.data
  const e = endpoint(p)
  if (
    e.base !== p.base_url ||
    e.scope?.origin !== p.trusted_local_scope?.origin ||
    (p.auth_mode === 'none') !== (p.credential_ref === null) ||
    fingerprint(p, p.credential_ref) !== p.configuration_fingerprint
  )
    throw new PlannerError('配置已变化，请重新保存并检测')
  return p
}

export async function deleteCredential(profile: ProviderProfile) {
  if (profile.credential_ref) {
    try {
      await remove(refSchema.parse(profile.credential_ref))
    } catch {
      throw new PlannerError('凭据删除失败，请解锁设备后重试')
    }
  }
}

export async function saveProfile(
  input: Settings,
  key: string,
  old?: ProviderProfile,
  persist?: (p: ProviderProfile) => void,
): Promise<ProviderProfile> {
  const parsed = settings.safeParse(input)
  if (!parsed.success) throw new PlannerError('请检查服务名称、模型和预算上限')
  const s = parsed.data
  const e = endpoint(s)
  s.base_url = e.base
  const secret = key.trim()
  const current = old?.credential_ref ? await storedKey(old) : null
  const fields = [
    input.base_url,
    s.base_url,
    s.display_name,
    s.model_id,
    s.transport_mode,
    s.auth_mode,
    s.protocol,
    s.provider_options.chat_token_field,
  ]
  const inFields = (token: string, mode: Settings['transport_mode']) =>
    shouldScanCredential(mode, token) && fields.some((field) => field.includes(token))
  if (
    (secret && (!/^[!-~]{1,1500}$/.test(secret) || inFields(secret, s.transport_mode))) ||
    (old && current && inFields(current, old.transport_mode)) ||
    /sk-[\w-]{16,}/i.test(JSON.stringify(s))
  ) {
    throw new PlannerError('凭据只能单独填写，请检查输入')
  }
  let ref: string | null = null
  if (s.auth_mode === 'bearer_secret') {
    if (secret) {
      ref = 'filmwiki.' + uid()
      try {
        await put(ref, JSON.stringify({ target: hash(e.url), secret }))
      } catch {
        throw new PlannerError('无法保存凭据，请解锁设备后重试')
      }
    } else if (current && old?.credential_ref && destination(old) === e.url) {
      ref = old.credential_ref
    } else throw new PlannerError('首次使用或端点变更后请重新填写凭据')
  } else if (secret) throw new PlannerError('无鉴权模式请清空凭据')
  const time = new Date().toISOString()
  const next: ProviderProfile = {
    ...s,
    provider_profile_id: old?.provider_profile_id || uid(),
    created_at: old?.created_at || time,
    updated_at: time,
    credential_ref: ref,
    trusted_local_scope: e.scope,
    capability_report_id: null,
    configuration_fingerprint: fingerprint(s, ref),
  }
  try {
    await persist?.(next)
  } catch {
    if (ref && old?.credential_ref !== ref) await deleteCredential(next)
    throw new PlannerError('设置写入失败，原配置已保留')
  }
  if (old?.credential_ref && old.credential_ref !== ref) {
    try {
      await deleteCredential(old)
    } catch {
      // The database already points at next. Never invalidate the new reference.
      throw new PlannerError('新配置已保存，旧凭据清理失败')
    }
  }
  return next
}
export function destination(p: ProviderProfile) {
  return endpoint(verifyProfile(p)).url
}
async function storedKey(p: ProviderProfile): Promise<string | null> {
  const url = destination(p)
  if (!p.credential_ref) return null
  try {
    const raw = await load(p.credential_ref)
    if (raw === null) return null
    const saved = JSON.parse(raw)
    if (saved?.target === hash(url) && typeof saved.secret === 'string' && saved.secret) return saved.secret
  } catch {
    /* Never propagate native storage errors or stored text. */
  }
  throw new PlannerError('此地址的凭据不可用，请重新输入')
}
export async function readKey(p: ProviderProfile): Promise<string | null> {
  const value = await storedKey(p)
  if (p.credential_ref && !value) throw new PlannerError('此地址的凭据不可用，请重新输入')
  return value
}
