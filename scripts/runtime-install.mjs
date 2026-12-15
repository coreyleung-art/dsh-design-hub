#!/usr/bin/env node
/**
 * Design Hub runtime installer — separate the DSH runtime from the dev tree.
 *
 * Copies the npm-packed package files of the current checkout into a versioned
 * stable directory under ~/.dsh/design-hub/installed/releases/<version>, keeps a
 * `current` directory link to the active release, and points the DSH profile's
 * `dsh-design-hub` link at `installed/current`. Releases are never overwritten
 * in place; profile files are backed up before their first change and can be
 * restored with `rollback`.
 */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  chmodSync, copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync,
  realpathSync, renameSync, rmSync, statSync, symlinkSync, unlinkSync, rmdirSync, writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const text = (value) => String(value === null || value === undefined ? '' : value)

export function runtimePaths(options = {}) {
  const env = options.env || process.env
  const runtimeRoot = resolve(options.runtimeRoot || env.DESIGN_HUB_RUNTIME_ROOT || join(homedir(), '.dsh', 'design-hub', 'installed'))
  const profileDir = resolve(options.profileDir || env.DSH_PROFILE_DIR || join(homedir(), '.dsh', 'profiles', 'desktop'))
  return {
    root: runtimeRoot,
    releases: join(runtimeRoot, 'releases'),
    current: join(runtimeRoot, 'current'),
    state: join(runtimeRoot, 'install-state.json'),
    backups: join(runtimeRoot, 'backups'),
    profileDir,
    profilePackage: join(profileDir, 'package.json'),
    profileLock: join(profileDir, 'pnpm-lock.yaml'),
    profileLink: join(profileDir, 'node_modules', 'dsh-design-hub'),
  }
}

function readJson(path) { return JSON.parse(readFileSync(path, 'utf8')) }
function stamp() { return new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14) }
function posix(path) { return path.replace(/\\/g, '/') }
function dependencySpecifier(currentLink) { return 'link:' + posix(currentLink) }
function stripLongPrefix(value) { return text(value).replace(/^\\\\\?\\/, '') }
function linkTarget(link) {
  try {
    const target = stripLongPrefix(readlinkSync(link))
    return resolve(dirname(link), target)
  } catch (error) { return null }
}
function isLinkLike(path) {
  try { return lstatSync(path).isSymbolicLink() } catch (error) { return false }
}
function removeDirLink(link) {
  if (!isLinkLike(link)) throw new Error('拒绝删除非符号链接/联接路径：' + link)
  // On Windows a junction is a directory symlink: rmdir removes the link only,
  // never its target. File symlinks are removed with unlink.
  try { unlinkSync(link); return } catch (error) { /* try rmdir below */ }
  rmdirSync(link)
}
function createDirLink(target, link, type = process.platform === 'win32' ? 'junction' : 'dir') {
  symlinkSync(target, link, type)
}
function switchDirLink(link, target) {
  const previous = isLinkLike(link) || existsSync(link) ? linkTarget(link) : null
  if (existsSync(link) && !isLinkLike(link)) {
    // A directory symlink on Windows has no link target via readlink in some
    // cases; treat any existing directory link as replaceable only if lstat
    // reported a symlink above.
    if (!lstatSync(link).isSymbolicLink()) throw new Error('目标不是符号链接/目录联接，拒绝替换：' + link)
  }
  const temp = link + '.next-' + String(process.pid) + '-' + Date.now()
  createDirLink(target, temp)
  try {
    if (lstatSafe(link)) removeDirLink(link)
    renameSync(temp, link)
    return previous
  } catch (error) {
    try { if (lstatSafe(temp)) removeDirLink(temp) } catch (cleanupError) { /* ignore */ }
    if (previous !== null && !lstatSafe(link)) {
      try { createDirLink(previous, link) } catch (restoreError) { /* best effort */ }
    }
    throw error
  }
}
function lstatSafe(path) { try { lstatSync(path); return true } catch (error) { return false } }

