# 标准 CLI 入口 · design-hub register-asset

CLI 与 MCP 服务、原生工具共用同一个 Host 实现，行为、校验、幂等、回执完全一致。标准命令：

```bash
design-hub register-asset --file request.json --projectPath "D:/work/my-project" --libraryRoot "D:/work/library" --json
design-hub register-asset --file request.json projectPath="D:/work/my-project" dryRun=true --json
```

或等价的工具别名：

```bash
design-hub asset action=register --file registration.json --json
design-hub call design_asset --file registration.json --json   # 文件内需含 action:"register"
```

- `register-asset` / `asset-register` 会自动设置 `action="register"`（即使文件里漏写或写了别的 action）；之后经 `design-hub call design_asset` 发送给 Host。
- `--file <path>`：读取 JSON 对象（标准请求 payload，例如 [`../examples/request.json`](../examples/request.json)）；也可用 `--file` 指定包含 `registration` 或扁平字段的文件。带 UTF-8 BOM（Windows PowerShell `Set-Content -Encoding UTF8` / 记事本）也可读取；文件必须是 JSON 对象。
- **`--file` + 显式参数可组合**：`--file` 提供基础参数，命令行上的 `--projectPath <值>`、`--libraryRoot <值>`、`--dryRun` 或 `key=value` 覆盖同名项（v2.49.2 起；早期版本 `--file` 存在时忽略其它参数）。
- `--json`：紧凑 JSON 输出（适合管道/CI）；不加时为 2 空格缩进 JSON。
- 也可用 `key=value` 扁平传参（不经文件）：`design-hub register-asset projectPath="D:/work/proj" title="用户反馈管理台原型" path="dist/admin.html" kind=prototype role=prototype dryRun=true --json`；长选项 `--title`、`--path`、`--kind`、`--role`、`--dryRun` 等也会转换为同名 `key=value`。
- 指定库根（管理/测试）：`libraryRoot=<path>`；也可用环境变量 `DSH_DESIGN_LIBRARY`。项目根缺省为当前工作目录，建议显式 `projectPath`。
- 端口/端点由 `design-hub endpoint` / `DESIGN_HUB_URL` 决定；CLI 只连接本机 Host。

## 标准输出（`register-asset` 专用）

`register-asset` 的 stdout **直接输出标准登记信封**（与 `design_asset` 工具返回值一致，不再包一层 CLI `{ok,tool,result}`；MCP `tools/call` 则返回同一结果的渲染文本 `content[0].text`，见 mcp/README.md）：

```json
{"ok":true,"action":"register","contract":"design-hub.asset-registration/v1","schemaVersion":"1.0","dryRun":false,"status":"replayed","idempotentReplay":true,"idempotencyKey":"reg_auto_…","receipt":{"assetId":"ast_…","artifactId":"art-…","revisionId":"rev_…","sha256":"…","rights":{…},"links":{…}}}
```

- 成功/预检/回放：退出码 `0`；`status` 分别为 `registered` / `planned` / `replayed`。
- 业务错误（`ok:false`，如 `AR-4001/4002/4003/4091/5001/5002`）：stdout 仍是标准错误信封（含 `errorCode`、`errors[]`、`hint`），退出码 `1`。
- Host 不可达 / HTTP/解析异常：stderr 提示，退出码 `1`。
- 通用别名 `design-hub asset action=register ...` / `design-hub call design_asset ...` 仍输出既有 CLI 包装 `{ok,tool:"design_asset",result:{…}}`（其中 `result` 即标准信封）；自动化优先使用 `register-asset`。

## 退出码

- `0`：`ok:true`（`registered`、`planned`、`replayed` 都算成功）。
- `1`：业务错误回执（`ok:false`，含 `errorCode` / `errors[]`）或 Host 不可达 / 参数解析错误；错误 JSON 仍会打印（若来自 Host），stderr 给出 CLI 级错误。

## 示例（请求 JSON）

```json
{
  "title": "用户反馈管理台原型",
  "path": "dist/user-feedback-admin.html",
  "kind": "prototype",
  "tags": ["user-feedback", "admin"],
  "license": "internal-only",
  "rights": { "status": "needs-review", "allowedUses": ["internal"] },
  "role": "prototype",
  "dryRun": true
}
```

```bash
design-hub register-asset --file registration.json --projectPath "D:/work/my-project" --json
# 检查 plan 与 idempotencyKey 后，将 dryRun 改为 false（或删除）再执行真实登记
```

成功回执包含 `receipt.artifactId/assetId/revisionId/sha256/rights/links` 和 `next`；完整字段、默认值、幂等与错误码见主 README 与两份 schema。本页中的 CLI 修复/参数合并/标准输出自 v2.49.2 起生效。

> 使用本地开发包时命令是 `node bin/design-hub.mjs register-asset ...`；安装后为 `design-hub` / Windows `design-hub.cmd`。CLI 需要运行中的 Design Hub Host。
