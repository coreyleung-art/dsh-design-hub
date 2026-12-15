import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { browserCandidates, captureHtml, capturePrototype, constrainHtml, listEvidence } from '../lib/evidence.js'
import { applyPrototype } from '../lib/prototype.js'

let checks = 0
let browserSkipped = false
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const dir = mkdtempSync(join(tmpdir(), 'design-hub-evidence-'))
try {
  const constrained = constrainHtml('<html><head></head><body><img src="https://example.com/x.png"><a href="file:///C:/secret">x</a></body></html>')
  check('external urls stripped', constrained.includes('https://example.com') === false && constrained.includes('file:///C:/secret') === false)
  check('evidence csp', constrained.includes("default-src 'none'") === true)
  if (process.env.DSH_DESIGN_SKIP_BROWSER_TESTS === '1') {
    browserSkipped = true
    console.log('design-hub evidence: browser capture skipped (DSH_DESIGN_SKIP_BROWSER_TESTS=1)')
  } else if (browserCandidates().length === 0) {
    browserSkipped = true
    console.log('design-hub evidence: skipped (no Edge/Chrome/Chromium)')
  } else {
    const direct = await captureHtml(dir, '<!doctype html><html><body style="background:#f4f0e8;padding:30px;font:30px Georgia">Evidence</body></html>', { width: 640, height: 360, name: 'direct' })
    check('capture html', direct.ok === true && existsSync(direct.path) === true && direct.bytes > 100)
    const proto = applyPrototype(dir, { title: 'Evidence', html: '<!doctype html><html><body><button id="cta">Continue</button></body></html>' })
    const shot = await capturePrototype(dir, proto.design.id, 1, { width: 800, height: 600 })
    check('capture prototype', shot.ok === true && shot.revision === 1 && existsSync(shot.path) === true)
    check('list evidence', listEvidence(dir).evidence.length >= 2)
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}

console.log('design-hub evidence: ' + checks + ' checks passed' + (browserSkipped ? ' (browser capture skipped)' : ''))