function runNpm(args, cwd) {
  const command = process.platform === 'win32' ? (process.env.ComSpec || 'cmd.exe') : 'npm'
  const commandArgs = process.platform === 'win32' ? ['/d', '/s', '/c', 'npm ' + args.join(' ')] : args
  const result = spawnSync(command, commandArgs, { cwd, encoding: 'utf8', timeout: 120000, windowsHide: true })
  if (result.status !== 0) throw new Error('npm ' + args.join(' ') + ' 失败：' + text(result.stderr || result.stdout).trim().slice(0, 500))
  return result.stdout
}

function packedFiles(root) {
  const stdout = runNpm(['pack', '--dry-run', '--json', '--ignore-scripts'], root)
  let list
  try {
    const start = stdout.indexOf('[')
    const end = stdout.lastIndexOf(']')
    list = JSON.parse(stdout.slice(start, end + 1))
  } catch (error) { throw new Error('无法解析 npm pack --dry-run --json 输出：' + text(stdout).slice(0, 300)) }
  const files = Array.isArray(list) && list[0] && Array.isArray(list[0].files) ? list[0].files : []
  if (files.length === 0) throw new Error('npm pack 清单为空，拒绝安装运行态。')
  return files.map((entry) => entry.path)
}

function copyRelease(root, dest, filePaths) {
  mkdirSync(dest, { recursive: true })
  for (const rel of filePaths) {
    if (typeof rel !== 'string' || rel === '' || rel.split(/[\\/]/).includes('..')) throw new Error('非法包文件路径：' + String(rel))
    const src = join(root, rel)
    const target = join(dest, rel)
    mkdirSync(dirname(target), { recursive: true })
    copyFileSync(src, target)
    if (process.platform !== 'win32' && rel.startsWith('bin/')) chmodSync(target, 0o755)
  }
}

function expectedHash(root, filePaths) {
  const hash = createHash('sha256')
  for (const rel of filePaths.slice().sort()) {
    hash.update(rel + '\0')
    hash.update(readFileSync(join(root, rel)))
    hash.update('\0')
  }
  return hash.digest('hex')
}

function backupProfile(paths, oldDependency, oldLinkTarget) {
  const backupDir = join(paths.backups, 'profile-' + stamp() + '-' + String(process.pid))
  mkdirSync(backupDir, { recursive: true })
  if (existsSync(paths.profilePackage)) copyFileSync(paths.profilePackage, join(backupDir, 'package.json'))
  if (existsSync(paths.profileLock)) copyFileSync(paths.profileLock, join(backupDir, 'pnpm-lock.yaml'))
  writeFileSync(join(backupDir, 'previous.json'), JSON.stringify({ dependency: oldDependency, linkTarget: oldLinkTarget, profileDir: paths.profileDir }, null, 2) + '\n', 'utf8')
  return backupDir
}

function updateProfileFiles(paths, dependency, backupDir) {
  const beforePkg = readJson(paths.profilePackage)
  if (!beforePkg.dependencies || typeof beforePkg.dependencies['dsh-design-hub'] !== 'string') throw new Error('profile package.json 中没有 dsh-design-hub 依赖。')
  const rawPkg = readFileSync(paths.profilePackage, 'utf8')
  const pattern = /("dsh-design-hub"\s*:\s*")([^"]+)(")/
  if (!pattern.test(rawPkg)) throw new Error('无法在 profile package.json 中定位 dsh-design-hub 依赖行。')
  const nextRawPkg = rawPkg.replace(pattern, '$1' + dependency + '$3')
  const afterPkg = JSON.parse(nextRawPkg)
  const beforeCopy = JSON.parse(JSON.stringify(beforePkg)); const afterCopy = JSON.parse(JSON.stringify(afterPkg))
  beforeCopy.dependencies['dsh-design-hub'] = dependency
  if (JSON.stringify(beforeCopy) !== JSON.stringify(afterCopy)) throw new Error('profile package.json 更新校验失败（意外改动其他字段）。')
  writeFileSync(paths.profilePackage, nextRawPkg, 'utf8')

  if (existsSync(paths.profileLock)) {
    const rawLock = readFileSync(paths.profileLock, 'utf8')
    const lockPattern = /(^[ \t]+dsh-design-hub:\r?\n[ \t]+specifier: )([^\r\n]+)(\r?\n[ \t]+version: )([^\r\n]+)/m
    const matches = rawLock.match(new RegExp(lockPattern.source, 'gm')) || []
    if (matches.length !== 1) throw new Error('pnpm-lock.yaml 中 dsh-design-hub 条目数不是 1（' + String(matches.length) + '），拒绝继续。')
    const nextLock = rawLock.replace(lockPattern, '$1' + dependency + '$3' + dependency)
    writeFileSync(paths.profileLock, nextLock, 'utf8')
    if (!nextLock.includes('specifier: ' + dependency) || !nextLock.includes('version: ' + dependency)) throw new Error('pnpm-lock.yaml 更新校验失败。')
  }
  return backupDir
}

