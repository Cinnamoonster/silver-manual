// PREVIEW=http://127.0.0.1:8090 SCREEN_DIR=/tmp/library node scripts/qa-library.mjs
// Point PREVIEW at a build made with the same catalog.db. Never open a personal browser profile.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mkdir, mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { chromium } from 'playwright-core'
import { tsImport } from 'tsx/esm/api'

const { Catalog } = await tsImport('../src/catalog/index.ts', import.meta.url)
const manifest = JSON.parse(readFileSync(new URL('../src/catalog/manifest.json', import.meta.url), 'utf8'))
const db = new DatabaseSync(new URL('../' + manifest.assetFile, import.meta.url), { readOnly: true })
const catalog = new Catalog({ getAllSync: (sql, args) => db.prepare(sql).all(...args) })
const preview = process.env.PREVIEW || 'http://127.0.0.1:8090/'
const dir = process.env.SCREEN_DIR || (await mkdtemp(join(tmpdir(), 'film-library-')))
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
console.log(manifest.databaseName, 'v' + manifest.version, 'Chrome', browser.version(), preview, dir)

class MissingData extends Error {}
function requireData(condition, id) {
  if (!condition) throw new MissingData(id)
}
const results = { PASS: 0, MISSING: 0, FAIL: 0 }
const compact = (text) => String(text).replace(/\s+/g, '')
async function contains(locator, ...parts) {
  const text = compact(await locator.innerText())
  for (const part of parts)
    assert(text.includes(compact(part)), `Missing “${part}” in ${text.slice(0, 125)}`)
}

// Each case gets its own empty, temporary origin storage. Disconnect once the assets have loaded.
async function check(name, run, width = 390) {
  const page = await browser.newPage({
    viewport: { width, height: width === 320 ? 640 : 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  })
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const by = (id) => page.getByTestId('library-' + id).filter({ visible: true })
  const entry = (id) => by('entry-' + id)
  const button = (name) => page.getByRole('button', { name, exact: true }).click()
  const tab = (kind) => by('tab-' + kind).click()
  const query = by('query')
  const shot = async (suffix = '') => {
    await page.screenshot({ path: join(dir, name + suffix + '.png'), scale: 'css' })
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'Horizontal overflow',
    )
  }
  const open = async (id) => {
    const article = catalog.get(id)
    requireData(article, id)
    await entry(id).click()
    await by('detail-' + id).waitFor()
    return article
  }
  const search = async (term, id) => {
    requireData(
      catalog.search(term, undefined, 25).some((s) => s.id === id),
      term + ' → ' + id,
    )
    await query.fill(term)
    await by('list').waitFor()
    await entry(id).waitFor()
  }
  const revealFacts = async () => {
    if (await by('all-facts').count()) await by('all-facts').click()
  }
  try {
    await page.goto(preview, { timeout: 30000 })
    await query.waitFor({ timeout: 15000 })
    await page.context().setOffline(true)
    await run({ page, by, entry, query, search, tab, open, button, revealFacts, shot })
    assert.deepEqual(errors, [])
    results.PASS++
    console.log('PASS', name)
  } catch (error) {
    const reason = error instanceof MissingData ? 'MISSING' : 'FAIL'
    results[reason]++
    console.error(reason, name, error.message, errors)
    await shot('-error').catch(() => {})
  } finally {
    await page.close()
  }
}

async function ids(scope, prefix) {
  const start = 'library-' + prefix + '-'
  return scope
    .getByTestId(new RegExp('^' + start))
    .filter({ visible: true })
    .evaluateAll((nodes, cut) => nodes.map((node) => node.dataset.testid.slice(cut)), start.length)
}

async function paging(kind, { by, tab, query, entry, open, button, shot }) {
  const rows = [...catalog.search('', kind, 100), ...catalog.search('', kind, 26, 100)]
  requireData(rows.length >= 101, kind + ' / 101')
  await tab(kind)
  const list = by('list')
  const more = by('more')
  for (let start = 0; start <= 100; start += 25) {
    if (start > 0) await more.click()
    // RN virtualizes off-screen cells. Walk each page in reading order and check every ID once.
    const batch = rows.slice(start, start + 25)
    await entry(batch[0].id).waitFor()
    for (let i = 0; i < batch.length; i += 5) {
      const group = batch.slice(i, i + 5)
      await entry(group[0].id).scrollIntoViewIfNeeded()
      await entry(group.at(-1).id).waitFor()
      const visible = await ids(list, 'entry')
      assert.equal(new Set(visible).size, visible.length, 'Duplicate rendered rows')
      const at = visible.indexOf(group[0].id)
      assert.deepEqual(
        visible.slice(at, at + group.length),
        group.map((row) => row.id),
      )
    }
    await entry(batch.at(-1).id).scrollIntoViewIfNeeded()
    if (rows[start + 25]) assert.equal(await entry(rows[start + 25].id).count(), 0, 'Extra row visible')
  }
  const target = rows[100].id
  await entry(target).scrollIntoViewIfNeeded()
  const before = await list.evaluate((node) => node.scrollTop)
  assert(before > 0, 'Scroll container was not positioned')
  await open(target)
  await shot('-101')
  await button('返回')
  await entry(target).waitFor()
  const after = await list.evaluate((node) => node.scrollTop)
  assert(Math.abs(before - after) < 40, `Scroll was ${before}, restored to ${after}`)
  const term = kind === 'raw' ? '金200' : 'HP5'
  const [first] = catalog.search(term, kind)
  requireData(first, kind + ' / ' + term)
  await query.fill(term)
  await entry(target).waitFor({ state: 'hidden' })
  await entry(first.id).waitFor()
  assert.equal(await list.evaluate((node) => node.scrollTop), 0)
}

