/**
 * Artifact / Run index — the host-only "workbench memory" layer.
 *
 * It indexes design outputs and generation runs without owning a preview
 * renderer: images/HTML/PDF still open through the shipped right-sidebar
 * document preview, and `present` still creates the deliverable cards.
 *
 * Storage is a single inspectable manifest per workspace:
 *   <workspace>/.design-hub/workbench/manifest.json
 */
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from 'node:path'

export const WORKBENCH_VERSION = 1
export const WORKBENCH_RELATIVE = '.design-hub/workbench/manifest.json'
export const ARTIFACT_KINDS = ['image', 'video', 'html', 'pdf', 'code', 'tokens', 'doc', 'model', 'other']
export const ARTIFACT_STATUSES = ['draft', 'candidate', 'approved', 'rejected', 'archived']
export const RUN_STATUSES = ['queued', 'running', 'succeeded', 'failed', 'cancelled']
export const RUN_TERMINAL = new Set(['succeeded', 'failed', 'cancelled'])

const KIND_BY_EXT = {
  '.png': 'image', '.jpg': 'image', '.jpeg': 'image', '.webp': 'image', '.gif': 'image', '.avif': 'image', '.svg': 'image',
  '.mp4': 'video', '.webm': 'video', '.mov': 'video', '.mkv': 'video',
  '.html': 'html', '.htm': 'html',
  '.mp4': 'video', '.mov': 'video', '.m4v': 'video', '.webm': 'video', '.ogv': 'video',
  '.pdf': 'pdf',
  '.css': 'code', '.js': 'code', '.mjs': 'code', '.ts': 'code', '.tsx': 'code', '.jsx': 'code', '.vue': 'code', '.svelte': 'code',
  '.json': 'tokens', '.tokens': 'tokens', '.dtcg': 'tokens',
  '.md': 'doc', '.mdx': 'doc', '.txt': 'doc', '.docx': 'doc', '.pptx': 'doc',
  '.glb': 'model', '.gltf': 'model', '.obj': 'model', '.stl': 'model', '.fbx': 'model', '.usdz': 'model', '.blend': 'model',
}

const MIME_BY_EXT = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif', '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
  '.html': 'text/html', '.htm': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.pdf': 'application/pdf', '.json': 'application/json', '.md': 'text/markdown', '.txt': 'text/plain',
  '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.m4v': 'video/x-m4v', '.webm': 'video/webm', '.ogv': 'video/ogg',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.obj': 'model/obj', '.stl': 'model/stl', '.fbx': 'application/octet-stream', '.usdz': 'model/vnd.usdz+zip', '.blend': 'application/octet-stream',
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function text(value, max = 4000) {
  return typeof value === 'string' ? value.slice(0, max) : ''
}

function normalizeProjectDir(projectDir) {
  return resolve(typeof projectDir === 'string' && projectDir.trim() !== '' ? projectDir : process.cwd())
}

export function workbenchPath(projectDir) {
  return join(normalizeProjectDir(projectDir), '.design-hub', 'workbench', 'manifest.json')
}

export function emptyManifest() {
  return { version: WORKBENCH_VERSION, updatedAt: '', artifacts: [], runs: [] }
}

function normalizeManifest(raw) {
  if (!isObject(raw)) return emptyManifest()
  return {
    version: WORKBENCH_VERSION,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : '',
    artifacts: Array.isArray(raw.artifacts) ? raw.artifacts.filter(isObject) : [],
    runs: Array.isArray(raw.runs) ? raw.runs.filter(isObject) : [],
  }
}

export function readWorkbench(projectDir) {
  const path = workbenchPath(projectDir)
  try {
    const parsed = JSON.parse(readFileSync(path, 'utf8'))
    return { exists: true, path, manifest: normalizeManifest(parsed) }
  } catch (error) {
    if (error !== null && error !== undefined && error.code === 'ENOENT') {
      return { exists: false, path, manifest: emptyManifest() }
    }
    return { exists: false, path, manifest: emptyManifest(), error: String(error && error.message ? error.message : error) }
  }
}

