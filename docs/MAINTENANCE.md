# 版本、发布与本地同步维护手册

本手册约束 Design Hub 后续每次升级：代码、线上仓库、本地安装与升级日志必须一起收口。

## 1. 当前仓库与本地安装关系

- 工作副本：本机 clone 出来的 `dsh-design-hub` 仓库目录（只用于开发与发布；实际绝对路径用 `node scripts/release.mjs status` 查看，不在文档里写死）。**DSH profile 不再链接开发工作树**，避免保存中的半成品文件被重载直接加载。
- 主远端 `origin`：`https://github.com/coreyleung-art/dsh-design-hub`。
- Gitee 镜像 `gitee`：`https://gitee.com/coreyleung/dsh-design-hub`（2026-12-15 经授权创建为私有镜像，`main` 随发布同步）。
- 本机 profile：`%USERPROFILE%\.dsh\profiles\desktop`（或当前 `DSH_PROFILE_DIR`）。其 `package.json` 中 `"dsh-design-hub": "link:<runtime>/current"`，`node_modules\dsh-design-hub` 也指向稳定运行入口 `~\.dsh\design-hub\installed\current`（目录联接/符号链接，实际由 `DESIGN_HUB_RUNTIME_ROOT` 覆盖）。
- 稳定运行态：`~\.dsh\design-hub\installed\releases\<version>\` 是 `npm pack` 文件清单的只读副本（不含 `.git`/未跟踪文件，不原地覆盖）；`installed\current` 指向当前激活版本。开发仓库改动后**不会自动进入运行态**，必须走 `release:publish` 的“打包 → 安装到新版本目录 → 切换 current”步骤，再重载/重启 DSH。旧版本保留以便回滚。
- 稳定 CLI：`~\.dsh\design-hub\design-hub.cmd`；Host 端点写入 `~\.dsh\design-hub\cli-endpoint.json`。

未经维护者明确决定，不要改写 Git 历史、强制推送或删除历史版本；优先追加提交或回滚提交。

## 2. 一次升级的标准流程

1. **同步并检查工作区**：`git status`、`git fetch origin`（含 Gitee 时也检查其 `main`）。若远端已前进，先合并而不是覆盖。
2. **实现升级**：数据更新优先改 `lib/mobile-data.js`、`lib/mobile-templates.js` 与相关来源说明；不要直接搬运专有字体、图标、截图、Figma Kit 或 SDK。官方值/适配值必须继续区分 `official` / `official-source` / `adapter`，并更新 `reviewedAt`。
3. **测试**：`node scripts/verify.mjs`。默认运行全部确定性测试，并显式跳过依赖真实浏览器的视觉证据测试；可用 `node scripts/verify.mjs --browser` 在具备可用 Chrome/Edge 的环境强制启用。视频帧测试在 ffmpeg 或测试素材缺失时自动跳过。
   涉及移动导出格式改动时再加做原生验收：`node scripts/native-acceptance.mjs --out <dir>`。Android 需设置 `ANDROID_HOME` 指向 SDK；HarmonyOS 需先加载含 `hvigorw` 的环境（或设置 `HVIGORW`/`DEVECO_SDK_HOME`）；Swift 在 `swiftc` 可用时自动编译。缺失工具链会明确标记 SKIP，不能把 SKIP 计为通过。
   改动移动 HTML 样板时：先 `node scripts/build-mobile-templates.mjs` 重新生成 `templates/mobile/*.html`，再跑 `node tests/mobile-scaffold.test.mjs`（默认随 `verify` 自动运行）；有独立 `chrome-headless-shell` 时用 `node scripts/mobile-scaffold-acceptance.mjs --browser <path> --out <dir>` 跑真实浏览器回归。Windows 上若常驻 Chrome GUI 正在运行，普通 Chrome 的 headless 可能退出 21；本仓库支持 `DSH_DESIGN_BROWSER=<chrome-headless-shell.exe>` 让 `lib/evidence.js` 使用独立 headless shell（自动补 `--no-sandbox`、省略不兼容的 `--headless=new`、临时 profile 放在项目 evidence 目录内），可用 `node scripts/verify.mjs --browser` 一并运行 evidence 测试。详细结果与限制见 `docs/mobile-scaffolds.md`。
   改动移动组件与交互模块库时：`build-mobile-templates.mjs` 同时生成 3 个 `templates/mobile/component-kit-<platform>.html`；运行 `node tests/mobile-kit.test.mjs`（检查 25 模块、5 分类、3 个 kit、75 个单模块 demo 的生成与同步），并用 `node scripts/mobile-kit-acceptance.mjs --browser <path> --out <dir>` 跑真实浏览器回归（模块交互含 Pointer Events 手势实测 + 75 demo smoke）。新增或修改 `lib/mobile-kit.js` 的 `DEFS` 后同步更新元数据测试、文档与预览图；手势模块必须同时提供非手势等价入口并在真实浏览器验证，详细说明见 `docs/mobile-kit.md`。
   改动 AI 入口或工具/模块清单时：`lib/entry.js` 是 AI-native 能力地图的唯一汇总源；新增工具、技能、模板、流程样板、部件模块或页面配方后，同步更新 `TOOL_GUIDE` / `SKILL_GUIDE` / 路由与工作流、`lib/plugin-registry.js` 的 tools、`skills/design-master.md`、`ENTRY.md` 和 README 数量，并运行 `node tests/entry.test.mjs`（84 项：检查 22 工具、11 技能、22 设计系统 / 23 引擎、7 个登录交互原型模板、5 个跨 App 授权登录逻辑模板、模块清单与 registry/技能副本一致、DSH 插件路线、登录/授权路线、目标路由与各 section）。该入口同时暴露为 Agent 工具 `design_entry`（CLI：`design-hub entry [目标] [--json]`）与全局提示/design-master 技能的“进入后第一步”；模块清单从移动目录实时汇总，不要在文档里手写一份会漂移的副本。
   改动工具 schema / 新增工具后必须同步 MCP 适配器：运行 `node scripts/build-mcp-manifest.mjs` 重新生成 `lib/mcp-tool-manifest.json`（从真实 `describeDesignHubTools()` 定义生成；静态清单让 MCP 客户端启动探测时无需等待 Host），再运行 `node tests/mcp.test.mjs`（91 项：清单与真实定义逐项一致、stdio 握手/版本协商、tools/list、tools/call 经 fake Host 验证 render=1/isError/JSON 回退/HTTP 错误、工具集裁剪、回环端点限制、离线静态清单、CLI `design-hub mcp --print-config` 与 package bin/files）。修改 `/design-hub/cli` 的 `?render=1` 渲染行为时同步检查 `renderToolResult()`；MCP 调用与原生工具共用 Host，不要在 `lib/mcp-server.js` 重实现业务逻辑。MCP 协议/传输/工具集/安全边界变化需同步 `docs/mcp.md`、`skills/design-hub-cli.md`、`lib/skill.js` 内嵌 CLI 技能副本与 README；新增工具时同步 `MCP_TOOL_PROFILES` 与 `lib/entry.js`/registry。验证兼容性可用 profile 中 `@modelcontextprotocol/sdk` 客户端与 DSH 自带 `@modelcontextprotocol/client`（详见 `docs/mcp.md`）。
   改动 DSH 插件设计引擎时：令牌/规则/模式数据在 `lib/dsh-design.js`（`DSH_REFERENCE` 记录 DSH 版本、包名与快照日期；official-installed-source 与 adapter 证据必须分开）；新增/修改目录系统与引擎需同步 `lib/catalog.js`、`docs/dsh-plugin-design.md`、`skills/design-dsh-plugin.md`、`lib/entry.js`、`lib/plugin-registry.js`、README/ENTRY 的 22 系统 / 23 引擎 / 22 工具 / 11 技能计数，并重新运行 `node scripts/build-mcp-manifest.mjs`（manifest 会变）。原生工具注册统一从 `designHubToolFactories(ctx)` 循环注册（v2.38.1 起重构），不要再单独手工维护原生注册列表；`design_bridge` 对 `dsh-plugin` 的 12 槽值来自 `dshTokenPack()`（v2.38.2 起，不得回退为通用蓝色基线）；新增工具后运行 `node tests/dsh-design.test.mjs`（82 项，含 `apply()` 覆盖全部工厂工具与 DSH bridge 真实浅/深色值的回归检查）与 `node tests/entry.test.mjs`、`tests/mcp.test.mjs`、`tests/skills.test.mjs`；升级 DSH 后先重新核对本机 `@deepseek-ai/dsh-client-ui-theme` 的 `design-platform.css` / `base.css` / `focus.css` / `gradient-shadow-text.css` 与 `ui-primitives` / `ui-layout` README，再更新令牌值与规则。
   改动登录交互原型或跨 App 授权登录模板时：交互原型数据与 5 个逻辑模板（`identity-chain` + `wecom`/`wechat`/`douyin`/`alipay`，11 变体/19 状态/16 安全规则）+ 29 个官方来源在 `lib/mobile-auth-data.js`；原型 HTML 生成器、流程解析与渲染在 `lib/mobile-auth.js`；动作接线在 `lib/mobile.js` / `index.js` / `lib/entry.js`。新增/修改模板或 provider 变体需同步 `docs/mobile-auth.md`、`skills/design-mobile.md`、`lib/plugin-registry.js`、README/ENTRY 与 `scripts/verify.mjs` 的必需文件；schema 变化后重新运行 `node scripts/build-mcp-manifest.mjs`。必须区分官方公开事实（附 URL/更新日期/“以官方页面为准”）与 Design Hub adapter（安全编排、状态机、账号决策）；不要声称模板是可直接上线的 SDK/后端，也不要编造未核对字段。测试：`node tests/mobile-auth.test.mjs`（170 项：数据完整性、7×3 原型生成/脚本编译/自包含、四家事实与边界、渲染/动作/schema）、`node tests/entry.test.mjs`（85 项）、`tests/mcp.test.mjs`（93 项）、`node tests/mobile-auth-components.test.mjs`（192 项）；provider 文档更新后先重新取证并复核时间敏感/资格条件字段。
   改动授权标准部件/契约时：8 个 P0 部件与 HTML 演示在 `lib/mobile-auth-components.js`；8 个 P1 账号安全与恢复部件（账号恢复/二次验证/风控挑战/设备会话/多账号切换/游客升级/通知偏好/第三方 SDK 清单）在 `lib/mobile-auth-p1-components.js`；17 个错误码（AuthErrorTaxonomy）、Provider 信号映射、AuthProviderAdapter 契约/能力声明/17 个一致性场景在 `lib/mobile-auth-contracts.js`；动作接线同样在 `lib/mobile.js`、`index.js`、`lib/entry.js`、`lib/skill.js`、`lib/mcp-server.js`、`lib/mcp-tool-manifest.json`、`lib/plugin-registry.js`；文档 `docs/mobile-auth-components.md`；测试 `tests/mobile-auth-components.test.mjs`。新增/调整错误码需同步 `AUTH_CONFORMANCE_CASES`、组件 `errorBindings` 与测试，并运行 `node scripts/build-mcp-manifest.mjs` + `node scripts/verify.mjs`。P1 8 个账号安全与恢复部件与三端演示在 `lib/mobile-auth-p1-components.js`；AI-native 模块（`lib/ai-native-data.js` + `lib/ai-native-templates.js` + `lib/ai-native-audit.js` + `lib/ai-native.js`，19 条启发式审计规则与 Host 内 save-prototype）与 P2 扩展 Provider 标准件在 `lib/mobile-auth-p2-data.js` + `lib/mobile-auth-p2.js`，文档 `docs/mobile-auth-providers.md`，测试 `tests/mobile-auth-p2.test.mjs`（70 项）；`phase=P0|P1` 过滤、`auth-components`/`auth-component`/`auth-kit`/`entry`/skill 计数（当前 16 部件/7 类/48 独立演示）与测试 `tests/mobile-auth-components.test.mjs`（319 项）需同步。Provider 能力中 `unknown/to_verify` 项不得在未核对官方文档前改成确定值。
4. **准备版本**：把本版本 Markdown 变更说明写入临时文件，然后：

   ```powershell
   node scripts/release.mjs prepare 2.32.0 --notes-file .\release-notes.md
   ```

   该命令只更新 `package.json`、`index.js` 的 `CLI_VERSION`、`lib/plugin-registry.js` 的 design-hub 版本与 `CHANGELOG.md`，不会自动提交。
5. **检查并合并到 main**：审阅 `git diff`，确保 `verify` 通过，把发布提交合并到 `main`（可在功能分支提交后 `git switch main; git merge --ff-only <branch>`）。
6. **发布与同步**：在 `main` 上执行：

   ```powershell
   node scripts/release.mjs publish
   ```

   它会依次：运行 `verify` → 提交未提交的发布改动 → 推送 `origin main` → 若存在 `gitee` remote 则推送 `gitee main` → **把发布包安装到稳定目录 `installed/releases/<version>`、切换 `installed/current` 并把 profile 指向稳定 current**（`scripts/runtime-install.mjs`；幂等，不覆盖已有 live release，profile 首次切换前自动备份）→ 检查本地 profile 安装版本与当前运行 Host → 写入本地升级日志。需要只发布仓库、不更新本机运行态时可加 `--no-runtime-install`。
7. **让运行态生效**：发布完成后必须重载插件/重启桌面应用，因为 Host 进程不会自动从旧 loaded 模块切到新 release 文件（且 `/design-hub/cli?render=1` 等 Host 侧改动需要新模块生效）。**切换稳定运行目录后的重载必须让插件真正重新 import**：用 `plugin_manager` 连续执行 `set_plugin(target: 'include:design-hub', enabled: false)`（确认 `changed: true`）再 `set_plugin(target: 'include:design-hub', enabled: true)`（确认 `changed: true`），或直接重启 DSH。单纯对已启用插件调用 `set_plugin(enabled: true)` 是幂等 no-op（`changed:false`），不会重新加载新的 release 真实路径；判断是否切到稳定运行态可看 `~\.dsh\design-hub\design-hub.cmd` 是否指向 `installed\releases\<version>\bin\design-hub.mjs`，以及 `node scripts/install-runtime.mjs status` 的 `profileRealPath`。若重载后 Host 条目暂时缺失或 CLI 端点失联，请重启 DSH 再检查。重载后再次运行 `node scripts/release.mjs publish`（幂等）以记录 runtime 与本地包版本一致，再核对：

   ```powershell
   & "$env:USERPROFILE\.dsh\design-hub\design-hub.cmd" entry
   & "$env:USERPROFILE\.dsh\design-hub\design-hub.cmd" mobile action=list
   node scripts/release.mjs status
   ```

   确认 Host 工具数含 `design_mobile`、CLI 显示新版本，再关闭本轮升级。
8. **失败处理**：若 push 失败，提交仍留在本地；`publish` 返回非零并写 `publish-push-failed` 日志。恢复网络/凭据后重新运行 `publish`（幂等：无新改动时不会重复提交，会重试推送）。若 verify 失败，不会提交或推送。若 runtime 安装失败，`publish` 返回非零并写 `publish-runtime-install-failed`；`scripts/runtime-install.mjs` 会尽量恢复 profile 备份与旧 current 链接，修复后重跑 `publish`。独立回滚运行态用 `node scripts/install-runtime.mjs rollback`（恢复上一版本；首次迁移的回滚会恢复原 profile 依赖/锁文件/旧开发链接），随后重载 Host。

> 当前 `release:publish` 只在 `main` 分支运行。可用 `node scripts/release.mjs status` 随时查看版本、分支、远端是否脱敏、本地安装版本与运行 Host 状态。

## 3. 版本与日志位置

| 内容 | 位置 |
|---|---|
| 版本号（三处同步） | `package.json`、`index.js` 的 `CLI_VERSION`、`lib/plugin-registry.js` 的 design-hub 条目 |
| 版本变更日志（仓库内） | `CHANGELOG.md` |
| 本地升级审计（每次 publish 追加一行 JSON） | `~\.dsh\design-hub\upgrade-log.jsonl` |
| 测试与结构核验 | `node scripts/verify.mjs`（可加 `--json`） |
| 本地 profile 解析检查（含稳定运行态） | `node scripts/release.mjs status`、`node scripts/install-runtime.mjs status` |
| 稳定运行态、备份与安装状态 | `~\.dsh\design-hub\installed\releases\<version>\`、`installed\current`、`installed\install-state.json`、`installed\backups\profile-*` |
| 移动规范与来源 | `docs/mobile-design-research.md`、`docs/mobile-research/`、`lib/mobile-data.js` |

`upgrade-log.jsonl` 记录时间、事件、版本、提交、各远端推送结果、测试结果、本地安装版本与运行 Host 版本；不记录任何访问令牌或带凭据的 URL。`CHANGELOG.md` 随发布提交进入两个远端。

## 4. 凭据、远端与 npm

- Gitee 推送时才从环境变量 `GITEE_TOKEN` 或 Connector Hub 凭据库读取令牌，只在子进程参数内存中用于 Basic Auth，不写入 Git remote、配置、仓库或日志。`GITEE_USERNAME` 可覆盖账号，默认从远端 URL 解析。
- 不要把令牌写进 remote URL、README、测试夹具或提交信息。`verify` 会对常见凭据形态做基础筛查，但上线前仍应使用平台密钥扫描。
- 当前 npm 包名为 `dsh-design-hub`，审计时 `npm view dsh-design-hub` 返回 404，GitHub workflow 只在推送 `v*` 标签时尝试发布。**普通升级只推 `main`，不要随手打标签**；待 npm 可信发布配置和包名可用后，再单独走发布工单。
- Gitee 镜像为私有；GitHub 为公开源仓库。如果未来调整可见性或创建组织仓库，应同步更新本节与 remote 配置。

## 5. 回滚与数据更新

- **回滚发布**：`git revert <commit>` 后重新走 `verify → publish`，不要 `reset --hard` 强推。
- **回滚运行态**：`node scripts/install-runtime.mjs rollback` 恢复最近一次 profile/current 变更（随后重载 Host）；首次迁移的回滚会恢复 profile `package.json`、`pnpm-lock.yaml` 与指向开发仓库的旧 `node_modules` 链接。`installed/releases` 的旧版本不会被自动删除，确认无需回滚后再人工清理。
- **运行态安装测试**：`tests/runtime-install.test.mjs` 用临时 fixture 覆盖 npm pack 清单复制、`.git`/未打包文件不进入 release、同版本不同内容不覆盖 live release、幂等重复安装、profile package/lock/link 迁移、回滚恢复字节级原文与拒绝替换真实目录。改动 `scripts/runtime-install.mjs` 或 `scripts/install-runtime.mjs` 后运行 `node tests/runtime-install.test.mjs` 与 `node scripts/verify.mjs`。
- **更新移动规范快照**：先在 `docs/mobile-research/` 更新对应报告/JSON 与访问日期，再更新整理脚本或 `lib/mobile-data.js`，运行 `node tests/mobile.test.mjs` 与 `node scripts/verify.mjs`。来源缺失、`sourceIds` 断链或模板令牌无法解析都会导致数据校验失败。
- **零依赖原则**：当前移动模块不需要新增运行时 npm 依赖；Style Dictionary、Material Color Utilities 等只作为后续可选编译后端，不应为了“看起来齐全”把整套第三方源码拷进仓库。
- **验收证据**：涉及界面改动的升级，除自动化测试外应在 DSH Web 面板的「移动规范」页做一次人工检查（三端切换、令牌状态标识、模板详情）。若浏览器证据测试因环境不可用而跳过，应在发布说明中如实写明，不把跳过当作通过。