async function currentFeature(page, by) {
  await by('feature-next').waitFor()
  const films = (await ids(page, 'feature')).filter((id) => catalog.get(id)?.kind === 'film')
  assert.equal(films.length, 1, 'Expected one active film on the cover')
  return films[0]
}

async function featured({ page, by, button, shot }) {
  const first = await currentFeature(page, by)
  await by('feature-next').click()
  await by('feature-' + first).waitFor({ state: 'hidden' })
  const second = await currentFeature(page, by)
  assert.notEqual(first, second)
  await shot()
  await by('feature-' + second).click()
  await by('detail-' + second).waitFor()
  await button('返回')
  assert.equal(await currentFeature(page, by), second)
}

async function readStory(key, { page, by, shot }) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await by('story-' + key).waitFor()
  // The first story must open without selecting a tab.
  if (key !== 'mail') await by('story-' + key).click()
  await by('story-open').scrollIntoViewIfNeeded()
  await shot('-shelf')
  await by('story-open').click()
  await by('story-reader').waitFor()
}

async function visitStoryLink(id, { by, button }, ...locators) {
  const item = catalog.get(id)
  requireData(item, id)
  const link = by('story-link-' + id)
  if (item.kind !== 'film') await contains(link, item.title, ...locators)
  await link.click()
  await by('detail-' + id).waitFor()
  await button('返回')
  await by('story-reader').waitFor()
}

async function mailStory(ui) {
  const { by, shot } = ui
  await readStory('mail', ui)
  // The counter may also display a fixed total of 04.
  const step = async (number) => {
    await by('mail-step')
      .filter({ hasText: new RegExp('^\\D*' + number + '\\b') })
      .waitFor()
    await by('mail-object').and(ui.page.locator('[aria-busy="false"]')).waitFor()
  }
  await step('01')
  await shot('-box')
  await by('mail-next').click()
  await step('02')
  await shot('-opened')
  await by('mail-object').tap()
  await step('03')
  await shot('-lab')
  await by('mail-next').click()
  await step('04')
  await shot('-return')
  await visitStoryLink('S005', ui)
  await step('04')
  await by('mail-next').click()
  await step('01')
  await ui.page.emulateMedia({ reducedMotion: 'no-preference' })
  await by('mail-object').tap()
  await step('02')
  const center = await point(by('mail-object'))
  await drag(ui.page, { ...center, y: center.y - 40 }, { ...center, y: center.y - 104 })
  await step('03')
}

async function rollStory(ui) {
  const { by, button, search, open, shot } = ui
  const position = by('roll-position')
  await readStory('roll', ui)
  await contains(position, '12')
  await drag(ui.page, await point(by('roll-frame-1')), await point(by('roll-frame-11')))
  await position.filter({ hasText: /11\s*\/\s*12/ }).waitFor()
  await by('roll-frame-6').tap()
  await position.filter({ hasText: /06\s*\/\s*12/ }).waitFor()
  await shot('-66')
  await by('ratio-69').click()
  await contains(position, '/ 08')
  await by('roll-frame-8').tap()
  await position.filter({ hasText: /08\s*\/\s*08/ }).waitFor()
  await shot('-69')
  await visitStoryLink('doc-hp5', ui, 'p.1')
  await visitStoryLink('S027', ui, 'p.55')
  await contains(position, '08 / 08')
  await by('ratio-66').click()
  await contains(position, '/ 12')
  await visitStoryLink('pdf-hp5', ui)
  await button('返回')

  await search('HP5', 'pdf-hp5')
  await open('pdf-hp5')
  // The story can also be reached directly from the article on the new layout.
  assert.equal(await by('story-from-roll').count(), 1)
  await button('120')
  assert.equal(await by('story-from-roll').count(), 1)
  await by('story-from-roll').click()
  await by('story-reader').waitFor()
  await contains(position, '12')
  await button('返回')
  await contains(by('detail-pdf-hp5'), '物件示意 · 120')
  await by('story-from-roll').waitFor()
  await shot('-topic')
}

async function cinemaStory(ui) {
  const { by, shot } = ui
  const film = catalog.get('F011')
  await readStory('cinema', ui)
  for (const [id, source] of [
    ['W001', 'S047'],
    ['W002', 'S048'],
  ]) {
    const work = catalog.get(id)
    requireData(
      film?.related.some((r) => r.id === id) && work?.sources.some((s) => s.id === source),
      'F011 → ' + id + ' → ' + source,
    )
    if (id === 'W002') await by('cinema-' + id).click()
    await contains(by('story-reader'), work.summary)
    await shot('-' + id)
    await visitStoryLink(id, ui)
    await visitStoryLink(source, ui)
    await contains(by('story-reader'), work.summary)
  }
  await visitStoryLink('F011', ui)
  await by('cinema-W001').click()
  await by('story-link-W001').waitFor()
  await by('story-link-F011').click()
  await ui.open('W002')
  await by('story-from-cinema').click()
  await by('story-link-W002').waitFor()
  await by('story-link-S048').waitFor()
  assert.equal(await by('story-link-S047').count(), 0)
  await ui.button('返回')
  await by('story-open').waitFor()
}

