/**
 * Original interactive mobile scaffolds.
 *
 * Two product flows (sign-in, checkout) rendered with the Design Hub mobile
 * token packs for iOS, Android and HarmonyOS. Each document is self-contained:
 * semantic HTML, inline CSS driven by semantic token variables, inline SVG and
 * a small local demo script. No external assets, fonts, network calls or
 * pre-filled real credentials are shipped.
 */

export const MOBILE_SCAFFOLD_IDS = ['sign-in', 'checkout']

export const MOBILE_SCAFFOLD_INFO = [
  {
    id: 'sign-in',
    name: '登录与注册样板',
    summary: '密码/验证码切换、字段校验、密码显隐、加载与成功状态；含无障碍焦点与深浅色。',
    platforms: ['ios', 'android', 'harmonyos'],
  },
  {
    id: 'checkout',
    name: '移动端结算样板',
    summary: '配送/自提、地址切换、商品数量、时段与支付方式选择、实时金额、加载/成功/离线重试。',
    platforms: ['ios', 'android', 'harmonyos'],
  },
]

export function listMobileScaffolds() {
  return MOBILE_SCAFFOLD_INFO.map((item) => ({ ...item, platforms: item.platforms.slice() }))
}

export function findMobileScaffold(id) {
  return typeof id === 'string' ? MOBILE_SCAFFOLD_INFO.find((item) => item.id === id) : undefined
}

const PLATFORM_META = {
  ios: {
    label: 'iOS',
    name: 'Apple HIG',
    fontStack: '"SF Pro Text", "SF Pro Display", -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif',
    buttonRadius: 'var(--radius-md)',
    fieldRadius: 'var(--radius-md)',
    cardRadius: 'var(--radius-lg)',
    segmentRadius: 'var(--radius-md)',
  },
  android: {
    label: 'Android',
    name: 'Material 3',
    fontStack: '"Roboto", "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif',
    buttonRadius: 'var(--radius-lg)',
    fieldRadius: 'var(--radius-sm)',
    cardRadius: 'var(--radius-md)',
    segmentRadius: 'var(--radius-lg)',
  },
  harmonyos: {
    label: 'HarmonyOS',
    name: 'HarmonyOS Design',
    fontStack: '"HarmonyOS Sans", "HarmonyOS Sans SC", "Microsoft YaHei", system-ui, sans-serif',
    buttonRadius: 'var(--radius-lg)',
    fieldRadius: 'var(--radius-md)',
    cardRadius: 'var(--radius-md)',
    segmentRadius: 'var(--radius-lg)',
  },
}

const CSS_TOKEN_SPEC = [
  ['--color-bg', 'color.bg'],
  ['--color-surface', 'color.surface'],
  ['--color-fg', 'color.fg'],
  ['--color-fg-muted', 'color.fgMuted'],
  ['--color-border', 'color.border'],
  ['--color-brand', 'color.brand'],
  ['--color-on-brand', 'color.on.brand'],
  ['--color-danger', 'color.danger'],
  ['--color-success', 'color.success'],
  ['--color-warning', 'color.warning'],
  ['--color-focus', 'color.focus'],
  ['--space-sm', 'space.sm'],
  ['--space-md', 'space.md'],
  ['--space-lg', 'space.lg'],
  ['--radius-sm', 'radius.sm'],
  ['--radius-md', 'radius.md'],
  ['--radius-lg', 'radius.lg'],
  ['--text-title', 'text.title'],
  ['--text-body', 'text.body'],
  ['--text-label', 'text.label'],
  ['--text-caption', 'text.caption'],
  ['--touch-min', 'touch.target.min'],
  ['--motion-fast', 'motion.fast'],
  ['--motion-standard', 'motion.standard'],
  ['--shadow-card', 'elevation.1'],
  ['--shadow-overlay', 'shadow.overlay'],
]

function cssToken(token, dark) {
  const raw = dark && token.darkValue !== null && token.darkValue !== undefined ? token.darkValue : token.value
  if (token.type === 'dimension') return String(raw).replace(/(?:pt|dp|vp|sp|fp|px)\b/i, 'px').trim()
  return String(raw)
}

function platformExtras(platformId, dark) {
  const meta = PLATFORM_META[platformId]
  const lines = [
    'font-family: ' + meta.fontStack + ';',
    '--btn-radius: ' + meta.buttonRadius + ';',
    '--field-radius: ' + meta.fieldRadius + ';',
    '--card-radius: ' + meta.cardRadius + ';',
    '--segment-radius: ' + meta.segmentRadius + ';',
    '--radius-pill: 999px;',
    '--space-xs: 4px;',
    '--space-xl: calc(var(--space-lg) + var(--space-md));',
    '--segment-active-bg: var(--color-fg);',
    '--segment-active-fg: var(--color-bg);',
    '--field-bg: var(--color-bg);',
  ]
  if (platformId === 'ios') {
    lines.push('--primary-bg: var(--color-fg);', '--primary-fg: var(--color-bg);', '--link-color: var(--color-fg);', '--mark-bg: var(--color-fg);', '--mark-fg: var(--color-bg);')
  } else if (platformId === 'android') {
    lines.push('--primary-bg: var(--color-brand);', '--primary-fg: var(--color-on-brand);', '--link-color: var(--color-brand);', '--mark-bg: var(--color-brand);', '--mark-fg: var(--color-on-brand);')
  } else {
    lines.push('--primary-bg: var(--color-brand);', '--primary-fg: ' + (dark ? 'var(--color-bg)' : 'var(--color-on-brand)') + ';', '--link-color: var(--color-brand);', '--mark-bg: var(--color-brand);', '--mark-fg: ' + (dark ? 'var(--color-bg)' : 'var(--color-on-brand)') + ';')
  }
  return lines.join('\n  ')
}

function variablesBlock(bundle, platformId, dark) {
  const byId = new Map(bundle.allTokens.map((token) => [token.id, token]))
  const lines = []
  for (const [name, id] of CSS_TOKEN_SPEC) {
    const token = byId.get(id)
    if (token === undefined) throw new Error('scaffold token missing: ' + platformId + '/' + id)
    lines.push(name + ': ' + cssToken(token, dark) + ';')
  }
  return lines.join('\n  ') + '\n  ' + platformExtras(platformId, dark)
}

