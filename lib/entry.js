/**
 * AI-native entry for 设计中心 (Design Hub).
 *
 * One call should tell an agent: what this plugin can do, which tools to use
 * for a goal, what reusable modules exist right now, and what guardrails apply.
 * The manifest is built from live catalogs (systems, recipes, mobile templates,
 * scaffolds and component-kit definitions) so it cannot drift from the tools.
 */
import { readFileSync } from 'node:fs'
import { SYSTEMS, ENGINES, SLOTS } from './catalog.js'
import { listRecipes } from './recipes.js'
import { listMobileTemplates } from './mobile-templates.js'
import { listMobileScaffolds } from './mobile-scaffolds.js'
import { MOBILE_KIT_CATEGORIES, listMobileKitComponents } from './mobile-kit.js'
import { listMobileLoginTemplates, listMobileAuthFlows } from './mobile-auth.js'
import { listMobileAuthComponents, MOBILE_AUTH_COMPONENTS } from './mobile-auth-components.js'
import { AUTH_CONTRACTS_VERSION, AUTH_ERROR_TAXONOMY, AUTH_CONFORMANCE_CASES } from './mobile-auth-contracts.js'
import { listAuthExtensionProviders } from './mobile-auth-p2.js'
import { listAiNative } from './ai-native.js'
import { listUserFeedback } from './user-feedback.js'

function currentPackageVersion() {
  try {
    return JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version || '0.0.0'
  } catch (error) {
    return '0.0.0'
  }
}

export const DESIGN_ENTRY_VERSION = 1
export const DESIGN_ENTRY_SECTIONS = ['overview', 'tools', 'modules', 'routes', 'workflows', 'commands', 'guardrails', 'all']
export const DESIGN_ENTRY_NAME = '设计中心'

const TAGLINE = '设计中心（Design Hub）是给 AI 与项目共用的设计能力层：选型、令牌、验收、移动规范/样板/部件库、原型与证据、资产与画布，以及平面/3D/视频审阅。先调 design_entry，再按路线直接执行。'

const TOOL_GUIDE = [
  { name: 'design_entry', domain: '入口', use: 'AI 能力地图与路由：不知道用哪个工具、或想快速知道有什么能力与模块可用时先调它。', actions: ['overview', 'tools', 'modules', 'routes', 'workflows', 'commands', 'guardrails', 'all'] },
  { name: 'design_catalog', domain: '选型', use: '查询 22 个设计系统 / 23 个设计引擎；按框架、角色、许可筛选或精确看证据。', actions: ['view', 'query', 'id', 'kind', 'framework', 'role', 'license', 'facets'] },
  { name: 'design_plan', domain: '选型', use: '一句 brief → 方向、选型理由、被拒方案、PageSpec、令牌覆盖与下一步工具调用。' },
  { name: 'design_recipe', domain: '选型', use: '8 个页面配方的分区、组件、状态、令牌、无障碍与验收清单。' },
  { name: 'design_tokens', domain: '令牌', use: '导入 DTCG / Tokens Studio / Figma Variables / 扁平令牌，检查 12 槽覆盖、暗色缺口与迁移。' },
  { name: 'design_bridge', domain: '令牌', use: '把选定设计系统桥接成令牌契约：dtcg / css / tailwind / style-dictionary / ts。' },
  { name: 'design_export', domain: '令牌', use: '把令牌编译为多端文件：css / scss / js / json / swift / android。' },
  { name: 'design_mobile', domain: '移动', use: 'iOS / Android / HarmonyOS 规范与令牌；8 个模板、8 个流程样板（scaffold）与 25 个部件/手势模块（components / component / kit）；另有 7 个登录交互原型模板（login-templates / login-template / login-scaffold）、5 个跨 App 授权登录逻辑模板（auth-flows / auth-flow：统一身份链 + 企业微信/微信/抖音/支付宝）、16 个授权标准部件（auth-components / auth-component / auth-kit：P0 8 个授权基础件 + P1 8 个账号安全与恢复件，7 类，支持 phase P0/P1 过滤）与 AuthErrorTaxonomy（17 个错误码）+ AuthProviderAdapter 契约（auth-contracts）；以及 P2 扩展 Provider 标准件（auth-providers / auth-provider：passkey / apple / google / enterprise-sso，4 家 / 8 个实现变体，22 官方来源，21 专项一致性场景，复用 Adapter 契约/错误分类与既有标准组件）。', actions: ['list', 'profile', 'tokens', 'templates', 'template', 'compare', 'export', 'scaffold', 'components', 'component', 'kit', 'login-templates', 'login-template', 'login-scaffold', 'auth-flows', 'auth-flow', 'auth-components', 'auth-component', 'auth-kit', 'auth-contracts', 'auth-providers', 'auth-provider'] },
  { name: 'design_ai_native', domain: 'AI-native', use: 'AI-native 接口设计与 AI 访问调度：11 条设计原则、8 个界面模式、16 个原创自包含可交互 HTML 原型（desktop/mobile）、10 个 AI 访问调度模式 + Design Hub 参考访问策略（工具分级/预算/重试/租约/长任务/审计）、16 项验收检查表 + 可执行启发式审计 audit（19 条规则：interface 9 + scheduling 10；不是安全扫描/合规认证）+ verify 组合校验（audit + 通用 design_validate；16 个内建模板均通过两项检查得 100 分）+ save-prototype 原型直存（Host 内生成并保存至项目原型修订库，绕开 CLI/MCP 16KiB 请求体限制）；含已拉取的开放许可上游快照（OpenAI Apps SDK UI tokens、MCP Apps 示例壳）与标准化调研（shadcn/ui AI Elements、Apple HIG、PAIR、HAX、AG-UI、A2A、MCP Tasks）。', actions: ['list', 'principles', 'patterns', 'pattern', 'scheduling', 'templates', 'template', 'scaffold', 'audit', 'verify', 'save-prototype', 'checklist'] },
  { name: 'design_user_feedback', domain: '用户反馈', use: '用户反馈与闭环设计规范：12 原则 + 12 模式（P0 7+P1 4+P2 1 全部已交付）+ 四态与类型文案 + 契约参考（幂等/三层去重/指纹/统一错误码/多租户隔离/15 条不变量/指标/API 轮廓）+ 原创自包含 HTML 原型（12 模板 × desktop/mobile = 24）+ 30 条反馈启发式审计 + verify（audit + 通用 design_validate；内建 24 个均 pass/100）+ save-prototype + 22 项检查表。只吸收契约与不变量；模板独立原创不复制项目源码/DDL；P1 已含 AI 草稿/语音反馈采集入口、结果评价、洞察自动监察、修复回访；通用语音交互设计后续独立立项；P2 公共反馈板已交付（原创，不复制 Fider AGPL 代码）。', actions: ['list', 'principles', 'patterns', 'pattern', 'specs', 'contracts', 'templates', 'template', 'scaffold', 'audit', 'verify', 'save-prototype', 'checklist'] },
  { name: 'design_dsh', domain: 'DSH 插件', use: 'DSH 插件 UI 与交互设计专用设计引擎：基于本机 DSH 0.3.0-rc.2 的 116 个主题令牌（--dsw-* 实际值）、27 条交互规则、7 个插件 UI 模式；支持令牌导出与 CSS/markup/code 启发式审计。', actions: ['list', 'profile', 'tokens', 'rules', 'patterns', 'audit', 'export'] },
  { name: 'design_validate', domain: '验收', use: '确定性设计验收：对比度、焦点可见性、alt、按钮名称、触控与间距、占位符；error 必须先修复。' },
  { name: 'design_prototype', domain: '原型', use: '保存 HTML 原型修订链（apply / get / selection）；在「设计中心 → 原型」页预览与点选。' },
  { name: 'design_evidence', domain: '证据', use: '用隔离浏览器截取 Prototype 或受约束 HTML，写入 .design-hub/evidence/（外部 DNS 阻断）。' },
  { name: 'design_gate', domain: '闸门', use: '项目设计闸门：brief → directions / select → qa；只有所有检查 pass 且有证据才 ready。' },
  { name: 'design_context', domain: '记忆', use: '读写项目设计记忆：系统、品牌、例外、决策、评审，供下一个智能体继承。' },
  { name: 'design_artifact', domain: '资产', use: '登记图片 / HTML / 视频 / 令牌 / 模型等 Artifacts，管理状态、标签、谱系、批注与 print/模型/视频元数据。' },
  { name: 'design_asset', domain: '资产', use: '全局资产库（内容寻址、FTS、集合、权利、项目引用、画布联动、模型登记）+ 标准资产登记 action:"register"（design-hub.asset-registration/v1：校验/指纹/幂等/权利默认 needs-review/一次完成 Artifact→资产库→项目链接→集合；import/import-local 默认 dry-run 仅用于批量迁移）；MCP design-hub-mcp / CLI design-hub register-asset / skill design-asset-registration。', actions: ['register', 'import', 'import-local', 'query', 'get', 'link', 'link-all', 'unlink', 'verify', 'export', 'stats', 'collections', 'collection-create', 'collection-update', 'collection-delete', 'collection-add', 'collection-remove', 'rights', 'canvas', 'cleanup', 'provenance', 'compare', 'favorite', 'cover', 'gallery', 'model-register', 'model-list', 'model-scan'] },
  { name: 'design_board', domain: '资产', use: '方案画布：把 Artifacts / Runs / 系统 / 组件放到画布上，自动布局、连线、分组、分支与目录图谱。' },
  { name: 'design_run', domain: '生成', use: 'ComfyUI 等外部生成 Run：预检、队列、状态、收集、重试、快照、风险闸门与谱系。' },
  { name: 'design_graphic', domain: '平面', use: '平面 / 印前：格式、成品尺寸、出血、安全区、DPI、色彩计划与 print 预检。' },
  { name: 'design_3d', domain: '3D', use: '3D 资产审阅：GLB / GLTF / OBJ / STL 的网格、材质、贴图、动画、LOD、单位预检、转台快照与 Blender PBR 渲染。' },
  { name: 'design_video', domain: '视频', use: '视频 / 动效审阅：分辨率、帧率、时长、音轨、字幕预检、关键帧、黑帧与并排版本对比。' },
  { name: 'design_registry', domain: '能力登记', use: '插件能力登记表与关联图：查看各插件 capabilities / tools / skills、校验完整性、登记与生成能力地图。' },
]

