import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { editStep } from '../src/ui/recipeAlerts'
import { edition } from '../src/edition'

test('社区版独立保留手记、空罐演练和手填配方', () => {
  assert.equal(edition.channel, 'community')
  for (const page of ['entry', 'archive', 'drill', 'recipe'] as const)
    assert.deepEqual(edition.useAccess(page), { editable: true })
  assert.equal(edition.TimerTools, undefined)
})

test('默认发行渠道保留原应用标识，未知渠道中止打包', () => {
  const run = (channel: string) =>
    spawnSync(
      process.execPath,
      [
        '-e',
        "const config = require('./app.json').expo; if(require('./app.config.js')({config}) !== config) process.exit(2)",
      ],
      { encoding: 'utf8', env: { ...process.env, SILVER_CHANNEL: channel } },
    )
  assert.equal(run('').status, 0)
  assert.match(run('unknown').stderr, /Unknown SILVER_CHANNEL/)
})

test('已有提醒在调整时长、起点、终点或观察终止后须复核，内容完整保留', () => {
  const step = {
    duration: '120',
    conditional: false,
    start: 'fill_start',
    end: 'drain_end',
    alerts: '105 【处理中】准备倒液',
    reviewAlerts: false,
  }
  for (const patch of [
    { duration: '180' },
    { conditional: true },
    { start: 'fill_end' },
    { end: 'drain_start' },
  ]) {
    const changed = editStep(step, patch)
    assert.equal(changed.alerts, step.alerts)
    assert.equal(changed.reviewAlerts, true)
    assert.equal(editStep(changed, { reviewAlerts: false }).reviewAlerts, false)
    assert.equal(editStep(changed, { alerts: ' ' }).reviewAlerts, false)
  }
})
