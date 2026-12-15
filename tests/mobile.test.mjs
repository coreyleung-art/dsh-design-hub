/**
 * Mobile standards engine tests. Run: node tests/mobile.test.mjs
 */
import {
  MOBILE_EXPORT_TARGETS,
  buildMobileTokens,
  exportMobileTokens,
  listMobilePlatforms,
  normalizeMobilePlatformId,
  renderMobileCompare,
  renderMobileList,
  renderMobileProfile,
  renderMobileTemplate,
  renderMobileTokens,
  runMobile,
  validateMobileCatalog,
} from '../lib/mobile.js'
import { MOBILE_TEMPLATES } from '../lib/mobile-templates.js'
import { MOBILE_PROFILES, MOBILE_PACK_VERSION } from '../lib/mobile-data.js'
import { flattenTokens } from '../lib/validate.js'
import { __internals } from '../index.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const quality = validateMobileCatalog()
check('catalog data valid', quality.ok === true)
if (quality.errors.length > 0) console.error(quality.errors.join('\n'))
if (quality.warnings.length > 0) console.error(quality.warnings.join('\n'))
check('catalog no warnings', quality.warnings.length === 0)

const list = runMobile()
check('list ok', list.ok === true && list.action === 'list')
check('three platforms', list.platforms.length === 3 && list.counts.platforms === 3)
check('canonical ids', list.platforms.map((item) => item.id).join(',') === 'ios,android,harmonyos')
check('eight templates', list.templates.length === 8 && MOBILE_TEMPLATES.length === 8)
check('pack version', typeof MOBILE_PACK_VERSION === 'string' && list.packVersion === MOBILE_PACK_VERSION)
check('aliases', normalizeMobilePlatformId('material3') === 'android' && normalizeMobilePlatformId('hmos') === 'harmonyos' && normalizeMobilePlatformId('iPhone') === 'ios')
check('list render', renderMobileList(list).includes('iOS') && renderMobileList(list).includes('HarmonyOS'))

for (const profile of MOBILE_PROFILES) {
  check(profile.id + ' sources', profile.sources.length >= 3)
  check(profile.id + ' tokens', profile.tokens.length >= 24)
  check(profile.id + ' interactions', profile.interactions.length >= 5)
  check(profile.id + ' engines', profile.engineDetails.length >= 2)
  check(profile.id + ' status', profile.status === 'verified' || profile.status === 'partial')
  check(profile.id + ' reviewedAt', /^\d{4}-\d{2}-\d{2}$/.test(profile.reviewedAt))

  const built = runMobile({ action: 'tokens', platformId: profile.id })
  check(profile.id + ' tokens ok', built.ok === true && built.missing.length === 0 && built.counts.core === 12)
  check(profile.id + ' flat complete', Object.keys(built.flat).length === built.counts.total)
  check(profile.id + ' dtcg has no lost nested tokens', flattenTokens(built.mobileTokens).length === built.counts.total)
  check(profile.id + ' dark tokens', built.counts.dark >= 6)
  check(profile.id + ' dtcg extension', built.mobileTokens.$extensions['design-hub'].platformId === profile.id)
  check(profile.id + ' no placeholder', !JSON.stringify(built).includes('__PLACEHOLDER__') && !JSON.stringify(built).includes('__TYPOGRAPHY'))
  check(profile.id + ' tokens render', renderMobileTokens(built).includes('12/12'))
  const doc = built.mobileTokens
  check(profile.id + ' dtcg value present', JSON.stringify(doc).includes('"$value"'))

  const profileResult = runMobile({ action: 'profile', platformId: profile.id })
  check(profile.id + ' profile action', profileResult.ok === true && profileResult.profile.id === profile.id)
  check(profile.id + ' profile render', renderMobileProfile(profileResult).includes(profile.name))

  const branded = buildMobileTokens({ platformId: profile.id, brand: '#123456' })
  check(profile.id + ' brand override', branded.ok === true && branded.tokens['color.brand'] === '#123456')
  check(profile.id + ' brand override kept in pack', branded.allTokens.find((token) => token.id === 'color.brand').value === '#123456')
}

check('alias tokens works', runMobile({ action: 'tokens', platformId: 'material3' }).platformId === 'android')
check('bad brand rejected', runMobile({ action: 'tokens', platformId: 'ios', brand: 'red' }).ok === false)
check('unknown platform', runMobile({ action: 'profile', platformId: 'windows-phone' }).ok === false)
check('unknown action', runMobile({ action: 'nope' }).ok === false)
check('exports targets exposed', MOBILE_EXPORT_TARGETS.length === 5)

