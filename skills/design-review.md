---
name: design-review
description: "设计评审：检查现有页面、组件、截图或 UI 代码的视觉质量、状态覆盖、响应式与可访问性，输出带 ruleId/where/fix 的 ReviewReport；默认不改代码。"
whenToUse: "当用户要求“看看这个页面/组件/截图哪里不对”“评审设计”“上线前检查 UI”或需要一份可执行的 UI 质量报告时使用；从零设计用 design-master。"
---

# Design Review

只评审，默认不改代码。目标是把“感觉不对”变成可定位、可修复、可复验的 ReviewReport。

## 流程

1. 先 `design_context({ action: 'get' })`，继承系统、品牌、例外与已有评审。
2. 明确范围：页面/组件、视口（320/768/1280）、目标用户、是否含暗色。截图缺少状态时先说明限制，不臆造。
3. 有 CSS/HTML/JSX 时调用 `design_validate({ tokens, css, markup })`，拿到确定性 findings。
4. 截图无法解析 CSS 时，按 manual 清单人工核对：对比度、焦点、触控 44px、状态齐全、不只靠颜色、320/768/1280、文案、许可。
5. 每条 finding 给：ruleId（或 manual id）、severity、where、expected、actual、fix。按 error → warning → manual 排序。
6. 输出 ReviewReport，并给 3–5 条优先修复顺序；不要只给总分。
7. 用户同意后，用 `design_context append({ kind: 'review', score, verdict, summary })` 记录。

## 必查

- 正文 4.5:1、大字/UI 3:1；焦点可见；键盘可达；图标按钮有名称；表单有 label/错误关联；图片有 alt。
- 状态：default / hover / active / focus-visible / disabled / loading / empty / error。
- 响应式：320 不横向滚动；768 重排；1280 行宽 45–75ch。
- 动效：prefers-reduced-motion；不因动效丢失信息。
- 文案：错误可行动、按钮动词明确、空态有下一步。

## 边界

- 不把 warning 当通过；error 必须修。
- 不为了“高级感”牺牲对比度或可读性。
- 不在未读代码/未看截图时下结论。
- 不改代码，除非用户明确要求；改完必须重新跑验收。
