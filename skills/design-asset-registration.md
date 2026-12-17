# Design Asset Registration（design-asset-registration）

资产登记标准技能：把“登记资产”从手工拼 manifest / 多次调用，收敛为一个校验完整、幂等、可审计的标准动作 **`asset.register`**（契约 `design-hub.asset-registration/v1`，schemaVersion `1.0`）。

**入口（同一 Host 实现）**
- **工具/MCP**：`design_asset({ action: "register", projectPath, registration: {…} })`——标准 MCP 服务 `design-hub-mcp` 已暴露；MCP tool 名 `design_asset`。
- **CLI**：`design-hub register-asset --file request.json --json`（或 `design-hub asset action=register ...`）。
- **Skill**：本技能；集成说明/契约/示例见包内 `integration/asset-registration/`。

## 何时使用

- 产出图片、视频、HTML 原型、文档、PDF/令牌、3D/print 资产或源码等交付物，需要**登记为可复用资产**（项目 workbench + 全局内容寻址资产库 + 项目链接 + 权利）。
- 需要稳定的 **artifact / asset / revision ID、sha256、权利声明、幂等回执**，供后续引用、交付、查询、复用或治理。
- 批量迁移历史 manifest / 本地 Evidence / Prototype 修订 → 继续用 `design_asset` 的 `import` / `import-local`（默认 dry-run），不要把它们和标准登记混淆。

## 标准动作：一次调用做什么

1. **校验**：`title`（必填 1–160）、`path/paths/files`（至少一个存在可读的普通文件）、`kind`、`status`、`tags`、`rights`、长度/枚举。未知字段会被 JSON Schema 拒绝；代码侧拒绝非法参数并返回 `errors[].field`。
2. **指纹**：对每个文件计算 sha256、字节、MIME；缺省幂等键 `reg_auto_<sha256(project+kind+title+role+文件哈希列表)[:32]>`（也可显式 `idempotencyKey` 1–120 字符）。
3. **Artifact**：写入项目 `.design-hub/workbench/manifest.json`（标题/kind/文件/谱系/标签/状态/notes/runId 等，透传 workbench 字段白名单）。
4. **全局资产库**：把文件内容寻址导入本机库 blob + SQLite 索引 + revision（默认 `~/.dsh/design-hub/library`，可用 `DSH_DESIGN_LIBRARY` 或管理/测试用 `libraryRoot` 覆盖）。
5. **权利**：默认 `status:"needs-review"`, `license:"unknown"`, `allowedUses:["internal"]`。**`rights.status:"clear"` 必须给非 `unknown` 的 license**，否则 `AR-4001`。`allowedUses` 仅允许 `internal / marketing / print / resale` 的非空子集。不会继承旧迁移默认限制（如“迁移资产版权未确认”）。
6. **项目链接**：`.design-hub/asset-refs.json` 按 `role`（缺省 `asset`）链接资产；`localName` 缺省为 `title`。不会产生多余的 migration role 引用。
7. **可选集合**：`collection` 填已有集合名称或 id；不存在则登记成功但 warning（不自动建集合）。
8. **回执**：`receipt` 含 `artifactId / assetId / revisionId / sha256 / bytes / files / rights / role / localName / links / warnings`，并给 `next`（用 `present` 预览、`design_asset.get/query` 查询）；同时写项目台账 `.design-hub/assets/registrations.json`。

**默认值**：`schemaVersion:"1.0"`、`status:"draft"`、`source:"register"`、`role:"asset"`、`dryRun:false`、`kind` 缺省按主文件扩展名推断（图片/视频/html/doc/model3d/source/tokens/other）。标准资产 kind 枚举：`image, video, doc, html, model3d, print, tokens, prototype, evidence, source, other`。

## 标准调用流程

1. **确认交付物与验收**：先用 `design_validate` / `design_gate` 或对应领域审阅确认产物；登记不是验收，不会检查文件内容/印前/3D/视频/无障碍。
2. **准备请求**：`title`、相对 `projectPath` 的 `path`（或 `paths/files`）、`kind`、`tags`、`license`、`rights`、`role`、可选 `lineage/design/print/model3d/video/runId/collection`。
3. **先预检**：`dryRun:true`（返回 `status:"planned"`, `plan`, `idempotencyKey`，不写任何文件/库/引用/台账）。确认 plan 与幂等键。
4. **正式登记**：去掉 `dryRun`（或设 `false`）。
   - **MCP**：`design_asset({ action:"register", projectPath, registration:{...} })`（MCP server: `design-hub-mcp`；逻辑操作 `asset.register`）。
   - **CLI**：`design-hub register-asset --file request.json --projectPath <项目> --json`（也支持 `key=value` 与 `--file`；退出码 0 成功、1 业务/传输错误）。
