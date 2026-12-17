#!/usr/bin/env node
/**
 * Design Hub release verifier.
 *
 * Runs the deterministic test suite, checks version/file/manifest consistency
 * and validates the curated mobile pack. Visual browser evidence is opt-in via
 * `--browser`; without it the evidence test is skipped explicitly so release
 * checks remain deterministic in headless/CI environments.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = new Set(process.argv.slice(2))
const jsonMode = args.has('--json')
const requireBrowser = args.has('--browser') || args.has('--strict')

const failures = []
const notes = []
function fail(message) { failures.push(message) }
function read(relative) { return readFileSync(join(ROOT, relative), 'utf8') }

const pkg = JSON.parse(read('package.json'))
const indexSource = read('index.js')
const registrySource = read('lib/plugin-registry.js')
const indexVersion = /const CLI_VERSION = '([^']+)'/.exec(indexSource)?.[1] || ''
const registryBlock = /id: 'design-hub',[\s\S]*?version: '([^']+)'/.exec(registrySource)?.[1] || ''
if (indexVersion !== pkg.version) fail('index.js CLI_VERSION=' + indexVersion + ' != package.json ' + pkg.version)
if (registryBlock !== pkg.version) fail('plugin-registry design-hub version=' + registryBlock + ' != package.json ' + pkg.version)
if (!registrySource.includes("'design_mobile'")) fail('plugin-registry tools missing design_mobile')
if (!registrySource.includes("'design-mobile'")) fail('plugin-registry skills missing design-mobile')
if (!registrySource.includes("'design_entry'")) fail('plugin-registry tools missing design_entry')
if (!registrySource.includes("'design_dsh'")) fail('plugin-registry tools missing design_dsh')
if (!registrySource.includes("'mcp-server'")) fail('plugin-registry capabilities missing mcp-server')
if (!registrySource.includes("'design_ai_native'")) fail('plugin-registry tools missing design_ai_native')
if (!registrySource.includes("'design-ai-native'")) fail('plugin-registry skills missing design-ai-native')
if (!registrySource.includes("'design_user_feedback'")) fail('plugin-registry tools missing design_user_feedback')
if (!registrySource.includes("'design-user-feedback'")) fail('plugin-registry skills missing design-user-feedback')
for (const file of ['lib/entry.js', 'lib/dsh-design.js', 'lib/mcp-server.js', 'lib/mcp-tool-manifest.json', 'bin/design-hub-mcp.mjs', 'bin/design-hub-mcp.cmd', 'scripts/build-mcp-manifest.mjs', 'scripts/runtime-install.mjs', 'scripts/install-runtime.mjs', 'tests/runtime-install.test.mjs', 'tests/mcp.test.mjs', 'tests/dsh-design.test.mjs', 'docs/mcp.md', 'docs/dsh-plugin-design.md', 'docs/mobile-auth.md', 'docs/mobile-auth-components.md', 'docs/mobile-auth-providers.md', 'skills/design-dsh-plugin.md', 'lib/mobile.js', 'lib/mobile-auth.js', 'lib/mobile-auth-data.js', 'lib/mobile-auth-components.js', 'lib/mobile-auth-p1-components.js', 'lib/mobile-auth-p2-data.js', 'lib/mobile-auth-p2.js', 'lib/mobile-auth-contracts.js', 'lib/mobile-data.js', 'lib/mobile-templates.js', 'lib/mobile-scaffolds.js', 'lib/mobile-kit.js', 'lib/ai-native.js', 'lib/ai-native-data.js', 'lib/ai-native-templates.js', 'lib/ai-native-audit.js', 'skills/design-mobile.md', 'skills/design-ai-native.md', 'docs/ai-native.md', 'docs/ai-native-research.md', 'tests/ai-native.test.mjs', 'lib/user-feedback.js', 'lib/user-feedback-data.js', 'lib/user-feedback-specs.js', 'lib/user-feedback-contracts.js', 'lib/user-feedback-templates.js', 'lib/asset-registration.js', 'integration/asset-registration/README.md', 'integration/asset-registration/contract/asset-registration.v1.schema.json', 'integration/asset-registration/contract/asset-registration-receipt.v1.schema.json', 'integration/asset-registration/mcp/README.md', 'integration/asset-registration/mcp/tool-descriptor.json', 'integration/asset-registration/cli/README.md', 'integration/asset-registration/examples/request.json', 'integration/asset-registration/examples/request.minimal.json', 'integration/asset-registration/examples/receipt.json', 'skills/design-asset-registration.md', 'tests/asset-registration.test.mjs', 'lib/user-feedback-audit.js', 'skills/design-user-feedback.md', 'docs/user-feedback.md', 'docs/user-feedback-research.md', 'tests/user-feedback.test.mjs', 'templates/ai-native/upstream/NOTICE.md', 'templates/ai-native/upstream/openai/apps-sdk-ui/LICENSE', 'templates/ai-native/upstream/openai/apps-sdk-ui/.storybook-base/components/tokens.ts', 'templates/ai-native/upstream/modelcontextprotocol/ext-apps/LICENSE', 'templates/ai-native/upstream/modelcontextprotocol/ext-apps/examples/basic-host/sandbox.html', 'CHANGELOG.md', 'docs/mobile-design-research.md', 'docs/mobile-scaffolds.md', 'docs/mobile-kit.md', 'docs/acceptance-2026-12-15.md', 'scripts/release.mjs', 'scripts/native-acceptance.mjs', 'scripts/mobile-scaffold-acceptance.mjs', 'scripts/mobile-kit-acceptance.mjs', 'scripts/build-mobile-templates.mjs', 'tests/mobile-auth.test.mjs', 'tests/mobile-auth-components.test.mjs', 'tests/mobile-auth-p2.test.mjs', 'tests/mobile-kit.test.mjs', 'tests/entry.test.mjs', 'templates/mobile/onboarding-ios.html', 'templates/mobile/sign-in-ios.html', 'templates/mobile/home-tabs-android.html', 'templates/mobile/list-detail-harmonyos.html', 'templates/mobile/settings-ios.html', 'templates/mobile/bottom-sheet-android.html', 'templates/mobile/checkout-harmonyos.html', 'templates/mobile/feedback-states-ios.html', 'templates/mobile/component-kit-ios.html', 'templates/mobile/component-kit-android.html', 'templates/mobile/component-kit-harmonyos.html']) {
  if (!existsSync(join(ROOT, file))) fail('missing deliverable ' + file)
}
const requiredPackageFiles = ['index.js', 'client.js', 'lib/entry.js', 'lib/dsh-design.js', 'lib/mcp-server.js', 'lib/mcp-tool-manifest.json', 'bin/design-hub-mcp.mjs', 'bin/design-hub-mcp.cmd', 'lib/mobile.js', 'lib/mobile-auth.js', 'lib/mobile-auth-data.js', 'lib/mobile-auth-components.js', 'lib/mobile-auth-p1-components.js', 'lib/mobile-auth-p2-data.js', 'lib/mobile-auth-p2.js', 'lib/mobile-auth-contracts.js', 'lib/mobile-data.js', 'lib/mobile-templates.js', 'lib/ai-native.js', 'lib/ai-native-data.js', 'lib/ai-native-templates.js', 'lib/ai-native-audit.js', 'lib/user-feedback.js', 'lib/user-feedback-data.js', 'lib/user-feedback-specs.js', 'lib/user-feedback-contracts.js', 'lib/user-feedback-templates.js', 'lib/user-feedback-audit.js', 'lib/asset-registration.js', 'integration/asset-registration', 'templates/ai-native/upstream', 'skills/*.md', 'CHANGELOG.md', 'README.md']
for (const entry of requiredPackageFiles) {
  if (!pkg.files.includes(entry)) fail('package.json files missing ' + entry)
}

const catalog = await import('../lib/catalog.js')
const mobile = await import('../lib/mobile.js')
const catalogStats = catalog.catalogStats()
if (catalogStats.systems !== 22) fail('catalog systems expected 22, got ' + catalogStats.systems)
if (catalogStats.engines !== 23) fail('catalog engines expected 23, got ' + catalogStats.engines)
if (!catalog.findSystem('dsh-plugin') || !catalog.findEngine('dsh-plugin-engine')) fail('DSH plugin design system/engine missing from catalog')
if (!catalog.findSystem('ios') || !catalog.findSystem('harmonyos') || !catalog.findSystem('material3')) fail('mobile catalog systems missing')
for (const engineId of ['swiftui', 'uikit', 'jetpack-compose', 'arkui', 'deveco-studio']) if (!catalog.findEngine(engineId)) fail('catalog engine missing ' + engineId)
const quality = mobile.validateMobileCatalog()
for (const error of quality.errors) fail('mobile catalog: ' + error)
for (const warning of quality.warnings) notes.push('mobile catalog warning: ' + warning)
const built = mobile.runMobile({ action: 'export', platformId: 'android', targets: ['json', 'swift', 'android', 'harmony'] })
if (built.ok !== true) fail('mobile export smoke failed: ' + built.error)

const testFiles = readdirSync(join(ROOT, 'tests')).filter((name) => name.endsWith('.test.mjs')).sort().map((name) => 'tests/' + name)
const testTargets = [...testFiles, 'tests/smoke.mjs', 'tests/routes.mjs']
const results = []
for (const file of testTargets) {
  const isBrowser = file.endsWith('evidence.test.mjs')
  const env = { ...process.env }
  if (isBrowser && !requireBrowser) env.DSH_DESIGN_SKIP_BROWSER_TESTS = '1'
  const run = spawnSync(process.execPath, [file], { cwd: ROOT, env, encoding: 'utf8', timeout: 180000 })
  const output = String(run.stdout || '') + String(run.stderr || '')
  const lines = output.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  const summary = lines[lines.length - 1] || ''
  const skipped = /skipped/i.test(output)
  const ok = run.status === 0
  results.push({ file, ok, skipped: ok && skipped, summary, status: run.status })
  if (!ok) fail(file + ' failed: ' + (lines.slice(-4).join(' | ') || 'exit ' + String(run.status)))
}

// Do not let credential material slip into a release. This checks common token
// shapes only; it is not a substitute for secret scanning in the CI provider.
const suspicious = []
const scanFiles = ['package.json', 'index.js', 'client.js', 'README.md', 'CHANGELOG.md', ...readdirSync(join(ROOT, 'lib')).filter((name) => name.endsWith('.js')).map((name) => 'lib/' + name), ...readdirSync(join(ROOT, 'docs')).filter((name) => name.endsWith('.md')).map((name) => 'docs/' + name)]
for (const file of scanFiles) {
  let text = ''
  try { text = read(file) } catch (error) { continue }
  if (/gh[pousr]_[A-Za-z0-9_]{20,}/.test(text) || /https:\/\/[^/\s@]+:[^/\s@]+@gitee\.com/i.test(text) || /access_token=[0-9a-f]{24,}/i.test(text)) suspicious.push(file)
}
if (suspicious.length > 0) fail('possible credential material in: ' + suspicious.join(', '))

const passed = results.filter((result) => result.ok && !result.skipped).length
const skipped = results.filter((result) => result.skipped)
const summary = {
  ok: failures.length === 0,
  version: pkg.version,
  systems: catalogStats.systems,
  engines: catalogStats.engines,
  mobile: {
    packVersion: mobile.mobilePackageVersion(),
    platforms: mobile.listMobilePlatforms().map((profile) => ({ id: profile.id, tokens: profile.tokenCount, sources: profile.sourceCount })),
    templates: mobile.listMobileTemplates().length,
    catalogWarnings: quality.warnings.length,
  },
  tests: { total: results.length, passed, skipped: skipped.map((result) => result.file) },
  failures,
  notes,
}

if (jsonMode) {
  process.stdout.write(JSON.stringify(summary, null, 2) + '\n')
} else {
  process.stdout.write('Design Hub verify · v' + pkg.version + '\n')
  process.stdout.write('catalog: ' + catalogStats.systems + ' systems / ' + catalogStats.engines + ' engines · mobile: ' + summary.mobile.platforms.map((profile) => profile.id + '=' + profile.tokens).join(', ') + ' · templates=' + summary.mobile.templates + '\n')
  for (const result of results) {
    if (!result.ok) continue
    if (result.skipped) process.stdout.write('SKIP ' + result.file + ' — ' + result.summary + '\n')
  }
  process.stdout.write('tests: ' + passed + ' passed, ' + skipped.length + ' skipped, ' + (results.length - passed - skipped.length) + ' failed\n')
  for (const note of notes) process.stdout.write('note: ' + note + '\n')
  for (const failure of failures) process.stdout.write('FAIL: ' + failure + '\n')
  process.stdout.write(summary.ok ? 'VERIFY OK\n' : 'VERIFY FAILED\n')
}
process.exitCode = summary.ok ? 0 : 1
