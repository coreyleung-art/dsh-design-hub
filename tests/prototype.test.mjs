import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { applyPrototype, getPrototype, getSelection, listPrototypes, prototypeHtml, readPrototypes, setSelection } from '../lib/prototype.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const dir = mkdtempSync(join(tmpdir(), 'design-hub-proto-'))
try {
  const first = applyPrototype(dir, { title: 'Login', html: '<!doctype html><html><body><button id="go">Go</button></body></html>' })
  check('apply', first.ok === true && first.design.currentRevision === 1 && first.revision.revision === 1)
  const id = first.design.id
  const patched = applyPrototype(dir, { id, oldString: '<button id="go">Go</button>', newString: '<button id="go">Start</button>', note: 'copy' })
  check('patch', patched.ok === true && patched.revision.revision === 2 && patched.revision.html.includes('Start'))
  check('ambiguous patch', applyPrototype(dir, { id, oldString: '<', newString: '<' }).ok === false)
  check('missing patch', applyPrototype(dir, { id, oldString: '<nope>', newString: '<nope>' }).ok === false)
  check('list', listPrototypes(dir).designs.length === 1 && listPrototypes(dir).designs[0].revisions === 2)
  check('get', getPrototype(dir, id, 1).revision.html.includes('>Go<'))
  check('selection set', setSelection(dir, { id, selection: { tag: 'button', selector: '#go', text: 'Start' } }, 'session-a').ok === true && getSelection(dir, id, 'session-a').selection.selector === '#go')
  setSelection(dir, { id, selection: { tag: 'a', selector: '#other', text: 'Other' } }, 'session-b')
  check('selection isolated', getSelection(dir, id, 'session-a').selection.selector === '#go' && getSelection(dir, id, 'session-b').selection.selector === '#other')
  check('selection default fallback', getSelection(dir, id, 'unused').selection === null)
  applyPrototype(dir, { id, oldString: 'Start', newString: 'Start now' }, 'session-a')
  check('apply resets own session only', getSelection(dir, id, 'session-a').selection === null && getSelection(dir, id, 'session-b').selection.selector === '#other')
  const withScript = prototypeHtml(dir, id, 2, true)
  check('html select injection', withScript.ok === true && withScript.html.includes('design-hub:selection') && withScript.html.includes('Start'))
  check('html no injection', prototypeHtml(dir, id, 2, false).html.includes('design-hub:selection') === false)
  const second = applyPrototype(dir, { title: 'Settings', html: '<html><body>settings</body></html>' })
  check('new design', second.ok === true && second.design.id !== id && listPrototypes(dir).designs.length === 2)
  check('persisted', readPrototypes(dir).designs.length === 2)
} finally {
  rmSync(dir, { recursive: true, force: true })
}

console.log('design-hub prototype: ' + checks + ' checks passed')
