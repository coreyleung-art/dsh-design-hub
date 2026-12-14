/**
 * Canvas board tests: board persistence, nodes referencing artifacts, edges,
 * auto-layout and removal. Run: node tests/canvas.test.mjs
 */
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  addNodes,
  autoLayout,
  boardPath,
  collectBranch,
  connectNodes,
  createBoard,
  latestBoard,
  listBoards,
  readBoard,
  removeEdge,
  removeNode,
  updateEdge,
  validateLinks,
  writeBoard,
} from '../lib/canvas.js'
import { createArtifact, readWorkbench, writeWorkbench } from '../lib/workbench.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const dir = mkdtempSync(join(tmpdir(), 'design-hub-canvas-'))
try {
  writeFileSync(join(dir, 'a.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47]))
  writeFileSync(join(dir, 'b.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47]))
  const read = readWorkbench(dir)
  const first = createArtifact(read.manifest, { title: 'A', paths: ['a.png'], status: 'candidate' }, dir)
  const second = createArtifact(read.manifest, { title: 'B', paths: ['b.png'], parentId: first.artifact.id }, dir)
  writeWorkbench(dir, read.manifest)
  check('artifacts created', first.ok === true && second.ok === true)

  const created = createBoard(dir, { title: 'Board', artifactIds: [first.artifact.id, second.artifact.id] }, read.manifest.artifacts)
  check('board created', created.board.nodes.length === 2)
  check('board id', /^board-[a-z0-9]+$/.test(created.board.id))
  check('board path', boardPath(dir, created.board.id).endsWith(created.board.id + '.json'))
  check('lineage edge', created.board.edges.length === 1 && created.board.edges[0].kind === 'lineage')

  const readBack = readBoard(dir, created.board.id)
  check('board read', readBack.board !== undefined && readBack.board.title === 'Board')
  check('latest board', latestBoard(dir).board.id === created.board.id)
  check('list boards', listBoards(dir).boards.length === 1)

  const laidOut = autoLayout(created.board, read.manifest.artifacts)
  check('auto layout nodes', laidOut.nodes.length === 2)
  check('auto layout grid', laidOut.nodes[0].x === 0 && laidOut.nodes[0].y === 0)
  check('auto layout second x', laidOut.nodes[1].x === 290)
  check('auto layout no frames', laidOut.frames.length === 0)

  const grouped = autoLayout(created.board, read.manifest.artifacts, { groupBy: 'kind' })
  check('group frames', grouped.frames.length === 1)
  check('group frame title', grouped.frames[0].title === 'image')
  check('group node inside frame', grouped.nodes[0].x > grouped.frames[0].x)
  const tagged = autoLayout(created.board, read.manifest.artifacts, { groupBy: 'tag' })
  check('tag grouping', tagged.frames.length === 1 && tagged.frames[0].title === 'Untagged')

  const architecture = autoLayout(created.board, read.manifest.artifacts, { layout: 'architecture' })
  check('architecture layout', architecture.nodes.some((node) => node.y === 240) && architecture.nodes.some((node) => node.y === 0))
  const force = autoLayout(created.board, read.manifest.artifacts, { layout: 'force' })
  check('force layout finite', force.nodes.every((node) => Number.isFinite(node.x) && Number.isFinite(node.y)))
  check('force layout clears frames', force.frames.length === 0)
  const tree = autoLayout(created.board, read.manifest.artifacts, { layout: 'tree' })
  check('tree layout levels', tree.nodes.some((node) => node.y > 0))

  const added = addNodes(created.board, read.manifest.artifacts, [first.artifact.id])
  check('add existing is idempotent', added.nodes.length === 2)
  const third = createArtifact(read.manifest, { title: 'C', paths: ['a.png'] }, dir)
  const withThird = addNodes(created.board, read.manifest.artifacts, [third.artifact.id])
  check('add missing node', withThird.nodes.length === 3)

  const nodeA = created.board.nodes[0]
  const nodeB = created.board.nodes[1]
  const connected = connectNodes(created.board, nodeB.id, nodeA.id, 'manual')
  check('connect', connected.ok === true && connected.board.edges.some((edge) => edge.kind === 'manual'))
  const semantic = connectNodes(withThird, withThird.nodes[2].id, nodeA.id, 'depends-on')
  check('semantic edge', semantic.ok === true && semantic.edge.kind === 'depends-on')
  const updatedEdge = updateEdge(connected.board, connected.edge.id, { kind: 'validates', label: 'review gate' })
  check('update edge', updatedEdge.ok === true && updatedEdge.edge.kind === 'validates' && updatedEdge.edge.label === 'review gate')
  const removedEdge = removeEdge(updatedEdge.board, updatedEdge.edge.id)
  check('remove edge', removedEdge.ok === true && removedEdge.board.edges.every((edge) => edge.id !== updatedEdge.edge.id))
  check('self connect rejected', connectNodes(created.board, nodeA.id, nodeA.id).ok === false)
  check('unknown connect rejected', connectNodes(created.board, 'node-missing', nodeB.id).ok === false)

  const removed = removeNode(connected.board, nodeA.id)
  check('remove node', removed.removed === true && removed.board.nodes.length === 1)
  check('remove edges', removed.board.edges.every((edge) => edge.from !== nodeA.id && edge.to !== nodeA.id))

  const saved = writeBoard(dir, removed.board)
  check('write board', saved.board.nodes.length === 1)
  check('write board path', saved.path.endsWith('.json'))
  const empty = createBoard(dir, { title: 'Empty' }, read.manifest.artifacts)
  check('empty board', empty.board.nodes.length === 0)

  const domain = createBoard(dir, {
    title: 'Domain',
    nodes: [
      { id: 'sys-a', kind: 'system', refId: 'antd', label: 'Ant Design' },
      { id: 'eng-a', kind: 'engine', refId: 'figma', label: 'Figma' },
    ],
    edges: [{ from: 'sys-a', to: 'eng-a' }],
  }, read.manifest.artifacts)
  check('domain nodes', domain.board.nodes.length === 2)
  check('domain kinds', domain.board.nodes.some((node) => node.kind === 'system') && domain.board.nodes.some((node) => node.kind === 'engine'))
  check('domain edge', domain.board.edges.length === 1)
  const branchBoard = {
    id: 'board-branch',
    nodes: [
      { id: 'a', artifactId: 'art-a', x: 0, y: 0 },
      { id: 'b', artifactId: 'art-b', x: 300, y: 0 },
      { id: 'c', artifactId: 'art-c', x: 600, y: 0 },
    ],
    edges: [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }],
  }
  const branch = collectBranch(branchBoard, 'c')
  check('branch ancestors', branch.ok === true && branch.nodeIds.includes('a') && branch.artifactIds.length === 3)
  check('branch validate', validateLinks(branchBoard, []).ok === true)
  check('branch dangling', validateLinks({ ...branchBoard, edges: [{ from: 'a', to: 'nope' }] }, []).ok === false)
} finally {
  rmSync(dir, { recursive: true, force: true })
}

console.log('design-hub canvas: ' + String(checks) + ' checks passed')