const SKILL_GUIDE = [
  { id: 'design-master', use: '端到端 UI 设计主流程：方向、选型、令牌、规格、实现、验收。' },
  { id: 'design-review', use: '只评审现有 UI / 截图 / 代码，输出带 ruleId/where/fix 的报告，默认不改代码。' },
  { id: 'design-tokens', use: '令牌、主题、换肤、迁移与多端导出。' },
  { id: 'design-mobile', use: 'iOS / Android / HarmonyOS 规范、令牌、模板、部件库与可交互样板。' },
  { id: 'design-ai-native', use: 'AI-native 接口设计（AI 助手/Copilot/生成式 UI/审批门/长任务/转人工/隐私偏好）与 AI 访问调度（预算/公平队列/长任务/幂等重试/租约/审计）及原创 HTML 原型模板。' },
  { id: 'design-user-feedback', use: '用户反馈与闭环设计规范：反馈入口/故障/需求表单/页面确认与点选/截图标注/我的反馈/管理处理台/上下文隐私/AI 草稿与语音反馈边界/契约不变量/审计与验收；12 模式、原创原型模板与契约参考。' },
  { id: 'design-asset-registration', use: '资产登记标准（design-hub.asset-registration/v1）：用 design_asset({ action:"register", projectPath, registration }) 一次完成校验/sha256/幂等/权利默认/Artifact→全局资产库→项目链接→集合并返回标准回执；标准 MCP 服务 design-hub-mcp、CLI design-hub register-asset 与集成包/契约。' },
  { id: 'design-a11y', use: 'WCAG 2.2 AA 无障碍专项审计与修复建议。' },
  { id: 'design-workbench', use: 'Artifacts / Runs、Prototype、画布与全局资产库。' },
  { id: 'design-graphic', use: '平面设计与印前预检。' },
  { id: 'design-3d', use: '3D 资产审阅、转台与 Blender PBR 渲染。' },
  { id: 'design-video', use: '视频 / 动效 / 字幕 / 关键帧的交付预检。' },
  { id: 'design-hub-cli', use: 'CLI 接入、CI、批处理与外部 Agent；入口与工具发现。' },
  { id: 'design-dsh-plugin', use: 'DSH 插件 UI 与交互设计：本机 DSH 主题令牌、共享原语、AppFrame 布局、插件模式与契约审计。' },
]

const ROUTES = [
  {
    id: 'orientation', title: '第一次进入 / 不知道有什么能力或模块',
    keywords: ['第一次', '入口', '能力地图', '有什么能力', '有什么模块', '怎么用', 'help', 'overview', 'start', '能做什么', '不知道用哪个', '模块'],
    tools: ['design_entry'],
    steps: ['design_entry({})', 'design_entry({ section: "modules" })', 'design_entry({ goal: "<用一句话说目标>" })'],
  },
  {
    id: 'design-system', title: '选设计系统 / 看目录 / 做计划',
    keywords: ['选型', '设计系统', '目录', '计划', 'brief', 'plan', 'system', '框架', '对比', '配方'],
    tools: ['design_catalog', 'design_plan', 'design_recipe'],
    steps: ['design_catalog({ view: "compact", query: "<可选关键词>" })', 'design_plan({ brief: "<产品、用户、平台、约束>" })', 'design_recipe({ id: "<dashboard|auth|mobile-checkout|…>" })'],
  },
  {
    id: 'tokens', title: '令牌 / 主题 / 换肤 / 多端导出',
    keywords: ['令牌', 'token', '主题', '换肤', '暗色', '颜色', '变量', 'bridge', 'export', '品牌色'],
    tools: ['design_tokens', 'design_bridge', 'design_export', 'design_validate'],
    steps: ['design_context({ action: "get" })', 'design_tokens({ systemId: "<id>", tokens: "<现有令牌>" })', 'design_bridge({ systemId: "<id>", format: "css", prefix: "app", dark: true })', 'design_export({ tokens: "<令牌>", prefix: "app", targets: ["css","json","swift","android"] })'],
  },
  {
    id: 'ai-native', title: 'AI-native 接口设计 / AI 访问调度 / 可交互原型模板',
    keywords: ['ai native', 'ai-native', 'ainative', 'ai-native 设计', 'ai 界面', 'ai界面', 'ai 原生', 'ai原生', 'agentic', 'agent ui', 'agent 界面', 'ai ux', '生成式 ui', 'generative ui', 'copilot', '副驾', 'human in the loop', 'human-in-the-loop', '人在回路', '人工审批', '审批门', '人工接管', '转人工', 'agent handoff', 'ai 访问', 'ai访问', '访问调度', '调度设计', 'ai 调度', 'ai调度', '准入控制', '限流', '配额', '退避', '熔断', '幂等', '任务队列', '异步任务', '长任务', '资源租约', '会话控制', 'mcp apps', 'apps sdk', 'ai elements', 'ag-ui', 'a2a', 'hax', 'pair', 'ai 偏好', 'ai 记忆', '隐私控制'],
    tools: ['design_ai_native', 'design_prototype', 'design_validate', 'design_gate'],
    steps: ['design_ai_native({ action: "list" })', 'design_ai_native({ action: "principles" })', 'design_ai_native({ action: "patterns" })', 'design_ai_native({ action: "pattern", id: "<agent-chat|approval-checkpoint|...>" })', 'design_ai_native({ action: "scheduling" })', 'design_ai_native({ action: "templates" })', 'design_ai_native({ action: "scaffold", templateId: "ai-agent-chat", viewport: "desktop" })', 'design_ai_native({ action: "audit", templateId: "ai-agent-chat", viewport: "desktop" })', 'design_ai_native({ action: "verify", templateId: "ai-agent-chat", viewport: "desktop" }) → AI audit + 通用 design_validate（可加 save:true 直存）', 'design_ai_native({ action: "save-prototype", templateId: "ai-agent-chat", viewport: "desktop", projectPath }) → 保存 r1 并自动审计', 'design_validate({ tokens, css, markup })', 'design_gate({ action: "qa", checks, evidence })', 'design_ai_native({ action: "checklist" })'],
  },
  {
    id: 'user-feedback', title: '用户反馈与闭环设计 / 提报表单 / 反馈处理台 / 原型模板',
    keywords: ['用户反馈', '反馈收集', '反馈功能', '反馈系统', '反馈工单', '工单', '故障反馈', '需求反馈', 'bug 反馈', 'bug反馈', '问题反馈', '报故障', '提需求', '反馈按钮', '反馈入口', '反馈表单', '意见反馈', '用户反馈板', '反馈看板', '反馈处理台', '反馈池', '需求池', '我的反馈', '截图标注', '点选定位', '页面确认', '自动监察', '反馈闭环', '反馈回流', '反馈卡片', '反馈球', '悬浮球', 'voice feedback', 'user feedback', 'feedback', 'nps', 'csat', '反馈合规', '反馈隐私', '回归', '幂等去重'],
    tools: ['design_user_feedback', 'design_prototype', 'design_validate', 'design_gate'],
    steps: ['design_user_feedback({ action: "list" })', 'design_user_feedback({ action: "principles" })', 'design_user_feedback({ action: "patterns" }) → pattern({ id })', 'design_user_feedback({ action: "specs", topic: "form" })', 'design_user_feedback({ action: "contracts", topic: "invariants" })', 'design_user_feedback({ action: "templates" }) → template({ id })', 'design_user_feedback({ action: "scaffold", templateId: "feedback-bug-form", viewport: "desktop" })', 'design_user_feedback({ action: "audit", templateId: "feedback-bug-form", viewport: "desktop" })', 'design_user_feedback({ action: "verify", templateId: "feedback-bug-form", viewport: "desktop" }) → 30 条反馈启发式审计 + 通用 design_validate（内建 24 原型均 pass/100；可加 save:true）', 'design_user_feedback({ action: "save-prototype", templateId: "feedback-admin-triage", viewport: "desktop", projectPath }) → Host 内保存并返回预览 URL', 'design_gate({ action: "qa", checks, evidence })', 'design_user_feedback({ action: "checklist" })'],
  },
  {
    id: 'web-ui', title: '从零做页面 / 组件 / UI 改版',
    keywords: ['页面', '组件', 'ui', '界面', '仪表盘', '表单', '改版', '设计稿', '设计一个', '做页面', '做组件'],
    tools: ['design_entry', 'design_plan', 'design_context', 'design_prototype', 'design_validate', 'design_evidence', 'design_gate'],
    steps: ['design_entry({ goal: "<一句话目标>" })', 'design_plan({ brief: "<产品、用户、平台、约束>" })', 'design_context({ action: "get" })', 'design_validate({ tokens, css, markup })', 'design_prototype({ action: "apply", title: "<页面名>", html: "<HTML>" })', 'design_evidence({ action: "capture", prototypeId: "<id>" })', 'design_gate({ action: "qa", checks: "<逐项 pass>", evidence: "<证据路径>" })'],
  },
  {
    id: 'mobile', title: '移动规范 / 三端模板 / 部件库 / 手势模块',
    keywords: ['移动', '移动端', '手机', 'ios', 'android', 'harmonyos', '鸿蒙', '安卓', '三端', '组件', '部件', '零件', '手势', '下拉刷新', '拖拽', '排序', '滑动', '长按', '双击', '放大', '样板', '模板', 'template', 'scaffold', 'kit'],
    tools: ['design_mobile', 'design_prototype', 'design_validate', 'design_gate'],
    steps: ['design_mobile({ action: "list" })', 'design_mobile({ action: "profile", platformId: "ios" })', 'design_mobile({ action: "components", category: "gesture" })', 'design_mobile({ action: "component", componentId: "drag-sort", platformId: "ios" })', 'design_mobile({ action: "kit", platformId: "ios" })', 'design_mobile({ action: "scaffold", platformId: "ios", templateId: "sign-in" })'],
  },
  {
    id: 'dsh-plugin', title: 'DSH 插件 UI / 交互设计（设计引擎与令牌）',
    keywords: ['dsh', 'dsh 插件', 'dsh插件', '插件设计', '插件界面', 'plugin ui', 'dsh ui', '插件面板', '插件交互', '设置页', '设置卡片', '设计引擎', '交互设计', 'dsh-plugin', 'dsw', '设计系统插件'],
    tools: ['design_dsh', 'design_validate', 'design_prototype', 'design_evidence', 'design_gate', 'design_context'],
    steps: ['design_dsh({ action: "list" })', 'design_dsh({ action: "profile" })', 'design_dsh({ action: "tokens", theme: "light" })', 'design_dsh({ action: "rules", category: "focus" })', 'design_dsh({ action: "patterns", patternId: "settings-form" })', 'design_dsh({ action: "audit", css, markup, code })', 'design_validate({ tokens, css, markup })'],
  },
  {
    id: 'auth-login', title: '登录页交互原型 / 跨 App 授权登录逻辑',
    keywords: ['登录', '登录页', '登录页面', '登录方式', '第三方登录', '授权登录', '跨app', '跨 app', '跨App', '登录模板', '身份链', '身份链条', '企业微信登录', '企微登录', '微信登录', '微信授权', '抖音登录', '抖音授权', '支付宝登录', '支付宝授权', '扫码登录', '二维码登录', '手机号绑定', '绑定手机号', '账号绑定', '身份冲突', '账号合并', 'unionid', 'union_id', 'openid', 'open_id', 'oauth', 'sso', '授权码', '标准化部件', '标准件', '标准交互部件', '授权标准部件', '授权标准件', '错误分类', '错误恢复', 'adapter', 'auth-components', 'auth-kit', 'auth-contracts', '账号恢复', '无法登录', '二次验证', '重认证', 'step-up', '风控挑战', '登录设备', '设备管理', '多账号切换', '账号切换', '游客升级', '通知偏好', '安全通知', '第三方sdk', 'sdk清单', '隐私清单', '数据共享', 'passkey', '通行密钥', 'webauthn', 'fido2', 'apple', '苹果登录', 'siwa', 'google', '谷歌登录', 'gmail', '企业sso', '企业单点登录', '单点登录', 'sso', 'oidc', 'saml', '企业身份提供方', '身份提供方', 'identity provider'],
    tools: ['design_mobile', 'design_prototype', 'design_validate', 'design_gate', 'design_context'],
    steps: ['design_mobile({ action: "login-templates" })', 'design_mobile({ action: "login-template", templateId: "auth-entry" })', 'design_mobile({ action: "login-scaffold", templateId: "auth-entry", platformId: "ios" })', 'design_mobile({ action: "auth-flows" })', 'design_mobile({ action: "auth-flow", flowId: "identity-chain" })', 'design_mobile({ action: "auth-flow", flowId: "wecom", variantId: "in-app-oauth" })', 'design_mobile({ action: "auth-flow", flowId: "wechat", variantId: "web-qr-login" })', 'design_mobile({ action: "auth-flow", flowId: "douyin", variantId: "web-scan-login" })', 'design_mobile({ action: "auth-flow", flowId: "alipay", variantId: "web-redirect" })', 'design_validate({ tokens, css, markup })', 'design_prototype({ action: "apply", title, html })', 'design_evidence({ action: "capture", prototypeId })', 'design_gate({ action: "qa", checks, evidence })', 'design_mobile({ action: "auth-components" })', 'design_mobile({ action: "auth-component", componentId: "auth-result-recovery", platformId: "ios" })', 'design_mobile({ action: "auth-kit", platformId: "ios" })', 'design_mobile({ action: "auth-contracts" })', 'design_mobile({ action: "auth-components", phase: "P1" })', 'design_mobile({ action: "auth-component", componentId: "account-recovery-panel", platformId: "ios" })', 'design_mobile({ action: "auth-providers" })', 'design_mobile({ action: "auth-provider", providerId: "passkey", variantId: "platform-authenticator" })'],
  },
  {
    id: 'prototype-qa', title: '原型 / 截图证据 / 设计验收',
    keywords: ['原型', 'prototype', '截图', '证据', '验收', 'gate', 'validate', '评审', 'review', '无障碍', 'a11y', '对比度', '检查', '是否符合'],
    tools: ['design_prototype', 'design_evidence', 'design_validate', 'design_gate', 'design_context'],
    steps: ['design_prototype({ action: "apply", title: "<标题>", html: "<完整 HTML>" })', 'design_evidence({ action: "capture", prototypeId: "<id>", revision: 1, width: 430, height: 900 })', 'design_validate({ tokens, css, markup })', 'design_gate({ action: "qa", checks: "<逐项 pass>", evidence: ["<截图路径>"] })'],
  },
  {
    id: 'graphic', title: '平面 / 海报 / 印刷 / 印前预检',
    keywords: ['平面', '海报', '印刷', '印前', '出血', 'dpi', '包装', '传单', '名片', 'graphic', 'print', '色彩空间'],
    tools: ['design_graphic', 'design_artifact', 'design_board'],
    steps: ['design_graphic({ action: "formats" })', 'design_graphic({ action: "plan", formatId: "a4-flyer", usage: "print" })', 'design_graphic({ action: "preflight", print: "<print 元数据>" })', 'design_artifact({ action: "add", ... })'],
  },
  {
    id: 'model3d', title: '3D 资产审阅 / 转台 / Blender 渲染',
    keywords: ['3d', '模型', 'glb', 'gltf', 'obj', 'stl', '转台', 'blender', 'pbr', '网格', '材质', '贴图'],
    tools: ['design_3d', 'design_artifact', 'design_board'],
    steps: ['design_3d({ action: "formats" })', 'design_3d({ action: "inspect", path: "<model.glb>" })', 'design_3d({ action: "preflight", path: "<model.glb>" })', 'design_3d({ action: "render", path: "<model.glb>" })'],
  },
  {
    id: 'video', title: '视频 / 动效 / 字幕 / 关键帧审阅',
    keywords: ['视频', '动效', '字幕', 'mp4', 'mov', '关键帧', '黑帧', 'video', 'ffmpeg', '并排'],
    tools: ['design_video', 'design_artifact', 'design_board'],
    steps: ['design_video({ action: "formats" })', 'design_video({ action: "inspect", path: "<video.mp4>" })', 'design_video({ action: "preflight", path: "<video.mp4>", formatId: "landscape-1080p" })', 'design_video({ action: "frames", path: "<video.mp4>" })'],
  },
  {
    id: 'asset-registration', title: '标准资产登记（MCP / CLI / skill 同一契约）',
    keywords: ['登记资产', '资产登记', '资产', '登记', '标准登记', 'asset.register', 'register-asset', '资产回执', 'asset receipt', '幂等登记', '权利登记', 'sha256', '标准mcp', '标准 mcp', 'mcp 服务', '标准mcp服务', 'cli', 'skill', '登记资产的动作', '资产入库', '资产标准化'],
    tools: ['design_asset', 'design_artifact', 'design_context'],
    steps: ['加载 design-asset-registration 技能', 'design_asset({ action: "register", projectPath: "<项目>", dryRun: true, registration: { title: "<标题>", path: "<文件>", kind: "<kind>" } }) → 检查 plan/幂等键', 'design_asset({ action: "register", projectPath: "<项目>", registration: { title, path, kind, tags, license, rights, role } }) → 标准回执 artifactId/assetId/revisionId/sha256/rights/links', 'MCP：design-hub-mcp 的 design_asset + action register；CLI：design-hub register-asset --file request.json --json；契约/示例：integration/asset-registration/', '按 receipt.next 用 present 预览 / design_asset.get 查询；重复调用回放；批量迁移才用 import/import-local'],
  },
  {
    id: 'workbench-assets', title: '文稿归档 / 全局资产库 / 画布',
    keywords: ['文稿', '资产', '资产登记', '登记资产', 'asset.register', 'register-asset', 'artifact', 'asset', '画布', 'board', '缩略图', '批注', '登记', '资产库', '收藏'],
    tools: ['design_artifact', 'design_asset', 'design_board', 'design_context'],
    steps: ['design_asset({ action: "register", projectPath: "<项目>", dryRun: true, registration: { title: "<标题>", path: "<相对项目文件>", kind: "<标准 kind>" } })', 'design_asset({ action: "register", projectPath: "<项目>", registration: { title: "<标题>", path: "<相对项目文件>", kind: "<标准 kind>", tags: ["<标签>"], license: "<许可>", rights: { status: "needs-review", allowedUses: ["internal"] }, role: "<role>" } })', 'design_asset({ action: "get", id: "<receipt.assetId>" }) / present({ files: [...] })', 'design_board({ action: "create", artifactIds: ["<id>"] })', 'design_context({ action: "append", entry: { kind: "decision", title: "<标题>", summary: "<摘要>" } })'],
  },
  {
    id: 'comfy-run', title: 'ComfyUI / 外部生成 Run',
    keywords: ['comfyui', 'run', '生成任务', '工作流', '队列', '重试', '快照', '采集', 'workflow'],
    tools: ['design_run', 'design_artifact', 'design_board'],
    steps: ['design_run({ action: "preflight", workflowPath: "<workflow.json>" })', 'design_run({ action: "submit", workflowPath: "<workflow.json>" })', 'design_run({ action: "status", id: "<runId>" })', 'design_run({ action: "collect", id: "<runId>" })'],
  },
  {
    id: 'project-memory', title: '项目设计记忆 / 决策 / 例外',
    keywords: ['上下文', '记忆', '决策', '例外', '历史', 'context', '继承', '项目设置', '约定'],
    tools: ['design_context'],
    steps: ['design_context({ action: "get" })', 'design_context({ action: "set", patch: { systemId: "<id>", brand: { primary: "<#RRGGBB>" } } })', 'design_context({ action: "append", entry: { kind: "decision"|"exception"|"review", title: "<标题>", summary: "<摘要>" } })'],
  },
  {
    id: 'capability-registry', title: '插件能力登记 / 能力地图',
    keywords: ['登记', '注册', 'registry', '能力地图', '插件能力', '插件清单'],
    tools: ['design_registry', 'design_entry'],
    steps: ['design_registry({ action: "list" })', 'design_registry({ action: "get", id: "design-hub" })', 'design_entry({ section: "tools" })'],
  },
]

