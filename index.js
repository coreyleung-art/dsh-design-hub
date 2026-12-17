/**
 * Design Hub — Host half.
 *
 * Responsibilities:
 *  1. Agent tools: `design_catalog`, `design_bridge` and `design_validate`,
 *     plus the global `design-master` skill (workflow + delivery gate).
 *  2. Read-only Web routes used by `client.js`:
 *       GET  /design-hub/catalog   full catalog + facets + labels
 *       POST /design-hub/bridge    one generated contract (pure computation)
 *
 * Neither route accepts credentials, writes files, or echoes request bodies;
 * the bridge route only admits a same-origin JSON request.
 */
import { createReadStream, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  CATALOG_NOTE,
  CATALOG_VERSION,
  catalogStats,
  ENGINES,
  findEngine,
  findSystem,
  FRAMEWORK_LABELS,
  FORMAT_LABELS,
  listEngines,
  listFacets,
  listSystems,
  ROLE_LABELS,
  searchCatalog,
  SLOT_GROUPS,
  SLOTS,
  SYSTEMS,
  toCatalogRecord,
} from './lib/catalog.js'
import { buildBridge, FORMATS, NAMINGS } from './lib/bridge.js'
import { buildPlan, renderPlan } from './lib/plan.js'
import { findRecipe, listRecipes } from './lib/recipes.js'
import { importTokens, renderTokens } from './lib/tokens.js'
import {
  MOBILE_ACTIONS,
  MOBILE_EXPORT_TARGETS,
  renderMobileComponent,
  renderMobileComponents,
  renderMobileCompare,
  renderMobileExport,
  renderMobileKit,
  renderMobileList,
  renderMobileProfile,
  renderMobileScaffold,
  renderMobileTemplate,
  renderMobileTokens,
  runMobile,
} from './lib/mobile.js'
import { renderMobileLoginTemplates, renderMobileLoginTemplate, renderMobileLoginPrototype, renderMobileAuthFlows, renderMobileAuthFlow } from './lib/mobile-auth.js'
import { renderMobileAuthComponents, renderMobileAuthComponent, renderMobileAuthComponentDemo, renderMobileAuthKit } from './lib/mobile-auth-components.js'
import { renderMobileAuthContracts } from './lib/mobile-auth-contracts.js'
import { renderAuthExtensionProviders, renderAuthExtensionProvider } from './lib/mobile-auth-p2.js'
import { AI_NATIVE_ACTIONS, runAiNative, renderAiNativeResult, createAiNativeScaffold, auditAiNative, verifyAiNative } from './lib/ai-native.js'
import { USER_FEEDBACK_ACTIONS, runUserFeedback, renderUserFeedbackResult, createUserFeedbackScaffold, auditUserFeedback, verifyUserFeedback } from './lib/user-feedback.js'
import { applyPrototype, getPrototype, getSelection, listPrototypes, prototypeHtml, setSelection } from './lib/prototype.js'
import { getGate, renderGate, saveBrief, saveDirections, saveQa, selectDirection } from './lib/gate.js'
import { capturePrototype, listEvidence } from './lib/evidence.js'
import { addToCollection, assetProvenance, cleanupOrphans, compareAssetProvenance, createCollection, deleteCollection, exportLibrary, gallery, getAsset, getAssetFile, getAssetThumbnail, importLocal, importManifest, libraryStats, linkAllAssets, linkAsset, listCollections, queryAssets, removeFromCollection, renderAsset, setAssetCover, setAssetFavorite, unlinkAsset, updateAssetRights, updateCollection, verifyLibrary } from './lib/asset-library.js'
import { registerAsset, renderAssetRegistration } from './lib/asset-registration.js'
import { listModels, registerModel, scanModels } from './lib/model-registry.js'
import { appendEntry, formatContext, mergePatch, readContext, resetContext, writeContext } from './lib/context.js'
import { EXPORT_TARGETS, exportTokens, renderExport } from './lib/export.js'
import { TOKEN_FORMATS } from './lib/adapters.js'
import { ensureThumbnail } from './lib/thumbs.js'
import {
  planGraphic,
  preflightGraphic,
  PRINT_FORMATS,
  renderGraphicPlan,
  renderGraphicPreflight,
} from './lib/graphic.js'
import {
  MODEL_FORMATS,
  inspectModel,
  preflightModel,
  renderModelInspect,
  renderModelPreflight,
} from './lib/model3d.js'
import { renderModelSnapshot } from './lib/model-preview.js'
import { loadModelGeometry } from './lib/model-preview.js'
import { blenderStatus, renderTurntable } from './lib/blender.js'
import {
  VIDEO_FORMATS,
  inspectVideo,
  planVideo,
  preflightVideo,
  batchPreflightVideo,
  renderVideoInspect,
  renderVideoPreflight,
} from './lib/video.js'
import { extractVideoFrames, compareVideoFrames, compareVideos, probeVideoStreams, extractSubtitles, renderFrames, renderSubtitles, renderVideoCompare } from './lib/video-frames.js'
import { qaSubtitles, renderSubtitleQa } from './lib/video-subtitles.js'
import { listVideoReportHistory, compareVideoReports, renderVideoReportHistory, renderVideoReportCompare } from './lib/video-report-lineage.js'
import { buildVideoLineageBoard, mergeVideoLineageBoards, previewVideoLineageMerge } from './lib/video-lineage-board.js'
import { listArchivedBoards, restoreArchivedBoard, purgeArchivedBoards } from './lib/canvas-archive.js'
// unity-hub（@local/unity-hub）未随本包发布：桩掉 Unity 交付适配器（修复 ../unity-hub 跨目录引用缺陷）。
const findUnityRoot = () => undefined
const inspectUnityProject = () => ({ ok: false, error: 'unity-hub 未安装' })
const preflightUnityProject = () => ({ ok: false, error: 'unity-hub 未安装' })
const generateUnityUi = () => ({ ok: false, error: 'unity-hub 未安装' })
const writeUnityUi = () => ({ ok: false, error: 'unity-hub 未安装' })
import { PLUGIN_REGISTRY, PLUGIN_LAYERS, listRegistry, getRegistry, validateRegistry, registrySummary, renderRegistry } from './lib/plugin-registry.js'
import { defaultProfilePath, syncProfileRegistry, syncPluginBoard } from './lib/plugin-sync.js'
import { createDesignHubService } from './lib/service.js'
import { buildDesignEntry, renderEntry, DESIGN_ENTRY_SECTIONS } from './lib/entry.js'
import { runDsh, renderDshList, renderDshProfile, renderDshTokens, renderDshRules, renderDshPatterns, renderDshAudit, renderDshExport, DSH_ACTIONS, DSH_EXPORT_TARGETS } from './lib/dsh-design.js'
import {
  addNodes,
  autoLayout,
  CANVAS_NODE_HEIGHT,
  CANVAS_NODE_WIDTH,
  connectNodes,
  createBoard,
  collectBranch,
  emptyBoard,
  latestBoard,
  listBoards,
  readBoard,
  removeEdge,
  removeNode,
  renderBoard,
  updateEdge,
  validateLinks,
  writeBoard,
} from './lib/canvas.js'
import {
  ARTIFACT_KINDS,
  ARTIFACT_STATUSES,
  RUN_STATUSES,
  archiveArtifact,
  attachArtifacts,
  addAnnotation,
  createArtifact,
  createRun,
  getArtifact,
  getRun,
  listArtifacts,
  listRuns,
  readWorkbench,
  removeAnnotation,
  renderArtifact,
  renderRun,
  updateArtifact,
  updateRun,
  writeWorkbench,
} from './lib/workbench.js'
import {
  cancelComfyRun,
  collectComfyOutputs,
  extensionKind,
  getComfyHistory,
  loadWorkflow,
  normalizeComfyBaseUrl,
  outputDirFor,
  submitComfyRun,
  summarizeComfyHistory,
} from './lib/engines/comfyui.js'
import { MANUAL_CHECKS, RULES, STANDARDS_VERSION } from './lib/standards.js'
import { assertRunAllowed, buildRunLock, classifyRunRisk, deleteComfyQueueItem, fetchComfyHistory, fetchComfyQueue, historyEntries, interruptComfy, preflightComfyWorkflow, queueSummary, readRunLock, readRunPolicy, setRunKillSwitch, writeRunLock } from './lib/run-ops.js'
import { createSnapshot, listSnapshots, restoreSnapshot } from './lib/project-snapshot.js'
import { getWorkflow, instantiateTemplate, listWorkflows, restoreWorkflow, saveWorkflow } from './lib/workflow-store.js'
import { validateDesign } from './lib/validate.js'
import { registerDesignPrompt, registerDesignSkills } from './lib/skill.js'

export const inject = ['tools']

const ROUTE_PREFIX = '/design-hub'
const CLI_PATH = ROUTE_PREFIX + '/cli'
const CLI_VERSION = '2.49.2'
const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)))
const CATALOG_PATH = ROUTE_PREFIX + '/catalog'
const MOBILE_PATH = ROUTE_PREFIX + '/mobile'
const BRIDGE_PATH = ROUTE_PREFIX + '/bridge'
const WORKBENCH_PATH = ROUTE_PREFIX + '/workbench'
const WORKBENCH_ARTIFACT_PATH = ROUTE_PREFIX + '/workbench/artifact'
const WORKBENCH_ANNOTATION_PATH = ROUTE_PREFIX + '/workbench/annotation'
const MODEL_GEOMETRY_PATH = ROUTE_PREFIX + '/model/geometry'
const WORKBENCH_FILE_PATH = ROUTE_PREFIX + '/workbench/file'
const WORKBENCH_THUMB_PATH = ROUTE_PREFIX + '/workbench/thumb'
const VIDEO_FRAMES_PATH = ROUTE_PREFIX + '/video/frames'
const VIDEO_FRAME_PATH = ROUTE_PREFIX + '/video/frame'
const VIDEO_SUBTITLE_QA_PATH = ROUTE_PREFIX + '/video/subtitle-qa'
const VIDEO_BATCH_PREFLIGHT_PATH = ROUTE_PREFIX + '/video/batch-preflight'
const VIDEO_REPORTS_PATH = ROUTE_PREFIX + '/video/reports'
const VIDEO_REPORTS_COMPARE_PATH = ROUTE_PREFIX + '/video/reports/compare'
const VIDEO_LINEAGE_BOARD_PATH = ROUTE_PREFIX + '/video/lineage-board'
const VIDEO_MERGE_LINEAGE_PATH = ROUTE_PREFIX + '/video/merge-lineage'
const VIDEO_MERGE_PREVIEW_PATH = ROUTE_PREFIX + '/video/merge-preview'
const CANVAS_ARCHIVES_PATH = ROUTE_PREFIX + '/canvas/archives'
const CANVAS_ARCHIVE_RESTORE_PATH = ROUTE_PREFIX + '/canvas/archive/restore'
const CANVAS_ARCHIVE_PURGE_PATH = ROUTE_PREFIX + '/canvas/archive/purge'
const UNITY_INSPECT_PATH = ROUTE_PREFIX + '/unity/inspect'
const UNITY_PREFLIGHT_PATH = ROUTE_PREFIX + '/unity/preflight'
const UNITY_GENERATE_PATH = ROUTE_PREFIX + '/unity/generate'
const REGISTRY_PENDING_PATH = ROUTE_PREFIX + '/registry/pending'
const REGISTRY_APPROVE_PATH = ROUTE_PREFIX + '/registry/approve'
const REGISTRY_REJECT_PATH = ROUTE_PREFIX + '/registry/reject'
const REGISTRY_EDIT_PATH = ROUTE_PREFIX + '/registry/edit'
const CANVAS_PATH = ROUTE_PREFIX + '/canvas'
const PROTOTYPE_PATH = ROUTE_PREFIX + '/prototype'
const PROTOTYPE_HTML_PATH = ROUTE_PREFIX + '/prototype/html'
const PROTOTYPE_SELECTION_PATH = ROUTE_PREFIX + '/prototype/selection'
const ASSETS_PATH = ROUTE_PREFIX + '/assets'
const ASSETS_GET_PATH = ROUTE_PREFIX + '/assets/get'
const ASSETS_FILE_PATH = ROUTE_PREFIX + '/assets/file'
const ASSETS_THUMB_PATH = ROUTE_PREFIX + '/assets/thumb'
const ASSETS_STATS_PATH = ROUTE_PREFIX + '/assets/stats'
const ASSETS_LINK_PATH = ROUTE_PREFIX + '/assets/link'
const ASSETS_LINK_ALL_PATH = ROUTE_PREFIX + '/assets/link-all'
const ASSETS_COLLECTIONS_PATH = ROUTE_PREFIX + '/assets/collections'
const ASSETS_RIGHTS_PATH = ROUTE_PREFIX + '/assets/rights'
const ASSETS_CANVAS_PATH = ROUTE_PREFIX + '/assets/canvas'
const ASSETS_CLEANUP_PATH = ROUTE_PREFIX + '/assets/cleanup'
const ASSETS_GALLERY_PATH = ROUTE_PREFIX + '/assets/gallery'
const ASSETS_FAVORITE_PATH = ROUTE_PREFIX + '/assets/favorite'
const ASSETS_COVER_PATH = ROUTE_PREFIX + '/assets/cover'
const MAX_BODY_BYTES = 16 * 1024

const OUTPUT = {
  schema: { type: 'object', additionalProperties: true },
  render(_args, value) {
    return [{ type: 'text', text: renderJson(value) }]
  },
}

function renderJson(value) {
  if (value === undefined) return '（工具没有返回内容）'
  try {
    return JSON.stringify(value, null, 2)
  } catch (error) {
    return String(value)
  }
}

// --------------------------------------------------------------- definitions

function compactRecord(entry) {
  const base = {
    id: entry.id,
    kind: entry.kind,
    name: entry.name,
    vendor: entry.vendor,
    license: entry.license,
    licenseType: entry.licenseType,
    ...(Array.isArray(entry.frameworks) ? { frameworks: entry.frameworks } : {}),
    frontendFit: entry.frontendFit,
    tags: (entry.tags || []).slice(0, 3),
    summary: truncate(entry.summary, 90),
  }
  if (entry.kind === 'engine') {
    return { ...base, role: entry.role, inputs: entry.inputs, outputs: entry.outputs }
  }
  return {
    ...base,
    tokenFormats: entry.tokenFormats,
    tokenLayers: (entry.tokenLayers || []).length,
    mappingConfidence: entry.mappingConfidence,
  }
}

function truncate(value, length) {
  const text = String(value ?? '')
  return text.length <= length ? text : text.slice(0, Math.max(0, length - 1)) + '…'
}

function entryDefinition() {
  return {
    name: 'design_entry',
    description:
      '设计中心（Design Hub）的 AI 入口与能力地图——第一次进入、不知道用哪个 design_* 工具、或想快速知道有什么能力与模块可用时先调它。' +
      '一次调用返回：定位与能力清单、按目标路由（工具 + 调用示例）、全部 24 个工具速查、14 个技能、' +
      '当前可用的 8 个移动模板 + 8 个流程样板 + 25 个部件/手势模块（5 类）+ 8 个页面配方 + AI-native 接口设计与访问调度（11 条设计原则 / 8 个界面模式 / 16 个原创自包含 HTML 原型 / 10 个调度模式 / 上游开放许可快照）+ 22 个设计系统 / 23 个设计引擎、DSH 插件设计引擎、常用工作流、护栏与下钻调用。' +
      '传 goal（自然语言目标，如“移动端拖拽排序组件”“做一张海报”）只返回最相关的路线与相关工具/模块；传 section（overview/tools/modules/routes/workflows/commands/guardrails/all）只看某一部分。',
    parameters: {
      type: 'object',
      properties: {
        goal: { type: 'string', description: '可选：自然语言目标，例如“给移动端做一个手势组件”“做一张 A4 海报”“审阅这个 GLB 模型”。按关键词返回最相关路线（最多 3 条）与工具/模块。' },
        section: { type: 'string', enum: DESIGN_ENTRY_SECTIONS, description: '可选：overview（默认，能力地图总览）| tools（24 个工具）| modules（全部模块/配方/系统清单、AI-native 与用户反馈模块、DSH 插件设计引擎）| routes（全部场景路由）| workflows（完整工作流）| commands（CLI）| guardrails（护栏）| all（全部）' },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) { return [{ type: 'text', text: renderEntry(value) }] },
    },
    async execute(args) { return buildDesignEntry(args !== null && typeof args === 'object' ? args : {}) },
  }
}

function dshDefinition() {
  return {
    name: 'design_dsh',
    description:
      'DSH 插件设计与交互设计专用引擎（本机 DSH 0.3.0-rc.2 官方主题令牌/组件/布局规范）：为 DeepSeek Harness 插件 UI（主面板、设置页、Modal 确认、筛选 tabs、状态反馈、插件详情页等）提供设计引擎、令牌包、交互规则、模式与审计。' +
      'action：list（引擎概览与关键事实）、profile（定位/AppFrame 布局/控件几何/来源）、tokens（12 语义槽 + 116 令牌、light/dark 实际值）、rules（27 条交互与设计规则，可按 category/query 筛选）、patterns（7 个插件 UI 模式，传 patternId 看详情）、audit（对 css/markup/code 做 DSH 契约启发式审计）、export（css 命名空间契约/json/dtcg 令牌导出）。' +
      '关键事实：--dsw-alias-brand-primary 是中性墨色（浅 #0F1115 / 深 #F9FAFB），不是蓝色；交互强调/焦点蓝是 --dsw-alias-state-business-primary（#4176E6 / #7AAAFF）；done 状态是紫色。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: DSH_ACTIONS, description: '默认 list；list / profile / tokens / rules / patterns / audit / export' },
        theme: { type: 'string', enum: ['light', 'dark'], description: 'tokens 的解析主题；默认 light。system 由宿主解析为实际 colorScheme。' },
        category: { type: 'string', description: 'rules 分类过滤：theme / color / typography / layout / controls / overlay / focus / motion / localization / lifecycle / settings / accessibility' },
        query: { type: 'string', description: 'rules / patterns 关键词过滤' },
        patternId: { type: 'string', description: 'patterns 的单个模式 id：plugin-panel / settings-form / confirm-modal / status-feedback / filters-tabs / empty-loading / details-locale' },
        css: { type: 'string', description: 'audit：待检查的插件 CSS 文本' },
        markup: { type: 'string', description: 'audit：待检查的 markup/JSX 文本片段（不执行，只做启发式检查）' },
        code: { type: 'string', description: 'audit：待检查的插件 JS/TS 代码片段（用于宿主 DOM/React root/资源引用等启发式检查）' },
        format: { type: 'string', enum: DSH_EXPORT_TARGETS, description: 'export 目标：css（默认，带明暗回退的命名空间变量）/ json / dtcg' },
        prefix: { type: 'string', description: 'export 的 CSS 变量前缀，默认 dh（仅允许字母数字连字符）' },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        if (!value || value.ok !== true) return [{ type: 'text', text: 'DSH 插件设计引擎读取失败：' + String(value?.error ?? '未知错误') + (Array.isArray(value?.available) ? '；可用：' + value.available.join('、') : '') }]
        if (value.action === 'list') return [{ type: 'text', text: renderDshList(value) }]
        if (value.action === 'profile') return [{ type: 'text', text: renderDshProfile(value) }]
        if (value.action === 'tokens') return [{ type: 'text', text: renderDshTokens(value) }]
        if (value.action === 'rules') return [{ type: 'text', text: renderDshRules(value) }]
        if (value.action === 'patterns') return [{ type: 'text', text: renderDshPatterns(value) }]
        if (value.action === 'audit') return [{ type: 'text', text: renderDshAudit(value) }]
        if (value.action === 'export') return [{ type: 'text', text: renderDshExport(value) }]
        return [{ type: 'text', text: '未知结果：' + String(value.action) }]
      },
    },
    async execute(args) { return runDsh(args !== null && typeof args === 'object' ? args : {}) },
  }
}

function catalogDefinition() {
  return {
    name: 'design_catalog',
    description:
      '检索设计中心的设计系统与设计引擎目录。默认返回紧凑记录（id/名称/许可/框架/契合度/令牌格式/角色），' +
      '适合先选型；传 id 或 view:"detail" 获取完整记录（令牌模型、层级、组件规模、映射置信度、仓库等）。' +
      '这是 design-master 工作流的第 2 步：先用它选出系统，再交给 design_bridge。',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'string', description: '精确查询一个系统/引擎 id，例如 antd / element-plus / figma；返回完整记录' },
        query: { type: 'string', description: '搜索名称、厂商、标签、简介（大小写不敏感）' },
        kind: { type: 'string', enum: ['system', 'engine'], description: '只看设计系统或只看设计引擎' },
        framework: { type: 'string', description: '按框架过滤，例如 react / vue / web-components / flutter' },
        role: { type: 'string', description: '按设计引擎角色过滤：design-tool / token-pipeline / codegen / docs / test' },
        license: { type: 'string', enum: ['open', 'commercial'], description: '按许可类型过滤' },
        view: { type: 'string', enum: ['compact', 'detail'], description: 'compact（默认，省上下文）或 detail（完整字段）' },
        facets: { type: 'boolean', description: '是否返回分面统计，默认 true' },
        limit: { type: 'integer', minimum: 1, maximum: 50, description: '每类最多返回多少条，默认 20' },
      },
      additionalProperties: false,
    },
    output: OUTPUT,
    async execute(args) {
      const options = args !== null && typeof args === 'object' ? args : {}
      try {
        if (typeof options.id === 'string' && options.id.trim() !== '') {
          const id = options.id.trim()
          const system = findSystem(id)
          const engine = system === undefined ? findEngine(id) : undefined
          const entry = system === undefined ? engine : system
          if (entry === undefined) {
            return {
              ok: false,
              error: '未知的设计系统/引擎 id：' + id,
              hint: '先用 design_catalog({view:"compact"}) 查看可用 id。',
            }
          }
          return { ok: true, version: CATALOG_VERSION, view: 'detail', record: entry }
        }
        const view = options.view === 'detail' ? 'detail' : 'compact'
        const searched = searchCatalogSafely(options)
        const map = view === 'detail' ? toCatalogRecord : compactRecord
        return {
          ok: true,
          version: CATALOG_VERSION,
          view,
          note: CATALOG_NOTE,
          counts: catalogStats(),
          ...(options.facets === false ? {} : { facets: listFacets() }),
          systems: searched.systems.map(map),
          engines: searched.engines.map(map),
          hint: '需要生成令牌契约时，把某个设计系统的 id 传给 design_bridge；需要验收时用 design_validate。',
        }
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        }
      }
    },
  }
}

function searchCatalogSafely(options) {
  // Kept local so the tool never crashes on a malformed `limit`.
  const limit = Number.isInteger(options.limit) && options.limit > 0 ? Math.min(options.limit, 50) : 20
  return searchCatalog({ ...options, limit })
}

function bridgeDefinition() {
  return {
    name: 'design_bridge',
    description:
      '把某个设计系统的语义令牌桥接为前端可直接消费的契约。按 12 个语义槽位（颜色/圆角/间距/字体/字号/阴影/动效）' +
      '输出指定格式的代码文件、槽位到源令牌的映射表，以及从设计工具到前端消费的交接步骤。格式可选 ' +
      'dtcg（W3C JSON）、css（CSS 变量）、tailwind（Tailwind v4 @theme）、style-dictionary（SD 配置）与 ts（类型契约）。' +
      '生成结果是带映射注释的基线，不替代品牌实际值。先用 design_catalog 找到 systemId。',
    parameters: {
      type: 'object',
      properties: {
        systemId: { type: 'string', description: '设计系统 id，例如 antd / shadcn / element-plus / tailwind' },
        format: {
          type: 'string',
          enum: ['dtcg', 'css', 'tailwind', 'style-dictionary', 'ts'],
          description: '输出格式，默认 css',
        },
        prefix: { type: 'string', description: 'CSS 变量前缀，默认 ds（仅允许 a-z / 0-9 / -）' },
        naming: { type: 'string', enum: ['kebab', 'camel'], description: '令牌键命名，默认 kebab' },
        dark: { type: 'boolean', description: '是否同时输出暗色覆盖，默认 true' },
        includeFiles: { type: 'boolean', description: '是否返回代码文件，默认 true；只要映射时传 false' },
        includeMapping: { type: 'boolean', description: '是否返回槽位映射表，默认 true；只要文件时传 false' },
      },
      required: ['systemId'],
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        return [{ type: 'text', text: renderBridge(value) }]
      },
    },
    async execute(args) {
      const options = args !== null && typeof args === 'object' ? args : {}
      try {
        const result = buildBridge(options)
        if (result.ok !== true) return result
        return {
          ...result,
          files: options.includeFiles === false ? [] : result.files,
          slots: options.includeMapping === false ? [] : result.slots,
        }
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) }
      }
    },
  }
}

function validateDefinition() {
  return {
    name: 'design_validate',
    description:
      '按 Design Hub 可执行设计标准验收令牌/CSS/标记。检查：对比度（WCAG AA）、模板品牌色未替换、缺少语义槽位、' +
      '暗色不完整、字号过小、间距脱离 4px 网格、硬编码颜色、缺少可见焦点、缺少 reduced-motion、图片 alt、按钮可访问名称、' +
      '非交互元素点击。返回 verdict/score/findings（ruleId、severity、where、expected、actual、fix）与 manual 清单。' +
      'design-master 工作流的硬门槛：有 error 不得交付。',
    parameters: {
      type: 'object',
      properties: {
        tokens: { type: 'object', additionalProperties: true, description: '令牌对象：DTCG 或扁平键值；可含 dark / darkTokens 或 $extensions.design-hub.dark' },
        css: { type: 'string', description: '要检查的 CSS（可含设计令牌与组件样式）' },
        markup: { type: 'string', description: '要检查的 HTML/JSX 片段' },
        listRules: { type: 'boolean', description: '只列出当前标准规则与 manual 清单，不执行检查' },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        return [{ type: 'text', text: renderValidation(value) }]
      },
    },
    async execute(args) {
      const options = args !== null && typeof args === 'object' ? args : {}
      try {
        if (options.listRules === true) {
          return {
            ok: true,
            standardsVersion: STANDARDS_VERSION,
            rules: RULES,
            manual: MANUAL_CHECKS,
          }
        }
        return validateDesign(options)
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) }
      }
    },
  }
}

function renderValidation(value) {
  if (value === null || value === undefined || value.ok !== true) {
    return '验收失败：' + String(value?.error ?? '未知错误')
  }
  if (Array.isArray(value.rules) === true) {
    const lines = ['# Design standards · v' + value.standardsVersion, '']
    for (const rule of value.rules) {
      lines.push('- `' + rule.id + '` [' + rule.severity + '] ' + rule.title + ' — ' + rule.description)
    }
    lines.push('', '## Manual')
    for (const check of value.manual) lines.push('- [ ] `' + check.id + '` ' + check.title + ' — ' + check.detail)
    return lines.join('\n')
  }
  const lines = []
  lines.push('# Design review · ' + value.verdict.toUpperCase() + ' · ' + String(value.score) + '/100')
  lines.push('')
  lines.push('- 标准版本：' + value.standardsVersion)
  lines.push('- 统计：' + String(value.summary.errors) + ' error / ' + String(value.summary.warnings) + ' warning / ' + String(value.summary.infos) + ' info')
  if (value.findings.length === 0) lines.push('- 自动化检查未发现违规。')
  const groups = [['error', 'Blockers'], ['warning', 'Warnings'], ['info', 'Info']]
  for (const [severity, title] of groups) {
    const items = value.findings.filter((finding) => finding.severity === severity)
    if (items.length === 0) continue
    lines.push('', '## ' + title)
    for (const finding of items) {
      lines.push('- **' + finding.ruleId + '** ' + finding.title)
      lines.push('  - where: ' + finding.where)
      lines.push('  - expected: ' + finding.expected + ' · actual: ' + finding.actual)
      lines.push('  - fix: ' + finding.fix)
    }
  }
  lines.push('', '## Manual checklist')
  for (const check of value.manual) lines.push('- [ ] `' + check.id + '` ' + check.title + ' — ' + check.detail)
  if (Array.isArray(value.next) && value.next.length > 0) {
    lines.push('', '## Next')
    value.next.forEach((item, index) => lines.push(String(index + 1) + '. ' + item))
  }
  return lines.join('\n')
}