const BASE_CSS = `
* { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; }
body { margin: 0; min-height: 100dvh; background: var(--color-bg); color: var(--color-fg); font-family: var(--font-sans); font-size: var(--text-body); line-height: 1.45; }
button, input { font: inherit; }
button { color: inherit; }
[hidden] { display: none !important; }
h1, h2, p, ul, fieldset { margin: 0; }
ul { padding: 0; list-style: none; }
:where(button, a, input, select, textarea, [tabindex]):focus-visible { outline: 3px solid var(--color-focus); outline-offset: 2px; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.app { width: 100%; max-width: 430px; height: 100dvh; margin: 0 auto; background: var(--color-bg); display: flex; flex-direction: column; overflow: hidden; }
.topbar { flex: 0 0 auto; display: flex; align-items: center; justify-content: space-between; gap: var(--space-sm); min-height: var(--touch-min); padding: calc(var(--space-sm) + env(safe-area-inset-top, 0px)) var(--space-md) var(--space-sm); }
.brandmark { display: flex; align-items: center; gap: var(--space-sm); font-size: max(var(--text-label), 14px); font-weight: 650; letter-spacing: 0.01em; min-width: 0; }
.brandmark .mark { flex: 0 0 auto; width: 32px; height: 32px; border-radius: var(--radius-sm); display: inline-flex; align-items: center; justify-content: center; background: var(--mark-bg); color: var(--mark-fg); font-size: var(--text-label); font-weight: 750; }
.topbar-title { flex: 1 1 auto; min-width: 0; text-align: center; font-size: max(var(--text-label), 15px); line-height: 1.3; font-weight: 700; }
.iconbtn { flex: 0 0 auto; width: var(--touch-min); height: var(--touch-min); min-width: var(--touch-min); min-height: var(--touch-min); display: inline-flex; align-items: center; justify-content: center; border-radius: var(--radius-pill); border: 1px solid var(--color-border); background: transparent; color: var(--color-fg); cursor: pointer; }
.iconbtn:hover { background: color-mix(in srgb, var(--color-fg) 7%, transparent); }
.theme-icon { width: 20px; height: 20px; display: block; }
.theme-icon.is-moon { display: none; }
:root[data-theme="dark"] .theme-icon.is-sun { display: none; }
:root[data-theme="dark"] .theme-icon.is-moon { display: block; }
.app-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden; -webkit-overflow-scrolling: touch; scrollbar-width: thin; }
.screen { padding: var(--space-sm) var(--space-md) calc(var(--space-xl) + env(safe-area-inset-bottom, 0px)); display: flex; flex-direction: column; gap: var(--space-lg); }
.stack { display: flex; flex-direction: column; gap: var(--space-sm); }
.stack-lg { display: flex; flex-direction: column; gap: var(--space-md); }
.row { display: flex; align-items: center; gap: var(--space-sm); }
.between { justify-content: space-between; }
.grow { flex: 1 1 auto; min-width: 0; }
.muted { color: var(--color-fg-muted); }
.caption { font-size: var(--text-caption); line-height: 1.45; color: var(--color-fg-muted); overflow-wrap: anywhere; }
.eyebrow { font-size: var(--text-caption); line-height: 1.45; color: var(--color-fg-muted); font-weight: 650; letter-spacing: 0.04em; }
.hero { display: flex; flex-direction: column; gap: var(--space-xs); padding-top: var(--space-sm); }
h1 { font-size: var(--text-title); line-height: 1.16; letter-spacing: -0.015em; font-weight: 720; overflow-wrap: anywhere; }
h2 { font-size: max(var(--text-label), 15px); line-height: 1.3; font-weight: 700; }
.lead { color: var(--color-fg-muted); font-size: var(--text-body); line-height: 1.45; }
.card { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--card-radius); padding: var(--space-md); display: flex; flex-direction: column; gap: var(--space-md); min-width: 0; }
.fieldset-reset { border: 1px solid var(--color-border); margin: 0; min-width: 0; }
.section-legend { padding: 0; font-size: max(var(--text-label), 15px); line-height: 1.3; font-weight: 700; }
.segmented { border: 0; margin: 0; padding: 4px; display: grid; grid-template-columns: 1fr 1fr; gap: 4px; background: var(--color-surface); border-radius: var(--segment-radius); min-width: 0; }
.segmented button[role="tab"], .segmented span { display: flex; align-items: center; justify-content: center; min-height: var(--touch-min); width: 100%; padding: 0 var(--space-sm); border: 0; border-radius: var(--segment-radius); font-size: max(var(--text-label), 14px); line-height: 1.3; font-weight: 650; text-align: center; color: var(--color-fg-muted); background: transparent; cursor: pointer; overflow-wrap: anywhere; }
.segmented button[role="tab"][aria-selected="true"], .segmented input:checked + span { background: var(--segment-active-bg); color: var(--segment-active-fg); }
.segmented-radio label { position: relative; display: block; min-width: 0; border-radius: var(--segment-radius); }
.segmented-radio label span { border-radius: calc(var(--segment-radius) - 0px); }
.segmented-radio input, .choice input, .pay-option input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.choice input, .pay-option input { inset: -1.5px; width: auto; height: auto; }
.segmented-radio label:has(input:focus-visible) span, .choice:has(input:focus-visible), .pay-option:has(input:focus-visible) { outline: 3px solid var(--color-focus); outline-offset: 2px; }
.segmented-radio label:has(input:disabled) span { opacity: 0.5; cursor: not-allowed; }
.field { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.field > label, .field-label { font-size: max(var(--text-label), 14px); line-height: 1.3; font-weight: 650; color: var(--color-fg); }
.input-wrap { display: flex; align-items: center; gap: var(--space-xs); min-height: calc(var(--touch-min) + 8px); padding: 0 var(--space-sm) 0 var(--space-md); background: var(--field-bg); border: 1.5px solid var(--color-border); border-radius: var(--field-radius); transition: border-color var(--motion-fast) ease, box-shadow var(--motion-fast) ease; min-width: 0; }
.input-wrap:focus-within { border-color: var(--color-focus); box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-focus) 20%, transparent); }
.input-wrap[data-invalid="true"] { border-color: var(--color-danger); }
.input-wrap input { flex: 1 1 auto; min-width: 0; width: 100%; min-height: var(--touch-min); border: 0; padding: 0; background: transparent; color: var(--color-fg); font-size: var(--text-body); border-radius: var(--radius-sm); }
.input-wrap input::placeholder { color: var(--color-fg-muted); opacity: 1; }
.field-error { display: flex; align-items: flex-start; gap: var(--space-sm); padding: var(--space-sm); border: 0; border-left: 3px solid var(--color-danger); border-radius: var(--radius-sm); background: color-mix(in srgb, var(--color-danger) 12%, var(--color-surface)); color: var(--color-fg); font-size: var(--text-caption); line-height: 1.45; font-weight: 600; }
.field-error::before { content: "!"; flex: 0 0 auto; width: 18px; height: 18px; border-radius: var(--radius-pill); background: var(--color-danger); color: var(--color-bg); display: inline-flex; align-items: center; justify-content: center; font-size: var(--text-caption); font-weight: 800; line-height: 1; }
.btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: var(--space-sm); min-height: var(--touch-min); padding: 0 var(--space-md); border: 1px solid transparent; border-radius: var(--btn-radius); font-size: var(--text-body); line-height: 1.25; font-weight: 680; text-align: center; cursor: pointer; transition: transform var(--motion-fast) ease, opacity var(--motion-fast) ease, background-color var(--motion-fast) ease; }
.btn:active:not(:disabled) { transform: scale(0.985); }
.btn:disabled { cursor: not-allowed; opacity: 0.55; }
.btn-primary { background: var(--primary-bg); color: var(--primary-fg); min-height: calc(var(--touch-min) + 4px); }
.btn-primary:hover:not(:disabled) { background: color-mix(in srgb, var(--primary-bg) 88%, var(--primary-fg)); }
.btn-secondary { background: transparent; color: var(--color-fg); border-color: var(--color-border); }
.btn-secondary:hover:not(:disabled) { background: color-mix(in srgb, var(--color-fg) 6%, transparent); }
.btn-block { width: 100%; }
.btn-link { display: inline-flex; align-items: center; justify-content: center; min-width: var(--touch-min); min-height: var(--touch-min); padding: 0 var(--space-xs); border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--link-color); font-size: max(var(--text-label), 14px); line-height: 1.3; font-weight: 680; text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1.5px; cursor: pointer; }
.btn-link:hover:not(:disabled) { background: color-mix(in srgb, var(--color-fg) 7%, transparent); }
.btn-link:disabled { cursor: not-allowed; opacity: 0.65; }
.inline-action { flex: 0 0 auto; margin-right: calc(var(--space-xs) * -1); }
.divider { display: flex; align-items: center; gap: var(--space-sm); color: var(--color-fg-muted); font-size: var(--text-caption); line-height: 1.45; }
.divider::before, .divider::after { content: ""; flex: 1 1 auto; height: 1px; background: var(--color-border); }
.notice { padding: var(--space-sm) var(--space-md); border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-surface); color: var(--color-fg-muted); font-size: var(--text-caption); line-height: 1.45; overflow-wrap: anywhere; }
.spinner { flex: 0 0 auto; width: 18px; height: 18px; border: 2px solid currentColor; border-right-color: transparent; border-radius: var(--radius-pill); animation: spin var(--motion-standard) linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.success-panel { align-items: flex-start; gap: var(--space-md); padding: var(--space-lg); }
.success-mark { width: 48px; height: 48px; border-radius: var(--radius-pill); display: inline-flex; align-items: center; justify-content: center; background: var(--color-fg); color: var(--color-bg); }
.success-mark svg { width: 24px; height: 24px; display: block; }
/* Programmatic focus on the non-interactive success heading is announced by screen readers; no visual ring is needed. */
.success-panel h2:focus { outline: none; }
.success-panel h2 { font-size: var(--text-title); line-height: 1.16; letter-spacing: -0.015em; }
.summary-line { width: 100%; display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-md); font-size: var(--text-body); line-height: 1.45; }
.summary-line .muted { min-width: 0; overflow-wrap: anywhere; }
.summary-line strong, .summary-line > span:last-child { flex: 0 0 auto; text-align: right; font-variant-numeric: tabular-nums; }
.summary-line.total { padding-top: var(--space-sm); border-top: 1px solid var(--color-border); align-items: baseline; font-weight: 700; }
.summary-line.total strong { font-size: var(--text-title); line-height: 1.16; }
.checkout-topbar .topbar-title { padding: 0 var(--space-xs); }
.address-block { display: flex; flex-direction: column; gap: 4px; min-width: 0; overflow-wrap: anywhere; }
.address-block strong { font-size: var(--text-body); }
.line-list { display: flex; flex-direction: column; }
.line-item { display: flex; align-items: center; gap: var(--space-sm); padding: var(--space-sm) 0; border-bottom: 1px solid var(--color-border); min-width: 0; }
.line-item:first-child { padding-top: 0; }
.line-item:last-child { border-bottom: 0; padding-bottom: 0; }
.item-thumb { flex: 0 0 auto; width: 48px; height: 48px; border-radius: var(--radius-sm); background: color-mix(in srgb, var(--color-brand) 14%, var(--color-surface)); color: var(--color-fg); display: inline-flex; align-items: center; justify-content: center; }
.item-thumb svg { width: 24px; height: 24px; display: block; }
.item-info { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.item-info strong { font-size: var(--text-body); line-height: 1.3; overflow-wrap: anywhere; }
.item-price { font-variant-numeric: tabular-nums; }
.stepper { flex: 0 0 auto; display: flex; align-items: center; gap: 4px; }
.stepper-btn { width: var(--touch-min); height: var(--touch-min); min-width: var(--touch-min); min-height: var(--touch-min); display: inline-flex; align-items: center; justify-content: center; border: 1px solid var(--color-border); border-radius: var(--radius-pill); background: var(--color-bg); color: var(--color-fg); font-size: var(--text-body); font-weight: 700; cursor: pointer; }
.stepper-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--color-fg) 7%, transparent); }
.stepper-btn:disabled { cursor: not-allowed; opacity: 0.45; }
.qty { min-width: 24px; text-align: center; font-weight: 700; font-variant-numeric: tabular-nums; }
.option-grid { display: grid; grid-template-columns: 1fr; gap: var(--space-sm); }
.choice { position: relative; display: flex; align-items: center; min-height: var(--touch-min); padding: 0 var(--space-sm); border: 1.5px solid var(--color-border); border-radius: var(--field-radius); background: var(--color-bg); color: var(--color-fg); font-size: max(var(--text-label), 14px); line-height: 1.3; font-weight: 600; cursor: pointer; overflow-wrap: anywhere; }
.choice:has(input:checked) { border-color: var(--color-focus); background: color-mix(in srgb, var(--color-brand) 10%, var(--color-surface)); box-shadow: inset 0 0 0 1px var(--color-focus); }
.choice:has(input:disabled) { opacity: 0.5; cursor: not-allowed; }
.pay-option { position: relative; display: flex; align-items: center; gap: var(--space-sm); min-height: calc(var(--touch-min) + 16px); padding: var(--space-sm) var(--space-md); border: 1.5px solid var(--color-border); border-radius: var(--field-radius); background: var(--color-bg); cursor: pointer; }
.pay-option:has(input:checked) { border-color: var(--color-focus); box-shadow: inset 0 0 0 1px var(--color-focus); }
.pay-copy { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.pay-copy strong { font-size: var(--text-body); line-height: 1.3; }
.pay-check { flex: 0 0 auto; width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center; border-radius: var(--radius-pill); border: 1.5px solid var(--color-border); color: var(--color-fg); opacity: 0.6; }
.pay-check svg { width: 16px; height: 16px; display: block; opacity: 0; }
.pay-option:has(input:checked) .pay-check { border-color: var(--color-focus); background: var(--color-focus); color: var(--color-bg); opacity: 1; }
.pay-option:has(input:checked) .pay-check svg { opacity: 1; }
.checkout-form { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
.checkout-bar { flex: 0 0 auto; display: flex; flex-direction: column; gap: var(--space-sm); padding: var(--space-sm) var(--space-md) calc(var(--space-sm) + env(safe-area-inset-bottom, 0px)); background: var(--color-surface); border-top: 1px solid var(--color-border); box-shadow: var(--shadow-overlay); z-index: 2; }
.bar-row { display: flex; align-items: center; gap: var(--space-md); }
.bar-total { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.bar-total strong { font-size: var(--text-title); line-height: 1.1; font-weight: 750; font-variant-numeric: tabular-nums; white-space: nowrap; }
.place-btn { flex: 0 1 auto; min-width: 144px; padding: 0 var(--space-lg); }
.bar-error { margin: 0; }
@media (min-width: 380px) {
  .option-grid { grid-template-columns: 1fr 1fr; }
  .option-grid .choice:last-child { grid-column: 1 / -1; }
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .theme-icon.is-sun { display: none; }
  :root:not([data-theme="light"]) .theme-icon.is-moon { display: block; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
  .spinner { animation: none; }
  .btn:active:not(:disabled) { transform: none; }
}
`

