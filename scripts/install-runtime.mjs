#!/usr/bin/env node
/**
 * Stable runtime installer CLI for Design Hub.
 *
 *   node scripts/install-runtime.mjs install    # 发布包文件 → ~/.dsh/design-hub/installed/releases/<version>；切换 current 与 DSH profile
 *   node scripts/install-runtime.mjs status     # 只读查看当前稳定版本、链接与 profile 解析
 *   node scripts/install-runtime.mjs rollback   # 恢复最近一次安装前的 profile/链接
 */
import { appendFileSync, mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { installRuntime, inspectRuntime, rollbackRuntime } from './runtime-install.mjs'

const command = process.argv[2] || 'status'
function audit(entry) {
  try {
    const dir = join(homedir(), '.dsh', 'design-hub')
    mkdirSync(dir, { recursive: true })
    appendFileSync(join(dir, 'upgrade-log.jsonl'), JSON.stringify(entry) + '\n', 'utf8')
  } catch (error) { /* best effort */ }
}
try {
  if (command === 'install') {
    const result = installRuntime()
    audit({ timestamp: new Date().toISOString(), event: 'runtime-install', ...result })
    process.stdout.write(JSON.stringify(result, null, 2) + '\n')
  } else if (command === 'status') {
    process.stdout.write(JSON.stringify(inspectRuntime(), null, 2) + '\n')
  } else if (command === 'rollback') {
    const result = rollbackRuntime()
    audit({ timestamp: new Date().toISOString(), event: 'runtime-rollback', ...result })
    process.stdout.write(JSON.stringify(result, null, 2) + '\n')
  } else {
    process.stderr.write('用法：node scripts/install-runtime.mjs install|status|rollback\n')
    process.exitCode = 1
  }
} catch (error) {
  process.stderr.write('install-runtime: ' + String(error && error.message ? error.message : error) + '\n')
  process.exitCode = 1
}