function renderBridge(value) {
  if (value === null || value === undefined || value.ok !== true) {
    return '桥接失败：' + String(value?.error ?? '未知错误')
  }
  const lines = []
  lines.push('# ' + value.system.name + ' → ' + value.formatLabel)
  lines.push('')
  lines.push(
    '- 来源：' + value.system.name + '（' + value.system.vendor + '，' + value.system.license + '）',
  )
  lines.push('- 映射置信度：' + value.system.confidence + '（' + value.system.note + '）')
  lines.push('- 命名：' + value.naming + ' · 前缀：' + value.prefix + ' · 暗色：' + (value.dark ? '是' : '否'))
  if (Array.isArray(value.warnings) && value.warnings.length > 0) {
    lines.push('- 注意：' + value.warnings.join('；'))
  }
  lines.push('')
  if (Array.isArray(value.slots) && value.slots.length > 0) {
    lines.push('## 语义槽位映射')
    lines.push('')
    lines.push('| 槽位 | 语义 | 源令牌 | 目标变量 |')
    lines.push('| --- | --- | --- | --- |')
    for (const row of value.slots) {
      lines.push(
        '| `' + row.id + '` | ' + row.label + ' | ' + (row.sourceToken === '' ? '（未映射）' : '`' + row.sourceToken + '`') + ' | `' + row.cssVar + '` |',
      )
    }
    lines.push('')
  }
  if (Array.isArray(value.files)) {
    for (const file of value.files) {
      lines.push('## ' + file.name)
      lines.push('')
      lines.push('```' + file.language)
      lines.push(file.content.replace(/\n$/, ''))
      lines.push('```')
      lines.push('')
    }
  }
  if (Array.isArray(value.steps) && value.steps.length > 0) {
    lines.push('## 交接步骤')
    lines.push('')
    value.steps.forEach((step, index) => {
      lines.push(String(index + 1) + '. **' + step.title + '**：' + step.detail)
    })
  }
  return lines.join('\n')
}

function planDefinition() {
  return {
    name: 'design_plan',
    description:
      '把一句 UI 需求变成可执行设计计划：推断页面配方与平台/框架，选择设计系统并给出理由与被拒方案，' +
      '列出令牌覆盖、页面分区、组件、状态、无障碍、响应式与验收项，并给出下一步工具调用。' +
      '适用于 design-master 工作流的第 2–4 步；比直接写代码更能保证选型与结构一致。',
    parameters: {
      type: 'object',
      properties: {
        brief: { type: 'string', description: '一句需求，包含产品、用户、平台或交付形态' },
        platform: { type: 'string', enum: ['web', 'mobile'], description: '平台；不传则从 brief 推断' },
        platformId: { type: 'string', description: '移动目标平台：ios / android / harmonyos；不传则按 brief 推断（如 iOS、安卓、鸿蒙）' },
        framework: { type: 'string', description: 'react / vue / svelte / angular / web-components / flutter / swiftui / uikit / jetpack-compose / arkui / arkts / react-native' },
        systemId: { type: 'string', description: '强制使用某个设计系统；不传则按契合度评分选择' },
        recipe: { type: 'string', description: '强制页面配方，例如 dashboard / settings-form / data-table / marketing-hero / mobile-checkout / empty-state / auth / pricing' },
        brand: { type: 'string', description: '品牌色（#RRGGBB）或品牌名；色值会写入 token 覆盖' },
        constraints: { type: 'array', items: { type: 'string' }, description: '必须遵守的约束，例如“必须沿用现有 Element Plus”“无品牌资产”' },
        density: { type: 'string', enum: ['comfortable', 'compact'], description: '信息密度，默认 comfortable' },
        darkMode: { type: 'boolean', description: '是否需要暗色主题' },
        prefix: { type: 'string', description: '令牌变量前缀，默认 app' },
      },
      required: ['brief'],
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        return [{ type: 'text', text: renderPlan(value) }]
      },
    },
    async execute(args) {
      try {
        return buildPlan(args !== null && typeof args === 'object' ? args : {})
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) }
      }
    },
  }
}

function recipeDefinition() {
  return {
    name: 'design_recipe',
    description:
      '查看页面/组件配方：分区、组件、状态、令牌、无障碍、响应式与验收清单。' +
      '不传 id 时列出全部 8 个配方（dashboard / settings-form / data-table / marketing-hero / mobile-checkout / empty-state / auth / pricing）。',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'string', description: '配方 id；不传则返回清单' },
        list: { type: 'boolean', description: 'true 时只返回清单' },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        return [{ type: 'text', text: renderRecipe(value) }]
      },
    },
    async execute(args) {
      const options = args !== null && typeof args === 'object' ? args : {}
      try {
        if (typeof options.id === 'string' && options.id.trim() !== '') {
          const recipe = findRecipe(options.id.trim())
          if (recipe === undefined) {
            return { ok: false, error: '未知配方：' + options.id, available: listRecipes().map((item) => item.id) }
          }
          return { ok: true, recipe }
        }
        return { ok: true, recipes: listRecipes(), count: listRecipes().length }
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) }
      }
    },
  }
}

function tokensDefinition() {
  return {
    name: 'design_tokens',
    description:
      '导入已有令牌（DTCG / 扁平键值 / Tokens Studio / Figma Variables JSON）并与选定的设计系统对比：12 个语义槽位覆盖、暗色覆盖、' +
      '非语义令牌、目标系统的源令牌映射、以及 design_validate 的验收摘要。用于改造已有项目而不是从零新建。',
    parameters: {
      type: 'object',
      properties: {
        systemId: { type: 'string', description: '目标设计系统 id，例如 antd / element-plus / tailwind' },
        tokens: { type: 'object', additionalProperties: true, description: '令牌文档：DTCG、扁平键值、Tokens Studio 或 Figma Variables JSON' },
        format: { type: 'string', enum: TOKEN_FORMATS, description: '输入格式，默认 auto 自动识别' },
      },
      required: ['systemId', 'tokens'],
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        return [{ type: 'text', text: renderTokens(value) }]
      },
    },
    async execute(args) {
      try {
        return importTokens(args !== null && typeof args === 'object' ? args : {})
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) }
      }
    },
  }
}

function renderMobileResult(value) {
  const action = value !== null && typeof value === 'object' ? value.action : undefined
  if (action === 'profile') return renderMobileProfile(value)
  if (action === 'tokens') return renderMobileTokens(value)
  if (action === 'template' || action === 'templates') return renderMobileTemplate(value)
  if (action === 'compare') return renderMobileCompare(value)
  if (action === 'export') return renderMobileExport(value)
  if (action === 'scaffold') return renderMobileScaffold(value)
  if (action === 'components') return renderMobileComponents(value)
  if (action === 'component') return renderMobileComponent(value)
  if (action === 'kit') return renderMobileKit(value)
  if (action === 'login-templates' || action === 'login-template') return value && value.id !== undefined ? renderMobileLoginTemplate(value) : renderMobileLoginTemplates(value)
  if (action === 'login-scaffold') return renderMobileLoginPrototype(value)
  if (action === 'auth-flows' || action === 'auth-flow') return value && value.flow !== undefined ? renderMobileAuthFlow(value) : renderMobileAuthFlows(value)
  if (action === 'auth-components' || action === 'auth-component') return value && value.id !== undefined ? renderMobileAuthComponent(value) : renderMobileAuthComponents(value)
  if (action === 'auth-kit') return renderMobileAuthKit(value)
  if (action === 'auth-contracts') return renderMobileAuthContracts(value)
  if (action === 'auth-providers' || action === 'auth-provider') return action === 'auth-provider' ? renderAuthExtensionProvider(value) : renderAuthExtensionProviders(value)
  return renderMobileList(value)
}

function mobileDefinition() {
  return {
    name: 'design_mobile',
    description:
      '移动端设计规范与令牌模块：iOS（Apple HIG）、Android（Material 3 / Jetpack Compose）、HarmonyOS（ArkUI / HarmonyOS Design）的官方交互规则、' +
      '设计引擎、带来源与证据状态的分层令牌包、8 个原创移动交互模板；可生成与现有 12 语义槽互通的令牌，导出 DTCG、CSS、Swift、Android XML 与 ArkTS 文件，生成全部 8 个流程的三端可交互 HTML 样板（scaffold），并提供整合 25 个交互部件与手势模块（5 类：输入与操作 / 选择控件 / 反馈与浮层 / 结构与手势 / 手势动作）的移动部件库（components / component / kit）。' +
      ' 授权登录扩充（login-templates / login-template / login-scaffold / auth-flows / auth-flow）：7 个登录交互原型模板（登录方式矩阵、授权同意与数据范围、扫码登录状态机、App 拉起授权与返回结果、首次授权后手机号绑定与已有账号识别、账号中心身份链绑定/解绑、身份冲突/多账号合并确认），每个可生成 ios/android/harmonyos 三端自包含可交互 HTML 原型；5 个跨 App 授权登录逻辑模板：统一身份链编排 identity-chain 与企业微信 wecom、微信 wechat、抖音 douyin、支付宝 alipay 四家官方链路（11 个实现变体、19 个状态、16 条安全规则、29 个官方来源），覆盖原生 SDK、H5 网页授权、Web 扫码/登录组件、开放平台身份（openid/open_id/unionid/userid）作用域、服务端换取边界、账号绑定/冲突决策与安全合规护栏；均为设计/逻辑模板与本地演示，不是可直接上线的 SDK/后端实现。' +
      ' 标准化部件扩充（auth-components / auth-component / auth-kit / auth-contracts）：16 个授权标准部件 = 8 个 P0 授权标准部件（auth-provider-list、auth-scope-consent、auth-transaction-status、qr-login-panel、auth-result-recovery、phone-bind-form、account-conflict-resolver、linked-identity-list；4 类 entry/authorize/binding/account）+ 8 个 P1 账号安全与恢复标准部件（account-recovery-panel、reauth-dialog、risk-challenge-panel、session-device-list、account-switcher、guest-upgrade-sheet、auth-notice-preferences、third-party-sdk-notice；3 类 recovery-security/sessions/privacy），每个含 props/events/stateModel/slots/错误绑定/无障碍/安全规则契约，可生成 ios/android/harmonyos 独立演示 HTML 与整合部件库 auth-kit，支持 phase P0/P1 与 category 过滤；auth-contracts 提供 AuthErrorTaxonomy（17 个 AUTH_* 标准错误码、重试策略、恢复动作、已核实 Provider 信号映射）、AuthProviderAdapter 契约（方法/能力/不变量/17 个一致性场景）与 4 家 Provider 能力声明（未知/待核对项显式标注）。' +
      ' P2 扩展 Provider 标准件（auth-providers / auth-provider）：4 家 / 8 个实现变体——passkey（WebAuthn 平台认证器 / 跨设备 hybrid）、apple（Sign in with Apple 原生 ASAuthorizationAppleIDProvider / Web REST）、google（Web OIDC / 原生 Credential Manager/SDK）、enterprise-sso（企业 OIDC Authorization Code + PKCE / SAML 2.0 SP-initiated Web Browser SSO）；每家含官方入口与授权步骤、身份作用域、安全护栏、AuthProviderAdapter 方法映射、能力声明、22 个官方来源、21 个专项一致性场景，unknown/to_verify 显式标注；复用既有 16 个标准部件与 AuthErrorTaxonomy/AuthProviderAdapter 契约，不需要重写页面或状态机；不是 SDK/RP/SP/IdP 实现。' +
      '所有官方事实与 Design Hub 适配值分开标注，不包含专有字体、图标或截图。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: MOBILE_ACTIONS, description: '默认 list；list / profile / tokens / templates / template / compare / export / scaffold / components / component / kit / login-templates / login-template / login-scaffold / auth-flows / auth-flow / auth-components / auth-component / auth-kit / auth-contracts' },
        platformId: { type: 'string', description: '移动平台：ios / android / harmonyos（别名如 material3、hmos 也可）' },
        platformIds: { type: 'array', items: { type: 'string' }, description: 'compare 的对比平台；默认 ios,android,harmonyos' },
        templateId: { type: 'string', description: '模板 id：scaffold 支持 onboarding / sign-in / home-tabs / list-detail / settings / bottom-sheet / checkout / feedback-states；登录原型支持 auth-entry / auth-consent / qr-login / app-return-auth / phone-bind / account-link / identity-conflict' },
        componentId: { type: 'string', description: 'components / component 的部件 id（25 个通用部件，如 buttons / text-field / otp-input / alert-dialog / swipe-actions / pull-refresh / drag-sort / swipe-dismiss / long-press-menu / double-tap-zoom 等）；或 auth-component 的标准部件 id（P0：auth-provider-list / auth-scope-consent / auth-transaction-status / qr-login-panel / auth-result-recovery / phone-bind-form / account-conflict-resolver / linked-identity-list；P1：account-recovery-panel / reauth-dialog / risk-challenge-panel / session-device-list / account-switcher / guest-upgrade-sheet / auth-notice-preferences / third-party-sdk-notice）' },
        category: { type: 'string', description: 'components 分类过滤：input / selection / feedback / structure / gesture；auth-components 分类过滤：entry / authorize / binding / account（P0）+ recovery-security / sessions / privacy（P1）；auth-providers 分类过滤：passwordless / consumer-idp / enterprise-sso；每个标准部件另有单独 id，不混入 25 个通用部件计数' },
        phase: { type: 'string', enum: ['P0', 'P1'], description: 'auth-components 可选阶段过滤：P0（8 个授权基础部件）或 P1（8 个账号安全与恢复部件）；不传返回全部 16 个' },
        query: { type: 'string', description: 'components / login-templates / auth-flows / auth-components / auth-providers 关键词过滤（名称、标签、简介、交互/契约/别名）' },
        flowId: { type: 'string', description: 'auth-flow 的逻辑模板 id：identity-chain（统一身份链编排）/ wecom / wechat / douyin / alipay；可用 providerId 别名，providerId 如 weixin、企业微信、微信、抖音、支付宝也可解析。variantId 可聚焦某个实现变体' },
        providerId: { type: 'string', description: '核心 auth-flows 过滤或 auth-flow 的别名：wecom / wechat / douyin / alipay（也接受 identity-chain）；或 P2 扩展 auth-provider 的 providerId：passkey（通行密钥/webauthn）/ apple（苹果登录/siwa）/ google（谷歌登录/google-oidc）/ enterprise-sso（sso/企业单点登录/oidc/saml）' },
        variantId: { type: 'string', description: 'auth-flow / auth-provider 可选：聚焦一个实现变体 id（核心：wechat 的 native-app-sdk / web-qr-login / app-scan-qr，wecom 的 in-app-oauth / web-login 等；P2：passkey platform-authenticator / cross-device-hybrid，apple native-app-sdk / web-redirect，google web-oidc / native-app-sdk，enterprise-sso oidc-pkce / saml2-websso）' },
        prefix: { type: 'string', description: '导出变量/资源前缀，默认平台 id' },
        brand: { type: 'string', description: '可选品牌色 #RRGGBB，仅覆盖 color.brand 浅色值；暗色保留平台基线并需复核对比度' },
        dark: { type: 'boolean', description: 'tokens 是否返回暗色核心槽，默认 true；export 始终输出可用暗色值' },
        targets: {
          type: 'array',
          items: { type: 'string', enum: MOBILE_EXPORT_TARGETS.map((target) => target.id) },
          description: 'export 目标：json / css / swift / android / harmony；默认 ["json"]',
        },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        return [{ type: 'text', text: renderMobileResult(value) }]
      },
    },
    async execute(args) {
      return runMobile(args !== null && typeof args === 'object' ? args : {})
    },
  }
}

function renderRecipe(value) {
  if (value === null || value === undefined || value.ok !== true) {
    return '配方读取失败：' + String(value?.error ?? '未知错误')
  }
  if (Array.isArray(value.recipes)) {
    const lines = ['# Design recipes', '']
    for (const recipe of value.recipes) lines.push('- `' + recipe.id + '` ' + recipe.name + ' — ' + recipe.summary)
    return lines.join('\n')
  }
  const recipe = value.recipe
  const lines = ['# ' + recipe.name, '', recipe.summary, '']
  lines.push('## 分区')
  lines.push('')
  lines.push('| 区块 | 目的 | 组件 | 状态 |')
  lines.push('| --- | --- | --- | --- |')
  for (const section of recipe.sections) {
    lines.push('| ' + section.name + ' | ' + section.purpose + ' | ' + section.components.join(', ') + ' | ' + section.states.join(', ') + ' |')
  }
  lines.push('', '## 组件', '', recipe.components.join(' · '))
  lines.push('', '## 状态', '', recipe.states.join(' · '))
  lines.push('', '## 令牌', '', recipe.tokens.join(' · '))
  lines.push('', '## A11y')
  for (const item of recipe.a11y) lines.push('- ' + item)
  lines.push('', '## 响应式')
  for (const item of recipe.responsive) lines.push('- ' + item)
  lines.push('', '## 验收')
  for (const item of recipe.acceptance) lines.push('- ' + item)
  return lines.join('\n')
}

function resolveProjectDir(ctx, explicit) {
  if (typeof explicit === 'string' && explicit.trim() !== '') return explicit.trim()
  try {
    const agents = typeof ctx.get === 'function' ? ctx.get('agents') : undefined
    const agent = agents !== null && agents !== undefined && typeof agents.currentInitiator === 'function'
      ? agents.currentInitiator()
      : undefined
    const cwd = agent?.session?.header?.cwd
    if (typeof cwd === 'string' && cwd !== '') return cwd
  } catch (error) { /* fall through */ }
  try {
    const directory = typeof ctx.get === 'function' ? ctx.get('workingDirectory') : undefined
    if (directory !== null && directory !== undefined && typeof directory.defaultDirectory === 'string') {
      return directory.defaultDirectory
    }
  } catch (error) { /* fall through */ }
  return process.cwd()
}

function resolveSessionId(ctx) {
  try {
    const agents = typeof ctx.get === 'function' ? ctx.get('agents') : undefined
    const agent = agents !== null && agents !== undefined && typeof agents.currentInitiator === 'function' ? agents.currentInitiator() : undefined
    const id = agent?.session?.header?.id || agent?.session?.id || agent?.sessionId
    if (typeof id === 'string' && id !== '') return id
  } catch (error) { /* fall through */ }
  return 'default'
}

function contextDefinition(ctx) {
  return {
    name: 'design_context',
    description:
      '读写项目设计记忆（工作区 .design-hub/context.json）：已选设计系统、品牌值、令牌前缀/暗色、决策记录、' +
      '已接受的标准例外与评审结论。新会话先 get 继承，不要重新发明；交付时 append 决策与评审，让下一个智能体接得上。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['get', 'set', 'append', 'reset'], description: '默认 get' },
        projectPath: { type: 'string', description: '可选：项目根目录；默认当前会话工作目录' },
        patch: {
          type: 'object',
          additionalProperties: true,
          description: 'set 的补丁：project、systemId、brand{primary,font,logo}、tokens{source,prefix,dark}',
        },
        entry: {
          type: 'object',
          additionalProperties: true,
          description: 'append 的条目：kind=decision|exception|review，以及 title/summary/systemId、rule/reason、score/verdict',
        },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        return [{ type: 'text', text: formatContext(value) }]
      },
    },
    async execute(args) {
      const options = args !== null && typeof args === 'object' ? args : {}
      const action = typeof options.action === 'string' ? options.action : 'get'
      const projectDir = resolveProjectDir(ctx, options.projectPath)
      try {
        if (action === 'get') {
          const read = readContext(projectDir)
          const result = { ok: true, exists: read.exists, path: read.path, context: read.context }
          try {
            const hub = ctx.get('designHub')
            result.service = hub === undefined || hub === null ? { available: false } : { available: true, version: hub.version }
          } catch {
            result.service = { available: false }
          }
          if (read.error !== undefined) result.error = read.error
          return result
        }
        if (action === 'set') {
          if (options.patch === null || typeof options.patch !== 'object' || Array.isArray(options.patch)) {
            return { ok: false, error: 'set 需要 patch 对象。' }
          }
          const current = readContext(projectDir)
          const written = writeContext(projectDir, mergePatch(current.context, options.patch))
          return { ok: true, exists: true, path: written.path, context: written.context }
        }
        if (action === 'append') {
          if (options.entry === null || typeof options.entry !== 'object' || Array.isArray(options.entry)) {
            return { ok: false, error: 'append 需要 entry 对象。' }
          }
          const current = readContext(projectDir)
          const written = writeContext(projectDir, appendEntry(current.context, options.entry))
          return { ok: true, exists: true, path: written.path, context: written.context }
        }
        if (action === 'reset') {
          const reset = resetContext(projectDir)
          return reset.ok === true
            ? { ok: true, exists: false, path: reset.path, context: readContext(projectDir).context }
            : { ok: false, error: reset.error, path: reset.path }
        }
        return { ok: false, error: '未知 action：' + action }
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) }
      }
    },
  }
}

function exportDefinition() {
  return {
    name: 'design_export',
    description:
      '把已导入/生成的令牌编译成多端产物：CSS 变量、SCSS、JavaScript ESM、JSON、Swift、Android XML。' +
      '纯函数、无外部构建依赖；输入支持 DTCG、扁平、Tokens Studio 与 Figma Variables JSON。',
    parameters: {
      type: 'object',
      properties: {
        tokens: { type: 'object', additionalProperties: true, description: 'DTCG、扁平键值、Tokens Studio 或 Figma Variables JSON' },
        prefix: { type: 'string', description: '变量前缀，默认 ds' },
        format: { type: 'string', enum: TOKEN_FORMATS, description: '输入格式，默认 auto' },
        targets: {
          type: 'array',
          items: { type: 'string', enum: EXPORT_TARGETS.map((target) => target.id) },
          description: '输出目标，默认 ["css"]',
        },
      },
      required: ['tokens'],
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        return [{ type: 'text', text: renderExport(value) }]
      },
    },
    async execute(args) {
      try {
        return exportTokens(args !== null && typeof args === 'object' ? args : {})
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) }
      }
    },
  }
}

function graphicDefinition(ctx) {
  return {
    name: 'design_graphic',
    description:
      '平面/印前能力：按海报、传单、社媒、画册、包装等格式给出成品尺寸、出血、安全区、DPI、色彩与页数，' +
      '并对 print 元数据/图片有效 DPI 做确定性预检。不渲染 PDF、不做 ICC 转换；导出交给印厂或外部工具。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['formats', 'plan', 'preflight'], description: '默认 formats' },
        projectPath: { type: 'string', description: '可选：项目根目录；默认当前会话工作目录' },
        formatId: { type: 'string', description: 'a2-poster / a3-poster / a4-flyer / business-card / social-square / social-story / a4-editorial / package-custom' },
        usage: { type: 'string', enum: ['print', 'screen'] },
        widthMm: { type: 'number' },
        heightMm: { type: 'number' },
        widthPx: { type: 'number' },
        heightPx: { type: 'number' },
        dpi: { type: 'number' },
        bleedMm: { type: 'number' },
        safeMm: { type: 'number' },
        colorSpace: { type: 'string' },
        icc: { type: 'string' },
        pages: { type: 'number' },
        pdfx: { type: 'boolean' },
        fontsEmbedded: { type: 'boolean' },
        print: { type: 'object', additionalProperties: true, description: '已有 print 元数据' },
        images: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              widthPx: { type: 'number' },
              heightPx: { type: 'number' },
              placedWidthMm: { type: 'number' },
              placedHeightMm: { type: 'number' },
              targetDpi: { type: 'number' },
            },
            additionalProperties: true,
          },
        },
        artifactId: { type: 'string', description: 'preflight 时从 Artifact 读取 print 元数据' },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        if (value !== null && value !== undefined && Array.isArray(value.formats)) {
          return [{ type: 'text', text: value.formats.map((format) => '- `' + format.id + '` ' + format.label + ' · ' + String(format.widthMm || format.widthPx) + '×' + String(format.heightMm || format.heightPx) + (format.usage === 'print' ? 'mm' : 'px')).join('\n') }]
        }
        if (value !== null && value !== undefined && Array.isArray(value.findings)) return [{ type: 'text', text: renderGraphicPreflight(value) }]
        return [{ type: 'text', text: renderGraphicPlan(value) }]
      },
    },
    async execute(args) {
      const options = args !== null && typeof args === 'object' ? args : {}
      const action = typeof options.action === 'string' ? options.action : 'formats'
      try {
        if (action === 'formats') return { ok: true, formats: PRINT_FORMATS }
        if (action === 'plan') return planGraphic(options)
        if (action === 'preflight') {
          let print = options.print !== null && typeof options.print === 'object' ? options.print : {}
          if (typeof options.artifactId === 'string') {
            const projectDir = resolveProjectDir(ctx, options.projectPath)
            const artifact = readWorkbench(projectDir).manifest.artifacts.find((entry) => entry.id === options.artifactId)
            if (artifact === undefined) return { ok: false, error: '未知 artifact：' + options.artifactId }
            print = Object.assign({}, artifact.print || {}, print)
          }
          return preflightGraphic({ print, images: options.images })
        }
        return { ok: false, error: '未知 action：' + action }
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) }
      }
    },
  }
}