function themeToggleMarkup() {
  return [
    '<button id="theme-toggle" class="theme-icon-btn iconbtn" type="button" aria-label="切换到深色外观" aria-pressed="false">',
    '  <svg class="theme-icon is-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"></path></svg>',
    '  <svg class="theme-icon is-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z"></path></svg>',
    '</button>',
  ].join('\n')
}

const CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"></path></svg>'
const CHEVRON_LEFT_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg>'
const CUP_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Z"></path><path d="M16 9h2a3 3 0 0 1 0 6h-2M8 4v2M12 4v2"></path></svg>'
const CROISSANT_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15c2-5 5-8 8-8s6 3 8 8c-2 2-5 2-8 0-3 2-6 2-8 0Z"></path><path d="M9 10c1 2 1 5 0 7M15 10c-1 2-1 5 0 7"></path></svg>'

const SHARED_SCRIPT = [
  '(function(){',
  '  var root = document.documentElement;',
  '  var btn = document.getElementById("theme-toggle");',
  '  if (!btn) return;',
  '  function isDark(){ var attr = root.getAttribute("data-theme"); return attr ? attr === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches; }',
  '  function sync(){ var dark = isDark(); btn.setAttribute("aria-label", dark ? "切换到浅色外观" : "切换到深色外观"); btn.setAttribute("aria-pressed", dark ? "true" : "false"); }',
  '  btn.addEventListener("click", function(){ root.setAttribute("data-theme", isDark() ? "light" : "dark"); sync(); });',
  '  sync();',
  '})();',
].join('\n')

