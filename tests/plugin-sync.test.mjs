import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { scanProfile, syncProfileRegistry, syncPluginBoard } from '../lib/plugin-sync.js'
import { registrySummary } from '../lib/plugin-registry.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

function file(path, content) {
  mkdirSync(join(path, '..'), { recursive: true })
  writeFileSync(path, content)
}

const dir = mkdtempSync(join(tmpdir(), 'design-plugin-sync-'))
try {
  const plugin = join(dir, 'demo-plugin')
  file(join(plugin, 'package.json'), JSON.stringify({ name: '@local/demo-plugin', version: '1.2.3', description: 'Unity demo design plugin' }))
  file(join(plugin, 'index.js'), "const tool = { name: 'demo_tool', description: 'x' }\n")
  file(join(plugin, 'lib', 'skill.js'), "export const DEMO_SKILL_NAME = 'demo-skill'\n")
  const profile = join(dir, 'profile', 'package.json')
  file(profile, JSON.stringify({ dependencies: { '@local/demo-plugin': 'link:' + plugin, '@local/plugin-reloader': 'link:' + plugin }, dsh: { profile: { bundles: ['@local/demo-plugin'] } } }))
  const scanned = scanProfile(profile)
  check('scan profile', scanned.ok === true && scanned.packages.length === 1 && scanned.packages[0].tools.includes('demo_tool'))
  check('scan dev excluded', scanned.excluded.includes('@local/plugin-reloader'))
  check('scan skills', scanned.packages[0].skills.includes('demo-skill'))
  const synced = syncProfileRegistry(profile, [])
  check('sync add', synced.ok === true && synced.added.includes('demo-plugin'))
  check('sync layer', synced.registry.find((entry) => entry.id === 'demo-plugin').layer === 'design-delivery')
  const boards = []
  const hub = {
    boards: {
      list() { return { boards } },
      save(board) { boards[0] = board; return { board } },
      create(input) { boards.push(input); return { board: input } },
    },
  }
  const createdBoard = syncPluginBoard(hub, dir, synced.registry)
  check('sync pending hidden', createdBoard.ok === true && createdBoard.mode === 'created' && createdBoard.nodes === 0)
  check('sync pending state', synced.registry.find((entry) => entry.id === 'demo-plugin').status === 'pending')
  const approved = synced.registry.map((entry) => entry.id === 'demo-plugin' ? Object.assign({}, entry, { status: 'approved' }) : entry)
  const summary = registrySummary(approved)
  check('layer summary derived from records', summary.layers['design-delivery'].plugins.includes('demo-plugin') && summary.counts.tools === approved.reduce((sum, entry) => sum + entry.tools.length, 0))
  const approvedBoard = syncPluginBoard(hub, dir, approved)
  check('sync approve node', approvedBoard.ok === true && approvedBoard.mode === 'updated' && approvedBoard.nodes === 1)
  file(profile, JSON.stringify({ dependencies: {}, dsh: { profile: { bundles: [] } } }))
  const removed = syncProfileRegistry(profile, synced.registry)
  check('sync remove', removed.removed.includes('demo-plugin') && removed.registry.find((entry) => entry.id === 'demo-plugin').installed === false)
  const removedBoard = syncPluginBoard(hub, dir, removed.registry)
  check('sync board remove', removedBoard.ok === true && removedBoard.mode === 'updated' && removedBoard.nodes === 0)
  console.log('design-hub plugin sync: ' + String(checks) + ' checks passed')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
