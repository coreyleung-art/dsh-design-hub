---
name: design-workbench
description: "设计文稿、生成过程与方案画布：用 design_artifact / design_run 归集图片、HTML、视频、令牌与 ComfyUI Run，用 design_asset 管理全局资产库，用 design_prototype 保存 HTML 修订并在原型 Tab 实时预览/点选，用 design_board 把文稿放上无限画布。"
whenToUse: "当需要归集设计产物、记录 ComfyUI/外部引擎的运行过程、追踪某版图的 prompt/seed/model、或把输出与评审结论关联时使用；只做一次性看图不需要。"
---

# Design Workbench

把设计产物与生成过程登记成可追溯索引。**图片/PDF/视频预览**继续用官方右侧栏和 `present` 交付卡；**HTML 原型**用 `design_prototype` 保存修订，在 Design Hub 的 **原型** 标签页实时预览与点选。

## 何时使用

- 生成了一组图/HTML/视频/令牌，需要归集、版本、后续对比；
- 接入 ComfyUI 或其他引擎，需要记录 prompt / seed / model / workflow；
- 用户问“这张图哪来的”“哪一版批准了”“这批输出属于哪次 Run”。

## 流程

1. `design_context({ action: 'get' })` 继承项目系统与品牌。
2. 开始一次生成/外部任务：
   - 接 ComfyUI：`design_run({ action: 'submit', workflowPath, overrides, params, input })`；
   - 只记录外部任务：`design_run({ action: 'create', engine, label, input })`。
3. 每个产物：`design_artifact({ action: 'add', paths, kind, runId, lineage, design, tags, status })`。
4. 需要给人看时调用 `present`（若可用），或在面板「工作台」打开；图片缩略图会自动缓存，点击「打开」优先走官方右侧栏预览。
5. 需要方案墙/分组/谱系时：`design_board({ action: 'create', artifactIds })`，再用 `autoLayout` / `addNodes`；画布节点只引用 Artifact id。
6. 需要架构图/力导向图/系统图谱时：`design_board({ action: 'buildCatalog' })` 或 `addDomainNodes` 加 system/engine/run/token/component/note；`autoLayout` 用 `layout: 'architecture'|'force'|'tree'`。
7. 需要语义关系时：`connect` / `updateEdge` 使用 `depends-on` / `contains` / `derived-from` / `validates` / `uses`；删除用 `removeEdge`。
6. 需要指出具体区域时：`design_artifact({ action: 'annotate', id, annotation: { x, y, w?, h?, text } })`，坐标用 0–1 归一化。
7. ComfyUI：`status` 轮询，成功后 `collect` 下载输出并自动登记 Artifact；失败保留 logs/error。
8. 评审：加载 `design-review`；批准/拒绝用 `design_artifact update` 改状态；删除批注用 `removeAnnotation`。
9. 批准稿可写回 `design_context` 的 decision/review。

## 索引规则

- 只登记文件路径，不复制二进制；ComfyUI collect 例外：把输出下载到 `.design-hub/workbench/outputs/<runId>/` 再登记。
- 一个 Artifact 一个主文件；多文件放 `files`。
- 状态：`draft → candidate → approved / rejected`；归档用 `archived`。
- lineage 只放生成事实：prompt、negativePrompt、seed、model、workflow、workflowHash、engine、params。
- 不把密钥、Token、账号密码写进 notes/lineage。
- 不伪造 Run 结果；失败保留 logs/error。
- 需要画布时用 `design_board`；并排对比/批注/Frame 编辑/多选/PNG·HTML 导出在面板「工作台」；预览仍用官方右侧栏。
- 画布只存 Artifact 引用与布局，不复制文件。

## 工具

- `design_artifact`：add / list / get / update / archive / annotate / removeAnnotation。
- `design_run`：create / submit / status / collect / cancel / list / get / update / attach。
- `design_board`：create / list / get / save / autoLayout / addNodes / addDomainNodes / buildCatalog / removeNode / connect / updateEdge / removeEdge。
- `design_context`：项目决策/品牌/例外/评审。
- `design-review`：评审技能，不替代索引。