export function writeWorkbench(projectDir, manifest) {
  const path = workbenchPath(projectDir)
  const normalized = normalizeManifest(manifest)
  normalized.updatedAt = new Date().toISOString()
  mkdirSync(dirname(path), { recursive: true })
  const temp = path + '.tmp-' + String(process.pid)
  writeFileSync(temp, JSON.stringify(normalized, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 })
  renameSync(temp, path)
  return { path, manifest: normalized }
}

function inferKind(path) {
  return KIND_BY_EXT[extname(path).toLowerCase()] || 'other'
}

function inferMime(path) {
  return MIME_BY_EXT[extname(path).toLowerCase()] || ''
}

function fileEntry(projectDir, value) {
  const source = typeof value === 'string' ? { path: value } : value
  if (!isObject(source) || typeof source.path !== 'string' || source.path.trim() === '') return undefined
  const absolute = isAbsolute(source.path) ? resolve(source.path) : resolve(projectDir, source.path)
  const rel = relative(projectDir, absolute)
  const entry = {
    path: absolute,
    relativePath: rel !== '' && !rel.startsWith('..') && !isAbsolute(rel) ? rel.replace(/\\/g, '/') : '',
    mime: typeof source.mime === 'string' && source.mime !== '' ? source.mime : inferMime(absolute),
  }
  if (existsSync(absolute)) {
    try {
      const stat = statSync(absolute)
      entry.bytes = stat.size
      entry.exists = true
    } catch (error) {
      entry.exists = false
    }
  } else {
    entry.exists = false
  }
  for (const key of ['width', 'height']) {
    if (Number.isFinite(source[key]) && source[key] > 0) entry[key] = Math.round(source[key])
  }
  return entry
}

function sanitizeLineage(lineage) {
  if (!isObject(lineage)) return {}
  const output = {}
  for (const key of ['prompt', 'negativePrompt', 'seed', 'model', 'workflow', 'workflowHash', 'engine', 'params']) {
    if (lineage[key] === undefined || lineage[key] === null) continue
    if (key === 'params' && isObject(lineage[key])) output[key] = lineage[key]
    else if (typeof lineage[key] === 'number' || typeof lineage[key] === 'boolean') output[key] = String(lineage[key])
    else output[key] = text(lineage[key], 4000)
  }
  return output
}

function sanitizeDesign(design) {
  if (!isObject(design)) return {}
  const output = {}
  for (const key of ['systemId', 'decisionId', 'pageSpecId', 'tokens']) {
    if (design[key] === undefined || design[key] === null) continue
    output[key] = key === 'tokens' && isObject(design[key]) ? design[key] : text(design[key], 2000)
  }
  if (isObject(design.engineering)) {
    output.engineering = {}
    for (const key of ['domain', 'target', 'kind', 'action', 'reportPath']) {
      if (typeof design.engineering[key] === 'string' && design.engineering[key] !== '') output.engineering[key] = design.engineering[key].slice(0, 4000)
    }
  }
  if (isObject(design.video)) {
    output.video = {}
    for (const key of ['target', 'reportKind', 'seriesId']) {
      if (typeof design.video[key] === 'string' && design.video[key] !== '') output.video[key] = design.video[key].slice(0, 4000)
    }
  }
  return output
}

function sanitizeTags(tags) {
  if (!Array.isArray(tags)) return []
  return Array.from(new Set(tags.filter((tag) => typeof tag === 'string' && tag.trim() !== '').map((tag) => tag.trim().slice(0, 40)))).slice(0, 20)
}