function restoreProfile(paths, backupDir, previous) {
  if (backupDir && existsSync(join(backupDir, 'package.json'))) copyFileSync(join(backupDir, 'package.json'), paths.profilePackage)
  if (backupDir && existsSync(join(backupDir, 'pnpm-lock.yaml')) && existsSync(paths.profileLock)) copyFileSync(join(backupDir, 'pnpm-lock.yaml'), paths.profileLock)
  if (previous.linkTarget !== null && previous.linkTarget !== undefined) switchDirLink(paths.profileLink, previous.linkTarget)
  else if (lstatSafe(paths.profileLink)) removeDirLink(paths.profileLink)
}

/**
 * Install the current checkout's package files into a stable versioned runtime
 * directory and switch the DSH profile link to installed/current.
 */
export function installRuntime(options = {}) {
  const root = resolve(options.root || REPO_ROOT)
  const paths = runtimePaths(options)
  const pkg = readJson(join(root, 'package.json'))
  const version = text(pkg.version)
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) throw new Error('package.json version 无效：' + version)
  if (!existsSync(join(root, 'index.js'))) throw new Error('安装源不是有效的 design-hub 包根目录：' + root)
  mkdirSync(paths.releases, { recursive: true })
  mkdirSync(paths.backups, { recursive: true })

  const filePaths = options.filePaths || packedFiles(root)
  const sourceHash = expectedHash(root, filePaths)
  const stageDir = join(paths.root, '.staging-' + version + '-' + String(process.pid) + '-' + Date.now())
  let releaseDir = null
  let reused = false
  try {
    copyRelease(root, stageDir, filePaths)
    const stagedPkg = readJson(join(stageDir, 'package.json'))
    if (stagedPkg.version !== version || stagedPkg.name !== pkg.name) throw new Error('staged 包元数据与源不一致。')
    // Idempotency: if the current release already has exactly this content
    // (even when it lives in a timestamped directory), reuse it instead of
    // creating another duplicate on every publish/status rerun.
    const currentTarget = linkTarget(paths.current)
    if (currentTarget !== null && existsSync(join(currentTarget, 'package.json'))) {
      try {
        const currentPkg = readJson(join(currentTarget, 'package.json'))
        if (currentPkg.name === pkg.name && currentPkg.version === version && expectedHash(currentTarget, filePaths) === sourceHash) {
          releaseDir = currentTarget; reused = true
          rmSync(stageDir, { recursive: true, force: true })
        }
      } catch (error) { /* fall through to versioned directory lookup */ }
    }
    if (releaseDir === null) {
      let baseDir = join(paths.releases, version)
      let matchedDir = null
      if (existsSync(baseDir)) {
        if (lstatSafe(baseDir) && isLinkLike(baseDir)) throw new Error('releases 下同名路径是符号链接，拒绝覆盖：' + baseDir)
        let existingHash = null
        try { existingHash = expectedHash(baseDir, filePaths) } catch (error) { existingHash = null }
        if (existingHash === sourceHash) matchedDir = baseDir
      }
      if (matchedDir === null) {
        const candidates = readdirSync(paths.releases).filter((name) => name.startsWith(version + '-')).sort()
        for (const name of candidates) {
          const candidate = join(paths.releases, name)
          if (!existsSync(join(candidate, 'package.json')) || isLinkLike(candidate)) continue
          try {
            const candidatePkg = readJson(join(candidate, 'package.json'))
            if (candidatePkg.name === pkg.name && candidatePkg.version === version && expectedHash(candidate, filePaths) === sourceHash) { matchedDir = candidate; break }
          } catch (error) { /* try next candidate */ }
        }
      }
      if (matchedDir !== null) {
        releaseDir = matchedDir; reused = true
        rmSync(stageDir, { recursive: true, force: true })
      } else {
        if (existsSync(baseDir)) baseDir = join(paths.releases, version + '-' + stamp() + '-' + String(process.pid))
        if (existsSync(baseDir)) throw new Error('发布目录已存在，拒绝覆盖：' + baseDir)
        renameSync(stageDir, baseDir); releaseDir = baseDir
      }
    }
    if (releaseDir === null || !existsSync(join(releaseDir, 'package.json'))) throw new Error('稳定发布目录创建失败。')
  } catch (error) {
    try { if (lstatSafe(stageDir)) rmSync(stageDir, { recursive: true, force: true }) } catch (cleanupError) { /* ignore */ }
    throw error
  }

  const previousCurrent = linkTarget(paths.current)
  const previousProfileDependency = existsSync(paths.profilePackage) ? (readJson(paths.profilePackage).dependencies || {})['dsh-design-hub'] : undefined
  const previousProfileLinkTarget = linkTarget(paths.profileLink)
  const dependency = dependencySpecifier(paths.current)
  let switchedCurrent = false
  let profileChanged = false
  let profileTouched = false
  let backupDir = null
  try {
    if (previousCurrent === null || resolve(previousCurrent) !== resolve(releaseDir)) {
      switchDirLink(paths.current, releaseDir); switchedCurrent = true
    }
    if (options.configureProfile !== false) {
      if (!existsSync(paths.profilePackage)) throw new Error('找不到 DSH profile：' + paths.profilePackage)
      const profileTarget = previousProfileLinkTarget === null ? null : resolve(previousProfileLinkTarget)
      const alreadyConfigured = previousProfileDependency === dependency && profileTarget !== null && resolve(stripLongPrefix(profileTarget)) === resolve(paths.current)
      if (!alreadyConfigured) {
        backupDir = backupProfile(paths, previousProfileDependency, previousProfileLinkTarget)
        profileTouched = true
        updateProfileFiles(paths, dependency, backupDir)
        switchDirLink(paths.profileLink, paths.current)
        profileChanged = true
        // Verify that the profile entry resolves to the newly installed stable release.
        const resolvedPkg = join(paths.profileLink, 'package.json')
        if (!existsSync(resolvedPkg) || readJson(resolvedPkg).version !== version) throw new Error('profile 链接校验失败：无法解析到已安装版本 ' + version)
        const realPkg = realpathSync(resolvedPkg).replace(/\\/g, '/').toLowerCase()
        const realExpected = realpathSync(join(releaseDir, 'package.json')).replace(/\\/g, '/').toLowerCase()
        if (realPkg !== realExpected) throw new Error('profile 链接校验失败：解析路径不是本次稳定版本目录。')
      }
    }
  } catch (error) {
    try { if (profileTouched) restoreProfile(paths, backupDir, { linkTarget: previousProfileLinkTarget }) } catch (restoreError) { /* best effort */ }
    try { if (switchedCurrent) { if (previousCurrent !== null) switchDirLink(paths.current, previousCurrent); else if (lstatSafe(paths.current)) removeDirLink(paths.current) } } catch (restoreCurrentError) { /* best effort */ }
    throw error
  }

  const state = existsSync(paths.state) ? (() => { try { return readJson(paths.state) } catch (error) { return {} } })() : {}
  const history = Array.isArray(state.history) ? state.history.slice(-19) : []
  const unchanged = switchedCurrent === false && profileChanged === false
  const entry = {
    timestamp: new Date().toISOString(),
    version,
    releaseDir,
    reused,
    sourceRoot: root,
    sourceHash,
    profileDir: paths.profileDir,
    profileChanged,
    backupDir,
    previousReleaseDir: previousCurrent,
    previousProfileDependency: previousProfileDependency === undefined ? null : previousProfileDependency,
    previousProfileLinkTarget: previousProfileLinkTarget === null ? null : previousProfileLinkTarget,
  }
  if (!unchanged) history.push(entry)
  const nextState = {
    schemaVersion: 1,
    currentRelease: releaseDir,
    currentLink: paths.current,
    version,
    installedAt: entry.timestamp,
    profileDependency: dependency,
    profileLinkTarget: paths.current,
    history,
  }
  writeFileSync(paths.state, JSON.stringify(nextState, null, 2) + '\n', 'utf8')
  return {
    ok: true,
    unchanged,
    version,
    releaseDir,
    currentLink: paths.current,
    profileDir: paths.profileDir,
    profileDependency: dependency,
    profileLinkTarget: paths.current,
    profileChanged,
    reused,
    backupDir,
    fileCount: filePaths.length,
    sourceHash,
  }
}

