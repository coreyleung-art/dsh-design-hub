/**
 * Mobile component & interaction kit.
 *
 * 20 original interactive pieces grouped into four categories. Each definition
 * owns its semantic markup and small local demo script; the shared shell and
 * token CSS come from lib/mobile-scaffolds.js. The same pieces are rendered in:
 *   - an integrated component-kit gallery per platform;
 *   - an on-demand single-component demo page per platform.
 * No external assets, fonts or network requests are used.
 */
import { renderMobileShell, themeToggleMarkup } from './mobile-scaffolds.js'

export const MOBILE_KIT_CATEGORIES = [
  { id: 'input', label: '输入与操作', description: '按钮、文本输入、搜索、验证码与滑块' },
  { id: 'selection', label: '选择控件', description: '分段控件、复选与单选、开关、步进器与评分' },
  { id: 'feedback', label: '反馈与浮层', description: '轻提示、确认对话框、操作菜单、工具提示与进度' },
  { id: 'structure', label: '结构与手势', description: '顶部标签页、折叠面板、下拉选择、可删除标签与滑动操作' },
  { id: 'gesture', label: '手势动作', description: '下拉刷新、拖拽排序、滑动关闭、长按菜单与双击放大' },
]
const CATEGORY_LABELS = Object.fromEntries(MOBILE_KIT_CATEGORIES.map((category) => [category.id, category.label]))

const KIT_CSS = `
.kit-screen { padding-bottom: calc(var(--space-xl) + env(safe-area-inset-bottom, 0px)); }
.kit-group { display: flex; flex-direction: column; gap: var(--space-md); }
.kit-group-head { display: flex; align-items: baseline; justify-content: space-between; gap: var(--space-sm); }
.kit-group-head h2 { font-size: var(--text-title); line-height: 1.16; letter-spacing: -0.015em; }
.kit-card { gap: var(--space-md); }
.kit-card-head { display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-xs); }
.kit-card-head h2 { font-size: var(--text-body); line-height: 1.3; font-weight: 720; }
.kit-demo { display: flex; flex-direction: column; gap: var(--space-md); }
.kit-stack { display: flex; flex-direction: column; gap: var(--space-sm); }
.kit-row { display: flex; align-items: center; flex-wrap: wrap; gap: var(--space-sm); }
.kit-fieldset { display: flex; flex-direction: column; gap: var(--space-sm); min-width: 0; margin: 0; padding: 0; border: 0; }
.kit-fieldset legend, .kit-rating-field legend { padding: 0; margin-bottom: 4px; font-size: max(var(--text-label), 14px); line-height: 1.3; font-weight: 650; color: var(--color-fg); }
.kit-otp-row { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: var(--space-sm); }
.kit-otp-row input { width: 100%; min-height: var(--touch-min); height: calc(var(--touch-min) + 8px); padding: 0; border: 1.5px solid var(--color-border); border-radius: var(--field-radius); background: var(--color-bg); color: var(--color-fg); text-align: center; font-size: var(--text-title); line-height: 1; font-weight: 700; }
.kit-otp-row input:focus { border-color: var(--color-focus); }
.kit-slider { width: 100%; min-height: var(--touch-min); accent-color: var(--color-focus); cursor: pointer; }
.kit-seg3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.kit-density-preview { display: flex; flex-direction: column; gap: 4px; padding: var(--space-sm); border: 1px solid var(--color-border); border-radius: var(--radius-sm); background: var(--color-bg); }
.kit-density-preview[data-density="紧凑"] { padding: 4px; gap: 0; }
.kit-density-preview[data-density="大字号"] strong { font-size: calc(var(--text-body) + 3px); line-height: 1.3; }
.kit-check-list { display: flex; flex-direction: column; gap: 4px; }
.kit-check { position: relative; display: flex; align-items: center; gap: var(--space-sm); min-height: var(--touch-min); padding: 4px; border-radius: var(--radius-sm); cursor: pointer; }
.kit-check input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.kit-control { flex: 0 0 auto; width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center; border: 1.5px solid var(--color-border); border-radius: 6px; background: var(--color-bg); color: var(--color-bg); }
.kit-check input[type="radio"] + .kit-control { border-radius: var(--radius-pill); }
.kit-check input:checked + .kit-control { background: var(--color-focus); border-color: var(--color-focus); }
.kit-check input[type="checkbox"]:checked + .kit-control::after { content: "✓"; font-size: var(--text-caption); line-height: 1; font-weight: 750; color: var(--color-bg); }
.kit-check input[type="radio"]:checked + .kit-control::after { content: ""; width: 8px; height: 8px; border-radius: var(--radius-pill); background: var(--color-bg); }
.kit-check input:focus-visible + .kit-control { outline: 3px solid var(--color-focus); outline-offset: 2px; }
.kit-check-copy { font-size: var(--text-body); line-height: 1.3; }
.kit-rating-field { display: flex; flex-direction: column; gap: var(--space-sm); min-width: 0; margin: 0; padding: 0; border: 0; }
.kit-rating { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; }
.rating-star { width: var(--touch-min); height: var(--touch-min); min-width: var(--touch-min); min-height: var(--touch-min); padding: 0; border: 0; border-radius: var(--radius-pill); background: transparent; color: var(--color-fg-muted); font-size: var(--text-title); line-height: 1; cursor: pointer; }
.rating-star:hover { background: color-mix(in srgb, var(--color-fg) 6%, transparent); }
.rating-star[aria-checked="true"], .rating-star[data-filled="true"] { color: var(--color-focus); }
.kit-dialog { width: calc(100% - 32px); max-width: 320px; margin: auto; padding: var(--space-lg); border: 1px solid var(--color-border); border-radius: var(--card-radius); background: var(--color-surface); color: var(--color-fg); box-shadow: var(--shadow-overlay); }
.kit-dialog[open] { display: flex; flex-direction: column; gap: var(--space-md); }
.kit-dialog::backdrop, .kit-action-sheet::backdrop { background: var(--scrim); }
.kit-dialog h3 { margin: 0; font-size: var(--text-title); line-height: 1.16; letter-spacing: -0.015em; }
.kit-dialog p { margin: 0; }
.kit-dialog-icon { width: 48px; height: 48px; display: inline-flex; align-items: center; justify-content: center; border-radius: var(--radius-pill); background: color-mix(in srgb, var(--color-danger) 16%, var(--color-surface)); color: var(--color-fg); font-size: var(--text-title); font-weight: 750; }
.kit-dialog-actions { display: flex; gap: var(--space-sm); }
.kit-dialog-actions .btn { flex: 1 1 0; min-width: 0; padding: 0 var(--space-sm); }
.kit-action-sheet { position: fixed; inset: auto 0 0 0; width: 100%; max-width: 430px; height: auto; max-height: 85dvh; overflow-y: auto; margin: 0 auto; padding: var(--space-sm) var(--space-md) calc(var(--space-md) + env(safe-area-inset-bottom, 0px)); border: 0; border-radius: var(--radius-lg) var(--radius-lg) 0 0; background: var(--color-surface); color: var(--color-fg); box-shadow: var(--shadow-overlay); }
.kit-action-sheet[open] { display: flex; flex-direction: column; gap: var(--space-sm); }
.kit-action-sheet h3 { margin: 0; text-align: center; font-size: var(--text-body); line-height: 1.3; }
.kit-action-list { display: flex; flex-direction: column; gap: var(--space-sm); margin: var(--space-sm) 0; }
.kit-action-btn { width: 100%; min-height: calc(var(--touch-min) + 8px); padding: var(--space-sm) var(--space-md); border: 0; border-radius: var(--radius-md); background: var(--color-bg); color: var(--color-fg); font-size: var(--text-body); font-weight: 650; text-align: center; cursor: pointer; }
.kit-action-btn.is-danger { background: color-mix(in srgb, var(--color-danger) 12%, var(--color-bg)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-danger) 35%, transparent); }
.kit-tooltip-wrap { display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-sm); }
.kit-tooltip { display: block; max-width: 280px; padding: var(--space-sm) var(--space-md); border-radius: var(--radius-md); background: var(--color-fg); color: var(--color-bg); font-size: var(--text-caption); line-height: 1.45; box-shadow: var(--shadow-overlay); }
.kit-toast { margin: 0; border-color: transparent; background: var(--color-fg); color: var(--color-bg); box-shadow: var(--shadow-overlay); }
.kit-progress-track { height: 10px; overflow: hidden; border: 1px solid var(--color-border); border-radius: var(--radius-pill); background: var(--color-surface); }
.kit-progress-fill { display: block; height: 100%; width: 25%; border-radius: var(--radius-pill); background: var(--color-focus); transition: width var(--motion-fast) ease; }
.kit-tablist { display: flex; gap: var(--space-xs); border-bottom: 1px solid var(--color-border); }
.kit-tablist button { flex: 1 1 0; min-width: 0; min-height: var(--touch-min); padding: 0 var(--space-xs); border: 0; border-bottom: 3px solid transparent; border-radius: var(--radius-sm) var(--radius-sm) 0 0; background: transparent; color: var(--color-fg-muted); font-size: max(var(--text-label), 14px); line-height: 1.3; font-weight: 650; cursor: pointer; }
.kit-tablist button[aria-selected="true"] { color: var(--color-fg); border-bottom-color: var(--color-focus); }
.kit-tabpanel { display: flex; flex-direction: column; gap: 4px; padding-top: var(--space-sm); }
.kit-accordion { overflow: hidden; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-bg); }
.kit-accordion-item + .kit-accordion-item { border-top: 1px solid var(--color-border); }
.kit-accordion-toggle { display: flex; align-items: center; justify-content: space-between; gap: var(--space-sm); width: 100%; min-height: var(--touch-min); padding: var(--space-sm) var(--space-md); border: 0; background: transparent; color: var(--color-fg); font-size: var(--text-body); line-height: 1.3; font-weight: 650; text-align: left; cursor: pointer; }
.kit-acc-panel { padding: 0 var(--space-md) var(--space-md); }
.kit-acc-icon { flex: 0 0 auto; font-size: var(--text-title); line-height: 1; font-weight: 400; }
.kit-select { display: flex; flex-direction: column; gap: var(--space-sm); }
.kit-select-trigger { display: flex; align-items: center; justify-content: space-between; gap: var(--space-sm); width: 100%; min-height: calc(var(--touch-min) + 8px); padding: 0 var(--space-md); border: 1.5px solid var(--color-border); border-radius: var(--field-radius); background: var(--color-bg); color: var(--color-fg); font-size: var(--text-body); font-weight: 600; text-align: left; cursor: pointer; }
.kit-select-trigger[aria-expanded="true"] { border-color: var(--color-focus); box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-focus) 20%, transparent); }
.kit-select-list { display: flex; flex-direction: column; gap: 4px; margin: 0; padding: 4px; list-style: none; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-surface); box-shadow: var(--shadow-card); }
.kit-select-list li { display: flex; align-items: center; justify-content: space-between; min-height: var(--touch-min); padding: 0 var(--space-md); border-radius: var(--radius-sm); font-size: var(--text-body); cursor: pointer; }
.kit-select-list li[aria-selected="true"] { background: color-mix(in srgb, var(--color-brand) 16%, var(--color-surface)); font-weight: 700; }
.kit-select-list li[aria-selected="true"]::after { content: "✓"; color: var(--color-fg); }
.kit-select-list li:hover { background: color-mix(in srgb, var(--color-fg) 7%, transparent); }
.kit-chip-box { display: flex; flex-wrap: wrap; gap: var(--space-sm); min-height: var(--touch-min); }
.kit-removable-chip { gap: 8px; }
.kit-chip-x { font-size: var(--text-title); line-height: 1; font-weight: 400; }
.kit-swipe-shell { position: relative; overflow: hidden; min-height: calc(var(--touch-min) + 24px); border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-bg); }
.kit-swipe-actions { position: absolute; inset: 0 0 0 auto; display: flex; align-items: stretch; width: 132px; }
.kit-swipe-btn { flex: 1 1 0; min-width: 66px; min-height: var(--touch-min); padding: 0 var(--space-sm); border: 0; background: var(--color-bg); color: var(--color-fg); font-size: max(var(--text-label), 14px); font-weight: 650; cursor: pointer; }
.kit-swipe-archive { background: color-mix(in srgb, var(--color-focus) 18%, var(--color-bg)); }
.kit-swipe-delete { background: color-mix(in srgb, var(--color-danger) 22%, var(--color-bg)); }
.kit-swipe-content { position: relative; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: var(--space-sm); min-height: calc(var(--touch-min) + 24px); padding: var(--space-sm) var(--space-md); background: var(--color-bg); transform: translateX(0); transition: transform var(--motion-fast) ease; touch-action: pan-y; user-select: none; }
.kit-swipe-content[data-open="true"] { transform: translateX(-132px); }
.kit-swipe-copy { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.kit-meta-list { display: flex; flex-direction: column; gap: 4px; margin: 0; padding-left: var(--space-md); color: var(--color-fg-muted); font-size: var(--text-caption); line-height: 1.45; }
.kit-meta-list li { list-style: disc; }
/* ---- gesture modules ---- */
.kit-refresh-shell { position: relative; overflow: hidden; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-bg); }
.kit-refresh-indicator { position: absolute; top: 0; left: 0; right: 0; height: 56px; display: flex; align-items: center; justify-content: center; gap: var(--space-sm); color: var(--color-fg-muted); font-size: var(--text-caption); font-weight: 600; }
.kit-refresh-surface { position: relative; z-index: 1; background: var(--color-bg); transform: translateY(0); transition: transform var(--motion-fast) ease; touch-action: pan-x; user-select: none; cursor: grab; }
.kit-refresh-content { display: flex; flex-direction: column; gap: var(--space-sm); padding: var(--space-md); }
.kit-refresh-list { display: flex; flex-direction: column; gap: 4px; margin: 0; padding-left: var(--space-md); color: var(--color-fg-muted); font-size: var(--text-caption); line-height: 1.45; }
.kit-refresh-list li { list-style: disc; }
.kit-drag-list { display: flex; flex-direction: column; gap: var(--space-sm); margin: 0; padding: 0; list-style: none; }
.kit-drag-item { position: relative; display: flex; flex-direction: column; gap: var(--space-xs); padding: var(--space-sm); border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-bg); transition: box-shadow var(--motion-fast) ease, border-color var(--motion-fast) ease; }
.kit-drag-item.is-dragging { z-index: 3; border-color: var(--color-focus); box-shadow: var(--shadow-overlay); transition: none; }
.kit-drag-main { display: flex; align-items: center; gap: var(--space-sm); }
.kit-drag-order { flex: 0 0 auto; width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center; border-radius: var(--radius-pill); background: var(--color-surface); color: var(--color-fg); font-size: var(--text-caption); font-weight: 700; }
.kit-drag-copy { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.kit-drag-handle { flex: 0 0 auto; width: var(--touch-min); height: var(--touch-min); min-width: var(--touch-min); display: inline-flex; align-items: center; justify-content: center; padding: 0; border: 0; border-radius: var(--radius-pill); background: transparent; color: var(--color-fg-muted); cursor: grab; touch-action: none; }
.kit-drag-handle:active { cursor: grabbing; }
.kit-drag-handle svg { width: 24px; height: 24px; display: block; }
.kit-drag-moves { display: flex; flex-wrap: wrap; gap: 4px; }
.kit-move-btn { min-width: var(--touch-min); min-height: var(--touch-min); padding: 0 var(--space-sm); border: 1px solid var(--color-border); border-radius: var(--radius-pill); background: var(--color-bg); color: var(--color-fg); font-size: max(var(--text-label), 12px); line-height: 1.3; font-weight: 600; cursor: pointer; }
.kit-move-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.kit-dismiss-slot { display: flex; align-items: center; min-height: calc(var(--touch-min) + 40px); }
.kit-dismiss-card { display: flex; align-items: center; gap: var(--space-sm); width: 100%; min-height: calc(var(--touch-min) + 24px); padding: var(--space-sm) var(--space-sm) var(--space-sm) var(--space-md); border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-surface); touch-action: pan-y; user-select: none; transition: transform var(--motion-fast) ease, opacity var(--motion-fast) ease; }
.kit-dismiss-icon { flex: 0 0 auto; width: 36px; height: 36px; display: inline-flex; align-items: center; justify-content: center; border-radius: var(--radius-pill); background: color-mix(in srgb, var(--color-brand) 16%, var(--color-surface)); color: var(--color-fg); }
.kit-dismiss-icon svg { width: 20px; height: 20px; display: block; }
.kit-dismiss-card .grow, .kit-longpress-card .grow { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.kit-longpress-card { display: flex; align-items: center; gap: var(--space-sm); min-height: calc(var(--touch-min) + 24px); padding: var(--space-sm); border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-bg); touch-action: manipulation; user-select: none; transition: border-color var(--motion-fast) ease, transform var(--motion-fast) ease; }
.kit-longpress-card.is-pressing { border-color: var(--color-focus); transform: scale(0.985); }
.kit-longpress-art { flex: 0 0 auto; width: 48px; height: 48px; display: inline-flex; align-items: center; justify-content: center; border-radius: var(--radius-sm); background: color-mix(in srgb, var(--color-brand) 16%, var(--color-surface)); color: var(--color-fg); }
.kit-longpress-art svg { width: 24px; height: 24px; display: block; }
.kit-longpress-card .btn { flex: 0 0 auto; min-width: var(--touch-min); white-space: nowrap; }
.kit-zoom-viewport { position: relative; overflow: hidden; height: 220px; display: flex; align-items: center; justify-content: center; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: color-mix(in srgb, var(--color-brand) 12%, var(--color-surface)); color: var(--color-fg); touch-action: none; user-select: none; cursor: zoom-in; }
.kit-zoom-media { display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; transform: scale(1); transform-origin: 50% 50%; transition: transform var(--motion-standard) ease; }
.kit-zoom-media svg { width: 140px; height: 140px; display: block; }
@media (max-width: 379px) { .kit-otp-row { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (prefers-reduced-motion: reduce) { .kit-progress-fill, .kit-swipe-content, .kit-refresh-surface, .kit-drag-item, .kit-dismiss-card, .kit-longpress-card, .kit-zoom-media { transition: none; } }
`

