/**
 * Artifact Canvas — boards that reference workbench Artifacts by id.
 *
 * A board never copies files. It stores node positions/edges/viewport in
 * <workspace>/.design-hub/workbench/canvases/<boardId>.json, so the canvas is a
 * spatial view over the same manifest rather than a second source of truth.
 */
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

export const CANVAS_VERSION = 1
export const CANVAS_RELATIVE = '.design-hub/workbench/canvases'
export const CANVAS_NODE_WIDTH = 240
export const CANVAS_NODE_HEIGHT = 190
export const CANVAS_GAP_X = 290
export const CANVAS_GAP_Y = 240
export const CANVAS_COLUMNS = 4
export const CANVAS_NODE_KINDS = ['artifact', 'system', 'engine', 'run', 'token', 'component', 'note']
export const CANVAS_EDGE_KINDS = ['manual', 'lineage', 'depends-on', 'contains', 'derived-from', 'validates', 'uses']

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function text(value, max = 300) {
  return typeof value === 'string' ? value.slice(0, max) : ''
}

function number(value, fallback) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function normalizeProjectDir(projectDir) {
  return resolve(typeof projectDir === 'string' && projectDir.trim() !== '' ? projectDir : process.cwd())
}

export function canvasDir(projectDir) {
  return join(normalizeProjectDir(projectDir), '.design-hub', 'workbench', 'canvases')
}

export function boardPath(projectDir, id) {
  const safe = /^board-[a-z0-9-]{1,64}$/.test(String(id || '')) ? String(id) : 'board-invalid'
  return join(canvasDir(projectDir), safe + '.json')
}