function sanitizePrint(print) {
  if (!isObject(print)) return {}
  const output = {}
  for (const key of ['formatId', 'usage', 'colorSpace', 'icc']) {
    if (typeof print[key] === 'string' && print[key] !== '') output[key] = print[key].slice(0, 80)
  }
  for (const key of ['widthMm', 'heightMm', 'widthPx', 'heightPx', 'bleedMm', 'safeMm', 'dpi', 'pages']) {
    if (Number.isFinite(Number(print[key])) && Number(print[key]) >= 0) output[key] = Math.round(Number(print[key]) * 100) / 100
  }
  for (const key of ['pdfx', 'fontsEmbedded']) {
    if (typeof print[key] === 'boolean') output[key] = print[key]
  }
  if (Array.isArray(print.images)) {
    output.images = print.images.filter(isObject).slice(0, 50).map((image) => {
      const entry = {}
      for (const key of ['name', 'widthPx', 'heightPx', 'placedWidthMm', 'placedHeightMm', 'targetDpi']) {
        if (key === 'name' && typeof image.name === 'string') entry.name = image.name.slice(0, 120)
        else if (key !== 'name' && Number.isFinite(Number(image[key])) && Number(image[key]) >= 0) entry[key] = Math.round(Number(image[key]) * 100) / 100
      }
      return entry
    })
  }
  return output
}

function printSummary(print) {
  if (!isObject(print) || Object.keys(print).length === 0) return ''
  const size = print.widthMm || print.widthPx || 0
  const height = print.heightMm || print.heightPx || 0
  const parts = []
  if (print.formatId) parts.push(print.formatId)
  if (size > 0 && height > 0) parts.push(String(size) + '×' + String(height) + (print.usage === 'print' ? 'mm' : 'px'))
  if (print.dpi) parts.push(String(print.dpi) + 'dpi')
  if (print.colorSpace) parts.push(print.colorSpace)
  return parts.join(' · ')
}

function sanitizeModel3d(model) {
  if (!isObject(model)) return {}
  const output = {}
  for (const key of ['format', 'version', 'generator', 'units', 'upAxis', 'forwardAxis']) {
    if (typeof model[key] === 'string' && model[key] !== '') output[key] = model[key].slice(0, 160)
  }
  for (const key of ['bytes', 'meshes', 'nodes', 'vertices', 'triangles', 'materials', 'textures', 'images', 'animations', 'skins', 'lods']) {
    if (Number.isFinite(Number(model[key])) && Number(model[key]) >= 0) output[key] = Math.round(Number(model[key]))
  }
  if (Array.isArray(model.extents)) {
    const extents = model.extents.slice(0, 3).map((value) => Number(value)).filter(Number.isFinite)
    if (extents.length === 3) output.extents = extents
  }
  if (Array.isArray(model.lodDetails)) output.lodDetails = model.lodDetails.filter((entry) => typeof entry === 'string').slice(0, 32).map((entry) => entry.slice(0, 120))
  if (Array.isArray(model.animationDetails)) {
    output.animationDetails = model.animationDetails.slice(0, 32).map((clip) => ({
      name: typeof clip.name === 'string' ? clip.name.slice(0, 120) : '',
      channels: Math.max(0, Math.round(Number(clip.channels) || 0)),
      duration: Math.max(0, Number(clip.duration) || 0),
    }))
  }
  if (Array.isArray(model.textureDetails)) {
    output.textureDetails = model.textureDetails.slice(0, 32).map((texture) => ({
      name: typeof texture.name === 'string' ? texture.name.slice(0, 160) : '',
      width: Math.max(0, Math.round(Number(texture.width) || 0)),
      height: Math.max(0, Math.round(Number(texture.height) || 0)),
      mime: typeof texture.mime === 'string' ? texture.mime.slice(0, 80) : '',
      colorSpace: typeof texture.colorSpace === 'string' ? texture.colorSpace.slice(0, 20) : '',
      roles: Array.isArray(texture.roles) ? texture.roles.filter((role) => typeof role === 'string').slice(0, 6).map((role) => role.slice(0, 40)) : [],
      warning: typeof texture.warning === 'string' ? texture.warning.slice(0, 160) : '',
    }))
  }
  if (Array.isArray(model.materialDetails)) {
    output.materialDetails = model.materialDetails.slice(0, 32).map((material) => ({
      name: typeof material.name === 'string' ? material.name.slice(0, 120) : '',
      alphaMode: typeof material.alphaMode === 'string' ? material.alphaMode.slice(0, 20) : '',
      doubleSided: material.doubleSided === true,
      baseColorTexture: material.baseColorTexture === true,
      normalTexture: material.normalTexture === true,
      metallicRoughnessTexture: material.metallicRoughnessTexture === true,
      occlusionTexture: material.occlusionTexture === true,
      emissiveTexture: material.emissiveTexture === true,
      hasTangents: material.hasTangents === true,
    }))
  }
  if (Array.isArray(model.extensionsUsed)) output.extensionsUsed = model.extensionsUsed.filter((entry) => typeof entry === 'string').slice(0, 40).map((entry) => entry.slice(0, 80))
  if (isObject(model.bounds)) {
    const min = Array.isArray(model.bounds.min) ? model.bounds.min.slice(0, 3).map((value) => Number(value)).filter(Number.isFinite) : []
    const max = Array.isArray(model.bounds.max) ? model.bounds.max.slice(0, 3).map((value) => Number(value)).filter(Number.isFinite) : []
    if (min.length === 3 && max.length === 3) output.bounds = { min, max }
  }
  return output
}

