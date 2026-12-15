/**
 * Mobile component & interaction kit tests.
 * Static contract + per-platform gallery / single demo generation + validate.
 */
import { readFileSync } from 'node:fs'
import { MOBILE_ACTIONS, buildMobileTokens, runMobile } from '../lib/mobile.js'
import { MOBILE_KIT_CATEGORIES, MOBILE_KIT_COMPONENTS, getMobileKitComponent, listMobileKitComponents } from '../lib/mobile-kit.js'
import { validateDesign } from '../lib/validate.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}
const expectedIds = ['buttons', 'text-field', 'search-field', 'otp-input', 'slider', 'segmented-control', 'checkbox-radio', 'switch', 'stepper', 'rating', 'toast', 'alert-dialog', 'action-sheet', 'tooltip', 'progress', 'tabs', 'accordion', 'select-menu', 'removable-chips', 'swipe-actions', 'pull-refresh', 'drag-sort', 'swipe-dismiss', 'long-press-menu', 'double-tap-zoom']

check('actions exposed', ['components', 'component', 'kit'].every((action) => MOBILE_ACTIONS.includes(action)))
check('25 components in order', MOBILE_KIT_COMPONENTS.length === 25 && MOBILE_KIT_COMPONENTS.map((item) => item.id).join(',') === expectedIds.join(','))
check('5 categories with 5 each', MOBILE_KIT_CATEGORIES.length === 5 && MOBILE_KIT_CATEGORIES.every((category) => MOBILE_KIT_COMPONENTS.filter((item) => item.category === category.id).length === 5))
check('gesture category ids', listMobileKitComponents({ category: 'gesture' }).components.map((item) => item.id).join(',') === 'pull-refresh,drag-sort,swipe-dismiss,long-press-menu,double-tap-zoom')
check('unique ids', new Set(MOBILE_KIT_COMPONENTS.map((item) => item.id)).size === 25)
for (const item of MOBILE_KIT_COMPONENTS) {
  check(item.id + ' metadata', typeof item.name === 'string' && item.name.length > 0 && typeof item.summary === 'string' && item.summary.length > 10 && item.interactions.length >= 2 && item.a11y.length >= 2 && item.tags.length >= 2 && item.platforms.join(',') === 'ios,android,harmonyos')
}
const all = runMobile({ action: 'components' })
check('components action lists 25', all.ok === true && all.count === 25 && all.total === 25 && all.components.length === 25)
check('category filter', runMobile({ action: 'components', category: 'feedback' }).components.map((item) => item.id).join(',') === 'toast,alert-dialog,action-sheet,tooltip,progress')
check('query filter', runMobile({ action: 'components', query: 'doubletap' }).components.map((item) => item.id).join(',') === 'double-tap-zoom')
check('invalid category rejected', runMobile({ action: 'components', category: 'nope' }).ok === false)
check('unknown component rejected', runMobile({ action: 'component', componentId: 'nope' }).ok === false && runMobile({ action: 'component', componentId: 'nope' }).available.length === 25)
check('component detail without platform', runMobile({ action: 'component', componentId: 'buttons' }).ok === true && runMobile({ action: 'component', componentId: 'buttons' }).demo === null)
check('getMobileKitComponent normalises id', getMobileKitComponent(' BUTTONS ').id === 'buttons')
check('list kit helper consistent', listMobileKitComponents({}).ok === true && listMobileKitComponents({ query: 'alert' }).count === 1)

const expectedBg = { ios: '#FFFFFF', android: '#FEF7FF', harmonyos: '#F1F3F5' }
const expectedFont = { ios: 'SF Pro', android: 'Roboto', harmonyos: 'HarmonyOS Sans' }
for (const platformId of ['ios', 'android', 'harmonyos']) {
  const bundle = buildMobileTokens({ platformId })
  const label = platformId === 'ios' ? 'iOS' : platformId === 'android' ? 'Android' : 'HarmonyOS'
  const gallery = runMobile({ action: 'kit', platformId })
  check(platformId + ' gallery ok', gallery.ok === true && gallery.componentCount === 25 && gallery.categoryCount === 5 && gallery.filename === 'component-kit-' + platformId + '.html')
  check(platformId + ' gallery includes all modules once', expectedIds.every((id) => (gallery.html.match(new RegExp('data-component-id="' + id + '"', 'g')) || []).length === 1))
  check(platformId + ' gallery tokens + fonts', gallery.html.includes('--color-bg: ' + expectedBg[platformId] + ';') && gallery.html.includes(expectedFont[platformId]))
  check(platformId + ' gallery no external resources', !/https?:\/\//i.test(gallery.html) && !/<link\b/i.test(gallery.html) && !/\bfetch\s*\(/.test(gallery.html))
  check(platformId + ' gallery filter UI', gallery.html.includes('data-kit-filter="all"') && gallery.html.includes('data-kit-filter="structure"') && gallery.html.includes('id="kit-count"'))
  check(platformId + ' gallery checked-in template in sync', readFileSync(new URL('../templates/mobile/component-kit-' + platformId + '.html', import.meta.url), 'utf8') === gallery.html)
  for (const [name, html] of [['gallery', gallery.html]]) {
    const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g)).map((match) => match[1])
    check(platformId + ' ' + name + ' scripts parse', scripts.length === 2 && scripts.every((script) => { try { new Function(script); return true } catch (error) { console.error(error); return false } }))
    const css = html.match(/<style>([\s\S]*?)<\/style>/)[1]
    const markup = html.match(/<body>([\s\S]*?)<script>/)[1]
    const validation = validateDesign({ tokens: { ...bundle.tokens, dark: bundle.dark }, css, markup })
    check(platformId + ' ' + name + ' validate no errors', validation.ok === true && validation.summary.errors === 0)
    if (validation.summary.errors > 0) console.error(platformId, name, validation.findings.filter((finding) => finding.severity === 'error'))
  }
  for (const item of MOBILE_KIT_COMPONENTS) {
    const demo = runMobile({ action: 'component', componentId: item.id, platformId })
    check(platformId + '/' + item.id + ' demo ok', demo.ok === true && demo.demo.componentId === item.id && demo.demo.filename === 'component-' + item.id + '-' + platformId + '.html' && demo.demo.bytes > 20000)
    const html = demo.demo.html
    check(platformId + '/' + item.id + ' demo platform', html.includes('data-platform="' + platformId + '"') && html.includes(label) && html.includes(item.name))
    check(platformId + '/' + item.id + ' demo no external resources', !/https?:\/\//i.test(html) && !/<link\b/i.test(html) && !/\bfetch\s*\(/.test(html))
    const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g)).map((match) => match[1])
    check(platformId + '/' + item.id + ' demo scripts parse', scripts.length === 2 && scripts.every((script) => { try { new Function(script); return true } catch (error) { console.error(error); return false } }))
    const css = html.match(/<style>([\s\S]*?)<\/style>/)[1]
    const markup = html.match(/<body>([\s\S]*?)<script>/)[1]
    const validation = validateDesign({ tokens: { ...bundle.tokens, dark: bundle.dark }, css, markup })
    check(platformId + '/' + item.id + ' demo validate no errors', validation.ok === true && validation.summary.errors === 0)
    if (validation.summary.errors > 0) console.error(platformId, item.id, validation.findings.filter((finding) => finding.severity === 'error'))
  }
}
check('invalid platform rejected for kit', runMobile({ action: 'kit', platformId: 'web' }).ok === false)
check('invalid platform rejected for component demo', runMobile({ action: 'component', componentId: 'buttons', platformId: 'web' }).ok === false)

console.log('design-hub mobile kit: ' + String(checks) + ' checks passed')
