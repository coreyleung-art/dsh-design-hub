export const PLUGIN_LAYERS = ['design-core', 'design-delivery', 'fabrication', 'engineering-review', 'digital-twin', 'business-domain', 'knowledge-productivity', 'platform-infrastructure', 'experimental']

export const PLUGIN_REGISTRY = [
  {
    id: 'design-hub',
    package: 'dsh-design-hub',
    name: '设计中心',
    version: '2.49.0',
    layer: 'design-core',
    role: 'design-system-and-workbench',
    domain: 'design',
    capabilities: ['ai-entry', 'capability-map', 'ai-goal-routing', 'mcp-server', 'mcp-stdio-bridge', 'mcp-tool-discovery', 'mcp-tool-profiles', 'mcp-output-render', 'dsh-plugin-design-engine', 'dsh-design-tokens', 'dsh-interaction-rules', 'dsh-plugin-patterns', 'dsh-design-audit', 'design-catalog', 'tokens', 'artifacts', 'canvas', 'graphic', 'model3d', 'video', 'validation', 'prototype-revisions', 'prototype-selection', 'prototype-preview', 'design-gate', 'browser-evidence', 'direction-board', 'session-selection', 'global-assets', 'asset-revisions', 'asset-search', 'asset-migration', 'asset-library-ui', 'asset-routes', 'asset-thumbnails', 'asset-local-import', 'asset-link-ui', 'asset-collections', 'asset-rights', 'asset-batch-link', 'asset-canvas', 'asset-all-revisions', 'asset-orphan-cleanup', 'asset-collection-ui', 'asset-copy-polish', 'asset-collection-batch', 'asset-cleanup-ui', 'cli-json-rpc', 'cli-endpoint-discovery', 'skill-package', 'unified-entry', 'run-preflight', 'run-queue', 'run-history', 'run-lockfile', 'run-retry', 'run-snapshot', 'run-risk-gate', 'workflow-revisions', 'workflow-template', 'provenance-extract', 'provenance-compare', 'model-registry', 'gallery-favorite-cover', 'canvas-branch', 'canvas-link-check', 'mobile-standards', 'mobile-tokens', 'mobile-templates', 'mobile-exports', 'mobile-catalog-ui', 'mobile-login-prototypes', 'mobile-auth-flows', 'mobile-cross-app-auth', 'mobile-identity-chain', 'mobile-auth-components', 'mobile-auth-p1-components', 'mobile-auth-extension-providers', 'mobile-auth-error-taxonomy', 'mobile-auth-provider-adapter', 'ai-native-interface-design', 'ai-native-access-scheduling', 'ai-native-prototypes', 'ai-native-upstream-snapshots', 'ai-native-audit', 'ai-native-verify', 'ai-native-prototype-save', 'user-feedback-specs', 'user-feedback-templates', 'user-feedback-audit', 'user-feedback-verify', 'user-feedback-prototype-save', 'asset-registration-standard', 'asset-registration-mcp', 'asset-registration-cli', 'asset-registration-kit'],
    tools: ['design_entry', 'design_catalog', 'design_plan', 'design_recipe', 'design_tokens', 'design_mobile', 'design_ai_native', 'design_user_feedback', 'design_dsh', 'design_export', 'design_context', 'design_validate', 'design_bridge', 'design_artifact', 'design_asset', 'design_prototype', 'design_evidence', 'design_gate', 'design_board', 'design_graphic', 'design_3d', 'design_video', 'design_run', 'design_registry'],
    skills: ['design-master', 'design-review', 'design-tokens', 'design-a11y', 'design-workbench', 'design-graphic', 'design-3d', 'design-video', 'design-hub-cli', 'design-mobile', 'design-dsh-plugin', 'design-ai-native', 'design-user-feedback', 'design-asset-registration'],
    associations: [
      { type: 'provides', target: 'ai-native-interface-design', note: 'design_ai_native：11 条 AI-native 设计原则、8 个界面模式、16 个原创自包含 HTML 原型（desktop/mobile）、10 个 AI 访问调度模式 + Design Hub 参考访问策略、16 项检查表、19 条可执行启发式审计规则（interface 9 + scheduling 10）、Host 内 save-prototype 原型直存；design-ai-native 技能' },
      { type: 'provides', target: 'ai-native-access-scheduling', note: 'AI 访问调度设计：4 层架构、能力发现/意图路由/准入预算/优先级公平/异步长任务/幂等重试/资源租约/上下文预算/流式背压/熔断观测；designHubAccessPolicy 为建议参考，非运行时强制' },
      { type: 'provides', target: 'ai-native-prototypes', note: '原创可交互 HTML 原型：agent-chat、copilot-in-context、artifact-review、approval-checkpoint、long-running-task、ai-preferences-controls、ai-access-console、agent-handoff × desktop/mobile；本地演示无真实模型/网络' },
      { type: 'provides', target: 'user-feedback-specs', note: 'design_user_feedback：12 条用户反馈与闭环设计原则、12 个模式（P0 7/P1 4/P2 1 保留）、四态+类型文案、12 个规范主题（P0 详细 + P1/P2 范围）、契约参考（幂等/三层去重/指纹隔离/错误码/15 条不变量/指标/API 轮廓）与 22 项验收清单；只吸收契约与不变量/模板独立原创' },
      { type: 'provides', target: 'user-feedback-templates', note: '原创自包含 HTML 原型（P0 7 模板 × desktop/mobile = 14）：全局入口、故障表单、需求表单、页面确认/点选/上下文隐私、截图标注/附件、我的反馈/时间线/深链、管理处理台/只读权限/409；本地合成演示无网络/真实数据' },
      { type: 'provides', target: 'user-feedback-audit', note: '反馈专项启发式审计 20 条规则（入口边界/可访问名称、表单 label/错误文本/状态播报、焦点/减少动效/触控、草稿、隐私、上下文透明、附件、AI 人工确认、类型状态、深链、权限、原创自包含/合成、失败≠空）；verify 组合 audit + 通用 design_validate，内建 14 原型均 100 分' },
      { type: 'provides', target: 'user-feedback-prototype-save', note: 'Host 内 save-prototype：生成并保存用户反馈原创原型到项目原型修订库，返回 id/修订/预览 URL/audit 摘要；不通过 CLI/MCP 传大 HTML' },
      { type: 'provides', target: 'asset-registration-standard', note: '资产登记标准 asset.register（design-hub.asset-registration/v1）：design_asset({action:"register", registration}) 一次完成校验/sha256/幂等/权利/Artifact→全局资产库→项目链接→集合→标准回执；默认 rights needs-review/unknown/internal，clear 需显式非 unknown 许可；台账 .design-hub/assets/registrations.json' },
      { type: 'provides', target: 'asset-registration-mcp', note: '标准 MCP 服务 design-hub-mcp 暴露 design_asset action register；tool-descriptor/logicalOperation asset.register；只经本机回环 Host' },
      { type: 'provides', target: 'asset-registration-cli', note: '标准 CLI design-hub register-asset --file <json> --json（等价 design-hub asset action=register）；与 MCP/原生工具共用实现和回执' },
      { type: 'provides', target: 'asset-registration-kit', note: 'integration/asset-registration/：README、请求/回执 JSON Schema、MCP 描述/配置、CLI 指南、示例；技能 design-asset-registration（第 14 个）' },
      { type: 'provides', target: 'ai-native-upstream-snapshots', note: '上游开放许可参考快照：OpenAI Apps SDK UI（MIT tokens 快照）、MCP Apps（Apache-2.0/MIT 官方示例壳）；原样未修改，仅参考不参与运行时生成' },
      { type: 'provides', target: 'ai-capability-entry', note: 'design_entry：一次调用返回能力地图、24 个工具索引、14 个技能、DSH 插件设计引擎、AI-native 接口设计与访问调度（11 原则/8 界面模式/16 原创原型/10 调度模式）、用户反馈与闭环（12 原则/12 模式/14 原创 P0 原型/契约/审计）、25 个部件/手势模块与移动样板、页面配方、场景路由与护栏' },
      { type: 'provides', target: 'mcp-server', note: 'design-hub-mcp：零依赖 stdio MCP 适配器，24 个工具（可 --tools core/entry 或自定义裁剪），调用经本机 Host 执行并返回原生渲染文本' },
      { type: 'provides', target: 'dsh-plugin-design-engine', note: 'design_dsh：针对 DeepSeek Harness 0.3.0-rc.2 的插件设计与交互设计专用引擎；116 个 --dsw-* 令牌、27 条规则、7 个插件 UI 模式、启发式审计与 CSS/JSON/DTCG 导出' },
      { type: 'provides', target: 'mobile-login-prototypes', note: 'design_mobile login-templates / login-template / login-scaffold：7 个登录交互原型模板（授权入口/同意/扫码/回跳/绑定/账号身份链/冲突），支持 ios/android/harmonyos 三端自包含 HTML 原型' },
      { type: 'provides', target: 'mobile-auth-flows', note: 'design_mobile auth-flows / auth-flow：统一身份链编排 identity-chain + 企业微信/微信/抖音/支付宝四家授权登录逻辑模板（11 变体/19 状态/16 安全规则/29 官方来源）' },
      { type: 'provides', target: 'mobile-auth-components', note: 'design_mobile auth-components / auth-component / auth-kit：8 个 P0 授权标准部件（4 类），契约 props/events/stateModel + 三端独立演示 + srcdoc 沙箱整合部件库' },
      { type: 'provides', target: 'mobile-auth-error-taxonomy', note: 'design_mobile auth-contracts：AuthErrorTaxonomy 17 个 AUTH_* 错误码（6 类、重试策略、恢复动作、已核实 Provider 信号映射）' },
      { type: 'provides', target: 'mobile-auth-p1-components', note: 'design_mobile auth-components/auth-component/auth-kit：P1 账号安全与恢复 8 个标准部件（account-recovery-panel / reauth-dialog / risk-challenge-panel / session-device-list / account-switcher / guest-upgrade-sheet / auth-notice-preferences / third-party-sdk-notice；3 类），与 P0 合计 16 部件/7 类' },
      { type: 'provides', target: 'mobile-auth-provider-adapter', note: 'design_mobile auth-contracts：AuthProviderAdapter v1.0 契约（方法/能力/不变量/一致性场景）+ 4 家 Provider 11 变体能力声明（unknown/to_verify 显式标注）' },
      { type: 'provides', target: 'mobile-auth-extension-providers', note: 'design_mobile auth-providers / auth-provider：P2 扩展 Provider 标准件（passkey / apple / google / enterprise-sso；4 家 / 8 变体 / 22 官方来源 / 21 专项一致性场景），官方入口/步骤/身份作用域/Adapter 方法映射/能力声明/信号映射，复用既有组件与契约' },
      { type: 'provides', target: 'artifact-model', note: 'Artifact / Run / 批注 / 画布 / 设计记忆' },
      { type: 'provides', target: 'token-contract', note: '12 语义槽位与多端导出' },
      { type: 'provides', target: 'mobile-design-standards', note: 'iOS / Android / HarmonyOS 移动交互规范、分层令牌、8 个原创模板与多端导出' },
    ],
  },
  {
    id: 'unity-hub',
    package: '@local/unity-hub',
    name: 'Unity Design Delivery Workbench',
    version: '0.1.0',
    layer: 'design-delivery',
    role: 'unity-ui-delivery-adapter',
    domain: 'design',
    capabilities: ['unity-inspect', 'unity-preflight', 'unity-uxml-uss-codegen', 'unity-tokens'],
    tools: ['unity_workbench'],
    skills: ['unity-design'],
    associations: [
      { type: 'extends', target: 'design-hub', note: '消费设计令牌/组件规格，生成 UXML/USS/C# 交付物' },
      { type: 'delivers-to', target: 'design-hub', note: 'Unity 预检与生成报告可登记为 Artifact' },
      { type: 'platform', target: 'unity', note: 'UI Toolkit / UXML / USS / C#' },
    ],
  },
  {
    id: 'print-hub',
    package: '@local/print-hub',
    name: '3D Print Design Workbench',
    version: '0.5.0',
    layer: 'fabrication',
    role: '3d-print-production',
    domain: 'design',
    capabilities: ['stl-obj-3mf-import', 'pure-js-3mf-zip', '3mf-material-color', '3mf-triangle-color', 'mesh-print-preflight', 'watertight-check', 'overhang-analysis', 'support-heatmap', 'support-parameter-plan', 'orientation-search', 'multi-part-plate', 'maxrects-packing', 'plate-rotation', 'print-estimate', 'repair-suggestions', 'slice-parameter-preview', 'slicer-dry-run', 'bundled-slicer-detection', 'print-workbench', 'markdown-plan', 'artifact-handoff'],
    tools: ['print_studio'],
    skills: ['3d-printing'],
    associations: [
      { type: 'extends', target: 'design-hub', note: '消费设计规格与令牌，输出打印计划' },
      { type: 'uses', target: 'design-hub', note: '复用 design_3d 模型审阅/转台能力' },
      { type: 'delivers-to', target: 'design-hub', note: '打印预检与计划可登记为 Artifact' },
    ],
  },
  {
    id: 'twin-hub',
    package: '@local/twin-hub',
    name: 'Digital Twin Workbench',
    version: '0.9.0',
    layer: 'digital-twin',
    role: 'digital-twin-workbench',
    domain: 'design',
    capabilities: ['gltf-project', 'asset-tree', 'scene-viewer', 'node-inspector', 'csv-binding', 'latest-state', 'replay', 'sse-stream', 'alarm-queue', 'event-timeline', 'snapshot', 'bookmark', 'share-view', 'ifc-metadata', 'step-metadata', 'asset-mapping', 'bom-association', 'bom-cost', 'unit-conversion', 'realtime-http', 'realtime-ws', 'health-score', 'alarm-silence', 'maintenance', 'control-policy', 'control-limits', 'control-interlocks', 'control-dual-approval', 'control-approval-expiry', 'control-preview', 'control-execute', 'control-readback', 'control-readback-compensation', 'control-rollback', 'control-audit', 'control-shadow-mode', 'control-shadow-compare', 'control-fault-injection', 'control-canary', 'control-kill-switch', 'control-status', 'control-http-adapter', 'batch-preview', 'batch-approval', 'batch-execute', 'batch-rollback', 'batch-rate-limit', 'runbook-list', 'runbook-add', 'runbook-run', 'alarm-linked-runbook', 'mock-adapter', 'twin-markdown'],
    tools: ['twin_studio'],
    skills: ['digital-twin'],
    associations: [
      { type: 'extends', target: 'design-hub', note: '复用资产与工作台约定' },
      { type: 'uses', target: 'design-hub', note: '后续登记场景快照 Artifact' },
      { type: 'uses', target: 'ifc-hub', note: '后续导入 IFC 资产元数据' },
    ],
  },
  {
    id: 'engineering-hub',
    package: '@local/engineering-hub',
    name: 'Engineering Hub',
    version: '0.6.0',
    layer: 'engineering-review',
    role: 'pcb-review',
    domain: 'engineering',
    capabilities: ['kicad', 'bom', 'gerber', 'drc', 'layer-preview'],
    tools: ['engineering_inspect'],
    skills: ['engineering-review'],
    associations: [
      { type: 'uses', target: 'design-hub', note: '报告/预览登记到 Artifact 与 Workbench' },
      { type: 'external', target: 'kicad', note: 'kicad-cli 制造级 DRC' },
    ],
  },
  {
    id: 'step-hub',
    package: '@local/step-hub',
    name: 'STEP Hub',
    version: '0.4.0',
    layer: 'engineering-review',
    role: 'cad-review',
    domain: 'engineering',
    capabilities: ['step-inspect', 'assembly-tree', 'pmi', 'brep', 'geometry-diff'],
    tools: ['step_inspect'],
    skills: ['step-review'],
    associations: [
      { type: 'uses', target: 'design-hub', note: '几何摘要/报告登记到 Artifact' },
    ],
  },
  {
    id: 'ifc-hub',
    package: '@local/ifc-hub',
    name: 'IFC Hub',
    version: '0.4.0',
    layer: 'engineering-review',
    role: 'bim-review',
    domain: 'engineering',
    capabilities: ['ifc-inspect', 'spatial-tree', 'components', 'geometry-diff', 'point-cloud'],
    tools: ['ifc_inspect'],
    skills: ['ifc-review'],
    associations: [
      { type: 'uses', target: 'design-hub', note: 'BIM 摘要/报告登记到 Artifact' },
    ],
  },
  {
    id: 'connector-hub',
    package: '@local/connector-hub',
    name: 'Connector Hub',
    version: '6.33.1',
    layer: 'platform-infrastructure',
    role: 'connector-and-mcp-hub',
    domain: 'platform',
    capabilities: ['connectors', 'mcp', 'credentials', 'cli-discovery', 'provider-registry'],
    tools: ['connector_status', 'connector_toolkit', 'connector_credential_lease', 'connector_credential_return'],
    skills: ['connector-hub-loop'],
    associations: [
      { type: 'provides', target: 'design-hub', note: '外部素材/数据源接入' },
      { type: 'external', target: 'feishu', note: '飞书 / 企微 / GitHub / Gitee / Dropbox / Tailscale' },
    ],
  },
  {
    id: 'connector-hub-mcp-pack',
    package: '@local/connector-hub-mcp-pack',
    name: 'Connector Hub MCP Pack',
    version: '0.1.0',
    layer: 'platform-infrastructure',
    role: 'disabled-mcp-catalog',
    domain: 'platform',
    capabilities: ['mcp-catalog', 'market-scan'],
    tools: [],
    skills: [],
    associations: [{ type: 'extends', target: 'connector-hub', note: '市场候选 MCP 行打包，默认 disabled' }],
  },
  {
    id: 'aurora-workbench',
    package: '@local/aurora-workbench',
    name: 'Aurora Workbench',
    version: '1.0.0',
    layer: 'platform-infrastructure',
    role: 'ui-shell-and-visuals',
    domain: 'platform',
    capabilities: ['branding', 'monitor-dashboard', 'multi-session'],
    tools: [],
    skills: [],
    associations: [{ type: 'provides', target: 'dsh-web-ui', note: 'Web GUI 品牌与工作台外观' }],
  },
  {
    id: 'dsh-sidebar-panels',
    package: '@local/dsh-sidebar-panels',
    name: 'Sidebar Panels',
    version: '1.0.0',
    layer: 'platform-infrastructure',
    role: 'sidebar-layout',
    domain: 'platform',
    capabilities: ['sidebar-scroll', 'sidebar-resize'],
    tools: [],
    skills: [],
    associations: [{ type: 'provides', target: 'dsh-web-ui', note: '插件侧栏布局约束' }],
  },
  {
    id: 'agent-rules',
    package: '@local/agent-rules',
    name: 'Agent Rules',
    version: '1.0.0',
    layer: 'knowledge-productivity',
    role: 'rules-library',
    domain: 'knowledge',
    capabilities: ['rules-index', 'rules-query'],
    tools: ['agent_rules'],
    skills: [],
    associations: [{ type: 'provides', target: 'agent-runtime', note: '系统提示规则索引' }],
  },
  {
    id: 'project-progress',
    package: '@local/project-progress',
    name: 'Project Progress',
    version: '0.1.0',
    layer: 'knowledge-productivity',
    role: 'project-management',
    domain: 'productivity',
    capabilities: ['goals', 'scope', 'milestones', 'tasks', 'progress-panel'],
    tools: [],
    skills: [],
    associations: [{ type: 'provides', target: 'work-management', note: '项目进度管理' }],
  },
  {
    id: 'requirement-copilot',
    package: 'dsh-requirement-copilot',
    name: 'Requirement Copilot',
    version: '1.8.0',
    layer: 'knowledge-productivity',
    role: 'requirement-refinement',
    domain: 'productivity',
    capabilities: ['requirement-refine', 'prompt-engineering'],
    tools: ['requirement_refine'],
    skills: ['requirement-refine'],
    associations: [{ type: 'uses', target: 'design-hub', note: '需求整理后进入设计流程' }],
    installed: true,
    status: 'rejected',
    rejectReason: '冒烟 3 次均因模型输出达到上限被截断，未取得可用结果；修复输出限制后复审。',
  },
  {
    id: 'dsh-learning-center',
    package: '@local/dsh-learning-center',
    name: 'DSH Learning Center',
    version: '1.0.0',
    layer: 'knowledge-productivity',
    role: 'learning-center',
    domain: 'knowledge',
    capabilities: ['courses', 'practice', 'progress'],
    tools: [],
    skills: [],
    associations: [{ type: 'provides', target: 'knowledge-base', note: 'DSH 学习课程' }],
  },
  {
    id: 'ai-product-workbench',
    package: '@local/ai-product-workbench',
    name: 'AI Product Selling Workbench',
    version: '1.0.0',
    layer: 'business-domain',
    role: 'product-selling',
    domain: 'business',
    capabilities: ['product-registry', 'channel-adapters', 'mock-publish', 'revenue'],
    tools: [],
    skills: ['ai-product-selling-workbench'],
    associations: [{ type: 'provides', target: 'sales-workbench', note: 'AI 产品上架与收入复盘' }],
  },
  {
    id: 'dsh-merchant-browser-wall',
    package: '@local/dsh-merchant-browser-wall',
    name: 'Merchant Browser Wall',
    version: '1.0.0',
    layer: 'business-domain',
    role: 'delivery-operations',
    domain: 'business',
    capabilities: ['merchant-accounts', 'browser-sessions', 'multi-store-batch', 'product-catalog', 'product-write-approval', 'product-migration', 'product-account-copy', 'finance-export', 'discount-activity', 'promotion-budget', 'erp-bridge', 'telemetry', 'platform-governance', 'desktop-automation', 'platform-field-catalog'],
    tools: ['merchant_wall_base_coverage', 'merchant_wall_batch_autoheal', 'merchant_wall_batch_cancel', 'merchant_wall_batch_create', 'merchant_wall_batch_diagnose', 'merchant_wall_batch_export', 'merchant_wall_batch_prune', 'merchant_wall_batch_recover', 'merchant_wall_batch_retry_failed', 'merchant_wall_batch_status', 'merchant_wall_binding_upsert', 'merchant_wall_bindings', 'merchant_wall_capability_gate', 'merchant_wall_capability_matrix', 'merchant_wall_capability_status', 'merchant_wall_capture_network', 'merchant_wall_config', 'merchant_wall_control_gate', 'merchant_wall_daily_ops', 'merchant_wall_desktop_automation', 'merchant_wall_discount_join_apply', 'merchant_wall_discount_join_preview', 'merchant_wall_discount_join_readback', 'merchant_wall_discount_join_rollback', 'merchant_wall_discount_offline_apply', 'merchant_wall_discount_offline_preview', 'merchant_wall_erp_read', 'merchant_wall_erp_sales_ingest_apply', 'merchant_wall_erp_sales_ingest_preview', 'merchant_wall_erp_tenants', 'merchant_wall_error_codes', 'merchant_wall_finance_create_export_task', 'merchant_wall_finance_export', 'merchant_wall_finance_export_all', 'merchant_wall_finance_export_jobs', 'merchant_wall_find_store', 'merchant_wall_focus_store', 'merchant_wall_health_report', 'merchant_wall_kill_switch', 'merchant_wall_maintenance_cleanup', 'merchant_wall_migrate_data_dir', 'merchant_wall_model_telemetry', 'merchant_wall_platform_fields', 'merchant_wall_product_account_copy_draft', 'merchant_wall_product_account_copy_jobs', 'merchant_wall_product_account_copy_retry', 'merchant_wall_product_account_copy_scan', 'merchant_wall_product_account_copy_start', 'merchant_wall_product_account_copy_validate', 'merchant_wall_product_activity_gap', 'merchant_wall_product_activity_gap_join_preview', 'merchant_wall_product_activity_preview', 'merchant_wall_product_alerts_scan', 'merchant_wall_product_attribute_approve', 'merchant_wall_product_attribute_dryrun', 'merchant_wall_product_batch_approve', 'merchant_wall_product_batch_dryrun', 'merchant_wall_product_batch_job', 'merchant_wall_product_batch_restore', 'merchant_wall_product_capture_template', 'merchant_wall_product_category_approve', 'merchant_wall_product_category_batch', 'merchant_wall_product_category_dryrun', 'merchant_wall_product_category_migrate_approve', 'merchant_wall_product_category_migrate_dryrun', 'merchant_wall_product_category_plan', 'merchant_wall_product_category_preflight', 'merchant_wall_product_create_preview', 'merchant_wall_product_delete_apply', 'merchant_wall_product_delete_preview', 'merchant_wall_product_detail_approve', 'merchant_wall_product_detail_dryrun', 'merchant_wall_product_image_approve', 'merchant_wall_product_image_dryrun', 'merchant_wall_product_migration_batch', 'merchant_wall_product_migration_draft', 'merchant_wall_product_migration_preview', 'merchant_wall_product_migration_validate', 'merchant_wall_product_plan_create', 'merchant_wall_product_plan_run', 'merchant_wall_product_preview', 'merchant_wall_product_rule_create', 'merchant_wall_product_rule_run', 'merchant_wall_product_snapshot', 'merchant_wall_product_snapshot_history', 'merchant_wall_product_tag_approve', 'merchant_wall_product_tag_dryrun', 'merchant_wall_product_tag_structure_preflight', 'merchant_wall_product_title_approve', 'merchant_wall_product_title_dryrun', 'merchant_wall_product_write_approve', 'merchant_wall_product_write_dryrun', 'merchant_wall_product_write_restore', 'merchant_wall_promotion_budget', 'merchant_wall_promotion_budget_adjust', 'merchant_wall_promotion_budget_job', 'merchant_wall_promotion_snapshot', 'merchant_wall_selfcheck', 'merchant_wall_store_session', 'merchant_wall_store_snapshot', 'merchant_wall_store_start', 'merchant_wall_stores', 'merchant_wall_telemetry_heatmap', 'merchant_wall_telemetry_summary', 'merchant_wall_ui_regression'],
    skills: ['dangban-delivery-hub'],
    associations: [{ type: 'provides', target: 'ops-workbench', note: '外卖门店运维与批处理' }],
  },
  {
    id: 'event-schedule',
    package: '@local/event-schedule',
    name: 'Event Schedule',
    version: '2.3.1',
    layer: 'business-domain',
    role: 'event-scheduling',
    domain: 'business',
    capabilities: ['activity-calendar', 'venue-library', 'personnel', 'status'],
    tools: [],
    skills: [],
    associations: [{ type: 'provides', target: 'event-workbench', note: '活动排期与资源库' }],
  },
  {
    id: 'reimbursement',
    package: '@local/reimbursement',
    name: 'Reimbursement',
    version: '0.1.0',
    layer: 'business-domain',
    role: 'event-reimbursement',
    domain: 'business',
    capabilities: ['theme-library', 'budget', 'district-planning', 'export'],
    tools: [],
    skills: [],
    associations: [{ type: 'provides', target: 'event-workbench', note: '活动报价/预算/报销' }],
  },
  {
    id: 'diy-ai-glasses-workbench',
    package: '@local/diy-ai-glasses-workbench',
    name: 'DIY AI Glasses Workbench',
    version: '1.0.0',
    layer: 'experimental',
    role: 'hardware-workbench',
    domain: 'experimental',
    capabilities: ['hardware-design'],
    tools: [],
    skills: [],
    associations: [{ type: 'experimental', target: 'design-hub', note: '待接入设计资产模型' }],
  },
  {
    id: 'info-radar',
    package: '@local/info-radar',
    name: 'Info Radar',
    version: '1.0.0',
    layer: 'experimental',
    role: 'information-radar',
    domain: 'experimental',
    capabilities: ['information-scan'],
    tools: [],
    skills: [],
    associations: [{ type: 'experimental', target: 'connector-hub', note: '待接入外部信息源' }],
  },
]

