// Run on a fresh portrait AVD with the self-contained APK already installed.
// This creates one HP5 roll and an empty-tank archive, leaving both in the app.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'

const [, , serial, output] = process.argv
const pkg = 'studio.filmwiki.mobile'
assert.match(serial ?? '', /^emulator-\d+$/, 'node scripts/qa-android.mjs emulator-5554 [screens-dir]')
const adb = (...args) =>
  execFileSync('adb', ['-s', serial, ...args.map(String)], { timeout: 25000, maxBuffer: 16 * 1024 * 1024 })
const shell = (...args) => adb('shell', ...args).toString().trim()
assert.equal(shell('getprop', 'ro.kernel.qemu'), '1', 'Requires a dedicated emulator')
assert(shell('pm', 'path', pkg).startsWith('package:'), 'Install Film Wiki first')
const dir = output ?? mkdtempSync(join(tmpdir(), 'film-android-'))
mkdirSync(dir, { recursive: true })
console.log(serial, dir)
const launch = () => shell('am', 'start', '-W', '-n', pkg + '/.MainActivity')
const input = (...args) => shell('input', ...args)

function nodes() {
  // A PTY lets uiautomator emit XML directly, without storing dumps on the AVD.
  const xml = shell('-tt', 'uiautomator', 'dump', '/dev/tty')
  const found = []
  for (const [tag] of xml.matchAll(/<node\s[^>]*>/g)) {
    const attrs = Object.fromEntries(Array.from(tag.matchAll(/([\w-]+)="([^"]*)"/g), ([, k, v]) => [k, v]))
    if (attrs.package !== pkg || attrs.enabled === 'false') continue
    const [l, t, r, b] = attrs.bounds.match(/-?\d+/g).map(Number)
    if (r > l && b > t)
      found.push({
        labels: [attrs['content-desc'], attrs.text].filter(Boolean),
        button: attrs.class === 'android.widget.Button' && attrs.clickable === 'true',
        x: Math.floor((l + r) / 2),
        y: Math.floor((t + b) / 2),
        top: t,
        height: b - t,
        scroll: attrs.scrollable === 'true' && b - t > r - l,
      })
  }
  return found
}

async function locate(label, scroll = false) {
  for (let attempt = 0; attempt < 6; attempt++) {
    await wait(320)
    const view = nodes()
    // The same action is printed in the status summary and on the confirmation button.
    const matches = view.filter((n) =>
      n.labels.some((v) => (typeof label === 'string' ? v === label : label.test(v))),
    )
    const target = matches.find((n) => n.button) ?? matches[0]
    if (target) return target
    const list = view.find((n) => n.scroll) ?? view[0]
    if (scroll && list) {
      const y = (part) => Math.floor(list.top + part * list.height)
      input('swipe', list.x, y(0.8), list.x, y(0.25), 350)
    }
  }
  throw Error('Android control unavailable: ' + label)
}
async function tap(label, scroll = false) {
  const { x, y } = await locate(label, scroll)
  console.log('tap', label)
  input('tap', x, y)
}
async function shot(name) {
  await wait(300)
  const png = adb('exec-out', 'screencap', '-p')
  assert.equal(png.toString('ascii', 1, 4), 'PNG')
  writeFileSync(join(dir, name + '.png'), png, { flag: 'wx' })
}

// uiautomator dump waits for a second of UI idleness. During live timing,
// reuse the measured dock positions and require a yellow action button.
function pressDock({ x, y }) {
  assert(shell('dumpsys', 'activity', 'activities').split('\n').some((line) =>
    line.includes('mCurrentFocus=') && line.includes(pkg)), 'Lost focus on Film Wiki')
  const pixels = adb('exec-out', 'screencap')
  const width = pixels.readUInt32LE(0), height = pixels.readUInt32LE(4)
  assert(width < height && [1, 2].includes(pixels.readUInt32LE(8)), 'Expected portrait RGBA/RGBX')
  const pos = pixels.length - width * height * 4 + 4 * (y * width + Math.round(x / 3))
  assert(pixels[pos] > 230 && pixels[pos + 1] > 190 && pixels[pos + 2] < 110, 'Dock not ready')
  input('tap', x, y)
}

launch()
await locate('银盐手册')
await shot('01-home')
await tap('搜索')
await wait(450)
input('text', 'HP5')
input('keyevent', 'ENTER')
await locate('检索结果')
await tap(/ILFORD HP5 Plus/i)
await tap('120')
await shot('02-detail')
await tap('建立这一卷')
await tap('120')
await shot('03-roll')
await tap('保存，准备冲洗')
await tap('查看空罐演练', true)
await tap('选定空罐演练', true)
await locate('冲前检查')
await shot('04-preflight')
const single = await locate('进入空罐演练')
await tap('进入空罐演练')
input('keyevent', 'BACK')
await tap('静音')
await locate('开启')
const live = await locate('开始注入')
await tap('开始注入')
await tap('注入完成')
const start = Date.now()
await wait(1300)
await shot('05-muted')
input('keyevent', 'HOME')
await wait(1200)
launch()
await wait(900)
await shot('06-recovery')
pressDock(single)
await wait(Math.max(0, start + 13500 - Date.now()))
await shot('07-overrun')
pressDock(live)
await tap('排出完成')
await locate(/偏差\s*\+[1-9]\d*\s*秒/)
await tap('保存冲后档案')
await tap('保存档案')
await locate(/已归档/)
await shot('08-archive')
await tap(/空罐演练/)
await locate('冲后记录')
await shot('09-record')
await tap(/事件与更正/, true)
await locate(/离开前台/, true)
await locate(/核对状态/, true)
console.log('Android dry run passed, including muted overrun, recovery and archive.')
