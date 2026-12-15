/**
 * Runtime install tests: versioned copy from npm pack list, stable `current`
 * junction, profile dependency/lock/link migration, never overwrite a release,
 * idempotent re-install, status inspection, and rollback (new release + first
 * migration). Uses only temporary fixture directories; never touches the real DSH profile.
 */
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { installRuntime, inspectRuntime, rollbackRuntime, runtimePaths, switchDirLink } from '../scripts/runtime-install.mjs'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}
const tmp = mkdtempSync(join(tmpdir(), 'dsh-design-hub-runtime-test-'))
try {
  const source = join(tmp, 'dev-repo')
  const runtimeRoot = join(tmp, 'installed')
  const profileDir = join(tmp, 'profile')
  const oldDev = join(tmp, 'old-dev-link')
  mkdirSync(join(source, 'lib'), { recursive: true })
  mkdirSync(join(source, 'bin'), { recursive: true })
  writeFileSync(join(source, 'package.json'), JSON.stringify({ name: 'dsh-design-hub', version: '9.9.9', files: ['index.js', 'lib/*.js', 'bin/design-hub.mjs'] }, null, 2) + '\n')
  writeFileSync(join(source, 'index.js'), "export const VALUE = 'runtime-a'\n")
  writeFileSync(join(source, 'lib', 'tool.js'), "export const TOOL = 'a'\n")
  writeFileSync(join(source, 'bin', 'design-hub.mjs'), "#!/usr/bin/env node\nconsole.log('a')\n")
  writeFileSync(join(source, 'not-packed.txt'), 'should not be copied\n')
  mkdirSync(oldDev, { recursive: true })
  writeFileSync(join(oldDev, 'package.json'), JSON.stringify({ name: 'dsh-design-hub', version: '1.0.0' }) + '\n')
  mkdirSync(join(profileDir, 'node_modules'), { recursive: true })
  const oldDependency = 'link:' + oldDev.replace(/\\/g, '/')
  const profilePkg = { name: 'dsh-profile-desktop', private: true, dependencies: { 'other-plugin': 'link:D:/other/plugin', 'dsh-design-hub': oldDependency } }
  writeFileSync(join(profileDir, 'package.json'), JSON.stringify(profilePkg, null, 2) + '\n')
  const oldLock = "lockfileVersion: '9.0'\n\nimporters:\n\n  .:\n    dependencies:\n      dsh-design-hub:\n        specifier: " + oldDependency + '\n        version: ' + oldDependency + '\n      dsh-other:\n        specifier: link:D:/other/plugin\n        version: link:D:/other/plugin\n'
  writeFileSync(join(profileDir, 'pnpm-lock.yaml'), oldLock)
  switchDirLink(join(profileDir, 'node_modules', 'dsh-design-hub'), oldDev)
  const paths = runtimePaths({ runtimeRoot, profileDir, env: {} })
  check('fixture profile uses old dev link', inspectRuntime({ runtimeRoot, profileDir, env: {} }).profileIsStable === false && inspectRuntime({ runtimeRoot, profileDir, env: {} }).profilePackageVersion === '1.0.0')

  // First install: profile migrated from dev link → installed/current.
  const first = installRuntime({ root: source, runtimeRoot, profileDir, env: {} })
  check('first install ok', first.ok === true && first.unchanged === false && first.version === '9.9.9' && first.profileChanged === true && first.reused === false)
  const expectedDep = 'link:' + join(runtimeRoot, 'current').replace(/\\/g, '/')
  check('first release directory', first.releaseDir === join(runtimeRoot, 'releases', '9.9.9') && existsSync(join(first.releaseDir, 'index.js')) && existsSync(join(first.releaseDir, 'lib', 'tool.js')) && existsSync(join(first.releaseDir, 'bin', 'design-hub.mjs')))
  check('not-packed file excluded', !existsSync(join(first.releaseDir, 'not-packed.txt')))
  check('current junction points release', existsSync(paths.current) && lstatSync(paths.current).isSymbolicLink() && resolve(readlinkSync(paths.current).replace(/^\\\\\?\\/, '')) === resolve(first.releaseDir))
  const pkgAfter = JSON.parse(readFileSync(paths.profilePackage, 'utf8'))
  check('profile dependency updated only', pkgAfter.dependencies['dsh-design-hub'] === expectedDep && pkgAfter.dependencies['other-plugin'] === 'link:D:/other/plugin' && first.profileDependency === expectedDep)
  const lockAfter = readFileSync(paths.profileLock, 'utf8')
  check('profile lock updated only design-hub', lockAfter.includes('specifier: ' + expectedDep) && lockAfter.includes('version: ' + expectedDep) && lockAfter.includes('dsh-other:') && !lockAfter.includes(oldDependency))
  check('profile link resolves installed release', lstatSync(paths.profileLink).isSymbolicLink() && JSON.parse(readFileSync(join(paths.profileLink, 'package.json'), 'utf8')).version === '9.9.9')
  check('backup created', first.backupDir !== null && existsSync(join(first.backupDir, 'package.json')) && existsSync(join(first.backupDir, 'pnpm-lock.yaml')) && existsSync(join(first.backupDir, 'previous.json')))
  const status1 = inspectRuntime({ runtimeRoot, profileDir, env: {} })
  check('status after first install', status1.profileIsStable === true && status1.profilePackageVersion === '9.9.9' && status1.stateVersion === '9.9.9' && status1.historyCount === 1 && resolve(status1.profileRealPath) === resolve(first.releaseDir) && status1.profileDependency === expectedDep)
  check('state file exists fields', existsSync(paths.state) && JSON.parse(readFileSync(paths.state, 'utf8')).currentRelease === first.releaseDir)

  // Identical re-install is idempotent: reused release, no profile rewrite, no new history.
  const backupBytesBefore = readFileSync(join(first.backupDir, 'package.json'), 'utf8')
  const again = installRuntime({ root: source, runtimeRoot, profileDir, env: {} })
  check('idempotent install', again.ok === true && again.unchanged === true && again.profileChanged === false && again.reused === true && again.releaseDir === first.releaseDir)
  check('idempotent keeps history and backup', inspectRuntime({ runtimeRoot, profileDir, env: {} }).historyCount === 1 && readFileSync(join(first.backupDir, 'package.json'), 'utf8') === backupBytesBefore)

  // Changed content with the same version must never overwrite the live release.
  writeFileSync(join(source, 'index.js'), "export const VALUE = 'runtime-b'\n")
  const second = installRuntime({ root: source, runtimeRoot, profileDir, env: {} })
  check('new content gets a new release dir', second.ok === true && second.unchanged === false && second.profileChanged === false && second.reused === false && second.releaseDir !== first.releaseDir && second.releaseDir.startsWith(join(runtimeRoot, 'releases', '9.9.9-')))
  check('old release preserved', readFileSync(join(first.releaseDir, 'index.js'), 'utf8').includes('runtime-a') && readFileSync(join(second.releaseDir, 'index.js'), 'utf8').includes('runtime-b'))
  check('current switched to new release', resolve(readlinkSync(paths.current).replace(/^\\\\\?\\/, '')) === resolve(second.releaseDir) && inspectRuntime({ runtimeRoot, profileDir, env: {} }).profilePackageVersion === '9.9.9' && inspectRuntime({ runtimeRoot, profileDir, env: {} }).historyCount === 2)
  check('profile link still stable current', readFileSync(paths.profilePackage, 'utf8').includes(expectedDep) && inspectRuntime({ runtimeRoot, profileDir, env: {} }).profileIsStable === true)

  // Re-running after a timestamped release must reuse that release, not create a duplicate directory.
  const releasesBefore = readdirSync(join(runtimeRoot, 'releases')).length
  const third = installRuntime({ root: source, runtimeRoot, profileDir, env: {} })
  check('timestamped release idempotent reuse', third.ok === true && third.unchanged === true && third.reused === true && third.releaseDir === second.releaseDir && third.profileChanged === false)
  check('no duplicate release directory on rerun', readdirSync(join(runtimeRoot, 'releases')).length === releasesBefore && inspectRuntime({ runtimeRoot, profileDir, env: {} }).historyCount === 2)

  // Rollback one step: current goes back to first release, profile stays stable.
  const back1 = rollbackRuntime({ runtimeRoot, profileDir, env: {} })
  check('rollback to previous release', back1.ok === true && back1.releaseDir === first.releaseDir && back1.profileRestored === false && resolve(readlinkSync(paths.current).replace(/^\\\\\?\\/, '')) === resolve(first.releaseDir) && resolve(inspectRuntime({ runtimeRoot, profileDir, env: {} }).profileRealPath) === resolve(first.releaseDir) && inspectRuntime({ runtimeRoot, profileDir, env: {} }).historyCount === 1)

  // Rollback the first migration: original dev dependency, lock, and link restored.
  const back2 = rollbackRuntime({ runtimeRoot, profileDir, env: {} })
  check('rollback first migration result', back2.ok === true && back2.releaseDir === null && back2.profileRestored === true && back2.historyRemaining === 0)
  check('rollback restores package.json & lock bytes', readFileSync(paths.profilePackage, 'utf8') === JSON.stringify(profilePkg, null, 2) + '\n' && readFileSync(paths.profileLock, 'utf8') === oldLock)
  check('rollback restores old profile link', resolve(readlinkSync(paths.profileLink).replace(/^\\\\\?\\/, '')) === resolve(oldDev) && JSON.parse(readFileSync(join(paths.profileLink, 'package.json'), 'utf8')).version === '1.0.0')
  check('rollback removes current junction only', existsSync(paths.current) === false && existsSync(first.releaseDir) && existsSync(second.releaseDir) && inspectRuntime({ runtimeRoot, profileDir, env: {} }).profileIsStable === false)

  // Safety: a real directory is never removed by switchDirLink.
  mkdirSync(join(tmp, 'real-dir'), { recursive: true })
  let refused = false
  try { switchDirLink(join(tmp, 'real-dir'), first.releaseDir) } catch (error) { refused = error.message.includes('拒绝替换') }
  check('refuses to replace a real directory', refused)
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
console.log('design-hub runtime install: ' + String(checks) + ' checks passed')