const WORKFLOWS = [
  {
    id: 'ui-from-brief', title: '从 brief 到可验收页面', when: '新做或改造 Web/移动界面，需要完整决策与证据',
    steps: ['design_entry({ goal: "<brief>" })', 'design_context({ action: "get" })', 'design_plan({ brief: "<brief>" })', 'design_bridge / design_tokens / design_mobile（按平台生成令牌）', 'design_validate({ tokens, css, markup })', 'design_prototype({ action: "apply", title, html })', 'design_evidence({ action: "capture", prototypeId })', 'design_gate({ action: "qa", checks, evidence })'],
  },
  {
    id: 'mobile-library', title: '移动规范 / 样板 / 部件与手势库', when: '需要 iOS/Android/HarmonyOS 规范、令牌、可交互样板或可复用组件',
    steps: ['design_mobile({ action: "list" })', 'design_mobile({ action: "tokens", platformId })', 'design_mobile({ action: "components", category })', 'design_mobile({ action: "component", componentId, platformId })', 'design_mobile({ action: "kit", platformId })', 'design_mobile({ action: "scaffold", platformId, templateId })', 'design_prototype → design_validate → design_gate'],
  },
  {
    id: 'auth-login', title: '登录页原型与跨 App 授权登录设计', when: '设计登录/注册入口、第三方授权同意、扫码登录、授权返回、手机号绑定、账号身份链/冲突或评估企业微信/微信/抖音/支付宝授权登录逻辑',
    steps: ['design_mobile({ action: "login-templates" })', 'design_mobile({ action: "login-template", templateId })', 'design_mobile({ action: "login-scaffold", templateId, platformId })', 'design_mobile({ action: "auth-flows" })', 'design_mobile({ action: "auth-flow", flowId: "identity-chain" })', '按目标 provider 取 auth-flow（wecom / wechat / douyin / alipay，必要时带 variantId）', 'design_prototype → design_validate → design_evidence → design_gate', '真实接入选型/服务端设计时遵守官方来源与安全规则，不把模板当可直接上线的 SDK/后端', 'design_mobile({ action: "auth-components" })', 'design_mobile({ action: "auth-kit", platformId })', 'design_mobile({ action: "auth-contracts" })', 'design_mobile({ action: "auth-components", phase: "P1" })', 'design_mobile({ action: "auth-component", componentId: "account-recovery-panel", platformId: "ios" })', 'design_mobile({ action: "auth-providers" })', 'design_mobile({ action: "auth-provider", providerId: "passkey", variantId: "platform-authenticator" })'],
  },
  {
    id: 'ai-native', title: 'AI-native 接口设计与 AI 访问调度', when: '设计 AI 助手/Copilot/生成式 UI、审批门/长任务/转人工/隐私控制，或设计 AI 访问的预算/队列/限流/重试/租约/审计；需要原创可交互原型与上游标准化参考',
    steps: ['design_ai_native({ action: "list" })', 'design_ai_native({ action: "principles" })', 'design_ai_native({ action: "patterns" }) → pattern({ id })', 'design_ai_native({ action: "scheduling" })', 'design_ai_native({ action: "templates" }) → template({ id })', 'design_ai_native({ action: "scaffold", templateId, viewport })', 'design_ai_native({ action: "audit", templateId, viewport }) 或 audit({ markup, css, schedule })', 'design_ai_native({ action: "verify", templateId, viewport, save? }) 组合 AI-native audit + 通用 design_validate', 'design_ai_native({ action: "save-prototype", templateId, viewport, projectPath }) 直接保存原型并返回自动审计摘要', 'design_validate → design_gate', 'design_ai_native({ action: "checklist" }) 自检；官方资料/上游快照边界按需标注'],
  },
  {
    id: 'user-feedback', title: '用户反馈与闭环设计（规范、契约、原型模板、审计）', when: '设计/改造反馈入口、故障/需求表单、页面确认/点选、截图标注、我的反馈、管理处理台、上下文隐私、AI 草稿与语音反馈边界、公共反馈板或验收反馈系统',
    steps: ['design_user_feedback({ action: "list" })', 'design_user_feedback({ action: "principles" })', 'design_user_feedback({ action: "patterns" }) → pattern({ id })', 'design_user_feedback({ action: "specs", topic: "form" }) 或 topic: "context" / "accessibility" / "ai-voice"', 'design_user_feedback({ action: "contracts", topic: "invariants" }) 或 "dedupe" / "errors" / "isolationChecklist"', 'design_user_feedback({ action: "templates" }) → template({ id })', 'design_user_feedback({ action: "scaffold", templateId, viewport })', 'design_user_feedback({ action: "audit", templateId, viewport }) 或 audit({ markup, css })', 'design_user_feedback({ action: "verify", templateId, viewport, save? })', 'design_user_feedback({ action: "save-prototype", templateId, viewport, projectPath })', 'design_validate → design_gate；design_user_feedback({ action: "checklist" }) 自检'], headerNote: '只吸收契约与不变量；模板原创，不复制项目源码；P0+P1+P2 已全部交付（P1 AI 草稿/语音采集入口/结果评价/洞察监察/修复回访；P2 公共反馈板/路线图/更新日志）；通用语音交互设计另行独立立项。',
  },
  {
    id: 'token-handoff', title: '令牌迁移与多端交付', when: '已有设计系统或 UI 库，需要盘点、迁移、换肤或多端文件',
    steps: ['design_tokens({ systemId, tokens })', 'design_bridge({ systemId, format, prefix, dark })', 'design_export({ tokens, prefix, targets })', 'design_validate({ tokens, css, markup })'],
  },
  {
    id: 'asset-registration', title: '标准资产登记（MCP / CLI / skill 同一契约）', when: '把图片/HTML 原型/文档/视频/3D/令牌/源码等交付物登记为可复用资产，需要标准回执、幂等、权利与项目引用',
    steps: ['加载 design-asset-registration 技能（便携副本 skills/design-asset-registration.md）', '先验收：design_validate / design_gate / 领域审阅', 'design_asset({ action: "register", projectPath, dryRun: true, registration: { title, path, kind, tags, license, rights, role } }) → 检查 plan 与幂等键', '真实登记：design_asset({ action: "register", projectPath, registration: { ... } })；或 MCP 服务 design-hub-mcp 调用 design_asset；或 CLI design-hub register-asset --file request.json --json', '按 receipt 用 present 预览 / design_asset.get 查询；重复调用为幂等回放；批量迁移仍用 import/import-local（默认 dry-run）', '契约与示例：integration/asset-registration/（README、contract schema、mcp、cli、examples）'],
  },
  {
    id: 'visual-review', title: '平面 / 3D / 视频审阅', when: '非 UI 的设计物料审阅与交付预检',
    steps: ['design_graphic / design_3d / design_video ({ action: "formats" })', 'plan / inspect / preflight', 'design_artifact({ action: "add", ... })', 'design_board({ action: "create", artifactIds })'],
  },
  {
    id: 'project-handoff', title: '项目交接与资产沉淀', when: '把本轮设计结果交给下一个智能体或项目成员',
    steps: ['design_validate → design_gate({ action: "qa" }) 验收', 'design_context({ action: "append", entry: { kind: "decision"|"review", ... } })', 'design_asset({ action: "register", projectPath, registration: { title, path, kind, tags, license, rights, role } })（先 dryRun:true 可预检；标准回执含 artifactId/assetId/revisionId）', 'present({ files }) / design_board({ action: "create", artifactIds })', 'design_gate({ action: "status" })'],
  },
  {
    id: 'dsh-plugin-ui', title: 'DSH 插件 UI 与交互设计', when: '为 DeepSeek Harness 设计/实现/评审插件主面板、设置页、Modal、筛选 tabs、状态反馈或详情页',
    steps: ['design_dsh({ action: "list" })', 'design_dsh({ action: "profile" })', 'design_dsh({ action: "tokens" })', 'design_dsh({ action: "patterns", patternId })', '按模式组合 DSH 共享原语（Button/Modal/SettingsForm 等），继承宿主 --dsw-* 令牌', 'design_dsh({ action: "audit", css, markup, code })', 'design_validate({ tokens, css, markup })', 'design_prototype → design_evidence → design_gate'],
  },
]

