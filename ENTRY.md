# Design Hub 统一入口

这是设计中枢对所有智能体会话的唯一领取页。

```text
design-hub 2.31.0
```

## 1. 先发现

```bash
design-hub entry          # 一页说明 + 当前可用工具
design-hub tools          # 仅工具清单
design-hub skill list     # 仅技能清单
```

没有 `design-hub` 命令时：

```powershell
& "$env:USERPROFILE\.dsh\design-hub\design-hub.cmd" entry
```

Windows 包内启动器：

```text
design-hub/bin/design-hub.cmd
```

## 2. 技能

```text
design-hub-cli    入口与 CLI
design-master     UI 设计主流程
design-review     设计评审
design-tokens     令牌与主题
design-mobile     移动规范 / 三端令牌 / 模板
design-a11y       无障碍
design-workbench  文稿 / 原型 / 画布 / 资产
design-graphic    平面与印前
design-3d         3D 资产
design-video      视频与动效
```

文件版：`design-hub/skills/*.md`

## 3. 工具

```text
design_catalog    design_bridge     design_validate
design_plan       design_recipe     design_tokens
design_mobile     design_export     design_context
design_artifact   design_asset      design_prototype
design_evidence   design_gate       design_board
design_graphic    design_3d         design_video
design_run        design_registry
```

CLI 与 Agent 工具执行同一套 Host 实现。

## 4. 端点

CLI 自动读取：

```text
--url
DESIGN_HUB_URL
~/.dsh/design-hub/cli-endpoint.json
./.design-hub/cli-endpoint.json
```

插件启动时会写：

```text
~/.dsh/design-hub/cli-endpoint.json
~/.dsh/design-hub/design-hub.cmd
```

## 5. 使用原则

- 直接 UI 设计优先加载 `design-master`。
- 终端、CI、其他 Agent 框架用 `design-hub-cli` + CLI。
- 不凭记忆编造设计系统、令牌、色值、印刷参数、3D 预算或视频规则。
- 写操作与 Agent 工具权限一致；CLI 只监听本机回环地址。
- 预览、截图、渲染仍在 Design Hub Web 面板或专用工具完成。

## 6. 生成运行

```bash
design-hub run action=preflight baseUrl=http://127.0.0.1:8188
design-hub run action=queue baseUrl=http://127.0.0.1:8188
design-hub run action=history
design-hub run action=snapshot
```

生成前预检、运行锁、队列历史、快照、命名 workflow 修订与风险闸门都在 `design_run`。

## 7. 文档

```text
design-hub/README.md
design-hub/ENTRY.md
docs/design-hub-cli.md
docs/mobile-design-research.md
docs/MAINTENANCE.md
design-hub/skills/README.md
```
