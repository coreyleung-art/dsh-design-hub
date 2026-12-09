/**
 * Token document adapters — accept what design tools actually export.
 *
 * Supported shapes:
 * - W3C DTCG (nested `$value` / `$type`)
 * - flat key/value maps
 * - Tokens Studio for Figma (`global`, `light`, `dark` sets with `value`/`type`)
 * - Figma Variables JSON (`variables` / `meta.variables` + `valuesByMode`)
 *
 * Output is always a flat map plus a separate dark map, so the rest of the
 * pipeline (coverage, validation, export) does not need to know the source.
 */
export const TOKEN_FORMATS = ['auto', 'dtcg', 'tokens-studio', 'figma', 'flat']

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function parseInput(input) {
  if (typeof input === 'string') {
    try {
      return JSON.parse(input)
    } catch (error) {
      return undefined
    }
  }
  return input
}

function hasKey(node, key, depth = 0) {
  if (!isObject(node) || depth > 7) return false
  if (Object.prototype.hasOwnProperty.call(node, key)) return true
  return Object.values(node).some((child) => hasKey(child, key, depth + 1))
}

function hasValueToken(node, depth = 0) {
  if (!isObject(node) || depth > 7) return false
  if (Object.prototype.hasOwnProperty.call(node, 'value') && !Object.prototype.hasOwnProperty.call(node, '$value')) return true
  return Object.values(node).some((child) => hasValueToken(child, depth + 1))
}

function extractDark(raw) {
  if (!isObject(raw)) return {}
  if (isObject(raw.dark)) return raw.dark
  if (isObject(raw.darkTokens)) return raw.darkTokens
  const extension = raw.$extensions
  if (isObject(extension) && isObject(extension['design-hub']) && isObject(extension['design-hub'].dark)) {
    return extension['design-hub'].dark
  }
  return {}
}

function colorToHex(value) {
  if (typeof value === 'string' && value.startsWith('#')) return value
  if (!isObject(value) || typeof value.r !== 'number' || typeof value.g !== 'number' || typeof value.b !== 'number') return undefined
  const toByte = (part) => Math.max(0, Math.min(255, Math.round(part <= 1 ? part * 255 : part)))
  const r = toByte(value.r).toString(16).padStart(2, '0')
  const g = toByte(value.g).toString(16).padStart(2, '0')
  const b = toByte(value.b).toString(16).padStart(2, '0')
  const a = typeof value.a === 'number' && value.a < 1 ? Math.round(value.a * 255).toString(16).padStart(2, '0') : ''
  return '#' + r + g + b + a
}

function normalizeFigmaValue(variable, value) {
  if (isObject(value) && Object.prototype.hasOwnProperty.call(value, 'value')) return value.value
  const type = typeof variable.resolvedType === 'string' ? variable.resolvedType : ''
  if (type === 'COLOR' || isObject(value)) {
    const hex = colorToHex(value)
    if (hex !== undefined) return hex
  }
  if (type === 'FLOAT' && typeof value === 'number') {
    const name = String(variable.name || '').toLowerCase()
    return /(space|spacing|radius|size|font|gap|padding|margin)/.test(name) ? value + 'px' : value
  }
  if (typeof value === 'boolean') return value
  if (value === null || value === undefined) return undefined
  return String(value)
}

function normalizeFigma(raw) {
  const variables = Array.isArray(raw.variables)
    ? raw.variables
    : isObject(raw.meta) && Array.isArray(raw.meta.variables)
      ? raw.meta.variables
      : isObject(raw.meta) && isObject(raw.meta.variables)
        ? Object.values(raw.meta.variables)
        : isObject(raw.variables)
          ? Object.values(raw.variables)
          : undefined
  if (!Array.isArray(variables) || variables.length === 0) {
    return { ok: false, error: 'Figma Variables 文档里找不到 variables 数组。' }
  }
  const collections = Array.isArray(raw.variableCollections)
    ? raw.variableCollections
    : isObject(raw.meta) && Array.isArray(raw.meta.variableCollections)
      ? raw.meta.variableCollections
      : []
  const modeNames = new Map()
  for (const collection of collections) {
    const modes = Array.isArray(collection.modes) ? collection.modes : []
    for (const mode of modes) {
      if (mode !== null && mode !== undefined && typeof mode.modeId === 'string') modeNames.set(mode.modeId, String(mode.name || ''))
    }
  }
  const base = {}
  const dark = {}
  const warnings = []
  for (const variable of variables) {
    if (!isObject(variable) || typeof variable.name !== 'string') continue
    const name = variable.name.trim().replace(/\//g, '.')
    const values = isObject(variable.valuesByMode) ? variable.valuesByMode : {}
    if (Object.keys(values).length === 0) {
      warnings.push('跳过无 valuesByMode 的变量：' + variable.name)
      continue
    }
    let assigned = false
    for (const [modeId, rawValue] of Object.entries(values)) {
      const modeName = modeNames.get(modeId) || modeId
      const value = normalizeFigmaValue(variable, rawValue)
      if (value === undefined) continue
      if (/dark|night|深色/i.test(modeName)) {
        dark[name] = value
        assigned = true
      } else if (!assigned) {
        base[name] = value
        assigned = true
      }
    }
    if (!assigned) warnings.push('跳过无法解析的变量：' + variable.name)
  }
  return { ok: true, format: 'figma', tokens: base, dark, warnings }
}

function resolveAlias(value, map, seen = new Set(), depth = 0) {
  if (depth > 8) return value
  if (typeof value !== 'string') return value
  const match = /^\{([^}]+)\}$/.exec(value.trim())
  if (match === null) return value
  const key = match[1].trim()
  if (seen.has(key)) return value
  const target = map.get(key)
  if (target === undefined) return value
  const nextSeen = new Set(seen)
  nextSeen.add(key)
  return resolveAlias(target, map, nextSeen, depth + 1)
}

