/**
 * Original interactive mobile scaffolds.
 *
 * Two product flows (sign-in, checkout) rendered with the Design Hub mobile
 * token packs for iOS, Android and HarmonyOS. Each document is self-contained:
 * semantic HTML, inline CSS driven by semantic token variables, inline SVG and
 * a small local demo script. No external assets, fonts, network calls or
 * pre-filled real credentials are shipped.
 */

export const MOBILE_SCAFFOLD_IDS = ['onboarding', 'sign-in', 'home-tabs', 'list-detail', 'settings', 'bottom-sheet', 'checkout', 'feedback-states']

export const MOBILE_SCAFFOLD_INFO = [
  {
    id: 'onboarding',
    name: '首次启动与引导',
    summary: '三步引导进度、上一步/跳过、权限准备说明、允许/暂不开启与完成态；含键盘焦点与深浅色。',
    platforms: ['ios', 'android', 'harmonyos'],
  },
  {
    id: 'sign-in',
    name: '登录与注册样板',
    summary: '密码/验证码切换、字段校验、密码显隐、加载与成功状态；含无障碍焦点与深浅色。',
    platforms: ['ios', 'android', 'harmonyos'],
  },
  {
    id: 'home-tabs',
    name: '首页与底部标签导航',
    summary: '首页/发现/订单/我的四个 Tab、会员权益展开、分类筛选、加购物袋与角标、订单再来一单。',
    platforms: ['ios', 'android', 'harmonyos'],
  },
  {
    id: 'list-detail',
    name: '列表与详情',
    summary: '搜索 + 主题筛选、空状态与清除筛选、收藏联动、列表到详情再返回且保留筛选与焦点。',
    platforms: ['ios', 'android', 'harmonyos'],
  },
  {
    id: 'settings',
    name: '设置',
    summary: '深色开关与顶栏同步、通知开关计数、恢复默认设置；语义 role=switch 与状态播报。',
    platforms: ['ios', 'android', 'harmonyos'],
  },
  {
    id: 'bottom-sheet',
    name: '底部弹层',
    summary: '规格选择弹层、实时价格、焦点陷阱、Esc/遮罩/取消关闭、inert 背景与确认回填。',
    platforms: ['ios', 'android', 'harmonyos'],
  },
  {
    id: 'checkout',
    name: '移动端结算样板',
    summary: '配送/自提、地址切换、商品数量、时段与支付方式选择、实时金额、加载/成功/离线重试。',
    platforms: ['ios', 'android', 'harmonyos'],
  },
  {
    id: 'feedback-states',
    name: '加载 / 空 / 出错 / 成功 / 离线反馈',
    summary: '五种反馈态切换、错误重试经加载恢复到成功、空态与成功态操作、aria-busy 与状态播报。',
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
    '--scrim: rgba(0, 0, 0, 0.48);',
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

const EXTRA_CSS = `
/* ---- shared chips, tabs, list and onboarding primitives ---- */
.topbar-actions { display: flex; align-items: center; gap: var(--space-sm); }
.app-page { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
.chip-row { display: flex; flex-wrap: wrap; gap: var(--space-sm); }
.chip { display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-height: var(--touch-min); padding: 0 var(--space-md); border: 1.5px solid var(--color-border); border-radius: var(--radius-pill); background: var(--color-bg); color: var(--color-fg); font-size: max(var(--text-label), 14px); line-height: 1.3; font-weight: 600; cursor: pointer; }
.chip[aria-pressed="true"] { background: var(--segment-active-bg); color: var(--segment-active-fg); border-color: transparent; }
.chip:hover:not([aria-pressed="true"]) { background: color-mix(in srgb, var(--color-fg) 6%, transparent); }
.tabbar { flex: 0 0 auto; display: flex; align-items: stretch; gap: 4px; padding: 4px var(--space-sm) calc(4px + env(safe-area-inset-bottom, 0px)); background: var(--color-surface); border-top: 1px solid var(--color-border); }
.tabbar button { position: relative; flex: 1 1 0; min-width: 0; min-height: max(var(--touch-min), 56px); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; padding: 4px; border: 0; border-radius: var(--radius-md); background: transparent; color: var(--color-fg-muted); font-size: max(var(--text-label), 12px); line-height: 1.2; font-weight: 650; cursor: pointer; }
.tabbar button svg { width: 24px; height: 24px; display: block; }
.tabbar button[aria-selected="true"] { color: var(--color-fg); background: color-mix(in srgb, var(--color-brand) 10%, transparent); }
.tabbar button[aria-selected="true"]::before { content: ""; position: absolute; top: 4px; width: 24px; height: 3px; border-radius: var(--radius-pill); background: var(--color-focus); }
.hero-card { position: relative; overflow: hidden; display: flex; flex-direction: column; gap: var(--space-sm); padding: var(--space-md); border: 1px solid var(--color-border); border-radius: var(--card-radius); background: var(--color-surface); }
.hero-card::after { content: ""; position: absolute; right: -24px; top: -24px; width: 112px; height: 112px; border-radius: var(--radius-pill); background: color-mix(in srgb, var(--color-brand) 18%, transparent); pointer-events: none; }
.hero-card > * { position: relative; z-index: 1; }
.stat-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-sm); }
.stat { display: flex; flex-direction: column; gap: 4px; min-width: 0; padding: var(--space-sm); border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-bg); }
.stat strong { font-size: var(--text-title); line-height: 1.05; font-weight: 750; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.quick-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--space-sm); }
.quick-btn { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; min-height: calc(var(--touch-min) + 24px); padding: var(--space-sm) 4px; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-bg); color: var(--color-fg); font-size: max(var(--text-label), 12px); line-height: 1.25; font-weight: 650; cursor: pointer; text-align: center; }
.quick-btn svg { width: 24px; height: 24px; display: block; }
.product-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-sm); }
.product-card { display: flex; flex-direction: column; gap: var(--space-sm); min-width: 0; padding: var(--space-sm); border: 1px solid var(--color-border); border-radius: var(--card-radius); background: var(--color-bg); }
.product-art { display: flex; align-items: center; justify-content: center; aspect-ratio: 1 / 0.72; border-radius: var(--radius-sm); background: color-mix(in srgb, var(--color-brand) 14%, var(--color-surface)); color: var(--color-fg); }
.product-art svg { width: 48px; height: 48px; display: block; }
.product-card h3 { margin: 0; font-size: var(--text-body); line-height: 1.3; font-weight: 700; overflow-wrap: anywhere; }
.product-meta { display: flex; align-items: center; justify-content: space-between; gap: 4px; flex-wrap: wrap; margin-top: auto; }
.price { font-weight: 750; font-variant-numeric: tabular-nums; }
.btn-sm { min-height: var(--touch-min); padding: 0 var(--space-sm); font-size: max(var(--text-label), 14px); font-weight: 650; }
.order-card { display: flex; flex-direction: column; gap: var(--space-sm); padding: var(--space-md); border: 1px solid var(--color-border); border-radius: var(--card-radius); background: var(--color-bg); }
.order-head { display: flex; align-items: center; justify-content: space-between; gap: var(--space-sm); flex-wrap: wrap; }
.order-head strong { font-size: var(--text-body); }
.list-tabs { display: flex; flex-direction: column; gap: var(--space-md); }
.search-box { display: flex; align-items: center; gap: var(--space-sm); min-height: calc(var(--touch-min) + 8px); padding: 0 var(--space-md); border: 1.5px solid var(--color-border); border-radius: var(--field-radius); background: var(--color-bg); }
.search-box svg { flex: 0 0 auto; width: 20px; height: 20px; color: var(--color-fg-muted); }
.search-box input { flex: 1 1 auto; min-width: 0; width: 100%; min-height: var(--touch-min); padding: 0; border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--color-fg); font-size: var(--text-body); }
.search-box input::placeholder { color: var(--color-fg-muted); opacity: 1; }
.search-box:focus-within { border-color: var(--color-focus); box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-focus) 20%, transparent); }
.result-row { display: flex; align-items: center; justify-content: space-between; gap: var(--space-sm); flex-wrap: wrap; }
.list-stack { display: flex; flex-direction: column; gap: var(--space-sm); }
.list-card { display: flex; align-items: stretch; gap: var(--space-xs); min-width: 0; padding: var(--space-sm); border: 1px solid var(--color-border); border-radius: var(--card-radius); background: var(--color-surface); }
.list-main { flex: 1 1 auto; min-width: 0; min-height: var(--touch-min); display: flex; align-items: flex-start; gap: var(--space-sm); padding: 4px; border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--color-fg); text-align: left; cursor: pointer; }
.list-main:hover { background: color-mix(in srgb, var(--color-fg) 6%, transparent); }
.list-thumb { flex: 0 0 auto; width: 48px; height: 48px; display: inline-flex; align-items: center; justify-content: center; border-radius: var(--radius-sm); background: color-mix(in srgb, var(--color-brand) 16%, var(--color-surface)); color: var(--color-fg); }
.list-thumb svg { width: 24px; height: 24px; display: block; }
.list-copy { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.list-copy strong { font-size: var(--text-body); line-height: 1.3; font-weight: 680; overflow-wrap: anywhere; }
.bookmark-btn { flex: 0 0 auto; align-self: center; }
.bookmark-btn[aria-pressed="true"] { border-color: var(--color-focus); background: color-mix(in srgb, var(--color-brand) 16%, var(--color-bg)); }
.bookmark-btn[aria-pressed="true"] svg { fill: currentColor; }
.bookmark-btn svg { width: 20px; height: 20px; display: block; }
.empty-state { display: flex; flex-direction: column; align-items: center; gap: var(--space-sm); padding: var(--space-lg) var(--space-md); text-align: center; }
.empty-state h3 { margin: 0; font-size: var(--text-body); font-weight: 700; }
.detail-head { display: flex; flex-direction: column; gap: var(--space-sm); }
.detail-title { font-size: var(--text-title); line-height: 1.18; letter-spacing: -0.015em; font-weight: 720; overflow-wrap: anywhere; }
.detail-title:focus { outline: none; }
.detail-cover { display: flex; align-items: center; justify-content: center; min-height: 176px; border: 1px solid var(--color-border); border-radius: var(--card-radius); background: color-mix(in srgb, var(--color-brand) 14%, var(--color-surface)); color: var(--color-fg); }
.detail-cover svg { width: 84px; height: 84px; display: block; }
.article-body { display: flex; flex-direction: column; gap: var(--space-md); }
.article-body p { line-height: 1.65; }
.takeaway { padding: var(--space-sm) var(--space-md); border-left: 3px solid var(--color-focus); border-radius: var(--radius-sm); background: var(--color-surface); font-size: var(--text-body); }
/* ---- onboarding ---- */
.onboarding { display: flex; flex-direction: column; gap: var(--space-md); padding: var(--space-sm) var(--space-md) calc(var(--space-lg) + env(safe-area-inset-bottom, 0px)); }
.progress { display: flex; flex-direction: column; gap: var(--space-sm); }
.progress-meta { display: flex; align-items: center; justify-content: space-between; gap: var(--space-sm); }
.progress-track { height: 6px; overflow: hidden; border: 1px solid var(--color-border); border-radius: var(--radius-pill); background: var(--color-surface); }
.progress-fill { height: 100%; width: 33.333%; border-radius: var(--radius-pill); background: var(--color-focus); transition: width var(--motion-fast) ease; }
.step-panel { display: flex; flex-direction: column; gap: var(--space-md); }
.onboarding-art { display: flex; align-items: center; justify-content: center; min-height: 184px; overflow: hidden; border: 1px solid var(--color-border); border-radius: var(--card-radius); background: color-mix(in srgb, var(--color-brand) 14%, var(--color-surface)); color: var(--color-fg); }
.onboarding-art svg { width: 148px; height: 148px; display: block; }
.step-heading { font-size: var(--text-title); line-height: 1.16; letter-spacing: -0.015em; font-weight: 720; overflow-wrap: anywhere; }
.step-heading:focus { outline: none; }
.benefit-list { display: flex; flex-direction: column; gap: var(--space-sm); }
.benefit-item { display: flex; align-items: flex-start; gap: var(--space-sm); padding: var(--space-sm); border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-surface); }
.benefit-num { flex: 0 0 auto; width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; border-radius: var(--radius-pill); background: var(--color-fg); color: var(--color-bg); font-size: var(--text-caption); font-weight: 750; }
.benefit-copy { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.benefit-copy strong { font-size: var(--text-body); line-height: 1.3; }
.onboarding-actions { display: flex; flex-direction: column; gap: var(--space-sm); margin-top: auto; }
.link-row { display: flex; align-items: center; justify-content: center; gap: var(--space-sm); flex-wrap: wrap; }
/* ---- settings ---- */
.profile-card { display: flex; flex-direction: row; flex-wrap: wrap; align-items: center; gap: var(--space-md); }
.profile-card .grow { flex: 1 1 140px; }
.avatar { flex: 0 0 auto; width: 56px; height: 56px; display: inline-flex; align-items: center; justify-content: center; border-radius: var(--radius-pill); background: var(--color-fg); color: var(--color-bg); font-size: var(--text-label); font-weight: 750; }
.setting-row { display: flex; align-items: center; justify-content: space-between; gap: var(--space-md); min-height: calc(var(--touch-min) + 14px); padding: var(--space-sm) 0; border-bottom: 1px solid var(--color-border); }
.setting-row:last-of-type { border-bottom: 0; }
.setting-copy { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.setting-copy strong { font-size: var(--text-body); line-height: 1.3; font-weight: 650; }
.switch { position: relative; flex: 0 0 auto; width: 56px; min-width: 56px; height: var(--touch-min); padding: 0; border: 0; border-radius: var(--radius-pill); background: transparent; cursor: pointer; }
.switch::before { content: ""; position: absolute; left: 4px; right: 4px; top: 50%; height: 30px; transform: translateY(-50%); border-radius: var(--radius-pill); background: var(--color-fg-muted); transition: background-color var(--motion-fast) ease; }
.switch::after { content: ""; position: absolute; left: 8px; top: 50%; width: 24px; height: 24px; transform: translateY(-50%); border-radius: var(--radius-pill); background: var(--color-bg); box-shadow: var(--shadow-card); transition: transform var(--motion-fast) ease; }
.switch[aria-checked="true"]::before { background: var(--color-focus); }
.switch[aria-checked="true"]::after { transform: translate(22px, -50%); }
/* ---- bottom sheet ---- */
.product-hero { display: flex; flex-direction: column; gap: var(--space-md); }
.product-visual { display: flex; align-items: center; justify-content: center; min-height: 184px; border: 1px solid var(--color-border); border-radius: var(--card-radius); background: color-mix(in srgb, var(--color-brand) 14%, var(--color-surface)); color: var(--color-fg); }
.product-visual svg { width: 112px; height: 112px; display: block; }
.product-title { font-size: var(--text-title); line-height: 1.16; letter-spacing: -0.015em; font-weight: 720; }
.rating-row { display: flex; align-items: center; gap: var(--space-sm); flex-wrap: wrap; }
.tag-pill { display: inline-flex; align-items: center; min-height: 28px; padding: 0 var(--space-sm); border-radius: var(--radius-pill); background: color-mix(in srgb, var(--color-brand) 14%, var(--color-surface)); color: var(--color-fg); font-size: var(--text-caption); line-height: 1.45; font-weight: 650; }
.sheet-backdrop { position: fixed; inset: 0; z-index: 20; display: flex; align-items: flex-end; justify-content: center; background: var(--scrim); }
.sheet { display: flex; flex-direction: column; gap: var(--space-md); width: 100%; max-width: 430px; max-height: 88dvh; overflow-y: auto; padding: var(--space-sm) var(--space-md) calc(var(--space-md) + env(safe-area-inset-bottom, 0px)); border-radius: var(--radius-lg) var(--radius-lg) 0 0; background: var(--color-surface); box-shadow: var(--shadow-overlay); animation: sheet-in var(--motion-standard) ease-out; }
@keyframes sheet-in { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
.sheet-handle { width: 36px; height: 4px; margin: 0 auto; border-radius: var(--radius-pill); background: var(--color-fg-muted); opacity: 0.55; }
.sheet-head { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-sm); }
.sheet-head h2 { font-size: var(--text-title); line-height: 1.16; letter-spacing: -0.015em; }
.sheet-group { display: flex; flex-direction: column; gap: var(--space-sm); min-width: 0; margin: 0; padding: 0; border: 0; }
.sheet-group legend { padding: 0; font-size: max(var(--text-label), 14px); line-height: 1.3; font-weight: 650; }
.choice-row { display: flex; flex-wrap: wrap; gap: var(--space-sm); }
.choice-row .choice { flex: 1 1 auto; justify-content: center; min-width: 96px; }
.sheet-summary { display: flex; align-items: center; justify-content: space-between; gap: var(--space-md); padding-top: var(--space-sm); border-top: 1px solid var(--color-border); font-weight: 650; }
.sheet-actions { display: flex; gap: var(--space-sm); }
.sheet-actions .btn { flex: 1 1 0; min-width: 0; padding: 0 var(--space-sm); }
/* ---- feedback states ---- */
.state-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-sm); }
.state-btn { min-height: var(--touch-min); padding: 0 var(--space-sm); border: 1.5px solid var(--color-border); border-radius: var(--radius-pill); background: var(--color-bg); color: var(--color-fg); font-size: max(var(--text-label), 14px); line-height: 1.3; font-weight: 650; cursor: pointer; }
.state-btn[aria-pressed="true"] { background: var(--segment-active-bg); color: var(--segment-active-fg); border-color: transparent; }
.state-btn:nth-child(5) { grid-column: 1 / -1; }
.feedback-card { align-items: center; justify-content: center; gap: var(--space-md); min-height: 340px; padding: var(--space-lg) var(--space-md); text-align: center; }
.feedback-state { display: flex; flex-direction: column; align-items: center; gap: var(--space-md); width: 100%; }
.state-illus { display: inline-flex; align-items: center; justify-content: center; width: 72px; height: 72px; border-radius: var(--radius-pill); background: color-mix(in srgb, var(--color-brand) 16%, var(--color-surface)); color: var(--color-fg); }
.state-illus svg { width: 34px; height: 34px; display: block; }
.state-illus.is-danger { background: color-mix(in srgb, var(--color-danger) 16%, var(--color-surface)); }
.state-illus.is-success { background: color-mix(in srgb, var(--color-success) 16%, var(--color-surface)); }
.state-illus.is-neutral { background: color-mix(in srgb, var(--color-fg) 8%, var(--color-surface)); }
.feedback-state h2 { font-size: var(--text-title); line-height: 1.16; letter-spacing: -0.015em; }
.feedback-state h2:focus { outline: none; }
.feedback-actions { display: flex; flex-direction: column; gap: var(--space-sm); width: 100%; max-width: 280px; }
.skeleton-stack { display: flex; flex-direction: column; gap: var(--space-sm); width: 100%; }
.skeleton { height: 16px; border-radius: var(--radius-sm); background: linear-gradient(90deg, color-mix(in srgb, var(--color-fg) 8%, var(--color-surface)) 25%, color-mix(in srgb, var(--color-fg) 16%, var(--color-surface)) 37%, color-mix(in srgb, var(--color-fg) 8%, var(--color-surface)) 63%); background-size: 400% 100%; animation: shimmer var(--motion-standard) linear infinite alternate; }
.skeleton.w-60 { width: 60%; }
.skeleton.w-80 { width: 80%; }
.skeleton.w-100 { width: 100%; }
.skeleton.is-tall { height: 64px; }
@keyframes shimmer { from { opacity: 0.55; } to { opacity: 1; } }
.app { position: relative; }
.is-ghost { visibility: hidden; pointer-events: none; }
.iconbtn > svg { width: 20px; height: 20px; display: block; }
.cart-badge { position: absolute; top: 2px; right: 2px; min-width: 20px; height: 20px; padding: 0 4px; display: inline-flex; align-items: center; justify-content: center; border-radius: var(--radius-pill); background: var(--color-fg); color: var(--color-bg); font-size: var(--text-caption); line-height: 1; font-weight: 750; font-variant-numeric: tabular-nums; }
.app-toast { position: absolute; left: var(--space-md); right: var(--space-md); bottom: calc(76px + env(safe-area-inset-bottom, 0px)); z-index: 6; border-color: transparent; background: var(--color-fg); color: var(--color-bg); box-shadow: var(--shadow-overlay); }
@media (prefers-reduced-motion: reduce) {
  .skeleton { animation: none; }
}
`

export function themeToggleMarkup() {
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
const BOOK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z"></path><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5"></path></svg>'
const CUP_TAKEAWAY_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8h12l-1 11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L6 8Z"></path><path d="M9 8V5.5A2.5 2.5 0 0 1 11.5 3h1A2.5 2.5 0 0 1 15 5.5V8"></path></svg>'
const STAR_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"></path></svg>'
const HEART_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 5.6a5.1 5.1 0 0 0-7.2 0L12 7.2l-1.6-1.6a5.1 5.1 0 0 0-7.2 7.2L12 21l8.8-8.2a5.1 5.1 0 0 0 0-7.2Z"></path></svg>'
const ARROW_RIGHT_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>'
const SEARCH_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path></svg>'
const HOME_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V10Z"></path></svg>'
const COMPASS_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"></path></svg>'
const RECEIPT_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2V3Z"></path><path d="M9 8h6M9 12h6M9 16h3"></path></svg>'
const USER_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"></circle><path d="M4 21a8 8 0 0 1 16 0"></path></svg>'
const BELL_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 9a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7Z"></path><path d="M10 20a2 2 0 0 0 4 0"></path></svg>'
const CLOUD_OFF_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.5 5.3A6 6 0 0 1 18 11a4.5 4.5 0 0 1 3 7.4M17.5 19H7a5 5 0 0 1-1.3-9.8"></path></svg>'
const REFRESH_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5"></path><path d="M6.1 8.2A7 7 0 0 1 19.7 10M17.9 15.8A7 7 0 0 1 4.3 14"></path></svg>'
const BAG_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l1 12H4L5 8Z"></path><path d="M9 9V6a3 3 0 0 1 6 0v3"></path></svg>'
const SPARK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"></path></svg>'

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

/* -------------------------------------------------------------- home tabs */

function homeDiscoverCard(item) {
  return `<article class="product-card discovery-card" data-category="${item.category}">
            <div class="product-art" aria-hidden="true">${item.icon}</div>
            <div class="row between"><span class="tag-pill">${item.tag}</span><span class="caption">${item.meta}</span></div>
            <h3>${item.name}</h3>
            <p class="caption">${item.desc}</p>
            <div class="product-meta"><span class="price">${item.price}</span><button type="button" class="btn btn-primary btn-sm add-to-cart" data-add-item="${item.id}" aria-label="加入购物袋：${item.name}">加入购物袋</button></div>
          </article>`
}

function homeTabsMarkup(platformId, bundle) {
  const meta = PLATFORM_META[platformId]
  const discoverItems = [
    { id: 'latte', name: '桂花拿铁', tag: '咖啡', meta: '人气', desc: '桂花香气与燕麦奶的温柔平衡。', price: '¥28.00', icon: CUP_SVG, category: 'coffee' },
    { id: 'coldbrew', name: '青柠冷萃', tag: '咖啡', meta: '清爽', desc: '柑橘尾韵，冰饮回甘。', price: '¥26.00', icon: CUP_TAKEAWAY_SVG, category: 'coffee' },
    { id: 'croissant', name: '海盐可颂', tag: '烘焙', meta: '现烤', desc: '外层酥脆，内里柔软带海盐颗粒。', price: '¥16.00', icon: CROISSANT_SVG, category: 'bakery' },
    { id: 'mug', name: '手作陶杯', tag: '器物', meta: '限量', desc: '温润米白釉色，每只纹理略有不同。', price: '¥88.00', icon: SPARK_SVG, category: 'goods' },
  ]
  return `
<div class="app" data-platform="${platformId}">
  <header class="topbar">
    <div class="brandmark"><span class="mark" aria-hidden="true">D</span><span>初蘅咖啡</span></div>
    <div class="topbar-actions">
      <button id="cart-button" type="button" class="iconbtn" aria-label="购物袋，0 件商品">${BAG_SVG}<span class="cart-badge" id="cart-count" aria-hidden="true">0</span></button>
      ${themeToggleMarkup()}
    </div>
  </header>
  <main class="app-scroll screen" id="home-main">
    <section id="panel-home" class="tab-panel stack-lg" role="tabpanel" aria-labelledby="tab-home">
      <div class="hero">
        <p class="eyebrow">下午好 · ${meta.label} · ${meta.name}</p>
        <h1>今天，想喝点什么？</h1>
        <p class="lead">林晓，本周已为你省下 ¥18。</p>
      </div>
      <section class="hero-card" aria-labelledby="member-heading">
        <p class="eyebrow">本周灵感会员</p>
        <h2 id="member-heading">让喜欢的小店，成为日常。</h2>
        <p class="caption">再消费 ¥36 升级下一等级，解锁烘焙券。</p>
        <button type="button" id="benefit-btn" class="btn btn-secondary btn-block" aria-expanded="false" aria-controls="benefit-note">查看本周权益</button>
        <p id="benefit-note" class="caption" hidden>每周三可领一张烘焙立减券；生日月双倍积分。演示数据，不产生真实权益。</p>
      </section>
      <section aria-labelledby="quick-heading" class="stack">
        <h2 id="quick-heading">快捷入口</h2>
        <div class="quick-grid">
          <button type="button" class="quick-btn" id="quick-discover">${COMPASS_SVG}<span>发现</span></button>
          <button type="button" class="quick-btn" id="quick-orders">${RECEIPT_SVG}<span>订单</span></button>
          <button type="button" class="quick-btn" data-add-item="latte" aria-label="把桂花拿铁加入购物袋">${CUP_SVG}<span>拿铁</span></button>
          <button type="button" class="quick-btn" id="quick-profile">${USER_SVG}<span>我的</span></button>
        </div>
      </section>
      <section class="stack" aria-labelledby="recommend-heading">
        <div class="row between">
          <h2 id="recommend-heading">为你推荐</h2>
          <button type="button" id="home-all" class="btn-link">查看全部</button>
        </div>
        <div class="product-grid">
          <article class="product-card">
            <div class="product-art" aria-hidden="true">${CUP_SVG}</div>
            <h3>桂花拿铁</h3>
            <p class="caption">燕麦奶 · 少糖</p>
            <div class="product-meta"><span class="price">¥28.00</span><button type="button" class="btn btn-primary btn-sm add-to-cart" data-add-item="latte" aria-label="加入购物袋：桂花拿铁">加入购物袋</button></div>
          </article>
          <article class="product-card">
            <div class="product-art" aria-hidden="true">${CROISSANT_SVG}</div>
            <h3>海盐可颂</h3>
            <p class="caption">每日现烤 · 限量</p>
            <div class="product-meta"><span class="price">¥16.00</span><button type="button" class="btn btn-primary btn-sm add-to-cart" data-add-item="croissant" aria-label="加入购物袋：海盐可颂">加入购物袋</button></div>
          </article>
        </div>
      </section>
    </section>
    <section id="panel-discover" class="tab-panel stack-lg" role="tabpanel" aria-labelledby="tab-discover" hidden>
      <div class="hero">
        <p class="eyebrow">发现</p>
        <h1>发现好味</h1>
        <p class="lead">按今天的口味，挑一件喜欢的。</p>
      </div>
      <div class="chip-row" role="group" aria-label="按类别筛选">
        <button type="button" class="filter-chip chip" data-filter="all" aria-pressed="true">全部</button>
        <button type="button" class="filter-chip chip" data-filter="coffee" aria-pressed="false">咖啡</button>
        <button type="button" class="filter-chip chip" data-filter="bakery" aria-pressed="false">烘焙</button>
        <button type="button" class="filter-chip chip" data-filter="goods" aria-pressed="false">器物</button>
      </div>
      <div class="result-row"><p id="discover-count" class="caption" role="status" aria-live="polite">显示 4 款好味</p></div>
      <div class="product-grid" id="discover-grid">
        ${discoverItems.map(homeDiscoverCard).join('\n        ')}
      </div>
    </section>
    <section id="panel-orders" class="tab-panel stack-lg" role="tabpanel" aria-labelledby="tab-orders" hidden>
      <div class="hero">
        <p class="eyebrow">订单</p>
        <h1>我的订单</h1>
        <p class="lead">看看今天的安排，或把喜欢的再来一份。</p>
      </div>
      <article class="order-card" aria-labelledby="order-1042-title">
        <div class="order-head"><strong id="order-1042-title">#DH-1042</strong><span class="tag-pill">制作中</span></div>
        <div class="row between"><span>桂花拿铁 × 1</span><span class="price">¥28.00</span></div>
        <p class="caption">预计 18:30–18:45 送达 · 花城路 88 号</p>
        <button type="button" class="btn btn-secondary btn-block reorder-btn" data-reorder-item="latte" aria-label="再来一单：桂花拿铁">再来一单</button>
      </article>
      <article class="order-card" aria-labelledby="order-1039-title">
        <div class="order-head"><strong id="order-1039-title">#DH-1039</strong><span class="tag-pill">已完成</span></div>
        <div class="row between"><span>海盐可颂 × 2</span><span class="price">¥32.00</span></div>
        <p class="caption">昨日 09:15 自提 · 初蘅咖啡花城店</p>
        <button type="button" class="btn btn-secondary btn-block reorder-btn" data-reorder-item="croissant" aria-label="再来一单：海盐可颂">再来一单</button>
      </article>
    </section>
    <section id="panel-profile" class="tab-panel stack-lg" role="tabpanel" aria-labelledby="tab-profile" hidden>
      <div class="hero">
        <p class="eyebrow">我的</p>
        <h1>个人中心</h1>
        <p class="lead">你的会员足迹与灵感收藏。</p>
      </div>
      <section class="card">
        <div class="profile-card">
          <span class="avatar" aria-hidden="true">LX</span>
          <div class="grow"><h2>林晓</h2><p class="caption">demo@designhub.app · 每周灵感会员 Lv.2</p></div>
        </div>
      </section>
      <div class="stat-grid" aria-label="会员数据">
        <div class="stat"><strong>3</strong><span class="caption">可用优惠券</span></div>
        <div class="stat"><strong>128</strong><span class="caption">灵感积分</span></div>
        <div class="stat"><strong>4</strong><span class="caption">本周收藏</span></div>
      </div>
      <section class="card stack" aria-labelledby="profile-more-heading">
        <h2 id="profile-more-heading">继续探索</h2>
        <p class="caption">所有账号、积分、订单与收藏均为本地演示数据，不会写入真实账户。</p>
        <button type="button" id="profile-orders" class="btn btn-primary btn-block">查看订单</button>
        <button type="button" id="profile-home" class="btn btn-secondary btn-block">回到首页</button>
      </section>
    </section>
  </main>
  <nav class="tabbar" role="tablist" aria-label="主导航">
    <button type="button" role="tab" id="tab-home" aria-controls="panel-home" aria-selected="true" tabindex="0">${HOME_SVG}<span>首页</span></button>
    <button type="button" role="tab" id="tab-discover" aria-controls="panel-discover" aria-selected="false" tabindex="-1">${COMPASS_SVG}<span>发现</span></button>
    <button type="button" role="tab" id="tab-orders" aria-controls="panel-orders" aria-selected="false" tabindex="-1">${RECEIPT_SVG}<span>订单</span></button>
    <button type="button" role="tab" id="tab-profile" aria-controls="panel-profile" aria-selected="false" tabindex="-1">${USER_SVG}<span>我的</span></button>
  </nav>
  <p id="app-toast" class="app-toast notice" role="status" aria-live="polite" hidden></p>
</div>`
}

function homeTabsScript() {
  return [
    '(function(){',
    '  function byId(id){ return document.getElementById(id); }',
    '  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tabbar [role=tab]"));',
    '  var panels = { home: byId("panel-home"), discover: byId("panel-discover"), orders: byId("panel-orders"), profile: byId("panel-profile") };',
    '  var scroller = byId("home-main");',
    '  var cart = 0;',
    '  var toastTimer = null;',
    '  var names = { latte: "桂花拿铁", coldbrew: "青柠冷萃", croissant: "海盐可颂", mug: "手作陶杯" };',
    '  function toast(text){ var el = byId("app-toast"); el.textContent = text; el.hidden = false; if (toastTimer) window.clearTimeout(toastTimer); toastTimer = window.setTimeout(function(){ el.hidden = true; }, 2800); }',
    '  function selectTab(name, moveFocus){ Object.keys(panels).forEach(function(key){ panels[key].hidden = key !== name; }); tabs.forEach(function(tab){ var on = tab.id === "tab-" + name; tab.setAttribute("aria-selected", on ? "true" : "false"); tab.tabIndex = on ? 0 : -1; }); scroller.scrollTop = 0; if (moveFocus) byId("tab-" + name).focus(); }',
    '  tabs.forEach(function(tab, index){ tab.addEventListener("click", function(){ selectTab(tab.id.slice(4), false); }); tab.addEventListener("keydown", function(event){ var next = null; if (event.key === "ArrowRight") next = (index + 1) % tabs.length; else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length; else if (event.key === "Home") next = 0; else if (event.key === "End") next = tabs.length - 1; if (next !== null) { event.preventDefault(); selectTab(tabs[next].id.slice(4), false); tabs[next].focus(); } }); });',
    '  function addToCart(id, qty){ cart += qty || 1; byId("cart-count").textContent = String(cart); byId("cart-button").setAttribute("aria-label", "购物袋，" + cart + " 件商品"); toast("已加入购物袋：" + (names[id] || "好物") + " · 共 " + cart + " 件"); }',
    '  document.querySelectorAll("[data-add-item]").forEach(function(button){ button.addEventListener("click", function(){ addToCart(button.getAttribute("data-add-item"), 1); }); });',
    '  document.querySelectorAll(".reorder-btn").forEach(function(button){ button.addEventListener("click", function(){ addToCart(button.getAttribute("data-reorder-item"), 1); }); });',
    '  byId("cart-button").addEventListener("click", function(){ selectTab("discover", true); toast("购物袋中有 " + cart + " 件商品，继续逛逛吧。"); });',
    '  byId("quick-discover").addEventListener("click", function(){ selectTab("discover", true); });',
    '  byId("quick-orders").addEventListener("click", function(){ selectTab("orders", true); });',
    '  byId("quick-profile").addEventListener("click", function(){ selectTab("profile", true); });',
    '  byId("home-all").addEventListener("click", function(){ selectTab("discover", true); });',
    '  byId("profile-orders").addEventListener("click", function(){ selectTab("orders", true); });',
    '  byId("profile-home").addEventListener("click", function(){ selectTab("home", true); });',
    '  byId("benefit-btn").addEventListener("click", function(){ var note = byId("benefit-note"); var open = note.hidden; note.hidden = !open; this.setAttribute("aria-expanded", open ? "true" : "false"); this.textContent = open ? "收起本周权益" : "查看本周权益"; });',
    '  var filterButtons = Array.prototype.slice.call(document.querySelectorAll(".filter-chip"));',
    '  var cards = Array.prototype.slice.call(document.querySelectorAll(".discovery-card"));',
    '  function applyFilter(category){ filterButtons.forEach(function(button){ button.setAttribute("aria-pressed", button.getAttribute("data-filter") === category ? "true" : "false"); }); var visible = 0; cards.forEach(function(card){ var show = category === "all" || card.getAttribute("data-category") === category; card.hidden = !show; if (show) visible += 1; }); byId("discover-count").textContent = "显示 " + visible + " 款好味"; }',
    '  filterButtons.forEach(function(button){ button.addEventListener("click", function(){ applyFilter(button.getAttribute("data-filter")); }); });',
    '})();',
  ].join('\n')
}

/* ------------------------------------------------------------ list detail */

const LIST_DETAIL_ITEMS = [
  {
    id: 'light-corner', title: '让窗边拥有一束柔光', category: 'space', categoryLabel: '空间', reading: '3 分钟阅读', icon: SPARK_SVG,
    summary: '三层纱帘与一盏纸灯，把午后留住。',
    paragraphs: ['先别急着换掉整间屋子。把纱帘挂低一点，让光先落在桌面，再慢慢漫向墙面，空间的层次就出来了。', '一盏暖色纸灯放在侧后方，比顶灯更能留下安静的阴影。试着在傍晚只开这一盏灯，你会发现房间变得柔软。'],
    takeaway: '试着把主灯调暗 30%，用一盏侧灯替代，让光有方向也有呼吸。',
  },
  {
    id: 'reading-chair', title: '一把愿意久坐的椅子', category: 'space', categoryLabel: '空间', reading: '4 分钟阅读', icon: HOME_SVG,
    summary: '看靠背、坐深与扶手，找到身体放松的角度。',
    paragraphs: ['舒服的椅子不一定贵，但一定合身。坐下时双脚能自然落地，靠背托住腰而不是只顶着肩，才是愿意久坐的开始。', '扶手的高度最好能让手肘自然垂下。配上一块小靠垫，阅读半小时也不会觉得累。'],
    takeaway: '选购时至少坐满十分钟：先看腰，再看脚，最后才看颜色。',
  },
  {
    id: 'morning-cup', title: '晨间第一只杯子', category: 'object', categoryLabel: '器物', reading: '2 分钟阅读', icon: CUP_SVG,
    summary: '从杯沿厚度与握感开始，挑一只顺手的小杯。',
    paragraphs: ['杯子是每天都会碰触的器物，握感比图案更重要。把食指穿过杯柄、拇指搭住杯沿，能稳稳提起就是合适。', '杯沿薄一点，入口更轻；杯身有一点重量，握在手里反而安心。先挑一只你愿意天天用的颜色。'],
    takeaway: '亲手拿起来试一下：顺手，比“看起来好看”更值得。',
  },
  {
    id: 'linen-cloth', title: '亚麻的呼吸感', category: 'material', categoryLabel: '材质', reading: '3 分钟阅读', icon: BOOK_SVG,
    summary: '褶皱不是瑕疵，是纤维与光线在对话。',
    paragraphs: ['亚麻的纹理并不平整，却会随着光线变化呈现不同的明暗。那些看似随意的褶皱，正是它最自然的表情。', '把亚麻布铺在木桌或藤编上，与光滑的陶瓷搭配，会让日常的早餐角落多一点松弛。'],
    takeaway: '不要熨得太平整，留一点自然的褶皱，让材质自己说话。',
  },
  {
    id: 'wood-grain', title: '木纹里的时间', category: 'material', categoryLabel: '材质', reading: '4 分钟阅读', icon: RECEIPT_SVG,
    summary: '不必追逐完美对称，天然纹理更有温度。',
    paragraphs: ['每一块木头的年轮都记录了它生长的方向。与其寻找毫无瑕疵的纹理，不如选一块让你愿意反复触摸的。', '浅色木适合安静的小空间，深色木则能压住视觉重心。和金属或玻璃器皿并置时，注意让木色成为空间的停顿。'],
    takeaway: '接受天然的木结与色差，它们让物件有了自己的故事。',
  },
  {
    id: 'carafe', title: '桌上的透明风景', category: 'object', categoryLabel: '器物', reading: '2 分钟阅读', icon: CUP_TAKEAWAY_SVG,
    summary: '一只耐热玻璃壶，让果水与花茶都更通透。',
    paragraphs: ['透明玻璃的好处，是能看见水果在水中慢慢舒展开。把柠檬片和薄荷放在阳光下，连等待都变得好看。', '选择壶口宽一些的款式，便于放入大块冰块和果片，清洗也更轻松。'],
    takeaway: '今天就把常喝的水换成一只透明玻璃壶，给桌面加一点光。',
  },
]

function listDetailMarkup(platformId, bundle) {
  const meta = PLATFORM_META[platformId]
  const cards = LIST_DETAIL_ITEMS.map((item) => `<article class="list-card" data-id="${item.id}" data-category="${item.category}">
          <button type="button" class="list-main" data-open="${item.id}" aria-label="打开灵感：${item.title}">
            <span class="list-thumb" aria-hidden="true">${item.icon}</span>
            <span class="list-copy">
              <span class="row between"><span class="tag-pill">${item.categoryLabel}</span><span class="caption">${item.reading}</span></span>
              <strong>${item.title}</strong>
              <span class="caption">${item.summary}</span>
            </span>
          </button>
          <button type="button" class="iconbtn bookmark-btn" data-bookmark="${item.id}" aria-pressed="false" aria-label="收藏：${item.title}">${HEART_SVG}</button>
        </article>`).join('\n        ')
  return `
<div class="app" data-platform="${platformId}">
  <header class="topbar">
    <button id="detail-back" type="button" class="iconbtn is-ghost" aria-label="返回灵感列表" tabindex="-1">${CHEVRON_LEFT_SVG}</button>
    <p id="detail-topbar-title" class="topbar-title">灵感收藏</p>
    ${themeToggleMarkup()}
  </header>
  <main class="app-scroll" id="list-scroller">
    <section id="list-view" class="screen stack-lg" aria-labelledby="inspiration-heading">
      <div class="hero">
        <p class="eyebrow">灵感收藏 · ${meta.label} · ${meta.name}</p>
        <h1 id="inspiration-heading">本周灵感</h1>
        <p class="lead">为日常收集一点值得停留的细节。</p>
      </div>
      <div class="search-box" role="search">
        ${SEARCH_SVG}
        <input id="inspiration-search" type="search" placeholder="搜索标题或关键词" aria-label="搜索灵感" autocomplete="off" spellcheck="false">
      </div>
      <div class="chip-row" role="group" aria-label="按主题筛选">
        <button type="button" class="filter-chip chip" data-list-filter="all" aria-pressed="true">全部</button>
        <button type="button" class="filter-chip chip" data-list-filter="space" aria-pressed="false">空间</button>
        <button type="button" class="filter-chip chip" data-list-filter="object" aria-pressed="false">器物</button>
        <button type="button" class="filter-chip chip" data-list-filter="material" aria-pressed="false">材质</button>
      </div>
      <div class="result-row">
        <p id="list-count" class="caption" role="status" aria-live="polite">共 6 条灵感</p>
        <p id="favorite-count" class="caption" role="status" aria-live="polite">已收藏 0 条</p>
      </div>
      <div id="list-results" class="list-stack">
        ${cards}
      </div>
      <div id="list-empty" class="empty-state card" hidden>
        <div class="state-illus is-neutral" aria-hidden="true">${SEARCH_SVG}</div>
        <h3>没有找到匹配的灵感</h3>
        <p class="caption">换个关键词，或清除筛选再看看。</p>
        <button type="button" id="clear-filters" class="btn btn-secondary">清除筛选</button>
      </div>
    </section>
    <section id="detail-view" class="screen" aria-labelledby="detail-title" hidden>
      <article class="stack-lg">
        <div class="detail-head">
          <div class="row"><span class="tag-pill" id="detail-category"></span><span class="caption" id="detail-reading"></span></div>
          <h1 id="detail-title" class="detail-title" tabindex="-1"></h1>
          <p id="detail-summary" class="lead"></p>
        </div>
        <div class="detail-cover" id="detail-cover" aria-hidden="true"></div>
        <div class="article-body" id="detail-body"></div>
        <p class="takeaway" id="detail-takeaway"></p>
        <div class="row between">
          <button type="button" id="detail-favorite" class="btn btn-secondary" aria-pressed="false" aria-label="收藏当前灵感"><span id="detail-favorite-label">收藏这条灵感</span></button>
          <button type="button" id="detail-back-bottom" class="btn-link">返回列表</button>
        </div>
        <p class="caption">原创内容样板 · 令牌包 ${bundle.packVersion} · 全部为本地演示数据。</p>
      </article>
    </section>
  </main>
</div>`
}

function listDetailScript() {
  const details = Object.fromEntries(LIST_DETAIL_ITEMS.map((item) => [item.id, {
    title: item.title, categoryLabel: item.categoryLabel, reading: item.reading, summary: item.summary, paragraphs: item.paragraphs, takeaway: item.takeaway, icon: item.icon,
  }]))
  return [
    '(function(){',
    '  function byId(id){ return document.getElementById(id); }',
    '  var entries = ' + JSON.stringify(details) + ';',
    '  var favorites = {};',
    '  var filter = { category: "all" };',
    '  var lastOpener = null;',
    '  var listView = byId("list-view");',
    '  var detailView = byId("detail-view");',
    '  var scroller = byId("list-scroller");',
    '  var backBtn = byId("detail-back");',
    '  function applyFilters(){ var query = byId("inspiration-search").value.trim().toLowerCase(); var visible = 0; document.querySelectorAll(".list-card").forEach(function(card){ var id = card.getAttribute("data-id"); var item = entries[id]; var haystack = (item.title + " " + item.summary + " " + item.categoryLabel).toLowerCase(); var show = (filter.category === "all" || card.getAttribute("data-category") === filter.category) && (query === "" || haystack.indexOf(query) !== -1); card.hidden = !show; if (show) visible += 1; }); byId("list-count").textContent = "共 " + visible + " 条灵感"; byId("list-results").hidden = visible === 0; byId("list-empty").hidden = visible > 0; }',
    '  function updateFavorites(){ var count = 0; Object.keys(favorites).forEach(function(key){ if (favorites[key]) count += 1; }); byId("favorite-count").textContent = "已收藏 " + count + " 条"; document.querySelectorAll("[data-bookmark]").forEach(function(button){ button.setAttribute("aria-pressed", favorites[button.getAttribute("data-bookmark")] ? "true" : "false"); }); var current = detailView.getAttribute("data-id"); var on = !!favorites[current]; byId("detail-favorite").setAttribute("aria-pressed", on ? "true" : "false"); byId("detail-favorite-label").textContent = on ? "已收藏这条灵感" : "收藏这条灵感"; }',
    '  function openDetail(id, opener){ lastOpener = opener; var item = entries[id]; detailView.setAttribute("data-id", id); byId("detail-title").textContent = item.title; byId("detail-summary").textContent = item.summary; byId("detail-category").textContent = item.categoryLabel; byId("detail-reading").textContent = item.reading; byId("detail-cover").innerHTML = item.icon; var body = byId("detail-body"); body.innerHTML = ""; item.paragraphs.forEach(function(text){ var p = document.createElement("p"); p.textContent = text; body.appendChild(p); }); byId("detail-takeaway").textContent = item.takeaway; listView.hidden = true; detailView.hidden = false; backBtn.classList.remove("is-ghost"); backBtn.tabIndex = 0; byId("detail-topbar-title").textContent = "灵感详情"; scroller.scrollTop = 0; updateFavorites(); byId("detail-title").focus(); }',
    '  function showList(){ detailView.hidden = true; listView.hidden = false; backBtn.classList.add("is-ghost"); backBtn.tabIndex = -1; byId("detail-topbar-title").textContent = "灵感收藏"; scroller.scrollTop = 0; if (lastOpener && document.body.contains(lastOpener)) lastOpener.focus(); }',
    '  document.querySelectorAll("[data-open]").forEach(function(button){ button.addEventListener("click", function(){ openDetail(button.getAttribute("data-open"), button); }); });',
    '  document.querySelectorAll("[data-bookmark]").forEach(function(button){ button.addEventListener("click", function(){ var id = button.getAttribute("data-bookmark"); favorites[id] = !favorites[id]; updateFavorites(); }); });',
    '  byId("detail-favorite").addEventListener("click", function(){ var id = detailView.getAttribute("data-id"); favorites[id] = !favorites[id]; updateFavorites(); });',
    '  byId("detail-back").addEventListener("click", showList);',
    '  byId("detail-back-bottom").addEventListener("click", showList);',
    '  byId("inspiration-search").addEventListener("input", applyFilters);',
    '  var filterButtons = Array.prototype.slice.call(document.querySelectorAll("[data-list-filter]"));',
    '  filterButtons.forEach(function(button){ button.addEventListener("click", function(){ filter.category = button.getAttribute("data-list-filter"); filterButtons.forEach(function(entry){ entry.setAttribute("aria-pressed", entry === button ? "true" : "false"); }); applyFilters(); }); });',
    '  byId("clear-filters").addEventListener("click", function(){ filter.category = "all"; filterButtons.forEach(function(entry){ entry.setAttribute("aria-pressed", entry.getAttribute("data-list-filter") === "all" ? "true" : "false"); }); byId("inspiration-search").value = ""; applyFilters(); byId("inspiration-search").focus(); });',
    '  updateFavorites();',
    '})();',
  ].join('\n')
}

/* ---------------------------------------------------------------- settings */

function settingsMarkup(platformId, bundle) {
  const meta = PLATFORM_META[platformId]
  return `
<div class="app" data-platform="${platformId}">
  <header class="topbar">
    <div class="brandmark"><span class="mark" aria-hidden="true">D</span><span>设置</span></div>
    ${themeToggleMarkup()}
  </header>
  <main class="app-scroll screen">
    <div class="hero">
      <p class="eyebrow">偏好设置 · ${meta.label} · ${meta.name}</p>
      <h1>让应用更合你的节奏</h1>
      <p class="lead">外观、通知与演示数据都由你掌控。</p>
    </div>
    <section class="card profile-card" aria-label="演示账号">
      <span class="avatar" aria-hidden="true">LX</span>
      <div class="grow"><h2>林晓</h2><p class="caption">demo@designhub.app · 每周灵感会员 Lv.2</p></div>
      <span class="tag-pill">演示账号</span>
    </section>
    <section class="card" aria-labelledby="appearance-heading">
      <h2 id="appearance-heading">外观</h2>
      <div class="setting-row" style="border-bottom:0">
        <div class="setting-copy"><strong id="dark-label">深色外观</strong><span class="caption" id="dark-desc">跟随系统，也可手动切换；与右上角按钮同步。</span></div>
        <button type="button" id="dark-switch" class="switch" role="switch" aria-checked="false" aria-labelledby="dark-label" aria-describedby="dark-desc"></button>
      </div>
    </section>
    <section class="card" aria-labelledby="notify-heading">
      <h2 id="notify-heading">通知</h2>
      <div class="setting-row">
        <div class="setting-copy"><strong id="order-notify-label">订单状态</strong><span class="caption" id="order-notify-desc">制作完成、待取餐与配送进度</span></div>
        <button type="button" id="notify-order" class="switch" role="switch" aria-checked="true" aria-labelledby="order-notify-label" aria-describedby="order-notify-desc"></button>
      </div>
      <div class="setting-row">
        <div class="setting-copy"><strong id="promo-notify-label">新品与优惠</strong><span class="caption" id="promo-notify-desc">每周精选与会员专属活动</span></div>
        <button type="button" id="notify-promo" class="switch" role="switch" aria-checked="false" aria-labelledby="promo-notify-label" aria-describedby="promo-notify-desc"></button>
      </div>
      <p id="notify-summary" class="caption" aria-live="polite">已开启 1 / 2 项通知</p>
    </section>
    <section class="card" aria-labelledby="privacy-heading">
      <h2 id="privacy-heading">隐私与演示数据</h2>
      <p class="caption">所有资料仅保存在当前页面内存中，刷新即清空。本样板不会请求真实通知权限。</p>
      <button type="button" id="reset-settings" class="btn btn-secondary btn-block">恢复默认设置</button>
      <p id="settings-status" class="notice" role="status" aria-live="polite" hidden></p>
    </section>
    <p class="caption">原创建模样板 · 令牌包 ${bundle.packVersion} · 设置仅影响当前页面。</p>
  </main>
</div>`
}

function settingsScript() {
  return [
    '(function(){',
    '  function byId(id){ return document.getElementById(id); }',
    '  var themeToggle = byId("theme-toggle");',
    '  var darkSwitch = byId("dark-switch");',
    '  var order = byId("notify-order");',
    '  var promo = byId("notify-promo");',
    '  function isDark(){ var attr = document.documentElement.getAttribute("data-theme"); return attr ? attr === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches; }',
    '  function syncTheme(){ var dark = isDark(); darkSwitch.setAttribute("aria-checked", dark ? "true" : "false"); themeToggle.setAttribute("aria-label", dark ? "切换到浅色外观" : "切换到深色外观"); themeToggle.setAttribute("aria-pressed", dark ? "true" : "false"); }',
    '  function updateNotify(){ var count = (order.getAttribute("aria-checked") === "true" ? 1 : 0) + (promo.getAttribute("aria-checked") === "true" ? 1 : 0); byId("notify-summary").textContent = "已开启 " + count + " / 2 项通知"; }',
    '  function announce(text){ var el = byId("settings-status"); el.textContent = text; el.hidden = false; }',
    '  darkSwitch.addEventListener("click", function(){ themeToggle.click(); syncTheme(); });',
    '  themeToggle.addEventListener("click", function(){ syncTheme(); });',
    '  order.addEventListener("click", function(){ var on = order.getAttribute("aria-checked") !== "true"; order.setAttribute("aria-checked", on ? "true" : "false"); updateNotify(); });',
    '  promo.addEventListener("click", function(){ var on = promo.getAttribute("aria-checked") !== "true"; promo.setAttribute("aria-checked", on ? "true" : "false"); updateNotify(); });',
    '  byId("reset-settings").addEventListener("click", function(){ order.setAttribute("aria-checked", "true"); promo.setAttribute("aria-checked", "false"); updateNotify(); document.documentElement.removeAttribute("data-theme"); syncTheme(); announce("已恢复默认设置：通知仅保留订单状态，外观跟随系统。"); });',
    '  if (window.matchMedia) { var media = window.matchMedia("(prefers-color-scheme: dark)"); if (media.addEventListener) media.addEventListener("change", function(){ if (!document.documentElement.getAttribute("data-theme")) syncTheme(); }); }',
    '  syncTheme(); updateNotify();',
    '})();',
  ].join('\n')
}

/* ------------------------------------------------------------- bottom sheet */

function bottomSheetMarkup(platformId, bundle) {
  const meta = PLATFORM_META[platformId]
  return `
<div class="app" data-platform="${platformId}">
  <div id="page-content" class="app-page">
    <header class="topbar">
      <div class="brandmark"><span class="mark" aria-hidden="true">D</span><span>初蘅咖啡</span></div>
      ${themeToggleMarkup()}
    </header>
    <main class="app-scroll screen" id="product-main">
      <div class="product-hero">
        <p class="eyebrow">招牌推荐 · ${meta.label} · ${meta.name}</p>
        <div class="product-visual" aria-hidden="true">${CUP_SVG}</div>
        <div class="row"><span class="tag-pill">招牌</span><span class="tag-pill">燕麦奶</span><span class="tag-pill">少糖</span></div>
        <h1 class="product-title">桂花拿铁</h1>
        <div class="rating-row"><strong class="price">¥28.00</strong><span class="caption">基础价 · 大杯 +¥3.00</span></div>
        <p class="lead">桂花香气与燕麦奶的温柔平衡，入口细腻，尾韵带一点花香。</p>
      </div>
      <section class="card stack" aria-labelledby="selection-heading">
        <h2 id="selection-heading">你的选择</h2>
        <p id="selection-summary" class="lead" aria-live="polite">中杯 · 热 · 少糖</p>
        <p id="selection-price" class="price">¥28.00</p>
        <button type="button" id="open-sheet" class="btn btn-primary btn-block" aria-haspopup="dialog" aria-expanded="false" aria-controls="spec-sheet">选择规格</button>
      </section>
      <p id="page-status" class="notice" role="status" aria-live="polite" hidden></p>
      <section class="card stack" aria-labelledby="flavor-heading">
        <h2 id="flavor-heading">风味笔记</h2>
        <p class="caption">前调是轻桂花香，中段是烤坚果与燕麦奶，尾调带一点焦糖甜感。建议趁热饮用，让花香慢慢散开。</p>
        <div class="row"><span class="tag-pill">推荐搭配</span><span class="tag-pill">海盐可颂</span></div>
      </section>
      <p class="caption">原创建模样板 · 令牌包 ${bundle.packVersion} · 本页面不会创建真实订单或扣款。</p>
    </main>
  </div>
  <div id="sheet-backdrop" class="sheet-backdrop" hidden>
    <section id="spec-sheet" class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" aria-describedby="sheet-desc">
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="sheet-head">
        <div>
          <h2 id="sheet-title">选择规格</h2>
          <p id="sheet-desc" class="caption">选择杯型、温度与甜度，价格会实时更新。</p>
        </div>
        <button type="button" id="sheet-close" class="iconbtn" aria-label="关闭规格选择"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg></button>
      </div>
      <fieldset class="sheet-group">
        <legend>杯型</legend>
        <div class="choice-row">
          <label class="choice"><input type="radio" name="cup" value="中杯" data-price="0" checked><span>中杯</span></label>
          <label class="choice"><input type="radio" name="cup" value="大杯" data-price="300"><span>大杯 +¥3</span></label>
        </div>
      </fieldset>
      <fieldset class="sheet-group">
        <legend>温度</legend>
        <div class="choice-row">
          <label class="choice"><input type="radio" name="temp" value="热" checked><span>热</span></label>
          <label class="choice"><input type="radio" name="temp" value="冰"><span>冰</span></label>
        </div>
      </fieldset>
      <fieldset class="sheet-group">
        <legend>甜度</legend>
        <div class="choice-row">
          <label class="choice"><input type="radio" name="sweet" value="少糖" checked><span>少糖</span></label>
          <label class="choice"><input type="radio" name="sweet" value="标准糖"><span>标准糖</span></label>
          <label class="choice"><input type="radio" name="sweet" value="无糖"><span>无糖</span></label>
        </div>
      </fieldset>
      <div class="sheet-summary"><span>当前选择</span><strong id="sheet-price" aria-live="polite">¥28.00</strong></div>
      <p id="sheet-choice" class="caption">中杯 · 热 · 少糖</p>
      <div class="sheet-actions">
        <button type="button" id="sheet-cancel" class="btn btn-secondary">取消</button>
        <button type="button" id="sheet-confirm" class="btn btn-primary">确认选择</button>
      </div>
    </section>
  </div>
</div>`
}

function bottomSheetScript() {
  return [
    '(function(){',
    '  function byId(id){ return document.getElementById(id); }',
    '  var backdrop = byId("sheet-backdrop");',
    '  var sheet = byId("spec-sheet");',
    '  var page = byId("page-content");',
    '  var trigger = byId("open-sheet");',
    '  var lastFocused = null;',
    '  var basePrice = 2800;',
    '  var focusable = "button:not([disabled]), input:not([disabled]), [href], select, textarea, [tabindex]:not([tabindex=\\"-1\\"])";',
    '  function money(cents){ return "¥" + (cents / 100).toFixed(2); }',
    '  function selected(name){ var input = sheet.querySelector(\'input[name="\' + name + \'"]:checked\'); return input ? input.value : ""; }',
    '  function cupExtra(){ var input = sheet.querySelector(\'input[name="cup"]:checked\'); return input ? Number(input.getAttribute("data-price")) : 0; }',
    '  function choiceText(){ return selected("cup") + " · " + selected("temp") + " · " + selected("sweet"); }',
    '  function updateSheet(){ byId("sheet-choice").textContent = choiceText(); byId("sheet-price").textContent = money(basePrice + cupExtra()); }',
    '  function onKeydown(event){ if (event.key === "Escape") { event.preventDefault(); closeSheet(); return; } if (event.key !== "Tab") return; var items = Array.prototype.slice.call(sheet.querySelectorAll(focusable)).filter(function(el){ var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }); if (items.length === 0) return; var first = items[0]; var last = items[items.length - 1]; var active = document.activeElement; if (event.shiftKey) { if (active === first || !sheet.contains(active)) { event.preventDefault(); last.focus(); } } else if (active === last || !sheet.contains(active)) { event.preventDefault(); first.focus(); } }',
    '  function openSheet(){ lastFocused = document.activeElement; backdrop.hidden = false; page.setAttribute("inert", ""); trigger.setAttribute("aria-expanded", "true"); document.addEventListener("keydown", onKeydown); byId("sheet-close").focus(); }',
    '  function closeSheet(){ if (backdrop.hidden) return; backdrop.hidden = true; page.removeAttribute("inert"); trigger.setAttribute("aria-expanded", "false"); document.removeEventListener("keydown", onKeydown); var target = lastFocused && lastFocused !== document.body && document.contains(lastFocused) ? lastFocused : trigger; if (target && target.focus) target.focus(); }',
    '  sheet.querySelectorAll(\'input[type="radio"]\').forEach(function(input){ input.addEventListener("change", updateSheet); });',
    '  trigger.addEventListener("click", openSheet);',
    '  byId("sheet-close").addEventListener("click", closeSheet);',
    '  byId("sheet-cancel").addEventListener("click", closeSheet);',
    '  backdrop.addEventListener("click", function(event){ if (event.target === backdrop) closeSheet(); });',
    '  byId("sheet-confirm").addEventListener("click", function(){ var text = choiceText(); var price = money(basePrice + cupExtra()); byId("selection-summary").textContent = text; byId("selection-summary").setAttribute("data-choice", text); byId("selection-price").textContent = price; closeSheet(); var status = byId("page-status"); status.textContent = "已加入购物袋：" + text + " · " + price; status.hidden = false; trigger.textContent = "修改规格"; });',
    '  updateSheet();',
    '})();',
  ].join('\n')
}

/* ---------------------------------------------------------- feedback states */

function feedbackStatesMarkup(platformId, bundle) {
  const meta = PLATFORM_META[platformId]
  return `
<div class="app" data-platform="${platformId}">
  <header class="topbar">
    <div class="brandmark"><span class="mark" aria-hidden="true">D</span><span>反馈状态</span></div>
    ${themeToggleMarkup()}
  </header>
  <main class="app-scroll screen">
    <div class="hero">
      <p class="eyebrow">反馈状态 · ${meta.label} · ${meta.name}</p>
      <h1>每个结果，都有清晰回应。</h1>
      <p class="lead">点选状态查看布局；出错后可重试，观察完整的恢复流程。</p>
    </div>
    <section class="stack" aria-labelledby="state-switch-heading">
      <h2 id="state-switch-heading">切换演示状态</h2>
      <div class="state-grid" role="group" aria-labelledby="state-switch-heading">
        <button type="button" class="state-btn" data-state="loading" aria-pressed="false">加载中</button>
        <button type="button" class="state-btn" data-state="empty" aria-pressed="false">空状态</button>
        <button type="button" class="state-btn" data-state="error" aria-pressed="false">出错</button>
        <button type="button" class="state-btn" data-state="success" aria-pressed="true">成功</button>
        <button type="button" class="state-btn" data-state="offline" aria-pressed="false">离线</button>
      </div>
    </section>
    <section id="feedback-card" class="card feedback-card" aria-label="反馈状态预览" aria-busy="false">
      <div id="state-loading" class="feedback-state" hidden>
        <div class="state-illus is-neutral" aria-hidden="true"><span class="spinner"></span></div>
        <div><h2 id="feedback-loading-title" tabindex="-1">正在同步订单…</h2><p class="caption">马上就好，请稍候。</p></div>
        <div class="skeleton-stack" aria-hidden="true"><div class="skeleton w-60"></div><div class="skeleton w-100 is-tall"></div><div class="skeleton w-80"></div><div class="skeleton w-60"></div></div>
      </div>
      <div id="state-empty" class="feedback-state" hidden>
        <div class="state-illus is-neutral" aria-hidden="true">${BAG_SVG}</div>
        <div><h2 id="feedback-empty-title" tabindex="-1">还没有订单</h2><p class="lead">下单后，订单和进度会出现在这里。</p></div>
        <div class="feedback-actions"><button type="button" id="empty-shop" class="btn btn-primary btn-block">去选购</button></div>
      </div>
      <div id="state-error" class="feedback-state" hidden>
        <div class="state-illus is-danger" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v6M12 17h.01"></path></svg></div>
        <div><h2 id="feedback-error-title" tabindex="-1">加载失败</h2><p class="lead">网络似乎开了小差，请检查连接后重试。</p></div>
        <div class="feedback-actions"><button type="button" id="retry-btn" class="btn btn-primary btn-block">重试</button></div>
      </div>
      <div id="state-success" class="feedback-state">
        <div class="state-illus is-success" aria-hidden="true">${CHECK_SVG}</div>
        <div><h2 id="feedback-success-title" tabindex="-1">订单已送达</h2><p class="lead">桂花拿铁 × 1 已于 18:42 送达，希望合你的口味。</p></div>
        <div class="summary-line"><span class="muted">订单号</span><strong>#DH-1042</strong></div>
        <div class="summary-line"><span class="muted">实付金额</span><strong>¥28.00</strong></div>
        <div class="feedback-actions"><button type="button" id="reorder-btn" class="btn btn-primary btn-block">再来一单</button></div>
      </div>
      <div id="state-offline" class="feedback-state" hidden>
        <div class="state-illus is-neutral" aria-hidden="true">${CLOUD_OFF_SVG}</div>
        <div><h2 id="feedback-offline-title" tabindex="-1">当前离线</h2><p class="lead">已保存你的草稿，恢复网络后会自动重试。</p></div>
        <div class="feedback-actions"><button type="button" id="reconnect-btn" class="btn btn-primary btn-block">重新连接</button></div>
      </div>
    </section>
    <p id="state-status" class="sr-only" role="status" aria-live="polite">当前状态：成功</p>
    <p id="feedback-toast" class="notice" role="status" aria-live="polite" hidden></p>
    <p class="caption">原创建模样板 · 令牌包 ${bundle.packVersion} · 状态切换与重试均为本地演示，不会访问网络或提交订单。</p>
  </main>
</div>`
}

function feedbackStatesScript() {
  return [
    '(function(){',
    '  function byId(id){ return document.getElementById(id); }',
    '  var stateNames = ["loading", "empty", "error", "success", "offline"];',
    '  var stateLabels = { loading: "加载中", empty: "空状态", error: "出错", success: "成功", offline: "离线" };',
    '  var buttons = Array.prototype.slice.call(document.querySelectorAll(".state-btn"));',
    '  var flowToken = 0;',
    '  var cart = 0;',
    '  var toastTimer = null;',
    '  function toast(text){ var el = byId("feedback-toast"); el.textContent = text; el.hidden = false; if (toastTimer) window.clearTimeout(toastTimer); toastTimer = window.setTimeout(function(){ el.hidden = true; }, 2800); }',
    '  function setState(name, options){ flowToken += 1; stateNames.forEach(function(key){ byId("state-" + key).hidden = key !== name; }); buttons.forEach(function(button){ button.setAttribute("aria-pressed", button.getAttribute("data-state") === name ? "true" : "false"); }); byId("feedback-card").setAttribute("aria-busy", name === "loading" ? "true" : "false"); byId("state-status").textContent = "当前状态：" + stateLabels[name]; if (options && options.focusHeading) { var heading = byId("feedback-" + name + "-title"); if (heading) heading.focus(); } }',
    '  function runRetry(){ setState("loading"); var ticket = flowToken; window.setTimeout(function(){ if (ticket !== flowToken) return; setState("success", { focusHeading: true }); toast("同步完成，已为你显示示例订单。"); }, 900); }',
    '  buttons.forEach(function(button){ button.addEventListener("click", function(){ byId("feedback-toast").hidden = true; setState(button.getAttribute("data-state")); }); });',
    '  byId("retry-btn").addEventListener("click", runRetry);',
    '  byId("reconnect-btn").addEventListener("click", runRetry);',
    '  byId("empty-shop").addEventListener("click", function(){ toast("演示提示：真实应用会打开点单页，本样板不离开当前页。"); });',
    '  byId("reorder-btn").addEventListener("click", function(){ cart += 1; toast("已把桂花拿铁加入购物袋 · 共 " + cart + " 件"); });',
    '  setState("success");',
    '})();',
  ].join('\n')
}

/* ------------------------------------------------------------ onboarding */

const ART_WELCOME = '<svg viewBox="0 0 160 160" fill="none" aria-hidden="true"><rect x="28" y="30" width="104" height="100" rx="20" fill="color-mix(in srgb, var(--color-brand) 24%, var(--color-surface))"></rect><rect x="45" y="48" width="70" height="64" rx="12" fill="var(--color-bg)" stroke="currentColor" stroke-width="2.2"></rect><circle cx="65" cy="72" r="8" fill="var(--color-brand)"></circle><path d="M52 100c12-16 24-22 35-6 8-9 17-11 25-5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"></path><path d="m124 24 3 8 8 3-8 3-3 8-3-8-8-3 8-3 3-8Z" fill="var(--color-brand)"></path><circle cx="26" cy="112" r="6" fill="var(--color-fg)"></circle></svg>'
const ART_RHYTHM = '<svg viewBox="0 0 160 160" fill="none" aria-hidden="true"><circle cx="80" cy="80" r="50" fill="color-mix(in srgb, var(--color-brand) 24%, var(--color-surface))"></circle><circle cx="80" cy="80" r="34" stroke="currentColor" stroke-width="2.2"></circle><path d="m98 62-12 24-24 12 12-24 24-12Z" fill="var(--color-fg)" stroke="currentColor" stroke-width="2" stroke-linejoin="round"></path><circle cx="80" cy="80" r="4" fill="var(--color-bg)"></circle><path d="M126 34v12M120 40h12M30 112v12M24 118h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path></svg>'
const ART_BELL = '<svg viewBox="0 0 160 160" fill="none" aria-hidden="true"><circle cx="80" cy="82" r="48" fill="color-mix(in srgb, var(--color-brand) 24%, var(--color-surface))"></circle><path d="M102 96c0-22-9-38-22-38S58 74 58 96c0 8-6 12-6 12h56s-6-4-6-12Z" fill="var(--color-bg)" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"></path><path d="M73 114a8 8 0 0 0 14 0" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"></path><path d="m80 34 3 8 8 3-8 3-3 8-3-8-8-3 8-3 3-8Z" fill="var(--color-brand)"></path><path d="M122 68c4 4 5 8 5 12M33 92c0-5 2-9 5-12" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path></svg>'

function onboardingMarkup(platformId, bundle) {
  const meta = PLATFORM_META[platformId]
  return `
<div class="app" data-platform="${platformId}">
  <header class="topbar">
    <div class="brandmark"><span class="mark" aria-hidden="true">D</span><span>初蘅 · 引导</span></div>
    ${themeToggleMarkup()}
  </header>
  <main class="app-scroll">
    <section id="onboarding-view" class="onboarding" aria-label="首次启动引导">
      <div class="progress">
        <div class="progress-meta"><span class="eyebrow">首次启动</span><span class="caption" id="progress-text">第 1 / 3 步</span></div>
        <div class="progress-track" id="progress-track" role="progressbar" aria-label="引导进度" aria-valuemin="1" aria-valuemax="3" aria-valuenow="1"><div class="progress-fill" id="progress-fill"></div></div>
      </div>
      <section id="step-1" class="step-panel" aria-labelledby="step-1-title">
        <div class="onboarding-art">${ART_WELCOME}</div>
        <p class="eyebrow">欢迎来到初蘅 · ${meta.label}</p>
        <h1 id="step-1-title" class="step-heading" tabindex="-1">把日常，过成值得收藏的灵感。</h1>
        <p class="lead">每周精选城市里的小店、器物与慢时光，把喜欢的节奏装进口袋。</p>
        <div class="onboarding-actions">
          <button type="button" id="onboarding-next" class="btn btn-primary btn-block">开始探索</button>
          <button type="button" id="onboarding-skip" class="btn-link">跳过引导</button>
        </div>
      </section>
      <section id="step-2" class="step-panel" aria-labelledby="step-2-title" hidden>
        <div class="onboarding-art">${ART_RHYTHM}</div>
        <p class="eyebrow">简单三步</p>
        <h1 id="step-2-title" class="step-heading" tabindex="-1">三步，找到你的专属节奏。</h1>
        <div class="benefit-list">
          <div class="benefit-item"><span class="benefit-num" aria-hidden="true">1</span><div class="benefit-copy"><strong>选一个喜欢的栏目</strong><span class="caption">咖啡、烘焙、器物，只订阅真正想看的。</span></div></div>
          <div class="benefit-item"><span class="benefit-num" aria-hidden="true">2</span><div class="benefit-copy"><strong>收藏打动你的瞬间</strong><span class="caption">喜欢的灵感会留在你的专属收藏夹。</span></div></div>
          <div class="benefit-item"><span class="benefit-num" aria-hidden="true">3</span><div class="benefit-copy"><strong>按自己的节奏发现</strong><span class="caption">每天五分钟，也能遇见新的日常。</span></div></div>
        </div>
        <div class="onboarding-actions">
          <button type="button" id="step2-next" class="btn btn-primary btn-block">继续</button>
          <div class="link-row">
            <button type="button" id="step2-back" class="btn-link">上一步</button>
            <button type="button" id="step2-skip" class="btn-link">跳过引导</button>
          </div>
        </div>
      </section>
      <section id="step-3" class="step-panel" aria-labelledby="step-3-title" hidden>
        <div class="onboarding-art">${ART_BELL}</div>
        <p class="eyebrow">权限准备 · 可选</p>
        <h1 id="step-3-title" class="step-heading" tabindex="-1">开启提醒，不错过每周灵感上新。</h1>
        <p class="lead">只发送你主动订阅的栏目更新，可随时在设置里关闭。现在拒绝也不影响继续使用。</p>
        <div class="benefit-list">
          <div class="benefit-item"><span class="benefit-num" aria-hidden="true">✓</span><div class="benefit-copy"><strong>每周一次，不打扰</strong><span class="caption">只在每周精选更新时提醒。</span></div></div>
          <div class="benefit-item"><span class="benefit-num" aria-hidden="true">✓</span><div class="benefit-copy"><strong>由你掌控</strong><span class="caption">演示不会请求真实系统权限，正式接入时按平台规范按需请求。</span></div></div>
        </div>
        <div class="onboarding-actions">
          <button type="button" id="allow-notify" class="btn btn-primary btn-block">允许通知（演示）</button>
          <button type="button" id="decline-notify" class="btn btn-secondary btn-block">暂不开启</button>
          <div class="link-row"><button type="button" id="step3-back" class="btn-link">上一步</button></div>
        </div>
      </section>
    </section>
    <section id="onboarding-complete" class="onboarding" aria-labelledby="onboarding-complete-title" hidden>
      <div class="card success-panel">
        <div class="success-mark" aria-hidden="true">${CHECK_SVG}</div>
        <p class="eyebrow" id="complete-eyebrow">引导完成</p>
        <h1 id="onboarding-complete-title" class="step-heading" tabindex="-1">准备好了，林晓</h1>
        <p id="complete-copy" class="lead">提醒已开启（演示）。下次有新的城市灵感，我们会在这里告诉你。</p>
        <div class="summary-line"><span class="muted">灵感通知</span><strong id="complete-notice">未设置</strong></div>
        <div class="summary-line"><span class="muted">内容偏好</span><strong>每周精选</strong></div>
        <button type="button" id="reset-onboarding" class="btn btn-primary btn-block">重新体验引导</button>
      </div>
      <p class="caption">原创建模样板 · 令牌包 ${bundle.packVersion} · 不会请求真实系统通知权限。</p>
    </section>
  </main>
</div>`
}

function onboardingScript() {
  return [
    '(function(){',
    '  function byId(id){ return document.getElementById(id); }',
    '  var steps = [byId("step-1"), byId("step-2"), byId("step-3")];',
    '  var view = byId("onboarding-view");',
    '  var complete = byId("onboarding-complete");',
    '  function showStep(n){ view.hidden = false; complete.hidden = true; steps.forEach(function(panel, index){ panel.hidden = index !== n - 1; }); byId("progress-fill").style.width = n === 1 ? "33.333%" : n === 2 ? "66.666%" : "100%"; byId("progress-track").setAttribute("aria-valuenow", String(n)); byId("progress-text").textContent = "第 " + n + " / 3 步"; byId("step-" + n + "-title").focus(); }',
    '  function finish(choice){ view.hidden = true; complete.hidden = false; byId("complete-notice").textContent = choice === "allowed" ? "已开启（演示）" : choice === "declined" ? "暂不开启" : "未设置"; byId("complete-eyebrow").textContent = choice === "skipped" ? "已跳过引导" : "引导完成"; byId("onboarding-complete-title").textContent = choice === "skipped" ? "随时可以开始" : "准备好了，林晓"; byId("complete-copy").textContent = choice === "skipped" ? "随时可以在设置里重新查看这些内容，先按自己的节奏开始。" : choice === "declined" ? "你可以在设置里随时开启通知；现在先去看看本周精选。" : "提醒已开启（演示）。下次有新的城市灵感，我们会在这里告诉你。"; complete.setAttribute("data-choice", choice); byId("onboarding-complete-title").focus(); }',
    '  byId("onboarding-next").addEventListener("click", function(){ showStep(2); });',
    '  byId("onboarding-skip").addEventListener("click", function(){ finish("skipped"); });',
    '  byId("step2-next").addEventListener("click", function(){ showStep(3); });',
    '  byId("step2-back").addEventListener("click", function(){ showStep(1); });',
    '  byId("step2-skip").addEventListener("click", function(){ finish("skipped"); });',
    '  byId("step3-back").addEventListener("click", function(){ showStep(2); });',
    '  byId("allow-notify").addEventListener("click", function(){ finish("allowed"); });',
    '  byId("decline-notify").addEventListener("click", function(){ finish("declined"); });',
    '  byId("reset-onboarding").addEventListener("click", function(){ byId("complete-notice").textContent = "未设置"; showStep(1); });',
    '})();',
  ].join('\n')
}

const SCAFFOLD_BUILDERS = {
  onboarding: {
    title: '首次启动引导',
    markup: onboardingMarkup,
    script: onboardingScript,
    features: ['三步引导进度与上一步', '跳过引导与完成态', '通知权限准备说明（允许 / 暂不开启，不请求真实权限）', '步骤标题焦点管理与完整键盘操作', '深浅色外观切换与 reduced-motion'],
  },
  'sign-in': {
    title: '登录',
    markup: signInMarkup,
    script: signInScript,
    features: ['密码登录 / 验证码登录切换', '邮箱或手机号与密码 / 验证码校验', '密码显隐', '加载与成功状态', '深浅色外观切换与 reduced-motion', '键盘可操作、错误与字段关联、读屏状态播报'],
  },
  'home-tabs': {
    title: '首页导航',
    markup: homeTabsMarkup,
    script: homeTabsScript,
    features: ['首页 / 发现 / 订单 / 我的四个底部 Tab（含方向键 / Home / End）', '会员权益折叠展开', '发现分类筛选并实时播报数量', '加入购物袋角标与状态提示、快捷入口', '订单再来一单、个人中心快捷切换', '深浅色外观切换与 reduced-motion'],
  },
  'list-detail': {
    title: '列表与详情',
    markup: listDetailMarkup,
    script: listDetailScript,
    features: ['搜索关键词与主题筛选组合，结果数量播报', '无结果空状态与一键清除筛选', '收藏切换（列表 / 详情同步、aria-pressed、收藏计数）', '列表 → 详情 → 返回保留筛选条件与焦点', '原创详情排版与 token 着色封面', '深浅色外观切换与 reduced-motion'],
  },
  settings: {
    title: '设置',
    markup: settingsMarkup,
    script: settingsScript,
    features: ['深色开关与顶栏主题按钮双向同步', '订单状态与新品优惠通知开关、开启计数', '恢复默认设置（通知 + 跟随系统外观）', '语义 role=switch、aria-labelledby / aria-describedby', '状态消息 role=status 播报', '深浅色外观切换与 reduced-motion'],
  },
  'bottom-sheet': {
    title: '底部弹层',
    markup: bottomSheetMarkup,
    script: bottomSheetScript,
    features: ['杯型 / 温度 / 甜度三组真实单选，弹层内价格实时更新', 'role=dialog + aria-modal + inert 背景', '打开即聚焦、Tab / Shift+Tab 焦点陷阱、Esc / 遮罩 / 取消关闭并回焦', '确认后回填已选规格、价格与状态消息', '按钮 aria-haspopup / aria-expanded / aria-controls', '深浅色外观切换与 reduced-motion'],
  },
  checkout: {
    title: '结算',
    markup: checkoutMarkup,
    script: checkoutScript,
    features: ['配送到家 / 到店自取切换', '地址切换与自提门店', '商品数量增减、禁用态与焦点回退', '时间段与支付方式单选（含已约满禁用态）', '小计、配送费、满减与合计实时更新', '加载、成功、离线错误重试与深浅色切换'],
  },
  'feedback-states': {
    title: '反馈状态',
    markup: feedbackStatesMarkup,
    script: feedbackStatesScript,
    features: ['加载中 / 空状态 / 出错 / 成功 / 离线五种反馈切换', '错误或离线后重试：加载 → 成功，aria-busy 同步', '空状态「去选购」与成功态「再来一单」的本地反馈', '状态标题焦点管理、role=status 播报', '骨架屏、成功 / 错误 / 离线插画全部令牌着色', '深浅色外观切换与 reduced-motion'],
  },
}

/** Shared mobile document shell for companion kits (same tokens, fonts and a11y base as scaffolds). */
export function renderMobileShell({ platformId, bundle, title, templateId = 'mobile-kit', markup, script, extraCss = '' }) {
  return documentHtml({ platformId, templateId, bundle, title, markup, script, extraCss })
}

function documentHtml({ platformId, templateId, bundle, css, markup, script, title, extraCss = '' }) {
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
${EXTRA_CSS}
${extraCss}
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
  const builder = SCAFFOLD_BUILDERS[templateId]
  if (builder === undefined) return { ok: false, error: '样板生成器缺失：' + templateId, available: Object.keys(SCAFFOLD_BUILDERS) }
  const title = builder.title
  const markup = builder.markup(platformId, bundle)
  const script = builder.script()
  const html = documentHtml({ platformId, templateId, bundle, markup, script, title })
  const features = builder.features.slice()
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