async function point(locator, fraction = 0.5) {
  const rect = await locator.boundingBox()
  assert(rect, 'Gesture target missing')
  return { x: rect.x + rect.width * fraction, y: rect.y + rect.height / 2 }
}

// Chromium handles the gesture through its normal touch and scroll arbitration.
// Observe the loupe while the finger is down, before releasing the drag.
async function drag(page, from, to, hold, moved) {
  const session = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  try {
    await touch('touchStart', from)
    await hold?.()
    for (let i = 1; i <= 8; i++) {
      await touch('touchMove', {
        x: from.x + ((to.x - from.x) * i) / 8,
        y: from.y + ((to.y - from.y) * i) / 8,
      })
    }
    await moved?.()
  } finally {
    await touch('touchEnd')
    await session.detach()
  }
}

async function alphabet({ page, by, tab, entry, query, open, button, shot }) {
  await tab('film')
  await by('rail').waitFor()
  const letters = await ids(by('rail'), 'letter')
  assert.deepEqual(letters, [...new Set(letters)].sort())
  const start = await point(by('letter-K'))
  const end = await point(by('letter-I'))
  await drag(
    page,
    start,
    end,
    () => by('loupe').filter({ hasText: 'K' }).waitFor(),
    async () => {
      await by('loupe').filter({ hasText: 'I' }).waitFor()
      await shot('-loupe')
    },
  )
  await by('loupe').waitFor({ state: 'hidden' })
  // Check the first I entry before clicking it, since Playwright can scroll a missing target into view.
  const first = (await ids(page, 'entry')).find((id) => /^I/i.test(catalog.get(id)?.title))
  assert(first, 'I section missing')
  const row = entry(first)
  const position = () =>
    row.evaluate(async (node) => {
      const end = performance.now() + 2000
      let last
      while (performance.now() < end) {
        await new Promise(requestAnimationFrame)
        const { top, left, height, width } = node.getBoundingClientRect()
        const center = document.elementFromPoint(left + width / 2, top + height / 2)
        if (top === last && center && node.contains(center)) return top
        last = top
      }
      throw Error('Letter did not reach the first film')
    })
  const before = await position()
  await shot()
  await open(first)
  await button('返回')
  assert(Math.abs((await position()) - before) < 8, 'Lost alphabet position on return')
  await query.fill('HP5')
  await by('rail').waitFor({ state: 'hidden' })
  await entry('pdf-hp5').waitFor()
  await query.fill('')
  await by('rail').waitFor()
}

async function carton({ page, by, shot }) {
  const first = await currentFeature(page, by)
  await by('feature-' + first).click()
  await by('detail-' + first).waitFor()
  await by('box').waitFor()
  const face = (hasText) => by('face').filter({ hasText }).waitFor()
  await face('正面')
  await shot('-front')
  const object = by('object')
  await drag(page, await point(object, 0.7), await point(object, 0.3))
  await face('端面')
  await shot('-end')
  await by('reset').click()
  await face('正面')
  for (const label of ['端面', '背面', '侧面', '正面']) {
    await by('turn').click()
    await face(label)
    if (label === '背面') await shot('-back')
  }
  await by('box').click()
  await face('端面')
  await by('box').click()
  await face('背面')
  await by('box-sources').click()
  const citations = by('section-sources')
  const firstRef = catalog.get(first).sources[0]
  requireData(firstRef, first + ' citation')
  await contains(citations, firstRef.title)
  assert(await citations.evaluate((node) => node.getBoundingClientRect().top < innerHeight - 110))
  await shot('-sources')
}

async function formats({ page, by, search, open, button, shot }) {
  await search('HP5', 'pdf-hp5')
  await open('pdf-hp5')
  await by('box').waitFor()
  await shot('-box')
  const targets = ['135', '120', '页片']
  // The thumb returns to the original controls, even after the object changes shape.
  const positions = await Promise.all(
    targets.map((name) => point(page.getByRole('button', { name, exact: true }))),
  )
  for (const [i, format] of targets.entries()) {
    await page.touchscreen.tap(positions[i].x, positions[i].y)
    await by('box').waitFor({ state: 'hidden' })
    await by('turn').waitFor({ state: 'hidden' })
    const now = await point(page.getByRole('button', { name: format, exact: true }))
    assert(Math.abs(now.y - positions[i].y) < 1, 'Format controls shifted after switching to ' + format)
    await contains(by('detail-pdf-hp5'), '物件示意 · ' + format)
    await shot('-' + format)
  }
  await button('纸盒')
  await by('box').waitFor()
  await by('turn').waitFor()
}

