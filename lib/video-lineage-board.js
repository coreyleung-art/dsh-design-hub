import { basename } from 'node:path'
import { listVideoReportHistory } from './video-report-lineage.js'
import { archiveBoardFile } from './canvas-archive.js'

function reportLabel(report) {
  const summary = report.summary || {}
  const status = report.status ? ' [' + report.status + ']' : ''
  if (report.kind === 'subtitle-qa') {
    return 'QA · ' + String(summary.verdict || '').toUpperCase() + ' · ' + String(summary.score) + '/100 · ' + String((summary.findings || []).length) + ' findings' + status
  }
  if (report.kind === 'batch-preflight') {
    const results = summary.results || []
    const pass = results.filter((entry) => entry.verdict === 'pass').length
    const warn = results.filter((entry) => entry.verdict === 'warn').length
    const fail = results.filter((entry) => entry.verdict === 'fail').length
    return 'Batch · ' + String(summary.score) + '/100 · ' + String(pass) + ' pass / ' + String(warn) + ' warn / ' + String(fail) + ' fail · ' + String((summary.findings || []).length) + ' findings' + status
  }
  return String(report.kind)
}

function findExistingBoard(hub, projectDir, title, rootId) {
  const listed = hub.boards.list(projectDir)
  if (!Array.isArray(listed.boards)) return undefined
  for (const summary of listed.boards) {
    if (summary.title !== title) continue
    const found = hub.boards.get(summary.id, projectDir)
    if (found === undefined || found.board === undefined) continue
    if (found.board.nodes.some((node) => node.artifactId === rootId)) return found.board
  }
  return undefined
}

function ensureEdges(hub, projectDir, board, rootNode, reports) {
  let current = board
  const keys = new Set(current.edges.map((edge) => edge.from + '\n' + edge.to))
  for (const report of reports) {
    const node = current.nodes.find((entry) => entry.artifactId === report.id)
    if (rootNode === undefined || node === undefined) continue
    const key = rootNode.id + '\n' + node.id
    if (keys.has(key)) continue
    const connected = hub.boards.connect(current.id, rootNode.id, node.id, 'validates', projectDir)
    if (connected.ok === true) {
      current = connected.board
      keys.add(key)
    }
  }
  return current
}

function stripMarker(label) {
  return String(label || '').replace(/ · (NEW|CHANGED)$/, '')
}

function syncLabels(hub, projectDir, board, reports, priorLabels, existingIds) {
  let changed = false
  const nodes = board.nodes.map((node) => {
    const report = reports.find((entry) => entry.id === node.artifactId)
    if (report === undefined) return node
    const base = reportLabel(report)
    const was = stripMarker(priorLabels.get(report.id) || '')
    const isNew = existingIds.has(report.id) === false
    const changedReport = isNew === false && was !== '' && was !== base
    const label = base + (isNew ? ' · NEW' : changedReport ? ' · CHANGED' : '')
    if (node.label === label) return node
    changed = true
    return Object.assign({}, node, { label })
  })
  if (!changed) return board
  const saved = hub.boards.save(Object.assign({}, board, { nodes }), projectDir)
  return saved !== undefined && saved.board !== undefined ? saved.board : board
}

function boardVideoTarget(board, artifactMap) {
  for (const node of board.nodes) {
    const artifact = artifactMap.get(node.artifactId)
    if (artifact !== undefined && artifact.kind === 'video' && Array.isArray(artifact.files) && artifact.files[0] && typeof artifact.files[0].path === 'string') {
      return artifact.files[0].path
    }
  }
  return ''
}

export function previewVideoLineageMerge(hub, projectDir, target) {
  if (hub === undefined || hub === null) return { ok: false, error: 'designHub 服务不可用。' }
  const listed = hub.boards.list(projectDir)
  if (!Array.isArray(listed.boards)) return { ok: false, error: '画布列表不可用。' }
  const artifacts = hub.artifacts.list({}, projectDir)
  const artifactMap = new Map((artifacts.ok === true ? artifacts.artifacts : []).map((artifact) => [artifact.id, artifact]))
  const candidates = listed.boards
    .filter((board) => board.title === 'Video review · ' + basename(target) && boardVideoTarget(board, artifactMap) === target)
    .sort((left, right) => (right.nodes.length - left.nodes.length) || (right.edges.length - left.edges.length) || String(right.updatedAt).localeCompare(String(left.updatedAt)))
  if (candidates.length <= 1) return { ok: true, preview: true, main: candidates[0] || null, wouldMerge: [], wouldArchive: [], noop: true }
  return {
    ok: true,
    preview: true,
    main: candidates[0],
    wouldMerge: candidates.slice(1).map((board) => ({ id: board.id, title: board.title, nodes: board.nodes.length, edges: board.edges.length })),
    wouldArchive: candidates.slice(1).map((board) => board.id),
    noop: false,
  }
}

