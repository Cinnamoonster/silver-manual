import { z } from 'zod'
import { sha256 } from '@noble/hashes/sha256'
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils'

const id = z.string().regex(/^[a-zA-Z0-9._:/-]{1,128}$/)
const str = z.string().trim().min(1).max(600)
const list = <T extends z.ZodType>(item: T) => z.array(item).max(64)
const ids = list(id).refine((a) => a.length === new Set(a).size)
const obj = z.strictObject
let seq = 0
export const uid = () =>
  'f' + Date.now().toString(36) + '-' + (++seq).toString(36) + '-' + Math.random().toString(36).slice(2, 10)
function canonical(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(canonical)
  if (x && typeof x === 'object')
    return Object.fromEntries(
      Object.entries(x)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => [k, canonical(v)]),
    )
  return x
}
export const hash = (x: unknown) => bytesToHex(sha256(utf8ToBytes(JSON.stringify(canonical(x)))))
export const StepSchema = obj({
  step_id: id,
  name: str,
  bath: str,
  duration_s: z.number().int().positive().max(86400).nullable(),
  temperature_c: z.number().positive().max(100),
  temperature_point: str,
  start: z.enum(['fill_start', 'fill_end']),
  end: z.enum(['drain_start', 'drain_end']),
  completion: str,
  agitation: str,
  light: str,
  check: str,
  cues: list(obj({ at_s: z.number().int().nonnegative(), text: str })),
})
// Validation must not trim authored text before digest checks or restoration.
const unchanged = <T extends z.ZodType>(schema: T) =>
  z.custom<z.output<T>>((value) => schema.safeParse(value).success)
const archivedStep = unchanged(
  StepSchema.extend({ temperature_c: StepSchema.shape.temperature_c.nullable() }),
)
export type Step = z.infer<typeof archivedStep>

export type RecipeSkeletonStep = {
  name: string
  bath: string
  start: Step['start']
  end: Step['end']
  light: string
  completion: string
  agitation: string
  check: string
}
export type RecipeSkeleton = {
  id: string
  title: string
  summary: string
  steps: RecipeSkeletonStep[]
}
export function recipeSkeletons(): RecipeSkeleton[] {
  const step = (name: string, bath: string): RecipeSkeletonStep => ({
    name,
    bath,
    start: 'fill_start',
    end: 'drain_start',
    light: '保持罐体避光，按材料说明确认开罐条件',
    completion: '',
    agitation: '',
    check: '',
  })
  return [
    {
      id: 'bw-4bath',
      title: '黑白负片常规 4 浴',
      summary: '显影 / 停显 / 定影 / 水洗',
      steps: [step('显影', '显影液'), step('停显', '停显液'), step('定影', '定影液'), step('水洗', '水')],
    },
    {
      id: 'color-c41-4bath',
      title: '彩色负片 C-41 常规 4 浴',
      summary: '彩显 / 漂白定影 / 水洗 / 稳定',
      steps: [
        step('彩显', '彩显液'),
        step('漂白定影', '漂白定影液'),
        step('水洗', '水'),
        step('稳定', '稳定液'),
      ],
    },
  ]
}
const mode = z.enum(['documented', 'experimental'])
const recordId = z.string().regex(/\S/)
const rollSchema = obj({
  id: recordId,
  name: z.string(),
  format: z.string(),
  articleId: z.string(),
  version: z.number(),
  photo: z.string(),
  fields: z.record(z.string(), z.string()),
  updated: z.string(),
})
export type Roll = z.infer<typeof rollSchema>
const chemicalSchema = obj({
  id: recordId,
  name: z.string(),
  lot: z.string(),
  dilution: z.string(),
  prepared: z.string(),
  opened: z.string(),
  history: z.string(),
  volume_ml: z.number().nullable(),
})
export type Chemical = z.infer<typeof chemicalSchema>
const equipmentSchema = obj({
  id: recordId,
  name: z.string(),
  method: z.string(),
  minimum_ml: z.number().nullable(),
  capacity_ml: z.number().nullable(),
  control: z.string(),
})
export type Equipment = z.infer<typeof equipmentSchema>
const evidenceSchema = obj({
  id: recordId,
  source_id: z.string(),
  version: z.string(),
  locator: z.string(),
  excerpt: z.string(),
  conditions: z.string(),
  status: z.string(),
})
export type Evidence = z.infer<typeof evidenceSchema>

