#!/usr/bin/env node
/**
 * Design Hub release / maintenance helper.
 *
 *   node scripts/release.mjs prepare 2.32.0 --notes-file release-notes.md
 *   node scripts/release.mjs publish
 *   node scripts/release.mjs status
 *
 * `publish` requires the `main` branch, runs scripts/verify.mjs, commits any
 * prepared release changes, pushes to every configured remote (origin and, when
 * present, gitee) and appends a local audit line to
 * ~/.dsh/design-hub/upgrade-log.jsonl. Tokens are read from the Connector Hub
 * credential store only when pushing to Gitee, kept in memory and never logged.
 */
import { spawnSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { installRuntime, inspectRuntime } from './runtime-install.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const argv = process.argv.slice(2)
const command = argv[0] || 'help'

function read(relative) { return readFileSync(join(ROOT, relative), 'utf8') }
function run(args, options = {}) {
  return spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', ...options })
}
function output(result) { return String(result.stdout || '') + String(result.stderr || '') }
function sanitizeRemote(url) { return String(url || '').replace(/\/\/[^/@]+@/g, '//***@') }
function fail(message) { process.stderr.write('release: ' + message + '\n'); process.exitCode = 1 }
function semver(value) { return /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(value) }
function compareSemver(a, b) {
  const pa = a.split('-')[0].split('.').map(Number)
  const pb = b.split('-')[0].split('.').map(Number)
  for (let i = 0; i < 3; i += 1) if (pa[i] !== pb[i]) return pa[i] - pb[i]
  return a === b ? 0 : (a.includes('-') ? -1 : 1)
}
function sanitizeOutput(text) {
  return String(text || '')
    .replace(/gh[pousr]_[A-Za-z0-9_]{10,}/g, '***')
    .replace(/https?:\/\/[^/\s@]+@/g, 'https://***@')
    .replace(/Authorization:\s*Basic\s+[A-Za-z0-9+/=]+/gi, 'Authorization: Basic ***')
}
function git(args) { return run(args) }

function prepare() {
  const version = argv[1] || ''
  if (!semver(version)) return fail('用法：node scripts/release.mjs prepare <x.y.z> --notes-file <path>')
  const notesIndex = argv.indexOf('--notes-file')
  const notesPath = notesIndex >= 0 ? argv[notesIndex + 1] : ''
  if (!notesPath || !existsSync(resolve(notesPath))) return fail('prepare 需要 --notes-file，指向本版本的变更说明 Markdown。')
  const notes = readFileSync(resolve(notesPath), 'utf8').trim()
  if (notes === '') return fail('变更说明为空。')
  const pkgPath = join(ROOT, 'package.json')
  const pkg = JSON.parse(read('package.json'))
  if (compareSemver(version, pkg.version) <= 0) return fail('新版本必须大于当前版本 ' + pkg.version)
  pkg.version = version
  pkg.keywords = Array.from(new Set([...(pkg.keywords || []), 'mobile', 'ios', 'android', 'harmonyos']))
  writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8')

  const indexPath = join(ROOT, 'index.js')
  const index = read('index.js')
  if (!/const CLI_VERSION = '[^']+'/.test(index)) return fail('index.js 缺少 CLI_VERSION。')
  writeFileSync(indexPath, index.replace(/const CLI_VERSION = '[^']+'/, "const CLI_VERSION = '" + version + "'"), 'utf8')

  const registryPath = join(ROOT, 'lib', 'plugin-registry.js')
  const registry = read('lib/plugin-registry.js')
  const versionPattern = /(id: 'design-hub',[\s\S]*?version: ')([^']+)(')/
  if (!versionPattern.test(registry)) return fail('plugin-registry.js 缺少 design-hub 版本块。')
  writeFileSync(registryPath, registry.replace(versionPattern, '$1' + version + '$3'), 'utf8')

  const changelogPath = join(ROOT, 'CHANGELOG.md')
  const header = '# Changelog\n\n本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 的结构；版本号遵循语义化版本。\n\n'
  const current = existsSync(changelogPath) ? readFileSync(changelogPath, 'utf8') : header
  if (current.includes('## [' + version + ']')) return fail('CHANGELOG.md 已包含 ' + version + '。')
  const date = new Date().toISOString().slice(0, 10)
  const entry = '## [' + version + '] - ' + date + '\n\n' + notes + '\n\n'
  const heading = /^## \[/m.exec(current)
  const next = heading === null ? current.replace(/\s*$/, '\n\n') + entry : current.slice(0, heading.index) + entry + current.slice(heading.index)
  writeFileSync(changelogPath, next, 'utf8')
  process.stdout.write('已准备 v' + version + '。请运行 node scripts/verify.mjs 与 node scripts/release.mjs publish。\n')
}

function detectGiteeAuth() {
  let token = process.env.GITEE_TOKEN || ''
  if (token === '') {
    try {
      const creds = JSON.parse(readFileSync(join(homedir(), '.connector-hub', 'credentials.json'), 'utf8'))
      if (typeof creds.GITEE_TOKEN === 'string') token = creds.GITEE_TOKEN
    } catch (error) { /* token remains empty */ }
  }
  if (token === '') return undefined
  const urlResult = run(['remote', 'get-url', 'gitee'])
  let username = process.env.GITEE_USERNAME || ''
  if (username === '' && urlResult.status === 0) {
    try {
      const parsed = new URL(urlResult.stdout.trim())
      username = parsed.username || parsed.pathname.split('/').filter(Boolean)[0] || ''
    } catch (error) { username = '' }
  }
  if (username === '') username = 'coreyleung'
  return { token, username }
}

function readLocalState() {
  const state = { localInstalledVersion: null, localPackagePath: null, runtimeVersion: null, runtimeTools: null, runtimeHasMobile: null, runtimeReloadRequired: null }
  const profileDir = process.env.DSH_PROFILE_DIR || join(homedir(), '.dsh', 'profiles', 'desktop')
  const linked = join(profileDir, 'node_modules', 'dsh-design-hub', 'package.json')
  if (existsSync(linked)) {
    try {
      state.localPackagePath = linked
      state.localInstalledVersion = JSON.parse(readFileSync(linked, 'utf8')).version || null
    } catch (error) { /* best effort */ }
  }
  const endpointFile = join(homedir(), '.dsh', 'design-hub', 'cli-endpoint.json')
  try {
    const endpoint = JSON.parse(readFileSync(endpointFile, 'utf8')).url
    if (typeof endpoint === 'string' && endpoint.startsWith('http://127.0.0.1:')) {
      const request = spawnSync(process.execPath, ['-e', "fetch(process.argv[1],{signal:AbortSignal.timeout(2500)}).then(r=>r.json()).then(j=>process.stdout.write(JSON.stringify(j))).catch(()=>process.exit(1))", String(endpoint).replace(/\/+$/, '') + '/design-hub/cli'], { encoding: 'utf8', timeout: 5000 })
      if (request.status === 0) {
        const host = JSON.parse(request.stdout)
        state.runtimeVersion = typeof host.version === 'string' ? host.version : null
        state.runtimeTools = Array.isArray(host.tools) ? host.tools.length : null
        state.runtimeHasMobile = Array.isArray(host.tools) && host.tools.includes('design_mobile')
      }
    }
  } catch (error) { /* runtime may be offline */ }
  return state
}

function appendAudit(entry) {
  try {
    const dir = join(homedir(), '.dsh', 'design-hub')
    mkdirSync(dir, { recursive: true })
    const path = join(dir, 'upgrade-log.jsonl')
    appendFileSync(path, JSON.stringify(entry) + '\n', 'utf8')
    return path
  } catch (error) { return null }
}

function status() {
  const pkg = JSON.parse(read('package.json'))
  const branch = output(run(['rev-parse', '--abbrev-ref', 'HEAD'])).trim()
  const dirty = output(run(['status', '--porcelain'])).trim() !== ''
  const remotes = output(run(['remote', '-v'])).split(/\r?\n/).filter(Boolean).map((line) => sanitizeOutput(line.replace(/\t/g, ' ')))
  const local = readLocalState()
  let runtimeInstall = null
  try { runtimeInstall = inspectRuntime() } catch (error) { runtimeInstall = { error: String(error && error.message ? error.message : error) } }
  process.stdout.write(JSON.stringify({ version: pkg.version, branch, dirty, remotes, ...local, runtimeInstall }, null, 2) + '\n')
}

function publish() {
  const branch = output(git(['rev-parse', '--abbrev-ref', 'HEAD'])).trim()
  if (branch !== 'main') return fail('publish 仅在 main 分支运行（当前 ' + branch + '）。先完成合并/切换，或推送分支后走 PR。')
  const pkg = JSON.parse(read('package.json'))
  const version = pkg.version
  if (!existsSync(join(ROOT, 'CHANGELOG.md')) || !read('CHANGELOG.md').includes('## [' + version + ']')) return fail('CHANGELOG.md 缺少当前版本 ' + version + ' 的条目。')
  const verify = spawnSync(process.execPath, ['scripts/verify.mjs'], { cwd: ROOT, encoding: 'utf8', timeout: 600000 })
  process.stdout.write(sanitizeOutput(verify.stdout))
  if (verify.status !== 0) {
    process.stderr.write(sanitizeOutput(verify.stderr))
    appendAudit({ timestamp: new Date().toISOString(), event: 'publish-verify-failed', version, branch, verifyExit: verify.status })
    return fail('verify 未通过，未提交/未推送。')
  }

  const dirty = output(git(['status', '--porcelain'])).trim() !== ''
  if (dirty) {
    const add = git(['add', '-A'])
    if (add.status !== 0) return fail('git add 失败：' + sanitizeOutput(output(add)))
    const commit = git(['commit', '-m', 'release: v' + version])
    if (commit.status !== 0) return fail('git commit 失败：' + sanitizeOutput(output(commit)))
  }
  const commit = output(git(['rev-parse', 'HEAD'])).trim()
  const remotesOutput = output(git(['remote'])).split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  const remoteResults = []
  for (const remote of remotesOutput) {
    if (!['origin', 'gitee'].includes(remote)) continue
    const pushArgs = ['push', remote, 'main']
    if (remote === 'gitee') {
      const auth = detectGiteeAuth()
      if (auth !== undefined) {
        const basic = Buffer.from(auth.username + ':' + auth.token, 'utf8').toString('base64')
        pushArgs.unshift('-c', 'http.extraHeader=Authorization: Basic ' + basic)
      }
    }
    const pushed = run(pushArgs, { timeout: 120000 })
    remoteResults.push({ name: remote, ok: pushed.status === 0, detail: pushed.status === 0 ? 'pushed main' : sanitizeOutput(output(pushed)).trim().slice(0, 400) })
    if (pushed.status !== 0) process.stderr.write('push ' + remote + ' failed: ' + remoteResults[remoteResults.length - 1].detail + '\n')
  }
  // Publish runtime: copy this release into the stable installed/releases/<version>
  // directory, switch installed/current and point the DSH profile at current.
  // Never overwrites a live release; `--no-runtime-install` skips this step.
  const skipRuntimeInstall = argv.includes('--no-runtime-install') || process.env.DESIGN_HUB_NO_RUNTIME_INSTALL === '1'
  let runtimeInstall = { ok: true, skipped: true }
  let runtimeInstallError = null
  if (!skipRuntimeInstall) {
    try {
      runtimeInstall = installRuntime({ root: ROOT })
    } catch (error) {
      runtimeInstallError = String(error && error.message ? error.message : error)
      runtimeInstall = { ok: false, error: runtimeInstallError }
    }
  }
  const local = readLocalState()
  const entry = {
    timestamp: new Date().toISOString(),
    event: !remoteResults.every((remote) => remote.ok) ? 'publish-push-failed' : (runtimeInstallError !== null ? 'publish-runtime-install-failed' : 'publish'),
    version,
    branch,
    commit,
    remotes: remoteResults,
    runtimeInstall,
    verify: { ok: verify.status === 0 },
    ...local,
  }
  if (local.runtimeVersion !== null) entry.runtimeReloadRequired = local.runtimeVersion !== version || local.runtimeHasMobile !== true
  const logPath = appendAudit(entry)
  process.stdout.write('version ' + version + ' · commit ' + commit.slice(0, 12) + '\n')
  for (const remote of remoteResults) process.stdout.write('  ' + remote.name + ': ' + (remote.ok ? 'pushed main' : 'FAILED — ' + remote.detail) + '\n')
  if (runtimeInstallError !== null) process.stderr.write('runtime install failed: ' + runtimeInstallError + '\n')
  else if (runtimeInstall.skipped === true) process.stdout.write('  runtime install: skipped\n')
  else process.stdout.write('  runtime install: ' + runtimeInstall.version + ' → ' + runtimeInstall.releaseDir + (runtimeInstall.unchanged === true ? '（无变化）' : (runtimeInstall.profileChanged === true ? '（profile 已切到稳定 current）' : '')) + '\n')
  process.stdout.write('local package: ' + (local.localInstalledVersion || 'not detected') + ' · runtime: ' + (local.runtimeVersion || 'not detected') + (local.runtimeReloadRequired === true ? '（需重载/重启 DSH 生效；文件链接已更新）' : '') + '\n')
  if (logPath) process.stdout.write('audit log: ' + logPath + '\n')
  if (!remoteResults.every((remote) => remote.ok) || runtimeInstallError !== null) process.exitCode = 1
}

if (command === 'prepare') prepare()
else if (command === 'publish') publish()
else if (command === 'status') status()
else {
  process.stdout.write([
    'Design Hub release helper',
    '',
    '  node scripts/release.mjs status',
    '  node scripts/release.mjs prepare <x.y.z> --notes-file <path>',
    '  node scripts/release.mjs publish',
    '  node scripts/release.mjs publish --no-runtime-install',
    '',
    'prepare 更新 package.json / index.js CLI_VERSION / plugin-registry.js / CHANGELOG.md。',
    'publish 要求位于 main：运行 verify，提交待发布改动，推送 origin 与 gitee（若存在），把发布包安装到稳定运行目录 ~/.dsh/design-hub/installed/releases/<version> 并切换 current 与 DSH profile，随后写入本地升级日志。--no-runtime-install 可跳过稳定运行目录安装。',
  ].join('\n') + '\n')
}