function model3dDefinition(ctx) {
  return {
    name: 'design_3d',
    description:
      '3D 资产审阅：解析 GLB/GLTF/OBJ/STL 的网格/三角面/材质/贴图/动画/LOD/单位元数据，做交接预检，生成四角度几何转台，' +
      '并可用 Blender PBR 渲染多角度 PNG（自动登记 Run/Artifact）。不做 3D 建模；复杂场景交给 Blender 或专用工具。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['formats', 'inspect', 'preflight', 'snapshot', 'blender', 'render'], description: '默认 formats' },
        projectPath: { type: 'string', description: '可选：项目根目录；默认当前会话工作目录' },
        path: { type: 'string', description: 'inspect/snapshot 的模型文件路径（相对 projectPath 或绝对）' },
        filePath: { type: 'string', description: 'path 的别名' },
        artifactId: { type: 'string', description: '从 Artifact 读取模型文件或 model3d 元数据' },
        model: { type: 'object', additionalProperties: true, description: 'preflight 的 model3d 元数据' },
        out: { type: 'string', description: 'snapshot 输出路径（默认 .design-hub/workbench/previews/<name>-turntable.svg）' },
        angles: { type: 'array', items: { type: 'number' }, description: 'snapshot 角度，默认 [0,90,180,270]' },
        width: { type: 'number', description: 'snapshot 宽度，默认 960' },
        height: { type: 'number', description: 'snapshot 高度，默认 300' },
        outDir: { type: 'string', description: 'render 输出目录（默认 .design-hub/workbench/renders/<name>-pbr）' },
        samples: { type: 'number', description: 'render 采样数，默认 48' },
        engine: { type: 'string', enum: ['eevee', 'cycles'], description: 'render 引擎，默认 cycles' },
        blenderPath: { type: 'string', description: 'Blender 可执行文件路径；默认自动探测' },
        timeoutMs: { type: 'number', description: 'render 超时，默认 10 分钟' },
        register: { type: 'boolean', description: 'render 成功后是否把 PNG 登记为 Artifact/Run，默认 true' },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        if (value !== null && value !== undefined && Array.isArray(value.formats)) {
          return [{ type: 'text', text: value.formats.map((format) => '- ' + format).join('\n') }]
        }
        if (value !== null && value !== undefined && value.available !== undefined) {
          return [{ type: 'text', text: value.available === true ? '# Blender\n\n- available: ' + String(value.version || 'unknown') + '\n- path: `' + String(value.path) + '`' : '# Blender\n\n- available: false\n- ' + String(value.hint || 'not found') }]
        }
        if (value !== null && value !== undefined && Array.isArray(value.files)) {
          if (value.ok !== true) return [{ type: 'text', text: '# Blender render failed\n\n' + String(value.error || '') + '\n\n```\n' + String(value.log || '').slice(-4000) + '\n```' }]
          return [{ type: 'text', text: '# Blender render\n\n' + value.files.map((file) => '- `' + file.path + '` · ' + String(file.bytes) + ' bytes').join('\n') + '\n\n- engine: ' + String(value.engine) + ' · samples: ' + String(value.samples) + ' · ' + String(value.width) + '×' + String(value.height) + (value.runId ? '\n- run: `' + String(value.runId) + '` · artifacts: ' + String((value.artifacts || []).length) : '') }]
        }
        if (value !== null && value !== undefined && Array.isArray(value.findings)) return [{ type: 'text', text: renderModelPreflight(value) }]
        if (value !== null && value !== undefined && value.preview !== undefined) {
          const preview = value.preview
          return [{ type: 'text', text: '# 3D turntable\n\n- `' + preview.relativePath + '`\n- angles: ' + preview.angles.join(' / ') + '°\n- vertices: ' + String(preview.vertices) + ' · triangles: ' + String(preview.triangles) + '\n- ' + String(preview.width) + '×' + String(preview.height) + ' · ' + String(preview.bytes) + ' bytes' }]
        }
        return [{ type: 'text', text: renderModelInspect(value) }]
      },
    },
    async execute(args) {
      const options = args !== null && typeof args === 'object' ? args : {}
      const action = typeof options.action === 'string' ? options.action : 'formats'
      try {
        if (action === 'formats') return { ok: true, formats: MODEL_FORMATS }
        if (action === 'blender') return blenderStatus({ blenderPath: options.blenderPath })
        const projectDir = resolveProjectDir(ctx, options.projectPath)
        let artifact
        if (typeof options.artifactId === 'string') {
          artifact = readWorkbench(projectDir).manifest.artifacts.find((entry) => entry.id === options.artifactId)
          if (artifact === undefined) return { ok: false, error: '未知 artifact：' + options.artifactId }
        }
        if (action === 'inspect') {
          const path = typeof options.path === 'string' ? options.path : typeof options.filePath === 'string' ? options.filePath : artifact?.files?.[0]?.path
          if (typeof path !== 'string' || path === '') return { ok: false, error: 'inspect 需要 path/filePath 或带文件的 artifactId。' }
          const resolved = isAbsolute(path) ? path : resolve(projectDir, path)
          return inspectModel(resolved)
        }
        if (action === 'snapshot') {
          const path = typeof options.path === 'string' ? options.path : typeof options.filePath === 'string' ? options.filePath : artifact?.files?.[0]?.path
          if (typeof path !== 'string' || path === '') return { ok: false, error: 'snapshot 需要 path/filePath 或带文件的 artifactId。' }
          const resolved = isAbsolute(path) ? path : resolve(projectDir, path)
          return renderModelSnapshot(resolved, {
            projectDir,
            out: options.out,
            angles: options.angles,
            width: options.width,
            height: options.height,
          })
        }
        if (action === 'preflight') {
          const model = options.model !== null && typeof options.model === 'object' ? options.model : artifact?.model3d
          if (model === null || model === undefined || typeof model !== 'object') return { ok: false, error: 'preflight 需要 model 或带 model3d 的 artifactId。' }
          return preflightModel(model)
        }
        if (action === 'render') {
          const path = typeof options.path === 'string' ? options.path : typeof options.filePath === 'string' ? options.filePath : artifact?.files?.[0]?.path
          if (typeof path !== 'string' || path === '') return { ok: false, error: 'render 需要 path/filePath 或带文件的 artifactId。' }
          const resolved = isAbsolute(path) ? path : resolve(projectDir, path)
          const rendered = await renderTurntable({
            modelPath: resolved,
            projectDir,
            outDir: options.outDir,
            angles: options.angles,
            width: options.width,
            height: options.height,
            samples: options.samples,
            engine: options.engine,
            blenderPath: options.blenderPath,
            timeoutMs: options.timeoutMs,
          })
          if (rendered.ok !== true || options.register === false) return rendered
          try {
            const read = readWorkbench(projectDir)
            const run = createRun(read.manifest, {
              engine: 'blender',
              label: 'Blender turntable · ' + basename(resolved),
              status: 'succeeded',
              input: {
                modelPath: resolved,
                angles: rendered.angles,
                engine: rendered.engine,
                samples: rendered.samples,
                width: rendered.width,
                height: rendered.height,
              },
              logs: rendered.log,
            })
            const artifacts = []
            for (const file of rendered.files) {
              const created = createArtifact(read.manifest, {
                title: basename(file.path),
                paths: [file.path],
                kind: 'image',
                source: 'run',
                runId: run.run.id,
                lineage: { engine: 'blender', model: rendered.blender, workflow: 'turntable', params: { angle: file.angle } },
                tags: ['3d', 'render'],
              }, projectDir)
              if (created.ok === true) artifacts.push(publicArtifact(created.artifact))
            }
            const written = writeWorkbench(projectDir, read.manifest)
            return { ...rendered, runId: run.run.id, artifacts, updatedAt: written.manifest.updatedAt }
          } catch (error) {
            return { ...rendered, warnings: ['渲染成功，但登记 Artifact/Run 失败：' + String(error && error.message ? error.message : error)] }
          }
        }
        return { ok: false, error: '未知 action：' + action }
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) }
      }
    },
  }
}

function videoDefinition(ctx) {
  return {
    name: 'design_video',
    description:
      '视频/动效审阅：读取 MP4/MOV 分辨率、帧率、时长、编码、音轨、字幕轨与码率，按横版/竖版/方图/4:5 交付预设做预检；' +
      '可用 ffmpeg 抽取等距关键帧/首尾帧、检测黑帧，并按同一时间点做并排帧/SSIM 版本对比并登记报告；' +
      'QA/批量预检/分支报告会自动增量刷新谱系画布；不转码、不剪辑、不烧字幕。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['formats', 'plan', 'inspect', 'preflight', 'frames', 'compare', 'compare-frames', 'subtitles', 'subtitle-qa', 'batch-preflight', 'report-history', 'report-compare', 'lineage-board', 'merge-lineage', 'merge-preview'], description: '默认 formats' },
        projectPath: { type: 'string', description: '可选：项目根目录；默认当前会话工作目录' },
        path: { type: 'string', description: 'inspect/frames 的视频路径（相对 projectPath 或绝对）' },
        filePath: { type: 'string', description: 'path 的别名' },
        comparePath: { type: 'string', description: 'compare / compare-frames 的第二版视频路径' },
        count: { type: 'number', description: 'frames/compare-frames 抽取帧数，默认 5，范围 2–12' },
        trackIndex: { type: 'number', description: 'subtitles 导出第几条字幕轨，从 0 开始' },
        formatIds: { type: 'array', items: { type: 'string' }, description: 'batch-preflight 的目标格式，默认 16:9 / 9:16 / 1:1' },
        before: { type: 'string', description: 'report-compare 的基准报告 Artifact id' },
        after: { type: 'string', description: 'report-compare 的对比报告 Artifact id' },
        parentId: { type: 'string', description: 'subtitle-qa/batch-preflight 的分支基点报告 Artifact id；省略则接同链路最新报告' },
        register: { type: 'boolean', description: 'compare-frames/subtitle-qa/batch-preflight 是否登记报告 Artifact，默认 true' },
        artifactId: { type: 'string', description: '从 Artifact 读取视频文件或 video 元数据' },
        video: { type: 'object', additionalProperties: true, description: 'preflight 的视频元数据' },
        formatId: { type: 'string', description: 'landscape-1080p / landscape-4k / vertical-1080x1920 / square-1080 / portrait-1080x1350 / cinema-4k' },
        width: { type: 'number' },
        height: { type: 'number' },
        fps: { type: 'number' },
        maxDuration: { type: 'number' },
        captions: { type: 'boolean' },
        audio: { type: 'boolean' },
        requireAudio: { type: 'boolean' },
        requireCaptions: { type: 'boolean' },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        if (value !== null && value !== undefined && Array.isArray(value.formats)) {
          return [{ type: 'text', text: value.formats.map((format) => '- `' + format.id + '` ' + format.label + ' · ' + String(format.width) + '×' + String(format.height) + ' · ' + String(format.fps) + 'fps').join('\n') }]
        }
        if (value !== null && value !== undefined && value.summary !== undefined && Array.isArray(value.cues)) return [{ type: 'text', text: renderSubtitleQa(value) + (value.artifact ? '\n\n- artifact: `' + String(value.artifact.id) + '` ' + String(value.artifact.title) : '') + (value.autoBoard ? '\n- canvas: `' + String(value.autoBoard.id) + '` · nodes ' + String(value.autoBoard.nodes) + ' · edges ' + String(value.autoBoard.edges) : '') + (value.registrationError ? '\n- registration: ' + value.registrationError : '') }]
        if (value !== null && value !== undefined && Array.isArray(value.findings)) return [{ type: 'text', text: renderVideoPreflight(value) }]
        if (value !== null && value !== undefined && Array.isArray(value.results)) return [{ type: 'text', text: '# Video batch preflight\n\n' + value.results.map((entry) => '- ' + entry.formatId + ' · ' + String(entry.verdict).toUpperCase() + ' · ' + String(entry.score) + '/100' + (entry.findings && entry.findings.length > 0 ? ' · ' + entry.findings.slice(0, 4).map((finding) => finding.ruleId).join(', ') : '')).join('\n') + (value.artifact ? '\n\n- artifact: `' + String(value.artifact.id) + '` ' + String(value.artifact.title) : '') + (value.autoBoard ? '\n- canvas: `' + String(value.autoBoard.id) + '` · nodes ' + String(value.autoBoard.nodes) + ' · edges ' + String(value.autoBoard.edges) : '') + (value.registrationError ? '\n- registration: ' + value.registrationError : '') }]
        if (value !== null && value !== undefined && typeof value.content === 'string') return [{ type: 'text', text: renderSubtitles(value) }]
        if (value !== null && value !== undefined && value.report !== undefined) return [{ type: 'text', text: renderVideoFrameCompare(value) }]
        if (value !== null && value !== undefined && value.frames !== undefined) return [{ type: 'text', text: renderFrames(value) }]
        if (value !== null && value !== undefined && value.kind !== undefined && value.before !== undefined && value.after !== undefined && Array.isArray(value.metrics)) return [{ type: 'text', text: renderVideoReportCompare(value) }]
        if (value !== null && value !== undefined && value.metrics !== undefined) return [{ type: 'text', text: renderVideoCompare(value) }]
        if (value !== null && value !== undefined && value.preview === true && Array.isArray(value.wouldMerge)) return [{ type: 'text', text: '# Video lineage merge preview\n\n- main: `' + String(value.main === null ? '-' : value.main.id) + '`' + (value.main === null ? '' : ' ' + String(value.main.title)) + '\n- keep nodes: ' + String(value.main === null ? 0 : value.main.nodes.length) + '\n- would merge: ' + String(value.wouldMerge.length) + (value.wouldMerge.length > 0 ? ' · ' + value.wouldMerge.map((board) => board.id + ' (' + String(board.nodes) + ' nodes)').join(', ') : '') + '\n- would archive: ' + String(value.wouldArchive.length) }]
        if (value !== null && value !== undefined && value.main !== undefined && Array.isArray(value.merged)) return [{ type: 'text', text: '# Video lineage merge\n\n- main: `' + String(value.main.id) + '` ' + String(value.main.title) + '\n- kept nodes: ' + String(value.main.nodes.length) + ' · edges: ' + String(value.main.edges.length) + '\n- merged boards: ' + String(value.merged.length) + (value.merged.length > 0 ? ' · ' + value.merged.join(', ') : '') + '\n- archived: ' + String((value.archived || []).length) + ((value.archived || []).length > 0 ? ' · ' + value.archived.join(', ') : '') }]
        if (value !== null && value !== undefined && value.board !== undefined && value.root !== undefined) return [{ type: 'text', text: '# Video lineage board\n\n- board: `' + String(value.board.id) + '` ' + String(value.board.title) + '\n- mode: ' + (value.reused === true ? 'reused existing board' : 'created new board') + '\n- nodes: ' + String(value.board.nodes.length) + ' · edges: ' + String(value.board.edges.length) + '\n- reports: ' + String(value.reports.length) }]
        if (value !== null && value !== undefined && Array.isArray(value.chain)) return [{ type: 'text', text: renderVideoReportHistory(value) }]
        if (value !== null && value !== undefined && value.plan !== undefined) {
          return [{ type: 'text', text: '# Video plan · ' + value.plan.formatId + '\n\n- size: ' + String(value.plan.width) + '×' + String(value.plan.height) + '\n- fps: ' + String(value.plan.fps) + '\n- max duration: ' + String(value.plan.maxDuration) + 's\n- captions: ' + String(value.plan.captions) }]
        }
        return [{ type: 'text', text: renderVideoInspect(value) }]
      },
    },
    async execute(args) {
      const options = args !== null && typeof args === 'object' ? args : {}
      const action = typeof options.action === 'string' ? options.action : 'formats'
      try {
        if (action === 'formats') return { ok: true, formats: VIDEO_FORMATS }
        if (action === 'plan') return planVideo(options)
        const projectDir = resolveProjectDir(ctx, options.projectPath)
        let artifact
        if (typeof options.artifactId === 'string') {
          artifact = readWorkbench(projectDir).manifest.artifacts.find((entry) => entry.id === options.artifactId)
          if (artifact === undefined) return { ok: false, error: '未知 artifact：' + options.artifactId }
        }
        if (action === 'inspect') {
          const path = typeof options.path === 'string' ? options.path : typeof options.filePath === 'string' ? options.filePath : artifact?.files?.[0]?.path
          if (typeof path !== 'string' || path === '') return { ok: false, error: 'inspect 需要 path/filePath 或带文件的 artifactId。' }
          const inspected = inspectVideo(isAbsolute(path) ? path : resolve(projectDir, path))
          if (inspected.ok === true) {
            const probe = probeVideoStreams(isAbsolute(path) ? path : resolve(projectDir, path))
            if (probe.ok === true) {
              inspected.video.captions = probe.subtitles.length > 0
              inspected.video.subtitleTracks = probe.subtitles
              if (!inspected.video.audioChannels && probe.audio.length > 0) inspected.video.audioChannels = probe.audio[0].channels
              if (!inspected.video.audioSampleRate && probe.audio.length > 0) inspected.video.audioSampleRate = probe.audio[0].sampleRate
            }
          }
          return inspected
        }
        if (action === 'frames') {
          const path = typeof options.path === 'string' ? options.path : typeof options.filePath === 'string' ? options.filePath : artifact?.files?.[0]?.path
          if (typeof path !== 'string' || path === '') return { ok: false, error: 'frames 需要 path/filePath 或带文件的 artifactId。' }
          const target = isAbsolute(path) ? path : resolve(projectDir, path)
          const result = extractVideoFrames(target, resolve(projectDir, '.design-hub', 'video', 'frames'), { count: options.count })
          if (result.ok !== true) return result
          return { ok: true, duration: result.duration, frames: result.frames.map((frame) => Object.assign({}, frame, { path: resolve(projectDir, '.design-hub', 'video', 'frames', frame.relativePath) })), blackFrames: result.blackFrames }
        }
        if (action === 'compare') {
          const first = typeof options.path === 'string' ? options.path : typeof options.filePath === 'string' ? options.filePath : ''
          if (first === '' || typeof options.comparePath !== 'string' || options.comparePath === '') return { ok: false, error: 'compare 需要 path 和 comparePath。' }
          return compareVideos(isAbsolute(first) ? first : resolve(projectDir, first), isAbsolute(options.comparePath) ? options.comparePath : resolve(projectDir, options.comparePath))
        }
        if (action === 'compare-frames') {
          const first = typeof options.path === 'string' ? options.path : typeof options.filePath === 'string' ? options.filePath : ''
          if (first === '' || typeof options.comparePath !== 'string' || options.comparePath === '') return { ok: false, error: 'compare-frames 需要 path 和 comparePath。' }
          const beforeTarget = isAbsolute(first) ? first : resolve(projectDir, first)
          const afterTarget = isAbsolute(options.comparePath) ? options.comparePath : resolve(projectDir, options.comparePath)
          const outputDir = resolve(projectDir, '.design-hub', 'workbench', 'video-compares', randomUUID())
          const result = compareVideoFrames(beforeTarget, afterTarget, outputDir, { count: options.count })
          if (result.ok !== true) return result
          let artifact
          if (options.register !== false) {
            const hub = typeof ctx.get === 'function' ? ctx.get('designHub') : undefined
            if (hub !== undefined && hub !== null) {
              mkdirSync(outputDir, { recursive: true })
              const reportPath = resolve(outputDir, 'report.json')
              writeFileSync(reportPath, JSON.stringify({ before: beforeTarget, after: afterTarget, report: result, createdAt: new Date().toISOString() }, null, 2) + '\n', 'utf8')
              const added = hub.artifacts.add({
                title: 'Video frame compare · ' + basename(beforeTarget) + ' → ' + basename(afterTarget),
                paths: [reportPath],
                kind: 'doc',
                source: 'video',
                tags: ['video', 'compare', 'frames'],
                notes: 'Generated by design-hub video frame compare.',
                lineage: { workflow: 'video-frame-compare', before: beforeTarget, after: afterTarget },
              }, projectDir)
              if (added.ok === true) artifact = added.artifact
            }
          }
          return artifact === undefined ? { ok: true, report: result } : { ok: true, report: result, artifact }
        }
        if (action === 'subtitles') {
          const path = typeof options.path === 'string' ? options.path : typeof options.filePath === 'string' ? options.filePath : artifact?.files?.[0]?.path
          if (typeof path !== 'string' || path === '') return { ok: false, error: 'subtitles 需要 path/filePath 或带文件的 artifactId。' }
          return extractSubtitles(isAbsolute(path) ? path : resolve(projectDir, path), resolve(projectDir, '.design-hub', 'video', 'subtitles'), { trackIndex: options.trackIndex })
        }
        if (action === 'subtitle-qa') {
          const path = typeof options.path === 'string' ? options.path : typeof options.filePath === 'string' ? options.filePath : artifact?.files?.[0]?.path
          if (typeof path !== 'string' || path === '') return { ok: false, error: 'subtitle-qa 需要 path/filePath 或带文件的 artifactId。' }
          const targetPath = isAbsolute(path) ? path : resolve(projectDir, path)
          const extracted = extractSubtitles(targetPath, resolve(projectDir, '.design-hub', 'video', 'subtitles'), { trackIndex: options.trackIndex })
          if (extracted.ok !== true) return extracted
          const result = Object.assign({ subtitlePath: extracted.path, track: extracted.track, tracks: extracted.tracks }, qaSubtitles(extracted.content))
          if (options.register !== false) {
            const registered = registerVideoReport(ctx.get('designHub'), projectDir, 'subtitle-qa', targetPath, result, [extracted.path], { parentId: options.parentId })
            if (registered.artifact !== undefined) result.artifact = registered.artifact
            if (registered.board !== undefined) result.autoBoard = registered.board
            if (registered.error !== undefined) result.registrationError = registered.error
          }
          return result
        }
        if (action === 'batch-preflight') {
          const path = typeof options.path === 'string' ? options.path : typeof options.filePath === 'string' ? options.filePath : artifact?.files?.[0]?.path
          if (typeof path !== 'string' || path === '') return { ok: false, error: 'batch-preflight 需要 path/filePath 或带文件的 artifactId。' }
          const inspected = inspectVideo(isAbsolute(path) ? path : resolve(projectDir, path))
          if (inspected.ok !== true) return inspected
          const probe = probeVideoStreams(isAbsolute(path) ? path : resolve(projectDir, path))
          if (probe.ok === true) {
            inspected.video.captions = probe.subtitles.length > 0
            inspected.video.subtitleTracks = probe.subtitles
            if (!inspected.video.audioChannels && probe.audio.length > 0) inspected.video.audioChannels = probe.audio[0].channels
          }
          const result = batchPreflightVideo(inspected.video, options)
          if (options.register !== false) {
            const registered = registerVideoReport(ctx.get('designHub'), projectDir, 'batch-preflight', isAbsolute(path) ? path : resolve(projectDir, path), result, [], { parentId: options.parentId })
            if (registered.artifact !== undefined) result.artifact = registered.artifact
            if (registered.board !== undefined) result.autoBoard = registered.board
            if (registered.error !== undefined) result.registrationError = registered.error
          }
          return result
        }
        if (action === 'report-history') {
          const path = typeof options.path === 'string' ? options.path : typeof options.filePath === 'string' ? options.filePath : artifact?.files?.[0]?.path
          if (typeof path !== 'string' || path === '') return { ok: false, error: 'report-history 需要 path/filePath 或带文件的 artifactId。' }
          return listVideoReportHistory(ctx.get('designHub'), projectDir, isAbsolute(path) ? path : resolve(projectDir, path))
        }
        if (action === 'report-compare') {
          if (typeof options.before !== 'string' || typeof options.after !== 'string' || options.before === '' || options.after === '') return { ok: false, error: 'report-compare 需要 before/after 报告 id。' }
          return compareVideoReports(ctx.get('designHub'), projectDir, options.before, options.after)
        }
        if (action === 'lineage-board') {
          const path = typeof options.path === 'string' ? options.path : typeof options.filePath === 'string' ? options.filePath : artifact?.files?.[0]?.path
          if (typeof path !== 'string' || path === '') return { ok: false, error: 'lineage-board 需要 path/filePath 或带文件的 artifactId。' }
          return buildVideoLineageBoard(ctx.get('designHub'), projectDir, isAbsolute(path) ? path : resolve(projectDir, path), options.artifactId || '')
        }
        if (action === 'merge-lineage') {
          const path = typeof options.path === 'string' ? options.path : typeof options.filePath === 'string' ? options.filePath : artifact?.files?.[0]?.path
          if (typeof path !== 'string' || path === '') return { ok: false, error: 'merge-lineage 需要 path/filePath 或带文件的 artifactId。' }
          return mergeVideoLineageBoards(ctx.get('designHub'), projectDir, isAbsolute(path) ? path : resolve(projectDir, path))
        }
        if (action === 'merge-preview') {
          const path = typeof options.path === 'string' ? options.path : typeof options.filePath === 'string' ? options.filePath : artifact?.files?.[0]?.path
          if (typeof path !== 'string' || path === '') return { ok: false, error: 'merge-preview 需要 path/filePath 或带文件的 artifactId。' }
          return previewVideoLineageMerge(ctx.get('designHub'), projectDir, isAbsolute(path) ? path : resolve(projectDir, path))
        }
        if (action === 'preflight') {
          let video = options.video !== null && typeof options.video === 'object' ? options.video : artifact?.video
          if (video === null || video === undefined) {
            const path = typeof options.path === 'string' ? options.path : typeof options.filePath === 'string' ? options.filePath : ''
            if (path !== '') {
              const inspected = inspectVideo(isAbsolute(path) ? path : resolve(projectDir, path))
              if (inspected.ok !== true) return inspected
              const probe = probeVideoStreams(isAbsolute(path) ? path : resolve(projectDir, path))
              if (probe.ok === true) {
                inspected.video.captions = probe.subtitles.length > 0
                inspected.video.subtitleTracks = probe.subtitles
                if (!inspected.video.audioChannels && probe.audio.length > 0) inspected.video.audioChannels = probe.audio[0].channels
              }
              video = inspected.video
            }
          }
          if (video === null || video === undefined || typeof video !== 'object') return { ok: false, error: 'preflight 需要 video、path 或带 video 的 artifactId。' }
          return preflightVideo({ video }, options)
        }
        return { ok: false, error: '未知 action：' + action }
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) }
      }
    },
  }
}

function refreshVideoLineageForArtifact(hub, projectDir, artifact) {
  const meta = artifact && artifact.design && artifact.design.video
  if (meta === undefined || typeof meta.target !== 'string' || meta.target === '') return undefined
  const refreshed = buildVideoLineageBoard(hub, projectDir, meta.target, '')
  if (refreshed.ok !== true) return { error: refreshed.error || '画布刷新失败。' }
  return { id: refreshed.board.id, title: refreshed.board.title, nodes: refreshed.board.nodes.length, edges: refreshed.board.edges.length, reused: refreshed.reused }
}

function registerVideoReport(hub, projectDir, kind, target, report, extraPaths = [], options = {}) {
  if (hub === undefined || hub === null) return { error: 'designHub 服务不可用，报告未登记。' }
  try {
    const listed = hub.artifacts.list({}, projectDir)
    const artifacts = listed.ok === true ? (listed.artifacts || []) : []
    const requestedParent = typeof options.parentId === 'string' ? options.parentId : ''
    const parentArtifact = requestedParent === '' ? undefined : artifacts.find((artifact) => artifact.id === requestedParent)
    if (requestedParent !== '' && parentArtifact === undefined) return { error: '分支 parent 不存在：' + requestedParent }
    const previous = requestedParent !== ''
      ? parentArtifact
      : artifacts.filter((artifact) => {
          const meta = artifact.design && artifact.design.video
          return meta && meta.target === target && meta.reportKind === kind
        }).sort((left, right) => String(right.createdAt).localeCompare(String(left.createdAt)))[0]
    const dir = resolve(projectDir, '.design-hub', 'workbench', 'video-reports')
    mkdirSync(dir, { recursive: true })
    const reportPath = resolve(dir, kind + '-' + randomUUID().slice(0, 8) + '.json')
    writeFileSync(reportPath, JSON.stringify({ kind, target, report, parentId: previous === undefined ? '' : previous.id, createdAt: new Date().toISOString() }, null, 2) + '\n', 'utf8')
    const paths = [reportPath].concat(extraPaths.filter((entry) => typeof entry === 'string' && entry !== ''))
    const title = (kind === 'subtitle-qa' ? 'Video subtitle QA · ' : 'Video batch preflight · ') + basename(target)
    const added = hub.artifacts.add({
      title,
      paths,
      kind: 'doc',
      source: 'video',
      tags: ['video', kind],
      notes: 'Generated by design-hub ' + kind + '.',
      parentId: previous === undefined ? '' : previous.id,
      design: { video: { target, reportKind: kind, seriesId: target + '::' + kind } },
      lineage: { workflow: kind, params: { target, reportKind: kind, parentId: previous === undefined ? '' : previous.id } },
    }, projectDir)
    if (added.ok !== true) return { error: added.error || '报告登记失败。' }
    let board
    if (options.autoBoard !== false) {
      const refreshed = buildVideoLineageBoard(hub, projectDir, target, '')
      if (refreshed.ok === true) board = { id: refreshed.board.id, title: refreshed.board.title, nodes: refreshed.board.nodes.length, edges: refreshed.board.edges.length, reused: refreshed.reused }
    }
    return { artifact: added.artifact, reportPath, parentId: previous === undefined ? '' : previous.id, board }
  } catch (error) {
    return { error: '报告登记失败：' + String(error && error.message ? error.message : error) }
  }
}

function renderVideoFrameCompare(value) {  const report = value.report
  const lines = [
    '# Video frame compare',
    '',
    '- duration: ' + String(report.duration) + 's',
    '- average difference: ' + String(report.averageDifference) + '%',
    '- black ranges changed: ' + String(report.blackFrames.changed),
    '- first frame: t=' + String(report.firstFrame === null ? '-' : report.firstFrame.time) + 's',
    '- last frame: t=' + String(report.lastFrame === null ? '-' : report.lastFrame.time) + 's',
    '',
    '## Time points',
  ]
  for (const pair of report.pairs) {
    lines.push('- t=' + String(pair.time) + 's · SSIM ' + String(pair.ssim) + ' · diff ' + String(pair.differenceScore) + '%' + (pair.first ? ' · first' : '') + (pair.last ? ' · last' : ''))
  }
  if (value.artifact !== undefined) lines.push('', '- artifact: `' + String(value.artifact.id) + '` ' + String(value.artifact.title))
  return lines.join('\n')
}