function signInMarkup(platformId, bundle) {
  const meta = PLATFORM_META[platformId]
  return `
<div class="app" data-platform="${platformId}">
  <header class="topbar">
    <div class="brandmark"><span class="mark" aria-hidden="true">D</span><span>Design Hub</span></div>
    ${themeToggleMarkup()}
  </header>
  <main class="app-scroll screen" id="signin-main">
    <section id="signin-view" class="stack-lg" aria-labelledby="signin-title">
      <div class="hero">
        <p class="eyebrow">PILOT · ${meta.label} · ${meta.name}</p>
        <h1 id="signin-title">欢迎回来</h1>
        <p class="lead">登录后继续管理订单、收藏与专属优惠。</p>
      </div>
      <div class="card stack-lg">
        <div class="segmented" role="tablist" aria-label="登录方式">
          <button type="button" role="tab" id="tab-password" aria-controls="panel-password" aria-selected="true" tabindex="0">密码登录</button>
          <button type="button" role="tab" id="tab-code" aria-controls="panel-code" aria-selected="false" tabindex="-1">验证码登录</button>
        </div>
        <form id="signin-form" class="stack-lg" novalidate>
          <div class="stack">
            <div class="field">
              <label for="identifier">邮箱或手机号</label>
              <div class="input-wrap" data-invalid="false">
                <input id="identifier" name="identifier" type="text" inputmode="email" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="name@example.com" value="demo@designhub.app" aria-describedby="identifier-hint identifier-error" aria-invalid="false" required>
              </div>
              <p id="identifier-hint" class="caption">演示账号已预填，可直接继续。</p>
              <p id="identifier-error" class="field-error" role="alert" hidden></p>
            </div>
            <div id="panel-password" role="tabpanel" aria-labelledby="tab-password" class="stack">
              <div class="field">
                <label for="password">密码</label>
                <div class="input-wrap" data-invalid="false">
                  <input id="password" name="password" type="password" autocomplete="current-password" minlength="8" value="designhub2026" aria-describedby="password-error" aria-invalid="false" required>
                  <button type="button" id="password-toggle" class="btn-link inline-action" aria-label="显示密码" aria-pressed="false">显示</button>
                </div>
                <p id="password-error" class="field-error" role="alert" hidden></p>
              </div>
              <div class="row between">
                <span class="caption">演示密码已预填，至少 8 位</span>
                <button type="button" id="forgot-btn" class="btn-link">忘记密码？</button>
              </div>
            </div>
            <div id="panel-code" role="tabpanel" aria-labelledby="tab-code" class="stack" hidden>
              <div class="field">
                <label for="code">6 位验证码</label>
                <div class="input-wrap" data-invalid="false">
                  <input id="code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="123456" value="123456" aria-describedby="code-error" aria-invalid="false">
                </div>
                <p id="code-error" class="field-error" role="alert" hidden></p>
              </div>
              <div class="row between">
                <span class="caption">演示验证码：123456</span>
                <button type="button" id="send-code" class="btn-link">发送验证码</button>
              </div>
            </div>
            <p id="form-status" class="notice" role="status" aria-live="polite" hidden></p>
            <button type="submit" id="signin-submit" class="btn btn-primary btn-block">
              <span class="spinner" id="signin-spinner" aria-hidden="true" hidden></span>
              <span id="signin-submit-label">继续</span>
            </button>
          </div>
        </form>
        <div class="divider" aria-hidden="true"><span>或</span></div>
        <button type="button" id="passkey-btn" class="btn btn-secondary btn-block">使用通行密钥继续</button>
      </div>
      <p class="caption">原创建模样板 · 令牌包 ${bundle.packVersion} · 所有验证均为本地演示，不发送真实邮件、短信或凭据。</p>
    </section>
    <section id="signin-success" class="card success-panel" role="region" aria-labelledby="signin-success-title" hidden>
      <div class="success-mark" aria-hidden="true">${CHECK_SVG}</div>
      <p class="eyebrow">本地演示校验通过</p>
      <h2 id="signin-success-title" tabindex="-1">登录成功</h2>
      <p class="lead">欢迎回来，林晓。接入真实认证后，此处将跳转到你的账户首页。</p>
      <div class="summary-line"><span class="muted">登录方式</span><strong id="success-method">密码登录</strong></div>
      <button type="button" id="reset-signin" class="btn btn-secondary btn-block">返回登录表单</button>
    </section>
  </main>
</div>`
}

