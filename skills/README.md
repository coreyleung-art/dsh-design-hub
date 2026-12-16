# Design Hub Skills

这些文件是 Design Hub 运行时技能的可移植副本，供其他会话、Agent 框架或仓库直接读取。

| 文件 | 用途 |
|---|---|
| `design-hub-cli.md` | CLI 入口、端点发现、JSON 调用与 CI 用法 |
| `design-master.md` | UI 设计主流程：方向、选型、令牌、规格、验收 |
| `design-review.md` | 现有页面/组件/截图评审 |
| `design-tokens.md` | 令牌导入、语义槽位、主题与暗色迁移 |
| `design-mobile.md` | iOS / Android / HarmonyOS 移动规范、分层令牌、模板与导出 |
| `design-dsh-plugin.md` | DeepSeek Harness 插件 UI / 交互设计：--dsw-* 主题令牌、共享原语、AppFrame 布局、模式与契约审计 |
| `design-a11y.md` | WCAG 与键盘/读屏/表单无障碍 |
| `design-workbench.md` | 文稿、原型修订、画布、资产库 |
| `design-graphic.md` | 平面/印前尺寸、出血、DPI、CMYK |
| `design-3d.md` | GLB/GLTF/OBJ/STL 审阅与交接 |
| `design-video.md` | 视频元数据、字幕、关键帧与版本对比 |

运行时技能由插件在 `ctx.skills.register` 注册；这些 Markdown 是同一内容的文件出口，二者名称与描述一致。

CLI：

```bash
design-hub tools
design-hub skill list
design-hub skill show design-hub-cli
```
