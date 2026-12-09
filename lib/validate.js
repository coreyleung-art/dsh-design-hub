/**
 * Deterministic design review. Pure functions only: no DOM, no network.
 *
 * `design_validate` is the delivery gate for the design-master skill. It turns
 * the standards in lib/standards.js into findings an agent can act on.
 */
import { SLOTS } from './catalog.js'
import { MANUAL_CHECKS, RULES, STANDARDS_VERSION } from './standards.js'

const REQUIRED_SLOTS = SLOTS.map((slot) => slot.id)
const COLOR_SLOTS = ['color.bg', 'color.surface', 'color.fg', 'color.fg.muted', 'color.border', 'color.brand']
const BASE_COLORS = new Set(['#ffffff', '#f7f8fa', '#16181d', '#6b7280', '#e3e6eb', '#4d6bfe', '#0b0d12', '#12151c', '#f2f4f8', '#9aa3b2', '#262b36', '#7c91ff'])
const BASELINE_BRAND = new Set(['#4d6bfe', '#7c91ff'])
const RULE_BY_ID = new Map(RULES.map((rule) => [rule.id, rule]))

// ------------------------------------------------------------------- colors

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function hexToRgba(hex) {
  const value = hex.replace('#', '')
  if (![3, 4, 6, 8].includes(value.length)) return null
  const expand = value.length <= 4
  const parts = []
  for (let index = 0; index < value.length; index += expand ? 1 : 2) {
    const chunk = expand ? value[index] + value[index] : value.slice(index, index + 2)
    parts.push(parseInt(chunk, 16))
  }
  if (parts.some((part) => Number.isNaN(part))) return null
  if (parts.length === 3) return { r: parts[0], g: parts[1], b: parts[2], a: 1 }
  if (parts.length === 4) return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] / 255 }
  return null
}

function channelToByte(raw) {
  const text = String(raw).trim()
  if (text.endsWith('%')) return clamp(Math.round((parseFloat(text) / 100) * 255), 0, 255)
  return clamp(Math.round(parseFloat(text)), 0, 255)
}

function hslToRgb(h, s, l) {
  const hue = ((h % 360) + 360) % 360
  const sat = clamp(s, 0, 1)
  const light = clamp(l, 0, 1)
  const c = (1 - Math.abs(2 * light - 1)) * sat
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
  const m = light - c / 2
  let rgb = [0, 0, 0]
  if (hue < 60) rgb = [c, x, 0]
  else if (hue < 120) rgb = [x, c, 0]
  else if (hue < 180) rgb = [0, c, x]
  else if (hue < 240) rgb = [0, x, c]
  else if (hue < 300) rgb = [x, 0, c]
  else rgb = [c, 0, x]
  return { r: Math.round((rgb[0] + m) * 255), g: Math.round((rgb[1] + m) * 255), b: Math.round((rgb[2] + m) * 255), a: 1 }
}

export function parseColor(value) {
  if (typeof value !== 'string') return null
  const text = value.trim().toLowerCase()
  if (text === '' || text === 'transparent' || text === 'currentcolor' || text.startsWith('var(')) return null
  if (text.startsWith('#')) return hexToRgba(text)
  const rgbMatch = text.match(/^rgba?\(([^)]+)\)$/)
  if (rgbMatch !== null) {
    const parts = rgbMatch[1].split(/[,/]/).map((part) => part.trim()).filter((part) => part !== '')
    if (parts.length < 3) return null
    const alpha = parts.length >= 4 ? clamp(parseFloat(parts[3]), 0, 1) : 1
    return { r: channelToByte(parts[0]), g: channelToByte(parts[1]), b: channelToByte(parts[2]), a: Number.isNaN(alpha) ? 1 : alpha }
  }
  const hslMatch = text.match(/^hsla?\(([^)]+)\)$/)
  if (hslMatch !== null) {
    const parts = hslMatch[1].split(/[,/]/).map((part) => part.trim()).filter((part) => part !== '')
    if (parts.length < 3) return null
    const hue = parseFloat(parts[0])
    const sat = parts[1].endsWith('%') ? parseFloat(parts[1]) / 100 : parseFloat(parts[1])
    const light = parts[2].endsWith('%') ? parseFloat(parts[2]) / 100 : parseFloat(parts[2])
    if ([hue, sat, light].some((part) => Number.isNaN(part))) return null
    return hslToRgb(hue, sat, light)
  }
  return null
}

