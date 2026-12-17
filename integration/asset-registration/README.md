# 资产登记标准 · Asset Registration v1

> 契约：`design-hub.asset-registration/v1`（schemaVersion `1.0`）  
> 逻辑动作：`asset.register` · 实现：`design_asset({ action: "register", ... })`（Design Hub 第 24 个工具 / Host-only）  
> 定位：把一个已产出的交付物，用**一次调用**标准化登记为可复用、可治理的资产。

## 一次登记完成什么

```text
校验请求与字段（title/文件/枚举/权利/长度）
  → 读取文件并计算 sha256（不再让调用方手工算指纹）
  → 项目 workbench（.design-hub/workbench/manifest.json）创建 Artifact
  → 全局资产库（内容寻址 blob + SQLite 索引 + 修订）导入
  → 写入权利（默认 needs-review / license unknown / allowedUses ["internal"]）
  → 项目引用（.design-hub/asset-refs.json）按 role 链接
  → 可选加入已有 collection
  → 标准回执 receipt（artifactId / assetId / revisionId / sha256 / rights / links / next）
  → .design-hub/assets/registrations.json 记录幂等键，重复调用回放同一资产
```

**三条标准入口（同一实现，不同适配）**
1. **MCP 服务**：`design-hub-mcp`（标准 stdio MCP server）暴露 `design_asset`；调用 `action:"register"`。详见 [`mcp/README.md`](./mcp/README.md) 与 [`mcp/tool-descriptor.json`](./mcp/tool-descriptor.json)。
2. **CLI**：`design-hub register-asset --file request.json --json`（等价于 `design-hub asset action=register ...`）。详见 [`cli/README.md`](./cli/README.md)。
3. **Skill**：加载 `design-asset-registration`（第 14 个 Design Hub 技能）；便携副本见 [`skills/design-asset-registration.md`](../../skills/design-asset-registration.md)。

契约 schema：
- 请求：[`contract/asset-registration.v1.schema.json`](./contract/asset-registration.v1.schema.json)
- 回执：[`contract/asset-registration-receipt.v1.schema.json`](./contract/asset-registration-receipt.v1.schema.json)
- 示例：[`examples/request.json`](./examples/request.json) · [`examples/request.minimal.json`](./examples/request.minimal.json) · [`examples/receipt.json`](./examples/receipt.json)

## 最小请求

```json
{
  "title": "用户反馈管理台原型",
  "path": "dist/user-feedback-admin.html",
  "kind": "prototype",
  "tags": ["user-feedback", "admin"],
  "license": "internal-only",
  "rights": { "status": "needs-review", "allowedUses": ["internal"] },
  "role": "prototype"
}
```

```js
design_asset({
  action: "register",
  projectPath: "<项目根目录>",
  registration: { title: "...", path: "dist/...", kind: "prototype", tags: ["..."], role: "prototype" }
})
// dryRun:true 只校验并返回 plan；真实登记默认 dryRun:false
```

## 标准请求字段

| 字段 | 必填 | 对齐规则 |
|---|---|---|
| `schemaVersion` | 否 | 缺省 `1.0`；其他值返回 AR-4001 |
| `title` | **是** | 1–160 字符，非空 |
| `path` / `paths` / `files` | **三选一** | 至少一个存在的普通文件；`files` 支持 `{path,mime,width,height}`；重复路径去重；任一文件不存在/不可读/是目录 → 整体失败，不写入 |
| `kind` | 否 | `image / video / doc / html / model3d / print / tokens / prototype / evidence / source / other`；缺省按主文件扩展名推断 |
| `status` | 否 | `draft（默认）/ candidate / approved / archived` |
| `source` | 否 | 1–40 字符，缺省 `register` |
| `tags` | 否 | 字符串数组，去重，≤20 个，每个 ≤40 字符 |
| `notes` | 否 | 字符串，≤2000 字符 |
| `license` | 否 | 简写进入 `rights.license`；缺省 `unknown` |
| `rights` | 否 | `{ status?, license?, allowedUses?, attribution?, restrictions?, expiresAt? }`；见下 |
| `role` / `localName` | 否 | 项目引用 role（默认 `asset`，1–60）/ 显示名（默认 title，1–160） |
| `collection` | 否 | 已有集合名称或 id；不存在时登记成功但产生 warning，不会自动建集合 |
| `runId` / `lineage` / `design` / `print` / `model3d` / `video` | 否 | 透传给 workbench Artifact（仍由 workbench 做字段白名单/限长）；登记不做印前/3D/视频检视 |
| `idempotencyKey` | 否 | 1–120 字符；缺省 `reg_auto_<sha256(project+kind+title+role+文件哈希列表)[:32]>` |
| `dryRun` | 否 | 缺省 `false`；`true` 只校验/返回 plan，不写 manifest/资产库/引用/集合/登记台账 |

清单中未列字段在标准请求 schema 中不允许（`additionalProperties:false`）；工具顶层的 `projectPath`、`libraryRoot` 是调用环境参数，不属于登记 payload。

### 权利默认值与治理边界

