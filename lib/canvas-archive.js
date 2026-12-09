import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'

const BOARD_ID = /^board-[a-z0-9-]{1,64}$/

export function canvasArchiveDir(projectDir) {
  return join(projectDir, '.design-hub', 'workbench', 'canvases', 'archive')
}

function readArchived(projectDir, name) {
  try {
    const path = join(canvasArchiveDir(projectDir), name)
    const board = JSON.parse(readFileSync(path, 'utf8'))
    return { board, path, archivedAt: statSync(path).mtime.toISOString() }
  } catch { return undefined }
}

export function listArchivedBoards(projectDir) {
  const dir = canvasArchiveDir(projectDir)
  let names = []
  try { names = readdirSync(dir).filter((name) => /^board-[a-z0-9-]{1,64}\.json$/.test(name)) } catch { return { ok: true, boards: [] } }
  const boards = names.map((name) => readArchived(projectDir, name)).filter(Boolean).map((entry) => ({
    id: entry.board.id,
    title: entry.board.title,
    nodeCount: Array.isArray(entry.board.nodes) ? entry.board.nodes.length : 0,
    edgeCount: Array.isArray(entry.board.edges) ? entry.board.edges.length : 0,
    createdAt: entry.board.createdAt,
    updatedAt: entry.board.updatedAt,
    archivedAt: entry.archivedAt,
    file: entry.path,
  }))
  boards.sort((left, right) => String(right.archivedAt).localeCompare(String(left.archivedAt)))
  return { ok: true, boards }
}

export function archiveBoardFile(projectDir, id) {
  if (BOARD_ID.test(String(id)) === false) return { ok: false, error: '非法画布 id：' + id }
  const source = join(projectDir, '.design-hub', 'workbench', 'canvases', id + '.json')
  if (existsSync(source) === false) return { ok: false, error: '画布不存在：' + id }
  const dir = canvasArchiveDir(projectDir)
  try { mkdirSync(dir, { recursive: true }) } catch (error) { return { ok: false, error: String(error && error.message ? error.message : error) } }
  const target = join(dir, id + '.json')
  if (existsSync(target)) return { ok: false, error: '归档已存在：' + id }
  try {
    renameSync(source, target)
    return { ok: true, id, path: target }
  } catch (error) {
    return { ok: false, error: String(error && error.message ? error.message : error) }
  }
}

export function restoreArchivedBoard(projectDir, id) {
  if (BOARD_ID.test(String(id)) === false) return { ok: false, error: '非法画布 id：' + id }
  const source = join(canvasArchiveDir(projectDir), id + '.json')
  if (existsSync(source) === false) return { ok: false, error: '归档不存在：' + id }
  const target = join(projectDir, '.design-hub', 'workbench', 'canvases', id + '.json')
  if (existsSync(target)) return { ok: false, error: '活动画布已存在：' + id }
  try {
    renameSync(source, target)
    const board = JSON.parse(readFileSync(target, 'utf8'))
    return { ok: true, board }
  } catch (error) {
    return { ok: false, error: String(error && error.message ? error.message : error) }
  }
}

export function purgeArchivedBoards(projectDir, options = {}) {
  const listed = listArchivedBoards(projectDir)
  if (listed.ok !== true) return listed
  const ids = Array.isArray(options.ids) ? options.ids.filter((id) => typeof id === 'string') : []
  const olderThanDays = Number(options.olderThanDays)
  const maxNodes = Number(options.maxNodes)
  const keepLast = Number(options.keepLast)
  if (ids.length === 0 && Number.isFinite(olderThanDays) === false && Number.isFinite(maxNodes) === false && Number.isFinite(keepLast) === false) {
    return { ok: false, error: '清理至少需要 ids / olderThanDays / maxNodes / keepLast 之一。' }
  }
  const now = Date.now()
  let candidates = listed.boards.slice()
  if (Number.isFinite(keepLast) && keepLast >= 0) candidates = candidates.slice(keepLast)
  const removed = []
  const errors = []
  for (const board of candidates) {
    if (ids.length > 0 && ids.includes(board.id) === false) continue
    if (Number.isFinite(olderThanDays) && now - Date.parse(board.archivedAt) < olderThanDays * 86400000) continue
    if (Number.isFinite(maxNodes) && board.nodeCount > maxNodes) continue
    try {
      unlinkSync(join(canvasArchiveDir(projectDir), board.id + '.json'))
      removed.push(board.id)
    } catch (error) {
      errors.push(board.id + ': ' + String(error && error.message ? error.message : error))
    }
  }
  return { ok: true, removed, errors, kept: listed.boards.length - removed.length }
}
