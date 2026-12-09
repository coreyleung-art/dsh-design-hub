import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { getGate, renderGate, saveBrief, saveDirections, saveQa, selectDirection } from '../lib/gate.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const dir = mkdtempSync(join(tmpdir(), 'design-hub-gate-'))
try {
  check('empty gate', getGate(dir).status.ready === false && getGate(dir).status.blockers.length >= 2)
  check('brief required', saveBrief(dir, { goal: 'Ship review page' }).ok === false)
  const brief = saveBrief(dir, { goal: 'Ship review page', user: 'design lead', constraints: 'no new deps', visualTarget: false })
  check('brief saved', brief.ok === true && brief.gate.brief.visualTarget === false)
  const directions = saveDirections(dir, {
    directions: [
      { title: 'Quiet utility', positioning: 'Dense ops with calm rhythm' },
      { title: 'Editorial', positioning: 'Narrative and warm' },
      { title: 'Instrument', positioning: 'Status-forward low light' },
    ],
    selectedDirection: 0,
  })
  check('directions saved', directions.ok === true && directions.gate.directions.length === 3 && directions.gate.selectedDirection === 0)
  check('directions board', directions.gate.directionsBoard !== undefined && existsSync(directions.gate.directionsBoard.path) === true)
  check('direction select', selectDirection(dir, 1).ok === true && getGate(dir).gate.selectedDirection === 1)
  check('qa blocked before evidence', saveQa(dir, { checks: [{ id: 'contrast', status: 'pass' }], evidence: [] }).gate.qa.verdict === 'blocked')
  check('qa blocked for missing path', saveQa(dir, { checks: [{ id: 'contrast', status: 'pass' }], evidence: ['missing.png'] }).gate.qa.verdict === 'blocked')
  writeFileSync(join(dir, 'evidence.png'), 'evidence')
  const qa = saveQa(dir, { checks: [{ id: 'contrast', status: 'pass' }, { id: 'keyboard', status: 'pass' }], evidence: ['evidence.png'], summary: 'ready' })
  check('qa pass', qa.ok === true && qa.gate.qa.verdict === 'pass' && qa.status.ready === true)
  check('render', renderGate(qa).includes('Design Gate') && renderGate(qa).includes('ready'))
  check('persisted', getGate(dir).status.ready === true)

  const directDir = mkdtempSync(join(tmpdir(), 'design-hub-gate-direct-'))
  try {
    saveBrief(directDir, { goal: 'Use existing reference', user: 'designer', visualTarget: true })
    writeFileSync(join(directDir, 'reference.png'), 'ref')
    const direct = saveQa(directDir, { checks: [{ id: 'layout', status: 'pass' }], evidence: ['reference.png'] })
    check('visual target skips three directions', direct.status.ready === true && direct.gate.directions.length === 0)
  } finally {
    rmSync(directDir, { recursive: true, force: true })
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}

console.log('design-hub gate: ' + checks + ' checks passed')