5. **按回执交付**：成功 `ok:true,status:"registered",receipt:{...}`；按 `next` 用 `present` 给官方预览，或用 `design_asset({action:"get",id:receipt.assetId})` 查询修订与权利。
6. **重复调用**：同一幂等键真实调用 → `status:"replayed", idempotentReplay:true`，回放同一 `assetId/revisionId`，不重复 blob/artifact；传了 `rights`/`license` 会刷新权利；集合已存在则幂等加入。
7. **新增文件/新版本**：这不是 update；同 title 但内容哈希/kind/role 改变 → 自动幂等键不同，产生新的资产登记。已有资产的修订/版本管理继续使用资产库修订机制；不要重复用同一 `idempotencyKey` 企图表更新文件。

## 示例请求

```json
{
  "title": "用户反馈管理台原型",
  "path": "dist/user-feedback-admin.html",
  "kind": "prototype",
  "status": "candidate",
  "tags": ["user-feedback", "admin"],
  "license": "internal-only",
  "rights": { "status": "needs-review", "allowedUses": ["internal"] },
  "role": "prototype",
  "dryRun": true
}
```

最小请求：`{"title":"活动列表截图","path":"dist/activity-list.png"}`（其余用安全默认值；权利仍为 needs-review/unknown/internal）。

## 回执与错误

- 成功：`{ok:true, action:"register", contract:"design-hub.asset-registration/v1", schemaVersion:"1.0", dryRun:false, status:"registered", idempotentReplay:false, idempotencyKey, receipt:{registrationId,title,kind,status,artifactId,assetId,revisionId,sha256,bytes,files,rights,role,localName,links,warnings}, warnings, next}`。
- 预检：`{ok:true, dryRun:true, status:"planned", plan:{title,kind,status,files,rights,role,localName,...}, idempotencyKey, warnings}`。
- 回放：`{ok:true, status:"replayed", idempotentReplay:true, receipt:{…}, warnings, next}`。
- 失败：`{ok:false, action:"register", errorCode:"AR-*", error, errors:[{code,field,message}], hint, …}`：
  - `AR-4001` 字段不合规（枚举/类型/长度/未知字段/clear 缺许可/非法 schemaVersion）→ 按 `errors[].field` 修正，勿盲目重试；
  - `AR-4002` 缺少必填（title 或文件路径）；
  - `AR-4003` 文件不存在/不可读/不是普通文件 → 修正路径；此时未写入任何内容；
  - `AR-4091` 幂等台账指向的资产不存在 → 校验/恢复资产库，或使用新的 `idempotencyKey` 重新登记；
  - `AR-5001` / `AR-5002` workbench/资产库导入异常 → 检查磁盘/库权限/库根后重试（新 Artifact 已尽力回滚）；`warnings` 中会带细节。
- warning 不阻止成功（如集合不存在、权利更新失败导致保留 needs-review、项目链接刷新失败）；需在交付说明中记录并按需修复。
- Host 未运行、MCP 超时、CLI endpoint 不可达属于传输层错误，不是上述业务回执。

## 不可违背的边界

- **登记 ≠ 版权/合规结论**：`rights.status:"clear"` 只是调用方声明；许可真实性/授权范围仍需人工或法务复核。默认 `needs-review/unknown/internal` 是安全保守值，不要为了“看起来完成”而随意改成 clear。
- **不声明未验证元数据**：`print/model3d/video/lineage` 等只是透传入库，不代表做过印前/3D/视频审阅或模型谱系真实性验证。
- **不手工复制/移动库文件**，不改 `/library` 内部 blob/数据库结构；用标准动作或既有 `design_asset` 查询/导入/链接 API。
- **不绕开标准**去手工编辑 `.design-hub/workbench/manifest.json` 再 `import` 登记新交付物（批量迁移除外）；不要伪造 `artifactId/assetId/revisionId` 或回执。
- **不发送网络请求/不假装已上传远端**：当前登记是本机 Host 写入本机库；尚无远端同步/通知。MCP/CLI 只连接本机回环 Host。
- **不覆盖已有资产**：重复调用只回放/刷新权利与链接；需要新版本/修订走资产库修订机制。
- **不复制用户项目代码/品牌或第三方受限资产**；遵守许可与隐私，PII 文件应先评估是否适合进入全局资产库。

## 相关工具 / 文档

- `design_asset`：`register`（标准登记）；`get`/`query` 查询；`rights` 权利更新；`collections` / `collection-add`（已有集合）；`verify` 库校验；`import` / `import-local` 批量迁移（默认 dry-run）。
- `design_artifact`：分步登记/批注/状态管理；`present`：官方交付卡预览；`design_context`：写回项目决策/交付记忆（可选）。
- 契约：`integration/asset-registration/contract/asset-registration.v1.schema.json` 与 `asset-registration-receipt.v1.schema.json`；使用指引：`integration/asset-registration/README.md`；MCP/CLI：同目录 `mcp/README.md`、`cli/README.md`。
- 验收边界：本技能只规范登记；设计质量与合规审阅仍由 `design_validate`、`design_gate`、`design-a11y`、`design-graphic`/`design-3d`/`design-video` 及人工评审负责。