const recipeSchema = obj({
  id: recordId,
  title: z.string(),
  mode,
  author: z.string(),
  created_at: z.string(),
  version: z.number(),
  parent: z.string().nullable(),
  steps: z.array(archivedStep).max(32),
  goal: z.string(),
  polarity: z.string(),
  color: z.string(),
  material: z.string(),
  method: z.string(),
  process: z.string(),
  coverage: z.string(),
  provenance: z.string(),
})
export type Recipe = z.infer<typeof recipeSchema>
const field = z.enum(['temperature_c', 'duration_s'])
const goalSchema = (text: z.ZodString) => obj({ polarity: text, color: text, process: text, priority: text })
export const MissingSchema = obj({
  field_path: str,
  question: str,
  reason: str,
  blocking: z.boolean(),
  answer_type: str,
})
export const ProposalSchema = obj({
  physical_roll_ids: ids.refine((a) => a.length > 0),
  goal: goalSchema(str),
  recipe_mode: mode,
  recipe_version_id: id.nullable(),
  chemical_batch_ids: ids,
  equipment_profile_id: id.nullable(),
  known_facts: list(obj({ entity_id: id, field_path: str, assertion_ids: ids })),
  assumptions: list(obj({ assumption: str, field_path: str, basis: str.nullable(), confirmation: str })),
  missing_inputs: list(MissingSchema),
  candidate_recipe_versions: list(
    obj({
      recipe_version_id: id,
      matches: list(str),
      mismatches: list(str),
      limitations: list(str),
      assertion_ids: ids,
    }),
  ),
  proposed_changes: list(
    obj({
      step_id: id,
      field_path: field,
      original_value: z.number().nullable(),
      proposed_value: z.number().positive(),
      unit: z.enum(['s', '°C']),
      reason: str,
      basis_type: z.enum(['assertion', 'design_decision', 'calculation']),
      assertion_ids: ids,
      rule_version: id.nullable(),
    }),
  ),
  parameter_evidence: z.array(obj({ step_id: id, field_path: str, assertion_ids: ids })).max(384),
  calculations: list(
    obj({
      rule_id: z.literal('dilution-parts-v1'),
      total_ml: z.number().positive(),
      parts: z.number().positive(),
      water_parts: z.number().nonnegative(),
      output_ml: z.number().positive(),
      rounding: z.literal('0.01 ml'),
    }),
  ),
  tradeoffs: list(str),
  explanation: str,
})
export type ProposalPayload = z.infer<typeof ProposalSchema>
const snapshotSchema = obj({
  id: recordId,
  rolls: z.array(rollSchema),
  // A drill can snapshot an unfinished goal before any proposal is made.
  goal: goalSchema(z.string()),
  chemicals: z.array(chemicalSchema),
  equipment: equipmentSchema.nullable(),
  recipes: z.array(recipeSchema),
  assertions: z.array(evidenceSchema),
})
export type Snapshot = z.infer<typeof snapshotSchema>
const issueSchema = obj({
  code: id,
  field_path: str,
  severity: z.enum(['error', 'needs_input', 'warning', 'information']),
  message: z.string().min(1).max(1500),
  depends_on: list(str),
  remedy: str,
})
export type Issue = z.infer<typeof issueSchema>
const originSchema = obj({
  planner_session_id: z.string(),
  provider_profile_id: z.string().nullable(),
  model_id: z.string().nullable(),
})
export type Origin = z.infer<typeof originSchema>
export const ValidationReportSchema = obj({
  validation_id: id,
  validator_version: id,
  draft_revision: z.number().positive().int(),
  validated_at: z.iso.datetime(),
  input_fingerprint: z.string().regex(/^[0-9a-f]{64}$/),
  schema_result: z.boolean(),
  domain_result: z.boolean(),
  evidence_result: z.boolean(),
  readiness_result: z.boolean(),
  issues: z.array(issueSchema).max(512),
})
export type ValidationReport = z.infer<typeof ValidationReportSchema>
const draftSchema = originSchema.extend({
  plan_draft_id: recordId,
  revision: z.number(),
  input_snapshot_id: recordId,
  input_snapshot_hash: z.string(),
  proposal: unchanged(ProposalSchema),
  validation_report: unchanged(ValidationReportSchema),
  review_state: z.enum([
    'editing',
    'needs_information',
    'blocked',
    'ready_for_review',
    'selected',
    'superseded',
  ]),
  created_at: z.string(),
  updated_at: z.string(),
  supersedes_revision: z.number().nullable(),
})
export type PlanDraft = z.infer<typeof draftSchema>
export type ReviewState = PlanDraft['review_state']
const planSchema = obj({
  run_plan_id: recordId,
  status: z.literal('selected'),
  voice_template_version: z.string(),
  hash: z.string(),
  serialization: z.string(),
  selected_at: z.string(),
  kind: z.enum(['drill', 'experimental', 'documented']),
  title: z.string(),
  rolls: z.array(rollSchema),
  resolved_steps: z.array(archivedStep).min(1).max(32),
  input: snapshotSchema,
  review: draftSchema.nullable(),
})
export type RunPlan = z.infer<typeof planSchema>