const GUARDRAILS = [
  '先读再答：设计系统、平台官方规范、印刷参数、3D 预算与视频规则一律从工具读取，不凭记忆编造；official / official-source 与 adapter 必须分开表述。',
  '交付门槛：design_validate 有 error 不得交付；warning 逐条处理或写入 design_context 例外；design_gate 只有 QA 全 pass 且有证据才 ready。',
  '设计流程：没有明确视觉目标时先走 design_gate 的三方向；有官方平台规范/已有品牌作为目标时在 brief 里说明 visualTarget。',
  '证据优先：HTML 原型用 design_prototype + design_evidence 留存；不要把“代码写完”或“导出文件存在”当成“设计已验收”。',
  '模块边界：移动样板/部件库是原创 HTML 演示起点，不是生产认证/支付/原生 App；未做真机、WebView、读屏人工验证或 Swift 真实编译时要明确说明（本机 Swift 编译按决定跳过）。',
  '授权登录边界：7 个登录交互原型是本地 HTML 交互模板（不生成真实二维码、不发送真实短信、不连接真实 provider SDK）；5 个跨 App 授权逻辑模板（identity-chain + 企业微信/微信/抖音/支付宝）基于官方公开文档与 Design Hub adapter 编排，不是可直接上线的 SDK/后端实现；token/client_secret/corpsecret/应用私钥只在服务端，identity 以服务端换取结果为准，禁止静默合并账号。',
  '授权标准部件与契约边界：8 个 P0 部件是本地 HTML/CSS/JS 演示 + 接口/事件/状态契约，不是生产组件包；auth-contracts 的 AuthErrorTaxonomy、AuthProviderAdapter 与能力声明是设计/实现契约，不是可直接运行的 SDK/后端；Provider 能力中的 unknown/to_verify 项必须接入前按官方最新文档验证，错误信号未在映射表时由 adapter 显式映射，不得直接展示原始 Provider 错误。',
  'P1 账号安全与恢复部件边界：账号恢复、二次验证、风控挑战、设备会话、多账号切换、游客升级、通知偏好与第三方 SDK 清单均为本地 HTML 演示 + 契约，不连接真实身份/风控/会话/消息系统，设备、账号、SDK 清单均为合成演示数据；不是生产组件包或安全合规证明，接入时须由服务端校验验证码/token、授权 grant、撤销范围并记录脱敏审计。',
  'P2 扩展 Provider 标准件边界：auth-providers/auth-provider 是 passkey / apple / google / enterprise-sso 的官方公开标准与文档摘录 + Design Hub adapter 契约、能力声明、方法映射与专项一致性场景（22 来源/8 变体/21 场景），不是平台官方 SDK、RP/SP/IdP 或后端实现；所有 unknown/to_verify（WebAuthn/平台版本、Apple 原生 nonce 与 token/密钥生命周期、Google SDK 类名/版本与 aud 配置、企业 IdP 元数据/证书/NameID/属性与 SLO 等）必须接入前按官方最新文档与真实环境复核；复用既有标准组件与错误分类，不保证任何认证、审核或合规结论。',
  'AI-native 模块边界：design_ai_native 的原则/模式/调度策略是 Design Hub adapter 整理与官方公开指南/协议转述（Apple HIG、PAIR、HAX、shadcn/ui AI Elements、MCP Apps/Tasks、AG-UI、A2A 等），不是厂商认证、法律意见或合规审计；调度策略中的 designHubAccessPolicy 是建议参考，不代表当前运行时已强制配额/队列/幂等/租约；16 个原创自包含 HTML 原型仅本地交互演示（不调用真实模型、无网络请求、无真实用户数据），不替代真实用户/无障碍/安全/隐私/法务测试或生产审批实现；已拉取上游快照（OpenAI Apps SDK UI MIT、MCP Apps Apache-2.0/MIT）归原项目并按原许可使用、未修改、仅参考不参与运行时生成；HAX/PAIR/Apple/Google 文档仅转述不复制。audit 是启发式关键词/结构自检（19 条规则，不执行 HTML/JS、不是安全扫描/无障碍认证/合规审计）；不通过时 error 必须修复、warning 逐项处理或记录例外；verify 组合运行启发式 audit 与确定性 design_validate（16 个内建模板均 100 分），但仍不执行真实浏览器交互/无真实模型/未做人评审；save-prototype 写入项目 .design-hub 原型修订库并返回自动审计摘要，不替代 design_validate/design_gate/真实用户与安全评审。',
  '用户反馈模块边界：design_user_feedback 只吸收用户 RFID / activity-schedule 反馈项目的契约与不变量（四态+类型文案、幂等/三层去重/指纹隔离、统一错误码、权限、通知/清理不变量、指标口径）；不复制其 Vue/React 源码、组件、DDL、品牌素材或备份数据；模板为 Design Hub 独立原创。P0 7 + P1 4 + P2 1 共 12 个模板 × desktop/mobile = 24 个本地合成演示原型（无网络/真实后端/真实模型/真实个人信息）；P1 已交付 AI 草稿与语音反馈采集入口、结果评价、洞察自动监察、修复回访；P2 已交付公共反馈板/路线图/更新日志（原创，不复制 Fider AGPL 代码）；通用语音交互设计后续独立立项。audit 为 30 条反馈专项启发式自检（不执行 HTML/JS、不是安全/无障碍/隐私合规认证）；verify 与通用 design_validate 组合校验（内建 24 原型均 100 分）；save-prototype 写项目原型修订库。',
  '资产登记标准边界：标准动作 asset.register = design_asset({ action:"register", projectPath?, registration })，契约 design-hub.asset-registration/v1（schemaVersion 1.0）；统一 MCP 服务 design-hub-mcp、CLI design-hub register-asset、skill design-asset-registration 与 integration/asset-registration/ 契约/示例；一次完成校验+sha256 指纹+workbench Artifact+全局内容寻址资产库+权利+项目链接+可选集合并返回标准回执；默认权利 needs-review/unknown/internal，clear 必须显式非 unknown 许可；幂等台账 .design-hub/assets/registrations.json，重复调用回放同一 asset/revision；登记不替代 design_validate/design_gate/印前/3D/视频/无障碍评审与版权/法务结论；批量迁移继续用 import/import-local（默认 dry-run）；Host-only、无网络上传、无第三方通知。',
  '生成物默认是基线：品牌色、字体、圆角等应替换或由项目品牌覆盖；保护 Apple/Google/华为等专有字体、图标、截图与 UI Kit，不复制进仓库。',
]