function sanitizeVideo(video) {
  if (!isObject(video)) return {}
  const output = {}
  for (const key of ['format', 'container', 'codec', 'audioCodec']) {
    if (typeof video[key] === 'string' && video[key] !== '') output[key] = video[key].slice(0, 40)
  }
  for (const key of ['width', 'height', 'fps', 'duration', 'bitrate', 'audioChannels', 'audioSampleRate', 'bytes']) {
    if (Number.isFinite(Number(video[key])) && Number(video[key]) >= 0) output[key] = Math.round(Number(video[key]) * 1000) / 1000
  }
  for (const key of ['captions', 'poster']) {
    if (typeof video[key] === 'boolean') output[key] = video[key]
  }
  return output
}

function appendRunOutput(run, artifactId) {
  if (!Array.isArray(run.outputs)) run.outputs = []
  if (!run.outputs.includes(artifactId)) run.outputs.push(artifactId)
}

export function createArtifact(manifest, input, projectDir) {
  const base = normalizeProjectDir(projectDir)
  const rawFiles = Array.isArray(input.files) && input.files.length > 0
    ? input.files
    : Array.isArray(input.paths)
      ? input.paths
      : typeof input.path === 'string'
        ? [input.path]
        : []
  const files = rawFiles.map((value) => fileEntry(base, value)).filter(Boolean)
  if (files.length === 0) {
    return { ok: false, error: '需要至少一个 files/paths/path。' }
  }
  const status = ARTIFACT_STATUSES.includes(input.status) ? input.status : 'draft'
  const kind = ARTIFACT_KINDS.includes(input.kind) ? input.kind : inferKind(files[0].path)
  const now = new Date().toISOString()
  const artifact = {
    id: 'art-' + randomUUID().slice(0, 8),
    title: text(input.title, 160) || basename(files[0].path),
    kind,
    files,
    source: text(input.source, 40) || 'upload',
    runId: text(input.runId, 80),
    lineage: sanitizeLineage(input.lineage),
    design: sanitizeDesign(input.design),
    print: sanitizePrint(input.print),
    model3d: sanitizeModel3d(input.model3d),
    video: sanitizeVideo(input.video),
    status,
    tags: sanitizeTags(input.tags),
    notes: text(input.notes, 2000),
    annotations: [],
    parentId: text(input.parentId, 80),
    createdAt: now,
    updatedAt: now,
    version: 1,
  }
  const warnings = []
  if (artifact.runId !== '') {
    const run = manifest.runs.find((entry) => entry.id === artifact.runId)
    if (run === undefined) warnings.push('runId 不存在：' + artifact.runId + '；artifact 已创建但未挂到 run。')
    else appendRunOutput(run, artifact.id)
  }
  manifest.artifacts.push(artifact)
  return { ok: true, artifact, warnings }
}

