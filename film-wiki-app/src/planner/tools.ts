import { z } from 'zod'
import type { Catalog } from '../catalog'
import {
  applicability,
  draft,
  hash,
  localProposal,
  MissingSchema,
  ProposalSchema,
  type Origin,
  type PlanDraft,
  type Snapshot,
} from '../domain'
import { parse, resultSchema, type Call, type Result, type Tool } from './provider'

const id = z.string().regex(/^[A-Za-z0-9_./:-]{1,128}$/)
const obj = z.strictObject
// New journal fields are private by default. Only send planning facts named here.
const rollFields = new Set([
  'sale',
  'respoolName',
  'revision',
  'candidates',
  'basis',
  'batch',
  'source',
  'treatment',
  'manufactured',
  'expiry',
  'repacked',
  'bought',
  'shot',
  'storage',
  'rated',
  'dx',
  'sellerEi',
  'compensation',
  'meter',
  'frames',
  'pack',
  'ei',
  'process',
])
const ingredients = z.number().positive().max(1e6)
const recipeArg = obj({ recipe_version_id: id })
const schemas = {
  read_roll_context: obj({}),
  search_film_catalog: obj({
    query: z.string().trim().min(1).max(80),
    kind: z.enum(['film', 'process', 'source', 'work', 'raw']).optional(),
  }),
  read_film_revision: obj({ id }),
  search_recipe_versions: obj({ query: z.string().max(80).optional() }),
  read_recipe_version: recipeArg,
  read_chemistry_equipment: obj({}),
  read_source_assertions: obj({
    assertion_ids: z
      .array(id)
      .min(1)
      .max(8)
      .refine((x) => x.length === new Set(x).size),
  }),
  calculate_dilution: obj({
    total_ml: ingredients,
    parts: ingredients,
    water_parts: z.number().nonnegative().max(1e6),
  }),
  check_applicability: recipeArg.extend({ input_snapshot_id: id }),
  validate_plan_draft: obj({ plan_draft_id: id, revision: z.number().int().positive() }),
  request_missing_information: obj({ questions: z.array(MissingSchema).min(1).max(3) }),
  propose_plan_draft: ProposalSchema,
}
type Name = keyof typeof schemas
export const toolLabels: Record<string, string> = {
  read_roll_context: '核对本卷和拍摄记录',
  search_film_catalog: '查询材料与工艺',
  read_film_revision: '读取材料版本或工艺研究',
  search_recipe_versions: '检索授权的完整配方',
  read_recipe_version: '读取完整步骤及用户设定',
  read_chemistry_equipment: '核对药液和设备',
  read_source_assertions: '读取出处与适用条件',
  calculate_dilution: '按原液份数加水份数计算毫升数',
  check_applicability: '比较配方和本卷条件',
  validate_plan_draft: '读取本次修订的检查结果',
  request_missing_information: '仅询问影响判断的缺项',
  propose_plan_draft: '提交或修订完整提案',
}
const names = Object.keys(schemas) as Name[]
const declared = (value: string): value is Name => Object.hasOwn(schemas, value)
export function definitions(): Tool[] {
  return names.map((name) => {
    const { $schema: _, ...parameters } = z.toJSONSchema(schemas[name])
    return { name, description: toolLabels[name], parameters }
  })
}
export type Library = Pick<Catalog, 'search' | 'get' | 'assertions'>
export type Activity = {
  name: string
  label: string
  resource_ids: string[]
  ok: boolean
  ms: number
  call_ref: string
  arguments_hash: string
  error_code: string | null
}
class Denied extends Error {}
function need(value: unknown, code = 'NOT_AUTHORIZED'): asserts value {
  if (!value) throw new Denied(code)
}
export class TaskTools {
  readonly drafts: PlanDraft[] = []
  readonly questions: string[] = []
  readonly activity: Activity[] = []
  private readonly allowedArticles = new Set<string>()
  private readonly allowedEvidence = new Set<string>()
  private readonly fetched = new Set<string>()
  private readonly recorded = new Map<string, Result>()
  private readonly calculations = new Set<string>()
  private readonly proposals = new Set<string>()
  constructor(
    readonly input: Snapshot,
    private catalog: Library,
    private origin: Origin,
    private previous?: PlanDraft,
  ) {
    input.assertions.forEach((e) => this.allowedEvidence.add(e.id))
    input.rolls.forEach((r) => this.allowedArticles.add(r.articleId))
  }

