/**
 * DSH Plugin Design Engine — dedicated design engine + token module for
 * designing DeepSeek Harness (DSH) plugin UI and interaction.
 *
 * Values are grounded in the installed DSH 0.3.0-rc.2 desktop runtime:
 *   @deepseek-ai/dsh-client-ui-theme   src/styles/design-platform.css, base.css, focus.css, gradient-shadow-text.css, README
 *   @deepseek-ai/dsh-client-ui-primitives README (controls, overlays, focus, settings forms)
 *   @deepseek-ai/dsh-client-ui-layout  README (AppFrame, sidebar/right panel geometry, slots)
 *   @deepseek-ai/dsh-agent-preset      skills/dsh-doc references ui-plugin.md, plugin-details.md
 *
 * This module stores only token names/values and curated rules (no copied CSS
 * source, icons, fonts or proprietary UI kit assets). Adapter values are
 * explicitly marked `adapter`; all other tokens cite their local DSH source.
 */
import { SLOTS } from './catalog.js'

export const DSH_PACK_VERSION = '2026.12.1'
export const DSH_ACTIONS = ['list', 'profile', 'tokens', 'rules', 'patterns', 'audit', 'export']
export const DSH_DESIGN_SYSTEM_ID = 'dsh-plugin'
export const DSH_DESIGN_ENGINE_ID = 'dsh-plugin-engine'
export const DSH_EXPORT_TARGETS = ['css', 'json', 'dtcg']

export const DSH_REFERENCE = {
  product: 'DeepSeek Harness',
  packageName: '@deepseek-ai/dsh',
  version: '0.3.0-rc.2',
  license: 'MIT',
  repository: 'https://github.com/deepseek-ai/deepseek-harness',
  capturedAt: '2026-12-16',
  evidence: 'official-installed-source',
  note: '令牌名与值取自本机安装的 DSH 0.3.0-rc.2 主题样式；本包只摘录令牌与规则，不再分发 DSH 源样式、字体、图标或插件源码。更新 DSH 后请用 design_dsh 重新核对快照版本。',
}

export const DSH_DESIGN_ENGINE = {
  id: DSH_DESIGN_ENGINE_ID,
  systemId: DSH_DESIGN_SYSTEM_ID,
  name: 'DSH Plugin Design Engine',
  nameZh: 'DSH 插件设计引擎',
  vendor: 'DeepSeek Harness',
  version: DSH_REFERENCE.version,
  packVersion: DSH_PACK_VERSION,
  kind: 'engine',
  role: 'codegen',
  summary: '面向 DeepSeek Harness（DSH）插件 UI 与交互设计的专用设计引擎：把本机 DSH 的 --dsw-* 主题令牌、组件原语、AppFrame 布局、焦点/浮层/动效与插件生命周期规则组织成可调用、可审计、可导出的设计契约。',
  positioning: [
    '不是通用 Web 设计系统，而是 DSH 插件页/面板/设置页/弹窗/反馈态的原生设计语言与交互规范。',
    '插件应继承宿主主题而不是拥有自己的主题状态：在 CSS 中消费 --dsw-* 语义令牌，主题切换由 DSH 负责。',
    '优先复用 @deepseek-ai/dsh-client-ui-primitives 的共享控件与浮层；不复制已有控件，不引入第二套 React。',
    '产出的 UI 必须能在浅色/深色/系统主题、键盘、窄窗口与 reduced-motion 下工作，并遵守插件插槽与生命周期边界。',
  ],
  sources: [
    { package: '@deepseek-ai/dsh-client-ui-theme', files: ['src/styles/design-platform.css', 'src/styles/base.css', 'src/styles/focus.css', 'src/styles/gradient-shadow-text.css', 'README.md'], usedFor: '颜色/圆角/字体/阴影/焦点/动效令牌与主题继承规则' },
    { package: '@deepseek-ai/dsh-client-ui-primitives', files: ['README.md'], usedFor: '共享原语、控件几何、菜单/模态焦点行为、设置表单' },
    { package: '@deepseek-ai/dsh-client-ui-layout', files: ['README.md'], usedFor: 'AppFrame 布局、侧栏/右栏尺寸、槽位与窗口间距' },
    { package: '@deepseek-ai/dsh-agent-preset', files: ['skills/dsh-doc/references/ui-plugin.md', 'skills/dsh-doc/references/plugin-details.md'], usedFor: '插件接入、slot、locale、资源清理、插件详情图规范' },
  ],
}

const OFFICIAL = 'official-installed-source'
const ADAPTER = 'adapter'

function color(id, group, cssVar, label, light, dark, source = 'design-platform.css', extra = {}) {
  return { id, group, cssVar, label, light, dark, evidence: OFFICIAL, source, ...extra }
}
function scalar(id, group, cssVar, label, value, source, extra = {}) {
  return { id, group, cssVar, label, value, light: value, dark: value, evidence: OFFICIAL, source, ...extra }
}

