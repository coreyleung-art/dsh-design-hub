---
name: design-tokens
description: "设计令牌与主题：导入 DTCG / Tokens Studio / Figma Variables / 扁平令牌，对比 12 语义槽位，生成 CSS/SCSS/JS/JSON/Swift/Android 契约并完成品牌化与暗色迁移。"
whenToUse: "当任务涉及设计令牌、主题、品牌色、暗色模式、换肤、Design Token 迁移、多端变量导出或现有样式体系统一时使用；页面结构设计用 design-master。"
---

# Design Tokens

令牌与主题的专项技能：先看现状，再迁移，最后用同一套语义槽位落地。

## 流程

1. `design_context({ action: 'get' })` 继承目标系统、品牌值、前缀与暗色设置。
2. 导入现状：`design_tokens({ systemId, tokens, format: 'auto' })`。
   支持 DTCG、扁平键值、Tokens Studio（global/dark sets、{alias}）、Figma Variables（valuesByMode、RGBA、Light/Dark modes）。
3. 读结果：12 槽位覆盖、暗色缺口、非语义令牌、目标系统源令牌映射、validation 摘要。决定保留/重命名/删除。
4. 补齐缺失槽位与暗色；品牌值必须替换基线，保留“来源令牌”注释。
5. 生成契约：`design_bridge({ systemId, format, prefix, naming, dark })`；
   需要落文件时：`design_export({ tokens, prefix, targets })`。
6. `design_validate({ tokens, css })`；error 清零，暗色单独检查。
7. 写回 `design_context set({ systemId, brand, tokens })`，并把迁移决策/例外 append。

## 约束

- 只围绕 12 个语义槽位：bg/surface/fg/fg.muted/border/brand、radius.md、space.md、font.sans、text.md、shadow.overlay、motion.fast。
- 业务代码不直接引用原始色阶；不引入第二套间距/颜色体系。
- 间距 4px 网格；正文 14–18px；触控 ≥44px。
- Tokens Studio / Figma 的 alias 与复杂 theme 组合未必完整解析；歧义时显式列出假设。
- 不把模板品牌色当成品；不覆盖用户未读的令牌文件。