function signInScript() {
  return [
    '(function(){',
    '  function byId(id){ return document.getElementById(id); }',
    '  var form = byId("signin-form");',
    '  var submitBtn = byId("signin-submit");',
    '  var submitLabel = byId("signin-submit-label");',
    '  var spinner = byId("signin-spinner");',
    '  var status = byId("form-status");',
    '  var tabs = [byId("tab-password"), byId("tab-code")];',
    '  var panels = { password: byId("panel-password"), code: byId("panel-code") };',
    '  var mode = "password";',
    '  var busy = false;',
    '  var fields = ["identifier", "password", "code"];',
    '  function clearField(id){ var input = byId(id); input.setAttribute("aria-invalid", "false"); input.closest(".input-wrap").setAttribute("data-invalid", "false"); var err = byId(id + "-error"); err.textContent = ""; err.hidden = true; }',
    '  function clearErrors(){ fields.forEach(clearField); }',
    '  function showError(input, message){ var wrap = input.closest(".input-wrap"); wrap.setAttribute("data-invalid", "true"); input.setAttribute("aria-invalid", "true"); var err = byId(input.id + "-error"); err.textContent = message; err.hidden = false; }',
    '  function announce(text){ status.textContent = text; status.hidden = false; }',
    '  function setMode(next){ mode = next; tabs.forEach(function(tab, index){ var on = (next === "password" && index === 0) || (next === "code" && index === 1); tab.setAttribute("aria-selected", on ? "true" : "false"); tab.tabIndex = on ? 0 : -1; }); panels.password.hidden = next !== "password"; panels.code.hidden = next !== "code"; clearErrors(); status.hidden = true; submitLabel.textContent = next === "password" ? "继续" : "验证并登录"; }',
    '  tabs.forEach(function(tab, index){ tab.addEventListener("click", function(){ setMode(index === 0 ? "password" : "code"); }); tab.addEventListener("keydown", function(event){ if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); var next = index === 0 ? 1 : 0; setMode(next === 0 ? "password" : "code"); tabs[next].focus(); } }); });',
    '  fields.forEach(function(id){ byId(id).addEventListener("input", function(){ clearField(id); }); });',
    '  function validIdentifier(value){ return /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(value) || /^1\\d{10}$/.test(value); }',
    '  function setBusy(next){ busy = next; submitBtn.disabled = next; spinner.hidden = !next; form.setAttribute("aria-busy", next ? "true" : "false"); }',
    '  form.addEventListener("submit", function(event){ event.preventDefault(); if (busy) return; clearErrors(); status.hidden = true; var identifier = byId("identifier"); var password = byId("password"); var code = byId("code"); var first = null; if (!validIdentifier(identifier.value.trim())) { showError(identifier, "请输入有效邮箱或 11 位手机号。"); first = first || identifier; } if (mode === "password") { if (password.value.length < 8) { showError(password, "密码至少需要 8 位字符。"); first = first || password; } } else if (!/^\\d{6}$/.test(code.value.trim())) { showError(code, "请输入 6 位数字验证码。"); first = first || code; } if (first) { first.focus(); return; } setBusy(true); window.setTimeout(function(){ setBusy(false); byId("signin-view").hidden = true; byId("signin-success").hidden = false; byId("success-method").textContent = mode === "password" ? "密码登录" : "验证码登录"; byId("signin-success-title").focus(); }, 850); });',
    '  byId("reset-signin").addEventListener("click", function(){ byId("signin-success").hidden = true; byId("signin-view").hidden = false; byId("identifier").focus(); });',
    '  byId("password-toggle").addEventListener("click", function(){ var pw = byId("password"); var show = pw.type === "password"; pw.type = show ? "text" : "password"; this.textContent = show ? "隐藏" : "显示"; this.setAttribute("aria-label", show ? "隐藏密码" : "显示密码"); this.setAttribute("aria-pressed", show ? "true" : "false"); });',
    '  byId("forgot-btn").addEventListener("click", function(){ announce("演示提示：真实项目请在这里接入找回密码流程，不会发送邮件。"); });',
    '  byId("passkey-btn").addEventListener("click", function(){ announce("演示提示：本样板未接入通行密钥 / WebAuthn；请使用上方表单继续体验。"); });',
    '  var sendBtn = byId("send-code"); var timer = null; sendBtn.addEventListener("click", function(){ if (sendBtn.disabled) return; sendBtn.disabled = true; var left = 30; sendBtn.textContent = "已发送（" + left + "s）"; announce("验证码已发送到演示账号，不会真实发送。"); timer = window.setInterval(function(){ left -= 1; if (left <= 0) { window.clearInterval(timer); sendBtn.disabled = false; sendBtn.textContent = "重新发送验证码"; } else { sendBtn.textContent = "已发送（" + left + "s）"; } }, 1000); });',
    '  setMode("password");',
    '})();',
  ].join('\n')
}

