import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { archiveBoardFile, listArchivedBoards, purgeArchivedBoards, restoreArchivedBoard } from '../lib/canvas-archive.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

function board(id, title, nodes) {
  return { version: 1, id, title, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', nodes: Array.from({ length: nodes }, (_, index) => ({ id: 'n' + String(index), artifactId: 'art-' + String(index) })), edges: [], frames: [], viewport: { x: 0, y: 0, zoom: 1 } }
}

const dir = mkdtempSync(join(tmpdir(), 'design-canvas-archive-'))
try {
  const active = join(dir, '.design-hub', 'workbench', 'canvases')
  const archive = join(active, 'archive')
  mkdirSync(active, { recursive: true })
  mkdirSync(archive, { recursive: true })
  writeFileSync(join(active, 'board-aaaa1111.json'), JSON.stringify(board('board-aaaa1111', 'Active', 3)))
  writeFileSync(join(archive, 'board-bbbb2222.json'), JSON.stringify(board('board-bbbb2222', 'Old', 2)))
  const listed = listArchivedBoards(dir)
  check('list archives', listed.ok === true && listed.boards.length === 1 && listed.boards[0].nodeCount === 2)
  const restored = restoreArchivedBoard(dir, 'board-bbbb2222')
  check('restore', restored.ok === true && restored.board.id === 'board-bbbb2222')
  check('restore list empty', listArchivedBoards(dir).boards.length === 0)
  const archived = archiveBoardFile(dir, 'board-bbbb2222')
  check('archive again', archived.ok === true && listArchivedBoards(dir).boards.length === 1)
  const purged = purgeArchivedBoards(dir, { olderThanDays: 0 })
  check('purge', purged.ok === true && purged.removed.includes('board-bbbb2222') && listArchivedBoards(dir).boards.length === 0)
  console.log('design-hub canvas archive: ' + String(checks) + ' checks passed')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