const clockSchema = obj({ utc: z.number(), mono: z.number(), origin: z.string() })
const eventSchema = obj({
  id: recordId,
  session_id: recordId,
  plan_revision: z.number(),
  step_id: recordId,
  kind: z.enum([
    'fill_start',
    'fill_end',
    'drain_start',
    'drain_end',
    'start',
    'correction',
    'recovery',
    'abort',
    'note',
    'mode',
    'mute',
    'quiet',
    'display',
    'temperature',
    'audio',
    'alarm',
    'cue',
    'target',
    'interrupt',
  ]),
  occurred_at: clockSchema,
  received_at: clockSchema,
  persisted_at: z.number(),
  origin: z.enum(['touch', 'voice', 'retrospective', 'platform', 'local']),
  uncertainty: z.string().nullable(),
  text: z.string(),
  idempotency_key: z.string(),
  expected_state_version: z.number(),
  supersedes_event_id: z.string().nullable(),
  correction_reason: z.string().nullable(),
  control_effect: z.enum(['accepted', 'none']),
})
const runSchema = obj({
  id: recordId,
  plan: planSchema,
  status: z.enum(['active', 'completed', 'aborted']),
  index: z.number().int().nonnegative(),
  phase: z.number().int().min(0).max(3),
  version: z.number(),
  events: z.array(eventSchema).min(1),
  mode: z.enum(['essential', 'companion', 'explain']),
  mute: z.boolean(),
  quiet: z.boolean(),
  black: z.boolean(),
  capabilities: z.string(),
  anchor: clockSchema.nullable(),
  end: clockSchema.nullable(),
  estimated: z.boolean(),
}).refine((run) => run.index < run.plan.resolved_steps.length)
const outcomeSchema = obj({
  id: recordId,
  notes: z.string(),
  observation: z.string(),
  rating: z.string(),
  scans: z.array(obj({ photo: z.string(), settings: z.string(), inversion: z.string() })),
})