function checkoutMarkup(platformId, bundle) {
  const meta = PLATFORM_META[platformId]
  return `
<div class="app" data-platform="${platformId}">
  <header class="topbar checkout-topbar">
    <button id="back-btn" type="button" class="iconbtn" aria-label="返回上一级">${CHEVRON_LEFT_SVG}</button>
    <h1 id="checkout-header-title" class="topbar-title">确认订单</h1>
    ${themeToggleMarkup()}
  </header>
  <form id="checkout-form" class="checkout-form" novalidate>
    <main class="app-scroll screen" id="checkout-main">
      <section id="checkout-view" class="stack-lg" aria-label="结算内容">
        <p id="back-status" class="notice" role="status" aria-live="polite" hidden></p>
        <fieldset class="segmented segmented-radio" aria-label="取餐方式">
          <legend class="sr-only">取餐方式</legend>
          <label><input type="radio" name="fulfillment" value="delivery" checked><span>配送到家</span></label>
          <label><input type="radio" name="fulfillment" value="pickup"><span>到店自取</span></label>
        </fieldset>
        <section class="card stack" aria-labelledby="address-heading">
          <div class="row between">
            <h2 id="address-heading">配送地址</h2>
            <button type="button" id="change-address" class="btn-link">更换地址</button>
          </div>
          <div class="address-block" aria-live="polite">
            <strong id="address-name">林晓</strong>
            <span id="address-detail" class="muted">花城路 88 号 2 栋 501</span>
            <span id="delivery-eta" class="caption">预计 18:30–18:45 送达</span>
          </div>
        </section>
        <section class="card stack" aria-labelledby="items-heading">
          <h2 id="items-heading">订单商品</h2>
          <ul class="line-list" id="line-list">
            <li class="line-item" data-index="0">
              <div class="item-thumb" aria-hidden="true">${CUP_SVG}</div>
              <div class="item-info">
                <strong>桂花拿铁</strong>
                <p class="caption">热 · 燕麦奶 · 少糖</p>
                <p class="caption item-price">¥28.00</p>
              </div>
              <div class="stepper" role="group" aria-label="桂花拿铁数量">
                <button type="button" class="stepper-btn dec" data-index="0" aria-label="减少桂花拿铁数量" disabled>−</button>
                <span class="qty" data-qty="0" aria-live="polite">1</span>
                <button type="button" class="stepper-btn inc" data-index="0" aria-label="增加桂花拿铁数量">+</button>
              </div>
            </li>
            <li class="line-item" data-index="1">
              <div class="item-thumb" aria-hidden="true">${CROISSANT_SVG}</div>
              <div class="item-info">
                <strong>海盐可颂</strong>
                <p class="caption">烘焙坊现烤 · 每日限量</p>
                <p class="caption item-price">¥16.00</p>
              </div>
              <div class="stepper" role="group" aria-label="海盐可颂数量">
                <button type="button" class="stepper-btn dec" data-index="1" aria-label="减少海盐可颂数量" disabled>−</button>
                <span class="qty" data-qty="1" aria-live="polite">1</span>
                <button type="button" class="stepper-btn inc" data-index="1" aria-label="增加海盐可颂数量">+</button>
              </div>
            </li>
          </ul>
        </section>
        <fieldset class="card stack fieldset-reset">
          <legend class="section-legend" id="time-legend">送达时间</legend>
          <div class="option-grid" role="radiogroup" aria-labelledby="time-legend">
            <label class="choice"><input type="radio" name="time" value="18:30–18:45" checked><span>18:30–18:45</span></label>
            <label class="choice"><input type="radio" name="time" value="19:00–19:15"><span>19:00–19:15</span></label>
            <label class="choice"><input type="radio" name="time" value="19:30–19:45" disabled><span>19:30–19:45 · 已约满</span></label>
          </div>
        </fieldset>
        <fieldset class="card stack fieldset-reset">
          <legend class="section-legend">支付方式</legend>
          <div class="stack">
            <label class="pay-option">
              <input type="radio" name="payment" value="快捷支付" checked>
              <span class="pay-copy"><strong>快捷支付</strong><span class="caption">已绑定 · 尾号 8842</span></span>
              <span class="pay-check" aria-hidden="true">${CHECK_SVG}</span>
            </label>
            <label class="pay-option">
              <input type="radio" name="payment" value="到店支付">
              <span class="pay-copy"><strong>到店支付</strong><span class="caption">取餐时出示付款码</span></span>
              <span class="pay-check" aria-hidden="true">${CHECK_SVG}</span>
            </label>
          </div>
        </fieldset>
        <section class="card stack" aria-labelledby="summary-heading">
          <h2 id="summary-heading">金额明细</h2>
          <div class="summary-line"><span class="muted">商品小计</span><span id="subtotal">¥44.00</span></div>
          <div class="summary-line"><span class="muted" id="fee-label">配送费</span><span id="delivery-fee">¥6.00</span></div>
          <div class="summary-line"><span class="muted">优惠（满 ¥50 减 ¥5）</span><span id="discount">-¥0.00</span></div>
          <div class="summary-line total"><span>合计</span><strong id="total">¥50.00</strong></div>
        </section>
        <p class="caption">原创建模样板 · 令牌包 ${bundle.packVersion} · 金额、库存、支付均为本地演示，不会产生真实订单或扣款。</p>
      </section>
      <section id="checkout-success" class="card success-panel" role="region" aria-labelledby="checkout-success-title" hidden>
        <div class="success-mark" aria-hidden="true">${CHECK_SVG}</div>
        <p class="eyebrow">本地演示订单已提交</p>
        <h2 id="checkout-success-title" tabindex="-1">下单成功</h2>
        <p class="lead">我们已开始准备你的订单。这是本地演示，不会产生真实交易或扣款。</p>
        <div class="summary-line"><span class="muted">订单号</span><strong>#DH-20261215-042</strong></div>
        <div class="summary-line"><span class="muted">取餐方式</span><strong id="success-mode">配送到家</strong></div>
        <div class="summary-line"><span class="muted">支付方式</span><strong id="success-payment">快捷支付</strong></div>
        <div class="summary-line total"><span>实付金额</span><strong id="success-total">¥50.00</strong></div>
        <button type="button" id="reset-checkout" class="btn btn-secondary btn-block">返回结算样板</button>
      </section>
    </main>
    <footer class="checkout-bar" id="checkout-bar">
      <p id="submit-error" class="field-error bar-error" role="alert" hidden></p>
      <div class="bar-row">
        <div class="bar-total"><span class="caption">合计</span><strong id="bar-total" aria-live="polite">¥50.00</strong></div>
        <button type="submit" id="place-order" class="btn btn-primary place-btn">
          <span class="spinner" id="order-spinner" aria-hidden="true" hidden></span>
          <span id="order-label">提交订单</span>
        </button>
      </div>
    </footer>
  </form>
</div>`
}

