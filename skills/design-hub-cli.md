---
name: design-hub-cli
description: "Design Hub CLI：在任意会话/终端里调用设计中心的目录、选型、令牌、验收、文稿、原型、画布、资产与多域审阅；用 design-hub tools 发现命令，用 key=value 或 JSON 传参。"
whenToUse: "当其他会话或脚本需要在不加载 design_* 工具的情况下调用设计中心，或需要把设计能力接进 CI、批处理、外部 Agent 时使用；直接做当前会话的 UI 设计仍优先用 design-master 等工具。"
---

# Design Hub CLI

把设计中心的 **21 个工具** 暴露为本地 CLI；CLI 与 Agent 工具共用同一套 Host 实现。AI 首次进入直接调 `design_entry`（Agent 工具）或下面的 `design-hub entry`（CLI），一次获取能力地图、工具索引与模块目录。

## 统一入口

先运行：

```bash
design-hub entry
design-hub entry 移动端手势组件        # 按自然语言目标返回执行路线
design-hub entry --json                # 机器可读能力地图（含 tools / modules / routes）
```

它输出当前端点、21 个工具、10 个技能与领取方式，并调用 Host 的 `design_entry` 返回能力地图、25 个部件/手势模块、8 个移动模板与 8 个流程样板、8 个页面配方、场景路由与护栏；完整说明见包内 `ENTRY.md`。

## 发现与调用

```bash
design-hub tools
design-hub call design_entry section=modules
design-hub call design_entry goal="移动端手势组件"
design-hub mobile action=components category=gesture
design-hub catalog '{"query":"dashboard"}'
design-hub validate --file audit.json
design-hub asset action=stats
```

如果 PATH 里没有 `design-hub`，用稳定启动器：

```bash
~/.dsh/design-hub/design-hub.cmd tools
```

Windows 也可直接调用包内 `bin\design-hub.cmd`。

别名：catalog / bridge / validate / plan / recipe / tokens / context / export / artifact / asset / prototype / evidence / gate / graphic / 3d / video / run / board / registry。

## 端点

CLI 依次读取：

1. `--url`；
2. `DESIGN_HUB_URL`；
3. `~/.dsh/design-hub/cli-endpoint.json`；
4. `./.design-hub/cli-endpoint.json`。

Host 在注册路由时自动写 3；其他会话通常无需配置。

## 常见工作流

```bash
# 选型 + 计划
design-hub plan brief="后台数据看板" framework=vue density=compact

# 令牌验收
design-hub validate --file tokens-and-css.json

# 文稿 / 原型 / 画布
design-hub artifact action=list
design-hub prototype action=list
design-hub board action=get id=board-xxxx

# 生成运行：预检 / 队列 / 历史 / 锁 / 快照
design-hub run action=preflight baseUrl=http://127.0.0.1:8188
design-hub run action=queue baseUrl=http://127.0.0.1:8188
design-hub run action=history
design-hub run action=lock id=run-xxxx

# 资产库
design-hub asset action=query text=hero
design-hub asset action=provenance id=ast_xxxx
design-hub asset action=compare id=ast_a compareId=ast_b
```

## 约束

- 只通过本地 Host 通信，不把凭据写进命令行；
- 预览、截图、3D/视频渲染仍由 Design Hub 的 Web 面板/工具完成；
- 写操作（artifact/prototype/asset/gate/board）与 Agent 工具权限一致；
- 输出是 JSON，失败时退出码为 1，可直接接 CI。