export const DSH_COLOR_TOKENS = [
  // background / surface
  color('color.bg.base', 'background', '--dsw-alias-bg-base', '应用基础背景', '#FFFFFF', '#151517'),
  color('color.bg.surface', 'background', '--dsw-alias-bg-layer-1', '一级表面（卡片/面板）', '#FFFFFF', '#232324'),
  color('color.bg.layer-2', 'background', '--dsw-alias-bg-layer-2', '二级表面（设置卡片/浮起层）', '#FFFFFF', '#2C2C2E'),
  color('color.bg.layer-3', 'background', '--dsw-alias-bg-layer-3', '三级表面', '#FFFFFF', '#353638'),
  color('color.bg.overlay', 'background', '--dsw-alias-bg-overlay', '高对比浮层底色', '#E9ECF2', '#61666B'),
  color('color.bg.module-platform', 'background', '--dsw-alias-bg-module-platform', '模块平台/工作区底色', '#F5F6F7', '#353638'),
  color('color.bg.card', 'background', '--dsw-alias-card-fill', '卡片填充', '#FAFAFA', '#212123'),
  color('color.bg.card-hover', 'background', '--dsw-alias-card-fill-hover', '卡片悬停填充', '#F5F5F5', '#292929'),
  color('color.bg.settings-card', 'background', '--dsw-alias-settings-card-fill', '设置卡片填充（= bg-layer-2）', '#FFFFFF', '#2C2C2E', 'base.css'),
  color('color.bg.settings-stroke', 'background', '--dsw-alias-settings-card-stroke', '设置卡片描边（= border-l4）', 'rgba(0, 0, 0, 0.16)', 'rgba(255, 255, 255, 0.2)', 'base.css'),
  color('color.bg.menu-surface', 'background', '--dsw-menu-surface-fill', '菜单材质填充（配 backdrop blur）', 'rgba(252, 253, 254, 0.7)', 'rgba(48, 49, 54, 0.64)'),
  color('color.bg.menu-group-header', 'background', '--dsw-alias-menu-group-header-fill', '菜单粘性分组标题填充', 'rgba(248, 249, 250, 0.94)', 'rgba(48, 49, 54, 0.94)'),
  color('color.bg.toast', 'background', '--dsw-alias-toast-bg', 'Toast 背景', '#353638', '#43454A'),
  color('color.bg.tooltip', 'background', '--dsw-alias-tooltip-bg', 'Tooltip 背景', '#2C2C2E', '#43454A'),
  color('color.bg.hovercard', 'background', '--dsw-alias-hovercard-bg', 'HoverCard 背景（两种主题都是深色卡）', '#2C2C2E', '#2C2C2E'),
  color('color.bg.skeleton', 'background', '--dsw-alias-bg-skeleton', '骨架屏底色', 'rgba(0, 0, 0, 0.04)', 'rgba(255, 255, 255, 0.08)'),
  color('color.bg.mask-1', 'background', '--dsw-alias-bg-mask-1', '遮罩 1', 'rgba(0, 0, 0, 0.24)', 'rgba(0, 0, 0, 0.5)'),
  color('color.bg.mask-2', 'background', '--dsw-alias-bg-mask-2', '遮罩 2', 'rgba(0, 0, 0, 0.12)', 'rgba(0, 0, 0, 0.2)'),
  color('color.bg.mask-3', 'background', '--dsw-alias-bg-mask-3', '遮罩 3', 'rgba(0, 0, 0, 0.48)', 'rgba(0, 0, 0, 0.48)'),
  // borders
  color('color.border.l1', 'border', '--dsw-alias-border-l1', '最淡发丝边框', 'rgba(0, 0, 0, 0.04)', 'rgba(255, 255, 255, 0.06)'),
  color('color.border.l2', 'border', '--dsw-alias-border-l2', '标准轻边框', 'rgba(0, 0, 0, 0.1)', 'rgba(255, 255, 255, 0.12)'),
  color('color.border.l3', 'border', '--dsw-alias-border-l3', '强调边框', 'rgba(0, 0, 0, 0.12)', 'rgba(255, 255, 255, 0.16)'),
  color('color.border.l4', 'border', '--dsw-alias-border-l4', '设置卡片/浮起描边', 'rgba(0, 0, 0, 0.16)', 'rgba(255, 255, 255, 0.2)'),
  color('color.border.selected', 'border', '--dsw-alias-border-selected', '选中态边框', '#ADB2B8', '#ADB2B8'),
  color('color.border.inverted', 'border', '--dsw-alias-border-inverted', '反色边框', 'rgba(0, 0, 0, 0)', 'rgba(255, 255, 255, 0.06)'),
  // text
  color('color.text.primary', 'text', '--dsw-alias-label-primary', '主要文字', '#0F1115', '#F9FAFB'),
  color('color.text.secondary', 'text', '--dsw-alias-label-secondary', '次级文字', '#61666B', '#CFD3D6'),
  color('color.text.tertiary', 'text', '--dsw-alias-label-tertiary', '第三级文字', '#81858C', '#ADB2B8'),
  color('color.text.caption', 'text', '--dsw-alias-label-caption', '说明/弱化文字', '#ADB2B8', '#81858C'),
  color('color.text.dimmed', 'text', '--dsw-alias-label-dimmed', '极弱文字/占位', '#E1E5EE', '#43454A'),
  color('color.text.on-color', 'text', '--dsw-alias-label-on-color', '高饱和填充上的文字', '#FFFFFF', '#FFFFFF'),
  color('color.text.menu-icon', 'text', '--dsw-alias-menu-icon', '菜单图标', '#353638', '#EBEEF2'),
  color('color.text.link', 'text', '--dsw-alias-link', '链接文字/操作', '#4176E6', '#7AAAFF'),
  color('color.text.toast-action', 'text', '--dsw-alias-toast-action', 'Toast 操作文字', '#7AAAFF', '#7AAAFF'),
  color('color.text.toast-label', 'text', '--dsw-alias-toast-label', 'Toast 文字', '#FFFFFF', '#FFFFFF'),
  color('color.text.tooltip-label', 'text', '--dsw-alias-tooltip-label', 'Tooltip 文字', '#FFFFFF', '#FFFFFF'),
  // brand and accent — the critical distinction
  color('color.brand.primary', 'brand', '--dsw-alias-brand-primary', '品牌主色（中性墨色，不是蓝色）', '#0F1115', '#F9FAFB'),
  color('color.brand.text', 'brand', '--dsw-alias-brand-text', '品牌文字', '#0F1115', '#F9FAFB'),
  color('color.brand.accent', 'brand', '--dsw-alias-state-business-primary', '交互强调色/焦点蓝', '#4176E6', '#7AAAFF'),
  color('color.brand.accent-soft', 'brand', '--dsw-alias-state-business-tertiary', '强调色柔和底', '#E4EDFD', '#34415B'),
  color('color.brand.primary-new-color', 'brand', '--dsw-alias-brand-primary-new-colorprimary-new-color', '品牌蓝强调（旧兼容名）', '#4176E6', '#5686FE'),
  // buttons
  color('color.button.primary-fill', 'button', '--dsw-alias-button-primary-fill', '主按钮填充（= brand-primary）', '#0F1115', '#F9FAFB'),
  color('color.button.primary-hover', 'button', '--dsw-alias-button-primary-hover', '主按钮悬停填充', '#43454A', '#EBEEF2'),
  color('color.button.primary-dimmed', 'button', '--dsw-alias-button-primary-dimmed', '主按钮弱化填充', '#EBEEF2', '#43454A'),
  color('color.button.ghost-active-fill', 'button', '--dsw-alias-button-ghost-active-fill', 'Ghost/选中态填充', '#EBEEF2', '#43454A'),
  color('color.button.ghost-active-border', 'button', '--dsw-alias-button-ghost-active-border', 'Ghost/选中态边框', '#979DA6', '#81858C'),
  color('color.button.contrast-fill', 'button', '--dsw-alias-button-contrast-fill', '对比按钮填充', '#61666B', '#F9FAFB'),
  color('color.button.elevated-fill', 'button', '--dsw-alias-button-elevated-fill', '浮起面按钮填充', '#FFFFFF', '#43454A'),
  color('color.button.floating-fill', 'button', '--dsw-alias-button-floating-fill', '浮动按钮填充', '#FFFFFF', '#2C2C2E'),
  color('color.button.floating-hover', 'button', '--dsw-alias-button-floating-hover', '浮动按钮悬停', '#F1F3F5', '#353638'),
  color('color.button.info-fill', 'button', '--dsw-alias-button-info-fill', '信息/强调按钮填充', '#4176E6', '#7AAAFF'),
  color('color.button.info-hover', 'button', '--dsw-alias-button-info-hover', '信息/强调按钮悬停', '#7AAAFF', '#4176E6'),
  // interactive
  color('color.interactive.hover', 'interactive', '--dsw-alias-interactive-bg-hover', '行/可交互项悬停底色', 'rgba(38, 49, 72, 0.06)', 'rgba(255, 255, 255, 0.08)'),
  color('color.interactive.active', 'interactive', '--dsw-alias-interactive-bg-active', '行/可交互项按下底色', 'rgba(38, 49, 72, 0.1)', 'rgba(255, 255, 255, 0.14)'),
  color('color.interactive.hover-solid', 'interactive', '--dsw-alias-interactive-bg-hover-solid', '实色悬停底', '#F1F3F5', '#353638'),
  color('color.interactive.hover-accent', 'interactive', '--dsw-alias-interactive-bg-hover-accent', '强调悬停底', 'rgba(38, 49, 72, 0.14)', 'rgba(255, 255, 255, 0.24)'),
  color('color.interactive.hover-danger', 'interactive', '--dsw-alias-interactive-bg-hover-danger', '危险悬停底', 'rgba(236, 19, 19, 0.05)', 'rgba(242, 90, 90, 0.15)'),
  // status
  color('color.status.success', 'status', '--dsw-alias-state-success-primary', '成功状态', '#22C55E', '#22C55E'),
  color('color.status.success-secondary', 'status', '--dsw-alias-state-success-secondary', '成功辅助色', '#4ED17E', '#4ED17E'),
  color('color.status.success-soft', 'status', '--dsw-alias-state-success-tertiary', '成功柔和底', '#E6FAED', '#233C2C'),
  color('color.status.warn', 'status', '--dsw-alias-state-warn-primary', '警告状态', '#F59E0B', '#F59E0B'),
  color('color.status.warn-secondary', 'status', '--dsw-alias-state-warn-secondary', '警告辅助色', '#F7AD31', '#F7AD31'),
  color('color.status.warn-soft', 'status', '--dsw-alias-state-warn-tertiary', '警告柔和底', '#FEF5E7', '#27241F'),
  color('color.status.warn-label', 'status', '--dsw-alias-state-warn-label', '警告文字色', '#DD8629', '#DD8629'),
  color('color.status.error', 'status', '--dsw-alias-state-error-primary', '错误/危险状态', '#EC1313', '#F25A5A'),
  color('color.status.error-secondary', 'status', '--dsw-alias-state-error-secondary', '错误辅助色', '#F25A5A', '#F25A5A'),
  color('color.status.idle', 'status', '--dsw-alias-state-idle-primary', '空闲/中性状态点', '#D4D4D4', '#545557'),
  color('color.status.done', 'status', '--dsw-alias-state-done-primary', '完成状态（紫色，不是绿色）', '#7C3AED', '#A78BFA'),
  // focus / switch
  color('color.focus.ring', 'focus', '--dsw-focus-ring-color', '焦点环颜色（回退到 state-business-primary）', '#4176E6', '#7AAAFF', 'focus.css'),
  color('color.switch.thumb', 'interactive', '--dsw-alias-switch-thumb', '开关滑块', '#FFFFFF', '#ADB2B8'),
]

export const DSH_SCALE_TOKENS = [
  ...['xs:4', 'sm:8', 'md:12', 'lg:16', 'xl:20', 'panel:28'].map((pair) => {
    const [name, px] = pair.split(':')
    return scalar('radius.' + name, 'radius', '--dsw-radius-' + name, '圆角 ' + name, px + 'px', 'base.css')
  }),
  scalar('size.hairline', 'size', '--dsh-hairline-width', '发丝线（DPR 取整，最小 1 设备像素；CSS 回退 0.5px）', '0.5px', 'ui-theme README'),
  scalar('size.focus-ring-width', 'size', '--dsw-focus-ring-width', '标准焦点环宽度（密集表格/工具栏可用 1px）', '2px', 'focus.css'),
  scalar('motion.duration-fast', 'motion', '--ds-transition-duration-fast', '快速过渡', '0.1s', 'base.css'),
  scalar('motion.duration', 'motion', '--ds-transition-duration', '默认过渡', '0.2s', 'base.css'),
  scalar('motion.duration-slow', 'motion', '--ds-transition-duration-slow', '慢速过渡', '0.3s', 'base.css'),
  scalar('motion.easing', 'motion', '--ds-ease-in-out', '标准缓动曲线', 'cubic-bezier(0.4, 0, 0.2, 1)', 'base.css'),
  scalar('shadow.lv1', 'elevation', '--dsw-shadow-lv1', '轻阴影 L1', '0 2px 4px 0 rgba(0, 0, 0, 0.05)', 'gradient-shadow-text.css'),
  scalar('shadow.lv2', 'elevation', '--dsw-shadow-lv2', '中阴影 L2', '0 4px 12px 0 rgba(0, 0, 0, 0.02), 0 2px 8px 0 rgba(0, 0, 0, 0.04)', 'gradient-shadow-text.css'),
  scalar('shadow.lv3', 'elevation', '--dsw-shadow-lv3', '大阴影 L3', '0 0 1px 0 rgba(0, 0, 0, 0.2), 0 0 4px 0 rgba(0, 0, 0, 0.02), 0 12px 32px 0 rgba(0, 0, 0, 0.08)', 'gradient-shadow-text.css'),
  scalar('elevation.stroke', 'elevation', '--dsw-elevation-stroke', '0.5px 发丝描边（画在 box-shadow 内）', '0 0 0 0.5px var(--dsw-elevation-stroke-color)', 'gradient-shadow-text.css'),
  scalar('elevation.panel', 'elevation', '--dsw-elevation-panel', '面板浮起（描边 + 两层柔光）', 'var(--dsw-elevation-stroke), 0 3px 8px 0 rgba(0, 0, 0, 0.03), 0 0 16px 0 rgba(0, 0, 0, 0.02)', 'gradient-shadow-text.css'),
  scalar('elevation.prominent', 'elevation', '--dsw-elevation-prominent', '强调浮起（菜单/弹层）', 'var(--dsw-elevation-stroke), 0 3px 8px 0 rgba(0, 0, 0, 0.04), 0 0 20px 0 rgba(0, 0, 0, 0.05)', 'gradient-shadow-text.css'),
  scalar('elevation.soft', 'elevation', '--dsw-elevation-soft', '柔和浮起（输入框）', 'var(--dsw-elevation-stroke), 0 4px 16px 0 rgba(0, 0, 0, 0.03), 0 0 24px 0 rgba(0, 0, 0, 0.03)', 'gradient-shadow-text.css'),
  scalar('blur.menu', 'elevation', '--dsw-menu-backdrop-filter', '菜单材质模糊', 'blur(40px) saturate(150%)', 'gradient-shadow-text.css'),
  scalar('blur.mask', 'elevation', '--dsw-mask-blur', '遮罩不做模糊', 'none', 'gradient-shadow-text.css'),
]