const COMMANDS = [
  'design-hub entry            # 输出本 AI 入口（可加目标：design-hub entry 移动端手势组件）',
  'design-hub entry --json     # 机器可读 JSON（含完整工具、模块、路由）',
  'design-hub call design_entry section=modules',
  'design-hub call design_entry goal="移动端手势组件"',
  'design-hub tools            # 仅 Host 工具名单（24 个）',
  'design-hub skill list       # 仅技能名单（14 个）',
  'design-hub mcp --print-config                 # 生成 stdio MCP 客户端配置（24 个工具）',
  'design-hub mcp --print-config --tools core    # 仅暴露 9 个高频工具的 MCP 配置',
  'design-hub dsh action=profile                  # DSH 插件设计引擎概览',
  'design-hub dsh action=tokens theme=dark        # DSH 深色主题令牌',
  'design-hub-mcp --tools core                   # 独立 MCP server 入口（stdio）',
  'design-hub mobile action=components category=gesture',
  'design-hub mobile action=kit platformId=ios',
  'design-hub mobile action=login-templates',
  'design-hub mobile action=login-scaffold templateId=auth-entry platformId=ios',
  'design-hub mobile action=auth-flow flowId=identity-chain',
  'design-hub mobile action=auth-flow flowId=wechat variantId=web-qr-login',
  'design-hub mobile action=auth-components',
  'design-hub mobile action=auth-components phase=P1',
  'design-hub mobile action=auth-component componentId=auth-result-recovery platformId=ios',
  'design-hub mobile action=auth-component componentId=account-recovery-panel platformId=ios',
  'design-hub mobile action=auth-kit platformId=ios',
  'design-hub mobile action=auth-contracts',
  'design-hub mobile action=auth-providers',
  'design-hub mobile action=auth-provider providerId=passkey variantId=platform-authenticator',
  'design-hub mobile action=auth-provider providerId=enterprise-sso variantId=saml2-websso',
  'design-hub ai-native action=list',
  'design-hub ai-native action=principles category=trust',
  'design-hub ai-native action=scheduling',
  'design-hub ai-native action=templates',
  'design-hub ai-native action=scaffold templateId=ai-agent-chat viewport=desktop',
  'design-hub ai-native action=audit templateId=ai-agent-chat viewport=desktop',
  'design-hub ai-native action=verify templateId=ai-agent-chat viewport=desktop',
  'design-hub ai-native action=verify templateId=ai-agent-chat viewport=desktop save=true',
  'design-hub ai-native action=save-prototype templateId=ai-approval-checkpoint viewport=mobile',
  'design-hub user-feedback action=list',
  'design-hub user-feedback action=principles category=trust',
  'design-hub user-feedback action=patterns phase=P0',
  'design-hub user-feedback action=specs topic=form',
  'design-hub user-feedback action=contracts topic=invariants',
  'design-hub user-feedback action=templates',
  'design-hub user-feedback action=scaffold templateId=feedback-bug-form viewport=desktop',
  'design-hub user-feedback action=verify templateId=feedback-bug-form viewport=desktop',
  'design-hub user-feedback action=verify templateId=feedback-bug-form viewport=desktop save=true',
  'design-hub user-feedback action=save-prototype templateId=feedback-admin-triage viewport=desktop',
  'design-hub user-feedback action=scaffold templateId=feedback-ai-draft viewport=desktop',
  'design-hub user-feedback action=verify templateId=feedback-outcome-rating viewport=mobile',
  'design-hub user-feedback action=scaffold templateId=feedback-ops-insights viewport=desktop',
  'design-hub user-feedback action=verify templateId=feedback-close-loop viewport=mobile',
  'design-hub user-feedback action=scaffold templateId=feedback-public-board viewport=desktop',
  'design-hub user-feedback action=verify templateId=feedback-public-board viewport=mobile',
  'design-hub register-asset --file request.json --projectPath <项目> --json',
  'design-hub register-asset projectPath=<项目> title=<标题> path=<文件> kind=image dryRun=true --json',
  'design-hub asset action=register --file request.json --json',
]

function clone(value) { return JSON.parse(JSON.stringify(value)) }

export function buildDesignEntryManifest() {
  const templates = listMobileTemplates().map((item) => ({ id: item.id, name: item.name }))
  const scaffolds = listMobileScaffolds().map((item) => ({ id: item.id, name: item.name, summary: item.summary }))
  const kitListing = listMobileKitComponents({})
  const kit = {
    id: 'component-kit',
    filenamePattern: 'component-kit-<platform>.html',
    total: kitListing.total,
    categories: kitListing.categories.map((category) => ({
      id: category.id,
      label: category.label,
      description: category.description,
      components: kitListing.components.filter((item) => item.category === category.id).map((item) => ({ id: item.id, name: item.name })),
    })),
  }
  const recipes = listRecipes().map((item) => ({ id: item.id, name: item.name }))
  const loginTemplates = listMobileLoginTemplates({}).templates.map((item) => ({ id: item.id, name: item.name, summary: item.summary, providerIds: item.providerIds.slice(), filenamePattern: item.prototype.filenamePattern }))
  const authListing = listMobileAuthFlows({})
  const authFlows = authListing.flows.map((flow) => ({ id: flow.id, kind: flow.kind, name: flow.name, shortName: flow.shortName, summary: flow.summary, aliases: flow.aliases.slice(), variantIds: flow.variantIds.slice() }))
  const authComponentListing = listMobileAuthComponents({})
  const authComponents = authComponentListing.components.map((item) => ({ id: item.id, name: item.name, phase: item.phase, category: item.category, categoryLabel: item.categoryLabel, summary: item.summary, filenamePattern: item.filenamePattern }))
  const authContracts = { version: AUTH_CONTRACTS_VERSION, errorCodes: AUTH_ERROR_TAXONOMY.length, conformanceCases: AUTH_CONFORMANCE_CASES.length, errorCategories: Object.keys(AUTH_ERROR_TAXONOMY.reduce((groups, item) => { groups[item.category] = (groups[item.category] || 0) + 1; return groups }, {})) }
  const extensionListing = listAuthExtensionProviders({})
  const aiNativeListing = listAiNative()
  const aiNative = { packVersion: aiNativeListing.packVersion, capturedAt: aiNativeListing.capturedAt, scope: aiNativeListing.profile.scope, boundary: aiNativeListing.profile.boundary, counts: aiNativeListing.profile.counts, principles: aiNativeListing.principles, patterns: aiNativeListing.patterns, scheduling: aiNativeListing.scheduling, templates: aiNativeListing.templates, upstream: aiNativeListing.upstream }
  const feedbackListing = listUserFeedback()
  const userFeedback = { packVersion: feedbackListing.version, capturedAt: feedbackListing.capturedAt, phase: feedbackListing.phase, scope: feedbackListing.scope, boundary: feedbackListing.boundary, counts: feedbackListing.counts, decisions: feedbackListing.decisions, roadmap: feedbackListing.roadmap, principles: feedbackListing.principles, patterns: feedbackListing.patterns, templates: feedbackListing.templates, planned: feedbackListing.planned }
  const authExtensionProviders = extensionListing.providers.map((item) => ({ id: item.id, name: item.name, shortName: item.shortName, category: item.category, categoryLabel: item.categoryLabel, summary: item.summary, variantIds: item.variantIds.slice(), sourceCount: item.sourceCount }))
  const modules = {
    catalog: {
      systems: SYSTEMS.map((item) => ({ id: item.id, name: item.name })),
      engines: ENGINES.map((item) => ({ id: item.id, name: item.name })),
    },
    recipes,
    aiNative,
    userFeedback,
    mobile: {
      platforms: ['ios', 'android', 'harmonyos'],
      templates,
      scaffolds,
      kit,
      loginTemplates,
      authFlows,
      authProviders: authListing.providers.slice(),
      authModel: { orchestration: 'identity-chain', securityRuleCount: authListing.securityRuleCount, stateCount: authListing.stateCount },
      authComponents,
      authComponentCategories: authComponentListing.categories.map((category) => ({ id: category.id, label: category.label, phase: category.phase, count: category.count })),
      authContracts,
      authExtensionProviders,
      authExtensionCatalog: { packVersion: extensionListing.packVersion, capturedAt: extensionListing.capturedAt, variantCount: extensionListing.variantCount, sourceCount: extensionListing.sourceCount, conformanceCases: extensionListing.conformanceCases },
    },
  }
  const counts = {
    tools: TOOL_GUIDE.length,
    skills: SKILL_GUIDE.length,
    systems: SYSTEMS.length,
    engines: ENGINES.length,
    slots: SLOTS.length,
    recipes: recipes.length,
    mobileTemplates: templates.length,
    mobileScaffolds: scaffolds.length,
    mobileKitModules: kit.total,
    mobileKitCategories: kit.categories.length,
    mobileLoginTemplates: loginTemplates.length,
    mobileAuthFlows: authFlows.length,
    mobileAuthProviders: authListing.providers.length,
    mobileAuthVariants: authFlows.reduce((sum, flow) => sum + flow.variantIds.length, 0),
    mobileAuthSecurityRules: authListing.securityRuleCount,
    mobileAuthStates: authListing.stateCount,
    mobileAuthComponents: authComponents.length,
    mobileAuthComponentCategories: authComponentListing.categories.length,
    mobileAuthP0Components: authComponents.filter((item) => item.phase === 'P0').length,
    mobileAuthP1Components: authComponents.filter((item) => item.phase === 'P1').length,
    mobileAuthErrorCodes: AUTH_ERROR_TAXONOMY.length,
    mobileAuthConformanceCases: AUTH_CONFORMANCE_CASES.length,
    mobileAuthExtensionProviders: authExtensionProviders.length,
    mobileAuthExtensionVariants: extensionListing.variantCount,
    mobileAuthExtensionSources: extensionListing.sourceCount,
    mobileAuthExtensionConformanceCases: extensionListing.conformanceCases,
    aiNativeSources: aiNativeListing.profile.counts.sources,
    aiNativePrinciples: aiNativeListing.profile.counts.principles,
    aiNativePatterns: aiNativeListing.profile.counts.patterns,
    aiNativeOriginalTemplates: aiNativeListing.profile.counts.originalTemplates,
    aiNativeUpstreamSnapshots: aiNativeListing.profile.counts.upstreamSnapshots,
    aiNativeScaffolds: aiNativeListing.profile.counts.scaffolds,
    aiNativeSchedulingPatterns: aiNativeListing.profile.counts.schedulingPatterns,
    aiNativeChecklist: aiNativeListing.profile.counts.checklist,
    aiNativeAuditRules: aiNativeListing.profile.counts.auditRules,
    userFeedbackPrinciples: feedbackListing.counts.principles,
    userFeedbackPatterns: feedbackListing.counts.patterns,
    userFeedbackAvailableTemplates: feedbackListing.counts.availableTemplates,
    userFeedbackScaffolds: feedbackListing.counts.availableScaffolds,
    userFeedbackPlannedTemplates: feedbackListing.counts.plannedTemplates,
    userFeedbackSpecs: feedbackListing.counts.specs,
    userFeedbackAuditRules: feedbackListing.counts.auditRules,
    userFeedbackChecklist: feedbackListing.counts.checklist,
  }
  const nextCalls = [
    { tool: 'design_entry', args: { section: 'modules' }, why: '查看 25 个部件/手势模块、8 个移动模板与流程样板、8 个页面配方、22 个设计系统与 23 个引擎的完整清单' },
    { tool: 'design_entry', args: { section: 'routes' }, why: '看全部场景路由与每步调用示例' },
    { tool: 'design_entry', args: { goal: '移动端手势组件' }, why: '示例：把自然语言目标压缩成一条执行路线' },
    { tool: 'design_catalog', args: { view: 'compact' }, why: '浏览 22 个设计系统 / 23 个设计引擎' },
    { tool: 'design_mobile', args: { action: 'components', category: 'gesture' }, why: '查看 5 个手势模块的交互、无障碍与独立演示' },
    { tool: 'design_mobile', args: { action: 'login-templates' }, why: '查看 7 个登录交互原型模板（授权入口/同意/扫码/回跳/绑定/身份链/冲突）' },
    { tool: 'design_mobile', args: { action: 'auth-flows' }, why: '查看统一身份链 + 企业微信/微信/抖音/支付宝 跨 App 授权登录逻辑模板' },
    { tool: 'design_mobile', args: { action: 'auth-components' }, why: '查看 16 个授权标准部件（P0 8 + P1 8，7 类）及 props/events/stateModel/错误绑定契约；可加 phase P0/P1 过滤' },
    { tool: 'design_mobile', args: { action: 'auth-contracts' }, why: '查看 AuthErrorTaxonomy（17 个错误码）与 AuthProviderAdapter 契约/能力声明/一致性场景' },
    { tool: 'design_mobile', args: { action: 'auth-providers' }, why: '查看 P2 扩展 Provider 标准件：passkey / apple / google / enterprise-sso（4 家 / 8 变体 / 22 官方来源）' },
    { tool: 'design_mobile', args: { action: 'auth-provider', providerId: 'passkey' }, why: '查看单个扩展 Provider 的官方入口、步骤、Adapter 方法映射、能力声明、信号映射与专项一致性场景' },
    { tool: 'design_ai_native', args: { action: 'list' }, why: '查看 AI-native 模块：11 原则 / 8 界面模式 / 16 原创原型 / 10 调度模式 / 上游快照' },
    { tool: 'design_ai_native', args: { action: 'principles' }, why: '查看 AI-native 设计原则、do/don\'t、自检问题与官方来源' },
    { tool: 'design_ai_native', args: { action: 'scheduling' }, why: '查看 AI 访问调度设计：4 层架构、10 个模式、请求信封、Design Hub 参考访问策略' },
    { tool: 'design_ai_native', args: { action: 'templates' }, why: '查看 8 个原创可生成交互原型模板与已拉取上游开放许可参考快照' },
    { tool: 'design_ai_native', args: { action: 'scaffold', templateId: 'ai-agent-chat', viewport: 'desktop' }, why: '生成 AI-native 自包含 HTML 交互原型（另有 mobile 视口）' },
    { tool: 'design_ai_native', args: { action: 'audit', templateId: 'ai-agent-chat', viewport: 'desktop' }, why: '启发式审计 AI-native 界面/调度规格（19 条规则：interface 9 + scheduling 10）' },
    { tool: 'design_ai_native', args: { action: 'verify', templateId: 'ai-agent-chat', viewport: 'desktop' }, why: '组合校验：AI-native audit + 通用 design_validate（对比度/字号/4px 间距/硬编码颜色/焦点/减少动效等）；内建 16 原型均 pass/100；可加 save:true 保存' },
    { tool: 'design_ai_native', args: { action: 'save-prototype', templateId: 'ai-approval-checkpoint', viewport: 'mobile' }, why: 'Host 内生成并保存原创原型到项目原型修订库，返回 id/修订/预览 URL/自动审计摘要（避免 CLI/MCP 传大 HTML 超 16KiB）' },
    { tool: 'design_user_feedback', args: { action: 'list' }, why: '查看用户反馈与闭环模块：12 原则 / 12 模式全部已交付（P0 7+P1 4+P2 1）/ 契约不变量 / 24 个原创原型 / 30 条审计 / 22 项清单' },
    { tool: 'design_user_feedback', args: { action: 'templates' }, why: '查看全部 12 个可用原创模板（24 个生成结果；P0+P1+P2 全部开放）' },
    { tool: 'design_user_feedback', args: { action: 'verify', templateId: 'feedback-ai-draft', viewport: 'desktop' }, why: '组合校验：30 条反馈启发式审计 + 通用 design_validate（内建 24 原型均 pass/100；可加 save:true 直存）' },
    { tool: 'design_entry', args: { section: 'commands' }, why: '查看 MCP 适配器与 CLI 的接入命令（design-hub mcp --print-config）' },
  ]
  return {
    entryVersion: DESIGN_ENTRY_VERSION,
    name: DESIGN_ENTRY_NAME,
    englishName: 'Design Hub',
    // Read on every call: after a version bump the long-lived Host may keep
    // this module cached while index.js has already been reloaded.
    version: currentPackageVersion(),
    tagline: TAGLINE,
    counts,
    tools: clone(TOOL_GUIDE),
    skills: clone(SKILL_GUIDE),
    modules: clone(modules),
    routes: clone(ROUTES),
    workflows: clone(WORKFLOWS),
    guardrails: GUARDRAILS.slice(),
    commands: COMMANDS.slice(),
    nextCalls: clone(nextCalls),
  }
}