async function sleeve({ by, search, open, shot, page }) {
  const hit = catalog.search('富士 Velvia', 'film', 25).find((item) => item.title.endsWith('100F'))
  requireData(hit, 'Velvia 100F')
  await search('富士 Velvia', hit.id)
  const article = await open(hit.id)
  await contains(by('detail-' + hit.id), '资料摘录', '档案卡')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await by('box').click()
  await by('face').filter({ hasText: '背面' }).waitFor()
  await contains(by('box'), article.sources[0].id)
  await shot()
  await by('box').click()
  assert(
    await by('section-sources').evaluate((node) => node.getBoundingClientRect().top < innerHeight - 110),
  )
}

async function compare({ page, by, button, shot }) {
  await by('compare-open').click()
  const column = async (side) => {
    const cell = by(side)
    await cell.waitFor()
    const links = await ids(cell, 'compare-read')
    assert.equal(links.length, 1, side + ' must link to one article')
    const article = catalog.get(links[0])
    requireData(article?.kind === 'film', links[0])
    const values = article.facts
      .filter((fact) => /手册标记|规格/.test(fact.label))
      .map((fact) => fact.value)
    requireData(values.length >= 2 && article.sources.length, article.id + ' specifications')
    await contains(cell, article.title, ...values, article.sources[0].id)
    return article.id
  }
  const left = await column('left')
  const right = await column('right')
  assert.notEqual(left, right)
  const other = (await ids(page, 'compare')).find(
    (id) => id !== left && id !== right && catalog.get(id)?.kind === 'film',
  )
  assert(other, 'No third manual entry available')
  await by('compare-' + other).click()
  await by('compare-read-' + other).waitFor()
  assert.equal(await column('left'), left)
  assert.equal(await column('right'), other)
  await shot()
  await by('compare-read-' + other).click()
  await by('detail-' + other).waitFor()
  await button('返回')
  assert.equal(await column('right'), other)
  assert.equal(await column('left'), left)

  const stock = catalog
    .get(left)
    .sources.flatMap((row) => catalog.get(row.id).related)
    .find(
      (row) =>
        row.kind === 'film' &&
        /NEOPAN/.test(row.title) &&
        !catalog.get(row.id).facts.some((f) => f.label === '手册标记'),
    )
  requireData(stock, 'Handbook entry without a designation')
  await by('compare-target-left').click()
  await by('compare-query').fill('不存在的册内记录')
  await contains(page.locator('body'), '已保留当前两栏')
  await by('compare-query').fill('NEOPAN')
  await by('compare-' + left).waitFor({ state: 'hidden' })
  await by('compare-' + stock.id).click()
  await by('compare-read-' + stock.id).waitFor()
  await contains(by('left'), stock.title, '标记未收录', '本条未收录')
  assert.equal(await column('right'), other)
  // Let both columns reflow after replacing a short value with a multiline value.
  for (const label of ['手册所列规格举例', '用途与特点']) {
    const fields = page.getByText(label, { exact: true }).filter({ visible: true })
    assert.equal(await fields.count(), 2)
    const aligned = await fields.evaluateAll(async (nodes) => {
      const end = performance.now() + 2000
      while (performance.now() < end) {
        await new Promise(requestAnimationFrame)
        const [a, b] = nodes.map((node) => node.getBoundingClientRect().top)
        if (Math.abs(a - b) < 2) return true
      }
      return false
    })
    assert(aligned, 'Uneven columns for ' + label)
  }
  await shot('-missing')
  await button('清空册内查找')
  await by('compare-' + left).waitFor()
  const shared = catalog
    .get('S027')
    ?.related.filter((row) => row.kind === 'film' && row.tags.includes('CH'))
  requireData(shared?.length === 3, 'S027 shared CH designation')
  await by('compare-query').fill('ch')
  await by('compare-' + shared[0].id)
    .getByText('CH', { exact: true })
    .waitFor()
  const matchingIds = (await ids(page, 'compare')).filter((id) => catalog.get(id)?.kind === 'film')
  assert.deepEqual(
    matchingIds.slice(0, shared.length),
    shared.map((row) => row.id),
  )
  for (const item of shared) await contains(by('compare-' + item.id), 'CH', item.title)
  await shot('-shared')
}

async function topics({ page, by, tab, entry, query, shot }) {
  const term = '反转'
  const initial = catalog.search('', 'process', 26)
  const hits = catalog.search(term, 'process', 26)
  requireData(initial.length === 26 && hits.length > 1 && hits.length < 26, 'Process paging and reset')
  await tab('process')
  await by('more').click()
  await entry(initial[25].id).waitFor()
  await query.fill(term)
  await by('more').waitFor({ state: 'hidden' })
  await entry(hits[0].id).waitFor()
  // Pick a tag that narrows the query and would return additional rows on its own.
  const tags = new Set(hits.flatMap((hit) => hit.tags))
  const tag = (await ids(page, 'topic')).find((name) => {
    if (!tags.has(name)) return false
    const count = catalog.search(term + ' ' + name, 'process', 26).length
    return count > 0 && count < hits.length && count < catalog.search(name, 'process', 26).length
  })
  assert(tag, 'No matching topic chip')
  const subset = catalog.search(term + ' ' + tag, 'process', 26).map((hit) => hit.id)
  const outside = hits.find((hit) => !subset.includes(hit.id))
  await by('topic-' + tag).click()
  await entry(outside.id).waitFor({ state: 'hidden' })
  await entry(subset.at(-1)).waitFor()
  assert.deepEqual(await ids(by('list'), 'entry'), subset)
  await shot()
  await by('topic-reset').click()
  await entry(outside.id).waitFor()
  assert.equal(await query.inputValue(), term)
  assert.equal(await by('list').evaluate((node) => node.scrollTop), 0)
}

