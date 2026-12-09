/**
 * Token import/diff tests. Run: node tests/tokens.test.mjs
 */
import assert from 'node:assert/strict'
import { importTokens, renderTokens } from '../lib/tokens.js'
import { SLOTS } from '../lib/catalog.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const flat = Object.fromEntries(SLOTS.map((slot) => [slot.id, slot.light]))
flat['color.brand'] = '#2450d8'
flat['color.fg.muted'] = '#5b6472'

const full = importTokens({ systemId: 'antd', tokens: flat })
check('full ok', full.ok === true)
check('full coverage', full.coverage.mapped === 12 && full.coverage.missing === 0 && full.coverage.percent === 100)
check('full mapping', full.mapping.length === 12)
check('full source token', full.mapping.find((entry) => entry.slot === 'color.bg').sourceToken === 'colorBgLayout')
check('full format', full.format === 'flat')
check('full validation', typeof full.validation.verdict === 'string' && typeof full.validation.score === 'number')
check('full render', renderTokens(full).includes('| 槽位 | 当前值 |'))

const dtcg = {
  color: {
    bg: { $type: 'color', $value: '#ffffff' },
    fg: { $type: 'color', $value: '#16181d' },
    brand: { $type: 'color', $value: '#2450d8' },
  },
  space: { md: { $type: 'dimension', $value: '12px' } },
}
const dtcgResult = importTokens({ systemId: 'tailwind', tokens: dtcg })
check('dtcg format', dtcgResult.format === 'dtcg')
check('dtcg missing', dtcgResult.coverage.missing > 0)
check('dtcg missing slots listed', dtcgResult.mapping.filter((entry) => entry.status === 'missing').length === dtcgResult.coverage.missing)

const extra = { ...flat, 'button.primary.bg': '#ffffff', 'shadow.card': '0 1px 2px #000' }
const extraResult = importTokens({ systemId: 'antd', tokens: extra })
check('extra tokens', extraResult.extras.count === 2)
check('extra sample', extraResult.extras.sample.includes('button.primary.bg'))

const dark = importTokens({ systemId: 'antd', tokens: { ...flat, dark: { 'color.bg': '#000000' } } })
check('dark present', dark.darkCoverage.present === true)
check('dark missing', dark.darkCoverage.missing.length === 5)
check('dark recommendation', dark.recommendations.some((text) => text.includes('暗色')))

const invalid = importTokens({ systemId: 'nope', tokens: flat })
check('invalid system', invalid.ok === false)
const empty = importTokens({ systemId: 'antd', tokens: {} })
check('empty tokens', empty.ok === false)
const noTokens = importTokens({ systemId: 'antd' })
check('missing tokens', noTokens.ok === false)

console.log('design-hub tokens: ' + String(checks) + ' checks passed')
