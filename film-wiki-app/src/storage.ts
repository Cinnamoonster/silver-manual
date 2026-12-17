import type { SQLiteDatabase } from 'expo-sqlite'
import { checkedPlan, type RunSession, type VoiceMode } from './runtime/engine'
import type { ProviderProfile, ProviderCapabilityReport, PlannerSession } from './planner'
import type { NarrationScript, NarrationTone } from './planner/narration'
import type { ManuscriptState } from './processLibrary'
import type { KitLedgerEntry } from './kitLedger'
import { hash, JournalExportSchema } from './domain'
import type { Roll, Recipe, Snapshot, PlanDraft, RunPlan, Equipment, Chemical } from './domain'

export type Outcome = {
  id: string
  notes: string
  observation: string
  rating: string
  scans: { photo: string; settings: string; inversion: string }[]
}
export type Task = { id: string; input: Snapshot; session: PlannerSession }
export type Review = { id: string; input: Snapshot; draft: PlanDraft }
export type UserPrefs = {
  mode: VoiceMode
  stars: string[]
  strictLab?: boolean
  narrationTone?: NarrationTone
}
type Types = {
  roll: Roll
  setup: Snapshot
  manuscript: ManuscriptState
  narration: NarrationScript
  recipe: Recipe
  review: Review
  task: Task
  plan: RunPlan
  run: RunSession
  outcome: Outcome
  equipment_preset: Equipment
  chemical_preset: Chemical
  kit_ledger: KitLedgerEntry
  prefs: UserPrefs
  provider: { profile?: ProviderProfile; report?: ProviderCapabilityReport }
}
type Key = keyof Types
const publicKeys = [
  'roll',
  'recipe',
  'plan',
  'run',
  'outcome',
  'equipment_preset',
  'chemical_preset',
] as const
const immutable = (key: Key) => key === 'plan' || key === 'recipe' || key === 'review'

export class Journal {
  constructor(
    private db: Pick<SQLiteDatabase, 'getAllSync' | 'runSync' | 'execSync' | 'withTransactionSync'>,
  ) {
    const v = db.getAllSync<{ user_version: number }>('PRAGMA user_version')[0].user_version
    if (v > 1) throw Error('档案来自较新版本，请更新应用')
    if (!v)
      db.execSync(
        'BEGIN; CREATE TABLE IF NOT EXISTS journal(kind TEXT NOT NULL, id TEXT NOT NULL, body TEXT NOT NULL, PRIMARY KEY(kind,id)); PRAGMA user_version=1; COMMIT;',
      )
  }
  all<K extends Key>(key: K): Types[K][] {
    return this.db
      .getAllSync<{ body: string }>('SELECT body FROM journal WHERE kind=? ORDER BY rowid DESC', [key])
      .map((x) => JSON.parse(x.body))
  }
  read<K extends Key>(key: K, id = 'main'): Types[K] | undefined {
    const row = this.db.getAllSync<{ body: string }>('SELECT body FROM journal WHERE kind=? AND id=?', [
      key,
      id,
    ])[0]
    return row ? JSON.parse(row.body) : undefined
  }
  put<K extends Key>(key: K, value: Types[K], id = 'main') {
    this.db.runSync(
      (immutable(key) ? 'INSERT' : 'INSERT OR REPLACE') + ' INTO journal(kind,id,body) VALUES(?,?,?)',
      [key, id, JSON.stringify(value)],
    )
  }
  remove<K extends Key>(key: K, id = 'main'): boolean {
    if (immutable(key)) throw Error('不可删除受保护的历史记录')
    if (key === 'run') {
      const record = this.read('run', id)
      if (!record) return false
      if (record.plan?.kind !== 'drill') throw Error('正式冲洗记录受保护，不可删除')
    }
    return this.db.runSync('DELETE FROM journal WHERE kind=? AND id=?', [key, id]).changes > 0
  }
  atomic(work: () => void) {
    this.db.withTransactionSync(work)
  }
  exportData() {
    return JSON.stringify(
      { schema: 'silver-notes/1', ...Object.fromEntries(publicKeys.map((k) => [k, this.all(k)])) },
      null,
      2,
    )
  }
  importData(raw: string): { imported: number; skipped: number } {
    if (raw.length > 5_000_000) throw Error('导入档案过大')
    const data = JournalExportSchema.parse(JSON.parse(raw))
    for (const plan of data.plan) checkedPlan(plan)
    for (const run of data.run) checkedPlan(run.plan)

    let imported = 0,
      skipped = 0
    this.atomic(() => {
      for (const key of publicKeys) {
        // all() exports newest first. Restore oldest first to preserve that order.
        for (const item of data[key].reverse()) {
          const id = 'run_plan_id' in item ? item.run_plan_id : item.id
          const existing = this.read(key, id)
          if (existing) {
            if (hash(existing) === hash(item)) {
              skipped++
              continue
            }
            if (immutable(key)) throw Error('导入记录与本地不可变档案冲突')
            if (key === 'run' && (!('plan' in existing) || existing.plan?.kind !== 'drill'))
              throw Error('导入记录与本地正式冲洗档案冲突')
          }
          this.put(key, item, id)
          imported++
        }
      }
    })
    return { imported, skipped }
  }
}
