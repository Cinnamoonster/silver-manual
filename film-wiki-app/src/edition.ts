import type { ComponentType, ReactNode } from 'react'
import type { RunSession } from './runtime/engine'
import type { Outcome } from './storage'

export type LogbookAccess = {
  editable: boolean
  panel?: ReactNode
  matches?: (run: RunSession, outcome?: Outcome) => boolean
}

export type Edition = {
  channel: 'community' | 'play'
  mount?: () => () => void
  useAccess: (page: 'archive' | 'entry' | 'recipe' | 'drill') => LogbookAccess
  TimerTools?: ComponentType<{
    editable: boolean
    end: 'drain_start' | 'drain_end' | ''
    duration: string
    alerts: string
    onAlerts: (next: string) => void
  }>
}

// Metro substitutes this module only for an explicit distributor build.
// The runner, automatic event log and backup/restore never depend on it.
export const edition: Edition = {
  channel: 'community',
  useAccess: () => ({ editable: true }),
}