const TEXT_STACK = `-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Helvetica Neue', Helvetica, Arial, sans-serif`
const CODE_STACK = `'SF Mono', 'JetBrains Mono', 'Fira Code', Consolas, 'Liberation Mono', Menlo, Courier, 'PingFang SC', 'Microsoft YaHei'`

export const DSH_TYPOGRAPHY_TOKENS = [
  scalar('font.sans', 'typography', '--dsw-font-family', '界面正文默认字体栈（用户字体设置会覆盖此变量）', TEXT_STACK, 'base.css'),
  scalar('font.code', 'typography', '--ds-font-family-code', '代码字体栈（刻意不带裸 monospace，避免 Windows 中文回退宋体）', CODE_STACK, 'base.css'),
  scalar('font.brand', 'typography', '--dsw-font-family-brand', '品牌文字字体（Montserrat + 正文栈）', `'Montserrat', ${TEXT_STACK}`, 'base.css'),
  scalar('type.display', 'typography', '--dsw-font-xl-24', '大标题 / 展示', '600 24px/32px var(--dsw-font-family)', 'gradient-shadow-text.css'),
  scalar('type.title', 'typography', '--dsw-font-l-20', '页面标题', '500 20px/28px var(--dsw-font-family)', 'gradient-shadow-text.css'),
  scalar('type.subtitle', 'typography', '--dsw-font-m-18', '分区标题（变量名 m-18，实际 16px/28px）', '500 16px/28px var(--dsw-font-family)', 'gradient-shadow-text.css'),
  scalar('type.body', 'typography', '--dsw-font-base-16', '正文 16', '16px/24px var(--dsw-font-family)', 'gradient-shadow-text.css'),
  scalar('type.body-strong', 'typography', '--dsw-font-base-strong-16', '正文强调 16', '500 16px/24px var(--dsw-font-family)', 'gradient-shadow-text.css'),
  scalar('type.secondary', 'typography', '--dsw-font-s-14', '次级正文 14', '14px/22px var(--dsw-font-family)', 'gradient-shadow-text.css'),
  scalar('type.markdown-base', 'typography', '--dsw-font-markdown-base', 'Markdown/会话正文（跟随内容字号，默认 14/24）', 'var(--dsh-content-font-size, 14px)/calc(24px + var(--dsh-content-font-delta)) var(--dsw-font-family)', 'gradient-shadow-text.css'),
  scalar('type.markdown-small', 'typography', '--dsw-font-markdown-small', '小号固定文字', '12px/20px var(--dsw-font-family)', 'gradient-shadow-text.css'),
  scalar('type.code-inline', 'typography', '--dsw-font-markdown-code', '行内代码（默认 12/19，跟随代码字号差）', 'calc(12px + var(--dsh-code-font-delta))/calc(19px + var(--dsh-code-font-delta)) var(--ds-font-family-code)', 'gradient-shadow-text.css'),
  scalar('type.code-block', 'typography', '--dsw-font-markdown-code-block', '代码块（默认 11/19，跟随代码字号）', 'var(--dsh-code-font-size, 11px)/calc(19px + var(--dsh-code-font-delta)) var(--ds-font-family-code)', 'gradient-shadow-text.css'),
  scalar('size.content-default', 'typography', '--dsh-content-font-size', '内容字号默认值（设置 10–22px 可调）', '14px', 'ui-theme README'),
  scalar('size.code-default', 'typography', '--dsh-code-font-size', '代码字号默认值（设置 10–16px 可调）', '11px', 'ui-theme README'),
  scalar('size.terminal-default', 'typography', '--dsh-terminal-font-size', '终端字号默认值（设置 10–20px 可调）', '13px', 'ui-theme README'),
]

const SPACING_ADAPTER = [4, 8, 12, 16, 20, 24, 32, 40, 48].map((px) => ({
  id: 'space.' + (px === 4 ? 1 : px === 8 ? 2 : px === 12 ? 3 : px === 16 ? 4 : px === 20 ? 5 : px === 24 ? 6 : px === 32 ? 8 : px === 40 ? 10 : 12),
  group: 'spacing', cssVar: null, label: '间距阶梯 ' + px + 'px', value: px + 'px', light: px + 'px', dark: px + 'px', evidence: ADAPTER, source: 'Design Hub 4px grid adapter（DSH 未提供间距变量）',
}))

export const DSH_ALL_TOKENS = [...DSH_COLOR_TOKENS, ...DSH_SCALE_TOKENS, ...DSH_TYPOGRAPHY_TOKENS, ...SPACING_ADAPTER]
const TOKEN_BY_ID = new Map(DSH_ALL_TOKENS.map((token) => [token.id, token]))

export const DSH_CORE_SLOT_MAP = {
  'color.bg': 'color.bg.base',
  'color.surface': 'color.bg.surface',
  'color.fg': 'color.text.primary',
  'color.fg.muted': 'color.text.secondary',
  'color.border': 'color.border.l2',
  'color.brand': 'color.brand.primary',
  'radius.md': 'radius.md',
  'space.md': 'space.4',
  'font.sans': 'font.sans',
  'text.md': 'size.content-default',
  'shadow.overlay': 'elevation.prominent',
  'motion.fast': 'motion.duration-fast',
}

export const DSH_LAYOUT = {
  evidence: OFFICIAL,
  source: 'ui-layout README（DSH 0.3.0-rc.2）',
  frame: 'Web GUI 为三列 AppFrame：左侧栏、主区（main 槽位）、右侧栏；shell.bottom 横跨全宽；shell.overlay 覆盖整框。',
  sidebar: { minWidthPx: 264, maxWidthPx: 420, defaultWidthPx: 280, collapsedRailPx: 56, autoCollapseBelowPx: 1024, drawerBelowPx: 768, note: '侧栏宽度与折叠状态由 DSH 管理并保存在浏览器 origin；插件只需要在分配的槽位内自适应。' },
  rightPanel: { initialOpenFraction: 0.45, maxFraction: 0.7, minWidthPx: 300, centerReservePx: 400, note: '右栏优先让出空间给中心；空间不足时 occupant 被要求关闭，插件不要假设固定右栏宽度。' },
  modal: { minViewportMarginPx: 24, note: 'Modal 共享遮罩与顶部层 Escape/Tab 管理，必须保留 24px 视口边距并让宿主处理焦点恢复。' },
  narrowBreakpoints: [
    { maxWidthPx: 767, rule: '窄浏览器/窄桌面窗口中设置类行的标题、说明、输入可纵向堆叠；字体设置字段在粗指针设备使用 16px 文本。' },
    { belowWidthPx: 768, rule: '侧栏变为模态抽屉（无原生 Windows 标题栏时），不为侧栏预留列；顶部保留重开控件；点击导航关闭抽屉。' },
    { belowWidthPx: 1024, rule: '侧栏自动折叠；打开右侧面板会让手动展开的侧栏折叠。' },
  ],
  frameVariables: ['--dsh-frame-top-clearance（macOS 48px；Windows 为标题栏高度）', '--dsh-frame-overlay-top（在 top clearance 上加 20px，用于对话框/菜单定位）', '--dsh-frame-leading-clearance（macOS 顶左窗口控件让位）', '--dsh-frame-chrome-top（不含 Windows 标题栏，遮罩不使用）'],
}

export const DSH_GEOMETRY = [
  { component: 'Button', sizes: [{ size: 'md', heightPx: 36, radiusPx: 12 }, { size: 'sm', heightPx: 28, radiusPx: 8 }], note: 'outline 变体保留 0.5px 布局边框并用 inset shadow 描边；不要改写共享几何。' },
  { component: 'Switch', widthPx: 36, heightPx: 20, note: 'label 必填；off 滑块使用 --dsw-alias-switch-thumb，禁用态半透明。' },
  { component: 'SegmentedTabs', sizes: [{ size: 'md', heightPx: 42, insetPx: 4 }, { size: 'sm', heightPx: 34, insetPx: 2 }], note: '左右方向键/Home/End 导航；面板 aria-labelledby 指向对应 tab。' },
  { component: 'Tag', note: '只读胶囊徽标，11px 字号。' },
  { component: 'Pill', note: '可选筛选胶囊；独立 toggles，与 SegmentedControl 的互斥模式不同。' },
  { component: 'StateDot', note: '10px 实心状态点（done 绿 / warning 琥珀 / error 红 / idle 中性灰）+ 14px ongoing 加载弧；aria-hidden，由使用处提供名称。' },
]