// Check the original JSON tree, including fields the public archive schema will discard.
const archiveLimit = 2000
function safeArchive(value: unknown) {
  const pending = [value]
  const seen = new WeakSet<object>()
  while (pending.length) {
    const current = pending.pop()
    if (!current || typeof current !== 'object' || seen.has(current)) continue
    seen.add(current)
    if (Array.isArray(current) && current.length > archiveLimit) return false
    for (const [key, child] of Object.entries(current)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') return false
      if (child && typeof child === 'object') pending.push(child)
    }
  }
  return true
}
export const JournalExportSchema = z
  .unknown()
  .refine(safeArchive, '档案含危险键或数组过长')
  .pipe(
    z.object({
      schema: z.literal('silver-notes/1'),
      roll: z.array(rollSchema).max(archiveLimit),
      recipe: z.array(recipeSchema).max(archiveLimit),
      plan: z.array(planSchema).max(archiveLimit),
      run: z.array(runSchema).max(archiveLimit),
      outcome: z.array(outcomeSchema).max(archiveLimit),
      equipment_preset: z.array(equipmentSchema).max(archiveLimit).default([]),
      chemical_preset: z.array(chemicalSchema).max(archiveLimit).default([]),
    }),
  )

function problem(
  code: string,
  path: string,
  message: string,
  severity: Issue['severity'] = 'error',
  remedy = '核对并修订后再审阅',
): Issue {
  return { code, field_path: path, severity, message, depends_on: [path], remedy }
}
export function recipeIssues(r: Recipe) {
  const issues: Issue[] = []
  const need = (path: string, msg: string) => issues.push(problem('REQUIRED', path, msg, 'needs_input'))
  if (![r.title, r.author, r.material, r.goal, r.method, r.coverage].every((x) => str.safeParse(x).success))
    need('recipe', '请写明名称、作者、材料范围、目标、设备方式和完整流程说明')
  if (!r.steps.length || r.steps.length > 32) need('steps', '需要完整步骤，最多 32 步')
  if (new Set(r.steps.map((s) => s.step_id)).size !== r.steps.length)
    issues.push(problem('DUPLICATE', 'steps', '步骤编号重复'))
  for (const [i, s] of r.steps.entries()) {
    const path = 'steps.' + i
    const prefix = '第 ' + (i + 1) + ' 浴 · '
    if (!StepSchema.safeParse(s).success)
      need(path, prefix + '补齐浴名、温度及测点、计时边界、终止条件、光照、搅拌与检查要求。时间用正整数秒')
    if (
      s.duration_s === null &&
      (s.completion.trim().length < 3 ||
        /到时|时间到|计时|时长|秒后|分钟|未知|待定|同上|手动|^[确认完成排出注入即可操作]+$/i.test(
          s.completion.trim(),
        ))
    )
      need(path, prefix + '请写明可观察的终止条件或填写时长')
    if (
      s.cues.some((c) => s.duration_s !== null && c.at_s >= s.duration_s) ||
      new Set(s.cues.map((c) => c.at_s)).size !== s.cues.length
    )
      need(path, prefix + '提示点需互异且在步骤结束前')
  }
  return issues
}
export function applicability(input: Snapshot, r: Recipe): Issue[] {
  const issues = recipeIssues(r)
  const need = (path: string, msg: string) => issues.push(problem('CONDITION', path, msg, 'needs_input'))
  if (r.mode !== 'experimental')
    issues.push(problem('UNVERIFIED', 'recipe', '当前没有完成逐项查证的原厂配方'))
  if (input.goal.process !== r.goal || r.polarity !== input.goal.polarity || r.color !== input.goal.color)
    need('goal', '工艺目标与配方不一致')
  const e = input.equipment
  if (
    !e?.name.trim() ||
    !e.method ||
    !e.control.trim() ||
    !valid(e.capacity_ml) ||
    !valid(e.minimum_ml) ||
    e.minimum_ml > e.capacity_ml
  )
    need('equipment', '补齐设备、搅拌方式、温控、最低用液量和容量')
  if (e && r.method !== e.method) need('method', '操作方式与实验设定不同，请分开处理')
  if (!input.rolls.length) need('rolls', '请关联这一卷')
  const first = input.rolls[0]
  if (
    input.rolls.length > 1 &&
    (!first.fields.revision ||
      !first.format ||
      !first.fields.ei ||
      !first.fields.batch ||
      !first.fields.storage ||
      input.rolls.some(
        (x) =>
          x.format !== first.format ||
          ['revision', 'ei', 'batch', 'storage', 'expiry', 'compensation'].some(
            (k) => x.fields[k] !== first.fields[k],
          ),
      ))
  )
    issues.push(
      problem('GROUP', 'rolls', '同罐需同幅面、确认相同版本、批号、保存史、期限及曝光条件，请分罐或补齐'),
    )
  if (input.rolls.some((x) => !x.fields.revision || !x.fields.storage || !x.fields.expiry))
    issues.push(
      problem('UNKNOWN', 'rolls', '身份、保存史或原厂期限有未知项，实验结果无法保证，不自动补偿', 'warning'),
    )
  if (r.material !== first?.name && r.material !== first?.fields.revision)
    need('material', '材料与配方记录不一致，请另存适合本卷的实验版本')
  for (const name of new Set(r.steps.map((s) => s.bath))) {
    const matches = input.chemicals.filter((c) => c.name === name)
    const c = matches[0]
    if (matches.length !== 1 || !c.lot.trim() || !valid(c.volume_ml) || !explicitDilution(c.dilution))
      need('chemicals', name + ' · 需要唯一批次、明确稀释语义与工作液毫升数')
    else if (
      e &&
      e.minimum_ml &&
      e.capacity_ml &&
      (c.volume_ml < e.minimum_ml || c.volume_ml > e.capacity_ml)
    )
      need('volume', name + ' · 用量超出本次设备范围')
  }
  return issues
}
function explicitDilution(value: string) {
  const s = value.replace(/\s/g, '')
  if (/^(原液|工作液|即用|即用型|无|不稀释|无需稀释|水)$/.test(s)) return true
  const m = /^(?:原液)?(\d+(?:\.\d+)?)(?:份)?[+＋](?:水)?(\d+(?:\.\d+)?)(?:份)?$/.exec(s)
  return !!m && [m[1], m[2]].every((n) => Number.isFinite(+n) && +n > 0)
}
function valid(n: number | null): n is number {
  return n !== null && Number.isFinite(n) && n > 0
}
const keys = [
  'name',
  'bath',
  'duration_s',
  'temperature_c',
  'temperature_point',
  'start',
  'end',
  'completion',
  'agitation',
  'light',
  'check',
  'cues',
] as const
// Every parameter is bound to the original, authored recipe revision.
export function localProposal(input: Snapshot, r?: Recipe): ProposalPayload {
  return {
    physical_roll_ids: input.rolls.map((x) => x.id),
    goal: input.goal,
    recipe_mode: r?.mode ?? 'experimental',
    recipe_version_id: r?.id ?? null,
    chemical_batch_ids: input.chemicals
      .filter((c) => r?.steps.some((s) => s.bath === c.name))
      .map((c) => c.id),
    equipment_profile_id: input.equipment?.id ?? null,
    known_facts: [],
    assumptions: [],
    missing_inputs: [],
    candidate_recipe_versions: r
      ? [
          {
            recipe_version_id: r.id,
            matches: [],
            mismatches: [],
            limitations: ['仅代表作者设定，效果未经验证'],
            assertion_ids: [r.id],
          },
        ]
      : [],
    proposed_changes: [],
    parameter_evidence:
      r?.steps.flatMap((s) =>
        keys.map((field_path) => ({ step_id: s.step_id, field_path, assertion_ids: [r.id] })),
      ) ?? [],
    calculations: [],
    tradeoffs: [],
    explanation: r ? '按作者的完整实验记录逐项执行，不推算额外补偿。' : '尚无完整配方，研究卡仅供查阅。',
  }
}
export function draft(input: Snapshot, raw: unknown, origin: Origin, previous?: PlanDraft): PlanDraft {
  const p = ProposalSchema.parse(raw)
  if (JSON.stringify(p).length > 500000) throw Error('提案过大')
  const issues: Issue[] = []
  const fail = (path: string, msg: string) => issues.push(problem('INVALID_REFERENCE', path, msg))
  const recipe = input.recipes.find((x) => x.id === p.recipe_version_id)
  const expected = localProposal(input, recipe)
  const sameIds = (a: string[], b: string[]) => hash([...a].sort()) === hash([...b].sort())
  if (
    !sameIds(p.physical_roll_ids, expected.physical_roll_ids) ||
    p.equipment_profile_id !== expected.equipment_profile_id ||
    !sameIds(p.chemical_batch_ids, expected.chemical_batch_ids) ||
    hash(input.goal) !== hash(p.goal)
  )
    fail('snapshot', '卷、目标、设备或药液不在本次范围')
  const entities = [
    ...input.rolls,
    ...input.chemicals,
    ...input.recipes,
    ...(input.equipment ? [input.equipment] : []),
  ]
  const known = (ref: string) =>
    input.assertions.some((a) => a.id === ref && a.locator && a.version) ||
    input.recipes.some((r) => r.id === ref)
  for (const f of p.known_facts) {
    const entity = entities.find((a) => a.id === f.entity_id)
    const visible =
      entity &&
      ('fields' in entity
        ? ['name', 'format', 'articleId', 'version'].includes(f.field_path) ||
          (f.field_path.startsWith('fields.') &&
            f.field_path !== 'fields.notes' &&
            Object.hasOwn(entity.fields, f.field_path.slice(7)))
        : Object.hasOwn(entity, f.field_path))
    if (!visible || f.assertion_ids.some((ref) => !input.assertions.some((a) => a.id === ref && known(ref))))
      fail(f.field_path, '事实或引用无法对应')
    else if (f.assertion_ids.length)
      issues.push(problem('SEMANTIC', f.field_path, '背景资料仅供复核，不能用作执行参数', 'warning'))
  }
  for (const c of p.candidate_recipe_versions) {
    if (!input.recipes.some((a) => a.id === c.recipe_version_id) || !c.assertion_ids.every(known))
      fail('candidates', '候选配方或依据未登记')
    if (c.recipe_version_id === recipe?.id && c.mismatches.length)
      fail('candidates', '选定配方仍有不匹配条件')
  }
  if (!recipe) {
    if (p.recipe_version_id !== null || p.parameter_evidence.length) fail('recipe', '未登记的配方或参数依据')
    else issues.push(problem('NO_RECIPE', 'recipe', '缺少可执行的完整版本，请录入实验配方', 'needs_input'))
  } else {
    if (p.recipe_mode !== recipe.mode) fail('recipe_mode', '来源身份不符')
    issues.push(...applicability(input, recipe))
    const sortMap = (m: ProposalPayload['parameter_evidence']) => m.map((x) => hash(x)).sort()
    if (hash(sortMap(p.parameter_evidence)) !== hash(sortMap(expected.parameter_evidence)))
      fail('evidence', '参数需要逐项对应此作者版本，资料摘录不能充当执行依据')
  }
  for (const c of p.calculations)
    if (Math.round(((c.total_ml * c.parts) / (c.parts + c.water_parts)) * 100) / 100 !== c.output_ml)
      fail('calculation', '稀释计算与规则结果不一致')
  for (const c of p.proposed_changes) {
    const s = recipe?.steps.find((a) => a.step_id === c.step_id)
    if (
      !s ||
      s[c.field_path] !== c.original_value ||
      !c.assertion_ids.every(known) ||
      c.unit !== (c.field_path === 'duration_s' ? 's' : '°C')
    )
      fail('changes', '更改的原值、单位或依据不符')
    else
      issues.push(
        problem(
          'CHANGE',
          'changes',
          '此更改缺少经核验的调整规则，请以作者身份单独录入实验版本',
          'needs_input',
        ),
      )
  }
  for (const m of p.missing_inputs)
    issues.push(
      problem('MISSING', m.field_path, m.question + ' · ' + m.reason, m.blocking ? 'needs_input' : 'warning'),
    )
  for (const a of p.assumptions)
    issues.push(problem('ASSUMPTION', a.field_path, a.assumption + ' · ' + a.confirmation, 'needs_input'))
  const now = new Date().toISOString(),
    revision = (previous?.revision ?? 0) + 1,
    fingerprint = hash(input)
  const review_state = issues.some((i) => i.severity === 'error')
    ? 'blocked'
    : issues.some((i) => i.severity === 'needs_input')
      ? 'needs_information'
      : 'ready_for_review'
  return {
    ...origin,
    plan_draft_id: previous?.plan_draft_id ?? uid(),
    revision,
    input_snapshot_id: input.id,
    input_snapshot_hash: fingerprint,
    proposal: p,
    validation_report: ValidationReportSchema.parse({
      validation_id: uid(),
      validator_version: '1',
      draft_revision: revision,
      validated_at: now,
      input_fingerprint: fingerprint,
      schema_result: true,
      domain_result: !issues.some((i) => i.severity === 'error' || i.severity === 'needs_input'),
      evidence_result: !issues.some((i) => i.code === 'INVALID_REFERENCE'),
      readiness_result: review_state === 'ready_for_review',
      issues,
    }),
    review_state,
    created_at: previous?.created_at ?? now,
    updated_at: now,
    supersedes_revision: previous?.revision ?? null,
  }
}
function snapshotPlan(
  input: Snapshot,
  title: string,
  kind: RunPlan['kind'],
  resolved_steps: Step[],
  review: PlanDraft | null,
): RunPlan {
  const raw = {
    input,
    rolls: input.rolls,
    title,
    kind,
    review,
    voice_template_version: 'zh-CN-1',
    run_plan_id: uid(),
    serialization: 'sorted-json-sha256-v1',
    selected_at: new Date().toISOString(),
    status: 'selected' as const,
    resolved_steps,
  }
  return JSON.parse(JSON.stringify({ ...raw, hash: hash(raw) }))
}
export function select(input: Snapshot, d: PlanDraft, latest: PlanDraft) {
  if (
    d.review_state !== 'ready_for_review' ||
    hash(latest) !== hash(d) ||
    d.input_snapshot_hash !== hash(input) ||
    draft(input, d.proposal, d).review_state !== 'ready_for_review'
  )
    throw Error('条件或版本已变化，请返回重新审阅')
  const recipe = input.recipes.find((a) => a.id === d.proposal.recipe_version_id)!
  return snapshotPlan(input, recipe.title, recipe.mode, recipe.steps, { ...d, review_state: 'selected' })
}
export function quickPlan(input: Snapshot, recipe: Recipe): RunPlan {
  const issues = recipeIssues(recipe)
  if (issues.some((x) => x.severity === 'error' || x.severity === 'needs_input')) {
    throw Error(issues[0]!.message)
  }
  if (!input.rolls.length) throw Error('请先关联这一卷')
  const nextInput: Snapshot = {
    ...input,
    recipes: [recipe, ...input.recipes.filter((x) => x.id !== recipe.id)],
    goal: {
      ...input.goal,
      process: recipe.goal || input.goal.process,
      polarity: recipe.polarity || input.goal.polarity,
      color: recipe.color || input.goal.color,
    },
  }
  return snapshotPlan(nextInput, recipe.title, recipe.mode, recipe.steps, null)
}
export function drill(input: Snapshot): RunPlan {
  return snapshotPlan(
    { ...input, recipes: [], chemicals: [], equipment: null },
    '空罐演练',
    'drill',
    [
      {
        step_id: uid(),
        name: '模拟进排液',
        bath: '空罐',
        duration_s: 12,
        temperature_c: null,
        temperature_point: '不适用',
        start: 'fill_end',
        end: 'drain_start',
        completion: '模拟排出完成',
        agitation: '模拟轻转一次',
        light: '无胶片',
        check: '不装片，不加液',
        cues: [{ at_s: 4, text: '模拟轻转一次' }],
      },
    ],
    null,
  )
}
