/**
 * Design Hub ?Client half.
 *
 * A central panel registered through `main` plus a sidebar icon. It renders
 * five workspaces: design systems, design engines, a token bridge, a design
 * artifact gallery, and a comparison table. All data comes from the Host routes
 * so the catalog has exactly one source of truth.
 *
 * Styling uses only `--dsw-alias-*` theme tokens; every visible string goes
 * through the Client locale service.
 */
window.__ModuleLoader__.load({
  id: 'dsh-design-hub',
  factory(require) {
    'use strict'

    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useMemo, useRef, useCallback } = React

    const NS = 'designHub'
    const PANEL_ID = 'design-hub'
    const CATALOG_URL = '/design-hub/catalog'
    const MOBILE_URL = '/design-hub/mobile'
    const BRIDGE_URL = '/design-hub/bridge'
    const WORKBENCH_URL = '/design-hub/workbench'
    const WORKBENCH_ARTIFACT_URL = '/design-hub/workbench/artifact'
    const WORKBENCH_ANNOTATION_URL = '/design-hub/workbench/annotation'
    const WORKBENCH_THUMB_URL = '/design-hub/workbench/thumb'
    const WORKBENCH_CANVAS_URL = '/design-hub/canvas'
    const STEP_HUB_URL = '/step-hub'
    const IFC_HUB_URL = '/ifc-hub'
    const CANVAS_EDGE_KINDS = ['manual', 'lineage', 'depends-on', 'contains', 'derived-from', 'validates', 'uses']

    const C = {
      bg: 'var(--dsw-alias-bg-base, #ffffff)',
      layer: 'var(--dsw-alias-bg-layer-1, #f7f7f8)',
      layer2: 'var(--dsw-alias-bg-layer-2, #ffffff)',
      overlay: 'var(--dsw-alias-bg-overlay, #ffffff)',
      border: 'var(--dsw-alias-border-l1, rgba(0,0,0,0.08))',
      border2: 'var(--dsw-alias-border-l2, rgba(0,0,0,0.16))',
      text: 'var(--dsw-alias-label-primary, #1a1a1a)',
      text2: 'var(--dsw-alias-label-secondary, #6b6b6b)',
      brand: 'var(--dsw-alias-brand-primary, #4d6bfe)',
      ok: 'var(--dsw-alias-state-success-primary, #17a673)',
      warn: 'var(--dsw-alias-state-warn-primary, #b7791f)',
      err: 'var(--dsw-alias-state-error-primary, #d64545)',
      idle: 'var(--dsw-alias-state-idle-primary, #8a8a8a)',
    }

    const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace'

    const ZH = {
      'nav.title': '设计中枢',
      'panel.kicker': 'DESIGN HUB',
      'panel.title': '设计中枢',
      'panel.subtitle': '设计能力层 × 设计工作台：选型、令牌、页面规格、验收、文稿、画布与运行记录。',
      'panel.refresh': '刷新目录',
      'panel.refreshing': '刷新中…',
      'panel.version': '目录版本',
      'stats.systems': '设计系统',
      'stats.engines': '设计引擎',
      'stats.open': '开放',
      'stats.frameworks': '框架',
      'stats.slots': '槽位',
      'tab.systems': '设计系统',
      'tab.engines': '设计引擎',
      'tab.bridge': '桥接工作台',
      'tab.compare': '对比',
      'tab.workbench': '工作台',
      'tab.assets': '资产库',
      'tab.mobile': '移动规范',
      'mobile.title': '移动设计规范',
      'mobile.subtitle': 'iOS、Android、HarmonyOS 的交互规则、设计引擎与带来源的分层令牌；模板为 Design Hub 原创流程规格。',
      'mobile.loading': '加载移动规范中…',
      'mobile.loadFailed': '移动规范加载失败',
      'mobile.platforms': '平台',
      'mobile.templates': '交互模板',
      'mobile.tokens': '令牌包',
      'mobile.rules': '交互规则',
      'mobile.engines': '设计引擎',
      'mobile.sources': '来源与许可',
      'mobile.unconfirmed': '未确认项',
      'mobile.reviewed': '复核日期',
      'mobile.packVersion': '令牌包版本',
      'mobile.coreCoverage': '12 语义槽',
      'mobile.selectTemplate': '选择一个模板查看页面、状态与平台适配',
      'mobile.templateFor': '当前平台适配',
      'mobile.copyJson': '复制规范 JSON',
      'mobile.copyToken': '令牌',
      'mobile.copyValue': '值 / 暗色',
      'mobile.copyStatus': '证据',
      'mobile.copySource': '来源',
      'mobile.evidenceOfficial': '官方来源',
      'mobile.evidenceAdapter': 'Design Hub 适配',
      'mobile.none': '无',
      'assets.title': '全局资产库',
      'assets.subtitle': '跨工作区的内容寻址资产；项目只保存引用，不复制大文件。',
      'assets.search': '搜索标题、描述、标签',
      'assets.all': '全部',
      'assets.project': '本项目',
      'assets.loading': '加载资产中…',
      'assets.empty': '没有匹配的资产',
      'assets.emptyHint': '试试清除筛选，或先运行 design_asset import。',
      'assets.loadMore': '加载更多',
      'assets.detail': '资产详情',
      'assets.close': '关闭',
      'assets.kind': '类型',
      'assets.status': '状态',
      'assets.rights': '权利',
      'assets.projects': '使用项目',
      'assets.revisions': '修订',
      'assets.files': '文件',
      'assets.tags': '标签',
      'assets.bytes': '大小',
      'assets.openFile': '打开文件',
      'assets.addToProject': '加入项目',
      'assets.addedToProject': '已加入项目',
      'assets.addFailed': '加入项目失败',
      'assets.linkAll': '全部加入本项目',
      'assets.linkAllDone': '个资产已加入',
      'assets.rightsClear': '标记权利清晰',
      'assets.rightsReview': '标记需复核',
      'assets.rightsUpdated': '权利状态已更新',
      'assets.addToCanvas': '加入画布',
      'assets.addedToCanvas': '已加入画布',
      'assets.collectionName': '新集合名称',
      'assets.createCollection': '新建集合',
      'assets.renameCollection': '重命名',
      'assets.deleteCollection': '删除集合',
      'assets.addToCollection': '加入集合',
      'assets.addedToCollection': '已加入集合',
      'assets.cleanup': '清理孤儿',
      'assets.favorite': '收藏',
      'assets.cover': '设为封面',
      'assets.favorited': '已收藏',
      'assets.coverSet': '已设为封面',
      'assets.cleanupNone': '没有孤儿 blob',
      'assets.cleanupConfirm': '发现 {n} 个孤儿 blob，共 {bytes} 字节。确定清理？',
      'assets.cleanupDone': '已清理 {n} 个孤儿 blob',
      'assets.addPageToCollection': '当前页加入集合',
      'assets.allKinds': '全部类型',
      'assets.allStatuses': '全部状态',
      'assets.allRights': '全部权利',
      'assets.allCollections': '全部集合',
      'assets.total': '个资产',
      'assets.loadFailed': '资产库加载失败',
      'tab.prototype': '原型',
      'prototype.emptyTitle': '还没有原型',
      'prototype.emptyHint': '用 design_prototype 保存第一版 HTML，右侧 Prototype 会实时预览并保留修订。',
      'prototype.emptyPrompt': '示例：design_prototype({ action: "apply", title: "登录页", html: "<!doctype html>…" })',
      'prototype.loadFailed': '原型加载失败',
      'prototype.design': '方案',
      'prototype.revision': '修订',
      'prototype.refresh': '刷新',
      'prototype.select': '点选',
      'prototype.selectOn': '点选中',
      'prototype.selectHint': '点击预览元素，把选择反馈给模型。',
      'prototype.hint': '预览在沙箱 iframe 中运行；交互脚本可用。',
      'prototype.openTab': '新标签打开',
      'prototype.compare': '并排对比',
      'prototype.exitCompare': '退出对比',
      'prototype.baseline': '对比修订',
      'prototype.previewTitle': '原型预览',
      'prototype.selectionSaved': '点选已记录',
      'prototype.selectionFailed': '点选同步失败',
      'prototype.clearSelection': '清除',
      'prototype.noText': '无文本',
      'tab.engineering': '工程',
      'engineering.title': '工程审阅',
      'engineering.subtitle': 'STEP 装配树与 IFC 空间/属性表，点云预览与预检报告。只读，不改模型。',
      'engineering.refresh': '刷新',
      'engineering.noProject': '未指定项目目录',
      'engineering.step': 'STEP',
      'engineering.ifc': 'IFC',
      'engineering.files': '文件',
      'engineering.noFiles': '没有发现文件',
      'engineering.loading': '加载中…',
      'engineering.failed': '加载失败',
      'engineering.emptyHint': '项目里没有发现模型文件。把 .step/.stp 或 .ifc 放进项目目录，或在下方输入路径加载。',
      'engineering.pathPlaceholder': '输入相对路径，例如 models/part.step',
      'engineering.loadPath': '加载路径',
      'engineering.project': '项目',
      'engineering.noProjectHint': 'Design Hub 还没有确定项目目录。先打开一次「工作台」，或刷新工程页。',
      'engineering.tree': '结构树',
      'engineering.properties': '属性',
      'engineering.associations': '属性关联',
      'engineering.report': '预检',
      'engineering.preview': '点云预览',
      'engineering.points': '点云',
      'engineering.findings': '问题',
      'engineering.noData': '选择文件后显示审阅结果',
      'engineering.verdict.pass': '通过',
      'engineering.verdict.warn': '警告',
      'engineering.verdict.fail': '失败',
      'engineering.depth': '深度',
      'engineering.classification': '分类',
      'engineering.elevation': '标高',
      'engineering.entities': '实体',
      'engineering.searchTree': '搜索树节点',
      'engineering.noMatches': '没有匹配项',
      'engineering.filterProps': '筛选属性',
      'engineering.selected': '已选',
      'engineering.expand': '展开',
      'engineering.collapse': '折叠',
      'engineering.register': '登记报告',
      'engineering.registering': '登记中…',
      'engineering.registered': '已登记报告',
      'engineering.registerFailed': '登记失败',
      'engineering.openReport': '打开报告',
      'engineering.addToCanvas': '加入画布',
      'engineering.adding': '加入中…',
      'engineering.addedToCanvas': '报告已加入画布',
      'engineering.canvasFailed': '加入画布失败',
      'engineering.history': '审阅历史',
      'engineering.noHistory': '还没有登记过审阅报告。',
      'engineering.open': '打开',
      'engineering.baseline': '设为基准',
      'engineering.baselineSet': '基准',
      'engineering.candidate': '设为对比',
      'engineering.candidateSet': '对比',
      'engineering.compareResult': '版本对比',
      'engineering.compareFailed': '版本对比失败',
      'engineering.mesh': '真实 3D 几何',
      'engineering.loadMesh': '加载 3D 网格',
      'engineering.meshLoading': '解析几何中…',
      'engineering.meshHint': '拖拽旋转，滚轮缩放；三角面来自 IFC 几何引擎。',
      'engineering.geometryCompare': '几何对比',
      'engineering.pickCompareFile': '选择对比文件',
      'engineering.compareGeometry': '比较几何',
      'engineering.comparing': '比较中…',
      'workbench.title': '设计文稿',
      'workbench.subtitle': '归集的图片、HTML、视频与运行记录；预览继续用官方右侧栏。',
      'workbench.project': '项目路径',
      'workbench.projectPlaceholder': '留空使用默认工作区',
      'workbench.projectHint': '工作台读取该目录下的 .design-hub/workbench/manifest.json。',
      'workbench.refresh': '刷新文稿',
      'workbench.loading': '加载文稿…',
      'workbench.loadFailed': '文稿加载失败',
      'workbench.emptyTitle': '还没有文稿',
      'workbench.emptyHint': '用 design_artifact 登记图片/HTML/视频，或用 design_run collect 回收 ComfyUI 输出。',
      'workbench.filterKind': '类型',
      'workbench.filterStatus': '状态',
      'workbench.allKinds': '全部类型',
      'workbench.allStatus': '全部状态',
      'workbench.images': '图片',
      'workbench.other': '其他',
      'workbench.open': '打开',
      'workbench.select': '选择',
      'workbench.unselect': '取消选择',
      'workbench.selected': '已选 {n}',
      'workbench.compare': '并排对比',
      'workbench.compareTitle': '并排对比',
      'workbench.compareHint': '选择 2–4 个图片文稿，比较布局、色彩与状态。',
      'workbench.compareLimit': '最多选择 4 个文稿',
      'workbench.exitCompare': '退出对比',
      'workbench.approve': '批准',
      'workbench.reject': '拒绝',
      'workbench.runs': '运行记录',
      'workbench.noRuns': '暂无运行记录',
      'workbench.files': '文件',
      'workbench.missing': '文件缺失',
      'workbench.status.draft': '草稿',
      'workbench.status.candidate': '候选',
      'workbench.status.approved': '已批准',
      'workbench.status.rejected': '已拒绝',
      'workbench.status.archived': '已归档',
      'workbench.updated': '更新于 {time}',
      'workbench.viewerOpen': '3D 查看',
      'workbench.viewerTitle': '3D 资产查看器',
      'workbench.viewerLoading': '加载几何…',
      'workbench.viewerFailed': '无法加载模型几何。',
      'workbench.viewerStats': '{vertices} 顶点 · {triangles} 三角面',
      'workbench.viewerSpin': '自动旋转',
      'workbench.viewerReset': '重置视角',
      'workbench.viewerHint': '拖拽旋转 · 滚轮缩放',
      'workbench.openNewTab': '在新标签打开',
      'workbench.annotate': '批注',
      'workbench.annotations': '批注',
      'workbench.noAnnotations': '还没有批注',
      'workbench.clickImage': '点击图片放置批注',
      'workbench.annotationPlaceholder': '写一条批注…',
      'workbench.save': '保存',
      'workbench.cancel': '取消',
      'workbench.delete': '删除',
      'workbench.close': '关闭',
      'workbench.annotationSaved': '批注已保存',
      'workbench.annotationRemoved': '批注已删除',
      'workbench.previewSidebar': '在右侧栏预览',
      'workbench.gallery': '画廊',
      'workbench.canvas': '画布',
      'workbench.keyframes': '关键帧',
      'workbench.framesLoading': '提取关键帧中…',
      'workbench.subtitleQa': '字幕 QA',
      'workbench.subtitleQaLoading': '检查字幕中…',
      'workbench.subtitleQaPass': '字幕检查通过',
      'workbench.batchPreflight': '批量预检',
      'workbench.batchLoading': '批量预检中…',
      'workbench.registerReport': '登记报告',
      'workbench.reportRegistered': '已登记报告',
      'workbench.reportHistory': '报告谱系',
      'workbench.historyLoading': '加载谱系中…',
      'workbench.baseline': '设为基准',
      'workbench.baselineSet': '基准',
      'workbench.candidate': '设为对比',
      'workbench.candidateSet': '对比',
      'workbench.comparing': '对比中…',
      'workbench.reReview': '从此报告重审',
      'workbench.findings': '问题',
      'workbench.lineageBoard': '打开谱系画布',
      'workbench.lineageBoardLoading': '生成画布中…',
      'workbench.lineageBoardReady': '谱系画布已生成',
      'workbench.lineageMerge': '合并旧画布',
      'workbench.lineageMerging': '合并中…',
      'workbench.lineageMerged': '旧画布已归档',
      'workbench.lineageMergePreview': '待合并旧画布',
      'workbench.lineageMergeConfirm': '确认合并',
      'canvas.title': '方案画布',
      'canvas.subtitle': '把 Artifact 放到无限画布：平移、缩放、拖拽、自动布局；预览仍走官方右侧栏。',
      'canvas.loading': '加载画布…',
      'canvas.empty': '画布上还没有节点',
      'canvas.emptyHint': '点击「添加全部」把工作台文稿放上画布。',
      'canvas.addAll': '添加全部',
      'canvas.autoLayout': '自动布局',
      'canvas.fit': '适配视图',
      'canvas.save': '保存',
      'canvas.saved': '画布已保存',
      'canvas.saving': '保存中…',
      'canvas.zoomOut': '缩小',
      'canvas.zoomIn': '放大',
      'canvas.remove': '移出画布',
      'canvas.preview': '预览',
      'canvas.annotate': '批注',
      'canvas.nodes': '节点',
      'canvas.edges': '连线',
      'canvas.new': '新建画布',
      'canvas.loadFailed': '画布加载失败',
      'canvas.group': '分组',
      'canvas.groupNone': '不分组',
      'canvas.groupRun': '按 Run',
      'canvas.groupTag': '按标签',
      'canvas.groupKind': '按类型',
      'canvas.diagram': '图示',
      'canvas.diagramGrid': '网格',
      'canvas.diagramArchitecture': '架构图',
      'canvas.diagramForce': '力导向',
      'canvas.diagramTree': '树图',
      'canvas.catalogGraph': '系统图谱',
      'canvas.inspector': '属性',
      'canvas.nodeKind': '节点类型',
      'canvas.nodeLabel': '名称',
      'canvas.nodeRef': '引用 / ID',
      'canvas.edgeKind': '边类型',
      'canvas.edgeLabel': '边标签',
      'canvas.from': '起点',
      'canvas.to': '终点',
      'canvas.deleteEdge': '删除边',
      'canvas.artifactReadonly': 'Artifact 标题与状态来自文稿索引。',
      'canvas.edge.manual': '手动',
      'canvas.edge.lineage': '谱系',
      'canvas.edge.depends-on': '依赖',
      'canvas.edge.contains': '包含',
      'canvas.edge.derived-from': '派生',
      'canvas.edge.validates': '验证',
      'canvas.edge.uses': '使用',
      'canvas.frames': '分组',
      'canvas.selectAll': '全选',
      'canvas.deleteSelection': '删除选中',
      'canvas.newFrame': '新建分组',
      'canvas.selectedCount': '已选 {n}',
      'canvas.frameTitle': '分组名称',
      'canvas.exportImage': '导出图片',
      'canvas.exportHtml': '导出 HTML',
      'canvas.archives': '归档画布',
      'canvas.close': '关闭',
      'canvas.archiveLoading': '加载归档中…',
      'canvas.archiveEmpty': '没有归档画布',
      'canvas.archiveRestore': '恢复',
      'canvas.archiveRestored': '归档画布已恢复',
      'canvas.archivePurgeOld': '清理 30 天前',
      'canvas.archivePurgeSmall': '清理 {n} 个节点',
      'canvas.archivePurgeConfirm': '确定清理符合条件的归档画布？此操作不可撤销。',
      'canvas.archivePurged': '归档已清理',
      'canvas.exporting': '导出中…',
      'canvas.exportEmpty': '画布为空，无法导出。',
      'canvas.exportDone': '画布已导出',
      'canvas.exportFailed': '导出失败',
      'canvas.hint': '左键拖空白框选，空格/中键拖平移，Delete 删除选中',
      'search.systems': '搜索设计系统（名称 / 厂商 / 标签）',
      'search.engines': '搜索设计引擎（名称 / 角色 / 输出）',
      'search.clear': '清除搜索',
      'filter.all': '全部',
      'filter.framework': '框架',
      'filter.license': '许可',
      'filter.role': '角色',
      'filter.reset': '清空筛选',
      'license.open': '开放',
      'license.commercial': '商业',
      'card.detail': '详情',
      'card.compare': '对比',
      'card.addCompare': '加入对比',
      'card.removeCompare': '移出对比',
      'card.docs': '文档',
      'card.bridge': '桥接',
      'card.components': '组件',
      'card.confidence.high': '高置信映射',
      'card.confidence.partial': '部分映射',
      'detail.back': '返回目录',
      'detail.facts': '系统事实',
      'detail.strengths': '优势',
      'detail.cautions': '注意',
      'detail.mapping': '语义槽位 → 该系统的公开令牌',
      'detail.engines': '可衔接的设计引擎',
      'detail.tokenModel': '令牌模型',
      'detail.tokenLayers': '令牌层级',
      'detail.tokenFormats': '令牌格式',
      'detail.frameworks': '框架',
      'detail.platforms': '平台',
      'detail.components': '组件规模',
      'detail.license': '许可',
      'detail.docs': '官方文档',
      'detail.confidence': '映射置信度',
      'detail.bridge': '以此系统桥接',
      'detail.compare': '加入对比',
      'detail.removeCompare': '移出对比',
      'detail.sourceToken': '源令牌',
      'detail.unmapped': '未公开映射',
      'detail.tokenHint': '令牌映射只是建议，跨大版本升级前请对照当前版本文档。',
      'compare.title': '横向对比',
      'compare.subtitle': '最多同时对比 3 个设计系统，重点看令牌模型、格式与前端契合度。',
      'compare.empty': '还没有选择要对比的设计系统。',
      'compare.goPick': '去挑选',
      'compare.limit': '最多对比 3 个设计系统',
      'compare.clear': '清空对比',
      'compare.selected': '已选 {n}/3',
      'compare.view': '查看对比',
      'compare.remove': '移除',
      'compare.tokenModel': '令牌模型',
      'compare.tokenLayers': '令牌层级',
      'compare.tokenFormats': '令牌格式',
      'compare.components': '组件规模',
      'compare.fit': '前端契合',
      'compare.engines': '可衔接引擎',
      'compare.docs': '文档',
      'compare.platforms': '平台',
      'compare.license': '许可',
      'compare.frameworks': '框架',
      'bridge.title': '令牌桥接工作台',
      'bridge.subtitle': '选一个设计系统，把它公开的语义令牌映射成统一契约；代码可直接复制或下载。',
      'bridge.settings': '桥接设置',
      'bridge.result': '生成结果',
      'bridge.copied': '已复制',
      'bridge.source': '源设计系统',
      'bridge.format': '输出格式',
      'bridge.prefix': '变量前缀',
      'bridge.naming': '命名风格',
      'bridge.dark': '暗色覆盖',
      'bridge.generate': '重新生成',
      'bridge.generating': '生成中…',
      'bridge.files': '生成文件',
      'bridge.copy': '复制',
      'bridge.download': '下载',
      'bridge.mapping': '槽位映射',
      'bridge.steps': '交接步骤',
      'bridge.warning': '注意',
      'bridge.slot': '槽位',
      'bridge.semantic': '语义',
      'bridge.sourceToken': '源令牌',
      'bridge.target': '目标变量',
      'bridge.empty': '选择左侧参数后会自动生成。',
      'bridge.failed': '生成失败',
      'bridge.noSlots': '没有可用的槽位',
      'engine.inputs': '输入',
      'engine.outputs': '输出',
      'engine.role': '角色',
      'toast.copyOk': '已复制到剪贴板',
      'toast.copyFail': '复制失败，请手动选择文本',
      'toast.copySelected': '复制失败，已选中代码，可手动 Ctrl+C',
      'toast.downloadOk': '已开始下载',
      'common.loading': '正在读取设计目录…',
      'common.loadFailed': '读取设计目录失败',
      'common.retry': '重试',
      'common.empty': '没有匹配的结果',
      'common.open': '打开',
      'common.close': '关闭',
      'common.none': '无',
      'common.added': '已加入对比',
      'common.removed': '已移出对比',
    }

    const EN = {
      'nav.title': 'Design Hub',
      'panel.kicker': 'DESIGN HUB',
      'panel.title': 'Design Hub',
      'panel.subtitle': 'Design capability layer × design workbench: system choice, tokens, page specs, validation, artifacts, canvas and runs.',
      'panel.refresh': 'Refresh catalog',
      'panel.refreshing': 'Refreshing…',
      'panel.version': 'Catalog',
      'stats.systems': 'Design systems',
      'stats.engines': 'Design engines',
      'stats.open': 'Open',
      'stats.frameworks': 'Frameworks',
      'stats.slots': 'Slots',
      'tab.systems': 'Systems',
      'tab.engines': 'Engines',
      'tab.bridge': 'Bridge',
      'tab.compare': 'Compare',
      'tab.workbench': 'Workbench',
      'tab.assets': 'Assets',
      'tab.mobile': 'Mobile',
      'mobile.title': 'Mobile design standards',
      'mobile.subtitle': 'Interaction rules, design engines and sourced token packs for iOS, Android and HarmonyOS, plus original Design Hub flow templates.',
      'mobile.loading': 'Loading mobile standards…',
      'mobile.loadFailed': 'Failed to load mobile standards',
      'mobile.platforms': 'Platforms',
      'mobile.templates': 'Interaction templates',
      'mobile.tokens': 'Token pack',
      'mobile.rules': 'Interaction rules',
      'mobile.engines': 'Design engines',
      'mobile.sources': 'Sources & license',
      'mobile.unconfirmed': 'Unconfirmed items',
      'mobile.reviewed': 'Reviewed',
      'mobile.packVersion': 'Pack version',
      'mobile.coreCoverage': '12 core slots',
      'mobile.selectTemplate': 'Pick a template to inspect screens, states and platform adaptation',
      'mobile.templateFor': 'Adaptation for this platform',
      'mobile.copyJson': 'Copy standards JSON',
      'mobile.copyToken': 'Token',
      'mobile.copyValue': 'Value / dark',
      'mobile.copyStatus': 'Evidence',
      'mobile.copySource': 'Source',
      'mobile.evidenceOfficial': 'Official source',
      'mobile.evidenceAdapter': 'Design Hub adapter',
      'mobile.none': 'None',
      'assets.title': 'Global assets',
      'assets.subtitle': 'Content-addressed assets across workspaces; projects keep references, not copies.',
      'assets.search': 'Search title, description, tags',
      'assets.all': 'All',
      'assets.project': 'This project',
      'assets.loading': 'Loading assets…',
      'assets.empty': 'No matching assets',
      'assets.emptyHint': 'Clear filters, or run design_asset import first.',
      'assets.loadMore': 'Load more',
      'assets.detail': 'Asset detail',
      'assets.close': 'Close',
      'assets.kind': 'Kind',
      'assets.status': 'Status',
      'assets.rights': 'Rights',
      'assets.projects': 'Used by',
      'assets.revisions': 'Revisions',
      'assets.files': 'Files',
      'assets.tags': 'Tags',
      'assets.bytes': 'Size',
      'assets.openFile': 'Open file',
      'assets.addToProject': 'Add to project',
      'assets.addedToProject': 'Added to project',
      'assets.addFailed': 'Could not add to project',
      'assets.linkAll': 'Link all to this project',
      'assets.linkAllDone': 'assets linked',
      'assets.rightsClear': 'Mark rights clear',
      'assets.rightsReview': 'Mark needs review',
      'assets.rightsUpdated': 'Rights updated',
      'assets.addToCanvas': 'Add to canvas',
      'assets.addedToCanvas': 'Added to canvas',
      'assets.collectionName': 'New collection name',
      'assets.createCollection': 'Create collection',
      'assets.renameCollection': 'Rename',
      'assets.deleteCollection': 'Delete collection',
      'assets.addToCollection': 'Add to collection',
      'assets.addedToCollection': 'Added to collection',
      'assets.cleanup': 'Clean orphans',
      'assets.favorite': 'Favorite',
      'assets.cover': 'Set cover',
      'assets.favorited': 'Favorited',
      'assets.coverSet': 'Cover set',
      'assets.cleanupNone': 'No orphan blobs',
      'assets.cleanupConfirm': 'Found {n} orphan blobs ({bytes} bytes). Clean them?',
      'assets.cleanupDone': 'Removed {n} orphan blobs',
      'assets.addPageToCollection': 'Add page to collection',
      'assets.allKinds': 'All kinds',
      'assets.allStatuses': 'All statuses',
      'assets.allRights': 'All rights',
      'assets.allCollections': 'All collections',
      'assets.total': 'assets',
      'assets.loadFailed': 'Assets failed to load',
      'tab.prototype': 'Prototype',
      'prototype.emptyTitle': 'No prototype yet',
      'prototype.emptyHint': 'Use design_prototype to save the first HTML. The Prototype tab previews it live and keeps revisions.',
      'prototype.emptyPrompt': 'Example: design_prototype({ action: "apply", title: "Login", html: "<!doctype html>…" })',
      'prototype.loadFailed': 'Prototype failed to load',
      'prototype.design': 'Design',
      'prototype.revision': 'Revision',
      'prototype.refresh': 'Refresh',
      'prototype.select': 'Select',
      'prototype.selectOn': 'Selecting',
      'prototype.selectHint': 'Click an element in the preview to send the selection to the model.',
      'prototype.hint': 'Preview runs in a sandboxed iframe; page scripts still work.',
      'prototype.openTab': 'Open in new tab',
      'prototype.compare': 'Compare',
      'prototype.exitCompare': 'Exit compare',
      'prototype.baseline': 'Baseline',
      'prototype.previewTitle': 'Prototype preview',
      'prototype.selectionSaved': 'Selection recorded',
      'prototype.selectionFailed': 'Selection sync failed',
      'prototype.clearSelection': 'Clear',
      'prototype.noText': 'No text',
      'tab.engineering': 'Engineering',
      'engineering.title': 'Engineering review',
      'engineering.subtitle': 'STEP assembly tree, IFC spatial tree and property tables, point previews and preflight reports. Read-only.',
      'engineering.refresh': 'Refresh',
      'engineering.noProject': 'No project directory',
      'engineering.step': 'STEP',
      'engineering.ifc': 'IFC',
      'engineering.files': 'Files',
      'engineering.noFiles': 'No files found',
      'engineering.loading': 'Loading…',
      'engineering.failed': 'Could not load',
      'engineering.emptyHint': 'No model files found. Put .step/.stp or .ifc in the project, or enter a path below.',
      'engineering.pathPlaceholder': 'Relative path, e.g. models/part.step',
      'engineering.loadPath': 'Load path',
      'engineering.project': 'Project',
      'engineering.noProjectHint': 'Design Hub has no project directory yet. Open Workbench once, then refresh this tab.',
      'engineering.tree': 'Tree',
      'engineering.properties': 'Properties',
      'engineering.associations': 'Property links',
      'engineering.report': 'Preflight',
      'engineering.preview': 'Point preview',
      'engineering.points': 'points',
      'engineering.findings': 'Findings',
      'engineering.noData': 'Select a file to inspect',
      'engineering.verdict.pass': 'Pass',
      'engineering.verdict.warn': 'Warn',
      'engineering.verdict.fail': 'Fail',
      'engineering.depth': 'Depth',
      'engineering.classification': 'Classes',
      'engineering.elevation': 'Elevations',
      'engineering.entities': 'Entities',
      'engineering.searchTree': 'Search tree',
      'engineering.noMatches': 'No matches',
      'engineering.filterProps': 'Filter properties',
      'engineering.selected': 'Selected',
      'engineering.expand': 'Expand',
      'engineering.collapse': 'Collapse',
      'engineering.register': 'Register report',
      'engineering.registering': 'Registering…',
      'engineering.registered': 'Registered report',
      'engineering.registerFailed': 'Register failed',
      'engineering.openReport': 'Open report',
      'engineering.addToCanvas': 'Add to canvas',
      'engineering.adding': 'Adding…',
      'engineering.addedToCanvas': 'Report added to canvas',
      'engineering.canvasFailed': 'Could not add to canvas',
      'engineering.history': 'Review history',
      'engineering.noHistory': 'No registered review reports yet.',
      'engineering.open': 'Open',
      'engineering.baseline': 'Set baseline',
      'engineering.baselineSet': 'Baseline',
      'engineering.candidate': 'Set candidate',
      'engineering.candidateSet': 'Candidate',
      'engineering.compareResult': 'Version compare',
      'engineering.compareFailed': 'Could not compare versions',
      'engineering.mesh': 'Real 3D geometry',
      'engineering.loadMesh': 'Load 3D mesh',
      'engineering.meshLoading': 'Tessellating…',
      'engineering.meshHint': 'Drag to rotate, wheel to zoom; triangles come from the IFC geometry engine.',
      'engineering.geometryCompare': 'Geometry compare',
      'engineering.pickCompareFile': 'Pick a comparison file',
      'engineering.compareGeometry': 'Compare geometry',
      'engineering.comparing': 'Comparing…',
      'workbench.title': 'Design artifacts',
      'workbench.subtitle': 'Collected images, HTML, video and runs; previewing stays in the shipped right sidebar.',
      'workbench.project': 'Project path',
      'workbench.projectPlaceholder': 'Empty uses the default workspace',
      'workbench.projectHint': 'Reads .design-hub/workbench/manifest.json under this directory.',
      'workbench.refresh': 'Refresh artifacts',
      'workbench.loading': 'Loading artifacts…',
      'workbench.loadFailed': 'Could not load artifacts',
      'workbench.emptyTitle': 'No artifacts yet',
      'workbench.emptyHint': 'Use design_artifact for images/HTML/video, or design_run collect for ComfyUI outputs.',
      'workbench.filterKind': 'Kind',
      'workbench.filterStatus': 'Status',
      'workbench.allKinds': 'All kinds',
      'workbench.allStatus': 'All statuses',
      'workbench.images': 'Images',
      'workbench.other': 'Other',
      'workbench.open': 'Open',
      'workbench.select': 'Select',
      'workbench.unselect': 'Unselect',
      'workbench.selected': '{n} selected',
      'workbench.compare': 'Compare',
      'workbench.compareTitle': 'Side-by-side',
      'workbench.compareHint': 'Select 2–4 image artifacts to compare layout, colors and states.',
      'workbench.compareLimit': 'Select at most 4 artifacts',
      'workbench.exitCompare': 'Exit compare',
      'workbench.approve': 'Approve',
      'workbench.reject': 'Reject',
      'workbench.runs': 'Runs',
      'workbench.noRuns': 'No runs yet',
      'workbench.files': 'files',
      'workbench.missing': 'Missing file',
      'workbench.status.draft': 'Draft',
      'workbench.status.candidate': 'Candidate',
      'workbench.status.approved': 'Approved',
      'workbench.status.rejected': 'Rejected',
      'workbench.status.archived': 'Archived',
      'workbench.updated': 'Updated {time}',
      'workbench.viewerOpen': '3D view',
      'workbench.viewerTitle': '3D asset viewer',
      'workbench.viewerLoading': 'Loading geometry…',
      'workbench.viewerFailed': 'Could not load model geometry.',
      'workbench.viewerStats': '{vertices} vertices · {triangles} triangles',
      'workbench.viewerSpin': 'Auto-rotate',
      'workbench.viewerReset': 'Reset view',
      'workbench.viewerHint': 'Drag to rotate · wheel to zoom',
      'workbench.openNewTab': 'Open in new tab',
      'workbench.annotate': 'Annotate',
      'workbench.annotations': 'Annotations',
      'workbench.noAnnotations': 'No annotations yet',
      'workbench.clickImage': 'Click the image to place an annotation',
      'workbench.annotationPlaceholder': 'Write an annotation…',
      'workbench.save': 'Save',
      'workbench.cancel': 'Cancel',
      'workbench.delete': 'Delete',
      'workbench.close': 'Close',
      'workbench.annotationSaved': 'Annotation saved',
      'workbench.annotationRemoved': 'Annotation removed',
      'workbench.previewSidebar': 'Preview in sidebar',
      'workbench.gallery': 'Gallery',
      'workbench.canvas': 'Canvas',
      'workbench.keyframes': 'Keyframes',
      'workbench.framesLoading': 'Extracting keyframes…',
      'workbench.subtitleQa': 'Subtitle QA',
      'workbench.subtitleQaLoading': 'Checking subtitles…',
      'workbench.subtitleQaPass': 'Subtitle QA passed',
      'workbench.batchPreflight': 'Batch preflight',
      'workbench.batchLoading': 'Running batch preflight…',
      'workbench.registerReport': 'Register report',
      'workbench.reportRegistered': 'Report registered',
      'workbench.reportHistory': 'Report lineage',
      'workbench.historyLoading': 'Loading lineage…',
      'workbench.baseline': 'Set baseline',
      'workbench.baselineSet': 'Baseline',
      'workbench.candidate': 'Set candidate',
      'workbench.candidateSet': 'Candidate',
      'workbench.comparing': 'Comparing…',
      'workbench.reReview': 'Re-review from here',
      'workbench.findings': 'Findings',
      'workbench.lineageBoard': 'Open lineage canvas',
      'workbench.lineageBoardLoading': 'Building canvas…',
      'workbench.lineageBoardReady': 'Lineage canvas created',
      'workbench.lineageMerge': 'Merge old canvases',
      'workbench.lineageMerging': 'Merging…',
      'workbench.lineageMerged': 'Old canvases archived',
      'workbench.lineageMergePreview': 'Old canvases to merge',
      'workbench.lineageMergeConfirm': 'Confirm merge',
      'canvas.title': 'Design canvas',
      'canvas.subtitle': 'Place artifacts on an infinite canvas: pan, zoom, drag, auto-layout; preview stays in the shipped sidebar.',
      'canvas.loading': 'Loading canvas…',
      'canvas.empty': 'No nodes on this canvas yet',
      'canvas.emptyHint': 'Use Add all to place workbench artifacts on the canvas.',
      'canvas.addAll': 'Add all',
      'canvas.autoLayout': 'Auto layout',
      'canvas.fit': 'Fit',
      'canvas.save': 'Save',
      'canvas.saved': 'Canvas saved',
      'canvas.saving': 'Saving…',
      'canvas.zoomOut': 'Zoom out',
      'canvas.zoomIn': 'Zoom in',
      'canvas.remove': 'Remove from canvas',
      'canvas.preview': 'Preview',
      'canvas.annotate': 'Annotate',
      'canvas.nodes': 'nodes',
      'canvas.edges': 'edges',
      'canvas.new': 'New canvas',
      'canvas.loadFailed': 'Could not load canvas',
      'canvas.group': 'Group',
      'canvas.groupNone': 'No grouping',
      'canvas.groupRun': 'By run',
      'canvas.groupTag': 'By tag',
      'canvas.groupKind': 'By kind',
      'canvas.diagram': 'Diagram',
      'canvas.diagramGrid': 'Grid',
      'canvas.diagramArchitecture': 'Architecture',
      'canvas.diagramForce': 'Force-directed',
      'canvas.diagramTree': 'Tree',
      'canvas.catalogGraph': 'System graph',
      'canvas.inspector': 'Inspector',
      'canvas.nodeKind': 'Node kind',
      'canvas.nodeLabel': 'Label',
      'canvas.nodeRef': 'Reference / ID',
      'canvas.edgeKind': 'Edge kind',
      'canvas.edgeLabel': 'Edge label',
      'canvas.from': 'From',
      'canvas.to': 'To',
      'canvas.deleteEdge': 'Delete edge',
      'canvas.artifactReadonly': 'Artifact title and status come from the workbench index.',
      'canvas.edge.manual': 'Manual',
      'canvas.edge.lineage': 'Lineage',
      'canvas.edge.depends-on': 'Depends on',
      'canvas.edge.contains': 'Contains',
      'canvas.edge.derived-from': 'Derived from',
      'canvas.edge.validates': 'Validates',
      'canvas.edge.uses': 'Uses',
      'canvas.frames': 'groups',
      'canvas.selectAll': 'Select all',
      'canvas.deleteSelection': 'Delete selected',
      'canvas.newFrame': 'New frame',
      'canvas.selectedCount': '{n} selected',
      'canvas.frameTitle': 'Frame title',
      'canvas.exportImage': 'Export image',
      'canvas.exportHtml': 'Export HTML',
      'canvas.archives': 'Archived canvases',
      'canvas.close': 'Close',
      'canvas.archiveLoading': 'Loading archives…',
      'canvas.archiveEmpty': 'No archived canvases',
      'canvas.archiveRestore': 'Restore',
      'canvas.archiveRestored': 'Canvas restored',
      'canvas.archivePurgeOld': 'Purge older than 30d',
      'canvas.archivePurgeSmall': 'Purge {n} nodes',
      'canvas.archivePurgeConfirm': 'Purge matching archived canvases? This cannot be undone.',
      'canvas.archivePurged': 'Archives purged',
      'canvas.exporting': 'Exporting…',
      'canvas.exportEmpty': 'Canvas is empty',
      'canvas.exportDone': 'Canvas exported',
      'canvas.exportFailed': 'Export failed',
      'canvas.hint': 'Drag empty space to marquee; Space/middle-drag to pan; Delete removes selection',
      'search.systems': 'Search systems (name / vendor / tag)',
      'search.engines': 'Search engines (name / role / output)',
      'search.clear': 'Clear search',
      'filter.all': 'All',
      'filter.framework': 'Framework',
      'filter.license': 'License',
      'filter.role': 'Role',
      'filter.reset': 'Reset filters',
      'license.open': 'Open',
      'license.commercial': 'Commercial',
      'card.detail': 'Details',
      'card.compare': 'Compare',
      'card.addCompare': 'Add to compare',
      'card.removeCompare': 'Remove from compare',
      'card.docs': 'Docs',
      'card.bridge': 'Bridge',
      'card.components': 'components',
      'card.confidence.high': 'High-confidence mapping',
      'card.confidence.partial': 'Partial mapping',
      'detail.back': 'Back to catalog',
      'detail.facts': 'System facts',
      'detail.strengths': 'Strengths',
      'detail.cautions': 'Watch out',
      'detail.mapping': 'Semantic slot → public token',
      'detail.engines': 'Compatible design engines',
      'detail.tokenModel': 'Token model',
      'detail.tokenLayers': 'Token layers',
      'detail.tokenFormats': 'Token formats',
      'detail.frameworks': 'Frameworks',
      'detail.platforms': 'Platforms',
      'detail.components': 'Component scale',
      'detail.license': 'License',
      'detail.docs': 'Official docs',
      'detail.confidence': 'Mapping confidence',
      'detail.bridge': 'Bridge this system',
      'detail.compare': 'Add to compare',
      'detail.removeCompare': 'Remove from compare',
      'detail.sourceToken': 'Source token',
      'detail.unmapped': 'No public mapping',
      'detail.tokenHint': 'Mappings are suggestions; verify against the installed major version before shipping.',
      'compare.title': 'Side-by-side comparison',
      'compare.subtitle': 'Compare up to three design systems, focusing on token model, formats, and frontend fit.',
      'compare.empty': 'No design system selected yet.',
      'compare.goPick': 'Pick systems',
      'compare.limit': 'Compare at most 3 design systems',
      'compare.clear': 'Clear',
      'compare.selected': 'Selected {n}/3',
      'compare.view': 'View comparison',
      'compare.remove': 'Remove',
      'compare.tokenModel': 'Token model',
      'compare.tokenLayers': 'Token layers',
      'compare.tokenFormats': 'Token formats',
      'compare.components': 'Component scale',
      'compare.fit': 'Frontend fit',
      'compare.engines': 'Compatible engines',
      'compare.docs': 'Docs',
      'compare.platforms': 'Platforms',
      'compare.license': 'License',
      'compare.frameworks': 'Frameworks',
      'bridge.title': 'Token bridge',
      'bridge.subtitle': 'Pick a design system and turn its public semantic tokens into one contract you can copy or download.',
      'bridge.settings': 'Bridge settings',
      'bridge.result': 'Result',
      'bridge.copied': 'Copied',
      'bridge.source': 'Source design system',
      'bridge.format': 'Output',
      'bridge.prefix': 'Variable prefix',
      'bridge.naming': 'Naming',
      'bridge.dark': 'Dark overrides',
      'bridge.generate': 'Regenerate',
      'bridge.generating': 'Generating…',
      'bridge.files': 'Generated files',
      'bridge.copy': 'Copy',
      'bridge.download': 'Download',
      'bridge.mapping': 'Slot mapping',
      'bridge.steps': 'Handoff steps',
      'bridge.warning': 'Heads-up',
      'bridge.slot': 'Slot',
      'bridge.semantic': 'Semantic',
      'bridge.sourceToken': 'Source token',
      'bridge.target': 'Target variable',
      'bridge.empty': 'Choose parameters on the left to generate.',
      'bridge.failed': 'Generation failed',
      'bridge.noSlots': 'No slots available',
      'engine.inputs': 'Inputs',
      'engine.outputs': 'Outputs',
      'engine.role': 'Role',
      'toast.copyOk': 'Copied to clipboard',
      'toast.copyFail': 'Copy failed; select the text manually',
      'toast.copySelected': 'Copy failed; code selected, press Ctrl+C',
      'toast.downloadOk': 'Download started',
      'common.loading': 'Reading the design catalog…',
      'common.loadFailed': 'Could not load the design catalog',
      'common.retry': 'Retry',
      'common.empty': 'No matching results',
      'common.open': 'Open',
      'common.close': 'Close',
      'common.none': '—',
      'common.added': 'Added to compare',
      'common.removed': 'Removed from compare',
    }

    // ------------------------------------------------------------------ utils

    function copyText(text) {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          return navigator.clipboard.writeText(text).then(function () { return true }, function () { return legacyCopy(text) })
        }
      } catch (error) { /* fall through */ }
      return Promise.resolve(legacyCopy(text))
    }

    function legacyCopy(text) {
      try {
        const area = document.createElement('textarea')
        area.value = text
        area.style.position = 'fixed'
        area.style.opacity = '0'
        area.setAttribute('readonly', 'readonly')
        document.body.appendChild(area)
        area.select()
        const done = document.execCommand('copy')
        document.body.removeChild(area)
        return done
      } catch (error) {
        return false
      }
    }

    function downloadFile(name, content) {
      try {
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = name
        document.body.appendChild(anchor)
        anchor.click()
        document.body.removeChild(anchor)
        setTimeout(function () { URL.revokeObjectURL(url) }, 1200)
        return true
      } catch (error) {
        return false
      }
    }

    function openExternal(url) {
      if (typeof url !== 'string' || url === '') return
      try {
        window.open(url, '_blank', 'noopener,noreferrer')
      } catch (error) {
        void error
      }
    }

    function arrayOf(value) {
      return Array.isArray(value) ? value : []
    }

    function labelFrom(map, id, fallback) {
      if (map !== null && map !== undefined && typeof map[id] === 'string') return map[id]
      return fallback === undefined ? id : fallback
    }

    function outline(extra) {
      return Object.assign({}, extra)
    }

    // ------------------------------------------------------------------ icons

    const PATHS = {
      search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 4 4',
      close: 'M6 6l12 12M18 6 6 18',
      copy: 'M9 9h9a2 2 0 0 1 2 2v9H9zM5 15H4V4h11v1',
      download: 'M12 4v10m0 0 4-4m-4 4-4-4M5 20h14',
      refresh: 'M20 11a8 8 0 1 0-2.4 6.4M20 5v6h-6',
      external: 'M14 4h6v6M20 4l-9 9M19 14v5H5V5h5',
      layers: 'M12 3 3 8l9 5 9-5-9-5ZM3 13l9 5 9-5',
      grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
      bridge: 'M3 15c3-6 15-6 18 0M6 15v4M18 15v4M12 8v11',
      compare: 'M8 4v16M16 4v16M4 9h4M16 9h4',
      check: 'M4 12l5 5L20 6',
      warn: 'M12 4 3 20h18L12 4Zm0 5v5m0 3v.5',
      arrow: 'M5 12h14m0 0-5-5m5 5-5 5',
      back: 'M19 12H5m0 0 6-6m-6 6 6 6',
      code: 'M9 8 5 12l4 4M15 8l4 4-4 4',
      spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8',
      dot: 'M12 12h.01',
    }

    function Icon(props) {
      const name = props.name
      const size = props.size === undefined ? 16 : props.size
      const stroke = props.stroke === undefined ? 1.7 : props.stroke
      const d = PATHS[name] === undefined ? PATHS.dot : PATHS[name]
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: stroke,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
        style: { flex: '0 0 auto', display: 'block' },
      }, h('path', { d: d }))
    }

    function BrandIcon(props) {
      const edge = props !== undefined && typeof props.size === 'number' ? props.size : 18
      return h('svg', {
        width: edge, height: edge, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round', 'aria-hidden': 'true',
      }, [
        h('path', { key: 'a', d: 'M12 3 3.5 7.8 12 12.6l8.5-4.8L12 3Z' }),
        h('path', { key: 'b', d: 'M3.5 12.2 12 17l8.5-4.8' }),
        h('path', { key: 'c', d: 'M3.5 16.6 12 21.4l8.5-4.8' }),
      ])
    }

    // ------------------------------------------------------------- primitives

    function Chip(props) {
      const active = props.active === true
      const onClick = props.onClick
      const style = {
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: '3px 8px',
        borderRadius: 999,
        border: '1px solid ' + (active ? C.brand : C.border),
        background: active ? C.layer : 'transparent',
        color: active ? C.text : C.text2,
        fontSize: 11,
        lineHeight: 1.5,
        whiteSpace: 'nowrap',
        cursor: onClick === undefined ? 'default' : 'pointer',
        font: 'inherit',
      }
      if (onClick === undefined) return h('span', { className: 'dsh-dh-chip', style: style }, props.children)
      return h('button', {
        type: 'button',
        className: 'dsh-dh-chip dsh-dh-chipbtn',
        'aria-pressed': active,
        onClick: onClick,
        style: outline(style),
      }, props.children)
    }

    function Button(props) {
      const kind = props.kind === undefined ? 'ghost' : props.kind
      const size = props.size === undefined ? 'md' : props.size
      const base = {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        border: '1px solid ' + (kind === 'primary' ? C.brand : C.border),
        background: kind === 'primary' ? C.brand : kind === 'solid' ? C.layer : 'transparent',
        color: kind === 'primary' ? '#ffffff' : C.text,
        borderRadius: 8,
        padding: size === 'xs' ? '4px 8px' : size === 'sm' ? '5px 10px' : '7px 12px',
        fontSize: size === 'xs' ? 11 : size === 'sm' ? 12 : 12.5,
        fontWeight: 500,
        font: 'inherit',
        cursor: props.disabled === true ? 'not-allowed' : 'pointer',
        opacity: props.disabled === true ? 0.5 : 1,
        whiteSpace: 'nowrap',
      }
      return h('button', {
        type: 'button',
        className: 'dsh-dh-btn',
        onClick: props.onClick,
        disabled: props.disabled === true,
        title: props.title,
        'aria-label': props.label,
        'aria-pressed': props.pressed === undefined ? undefined : props.pressed,
        style: outline(Object.assign(base, props.style)),
      }, [props.icon === undefined ? null : h(Icon, { key: 'i', name: props.icon, size: size === 'xs' ? 12 : 14 }), props.children])
    }

    function FitDots(props) {
      const value = typeof props.value === 'number' ? props.value : 0
      const dots = []
      for (let index = 0; index < 5; index += 1) {
        dots.push(h('span', {
          key: index,
          className: 'dsh-dh-dot' + (index < value ? ' is-on' : ''),
        }))
      }
      return h('span', {
        className: 'dsh-dh-fit',
        title: 'frontend fit ' + String(value) + '/5',
        'aria-label': 'frontend fit ' + String(value) + '/5',
      }, dots)
    }

    function SearchBox(props) {
      return h('div', { className: 'dsh-dh-search' }, [
        h('span', { key: 'i', className: 'dsh-dh-searchicon' }, h(Icon, { name: 'search', size: 14 })),
        h('input', {
          key: 'input',
          type: 'search',
          value: props.value,
          placeholder: props.placeholder,
          'aria-label': props.placeholder,
          onChange: function (event) { props.onChange(event.target.value) },
          style: outline({
            flex: '1 1 auto',
            minWidth: 0,
            border: 'none',
            background: 'transparent',
            color: C.text,
            font: 'inherit',
            fontSize: 12.5,
            padding: '0',
          }),
        }),
        props.value === '' ? null : h('button', {
          key: 'clear',
          type: 'button',
          className: 'dsh-dh-searchclear',
          title: props.clearLabel,
          'aria-label': props.clearLabel,
          onClick: function () { props.onChange('') },
        }, h(Icon, { name: 'close', size: 11 })),
      ])
    }

    function SelectBox(props) {
      return h('label', { className: 'dsh-dh-selectwrap' }, [
        props.label === undefined || props.showLabel === false ? null : h('span', { key: 'l', className: 'dsh-dh-selectlabel' }, props.label),
        h('select', {
          key: 's',
          value: props.value,
          'aria-label': props.label,
          onChange: function (event) { props.onChange(event.target.value) },
          style: outline({
            border: '1px solid ' + C.border,
            borderRadius: 8,
            background: C.layer2,
            color: C.text,
            font: 'inherit',
            fontSize: 12,
            padding: '6px 26px 6px 9px',
            appearance: 'none',
            cursor: 'pointer',
            maxWidth: 190,
          }),
        }, arrayOf(props.options).map(function (option) {
          return h('option', { key: option.id, value: option.id }, option.label)
        })),
        h('span', { key: 'c', className: 'dsh-dh-caret', 'aria-hidden': 'true' }, '▾'),
      ])
    }

    function TextInput(props) {
      return h('input', {
        type: 'text',
        value: props.value,
        'aria-label': props.label,
        placeholder: props.placeholder,
        spellCheck: false,
        onChange: function (event) { props.onChange(event.target.value) },
        style: outline({
          width: '100%',
          boxSizing: 'border-box',
          border: '1px solid ' + C.border,
          borderRadius: 8,
          background: C.layer2,
          color: C.text,
          font: MONO,
          fontSize: 12,
          padding: '7px 9px',
        }),
      })
    }

    function Switch(props) {
      const checked = props.checked === true
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked,
        'aria-label': props.label,
        onClick: function () { props.onChange(!checked) },
        className: 'dsh-dh-switch' + (checked ? ' is-on' : ''),
        style: outline({ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', font: 'inherit', color: C.text, fontSize: 12 }),
      }, [
        h('span', {
          key: 'track',
          style: {
            width: 30, height: 18, borderRadius: 999,
            background: checked ? C.brand : C.border2,
            position: 'relative', display: 'inline-block', transition: 'background 120ms ease',
          },
        }, h('span', {
          key: 'thumb',
          style: {
            position: 'absolute', top: 2, left: checked ? 14 : 2,
            width: 14, height: 14, borderRadius: '50%', background: '#ffffff',
            transition: 'left 120ms ease', boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
          },
        })),
        h('span', { key: 'text' }, props.label),
      ])
    }

    function Stat(props) {
      return h('div', { className: 'dsh-dh-stat' }, [
        h('div', { key: 'v', className: 'dsh-dh-statval' }, String(props.value)),
        h('div', { key: 'l', className: 'dsh-dh-statlabel' }, props.label),
      ])
    }

    function StatChip(props) {
      return h('span', { className: 'dsh-dh-statchip' }, [
        h('b', { key: 'v' }, String(props.value)),
        h('span', { key: 'l' }, props.label),
      ])
    }

    function Toast(props) {
      if (props.toast === null || props.toast === undefined) return null
      const kind = props.toast.kind
      const color = kind === 'err' ? C.err : kind === 'warn' ? C.warn : C.ok
      return h('div', {
        className: 'dsh-dh-toast',
        role: 'status',
        'aria-live': 'polite',
        style: { borderColor: color, color: C.text },
      }, [
        h('span', { key: 'd', style: { width: 6, height: 6, borderRadius: '50%', background: color, display: 'inline-block' } }),
        h('span', { key: 't' }, props.toast.text),
      ])
    }

    function SectionTitle(props) {
      return h('div', { className: 'dsh-dh-sectiontitle' }, [
        h('span', { key: 't' }, props.title),
        props.hint === undefined ? null : h('span', { key: 'h', className: 'dsh-dh-sectionhint' }, props.hint),
      ])
    }

    // ----------------------------------------------------------------- system

    function SystemsView(props) {
      const t = props.t
      const systems = props.systems
      const catalog = props.catalog
      const [framework, setFramework] = useState('all')
      const [license, setLicense] = useState('all')
      const detailId = props.detailId
      const compare = props.compare

      const facets = catalog.facets === undefined ? {} : catalog.facets
      const frameworkOptions = [{ id: 'all', label: t('filter.all') }].concat(
        arrayOf(facets.frameworks).map(function (entry) {
          return { id: entry.id, label: labelFrom(catalog.frameworks, entry.id) }
        }),
      )
      const licenseOptions = [
        { id: 'all', label: t('filter.all') },
      ].concat([
        { id: 'open', label: t('license.open') },
        { id: 'commercial', label: t('license.commercial') },
      ].filter(function (option) {
        return systems.some(function (system) { return system.licenseType === option.id })
      }))

      const visible = useMemo(function () {
        const needle = props.query.trim().toLowerCase()
        return systems
          .filter(function (system) {
            if (framework !== 'all' && arrayOf(system.frameworks).indexOf(framework) === -1) return false
            if (license !== 'all' && system.licenseType !== license) return false
            if (needle === '') return true
            const haystack = [system.name, system.vendor, system.summary, system.license].concat(system.tags || [], system.frameworks || []).join(' ').toLowerCase()
            return haystack.indexOf(needle) !== -1
          })
          .sort(function (a, b) { return (b.frontendFit - a.frontendFit) || a.name.localeCompare(b.name) })
      }, [systems, framework, license, props.query])

      const detail = detailId === null ? null : systems.find(function (system) { return system.id === detailId })
      const hasFilters = framework !== 'all' || license !== 'all' || props.query.trim() !== ''

      function resetFilters() {
        setFramework('all')
        setLicense('all')
        props.onQuery('')
      }

      if (detail !== null && detail !== undefined) {
        return h(DetailView, {
          system: detail,
          catalog: catalog,
          t: t,
          compare: compare,
          onBack: props.onBack,
          onBridge: function () { props.onBridge(detail.id) },
          onToggleCompare: function () { props.onToggleCompare(detail.id) },
        })
      }

      return h('div', { className: 'dsh-dh-view' }, [
        h('div', { key: 'toolbar', className: 'dsh-dh-toolbar' }, [
          h(SearchBox, {
            key: 'q',
            value: props.query,
            onChange: props.onQuery,
            placeholder: t('search.systems'),
            clearLabel: t('search.clear'),
          }),
          h('div', { key: 'filters', className: 'dsh-dh-filters' }, [
            h(SelectBox, { key: 'fw', label: t('filter.framework'), value: framework, onChange: setFramework, options: frameworkOptions }),
            h(SelectBox, { key: 'li', label: t('filter.license'), value: license, onChange: setLicense, options: licenseOptions }),
            hasFilters ? h('button', {
              key: 'reset',
              type: 'button',
              className: 'dsh-dh-filterreset',
              onClick: resetFilters,
              style: outline({ border: 'none', background: 'transparent', color: C.text2, font: 'inherit', cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 2 }),
            }, t('filter.reset')) : null,
            h('span', { key: 'count', className: 'dsh-dh-count' }, String(visible.length) + ' / ' + String(systems.length)),
          ]),
        ]),
        visible.length === 0
          ? h('div', { key: 'empty', className: 'dsh-dh-empty' }, [
            h('div', { key: 't' }, t('common.empty')),
            hasFilters ? h(Button, { key: 'r', size: 'xs', icon: 'refresh', onClick: resetFilters }, t('filter.reset')) : null,
          ])
          : h('div', { key: 'grid', className: 'dsh-dh-grid' }, visible.map(function (system) {
            return h(SystemCard, {
              key: system.id,
              system: system,
              t: t,
              catalog: catalog,
              selected: compare.indexOf(system.id) !== -1,
              onOpen: function () { props.onOpen(system.id) },
              onToggleCompare: function () { props.onToggleCompare(system.id) },
            })
          })),
      ])
    }

    function SystemCard(props) {
      const system = props.system
      const t = props.t
      const catalog = props.catalog
      const selected = props.selected
      const initials = String(system.name || '').replace(/[^A-Za-z0-9\u4e00-\u9fa5]/g, '').slice(0, 2).toUpperCase()
      return h('article', {
        className: 'dsh-dh-card' + (selected ? ' is-selected' : ''),
        onClick: props.onOpen,
      }, [
        h('div', { key: 'top', className: 'dsh-dh-cardtop' }, [
          h('div', { key: 'name', className: 'dsh-dh-cardname' }, [
            h('span', { key: 'mark', className: 'dsh-dh-mark' }, initials),
            h('span', { key: 'text', className: 'dsh-dh-namecol' }, [
              h('span', { key: 'n', className: 'dsh-dh-name' }, system.name),
              h('span', { key: 'v', className: 'dsh-dh-vendor' }, system.vendor),
            ]),
          ]),
          h('span', {
            key: 'license',
            className: 'dsh-dh-badge' + (system.licenseType === 'open' ? ' is-open' : ' is-commercial'),
          }, system.license),
        ]),
        h('p', { key: 'summary', className: 'dsh-dh-summary' }, system.summary),
        h('div', { key: 'tags', className: 'dsh-dh-chiprow' },
          (system.frameworks || []).slice(0, 4).map(function (framework) {
            return h(Chip, { key: framework }, labelFrom(catalog.frameworks, framework))
          }).concat(system.components > 0 ? [h(Chip, { key: '__c' }, String(system.components) + ' ' + t('card.components'))] : [])),
        h('div', { key: 'foot', className: 'dsh-dh-cardfoot' }, [
          h('div', { key: 'fit', className: 'dsh-dh-fitwrap' }, [
            h(FitDots, { key: 'd', value: system.frontendFit }),
            h('span', { key: 'c', className: 'dsh-dh-confidence' }, system.mappingConfidence === 'high' ? t('card.confidence.high') : t('card.confidence.partial')),
          ]),
          h('div', { key: 'actions', className: 'dsh-dh-cardactions' }, [
            h(Button, {
              key: 'cmp',
              size: 'xs',
              icon: selected ? 'check' : 'compare',
              title: selected ? t('card.removeCompare') : t('card.addCompare'),
              pressed: selected,
              style: selected ? { borderColor: C.brand, color: C.brand, background: C.layer } : undefined,
              onClick: function (event) { event.stopPropagation(); props.onToggleCompare() },
            }, selected ? t('compare.remove') : t('card.compare')),
            h(Button, {
              key: 'detail',
              size: 'xs',
              icon: 'arrow',
              onClick: function (event) { event.stopPropagation(); props.onOpen() },
            }, t('card.detail')),
          ]),
        ]),
      ])
    }

    function DetailView(props) {
      const system = props.system
      const t = props.t
      const catalog = props.catalog
      const slots = arrayOf(catalog.slots)
      const selected = props.compare.indexOf(system.id) !== -1
      const engines = arrayOf(catalog.engines)

      return h('div', { className: 'dsh-dh-view dsh-dh-detail' }, [
        h('div', { key: 'back', className: 'dsh-dh-backrow' }, [
          h(Button, { key: 'b', size: 'sm', icon: 'back', onClick: props.onBack }, t('detail.back')),
          h('span', { key: 'sp', className: 'dsh-dh-spacer' }),
          h(Button, {
            key: 'cmp',
            size: 'sm',
            icon: selected ? 'check' : 'compare',
            pressed: selected,
            style: selected ? { borderColor: C.brand, color: C.brand, background: C.layer } : undefined,
            onClick: props.onToggleCompare,
          }, selected ? t('detail.removeCompare') : t('detail.compare')),
          h(Button, { key: 'br', size: 'sm', kind: 'primary', icon: 'bridge', onClick: props.onBridge }, t('detail.bridge')),
        ]),
        h('header', { key: 'head', className: 'dsh-dh-detailhead' }, [
          h('div', { key: 'name', className: 'dsh-dh-detailname' }, system.name),
          h('div', { key: 'meta', className: 'dsh-dh-detailmeta' }, [
            h('span', { key: 'v' }, system.vendor),
            h('span', { key: 'sep', className: 'dsh-dh-sep' }, '·'),
            h('span', { key: 'l' }, system.license),
            h('span', { key: 'sep2', className: 'dsh-dh-sep' }, '·'),
            h('span', { key: 'f' }, t('compare.fit') + ' ' + String(system.frontendFit) + '/5'),
            h('span', { key: 'sep3', className: 'dsh-dh-sep' }, '·'),
            h('span', { key: 'c' }, system.mappingConfidence === 'high' ? t('card.confidence.high') : t('card.confidence.partial')),
          ]),
          h('p', { key: 'sum', className: 'dsh-dh-detailsummary' }, system.summary),
          h('div', { key: 'docs', className: 'dsh-dh-detaildocs' }, [
            h(Button, { key: 'd', size: 'xs', icon: 'external', onClick: function () { openExternal(system.docs) } }, t('detail.docs')),
            system.repo === undefined ? null : h(Button, { key: 'r', size: 'xs', icon: 'code', onClick: function () { openExternal(system.repo) } }, 'Repo'),
          ]),
        ]),
        h('div', { key: 'facttitle' }, h(SectionTitle, { title: t('detail.facts') })),
        h('div', { key: 'facts', className: 'dsh-dh-facts' }, [
          fact(t('detail.tokenModel'), system.tokenModel, true),
          fact(t('detail.tokenLayers'), (system.tokenLayers || []).join(' · ')),
          fact(t('detail.tokenFormats'), (system.tokenFormats || []).map(function (id) { return labelFrom(catalog.formatLabels, id) }).join(' · ')),
          fact(t('detail.frameworks'), (system.frameworks || []).map(function (id) { return labelFrom(catalog.frameworks, id) }).join(' · ')),
          fact(t('detail.platforms'), (system.platforms || []).join(' · ')),
          fact(t('detail.components'), system.components > 0 ? String(system.components) : t('common.none')),
        ]),
        h('div', { key: 'split', className: 'dsh-dh-split' }, [
          h('section', { key: 'good', className: 'dsh-dh-panel' }, [
            h(SectionTitle, { key: 't', title: t('detail.strengths') }),
            h('ul', { key: 'ul', className: 'dsh-dh-list' }, (system.strengths || []).map(function (item, index) {
              return h('li', { key: index }, [h('span', { key: 'i', className: 'dsh-dh-liicon is-ok' }, h(Icon, { name: 'check', size: 12 })), h('span', { key: 't' }, item)])
            })),
          ]),
          h('section', { key: 'bad', className: 'dsh-dh-panel' }, [
            h(SectionTitle, { key: 't', title: t('detail.cautions') }),
            h('ul', { key: 'ul', className: 'dsh-dh-list' }, (system.cautions || []).map(function (item, index) {
              return h('li', { key: index }, [h('span', { key: 'i', className: 'dsh-dh-liicon is-warn' }, h(Icon, { name: 'warn', size: 12 })), h('span', { key: 't' }, item)])
            })),
          ]),
        ]),
        h('section', { key: 'mapping', className: 'dsh-dh-panel' }, [
          h(SectionTitle, { key: 't', title: t('detail.mapping'), hint: system.mappingNote }),
          h('div', { key: 'table', className: 'dsh-dh-tablewrap' },
            h('table', { className: 'dsh-dh-table' }, [
              h('thead', { key: 'h' }, h('tr', null, [
                h('th', { key: 's' }, t('bridge.slot')),
                h('th', { key: 'l' }, t('bridge.semantic')),
                h('th', { key: 't' }, t('detail.sourceToken')),
              ])),
              h('tbody', { key: 'b' }, slots.map(function (slot) {
                const token = system.mapping === undefined || system.mapping === null ? '' : system.mapping[slot.id]
                const mapped = token !== undefined && token !== ''
                return h('tr', { key: slot.id, className: mapped ? undefined : 'is-unmapped' }, [
                  h('td', { key: 'id' }, h('code', { className: 'dsh-dh-code' }, slot.id)),
                  h('td', { key: 'label' }, slot.label),
                  h('td', { key: 'token' }, mapped
                    ? h('code', { className: 'dsh-dh-code' }, token)
                    : h('span', { className: 'dsh-dh-unmapped' }, t('detail.unmapped'))),
                ])
              })),
            ])),
          h('p', { key: 'note', className: 'dsh-dh-note' }, t('detail.tokenHint')),
        ]),
        h('section', { key: 'engines', className: 'dsh-dh-panel' }, [
          h(SectionTitle, { key: 't', title: t('detail.engines') }),
          h('div', { key: 'chips', className: 'dsh-dh-chiprow' }, (system.engines || []).map(function (id) {
            const engine = engines.find(function (entry) { return entry.id === id })
            return h(Chip, { key: id }, engine === undefined ? id : engine.name + ' · ' + labelFrom(catalog.roles, engine.role))
          })),
        ]),
      ])
    }

    function fact(label, value, wide) {
      return h('div', { key: label, className: 'dsh-dh-fact' + (wide === true ? ' is-wide' : '') }, [
        h('div', { key: 'l', className: 'dsh-dh-factlabel' }, label),
        h('div', { key: 'v', className: 'dsh-dh-factvalue' }, value),
      ])
    }

    // ----------------------------------------------------------------- engines

    function EnginesView(props) {
      const t = props.t
      const catalog = props.catalog
      const engines = props.engines
      const [role, setRole] = useState('all')
      const [license, setLicense] = useState('all')

      const roleOptions = [{ id: 'all', label: t('filter.all') }].concat(
        arrayOf(catalog.facets === undefined ? [] : catalog.facets.roles).map(function (entry) {
          return { id: entry.id, label: labelFrom(catalog.roles, entry.id) }
        }),
      )
      const licenseOptions = [
        { id: 'all', label: t('filter.all') },
      ].concat([
        { id: 'open', label: t('license.open') },
        { id: 'commercial', label: t('license.commercial') },
      ].filter(function (option) {
        return engines.some(function (engine) { return engine.licenseType === option.id })
      }))

      const visible = useMemo(function () {
        const needle = props.query.trim().toLowerCase()
        return engines.filter(function (engine) {
          if (role !== 'all' && engine.role !== role) return false
          if (license !== 'all' && engine.licenseType !== license) return false
          if (needle === '') return true
          const haystack = [engine.name, engine.vendor, engine.summary, engine.license]
            .concat(engine.tags || [], engine.inputs || [], engine.outputs || [])
            .join(' ')
            .toLowerCase()
          return haystack.indexOf(needle) !== -1
        })
      }, [engines, role, license, props.query])

      const hasFilters = role !== 'all' || license !== 'all' || props.query.trim() !== ''

      function resetFilters() {
        setRole('all')
        setLicense('all')
        props.onQuery('')
      }

      return h('div', { className: 'dsh-dh-view' }, [
        h('div', { key: 'toolbar', className: 'dsh-dh-toolbar' }, [
          h(SearchBox, {
            key: 'q',
            value: props.query,
            onChange: props.onQuery,
            placeholder: t('search.engines'),
            clearLabel: t('search.clear'),
          }),
          h('div', { key: 'filters', className: 'dsh-dh-filters' }, [
            h(SelectBox, { key: 'role', label: t('filter.role'), value: role, onChange: setRole, options: roleOptions }),
            h(SelectBox, { key: 'li', label: t('filter.license'), value: license, onChange: setLicense, options: licenseOptions }),
            hasFilters ? h('button', {
              key: 'reset',
              type: 'button',
              className: 'dsh-dh-filterreset',
              onClick: resetFilters,
              style: outline({ border: 'none', background: 'transparent', color: C.text2, font: 'inherit', cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 2 }),
            }, t('filter.reset')) : null,
            h('span', { key: 'count', className: 'dsh-dh-count' }, String(visible.length) + ' / ' + String(engines.length)),
          ]),
        ]),
        visible.length === 0
          ? h('div', { key: 'empty', className: 'dsh-dh-empty' }, [
            h('div', { key: 't' }, t('common.empty')),
            hasFilters ? h(Button, { key: 'r', size: 'xs', icon: 'refresh', onClick: resetFilters }, t('filter.reset')) : null,
          ])
          : h('div', { key: 'grid', className: 'dsh-dh-grid' }, visible.map(function (engine) {
            return h(EngineCard, { key: engine.id, engine: engine, t: t, catalog: catalog })
          })),
      ])
    }

    function EngineCard(props) {
      const engine = props.engine
      const t = props.t
      const catalog = props.catalog
      return h('article', { className: 'dsh-dh-card dsh-dh-enginecard' }, [
        h('div', { key: 'top', className: 'dsh-dh-cardtop' }, [
          h('div', { key: 'name', className: 'dsh-dh-cardname' }, [
            h('span', { key: 'mark', className: 'dsh-dh-mark is-engine' }, '✓'),
            h('span', { key: 'text', className: 'dsh-dh-namecol' }, [
              h('span', { key: 'n', className: 'dsh-dh-name' }, engine.name),
              h('span', { key: 'v', className: 'dsh-dh-vendor' }, engine.vendor),
            ]),
          ]),
          h('span', { key: 'role', className: 'dsh-dh-badge is-role' }, labelFrom(catalog.roles, engine.role)),
        ]),
        h('p', { key: 'summary', className: 'dsh-dh-summary' }, engine.summary),
        h('div', { key: 'flow', className: 'dsh-dh-flow' }, [
          h('div', { key: 'in', className: 'dsh-dh-flowcol' }, [
            h('span', { key: 'l', className: 'dsh-dh-flowlabel' }, t('engine.inputs')),
            h('div', { key: 'c', className: 'dsh-dh-chiprow' }, (engine.inputs || []).map(function (item) {
              return h(Chip, { key: item }, item)
            })),
          ]),
          h('span', { key: 'arrow', className: 'dsh-dh-flowarrow' }, h(Icon, { name: 'arrow', size: 14 })),
          h('div', { key: 'out', className: 'dsh-dh-flowcol' }, [
            h('span', { key: 'l', className: 'dsh-dh-flowlabel' }, t('engine.outputs')),
            h('div', { key: 'c', className: 'dsh-dh-chiprow' }, (engine.outputs || []).map(function (item) {
              return h(Chip, { key: item }, item)
            })),
          ]),
        ]),
        h('div', { key: 'foot', className: 'dsh-dh-cardfoot' }, [
          h('div', { key: 'fit', className: 'dsh-dh-fitwrap' }, [
            h(FitDots, { key: 'd', value: engine.frontendFit }),
            h('span', { key: 'l', className: 'dsh-dh-confidence' }, engine.license),
          ]),
          h('div', { key: 'actions', className: 'dsh-dh-cardactions' }, [
            h(Button, { key: 'docs', size: 'xs', icon: 'external', onClick: function () { openExternal(engine.docs) } }, t('card.docs')),
          ]),
        ]),
      ])
    }

    // ------------------------------------------------------------------ bridge

    function BridgeView(props) {
      const t = props.t
      const catalog = props.catalog
      const systems = props.systems
      const [systemId, setSystemId] = useState(props.initialSystemId)
      const [format, setFormat] = useState('css')
      const [prefix, setPrefix] = useState('ds')
      const [naming, setNaming] = useState('kebab')
      const [dark, setDark] = useState(true)
      const [state, setState] = useState({ status: 'idle', result: null, error: '' })
      const [activeFile, setActiveFile] = useState(0)
      const [copied, setCopied] = useState('')
      const [nonce, setNonce] = useState(0)
      const requestSeq = useRef(0)
      const copyTimer = useRef(null)

      const system = systems.find(function (entry) { return entry.id === systemId })

      useEffect(function () {
        if (systemId === '') return undefined
        const seq = requestSeq.current + 1
        requestSeq.current = seq
        const controller = new AbortController()
        const timer = setTimeout(function () {
          setState(function (previous) { return { status: previous.result === null ? 'loading' : 'refreshing', result: previous.result, error: '' } })
          fetch(BRIDGE_URL, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify({ systemId: systemId, format: format, prefix: prefix, naming: naming, dark: dark }),
            signal: controller.signal,
          })
            .then(function (response) { return response.json() })
            .then(function (body) {
              if (requestSeq.current !== seq) return
              if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : t('bridge.failed'))
              setActiveFile(0)
              setState({ status: 'ready', result: body, error: '' })
            })
            .catch(function (error) {
              if (requestSeq.current !== seq) return
              if (error && error.name === 'AbortError') return
              setState({ status: 'error', result: null, error: String(error && error.message ? error.message : error) })
            })
        }, 160)
        return function () {
          clearTimeout(timer)
          controller.abort()
        }
      }, [systemId, format, prefix, naming, dark, nonce, t])

      const result = state.result
      const busy = state.status === 'loading' || state.status === 'refreshing'
      const files = result === null ? [] : arrayOf(result.files)
      const active = files[Math.min(activeFile, Math.max(0, files.length - 1))]

      function notifyCopy(text, name) {
        copyText(text).then(function (ok) {
          if (!ok) {
            try {
              const pre = document.querySelector('.dsh-dh-preview .dsh-dh-pre')
              if (pre !== null && pre !== undefined) {
                const range = document.createRange()
                range.selectNodeContents(pre)
                const selection = window.getSelection()
                selection.removeAllRanges()
                selection.addRange(range)
              }
            } catch (error) { /* selection is best-effort */ }
            props.notify('err', t('toast.copySelected'))
            return
          }
          props.notify('ok', t('toast.copyOk'))
          setCopied(name === undefined ? '' : name)
          if (copyTimer.current !== null) clearTimeout(copyTimer.current)
          copyTimer.current = setTimeout(function () { setCopied('') }, 1600)
        })
      }

      useEffect(function () {
        return function () { if (copyTimer.current !== null) clearTimeout(copyTimer.current) }
      }, [])

      return h('div', { className: 'dsh-dh-view' }, [
        h('div', { key: 'layout', className: 'dsh-dh-bridge' }, [
          h('aside', { key: 'controls', className: 'dsh-dh-panel dsh-dh-controls' }, [
            h(SectionTitle, { key: 'ct', title: t('bridge.settings') }),
            h('div', { key: 'source', className: 'dsh-dh-field' }, [
              h('span', { key: 'l', className: 'dsh-dh-fieldlabel' }, t('bridge.source')),
              h(SelectBox, {
                key: 's',
                label: t('bridge.source'),
                showLabel: false,
                value: systemId,
                onChange: setSystemId,
                options: systems.map(function (entry) { return { id: entry.id, label: entry.name } }),
              }),
            ]),
            system === undefined ? null : h('div', { key: 'sysmeta', className: 'dsh-dh-sysmeta' }, [
              h('div', { key: 'vendor', className: 'dsh-dh-sysrow' }, [
                h('span', { key: 'l' }, system.vendor),
                h('span', { key: 'r' }, system.license),
              ]),
              h('div', { key: 'model', className: 'dsh-dh-sysmodel' }, system.tokenModel),
              h('div', { key: 'fit', className: 'dsh-dh-sysrow' }, [
                h('span', { key: 'l' }, t('compare.fit')),
                h(FitDots, { key: 'd', value: system.frontendFit }),
              ]),
              h('div', { key: 'conf', className: 'dsh-dh-sysrow' }, [
                h('span', { key: 'l' }, t('detail.confidence')),
                h('span', {
                  key: 'b',
                  className: 'dsh-dh-badge ' + (system.mappingConfidence === 'high' ? 'is-open' : 'is-commercial'),
                }, system.mappingConfidence === 'high' ? t('card.confidence.high') : t('card.confidence.partial')),
              ]),
            ]),
            h('div', { key: 'format', className: 'dsh-dh-field' }, [
              h('span', { key: 'l', className: 'dsh-dh-fieldlabel' }, t('bridge.format')),
              h('div', { key: 'chips', className: 'dsh-dh-chiprow' }, arrayOf(catalog.formats).map(function (entry) {
                return h(Chip, {
                  key: entry.id,
                  active: format === entry.id,
                  onClick: function () { setFormat(entry.id) },
                }, entry.label)
              })),
              h('span', { key: 'hint', className: 'dsh-dh-fieldhint' }, formatHint(catalog, format)),
            ]),
            h('div', { key: 'tokensettings', className: 'dsh-dh-fieldrow' }, [
              h('div', { key: 'prefix', className: 'dsh-dh-field is-grow' }, [
                h('span', { key: 'l', className: 'dsh-dh-fieldlabel' }, t('bridge.prefix')),
                h(TextInput, { value: prefix, onChange: setPrefix, label: t('bridge.prefix'), placeholder: 'ds' }),
              ]),
              h('div', { key: 'naming', className: 'dsh-dh-field' }, [
                h('span', { key: 'l', className: 'dsh-dh-fieldlabel' }, t('bridge.naming')),
                h('div', { key: 'seg', className: 'dsh-dh-segment' }, arrayOf(catalog.namings).map(function (entry) {
                  return h('button', {
                    key: entry.id,
                    type: 'button',
                    className: 'dsh-dh-segbtn' + (naming === entry.id ? ' is-on' : ''),
                    onClick: function () { setNaming(entry.id) },
                    style: outline({ border: 'none', background: 'transparent', font: 'inherit' }),
                  }, entry.id)
                })),
              ]),
            ]),
            h('div', { key: 'dark', className: 'dsh-dh-fieldrow' }, [
              h(Switch, { checked: dark, onChange: setDark, label: t('bridge.dark') }),
            ]),
            result === null || !Array.isArray(result.warnings) || result.warnings.length === 0 ? null
              : h('div', { key: 'warn', className: 'dsh-dh-warnbox' }, [
                h('div', { key: 'wt', className: 'dsh-dh-warnhead' }, [h(Icon, { key: 'i', name: 'warn', size: 13 }), h('span', { key: 't' }, t('bridge.warning'))]),
                h('ul', { key: 'ul', className: 'dsh-dh-warnlist' }, result.warnings.map(function (text, index) {
                  return h('li', { key: index }, text)
                })),
              ]),
          ]),
          h('section', { key: 'preview', className: 'dsh-dh-panel dsh-dh-preview' }, [
            h('div', { key: 'top', className: 'dsh-dh-previewtop' }, [
              h('div', { key: 'label', className: 'dsh-dh-panelhead' }, [
                h('span', { key: 't', className: 'dsh-dh-paneltitle' }, t('bridge.result')),
                busy ? h('span', { key: 'b', className: 'dsh-dh-busy' }, t('bridge.generating')) : null,
              ]),
              h('div', { key: 'actions', className: 'dsh-dh-previewactions' }, [
                h(Button, {
                  key: 'copy',
                  size: 'xs',
                  icon: copied === (active === undefined ? '' : active.name) ? 'check' : 'copy',
                  title: t('bridge.copy'),
                  disabled: active === undefined,
                  onClick: function () { if (active !== undefined) notifyCopy(active.content, active.name) },
                }, copied === (active === undefined ? '' : active.name) ? t('bridge.copied') : t('bridge.copy')),
                h(Button, {
                  key: 'dl',
                  size: 'xs',
                  icon: 'download',
                  disabled: active === undefined,
                  onClick: function () {
                    if (active === undefined) return
                    const ok = downloadFile(active.name, active.content)
                    props.notify(ok ? 'ok' : 'err', ok ? t('toast.downloadOk') : t('toast.copyFail'))
                  },
                }, t('bridge.download')),
              ]),
            ]),
            state.status === 'error'
              ? h('div', { key: 'err', className: 'dsh-dh-errorbox' }, [
                h('div', { key: 't' }, t('bridge.failed')),
                h('div', { key: 'm', className: 'dsh-dh-errmsg' }, state.error),
                h(Button, { key: 'r', size: 'xs', icon: 'refresh', onClick: function () { setNonce(nonce + 1) } }, t('common.retry')),
              ])
              : result === null
                ? h('div', { key: 'idle', className: 'dsh-dh-empty' }, busy ? t('bridge.generating') : t('bridge.empty'))
                : h('div', { key: 'ready', className: 'dsh-dh-previewbody' }, [
                  h('div', { key: 'tabs', className: 'dsh-dh-filetabs' }, files.map(function (file, index) {
                    const on = active !== undefined && file.name === active.name
                    return h('button', {
                      key: file.name,
                      type: 'button',
                      className: 'dsh-dh-filetab' + (on ? ' is-on' : ''),
                      onClick: function () { setActiveFile(index) },
                      style: outline({ border: 'none', background: 'transparent', font: 'inherit' }),
                    }, [h('span', { key: 'n' }, file.name), h('span', { key: 'l', className: 'dsh-dh-filelang' }, file.language)])
                  })),
                  h('div', { key: 'codebox', className: 'dsh-dh-codebox' }, [
                    h('pre', { key: 'pre', className: 'dsh-dh-pre' }, h('code', null, active === undefined ? '' : active.content)),
                  ]),
                  h('div', { key: 'meta', className: 'dsh-dh-previewmeta' },
                    String((result.system && result.system.name) || '') + ' → ' + String(result.formatLabel || format) +
                    ' · ' + String(result.naming || naming) + ' · --' + String(result.prefix || prefix) + '-*'),
                ]),
          ]),
        ]),
        result === null ? null : h('div', { key: 'bottom', className: 'dsh-dh-detailgrid' }, [
          h('section', { key: 'map', className: 'dsh-dh-panel' }, [
            h(SectionTitle, { key: 't', title: t('bridge.mapping'), hint: result.system === undefined || result.system === null ? '' : result.system.note }),
            h('div', { key: 'table', className: 'dsh-dh-tablewrap' }, h('table', { className: 'dsh-dh-table' }, [
              h('thead', { key: 'h' }, h('tr', null, [
                h('th', { key: 's' }, t('bridge.slot')),
                h('th', { key: 'm' }, t('bridge.semantic')),
                h('th', { key: 'st' }, t('bridge.sourceToken')),
                h('th', { key: 'tt' }, t('bridge.target')),
              ])),
              h('tbody', { key: 'b' }, arrayOf(result.slots).map(function (slot) {
                return h('tr', { key: slot.id }, [
                  h('td', { key: 'a' }, h('code', { className: 'dsh-dh-code' }, slot.id)),
                  h('td', { key: 'b' }, slot.label),
                  h('td', { key: 'c' }, slot.sourceToken === '' ? h('span', { className: 'dsh-dh-muted' }, t('detail.unmapped')) : h('code', { className: 'dsh-dh-code' }, slot.sourceToken)),
                  h('td', { key: 'd' }, h('code', { className: 'dsh-dh-code' }, slot.cssVar)),
                ])
              })),
            ])),
          ]),
          h('section', { key: 'steps', className: 'dsh-dh-panel' }, [
            h(SectionTitle, { key: 't', title: t('bridge.steps') }),
            h('ol', { key: 'ol', className: 'dsh-dh-steps' }, arrayOf(result.steps).map(function (step, index) {
              return h('li', { key: index }, [
                h('span', { key: 'n', className: 'dsh-dh-stepnum' }, String(index + 1)),
                h('span', { key: 'c', className: 'dsh-dh-stepcol' }, [
                  h('strong', { key: 't', className: 'dsh-dh-steptitle' }, step.title),
                  h('span', { key: 'd', className: 'dsh-dh-stepdetail' }, step.detail),
                ]),
              ])
            })),
          ]),
        ]),
      ])
    }

    function formatHint(catalog, formatId) {
      const found = arrayOf(catalog.formats).find(function (entry) { return entry.id === formatId })
      return found === undefined ? '' : found.hint
    }

    // ----------------------------------------------------------------- compare

    function CompareView(props) {
      const t = props.t
      const catalog = props.catalog
      const systems = props.systems
      const engines = props.engines
      const picked = props.compare
        .map(function (id) { return systems.find(function (entry) { return entry.id === id }) })
        .filter(function (entry) { return entry !== undefined })

      if (picked.length === 0) {
        return h('div', { className: 'dsh-dh-view' }, h('div', { key: 'empty', className: 'dsh-dh-emptybox' }, [
          h('div', { key: 'i', className: 'dsh-dh-emptyicon' }, h(Icon, { name: 'compare', size: 22 })),
          h('h2', { key: 't', className: 'dsh-dh-h2' }, t('compare.title')),
          h('p', { key: 's', className: 'dsh-dh-sub' }, t('compare.subtitle')),
          h('p', { key: 'e', className: 'dsh-dh-muted' }, t('compare.empty')),
          h(Button, { key: 'b', kind: 'primary', icon: 'grid', onClick: props.onGoPick }, t('compare.goPick')),
        ]))
      }

      const rows = [
        {
          label: t('compare.license'),
          render: function (system) { return system.license + ' · ' + (system.licenseType === 'open' ? t('license.open') : t('license.commercial')) },
        },
        {
          label: t('compare.frameworks'),
          render: function (system) { return chips((system.frameworks || []).map(function (id) { return labelFrom(catalog.frameworks, id) })) },
        },
        {
          label: t('compare.platforms'),
          render: function (system) { return (system.platforms || []).join(' · ') },
        },
        {
          label: t('compare.tokenModel'),
          render: function (system) { return h('span', { className: 'dsh-dh-celltext' }, system.tokenModel) },
        },
        {
          label: t('compare.tokenLayers'),
          render: function (system) { return chips(system.tokenLayers || []) },
        },
        {
          label: t('compare.tokenFormats'),
          render: function (system) { return chips((system.tokenFormats || []).map(function (id) { return labelFrom(catalog.formatLabels, id) })) },
        },
        {
          label: t('compare.components'),
          render: function (system) { return system.components > 0 ? String(system.components) : t('common.none') },
        },
        {
          label: t('compare.fit'),
          render: function (system) { return h('span', { className: 'dsh-dh-inlinefit' }, [h(FitDots, { key: 'd', value: system.frontendFit }), h('span', { key: 'n', className: 'dsh-dh-muted' }, String(system.frontendFit) + '/5')]) },
        },
        {
          label: t('compare.engines'),
          render: function (system) {
            return (system.engines || []).map(function (id) {
              const engine = engines.find(function (entry) { return entry.id === id })
              return engine === undefined ? id : engine.name
            }).join(' · ')
          },
        },
        {
          label: t('compare.docs'),
          render: function (system) { return h(Button, { size: 'xs', icon: 'external', onClick: function () { openExternal(system.docs) } }, t('common.open')) },
        },
      ]

      return h('div', { className: 'dsh-dh-view' }, [
        h('div', { key: 'head', className: 'dsh-dh-pagehead' }, [
          h('div', { key: 'text' }, [
            h('h2', { key: 't', className: 'dsh-dh-h2' }, t('compare.title')),
            h('p', { key: 's', className: 'dsh-dh-sub' }, t('compare.subtitle')),
          ]),
          h('div', { key: 'actions', className: 'dsh-dh-pageactions' }, [
            h(Button, { key: 'pick', size: 'sm', icon: 'grid', onClick: props.onGoPick }, t('compare.goPick')),
            h(Button, { key: 'clear', size: 'sm', icon: 'close', onClick: props.onClear }, t('compare.clear')),
          ]),
        ]),
        h('div', { key: 'table', className: 'dsh-dh-tablewrap' }, h('table', { className: 'dsh-dh-table dsh-dh-compare' }, [
          h('thead', { key: 'h' }, h('tr', null, [h('th', { key: 'row' }, '')].concat(picked.map(function (system) {
            return h('th', { key: system.id }, [
              h('div', { key: 'n', className: 'dsh-dh-comparename' }, system.name),
              h('div', { key: 'v', className: 'dsh-dh-vendor' }, system.vendor),
              h(Button, {
                key: 'rm',
                size: 'xs',
                icon: 'close',
                onClick: function () { props.onRemove(system.id) },
                style: { marginTop: 6 },
              }, t('compare.remove')),
            ])
          })))),
          h('tbody', { key: 'b' }, rows.map(function (row) {
            return h('tr', { key: row.label }, [h('th', { key: 'l', scope: 'row' }, row.label)].concat(picked.map(function (system) {
              return h('td', { key: system.id }, row.render(system))
            })))
          })),
        ])),
      ])
    }

    function chips(values) {
      return h('div', { className: 'dsh-dh-chiprow' }, values.map(function (value) {
        return h(Chip, { key: value }, value)
      }))
    }

    // --------------------------------------------------------------- workbench

    function workbenchFileUrl(project, id, index) {
      const params = new URLSearchParams()
      if (typeof id === 'string' && id.startsWith('asset:')) {
        params.set('id', id.slice(6))
        if (index !== undefined && index !== null && String(index) !== '') params.set('fileId', String(index))
        return '/design-hub/assets/file?' + params.toString()
      }
      if (typeof project === 'string' && project !== '') params.set('project', project)
      params.set('id', id)
      params.set('index', String(index))
      return '/design-hub/workbench/file?' + params.toString()
    }

    function workbenchThumbUrl(project, id, index) {
      if (typeof id === 'string' && id.startsWith('asset:')) return '/design-hub/assets/thumb?id=' + encodeURIComponent(id.slice(6))
      const params = new URLSearchParams()
      if (typeof project === 'string' && project !== '') params.set('project', project)
      params.set('id', id)
      params.set('index', String(index))
      return WORKBENCH_THUMB_URL + '?' + params.toString()
    }

    function modelGeometryUrl(project, id) {
      const params = new URLSearchParams()
      if (typeof project === 'string' && project !== '') params.set('project', project)
      params.set('id', id)
      return '/design-hub/model/geometry?' + params.toString()
    }

    function sessionFileAddress(sessionId, path) {
      const normalized = String(path).replace(/\\/g, '/').replace(/^(?:\.\/)+/, '')
      const encoded = normalized.split('/').map(function (segment) {
        return encodeURIComponent(segment).replace(/%3A/gi, ':')
      }).join('/')
      return 'dsh-resource://file/session/' + encodeURIComponent(sessionId).replace(/%3A/gi, ':') + '/' + encoded
    }

    function workbenchTime(value) {
      if (typeof value !== 'string' || value === '') return ''
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return value
      return date.toLocaleString()
    }

    function downloadBlob(blob, filename) {
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = filename
      anchor.rel = 'noopener'
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      setTimeout(function () { URL.revokeObjectURL(url) }, 2000)
    }

    function safeFilename(value) {
      return String(value || 'canvas').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '-').slice(0, 60) || 'canvas'
    }

    function escapeHtml(value) {
      return String(value === undefined || value === null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
    }

    function canvasBounds(board) {
      const nodes = board === null ? [] : arrayOf(board.nodes)
      const frames = board === null ? [] : arrayOf(board.frames)
      const rects = nodes.map(function (node) { return { x: node.x, y: node.y, w: node.w || 240, h: node.h || 190 } })
        .concat(frames.map(function (frame) { return { x: frame.x, y: frame.y, w: frame.w, h: frame.h } }))
      if (rects.length === 0) return undefined
      const minX = Math.min.apply(null, rects.map(function (rect) { return rect.x }))
      const minY = Math.min.apply(null, rects.map(function (rect) { return rect.y }))
      const maxX = Math.max.apply(null, rects.map(function (rect) { return rect.x + rect.w }))
      const maxY = Math.max.apply(null, rects.map(function (rect) { return rect.y + rect.h }))
      return { minX: minX, minY: minY, maxX: maxX, maxY: maxY, width: maxX - minX, height: maxY - minY }
    }

    function blobDataUrl(blob) {
      return new Promise(function (resolve, reject) {
        const reader = new FileReader()
        reader.onload = function () { resolve(String(reader.result)) }
        reader.onerror = function () { reject(reader.error || new Error('read failed')) }
        reader.readAsDataURL(blob)
      })
    }

    function loadCanvasImage(url) {
      return new Promise(function (resolve) {
        const image = new Image()
        image.onload = function () { resolve(image) }
        image.onerror = function () { resolve(null) }
        image.src = url
      })
    }

    function roundRectPath(ctx, x, y, w, h, radius) {
      const r = Math.min(radius, w / 2, h / 2)
      ctx.beginPath()
      ctx.moveTo(x + r, y)
      ctx.arcTo(x + w, y, x + w, y + h, r)
      ctx.arcTo(x + w, y + h, x, y + h, r)
      ctx.arcTo(x, y + h, x, y, r)
      ctx.arcTo(x, y, x + w, y, r)
      ctx.closePath()
    }

    function StatusPill(props) {
      return h('span', {
        className: 'dsh-dh-wb-status is-' + String(props.status || 'draft'),
        title: props.label,
      }, props.label)
    }

    function CanvasView(props) {
      const t = props.t
      const artifacts = arrayOf(props.artifacts)
      const [assetArtifacts, setAssetArtifacts] = useState([])
      const artifactById = new Map(artifacts.concat(assetArtifacts).map(function (artifact) { return [artifact.id, artifact] }))
      const [board, setBoard] = useState(null)
      const [view, setView] = useState({ x: 0, y: 0, zoom: 1 })
      const [status, setStatus] = useState('loading')
      const [error, setError] = useState('')
      const [saving, setSaving] = useState(false)
      const [diagram, setDiagram] = useState('grid')
      const [selectedNodeIds, setSelectedNodeIds] = useState([])
      const [selectedFrameId, setSelectedFrameId] = useState(null)
      const [selectedEdgeId, setSelectedEdgeId] = useState(null)
      const [editingFrameId, setEditingFrameId] = useState(null)
      const [frameTitleDraft, setFrameTitleDraft] = useState('')
      const [marquee, setMarquee] = useState(null)
      const [exporting, setExporting] = useState(false)
      const [archiveOpen, setArchiveOpen] = useState(false)
      const [archives, setArchives] = useState({ status: 'idle', boards: [], error: '' })
      const [archiveBusy, setArchiveBusy] = useState(false)
      const selectedRef = useRef([])
      const selectedFrameRef = useRef(null)
      const selectedEdgeRef = useRef(null)
      const spaceRef = useRef(false)
      const boardRef = useRef(null)
      const viewRef = useRef(view)
      const dragRef = useRef(null)
      const saveTimer = useRef(null)
      const canvasRef = useRef(null)

      function applyBoard(next) {
        boardRef.current = next
        setBoard(next)
        const nextView = next && next.viewport !== undefined ? next.viewport : { x: 0, y: 0, zoom: 1 }
        viewRef.current = nextView
        setView(nextView)
      }

      function applyView(next) {
        viewRef.current = next
        setView(next)
      }

      function setSelection(nodeIds, frameId) {
        const nextIds = Array.isArray(nodeIds) ? nodeIds.filter(function (id, index, list) { return list.indexOf(id) === index }) : []
        selectedRef.current = nextIds
        selectedFrameRef.current = frameId === undefined ? null : frameId
        selectedEdgeRef.current = null
        setSelectedNodeIds(nextIds)
        setSelectedFrameId(frameId === undefined ? null : frameId)
        setSelectedEdgeId(null)
      }

      function selectEdge(edgeId) {
        selectedRef.current = []
        selectedFrameRef.current = null
        selectedEdgeRef.current = edgeId
        setSelectedNodeIds([])
        setSelectedFrameId(null)
        setSelectedEdgeId(edgeId)
      }

      function toggleNodeSelection(nodeId) {
        const current = selectedRef.current
        setSelection(current.indexOf(nodeId) === -1 ? current.concat(nodeId) : current.filter(function (id) { return id !== nodeId }), null)
      }

      function selectAllNodes() {
        const current = boardRef.current
        if (current === null) return
        setSelection(current.nodes.map(function (node) { return node.id }), null)
      }

      function scheduleSave() {
        if (saveTimer.current !== null) clearTimeout(saveTimer.current)
        saveTimer.current = setTimeout(function () { persist() }, 500)
      }

      function persist() {
        const current = boardRef.current
        if (current === null) return
        const payload = Object.assign({}, current, { viewport: viewRef.current })
        boardRef.current = payload
        setSaving(true)
        fetch(WORKBENCH_CANVAS_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ action: 'save', project: props.project, board: payload }),
        })
          .then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + String(response.status))
            return response.json()
          })
          .then(function (body) {
            if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'canvas save failed')
            applyBoard(body.board)
            setSaving(false)
          })
          .catch(function (cause) {
            setSaving(false)
            props.onNotify('warn', String(cause && cause.message ? cause.message : cause))
          })
      }

      useEffect(function () {
        let cancelled = false
        fetch('/design-hub/assets?limit=100', { headers: { accept: 'application/json' } })
          .then(function (response) { return response.json() })
          .then(function (body) {
            if (cancelled || body === null || body.ok !== true || !Array.isArray(body.assets)) return
            setAssetArtifacts(body.assets.map(function (asset) {
              return {
                id: 'asset:' + asset.id,
                assetId: asset.id,
                title: asset.title,
                kind: asset.kind === 'image' ? 'image' : 'asset',
                status: asset.status,
                createdAt: asset.updatedAt,
                files: asset.primaryFileId ? [{ index: asset.primaryFileId, mime: asset.mime }] : [],
              }
            }))
          })
          .catch(function () { /* assets are optional */ })
        return function () { cancelled = true }
      }, [])

      useEffect(function () {
        let cancelled = false
        setStatus('loading')
        setError('')
        const params = new URLSearchParams()
        if (typeof props.project === 'string' && props.project !== '') params.set('project', props.project)
        fetch(WORKBENCH_CANVAS_URL + (params.toString() === '' ? '' : '?' + params.toString()), {
          headers: { accept: 'application/json' },
        })
          .then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + String(response.status))
            return response.json()
          })
          .then(function (body) {
            if (cancelled) return undefined
            if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'canvas unavailable')
            if (body.board !== null && body.board !== undefined) {
              applyBoard(body.board)
              setStatus('ready')
              return undefined
            }
            if (artifacts.length === 0) {
              setStatus('empty')
              return undefined
            }
            return fetch(WORKBENCH_CANVAS_URL, {
              method: 'POST',
              headers: { 'content-type': 'application/json', accept: 'application/json' },
              body: JSON.stringify({
                action: 'create',
                project: props.project,
                title: t('canvas.title'),
                artifactIds: artifacts.map(function (artifact) { return artifact.id }),
              }),
            })
              .then(function (response) {
                if (!response.ok) throw new Error('HTTP ' + String(response.status))
                return response.json()
              })
              .then(function (created) {
                if (cancelled) return
                if (created === null || created.ok !== true) throw new Error(created && created.error ? created.error : 'canvas create failed')
                applyBoard(created.board)
                setStatus('ready')
              })
          })
          .catch(function (cause) {
            if (cancelled) return
            setError(String(cause && cause.message ? cause.message : cause))
            setStatus('error')
          })
        return function () { cancelled = true }
      }, [props.project])

      useEffect(function () {
        const boardId = board === null || board === undefined ? '' : String(board.id || '')
        if (boardId === '') return undefined
        const timer = setInterval(function () {
          if (dragRef.current !== null) return
          const params = new URLSearchParams()
          if (typeof props.project === 'string' && props.project !== '') params.set('project', props.project)
          params.set('id', boardId)
          fetch(WORKBENCH_CANVAS_URL + '?' + params.toString(), { headers: { accept: 'application/json' } })
            .then(function (response) { return response.ok ? response.json() : null })
            .then(function (body) {
              if (body === null || body.ok !== true || body.board === undefined || body.board === null) return
              const current = boardRef.current
              if (current !== null && current.updatedAt === body.board.updatedAt) return
              boardRef.current = body.board
              setBoard(body.board)
            })
            .catch(function () { /* polling is best-effort */ })
        }, 4000)
        return function () { clearInterval(timer) }
      }, [board === null ? '' : String(board.id || ''), props.project])

      useEffect(function () {
        if (saveTimer.current !== null) clearTimeout(saveTimer.current)
        return function () {
          if (saveTimer.current !== null) clearTimeout(saveTimer.current)
        }
      }, [])

      useEffect(function () {
        const element = canvasRef.current
        if (element === null) return undefined
        function handleWheel(event) {
          if (event.target && typeof event.target.closest === 'function' && event.target.closest('.dsh-dh-canvas-inspector') !== null) return
          event.preventDefault()
          const current = viewRef.current
          const nextZoom = Math.max(0.25, Math.min(2.5, current.zoom * (event.deltaY > 0 ? 0.9 : 1.1)))
          const rect = element.getBoundingClientRect()
          const px = event.clientX - rect.left
          const py = event.clientY - rect.top
          const worldX = (px - current.x) / current.zoom
          const worldY = (py - current.y) / current.zoom
          applyView({ x: px - worldX * nextZoom, y: py - worldY * nextZoom, zoom: nextZoom })
          scheduleSave()
        }
        element.addEventListener('wheel', handleWheel, { passive: false })
        return function () { element.removeEventListener('wheel', handleWheel) }
      }, [])

      function makeNode(artifact, index) {
        return {
          id: 'node-' + artifact.id.split('-').join('').slice(0, 12) + '-' + String(index),
          artifactId: artifact.id,
          x: (index % 4) * 290,
          y: Math.floor(index / 4) * 240,
          w: 240,
          h: 190,
        }
      }

      function missingArtifacts() {
        const existing = new Set((boardRef.current === null ? [] : boardRef.current.nodes).map(function (node) { return node.artifactId }))
        return artifacts.filter(function (artifact) { return existing.has(artifact.id) === false })
      }

      function autoLayoutBoard(next, sourceArtifacts) {
        const sorted = next.nodes.slice().sort(function (left, right) {
          const leftArtifact = sourceArtifacts.get(left.artifactId)
          const rightArtifact = sourceArtifacts.get(right.artifactId)
          return String(leftArtifact === undefined ? '' : leftArtifact.createdAt).localeCompare(String(rightArtifact === undefined ? '' : rightArtifact.createdAt))
        })
        sorted.forEach(function (node, index) {
          node.x = (index % 4) * 290
          node.y = Math.floor(index / 4) * 240
        })
        next.nodes = sorted
        next.frames = []
        next.viewport = { x: 0, y: 0, zoom: 1 }
        return next
      }

      function addAll() {
        const current = boardRef.current
        if (current === null) {
          if (artifacts.length === 0) return
          fetch(WORKBENCH_CANVAS_URL, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify({
              action: 'create',
              project: props.project,
              title: t('canvas.title'),
              artifactIds: artifacts.map(function (artifact) { return artifact.id }),
            }),
          })
            .then(function (response) {
              if (!response.ok) throw new Error('HTTP ' + String(response.status))
              return response.json()
            })
            .then(function (body) {
              if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'canvas create failed')
              applyBoard(body.board)
              setStatus('ready')
            })
            .catch(function (cause) {
              props.onNotify('warn', String(cause && cause.message ? cause.message : cause))
            })
          return
        }
        const missing = missingArtifacts()
        if (missing.length === 0) return
        const next = Object.assign({}, current, { nodes: current.nodes.slice() })
        missing.forEach(function (artifact) { next.nodes.push(makeNode(artifact, next.nodes.length)) })
        applyBoard(autoLayoutBoard(next, artifactById))
        scheduleSave()
      }

      function autoLayoutNow() {
        const current = boardRef.current
        if (current === null) return
        fetch(WORKBENCH_CANVAS_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({
            action: 'autoLayout',
            project: props.project,
            id: current.id,
            board: Object.assign({}, current, { viewport: viewRef.current }),
            groupBy: diagram.indexOf('group-') === 0 ? diagram.slice(6) : undefined,
            layout: diagram === 'architecture' || diagram === 'force' || diagram === 'tree' ? diagram : undefined,
          }),
        })
          .then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + String(response.status))
            return response.json()
          })
          .then(function (body) {
            if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'canvas layout failed')
            applyBoard(body.board)
          })
          .catch(function (cause) {
            props.onNotify('warn', String(cause && cause.message ? cause.message : cause))
          })
      }

      function newBoard() {
        fetch(WORKBENCH_CANVAS_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ action: 'create', project: props.project, title: t('canvas.title') }),
        })
          .then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + String(response.status))
            return response.json()
          })
          .then(function (body) {
            if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'canvas create failed')
            applyBoard(body.board)
            setStatus('ready')
          })
          .catch(function (cause) {
            props.onNotify('warn', String(cause && cause.message ? cause.message : cause))
          })
      }

      function loadArchives() {
        const params = new URLSearchParams()
        if (typeof props.project === 'string' && props.project !== '') params.set('project', props.project)
        setArchives({ status: 'loading', boards: [], error: '' })
        fetch('/design-hub/canvas/archives?' + params.toString(), { headers: { accept: 'application/json' } })
          .then(function (response) { return response.json().then(function (body) { return { ok: response.ok, body: body } }) })
          .then(function (result) {
            if (result.ok !== true || result.body === null || result.body.ok !== true) throw new Error(result.body && result.body.error ? result.body.error : 'archives failed')
            setArchives({ status: 'ready', boards: result.body.boards || [], error: '' })
          })
          .catch(function (cause) { setArchives({ status: 'error', boards: [], error: String(cause && cause.message ? cause.message : cause) }) })
      }

      function restoreArchive(id) {
        setArchiveBusy(true)
        fetch('/design-hub/canvas/archive/restore', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ project: props.project, id }),
        })
          .then(function (response) { return response.json().then(function (body) { return { ok: response.ok, body: body } }) })
          .then(function (result) {
            if (result.ok !== true || result.body === null || result.body.ok !== true) throw new Error(result.body && result.body.error ? result.body.error : 'restore failed')
            props.onNotify('ok', t('canvas.archiveRestored'))
            loadArchives()
          })
          .catch(function (cause) { props.onNotify('warn', String(cause && cause.message ? cause.message : cause)) })
          .finally(function () { setArchiveBusy(false) })
      }

      function purgeArchives(options) {
        if (typeof window !== 'undefined' && typeof window.confirm === 'function' && window.confirm(t('canvas.archivePurgeConfirm')) === false) return
        setArchiveBusy(true)
        fetch('/design-hub/canvas/archive/purge', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify(Object.assign({ project: props.project }, options)),
        })
          .then(function (response) { return response.json().then(function (body) { return { ok: response.ok, body: body } }) })
          .then(function (result) {
            if (result.ok !== true || result.body === null || result.body.ok !== true) throw new Error(result.body && result.body.error ? result.body.error : 'purge failed')
            props.onNotify('ok', t('canvas.archivePurged') + ' · ' + String(result.body.removed.length))
            loadArchives()
          })
          .catch(function (cause) { props.onNotify('warn', String(cause && cause.message ? cause.message : cause)) })
          .finally(function () { setArchiveBusy(false) })
      }

      function buildCatalogGraph() {
        fetch(WORKBENCH_CANVAS_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ action: 'buildCatalog', project: props.project, title: t('canvas.catalogGraph') }),
        })
          .then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + String(response.status))
            return response.json()
          })
          .then(function (body) {
            if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'catalog graph failed')
            applyBoard(body.board)
            setStatus('ready')
          })
          .catch(function (cause) {
            props.onNotify('warn', String(cause && cause.message ? cause.message : cause))
          })
      }

      function fitView() {
        const current = boardRef.current
        if (current === null || current.nodes.length === 0) return
        const rects = current.nodes.map(function (node) { return { x: node.x, y: node.y, w: node.w || 240, h: node.h || 190 } })
          .concat(arrayOf(current.frames).map(function (frame) { return { x: frame.x, y: frame.y, w: frame.w, h: frame.h } }))
        const minX = Math.min.apply(null, rects.map(function (rect) { return rect.x }))
        const minY = Math.min.apply(null, rects.map(function (rect) { return rect.y }))
        const maxX = Math.max.apply(null, rects.map(function (rect) { return rect.x + rect.w }))
        const maxY = Math.max.apply(null, rects.map(function (rect) { return rect.y + rect.h }))
        const width = canvasRef.current === null ? 800 : canvasRef.current.clientWidth
        const height = canvasRef.current === null ? 520 : canvasRef.current.clientHeight
        const zoom = Math.max(0.25, Math.min(1.5, Math.min((width - 100) / Math.max(1, maxX - minX), (height - 100) / Math.max(1, maxY - minY))))
        applyView({ x: 50 - minX * zoom, y: 50 - minY * zoom, zoom: zoom })
        scheduleSave()
      }

      function screenToWorld(clientX, clientY) {
        const rect = canvasRef.current === null ? { left: 0, top: 0 } : canvasRef.current.getBoundingClientRect()
        return {
          x: (clientX - rect.left - viewRef.current.x) / viewRef.current.zoom,
          y: (clientY - rect.top - viewRef.current.y) / viewRef.current.zoom,
        }
      }

      function nodeRects(boardValue) {
        return (boardValue === null ? [] : boardValue.nodes).map(function (node) {
          return { id: node.id, x: node.x, y: node.y, w: node.w || 240, h: node.h || 190 }
        })
      }

      function startPan(event) {
        if (event.button !== 1 && event.button !== 2 && !spaceRef.current) return
        if (event.button === 2) event.preventDefault()
        dragRef.current = { type: 'pan', startX: event.clientX, startY: event.clientY, viewX: viewRef.current.x, viewY: viewRef.current.y }
        if (event.button === 0) event.preventDefault()
      }

      function startMarquee(event) {
        if (event.button !== 0) return
        const rect = canvasRef.current === null ? { left: 0, top: 0 } : canvasRef.current.getBoundingClientRect()
        const startX = event.clientX - rect.left
        const startY = event.clientY - rect.top
        dragRef.current = { type: 'marquee', startX: startX, startY: startY, endX: startX, endY: startY, additive: event.shiftKey }
        setMarquee({ x1: startX, y1: startY, x2: startX, y2: startY })
        if (!event.shiftKey) setSelection([], null)
        if (canvasRef.current !== null) canvasRef.current.focus()
      }

      function onSurfacePointerDown(event) {
        if (event.button === 1 || event.button === 2 || (event.button === 0 && spaceRef.current)) {
          startPan(event)
          return
        }
        if (event.button === 0) startMarquee(event)
      }

      function startNodeDrag(event, node) {
        if (event.button !== 0) return
        event.stopPropagation()
        event.preventDefault()
        const current = boardRef.current
        if (current === null) return
        let ids = selectedRef.current
        const additive = event.shiftKey || event.metaKey || event.ctrlKey
        if (additive) {
          if (ids.indexOf(node.id) !== -1) {
            setSelection(ids.filter(function (id) { return id !== node.id }), null)
            return
          }
          ids = ids.concat(node.id)
        } else if (ids.indexOf(node.id) === -1) {
          ids = [node.id]
        }
        setSelection(ids, null)
        const positions = current.nodes.filter(function (entry) { return ids.indexOf(entry.id) !== -1 }).map(function (entry) {
          return { id: entry.id, x: entry.x, y: entry.y }
        })
        dragRef.current = { type: 'nodes', ids: ids, positions: positions, startX: event.clientX, startY: event.clientY }
      }

      function startFrameDrag(event, frame) {
        if (event.button !== 0) return
        event.stopPropagation()
        event.preventDefault()
        setSelection([], frame.id)
        const current = boardRef.current
        if (current === null) return
        const contained = current.nodes.filter(function (node) {
          const centerX = node.x + (node.w || 240) / 2
          const centerY = node.y + (node.h || 190) / 2
          return centerX >= frame.x && centerX <= frame.x + frame.w && centerY >= frame.y && centerY <= frame.y + frame.h
        }).map(function (node) { return { id: node.id, x: node.x, y: node.y } })
        dragRef.current = {
          type: 'frame',
          id: frame.id,
          startX: event.clientX,
          startY: event.clientY,
          frameX: frame.x,
          frameY: frame.y,
          nodePositions: contained,
        }
      }

      function startFrameResize(event, frame) {
        if (event.button !== 0) return
        event.stopPropagation()
        event.preventDefault()
        setSelection([], frame.id)
        dragRef.current = {
          type: 'frameResize',
          id: frame.id,
          startX: event.clientX,
          startY: event.clientY,
          w: frame.w,
          h: frame.h,
        }
      }

      function onPointerMove(event) {
        const drag = dragRef.current
        if (drag === null) return
        if (drag.type === 'pan') {
          applyView({ x: drag.viewX + (event.clientX - drag.startX), y: drag.viewY + (event.clientY - drag.startY), zoom: viewRef.current.zoom })
          return
        }
        if (drag.type === 'marquee') {
          const rect = canvasRef.current === null ? { left: 0, top: 0 } : canvasRef.current.getBoundingClientRect()
          drag.endX = event.clientX - rect.left
          drag.endY = event.clientY - rect.top
          setMarquee({ x1: drag.startX, y1: drag.startY, x2: drag.endX, y2: drag.endY })
          return
        }
        const current = boardRef.current
        if (current === null) return
        const dx = (event.clientX - drag.startX) / viewRef.current.zoom
        const dy = (event.clientY - drag.startY) / viewRef.current.zoom
        if (drag.type === 'nodes') {
          const positions = new Map(drag.positions.map(function (entry) { return [entry.id, entry] }))
          const next = Object.assign({}, current, {
            nodes: current.nodes.map(function (node) {
              const start = positions.get(node.id)
              return start === undefined ? node : Object.assign({}, node, { x: start.x + dx, y: start.y + dy })
            }),
          })
          boardRef.current = next
          setBoard(next)
          return
        }
        if (drag.type === 'frame') {
          const nodePositions = new Map(drag.nodePositions.map(function (entry) { return [entry.id, entry] }))
          const next = Object.assign({}, current, {
            frames: arrayOf(current.frames).map(function (frame) {
              return frame.id === drag.id ? Object.assign({}, frame, { x: drag.frameX + dx, y: drag.frameY + dy }) : frame
            }),
            nodes: current.nodes.map(function (node) {
              const start = nodePositions.get(node.id)
              return start === undefined ? node : Object.assign({}, node, { x: start.x + dx, y: start.y + dy })
            }),
          })
          boardRef.current = next
          setBoard(next)
          return
        }
        if (drag.type === 'frameResize') {
          const next = Object.assign({}, current, {
            frames: arrayOf(current.frames).map(function (frame) {
              return frame.id === drag.id
                ? Object.assign({}, frame, { w: Math.max(260, drag.w + dx), h: Math.max(160, drag.h + dy) })
                : frame
            }),
          })
          boardRef.current = next
          setBoard(next)
        }
      }

      function onPointerUp(event) {
        const drag = dragRef.current
        if (drag === null) return
        dragRef.current = null
        if (drag.type !== 'marquee') {
          scheduleSave()
          return
        }
        const start = screenToWorld(drag.startX + (canvasRef.current === null ? 0 : canvasRef.current.getBoundingClientRect().left), drag.startY + (canvasRef.current === null ? 0 : canvasRef.current.getBoundingClientRect().top))
        const end = screenToWorld(event.clientX, event.clientY)
        const left = Math.min(start.x, end.x)
        const top = Math.min(start.y, end.y)
        const right = Math.max(start.x, end.x)
        const bottom = Math.max(start.y, end.y)
        const current = boardRef.current
        const hits = nodeRects(current).filter(function (rect) {
          return rect.x + rect.w >= left && rect.x <= right && rect.y + rect.h >= top && rect.y <= bottom
        }).map(function (rect) { return rect.id })
        const base = drag.additive ? selectedRef.current : []
        setSelection(base.concat(hits), null)
        setMarquee(null)
      }

      function removeNode(nodeId) {
        const current = boardRef.current
        if (current === null) return
        const next = Object.assign({}, current, {
          nodes: current.nodes.filter(function (node) { return node.id !== nodeId }),
          edges: current.edges.filter(function (edge) { return edge.from !== nodeId && edge.to !== nodeId }),
        })
        applyBoard(next)
        setSelection(selectedRef.current.filter(function (id) { return id !== nodeId }), selectedFrameRef.current)
        scheduleSave()
      }

      function patchNode(nodeId, patch) {
        const current = boardRef.current
        if (current === null) return
        const next = Object.assign({}, current, {
          nodes: current.nodes.map(function (node) {
            return node.id === nodeId ? Object.assign({}, node, patch) : node
          }),
        })
        boardRef.current = next
        setBoard(next)
        scheduleSave()
      }

      function patchEdge(edgeId, patch) {
        const current = boardRef.current
        if (current === null) return
        const next = Object.assign({}, current, {
          edges: current.edges.map(function (edge) {
            return edge.id === edgeId ? Object.assign({}, edge, patch) : edge
          }),
        })
        boardRef.current = next
        setBoard(next)
        scheduleSave()
      }

      function deleteSelection() {
        const current = boardRef.current
        if (current === null) return
        const nodeIds = new Set(selectedRef.current)
        const frameId = selectedFrameRef.current
        const edgeId = selectedEdgeRef.current
        if (nodeIds.size === 0 && frameId === null && edgeId === null) return
        const next = Object.assign({}, current, {
          nodes: current.nodes.filter(function (node) { return nodeIds.has(node.id) === false }),
          edges: current.edges.filter(function (edge) {
            if (edgeId !== null && edge.id === edgeId) return false
            return nodeIds.has(edge.from) === false && nodeIds.has(edge.to) === false
          }),
          frames: arrayOf(current.frames).filter(function (frame) { return frame.id !== frameId }),
        })
        applyBoard(next)
        setSelection([], null)
        setEditingFrameId(null)
        scheduleSave()
      }

      function createFrame() {
        const current = boardRef.current
        if (current === null) return
        const selected = current.nodes.filter(function (node) { return selectedRef.current.indexOf(node.id) !== -1 })
        let rect
        if (selected.length > 0) {
          const minX = Math.min.apply(null, selected.map(function (node) { return node.x }))
          const minY = Math.min.apply(null, selected.map(function (node) { return node.y }))
          const maxX = Math.max.apply(null, selected.map(function (node) { return node.x + (node.w || 240) }))
          const maxY = Math.max.apply(null, selected.map(function (node) { return node.y + (node.h || 190) }))
          rect = { x: minX - 24, y: minY - 48, w: maxX - minX + 48, h: maxY - minY + 72 }
        } else {
          const canvas = canvasRef.current
          const width = canvas === null ? 800 : canvas.clientWidth
          const height = canvas === null ? 520 : canvas.clientHeight
          const center = screenToWorld((canvas === null ? 0 : canvas.getBoundingClientRect().left) + width / 2, (canvas === null ? 0 : canvas.getBoundingClientRect().top) + height / 2)
          rect = { x: center.x - 300, y: center.y - 160, w: 600, h: 320 }
        }
        const frame = {
          id: 'frame-' + String(Date.now()).slice(-8),
          title: 'Group ' + String(arrayOf(current.frames).length + 1),
          x: rect.x,
          y: rect.y,
          w: Math.max(260, rect.w),
          h: Math.max(160, rect.h),
        }
        const next = Object.assign({}, current, { frames: arrayOf(current.frames).concat(frame) })
        applyBoard(next)
        setSelection([], frame.id)
        scheduleSave()
      }

      function beginFrameRename(frame) {
        setEditingFrameId(frame.id)
        setFrameTitleDraft(frame.title)
      }

      function commitFrameRename() {
        if (editingFrameId === null) return
        const current = boardRef.current
        const title = frameTitleDraft.trim()
        if (current !== null && title !== '') {
          const next = Object.assign({}, current, {
            frames: arrayOf(current.frames).map(function (frame) {
              return frame.id === editingFrameId ? Object.assign({}, frame, { title: title }) : frame
            }),
          })
          applyBoard(next)
          scheduleSave()
        }
        setEditingFrameId(null)
      }

      function exportImage() {
        const current = boardRef.current
        const bounds = canvasBounds(current)
        if (current === null || bounds === undefined) {
          props.onNotify('warn', t('canvas.exportEmpty'))
          return
        }
        setExporting(true)
        const padding = 40
        const rawWidth = bounds.width + padding * 2
        const rawHeight = bounds.height + padding * 2
        const scale = Math.min(2, 3200 / Math.max(1, rawWidth), 3200 / Math.max(1, rawHeight))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(rawWidth * scale))
        canvas.height = Math.max(1, Math.round(rawHeight * scale))
        const ctx = canvas.getContext('2d')
        if (ctx === null) {
          setExporting(false)
          props.onNotify('warn', t('canvas.exportFailed'))
          return
        }
        ctx.scale(scale, scale)
        ctx.translate(padding - bounds.minX, padding - bounds.minY)
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(bounds.minX - padding, bounds.minY - padding, rawWidth, rawHeight)

        arrayOf(current.frames).forEach(function (frame) {
          ctx.save()
          ctx.fillStyle = '#f5f6f8'
          ctx.strokeStyle = '#c7c9d1'
          ctx.lineWidth = 1
          ctx.setLineDash([6, 4])
          roundRectPath(ctx, frame.x, frame.y, frame.w, frame.h, 14)
          ctx.fill()
          ctx.stroke()
          ctx.restore()
          ctx.fillStyle = '#6b6f7a'
          ctx.font = '600 11px system-ui,-apple-system,Segoe UI,sans-serif'
          ctx.fillText(frame.title, frame.x + 12, frame.y + 20)
        })

        arrayOf(current.edges).forEach(function (edge) {
          const from = arrayOf(current.nodes).find(function (node) { return node.id === edge.from })
          const to = arrayOf(current.nodes).find(function (node) { return node.id === edge.to })
          if (from === undefined || to === undefined) return
          ctx.save()
          ctx.strokeStyle = '#aeb2bd'
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.moveTo(from.x + (from.w || 240) / 2, from.y + (from.h || 190) / 2)
          ctx.lineTo(to.x + (to.w || 240) / 2, to.y + (to.h || 190) / 2)
          ctx.stroke()
          ctx.restore()
        })

        const imageMap = {}
        Promise.all(arrayOf(current.nodes).map(function (node) {
          const artifact = artifactById.get(node.artifactId)
          const file = artifact === undefined ? undefined : arrayOf(artifact.files)[0]
          if (artifact === undefined || artifact.kind !== 'image' || file === undefined) return Promise.resolve()
          const url = workbenchFileUrl(props.project, artifact.id, file.index)
          return loadCanvasImage(url).then(function (image) { if (image !== null) imageMap[node.id] = image })
        })).then(function () {
          arrayOf(current.nodes).forEach(function (node) {
            const artifact = artifactById.get(node.artifactId)
            const w = node.w || 240
            const h = node.h || 190
            if (artifact === undefined) {
              ctx.save()
              ctx.fillStyle = '#ffffff'
              ctx.strokeStyle = '#d8d9df'
              ctx.lineWidth = 1
              roundRectPath(ctx, node.x, node.y, w, h, 12)
              ctx.fill()
              ctx.stroke()
              ctx.restore()
              ctx.fillStyle = '#f0f2f6'
              ctx.fillRect(node.x + 1, node.y + 1, 4, h - 2)
              ctx.fillStyle = '#7a7f8b'
              ctx.font = '600 10px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace'
              ctx.fillText(String(node.kind || 'note').toUpperCase(), node.x + 14, node.y + 24)
              ctx.fillStyle = '#17181c'
              ctx.font = '600 13px system-ui,-apple-system,Segoe UI,sans-serif'
              const label = String(node.label || node.refId || node.kind || '')
              ctx.fillText(label.length > 24 ? label.slice(0, 23) + '…' : label, node.x + 14, node.y + 48)
              if (node.refId) {
                ctx.fillStyle = '#8a8f9b'
                ctx.font = '10px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace'
                ctx.fillText(String(node.refId), node.x + 14, node.y + 66)
              }
              return
            }
            ctx.save()
            ctx.shadowColor = 'rgba(0,0,0,.12)'
            ctx.shadowBlur = 12
            ctx.shadowOffsetY = 4
            ctx.fillStyle = '#ffffff'
            roundRectPath(ctx, node.x, node.y, w, h, 12)
            ctx.fill()
            ctx.restore()
            ctx.save()
            roundRectPath(ctx, node.x, node.y, w, h, 12)
            ctx.strokeStyle = '#d8d9df'
            ctx.lineWidth = 1
            ctx.stroke()
            ctx.clip()
            const image = imageMap[node.id]
            if (image !== undefined) {
              const thumbHeight = 112
              const imageScale = Math.max(w / image.width, thumbHeight / image.height)
              const drawW = image.width * imageScale
              const drawH = image.height * imageScale
              ctx.drawImage(image, node.x + (w - drawW) / 2, node.y + (thumbHeight - drawH) / 2, drawW, drawH)
            } else {
              ctx.fillStyle = '#eef0f4'
              ctx.fillRect(node.x, node.y, w, 112)
              ctx.fillStyle = '#7a7f8b'
              ctx.font = '600 10px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace'
              ctx.fillText(String(artifact.kind || 'file').toUpperCase(), node.x + 12, node.y + 60)
            }
            ctx.restore()
            ctx.fillStyle = '#17181c'
            ctx.font = '600 12px system-ui,-apple-system,Segoe UI,sans-serif'
            const title = String(artifact.title || '')
            const clipped = title.length > 28 ? title.slice(0, 27) + '…' : title
            ctx.fillText(clipped, node.x + 9, node.y + 132)
            ctx.fillStyle = '#8a8f9b'
            ctx.font = '10px system-ui,-apple-system,Segoe UI,sans-serif'
            ctx.fillText(String(artifact.status || ''), node.x + 9, node.y + 149)
          })
          return new Promise(function (resolve) { canvas.toBlob(resolve, 'image/png') })
        }).then(function (blob) {
          if (blob === null || blob === undefined) throw new Error('empty png')
          downloadBlob(blob, safeFilename(current.title) + '.png')
          props.onNotify('ok', t('canvas.exportDone'))
        }).catch(function (cause) {
          props.onNotify('warn', t('canvas.exportFailed') + '：' + String(cause && cause.message ? cause.message : cause))
        }).finally(function () {
          setExporting(false)
        })
      }

      function exportHtml() {
        const current = boardRef.current
        const bounds = canvasBounds(current)
        if (current === null || bounds === undefined) {
          props.onNotify('warn', t('canvas.exportEmpty'))
          return
        }
        setExporting(true)
        const padding = 40
        const offsetX = padding - bounds.minX
        const offsetY = padding - bounds.minY
        const nodes = arrayOf(current.nodes)
        const frames = arrayOf(current.frames)
        const edges = arrayOf(current.edges)
        const imagePromises = nodes.map(function (node) {
          const artifact = artifactById.get(node.artifactId)
          const file = artifact === undefined ? undefined : arrayOf(artifact.files)[0]
          if (artifact === undefined || artifact.kind !== 'image' || file === undefined) return Promise.resolve([node.id, ''])
          const url = workbenchFileUrl(props.project, artifact.id, file.index)
          return fetch(url)
            .then(function (response) { return response.ok ? response.blob() : undefined })
            .then(function (blob) { return blob === undefined ? '' : blobDataUrl(blob) })
            .then(function (dataUrl) { return [node.id, dataUrl] })
            .catch(function () { return [node.id, ''] })
        })
        Promise.all(imagePromises).then(function (pairs) {
          const images = new Map(pairs)
          const nodeHtml = nodes.map(function (node) {
            const artifact = artifactById.get(node.artifactId)
            if (artifact === undefined) {
              return '<article class="node generic ' + escapeHtml(node.kind || 'note') + '" style="left:' + (node.x + offsetX) + 'px;top:' + (node.y + offsetY) + 'px;width:' + (node.w || 240) + 'px;height:' + (node.h || 190) + 'px">'
                + '<div class="genericbody"><span>' + escapeHtml(node.kind || 'note') + '</span>'
                + '<strong>' + escapeHtml(node.label || node.refId || '') + '</strong>'
                + '<em>' + escapeHtml(node.refId || '') + '</em></div></article>'
            }
            const dataUrl = images.get(node.id) || ''
            const media = dataUrl === ''
              ? '<div class="kind">' + escapeHtml(artifact.kind || 'file') + '</div>'
              : '<img src="' + dataUrl + '" alt="' + escapeHtml(artifact.title) + '">'
            return '<article class="node" style="left:' + (node.x + offsetX) + 'px;top:' + (node.y + offsetY) + 'px;width:' + (node.w || 240) + 'px;height:' + (node.h || 190) + 'px">'
              + '<div class="thumb">' + media + '</div>'
              + '<div class="body"><strong>' + escapeHtml(artifact.title) + '</strong>'
              + '<span>' + escapeHtml(artifact.status || '') + ' · ' + escapeHtml(artifact.kind || '') + '</span></div>'
              + '</article>'
          }).join('')
          const frameHtml = frames.map(function (frame) {
            return '<div class="frame" style="left:' + (frame.x + offsetX) + 'px;top:' + (frame.y + offsetY) + 'px;width:' + frame.w + 'px;height:' + frame.h + 'px"><span>' + escapeHtml(frame.title) + '</span></div>'
          }).join('')
          const edgeHtml = edges.map(function (edge) {
            const from = nodes.find(function (node) { return node.id === edge.from })
            const to = nodes.find(function (node) { return node.id === edge.to })
            if (from === undefined || to === undefined) return ''
            return '<line x1="' + (from.x + (from.w || 240) / 2 + offsetX) + '" y1="' + (from.y + (from.h || 190) / 2 + offsetY) + '" x2="' + (to.x + (to.w || 240) / 2 + offsetX) + '" y2="' + (to.y + (to.h || 190) / 2 + offsetY) + '" />'
          }).join('')
          const width = Math.round(bounds.width + padding * 2)
          const height = Math.round(bounds.height + padding * 2)
          const html = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            + '<title>' + escapeHtml(current.title) + '</title><style>'
            + 'body{margin:0;background:#e9eaee;font-family:system-ui,-apple-system,Segoe UI,sans-serif}'
            + '.board{position:relative;margin:32px auto;width:' + width + 'px;height:' + height + 'px;background:#fff;box-shadow:0 12px 36px rgba(0,0,0,.12);overflow:hidden;background-image:radial-gradient(circle,#e4e5ea 1px,transparent 1px);background-size:24px 24px}'
            + '.frame{position:absolute;border:1px dashed #c7c9d1;border-radius:14px;background:rgba(245,246,248,.65)}'
            + '.frame span{position:absolute;left:12px;top:8px;font-size:11px;font-weight:600;color:#6b6f7a}'
            + '.node{position:absolute;display:flex;flex-direction:column;overflow:hidden;background:#fff;border:1px solid #d8d9df;border-radius:12px;box-shadow:0 8px 22px rgba(0,0,0,.12)}'
            + '.thumb{height:112px;display:flex;align-items:center;justify-content:center;background:#eef0f4;overflow:hidden}'
            + '.thumb img{width:100%;height:100%;object-fit:cover;display:block}'
            + '.kind{font:600 10px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#7a7f8b;letter-spacing:.1em;text-transform:uppercase}'
            + '.body{padding:7px 9px;display:flex;flex-direction:column;gap:4px}.body strong{font-size:12px;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.body span{font-size:10px;color:#8a8f9b}'
            + '.node.generic{border-left:4px solid #5b6cff}.genericbody{display:flex;flex-direction:column;gap:6px;padding:14px 12px}.genericbody span{font:600 10px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.1em;text-transform:uppercase;color:#7a7f8b}.genericbody strong{font-size:13px;line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.genericbody em{font:500 10px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-style:normal;color:#8a8f9b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
            + 'svg{position:absolute;left:0;top:0;width:' + width + 'px;height:' + height + 'px;pointer-events:none}'
            + 'line{stroke:#aeb2bd;stroke-width:1.5}'
            + '</style></head><body><main class="board">' + frameHtml
            + '<svg viewBox="0 0 ' + width + ' ' + height + '">' + edgeHtml + '</svg>'
            + nodeHtml + '</main></body></html>'
          downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), safeFilename(current.title) + '.html')
          props.onNotify('ok', t('canvas.exportDone'))
        }).catch(function (cause) {
          props.onNotify('warn', t('canvas.exportFailed') + '：' + String(cause && cause.message ? cause.message : cause))
        }).finally(function () {
          setExporting(false)
        })
      }

      useEffect(function () {
        function isEditable(target) {
          if (target === null || target === undefined) return false
          const tag = String(target.tagName || '').toLowerCase()
          return tag === 'input' || tag === 'textarea' || target.isContentEditable === true
        }
        function onKeyDown(event) {
          if (isEditable(event.target)) return
          if (event.code === 'Space') {
            spaceRef.current = true
            if (canvasRef.current !== null && canvasRef.current.contains(document.activeElement)) event.preventDefault()
          }
          if (event.key === 'Escape') {
            setSelection([], null)
            setEditingFrameId(null)
            setMarquee(null)
          }
          if (event.key === 'Delete' || event.key === 'Backspace') {
            if (selectedRef.current.length > 0 || selectedFrameRef.current !== null || selectedEdgeRef.current !== null) {
              event.preventDefault()
              deleteSelection()
            }
          }
          if ((event.metaKey || event.ctrlKey) && String(event.key).toLowerCase() === 'a') {
            if (canvasRef.current !== null && canvasRef.current.contains(document.activeElement)) {
              event.preventDefault()
              selectAllNodes()
            }
          }
        }
        function onKeyUp(event) {
          if (event.code === 'Space') spaceRef.current = false
        }
        window.addEventListener('keydown', onKeyDown)
        window.addEventListener('keyup', onKeyUp)
        return function () {
          window.removeEventListener('keydown', onKeyDown)
          window.removeEventListener('keyup', onKeyUp)
        }
      }, [])

      function nodeArtifact(node) {
        return artifactById.get(node.artifactId)
      }

      function nodeDisplayLabel(node) {
        if (node === null || node === undefined) return '—'
        const artifact = nodeArtifact(node)
        if (artifact !== undefined) return artifact.title
        return node.label || node.refId || node.kind || 'note'
      }

      const nodes = board === null ? [] : board.nodes
      const edges = board === null ? [] : board.edges
      const frames = board === null ? [] : arrayOf(board.frames)
      const nodeById = new Map(nodes.map(function (node) { return [node.id, node] }))
      const inspectorNode = selectedNodeIds.length === 1 ? nodeById.get(selectedNodeIds[0]) : undefined
      const inspectorEdge = selectedEdgeId === null ? undefined : edges.find(function (edge) { return edge.id === selectedEdgeId })
      const inspectorFrom = inspectorEdge === undefined ? undefined : nodeById.get(inspectorEdge.from)
      const inspectorTo = inspectorEdge === undefined ? undefined : nodeById.get(inspectorEdge.to)

      return h('div', {
        className: 'dsh-dh-canvas',
        ref: canvasRef,
        tabIndex: 0,
        onPointerMove: onPointerMove,
        onPointerUp: onPointerUp,
        onPointerLeave: onPointerUp,
        onContextMenu: function (event) { event.preventDefault() },
      }, [
        h('div', { key: 'surface', className: 'dsh-dh-canvas-surface', onPointerDown: onSurfacePointerDown }),
        h('div', {
          key: 'plane',
          className: 'dsh-dh-canvas-plane',
          style: { transform: 'translate(' + String(view.x) + 'px,' + String(view.y) + 'px) scale(' + String(view.zoom) + ')' },
        }, [
          frames.map(function (frame) {
            const selected = selectedFrameId === frame.id
            return h('div', {
              key: frame.id,
              className: 'dsh-dh-canvas-frame' + (selected ? ' is-selected' : ''),
              style: {
                left: String(frame.x) + 'px',
                top: String(frame.y) + 'px',
                width: String(frame.w) + 'px',
                height: String(frame.h) + 'px',
              },
            }, [
              editingFrameId === frame.id
                ? h('input', {
                    key: 'edit',
                    className: 'dsh-dh-canvas-frameinput',
                    value: frameTitleDraft,
                    autoFocus: true,
                    'aria-label': t('canvas.frameTitle'),
                    onChange: function (event) { setFrameTitleDraft(event.target.value) },
                    onBlur: commitFrameRename,
                    onPointerDown: function (event) { event.stopPropagation() },
                    onKeyDown: function (event) {
                      if (event.key === 'Enter') commitFrameRename()
                      if (event.key === 'Escape') setEditingFrameId(null)
                    },
                  })
                : h('span', {
                    key: 'title',
                    className: 'dsh-dh-canvas-frametitle',
                    onPointerDown: function (event) { startFrameDrag(event, frame) },
                    onDoubleClick: function () { beginFrameRename(frame) },
                  }, frame.title),
              h('div', {
                key: 'resize',
                className: 'dsh-dh-canvas-frameresize',
                onPointerDown: function (event) { startFrameResize(event, frame) },
                title: 'Resize',
              }),
            ])
          }),
          h('svg', { key: 'edges', className: 'dsh-dh-canvas-edges', width: 4000, height: 3000, viewBox: '0 0 4000 3000' }, [
            h('defs', { key: 'defs' }, h('marker', {
              id: 'dsh-dh-arrow',
              markerWidth: 8,
              markerHeight: 8,
              refX: 7,
              refY: 3,
              orient: 'auto',
            }, h('path', { d: 'M0,0 L8,3 L0,6 Z', fill: 'var(--dsw-alias-border-l2)' }))),
            edges.map(function (edge) {
              const from = nodeById.get(edge.from)
              const to = nodeById.get(edge.to)
              if (from === undefined || to === undefined) return null
              const x1 = from.x + from.w / 2
              const y1 = from.y + from.h / 2
              const x2 = to.x + to.w / 2
              const y2 = to.y + to.h / 2
              const edgeLabel = edge.label || (edge.kind === 'manual' ? '' : t('canvas.edge.' + edge.kind))
              return h('g', {
                key: edge.id,
                className: 'dsh-dh-canvas-edgegroup' + (selectedEdgeId === edge.id ? ' is-selected' : ''),
              }, [
                h('line', {
                  key: 'line',
                  className: 'dsh-dh-canvas-edge is-' + String(edge.kind || 'manual'),
                  x1: x1,
                  y1: y1,
                  x2: x2,
                  y2: y2,
                  'marker-end': 'url(#dsh-dh-arrow)',
                }),
                h('line', {
                  key: 'hit',
                  className: 'dsh-dh-canvas-edgehit',
                  x1: x1,
                  y1: y1,
                  x2: x2,
                  y2: y2,
                  onPointerDown: function (event) { event.stopPropagation() },
                  onClick: function (event) { event.stopPropagation(); selectEdge(edge.id) },
                }),
                edgeLabel === '' ? null : h('text', {
                  key: 'label',
                  className: 'dsh-dh-canvas-edgelabel',
                  x: (x1 + x2) / 2,
                  y: (y1 + y2) / 2 - 6,
                  'text-anchor': 'middle',
                }, edgeLabel),
              ])
            }),
          ]),
          nodes.map(function (node) {
            const artifact = nodeArtifact(node)
            if (artifact === undefined) {
              const label = node.label || node.refId || node.kind || 'note'
              return h('div', {
                key: node.id,
                className: 'dsh-dh-canvas-node is-generic is-' + String(node.kind || 'note') + (selectedNodeIds.indexOf(node.id) !== -1 ? ' is-selected' : ''),
                style: { left: String(node.x) + 'px', top: String(node.y) + 'px', width: String(node.w) + 'px', height: String(node.h) + 'px' },
                onPointerDown: function (event) { startNodeDrag(event, node) },
              }, [
                h('div', { key: 'generic', className: 'dsh-dh-canvas-generic' }, [
                  h('span', { key: 'k', className: 'dsh-dh-canvas-kind' }, node.kind || 'note'),
                  h('strong', { key: 'l', className: 'dsh-dh-canvas-genericlabel', title: label }, label),
                  node.refId === '' ? null : h('span', { key: 'r', className: 'dsh-dh-canvas-refid' }, node.refId),
                ]),
                h('div', { key: 'actions', className: 'dsh-dh-canvas-nodeactions', onPointerDown: function (event) { event.stopPropagation() } }, [
                  h(Button, { key: 'remove', size: 'xs', onClick: function () { removeNode(node.id) } }, t('canvas.remove')),
                ]),
              ])
            }
            const file = arrayOf(artifact.files)[0]
            const thumb = artifact.kind === 'image' && file !== undefined
              ? workbenchThumbUrl(props.project, artifact.id, file.index)
              : ''
            return h('div', {
              key: node.id,
              className: 'dsh-dh-canvas-node' + (selectedNodeIds.indexOf(node.id) !== -1 ? ' is-selected' : '') + (node.label && node.label.endsWith('· NEW') ? ' is-lineage-new' : '') + (node.label && node.label.endsWith('· CHANGED') ? ' is-lineage-changed' : ''),
              style: { left: String(node.x) + 'px', top: String(node.y) + 'px', width: String(node.w) + 'px', height: String(node.h) + 'px' },
              onPointerDown: function (event) { startNodeDrag(event, node) },
            }, [
              h('div', { key: 'thumb', className: 'dsh-dh-canvas-nodethumb' }, thumb === ''
                ? h('span', { className: 'dsh-dh-wb-kind' }, artifact.kind)
                : h('img', { src: thumb, alt: artifact.title, draggable: false })),
              h('div', { key: 'body', className: 'dsh-dh-canvas-nodebody' }, [
                h('div', { key: 'title', className: 'dsh-dh-wb-titlerow' }, [
                  h('strong', { key: 't', className: 'dsh-dh-canvas-nodetitle', title: artifact.title }, artifact.title),
                  h(StatusPill, { key: 's', status: artifact.status, label: t('workbench.status.' + artifact.status) }),
                ]),
                node.label ? h('div', { key: 'label', className: 'dsh-dh-canvas-nodelabel' }, node.label) : null,
                h('div', { key: 'actions', className: 'dsh-dh-canvas-nodeactions', onPointerDown: function (event) { event.stopPropagation() } }, [
                  h(Button, { key: 'preview', size: 'xs', onClick: function () { props.onOpenArtifact(artifact) } }, t('canvas.preview')),
                  h(Button, { key: 'annotate', size: 'xs', onClick: function () { props.onOpenDetail(artifact) } }, t('canvas.annotate')),
                  h(Button, { key: 'remove', size: 'xs', onClick: function () { removeNode(node.id) } }, t('canvas.remove')),
                ]),
              ]),
            ])
          }),
        ]),
        marquee === null ? null : h('div', {
          key: 'marquee',
          className: 'dsh-dh-canvas-marquee',
          style: {
            left: String(Math.min(marquee.x1, marquee.x2)) + 'px',
            top: String(Math.min(marquee.y1, marquee.y2)) + 'px',
            width: String(Math.abs(marquee.x2 - marquee.x1)) + 'px',
            height: String(Math.abs(marquee.y2 - marquee.y1)) + 'px',
          },
        }),
        inspectorNode === undefined ? (inspectorEdge === undefined ? null : h('aside', {
          key: 'edgeinspector',
          className: 'dsh-dh-canvas-inspector',
          onPointerDown: function (event) { event.stopPropagation() },
          onClick: function (event) { event.stopPropagation() },
        }, [
          h('div', { key: 'head', className: 'dsh-dh-canvas-inspectorhead' }, [
            h('strong', { key: 't' }, t('canvas.inspector')),
            h(Button, { key: 'close', size: 'xs', icon: 'close', onClick: function () { setSelection([], null) } }, t('workbench.close')),
          ]),
          h('div', { key: 'body', className: 'dsh-dh-canvas-inspectorbody' }, [
            h('div', { key: 'from', className: 'dsh-dh-canvas-inspectormeta' }, t('canvas.from') + ' · ' + nodeDisplayLabel(inspectorFrom)),
            h('div', { key: 'to', className: 'dsh-dh-canvas-inspectormeta' }, t('canvas.to') + ' · ' + nodeDisplayLabel(inspectorTo)),
            h(SelectBox, {
              key: 'kind',
              label: t('canvas.edgeKind'),
              value: inspectorEdge.kind,
              onChange: function (value) { patchEdge(inspectorEdge.id, { kind: value }) },
              options: CANVAS_EDGE_KINDS.map(function (value) { return { id: value, label: t('canvas.edge.' + value) } }),
            }),
            h('label', { key: 'label', className: 'dsh-dh-canvas-inspectorfield' }, [
              h('span', { key: 'l' }, t('canvas.edgeLabel')),
              h('input', {
                key: 'i',
                className: 'dsh-dh-canvas-input',
                value: inspectorEdge.label || '',
                onChange: function (event) { patchEdge(inspectorEdge.id, { label: event.target.value }) },
              }),
            ]),
            h(Button, { key: 'delete', size: 'xs', onClick: deleteSelection }, t('canvas.deleteEdge')),
          ]),
        ])) : h('aside', {
          key: 'nodeinspector',
          className: 'dsh-dh-canvas-inspector',
          onPointerDown: function (event) { event.stopPropagation() },
          onClick: function (event) { event.stopPropagation() },
        }, [
          h('div', { key: 'head', className: 'dsh-dh-canvas-inspectorhead' }, [
            h('strong', { key: 't' }, t('canvas.inspector')),
            h(Button, { key: 'close', size: 'xs', icon: 'close', onClick: function () { setSelection([], null) } }, t('workbench.close')),
          ]),
          h('div', { key: 'body', className: 'dsh-dh-canvas-inspectorbody' }, [
            inspectorNode.kind === 'artifact'
              ? h('div', { key: 'artifact', className: 'dsh-dh-canvas-inspectormeta' }, [
                  h('strong', { key: 't' }, nodeDisplayLabel(inspectorNode)),
                  h('span', { key: 's' }, t('canvas.artifactReadonly')),
                ])
              : h('div', { key: 'fields' }, [
                  h(SelectBox, {
                    key: 'kind',
                    label: t('canvas.nodeKind'),
                    value: inspectorNode.kind,
                    onChange: function (value) { patchNode(inspectorNode.id, { kind: value }) },
                    options: ['system', 'engine', 'run', 'token', 'component', 'note'].map(function (value) {
                      return { id: value, label: value }
                    }),
                  }),
                  h('label', { key: 'label', className: 'dsh-dh-canvas-inspectorfield' }, [
                    h('span', { key: 'l' }, t('canvas.nodeLabel')),
                    h('input', {
                      key: 'i',
                      className: 'dsh-dh-canvas-input',
                      value: inspectorNode.label || '',
                      onChange: function (event) { patchNode(inspectorNode.id, { label: event.target.value }) },
                    }),
                  ]),
                  h('label', { key: 'ref', className: 'dsh-dh-canvas-inspectorfield' }, [
                    h('span', { key: 'l' }, t('canvas.nodeRef')),
                    h('input', {
                      key: 'i',
                      className: 'dsh-dh-canvas-input',
                      value: inspectorNode.refId || '',
                      onChange: function (event) { patchNode(inspectorNode.id, { refId: event.target.value }) },
                    }),
                  ]),
                ]),
            h('div', { key: 'id', className: 'dsh-dh-canvas-inspectorid' }, inspectorNode.id),
            h(Button, { key: 'delete', size: 'xs', onClick: deleteSelection }, t('canvas.deleteSelection')),
          ]),
        ]),
        h('div', { key: 'controls', className: 'dsh-dh-canvas-controls' }, [
          h(Button, { key: 'zo', size: 'xs', onClick: function () { applyView({ x: viewRef.current.x, y: viewRef.current.y, zoom: Math.max(0.25, viewRef.current.zoom * 0.9) }); scheduleSave() } }, '−'),
          h('span', { key: 'z', className: 'dsh-dh-canvas-zoom' }, String(Math.round(view.zoom * 100)) + '%'),
          h(Button, { key: 'zi', size: 'xs', onClick: function () { applyView({ x: viewRef.current.x, y: viewRef.current.y, zoom: Math.min(2.5, viewRef.current.zoom * 1.1) }); scheduleSave() } }, '+'),
          h(Button, { key: 'fit', size: 'xs', onClick: fitView }, t('canvas.fit')),
          h(SelectBox, {
            key: 'group',
            label: t('canvas.diagram'),
            showLabel: false,
            value: diagram,
            onChange: setDiagram,
            options: [
              { id: 'grid', label: t('canvas.diagramGrid') },
              { id: 'group-run', label: t('canvas.groupRun') },
              { id: 'group-tag', label: t('canvas.groupTag') },
              { id: 'group-kind', label: t('canvas.groupKind') },
              { id: 'architecture', label: t('canvas.diagramArchitecture') },
              { id: 'force', label: t('canvas.diagramForce') },
              { id: 'tree', label: t('canvas.diagramTree') },
            ],
          }),
          h(Button, { key: 'layout', size: 'xs', onClick: autoLayoutNow }, t('canvas.autoLayout')),
          h(Button, { key: 'add', size: 'xs', onClick: addAll }, t('canvas.addAll')),
          h(Button, { key: 'catalog', size: 'xs', onClick: buildCatalogGraph }, t('canvas.catalogGraph')),
          h(Button, { key: 'frame', size: 'xs', onClick: createFrame }, t('canvas.newFrame')),
          h(Button, { key: 'selectall', size: 'xs', onClick: selectAllNodes }, t('canvas.selectAll')),
          h(Button, { key: 'delete', size: 'xs', onClick: deleteSelection }, t('canvas.deleteSelection')),
          h(Button, { key: 'save', size: 'xs', kind: 'primary', onClick: function () { if (saveTimer.current !== null) clearTimeout(saveTimer.current); persist() } }, saving ? t('canvas.saving') : t('canvas.save')),
          h(Button, { key: 'png', size: 'xs', onClick: exportImage, disabled: exporting }, exporting ? t('canvas.exporting') : t('canvas.exportImage')),
          h(Button, { key: 'html', size: 'xs', onClick: exportHtml, disabled: exporting }, t('canvas.exportHtml')),
          h(Button, { key: 'archive', size: 'xs', onClick: function () { setArchiveOpen(true); loadArchives() } }, t('canvas.archives')),
        ]),
        h('div', { key: 'meta', className: 'dsh-dh-canvas-meta' }, [
          h('span', { key: 't' }, board === null ? t('canvas.title') : board.title),
          h('span', { key: 'n' }, String(nodes.length) + ' ' + t('canvas.nodes')),
          h('span', { key: 'e' }, String(edges.length) + ' ' + t('canvas.edges')),
          h('span', { key: 'f' }, String(frames.length) + ' ' + t('canvas.frames')),
          h('span', { key: 'sel' }, t('canvas.selectedCount').replace('{n}', String(selectedNodeIds.length + (selectedFrameId === null ? 0 : 1)))),
          h(Button, { key: 'new', size: 'xs', onClick: newBoard }, t('canvas.new')),
          h('span', { key: 'hint', className: 'dsh-dh-canvas-hint' }, t('canvas.hint')),
        ]),
        status === 'loading' ? h('div', { key: 'loading', className: 'dsh-dh-canvas-empty' }, t('canvas.loading')) : null,
        status === 'empty' || (status === 'ready' && nodes.length === 0) ? h('div', { key: 'empty', className: 'dsh-dh-canvas-empty' }, [
          h('strong', { key: 't' }, t('canvas.empty')),
          h('span', { key: 'h' }, t('canvas.emptyHint')),
        ]) : null,
        status === 'error' ? h('div', { key: 'error', className: 'dsh-dh-canvas-empty' }, [
          h('strong', { key: 't' }, t('canvas.loadFailed')),
          h('span', { key: 'h' }, error),
        ]) : null,
        archiveOpen ? h('div', { key: 'archives', className: 'dsh-dh-canvas-archive' }, [
          h('div', { key: 'head', className: 'dsh-dh-canvas-archivehead' }, [
            h('strong', { key: 't' }, t('canvas.archives')),
            h(Button, { key: 'x', size: 'xs', onClick: function () { setArchiveOpen(false) } }, t('canvas.close')),
          ]),
          archives.status === 'loading' ? h('p', { key: 'loading', className: 'dsh-dh-canvas-hint' }, t('canvas.archiveLoading')) : null,
          archives.status === 'error' ? h('p', { key: 'error', className: 'dsh-dh-canvas-hint' }, archives.error) : null,
          archives.status === 'ready' && archives.boards.length === 0 ? h('p', { key: 'empty', className: 'dsh-dh-canvas-hint' }, t('canvas.archiveEmpty')) : null,
          archives.status === 'ready' ? archives.boards.map(function (board) {
            return h('div', { key: board.id, className: 'dsh-dh-canvas-archiveitem' }, [
              h('div', { key: 'meta', className: 'dsh-dh-canvas-archivemeta' }, [
                h('strong', { key: 't' }, board.title),
                h('span', { key: 'id' }, board.id),
                h('span', { key: 'n' }, String(board.nodeCount) + ' nodes · ' + String(board.edgeCount) + ' edges'),
              ]),
              h(Button, { key: 'restore', size: 'xs', disabled: archiveBusy, onClick: function () { restoreArchive(board.id) } }, t('canvas.archiveRestore')),
            ])
          }) : null,
          h('div', { key: 'purge', className: 'dsh-dh-canvas-archivepurge' }, [
            h(Button, { key: 'old', size: 'xs', disabled: archiveBusy, onClick: function () { purgeArchives({ olderThanDays: 30 }) } }, t('canvas.archivePurgeOld')),
            h(Button, { key: 'small', size: 'xs', disabled: archiveBusy, onClick: function () { purgeArchives({ maxNodes: 2 }) } }, t('canvas.archivePurgeSmall')),
          ]),
        ]) : null,
      ])
    }

    function ModelViewer(props) {
      const t = props.t
      const canvasRef = useRef(null)
      const dragRef = useRef(null)
      const [state, setState] = useState({ status: 'loading' })
      const [yaw, setYaw] = useState(-0.7)
      const [pitch, setPitch] = useState(-0.28)
      const [zoom, setZoom] = useState(1)
      const [spin, setSpin] = useState(true)

      useEffect(function () {
        let cancelled = false
        fetch(modelGeometryUrl(props.project, props.artifactId), { cache: 'no-store' })
          .then(function (response) { return response.json() })
          .then(function (payload) {
            if (cancelled) return
            if (payload === null || payload.ok !== true) {
              setState({ status: 'error', error: payload && payload.error ? payload.error : t('workbench.viewerFailed') })
              return
            }
            setState({ status: 'ready', geometry: payload })
          })
          .catch(function (error) {
            if (!cancelled) setState({ status: 'error', error: String(error && error.message ? error.message : error) })
          })
        return function () { cancelled = true }
      }, [props.artifactId, props.project])

      useEffect(function () {
        if (spin !== true) return undefined
        const timer = setInterval(function () { setYaw(function (value) { return value + 0.018 }) }, 33)
        return function () { clearInterval(timer) }
      }, [spin])

      useEffect(function () {
        const canvas = canvasRef.current
        if (canvas === null || state.status !== 'ready') return
        const geometry = state.geometry
        const width = Math.max(320, canvas.clientWidth || 640)
        const height = Math.max(260, canvas.clientHeight || 420)
        const dpr = Math.min(2, window.devicePixelRatio || 1)
        canvas.width = Math.floor(width * dpr)
        canvas.height = Math.floor(height * dpr)
        const context = canvas.getContext('2d')
        context.setTransform(dpr, 0, 0, dpr, 0, 0)
        context.clearRect(0, 0, width, height)
        context.fillStyle = '#f6f7f9'
        context.fillRect(0, 0, width, height)
        const points = geometry.vertices
        const projected = new Array(points.length / 3)
        const cosYaw = Math.cos(yaw)
        const sinYaw = Math.sin(yaw)
        const cosPitch = Math.cos(pitch)
        const sinPitch = Math.sin(pitch)
        let minX = Infinity
        let maxX = -Infinity
        let minY = Infinity
        let maxY = -Infinity
        for (let index = 0; index < points.length; index += 3) {
          const x = points[index]
          const y = points[index + 1]
          const z = points[index + 2]
          const x1 = x * cosYaw - z * sinYaw
          const z1 = x * sinYaw + z * cosYaw
          const y2 = y * cosPitch - z1 * sinPitch
          const z2 = y * sinPitch + z1 * cosPitch
          projected[index / 3] = [x1, y2, z2]
          minX = Math.min(minX, x1); maxX = Math.max(maxX, x1)
          minY = Math.min(minY, y2); maxY = Math.max(maxY, y2)
        }
        const spanX = Math.max(0.0001, maxX - minX)
        const spanY = Math.max(0.0001, maxY - minY)
        const scale = Math.min((width - 48) / spanX, (height - 48) / spanY) * zoom
        const centerX = (minX + maxX) / 2
        const centerY = (minY + maxY) / 2
        const faces = []
        const indices = geometry.indices
        for (let index = 0; index + 2 < indices.length; index += 3) {
          const a = projected[indices[index]]
          const b = projected[indices[index + 1]]
          const c = projected[indices[index + 2]]
          if (a === undefined || b === undefined || c === undefined) continue
          const ux = b[0] - a[0]; const uy = b[1] - a[1]
          const vx = c[0] - a[0]; const vy = c[1] - a[1]
          const area = ux * vy - uy * vx
          if (Math.abs(area) < 0.001) continue
          const normal = Math.abs(area) / Math.max(0.001, Math.hypot(ux, uy) * Math.hypot(vx, vy))
          faces.push({
            depth: (a[2] + b[2] + c[2]) / 3,
            x1: width / 2 + (a[0] - centerX) * scale,
            y1: height / 2 - (a[1] - centerY) * scale,
            x2: width / 2 + (b[0] - centerX) * scale,
            y2: height / 2 - (b[1] - centerY) * scale,
            x3: width / 2 + (c[0] - centerX) * scale,
            y3: height / 2 - (c[1] - centerY) * scale,
            light: 0.45 + 0.55 * Math.min(1, normal * 1.4),
          })
        }
        faces.sort(function (left, right) { return left.depth - right.depth })
        for (const face of faces) {
          const lightness = Math.round(35 + face.light * 42)
          context.beginPath()
          context.moveTo(face.x1, face.y1)
          context.lineTo(face.x2, face.y2)
          context.lineTo(face.x3, face.y3)
          context.closePath()
          context.fillStyle = 'hsl(212,14%,' + String(lightness) + '%)'
          context.fill()
          context.strokeStyle = 'rgba(20,30,45,.18)'
          context.lineWidth = 0.35
          context.stroke()
        }
      }, [state, yaw, pitch, zoom])

      useEffect(function () {
        function onKeyDown(event) { if (event.key === 'Escape') props.onClose() }
        window.addEventListener('keydown', onKeyDown)
        return function () { window.removeEventListener('keydown', onKeyDown) }
      }, [])

      const geometry = state.status === 'ready' ? state.geometry : undefined
      return h('div', { className: 'dsh-dh-wb-modal', onClick: function (event) { if (event.target === event.currentTarget) props.onClose() } }, [
        h('div', { key: 'panel', className: 'dsh-dh-wb-modalpanel dsh-dh-modelpanel', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('workbench.viewerTitle') }, [
          h('div', { key: 'head', className: 'dsh-dh-wb-modalhead' }, [
            h('div', { key: 'copy' }, [
              h('h2', { key: 't' }, props.title),
              h('span', { key: 'm', className: 'dsh-dh-wb-count' }, geometry === undefined ? t('workbench.viewerLoading') : t('workbench.viewerStats').replace('{vertices}', String(geometry.vertices.length / 3)).replace('{triangles}', String(geometry.triangles))),
            ]),
            h(Button, { key: 'close', size: 'xs', icon: 'close', onClick: props.onClose }, t('workbench.close')),
          ]),
          state.status === 'error'
            ? h('div', { key: 'error', className: 'dsh-dh-emptybox' }, [h('p', { key: 'e', className: 'dsh-dh-muted' }, state.error)])
            : h('canvas', {
                key: 'canvas',
                ref: canvasRef,
                className: 'dsh-dh-modelcanvas',
                onPointerDown: function (event) {
                  dragRef.current = { x: event.clientX, y: event.clientY, yaw: yaw, pitch: pitch }
                  event.currentTarget.setPointerCapture(event.pointerId)
                },
                onPointerMove: function (event) {
                  if (dragRef.current === null) return
                  const dx = event.clientX - dragRef.current.x
                  const dy = event.clientY - dragRef.current.y
                  setYaw(dragRef.current.yaw + dx * 0.008)
                  setPitch(Math.max(-1.35, Math.min(1.35, dragRef.current.pitch + dy * 0.008)))
                },
                onPointerUp: function () { dragRef.current = null },
                onPointerCancel: function () { dragRef.current = null },
                onWheel: function (event) {
                  event.preventDefault()
                  setZoom(function (value) { return Math.max(0.3, Math.min(4, value * (event.deltaY > 0 ? 0.92 : 1.08))) })
                },
              }),
          h('div', { key: 'actions', className: 'dsh-dh-modelactions' }, [
            h(Button, { key: 'spin', size: 'xs', kind: spin ? 'primary' : 'ghost', pressed: spin, onClick: function () { setSpin(function (value) { return !value }) } }, t('workbench.viewerSpin')),
            h(Button, { key: 'reset', size: 'xs', onClick: function () { setYaw(-0.7); setPitch(-0.28); setZoom(1) } }, t('workbench.viewerReset')),
            h('span', { key: 'hint', className: 'dsh-dh-modelhint' }, t('workbench.viewerHint')),
          ]),
        ]),
      ])
    }

    function WorkbenchView(props) {
      const t = props.t
      const [kind, setKind] = useState('all')
      const [status, setStatus] = useState('all')
      const [selected, setSelected] = useState([])
      const [compareOpen, setCompareOpen] = useState(false)
      const [detailId, setDetailId] = useState(null)
      const [viewerId, setViewerId] = useState(null)
      const [draft, setDraft] = useState(null)
      const [draftText, setDraftText] = useState('')
      const [mode, setMode] = useState('gallery')
      const [videoFrames, setVideoFrames] = useState({ status: 'idle', frames: [], duration: 0, error: '' })
      const [subtitleQa, setSubtitleQa] = useState({ status: 'idle', data: null, error: '' })
      const [batchPreflight, setBatchPreflight] = useState({ status: 'idle', data: null, error: '' })
      const [reportHistory, setReportHistory] = useState({ status: 'idle', data: null, error: '' })
      const [reportCompare, setReportCompare] = useState({ status: 'idle', data: null, error: '' })
      const [reportSelection, setReportSelection] = useState({ before: '', after: '' })
      const [lineageBoard, setLineageBoard] = useState({ status: 'idle', data: null, error: '' })
      const [lineageMerge, setLineageMerge] = useState({ status: 'idle', data: null, error: '' })
      const artifacts = arrayOf(props.data === null || props.data === undefined ? [] : props.data.artifacts)
      const runs = arrayOf(props.data === null || props.data === undefined ? [] : props.data.runs)
      const filtered = artifacts.filter(function (artifact) {
        if (kind !== 'all' && artifact.kind !== kind) return false
        if (status !== 'all' && artifact.status !== status) return false
        return true
      })
      const selectedArtifacts = selected.map(function (id) {
        return artifacts.find(function (artifact) { return artifact.id === id })
      }).filter(function (artifact) {
        if (artifact === undefined || artifact.kind !== 'image') return false
        const file = arrayOf(artifact.files)[0]
        return file !== undefined && file.exists !== false
      })

      function toggleSelected(id) {
        if (selected.indexOf(id) !== -1) {
          setSelected(selected.filter(function (entry) { return entry !== id }))
          return
        }
        if (selected.length >= 4) {
          props.onNotify('warn', t('workbench.compareLimit'))
          return
        }
        setSelected(selected.concat(id))
      }

      useEffect(function () {
        if (detailId === null) return undefined
        function onKeyDown(event) {
          if (event.key === 'Escape') closeDetail()
        }
        window.addEventListener('keydown', onKeyDown)
        return function () { window.removeEventListener('keydown', onKeyDown) }
      }, [detailId])

      function openArtifact(artifact) {
        const file = arrayOf(artifact.files)[0]
        if (file === undefined || file.exists === false) {
          props.onNotify('warn', t('workbench.missing'))
          return
        }
        if (typeof props.onOpenPreview === 'function' && props.onOpenPreview(artifact, file) === true) return
        const url = workbenchFileUrl(props.data === null ? '' : props.data.project, artifact.id, file.index)
        window.open(url, '_blank', 'noopener,noreferrer')
      }

      function openDetail(artifact) {
        setDetailId(artifact.id)
        setDraft(null)
        setDraftText('')
      }

      function openViewer(artifact) {
        if (artifact.kind !== 'model' && (!artifact.model3d || !artifact.model3d.format)) {
          props.onNotify('warn', t('workbench.viewerFailed'))
          return
        }
        setViewerId(artifact.id)
      }

      function loadSubtitleQa(withRegister, parentId) {
        if (detailArtifact === undefined) return
        const params = new URLSearchParams()
        if (props.data !== null && props.data !== undefined && typeof props.data.project === 'string') params.set('project', props.data.project)
        params.set('id', detailArtifact.id)
        if (withRegister === true) params.set('register', '1')
        if (typeof parentId === 'string' && parentId !== '') params.set('parent', parentId)
        setSubtitleQa({ status: 'loading', data: null, error: '' })
        fetch('/design-hub/video/subtitle-qa?' + params.toString(), { headers: { accept: 'application/json' } })
          .then(function (response) { return response.json().then(function (body) { return { ok: response.ok, body: body } }) })
          .then(function (result) {
            if (result.ok !== true || result.body === null || result.body.ok !== true) throw new Error(result.body && result.body.error ? result.body.error : 'subtitle qa failed')
            setSubtitleQa({ status: 'ready', data: result.body, error: '' })
            if (withRegister === true && typeof props.onRefresh === 'function') props.onRefresh()
            if (withRegister === true) loadReportHistory()
          })
          .catch(function (cause) { setSubtitleQa({ status: 'error', data: null, error: String(cause && cause.message ? cause.message : cause) }) })
      }

      function loadBatchPreflight(withRegister, parentId) {
        if (detailArtifact === undefined) return
        const params = new URLSearchParams()
        if (props.data !== null && props.data !== undefined && typeof props.data.project === 'string') params.set('project', props.data.project)
        params.set('id', detailArtifact.id)
        params.set('formatIds', 'landscape-1080p,vertical-1080x1920,square-1080')
        if (withRegister === true) params.set('register', '1')
        if (typeof parentId === 'string' && parentId !== '') params.set('parent', parentId)
        setBatchPreflight({ status: 'loading', data: null, error: '' })
        fetch('/design-hub/video/batch-preflight?' + params.toString(), { headers: { accept: 'application/json' } })
          .then(function (response) { return response.json().then(function (body) { return { ok: response.ok, body: body } }) })
          .then(function (result) {
            if (result.ok !== true || result.body === null || result.body.ok !== true) throw new Error(result.body && result.body.error ? result.body.error : 'batch preflight failed')
            setBatchPreflight({ status: 'ready', data: result.body, error: '' })
            if (withRegister === true && typeof props.onRefresh === 'function') props.onRefresh()
            if (withRegister === true) loadReportHistory()
          })
          .catch(function (cause) { setBatchPreflight({ status: 'error', data: null, error: String(cause && cause.message ? cause.message : cause) }) })
      }

      function loadReportHistory() {
        if (detailArtifact === undefined || detailFile === undefined || typeof detailFile.path !== 'string') return
        const params = new URLSearchParams()
        if (props.data !== null && props.data !== undefined && typeof props.data.project === 'string') params.set('project', props.data.project)
        params.set('target', detailFile.path)
        setReportHistory({ status: 'loading', data: null, error: '' })
        fetch('/design-hub/video/reports?' + params.toString(), { headers: { accept: 'application/json' } })
          .then(function (response) { return response.json().then(function (body) { return { ok: response.ok, body: body } }) })
          .then(function (result) {
            if (result.ok !== true || result.body === null || result.body.ok !== true) throw new Error(result.body && result.body.error ? result.body.error : 'history failed')
            setReportHistory({ status: 'ready', data: result.body, error: '' })
          })
          .catch(function (cause) { setReportHistory({ status: 'error', data: null, error: String(cause && cause.message ? cause.message : cause) }) })
      }

      function pickReport(id, role) {
        const next = Object.assign({}, reportSelection, { [role]: id })
        setReportSelection(next)
        if (next.before === '' || next.after === '') return
        const params = new URLSearchParams()
        if (props.data !== null && props.data !== undefined && typeof props.data.project === 'string') params.set('project', props.data.project)
        params.set('before', next.before)
        params.set('after', next.after)
        setReportCompare({ status: 'loading', data: null, error: '' })
        fetch('/design-hub/video/reports/compare?' + params.toString(), { headers: { accept: 'application/json' } })
          .then(function (response) { return response.json().then(function (body) { return { ok: response.ok, body: body } }) })
          .then(function (result) {
            if (result.ok !== true || result.body === null || result.body.ok !== true) throw new Error(result.body && result.body.error ? result.body.error : 'compare failed')
            setReportCompare({ status: 'ready', data: result.body, error: '' })
          })
          .catch(function (cause) { setReportCompare({ status: 'error', data: null, error: String(cause && cause.message ? cause.message : cause) }) })
      }

      function createLineageBoard() {
        if (detailArtifact === undefined) return
        const params = new URLSearchParams()
        if (props.data !== null && props.data !== undefined && typeof props.data.project === 'string') params.set('project', props.data.project)
        params.set('id', detailArtifact.id)
        setLineageBoard({ status: 'loading', data: null, error: '' })
        fetch('/design-hub/video/lineage-board?' + params.toString(), { headers: { accept: 'application/json' } })
          .then(function (response) { return response.json().then(function (body) { return { ok: response.ok, body: body } }) })
          .then(function (result) {
            if (result.ok !== true || result.body === null || result.body.ok !== true) throw new Error(result.body && result.body.error ? result.body.error : 'lineage board failed')
            setLineageBoard({ status: 'ready', data: result.body, error: '' })
            if (typeof props.onNotify === 'function') props.onNotify('ok', t('workbench.lineageBoardReady') + ' · ' + result.body.board.id)
            setMode('canvas')
            closeDetail()
          })
          .catch(function (cause) { setLineageBoard({ status: 'error', data: null, error: String(cause && cause.message ? cause.message : cause) }) })
      }

      function mergeLineageBoards(confirm) {
        if (detailArtifact === undefined) return
        const params = new URLSearchParams()
        if (props.data !== null && props.data !== undefined && typeof props.data.project === 'string') params.set('project', props.data.project)
        params.set('id', detailArtifact.id)
        const route = confirm === true ? '/design-hub/video/merge-lineage' : '/design-hub/video/merge-preview'
        setLineageMerge({ status: 'loading', data: null, error: '' })
        fetch(route + '?' + params.toString(), { headers: { accept: 'application/json' } })
          .then(function (response) { return response.json().then(function (body) { return { ok: response.ok, body: body } }) })
          .then(function (result) {
            if (result.ok !== true || result.body === null || result.body.ok !== true) throw new Error(result.body && result.body.error ? result.body.error : 'merge failed')
            setLineageMerge({ status: 'ready', data: result.body, error: '' })
            if (typeof props.onNotify === 'function') props.onNotify('ok', confirm === true ? t('workbench.lineageMerged') + ' · ' + String(result.body.archived.length) : t('workbench.lineageMergePreview'))
            if (confirm === true) loadReportHistory()
          })
          .catch(function (cause) { setLineageMerge({ status: 'error', data: null, error: String(cause && cause.message ? cause.message : cause) }) })
      }

      function closeDetail() {
        setDetailId(null)
        setDraft(null)
        setDraftText('')
      }

      function handleImageClick(event) {
        const image = event.currentTarget.querySelector('img')
        if (image === null) return
        const rect = image.getBoundingClientRect()
        if (rect.width === 0 || rect.height === 0) return
        const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
        const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height))
        setDraft({ x: x, y: y })
        setDraftText('')
      }

      function saveAnnotation() {
        const artifact = artifacts.find(function (entry) { return entry.id === detailId })
        if (artifact === undefined || draft === null) return
        props.onAnnotate(artifact.id, { x: draft.x, y: draft.y, text: draftText.trim() === '' ? t('workbench.annotations') : draftText.trim() })
        setDraft(null)
        setDraftText('')
      }

      let content
      if (props.status === 'loading' && props.data === null) {
        content = h('div', { className: 'dsh-dh-emptybox' }, [
          h('div', { key: 's', className: 'dsh-dh-spinner' }),
          h('p', { key: 't', className: 'dsh-dh-sub' }, t('workbench.loading')),
        ])
      } else if (props.status === 'error' && props.data === null) {
        content = h('div', { className: 'dsh-dh-emptybox' }, [
          h('div', { key: 'i', className: 'dsh-dh-emptyicon' }, h(Icon, { name: 'warn', size: 22 })),
          h('h2', { key: 't', className: 'dsh-dh-h2' }, t('workbench.loadFailed')),
          h('p', { key: 'm', className: 'dsh-dh-muted' }, props.error),
          h(Button, { key: 'b', kind: 'primary', icon: 'refresh', onClick: props.onRefresh }, t('common.retry')),
        ])
      } else if (artifacts.length === 0) {
        content = h('div', { className: 'dsh-dh-emptybox' }, [
          h('div', { key: 'i', className: 'dsh-dh-emptyicon' }, h(Icon, { name: 'grid', size: 22 })),
          h('h2', { key: 't', className: 'dsh-dh-h2' }, t('workbench.emptyTitle')),
          h('p', { key: 'm', className: 'dsh-dh-muted' }, t('workbench.emptyHint')),
        ])
      } else {
        content = h('div', { className: 'dsh-dh-wb-grid' }, filtered.map(function (artifact) {
          const file = arrayOf(artifact.files)[0]
          const selectedNow = selected.indexOf(artifact.id) !== -1
          const imageUrl = artifact.kind === 'image' && file !== undefined && file.exists !== false
            ? workbenchThumbUrl(props.data.project, artifact.id, file.index)
            : ''
          const fullUrl = file === undefined ? '' : workbenchFileUrl(props.data.project, artifact.id, file.index)
          return h('article', {
            key: artifact.id,
            className: 'dsh-dh-wb-card' + (selectedNow ? ' is-selected' : ''),
          }, [
            h('div', {
              key: 'thumb',
              className: 'dsh-dh-wb-thumb',
              role: 'button',
              tabIndex: 0,
              title: t('workbench.annotate'),
              onClick: function () { openDetail(artifact) },
              onKeyDown: function (event) { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openDetail(artifact) } },
            }, imageUrl === ''
              ? h('span', { className: 'dsh-dh-wb-kind' }, artifact.kind)
              : h('img', {
                  src: imageUrl,
                  alt: artifact.title,
                  loading: 'lazy',
                  decoding: 'async',
                  onError: function (event) {
                    if (event.currentTarget.dataset.fallback === '1') return
                    event.currentTarget.dataset.fallback = '1'
                    event.currentTarget.src = fullUrl
                  },
                })),
            h('div', { key: 'body', className: 'dsh-dh-wb-body' }, [
              h('div', { key: 'title', className: 'dsh-dh-wb-titlerow' }, [
                h('h3', { key: 't', className: 'dsh-dh-wb-title', title: artifact.title }, artifact.title),
                h(StatusPill, { key: 's', status: artifact.status, label: t('workbench.status.' + artifact.status) }),
              ]),
              h('div', { key: 'meta', className: 'dsh-dh-wb-meta' }, [
                h('span', { key: 'k' }, artifact.kind),
                h('span', { key: 'f' }, String(arrayOf(artifact.files).length) + ' ' + t('workbench.files')),
                artifact.runId === '' ? null : h('span', { key: 'r', className: 'dsh-dh-wb-runid', title: artifact.runId }, 'run'),
                artifact.print && artifact.print.formatId ? h('span', { key: 'p', className: 'dsh-dh-wb-runid', title: 'print' }, 'print') : null,
                artifact.model3d && artifact.model3d.format ? h('span', { key: 'm3', className: 'dsh-dh-wb-runid', title: '3D' }, '3d') : null,
              ]),
              arrayOf(artifact.tags).length === 0 ? null : h('div', { key: 'tags', className: 'dsh-dh-wb-tags' }, arrayOf(artifact.tags).map(function (tag) {
                return h('span', { key: tag, className: 'dsh-dh-wb-tag' }, tag)
              })),
              h('div', { key: 'actions', className: 'dsh-dh-wb-actions' }, [
                h(Button, {
                  key: 'open',
                  size: 'xs',
                  onClick: function () { openArtifact(artifact) },
                  disabled: file === undefined || file.exists === false,
                }, t('workbench.open')),
                artifact.kind === 'model' || (artifact.model3d && artifact.model3d.format) ? h(Button, {
                  key: 'viewer',
                  size: 'xs',
                  onClick: function () { openViewer(artifact) },
                }, t('workbench.viewerOpen')) : null,
                h(Button, {
                  key: 'annotate',
                  size: 'xs',
                  onClick: function () { openDetail(artifact) },
                }, t('workbench.annotate')),
                h(Button, {
                  key: 'select',
                  size: 'xs',
                  kind: selectedNow ? 'primary' : 'ghost',
                  pressed: selectedNow,
                  onClick: function () { toggleSelected(artifact.id) },
                }, selectedNow ? t('workbench.unselect') : t('workbench.select')),
                artifact.status === 'approved' || artifact.status === 'rejected' ? null : h(Button, {
                  key: 'approve',
                  size: 'xs',
                  onClick: function () { props.onStatus(artifact.id, 'approved') },
                }, t('workbench.approve')),
                artifact.status === 'approved' || artifact.status === 'rejected' ? null : h(Button, {
                  key: 'reject',
                  size: 'xs',
                  onClick: function () { props.onStatus(artifact.id, 'rejected') },
                }, t('workbench.reject')),
              ]),
              h('div', { key: 'time', className: 'dsh-dh-wb-time' }, t('workbench.updated').replace('{time}', workbenchTime(artifact.updatedAt))),
            ]),
          ])
        }))
      }

      const detailArtifact = artifacts.find(function (artifact) { return artifact.id === detailId })
      const viewerArtifact = artifacts.find(function (artifact) { return artifact.id === viewerId })
      const detailFile = detailArtifact === undefined ? undefined : arrayOf(detailArtifact.files)[0]
      const detailUrl = detailArtifact === undefined || detailFile === undefined
        ? ''
        : workbenchFileUrl(props.data.project, detailArtifact.id, detailFile.index)

      useEffect(function () {
        if (detailArtifact === undefined || detailArtifact.kind !== 'video') {
          setVideoFrames({ status: 'idle', frames: [], duration: 0, error: '' })
          setSubtitleQa({ status: 'idle', data: null, error: '' })
          setBatchPreflight({ status: 'idle', data: null, error: '' })
          setReportHistory({ status: 'idle', data: null, error: '' })
          setReportCompare({ status: 'idle', data: null, error: '' })
          setReportSelection({ before: '', after: '' })
          setLineageBoard({ status: 'idle', data: null, error: '' })
          setLineageMerge({ status: 'idle', data: null, error: '' })
          return undefined
        }
        let cancelled = false
        const params = new URLSearchParams()
        if (props.data !== null && props.data !== undefined && typeof props.data.project === 'string') params.set('project', props.data.project)
        params.set('id', detailArtifact.id)
        setVideoFrames({ status: 'loading', frames: [], duration: 0, error: '' })
        setSubtitleQa({ status: 'idle', data: null, error: '' })
        setBatchPreflight({ status: 'idle', data: null, error: '' })
        setReportHistory({ status: 'idle', data: null, error: '' })
        setReportCompare({ status: 'idle', data: null, error: '' })
        setReportSelection({ before: '', after: '' })
        setLineageBoard({ status: 'idle', data: null, error: '' })
        setLineageMerge({ status: 'idle', data: null, error: '' })
        fetch('/design-hub/video/frames?' + params.toString(), { headers: { accept: 'application/json' } })
          .then(function (response) { return response.json().then(function (body) { return { ok: response.ok, body: body } }) })
          .then(function (result) {
            if (cancelled) return
            if (result.ok !== true || result.body === null || result.body.ok !== true) throw new Error(result.body && result.body.error ? result.body.error : 'frames failed')
            setVideoFrames({ status: 'ready', frames: Array.isArray(result.body.frames) ? result.body.frames : [], duration: result.body.duration || 0, error: '' })
          })
          .catch(function (cause) {
            if (cancelled) return
            setVideoFrames({ status: 'error', frames: [], duration: 0, error: String(cause && cause.message ? cause.message : cause) })
          })
        return function () { cancelled = true }
      }, [detailId, props.data])

      return h('div', { className: 'dsh-dh-view dsh-dh-wb' }, [
        h('div', { key: 'head', className: 'dsh-dh-wb-head' }, [
          h('div', { key: 'copy' }, [
            h('h2', { key: 't', className: 'dsh-dh-h2' }, t('workbench.title')),
            h('p', { key: 's', className: 'dsh-dh-sub' }, t('workbench.subtitle')),
          ]),
          h('div', { key: 'headops', className: 'dsh-dh-wb-headops' }, [
            h('div', { key: 'mode', className: 'dsh-dh-wb-mode' }, [
              h(Button, { key: 'g', size: 'sm', kind: mode === 'gallery' ? 'primary' : 'ghost', onClick: function () { setMode('gallery') } }, t('workbench.gallery')),
              h(Button, { key: 'c', size: 'sm', kind: mode === 'canvas' ? 'primary' : 'ghost', onClick: function () { setMode('canvas') } }, t('workbench.canvas')),
            ]),
            h('div', { key: 'refresh' }, h(Button, { size: 'sm', icon: 'refresh', onClick: props.onRefresh, disabled: props.status === 'loading' }, t('workbench.refresh'))),
          ]),
        ]),
        h('div', { key: 'toolbar', className: 'dsh-dh-wb-toolbar' }, [
          h('label', { key: 'project', className: 'dsh-dh-wb-projectwrap' }, [
            h('span', { key: 'l', className: 'dsh-dh-wb-projectlabel' }, t('workbench.project')),
            h('input', {
              key: 'i',
              type: 'text',
              className: 'dsh-dh-wb-project',
              value: props.project,
              placeholder: t('workbench.projectPlaceholder'),
              title: t('workbench.projectHint'),
              onChange: function (event) { props.onProject(event.target.value) },
              onKeyDown: function (event) { if (event.key === 'Enter') props.onRefresh() },
            }),
          ]),
          mode === 'gallery' ? h(SelectBox, {
            key: 'kind',
            label: t('workbench.filterKind'),
            value: kind,
            onChange: setKind,
            options: [{ id: 'all', label: t('workbench.allKinds') }].concat([
              'image', 'video', 'html', 'pdf', 'code', 'tokens', 'doc', 'other',
            ].map(function (value) { return { id: value, label: value } })),
          }) : null,
          mode === 'gallery' ? h(SelectBox, {
            key: 'status',
            label: t('workbench.filterStatus'),
            value: status,
            onChange: setStatus,
            options: [{ id: 'all', label: t('workbench.allStatus') }].concat([
              'draft', 'candidate', 'approved', 'rejected', 'archived',
            ].map(function (value) { return { id: value, label: t('workbench.status.' + value) } })),
          }) : null,
          mode === 'gallery' ? h('div', { key: 'spacer', className: 'dsh-dh-wb-spacer' }) : null,
          mode === 'gallery' ? h('span', { key: 'count', className: 'dsh-dh-wb-count' }, t('workbench.selected').replace('{n}', String(selectedArtifacts.length))) : null,
          mode === 'gallery' ? h(Button, {
            key: 'compare',
            size: 'sm',
            kind: compareOpen ? 'primary' : 'ghost',
            icon: 'compare',
            disabled: selectedArtifacts.length < 2,
            onClick: function () { setCompareOpen(!compareOpen) },
          }, compareOpen ? t('workbench.exitCompare') : t('workbench.compare')) : null,
        ]),
        mode === 'gallery' && compareOpen && selectedArtifacts.length >= 2
          ? h('section', { key: 'cmp', className: 'dsh-dh-wb-comparepanel' }, [
              h('div', { key: 'h', className: 'dsh-dh-wb-comparehead' }, [
                h('h3', { key: 't' }, t('workbench.compareTitle')),
                h('span', { key: 'n', className: 'dsh-dh-wb-count' }, t('workbench.selected').replace('{n}', String(selectedArtifacts.length))),
              ]),
              h('div', {
                key: 'grid',
                className: 'dsh-dh-wb-comparegrid',
                style: { gridTemplateColumns: 'repeat(' + String(selectedArtifacts.length) + ',minmax(0,1fr))' },
              }, selectedArtifacts.map(function (artifact) {
                const file = arrayOf(artifact.files)[0]
                return h('figure', { key: artifact.id, className: 'dsh-dh-wb-figure' }, [
                  h('img', {
                    key: 'i',
                    src: workbenchFileUrl(props.data.project, artifact.id, file.index),
                    alt: artifact.title,
                    loading: 'lazy',
                    decoding: 'async',
                  }),
                  h('figcaption', { key: 'c' }, [
                    h('strong', { key: 't' }, artifact.title),
                    h(StatusPill, { key: 's', status: artifact.status, label: t('workbench.status.' + artifact.status) }),
                  ]),
                ])
              })),
            ])
          : null,
        mode === 'canvas'
          ? h(CanvasView, {
              key: 'canvas',
              t: t,
              project: props.data === null ? props.project : props.data.project,
              artifacts: props.data === null ? [] : arrayOf(props.data.artifacts),
              onOpenArtifact: openArtifact,
              onOpenDetail: openDetail,
              onNotify: props.onNotify,
            })
          : h('div', { key: 'content', className: 'dsh-dh-wb-content' }, content),
        h('section', { key: 'runs', className: 'dsh-dh-wb-runs' }, [
          h('h3', { key: 't', className: 'dsh-dh-wb-runhead' }, t('workbench.runs')),
          runs.length === 0
            ? h('p', { key: 'empty', className: 'dsh-dh-muted' }, t('workbench.noRuns'))
            : h('div', { key: 'table', className: 'dsh-dh-tablewrap' }, h('table', { className: 'dsh-dh-table' }, [
                h('thead', { key: 'h' }, h('tr', null, [
                  h('th', { key: 'e' }, 'engine'),
                  h('th', { key: 's' }, 'status'),
                  h('th', { key: 'l' }, 'label'),
                  h('th', { key: 'o' }, 'outputs'),
                ])),
                h('tbody', { key: 'b' }, runs.map(function (run) {
                  return h('tr', { key: run.id }, [
                    h('td', { key: 'e' }, run.engine),
                    h('td', { key: 's' }, run.status),
                    h('td', { key: 'l' }, run.label),
                    h('td', { key: 'o' }, String(arrayOf(run.outputs).length)),
                  ])
                })),
              ])),
        ]),
        detailArtifact === undefined ? null : h('div', {
          key: 'modal',
          className: 'dsh-dh-wb-modal',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': detailArtifact.title,
          onClick: closeDetail,
        }, h('div', {
          key: 'panel',
          className: 'dsh-dh-wb-modalpanel',
          onClick: function (event) { event.stopPropagation() },
        }, [
          h('div', { key: 'head', className: 'dsh-dh-wb-modalhead' }, [
            h('div', { key: 'title' }, [
              h('h2', { key: 't' }, detailArtifact.title),
              h('span', { key: 'm', className: 'dsh-dh-wb-count' }, detailArtifact.kind + ' · ' + detailArtifact.status + (detailArtifact.print && detailArtifact.print.formatId ? ' · ' + detailArtifact.print.formatId : '') + (detailArtifact.model3d && detailArtifact.model3d.format ? ' · ' + detailArtifact.model3d.format : '')),
            ]),
            h(Button, { key: 'close', size: 'xs', icon: 'close', onClick: closeDetail, label: t('workbench.close') }, t('workbench.close')),
          ]),
          h('div', { key: 'body', className: 'dsh-dh-wb-modalbody' }, [
            detailUrl === '' ? null : h('div', {
              key: 'annotator',
              className: 'dsh-dh-wb-annotator',
              onClick: handleImageClick,
            }, [
              detailArtifact.kind === 'video'
                ? h('video', { key: 'video', src: detailUrl, controls: true, preload: 'metadata', className: 'dsh-dh-wb-video' })
                : h('img', { key: 'img', src: detailUrl, alt: detailArtifact.title, decoding: 'async' }),
              arrayOf(detailArtifact.annotations).map(function (annotation, index) {
                return h('button', {
                  key: annotation.id,
                  type: 'button',
                  className: 'dsh-dh-wb-pin',
                  style: { left: String(annotation.x * 100) + '%', top: String(annotation.y * 100) + '%' },
                  title: annotation.text,
                  'aria-label': annotation.text,
                  onClick: function (event) { event.stopPropagation() },
                }, String(index + 1))
              }),
              draft === null ? null : h('span', {
                key: 'draft',
                className: 'dsh-dh-wb-pin is-draft',
                style: { left: String(draft.x * 100) + '%', top: String(draft.y * 100) + '%' },
              }, '+'),
            ]),
            detailUrl === '' ? h('p', { key: 'missing', className: 'dsh-dh-muted' }, t('workbench.missing')) : null,
            detailUrl === '' ? null : h('p', { key: 'hint', className: 'dsh-dh-wb-hint' }, t('workbench.clickImage')),
            detailArtifact.kind !== 'video' ? null : h('div', { key: 'frames', className: 'dsh-dh-wb-frames' }, [
              h('h3', { key: 'h' }, t('workbench.keyframes') + (videoFrames.duration > 0 ? ' · ' + String(Math.round(videoFrames.duration * 10) / 10) + 's' : '')),
              videoFrames.status === 'loading' ? h('p', { key: 'loading', className: 'dsh-dh-wb-hint' }, t('workbench.framesLoading')) : null,
              videoFrames.status === 'error' ? h('p', { key: 'error', className: 'dsh-dh-wb-hint' }, videoFrames.error) : null,
              videoFrames.status !== 'ready' ? null : h('div', { key: 'strip', className: 'dsh-dh-wb-framestrip' }, videoFrames.frames.map(function (frame, index) {
                return h('a', {
                  key: String(index),
                  className: 'dsh-dh-wb-framecard',
                  href: frame.url,
                  target: '_blank',
                  rel: 'noopener noreferrer',
                  title: String(frame.time) + 's',
                }, [
                  h('img', { key: 'img', src: frame.url, alt: t('workbench.keyframes') + ' ' + String(frame.time) + 's', loading: 'lazy' }),
                  h('span', { key: 't' }, String(frame.time) + 's'),
                ])
              })),
            ]),
            detailArtifact.kind !== 'video' ? null : h('div', { key: 'videoqa', className: 'dsh-dh-wb-videoqa' }, [
              h('div', { key: 'actions', className: 'dsh-dh-wb-videoqatools' }, [
                h(Button, { key: 'qa', size: 'xs', onClick: loadSubtitleQa, disabled: subtitleQa.status === 'loading' }, subtitleQa.status === 'loading' ? t('workbench.subtitleQaLoading') : t('workbench.subtitleQa')),
                h(Button, { key: 'batch', size: 'xs', onClick: loadBatchPreflight, disabled: batchPreflight.status === 'loading' }, batchPreflight.status === 'loading' ? t('workbench.batchLoading') : t('workbench.batchPreflight')),
                h(Button, { key: 'history', size: 'xs', onClick: loadReportHistory, disabled: reportHistory.status === 'loading' }, reportHistory.status === 'loading' ? t('workbench.historyLoading') : t('workbench.reportHistory')),
                h(Button, { key: 'lineage', size: 'xs', kind: 'primary', onClick: createLineageBoard, disabled: lineageBoard.status === 'loading' }, lineageBoard.status === 'loading' ? t('workbench.lineageBoardLoading') : t('workbench.lineageBoard')),
                h(Button, { key: 'merge', size: 'xs', onClick: function () { mergeLineageBoards(false) }, disabled: lineageMerge.status === 'loading' }, lineageMerge.status === 'loading' ? t('workbench.lineageMerging') : t('workbench.lineageMerge')),
              ]),
              subtitleQa.status === 'error' ? h('p', { key: 'qaerr', className: 'dsh-dh-wb-hint' }, subtitleQa.error) : null,
              subtitleQa.status === 'ready' && subtitleQa.data !== null ? h('div', { key: 'qaresult', className: 'dsh-dh-wb-qa' }, [
                h('div', { key: 'head', className: 'dsh-dh-wb-qasummary' }, [
                  h(StatChip, { key: 'v', value: subtitleQa.data.verdict.toUpperCase(), label: 'QA' }),
                  h(StatChip, { key: 'c', value: subtitleQa.data.summary.cues, label: 'cues' }),
                  h(StatChip, { key: 'l', value: subtitleQa.data.summary.longestLine, label: 'max chars' }),
                  h(StatChip, { key: 'p', value: subtitleQa.data.summary.maxCps, label: 'max CPS' }),
                  h(StatChip, { key: 'o', value: subtitleQa.data.summary.overlaps, label: 'overlaps' }),
                ]),
                subtitleQa.data.findings.length === 0 ? h('p', { key: 'ok', className: 'dsh-dh-wb-hint' }, t('workbench.subtitleQaPass')) : h('ul', { key: 'findings', className: 'dsh-dh-wb-qafindings' }, subtitleQa.data.findings.slice(0, 10).map(function (finding, index) {
                  return h('li', { key: String(index), className: 'is-' + String(finding.severity) }, [h('code', { key: 'r' }, finding.ruleId), h('span', { key: 'w' }, finding.where), h('span', { key: 'a' }, finding.actual)])
                })),
              ]) : null,
              subtitleQa.status === 'ready' && subtitleQa.data !== null ? h('div', { key: 'qaregister', className: 'dsh-dh-wb-registerrow' }, [
                subtitleQa.data.artifact === undefined
                  ? h(Button, { key: 'register', size: 'xs', kind: 'primary', onClick: function () { loadSubtitleQa(true) } }, t('workbench.registerReport'))
                  : h('span', { key: 'done', className: 'dsh-dh-wb-hint' }, t('workbench.reportRegistered') + ' · ' + String(subtitleQa.data.artifact.id)),
              ]) : null,
              batchPreflight.status === 'error' ? h('p', { key: 'batcherr', className: 'dsh-dh-wb-hint' }, batchPreflight.error) : null,
              batchPreflight.status === 'ready' && batchPreflight.data !== null ? h('div', { key: 'batchresult', className: 'dsh-dh-wb-batch' }, batchPreflight.data.results.map(function (entry) {
                return h('div', { key: entry.formatId, className: 'dsh-dh-wb-batchcard is-' + String(entry.verdict) }, [
                  h('strong', { key: 'f' }, entry.formatId),
                  h('span', { key: 'v' }, String(entry.verdict).toUpperCase() + ' · ' + String(entry.score) + '/100'),
                  h('span', { key: 'a' }, String(entry.aspect)),
                  h('span', { key: 'r' }, entry.findings.filter(function (finding) { return finding.severity !== 'info' }).map(function (finding) { return finding.ruleId }).join(', ') || 'ok'),
                ])
              })) : null,
              batchPreflight.status === 'ready' && batchPreflight.data !== null ? h('div', { key: 'batchregister', className: 'dsh-dh-wb-registerrow' }, [
                batchPreflight.data.artifact === undefined
                  ? h(Button, { key: 'register', size: 'xs', kind: 'primary', onClick: function () { loadBatchPreflight(true) } }, t('workbench.registerReport'))
                  : h('span', { key: 'done', className: 'dsh-dh-wb-hint' }, t('workbench.reportRegistered') + ' · ' + String(batchPreflight.data.artifact.id)),
              ]) : null,
              lineageMerge.status === 'ready' && lineageMerge.data !== null && lineageMerge.data.preview === true ? h('div', { key: 'mergepreview', className: 'dsh-dh-wb-registerrow' }, [
                h('span', { key: 's', className: 'dsh-dh-wb-hint' }, t('workbench.lineageMergePreview') + ' · ' + String(lineageMerge.data.wouldMerge.length)),
                lineageMerge.data.wouldMerge.length > 0 ? h(Button, { key: 'confirm', size: 'xs', kind: 'primary', onClick: function () { mergeLineageBoards(true) } }, t('workbench.lineageMergeConfirm')) : null,
              ]) : null,
            ]),
            detailArtifact.kind !== 'video' ? null : h('div', { key: 'reportlineage', className: 'dsh-dh-wb-lineage' }, [
              reportHistory.status === 'loading' ? h('p', { key: 'loading', className: 'dsh-dh-wb-hint' }, t('workbench.historyLoading')) : null,
              reportHistory.status === 'error' ? h('p', { key: 'error', className: 'dsh-dh-wb-hint' }, reportHistory.error) : null,
              reportHistory.status !== 'ready' || reportHistory.data === null ? null : h('div', { key: 'list', className: 'dsh-dh-wb-lineagelist' }, reportHistory.data.chain.map(function (entry, index) {
                return h('div', { key: entry.id, className: 'dsh-dh-wb-lineageitem' }, [
                  h('div', { key: 'meta', className: 'dsh-dh-wb-lineagemeta' }, [
                    h('strong', { key: 'o' }, '#' + String(index + 1)),
                    h('span', { key: 'k' }, entry.kind),
                    h('span', { key: 'v' }, String(entry.summary.verdict).toUpperCase()),
                    h('span', { key: 't' }, new Date(entry.createdAt).toLocaleString()),
                  ]),
                  h('div', { key: 'actions', className: 'dsh-dh-wb-videoqatools' }, [
                    h(Button, { key: 'b', size: 'xs', onClick: function () { pickReport(entry.id, 'before') } }, reportSelection.before === entry.id ? t('workbench.baselineSet') : t('workbench.baseline')),
                    h(Button, { key: 'a', size: 'xs', onClick: function () { pickReport(entry.id, 'after') } }, reportSelection.after === entry.id ? t('workbench.candidateSet') : t('workbench.candidate')),
                    h(Button, { key: 'branch', size: 'xs', onClick: function () { return entry.kind === 'batch-preflight' ? loadBatchPreflight(true, entry.id) : loadSubtitleQa(true, entry.id) } }, t('workbench.reReview')),
                  ]),
                ])
              })),
              reportCompare.status === 'loading' ? h('p', { key: 'cmploading', className: 'dsh-dh-wb-hint' }, t('workbench.comparing')) : null,
              reportCompare.status === 'error' ? h('p', { key: 'cmperr', className: 'dsh-dh-wb-hint' }, reportCompare.error) : null,
              reportCompare.status === 'ready' && reportCompare.data !== null ? h('div', { key: 'cmp', className: 'dsh-dh-wb-lineagecompare' }, [
                ...reportCompare.data.metrics.map(function (metric) {
                  return h('div', { key: metric.key, className: 'dsh-dh-wb-lineagemetric' + (metric.changed ? ' is-changed' : '') }, [h('span', { key: 'l' }, metric.label), h('span', { key: 'b' }, String(metric.before)), h('span', { key: 'a' }, String(metric.after))])
                }),
                h('p', { key: 'f', className: 'dsh-dh-wb-hint' }, t('workbench.findings') + ' · ' + String(reportCompare.data.findings.added.length) + ' / -' + String(reportCompare.data.findings.removed.length)),
              ]) : null,
            ]),
            draft === null ? null : h('form', {
              key: 'draftform',
              className: 'dsh-dh-wb-draftform',
              onSubmit: function (event) { event.preventDefault(); saveAnnotation() },
            }, [
              h('input', {
                key: 'input',
                type: 'text',
                value: draftText,
                autoFocus: true,
                placeholder: t('workbench.annotationPlaceholder'),
                onChange: function (event) { setDraftText(event.target.value) },
              }),
              h(Button, { key: 'save', size: 'xs', kind: 'primary', onClick: saveAnnotation }, t('workbench.save')),
              h(Button, { key: 'cancel', size: 'xs', onClick: function () { setDraft(null); setDraftText('') } }, t('workbench.cancel')),
            ]),
            h('div', { key: 'list', className: 'dsh-dh-wb-annlist' }, [
              h('h3', { key: 't' }, t('workbench.annotations')),
              arrayOf(detailArtifact.annotations).length === 0
                ? h('p', { key: 'empty', className: 'dsh-dh-muted' }, t('workbench.noAnnotations'))
                : arrayOf(detailArtifact.annotations).map(function (annotation, index) {
                    return h('div', { key: annotation.id, className: 'dsh-dh-wb-annitem' }, [
                      h('span', { key: 'n', className: 'dsh-dh-wb-annnum' }, String(index + 1)),
                      h('span', { key: 't', className: 'dsh-dh-wb-anntext' }, annotation.text),
                      h(Button, {
                        key: 'x',
                        size: 'xs',
                        onClick: function () { props.onRemoveAnnotation(detailArtifact.id, annotation.id) },
                      }, t('workbench.delete')),
                    ])
                  }),
            ]),
          ]),
        ])),
        viewerArtifact === undefined ? null : h(ModelViewer, {
          key: 'modelviewer',
          artifactId: viewerArtifact.id,
          title: viewerArtifact.title,
          project: props.data === null ? '' : props.data.project,
          t: t,
          onClose: function () { setViewerId(null) },
        }),
      ])
    }

    // ------------------------------------------------------------------- panel

    class SlotErrorBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { message: '' }
        this.reset = this.reset.bind(this)
      }

      static getDerivedStateFromError(error) {
        return { message: error && error.message ? String(error.message) : String(error) }
      }

      componentDidCatch(error, info) {
        try {
          if (typeof console !== 'undefined' && typeof console.error === 'function') {
            console.error('[design-hub] panel view crashed', error, info)
          }
        } catch (cause) { /* logging must never throw */ }
      }

      reset() {
        this.setState({ message: '' })
      }

      render() {
        if (this.state.message !== '') {
          const t = this.props.t
          return h('div', { className: 'dsh-dh-emptybox' }, [
            h('h2', { key: 't', className: 'dsh-dh-h2' }, t('common.loadFailed')),
            h('p', { key: 'm', className: 'dsh-dh-muted' }, this.state.message),
            h(Button, { key: 'r', kind: 'primary', icon: 'refresh', onClick: this.reset }, t('common.retry')),
          ])
        }
        return this.props.children
      }
    }

    function engineeringUrl(base, suffix, project, path) {
      const params = new URLSearchParams()
      if (typeof project === 'string' && project !== '') params.set('project', project)
      if (typeof path === 'string' && path !== '') params.set('path', path)
      const query = params.toString()
      return base + suffix + (query === '' ? '' : '?' + query)
    }

    function useEngineeringData(base, project, refresh) {
      const [state, setState] = useState({ status: 'idle', files: [], selected: '', data: null, error: '' })
      const loadFile = useCallback(function (path) {
        if (typeof path !== 'string' || path === '') return
        setState(function (previous) { return Object.assign({}, previous, { status: 'loading', selected: path, data: null, error: '' }) })
        fetch(engineeringUrl(base, '/inspect', project, path), { headers: { accept: 'application/json' } })
          .then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + String(response.status))
            return response.json()
          })
          .then(function (body) {
            if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'inspect failed')
            setState(function (previous) { return Object.assign({}, previous, { status: 'ready', data: body, error: '' }) })
          })
          .catch(function (cause) {
            setState(function (previous) { return Object.assign({}, previous, { status: 'error', error: String(cause && cause.message ? cause.message : cause) }) })
          })
      }, [base, project])

      useEffect(function () {
        if (typeof project !== 'string' || project === '') {
          setState({ status: 'idle', files: [], selected: '', data: null, error: '' })
          return undefined
        }
        let cancelled = false
        setState({ status: 'loading', files: [], selected: '', data: null, error: '' })
        fetch(engineeringUrl(base, '/files', project, ''), { headers: { accept: 'application/json' } })
          .then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + String(response.status))
            return response.json()
          })
          .then(function (body) {
            if (cancelled) return
            if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'files failed')
            const files = Array.isArray(body.files) ? body.files : []
            setState({ status: 'ready', files: files, selected: '', data: null, error: '' })
            if (files.length > 0) loadFile(files[0].path)
          })
          .catch(function (cause) {
            if (cancelled) return
            setState({ status: 'error', files: [], selected: '', data: null, error: String(cause && cause.message ? cause.message : cause) })
          })
        return function () { cancelled = true }
      }, [base, project, refresh, loadFile])

      return { state: state, loadFile: loadFile }
    }

    function findEngineeringNode(nodes, id) {
      for (const node of nodes || []) {
        if (node.id === id) return node
        const found = findEngineeringNode(node.children, id)
        if (found !== null) return found
      }
      return null
    }

    function filterEngineeringTree(nodes, query) {
      if (typeof query !== 'string' || query.trim() === '') return nodes
      const needle = query.trim().toLowerCase()
      return nodes.reduce(function (result, node) {
        const name = String(node.name || node.id || '').toLowerCase()
        const selfMatch = name.includes(needle)
        const children = selfMatch ? (Array.isArray(node.children) ? node.children : []) : filterEngineeringTree(Array.isArray(node.children) ? node.children : [], query)
        if (selfMatch || children.length > 0) result.push(Object.assign({}, node, { children: children }))
        return result
      }, [])
    }

    function EngineeringTreeNode(props) {
      const node = props.node
      const children = Array.isArray(node.children) ? node.children : []
      const [open, setOpen] = useState(true)
      const active = props.selectedId !== undefined && props.selectedId === node.id
      return h('li', { className: 'dsh-dh-eng-treenode' + (active ? ' is-selected' : '') }, [
        h('div', { key: 'line', className: 'dsh-dh-eng-treeline' }, [
          h('button', {
            key: 'toggle',
            type: 'button',
            className: 'dsh-dh-eng-treetoggle',
            'aria-label': open ? props.t('engineering.collapse') : props.t('engineering.expand'),
            'aria-expanded': open,
            disabled: children.length === 0,
            onClick: function () { setOpen(!open) },
          }, children.length === 0 ? '·' : (open ? '▾' : '+')),
          h('button', {
            key: 'name',
            type: 'button',
            className: 'dsh-dh-eng-treenamebtn',
            onClick: function () { props.onSelect(node) },
          }, [
            h('span', { key: 'type', className: 'dsh-dh-eng-treetype' }, node.type || 'node'),
            h('span', { key: 'name', className: 'dsh-dh-eng-treename' }, node.name || ('#' + String(node.id))),
            node.elevation === undefined ? null : h('span', { key: 'e', className: 'dsh-dh-eng-treemeta' }, 'z=' + String(node.elevation)),
          ]),
        ]),
        children.length === 0 || open === false ? null : h('ul', { key: 'children', className: 'dsh-dh-eng-treelist' }, children.map(function (child, index) {
          return h(EngineeringTreeNode, { key: String(child.id) + ':' + String(index), node: child, selectedId: props.selectedId, onSelect: props.onSelect, t: props.t })
        })),
      ])
    }

    function EngineeringMetric(props) {
      return h('div', { className: 'dsh-dh-eng-metric' }, [
        h('strong', { key: 'v' }, String(props.value)),
        h('span', { key: 'l' }, props.label),
      ])
    }

    function EngineeringMesh(props) {
      const canvasRef = useRef(null)
      const dragRef = useRef(null)
      const [rotation, setRotation] = useState({ x: 0.35, y: 0.65 })
      const [zoom, setZoom] = useState(1)
      const mesh = props.mesh

      useEffect(function () {
        const canvas = canvasRef.current
        if (canvas === null || mesh === undefined) return
        const rect = canvas.getBoundingClientRect()
        const dpr = window.devicePixelRatio || 1
        canvas.width = Math.max(1, Math.round(rect.width * dpr))
        canvas.height = Math.max(1, Math.round(rect.height * dpr))
        const ctx = canvas.getContext('2d')
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.clearRect(0, 0, rect.width, rect.height)
        const vertices = mesh.vertices || []
        const indices = mesh.indices || []
        if (vertices.length < 3 || indices.length < 3) return

        let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity
        for (let i = 0; i < vertices.length; i += 3) {
          minX = Math.min(minX, vertices[i]); maxX = Math.max(maxX, vertices[i])
          minY = Math.min(minY, vertices[i + 1]); maxY = Math.max(maxY, vertices[i + 1])
          minZ = Math.min(minZ, vertices[i + 2]); maxZ = Math.max(maxZ, vertices[i + 2])
        }
        const cx = (minX + maxX) / 2
        const cy = (minY + maxY) / 2
        const cz = (minZ + maxZ) / 2
        const span = Math.max(0.001, maxX - minX, maxY - minY, maxZ - minZ)
        const scale = Math.min(rect.width, rect.height) * 0.72 / span * zoom
        const cosY = Math.cos(rotation.y), sinY = Math.sin(rotation.y)
        const cosX = Math.cos(rotation.x), sinX = Math.sin(rotation.x)
        const projected = []
        for (let i = 0; i < vertices.length; i += 3) {
          const x = vertices[i] - cx
          const y = vertices[i + 1] - cy
          const z = vertices[i + 2] - cz
          const x1 = x * cosY - z * sinY
          const z1 = x * sinY + z * cosY
          const y1 = y * cosX - z1 * sinX
          const z2 = y * sinX + z1 * cosX
          projected.push([rect.width / 2 + x1 * scale, rect.height / 2 - y1 * scale, z2])
        }
        const faces = []
        for (let i = 0; i < indices.length; i += 3) {
          const a = indices[i], b = indices[i + 1], c = indices[i + 2]
          if (a >= projected.length || b >= projected.length || c >= projected.length) continue
          faces.push({ a: projected[a], b: projected[b], c: projected[c], depth: (projected[a][2] + projected[b][2] + projected[c][2]) / 3 })
        }
        faces.sort(function (left, right) { return left.depth - right.depth })
        for (const face of faces.slice(0, 40000)) {
          const area = (face.b[0] - face.a[0]) * (face.c[1] - face.a[1]) - (face.c[0] - face.a[0]) * (face.b[1] - face.a[1])
          const shade = Math.max(0.18, Math.min(0.72, 0.35 + area / (rect.width * rect.height) * 18))
          ctx.beginPath()
          ctx.moveTo(face.a[0], face.a[1])
          ctx.lineTo(face.b[0], face.b[1])
          ctx.lineTo(face.c[0], face.c[1])
          ctx.closePath()
          ctx.fillStyle = 'rgba(66,166,107,' + shade.toFixed(3) + ')'
          ctx.fill()
          ctx.strokeStyle = 'rgba(34,122,72,0.28)'
          ctx.lineWidth = 0.5
          ctx.stroke()
        }
      }, [mesh, rotation, zoom])

      function onPointerDown(event) {
        dragRef.current = { x: event.clientX, y: event.clientY, rx: rotation.x, ry: rotation.y }
        if (typeof event.currentTarget.setPointerCapture === 'function') event.currentTarget.setPointerCapture(event.pointerId)
      }
      function onPointerMove(event) {
        if (dragRef.current === null) return
        const dx = event.clientX - dragRef.current.x
        const dy = event.clientY - dragRef.current.y
        setRotation({ x: dragRef.current.rx + dy * 0.01, y: dragRef.current.ry + dx * 0.01 })
      }
      function onPointerUp() { dragRef.current = null }
      function onWheel(event) {
        event.preventDefault()
        setZoom(function (value) { return Math.max(0.35, Math.min(4, value * (event.deltaY > 0 ? 0.9 : 1.1))) })
      }

      return h('canvas', {
        ref: canvasRef,
        className: 'dsh-dh-eng-mesh',
        'aria-label': props.title,
        onPointerDown: onPointerDown,
        onPointerMove: onPointerMove,
        onPointerUp: onPointerUp,
        onPointerCancel: onPointerUp,
        onWheel: onWheel,
      })
    }

    function EngineeringFindings(props) {
      const t = props.t
      const findings = Array.isArray(props.findings) ? props.findings : []
      if (findings.length === 0) return h('p', { className: 'dsh-dh-eng-hint' }, t('engineering.verdict.pass'))
      return h('div', { className: 'dsh-dh-eng-findings' }, [
        h('div', { key: 'head', className: 'dsh-dh-eng-subhead' }, t('engineering.findings') + ' · ' + String(findings.length)),
        h('ul', { key: 'list' }, findings.slice(0, 8).map(function (finding, index) {
          return h('li', { key: String(finding.ruleId) + ':' + String(index), className: 'is-' + String(finding.severity) }, [
            h('code', { key: 'r' }, finding.ruleId),
            h('span', { key: 'w' }, finding.where || ''),
            h('span', { key: 'a' }, finding.actual || ''),
          ])
        })),
      ])
    }

    function EngineeringView(props) {
      const t = props.t
      const project = typeof props.project === 'string' ? props.project : ''
      const [refresh, setRefresh] = useState(0)
      const [stepManual, setStepManual] = useState('')
      const [ifcManual, setIfcManual] = useState('')
      const [treeQuery, setTreeQuery] = useState({ step: '', ifc: '' })
      const [propQuery, setPropQuery] = useState({ step: '', ifc: '' })
      const [selectedNode, setSelectedNode] = useState({ step: null, ifc: null })
      const [registration, setRegistration] = useState({ step: null, ifc: null })
      const [registering, setRegistering] = useState({ step: false, ifc: false })
      const [canvasBusy, setCanvasBusy] = useState({ step: false, ifc: false })
      const [mesh, setMesh] = useState({ step: { status: 'idle', data: null, error: '' }, ifc: { status: 'idle', data: null, error: '' } })
      const [meshBusy, setMeshBusy] = useState({ step: false, ifc: false })
      const [geoCompare, setGeoCompare] = useState({ step: { file: '', data: null, error: '' }, ifc: { file: '', data: null, error: '' } })
      const [geoBusy, setGeoBusy] = useState({ step: false, ifc: false })
      const [history, setHistory] = useState({ step: { status: 'idle', reports: [], error: '' }, ifc: { status: 'idle', reports: [], error: '' } })
      const [historySelection, setHistorySelection] = useState({ step: { before: '', after: '' }, ifc: { before: '', after: '' } })
      const [comparison, setComparison] = useState({ step: null, ifc: null })
      const step = useEngineeringData(STEP_HUB_URL, project, refresh)
      const ifc = useEngineeringData(IFC_HUB_URL, project, refresh)

      function loadMesh(kind, path) {
        if (typeof path !== 'string' || path === '' || meshBusy[kind]) return
        const base = kind === 'step' ? STEP_HUB_URL : IFC_HUB_URL
        setMeshBusy(function (previous) { return Object.assign({}, previous, { [kind]: true }) })
        setMesh(function (previous) { return Object.assign({}, previous, { [kind]: { status: 'loading', data: previous[kind].data, error: '' } }) })
        fetch(engineeringUrl(base, '/mesh', project, path), { headers: { accept: 'application/json' } })
          .then(function (response) {
            return response.json().then(function (body) { return { ok: response.ok, body: body } })
          })
          .then(function (result) {
            if (result.ok !== true || result.body === null || result.body.ok !== true) throw new Error(result.body && result.body.error ? result.body.error : 'mesh failed')
            setMesh(function (previous) { return Object.assign({}, previous, { [kind]: { status: 'ready', data: result.body, error: '' } }) })
          })
          .catch(function (cause) {
            setMesh(function (previous) { return Object.assign({}, previous, { [kind]: { status: 'error', data: previous[kind].data, error: String(cause && cause.message ? cause.message : cause) } }) })
          })
          .finally(function () {
            setMeshBusy(function (previous) { return Object.assign({}, previous, { [kind]: false }) })
          })
      }

      function compareGeometry(kind, path) {
        const current = kind === 'step' ? step.state.selected : ifc.state.selected
        if (current === '' || typeof path !== 'string' || path === '' || geoBusy[kind]) return
        const base = kind === 'step' ? STEP_HUB_URL : IFC_HUB_URL
        setGeoBusy(function (previous) { return Object.assign({}, previous, { [kind]: true }) })
        const params = new URLSearchParams()
        params.set('project', project)
        params.set('before', current)
        params.set('after', path)
        fetch(base + '/geometry/compare?' + params.toString(), { headers: { accept: 'application/json' } })
          .then(function (response) { return response.json().then(function (body) { return { ok: response.ok, body: body } }) })
          .then(function (result) {
            if (result.ok !== true || result.body === null || result.body.ok !== true) throw new Error(result.body && result.body.error ? result.body.error : 'geometry compare failed')
            setGeoCompare(function (previous) { return Object.assign({}, previous, { [kind]: { file: path, data: result.body, error: '' } }) })
          })
          .catch(function (cause) {
            setGeoCompare(function (previous) { return Object.assign({}, previous, { [kind]: { file: path, data: null, error: String(cause && cause.message ? cause.message : cause) } }) })
          })
          .finally(function () { setGeoBusy(function (previous) { return Object.assign({}, previous, { [kind]: false }) }) })
      }

      const loadHistory = useCallback(function (kind, path) {        if (project === '' || typeof path !== 'string' || path === '') return
        const base = kind === 'step' ? STEP_HUB_URL : IFC_HUB_URL
        setHistory(function (previous) { return Object.assign({}, previous, { [kind]: { status: 'loading', reports: previous[kind].reports, error: '' } }) })
        fetch(engineeringUrl(base, '/history', project, path), { headers: { accept: 'application/json' } })
          .then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + String(response.status))
            return response.json()
          })
          .then(function (body) {
            if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'history failed')
            setHistory(function (previous) { return Object.assign({}, previous, { [kind]: { status: 'ready', reports: Array.isArray(body.reports) ? body.reports : [], error: '' } }) })
          })
          .catch(function (cause) {
            setHistory(function (previous) { return Object.assign({}, previous, { [kind]: { status: 'error', reports: previous[kind].reports, error: String(cause && cause.message ? cause.message : cause) } }) })
          })
      }, [project])

      useEffect(function () {
        loadHistory('step', step.state.selected)
      }, [loadHistory, step.state.selected, refresh])

      useEffect(function () {
        loadHistory('ifc', ifc.state.selected)
      }, [loadHistory, ifc.state.selected, refresh])

      function pickHistory(kind, id, role) {
        const next = Object.assign({}, historySelection[kind], { [role]: id })
        setHistorySelection(function (previous) { return Object.assign({}, previous, { [kind]: next }) })
        if (next.before === '' || next.after === '') {
          setComparison(function (previous) { return Object.assign({}, previous, { [kind]: null }) })
          return
        }
        const base = kind === 'step' ? STEP_HUB_URL : IFC_HUB_URL
        const path = kind === 'step' ? step.state.selected : ifc.state.selected
        if (path === '') return
        const params = new URLSearchParams()
        params.set('project', project)
        params.set('path', path)
        params.set('before', next.before)
        params.set('after', next.after)
        fetch(base + '/history/compare?' + params.toString(), { headers: { accept: 'application/json' } })
          .then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + String(response.status))
            return response.json()
          })
          .then(function (body) {
            if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'compare failed')
            setComparison(function (previous) { return Object.assign({}, previous, { [kind]: body }) })
          })
          .catch(function (cause) {
            if (typeof props.onNotify === 'function') props.onNotify('warn', t('engineering.compareFailed') + '：' + String(cause && cause.message ? cause.message : cause))
          })
      }

      function register(kind, path) {
        if (typeof path !== 'string' || path === '' || registering[kind]) return
        const base = kind === 'step' ? STEP_HUB_URL : IFC_HUB_URL
        setRegistering(function (previous) { return Object.assign({}, previous, { [kind]: true }) })
        fetch(base + '/report', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ project: project, path: path }),
        })
          .then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + String(response.status))
            return response.json()
          })
          .then(function (body) {
            if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'register failed')
            const artifact = body.artifact || {}
            setRegistration(function (previous) { return Object.assign({}, previous, { [kind]: { artifact: artifact, id: artifact.id || '', title: artifact.title || '' } }) })
            loadHistory(kind, path)
            if (typeof props.onNotify === 'function') props.onNotify('ok', t('engineering.registered') + (artifact.id ? ' · ' + artifact.id : ''))
          })
          .catch(function (cause) {
            if (typeof props.onNotify === 'function') props.onNotify('warn', t('engineering.registerFailed') + '：' + String(cause && cause.message ? cause.message : cause))
          })
          .finally(function () {
            setRegistering(function (previous) { return Object.assign({}, previous, { [kind]: false }) })
          })
      }

      function section(kind, data, manualValue, onManual) {
        const state = data.state
        const payload = state.data
        const select = h('select', {
          className: 'dsh-dh-eng-select',
          value: state.selected,
          onChange: function (event) { data.loadFile(event.target.value) },
          'aria-label': t('engineering.files'),
        }, state.files.map(function (file) {
          return h('option', { key: file.path, value: file.path }, file.path + ' · ' + String(file.bytes) + ' B')
        }))
        const previewUrl = state.selected === '' ? '' : engineeringUrl(kind === 'step' ? STEP_HUB_URL : IFC_HUB_URL, '/preview', project, state.selected)
        const stepData = payload && payload.step ? payload.step : null
        const ifcData = payload && payload.ifc ? payload.ifc : null
        const preflight = payload && payload.preflight ? payload.preflight : null
        const metrics = []
        if (stepData) {
          metrics.push(EngineeringMetric({ key: 'e', label: t('engineering.entities'), value: stepData.entities }))
          metrics.push(EngineeringMetric({ key: 'p', label: t('engineering.points'), value: stepData.points }))
          metrics.push(EngineeringMetric({ key: 'd', label: t('engineering.depth'), value: stepData.assembly ? stepData.assembly.depth : 0 }))
          metrics.push(EngineeringMetric({ key: 'f', label: 'B-rep', value: stepData.brep ? stepData.brep.faces : 0 }))
        }
        if (ifcData) {
          metrics.push(EngineeringMetric({ key: 'e', label: t('engineering.entities'), value: ifcData.entities }))
          metrics.push(EngineeringMetric({ key: 's', label: 'Storeys', value: ifcData.storeys.length }))
          metrics.push(EngineeringMetric({ key: 'p', label: t('engineering.properties'), value: ifcData.propertyValues }))
          metrics.push(EngineeringMetric({ key: 'd', label: t('engineering.depth'), value: ifcData.spatialTree ? ifcData.spatialTree.depth : 0 }))
        }
        const treeNodes = stepData && Array.isArray(stepData.assemblyTree) ? stepData.assemblyTree : ifcData && ifcData.spatialTree && Array.isArray(ifcData.spatialTree.tree) ? ifcData.spatialTree.tree : []
        const query = treeQuery[kind]
        const filteredTree = filterEngineeringTree(treeNodes, query)
        const selected = selectedNode[kind]
        const selectedInfo = selected === null ? null : findEngineeringNode(treeNodes, selected.id)
        const linkedSets = selectedInfo === null || ifcData === null ? [] : (ifcData.propertyAssociations || []).filter(function (entry) { return entry.objectId === selectedInfo.id }).flatMap(function (entry) { return entry.sets || [] })
        const propertyFilter = propQuery[kind].trim().toLowerCase()
        const propertySets = ifcData && Array.isArray(ifcData.properties) ? ifcData.properties.map(function (set) {
          const values = (set.values || []).filter(function (value) {
            return propertyFilter === '' || String(value.name).toLowerCase().includes(propertyFilter) || String(value.value).toLowerCase().includes(propertyFilter) || String(set.name).toLowerCase().includes(propertyFilter)
          }).sort(function (left, right) { return String(left.name).localeCompare(String(right.name)) })
          return { id: set.id, name: set.name, values: values }
        }).filter(function (set) { return set.values.length > 0 }) : []
        const registrationInfo = registration[kind]
        const reportBusy = registering[kind]
        const canvasWorking = canvasBusy[kind]

        function openReport() {
          if (registrationInfo === null) return
          const artifact = registrationInfo.artifact
          const file = arrayOf(artifact.files)[0]
          if (file === undefined) return
          if (typeof props.onOpenPreview === 'function' && props.onOpenPreview(artifact, file) === true) return
          window.open(workbenchFileUrl(project, artifact.id, file.index === undefined ? 0 : file.index), '_blank', 'noopener,noreferrer')
        }

        function addReportToCanvas() {
          if (registrationInfo === null || canvasWorking) return
          const artifact = registrationInfo.artifact
          setCanvasBusy(function (previous) { return Object.assign({}, previous, { [kind]: true }) })
          const projectQuery = project === '' ? '' : '?project=' + encodeURIComponent(project)
          fetch(WORKBENCH_CANVAS_URL + projectQuery, { headers: { accept: 'application/json' } })
            .then(function (response) {
              if (!response.ok) throw new Error('HTTP ' + String(response.status))
              return response.json()
            })
            .then(function (body) {
              if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'canvas unavailable')
              if (body.board === null || body.board === undefined) {
                return fetch(WORKBENCH_CANVAS_URL, {
                  method: 'POST',
                  headers: { 'content-type': 'application/json', accept: 'application/json' },
                  body: JSON.stringify({ action: 'create', project: project, title: 'Engineering reports', artifactIds: [artifact.id] }),
                }).then(function (response) { return response.json() })
              }
              return fetch(WORKBENCH_CANVAS_URL, {
                method: 'POST',
                headers: { 'content-type': 'application/json', accept: 'application/json' },
                body: JSON.stringify({ action: 'addNodes', project: project, id: body.board.id, artifactIds: [artifact.id] }),
              }).then(function (response) { return response.json() })
            })
            .then(function (body) {
              if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'canvas add failed')
              if (typeof props.onNotify === 'function') props.onNotify('ok', t('engineering.addedToCanvas'))
            })
            .catch(function (cause) {
              if (typeof props.onNotify === 'function') props.onNotify('warn', t('engineering.canvasFailed') + '：' + String(cause && cause.message ? cause.message : cause))
            })
            .finally(function () {
              setCanvasBusy(function (previous) { return Object.assign({}, previous, { [kind]: false }) })
            })
        }
        const changeTreeQuery = function (value) { setTreeQuery(function (previous) { return Object.assign({}, previous, { [kind]: value }) }) }
        const changePropQuery = function (value) { setPropQuery(function (previous) { return Object.assign({}, previous, { [kind]: value }) }) }
        const selectNode = function (node) { setSelectedNode(function (previous) { return Object.assign({}, previous, { [kind]: node }) }) }
        return h('section', { key: kind, className: 'dsh-dh-eng-card' }, [
          h('div', { key: 'head', className: 'dsh-dh-eng-cardhead' }, [
            h('div', { key: 'title', className: 'dsh-dh-eng-cardtitle' }, [
              h('span', { key: 'badge', className: 'dsh-dh-eng-kind' }, kind.toUpperCase()),
              h('strong', { key: 'name' }, kind === 'step' ? t('engineering.step') : t('engineering.ifc')),
              h('span', { key: 'count', className: 'dsh-dh-eng-count' }, String(state.files.length) + ' files'),
            ]),
            state.status === 'error' ? h('span', { key: 'err', className: 'dsh-dh-eng-error' }, state.error) : null,
            h(Button, {
              key: 'register',
              size: 'xs',
              kind: 'primary',
              disabled: state.selected === '' || reportBusy,
              onClick: function () { register(kind, state.selected) },
            }, reportBusy ? t('engineering.registering') : t('engineering.register')),
          ]),
          registrationInfo === null ? null : h('div', { key: 'registered', className: 'dsh-dh-eng-registeredbar' }, [
            h('span', { key: 'text', className: 'dsh-dh-eng-registered' }, t('engineering.registered') + ' · ' + (registrationInfo.title || registrationInfo.id)),
            h(Button, { key: 'open', size: 'xs', onClick: openReport }, t('engineering.openReport')),
            h(Button, { key: 'canvas', size: 'xs', onClick: addReportToCanvas, disabled: canvasWorking }, canvasWorking ? t('engineering.adding') : t('engineering.addToCanvas')),
          ]),
          state.files.length === 0 ? h('p', { key: 'empty', className: 'dsh-dh-eng-hint' }, state.status === 'loading' ? t('engineering.loading') : t('engineering.noFiles')) : h('div', { key: 'files', className: 'dsh-dh-eng-filebar' }, select),
          state.files.length === 0 && state.status !== 'loading' ? h('div', { key: 'manual', className: 'dsh-dh-eng-manual' }, [
            h('p', { key: 'hint', className: 'dsh-dh-eng-hint' }, t('engineering.emptyHint')),
            h('div', { key: 'row', className: 'dsh-dh-eng-pathrow' }, [
              h('input', {
                key: 'input',
                className: 'dsh-dh-eng-input',
                value: manualValue,
                placeholder: t('engineering.pathPlaceholder'),
                onChange: function (event) { onManual(event.target.value) },
                onKeyDown: function (event) { if (event.key === 'Enter') data.loadFile(manualValue) },
              }),
              h(Button, { key: 'load', size: 'xs', onClick: function () { data.loadFile(manualValue) }, disabled: manualValue.trim() === '' }, t('engineering.loadPath')),
            ]),
          ]) : null,
          metrics.length === 0 ? null : h('div', { key: 'metrics', className: 'dsh-dh-eng-metrics' }, metrics),
          state.data === null ? null : h('div', { key: 'data', className: 'dsh-dh-eng-body' }, [
            treeNodes.length === 0 ? null : h('div', { key: 'tree', className: 'dsh-dh-eng-block' }, [
              h('div', { key: 'h', className: 'dsh-dh-eng-subhead' }, t('engineering.tree')),
              h('input', {
                key: 'search',
                className: 'dsh-dh-eng-input',
                value: query,
                placeholder: t('engineering.searchTree'),
                onChange: function (event) { changeTreeQuery(event.target.value) },
              }),
              filteredTree.length === 0 ? h('p', { key: 'none', className: 'dsh-dh-eng-hint' }, t('engineering.noMatches')) : h('ul', { key: 'l', className: 'dsh-dh-eng-treelist' }, filteredTree.map(function (node, index) {
                return h(EngineeringTreeNode, { key: String(node.id) + ':' + String(index), node: node, selectedId: selected === null ? undefined : selected.id, onSelect: selectNode, t: t })
              })),
              selectedInfo === null ? null : h('div', { key: 'selected', className: 'dsh-dh-eng-selected' }, t('engineering.selected') + '：' + (selectedInfo.name || '#' + String(selectedInfo.id)) + (linkedSets.length > 0 ? ' · ' + linkedSets.join(' / ') : '')),
            ]),
            previewUrl === '' ? null : h('div', { key: 'preview', className: 'dsh-dh-eng-block' }, [
              h('div', { key: 'h', className: 'dsh-dh-eng-subhead' }, t('engineering.preview')),
              h('img', { key: 'img', className: 'dsh-dh-eng-preview', src: previewUrl, alt: t('engineering.preview') }),
            ]),
            (stepData || ifcData) && state.selected !== '' ? h('div', { key: 'mesh', className: 'dsh-dh-eng-block' }, [
              h('div', { key: 'h', className: 'dsh-dh-eng-subhead' }, t('engineering.mesh')),
              h('div', { key: 'row', className: 'dsh-dh-eng-pathrow' }, [
                h(Button, { key: 'load', size: 'xs', onClick: function () { loadMesh(kind, state.selected) }, disabled: meshBusy[kind] }, meshBusy[kind] ? t('engineering.meshLoading') : t('engineering.loadMesh')),
                h('span', { key: 'hint', className: 'dsh-dh-eng-hint' }, t('engineering.meshHint')),
              ]),
              mesh[kind].status === 'error' ? h('p', { key: 'error', className: 'dsh-dh-eng-hint' }, mesh[kind].error) : null,
              mesh[kind].data === null ? null : h(EngineeringMesh, { key: 'canvas', mesh: mesh[kind].data, title: t('engineering.mesh') }),
            ]) : null,
            (stepData || ifcData) && state.files.length > 1 ? h('div', { key: 'geodiff', className: 'dsh-dh-eng-block' }, [
              h('div', { key: 'h', className: 'dsh-dh-eng-subhead' }, t('engineering.geometryCompare')),
              h('div', { key: 'row', className: 'dsh-dh-eng-pathrow' }, [
                h('select', {
                  key: 'other',
                  className: 'dsh-dh-eng-select',
                  value: geoCompare[kind].file,
                  onChange: function (event) {
                    const value = event.target.value
                    setGeoCompare(function (previous) { return Object.assign({}, previous, { [kind]: { file: value, data: null, error: '' } }) })
                    if (value !== '') compareGeometry(kind, value)
                  },
                }, [h('option', { key: '', value: '' }, t('engineering.pickCompareFile'))].concat(state.files.filter(function (file) { return file.path !== state.selected }).map(function (file) {
                  return h('option', { key: file.path, value: file.path }, file.path)
                }))),
                h(Button, { key: 'go', size: 'xs', disabled: geoCompare[kind].file === '' || geoBusy[kind], onClick: function () { compareGeometry(kind, geoCompare[kind].file) } }, geoBusy[kind] ? t('engineering.comparing') : t('engineering.compareGeometry')),
              ]),
              geoCompare[kind].error === '' ? null : h('p', { key: 'err', className: 'dsh-dh-eng-hint' }, geoCompare[kind].error),
              geoCompare[kind].data === null ? null : h('div', { key: 'result', className: 'dsh-dh-eng-compare' }, [
                h('div', { key: 'iou', className: 'dsh-dh-eng-hint' }, 'bbox IoU ' + String(geoCompare[kind].data.bboxIou) + ' · center shift ' + String(geoCompare[kind].data.centerShift)),
                h('table', { key: 'table' }, h('tbody', null, geoCompare[kind].data.metrics.map(function (metric) {
                  return h('tr', { key: metric.key, className: metric.changed ? 'is-changed' : '' }, [
                    h('td', { key: 'l' }, metric.label),
                    h('td', { key: 'b' }, String(metric.before)),
                    h('td', { key: 'a' }, String(metric.after)),
                  ])
                }))),
              ]),
            ]) : null,
            ifcData && Array.isArray(ifcData.properties) && ifcData.properties.length > 0 ? h('div', { key: 'props', className: 'dsh-dh-eng-block' }, [
              h('div', { key: 'h', className: 'dsh-dh-eng-subhead' }, t('engineering.properties')),
              h('input', {
                key: 'filter',
                className: 'dsh-dh-eng-input',
                value: propQuery[kind],
                placeholder: t('engineering.filterProps'),
                onChange: function (event) { changePropQuery(event.target.value) },
              }),
              propertySets.length === 0 ? h('p', { key: 'none', className: 'dsh-dh-eng-hint' }, t('engineering.noMatches')) : h('div', { key: 'sets', className: 'dsh-dh-eng-props' }, propertySets.slice(0, 6).map(function (set) {
                return h('div', { key: String(set.id), className: 'dsh-dh-eng-pset' + (linkedSets.includes(set.name) ? ' is-linked' : '') }, [
                  h('strong', { key: 'n' }, set.name || '#' + String(set.id)),
                  h('table', { key: 't' }, h('tbody', null, set.values.slice(0, 40).map(function (value, index) {
                    return h('tr', { key: String(index) }, [h('td', { key: 'k' }, value.name), h('td', { key: 'v' }, String(value.value))])
                  }))),
                ])
              })),
            ]) : null,
            ifcData && Array.isArray(ifcData.propertyAssociations) && ifcData.propertyAssociations.length > 0 ? h('div', { key: 'links', className: 'dsh-dh-eng-block' }, [
              h('div', { key: 'h', className: 'dsh-dh-eng-subhead' }, t('engineering.associations')),
              h('ul', { key: 'l', className: 'dsh-dh-eng-links' }, ifcData.propertyAssociations.slice(0, 12).map(function (entry, index) {
                return h('li', { key: String(index) }, (entry.objectName || '#' + String(entry.objectId)) + ' · ' + (entry.sets || []).join(' / '))
              })),
            ]) : null,
            preflight === null ? null : h('div', { key: 'report', className: 'dsh-dh-eng-block' }, [
              h('div', { key: 'h', className: 'dsh-dh-eng-subhead' }, t('engineering.report') + ' · ' + t('engineering.verdict.' + String(preflight.verdict))),
              EngineeringFindings({ t: t, findings: preflight.findings }),
            ]),
            h('div', { key: 'history', className: 'dsh-dh-eng-block' }, [
              h('div', { key: 'h', className: 'dsh-dh-eng-subhead' }, t('engineering.history')),
              history[kind].status === 'loading' ? h('p', { key: 'loading', className: 'dsh-dh-eng-hint' }, t('engineering.loading')) : null,
              history[kind].status === 'error' ? h('p', { key: 'error', className: 'dsh-dh-eng-hint' }, history[kind].error) : null,
              history[kind].reports.length === 0 && history[kind].status === 'ready' ? h('p', { key: 'empty', className: 'dsh-dh-eng-hint' }, t('engineering.noHistory')) : null,
              history[kind].reports.length === 0 ? null : h('ul', { key: 'list', className: 'dsh-dh-eng-history' }, history[kind].reports.slice(0, 12).map(function (item) {
                const selectedBefore = historySelection[kind].before === item.id
                const selectedAfter = historySelection[kind].after === item.id
                return h('li', { key: item.id, className: 'dsh-dh-eng-historyitem' + (selectedBefore ? ' is-before' : '') + (selectedAfter ? ' is-after' : '') }, [
                  h('div', { key: 'meta', className: 'dsh-dh-eng-historymeta' }, [
                    h('strong', { key: 'v' }, item.summary && item.summary.verdict ? t('engineering.verdict.' + item.summary.verdict) : '—'),
                    h('span', { key: 't' }, new Date(item.createdAt).toLocaleString()),
                    h('span', { key: 's' }, item.summary && item.summary.score !== null ? String(item.summary.score) + '/100' : ''),
                  ]),
                  h('div', { key: 'actions', className: 'dsh-dh-eng-historyactions' }, [
                    h(Button, { key: 'open', size: 'xs', onClick: function () { window.open(workbenchFileUrl(project, item.id, 0), '_blank', 'noopener,noreferrer') } }, t('engineering.open')),
                    h(Button, { key: 'base', size: 'xs', onClick: function () { pickHistory(kind, item.id, 'before') } }, selectedBefore ? t('engineering.baselineSet') : t('engineering.baseline')),
                    h(Button, { key: 'cmp', size: 'xs', onClick: function () { pickHistory(kind, item.id, 'after') } }, selectedAfter ? t('engineering.candidateSet') : t('engineering.candidate')),
                  ]),
                ])
              })),
              comparison[kind] === null ? null : h('div', { key: 'comparison', className: 'dsh-dh-eng-compare' }, [
                h('div', { key: 'head', className: 'dsh-dh-eng-subhead' }, t('engineering.compareResult') + ' · ' + new Date(comparison[kind].before.createdAt).toLocaleString() + ' → ' + new Date(comparison[kind].after.createdAt).toLocaleString()),
                h('table', { key: 'table' }, h('tbody', null, comparison[kind].metrics.map(function (metric) {
                  return h('tr', { key: metric.key, className: metric.changed ? 'is-changed' : '' }, [
                    h('td', { key: 'l' }, metric.label),
                    h('td', { key: 'b' }, String(metric.before)),
                    h('td', { key: 'a' }, String(metric.after)),
                  ])
                }))),
                (comparison[kind].findings.added.length + comparison[kind].findings.removed.length) === 0 ? null : h('p', { key: 'findings', className: 'dsh-dh-eng-hint' }, t('engineering.findings') + ' · ' + String(comparison[kind].findings.added.length) + ' / -' + String(comparison[kind].findings.removed.length)),
              ]),
            ]),
          ]),
        ])
      }

      return h('div', { className: 'dsh-dh-view dsh-dh-eng' }, [
        h('div', { key: 'head', className: 'dsh-dh-eng-header' }, [
          h('div', { key: 'copy' }, [
            h('h2', { key: 't', className: 'dsh-dh-h2' }, t('engineering.title')),
            h('p', { key: 's', className: 'dsh-dh-sub' }, t('engineering.subtitle')),
          ]),
          h(Button, { key: 'refresh', size: 'sm', icon: 'refresh', onClick: function () { setRefresh(function (value) { return value + 1 }) } }, t('engineering.refresh')),
        ]),
        project === '' ? h('p', { key: 'noproject', className: 'dsh-dh-eng-hint' }, t('engineering.noProjectHint')) : h('p', { key: 'project', className: 'dsh-dh-eng-project' }, t('engineering.project') + '：' + project),
        project === '' ? null : h('div', { key: 'grid', className: 'dsh-dh-eng-grid' }, [section('step', step, stepManual, setStepManual), section('ifc', ifc, ifcManual, setIfcManual)]),
      ])
    }

    function RegistryView(props) {
      const t = props.t
      const [state, setState] = useState({ status: 'loading', plugins: [], error: '' })
      const [drafts, setDrafts] = useState({})
      const [busy, setBusy] = useState('')
      const [editing, setEditing] = useState('')

      function load() {
        const params = new URLSearchParams()
        if (typeof props.project === 'string' && props.project !== '') params.set('project', props.project)
        setState({ status: 'loading', plugins: [], error: '' })
        fetch('/design-hub/registry/pending?' + params.toString(), { headers: { accept: 'application/json' } })
          .then(function (response) { return response.json().then(function (body) { return { ok: response.ok, body: body } }) })
          .then(function (result) {
            if (result.ok !== true || result.body === null || result.body.ok !== true) throw new Error(result.body && result.body.error ? result.body.error : 'pending failed')
            setState({ status: 'ready', plugins: result.body.plugins || [], error: '' })
            if (typeof props.onPending === 'function') props.onPending(result.body.plugins || [])
          })
          .catch(function (cause) { setState({ status: 'error', plugins: [], error: String(cause && cause.message ? cause.message : cause) }) })
      }

      useEffect(load, [props.project])

      function draftFor(plugin) {
        return drafts[plugin.id] || { layer: plugin.layer || 'experimental', role: plugin.role || '', tools: (plugin.tools || []).join(', '), skills: (plugin.skills || []).join(', ') }
      }

      function setDraft(plugin, key, value) {
        setDrafts(function (previous) { return Object.assign({}, previous, { [plugin.id]: Object.assign({}, draftFor(plugin), { [key]: value }) }) })
      }

      function submit(action, plugin) {
        const draft = draftFor(plugin)
        const patch = {
          layer: draft.layer,
          role: draft.role,
          tools: String(draft.tools || '').split(',').map(function (entry) { return entry.trim() }).filter(Boolean),
          skills: String(draft.skills || '').split(',').map(function (entry) { return entry.trim() }).filter(Boolean),
        }
        if (action === 'reject') patch.reason = '人工拒绝'
        setBusy(plugin.id + ':' + action)
        const params = new URLSearchParams()
        if (typeof props.project === 'string' && props.project !== '') params.set('project', props.project)
        fetch('/design-hub/registry/' + action + '?' + params.toString(), {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ id: plugin.id, patch: patch }),
        })
          .then(function (response) { return response.json().then(function (body) { return { ok: response.ok, body: body } }) })
          .then(function (result) {
            if (result.ok !== true || result.body === null || result.body.ok !== true) throw new Error(result.body && result.body.error ? result.body.error : action + ' failed')
            if (typeof props.onNotify === 'function') props.onNotify('ok', (action === 'approve' ? '已批准' : action === 'reject' ? '已拒绝' : '已保存') + plugin.id)
            setEditing('')
            load()
          })
          .catch(function (cause) { if (typeof props.onNotify === 'function') props.onNotify('warn', String(cause && cause.message ? cause.message : cause)) })
          .finally(function () { setBusy('') })
      }

      const layers = ['design-core', 'design-delivery', 'engineering-review', 'business-domain', 'knowledge-productivity', 'platform-infrastructure', 'experimental']
      return h('div', { className: 'dsh-dh-registryview' }, [
        h('div', { key: 'head', className: 'dsh-dh-registryhead' }, [
          h('div', { key: 't' }, [
            h('h3', { key: 'h' }, '待确认插件'),
            h('p', { key: 's', className: 'dsh-dh-muted' }, '自动发现的新插件需人工确认层级、角色与关联后，才会进入 Plugin Capability Map。'),
          ]),
          h(Button, { key: 'r', size: 'xs', icon: 'refresh', onClick: load }, '刷新'),
        ]),
        state.status === 'loading' ? h('p', { key: 'loading', className: 'dsh-dh-muted' }, '加载 pending 插件…') : null,
        state.status === 'error' ? h('p', { key: 'error', className: 'dsh-dh-errorbarmsg' }, state.error) : null,
        state.status === 'ready' && state.plugins.length === 0 ? h('div', { key: 'empty', className: 'dsh-dh-emptybox' }, [h('h2', { key: 'h' }, '没有待确认插件'), h('p', { key: 'p', className: 'dsh-dh-muted' }, '自动同步发现的新插件会出现在这里。')]) : null,
        state.status === 'ready' ? state.plugins.map(function (plugin) {
          const draft = draftFor(plugin)
          const isEditing = editing === plugin.id
          return h('div', { key: plugin.id, className: 'dsh-dh-registrycard' }, [
            h('div', { key: 'title', className: 'dsh-dh-registrytitle' }, [h('strong', { key: 'n' }, plugin.name || plugin.id), h('code', { key: 'i' }, plugin.id)]),
            h('div', { key: 'meta', className: 'dsh-dh-registrymeta' }, [
              h('span', { key: 'pkg' }, plugin.package),
              h('span', { key: 'v' }, plugin.version || 'unknown'),
              h('span', { key: 'd' }, plugin.description || ''),
            ]),
            h('div', { key: 'fields', className: 'dsh-dh-registryfields' }, [
              h('label', { key: 'layer' }, [h('span', { key: 'l' }, '层级'), isEditing ? h('select', { value: draft.layer, onChange: function (event) { setDraft(plugin, 'layer', event.target.value) } }, layers.map(function (layer) { return h('option', { key: layer, value: layer }, layer) })) : h('code', { key: 'c' }, draft.layer)]),
              h('label', { key: 'role' }, [h('span', { key: 'l' }, '角色'), isEditing ? h('input', { value: draft.role, onChange: function (event) { setDraft(plugin, 'role', event.target.value) } }) : h('code', { key: 'c' }, draft.role || '—')]),
              h('label', { key: 'tools' }, [h('span', { key: 'l' }, '工具'), isEditing ? h('input', { value: draft.tools, onChange: function (event) { setDraft(plugin, 'tools', event.target.value) } }) : h('code', { key: 'c' }, draft.tools || '—')]),
              h('label', { key: 'skills' }, [h('span', { key: 'l' }, 'Skills'), isEditing ? h('input', { value: draft.skills, onChange: function (event) { setDraft(plugin, 'skills', event.target.value) } }) : h('code', { key: 'c' }, draft.skills || '—')]),
            ]),
            h('div', { key: 'actions', className: 'dsh-dh-registryactions' }, [
              isEditing ? h(Button, { key: 'save', size: 'xs', onClick: function () { submit('edit', plugin) }, disabled: busy !== '' }, '保存') : h(Button, { key: 'edit', size: 'xs', onClick: function () { setEditing(plugin.id) } }, '编辑'),
              h(Button, { key: 'approve', size: 'xs', kind: 'primary', onClick: function () { submit('approve', plugin) }, disabled: busy !== '' }, busy === plugin.id + ':approve' ? '批准中…' : '批准'),
              h(Button, { key: 'reject', size: 'xs', onClick: function () { submit('reject', plugin) }, disabled: busy !== '' }, busy === plugin.id + ':reject' ? '拒绝中…' : '拒绝'),
            ]),
          ])
        }) : null,
      ])
    }

    function currentDesignSessionId() {
      try {
        const sidebar = typeof ctx.get === 'function' ? ctx.get('sidebarRight') : undefined
        const id = sidebar !== null && sidebar !== undefined && sidebar.mounted !== null && sidebar.mounted !== undefined && typeof sidebar.mounted.getSnapshot === 'function'
          ? sidebar.mounted.getSnapshot()
          : undefined
        return typeof id === 'string' ? id : ''
      } catch (error) { return '' }
    }

    function assetSize(bytes) {
      const value = Number(bytes) || 0
      if (value < 1024) return String(value) + ' B'
      if (value < 1024 * 1024) return (value / 1024).toFixed(1) + ' KB'
      if (value < 1024 * 1024 * 1024) return (value / 1024 / 1024).toFixed(1) + ' MB'
      return (value / 1024 / 1024 / 1024).toFixed(2) + ' GB'
    }

    function AssetLibraryView(props) {
      const t = props.t
      const project = typeof props.project === 'string' ? props.project : ''
      const [draft, setDraft] = useState('')
      const [query, setQuery] = useState('')
      const [kind, setKind] = useState('')
      const [status, setStatus] = useState('')
      const [rights, setRights] = useState('')
      const [collection, setCollection] = useState('')
      const [collections, setCollections] = useState([])
      const [collectionName, setCollectionName] = useState('')
      const [collectionBusy, setCollectionBusy] = useState(false)
      const [scope, setScope] = useState('all')
      const [assets, setAssets] = useState([])
      const [total, setTotal] = useState(0)
      const [loading, setLoading] = useState(true)
      const [more, setMore] = useState(false)
      const [error, setError] = useState('')
      const [detail, setDetail] = useState(null)
      const [detailState, setDetailState] = useState('idle')
      const [bulkBusy, setBulkBusy] = useState(false)
      const seq = useRef(0)

      const load = useCallback(function (offset, append) {
        const current = seq.current + 1
        seq.current = current
        if (append) setMore(true)
        else { setLoading(true); setError('') }
        const params = new URLSearchParams()
        if (query !== '') params.set('q', query)
        if (kind !== '') params.set('kind', kind)
        if (status !== '') params.set('status', status)
        if (rights !== '') params.set('rights', rights)
        if (collection !== '') params.set('collection', collection)
        if (scope === 'project' && project !== '') params.set('project', project)
        params.set('scope', scope)
        params.set('limit', '48')
        params.set('offset', String(offset))
        fetch('/design-hub/assets?' + params.toString(), { headers: { accept: 'application/json' } })
          .then(function (response) { return response.json() })
          .then(function (body) {
            if (seq.current !== current) return
            if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'assets unavailable')
            const list = Array.isArray(body.assets) ? body.assets : []
            setAssets(function (previous) { return append ? previous.concat(list) : list })
            setTotal(Number(body.total) || 0)
            setLoading(false)
            setMore(false)
          })
          .catch(function (cause) {
            if (seq.current !== current) return
            setLoading(false)
            setMore(false)
            setError(String(cause.message || cause))
          })
      }, [query, kind, status, rights, collection, scope, project])

      useEffect(function () { load(0, false) }, [load])

      function refreshCollections() {
        fetch('/design-hub/assets/collections', { headers: { accept: 'application/json' } })
          .then(function (response) { return response.json() })
          .then(function (body) { if (body !== null && body.ok === true && Array.isArray(body.collections)) setCollections(body.collections) })
          .catch(function () { /* collections are optional */ })
      }

      useEffect(function () { refreshCollections() }, [])

      function createCollection() {
        const name = collectionName.trim()
        if (name === '') return
        setCollectionBusy(true)
        fetch('/design-hub/assets/collections', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ action: 'create', name }),
        }).then(function (response) { return response.json() }).then(function (body) {
          if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'create failed')
          setCollectionName('')
          setCollection(name)
          refreshCollections()
        }).catch(function (cause) { props.onNotify('warn', String(cause.message || cause)) }).finally(function () { setCollectionBusy(false) })
      }

      function renameCollection() {
        if (collection === '') return
        const next = window.prompt(t('assets.collectionName'), collection)
        if (next === null || next.trim() === '' || next.trim() === collection) return
        setCollectionBusy(true)
        fetch('/design-hub/assets/collections', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ action: 'update', collection, newName: next.trim() }),
        }).then(function (response) { return response.json() }).then(function (body) {
          if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'rename failed')
          setCollection(next.trim())
          refreshCollections()
        }).catch(function (cause) { props.onNotify('warn', String(cause.message || cause)) }).finally(function () { setCollectionBusy(false) })
      }

      function deleteCollection() {
        if (collection === '') return
        if (window.confirm(t('assets.deleteCollection') + '：' + collection + '？') !== true) return
        setCollectionBusy(true)
        fetch('/design-hub/assets/collections', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ action: 'delete', collection }),
        }).then(function (response) { return response.json() }).then(function (body) {
          if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'delete failed')
          setCollection('')
          refreshCollections()
        }).catch(function (cause) { props.onNotify('warn', String(cause.message || cause)) }).finally(function () { setCollectionBusy(false) })
      }

      function submitSearch(event) {
        event.preventDefault()
        setQuery(draft.trim())
      }

      function openDetail(id) {
        setDetail(null)
        setDetailState('loading')
        fetch('/design-hub/assets/get?id=' + encodeURIComponent(id), { headers: { accept: 'application/json' } })
          .then(function (response) { return response.json() })
          .then(function (body) {
            if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'asset unavailable')
            setDetail(body.asset)
            setDetailState('ready')
          })
          .catch(function (cause) { setDetailState('error'); props.onNotify('warn', String(cause.message || cause)) })
      }

      function addToProject(asset) {
        fetch('/design-hub/assets/link', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ id: asset.id, projectPath: project, role: 'asset' }),
        }).then(function (response) { return response.json() }).then(function (body) {
          if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'link failed')
          props.onNotify('ok', t('assets.addedToProject'))
        }).catch(function (cause) { props.onNotify('warn', t('assets.addFailed') + '：' + String(cause.message || cause)) })
      }

      function linkAll() {
        setBulkBusy(true)
        fetch('/design-hub/assets/link-all', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ projectPath: project, role: 'library' }),
        }).then(function (response) { return response.json() }).then(function (body) {
          if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'link-all failed')
          props.onNotify('ok', String(body.linked.length) + ' ' + t('assets.linkAllDone'))
          setBulkBusy(false)
          load(0, false)
        }).catch(function (cause) { setBulkBusy(false); props.onNotify('warn', String(cause.message || cause)) })
      }

      function updateRights(asset, status) {
        fetch('/design-hub/assets/rights', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ id: asset.id, rights: { status, allowedUses: status === 'clear' ? ['internal'] : ['internal'], restrictions: status === 'clear' ? '' : '待复核' } }),
        }).then(function (response) { return response.json() }).then(function (body) {
          if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'rights failed')
          props.onNotify('ok', t('assets.rightsUpdated'))
          setDetail(body.asset)
          setDetailState('ready')
        }).catch(function (cause) { props.onNotify('warn', String(cause.message || cause)) })
      }

      function addToCanvas(asset) {
        fetch('/design-hub/assets/canvas', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ id: asset.id, projectPath: project, title: 'Asset board' }),
        }).then(function (response) { return response.json() }).then(function (body) {
          if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'canvas failed')
          props.onNotify('ok', t('assets.addedToCanvas'))
        }).catch(function (cause) { props.onNotify('warn', String(cause.message || cause)) })
      }

      function addToCollection(asset) {
        if (collection === '') { props.onNotify('warn', t('assets.allCollections')); return }
        fetch('/design-hub/assets/collections', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ action: 'add', id: asset.id, collection }),
        }).then(function (response) { return response.json() }).then(function (body) {
          if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'collection failed')
          props.onNotify('ok', t('assets.addedToCollection'))
          refreshCollections()
        }).catch(function (cause) { props.onNotify('warn', String(cause.message || cause)) })
      }

      function addPageToCollection() {
        if (collection === '' || assets.length === 0) return
        fetch('/design-hub/assets/collections', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ action: 'add', assetIds: assets.map(function (asset) { return asset.id }), collection }),
        }).then(function (response) { return response.json() }).then(function (body) {
          if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'collection failed')
          props.onNotify('ok', t('assets.addedToCollection'))
          refreshCollections()
        }).catch(function (cause) { props.onNotify('warn', String(cause.message || cause)) })
      }

      function cleanupOrphans() {
        fetch('/design-hub/assets/cleanup', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ dryRun: true }),
        }).then(function (response) { return response.json() }).then(function (body) {
          if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'cleanup failed')
          if (body.orphanCount === 0) { props.onNotify('ok', t('assets.cleanupNone')); return }
          const message = t('assets.cleanupConfirm').replace('{n}', String(body.orphanCount)).replace('{bytes}', String(body.bytes))
          if (window.confirm(message) !== true) return
          return fetch('/design-hub/assets/cleanup', {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify({ dryRun: false }),
          }).then(function (response) { return response.json() }).then(function (done) {
            if (done === null || done.ok !== true) throw new Error(done && done.error ? done.error : 'cleanup failed')
            props.onNotify('ok', t('assets.cleanupDone').replace('{n}', String(done.removed)))
          })
        }).catch(function (cause) { props.onNotify('warn', String(cause.message || cause)) })
      }

      function toggleFavorite(asset) {
        fetch('/design-hub/assets/favorite', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ id: asset.id, favorite: asset.favorite !== true }),
        }).then(function (response) { return response.json() }).then(function (body) {
          if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'favorite failed')
          props.onNotify('ok', t('assets.favorited'))
          setDetail(Object.assign({}, asset, { favorite: body.favorite }))
        }).catch(function (cause) { props.onNotify('warn', String(cause.message || cause)) })
      }

      function setCover(asset) {
        fetch('/design-hub/assets/cover', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ id: asset.id }),
        }).then(function (response) { return response.json() }).then(function (body) {
          if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'cover failed')
          props.onNotify('ok', t('assets.coverSet'))
          setDetail(Object.assign({}, asset, { cover: true }))
        }).catch(function (cause) { props.onNotify('warn', String(cause.message || cause)) })
      }

      const kinds = ['image', 'video', 'doc', 'html', 'model3d', 'print', 'tokens', 'prototype', 'evidence']

      return h('div', { className: 'dsh-dh-assets' }, [
        h('div', { key: 'head', className: 'dsh-dh-assethead' }, [
          h('div', { key: 'title' }, [
            h('h2', { key: 'h', className: 'dsh-dh-h2' }, t('assets.title')),
            h('p', { key: 's', className: 'dsh-dh-muted' }, t('assets.subtitle')),
          ]),
          h('div', { key: 'scope', className: 'dsh-dh-assetscope' }, [
            h(Button, { key: 'all', size: 'xs', kind: scope === 'all' ? 'primary' : 'ghost', onClick: function () { setScope('all') } }, t('assets.all')),
            h(Button, { key: 'project', size: 'xs', kind: scope === 'project' ? 'primary' : 'ghost', onClick: function () { setScope('project') } }, t('assets.project')),
            h(Button, { key: 'linkall', size: 'xs', onClick: linkAll, disabled: bulkBusy }, bulkBusy ? '…' : t('assets.linkAll')),
          ]),
        ]),
        h('form', { key: 'search', className: 'dsh-dh-assetsearch', onSubmit: submitSearch }, [
          h('input', { value: draft, onChange: function (event) { setDraft(event.target.value) }, placeholder: t('assets.search'), 'aria-label': t('assets.search') }),
          h(Button, { size: 'xs', kind: 'primary', onClick: function () { setQuery(draft.trim()) } }, t('assets.search')),
        ]),
        h('div', { key: 'filters', className: 'dsh-dh-assetfilters' }, [
          h('div', { key: 'kinds', className: 'dsh-dh-assetchips' }, kinds.map(function (entry) {
            return h(Button, { key: entry, size: 'xs', kind: kind === entry ? 'primary' : 'ghost', onClick: function () { setKind(kind === entry ? '' : entry) } }, entry)
          })),
          h('label', { key: 'status', className: 'dsh-dh-assetselect' }, [
            h('span', { key: 'l' }, t('assets.status')),
            h('select', { key: 's', value: status, onChange: function (event) { setStatus(event.target.value) } }, [
              h('option', { key: '', value: '' }, t('assets.allStatuses')),
              h('option', { key: 'draft', value: 'draft' }, 'draft'),
              h('option', { key: 'candidate', value: 'candidate' }, 'candidate'),
              h('option', { key: 'approved', value: 'approved' }, 'approved'),
              h('option', { key: 'archived', value: 'archived' }, 'archived'),
            ]),
          ]),
          h('label', { key: 'rights', className: 'dsh-dh-assetselect' }, [
            h('span', { key: 'l' }, t('assets.rights')),
            h('select', { key: 's', value: rights, onChange: function (event) { setRights(event.target.value) } }, [
              h('option', { key: '', value: '' }, t('assets.allRights')),
              h('option', { key: 'clear', value: 'clear' }, 'clear'),
              h('option', { key: 'needs-review', value: 'needs-review' }, 'needs-review'),
              h('option', { key: 'restricted', value: 'restricted' }, 'restricted'),
              h('option', { key: 'unknown', value: 'unknown' }, 'unknown'),
            ]),
          ]),
          h('label', { key: 'collection', className: 'dsh-dh-assetselect' }, [
            h('span', { key: 'l' }, t('assets.allCollections')),
            h('select', { key: 's', value: collection, onChange: function (event) { setCollection(event.target.value) } }, [h('option', { key: '', value: '' }, t('assets.allCollections'))].concat(collections.map(function (entry) { return h('option', { key: entry.id, value: entry.name }, entry.name + ' · ' + String(entry.assets)) }))),
          ]),
        ]),
        h('div', { key: 'collectionbar', className: 'dsh-dh-assetcollectionbar' }, [
          h('input', {
            key: 'name',
            value: collectionName,
            placeholder: t('assets.collectionName'),
            onChange: function (event) { setCollectionName(event.target.value) },
            onKeyDown: function (event) { if (event.key === 'Enter') { event.preventDefault(); createCollection() } },
          }),
          h(Button, { key: 'create', size: 'xs', kind: 'primary', onClick: createCollection, disabled: collectionBusy || collectionName.trim() === '' }, t('assets.createCollection')),
          collection === '' ? null : h(Button, { key: 'rename', size: 'xs', onClick: renameCollection, disabled: collectionBusy }, t('assets.renameCollection')),
          collection === '' ? null : h(Button, { key: 'delete', size: 'xs', onClick: deleteCollection, disabled: collectionBusy }, t('assets.deleteCollection')),
          collection === '' ? null : h(Button, { key: 'addpage', size: 'xs', onClick: addPageToCollection, disabled: collectionBusy || assets.length === 0 }, t('assets.addPageToCollection')),
          h(Button, { key: 'cleanup', size: 'xs', onClick: cleanupOrphans, disabled: collectionBusy }, t('assets.cleanup')),
        ]),
        h('div', { key: 'count', className: 'dsh-dh-assetcount' }, String(total) + ' ' + t('assets.total')),
        error !== '' ? h('div', { key: 'error', className: 'dsh-dh-errorbarmsg' }, error) : null,
        loading ? h('div', { key: 'loading', className: 'dsh-dh-spinner' }) : null,
        !loading && assets.length === 0 ? h('div', { key: 'empty', className: 'dsh-dh-emptybox' }, [
          h('h2', { key: 'h', className: 'dsh-dh-h2' }, t('assets.empty')),
          h('p', { key: 'p', className: 'dsh-dh-muted' }, t('assets.emptyHint')),
        ]) : null,
        h('div', { key: 'grid', className: 'dsh-dh-assetgrid' }, assets.map(function (asset) {
          const primary = asset.primaryFileId
          const fileUrl = '/design-hub/assets/file?id=' + encodeURIComponent(asset.id) + '&fileId=' + encodeURIComponent(primary || '')
          const thumbUrl = '/design-hub/assets/thumb?id=' + encodeURIComponent(asset.id)
          return h('article', { key: asset.id, className: 'dsh-dh-assetcard', onClick: function () { openDetail(asset.id) }, tabIndex: 0, onKeyDown: function (event) { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openDetail(asset.id) } } }, [
            h('div', { key: 'thumb', className: 'dsh-dh-assetthumb' + (asset.kind === 'image' ? ' is-image' : '') }, asset.kind === 'image' && typeof primary === 'string' && primary !== '' ? h('img', { src: thumbUrl, alt: asset.title, loading: 'lazy', onError: function (event) { const image = event.currentTarget; if (image.dataset.fallback === '1') return; image.dataset.fallback = '1'; image.src = fileUrl } }) : h('span', { key: 'kind' }, asset.kind)),
            h('div', { key: 'meta', className: 'dsh-dh-assetmeta' }, [
              h('strong', { key: 'title', title: asset.title }, asset.title),
              h('span', { key: 'sub' }, asset.kind + ' · ' + asset.status + ' · ' + asset.rightsStatus),
              h('span', { key: 'size' }, assetSize(asset.bytes)),
            ]),
          ])
        })),
        !loading && assets.length < total ? h('div', { key: 'more', className: 'dsh-dh-assetmore' }, h(Button, { size: 'xs', onClick: function () { load(assets.length, true) }, disabled: more }, more ? '…' : t('assets.loadMore'))) : null,
        detail !== null || detailState === 'loading' ? h('div', { key: 'drawer', className: 'dsh-dh-assetdrawer', role: 'dialog', 'aria-label': t('assets.detail') }, [
          h('div', { key: 'head', className: 'dsh-dh-assetdrawerhead' }, [
            h('strong', { key: 't' }, detail === null ? t('assets.detail') : detail.title),
            h('div', { key: 'actions', className: 'dsh-dh-assetdraweractions' }, [
              detail === null ? null : h(Button, { key: 'link', size: 'xs', kind: 'primary', onClick: function () { addToProject(detail) } }, t('assets.addToProject')),
              detail === null ? null : h(Button, { key: 'canvas', size: 'xs', onClick: function () { addToCanvas(detail) } }, t('assets.addToCanvas')),
              h(Button, { key: 'close', size: 'xs', onClick: function () { setDetail(null); setDetailState('idle') } }, t('assets.close')),
            ]),
          ]),
          detailState === 'loading' ? h('div', { key: 'loading', className: 'dsh-dh-spinner' }) : null,
          detailState === 'error' ? h('p', { key: 'error', className: 'dsh-dh-errorbarmsg' }, t('assets.loadFailed')) : null,
          detail === null ? null : h('div', { key: 'body', className: 'dsh-dh-assetdetail' }, [
            h('div', { key: 'facts', className: 'dsh-dh-assetfacts' }, [
              h('span', { key: 'id' }, 'id ' + detail.id),
              h('span', { key: 'kind' }, t('assets.kind') + ' ' + detail.kind),
              h('span', { key: 'status' }, t('assets.status') + ' ' + detail.status),
              h('span', { key: 'rights' }, t('assets.rights') + ' ' + detail.rightsStatus),
              h('span', { key: 'size' }, t('assets.bytes') + ' ' + assetSize(detail.bytes)),
            ]),
            h('div', { key: 'collectionactions', className: 'dsh-dh-assetactions' }, [
              h('select', { key: 'c', value: collection, onChange: function (event) { setCollection(event.target.value) } }, [h('option', { key: '', value: '' }, t('assets.allCollections'))].concat(collections.map(function (entry) { return h('option', { key: entry.id, value: entry.name }, entry.name) }))),
              h(Button, { key: 'add', size: 'xs', onClick: function () { addToCollection(detail) }, disabled: collection === '' }, t('assets.addToCollection')),
            ]),
            h('div', { key: 'rightsactions', className: 'dsh-dh-assetactions' }, [
              h(Button, { key: 'fav', size: 'xs', onClick: function () { toggleFavorite(detail) } }, detail.favorite === true ? '★ ' + t('assets.favorite') : '☆ ' + t('assets.favorite')),
              h(Button, { key: 'cover', size: 'xs', onClick: function () { setCover(detail) } }, detail.cover === true ? '● ' + t('assets.cover') : '○ ' + t('assets.cover')),
              h(Button, { key: 'clear', size: 'xs', onClick: function () { updateRights(detail, 'clear') } }, t('assets.rightsClear')),
              h(Button, { key: 'review', size: 'xs', onClick: function () { updateRights(detail, 'needs-review') } }, t('assets.rightsReview')),
            ]),
            detail.tags.length === 0 ? null : h('div', { key: 'tags', className: 'dsh-dh-assettags' }, detail.tags.map(function (tag) { return h('span', { key: tag }, tag) })),
            h('h3', { key: 'rev', className: 'dsh-dh-sectiontitle' }, t('assets.revisions') + ' · ' + String(detail.revisions.length)),
            detail.revisions.map(function (revision) {
              return h('div', { key: revision.id, className: 'dsh-dh-assetrevision' }, [
                h('code', { key: 'id' }, revision.id),
                h('span', { key: 'date' }, String(revision.createdAt).slice(0, 19)),
                h('span', { key: 'files' }, String(revision.files.length) + ' ' + t('assets.files')),
                h('div', { key: 'filelist', className: 'dsh-dh-assetfilelist' }, revision.files.map(function (file) {
                  return h('a', { key: file.id, className: 'dsh-dh-assetfile', href: '/design-hub/assets/file?id=' + encodeURIComponent(detail.id) + '&fileId=' + encodeURIComponent(file.id), target: '_blank', rel: 'noreferrer' }, file.role + ' · ' + file.mime)
                })),
              ])
            }),
            h('h3', { key: 'usage', className: 'dsh-dh-sectiontitle' }, t('assets.projects') + ' · ' + String(detail.projects.length)),
            detail.projects.length === 0 ? h('p', { key: 'none', className: 'dsh-dh-muted' }, '无') : detail.projects.map(function (entry) { return h('div', { key: entry.workspacePath, className: 'dsh-dh-assetusage' }, entry.workspacePath) }),
          ]),
        ]) : null,
      ])
    }

    function PrototypeView(props) {
      const t = props.t
      const project = typeof props.project === 'string' ? props.project : ''
      const sessionId = currentDesignSessionId()
      const [status, setStatus] = useState('loading')
      const [designs, setDesigns] = useState([])
      const [activeId, setActiveId] = useState('')
      const [revision, setRevision] = useState(0)
      const [selectMode, setSelectMode] = useState(false)
      const [compare, setCompare] = useState(false)
      const [compareRevision, setCompareRevision] = useState(0)
      const [viewport, setViewport] = useState('desktop')
      const [selection, setSelection] = useState(null)
      const [nonce, setNonce] = useState(0)
      const frameRef = useRef(null)
      const active = designs.find(function (entry) { return entry.id === activeId }) || null
      const currentRevision = revision > 0 ? revision : (active === null ? 0 : active.currentRevision)
      const previewProject = project === '' ? '' : '&project=' + encodeURIComponent(project)
      const previewSrc = function (rev, selectable) {
        if (active === null) return ''
        return '/design-hub/prototype/html?id=' + encodeURIComponent(active.id) + '&revision=' + String(rev) + '&select=' + (selectable ? '1' : '0') + previewProject + '&n=' + String(nonce)
      }
      const frameSrc = previewSrc(currentRevision, selectMode)
      const compareTarget = currentRevision > 1 ? Math.max(1, Math.min(currentRevision - 1, compareRevision > 0 ? compareRevision : currentRevision - 1)) : currentRevision
      const compareSrc = previewSrc(compareTarget, false)
      const widths = { desktop: 1280, tablet: 834, mobile: 390 }
      const frameWidth = widths[viewport] || 1280

      const load = useCallback(function () {
        const params = new URLSearchParams()
        if (project !== '') params.set('project', project)
        if (sessionId !== '') params.set('session', sessionId)
        setStatus('loading')
        fetch('/design-hub/prototype?' + params.toString(), { headers: { accept: 'application/json' } })
          .then(function (response) { return response.json() })
          .then(function (body) {
            if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'prototype unavailable')
            const list = Array.isArray(body.designs) ? body.designs : []
            setDesigns(list)
            setStatus('ready')
            setActiveId(function (previous) {
              const found = list.find(function (entry) { return entry.id === previous })
              return found === undefined ? (list[0] === undefined ? '' : list[0].id) : previous
            })
            setRevision(function (previous) {
              if (previous > 0) return previous
              const first = list[0]
              return first === undefined ? 0 : first.currentRevision
            })
          })
          .catch(function (cause) { setStatus('error'); props.onNotify('warn', String(cause.message || cause)) })
      }, [project, props.onNotify, sessionId])

      useEffect(function () { load() }, [load])

      useEffect(function () {
        const activeRevision = active === null ? 0 : active.currentRevision
        if (activeRevision === 0) return
        if (revision < 1 || revision > activeRevision) {
          setRevision(activeRevision)
          setSelection(null)
        }
      }, [activeId, active, revision])

      useEffect(function () {
        function onMessage(event) {
          if (frameRef.current === null || event.source !== frameRef.current.contentWindow) return
          if (event.data === null || typeof event.data !== 'object' || event.data.type !== 'design-hub:selection') return
          const picked = event.data.selection
          if (picked === null || typeof picked !== 'object') return
          const next = Object.assign({}, picked, { revision: currentRevision })
          setSelection(next)
          const body = { projectPath: project, id: activeId, session: sessionId, selection: next }
          fetch('/design-hub/prototype/selection', {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify(body),
          }).then(function (response) { return response.json() }).then(function (result) {
            if (result.ok === true) props.onNotify('ok', t('prototype.selectionSaved'))
          }).catch(function () { props.onNotify('warn', t('prototype.selectionFailed')) })
        }
        window.addEventListener('message', onMessage)
        return function () { window.removeEventListener('message', onMessage) }
      }, [activeId, currentRevision, project, props.onNotify, t])

      function openDesign(id) {
        const next = designs.find(function (entry) { return entry.id === id })
        setActiveId(id)
        setRevision(next === undefined ? 0 : next.currentRevision)
        setSelection(next === undefined ? null : next.selection)
      }

      function clearSelection() {
        setSelection(null)
        fetch('/design-hub/prototype/selection', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ projectPath: project, id: activeId, session: sessionId, selection: null }),
        }).catch(function () { /* best effort */ })
      }

      if (status === 'loading' && designs.length === 0) {
        return h('div', { className: 'dsh-dh-proto' }, [
          h('div', { key: 's', className: 'dsh-dh-spinner' }),
          h('p', { key: 't', className: 'dsh-dh-sub' }, t('common.loading')),
        ])
      }
      if (status === 'error' && designs.length === 0) {
        return h('div', { className: 'dsh-dh-proto' }, [
          h('h2', { key: 't', className: 'dsh-dh-h2' }, t('prototype.loadFailed')),
          h(Button, { key: 'r', icon: 'refresh', onClick: load }, t('common.retry')),
        ])
      }
      if (designs.length === 0) {
        return h('div', { className: 'dsh-dh-proto' }, [
          h('div', { key: 'empty', className: 'dsh-dh-emptybox' }, [
            h('div', { key: 'i', className: 'dsh-dh-emptyicon' }, h(Icon, { name: 'layout', size: 22 })),
            h('h2', { key: 't', className: 'dsh-dh-h2' }, t('prototype.emptyTitle')),
            h('p', { key: 'm', className: 'dsh-dh-muted' }, t('prototype.emptyHint')),
            h('div', { key: 'prompt', className: 'dsh-dh-protoprompt' }, t('prototype.emptyPrompt')),
          ]),
        ])
      }

      return h('div', { className: 'dsh-dh-proto' }, [
        h('div', { key: 'bar', className: 'dsh-dh-protobar' }, [
          h('label', { key: 'design', className: 'dsh-dh-protofield' }, [
            h('span', { key: 'l' }, t('prototype.design')),
            h('select', { key: 's', value: activeId, onChange: function (event) { openDesign(event.target.value) } }, designs.map(function (design) { return h('option', { key: design.id, value: design.id }, design.title) })),
          ]),
          h('label', { key: 'rev', className: 'dsh-dh-protofield' }, [
            h('span', { key: 'l' }, t('prototype.revision')),
            h('select', { key: 's', value: String(currentRevision), onChange: function (event) { setRevision(Number(event.target.value)); setSelection(null) } }, (active === null ? [] : Array.from({ length: active.revisions }, function (_item, index) { return index + 1 })).map(function (value) { return h('option', { key: value, value: String(value) }, 'r' + value) }).reverse()),
          ]),
          h('div', { key: 'views', className: 'dsh-dh-protoviews' }, [
            h(Button, { key: 'desktop', size: 'xs', kind: viewport === 'desktop' ? 'primary' : 'ghost', onClick: function () { setViewport('desktop') } }, 'Desktop'),
            h(Button, { key: 'tablet', size: 'xs', kind: viewport === 'tablet' ? 'primary' : 'ghost', onClick: function () { setViewport('tablet') } }, 'Tablet'),
            h(Button, { key: 'mobile', size: 'xs', kind: viewport === 'mobile' ? 'primary' : 'ghost', onClick: function () { setViewport('mobile') } }, 'Mobile'),
          ]),
          h('div', { key: 'actions', className: 'dsh-dh-protoactions' }, [
            h(Button, { key: 'select', size: 'xs', kind: selectMode ? 'primary' : 'ghost', onClick: function () { setSelectMode(!selectMode) } }, selectMode ? t('prototype.selectOn') : t('prototype.select')),
            h(Button, { key: 'compare', size: 'xs', kind: compare ? 'primary' : 'ghost', onClick: function () { setCompare(!compare); setCompareRevision(currentRevision > 1 ? currentRevision - 1 : currentRevision) } }, compare ? t('prototype.exitCompare') : t('prototype.compare')),
            h(Button, { key: 'refresh', size: 'xs', icon: 'refresh', onClick: function () { setNonce(nonce + 1); load() } }, t('prototype.refresh')),
            h('a', { key: 'open', className: 'dsh-dh-protolink', href: frameSrc, target: '_blank', rel: 'noreferrer' }, t('prototype.openTab')),
          ]),
        ]),
        h('div', { key: 'meta', className: 'dsh-dh-protometa' }, [
          h('span', { key: 'm' }, 'r' + currentRevision + ' / ' + (active === null ? 0 : active.revisions) + ' · ' + (active === null ? '' : active.title)),
          compare ? h('label', { key: 'baseline', className: 'dsh-dh-protobaseline' }, [
            h('span', { key: 'l' }, t('prototype.baseline')),
            h('select', { key: 's', value: String(compareTarget), onChange: function (event) { setCompareRevision(Number(event.target.value)) } }, Array.from({ length: Math.max(1, currentRevision - 1) }, function (_item, index) { return index + 1 }).map(function (value) { return h('option', { key: value, value: String(value) }, 'r' + value) })),
          ]) : null,
          h('span', { key: 'hint' }, selectMode ? t('prototype.selectHint') : t('prototype.hint')),
        ]),
        compare ? h('div', { key: 'stage', className: 'dsh-dh-protostage' }, [
          h('div', { key: 'compare', className: 'dsh-dh-protocompare' }, [
            h('div', { key: 'base', className: 'dsh-dh-protocol' }, [
              h('div', { key: 'label', className: 'dsh-dh-protocollabel' }, 'r' + compareTarget + ' · baseline'),
              h('div', { key: 'frameShell', className: 'dsh-dh-protoframe', style: { width: String(Math.min(frameWidth, 680)) + 'px' } }, [
                h('iframe', { key: 'frame', title: t('prototype.previewTitle') + ' r' + compareTarget, sandbox: 'allow-scripts', src: compareSrc, className: 'dsh-dh-protoiframe' }),
              ]),
            ]),
            h('div', { key: 'current', className: 'dsh-dh-protocol' }, [
              h('div', { key: 'label', className: 'dsh-dh-protocollabel' }, 'r' + currentRevision + ' · current'),
              h('div', { key: 'frameShell', className: 'dsh-dh-protoframe', style: { width: String(Math.min(frameWidth, 680)) + 'px' } }, [
                h('iframe', {
                  key: 'frame',
                  ref: frameRef,
                  title: t('prototype.previewTitle'),
                  sandbox: 'allow-scripts',
                  src: frameSrc,
                  className: 'dsh-dh-protoiframe',
                }),
              ]),
            ]),
          ]),
        ]) : h('div', { key: 'stage', className: 'dsh-dh-protostage' }, [
          h('div', { key: 'frameShell', className: 'dsh-dh-protoframe', style: { width: String(frameWidth) + 'px' } }, [
            h('iframe', {
              key: 'frame',
              ref: frameRef,
              title: t('prototype.previewTitle'),
              sandbox: 'allow-scripts',
              src: frameSrc,
              className: 'dsh-dh-protoiframe',
            }),
          ]),
        ]),
        selection === null ? null : h('div', { key: 'selection', className: 'dsh-dh-protoselection' }, [
          h('div', { key: 's', className: 'dsh-dh-protoselhead' }, [
            h('strong', { key: 'tag' }, '<' + selection.tag + '>'),
            h('span', { key: 'path' }, selection.selector),
            h(Button, { key: 'clear', size: 'xs', onClick: clearSelection }, t('prototype.clearSelection')),
          ]),
          h('div', { key: 'text', className: 'dsh-dh-protoseltext' }, selection.text || t('prototype.noText')),
        ]),
      ])
    }

    function MobileView(props) {
      const t = props.t
      const [state, setState] = useState({ status: 'loading', data: null, error: '' })
      const [platformId, setPlatformId] = useState('')
      const [profile, setProfile] = useState({ status: 'idle', data: null, error: '' })
      const [templateId, setTemplateId] = useState('')
      const [template, setTemplate] = useState({ status: 'idle', data: null, error: '' })
      const [nonce, setNonce] = useState(0)

      useEffect(function () {
        let active = true
        setState({ status: 'loading', data: null, error: '' })
        fetch(MOBILE_URL, { headers: { accept: 'application/json' } })
          .then(function (response) { return response.json().then(function (body) { return { ok: response.ok, body: body } }) })
          .then(function (result) {
            if (!active) return
            if (result.ok && result.body && result.body.ok === true) setState({ status: 'ready', data: result.body, error: '' })
            else setState({ status: 'error', data: null, error: String(result.body && result.body.error ? result.body.error : 'HTTP') })
          })
          .catch(function (error) { if (active) setState({ status: 'error', data: null, error: String(error && error.message ? error.message : error) }) })
        return function () { active = false }
      }, [nonce])

      const platforms = state.data === null ? [] : arrayOf(state.data.platforms)
      const templates = state.data === null ? [] : arrayOf(state.data.templates)
      const activeId = platformId !== '' ? platformId : (platforms.length > 0 ? platforms[0].id : '')

      useEffect(function () {
        if (activeId === '') return undefined
        let active = true
        setProfile({ status: 'loading', data: null, error: '' })
        fetch(MOBILE_URL + '?platformId=' + encodeURIComponent(activeId), { headers: { accept: 'application/json' } })
          .then(function (response) { return response.json().then(function (body) { return { ok: response.ok, body: body } }) })
          .then(function (result) {
            if (!active) return
            if (result.ok && result.body && result.body.ok === true) setProfile({ status: 'ready', data: result.body.profile, error: '' })
            else setProfile({ status: 'error', data: null, error: String(result.body && result.body.error ? result.body.error : 'HTTP') })
          })
          .catch(function (error) { if (active) setProfile({ status: 'error', data: null, error: String(error && error.message ? error.message : error) }) })
        return function () { active = false }
      }, [activeId, nonce])

      useEffect(function () {
        if (activeId === '' || templateId === '') {
          setTemplate({ status: 'idle', data: null, error: '' })
          return undefined
        }
        let active = true
        setTemplate({ status: 'loading', data: null, error: '' })
        const params = new URLSearchParams({ platformId: activeId, templateId: templateId })
        fetch(MOBILE_URL + '?' + params.toString(), { headers: { accept: 'application/json' } })
          .then(function (response) { return response.json().then(function (body) { return { ok: response.ok, body: body } }) })
          .then(function (result) {
            if (!active) return
            if (result.ok && result.body && result.body.ok === true) setTemplate({ status: 'ready', data: result.body, error: '' })
            else setTemplate({ status: 'error', data: null, error: String(result.body && result.body.error ? result.body.error : 'HTTP') })
          })
          .catch(function (error) { if (active) setTemplate({ status: 'error', data: null, error: String(error && error.message ? error.message : error) }) })
        return function () { active = false }
      }, [activeId, templateId, nonce])

      function copyJson() {
        const text = JSON.stringify(profile.data === null ? state.data : profile.data, null, 2)
        try {
          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(text).then(function () { if (typeof props.onNotify === 'function') props.onNotify('ok', t('toast.copyOk')) }, function () { if (typeof props.onNotify === 'function') props.onNotify('warn', t('toast.copyFail')) })
          }
        } catch (error) { /* clipboard may be unavailable */ }
      }

      if (state.status === 'loading') {
        return h('div', { className: 'dsh-dh-emptybox' }, [
          h('div', { key: 's', className: 'dsh-dh-spinner' }),
          h('p', { key: 't', className: 'dsh-dh-sub' }, t('mobile.loading')),
        ])
      }
      if (state.status === 'error') {
        return h('div', { className: 'dsh-dh-view' }, [
          h(SectionTitle, { key: 'title', title: t('mobile.title'), hint: t('mobile.subtitle') }),
          h('div', { key: 'err', className: 'dsh-dh-emptybox' }, [
            h('h2', { key: 't', className: 'dsh-dh-h2' }, t('mobile.loadFailed')),
            h('p', { key: 'm', className: 'dsh-dh-muted' }, state.error),
            h(Button, { key: 'r', kind: 'primary', icon: 'refresh', onClick: function () { setNonce(nonce + 1) } }, t('common.retry')),
          ]),
        ])
      }

      const p = profile.data
      const tokens = p === null ? [] : arrayOf(p.tokens)
      const rules = p === null ? [] : arrayOf(p.interactions)
      const engines = p === null ? [] : arrayOf(p.engineDetails)
      const sources = p === null ? [] : arrayOf(p.sources)
      const unconfirmed = p === null ? [] : arrayOf(p.unconfirmed)
      const tpl = template.data === null || template.data === undefined ? null : template.data.template
      const adaptation = template.data === null || template.data === undefined ? null : template.data.platformAdaptation

      return h('div', { className: 'dsh-dh-view dsh-dh-mobileview' }, [
        h('div', { key: 'head', className: 'dsh-dh-toolbar' }, [
          h(SectionTitle, { key: 'title', title: t('mobile.title'), hint: t('mobile.subtitle') }),
          h(Button, { key: 'copy', size: 'sm', icon: 'copy', onClick: copyJson }, t('mobile.copyJson')),
        ]),
        h('div', { key: 'platforms', className: 'dsh-dh-mobileplatforms' }, platforms.map(function (item) {
          return h(Button, { key: item.id, size: 'sm', kind: activeId === item.id ? 'primary' : 'ghost', pressed: activeId === item.id, onClick: function () { setPlatformId(item.id); setTemplateId('') } }, item.shortName || item.name)
        })),
        state.data === null ? null : h('div', { key: 'packmeta', className: 'dsh-dh-mobilenote' }, t('mobile.packVersion') + ' · ' + state.data.packVersion),
        profile.status === 'loading' ? h('div', { key: 'ploading', className: 'dsh-dh-empty' }, t('mobile.loading')) : null,
        profile.status === 'error' ? h('div', { key: 'perror', className: 'dsh-dh-empty' }, t('mobile.loadFailed') + ' · ' + profile.error) : null,
        p === null ? null : h('div', { key: 'profile', className: 'dsh-dh-mobilegrid' }, [
          h('div', { key: 'overview', className: 'dsh-dh-sysmeta' }, [
            h('strong', { key: 'n' }, p.name),
            h('span', { key: 'o' }, p.overview),
            h('span', { key: 'v' }, p.vendor + ' · ' + p.version + ' · ' + t('mobile.reviewed') + ' ' + p.reviewedAt),
            h('span', { key: 'c' }, t('mobile.coreCoverage') + ' · ' + p.coreConfidence + ' · ' + p.coreNote),
            h('span', { key: 'l' }, p.license),
          ]),
          h('div', { key: 'engines', className: 'dsh-dh-sysmeta' }, [
            h('strong', { key: 'h' }, t('mobile.engines')),
            ...engines.map(function (engine) { return h('span', { key: engine.id }, engine.name + ' · ' + engine.license + ' — ' + engine.summary) }),
          ]),
        ]),
        p === null ? null : h('div', { key: 'tokens-h', className: 'dsh-dh-sectiontitle' }, [h('span', { key: 't' }, t('mobile.tokens') + ' · ' + tokens.length)]),
        p === null ? null : h('div', { key: 'tokens', className: 'dsh-dh-tablewrap' }, [
          h('table', { key: 'table', className: 'dsh-dh-table' }, [
            h('thead', { key: 'thead' }, h('tr', { key: 'r' }, [t('mobile.copyToken'), t('mobile.copyValue'), t('mobile.copyStatus'), t('mobile.copySource')].map(function (label) { return h('th', { key: label }, label) }))),
            h('tbody', { key: 'tbody' }, tokens.map(function (token) {
              return h('tr', { key: token.id }, [
                h('td', { key: 't' }, [h('code', { key: 'id' }, token.id), h('div', { key: 'l', className: 'dsh-dh-mobilenote' }, token.label || '')]),
                h('td', { key: 'v' }, [h('code', { key: 'val' }, String(token.value)), token.darkValue === undefined || token.darkValue === null ? null : h('div', { key: 'dark', className: 'dsh-dh-mobilenote' }, 'dark · ' + String(token.darkValue))]),
                h('td', { key: 's' }, token.status === 'adapter' ? t('mobile.evidenceAdapter') : t('mobile.evidenceOfficial')),
                h('td', { key: 's2' }, arrayOf(token.sourceIds).join(', ') + (token.note === undefined ? '' : ' · ' + token.note)),
              ])
            })),
          ]),
        ]),
        p === null ? null : h('div', { key: 'rules', className: 'dsh-dh-sysmeta' }, [
          h('strong', { key: 'h' }, t('mobile.rules')),
          ...rules.map(function (rule) { return h('span', { key: rule.id }, rule.title + ' — ' + rule.rule + (rule.value ? '（' + rule.value + '）' : '')) }),
        ]),
        p === null ? null : h('div', { key: 'sources', className: 'dsh-dh-sysmeta' }, [
          h('strong', { key: 'h' }, t('mobile.sources')),
          ...sources.map(function (source) { return h('a', { key: source.id, href: source.url, target: '_blank', rel: 'noreferrer', style: { color: C.brand, fontSize: 11.5 } }, source.title + ' · ' + source.type + ' · ' + source.accessedAt) }),
          ...(unconfirmed.length === 0 ? [] : [h('strong', { key: 'uh' }, t('mobile.unconfirmed')), ...unconfirmed.map(function (item, index) { return h('span', { key: 'u' + index }, item.topic + ' — ' + item.note) })]),
        ]),
        h('div', { key: 'templates-h', className: 'dsh-dh-sectiontitle' }, [h('span', { key: 't' }, t('mobile.templates')), h('span', { key: 'h', className: 'dsh-dh-sectionhint' }, t('mobile.selectTemplate'))]),
        h('div', { key: 'templates', className: 'dsh-dh-mobileplatforms' }, templates.map(function (item) {
          return h(Button, { key: item.id, size: 'xs', kind: templateId === item.id ? 'primary' : 'ghost', pressed: templateId === item.id, onClick: function () { setTemplateId(item.id) }, title: item.summary }, item.name)
        })),
        templateId === '' ? null : template.status === 'loading' ? h('div', { key: 'tload', className: 'dsh-dh-empty' }, t('mobile.loading')) : template.status === 'error' ? h('div', { key: 'terr', className: 'dsh-dh-empty' }, template.error) : tpl === null ? null : h('div', { key: 'tpl', className: 'dsh-dh-sysmeta' }, [
          h('strong', { key: 'n' }, tpl.name),
          h('span', { key: 's' }, tpl.summary),
          ...tpl.screens.map(function (screen) {
            return h('div', { key: screen.id }, [
              h('strong', { key: 'sn', style: { fontSize: 11.5 } }, screen.name),
              h('div', { key: 'sg', className: 'dsh-dh-mobilenote' }, screen.goal),
              ...screen.sections.map(function (section) { return h('div', { key: section.name, className: 'dsh-dh-mobilenote' }, section.name + '：' + section.components.join(' / ') + ' · ' + section.states.join(', ')) }),
            ])
          }),
          h('span', { key: 'a11y' }, 'A11y · ' + tpl.a11y.join(' / ')),
          adaptation === null || adaptation === undefined ? null : h('div', { key: 'adapt' }, [
            h('strong', { key: 'ah' }, t('mobile.templateFor') + ' · ' + adaptation.platformId),
            h('div', { key: 'an', className: 'dsh-dh-mobilenote' }, adaptation.note),
            ...arrayOf(adaptation.resolvedTokens).map(function (token) { return h('div', { key: token.id, className: 'dsh-dh-mobilenote' }, token.id + ' = ' + (token.value === null ? t('mobile.none') : String(token.value)) + ' · ' + token.status) }),
          ]),
        ]),
      ])
    }

    function Panel(props) {
      const t = props.t
      const [tick, setTick] = useState(0)
      const [catalog, setCatalog] = useState(null)
      const [status, setStatus] = useState('loading')
      const [refreshing, setRefreshing] = useState(false)
      const [error, setError] = useState('')
      const [tab, setTab] = useState('systems')
      const [query, setQuery] = useState('')
      const [detailId, setDetailId] = useState(null)
      const [compare, setCompare] = useState([])
      const [toast, setToast] = useState(null)
      const [bridgeSeed, setBridgeSeed] = useState('antd')
      const [workbenchProject, setWorkbenchProject] = useState(function () {
        try { return String(window.localStorage.getItem('dsh.designHub.workbenchProject') || '') } catch (error) { return '' }
      })
      const [workbench, setWorkbench] = useState({ status: 'idle', data: null, error: '' })
      const [pendingPlugins, setPendingPlugins] = useState([])
      const rootRef = useRef(null)
      const toastTimer = useRef(null)
      const catalogRef = useRef(null)
      const requestSeq = useRef(0)
      const abortRef = useRef(null)
      const workbenchSeq = useRef(0)
      const workbenchAbort = useRef(null)

      useEffect(function () {
        if (typeof props.subscribeLocale !== 'function') return undefined
        return props.subscribeLocale(function () { setTick(function (value) { return value + 1 }) })
      }, [props.subscribeLocale])

      useEffect(function () {
        const params = new URLSearchParams()
        if (workbenchProject !== '') params.set('project', workbenchProject)
        fetch('/design-hub/registry/pending?' + params.toString(), { headers: { accept: 'application/json' } })
          .then(function (response) { return response.ok ? response.json() : null })
          .then(function (body) { if (body !== null && body.ok === true) setPendingPlugins(body.plugins || []) })
          .catch(function () { /* pending count is best-effort */ })
      }, [workbenchProject, tick])

      const load = useCallback(function (isRefresh) {
        const seq = requestSeq.current + 1
        requestSeq.current = seq
        try {
          if (abortRef.current !== null) abortRef.current.abort()
        } catch (error) { /* ignore a stale controller */ }
        const controller = new AbortController()
        abortRef.current = controller

        const hasCatalog = catalogRef.current !== null
        if (isRefresh === true && hasCatalog) {
          setRefreshing(true)
        } else {
          setStatus('loading')
          setCatalog(null)
          catalogRef.current = null
        }
        setError('')

        fetch(CATALOG_URL, { headers: { accept: 'application/json' }, signal: controller.signal })
          .then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + String(response.status))
            return response.json()
          })
          .then(function (body) {
            if (requestSeq.current !== seq) return
            if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'catalog unavailable')
            catalogRef.current = body
            setCatalog(body)
            setStatus('ready')
            setRefreshing(false)
          })
          .catch(function (cause) {
            if (requestSeq.current !== seq) return
            if (cause && cause.name === 'AbortError') return
            setRefreshing(false)
            setError(String(cause && cause.message ? cause.message : cause))
            if (catalogRef.current === null) setStatus('error')
          })
      }, [])

      useEffect(function () {
        load(false)
        return function () {
          try {
            if (abortRef.current !== null) abortRef.current.abort()
          } catch (error) { /* ignore */ }
        }
      }, [load])

      const loadWorkbench = useCallback(function (project) {
        const seq = workbenchSeq.current + 1
        workbenchSeq.current = seq
        try {
          if (workbenchAbort.current !== null) workbenchAbort.current.abort()
        } catch (error) { /* ignore a stale controller */ }
        const controller = new AbortController()
        workbenchAbort.current = controller
        setWorkbench(function (previous) { return { status: 'loading', data: previous.data, error: '' } })
        const params = new URLSearchParams()
        if (typeof project === 'string' && project.trim() !== '') params.set('project', project.trim())
        const url = WORKBENCH_URL + (params.toString() === '' ? '' : '?' + params.toString())
        fetch(url, { headers: { accept: 'application/json' }, signal: controller.signal })
          .then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + String(response.status))
            return response.json()
          })
          .then(function (body) {
            if (workbenchSeq.current !== seq) return
            if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'workbench unavailable')
            setWorkbench({ status: 'ready', data: body, error: '' })
            if ((typeof project !== 'string' || project.trim() === '') && typeof body.project === 'string' && body.project !== '') {
              setWorkbenchProject(body.project)
              try { window.localStorage.setItem('dsh.designHub.workbenchProject', body.project) } catch (error) { /* ignore */ }
            }
          })
          .catch(function (cause) {
            if (workbenchSeq.current !== seq) return
            if (cause && cause.name === 'AbortError') return
            setWorkbench(function (previous) { return { status: 'error', data: previous.data, error: String(cause && cause.message ? cause.message : cause) } })
          })
      }, [])

      useEffect(function () {
        if (tab !== 'workbench' && tab !== 'engineering') return undefined
        loadWorkbench(workbenchProject)
        return function () {
          try {
            if (workbenchAbort.current !== null) workbenchAbort.current.abort()
          } catch (error) { /* ignore */ }
        }
      }, [tab, loadWorkbench])

      function changeWorkbenchProject(value) {
        setWorkbenchProject(value)
        try { window.localStorage.setItem('dsh.designHub.workbenchProject', value) } catch (error) { /* ignore */ }
      }

      function updateWorkbenchStatus(id, nextStatus) {
        const project = workbench.data === null ? workbenchProject : workbench.data.project
        setWorkbench(function (previous) {
          if (previous.data === null) return previous
          return {
            status: previous.status,
            error: previous.error,
            data: Object.assign({}, previous.data, {
              artifacts: arrayOf(previous.data.artifacts).map(function (artifact) {
                if (artifact.id !== id) return artifact
                return Object.assign({}, artifact, { status: nextStatus })
              }),
            }),
          }
        })
        fetch(WORKBENCH_ARTIFACT_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ project: project, id: id, status: nextStatus }),
        })
          .then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + String(response.status))
            return response.json()
          })
          .then(function (body) {
            if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'update failed')
            setWorkbench(function (previous) {
              if (previous.data === null) return previous
              return {
                status: previous.status,
                error: previous.error,
                data: Object.assign({}, previous.data, {
                  artifacts: arrayOf(previous.data.artifacts).map(function (artifact) {
                    return artifact.id === id ? body.artifact : artifact
                  }),
                }),
              }
            })
            notify('ok', t('workbench.status.' + nextStatus))
          })
          .catch(function (cause) {
            notify('warn', String(cause && cause.message ? cause.message : cause))
            loadWorkbench(project)
          })
      }

      function annotateWorkbenchArtifact(id, annotation) {
        const project = workbench.data === null ? workbenchProject : workbench.data.project
        fetch(WORKBENCH_ANNOTATION_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ project: project, id: id, action: 'add', annotation: annotation }),
        })
          .then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + String(response.status))
            return response.json()
          })
          .then(function (body) {
            if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'annotation failed')
            setWorkbench(function (previous) {
              if (previous.data === null) return previous
              return {
                status: previous.status,
                error: previous.error,
                data: Object.assign({}, previous.data, {
                  artifacts: arrayOf(previous.data.artifacts).map(function (artifact) {
                    return artifact.id === id ? body.artifact : artifact
                  }),
                }),
              }
            })
            notify('ok', t('workbench.annotationSaved'))
          })
          .catch(function (cause) {
            notify('warn', String(cause && cause.message ? cause.message : cause))
          })
      }

      function removeWorkbenchAnnotation(id, annotationId) {
        const project = workbench.data === null ? workbenchProject : workbench.data.project
        fetch(WORKBENCH_ANNOTATION_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ project: project, id: id, action: 'remove', annotationId: annotationId }),
        })
          .then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + String(response.status))
            return response.json()
          })
          .then(function (body) {
            if (body === null || body.ok !== true) throw new Error(body && body.error ? body.error : 'annotation failed')
            setWorkbench(function (previous) {
              if (previous.data === null) return previous
              return {
                status: previous.status,
                error: previous.error,
                data: Object.assign({}, previous.data, {
                  artifacts: arrayOf(previous.data.artifacts).map(function (artifact) {
                    return artifact.id === id ? body.artifact : artifact
                  }),
                }),
              }
            })
            notify('ok', t('workbench.annotationRemoved'))
          })
          .catch(function (cause) {
            notify('warn', String(cause && cause.message ? cause.message : cause))
          })
      }

      function notify(kind, text) {
        setToast({ kind: kind, text: text })
        if (toastTimer.current !== null) clearTimeout(toastTimer.current)
        toastTimer.current = setTimeout(function () { setToast(null) }, 2400)
      }

      useEffect(function () {
        return function () { if (toastTimer.current !== null) clearTimeout(toastTimer.current) }
      }, [])

      function scrollTop() {
        try {
          if (rootRef.current !== null && rootRef.current !== undefined) rootRef.current.scrollTop = 0
        } catch (error) { /* ignore */ }
      }

      function openTab(next) {
        setTab(next)
        setDetailId(null)
        setQuery('')
        scrollTop()
      }

      function openDetail(id) {
        setDetailId(id)
        scrollTop()
      }

      function toggleCompare(id) {
        if (compare.indexOf(id) !== -1) {
          setCompare(compare.filter(function (entry) { return entry !== id }))
          notify('ok', t('common.removed'))
          return
        }
        if (compare.length >= 3) {
          notify('warn', t('compare.limit'))
          return
        }
        setCompare(compare.concat(id))
        notify('ok', t('common.added'))
      }

      function bridgeFrom(id) {
        setBridgeSeed(id)
        setDetailId(null)
        setTab('bridge')
        setQuery('')
        scrollTop()
      }

      useEffect(function () {
        function onKeyDown(event) {
          if (event.key !== 'Escape') return
          if (detailId !== null) setDetailId(null)
        }
        window.addEventListener('keydown', onKeyDown)
        return function () { window.removeEventListener('keydown', onKeyDown) }
      }, [detailId])

      const systems = catalog === null ? [] : arrayOf(catalog.systems)
      const engines = catalog === null ? [] : arrayOf(catalog.engines)
      const stats = catalog === null || catalog.stats === undefined || catalog.stats === null ? null : catalog.stats

      function focusTab(id) {
        setTimeout(function () {
          try {
            const element = document.getElementById('dsh-dh-tab-' + id)
            if (element !== null && element !== undefined && typeof element.focus === 'function') element.focus()
          } catch (error) { /* focus is best-effort */ }
        }, 0)
      }

      function onTabKeyDown(event) {
        const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
        if (keys.indexOf(event.key) === -1) return
        event.preventDefault()
        const index = tabs.findIndex(function (entry) { return entry.id === tab })
        if (index === -1) return
        let next = index
        if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length
        else if (event.key === 'ArrowRight') next = (index + 1) % tabs.length
        else if (event.key === 'Home') next = 0
        else next = tabs.length - 1
        openTab(tabs[next].id)
        focusTab(tabs[next].id)
      }

      const tabs = [
        { id: 'systems', label: t('tab.systems'), count: systems.length },
        { id: 'engines', label: t('tab.engines'), count: engines.length },
        { id: 'bridge', label: t('tab.bridge') },
        { id: 'mobile', label: t('tab.mobile') },
        { id: 'workbench', label: t('tab.workbench'), count: workbench.data === null ? undefined : arrayOf(workbench.data.artifacts).length },
        { id: 'assets', label: t('tab.assets') },
        { id: 'prototype', label: t('tab.prototype') },
        { id: 'engineering', label: t('tab.engineering') },
        { id: 'plugins', label: '插件', count: pendingPlugins.length > 0 ? pendingPlugins.length : undefined },
        { id: 'compare', label: t('tab.compare'), count: compare.length },
      ]

      let body
      if (status === 'loading' && catalog === null) {
        body = h('div', { key: 'loading', className: 'dsh-dh-emptybox' }, [
          h('div', { key: 's', className: 'dsh-dh-spinner' }),
          h('p', { key: 't', className: 'dsh-dh-sub' }, t('common.loading')),
        ])
      } else if (status === 'error' && catalog === null) {
        body = h('div', { key: 'error', className: 'dsh-dh-emptybox' }, [
          h('div', { key: 'i', className: 'dsh-dh-emptyicon' }, h(Icon, { name: 'warn', size: 22 })),
          h('h2', { key: 't', className: 'dsh-dh-h2' }, t('common.loadFailed')),
          h('p', { key: 'm', className: 'dsh-dh-muted' }, error),
          h(Button, { key: 'b', kind: 'primary', icon: 'refresh', onClick: function () { load(false) } }, t('common.retry')),
        ])
      } else if (tab === 'systems') {
        body = h(SystemsView, {
          key: 'systems',
          t: t,
          catalog: catalog,
          systems: systems,
          query: query,
          onQuery: setQuery,
          detailId: detailId,
          compare: compare,
          onOpen: openDetail,
          onBack: function () { setDetailId(null); scrollTop() },
          onToggleCompare: toggleCompare,
          onBridge: bridgeFrom,
        })
      } else if (tab === 'engines') {
        body = h(EnginesView, { key: 'engines', t: t, catalog: catalog, engines: engines, query: query, onQuery: setQuery })
      } else if (tab === 'bridge') {
        body = h(BridgeView, {
          key: 'bridge',
          t: t,
          catalog: catalog,
          systems: systems,
          notify: notify,
          initialSystemId: systems.some(function (entry) { return entry.id === bridgeSeed }) ? bridgeSeed : (systems[0] === undefined ? '' : systems[0].id),
        })
      } else if (tab === 'mobile') {
        body = h(MobileView, { key: 'mobile', t: t, onNotify: notify })
      } else if (tab === 'engineering') {
        const engineeringProject = workbenchProject !== '' ? workbenchProject : (workbench.data !== null && typeof workbench.data.project === 'string' ? workbench.data.project : '')
        body = h(EngineeringView, {
          key: 'engineering',
          t: t,
          project: engineeringProject,
          onNotify: notify,
          onOpenPreview: props.openPreview,
        })
      } else if (tab === 'plugins') {
        body = h(RegistryView, {
          key: 'plugins',
          t: t,
          project: workbenchProject,
          onPending: setPendingPlugins,
          onNotify: notify,
        })
      } else if (tab === 'workbench') {
        body = h(WorkbenchView, {
          key: 'workbench',
          t: t,
          status: workbench.status,
          data: workbench.data,
          error: workbench.error,
          project: workbenchProject,
          onProject: changeWorkbenchProject,
          onRefresh: function () { loadWorkbench(workbenchProject) },
          onStatus: updateWorkbenchStatus,
          onAnnotate: annotateWorkbenchArtifact,
          onRemoveAnnotation: removeWorkbenchAnnotation,
          onOpenPreview: props.openPreview,
          onNotify: notify,
        })
      } else if (tab === 'assets') {
        body = h(AssetLibraryView, {
          key: 'assets',
          t: t,
          project: workbenchProject !== '' ? workbenchProject : (workbench.data !== null && typeof workbench.data.project === 'string' ? workbench.data.project : ''),
          onNotify: notify,
        })
      } else if (tab === 'prototype') {
        body = h(PrototypeView, {
          key: 'prototype',
          t: t,
          project: workbenchProject,
          onNotify: notify,
        })
      } else {
        body = h(CompareView, {
          key: 'compare',
          t: t,
          catalog: catalog,
          systems: systems,
          engines: engines,
          compare: compare,
          onRemove: function (id) { setCompare(function (previous) { return previous.filter(function (entry) { return entry !== id }) }) },
          onClear: function () { setCompare([]) },
          onGoPick: function () { openTab('systems') },
        })
      }

      const errorBar = error === '' || catalog === null ? null : h('div', {
        key: 'errorbar',
        className: 'dsh-dh-errorbar',
        role: 'status',
      }, [
        h(Icon, { key: 'i', name: 'warn', size: 13 }),
        h('span', { key: 'm', className: 'dsh-dh-errorbarmsg' }, error),
        h(Button, { key: 'r', size: 'xs', icon: 'refresh', onClick: function () { load(true) } }, t('common.retry')),
      ])

      return h('div', { className: 'dsh-dh-root', 'data-locale-tick': tick }, [
        h('style', { key: 'styles' }, CSS_TEXT),
        h('div', { key: 'scroll', className: 'dsh-dh-scroll', ref: rootRef }, [
        h('div', {
          key: 'inner',
          className: 'dsh-dh-inner',
        }, [
          h('header', { key: 'head', className: 'dsh-dh-head' }, [
            h('div', { key: 'main', className: 'dsh-dh-headmain' }, [
              h('div', { key: 'kicker', className: 'dsh-dh-kicker' }, [
                h('span', { key: 'dot', className: 'dsh-dh-kickerdot' }),
                h('span', { key: 't' }, t('panel.kicker')),
                catalog === null ? null : h('span', {
                  key: 'v',
                  className: 'dsh-dh-kickerversion',
                  title: catalog.note,
                }, 'v' + String(catalog.version)),
              ]),
              h('div', { key: 'titlerow', className: 'dsh-dh-titlerow' }, [
                h('h1', { key: 'title', className: 'dsh-dh-title' }, t('panel.title')),
                stats === null ? null : h('div', { key: 'statline', className: 'dsh-dh-statline' }, [
                  h(StatChip, { key: 's', value: stats.systems, label: t('stats.systems') }),
                  h(StatChip, { key: 'e', value: stats.engines, label: t('stats.engines') }),
                  h(StatChip, { key: 'o', value: stats.openSystems + stats.openEngines, label: t('stats.open') }),
                  h(StatChip, { key: 'f', value: stats.frameworks, label: t('stats.frameworks') }),
                  h(StatChip, { key: 'l', value: stats.slots, label: t('stats.slots') }),
                ]),
              ]),
              h('p', { key: 'sub', className: 'dsh-dh-sub' }, t('panel.subtitle')),
            ]),
            h('div', { key: 'actions', className: 'dsh-dh-headactions' }, [
              h(Button, { key: 'refresh', size: 'sm', icon: 'refresh', onClick: function () { load(true) }, disabled: status === 'loading' || refreshing }, refreshing ? t('panel.refreshing') : t('panel.refresh')),
            ]),
          ]),
          catalog === null ? null : h('div', { key: 'tabbar', className: 'dsh-dh-tabbar' }, [
            h('nav', { key: 'tabs', className: 'dsh-dh-tabs', role: 'tablist' }, tabs.map(function (entry) {
              const active = tab === entry.id
              return h('button', {
                key: entry.id,
                type: 'button',
                role: 'tab',
                id: 'dsh-dh-tab-' + entry.id,
                'aria-controls': 'dsh-dh-panel',
                'aria-selected': active,
                className: 'dsh-dh-tab' + (active ? ' is-on' : ''),
                tabIndex: active ? 0 : -1,
                onClick: function () { openTab(entry.id) },
                onKeyDown: onTabKeyDown,
                style: outline({ border: 'none', background: 'transparent', font: 'inherit' }),
              }, [
                h('span', { key: 'l' }, entry.label),
                entry.count === undefined ? null : h('span', { key: 'c', className: 'dsh-dh-tabcount' }, String(entry.count)),
              ])
            })),
            compare.length === 0 || tab === 'compare' ? null : h('div', { key: 'cmp', className: 'dsh-dh-tabcompare' }, [
              h(Button, {
                key: 'view',
                size: 'xs',
                kind: 'primary',
                icon: 'compare',
                onClick: function () { openTab('compare') },
              }, t('compare.selected').replace('{n}', String(compare.length)) + ' · ' + t('compare.view')),
            ]),
          ]),
          h('main', {
            key: 'body',
            id: 'dsh-dh-panel',
            role: 'tabpanel',
            'aria-labelledby': 'dsh-dh-tab-' + tab,
            className: 'dsh-dh-main',
          }, [
            errorBar,
            h(SlotErrorBoundary, { key: 'boundary:' + tab + ':' + String(detailId), t: t }, body),
          ]),
        ]),
        ]),
        h(Toast, { key: 'toast', toast: toast }),
      ])
    }

    // -------------------------------------------------------------------- css

    const CSS_TEXT = [
      '.dsh-dh-root{height:100%;overflow:auto;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);box-sizing:border-box;scrollbar-width:thin}',
      '.dsh-dh-root *{box-sizing:border-box}',
      '.dsh-dh-inner{max-width:1180px;margin:0 auto;padding:26px 32px 64px}',
      '.dsh-dh-head{display:flex;gap:24px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;padding-bottom:18px;border-bottom:1px solid var(--dsw-alias-border-l1)}',
      '.dsh-dh-headmain{min-width:260px;flex:1 1 420px}',
      '.dsh-dh-kicker{display:inline-flex;align-items:center;gap:7px;font:600 10px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.16em;color:var(--dsw-alias-label-secondary);text-transform:uppercase}',
      '.dsh-dh-kickerdot{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-brand-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-brand-primary) 18%,transparent)}',
      '.dsh-dh-kickerversion{font-weight:400;letter-spacing:.04em;padding:1px 6px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;text-transform:none;font-size:10px}',
      '.dsh-dh-title{margin:8px 0 6px;font-size:28px;line-height:1.18;font-weight:650;letter-spacing:-.02em}',
      '.dsh-dh-sub{margin:0;font-size:12.5px;line-height:1.6;color:var(--dsw-alias-label-secondary);max-width:640px}',
      '.dsh-dh-headactions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:flex-end}',
      '.dsh-dh-note{font-size:10.5px;color:var(--dsw-alias-label-secondary);max-width:300px;line-height:1.5;text-align:right}',
      '.dsh-dh-stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:1px;margin:18px 0 4px;background:var(--dsw-alias-border-l1);border:1px solid var(--dsw-alias-border-l1);border-radius:12px;overflow:hidden}',
      '.dsh-dh-stat{padding:12px 14px;background:var(--dsw-alias-bg-layer-1)}',
      '.dsh-dh-statval{font-size:20px;font-weight:650;line-height:1.1;letter-spacing:-.02em}',
      '.dsh-dh-statlabel{margin-top:3px;font-size:10.5px;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-tabs{display:flex;gap:4px;margin:14px 0 0;border-bottom:1px solid var(--dsw-alias-border-l1);overflow-x:auto}',
      '.dsh-dh-tab{position:relative;display:inline-flex;align-items:center;gap:6px;padding:9px 11px;border:none;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;cursor:pointer;white-space:nowrap;border-bottom:2px solid transparent;margin-bottom:-1px}',
      '.dsh-dh-tab:hover{color:var(--dsw-alias-label-primary)}',
      '.dsh-dh-tab.is-on{color:var(--dsw-alias-label-primary);font-weight:600;border-bottom-color:var(--dsw-alias-brand-primary)}',
      '.dsh-dh-tabcount{font:500 10px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;padding:0 5px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-main{padding-top:16px}',
      '.dsh-dh-view{display:flex;flex-direction:column;gap:14px}',
      '.dsh-dh-toolbar{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap}',
      '.dsh-dh-search{display:flex;align-items:center;gap:8px;flex:1 1 300px;min-width:220px;max-width:480px;padding:8px 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1)}',
      '.dsh-dh-search:focus-within{border-color:var(--dsw-alias-brand-primary)}',
      '.dsh-dh-searchicon{color:var(--dsw-alias-label-secondary);display:inline-flex}',
      '.dsh-dh-search input::-webkit-search-cancel-button{display:none}',
      '.dsh-dh-filters{display:flex;gap:8px;align-items:center;flex-wrap:wrap}',
      '.dsh-dh-selectwrap{position:relative;display:inline-flex;align-items:center;gap:6px}',
      '.dsh-dh-selectlabel{font-size:10.5px;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-caret{position:absolute;right:8px;pointer-events:none;color:var(--dsw-alias-label-secondary);font-size:10px;top:50%;transform:translateY(-50%)}',
      '.dsh-dh-count{font:500 10.5px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--dsw-alias-label-secondary);padding:0 2px}',
      '.dsh-dh-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(268px,1fr));gap:12px}',
      '.dsh-dh-card{display:flex;flex-direction:column;gap:9px;padding:14px 15px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);cursor:pointer;transition:border-color 120ms ease,transform 120ms ease,box-shadow 120ms ease;min-height:180px}',
      '.dsh-dh-card:hover{border-color:var(--dsw-alias-border-l2);transform:translateY(-1px);box-shadow:0 6px 18px rgba(0,0,0,.06)}',
      '.dsh-dh-card:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.dsh-dh-cardtop{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}',
      '.dsh-dh-cardname{display:flex;align-items:center;gap:9px;min-width:0}',
      '.dsh-dh-mark{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-brand-primary);font:600 11px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;flex:0 0 auto}',
      '.dsh-dh-mark.is-engine{color:var(--dsw-alias-label-secondary);border-style:dashed}',
      '.dsh-dh-namecol{display:flex;flex-direction:column;min-width:0}',
      '.dsh-dh-name{font-size:13px;font-weight:600;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-dh-vendor{font-size:10.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-dh-badge{flex:0 0 auto;font:500 9.5px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;padding:1px 6px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);white-space:nowrap}',
      '.dsh-dh-badge.is-open{color:var(--dsw-alias-state-success-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 35%,transparent)}',
      '.dsh-dh-badge.is-commercial{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 35%,transparent)}',
      '.dsh-dh-badge.is-role{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 30%,transparent)}',
      '.dsh-dh-summary{margin:0;font-size:11.5px;line-height:1.62;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}',
      '.dsh-dh-chiprow{display:flex;gap:5px;flex-wrap:wrap;align-items:center}',
      '.dsh-dh-chip{max-width:180px;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-dh-chipbtn:hover{border-color:var(--dsw-alias-border-l2)}',
      '.dsh-dh-cardfoot{margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:2px}',
      '.dsh-dh-fitwrap{display:flex;align-items:center;gap:7px;flex-wrap:wrap}',
      '.dsh-dh-fit{display:inline-flex;gap:3px;align-items:center}',
      '.dsh-dh-dot{width:5px;height:5px;border-radius:50%;background:var(--dsw-alias-border-l2);display:inline-block}',
      '.dsh-dh-dot.is-on{background:var(--dsw-alias-brand-primary)}',
      '.dsh-dh-confidence{font-size:9.5px;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-cardactions{display:flex;gap:5px;align-items:center;flex-wrap:wrap;justify-content:flex-end}',
      '.dsh-dh-btn{transition:background 100ms ease,border-color 100ms ease,color 100ms ease}',
      '.dsh-dh-btn:not(:disabled):hover{border-color:var(--dsw-alias-border-l2)}',
      '.dsh-dh-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.dsh-dh-tab:focus-visible,.dsh-dh-segbtn:focus-visible,.dsh-dh-filetab:focus-visible,.dsh-dh-chipbtn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.dsh-dh-empty{padding:26px 16px;text-align:center;font-size:12px;color:var(--dsw-alias-label-secondary);border:1px dashed var(--dsw-alias-border-l1);border-radius:12px}',
      '.dsh-dh-emptybox{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:54px 20px;border:1px dashed var(--dsw-alias-border-l1);border-radius:14px;text-align:center}',
      '.dsh-dh-mobileplatforms{display:flex;flex-wrap:wrap;gap:8px;align-items:center}',
      '.dsh-dh-mobilegrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}',
      '.dsh-dh-mobilenote{font-size:11.5px;line-height:1.6;color:var(--dsw-alias-label-secondary);white-space:pre-wrap}',
      '.dsh-dh-mobileview code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px}',
      '.dsh-dh-emptyicon{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:13px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-h2{margin:0;font-size:16px;font-weight:650;letter-spacing:-.01em}',
      '.dsh-dh-muted{color:var(--dsw-alias-label-secondary);font-size:11.5px}',
      '.dsh-dh-spinner{width:18px;height:18px;border-radius:50%;border:2px solid var(--dsw-alias-border-l2);border-top-color:var(--dsw-alias-brand-primary);animation:dsh-dh-spin .8s linear infinite}',
      '@keyframes dsh-dh-spin{to{transform:rotate(360deg)}}',
      '.dsh-dh-detail{gap:16px}',
      '.dsh-dh-backrow{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.dsh-dh-spacer{flex:1 1 auto}',
      '.dsh-dh-detailhead{display:flex;flex-direction:column;gap:6px;padding-bottom:14px;border-bottom:1px solid var(--dsw-alias-border-l1)}',
      '.dsh-dh-detailname{font-size:23px;font-weight:650;letter-spacing:-.02em;line-height:1.2}',
      '.dsh-dh-detailmeta{display:flex;gap:7px;flex-wrap:wrap;font-size:11.5px;color:var(--dsw-alias-label-secondary);align-items:center}',
      '.dsh-dh-sep{color:var(--dsw-alias-border-l2)}',
      '.dsh-dh-detailsummary{margin:4px 0 0;font-size:13px;line-height:1.65;max-width:760px}',
      '.dsh-dh-detaildocs{display:flex;gap:6px;margin-top:4px}',
      '.dsh-dh-facts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;background:var(--dsw-alias-border-l1);border:1px solid var(--dsw-alias-border-l1);border-radius:12px;overflow:hidden}',
      '.dsh-dh-fact{padding:11px 13px;background:var(--dsw-alias-bg-layer-1)}',
      '.dsh-dh-fact.is-wide{grid-column:1/-1}',
      '.dsh-dh-factlabel{font-size:9.5px;text-transform:uppercase;letter-spacing:.09em;color:var(--dsw-alias-label-secondary);margin-bottom:4px}',
      '.dsh-dh-factvalue{font-size:11.5px;line-height:1.55;word-break:break-word}',
      '.dsh-dh-split{display:grid;grid-template-columns:1fr 1fr;gap:12px}',
      '.dsh-dh-panel{padding:14px 15px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);min-width:0}',
      '.dsh-dh-sectiontitle{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:9px;font-size:11px;font-weight:600;letter-spacing:.02em}',
      '.dsh-dh-sectionhint{font-size:10px;font-weight:400;color:var(--dsw-alias-label-secondary);max-width:70%;text-align:right;line-height:1.5}',
      '.dsh-dh-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:7px}',
      '.dsh-dh-list li{display:flex;gap:7px;font-size:11.5px;line-height:1.55;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-liicon{display:inline-flex;margin-top:2px;flex:0 0 auto}',
      '.dsh-dh-liicon.is-ok{color:var(--dsw-alias-state-success-primary)}',
      '.dsh-dh-liicon.is-warn{color:var(--dsw-alias-state-warn-primary)}',
      '.dsh-dh-tablewrap{overflow-x:auto;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-2)}',
      '.dsh-dh-table{width:100%;border-collapse:collapse;font-size:11.5px}',
      '.dsh-dh-table th,.dsh-dh-table td{text-align:left;padding:7px 10px;border-bottom:1px solid var(--dsw-alias-border-l1);vertical-align:top}',
      '.dsh-dh-table thead th{font-size:9.5px;text-transform:uppercase;letter-spacing:.07em;color:var(--dsw-alias-label-secondary);font-weight:600;background:var(--dsw-alias-bg-layer-1);white-space:nowrap}',
      '.dsh-dh-table tbody tr:last-child td,.dsh-dh-table tbody tr:last-child th{border-bottom:none}',
      '.dsh-dh-table tbody th{font-weight:500;color:var(--dsw-alias-label-secondary);white-space:nowrap}',
      '.dsh-dh-table td code{white-space:nowrap}',
      '.dsh-dh-code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10.5px;padding:1px 5px;border-radius:5px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-primary)}',
      '.dsh-dh-note{font-size:10px;line-height:1.55;color:var(--dsw-alias-label-secondary);margin:8px 0 0}',
      '.dsh-dh-pagehead{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}',
      '.dsh-dh-pageactions{display:flex;gap:6px;flex-wrap:wrap}',
      '.dsh-dh-busy{font-size:10.5px;color:var(--dsw-alias-label-secondary);padding:3px 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:var(--dsw-alias-bg-layer-1)}',
      '.dsh-dh-bridge{display:grid;grid-template-columns:300px minmax(0,1fr);gap:12px;align-items:start}',
      '.dsh-dh-controls{display:flex;flex-direction:column;gap:13px;position:sticky;top:10px}',
      '.dsh-dh-field{display:flex;flex-direction:column;gap:6px}',
      '.dsh-dh-fieldlabel{font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:var(--dsw-alias-label-secondary);font-weight:600}',
      '.dsh-dh-fieldhint{font-size:10px;line-height:1.5;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-sysmeta{display:flex;flex-direction:column;gap:6px;padding:10px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-layer-2)}',
      '.dsh-dh-sysrow{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-sysmodel{font-size:10.5px;line-height:1.55;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-segment{display:inline-flex;padding:2px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-2);width:fit-content}',
      '.dsh-dh-segbtn{padding:4px 9px;border-radius:6px;font-size:11px;color:var(--dsw-alias-label-secondary);cursor:pointer}',
      '.dsh-dh-segbtn.is-on{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);box-shadow:0 1px 2px rgba(0,0,0,.08)}',
      '.dsh-dh-warnbox{border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 35%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 6%,transparent);border-radius:9px;padding:9px 10px}',
      '.dsh-dh-warnhead{display:flex;align-items:center;gap:6px;font-size:10.5px;font-weight:600;color:var(--dsw-alias-state-warn-primary);margin-bottom:5px}',
      '.dsh-dh-warnlist{margin:0;padding-left:14px;font-size:10.5px;line-height:1.55;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-preview{min-height:360px;overflow:hidden}',
      '.dsh-dh-previewbody{display:flex;flex-direction:column;gap:9px;min-width:0}',
      '.dsh-dh-filetabs{display:flex;gap:2px;flex-wrap:wrap;border-bottom:1px solid var(--dsw-alias-border-l1);padding-bottom:0}',
      '.dsh-dh-filetab{display:inline-flex;align-items:center;gap:6px;padding:5px 9px;border:none;border-bottom:2px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;cursor:pointer;margin-bottom:-1px;border-radius:6px 6px 0 0}',
      '.dsh-dh-filetab.is-on{color:var(--dsw-alias-label-primary);border-bottom-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2)}',
      '.dsh-dh-filelang{font:400 9px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--dsw-alias-label-secondary);text-transform:uppercase}',
      '.dsh-dh-codebox{border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-layer-2);overflow:hidden}',
      '.dsh-dh-pre{margin:0;padding:12px 13px;max-height:380px;overflow:auto;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;line-height:1.65;white-space:pre;color:var(--dsw-alias-label-primary);tab-size:2}',
      '.dsh-dh-previewactions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
      '.dsh-dh-previewmeta{font:400 10px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:62%}',
      '.dsh-dh-errorbox{padding:14px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 35%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 6%,transparent);border-radius:10px;font-size:12px;color:var(--dsw-alias-state-error-primary)}',
      '.dsh-dh-errorbar{display:flex;align-items:center;gap:8px;padding:7px 10px;margin-bottom:12px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 35%,transparent);border-radius:9px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 6%,transparent);font-size:11px;color:var(--dsw-alias-state-error-primary)}',
      '.dsh-dh-errorbarmsg{flex:1 1 auto;color:var(--dsw-alias-label-secondary);word-break:break-word;line-height:1.5}',
      '.dsh-dh-errmsg{margin-top:5px;font-size:10.5px;color:var(--dsw-alias-label-secondary);word-break:break-word}',
      '.dsh-dh-detailgrid{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:12px;align-items:start}',
      '.dsh-dh-steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}',
      '.dsh-dh-steps li{display:flex;gap:9px;align-items:flex-start}',
      '.dsh-dh-stepnum{flex:0 0 auto;width:19px;height:19px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);font:600 9.5px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--dsw-alias-brand-primary)}',
      '.dsh-dh-stepcol{display:flex;flex-direction:column;gap:2px;min-width:0}',
      '.dsh-dh-steptitle{font-size:11.5px;font-weight:600}',
      '.dsh-dh-stepdetail{font-size:10.5px;line-height:1.55;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-flow{display:flex;align-items:flex-start;gap:7px;padding:8px 9px;border:1px dashed var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-layer-2)}',
      '.dsh-dh-flowcol{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1 1 0}',
      '.dsh-dh-flowlabel{font-size:9px;text-transform:uppercase;letter-spacing:.08em;color:var(--dsw-alias-label-secondary);font-weight:600}',
      '.dsh-dh-flowarrow{color:var(--dsw-alias-label-secondary);margin-top:12px;flex:0 0 auto}',
      '.dsh-dh-enginecard{min-height:190px}',
      '.dsh-dh-compare th:first-child{width:120px}',
      '.dsh-dh-compare td{min-width:180px}',
      '.dsh-dh-comparename{font-size:12px;font-weight:600}',
      '.dsh-dh-celltext{font-size:11px;line-height:1.55;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-inlinefit{display:inline-flex;align-items:center;gap:7px}',
      '.dsh-dh-toast{position:sticky;bottom:14px;margin:16px auto 0;width:fit-content;display:flex;align-items:center;gap:7px;padding:6px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:var(--dsw-alias-bg-overlay);font-size:11px;box-shadow:0 6px 20px rgba(0,0,0,.12);z-index:4}',
      '@media (max-width:980px){.dsh-dh-bridge{grid-template-columns:1fr}.dsh-dh-controls{position:static}.dsh-dh-detailgrid{grid-template-columns:1fr}}',
      '@media (max-width:760px){.dsh-dh-inner{padding:18px 16px 48px}.dsh-dh-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.dsh-dh-stats .dsh-dh-stat:last-child{grid-column:1/-1}.dsh-dh-facts{grid-template-columns:1fr 1fr}.dsh-dh-split{grid-template-columns:1fr}.dsh-dh-title{font-size:23px}.dsh-dh-note{display:none}.dsh-dh-grid{grid-template-columns:1fr}.dsh-dh-previewmeta{max-width:100%}}',
      '/* --- layout v2 --- */',
      '.dsh-dh-root{width:100%;min-width:0;flex:1 1 auto;overflow-x:hidden}',
      '.dsh-dh-inner{width:100%;min-width:0;max-width:960px;margin:0;padding:16px 24px 44px}',
      '.dsh-dh-head{padding-bottom:12px;gap:14px;align-items:flex-start}',
      '.dsh-dh-headmain{min-width:0;flex:1 1 420px}',
      '.dsh-dh-kicker{font-size:9.5px;letter-spacing:.15em;gap:6px}',
      '.dsh-dh-title{font-size:24px;margin:4px 0 2px;letter-spacing:-.025em}',
      '.dsh-dh-titlerow{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;min-width:0}',
      '.dsh-dh-statline{display:flex;gap:5px;flex-wrap:wrap;align-items:center}',
      '.dsh-dh-statchip{display:inline-flex;align-items:baseline;gap:4px;font-size:10px;color:var(--dsw-alias-label-secondary);padding:1px 7px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:var(--dsw-alias-bg-layer-1);white-space:nowrap}',
      '.dsh-dh-statchip b{font:600 11px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--dsw-alias-label-primary)}',
      '.dsh-dh-sub{font-size:12px;line-height:1.5;max-width:600px}',
      '.dsh-dh-headactions{align-items:flex-start}',
      '.dsh-dh-tabs{position:sticky;top:0;z-index:6;background:var(--dsw-alias-bg-base);margin:10px -4px 0;padding:2px 4px 0}',
      '.dsh-dh-main{padding-top:12px}',
      '.dsh-dh-grid{grid-template-columns:repeat(auto-fill,minmax(238px,1fr));gap:10px}',
      '.dsh-dh-card{min-height:148px;padding:12px 13px;gap:7px;border-radius:11px}',
      '.dsh-dh-card:hover{transform:translateY(-1px);box-shadow:0 4px 14px rgba(0,0,0,.05)}',
      '.dsh-dh-card.is-selected{border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 1px var(--dsw-alias-brand-primary) inset}',
      '.dsh-dh-summary{-webkit-line-clamp:2;font-size:11px;line-height:1.52}',
      '.dsh-dh-cardtop{gap:6px}',
      '.dsh-dh-mark{width:27px;height:27px;border-radius:8px;font-size:10px}',
      '.dsh-dh-toolbar{gap:8px}',
      '.dsh-dh-search{padding:7px 10px;max-width:420px;flex:1 1 260px}',
      '.dsh-dh-filters{gap:6px}',
      '.dsh-dh-selectwrap{gap:5px}',
      '.dsh-dh-selectlabel{font-size:10px}',
      '.dsh-dh-emptybox{padding:38px 18px}',
      '.dsh-dh-empty{padding:20px 14px}',
      '.dsh-dh-pagehead{gap:10px}',
      '.dsh-dh-h2{font-size:15px}',
      '.dsh-dh-bridge{grid-template-columns:272px minmax(0,1fr);gap:10px}',
      '.dsh-dh-controls{padding:12px;gap:10px;position:static}',
      '.dsh-dh-preview{padding:12px 12px 11px}',
      '.dsh-dh-pre{max-height:min(52vh,460px);font-size:10.5px;line-height:1.6;padding:10px 12px}',
      '.dsh-dh-facts{grid-template-columns:repeat(auto-fit,minmax(190px,1fr))}',
      '.dsh-dh-detail{gap:12px}',
      '.dsh-dh-detailname{font-size:21px}',
      '.dsh-dh-detailgrid{grid-template-columns:minmax(0,1.3fr) minmax(0,1fr)}',
      '.dsh-dh-comparebar{position:sticky;bottom:10px;z-index:5;display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:7px 9px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-overlay);box-shadow:0 8px 24px rgba(0,0,0,.12);font-size:10.5px}',
      '.dsh-dh-cmpname{font:500 10px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;padding:1px 6px;border-radius:999px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-searchclear{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border:none;border-radius:50%;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;padding:0;flex:0 0 auto}',
      '.dsh-dh-searchclear:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}',
      '.dsh-dh-filterreset{font-size:10px;padding:2px 4px}',
      '.dsh-dh-bridgehead{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap}',
      '.dsh-dh-previewtop{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px}',
      '.dsh-dh-copied{color:var(--dsw-alias-state-success-primary)}',
      '.dsh-dh-mapping tr.is-unmapped td{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 5%,transparent)}',
      '.dsh-dh-unmapped{color:var(--dsw-alias-state-warn-primary);font-size:10px}',
      '.dsh-dh-empty .dsh-dh-btn{margin-top:10px}',
      '.dsh-dh-enginecard{min-height:170px}',
      '.dsh-dh-controls>.dsh-dh-sectiontitle{margin-bottom:2px}',
      '.dsh-dh-paneltitle{font-size:10px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-panelhead{display:flex;align-items:center;gap:7px}',
      '.dsh-dh-previewmeta{margin-top:6px;max-width:100%}',
      '.dsh-dh-previewbody .dsh-dh-codebox{min-height:260px}',
      '.dsh-dh-root{height:100%;display:flex;flex-direction:column;overflow:hidden;position:relative}',
      '.dsh-dh-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin}',
      '.dsh-dh-tabbar{position:sticky;top:0;z-index:6;display:flex;align-items:flex-end;gap:8px;background:var(--dsw-alias-bg-base);margin:10px -4px 0;padding:2px 4px 0;border-bottom:1px solid var(--dsw-alias-border-l1)}',
      '.dsh-dh-tabbar .dsh-dh-tabs{position:static;flex:1 1 auto;min-width:0;margin:0;border-bottom:none;background:transparent}',
      '.dsh-dh-tabcompare{flex:0 0 auto;padding-bottom:6px}',
      '.dsh-dh-fieldrow{display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap}',
      '.dsh-dh-fieldrow>.dsh-dh-field.is-grow{flex:1 1 110px;min-width:90px}',
      '.dsh-dh-fieldrow>.dsh-dh-field:not(.is-grow){flex:0 0 auto}',
      '.dsh-dh-facts{grid-template-columns:repeat(3,minmax(0,1fr))}',
      '.dsh-dh-toast{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);margin:0;z-index:9}',
      '@media (max-width:980px){.dsh-dh-bridge{grid-template-columns:1fr}.dsh-dh-controls{position:static}.dsh-dh-detailgrid{grid-template-columns:1fr}}',
      '@media (max-width:760px){.dsh-dh-inner{padding:14px 14px 40px}.dsh-dh-title{font-size:21px}.dsh-dh-grid{grid-template-columns:1fr}.dsh-dh-facts{grid-template-columns:1fr 1fr}.dsh-dh-split{grid-template-columns:1fr}}',
      '@media (min-width:1600px){.dsh-dh-inner{max-width:1100px}}',
      '.dsh-dh-wb-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}',
      '.dsh-dh-wb-head .dsh-dh-sub{margin-top:3px}',
      '.dsh-dh-wb-toolbar{display:flex;align-items:flex-end;gap:10px;flex-wrap:wrap;margin:14px 0 12px;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}',
      '.dsh-dh-wb-projectwrap{display:flex;flex-direction:column;gap:3px;flex:1 1 260px;min-width:200px}',
      '.dsh-dh-wb-projectlabel{font-size:10px;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-wb-project{width:100%;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:11.5px;padding:6px 9px}',
      '.dsh-dh-wb-project:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.dsh-dh-wb-spacer{flex:1 1 12px}',
      '.dsh-dh-wb-count{font-size:10.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap}',
      '.dsh-dh-wb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px;margin-top:12px}',
      '.dsh-dh-wb-card{display:flex;flex-direction:column;min-width:0;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;overflow:hidden;background:var(--dsw-alias-bg-layer-2)}',
      '.dsh-dh-wb-card.is-selected{border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 1px var(--dsw-alias-brand-primary)}',
      '.dsh-dh-wb-thumb{aspect-ratio:4/3;display:flex;align-items:center;justify-content:center;background:var(--dsw-alias-bg-layer-1);overflow:hidden}',
      '.dsh-dh-wb-thumb img{display:block;width:100%;height:100%;object-fit:cover}',
      '.dsh-dh-wb-kind{font:600 10px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-wb-body{display:flex;flex-direction:column;gap:6px;padding:9px 10px 10px;min-width:0}',
      '.dsh-dh-wb-titlerow{display:flex;align-items:flex-start;justify-content:space-between;gap:6px;min-width:0}',
      '.dsh-dh-wb-title{margin:0;font-size:12px;line-height:1.35;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-dh-wb-status{flex:0 0 auto;font-size:9.5px;line-height:1.6;padding:0 6px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary);white-space:nowrap}',
      '.dsh-dh-wb-status.is-candidate{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 45%,transparent)}',
      '.dsh-dh-wb-status.is-approved{color:var(--dsw-alias-state-success-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 45%,transparent)}',
      '.dsh-dh-wb-status.is-rejected{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 45%,transparent)}',
      '.dsh-dh-wb-status.is-archived{opacity:.7}',
      '.dsh-dh-wb-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:10px;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-wb-runid{font:500 9.5px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;padding:0 4px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px}',
      '.dsh-dh-wb-tags{display:flex;gap:4px;flex-wrap:wrap}',
      '.dsh-dh-wb-tag{font-size:9.5px;padding:0 5px;border-radius:999px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-wb-actions{display:flex;gap:4px;flex-wrap:wrap;margin-top:2px}',
      '.dsh-dh-wb-time{font-size:9.5px;color:var(--dsw-alias-label-secondary);opacity:.85}',
      '.dsh-dh-wb-comparepanel{margin:14px 0 0;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}',
      '.dsh-dh-wb-comparehead{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}',
      '.dsh-dh-wb-comparehead h3{margin:0;font-size:13px}',
      '.dsh-dh-wb-comparegrid{display:grid;gap:10px}',
      '.dsh-dh-wb-figure{margin:0;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;overflow:hidden;background:var(--dsw-alias-bg-layer-2)}',
      '.dsh-dh-wb-figure img{display:block;width:100%;max-height:360px;object-fit:contain;background:var(--dsw-alias-bg-layer-1)}',
      '.dsh-dh-wb-figure figcaption{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;font-size:11px}',
      '.dsh-dh-wb-figure figcaption strong{font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-dh-wb-runs{margin-top:24px;padding-top:14px;border-top:1px solid var(--dsw-alias-border-l1)}',
      '.dsh-dh-wb-runhead{margin:0 0 8px;font-size:13px;font-weight:600}',
      '.dsh-dh-wb-content{margin-top:12px}',
      '.dsh-dh-wb-headops{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.dsh-dh-wb-mode{display:flex;gap:3px;padding:2px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-layer-1)}',
      '.dsh-dh-proto{display:flex;flex-direction:column;gap:12px;min-width:0}',
      '.dsh-dh-protobar{display:flex;align-items:flex-end;gap:10px;flex-wrap:wrap}',
      '.dsh-dh-protofield{display:flex;flex-direction:column;gap:5px;min-width:120px}',
      '.dsh-dh-protofield>span{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-protofield select{height:30px;padding:0 9px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;max-width:280px}',
      '.dsh-dh-protoviews,.dsh-dh-protoactions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
      '.dsh-dh-protolink{align-self:center;color:var(--dsw-alias-brand-primary);font-size:11px;text-decoration:none;white-space:nowrap}',
      '.dsh-dh-protolink:hover{text-decoration:underline}',
      '.dsh-dh-protometa{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:11px;color:var(--dsw-alias-label-secondary);flex-wrap:wrap}',
      '.dsh-dh-protostage{display:flex;justify-content:center;overflow:auto;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);max-height:min(76vh,780px)}',
      '.dsh-dh-protocompare{display:flex;align-items:flex-start;gap:14px;min-width:min-content;margin:0 auto}',
      '.dsh-dh-protocol{display:flex;flex-direction:column;gap:7px}',
      '.dsh-dh-protocollabel{font:500 10px/1.3 ui-monospace,monospace;letter-spacing:.06em;text-transform:uppercase;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-protobaseline{display:flex;align-items:center;gap:6px;font-size:10px;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-protobaseline select{height:25px;padding:0 6px;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:10px}',
      '.dsh-dh-protoframe{flex:0 0 auto;height:min(70vh,720px);min-height:360px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;overflow:hidden;background:#fff;box-shadow:0 7px 24px rgba(0,0,0,.09)}',
      '.dsh-dh-protoiframe{display:block;width:100%;height:100%;border:0;background:#fff}',
      '.dsh-dh-protoselection{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1)}',
      '.dsh-dh-protoselhead{display:flex;align-items:center;gap:9px;flex-wrap:wrap;font-size:11px}',
      '.dsh-dh-protoselhead code,.dsh-dh-protoselhead span{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--dsw-alias-label-secondary);word-break:break-all}',
      '.dsh-dh-protoseltext{font-size:12px;color:var(--dsw-alias-label-primary);line-height:1.55;white-space:pre-wrap;max-height:90px;overflow:auto}',
      '.dsh-dh-protoprompt{margin-top:6px;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-layer-2);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;line-height:1.6;color:var(--dsw-alias-label-secondary);word-break:break-word}',
      '.dsh-dh-assets{position:relative;display:flex;flex-direction:column;gap:12px;min-width:0}',
      '.dsh-dh-assethead{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}',
      '.dsh-dh-assetscope{display:flex;gap:4px;padding:2px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-layer-1)}',
      '.dsh-dh-assetsearch{display:flex;gap:8px}',
      '.dsh-dh-assetsearch input{flex:1;min-width:0;height:32px;padding:0 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px}',
      '.dsh-dh-assetsearch input:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.dsh-dh-assetfilters{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}',
      '.dsh-dh-assetchips{display:flex;gap:4px;flex-wrap:wrap}',
      '.dsh-dh-assetselect{display:flex;align-items:center;gap:6px;font-size:10px;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-assetselect select{height:26px;padding:0 7px;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:11px}',
      '.dsh-dh-assetcollectionbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
      '.dsh-dh-assetcollectionbar input{height:28px;min-width:170px;padding:0 9px;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:11px}',
      '.dsh-dh-assetcount{font:500 10px/1.3 ui-monospace,monospace;color:var(--dsw-alias-label-secondary);letter-spacing:.04em}',
      '.dsh-dh-assetgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}',
      '.dsh-dh-assetcard{min-width:0;border:1px solid var(--dsw-alias-border-l1);border-radius:11px;overflow:hidden;background:var(--dsw-alias-bg-layer-1);cursor:pointer;transition:transform .15s ease,box-shadow .15s ease}',
      '.dsh-dh-assetcard:hover{transform:translateY(-2px);box-shadow:0 9px 22px rgba(0,0,0,.08)}',
      '.dsh-dh-assetcard:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.dsh-dh-assetthumb{aspect-ratio:4/3;display:flex;align-items:center;justify-content:center;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font:600 11px/1 ui-monospace,monospace;text-transform:uppercase;overflow:hidden}',
      '.dsh-dh-assetthumb img{display:block;width:100%;height:100%;object-fit:cover}',
      '.dsh-dh-assetmeta{display:flex;flex-direction:column;gap:4px;padding:9px 10px 10px}',
      '.dsh-dh-assetmeta strong{font-size:12px;font-weight:600;line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-dh-assetmeta span{font-size:10px;color:var(--dsw-alias-label-secondary);line-height:1.3}',
      '.dsh-dh-assetmore{display:flex;justify-content:center;padding:8px 0}',
      '.dsh-dh-assetdrawer{position:fixed;z-index:40;right:18px;top:18px;bottom:18px;width:min(430px,92vw);display:flex;flex-direction:column;gap:10px;padding:14px;border:1px solid var(--dsw-alias-border-l1);border-radius:13px;background:var(--dsw-alias-bg-layer-1);box-shadow:0 18px 60px rgba(0,0,0,.18);overflow:auto}',
      '.dsh-dh-assetdrawerhead{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;position:sticky;top:-14px;z-index:1;padding:2px 0 8px;background:var(--dsw-alias-bg-layer-1)}',
      '.dsh-dh-assetdrawerhead strong{font-size:14px;line-height:1.35}',
      '.dsh-dh-assetdraweractions{display:flex;align-items:center;gap:5px;flex-wrap:wrap;justify-content:flex-end}',
      '.dsh-dh-assetfacts{display:flex;flex-direction:column;gap:4px;font:400 10.5px/1.5 ui-monospace,monospace;color:var(--dsw-alias-label-secondary);word-break:break-all}',
      '.dsh-dh-assetactions{display:flex;gap:5px;flex-wrap:wrap}',
      '.dsh-dh-assetactions select{height:24px;padding:0 6px;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:10px}',
      '.dsh-dh-assettags{display:flex;gap:4px;flex-wrap:wrap}',
      '.dsh-dh-assettags span{padding:2px 6px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;font-size:10px;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-assetrevision{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:7px 0;border-bottom:1px solid var(--dsw-alias-border-l1);font-size:10.5px;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-assetrevision code{font-family:ui-monospace,monospace;color:var(--dsw-alias-label-primary);word-break:break-all}',
      '.dsh-dh-assetfilelist{display:flex;flex-direction:column;gap:3px;flex-basis:100%;margin-top:2px}',
      '.dsh-dh-assetfile{color:var(--dsw-alias-brand-primary);font:400 10px/1.4 ui-monospace,monospace;text-decoration:none;word-break:break-all}',
      '.dsh-dh-assetfile:hover{text-decoration:underline}',
      '.dsh-dh-assetusage{font:400 10.5px/1.5 ui-monospace,monospace;color:var(--dsw-alias-label-secondary);word-break:break-all;padding:4px 0}',
      '.dsh-dh-canvas{position:relative;height:clamp(420px,62vh,720px);margin-top:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:14px;overflow:hidden;background-color:var(--dsw-alias-bg-layer-1);background-image:radial-gradient(circle,var(--dsw-alias-border-l1) 1px,transparent 1px);background-size:24px 24px;touch-action:none;user-select:none}',
      '.dsh-dh-canvas:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.dsh-dh-canvas-surface{position:absolute;inset:0;z-index:0;cursor:crosshair}',
      '.dsh-dh-canvas-plane{position:absolute;left:0;top:0;width:4000px;height:3000px;transform-origin:0 0;z-index:1;pointer-events:none}',
      '.dsh-dh-canvas-edges{position:absolute;left:0;top:0;overflow:visible;pointer-events:none}',
      '.dsh-dh-canvas-edge{fill:none;stroke:#aeb2bd;stroke-width:1.5}',
      '.dsh-dh-canvas-edge.is-lineage{stroke:#5b6cff}',
      '.dsh-dh-canvas-edge.is-depends-on{stroke:#c05621;stroke-dasharray:6 4}',
      '.dsh-dh-canvas-edge.is-contains{stroke:#805ad5;stroke-dasharray:2 4}',
      '.dsh-dh-canvas-edge.is-derived-from{stroke:#2f855a;stroke-dasharray:8 3}',
      '.dsh-dh-canvas-edge.is-validates{stroke:#2b6cb0;stroke-dasharray:2 3}',
      '.dsh-dh-canvas-edge.is-uses{stroke:#b7791f}',
      '.dsh-dh-canvas-edgehit{fill:none;stroke:transparent;stroke-width:18;pointer-events:stroke;cursor:pointer}',
      '.dsh-dh-canvas-edgegroup.is-selected .dsh-dh-canvas-edge{stroke-width:3}',
      '.dsh-dh-canvas-edgelabel{font:600 10px system-ui,-apple-system,Segoe UI,sans-serif;fill:var(--dsw-alias-label-secondary);paint-order:stroke;stroke:var(--dsw-alias-bg-layer-1);stroke-width:3;pointer-events:none}',
      '.dsh-dh-canvas-frame{position:absolute;z-index:0;border:1px dashed var(--dsw-alias-border-l2);border-radius:14px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 34%,transparent);pointer-events:none}',
      '.dsh-dh-canvas-frame.is-selected{border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 1px var(--dsw-alias-brand-primary)}',
      '.dsh-dh-canvas-frametitle{position:absolute;left:12px;top:8px;font-size:11px;font-weight:600;letter-spacing:.02em;color:var(--dsw-alias-label-secondary);pointer-events:auto;cursor:grab}',
      '.dsh-dh-canvas-frametitle:active{cursor:grabbing}',
      '.dsh-dh-canvas-frameinput{position:absolute;left:8px;top:4px;width:calc(100% - 56px);border:1px solid var(--dsw-alias-brand-primary);border-radius:6px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:11px;font-weight:600;padding:2px 6px}',
      '.dsh-dh-canvas-frameresize{position:absolute;right:-2px;bottom:-2px;width:18px;height:18px;border-radius:4px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l2);pointer-events:auto;cursor:nwse-resize}',
      '.dsh-dh-canvas-marquee{position:absolute;z-index:6;border:1px solid var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent);pointer-events:none}',
      '.dsh-dh-canvas-node.is-selected{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.dsh-dh-canvas-node.is-generic{background:linear-gradient(145deg,var(--dsw-alias-bg-layer-2),var(--dsw-alias-bg-layer-1))}',
      '.dsh-dh-canvas-node.is-generic.is-system{border-left:4px solid #5b6cff}',
      '.dsh-dh-canvas-node.is-generic.is-engine{border-left:4px solid #b7791f}',
      '.dsh-dh-canvas-node.is-generic.is-run{border-left:4px solid #2f855a}',
      '.dsh-dh-canvas-node.is-generic.is-token{border-left:4px solid #805ad5}',
      '.dsh-dh-canvas-node.is-generic.is-component{border-left:4px solid #c05621}',
      '.dsh-dh-canvas-generic{display:flex;flex-direction:column;gap:6px;padding:14px 12px;min-width:0}',
      '.dsh-dh-canvas-kind{font:600 9.5px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-canvas-genericlabel{font-size:13px;line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-dh-canvas-refid{font:500 9.5px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-dh-canvas-hint{opacity:.8}',
      '.dsh-dh-canvas-inspector{position:absolute;z-index:8;right:10px;top:10px;width:260px;max-height:calc(100% - 20px);overflow:auto;background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 94%,transparent);border:1px solid var(--dsw-alias-border-l1);border-radius:12px;box-shadow:0 12px 30px rgba(0,0,0,.18);backdrop-filter:blur(10px)}',
      '.dsh-dh-canvas-inspectorhead{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 10px;border-bottom:1px solid var(--dsw-alias-border-l1)}',
      '.dsh-dh-canvas-inspectorbody{display:flex;flex-direction:column;gap:9px;padding:10px}',
      '.dsh-dh-canvas-inspectormeta{display:flex;flex-direction:column;gap:2px;font-size:11px;line-height:1.45;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}',
      '.dsh-dh-canvas-inspectormeta strong{font-size:12px;color:var(--dsw-alias-label-primary);font-weight:600}',
      '.dsh-dh-canvas-inspectorfield{display:flex;flex-direction:column;gap:4px;font-size:10.5px;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-canvas-input{width:100%;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;padding:5px 7px}',
      '.dsh-dh-canvas-input:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.dsh-dh-canvas-inspectorid{font:500 9.5px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}',
      '.dsh-dh-canvas-inspector .dsh-dh-selectwrap{display:flex;flex-direction:column;align-items:flex-start;gap:4px}',
      '.dsh-dh-registryview{display:flex;flex-direction:column;gap:10px;padding:4px 0}',
      '.dsh-dh-registryhead{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}',
      '.dsh-dh-registryhead h3{margin:0;font-size:15px}',
      '.dsh-dh-registryhead p{margin:4px 0 0;font-size:11px;line-height:1.5}',
      '.dsh-dh-registrycard{border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-layer-2);padding:10px;display:flex;flex-direction:column;gap:7px}',
      '.dsh-dh-registrytitle{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.dsh-dh-registrytitle strong{font-size:13px}',
      '.dsh-dh-registrytitle code,.dsh-dh-registrymeta code{font:10px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-registrymeta{display:flex;gap:12px;flex-wrap:wrap;font-size:10.5px;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-registryfields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 12px}',
      '.dsh-dh-registryfields label{display:flex;flex-direction:column;gap:2px;font-size:10px;color:var(--dsw-alias-label-secondary);min-width:0}',
      '.dsh-dh-registryfields input,.dsh-dh-registryfields select{border:1px solid var(--dsw-alias-border-l1);border-radius:5px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:10.5px;padding:4px 6px;min-width:0}',
      '.dsh-dh-registryactions{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}',
      '.dsh-dh-canvas-node{position:absolute;z-index:2;display:flex;flex-direction:column;overflow:hidden;pointer-events:auto;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);border-radius:12px;box-shadow:0 8px 22px rgba(0,0,0,.16);cursor:grab}',
      '.dsh-dh-canvas-node.is-lineage-new{border-color:var(--dsw-alias-state-success-primary);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-state-success-primary) 28%,transparent),0 8px 22px rgba(0,0,0,.16)}',
      '.dsh-dh-canvas-node.is-lineage-changed{border-color:var(--dsw-alias-state-warn-primary);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-state-warn-primary) 30%,transparent),0 8px 22px rgba(0,0,0,.16)}',
      '.dsh-dh-canvas-nodelabel{font-size:9.5px;line-height:1.45;color:var(--dsw-alias-label-secondary);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}',
      '.dsh-dh-canvas-archive{position:absolute;top:52px;right:16px;z-index:20;width:340px;max-height:calc(100% - 70px);overflow:auto;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:10px;box-shadow:0 12px 32px rgba(0,0,0,.24);padding:10px;display:flex;flex-direction:column;gap:7px}',
      '.dsh-dh-canvas-archivehead{display:flex;align-items:center;justify-content:space-between;gap:8px}',
      '.dsh-dh-canvas-archiveitem{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 7px;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;background:var(--dsw-alias-bg-layer-2)}',
      '.dsh-dh-canvas-archivemeta{display:flex;flex-direction:column;gap:1px;min-width:0;font-size:9.5px;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-canvas-archivemeta strong{font-size:10.5px;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-dh-canvas-archivepurge{display:flex;gap:5px;flex-wrap:wrap;border-top:1px solid var(--dsw-alias-border-l1);padding-top:7px}',
      '.dsh-dh-canvas-node:active{cursor:grabbing}',
      '.dsh-dh-canvas-nodethumb{display:flex;align-items:center;justify-content:center;height:112px;flex:0 0 112px;overflow:hidden;background:var(--dsw-alias-bg-layer-1)}',
      '.dsh-dh-canvas-nodethumb img{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none}',
      '.dsh-dh-canvas-nodebody{display:flex;flex-direction:column;gap:4px;padding:7px 8px;min-width:0}',
      '.dsh-dh-canvas-nodetitle{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;font-weight:600}',
      '.dsh-dh-canvas-nodeactions{display:flex;gap:3px;flex-wrap:wrap;margin-top:auto}',
      '.dsh-dh-canvas-controls{position:absolute;z-index:4;left:10px;top:10px;display:flex;align-items:center;gap:4px;flex-wrap:wrap;max-width:calc(100% - 20px);padding:5px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 88%,transparent);backdrop-filter:blur(8px)}',
      '.dsh-dh-canvas-zoom{min-width:38px;text-align:center;font:600 10.5px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-canvas-meta{position:absolute;z-index:4;left:10px;bottom:10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;max-width:calc(100% - 20px);padding:5px 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 88%,transparent);font-size:10px;color:var(--dsw-alias-label-secondary);backdrop-filter:blur(8px)}',
      '.dsh-dh-canvas-empty{position:absolute;z-index:5;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;flex-direction:column;gap:4px;align-items:center;max-width:80%;text-align:center;padding:12px 16px;border-radius:12px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 92%,transparent);border:1px solid var(--dsw-alias-border-l1);font-size:12px;pointer-events:none}',
      '.dsh-dh-canvas-empty strong{font-weight:600}',
      '.dsh-dh-canvas-empty span{color:var(--dsw-alias-label-secondary);font-size:11px}',
      '.dsh-dh-canvas-node .dsh-dh-wb-status{font-size:8.5px;line-height:1.5;padding:0 4px}',
      '.dsh-dh-wb-thumb{cursor:zoom-in}',
      '.dsh-dh-wb-thumb:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.dsh-dh-wb-modal{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(0,0,0,.55)}',
      '.dsh-dh-wb-modalpanel{display:flex;flex-direction:column;max-width:min(940px,94vw);max-height:90vh;overflow:hidden;border:1px solid var(--dsw-alias-border-l1);border-radius:14px;background:var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-layer-2));box-shadow:0 24px 80px rgba(0,0,0,.35)}',
      '.dsh-dh-modelpanel{width:min(980px,94vw)}',
      '.dsh-dh-modelcanvas{display:block;width:100%;height:min(62vh,560px);background:#f6f7f9;touch-action:none;cursor:grab}',
      '.dsh-dh-modelcanvas:active{cursor:grabbing}',
      '.dsh-dh-modelactions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 14px;border-top:1px solid var(--dsw-alias-border-l1)}',
      '.dsh-dh-modelhint{font-size:11px;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-wb-video{display:block;width:100%;max-height:62vh;background:#000}',
      '.dsh-dh-wb-frames{display:flex;flex-direction:column;gap:5px;border-top:1px solid var(--dsw-alias-border-l1);padding-top:9px}',
      '.dsh-dh-wb-frames h3{margin:0;font-size:12px;font-weight:600}',
      '.dsh-dh-wb-framestrip{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}',
      '.dsh-dh-wb-framecard{display:flex;flex-direction:column;gap:2px;min-width:0;color:var(--dsw-alias-label-secondary);font:500 9.5px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;text-decoration:none}',
      '.dsh-dh-wb-framecard img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border:1px solid var(--dsw-alias-border-l1);border-radius:5px;background:var(--dsw-alias-bg-layer-1)}',
      '.dsh-dh-wb-framecard:hover img{border-color:var(--dsw-alias-brand-primary)}',
      '.dsh-dh-wb-videoqa{display:flex;flex-direction:column;gap:7px;border-top:1px solid var(--dsw-alias-border-l1);padding-top:9px}',
      '.dsh-dh-wb-videoqatools{display:flex;gap:6px;flex-wrap:wrap}',
      '.dsh-dh-wb-qa{display:flex;flex-direction:column;gap:6px}',
      '.dsh-dh-wb-qasummary{display:flex;gap:6px;flex-wrap:wrap}',
      '.dsh-dh-wb-qafindings{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px}',
      '.dsh-dh-wb-qafindings li{display:flex;gap:6px;flex-wrap:wrap;font-size:10px;line-height:1.5;padding:4px 6px;border-left:2px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2)}',
      '.dsh-dh-wb-qafindings li.is-error{border-left-color:var(--dsw-alias-state-error-primary)}',
      '.dsh-dh-wb-qafindings li.is-warning{border-left-color:var(--dsw-alias-state-warn-primary)}',
      '.dsh-dh-wb-qafindings code{font:500 9px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--dsw-alias-brand-primary)}',
      '.dsh-dh-wb-batch{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}',
      '.dsh-dh-wb-batchcard{display:flex;flex-direction:column;gap:2px;min-width:0;padding:6px 7px;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;background:var(--dsw-alias-bg-layer-2);font-size:9.5px;line-height:1.4}',
      '.dsh-dh-wb-batchcard strong{font-size:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-dh-wb-batchcard.is-pass{border-left:2px solid var(--dsw-alias-state-success-primary)}',
      '.dsh-dh-wb-batchcard.is-warn{border-left:2px solid var(--dsw-alias-state-warn-primary)}',
      '.dsh-dh-wb-batchcard.is-fail{border-left:2px solid var(--dsw-alias-state-error-primary)}',
      '.dsh-dh-wb-registerrow{display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
      '.dsh-dh-wb-lineage{display:flex;flex-direction:column;gap:7px;border-top:1px solid var(--dsw-alias-border-l1);padding-top:9px}',
      '.dsh-dh-wb-lineagelist{display:flex;flex-direction:column;gap:4px}',
      '.dsh-dh-wb-lineageitem{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:5px 7px;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;background:var(--dsw-alias-bg-layer-2)}',
      '.dsh-dh-wb-lineagemeta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:10px;color:var(--dsw-alias-label-secondary);min-width:0}',
      '.dsh-dh-wb-lineagemeta strong{color:var(--dsw-alias-label-primary)}',
      '.dsh-dh-wb-lineagecompare{display:flex;flex-direction:column;gap:2px;padding:7px;border:1px solid var(--dsw-alias-border-l1);border-radius:6px}',
      '.dsh-dh-wb-lineagemetric{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px;font-size:10px;padding:2px 0;border-top:1px solid var(--dsw-alias-border-l1)}',
      '.dsh-dh-wb-lineagemetric.is-changed{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 9%,transparent)}',
      '.dsh-dh-wb-modalhead{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-bottom:1px solid var(--dsw-alias-border-l1)}',
      '.dsh-dh-wb-modalhead h2{margin:0;font-size:14px;font-weight:600;line-height:1.3}',
      '.dsh-dh-wb-modalhead>div{display:flex;align-items:baseline;gap:8px;min-width:0}',
      '.dsh-dh-wb-modalbody{display:flex;flex-direction:column;gap:10px;padding:14px;overflow:auto}',
      '.dsh-dh-wb-annotator{position:relative;display:inline-block;align-self:flex-start;max-width:100%;line-height:0;cursor:crosshair;user-select:none}',
      '.dsh-dh-wb-annotator img{display:block;max-width:100%;max-height:56vh;object-fit:contain;background:var(--dsw-alias-bg-layer-1)}',
      '.dsh-dh-wb-pin{position:absolute;z-index:2;transform:translate(-50%,-50%);min-width:20px;height:20px;padding:0 5px;border:2px solid #fff;border-radius:999px;background:var(--dsw-alias-brand-primary);color:#fff;font:600 10px/16px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.35)}',
      '.dsh-dh-wb-pin:focus-visible{outline:2px solid #fff;outline-offset:2px}',
      '.dsh-dh-wb-pin.is-draft{background:var(--dsw-alias-state-warn-primary);cursor:default;opacity:.85}',
      '.dsh-dh-wb-hint{margin:0;font-size:10.5px;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-wb-draftform{display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
      '.dsh-dh-wb-draftform input{flex:1 1 220px;min-width:0;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;padding:6px 9px}',
      '.dsh-dh-wb-draftform input:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.dsh-dh-wb-annlist{display:flex;flex-direction:column;gap:6px;border-top:1px solid var(--dsw-alias-border-l1);padding-top:10px}',
      '.dsh-dh-wb-annlist h3{margin:0;font-size:12px;font-weight:600}',
      '.dsh-dh-wb-annitem{display:flex;align-items:center;gap:8px;font-size:11.5px;line-height:1.4}',
      '.dsh-dh-wb-annnum{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:999px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);font-size:9.5px}',
      '.dsh-dh-wb-anntext{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}',
      '@media (max-width:640px){.dsh-dh-wb-modal{padding:10px}.dsh-dh-wb-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.dsh-dh-wb-toolbar{align-items:stretch}.dsh-dh-wb-projectwrap{flex-basis:100%}}',
      '.dsh-dh-eng{display:flex;flex-direction:column;gap:14px}',
      '.dsh-dh-eng-header{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}',
      '.dsh-dh-eng-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}',
      '.dsh-dh-eng-card{display:flex;flex-direction:column;gap:10px;min-width:0;padding:14px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}',
      '.dsh-dh-eng-cardhead{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}',
      '.dsh-dh-eng-cardtitle{display:flex;align-items:center;gap:8px;min-width:0}',
      '.dsh-dh-eng-cardtitle strong{font-size:13px}',
      '.dsh-dh-eng-kind{display:inline-flex;align-items:center;justify-content:center;min-width:38px;padding:2px 6px;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-brand-primary);font:600 9.5px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.06em}',
      '.dsh-dh-eng-count{font:500 10px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-eng-error{font-size:10.5px;color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}',
      '.dsh-dh-eng-filebar{display:flex;gap:8px;align-items:center}',
      '.dsh-dh-eng-select{width:100%;min-width:0;padding:7px 9px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:11.5px}',
      '.dsh-dh-eng-select:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.dsh-dh-eng-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;overflow:hidden;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-border-l1)}',
      '.dsh-dh-eng-metric{display:flex;flex-direction:column;gap:1px;padding:6px 8px;background:var(--dsw-alias-bg-layer-2)}',
      '.dsh-dh-eng-metric strong{font-size:15px;line-height:1.1}',
      '.dsh-dh-eng-metric span{font-size:9px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-dh-eng-body{display:flex;flex-direction:column;gap:12px;min-width:0}',
      '.dsh-dh-eng-block{display:flex;flex-direction:column;gap:5px;min-width:0}',
      '.dsh-dh-eng-subhead{font:600 10px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-eng-hint{margin:0;font-size:11px;line-height:1.6;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-eng-project{margin:0;font:500 10.5px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}',
      '.dsh-dh-eng-manual{display:flex;flex-direction:column;gap:6px;padding:8px;border:1px dashed var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-2)}',
      '.dsh-dh-eng-pathrow{display:flex;gap:6px;align-items:center}',
      '.dsh-dh-eng-input{flex:1 1 auto;min-width:0;padding:6px 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:11px}',
      '.dsh-dh-eng-input:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.dsh-dh-eng-treelist{list-style:none;margin:0;padding-left:14px;border-left:1px solid var(--dsw-alias-border-l1);display:flex;flex-direction:column;gap:3px}',
      '.dsh-dh-eng-card>.dsh-dh-eng-body>.dsh-dh-eng-block>.dsh-dh-eng-treelist{padding-left:0;border-left:none}',
      '.dsh-dh-eng-treenode{min-width:0}',
      '.dsh-dh-eng-treenode.is-selected>.dsh-dh-eng-treeline{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent);border-radius:5px}',
      '.dsh-dh-eng-treeline{display:flex;align-items:center;gap:2px;min-width:0;padding:2px 0;font-size:11px;line-height:1.4}',
      '.dsh-dh-eng-treetoggle{flex:0 0 auto;width:16px;height:18px;padding:0;border:none;background:transparent;color:var(--dsw-alias-label-secondary);font:600 12px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;cursor:pointer}',
      '.dsh-dh-eng-treetoggle:disabled{cursor:default;opacity:.4}',
      '.dsh-dh-eng-treenamebtn{display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 auto;padding:0;border:none;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}',
      '.dsh-dh-eng-treenamebtn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.dsh-dh-eng-treetype{flex:0 0 auto;padding:0 4px;border-radius:4px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);font:500 8.5px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--dsw-alias-label-secondary);text-transform:lowercase}',
      '.dsh-dh-eng-treename{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-dh-eng-treemeta{flex:0 0 auto;font:500 9px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-eng-selected{margin-top:2px;padding:5px 7px;border-left:2px solid var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2);font-size:10.5px;line-height:1.5;overflow-wrap:anywhere}',
      '.dsh-dh-eng-registered{margin:0;font-size:10.5px;line-height:1.5;color:var(--dsw-alias-state-success-primary);overflow-wrap:anywhere}',
      '.dsh-dh-eng-registeredbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:5px 7px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-success-primary) 30%,transparent);border-radius:7px;background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 7%,var(--dsw-alias-bg-layer-2))}',
      '.dsh-dh-eng-preview{display:block;width:100%;max-height:240px;object-fit:contain;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-2)}',
      '.dsh-dh-eng-mesh{display:block;width:100%;height:260px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:linear-gradient(180deg,var(--dsw-alias-bg-layer-2),var(--dsw-alias-bg-layer-1));touch-action:none;cursor:grab}',
      '.dsh-dh-eng-mesh:active{cursor:grabbing}',
      '.dsh-dh-eng-props{display:flex;flex-direction:column;gap:8px}',
      '.dsh-dh-eng-pset{display:flex;flex-direction:column;gap:3px;padding:7px 9px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-2)}',
      '.dsh-dh-eng-pset.is-linked{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,transparent);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 7%,var(--dsw-alias-bg-layer-2))}',
      '.dsh-dh-eng-pset strong{font-size:11px}',
      '.dsh-dh-eng-pset table{width:100%;border-collapse:collapse;font-size:10.5px}',
      '.dsh-dh-eng-pset td{padding:2px 4px;border-top:1px solid var(--dsw-alias-border-l1);vertical-align:top}',
      '.dsh-dh-eng-pset td:first-child{color:var(--dsw-alias-label-secondary);width:44%}',
      '.dsh-dh-eng-links{margin:0;padding-left:16px;font-size:10.5px;line-height:1.65;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-eng-history{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px}',
      '.dsh-dh-eng-historyitem{display:flex;flex-direction:column;gap:4px;padding:6px 7px;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;background:var(--dsw-alias-bg-layer-2)}',
      '.dsh-dh-eng-historyitem.is-before{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 50%,transparent)}',
      '.dsh-dh-eng-historyitem.is-after{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 55%,transparent)}',
      '.dsh-dh-eng-historymeta{display:flex;align-items:center;gap:7px;flex-wrap:wrap;font-size:10px;color:var(--dsw-alias-label-secondary)}',
      '.dsh-dh-eng-historymeta strong{color:var(--dsw-alias-label-primary);font-size:10.5px}',
      '.dsh-dh-eng-historyactions{display:flex;gap:4px;flex-wrap:wrap}',
      '.dsh-dh-eng-compare{margin-top:6px;padding:7px;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;background:var(--dsw-alias-bg-layer-2)}',
      '.dsh-dh-eng-compare table{width:100%;border-collapse:collapse;font-size:10px;margin-top:4px}',
      '.dsh-dh-eng-compare td{padding:2px 4px;border-top:1px solid var(--dsw-alias-border-l1)}',
      '.dsh-dh-eng-compare td:first-child{color:var(--dsw-alias-label-secondary);width:42%}',
      '.dsh-dh-eng-compare tr.is-changed{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 9%,transparent)}',
      '.dsh-dh-eng-findings{display:flex;flex-direction:column;gap:3px}',
      '.dsh-dh-eng-findings ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px}',
      '.dsh-dh-eng-findings li{display:flex;flex-wrap:wrap;gap:6px;font-size:10px;line-height:1.5;padding:4px 6px;border-left:2px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2)}',
      '.dsh-dh-eng-findings li.is-error{border-left-color:var(--dsw-alias-state-error-primary)}',
      '.dsh-dh-eng-findings li.is-warning{border-left-color:var(--dsw-alias-state-warn-primary)}',
      '.dsh-dh-eng-findings code{font:500 9px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--dsw-alias-brand-primary)}',
      '@media (max-width:860px){.dsh-dh-eng-grid{grid-template-columns:minmax(0,1fr)}.dsh-dh-eng-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}',
    ].join('\n')

    // ------------------------------------------------------------------- apply

    function apply(ctx) {
      try {
        ctx.effect(function () {
          return ctx.locale.register(NS, { zh: ZH, en: EN })
        }, 'design-hub: dictionaries')
      } catch (error) { /* locale is optional */ }

      let t = function fallbackTranslate(key) { return key }
      try {
        if (ctx.locale !== undefined && typeof ctx.locale.bind === 'function') {
          t = ctx.locale.bind(NS)
        }
      } catch (error) { void error }

      function subscribeLocale(listener) {
        try {
          return ctx.locale.subscribe(listener)
        } catch (error) {
          return undefined
        }
      }

      function openPreview(artifact, file) {
        if (file === undefined || typeof file.previewPath !== 'string' || file.previewPath === '') return false
        try {
          const sidebar = typeof ctx.get === 'function' ? ctx.get('sidebarRight') : undefined
          if (sidebar === null || sidebar === undefined || typeof sidebar.openResource !== 'function') return false
          const sessionId = sidebar.mounted !== null && sidebar.mounted !== undefined && typeof sidebar.mounted.getSnapshot === 'function'
            ? sidebar.mounted.getSnapshot()
            : undefined
          if (sessionId === undefined || sessionId === null || sessionId === '') return false
          sidebar.openResource(sessionFileAddress(sessionId, file.previewPath))
          return true
        } catch (error) {
          return false
        }
      }

      function HubPanel(props) {
        return h(Panel, Object.assign({}, props, { t: t, subscribeLocale: subscribeLocale, openPreview: openPreview }))
      }

      try {
        ctx.effect(function () {
          return ctx.slots.inject('sidebar.panellist', function () {
            return ctx.slots.register({
              name: 'sidebar.panellist',
              id: PANEL_ID,
              order: 70,
              locale: NS,
              label: function () { return t('nav.title') },
            }, BrandIcon)
          })
        }, 'design-hub: sidebar entry')
      } catch (error) { void error }

      try {
        ctx.effect(function () {
          return ctx.slots.inject('main', function () {
            return ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, HubPanel)
          })
        }, 'design-hub: main panel')
      } catch (error) { void error }
    }

    return {
      inject: ['slots', 'locale'],
      apply: apply,
      __internals: { Panel: Panel, SystemsView: SystemsView, DetailView: DetailView, EnginesView: EnginesView, BridgeView: BridgeView, CompareView: CompareView, WorkbenchView: WorkbenchView, PrototypeView: PrototypeView, MobileView: MobileView },
    }
  },
})