export const DSH_RULES = [
  { id: 'theme.inherit-host', category: 'theme', title: '继承宿主主题，不自行管理主题状态', rule: '功能插件在 CSS 中读取 --dsw-* 令牌，不维护自己的 light/dark 状态机。需要读取主题时用 useTheme(selector) / ctx.theme.getTheme() / theme/change；判断明暗只看 active.colorScheme，不要看 preference（可能是 system）。', source: 'ui-theme README' },
  { id: 'theme.no-raw-colors', category: 'color', title: 'UI 颜色使用语义令牌而非原始色值', rule: '文字、表面、边框、状态色用 --dsw-alias-* 语义变量，不硬编码 hex/rgb。固定配色的插画/品牌素材可自有配色，但不能伪装成主题令牌。', source: 'ui-theme README + Design Hub adapter' },
  { id: 'color.brand-is-ink', category: 'color', title: 'brand-primary 是中性墨色，不是蓝色', rule: '--dsw-alias-brand-primary 在浅色是 #0F1115、深色是 #F9FAFB，--dsw-alias-button-primary-fill 与它相同。交互强调/焦点蓝用 --dsw-alias-state-business-primary（#4176E6/#7AAAFF）；链接用 --dsw-alias-link。不要把品牌色当蓝色或把蓝色直接当主按钮填充。', source: 'design-platform.css' },
  { id: 'color.status-semantic', category: 'color', title: '状态用语义状态令牌，并配文字/图标', rule: '成功/警告/错误/空闲/完成分别使用 --dsw-alias-state-{success,warn,error,idle,done}-*；done 在 DSH 是紫色（不是绿色）。状态不能只靠颜色表达，必须配标签、图标或 aria 文本。', source: 'design-platform.css + ui-primitives README' },
  { id: 'color.surfaces', category: 'color', title: '表面分层与菜单材质', rule: '基础背景用 bg-base，卡片/面板用 bg-layer-1/2/3 或 card-fill，浮起设置卡用 settings-card-fill/stroke；菜单用 menu-surface-fill + backdrop blur，不自行发明不透明菜单底。', source: 'design-platform.css + gradient-shadow-text.css' },
  { id: 'color.contrast-both-themes', category: 'color', title: '两套主题都验证对比度', rule: '任何自定义颜色组合或主题覆盖都必须在浅色与深色下分别检查；正文与控件文字至少 4.5:1，大字/UI 边界至少 3:1，不把只在一个主题下可读的颜色写死。', source: 'Design Hub adapter（WCAG AA）' },
  { id: 'type.font-stack', category: 'typography', title: '使用宿主字体栈', rule: '界面文字用 --dsw-font-family，代码用 --ds-font-family-code，品牌文字才用 --dsw-font-family-brand；不引入远程字体、CDN 字体或替换整个字体栈。', source: 'base.css + ui-theme README' },
  { id: 'type.respect-user-size', category: 'typography', title: '尊重用户字号设置', rule: '会话/Markdown 正文跟随 --dsh-content-font-size（默认 14px，可设 10–22px），代码跟随 --dsh-code-font-size（默认 11px，10–16px）；用 --dsw-font-* 或令牌表达式，不要把小号正文固定成 12px；极小固定标签（如 12px Markdown small / 11px Tag）属保留例外。', source: 'ui-theme README + gradient-shadow-text.css' },
  { id: 'type.code-stack', category: 'typography', title: '代码文本遵循代码字体', rule: '行内代码/代码块用 --ds-font-family-code 与 --dsw-font-markdown-code / -code-block；不要给代码字体栈加裸 monospace 尾巴（Windows 中文会回退宋体）。', source: 'base.css + gradient-shadow-text.css' },
  { id: 'layout.frame-slots', category: 'layout', title: '使用 AppFrame 槽位与主面板导航', rule: '全局面板占用根作用域 main 槽位，导航用 ctx.layout.selectPanel(id)；不要替换应用根节点、不要在 document.body 追加第二个应用，也不要依赖另一个插件的 DOM/CSS。', source: 'ui-layout README + ui-plugin README' },
  { id: 'layout.responsive-tracks', category: 'layout', title: '尊重侧栏/右栏由宿主管理的宽度', rule: '侧栏 264–420px（默认 280，折叠 56px 轨道；<768px 抽屉；<1024px 自动折叠）；右栏首开 45% 视口、上限 70%、最小 300px、中心保留 400px。插件内容应自适应宿主给的空间，不抢占轨道。', source: 'ui-layout README' },
  { id: 'layout.narrow-widths', category: 'layout', title: '窄窗口与放大场景可用', rule: '在 390px 插件详情/窄面板、767px 设置行、<768px 抽屉、<1024px 自动折叠下检查布局；不得出现横向溢出或操作被裁切。', source: 'ui-layout / ui-theme / plugin-details README' },
  { id: 'layout.modal-inset', category: 'layout', title: '保留浮层安全边距与宿主窗口间距', rule: 'Modal 至少保留 24px 视口边距；顶部定位使用 --dsh-frame-overlay-top / --dsh-frame-top-clearance，不盖住 Windows 标题栏/窗口控件；不要自建与宿主竞争的全屏层。', source: 'ui-layout README + ui-primitives README' },
  { id: 'controls.reuse-primitives', category: 'controls', title: '优先复用共享 UI 原语', rule: '需要 Button / Input / Switch / SegmentedControl / Checkbox / Menu / Pill / Tag / Modal / Toast / Tooltip 等控件时先查 @deepseek-ai/dsh-client-ui-primitives；不要复制已有控件，不通过 CDN/UMD 引入第二份 React；一个插件不能导入另一个插件的组件。', source: 'ui-primitives README + ui-plugin README' },
  { id: 'controls.choose-right-atom', category: 'controls', title: 'Pill / Tag / SegmentedControl / SegmentedTabs 不混用', rule: 'Tag = 只读 11px 徽标；Pill = 可独立选择的筛选胶囊；SegmentedControl = 互斥模式切换（tablist，方向键）；SegmentedTabs = 页面标签（左右/Home/End）。不要用外观相近的控件替代语义。', source: 'ui-primitives README' },
  { id: 'controls.shared-geometry', category: 'controls', title: '保持共享控件几何', rule: 'Button md H36/R12、sm H28/R8；Switch 36×20 且 label 必填；SegmentedTabs md H42/inset4、sm H34/inset2；hairline 0.5px；不通过覆盖样式破坏这些几何与状态。', source: 'ui-primitives README + base.css' },
  { id: 'controls.in-flight-feedback', category: 'controls', title: '异步操作有禁用/加载/结果反馈', rule: '提交或加载中禁用重复触发并显示进行中反馈；失败保留用户输入并给出可恢复错误；成功有状态更新或 Toast；不要只改变鼠标指针或颜色。', source: 'Design Hub adapter（交互状态最低要求）' },
  { id: 'overlay.top-layer', category: 'overlay', title: '浮层使用共享顶层与焦点管理', rule: 'Modal 与 Menu 共享顶层 Escape/Tab 处理和关闭后焦点恢复；菜单先消费局部 Escape 再关闭背后的 Modal；遮罩阻止背景点击；不要自写竞争性的全局键盘监听。', source: 'ui-primitives README' },
  { id: 'focus.ring-contract', category: 'focus', title: '键盘焦点必须可见', rule: '默认焦点环宽度 --dsw-focus-ring-width=2px，颜色回退链 --dsw-focus-ring-color → --dsw-alias-state-business-primary；禁止 outline:none 而无替换；密集表格/工具栏可保留 1px。指针模态只隐藏非可编辑控件的环，键盘导航恢复；不得用人工 focus 样式绕过。', source: 'focus.css + ui-theme README' },
  { id: 'focus.modal-capture-return', category: 'focus', title: '对话框与菜单正确捕获/归还焦点', rule: '模态初始焦点用 data-modal-autofocus 标记（不要用提前运行的 React autoFocus）；关闭时恢复到触发控件；保留焦点已在别处时的安全行为；不要把焦点移到背后的内容。', source: 'ui-primitives README' },
  { id: 'motion.shared-tokens', category: 'motion', title: '使用共享时长与缓动曲线', rule: '快速 --ds-transition-duration-fast 0.1s、默认 0.2s、慢 0.3s；缓动 --ds-ease-in-out cubic-bezier(0.4, 0, 0.2, 1)；拖拽/即时切换不加过渡；侧栏/右栏滑动使用同一曲线。', source: 'base.css + ui-layout README' },
  { id: 'motion.reduced-motion', category: 'motion', title: '必须提供 reduced-motion 降级', rule: '所有 transition/animation 都在 @media (prefers-reduced-motion: reduce) 下有静态降级；菜单/模态淡入、AnimatedRows、shimmer、抽屉与面板过渡都要关闭或瞬时完成，同时保留可读的状态反馈。', source: 'ui-primitives / ui-theme / ui-layout README' },
  { id: 'i18n.locale-service', category: 'localization', title: '可见文案走 Client locale 服务', rule: '所有可见 UI 文案通过 Client locale 服务获取，不在组件里硬编码中文/英文；插件 meta.title/description 按语言本地化，英文与用户语言各一份；详细文档按 locale 声明。', source: 'ui-plugin README + plugin-details README' },
  { id: 'lifecycle.no-side-effects', category: 'lifecycle', title: 'Factory 无副作用，资源可清理', rule: '浏览器模块 factory 不产生副作用；在 apply 中用 ctx.effect/ctx.on 注册样式、定时器、监听器并返回清理函数；组件局部样式作为 React 元素渲染以便卸载自动移除；验证 dispose 后无残留资源。', source: 'ui-plugin README' },
  { id: 'lifecycle.slot-selection', category: 'lifecycle', title: '选已分配空间的槽位，不读他人 DOM', rule: '优先选已分配空间的 slot（如 conversation.composer.dock）；仅在确实需要覆盖层且位置已知时用 shell.overlay；不要读取另一个插件的 DOM/样式/组件源码估计位置；不要替换 document.body。', source: 'ui-plugin README' },
  { id: 'settings.form-contract', category: 'settings', title: '插件设置页遵循 SettingsForm 契约', rule: '设置页用 SettingsForm 原语：只在保存按钮提交、卸载丢弃未保存草稿；value 字段显示 overridden 标记与重置；secret 字段初始为空、禁止密码自动填充，只报告是否已配置；保存失败保留草稿。', source: 'ui-primitives README' },
  { id: 'a11y.manual-checks', category: 'accessibility', title: '自动化之外必做的人工检查', rule: '人工确认：浅色+深色+系统主题、仅键盘完整走通、焦点环可见且返回正确、390px/窄窗口不溢出、200% 缩放可读、reduced-motion 生效、读屏名称/角色/状态播报正确、加载/空/错/禁用态齐全。', source: 'Design Hub adapter + dsh-doc verification' },
]

const RULE_BY_CATEGORY = new Map()
for (const rule of DSH_RULES) {
  if (!RULE_BY_CATEGORY.has(rule.category)) RULE_BY_CATEGORY.set(rule.category, 0)
  RULE_BY_CATEGORY.set(rule.category, RULE_BY_CATEGORY.get(rule.category) + 1)
}