export function getArtifact(manifest, id) {
  return manifest.artifacts.find((entry) => entry.id === id)
}

export function listArtifacts(manifest, filter = {}) {
  const query = typeof filter.q === 'string' ? filter.q.trim().toLowerCase() : ''
  let artifacts = manifest.artifacts.slice()
  if (typeof filter.kind === 'string' && filter.kind !== '') artifacts = artifacts.filter((entry) => entry.kind === filter.kind)
  if (typeof filter.status === 'string' && filter.status !== '') artifacts = artifacts.filter((entry) => entry.status === filter.status)
  if (typeof filter.runId === 'string' && filter.runId !== '') artifacts = artifacts.filter((entry) => entry.runId === filter.runId)
  if (typeof filter.tag === 'string' && filter.tag !== '') artifacts = artifacts.filter((entry) => Array.isArray(entry.tags) && entry.tags.includes(filter.tag))
  if (query !== '') {
    artifacts = artifacts.filter((entry) => (entry.title + ' ' + entry.id + ' ' + entry.notes + ' ' + (entry.tags || []).join(' ')).toLowerCase().includes(query))
  }
  artifacts.sort((left, right) => String(right.updatedAt).localeCompare(String(left.updatedAt)))
  const limit = Number.isFinite(filter.limit) ? Math.max(1, Math.min(100, Math.round(filter.limit))) : 20
  return artifacts.slice(0, limit)
}

export function updateArtifact(manifest, id, patch) {
  const artifact = getArtifact(manifest, id)
  if (artifact === undefined) return { ok: false, error: '未知 artifact：' + id }
  if (!isObject(patch)) return { ok: false, error: '需要 patch 对象。' }
  if (typeof patch.title === 'string' && patch.title.trim() !== '') artifact.title = patch.title.trim().slice(0, 160)
  if (ARTIFACT_KINDS.includes(patch.kind)) artifact.kind = patch.kind
  if (ARTIFACT_STATUSES.includes(patch.status)) artifact.status = patch.status
  if (Array.isArray(patch.tags)) artifact.tags = sanitizeTags(patch.tags)
  if (typeof patch.notes === 'string') artifact.notes = patch.notes.slice(0, 2000)
  if (isObject(patch.lineage)) artifact.lineage = { ...artifact.lineage, ...sanitizeLineage(patch.lineage) }
  if (isObject(patch.design)) artifact.design = { ...artifact.design, ...sanitizeDesign(patch.design) }
  if (isObject(patch.print)) artifact.print = { ...(artifact.print || {}), ...sanitizePrint(patch.print) }
  if (isObject(patch.model3d)) artifact.model3d = { ...(artifact.model3d || {}), ...sanitizeModel3d(patch.model3d) }
  if (isObject(patch.video)) artifact.video = { ...(artifact.video || {}), ...sanitizeVideo(patch.video) }
  if (typeof patch.parentId === 'string') artifact.parentId = patch.parentId.slice(0, 80)
  artifact.updatedAt = new Date().toISOString()
  artifact.version = (Number.isFinite(artifact.version) ? artifact.version : 1) + 1
  return { ok: true, artifact }
}

export function archiveArtifact(manifest, id) {
  return updateArtifact(manifest, id, { status: 'archived' })
}

function normalizeAnnotation(input) {
  if (!isObject(input)) return undefined
  const x = Number(input.x)
  const y = Number(input.y)
  if (!Number.isFinite(x) || !Number.isFinite(y)) return undefined
  const annotation = {
    id: 'ann-' + randomUUID().slice(0, 8),
    x: Math.max(0, Math.min(1, x)),
    y: Math.max(0, Math.min(1, y)),
    text: text(input.text, 500) || 'Annotation',
    createdAt: new Date().toISOString(),
  }
  if (Number.isFinite(Number(input.w))) annotation.w = Math.max(0.01, Math.min(1, Number(input.w)))
  if (Number.isFinite(Number(input.h))) annotation.h = Math.max(0.01, Math.min(1, Number(input.h)))
  if (typeof input.author === 'string' && input.author.trim() !== '') annotation.author = input.author.trim().slice(0, 60)
  return annotation
}

