/**
 * Static client gallery checks (the browser bundle needs the DSH module table,
 * so these assert the wiring and strings without executing React).
 * Run: node tests/client.test.mjs
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

check('workbench url', source.includes("const WORKBENCH_URL = '/design-hub/workbench'"))
check('workbench artifact url', source.includes("const WORKBENCH_ARTIFACT_URL = '/design-hub/workbench/artifact'"))
check('workbench tab', source.includes("'tab.workbench'"))
check('workbench component', source.includes('function WorkbenchView'))
check('workbench grid', source.includes('dsh-dh-wb-grid'))
check('workbench compare', source.includes('dsh-dh-wb-comparegrid'))
check('workbench status', source.includes('dsh-dh-wb-status'))
check('workbench file url', source.includes('function workbenchFileUrl'))
check('workbench load', source.includes('loadWorkbench'))
check('workbench status post', source.includes('WORKBENCH_ARTIFACT_URL'))
check('workbench annotation post', source.includes('WORKBENCH_ANNOTATION_URL'))
check('workbench thumb', source.includes('WORKBENCH_THUMB_URL'))
check('workbench annotator', source.includes('dsh-dh-wb-annotator'))
check('workbench pin', source.includes('dsh-dh-wb-pin'))
check('workbench official preview', source.includes('sidebarRight') && source.includes('sessionFileAddress'))
check('workbench annotation i18n', source.includes("'workbench.annotationPlaceholder'"))
check('canvas component', source.includes('function CanvasView'))
check('canvas url', source.includes("const WORKBENCH_CANVAS_URL = '/design-hub/canvas'"))
check('canvas plane', source.includes('dsh-dh-canvas-plane'))
check('canvas mode', source.includes("'workbench.canvas'"))
check('canvas actions', source.includes('canvas.addAll') && source.includes('canvas.autoLayout'))
check('canvas node', source.includes('dsh-dh-canvas-node'))
check('canvas frame edit', source.includes('startFrameResize') && source.includes('beginFrameRename'))
check('canvas marquee', source.includes('startMarquee') && source.includes('dsh-dh-canvas-marquee'))
check('canvas multi select', source.includes('selectedNodeIds') && source.includes('deleteSelection'))
check('canvas export png', source.includes('exportImage') && source.includes("canvas.toBlob"))
check('canvas export html', source.includes('exportHtml') && source.includes('doctype html'))
check('canvas diagram layouts', source.includes("'canvas.diagramArchitecture'") && source.includes("'canvas.diagramForce'") && source.includes("'canvas.diagramTree'"))
check('canvas diagram select', source.includes("diagram === 'architecture'") && source.includes("diagram.indexOf('group-')"))
check('canvas domain nodes', source.includes('is-generic') && source.includes('dsh-dh-canvas-generic'))
check('canvas catalog graph', source.includes('buildCatalogGraph') && source.includes("action: 'buildCatalog'"))
check('canvas inspector', source.includes('dsh-dh-canvas-inspector') && source.includes('patchNode'))
check('canvas semantic edges', source.includes('CANVAS_EDGE_KINDS') && source.includes('dsh-dh-canvas-edgehit'))
check('canvas edge inspector', source.includes('patchEdge') && source.includes('canvas.deleteEdge'))
check('graphic print badge', source.includes("artifact.print && artifact.print.formatId"))
check('graphic print detail', source.includes("detailArtifact.print && detailArtifact.print.formatId"))
check('model3d badge', source.includes("artifact.model3d && artifact.model3d.format"))
check('model3d detail', source.includes("detailArtifact.model3d && detailArtifact.model3d.format"))
check('model viewer', source.includes('function ModelViewer') && source.includes('dsh-dh-modelcanvas'))
check('model geometry route client', source.includes('/design-hub/model/geometry'))
check('video detail player', source.includes("detailArtifact.kind === 'video'") && source.includes('dsh-dh-wb-video'))
check('workbench i18n zh', source.includes("'workbench.emptyTitle': '还没有文稿'"))
check('workbench i18n en', source.includes("'workbench.emptyTitle': 'No artifacts yet'"))
check('workbench internals', source.includes('WorkbenchView: WorkbenchView'))
check('prototype tab', source.includes("'tab.prototype': '原型'") && source.includes("tab === 'prototype'"))
check('prototype preview', source.includes('PrototypeView') && source.includes('/design-hub/prototype/html') && source.includes('sandbox: \'allow-scripts\''))
check('prototype selection', source.includes('design-hub:selection') && source.includes('/design-hub/prototype/selection'))
check('prototype compare', source.includes('dsh-dh-protocompare') && source.includes("prototype.compare") && source.includes('compareTarget'))
check('prototype session', source.includes('currentDesignSessionId') && source.includes('session: sessionId') && source.includes("params.set('session'"))
check('prototype internals', source.includes('PrototypeView: PrototypeView'))
check('asset tab', source.includes("'tab.assets': '资产库'") && source.includes("tab === 'assets'"))
check('asset view', source.includes('function AssetLibraryView') && source.includes('/design-hub/assets?') && source.includes('/design-hub/assets/file'))
check('asset detail', source.includes('/design-hub/assets/get') && source.includes('dsh-dh-assetdrawer'))
check('mobile url', source.includes("const MOBILE_URL = '/design-hub/mobile'"))
check('mobile tab', source.includes("'tab.mobile': '移动规范'") && source.includes("id: 'mobile'") && source.includes("tab === 'mobile'"))
check('mobile view', source.includes('function MobileView') && source.includes('dsh-dh-mobilegrid') && source.includes('dsh-dh-mobileplatforms'))
check('mobile view actions', source.includes("MOBILE_URL + '?platformId='") && source.includes("new URLSearchParams({ platformId: activeId, templateId: templateId })"))
check('mobile view internals', source.includes('MobileView: MobileView'))
check('no old four-tab comment', !source.includes('four workspaces'))

console.log('design-hub client: ' + String(checks) + ' checks passed')