export const DSH_PATTERNS = [
  {
    id: 'plugin-panel', name: '插件主面板 / 导航页', intent: '在 main 槽位承载一个可浏览的插件工作区：标题、主操作、内容卡片与状态。',
    anatomy: ['页面容器：宿主主区背景与 padding，不重复 AppFrame/侧栏', '页头：title 20/28 + 说明 14/22 + 右侧 1 个 primary 操作，次要操作用 outline/ghost', '工具条：搜索/筛选（Pill 或 SegmentedTabs）与内容同宽', '内容卡片：bg-layer-1/card + radius.md 12px + border-l2；卡片间距 12–16px（adapter）', '状态区：加载 skeleton、空态、错误与重试按钮'],
    tokens: ['--dsw-alias-bg-base', '--dsw-alias-bg-layer-1', '--dsw-alias-border-l2', '--dsw-alias-label-primary', '--dsw-alias-label-secondary', '--dsw-alias-button-primary-fill', '--dsw-radius-md', '--dsw-font-l-20'],
    states: ['default', 'hover', 'focus-visible', 'loading', 'empty', 'error', 'narrow'],
    rules: ['layout.frame-slots', 'layout.narrow-widths', 'controls.reuse-primitives', 'motion.reduced-motion'], a11y: ['保持一个 h1/页面标题；分区用语义标题', '工具条筛选有可访问名称，选中态不只靠颜色', '空/错状态有文字说明与可操作重试'],
    pitfalls: ['在页面内再画一个侧栏/替换 AppFrame', '主操作与次要操作都用高对比实心按钮', '将页面宽度写死为 1200px 导致窄窗溢出'],
  },
  {
    id: 'settings-form', name: '设置页 / 设置卡片', intent: '编辑插件配置：分组清晰、可回退、保存/放弃明确，秘密不泄露。',
    anatomy: ['SettingsForm 原语作为页面框架', '分组卡片：settings-card-fill + settings-card-stroke + radius.lg/md', '行：左侧标题+说明，右侧控件；≤767px 可纵向堆叠', '底部保存/放弃按钮；仅保存按钮提交，卸载丢弃草稿'],
    tokens: ['--dsw-alias-settings-card-fill', '--dsw-alias-settings-card-stroke', '--dsw-alias-label-primary', '--dsw-alias-label-secondary', '--dsw-alias-border-l4', '--dsw-focus-ring-color'],
    states: ['pristine', 'dirty', 'saving', 'saved', 'save-failed', 'overridden/reset'],
    rules: ['settings.form-contract', 'layout.narrow-widths', 'focus.modal-capture-return', 'lifecycle.no-side-effects'], a11y: ['每个字段有显式 label 与说明关联', '保存失败保留草稿并播报错误', 'secret 字段不回显已存值，只显示“已配置”'],
    pitfalls: ['每次输入立即保存而无反馈', '用 placeholder 代替 label', '保存失败后清空用户输入'],
  },
  {
    id: 'confirm-modal', name: '确认 / 风险操作模态框', intent: '对需要明确确认或风险知情的操作使用共享 Modal，并正确管理焦点/关闭。',
    anatomy: ['共享 Modal + 可选 RiskConfirmation', '标题（warning tone 用于风险）+ 正文说明后果', 'Footer：取消为次要/ghost；确认用 primary 或危险语义，不默认高亮危险', '关闭/取消/Escape 归还原触发控件'],
    tokens: ['--dsw-alias-bg-layer-2', '--dsw-alias-bg-mask-1', '--dsw-elevation-prominent', '--dsw-alias-label-primary', '--dsw-alias-state-warn-primary', '--dsw-alias-state-error-primary'],
    states: ['open', 'confirming', 'pending', 'error', 'cancelled'],
    rules: ['overlay.top-layer', 'focus.ring-contract', 'focus.modal-capture-return', 'layout.modal-inset', 'color.status-semantic'], a11y: ['初始焦点放在安全的主控件（data-modal-autofocus）', '标题关联 aria-labelledby；正文说明风险', '不可逆操作使用显式复选框确认；不要只靠红色'],
    pitfalls: ['自建全屏 overlay 绕过顶层管理器', '关闭后焦点落在 body', '危险确认按钮成为默认自动聚焦按钮'],
  },
  {
    id: 'status-feedback', name: '状态徽标 / 行内反馈 / Toast', intent: '把操作结果或对象状态传达给用户，同时保持语义与可访问性。',
    anatomy: ['行内状态：StateDot + 文字标签（10px 点，aria-hidden）', 'Toast：共享 Toast/原语；全局提示保持短暂可读，不承载唯一关键信息', '错误/警告卡片：语义软底 + 文字 + 可操作恢复入口', '持久状态必须可在刷新后重新查询'],
    tokens: ['--dsw-alias-state-success-primary', '--dsw-alias-state-warn-primary', '--dsw-alias-state-error-primary', '--dsw-alias-state-idle-primary', '--dsw-alias-state-done-primary', '--dsw-alias-toast-bg', '--dsw-alias-toast-action'],
    states: ['idle', 'ongoing', 'done', 'warning', 'error', 'dismissed'],
    rules: ['color.status-semantic', 'color.contrast-both-themes', 'motion.reduced-motion', 'i18n.locale-service'], a11y: ['状态变化用 role=status/aria-live 适度播报', '不能只靠颜色或点；必须有文本', 'Toast 的 action 可键盘触达'],
    pitfalls: ['用绿色表示所有“完成”（DSH done 是紫色）', '错误只显示红色图标不解释原因', '关键结果只放 Toast 且自动消失'],
  },
  {
    id: 'filters-tabs', name: '筛选 / 视图切换工具栏', intent: '在列表或面板内切换筛选、模式或页面，正确选择 Pill / SegmentedControl / SegmentedTabs。',
    anatomy: ['Pill：一组独立可切换筛选胶囊（Pill active/onClick）', 'SegmentedControl：2+ 互斥模式，等宽段+滑动指示器；owner 持有选中值', 'SegmentedTabs：页面标签，md 42px/inset4 或 sm 34px/inset2', 'Tag：只读徽标，不用作筛选按钮'],
    tokens: ['--dsw-radius-md', '--dsw-alias-button-ghost-active-fill', '--dsw-alias-button-ghost-active-border', '--dsw-alias-label-primary', '--dsw-alias-border-selected', '--dsw-focus-ring-color'],
    states: ['selected', 'unselected', 'hover', 'focus-visible', 'disabled', 'empty-filter'],
    rules: ['controls.choose-right-atom', 'controls.shared-geometry', 'focus.ring-contract', 'a11y.manual-checks'], a11y: ['tablist/tab/tabpanel 关联 id 与 aria-controls/labelledby', '左右方向键/Home/End 可切换 tabs', '筛选结果变化有计数/空态说明'],
    pitfalls: ['把 Tag 做成按钮', '多个 Pill 当互斥单选却无统一语义', '分段控件禁用时仍允许键盘切换'],
  },
  {
    id: 'empty-loading', name: '加载 / 空状态 / 错误恢复', intent: '为异步数据提供清晰、可恢复且尊重 reduced-motion 的中间状态。',
    anatomy: ['首次加载：骨架屏（bg-skeleton）或带文字说明的进行中状态；不要无限循环无说明', '空状态：图标/标题 + 一句为什么为空 + 一个明确下一步动作', '错误态：原因摘要 + 重试；保留已输入/已选内容', '重试按钮进入 loading 并禁用重复请求'],
    tokens: ['--dsw-alias-bg-skeleton', '--dsw-alias-label-primary', '--dsw-alias-label-secondary', '--dsw-alias-state-error-primary', '--dsw-alias-button-primary-fill', '--dsw-radius-md'],
    states: ['loading', 'slow-loading', 'empty', 'error', 'retry', 'loaded'],
    rules: ['color.status-semantic', 'motion.reduced-motion', 'controls.in-flight-feedback', 'a11y.manual-checks'], a11y: ['加载状态有可读文本/aria-busy', '错误提供可操作恢复，不只显示“出错了”', '骨架屏或 spinner 在 reduced-motion 下不旋转/闪动'],
    pitfalls: ['一直转圈没有超时/重试', '空状态和错误状态共用同一个笼统“暂无数据”', '重试期间允许重复点击'],
  },
  {
    id: 'details-locale', name: '插件详情页 / 本地化内容', intent: '插件说明、详情文档与预览图符合 DSH 插件市场/管理器的呈现约定。',
    anatomy: ['meta.title / meta.description 本地化，说明能力、入口精确标签、限制与风险', '可选单特征图详情文档（docs/DETAIL.md）：恰好一张图 + 有意义的 alt；不要标题堆叠/轮播/画廊', '预览 SVG 640×300、无 text/foreignObject/脚本/外链；明暗主题都可读', '390px 宽度无横向溢出'],
    tokens: ['--dsw-alias-bg-base', '--dsw-alias-label-primary', '--dsw-alias-label-secondary', '--dsw-radius-lg'],
    states: ['metadata-only', 'detail-loading', 'detail-loaded', 'detail-error', 'locale-fallback'],
    rules: ['i18n.locale-service', 'layout.narrow-widths', 'lifecycle.no-side-effects'], a11y: ['详情图 alt 对应实际功能', '正文为可读 Markdown；图片/链接受宿主约束', '无英文回退泄漏到用户语言（除非确实未提供）'],
    pitfalls: ['把使用说明写进预览图代替 description', '预览包含硬编码文字/外链字体，暗色下不可读', '声明了 detail 但文件缺失'],
  },
]

const CATEGORY_LABELS = {
  theme: '主题', color: '颜色', typography: '字体排版', layout: '布局与响应式', controls: '控件与原语', overlay: '浮层', focus: '焦点与键盘', motion: '动效', localization: '本地化', lifecycle: '插件生命周期', settings: '设置页', accessibility: '无障碍',
}

function clone(value) { return JSON.parse(JSON.stringify(value)) }
function tokenValue(token, theme) { return token !== undefined && token[theme] !== undefined ? token[theme] : (token !== undefined ? token.value : undefined) }

function coreTokensFor(theme) {
  const result = {}
  for (const slot of SLOTS) {
    const tokenId = DSH_CORE_SLOT_MAP[slot.id]
    const token = TOKEN_BY_ID.get(tokenId)
    if (token === undefined) throw new Error('DSH token map missing ' + slot.id)
    result[slot.id] = tokenValue(token, theme)
  }
  return result
}