export function addAnnotation(manifest, id, input) {
  const artifact = getArtifact(manifest, id)
  if (artifact === undefined) return { ok: false, error: '未知 artifact：' + id }
  const annotation = normalizeAnnotation(input)
  if (annotation === undefined) return { ok: false, error: 'annotation 需要有限的 x/y（0–1 归一化坐标）和 text。' }
  if (!Array.isArray(artifact.annotations)) artifact.annotations = []
  artifact.annotations.push(annotation)
  artifact.updatedAt = new Date().toISOString()
  return { ok: true, artifact, annotation }
}

export function removeAnnotation(manifest, id, annotationId) {
  const artifact = getArtifact(manifest, id)
  if (artifact === undefined) return { ok: false, error: '未知 artifact：' + id }
  if (!Array.isArray(artifact.annotations)) artifact.annotations = []
  const before = artifact.annotations.length
  artifact.annotations = artifact.annotations.filter((annotation) => annotation.id !== annotationId)
  if (artifact.annotations.length === before) return { ok: false, error: '未知 annotation：' + annotationId }
  artifact.updatedAt = new Date().toISOString()
  return { ok: true, artifact }
}

export function createRun(manifest, input) {
  const status = RUN_STATUSES.includes(input.status) ? input.status : 'running'
  const now = new Date().toISOString()
  const run = {
    id: 'run-' + randomUUID().slice(0, 8),
    engine: text(input.engine, 60) || 'manual',
    label: text(input.label, 160) || 'Design run',
    status,
    remoteId: text(input.remoteId, 80),
    input: isObject(input.input) ? input.input : {},
    outputs: [],
    logs: text(input.logs, 20000),
    error: text(input.error, 2000),
    createdAt: now,
    updatedAt: now,
    startedAt: status === 'queued' ? '' : now,
    endedAt: RUN_TERMINAL.has(status) ? now : '',
  }
  manifest.runs.push(run)
  return { ok: true, run }
}

export function getRun(manifest, id) {
  return manifest.runs.find((entry) => entry.id === id)
}

export function listRuns(manifest, filter = {}) {
  let runs = manifest.runs.slice()
  if (typeof filter.engine === 'string' && filter.engine !== '') runs = runs.filter((entry) => entry.engine === filter.engine)
  if (typeof filter.status === 'string' && filter.status !== '') runs = runs.filter((entry) => entry.status === filter.status)
  runs.sort((left, right) => String(right.updatedAt).localeCompare(String(left.updatedAt)))
  const limit = Number.isFinite(filter.limit) ? Math.max(1, Math.min(100, Math.round(filter.limit))) : 20
  return runs.slice(0, limit)
}

export function updateRun(manifest, id, patch) {
  const run = getRun(manifest, id)
  if (run === undefined) return { ok: false, error: '未知 run：' + id }
  if (!isObject(patch)) return { ok: false, error: '需要 patch 对象。' }
  if (RUN_STATUSES.includes(patch.status)) {
    run.status = patch.status
    if (run.status === 'running' && run.startedAt === '') run.startedAt = new Date().toISOString()
    if (RUN_TERMINAL.has(run.status)) run.endedAt = run.endedAt || new Date().toISOString()
  }
  if (typeof patch.label === 'string' && patch.label.trim() !== '') run.label = patch.label.trim().slice(0, 160)
  if (typeof patch.logs === 'string') run.logs = patch.logs.slice(0, 20000)
  if (typeof patch.error === 'string') run.error = patch.error.slice(0, 2000)
  if (typeof patch.remoteId === 'string') run.remoteId = patch.remoteId.slice(0, 80)
  if (isObject(patch.input)) run.input = patch.input
  if (Array.isArray(patch.outputs)) {
    for (const artifactId of patch.outputs) {
      if (typeof artifactId === 'string' && getArtifact(manifest, artifactId) !== undefined) appendRunOutput(run, artifactId)
    }
  }
  run.updatedAt = new Date().toISOString()
  return { ok: true, run }
}