async function jump(by, section) {
  const target = by('section-' + section)
  await by('jump-' + section).click()
  // Do not scroll the target in the test. Check that a tap actually brought
  // its leading content into the reader, clear of the header and sticky footer.
  const landed = await target.evaluate(async (node) => {
    const end = performance.now() + 2500
    let lastTop
    while (performance.now() < end) {
      await new Promise(requestAnimationFrame)
      const rect = node.getBoundingClientRect()
      const point = document.elementFromPoint(rect.left + rect.width / 2, rect.top + 16)
      if (point && node.contains(point) && rect.top === lastTop) return true
      lastTop = rect.top
    }
    return false
  })
  assert(landed, 'Did not reach ' + section)
}

async function sectionLinks({ search, open, by, shot }) {
  await search('5207', 'F001')
  const film = await open('F001')
  await shot('-film')
  const id = 'proc-5207-reversal'
  requireData(film.sources.length && film.related.some((s) => s.id === id), 'F001 references')
  await jump(by, 'sources')
  await jump(by, 'related')
  await open(id)
  await jump(by, 'research')
  await shot()
}

async function evidence(article, index, { by }) {
  const id = article.facts[index]?.assertion_id
  requireData(id, article.id + ' fact ' + index)
  const [claim] = catalog.assertions([id])
  requireData(claim, id)
  await by('evidence-' + id).click()
  await contains(
    by('fact-' + id),
    claim.locator,
    claim.status,
    claim.version ?? '',
    ...claim.conditions,
    ...claim.conflicts,
    ...(claim.missing_fields ?? []),
  )
}

async function citedLead(scope, article, fact) {
  requireData(fact?.value, article.id + ' purpose')
  const text = await scope.innerText()
  assert.equal(text.split(fact.value).length - 1, 1, 'Expected one original ' + fact.assertion_id)
  for (const sentence of article.summary.split('。').filter(Boolean)) {
    if (article.facts.some((f) => f.source_ids.length && compact(f.value).includes(compact(sentence))))
      continue
    assert(!compact(text).includes(compact(sentence)), 'Uncited summary in ' + article.id)
  }
}

async function filmReferences({ tab, open, by, button, revealFacts }) {
  await tab('film')
  let facts = 0
  let offset = 0
  for (;;) {
    const rows = catalog.search('', 'film', 26, offset)
    for (const { id } of rows.slice(0, 25)) {
      const article = await open(id)
      await revealFacts()
      const claims = catalog.assertions(article.facts.map((f) => f.assertion_id))
      for (const f of article.facts) {
        const claim = claims.find((c) => c.id === f.assertion_id)
        requireData(claim, f.assertion_id)
        await contains(by('fact-' + claim.id), f.value)
        const link = by('evidence-' + claim.id)
        if (claim.locator.startsWith('wiki_payload.json')) {
          await contains(link, '资料卡', id, ...claim.source_ids)
        } else {
          const pages = claim.locator.match(/p\.\s*\d+/g) ?? []
          const source = article.sources.find((s) => s.id === claim.source_ids[0])
          await contains(
            link,
            ...(claim.source_ids.length === 1 && source ? [source.title] : claim.source_ids),
            ...pages,
          )
        }
        facts++
      }
      await button('返回')
      offset++
    }
    if (rows.length <= 25) break
  }
  requireData(facts, 'film references')
  console.log('Checked', offset, 'films and', facts, 'attributed facts')
}

async function citedFilm(ui) {
  const { by, button, revealFacts, shot } = ui
  const article = catalog.get('pdf-hp5')
  const source = article?.sources.find((s) => s.id === 'doc-hp5')
  const facts = ['use', 'rating', 'base', 'equipment'].map((field) =>
    article?.facts.find((f) => f.assertion_id === 'pdf-hp5:' + field),
  )
  requireData(source && facts.every((f) => f?.source_ids.includes(source.id)), 'pdf-hp5 → doc-hp5')
  const [purpose] = facts
  const feature = by('feature-' + article.id)
  const reference = by('reference-' + article.id)
  await citedLead(feature, article, purpose)
  await contains(reference, source.title, 'p.1')
  assert.equal(await reference.getAttribute('role'), 'button')
  assert.equal(await feature.getByTestId('library-reference-' + article.id).count(), 0)
  await shot('-home')
  await reference.click()
  await contains(by('detail-' + source.id), source.title)
  await button('返回')
  await feature.click()

  const detail = by('detail-' + article.id)
  await citedLead(detail, article, purpose)
  await contains(by('evidence-' + purpose.assertion_id), source.title, 'p.1')
  await shot('-detail')
  for (const fact of facts) {
    const row = by('fact-' + fact.assertion_id)
    await contains(row, fact.value)
    await evidence(article, article.facts.indexOf(fact), ui)
    await contains(row, source.title)
    if (fact === purpose) {
      await row.evaluate((node) => node.scrollIntoView({ block: 'start' }))
      await shot('-evidence')
    }
    await by('evidence-' + fact.assertion_id).click()
    if (fact === purpose) await revealFacts()
  }
  await citedLead(detail, article, purpose)
}