export function emptyBoard(title = 'Design board') {
  return {
    version: CANVAS_VERSION,
    id: 'board-' + randomUUID().slice(0, 8),
    title: text(title, 120) || 'Design board',
    nodes: [],
    edges: [],
    frames: [],
    viewport: { x: 0, y: 0, zoom: 1 },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
}

export function normalizeBoard(raw) {
  if (!isObject(raw)) return emptyBoard()
  const board = emptyBoard(text(raw.title, 120))
  if (typeof raw.id === 'string' && /^board-[a-z0-9-]{1,64}$/.test(raw.id)) board.id = raw.id
  board.createdAt = text(raw.createdAt, 40) || board.createdAt
  board.updatedAt = text(raw.updatedAt, 40) || board.updatedAt
  board.nodes = (Array.isArray(raw.nodes) ? raw.nodes : []).filter(isObject).slice(0, 500).map((node) => {
    const artifactId = typeof node.artifactId === 'string' ? node.artifactId.slice(0, 80) : ''
    const kind = CANVAS_NODE_KINDS.includes(node.kind) ? node.kind : (artifactId !== '' ? 'artifact' : 'note')
    return {
      id: typeof node.id === 'string' && node.id !== '' ? node.id.slice(0, 80) : 'node-' + randomUUID().slice(0, 8),
      kind: kind,
      artifactId: artifactId,
      refId: typeof node.refId === 'string' ? node.refId.slice(0, 120) : '',
      label: text(node.label, 160),
      x: number(node.x, 0),
      y: number(node.y, 0),
      w: Math.max(120, Math.min(640, number(node.w, CANVAS_NODE_WIDTH))),
      h: Math.max(90, Math.min(520, number(node.h, CANVAS_NODE_HEIGHT))),
    }
  }).filter((node) => node.artifactId !== '' || node.label !== '' || node.refId !== '')
  board.edges = (Array.isArray(raw.edges) ? raw.edges : []).filter(isObject).slice(0, 1000).map((edge) => ({
    id: typeof edge.id === 'string' && edge.id !== '' ? edge.id.slice(0, 80) : 'edge-' + randomUUID().slice(0, 8),
    from: typeof edge.from === 'string' ? edge.from.slice(0, 80) : '',
    to: typeof edge.to === 'string' ? edge.to.slice(0, 80) : '',
    kind: CANVAS_EDGE_KINDS.includes(edge.kind) ? edge.kind : 'manual',
    label: text(edge.label, 120),
  })).filter((edge) => edge.from !== '' && edge.to !== '' && edge.from !== edge.to)
  board.frames = (Array.isArray(raw.frames) ? raw.frames : []).filter(isObject).slice(0, 40).map((frame) => ({
    id: typeof frame.id === 'string' && frame.id !== '' ? frame.id.slice(0, 80) : 'frame-' + randomUUID().slice(0, 8),
    title: text(frame.title, 120) || 'Group',
    x: number(frame.x, 0),
    y: number(frame.y, 0),
    w: Math.max(240, Math.min(4000, number(frame.w, 1200))),
    h: Math.max(160, Math.min(4000, number(frame.h, 260))),
  }))
  const viewport = isObject(raw.viewport) ? raw.viewport : {}
  board.viewport = {
    x: number(viewport.x, 0),
    y: number(viewport.y, 0),
    zoom: Math.max(0.25, Math.min(2.5, number(viewport.zoom, 1))),
  }
  return board
}

export function readBoard(projectDir, id) {
  const path = boardPath(projectDir, id)
  try {
    const parsed = JSON.parse(readFileSync(path, 'utf8'))
    return { exists: true, path, board: normalizeBoard(parsed) }
  } catch (error) {
    if (error !== null && error !== undefined && error.code === 'ENOENT') return { exists: false, path, board: undefined }
    return { exists: false, path, board: undefined, error: String(error && error.message ? error.message : error) }
  }
}

export function writeBoard(projectDir, board) {
  const normalized = normalizeBoard(board)
  normalized.updatedAt = new Date().toISOString()
  const path = boardPath(projectDir, normalized.id)
  mkdirSync(dirname(path), { recursive: true })
  const temp = path + '.tmp-' + String(process.pid)
  writeFileSync(temp, JSON.stringify(normalized, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 })
  renameSync(temp, path)
  return { path, board: normalized }
}

export function listBoards(projectDir) {
  const dir = canvasDir(projectDir)
  let names = []
  try {
    names = readdirSync(dir).filter((name) => /^board-[a-z0-9-]{1,64}\.json$/.test(name))
  } catch (error) {
    if (error !== null && error !== undefined && error.code === 'ENOENT') return { boards: [] }
    return { boards: [], error: String(error && error.message ? error.message : error) }
  }
  const boards = []
  for (const name of names) {
    const read = readBoard(projectDir, name.slice(0, -5))
    if (read.board !== undefined) boards.push(read.board)
  }
  boards.sort((left, right) => String(right.updatedAt).localeCompare(String(left.updatedAt)))
  return { boards }
}

export function latestBoard(projectDir) {
  const listed = listBoards(projectDir)
  return { boards: listed.boards, board: listed.boards[0], error: listed.error }
}

function artifactMap(artifacts) {
  const map = new Map()
  for (const artifact of Array.isArray(artifacts) ? artifacts : []) {
    if (isObject(artifact) && typeof artifact.id === 'string') map.set(artifact.id, artifact)
  }
  return map
}

export function addNodes(board, artifacts, artifactIds) {
  const normalized = normalizeBoard(board)
  const map = artifactMap(artifacts)
  const existing = new Set(normalized.nodes.map((node) => node.artifactId))
  const ids = Array.isArray(artifactIds) ? artifactIds.filter((id) => typeof id === 'string') : []
  let column = normalized.nodes.length
  for (const id of ids) {
    if (existing.has(id) || !map.has(id)) continue
    const artifact = map.get(id)
    normalized.nodes.push({
      id: 'node-' + randomUUID().slice(0, 8),
      kind: 'artifact',
      artifactId: id,
      refId: '',
      label: '',
      x: (column % CANVAS_COLUMNS) * CANVAS_GAP_X,
      y: Math.floor(column / CANVAS_COLUMNS) * CANVAS_GAP_Y,
      w: CANVAS_NODE_WIDTH,
      h: CANVAS_NODE_HEIGHT,
    })
    existing.add(id)
    column += 1
  }
  const byArtifact = new Map()
  for (const node of normalized.nodes) {
    const artifact = map.get(node.artifactId)
    if (artifact !== undefined && typeof artifact.parentId === 'string' && artifact.parentId !== '') {
      const parentNode = normalized.nodes.find((entry) => entry.artifactId === artifact.parentId)
      if (parentNode !== undefined) byArtifact.set(node.id, parentNode)
    }
  }
  const edgeKeys = new Set(normalized.edges.map((edge) => edge.from + '\n' + edge.to))
  for (const [nodeId, parentNode] of byArtifact) {
    const key = parentNode.id + '\n' + nodeId
    if (edgeKeys.has(key)) continue
    normalized.edges.push({
      id: 'edge-' + randomUUID().slice(0, 8),
      from: parentNode.id,
      to: nodeId,
      kind: 'lineage',
    })
    edgeKeys.add(key)
  }
  return normalized
}

export function removeNode(board, nodeId) {
  const normalized = normalizeBoard(board)
  const before = normalized.nodes.length
  normalized.nodes = normalized.nodes.filter((node) => node.id !== nodeId)
  normalized.edges = normalized.edges.filter((edge) => edge.from !== nodeId && edge.to !== nodeId)
  return { board: normalized, removed: normalized.nodes.length !== before }
}

export function connectNodes(board, from, to, kind = 'manual') {
  const normalized = normalizeBoard(board)
  if (!normalized.nodes.some((node) => node.id === from) || !normalized.nodes.some((node) => node.id === to)) {
    return { ok: false, error: 'from/to 必须是画布上已有的节点 id。', board: normalized }
  }
  if (from === to) return { ok: false, error: '不能连接节点自身。', board: normalized }
  if (normalized.edges.some((edge) => edge.from === from && edge.to === to)) {
    return { ok: true, board: normalized, edge: normalized.edges.find((edge) => edge.from === from && edge.to === to) }
  }
  const edge = {
    id: 'edge-' + randomUUID().slice(0, 8),
    from,
    to,
    kind: CANVAS_EDGE_KINDS.includes(kind) ? kind : 'manual',
    label: '',
  }
  normalized.edges.push(edge)
  return { ok: true, board: normalized, edge }
}

export function updateEdge(board, edgeId, patch) {
  const normalized = normalizeBoard(board)
  const edge = normalized.edges.find((entry) => entry.id === edgeId)
  if (edge === undefined) return { ok: false, error: '未知边：' + edgeId, board: normalized }
  if (isObject(patch)) {
    if (CANVAS_EDGE_KINDS.includes(patch.kind)) edge.kind = patch.kind
    if (typeof patch.label === 'string') edge.label = text(patch.label, 120)
  }
  return { ok: true, board: normalized, edge }
}

export function removeEdge(board, edgeId) {
  const normalized = normalizeBoard(board)
  const before = normalized.edges.length
  normalized.edges = normalized.edges.filter((edge) => edge.id !== edgeId)
  return { ok: normalized.edges.length !== before, board: normalized }
}

export function autoLayout(board, artifacts, options = {}) {
  const normalized = normalizeBoard(board)
  const map = artifactMap(artifacts)
  const nodes = normalized.nodes.filter((node) => map.has(node.artifactId))
  const missing = []
  for (const [id] of map) {
    if (!nodes.some((node) => node.artifactId === id)) missing.push(id)
  }
  if (missing.length > 0) {
    const withNodes = addNodes(normalized, artifacts, missing)
    normalized.nodes = withNodes.nodes
    normalized.edges = withNodes.edges
  }
  normalized.nodes.sort((left, right) => {
    const leftArtifact = map.get(left.artifactId)
    const rightArtifact = map.get(right.artifactId)
    return String(leftArtifact?.createdAt || '').localeCompare(String(rightArtifact?.createdAt || '')) || left.id.localeCompare(right.id)
  })
  normalized.nodes.forEach((node) => {
    node.w = CANVAS_NODE_WIDTH
    node.h = CANVAS_NODE_HEIGHT
  })

  const layout = options.layout
  if (layout === 'architecture' || layout === 'tree') {
    normalized.frames = []
    normalized.nodes = levelLayout(normalized.nodes, normalized.edges, map, layout)
    normalized.viewport = { x: 0, y: 0, zoom: 1 }
    return normalized
  }
  if (layout === 'force') {
    normalized.frames = []
    normalized.nodes = forceLayout(normalized.nodes, normalized.edges, map)
    normalized.viewport = { x: 0, y: 0, zoom: 1 }
    return normalized
  }

  const groupBy = options.groupBy === 'run' || options.groupBy === 'tag' || options.groupBy === 'kind' ? options.groupBy : ''
  if (groupBy === '') {
    normalized.frames = []
    normalized.nodes.forEach((node, index) => {
      node.x = (index % CANVAS_COLUMNS) * CANVAS_GAP_X
      node.y = Math.floor(index / CANVAS_COLUMNS) * CANVAS_GAP_Y
    })
    normalized.viewport = { x: 0, y: 0, zoom: 1 }
    return normalized
  }

  const groups = new Map()
  for (const node of normalized.nodes) {
    const artifact = map.get(node.artifactId)
    let key = 'other'
    if (groupBy === 'run') key = typeof artifact?.runId === 'string' && artifact.runId !== '' ? artifact.runId : 'No run'
    if (groupBy === 'tag') key = Array.isArray(artifact?.tags) && artifact.tags.length > 0 ? String(artifact.tags[0]) : 'Untagged'
    if (groupBy === 'kind') key = typeof artifact?.kind === 'string' && artifact.kind !== '' ? artifact.kind : 'other'
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(node)
  }

  const frameWidth = 24 * 2 + (CANVAS_COLUMNS - 1) * CANVAS_GAP_X + CANVAS_NODE_WIDTH
  const frameGap = 80
  const frameHeader = 42
  const framePad = 24
  const ordered = Array.from(groups.entries()).sort((left, right) => {
    const leftTime = map.get(left[1][0].artifactId)?.createdAt || ''
    const rightTime = map.get(right[1][0].artifactId)?.createdAt || ''
    return String(leftTime).localeCompare(String(rightTime)) || left[0].localeCompare(right[0])
  })
  normalized.frames = []
  let rowY = 0
  let column = 0
  let rowHeight = 0
  for (const [title, groupNodes] of ordered) {
    const rows = Math.ceil(groupNodes.length / CANVAS_COLUMNS)
    const frameHeight = frameHeader + rows * CANVAS_GAP_Y + framePad
    const frame = {
      id: 'frame-' + randomUUID().slice(0, 8),
      title: title,
      x: column * (frameWidth + frameGap),
      y: rowY,
      w: frameWidth,
      h: frameHeight,
    }
    normalized.frames.push(frame)
    groupNodes.forEach((node, index) => {
      node.x = frame.x + framePad + (index % CANVAS_COLUMNS) * CANVAS_GAP_X
      node.y = frame.y + frameHeader + Math.floor(index / CANVAS_COLUMNS) * CANVAS_GAP_Y
    })
    rowHeight = Math.max(rowHeight, frameHeight)
    column += 1
    if (column === 2) {
      column = 0
      rowY += rowHeight + frameGap
      rowHeight = 0
    }
  }
  normalized.viewport = { x: 0, y: 0, zoom: 1 }
  return normalized
}

function levelLayout(nodes, edges, map, mode) {
  const nodeMap = new Map(nodes.map((node) => [node.id, node]))
  const adjacency = new Map(nodes.map((node) => [node.id, []]))
  const parents = new Map()
  const indegree = new Map(nodes.map((node) => [node.id, 0]))
  const seenEdges = new Set()
  for (const edge of Array.isArray(edges) ? edges : []) {
    if (!nodeMap.has(edge.from) || !nodeMap.has(edge.to)) continue
    const key = edge.from + '\n' + edge.to
    if (seenEdges.has(key)) continue
    seenEdges.add(key)
    if (mode === 'tree') {
      if (!parents.has(edge.to) && edge.from !== edge.to) {
        parents.set(edge.to, edge.from)
        adjacency.get(edge.from).push(edge.to)
      }
    } else {
      adjacency.get(edge.from).push(edge.to)
      indegree.set(edge.to, (indegree.get(edge.to) || 0) + 1)
    }
  }
  if (mode === 'tree') {
    for (const node of nodes) {
      const artifact = map.get(node.artifactId)
      const parentId = artifact && typeof artifact.parentId === 'string' ? artifact.parentId : ''
      if (parentId === '' || parentId === node.id || !nodeMap.has(parentId) || parents.has(node.id)) continue
      parents.set(node.id, parentId)
      adjacency.get(parentId).push(node.id)
    }
  }
  const roots = nodes.filter((node) => mode === 'tree' ? !parents.has(node.id) : (indegree.get(node.id) || 0) === 0)
  const queue = (roots.length > 0 ? roots : nodes.slice(0, 1)).map((node) => ({ id: node.id, level: 0 }))
  const levels = new Map()
  while (queue.length > 0) {
    const entry = queue.shift()
    const previous = levels.get(entry.id)
    if (previous !== undefined && previous <= entry.level) continue
    levels.set(entry.id, entry.level)
    for (const child of adjacency.get(entry.id) || []) queue.push({ id: child, level: entry.level + 1 })
  }
  let maxLevel = levels.size === 0 ? 0 : Math.max.apply(null, Array.from(levels.values()))
  for (const node of nodes) {
    if (!levels.has(node.id)) {
      maxLevel += 1
      levels.set(node.id, maxLevel)
    }
  }
  const rows = new Map()
  for (const node of nodes) {
    const level = levels.get(node.id) || 0
    if (!rows.has(level)) rows.set(level, [])
    rows.get(level).push(node)
  }
  for (const row of rows.values()) {
    row.sort((left, right) => {
      const leftArtifact = map.get(left.artifactId)
      const rightArtifact = map.get(right.artifactId)
      return String(leftArtifact?.createdAt || '').localeCompare(String(rightArtifact?.createdAt || '')) || left.id.localeCompare(right.id)
    })
    row.forEach((node, index) => {
      node.x = Math.round((index - (row.length - 1) / 2) * CANVAS_GAP_X)
      node.y = Math.round((levels.get(node.id) || 0) * CANVAS_GAP_Y)
    })
  }
  return nodes
}

function forceLayout(nodes, edges, map) {
  const list = nodes.slice().sort((left, right) => {
    const leftArtifact = map.get(left.artifactId)
    const rightArtifact = map.get(right.artifactId)
    return String(leftArtifact?.createdAt || '').localeCompare(String(rightArtifact?.createdAt || '')) || left.id.localeCompare(right.id)
  })
  if (list.length === 0) return list
  const positions = new Map(list.map((node, index) => [node.id, {
    x: (index % CANVAS_COLUMNS) * CANVAS_GAP_X,
    y: Math.floor(index / CANVAS_COLUMNS) * CANVAS_GAP_Y,
    vx: 0,
    vy: 0,
  }]))
  const byId = new Map(list.map((node) => [node.id, node]))
  const links = (Array.isArray(edges) ? edges : []).filter((edge) => byId.has(edge.from) && byId.has(edge.to))
  const iterations = list.length > 60 ? 60 : 100
  for (let step = 0; step < iterations; step += 1) {
    const forces = new Map(list.map((node) => [node.id, { x: 0, y: 0 }]))
    for (let left = 0; left < list.length; left += 1) {
      for (let right = left + 1; right < list.length; right += 1) {
        const a = positions.get(list[left].id)
        const b = positions.get(list[right].id)
        let dx = b.x - a.x
        let dy = b.y - a.y
        let distance = Math.sqrt(dx * dx + dy * dy)
        if (distance < 1) {
          dx = 1
          dy = (right + 1) * 0.01
          distance = 1
        }
        const force = 9000 / (distance * distance)
        const fx = (dx / distance) * force
        const fy = (dy / distance) * force
        forces.get(list[left].id).x -= fx
        forces.get(list[left].id).y -= fy
        forces.get(list[right].id).x += fx
        forces.get(list[right].id).y += fy
      }
    }
    for (const edge of links) {
      const a = positions.get(edge.from)
      const b = positions.get(edge.to)
      const dx = b.x - a.x
      const dy = b.y - a.y
      const distance = Math.max(1, Math.sqrt(dx * dx + dy * dy))
      const force = (distance - CANVAS_GAP_X) * 0.012
      const fx = (dx / distance) * force
      const fy = (dy / distance) * force
      forces.get(edge.from).x += fx
      forces.get(edge.from).y += fy
      forces.get(edge.to).x -= fx
      forces.get(edge.to).y -= fy
    }
    for (const node of list) {
      const position = positions.get(node.id)
      const force = forces.get(node.id)
      position.vx = (position.vx + force.x - position.x * 0.0015) * 0.82
      position.vy = (position.vy + force.y - position.y * 0.0015) * 0.82
      position.x += Math.max(-60, Math.min(60, position.vx))
      position.y += Math.max(-60, Math.min(60, position.vy))
    }
  }
  const minX = Math.min.apply(null, list.map((node) => positions.get(node.id).x))
  const minY = Math.min.apply(null, list.map((node) => positions.get(node.id).y))
  list.forEach((node) => {
    const position = positions.get(node.id)
    node.x = Math.round(position.x - minX)
    node.y = Math.round(position.y - minY)
  })
  return list
}

export function createBoard(projectDir, input, artifacts) {
  const board = emptyBoard(input?.title)
  const source = Array.isArray(input?.artifactIds) ? input.artifactIds : []
  const base = source.length === 0 ? board : addNodes(board, artifacts, source)
  const extra = normalizeBoard(Object.assign({}, base, {
    nodes: Array.isArray(input?.nodes) ? input.nodes : [],
    edges: Array.isArray(input?.edges) ? input.edges : [],
  }))
  const merged = Object.assign({}, base, {
    nodes: base.nodes.concat(extra.nodes),
    edges: base.edges.concat(extra.edges),
  })
  return writeBoard(projectDir, merged)
}

export function validateLinks(board, artifacts = []) {
  const normalized = normalizeBoard(board)
  const nodeIds = new Set(normalized.nodes.map((node) => node.id))
  const artifactIds = new Set((Array.isArray(artifacts) ? artifacts : []).map((artifact) => artifact.id))
  const errors = []
  const warnings = []
  const seen = new Set()
  for (const node of normalized.nodes) {
    if (seen.has(node.id)) errors.push({ kind: 'duplicate-node', id: node.id })
    seen.add(node.id)
    if (node.artifactId !== '' && !node.artifactId.startsWith('asset:') && artifactIds.size > 0 && !artifactIds.has(node.artifactId)) {
      warnings.push({ kind: 'missing-artifact', nodeId: node.id, artifactId: node.artifactId })
    }
  }
  for (const edge of normalized.edges) {
    if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to)) errors.push({ kind: 'dangling-edge', edgeId: edge.id, from: edge.from, to: edge.to })
    if (edge.from === edge.to) warnings.push({ kind: 'self-edge', edgeId: edge.id, nodeId: edge.from })
  }
  return { ok: errors.length === 0, errors, warnings, nodes: normalized.nodes.length, edges: normalized.edges.length }
}