- `rights.status`：`clear / needs-review / restricted / expired / unknown`；默认 **`needs-review`**。
- `rights.license`：默认 **`unknown`**（可用顶层 `license` 简写）。
- `rights.allowedUses`：`internal / marketing / print / resale` 的非空子集；默认 **`["internal"]`**。
- **`rights.status:"clear"` 必须提供非 `unknown` 的 license**，否则返回 AR-4001；标准登记不替调用方判定版权，`clear` 仍是调用方声明，不等于合规结论。
- 可带 `attribution` / `restrictions` / `expiresAt`（字符串 ≤500）；导入时不会继承“迁移资产版权未确认”这类默认限制（标准登记会写入明确值）。
- 登记**不**发送任何网络请求、不上传第三方对象存储、不发通知；资产保存在本机库（默认 `~/.dsh/design-hub/library`，可用 `libraryRoot` 覆盖仅用于测试/管理）。

### 幂等与重复调用

- 同一幂等键再次真实调用：不创建新 Artifact/Asset/Revision，不重复 blob；回放原回执，`status:"replayed"`、`idempotentReplay:true`；若传了 `rights`/`license` 会更新权利并刷新项目链接；集合已存在则幂等加入。
- 同文件/同标题但改变 `kind`、`role` 或内容哈希 → 自动幂等键不同，形成新的登记（新的资产；不修改旧资产版本链）。需要更新已有资产修订/版本时使用资产库既有修订机制，不把 register 当成 update。
- `dryRun:true` 遇到已存在幂等键会返回 `idempotentReplay:true` 且提示真实执行会回放；不写入。
- 幂等台账：`.design-hub/assets/registrations.json`（项目本地；与资产库分离）；若台账指向的资产已不存在，返回 `AR-4091`，需恢复/校验资产库或用新 `idempotencyKey` 重新登记。

## 标准回执（成功）

```json
{
  "ok": true, "action": "register", "contract": "design-hub.asset-registration/v1", "schemaVersion": "1.0",
  "dryRun": false, "status": "registered", "idempotentReplay": false,
  "idempotencyKey": "reg_auto_…",
  "receipt": {
    "registrationId": "reg_…", "title": "…", "kind": "prototype", "status": "draft",
    "artifactId": "art-…", "assetId": "ast_…", "revisionId": "rev_…",
    "sha256": "<primary file sha256>", "bytes": 12345,
    "files": [{ "path": "dist/…", "sha256": "…", "bytes": 12345, "mime": "text/html" }],
    "rights": { "status": "needs-review", "license": "internal-only", "allowedUses": ["internal"], "reviewedAt": "…" },
    "role": "prototype", "localName": "…", "links": { "project": "…", "refsPath": "…", "manifestPath": "…" },
    "warnings": []
  },
  "warnings": [], "next": [{ "tool": "present", "args": { "files": [ … ] } }, { "tool": "design_asset", "args": { "action": "get", "id": "ast_…" } }, … ]
}
```

- 成功：`ok:true, status:"registered"`；预检：`ok:true, status:"planned", dryRun:true, plan:{…}`；回放：`ok:true, status:"replayed", idempotentReplay:true, receipt:{…}`。
- 警告不阻止登记主流程（例如集合不存在、权利更新失败导致保留默认值、链接刷新失败），出现在 `warnings` 中；错误则 `ok:false` 且有 `errorCode`、`error`、`errors[]`、`hint`。

### 标准错误码

| errorCode | 含义 | 调用方动作 |
|---|---|---|
| `AR-4001` | 字段不合规（枚举/类型/长度/未知字段/权利 clear 缺许可/非法 schemaVersion） | 修正 payload；看 `errors[].field` |
| `AR-4002` | 缺少必填（title 或 files/path/paths） | 补必填；`title` 必须非空 |
| `AR-4003` | 文件不存在/不可读/不是普通文件 | 确认路径相对 `projectPath` 或绝对路径；修正后重试（未写入任何内容） |
| `AR-4091` | 幂等台账指向的资产已不存在 | 校验/恢复资产库，或改用新 `idempotencyKey` 重新登记 |
| `AR-5001` | workbench/资产库导入异常 | 检查磁盘/库权限与根目录；修复后重试（新 Artifact 已尝试回滚） |
| `AR-5002` | 资产库未接收该登记条目 | 检查资产库根目录与 warning；修复后重试 |

> 传输/桥接层失败（Host 未启动、MCP 超时、CLI endpoint 不可达）由各适配器返回，不属于业务回执；HTTP/CLI 退出码见各入口文档。

## 与现有动作的关系

- `design_asset.action:"import"` / `"import-local"` 继续保留给**批量迁移**与本地 Evidence/Prototype 全量迁移（默认 dry-run）；日常登记新交付物优先用 `register`，不要手工拼 manifest 再跑 import。
- `design_artifact.add` / `design_asset.import` / `link` / `rights` 仍可用于分步操作；`register` 是它们的标准编排与校验入口。
- `design_prototype.apply` 仍负责 HTML 原型修订链；把原型登记为资产时用 `register({kind:"prototype", path:<导出的 HTML>})`（原型内部修订仍由 design_prototype 管理）。
- 登记**不会**替调用方做 `design_validate` / `design_gate` / 印前/3D/视频审阅/无障碍审计；这些验收应先用对应工具完成，再把结果作为交付物登记。
- 登记成功后用 `present` 提供官方交付卡预览；不自行搭建预览器。
