/**
 * Interactive mobile scaffold tests (static contract + token sync + validate).
 * Run: node tests/mobile-scaffold.test.mjs
 */
import { readFileSync } from 'node:fs'
import { buildMobileTokens, listMobileScaffolds, runMobile } from '../lib/mobile.js'
import { validateDesign } from '../lib/validate.js'
import { __internals } from '../index.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const scaffolds = listMobileScaffolds()
check('eight scaffolds', scaffolds.length === 8 && scaffolds.map((item) => item.id).join(',') === 'onboarding,sign-in,home-tabs,list-detail,settings,bottom-sheet,checkout,feedback-states')
check('scaffold action advertised', __internals.mobileDefinition().parameters.properties.action.enum.includes('scaffold'))
check('unknown template fails', runMobile({ action: 'scaffold', platformId: 'ios', templateId: 'nope' }).ok === false)
check('missing platform fails', runMobile({ action: 'scaffold', templateId: 'sign-in' }).ok === false)

const expectedBg = { ios: '#FFFFFF', android: '#FEF7FF', harmonyos: '#F1F3F5' }
const expectedFont = { ios: 'SF Pro', android: 'Roboto', harmonyos: 'HarmonyOS Sans' }
const expectedIds = {
  onboarding: ['theme-toggle', 'onboarding-view', 'step-1', 'step-2', 'step-3', 'progress-track', 'onboarding-next', 'onboarding-skip', 'step2-next', 'step2-back', 'allow-notify', 'decline-notify', 'onboarding-complete', 'reset-onboarding'],
  'sign-in': ['theme-toggle', 'signin-form', 'identifier', 'password', 'code', 'tab-password', 'tab-code', 'password-toggle', 'signin-submit', 'signin-success', 'reset-signin'],
  'home-tabs': ['theme-toggle', 'cart-button', 'cart-count', 'panel-home', 'panel-discover', 'panel-orders', 'panel-profile', 'tab-home', 'tab-discover', 'tab-orders', 'tab-profile', 'discover-count', 'app-toast'],
  'list-detail': ['theme-toggle', 'detail-back', 'inspiration-search', 'list-results', 'list-empty', 'clear-filters', 'detail-view', 'detail-title', 'detail-favorite', 'detail-back-bottom', 'favorite-count'],
  settings: ['theme-toggle', 'dark-switch', 'notify-order', 'notify-promo', 'notify-summary', 'reset-settings', 'settings-status'],
  'bottom-sheet': ['theme-toggle', 'open-sheet', 'sheet-backdrop', 'spec-sheet', 'sheet-close', 'sheet-cancel', 'sheet-confirm', 'sheet-price', 'selection-summary', 'page-status'],
  checkout: ['theme-toggle', 'checkout-form', 'back-btn', 'change-address', 'line-list', 'checkout-bar', 'place-order', 'checkout-success', 'reset-checkout'],
  'feedback-states': ['theme-toggle', 'feedback-card', 'state-loading', 'state-empty', 'state-error', 'state-success', 'state-offline', 'retry-btn', 'reconnect-btn', 'reorder-btn', 'empty-shop', 'state-status'],
}

for (const platformId of ['ios', 'android', 'harmonyos']) {
  const bundle = buildMobileTokens({ platformId })
  const platformLabel = platformId === 'harmonyos' ? 'HarmonyOS' : platformId === 'ios' ? 'iOS' : 'Android'
  for (const scaffold of scaffolds) {
    const result = runMobile({ action: 'scaffold', platformId, templateId: scaffold.id })
    check(platformId + '/' + scaffold.id + ' ok', result.ok === true && result.action === 'scaffold')
    check(platformId + '/' + scaffold.id + ' filename', result.filename === scaffold.id + '-' + platformId + '.html')
    check(platformId + '/' + scaffold.id + ' bytes', result.bytes > 20000 && result.bytes === Buffer.byteLength(result.html, 'utf8'))
    const html = result.html
    check(platformId + '/' + scaffold.id + ' document', html.startsWith('<!doctype html>') && html.includes('<html lang="zh-CN">') && html.includes('name="viewport"'))
    check(platformId + '/' + scaffold.id + ' platform', html.includes('data-platform="' + platformId + '"') && html.includes(platformLabel))
    check(platformId + '/' + scaffold.id + ' no external resources', !/https?:\/\//i.test(html) && !/<link\b/i.test(html) && !/\b(?:src|href)\s*=\s*["']\/\//i.test(html) && !/\bfetch\s*\(/.test(html))
    check(platformId + '/' + scaffold.id + ' uses platform bg token', html.includes('--color-bg: ' + expectedBg[platformId] + ';'))
    check(platformId + '/' + scaffold.id + ' uses platform fonts', html.includes(expectedFont[platformId]))
    check(platformId + '/' + scaffold.id + ' no baseline brand', !html.includes('--color-brand: #4d6bfe') && !html.includes('--color-brand: #7c91ff'))
    for (const id of expectedIds[scaffold.id]) check(platformId + '/' + scaffold.id + ' id ' + id, html.includes('id="' + id + '"'))
    const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g)).map((match) => match[1])
    check(platformId + '/' + scaffold.id + ' scripts parse', scripts.length === 2 && scripts.every((script) => { try { new Function(script); return true } catch (error) { console.error(error); return false } }))
    const css = html.match(/<style>([\s\S]*?)<\/style>/)[1]
    const markup = html.match(/<body>([\s\S]*?)<script>/)[1]
    const validation = validateDesign({ tokens: { ...bundle.tokens, dark: bundle.dark }, css, markup })
    check(platformId + '/' + scaffold.id + ' validate no errors', validation.ok === true && validation.summary.errors === 0)
    if (validation.summary.errors > 0) console.error(platformId, scaffold.id, validation.findings.filter((finding) => finding.severity === 'error'))
    check(platformId + '/' + scaffold.id + ' focus + reduced motion', html.includes(':focus-visible') && html.includes('prefers-reduced-motion'))
    check(platformId + '/' + scaffold.id + ' dark tokens', html.includes(':root[data-theme="dark"]') && html.includes('@media (prefers-color-scheme: dark)'))
    const file = readFileSync(new URL('../templates/mobile/' + result.filename, import.meta.url), 'utf8')
    check(platformId + '/' + scaffold.id + ' checked-in template in sync', file === html)
  }
}

console.log('design-hub mobile scaffolds: ' + String(checks) + ' checks passed')
