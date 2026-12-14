/**
 * Small, explicit project snapshots for Design Hub state.
 *
 * Only .design-hub metadata is captured. Generated assets and model files are
 * never copied; they remain content-addressed or external.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { dirname, join, relative, resolve, sep } from 'node:path'

const MAX_FILES = 400
const MAX_BYTES = 2 * 1024 * 1024
const ALLOWED = [
  /^workbench[\\/]manifest\.json$/,
  /^context\.json$/,
  /^plugin-registry\.json$/,
  /^asset-refs\.json$/,
  /^run-policy\.json$/,
  /^workbench[\\/]locks[\\/][^\\/]+\.json$/,
  /^workbench[\\/]workflows[\\/][^\\/]+\.json$/,
  /^prototypes\.json$/,
  /^gate[\\/][^\\/]+\.json$/,
]

function snapshotRoot(projectDir) {
  return join(resolve(projectDir), '.design-hub', 'snapshots')
}

function walk(root) {
  const files = []
  if (!existsSync(root)) return files
  for (const name of readdirSync(root)) {
    const path = join(root, name)
    let info
    try { info = statSync(path) } catch (error) { continue }
    if (info.isDirectory()) files.push(...walk(path))
    else files.push(path)
  }
  return files
}

function rel(projectDir, path) {
  return relative(resolve(projectDir, '.design-hub'), path).split(sep).join('/')
}

export function createSnapshot(projectDir, options = {}) {
  const root = snapshotRoot(projectDir)
  const id = 'snap-' + randomUUID().slice(0, 8)
  const dir = join(root, id)
  mkdirSync(dir, { recursive: true })
  const base = resolve(projectDir, '.design-hub')
  const files = []
  let bytes = 0
  for (const path of walk(base)) {
    const name = rel(projectDir, path)
    if (!ALLOWED.some((re) => re.test(name))) continue
    const info = statSync(path)
    if (!info.isFile() || info.size > MAX_BYTES || files.length >= MAX_FILES) continue
    const target = join(dir, name)
    mkdirSync(dirname(target), { recursive: true })
    copyFileSync(path, target)
    files.push({ name, bytes: info.size })
    bytes += info.size
  }
  const manifest = {
    id,
    label: typeof options.label === 'string' && options.label.trim() !== '' ? options.label.trim().slice(0, 120) : 'Design Hub snapshot',
    createdAt: new Date().toISOString(),
    files,
    bytes,
  }
  writeFileSync(join(dir, 'snapshot.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8')
  return { ok: true, snapshot: manifest, path: dir }
}

export function listSnapshots(projectDir) {
  const root = snapshotRoot(projectDir)
  if (!existsSync(root)) return { ok: true, snapshots: [] }
  const snapshots = []
  for (const name of readdirSync(root)) {
    try {
      const manifest = JSON.parse(readFileSync(join(root, name, 'snapshot.json'), 'utf8'))
      snapshots.push(manifest)
    } catch (error) { /* ignore incomplete snapshots */ }
  }
  snapshots.sort((left, right) => String(right.createdAt).localeCompare(String(left.createdAt)))
  return { ok: true, snapshots }
}

export function restoreSnapshot(projectDir, id) {
  const root = snapshotRoot(projectDir)
  const dir = join(root, String(id || ''))
  const manifestPath = join(dir, 'snapshot.json')
  if (!existsSync(manifestPath)) return { ok: false, error: '未知快照：' + String(id || '') }
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  const backup = createSnapshot(projectDir, { label: 'before-restore-' + String(id || '') })
  const restored = []
  for (const file of Array.isArray(manifest.files) ? manifest.files : []) {
    const source = join(dir, file.name)
    const target = join(resolve(projectDir, '.design-hub'), file.name)
    if (!existsSync(source)) continue
    mkdirSync(dirname(target), { recursive: true })
    copyFileSync(source, target)
    restored.push(file.name)
  }
  return { ok: true, restored, backup: backup.snapshot, snapshot: manifest }
}