export function listRegistry(filter = {}) {
  return PLUGIN_REGISTRY.filter((entry) => {
    if (typeof filter.layer === 'string' && entry.layer !== filter.layer) return false
    if (typeof filter.role === 'string' && entry.role !== filter.role) return false
    if (typeof filter.id === 'string' && entry.id !== filter.id) return false
    return true
  })
}

export function getRegistry(id) {
  return PLUGIN_REGISTRY.find((entry) => entry.id === id)
}

export function validateRegistry(registry = PLUGIN_REGISTRY, installedPackages = []) {
  const issues = []
  const ids = new Set()
  const packages = new Set()
  for (const entry of registry) {
    if (typeof entry.id !== 'string' || entry.id === '') issues.push({ severity: 'error', id: entry.package, message: '缺少 id' })
    if (ids.has(entry.id)) issues.push({ severity: 'error', id: entry.id, message: '重复 id' })
    ids.add(entry.id)
    if (typeof entry.package !== 'string' || (entry.package.startsWith('@local/') === false && entry.package.startsWith('dsh-') === false)) issues.push({ severity: 'error', id: entry.id, message: 'package 必须是 @local/* 或 dsh-*' })
    if (packages.has(entry.package)) issues.push({ severity: 'error', id: entry.id, message: '重复 package' })
    packages.add(entry.package)
    if (PLUGIN_LAYERS.includes(entry.layer) === false) issues.push({ severity: 'error', id: entry.id, message: '未知 layer：' + String(entry.layer) })
    if (typeof entry.role !== 'string' || entry.role === '') issues.push({ severity: 'error', id: entry.id, message: '缺少 role' })
    if (Array.isArray(entry.capabilities) === false || entry.capabilities.length === 0) issues.push({ severity: 'warning', id: entry.id, message: '没有 capabilities' })
    if (Array.isArray(entry.associations) === false || entry.associations.length === 0) issues.push({ severity: 'error', id: entry.id, message: '没有关联登记' })
    for (const association of entry.associations || []) {
      if (typeof association.type !== 'string' || association.type === '') issues.push({ severity: 'error', id: entry.id, message: '关联缺少 type' })
      if (typeof association.target !== 'string' || association.target === '') issues.push({ severity: 'error', id: entry.id, message: '关联缺少 target' })
    }
  }
  for (const entry of registry) {
    for (const association of entry.associations || []) {
      if (ids.has(association.target) === false && ['artifact-model', 'token-contract', 'dsh-web-ui', 'dsh-runtime', 'dsh-profile', 'agent-runtime', 'work-management', 'knowledge-base', 'event-workbench', 'sales-workbench', 'ops-workbench', 'unity', 'kicad', 'feishu'].includes(association.target) === false) {
        issues.push({ severity: 'warning', id: entry.id, message: '关联目标未登记：' + association.target })
      }
    }
  }
  const installed = new Set(installedPackages)
  const unregistered = installedPackages.filter((name) => packages.has(name) === false)
  const notInstalled = Array.from(packages).filter((name) => installed.size > 0 && installed.has(name) === false)
  return {
    ok: issues.filter((issue) => issue.severity === 'error').length === 0,
    issues,
    counts: { plugins: registry.length, layers: new Set(registry.map((entry) => entry.layer)).size, tools: registry.reduce((sum, entry) => sum + entry.tools.length, 0), skills: registry.reduce((sum, entry) => sum + entry.skills.length, 0) },
    unregistered,
    notInstalled,
  }
}

