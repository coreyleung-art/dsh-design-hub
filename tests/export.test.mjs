/**
 * Token export compiler tests. Run: node tests/export.test.mjs
 */
import assert from 'node:assert/strict'
import { SLOTS } from '../lib/catalog.js'
import { EXPORT_TARGETS, exportTokens, renderExport } from '../lib/export.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const tokens = Object.fromEntries(SLOTS.map((slot) => [slot.id, slot.light]))
tokens['color.brand'] = '#2450d8'
tokens.dark = { 'color.bg': '#000000', 'color.fg': '#ffffff' }

const result = exportTokens({ tokens, prefix: 'acme', targets: EXPORT_TARGETS.map((target) => target.id) })
check('export ok', result.ok === true)
check('export files', result.files.length === 7)
check('export css', result.files.find((file) => file.name === 'tokens.css').content.includes('--acme-color-bg'))
check('export dark', result.files.find((file) => file.name === 'tokens.css').content.includes('[data-theme="dark"]'))
check('export scss', result.files.find((file) => file.name === 'tokens.scss').content.includes('$acme-color-bg'))
check('export js', result.files.find((file) => file.name === 'tokens.mjs').content.includes('export const tokens'))
check('export json', JSON.parse(result.files.find((file) => file.name === 'tokens.json').content).tokens['color.bg'] === '#ffffff')
check('export swift', result.files.find((file) => file.name === 'DesignTokens.swift').content.includes('public static let colorBg'))
check('export android colors', result.files.find((file) => file.name === 'colors.xml').content.includes('acme_color_bg'))
check('export android dimens', result.files.find((file) => file.name === 'dimens.xml').content.includes('acme_space_md'))
check('export missing', Array.isArray(result.missing))

const cssOnly = exportTokens({ tokens })
check('default target css', cssOnly.files.length === 1 && cssOnly.files[0].name === 'tokens.css')
const rendered = renderExport(cssOnly)
check('render export', rendered.includes('# Token export') && rendered.includes('```css'))

const empty = exportTokens({ tokens: {} })
check('empty tokens', empty.ok === false)
const badTarget = exportTokens({ tokens, targets: ['nope'] })
check('bad target', badTarget.ok === false)

console.log('design-hub export: ' + String(checks) + ' checks passed')
