/**
 * Model / LoRA registry for generated design assets.
 *
 * Metadata only: hashes files in place and never copies model weights.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { basename, extname, isAbsolute, join, resolve } from 'node:path'

const MODEL_EXT = new Set(['.safetensors', '.ckpt', '.pt', '.pth', '.bin', '.gguf', '.onnx'])
const MODEL_TYPES = ['checkpoint', 'lora', 'vae', 'controlnet', 'ipadapter', 'clip', 'unet', 'other']

function indexPath(projectDir) {
  return join(resolve(projectDir), '.design-hub', 'models', 'index.json')
}

function readIndex(projectDir) {
  try {
    const value = JSON.parse(readFileSync(indexPath(projectDir), 'utf8'))
    return Array.isArray(value.models) ? value : { version: 1, models: [] }
  } catch (error) {
    return { version: 1, models: [] }
  }
}

function writeIndex(projectDir, value) {
  const path = indexPath(projectDir)
  mkdirSync(join(resolve(projectDir), '.design-hub', 'models'), { recursive: true })
  writeFileSync(path, JSON.stringify({ version: 1, updatedAt: new Date().toISOString(), models: value.models }, null, 2) + '\n', 'utf8')
  return path
}

function hashFile(path) {
  const hash = createHash('sha256')
  hash.update(readFileSync(path))
  return hash.digest('hex')
}

export function registerModel(projectDir, input = {}) {
  const path = typeof input.path === 'string' ? (isAbsolute(input.path) ? input.path : resolve(projectDir, input.path)) : ''
  if (path === '' || !existsSync(path)) return { ok: false, error: '模型文件不存在：' + path }
  const info = statSync(path)
  if (!info.isFile()) return { ok: false, error: '不是文件：' + path }
  const hash = hashFile(path)
  const index = readIndex(projectDir)
  const entry = {
    id: 'mdl-' + hash.slice(0, 12),
    name: typeof input.name === 'string' && input.name.trim() !== '' ? input.name.trim() : basename(path),
    path,
    type: MODEL_TYPES.includes(input.type) ? input.type : 'other',
    baseModel: typeof input.baseModel === 'string' ? input.baseModel.slice(0, 80) : '',
    hash,
    bytes: info.size,
    triggerWords: Array.isArray(input.triggerWords) ? input.triggerWords.map((word) => String(word).slice(0, 120)).slice(0, 30) : [],
    preview: typeof input.preview === 'string' ? input.preview.slice(0, 500) : '',
    license: typeof input.license === 'string' ? input.license.slice(0, 200) : '',
    notes: typeof input.notes === 'string' ? input.notes.slice(0, 1000) : '',
    registeredAt: new Date().toISOString(),
  }
  const existing = index.models.findIndex((model) => model.hash === entry.hash || model.path === entry.path)
  if (existing >= 0) index.models[existing] = { ...index.models[existing], ...entry, id: index.models[existing].id }
  else index.models.push(entry)
  writeIndex(projectDir, index)
  return { ok: true, model: existing >= 0 ? index.models[existing] : entry }
}

export function listModels(projectDir, filter = {}) {
  const index = readIndex(projectDir)
  let models = index.models.slice()
  if (typeof filter.type === 'string' && filter.type !== '') models = models.filter((model) => model.type === filter.type)
  if (typeof filter.baseModel === 'string' && filter.baseModel !== '') models = models.filter((model) => model.baseModel === filter.baseModel)
  if (typeof filter.q === 'string' && filter.q.trim() !== '') {
    const q = filter.q.trim().toLowerCase()
    models = models.filter((model) => String(model.name).toLowerCase().includes(q) || String(model.baseModel).toLowerCase().includes(q) || model.triggerWords.some((word) => word.toLowerCase().includes(q)))
  }
  models = models.map((model) => ({ ...model, missing: !existsSync(model.path) }))
  return { ok: true, models, missing: models.filter((model) => model.missing).length }
}

export function scanModels(projectDir, options = {}) {
  const roots = Array.isArray(options.roots) && options.roots.length > 0 ? options.roots : [join(projectDir, '.design-hub', 'models'), join(projectDir, 'models')]
  const found = []
  const walk = (dir) => {
    if (!existsSync(dir)) return
    for (const name of readdirSync(dir)) {
      const path = join(dir, name)
      let info
      try { info = statSync(path) } catch (error) { continue }
      if (info.isDirectory()) walk(path)
      else if (MODEL_EXT.has(extname(name).toLowerCase()) && found.length < 500) found.push(path)
    }
  }
  for (const root of roots) walk(resolve(projectDir, root))
  return { ok: true, paths: found }
}
