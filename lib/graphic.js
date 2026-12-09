/**
 * Graphic / print capability pack — format presets and deterministic preflight.
 *
 * It does not render PDFs or convert colors. It gives agents a shared print
 * contract (size, bleed, safe area, DPI, color space, pages) and checks the
 * metadata before handoff.
 */
export const PRINT_FORMATS = [
  {
    id: 'a2-poster',
    label: 'A2 海报',
    usage: 'print',
    widthMm: 420,
    heightMm: 594,
    bleedMm: 3,
    safeMm: 8,
    dpi: 300,
    colorSpace: 'cmyk',
  },
  {
    id: 'a3-poster',
    label: 'A3 海报',
    usage: 'print',
    widthMm: 297,
    heightMm: 420,
    bleedMm: 3,
    safeMm: 8,
    dpi: 300,
    colorSpace: 'cmyk',
  },
  {
    id: 'a4-flyer',
    label: 'A4 传单',
    usage: 'print',
    widthMm: 210,
    heightMm: 297,
    bleedMm: 3,
    safeMm: 6,
    dpi: 300,
    colorSpace: 'cmyk',
  },
  {
    id: 'business-card',
    label: '名片 85×54',
    usage: 'print',
    widthMm: 85,
    heightMm: 54,
    bleedMm: 3,
    safeMm: 4,
    dpi: 300,
    colorSpace: 'cmyk',
  },
  {
    id: 'social-square',
    label: '社媒方图 1080',
    usage: 'screen',
    widthPx: 1080,
    heightPx: 1080,
    dpi: 72,
    colorSpace: 'rgb',
  },
  {
    id: 'social-story',
    label: '社媒竖版 1080×1920',
    usage: 'screen',
    widthPx: 1080,
    heightPx: 1920,
    dpi: 72,
    colorSpace: 'rgb',
  },
  {
    id: 'a4-editorial',
    label: 'A4 画册内页',
    usage: 'print',
    widthMm: 210,
    heightMm: 297,
    bleedMm: 5,
    safeMm: 10,
    dpi: 300,
    colorSpace: 'cmyk',
  },
  {
    id: 'package-custom',
    label: '包装（自定义）',
    usage: 'print',
    widthMm: 200,
    heightMm: 300,
    bleedMm: 3,
    safeMm: 8,
    dpi: 300,
    colorSpace: 'cmyk',
  },
]

export const PRINT_CHANNELS = ['poster', 'flyer', 'social', 'editorial', 'packaging', 'business-card', 'other']

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

export function findPrintFormat(id) {
  return PRINT_FORMATS.find((format) => format.id === id)
}

