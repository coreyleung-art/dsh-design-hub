/**
 * ComfyUI adapter — HTTP only, no Docker management.
 *
 * The adapter submits an API-format workflow, tracks its prompt id, downloads
 * output files into the workspace, and returns descriptor records; artifact
 * creation stays in the workbench layer.
 */
import { createHash, randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, extname, isAbsolute, join, relative, resolve, sep } from 'node:path'

export const DEFAULT_COMFY_BASE_URL = 'http://127.0.0.1:8188'
const MAX_WORKFLOW_BYTES = 2 * 1024 * 1024
const MAX_DOWNLOAD_BYTES = 200 * 1024 * 1024
const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]'])

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function normalizeComfyBaseUrl(value, allowRemote = false) {
  const raw = typeof value === 'string' && value.trim() !== '' ? value.trim() : DEFAULT_COMFY_BASE_URL
  let url
  try {
    url = new URL(raw)
  } catch (error) {
    throw new Error('无效的 ComfyUI baseUrl：' + raw)
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('ComfyUI baseUrl 只允许 http/https。')
  }
  if (!allowRemote && !LOCAL_HOSTS.has(url.hostname)) {
    throw new Error('ComfyUI baseUrl 默认只允许本机地址；远程地址请显式传 allowRemote: true。')
  }
  url.pathname = url.pathname.replace(/\/+$/, '')
  url.search = ''
  url.hash = ''
  return url.toString().replace(/\/+$/, '')
}

function endpoint(baseUrl, path) {
  return baseUrl + path
}

async function request(baseUrl, path, options = {}, timeoutMs = 30000) {
  const response = await fetch(endpoint(baseUrl, path), {
    ...options,
    signal: AbortSignal.timeout(timeoutMs),
  })
  return response
}

async function requestJson(baseUrl, path, options = {}, timeoutMs = 30000) {
  const response = await request(baseUrl, path, options, timeoutMs)
  const text = await response.text()
  let body
  try {
    body = text === '' ? {} : JSON.parse(text)
  } catch (error) {
    throw new Error('ComfyUI 返回非 JSON（HTTP ' + String(response.status) + '）：' + text.slice(0, 300))
  }
  if (!response.ok) {
    const message = typeof body.error === 'string' ? body.error : typeof body.message === 'string' ? body.message : text.slice(0, 300)
    throw new Error('ComfyUI HTTP ' + String(response.status) + '：' + message)
  }
  return body
}

export function workflowHash(workflow) {
  return createHash('sha256').update(JSON.stringify(workflow)).digest('hex').slice(0, 16)
}

export function applyWorkflowOverrides(workflow, overrides = {}, params = {}) {
  if (!isObject(workflow)) throw new Error('workflow 必须是 ComfyUI API 格式对象。')
  const patched = structuredClone(workflow)
  const apply = (nodeId, patch) => {
    if (!isObject(patched[nodeId])) throw new Error('workflow 里不存在节点：' + nodeId)
    if (!isObject(patched[nodeId].inputs)) patched[nodeId].inputs = {}
    Object.assign(patched[nodeId].inputs, patch)
  }
  if (isObject(overrides)) {
    for (const [nodeId, patch] of Object.entries(overrides)) {
      if (!isObject(patch)) throw new Error('overrides.' + nodeId + ' 必须是对象。')
      apply(nodeId, patch)
    }
  }
  if (isObject(params)) {
    for (const [key, value] of Object.entries(params)) {
      const match = /^([^.]+)\.(?:inputs\.)?(.+)$/.exec(key)
      if (match === null) throw new Error('params 键必须是 "节点ID.输入名"：' + key)
      apply(match[1], { [match[2]]: value })
    }
  }
  return patched
}

export function loadWorkflow(projectDir, options = {}) {
  if (isObject(options.workflow)) return structuredClone(options.workflow)
  if (typeof options.workflowPath !== 'string' || options.workflowPath.trim() === '') {
    throw new Error('需要 workflow 对象或 workflowPath 文件。')
  }
  const absolute = isAbsolute(options.workflowPath) ? resolve(options.workflowPath) : resolve(projectDir, options.workflowPath)
  let stat
  try {
    stat = readFileSync(absolute)
  } catch (error) {
    throw new Error('读取 workflow 失败：' + String(error && error.message ? error.message : error))
  }
  if (stat.byteLength > MAX_WORKFLOW_BYTES) throw new Error('workflow 超过 2 MiB。')
  let parsed
  try {
    parsed = JSON.parse(stat.toString('utf8'))
  } catch (error) {
    throw new Error('workflow 不是合法 JSON。')
  }
  if (!isObject(parsed)) throw new Error('workflow 必须是对象。')
  return parsed
}

export async function submitComfyRun(options = {}) {
  const baseUrl = normalizeComfyBaseUrl(options.baseUrl, options.allowRemote === true)
  const workflow = loadWorkflow(options.projectDir || process.cwd(), options)
  const patched = applyWorkflowOverrides(workflow, options.overrides, options.params)
  const body = { prompt: patched, client_id: typeof options.clientId === 'string' ? options.clientId : randomUUID() }
  const result = await requestJson(baseUrl, '/prompt', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }, options.timeoutMs || 30000)
  if (isObject(result.node_errors) && Object.keys(result.node_errors).length > 0) {
    throw new Error('ComfyUI 节点校验失败：' + JSON.stringify(result.node_errors).slice(0, 800))
  }
  if (typeof result.prompt_id !== 'string' || result.prompt_id === '') {
    throw new Error('ComfyUI 未返回 prompt_id。')
  }
  return {
    baseUrl,
    promptId: result.prompt_id,
    hash: workflowHash(patched),
    clientId: body.client_id,
  }
}

