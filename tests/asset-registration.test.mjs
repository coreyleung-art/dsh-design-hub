import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import {
  registerAsset, renderAssetRegistration, ASSET_REGISTRATION_CONTRACT, ASSET_REGISTRATION_SCHEMA_VERSION,
  ASSET_REGISTRATION_FIELDS, ASSET_REGISTRATION_DEFAULT_RIGHTS, ASSET_REGISTRATION_LEDGER_RELATIVE,
} from '../lib/asset-registration.js'
import {
  closeLibraries, createCollection, getAsset, libraryStats, listCollections, queryAssets,
} from '../lib/asset-library.js'
import { DESIGN_SKILLS, DESIGN_PROMPT_SECTION, ASSET_REGISTRATION_SKILL_NAME } from '../lib/skill.js'
import { buildDesignEntryManifest, buildDesignEntry, renderEntry } from '../lib/entry.js'
import { describeDesignHubTools, __internals } from '../index.js'
import { PLUGIN_REGISTRY } from '../lib/plugin-registry.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
let checks = 0
function check(name, value) { checks += 1; if (!value) throw new Error('failed: ' + name) }

const project = fs.mkdtempSync(path.join(os.tmpdir(), 'design-hub-register-project-'))
const library = fs.mkdtempSync(path.join(os.tmpdir(), 'design-hub-register-library-'))
let secondProject = ''
let secondLibrary = ''
try {
  fs.mkdirSync(path.join(project, 'dist'), { recursive: true })
  fs.mkdirSync(path.join(project, 'docs'), { recursive: true })
  fs.writeFileSync(path.join(project, 'dist', 'hero.html'), '<!doctype html><html><body><h1>Hero</h1></body></html>')
  fs.writeFileSync(path.join(project, 'docs', 'spec.md'), '# Spec\n\nStandard registration test.')
  fs.writeFileSync(path.join(project, 'dist', 'token.json'), '{"color":{"brand":"#2456d8"}}')
  fs.writeFileSync(path.join(project, 'dist', 'main.ts'), 'export const ready = true\n')
  fs.mkdirSync(path.join(project, 'dist', 'folder.png'), { recursive: true })

  // 1. contract files & JSON validity
  const requestSchema = JSON.parse(fs.readFileSync(path.join(ROOT, 'integration/asset-registration/contract/asset-registration.v1.schema.json'), 'utf8'))
  const receiptSchema = JSON.parse(fs.readFileSync(path.join(ROOT, 'integration/asset-registration/contract/asset-registration-receipt.v1.schema.json'), 'utf8'))
  const descriptor = JSON.parse(fs.readFileSync(path.join(ROOT, 'integration/asset-registration/mcp/tool-descriptor.json'), 'utf8'))
  const exampleRequest = JSON.parse(fs.readFileSync(path.join(ROOT, 'integration/asset-registration/examples/request.json'), 'utf8'))
  const exampleMinimal = JSON.parse(fs.readFileSync(path.join(ROOT, 'integration/asset-registration/examples/request.minimal.json'), 'utf8'))
  const exampleReceipt = JSON.parse(fs.readFileSync(path.join(ROOT, 'integration/asset-registration/examples/receipt.json'), 'utf8'))
  check('request schema v1', requestSchema.$schema.includes('2020-12') && requestSchema.additionalProperties === false && requestSchema.required.includes('title') && requestSchema.anyOf.length === 3 && requestSchema.$defs.rights.properties.status.enum.includes('needs-review'))
  check('request schema properties align implementation', ['title','path','paths','files','kind','status','source','tags','notes','license','rights','role','localName','collection','runId','lineage','design','print','model3d','video','idempotencyKey','dryRun','schemaVersion'].every((key) => requestSchema.properties[key] !== undefined) && ASSET_REGISTRATION_FIELDS.every((key) => requestSchema.properties[key] !== undefined))
  check('receipt schema v1', receiptSchema.properties.receipt !== undefined && receiptSchema.properties.contract.const === ASSET_REGISTRATION_CONTRACT && receiptSchema.properties.receipt.required.includes('assetId') && receiptSchema.properties.status.enum.join(',') === 'planned,registered,replayed')
  check('examples valid shape', exampleRequest.title && exampleRequest.path && exampleRequest.dryRun === true && exampleMinimal.title && exampleMinimal.path && exampleReceipt.ok === true && exampleReceipt.status === 'registered' && exampleReceipt.receipt.sha256.length === 64 && exampleReceipt.contract === ASSET_REGISTRATION_CONTRACT)
  check('MCP descriptor maps standard operation', descriptor.contract === ASSET_REGISTRATION_CONTRACT && descriptor.logicalOperation === 'asset.register' && descriptor.transport.server === 'design-hub-mcp' && descriptor.binding.tool === 'design_asset' && descriptor.binding.action === 'register' && descriptor.errorCodes.includes('AR-4001') && descriptor.errorCodes.includes('AR-4091'))
  check('constants', ASSET_REGISTRATION_SCHEMA_VERSION === '1.0' && ASSET_REGISTRATION_DEFAULT_RIGHTS.status === 'needs-review' && ASSET_REGISTRATION_DEFAULT_RIGHTS.license === 'unknown' && ASSET_REGISTRATION_DEFAULT_RIGHTS.allowedUses.join(',') === 'internal')

  // 2. dry-run validation & no writes
  const dry = registerAsset({ projectPath: project, root: library, dryRun: true, registration: { title: 'Hero 原型', path: 'dist/hero.html', kind: 'prototype', tags: ['hero'] } })
  check('dryRun planned & no writes', dry.ok === true && dry.action === 'register' && dry.contract === ASSET_REGISTRATION_CONTRACT && dry.schemaVersion === '1.0' && dry.dryRun === true && dry.status === 'planned' && dry.idempotentReplay === false && dry.idempotencyKey.startsWith('reg_auto_') && dry.plan.title === 'Hero 原型' && dry.plan.kind === 'prototype' && dry.plan.files.length === 1 && dry.plan.files[0].sha256.length === 64 && dry.plan.rights.status === 'needs-review' && dry.plan.rights.license === 'unknown' && dry.plan.rights.allowedUses.join(',') === 'internal' && !fs.existsSync(path.join(project, '.design-hub')) && libraryStats({ root: library }).assets === 0)
  check('dryRun renderer', renderAssetRegistration(dry).startsWith('# 资产登记预检') && renderAssetRegistration(dry).includes('planned') && renderAssetRegistration(dry).includes('dryRun'))
  const parsedJsonString = registerAsset({ projectPath: project, root: library, dryRun: true, registration: JSON.stringify({ title: 'JSON 字符串请求', path: 'dist/hero.html' }) })
  check('registration accepts JSON string', parsedJsonString.ok === true && parsedJsonString.status === 'planned' && parsedJsonString.plan.title === 'JSON 字符串请求')
  const flatArgs = registerAsset({ projectPath: project, root: library, dryRun: true, title: '扁平顶层字段', path: 'dist/hero.html', kind: 'html', tags: ['flat'], license: 'CC0-1.0', rights: { status: 'clear', allowedUses: ['internal', 'marketing'] } })
  check('flat args + rights merge', flatArgs.ok === true && flatArgs.plan.title === '扁平顶层字段' && flatArgs.plan.kind === 'html' && flatArgs.plan.rights.status === 'clear' && flatArgs.plan.rights.license === 'CC0-1.0' && flatArgs.plan.rights.allowedUses.includes('marketing'))

  // 3. validation errors
  const errCases = [
    ['missing title', { path: 'dist/hero.html' }, 'AR-4002'],
    ['missing files', { title: 'No file' }, 'AR-4002'],
    ['file missing', { title: 'Missing file', path: 'dist/nope.html' }, 'AR-4003'],
    ['file is directory', { title: 'Directory', path: 'dist/folder.png' }, 'AR-4003'],
    ['bad kind', { title: 'Bad kind', path: 'dist/hero.html', kind: 'bogus' }, 'AR-4001'],
    ['bad status', { title: 'Bad status', path: 'dist/hero.html', status: 'shipped' }, 'AR-4001'],
    ['bad rights status', { title: 'Bad rights', path: 'dist/hero.html', rights: { status: 'approved' } }, 'AR-4001'],
    ['clear without license', { title: 'Clear no license', path: 'dist/hero.html', rights: { status: 'clear' } }, 'AR-4001'],
    ['bad allowed uses', { title: 'Bad uses', path: 'dist/hero.html', rights: { allowedUses: ['make-money'] } }, 'AR-4001'],
    ['empty allowed uses', { title: 'Empty uses', path: 'dist/hero.html', rights: { allowedUses: [] } }, 'AR-4001'],
    ['bad schemaVersion', { title: 'Bad version', path: 'dist/hero.html', schemaVersion: '2.0' }, 'AR-4001'],
    ['unknown field', { title: 'Unknown field', path: 'dist/hero.html', bogus: 'x' }, 'AR-4001'],
    ['bad tags', { title: 'Bad tags', path: 'dist/hero.html', tags: 'not-array' }, 'AR-4001'],
    ['bad lineage', { title: 'Bad lineage', path: 'dist/hero.html', lineage: 'not-object' }, 'AR-4001'],
    ['bad dryRun', { title: 'Bad dryRun', path: 'dist/hero.html', dryRun: 'yes' }, 'AR-4001'],
    ['bad idempotencyKey', { title: 'Bad key', path: 'dist/hero.html', idempotencyKey: '' }, 'AR-4001']
  ]
  for (const [name, registration, code] of errCases) {
    const r = registerAsset({ projectPath: project, root: library, ...(name === 'bad dryRun' ? {} : { dryRun: true }), registration })
    check('validation error ' + name, r.ok === false && r.action === 'register' && r.errorCode === code && Array.isArray(r.errors) && r.errors.some((item) => item.code === code) && typeof r.hint === 'string' && !fs.existsSync(path.join(project, '.design-hub')))
  }
  check('unknown nested registration rejected by schema', requestSchema.additionalProperties === false && registerAsset({ projectPath: project, root: library, registration: { title: 'X', path: 'dist/hero.html', unknown: true } }).errorCode === 'AR-4001')
  check('unknown template file JSON parse error', registerAsset({ projectPath: project, root: library, dryRun: true, registration: '{bad' }).ok === false && registerAsset({ projectPath: project, root: library, dryRun: true, registration: [] }).ok === false)

  // 4. real registration: defaults + kind mapping + artifact/asset/manifest/ledger/refs
  const reqHero = { title: 'Hero 原型', path: 'dist/hero.html', kind: 'prototype', tags: ['hero', 'hero'], license: 'MIT', rights: { status: 'clear', allowedUses: ['internal', 'marketing'] }, role: 'prototype', source: 'agent', notes: '标准登记测试', lineage: { prompt: 'hero landing', seed: 42, model: 'synthetic-model', engine: 'test' }, design: { systemId: 'test-system' } }
  const reg = registerAsset({ projectPath: project, root: library, registration: reqHero })
  check('register success envelope', reg.ok === true && reg.action === 'register' && reg.contract === ASSET_REGISTRATION_CONTRACT && reg.dryRun === false && reg.status === 'registered' && reg.idempotentReplay === false && reg.idempotencyKey && reg.receipt && reg.receipt.registrationId && reg.receipt.artifactIds === undefined && reg.receipt.artifactId && reg.receipt.assetId && reg.receipt.revisionId && reg.receipt.sha256.length === 64 && reg.receipt.bytes === fs.statSync(path.join(project, 'dist', 'hero.html')).size && reg.receipt.files.length === 1 && reg.receipt.files[0].path === 'dist/hero.html' && reg.receipt.files[0].mime === 'text/html' && reg.receipt.kind === 'prototype' && reg.receipt.status === 'draft' && reg.receipt.role === 'prototype' && reg.receipt.localName === 'Hero 原型' && reg.receipt.links.project === project)
  check('register default tags dedupe & rights', reg.receipt.tags.join(',') === 'hero' && reg.receipt.rights.status === 'clear' && reg.receipt.rights.license === 'MIT' && reg.receipt.rights.allowedUses.join(',') === 'internal,marketing' && reg.receipt.rights.restrictions === '' && reg.warnings.length === 0)
  check('registration renderer success + boundaries', renderAssetRegistration(reg).startsWith('# 资产登记 成功') && renderAssetRegistration(reg).includes('asset-registration/v1') && renderAssetRegistration(reg).includes('artifact') && renderAssetRegistration(reg).includes('asset') && renderAssetRegistration(reg).includes('版权/合规结论') && renderAssetRegistration(reg).includes('needs-review'))
  const workbenchAfter = JSON.parse(fs.readFileSync(path.join(project, '.design-hub', 'workbench', 'manifest.json'), 'utf8'))
  check('workbench artifact created', workbenchAfter.artifacts.length === 1 && workbenchAfter.artifacts[0].id === reg.receipt.artifactId && workbenchAfter.artifacts[0].title === 'Hero 原型' && workbenchAfter.artifacts[0].kind === 'html' && workbenchAfter.artifacts[0].assetKind === 'prototype' && workbenchAfter.artifacts[0].files.length === 1 && workbenchAfter.artifacts[0].files[0].exists === true && workbenchAfter.artifacts[0].lineage.model === 'synthetic-model' && workbenchAfter.artifacts[0].lineage.seed === '42' && workbenchAfter.artifacts[0].tags.join(',') === 'hero' && workbenchAfter.artifacts[0].source === 'agent' && workbenchAfter.artifacts[0].notes === '标准登记测试')
  const assetDetail = getAsset({ root: library, id: reg.receipt.assetId })
  check('asset persisted in global library with canonical kind & rights', assetDetail.ok === true && assetDetail.asset.id === reg.receipt.assetId && assetDetail.asset.title === 'Hero 原型' && assetDetail.asset.kind === 'prototype' && assetDetail.asset.status === 'draft' && assetDetail.asset.rightsStatus === 'clear' && assetDetail.asset.rights.license === 'MIT' && assetDetail.asset.revisions.length === 1 && assetDetail.asset.revisions[0].id === reg.receipt.revisionId && assetDetail.asset.revisions[0].files[0].blobHash === reg.receipt.sha256)
  const statsAfter = libraryStats({ root: library })
  check('library single asset/revision/link/file', statsAfter.assets === 1 && statsAfter.revisions === 1 && statsAfter.files === 1 && statsAfter.linked === 1)
  const refs = JSON.parse(fs.readFileSync(path.join(project, '.design-hub', 'asset-refs.json'), 'utf8'))
  check('project refs exactly custom role (no stale migration role)', refs.refs.length === 1 && refs.refs[0].assetId === reg.receipt.assetId && refs.refs[0].role === 'prototype' && refs.refs[0].localName === 'Hero 原型')
  const ledger = JSON.parse(fs.readFileSync(path.join(project, ASSET_REGISTRATION_LEDGER_RELATIVE), 'utf8'))
  check('registration ledger written', ledger.version === 1 && ledger.registrations[reg.idempotencyKey] && ledger.registrations[reg.idempotencyKey].assetId === reg.receipt.assetId && ledger.registrations[reg.idempotencyKey].sha256 === reg.receipt.sha256)
  check('next steps present', Array.isArray(reg.next) && reg.next.some((step) => step.tool === 'present') && reg.next.some((step) => step.tool === 'design_asset' && step.args.action === 'get') && reg.next.find((step) => step.tool === 'present').args.files[0].path === path.join(project, 'dist', 'hero.html'))
  const projectQuery = queryAssets({ root: library, project: project })
  check('asset query by project', projectQuery.ok === true && projectQuery.total === 1 && projectQuery.assets[0].id === reg.receipt.assetId)

  // 5. idempotent replay
  const replay = registerAsset({ projectPath: project, root: library, registration: reqHero })
  check('idempotent replay same ids', replay.ok === true && replay.status === 'replayed' && replay.idempotentReplay === true && replay.idempotencyKey === reg.idempotencyKey && replay.receipt.artifactId === reg.receipt.artifactId && replay.receipt.assetId === reg.receipt.assetId && replay.receipt.revisionId === reg.receipt.revisionId && replay.warnings.length === 0)
  const statsReplay = libraryStats({ root: library })
  check('replay creates no duplicates', statsReplay.assets === 1 && statsReplay.revisions === 1 && statsReplay.files === 1 && statsReplay.linked === 1 && JSON.parse(fs.readFileSync(path.join(project, '.design-hub', 'workbench', 'manifest.json'), 'utf8')).artifacts.length === 1 && JSON.parse(fs.readFileSync(path.join(project, '.design-hub', 'asset-refs.json'), 'utf8')).refs.length === 1)
  const replayDry = registerAsset({ projectPath: project, root: library, dryRun: true, registration: reqHero })
  check('replay dryRun reports existing key without writes', replayDry.ok === true && replayDry.dryRun === true && replayDry.idempotentReplay === true && replayDry.idempotencyKey === reg.idempotencyKey)
  const replayRights = registerAsset({ projectPath: project, root: library, registration: { ...reqHero, license: 'Apache-2.0', rights: { status: 'clear', allowedUses: ['internal', 'resale'], attribution: 'Example Team' } } })
  const afterRights = getAsset({ root: library, id: reg.receipt.assetId })
  check('replay can refresh rights without duplicating', replayRights.ok === true && replayRights.status === 'replayed' && replayRights.receipt.assetId === reg.receipt.assetId && afterRights.asset.rights.license === 'Apache-2.0' && afterRights.asset.rights.allowedUses.join(',') === 'internal,resale' && afterRights.asset.rights.attribution === 'Example Team' && libraryStats({ root: library }).assets === 1)

  // 6. new content => new auto key/asset; same file with explicit key also new; not an update
  fs.writeFileSync(path.join(project, 'dist', 'hero.html'), '<!doctype html><html><body><h1>Hero v2</h1></body></html>')
  const regV2 = registerAsset({ projectPath: project, root: library, registration: reqHero })
  check('changed content yields new key and new registration', regV2.ok === true && regV2.status === 'registered' && regV2.idempotentReplay === false && regV2.idempotencyKey !== reg.idempotencyKey && regV2.receipt.assetId !== reg.receipt.assetId && regV2.receipt.artifactId !== reg.receipt.artifactId && libraryStats({ root: library }).assets === 2 && libraryStats({ root: library }).revisions === 2)
  const regExplicitKey = registerAsset({ projectPath: project, root: library, registration: { ...reqHero, title: 'Hero 原型（第二份）', idempotencyKey: 'custom-hero-key-001', role: 'hero' } })
  check('explicit idempotencyKey accepted', regExplicitKey.ok === true && regExplicitKey.idempotencyKey === 'custom-hero-key-001' && regExplicitKey.receipt.registrationId.startsWith('reg_') && regExplicitKey.receipt.registrationId.length > 10 && regExplicitKey.receipt.role === 'hero')

  // 7. kind inference & file metadata / multi-files
  const regImage = registerAsset({ projectPath: project, root: library, registration: { title: '活动图', files: [{ path: 'dist/token.json' }], tags: 'nope' } })
  check('invalid tags rejected on files request', regImage.ok === false && regImage.errorCode === 'AR-4001')
  fs.writeFileSync(path.join(project, 'dist', 'activity.png'), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4]))
  const regImg = registerAsset({ projectPath: project, root: library, registration: { title: '活动图', files: [{ path: 'dist/activity.png', width: 800, height: 600 }], role: 'hero-image' } })
  check('kind inferred image + width/height passthrough', regImg.ok === true && regImg.receipt.kind === 'image' && regImg.receipt.files[0].width === 800 && regImg.receipt.files[0].height === 600 && regImg.receipt.files[0].mime === 'image/png' && getAsset({ root: library, id: regImg.receipt.assetId }).asset.kind === 'image')
  const regMd = registerAsset({ projectPath: project, root: library, registration: { title: '规格文档', path: 'docs/spec.md', tags: ['spec'] } })
  check('markdown inferred doc + artifact kind doc', regMd.ok === true && regMd.receipt.kind === 'doc' && regMd.receipt.files[0].mime === 'text/markdown' && JSON.parse(fs.readFileSync(path.join(project, '.design-hub', 'workbench', 'manifest.json'), 'utf8')).artifacts.find((item) => item.id === regMd.receipt.artifactId).kind === 'doc')
  const regTokens = registerAsset({ projectPath: project, root: library, registration: { title: '设计令牌', path: 'dist/token.json', kind: 'tokens', tags: ['tokens'] } })
  check('tokens kind', regTokens.ok === true && regTokens.receipt.kind === 'tokens' && regTokens.receipt.files[0].mime === 'application/json' && getAsset({ root: library, id: regTokens.receipt.assetId }).asset.kind === 'tokens')
  const regSource = registerAsset({ projectPath: project, root: library, registration: { title: '源文件', path: 'dist/main.ts', kind: 'source' } })
  check('source kind & artifact code', regSource.ok === true && regSource.receipt.kind === 'source' && getAsset({ root: library, id: regSource.receipt.assetId }).asset.kind === 'source' && JSON.parse(fs.readFileSync(path.join(project, '.design-hub', 'workbench', 'manifest.json'), 'utf8')).artifacts.find((item) => item.id === regSource.receipt.artifactId).kind === 'code')
  const regMulti = registerAsset({ projectPath: project, root: library, registration: { title: '多文件交付', paths: ['dist/hero.html', 'docs/spec.md', 'dist/hero.html'], tags: ['bundle'] } })
  check('multi-file register & dedupe', regMulti.ok === true && regMulti.receipt.files.length === 2 && regMulti.receipt.bytes === fs.statSync(path.join(project, 'dist', 'hero.html')).size + fs.statSync(path.join(project, 'docs', 'spec.md')).size && regMulti.receipt.sha256 === regMulti.receipt.files[0].sha256 && getAsset({ root: library, id: regMulti.receipt.assetId }).asset.revisions[0].files.length === 2)

  // 8. collection behaviour
  const col = createCollection({ root: library, name: '评审集' })
  check('collection fixture created', col.ok === true)
  const regWithCol = registerAsset({ projectPath: project, root: library, registration: { title: '集合资产', path: 'dist/main.ts', kind: 'source', collection: '评审集', role: 'reference' } })
  const cols = listCollections({ root: library })
  check('existing collection joined', regWithCol.ok === true && regWithCol.receipt.collection === '评审集' && cols.collections.find((entry) => entry.name === '评审集').assets === 1 && getAsset({ root: library, id: regWithCol.receipt.assetId }).asset.projects.some((entry) => entry.role === 'reference'))
  const regMissingCol = registerAsset({ projectPath: project, root: library, registration: { title: '无集合资产', path: 'docs/spec.md', role: 'spec-missing-col', collection: '不存在的集合' } })
  check('missing collection gives warning but registers', regMissingCol.ok === true && regMissingCol.status === 'registered' && regMissingCol.warnings.some((item) => item.includes('集合不存在')) && regMissingCol.receipt.collection === undefined)
  // status/rights default & explicit needs-review
  const regApproved = registerAsset({ projectPath: project, root: library, registration: { title: '已批准示例', path: 'dist/main.ts', kind: 'source', status: 'approved', license: 'internal-only', rights: { status: 'clear', allowedUses: ['internal'], restrictions: '仅内网' }, tags: ['approved'] } })
  check('approved status & explicit rights restriction', regApproved.ok === true && regApproved.receipt.status === 'approved' && regApproved.receipt.rights.status === 'clear' && regApproved.receipt.rights.restrictions === '仅内网' && regApproved.receipt.rights.license === 'internal-only')
  const regDefault = registerAsset({ projectPath: project, root: library, registration: { title: '默认权利示例', path: 'dist/main.ts', kind: 'source', role: 'default-rights' } })
  check('default safe rights', regDefault.ok === true && regDefault.receipt.rights.status === 'needs-review' && regDefault.receipt.rights.license === 'unknown' && regDefault.receipt.rights.allowedUses.join(',') === 'internal' && regDefault.warnings.length === 0)

  // 9. tool schema & execution through Host wrapper
  const described = describeDesignHubTools({ get: () => undefined })
  const assetTool = described.find((tool) => tool.name === 'design_asset')
  check('design_asset schema exposes register action + registration', assetTool.inputSchema.properties.action.enum.includes('register') && assetTool.inputSchema.properties.registration && assetTool.inputSchema.properties.title && assetTool.inputSchema.properties.idempotencyKey && assetTool.inputSchema.additionalProperties === false)
  const toolDef = __internals.assetDefinition()
  check('tool definition name/enum', toolDef.name === 'design_asset' && toolDef.parameters.properties.action.enum.includes('register') && toolDef.parameters.properties.registration.type === 'object')
  const toolDry = await toolDef.execute({ action: 'register', projectPath: project, libraryRoot: library, dryRun: true, registration: { title: '通过工具预检', path: 'dist/hero.html', kind: 'html' } })
  check('tool execute dryRun register', toolDry.ok === true && toolDry.action === 'register' && toolDry.status === 'planned' && toolDry.dryRun === true)
  const toolReal = await toolDef.execute({ action: 'register', projectPath: project, libraryRoot: library, title: '通过工具登记', path: 'dist/hero.html', kind: 'html', tags: ['tool'], role: 'tool-asset' })
  check('tool execute real register (flat args)', toolReal.ok === true && toolReal.status === 'registered' && toolReal.receipt.assetId && toolReal.receipt.kind === 'html' && toolReal.contract === ASSET_REGISTRATION_CONTRACT)
  const toolRender = toolDef.output.render({}, toolReal).map((block) => block.text).join('\n')
  check('tool renderer routes to registration renderer', toolRender.startsWith('# 资产登记 成功') && toolRender.includes(toolReal.receipt.assetId))
  const toolBad = await toolDef.execute({ action: 'register', projectPath: project, libraryRoot: library, registration: { title: '', path: 'nope' } })
  check('tool error renderer', toolBad.ok === false && toolBad.errorCode === 'AR-4002' && toolDef.output.render({}, toolBad).map((block) => block.text).join('\n').startsWith('# 资产登记失败'))
  const legacyImport = await toolDef.execute({ action: 'import', projectPath: project, libraryRoot: library })
  check('legacy import still defaults dryRun & unaffected', legacyImport.ok === true && legacyImport.dryRun === true && legacyImport.counts && legacyImport.counts.imported === 0)

  // 10. AR-4091 ledger/asset mismatch
  secondProject = fs.mkdtempSync(path.join(os.tmpdir(), 'design-hub-register-project2-'))
  secondLibrary = fs.mkdtempSync(path.join(os.tmpdir(), 'design-hub-register-library2-'))
  fs.writeFileSync(path.join(secondProject, 'shot.png'), Buffer.from([137, 80, 78, 71, 1, 2, 3]))
  const firstSecond = registerAsset({ projectPath: secondProject, root: secondLibrary, registration: { title: '台账检查', path: 'shot.png', kind: 'image' } })
  check('second project registration ok', firstSecond.ok === true)
  const ledger2Path = path.join(secondProject, ASSET_REGISTRATION_LEDGER_RELATIVE)
  const ledger2 = JSON.parse(fs.readFileSync(ledger2Path, 'utf8'))
  ledger2.registrations[firstSecond.idempotencyKey].assetId = 'ast_missing_asset'
  fs.writeFileSync(ledger2Path, JSON.stringify(ledger2))
  const missing = registerAsset({ projectPath: secondProject, root: secondLibrary, registration: { title: '台账检查', path: 'shot.png', kind: 'image' } })
  check('AR-4091 when ledger asset missing', missing.ok === false && missing.errorCode === 'AR-4091' && missing.hint.includes('idempotencyKey'))
  const newKey = registerAsset({ projectPath: secondProject, root: secondLibrary, registration: { title: '台账检查', path: 'shot.png', kind: 'image', idempotencyKey: 'fresh-key-after-mismatch' } })
  check('new key recovers after missing asset', newKey.ok === true && newKey.idempotencyKey === 'fresh-key-after-mismatch')

  // 11. MCP manifest / CLI / skill / entry / registry
  const mcpManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'lib/mcp-tool-manifest.json'), 'utf8'))
  const mcpAsset = mcpManifest.tools.find((tool) => tool.name === 'design_asset')
  check('MCP static manifest exposes register', mcpManifest.toolCount === 24 && mcpAsset.inputSchema.properties.action.enum.includes('register') && mcpAsset.inputSchema.properties.registration && mcpAsset.description.includes('register'))
  const cliText = fs.readFileSync(path.join(ROOT, 'bin/design-hub.mjs'), 'utf8')
  check('CLI special command wired', cliText.includes("command === 'register-asset'") && cliText.includes("command === 'asset-register'") && cliText.includes("args.action = 'register'") && cliText.includes('design-hub register-asset'))
  check('CLI merges --file with explicit args, expands long flags & unwraps standard receipt', cliText.includes('function expandLongFlags') && cliText.includes('merged = { ...parsed }') && cliText.includes('const result = merged') && cliText.includes('const wrapped =') && cliText.includes('const payload = wrapped ? response.body.result : response.body') && cliText.includes("if (payload === null || payload === undefined || payload.ok !== true) process.exitCode = 1"))
  const help = spawnSync(process.execPath, [path.join(ROOT, 'bin/design-hub.mjs'), '--help'], { encoding: 'utf8', timeout: 30000 })
  check('CLI help lists register-asset', (String(help.stdout || '') + String(help.stderr || '')).includes('register-asset'))
  const bomFile = path.join(project, 'bom-request.json')
  fs.writeFileSync(bomFile, '\uFEFF' + JSON.stringify({ title: 'BOM 请求', path: 'dist/hero.html' }), 'utf8')
  const bomRun = spawnSync(process.execPath, [path.join(ROOT, 'bin/design-hub.mjs'), 'register-asset', '--file', bomFile, '--url', 'http://127.0.0.1:1', '--json'], { encoding: 'utf8', timeout: 30000 })
  const bomError = String(bomRun.stderr || '') + String(bomRun.stdout || '')
  check('CLI --file tolerates UTF-8 BOM (Windows PowerShell JSON)', !/Unexpected token|not valid JSON/i.test(bomError) && bomError.length > 0)
  const registrationSkill = DESIGN_SKILLS.find((skill) => skill.name === ASSET_REGISTRATION_SKILL_NAME)
  check('skill registered as 14th', DESIGN_SKILLS.length === 14 && registrationSkill !== undefined && registrationSkill.content.includes('design-hub.asset-registration/v1') && registrationSkill.content.includes('design-hub register-asset') && registrationSkill.content.includes('design-hub-mcp') && registrationSkill.content.includes('needs-review') && registrationSkill.content.includes('AR-4091') && registrationSkill.content.includes('不复制'))
  check('prompt mentions asset registration', DESIGN_PROMPT_SECTION.text.includes('design-asset-registration') && DESIGN_PROMPT_SECTION.text.includes('asset-registration/v1') && DESIGN_PROMPT_SECTION.text.includes('register-asset') && DESIGN_PROMPT_SECTION.text.includes('14 个技能'))
  const manifest = buildDesignEntryManifest()
  check('entry manifest 14 skills + asset registration route', manifest.counts.skills === 14 && manifest.skills.length === 14 && manifest.skills.some((skill) => skill.id === 'design-asset-registration') && manifest.routes.some((route) => route.id === 'asset-registration' && route.steps.some((step) => step.includes('register'))) && manifest.workflows.some((workflow) => workflow.id === 'asset-registration'))
  check('entry tool guide & commands updated', manifest.tools.find((tool) => tool.name === 'design_asset').actions.includes('register') && manifest.commands.some((command) => command.includes('design-hub register-asset')) && manifest.commands.some((command) => command.includes('仅技能名单（14 个）')))
  const overview = renderEntry(buildDesignEntry({}))
  check('entry overview mentions 14 skills & asset registration', overview.includes('14 个技能') && overview.includes('design-asset-registration') && overview.includes('design-hub register-asset'))
  const goal = buildDesignEntry({ goal: '登记资产，输出标准 MCP 服务、CLI 和 skill' })
  check('entry goal routes to asset registration', goal.goalMatches.length > 0 && goal.goalMatches[0].id === 'asset-registration' && goal.goalMatches[0].tools.includes('design_asset'))
  const record = PLUGIN_REGISTRY.find((entry) => entry.id === 'design-hub')
  check('registry includes skill & capability', record.skills.includes('design-asset-registration') && record.capabilities.includes('asset-registration-standard') && record.tools.includes('design_asset'))
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))
  check('package ships registration module + kit', pkg.files.includes('lib/asset-registration.js') && pkg.files.includes('integration/asset-registration') && pkg.files.includes('skills/*.md'))

  // 12. lib asset-library legacy behaviour preserved (autoLink default)
  const legacyProject = fs.mkdtempSync(path.join(os.tmpdir(), 'design-hub-register-legacy-'))
  try {
    fs.mkdirSync(path.join(legacyProject, '.design-hub', 'workbench'), { recursive: true })
    fs.writeFileSync(path.join(legacyProject, 'a.png'), 'legacy-a')
    fs.writeFileSync(path.join(legacyProject, '.design-hub', 'workbench', 'manifest.json'), JSON.stringify({ version: 1, artifacts: [{ id: 'art-legacy', title: 'Legacy', kind: 'image', status: 'draft', files: [{ path: path.join(legacyProject, 'a.png') }] }], runs: [] }))
    const legacyLib = fs.mkdtempSync(path.join(os.tmpdir(), 'design-hub-register-legacy-lib-'))
    const imported = (await import('../lib/asset-library.js')).importManifest({ root: legacyLib, projectPath: legacyProject, dryRun: false })
    check('legacy importManifest auto-links & default rights unchanged', imported.ok === true && imported.counts.imported === 1 && imported.imported[0].legacyId === 'artifact:art-legacy' && libraryStats({ root: legacyLib }).linked === 1 && getAsset({ root: legacyLib, id: imported.imported[0].assetId }).asset.rightsStatus === 'needs-review')
    closeLibraries()
    fs.rmSync(legacyLib, { recursive: true, force: true })
  } finally { fs.rmSync(legacyProject, { recursive: true, force: true }) }
} finally {
  closeLibraries()
  fs.rmSync(project, { recursive: true, force: true })
  fs.rmSync(library, { recursive: true, force: true })
  if (secondProject) fs.rmSync(secondProject, { recursive: true, force: true })
  if (secondLibrary) fs.rmSync(secondLibrary, { recursive: true, force: true })
}
check('temp directories cleaned', !fs.existsSync(project) && !fs.existsSync(library) && (!secondProject || !fs.existsSync(secondProject)))

console.log('design-hub standard asset registration: ' + checks + ' checks passed')
