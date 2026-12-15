#!/usr/bin/env node
/**
 * Real-browser interaction acceptance for the six interactive HTML scaffolds.
 *
 * Drives an installed standalone chrome-headless-shell (or Chrome) over the
 * DevTools Protocol with zero package dependencies. Validates initial render,
 * touch target sizes, 320px overflow, validation/error states, loading/success,
 * quantity/price recalculation, dark theme, reduced motion and offline retry.
 *
 * Usage:
 *   node scripts/mobile-scaffold-acceptance.mjs --browser <exe> --out <dir> [--json]
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const argv = process.argv.slice(2)
function arg(name) { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : '' }
const JSON_OUT = argv.includes('--json')
const browserPath = arg('--browser') || process.env.DSH_DESIGN_BROWSER || ''
const outDir = resolve(arg('--out') || join(ROOT, '.tmp-mobile-scaffold-qa'))
if (!browserPath || !existsSync(browserPath)) {
  console.error('browser executable missing; pass --browser <path> or set DSH_DESIGN_BROWSER')
  process.exit(2)
}
mkdirSync(outDir, { recursive: true })
const screensDir = join(outDir, 'screens')
mkdirSync(screensDir, { recursive: true })

const sleep = (ms) => new Promise((resolvePromise) => setTimeout(resolvePromise, ms))
function freePort() {
  return new Promise((resolvePromise, reject) => {
    const server = createServer()
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => { const port = server.address().port; server.close(() => resolvePromise(port)) })
  })
}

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
  try {
    const response = await fetch('http://127.0.0.1:' + port + '/json/list')
    if (response.ok) { targets = await response.json(); if (targets.some((item) => item.type === 'page')) break }
  } catch (error) { /* browser not ready */ }
  await sleep(100)
}
if (!Array.isArray(targets) || !targets.some((item) => item.type === 'page')) {
  child.kill()
  console.error('DevTools target not available; stderr: ' + browserStderr.slice(0, 800))
  process.exit(2)
}
const pageTarget = targets.find((item) => item.type === 'page')
const ws = new WebSocket(pageTarget.webSocketDebuggerUrl)
await new Promise((resolvePromise, reject) => {
  ws.addEventListener('open', resolvePromise, { once: true })
  ws.addEventListener('error', () => reject(new Error('WebSocket open failed')), { once: true })
})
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
function send(method, params = {}) {
  const id = ++seq
  return new Promise((resolvePromise, reject) => {
    pending.set(id, { resolve: resolvePromise, reject })
    ws.send(JSON.stringify({ id, method, params }))
  })
}
function waitFor(method, timeoutMs = 8000) {
  return new Promise((resolvePromise, reject) => {
    const timer = setTimeout(() => { eventListeners.delete(listener); reject(new Error('timeout waiting for ' + method)) }, timeoutMs)
    function listener(message) {
      if (message.method !== method) return
      clearTimeout(timer)
      eventListeners.delete(listener)
      resolvePromise(message.params || {})
    }
    eventListeners.add(listener)
  })
}
async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails) throw new Error('evaluate failed: ' + (result.exceptionDetails.exception?.description || result.exceptionDetails.text))
  return result.result ? result.result.value : undefined
}
async function setViewport(width, height) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true })
}
async function openPage(file) {
  const loaded = waitFor('Page.loadEventFired')
  await send('Page.navigate', { url: pathToFileURL(file).href })
  await loaded
  await sleep(180)
}
async function screenshot(name) {
  const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
  const file = join(screensDir, name + '.png')
  writeFileSync(file, Buffer.from(shot.data, 'base64'))
  return file
}
async function pressTab() {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 })
  await sleep(25)
}

await send('Page.enable')
await send('Runtime.enable')
await send('Network.enable')

const results = []
function check(name, pass, detail = '') {
  results.push({ platform: currentPlatform, template: currentTemplate, name, pass: Boolean(pass), detail })
  if (!pass) console.error('FAIL', currentPlatform, currentTemplate, name, detail)
}
let currentPlatform = ''
let currentTemplate = ''

const PLATFORMS = ['ios', 'android', 'harmonyos']
const TEMPLATES = ['sign-in', 'checkout']
const LABEL = { ios: 'iOS', android: 'Android', harmonyos: 'HarmonyOS' }