export function attachArtifacts(manifest, runId, artifactIds) {
  const run = getRun(manifest, runId)
  if (run === undefined) return { ok: false, error: '未知 run：' + runId }
  if (!Array.isArray(artifactIds) || artifactIds.length === 0) return { ok: false, error: '需要 artifactIds 数组。' }
  const attached = []
  const missing = []
  for (const artifactId of artifactIds) {
    if (typeof artifactId !== 'string') continue
    const artifact = getArtifact(manifest, artifactId)
    if (artifact === undefined) {
      missing.push(artifactId)
      continue
    }
    appendRunOutput(run, artifactId)
    if (artifact.runId === '') artifact.runId = runId
    artifact.updatedAt = new Date().toISOString()
    attached.push(artifactId)
  }
  run.updatedAt = new Date().toISOString()
  return { ok: true, run, attached, missing }
}

function short(value, max = 80) {
  const raw = String(value === undefined || value === null ? '' : value)
  return raw.length <= max ? raw : raw.slice(0, max - 1) + '…'
}

export function renderArtifact(value) {
  if (value === null || value === undefined || value.ok !== true) {
    return 'Artifact 操作失败：' + String(value?.error ?? '未知错误')
  }
  if (Array.isArray(value.artifacts)) {
    const lines = ['# Artifacts（' + String(value.artifacts.length) + '）', '']
    if (value.artifacts.length === 0) return lines.concat('无匹配记录。').join('\n')
    lines.push('| id | 标题 | 类型 | 状态 | run | 文件 |')
    lines.push('| --- | --- | --- | --- | --- | --- |')
    for (const artifact of value.artifacts) {
      lines.push('| `' + artifact.id + '` | ' + short(artifact.title, 40) + ' | ' + artifact.kind + ' | ' + artifact.status + ' | ' + (artifact.runId ? '`' + artifact.runId + '`' : '—') + ' | ' + String((artifact.files || []).length) + ' |')
    }
    return lines.join('\n')
  }
  const artifact = value.artifact
  const lines = ['# Artifact · ' + artifact.title, '']
  lines.push('- id：`' + artifact.id + '` · 类型：' + artifact.kind + ' · 状态：' + artifact.status + ' · 版本：' + String(artifact.version))
  if (artifact.runId) lines.push('- Run：`' + artifact.runId + '`')
  if (artifact.tags.length > 0) lines.push('- 标签：' + artifact.tags.join(', '))
  if (artifact.print && Object.keys(artifact.print).length > 0) {
    const print = artifact.print
    const parts = []
    if (print.formatId) parts.push(print.formatId)
    if (print.widthMm || print.widthPx) parts.push(String(print.widthMm || print.widthPx) + '×' + String(print.heightMm || print.heightPx) + (print.usage === 'print' ? 'mm' : 'px'))
    if (print.dpi) parts.push(String(print.dpi) + 'dpi')
    if (print.bleedMm) parts.push('bleed ' + String(print.bleedMm) + 'mm')
    if (print.colorSpace) parts.push(print.colorSpace)
    if (print.pages) parts.push(String(print.pages) + 'p')
    if (parts.length > 0) lines.push('- 印前：' + parts.join(' · '))
  }
  if (artifact.model3d && Object.keys(artifact.model3d).length > 0) {
    const model = artifact.model3d
    const parts = []
    if (model.format) parts.push(String(model.format).toUpperCase())
    if (model.triangles) parts.push(String(model.triangles) + ' tris')
    if (model.materials) parts.push(String(model.materials) + ' mats')
    if (model.textures) parts.push(String(model.textures) + ' textures')
    if (model.animations) parts.push(String(model.animations) + ' anims')
    if (model.units) parts.push(model.units)
    if (parts.length > 0) lines.push('- 3D：' + parts.join(' · '))
  }
  if (artifact.video && Object.keys(artifact.video).length > 0) {
    const video = artifact.video
    const parts = []
    if (video.width && video.height) parts.push(String(video.width) + '×' + String(video.height))
    if (video.fps) parts.push(String(video.fps) + 'fps')
    if (video.duration) parts.push(String(video.duration) + 's')
    if (video.codec) parts.push(video.codec)
    if (parts.length > 0) lines.push('- 视频：' + parts.join(' · '))
  }
  lines.push('', '## 文件')
  for (const file of artifact.files || []) {
    lines.push('- `' + (file.relativePath || file.path) + '`' + (file.exists === false ? '（当前不存在）' : ''))
  }
  const lineage = artifact.lineage || {}
  if (Object.keys(lineage).length > 0) {
    lines.push('', '## 来源')
    if (lineage.engine) lines.push('- 引擎：' + lineage.engine)
    if (lineage.model) lines.push('- 模型：' + lineage.model)
    if (lineage.seed) lines.push('- Seed：' + lineage.seed)
    if (lineage.prompt) lines.push('- Prompt：' + short(lineage.prompt, 240))
  }
  if (artifact.notes) lines.push('', '## 备注', '', artifact.notes)
  if (Array.isArray(artifact.annotations) && artifact.annotations.length > 0) {
    lines.push('', '## 批注（' + String(artifact.annotations.length) + '）')
    for (const annotation of artifact.annotations) {
      lines.push('- `' + annotation.id + '` (' + String(annotation.x) + ', ' + String(annotation.y) + ') ' + annotation.text)
    }
  }
  if (Array.isArray(value.warnings) && value.warnings.length > 0) {
    lines.push('', '## 警告')
    for (const warning of value.warnings) lines.push('- ' + warning)
  }
  return lines.join('\n')
}

