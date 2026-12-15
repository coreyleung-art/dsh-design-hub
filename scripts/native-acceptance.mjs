#!/usr/bin/env node
/**
 * Optional native acceptance for mobile token exports.
 *
 * Generates real artifacts from the in-repo compiler and, when the local
 * toolchain is available, compiles them with:
 *   - Android SDK aapt2 (compile + link XML resources for all three packs)
 *   - HarmonyOS hvigor (strict ArkTS compile + resource compile + HAP package)
 *   - Swift compiler (compile DesignTokens.swift + a tiny consumer)
 *
 * Missing toolchains are reported as explicit skips, never as passes.
 *
 * Usage:
 *   node scripts/native-acceptance.mjs --out <dir> [--android-sdk <sdk>]
 *   DOT-SOURCE the HarmonyOS env first (or provide HVIGORW / DEVECO_SDK_HOME).
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { exportMobileTokens } from '../lib/mobile.js'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const argv = process.argv.slice(2)
function arg(name) { const index = argv.indexOf(name); return index >= 0 ? argv[index + 1] : '' }
const OUT = resolve(arg('--out') || join(tmpdir(), 'design-hub-native-acceptance'))
const PREFIX = 'pilot'
const checks = []
const skipped = []
const toolchains = {}

function write(relative, content) {
  const target = join(OUT, relative)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, content)
  return target
}
function commandPath(name) {
  const probe = spawnSync(process.platform === 'win32' ? 'where.exe' : 'which', [name], { encoding: 'utf8' })
  if (probe.status !== 0) return ''
  return String(probe.stdout || '').split(/\r?\n/).map((line) => line.trim()).find(Boolean) || ''
}
function run(command, args, options = {}) {
  return spawnSync(command, args, { encoding: 'utf8', timeout: 240000, ...options })
}
function pass(id, detail) { checks.push({ id, status: 'pass', detail }) }

// ------------------------------------------------------------------ exports
const exportsRoot = join(OUT, 'exports')
for (const platformId of ['ios', 'android', 'harmonyos']) {
  const result = exportMobileTokens({ platformId, prefix: PREFIX, targets: ['json', 'css', 'swift', 'android', 'harmony'] })
  if (!result.ok) throw new Error(platformId + ' export failed: ' + result.error)
  for (const file of result.files) {
    const target = resolve(exportsRoot, platformId, file.name)
    if (!target.startsWith(resolve(exportsRoot, platformId))) throw new Error('unsafe export path: ' + file.name)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, file.content)
  }
  const ets = result.files.find((file) => file.name === 'DesignTokens.ets').content
  const harmonyColors = JSON.parse(result.files.find((file) => file.name === 'resources/base/element/color.json').content)
  const fg = harmonyColors.color.find((entry) => entry.name === 'pilot_color_fg')
  pass('export/' + platformId, result.files.length + ' files; strict ArkTS=' + (!ets.includes('as const') && ets.includes('export interface MobileDesignTokens')) + '; color.fg sample=' + fg.value)
}

// ------------------------------------------------------------------ Android
function discoverAndroidSdk() {
  const candidates = [arg('--android-sdk'), process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT].filter(Boolean)
  for (const candidate of candidates) if (existsSync(candidate)) return candidate
  return ''
}
function discoverAapt2(sdk) {
  const buildTools = join(sdk, 'build-tools')
  if (!existsSync(buildTools)) return ''
  const versions = readdirSync(buildTools).filter((name) => existsSync(join(buildTools, name, 'aapt2.exe')) || existsSync(join(buildTools, name, 'aapt2'))).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
  if (versions.length === 0) return ''
  return join(buildTools, versions[0], process.platform === 'win32' ? 'aapt2.exe' : 'aapt2')
}
function discoverJar(sdk) {
  const platforms = join(sdk, 'platforms')
  if (!existsSync(platforms)) return ''
  const dirs = readdirSync(platforms).filter((name) => existsSync(join(platforms, name, 'android.jar'))).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
  return dirs.length > 0 ? join(platforms, dirs[0], 'android.jar') : ''
}
const androidSdk = discoverAndroidSdk()
const aapt2 = androidSdk ? discoverAapt2(androidSdk) : ''
const androidJar = androidSdk ? discoverJar(androidSdk) : ''
if (!aapt2 || !androidJar) {
  skipped.push({ id: 'android/aapt2', reason: 'Android SDK build-tools/aapt2 or platforms/android.jar not found (set ANDROID_HOME or --android-sdk)' })
} else {
  toolchains.android = { sdk: androidSdk, aapt2, androidJar }
  const manifest = write('android/AndroidManifest.xml', [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.designhub.mobileacceptance">',
    '  <uses-sdk android:minSdkVersion="26" android:targetSdkVersion="36" />',
    '  <application android:label="Design Hub Token Acceptance" android:allowBackup="false" />',
    '</manifest>', '',
  ].join('\n'))
  for (const platformId of ['android', 'ios', 'harmonyos']) {
    const dir = join(OUT, 'android', 'accept-' + platformId)
    mkdirSync(dir, { recursive: true })
    const zip = join(dir, 'compiled.zip')
    const apk = join(dir, 'app.apk')
    const compiled = run(aapt2, ['compile', '--dir', join(exportsRoot, platformId, 'res'), '-o', zip])
    const compileOut = String(compiled.stdout || '') + String(compiled.stderr || '')
    let linkOut = ''
    let linked = { status: 1 }
    if (compiled.status === 0) {
      linked = run(aapt2, ['link', '-o', apk, '-I', androidJar, '--manifest', manifest, '--min-sdk-version', '26', '--target-sdk-version', '36', zip])
      linkOut = String(linked.stdout || '') + String(linked.stderr || '')
    }
    write('android/accept-' + platformId + '/aapt2.log', compileOut + linkOut)
    if (compiled.status === 0 && linked.status === 0 && existsSync(apk) && statSync(apk).size > 1000) {
      const dumpProcess = run(aapt2, ['dump', 'resources', apk])
      const dump = String(dumpProcess.stdout || '')
      const names = Array.from(dump.matchAll(/resource 0x[0-9a-f]+ ([a-z]+\/pilot_[a-z0-9_]+)/g)).map((match) => match[1])
      write('android/accept-' + platformId + '/resources.txt', dump)
      const minCheck = names.some((name) => name === 'color/pilot_color_brand') && names.some((name) => name === 'dimen/pilot_touch_target_min')
      if (minCheck) pass('android/aapt2/' + platformId, 'compiled+linked APK ' + statSync(apk).size + ' bytes; ' + names.length + ' pilot_* resources')
      else checks.push({ id: 'android/aapt2/' + platformId, status: 'fail', detail: 'APK linked but expected pilot resources missing; got ' + names.length })
    } else {
      checks.push({ id: 'android/aapt2/' + platformId, status: 'fail', detail: 'compile exit=' + compiled.status + ' link exit=' + linked.status + '; ' + (compileOut + linkOut).slice(0, 700) })
    }
  }
}

// --------------------------------------------------------------- HarmonyOS
const hvigor = process.env.HVIGORW || commandPath(process.platform === 'win32' ? 'hvigorw.bat' : 'hvigorw') || commandPath('hvigorw')
const PNG_1PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=', 'base64')
function makeHarmonyFixture(target) {
  function put(relative, content) {
    const path = join(target, relative)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, content)
  }
  put('build-profile.json5', JSON.stringify({
    app: {
      signingConfigs: [],
      products: [{ name: 'default', compatibleSdkVersion: process.env.HARMONY_COMPATIBLE_SDK || '26.0.0', targetSdkVersion: process.env.HARMONY_TARGET_SDK || '26.0.1', runtimeOS: 'HarmonyOS' }],
      buildModeSet: [{ name: 'debug' }, { name: 'release' }],
    },
    modules: [{ name: 'entry', srcPath: './entry', targets: [{ name: 'default', applyToProducts: ['default'] }] }],
  }, null, 2) + '\n')
  put('hvigorfile.ts', "import { appTasks } from '@ohos/hvigor-ohos-plugin';\n\nexport default { system: appTasks, plugins: [] }\n")
  put('oh-package.json5', JSON.stringify({ modelVersion: '5.0.0', description: 'Design Hub native token acceptance fixture', dependencies: {}, devDependencies: {} }, null, 2) + '\n')
  put('hvigor/hvigor-config.json5', JSON.stringify({ modelVersion: '5.0.0', dependencies: {}, execution: { daemon: false, incremental: false } }, null, 2) + '\n')
  put('AppScope/app.json5', JSON.stringify({ app: { bundleName: 'com.designhub.nativeacceptance', vendor: 'design-hub', versionCode: 1000000, versionName: '1.0.0', icon: '$media:app_icon', label: '$string:app_name' } }, null, 2) + '\n')
  put('AppScope/resources/base/element/string.json', JSON.stringify({ string: [{ name: 'app_name', value: 'Design Hub Native Acceptance' }] }, null, 2) + '\n')
  put('AppScope/resources/base/media/app_icon.png', PNG_1PX)
  put('entry/build-profile.json5', JSON.stringify({ apiType: 'stageMode', buildOption: {}, targets: [{ name: 'default' }] }, null, 2) + '\n')
  put('entry/hvigorfile.ts', "import { hapTasks } from '@ohos/hvigor-ohos-plugin';\n\nexport default { system: hapTasks, plugins: [] }\n")
  put('entry/oh-package.json5', JSON.stringify({ name: 'entry', version: '1.0.0', description: 'Design Hub native token acceptance entry', main: '', author: '', license: '', dependencies: {} }, null, 2) + '\n')
  put('entry/src/main/module.json5', JSON.stringify({
    module: {
      name: 'entry', type: 'entry', description: '$string:module_desc', mainElement: 'EntryAbility', deviceTypes: ['phone', 'tablet'], deliveryWithInstall: true, installationFree: false, pages: '$profile:main_pages',
      abilities: [{ name: 'EntryAbility', srcEntry: './ets/entryability/EntryAbility.ets', description: '$string:EntryAbility_desc', icon: '$media:app_icon', label: '$string:EntryAbility_label', startWindowIcon: '$media:app_icon', startWindowBackground: '$color:start_window_background', exported: true, skills: [{ entities: ['entity.system.home'], actions: ['action.system.home'] }] }],
    },
  }, null, 2) + '\n')
  put('entry/src/main/resources/base/element/string.json', JSON.stringify({ string: [{ name: 'module_desc', value: 'Design Hub mobile token acceptance' }, { name: 'EntryAbility_desc', value: 'Compile token exports' }, { name: 'EntryAbility_label', value: 'DesignHubTokens' }] }, null, 2) + '\n')
  put('entry/src/main/resources/base/element/color.json', JSON.stringify({ color: [{ name: 'start_window_background', value: '#FFFFFF' }] }, null, 2) + '\n')
  put('entry/src/main/resources/base/media/app_icon.png', PNG_1PX)
  put('entry/src/main/resources/base/profile/main_pages.json', JSON.stringify({ src: ['pages/Index'] }, null, 2) + '\n')
  put('entry/src/main/ets/entryability/EntryAbility.ets', [
    "import { UIAbility } from '@kit.AbilityKit';",
    "import { window } from '@kit.ArkUI';",
    '',
    'export default class EntryAbility extends UIAbility {',
    '  onWindowStageCreate(windowStage: window.WindowStage): void {',
    "    windowStage.loadContent('pages/Index');",
    '  }',
    '}',
    '',
  ].join('\n'))
  put('entry/src/main/ets/pages/Index.ets', [
    "import { designTokens } from '../common/DesignTokens';",
    '',
    '@Entry',
    '@Component',
    'struct Index {',
    "  @State message: string = 'Design Hub mobile tokens';",
    '',
    '  build() {',
    '    Column({ space: designTokens.space.md }) {',
    '      Text(this.message)',
    '        .fontSize(designTokens.text.title)',
    '        .fontWeight(FontWeight.Bold)',
    '        .fontColor(designTokens.color.fg)',
    "      Text('Native token acceptance')",
    '        .fontSize(designTokens.text.body)',
    '        .fontColor(designTokens.color.fgMuted)',
    '      Row({ space: designTokens.space.sm }) {',
    "        Text('Surface')",
    '          .fontSize(designTokens.text.label)',
    '          .fontColor(designTokens.color.onBrand)',
    '          .padding(designTokens.space.xs)',
    '          .backgroundColor(designTokens.color.brand)',
    '          .borderRadius(designTokens.radius.sm)',
    "        Text('Resource')",
    '          .fontSize(designTokens.text.caption)',
    "          .fontColor($r('app.color.pilot_color_brand'))",
    '      }',
    '      .padding(designTokens.space.md)',
    '      .backgroundColor(designTokens.color.surface)',
    '      .borderRadius(designTokens.radius.md)',
    "      Button('Continue')",
    '        .fontSize(designTokens.text.body)',
    '        .height(designTokens.touch.targetMin)',
    '        .backgroundColor(designTokens.color.brand)',
    '        .fontColor(designTokens.color.onBrand)',
    '    }',
    "    .width('100%')",
    "    .height('100%')",
    '    .padding(designTokens.space.md)',
    '    .backgroundColor(designTokens.color.bg)',
    '  }',
    '}',
    '',
  ].join('\n'))
}
if (!hvigor) {
  skipped.push({ id: 'harmonyos/hvigor', reason: 'hvigorw not found (dot-source harmony-env.ps1 or set HVIGORW)' })
} else {
  toolchains.harmonyos = { hvigor, sdk: process.env.DEVECO_SDK_HOME || '' }
  const fixture = join(OUT, 'harmony-app')
  makeHarmonyFixture(fixture)
  const exportedBase = join(exportsRoot, 'harmonyos')
  write('harmony-app/entry/src/main/ets/common/DesignTokens.ets', readFileSync(join(exportedBase, 'DesignTokens.ets'), 'utf8'))
  write('harmony-app/entry/src/main/resources/dark/element/color.json', readFileSync(join(exportedBase, 'resources/dark/element/color.json'), 'utf8'))
  const baseElement = JSON.parse(readFileSync(join(fixture, 'entry/src/main/resources/base/element/color.json'), 'utf8'))
  const exportedColors = JSON.parse(readFileSync(join(exportedBase, 'resources/base/element/color.json'), 'utf8'))
  write('harmony-app/entry/src/main/resources/base/element/color.json', JSON.stringify({ color: [...baseElement.color, ...exportedColors.color] }, null, 2) + '\n')
  const buildArgs = ['assembleHap', '--mode', 'module', '-p', 'product=default', '-p', 'module=entry@default', '-p', 'buildMode=debug', '--no-daemon']
  const built = process.platform === 'win32'
    ? spawnSync(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', 'call', hvigor, ...buildArgs], { cwd: fixture, encoding: 'utf8', timeout: 300000 })
    : spawnSync(hvigor, buildArgs, { cwd: fixture, encoding: 'utf8', timeout: 300000 })
  const buildLog = String(built.stdout || '') + String(built.stderr || '')
  write('harmony-build.log', buildLog)
  const hap = join(fixture, 'entry/build/default/outputs/default/entry-default-unsigned.hap')
  if (built.status === 0 && existsSync(hap) && statSync(hap).size > 1000) {
    pass('harmonyos/hvigor', 'BUILD SUCCESSFUL; strict ArkTS compile + resources + package; HAP ' + statSync(hap).size + ' bytes')
  } else {
    checks.push({ id: 'harmonyos/hvigor', status: 'fail', detail: 'exit=' + built.status + '; ' + buildLog.replace(/\x1b\[[0-9;]*m/g, '').slice(-1200) })
  }
}

// -------------------------------------------------------------------- Swift
const swiftc = process.env.SWIFTC || commandPath('swiftc')
if (!swiftc) {
  skipped.push({ id: 'ios/swiftc', reason: 'swiftc not installed on this Windows host; Swift output was inspected structurally but not compiled' })
} else {
  toolchains.ios = { swiftc }
  const swiftDir = join(OUT, 'swift')
  mkdirSync(swiftDir, { recursive: true })
  writeFileSync(join(swiftDir, 'DesignTokens.swift'), readFileSync(join(exportsRoot, 'ios', 'DesignTokens.swift'), 'utf8'))
  writeFileSync(join(swiftDir, 'main.swift'), [
    'import Foundation',
    'let target: CGFloat = PilotDesignTokens.touchTargetMin',
    'let brand: String = PilotDesignTokens.colorBrand',
    'let body: CGFloat = PilotDesignTokens.textBody',
    'print("tokens", target, brand, body)',
    '',
  ].join('\n'))
  const built = run(swiftc, ['DesignTokens.swift', 'main.swift', '-o', 'token-smoke'], { cwd: swiftDir })
  write('swift/swiftc.log', String(built.stdout || '') + String(built.stderr || ''))
  if (built.status === 0) pass('ios/swiftc', 'DesignTokens.swift + consumer compiled and linked')
  else checks.push({ id: 'ios/swiftc', status: 'fail', detail: 'exit=' + built.status + '; ' + String(built.stdout || '') + String(built.stderr || '').slice(0, 700) })
}

const report = {
  ok: checks.every((check) => check.status === 'pass'),
  out: OUT,
  toolchains,
  checks,
  skipped,
  testedAt: new Date().toISOString(),
}
write('native-acceptance-report.json', JSON.stringify(report, null, 2) + '\n')
console.log('Native acceptance · out=' + OUT)
for (const check of checks) console.log((check.status === 'pass' ? 'PASS ' : 'FAIL ') + check.id + ' — ' + check.detail)
for (const skip of skipped) console.log('SKIP ' + skip.id + ' — ' + skip.reason)
console.log(report.ok ? 'NATIVE ACCEPTANCE OK' : 'NATIVE ACCEPTANCE FAILED')
process.exitCode = report.ok ? 0 : 1
