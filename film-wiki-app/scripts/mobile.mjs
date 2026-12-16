import { checkPlanner } from './qa-planner.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome', headless: true })
const p = await b.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 2,
})
p.on('console', (m) => {
  if (['warning', 'error'].includes(m.type())) console.log(m.text().slice(0, 350))
})
const errors = []
p.on('pageerror', (m) => errors.push(m.message.slice(0, 500)))
p.on('response', (r) => {
  if (r.status() >= 400) console.log(r.status(), r.url().slice(0, 130))
})
const shot = async (name) => {
  await p.waitForTimeout(280)
  await p.screenshot({ path: 'docs/screens/' + name + '.png', scale: 'css' })
}
try {
  await p.goto(process.env.PREVIEW || 'http://127.0.0.1:8090/', { timeout: 90000 })
  await p.getByPlaceholder('搜胶片、片号或冲洗工艺').waitFor({ timeout: 12000 })
  await shot('01-home')

  p.setDefaultTimeout(6000)
  const txt = (name) => p.getByText(name, { exact: true }).first()
  const button = (name) => p.getByRole('button', { name, exact: true }).first().click()
  const field = (label, value) => p.getByLabel(label, { exact: true }).fill(value)
  const query = p.getByPlaceholder('搜胶片、片号或冲洗工艺')
  await button('设置')
  await txt('模型服务').waitFor()
  await button('保存服务配置')
  await shot('02-settings')
  await button('返回')
  for (const [term, result] of [
    ['5207', 'Kodak VISION3 250D 5207 / 7207'],
    ['正冲', '5207 负片正冲'],
    ['反转', '普通黑白负片的反转入口'],
    ['HP5', 'ILFORD HP5 Plus'],
  ]) {
    await query.fill(term)
    await p.waitForTimeout(350)
    await p.getByText(result, { exact: false }).first().waitFor()
    if (term === '5207') await shot('03-search')
    console.log(term, (await p.locator('body').innerText()).slice(0, 118))
  }
  await txt('ILFORD HP5 Plus').click()
  await button('120')
  await shot('04-detail')
  await button('收藏')
  await button('建立这一卷')
  await field('实际拍摄 EI', '400')
  await txt('120').click()
  await shot('05-roll')
  await button('保存，准备冲洗')
  await shot('06-prepare')
  await button('查看空罐演练')
  await button('选定空罐演练')
  await shot('07-preflight')
  await button('进入空罐演练')
  await p.waitForTimeout(780)
  await button('开始注入')
  await p.waitForTimeout(780)
  await button('注入完成')
  await button('静音')
  await p.getByRole('button', { name: '取消静音', exact: true }).waitFor()
  await p.getByTestId('runtime-step-brief').waitFor()
  await p.getByTestId('runtime-black-quick').waitFor()
  await p.waitForTimeout(1800)
  await shot('08-timer')
  await p.waitForTimeout(11200)
  await shot('09-overrun')
  await button('开始排出')
  await p.waitForTimeout(780)
  await button('排出完成')
  await button('保存冲后档案')
  await field('实际偏差与备注', '空罐演练 · 已核对超时记录')
  await button('保存档案')
  await txt('空罐演练').waitFor()
  await shot('10-archive')
  await p.reload()
  await txt('冲后档案').click()
  await txt('空罐演练').click()
  await shot('11-review')
  console.log('drill archived and reopened')
  await checkPlanner(p, shot)
  await button('进入冲洗工作台')
  await p.waitForTimeout(700)
  await button('开始注入')
  await p.waitForTimeout(700)
  await button('注入完成')
  await p.reload()
  await txt('先核对罐内状态').waitFor()
  await shot('14-recovery')
  assert(await p.getByRole('button', { name: '状态未变，恢复提示' }).isDisabled())
  await field('估计经过秒数', '4')
  await button('状态未变，恢复提示')
  await button('提前结束记录')
  await button('确认结束记录')
  await button('保存冲后档案')
  await button('保存档案')
  await txt('资料馆').click()
  await button('设置')
  const download = p.waitForEvent('download')
  await button('导出个人档案 JSON')
  const rawJson = await readFile(await (await download).path(), 'utf8')
  const data = JSON.parse(rawJson)
  assert.equal(data.run.length, 2)
  assert(!('provider' in data))
  assert.equal(data.run[0].status, 'aborted')
  assert.equal(data.run[1].status, 'completed')
  await txt('从 JSON 恢复个人档案').click()
  await field('粘贴导出的 JSON 内容', rawJson)
  await button('校验并导入 JSON')
  await p.getByText('导入完成：新增或更新 0 条', { exact: false }).waitFor()
  await button('返回')
  for (const width of [320, 375, 768, 1440]) {
    await p.setViewportSize({ width, height: 844 })
    await p.waitForTimeout(200)
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  assert.deepEqual(errors, [])
  console.log('Interruption, untrusted clock, resume, abort, exported journal and width checks passed')
} catch (e) {
  console.log((await p.locator('body').innerText()).slice(0, 900))
  await p.screenshot({ path: '/private/tmp/film-qa-error.png' })
  throw e
} finally {
  await b.close()
}
