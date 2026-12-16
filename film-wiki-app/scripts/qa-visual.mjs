// Exercise the actual exported file with no server, user profile or network.
import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright-core'

const url = new URL(
  '../../reference/visual-2026-12-15/research.html',
  import.meta.url,
)
const dir = await mkdtemp(join(tmpdir(), 'film-visual-'))
const browser = await chromium.launch({ channel: 'chrome', headless: true })
console.log(dir)
try {
  const errors = []
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1336, height: 900 },
  })
  page.setDefaultTimeout(5000)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('request', (request) => {
    if (!request.url().startsWith('file:')) errors.push(request.url())
  })
  const count = async (n) =>
    assert.match(await page.innerText('#count'), new RegExp('^' + n + ' '))
  const cards = page.locator('#grid .card')
  const btn = (name) => page.getByRole('button', { name, exact: true })
  const shot = async (name) => {
    await page.evaluate(async () => {
      const visible = [...document.images].filter(
        (img) => img.getBoundingClientRect().top < innerHeight,
      )
      await Promise.all(visible.map((i) => i.decode()))
    })
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
    assert(
      await page.locator('.stage .shot img').evaluateAll((images) =>
        images.every((image) => {
          const frame = image.closest('.stage').getBoundingClientRect()
          const rect = image.getBoundingClientRect()
          return (
            rect.left >= frame.left - 1 &&
            rect.right <= frame.right + 1 &&
            Math.abs(
              (rect.width * image.naturalHeight) / image.naturalWidth -
                rect.height,
            ) <= 1
          )
        }),
      ),
      name,
    )
    await page.screenshot({ path: join(dir, name + '.png') })
  }
  await page.goto(url.href)
  assert.deepEqual(errors, [])
  await count(616)
  await shot('shelf')
  await page.fill('#q', '0e16f7ae50164c658acd22b8d62e52aa')
  await count(1)
  assert.match(await cards.first().innerText(), /GP3/)
  await page.fill('#q', '00461_000.jpg')
  await count(1)
  assert.match(await cards.first().innerText(), /Natura/i)
  await page.click('#reset')
  await page.selectOption('#filter', 'pair')
  await count(196)
  await page.selectOption('#filter', 'reviewed')
  await count(35)
  await page.fill('#q', '乐凯C200')
  await count(2)
  await page.selectOption('#format', '120')
  await count(1)
  await cards.first().click()
  assert.match(await page.innerText('#modal'), /6242/)
  await btn('定位盒标').click()
  assert(await page.locator('.position').isVisible())
  await shot('box')
  await page.locator('.thumbs button').nth(1).click()
  assert.equal(
    await page.locator('.tools a').first().getAttribute('href'),
    'fpa/preview/00473_001.jpg',
  )
  await page.locator('.related').first().click()
  assert.match(await page.innerText('#modal'), /016164/)
  assert.equal(await page.locator('.related').count(), 2)
  await page.click('#back')
  assert.equal(await page.innerText('#subject'), 'C200')
  await page.keyboard.press('Escape')
  await page.click('#reset')
  await page.fill('#q', '上海 GP3')
  await count(1)
  await cards.first().click()
  assert.equal(await page.locator('.related').count(), 2)
  assert.match(await page.innerText('#modal'), /127/)
  await page.click('#close')
  await page.locator('#tabs button').filter({ hasText: '品牌标识' }).click()
  await count(20)
  await shot('brands')
  await page.selectOption('#filter', 'organization')
  await count(2)
  await cards.first().click()
  assert.match(await page.innerText('#modal'), /企业参照/)
  await page.click('#close')
  await page.locator('#tabs button').filter({ hasText: '原始目录' }).click()
  await count('8,710')
  await page.selectOption('#filter', 'held')
  await count(11)
  assert.equal(await page.locator('#grid img').count(), 0)
  await page.click('#reset')
  await page.fill('#q', '015290')
  assert.match(await cards.first().innerText(), /4998/)
  await cards.first().click()
  assert.match(await page.innerText('#modal'), /015450/)
  await page.click('#close')
  await page.fill('#q', 'efke')
  assert.match(await cards.first().innerText(), /efke/i)
  await shot('rows')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('#tabs button').filter({ hasText: '包装实物' }).click()
  await shot('mobile')
  await page.fill('#q', '伊尔福 HP5+')
  await cards.first().click()
  await btn('定位盒标').click()
  await shot('mobile-inside')
  await page.keyboard.press('Escape')
  await page.fill('#q', '没有这个型号')
  await count(0)
  assert(await page.locator('#empty').isVisible())
  await page.click('#reset')
  await page.locator('#bottom button').last().click()
  assert.match(await page.innerText('#bottom'), /2 \/ 26/)
  // Includes linked originals, even those not requested until the user zooms.
  const paths = await page.evaluate(async () => {
    const data = JSON.parse(document.getElementById('payload').textContent)
    const paths = new Set(
      [
        ...data.scans.flatMap((s) => [s.preview, s.original]),
        ...data.catalog.map((r) => r.thumbnail),
        ...data.brands.map((b) => b.mark_path),
      ].filter(Boolean),
    )
    for (const path of paths) {
      const img = new Image()
      img.src = path.split('/').map(encodeURIComponent).join('/')
      try {
        await img.decode()
      } catch {
        throw new Error('Failed to decode ' + path)
      }
    }
    return paths.size
  })
  assert.equal(paths, 3974)
  console.log(paths, 'linked images decoded')
  assert.deepEqual(errors, [])
  console.log(
    'Offline gallery, queries, comparisons, holds, marks, pagination and mobile passed.',
  )
} finally {
  await browser.close()
}
