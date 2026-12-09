import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { isAbsolute, join, resolve } from 'node:path'
import { writeDirectionsBoard } from './direction-board.js'

export const GATE_VERSION = 1

function root(projectDir) { return resolve(typeof projectDir === 'string' && projectDir.trim() !== '' ? projectDir : process.cwd()) }
function file(projectDir) { return join(root(projectDir), '.design-hub', 'gate.json') }
function now() { return new Date().toISOString() }
function emptyGate() { return { version: GATE_VERSION, updatedAt: '', brief: null, directions: [], selectedDirection: null, qa: null } }

function readRaw(projectDir) {
  const path = file(projectDir)
  if (existsSync(path) !== true) return emptyGate()
  try {
    const value = JSON.parse(readFileSync(path, 'utf8'))
    return value !== null && typeof value === 'object' ? { ...emptyGate(), ...value } : emptyGate()
  } catch { return emptyGate() }
}

function writeRaw(projectDir, gate) {
  gate.version = GATE_VERSION
  gate.updatedAt = now()
  const path = file(projectDir)
  mkdirSync(join(path, '..'), { recursive: true })
  writeFileSync(path, JSON.stringify(gate, null, 2) + '\n', 'utf8')
  return gate
}

function statusOf(gate) {
  const blockers = []
  if (gate.brief === null) blockers.push('缺少设计简报')
  else {
    if (typeof gate.brief.goal !== 'string' || gate.brief.goal.trim() === '') blockers.push('简报缺少目标')
    if (typeof gate.brief.user !== 'string' || gate.brief.user.trim() === '') blockers.push('简报缺少用户/场景')
  }
  const needsDirections = gate.brief !== null && gate.brief.visualTarget !== true
  if (needsDirections) {
    if (gate.directions.length !== 3) blockers.push('需要恰好 3 个方向，当前 ' + gate.directions.length)
    if (gate.selectedDirection === null || gate.selectedDirection === undefined) blockers.push('还没有选定方向')
  }
  if (gate.qa === null || gate.qa.verdict !== 'pass') blockers.push('QA 尚未通过')
  return {
    ready: blockers.length === 0,
    blockers,
    briefReady: gate.brief !== null,
    directionsReady: needsDirections ? gate.directions.length === 3 : true,
    selected: gate.selectedDirection,
    qa: gate.qa === null ? null : { verdict: gate.qa.verdict, at: gate.qa.at },
  }
}

export function getGate(projectDir) {
  const gate = readRaw(projectDir)
  return { ok: true, gate, status: statusOf(gate) }
}

export function saveBrief(projectDir, input = {}) {
  const gate = readRaw(projectDir)
  const goal = String(input.goal || (gate.brief === null ? '' : gate.brief.goal) || '').trim()
  const user = String(input.user || (gate.brief === null ? '' : gate.brief.user) || '').trim()
  if (goal === '' || user === '') return { ok: false, error: '简报至少需要 goal 和 user。' }
  gate.brief = {
    goal,
    user,
    constraints: String(input.constraints || '').trim(),
    visualTarget: input.visualTarget === true,
    updatedAt: now(),
  }
  if (gate.directions.length > 0) gate.directionsBoard = writeDirectionsBoard(projectDir, gate)
  writeRaw(projectDir, gate)
  return { ok: true, gate, status: statusOf(gate) }
}

export function saveDirections(projectDir, input = {}) {
  const gate = readRaw(projectDir)
  const raw = Array.isArray(input.directions) ? input.directions : []
  if (raw.length !== 3) return { ok: false, error: '需要恰好 3 个差异化方向。' }
  const directions = raw.map((entry, index) => ({
    id: String(entry.id || ('direction-' + (index + 1))),
    title: String(entry.title || ('Direction ' + (index + 1))).slice(0, 120),
    positioning: String(entry.positioning || '').slice(0, 300),
    visual: String(entry.visual || '').slice(0, 300),
    result: String(entry.result || '').slice(0, 300),
    notDoing: String(entry.notDoing || '').slice(0, 300),
  }))
  for (const direction of directions) if (direction.positioning === '') return { ok: false, error: '每个方向都需要 positioning。' }
  gate.directions = directions
  const selected = Number(input.selectedDirection)
  gate.selectedDirection = Number.isInteger(selected) && selected >= 0 && selected < 3 ? selected : null
  gate.directionsBoard = writeDirectionsBoard(projectDir, gate)
  writeRaw(projectDir, gate)
  return { ok: true, gate, status: statusOf(gate) }
}

export function selectDirection(projectDir, index) {
  const gate = readRaw(projectDir)
  const selected = Number(index)
  if (!Number.isInteger(selected) || selected < 0 || selected >= gate.directions.length) return { ok: false, error: '方向索引无效：' + String(index) }
  gate.selectedDirection = selected
  gate.directionsBoard = writeDirectionsBoard(projectDir, gate)
  writeRaw(projectDir, gate)
  return { ok: true, gate, status: statusOf(gate) }
}

export function saveQa(projectDir, input = {}) {
  const gate = readRaw(projectDir)
  const checks = Array.isArray(input.checks) ? input.checks.map((check, index) => ({
    id: String(check.id || ('check-' + (index + 1))),
    status: check.status === 'pass' ? 'pass' : 'fail',
    note: String(check.note || '').slice(0, 300),
  })) : []
  if (checks.length === 0) return { ok: false, error: 'QA 至少需要一项检查。' }
  const evidence = Array.isArray(input.evidence) ? input.evidence.map((entry) => String(entry).slice(0, 500)).filter(Boolean) : []
  const usableEvidence = evidence.filter((entry) => {
    if (/^https?:\/\//i.test(entry)) return true
    const candidate = isAbsolute(entry) ? entry : join(root(projectDir), entry)
    return existsSync(candidate)
  })
  const passed = checks.every((check) => check.status === 'pass') && usableEvidence.length > 0
  gate.qa = {
    verdict: passed ? 'pass' : 'blocked',
    checks,
    evidence,
    invalidEvidence: evidence.filter((entry) => !usableEvidence.includes(entry)),
    summary: String(input.summary || '').slice(0, 1000),
    at: now(),
  }
  writeRaw(projectDir, gate)
  return { ok: true, gate, status: statusOf(gate) }
}

export function renderGate(value) {
  if (value === null || value === undefined || value.ok !== true) return '设计闸门操作失败：' + String(value?.error ?? '未知错误')
  const gate = value.gate
  const status = value.status
  const lines = ['# Design Gate', '']
  lines.push('- 状态：**' + (status.ready ? 'ready' : 'blocked') + '**')
  lines.push('- 简报：' + (gate.brief === null ? '未填写' : gate.brief.goal + ' · ' + gate.brief.user))
  lines.push('- 方向：' + gate.directions.length + '/3 · 选中：' + (status.selected === null || status.selected === undefined ? '未选' : 'Direction ' + (status.selected + 1)))
  lines.push('- QA：' + (gate.qa === null ? '未执行' : gate.qa.verdict))
  if (gate.directionsBoard !== null && gate.directionsBoard !== undefined) lines.push('- 方向图：`' + gate.directionsBoard.relativePath + '`')
  if (status.blockers.length > 0) {
    lines.push('', '## Blockers')
    for (const blocker of status.blockers) lines.push('- ' + blocker)
  }
  if (gate.directions.length > 0) {
    lines.push('', '## Directions')
    gate.directions.forEach((direction, index) => lines.push('- ' + (index + 1) + '. ' + direction.title + ' · ' + direction.positioning))
  }
  return lines.join('\n')
}
