/**
 * Smoke tests for the Design Hub catalog and bridge generator.
 * Run: node tests/smoke.mjs
 */
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  ENGINES,
  FORMAT_LABELS,
  listFacets,
  ROLE_LABELS,
  SLOTS,
  SYSTEMS,
  catalogStats,
} from '../lib/catalog.js'
import { buildBridge, FORMATS, NAMINGS, tokenKey } from '../lib/bridge.js'
import { __internals } from '../index.js'

let checks = 0

function check(name, predicate) {
  checks += 1
  if (!predicate) throw new Error('failed: ' + name)
}

const slotIds = SLOTS.map((slot) => slot.id)
const systemIds = new Set()
const engineIds = new Set()

for (const system of SYSTEMS) {
  check('unique system id ' + system.id, !systemIds.has(system.id))
  systemIds.add(system.id)
  check(system.id + ' name', typeof system.name === 'string' && system.name.length > 0)
  check(system.id + ' licenseType', system.licenseType === 'open' || system.licenseType === 'commercial')
  check(system.id + ' frontendFit', Number.isInteger(system.frontendFit) && system.frontendFit >= 1 && system.frontendFit <= 5)
  check(system.id + ' frameworks', Array.isArray(system.frameworks) && system.frameworks.length > 0)
  check(system.id + ' tokenFormats', Array.isArray(system.tokenFormats) && system.tokenFormats.length > 0)
  check(system.id + ' mappingConfidence', system.mappingConfidence === 'high' || system.mappingConfidence === 'partial')
  check(system.id + ' docs', /^https?:\/\//.test(system.docs))
  for (const tokenFormat of system.tokenFormats) {
    check(system.id + ' known format ' + tokenFormat, typeof FORMAT_LABELS[tokenFormat] === 'string')
  }
  for (const slotId of slotIds) {
    check(system.id + ' mapping entry ' + slotId, typeof system.mapping[slotId] === 'string')
  }
  const mappedSlots = slotIds.filter((slotId) => system.mapping[slotId].length > 0)
  check(system.id + ' has at least 10 mapped slots', mappedSlots.length >= 10)
  for (const slotId of Object.keys(system.mapping)) {
    check(system.id + ' maps only known slots: ' + slotId, slotIds.includes(slotId))
  }
  for (const engineId of system.engines) {
    check(system.id + ' references known engine ' + engineId, ENGINES.some((engine) => engine.id === engineId))
  }
}

for (const engine of ENGINES) {
  check('unique engine id ' + engine.id, !engineIds.has(engine.id))
  engineIds.add(engine.id)
  check(engine.id + ' role', typeof ROLE_LABELS[engine.role] === 'string')
  check(engine.id + ' inputs', Array.isArray(engine.inputs) && engine.inputs.length > 0)
  check(engine.id + ' outputs', Array.isArray(engine.outputs) && engine.outputs.length > 0)
  check(engine.id + ' docs', /^https?:\/\//.test(engine.docs))
}

check('catalog stats', catalogStats().systems === SYSTEMS.length && catalogStats().engines === ENGINES.length)
check('facets frameworks', listFacets().frameworks.length > 5)
check('formats list', FORMATS.length === 5)
check('namings list', NAMINGS.length === 2)

check('token key kebab', tokenKey('color.fg.muted', 'kebab') === 'color-fg-muted')
check('token key camel', tokenKey('color.fg.muted', 'camel') === 'colorFgMuted')

for (const system of SYSTEMS) {
  for (const format of FORMATS) {
    const result = buildBridge({ systemId: system.id, format: format.id, prefix: 'brand', naming: 'camel', dark: true })
    check(system.id + '/' + format.id + ' ok', result.ok === true)
    check(system.id + '/' + format.id + ' slots', result.slots.length === SLOTS.length)
    check(system.id + '/' + format.id + ' files', result.files.length > 0)
    for (const file of result.files) {
      check(system.id + '/' + format.id + ' file name', typeof file.name === 'string' && file.name.length > 0)
      check(system.id + '/' + format.id + ' file content', typeof file.content === 'string' && file.content.length > 20)
    }
    check(system.id + '/' + format.id + ' steps', result.steps.length >= 3)
    check(system.id + '/' + format.id + ' warnings array', Array.isArray(result.warnings))
    if (format.id === 'css') {
      check('css includes prefixed var', result.files[0].content.includes('--brand-colorBg'))
      check('css includes dark block', system.id === 'dsh-plugin' ? result.files[0].content.includes('body[data-ds-dark-theme]') : result.files[0].content.includes('[data-theme="dark"]'))
    }
    if (format.id === 'dtcg') {
      const parsed = JSON.parse(result.files[0].content)
      check('dtcg color leaf', parsed.color.bg.$value === (system.id === 'dsh-plugin' ? '#FFFFFF' : '#ffffff'))
      check('dtcg extension', parsed.$extensions['design-hub'].sourceSystem === system.id)
    }
    if (format.id === 'tailwind') {
      check('tailwind theme', result.files[0].content.includes('@theme'))
      check('tailwind dark media', result.files[0].content.includes('prefers-color-scheme: dark'))
      check('tailwind target var', result.slots[0].cssVar === '--color-brand-bg')
    }
    if (format.id === 'style-dictionary') {
      check('sd config', result.files[0].content.includes('new StyleDictionary'))
      check('sd tokens', result.files[1].name === 'tokens.json')
    }
    if (format.id === 'ts') {
      check('ts const', result.files[0].content.includes('as const'))
      check('ts css helper', result.files[0].content.includes('toCssVariables'))
    }
  }
}

const unknown = buildBridge({ systemId: 'nope' })
check('unknown system fails', unknown.ok === false && typeof unknown.error === 'string')

const unmappedWarning = buildBridge({ systemId: 'radix', format: 'css' })
check('unmapped slot warning', unmappedWarning.warnings.some((text) => text.includes('motion.fast')))

const payload = __internals.catalogPayload()
check('payload serializable', typeof JSON.stringify(payload) === 'string')
check('payload systems', payload.systems.length === SYSTEMS.length)
check('payload labels', payload.frameworks.react === 'React' && payload.roles.codegen === '代码生成')

const rendered = __internals.renderBridge(buildBridge({ systemId: 'antd', format: 'css' }))
check('renderBridge has mapping table', rendered.includes('| 槽位 | 语义 | 源令牌 | 目标变量 |'))
check('renderBridge has fenced css', rendered.includes('```css'))
check('renderBridge includes source token', rendered.includes('colorBgLayout'))

// --- P0: compact catalog + validation tool + delivery gate

const compact = __internals.compactRecord(SYSTEMS[0])
check('compact record id', compact.id === SYSTEMS[0].id)
check('compact record no mapping', compact.mapping === undefined)
check('compact record formats', Array.isArray(compact.tokenFormats))

const catalogDef = __internals.catalogDefinition()
check('catalog has id param', typeof catalogDef.parameters.properties.id === 'object')
check('catalog has view param', Array.isArray(catalogDef.parameters.properties.view.enum))

const catalogCompact = await catalogDef.execute({ view: 'compact', limit: 5 })
check('catalog compact ok', catalogCompact.ok === true && catalogCompact.systems.length <= 5)
check('catalog compact omits mapping', catalogCompact.systems[0].mapping === undefined)

const catalogDetail = await catalogDef.execute({ id: 'antd' })
check('catalog detail ok', catalogDetail.ok === true && catalogDetail.record.id === 'antd')
check('catalog detail has mapping', typeof catalogDetail.record.mapping === 'object')
const missingDetail = await catalogDef.execute({ id: 'not-a-system' })
check('catalog missing id', missingDetail.ok === false)

const bridgeDef = __internals.bridgeDefinition()
check('bridge has includeFiles', typeof bridgeDef.parameters.properties.includeFiles === 'object')
const bridgeNoFiles = await bridgeDef.execute({ systemId: 'antd', includeFiles: false })
check('bridge without files', bridgeNoFiles.ok === true && bridgeNoFiles.files.length === 0 && bridgeNoFiles.slots.length === 12)
const bridgeNoMapping = await bridgeDef.execute({ systemId: 'antd', includeMapping: false })
check('bridge without mapping', bridgeNoMapping.ok === true && bridgeNoMapping.slots.length === 0)

const validateDef = __internals.validateDefinition()
check('validate tool name', validateDef.name === 'design_validate')
check('validate has tokens/css/markup', ['tokens', 'css', 'markup'].every((key) => typeof validateDef.parameters.properties[key] === 'object'))

const goodTokens = Object.fromEntries(SLOTS.map((slot) => [slot.id, slot.light]))
goodTokens['color.brand'] = '#2450d8'
goodTokens['color.fg.muted'] = '#5b6472'
const goodMarkup = '<button type="button">保存</button><img src="cover.png" alt="封面">'
const validation = await validateDef.execute({
  tokens: goodTokens,
  css: '.btn { color: var(--ds-color-fg); } .btn:focus-visible { outline: 2px solid currentColor; }',
  markup: goodMarkup,
})
check('validate executes', validation.ok === true)
check('validate no errors', validation.summary.errors === 0)
check('validate verdict', validation.verdict === 'pass' || validation.verdict === 'warn')
check('validate manual', validation.manual.length === 6)

const validationText = __internals.renderValidation(validation)
check('validate markdown', validationText.includes('# Design review') && validationText.includes('Manual checklist'))

const ruleList = await validateDef.execute({ listRules: true })
check('rule list', Array.isArray(ruleList.rules) && ruleList.rules.length >= 10)

// --- P1: plan / recipe / token import

const planDef = __internals.planDefinition()
check('plan tool name', planDef.name === 'design_plan')
const planned = await planDef.execute({ brief: 'Vue 3 中后台的账号设置表单，含头像、密码、通知' })
check('plan executes', planned.ok === true && planned.recipe.id === 'settings-form')
check('plan system', planned.decision.system.id === 'element-plus')
check('plan json safe', typeof JSON.stringify(planned) === 'string')
check('plan render', __internals.renderPlan(planned).includes('# Design plan'))

const recipeDef = __internals.recipeDefinition()
const recipeList = await recipeDef.execute({})
check('recipe list count', recipeList.ok === true && recipeList.recipes.length === 8)
const recipeOne = await recipeDef.execute({ id: 'dashboard' })
check('recipe detail', recipeOne.ok === true && recipeOne.recipe.sections.length >= 3)
check('recipe render', __internals.renderRecipe(recipeOne).includes('## 分区'))
const recipeMissing = await recipeDef.execute({ id: 'nope' })
check('recipe missing', recipeMissing.ok === false)

const tokensDef = __internals.tokensDefinition()
const imported = await tokensDef.execute({ systemId: 'antd', tokens: goodTokens })
check('tokens import', imported.ok === true && imported.coverage.mapped === 12)
check('tokens render', __internals.renderTokens(imported).includes('| 槽位 | 当前值 |'))

const exportDef = __internals.exportDefinition()
const exported = await exportDef.execute({ tokens: goodTokens, prefix: 'smoke', targets: ['css', 'js'] })
check('export tool', exported.ok === true && exported.files.length === 2)
check('export css', exported.files[0].content.includes('--smoke-color-bg'))
check('export render', __internals.renderExport(exported).includes('# Token export'))

const contextDef = __internals.contextDefinition({ get: () => undefined })
check('context tool name', contextDef.name === 'design_context')
const contextRead = await contextDef.execute({ action: 'get', projectPath: process.cwd() })
check('context get', contextRead.ok === true && typeof contextRead.path === 'string')
check('context get json safe', !JSON.stringify(contextRead).includes('undefined'))

const studioTokens = {
  global: {
    color: {
      bg: { value: '#ffffff', type: 'color' },
      brand: { value: '{color.blue}', type: 'color' },
      blue: { value: '#0055ff', type: 'color' },
    },
  },
  dark: { color: { bg: { value: '#000000', type: 'color' } } },
}
const studioImport = await tokensDef.execute({ systemId: 'antd', tokens: studioTokens })
check('tokens studio', studioImport.ok === true && studioImport.format === 'tokens-studio')
check('tokens studio alias', studioImport.mapping.find((entry) => entry.slot === 'color.brand').value === '#0055ff')

const figmaTokens = {
  variableCollections: [{ id: 'c1', modes: [{ modeId: 'm1', name: 'Light' }, { modeId: 'm2', name: 'Dark' }] }],
  variables: [
    { name: 'color/bg', resolvedType: 'COLOR', valuesByMode: { m1: { r: 1, g: 1, b: 1, a: 1 }, m2: { r: 0, g: 0, b: 0, a: 1 } } },
  ],
}
const figmaExport = await exportDef.execute({ tokens: figmaTokens, prefix: 'figma', targets: ['css'] })
check('export figma format', figmaExport.ok === true && figmaExport.format === 'figma')
check('export figma css', figmaExport.files[0].content.includes('--figma-color-bg: #ffffff'))

const workbenchDir = mkdtempSync(join(tmpdir(), 'design-hub-smoke-'))
try {
  writeFileSync(join(workbenchDir, 'shot.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47]))
  const runDef = __internals.runDefinition({ get: () => undefined })
  const artifactDef = __internals.artifactDefinition({ get: () => undefined })
  const createdRun = await runDef.execute({ action: 'create', projectPath: workbenchDir, engine: 'comfyui', label: 'Smoke run' })
  check('run tool create', createdRun.ok === true && createdRun.run.id.startsWith('run-'))
  const createdArtifact = await artifactDef.execute({
    action: 'add',
    projectPath: workbenchDir,
    title: 'Smoke image',
    paths: ['shot.png'],
    runId: createdRun.run.id,
    lineage: { seed: 7, model: 'sdxl' },
  })
  check('artifact tool add', createdArtifact.ok === true && createdArtifact.artifact.kind === 'image')
  check('artifact present next', createdArtifact.next.tool === 'present')
  const listedArtifacts = await artifactDef.execute({ action: 'list', projectPath: workbenchDir })
  check('artifact tool list', listedArtifacts.ok === true && listedArtifacts.count === 1)
  const gotRun = await runDef.execute({ action: 'get', projectPath: workbenchDir, id: createdRun.run.id })
  check('run tool get outputs', gotRun.ok === true && gotRun.run.outputs.includes(createdArtifact.artifact.id))
  check('artifact render', __internals.renderArtifact(createdArtifact).includes('# Artifact'))
} finally {
  rmSync(workbenchDir, { recursive: true, force: true })
}

console.log('design-hub smoke: ' + String(checks) + ' checks passed (' + String(SYSTEMS.length) + ' systems × ' + String(FORMATS.length) + ' formats)')