function artifactDefinition(ctx) {
  return {
    name: 'design_artifact',
    description:
      '设计文稿索引（Host-only）：把图片/HTML/视频/PDF/代码/令牌登记到 .design-hub/workbench/manifest.json，' +
      '记录标题、类型、状态、标签、Run 与生成谱系（prompt/seed/model/workflow）。' +
      '不复制、不渲染文件；预览继续用官方右侧栏或 present 交付卡。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['add', 'list', 'get', 'update', 'archive', 'annotate', 'removeAnnotation'], description: '默认 add' },
        projectPath: { type: 'string', description: '可选：项目根目录；默认当前会话工作目录' },
        id: { type: 'string', description: 'get/update/archive 的 artifact id' },
        title: { type: 'string' },
        kind: { type: 'string', enum: ARTIFACT_KINDS },
        path: { type: 'string', description: '单个文件路径（相对 projectPath 或绝对）' },
        paths: { type: 'array', items: { type: 'string' }, description: '多个文件路径' },
        files: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              path: { type: 'string' },
              mime: { type: 'string' },
              width: { type: 'number' },
              height: { type: 'number' },
            },
            required: ['path'],
            additionalProperties: true,
          },
        },
        source: { type: 'string', description: 'upload / run / figma / screenshot / url / present / other' },
        runId: { type: 'string' },
        lineage: { type: 'object', additionalProperties: true, description: 'prompt、negativePrompt、seed、model、workflow、workflowHash、engine、params' },
        design: { type: 'object', additionalProperties: true, description: 'systemId、decisionId、pageSpecId、tokens' },
        print: { type: 'object', additionalProperties: true, description: '印前：formatId、widthMm、heightMm、bleedMm、safeMm、dpi、colorSpace、icc、pages、fontsEmbedded、images' },
        model3d: { type: 'object', additionalProperties: true, description: '3D：format、bytes、meshes、vertices、triangles、materials、textures、animations、lods、units、bounds' },
        video: { type: 'object', additionalProperties: true, description: '视频：format、width、height、fps、duration、codec、bitrate、audioChannels、captions' },
        status: { type: 'string', enum: ARTIFACT_STATUSES },
        tags: { type: 'array', items: { type: 'string' } },
        notes: { type: 'string' },
        parentId: { type: 'string' },
        annotation: {
          type: 'object',
          additionalProperties: true,
          description: '批注：x/y 为 0–1 归一化坐标，text 必填，可选 w/h/author',
        },
        annotationId: { type: 'string', description: 'removeAnnotation 的批注 id' },
        filter: {
          type: 'object',
          properties: {
            kind: { type: 'string' },
            status: { type: 'string' },
            runId: { type: 'string' },
            tag: { type: 'string' },
            q: { type: 'string' },
            limit: { type: 'number' },
          },
          additionalProperties: false,
        },
        patch: { type: 'object', additionalProperties: true, description: 'update 的补丁：title/kind/status/tags/notes/lineage/design/print/model3d/video/parentId' },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        const rendered = renderArtifact(value)
        return [{ type: 'text', text: rendered + (value !== null && value !== undefined && value.lineageBoard ? '\n\n- canvas: `' + String(value.lineageBoard.id) + '` · nodes ' + String(value.lineageBoard.nodes) + ' · edges ' + String(value.lineageBoard.edges) : '') }]
      },
    },
    async execute(args) {
      const options = args !== null && typeof args === 'object' ? args : {}
      const action = typeof options.action === 'string' ? options.action : 'add'
      const projectDir = resolveProjectDir(ctx, options.projectPath)
      try {
        const read = readWorkbench(projectDir)
        if (action === 'add') {
          const created = createArtifact(read.manifest, options, projectDir)
          if (created.ok !== true) return created
          const written = writeWorkbench(projectDir, read.manifest)
          const presentFiles = created.artifact.files.filter((file) => file.exists !== false).map((file) => file.path)
          const result = {
            ok: true,
            artifact: created.artifact,
            path: written.path,
            warnings: created.warnings,
          }
          if (presentFiles.length > 0) {
            result.next = {
              tool: 'present',
              args: { files: presentFiles.map((file) => ({ path: file })) },
              why: '用官方交付卡/右侧栏预览这些文稿，不要自建预览器',
            }
          }
          return result
        }
        if (action === 'list') {
          const artifacts = listArtifacts(read.manifest, options.filter)
          return { ok: true, artifacts, count: artifacts.length, path: read.path }
        }
        if (action === 'get') {
          if (typeof options.id !== 'string') return { ok: false, error: 'get 需要 id。' }
          const artifact = getArtifact(read.manifest, options.id)
          if (artifact === undefined) return { ok: false, error: '未知 artifact：' + options.id }
          const result = { ok: true, artifact, path: read.path }
          if (artifact.runId !== '') {
            const run = getRun(read.manifest, artifact.runId)
            if (run !== undefined) result.run = run
          }
          return result
        }
        if (action === 'update') {
          if (typeof options.id !== 'string') return { ok: false, error: 'update 需要 id。' }
          const updated = updateArtifact(read.manifest, options.id, options.patch)
          if (updated.ok !== true) return updated
          const written = writeWorkbench(projectDir, read.manifest)
          const lineageBoard = refreshVideoLineageForArtifact(ctx.get('designHub'), projectDir, updated.artifact)
          return lineageBoard === undefined ? { ok: true, artifact: updated.artifact, path: written.path } : { ok: true, artifact: updated.artifact, path: written.path, lineageBoard }
        }
        if (action === 'archive') {
          if (typeof options.id !== 'string') return { ok: false, error: 'archive 需要 id。' }
          const archived = archiveArtifact(read.manifest, options.id)
          if (archived.ok !== true) return archived
          const written = writeWorkbench(projectDir, read.manifest)
          const lineageBoard = refreshVideoLineageForArtifact(ctx.get('designHub'), projectDir, archived.artifact)
          return lineageBoard === undefined ? { ok: true, artifact: archived.artifact, path: written.path } : { ok: true, artifact: archived.artifact, path: written.path, lineageBoard }
        }
        if (action === 'annotate') {
          if (typeof options.id !== 'string') return { ok: false, error: 'annotate 需要 id。' }
          const annotated = addAnnotation(read.manifest, options.id, options.annotation)
          if (annotated.ok !== true) return annotated
          const written = writeWorkbench(projectDir, read.manifest)
          return { ok: true, artifact: annotated.artifact, annotation: annotated.annotation, path: written.path }
        }
        if (action === 'removeAnnotation') {
          if (typeof options.id !== 'string') return { ok: false, error: 'removeAnnotation 需要 id。' }
          if (typeof options.annotationId !== 'string') return { ok: false, error: 'removeAnnotation 需要 annotationId。' }
          const removed = removeAnnotation(read.manifest, options.id, options.annotationId)
          if (removed.ok !== true) return removed
          const written = writeWorkbench(projectDir, read.manifest)
          return { ok: true, artifact: removed.artifact, path: written.path }
        }
        return { ok: false, error: '未知 action：' + action }
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) }
      }
    },
  }
}

function addAssetsToCanvas(options = {}) {
  const projectDir = typeof options.projectPath === 'string' && options.projectPath.trim() !== '' ? options.projectPath.trim() : process.cwd()
  let board
  let boardId = typeof options.boardId === 'string' ? options.boardId : ''
  if (boardId !== '') {
    const found = readBoard(projectDir, boardId)
    board = found.board
  } else {
    const latest = latestBoard(projectDir)
    if (latest.board !== undefined) board = readBoard(projectDir, latest.board.id).board
  }
  if (board === undefined) board = emptyBoard(String(options.title || 'Asset board'))
  const existing = new Set(board.nodes.map((node) => node.artifactId))
  const ids = Array.isArray(options.assetIds) ? options.assetIds : (typeof options.id === 'string' ? [options.id] : [])
  const added = []
  let column = board.nodes.length
  for (const id of ids) {
    const found = getAsset({ id })
    if (found.ok !== true) continue
    const artifactId = 'asset:' + found.asset.id
    if (existing.has(artifactId)) continue
    existing.add(artifactId)
    board.nodes.push({
      id: 'node-' + String(Date.now()) + '-' + String(column),
      kind: 'artifact',
      artifactId,
      refId: found.asset.id,
      label: found.asset.title,
      x: (column % 4) * 290,
      y: Math.floor(column / 4) * 240,
      w: 240,
      h: 190,
    })
    added.push({ assetId: found.asset.id, nodeId: board.nodes[board.nodes.length - 1].id })
    column++
  }
  const saved = writeBoard(projectDir, board)
  return { ok: true, project: projectDir, boardId: saved.board.id, added, board: saved.board }
}

function assetDefinition(ctx) {
  return {
    name: 'design_asset',
    description:
      '全局资产库（Host-only）：内容寻址 blob + SQLite/FTS5 索引 + 项目引用。' +
      '支持 manifest / 本地 Evidence / Prototype 全量修订迁移、查询、读取、缩略图、集合、权利、项目批量链接、加入画布、完整性与导出；默认 import/import-local 是 dry-run。' +
      '标准登记用 action:"register"（契约 design-hub.asset-registration/v1，registration 对象；一次完成校验/指纹/文稿/资产库/权利/项目链接/集合，幂等回放，默认 dryRun:false，权利默认 needs-review/unknown/internal）。' +
      '资产库 UI 在 Design Hub 的资产库 Tab；也可以经本地 CLI 调用同一套工具。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['register', 'import', 'import-local', 'query', 'get', 'link', 'link-all', 'unlink', 'verify', 'export', 'stats', 'collections', 'collection-create', 'collection-update', 'collection-delete', 'collection-add', 'collection-remove', 'rights', 'canvas', 'cleanup', 'provenance', 'compare', 'favorite', 'cover', 'gallery', 'model-register', 'model-list', 'model-scan'], description: '默认 stats；标准资产登记用 register' },
        projectPath: { type: 'string', description: '项目根目录；默认当前会话工作目录' },
        from: { type: 'string', description: 'import：manifest 路径；默认 .design-hub/workbench/manifest.json' },
        dryRun: { type: 'boolean', description: 'import/import-local：默认 true；确认后再设 false' },
        id: { type: 'string', description: 'get/link/unlink/collection/rights 的 asset id' },
        revisionId: { type: 'string', description: 'link：固定修订；默认当前修订' },
        role: { type: 'string', description: 'link/link-all：项目内角色' },
        localName: { type: 'string', description: 'link：项目内显示名' },
        name: { type: 'string', description: '集合名称' },
        description: { type: 'string', description: '集合描述' },
        collection: { type: 'string', description: '集合名称或 id；用于 collection-add/remove/update/delete' },
        newName: { type: 'string', description: 'collection-update：新名称' },
        boardId: { type: 'string', description: 'canvas：目标画布 id；默认最近画布' },
        assetIds: { type: 'array', items: { type: 'string' }, description: 'canvas/collection-add：资产 id 列表' },
        rights: { type: 'object', additionalProperties: true, description: 'rights：status/license/allowedUses/attribution/expiresAt' },
        rightsStatus: { type: 'string', description: 'query：权利状态' },
        text: { type: 'string', description: 'query：全文搜索' },
        kind: { type: 'string', description: 'query：类型' },
        status: { type: 'string', description: 'query：资产状态' },
        compareId: { type: 'string', description: 'compare：第二张资产 id' },
        favorite: { type: 'boolean', description: 'favorite/query：收藏' },
        runId: { type: 'string', description: 'gallery/query：按 run 分组' },
        roots: { type: 'array', items: { type: 'string' }, description: 'model-scan：模型目录' },
        modelPath: { type: 'string', description: 'model-register：模型路径' },
        baseModel: { type: 'string', description: 'model-register：基础模型' },
        modelType: { type: 'string', description: 'model-register：checkpoint/lora/vae/...' },
        triggerWords: { type: 'array', items: { type: 'string' }, description: 'model-register：触发词' },
        preview: { type: 'string', description: 'model-register：预览图路径' },
        license: { type: 'string', description: 'license：model-register/register 的许可证（register 缺省 unknown）' },
        tag: { type: 'string', description: 'query：标签' },
        project: { type: 'string', description: 'query：限定项目路径' },
        limit: { type: 'number', description: 'query：1–100，默认 30' },
        offset: { type: 'number', description: 'query：偏移' },
        libraryRoot: { type: 'string', description: '可选：覆盖全局库目录，仅用于管理/测试' },
        registration: { type: 'object', additionalProperties: true, description: 'register：标准登记请求（asset-registration/v1）' },
        title: { type: 'string', description: 'register：标题（必填）' },
        path: { type: 'string', description: 'register：主文件路径' },
        paths: { type: 'array', items: { type: 'string' }, description: 'register：文件路径数组' },
        files: { type: 'array', items: { type: 'object', additionalProperties: true }, description: 'register：文件对象数组' },
        source: { type: 'string', description: 'register：来源（默认 register）' },
        tags: { type: 'array', items: { type: 'string' }, description: 'register：标签' },
        notes: { type: 'string', description: 'register：备注' },
        lineage: { type: 'object', additionalProperties: true, description: 'register：生成谱系' },
        design: { type: 'object', additionalProperties: true, description: 'register：设计上下文' },
        print: { type: 'object', additionalProperties: true, description: 'register：印前元数据' },
        model3d: { type: 'object', additionalProperties: true, description: 'register：3D 元数据' },
        video: { type: 'object', additionalProperties: true, description: 'register：视频元数据' },
        idempotencyKey: { type: 'string', description: 'register：幂等键' },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) { return [{ type: 'text', text: value !== null && value !== undefined && value.action === 'register' ? renderAssetRegistration(value) : renderAsset(value) }] },
    },
    async execute(args) {
      const options = args !== null && typeof args === 'object' ? args : {}
      const projectDir = resolveProjectDir(ctx, options.projectPath)
      const root = typeof options.libraryRoot === 'string' && options.libraryRoot !== '' ? options.libraryRoot : undefined
      const base = { root }
      if (options.action === 'register') return registerAsset({ ...options, projectPath: projectDir, root })
      if (options.action === 'import') return importManifest({ ...base, projectPath: projectDir, from: options.from, dryRun: options.dryRun !== false })
      if (options.action === 'import-local') return importLocal({ ...base, projectPath: projectDir, dryRun: options.dryRun !== false })
      if (options.action === 'query') return queryAssets({ ...base, text: options.text, kind: options.kind, status: options.status, rights: options.rightsStatus || (typeof options.rights === 'string' ? options.rights : undefined), tag: options.tag, collection: options.collection, project: options.project, favorite: options.favorite === true, runId: options.runId, limit: options.limit, offset: options.offset })
      if (options.action === 'get') return getAsset({ ...base, id: options.id })
      if (options.action === 'link') return linkAsset({ ...base, projectPath: projectDir, id: options.id, revisionId: options.revisionId, role: options.role, localName: options.localName })
      if (options.action === 'link-all') return linkAllAssets({ ...base, projectPath: projectDir, kind: options.kind, status: options.status, rights: options.rights, role: options.role || 'library' })
      if (options.action === 'unlink') return unlinkAsset({ ...base, projectPath: projectDir, id: options.id })
      if (options.action === 'collections') return listCollections({ ...base })
      if (options.action === 'collection-create') return createCollection({ ...base, name: options.name, description: options.description })
      if (options.action === 'collection-update') return updateCollection({ ...base, collection: options.collection || options.name, newName: options.newName, description: options.description })
      if (options.action === 'collection-delete') return deleteCollection({ ...base, collection: options.collection || options.name })
      if (options.action === 'collection-add') return addToCollection({ ...base, id: options.id, assetIds: options.assetIds, name: options.collection || options.name })
      if (options.action === 'collection-remove') return removeFromCollection({ ...base, id: options.id, name: options.collection || options.name })
      if (options.action === 'rights') return updateAssetRights({ ...base, id: options.id, rights: options.rights })
      if (options.action === 'canvas') return addAssetsToCanvas({ ...base, projectPath: projectDir, boardId: options.boardId, assetIds: options.assetIds, id: options.id, title: options.title })
      if (options.action === 'cleanup') return cleanupOrphans({ ...base, dryRun: options.dryRun !== false })
      if (options.action === 'provenance') return assetProvenance({ ...base, id: options.id })
      if (options.action === 'compare') return compareAssetProvenance({ ...base, id: options.id, compareId: options.compareId })
      if (options.action === 'favorite') return setAssetFavorite({ ...base, id: options.id, favorite: options.favorite !== false })
      if (options.action === 'cover') return setAssetCover({ ...base, id: options.id })
      if (options.action === 'gallery') return gallery({ ...base, runId: options.runId })
      if (options.action === 'model-register') return registerModel(projectDir, { path: options.modelPath || options.path, name: options.name, baseModel: options.baseModel, type: options.modelType, triggerWords: options.triggerWords, preview: options.preview, license: options.license, notes: options.notes })
      if (options.action === 'model-list') return listModels(projectDir, { type: options.modelType, baseModel: options.baseModel, q: options.text })
      if (options.action === 'model-scan') return scanModels(projectDir, { roots: options.roots })
      if (options.action === 'verify') return verifyLibrary({ ...base })
      if (options.action === 'export') return exportLibrary({ ...base })
      return libraryStats({ ...base })
    },
  }
}

function prototypeDefinition(ctx) {
  return {
    name: 'design_prototype',
    description:
      'HTML 原型工作台（Host-only）：保存 HTML 方案与修订链，供 Design Hub 的 Prototype 标签页实时预览；' +
      '支持整页写入、oldString/newString 定点修改、修订读取和点选反馈。' +
      '预览在沙箱 iframe 中运行，不能读取 Harness 主页面或同源 API。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['apply', 'list', 'get', 'selection'], description: '默认 apply' },
        projectPath: { type: 'string', description: '可选：项目根目录；默认当前会话工作目录' },
        id: { type: 'string', description: '方案 id；apply 时不传则新建' },
        name: { type: 'string', description: '稳定名称；默认沿用 title' },
        title: { type: 'string', description: '显示名称' },
        html: { type: 'string', description: '整页 HTML；apply 时与 oldString/newString 二选一' },
        oldString: { type: 'string', description: '局部替换的旧片段，必须恰好匹配一次' },
        newString: { type: 'string', description: '局部替换的新片段' },
        note: { type: 'string', description: '本次修订备注' },
        asNew: { type: 'boolean', description: '即使传了 id 也创建新方案' },
        revision: { type: 'number', description: 'get 的修订号；默认当前修订' },
        includeHtml: { type: 'boolean', description: 'get 是否返回 HTML；默认 false' },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        if (value === null || value === undefined || value.ok !== true) return [{ type: 'text', text: 'Prototype 操作失败：' + String(value?.error ?? '未知错误') }]
        if (value.designs !== undefined) {
          if (value.designs.length === 0) return [{ type: 'text', text: 'Prototype：还没有方案。用 design_prototype({ action: "apply", html, title }) 创建第一版。' }]
          return [{ type: 'text', text: 'Prototype 方案：\n' + value.designs.map((design) => '- `' + design.id + '` ' + design.title + ' · r' + design.currentRevision + ' · ' + design.revisions + ' 修订').join('\n') }]
        }
        if (value.selection !== undefined && value.design === undefined) return [{ type: 'text', text: '当前点选：' + (value.selection === null ? '无' : '`' + value.selection.selector + '` · ' + value.selection.tag + ' · ' + value.selection.text) }]
        if (value.revision !== undefined && value.design !== undefined) {
          return [{ type: 'text', text: 'Prototype：`' + value.design.id + '` ' + value.design.title + '\n- 当前：r' + value.design.currentRevision + '\n- 本次：r' + value.revision.revision + '\n- 预览：/design-hub/prototype/html?project=' + encodeURIComponent(value.project || '') + '&id=' + encodeURIComponent(value.design.id) + '&revision=' + String(value.revision.revision) + '\n- 点选：' + (value.selection === null || value.selection === undefined ? '无' : value.selection.selector) }]
        }
        return [{ type: 'text', text: 'Prototype 已保存。' }]
      },
    },
    async execute(args) {
      const options = args !== null && typeof args === 'object' ? args : {}
      const projectDir = resolveProjectDir(ctx, options.projectPath)
      const sessionId = resolveSessionId(ctx)
      if (options.action === 'list') return listPrototypes(projectDir, sessionId)
      if (options.action === 'selection') {
        if (typeof options.id !== 'string' || options.id === '') return { ok: false, error: '需要 id。' }
        return getSelection(projectDir, options.id, sessionId)
      }
      if (options.action === 'get') {
        if (typeof options.id !== 'string' || options.id === '') return { ok: false, error: '需要 id。' }
        const found = getPrototype(projectDir, options.id, options.revision, sessionId)
        if (found.ok !== true) return found
        return { ...found, project: projectDir, ...(options.includeHtml === true ? { html: found.revision.html } : {}) }
      }
      const applied = applyPrototype(projectDir, options, sessionId)
      return applied.ok === true ? { ...applied, project: projectDir } : applied
    },
  }
}

function evidenceDefinition(ctx) {
  return {
    name: 'design_evidence',
    description:
      '插件内受限浏览器取证（Host-only）：用隔离 profile 的无头 Edge/Chrome 截取 design_prototype 的某个修订，' +
      '外部 DNS 被阻断，只接受本插件生成的 HTML。截图保存到 .design-hub/evidence/，可作为 design_gate qa 的 evidence。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['capture', 'list'], description: '默认 capture' },
        projectPath: { type: 'string', description: '可选：项目根目录；默认当前会话工作目录' },
        prototypeId: { type: 'string', description: 'capture：原型 id' },
        revision: { type: 'number', description: 'capture：修订号；默认当前修订' },
        width: { type: 'number', description: '视口宽度，默认 1440' },
        height: { type: 'number', description: '视口高度，默认 1000' },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        if (value === null || value === undefined || value.ok !== true) return [{ type: 'text', text: '证据操作失败：' + String(value?.error ?? '未知错误') }]
        if (Array.isArray(value.evidence) === true) return [{ type: 'text', text: value.evidence.length === 0 ? '还没有截图证据。' : '截图证据：\n' + value.evidence.map((entry) => '- `' + entry.relativePath + '` · ' + String(entry.bytes) + ' bytes').join('\n') }]
        return [{ type: 'text', text: '截图证据已生成：`' + value.relativePath + '`\n- 原型：`' + value.prototypeId + '` r' + String(value.revision) + '\n- 视口：' + String(value.width) + '×' + String(value.height) + '\n- 字节：' + String(value.bytes) }]
      },
    },
    async execute(args) {
      const options = args !== null && typeof args === 'object' ? args : {}
      const projectDir = resolveProjectDir(ctx, options.projectPath)
      if (options.action === 'list') return listEvidence(projectDir)
      if (typeof options.prototypeId !== 'string' || options.prototypeId === '') return { ok: false, error: 'capture 需要 prototypeId。' }
      return capturePrototype(projectDir, options.prototypeId, Number.isInteger(options.revision) ? options.revision : undefined, { width: options.width, height: options.height })
    },
  }
}

function gateDefinition(ctx) {
  return {
    name: 'design_gate',
    description:
      '设计流程闸门（Host-only）：保存最小设计简报、恰好 3 个差异化方向、选定方向与 QA 结果。' +
      'QA 必须所有检查 pass 且有证据才可通过；状态会给出 blockers。用于落实“没有视觉目标不构建、QA 不过不算完成”。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['status', 'brief', 'directions', 'select', 'qa'], description: '默认 status' },
        projectPath: { type: 'string', description: '可选：项目根目录；默认当前会话工作目录' },
        goal: { type: 'string', description: 'brief：设计目标' },
        user: { type: 'string', description: 'brief：用户/场景' },
        constraints: { type: 'string', description: 'brief：限制与约束' },
        visualTarget: { type: 'boolean', description: 'brief：是否已有视觉目标/参考' },
        directions: { type: 'array', items: { type: 'object', additionalProperties: true }, description: 'directions：恰好 3 个方向' },
        selectedDirection: { type: 'number', description: 'directions：默认选中的方向索引' },
        index: { type: 'number', description: 'select：方向索引 0–2' },
        checks: { type: 'array', items: { type: 'object', additionalProperties: true }, description: 'qa：检查项 id/status/note' },
        evidence: { type: 'array', items: { type: 'string' }, description: 'qa：证据路径或可打开链接；留空时可用 prototypeId 自动截图' },
        prototypeId: { type: 'string', description: 'qa：无 evidence 时自动截图的原型 id' },
        revision: { type: 'number', description: 'qa：自动截图使用的修订号' },
        width: { type: 'number', description: 'qa：自动截图视口宽度' },
        height: { type: 'number', description: 'qa：自动截图视口高度' },
        summary: { type: 'string', description: 'qa：结论摘要' },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) { return [{ type: 'text', text: renderGate(value) + (value !== null && value !== undefined && value.capturedEvidence ? '\n\n- 自动证据：`' + value.capturedEvidence.relativePath + '`' : '') }] },
    },
    async execute(args) {
      const options = args !== null && typeof args === 'object' ? args : {}
      const projectDir = resolveProjectDir(ctx, options.projectPath)
      if (options.action === 'brief') return saveBrief(projectDir, options)
      if (options.action === 'directions') return saveDirections(projectDir, options)
      if (options.action === 'select') return selectDirection(projectDir, options.index)
      if (options.action === 'qa') {
        let evidence = Array.isArray(options.evidence) ? options.evidence : []
        let capturedEvidence
        if (evidence.length === 0 && typeof options.prototypeId === 'string' && options.prototypeId !== '') {
          const captured = await capturePrototype(projectDir, options.prototypeId, Number.isInteger(options.revision) ? options.revision : undefined, { width: options.width, height: options.height })
          if (captured.ok !== true) return { ok: false, error: '自动截图失败：' + String(captured.error || '未知错误') }
          evidence = [captured.relativePath]
          capturedEvidence = captured
        }
        const saved = saveQa(projectDir, { ...options, evidence })
        return capturedEvidence === undefined ? saved : { ...saved, capturedEvidence }
      }
      return getGate(projectDir)
    },
  }
}

