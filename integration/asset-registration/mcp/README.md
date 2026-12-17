# 标准 MCP 服务入口 · asset.register

标准 MCP 服务就是 Design Hub 自带的零依赖 stdio MCP 适配器 **`design-hub-mcp`**（包内 `bin/design-hub-mcp.mjs` / Windows `design-hub-mcp.cmd`）。它把 Host 的 `design_asset` 工具原样暴露为 MCP tool；`action:"register"` 是标准资产登记动作。

- 逻辑操作名：`asset.register`（描述见 [`tool-descriptor.json`](./tool-descriptor.json)）
- MCP tool 名：`design_asset`
- 必须带 `action: "register"`
- 标准入参：`{ action:"register", projectPath?, dryRun?, registration:{ …asset-registration/v1… } }`（也接受扁平字段；`registration` 与顶层合并，顶层优先）
- 返回：标准回执（字段定义见 [`../contract/asset-registration-receipt.v1.schema.json`](../contract/asset-registration-receipt.v1.schema.json)）；MCP `tools/call` 的 `content[0].text` 是原生工具的渲染文本（成功首行 `# 资产登记 成功`，含 `artifactId/assetId/revisionId/sha256/rights`；预检首行 `# 资产登记预检（dryRun · planned）`；回放显示 `# 资产登记 回放（幂等）`）；业务失败时 `isError:true` 且文本含 `# 资产登记失败`、`错误码：AR-…`。当前适配器不返回 `structuredContent`；需要机器可读 JSON 信封请用 CLI `register-asset --json` 或原生工具返回值。

## 客户端配置（stdio）

```json
{
  "mcpServers": {
    "design-hub": {
      "command": "node",
      "args": ["<design-hub-package-dir>/bin/design-hub-mcp.mjs", "--tools", "design_asset", "--url", "http://127.0.0.1:<design-hub-port>"],
      "env": {}
    }
  }
}
```

Windows 也可用 `cmd /c <design-hub-package-dir>\\bin\\design-hub-mcp.cmd --tools design_asset --url http://127.0.0.1:<design-hub-port>`。也可以直接运行 `design-hub mcp --print-config --tools design_asset` 生成当前环境的客户端配置。端口以 `design-hub endpoint` 或 `DESIGN_HUB_URL` 为准；不需要把凭据放入配置（本机回环 Host，仅限 `127.0.0.1`/`localhost`）。

MCP Server 启动依赖运行中的 Design Hub Host（否则 `tools/call` 返回明确的 Host 不可用错误）；`tools/list` 可离线读取随包静态清单 `lib/mcp-tool-manifest.json`。修改清单后需要重启 MCP 客户端连接。

## 调用示例

`tools/call`：

```json
{
  "name": "design_asset",
  "arguments": {
    "action": "register",
    "projectPath": "D:/work/my-project",
    "registration": {
      "title": "用户反馈管理台原型",
      "path": "dist/user-feedback-admin.html",
      "kind": "prototype",
      "tags": ["user-feedback", "admin"],
      "license": "internal-only",
      "rights": { "status": "needs-review", "allowedUses": ["internal"] },
      "role": "prototype",
      "dryRun": true
    }
  }
}
```

- 先 `dryRun:true` 返回 `{ok:true, dryRun:true, status:"planned", plan:{…}, idempotencyKey}`（不写入）；确认后去掉 `dryRun`（或设 false）真实登记。
- 再次以同一幂等键调用返回 `status:"replayed", idempotentReplay:true, receipt:{same assetId/revisionId}`；不会重复建单/复制 blob。
- 成功后按 `next` 用 `present` 预览，或 `design_asset({action:"get", id})` 查询。

> MCP 服务只负责把调用送达本机 Host；它不替代 Host 的参数校验/幂等台账。当前 Host-only：资产写入本机项目/本机库。非本机 Host 地址会被 MCP 适配器拒绝（仅回环）。错误回执中的 `errorCode`/`errors[].field` 可用于调用方自动修复；`AR-4001..AR-5002` 见主 README。