/** Inspect the current install-state, junctions and profile resolution without modifying anything. */
export function inspectRuntime(options = {}) {
  const paths = runtimePaths(options)
  const state = existsSync(paths.state) ? (() => { try { return readJson(paths.state) } catch (error) { return null } })() : null
  let profileDependency = null
  try { profileDependency = (readJson(paths.profilePackage).dependencies || {})['dsh-design-hub'] || null } catch (error) { /* ignore */ }
  let profilePackageVersion = null
  try { profilePackageVersion = readJson(join(paths.profileLink, 'package.json')).version || null } catch (error) { /* ignore */ }
  let profileRealPath = null
  try { profileRealPath = stripLongPrefix(realpathSync(paths.profileLink)) } catch (error) { /* ignore */ }
  return {
    runtimeRoot: paths.root,
    currentLink: paths.current,
    currentTarget: linkTarget(paths.current),
    stateVersion: state === null ? null : state.version || null,
    stateCurrentRelease: state === null ? null : state.currentRelease || null,
    historyCount: state !== null && Array.isArray(state.history) ? state.history.length : 0,
    profileDir: paths.profileDir,
    profileDependency,
    profileLinkTarget: linkTarget(paths.profileLink),
    profileRealPath,
    profilePackageVersion,
    profileIsStable:
      profileDependency === dependencySpecifier(paths.current) &&
      profileRealPath !== null && state !== null && state.currentRelease !== null &&
      resolve(profileRealPath).toLowerCase() === resolve(state.currentRelease).toLowerCase(),
  }
}

