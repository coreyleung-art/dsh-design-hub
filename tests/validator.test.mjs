/**
 * Standards validator tests. Run: node tests/validator.test.mjs
 */
import assert from 'node:assert/strict'
import { contrastRatio, flattenTokens, parseColor, validateDesign } from '../lib/validate.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const baseTokens = {
  'color.bg': '#ffffff',
  'color.surface': '#f7f8fa',
  'color.fg': '#16181d',
  'color.fg.muted': '#5b6472',
  'color.border': '#e3e6eb',
  'color.brand': '#2450d8',
  'radius.md': '8px',
  'space.md': '12px',
  'font.sans': 'ui-sans-serif, system-ui, sans-serif',
  'text.md': '14px',
  'shadow.overlay': '0 12px 32px rgba(15, 23, 42, 0.16)',
  'motion.fast': '120ms',
}

const goodCss = [
  '.btn { color: var(--ds-color-fg); background: var(--ds-color-brand); }',
  '.btn:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }',
  '@media (prefers-reduced-motion: reduce) { .btn { transition: none; } }',
].join('\n')

const goodMarkup = '<button type="button">保存</button><img src="cover.png" alt="封面">'

// --- color math
check('black/white contrast is 21', Math.abs(contrastRatio('#000000', '#ffffff') - 21) < 0.01)
check('parse short hex', parseColor('#fff').r === 255 && parseColor('#fff').g === 255)
check('parse rgba', Math.abs(parseColor('rgba(0, 0, 0, 0.5)').a - 0.5) < 0.001)
check('transparent is not a color', parseColor('transparent') === null)

// --- DTCG flattening
const dtcg = flattenTokens({
  color: { fg: { $type: 'color', $value: '#101010' } },
  space: { md: { $type: 'dimension', $value: '12px' } },
})
check('dtcg flatten count', dtcg.length === 2)
check('dtcg flatten value', dtcg[0].value === '#101010')

// --- good contract passes
const good = validateDesign({ tokens: baseTokens, css: goodCss, markup: goodMarkup })
check('good verdict', good.verdict === 'pass')
check('good score', good.score === 100)
check('good no findings', good.findings.length === 0)
check('manual checklist', Array.isArray(good.manual) && good.manual.length === 6)

// --- baseline brand is flagged
const baseline = validateDesign({ tokens: { ...baseTokens, 'color.brand': '#4d6bfe' } })
check('placeholder brand warning', baseline.findings.some((finding) => finding.ruleId === 'color.placeholder-brand'))
check('baseline still warn', baseline.verdict === 'warn')

// --- low contrast
const low = validateDesign({ tokens: { ...baseTokens, 'color.fg': '#aaaaaa' } })
check('low contrast error', low.findings.some((finding) => finding.ruleId === 'color.contrast.text' && finding.severity === 'error'))
check('low contrast verdict', low.verdict === 'fail')

// --- brand used as text warning
const brandText = validateDesign({ tokens: { ...baseTokens, 'color.brand': '#7c7cff' } })
check('brand ui warning', brandText.findings.some((finding) => finding.ruleId === 'color.contrast.ui'))

// --- type / spacing
const smallText = validateDesign({ tokens: { ...baseTokens, 'text.md': '11px' } })
check('small text error', smallText.findings.some((finding) => finding.ruleId === 'type.min-size'))
const offGrid = validateDesign({ tokens: { ...baseTokens, 'space.md': '13px' } })
check('off grid warning', offGrid.findings.some((finding) => finding.ruleId === 'space.grid'))

// --- required slots / dark parity
const partial = validateDesign({ tokens: { 'color.bg': '#ffffff' } })
check('missing slots warning', partial.findings.some((finding) => finding.ruleId === 'token.required-slots'))
const darkPartial = validateDesign({ tokens: { ...baseTokens, dark: { 'color.bg': '#000000' } } })
check('dark parity warning', darkPartial.findings.some((finding) => finding.ruleId === 'token.dark-parity'))

// --- CSS checks
const hardcoded = validateDesign({ css: '.card { color: #123456; background: #ffffff; }' })
check('hardcoded warning', hardcoded.findings.some((finding) => finding.ruleId === 'color.hardcoded'))
const noFocus = validateDesign({ css: 'button { padding: 8px 12px; }', markup: '<button>保存</button>' })
check('focus error', noFocus.findings.some((finding) => finding.ruleId === 'state.focus-visible' && finding.severity === 'error'))
const noReduced = validateDesign({ css: 'button { transition: all 150ms; } button:focus-visible { outline: 2px solid currentColor; }' })
check('reduced motion warning', noReduced.findings.some((finding) => finding.ruleId === 'motion.reduced'))
const placeholderCss = validateDesign({
  css: ':root { --ds-color-bg: #ffffff; --ds-color-surface: #f7f8fa; --ds-color-fg: #16181d; --ds-color-brand: #4d6bfe; }',
})
check('css placeholder warning', placeholderCss.findings.some((finding) => finding.ruleId === 'css.placeholder-value'))

// --- markup a11y
const a11y = validateDesign({ markup: '<img src="a.png"><button><svg></svg></button><div onClick="go()">x</div>' })
check('alt warning', a11y.findings.some((finding) => finding.ruleId === 'a11y.alt-text'))
check('button name error', a11y.findings.some((finding) => finding.ruleId === 'a11y.button-label' && finding.severity === 'error'))
check('click target warning', a11y.findings.some((finding) => finding.ruleId === 'a11y.click-target'))

// --- empty input
const empty = validateDesign({})
check('empty input fails', empty.ok === false)
check('empty error text', typeof empty.error === 'string')

// --- CSS-only validation with focus is allowed
const cssOnly = validateDesign({ css: 'button:focus-visible { outline: 2px solid currentColor; }' })
check('css-only ok', cssOnly.ok === true)

console.log('design-hub validator: ' + String(checks) + ' checks passed')