function boardDefinition(ctx) {
  return {
    name: 'design_board',
    description:
      '设计画布（Host-only）：在 .design-hub/workbench/canvases/ 下保存 Artifact 节点、连线和视口。' +
      '节点只引用 artifactId，不复制文件；用于把本次生成稿放到无限画布上、按 Run/标签自动布局、连出谱系。' +
      '预览继续用官方右侧栏；批注仍写在 Artifact 上。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['create', 'list', 'get', 'save', 'autoLayout', 'addNodes', 'addDomainNodes', 'buildCatalog', 'removeNode', 'connect', 'updateEdge', 'removeEdge', 'listArchives', 'restoreArchive', 'purgeArchives', 'branch', 'validateLinks'], description: '默认 create' },
        projectPath: { type: 'string', description: '可选：项目根目录；默认当前会话工作目录' },
        id: { type: 'string', description: '画布 id（get/save/autoLayout/addNodes/addDomainNodes/removeNode/connect）' },
        title: { type: 'string' },
        artifactIds: { type: 'array', items: { type: 'string' }, description: 'create/addNodes 要放上画布的 Artifact id' },
        nodes: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              kind: { type: 'string', enum: ['artifact', 'system', 'engine', 'run', 'token', 'component', 'note'] },
              artifactId: { type: 'string' },
              refId: { type: 'string' },
              label: { type: 'string' },
              x: { type: 'number' },
              y: { type: 'number' },
              w: { type: 'number' },
              h: { type: 'number' },
            },
            additionalProperties: true,
          },
          description: '领域节点：system/engine/run/token/component/note；节点可引用 refId 或 artifactId',
        },
        edges: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              from: { type: 'string' },
              to: { type: 'string' },
              kind: { type: 'string' },
            },
            additionalProperties: true,
          },
        },
        systemIds: { type: 'array', items: { type: 'string' }, description: 'buildCatalog 只包含这些系统；省略则全部' },
        engineIds: { type: 'array', items: { type: 'string' }, description: 'buildCatalog 只包含这些引擎；省略则全部' },
        archiveIds: { type: 'array', items: { type: 'string' }, description: 'restoreArchive/purgeArchives 目标归档 id' },
        olderThanDays: { type: 'number', description: 'purgeArchives 只清理早于 N 天的归档' },
        maxNodes: { type: 'number', description: 'purgeArchives 只清理节点数不超过 N 的归档' },
        keepLast: { type: 'number', description: 'purgeArchives 保留最近 N 个归档' },
        board: { type: 'object', additionalProperties: true, description: 'save 的完整画布对象（id/title/nodes/edges/viewport）' },
        nodeId: { type: 'string', description: 'removeNode 的节点 id' },
        edgeId: { type: 'string', description: 'updateEdge/removeEdge 的边 id' },
        from: { type: 'string', description: 'connect 的起点节点 id' },
        to: { type: 'string', description: 'connect 的终点节点 id' },
        kind: { type: 'string', enum: ['manual', 'lineage', 'depends-on', 'contains', 'derived-from', 'validates', 'uses'], description: '边类型' },
        label: { type: 'string', description: 'updateEdge 的边标签' },
        groupBy: { type: 'string', enum: ['run', 'tag', 'kind'], description: 'autoLayout 分组维度；省略则普通网格' },
        layout: { type: 'string', enum: ['architecture', 'force', 'tree'], description: '图示布局：架构分层 / 力导向 / 树' },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        if (value !== null && value !== undefined && Array.isArray(value.archives)) {
          if (value.archives.length === 0) return [{ type: 'text', text: 'No archived canvases.' }]
          return [{ type: 'text', text: value.archives.map((board) => '- `' + board.id + '` ' + board.title + ' · ' + String(board.nodeCount) + ' nodes · ' + String(board.edgeCount) + ' edges · ' + String(board.archivedAt)).join('\n') }]
        }
        if (value !== null && value !== undefined && Array.isArray(value.removed)) {
          return [{ type: 'text', text: 'Removed archives: ' + (value.removed.length === 0 ? 'none' : value.removed.join(', ')) + ' · kept ' + String(value.kept) }]
        }
        if (value !== null && value !== undefined && Array.isArray(value.boards)) {
          if (value.boards.length === 0) return [{ type: 'text', text: 'No canvas boards.' }]
          return [{
            type: 'text',
            text: value.boards.map((board) => '- `' + board.id + '` ' + board.title + ' · ' + String(board.nodes.length) + ' nodes · ' + String(board.edges.length) + ' edges').join('\n'),
          }]
        }
        return [{ type: 'text', text: value && value.board !== undefined ? renderBoard(value.board) : JSON.stringify(value, null, 2) }]
      },
    },
    async execute(args) {
      const options = args !== null && typeof args === 'object' ? args : {}
      const action = typeof options.action === 'string' ? options.action : 'create'
      const projectDir = resolveProjectDir(ctx, options.projectPath)
      try {
        const read = readWorkbench(projectDir)
        if (action === 'create') {
          const created = createBoard(projectDir, options, read.manifest.artifacts)
          return { ok: true, board: created.board, path: created.path }
        }
        if (action === 'list') {
          const listed = listBoards(projectDir)
          const result = { ok: true, boards: listed.boards, count: listed.boards.length }
          if (listed.error !== undefined) result.error = listed.error
          return result
        }
        if (action === 'get') {
          if (typeof options.id !== 'string') return { ok: false, error: 'get 需要 id。' }
          const found = readBoard(projectDir, options.id)
          if (found.board === undefined) return { ok: false, error: '未知画布：' + options.id }
          return { ok: true, board: found.board, path: found.path }
        }
        if (action === 'branch') {
          if (typeof options.id !== 'string' || typeof options.nodeId !== 'string') return { ok: false, error: 'branch 需要 id 与 nodeId。' }
          const found = readBoard(projectDir, options.id)
          if (found.board === undefined) return { ok: false, error: '未知画布：' + options.id }
          return collectBranch(found.board, options.nodeId)
        }
        if (action === 'validateLinks') {
          if (typeof options.id !== 'string') return { ok: false, error: 'validateLinks 需要 id。' }
          const found = readBoard(projectDir, options.id)
          if (found.board === undefined) return { ok: false, error: '未知画布：' + options.id }
          return validateLinks(found.board, read.manifest.artifacts)
        }
        if (action === 'save') {
          if (options.board === null || typeof options.board !== 'object') return { ok: false, error: 'save 需要 board 对象。' }
          const saved = writeBoard(projectDir, options.board)
          return { ok: true, board: saved.board, path: saved.path }
        }
        if (action === 'buildCatalog') {
          const systemIds = Array.isArray(options.systemIds) ? new Set(options.systemIds) : undefined
          const engineIds = Array.isArray(options.engineIds) ? new Set(options.engineIds) : undefined
          const systems = SYSTEMS.filter((entry) => systemIds === undefined || systemIds.has(entry.id))
          const engines = ENGINES.filter((entry) => engineIds === undefined || engineIds.has(entry.id))
          const engineSet = new Set(engines.map((entry) => entry.id))
          const nodes = systems.map((entry) => ({
            id: 'sys-' + entry.id,
            kind: 'system',
            refId: entry.id,
            label: entry.name,
            w: CANVAS_NODE_WIDTH,
            h: CANVAS_NODE_HEIGHT,
          })).concat(engines.map((entry) => ({
            id: 'eng-' + entry.id,
            kind: 'engine',
            refId: entry.id,
            label: entry.name,
            w: CANVAS_NODE_WIDTH,
            h: CANVAS_NODE_HEIGHT,
          })))
          const edges = []
          for (const system of systems) {
            for (const engineId of system.engines || []) {
              if (!engineSet.has(engineId)) continue
              edges.push({ from: 'sys-' + system.id, to: 'eng-' + engineId, kind: 'manual' })
            }
          }
          const created = createBoard(projectDir, {
            title: typeof options.title === 'string' ? options.title : '设计系统图谱',
            nodes,
            edges,
          }, read.manifest.artifacts)
          const laidOut = autoLayout(created.board, read.manifest.artifacts, { layout: 'architecture' })
          const saved = writeBoard(projectDir, laidOut)
          return { ok: true, board: saved.board, path: saved.path }
        }
        if (action === 'addDomainNodes') {
          if (!Array.isArray(options.nodes)) return { ok: false, error: 'addDomainNodes 需要 nodes 数组。' }
          const merged = {
            nodes: found.board.nodes.concat(options.nodes),
            edges: found.board.edges.concat(Array.isArray(options.edges) ? options.edges : []),
          }
          const saved = writeBoard(projectDir, Object.assign({}, found.board, merged))
          return { ok: true, board: saved.board, path: saved.path }
        }
        if (typeof options.id !== 'string') return { ok: false, error: action + ' 需要 id。' }
        const found = readBoard(projectDir, options.id)
        if (found.board === undefined) return { ok: false, error: '未知画布：' + options.id }
        if (action === 'autoLayout') {
          const laidOut = autoLayout(found.board, read.manifest.artifacts, { groupBy: options.groupBy, layout: options.layout })
          const saved = writeBoard(projectDir, laidOut)
          return { ok: true, board: saved.board, path: saved.path }
        }
        if (action === 'addNodes') {
          const withNodes = addNodes(found.board, read.manifest.artifacts, options.artifactIds)
          const saved = writeBoard(projectDir, withNodes)
          return { ok: true, board: saved.board, path: saved.path }
        }
        if (action === 'removeNode') {
          if (typeof options.nodeId !== 'string') return { ok: false, error: 'removeNode 需要 nodeId。' }
          const removed = removeNode(found.board, options.nodeId)
          const saved = writeBoard(projectDir, removed.board)
          return { ok: true, board: saved.board, removed: removed.removed, path: saved.path }
        }
        if (action === 'connect') {
          if (typeof options.from !== 'string' || typeof options.to !== 'string') return { ok: false, error: 'connect 需要 from/to。' }
          const connected = connectNodes(found.board, options.from, options.to, options.kind)
          if (connected.ok !== true) return connected
          const saved = writeBoard(projectDir, connected.board)
          return { ok: true, board: saved.board, edge: connected.edge, path: saved.path }
        }
        if (action === 'updateEdge') {
          if (typeof options.edgeId !== 'string') return { ok: false, error: 'updateEdge 需要 edgeId。' }
          const updated = updateEdge(found.board, options.edgeId, { kind: options.kind, label: options.label })
          if (updated.ok !== true) return updated
          const saved = writeBoard(projectDir, updated.board)
          return { ok: true, board: saved.board, edge: updated.edge, path: saved.path }
        }
        if (action === 'removeEdge') {
          if (typeof options.edgeId !== 'string') return { ok: false, error: 'removeEdge 需要 edgeId。' }
          const removed = removeEdge(found.board, options.edgeId)
          const saved = writeBoard(projectDir, removed.board)
          return { ok: true, board: saved.board, removed: removed.ok, path: saved.path }
        }
        if (action === 'listArchives') {
          const listed = listArchivedBoards(projectDir)
          return listed.ok === true ? { ok: true, archives: listed.boards } : listed
        }
        if (action === 'restoreArchive') {
          const id = typeof options.archiveIds?.[0] === 'string' ? options.archiveIds[0] : options.id
          return restoreArchivedBoard(projectDir, id)
        }
        if (action === 'purgeArchives') {
          return purgeArchivedBoards(projectDir, { ids: options.archiveIds, olderThanDays: options.olderThanDays, maxNodes: options.maxNodes, keepLast: options.keepLast })
        }
        return { ok: false, error: '未知 action：' + action }
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) }
      }
    },
  }
}

function loadPluginRegistry(projectDir) {
  const path = resolve(projectDir, '.design-hub', 'plugin-registry.json')
  try {
    const parsed = JSON.parse(readFileSync(path, 'utf8'))
    if (Array.isArray(parsed.plugins) && parsed.plugins.length > 0) return parsed.plugins
  } catch { /* fallback to bundled registry */ }
  return PLUGIN_REGISTRY
}

function savePluginRegistry(projectDir, registry, meta = {}) {
  const dir = resolve(projectDir, '.design-hub')
  mkdirSync(dir, { recursive: true })
  const path = resolve(dir, 'plugin-registry.json')
  const summary = registrySummary(registry)
  const active = registry.filter((entry) => entry.installed !== false)
  const validation = validateRegistry(active)
  writeFileSync(path, JSON.stringify(Object.assign({ version: 2, updatedAt: new Date().toISOString(), summary, validation, plugins: registry }, meta), null, 2) + '\n', 'utf8')
  return { path, summary, validation }
}

function registryDefinition(ctx) {
  return {
    name: 'design_registry',
    description:
      '插件能力登记与关联图：列出每个本地插件的层级、角色、能力、工具/技能与关联，校验登记完整性，写入 .design-hub/plugin-registry.json，并可生成 Plugin Capability Map 画布。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['list', 'get', 'validate', 'sync', 'board', 'pending', 'approve', 'reject', 'edit'], description: '默认 list' },
        projectPath: { type: 'string', description: '可选：项目根目录；默认当前会话工作目录' },
        id: { type: 'string', description: 'get/approve/reject/edit 的插件 id' },
        layer: { type: 'string', description: 'list 按层级过滤' },
        role: { type: 'string', description: 'list 按角色过滤' },
        status: { type: 'string', description: 'list 按状态过滤：pending / approved / rejected' },
        patch: { type: 'object', additionalProperties: true, description: 'approve/reject/edit 的补丁：layer/role/domain/capabilities/tools/skills/associations/notes' },
        installedPackages: { type: 'array', items: { type: 'string' }, description: 'validate/sync 时的已安装 package 名；省略则只校验登记表自身' },
        profilePath: { type: 'string', description: 'sync 的 profile package.json；默认 ~/.dsh/profiles/desktop/package.json' },
        title: { type: 'string', description: 'board 画布标题，默认 Plugin Capability Map' },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        if (value !== null && value !== undefined && value.plugin !== undefined) {
          return [{ type: 'text', text: '# Plugin ' + String(value.plugin.status || 'approved') + '\n\n- `' + String(value.plugin.id) + '` · ' + String(value.plugin.layer) + ' · ' + String(value.plugin.role) + (value.board ? '\n- board: `' + String(value.board.id) + '` · ' + String(value.board.mode) + ' · ' + String(value.board.nodes) + ' nodes' : '') + (Array.isArray(value.pending) ? '\n- pending: ' + String(value.pending.length) : '') }]
        }
        if (value !== null && value !== undefined && (Array.isArray(value.added) || Array.isArray(value.removed) || Array.isArray(value.updated))) {
          return [{ type: 'text', text: renderRegistry(Object.assign({ ok: true }, value)) + '\n\n- added: ' + String((value.added || []).length) + ((value.added || []).length > 0 ? ' · ' + value.added.join(', ') : '') + '\n- removed: ' + String((value.removed || []).length) + ((value.removed || []).length > 0 ? ' · ' + value.removed.join(', ') : '') + (value.board ? '\n- board: `' + String(value.board.id) + '` · ' + String(value.board.mode) + ' · ' + String(value.board.nodes) + ' nodes' : '') }]
        }
        if (value !== null && value !== undefined && value.board !== undefined) {
          return [{ type: 'text', text: '# Plugin capability map\n\n- board: `' + String(value.board.id) + '` ' + String(value.board.title) + '\n- nodes: ' + String(value.nodes) + ' · edges: ' + String(value.edges) }]
        }
        if (value !== null && value !== undefined && value.summary !== undefined && Array.isArray(value.plugins)) return [{ type: 'text', text: renderRegistry(Object.assign({ ok: true }, value)) }]
        return [{ type: 'text', text: renderRegistry(value) }]
      },
    },
    async execute(args) {
      const options = args !== null && typeof args === 'object' ? args : {}
      const action = typeof options.action === 'string' ? options.action : 'list'
      const projectDir = resolveProjectDir(ctx, options.projectPath)
      try {
        if (action === 'list') {
          const registry = loadPluginRegistry(projectDir)
          const filtered = registry.filter((entry) => entry.installed !== false && (options.layer === undefined || entry.layer === options.layer) && (options.role === undefined || entry.role === options.role) && (options.status === undefined || entry.status === options.status || (options.status === 'approved' && entry.status === undefined)))
          return { ok: true, plugins: filtered, summary: registrySummary(registry), counts: registrySummary(registry).counts }
        }
        if (action === 'get') {
          const entry = loadPluginRegistry(projectDir).find((record) => record.id === options.id)
          return entry === undefined ? { ok: false, error: '未知插件：' + String(options.id) } : { ok: true, plugin: entry }
        }
        if (action === 'validate' || action === 'sync') {
          if (action === 'sync') {
            const profilePath = typeof options.profilePath === 'string' && options.profilePath !== '' ? options.profilePath : defaultProfilePath()
            const synced = syncProfileRegistry(profilePath, loadPluginRegistry(projectDir))
            if (synced.ok !== true && synced.error !== undefined) return synced
            const active = synced.registry.filter((entry) => entry.installed !== false)
            const result = { ok: synced.ok, plugins: active, summary: synced.summary, counts: synced.summary.counts, validation: synced.validation, issues: synced.validation.issues, added: synced.added, removed: synced.removed, updated: synced.updated, profilePath: synced.profilePath }
            const dir = resolve(projectDir, '.design-hub')
            mkdirSync(dir, { recursive: true })
            const path = resolve(dir, 'plugin-registry.json')
            writeFileSync(path, JSON.stringify({ version: 2, updatedAt: new Date().toISOString(), summary: synced.summary, validation: synced.validation, plugins: synced.registry, added: synced.added, removed: synced.removed, updated: synced.updated, profilePath: synced.profilePath }, null, 2) + '\n', 'utf8')
            result.path = path
            const hub = ctx.get('designHub')
            const board = syncPluginBoard(hub, projectDir, synced.registry, typeof options.title === 'string' && options.title !== '' ? options.title : 'Plugin Capability Map')
            if (board.ok === true) result.board = board
            return result
          }
          const current = loadPluginRegistry(projectDir)
          const installed = Array.isArray(options.installedPackages) ? options.installedPackages : []
          const validation = validateRegistry(current, installed)
          const summary = registrySummary(current.filter((entry) => entry.installed !== false))
          return { ok: validation.ok, plugins: current.filter((entry) => entry.installed !== false), summary, counts: summary.counts, validation, issues: validation.issues }
        }
        if (action === 'board') {
          const hub = ctx.get('designHub')
          if (hub === undefined || hub === null) return { ok: false, error: 'designHub 服务不可用。' }
          const registry = loadPluginRegistry(projectDir)
          const title = typeof options.title === 'string' && options.title !== '' ? options.title : 'Plugin Capability Map'
          return syncPluginBoard(hub, projectDir, registry, title)
        }
        if (action === 'pending') {
          const registry = loadPluginRegistry(projectDir)
          const pending = registry.filter((entry) => entry.installed !== false && entry.status === 'pending')
          return { ok: true, plugins: pending, summary: { counts: { pending: pending.length } } }
        }
        if (action === 'approve' || action === 'reject' || action === 'edit') {
          const registry = loadPluginRegistry(projectDir).map((entry) => Object.assign({}, entry))
          const entry = registry.find((record) => record.id === options.id)
          if (entry === undefined) return { ok: false, error: '未知插件：' + String(options.id) }
          const patch = options.patch !== null && typeof options.patch === 'object' ? options.patch : {}
          for (const key of ['layer', 'role', 'domain', 'name', 'capabilities', 'tools', 'skills', 'associations', 'notes']) {
            if (patch[key] !== undefined) entry[key] = patch[key]
          }
          if (action === 'approve') { entry.status = 'approved'; entry.installed = true; delete entry.discovered }
          else if (action === 'reject') { entry.status = 'rejected'; entry.rejectReason = typeof patch.reason === 'string' ? patch.reason : '' }
          const saved = savePluginRegistry(projectDir, registry, { pending: registry.filter((record) => record.status === 'pending').map((record) => record.id) })
          const hub = ctx.get('designHub')
          const board = syncPluginBoard(hub, projectDir, registry, 'Plugin Capability Map')
          return { ok: true, plugin: entry, path: saved.path, board: board.ok === true ? board : undefined, pending: registry.filter((record) => record.status === 'pending').map((record) => record.id) }
        }
        return { ok: false, error: '未知 action：' + action }
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) }
      }
    },
  }
}

function startRegistryWatcher(ctx) {
  try {
    const profilePath = defaultProfilePath()
    let last = statSync(profilePath).mtimeMs
    const projectDir = (() => {
      try {
        const directory = ctx.get('workingDirectory')
        if (directory && typeof directory.defaultDirectory === 'string' && directory.defaultDirectory !== '') return directory.defaultDirectory
      } catch { /* optional */ }
      return process.cwd()
    })()
    const timer = setInterval(() => {
      try {
        const current = statSync(profilePath).mtimeMs
        if (current === last) return
        last = current
        const hub = typeof ctx.get === 'function' ? ctx.get('designHub') : undefined
        if (hub === undefined || hub === null) return
        const synced = syncProfileRegistry(profilePath, loadPluginRegistry(projectDir))
        if (synced.added.length === 0 && synced.removed.length === 0 && synced.updated.length === 0) return
        const dir = resolve(projectDir, '.design-hub')
        mkdirSync(dir, { recursive: true })
        writeFileSync(resolve(dir, 'plugin-registry.json'), JSON.stringify({ version: 2, updatedAt: new Date().toISOString(), summary: synced.summary, validation: synced.validation, plugins: synced.registry, added: synced.added, removed: synced.removed, updated: synced.updated, profilePath: synced.profilePath }, null, 2) + '\n', 'utf8')
        syncPluginBoard(hub, projectDir, synced.registry, 'Plugin Capability Map')
      } catch { /* watcher is best-effort */ }
    }, 3000)
    if (timer !== null && typeof timer.unref === 'function') timer.unref()
    ctx.effect(() => () => clearInterval(timer), 'design-hub: plugin registry watcher')
  } catch { /* profile may not exist in headless installs */ }
}

