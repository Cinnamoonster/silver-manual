import { uid } from './domain'

export type KitProcessTag = 'c41' | 'e6' | 'ecn2' | 'bw'

export type KitLedgerEntry = {
  id: string
  name: string
  processTag: KitProcessTag
  preparedAt: string
  rollsUsed: number
  capacityRolls: number
  lastRunId?: string
  updatedAt: string
}

export const KIT_PROCESS_LABELS: Record<KitProcessTag, string> = {
  c41: 'C-41 彩负套药',
  e6: 'E-6 反转套药',
  ecn2: 'ECN-2 电影套药',
  bw: '黑白复用药 / 定影',
}

export function createKitLedgerEntry(params: {
  name: string
  processTag: KitProcessTag
  capacityRolls?: number
  preparedAt?: string
}): KitLedgerEntry {
  const now = new Date().toISOString()
  return {
    id: uid(),
    name: params.name.trim() || KIT_PROCESS_LABELS[params.processTag],
    processTag: params.processTag,
    preparedAt: params.preparedAt?.trim() || now.slice(0, 10),
    rollsUsed: 0,
    capacityRolls: Math.max(1, Math.min(100, Math.round(params.capacityRolls ?? 12))),
    updatedAt: now,
  }
}

export function incrementKitRollCount(
  entry: KitLedgerEntry,
  rollsAdded = 1,
  runId?: string,
): KitLedgerEntry {
  if (runId && entry.lastRunId === runId) return entry
  const delta = Math.max(1, Math.round(rollsAdded))
  return {
    ...entry,
    rollsUsed: entry.rollsUsed + delta,
    lastRunId: runId ?? entry.lastRunId,
    updatedAt: new Date().toISOString(),
  }
}

export function resetKitLedger(entry: KitLedgerEntry, preparedAt?: string): KitLedgerEntry {
  const now = new Date().toISOString()
  return {
    ...entry,
    rollsUsed: 0,
    preparedAt: preparedAt?.trim() || now.slice(0, 10),
    lastRunId: undefined,
    updatedAt: now,
  }
}

export function kitStatusSummary(entry: KitLedgerEntry): {
  label: string
  tone: 'ok' | 'warn' | 'danger'
} {
  const ratio = entry.rollsUsed / Math.max(1, entry.capacityRolls)
  if (entry.rollsUsed >= entry.capacityRolls) {
    return {
      label: `已冲 ${entry.rollsUsed}/${entry.capacityRolls} 卷 · 已达建议上限，建议新配`,
      tone: 'danger',
    }
  }
  if (entry.rollsUsed >= 5 || ratio >= 0.5) {
    return {
      label: `已冲 ${entry.rollsUsed}/${entry.capacityRolls} 卷 · 建议按套药说明小幅延长显影`,
      tone: 'warn',
    }
  }
  return {
    label: `已冲 ${entry.rollsUsed}/${entry.capacityRolls} 卷 · 活性良好`,
    tone: 'ok',
  }
}
