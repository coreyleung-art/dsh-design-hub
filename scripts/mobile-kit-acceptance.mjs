#!/usr/bin/env node
/**
 * Real-browser acceptance for the 25-module mobile component & interaction kit.
 *
 * - Drives the three integrated component-kit galleries over CDP and verifies
 *   every module's real interaction on iOS/Android/HarmonyOS.
 * - Generates and smoke-tests all 75 single-component demo pages.
 * - Captures initial/dark/state gallery screenshots and the 25 iOS component
 *   demo screenshots for documentation.
 *
 * Usage:
 *   node scripts/mobile-kit-acceptance.mjs --browser <chrome-headless-shell> --out <dir> [--json]
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { MOBILE_KIT_COMPONENTS, createMobileComponentDemo } from '../lib/mobile-kit.js'
import { buildMobileTokens } from '../lib/mobile.js'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const argv = process.argv.slice(2)
function arg(name) { const index = argv.indexOf(name); return index >= 0 ? argv[index + 1] : '' }
const JSON_OUT = argv.includes('--json')
const browserPath = arg('--browser') || process.env.DSH_DESIGN_BROWSER || ''
const outDir = resolve(arg('--out') || join(ROOT, '.tmp-mobile-kit-qa'))
if (!browserPath || !existsSync(browserPath)) { console.error('browser executable missing; pass --browser <path> or set DSH_DESIGN_BROWSER'); process.exit(2) }
mkdirSync(outDir, { recursive: true })
const screensDir = join(outDir, 'screens')
const demosDir = join(outDir, 'demos')
mkdirSync(screensDir, { recursive: true })
mkdirSync(demosDir, { recursive: true })
const PLATFORMS = ['ios', 'android', 'harmonyos']
const LABEL = { ios: 'iOS', android: 'Android', harmonyos: 'HarmonyOS' }
// Write single-component demo pages for smoke testing and documentation screenshots.
for (const platformId of PLATFORMS) {
  const bundle = buildMobileTokens({ platformId })
  for (const item of MOBILE_KIT_COMPONENTS) {
    const demo = createMobileComponentDemo(bundle, { componentId: item.id })
    if (demo.ok !== true) throw new Error(platformId + '/' + item.id + ': ' + demo.error)
    writeFileSync(join(demosDir, demo.filename), demo.html, 'utf8')
  }
}

const sleep = (ms) => new Promise((resolvePromise) => setTimeout(resolvePromise, ms))
function freePort() { return new Promise((resolvePromise, reject) => { const server = createServer(); server.on('error', reject); server.listen(0, '127.0.0.1', () => { const port = server.address().port; server.close(() => resolvePromise(port)) }) }) }
const port = await freePort()
const profile = join(outDir, 'cdp-profile-' + Date.now().toString(36))
mkdirSync(profile, { recursive: true })
const child = spawn(browserPath, [
  '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
  '--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-extensions',
  '--no-proxy-server', '--proxy-server=direct://', '--proxy-bypass-list=*',
  '--remote-debugging-port=' + port, '--user-data-dir=' + profile, '--window-size=430,900', 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true })
let browserStderr = ''
child.stderr.on('data', (chunk) => { if (browserStderr.length < 12000) browserStderr += String(chunk) })
let targets
for (let attempt = 0; attempt < 80; attempt += 1) {
  try { const response = await fetch('http://127.0.0.1:' + port + '/json/list'); if (response.ok) { targets = await response.json(); if (targets.some((item) => item.type === 'page')) break } } catch (error) { /* not ready */ }
  await sleep(100)
}
if (!Array.isArray(targets) || !targets.some((item) => item.type === 'page')) { child.kill(); console.error('DevTools target not available; stderr: ' + browserStderr.slice(0, 800)); process.exit(2) }
const ws = new WebSocket(targets.find((item) => item.type === 'page').webSocketDebuggerUrl)
await new Promise((resolvePromise, reject) => { ws.addEventListener('open', resolvePromise, { once: true }); ws.addEventListener('error', () => reject(new Error('WebSocket open failed')), { once: true }) })
let seq = 0
const pending = new Map()
const eventListeners = new Set()
const exceptions = []
ws.addEventListener('message', (event) => {
  let message
  try { message = JSON.parse(typeof event.data === 'string' ? event.data : Buffer.from(event.data).toString('utf8')) } catch (error) { return }
  if (message.id !== undefined) {
    const entry = pending.get(message.id)
    if (entry === undefined) return
    pending.delete(message.id)
    if (message.error) entry.reject(new Error(message.error.message || JSON.stringify(message.error)))
    else entry.resolve(message.result || {})
  } else {
    if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params?.exceptionDetails?.text || 'exception')
    for (const listener of Array.from(eventListeners)) listener(message)
  }
})
function send(method, params = {}) { const id = ++seq; return new Promise((resolvePromise, reject) => { pending.set(id, { resolve: resolvePromise, reject }); ws.send(JSON.stringify({ id, method, params })) }) }
function waitFor(method, timeoutMs = 8000) { return new Promise((resolvePromise, reject) => { const timer = setTimeout(() => { eventListeners.delete(listener); reject(new Error('timeout waiting for ' + method)) }, timeoutMs); function listener(message) { if (message.method !== method) return; clearTimeout(timer); eventListeners.delete(listener); resolvePromise(message.params || {}) } eventListeners.add(listener) }) }
async function evaluate(expression) { const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (result.exceptionDetails) throw new Error('evaluate failed: ' + (result.exceptionDetails.exception?.description || result.exceptionDetails.text)); return result.result ? result.result.value : undefined }
async function setViewport(width, height) { await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true }) }
async function openPage(file) { const loaded = waitFor('Page.loadEventFired'); await send('Page.navigate', { url: pathToFileURL(file).href }); await loaded; await sleep(160) }
async function screenshot(name) { const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); const file = join(screensDir, name + '.png'); writeFileSync(file, Buffer.from(shot.data, 'base64')); return file }
async function pressKey(key, code, keyCode) { await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode }); await sleep(80) }
async function mouseClickAt(x, y, clickCount = 1) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount })
}
async function mouseDownAt(x, y) { await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 }) }
async function mouseMoveTo(x, y) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'left', buttons: 1 }) }
async function mouseUpAt(x, y) { await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 }) }
async function mouseDrag(fromX, fromY, toX, toY, steps = 6) { await mouseDownAt(fromX, fromY); for (let step = 1; step <= steps; step += 1) { const t = step / steps; await mouseMoveTo(Math.round(fromX + (toX - fromX) * t), Math.round(fromY + (toY - fromY) * t)); await sleep(18) } await mouseUpAt(toX, toY); await sleep(120) }

await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
const results = []
let currentPlatform = ''
let currentTemplate = ''
function check(name, pass, detail = '') { results.push({ platform: currentPlatform, template: currentTemplate, name, pass: Boolean(pass), detail }); if (!pass) console.error('FAIL', currentPlatform, currentTemplate, name, detail) }
function touchAuditExpression(min) {
  return `(() => {
    const items = Array.from(document.querySelectorAll('button, input:not([type="hidden"]), a[href], select, textarea, [role="option"]')).filter((el) => {
      const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
      if (!(r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden')) return false;
      return !el.hidden;
    }).map((el) => { const r = el.getBoundingClientRect(); return { tag: el.tagName, id: el.id || el.getAttribute('name') || el.className, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }; });
    return { count: items.length, small: items.filter((item) => item.w < ${min} - 0.5 || item.h < ${min} - 0.5) };
  })()`
}