function runDefinition(ctx) {
  return {
    name: 'design_run',
    description:
      '设计生成过程索引（Host-only）：记录 ComfyUI 等引擎的一次 Run（engine、status、input、logs、error、outputs），' +
      '支持 submit / status / collect / cancel / retry，并新增 preflight（节点/模型/必填输入预检）、queue/history、lockfile、风险闸门、快照、命名 workflow 修订与模板变量。' +
      '它不管理 Docker；输出预览仍用官方 present/右侧栏。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['create', 'submit', 'list', 'get', 'update', 'attach', 'status', 'collect', 'cancel', 'retry', 'preflight', 'queue', 'history', 'lock', 'policy', 'kill-switch', 'risk', 'snapshot', 'snapshots', 'restore', 'workflow-save', 'workflow-list', 'workflow-get', 'workflow-restore', 'template'], description: '默认 create' },
        projectPath: { type: 'string', description: '可选：项目根目录；默认当前会话工作目录' },
        id: { type: 'string', description: 'get/update/attach/status/collect/cancel 的 run id' },
        engine: { type: 'string', description: 'comfyui / figma / browser / manual / other' },
        baseUrl: { type: 'string', description: 'ComfyUI 地址，默认 http://127.0.0.1:8188' },
        allowRemote: { type: 'boolean', description: '允许非本机 ComfyUI 地址；默认 false' },
        workflow: { type: 'object', additionalProperties: true, description: 'ComfyUI API 格式 workflow 对象' },
        workflowPath: { type: 'string', description: 'ComfyUI API 格式 workflow JSON 文件' },
        overrides: { type: 'object', additionalProperties: true, description: '按节点覆盖输入：{ "6": { "text": "..." } }' },
        params: { type: 'object', additionalProperties: true, description: '按 "节点ID.输入名" 覆盖：{ "3.seed": 42 }' },
        label: { type: 'string' },
        status: { type: 'string', enum: RUN_STATUSES },
        input: { type: 'object', additionalProperties: true, description: 'prompt/workflow/params 等' },
        logs: { type: 'string' },
        error: { type: 'string' },
        outputs: { type: 'array', items: { type: 'string' }, description: 'artifact id 列表' },
        artifactIds: { type: 'array', items: { type: 'string' }, description: 'attach 的 artifact id 列表' },
        snapshotId: { type: 'string', description: 'restore：快照 id' },
        snapshotLabel: { type: 'string', description: 'snapshot：标签' },
        killSwitch: { type: 'boolean', description: 'kill-switch：是否开启' },
        reason: { type: 'string', description: 'kill-switch：原因' },
        workflowId: { type: 'string', description: 'workflow-get/restore：命名 workflow id' },
        revision: { type: 'number', description: 'workflow-get/restore：修订号' },
        note: { type: 'string', description: 'workflow-save：修订备注' },
        template: { type: 'object', additionalProperties: true, description: 'template：带 {{变量}} 的 workflow' },
        objectInfo: { type: 'object', additionalProperties: true, description: 'preflight：离线 object_info（测试/缓存）' },
        bindings: { type: 'object', additionalProperties: true, description: 'template：变量绑定' },
        maxItems: { type: 'number', description: 'history：最多条数' },
        filter: {
          type: 'object',
          properties: {
            engine: { type: 'string' },
            status: { type: 'string' },
            limit: { type: 'number' },
          },
          additionalProperties: false,
        },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        return [{ type: 'text', text: value !== null && typeof value === 'object' && value.run !== undefined ? renderRun(value) : JSON.stringify(value, null, 2) }]
      },
    },
    async execute(args) {
      const options = args !== null && typeof args === 'object' ? args : {}
      const action = typeof options.action === 'string' ? options.action : 'create'
      const projectDir = resolveProjectDir(ctx, options.projectPath)
      try {
        const read = readWorkbench(projectDir)
        if (action === 'preflight') {
          const workflow = loadWorkflow(projectDir, options)
          const baseUrl = normalizeComfyBaseUrl(options.baseUrl, options.allowRemote === true)
          const result = await preflightComfyWorkflow({ baseUrl, workflow, allowRemote: options.allowRemote === true, objectInfo: options.objectInfo })
          return { ...result, next: result.ok ? { tool: 'design_run', args: { action: 'submit', baseUrl, workflow }, why: '预检通过，可以提交' } : undefined }
        }
        if (action === 'queue') {
          const baseUrl = normalizeComfyBaseUrl(options.baseUrl, options.allowRemote === true)
          const queue = await fetchComfyQueue(baseUrl, { allowRemote: options.allowRemote === true })
          return { ok: true, baseUrl, ...queueSummary(queue) }
        }
        if (action === 'history') {
          const localRuns = listRuns(read.manifest, { limit: options.maxItems || 20 })
          if (typeof options.baseUrl !== 'string' || options.baseUrl === '') return { ok: true, runs: localRuns, remote: [], warning: '未提供 baseUrl，仅返回本地运行记录。' }
          const baseUrl = normalizeComfyBaseUrl(options.baseUrl, options.allowRemote === true)
          try {
            const remote = await fetchComfyHistory(baseUrl, { allowRemote: options.allowRemote === true, limit: options.maxItems })
            return { ok: true, baseUrl, runs: localRuns, remote: historyEntries(remote).map((entry) => ({ promptId: entry.promptId, status: summarizeComfyHistory(entry.entry).status, outputCount: Object.keys(entry.entry.outputs || {}).length })) }
          } catch (error) {
            return { ok: true, baseUrl, runs: localRuns, remote: [], warning: String(error.message || error) }
          }
        }
        if (action === 'policy') return { ok: true, policy: readRunPolicy(projectDir) }
        if (action === 'kill-switch') return setRunKillSwitch(projectDir, options.killSwitch === true, options.reason || '')
        if (action === 'risk') {
          const risk = classifyRunRisk({ engine: options.engine || 'comfyui', baseUrl: options.baseUrl, actions: options.input?.actions })
          return { ok: true, risk, policy: readRunPolicy(projectDir), allowed: assertRunAllowed(projectDir, risk) }
        }
        if (action === 'snapshot') return createSnapshot(projectDir, { label: options.snapshotLabel || options.label })
        if (action === 'snapshots') return listSnapshots(projectDir)
        if (action === 'restore') return restoreSnapshot(projectDir, options.snapshotId || options.id)
        if (action === 'workflow-save') return saveWorkflow(projectDir, { id: options.workflowId || options.id, title: options.title || options.label, workflow: options.workflow, note: options.note })
        if (action === 'workflow-list') return listWorkflows(projectDir)
        if (action === 'workflow-get') return getWorkflow(projectDir, options.workflowId || options.id, options.revision)
        if (action === 'workflow-restore') return restoreWorkflow(projectDir, options.workflowId || options.id, options.revision)
        if (action === 'template') return instantiateTemplate(options.template, options.bindings)
        if (action === 'lock') {
          if (typeof options.id !== 'string') return { ok: false, error: 'lock 需要 run id。' }
          return readRunLock(projectDir, options.id)
        }
        if (action === 'create') {
          const created = createRun(read.manifest, options)
          const written = writeWorkbench(projectDir, read.manifest)
          return { ok: true, run: created.run, path: written.path }
        }
        if (action === 'submit') {
          const baseUrl = normalizeComfyBaseUrl(options.baseUrl, options.allowRemote === true)
          const workflow = loadWorkflow(projectDir, options)
          const risk = classifyRunRisk({ engine: 'comfyui', baseUrl })
          const allowed = assertRunAllowed(projectDir, risk)
          if (allowed.ok !== true) return { ok: false, error: allowed.error, risk }
          const input = options.input !== null && typeof options.input === 'object' ? options.input : {}
          const lock = buildRunLock({ workflow, environment: { comfyBaseUrl: baseUrl } })
          const created = createRun(read.manifest, {
            engine: 'comfyui',
            label: typeof options.label === 'string' ? options.label : 'ComfyUI run',
            status: 'queued',
            input: { ...input, workflow, lock, overrides: options.overrides, params: options.params },
          })
          writeRunLock(projectDir, created.run.id, lock)
          const outputDir = outputDirFor(projectDir, created.run.id)
          try {
            const submitted = await submitComfyRun({
              projectDir,
              baseUrl,
              workflow,
              overrides: options.overrides,
              params: options.params,
              allowRemote: options.allowRemote === true,
            })
            const updated = updateRun(read.manifest, created.run.id, {
              status: 'running',
              remoteId: submitted.promptId,
              input: {
                ...input,
                baseUrl,
                promptId: submitted.promptId,
                workflowHash: submitted.hash,
                outputDir,
                allowRemote: options.allowRemote === true,
              },
            })
            const written = writeWorkbench(projectDir, read.manifest)
            return {
              ok: true,
              run: updated.run,
              promptId: submitted.promptId,
              path: written.path,
              next: { tool: 'design_run', args: { action: 'status', id: created.run.id }, why: '轮询 ComfyUI 状态；成功后 collect 回收输出' },
            }
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error)
            const failed = updateRun(read.manifest, created.run.id, { status: 'failed', error: message })
            writeWorkbench(projectDir, read.manifest)
            return { ok: false, error: message, run: failed.run }
          }
        }
        if (action === 'list') {
          const runs = listRuns(read.manifest, options.filter)
          return { ok: true, runs, count: runs.length, path: read.path }
        }
        if (action === 'get') {
          if (typeof options.id !== 'string') return { ok: false, error: 'get 需要 id。' }
          const run = getRun(read.manifest, options.id)
          if (run === undefined) return { ok: false, error: '未知 run：' + options.id }
          const artifacts = (run.outputs || []).map((artifactId) => getArtifact(read.manifest, artifactId)).filter(Boolean)
          const lock = readRunLock(projectDir, run.id)
          return { ok: true, run, artifacts, lock: lock.ok === true ? lock.lock : undefined, path: read.path }
        }
        if (action === 'update') {
          if (typeof options.id !== 'string') return { ok: false, error: 'update 需要 id。' }
          const updated = updateRun(read.manifest, options.id, options)
          if (updated.ok !== true) return updated
          const written = writeWorkbench(projectDir, read.manifest)
          return { ok: true, run: updated.run, path: written.path }
        }
        if (action === 'attach') {
          if (typeof options.id !== 'string') return { ok: false, error: 'attach 需要 id。' }
          const attached = attachArtifacts(read.manifest, options.id, options.artifactIds)
          if (attached.ok !== true) return attached
          const written = writeWorkbench(projectDir, read.manifest)
          return { ok: true, run: attached.run, attached: attached.attached, missing: attached.missing, path: written.path }
        }
        if (action === 'status') {
          if (typeof options.id !== 'string') return { ok: false, error: 'status 需要 id。' }
          const run = getRun(read.manifest, options.id)
          if (run === undefined) return { ok: false, error: '未知 run：' + options.id }
          const input = run.input !== null && typeof run.input === 'object' ? run.input : {}
          if (run.engine !== 'comfyui') return { ok: false, error: '当前只支持 comfyui 的 status。' }
          if (typeof run.remoteId !== 'string' || run.remoteId === '') return { ok: false, error: 'run 缺少 remoteId，可能尚未 submit。' }
          if (typeof input.baseUrl !== 'string' || input.baseUrl === '') return { ok: false, error: 'run 缺少 baseUrl。' }
          const history = await getComfyHistory(input.baseUrl, run.remoteId, { allowRemote: input.allowRemote === true })
          const summary = summarizeComfyHistory(history)
          const updated = updateRun(read.manifest, run.id, { status: summary.status, logs: summary.logs, error: summary.error })
          const written = writeWorkbench(projectDir, read.manifest)
          const result = { ok: true, run: updated.run, outputCount: Object.keys(summary.outputs || {}).length, path: written.path }
          if (summary.status === 'succeeded') {
            result.next = { tool: 'design_run', args: { action: 'collect', id: run.id }, why: '下载 ComfyUI 输出并登记为 Artifact' }
          }
          return result
        }
        if (action === 'collect') {
          if (typeof options.id !== 'string') return { ok: false, error: 'collect 需要 id。' }
          const run = getRun(read.manifest, options.id)
          if (run === undefined) return { ok: false, error: '未知 run：' + options.id }
          const input = run.input !== null && typeof run.input === 'object' ? run.input : {}
          if (run.engine !== 'comfyui') return { ok: false, error: '当前只支持 comfyui 的 collect。' }
          if (typeof run.remoteId !== 'string' || run.remoteId === '') return { ok: false, error: 'run 缺少 remoteId。' }
          if (typeof input.baseUrl !== 'string' || input.baseUrl === '') return { ok: false, error: 'run 缺少 baseUrl。' }
          const history = await getComfyHistory(input.baseUrl, run.remoteId, { allowRemote: input.allowRemote === true })
          const summary = summarizeComfyHistory(history)
          if (summary.status !== 'succeeded') {
            updateRun(read.manifest, run.id, { status: summary.status, logs: summary.logs, error: summary.error })
            writeWorkbench(projectDir, read.manifest)
            return { ok: false, error: 'ComfyUI 尚未成功完成：' + summary.status, run }
          }
          const outputDir = typeof input.outputDir === 'string' && input.outputDir !== '' ? input.outputDir : outputDirFor(projectDir, run.id)
          const collected = await collectComfyOutputs({
            baseUrl: input.baseUrl,
            history,
            outputDir,
            runId: run.id,
            allowRemote: input.allowRemote === true,
          })
          const artifacts = []
          const warnings = collected.warnings.slice()
          for (const file of collected.files) {
            const created = createArtifact(read.manifest, {
              title: file.filename,
              paths: [file.path],
              kind: extensionKind(file.filename),
              source: 'run',
              runId: run.id,
              status: 'candidate',
              tags: ['comfyui'],
              lineage: {
                engine: 'comfyui',
                prompt: typeof input.prompt === 'string' ? input.prompt : '',
                seed: input.seed,
                model: input.model,
                workflowHash: typeof input.workflowHash === 'string' ? input.workflowHash : '',
              },
            }, projectDir)
            if (created.ok === true) artifacts.push(created.artifact)
            else warnings.push(created.error)
          }
          const updated = updateRun(read.manifest, run.id, { status: 'succeeded', logs: summary.logs, error: '' })
          const written = writeWorkbench(projectDir, read.manifest)
          const result = { ok: true, run: updated.run, artifacts, warnings, path: written.path }
          if (artifacts.length > 0) {
            result.next = {
              tool: 'present',
              args: { files: artifacts.flatMap((artifact) => artifact.files.map((file) => ({ path: file.path }))) },
              why: '用官方交付卡预览回收的产物',
            }
          }
          return result
        }
        if (action === 'cancel') {
          if (typeof options.id !== 'string') return { ok: false, error: 'cancel 需要 id。' }
          const run = getRun(read.manifest, options.id)
          if (run === undefined) return { ok: false, error: '未知 run：' + options.id }
          const input = run.input !== null && typeof run.input === 'object' ? run.input : {}
          if (run.engine !== 'comfyui') return { ok: false, error: '当前只支持 comfyui 的 cancel。' }
          if (typeof run.remoteId !== 'string' || run.remoteId === '') return { ok: false, error: 'run 缺少 remoteId。' }
          if (typeof input.baseUrl !== 'string' || input.baseUrl === '') return { ok: false, error: 'run 缺少 baseUrl。' }
          const result = await cancelComfyRun(input.baseUrl, run.remoteId, { allowRemote: input.allowRemote === true })
          const updated = updateRun(read.manifest, run.id, result.cancelled
            ? { status: 'cancelled' }
            : { status: 'failed', error: result.errors.join('；') })
          const written = writeWorkbench(projectDir, read.manifest)
          const output = { ok: result.cancelled, cancelled: result.cancelled, errors: result.errors, run: updated.run, path: written.path }
          if (result.mode !== undefined) output.mode = result.mode
          return output
        }
        if (action === 'retry') {
          if (typeof options.id !== 'string') return { ok: false, error: 'retry 需要 id。' }
          const source = getRun(read.manifest, options.id)
          if (source === undefined) return { ok: false, error: '未知 run：' + options.id }
          const input = source.input !== null && typeof source.input === 'object' ? source.input : {}
          if (source.engine !== 'comfyui' || input.workflow === undefined) return { ok: false, error: '该 run 没有保存可重试的 ComfyUI workflow。' }
          const baseUrl = normalizeComfyBaseUrl(input.baseUrl || options.baseUrl, input.allowRemote === true)
          const risk = classifyRunRisk({ engine: 'comfyui', baseUrl })
          const allowed = assertRunAllowed(projectDir, risk)
          if (allowed.ok !== true) return { ok: false, error: allowed.error, risk }
          const created = createRun(read.manifest, { engine: 'comfyui', label: (source.label || 'ComfyUI run') + ' · retry', status: 'queued', input: { ...input, baseUrl } })
          writeRunLock(projectDir, created.run.id, buildRunLock({ workflow: input.workflow, environment: { comfyBaseUrl: baseUrl } }))
          try {
            const submitted = await submitComfyRun({ projectDir, baseUrl, workflow: input.workflow, overrides: input.overrides, params: input.params, allowRemote: input.allowRemote === true })
            const updated = updateRun(read.manifest, created.run.id, { status: 'running', remoteId: submitted.promptId, input: { ...input, baseUrl, promptId: submitted.promptId, workflowHash: submitted.hash, outputDir: outputDirFor(projectDir, created.run.id), allowRemote: input.allowRemote === true } })
            const written = writeWorkbench(projectDir, read.manifest)
            return { ok: true, run: updated.run, promptId: submitted.promptId, path: written.path, next: { tool: 'design_run', args: { action: 'status', id: created.run.id }, why: '轮询重试运行' } }
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error)
            const failed = updateRun(read.manifest, created.run.id, { status: 'failed', error: message })
            writeWorkbench(projectDir, read.manifest)
            return { ok: false, error: message, run: failed.run }
          }
        }
        return { ok: false, error: '未知 action：' + action }
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) }
      }
    },
  }
}

// --------------------------------------------------------------------- routes

function sendJson(response, statusCode, value) {
  if (response.headersSent) {
    response.end()
    return
  }
  response.statusCode = statusCode
  response.setHeader('content-type', 'application/json; charset=utf-8')
  response.setHeader('cache-control', 'no-store')
  response.setHeader('x-content-type-options', 'nosniff')
  response.end(JSON.stringify(value))
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let settled = false
    request.on('data', (chunk) => {
      if (settled) return
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        settled = true
        const error = new Error('请求体超过 16 KiB 上限')
        error.statusCode = 413
        reject(error)
        // Keep the socket alive so the 413 response can be written; do not buffer.
        request.resume()
        return
      }
      chunks.push(chunk)
    })
    request.on('end', () => {
      if (settled) return
      const raw = Buffer.concat(chunks).toString('utf8')
      if (raw.trim() === '') {
        resolve({})
        return
      }
      try {
        const parsed = JSON.parse(raw)
        resolve(parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {})
      } catch (error) {
        settled = true
        reject(error)
      }
    })
    request.on('error', (error) => {
      if (settled) return
      settled = true
      reject(error)
    })
  })
}

function catalogPayload() {
  return {
    ok: true,
    version: CATALOG_VERSION,
    note: CATALOG_NOTE,
    generatedAt: new Date().toISOString(),
    stats: catalogStats(),
    facets: listFacets(),
    slots: SLOTS,
    slotGroups: SLOT_GROUPS,
    frameworks: FRAMEWORK_LABELS,
    roles: ROLE_LABELS,
    formatLabels: FORMAT_LABELS,
    formats: FORMATS,
    namings: NAMINGS,
    systems: listSystems(),
    engines: listEngines(),
  }
}

function projectFromRequest(request, defaultProjectDir) {
  try {
    const url = new URL(String(request?.url ?? '/'), 'http://design-hub.local')
    const value = url.searchParams.get('project')
    if (typeof value === 'string' && value.trim() !== '') return value.trim()
  } catch (error) { /* use default */ }
  return defaultProjectDir
}

function publicArtifact(artifact) {
  return {
    id: artifact.id,
    title: artifact.title,
    kind: artifact.kind,
    status: artifact.status,
    tags: Array.isArray(artifact.tags) ? artifact.tags : [],
    notes: artifact.notes || '',
    runId: artifact.runId || '',
    lineage: artifact.lineage || {},
    design: artifact.design || {},
    print: artifact.print || {},
    model3d: artifact.model3d || {},
    video: artifact.video || {},
    annotations: Array.isArray(artifact.annotations) ? artifact.annotations : [],
    version: artifact.version || 1,
    createdAt: artifact.createdAt || '',
    updatedAt: artifact.updatedAt || '',
    files: (Array.isArray(artifact.files) ? artifact.files : []).map((file, index) => ({
      index,
      mime: file.mime || '',
      width: file.width || 0,
      height: file.height || 0,
      bytes: file.bytes || 0,
      exists: file.exists !== false,
      relativePath: file.relativePath || '',
      previewPath: file.relativePath || '',
    })),
  }
}

function workbenchPayload(projectDir) {
  const read = readWorkbench(projectDir)
  return {
    ok: true,
    project: projectDir,
    exists: read.exists,
    updatedAt: read.manifest.updatedAt || '',
    artifacts: read.manifest.artifacts.map(publicArtifact),
    runs: read.manifest.runs.map((run) => ({
      id: run.id,
      engine: run.engine,
      label: run.label,
      status: run.status,
      remoteId: run.remoteId || '',
      outputs: Array.isArray(run.outputs) ? run.outputs : [],
      startedAt: run.startedAt || '',
      endedAt: run.endedAt || '',
      error: run.error || '',
    })),
  }
}

function sameOriginProblem(request) {
  const origin = request.headers?.origin
  if (origin !== undefined && String(origin) !== '') {
    let originHost = ''
    try {
      originHost = new URL(String(origin)).host
    } catch (error) {
      originHost = ''
    }
    const requestHost = String(request.headers?.host ?? '')
    if (originHost === '' || requestHost === '' || originHost !== requestHost) return '拒绝跨源请求（Origin 与 Host 不匹配）'
  }
  const site = request.headers?.['sec-fetch-site']
  if (site !== undefined && String(site) !== 'same-origin' && String(site) !== 'none') return '拒绝跨站请求（Sec-Fetch-Site）'
  return ''
}

function serveWorkbenchFile(response, file, method, cacheControl) {
  let stat
  try {
    stat = statSync(file.path)
  } catch (error) {
    sendJson(response, 404, { ok: false, error: '文件不存在。' })
    return
  }
  if (!stat.isFile()) {
    sendJson(response, 404, { ok: false, error: '不是普通文件。' })
    return
  }
  response.statusCode = 200
  response.setHeader('content-type', file.mime || 'application/octet-stream')
  response.setHeader('content-length', String(stat.size))
  response.setHeader('cache-control', cacheControl)
  response.setHeader('x-content-type-options', 'nosniff')
  response.setHeader('content-disposition', 'inline')
  if (method === 'HEAD') {
    response.end()
    return
  }
  const stream = createReadStream(file.path)
  stream.on('error', function () {
    try { response.destroy() } catch (error) { /* ignore */ }
  })
  stream.pipe(response)
}

/** Render a tool result into the same markdown/text an in-DSH model sees; MCP requests it with ?render=1. */
function renderToolResult(definition, args, result) {
  try {
    const render = definition !== null && definition !== undefined && definition.output !== undefined ? definition.output.render : undefined
    if (typeof render === 'function') {
      const blocks = render(args, result)
      if (typeof blocks === 'string') return blocks
      if (Array.isArray(blocks)) {
        const text = blocks.map((block) => typeof block === 'string' ? block : (block !== null && block !== undefined && typeof block.text === 'string' ? block.text : '')).filter((entry) => entry !== '').join('\n\n')
        if (text !== '') return text
      }
    }
  } catch (error) { /* fall back to JSON below */ }
  return JSON.stringify(result, null, 2)
}

function wantsRenderedResult(requestUrl) {
  return requestUrl !== null && requestUrl !== undefined && requestUrl.searchParams.get('render') === '1'
}

