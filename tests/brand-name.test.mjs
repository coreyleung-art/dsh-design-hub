/**
 * Display-name regression: the Chinese plugin name is 设计中心 (not 设计中枢),
 * while English brand Design Hub and internal package/tool ids stay stable.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const root = process.cwd()
const read = (file) => readFileSync(join(root, file), 'utf8')
const client = read('client.js')
const zhBlock = client.match(/const ZH = \{([\s\S]*?)\n    \}/)
const enBlock = client.match(/const EN = \{([\s\S]*?)\n    \}/)
check('client Chinese block exists', zhBlock !== null)
check('client English block exists', enBlock !== null)
check('sidebar label is 设计中心', zhBlock[1].includes("'nav.title': '设计中心'"))
check('panel title is 设计中心', zhBlock[1].includes("'panel.title': '设计中心'"))
check('client English brand stays Design Hub', enBlock[1].includes("'nav.title': 'Design Hub'") && enBlock[1].includes("'panel.title': 'Design Hub'"))
check('client script parses', (() => { try { new Function(client); return true } catch (error) { console.error(error); return false } })())
const zh = JSON.parse(read('locale/zh.json'))
const en = JSON.parse(read('locale/en.json'))
check('zh locale title is 设计中心', zh.meta && zh.meta.title === '设计中心')
check('en locale title stays Design Hub', en.meta && en.meta.title === 'Design Hub')
const pkg = JSON.parse(read('package.json'))
check('package id stays dsh-design-hub', pkg.name === 'dsh-design-hub')
check('registry display name is 设计中心', /id: 'design-hub',[\s\S]*?\n\s*name: '设计中心'/.test(read('lib/plugin-registry.js')))
const forbidden = []
for (const file of ['client.js', 'index.js', 'lib/skill.js', 'README.md', 'ENTRY.md', 'skills/design-hub-cli.md', 'docs/acceptance-2026-12-15.md', 'docs/mobile-research/ios.md', 'docs/mobile-research/android.md', 'docs/mobile-research/harmony.md']) {
  if (read(file).includes('设计中枢')) forbidden.push(file)
}
check('no stale 设计中枢 display copy', forbidden.length === 0)
if (forbidden.length > 0) console.error('stale display name in:', forbidden)
console.log('design-hub brand name: ' + String(checks) + ' checks passed')