export function renderRun(value) {
  if (value === null || value === undefined || value.ok !== true) {
    return 'Run 操作失败：' + String(value?.error ?? '未知错误')
  }
  if (Array.isArray(value.runs)) {
    const lines = ['# Runs（' + String(value.runs.length) + '）', '']
    if (value.runs.length === 0) return lines.concat('无匹配记录。').join('\n')
    lines.push('| id | 引擎 | 状态 | 标签 | 输出 |')
    lines.push('| --- | --- | --- | --- | --- |')
    for (const run of value.runs) {
      lines.push('| `' + run.id + '` | ' + run.engine + ' | ' + run.status + ' | ' + short(run.label, 40) + ' | ' + String((run.outputs || []).length) + ' |')
    }
    return lines.join('\n')
  }
  const run = value.run
  const lines = ['# Run · ' + run.label, '']
  lines.push('- id：`' + run.id + '` · 引擎：' + run.engine + ' · 状态：' + run.status)
  if (run.remoteId) lines.push('- 远端任务：`' + run.remoteId + '`')
  lines.push('- 开始：' + (run.startedAt || '—') + ' · 结束：' + (run.endedAt || '—'))
  if (Array.isArray(value.artifacts) && value.artifacts.length > 0) {
    lines.push('', '## 输出')
    for (const artifact of value.artifacts) lines.push('- `' + artifact.id + '` ' + artifact.title + '（' + artifact.status + '）')
  } else if (Array.isArray(run.outputs) && run.outputs.length > 0) {
    lines.push('', '## 输出', '', run.outputs.map((id) => '`' + id + '`').join(' · '))
  }
  if (run.error) lines.push('', '## 错误', '', run.error)
  if (run.logs) lines.push('', '## 日志（截断显示）', '', short(run.logs, 1200))
  return lines.join('\n')
}