function createRouteHandler(options = {}) {
  const defaultProjectDir = typeof options.defaultProjectDir === 'string' && options.defaultProjectDir !== ''
    ? options.defaultProjectDir
    : process.cwd()
  return async function handle(request, response) {
    try {
      const method = String(request?.method ?? 'GET').toUpperCase()
      const designHub = typeof options.resolveDesignHub === 'function' ? options.resolveDesignHub() : options.designHub
      let pathname = '/'
      let requestUrl = null
      try {
        requestUrl = new URL(String(request?.url ?? '/'), 'http://design-hub.local')
        pathname = requestUrl.pathname
      } catch (error) {
        pathname = '/'
      }

      if (pathname === CLI_PATH) {
        const remote = request !== null && request !== undefined && request.socket !== null && request.socket !== undefined ? String(request.socket.remoteAddress || '') : ''
        if (remote !== '' && remote !== '127.0.0.1' && remote !== '::1' && remote !== '::ffff:127.0.0.1') {
          sendJson(response, 403, { ok: false, error: 'CLI 只接受本机连接。' })
          return
        }
        const tools = options.cliTools instanceof Map ? options.cliTools : new Map()
        if (method === 'GET') {
          sendJson(response, 200, { ok: true, version: CLI_VERSION, tools: Array.from(tools.keys()).sort() })
          return
        }
        if (method !== 'POST') { sendJson(response, 405, { ok: false, error: 'CLI 需要 GET/POST。' }); return }
        let payload
        try { payload = await readJsonBody(request) } catch (error) { sendJson(response, 400, { ok: false, error: String(error) }); return }
        const name = typeof payload.tool === 'string' ? payload.tool : ''
        const definition = tools.get(name)
        if (definition === undefined) { sendJson(response, 404, { ok: false, error: '未知工具：' + name, tools: Array.from(tools.keys()).sort() }); return }
        try {
          const args = payload.args !== null && typeof payload.args === 'object' ? payload.args : {}
          const result = await definition.execute(args)
          const body = { ok: true, tool: name, result }
          if (wantsRenderedResult(requestUrl)) body.rendered = renderToolResult(definition, args, result)
          sendJson(response, 200, JSON.parse(JSON.stringify(body)))
        } catch (error) {
          sendJson(response, 500, { ok: false, tool: name, error: String(error && error.message ? error.message : error) })
        }
        return
      }
      if (pathname === ASSETS_LINK_PATH) {
        if (method !== 'POST') { sendJson(response, 405, { ok: false, error: '资产链接需要 POST。' }); return }
        let payload
        try { payload = await readJsonBody(request) } catch (error) { sendJson(response, 400, { ok: false, error: String(error) }); return }
        const target = typeof payload.projectPath === 'string' && payload.projectPath !== '' ? payload.projectPath : defaultProjectDir
        if (payload.action === 'unlink') sendJson(response, 200, unlinkAsset({ projectPath: target, id: String(payload.id || '') }))
        else sendJson(response, 200, linkAsset({ projectPath: target, id: String(payload.id || ''), role: payload.role, localName: payload.localName }))
        return
      }
      if (pathname === ASSETS_LINK_ALL_PATH) {
        if (method !== 'POST') { sendJson(response, 405, { ok: false, error: '批量加入需要 POST。' }); return }
        let payload
        try { payload = await readJsonBody(request) } catch (error) { sendJson(response, 400, { ok: false, error: String(error) }); return }
        const target = typeof payload.projectPath === 'string' && payload.projectPath !== '' ? payload.projectPath : defaultProjectDir
        sendJson(response, 200, linkAllAssets({ projectPath: target, kind: payload.kind, status: payload.status, rights: payload.rights, role: payload.role || 'library' }))
        return
      }
      if (pathname === ASSETS_COLLECTIONS_PATH) {
        if (method === 'GET') { sendJson(response, 200, listCollections({})); return }
        if (method !== 'POST') { sendJson(response, 405, { ok: false, error: '集合接口只接受 GET/POST。' }); return }
        let payload
        try { payload = await readJsonBody(request) } catch (error) { sendJson(response, 400, { ok: false, error: String(error) }); return }
        const action = payload.action || 'create'
        if (action === 'add') sendJson(response, 200, addToCollection({ id: payload.id, assetIds: payload.assetIds, name: payload.collection || payload.name }))
        else if (action === 'remove') sendJson(response, 200, removeFromCollection({ id: payload.id, name: payload.collection || payload.name }))
        else if (action === 'update') sendJson(response, 200, updateCollection({ collection: payload.collection || payload.name, newName: payload.newName, description: payload.description }))
        else if (action === 'delete') sendJson(response, 200, deleteCollection({ collection: payload.collection || payload.name }))
        else sendJson(response, 200, createCollection({ name: payload.name, description: payload.description }))
        return
      }
      if (pathname === ASSETS_RIGHTS_PATH) {
        if (method !== 'POST') { sendJson(response, 405, { ok: false, error: '权利更新需要 POST。' }); return }
        let payload
        try { payload = await readJsonBody(request) } catch (error) { sendJson(response, 400, { ok: false, error: String(error) }); return }
        sendJson(response, 200, updateAssetRights({ id: payload.id, rights: payload.rights }))
        return
      }
      if (pathname === ASSETS_CANVAS_PATH) {
        if (method !== 'POST') { sendJson(response, 405, { ok: false, error: '加入画布需要 POST。' }); return }
        let payload
        try { payload = await readJsonBody(request) } catch (error) { sendJson(response, 400, { ok: false, error: String(error) }); return }
        const target = typeof payload.projectPath === 'string' && payload.projectPath !== '' ? payload.projectPath : defaultProjectDir
        sendJson(response, 200, addAssetsToCanvas({ projectPath: target, boardId: payload.boardId, assetIds: payload.assetIds, id: payload.id, title: payload.title }))
        return
      }
      if (pathname === ASSETS_CLEANUP_PATH) {
        if (method !== 'POST') { sendJson(response, 405, { ok: false, error: '清理需要 POST。' }); return }
        let payload
        try { payload = await readJsonBody(request) } catch (error) { sendJson(response, 400, { ok: false, error: String(error) }); return }
        sendJson(response, 200, cleanupOrphans({ dryRun: payload.dryRun !== false }))
        return
      }
      if (pathname === ASSETS_GALLERY_PATH) {
        if (method !== 'GET') { sendJson(response, 405, { ok: false, error: '画廊需要 GET。' }); return }
        sendJson(response, 200, gallery({ runId: requestUrl === null ? '' : String(requestUrl.searchParams.get('runId') || '') }))
        return
      }
      if (pathname === ASSETS_FAVORITE_PATH || pathname === ASSETS_COVER_PATH) {
        if (method !== 'POST') { sendJson(response, 405, { ok: false, error: '需要 POST。' }); return }
        let payload
        try { payload = await readJsonBody(request) } catch (error) { sendJson(response, 400, { ok: false, error: String(error) }); return }
        if (pathname === ASSETS_FAVORITE_PATH) sendJson(response, 200, setAssetFavorite({ id: payload.id, favorite: payload.favorite !== false }))
        else sendJson(response, 200, setAssetCover({ id: payload.id }))
        return
      }
      if (pathname === ASSETS_STATS_PATH) {
        if (method !== 'GET') {
          response.setHeader('allow', 'GET')
          sendJson(response, 405, { ok: false, error: '资产统计只接受 GET。' })
          return
        }
        sendJson(response, 200, libraryStats({}))
        return
      }
      if (pathname === ASSETS_GET_PATH) {
        if (method !== 'GET') {
          response.setHeader('allow', 'GET')
          sendJson(response, 405, { ok: false, error: '资产详情只接受 GET。' })
          return
        }
        const id = requestUrl === null ? '' : String(requestUrl.searchParams.get('id') ?? '')
        const value = getAsset({ id })
        sendJson(response, value.ok === true ? 200 : 404, value)
        return
      }
      if (pathname === ASSETS_THUMB_PATH) {
        if (method !== 'GET' && method !== 'HEAD') {
          response.setHeader('allow', 'GET, HEAD')
          sendJson(response, 405, { ok: false, error: '资产缩略图只接受 GET/HEAD。' })
          return
        }
        const id = requestUrl === null ? '' : String(requestUrl.searchParams.get('id') ?? '')
        const value = getAssetThumbnail({ id })
        if (value.ok !== true) { sendJson(response, 404, value); return }
        serveWorkbenchFile(response, value, method, 'private, max-age=86400')
        return
      }
      if (pathname === ASSETS_FILE_PATH) {
        if (method !== 'GET' && method !== 'HEAD') {
          response.setHeader('allow', 'GET, HEAD')
          sendJson(response, 405, { ok: false, error: '资产文件只接受 GET/HEAD。' })
          return
        }
        const id = requestUrl === null ? '' : String(requestUrl.searchParams.get('id') ?? '')
        const fileId = requestUrl === null ? '' : String(requestUrl.searchParams.get('fileId') ?? '')
        const value = getAssetFile({ id, fileId })
        if (value.ok !== true) { sendJson(response, 404, value); return }
        serveWorkbenchFile(response, value.file, method, 'private, max-age=86400')
        return
      }
      if (pathname === ASSETS_PATH) {
        if (method !== 'GET') {
          response.setHeader('allow', 'GET')
          sendJson(response, 405, { ok: false, error: '资产查询只接受 GET。' })
          return
        }
        const params = requestUrl === null ? new URLSearchParams() : requestUrl.searchParams
        const scope = params.get('scope') || 'all'
        const value = queryAssets({
          text: params.get('q') || params.get('text') || '',
          kind: params.get('kind') || '',
          status: params.get('status') || '',
          rights: params.get('rights') || '',
          tag: params.get('tag') || '',
          collection: params.get('collection') || '',
          project: params.get('project') || (scope === 'project' ? defaultProjectDir : ''),
          limit: params.get('limit') || 30,
          offset: params.get('offset') || 0,
        })
        sendJson(response, 200, value)
        return
      }
      if (pathname === PROTOTYPE_HTML_PATH) {
        if (method !== 'GET' && method !== 'HEAD') {
          response.setHeader('allow', 'GET, HEAD')
          sendJson(response, 405, { ok: false, error: '原型预览只读：GET ' + PROTOTYPE_HTML_PATH })
          return
        }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        const id = requestUrl === null ? '' : String(requestUrl.searchParams.get('id') ?? '')
        const revision = requestUrl === null ? undefined : Number(requestUrl.searchParams.get('revision'))
        const select = requestUrl !== null && requestUrl.searchParams.get('select') === '1'
        if (id === '') { sendJson(response, 400, { ok: false, error: '需要 id。' }); return }
        const rendered = prototypeHtml(projectDir, id, Number.isInteger(revision) ? revision : undefined, select)
        if (rendered.ok !== true) { sendJson(response, 404, rendered); return }
        response.writeHead(200, {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store',
          'content-security-policy': 'sandbox allow-scripts',
          'x-content-type-options': 'nosniff',
        })
        response.end(method === 'HEAD' ? '' : rendered.html)
        return
      }
      if (pathname === PROTOTYPE_SELECTION_PATH) {
        if (method === 'GET') {
          const projectDir = projectFromRequest(request, defaultProjectDir)
          const id = requestUrl === null ? '' : String(requestUrl.searchParams.get('id') ?? '')
          const sessionId = requestUrl === null ? 'default' : String(requestUrl.searchParams.get('session') ?? 'default')
          if (id === '') { sendJson(response, 400, { ok: false, error: '需要 id。' }); return }
          sendJson(response, 200, getSelection(projectDir, id, sessionId))
          return
        }
        if (method !== 'POST') {
          response.setHeader('allow', 'GET, POST')
          sendJson(response, 405, { ok: false, error: '点选接口只接受 GET/POST：' + PROTOTYPE_SELECTION_PATH })
          return
        }
        let payload
        try { payload = await readJsonBody(request) } catch (error) { sendJson(response, 400, { ok: false, error: String(error) }); return }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        const targetProject = typeof payload.projectPath === 'string' && payload.projectPath !== ''
          ? payload.projectPath
          : (typeof payload.project === 'string' && payload.project !== '' ? payload.project : projectDir)
        const sessionId = typeof payload.session === 'string' && payload.session !== '' ? payload.session : 'default'
        sendJson(response, 200, setSelection(String(targetProject), payload, sessionId))
        return
      }
      if (pathname === PROTOTYPE_PATH) {
        const projectDir = projectFromRequest(request, defaultProjectDir)
        if (method === 'GET') {
          const sessionId = requestUrl === null ? 'default' : String(requestUrl.searchParams.get('session') ?? 'default')
          sendJson(response, 200, listPrototypes(projectDir, sessionId))
          return
        }
        if (method !== 'POST') {
          response.setHeader('allow', 'GET, POST')
          sendJson(response, 405, { ok: false, error: '原型接口只接受 GET/POST：' + PROTOTYPE_PATH })
          return
        }
        let payload
        try { payload = await readJsonBody(request) } catch (error) { sendJson(response, 400, { ok: false, error: String(error) }); return }
        const applied = applyPrototype(projectDir, payload)
        sendJson(response, applied.ok === true ? 200 : 422, applied)
        return
      }
      if (pathname === WORKBENCH_PATH) {
        if (method !== 'GET' && method !== 'HEAD') {
          response.setHeader('allow', 'GET, HEAD')
          sendJson(response, 405, { ok: false, error: '工作台接口只读：GET ' + WORKBENCH_PATH })
          return
        }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        sendJson(response, 200, workbenchPayload(projectDir))
        return
      }

      if (pathname === WORKBENCH_FILE_PATH) {
        if (method !== 'GET' && method !== 'HEAD') {
          response.setHeader('allow', 'GET, HEAD')
          sendJson(response, 405, { ok: false, error: '文件接口只读：GET ' + WORKBENCH_FILE_PATH })
          return
        }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        const id = requestUrl === null ? '' : String(requestUrl.searchParams.get('id') ?? '')
        const index = requestUrl === null ? 0 : Number.parseInt(String(requestUrl.searchParams.get('index') ?? '0'), 10)
        const read = readWorkbench(projectDir)
        const artifact = getArtifact(read.manifest, id)
        if (artifact === undefined) {
          sendJson(response, 404, { ok: false, error: '未知 artifact：' + id })
          return
        }
        const file = Array.isArray(artifact.files) ? artifact.files[index] : undefined
        if (file === undefined || typeof file.path !== 'string') {
          sendJson(response, 404, { ok: false, error: 'artifact 没有这个文件。' })
          return
        }
        serveWorkbenchFile(response, file, method, 'no-store')
        return
      }

      if (pathname === WORKBENCH_THUMB_PATH) {
        if (method !== 'GET' && method !== 'HEAD') {
          response.setHeader('allow', 'GET, HEAD')
          sendJson(response, 405, { ok: false, error: '缩略图接口只读：GET ' + WORKBENCH_THUMB_PATH })
          return
        }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        const id = requestUrl === null ? '' : String(requestUrl.searchParams.get('id') ?? '')
        const index = requestUrl === null ? 0 : Number.parseInt(String(requestUrl.searchParams.get('index') ?? '0'), 10)
        const read = readWorkbench(projectDir)
        const artifact = getArtifact(read.manifest, id)
        if (artifact === undefined) {
          sendJson(response, 404, { ok: false, error: '未知 artifact：' + id })
          return
        }
        const file = Array.isArray(artifact.files) ? artifact.files[index] : undefined
        if (file === undefined || typeof file.path !== 'string') {
          sendJson(response, 404, { ok: false, error: 'artifact 没有这个文件。' })
          return
        }
        const thumb = ensureThumbnail(projectDir, artifact, index)
        if (thumb !== undefined) {
          serveWorkbenchFile(response, { path: thumb.path, mime: 'image/jpeg' }, method, 'private, max-age=86400')
          return
        }
        serveWorkbenchFile(response, file, method, 'private, max-age=3600')
        return
      }

      if (pathname === VIDEO_FRAMES_PATH) {
        if (method !== 'GET' && method !== 'HEAD') {
          response.setHeader('allow', 'GET, HEAD')
          sendJson(response, 405, { ok: false, error: '关键帧接口只读：GET ' + VIDEO_FRAMES_PATH })
          return
        }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        const id = requestUrl === null ? '' : String(requestUrl.searchParams.get('id') ?? '')
        const artifact = getArtifact(readWorkbench(projectDir).manifest, id)
        if (artifact === undefined) { sendJson(response, 404, { ok: false, error: '未知 artifact：' + id }); return }
        const file = Array.isArray(artifact.files) ? artifact.files[0] : undefined
        if (file === undefined || typeof file.path !== 'string') { sendJson(response, 404, { ok: false, error: 'artifact 没有视频文件。' }); return }
        const outputDir = resolve(projectDir, '.design-hub', 'workbench', 'video-frames', id)
        const result = extractVideoFrames(file.path, outputDir, { count: 5 })
        if (result.ok !== true) { sendJson(response, 422, result); return }
        const frameUrl = (name) => {
          const params = new URLSearchParams()
          params.set('project', projectDir)
          params.set('dir', id)
          params.set('name', name)
          return VIDEO_FRAME_PATH + '?' + params.toString()
        }
        sendJson(response, 200, {
          ok: true,
          duration: result.duration,
          blackFrames: result.blackFrames,
          frames: result.frames.map((frame) => ({ time: frame.time, url: frameUrl(frame.relativePath) })),
        })
        return
      }

      if (pathname === VIDEO_FRAME_PATH) {
        if (method !== 'GET' && method !== 'HEAD') {
          response.setHeader('allow', 'GET, HEAD')
          sendJson(response, 405, { ok: false, error: '关键帧文件接口只读：GET ' + VIDEO_FRAME_PATH })
          return
        }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        const dir = requestUrl === null ? '' : String(requestUrl.searchParams.get('dir') ?? '')
        const name = requestUrl === null ? '' : String(requestUrl.searchParams.get('name') ?? '')
        const root = resolve(projectDir, '.design-hub', 'workbench', 'video-frames')
        const target = resolve(root, dir, name)
        if ((target === root || target.startsWith(root + sep) === false) || name === '') {
          sendJson(response, 403, { ok: false, error: '关键帧路径无效。' })
          return
        }
        serveWorkbenchFile(response, { path: target, mime: 'image/png' }, method, 'private, max-age=3600')
        return
      }

      if (pathname === VIDEO_SUBTITLE_QA_PATH) {
        if (method !== 'GET' && method !== 'HEAD') {
          response.setHeader('allow', 'GET, HEAD')
          sendJson(response, 405, { ok: false, error: '字幕 QA 接口只读：GET ' + VIDEO_SUBTITLE_QA_PATH })
          return
        }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        const id = requestUrl === null ? '' : String(requestUrl.searchParams.get('id') ?? '')
        const trackIndex = requestUrl === null ? 0 : Number.parseInt(String(requestUrl.searchParams.get('trackIndex') ?? '0'), 10)
        const artifact = getArtifact(readWorkbench(projectDir).manifest, id)
        if (artifact === undefined) { sendJson(response, 404, { ok: false, error: '未知 artifact：' + id }); return }
        const file = Array.isArray(artifact.files) ? artifact.files[0] : undefined
        if (file === undefined || typeof file.path !== 'string') { sendJson(response, 404, { ok: false, error: 'artifact 没有视频文件。' }); return }
        const extracted = extractSubtitles(file.path, resolve(projectDir, '.design-hub', 'workbench', 'video-subtitles', id), { trackIndex })
        if (extracted.ok !== true) { sendJson(response, 422, extracted); return }
        const qa = qaSubtitles(extracted.content, {
          maxLineChars: requestUrl === null ? undefined : Number(requestUrl.searchParams.get('maxLineChars')) || undefined,
          maxCps: requestUrl === null ? undefined : Number(requestUrl.searchParams.get('maxCps')) || undefined,
        })
        const qaResult = Object.assign({ subtitlePath: extracted.path, track: extracted.track, tracks: extracted.tracks }, qa)
        if (requestUrl !== null && requestUrl.searchParams.get('register') === '1') {
          const registered = registerVideoReport(designHub, projectDir, 'subtitle-qa', file.path, qaResult, [extracted.path], { parentId: requestUrl === null ? '' : String(requestUrl.searchParams.get('parent') || '') })
          if (registered.artifact !== undefined) qaResult.artifact = registered.artifact
          if (registered.board !== undefined) qaResult.autoBoard = registered.board
          if (registered.error !== undefined) qaResult.registrationError = registered.error
        }
        sendJson(response, 200, qaResult)
        return
      }

      if (pathname === VIDEO_BATCH_PREFLIGHT_PATH) {
        if (method !== 'GET' && method !== 'HEAD') {
          response.setHeader('allow', 'GET, HEAD')
          sendJson(response, 405, { ok: false, error: '批量预检接口只读：GET ' + VIDEO_BATCH_PREFLIGHT_PATH })
          return
        }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        const id = requestUrl === null ? '' : String(requestUrl.searchParams.get('id') ?? '')
        const artifact = getArtifact(readWorkbench(projectDir).manifest, id)
        if (artifact === undefined) { sendJson(response, 404, { ok: false, error: '未知 artifact：' + id }); return }
        const file = Array.isArray(artifact.files) ? artifact.files[0] : undefined
        if (file === undefined || typeof file.path !== 'string') { sendJson(response, 404, { ok: false, error: 'artifact 没有视频文件。' }); return }
        const inspected = inspectVideo(file.path)
        if (inspected.ok !== true) { sendJson(response, 422, inspected); return }
        const probe = probeVideoStreams(file.path)
        if (probe.ok === true) {
          inspected.video.captions = probe.subtitles.length > 0
          inspected.video.subtitleTracks = probe.subtitles
          if (!inspected.video.audioChannels && probe.audio.length > 0) inspected.video.audioChannels = probe.audio[0].channels
        }
        const formatIds = requestUrl === null ? [] : String(requestUrl.searchParams.get('formatIds') || '').split(',').map((entry) => entry.trim()).filter(Boolean)
        const batchResult = batchPreflightVideo(inspected.video, { formatIds: formatIds.length > 0 ? formatIds : undefined })
        if (requestUrl !== null && requestUrl.searchParams.get('register') === '1') {
          const registered = registerVideoReport(designHub, projectDir, 'batch-preflight', file.path, batchResult, [], { parentId: requestUrl === null ? '' : String(requestUrl.searchParams.get('parent') || '') })
          if (registered.artifact !== undefined) batchResult.artifact = registered.artifact
          if (registered.board !== undefined) batchResult.autoBoard = registered.board
          if (registered.error !== undefined) batchResult.registrationError = registered.error
        }
        sendJson(response, 200, batchResult)
        return
      }

      if (pathname === VIDEO_REPORTS_PATH) {
        if (method !== 'GET' && method !== 'HEAD') {
          response.setHeader('allow', 'GET, HEAD')
          sendJson(response, 405, { ok: false, error: '报告谱系接口只读：GET ' + VIDEO_REPORTS_PATH })
          return
        }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        const id = requestUrl === null ? '' : String(requestUrl.searchParams.get('id') ?? '')
        let target = requestUrl === null ? '' : String(requestUrl.searchParams.get('target') ?? '')
        if (target === '' && id !== '') {
          const artifact = getArtifact(readWorkbench(projectDir).manifest, id)
          const file = artifact === undefined ? undefined : (Array.isArray(artifact.files) ? artifact.files[0] : undefined)
          if (file !== undefined && typeof file.path === 'string') target = file.path
        }
        if (target === '') { sendJson(response, 400, { ok: false, error: '需要 target 或视频 artifact id。' }); return }
        sendJson(response, 200, listVideoReportHistory(designHub, projectDir, target))
        return
      }

      if (pathname === VIDEO_REPORTS_COMPARE_PATH) {
        if (method !== 'GET' && method !== 'HEAD') {
          response.setHeader('allow', 'GET, HEAD')
          sendJson(response, 405, { ok: false, error: '报告对比接口只读：GET ' + VIDEO_REPORTS_COMPARE_PATH })
          return
        }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        const before = requestUrl === null ? '' : String(requestUrl.searchParams.get('before') ?? '')
        const after = requestUrl === null ? '' : String(requestUrl.searchParams.get('after') ?? '')
        if (before === '' || after === '') { sendJson(response, 400, { ok: false, error: '需要 before/after 报告 id。' }); return }
        sendJson(response, 200, compareVideoReports(designHub, projectDir, before, after))
        return
      }

      if (pathname === VIDEO_LINEAGE_BOARD_PATH) {
        if (method !== 'GET' && method !== 'HEAD') {
          response.setHeader('allow', 'GET, HEAD')
          sendJson(response, 405, { ok: false, error: '谱系画布接口只读：GET ' + VIDEO_LINEAGE_BOARD_PATH })
          return
        }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        const id = requestUrl === null ? '' : String(requestUrl.searchParams.get('id') ?? '')
        const artifact = getArtifact(readWorkbench(projectDir).manifest, id)
        const file = artifact === undefined ? undefined : (Array.isArray(artifact.files) ? artifact.files[0] : undefined)
        if (file === undefined || typeof file.path !== 'string') { sendJson(response, 404, { ok: false, error: '视频 artifact 没有文件。' }); return }
        sendJson(response, 200, buildVideoLineageBoard(designHub, projectDir, file.path, id))
        return
      }

      if (pathname === VIDEO_MERGE_PREVIEW_PATH) {
        if (method !== 'GET' && method !== 'HEAD') {
          response.setHeader('allow', 'GET, HEAD')
          sendJson(response, 405, { ok: false, error: '谱系合并预览接口只读：GET ' + VIDEO_MERGE_PREVIEW_PATH })
          return
        }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        const id = requestUrl === null ? '' : String(requestUrl.searchParams.get('id') ?? '')
        const artifact = getArtifact(readWorkbench(projectDir).manifest, id)
        const file = artifact === undefined ? undefined : (Array.isArray(artifact.files) ? artifact.files[0] : undefined)
        if (file === undefined || typeof file.path !== 'string') { sendJson(response, 404, { ok: false, error: '视频 artifact 没有文件。' }); return }
        sendJson(response, 200, previewVideoLineageMerge(designHub, projectDir, file.path))
        return
      }

      if (pathname === VIDEO_MERGE_LINEAGE_PATH) {
        if (method !== 'GET' && method !== 'HEAD') {
          response.setHeader('allow', 'GET, HEAD')
          sendJson(response, 405, { ok: false, error: '谱系合并接口只读：GET ' + VIDEO_MERGE_LINEAGE_PATH })
          return
        }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        const id = requestUrl === null ? '' : String(requestUrl.searchParams.get('id') ?? '')
        const artifact = getArtifact(readWorkbench(projectDir).manifest, id)
        const file = artifact === undefined ? undefined : (Array.isArray(artifact.files) ? artifact.files[0] : undefined)
        if (file === undefined || typeof file.path !== 'string') { sendJson(response, 404, { ok: false, error: '视频 artifact 没有文件。' }); return }
        sendJson(response, 200, mergeVideoLineageBoards(designHub, projectDir, file.path))
        return
      }

      if (pathname === CANVAS_ARCHIVES_PATH) {
        if (method !== 'GET' && method !== 'HEAD') {
          response.setHeader('allow', 'GET, HEAD')
          sendJson(response, 405, { ok: false, error: '归档列表接口只读：GET ' + CANVAS_ARCHIVES_PATH })
          return
        }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        sendJson(response, 200, listArchivedBoards(projectDir))
        return
      }

      if (pathname === CANVAS_ARCHIVE_RESTORE_PATH) {
        if (method !== 'POST') { sendJson(response, 405, { ok: false, error: '恢复归档需要 POST。' }); return }
        let payload
        try { payload = await readJsonBody(request) } catch (error) { sendJson(response, 400, { ok: false, error: String(error && error.message ? error.message : error) }); return }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        sendJson(response, 200, restoreArchivedBoard(projectDir, payload && payload.id))
        return
      }

      if (pathname === CANVAS_ARCHIVE_PURGE_PATH) {
        if (method !== 'POST') { sendJson(response, 405, { ok: false, error: '清理归档需要 POST。' }); return }
        let payload
        try { payload = await readJsonBody(request) } catch (error) { sendJson(response, 400, { ok: false, error: String(error && error.message ? error.message : error) }); return }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        sendJson(response, 200, purgeArchivedBoards(projectDir, payload || {}))
        return
      }

      if (pathname === UNITY_INSPECT_PATH || pathname === UNITY_PREFLIGHT_PATH) {
        if (method !== 'GET' && method !== 'HEAD') {
          sendJson(response, 405, { ok: false, error: 'Unity 只读接口：GET' })
          return
        }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        const root = findUnityRoot(projectDir, requestUrl === null ? '' : String(requestUrl.searchParams.get('path') ?? ''))
        if (root === undefined) { sendJson(response, 404, { ok: false, error: '未找到 Unity 项目。' }); return }
        sendJson(response, 200, pathname === UNITY_INSPECT_PATH ? inspectUnityProject(root) : preflightUnityProject(root))
        return
      }

      if (pathname === UNITY_GENERATE_PATH) {
        if (method !== 'POST') { sendJson(response, 405, { ok: false, error: 'Unity 生成接口需要 POST。' }); return }
        let payload
        try { payload = await readJsonBody(request) } catch (error) { sendJson(response, 400, { ok: false, error: String(error && error.message ? error.message : error) }); return }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        const root = findUnityRoot(projectDir, payload && typeof payload.path === 'string' ? payload.path : '')
        if (root === undefined) { sendJson(response, 404, { ok: false, error: '未找到 Unity 项目。' }); return }
        const generated = generateUnityUi(payload || {})
        if (generated.ok !== true) { sendJson(response, 422, generated); return }
        if (payload.write !== false) {
          const written = writeUnityUi(root, generated)
          if (written.ok !== true) { sendJson(response, 422, written); return }
          generated.files = written
        }
        sendJson(response, 200, generated)
        return
      }

      if (pathname === REGISTRY_PENDING_PATH) {
        if (method !== 'GET' && method !== 'HEAD') { sendJson(response, 405, { ok: false, error: 'pending 接口只读：GET' }); return }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        const registry = loadPluginRegistry(projectDir)
        const pending = registry.filter((entry) => entry.installed !== false && entry.status === 'pending')
        sendJson(response, 200, { ok: true, plugins: pending, pending: pending.map((entry) => entry.id), counts: { pending: pending.length } })
        return
      }

      if (pathname === REGISTRY_APPROVE_PATH || pathname === REGISTRY_REJECT_PATH || pathname === REGISTRY_EDIT_PATH) {
        if (method !== 'POST') { sendJson(response, 405, { ok: false, error: '审批接口需要 POST。' }); return }
        let payload
        try { payload = await readJsonBody(request) } catch (error) { sendJson(response, 400, { ok: false, error: String(error && error.message ? error.message : error) }); return }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        const registry = loadPluginRegistry(projectDir).map((entry) => Object.assign({}, entry))
        const entry = registry.find((record) => record.id === payload.id)
        if (entry === undefined) { sendJson(response, 404, { ok: false, error: '未知插件：' + String(payload.id) }); return }
        const patch = payload.patch !== null && typeof payload.patch === 'object' ? payload.patch : {}
        for (const key of ['layer', 'role', 'domain', 'name', 'capabilities', 'tools', 'skills', 'associations', 'notes']) {
          if (patch[key] !== undefined) entry[key] = patch[key]
        }
        if (pathname === REGISTRY_APPROVE_PATH) { entry.status = 'approved'; entry.installed = true; delete entry.discovered }
        else if (pathname === REGISTRY_REJECT_PATH) { entry.status = 'rejected'; entry.rejectReason = typeof patch.reason === 'string' ? patch.reason : '' }
        const saved = savePluginRegistry(projectDir, registry, { pending: registry.filter((record) => record.status === 'pending').map((record) => record.id) })
        const board = syncPluginBoard(designHub, projectDir, registry, 'Plugin Capability Map')
        sendJson(response, 200, { ok: true, plugin: entry, path: saved.path, board: board.ok === true ? board : undefined, pending: registry.filter((record) => record.status === 'pending').map((record) => record.id) })
        return
      }

      if (pathname === MODEL_GEOMETRY_PATH) {
        if (method !== 'GET') {
          response.setHeader('allow', 'GET')
          sendJson(response, 405, { ok: false, error: '3D 几何接口只读：GET ' + MODEL_GEOMETRY_PATH })
          return
        }
        const projectDir = projectFromRequest(request, defaultProjectDir)
        const id = requestUrl === null ? '' : String(requestUrl.searchParams.get('id') ?? '')
        const read = readWorkbench(projectDir)
        const artifact = getArtifact(read.manifest, id)
        if (artifact === undefined) {
          sendJson(response, 404, { ok: false, error: '未知 artifact：' + id })
          return
        }
        const file = Array.isArray(artifact.files) ? artifact.files[0] : undefined
        if (file === undefined || typeof file.path !== 'string') {
          sendJson(response, 404, { ok: false, error: 'artifact 没有模型文件。' })
          return
        }
        const loaded = loadModelGeometry(file.path)
        if (loaded.ok !== true) {
          sendJson(response, 422, loaded)
          return
        }
        const geometry = loaded.geometry
        const cap = 15000
        const step = Math.max(1, Math.ceil(geometry.triangles.length / cap))
        const vertexMap = new Map()
        const vertices = []
        const indices = []
        for (let index = 0; index < geometry.triangles.length; index += step) {
          const triangle = geometry.triangles[index]
          for (const vertexIndex of triangle) {
            let mapped = vertexMap.get(vertexIndex)
            if (mapped === undefined) {
              mapped = vertices.length / 3
              vertexMap.set(vertexIndex, mapped)
              const point = geometry.vertices[vertexIndex]
              vertices.push(point[0], point[1], point[2])
            }
            indices.push(mapped)
          }
        }
        const min = [Infinity, Infinity, Infinity]
        const max = [-Infinity, -Infinity, -Infinity]
        for (let index = 0; index < vertices.length; index += 3) {
          for (let axis = 0; axis < 3; axis += 1) {
            min[axis] = Math.min(min[axis], vertices[index + axis])
            max[axis] = Math.max(max[axis], vertices[index + axis])
          }
        }
        const bounds = min[0] === Infinity ? undefined : { min, max }
        const extents = bounds === undefined ? undefined : max.map((value, axis) => value - min[axis])
        const center = bounds === undefined ? undefined : max.map((value, axis) => (value + min[axis]) / 2)
        sendJson(response, 200, {
          ok: true,
          id: artifact.id,
          title: artifact.title,
          format: geometry.format,
          vertices,
          indices,
          bounds,
          extents,
          center,
          totalTriangles: geometry.triangles.length,
          triangles: indices.length / 3,
          truncated: step > 1,
        })
        return
      }

      if (pathname === WORKBENCH_ANNOTATION_PATH) {
        if (method !== 'POST') {
          response.setHeader('allow', 'POST')
          sendJson(response, 405, { ok: false, error: '批注接口只接受 POST：' + WORKBENCH_ANNOTATION_PATH })
          return
        }
        const originProblem = sameOriginProblem(request)
        if (originProblem !== '') {
          sendJson(response, 403, { ok: false, error: originProblem })
          return
        }
        const contentType = String(request.headers?.['content-type'] ?? '').toLowerCase()
        if (!contentType.startsWith('application/json')) {
          sendJson(response, 415, { ok: false, error: '批注接口要求 content-type: application/json' })
          return
        }
        let payload
        try {
          payload = await readJsonBody(request)
        } catch (error) {
          const tooLarge = error !== null && error !== undefined && error.statusCode === 413
          sendJson(response, tooLarge ? 413 : 400, { ok: false, error: tooLarge ? '请求体过大' : '请求体不是合法 JSON' })
          return
        }
        if (payload === null || typeof payload !== 'object' || typeof payload.id !== 'string') {
          sendJson(response, 400, { ok: false, error: '需要 { id, action, annotation|annotationId }。' })
          return
        }
        const projectDir = typeof payload.project === 'string' && payload.project !== '' ? payload.project : defaultProjectDir
        const read = readWorkbench(projectDir)
        const result = payload.action === 'remove'
          ? removeAnnotation(read.manifest, payload.id, payload.annotationId)
          : addAnnotation(read.manifest, payload.id, payload.annotation)
        if (result.ok !== true) {
          sendJson(response, 400, result)
          return
        }
        const written = writeWorkbench(projectDir, read.manifest)
        sendJson(response, 200, {
          ok: true,
          artifact: publicArtifact(result.artifact),
          annotation: result.annotation,
          project: projectDir,
          updatedAt: written.manifest.updatedAt,
        })
        return
      }

      if (pathname === WORKBENCH_ARTIFACT_PATH) {
        if (method !== 'POST') {
          response.setHeader('allow', 'POST')
          sendJson(response, 405, { ok: false, error: '状态接口只接受 POST：' + WORKBENCH_ARTIFACT_PATH })
          return
        }
        const originProblem = sameOriginProblem(request)
        if (originProblem !== '') {
          sendJson(response, 403, { ok: false, error: originProblem })
          return
        }
        const contentType = String(request.headers?.['content-type'] ?? '').toLowerCase()
        if (!contentType.startsWith('application/json')) {
          sendJson(response, 415, { ok: false, error: '状态接口要求 content-type: application/json' })
          return
        }
        let payload
        try {
          payload = await readJsonBody(request)
        } catch (error) {
          const tooLarge = error !== null && error !== undefined && error.statusCode === 413
          sendJson(response, tooLarge ? 413 : 400, { ok: false, error: tooLarge ? '请求体过大' : '请求体不是合法 JSON' })
          return
        }
        if (payload === null || typeof payload !== 'object' || typeof payload.id !== 'string' || !ARTIFACT_STATUSES.includes(payload.status)) {
          sendJson(response, 400, { ok: false, error: '需要 { id, status }；status 必须是合法 Artifact 状态。' })
          return
        }
        const projectDir = typeof payload.project === 'string' && payload.project !== '' ? payload.project : defaultProjectDir
        const read = readWorkbench(projectDir)
        const updated = updateArtifact(read.manifest, payload.id, { status: payload.status })
        if (updated.ok !== true) {
          sendJson(response, 404, updated)
          return
        }
        const written = writeWorkbench(projectDir, read.manifest)
        sendJson(response, 200, { ok: true, artifact: publicArtifact(updated.artifact), project: projectDir, updatedAt: written.manifest.updatedAt })
        return
      }

      if (pathname === CANVAS_PATH) {
        if (method === 'GET' || method === 'HEAD') {
          const projectDir = projectFromRequest(request, defaultProjectDir)
          const id = requestUrl === null ? '' : String(requestUrl.searchParams.get('id') ?? '')
          if (id !== '') {
            const found = readBoard(projectDir, id)
            if (found.board === undefined) {
              sendJson(response, 404, { ok: false, error: '未知画布：' + id })
              return
            }
            sendJson(response, 200, { ok: true, board: found.board })
            return
          }
          const latest = latestBoard(projectDir)
          sendJson(response, 200, {
            ok: true,
            board: latest.board === undefined ? null : latest.board,
            boards: latest.boards.map((board) => ({
              id: board.id,
              title: board.title,
              nodes: board.nodes.length,
              edges: board.edges.length,
              updatedAt: board.updatedAt,
            })),
          })
          return
        }
        if (method !== 'POST') {
          response.setHeader('allow', 'GET, HEAD, POST')
          sendJson(response, 405, { ok: false, error: '画布接口只接受 GET/HEAD/POST：' + CANVAS_PATH })
          return
        }
        const originProblem = sameOriginProblem(request)
        if (originProblem !== '') {
          sendJson(response, 403, { ok: false, error: originProblem })
          return
        }
        const contentType = String(request.headers?.['content-type'] ?? '').toLowerCase()
        if (!contentType.startsWith('application/json')) {
          sendJson(response, 415, { ok: false, error: '画布接口要求 content-type: application/json' })
          return
        }
        let payload
        try {
          payload = await readJsonBody(request)
        } catch (error) {
          const tooLarge = error !== null && error !== undefined && error.statusCode === 413
          sendJson(response, tooLarge ? 413 : 400, { ok: false, error: tooLarge ? '请求体过大' : '请求体不是合法 JSON' })
          return
        }
        if (payload === null || typeof payload !== 'object') {
          sendJson(response, 400, { ok: false, error: '画布请求体必须是 JSON 对象。' })
          return
        }
        const projectDir = typeof payload.project === 'string' && payload.project !== '' ? payload.project : defaultProjectDir
        const action = typeof payload.action === 'string' ? payload.action : 'save'
        if (action === 'save') {
          if (payload.board === null || typeof payload.board !== 'object') {
            sendJson(response, 400, { ok: false, error: 'save 需要 board 对象。' })
            return
          }
          const saved = writeBoard(projectDir, payload.board)
          sendJson(response, 200, { ok: true, board: saved.board })
          return
        }
        if (action === 'create') {
          const created = createBoard(projectDir, payload, readWorkbench(projectDir).manifest.artifacts)
          sendJson(response, 200, { ok: true, board: created.board })
          return
        }
        if (action === 'addNodes') {
          if (typeof payload.id !== 'string' || payload.id === '') {
            sendJson(response, 400, { ok: false, error: 'addNodes 需要 id。' })
            return
          }
          if (!Array.isArray(payload.artifactIds) || payload.artifactIds.length === 0) {
            sendJson(response, 400, { ok: false, error: 'addNodes 需要 artifactIds。' })
            return
          }
          const found = readBoard(projectDir, payload.id)
          if (found.board === undefined) {
            sendJson(response, 404, { ok: false, error: '未知画布：' + payload.id })
            return
          }
          const withNodes = addNodes(found.board, readWorkbench(projectDir).manifest.artifacts, payload.artifactIds)
          const saved = writeBoard(projectDir, withNodes)
          sendJson(response, 200, { ok: true, board: saved.board })
          return
        }
        if (action === 'autoLayout') {
          if (typeof payload.id !== 'string') {
            sendJson(response, 400, { ok: false, error: 'autoLayout 需要 id。' })
            return
          }
          const found = readBoard(projectDir, payload.id)
          if (found.board === undefined) {
            sendJson(response, 404, { ok: false, error: '未知画布：' + payload.id })
            return
          }
          const laidOut = autoLayout(
            payload.board !== null && typeof payload.board === 'object' ? writeBoard(projectDir, payload.board).board : found.board,
            readWorkbench(projectDir).manifest.artifacts,
            { groupBy: payload.groupBy, layout: payload.layout },
          )
          const saved = writeBoard(projectDir, laidOut)
          sendJson(response, 200, { ok: true, board: saved.board })
          return
        }
        if (action === 'buildCatalog') {
          const nodes = SYSTEMS.map((entry) => ({
            id: 'sys-' + entry.id,
            kind: 'system',
            refId: entry.id,
            label: entry.name,
            w: CANVAS_NODE_WIDTH,
            h: CANVAS_NODE_HEIGHT,
          })).concat(ENGINES.map((entry) => ({
            id: 'eng-' + entry.id,
            kind: 'engine',
            refId: entry.id,
            label: entry.name,
            w: CANVAS_NODE_WIDTH,
            h: CANVAS_NODE_HEIGHT,
          })))
          const edges = []
          const engineSet = new Set(ENGINES.map((entry) => entry.id))
          for (const system of SYSTEMS) {
            for (const engineId of system.engines || []) {
              if (engineSet.has(engineId)) edges.push({ from: 'sys-' + system.id, to: 'eng-' + engineId, kind: 'manual' })
            }
          }
          const created = createBoard(projectDir, {
            title: typeof payload.title === 'string' ? payload.title : '设计系统图谱',
            nodes,
            edges,
          }, readWorkbench(projectDir).manifest.artifacts)
          const laidOut = autoLayout(created.board, readWorkbench(projectDir).manifest.artifacts, { layout: 'architecture' })
          const saved = writeBoard(projectDir, laidOut)
          sendJson(response, 200, { ok: true, board: saved.board })
          return
        }
        sendJson(response, 400, { ok: false, error: '未知 action：' + action })
        return
      }

      if (pathname === MOBILE_PATH) {
        if (method !== 'GET' && method !== 'HEAD') {
          response.setHeader('allow', 'GET, HEAD')
          sendJson(response, 405, { ok: false, error: '移动规范接口只读：GET ' + MOBILE_PATH })
          return
        }
        const platformId = requestUrl === null ? '' : String(requestUrl.searchParams.get('platformId') ?? '')
        const templateId = requestUrl === null ? '' : String(requestUrl.searchParams.get('templateId') ?? '')
        const result = templateId !== ''
          ? runMobile({ action: 'template', platformId, templateId })
          : platformId !== ''
            ? runMobile({ action: 'profile', platformId })
            : runMobile({ action: 'list' })
        sendJson(response, result.ok === true ? 200 : 404, result)
        return
      }

      if (pathname === CATALOG_PATH) {
        if (method !== 'GET' && method !== 'HEAD') {
          response.setHeader('allow', 'GET, HEAD')
          sendJson(response, 405, { ok: false, error: '目录接口只读：GET ' + CATALOG_PATH })
          return
        }
        sendJson(response, 200, catalogPayload())
        return
      }

      if (pathname === BRIDGE_PATH) {
        if (method !== 'POST') {
          response.setHeader('allow', 'POST')
          sendJson(response, 405, { ok: false, error: '桥接接口只接受 POST：' + BRIDGE_PATH })
          return
        }
        const origin = request.headers?.origin
        if (origin !== undefined && String(origin) !== '') {
          let originHost = ''
          try {
            originHost = new URL(String(origin)).host
          } catch (error) {
            originHost = ''
          }
          const requestHost = String(request.headers?.host ?? '')
          if (originHost === '' || requestHost === '' || originHost !== requestHost) {
            sendJson(response, 403, { ok: false, error: '拒绝跨源请求（Origin 与 Host 不匹配）' })
            return
          }
        }
        const site = request.headers?.['sec-fetch-site']
        if (site !== undefined && String(site) !== 'same-origin' && String(site) !== 'none') {
          sendJson(response, 403, { ok: false, error: '拒绝跨站请求（Sec-Fetch-Site）' })
          return
        }
        const contentType = String(request.headers?.['content-type'] ?? '').toLowerCase()
        if (!contentType.startsWith('application/json')) {
          sendJson(response, 415, { ok: false, error: '桥接接口要求 content-type: application/json' })
          return
        }
        let payload
        try {
          payload = await readJsonBody(request)
        } catch (error) {
          const tooLarge = error !== null && error !== undefined && error.statusCode === 413
          const message = error instanceof Error ? error.message : String(error)
          sendJson(response, tooLarge ? 413 : 400, {
            ok: false,
            error: tooLarge ? message : '请求体不是合法 JSON：' + message,
          })
          return
        }
        const result = buildBridge(payload)
        sendJson(response, result.ok === true ? 200 : 400, result)
        return
      }

      sendJson(response, 404, { ok: false, error: '没有这条路由：' + pathname })
    } catch (error) {
      sendJson(response, 500, {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }
}

// ---------------------------------------------------------------------- apply

function warn(ctx, message, error) {
  const text = '[design-hub] ' + message
  try {
    if (ctx !== null && ctx !== undefined && ctx.logger !== undefined && typeof ctx.logger.warn === 'function') {
      ctx.logger.warn(text, error)
      return
    }
  } catch (cause) { /* logger may be unavailable */ }
  try {
    if (typeof console !== 'undefined' && typeof console.warn === 'function') console.warn(text, error)
  } catch (cause) { /* ignore */ }
}

function startCliServer(ctx, cliTools, warn) {
  if (!(cliTools instanceof Map) || cliTools.size === 0) return
  ctx.effect(() => {
    const server = createServer(async (request, response) => {
      try {
        const remote = String(request.socket?.remoteAddress || '')
        if (remote !== '' && remote !== '127.0.0.1' && remote !== '::1' && remote !== '::ffff:127.0.0.1') {
          sendJson(response, 403, { ok: false, error: 'CLI 只接受本机连接。' })
          return
        }
        const method = String(request.method || 'GET').toUpperCase()
        const pathname = String(request.url || '/').split('?')[0]
        if (pathname !== '/cli' && pathname !== CLI_PATH) { sendJson(response, 404, { ok: false, error: 'not found' }); return }
        if (method === 'GET') { sendJson(response, 200, { ok: true, version: CLI_VERSION, tools: Array.from(cliTools.keys()).sort() }); return }
        if (method !== 'POST') { sendJson(response, 405, { ok: false, error: 'CLI 需要 GET/POST。' }); return }
        let payload
        try { payload = await readJsonBody(request) } catch (error) { sendJson(response, 400, { ok: false, error: String(error) }); return }
        const name = typeof payload.tool === 'string' ? payload.tool : ''
        const definition = cliTools.get(name)
        if (definition === undefined) { sendJson(response, 404, { ok: false, error: '未知工具：' + name, tools: Array.from(cliTools.keys()).sort() }); return }
        let requestUrl = null
        try { requestUrl = new URL(String(request.url || '/'), 'http://design-hub.local') } catch (error) { requestUrl = null }
        const args = payload.args !== null && typeof payload.args === 'object' ? payload.args : {}
        const result = await definition.execute(args)
        const body = { ok: true, tool: name, result }
        if (wantsRenderedResult(requestUrl)) body.rendered = renderToolResult(definition, args, result)
        sendJson(response, 200, JSON.parse(JSON.stringify(body)))
      } catch (error) {
        try { sendJson(response, 500, { ok: false, error: String(error && error.message ? error.message : error) }) } catch (cause) { /* response may be closed */ }
      }
    })
    server.on('error', (error) => warn(ctx, 'CLI server error', error))
    server.listen(0, '127.0.0.1', () => {
      try {
        const address = server.address()
        const port = address !== null && typeof address === 'object' ? address.port : 0
        if (port === 0) return
        const endpointDir = join(homedir(), '.dsh', 'design-hub')
        mkdirSync(endpointDir, { recursive: true })
        writeFileSync(join(endpointDir, 'cli-endpoint.json'), JSON.stringify({ url: 'http://127.0.0.1:' + String(port), version: CLI_VERSION, updatedAt: new Date().toISOString() }, null, 2) + '\n', 'utf8')
        writeFileSync(join(endpointDir, 'design-hub.cmd'), '@echo off\r\nnode "' + join(PACKAGE_ROOT, 'bin', 'design-hub.mjs') + '" %*\r\n', 'utf8')
        writeFileSync(join(endpointDir, 'README.md'), [
          '# Design Hub CLI',
          '',
          '统一入口：',
          '',
          '```powershell',
          '& "' + join(endpointDir, 'design-hub.cmd') + '" entry',
          '```',
          '',
          '端点：' + 'http://127.0.0.1:' + String(port),
          '包目录：' + PACKAGE_ROOT,
          '完整说明：' + join(PACKAGE_ROOT, 'ENTRY.md'),
        ].join('\n') + '\n', 'utf8')
      } catch (error) {
        warn(ctx, 'CLI endpoint file failed', error)
      }
    })
    return () => { try { server.close() } catch (error) { /* ignore */ } }
  }, 'design-hub: CLI server')
}

/** The single tool factory list shared by the Host CLI bridge and MCP descriptor generation. */
async function saveAiNativePrototype(options, ctx) {
  const projectDir = resolveProjectDir(ctx, options.projectPath)
  const sessionId = resolveSessionId(ctx)
  const viewport = typeof options.viewport === 'string' && options.viewport.trim() !== '' ? options.viewport.trim() : 'desktop'
  const built = createAiNativeScaffold(options.templateId ?? options.id, viewport)
  if (built.ok !== true) return { ...built, action: 'save-prototype' }
  const audit = auditAiNative({ markup: built.html })
  const title = typeof options.title === 'string' && options.title.trim() !== '' ? options.title.trim() : built.name + ' · ' + built.viewportLabel
  const applied = applyPrototype(projectDir, { action: 'apply', title, name: options.name || built.templateId + '-' + built.viewport, html: built.html, note: options.note || ('design_ai_native save-prototype · ' + built.filename) }, sessionId)
  if (applied.ok !== true) return { ok: false, action: 'save-prototype', error: applied.error || '原型保存失败' }
  const design = applied.design || {}
  const revision = applied.revision || {}
  return {
    ok: true, action: 'save-prototype', templateId: built.templateId, patternId: built.patternId, name: built.name, viewport: built.viewport, filename: built.filename, bytes: built.bytes,
    project: projectDir, designId: design.id, revision: revision.revision, title: design.title,
    prototype: { id: design.id, name: design.name, title: design.title, currentRevision: design.currentRevision, revisions: design.revisions },
    previewUrl: '/design-hub/prototype/html?project=' + encodeURIComponent(projectDir) + '&id=' + encodeURIComponent(design.id || '') + '&revision=' + String(revision.revision || ''),
    audit: { verdict: audit.verdict, score: audit.score, errors: audit.errors, warnings: audit.warnings, findings: audit.findings.map((f) => ({ ruleId: f.ruleId, severity: f.severity, title: f.title, where: f.where, fix: f.fix })) },
    notice: built.notice,
  }
}

function aiNativeDefinition(ctx = { get: () => undefined }) {
  return {
    name: 'design_ai_native',
    description:
      'AI-native 接口设计与 AI 访问调度模块：11 条 AI-native 设计原则 + 8 个界面模式 + 16 个原创自包含交互 HTML 原型（desktop/mobile）+ AI 访问调度设计（4 层架构、10 个模式、请求信封、长任务状态机、Design Hub 参考访问策略；设计建议，不代表当前运行时已强制实施）+ 16 项验收检查表 + 19 条启发式审计规则（audit：interface 9 + scheduling 10，输出 verdict/score/findings/fix；不是安全扫描或合规认证）。verify 组合校验 = AI-native audit + 通用 design_validate（对比度/字号/4px 间距/硬编码颜色/alt/按钮/焦点/减少动效等；16 个内建模板均通过两项检查得 100 分）；可加 save:true 在 Host 内保存内建模板原型。save-prototype 在 Host 内生成并直接保存到项目原型修订库，返回 id/修订/预览 URL/自动审计摘要，避免通过 CLI/MCP HTTP 桥接传入大 HTML 触发 16KiB 请求体限制。模板目录含已拉取上游开放许可快照：OpenAI Apps SDK UI（MIT）与 MCP Apps 示例壳（Apache-2.0/MIT），以及 shadcn/ui AI Elements、Apple HIG、PAIR、HAX、AG-UI、A2A、MCP tasks 调研；原创原型本地演示，不调用真实模型、不发网络请求。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: AI_NATIVE_ACTIONS, description: '默认 list；list / principles / patterns / pattern / scheduling / templates / template / scaffold / audit / verify / save-prototype / checklist' },
        id: { type: 'string', description: 'pattern / template 的 id（如 agent-chat / ai-agent-chat / openai-apps-sdk-ui / mcp-apps-examples）；pattern 也接受模板 id' },
        templateId: { type: 'string', description: 'scaffold / save-prototype 的原创模板 id（ai-agent-chat / ai-copilot-in-context / ai-artifact-review / ai-approval-checkpoint / ai-long-running-task / ai-preferences-controls / ai-access-console / ai-agent-handoff）；audit 时与 markup 二选一，审计内建模板及其视口' },
        viewport: { type: 'string', enum: ['desktop', 'mobile'], description: 'scaffold / audit(templateId) / save-prototype 视口：desktop（默认）或 mobile' },
        category: { type: 'string', description: 'principles / patterns 分类过滤；principles 分类如 interaction / trust / control / feedback / privacy / accessibility / quality；patterns 分类如 conversation / embedded / artifact / control / async / privacy / operations / escalation' },
        query: { type: 'string', description: 'principles / patterns / templates / checklist 关键词过滤' },
        topic: { type: 'string', description: 'scheduling 可选主题过滤（如 budget / retry / queue / job / lock / context / 限流 / 长任务）' },
        group: { type: 'string', enum: ['interface', 'scheduling'], description: 'checklist 分组过滤：interface（AI-native 界面与信任）或 scheduling（AI 访问调度）' },
        markup: { type: 'string', description: 'audit：待审 HTML/JSX 片段或完整 HTML（与 templateId 二选一）；启发式关键词/结构检查，不执行 HTML/JS' },
        css: { type: 'string', description: 'audit：可选 CSS；检查 :focus-visible 与 prefers-reduced-motion（markup 内嵌 <style> 也会合并检查）' },
        schedule: { type: 'object', additionalProperties: true, description: 'audit：AI 访问调度规格对象（也接受 JSON 对象字符串）：budgets/budget、rateLimit、retry（maxAttempts、backoff、jitter、honorRetryAfter、retryable）、idempotency、queues、fairness、approval、locks、jobs、observability、circuitBreaker/fallback' },
        projectPath: { type: 'string', description: 'save-prototype：项目根目录；默认当前会话工作目录（同 design_prototype）' },
        title: { type: 'string', description: 'save-prototype：可选原型显示标题' },
        name: { type: 'string', description: 'save-prototype：可选稳定名称；默认 <templateId>-<viewport>' },
        note: { type: 'string', description: 'save-prototype：可选修订备注' },
        save: { type: 'boolean', description: 'verify：为 true 时把内建模板生成的原型直接保存到项目原型修订库（等价 save-prototype），返回 prototype 摘要；默认 false。仅 templateId + viewport 的内建模板支持保存，自定义 markup 不保存。' },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) { return [{ type: 'text', text: renderAiNativeResult(value) }] },
    },
    async execute(args) {
      const options = args !== null && typeof args === 'object' ? args : {}
      try {
        if (options.action === 'save-prototype') return await saveAiNativePrototype(options, ctx)
        if (options.action === 'verify') {
          const result = verifyAiNative(options)
          if (result.ok !== true || options.save !== true) return result
          if (typeof options.templateId !== 'string' || options.templateId.trim() === '') return { ...result, saved: false, saveError: 'save:true 仅支持 templateId + viewport 的内建模板；自定义 markup 未保存。' }
          const saved = await saveAiNativePrototype(options, ctx)
          if (saved.ok !== true) return { ...result, saved: false, saveError: saved.error || '原型保存失败' }
          return { ...result, saved: true, prototype: { designId: saved.designId, revision: saved.revision, title: saved.title, prototype: saved.prototype, previewUrl: saved.previewUrl, filename: saved.filename, bytes: saved.bytes, audit: saved.audit } }
        }
        return runAiNative(options)
      }
      catch (error) { return { ok: false, error: error instanceof Error ? error.message : String(error) } }
    },
  }
}

async function saveUserFeedbackPrototype(options, ctx) {
  const projectDir = resolveProjectDir(ctx, options.projectPath)
  const sessionId = resolveSessionId(ctx)
  const viewport = typeof options.viewport === 'string' && options.viewport.trim() !== '' ? options.viewport.trim() : 'desktop'
  const built = createUserFeedbackScaffold(options.templateId ?? options.id, viewport)
  if (built.ok !== true) return { ...built, action: 'save-prototype' }
  const audit = auditUserFeedback({ templateId: built.templateId, viewport: built.viewport })
  const title = typeof options.title === 'string' && options.title.trim() !== '' ? options.title.trim() : built.name + ' · ' + built.viewportLabel
  const applied = applyPrototype(projectDir, { action: 'apply', title, name: options.name || built.templateId + '-' + built.viewport, html: built.html, note: options.note || ('design_user_feedback save-prototype · ' + built.filename) }, sessionId)
  if (applied.ok !== true) return { ok: false, action: 'save-prototype', error: applied.error || '原型保存失败' }
  const design = applied.design || {}
  const revision = applied.revision || {}
  return {
    ok: true, action: 'save-prototype', templateId: built.templateId, patternId: built.patternId, name: built.name, viewport: built.viewport, filename: built.filename, bytes: built.bytes,
    project: projectDir, designId: design.id, revision: revision.revision, title: design.title,
    prototype: { id: design.id, name: design.name, title: design.title, currentRevision: design.currentRevision, revisions: design.revisions },
    previewUrl: '/design-hub/prototype/html?project=' + encodeURIComponent(projectDir) + '&id=' + encodeURIComponent(design.id || '') + '&revision=' + String(revision.revision || ''),
    audit: { verdict: audit.verdict, score: audit.score, errors: audit.errors, warnings: audit.warnings, findings: audit.findings.map((f) => ({ ruleId: f.ruleId, severity: f.severity, title: f.title, where: f.where, fix: f.fix })) },
    notice: built.notice,
  }
}

function userFeedbackDefinition(ctx = { get: () => undefined }) {
  return {
    name: 'design_user_feedback',
    description:
      '用户反馈与闭环设计：12 原则、12 模式（P0 7+P1 4+P2 1 全部已交付）、四态+类型文案、契约不变量、12 模板×desktop/mobile=24 原创原型、30 条审计、verify、save-prototype。只吸收契约与不变量；AI 草稿/语音反馈仅采集入口，通用语音交互另立项；P2 公共板原创不复制 AGPL 代码。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: USER_FEEDBACK_ACTIONS, description: '默认 list；可选动作见 enum' },
        id: { type: 'string', description: 'pattern/template id' },
        templateId: { type: 'string', description: '模板 id（见 templates；P0+P1+P2 共 12 个可用）' },
        viewport: { type: 'string', enum: ['desktop', 'mobile'], description: 'desktop|mobile' },
        category: { type: 'string', description: 'principles/patterns 分类' },
        phase: { type: 'string', enum: ['P0', 'P1', 'P2'], description: '阶段过滤' },
        query: { type: 'string', description: '关键词' },
        topic: { type: 'string', description: 'specs/contracts 主题（见对应返回）' },
        group: { type: 'string', description: 'checklist 分组' },
        markup: { type: 'string', description: 'HTML/JSX（与 templateId 二选一）' },
        css: { type: 'string', description: '可选 CSS' },
        projectPath: { type: 'string', description: '项目根目录' },
        title: { type: 'string', description: '原型标题' },
        name: { type: 'string', description: '稳定名称' },
        note: { type: 'string', description: '修订备注' },
        save: { type: 'boolean', description: 'verify 时 true 保存内建原型' },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) { return [{ type: 'text', text: renderUserFeedbackResult(value) }] },
    },
    async execute(args) {
      const options = args !== null && typeof args === 'object' ? args : {}
      try {
        if (options.action === 'save-prototype') return await saveUserFeedbackPrototype(options, ctx)
        if (options.action === 'verify') {
          const result = verifyUserFeedback(options)
          if (result.ok !== true || options.save !== true) return result
          if (typeof options.templateId !== 'string' || options.templateId.trim() === '') return { ...result, saved: false, saveError: 'save:true 仅支持 templateId + viewport 的内建模板；自定义 markup 未保存。' }
          const saved = await saveUserFeedbackPrototype(options, ctx)
          if (saved.ok !== true) return { ...result, saved: false, saveError: saved.error || '原型保存失败' }
          return { ...result, saved: true, prototype: { designId: saved.designId, revision: saved.revision, title: saved.title, prototype: saved.prototype, previewUrl: saved.previewUrl, filename: saved.filename, bytes: saved.bytes, audit: saved.audit } }
        }
        return runUserFeedback(options)
      } catch (error) { return { ok: false, error: error instanceof Error ? error.message : String(error) } }
    },
  }
}

