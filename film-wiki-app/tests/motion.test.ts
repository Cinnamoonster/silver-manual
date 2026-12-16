import assert from 'node:assert/strict'
import { test } from 'node:test'
import { boxPalette, projectFlingSteps, rubberBand, stepSpring } from '../src/ui/motion'
import type { Summary } from '../src/catalog'

test('spring damper converges with realistic inertia and clamps large dt', () => {
  let state = { value: 26, velocity: 420 }
  let settled = false
  let peak = state.value
  for (let i = 0; i < 180; i++) {
    const step = stepSpring(state, 82, 0.016, { stiffness: 185, damping: 18, precision: 0.1 })
    state = step.state
    peak = Math.max(peak, state.value)
    if (step.settled) {
      settled = true
      break
    }
  }
  assert(settled, 'Spring should converge within 3 seconds')
  assert.equal(state.value, 82)
  assert.equal(state.velocity, 0)
  assert(peak > 82 && peak < 110, 'Under-damped fling should exhibit subtle physical overshoot')

  // Large dt spike must stay stable instead of exploding.
  const spike = stepSpring({ value: 0, velocity: 100 }, 90, 5, { stiffness: 200, damping: 20 })
  assert(Number.isFinite(spike.state.value) && Math.abs(spike.state.value) < 500)
})

test('fling step projection distinguishes nudge, flick and hard swipe', () => {
  assert.equal(projectFlingSteps(10, 0), 0)
  assert.equal(projectFlingSteps(-48, -200), 1)
  assert.equal(projectFlingSteps(-140, -1100), 1)
  assert.equal(projectFlingSteps(-220, -1100), 2)
  assert.equal(projectFlingSteps(220, 1100), -2)
  assert(Math.abs(rubberBand(500, 18)) <= 18)
  assert(Math.abs(rubberBand(-500, 18)) <= 18)
})

test('boxPalette derives authentic brand palettes for both hand-tuned and catalog stocks', () => {
  const mk = (id: string, title: string, subtitle: string, tags: string[]): Summary => ({
    id,
    kind: 'film',
    title,
    subtitle,
    summary: '',
    tags,
  })
  const hp5 = boxPalette(mk('pdf-hp5', 'ILFORD HP5 Plus', '黑白负片 · 原厂资料补记', ['黑白', 'ISO 400']))
  assert.equal(hp5.code, 'HP5')
  assert.equal(hp5.speed, 'ISO 400')

  const velvia = boxPalette(mk('fuji05-velvia-50', 'FUJICHROME Velvia 50', '彩色反转片 · 历史汇编', ['RVP', 'ISO 50']))
  assert.equal(velvia.brand, 'FUJICHROME')
  assert.equal(velvia.code, 'RVP')
  assert.equal(velvia.typeTag, '反转')
  assert.equal(velvia.speed, 'ISO 50')

  const acros = boxPalette(mk('fuji05-acros', 'NEOPAN 100 ACROS', '黑白负片 · 历史汇编', ['ISO 100']))
  assert.equal(acros.brand, 'FUJIFILM')
  assert.equal(acros.typeTag, '黑白')
})