function checkoutScript() {
  return [
    '(function(){',
    '  function byId(id){ return document.getElementById(id); }',
    '  var form = byId("checkout-form");',
    '  var placeBtn = byId("place-order");',
    '  var orderLabel = byId("order-label");',
    '  var orderSpinner = byId("order-spinner");',
    '  var submitError = byId("submit-error");',
    '  var quantities = [1, 1];',
    '  var prices = [2800, 1600];',
    '  var mode = "delivery";',
    '  var addressIndex = 0;',
    '  var loading = false;',
    '  var submitted = false;',
    '  var addresses = [{ name: "林晓", detail: "花城路 88 号 2 栋 501" }, { name: "陈默", detail: "云栖公寓 3 栋 602" }];',
    '  var pickup = { name: "初蘅咖啡 · 花城店", detail: "花城路 66 号一层" };',
    '  function money(cents){ return "¥" + (cents / 100).toFixed(2); }',
    '  function selectedTime(){ var input = form.querySelector(\'input[name="time"]:checked\'); return input ? input.value : ""; }',
    '  function selectedPayment(){ var input = form.querySelector(\'input[name="payment"]:checked\'); return input ? input.value : ""; }',
    '  function totals(){ var subtotal = 0; for (var i = 0; i < quantities.length; i += 1) subtotal += prices[i] * quantities[i]; var delivery = mode === "delivery" ? 600 : 0; var discount = subtotal >= 5000 ? 500 : 0; return { subtotal: subtotal, delivery: delivery, discount: discount, total: subtotal + delivery - discount }; }',
    '  function renderTotals(){ var t = totals(); byId("subtotal").textContent = money(t.subtotal); byId("delivery-fee").textContent = mode === "delivery" ? money(t.delivery) : "免配送费"; byId("discount").textContent = "-" + money(t.discount); byId("total").textContent = money(t.total); byId("bar-total").textContent = money(t.total); }',
    '  function renderAddress(){ if (mode === "delivery") { var address = addresses[addressIndex % addresses.length]; byId("address-heading").textContent = "配送地址"; byId("address-name").textContent = address.name; byId("address-detail").textContent = address.detail; byId("delivery-eta").textContent = "预计 " + selectedTime() + " 送达"; byId("change-address").hidden = false; byId("time-legend").textContent = "送达时间"; } else { byId("address-heading").textContent = "自提门店"; byId("address-name").textContent = pickup.name; byId("address-detail").textContent = pickup.detail; byId("delivery-eta").textContent = "预计 15 分钟后可取 · " + selectedTime(); byId("change-address").hidden = true; byId("time-legend").textContent = "到店时间"; } }',
    '  function renderAll(){ document.querySelectorAll(".qty").forEach(function(output, index){ output.textContent = String(quantities[index]); }); document.querySelectorAll(".stepper-btn.dec").forEach(function(button){ var index = Number(button.getAttribute("data-index")); button.disabled = quantities[index] <= 1; }); renderAddress(); renderTotals(); }',
    '  form.querySelectorAll(\'input[name="fulfillment"]\').forEach(function(input){ input.addEventListener("change", function(){ mode = input.value; byId("back-status").hidden = true; renderAll(); }); });',
    '  form.querySelectorAll(\'input[name="time"]\').forEach(function(input){ input.addEventListener("change", function(){ renderAddress(); }); });',
    '  document.querySelectorAll(".stepper-btn").forEach(function(button){ button.addEventListener("click", function(){ var index = Number(button.getAttribute("data-index")); var isInc = button.classList.contains("inc"); if (isInc) { if (quantities[index] < 9) quantities[index] += 1; } else if (quantities[index] > 1) { quantities[index] -= 1; } renderAll(); if (!isInc && quantities[index] <= 1) { var inc = document.querySelector(\'.stepper-btn.inc[data-index="\' + index + \'"]\'); if (inc) inc.focus(); } }); });',
    '  byId("change-address").addEventListener("click", function(){ addressIndex = (addressIndex + 1) % addresses.length; renderAddress(); });',
    '  byId("back-btn").addEventListener("click", function(){ var note = byId("back-status"); note.textContent = "这是独立结算样板：真实应用中返回会回到上一页。"; note.hidden = false; });',
    '  function setLoading(next){ loading = next; placeBtn.disabled = next; orderSpinner.hidden = !next; orderLabel.textContent = next ? "正在提交…" : "提交订单"; form.setAttribute("aria-busy", next ? "true" : "false"); }',
    '  form.addEventListener("submit", function(event){ event.preventDefault(); if (loading || submitted) return; submitError.hidden = true; if (!selectedTime()) { submitError.textContent = "请选择取餐时间。"; submitError.hidden = false; return; } setLoading(true); window.setTimeout(function(){ if (window.navigator.onLine === false) { setLoading(false); submitError.textContent = "网络不可用，请检查连接后重试。"; submitError.hidden = false; placeBtn.focus(); return; } setLoading(false); submitted = true; byId("checkout-view").hidden = true; byId("checkout-success").hidden = false; byId("checkout-bar").hidden = true; byId("checkout-header-title").textContent = "订单完成"; byId("success-mode").textContent = mode === "delivery" ? "配送到家" : "到店自取"; byId("success-payment").textContent = selectedPayment(); byId("success-total").textContent = money(totals().total); byId("checkout-main").scrollTop = 0; byId("checkout-success-title").focus(); }, 900); });',
    '  byId("reset-checkout").addEventListener("click", function(){ submitted = false; setLoading(false); submitError.hidden = true; byId("checkout-success").hidden = true; byId("checkout-view").hidden = false; byId("checkout-bar").hidden = false; byId("checkout-header-title").textContent = "确认订单"; byId("back-status").hidden = true; byId("checkout-main").scrollTop = 0; placeBtn.focus(); });',
    '  renderAll();',
    '})();',
  ].join('\n')
}