function designHubToolFactories(ctx) {
  return [
    ['design_entry', () => entryDefinition()],
    ['design_catalog', () => catalogDefinition()],
    ['design_bridge', () => bridgeDefinition()],
    ['design_validate', () => validateDefinition()],
    ['design_plan', () => planDefinition()],
    ['design_recipe', () => recipeDefinition()],
    ['design_tokens', () => tokensDefinition()],
    ['design_mobile', () => mobileDefinition()],
    ['design_ai_native', () => aiNativeDefinition(ctx)],
    ['design_user_feedback', () => userFeedbackDefinition(ctx)],
    ['design_dsh', () => dshDefinition()],
    ['design_context', () => contextDefinition(ctx)],
    ['design_export', () => exportDefinition()],
    ['design_artifact', () => artifactDefinition(ctx)],
    ['design_asset', () => assetDefinition(ctx)],
    ['design_prototype', () => prototypeDefinition(ctx)],
    ['design_evidence', () => evidenceDefinition(ctx)],
    ['design_gate', () => gateDefinition(ctx)],
    ['design_graphic', () => graphicDefinition(ctx)],
    ['design_3d', () => model3dDefinition(ctx)],
    ['design_video', () => videoDefinition(ctx)],
    ['design_run', () => runDefinition(ctx)],
    ['design_board', () => boardDefinition(ctx)],
    ['design_registry', () => registryDefinition(ctx)],
  ]
}

/**
 * Build MCP tool descriptors (name / description / inputSchema) without
 * executing anything. Used by scripts/build-mcp-manifest.mjs and tests so the
 * MCP adapter can list tools without waiting for the Host to start.
 */
export function describeDesignHubTools(ctx = { get: () => undefined }) {
  return designHubToolFactories(ctx).map(([name, factory]) => {
    const definition = factory()
    return {
      name: definition.name || name,
      description: definition.description || '',
      inputSchema: definition.parameters || { type: 'object', properties: {}, additionalProperties: false },
    }
  })
}

export function apply(ctx) {
  try {
    const service = createDesignHubService({
      resolveProject: (explicit) => resolveProjectDir(ctx, explicit),
      version: CLI_VERSION,
    })
    ctx.provide('designHub', service)
  } catch (error) {
    warn(ctx, 'designHub service registration failed', error)
  }

  // Native tool surface: register every tool from the same single factory list
  // used by the CLI bridge and MCP descriptors, so adding a tool cannot leave
  // the Host native registry out of sync with CLI/MCP again.
  for (const [name, factory] of designHubToolFactories(ctx)) {
    try {
      ctx.effect(() => ctx.tools.register(factory()), 'design-hub: tool ' + name)
    } catch (error) {
      warn(ctx, name + ' registration failed', error)
    }
  }

  // CLI surface: the same tool definitions, exposed through a local JSON-RPC
  // route. This keeps the CLI and the agent tools on one implementation.
  const cliTools = new Map()
  const cliFactories = designHubToolFactories(ctx)
  for (const [name, factory] of cliFactories) {
    try { cliTools.set(name, factory()) } catch (error) { warn(ctx, name + ' CLI registration failed', error) }
  }
  startCliServer(ctx, cliTools, warn)

  // Global runtime skills: every agent in this profile sees the workflow and
  // the delivery gate. Failure is non-fatal; the tools still work.
  registerDesignSkills(ctx, warn)
  // A short global hint makes the skill discoverable without reading the whole
  // catalog; it is conditional on the task, not a blanket design persona.
  registerDesignPrompt(ctx, warn)
  startRegistryWatcher(ctx)

  // The panel is optional: a headless profile has no web server, and the tools
  // must keep working there.
  ctx.inject(['webServer'], (webCtx) => {
    try {
      const wd = typeof ctx.get === 'function' ? ctx.get('workingDirectory') : undefined
      let defaultProjectDir = wd !== null && wd !== undefined && typeof wd.defaultDirectory === 'string' ? wd.defaultDirectory : process.cwd()
      try {
        const registry = typeof ctx.get === 'function' ? ctx.get('workspaceRegistry') : undefined
        const first = registry !== null && registry !== undefined && typeof registry.list === 'function' ? registry.list()[0] : undefined
        if (first !== undefined && typeof first.path === 'string' && first.path !== '') defaultProjectDir = first.path
      } catch (error) { /* keep the working-directory fallback */ }
      const designHub = typeof ctx.get === 'function' ? ctx.get('designHub') : undefined
      const handler = createRouteHandler({ defaultProjectDir, designHub, cliTools, resolveDesignHub: () => typeof ctx.get === 'function' ? ctx.get('designHub') : undefined })
      webCtx.effect(
        () => webCtx.webServer.register({ kind: 'prefix', path: ROUTE_PREFIX, handler }),
        'design-hub: web routes',
      )
    } catch (error) {
      warn(ctx, 'web route registration failed', error)
    }
  })
}

/** Exposed for tests: the exact bytes the panel and tools consume. */
export const __internals = {
  entryDefinition,
  dshDefinition,
  catalogDefinition,
  bridgeDefinition,
  validateDefinition,
  planDefinition,
  recipeDefinition,
  tokensDefinition,
  mobileDefinition,
  aiNativeDefinition,
  userFeedbackDefinition,
  assetDefinition,
  runAiNative,
  renderAiNativeResult,
  runUserFeedback,
  contextDefinition,
  exportDefinition,
  artifactDefinition,
  graphicDefinition,
  model3dDefinition,
  videoDefinition,
  createDesignHubService,
  runDefinition,
  boardDefinition,
  catalogPayload,
  compactRecord,
  renderBridge,
  renderValidation,
  renderPlan,
  renderRecipe,
  renderTokens,
  renderMobileResult,
  renderMobileScaffold,
  renderMobileComponents,
  renderMobileComponent,
  renderMobileKit,
  renderExport,
  renderArtifact,
  renderRun,
  createRouteHandler,
  buildBridge,
  buildPlan,
  importTokens,
}
