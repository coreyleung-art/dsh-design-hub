/**
 * DSH Plugin Design Engine tests: official token snapshot, core-slot mapping,
 * rules/patterns catalogs, audit heuristics and exports.
 */
import { __internals, apply, describeDesignHubTools } from '../index.js'
import { SLOTS, findSystem, findEngine } from '../lib/catalog.js'
import { buildBridge } from '../lib/bridge.js'
import {
  DSH_REFERENCE, DSH_DESIGN_ENGINE, DSH_ACTIONS, DSH_COLOR_TOKENS, DSH_SCALE_TOKENS,
  DSH_TYPOGRAPHY_TOKENS, DSH_ALL_TOKENS, DSH_RULES, DSH_PATTERNS, DSH_LAYOUT, DSH_PACK_VERSION,
  runDsh, renderDshList, renderDshProfile, renderDshTokens, renderDshRules, renderDshPatterns, renderDshAudit, renderDshExport,
} from '../lib/dsh-design.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}
const byVar = (cssVar) => DSH_ALL_TOKENS.find((token) => token.cssVar === cssVar)
const contrast = (hexA, hexB) => {
  const parse = (hex) => { const h = hex.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) }
  const luminosity = (hex) => { const [r, g, b] = parse(hex).map((c) => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
  const a = luminosity(hexA); const b = luminosity(hexB); const hi = Math.max(a, b); const lo = Math.min(a, b)
  return (hi + 0.05) / (lo + 0.05)
}

// engine / reference
check('reference is installed DSH 0.3.0-rc.2', DSH_REFERENCE.product === 'DeepSeek Harness' && DSH_REFERENCE.version === '0.3.0-rc.2' && DSH_REFERENCE.license === 'MIT' && DSH_REFERENCE.evidence === 'official-installed-source')
check('engine identity', DSH_DESIGN_ENGINE.id === 'dsh-plugin-engine' && DSH_DESIGN_ENGINE.systemId === 'dsh-plugin' && DSH_DESIGN_ENGINE.role === 'codegen' && DSH_DESIGN_ENGINE.packVersion === DSH_PACK_VERSION)
check('actions', DSH_ACTIONS.join(',') === 'list,profile,tokens,rules,patterns,audit,export')
check('catalog system and engine', findSystem('dsh-plugin') !== undefined && findEngine('dsh-plugin-engine') !== undefined && findSystem('dsh-plugin').engines.includes('dsh-plugin-engine'))
const catalogSystem = findSystem('dsh-plugin')
check('catalog mapping complete', SLOTS.every((slot) => typeof catalogSystem.mapping[slot.id] === 'string' && catalogSystem.mapping[slot.id].length > 0))
check('catalog notes brand-is-ink', catalogSystem.mappingNote.includes('中性墨色') && catalogSystem.mappingNote.includes('state-business-primary') && catalogSystem.cautions.some((line) => line.includes('0.3.0-rc.2')))

// token catalog integrity
check('token count 116', DSH_ALL_TOKENS.length === 116 && DSH_COLOR_TOKENS.length === 70 && DSH_SCALE_TOKENS.length === 21 && DSH_TYPOGRAPHY_TOKENS.length === 16)
check('all ids unique', new Set(DSH_ALL_TOKENS.map((token) => token.id)).size === DSH_ALL_TOKENS.length)
check('all tokens have evidence + source + light/dark', DSH_ALL_TOKENS.every((token) => (token.evidence === 'official-installed-source' || token.evidence === 'adapter') && typeof token.source === 'string' && token.source.length > 0 && typeof token.light === 'string' && typeof token.dark === 'string'))
check('9 spacing adapters only', DSH_ALL_TOKENS.filter((token) => token.evidence === 'adapter').length === 9 && DSH_ALL_TOKENS.filter((token) => token.evidence === 'adapter').every((token) => token.group === 'spacing' && token.cssVar === null))
check('official values count 107', DSH_ALL_TOKENS.filter((token) => token.evidence === 'official-installed-source').length === 107)
check('known token values', byVar('--dsw-alias-bg-base').light === '#FFFFFF' && byVar('--dsw-alias-bg-base').dark === '#151517' && byVar('--dsw-alias-label-primary').light === '#0F1115' && byVar('--dsw-alias-label-primary').dark === '#F9FAFB' && byVar('--dsw-radius-md').value === '12px' && byVar('--dsw-radius-panel').value === '28px')
check('brand is ink, accent is blue', byVar('--dsw-alias-brand-primary').light === '#0F1115' && byVar('--dsw-alias-brand-primary').dark === '#F9FAFB' && byVar('--dsw-alias-state-business-primary').light === '#4176E6' && byVar('--dsw-alias-state-business-primary').dark === '#7AAAFF' && byVar('--dsw-alias-brand-primary-new-colorprimary-new-color').dark === '#5686FE')
check('button primary follows brand ink', byVar('--dsw-alias-button-primary-fill').light === '#0F1115' && byVar('--dsw-alias-button-primary-fill').dark === '#F9FAFB' && byVar('--dsw-alias-button-info-fill').light === '#4176E6' && byVar('--dsw-alias-button-info-fill').dark === '#7AAAFF')
check('error primary varies by theme', byVar('--dsw-alias-state-error-primary').light === '#EC1313' && byVar('--dsw-alias-state-error-primary').dark === '#F25A5A')
check('done is violet', byVar('--dsw-alias-state-done-primary').light === '#7C3AED' && byVar('--dsw-alias-state-done-primary').dark === '#A78BFA')
check('focus tokens', byVar('--dsw-focus-ring-width').value === '2px' && byVar('--dsw-focus-ring-color').light === '#4176E6' && byVar('--dsw-focus-ring-color').dark === '#7AAAFF')
check('motion tokens', byVar('--ds-transition-duration-fast').value === '0.1s' && byVar('--ds-transition-duration').value === '0.2s' && byVar('--ds-transition-duration-slow').value === '0.3s' && byVar('--ds-ease-in-out').value === 'cubic-bezier(0.4, 0, 0.2, 1)')
check('menu material', byVar('--dsw-menu-surface-fill').light === 'rgba(252, 253, 254, 0.7)' && byVar('--dsw-menu-surface-fill').dark === 'rgba(48, 49, 54, 0.64)' && byVar('--dsw-menu-backdrop-filter').value === 'blur(40px) saturate(150%)')
check('settings card alias', byVar('--dsw-alias-settings-card-fill').light === '#FFFFFF' && byVar('--dsw-alias-settings-card-fill').dark === '#2C2C2E' && byVar('--dsw-alias-settings-card-stroke').dark === 'rgba(255, 255, 255, 0.2)')
const fontSans = byVar('--dsw-font-family').value
const fontCode = byVar('--ds-font-family-code').value
check('font stacks from DSH', fontSans.includes("'Segoe UI'") && fontSans.includes("'PingFang SC'") && fontSans.includes("'Microsoft YaHei'") && fontCode.includes("'JetBrains Mono'") && fontCode.includes('Consolas') && !fontCode.split(',').map((part) => part.trim()).includes('monospace'))
check('typography scale defaults', byVar('--dsh-content-font-size').value === '14px' && byVar('--dsh-code-font-size').value === '11px' && byVar('--dsh-terminal-font-size').value === '13px' && byVar('--dsw-font-xl-24').value.startsWith('600 24px/32px') && byVar('--dsw-font-l-20').value.startsWith('500 20px/28px') && byVar('--dsw-font-m-18').value.startsWith('500 16px/28px'))
check('contrast: light primary', contrast('#0F1115', '#FFFFFF') >= 7)
check('contrast: light secondary on base/card', contrast('#61666B', '#FFFFFF') >= 4.5 && contrast('#61666B', '#FAFAFA') >= 4.5)
check('contrast: dark primary/secondary', contrast('#F9FAFB', '#151517') >= 7 && contrast('#CFD3D6', '#232324') >= 4.5)
check('layout facts', DSH_LAYOUT.sidebar.defaultWidthPx === 280 && DSH_LAYOUT.sidebar.minWidthPx === 264 && DSH_LAYOUT.sidebar.maxWidthPx === 420 && DSH_LAYOUT.sidebar.collapsedRailPx === 56 && DSH_LAYOUT.sidebar.drawerBelowPx === 768 && DSH_LAYOUT.sidebar.autoCollapseBelowPx === 1024)
check('right panel/modal facts', DSH_LAYOUT.rightPanel.initialOpenFraction === 0.45 && DSH_LAYOUT.rightPanel.maxFraction === 0.7 && DSH_LAYOUT.rightPanel.minWidthPx === 300 && DSH_LAYOUT.rightPanel.centerReservePx === 400 && DSH_LAYOUT.modal.minViewportMarginPx === 24)

// list / profile / tokens
const list = runDsh({})
check('default action list', list.ok === true && list.action === 'list' && list.counts.tokens === 116 && list.counts.rules === 27 && list.counts.patterns === 7 && list.counts.coreSlots === 12)
check('list categories sum', list.categories.reduce((sum, item) => sum + item.count, 0) === 27 && list.categories.length === 12)
const listText = renderDshList(list)
check('list render', listText.startsWith('# DSH 插件设计引擎') && listText.includes('中性墨色') && listText.includes('state-business-primary') && listText.includes('done') && listText.includes('--dsw-focus-ring-width') && listText.includes('export'))
const profile = runDsh({ action: 'profile' })
check('profile ok', profile.ok === true && profile.layout.modal.minViewportMarginPx === 24 && profile.geometry.length >= 5 && profile.sources.length === 4 && profile.boundaries.length === 3)
check('profile render', renderDshProfile(profile).includes('AppFrame') && renderDshProfile(profile).includes('右栏') && renderDshProfile(profile).includes('Modal') && renderDshProfile(profile).includes('ui-theme'))
const tokenPack = runDsh({ action: 'tokens' })
check('tokens default light', tokenPack.ok === true && tokenPack.action === 'tokens' && tokenPack.theme === 'light' && tokenPack.dshVersion === '0.3.0-rc.2' && tokenPack.counts.total === 116 && tokenPack.counts.coreSlots === 12)
check('core tokens exactly SLOTS', Object.keys(tokenPack.tokens).join(',') === SLOTS.map((slot) => slot.id).join(',') && Object.keys(tokenPack.darkTokens).join(',') === Object.keys(tokenPack.tokens).join(','))
check('light core values', tokenPack.tokens['color.bg'] === '#FFFFFF' && tokenPack.tokens['color.surface'] === '#FFFFFF' && tokenPack.tokens['color.fg'] === '#0F1115' && tokenPack.tokens['color.fg.muted'] === '#61666B' && tokenPack.tokens['color.border'] === 'rgba(0, 0, 0, 0.1)' && tokenPack.tokens['color.brand'] === '#0F1115' && tokenPack.tokens['radius.md'] === '12px' && tokenPack.tokens['space.md'] === '16px' && tokenPack.tokens['text.md'] === '14px' && tokenPack.tokens['motion.fast'] === '0.1s')
check('dark core values', tokenPack.darkTokens['color.bg'] === '#151517' && tokenPack.darkTokens['color.surface'] === '#232324' && tokenPack.darkTokens['color.fg'] === '#F9FAFB' && tokenPack.darkTokens['color.fg.muted'] === '#CFD3D6' && tokenPack.darkTokens['color.border'] === 'rgba(255, 255, 255, 0.12)' && tokenPack.darkTokens['color.brand'] === '#F9FAFB' && tokenPack.darkTokens['radius.md'] === '12px')
check('dark overrides only colors', Object.keys(tokenPack.dark).join(',') === 'color.bg,color.surface,color.fg,color.fg.muted,color.border,color.brand')
check('flat maps official vars', tokenPack.flat['--dsw-alias-bg-base'] === '#FFFFFF' && tokenPack.darkFlat['--dsw-alias-bg-base'] === '#151517' && tokenPack.flat['--dsw-focus-ring-color'] === '#4176E6' && tokenPack.darkFlat['--dsw-focus-ring-color'] === '#7AAAFF' && !('--x' in tokenPack.flat))
const darkPack = runDsh({ action: 'tokens', theme: 'dark' })
check('tokens theme dark', darkPack.ok === true && darkPack.theme === 'dark' && darkPack.tokens['color.bg'] === '#151517' && darkPack.tokens['color.brand'] === '#F9FAFB' && darkPack.flat['--dsw-alias-label-primary'] === '#F9FAFB' && darkPack.darkTokens['color.bg'] === '#151517')
check('tokens invalid theme', runDsh({ action: 'tokens', theme: 'nope' }).ok === false && runDsh({ action: 'tokens', theme: 'system' }).ok === false)
const tokenText = renderDshTokens(tokenPack)
check('tokens render light', tokenText.startsWith('# DSH 插件设计令牌 · light') && tokenText.includes('--dsw-alias-brand-primary') && tokenText.includes('#0F1115') && tokenText.includes('--dsw-alias-state-business-primary') && tokenText.includes('--dsw-elevation-prominent') && tokenText.includes('official-installed-source'))
check('tokens render dark', renderDshTokens(darkPack).includes('#151517') && renderDshTokens(darkPack).includes('DSH 插件设计令牌 · dark'))

// rules / patterns
const allRules = runDsh({ action: 'rules' })
check('rules 27', allRules.ok === true && allRules.total === 27 && allRules.count === 27 && allRules.rules.length === 27 && allRules.categories.length === 12)
check('rules unique ids + sources', new Set(DSH_RULES.map((rule) => rule.id)).size === 27 && DSH_RULES.every((rule) => rule.title.length > 4 && rule.rule.length > 20 && rule.source.length > 0))
check('rules filter focus', runDsh({ action: 'rules', category: 'focus' }).rules.map((rule) => rule.id).join(',') === 'focus.ring-contract,focus.modal-capture-return' && runDsh({ action: 'rules', query: 'reduced-motion' }).count >= 1)
check('rules invalid category', runDsh({ action: 'rules', category: 'nope' }).ok === false && runDsh({ action: 'rules', category: 'nope' }).available.includes('focus'))
const rulesText = renderDshRules(runDsh({ action: 'rules', category: 'color' }))
check('rules render', rulesText.includes('颜色（color）') && rulesText.includes('color.brand-is-ink') && rulesText.includes('--dsw-alias-brand-primary') && rulesText.includes('来源：design-platform.css'))
const patterns = runDsh({ action: 'patterns' })
check('patterns 7', patterns.ok === true && patterns.total === 7 && patterns.count === 7 && patterns.available.join(',') === 'plugin-panel,settings-form,confirm-modal,status-feedback,filters-tabs,empty-loading,details-locale')
const ruleIds = new Set(DSH_RULES.map((rule) => rule.id))
const tokenVars = new Set(DSH_ALL_TOKENS.map((token) => token.cssVar).filter(Boolean))
check('patterns valid rule refs/tokens', DSH_PATTERNS.every((pattern) => pattern.rules.every((id) => ruleIds.has(id)) && pattern.tokens.every((token) => tokenVars.has(token))) && DSH_PATTERNS.every((pattern) => pattern.anatomy.length >= 3 && pattern.states.length >= 4 && pattern.a11y.length >= 2 && pattern.pitfalls.length >= 2))
const panelPattern = runDsh({ action: 'patterns', patternId: 'settings-form' })
check('pattern detail', panelPattern.ok === true && panelPattern.pattern.id === 'settings-form' && panelPattern.pattern.rules.includes('settings.form-contract'))
check('pattern invalid', runDsh({ action: 'patterns', patternId: 'nope' }).ok === false && runDsh({ action: 'patterns', patternId: 'nope' }).available.length === 7)
const patternsText = renderDshPatterns(panelPattern)
check('patterns render', renderDshPatterns(patterns).includes('DSH 插件交互模式（7/7）') && patternsText.includes('## 结构') && patternsText.includes('## 关键令牌') && patternsText.includes('## 避免') && patternsText.includes('`--dsw-alias-settings-card-fill`'))

// audit
const dirty = runDsh({ action: 'audit', css: '/* raw */ body .card{color:#fff;background:rgba(1,2,3,.5);transition:all .2s;outline:none;--dsw-alias-bg-base:#000;} @import url("https://fonts.googleapis.com/x.css");', markup: '<img src="x"><div onclick="x"></div><button>OK</button>', code: 'document.body.appendChild(x);ReactDOM.createRoot(document.body);' })
const findingIds = dirty.findings.map((finding) => finding.ruleId)
check('audit dirty fails', dirty.ok === true && dirty.action === 'audit' && dirty.verdict === 'fail' && dirty.summary.errors === 2 && dirty.summary.warnings >= 7)
check('audit dirty findings', ['dsh.raw-color', 'dsh.focus-outline', 'dsh.reduced-motion', 'dsh.host-token-override', 'dsh.remote-asset', 'dsh.host-dom-mutation', 'dsh.react-root', 'dsh.inline-handler', 'dsh.img-alt'].every((id) => findingIds.includes(id)))
check('audit findings shape', dirty.findings.every((finding) => typeof finding.ruleId === 'string' && ['error', 'warning'].includes(finding.severity) && finding.where && finding.expected && finding.actual && finding.fix))
const cleanCss = '.card{color:var(--dsw-alias-label-primary,#000);background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);transition:opacity var(--ds-transition-duration-fast) var(--ds-ease-in-out);background-image:url("data:image/svg+xml;utf8,<svg fill=\'%23fff\'></svg>")} @media (prefers-reduced-motion: reduce){.card{transition:none}}.card:focus-visible{outline:2px solid var(--dsw-focus-ring-color)}'
const clean = runDsh({ action: 'audit', css: cleanCss, markup: '<button>OK</button><img src="x" alt="示例">', code: 'ctx.effect(() => { const timer = setInterval(work, 1000); return () => clearInterval(timer) })' })
check('audit clean passes', clean.ok === true && clean.verdict === 'pass' && clean.score === 100 && clean.findings.length === 0 && clean.manual.length === 8)
check('audit var fallback/data-uri not raw color', runDsh({ action: 'audit', css: '.x{color:var(--dsw-alias-label-primary,#000);background:url("data:image/svg+xml,%23fff")}' }).verdict === 'pass')
check('audit clean render', renderDshAudit(clean).includes('PASS（100 分）') && renderDshAudit(clean).includes('## 人工清单') && renderDshAudit(dirty).includes('dsh.host-dom-mutation') && renderDshAudit(dirty).includes('修复：'))
check('audit outline none with replacement is warning', (() => { const result = runDsh({ action: 'audit', css: '.x{outline:none}.x:focus-visible{outline:2px solid var(--dsw-focus-ring-color)}' }); return result.verdict === 'warn' && result.findings[0].ruleId === 'dsh.focus-outline' && result.findings[0].severity === 'warning' })())
check('audit raw colors only warning', (() => { const result = runDsh({ action: 'audit', css: '.x{background:#fff;color:rgb(0,0,0);border:1px solid rgba(0,0,0,.1)}' }); return result.verdict === 'warn' && result.findings.some((f) => f.ruleId === 'dsh.raw-color' && f.severity === 'warning') })())
check('audit needs input', (() => { const result = runDsh({ action: 'audit' }); return result.ok === false && result.error.includes('至少需要') })())

// exports
const cssExport = runDsh({ action: 'export' })
check('export css default', cssExport.ok === true && cssExport.format === 'css' && cssExport.filename === 'dsh-plugin-design-tokens.css' && cssExport.bytes > 15000 && cssExport.content.includes('--dh-color-bg-base: var(--dsw-alias-bg-base, #FFFFFF);') && cssExport.content.includes('--dh-color-bg-base: var(--dsw-alias-bg-base, #151517);') && cssExport.content.includes('body[data-ds-dark-theme]'))
check('export css does not redefine host tokens', /(?:^|[\s{])--dsw-alias-[a-z0-9-]+\s*:/.test(cssExport.content.replace(/var\([^)]*\)/g, '')) === false)
const customExport = runDsh({ action: 'export', format: 'css', prefix: 'brand' })
check('export css custom prefix', customExport.content.includes('--brand-color-bg-base: var(--dsw-alias-bg-base, #FFFFFF)') && !customExport.content.includes('--dh-color-bg-base'))
const jsonExport = runDsh({ action: 'export', format: 'json' })
let jsonDoc = null; try { jsonDoc = JSON.parse(jsonExport.content) } catch (error) { jsonDoc = null }
check('export json', jsonDoc !== null && jsonDoc.tokens.length === 116 && jsonDoc.layout.rightPanel.minWidthPx === 300 && jsonDoc.geometry.length >= 5 && jsonDoc.reference.version === '0.3.0-rc.2' && jsonExport.bytes > 30000)
const dtcgExport = runDsh({ action: 'export', format: 'dtcg' })
let dtcgDoc = null; try { dtcgDoc = JSON.parse(dtcgExport.content) } catch (error) { dtcgDoc = null }
check('export dtcg', dtcgDoc !== null && Object.keys(dtcgDoc.tokens).length === 116 && dtcgDoc.tokens['color.bg.base'].$value === '#FFFFFF' && dtcgDoc.tokens['color.bg.base'].$extensions['design-hub'].dark === '#151517' && dtcgDoc.tokens['color.bg.base'].$type === 'color' && dtcgDoc.tokens['radius.md'].$type === 'dimension' && dtcgDoc.tokens['motion.easing'].$type === 'cubicBezier')
check('export invalid', runDsh({ action: 'export', format: 'nope' }).ok === false && runDsh({ action: 'export', format: 'nope' }).available.join(',') === 'css,json,dtcg')
check('export render', renderDshExport(cssExport).includes('# DSH 令牌导出 · css') && renderDshExport(cssExport).includes('--dh-color-bg-base') && renderDshExport(jsonExport).includes('```json'))
check('unknown action error', runDsh({ action: 'nope' }).ok === false && runDsh({ action: 'nope' }).available.includes('tokens'))
check('render errors graceful', renderDshTokens({ ok: false, error: 'x' }).includes('x') && renderDshAudit(null).includes('读取失败'))

// generic design_bridge must use the real DSH core values, never the neutral blue baseline
const dshBridge = buildBridge({ systemId: 'dsh-plugin', format: 'css', prefix: 'dsh' })
const bridgeSlot = (id) => dshBridge.slots.find((slot) => slot.id === id)
check('bridge DSH ok', dshBridge.ok === true && dshBridge.format === 'css' && dshBridge.prefix === 'dsh' && dshBridge.files.length === 1)
check('bridge DSH light/dark values', bridgeSlot('color.bg').value === '#FFFFFF' && bridgeSlot('color.bg').darkValue === '#151517' && bridgeSlot('color.surface').value === '#FFFFFF' && bridgeSlot('color.surface').darkValue === '#232324' && bridgeSlot('color.fg').value === '#0F1115' && bridgeSlot('color.fg').darkValue === '#F9FAFB' && bridgeSlot('color.brand').value === '#0F1115' && bridgeSlot('color.brand').darkValue === '#F9FAFB' && bridgeSlot('color.fg.muted').value === '#61666B' && bridgeSlot('color.fg.muted').darkValue === '#CFD3D6')
check('bridge DSH non-color values', bridgeSlot('radius.md').value === '12px' && bridgeSlot('space.md').value === '16px' && bridgeSlot('text.md').value === '14px' && bridgeSlot('motion.fast').value === '0.1s' && bridgeSlot('font.sans').value.includes("'Segoe UI'") && bridgeSlot('shadow.overlay').value.startsWith('var(--dsw-elevation-stroke)') && bridgeSlot('color.border').value === 'rgba(0, 0, 0, 0.1)' && bridgeSlot('color.border').darkValue === 'rgba(255, 255, 255, 0.12)')
const dshBridgeCss = dshBridge.files[0].content
check('bridge DSH CSS uses real values and DSH dark selector', dshBridgeCss.includes('--dsh-color-bg: #FFFFFF') && dshBridgeCss.includes('--dsh-color-brand: #0F1115') && dshBridgeCss.includes('body[data-ds-dark-theme]') && dshBridgeCss.includes('不要用此文件覆盖宿主令牌') && !dshBridgeCss.includes('#4d6bfe') && !dshBridgeCss.includes('#f7f8fa'))
check('bridge DSH steps inherit host tokens', dshBridge.steps.some((step) => step.title === '继承 DSH 宿主令牌') && !dshBridge.steps.some((step) => step.title === '替换品牌值'))
const dshBridgeDtcg = JSON.parse(buildBridge({ systemId: 'dsh-plugin', format: 'dtcg', prefix: 'dsh' }).files[0].content)
check('bridge DSH DTCG real values', dshBridgeDtcg.color.brand.$value === '#0F1115' && dshBridgeDtcg.color.bg.$value === '#FFFFFF' && dshBridgeDtcg.$extensions['design-hub'].dark['color.brand'] === '#F9FAFB' && dshBridgeDtcg.$extensions['design-hub'].dark['color.bg'] === '#151517' && dshBridgeDtcg.radius.md.$value === '12px')

// tool integration
const def = __internals.dshDefinition()
check('design_dsh tool definition', def.name === 'design_dsh' && def.parameters.properties.action.enum.join(',') === DSH_ACTIONS.join(',') && def.parameters.properties.format.enum.join(',') === 'css,json,dtcg' && def.parameters.properties.theme.enum.join(',') === 'light,dark')
const toolList = await def.execute({})
const toolText = def.output.render({}, toolList)[0].text
check('design_dsh tool executes and renders', toolList.ok === true && toolText.startsWith('# DSH 插件设计引擎') && toolText.includes('DSH 插件设计引擎'))
const toolTokens = await def.execute({ action: 'tokens', theme: 'dark' })
check('design_dsh tool tokens render', def.output.render({ action: 'tokens', theme: 'dark' }, toolTokens)[0].text.includes('#151517'))
check('design_dsh tool error render', def.output.render({}, runDsh({ action: 'nope' }))[0].text.includes('可用'))
// Native apply() registration must include every tool from the shared factory list
// (CLI/MCP already use the list; this catches a native Host registration omission).
const registered = []
const fakeCtx = {
  effect(fn, label) {
    if (label === 'design-hub: CLI server' || label === 'design-hub: plugin registry watcher') return
    try { fn() } catch (error) { /* registered tools still collected; failures asserted below */ }
  },
  tools: { register(definition) { registered.push(definition.name); return () => {} } },
  provide() {}, get() { return undefined }, inject() { return () => {} }, logger: { warn() {} },
}
apply(fakeCtx)
const describedNames = describeDesignHubTools().map((tool) => tool.name)
check('native apply registers design_dsh', registered.includes('design_dsh'))
check('native apply covers all factory tools', registered.length === 24 && describedNames.length === 24 && describedNames.every((name) => registered.includes(name)) && new Set(registered).size === 24)

console.log('design-hub DSH plugin design engine: ' + String(checks) + ' checks passed')