function documentHtml({ platformId, templateId, bundle, css, markup, script, title }) {
  const meta = PLATFORM_META[platformId]
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="color-scheme" content="light dark">
  <meta name="description" content="Design Hub ${meta.label} 原创可交互${title}样板，由 design_mobile 令牌生成，仅用于演示。">
  <title>${title}样板 · ${meta.label} · Design Hub</title>
  <style>
/* Design Hub mobile scaffold · ${meta.label} · ${meta.name}
 * 原始字体令牌：${bundle.allTokens.find((token) => token.id === 'font.sans')?.value || meta.name}
 * 仅使用 design_mobile 语义变量、系统字体栈、原创内联 SVG；本地演示无外部网络请求。
 */
:root {
  color-scheme: light dark;
  ${variablesBlock(bundle, platformId, false)}
}
:root[data-theme="dark"] {
  ${variablesBlock(bundle, platformId, true)}
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    ${variablesBlock(bundle, platformId, true).replace(/\n/g, '\n    ')}
  }
}
${BASE_CSS}
  </style>
</head>
<body>
${markup}
<script>
${SHARED_SCRIPT}
</script>
<script>
${script}
</script>
</body>
</html>
`
}

export function createMobileScaffold(bundle, options = {}) {
  if (bundle === null || typeof bundle !== 'object' || bundle.ok !== true || typeof bundle.platformId !== 'string') {
    return { ok: false, error: 'scaffold 需要 buildMobileTokens 返回的有效令牌包。' }
  }
  const platformId = bundle.platformId
  const meta = PLATFORM_META[platformId]
  if (meta === undefined) return { ok: false, error: 'scaffold 暂不支持平台：' + platformId, available: Object.keys(PLATFORM_META) }
  const templateId = typeof options.templateId === 'string' ? options.templateId.trim() : ''
  const info = findMobileScaffold(templateId)
  if (info === undefined) return { ok: false, error: '未知移动样板：' + String(options.templateId ?? ''), available: MOBILE_SCAFFOLD_IDS }
  const title = templateId === 'sign-in' ? '登录' : '结算'
  const markup = templateId === 'sign-in' ? signInMarkup(platformId, bundle) : checkoutMarkup(platformId, bundle)
  const script = templateId === 'sign-in' ? signInScript() : checkoutScript()
  const html = documentHtml({ platformId, templateId, bundle, markup, script, title })
  const features = templateId === 'sign-in'
    ? ['密码登录 / 验证码登录切换', '邮箱或手机号与密码 / 验证码校验', '密码显隐', '加载与成功状态', '深浅色外观切换与 reduced-motion', '键盘可操作、错误与字段关联、读屏状态播报']
    : ['配送到家 / 到店自取切换', '地址切换与自提门店', '商品数量增减、禁用态与焦点回退', '时间段与支付方式单选（含已约满禁用态）', '小计、配送费、满减与合计实时更新', '加载、成功、离线错误重试与深浅色切换']
  return {
    ok: true,
    platformId,
    platformLabel: meta.label,
    templateId,
    name: info.name,
    title: title + '样板 · ' + meta.label,
    filename: templateId + '-' + platformId + '.html',
    packVersion: bundle.packVersion,
    bytes: new TextEncoder().encode(html).length,
    features,
    html,
    next: [
      { tool: 'design_prototype', args: { action: 'apply', title: title + '样板 · ' + meta.label, html: '<返回的 html>', projectPath: '<project>' }, why: '保存为可交互原型修订' },
      { tool: 'design_validate', args: { tokens: '<核心令牌>', css: '<style 内容>', markup: '<body 内容>' }, why: '检查对比度、焦点、可访问名称等' },
    ],
  }
}