export function dshTokenPack(theme = 'light') {
  if (theme !== 'light' && theme !== 'dark') throw new Error('theme 必须是 light 或 dark')
  const flat = {}
  const darkFlat = {}
  for (const token of DSH_ALL_TOKENS) {
    if (token.cssVar && token.cssVar !== '') {
      flat[token.cssVar] = token[theme]
      darkFlat[token.cssVar] = token.dark
    }
  }
  return {
    version: DSH_PACK_VERSION,
    engineId: DSH_DESIGN_ENGINE_ID,
    systemId: DSH_DESIGN_SYSTEM_ID,
    dshVersion: DSH_REFERENCE.version,
    theme,
    tokens: coreTokensFor(theme),
    lightTokens: coreTokensFor('light'),
    darkTokens: coreTokensFor('dark'),
    dark: Object.fromEntries(Object.keys(coreTokensFor('light')).filter((key) => coreTokensFor('light')[key] !== coreTokensFor('dark')[key]).map((key) => [key, coreTokensFor('dark')[key]])),
    flat,
    darkFlat,
    allTokens: clone(DSH_ALL_TOKENS),
    mapping: Object.fromEntries(Object.entries(DSH_CORE_SLOT_MAP).map(([slot, tokenId]) => { const token = TOKEN_BY_ID.get(tokenId); return [slot, { tokenId, cssVar: token.cssVar || 'adapter', label: token.label, evidence: token.evidence }] })),
    counts: {
      total: DSH_ALL_TOKENS.length,
      colors: DSH_COLOR_TOKENS.length,
      scales: DSH_SCALE_TOKENS.length,
      typography: DSH_TYPOGRAPHY_TOKENS.length,
      spacingAdapters: SPACING_ADAPTER.length,
      official: DSH_ALL_TOKENS.filter((token) => token.evidence === OFFICIAL).length,
      adapters: DSH_ALL_TOKENS.filter((token) => token.evidence === ADAPTER).length,
      coreSlots: SLOTS.length,
    },
    reference: clone(DSH_REFERENCE),
    evidenceNote: 'official-installed-source = 直接摘自本机 DSH 0.3.0-rc.2 主题样式；adapter = Design Hub 为补齐语义槽或间距而设的适配值，不冒充 DSH 官方变量。',
  }
}

export function findDshPattern(id) { return DSH_PATTERNS.find((pattern) => pattern.id === id) }

function filterRules(rules, input = {}) {
  const category = typeof input.category === 'string' ? input.category.trim().toLowerCase() : ''
  const query = typeof input.query === 'string' ? input.query.trim().toLowerCase() : ''
  if (category !== '' && !RULE_BY_CATEGORY.has(category)) return { error: '未知规则分类：' + category, available: Array.from(RULE_BY_CATEGORY.keys()) }
  return rules.filter((rule) => (category === '' || rule.category === category) && (query === '' || (rule.id + ' ' + rule.title + ' ' + rule.rule + ' ' + rule.source + ' ' + rule.category).toLowerCase().includes(query)))
}

