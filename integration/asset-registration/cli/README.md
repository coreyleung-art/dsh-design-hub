# 标准 CLI 入口 · design-hub register-asset

CLI 与 MCP 服务、原生工具共用同一个 Host 实现，行为、校验、幂等、回执完全一致。标准命令：

```bash
design-hub register-asset --file registration.json --json
design-hub register-asset --file registration.json --projectPath "D:/work/my-project" --json
```

或等价的工具别名：

```bash
design-hub asset action=register --file registration.json --json
design-hub call design_asset --file registration.json --json   # 文件内需含 action:"register"
```

- `register-asset` / `asset-register` 会自动设置 `action="register"`（即使文件里漏写或写了别的 action）；之后经 `design-hub call design_asset` 发送给 Host。
- `--file <path>`：读取 JSON 对象（标准请求 payload，例如 [`../examples/request.json`](../examples/request.json)）；也可用 `--file` 指定包含 `registration` 或扁平字段的文件。
- `--json`：紧凑 JSON 输出（适合管道/CI）；不加时为 2 空格缩进 JSON。
- 也可用 `key=value` 扁平传参：`design-hub register-asset projectPath="D:/work/proj" title="用户反馈管理台原型" path="dist/admin.html" kind=prototype role=prototype dryRun=true --json`。
- 指定库根（管理/测试）：`libraryRoot=<path>`；也可用环境变量 `DSH_DESIGN_LIBRARY`。项目根缺省为当前工作目录，建议显式 `projectPath`。
- 端口/端点由 `design-hub endpoint` / `DESIGN_HUB_URL` 决定；CLI 只连接本机 Host。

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

成功回执包含 `receipt.artifactId/assetId/revisionId/sha256/rights/links` 和 `next`；完整字段、默认值、幂等与错误码见主 README 与两份 schema。

> 使用本地开发包时命令是 `node bin/design-hub.mjs register-asset ...`；安装后为 `design-hub` / Windows `design-hub.cmd`。CLI 需要运行中的 Design Hub Host。