function luminance(color) {
  const channel = (value) => {
    const normalized = value / 255
    return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b)
}

export function contrastRatio(foreground, background) {
  const a = parseColor(foreground)
  const b = parseColor(background)
  if (a === null || b === null || a.a < 0.95 || b.a < 0.95) return null
  const la = luminance(a)
  const lb = luminance(b)
  const lighter = Math.max(la, lb)
  const darker = Math.min(la, lb)
  return (lighter + 0.05) / (darker + 0.05)
}

// ------------------------------------------------------------------- tokens

function flattenInto(input, prefix, output) {
  if (input === null || input === undefined || typeof input !== 'object') return
  for (const [key, value] of Object.entries(input)) {
    if (key === '$extensions' || key === '$description' || key === '$type') continue
    if (key === 'dark' || key === 'darkTokens') continue
    const path = prefix === '' ? key : prefix + '.' + key
    if (value !== null && typeof value === 'object' && Object.prototype.hasOwnProperty.call(value, '$value')) {
      output.push({ path, value: value.$value, type: value.$type })
      continue
    }
    if (value !== null && typeof value === 'object') {
      flattenInto(value, path, output)
      continue
    }
    output.push({ path, value, type: undefined })
  }
}

export function flattenTokens(input) {
  if (typeof input === 'string') {
    try {
      return flattenTokens(JSON.parse(input))
    } catch (error) {
      return []
    }
  }
  const output = []
  flattenInto(input, '', output)
  return output
}

/** Resolve one semantic slot from flattened tokens (DTCG, flat, or CSS vars). */
export function findSlotValue(entries, slotId) {
  return findToken(entries, slotId)
}

function darkOf(input) {
  if (input === null || input === undefined || typeof input !== 'object') return []
  if (input.dark !== undefined) return flattenTokens(input.dark)
  if (input.darkTokens !== undefined) return flattenTokens(input.darkTokens)
  const extension = input.$extensions
  if (extension !== null && typeof extension === 'object') {
    const hub = extension['design-hub']
    if (hub !== null && typeof hub === 'object' && hub.dark !== undefined) return flattenTokens(hub.dark)
  }
  return []
}

function normalizePath(path) {
  return String(path)
    .toLowerCase()
    .replace(/^\$value\./, '')
    .replace(/^--/, '')
    .replace(/[_\-\s]+/g, '.')
    .replace(/\.+/g, '.')
    .replace(/^\.|\.$/g, '')
}

function findToken(entries, slotId) {
  const target = slotId.toLowerCase()
  const compact = target.replace(/\./g, '')
  for (const entry of entries) {
    const normalized = normalizePath(entry.path)
    if (normalized === target || normalized.endsWith('.' + target)) return entry.value
    if (normalized.replace(/\./g, '').endsWith(compact)) return entry.value
  }
  return undefined
}

function parseDimension(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value !== 'string') return null
  const match = value.trim().match(/^(-?\d*\.?\d+)\s*(px|rem|em)?$/i)
  if (match === null) return null
  const number = parseFloat(match[1])
  if (Number.isNaN(number)) return null
  const unit = (match[2] || 'px').toLowerCase()
  return unit === 'rem' || unit === 'em' ? number * 16 : number
}

