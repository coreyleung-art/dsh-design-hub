# 上游参考快照 NOTICE

本目录保存按开放许可拉取的第三方参考资产，**均按上游 commit 原样下载、未修改**，仅用于 Design Hub AI-native 模块的调研与设计参考，不参与运行时 HTML 原型生成，也不代表上游对 Design Hub 的认可。

拉取日期：2026-12-16（Asia/Shanghai）。拉取方式：`raw.githubusercontent.com/<repo>/<commit>/<path>`。

## openai/apps-sdk-ui

- 来源：https://github.com/openai/apps-sdk-ui
- Commit：`0f00143c7a639906f1621fe58e1b6be7b5bea46d`
- 许可：MIT
- 用途：ChatGPT Apps 官方设计系统令牌与说明参考（React 18+/Tailwind 4）
- 上游目录：`openai/apps-sdk-ui/`

| 文件 | Bytes | SHA-256 |
| --- | ---: | --- |
| `LICENSE` | 1054 | `f26a46776c890b0d7b45d042cb8a78fdca9c4742a5c7fd97f0f53767411b1cc6` |
| `README.md` | 4737 | `377dc5f74ab3e46eb175632b9c6cbf90f3112e67f8c3a25b2c08fb9cfdb56aa4` |
| `.storybook-base/components/tokens.ts` | 50448 | `2bfb33d4e0a3e1bae1ccce393f65aaf57239168ed72216cd8fe458abe84e7038` |

## modelcontextprotocol/ext-apps

- 来源：https://github.com/modelcontextprotocol/ext-apps
- Commit：`ceb8dba531b4b381f9167b850ee30c221c806e8f`
- 许可：Apache-2.0（新贡献）/ MIT（既有贡献）；文档 CC-BY-4.0；详见 LICENSE
- 用途：MCP Apps 官方协议仓库中的最小宿主/应用壳示例，仅结构参考（引用构建期资源，不是完整应用）
- 上游目录：`modelcontextprotocol/ext-apps/`

| 文件 | Bytes | SHA-256 |
| --- | ---: | --- |
| `LICENSE` | 12227 | `0382b0057770ca05e9c350a50aa3b1c1fea84da0bc81d723bf00b9aa841be58a` |
| `README.md` | 18949 | `a0df6303dd07d62321ee51fbf44e3737bb9750d746fd00dc0f5dc64de0819cd0` |
| `examples/basic-host/index.html` | 400 | `faee06cd429c0c174377ced31ffc8aa588846d74febd9cbe553cd8094ae6b686` |
| `examples/basic-host/sandbox.html` | 1033 | `97c0b4a0e9097d5a01d5d1c63b48f27bd6f8e636ddc5bd5052cc7e1a934ea87a` |
| `examples/basic-server-preact/mcp-app.html` | 379 | `586e099d92ede8a0382784b9e2473b8a24336c5b028a7b3a7691bdc5aa3b5df7` |
| `examples/basic-server-preact/README.md` | 2563 | `ed387845f68fe2411bdd86a74e9712d5f6f88d494c5d81df448cee698719f1aa` |

## 再次分发注意

- OpenAI Apps SDK UI：MIT，保留上游 LICENSE 与版权声明；引用其令牌/说明不表示 OpenAI 认证。
- MCP Apps：请以 LICENSE 原文为准（新贡献 Apache-2.0、既有贡献 MIT；文档 CC-BY-4.0）；示例文件引用构建期资源，不可直接当作可运行完整应用或安全沙箱。
- 本目录不包含 HAX/PAIR/Apple/Google/shadcn/AG-UI/A2A 的代码或素材；这些仅作为官方公开资料与模式引用（见模块 `AI_NATIVE_SOURCES` 与调研文档）。

## 未拉取/已评估的标准化资源

- **shadcn/ui AI Elements**（当前官方，复制进项目的 shadcn/ui 组合模式，无 npm 包）：未直接拉取代码；作为界面模式分类参考。
- **Vercel AI Elements**（Apache-2.0）：README 标明迁移到 shadcn/ui、2026 年 11 月底弃用，故不拉取旧组件。
- **AG-UI**（MIT）、**A2A**（Apache-2.0）、**MCP Tasks**（2025-11-25 experimental）：协议/概念参考，未复制 SDK。
- **Microsoft HAX Playbook**、**Apple HIG Generative AI**、**Google PAIR People + AI Guidebook v2**：仅作官方指南引用/转述；不复制其非代码素材。