for (const platform of PLATFORMS) {
  currentPlatform = platform
  currentTemplate = 'component-kit'
  const min = platform === 'ios' ? 44 : 48
  const file = join(ROOT, 'templates', 'mobile', 'component-kit-' + platform + '.html')
  await setViewport(430, 900)
  await send('Emulation.setEmulatedMedia', { features: [] })
  await openPage(file)
  await evaluate('document.documentElement.removeAttribute("data-theme")')
  await sleep(100)
  const initial = await evaluate(`(() => { const cards = Array.from(document.querySelectorAll('[data-kit-card]')); return { title: document.title, platform: document.querySelector('.app').getAttribute('data-platform'), cards: cards.length, visible: cards.filter((card) => !card.hidden).length, count: document.getElementById('kit-count').textContent, groups: document.querySelectorAll('[data-kit-group]').length, overflow: document.documentElement.scrollWidth > window.innerWidth, bg: getComputedStyle(document.documentElement).getPropertyValue('--color-bg').trim() }; })()`)
  check('gallery shell, 25 cards and five groups', initial.title.includes(LABEL[platform]) && initial.title.includes('交互部件库') && initial.platform === platform && initial.cards === 25 && initial.visible === 25 && initial.groups === 5 && initial.count === '显示 25 个模块' && initial.overflow === false && initial.bg.length > 0, JSON.stringify(initial))
  const touch430 = await evaluate(touchAuditExpression(min))
  check('all gallery controls meet platform touch target', touch430.small.length === 0, JSON.stringify(touch430.small.slice(0, 12)))
  await screenshot('component-kit-' + platform + '-initial')

  await setViewport(320, 720)
  await sleep(160)
  const narrow = await evaluate(`(() => { const scroller = document.querySelector('.app-scroll'); const app = document.querySelector('.app'); return { doc: document.documentElement.scrollWidth, win: window.innerWidth, app: app.scrollWidth, scroller: scroller.scrollWidth, client: scroller.clientWidth }; })()`)
  check('320px gallery has no horizontal overflow', narrow.doc <= 320 && narrow.app <= 320 && narrow.scroller <= narrow.client + 1, JSON.stringify(narrow))
  const touch320 = await evaluate(touchAuditExpression(min))
  check('touch targets hold at 320px', touch320.small.length === 0, JSON.stringify(touch320.small.slice(0, 12)))
  await setViewport(430, 900)
  await sleep(100)

  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await sleep(60)
  const reduced = await evaluate(`getComputedStyle(document.querySelector('.spinner')).animationName`)
  check('reduced motion disables spinner animation', reduced === 'none', String(reduced))
  await send('Emulation.setEmulatedMedia', { features: [] })

  const themeBefore = await evaluate('getComputedStyle(document.body).backgroundColor')
  await evaluate('document.getElementById("theme-toggle").click()')
  await sleep(140)
  const themeDark = await evaluate(`({ bg: getComputedStyle(document.body).backgroundColor, attr: document.documentElement.getAttribute('data-theme'), pressed: document.getElementById('theme-toggle').getAttribute('aria-pressed') })`)
  await screenshot('component-kit-' + platform + '-dark')
  await evaluate('document.getElementById("theme-toggle").click()')
  await sleep(100)
  check('theme toggle switches gallery appearance', themeDark.attr === 'dark' && themeDark.pressed === 'true' && themeBefore !== themeDark.bg, JSON.stringify({ themeBefore, themeDark }))

  const filters = await evaluate(`(() => { const selection = document.querySelector('.kit-filter[data-kit-filter="selection"]'); selection.click(); const filtered = { visible: Array.from(document.querySelectorAll('[data-kit-card]')).filter((card) => !card.hidden).length, groupsVisible: Array.from(document.querySelectorAll('[data-kit-group]')).filter((group) => !group.hidden).map((group) => group.getAttribute('data-kit-group')), count: document.getElementById('kit-count').textContent, pressed: selection.getAttribute('aria-pressed') }; document.querySelector('.kit-filter[data-kit-filter="structure"]').click(); const structure = Array.from(document.querySelectorAll('[data-kit-card]')).filter((card) => !card.hidden).map((card) => card.getAttribute('data-component-id')); document.querySelector('.kit-filter[data-kit-filter="gesture"]').click(); const gesture = { visible: Array.from(document.querySelectorAll('[data-kit-card]')).filter((card) => !card.hidden).map((card) => card.getAttribute('data-component-id')), groupsVisible: Array.from(document.querySelectorAll('[data-kit-group]')).filter((group) => !group.hidden).map((group) => group.getAttribute('data-kit-group')), count: document.getElementById('kit-count').textContent }; document.querySelector('.kit-filter[data-kit-filter="all"]').click(); return { filtered, structure, gesture, all: Array.from(document.querySelectorAll('[data-kit-card]')).filter((card) => !card.hidden).length }; })()`)
  check('category filter shows and hides groups correctly', filters.filtered.visible === 5 && filters.filtered.groupsVisible.join(',') === 'selection' && filters.filtered.count === '显示 5 个模块' && filters.filtered.pressed === 'true' && filters.structure.join(',') === 'tabs,accordion,select-menu,removable-chips,swipe-actions' && filters.gesture.visible.join(',') === 'pull-refresh,drag-sort,swipe-dismiss,long-press-menu,double-tap-zoom' && filters.gesture.groupsVisible.join(',') === 'gesture' && filters.gesture.count === '显示 5 个模块' && filters.all === 25, JSON.stringify(filters))

  // ------------------------------------------------------------ module interactions
  // buttons
  let r = await evaluate(`(() => { document.querySelector('[data-kit-button="主按钮"]').click(); const first = document.getElementById('kit-btn-status').textContent; document.querySelector('[data-kit-button="文字按钮"]').click(); const second = document.getElementById('kit-btn-status').textContent; document.getElementById('kit-btn-loading').click(); const loading = { disabled: document.getElementById('kit-btn-loading').disabled, spinner: !document.getElementById('kit-btn-spinner').hidden, label: document.getElementById('kit-btn-label').textContent }; return { first, second, loading }; })()`)
  check('buttons: variants and loading state', r.first.includes('主按钮') && r.second.includes('文字按钮') && r.loading.disabled === true && r.loading.spinner === true && r.loading.label === '处理中…', JSON.stringify(r))
  await sleep(1000)
  r = await evaluate(`({ disabled: document.getElementById('kit-btn-loading').disabled, spinnerHidden: document.getElementById('kit-btn-spinner').hidden, label: document.getElementById('kit-btn-label').textContent, status: document.getElementById('kit-btn-status').textContent })`)
  check('buttons: loading completes and re-enables', r.disabled === false && r.spinnerHidden === true && r.label === '已完成' && r.status.includes('加载按钮已完成'), JSON.stringify(r))
  await evaluate('document.getElementById("kit-btn-loading").click()') // leave busy off before the rest; wait below not needed for other modules
  await sleep(1000)

  // text field
  r = await evaluate(`(() => { const input = document.getElementById('kit-tf-name'); const count = document.getElementById('kit-tf-count'); const initial = count.textContent; document.getElementById('kit-tf-clear').click(); const cleared = { value: input.value, count: count.textContent, focus: document.activeElement.id, clearHidden: document.getElementById('kit-tf-clear').hidden }; document.getElementById('kit-tf-save').click(); const err = document.getElementById('kit-tf-error'); const invalid = { hidden: err.hidden, text: err.textContent, aria: input.getAttribute('aria-invalid'), focus: document.activeElement.id }; input.value = '林晓然'; input.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('kit-tf-save').click(); return { initial, cleared, invalid, saved: { count: count.textContent, status: document.getElementById('kit-tf-status').textContent, errHidden: err.hidden, aria: input.getAttribute('aria-invalid') } }; })()`)
  check('text-field: counter, clear, required error and save', r.initial === '2 / 12' && r.cleared.value === '' && r.cleared.count === '0 / 12' && r.cleared.focus === 'kit-tf-name' && r.cleared.clearHidden === true && r.invalid.hidden === false && r.invalid.aria === 'true' && r.invalid.focus === 'kit-tf-name' && r.saved.count === '3 / 12' && r.saved.errHidden === true && r.saved.aria === 'false' && r.saved.status.includes('林晓然'), JSON.stringify(r))

  // search field
  r = await evaluate(`(() => { const input = document.getElementById('kit-search'); input.value = '拿铁'; input.dispatchEvent(new Event('input', { bubbles: true })); const one = { status: document.getElementById('kit-search-status').textContent, clearHidden: document.getElementById('kit-search-clear').hidden }; document.querySelector('[data-kit-suggestion="亚麻"]').click(); const suggested = { value: input.value, status: document.getElementById('kit-search-status').textContent, focus: document.activeElement.id }; input.value = 'zzz'; input.dispatchEvent(new Event('input', { bubbles: true })); const none = document.getElementById('kit-search-status').textContent; document.getElementById('kit-search-clear').click(); return { one, suggested, none, cleared: { value: input.value, clearHidden: document.getElementById('kit-search-clear').hidden, status: document.getElementById('kit-search-status').textContent, focus: document.activeElement.id } }; })()`)
  check('search-field: live filter, suggestions and clear', r.one.status.includes('找到 1 个匹配结果：桂花拿铁') && r.one.clearHidden === false && r.suggested.value === '亚麻' && r.suggested.status.includes('亚麻桌布') && r.suggested.focus === 'kit-search' && r.none.includes('没有匹配结果') && r.cleared.value === '' && r.cleared.clearHidden === true && r.cleared.status.includes('输入关键词') && r.cleared.focus === 'kit-search', JSON.stringify(r))

  // otp
  r = await evaluate(`(() => { const boxes = Array.from({ length: 6 }, (_, index) => document.getElementById('kit-otp-' + (index + 1))); const verify = document.getElementById('kit-otp-verify'); const initialDisabled = verify.disabled; boxes[0].value = '1'; boxes[0].dispatchEvent(new Event('input', { bubbles: true })); const advanced = document.activeElement.id; const digits = '123456'; boxes.forEach((box, index) => { box.value = digits[index]; box.dispatchEvent(new Event('input', { bubbles: true })); }); const enabled = !verify.disabled; verify.click(); const success = document.getElementById('kit-otp-status').textContent; boxes[1].value = '9'; boxes[1].dispatchEvent(new Event('input', { bubbles: true })); verify.click(); const wrong = document.getElementById('kit-otp-status').textContent; boxes[1].value = ''; boxes[1].dispatchEvent(new Event('input', { bubbles: true })); boxes[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true })); return { initialDisabled, advanced, enabled, success, wrong, afterBackspace: { active: document.activeElement.id, firstValue: boxes[0].value, verifyDisabled: verify.disabled } }; })()`)
  check('otp-input: auto advance, validation, backspace', r.initialDisabled === true && r.advanced === 'kit-otp-2' && r.enabled === true && r.success.includes('验证码正确') && r.wrong.includes('验证码不正确') && r.afterBackspace.active === 'kit-otp-1' && r.afterBackspace.firstValue === '' && r.afterBackspace.verifyDisabled === true, JSON.stringify(r))

  // slider
  r = await evaluate(`(() => { const input = document.getElementById('kit-slider'); input.value = '60'; input.dispatchEvent(new Event('input', { bubbles: true })); return { output: document.getElementById('kit-slider-value').textContent, valuetext: input.getAttribute('aria-valuetext') }; })()`)
  check('slider: output and aria-valuetext sync', r.output === '¥60' && r.valuetext === '¥60', JSON.stringify(r))

  // segmented control
  r = await evaluate(`(() => { const preview = document.getElementById('kit-density-preview'); return { density: preview.getAttribute('data-density'), padding: getComputedStyle(preview).paddingTop }; })()`)
  const densityBefore = r
  await evaluate(`document.querySelector('input[name="kit-density"][value="紧凑"]').click()`)
  await sleep(100)
  const densityCompact = await evaluate(`(() => { const preview = document.getElementById('kit-density-preview'); return { density: preview.getAttribute('data-density'), padding: getComputedStyle(preview).paddingTop }; })()`)
  await evaluate(`document.querySelector('input[name="kit-density"][value="大字号"]').click()`)
  await sleep(100)
  const densityLarge = await evaluate(`(() => { const preview = document.getElementById('kit-density-preview'); return { density: preview.getAttribute('data-density'), fontSize: getComputedStyle(preview.querySelector('strong')).fontSize }; })()`)
  await evaluate(`document.querySelector('input[name="kit-density"][value="舒适"]').click()`)
  await sleep(80)
  r = await evaluate(`document.getElementById('kit-density-preview').getAttribute('data-density')`)
  check('segmented-control: selection updates density preview', densityBefore.density === '舒适' && densityCompact.density === '紧凑' && densityCompact.padding !== densityBefore.padding && densityLarge.density === '大字号' && parseFloat(densityLarge.fontSize) >= 19 && r === '舒适', JSON.stringify({ densityBefore, densityCompact, densityLarge, back: r }))

  // checkbox / radio
  r = await evaluate(`(() => { const summary = () => document.getElementById('kit-choice-summary').textContent; const initial = summary(); const topic = document.querySelector('input[name="kit-topic"][value="器物与材质"]'); topic.click(); const added = summary(); const radio = document.querySelector('input[name="kit-scene"][value="居家时光"]'); radio.click(); const scene = summary(); const coffee = document.querySelector('input[name="kit-topic"][value="咖啡与烘焙"]'); coffee.click(); return { initial, added, scene, removed: summary(), topicChecked: topic.checked, radioChecked: radio.checked }; })()`)
  check('checkbox-radio: groups update live summary', r.initial === '已选内容：咖啡与烘焙、城市小店；场景：通勤路上' && r.added.includes('咖啡与烘焙、器物与材质、城市小店') && r.scene.includes('场景：居家时光') && r.removed === '已选内容：器物与材质、城市小店；场景：居家时光' && r.topicChecked === true && r.radioChecked === true, JSON.stringify(r))

  // switch
  r = await evaluate(`(() => { const anim = document.getElementById('kit-switch-anim'); const wifi = document.getElementById('kit-switch-wifi'); const summary = () => document.getElementById('kit-switch-summary').textContent; const initial = summary(); anim.click(); const both = { text: summary(), anim: anim.getAttribute('aria-checked') }; wifi.click(); const one = { text: summary(), wifi: wifi.getAttribute('aria-checked') }; anim.click(); return { initial, both, one, final: summary() }; })()`)
  check('switch: toggles and count update', r.initial === '已开启 1 / 2 项' && r.both.anim === 'true' && r.both.text === '已开启 2 / 2 项' && r.one.wifi === 'false' && r.one.text === '已开启 1 / 2 项' && r.final === '已开启 0 / 2 项', JSON.stringify(r))

  // stepper
  r = await evaluate(`(() => { const value = () => document.getElementById('kit-stepper-value').textContent; const total = () => document.getElementById('kit-stepper-total').textContent; const inc = document.getElementById('kit-stepper-inc'); const dec = document.getElementById('kit-stepper-dec'); const initial = { value: value(), total: total(), decDisabled: dec.disabled, incDisabled: inc.disabled }; inc.click(); inc.click(); const three = { value: value(), total: total() }; dec.click(); const two = { value: value(), total: total() }; for (let i = 0; i < 6; i += 1) inc.click(); const six = { value: value(), total: total(), incDisabled: inc.disabled, decDisabled: dec.disabled }; dec.click(); return { initial, three, two, six, afterDec: { value: value(), total: total(), incDisabled: inc.disabled } }; })()`)
  check('stepper: min/max, totals and disabled bounds', r.initial.value === '1' && r.initial.total === '小计：¥28.00' && r.initial.decDisabled === true && r.three.value === '3' && r.three.total === '小计：¥84.00' && r.two.value === '2' && r.six.value === '6' && r.six.total === '小计：¥168.00' && r.six.incDisabled === true && r.six.decDisabled === false && r.afterDec.value === '5' && r.afterDec.incDisabled === false, JSON.stringify(r))

  // rating
  r = await evaluate(`(() => { const stars = Array.from(document.querySelectorAll('.rating-star')); const desc = () => document.getElementById('kit-rating-desc').textContent; stars[3].click(); const four = { desc: desc(), checked: stars.map((star) => star.getAttribute('aria-checked')).join(','), filled: stars.map((star) => star.getAttribute('data-filled') || '').join(',') }; stars[3].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); const five = { desc: desc(), active: document.activeElement.id, checked: stars[4].getAttribute('aria-checked') }; stars[4].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true })); return { four, five, one: { desc: desc(), active: document.activeElement.id, checked: stars[0].getAttribute('aria-checked') } }; })()`)
  check('rating: click, roving focus and arrow/Home keys', r.four.desc === '已选 4 星 · 满意' && r.four.checked === 'false,false,false,true,false' && r.four.filled === 'true,true,true,true,' && r.five.checked === 'true' && r.five.active === 'kit-rating-5' && r.five.desc === '已选 5 星 · 非常满意' && r.one.active === 'kit-rating-1' && r.one.checked === 'true' && r.one.desc === '已选 1 星 · 很不满意', JSON.stringify(r))

  // toast
  r = await evaluate(`(() => { const add = document.getElementById('kit-toast-add'); const undo = document.getElementById('kit-toast-undo'); const toast = () => document.getElementById('kit-toast'); add.click(); const one = { text: toast().textContent, hidden: toast().hidden, undo: undo.disabled }; add.click(); const two = toast().textContent; undo.click(); const undone = { text: toast().textContent, undo: undo.disabled }; undo.click(); return { one, two, undone, zero: { text: toast().textContent, undo: undo.disabled } }; })()`)
  check('toast: add, undo and disabled undo at zero', r.one.hidden === false && r.one.text === '已加入购物袋 · 共 1 件' && r.one.undo === false && r.two === '已加入购物袋 · 共 2 件' && r.undone.text === '已撤销上一次操作 · 共 1 件' && r.undone.undo === false && r.zero.text === '已撤销上一次操作 · 共 0 件' && r.zero.undo === true, JSON.stringify(r))
  await evaluate('document.getElementById("kit-toast-add").click()')
  await sleep(2900)
  r = await evaluate(`({ hidden: document.getElementById('kit-toast').hidden, undoDisabled: document.getElementById('kit-toast-undo').disabled })`)
  check('toast: auto hides after timeout', r.hidden === true && r.undoDisabled === true, JSON.stringify(r))

  // alert dialog (the native close event is queued, so verify after a tick)
  await evaluate('document.getElementById("kit-alert-open").click()')
  r = await evaluate(`(() => { const dialog = document.getElementById('kit-alert-dialog'); return { open: dialog.open, inside: dialog.contains(document.activeElement), cancelFocused: document.activeElement.id === 'kit-alert-cancel' }; })()`)
  check('alert-dialog: showModal opens modal and focuses safe default', r.open === true && r.inside === true && r.cancelFocused === true, JSON.stringify(r))
  await evaluate('document.getElementById("kit-alert-confirm").click()')
  await sleep(80)
  r = await evaluate(`({ open: document.getElementById('kit-alert-dialog').open, status: document.getElementById('kit-alert-status').textContent, focus: document.activeElement.id })`)
  check('alert-dialog: confirm closes and reports destructive action', r.open === false && r.status.includes('已删除草稿') && r.focus === 'kit-alert-open', JSON.stringify(r))
  await evaluate('document.getElementById("kit-alert-open").click(); document.getElementById("kit-alert-cancel").click()')
  await sleep(80)
  r = await evaluate(`({ open: document.getElementById('kit-alert-dialog').open, status: document.getElementById('kit-alert-status').textContent, focus: document.activeElement.id })`)
  check('alert-dialog: cancel leaves content untouched', r.open === false && r.status.includes('已取消删除') && r.focus === 'kit-alert-open', JSON.stringify(r))
  await evaluate('document.getElementById("kit-alert-open").click()')
  await pressKey('Escape', 'Escape', 27)
  r = await evaluate(`({ open: document.getElementById('kit-alert-dialog').open, status: document.getElementById('kit-alert-status').textContent, focus: document.activeElement.id })`)
  check('alert-dialog: Escape closes as cancel and restores focus', r.open === false && r.status.includes('已取消删除') && r.focus === 'kit-alert-open', JSON.stringify(r))

  // action sheet (native close event is queued)
  await evaluate('document.getElementById("kit-sheet-open").click()')
  r = await evaluate(`(() => { const sheet = document.getElementById('kit-action-sheet'); return { open: sheet.open, inside: sheet.contains(document.activeElement) }; })()`)
  check('action-sheet: opens as modal with focus inside', r.open === true && r.inside === true, JSON.stringify(r))
  await screenshot('component-kit-' + platform + '-state')
  await evaluate('document.querySelector("[data-kit-action=\\"再来一单\\"]").click()')
  await sleep(80)
  r = await evaluate(`({ open: document.getElementById('kit-action-sheet').open, status: document.getElementById('kit-sheet-status').textContent, focus: document.activeElement.id })`)
  check('action-sheet: chosen action closes and reports result', r.open === false && r.status.includes('再来一单') && r.focus === 'kit-sheet-open', JSON.stringify(r))
  await evaluate('document.getElementById("kit-sheet-open").click()')
  await pressKey('Escape', 'Escape', 27)
  r = await evaluate(`({ open: document.getElementById('kit-action-sheet').open, status: document.getElementById('kit-sheet-status').textContent, focus: document.activeElement.id })`)
  check('action-sheet: Escape closes without action and returns focus', r.open === false && r.status.includes('未执行操作') && r.focus === 'kit-sheet-open', JSON.stringify(r))

  // tooltip
  r = await evaluate(`(() => { const button = document.getElementById('kit-tip-btn'); const bubble = document.getElementById('kit-tip-bubble'); button.click(); const shown = { hidden: bubble.hidden, expanded: button.getAttribute('aria-expanded'), role: bubble.getAttribute('role') }; button.click(); return { shown, hidden: bubble.hidden, expanded: button.getAttribute('aria-expanded') }; })()`)
  check('tooltip: toggles role=tooltip and aria-expanded', r.shown.hidden === false && r.shown.expanded === 'true' && r.shown.role === 'tooltip' && r.hidden === true && r.expanded === 'false', JSON.stringify(r))
  await evaluate('document.getElementById("kit-tip-btn").click(); document.getElementById("kit-tip-btn").focus()')
  await pressKey('Escape', 'Escape', 27)
  r = await evaluate(`({ hidden: document.getElementById('kit-tip-bubble').hidden, expanded: document.getElementById('kit-tip-btn').getAttribute('aria-expanded'), focus: document.activeElement.id })`)
  check('tooltip: Escape hides and returns focus', r.hidden === true && r.expanded === 'false' && r.focus === 'kit-tip-btn', JSON.stringify(r))

  // progress
  r = await evaluate(`(() => { const bar = document.getElementById('kit-progress-bar'); const next = document.getElementById('kit-progress-next'); const reset = document.getElementById('kit-progress-reset'); const read = () => ({ now: bar.getAttribute('aria-valuenow'), value: document.getElementById('kit-progress-value').textContent, stage: document.getElementById('kit-progress-stage').textContent, width: document.getElementById('kit-progress-fill').style.width, nextDisabled: next.disabled }); const initial = read(); next.click(); const fifty = read(); next.click(); const seventyFive = read(); next.click(); const done = read(); reset.click(); return { initial, fifty, seventyFive, done, reset: read() }; })()`)
  check('progress: stages, aria-valuenow, complete and reset', r.initial.now === '25' && r.initial.stage === '阶段：上传中' && r.fifty.now === '50' && r.fifty.value === '50%' && r.fifty.stage === '阶段：处理中' && r.seventyFive.now === '75' && r.seventyFive.stage === '阶段：即将完成' && r.done.now === '100' && r.done.stage === '阶段：已完成' && r.done.nextDisabled === true && r.reset.now === '25' && r.reset.nextDisabled === false, JSON.stringify(r))

  // tabs
  r = await evaluate(`(() => { const tabs = Array.from(document.querySelectorAll('.kit-tablist [role=tab]')); tabs[1].click(); const two = { selected: tabs.map((tab) => tab.getAttribute('aria-selected')).join(','), visible: [1,2,3].filter((n) => !document.getElementById('kit-tabpanel-' + n).hidden).join(',') }; tabs[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); const three = { selected: tabs.map((tab) => tab.getAttribute('aria-selected')).join(','), active: document.activeElement.id, visible: [1,2,3].filter((n) => !document.getElementById('kit-tabpanel-' + n).hidden).join(',') }; tabs[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true })); return { two, three, home: { active: document.activeElement.id, selected: tabs[0].getAttribute('aria-selected'), panel1: !document.getElementById('kit-tabpanel-1').hidden } }; })()`)
  check('tabs: click, arrow and Home switch panels and focus', r.two.selected === 'false,true,false' && r.two.visible === '2' && r.three.selected === 'false,false,true' && r.three.active === 'kit-tab-3' && r.three.visible === '3' && r.home.active === 'kit-tab-1' && r.home.selected === 'true' && r.home.panel1 === true, JSON.stringify(r))

  // accordion
  r = await evaluate(`(() => { const read = (n) => ({ expanded: document.getElementById('kit-acc-' + n + '-btn').getAttribute('aria-expanded'), hidden: document.getElementById('kit-acc-' + n + '-panel').hidden, icon: document.getElementById('kit-acc-' + n + '-btn').querySelector('.kit-acc-icon').textContent }); const initial = { one: read(1), two: read(2) }; document.getElementById('kit-acc-2-btn').click(); const opened = { one: read(1), two: read(2) }; document.getElementById('kit-acc-2-btn').click(); const closed = read(2); document.getElementById('kit-acc-3-btn').click(); return { initial, opened, closed, three: read(3) }; })()`)
  check('accordion: single-open toggles aria-expanded and icons', r.initial.one.expanded === 'true' && r.initial.one.hidden === false && r.initial.one.icon === '−' && r.initial.two.expanded === 'false' && r.initial.two.hidden === true && r.initial.two.icon === '+' && r.opened.one.expanded === 'false' && r.opened.one.hidden === true && r.opened.two.expanded === 'true' && r.opened.two.hidden === false && r.opened.two.icon === '−' && r.closed.expanded === 'false' && r.closed.hidden === true && r.closed.icon === '+' && r.three.expanded === 'true' && r.three.hidden === false, JSON.stringify(r))

  // select menu
  r = await evaluate(`(() => { const trigger = document.getElementById('kit-sort-button'); const list = document.getElementById('kit-sort-listbox'); const value = () => document.getElementById('kit-sort-value').textContent; trigger.click(); const opened = { hidden: list.hidden, expanded: trigger.getAttribute('aria-expanded'), focus: document.activeElement.id }; document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })); const moved = document.activeElement.id; document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); const chosen = { value: value(), status: document.getElementById('kit-sort-status').textContent, hidden: list.hidden, expanded: trigger.getAttribute('aria-expanded'), focus: document.activeElement.id, selected: Array.from(list.querySelectorAll('[role=option]')).map((option) => option.getAttribute('aria-selected')).join(',') }; trigger.click(); return { opened, moved, chosen }; })()`)
  check('select-menu: open, arrow, Enter select and focus return', r.opened.hidden === false && r.opened.expanded === 'true' && r.opened.focus === 'kit-sort-opt-0' && r.moved === 'kit-sort-opt-1' && r.chosen.value === '销量优先' && r.chosen.status === '当前：销量优先' && r.chosen.hidden === true && r.chosen.expanded === 'false' && r.chosen.focus === 'kit-sort-button' && r.chosen.selected === 'false,true,false,false', JSON.stringify(r))
  await pressKey('Escape', 'Escape', 27)
  r = await evaluate(`({ hidden: document.getElementById('kit-sort-listbox').hidden, expanded: document.getElementById('kit-sort-button').getAttribute('aria-expanded'), focus: document.activeElement.id })`)
  check('select-menu: Escape closes and restores trigger focus', r.hidden === true && r.expanded === 'false' && r.focus === 'kit-sort-button', JSON.stringify(r))

  // removable chips
  r = await evaluate(`(() => { const status = () => document.getElementById('kit-chips-status').textContent; const initial = status(); const add = (value) => document.querySelector('[data-kit-add-chip="' + value + '"]'); add('摄影').click(); const added = { text: status(), disabled: add('摄影').disabled, chips: document.querySelectorAll('[data-chip-value]').length }; document.querySelector('[data-chip-value="烘焙"]').click(); const removed = { text: status(), chips: document.querySelectorAll('[data-chip-value]').length }; add('旅行').click(); add('音乐').click(); const full = { text: status(), chips: document.querySelectorAll('[data-chip-value]').length }; document.querySelector('[data-chip-value="咖啡"]').click(); return { initial, added, removed, full, afterRemove: status() }; })()`)
  check('removable-chips: add, remove, disabled and summary', r.initial === '已选 3 项：咖啡、烘焙、器物' && r.added.text === '已选 4 项：咖啡、烘焙、器物、摄影' && r.added.disabled === true && r.added.chips === 4 && r.removed.text === '已选 3 项：咖啡、器物、摄影' && r.removed.chips === 3 && r.full.text === '已选 5 项：咖啡、器物、摄影、旅行、音乐' && r.full.chips === 5 && r.afterRemove === '已选 4 项：器物、摄影、旅行、音乐', JSON.stringify(r))

  // swipe actions (keyboard fallback + real pointer drag + Escape)
  r = await evaluate(`(() => { const content = document.getElementById('kit-swipe-content'); const actions = document.getElementById('kit-swipe-actions'); const read = () => ({ open: content.getAttribute('data-open'), hidden: actions.getAttribute('aria-hidden'), archiveTab: document.getElementById('kit-swipe-archive').tabIndex, deleteTab: document.getElementById('kit-swipe-delete').tabIndex }); const initial = read(); document.getElementById('kit-swipe-more').click(); const opened = { ...read(), focus: document.activeElement.id }; document.getElementById('kit-swipe-archive').click(); const archived = { ...read(), status: document.getElementById('kit-swipe-status').textContent, focus: document.activeElement.id }; document.getElementById('kit-swipe-more').click(); document.getElementById('kit-swipe-delete').click(); return { initial, opened, archived, deleted: { ...read(), status: document.getElementById('kit-swipe-status').textContent } }; })()`)
  check('swipe-actions: keyboard fallback opens and actions work', r.initial.open === 'false' && r.initial.hidden === 'true' && r.initial.archiveTab === -1 && r.initial.deleteTab === -1 && r.opened.open === 'true' && r.opened.hidden === 'false' && r.opened.archiveTab === 0 && r.opened.deleteTab === 0 && r.opened.focus === 'kit-swipe-archive' && r.archived.open === 'false' && r.archived.hidden === 'true' && r.archived.archiveTab === -1 && r.archived.status.includes('已归档') && r.archived.focus === 'kit-swipe-more' && r.deleted.open === 'false' && r.deleted.status.includes('已删除'), JSON.stringify(r))
  await evaluate(`document.getElementById('kit-swipe-content').scrollIntoView({ block: 'center' }); true`)
  await sleep(140)
  const rect = await evaluate(`(() => { const r = document.getElementById('kit-swipe-content').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`)
  const startX = Math.round(rect.x + rect.w - 36)
  const midY = Math.round(rect.y + rect.h / 2)
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: startX, y: midY, button: 'left', buttons: 1, clickCount: 1 })
  for (let step = 1; step <= 5; step += 1) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: startX - step * 20, y: midY, button: 'left', buttons: 1 }); await sleep(20) }
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: startX - 100, y: midY, button: 'left', buttons: 0, clickCount: 1 })
  await sleep(160)
  r = await evaluate(`({ open: document.getElementById('kit-swipe-content').getAttribute('data-open'), hidden: document.getElementById('kit-swipe-actions').getAttribute('aria-hidden'), archiveTab: document.getElementById('kit-swipe-archive').tabIndex })`)
  check('swipe-actions: real left pointer drag opens actions', r.open === 'true' && r.hidden === 'false' && r.archiveTab === 0, JSON.stringify(r))
  await pressKey('Escape', 'Escape', 27)
  r = await evaluate(`({ open: document.getElementById('kit-swipe-content').getAttribute('data-open'), focus: document.activeElement.id })`)
  check('swipe-actions: Escape closes and focuses fallback button', r.open === 'false' && r.focus === 'kit-swipe-more', JSON.stringify(r))

  // ------------------------------------------------------------ gesture modules
  // pull-refresh
  await evaluate(`document.getElementById('kit-refresh-surface').scrollIntoView({ block: 'center' }); true`)
  await sleep(140)
  let gestureRect = await evaluate(`(() => { const r = document.getElementById('kit-refresh-surface').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`)
  let gx = Math.round(gestureRect.x + gestureRect.w / 2)
  let gy = Math.round(gestureRect.y + gestureRect.h - 30)
  await mouseDownAt(gx, gy)
  for (let step = 1; step <= 5; step += 1) { await mouseMoveTo(gx, gy + step * 22); await sleep(20) }
  r = await evaluate(`({ label: document.getElementById('kit-refresh-label').textContent, transform: document.getElementById('kit-refresh-surface').style.transform })`)
  check('pull-refresh: dragging down shows release hint', r.label === '松开刷新' && r.transform.includes('translateY'), JSON.stringify(r))
  await mouseUpAt(gx, gy + 110)
  await sleep(80)
  r = await evaluate(`({ busy: document.getElementById('kit-refresh-shell').getAttribute('aria-busy'), label: document.getElementById('kit-refresh-label').textContent, spinner: !document.getElementById('kit-refresh-spinner').hidden, time: document.getElementById('kit-refresh-time').textContent, statusHidden: document.getElementById('kit-refresh-status').hidden })`)
  check('pull-refresh: release above threshold starts refresh', r.busy === 'true' && r.label === '正在刷新…' && r.spinner === true && r.time === '更新于 18:12' && r.statusHidden === true, JSON.stringify(r))
  await sleep(1000)
  r = await evaluate(`({ busy: document.getElementById('kit-refresh-shell').getAttribute('aria-busy'), label: document.getElementById('kit-refresh-label').textContent, spinner: !document.getElementById('kit-refresh-spinner').hidden, time: document.getElementById('kit-refresh-time').textContent, statusHidden: document.getElementById('kit-refresh-status').hidden, status: document.getElementById('kit-refresh-status').textContent })`)
  check('pull-refresh: refresh completes and updates timestamp', r.busy === 'false' && r.label === '下拉刷新' && r.spinner === false && r.time === '更新于 刚刚' && r.statusHidden === false && r.status.includes('已刷新'), JSON.stringify(r))
  gestureRect = await evaluate(`(() => { const r = document.getElementById('kit-refresh-surface').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`)
  await mouseDrag(Math.round(gestureRect.x + gestureRect.w / 2), Math.round(gestureRect.y + gestureRect.h - 40), Math.round(gestureRect.x + gestureRect.w / 2), Math.round(gestureRect.y + gestureRect.h - 12), 3)
  r = await evaluate(`({ label: document.getElementById('kit-refresh-label').textContent, spinner: !document.getElementById('kit-refresh-spinner').hidden, busy: document.getElementById('kit-refresh-shell').getAttribute('aria-busy') })`)
  check('pull-refresh: short pull below threshold snaps back without refresh', r.label === '下拉刷新' && r.spinner === false && r.busy === 'false', JSON.stringify(r))
  await evaluate(`document.getElementById('kit-refresh-button').click()`)
  await sleep(60)
  r = await evaluate(`({ disabled: document.getElementById('kit-refresh-button').disabled, label: document.getElementById('kit-refresh-label').textContent, busy: document.getElementById('kit-refresh-shell').getAttribute('aria-busy') })`)
  check('pull-refresh: button triggers same loading state', r.disabled === true && r.label === '正在刷新…' && r.busy === 'true', JSON.stringify(r))
  await sleep(1000)
  r = await evaluate(`({ disabled: document.getElementById('kit-refresh-button').disabled, label: document.getElementById('kit-refresh-label').textContent, busy: document.getElementById('kit-refresh-shell').getAttribute('aria-busy'), time: document.getElementById('kit-refresh-time').textContent, statusHidden: document.getElementById('kit-refresh-status').hidden, status: document.getElementById('kit-refresh-status').textContent })`)
  check('pull-refresh: button refresh completes', r.disabled === false && r.label === '下拉刷新' && r.busy === 'false' && r.time === '更新于 刚刚' && r.statusHidden === false && r.status.includes('已刷新'), JSON.stringify(r))

  // drag-sort
  await evaluate(`document.getElementById('kit-drag-list').scrollIntoView({ block: 'center' }); true`)
  await sleep(140)
  r = await evaluate(`(() => { const items = Array.from(document.querySelectorAll('#kit-drag-list .kit-drag-item')); return { order: items.map((item) => item.getAttribute('data-drag-id')).join(','), numbers: items.map((item) => item.querySelector('.kit-drag-order').textContent).join(','), status: document.getElementById('kit-drag-status').textContent, upDisabled: items[0].querySelector('[data-move]').disabled, downDisabled: items[items.length - 1].querySelectorAll('[data-move]')[1].disabled, handles: document.querySelectorAll('[data-drag-handle]').length }; })()`)
  check('drag-sort: initial order and boundary buttons', r.order === 'latte,croissant,coldbrew,mug' && r.numbers === '1,2,3,4' && r.status === '当前顺序：桂花拿铁 → 海盐可颂 → 青柠冷萃 → 手作陶杯' && r.upDisabled === true && r.downDisabled === true && r.handles === 4, JSON.stringify(r))
  const dragPoints = await evaluate(`(() => { const handle = document.querySelector('[data-drag-id="latte"] [data-drag-handle]').getBoundingClientRect(); const last = document.querySelector('[data-drag-id="mug"]').getBoundingClientRect(); return { hx: handle.x + handle.width / 2, hy: handle.y + handle.height / 2, endY: last.bottom - 4 }; })()`)
  await mouseDownAt(Math.round(dragPoints.hx), Math.round(dragPoints.hy))
  for (let step = 1; step <= 8; step += 1) { await mouseMoveTo(Math.round(dragPoints.hx), Math.round(dragPoints.hy + (dragPoints.endY - dragPoints.hy) * step / 8)); await sleep(20) }
  r = await evaluate(`({ dragging: document.querySelector('[data-drag-id="latte"]').classList.contains('is-dragging'), pressed: document.querySelector('[data-drag-id="latte"] [data-drag-handle]').getAttribute('aria-pressed'), transform: document.querySelector('[data-drag-id="latte"]').style.transform })`)
  check('drag-sort: dragging handle lifts item under pointer', r.dragging === true && r.pressed === 'true' && r.transform.includes('translateY'), JSON.stringify(r))
  await mouseUpAt(Math.round(dragPoints.hx), Math.round(dragPoints.endY))
  await sleep(140)
  r = await evaluate(`(() => { const items = Array.from(document.querySelectorAll('#kit-drag-list .kit-drag-item')); const last = items[items.length - 1]; return { order: items.map((item) => item.getAttribute('data-drag-id')).join(','), status: document.getElementById('kit-drag-status').textContent, dragging: document.querySelector('[data-drag-id="latte"]').classList.contains('is-dragging'), transform: document.querySelector('[data-drag-id="latte"]').style.transform, pressed: document.querySelector('[data-drag-id="latte"] [data-drag-handle]').getAttribute('aria-pressed'), lastDownDisabled: last.querySelectorAll('[data-move]')[1].disabled }; })()`)
  check('drag-sort: pointer drop reorders list and numbers', r.order === 'croissant,coldbrew,mug,latte' && r.status === '当前顺序：海盐可颂 → 青柠冷萃 → 手作陶杯 → 桂花拿铁' && r.dragging === false && r.transform === '' && r.pressed === 'false' && r.lastDownDisabled === true, JSON.stringify(r))
  r = await evaluate(`(() => { const order = () => Array.from(document.querySelectorAll('#kit-drag-list .kit-drag-item')).map((item) => item.getAttribute('data-drag-id')).join(','); const item = () => document.querySelector('[data-drag-id="latte"]'); const buttons = () => Array.from(item().querySelectorAll('[data-move]')); buttons()[0].click(); const up1 = { order: order(), focus: document.activeElement.getAttribute('aria-label') }; buttons()[0].click(); const up2 = { order: order(), focus: document.activeElement.getAttribute('aria-label') }; buttons()[0].click(); const up3 = { order: order(), upDisabled: buttons()[0].disabled, focus: document.activeElement.getAttribute('aria-label') }; buttons()[1].click(); const down = { order: order(), focus: document.activeElement.getAttribute('aria-label'), status: document.getElementById('kit-drag-status').textContent, firstUpDisabled: document.querySelector('#kit-drag-list .kit-drag-item').querySelector('[data-move]').disabled, lastDownDisabled: Array.from(document.querySelectorAll('#kit-drag-list .kit-drag-item')).pop().querySelectorAll('[data-move]')[1].disabled }; return { up1, up2, up3, down }; })()`)
  check('drag-sort: move buttons reorder and manage focus at boundaries', r.up1.order === 'croissant,coldbrew,latte,mug' && r.up1.focus === '上移：桂花拿铁' && r.up2.order === 'croissant,latte,coldbrew,mug' && r.up2.focus === '上移：桂花拿铁' && r.up3.order === 'latte,croissant,coldbrew,mug' && r.up3.upDisabled === true && r.up3.focus === '下移：桂花拿铁' && r.down.order === 'croissant,latte,coldbrew,mug' && r.down.focus === '下移：桂花拿铁' && r.down.status === '当前顺序：海盐可颂 → 桂花拿铁 → 青柠冷萃 → 手作陶杯' && r.down.firstUpDisabled === true && r.down.lastDownDisabled === true, JSON.stringify(r))

  // swipe-dismiss
  await evaluate(`document.getElementById('kit-dismiss-card').scrollIntoView({ block: 'center' }); true`)
  await sleep(140)
  gestureRect = await evaluate(`(() => { const r = document.getElementById('kit-dismiss-card').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`)
  gx = Math.round(gestureRect.x + gestureRect.w / 2)
  gy = Math.round(gestureRect.y + gestureRect.h / 2)
  await mouseDrag(gx, gy, gx + 30, gy, 3)
  await sleep(100)
  r = await evaluate(`({ cardHidden: document.getElementById('kit-dismiss-card').hidden, restoreHidden: document.getElementById('kit-dismiss-restore').hidden, dismissed: document.getElementById('kit-dismiss-card').getAttribute('data-dismissed'), statusHidden: document.getElementById('kit-dismiss-status').hidden })`)
  check('swipe-dismiss: short drag below threshold springs back', r.cardHidden === false && r.restoreHidden === true && r.dismissed === 'false' && r.statusHidden === true, JSON.stringify(r))
  await mouseDownAt(gx, gy)
  for (let step = 1; step <= 5; step += 1) { await mouseMoveTo(gx - step * 22, gy); await sleep(18) }
  r = await evaluate(`({ transform: document.getElementById('kit-dismiss-card').style.transform, opacity: document.getElementById('kit-dismiss-card').style.opacity })`)
  check('swipe-dismiss: dragging moves card horizontally and fades', r.transform.includes('translateX(-') && parseFloat(r.opacity) < 1, JSON.stringify(r))
  await mouseUpAt(gx - 110, gy)
  await sleep(260)
  r = await evaluate(`({ cardHidden: document.getElementById('kit-dismiss-card').hidden, restoreHidden: document.getElementById('kit-dismiss-restore').hidden, dismissed: document.getElementById('kit-dismiss-card').getAttribute('data-dismissed'), statusHidden: document.getElementById('kit-dismiss-status').hidden, status: document.getElementById('kit-dismiss-status').textContent })`)
  check('swipe-dismiss: drag over threshold dismisses card', r.cardHidden === true && r.restoreHidden === false && r.dismissed === 'true' && r.statusHidden === false && r.status.includes('向左滑动'), JSON.stringify(r))
  r = await evaluate(`(() => { document.getElementById('kit-dismiss-restore').click(); return { cardHidden: document.getElementById('kit-dismiss-card').hidden, restoreHidden: document.getElementById('kit-dismiss-restore').hidden, statusHidden: document.getElementById('kit-dismiss-status').hidden, focus: document.activeElement.id, dismissed: document.getElementById('kit-dismiss-card').getAttribute('data-dismissed') }; })()`)
  check('swipe-dismiss: restore brings card back and focuses close button', r.cardHidden === false && r.restoreHidden === true && r.statusHidden === true && r.focus === 'kit-dismiss-close' && r.dismissed === 'false', JSON.stringify(r))
  await evaluate(`document.getElementById('kit-dismiss-close').click()`)
  await sleep(260)
  r = await evaluate(`({ cardHidden: document.getElementById('kit-dismiss-card').hidden, restoreHidden: document.getElementById('kit-dismiss-restore').hidden, status: document.getElementById('kit-dismiss-status').textContent })`)
  check('swipe-dismiss: close button is a non-gesture fallback', r.cardHidden === true && r.restoreHidden === false && r.status.includes('按钮'), JSON.stringify(r))
  await evaluate(`document.getElementById('kit-dismiss-restore').click()`)
  await sleep(60)
  gestureRect = await evaluate(`(() => { const r = document.getElementById('kit-dismiss-card').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`)
  await mouseDrag(Math.round(gestureRect.x + gestureRect.w / 2), Math.round(gestureRect.y + gestureRect.h / 2), Math.round(gestureRect.x + gestureRect.w / 2 + 110), Math.round(gestureRect.y + gestureRect.h / 2), 5)
  await sleep(260)
  r = await evaluate(`({ cardHidden: document.getElementById('kit-dismiss-card').hidden, status: document.getElementById('kit-dismiss-status').textContent })`)
  check('swipe-dismiss: right swipe also dismisses', r.cardHidden === true && r.status.includes('向右滑动'), JSON.stringify(r))

  // long-press-menu
  await evaluate(`document.getElementById('kit-longpress-card').scrollIntoView({ block: 'center' }); true`)
  await sleep(140)
  gestureRect = await evaluate(`(() => { const r = document.getElementById('kit-longpress-card').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`)
  const lx = Math.round(gestureRect.x + 70)
  const ly = Math.round(gestureRect.y + gestureRect.h / 2)
  r = await evaluate(`({ open: document.getElementById('kit-longpress-dialog').open, statusHidden: document.getElementById('kit-longpress-status').hidden })`)
  check('long-press-menu: starts closed with metadata panel', r.open === false && r.statusHidden === true, JSON.stringify(r))
  await mouseDownAt(lx, ly)
  await sleep(280)
  r = await evaluate(`({ open: document.getElementById('kit-longpress-dialog').open, pressing: document.getElementById('kit-longpress-card').classList.contains('is-pressing') })`)
  check('long-press-menu: short press shows pressed feedback but does not open dialog', r.open === false && r.pressing === true, JSON.stringify(r))
  await mouseUpAt(lx, ly)
  await sleep(80)
  r = await evaluate(`({ open: document.getElementById('kit-longpress-dialog').open, pressing: document.getElementById('kit-longpress-card').classList.contains('is-pressing') })`)
  check('long-press-menu: early release cancels', r.open === false && r.pressing === false, JSON.stringify(r))
  await mouseDownAt(lx, ly)
  await sleep(760)
  r = await evaluate(`({ open: document.getElementById('kit-longpress-dialog').open, inside: document.getElementById('kit-longpress-dialog').contains(document.activeElement), pressing: document.getElementById('kit-longpress-card').classList.contains('is-pressing') })`)
  check('long-press-menu: holding reveals native action dialog', r.open === true && r.inside === true && r.pressing === false, JSON.stringify(r))
  await mouseUpAt(lx, ly)
  await sleep(100)
  r = await evaluate(`({ open: document.getElementById('kit-longpress-dialog').open })`)
  check('long-press-menu: dialog stays open after release', r.open === true, JSON.stringify(r))
  await evaluate(`document.querySelector('[data-kit-longpress-action="置顶清单"]').click()`)
  await sleep(100)
  r = await evaluate(`({ open: document.getElementById('kit-longpress-dialog').open, statusHidden: document.getElementById('kit-longpress-status').hidden, status: document.getElementById('kit-longpress-status').textContent, focus: document.activeElement.id })`)
  check('long-press-menu: choosing an action closes and reports', r.open === false && r.statusHidden === false && r.status.includes('置顶清单') && r.focus === 'kit-longpress-more', JSON.stringify(r))
  await evaluate(`document.getElementById('kit-longpress-more').click()`)
  await sleep(80)
  r = await evaluate(`({ open: document.getElementById('kit-longpress-dialog').open })`)
  await pressKey('Escape', 'Escape', 27)
  const cancelled = await evaluate(`({ open: document.getElementById('kit-longpress-dialog').open, status: document.getElementById('kit-longpress-status').textContent, focus: document.activeElement.id })`)
  check('long-press-menu: fallback button opens same menu and Escape cancels', r.open === true && cancelled.open === false && cancelled.status.includes('已取消') && cancelled.focus === 'kit-longpress-more', JSON.stringify({ opened: r, cancelled }))

  // double-tap-zoom
  await evaluate(`document.getElementById('kit-zoom-viewport').scrollIntoView({ block: 'center' }); true`)
  await sleep(140)
  gestureRect = await evaluate(`(() => { const r = document.getElementById('kit-zoom-viewport').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`)
  const zx = Math.round(gestureRect.x + gestureRect.w * 0.72)
  const zy = Math.round(gestureRect.y + gestureRect.h * 0.32)
  r = await evaluate(`({ zoomed: document.getElementById('kit-zoom-media').getAttribute('data-zoomed'), pressed: document.getElementById('kit-zoom-toggle').getAttribute('aria-pressed'), state: document.getElementById('kit-zoom-state').textContent })`)
  check('double-tap-zoom: starts unzoomed with explicit fallback button', r.zoomed === 'false' && r.pressed === 'false' && r.state === '1.0× · 双击图片放大', JSON.stringify(r))
  await mouseClickAt(zx, zy, 1)
  await sleep(45)
  await mouseClickAt(zx, zy, 2)
  await sleep(200)
  r = await evaluate(`(() => { const media = document.getElementById('kit-zoom-media'); const origin = media.style.transformOrigin.split(' ').map((part) => parseFloat(part)); return { zoomed: media.getAttribute('data-zoomed'), transform: media.style.transform, originX: origin[0], originY: origin[1], state: document.getElementById('kit-zoom-state').textContent, pressed: document.getElementById('kit-zoom-toggle').getAttribute('aria-pressed'), label: document.getElementById('kit-zoom-toggle').textContent }; })()`)
  check('double-tap-zoom: double tap zooms at tap point', r.zoomed === 'true' && r.transform === 'scale(1.8)' && r.originX > 55 && r.originX < 90 && r.originY > 15 && r.originY < 50 && r.state.includes('1.8×') && r.pressed === 'true' && r.label === '恢复 1.0×', JSON.stringify(r))
  await evaluate(`document.getElementById('kit-zoom-toggle').click()`)
  await sleep(100)
  r = await evaluate(`({ zoomed: document.getElementById('kit-zoom-media').getAttribute('data-zoomed'), transform: document.getElementById('kit-zoom-media').style.transform, pressed: document.getElementById('kit-zoom-toggle').getAttribute('aria-pressed'), state: document.getElementById('kit-zoom-state').textContent, label: document.getElementById('kit-zoom-toggle').textContent })`)
  check('double-tap-zoom: explicit button restores 1.0×', r.zoomed === 'false' && r.transform === 'scale(1)' && r.pressed === 'false' && r.state === '1.0× · 双击图片放大' && r.label === '放大图片', JSON.stringify(r))
  await evaluate(`document.getElementById('kit-zoom-toggle').click()`)
  await sleep(100)
  r = await evaluate(`({ zoomed: document.getElementById('kit-zoom-media').getAttribute('data-zoomed'), origin: document.getElementById('kit-zoom-media').style.transformOrigin, pressed: document.getElementById('kit-zoom-toggle').getAttribute('aria-pressed') })`)
  await mouseClickAt(Math.round(gestureRect.x + gestureRect.w * 0.3), Math.round(gestureRect.y + gestureRect.h * 0.75), 1)
  await sleep(45)
  await mouseClickAt(Math.round(gestureRect.x + gestureRect.w * 0.3), Math.round(gestureRect.y + gestureRect.h * 0.75), 2)
  await sleep(200)
  const zoomOut = await evaluate(`({ zoomed: document.getElementById('kit-zoom-media').getAttribute('data-zoomed'), state: document.getElementById('kit-zoom-state').textContent, pressed: document.getElementById('kit-zoom-toggle').getAttribute('aria-pressed'), label: document.getElementById('kit-zoom-toggle').textContent })`)
  check('double-tap-zoom: button can zoom and second double tap restores', r.zoomed === 'true' && r.origin === '50% 50%' && r.pressed === 'true' && zoomOut.zoomed === 'false' && zoomOut.state === '1.0× · 双击图片放大' && zoomOut.pressed === 'false' && zoomOut.label === '放大图片', JSON.stringify({ zoomedByButton: r, zoomOut }))
}