export function planGraphic(input = {}) {
  const format = typeof input.formatId === 'string' ? findPrintFormat(input.formatId) : undefined
  if (input.formatId !== undefined && format === undefined) {
    return { ok: false, error: '未知平面格式：' + input.formatId }
  }
  const base = format || {}
  const usage = input.usage === 'screen' || input.usage === 'print'
    ? input.usage
    : (base.usage === 'screen' ? 'screen' : 'print')
  const widthMm = number(input.widthMm, base.widthMm || 0)
  const heightMm = number(input.heightMm, base.heightMm || 0)
  const widthPx = number(input.widthPx, base.widthPx || 0)
  const heightPx = number(input.heightPx, base.heightPx || 0)
  const dpi = number(input.dpi, base.dpi || (usage === 'print' ? 300 : 72))
  const bleedMm = number(input.bleedMm, base.bleedMm || (usage === 'print' ? 3 : 0))
  const safeMm = number(input.safeMm, base.safeMm || (usage === 'print' ? 6 : 0))
  const colorSpace = typeof input.colorSpace === 'string' && input.colorSpace !== ''
    ? input.colorSpace
    : (base.colorSpace || (usage === 'print' ? 'cmyk' : 'rgb'))
  const pages = Math.max(1, Math.min(256, Math.round(number(input.pages, 1))))
  const plan = {
    formatId: format === undefined ? 'custom' : format.id,
    usage,
    widthMm,
    heightMm,
    widthPx,
    heightPx,
    dpi,
    bleedMm,
    safeMm,
    colorSpace,
    pages,
    icc: typeof input.icc === 'string' ? input.icc : '',
    pdfx: input.pdfx === true,
    fontsEmbedded: input.fontsEmbedded !== false,
  }
  const risks = []
  if (usage === 'print' && dpi < 300) risks.push('印刷稿 DPI 低于 300，细字与图像可能发虚。')
  if (usage === 'print' && bleedMm < 3) risks.push('出血小于 3mm，裁切偏移会出现白边。')
  if (usage === 'print' && colorSpace === 'rgb') risks.push('印刷稿为 RGB；交付前需按印厂 ICC 转 CMYK。')
  if (usage === 'screen' && colorSpace === 'cmyk') risks.push('屏幕稿为 CMYK；显示会偏色。')
  if (widthMm === 0 && widthPx === 0) risks.push('缺少成品尺寸。')
  return {
    ok: true,
    plan,
    risks,
    next: {
      tool: 'design_graphic',
      args: { action: 'preflight', print: plan, images: input.images || [] },
      why: '把尺寸/出血/DPI/色彩/图片有效 DPI 过一遍印前检查',
    },
  }
}

function finding(ruleId, severity, where, expected, actual, fix) {
  return { ruleId, severity, where, expected, actual, fix }
}

function imageDpi(image) {
  const widthPx = number(image.widthPx, 0)
  const placedWidthMm = number(image.placedWidthMm, 0)
  if (widthPx <= 0 || placedWidthMm <= 0) return 0
  return widthPx / (placedWidthMm / 25.4)
}