async function processPage(film, term, id, { search, open, page, by, shot }) {
  await search(term, film)
  const article = await open(film)
  if (film === 'F002') {
    const purpose = article.facts.find((f) => f.label === '设计用途')
    await citedLead(by('detail-' + film), article, purpose)
    const citation = by('evidence-' + purpose.assertion_id)
    await contains(citation, '资料卡')
    assert.doesNotMatch(await citation.innerText(), /\bp\.\s*\d|第\s*\d+\s*页/i)
    await shot('-film')
    await evidence(article, article.facts.indexOf(purpose), { by })
    await citation.click()
  }
  requireData(
    article.related.some((s) => s.id === id),
    film + ' → ' + id,
  )
  const process = await open(id)
  assert.equal(await page.getByRole('button', { name: /启动|开始计时|选定配方|执行配方/ }).count(), 0)
  return process
}

async function observations(process, expected, { by, shot }) {
  requireData(process.observations.length === expected, process.id + ' records ' + expected)
  for (const row of process.observations) {
    const header = by('observation-' + row.id)
    const body = by('observation-body-' + row.id)
    if (!(await body.count())) await header.click()
    await contains(header, row.owner, row.date, row.outcome_reported, row.film)
    await contains(body, row.assertion_id, ...row.missing_fields)
    for (const { label, value, unit } of row.parameters) {
      const shown =
        value === null ? '原文未说明' : typeof value === 'boolean' ? (value ? '是' : '否') : value
      await contains(
        body,
        value === null && unit ? label + '（' + unit + '）' + shown : label + shown + (unit || ''),
      )
    }
    if (
      row.id.startsWith('5207-') ||
      /局部正负像/.test(row.outcome_reported) ||
      row.parameters.some((p) => p.value === '1:15')
    ) {
      await header.evaluate((node) => node.scrollIntoView({ block: 'start' }))
      await shot('-' + row.id)
    }
  }
}