function normalizeTokensStudio(raw) {
  const base = {}
  const dark = {}
  const rawMap = new Map()
  const SET_NAMES = /^(global|core|semantic|light|dark|theme|primitive|alias|component|mode|brand|base)$/i
  const sets = Object.keys(raw).filter((key) => !key.startsWith('$') && SET_NAMES.test(key) && isObject(raw[key]) && hasValueToken(raw[key]))

  function walk(node, path, target, isDark) {
    if (!isObject(node)) return
    if (Object.prototype.hasOwnProperty.call(node, 'value')) {
      const key = path.join('.')
      if (key === '') return
      target[key] = node.value
      rawMap.set(key, node.value)
      return
    }
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith('$')) continue
      if (!isObject(child)) continue
      walk(child, path.concat(key), target, isDark)
    }
  }

  if (sets.length === 0) {
    walk(raw, [], base, false)
  } else {
    for (const set of sets) {
      const isDark = /dark|night|深色/i.test(set)
      walk(raw[set], [], isDark ? dark : base, isDark)
    }
  }
  const resolvedBase = {}
  for (const [key, value] of Object.entries(base)) resolvedBase[key] = resolveAlias(value, rawMap)
  const resolvedDark = {}
  for (const [key, value] of Object.entries(dark)) resolvedDark[key] = resolveAlias(value, rawMap)
  return { ok: true, format: 'tokens-studio', tokens: resolvedBase, dark: resolvedDark, warnings: [] }
}

export function normalizeTokenDocument(input, format = 'auto') {
  const raw = parseInput(input)
  if (!isObject(raw)) {
    return { ok: false, error: '令牌文档必须是对象或 JSON 字符串。' }
  }
  const requested = TOKEN_FORMATS.includes(format) ? format : 'auto'
  const isFigma = Array.isArray(raw.variables) || (isObject(raw.meta) && (Array.isArray(raw.meta.variables) || isObject(raw.meta.variables)))
  const isDtcg = hasKey(raw, '$value') || hasKey(raw, '$type')
  const isTokensStudio = !isDtcg && !isFigma && hasValueToken(raw)

  if (requested === 'figma' || (requested === 'auto' && isFigma)) {
    const result = normalizeFigma(raw)
    return result.ok === true ? result : result
  }
  if (requested === 'dtcg' || (requested === 'auto' && isDtcg)) {
    return { ok: true, format: 'dtcg', tokens: raw, dark: extractDark(raw), warnings: [] }
  }
  if (requested === 'tokens-studio' || (requested === 'auto' && isTokensStudio)) {
    return normalizeTokensStudio(raw)
  }
  if (requested === 'flat' || requested === 'auto') {
    return { ok: true, format: 'flat', tokens: raw, dark: extractDark(raw), warnings: [] }
  }
  return { ok: false, error: '无法识别令牌格式；请显式传 format。' }
}

export function renderAdapterSummary(normalized) {
  if (normalized === null || normalized === undefined || normalized.ok !== true) {
    return '格式适配失败：' + String(normalized?.error ?? '未知错误')
  }
  const baseCount = isObject(normalized.tokens) ? Object.keys(normalized.tokens).length : 0
  const darkCount = isObject(normalized.dark) ? Object.keys(normalized.dark).length : 0
  return normalized.format + ' · 基础令牌 ' + String(baseCount) + ' · 暗色令牌 ' + String(darkCount) + (normalized.warnings.length > 0 ? ' · ' + String(normalized.warnings.length) + ' warning' : '')
}
