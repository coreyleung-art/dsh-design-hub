/**
 * Graphic / print pack tests. Run: node tests/graphic.test.mjs
 */
import assert from 'node:assert/strict'
import {
  PRINT_FORMATS,
  planGraphic,
  preflightGraphic,
  renderGraphicPlan,
  renderGraphicPreflight,
} from '../lib/graphic.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

check('formats', PRINT_FORMATS.length >= 8)
check('poster preset', PRINT_FORMATS.some((format) => format.id === 'a2-poster' && format.usage === 'print'))
check('social preset', PRINT_FORMATS.some((format) => format.id === 'social-square' && format.usage === 'screen'))

const plan = planGraphic({ formatId: 'a2-poster', pages: 1 })
check('plan ok', plan.ok === true && plan.plan.formatId === 'a2-poster')
check('plan size', plan.plan.widthMm === 420 && plan.plan.heightMm === 594)
check('plan dpi', plan.plan.dpi === 300)
check('plan color', plan.plan.colorSpace === 'cmyk')
check('plan bleed', plan.plan.bleedMm === 3)
check('plan next', plan.next.tool === 'design_graphic' && plan.next.args.action === 'preflight')

const invalid = planGraphic({ formatId: 'nope' })
check('unknown format', invalid.ok === false)

const screen = planGraphic({ formatId: 'social-square' })
check('screen plan', screen.plan.usage === 'screen' && screen.plan.colorSpace === 'rgb')

const good = preflightGraphic({
  print: {
    formatId: 'a2-poster',
    usage: 'print',
    widthMm: 420,
    heightMm: 594,
    bleedMm: 3,
    safeMm: 8,
    dpi: 300,
    colorSpace: 'cmyk',
    pages: 1,
    fontsEmbedded: true,
    pdfx: true,
  },
  images: [{ widthPx: 4961, placedWidthMm: 420 }],
})
check('good pass', good.verdict === 'pass' && good.score === 100)
check('good no errors', good.counts.errors === 0)

const bad = preflightGraphic({
  print: { formatId: 'a2-poster', usage: 'print', dpi: 72, bleedMm: 0, safeMm: 0, colorSpace: 'rgb', fontsEmbedded: false, pdfx: false },
  images: [{ widthPx: 800, placedWidthMm: 420 }],
})
check('bad fail', bad.verdict === 'fail')
check('bad dpi', bad.findings.some((finding) => finding.ruleId === 'print.dpi'))
check('bad bleed', bad.findings.some((finding) => finding.ruleId === 'print.bleed'))
check('bad color', bad.findings.some((finding) => finding.ruleId === 'print.color-space'))
check('bad image dpi', bad.findings.some((finding) => finding.ruleId === 'print.image-dpi'))
check('bad fonts warning', bad.findings.some((finding) => finding.ruleId === 'print.fonts-embedded'))
check('bad pdfx info', bad.findings.some((finding) => finding.ruleId === 'print.pdfx'))

const planText = renderGraphicPlan(plan)
check('plan render', planText.includes('a2-poster') && planText.includes('300'))
const preflightText = renderGraphicPreflight(bad)
check('preflight render', preflightText.includes('FAIL') && preflightText.includes('print.dpi'))
check('preflight manual', bad.manual.length >= 3)

console.log('design-hub graphic: ' + String(checks) + ' checks passed')