export function isApprovedPlugin(entry) {
  return entry !== null && entry !== undefined && entry.installed !== false && entry.status !== 'pending' && entry.status !== 'rejected'
}

export function registrySummary(registry = PLUGIN_REGISTRY) {
  const approved = registry.filter((entry) => isApprovedPlugin(entry))
  const pending = registry.filter((entry) => entry.installed !== false && entry.status === 'pending')
  const rejected = registry.filter((entry) => entry.status === 'rejected')
  const layers = {}
  for (const entry of approved) {
    if (layers[entry.layer] === undefined) layers[entry.layer] = { layer: entry.layer, plugins: [], tools: [], skills: [] }
    layers[entry.layer].plugins.push(entry.id)
    layers[entry.layer].tools.push(...entry.tools)
    layers[entry.layer].skills.push(...entry.skills)
  }
  const counts = {
    plugins: approved.length,
    layers: Object.keys(layers).length,
    tools: approved.reduce((sum, entry) => sum + entry.tools.length, 0),
    skills: approved.reduce((sum, entry) => sum + entry.skills.length, 0),
    pending: pending.length,
    rejected: rejected.length,
  }
  return { counts, layers, pending: pending.map((entry) => entry.id), rejected: rejected.map((entry) => entry.id) }
}

export function renderRegistry(value) {
  if (value === null || value === undefined || value.ok !== true) return '# Plugin registry\n\n' + String(value?.error || 'No result.')
  const lines = ['# Plugin registry', '', '- approved: ' + String(value.counts.plugins) + ' · layers: ' + String(value.counts.layers) + (value.counts.pending > 0 ? ' · pending: ' + String(value.counts.pending) : '') + (value.counts.rejected > 0 ? ' · rejected: ' + String(value.counts.rejected) : ''), '']
  for (const entry of value.plugins || []) {
    lines.push('- `' + entry.id + '` · ' + entry.layer + ' · ' + entry.role + ' · ' + (entry.status || 'approved') + ' · ' + String(entry.capabilities.length) + ' capabilities')
  }
  if (Array.isArray(value.issues) && value.issues.length > 0) {
    lines.push('', '## Issues')
    for (const issue of value.issues) lines.push('- [' + issue.severity + '] `' + issue.id + '` ' + issue.message)
  }
  return lines.join('\n')
}
