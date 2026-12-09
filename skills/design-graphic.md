---
name: design-graphic
description: "平面与印前：海报、传单、社媒、画册、包装的成品尺寸、出血、安全区、DPI、CMYK/ICC 与预检；不渲染 PDF、不做 ICC 转换。"
whenToUse: "当任务涉及海报/传单/画册/包装/社媒图、印刷交付、出血/DPI/CMYK/PDF-X 检查时使用；纯 Web UI 不需要。"
---

# Design Graphic

把平面稿从“看起来能印”推进到“尺寸、出血、色彩、分辨率可交付”。它不替代 Illustrator/InDesign，也不做 PDF 渲染或 ICC 转换。

## 流程

1. `design_graphic({ action: 'formats' })` 选格式；或给自定义尺寸。
2. `design_graphic({ action: 'plan', formatId, pages, images })` 得到尺寸/出血/安全区/DPI/色彩/风险。
3. 将返回的 plan 写进 Artifact：
   `design_artifact({ action: 'add', paths, print: plan.plan })`
4. 交付前：
   `design_graphic({ action: 'preflight', artifactId })`
   或直接传 `print` + `images`。
5. error 必须修复；warning 逐项确认；manual 由人确认。

## 预检规则

- 印刷稿 DPI ≥ 300；屏幕稿按用途。
- 出血 ≥ 3mm；安全区 > 0。
- 印刷稿 CMYK；屏幕稿 RGB。
- 图片有效 DPI = 像素宽 / (置入宽度 mm / 25.4)。
- 字体需嵌入或转曲；PDF/X 按印厂要求。
- 画册页数过多时拆分评审。

## 边界

- 不做真实色彩转换、拼版、陷印、专色分色、PDF 预检。
- 不替代印厂合同样与打样。
- 不确定的纸张/工艺/ICC 必须问印厂，不要编造。