/** Roll back the most recent profile-changing install (or the latest re-point) and re-point `current`. */
export function rollbackRuntime(options = {}) {
  const paths = runtimePaths(options)
  if (!existsSync(paths.state)) throw new Error('没有安装状态文件，无法回滚：' + paths.state)
  const state = readJson(paths.state)
  const history = Array.isArray(state.history) ? state.history : []
  const last = history[history.length - 1]
  if (!last) throw new Error('没有可回滚的安装记录。')
  if (last.profileChanged) restoreProfile(paths, last.backupDir, { linkTarget: last.previousProfileLinkTarget })
  if (last.previousReleaseDir !== null && last.previousReleaseDir !== undefined && existsSync(last.previousReleaseDir)) {
    switchDirLink(paths.current, last.previousReleaseDir)
    state.currentRelease = last.previousReleaseDir
    state.version = readJson(join(last.previousReleaseDir, 'package.json')).version || state.version
  } else if (last.profileChanged) {
    // First migration rollback: leave releases on disk for inspection, remove the unused current link.
    if (lstatSafe(paths.current)) removeDirLink(paths.current)
    state.currentRelease = null
    state.version = null
  }
  state.history = history.slice(0, -1)
  state.lastRollbackAt = new Date().toISOString()
  state.lastRollbackVersion = last.version
  writeFileSync(paths.state, JSON.stringify(state, null, 2) + '\n', 'utf8')
  return { ok: true, rolledBackFrom: last.version, releaseDir: state.currentRelease, profileRestored: last.profileChanged === true, backupDir: last.backupDir || null, historyRemaining: state.history.length }
}

export { REPO_ROOT, linkTarget, switchDirLink, isLinkLike }