function matchGoal(manifest, goal) {
  const text = String(goal || '').toLowerCase()
  const scored = manifest.routes.map((route, index) => {
    const matchedKeywords = route.keywords.filter((keyword) => text.includes(String(keyword).toLowerCase()))
    return { route, index, score: matchedKeywords.length, matchedKeywords }
  }).filter((entry) => entry.score > 0).sort((a, b) => b.score - a.score || a.index - b.index)
  const topScore = scored.length > 0 ? scored[0].score : 0
  const threshold = topScore >= 3 ? Math.ceil(topScore / 2) : 1
  return scored.filter((entry) => entry.score >= threshold).slice(0, 3)
    .map((entry) => ({ ...entry.route, score: entry.score, matchedKeywords: entry.matchedKeywords }))
}

export function buildDesignEntry(options = {}) {
  const input = options !== null && typeof options === 'object' ? options : {}
  const sectionInput = typeof input.section === 'string' ? input.section.trim().toLowerCase() : ''
  const goal = typeof input.goal === 'string' ? input.goal.trim() : ''
  const manifest = buildDesignEntryManifest()
  const section = DESIGN_ENTRY_SECTIONS.includes(sectionInput) ? sectionInput : 'overview'
  if (goal !== '') {
    const goalMatches = matchGoal(manifest, goal)
    return { ok: true, action: 'entry', ...manifest, mode: 'goal', section, goal, goalMatches, matched: goalMatches.length > 0 }
  }
  return { ok: true, action: 'entry', ...manifest, mode: section, section }
}

function formatCall(tool, args) {
  const parts = Object.entries(args || {}).map(([key, value]) => key + ': ' + JSON.stringify(value))
  return tool + '({ ' + parts.join(', ') + ' })'
}

function renderRouteSteps(route) {
  const lines = []
  for (const step of route.steps) lines.push('  - `' + step + '`')
  return lines
}

function renderModulesCompactLines(manifest) {
  const mobile = manifest.modules.mobile
  const lines = []
  lines.push('- 移动模板（' + mobile.templates.length + '）与流程样板（' + mobile.scaffolds.length + '）：' + mobile.templates.map((item) => item.id + ' ' + item.name).join('、') + '；每项均可 `design_mobile({ action: "scaffold", platformId, templateId })` 生成三端自包含可交互 HTML。')
  lines.push('- 部件与手势模块（' + manifest.counts.mobileKitModules + ' 个 / ' + manifest.counts.mobileKitCategories + ' 类）：' + mobile.kit.categories.map((category) => category.label + '：' + category.components.map((item) => item.id).join('/')).join('；') + '。整合页用 `design_mobile({ action: "kit", platformId })`，单模块用 `design_mobile({ action: "component", componentId, platformId })`。')
  lines.push('- 登录交互原型模板（' + mobile.loginTemplates.length + '）：' + mobile.loginTemplates.map((item) => item.id + ' ' + item.name).join('、') + '；用 `design_mobile({ action: "login-scaffold", templateId, platformId })` 生成三端自包含 HTML 原型（本地演示，不连接真实 provider）。')
  lines.push('- 跨 App 授权登录逻辑模板（' + mobile.authFlows.length + '：统一身份链 + ' + mobile.authProviders.map((id) => id).join('/') + '）：' + mobile.authFlows.map((item) => item.id + ' ' + item.name + '【' + item.variantIds.join('/') + '】').join('；') + '。用 `design_mobile({ action: "auth-flow", flowId, variantId })` 读取官方入口、身份链、状态机与安全规则。')
  lines.push('- 授权标准部件（' + mobile.authComponents.length + ' 个 / ' + mobile.authComponentCategories.length + ' 类；P0 8 + P1 8）：' + mobile.authComponents.map((item) => item.id + ' ' + item.name).join('、') + '。用 `design_mobile({ action: "auth-component", componentId, platformId })` 获取契约 + 独立三端演示，`auth-kit({ platformId })` 生成 ' + mobile.authComponents.length + ' 部件整合库；`auth-components` 可用 phase=P0|P1 过滤；`auth-contracts` 提供 ' + mobile.authContracts.errorCodes + ' 个 AUTH_* 错误码与 AuthProviderAdapter 契约。')
  lines.push('- P2 扩展 Provider 标准件（' + mobile.authExtensionProviders.length + ' 家 / ' + mobile.authExtensionCatalog.variantCount + ' 个实现变体）：' + mobile.authExtensionProviders.map((item) => item.id + ' ' + item.name + '【' + item.variantIds.join('/') + '】').join('；') + '。官方来源 ' + mobile.authExtensionCatalog.sourceCount + ' 个 / 专项一致性场景 ' + mobile.authExtensionCatalog.conformanceCases + ' 个；用 `design_mobile({ action: "auth-provider", providerId, variantId? })` 查看官方入口、Adapter 方法映射、能力声明、信号映射、来源与 unknown/to_verify；复用既有 16 个标准部件与 AuthErrorTaxonomy/AuthProviderAdapter，无需重写页面或状态机。')
  const ai = manifest.modules.aiNative
  lines.push('- AI-native 接口设计与访问调度（' + manifest.counts.aiNativePrinciples + ' 原则 / ' + manifest.counts.aiNativePatterns + ' 界面模式 / ' + manifest.counts.aiNativeOriginalTemplates + ' 原创模板（desktop/mobile 共 ' + manifest.counts.aiNativeScaffolds + ' 个生成结果）/ ' + manifest.counts.aiNativeSchedulingPatterns + ' 调度模式 / ' + manifest.counts.aiNativeAuditRules + ' 条审计规则 / ' + manifest.counts.aiNativeChecklist + ' 项检查表）：' + ai.patterns.map((item) => '`' + item.id + '` ' + item.name).join('、') + '；用 `design_ai_native({ action: "patterns" | "scheduling" | "templates" | "scaffold" | "audit" | "verify" | "save-prototype" })` 获取原则、模式、调度策略、原创 HTML 原型、启发式审计、组合校验与原型直存。上游已拉取开放许可参考快照：' + ai.upstream.map((item) => item.name).join('；') + '。')
  const uf = manifest.modules.userFeedback
  lines.push('- 用户反馈与闭环（' + manifest.counts.userFeedbackPrinciples + ' 原则 / ' + manifest.counts.userFeedbackPatterns + ' 模式：P0 7+P1 4+P2 1 全部已交付 / ' + manifest.counts.userFeedbackAvailableTemplates + ' 个原创模板 × desktop/mobile = ' + manifest.counts.userFeedbackScaffolds + ' 个生成结果 / ' + manifest.counts.userFeedbackPlannedTemplates + ' 个待开放 / ' + manifest.counts.userFeedbackAuditRules + ' 条反馈审计规则 / ' + manifest.counts.userFeedbackChecklist + ' 项检查表）：' + uf.patterns.map((item) => '`' + item.id + '`【' + item.phase + '】').join('、') + '；用 `design_user_feedback({ action: "principles" | "patterns" | "specs" | "contracts" | "templates" | "scaffold" | "audit" | "verify" | "save-prototype" })`。只吸收契约与不变量、模板独立原创；P0+P1+P2 全部已交付；通用语音交互设计另行独立立项。')
  lines.push('- 页面配方（' + manifest.counts.recipes + '）：' + manifest.modules.recipes.map((item) => item.id + ' ' + item.name).join('、') + '；用 `design_recipe({ id })` 取完整规格。')
  lines.push('- 设计系统 / 引擎（' + manifest.counts.systems + ' / ' + manifest.counts.engines + '）：' + manifest.modules.catalog.systems.map((item) => item.id).join(', ') + '；用 `design_catalog({ view: "compact" })` 浏览或 `design_plan({ brief })` 直接选型。')
  lines.push('- 技能（' + manifest.counts.skills + '）：' + manifest.skills.map((skill) => skill.id).join('、') + '；按需加载 `design-master`（主流程）或对应专项。')
  return lines
}

