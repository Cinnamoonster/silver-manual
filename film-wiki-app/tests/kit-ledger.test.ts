import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createKitLedgerEntry,
  incrementKitRollCount,
  kitStatusSummary,
  resetKitLedger,
} from '../src/kitLedger'

test('kitLedger tracks roll count idempotently, flags exhaustion, and resets cleanly', () => {
  let kit = createKitLedgerEntry({
    name: 'Bellini C-41 1L',
    processTag: 'c41',
    capacityRolls: 10,
    preparedAt: '2026-12-01',
  })
  assert.equal(kit.rollsUsed, 0)
  assert.equal(kitStatusSummary(kit).tone, 'ok')

  kit = incrementKitRollCount(kit, 2, 'run-1')
  assert.equal(kit.rollsUsed, 2)
  // Idempotent on duplicate runId
  kit = incrementKitRollCount(kit, 2, 'run-1')
  assert.equal(kit.rollsUsed, 2)

  kit = incrementKitRollCount(kit, 4, 'run-2')
  assert.equal(kit.rollsUsed, 6)
  assert.equal(kitStatusSummary(kit).tone, 'warn')

  kit = incrementKitRollCount(kit, 5, 'run-3')
  assert.equal(kitStatusSummary(kit).tone, 'danger')

  kit = resetKitLedger(kit, '2026-12-17')
  assert.equal(kit.rollsUsed, 0)
  assert.equal(kit.preparedAt, '2026-12-17')
  assert.equal(kit.lastRunId, undefined)
})
