/**
 * Project design memory — `.design-hub/context.json` in the session workspace.
 *
 * This is deliberately a small, inspectable file rather than a hidden database:
 * it records the chosen system, brand values, token settings, accepted
 * exceptions and review outcomes so a later agent does not re-decide them.
 */
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

export const CONTEXT_VERSION = 1
export const CONTEXT_RELATIVE = '.design-hub/context.json'

export function contextPath(projectDir) {
  return join(resolve(projectDir), '.design-hub', 'context.json')
}

export function emptyContext(project = '') {
  return {
    version: CONTEXT_VERSION,
    project: String(project || ''),
    updatedAt: '',
    systemId: '',
    brand: { primary: '', font: '', logo: '' },
    tokens: { source: '', prefix: 'app', dark: false },
    decisions: [],
    exceptions: [],
    reviews: [],
  }
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function normalizeContext(raw) {
  const base = emptyContext()
  if (!isObject(raw)) return base
  return {
    version: CONTEXT_VERSION,
    project: typeof raw.project === 'string' ? raw.project : '',
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : '',
    systemId: typeof raw.systemId === 'string' ? raw.systemId : '',
    brand: {
      primary: typeof raw.brand?.primary === 'string' ? raw.brand.primary : '',
      font: typeof raw.brand?.font === 'string' ? raw.brand.font : '',
      logo: typeof raw.brand?.logo === 'string' ? raw.brand.logo : '',
    },
    tokens: {
      source: typeof raw.tokens?.source === 'string' ? raw.tokens.source : '',
      prefix: typeof raw.tokens?.prefix === 'string' ? raw.tokens.prefix : 'app',
      dark: raw.tokens?.dark === true,
    },
    decisions: Array.isArray(raw.decisions) ? raw.decisions.filter(isObject).slice(-50) : [],
    exceptions: Array.isArray(raw.exceptions) ? raw.exceptions.filter(isObject).slice(-50) : [],
    reviews: Array.isArray(raw.reviews) ? raw.reviews.filter(isObject).slice(-50) : [],
  }
}

export function readContext(projectDir) {
  const path = contextPath(projectDir)
  try {
    const parsed = JSON.parse(readFileSync(path, 'utf8'))
    return { exists: true, path, context: normalizeContext(parsed) }
  } catch (error) {
    if (error !== null && error !== undefined && error.code === 'ENOENT') {
      return { exists: false, path, context: emptyContext() }
    }
    return { exists: false, path, context: emptyContext(), error: String(error && error.message ? error.message : error) }
  }
}

export function writeContext(projectDir, context) {
  const path = contextPath(projectDir)
  const normalized = normalizeContext(context)
  normalized.updatedAt = new Date().toISOString()
  mkdirSync(dirname(path), { recursive: true })
  const temp = path + '.tmp-' + String(process.pid)
  writeFileSync(temp, JSON.stringify(normalized, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 })
  renameSync(temp, path)
  return { path, context: normalized }
}

export function mergePatch(context, patch) {
  const next = normalizeContext(context)
  if (!isObject(patch)) return next
  if (typeof patch.project === 'string') next.project = patch.project
  if (typeof patch.systemId === 'string') next.systemId = patch.systemId
  if (isObject(patch.brand)) {
    for (const key of ['primary', 'font', 'logo']) {
      if (typeof patch.brand[key] === 'string') next.brand[key] = patch.brand[key]
    }
  }
  if (isObject(patch.tokens)) {
    if (typeof patch.tokens.source === 'string') next.tokens.source = patch.tokens.source
    if (typeof patch.tokens.prefix === 'string') next.tokens.prefix = patch.tokens.prefix
    if (typeof patch.tokens.dark === 'boolean') next.tokens.dark = patch.tokens.dark
  }
  return next
}

export function appendEntry(context, entry) {
  const next = normalizeContext(context)
  if (!isObject(entry)) return next
  const kind = entry.kind
  const at = new Date().toISOString()
  if (kind === 'decision') {
    next.decisions.push({
      at,
      title: String(entry.title || '').slice(0, 120),
      summary: String(entry.summary || '').slice(0, 600),
      systemId: String(entry.systemId || next.systemId || ''),
    })
    if (typeof entry.systemId === 'string' && entry.systemId !== '') next.systemId = entry.systemId
  } else if (kind === 'exception') {
    next.exceptions.push({
      at,
      rule: String(entry.rule || '').slice(0, 120),
      reason: String(entry.reason || '').slice(0, 600),
    })
  } else if (kind === 'review') {
    next.reviews.push({
      at,
      score: Number.isFinite(entry.score) ? entry.score : null,
      verdict: String(entry.verdict || '').slice(0, 20),
      summary: String(entry.summary || '').slice(0, 600),
    })
  }
  return next
}

export function resetContext(projectDir) {
  const path = contextPath(projectDir)
  try {
    rmSync(path, { force: true })
  } catch (error) {
    return { ok: false, path, error: String(error && error.message ? error.message : error) }
  }
  return { ok: true, path }
}

export function formatContext(value) {
  if (value === null || value === undefined || value.ok !== true) {
    return '设计记忆读取失败：' + String(value?.error ?? '未知错误')
  }
  const context = value.context
  const lines = []
  lines.push('# Design context · ' + (context.project || '（未命名项目）'))
  lines.push('')
  lines.push('- 文件：`' + value.path + '` · ' + (value.exists ? '已存在' : '尚不存在'))
  if (value.service !== undefined) lines.push('- designHub service：' + (value.service.available ? '可用 · ' + String(value.service.version || '') : '不可用'))
  lines.push('- 设计系统：' + (context.systemId || '未记录'))
  lines.push('- 品牌：' + [context.brand.primary, context.brand.font, context.brand.logo].filter(Boolean).join(' · ') || '未记录')
  lines.push('- 令牌：' + (context.tokens.source || '—') + ' · 前缀 --' + context.tokens.prefix + '-* · 暗色 ' + (context.tokens.dark ? '是' : '否'))
  lines.push('')
  const sections = [
    ['决策', context.decisions, (item) => (item.title || '') + (item.summary ? ' — ' + item.summary : '')],
    ['例外', context.exceptions, (item) => (item.rule || '') + '：' + (item.reason || '')],
    ['评审', context.reviews, (item) => (item.verdict || '') + ' ' + String(item.score ?? '') + ' — ' + (item.summary || '')],
  ]
  for (const [title, items, render] of sections) {
    lines.push('## ' + title + '（' + String(items.length) + '）')
    lines.push('')
    if (items.length === 0) lines.push('- 无')
    else for (const item of items.slice(-8)) lines.push('- ' + item.at + ' · ' + render(item))
    lines.push('')
  }
  return lines.join('\n')
}
