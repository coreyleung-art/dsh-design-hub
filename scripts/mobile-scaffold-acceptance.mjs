#!/usr/bin/env node
/**
 * Real-browser interaction acceptance for all eight interactive HTML scaffolds.
 *
 * Drives an installed standalone chrome-headless-shell (or Chrome) over the
 * DevTools Protocol with zero package dependencies. Validates initial render,
 * touch target sizes, 320px overflow, validation/error states, loading/success,
 * quantity/price recalculation, dark theme, reduced motion, tabs, filters,
 * master-detail, switches, modal focus trap / Escape, and offline retry.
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
async function pressTab(shift = false) {
  const modifiers = shift ? 8 : 0
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9, modifiers })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9, modifiers })
  await sleep(25)
}
async function pressEscape() {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 })
  await sleep(80)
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
const TEMPLATES = ['onboarding', 'sign-in', 'home-tabs', 'list-detail', 'settings', 'bottom-sheet', 'checkout', 'feedback-states']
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
    const keyboardExpectMap = {
      onboarding: ['theme-toggle', 'onboarding-next', 'onboarding-skip'],
      'sign-in': ['theme-toggle', 'tab-password', 'identifier', 'password', 'password-toggle', 'forgot-btn', 'signin-submit', 'passkey-btn'],
      'home-tabs': ['cart-button', 'theme-toggle', 'benefit-btn', 'quick-discover', 'quick-orders', 'quick-profile', 'home-all', 'tab-home'],
      'list-detail': ['theme-toggle', 'inspiration-search'],
      settings: ['theme-toggle', 'dark-switch', 'notify-order', 'notify-promo', 'reset-settings'],
      'bottom-sheet': ['theme-toggle', 'open-sheet'],
      checkout: ['back-btn', 'theme-toggle', 'change-address', 'place-order'],
      'feedback-states': ['theme-toggle', 'reorder-btn'],
    }
    const keyboardExpect = keyboardExpectMap[template]
    const missingStops = keyboardExpect.filter((key) => !tabStops.includes(key))
    check('keyboard Tab reaches primary controls', missingStops.length === 0 && tabStops.length >= keyboardExpect.length, JSON.stringify({ missingStops, count: tabStops.length }))
    if (template === 'checkout') check('keyboard reaches radio groups and steppers', tabStops.includes('fulfillment') && tabStops.includes('time') && tabStops.includes('payment') && tabStops.some((key) => key.includes('增加桂花拿铁数量')), JSON.stringify(tabStops.filter((key) => ['fulfillment', 'time', 'payment'].includes(key) || key.includes('数量'))))
    if (template === 'list-detail') check('keyboard reaches list filters, bookmarks and cards', tabStops.includes('BUTTON:全部') && tabStops.some((key) => key.startsWith('收藏：')) && tabStops.some((key) => key.startsWith('打开灵感：')), JSON.stringify(tabStops.slice(0, 8)))
    if (template === 'feedback-states') check('keyboard reaches feedback state buttons', ['BUTTON:加载中', 'BUTTON:空状态', 'BUTTON:出错', 'BUTTON:成功', 'BUTTON:离线'].every((key) => tabStops.includes(key)), JSON.stringify(tabStops.filter((key) => key.startsWith('BUTTON:'))))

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
    const reduced = await evaluate(`(() => { const sp = document.querySelector('.spinner'); const sk = document.querySelector('.skeleton'); return { spinner: sp ? getComputedStyle(sp).animationName : '', skeleton: sk ? getComputedStyle(sk).animationName : '' }; })()`)
    const reducedChecks = []
    if (reduced.spinner !== '') reducedChecks.push(reduced.spinner === 'none')
    if (reduced.skeleton !== '') reducedChecks.push(reduced.skeleton === 'none')
    check('reduced motion disables active animations', reducedChecks.every(Boolean), JSON.stringify(reduced))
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
    } else if (template === 'checkout') {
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
    } else if (template === 'onboarding') {
      const step1 = await evaluate(`(() => ({ viewHidden: document.getElementById('onboarding-view').hidden, step1Hidden: document.getElementById('step-1').hidden, progress: document.getElementById('progress-text').textContent, now: document.getElementById('progress-track').getAttribute('aria-valuenow') }))()`)
      check('onboarding starts on step 1', step1.viewHidden === false && step1.step1Hidden === false && step1.progress === '第 1 / 3 步' && step1.now === '1', JSON.stringify(step1))
      const step2 = await evaluate(`(() => { document.getElementById('onboarding-next').click(); return { step1: document.getElementById('step-1').hidden, step2: document.getElementById('step-2').hidden, progress: document.getElementById('progress-text').textContent, now: document.getElementById('progress-track').getAttribute('aria-valuenow'), focus: document.activeElement.id }; })()`)
      check('next advances to step 2 with progress and focus', step2.step1 === true && step2.step2 === false && step2.progress === '第 2 / 3 步' && step2.now === '2' && step2.focus === 'step-2-title', JSON.stringify(step2))
      const step3 = await evaluate(`(() => { document.getElementById('step2-next').click(); return { step2: document.getElementById('step-2').hidden, step3: document.getElementById('step-3').hidden, now: document.getElementById('progress-track').getAttribute('aria-valuenow'), focus: document.activeElement.id }; })()`)
      check('next advances to step 3 permission priming', step3.step2 === true && step3.step3 === false && step3.now === '3' && step3.focus === 'step-3-title', JSON.stringify(step3))
      await screenshot(template + '-' + platform + '-state')
      const back = await evaluate(`(() => { document.getElementById('step3-back').click(); return { step2: document.getElementById('step-2').hidden, step3: document.getElementById('step-3').hidden, now: document.getElementById('progress-track').getAttribute('aria-valuenow') }; })()`)
      check('back returns to step 2', back.step2 === false && back.step3 === true && back.now === '2', JSON.stringify(back))
      await evaluate(`document.getElementById('step2-next').click(); document.getElementById('allow-notify').click()`)
      await sleep(60)
      const allowed = await evaluate(`({ viewHidden: document.getElementById('onboarding-view').hidden, completeHidden: document.getElementById('onboarding-complete').hidden, eyebrow: document.getElementById('complete-eyebrow').textContent, notice: document.getElementById('complete-notice').textContent, title: document.getElementById('onboarding-complete-title').textContent, focus: document.activeElement.id })`)
      check('allow finishes with granted demo state', allowed.viewHidden === true && allowed.completeHidden === false && allowed.eyebrow === '引导完成' && allowed.notice === '已开启（演示）' && allowed.title === '准备好了，林晓' && allowed.focus === 'onboarding-complete-title', JSON.stringify(allowed))
      const reset = await evaluate(`(() => { document.getElementById('reset-onboarding').click(); return { step1: document.getElementById('step-1').hidden, complete: document.getElementById('onboarding-complete').hidden, now: document.getElementById('progress-track').getAttribute('aria-valuenow'), focus: document.activeElement.id }; })()`)
      check('reset replays onboarding from step 1', reset.step1 === false && reset.complete === true && reset.now === '1' && reset.focus === 'step-1-title', JSON.stringify(reset))
      const skip1 = await evaluate(`(() => { document.getElementById('onboarding-skip').click(); return { eyebrow: document.getElementById('complete-eyebrow').textContent, notice: document.getElementById('complete-notice').textContent, title: document.getElementById('onboarding-complete-title').textContent }; })()`)
      check('skip from step 1 completes without notice permission', skip1.eyebrow === '已跳过引导' && skip1.notice === '未设置' && skip1.title === '随时可以开始', JSON.stringify(skip1))
      const decline = await evaluate(`(() => { document.getElementById('reset-onboarding').click(); document.getElementById('onboarding-next').click(); document.getElementById('step2-next').click(); document.getElementById('decline-notify').click(); return { eyebrow: document.getElementById('complete-eyebrow').textContent, notice: document.getElementById('complete-notice').textContent, title: document.getElementById('onboarding-complete-title').textContent }; })()`)
      check('decline at permission step keeps onboarding usable', decline.eyebrow === '引导完成' && decline.notice === '暂不开启' && decline.title === '准备好了，林晓', JSON.stringify(decline))
    } else if (template === 'home-tabs') {
      const initialHome = await evaluate(`({ home: document.getElementById('panel-home').hidden, discover: document.getElementById('panel-discover').hidden, cart: document.getElementById('cart-count').textContent, selected: document.getElementById('tab-home').getAttribute('aria-selected') })`)
      check('home-tabs starts on home with empty cart', initialHome.home === false && initialHome.discover === true && initialHome.cart === '0' && initialHome.selected === 'true', JSON.stringify(initialHome))
      const benefit = await evaluate(`(() => { const b = document.getElementById('benefit-btn'); b.click(); const open = { hidden: document.getElementById('benefit-note').hidden, expanded: b.getAttribute('aria-expanded'), label: b.textContent }; b.click(); return { open, closed: document.getElementById('benefit-note').hidden, expanded: b.getAttribute('aria-expanded') }; })()`)
      check('member benefit disclosure toggles', benefit.open.hidden === false && benefit.open.expanded === 'true' && benefit.closed === true && benefit.expanded === 'false', JSON.stringify(benefit))
      const addQuick = await evaluate(`(() => { document.querySelector('.quick-btn[data-add-item="latte"]').click(); return { cart: document.getElementById('cart-count').textContent, label: document.getElementById('cart-button').getAttribute('aria-label'), toastHidden: document.getElementById('app-toast').hidden, toast: document.getElementById('app-toast').textContent }; })()`)
      check('quick add updates cart badge and toast', addQuick.cart === '1' && addQuick.label === '购物袋，1 件商品' && addQuick.toastHidden === false && addQuick.toast.includes('桂花拿铁') && addQuick.toast.includes('共 1 件'), JSON.stringify(addQuick))
      const discover = await evaluate(`(() => { document.getElementById('quick-discover').click(); const open = { discover: document.getElementById('panel-discover').hidden, home: document.getElementById('panel-home').hidden, selected: document.getElementById('tab-discover').getAttribute('aria-selected'), tabindex: document.getElementById('tab-discover').tabIndex, focus: document.activeElement.id }; const chip = document.querySelector('.filter-chip[data-filter="bakery"]'); chip.click(); const filtered = { count: document.getElementById('discover-count').textContent, visible: Array.from(document.querySelectorAll('.discovery-card')).filter(function(card){ return !card.hidden; }).length, pressed: chip.getAttribute('aria-pressed'), allPressed: document.querySelector('.filter-chip[data-filter="all"]').getAttribute('aria-pressed') }; document.querySelector('.filter-chip[data-filter="all"]').click(); document.querySelector('.filter-chip[data-filter="coffee"]').click(); const coffee = { count: document.getElementById('discover-count').textContent, visible: Array.from(document.querySelectorAll('.discovery-card')).filter(function(card){ return !card.hidden; }).length }; document.querySelector('.discovery-card[data-category="coffee"] [data-add-item="latte"]').click(); return { open, filtered, coffee, cart: document.getElementById('cart-count').textContent, toast: document.getElementById('app-toast').textContent }; })()`)
      check('tab switch and category filters update discover', discover.open.discover === false && discover.open.home === true && discover.open.selected === 'true' && discover.open.tabindex === 0 && discover.open.focus === 'tab-discover' && discover.filtered.count === '显示 1 款好味' && discover.filtered.visible === 1 && discover.filtered.pressed === 'true' && discover.filtered.allPressed === 'false' && discover.coffee.count === '显示 2 款好味' && discover.coffee.visible === 2, JSON.stringify(discover.open || discover))
      check('discover add-to-cart updates badge and toast', discover.cart === '2' && discover.toast.includes('桂花拿铁') && discover.toast.includes('共 2 件'), discover.toast)
      await screenshot(template + '-' + platform + '-state')
      const orders = await evaluate(`(() => { document.getElementById('tab-orders').click(); const open = { orders: document.getElementById('panel-orders').hidden, discover: document.getElementById('panel-discover').hidden, selected: document.getElementById('tab-orders').getAttribute('aria-selected') }; document.querySelector('.reorder-btn[data-reorder-item="latte"]').click(); return { open, cart: document.getElementById('cart-count').textContent, toast: document.getElementById('app-toast').textContent }; })()`)
      check('orders tab and reorder add another item', orders.open.orders === false && orders.open.discover === true && orders.open.selected === 'true' && orders.cart === '3' && orders.toast.includes('桂花拿铁') && orders.toast.includes('共 3 件'), JSON.stringify(orders))
      const tabKeys = await evaluate(`(() => { const ordersTab = document.getElementById('tab-orders'); ordersTab.focus(); ordersTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); const afterArrow = { selected: document.getElementById('tab-profile').getAttribute('aria-selected'), panel: document.getElementById('panel-profile').hidden, focus: document.activeElement.id }; document.getElementById('profile-home').click(); return { afterArrow, home: document.getElementById('panel-home').hidden, selected: document.getElementById('tab-home').getAttribute('aria-selected'), focus: document.activeElement.id }; })()`)
      check('tab keyboard arrows move focus and roving tabindex', tabKeys.afterArrow.selected === 'true' && tabKeys.afterArrow.panel === false && tabKeys.afterArrow.focus === 'tab-profile' && tabKeys.home === false && tabKeys.selected === 'true' && tabKeys.focus === 'tab-home', JSON.stringify(tabKeys))
      const cartButton = await evaluate(`(() => { document.getElementById('cart-button').click(); return { discover: document.getElementById('panel-discover').hidden, selected: document.getElementById('tab-discover').getAttribute('aria-selected'), toast: document.getElementById('app-toast').textContent }; })()`)
      check('cart button opens discover and summarizes count', cartButton.discover === false && cartButton.selected === 'true' && cartButton.toast.includes('3 件商品'), JSON.stringify(cartButton))
    } else if (template === 'list-detail') {
      const initialList = await evaluate(`({ listHidden: document.getElementById('list-view').hidden, detailHidden: document.getElementById('detail-view').hidden, count: document.getElementById('list-count').textContent, favorites: document.getElementById('favorite-count').textContent, backGhost: document.getElementById('detail-back').classList.contains('is-ghost'), backTab: document.getElementById('detail-back').tabIndex })`)
      check('list-detail starts on list with counts', initialList.listHidden === false && initialList.detailHidden === true && initialList.count === '共 6 条灵感' && initialList.favorites === '已收藏 0 条' && initialList.backGhost === true && initialList.backTab === -1, JSON.stringify(initialList))
      const search = await evaluate(`(() => { const input = document.getElementById('inspiration-search'); input.value = '木'; input.dispatchEvent(new Event('input', { bubbles: true })); const found = { count: document.getElementById('list-count').textContent, visible: Array.from(document.querySelectorAll('.list-card')).filter(function(card){ return !card.hidden; }).map(function(card){ return card.getAttribute('data-id'); }) }; input.value = '没有这种灵感'; input.dispatchEvent(new Event('input', { bubbles: true })); const empty = { count: document.getElementById('list-count').textContent, emptyHidden: document.getElementById('list-empty').hidden, resultsHidden: document.getElementById('list-results').hidden }; document.getElementById('clear-filters').click(); const cleared = { value: input.value, count: document.getElementById('list-count').textContent, focus: document.activeElement.id }; return { found, empty, cleared }; })()`)
      check('search filters and empty state with clear action', search.found.count === '共 1 条灵感' && search.found.visible.join(',') === 'wood-grain' && search.empty.count === '共 0 条灵感' && search.empty.emptyHidden === false && search.empty.resultsHidden === true && search.cleared.value === '' && search.cleared.count === '共 6 条灵感' && search.cleared.focus === 'inspiration-search', JSON.stringify(search))
      const topics = await evaluate(`(() => { const chip = document.querySelector('[data-list-filter="material"]'); chip.click(); const material = { count: document.getElementById('list-count').textContent, visible: Array.from(document.querySelectorAll('.list-card')).filter(function(card){ return !card.hidden; }).map(function(card){ return card.getAttribute('data-id'); }), pressed: chip.getAttribute('aria-pressed') }; document.querySelector('[data-list-filter="all"]').click(); return { material, count: document.getElementById('list-count').textContent }; })()`)
      check('topic filter narrows list', topics.material.count === '共 2 条灵感' && topics.material.visible.sort().join(',') === 'linen-cloth,wood-grain' && topics.material.pressed === 'true' && topics.count === '共 6 条灵感', JSON.stringify(topics))
      const bookmark = await evaluate(`(() => { const b = document.querySelector('[data-bookmark="morning-cup"]'); b.click(); const on = { pressed: b.getAttribute('aria-pressed'), count: document.getElementById('favorite-count').textContent }; b.click(); const off = { pressed: b.getAttribute('aria-pressed'), count: document.getElementById('favorite-count').textContent }; b.click(); return { on, off, finalCount: document.getElementById('favorite-count').textContent }; })()`)
      check('bookmark toggles aria-pressed and count', bookmark.on.pressed === 'true' && bookmark.on.count === '已收藏 1 条' && bookmark.off.pressed === 'false' && bookmark.off.count === '已收藏 0 条' && bookmark.finalCount === '已收藏 1 条', JSON.stringify(bookmark))
      const detail = await evaluate(`(() => { const input = document.getElementById('inspiration-search'); input.value = '杯'; input.dispatchEvent(new Event('input', { bubbles: true })); const opener = document.querySelector('[data-open="morning-cup"]'); opener.click(); return { visible: Array.from(document.querySelectorAll('.list-card')).filter(function(card){ return !card.hidden; }).map(function(card){ return card.getAttribute('data-id'); }), listHidden: document.getElementById('list-view').hidden, detailHidden: document.getElementById('detail-view').hidden, title: document.getElementById('detail-title').textContent, category: document.getElementById('detail-category').textContent, reading: document.getElementById('detail-reading').textContent, paragraphs: document.querySelectorAll('#detail-body p').length, hasSvg: !!document.querySelector('#detail-cover svg'), backGhost: document.getElementById('detail-back').classList.contains('is-ghost'), backTab: document.getElementById('detail-back').tabIndex, topbar: document.getElementById('detail-topbar-title').textContent, focus: document.activeElement.id, pressed: document.getElementById('detail-favorite').getAttribute('aria-pressed'), label: document.getElementById('detail-favorite-label').textContent }; })()`)
      check('opening detail shows content, favorite sync and focus', detail.visible.join(',') === 'morning-cup' && detail.listHidden === true && detail.detailHidden === false && detail.title === '晨间第一只杯子' && detail.category === '器物' && detail.reading === '2 分钟阅读' && detail.paragraphs === 2 && detail.hasSvg === true && detail.backGhost === false && detail.backTab === 0 && detail.topbar === '灵感详情' && detail.focus === 'detail-title' && detail.pressed === 'true' && detail.label === '已收藏这条灵感', JSON.stringify(detail))
      await screenshot(template + '-' + platform + '-state')
      const toggled = await evaluate(`(() => { const fav = document.getElementById('detail-favorite'); fav.click(); const off = { pressed: fav.getAttribute('aria-pressed'), label: document.getElementById('detail-favorite-label').textContent, count: document.getElementById('favorite-count').textContent }; fav.click(); return { off, on: fav.getAttribute('aria-pressed') }; })()`)
      check('detail favorite stays in sync with list count', toggled.off.pressed === 'false' && toggled.off.label === '收藏这条灵感' && toggled.off.count === '已收藏 0 条' && toggled.on === 'true', JSON.stringify(toggled))
      const back = await evaluate(`(() => { document.getElementById('detail-back-bottom').click(); const restored = { listHidden: document.getElementById('list-view').hidden, detailHidden: document.getElementById('detail-view').hidden, search: document.getElementById('inspiration-search').value, count: document.getElementById('list-count').textContent, focusOpen: document.activeElement.getAttribute('data-open'), backGhost: document.getElementById('detail-back').classList.contains('is-ghost'), topbar: document.getElementById('detail-topbar-title').textContent }; document.querySelector('[data-open="morning-cup"]').click(); document.getElementById('detail-back').click(); return { restored, afterTopbarBack: { listHidden: document.getElementById('list-view').hidden, focusOpen: document.activeElement.getAttribute('data-open') } }; })()`)
      check('back restores list, filter state and opener focus', back.restored.listHidden === false && back.restored.detailHidden === true && back.restored.search === '杯' && back.restored.count === '共 1 条灵感' && back.restored.focusOpen === 'morning-cup' && back.restored.backGhost === true && back.restored.topbar === '灵感收藏' && back.afterTopbarBack.listHidden === false && back.afterTopbarBack.focusOpen === 'morning-cup', JSON.stringify(back))
    } else if (template === 'settings') {
      const initialSettings = await evaluate(`({ dark: document.getElementById('dark-switch').getAttribute('aria-checked'), order: document.getElementById('notify-order').getAttribute('aria-checked'), promo: document.getElementById('notify-promo').getAttribute('aria-checked'), summary: document.getElementById('notify-summary').textContent, statusHidden: document.getElementById('settings-status').hidden })`)
      check('settings defaults reflect headless light theme and notifications', initialSettings.dark === 'false' && initialSettings.order === 'true' && initialSettings.promo === 'false' && initialSettings.summary === '已开启 1 / 2 项通知' && initialSettings.statusHidden === true, JSON.stringify(initialSettings))
      const notifications = await evaluate(`(() => { const order = document.getElementById('notify-order'); const promo = document.getElementById('notify-promo'); promo.click(); const both = { promo: promo.getAttribute('aria-checked'), summary: document.getElementById('notify-summary').textContent }; order.click(); const one = { order: order.getAttribute('aria-checked'), summary: document.getElementById('notify-summary').textContent }; order.click(); return { both, one, final: document.getElementById('notify-summary').textContent }; })()`)
      check('notification switches update aria-checked and summary', notifications.both.promo === 'true' && notifications.both.summary === '已开启 2 / 2 项通知' && notifications.one.order === 'false' && notifications.one.summary === '已开启 1 / 2 项通知' && notifications.final === '已开启 2 / 2 项通知', JSON.stringify(notifications))
      const beforeDark = await evaluate(`getComputedStyle(document.body).backgroundColor`)
      await evaluate(`document.getElementById('dark-switch').click()`)
      await sleep(140)
      const darkState = await evaluate(`({ attr: document.documentElement.getAttribute('data-theme'), switchState: document.getElementById('dark-switch').getAttribute('aria-checked'), pressed: document.getElementById('theme-toggle').getAttribute('aria-pressed'), bg: getComputedStyle(document.body).backgroundColor })`)
      check('dark switch changes theme and syncs topbar', darkState.attr === 'dark' && darkState.switchState === 'true' && darkState.pressed === 'true' && beforeDark !== darkState.bg, JSON.stringify({ beforeDark, darkState }))
      await evaluate(`document.getElementById('theme-toggle').click()`)
      await sleep(140)
      const lightState = await evaluate(`({ attr: document.documentElement.getAttribute('data-theme'), switchState: document.getElementById('dark-switch').getAttribute('aria-checked') })`)
      check('topbar theme toggle syncs dark switch back', lightState.attr === 'light' && lightState.switchState === 'false', JSON.stringify(lightState))
      await evaluate(`document.getElementById('dark-switch').click(); document.getElementById('notify-promo').click()`)
      await sleep(120)
      const resetSettings = await evaluate(`(() => { document.getElementById('reset-settings').click(); return { attr: document.documentElement.getAttribute('data-theme'), dark: document.getElementById('dark-switch').getAttribute('aria-checked'), order: document.getElementById('notify-order').getAttribute('aria-checked'), promo: document.getElementById('notify-promo').getAttribute('aria-checked'), summary: document.getElementById('notify-summary').textContent, statusHidden: document.getElementById('settings-status').hidden, status: document.getElementById('settings-status').textContent }; })()`)
      check('reset restores defaults and follows system appearance', resetSettings.attr === null && resetSettings.dark === 'false' && resetSettings.order === 'true' && resetSettings.promo === 'false' && resetSettings.summary === '已开启 1 / 2 项通知' && resetSettings.statusHidden === false && resetSettings.status.includes('默认设置'), JSON.stringify(resetSettings))
      await screenshot(template + '-' + platform + '-state')
    } else if (template === 'bottom-sheet') {
      const closed = await evaluate(`({ backdropHidden: document.getElementById('sheet-backdrop').hidden, inert: document.getElementById('page-content').hasAttribute('inert'), expanded: document.getElementById('open-sheet').getAttribute('aria-expanded'), dialogRole: document.getElementById('spec-sheet').getAttribute('role'), modal: document.getElementById('spec-sheet').getAttribute('aria-modal') })`)
      check('bottom sheet starts closed with hidden dialog', closed.backdropHidden === true && closed.inert === false && closed.expanded === 'false' && closed.dialogRole === 'dialog' && closed.modal === 'true', JSON.stringify(closed))
      const opened = await evaluate(`(() => { document.getElementById('open-sheet').click(); return { backdropHidden: document.getElementById('sheet-backdrop').hidden, inert: document.getElementById('page-content').hasAttribute('inert'), expanded: document.getElementById('open-sheet').getAttribute('aria-expanded'), focus: document.activeElement.id, sheetInside: document.getElementById('spec-sheet').contains(document.activeElement) }; })()`)
      check('open shows modal, inerts background and moves focus', opened.backdropHidden === false && opened.inert === true && opened.expanded === 'true' && opened.focus === 'sheet-close' && opened.sheetInside === true, JSON.stringify(opened))
      const choices = await evaluate(`(() => { document.querySelector('input[name="cup"][value="大杯"]').click(); document.querySelector('input[name="temp"][value="冰"]').click(); document.querySelector('input[name="sweet"][value="无糖"]').click(); const min = ${platform === 'ios' ? 44 : 48}; const items = Array.from(document.querySelectorAll('#spec-sheet button, #spec-sheet input')).filter(function(el){ const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).map(function(el){ const r = el.getBoundingClientRect(); return { id: el.id || el.getAttribute('name'), w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }; }); return { price: document.getElementById('sheet-price').textContent, choice: document.getElementById('sheet-choice').textContent, small: items.filter(function(item){ return item.w < min - 0.5 || item.h < min - 0.5; }) }; })()`)
      check('spec choices update sheet summary and price', choices.price === '¥31.00' && choices.choice === '大杯 · 冰 · 无糖', JSON.stringify(choices))
      check('sheet controls meet touch target minimum', choices.small.length === 0, JSON.stringify(choices.small))
      await screenshot(template + '-' + platform + '-state')
      await evaluate(`document.getElementById('sheet-close').focus()`)
      await pressTab(true)
      const wrapBack = await evaluate(`({ id: document.activeElement.id, inside: document.getElementById('spec-sheet').contains(document.activeElement) })`)
      check('Shift+Tab from first control wraps inside dialog', wrapBack.inside === true && wrapBack.id === 'sheet-confirm', JSON.stringify(wrapBack))
      await pressTab()
      const wrapForward = await evaluate(`({ id: document.activeElement.id, inside: document.getElementById('spec-sheet').contains(document.activeElement) })`)
      check('Tab from last control wraps to first inside dialog', wrapForward.inside === true && wrapForward.id === 'sheet-close', JSON.stringify(wrapForward))
      const insideFlags = []
      const visited = []
      for (let index = 0; index < 9; index += 1) { await pressTab(); const state = await evaluate(`({ id: document.activeElement.id || document.activeElement.getAttribute('name') || document.activeElement.textContent.trim().slice(0, 12), inside: document.getElementById('spec-sheet').contains(document.activeElement) })`); insideFlags.push(state.inside); visited.push(state.id) }
      check('Tab never escapes modal focus trap', insideFlags.every(Boolean) && visited.some((id) => id === 'sheet-confirm' || id === 'sheet-cancel'), JSON.stringify({ insideFlags, visited }))
      await pressEscape()
      const escaped = await evaluate(`({ backdropHidden: document.getElementById('sheet-backdrop').hidden, inert: document.getElementById('page-content').hasAttribute('inert'), expanded: document.getElementById('open-sheet').getAttribute('aria-expanded'), focus: document.activeElement.id })`)
      check('Escape closes sheet and returns focus to trigger', escaped.backdropHidden === true && escaped.inert === false && escaped.expanded === 'false' && escaped.focus === 'open-sheet', JSON.stringify(escaped))
      const cancel = await evaluate(`(() => { document.getElementById('open-sheet').click(); document.getElementById('sheet-cancel').click(); return { backdropHidden: document.getElementById('sheet-backdrop').hidden, focus: document.activeElement.id, summary: document.getElementById('selection-summary').textContent, price: document.getElementById('selection-price').textContent }; })()`)
      await sleep(80)
      check('cancel closes without applying unconfirmed choices', cancel.backdropHidden === true && cancel.focus === 'open-sheet' && cancel.summary === '中杯 · 热 · 少糖' && cancel.price === '¥28.00', JSON.stringify(cancel))
      const confirm = await evaluate(`(() => { document.getElementById('open-sheet').click(); document.getElementById('sheet-confirm').click(); return { backdropHidden: document.getElementById('sheet-backdrop').hidden, summary: document.getElementById('selection-summary').textContent, price: document.getElementById('selection-price').textContent, statusHidden: document.getElementById('page-status').hidden, status: document.getElementById('page-status').textContent, trigger: document.getElementById('open-sheet').textContent, focus: document.activeElement.id }; })()`)
      await sleep(80)
      check('confirm applies selection, total and status feedback', confirm.backdropHidden === true && confirm.summary === '大杯 · 冰 · 无糖' && confirm.price === '¥31.00' && confirm.statusHidden === false && confirm.status.includes('已加入购物袋：大杯 · 冰 · 无糖 · ¥31.00') && confirm.trigger === '修改规格', JSON.stringify(confirm))
      const backdropDismiss = await evaluate(`(() => { document.getElementById('open-sheet').click(); const backdrop = document.getElementById('sheet-backdrop'); backdrop.click(); return { backdropHidden: backdrop.hidden, inert: document.getElementById('page-content').hasAttribute('inert'), focus: document.activeElement.id }; })()`)
      check('backdrop click dismisses sheet and restores focus', backdropDismiss.backdropHidden === true && backdropDismiss.inert === false && backdropDismiss.focus === 'open-sheet', JSON.stringify(backdropDismiss))
    } else if (template === 'feedback-states') {
      const initialStates = await evaluate(`({ successHidden: document.getElementById('state-success').hidden, loadingHidden: document.getElementById('state-loading').hidden, busy: document.getElementById('feedback-card').getAttribute('aria-busy'), pressed: document.querySelector('.state-btn[data-state="success"]').getAttribute('aria-pressed'), status: document.getElementById('state-status').textContent })`)
      check('feedback starts on success state', initialStates.successHidden === false && initialStates.loadingHidden === true && initialStates.busy === 'false' && initialStates.pressed === 'true' && initialStates.status === '当前状态：成功', JSON.stringify(initialStates))
      const errorState = await evaluate(`(() => { document.querySelector('.state-btn[data-state="error"]').click(); return { errorHidden: document.getElementById('state-error').hidden, successHidden: document.getElementById('state-success').hidden, pressed: document.querySelector('.state-btn[data-state="error"]').getAttribute('aria-pressed'), busy: document.getElementById('feedback-card').getAttribute('aria-busy'), status: document.getElementById('state-status').textContent }; })()`)
      check('state switcher shows error state', errorState.errorHidden === false && errorState.successHidden === true && errorState.pressed === 'true' && errorState.busy === 'false' && errorState.status === '当前状态：出错', JSON.stringify(errorState))
      await screenshot(template + '-' + platform + '-state')
      await evaluate(`document.getElementById('retry-btn').click()`)
      const retrying = await evaluate(`({ loadingHidden: document.getElementById('state-loading').hidden, errorHidden: document.getElementById('state-error').hidden, busy: document.getElementById('feedback-card').getAttribute('aria-busy'), pressed: document.querySelector('.state-btn[data-state="loading"]').getAttribute('aria-pressed') })`)
      check('retry enters loading state with aria-busy', retrying.loadingHidden === false && retrying.errorHidden === true && retrying.busy === 'true' && retrying.pressed === 'true', JSON.stringify(retrying))
      await sleep(1050)
      const recovered = await evaluate(`({ successHidden: document.getElementById('state-success').hidden, loadingHidden: document.getElementById('state-loading').hidden, busy: document.getElementById('feedback-card').getAttribute('aria-busy'), pressed: document.querySelector('.state-btn[data-state="success"]').getAttribute('aria-pressed'), focus: document.activeElement.id, toastHidden: document.getElementById('feedback-toast').hidden, toast: document.getElementById('feedback-toast').textContent })`)
      check('retry recovers to success and focuses heading', recovered.successHidden === false && recovered.loadingHidden === true && recovered.busy === 'false' && recovered.pressed === 'true' && recovered.focus === 'feedback-success-title' && recovered.toastHidden === false && recovered.toast.includes('同步完成'), JSON.stringify(recovered))
      const empty = await evaluate(`(() => { document.querySelector('.state-btn[data-state="empty"]').click(); const emptyOpen = document.getElementById('state-empty').hidden; document.getElementById('empty-shop').click(); const toast = { hidden: document.getElementById('feedback-toast').hidden, text: document.getElementById('feedback-toast').textContent }; document.querySelector('.state-btn[data-state="offline"]').click(); const offline = document.getElementById('state-offline').hidden; document.getElementById('reconnect-btn').click(); return { emptyOpen, toast, offline, loading: document.getElementById('state-loading').hidden, busy: document.getElementById('feedback-card').getAttribute('aria-busy') }; })()`)
      check('empty state action and offline reconnect enter loading', empty.emptyOpen === false && empty.toast.hidden === false && empty.toast.text.includes('演示提示') && empty.offline === false && empty.loading === false && empty.busy === 'true', JSON.stringify(empty))
      await sleep(1050)
      const reconnected = await evaluate(`({ successHidden: document.getElementById('state-success').hidden, focus: document.activeElement.id, toast: document.getElementById('feedback-toast').textContent })`)
      check('offline reconnect recovers to success', reconnected.successHidden === false && reconnected.focus === 'feedback-success-title' && reconnected.toast.includes('同步完成'), JSON.stringify(reconnected))
      const loading = await evaluate(`(() => { document.querySelector('.state-btn[data-state="loading"]').click(); return { loadingHidden: document.getElementById('state-loading').hidden, busy: document.getElementById('feedback-card').getAttribute('aria-busy'), status: document.getElementById('state-status').textContent }; })()`)
      await sleep(1000)
      const loadingStays = await evaluate(`({ loadingHidden: document.getElementById('state-loading').hidden, busy: document.getElementById('feedback-card').getAttribute('aria-busy') })`)
      check('manual loading state persists without auto transition', loading.loadingHidden === false && loading.busy === 'true' && loading.status === '当前状态：加载中' && loadingStays.loadingHidden === false && loadingStays.busy === 'true', JSON.stringify({ loading, loadingStays }))
      const reorder = await evaluate(`(() => { document.querySelector('.state-btn[data-state="success"]').click(); const button = document.getElementById('reorder-btn'); button.click(); const first = document.getElementById('feedback-toast').textContent; button.click(); return { first, second: document.getElementById('feedback-toast').textContent, hidden: document.getElementById('feedback-toast').hidden }; })()`)
      check('success reorder action gives local cart feedback', reorder.first.includes('共 1 件') && reorder.second.includes('共 2 件') && reorder.hidden === false, JSON.stringify(reorder))
    }
  }
}

// Tear down browser and collect unexpected runtime exceptions.
try { await Promise.race([send('Browser.close').catch(() => {}), sleep(1200)]) } catch (error) { /* ignore */ }
await sleep(150)
try { ws.close() } catch (error) { /* ignore */ }
if (!child.killed) { try { child.kill() } catch (error) { /* ignore */ } }
for (const exception of exceptions) check('runtime exception', false, exception)

const failed = results.filter((item) => !item.pass)
const summary = {
  ok: failed.length === 0,
  browser: browserPath,
  out: outDir,
  screens: join(screensDir, '<template>-<platform>-{initial,state,dark,success}.png'),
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