export function collectBranch(board, nodeId) {
  const normalized = normalizeBoard(board)
  const nodes = new Map(normalized.nodes.map((node) => [node.id, node]))
  if (!nodes.has(String(nodeId || ''))) return { ok: false, error: '未知节点：' + String(nodeId || '') }
  const ancestors = new Set([String(nodeId)])
  let changed = true
  while (changed) {
    changed = false
    for (const edge of normalized.edges) {
      if (ancestors.has(edge.to) && !ancestors.has(edge.from)) { ancestors.add(edge.from); changed = true }
    }
  }
  const branchNodes = normalized.nodes.filter((node) => ancestors.has(node.id))
  return {
    ok: true,
    nodeIds: branchNodes.map((node) => node.id),
    artifactIds: branchNodes.map((node) => node.artifactId).filter((id) => id !== ''),
    runIds: [...new Set(branchNodes.map((node) => node.refId).filter((id) => id.startsWith('run-'))) ],
    nodes: branchNodes,
  }
}

export function renderBoard(board) {  const normalized = normalizeBoard(board)
  return [
    '# ' + normalized.title,
    '',
    '- id: `' + normalized.id + '`',
    '- nodes: ' + String(normalized.nodes.length),
    '- edges: ' + String(normalized.edges.length),
    '- frames: ' + String(normalized.frames.length),
    '- viewport: ' + String(normalized.viewport.zoom) + '×',
  ].join('\n')
}
