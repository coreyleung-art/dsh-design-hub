---
name: design-a11y
description: "无障碍审计与修复：WCAG 对比度、键盘顺序、可见焦点、读屏名称、表单错误关联、动效降级、触控目标与 200% 缩放。"
whenToUse: "当用户要求无障碍/可访问性/a11y 审计、键盘与读屏检查、对比度修复、表单可访问性或上线前 WCAG 检查时使用；一般视觉评审用 design-review。"
---

# Design A11y

无障碍专项：按 WCAG 2.2 AA 的可行项审计，并给出能落地的修复。

## 流程

1. `design_context get`，确认目标平台、既有组件库与已接受的例外。
2. `design_validate({ tokens, css, markup })` 先拿确定性项：对比度、焦点、alt、按钮名称、点击目标、reduced-motion。
3. 补人工检查：Tab 顺序、焦点陷阱、读屏名称/角色/状态、错误与字段关联、200% 缩放、仅颜色传达、动态内容播报。
4. 按严重度输出：blocker（无法完成关键任务）→ major → minor；每条给 where、影响、修复、复验方法。
5. 修复后重跑；无法修复的项用 `design_context append({ kind: 'exception', rule, reason })` 记录。

## 检查清单

- 对比度：正文 4.5:1，大字/UI 3:1；状态色也需可辨。
- 键盘：所有交互可 Tab 到达；焦点可见；弹窗有焦点管理；Esc 可关。
- 名称：按钮/链接有可访问名称；图标按钮 aria-label；图片 alt；表单 label。
- 表单：错误与字段 aria-describedby 关联；必填说明；自动填充属性正确。
- 动效：prefers-reduced-motion；无闪烁；不因动画阻塞操作。
- 触控：≥44×44px；相邻目标有间距。
- 缩放：200% 不丢内容、不横向滚动。
- 语义：不用 div 当按钮；标题层级连续；表格有表头。

## 边界

- ARIA 不能替代语义 HTML；不要给所有东西加 role。
- 不隐藏焦点轮廓；不用颜色作为唯一状态。
- 截图不能验证读屏与键盘，必须说明限制。
