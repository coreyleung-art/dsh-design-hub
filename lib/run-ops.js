/**
 * ComfyUI run operations: preflight, queue/history, lockfile, risk policy,
 * provenance and image metadata.
 *
 * Pure checks are separated from HTTP fetchers so tests do not need ComfyUI.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { inflateSync } from 'node:zlib'
import { normalizeComfyBaseUrl } from './engines/comfyui.js'

const FILE_INPUT = /(model|ckpt|lora|vae|control|clip|unet|ipadapter|style|embedding|checkpoint)/i
const RISK_LEVELS = ['safe', 'medium', 'high', 'blocked']

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function text(value, max = 4000) {
  return typeof value === 'string' ? value.slice(0, max) : ''
}

function sha(value) {
  return createHash('sha256').update(typeof value === 'string' ? value : JSON.stringify(value)).digest('hex')
}

async function requestJson(baseUrl, path, options = {}, timeoutMs = 30000) {
  const url = normalizeComfyBaseUrl(baseUrl, options.allowRemote === true) + path
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs) })
  const bodyText = await response.text()
  let body
  try { body = bodyText === '' ? {} : JSON.parse(bodyText) } catch (error) { throw new Error('ComfyUI 返回非 JSON（HTTP ' + String(response.status) + '）') }
  if (!response.ok) throw new Error('ComfyUI HTTP ' + String(response.status) + '：' + (body.error || body.message || bodyText.slice(0, 200)))
  return body
}

export async function fetchComfyObjectInfo(baseUrl, options = {}) {
  return requestJson(baseUrl, '/object_info', { allowRemote: options.allowRemote, method: 'GET' }, options.timeoutMs || 20000)
}

export async function fetchComfySystemStats(baseUrl, options = {}) {
  return requestJson(baseUrl, '/system_stats', { allowRemote: options.allowRemote, method: 'GET' }, options.timeoutMs || 10000)
}

export async function fetchComfyQueue(baseUrl, options = {}) {
  return requestJson(baseUrl, '/queue', { allowRemote: options.allowRemote, method: 'GET' }, options.timeoutMs || 10000)
}

export async function fetchComfyHistory(baseUrl, options = {}) {
  const limit = Math.max(1, Math.min(100, Number(options.limit) || 20))
  return requestJson(baseUrl, '/history?max_items=' + String(limit), { allowRemote: options.allowRemote, method: 'GET' }, options.timeoutMs || 15000)
}

export async function interruptComfy(baseUrl, options = {}) {
  const response = await fetch(normalizeComfyBaseUrl(baseUrl, options.allowRemote === true) + '/interrupt', { method: 'POST', signal: AbortSignal.timeout(options.timeoutMs || 10000) })
  if (!response.ok) throw new Error('ComfyUI interrupt HTTP ' + String(response.status))
  return { ok: true }
}

export async function deleteComfyQueueItem(baseUrl, promptId, options = {}) {
  const body = JSON.stringify({ delete: [String(promptId)] })
  const response = await fetch(normalizeComfyBaseUrl(baseUrl, options.allowRemote === true) + '/queue', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
    signal: AbortSignal.timeout(options.timeoutMs || 10000),
  })
  if (!response.ok) throw new Error('ComfyUI queue delete HTTP ' + String(response.status))
  return { ok: true, promptId: String(promptId) }
}

function comboOptions(info) {
  const options = {}
  if (!isObject(info) || !isObject(info.input)) return options
  for (const section of ['required', 'optional']) {
    const inputs = isObject(info.input[section]) ? info.input[section] : {}
    for (const [name, spec] of Object.entries(inputs)) {
      if (Array.isArray(spec) && Array.isArray(spec[0])) options[name] = spec[0]
    }
  }
  return options
}

export function preflightWorkflow(workflow, objectInfo = {}, options = {}) {
  const blockers = []
  const warnings = []
  const fixes = []
  if (!isObject(workflow) || Object.keys(workflow).length === 0) {
    return { ok: false, workflowHash: '', blockers: ['workflow 为空或不是 ComfyUI API 格式。'], warnings, fixes: ['提供 API 格式 workflow（节点 id → {class_type, inputs}）。'], nodeCount: 0 }
  }
  const nodeIds = new Set(Object.keys(workflow))
  let outputCount = 0
  for (const [nodeId, node] of Object.entries(workflow)) {
    if (!isObject(node)) { blockers.push('节点 ' + nodeId + ' 不是对象。'); continue }
    const classType = text(node.class_type, 120)
    if (classType === '') { blockers.push('节点 ' + nodeId + ' 缺少 class_type。'); continue }
    const info = isObject(objectInfo[classType]) ? objectInfo[classType] : undefined
    if (info === undefined) {
      blockers.push('缺少节点类型：' + classType + '（节点 ' + nodeId + '）')
      fixes.push('安装自定义节点：' + classType)
      continue
    }
    if (info.output_node === true || /Save|Preview|VHS_VideoCombine|VideoCombine|SaveAudio|SaveAnimated/i.test(classType)) outputCount += 1
    const combo = comboOptions(info)
    const required = isObject(info.input) && isObject(info.input.required) ? Object.keys(info.input.required) : []
    const inputs = isObject(node.inputs) ? node.inputs : {}
    for (const name of required) {
      if (!(name in inputs)) {
        blockers.push('节点 ' + nodeId + '（' + classType + '）缺少必填输入 ' + name)
        fixes.push('补充节点 ' + nodeId + '.' + name)
      }
    }
    for (const [name, value] of Object.entries(inputs)) {
      if (Array.isArray(value) && value.length === 2 && !nodeIds.has(String(value[0]))) {
        blockers.push('节点 ' + nodeId + '.' + name + ' 引用了不存在的节点 ' + String(value[0]))
      }
      if (typeof value === 'string' && Array.isArray(combo[name]) && !combo[name].includes(value)) {
        const isFile = FILE_INPUT.test(name)
        const message = '节点 ' + nodeId + '（' + classType + '）的 ' + name + ' 不在可选项：' + value
        if (isFile) { blockers.push(message); fixes.push('下载/放置模型：' + value + ' → ' + name) }
        else warnings.push(message)
      }
    }
  }
  if (outputCount === 0) {
    blockers.push('workflow 没有输出节点（SaveImage/PreviewImage 等）。')
    fixes.push('添加一个输出节点。')
  }
  return { ok: blockers.length === 0, workflowHash: sha(workflow), nodeCount: nodeIds.size, outputCount, blockers: [...new Set(blockers)], warnings: [...new Set(warnings)], fixes: [...new Set(fixes)] }
}

export async function preflightComfyWorkflow(options = {}) {
  const baseUrl = normalizeComfyBaseUrl(options.baseUrl, options.allowRemote === true)
  const objectInfo = isObject(options.objectInfo) ? options.objectInfo : await fetchComfyObjectInfo(baseUrl, options)
  const result = preflightWorkflow(options.workflow, objectInfo)
  return { ...result, baseUrl, objectInfoChecked: true }
}

export function buildRunLock(input = {}) {
  const workflow = isObject(input.workflow) ? input.workflow : {}
  const models = Array.isArray(input.models) ? input.models.filter((entry) => isObject(entry)) : []
  const classes = [...new Set(Object.values(workflow).map((node) => isObject(node) ? text(node.class_type, 120) : '').filter(Boolean))].sort()
  const modelNames = []
  for (const node of Object.values(workflow)) {
    if (!isObject(node) || !isObject(node.inputs)) continue
    for (const [key, value] of Object.entries(node.inputs)) {
      if (typeof value === 'string' && FILE_INPUT.test(key)) modelNames.push({ key, value })
    }
  }
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    workflowHash: Object.keys(workflow).length === 0 ? '' : sha(workflow),
    classes,
    models: modelNames,
    modelHashes: models.map((model) => ({ path: text(model.path, 500), hash: text(model.hash, 128), baseModel: text(model.baseModel, 80), type: text(model.type, 40) })),
    environment: {
      node: process.version,
      platform: process.platform,
      arch: process.arch,
      ...(isObject(input.environment) ? input.environment : {}),
    },
  }
}

export function classifyRunRisk(input = {}) {
  const engine = text(input.engine, 40) || 'comfyui'
  const baseUrl = text(input.baseUrl, 500)
  const actions = Array.isArray(input.actions) ? input.actions : []
  if (actions.some((action) => /shell|exec|install|arbitrary/i.test(String(action)))) return { level: 'blocked', reasons: ['包含任意命令/安装动作'] }
  if (baseUrl !== '') {
    try {
      const url = new URL(baseUrl)
      if (!/^https?:$/.test(url.protocol)) return { level: 'blocked', reasons: ['非 http/https 地址'] }
      const local = ['127.0.0.1', 'localhost', '::1', '[::1]'].includes(url.hostname)
      if (!local) return { level: 'high', reasons: ['远程 ComfyUI 地址'] }
    } catch (error) { return { level: 'blocked', reasons: ['地址无法解析'] } }
  }
  if (engine === 'blender' || engine === 'browser') return { level: 'high', reasons: [engine + ' 外部执行器'] }
  if (engine === 'comfyui' || engine === 'remote') return { level: 'medium', reasons: ['运行 ComfyUI 生成'] }
  return { level: 'safe', reasons: [] }
}

export function runPolicyPath(projectDir) {
  return join(resolve(projectDir), '.design-hub', 'run-policy.json')
}

export function readRunPolicy(projectDir) {
  try {
    const value = JSON.parse(readFileSync(runPolicyPath(projectDir), 'utf8'))
    return { killSwitch: value.killSwitch === true, reason: text(value.reason, 500), updatedAt: text(value.updatedAt, 40) }
  } catch (error) {
    return { killSwitch: false, reason: '', updatedAt: '' }
  }
}

export function setRunKillSwitch(projectDir, active, reason = '') {
  const path = runPolicyPath(projectDir)
  mkdirSync(join(resolve(projectDir), '.design-hub'), { recursive: true })
  const policy = { killSwitch: active === true, reason: text(reason, 500), updatedAt: new Date().toISOString() }
  writeFileSync(path, JSON.stringify(policy, null, 2) + '\n', 'utf8')
  return { ok: true, policy, path }
}

export function assertRunAllowed(projectDir, risk) {
  const policy = readRunPolicy(projectDir)
  if (policy.killSwitch) return { ok: false, error: '运行 kill switch 已开启：' + (policy.reason || '未说明原因'), risk, policy }
  if (!RISK_LEVELS.includes(risk.level)) return { ok: false, error: '未知风险等级。' }
  if (risk.level === 'blocked') return { ok: false, error: '运行被风险闸门阻断：' + risk.reasons.join('；'), risk, policy }
  return { ok: true, risk, policy }
}

function readChunkText(type, data) {
  if (type === 'tEXt') {
    const split = data.indexOf(0)
    if (split < 0) return undefined
    return { keyword: data.slice(0, split).toString('latin1'), value: data.slice(split + 1).toString('utf8') }
  }
  if (type === 'zTXt') {
    const split = data.indexOf(0)
    if (split < 0 || data.length < split + 2) return undefined
    try { return { keyword: data.slice(0, split).toString('latin1'), value: inflateSync(data.slice(split + 2)).toString('utf8') } } catch (error) { return undefined }
  }
  if (type === 'iTXt') {
    const split = data.indexOf(0)
    if (split < 0 || data.length < split + 2) return undefined
    const compressed = data[split + 1] === 1
    let offset = split + 3
    const languageEnd = data.indexOf(0, offset)
    if (languageEnd < 0) return undefined
    offset = languageEnd + 1
    const translatedEnd = data.indexOf(0, offset)
    if (translatedEnd < 0) return undefined
    const payload = data.slice(translatedEnd + 1)
    try {
      return { keyword: data.slice(0, split).toString('latin1'), value: (compressed ? inflateSync(payload) : payload).toString('utf8') }
    } catch (error) { return undefined }
  }
  return undefined
}

export function extractPngText(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 8 || buffer.readUInt32BE(0) !== 0x89504e47) throw new Error('不是 PNG 文件。')
  const result = {}
  let offset = 8
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset)
    const type = buffer.slice(offset + 4, offset + 8).toString('latin1')
    const data = buffer.slice(offset + 8, offset + 8 + length)
    const entry = readChunkText(type, data)
    if (entry !== undefined && entry.keyword !== '') result[entry.keyword] = entry.value
    offset += 12 + length
  }
  return result
}

function parseMaybeJson(value) {
  if (typeof value !== 'string' || value.trim() === '') return undefined
  try { return JSON.parse(value) } catch (error) { return undefined }
}

export function extractImageProvenance(path) {
  const buffer = readFileSync(path)
  const textChunks = extractPngText(buffer)
  const prompt = parseMaybeJson(textChunks.prompt)
  const workflow = parseMaybeJson(textChunks.workflow)
  return {
    path,
    hasPrompt: prompt !== undefined,
    hasWorkflow: workflow !== undefined,
    provenance: prompt !== undefined ? provenanceFromPrompt(prompt) : undefined,
    workflowHash: workflow !== undefined ? sha(workflow) : '',
  }
}

export function provenanceFromPrompt(prompt) {
  if (!isObject(prompt)) return { models: {}, sampler: {}, latent: {}, texts: [], loras: [] }
  const models = {}
  const sampler = {}
  const latent = {}
  const loras = []
  const texts = []
  for (const [nodeId, node] of Object.entries(prompt)) {
    if (!isObject(node)) continue
    const inputs = isObject(node.inputs) ? node.inputs : {}
    const classType = text(node.class_type, 80)
    for (const key of ['ckpt_name', 'unet_name', 'vae_name', 'clip_name']) if (typeof inputs[key] === 'string') models[key] = inputs[key]
    if (typeof inputs.lora_name === 'string') loras.push({ nodeId, name: inputs.lora_name, strengthModel: inputs.strength_model, strengthClip: inputs.strength_clip })
    for (const key of ['seed', 'noise_seed', 'steps', 'cfg', 'sampler_name', 'scheduler', 'denoise']) if (inputs[key] !== undefined) sampler[key] = inputs[key]
    for (const key of ['width', 'height', 'batch_size']) if (inputs[key] !== undefined) latent[key] = inputs[key]
    if (typeof inputs.text === 'string') texts.push({ nodeId, classType, text: inputs.text.slice(0, 2000), title: text(node._meta?.title, 120) })
  }
  return { models, sampler, latent, texts, loras }
}

export function compareProvenance(left, right) {
  const flat = (value, prefix = '') => {
    const out = {}
    if (!isObject(value)) return out
    for (const [key, entry] of Object.entries(value)) {
      if (isObject(entry)) Object.assign(out, flat(entry, prefix + key + '.'))
      else if (Array.isArray(entry)) out[prefix + key] = JSON.stringify(entry)
      else out[prefix + key] = entry
    }
    return out
  }
  const a = flat(left)
  const b = flat(right)
  const changed = []
  const added = []
  const removed = []
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (!(key in a)) added.push({ key, value: b[key] })
    else if (!(key in b)) removed.push({ key, value: a[key] })
    else if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) changed.push({ key, before: a[key], after: b[key] })
  }
  return { changed, added, removed, same: changed.length === 0 && added.length === 0 && removed.length === 0 }
}

export function queueSummary(queue) {
  if (!isObject(queue)) return { running: [], pending: [] }
  const running = Array.isArray(queue.queue_running) ? queue.queue_running.map((entry) => Array.isArray(entry) ? entry[1] : entry).filter(Boolean) : []
  const pending = Array.isArray(queue.queue_pending) ? queue.queue_pending.map((entry) => Array.isArray(entry) ? entry[1] : entry).filter(Boolean) : []
  return { running, pending }
}

export function historyEntries(body) {
  if (!isObject(body)) return []
  return Object.entries(body).map(([promptId, entry]) => ({ promptId, entry })).filter((item) => isObject(item.entry))
}

export function runLockPath(projectDir, runId) {
  return join(resolve(projectDir), '.design-hub', 'workbench', 'locks', String(runId) + '.json')
}

export function writeRunLock(projectDir, runId, lock) {
  const path = runLockPath(projectDir, runId)
  mkdirSync(join(resolve(projectDir), '.design-hub', 'workbench', 'locks'), { recursive: true })
  writeFileSync(path, JSON.stringify(lock, null, 2) + '\n', 'utf8')
  return { ok: true, path }
}

export function readRunLock(projectDir, runId) {
  try { return { ok: true, lock: JSON.parse(readFileSync(runLockPath(projectDir, runId), 'utf8')) } } catch (error) { return { ok: false, error: '没有运行锁。' } }
}

export function hasFile(path) {
  return typeof path === 'string' && path !== '' && existsSync(path)
}
