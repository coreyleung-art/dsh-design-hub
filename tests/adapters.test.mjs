/**
 * Token document adapter tests. Run: node tests/adapters.test.mjs
 */
import assert from 'node:assert/strict'
import { normalizeTokenDocument, renderAdapterSummary, TOKEN_FORMATS } from '../lib/adapters.js'
import { importTokens } from '../lib/tokens.js'
import { exportTokens } from '../lib/export.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

check('formats list', TOKEN_FORMATS.includes('tokens-studio') && TOKEN_FORMATS.includes('figma'))

const studio = {
  global: {
    color: {
      bg: { value: '#ffffff', type: 'color' },
      brand: { value: '{color.blue}', type: 'color' },
      blue: { value: '#0055ff', type: 'color' },
    },
    space: { md: { value: '12px', type: 'spacing' } },
  },
  dark: {
    color: { bg: { value: '#000000', type: 'color' } },
  },
  $themes: [{ name: 'Dark', selectedTokenSets: { dark: 'enabled' } }],
}
const studioResult = normalizeTokenDocument(studio)
check('studio format', studioResult.format === 'tokens-studio')
check('studio bg', studioResult.tokens['color.bg'] === '#ffffff')
check('studio alias', studioResult.tokens['color.brand'] === '#0055ff')
check('studio space', studioResult.tokens['space.md'] === '12px')
check('studio dark', studioResult.dark['color.bg'] === '#000000')
check('studio render', renderAdapterSummary(studioResult).includes('tokens-studio'))

const figma = {
  variableCollections: [{ id: 'c1', name: 'Theme', modes: [{ modeId: 'm1', name: 'Light' }, { modeId: 'm2', name: 'Dark' }] }],
  variables: [
    { name: 'color/bg', resolvedType: 'COLOR', valuesByMode: { m1: { r: 1, g: 1, b: 1, a: 1 }, m2: { r: 0, g: 0, b: 0, a: 1 } } },
    { name: 'space/md', resolvedType: 'FLOAT', valuesByMode: { m1: 12, m2: 12 } },
  ],
}
const figmaResult = normalizeTokenDocument(figma)
check('figma format', figmaResult.format === 'figma')
check('figma color', figmaResult.tokens['color.bg'] === '#ffffff')
check('figma dimension', figmaResult.tokens['space.md'] === '12px')
check('figma dark', figmaResult.dark['color.bg'] === '#000000')

const dtcg = { color: { bg: { $type: 'color', $value: '#ffffff' } } }
check('dtcg format', normalizeTokenDocument(dtcg).format === 'dtcg')
check('flat format', normalizeTokenDocument({ 'color.bg': '#fff' }).format === 'flat')

const importedStudio = importTokens({ systemId: 'antd', tokens: studio })
check('import studio ok', importedStudio.ok === true)
check('import studio format', importedStudio.format === 'tokens-studio')
check('import studio coverage', importedStudio.mapping.find((entry) => entry.slot === 'color.bg').value === '#ffffff')
check('import studio dark', importedStudio.darkCoverage.present === true)

const importedFigma = importTokens({ systemId: 'antd', tokens: figma })
check('import figma ok', importedFigma.ok === true)
check('import figma format', importedFigma.format === 'figma')
check('import figma space', importedFigma.mapping.find((entry) => entry.slot === 'space.md').value === '12px')

const exported = exportTokens({ tokens: figma, prefix: 'figma', targets: ['css'] })
check('export figma', exported.ok === true && exported.format === 'figma')
check('export figma css', exported.files[0].content.includes('--figma-color-bg: #ffffff'))
check('export figma dark', exported.files[0].content.includes('--figma-color-bg: #000000'))

const invalid = normalizeTokenDocument({ hello: 'world' }, 'figma')
check('invalid figma', invalid.ok === false)
const badInput = normalizeTokenDocument(42)
check('invalid input', badInput.ok === false)

console.log('design-hub adapters: ' + String(checks) + ' checks passed')
