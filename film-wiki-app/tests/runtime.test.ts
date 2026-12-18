import { test } from 'node:test'
import assert from 'node:assert/strict'
import { drill, hash, type RunPlan } from '../src/domain'
import {
  apply,
  commit,
  createSession,
  displayMs,
  expected,
  recovery,
  stepOf,
  summarize,
  timing,
  type Clock,
  type RunSession,
} from '../src/runtime/engine'
import { answer, dueCue, understand } from '../src/runtime/voice'
import { previewDevice, probeAudio } from '../src/runtime/device'

test('speech discovery falls back on missing, broken or stalled engines', async () => {
  assert.deepEqual(await probeAudio(async () => ['zh-CN']), ['zh-CN'])
  assert.equal(await probeAudio(() => Promise.reject(new Error('no engine'))), undefined)
  assert.equal(await probeAudio(() => new Promise<never>(() => {}), 10), undefined)
})

const time = (seconds: number, origin = 'A'): Clock => ({
  origin,
  mono: 1000 * seconds,
  utc: 1700000000000 + 1000 * seconds,
})
function sample(update: (p: RunPlan) => void = () => {}) {
  const plan = drill({
    id: 'local',
    rolls: [],
    goal: { polarity: '未知', color: '未知', process: '空罐模拟', priority: '模拟' },
    equipment: null,
    recipes: [],
    assertions: [],
    chemicals: [],
  })
  update(plan)
  const { hash: _, ...body } = plan
  return { ...body, hash: hash(body) }
}
function running(plan = sample()) {
  const s = createSession(plan, time(0))
  const filling = apply(s, { kind: 'fill_start', version: s.version }, time(1))
  return apply(filling, { kind: 'fill_end', version: filling.version }, time(2))
}
const command = (s: RunSession, seconds: number) =>
  apply(s, { kind: expected(s), version: s.version, key: s.id + '-' + s.version }, time(seconds))