  run(c: Call): Result {
    const start = performance.now()
    const ref = hash([c.name, c.arguments])
    const resources: string[] = []
    let result: Result
    try {
      const prior = this.recorded.get(c.call_id)
      if (prior) {
        need(this.activity.find((a) => a.call_ref === hash(c.call_id))?.arguments_hash === ref, 'REPLAY')
        return prior
      }
      need(declared(c.name), 'UNKNOWN_TOOL')
      const args = parse(c.arguments)
      const value = this.execute(c.name, args, resources)
      const envelope = { version: '0.7', input_snapshot_id: this.input.id, content: value }
      const serialized = JSON.stringify(envelope)
      need(serialized.length <= 60000, 'TOO_LARGE')
      result = resultSchema.parse({
        call_id: c.call_id,
        ok: true,
        value: parse(serialized),
        error_code: null,
      })
      this.fetched.add(c.name)
      if (c.name === 'read_source_assertions') resources.forEach((id) => this.fetched.add('evidence:' + id))
      if (c.name === 'read_recipe_version') this.fetched.add('recipe:' + resources[0])
      if (c.name === 'check_applicability') this.fetched.add('checked:' + resources[0])
    } catch (e) {
      result = {
        call_id: c.call_id,
        ok: false,
        value: null,
        error_code: e instanceof Denied ? e.message : 'BAD_ARGUMENTS',
      }
    }
    const name = declared(c.name) ? c.name : 'unknown'
    this.activity.push({
      name,
      label: toolLabels[name] ?? '拒绝未授权工具',
      ok: result.ok,
      error_code: result.error_code,
      resource_ids: resources,
      ms: Math.round(performance.now() - start),
      arguments_hash: ref,
      call_ref: hash(c.call_id),
    })
    this.recorded.set(c.call_id, result)
    return result
  }
  private execute(name: Name, args: unknown, resources: string[]) {
    const s = this.input
    const previous = this.drafts.at(-1) ?? this.previous
    const recipe = (key: string) => {
      const r = s.recipes.find((x) => x.id === key)
      need(r)
      resources.push(r.id)
      return r
    }
    switch (name) {
      case 'read_roll_context': {
        schemas[name].parse(args)
        resources.push(...s.rolls.map((r) => r.id))
        return {
          goal: s.goal,
          assertion_ids: s.assertions.map((e) => e.id),
          rolls: s.rolls.map(({ id, name, format, articleId, version, fields }) => ({
            id,
            name,
            format,
            articleId,
            version,
            fields: Object.fromEntries(
              Object.entries(fields).filter(
                ([k, v]) => rollFields.has(k) && !/^(file|content|data):/i.test(v),
              ),
            ),
          })),
          no_recipe_template: localProposal(s),
        }
      }
      case 'read_chemistry_equipment': {
        schemas[name].parse(args)
        resources.push(...s.chemicals.map((c) => c.id), ...(s.equipment ? [s.equipment.id] : []))
        const e = s.equipment
        return {
          chemicals: s.chemicals.map(({ id, name, lot, dilution, prepared, opened, history, volume_ml }) => ({
            id,
            name,
            lot,
            dilution,
            prepared,
            opened,
            history,
            volume_ml,
          })),
          equipment: e && {
            id: e.id,
            name: e.name,
            method: e.method,
            minimum_ml: e.minimum_ml,
            capacity_ml: e.capacity_ml,
            control: e.control,
          },
        }
      }
      case 'search_film_catalog': {
        const a = schemas[name].parse(args)
        return this.catalog
          .search(a.query, a.kind, 6)
          .slice(0, 6)
          .map(({ id, title, kind, summary }) => {
            this.allowedArticles.add(id)
            resources.push(id)
            return { id, title, kind, summary: summary.slice(0, 300) }
          })
      }
      case 'read_film_revision': {
        const a = schemas[name].parse(args)
        need(this.allowedArticles.has(a.id))
        const article = this.catalog.get(a.id)
        need(article)
        resources.push(article.id)
        article.facts.forEach((f) => this.allowedEvidence.add(f.assertion_id))
        article.related.forEach((r) => this.allowedArticles.add(r.id))
        return {
          id: article.id,
          title: article.title,
          summary: article.summary,
          facts: article.facts,
          related: article.related.map(({ id, title }) => ({ id, title })),
          status: '仅供研究，不能作为执行参数',
        }
      }
      case 'read_source_assertions': {
        const { assertion_ids: ids } = schemas[name].parse(args)
        need(ids.every((x) => this.allowedEvidence.has(x)))
        const records = this.catalog.assertions(ids)
        const result = ids.map(
          (id) => records.find((r) => r.id === id) ?? s.assertions.find((e) => e.id === id),
        )
        need(result.every(Boolean))
        resources.push(...ids)
        return result
      }
      case 'search_recipe_versions': {
        const q = schemas[name].parse(args).query?.trim().toLowerCase() ?? ''
        return s.recipes
          .filter((r) =>
            [r.title, r.goal, r.material, r.method, r.process, ...r.steps.map((x) => x.bath)].some((x) =>
              x.toLowerCase().includes(q),
            ),
          )
          .slice(0, 16)
          .map(({ id, title, version, mode, goal, material, method }) => {
            resources.push(id)
            return { id, title, version, mode, goal, material, method }
          })
      }
      case 'read_recipe_version': {
        const r = recipe(schemas[name].parse(args).recipe_version_id)
        return { recipe: r, proposal_template: localProposal(s, r) }
      }
      case 'calculate_dilution': {
        const a = schemas[name].parse(args)
        const output_ml = Math.round(((a.total_ml * a.parts) / (a.parts + a.water_parts)) * 100) / 100
        need(output_ml > 0 && output_ml <= a.total_ml, 'OUT_OF_RANGE')
        const record = { ...a, rule_id: 'dilution-parts-v1', output_ml, rounding: '0.01 ml' }
        this.calculations.add(hash(record))
        return {
          record,
          formula: 'total_ml × parts / (parts + water_parts)',
          scope: '原液毫升数，不改变工艺参数',
        }
      }
      case 'check_applicability': {
        const a = schemas[name].parse(args)
        need(a.input_snapshot_id === s.id)
        const r = recipe(a.recipe_version_id)
        return { issues: applicability(s, r), mode: r.mode }
      }
      case 'validate_plan_draft': {
        const a = schemas[name].parse(args)
        need(
          previous &&
            previous.plan_draft_id === a.plan_draft_id &&
            previous.revision === a.revision &&
            previous.input_snapshot_hash === hash(s),
        )
        resources.push(previous.plan_draft_id)
        return previous.validation_report
      }
      case 'request_missing_information': {
        const a = schemas[name].parse(args)
        need(this.fetched.has('read_roll_context'), 'READ_ROLL_FIRST')
        this.questions.push(...a.questions.map((q) => q.question + ' · ' + q.reason))
        return { waiting: true }
      }
      case 'propose_plan_draft': {
        const p = schemas[name].parse(args)
        need(this.fetched.has('read_roll_context'), 'READ_ROLL_FIRST')
        if (p.recipe_version_id) {
          need(this.fetched.has('recipe:' + p.recipe_version_id), 'READ_RECIPE_FIRST')
          need(
            this.fetched.has('read_chemistry_equipment') &&
              this.fetched.has('checked:' + p.recipe_version_id),
            'CHECK_CONDITIONS_FIRST',
          )
        } else need(this.fetched.has('search_recipe_versions'), 'SEARCH_RECIPES_FIRST')
        const seen = (id: string) => this.fetched.has('evidence:' + id)
        if (s.assertions.length)
          need(
            s.assertions.some((a) => seen(a.id)),
            'READ_EVIDENCE_FIRST',
          )
        // Unknown IDs still reach the domain validator, which rejects them and preserves a blocked draft.
        const cites = [
          ...p.known_facts,
          ...p.candidate_recipe_versions,
          ...p.proposed_changes,
          ...p.parameter_evidence,
        ].flatMap((x) => x.assertion_ids)
        need(
          cites.every((id) => !s.assertions.some((a) => a.id === id) || seen(id)),
          'READ_CITED_EVIDENCE_FIRST',
        )
        need(
          p.calculations.every((x) => this.calculations.has(hash(x))),
          'CALCULATE_FIRST',
        )
        const digest = hash(p)
        need(!this.proposals.has(digest), 'DUPLICATE_PROPOSAL')
        const d = draft(s, p, this.origin, previous)
        this.proposals.add(digest)
        this.drafts.push(d)
        resources.push(d.plan_draft_id)
        return {
          plan_draft_id: d.plan_draft_id,
          revision: d.revision,
          issues: d.validation_report.issues.slice(0, 6),
        }
      }
    }
  }
}