try {
  await check(
    'reader-trail',
    async ({ by, entry, search, open, button, shot, query }) => {
      await search('5294', 'F011')
      await open('F011')
      await open('W002')
      await open('S048')
      await by('trail').click()
      await by('trail-W002').click({ trial: true })
      await shot('-path')
      await button('关闭足迹')
      await by('detail-S048').waitFor()
      await by('trail').click()
      await by('trail-F011').click()
      await by('detail-F011').waitFor()
      await by('trail').click()
      assert.equal(await by('trail-W002').count(), 0)
      await by('trail-home').click()
      await entry('F011').waitFor()
      assert.equal(await query.inputValue(), '5294')
    },
    320,
  )
  await check('deep-reader', async ({ by, search, open, button }) => {
    await search('5294', 'F011')
    const chain = [
      'F011',
      'S048',
      'W002',
      'proc-e6',
      'S077',
      'proc-c41-film-in-e6',
      'S072',
      'proc-e6-film-in-c41',
    ]
    for (const id of chain) await open(id)
    await by('trail').click()
    await by('trail-proc-e6').click()
    await by('detail-proc-e6').waitFor()
    await button('返回')
    await by('detail-W002').waitFor()
  })
  await check(
    'directory-bridge',
    async ({ page, tab, by, query, entry, open, button, shot }) => {
      const q = ['Portra 400', 'GP3', 'SHD 100', 'Kodachrome'].find(
        (word) => !catalog.search(word, 'film', 1).length && catalog.search(word, 'raw', 4).length === 4,
      )
      requireData(q, 'Directory-only term with four records')
      const rows = catalog.search(q, 'raw', 4)
      await tab('film')
      await query.fill(q)
      await by('raw-all').waitFor()
      await entry(rows[2].id).waitFor()
      assert.deepEqual(
        await ids(page, 'entry'),
        rows.slice(0, 3).map((row) => row.id),
      )
      await shot()
      await open(rows[1].id)
      await button('返回')
      await by('raw-all').click()
      await entry(rows[3].id).waitFor()
      assert.equal(await query.inputValue(), q)
      await query.fill('HP5')
      await tab('film')
      await entry('pdf-hp5').waitFor()
      await by('raw-all').waitFor()
      assert((await ids(page, 'entry')).every((id) => catalog.get(id)?.kind === 'film'))
    },
    320,
  )
  await check('story-mail', mailStory)
  await check('story-roll', rollStory, 320)
  await check('story-cinema', cinemaStory)
  await check('cited-film', citedFilm)
  await check('film-references', filmReferences)
  await check('alphabet', alphabet, 320)
  await check('carton', carton)
  await check('sleeve', sleeve, 320)
  await check('formats', formats, 320)
  await check('featured', featured, 320)
  await check('compare', compare, 320)
  await check('topics', topics, 320)
  await check('section-links', sectionLinks, 320)
  for (const kind of ['raw', 'source']) await check(kind, (ui) => paging(kind, ui))
  await check('aliases', async ({ query, tab, entry, shot }) => {
    for (const [term, title] of [
      ['炮塔400', /Portra 400/i],
      ['金200', /Gold 200/i],
    ]) {
      const hits = catalog.search(term, 'raw', 25)
      requireData(hits.length >= 2 && title.test(hits[0].title), term)
      await query.fill(term)
      await tab('raw')
      await contains(entry(hits[0].id), '目录线索', hits[0].title)
      await entry(hits[1].id).waitFor()
      await shot('-' + term)
      await tab('all')
      assert.equal(await query.inputValue(), term)
      await entry(hits[0].id).waitFor()
    }
  })
  await check('velvia', async ({ search, open, button, revealFacts, by, shot }) => {
    const term = '富士 Velvia'
    const hits = catalog.search(term, 'film').filter((f) => /Velvia 100F?$/.test(f.title))
    requireData(hits.length === 2, term + ' 100 / 100F')
    await search(term, hits[0].id)
    await shot('-results')
    for (const hit of hits) {
      const article = await open(hit.id)
      const detail = by('detail-' + hit.id)
      await contains(detail, '2005', hit.title)
      await shot('-' + hit.id)
      await revealFacts()
      for (const fact of article.facts.filter((f) => /手册标记|规格/.test(f.label))) {
        await contains(by('fact-' + fact.assertion_id), fact.value)
      }
      await button('返回')
    }
  })
  await check('work', async ({ search, open, button, by, shot }) => {
    await shot('-home')
    await search('5294', 'F011')
    const film = await open('F011')
    requireData(
      film.related.some((s) => s.id === 'W001'),
      'F011 → W001',
    )
    const work = await open('W001')
    requireData(
      work.sources.some((s) => s.id === 'S047'),
      'W001 → S047',
    )
    await contains(by('detail-W001'), work.title)
    await shot()
    await open('S047')
    await button('返回')
    await by('detail-W001').waitFor()
    await button('返回')
    await by('detail-F011').waitFor()
  })
  await check('bookmarks', async (ui) => {
    const { search, query, open, entry, button, tab, revealFacts, shot } = ui
    await search('5207', 'F001')
    const film = await open('F001')
    await button('收藏')
    await revealFacts()
    await evidence(film, 0, ui)
    await shot('-citation')
    await button('返回')
    await tab('star')
    await query.fill('')
    await entry('F001').waitFor()
    await query.fill('HP5')
    await entry('F001').waitFor({ state: 'hidden' })
    assert.equal(await entry('pdf-hp5').count(), 0)
    await query.fill('')
    await open('F001')
    await button('取消收藏')
    await button('返回')
    await entry('F001').waitFor({ state: 'hidden' })
  })
  await check('orwo', async (ui) => {
    const process = await processPage('F008', 'UN54', 'proc-orwo-un54', ui)
    requireData(
      process.sources.some((x) => x.id === 'S033'),
      'proc-orwo-un54 → S033',
    )
    await contains(ui.by('stages'), ...process.stages)
    const source = await ui.open('S033')
    requireData(source.documents.length >= 3, 'S033 documents')
    for (const doc of source.documents) {
      await contains(ui.by('document-' + doc.id), doc.title, doc.version, doc.basis, doc.pages + ' 页')
    }
    await ui.by('documents').evaluate((node) => node.scrollIntoView({ block: 'start' }))
    await ui.shot()
    const doc = source.documents[0]
    await ui.by('document-check-' + doc.id).click()
    await contains(ui.by('document-' + doc.id), doc.sha256)
  })
  await check('foma', async (ui) => {
    const process = await processPage('F004', 'Foma', 'proc-foma-reversal', ui)
    await ui.revealFacts()
    const fact = process.facts.findIndex((f) => f.assertion_id === 'proc-foma-reversal:REV02-C03')
    requireData(fact >= 0, 'F004 2003 / 2026')
    requireData(
      /再曝光均|再曝光相同/.test(process.facts[fact].value) && /B2/.test(process.facts[fact].value),
      'F004 re-exposure and B2 comparison',
    )
    await contains(ui.by('fact-' + process.facts[fact].assertion_id), process.facts[fact].value)
    await evidence(process, fact, ui)
    await ui.shot()
  })
  await check('5207', async (ui) => {
    const process = await processPage('F001', '5207', 'proc-5207-reversal', ui)
    await observations(process, 2, ui)
  })
  await check('blank-duration', async (ui) => {
    const id = 'proc-vision200t-e6'
    await ui.search('200T', id)
    const process = await ui.open(id)
    await observations(process, 1, ui)
    await ui.shot()
  })
  await check('saved-alias', async (ui) => {
    const [result] = catalog.search('金200', 'raw')
    requireData(result, '金200')
    await ui.search('金200', result.id)
    await ui.open(result.id)
    await ui.button('收藏')
    await ui.button('返回')
    await ui.tab('star')
    await ui.entry(result.id).waitFor()
    await ui.query.fill('炮塔400')
    await ui.entry(result.id).waitFor({ state: 'hidden' })
  })
  await check('aero', async (ui) => {
    const process = await processPage('F002', 'Aero', 'proc-aero-hybrid-reversal', ui)
    requireData(
      process.observations.some((o) => o.parameters.some((p) => p.value === '1:15')),
      'Aero 1:15',
    )
    requireData(
      process.observations.some((o) => /局部正负像/.test(o.outcome_reported)),
      'Aero failure report',
    )
    await jump(ui.by, 'stages')
    await contains(ui.by('section-stages'), ...process.stages)
    await jump(ui.by, 'research')
    await contains(ui.by('section-research'), '相关记录', process.observations[0].outcome_reported)
    await ui.shot('-records')
    await observations(process, 7, ui)
  })
  await check('chronology', async ({ by, tab, query, open, shot }) => {
    await tab('source')
    await query.fill('5294')
    const source = await open('S038')
    requireData(
      source.chronology.some((c) => c.code === '5294'),
      'S038 / 5294',
    )
    await by('code-query').fill('5294')
    await contains(by('code-5294'), '1983', '第2条')
    await by('chronology').evaluate((node) => node.scrollIntoView({ block: 'start' }))
    await shot()
    await by('code-query').fill('5738')
    await contains(by('code-5738'), '待核')
  })
  if (manifest.version >= 3) {
    await check('v3-sections-and-home', async ({ by, query, tab, entry, open, shot }) => {
      await by('home-stories').waitFor()
      await by('home-brands').waitFor()
      await by('home-packaging').waitFor()
      await shot('-home')
      await by('home-stories').scrollIntoViewIfNeeded()
      await shot('-shelves')

      // Story tab paging (>25 stories)
      await tab('story')
      await entry('story-01').waitFor()
      await by('more').click()
      await entry('story-29').waitFor()

      // Brand tab + Era archive entry
      await tab('brand')
      await entry('kodak').waitFor()
      await query.fill('公元')
      await entry('era').waitFor()
      await open('era')
      await contains(by('detail-era'), '公元')
      await by('section-related').waitFor()
    })
    await check('v3-new-films-and-links', async ({ by, query, tab, entry, open, shot }) => {
      // Search 金200 on film tab → formal topic first + companion packaging/story shortcuts
      await tab('film')
      await query.fill('金200')
      await entry('film-gold-200').waitFor()
      await by('companion-packaging').waitFor()
      await by('companion-story').waitFor()
      await open('film-gold-200')
      await by('section-related').waitFor()
      await by('hero-flight').waitFor({ state: 'detached' }).catch(() => {})
      // Expand lazy evidence drawer on a candidate packaging link
      const goldLinks = catalog.get('film-gold-200')?.links ?? []
      const pkgLink = goldLinks.find((l) => l.relation === 'candidate')
      requireData(pkgLink, 'gold-200 candidate link')
      await by('link-evidence-' + pkgLink.id).scrollIntoViewIfNeeded()
      await by('link-evidence-' + pkgLink.id).click()
      await by('link-claims-' + pkgLink.id).waitFor()
      await contains(by('linked-' + pkgLink.id), '待确认同款')
      // Confirm raw git commit hashes and FPA code are stripped from user-facing claims
      const claimText = await by('link-claims-' + pkgLink.id).innerText()
      assert.doesNotMatch(claimText, /a1bc0a51|\bFPA\b|核对状态|只读/)
      await shot('-gold-links')
    })
    await check('v3-story-dedup-and-packaging', async ({ by, query, tab, open, shot }) => {
      // Story 13: Kodak 2-shot trial roll — body appears once, linked to packaging UUID
      await tab('story')
      await query.fill('试用卷')
      const s13 = await open('story-13')
      const detailText = await by('detail-story-13').innerText()
      const firstSentence = s13.summary.slice(0, 14)
      assert.equal(
        detailText.split(firstSentence).length - 1,
        1,
        'Story summary should not duplicate the opening sentence of :body',
      )
      await shot('-story13')
      // Follow linked packaging exhibit placard
      await by('entry-96dd905b730e446fbe34b5daef15ac3c').scrollIntoViewIfNeeded()
      await open('96dd905b730e446fbe34b5daef15ac3c')
      await by('placard-96dd905b730e446fbe34b5daef15ac3c').waitFor()
      await shot('-placard')
    })
    await check('v3-lucky-c200-and-exhibit-bridge', async ({ by, query, tab, open, button }) => {
      // Lucky C200 120 vs 135 must show 明确差异 and NOT equate to Fujicolor C200
      await tab('packaging')
      await query.fill('乐凯 C200')
      await open('c6cdb442b65a4e83ac71331c8fffe6f8')
      await by('placard-c6cdb442b65a4e83ac71331c8fffe6f8').waitFor()
      await contains(by('linked-417dc63303e24ed58b36a4fbe55ab0cc'), '规格不同')
      await button('返回')
      await query.fill('')
      await tab('all')
      // Exhibit shelf (mail) bridges directly to story-02
      await by('story-open').click()
      await by('story-reader').waitFor()
      await by('story-link-story-02').click()
      await by('detail-story-02').waitFor()
    })
  }
  console.log(results)
  if (results.FAIL || results.MISSING) process.exitCode = results.FAIL ? 1 : 2
} finally {
  db.close()
  await browser.close()
}