export function preflightGraphic(input = {}) {
  const print = isObject(input.print) ? input.print : {}
  const format = typeof print.formatId === 'string' ? findPrintFormat(print.formatId) : undefined
  const usage = print.usage === 'screen' ? 'screen' : (format?.usage === 'screen' ? 'screen' : 'print')
  const dpi = number(print.dpi, usage === 'print' ? 300 : 72)
  const bleed = number(print.bleedMm, usage === 'print' ? 3 : 0)
  const safe = number(print.safeMm, usage === 'print' ? 6 : 0)
  const colorSpace = typeof print.colorSpace === 'string' ? print.colorSpace.toLowerCase() : (usage === 'print' ? 'cmyk' : 'rgb')
  const pages = Math.max(1, Math.round(number(print.pages, 1)))
  const findings = []
  if (usage === 'print' && dpi < 300) {
    findings.push(finding('print.dpi', 'error', 'print.dpi', '>= 300', String(dpi), '提高分辨率或缩小成品尺寸；不要用插值伪造细节。'))
  }
  if (usage === 'print' && bleed < 3) {
    findings.push(finding('print.bleed', 'error', 'print.bleedMm', '>= 3mm', String(bleed), '把背景/图片延展到出血线外 3mm。'))
  }
  if (usage === 'print' && safe <= 0) {
    findings.push(finding('print.safe-area', 'warning', 'print.safeMm', '> 0mm', String(safe), '设置安全区，文字与关键信息不要贴边。'))
  }
  if (usage === 'print' && colorSpace !== 'cmyk') {
    findings.push(finding('print.color-space', 'error', 'print.colorSpace', 'cmyk', colorSpace, '交付印厂前按目标 ICC 转 CMYK，并保留色彩配置说明。'))
  }
  if (usage === 'screen' && colorSpace === 'cmyk') {
    findings.push(finding('print.screen-color', 'warning', 'print.colorSpace', 'rgb', colorSpace, '屏幕交付使用 sRGB。'))
  }
  if (print.fontsEmbedded === false) {
    findings.push(finding('print.fonts-embedded', 'warning', 'print.fontsEmbedded', 'true', 'false', '导出 PDF 时嵌入字体，或转曲并保留可编辑源文件。'))
  }
  if (print.pdfx === false && usage === 'print') {
    findings.push(finding('print.pdfx', 'info', 'print.pdfx', 'true for print handoff', 'false', '按印厂要求导出 PDF/X-4 或 PDF/X-1a。'))
  }
  const images = Array.isArray(input.images) ? input.images : Array.isArray(print.images) ? print.images : []
  for (const [index, image] of images.entries()) {
    if (!isObject(image)) continue
    const effective = imageDpi(image)
    const target = number(image.targetDpi, dpi)
    if (effective === 0) {
      findings.push(finding('print.image-size', 'warning', 'images[' + String(index) + ']', 'widthPx + placedWidthMm', 'missing', '补充图片像素与置入尺寸，才能计算有效 DPI。'))
    } else if (effective < target) {
      findings.push(finding('print.image-dpi', 'error', 'images[' + String(index) + ']', '>= ' + String(target) + ' DPI', Math.round(effective) + ' DPI', '换更高分辨率原图，或缩小置入尺寸。'))
    }
  }
  if (pages > 64) {
    findings.push(finding('print.pages', 'warning', 'print.pages', '<= 64 for review', String(pages), '拆分画册或分批评审，避免单文件过大。'))
  }
  const errors = findings.filter((entry) => entry.severity === 'error').length
  const warnings = findings.filter((entry) => entry.severity === 'warning').length
  return {
    ok: true,
    verdict: errors > 0 ? 'fail' : warnings > 0 ? 'warn' : 'pass',
    score: Math.max(0, Math.min(100, 100 - errors * 18 - warnings * 6)),
    formatId: format === undefined ? (print.formatId || 'custom') : format.id,
    usage,
    findings,
    counts: { errors, warnings, infos: findings.length - errors - warnings },
    manual: [
      '人眼检查裁切线、安全区、文字溢出与折页/装订关系',
      '确认印厂 ICC、纸张、工艺与专色要求',
      '检查字体授权与图片版权',
    ],
  }
}

export function renderGraphicPlan(value) {
  if (value === null || value === undefined || value.ok !== true) return '# Graphic plan\n\n' + String(value?.error || 'No plan.')
  const plan = value.plan
  const lines = [
    '# Graphic plan · ' + plan.formatId,
    '',
    '- usage: ' + plan.usage,
    '- size: ' + String(plan.widthMm || plan.widthPx) + ' × ' + String(plan.heightMm || plan.heightPx) + (plan.usage === 'print' ? ' mm' : ' px'),
    '- dpi: ' + String(plan.dpi),
    '- bleed: ' + String(plan.bleedMm) + ' mm',
    '- safe: ' + String(plan.safeMm) + ' mm',
    '- color: ' + plan.colorSpace,
    '- pages: ' + String(plan.pages),
  ]
  if (value.risks.length > 0) {
    lines.push('', '## Risks')
    for (const risk of value.risks) lines.push('- ' + risk)
  }
  return lines.join('\n')
}

export function renderGraphicPreflight(value) {
  if (value === null || value === undefined || value.ok !== true) return '# Preflight\n\n' + String(value?.error || 'No result.')
  const lines = [
    '# Preflight · ' + String(value.verdict).toUpperCase(),
    '',
    '- score: ' + String(value.score) + '/100',
    '- errors: ' + String(value.counts.errors) + ' · warnings: ' + String(value.counts.warnings),
  ]
  for (const item of value.findings) {
    lines.push('- [' + item.severity + '] `' + item.ruleId + '` ' + item.where + ' · expected ' + item.expected + ' · actual ' + item.actual)
  }
  if (value.manual.length > 0) {
    lines.push('', '## Manual')
    for (const item of value.manual) lines.push('- ' + item)
  }
  return lines.join('\n')
}