export async function getComfyHistory(baseUrl, promptId, options = {}) {
  const normalized = normalizeComfyBaseUrl(baseUrl, options.allowRemote === true)
  const body = await requestJson(normalized, '/history/' + encodeURIComponent(promptId), { method: 'GET' }, options.timeoutMs || 15000)
  return isObject(body[promptId]) ? body[promptId] : undefined
}

export function summarizeComfyHistory(entry) {
  if (!isObject(entry)) {
    return { status: 'running', error: '', logs: '', outputs: {} }
  }
  const status = isObject(entry.status) ? entry.status : {}
  const statusStr = typeof status.status_str === 'string' ? status.status_str : ''
  const outputs = isObject(entry.outputs) ? entry.outputs : {}
  const hasOutputs = Object.keys(outputs).length > 0
  if (statusStr === 'error' || statusStr === 'failed') {
    const messages = Array.isArray(status.messages) ? JSON.stringify(status.messages).slice(0, 4000) : ''
    return { status: 'failed', error: 'ComfyUI execution failed', logs: messages, outputs }
  }
  if (status.completed === true || hasOutputs) {
    return { status: 'succeeded', error: '', logs: '', outputs }
  }
  return { status: 'running', error: '', logs: '', outputs }
}

function safeFilename(value, fallback) {
  const name = basename(typeof value === 'string' ? value : '')
  if (name === '' || name === '.' || name === '..') return fallback
  return name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').slice(0, 180)
}

function outputPathFor(outputDir, filename) {
  const dir = resolve(outputDir)
  const path = resolve(dir, filename)
  if (path !== dir && !path.startsWith(dir + sep)) throw new Error('非法输出路径：' + filename)
  mkdirSync(dir, { recursive: true })
  return path
}

async function downloadFile(baseUrl, item, options = {}) {
  const params = new URLSearchParams({
    filename: typeof item.filename === 'string' ? item.filename : '',
    subfolder: typeof item.subfolder === 'string' ? item.subfolder : '',
    type: typeof item.type === 'string' ? item.type : 'output',
  })
  const response = await request(baseUrl, '/view?' + params.toString(), { method: 'GET' }, options.timeoutMs || 60000)
  if (!response.ok) throw new Error('下载 ComfyUI 输出失败 HTTP ' + String(response.status))
  const length = Number(response.headers.get('content-length') || 0)
  if (Number.isFinite(length) && length > MAX_DOWNLOAD_BYTES) throw new Error('输出文件超过 200 MiB。')
  const bytes = Buffer.from(await response.arrayBuffer())
  if (bytes.byteLength > MAX_DOWNLOAD_BYTES) throw new Error('输出文件超过 200 MiB。')
  return bytes
}

export async function collectComfyOutputs(options = {}) {
  const baseUrl = normalizeComfyBaseUrl(options.baseUrl, options.allowRemote === true)
  const history = options.history
  if (!isObject(history) || !isObject(history.outputs)) throw new Error('history 缺少 outputs。')
  const files = []
  const warnings = []
  for (const [nodeId, nodeOutput] of Object.entries(history.outputs)) {
    if (!isObject(nodeOutput)) continue
    for (const key of ['images', 'gifs', 'videos']) {
      const items = Array.isArray(nodeOutput[key]) ? nodeOutput[key] : []
      for (const item of items) {
        if (!isObject(item) || typeof item.filename !== 'string') continue
        const filename = safeFilename(item.filename, 'output-' + nodeId + '.bin')
        const path = outputPathFor(options.outputDir, filename)
        try {
          const bytes = await downloadFile(baseUrl, item, options)
          writeFileSync(path, bytes)
          files.push({ path, filename, nodeId, bytes: bytes.byteLength })
        } catch (error) {
          warnings.push('下载失败 ' + filename + '：' + String(error && error.message ? error.message : error))
        }
      }
    }
  }
  if (files.length === 0) {
    throw new Error(warnings.length > 0 ? warnings.join('；') : 'ComfyUI 没有可回收的图片/视频输出。')
  }
  return { files, warnings }
}

export async function cancelComfyRun(baseUrl, promptId, options = {}) {
  const normalized = normalizeComfyBaseUrl(baseUrl, options.allowRemote === true)
  const errors = []
  try {
    await requestJson(normalized, '/queue', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ delete: [promptId] }),
    }, options.timeoutMs || 10000)
    return { cancelled: true, mode: 'queue-delete' }
  } catch (error) {
    errors.push(String(error && error.message ? error.message : error))
  }
  try {
    await requestJson(normalized, '/interrupt', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ prompt_id: promptId }),
    }, options.timeoutMs || 10000)
    return { cancelled: true, mode: 'interrupt' }
  } catch (error) {
    errors.push(String(error && error.message ? error.message : error))
  }
  return { cancelled: false, errors }
}

export function outputDirFor(projectDir, runId) {
  return join(resolve(projectDir), '.design-hub', 'workbench', 'outputs', runId)
}

export function extensionKind(filename) {
  const ext = extname(filename).toLowerCase()
  if (['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.svg'].includes(ext)) return 'image'
  if (['.mp4', '.webm', '.mov'].includes(ext)) return 'video'
  return 'other'
}

export function relativeOutputPath(projectDir, file) {
  const rel = relative(resolve(projectDir), resolve(file))
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel) ? rel.replace(/\\/g, '/') : file
}