test('P0-01 / 06 · standalone snapshot, neither a remote edit nor network failure changes the local run', () => {
  const p = sample()
  const s = running(p)
  p.resolved_steps[0].duration_s = 900
  assert.equal(stepOf(s).duration_s, 12)
  assert.equal(timing(s, time(6)).remaining, 8000)
  assert.ok(Object.isFrozen(stepOf(s)))
  assert.throws(() => createSession(p, time(3)))
  assert.equal(command(command(s, 14), 15).status, 'completed')
})
test('P0-07 · wall clock and time zone do not drive elapsed time', () => {
  const s = running()
  for (const jump of [-3600000, 86400000]) {
    assert.equal(timing(s, { ...time(8), utc: time(8).utc + jump }).elapsed, 6000)
  }
  assert.equal(displayMs(3600000), '01:00:00')
})
test('archive duration and deviation use the same whole second without changing event clocks', () => {
  const end = command(running(), 16.2)
  assert.equal(end.end?.mono, 16200)
  assert.match(summarize(command(end, 18))[0], /00:14 · 偏差 \+2 秒/)
  assert.match(summarize(command(command(running(), 16.7), 18))[0], /00:15 · 偏差 \+3 秒/)
})
test('P0-08 · respects each of the four timing reference combinations', () => {
  for (const start of ['fill_start', 'fill_end'] as const)
    for (const end of ['drain_start', 'drain_end'] as const) {
      const s = running(sample((p) => Object.assign(p.resolved_steps[0], { start, end })))
      assert.deepEqual(s.anchor, time(start === 'fill_start' ? 1 : 2))
      const draining = command(s, 12)
      assert.equal(
        timing(draining, time(13)).elapsed,
        1000 * ((end === 'drain_start' ? 12 : 13) - (start === 'fill_start' ? 1 : 2)),
      )
      const done = command(draining, 14)
      assert.deepEqual(done.end, time(end === 'drain_start' ? 12 : 14))
      assert.deepEqual(
        done.events.map((e) => e.kind),
        ['start', 'fill_start', 'fill_end', 'drain_start', 'drain_end'],
      )
      assert.equal(summarize(done).length, 1)
    }
})
test('P0-09 · muting speech and suspending commentary independently retain elapsed time', () => {
  const s = running()
  const quiet = apply(s, { kind: 'quiet', version: s.version, text: 'on' }, time(3))
  const muted = apply(quiet, { kind: 'mute', version: quiet.version, text: 'on' }, time(4))
  assert.ok(quiet.quiet && !quiet.mute && muted.mute)
  assert.equal(timing(muted, time(8)).elapsed, 6000)
  assert.equal(understand(s, '暂停讲解', 1, s.version).type, 'quiet')
  assert.equal(understand(s, '还有多久', 1, s.version).type, 'status')
  assert.match(answer(s, time(10), 'repeat'), /约4秒/)
})
test('P0-10 · zero and playback do not drain, manual completion has no target', () => {
  const s = running()
  const beyond = apply(s, { kind: 'target', version: s.version, origin: 'local' }, time(14))
  const spoke = apply(beyond, { kind: 'audio', version: beyond.version, text: '播放结束' }, time(15))
  assert.equal(expected(spoke), 'drain_start')
  assert.deepEqual(timing(spoke, time(18)), { elapsed: 16000, remaining: -4000, due: true })
  const conditional = running(
    sample((p) => {
      p.resolved_steps[0].duration_s = null
    }),
  )
  assert.equal(timing(conditional, time(500)).remaining, null)
  assert.equal(dueCue(conditional, time(500)), null)
})
test('P0-11 / 12 · negative, uncertain, echoed, duplicated, delayed and out-of-phase actions cannot advance', () => {
  const s = running()
  for (const text of [
    '还没倒完',
    '不要开始排出',
    '等一下',
    '开始排出，开始排出',
    '好了',
    '注入完成',
    '我已经倒完了',
    '还没有开始排出',
    '开始排出？',
    '开始排出?',
    '开始排出了吗',
  ])
    assert.notEqual(understand(s, text, 1, s.version).type, 'action')
  assert.equal(understand(s, '还有多久？', -1, s.version).type, 'status')
  for (const confidence of [0, 0.49, -1, Infinity, NaN])
    assert.equal(understand(s, '开始排出', confidence, s.version).type, 'clarify')
  assert.equal(understand(s, '开始排出', 1, s.version).type, 'action')
  const d = command(s, 14)
  assert.equal(understand(d, '排出完成', 1, s.version).type, 'clarify')
  assert.equal(apply(d, { kind: 'drain_end', version: s.version }, time(15)), d)
  assert.equal(
    apply(d, { kind: 'drain_end', version: d.version, key: s.id + '-' + s.version }, time(16)),
    d,
  )
  assert.equal(apply(d, { kind: 'drain_start', version: d.version }, time(17)), d)
})
test('P0-13 · happened, received and persisted time, ordered amendment chain', () => {
  const s = running()
  const late = apply(
    s,
    {
      kind: 'drain_start',
      version: s.version,
      origin: 'retrospective',
      occurred: time(12),
      received: time(14),
    },
    time(16),
  )
  const event = late.events.at(-1)!
  assert.deepEqual(
    [event.occurred_at, event.received_at, event.persisted_at],
    [time(12), time(14), time(16).utc],
  )
  assert.match(event.uncertainty!, /估计/)
  const correction = {
    kind: 'correction' as const,
    version: late.version,
    correct: event.id,
    text: '估计错误',
    origin: 'retrospective' as const,
  }
  assert.throws(() => apply(late, { ...correction, occurred: time(1) }, time(18)))
  const fixed = apply(late, { ...correction, occurred: time(13) }, time(18))
  assert.equal(fixed.events.at(-1)?.supersedes_event_id, event.id)
  assert.equal(fixed.events.at(-2), event)
  assert.equal(timing(fixed, time(20)).elapsed, 11000)
  assert.match(summarize(command(fixed, 20))[0], /偏差 -1 秒/)
})
test('P0-14 / 15 / 16 · critical cues displace explanation, route and interruption never replay old countdowns', () => {
  const s = running(
    sample((p) => {
      p.resolved_steps[0].duration_s = 60
    }),
  )
  const explanation = dueCue(s, time(5))
  assert.equal(explanation?.critical, false)
  assert.equal(dueCue(s, time(6))?.critical, true)
  const interrupted = apply(
    s,
    { kind: 'interrupt', version: s.version, text: '输出变化 · 蓝牙断开', origin: 'platform' },
    time(5),
  )
  const resumed = apply(interrupted, { kind: 'recovery', version: s.version }, time(56))
  assert.equal(dueCue(resumed, time(56)), null)
  assert.equal(timing(resumed, time(56)).remaining, 6000)
  assert.equal(dueCue(resumed, time(62))?.critical, true)
  assert.equal(expected(resumed), 'drain_start')
})
test('P0-17 / 18 · same-origin restart and discontinuous boot require physical review, reject fake precision', () => {
  const s = JSON.parse(JSON.stringify(running())) as RunSession
  assert.ok(recovery(s, time(10)).continuous)
  assert.equal(timing(s, time(10)).elapsed, 8000)
  assert.equal(recovery(s, time(1)).requiresEstimate, true)
  const reboot = time(10, 'B')
  assert.equal(timing(s, reboot).elapsed, null)
  assert.throws(() => apply(s, { kind: 'recovery', version: s.version }, reboot))
  const resumed = apply(s, { kind: 'recovery', version: s.version, elapsedMs: 3000 }, reboot)
  assert.ok(resumed.estimated)
  assert.equal(timing(resumed, time(12, 'B')).elapsed, 5000)
  assert.equal(expected(resumed), 'drain_start')
})
test('P0-19 · preview does not claim native permissions, touch works', async () => {
  const { listen, voice, notifications } = await previewDevice.inspect()
  assert.deepEqual([listen, voice, notifications], [false, null, false])
  assert.equal(expected(command(running(), 20)), 'drain_end')
})
test('P0-21 / 23 · display and notification responses are orthogonal to physical state', () => {
  const s = running()
  const black = apply(s, { kind: 'display', version: s.version, text: 'on' }, time(3))
  const alarm = apply(
    black,
    { kind: 'alarm', version: s.version, text: '关闭通知', origin: 'platform' },
    time(20),
  )
  assert.ok(alarm.black)
  assert.equal(stepOf(alarm).light, stepOf(s).light)
  assert.equal(alarm.phase, s.phase)
  assert.ok(timing(alarm, time(21)).due)
})
test('P0-24 · failed persistence cannot advance the physical session or stop elapsed time', () => {
  let current = running()
  const before = current
  assert.throws(() => {
    current = commit(current, command(current, 14), () => {
      throw Error('disk full')
    })
  })
  assert.equal(current, before)
  assert.equal(timing(current, time(16)).remaining, -2000)
})
test('P0-13 / 15 · retrospective recovery commits physical state before prompts resume', () => {
  const s = running()
  const resumed = apply(
    s,
    { kind: 'recovery', version: s.version, recoveryAction: { received: time(20), agoMs: 6000 } },
    time(24),
  )
  assert.equal(expected(resumed), 'drain_end')
  assert.deepEqual(resumed.end, time(14))
  assert.equal(dueCue(resumed, time(24)), null)
  assert.deepEqual(
    resumed.events.slice(-2).map((e) => e.kind),
    ['recovery', 'drain_start'],
  )
  assert.throws(() =>
    apply(
      s,
      { kind: 'recovery', version: s.version, recoveryAction: { received: time(20), agoMs: 19000 } },
      time(24),
    ),
  )
  assert.equal(expected(s), 'drain_start')
})

test('处理中口令仅在完成注入至开始排出之间有效，普通提醒仍可照常使用', () => {
  const plan = sample((p) => {
    const step = p.resolved_steps[0]
    step.duration_s = 120
    step.start = 'fill_start'
    step.end = 'drain_end'
    step.cues = [
      { at_s: 0, text: '【处理中】搅拌' },
      { at_s: 2, text: '检查温度' },
      { at_s: 10, text: '【处理中】搅拌' },
      { at_s: 105, text: '【处理中】开始排出' },
    ]
  })
  let run = createSession(plan, time(0))
  run = apply(run, { kind: 'fill_start', version: run.version }, time(1))
  assert.equal(dueCue(run, time(1)), null)
  assert.equal(dueCue(run, time(3))?.text, '检查温度')
  run = apply(run, { kind: 'fill_end', version: run.version }, time(4))
  assert.equal(dueCue(run, time(11))?.text, '搅拌')
  run = apply(run, { kind: 'drain_start', version: run.version }, time(101))
  assert.equal(dueCue(run, time(106)), null)
  assert.match(dueCue(run, time(121))!.text, /排出完成/)
})