for (const platform of PLATFORMS) {
  for (const template of TEMPLATES) {
    currentPlatform = platform
    currentTemplate = template
    const file = join(ROOT, 'templates', 'mobile', template + '-' + platform + '.html')
    await setViewport(430, 900)
    await send('Emulation.setEmulatedMedia', { features: [] })
    await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
    await openPage(file)
    await evaluate('document.documentElement.removeAttribute("data-theme")')
    await sleep(80)

    const initial = await evaluate(`(() => {
      const app = document.querySelector('.app');
      const min = ${platform === 'ios' ? 44 : 48};
      const items = Array.from(document.querySelectorAll('button, input:not([type="hidden"]), a[href], select, textarea')).filter((el) => {
        const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden';
      }).map((el) => { const r = el.getBoundingClientRect(); return { tag: el.tagName, id: el.id || el.getAttribute('name') || el.className, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }; });
      return {
        title: document.title, platform: app ? app.getAttribute('data-platform') : '', min: min,
        smallTargets: items.filter((item) => item.w < min - 0.5 || item.h < min - 0.5), targetCount: items.length,
        bg: getComputedStyle(document.documentElement).getPropertyValue('--color-bg').trim(), overflow: document.documentElement.scrollWidth > window.innerWidth,
        hasDialogRole: document.querySelectorAll('[role="dialog"]').length,
      };
    })()`)
    check('title and platform', initial.title.includes(LABEL[platform]) && initial.platform === platform && initial.overflow === false, JSON.stringify({ title: initial.title, platform: initial.platform }))
    check('touch targets >= platform minimum', initial.smallTargets.length === 0, JSON.stringify(initial.smallTargets))
    check('token-backed background', initial.bg.length > 0, initial.bg)
    await screenshot(template + '-' + platform + '-initial')

    // Real Tab traversal reaches the controls in DOM order (native buttons/inputs).
    await evaluate(`(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); const scroller = document.querySelector('.app-scroll'); if (scroller) scroller.scrollTop = 0; return true; })()`)
    const tabStops = []
    for (let step = 0; step < 36; step += 1) {
      await pressTab()
      const stop = await evaluate(`(() => { const el = document.activeElement; if (!el || el === document.body) return null; return { id: el.id || '', tag: el.tagName, name: el.getAttribute('name') || '', aria: el.getAttribute('aria-label') || '', text: (el.textContent || '').trim().slice(0, 24) }; })()`)
      if (stop === null) continue
      const key = stop.id || stop.aria || stop.name || (stop.tag + ':' + stop.text)
      if (tabStops.length > 0 && tabStops[0] === key) break
      tabStops.push(key)
    }
    await evaluate(`(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); const scroller = document.querySelector('.app-scroll'); if (scroller) scroller.scrollTop = 0; return true; })()`)
    const keyboardExpect = template === 'sign-in'
      ? ['theme-toggle', 'tab-password', 'identifier', 'password', 'password-toggle', 'forgot-btn', 'signin-submit', 'passkey-btn']
      : ['back-btn', 'theme-toggle', 'change-address', 'place-order']
    const missingStops = keyboardExpect.filter((key) => !tabStops.includes(key))
    check('keyboard Tab reaches primary controls', missingStops.length === 0 && tabStops.length >= keyboardExpect.length, JSON.stringify({ missingStops, count: tabStops.length }))
    if (template === 'checkout') check('keyboard reaches radio groups and steppers', tabStops.includes('fulfillment') && tabStops.includes('time') && tabStops.includes('payment') && tabStops.some((key) => key.includes('增加桂花拿铁数量')), JSON.stringify(tabStops.filter((key) => ['fulfillment', 'time', 'payment'].includes(key) || key.includes('数量'))))

    // 320 px horizontal overflow.
    await setViewport(320, 720)
    await sleep(180)
    const narrow = await evaluate(`(() => { const scroller = document.querySelector('.app-scroll'); const app = document.querySelector('.app'); return { doc: document.documentElement.scrollWidth, win: window.innerWidth, app: app ? app.scrollWidth : 0, scroller: scroller ? scroller.scrollWidth : 0, client: scroller ? scroller.clientWidth : 0 }; })()`)
    check('320px no horizontal overflow', narrow.doc <= 320 && narrow.app <= 320 && narrow.scroller <= narrow.client + 1, JSON.stringify(narrow))
    await setViewport(430, 900)
    await sleep(120)

    // Reduced motion support.
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await sleep(80)
    const reduced = await evaluate(`(() => { const sp = document.querySelector('.spinner'); return sp ? getComputedStyle(sp).animationName : ''; })()`)
    check('reduced motion disables spinner animation', reduced === 'none', String(reduced))
    await send('Emulation.setEmulatedMedia', { features: [] })

    // Manual theme toggle.
    const themeBefore = await evaluate(`getComputedStyle(document.body).backgroundColor`)
    await evaluate(`document.getElementById('theme-toggle').click()`)
    await sleep(140)
    const themeAfter = await evaluate(`({ after: getComputedStyle(document.body).backgroundColor, attr: document.documentElement.getAttribute('data-theme'), pressed: document.getElementById('theme-toggle').getAttribute('aria-pressed') })`)
    await screenshot(template + '-' + platform + '-dark')
    await evaluate(`document.getElementById('theme-toggle').click()`)
    await sleep(80)
    const theme = { before: themeBefore, after: themeAfter.after, attr: themeAfter.attr, pressed: themeAfter.pressed }
    check('theme toggle switches appearance', theme.attr === 'dark' && theme.pressed === 'true' && theme.before !== theme.after, JSON.stringify(theme))

    if (template === 'sign-in') {
      const invalidIdentifier = await evaluate(`(() => { const i = document.getElementById('identifier'); i.value = 'bad'; i.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('signin-submit').click(); const err = document.getElementById('identifier-error'); return { hidden: err.hidden, text: err.textContent, invalid: i.getAttribute('aria-invalid'), focus: document.activeElement.id, successHidden: document.getElementById('signin-success').hidden }; })()`)
      check('invalid identifier shows linked error', invalidIdentifier.hidden === false && invalidIdentifier.invalid === 'true' && invalidIdentifier.focus === 'identifier' && invalidIdentifier.successHidden === true, JSON.stringify(invalidIdentifier))
      const invalidPassword = await evaluate(`(() => { const i = document.getElementById('identifier'); i.value = 'demo@designhub.app'; i.dispatchEvent(new Event('input', { bubbles: true })); const p = document.getElementById('password'); p.value = 'short'; p.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('signin-submit').click(); const err = document.getElementById('password-error'); return { hidden: err.hidden, text: err.textContent, invalid: p.getAttribute('aria-invalid'), focus: document.activeElement.id }; })()`)
      check('short password shows linked error', invalidPassword.hidden === false && invalidPassword.invalid === 'true' && invalidPassword.focus === 'password', JSON.stringify(invalidPassword))
      const passwordToggle = await evaluate(`(() => { const p = document.getElementById('password'); const b = document.getElementById('password-toggle'); b.click(); const shown = p.type === 'text' && b.getAttribute('aria-pressed') === 'true' && b.textContent === '隐藏'; b.click(); return { shown, finalType: p.type, label: b.textContent }; })()`)
      check('password visibility toggle works', passwordToggle.shown === true && passwordToggle.finalType === 'password' && passwordToggle.label === '显示', JSON.stringify(passwordToggle))
      const loading = await evaluate(`(() => { const p = document.getElementById('password'); p.value = 'designhub2026'; p.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('signin-submit').click(); return { disabled: document.getElementById('signin-submit').disabled, spinnerHidden: document.getElementById('signin-spinner').hidden, busy: document.getElementById('signin-form').getAttribute('aria-busy') }; })()`)
      check('submit enters loading state', loading.disabled === true && loading.spinnerHidden === false && loading.busy === 'true', JSON.stringify(loading))
      await sleep(1000)
      const success = await evaluate(`(() => ({ viewHidden: document.getElementById('signin-view').hidden, successHidden: document.getElementById('signin-success').hidden, method: document.getElementById('success-method').textContent, focus: document.activeElement.id, title: document.getElementById('signin-success-title').textContent }))()`)
      check('valid password reaches success state', success.viewHidden === true && success.successHidden === false && success.method === '密码登录' && success.focus === 'signin-success-title', JSON.stringify(success))
      await screenshot(template + '-' + platform + '-success')

      const codeFlow = await evaluate(`(() => { document.getElementById('reset-signin').click(); document.getElementById('tab-code').click(); const panel = document.getElementById('panel-code').hidden === false && document.getElementById('panel-password').hidden === true; document.getElementById('code').value = '12'; document.getElementById('signin-submit').click(); const err = document.getElementById('code-error'); const invalid = err.hidden === false && document.getElementById('code').getAttribute('aria-invalid') === 'true'; document.getElementById('code').value = '123456'; document.getElementById('code').dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('signin-submit').click(); return { panel, invalid, label: document.getElementById('signin-submit-label').textContent }; })()`)
      check('code mode validates 6 digits', codeFlow.panel === true && codeFlow.invalid === true, JSON.stringify(codeFlow))
      await sleep(1000)
      const codeSuccess = await evaluate(`({ successHidden: document.getElementById('signin-success').hidden, method: document.getElementById('success-method').textContent })`)
      check('valid code reaches success state', codeSuccess.successHidden === false && codeSuccess.method === '验证码登录', JSON.stringify(codeSuccess))
    } else {
      const initialTotal = await evaluate(`({ total: document.getElementById('total').textContent, bar: document.getElementById('bar-total').textContent })`)
      check('initial checkout total', initialTotal.total === '¥50.00' && initialTotal.bar === '¥50.00', JSON.stringify(initialTotal))
      const quantity = await evaluate(`(() => { document.querySelector('.stepper-btn.inc[data-index="0"]').click(); return { qty0: document.querySelector('[data-qty="0"]').textContent, subtotal: document.getElementById('subtotal').textContent, discount: document.getElementById('discount').textContent, total: document.getElementById('total').textContent, bar: document.getElementById('bar-total').textContent, decDisabled: document.querySelector('.stepper-btn.dec[data-index="0"]').disabled }; })()`)
      check('quantity change recalculates totals', quantity.qty0 === '2' && quantity.subtotal === '¥72.00' && quantity.discount === '-¥5.00' && quantity.total === '¥73.00' && quantity.bar === '¥73.00' && quantity.decDisabled === false, JSON.stringify(quantity))
      const pickup = await evaluate(`(() => { document.querySelector('input[name="fulfillment"][value="pickup"]').click(); return { heading: document.getElementById('address-heading').textContent, name: document.getElementById('address-name').textContent, fee: document.getElementById('delivery-fee').textContent, total: document.getElementById('total').textContent, changeHidden: document.getElementById('change-address').hidden, legend: document.getElementById('time-legend').textContent }; })()`)
      check('pickup mode updates address and fee', pickup.heading === '自提门店' && pickup.name.includes('初蘅咖啡') && pickup.fee === '免配送费' && pickup.total === '¥67.00' && pickup.changeHidden === true && pickup.legend === '到店时间', JSON.stringify(pickup))
      const delivery = await evaluate(`(() => { document.querySelector('input[name="fulfillment"][value="delivery"]').click(); document.getElementById('change-address').click(); const name = document.getElementById('address-name').textContent; document.querySelector('input[name="time"][value="19:00–19:15"]').click(); document.querySelector('input[name="payment"][value="到店支付"]').click(); return { heading: document.getElementById('address-heading').textContent, name, eta: document.getElementById('delivery-eta').textContent, total: document.getElementById('total').textContent, payment: document.querySelector('input[name="payment"]:checked').value, disabledFull: document.querySelector('input[name="time"][value="19:30–19:45"]').disabled }; })()`)
      check('address/time/payment interactions update state', delivery.heading === '配送地址' && delivery.name === '陈默' && delivery.eta.includes('19:00–19:15') && delivery.total === '¥73.00' && delivery.payment === '到店支付' && delivery.disabledFull === true, JSON.stringify(delivery))
      const loading = await evaluate(`(() => { document.getElementById('place-order').click(); return { disabled: document.getElementById('place-order').disabled, spinnerHidden: document.getElementById('order-spinner').hidden, label: document.getElementById('order-label').textContent, busy: document.getElementById('checkout-form').getAttribute('aria-busy') }; })()`)
      check('checkout enters loading state', loading.disabled === true && loading.spinnerHidden === false && loading.label === '正在提交…' && loading.busy === 'true', JSON.stringify(loading))
      await sleep(1000)
      const success = await evaluate(`(() => ({ viewHidden: document.getElementById('checkout-view').hidden, successHidden: document.getElementById('checkout-success').hidden, barHidden: document.getElementById('checkout-bar').hidden, header: document.getElementById('checkout-header-title').textContent, mode: document.getElementById('success-mode').textContent, payment: document.getElementById('success-payment').textContent, total: document.getElementById('success-total').textContent, focus: document.activeElement.id }))()`)
      check('checkout reaches success state with matching totals', success.viewHidden === true && success.successHidden === false && success.barHidden === true && success.header === '订单完成' && success.mode === '配送到家' && success.payment === '到店支付' && success.total === '¥73.00' && success.focus === 'checkout-success-title', JSON.stringify(success))
      await screenshot(template + '-' + platform + '-success')
      const reset = await evaluate(`(() => { document.getElementById('reset-checkout').click(); return { viewHidden: document.getElementById('checkout-view').hidden, barHidden: document.getElementById('checkout-bar').hidden, header: document.getElementById('checkout-header-title').textContent, disabled: document.getElementById('place-order').disabled }; })()`)
      check('checkout reset restores form', reset.viewHidden === false && reset.barHidden === false && reset.header === '确认订单' && reset.disabled === false, JSON.stringify(reset))
      // Offline failure and retry.
      await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
      await evaluate('document.getElementById("place-order").click()')
      await sleep(1000)
      const offline = await evaluate(`({ errorHidden: document.getElementById('submit-error').hidden, error: document.getElementById('submit-error').textContent, disabled: document.getElementById('place-order').disabled, successHidden: document.getElementById('checkout-success').hidden })`)
      check('offline submit shows retryable error', offline.errorHidden === false && offline.error.includes('网络不可用') && offline.disabled === false && offline.successHidden === true, JSON.stringify(offline))
      await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
      await evaluate('document.getElementById("place-order").click()')
      await sleep(1000)
      const retry = await evaluate(`({ successHidden: document.getElementById('checkout-success').hidden, errorHidden: document.getElementById('submit-error').hidden })`)
      check('retry after offline succeeds', retry.successHidden === false && retry.errorHidden === true, JSON.stringify(retry))
    }
  }
}