for (const profile of MOBILE_PROFILES) {
  const exported = runMobile({ action: 'export', platformId: profile.id, prefix: 'pilot', targets: MOBILE_EXPORT_TARGETS.map((target) => target.id) })
  check(profile.id + ' export ok', exported.ok === true && exported.files.length >= 9)
  const names = exported.files.map((file) => file.name)
  check(profile.id + ' export json', JSON.parse(exported.files.find((file) => file.name === 'tokens.json').content)['$extensions']['design-hub'].platformId === profile.id)
  check(profile.id + ' export css', exported.files.find((file) => file.name === 'tokens.css').content.includes('--pilot-color-bg') && exported.files.find((file) => file.name === 'tokens.css').content.includes('[data-theme="dark"]'))
  const swift = exported.files.find((file) => file.name === 'DesignTokens.swift').content
  check(profile.id + ' export swift', swift.includes('import Foundation') && swift.includes('public enum PilotDesignTokens') && swift.includes('public static let touchTargetMin'))
  const typeSwiftName = profile.id === 'android' ? 'typeTitleLarge' : profile.id === 'ios' ? 'typeTitle1' : 'typeTitleL'
  check(profile.id + ' swift preserves member case', swift.includes(typeSwiftName) && swift.includes('colorOnBrand'))
  check(profile.id + ' export android', names.includes('res/values/colors.xml') && names.includes('res/values/dimens.xml') && names.includes('res/values-night/colors.xml'))
  check(profile.id + ' android color name', exported.files.find((file) => file.name === 'res/values/colors.xml').content.includes('pilot_color_brand'))
  const ets = exported.files.find((file) => file.name === 'DesignTokens.ets').content
  check(profile.id + ' export harmony', ets.includes('export const designTokens') && ets.includes('color:') && ets.includes('touch:'))
  check(profile.id + ' harmony values are valid literals', !ets.includes('\\"') && ets.includes('brand: "#') && ets.includes('fgMuted: "#') && ets.includes('targetMin: "'))
  check(profile.id + ' harmony is strict ArkTS', !ets.includes('as const') && ets.includes('export interface MobileDesignTokens') && ets.includes('export interface MobileColorTokens'))
  check(profile.id + ' harmony numeric keys named', ets.includes('level1:') && !/^[ ]+\d+: /m.test(ets))
  const colorsXml = exported.files.find((file) => file.name === 'res/values/colors.xml').content
  if (profile.id === 'ios') {
    check('ios native exports use ARGB alpha', ets.includes('fgMuted: "#993C3C43"') && colorsXml.includes('>#993C3C43</color>'))
    check('css keeps RGBA alpha', exported.files.find((file) => file.name === 'tokens.css').content.includes('#3C3C4399'))
    check('swift keeps documented RGBA alpha', swift.includes('public static let colorFgMuted: String = "#3C3C4399"'))
  }
  if (profile.id === 'harmonyos') {
    check('harmony native export converts RGBA to ARGB', ets.includes('fg: "#E5000000"') && !ets.includes('#000000E5') && colorsXml.includes('>#E5000000</color>'))
    const baseColors = JSON.parse(exported.files.find((file) => file.name === 'resources/base/element/color.json').content)
    const darkColors2 = JSON.parse(exported.files.find((file) => file.name === 'resources/dark/element/color.json').content)
    check('harmony color resources use ARGB', baseColors.color.find((entry) => entry.name === 'pilot_color_fg').value === '#E5000000' && darkColors2.color.find((entry) => entry.name === 'pilot_color_fg').value === '#E5FFFFFF')
    check('harmony css keeps RGBA order', exported.files.find((file) => file.name === 'tokens.css').content.includes('#000000E5'))
  }
  const harmonyColors = JSON.parse(exported.files.find((file) => file.name === 'resources/base/element/color.json').content)
  check(profile.id + ' harmony color resource', Array.isArray(harmonyColors.color) && harmonyColors.color.some((entry) => entry.name === 'pilot_color_brand'))
  check(profile.id + ' export no placeholders', !exported.files.some((file) => file.content.includes('__PLACEHOLDER__')))
}
const badExport = exportMobileTokens({ platformId: 'ios', targets: ['nope'] })
check('bad export target', badExport.ok === false)

const templates = runMobile({ action: 'templates' })
check('templates action', templates.ok === true && templates.count === 8)
check('templates render', renderMobileTemplate(templates).includes('onboarding'))
for (const template of MOBILE_TEMPLATES) {
  const detail = runMobile({ action: 'template', platformId: 'ios', templateId: template.id })
  check(template.id + ' template detail', detail.ok === true && detail.template.id === template.id)
  check(template.id + ' template no missing tokens', detail.platformAdaptation.missingTokens.length === 0)
  check(template.id + ' template note', detail.platformAdaptation.note.length > 10)
  check(template.id + ' render', renderMobileTemplate(detail).includes('当前平台解析'))
}
check('unknown template', runMobile({ action: 'template', templateId: 'nope' }).ok === false)

const compare = runMobile({ action: 'compare' })
check('compare ok', compare.ok === true && compare.platforms.length === 3 && compare.rows.length >= 30)
check('compare core rows', compare.rows.some((row) => row.id === 'touch.target.min') && compare.rows.some((row) => row.id === 'color.brand'))
check('compare render', renderMobileCompare(compare).includes('| 令牌 | ios | android | harmonyos |'))

const definition = __internals.mobileDefinition()
check('tool name', definition.name === 'design_mobile')
check('tool schema', definition.parameters.properties.action.enum.includes('tokens') && definition.parameters.properties.targets.items.enum.includes('harmony'))
const toolResult = await definition.execute({ action: 'tokens', platformId: 'android' })
check('tool executes', toolResult.ok === true && toolResult.platformId === 'android')
check('tool renders', definition.output.render({}, toolResult)[0].text.includes('# 移动令牌包'))

console.log('design-hub mobile: ' + String(checks) + ' checks passed')
