/**
 * Design Hub standards — the machine-readable floor that makes "design quality"
 * executable for any agent.
 *
 * `RULES` is consumed by lib/validate.js. `PRINCIPLES` is embedded in the
 * `design-master` skill. Keep rule ids stable: findings cite them.
 */
export const STANDARDS_VERSION = '0.1.0'

export const SEVERITIES = ['error', 'warning', 'info']

export const RULES = [
  {
    id: 'color.contrast.text',
    category: 'color',
    severity: 'error',
    title: '正文对比度不足',
    description: '正文/次要文本与背景的对比度应 ≥ 4.5:1（WCAG 2.2 AA）。',
    check: 'contrast-text',
  },
  {
    id: 'color.contrast.ui',
    category: 'color',
    severity: 'error',
    title: '品牌色/UI 对比度不足',
    description: '品牌色作为文字或控件边界时应 ≥ 3:1；作为正文应 ≥ 4.5:1。',
    check: 'contrast-ui',
  },
  {
    id: 'color.hardcoded',
    category: 'tokens',
    severity: 'warning',
    title: '存在硬编码颜色',
    description: '颜色应来自令牌；普通声明里的十六进制/rgb/hsl 值应改为 var(--token)。',
    check: 'css-hardcoded-color',
  },
  {
    id: 'color.placeholder-brand',
    category: 'tokens',
    severity: 'warning',
    title: '仍是模板品牌色',
    description: '品牌色仍是 Design Hub 的中性基线值，尚未替换为真实品牌色。',
    check: 'placeholder-brand',
  },
  {
    id: 'token.required-slots',
    category: 'tokens',
    severity: 'warning',
    title: '缺少语义槽位',
    description: '统一令牌契约至少应覆盖 12 个语义槽位。',
    check: 'required-slots',
  },
  {
    id: 'token.dark-parity',
    category: 'color',
    severity: 'warning',
    title: '暗色令牌不完整',
    description: '提供暗色令牌时，颜色语义槽位应与亮色一一对应。',
    check: 'dark-parity',
  },
  {
    id: 'type.min-size',
    category: 'type',
    severity: 'error',
    title: '字号过小',
    description: '正文控件字号不应小于 12px；默认正文建议 14–18px。',
    check: 'type-min-size',
  },
  {
    id: 'space.grid',
    category: 'space',
    severity: 'warning',
    title: '间距脱离网格',
    description: '间距应落在 4px 基数的网格上。',
    check: 'space-grid',
  },
  {
    id: 'state.focus-visible',
    category: 'interaction',
    severity: 'error',
    title: '缺少可见焦点',
    description: '交互控件必须有 :focus-visible 或等效的可见焦点样式，不能只用 outline:none。',
    check: 'focus-visible',
  },
  {
    id: 'motion.reduced',
    category: 'motion',
    severity: 'warning',
    title: '缺少减少动效适配',
    description: '存在 transition/animation 时，应提供 prefers-reduced-motion 降级。',
    check: 'reduced-motion',
  },
  {
    id: 'a11y.alt-text',
    category: 'a11y',
    severity: 'warning',
    title: '图片缺少替代文本',
    description: '内容图片需要 alt；装饰图片使用 alt=""。',
    check: 'alt-text',
  },
  {
    id: 'a11y.button-label',
    category: 'a11y',
    severity: 'error',
    title: '按钮缺少可访问名称',
    description: '按钮需要可见文本，或 aria-label / aria-labelledby。',
    check: 'button-label',
  },
  {
    id: 'a11y.click-target',
    category: 'a11y',
    severity: 'warning',
    title: '非交互元素绑定了点击',
    description: 'div/span 上的 onClick 没有键盘语义，应改用 button/a 或补齐 role/tabIndex/键盘处理。',
    check: 'click-target',
  },
  {
    id: 'css.placeholder-value',
    category: 'tokens',
    severity: 'warning',
    title: 'CSS 中仍是基线值',
    description: '样式里仍使用 Design Hub 的中性基线色，说明令牌尚未品牌化。',
    check: 'css-placeholder',
  },
]

/** Checks a human or agent must make; the validator reports them as `manual`. */
export const MANUAL_CHECKS = [
  {
    id: 'manual.touch-target',
    title: '触控目标 ≥ 44×44px',
    detail: '移动端按钮、图标按钮、列表操作的可点击区域不小于 44px。',
  },
  {
    id: 'manual.color-only',
    title: '状态不只靠颜色表达',
    detail: '错误/成功/选中态同时使用图标、文案或形状，不能只改颜色。',
  },
  {
    id: 'manual.states',
    title: '状态齐全',
    detail: 'hover / active / focus-visible / disabled / loading / empty / error 均有定义。',
  },
  {
    id: 'manual.responsive',
    title: '响应式检查',
    detail: '至少检查 320 / 768 / 1280 三个宽度，无横向滚动与遮挡。',
  },
  {
    id: 'manual.content',
    title: '文案与错误提示',
    detail: '按钮用动词，错误说明原因与下一步，空状态给出行动。',
  },
  {
    id: 'manual.licensing',
    title: '许可与归属',
    detail: '组件、图标、插图的商用许可与署名要求已确认。',
  },
]

export const PRINCIPLES = `## 设计底线（不可妥协）

1. **对比度**：正文 ≥ 4.5:1；大字（≥ 24px 或 ≥ 18.66px 粗体）与 UI 边界 ≥ 3:1。
2. **焦点可见**：键盘焦点必须有 2px 以上、与背景有对比的焦点环；禁止全局 outline:none 且无替代。
3. **语义颜色**：业务代码只消费语义槽位（bg/surface/fg/fg.muted/border/brand），不直接引用原始色阶。
4. **尺度**：间距落在 4px 网格；字号不小于 12px，正文 14–18px；圆角/阴影保持有限集合。
5. **状态完整**：交互控件至少有 default / hover / active / focus-visible / disabled；数据区域至少有 loading / empty / error。
6. **动效克制**：微交互 100–200ms；必须提供 prefers-reduced-motion 降级。
7. **响应式**：移动优先；320px 不横向滚动；正文行宽 45–75ch。
8. **无障碍**：按钮有名称、图片有 alt、表单有 label、错误可被读屏感知。
9. **品牌化**：交付前替换模板基线值；保留来源令牌注释。
10. **可验证**：design_validate 无 error 才允许交付；manual 检查逐项确认。`

export const OUTPUT_CONTRACTS = `## 交付物契约

### DesignDecision（选型与方向）
{
  "context": { "product": "", "audience": "", "platform": "web|mobile", "brand": "", "constraints": [] },
  "direction": { "keywords": [], "references": [], "styleSkill": "" },
  "system": { "id": "", "name": "", "why": "", "rejected": [{ "id": "", "whyNot": "" }] },
  "tokens": { "sourceSystem": "", "overrides": [], "confidence": "high|partial" },
  "risks": [],
  "acceptance": []
}

### PageSpec（页面规格）
{
  "goal": "",
  "sections": [{ "name": "", "purpose": "", "components": [], "tokens": [], "states": [] }],
  "layout": { "grid": "", "breakpoints": [], "maxWidth": "" },
  "a11y": [],
  "responsive": [],
  "openQuestions": []
}

### ReviewReport（验收）
{
  "score": 0,
  "verdict": "pass|warn|fail",
  "findings": [{ "ruleId": "", "severity": "", "where": "", "fix": "" }],
  "manual": [{ "id": "", "status": "done|todo", "note": "" }]
}`

export function ruleById(id) {
  return RULES.find((rule) => rule.id === id)
}