// Tear down browser and collect unexpected runtime exceptions.
try { await send('Browser.close') } catch (error) { /* ignore */ }
await sleep(200)
try { ws.close() } catch (error) { /* ignore */ }
if (!child.killed) child.kill()
for (const exception of exceptions) check('runtime exception', false, exception)

const failed = results.filter((item) => !item.pass)
const summary = {
  ok: failed.length === 0,
  browser: browserPath,
  out: outDir,
  screens: join(screensDir, '<template>-<platform>-{initial,success}.png'),
  checks: results.length,
  passed: results.length - failed.length,
  failed: failed.length,
  results,
  testedAt: new Date().toISOString(),
}
writeFileSync(join(outDir, 'interaction-report.json'), JSON.stringify(summary, null, 2) + '\n')
if (JSON_OUT) console.log(JSON.stringify(summary, null, 2))
else {
  for (const platform of PLATFORMS) for (const template of TEMPLATES) {
    const own = results.filter((item) => item.platform === platform && item.template === template)
    console.log((own.every((item) => item.pass) ? 'PASS ' : 'FAIL ') + platform + '/' + template + ' — ' + own.filter((item) => item.pass).length + '/' + own.length + ' browser checks')
  }
  console.log('interaction checks: ' + summary.passed + ' passed, ' + summary.failed + ' failed · screenshots: ' + screensDir)
  console.log(summary.ok ? 'SCAFFOLD BROWSER ACCEPTANCE OK' : 'SCAFFOLD BROWSER ACCEPTANCE FAILED')
}
process.exitCode = summary.ok ? 0 : 1