// Smoke-test all 75 single-component demos and screenshot the 25 iOS demos for docs.
for (const platform of PLATFORMS) {
  currentPlatform = platform
  currentTemplate = 'component-demo'
  await setViewport(430, 900)
  await send('Emulation.setEmulatedMedia', { features: [] })
  for (const item of MOBILE_KIT_COMPONENTS) {
    const file = join(demosDir, 'component-' + item.id + '-' + platform + '.html')
    await openPage(file)
    const data = await evaluate(`({ title: document.title, platform: document.querySelector('.app').getAttribute('data-platform'), hasDemo: !!document.querySelector('.kit-demo'), hasMeta: document.body.textContent.includes('交互与无障碍'), overflow: document.documentElement.scrollWidth > window.innerWidth, h1: document.querySelector('h1') ? document.querySelector('h1').textContent : '' })`)
    check(item.id + ' demo renders with title, metadata and no overflow', data.title.includes(LABEL[platform]) && data.platform === platform && data.hasDemo === true && data.hasMeta === true && data.overflow === false && data.h1.length > 0, JSON.stringify(data))
    if (platform === 'ios') await screenshot('component-' + item.id + '-ios')
  }
}

try { await Promise.race([send('Browser.close').catch(() => {}), sleep(1200)]) } catch (error) { /* ignore */ }
await sleep(150)
try { ws.close() } catch (error) { /* ignore */ }
if (!child.killed) { try { child.kill() } catch (error) { /* ignore */ } }
for (const exception of exceptions) check('runtime exception', false, exception)
const failed = results.filter((item) => !item.pass)
const summary = { ok: failed.length === 0, browser: browserPath, out: outDir, screens: screensDir, demos: demosDir, componentCount: MOBILE_KIT_COMPONENTS.length, checks: results.length, passed: results.length - failed.length, failed: failed.length, results, testedAt: new Date().toISOString() }
writeFileSync(join(outDir, 'kit-interaction-report.json'), JSON.stringify(summary, null, 2) + '\n')
if (JSON_OUT) console.log(JSON.stringify(summary, null, 2))
else {
  for (const platform of PLATFORMS) { const own = results.filter((item) => item.platform === platform); console.log((own.every((item) => item.pass) ? 'PASS ' : 'FAIL ') + platform + ' kit — ' + own.filter((item) => item.pass).length + '/' + own.length + ' browser checks') }
  console.log('kit checks: ' + summary.passed + ' passed, ' + summary.failed + ' failed · screenshots: ' + screensDir)
  console.log(summary.ok ? 'MOBILE KIT ACCEPTANCE OK' : 'MOBILE KIT ACCEPTANCE FAILED')
}
process.exitCode = summary.ok ? 0 : 1