function extractCssVariables(css) {
  const entries = []
  const regex = /(--[a-z0-9_-]+)\s*:\s*([^;{}]+)/gi
  let match
  while ((match = regex.exec(css)) !== null) {
    entries.push({ path: match[1], value: match[2].trim() })
  }
  return entries
}

function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1')
}

// ---------------------------------------------------------------- validator

export function validateDesign(input = {}) {
  const options = input !== null && typeof input === 'object' ? input : {}
  const css = typeof options.css === 'string' ? stripCssComments(options.css) : ''
  const markup = typeof options.markup === 'string' ? options.markup : ''
  const rawTokens = options.tokens
  const tokenEntries = flattenTokens(rawTokens)
  const darkEntries = darkOf(rawTokens)
  const cssVars = css === '' ? [] : extractCssVariables(css)
  const allEntries = tokenEntries.concat(cssVars)
  const findings = []
  const statuses = new Map()

  function mark(ruleId, status) {
    if (status === 'fail' || statuses.get(ruleId) === undefined) statuses.set(ruleId, status)
  }

  function add(ruleId, severity, where, expected, actual, fix) {
    const rule = RULE_BY_ID.get(ruleId)
    findings.push({
      ruleId,
      severity: severity || (rule === undefined ? 'warning' : rule.severity),
      category: rule === undefined ? 'general' : rule.category,
      title: rule === undefined ? ruleId : rule.title,
      where,
      expected,
      actual,
      fix,
    })
    mark(ruleId, 'fail')
  }

  if (tokenEntries.length === 0 && css === '' && markup === '' && darkEntries.length === 0) {
    return {
      ok: false,
      error: '没有可验证的输入：请提供 tokens、css 或 markup 至少一项。',
      standardsVersion: STANDARDS_VERSION,
      manual: MANUAL_CHECKS,
    }
  }

  // --- required slots
  if (tokenEntries.length > 0) {
    const missing = REQUIRED_SLOTS.filter((slotId) => findToken(allEntries, slotId) === undefined)
    if (missing.length > 0) {
      add('token.required-slots', 'warning', 'tokens', '覆盖 12 个语义槽位', '缺 ' + missing.join(', '), '补齐缺失槽位，或明确标记本项目只消费部分令牌。')
    } else {
      mark('token.required-slots', 'pass')
    }
  } else {
    mark('token.required-slots', 'skip')
  }

  // --- contrast
  const pairs = [
    { fg: 'color.fg', bg: 'color.bg', severity: 'error', rule: 'color.contrast.text', label: '主文本 / 页面背景', min: 4.5 },
    { fg: 'color.fg', bg: 'color.surface', severity: 'error', rule: 'color.contrast.text', label: '主文本 / 卡片表面', min: 4.5 },
    { fg: 'color.fg.muted', bg: 'color.bg', severity: 'error', rule: 'color.contrast.text', label: '次文本 / 页面背景', min: 4.5 },
    { fg: 'color.fg.muted', bg: 'color.surface', severity: 'error', rule: 'color.contrast.text', label: '次文本 / 卡片表面', min: 4.5 },
    { fg: 'color.brand', bg: 'color.bg', severity: 'error', rule: 'color.contrast.ui', label: '品牌色 / 页面背景', min: 3.0 },
  ]
  let contrastChecked = 0
  for (const pair of pairs) {
    const fg = findToken(allEntries, pair.fg)
    const bg = findToken(allEntries, pair.bg)
    const ratio = contrastRatio(fg, bg)
    if (ratio === null) continue
    contrastChecked += 1
    if (ratio < pair.min) {
      add(pair.rule, pair.severity, pair.label, pair.min.toFixed(1) + ':1', ratio.toFixed(2) + ':1', '调整前景或背景令牌；不要用降低不透明度来“凑”对比度。')
    } else if (pair.rule === 'color.contrast.ui' && ratio < 4.5) {
      add(pair.rule, 'warning', pair.label + '（作为正文时）', '4.5:1（正文）/ 3:1（UI）', ratio.toFixed(2) + ':1', '品牌色只用于大字/控件边界，正文改用 fg；或加深品牌色。')
    }
  }
  if (contrastChecked > 0) mark('color.contrast.text', statuses.get('color.contrast.text') === 'fail' ? 'fail' : 'pass')
  else { mark('color.contrast.text', 'skip') }
  if (contrastChecked > 0) mark('color.contrast.ui', statuses.get('color.contrast.ui') === 'fail' ? 'fail' : 'pass')
  else { mark('color.contrast.ui', 'skip') }

  // --- placeholder brand
  const brand = findToken(allEntries, 'color.brand')
  if (typeof brand === 'string' && BASELINE_BRAND.has(brand.trim().toLowerCase())) {
    add('color.placeholder-brand', 'warning', 'color.brand', '真实品牌色', brand, '把品牌色替换为项目实际值，并保留来源令牌注释。')
  } else if (brand !== undefined) {
    mark('color.placeholder-brand', 'pass')
  } else {
    mark('color.placeholder-brand', 'skip')
  }

  // --- dark parity
  if (darkEntries.length > 0) {
    const missingDark = COLOR_SLOTS.filter((slotId) => findToken(darkEntries, slotId) === undefined)
    if (missingDark.length > 0) {
      add('token.dark-parity', 'warning', 'dark tokens', COLOR_SLOTS.join(', '), '缺 ' + missingDark.join(', '), '补齐暗色颜色槽位，保证明暗模式语义一一对应。')
    } else {
      mark('token.dark-parity', 'pass')
    }
  } else {
    mark('token.dark-parity', 'skip')
  }

  // --- type sizes
  const fontSizes = []
  for (const entry of tokenEntries) {
    const path = normalizePath(entry.path)
    if (!/(^|\.)(text|fontsize|font-size)(\.|$)/.test(path) && !/(^|\.)text\./.test(path)) continue
    const size = parseDimension(entry.value)
    if (size !== null) fontSizes.push({ path: entry.path, size })
  }
  const cssFontSizes = []
  const fontRegex = /font-size\s*:\s*(-?\d*\.?\d+)\s*(px|rem|em)/gi
  let fontMatch
  while ((fontMatch = fontRegex.exec(css)) !== null) {
    const number = parseFloat(fontMatch[1])
    const size = fontMatch[2].toLowerCase() === 'px' ? number : number * 16
    cssFontSizes.push({ path: 'css', size })
  }
  const allFontSizes = fontSizes.concat(cssFontSizes)
  if (allFontSizes.length > 0) {
    const small = allFontSizes.filter((entry) => entry.size < 12)
    if (small.length > 0) {
      add('type.min-size', 'error', small.map((entry) => entry.path).slice(0, 5).join(', '), '≥ 12px', small.map((entry) => entry.size + 'px').slice(0, 5).join(', '), '正文/控件字号至少 12px；优先 14–16px。')
    } else {
      mark('type.min-size', 'pass')
    }
  } else {
    mark('type.min-size', 'skip')
  }

  // --- spacing grid
  const spacingIssues = []
  for (const entry of tokenEntries) {
    const path = normalizePath(entry.path)
    if (!/(^|\.)(space|spacing|padding|gap|margin)(\.|$)/.test(path)) continue
    const size = parseDimension(entry.value)
    if (size !== null && Math.abs(size) >= 4 && Math.abs(size) % 4 !== 0) spacingIssues.push(entry.path + '=' + entry.value)
  }
  const spacingRegex = /\b(padding|margin|gap|row-gap|column-gap)\s*:\s*([^;{}]+)/gi
  let spacingMatch
  while ((spacingMatch = spacingRegex.exec(css)) !== null) {
    const values = spacingMatch[2].match(/-?\d*\.?\d+\s*(px|rem|em)/gi) || []
    for (const value of values) {
      const size = parseDimension(value)
      if (size !== null && Math.abs(size) >= 4 && Math.abs(size) % 4 !== 0) spacingIssues.push('css ' + spacingMatch[1] + ': ' + value.trim())
    }
  }
  if (spacingIssues.length > 0) {
    add('space.grid', 'warning', spacingIssues.slice(0, 5).join(', '), '4px 网格', spacingIssues.slice(0, 5).join(', '), '改为 4 的倍数（4/8/12/16/24/32），保留设计意图。')
  } else if (tokenEntries.length > 0 || css !== '') {
    mark('space.grid', 'pass')
  } else {
    mark('space.grid', 'skip')
  }

  // --- hardcoded colors in CSS
  const hardcoded = []
  const colorRegex = /#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\b|rgba?\([^)]*\)|hsla?\([^)]*\)/gi
  css.split('\n').forEach((line, index) => {
    const trimmed = line.trim()
    if (trimmed.startsWith('--')) return
    if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) return
    const matches = trimmed.match(colorRegex)
    if (matches !== null && matches.length > 0) hardcoded.push('L' + (index + 1) + ': ' + matches.slice(0, 3).join(' '))
  })
  if (hardcoded.length > 0) {
    add('color.hardcoded', 'warning', hardcoded.slice(0, 6).join(' | '), 'var(--token)', hardcoded.length + ' 处硬编码颜色', '把颜色收敛到语义令牌；装饰性渐变/插图可加注释豁免。')
  } else if (css !== '') {
    mark('color.hardcoded', 'pass')
  } else {
    mark('color.hardcoded', 'skip')
  }

  // --- placeholder CSS values
  const baselineHits = cssVars.filter((entry) => BASE_COLORS.has(String(entry.value).trim().toLowerCase()))
  if (baselineHits.length >= 4 || baselineHits.some((entry) => /brand/i.test(entry.path) && BASELINE_BRAND.has(String(entry.value).trim().toLowerCase()))) {
    add('css.placeholder-value', 'warning', 'tokens.css', '品牌化后的令牌值', baselineHits.length + ' 个基线值仍在', '替换基线值；若为示例文件，标注 demo 并在交付前覆盖。')
  } else if (css !== '') {
    mark('css.placeholder-value', 'pass')
  } else {
    mark('css.placeholder-value', 'skip')
  }

  // --- focus
  const interactive = /<(button|a|input|select|textarea)\b/i.test(markup) || /\b(button|a|input|select|textarea|\.btn)\b\s*[:{]/i.test(css)
  if (interactive) {
    const hasFocus = /:focus-visible\b/.test(css) || (/:focus\b/.test(css) && /outline\s*:\s*(?!none)/i.test(css))
    const outlineNone = /outline\s*:\s*none/i.test(css)
    if (!hasFocus) {
      add('state.focus-visible', 'error', css === '' ? 'markup（未提供 CSS）' : 'css', ':focus-visible { outline: 2px solid ... }', outlineNone ? 'outline:none 且无替代' : '未发现焦点样式', '增加可见焦点环，并与背景保持 ≥3:1 对比；不要全局禁用 outline。')
    } else if (outlineNone && !/:focus-visible\b/.test(css)) {
      add('state.focus-visible', 'error', 'css', 'outline:none 之外的焦点样式', 'outline:none', '为 :focus-visible 恢复 outline 或 box-shadow。')
    } else {
      mark('state.focus-visible', 'pass')
    }
  } else {
    mark('state.focus-visible', 'skip')
  }

  // --- reduced motion
  if (/(transition|animation)\s*:/i.test(css)) {
    if (!/prefers-reduced-motion/i.test(css)) {
      add('motion.reduced', 'warning', 'css', '@media (prefers-reduced-motion: reduce)', '未提供降级', '在 reduce 下关闭或缩短动画；保留状态变化但去掉位移/缩放。')
    } else {
      mark('motion.reduced', 'pass')
    }
  } else {
    mark('motion.reduced', 'skip')
  }

  // --- markup a11y
  if (markup !== '') {
    const images = []
    const imageRegex = /<img\b([^>]*)>/gi
    let imageMatch
    while ((imageMatch = imageRegex.exec(markup)) !== null) {
      if (!/\balt\s*=/.test(imageMatch[1])) images.push(imageMatch[0].slice(0, 60))
    }
    if (images.length > 0) {
      add('a11y.alt-text', 'warning', images.slice(0, 3).join(' | '), 'alt 属性', images.length + ' 张图片缺 alt', '内容图片写 alt；装饰图片写 alt=""。')
    } else {
      mark('a11y.alt-text', 'pass')
    }

    const unlabeled = []
    const buttonRegex = /<button\b([^>]*)>([\s\S]*?)<\/button>/gi
    let buttonMatch
    while ((buttonMatch = buttonRegex.exec(markup)) !== null) {
      const attrs = buttonMatch[1]
      if (/\baria-label(?:ledby)?\s*=|\btitle\s*=/i.test(attrs)) continue
      const text = buttonMatch[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
      if (text === '') unlabeled.push(buttonMatch[0].slice(0, 60))
    }
    if (unlabeled.length > 0) {
      add('a11y.button-label', 'error', unlabeled.slice(0, 3).join(' | '), '可见文本或 aria-label', unlabeled.length + ' 个按钮无可访问名称', '图标按钮补 aria-label；不要用 title 当唯一名称。')
    } else {
      mark('a11y.button-label', 'pass')
    }

    const clickTargets = []
    const clickRegex = /<(div|span)\b([^>]*\bonClick\b[^>]*)>/gi
    let clickMatch
    while ((clickMatch = clickRegex.exec(markup)) !== null) {
      clickTargets.push(clickMatch[0].slice(0, 60))
    }
    if (clickTargets.length > 0) {
      add('a11y.click-target', 'warning', clickTargets.slice(0, 3).join(' | '), 'button / a，或 role+tabIndex+键盘处理', clickTargets.length + ' 个非交互元素绑定了点击', '改用 button；若必须用 div，补 role、tabIndex 与 Enter/Space 处理。')
    } else {
      mark('a11y.click-target', 'pass')
    }
  } else {
    mark('a11y.alt-text', 'skip')
    mark('a11y.button-label', 'skip')
    mark('a11y.click-target', 'skip')
  }

  const errors = findings.filter((finding) => finding.severity === 'error').length
  const warnings = findings.filter((finding) => finding.severity === 'warning').length
  const infos = findings.filter((finding) => finding.severity === 'info').length
  const score = Math.max(0, 100 - errors * 15 - warnings * 5 - infos * 1)
  const verdict = errors > 0 ? 'fail' : warnings > 0 ? 'warn' : 'pass'

  const checks = RULES.map((rule) => ({
    ruleId: rule.id,
    status: statuses.get(rule.id) || 'skip',
    title: rule.title,
  }))

  return {
    ok: true,
    standardsVersion: STANDARDS_VERSION,
    verdict,
    score,
    summary: { errors, warnings, infos, passed: checks.filter((check) => check.status === 'pass').length, skipped: checks.filter((check) => check.status === 'skip').length, manual: MANUAL_CHECKS.length },
    findings,
    checks,
    manual: MANUAL_CHECKS.map((check) => ({ ...check, status: 'todo' })),
    next: buildNext(verdict, errors, warnings),
  }
}

function buildNext(verdict, errors, warnings) {
  if (verdict === 'fail') return ['修复所有 error 后重新运行 design_validate；不要带着 error 交付。']
  if (warnings > 0) return ['逐条处理 warning，或在 ReviewReport 中说明已接受的权衡。', '完成 manual 清单并记录结论。']
  return ['自动化检查通过；仍需完成 manual 清单（触控、状态、响应式、文案、许可）。']
}
