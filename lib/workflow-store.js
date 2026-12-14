/** Named ComfyUI API workflow revisions under .design-hub/workbench/workflows. */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { randomUUID } from 'node:crypto'

function dir(projectDir) {
  return join(resolve(projectDir), '.design-hub', 'workbench', 'workflows')
}

function pathFor(projectDir, id) {
  const safe = /^wf-[a-z0-9]{6,40}$/.test(String(id || '')) ? String(id) : ''
  return safe === '' ? '' : join(dir(projectDir), safe + '.json')
}

function read(projectDir, id) {
  const path = pathFor(projectDir, id)
  if (path === '' || !existsSync(path)) return undefined
  try { return JSON.parse(readFileSync(path, 'utf8')) } catch (error) { return undefined }
}

function write(projectDir, store) {
  mkdirSync(dir(projectDir), { recursive: true })
  const path = pathFor(projectDir, store.id)
  writeFileSync(path, JSON.stringify(store, null, 2) + '\n', 'utf8')
  return { ok: true, path, workflow: store }
}

export function saveWorkflow(projectDir, input = {}) {
  if (input.workflow === null || typeof input.workflow !== 'object' || Array.isArray(input.workflow)) return { ok: false, error: 'workflow 必须是 API 格式对象。' }
  const existing = typeof input.id === 'string' && input.id !== '' ? read(projectDir, input.id) : undefined
  const now = new Date().toISOString()
  const store = existing !== undefined ? existing : { id: 'wf-' + randomUUID().replace(/-/g, '').slice(0, 10), title: String(input.title || 'ComfyUI workflow').slice(0, 160), createdAt: now, revisions: [] }
  if (typeof input.title === 'string' && input.title.trim() !== '') store.title = input.title.trim().slice(0, 160)
  const revision = (Array.isArray(store.revisions) ? store.revisions.reduce((max, entry) => Math.max(max, Number(entry.revision) || 0), 0) : 0) + 1
  store.revisions = Array.isArray(store.revisions) ? store.revisions : []
  store.revisions.push({ revision, createdAt: now, note: String(input.note || '').slice(0, 500), workflow: input.workflow })
  store.updatedAt = now
  return write(projectDir, store)
}

export function listWorkflows(projectDir) {
  if (!existsSync(dir(projectDir))) return { ok: true, workflows: [] }
  const workflows = []
  for (const name of readdirSync(dir(projectDir))) {
    if (!/^wf-[a-z0-9]{6,40}\.json$/.test(name)) continue
    try {
      const store = JSON.parse(readFileSync(join(dir(projectDir), name), 'utf8'))
      workflows.push({ id: store.id, title: store.title, revisions: Array.isArray(store.revisions) ? store.revisions.length : 0, updatedAt: store.updatedAt })
    } catch (error) { /* ignore */ }
  }
  workflows.sort((left, right) => String(right.updatedAt).localeCompare(String(left.updatedAt)))
  return { ok: true, workflows }
}

export function getWorkflow(projectDir, id, revision) {
  const store = read(projectDir, id)
  if (store === undefined) return { ok: false, error: '工作流不存在：' + String(id || '') }
  const target = Array.isArray(store.revisions) ? store.revisions.find((entry) => Number(entry.revision) === Number(revision || store.revisions.length)) : undefined
  return { ok: true, id: store.id, title: store.title, revisions: store.revisions.map((entry) => ({ revision: entry.revision, createdAt: entry.createdAt, note: entry.note })), workflow: target ? target.workflow : undefined }
}

export function restoreWorkflow(projectDir, id, revision) {
  const found = getWorkflow(projectDir, id, revision)
  if (found.ok !== true || found.workflow === undefined) return { ok: false, error: '修订不存在。' }
  const saved = saveWorkflow(projectDir, { id, title: found.title, workflow: found.workflow, note: 'restore r' + String(revision) })
  return { ...saved, restoredFrom: Number(revision) }
}

export function instantiateTemplate(template, bindings = {}) {
  if (template === null || typeof template !== 'object') return { ok: false, error: 'template 必须是对象。' }
  const replace = (value) => {
    if (typeof value === 'string') {
      return value.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (match, key) => {
        const found = key.split('.').reduce((current, part) => current !== null && typeof current === 'object' ? current[part] : undefined, bindings)
        return found === undefined ? match : String(found)
      })
    }
    if (Array.isArray(value)) return value.map(replace)
    if (value !== null && typeof value === 'object') {
      const out = {}
      for (const [key, entry] of Object.entries(value)) out[key] = replace(entry)
      return out
    }
    return value
  }
  return { ok: true, workflow: replace(template), bindings }
}