function dshAudit(input) {
  const css = typeof input.css === 'string' ? input.css : ''
  const markup = typeof input.markup === 'string' ? input.markup : ''
  const code = typeof input.code === 'string' ? input.code : ''
  if (css.trim() === '' && markup.trim() === '' && code.trim() === '') return { ok: false, action: 'audit', error: 'audit 至少需要 css / markup / code 之一。' }
  const findings = []
  const add = (ruleId, severity, where, expected, actual, fix) => findings.push({ ruleId, severity, where, expected, actual, fix })
  const cssNoComments = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const cssScan = cssNoComments.replace(/url\((?:[^()"']|"[^"]*"|'[^']*')*\)/g, 'url()').replace(/var\(([^()]|\([^()]*\))*\)/g, 'var()')
  const rawColorMatches = Array.from(new Set((cssScan.match(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/g) || [])))
  if (rawColorMatches.length > 0) add('dsh.raw-color', 'warning', 'css', 'UI 表面/文字/边框使用 --dsw-alias-* 语义令牌', rawColorMatches.slice(0, 6).join(', ') + (rawColorMatches.length > 6 ? ' …' : ''), '将硬编码颜色替换为对应的 --dsw-alias-* 变量；固定配色插画可在注释说明后保留并确保双主题可读')
  if (/(?:^|[;{\s])outline\s*:\s*(?:none|0)(?:px)?\s*(?:;|!|}|$)/i.test(cssNoComments)) {
    const hasReplacement = /:focus-visible|--dsw-focus-ring|--dsw-alias-state-business-primary/i.test(cssNoComments)
    add('dsh.focus-outline', hasReplacement ? 'warning' : 'error', 'css', '保留可见焦点环，或显式使用 --dsw-focus-ring-color/--dsw-focus-ring-width 替代', '发现 outline: none/0' + (hasReplacement ? '（存在焦点样式，需人工确认覆盖范围）' : ' 且未发现焦点替代'), '不要全局移除 outline；使用标准焦点环颜色/宽度，指针模态的隐藏交给 DSH 处理')
  }
  if (/(?:transition|animation)\s*:|@keyframes\b/i.test(cssNoComments) && !/prefers-reduced-motion\s*:\s*reduce/i.test(cssNoComments)) add('dsh.reduced-motion', 'warning', 'css', '为 transition/animation 提供 @media (prefers-reduced-motion: reduce) 降级', '发现动效声明，但未发现 prefers-reduced-motion: reduce', '添加 reduced-motion 规则：关闭或缩短过渡/动画，同时保留静态状态反馈')
  const hostOverrides = Array.from(new Set(cssNoComments.match(/(--dsw-(?:alias|specific|static)-[a-z0-9-]+)\s*:/g) || [])).map((entry) => entry.replace(/\s*:$/, ''))
  if (hostOverrides.length > 0) add('dsh.host-token-override', 'warning', 'css', '消费宿主 --dsw-* 令牌，不在插件样式中重定义它们', hostOverrides.slice(0, 6).join(', '), '删除对宿主令牌的重定义；若需要主题扩展，通过 ctx.theme 注册别名覆盖，而非在普通插件 CSS 覆盖全局变量')
  const usesHostToken = /--dsw-[a-z0-9-]+/.test(cssNoComments)
  if (!usesHostToken && /(?:^|[;{\s])(?:color|background(?:-color)?|border(?:-color)?|fill|stroke)\s*:/i.test(cssNoComments)) add('dsh.no-host-tokens', 'warning', 'css', '颜色声明消费 --dsw-* 语义令牌以自动适配明暗主题', '存在颜色/背景/边框声明，但未使用任何 --dsw-* 变量', '用 DSH 语义令牌替换颜色表面；运行 design_dsh({action:"tokens"}) 查看可用令牌')
  const combined = css + '\n' + markup + '\n' + code
  if (/https?:\/\/(?:fonts\.googleapis|fonts\.gstatic|cdn\.|unpkg\.com|jsdelivr\.net|cdnjs\.)/i.test(combined) || /@import\s+(?:url\()?\s*['"]?https?:/i.test(css)) add('dsh.remote-asset', 'warning', 'all', '资源随插件本地打包，不依赖远程字体/CDN', '发现远程 CDN/字体引用', '移除远程依赖；使用宿主字体栈与本地打包资源（不引入第二份 React）')
  if (/document\.body\.(?:appendChild|append|insertAdjacentHTML|insertBefore)|document\.body\.innerHTML\s*=|createRoot\(\s*document\.body|document\.documentElement\.(?:appendChild|innerHTML\s*=)/.test(code + '\n' + markup)) add('dsh.host-dom-mutation', 'error', 'code', '不改写 document.body/documentElement，不挂载第二个应用根', '发现直接改写宿主根 DOM 的调用', '通过 ctx.slots.register 注册到分配的槽位（main / sidebar / shell.overlay 等），并用 ctx.effect 清理资源')
  if (/ReactDOM\.(?:createRoot|render)\s*\(/.test(code + '\n' + markup)) add('dsh.react-root', 'warning', 'code', '使用浏览器模块表提供的 React，不创建第二个 React 根/引入 CDN React', '发现 ReactDOM.createRoot/render', '复用宿主 React 与 Slot/原语注册；如确需独立组件树，确认运行在分配的槽位与插件生命周期内')
  if (markup !== '' && /\son[a-z]+\s*=\s*["']/i.test(markup)) add('dsh.inline-handler', 'warning', 'markup', '交互通过事件监听/框架委托并在清理时注销', '发现内联事件属性（on…="…"）', '移除内联处理器，改为受控事件绑定与资源清理')
  const imgTags = markup.match(/<img\b[^>]*>/gi) || []
  const imgsMissingAlt = imgTags.filter((tag) => !/\balt\s*=/.test(tag))
  if (imgsMissingAlt.length > 0) add('dsh.img-alt', 'warning', 'markup', '内容图片有与功能对应的 alt', imgsMissingAlt.length + ' 个 <img> 缺少 alt', '补充有意义的 alt；装饰图使用 alt="" 并由上下文说明')
  const errors = findings.filter((finding) => finding.severity === 'error').length
  const warnings = findings.filter((finding) => finding.severity === 'warning').length
  const verdict = errors > 0 ? 'fail' : (warnings > 0 ? 'warn' : 'pass')
  return {
    ok: true, action: 'audit', packVersion: DSH_PACK_VERSION, verdict, score: Math.max(0, 100 - errors * 18 - warnings * 4),
    summary: { errors, warnings, passed: findings.length === 0 }, findings,
    manual: [
      '在浅色、深色与 system 三种设置下检查文字/边框/状态对比度（正文≥4.5:1，大字/UI 边界≥3:1）',
      '仅用键盘走通全部操作：Tab 顺序、方向键/Home/End（tabs）、Escape、焦点返回触发控件',
      '检查 hover / active / focus-visible / disabled / loading / error / empty 状态齐全',
      '390px 与更窄面板无横向溢出；200% 缩放/较大内容字号下不裁切',
      'reduced-motion 开启时无必需动效；状态改变仍可感知',
      '读屏名称、角色、aria-live/role=status、表单错误关联正确',
      '可见文案全部经 locale 服务；插件详情/预览在明暗主题下可读',
      '卸载/dispose 后样式、定时器、监听器与临时 DOM 全部清理',
    ],
    note: '这是基于传入字符串的启发式设计契约审计，不替代真实 DSH 运行时渲染、浏览器可访问性树检查或完整 WCAG 审核；未提供的代码路径不会被推断。',
  }
}

function buildDshExport(format, prefix) {
  const normalized = (prefix || 'dh').toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/^-+|-+$/g, '')
  const safePrefix = normalized === '' ? 'dh' : normalized
  if (format === 'json') {
    return { filename: 'dsh-plugin-design-tokens.json', content: JSON.stringify({ name: 'DSH Plugin Design Tokens', engineId: DSH_DESIGN_ENGINE_ID, packVersion: DSH_PACK_VERSION, reference: DSH_REFERENCE, layout: DSH_LAYOUT, geometry: DSH_GEOMETRY, tokens: DSH_ALL_TOKENS }, null, 2) + '\n' }
  }
  if (format === 'dtcg') {
    const document = { name: 'DSH Plugin Design Tokens', engineId: DSH_DESIGN_ENGINE_ID, packVersion: DSH_PACK_VERSION, reference: DSH_REFERENCE, tokens: {} }
    for (const token of DSH_ALL_TOKENS) {
      const type = token.id.startsWith('color.') ? 'color' : token.group === 'typography' ? 'typography' : token.group === 'radius' || token.group === 'spacing' ? 'dimension' : token.group === 'motion' ? 'duration' : 'other'
      document.tokens[token.id] = { $value: token.light, $type: token.group === 'motion' && token.id.includes('easing') ? 'cubicBezier' : type, $description: token.label, $extensions: { 'design-hub': { cssVar: token.cssVar, light: token.light, dark: token.dark, evidence: token.evidence, source: token.source } } }
    }
    return { filename: 'dsh-plugin-design-tokens.dtcg.json', content: JSON.stringify(document, null, 2) + '\n' }
  }
  // CSS contract: namespaced variables that alias host tokens with safe fallbacks.
  const lines = ['/* DSH Plugin Design Engine — token contract for custom components.', ' * Prefer the real host variables var(--dsw-*) directly in plugin UI CSS.', ' * These namespaced vars (--' + safePrefix + '-*) only add light/dark fallbacks; never redefine host --dsw-* tokens.', ' * Source: DSH ' + DSH_REFERENCE.version + ' installed theme styles; adapter values are marked in JSON/DTCG exports. */', 'body {']
  const emit = (selectorPrefix, theme) => {
    for (const token of DSH_ALL_TOKENS) {
      const name = '--' + safePrefix + '-' + token.id.replace(/\./g, '-')
      const value = tokenValue(token, theme)
      const fallback = token.cssVar ? 'var(' + token.cssVar + ', ' + value + ')' : value
      lines.push('  ' + name + ': ' + fallback + ';')
    }
  }
  emit('', 'light')
  lines.push('}', '', 'body[data-ds-dark-theme] {')
  for (const token of DSH_ALL_TOKENS) {
    const name = '--' + safePrefix + '-' + token.id.replace(/\./g, '-')
    const value = tokenValue(token, 'dark')
    const fallback = token.cssVar ? 'var(' + token.cssVar + ', ' + value + ')' : value
    lines.push('  ' + name + ': ' + fallback + ';')
  }
  lines.push('}')
  return { filename: 'dsh-plugin-design-tokens.css', content: lines.join('\n') + '\n' }
}

export function runDsh(input = {}) {
  const options = input !== null && typeof input === 'object' && !Array.isArray(input) ? input : {}
  const action = typeof options.action === 'string' && options.action !== '' ? options.action : 'list'
  try {
    if (!DSH_ACTIONS.includes(action)) return { ok: false, error: '未知 action：' + action, available: DSH_ACTIONS }
    if (action === 'list') {
      return {
        ok: true, action, packVersion: DSH_PACK_VERSION, engine: clone(DSH_DESIGN_ENGINE), reference: clone(DSH_REFERENCE),
        counts: { tokens: DSH_ALL_TOKENS.length, colors: DSH_COLOR_TOKENS.length, scales: DSH_SCALE_TOKENS.length, typography: DSH_TYPOGRAPHY_TOKENS.length, spacingAdapters: SPACING_ADAPTER.length, rules: DSH_RULES.length, patterns: DSH_PATTERNS.length, layoutFacts: DSH_LAYOUT ? 1 : 0, coreSlots: SLOTS.length, actions: DSH_ACTIONS.length },
        actions: DSH_ACTIONS, themes: ['light', 'dark', 'system'], categories: Array.from(RULE_BY_CATEGORY.entries()).map(([id, count]) => ({ id, label: CATEGORY_LABELS[id] || id, count })),
        quickStart: ['design_dsh({ action: "profile" })', 'design_dsh({ action: "tokens", theme: "light" })', 'design_dsh({ action: "rules", category: "focus" })', 'design_dsh({ action: "patterns", patternId: "plugin-panel" })', 'design_dsh({ action: "audit", css, markup, code })', 'design_dsh({ action: "export", format: "css" })'],
      }
    }
    if (action === 'profile') {
      return { ok: true, action, packVersion: DSH_PACK_VERSION, engine: clone(DSH_DESIGN_ENGINE), reference: clone(DSH_REFERENCE), layout: clone(DSH_LAYOUT), geometry: clone(DSH_GEOMETRY), typography: clone(DSH_TYPOGRAPHY_TOKENS), counts: { tokens: DSH_ALL_TOKENS.length, rules: DSH_RULES.length, patterns: DSH_PATTERNS.length, categories: RULE_BY_CATEGORY.size }, sources: clone(DSH_DESIGN_ENGINE.sources), boundaries: ['本模块基于本机安装的 DSH 0.3.0-rc.2 快照；DSH 升级后令牌/组件行为可能变化，需重新核对。', '只消费 --dsw-* 语义令牌与共享原语；不复制 DSH 源样式/图标/字体或其它插件代码。', '不替代真实 DSH 运行时渲染、真机/桌面窗口与读屏人工验收。'], next: [{ tool: 'design_dsh', args: { action: 'tokens' } }, { tool: 'design_dsh', args: { action: 'rules' } }, { tool: 'design_dsh', args: { action: 'patterns' } }] }
    }
    if (action === 'tokens') {
      const theme = typeof options.theme === 'string' && options.theme !== '' ? options.theme : 'light'
      if (theme !== 'light' && theme !== 'dark') return { ok: false, error: 'theme 必须是 light 或 dark（主题模式 system 由宿主解析为实际 colorScheme）', available: ['light', 'dark'] }
      const result = dshTokenPack(theme)
      return { ok: true, action, ...result, next: [{ tool: 'design_tokens', args: { systemId: DSH_DESIGN_SYSTEM_ID, tokens: result.lightTokens } }, { tool: 'design_dsh', args: { action: 'export', format: 'css' } }, { tool: 'design_dsh', args: { action: 'rules', category: 'color' } }] }
    }
    if (action === 'rules') {
      const filtered = filterRules(DSH_RULES, options)
      if (!Array.isArray(filtered)) return { ok: false, error: filtered.error, available: filtered.available }
      return { ok: true, action, packVersion: DSH_PACK_VERSION, total: DSH_RULES.length, count: filtered.length, rules: clone(filtered), categories: Array.from(RULE_BY_CATEGORY.entries()).map(([id, count]) => ({ id, label: CATEGORY_LABELS[id] || id, count })) }
    }
    if (action === 'patterns') {
      if (typeof options.patternId === 'string' && options.patternId !== '') {
        const pattern = findDshPattern(options.patternId)
        if (pattern === undefined) return { ok: false, error: '未知 patternId：' + options.patternId, available: DSH_PATTERNS.map((item) => item.id) }
        return { ok: true, action, pattern: clone(pattern), packVersion: DSH_PACK_VERSION }
      }
      const query = typeof options.query === 'string' ? options.query.trim().toLowerCase() : ''
      const patterns = DSH_PATTERNS.filter((pattern) => query === '' || (pattern.id + ' ' + pattern.name + ' ' + pattern.intent + ' ' + pattern.anatomy.join(' ')).toLowerCase().includes(query)).map((pattern) => ({ id: pattern.id, name: pattern.name, intent: pattern.intent, states: pattern.states }))
      return { ok: true, action, packVersion: DSH_PACK_VERSION, total: DSH_PATTERNS.length, count: patterns.length, patterns, available: DSH_PATTERNS.map((item) => item.id) }
    }
    if (action === 'audit') return dshAudit(options)
    if (action === 'export') {
      const format = typeof options.format === 'string' && options.format !== '' ? options.format.toLowerCase() : 'css'
      if (!DSH_EXPORT_TARGETS.includes(format)) return { ok: false, error: '未知 format：' + format, available: DSH_EXPORT_TARGETS }
      const file = buildDshExport(format, options.prefix)
      return { ok: true, action, format, filename: file.filename, content: file.content, bytes: Buffer.byteLength(file.content, 'utf8'), packVersion: DSH_PACK_VERSION, note: format === 'css' ? 'CSS 导出是带浅/深回退的命名空间契约（默认 --dh-*），优先直接消费宿主变量 --dsw-*；切勿用它覆盖宿主 --dsw-* 令牌。' : format === 'dtcg' ? 'DTCG 风格 JSON（$value/$type/$extensions）；颜色以 light 为 $value、dark 在 extensions.designHub.dark；参考导出，不替代 design_bridge 的格式契约。' : '原始令牌清单 JSON，含 layout/geometry 与来源证据。' }
    }
    return { ok: false, error: '未处理的 action：' + action }
  } catch (error) {
    return { ok: false, error: String(error && error.message ? error.message : error) }
  }
}

// ------------------------------------------------------------------ renderers
export function renderDshList(value) {
  if (!value || value.ok !== true) return 'DSH 插件设计引擎读取失败：' + String(value?.error ?? '未知错误')
  const e = value.engine
  const c = value.counts
  return ['# DSH 插件设计引擎', '', '> ' + e.summary, '', '- 引擎：`' + e.id + '` · 系统：`' + e.systemId + '` · DSH 参考版本：`' + e.version + '` · 令牌包：`' + e.packVersion + '`', '- 令牌：' + c.tokens + ' 个（颜色 ' + c.colors + ' · 尺度/阴影/动效 ' + c.scales + ' · 字体排版 ' + c.typography + ' · 间距 adapter ' + c.spacingAdapters + '）· 交互规则 ' + c.rules + ' 条 · 交互模式 ' + c.patterns + ' 个', '- 主题：light / dark / system；插件消费宿主的 `--dsw-*` 令牌，不自行管理主题状态。', '', '## 关键事实', '', '- `--dsw-alias-brand-primary` 是中性墨色（浅色 `#0F1115` / 深色 `#F9FAFB`），不是蓝色；主按钮填充与它相同。', '- 交互强调/焦点蓝是 `--dsw-alias-state-business-primary`（浅色 `#4176E6` / 深色 `#7AAAFF`）；链接是 `--dsw-alias-link`。', '- 状态 `done` 是紫色（`#7C3AED` / `#A78BFA`），不是绿色。', '- 焦点环：宽度 `--dsw-focus-ring-width: 2px`，颜色回退到 `--dsw-alias-state-business-primary`。', '', '## 动作', '', '- `profile`：引擎概览、布局/控件几何、来源与边界', '- `tokens`：12 语义槽 + 全量令牌包（`theme: "light"|"dark"`）', '- `rules`：交互与设计规则（可按 `category`/`query` 筛选）', '- `patterns`：DSH 插件 UI 交互模式（`patternId` 可看单个）', '- `audit`：对插件 `css`/`markup`/`code` 做 DSH 契约启发式审计', '- `export`：`format: "css"|"json"|"dtcg"`（`prefix` 默认 `dh`）', '', '## 规则分类', '', value.categories.map((item) => '- `' + item.id + '` ' + item.label + ' · ' + item.count + ' 条').join('\n'), '', '## 起手式', '', value.quickStart.map((call) => '- `' + call + '`').join('\n'), '', '来源：本机 DSH ' + value.reference.version + ' 安装包；' + value.reference.note].join('\n')
}

export function renderDshProfile(value) {
  if (!value || value.ok !== true) return 'DSH 插件设计引擎读取失败：' + String(value?.error ?? '未知错误')
  return ['# DSH 插件设计引擎 · Profile', '', '> ' + value.engine.summary, '', '## 定位与原则', '', ...value.engine.positioning.map((line) => '- ' + line), '', '## 已验证的布局事实（ui-layout）', '', '- ' + value.layout.frame, '- 侧栏：' + value.layout.sidebar.minWidthPx + '–' + value.layout.sidebar.maxWidthPx + 'px，默认 ' + value.layout.sidebar.defaultWidthPx + 'px；折叠轨道 ' + value.layout.sidebar.collapsedRailPx + 'px；<' + value.layout.sidebar.drawerBelowPx + 'px 抽屉，<' + value.layout.sidebar.autoCollapseBelowPx + 'px 自动折叠。', '- 右栏：首开 ' + Math.round(value.layout.rightPanel.initialOpenFraction * 100) + '% 视口，上限 ' + Math.round(value.layout.rightPanel.maxFraction * 100) + '%，最小 ' + value.layout.rightPanel.minWidthPx + 'px，中心保留 ' + value.layout.rightPanel.centerReservePx + 'px。', '- Modal：视口最小边距 ' + value.layout.modal.minViewportMarginPx + 'px；共享顶层 Escape/Tab 与焦点归还。', ...value.layout.narrowBreakpoints.map((item) => '- ' + (item.maxWidthPx ? '≤' + item.maxWidthPx + 'px：' : '<' + item.belowWidthPx + 'px：') + item.rule), '', '## 控件几何与共享原语', '', ...value.geometry.map((item) => '- **' + item.component + '**：' + item.note + (item.heightPx ? ' · ' + item.heightPx + '×' + item.widthPx + 'px' : item.sizes ? ' · ' + item.sizes.map((size) => size.size + ' ' + (size.heightPx ? 'H' + size.heightPx : '') + (size.radiusPx ? '/R' + size.radiusPx : '') + (size.insetPx ? '/inset' + size.insetPx : '')).join('、') : '')), '', '## 字体排版（要点）', '', ...value.typography.filter((token) => ['font.sans', 'font.code', 'type.markdown-base', 'type.title', 'type.body', 'type.code-block', 'size.content-default', 'size.code-default'].includes(token.id)).map((token) => '- `' + token.cssVar + '` ' + token.label + '：' + token.value), '', '## 来源与证据', '', ...value.sources.map((source) => '- `' + source.package + '`：' + source.files.join('、') + ' — ' + source.usedFor), '', '## 边界', '', ...value.boundaries.map((line) => '- ' + line), '', '下一步：`design_dsh({action:"tokens"})` → `design_dsh({action:"rules"})` → `design_dsh({action:"patterns"})`；设计完用 `design_dsh({action:"audit", css, markup, code})` 与 `design_validate` 双检。'].join('\n')
}

export function renderDshTokens(value) {
  if (!value || value.ok !== true) return 'DSH 令牌读取失败：' + String(value?.error ?? '未知错误')
  const lines = ['# DSH 插件设计令牌 · ' + value.theme + '（DSH ' + value.dshVersion + '）', '', '> 插件在 CSS 中直接消费宿主的 `--dsw-*` 变量；下列值为本机 DSH 安装主题样式中的实际解析值。', '', '## 12 语义槽映射', '', '| 语义槽 | DSH 令牌 | 浅色 | 深色 | 证据 |', '| --- | --- | --- | --- | --- |']
  for (const slot of SLOTS) {
    const mapping = value.mapping[slot.id]
    lines.push('| `' + slot.id + '` | ' + (mapping.cssVar === 'adapter' ? 'adapter' : '`' + mapping.cssVar + '`') + ' | ' + value.lightTokens[slot.id] + ' | ' + value.darkTokens[slot.id] + ' | ' + mapping.evidence + ' |')
  }
  lines.push('', '## 颜色令牌（' + value.counts.colors + '）', '')
  for (const group of ['brand', 'background', 'text', 'border', 'button', 'interactive', 'status', 'focus']) {
    const tokens = value.allTokens.filter((token) => token.group === group)
    if (tokens.length === 0) continue
    lines.push('### ' + group)
    for (const token of tokens) lines.push('- `' + token.cssVar + '` ' + token.label + '：浅 ' + token.light + ' / 深 ' + token.dark)
    lines.push('')
  }
  lines.push('## 圆角 / 焦点 / 动效 / 阴影', '')
  for (const token of value.allTokens.filter((item) => ['radius', 'size', 'motion', 'elevation'].includes(item.group))) lines.push('- `' + token.cssVar + '` ' + token.label + '：' + token.value)
  lines.push('', '## 字体与排版', '')
  for (const token of DSH_TYPOGRAPHY_TOKENS) lines.push('- `' + token.cssVar + '` ' + token.label + '：' + token.value)
  lines.push('', '## 统计与证据', '', '- 共 ' + value.counts.total + ' 个令牌：official-installed-source ' + value.counts.official + ' · adapter ' + value.counts.adapters + '（间距阶梯）。', '- ' + value.evidenceNote, '', '下一步：`design_dsh({action:"export", format:"css"})` 导出命名空间契约；`design_validate` 检查具体 UI；`design_dsh({action:"rules", category:"color"})` 查看用色约束。')
  return lines.join('\n')
}

export function renderDshRules(value) {
  if (!value || value.ok !== true) return 'DSH 规则读取失败：' + String(value?.error ?? '未知错误')
  const lines = ['# DSH 插件设计与交互规则（' + value.count + '/' + value.total + '）', '']
  let category = ''
  for (const rule of value.rules) {
    if (rule.category !== category) { category = rule.category; lines.push('## ' + (CATEGORY_LABELS[category] || category) + '（' + category + '）', '') }
    lines.push('- **' + rule.id + '** ' + rule.title + ' — ' + rule.rule + '（来源：' + rule.source + '）')
  }
  lines.push('', '分类：' + value.categories.map((item) => '`' + item.id + '` ' + item.label + '(' + item.count + ')').join(' · '))
  return lines.join('\n')
}

export function renderDshPatterns(value) {
  if (!value || value.ok !== true) return 'DSH 交互模式读取失败：' + String(value?.error ?? '未知错误')
  if (value.pattern) {
    const p = value.pattern
    const lines = ['# ' + p.name + '（`' + p.id + '`）', '', '> ' + p.intent, '', '## 结构', '', ...p.anatomy.map((line) => '- ' + line), '', '## 关键令牌', '', p.tokens.map((token) => '- `' + token + '`').join('\n'), '', '## 状态', '', p.states.map((state) => '`' + state + '`').join(' · '), '', '## 交互与设计规则', '', ...p.rules.map((id) => '- `' + id + '`'), '', '## 无障碍', '', ...p.a11y.map((line) => '- ' + line), '', '## 避免', '', ...p.pitfalls.map((line) => '- ' + line)]
    return lines.join('\n')
  }
  return ['# DSH 插件交互模式（' + value.count + '/' + value.total + '）', '', ...value.patterns.map((pattern) => '- **`' + pattern.id + '`** ' + pattern.name + ' — ' + pattern.intent + ' · 状态：' + pattern.states.join('/')), '', '用 `design_dsh({ action: "patterns", patternId: "<id>" })` 查看结构/令牌/规则/无障碍/常见错误。'].join('\n')
}

export function renderDshAudit(value) {
  if (!value || value.ok !== true) return 'DSH 设计审计读取失败：' + String(value?.error ?? '未知错误')
  const lines = ['# DSH 插件设计契约审计 · ' + value.verdict.toUpperCase() + '（' + value.score + ' 分）', '', '- 结果：error ' + value.summary.errors + ' · warning ' + value.summary.warnings + ' · findings ' + value.findings.length, '']
  if (value.findings.length === 0) lines.push('未发现启发式规则问题；仍需逐项确认人工清单。', '')
  for (const finding of value.findings) lines.push('- **[' + finding.severity + '] ' + finding.ruleId + '**（' + finding.where + '）— ' + finding.actual + '。期望：' + finding.expected + '；修复：' + finding.fix)
  lines.push('', '## 人工清单', '', ...value.manual.map((item) => '- [ ] ' + item), '', '> ' + value.note)
  return lines.join('\n')
}

export function renderDshExport(value) {
  if (!value || value.ok !== true) return 'DSH 令牌导出失败：' + String(value?.error ?? '未知错误')
  return ['# DSH 令牌导出 · ' + value.format, '', '- 文件：`' + value.filename + '` · ' + value.bytes + ' bytes · 令牌包 `' + value.packVersion + '`', '- ' + value.note, '', '```' + (value.format === 'css' ? 'css' : 'json'), value.content.trimEnd(), '```'].join('\n')
}