function renderModulesFullLines(manifest) {
  const lines = []
  const modules = manifest.modules
  lines.push('## 设计系统（' + modules.catalog.systems.length + '）', '')
  for (const item of modules.catalog.systems) lines.push('- `' + item.id + '` ' + item.name)
  lines.push('', '## 设计引擎（' + modules.catalog.engines.length + '）', '')
  for (const item of modules.catalog.engines) lines.push('- `' + item.id + '` ' + item.name)
  lines.push('', '## 页面配方（' + modules.recipes.length + '）', '')
  for (const item of modules.recipes) lines.push('- `' + item.id + '` ' + item.name)
  lines.push('', '## 移动模板（' + modules.mobile.templates.length + '）', '')
  for (const item of modules.mobile.templates) lines.push('- `' + item.id + '` ' + item.name)
  lines.push('', '## 流程样板（' + modules.mobile.scaffolds.length + '，每项三端可交互 HTML）', '')
  for (const item of modules.mobile.scaffolds) lines.push('- `' + item.id + '` ' + item.name + ' — ' + item.summary)
  lines.push('', '## 部件与手势模块（' + manifest.counts.mobileKitModules + ' 个 / ' + manifest.counts.mobileKitCategories + ' 类；整合页使用 action "kit"）', '')
  for (const category of modules.mobile.kit.categories) {
    lines.push('### ' + category.label + '（' + category.id + '，' + category.components.length + '）')
    lines.push('')
    for (const item of category.components) lines.push('- `' + item.id + '` ' + item.name)
    lines.push('')
  }
  lines.push('', '## 登录交互原型模板（' + modules.mobile.loginTemplates.length + '）', '')
  for (const item of modules.mobile.loginTemplates) lines.push('- `' + item.id + '` ' + item.name + ' — ' + item.summary + ' · 原型：`' + item.filenamePattern + '`')
  lines.push('', '## 跨 App 授权登录逻辑模板（' + modules.mobile.authFlows.length + '：统一身份链 + ' + modules.mobile.authProviders.join(' / ') + '）', '')
  for (const item of modules.mobile.authFlows) lines.push('- `' + item.id + '`（' + item.kind + '）' + item.name + ' — ' + item.summary + ' · 变体：' + item.variantIds.join(' / '))
  lines.push('', '## 授权登录与账号安全标准部件（' + modules.mobile.authComponents.length + ' 个 / ' + modules.mobile.authComponentCategories.length + ' 类；P0 8 + P1 8）', '')
  for (const category of modules.mobile.authComponentCategories) lines.push('- **' + category.label + '（' + category.id + '）**：' + modules.mobile.authComponents.filter((item) => item.category === category.id).map((item) => '`' + item.id + '` ' + item.name).join('、'))
  lines.push('', '契约：AuthErrorTaxonomy ' + modules.mobile.authContracts.errorCodes + ' 个标准错误码 / AuthProviderAdapter ' + modules.mobile.authContracts.version + ' / ' + modules.mobile.authContracts.conformanceCases + ' 个一致性场景；用 `design_mobile({ action: "auth-contracts" })` 读取。')
  lines.push('', '## P2 扩展 Provider 标准件（' + modules.mobile.authExtensionProviders.length + ' 家 / ' + modules.mobile.authExtensionCatalog.variantCount + ' 个实现变体）', '')
  for (const item of modules.mobile.authExtensionProviders) lines.push('- `' + item.id + '` ' + item.name + ' — 变体：' + item.variantIds.join(' / ') + ' · 官方来源 ' + item.sourceCount + ' 个')
  lines.push('', 'P2 契约：官方来源 ' + modules.mobile.authExtensionCatalog.sourceCount + ' 个 / 专项一致性场景 ' + modules.mobile.authExtensionCatalog.conformanceCases + ' 个（叠加核心 17 场景）；复用 AuthProviderAdapter v' + modules.mobile.authContracts.version + ' 与 AuthErrorTaxonomy；用 `design_mobile({ action: "auth-providers" })` / `auth-provider({ providerId, variantId? })` 读取。')
  lines.push('', '## AI-native 接口设计与访问调度（' + manifest.counts.aiNativePrinciples + ' 原则 / ' + manifest.counts.aiNativePatterns + ' 界面模式 / ' + manifest.counts.aiNativeOriginalTemplates + ' 原创模板 / ' + manifest.counts.aiNativeSchedulingPatterns + ' 调度模式）', '')
  for (const item of modules.aiNative.principles) lines.push('- `' + item.id + '` ' + item.name + ' — ' + item.summary)
  lines.push('', '界面模式与原创原型模板：' + modules.aiNative.patterns.map((item) => '`' + item.id + '` → `' + item.templateId + '`').join('、') + '；每个模板生成 desktop/mobile 两个自包含 HTML（合计 ' + manifest.counts.aiNativeScaffolds + ' 个）。')
  lines.push('', 'AI 访问调度：' + modules.aiNative.scheduling.title + ' — ' + modules.aiNative.scheduling.summary + '（' + modules.aiNative.scheduling.layerCount + ' 层 / ' + modules.aiNative.scheduling.patternCount + ' 模式；策略：' + modules.aiNative.scheduling.policyStatus + '）。')
  lines.push('', '上游开放许可快照：' + modules.aiNative.upstream.map((item) => item.name + '（' + item.license + '）').join('；') + '；详见 `design_ai_native({ action: "templates" })` / `template({ id })`。')
  lines.push('', '可执行审计 audit：' + manifest.counts.aiNativeAuditRules + ' 条启发式规则（interface ' + Math.round(manifest.counts.aiNativeAuditRules * 9 / 19) + ' + scheduling ' + Math.round(manifest.counts.aiNativeAuditRules * 10 / 19) + '），输入 markup/css 与/或 schedule 对象，或 templateId+viewport 审计内建原型；返回 verdict/score/findings（ruleId/severity/where/expected/actual/fix），启发式自检不是安全扫描。')
  lines.push('', '组合校验 verify：`design_ai_native({ action: "verify", templateId, viewport })`（或 markup/css/schedule）同时运行 19 条 AI-native 启发式审计与通用 `design_validate`（对比度、字号≥12px、4px 间距、硬编码颜色、alt/按钮名称/焦点/减少动效等），返回合并 verdict/score/errors/warnings 与两类 findings；16 个内建模板已验证两项均 pass / 100 分。`verify({ ..., save:true })` 还会保存内建模板原型（等价 save-prototype）。verify 不执行真实浏览器渲染/交互，不等同生产/无障碍/安全/合规认证。')
  lines.push('', '原型直存：`design_ai_native({ action: "save-prototype", templateId, viewport, projectPath?, title?, name?, note? })` 在 Host 内生成 HTML 并直接调用原型修订库保存，返回原型 id、修订、预览 URL 与自动审计摘要（无需通过 CLI/MCP 传大 HTML，规避 16KiB 请求体限制）；继续用 design_validate/design_gate 验收。')
  lines.push('', '用 `design_ai_native({ action: "principles" | "patterns" | "pattern" | "scheduling" | "templates" | "template" | "scaffold" | "audit" | "verify" | "save-prototype" | "checklist" })` 读取；`design_ai_native` 为 Design Hub 第 ' + manifest.counts.tools + ' 个工具，技能 `design-ai-native`。')
  lines.push('', '## 用户反馈与闭环（' + manifest.counts.userFeedbackPrinciples + ' 原则 / ' + manifest.counts.userFeedbackPatterns + ' 模式 / P0+P1+P2 ' + manifest.counts.userFeedbackAvailableTemplates + ' 模板 × 2 视口 = ' + manifest.counts.userFeedbackScaffolds + ' 个原创原型 / ' + manifest.counts.userFeedbackAuditRules + ' 条审计 / ' + manifest.counts.userFeedbackChecklist + ' 项检查表）', '')
  for (const item of modules.userFeedback.principles) lines.push('- `' + item.id + '` ' + item.name + ' — ' + item.summary)
  lines.push('', '模式与阶段：' + modules.userFeedback.patterns.map((item) => '`' + item.id + '`【' + item.phase + '】→ `' + item.templateId + '`').join('、') + '。P0 7 个 + P1 4 个 + P2 1 个全部已提供生成器（P1：AI 草稿与语音反馈采集入口、结果评价、洞察自动监察、修复回访；P2：公共反馈板/投票/合并/路线图/更新日志，原创不复制 Fider AGPL 代码）。')
  lines.push('', '契约参考（只吸收契约与不变量；不是生产 SDK/后端/DDL/合规认证）：`design_user_feedback({ action: "contracts", topic: "entities" | "dedupe" | "errors" | "invariants" | "isolationChecklist" | "metrics" | "apiOutline" })`；四态+bug/feature 分叉文案见 `specs({ topic: "states" })`；15 条不变量见 `contracts({ topic: "invariants" })`。')
  lines.push('', '原创模板（P0+P1+P2 可用，24 个）：' + modules.userFeedback.templates.map((item) => '`' + item.id + '` ' + item.name).join('、') + '；用 `scaffold({ templateId, viewport: "desktop"|"mobile" })` 生成自包含 HTML；`verify({ templateId, viewport })` 运行 30 条反馈启发式审计 + 通用 `design_validate`，内建 24 个原型均 pass/100；`save-prototype` 在 Host 内保存到项目原型修订库（返回预览 URL 与审计摘要）。')
  lines.push('', '审计 audit：30 条反馈专项启发式规则（入口边界/可访问名称、表单 label/错误文本/状态播报、焦点/减少动效/触控、草稿保留、隐私不读存储不发请求、上下文透明、附件隐私、AI 草稿可编辑与规则兜底、语音仅采集入口且失败改用文字、三态评价可跳过且正确率注明不是真实准确率、逐条错误标记可选增强、探针阈值/心跳/备份 fail-closed、修复验证/可选 CSAT/重开、公共板查重/投票 aria-pressed/合并透明/匿名防刷票路线图更新日志、类型状态文案、我的反馈时间线/深链、只读权限解释、原创自包含/合成演示、失败≠空）。启发式，不执行 HTML/JS，不是安全扫描或合规认证。')
  lines.push('', '用 `design_user_feedback({ action: "principles" | "patterns" | "pattern" | "specs" | "contracts" | "templates" | "template" | "scaffold" | "audit" | "verify" | "save-prototype" | "checklist" })` 读取；`design_user_feedback` 为 Design Hub 第 ' + manifest.counts.tools + ' 个工具，技能 `design-user-feedback`。')
  lines.push('', '## 技能（' + manifest.counts.skills + '）', '')
  for (const skill of manifest.skills) lines.push('- `' + skill.id + '` — ' + skill.use)
  return lines
}