/* ------------------------------------------------------------------ module definitions */

const DEFS = [
  {
    id: 'buttons', name: '按钮 Button', category: 'input',
    summary: '主要、次要、文字与禁用态；加载按钮会防重复点击并在完成后恢复。',
    interactions: ['主/次/文字按钮点击发出本地状态消息', '加载按钮显示旋转指示器并禁用，900ms 后恢复', '禁用按钮不可聚焦触发'],
    a11y: ['原生 button 元素与可见文字名称', '加载态同时使用 disabled 与可见 spinner，不只靠颜色', '所有按钮高度不低于平台最小触控尺寸'],
    tags: ['button', 'loading', 'disabled', 'action'],
    markup() {
      return `<div class="kit-stack">
        <div class="kit-row" role="group" aria-label="按钮样式示例">
          <button type="button" class="btn btn-primary" data-kit-button="主按钮">主按钮</button>
          <button type="button" class="btn btn-secondary" data-kit-button="次按钮">次按钮</button>
          <button type="button" class="btn btn-link" data-kit-button="文字按钮">文字按钮</button>
          <button type="button" class="btn btn-primary" disabled>禁用</button>
          <button type="button" class="btn btn-primary" id="kit-btn-loading"><span class="spinner" id="kit-btn-spinner" aria-hidden="true" hidden></span><span id="kit-btn-label">提交订单</span></button>
        </div>
        <p id="kit-btn-status" class="notice" role="status" aria-live="polite" hidden></p>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  function byId(id){ return document.getElementById(id); }',
        '  var status = byId("kit-btn-status");',
        '  document.querySelectorAll("[data-kit-button]").forEach(function(button){ button.addEventListener("click", function(){ status.textContent = "已点击：" + button.getAttribute("data-kit-button") + "（本地演示）"; status.hidden = false; }); });',
        '  var busy = false; var button = byId("kit-btn-loading"); var spinner = byId("kit-btn-spinner"); var label = byId("kit-btn-label");',
        '  button.addEventListener("click", function(){ if (busy) return; busy = true; button.disabled = true; spinner.hidden = false; label.textContent = "处理中…"; window.setTimeout(function(){ busy = false; button.disabled = false; spinner.hidden = true; label.textContent = "已完成"; status.textContent = "加载按钮已完成，可再次触发。"; status.hidden = false; }, 900); });',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'text-field', name: '输入框 TextField', category: 'input',
    summary: '带标签、帮助文本、字数计数、清空按钮与必填校验的文本输入。',
    interactions: ['实时字符计数 0/12', '清空按钮清空并回焦输入框', '保存时校验非空并显示字段级错误'],
    a11y: ['label for 关联输入框', 'aria-describedby 同时关联帮助、计数与错误', 'aria-invalid 与 role=alert 同步错误状态'],
    tags: ['input', 'text', 'validation', 'counter', 'clear'],
    markup() {
      return `<div class="kit-stack">
        <div class="field">
          <label for="kit-tf-name">显示名称</label>
          <div class="input-wrap" id="kit-tf-wrap" data-invalid="false">
            <input id="kit-tf-name" type="text" value="林晓" maxlength="12" autocomplete="off" aria-describedby="kit-tf-help kit-tf-count kit-tf-error">
            <button type="button" class="btn-link inline-action" id="kit-tf-clear" aria-label="清空显示名称">清空</button>
          </div>
          <div class="row between"><p id="kit-tf-help" class="caption">最多 12 个字符，用于订单称呼。</p><span id="kit-tf-count" class="caption" aria-live="polite">2 / 12</span></div>
          <p id="kit-tf-error" class="field-error" role="alert" hidden></p>
        </div>
        <button type="button" id="kit-tf-save" class="btn btn-secondary btn-block">保存名称</button>
        <p id="kit-tf-status" class="notice" role="status" aria-live="polite" hidden></p>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  function byId(id){ return document.getElementById(id); }',
        '  var input = byId("kit-tf-name"); var clear = byId("kit-tf-clear"); var count = byId("kit-tf-count"); var error = byId("kit-tf-error"); var status = byId("kit-tf-status");',
        '  function sync(){ count.textContent = input.value.length + " / 12"; clear.hidden = input.value.length === 0; }',
        '  function clearError(){ error.hidden = true; error.textContent = ""; input.setAttribute("aria-invalid", "false"); byId("kit-tf-wrap").setAttribute("data-invalid", "false"); }',
        '  input.addEventListener("input", function(){ clearError(); sync(); });',
        '  clear.addEventListener("click", function(){ input.value = ""; clearError(); sync(); input.focus(); });',
        '  byId("kit-tf-save").addEventListener("click", function(){ var value = input.value.trim(); if (value === "") { error.textContent = "名称不能为空。"; error.hidden = false; input.setAttribute("aria-invalid", "true"); byId("kit-tf-wrap").setAttribute("data-invalid", "true"); status.hidden = true; input.focus(); return; } clearError(); status.textContent = "已保存：" + value + "（本地演示，不会写入账户）。"; status.hidden = false; });',
        '  sync();',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'search-field', name: '搜索框 SearchField', category: 'input',
    summary: '搜索图标、清除按钮、推荐关键词与实时匹配结果提示。',
    interactions: ['输入即时过滤 5 条演示索引并播报结果数', '推荐关键词一键填入并触发搜索', '清空按钮仅在非空时出现并回焦'],
    a11y: ['input type=search + aria-label', '推荐词为原生按钮，支持键盘触发', '结果数与无结果提示通过 role=status 播报'],
    tags: ['search', 'filter', 'chips', 'clear'],
    markup() {
      return `<div class="kit-stack">
        <div class="search-box" role="search">
          ${'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path></svg>'}
          <input id="kit-search" type="search" placeholder="搜索灵感关键词" aria-label="搜索灵感关键词" autocomplete="off" spellcheck="false">
          <button type="button" class="btn-link inline-action" id="kit-search-clear" aria-label="清空搜索" hidden>清空</button>
        </div>
        <div class="chip-row" aria-label="推荐搜索">
          <button type="button" class="chip" data-kit-suggestion="拿铁">拿铁</button>
          <button type="button" class="chip" data-kit-suggestion="亚麻">亚麻</button>
          <button type="button" class="chip" data-kit-suggestion="手作">手作</button>
        </div>
        <p id="kit-search-status" class="caption" role="status" aria-live="polite">输入关键词试试，例如“拿铁”或“亚麻”。</p>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  function byId(id){ return document.getElementById(id); }',
        '  var input = byId("kit-search"); var clear = byId("kit-search-clear"); var status = byId("kit-search-status");',
        '  var entries = ["桂花拿铁 · 热饮", "青柠冷萃 · 冰饮", "亚麻桌布 · 材质", "手作陶杯 · 器物", "海盐可颂 · 烘焙"];',
        '  function search(){ var query = input.value.trim().toLowerCase(); clear.hidden = input.value.length === 0; if (query === "") { status.textContent = "输入关键词试试，例如“拿铁”或“亚麻”。"; return; } var matches = entries.filter(function(entry){ return entry.toLowerCase().indexOf(query) !== -1; }); status.textContent = matches.length === 0 ? "没有匹配结果，试试更短的关键词。" : "找到 " + matches.length + " 个匹配结果：" + matches.join("、"); }',
        '  input.addEventListener("input", search);',
        '  clear.addEventListener("click", function(){ input.value = ""; search(); input.focus(); });',
        '  document.querySelectorAll("[data-kit-suggestion]").forEach(function(button){ button.addEventListener("click", function(){ input.value = button.getAttribute("data-kit-suggestion"); search(); input.focus(); }); });',
        '  search();',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'otp-input', name: '验证码输入 OTPInput', category: 'input',
    summary: '六位数字分格输入、自动前进、退格回退、整段粘贴与验证按钮。',
    interactions: ['输入数字自动跳到下一格', '空格退格回到上一格', '支持粘贴 6 位验证码；填满后验证按钮才启用', '演示码 123456，其他值提示重试'],
    a11y: ['每位都有独立 aria-label 与 inputmode=numeric', 'aria-describedby 关联帮助与结果状态', '验证按钮通过 disabled 表达未填满状态'],
    tags: ['otp', 'verification', 'input', 'paste', 'keyboard'],
    markup() {
      let inputs = ''
      for (let index = 1; index <= 6; index += 1) inputs += `<input id="kit-otp-${index}" type="text" inputmode="numeric" maxlength="1" autocomplete="${index === 1 ? 'one-time-code' : 'off'}" aria-label="验证码第 ${index} 位" aria-describedby="kit-otp-help kit-otp-status">`
      return `<div class="kit-stack">
        <div class="field">
          <span class="field-label" id="kit-otp-label">6 位验证码</span>
          <div class="kit-otp-row" id="kit-otp-row" role="group" aria-labelledby="kit-otp-label">${inputs}</div>
          <p id="kit-otp-help" class="caption">演示验证码：123456 · 输入后会自动跳转下一格。</p>
          <p id="kit-otp-status" class="notice" role="status" aria-live="polite" hidden></p>
        </div>
        <button type="button" id="kit-otp-verify" class="btn btn-primary btn-block" disabled>验证验证码</button>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  function byId(id){ return document.getElementById(id); }',
        '  var boxes = [byId("kit-otp-1"), byId("kit-otp-2"), byId("kit-otp-3"), byId("kit-otp-4"), byId("kit-otp-5"), byId("kit-otp-6")];',
        '  var verify = byId("kit-otp-verify"); var status = byId("kit-otp-status"); var row = byId("kit-otp-row");',
        '  function code(){ return boxes.map(function(box){ return box.value; }).join(""); }',
        '  function sync(){ verify.disabled = !/^\\d{6}$/.test(code()); status.hidden = true; }',
        '  boxes.forEach(function(box, index){ box.addEventListener("input", function(){ var value = box.value.replace(/\\D/g, ""); box.value = value.slice(-1); sync(); if (box.value && index < boxes.length - 1) boxes[index + 1].focus(); }); box.addEventListener("keydown", function(event){ if (event.key === "Backspace" && box.value === "" && index > 0) { boxes[index - 1].focus(); boxes[index - 1].value = ""; sync(); } }); });',
        '  row.addEventListener("paste", function(event){ var text = (event.clipboardData || window.clipboardData).getData("text").replace(/\\D/g, "").slice(0, 6); if (!text) return; event.preventDefault(); boxes.forEach(function(box, index){ box.value = text.charAt(index) || ""; }); sync(); var target = boxes[Math.min(text.length, 5)]; if (target) target.focus(); });',
        '  verify.addEventListener("click", function(){ if (code() === "123456") { status.textContent = "验证码正确，验证成功（本地演示）。"; status.hidden = false; } else { status.textContent = "验证码不正确，请重试（演示码 123456）。"; status.hidden = false; } });',
        '  sync();',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'slider', name: '滑块 Slider', category: 'input',
    summary: '原生 range 输入配实时输出与 aria-valuetext，适合预算、音量与筛选阈值。',
    interactions: ['拖动或方向键调整 20–80，步长 5', '输出值与 aria-valuetext 同步更新为 ¥金额'],
    a11y: ['显式 label for 关联', '原生 range 键盘交互与 aria-valuetext', '触控高度 ≥ 平台最小尺寸'],
    tags: ['slider', 'range', 'input', 'output'],
    markup() {
      return `<div class="kit-stack">
        <div class="row between"><label for="kit-slider" class="field-label">每日预算</label><output id="kit-slider-value" for="kit-slider" class="price">¥35</output></div>
        <input id="kit-slider" class="kit-slider" type="range" min="20" max="80" step="5" value="35" aria-valuetext="¥35" aria-describedby="kit-slider-hint">
        <div class="row between"><span class="caption">¥20</span><span class="caption">¥80</span></div>
        <p id="kit-slider-hint" class="caption">拖动滑块或使用方向键调整，输出会同步更新。</p>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  var input = document.getElementById("kit-slider"); var output = document.getElementById("kit-slider-value");',
        '  function sync(){ output.textContent = "¥" + input.value; input.setAttribute("aria-valuetext", "¥" + input.value); }',
        '  input.addEventListener("input", sync); sync();',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'segmented-control', name: '分段控件 SegmentedControl', category: 'selection',
    summary: '三选一的分段控件，用单选语义与焦点环表达当前密度，并联动预览内容。',
    interactions: ['舒适 / 紧凑 / 大字号三选一', '预览区 data-density 与内边距、字号同步变化'],
    a11y: ['fieldset + legend 与原生 radio', '选中态同时有文字样式和颜色变化', 'focus-visible 环由邻近 span 清晰呈现'],
    tags: ['segmented', 'radio', 'density', 'view-switch'],
    markup() {
      return `<div class="kit-stack">
        <fieldset class="segmented segmented-radio kit-seg3" aria-labelledby="kit-density-legend">
          <legend class="sr-only" id="kit-density-legend">列表显示密度</legend>
          <label><input type="radio" name="kit-density" value="舒适" checked><span>舒适</span></label>
          <label><input type="radio" name="kit-density" value="紧凑"><span>紧凑</span></label>
          <label><input type="radio" name="kit-density" value="大字号"><span>大字号</span></label>
        </fieldset>
        <div id="kit-density-preview" class="kit-density-preview" data-density="舒适" aria-live="polite"><strong>桂花拿铁</strong><span class="caption">中杯 · 热 · 少糖 · ¥28.00</span></div>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  var preview = document.getElementById("kit-density-preview");',
        '  document.querySelectorAll(\'input[name="kit-density"]\').forEach(function(input){ input.addEventListener("change", function(){ if (input.checked) preview.setAttribute("data-density", input.value); }); });',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'checkbox-radio', name: '复选与单选 Checkbox / Radio', category: 'selection',
    summary: '自定义外观的原生 checkbox 与 radio，分组选择并实时汇总已选项。',
    interactions: ['多选兴趣内容', '单选主要使用场景', '摘要实时更新为已选内容与场景'],
    a11y: ['原生 checkbox/radio + fieldset/legend', '整行 label 可点击且 ≥ 触控最小高度', 'input focus-visible 在自绘控件上显示 3px 焦点环'],
    tags: ['checkbox', 'radio', 'group', 'summary'],
    markup() {
      return `<div class="kit-stack">
        <fieldset class="kit-fieldset">
          <legend>接收哪些内容</legend>
          <div class="kit-check-list">
            <label class="kit-check"><input type="checkbox" name="kit-topic" value="咖啡与烘焙" checked><span class="kit-control" aria-hidden="true"></span><span class="kit-check-copy">咖啡与烘焙</span></label>
            <label class="kit-check"><input type="checkbox" name="kit-topic" value="器物与材质"><span class="kit-control" aria-hidden="true"></span><span class="kit-check-copy">器物与材质</span></label>
            <label class="kit-check"><input type="checkbox" name="kit-topic" value="城市小店" checked><span class="kit-control" aria-hidden="true"></span><span class="kit-check-copy">城市小店</span></label>
          </div>
        </fieldset>
        <fieldset class="kit-fieldset">
          <legend>主要使用场景</legend>
          <div class="kit-check-list">
            <label class="kit-check"><input type="radio" name="kit-scene" value="通勤路上" checked><span class="kit-control" aria-hidden="true"></span><span class="kit-check-copy">通勤路上</span></label>
            <label class="kit-check"><input type="radio" name="kit-scene" value="居家时光"><span class="kit-control" aria-hidden="true"></span><span class="kit-check-copy">居家时光</span></label>
            <label class="kit-check"><input type="radio" name="kit-scene" value="周末探店"><span class="kit-control" aria-hidden="true"></span><span class="kit-check-copy">周末探店</span></label>
          </div>
        </fieldset>
        <p id="kit-choice-summary" class="caption" role="status" aria-live="polite">已选内容：咖啡与烘焙、城市小店；场景：通勤路上</p>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  function summarize(){ var topics = Array.from(document.querySelectorAll(\'input[name="kit-topic"]:checked\')).map(function(input){ return input.value; }); var scene = document.querySelector(\'input[name="kit-scene"]:checked\'); document.getElementById("kit-choice-summary").textContent = "已选内容：" + (topics.length ? topics.join("、") : "未选择") + "；场景：" + (scene ? scene.value : "未选择"); }',
        '  document.querySelectorAll(\'input[name="kit-topic"], input[name="kit-scene"]\').forEach(function(input){ input.addEventListener("change", summarize); });',
        '  summarize();',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'switch', name: '开关 Switch', category: 'selection',
    summary: '语义为 role=switch 的两项偏好开关，带描述关联与开启计数。',
    interactions: ['自动播放动效、仅 Wi-Fi 下载两项独立切换', '摘要显示已开启 1 / 2 项并实时更新'],
    a11y: ['button role=switch + aria-checked', 'aria-labelledby / aria-describedby 关联标题与说明', '开关按钮 56×触控最小高度，轨道对比度来自令牌'],
    tags: ['switch', 'toggle', 'settings', 'preference'],
    markup() {
      return `<div class="kit-stack">
        <div class="setting-row">
          <div class="setting-copy"><strong id="kit-switch-anim-label">自动播放动效</strong><span class="caption" id="kit-switch-anim-desc">开启页面内的轻量过渡与加载动画</span></div>
          <button type="button" id="kit-switch-anim" class="switch" role="switch" aria-checked="false" aria-labelledby="kit-switch-anim-label" aria-describedby="kit-switch-anim-desc"></button>
        </div>
        <div class="setting-row" style="border-bottom:0">
          <div class="setting-copy"><strong id="kit-switch-wifi-label">仅 Wi-Fi 下载</strong><span class="caption" id="kit-switch-wifi-desc">避免消耗移动数据流量</span></div>
          <button type="button" id="kit-switch-wifi" class="switch" role="switch" aria-checked="true" aria-labelledby="kit-switch-wifi-label" aria-describedby="kit-switch-wifi-desc"></button>
        </div>
        <p id="kit-switch-summary" class="caption" role="status" aria-live="polite">已开启 1 / 2 项</p>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  function byId(id){ return document.getElementById(id); }',
        '  var animation = byId("kit-switch-anim"); var wifi = byId("kit-switch-wifi");',
        '  function update(){ var count = (animation.getAttribute("aria-checked") === "true" ? 1 : 0) + (wifi.getAttribute("aria-checked") === "true" ? 1 : 0); byId("kit-switch-summary").textContent = "已开启 " + count + " / 2 项"; }',
        '  [animation, wifi].forEach(function(button){ button.addEventListener("click", function(){ var on = button.getAttribute("aria-checked") !== "true"; button.setAttribute("aria-checked", on ? "true" : "false"); update(); }); });',
        '  update();',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'stepper', name: '数字步进器 Stepper', category: 'selection',
    summary: '带最小值、最大值、禁用态、焦点回退与金额小计的数量步进器。',
    interactions: ['−/+ 调整数量 1–6', '到达上下限时对应按钮禁用', '价值小计实时重算为 ¥28.00 × 数量'],
    a11y: ['两个按钮有明确中文 aria-label', '数量 output 使用 aria-live=polite', '按钮达到边界时如持有焦点则转移到另一按钮，避免焦点丢失'],
    tags: ['stepper', 'quantity', 'min', 'max', 'focus'],
    markup() {
      return `<div class="kit-stack">
        <div class="row between">
          <div class="stack"><strong id="kit-stepper-label">数量</strong><span class="caption">最多 6 件</span></div>
          <div class="stepper" role="group" aria-labelledby="kit-stepper-label">
            <button type="button" id="kit-stepper-dec" class="stepper-btn" aria-label="减少数量" disabled>−</button>
            <output id="kit-stepper-value" class="qty" aria-live="polite">1</output>
            <button type="button" id="kit-stepper-inc" class="stepper-btn" aria-label="增加数量">+</button>
          </div>
        </div>
        <p id="kit-stepper-total" class="price">小计：¥28.00</p>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  function byId(id){ return document.getElementById(id); }',
        '  var value = 1; var dec = byId("kit-stepper-dec"); var inc = byId("kit-stepper-inc");',
        '  function sync(){ byId("kit-stepper-value").textContent = String(value); byId("kit-stepper-total").textContent = "小计：¥" + (28 * value).toFixed(2); dec.disabled = value <= 1; inc.disabled = value >= 6; }',
        '  dec.addEventListener("click", function(){ if (value > 1) { value -= 1; sync(); if (value === 1 && document.activeElement === dec) inc.focus(); } });',
        '  inc.addEventListener("click", function(){ if (value < 6) { value += 1; sync(); if (value === 6 && document.activeElement === inc) dec.focus(); } });',
        '  sync();',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'rating', name: '评分 Rating', category: 'selection',
    summary: '五颗可交互星标，支持点击与方向键、Home/End，并实时给出满意度文字。',
    interactions: ['点击 1–5 星选中', '左右/上下方向键移动选择，Home/End 到边界', '文字反馈随评分变化'],
    a11y: ['radiogroup + radio 语义与“N 星”可访问名称', 'roving tabindex 只保留一个 Tab 停靠点', '选中星标通过 aria-checked 与颜色共同表达'],
    tags: ['rating', 'stars', 'keyboard', 'radio'],
    markup() {
      let stars = ''
      for (let index = 1; index <= 5; index += 1) stars += `<button type="button" class="rating-star" role="radio" id="kit-rating-${index}" aria-label="${index} 星" aria-checked="false" tabindex="${index === 1 ? '0' : '-1'}" data-rating="${index}">★</button>`
      return `<fieldset class="kit-rating-field" aria-describedby="kit-rating-desc">
        <legend>这次体验怎么样？</legend>
        <div class="kit-rating" role="radiogroup" aria-label="评分，1 到 5 星">${stars}</div>
        <p id="kit-rating-desc" class="caption" aria-live="polite">尚未评分，点选或使用方向键选择 1–5 星。</p>
      </fieldset>`
    },
    script() {
      return [
        '(function(){',
        '  var stars = Array.prototype.slice.call(document.querySelectorAll(".rating-star")); var desc = document.getElementById("kit-rating-desc"); var labels = ["", "很不满意", "不太满意", "还不错", "满意", "非常满意"]; var rating = 0;',
        '  function paint(){ stars.forEach(function(star, index){ var value = index + 1; var selected = value === rating; star.setAttribute("aria-checked", selected ? "true" : "false"); if (value <= rating) star.setAttribute("data-filled", "true"); else star.removeAttribute("data-filled"); star.tabIndex = (rating === 0 ? index === 0 : selected) ? 0 : -1; }); if (rating > 0) desc.textContent = "已选 " + rating + " 星 · " + labels[rating]; }',
        '  function select(value, focus){ rating = Math.max(1, Math.min(5, value)); paint(); if (focus) stars[rating - 1].focus(); }',
        '  stars.forEach(function(star, index){ star.addEventListener("click", function(){ select(index + 1, false); }); star.addEventListener("keydown", function(event){ var next = null; if (event.key === "ArrowRight" || event.key === "ArrowUp") next = index + 2; else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = index; else if (event.key === "Home") next = 1; else if (event.key === "End") next = 5; if (next !== null) { event.preventDefault(); select(next, true); } }); });',
        '  paint();',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'toast', name: '轻提示 Toast', category: 'feedback',
    summary: '非阻塞的购物袋提示，带撤销操作、件数状态与自动消失计时。',
    interactions: ['加入购物袋后显示轻提示并累计件数', '撤销回退到上一次操作后的件数', '约 2.8 秒后自动隐藏并禁用撤销'],
    a11y: ['提示区域 role=status + aria-live=polite + aria-atomic=true', '撤销是原生按钮，禁用态同步隐藏后失效', '不抢占焦点，可键盘到达操作按钮'],
    tags: ['toast', 'snackbar', 'undo', 'status', 'timer'],
    markup() {
      return `<div class="kit-stack">
        <div class="kit-row">
          <button type="button" id="kit-toast-add" class="btn btn-primary">加入购物袋</button>
          <button type="button" id="kit-toast-undo" class="btn btn-secondary" disabled>撤销</button>
        </div>
        <div class="kit-toast-slot"><p id="kit-toast" class="kit-toast notice" role="status" aria-live="polite" aria-atomic="true" hidden></p></div>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  function byId(id){ return document.getElementById(id); }',
        '  var count = 0; var timer = null; var toast = byId("kit-toast"); var undo = byId("kit-toast-undo");',
        '  function show(text){ toast.textContent = text; toast.hidden = false; if (timer) window.clearTimeout(timer); timer = window.setTimeout(function(){ toast.hidden = true; undo.disabled = true; }, 2800); }',
        '  byId("kit-toast-add").addEventListener("click", function(){ count += 1; undo.disabled = false; show("已加入购物袋 · 共 " + count + " 件"); });',
        '  undo.addEventListener("click", function(){ if (count <= 0) return; count -= 1; undo.disabled = count === 0; show("已撤销上一次操作 · 共 " + count + " 件"); });',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'alert-dialog', name: '确认对话框 AlertDialog', category: 'feedback',
    summary: '原生 dialog 的模态确认，带标题、说明、取消与危险操作；Esc 可关闭。',
    interactions: ['打开模态对话框并自动聚焦取消按钮', '取消 / 确认分别给出不同本地状态消息', 'Esc 关闭为取消并恢复触发按钮焦点'],
    a11y: ['原生 dialog.showModal() 提供顶层模态、自动焦点陷阱与背景 inert', 'aria-labelledby / aria-describedby 关联标题与说明', '危险操作用文字说明而非只靠颜色'],
    tags: ['dialog', 'modal', 'confirm', 'destructive', 'escape'],
    markup() {
      return `<div class="kit-stack">
        <button type="button" id="kit-alert-open" class="btn btn-primary">删除草稿</button>
        <p id="kit-alert-status" class="notice" role="status" aria-live="polite" hidden></p>
        <dialog id="kit-alert-dialog" class="kit-dialog" aria-labelledby="kit-alert-title" aria-describedby="kit-alert-desc">
          <div class="kit-dialog-icon" aria-hidden="true">!</div>
          <h3 id="kit-alert-title">删除这条草稿？</h3>
          <p id="kit-alert-desc" class="lead">删除后无法恢复，已发布的灵感不会受影响。</p>
          <div class="kit-dialog-actions">
            <button type="button" id="kit-alert-cancel" class="btn btn-secondary">取消</button>
            <button type="button" id="kit-alert-confirm" class="btn btn-primary">确认删除</button>
          </div>
        </dialog>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  function byId(id){ return document.getElementById(id); }',
        '  var dialog = byId("kit-alert-dialog"); var status = byId("kit-alert-status"); var opener = byId("kit-alert-open");',
        '  opener.addEventListener("click", function(){ dialog.showModal(); });',
        '  byId("kit-alert-cancel").addEventListener("click", function(){ dialog.close("cancel"); });',
        '  byId("kit-alert-confirm").addEventListener("click", function(){ dialog.close("confirm"); });',
        '  dialog.addEventListener("close", function(){ if (dialog.returnValue === "confirm") { status.textContent = "已删除草稿（本地演示，不会修改真实数据）。"; } else { status.textContent = "已取消删除，草稿保持不变。"; } status.hidden = false; if (typeof opener.focus === "function") opener.focus(); });',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'action-sheet', name: '操作菜单 ActionSheet', category: 'feedback',
    summary: '从底部弹出的原生 dialog 操作菜单，选择一项、关闭或按 Esc 返回结果。',
    interactions: ['打开后从底部展示可选项', '选择任一操作后关闭并反馈已选项', '关闭按钮或 Esc 取消并回到触发按钮'],
    a11y: ['dialog.showModal() 原生模态与焦点管理', 'aria-labelledby 指向菜单标题', '每项 ≥ 触控最小高度，原生 button'],
    tags: ['action-sheet', 'dialog', 'menu', 'modal', 'cancel'],
    markup() {
      return `<div class="kit-stack">
        <button type="button" id="kit-sheet-open" class="btn btn-secondary btn-block" aria-haspopup="dialog">打开操作菜单</button>
        <p id="kit-sheet-status" class="notice" role="status" aria-live="polite" hidden></p>
        <dialog id="kit-action-sheet" class="kit-action-sheet" aria-labelledby="kit-action-title">
          <div class="sheet-handle" aria-hidden="true"></div>
          <h3 id="kit-action-title">订单操作</h3>
          <p class="caption" style="text-align:center">选择后立即执行，本样板仅本地演示。</p>
          <div class="kit-action-list">
            <button type="button" class="kit-action-btn" data-kit-action="查看小票">查看小票</button>
            <button type="button" class="kit-action-btn" data-kit-action="再来一单">再来一单</button>
            <button type="button" class="kit-action-btn is-danger" data-kit-action="取消订单">取消订单</button>
          </div>
          <button type="button" id="kit-sheet-close" class="btn btn-secondary btn-block">关闭</button>
        </dialog>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  function byId(id){ return document.getElementById(id); }',
        '  var sheet = byId("kit-action-sheet"); var status = byId("kit-sheet-status"); var opener = byId("kit-sheet-open");',
        '  opener.addEventListener("click", function(){ sheet.returnValue = ""; sheet.showModal(); });',
        '  document.querySelectorAll("[data-kit-action]").forEach(function(button){ button.addEventListener("click", function(){ sheet.close(button.getAttribute("data-kit-action")); }); });',
        '  byId("kit-sheet-close").addEventListener("click", function(){ sheet.close(""); });',
        '  sheet.addEventListener("close", function(){ if (sheet.returnValue) { status.textContent = "已选择：" + sheet.returnValue + "（本地演示，不会执行真实操作）。"; } else { status.textContent = "已关闭操作菜单，未执行操作。"; } status.hidden = false; opener.focus(); });',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'tooltip', name: '工具提示 Tooltip', category: 'feedback',
    summary: '通过按钮切换的解释性提示，使用 role=tooltip、aria-expanded 与 Esc 关闭。',
    interactions: ['点击帮助按钮切换提示显示', '再次点击或按 Esc 隐藏并回焦按钮'],
    a11y: ['role=tooltip + aria-describedby 关联按钮', 'aria-expanded 反映当前显示状态', '不依赖悬停，键盘与触屏都可打开'],
    tags: ['tooltip', 'popover', 'help', 'escape', 'toggle'],
    markup() {
      return `<div class="kit-tooltip-wrap">
        <button type="button" id="kit-tip-btn" class="btn btn-secondary" aria-describedby="kit-tip-bubble" aria-expanded="false" aria-controls="kit-tip-bubble">什么是灵感积分？</button>
        <span id="kit-tip-bubble" class="kit-tooltip" role="tooltip" hidden>完成订单与收藏可获得积分，积分可兑换会员礼遇。</span>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  function byId(id){ return document.getElementById(id); }',
        '  var button = byId("kit-tip-btn"); var bubble = byId("kit-tip-bubble");',
        '  function set(open){ bubble.hidden = !open; button.setAttribute("aria-expanded", open ? "true" : "false"); }',
        '  button.addEventListener("click", function(){ set(bubble.hidden); });',
        '  document.addEventListener("keydown", function(event){ if (event.key === "Escape" && !bubble.hidden) { event.preventDefault(); set(false); button.focus(); } });',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'progress', name: '进度与加载 Progress', category: 'feedback',
    summary: '原生 progressbar 语义的线性进度，按阶段推进并支持重置。',
    interactions: ['下一阶段从 25% 推进到 100%', '到 100% 后下一阶段按钮禁用', '重置回 25% 与“准备文件”阶段'],
    a11y: ['role=progressbar + aria-valuemin/max/now + aria-labelledby', '阶段与百分比文本可见、aria-live 播报', '完成态同时通过文字与属性表达'],
    tags: ['progress', 'progressbar', 'loading', 'stage', 'reset'],
    markup() {
      return `<div class="kit-stack">
        <div class="row between"><span id="kit-progress-label" class="field-label">上传进度</span><span id="kit-progress-value" class="caption" aria-live="polite">25%</span></div>
        <div class="kit-progress-track" role="progressbar" id="kit-progress-bar" aria-labelledby="kit-progress-label" aria-valuemin="0" aria-valuemax="100" aria-valuenow="25"><span id="kit-progress-fill" class="kit-progress-fill"></span></div>
        <div class="kit-row">
          <button type="button" id="kit-progress-next" class="btn btn-primary">下一阶段</button>
          <button type="button" id="kit-progress-reset" class="btn btn-secondary">重置</button>
        </div>
        <p id="kit-progress-stage" class="caption" role="status" aria-live="polite">阶段：上传中</p>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  function byId(id){ return document.getElementById(id); }',
        '  var value = 25; var stages = { 0: "准备文件", 25: "上传中", 50: "处理中", 75: "即将完成", 100: "已完成" };',
        '  function paint(){ var text = stages[value] || "准备文件"; byId("kit-progress-value").textContent = value + "%"; byId("kit-progress-bar").setAttribute("aria-valuenow", String(value)); byId("kit-progress-fill").style.width = value + "%"; byId("kit-progress-stage").textContent = "阶段：" + text; byId("kit-progress-next").disabled = value >= 100; }',
        '  byId("kit-progress-next").addEventListener("click", function(){ value = Math.min(100, value + 25); paint(); });',
        '  byId("kit-progress-reset").addEventListener("click", function(){ value = 25; paint(); });',
        '  paint();',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'tabs', name: '顶部标签页 Tabs', category: 'structure',
    summary: '三段顶部标签页，支持点击、左右方向键与 Home/End，并切换对应内容面板。',
    interactions: ['点击切换精选 / 附近 / 新品', '方向键循环移动并带焦点', 'Home/End 跳转首尾'],
    a11y: ['tablist / tab / tabpanel 语义与 aria-controls', 'aria-selected + roving tabindex', '内容面板由 aria-labelledby 关联当前标签'],
    tags: ['tabs', 'tablist', 'keyboard', 'arrows'],
    markup() {
      return `<div class="kit-stack">
        <div class="kit-tablist" role="tablist" aria-label="内容分类">
          <button type="button" role="tab" id="kit-tab-1" aria-controls="kit-tabpanel-1" aria-selected="true" tabindex="0">精选</button>
          <button type="button" role="tab" id="kit-tab-2" aria-controls="kit-tabpanel-2" aria-selected="false" tabindex="-1">附近</button>
          <button type="button" role="tab" id="kit-tab-3" aria-controls="kit-tabpanel-3" aria-selected="false" tabindex="-1">新品</button>
        </div>
        <div id="kit-tabpanel-1" role="tabpanel" aria-labelledby="kit-tab-1" class="kit-tabpanel"><strong>今日精选</strong><p class="caption">雨后的桂花香，配上刚出炉的可颂。</p></div>
        <div id="kit-tabpanel-2" role="tabpanel" aria-labelledby="kit-tab-2" class="kit-tabpanel" hidden><strong>步行 8 分钟</strong><p class="caption">初蘅咖啡 · 花城店，营业至 21:30。</p></div>
        <div id="kit-tabpanel-3" role="tabpanel" aria-labelledby="kit-tab-3" class="kit-tabpanel" hidden><strong>本周上新</strong><p class="caption">青柠冷萃与手作陶杯已到店。</p></div>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  var tabs = Array.prototype.slice.call(document.querySelectorAll(".kit-tablist [role=tab]"));',
        '  function select(next, focus){ tabs.forEach(function(tab, index){ var on = tab === next; tab.setAttribute("aria-selected", on ? "true" : "false"); tab.tabIndex = on ? 0 : -1; document.getElementById("kit-tabpanel-" + (index + 1)).hidden = !on; }); if (focus) next.focus(); }',
        '  tabs.forEach(function(tab, index){ tab.addEventListener("click", function(){ select(tab, false); }); tab.addEventListener("keydown", function(event){ var next = null; if (event.key === "ArrowRight") next = tabs[(index + 1) % tabs.length]; else if (event.key === "ArrowLeft") next = tabs[(index - 1 + tabs.length) % tabs.length]; else if (event.key === "Home") next = tabs[0]; else if (event.key === "End") next = tabs[tabs.length - 1]; if (next) { event.preventDefault(); select(next, true); } }); });',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'accordion', name: '折叠面板 Accordion', category: 'structure',
    summary: '单开式常见问题折叠面板，按钮切换 aria-expanded，并带加减图标。',
    interactions: ['点击问题展开对应答案并收起其他项', '再次点击当前项可收起全部', '图标同步显示 + / −'],
    a11y: ['标题按钮 aria-expanded + aria-controls', '答案面板 role=region + aria-labelledby', '触控高度 ≥ 平台最小尺寸'],
    tags: ['accordion', 'disclosure', 'faq', 'collapse'],
    markup() {
      return `<div class="kit-accordion">
        <div class="kit-accordion-item">
          <button type="button" class="kit-accordion-toggle" id="kit-acc-1-btn" aria-expanded="true" aria-controls="kit-acc-1-panel"><span>如何保存我的灵感？</span><span aria-hidden="true" class="kit-acc-icon">−</span></button>
          <div id="kit-acc-1-panel" class="kit-acc-panel" role="region" aria-labelledby="kit-acc-1-btn"><p class="caption">点按任意列表项右侧的心形按钮即可收藏，本样板保存在页面内存中。</p></div>
        </div>
        <div class="kit-accordion-item">
          <button type="button" class="kit-accordion-toggle" id="kit-acc-2-btn" aria-expanded="false" aria-controls="kit-acc-2-panel"><span>数据会同步到其他设备吗？</span><span aria-hidden="true" class="kit-acc-icon">+</span></button>
          <div id="kit-acc-2-panel" class="kit-acc-panel" role="region" aria-labelledby="kit-acc-2-btn" hidden><p class="caption">这是本地演示，不会同步到真实账号；接入后端后由你的账户同步策略决定。</p></div>
        </div>
        <div class="kit-accordion-item">
          <button type="button" class="kit-accordion-toggle" id="kit-acc-3-btn" aria-expanded="false" aria-controls="kit-acc-3-panel"><span>可以关闭动效吗？</span><span aria-hidden="true" class="kit-acc-icon">+</span></button>
          <div id="kit-acc-3-panel" class="kit-acc-panel" role="region" aria-labelledby="kit-acc-3-btn" hidden><p class="caption">系统开启“减少动态效果”时，所有样板的过渡与旋转都会降级。</p></div>
        </div>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  var buttons = Array.prototype.slice.call(document.querySelectorAll(".kit-accordion-toggle"));',
        '  buttons.forEach(function(button){ button.addEventListener("click", function(){ var willOpen = button.getAttribute("aria-expanded") !== "true"; buttons.forEach(function(other){ var isCurrent = other === button; var open = isCurrent && willOpen; other.setAttribute("aria-expanded", open ? "true" : "false"); var panel = document.getElementById(other.getAttribute("aria-controls")); panel.hidden = !open; var icon = other.querySelector(".kit-acc-icon"); if (icon) icon.textContent = open ? "−" : "+"; }); }); });',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'select-menu', name: '下拉选择菜单 SelectMenu', category: 'structure',
    summary: '自定义 listbox 排序菜单，支持点击、方向键、Enter 选择和 Esc 关闭。',
    interactions: ['点击触发按钮开关菜单并聚焦已选项', '方向键移动、Enter 或点击选择排序方式', 'Esc 关闭并回焦触发按钮，当前值实时更新'],
    a11y: ['button aria-haspopup=listbox + aria-expanded + aria-controls', 'listbox / option 语义、aria-selected 与键盘方向键', '选项至少 44/48px 高，触发按钮 52/56px 高'],
    tags: ['select', 'listbox', 'menu', 'sort', 'keyboard', 'escape'],
    markup() {
      return `<div class="kit-select">
        <span class="field-label" id="kit-sort-label">排序方式</span>
        <button type="button" id="kit-sort-button" class="kit-select-trigger" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="kit-sort-label kit-sort-value" aria-controls="kit-sort-listbox"><span id="kit-sort-value">综合排序</span><span aria-hidden="true">▾</span></button>
        <ul id="kit-sort-listbox" class="kit-select-list" role="listbox" aria-labelledby="kit-sort-label" hidden>
          <li role="option" id="kit-sort-opt-0" aria-selected="true" tabindex="-1">综合排序</li>
          <li role="option" id="kit-sort-opt-1" aria-selected="false" tabindex="-1">销量优先</li>
          <li role="option" id="kit-sort-opt-2" aria-selected="false" tabindex="-1">距离最近</li>
          <li role="option" id="kit-sort-opt-3" aria-selected="false" tabindex="-1">价格从低到高</li>
        </ul>
        <p id="kit-sort-status" class="caption" role="status" aria-live="polite">当前：综合排序</p>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  function byId(id){ return document.getElementById(id); }',
        '  var trigger = byId("kit-sort-button"); var listbox = byId("kit-sort-listbox"); var valueLabel = byId("kit-sort-value"); var status = byId("kit-sort-status");',
        '  var options = Array.prototype.slice.call(listbox.querySelectorAll("[role=option]")); var selectedIndex = 0;',
        '  function open(focusSelected){ listbox.hidden = false; trigger.setAttribute("aria-expanded", "true"); if (focusSelected) options[selectedIndex].focus(); }',
        '  function close(refocus){ listbox.hidden = true; trigger.setAttribute("aria-expanded", "false"); if (refocus) trigger.focus(); }',
        '  function choose(index){ selectedIndex = index; options.forEach(function(option, i){ option.setAttribute("aria-selected", i === index ? "true" : "false"); }); var value = options[index].textContent.trim(); valueLabel.textContent = value; status.textContent = "当前：" + value; close(true); }',
        '  trigger.addEventListener("click", function(){ if (listbox.hidden) open(true); else close(true); });',
        '  trigger.addEventListener("keydown", function(event){ if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); if (listbox.hidden) open(true); } else if (event.key === "Escape") { close(true); } });',
        '  options.forEach(function(option, index){ option.addEventListener("click", function(){ choose(index); }); option.addEventListener("keydown", function(event){ var next = null; if (event.key === "ArrowDown") next = Math.min(options.length - 1, index + 1); else if (event.key === "ArrowUp") next = Math.max(0, index - 1); else if (event.key === "Home") next = 0; else if (event.key === "End") next = options.length - 1; else if (event.key === "Enter" || event.key === " ") { event.preventDefault(); choose(index); return; } else if (event.key === "Escape") { event.preventDefault(); close(true); return; } if (next !== null) { event.preventDefault(); options[next].focus(); } }); });',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'removable-chips', name: '可删除标签 Chips', category: 'structure',
    summary: '可添加、可移除的兴趣标签，带最多 5 项限制与实时摘要。',
    interactions: ['初始 3 项兴趣，点击 × 移除', '推荐词可添加，已添加或达到 5 项时禁用', '摘要始终按当前选择顺序更新'],
    a11y: ['标签删除按钮带“移除兴趣：X”可访问名称', '推荐按钮原生 button + disabled', '摘要 role=status aria-live=polite'],
    tags: ['chips', 'tags', 'removable', 'add', 'limit'],
    markup() {
      return `<div class="kit-stack">
        <span class="field-label" id="kit-chips-label">已选兴趣</span>
        <div class="kit-chip-box" id="kit-chip-box" role="group" aria-labelledby="kit-chips-label"></div>
        <p id="kit-chips-status" class="caption" role="status" aria-live="polite"></p>
        <div class="chip-row" aria-label="推荐添加">
          <button type="button" class="chip" data-kit-add-chip="摄影">+ 摄影</button>
          <button type="button" class="chip" data-kit-add-chip="旅行">+ 旅行</button>
          <button type="button" class="chip" data-kit-add-chip="音乐">+ 音乐</button>
        </div>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  function byId(id){ return document.getElementById(id); }',
        '  var selected = ["咖啡", "烘焙", "器物"]; var max = 5; var box = byId("kit-chip-box"); var status = byId("kit-chips-status"); var addButtons = Array.prototype.slice.call(document.querySelectorAll("[data-kit-add-chip]"));',
        '  function render(){ box.innerHTML = ""; selected.forEach(function(value){ var button = document.createElement("button"); button.type = "button"; button.className = "chip kit-removable-chip"; button.setAttribute("data-chip-value", value); button.setAttribute("aria-label", "移除兴趣：" + value); var label = document.createElement("span"); label.textContent = value; var cross = document.createElement("span"); cross.className = "kit-chip-x"; cross.setAttribute("aria-hidden", "true"); cross.textContent = "×"; button.appendChild(label); button.appendChild(cross); box.appendChild(button); }); status.textContent = "已选 " + selected.length + " 项：" + (selected.length ? selected.join("、") : "暂无"); addButtons.forEach(function(button){ var value = button.getAttribute("data-kit-add-chip"); button.disabled = selected.indexOf(value) !== -1 || selected.length >= max; }); }',
        '  box.addEventListener("click", function(event){ var button = event.target.closest("[data-chip-value]"); if (!button) return; var value = button.getAttribute("data-chip-value"); selected = selected.filter(function(entry){ return entry !== value; }); render(); });',
        '  addButtons.forEach(function(button){ button.addEventListener("click", function(){ var value = button.getAttribute("data-kit-add-chip"); if (selected.indexOf(value) === -1 && selected.length < max) { selected.push(value); render(); } }); });',
        '  render();',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'swipe-actions', name: '滑动操作 SwipeActions', category: 'structure',
    summary: '向左拖动列表行露出归档与删除；键盘与读屏可通过“更多操作”按钮等价完成。',
    interactions: ['在行上向左拖过阈值 64px 后吸附展开操作', '向右拖回、点击操作或按 Esc 关闭', '键盘可点击“更多操作”打开并聚焦归档；操作后显示状态'],
    a11y: ['不是仅有滑动手势：原生“更多操作”按钮提供键盘/读屏替代入口', '关闭时操作按钮 tabindex=-1 且 aria-hidden=true，不进入 Tab 顺序', '展开时操作按钮可达，Esc 可关闭并回焦“更多操作”'],
    tags: ['swipe', 'gesture', 'pointer', 'actions', 'keyboard', 'fallback'],
    markup() {
      return `<div class="kit-stack">
        <p class="caption">在行上向左拖动，或用键盘点击“更多操作”展开归档与删除。</p>
        <div class="kit-swipe-shell" id="kit-swipe-shell">
          <div class="kit-swipe-actions" id="kit-swipe-actions" aria-hidden="true">
            <button type="button" class="kit-swipe-btn kit-swipe-archive" id="kit-swipe-archive" tabindex="-1">归档</button>
            <button type="button" class="kit-swipe-btn kit-swipe-delete" id="kit-swipe-delete" tabindex="-1">删除</button>
          </div>
          <div class="kit-swipe-content" id="kit-swipe-content" data-open="false">
            <div class="kit-swipe-copy"><strong>桂花拿铁 · 草稿</strong><span class="caption">上次编辑：昨天 21:14</span></div>
            <button type="button" id="kit-swipe-more" class="btn btn-secondary btn-sm" aria-label="更多操作：桂花拿铁草稿">更多操作</button>
          </div>
        </div>
        <p id="kit-swipe-status" class="notice" role="status" aria-live="polite" hidden></p>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  function byId(id){ return document.getElementById(id); }',
        '  var content = byId("kit-swipe-content"); var actions = byId("kit-swipe-actions"); var archive = byId("kit-swipe-archive"); var remove = byId("kit-swipe-delete"); var more = byId("kit-swipe-more"); var status = byId("kit-swipe-status");',
        '  var open = false; var startX = null; var startY = null; var dragging = false; var lastX = 0;',
        '  function setOpen(next, moveFocus){ open = next; content.setAttribute("data-open", next ? "true" : "false"); actions.setAttribute("aria-hidden", next ? "false" : "true"); [archive, remove].forEach(function(button){ button.tabIndex = next ? 0 : -1; }); if (moveFocus) { if (next) archive.focus(); else more.focus(); } }',
        '  function finish(text){ setOpen(false, false); status.textContent = text; status.hidden = false; more.focus(); }',
        '  more.addEventListener("click", function(){ setOpen(!open, true); });',
        '  archive.addEventListener("click", function(){ finish("已归档：桂花拿铁草稿（本地演示）。"); });',
        '  remove.addEventListener("click", function(){ finish("已删除：桂花拿铁草稿（本地演示，刷新可恢复）。"); });',
        '  content.addEventListener("pointerdown", function(event){ if (event.pointerType === "mouse" && event.button !== 0) return; startX = event.clientX; startY = event.clientY; dragging = false; lastX = open ? -132 : 0; try { content.setPointerCapture(event.pointerId); } catch (error) {} });',
        '  content.addEventListener("pointermove", function(event){ if (startX === null) return; var dx = event.clientX - startX; var dy = event.clientY - startY; if (!dragging) { if (Math.abs(dx) < 8) return; if (Math.abs(dy) > Math.abs(dx)) { startX = null; return; } dragging = true; content.style.transition = "none"; } var base = open ? -132 : 0; lastX = Math.max(-132, Math.min(0, base + dx)); content.style.transform = "translateX(" + lastX + "px)"; });',
        '  function endDrag(){ if (startX === null) return; var wasDragging = dragging; startX = null; dragging = false; content.style.transition = ""; content.style.transform = ""; if (wasDragging) setOpen(lastX < -64, false); }',
        '  content.addEventListener("pointerup", endDrag); content.addEventListener("pointercancel", endDrag);',
        '  document.addEventListener("keydown", function(event){ if (event.key === "Escape" && open) { event.preventDefault(); setOpen(false, true); } });',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'pull-refresh', name: '下拉刷新 PullToRefresh', category: 'gesture',
    summary: '在列表顶部下拉超过阈值后松手刷新：带阻力位移、松开/刷新文案、加载动画与按钮替代入口。',
    interactions: ['在列表内容上向下拖动超过 64px 后松手触发刷新', '刷新约 900ms 后更新“更新于 刚刚”并显示状态消息', '短拖回弹不触发刷新；“按钮刷新”提供键盘/读屏等价入口'],
    a11y: ['下拉 / 松开刷新 / 正在刷新文字实时可见，不依赖颜色或动画', '刷新区 aria-busy 同步，刷新结果用 role=status 播报', '“按钮刷新”是原生 button，键盘与读屏不必执行拖拽'],
    tags: ['gesture', 'pull', 'refresh', 'pointer', 'drag', 'loading'],
    markup() {
      return `<div class="kit-stack">
        <div class="kit-refresh-shell" id="kit-refresh-shell" aria-busy="false">
          <div class="kit-refresh-indicator" id="kit-refresh-indicator" aria-live="polite"><span class="spinner" id="kit-refresh-spinner" aria-hidden="true" hidden></span><span id="kit-refresh-label">下拉刷新</span></div>
          <div class="kit-refresh-surface" id="kit-refresh-surface">
            <div class="kit-refresh-content">
              <div class="row between"><strong>今日灵感</strong><span class="caption" id="kit-refresh-time">更新于 18:12</span></div>
              <p class="caption">向下拖动列表，松手刷新；阈值 64px。</p>
              <ul class="kit-refresh-list"><li>桂花拿铁新到店</li><li>本周精选 · 城市小店</li><li>手作陶杯限量上架</li></ul>
            </div>
          </div>
        </div>
        <div class="kit-row"><button type="button" id="kit-refresh-button" class="btn btn-secondary">按钮刷新</button><span class="caption">无手势替代入口</span></div>
        <p id="kit-refresh-status" class="notice" role="status" aria-live="polite" hidden></p>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  function byId(id){ return document.getElementById(id); }',
        '  var shell = byId("kit-refresh-shell"); var surface = byId("kit-refresh-surface"); var label = byId("kit-refresh-label"); var spinner = byId("kit-refresh-spinner"); var time = byId("kit-refresh-time"); var status = byId("kit-refresh-status"); var button = byId("kit-refresh-button");',
        '  var startX = null; var startY = null; var dragging = false; var distance = 0; var refreshing = false; var threshold = 64; var hold = 56;',
        '  function refresh(){ if (refreshing) return; refreshing = true; button.disabled = true; surface.style.transition = ""; surface.style.transform = "translateY(" + hold + "px)"; spinner.hidden = false; label.textContent = "正在刷新…"; shell.setAttribute("aria-busy", "true"); status.hidden = true; window.setTimeout(function(){ refreshing = false; button.disabled = false; surface.style.transform = "translateY(0)"; spinner.hidden = true; label.textContent = "下拉刷新"; shell.setAttribute("aria-busy", "false"); time.textContent = "更新于 刚刚"; status.textContent = "已刷新，内容更新于刚刚（本地演示）。"; status.hidden = false; }, 900); }',
        '  surface.addEventListener("pointerdown", function(event){ if (refreshing) return; if (event.pointerType === "mouse" && event.button !== 0) return; startX = event.clientX; startY = event.clientY; dragging = false; distance = 0; try { surface.setPointerCapture(event.pointerId); } catch (error) {} });',
        '  surface.addEventListener("pointermove", function(event){ if (startX === null || refreshing) return; var dy = event.clientY - startY; var dx = event.clientX - startX; if (!dragging) { if (dy <= 0 || Math.abs(dx) > Math.abs(dy)) { if (dy < 0) startX = null; return; } if (dy < 8) return; dragging = true; surface.style.transition = "none"; } distance = Math.min(100, dy * 0.8); surface.style.transform = "translateY(" + distance + "px)"; label.textContent = distance >= threshold ? "松开刷新" : "下拉刷新"; });',
        '  function endDrag(){ if (startX === null) return; var wasDragging = dragging; startX = null; dragging = false; if (!wasDragging) return; if (distance >= threshold && !refreshing) { refresh(); } else { surface.style.transition = ""; surface.style.transform = "translateY(0)"; label.textContent = "下拉刷新"; } }',
        '  surface.addEventListener("pointerup", endDrag); surface.addEventListener("pointercancel", endDrag);',
        '  button.addEventListener("click", refresh);',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'drag-sort', name: '拖拽排序 DragSort', category: 'gesture',
    summary: '按住握柄上下拖动重新排序列表；每个握柄还提供可见的“上移/下移”按钮与焦点管理。',
    interactions: ['按住右侧握柄拖动并松手，按落点插入到对应位置', '列表序号与当前顺序状态实时重排', '上移/下移按钮可完成同样排序；边界按钮禁用并转移焦点'],
    a11y: ['排序不依赖拖拽：每个条目都有上移、下移原生按钮', '握柄为原生 button，带“拖动排序：名称”与 aria-pressed 状态', '顺序变化通过 role=status 文字播报；按钮达到边界时自动禁用并转移焦点'],
    tags: ['gesture', 'drag', 'sort', 'pointer', 'reorder', 'keyboard'],
    markup() {
      const items = [
        ['latte', '桂花拿铁', '热饮 · 28 元'],
        ['croissant', '海盐可颂', '烘焙 · 16 元'],
        ['coldbrew', '青柠冷萃', '冰饮 · 26 元'],
        ['mug', '手作陶杯', '器物 · 88 元'],
      ]
      const grip = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.8"></circle><circle cx="15" cy="6" r="1.8"></circle><circle cx="9" cy="12" r="1.8"></circle><circle cx="15" cy="12" r="1.8"></circle><circle cx="9" cy="18" r="1.8"></circle><circle cx="15" cy="18" r="1.8"></circle></svg>'
      const rows = items.map(([id, name, meta], index) => `<li class="kit-drag-item" data-drag-id="${id}" data-label="${name}">
          <div class="kit-drag-main">
            <span class="kit-drag-order" aria-hidden="true">${index + 1}</span>
            <span class="kit-drag-copy"><strong>${name}</strong><span class="caption">${meta}</span></span>
            <button type="button" class="kit-drag-handle" data-drag-handle aria-label="拖动排序：${name}" aria-pressed="false">${grip}</button>
          </div>
          <div class="kit-drag-moves" role="group" aria-label="${name}排序按钮">
            <button type="button" class="kit-move-btn" data-move="up" aria-label="上移：${name}">上移</button>
            <button type="button" class="kit-move-btn" data-move="down" aria-label="下移：${name}">下移</button>
          </div>
        </li>`).join('\n        ')
      return `<div class="kit-stack">
        <p class="caption" id="kit-drag-help">按住右侧握柄上下拖动排序；键盘或读屏可直接使用每项的“上移/下移”按钮。</p>
        <ol class="kit-drag-list" id="kit-drag-list" aria-label="灵感排序">${rows}</ol>
        <p id="kit-drag-status" class="caption" role="status" aria-live="polite">当前顺序：桂花拿铁 → 海盐可颂 → 青柠冷萃 → 手作陶杯</p>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  function byId(id){ return document.getElementById(id); }',
        '  var list = byId("kit-drag-list"); var status = byId("kit-drag-status"); var dragState = null;',
        '  function items(){ return Array.prototype.slice.call(list.querySelectorAll(".kit-drag-item")); }',
        '  function update(){ var current = items(); current.forEach(function(item, index){ item.querySelector(".kit-drag-order").textContent = String(index + 1); var buttons = item.querySelectorAll("[data-move]"); buttons[0].disabled = index === 0; buttons[1].disabled = index === current.length - 1; }); status.textContent = "当前顺序：" + current.map(function(item){ return item.getAttribute("data-label"); }).join(" → "); }',
        '  function move(item, direction){ var current = items(); var index = current.indexOf(item); var target = index + direction; if (target < 0 || target >= current.length) return; var sibling = current[target]; if (direction < 0) list.insertBefore(item, sibling); else list.insertBefore(sibling, item); update(); var buttons = item.querySelectorAll("[data-move]"); var wanted = direction < 0 ? buttons[0] : buttons[1]; if (wanted && !wanted.disabled) wanted.focus(); else { var other = direction < 0 ? buttons[1] : buttons[0]; if (other && !other.disabled) other.focus(); } }',
        '  list.addEventListener("click", function(event){ var button = event.target.closest("[data-move]"); if (!button) return; var item = button.closest(".kit-drag-item"); var buttons = item.querySelectorAll("[data-move]"); move(item, button === buttons[0] ? -1 : 1); });',
        '  list.querySelectorAll("[data-drag-handle]").forEach(function(handle){',
        '    handle.addEventListener("pointerdown", function(event){ if (event.pointerType === "mouse" && event.button !== 0) return; var item = handle.closest(".kit-drag-item"); dragState = { item: item, handle: handle, startY: event.clientY, moved: 0 }; item.classList.add("is-dragging"); handle.setAttribute("aria-pressed", "true"); try { handle.setPointerCapture(event.pointerId); } catch (error) {} event.preventDefault(); });',
        '    handle.addEventListener("pointermove", function(event){ if (!dragState || dragState.handle !== handle) return; var dy = event.clientY - dragState.startY; dragState.moved = Math.abs(dy); dragState.item.style.transform = "translateY(" + dy + "px)"; });',
        '    function finish(event){ if (!dragState || dragState.handle !== handle) return; var state = dragState; dragState = null; state.item.classList.remove("is-dragging"); state.item.style.transform = ""; handle.setAttribute("aria-pressed", "false"); if (state.moved >= 8 && event.type === "pointerup") { var others = items().filter(function(entry){ return entry !== state.item; }); var before = others.filter(function(entry){ var rect = entry.getBoundingClientRect(); return rect.top + rect.height / 2 < event.clientY; }); var reference = others[before.length] || null; if (reference) list.insertBefore(state.item, reference); else list.appendChild(state.item); update(); } }',
        '    handle.addEventListener("pointerup", finish); handle.addEventListener("pointercancel", finish);',
        '  });',
        '  update();',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'swipe-dismiss', name: '滑动关闭 SwipeDismiss', category: 'gesture',
    summary: '把通知卡片向左或向右滑走即可关闭，低于阈值会回弹；关闭按钮与恢复按钮提供无手势路径。',
    interactions: ['水平滑动超过 80px 关闭卡片并显示恢复按钮', '滑动力度不足时回弹并保持卡片可见', '关闭按钮可直接关闭，恢复按钮可重新体验'],
    a11y: ['关闭与恢复均为原生按钮，不要求用户发现滑动手势', '状态消息 role=status 说明向左/向右滑动或按钮关闭', '拖动中位移与透明度变化之外，关闭后卡片从可访问树隐藏'],
    tags: ['gesture', 'swipe', 'dismiss', 'pointer', 'restore', 'toast'],
    markup() {
      const icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z"></path></svg>'
      return `<div class="kit-stack">
        <p class="caption">向左或向右滑动超过 80px 关闭提示，也可点“关闭”按钮。</p>
        <div class="kit-dismiss-slot" id="kit-dismiss-slot">
          <div class="kit-dismiss-card" id="kit-dismiss-card" data-dismissed="false">
            <span class="kit-dismiss-icon" aria-hidden="true">${icon}</span>
            <div class="grow"><strong>新版本已准备好</strong><span class="caption">下一次启动时生效，本次不会打断你。</span></div>
            <button type="button" id="kit-dismiss-close" class="btn-link inline-action">关闭</button>
          </div>
        </div>
        <div class="kit-row"><button type="button" id="kit-dismiss-restore" class="btn btn-secondary" hidden>恢复提示卡片</button></div>
        <p id="kit-dismiss-status" class="notice" role="status" aria-live="polite" hidden></p>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  function byId(id){ return document.getElementById(id); }',
        '  var card = byId("kit-dismiss-card"); var close = byId("kit-dismiss-close"); var restore = byId("kit-dismiss-restore"); var status = byId("kit-dismiss-status");',
        '  var startX = null; var startY = null; var dx = 0; var dragging = false;',
        '  function hide(text){ card.style.transition = ""; card.style.transform = "translateX(" + (dx >= 0 ? 340 : -340) + "px)"; card.style.opacity = "0"; status.textContent = text; status.hidden = false; restore.hidden = false; window.setTimeout(function(){ card.hidden = true; card.style.transition = ""; card.style.transform = ""; card.style.opacity = ""; }, 170); }',
        '  close.addEventListener("click", function(){ dx = 1; hide("已关闭提示（按钮）。可恢复卡片再次体验。"); });',
        '  restore.addEventListener("click", function(){ card.hidden = false; card.style.transition = ""; card.style.transform = ""; card.style.opacity = ""; restore.hidden = true; status.hidden = true; card.setAttribute("data-dismissed", "false"); close.focus(); });',
        '  card.addEventListener("pointerdown", function(event){ if (event.target.closest("button")) return; if (event.pointerType === "mouse" && event.button !== 0) return; startX = event.clientX; startY = event.clientY; dx = 0; dragging = false; try { card.setPointerCapture(event.pointerId); } catch (error) {} });',
        '  card.addEventListener("pointermove", function(event){ if (startX === null) return; var moveX = event.clientX - startX; var moveY = event.clientY - startY; if (!dragging) { if (Math.abs(moveX) < 8) return; if (Math.abs(moveY) > Math.abs(moveX)) { startX = null; return; } dragging = true; card.style.transition = "none"; } dx = moveX; card.style.transform = "translateX(" + dx + "px)"; card.style.opacity = String(Math.max(0.35, 1 - Math.abs(dx) / 260)); });',
        '  function endDrag(event){ if (startX === null) return; var wasDragging = dragging; startX = null; dragging = false; if (!wasDragging) return; if (Math.abs(dx) >= 80 && event.type === "pointerup") { card.setAttribute("data-dismissed", "true"); hide(dx < 0 ? "已关闭提示（向左滑动）。可恢复卡片再次体验。" : "已关闭提示（向右滑动）。可恢复卡片再次体验。"); } else { card.style.transition = ""; card.style.transform = "translateX(0)"; card.style.opacity = "1"; dx = 0; } }',
        '  card.addEventListener("pointerup", endDrag); card.addEventListener("pointercancel", endDrag);',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'long-press-menu', name: '长按菜单 LongPressMenu', category: 'gesture',
    summary: '在卡片上按住约 0.65 秒打开管理菜单，提前松手或移动会取消；“更多操作”按钮提供键盘与读屏入口。',
    interactions: ['在卡片上按住约 650ms 触发上下文管理菜单', '短按、提前松手或移动超过 10px 会取消触发', '“更多操作”按钮可直接打开同一菜单；选择后反馈，Esc 关闭为取消'],
    a11y: ['手势不是唯一入口：可见的“更多操作”按钮打开同一原生 dialog', '原生 showModal 提供焦点陷阱；关闭后焦点回到“更多操作”', '菜单项与取消均为原生 button，状态用 role=status 播报'],
    tags: ['gesture', 'longpress', 'context-menu', 'pointer', 'press', 'dialog'],
    markup() {
      const icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"></path><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"></path></svg>'
      return `<div class="kit-stack">
        <p class="caption" id="kit-longpress-help">在卡片上按住约 0.65 秒打开上下文菜单；短按或移动会取消。也可用“更多操作”按钮。</p>
        <div class="kit-longpress-card" id="kit-longpress-card" role="group" aria-labelledby="kit-longpress-label" aria-describedby="kit-longpress-help">
          <span class="kit-longpress-art" aria-hidden="true">${icon}</span>
          <div class="grow"><strong id="kit-longpress-label">春日城市漫步清单</strong><span class="caption">12 个收藏地点 · 长按管理</span></div>
          <button type="button" id="kit-longpress-more" class="btn btn-secondary btn-sm" aria-haspopup="dialog">更多操作</button>
        </div>
        <p id="kit-longpress-status" class="notice" role="status" aria-live="polite" hidden></p>
        <dialog id="kit-longpress-dialog" class="kit-dialog" aria-labelledby="kit-longpress-title">
          <h3 id="kit-longpress-title">管理这条清单</h3>
          <p class="lead">长按已触发。选择一项操作（本地演示）。</p>
          <div class="kit-action-list">
            <button type="button" class="kit-action-btn" data-kit-longpress-action="置顶清单">置顶清单</button>
            <button type="button" class="kit-action-btn" data-kit-longpress-action="复制清单链接">复制清单链接</button>
            <button type="button" class="kit-action-btn" data-kit-longpress-action="删除清单">删除清单</button>
          </div>
          <button type="button" id="kit-longpress-cancel" class="btn btn-secondary btn-block">取消</button>
        </dialog>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  function byId(id){ return document.getElementById(id); }',
        '  var card = byId("kit-longpress-card"); var more = byId("kit-longpress-more"); var dialog = byId("kit-longpress-dialog"); var status = byId("kit-longpress-status");',
        '  var timer = null; var startX = null; var startY = null; var pressing = false;',
        '  function cancelPress(){ if (timer) { window.clearTimeout(timer); timer = null; } card.classList.remove("is-pressing"); pressing = false; }',
        '  function openDialog(){ cancelPress(); if (!dialog.open) dialog.showModal(); }',
        '  card.addEventListener("pointerdown", function(event){ if (event.target.closest("button")) return; if (event.pointerType === "mouse" && event.button !== 0) return; cancelPress(); startX = event.clientX; startY = event.clientY; pressing = true; card.classList.add("is-pressing"); timer = window.setTimeout(function(){ timer = null; openDialog(); }, 650); });',
        '  card.addEventListener("pointermove", function(event){ if (!pressing) return; if (Math.hypot(event.clientX - startX, event.clientY - startY) > 10) cancelPress(); });',
        '  ["pointerup", "pointercancel", "pointerleave"].forEach(function(name){ card.addEventListener(name, function(){ if (pressing) cancelPress(); }); });',
        '  card.addEventListener("contextmenu", function(event){ event.preventDefault(); });',
        '  more.addEventListener("click", openDialog);',
        '  document.querySelectorAll("[data-kit-longpress-action]").forEach(function(button){ button.addEventListener("click", function(){ dialog.close(button.getAttribute("data-kit-longpress-action")); }); });',
        '  byId("kit-longpress-cancel").addEventListener("click", function(){ dialog.close(""); });',
        '  dialog.addEventListener("close", function(){ if (dialog.returnValue) { status.textContent = "已选择：" + dialog.returnValue + "（本地演示）。"; } else { status.textContent = "已取消，清单保持不变。"; } status.hidden = false; more.focus(); });',
        '})();',
      ].join('\n')
    },
  },
  {
    id: 'double-tap-zoom', name: '双击放大 DoubleTapZoom', category: 'gesture',
    summary: '连续轻点图片两次放大到轻点处，再次双击恢复；显式的放大/恢复按钮支持键盘与读屏。',
    interactions: ['在图片上 320ms 内连续轻点两次切换到 1.8× 放大，再次双击恢复', '以双击位置为 transform-origin，附近轻点也能识别', '“放大图片 / 恢复 1.0×”按钮用 aria-pressed 表达状态并可键盘操作'],
    a11y: ['显式切换按钮提供等价入口，aria-pressed 与按钮文字同步', '当前倍率与提示通过 role=status 实时更新', '不依赖手势；角色为 img 的插画有可访问名称，触控区域 220px 高'],
    tags: ['gesture', 'doubletap', 'zoom', 'pointer', 'image', 'toggle'],
    markup() {
      const cup = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Z"></path><path d="M16 9h2a3 3 0 0 1 0 6h-2M8 4v2M12 4v2"></path><circle cx="9" cy="12" r="1.4" fill="currentColor"></circle></svg>'
      return `<div class="kit-stack">
        <p class="caption" id="kit-zoom-help">在图片上连续轻点两次放大到轻点处，再次双击恢复；也可用下方按钮。</p>
        <div class="kit-zoom-viewport" id="kit-zoom-viewport" aria-describedby="kit-zoom-help">
          <div class="kit-zoom-media" id="kit-zoom-media" data-zoomed="false" role="img" aria-label="桂花拿铁产品插画，可双击放大">${cup}</div>
        </div>
        <div class="row between">
          <span id="kit-zoom-state" class="caption" role="status" aria-live="polite">1.0× · 双击图片放大</span>
          <button type="button" id="kit-zoom-toggle" class="btn btn-secondary btn-sm" aria-pressed="false">放大图片</button>
        </div>
      </div>`
    },
    script() {
      return [
        '(function(){',
        '  function byId(id){ return document.getElementById(id); }',
        '  var viewport = byId("kit-zoom-viewport"); var media = byId("kit-zoom-media"); var state = byId("kit-zoom-state"); var toggle = byId("kit-zoom-toggle");',
        '  var lastTap = 0; var lastX = 0; var lastY = 0;',
        '  function apply(zoom, x, y){ media.setAttribute("data-zoomed", zoom ? "true" : "false"); if (zoom) { media.style.transform = "scale(1.8)"; media.style.transformOrigin = x + "% " + y + "%"; state.textContent = "1.8× · 再次双击恢复"; toggle.setAttribute("aria-pressed", "true"); toggle.textContent = "恢复 1.0×"; } else { media.style.transform = "scale(1)"; media.style.transformOrigin = "50% 50%"; state.textContent = "1.0× · 双击图片放大"; toggle.setAttribute("aria-pressed", "false"); toggle.textContent = "放大图片"; } }',
        '  function toggleAt(x, y){ apply(media.getAttribute("data-zoomed") !== "true", x, y); }',
        '  viewport.addEventListener("pointerup", function(event){ if (event.pointerType === "mouse" && event.button !== 0) return; var now = Date.now(); var dx = event.clientX - lastX; var dy = event.clientY - lastY; if (now - lastTap <= 320 && Math.abs(dx) <= 30 && Math.abs(dy) <= 30) { var rect = viewport.getBoundingClientRect(); var x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100)); var y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100)); lastTap = 0; toggleAt(x, y); } else { lastTap = now; lastX = event.clientX; lastY = event.clientY; } });',
        '  toggle.addEventListener("click", function(){ toggleAt(50, 50); });',
        '})();',
      ].join('\n')
    },
  },
]

export const MOBILE_KIT_COMPONENTS = DEFS.map((definition, index) => ({
  id: definition.id,
  name: definition.name,
  category: definition.category,
  categoryLabel: CATEGORY_LABELS[definition.category],
  order: index + 1,
  summary: definition.summary,
  interactions: definition.interactions.slice(),
  a11y: definition.a11y.slice(),
  tags: definition.tags.slice(),
  platforms: ['ios', 'android', 'harmonyos'],
}))
const DEF_BY_ID = new Map(DEFS.map((definition) => [definition.id, definition]))

export function listMobileKitComponents(filter = {}) {
  const options = filter !== null && typeof filter === 'object' ? filter : {}
  const category = typeof options.category === 'string' ? options.category.trim().toLowerCase() : ''
  const query = typeof options.query === 'string' ? options.query.trim().toLowerCase() : ''
  if (category !== '' && CATEGORY_LABELS[category] === undefined) {
    return { ok: false, error: '未知组件分类：' + category, available: MOBILE_KIT_CATEGORIES.map((entry) => entry.id) }
  }
  const items = MOBILE_KIT_COMPONENTS.filter((item) => {
    if (category !== '' && item.category !== category) return false
    if (query === '') return true
    return [item.id, item.name, item.categoryLabel, item.summary, item.tags.join(' '), item.interactions.join(' ')].join(' ').toLowerCase().includes(query)
  })
  return {
    ok: true,
    count: items.length,
    total: MOBILE_KIT_COMPONENTS.length,
    categories: MOBILE_KIT_CATEGORIES.map((entry) => ({ ...entry, count: MOBILE_KIT_COMPONENTS.filter((item) => item.category === entry.id).length })),
    components: items.map((item) => ({ ...item, interactions: item.interactions.slice(), a11y: item.a11y.slice(), tags: item.tags.slice(), platforms: item.platforms.slice() })),
  }
}

export function getMobileKitComponent(componentId) {
  if (typeof componentId !== 'string') return undefined
  const normalized = componentId.trim().toLowerCase()
  const meta = MOBILE_KIT_COMPONENTS.find((item) => item.id === normalized)
  if (meta === undefined) return undefined
  return { ...meta, interactions: meta.interactions.slice(), a11y: meta.a11y.slice(), tags: meta.tags.slice(), platforms: meta.platforms.slice() }
}

function platformLabel(platformId) {
  return platformId === 'ios' ? 'iOS' : platformId === 'android' ? 'Android' : 'HarmonyOS'
}

function byteLength(text) { return new TextEncoder().encode(text).length }

export function createMobileKitGallery(bundle, options = {}) {
  if (bundle === null || typeof bundle !== 'object' || bundle.ok !== true || typeof bundle.platformId !== 'string') return { ok: false, error: 'kit 需要 buildMobileTokens 返回的有效令牌包。' }
  const platformId = bundle.platformId
  const meta = platformLabel(platformId)
  const filterButtons = [{ id: 'all', label: '全部' }, ...MOBILE_KIT_CATEGORIES].map((category) => `<button type="button" class="chip kit-filter" data-kit-filter="${category.id}" aria-pressed="${category.id === 'all' ? 'true' : 'false'}">${category.label}</button>`).join('\n          ')
  const sections = MOBILE_KIT_CATEGORIES.map((category) => {
    const definitions = DEFS.filter((definition) => definition.category === category.id)
    const cards = definitions.map((definition) => {
      const index = MOBILE_KIT_COMPONENTS.findIndex((item) => item.id === definition.id)
      const info = MOBILE_KIT_COMPONENTS[index]
      return `<article class="kit-card card" data-kit-card data-component-id="${definition.id}" data-category="${definition.category}" aria-labelledby="kit-title-${definition.id}">
          <div class="kit-card-head">
            <span class="tag-pill">${String(info.order).padStart(2, '0')} · ${category.label}</span>
            <h2 id="kit-title-${definition.id}">${info.name}</h2>
            <p class="caption">${info.summary}</p>
          </div>
          <div class="kit-demo">${definition.markup(platformId, bundle)}</div>
        </article>`
    }).join('\n        ')
    return `<section class="kit-group" data-kit-group="${category.id}" aria-labelledby="kit-cat-${category.id}">
        <div class="kit-group-head"><h2 id="kit-cat-${category.id}">${category.label}</h2><span class="caption">${definitions.length} 个模块</span></div>
        ${cards}
      </section>`
  }).join('\n      ')
  const markup = `<div class="app" data-platform="${platformId}">
  <header class="topbar">
    <div class="brandmark"><span class="mark" aria-hidden="true">D</span><span>Design Hub · 部件库</span></div>
    ${themeToggleMarkup()}
  </header>
  <main class="app-scroll" id="kit-main">
    <div class="screen kit-screen stack-lg">
      <div class="hero">
        <p class="eyebrow">MOBILE KIT · ${meta} · ${DEFS.length} 个交互模块</p>
        <h1>交互部件库</h1>
        <p class="lead">点选、输入或拖动，体验可复用的零部件与不同交互方式。所有状态都由当前平台令牌驱动。</p>
      </div>
      <div class="chip-row" role="group" aria-label="按类别筛选模块">
        ${filterButtons}
      </div>
      <p id="kit-count" class="caption" role="status" aria-live="polite">显示 ${DEFS.length} 个模块</p>
      ${sections}
      <p class="caption">原创建模样板 · 令牌包 ${bundle.packVersion} · 每个部件均为本地演示，不访问网络、不发真实通知或支付。</p>
    </div>
  </main>
</div>`
  const moduleScripts = DEFS.map((definition) => definition.script()).join('\n')
  const galleryScript = [
    '(function(){',
    '  function byId(id){ return document.getElementById(id); }',
    '  var buttons = Array.prototype.slice.call(document.querySelectorAll(".kit-filter"));',
    '  var cards = Array.prototype.slice.call(document.querySelectorAll("[data-kit-card]"));',
    '  var groups = Array.prototype.slice.call(document.querySelectorAll("[data-kit-group]"));',
    '  function apply(category){ buttons.forEach(function(button){ button.setAttribute("aria-pressed", button.getAttribute("data-kit-filter") === category ? "true" : "false"); }); var visible = 0; var counts = {}; cards.forEach(function(card){ var show = category === "all" || card.getAttribute("data-category") === category; card.hidden = !show; if (show) { visible += 1; counts[card.getAttribute("data-category")] = (counts[card.getAttribute("data-category")] || 0) + 1; } }); groups.forEach(function(group){ var count = counts[group.getAttribute("data-kit-group")] || 0; group.hidden = count === 0; var badge = group.querySelector(".kit-group-head .caption"); if (badge) badge.textContent = count + " 个模块"; }); byId("kit-count").textContent = "显示 " + visible + " 个模块"; }',
    '  buttons.forEach(function(button){ button.addEventListener("click", function(){ apply(button.getAttribute("data-kit-filter")); }); });',
    '})();',
  ].join('\n')
  const title = '交互部件库 · ' + meta
  const html = renderMobileShell({ platformId, bundle, title, templateId: 'component-kit', markup, script: moduleScripts + '\n' + galleryScript, extraCss: KIT_CSS })
  return {
    ok: true,
    platformId,
    platformLabel: meta,
    title,
    filename: 'component-kit-' + platformId + '.html',
    packVersion: bundle.packVersion,
    componentCount: DEFS.length,
    categoryCount: MOBILE_KIT_CATEGORIES.length,
    components: MOBILE_KIT_COMPONENTS.map((item) => item.id),
    bytes: byteLength(html),
    html,
  }
}

export function createMobileComponentDemo(bundle, options = {}) {
  if (bundle === null || typeof bundle !== 'object' || bundle.ok !== true || typeof bundle.platformId !== 'string') return { ok: false, error: 'component 演示需要 buildMobileTokens 返回的有效令牌包。' }
  const componentId = typeof options.componentId === 'string' ? options.componentId.trim().toLowerCase() : ''
  const definition = DEF_BY_ID.get(componentId)
  const info = getMobileKitComponent(componentId)
  if (definition === undefined || info === undefined) return { ok: false, error: '未知交互模块：' + String(options.componentId ?? ''), available: MOBILE_KIT_COMPONENTS.map((item) => item.id) }
  const platformId = bundle.platformId
  const meta = platformLabel(platformId)
  const lists = info.interactions.map((item) => `<li>${item}</li>`).join('') + info.a11y.map((item) => `<li>无障碍：${item}</li>`).join('')
  const markup = `<div class="app" data-platform="${platformId}">
  <header class="topbar">
    <div class="brandmark"><span class="mark" aria-hidden="true">D</span><span>Design Hub · 模块演示</span></div>
    ${themeToggleMarkup()}
  </header>
  <main class="app-scroll">
    <div class="screen kit-screen stack-lg">
      <div class="hero">
        <p class="eyebrow">${info.categoryLabel} · ${String(info.order).padStart(2, '0')} / ${MOBILE_KIT_COMPONENTS.length} · ${meta}</p>
        <h1>${info.name}</h1>
        <p class="lead">${info.summary}</p>
      </div>
      <section class="card kit-card" aria-label="${info.name}交互演示">
        <div class="kit-demo">${definition.markup(platformId, bundle)}</div>
      </section>
      <section class="card stack" aria-labelledby="kit-about-title">
        <h2 id="kit-about-title">交互与无障碍</h2>
        <ul class="kit-meta-list">${lists}</ul>
      </section>
      <p class="caption">原创建模样板 · 令牌包 ${bundle.packVersion} · 本模块仅本地演示，相关数据不会离开当前页面。</p>
    </div>
  </main>
</div>`
  const title = info.name + '样板 · ' + meta
  const html = renderMobileShell({ platformId, bundle, title, templateId: 'component-demo', markup, script: definition.script() + '\n' + SHARED_THEME_NOTE, extraCss: KIT_CSS })
  return {
    ok: true,
    platformId,
    platformLabel: meta,
    componentId: info.id,
    title,
    filename: 'component-' + info.id + '-' + platformId + '.html',
    packVersion: bundle.packVersion,
    bytes: byteLength(html),
    component: info,
    html,
  }
}

// The shell already injects SHARED_SCRIPT; this empty suffix keeps script composition explicit for future additions.
const SHARED_THEME_NOTE = ''