export function mergeVideoLineageBoards(hub, projectDir, target, options = {}) {
  if (hub === undefined || hub === null) return { ok: false, error: 'designHub 服务不可用。' }
  const listed = hub.boards.list(projectDir)
  if (!Array.isArray(listed.boards)) return { ok: false, error: '画布列表不可用。' }
  const artifacts = hub.artifacts.list({}, projectDir)
  const artifactMap = new Map((artifacts.ok === true ? artifacts.artifacts : []).map((artifact) => [artifact.id, artifact]))
  const candidates = listed.boards
    .filter((board) => board.title === 'Video review · ' + basename(target) && boardVideoTarget(board, artifactMap) === target)
    .sort((left, right) => (right.nodes.length - left.nodes.length) || (right.edges.length - left.edges.length) || String(right.updatedAt).localeCompare(String(left.updatedAt)))
  if (candidates.length <= 1) return { ok: true, main: candidates[0], merged: [], archived: [], noop: true }
  const main = candidates[0]
  const others = candidates.slice(1)
  const artifactIds = []
  for (const board of others) {
    for (const node of board.nodes) {
      if (typeof node.artifactId === 'string' && node.artifactId !== '' && artifactIds.includes(node.artifactId) === false) artifactIds.push(node.artifactId)
    }
  }
  let board = main
  const added = hub.boards.addNodes(main.id, artifactIds, projectDir)
  if (added.ok === true) board = added.board
  const nodeByArtifact = new Map(board.nodes.map((node) => [node.artifactId, node]))
  const edgeKeys = new Set(board.edges.map((edge) => edge.from + '\n' + edge.to + '\n' + edge.kind))
  let mergedEdges = 0
  for (const other of others) {
    const otherByArtifact = new Map(other.nodes.map((node) => [node.artifactId, node]))
    for (const edge of other.edges) {
      const fromArtifact = other.nodes.find((node) => node.id === edge.from)?.artifactId
      const toArtifact = other.nodes.find((node) => node.id === edge.to)?.artifactId
      const fromNode = fromArtifact === undefined ? undefined : nodeByArtifact.get(fromArtifact)
      const toNode = toArtifact === undefined ? undefined : nodeByArtifact.get(toArtifact)
      if (fromNode === undefined || toNode === undefined) continue
      const key = fromNode.id + '\n' + toNode.id + '\n' + edge.kind
      if (edgeKeys.has(key)) continue
      const connected = hub.boards.connect(board.id, fromNode.id, toNode.id, edge.kind, projectDir)
      if (connected.ok === true) {
        board = connected.board
        edgeKeys.add(key)
        mergedEdges += 1
      }
    }
    if (otherByArtifact.size === 0) continue
  }
  const archived = []
  const archiveErrors = []
  if (options.archive !== false) {
    for (const other of others) {
      const result = archiveBoardFile(projectDir, other.id)
      if (result.ok === true) archived.push(other.id)
      else archiveErrors.push(result.error)
    }
  }
  return {
    ok: true,
    main: board,
    merged: others.map((other) => other.id),
    mergedEdges,
    archived,
    archiveErrors,
    noop: false,
  }
}

export function buildVideoLineageBoard(hub, projectDir, target, rootArtifactId = '') {
  if (hub === undefined || hub === null) return { ok: false, error: 'designHub 服务不可用。' }
  const history = listVideoReportHistory(hub, projectDir, target)
  if (history.ok !== true) return history
  const listed = hub.artifacts.list({}, projectDir)
  if (listed.ok !== true) return listed
  const root = rootArtifactId !== ''
    ? (listed.artifacts || []).find((artifact) => artifact.id === rootArtifactId)
    : (listed.artifacts || []).find((artifact) => {
      if (artifact.kind !== 'video') return false
      const file = Array.isArray(artifact.files) ? artifact.files[0] : undefined
      return file !== undefined && file.path === target
    })
  if (root === undefined) return { ok: false, error: '找不到源视频 Artifact；请传 rootArtifactId。' }
  const artifactIds = [root.id].concat(history.reports.map((report) => report.id))
  const merged = mergeVideoLineageBoards(hub, projectDir, target)
  if (merged.ok !== true) return merged
  const title = 'Video review · ' + basename(target)
  let board = findExistingBoard(hub, projectDir, title, root.id)
  const reused = board !== undefined
  const priorLabels = new Map((board === undefined ? [] : board.nodes).map((node) => [node.artifactId, node.label]))
  const existingIds = new Set((board === undefined ? [] : board.nodes).map((node) => node.artifactId))
  if (board === undefined) {
    const created = hub.boards.create({ title, artifactIds }, projectDir)
    if (created === undefined || created.board === undefined) return created === undefined ? { ok: false, error: '画布创建失败。' } : created
    board = created.board
  } else {
    const added = hub.boards.addNodes(board.id, artifactIds, projectDir)
    if (added.ok === true) board = added.board
  }
  const rootNode = board.nodes.find((node) => node.artifactId === root.id)
  board = ensureEdges(hub, projectDir, board, rootNode, history.reports)
  board = syncLabels(hub, projectDir, board, history.reports, priorLabels, existingIds)
  return { ok: true, board, root: { id: root.id, title: root.title }, reports: history.reports, reused }
}