function renderToolsLines(manifest, includeActions) {
  return manifest.tools.map((tool) => '- `' + tool.name + '` — ' + tool.use + (includeActions && Array.isArray(tool.actions) && tool.actions.length > 0 ? ' · actions：' + tool.actions.join(' / ') : ''))
}

function renderRouteDetail(route, index) {
  const lines = ['### ' + (index + 1) + '. ' + route.title, '', '- 工具：' + route.tools.map((tool) => '`' + tool + '`').join('、'), '- 步骤：']
  for (const step of route.steps) lines.push('  - `' + step + '`')
  return lines
}

function renderGoal(value) {
  const lines = ['# 设计中心 · 按目标出发', '', '- 目标：' + value.goal, '- 设计中心 v' + value.version + ' · ' + value.counts.tools + ' 个工具 / ' + value.counts.skills + ' 个技能 / 25 个部件与手势模块 / 7 个登录交互原型模板 / 5 个跨 App 授权登录逻辑模板 / AI-native 11 原则 / 8 界面模式 / 16 原创原型']
  const matches = Array.isArray(value.goalMatches) ? value.goalMatches : []
  if (matches.length === 0) {
    lines.push('', '没有直接命中关键词。先看入口总览，或换一种带平台/物料的说法：')
    const orientation = value.routes.find((route) => route.id === 'orientation')
    if (orientation) { lines.push('', ...renderRouteDetail(orientation, 0)) }
    lines.push('', '## 模块速览', '', ...renderModulesCompactLines(value))
    lines.push('', '## 继续下钻')
    for (const call of value.nextCalls.slice(0, 4)) lines.push('- `' + formatCall(call.tool, call.args) + '` — ' + call.why)
    return lines.join('\n')
  }
  for (const [index, match] of matches.entries()) {
    lines.push('', ...renderRouteDetail(match, index))
    lines.push('- 命中关键词：' + match.matchedKeywords.map((keyword) => '`' + keyword + '`').join('、'))
  }
  const toolSet = new Set(matches.flatMap((match) => match.tools))
  const relevantTools = value.tools.filter((tool) => toolSet.has(tool.name))
  if (relevantTools.length > 0) {
    lines.push('', '## 这条路线会用到的工具')
    for (const tool of relevantTools) lines.push('- `' + tool.name + '` — ' + tool.use)
  }
  if (toolSet.has('design_ai_native')) {
    const ai = value.modules.aiNative
    lines.push('', '## AI-native 模块', '', '- ' + value.counts.aiNativePrinciples + ' 条设计原则 · ' + value.counts.aiNativePatterns + ' 个界面模式 · ' + value.counts.aiNativeOriginalTemplates + ' 个原创模板（desktop/mobile 共 ' + value.counts.aiNativeScaffolds + ' 个生成结果）· ' + value.counts.aiNativeSchedulingPatterns + ' 个访问调度模式 · ' + value.counts.aiNativeAuditRules + ' 条可执行审计规则 · verify 组合校验（audit + 通用 design_validate，内建模板均 100 分）· ' + value.counts.aiNativeChecklist + ' 项验收检查表', '- 原则：' + ai.principles.map((item) => '`' + item.id + '`').join(' '), '- 界面模式：' + ai.patterns.map((item) => '`' + item.id + '` → `' + item.templateId + '`').join('；'), '- 上游开放许可快照：' + ai.upstream.map((item) => item.name).join('；'))
  }
  if (toolSet.has('design_user_feedback')) {
    const uf = value.modules.userFeedback
    lines.push('', '## 用户反馈与闭环模块', '', '- ' + value.counts.userFeedbackPrinciples + ' 条原则 · ' + value.counts.userFeedbackPatterns + ' 个模式（P0 7+P1 4+P2 1 全部已交付）· ' + value.counts.userFeedbackAvailableTemplates + ' 个模板 ×2 视口 = ' + value.counts.userFeedbackScaffolds + ' 个原创原型 · ' + value.counts.userFeedbackAuditRules + ' 条审计 · ' + value.counts.userFeedbackChecklist + ' 项检查表 · verify 组合校验（内建 24 原型均 100 分）· Host save-prototype', '- 原则：' + uf.principles.map((item) => '`' + item.id + '`').join(' '), '- 全部模板（P0+P1+P2）：' + uf.templates.map((item) => '`' + item.id + '`').join('；'), '- 决策：只吸收契约与不变量、模板独立原创；P0+P1+P2 全部已交付；四态+类型文案；AI 草稿与语音反馈属 P1（仅反馈采集入口），通用语音交互设计另行独立立项；P2 公共板原创不复制 AGPL 代码。')
  }
  if (toolSet.has('design_mobile')) {
    lines.push('', '## 相关模块（移动模板 / 流程样板 / 部件与手势）', '', ...renderModulesCompactLines(value))
  } else if (toolSet.has('design_plan') || toolSet.has('design_recipe')) {
    lines.push('', '## 可用页面配方', '', '- ' + value.modules.recipes.map((item) => item.id + ' ' + item.name).join('、'))
  }
  lines.push('', '## 护栏', '')
  for (const rule of value.guardrails.slice(0, 4)) lines.push('- ' + rule)
  lines.push('', '## 继续下钻')
  for (const call of value.nextCalls.slice(0, 3)) lines.push('- `' + formatCall(call.tool, call.args) + '` — ' + call.why)
  return lines.join('\n')
}

export function renderEntry(value) {
  if (value === null || value === undefined || value.ok !== true) return '设计中心入口读取失败：' + String(value?.error ?? '未知错误')
  if (value.mode === 'goal') return renderGoal(value)
  const section = value.section || 'overview'
  const lines = ['# 设计中心 · AI 入口', '', '> ' + value.tagline, '', '- 版本：' + value.version + ' · 入口版本：v' + value.entryVersion + ' · 入口名：' + value.name + ' / ' + value.englishName]
  const includeOverview = section === 'overview' || section === 'all'
  const includeTools = includeOverview || section === 'tools' || section === 'all'
  const includeModules = includeOverview || section === 'modules' || section === 'all'
  const includeRoutes = includeOverview || section === 'routes' || section === 'all'
  const includeWorkflows = includeOverview || section === 'workflows' || section === 'all'
  const includeCommands = includeOverview || section === 'commands' || section === 'all'
  const includeGuardrails = includeOverview || section === 'guardrails' || section === 'all'
  if (includeOverview) {
    const c = value.counts
    lines.push('## 30 秒知道这里有什么')
    lines.push('')
    lines.push('- ' + c.tools + ' 个工具 · ' + c.skills + ' 个技能 · ' + c.systems + ' 个设计系统 · ' + c.engines + ' 个设计引擎 · ' + c.slots + ' 语义槽 · ' + c.recipes + ' 个页面配方 · ' + c.mobileTemplates + ' 个移动模板 · ' + c.mobileScaffolds + ' 个流程样板 · ' + c.mobileKitModules + ' 个部件/手势模块（' + c.mobileKitCategories + ' 类）· ' + c.mobileLoginTemplates + ' 个登录交互原型模板 · ' + c.mobileAuthFlows + ' 个跨 App 授权登录逻辑模板（' + c.mobileAuthProviders + ' 家 Provider）· ' + c.mobileAuthComponents + ' 个授权标准部件（P0 ' + c.mobileAuthP0Components + ' + P1 ' + c.mobileAuthP1Components + '，' + c.mobileAuthComponentCategories + ' 类）· ' + c.mobileAuthExtensionProviders + ' 家 P2 扩展 Provider（' + c.mobileAuthExtensionVariants + ' 变体）· AI-native ' + c.aiNativePrinciples + ' 原则 / ' + c.aiNativePatterns + ' 界面模式 / ' + c.aiNativeScaffolds + ' 个原创原型生成结果 / ' + c.aiNativeSchedulingPatterns + ' 个访问调度模式 / ' + c.aiNativeAuditRules + ' 条审计规则')
    lines.push('- 能力覆盖：设计系统选型与计划、令牌/主题/多端导出、移动规范/样板/部件库、原型与截图证据、可执行验收与闸门、项目记忆、Artifact/Run 资产与画布、平面/印前、3D 审阅与渲染、视频/字幕交付预检、ComfyUI Run、AI-native 接口设计（原则/模式/原型模板/启发式审计/原型直存）与 AI 访问调度（预算/公平队列/长任务/幂等/租约/审计）。')
  }
  if (section === 'overview' || section === 'all') {
    lines.push('', '## 按目标直接走')
    if (section === 'overview') {
      for (const route of value.routes) lines.push('- **' + route.title + '** — `' + route.steps[0] + '` · 工具：' + route.tools.map((tool) => '`' + tool + '`').join(' / '))
    } else {
      lines.push('')
      lines.push('以下为全部场景路由的完整步骤与关键词。')
    }
  }
  if (section === 'routes' || section === 'all') {
    lines.push('', '## 按目标直接走（完整步骤）')
    for (const [index, route] of value.routes.entries()) {
      lines.push('', ...renderRouteDetail(route, index))
      lines.push('- 关键词：' + route.keywords.map((keyword) => '`' + keyword + '`').join('、'))
    }
  }
  if (includeOverview && section === 'overview') {
    lines.push('', '## 模块货架')
    for (const line of renderModulesCompactLines(value)) lines.push(line)
  } else if (section === 'modules' || section === 'all') {
    lines.push('', ...renderModulesFullLines(value))
  }
  if (includeTools) {
    lines.push('', section === 'overview' || section === 'all' ? '## 工具速查（' + value.tools.length + '）' : '## 工具速查（' + value.tools.length + '）')
    for (const line of renderToolsLines(value, section === 'tools' || section === 'all')) lines.push(line)
  }
  if (includeWorkflows) {
    lines.push('', '## 常用工作流')
    for (const workflow of value.workflows) {
      lines.push('- **' + workflow.title + '** — ' + workflow.when)
      if (section !== 'overview' || section === 'all') lines.push('  - ' + workflow.steps.map((step) => '`' + step + '`').join(' → '))
    }
  }
  if (includeCommands) {
    lines.push('', '## CLI 与下钻')
    lines.push('```text')
    for (const command of value.commands) lines.push(command)
    lines.push('```')
    for (const call of value.nextCalls) lines.push('- `' + formatCall(call.tool, call.args) + '` — ' + call.why)
  }
  if (includeGuardrails) {
    lines.push('', '## 护栏')
    for (const rule of value.guardrails) lines.push('- ' + rule)
  }
  return lines.join('\n')
}
