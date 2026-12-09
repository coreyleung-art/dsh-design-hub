import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { listVideoReportHistory, compareVideoReports } from '../lib/video-report-lineage.js'
import { buildVideoLineageBoard, mergeVideoLineageBoards } from '../lib/video-lineage-board.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const dir = mkdtempSync(join(tmpdir(), 'design-video-lineage-'))
try {
  const target = join(dir, 'promo.mp4')
  writeFileSync(target, '')
  const reports = [
    { id: 'report-1', title: 'QA 1', kind: 'doc', tags: ['video', 'subtitle-qa'], createdAt: '2026-01-01T00:00:00Z', files: [{ path: join(dir, 'r1.json') }] },
    { id: 'report-2', title: 'QA 2', kind: 'doc', tags: ['video', 'subtitle-qa'], createdAt: '2026-01-02T00:00:00Z', files: [{ path: join(dir, 'r2.json') }], parentId: 'report-1' },
  ]
  writeFileSync(reports[0].files[0].path, JSON.stringify({ kind: 'subtitle-qa', target, report: { verdict: 'warn', score: 80, summary: { cues: 2, longestLine: 30, maxCps: 12, overlaps: 0 }, findings: [{ ruleId: 'a', where: 'x', actual: '1' }] } }))
  writeFileSync(reports[1].files[0].path, JSON.stringify({ kind: 'subtitle-qa', target, report: { verdict: 'pass', score: 100, summary: { cues: 2, longestLine: 20, maxCps: 8, overlaps: 0 }, findings: [] } }))
  const artifacts = [{ id: 'video-1', title: 'Promo', kind: 'video', tags: ['video'], createdAt: '2026-01-01', files: [{ path: target }] }].concat(reports)
  const boards = []
  const hub = {
    artifacts: { list() { return { ok: true, artifacts } } },
    boards: {
      list() { return { boards } },
      get(id) { return { ok: true, board: boards.find((board) => board.id === id) } },
      create(input) {
        const board = { id: 'board-1', title: input.title, nodes: [], edges: [] }
        boards.push(board)
        for (const id of input.artifactIds) board.nodes.push({ id: 'node-' + id, artifactId: id })
        return { board }
      },
      addNodes(id, artifactIds) {
        const board = boards.find((entry) => entry.id === id)
        for (const artifactId of artifactIds) {
          if (board.nodes.some((node) => node.artifactId === artifactId)) continue
          board.nodes.push({ id: 'node-' + artifactId, artifactId })
        }
        return { ok: true, board }
      },
      connect(id, from, to, kind) {
        const board = boards.find((entry) => entry.id === id)
        if (board.edges.some((edge) => edge.from === from && edge.to === to) === false) board.edges.push({ from, to, kind })
        return { ok: true, board }
      },
      save(board) {
        const index = boards.findIndex((entry) => entry.id === board.id)
        boards[index] = board
        return { board }
      },
    },
  }
  const history = listVideoReportHistory(hub, dir, target)
  check('history', history.ok === true && history.reports.length === 2 && history.reports[1].parentId === 'report-1')
  const compare = compareVideoReports(hub, dir, 'report-1', 'report-2')
  check('compare', compare.ok === true && compare.metrics.some((metric) => metric.key === 'score' && metric.changed))
  const first = buildVideoLineageBoard(hub, dir, target, 'video-1')
  const second = buildVideoLineageBoard(hub, dir, target, 'video-1')
  check('board', first.ok === true && first.board.id === 'board-1' && first.reports.length === 2)
  check('board new markers', first.board.nodes.filter((node) => node.artifactId !== 'video-1').every((node) => node.label.endsWith('NEW')))
  check('board reuse', second.ok === true && second.reused === true && second.board.id === first.board.id)
  check('board incremental', second.board.nodes.length === 3 && second.board.edges.length === 2)
  check('board marker clear', second.board.nodes.filter((node) => node.artifactId !== 'video-1').every((node) => node.label.endsWith('NEW') === false))
  const old = { id: 'board-old', title: 'Video review · promo.mp4', createdAt: '2026-01-01', updatedAt: '2026-01-01', nodes: [{ id: 'old-video', artifactId: 'video-1' }, { id: 'old-report', artifactId: 'report-1' }], edges: [] }
  boards.push(old)
  const merged = mergeVideoLineageBoards(hub, dir, target, { archive: false })
  check('merge keeps full board', merged.ok === true && merged.main.id === 'board-1' && merged.merged.includes('board-old'))
  check('merge nodes', merged.main.nodes.length === 3)
  console.log('design-hub video lineage: ' + String(checks) + ' checks passed')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
