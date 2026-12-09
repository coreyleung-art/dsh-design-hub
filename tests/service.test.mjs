/**
 * Public designHub service tests. Run: node tests/service.test.mjs
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createDesignHubService } from '../lib/service.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const dir = mkdtempSync(join(tmpdir(), 'design-hub-service-'))
try {
  writeFileSync(join(dir, 'shot.png'), Buffer.from('89504e470d0a1a0a', 'hex'))
  const hub = createDesignHubService({ resolveProject: (project) => project || dir, version: 'test' })
  check('version', hub.version === 'test' && hub.name === 'designHub')

  const added = hub.artifacts.add({ title: 'Shot', paths: ['shot.png'], kind: 'image' }, dir)
  check('artifact add', added.ok === true && added.artifact.title === 'Shot')
  check('artifact list', hub.artifacts.list({}, dir).artifacts.length === 1)
  check('artifact get', hub.artifacts.get(added.artifact.id, dir).artifact.id === added.artifact.id)
  const updated = hub.artifacts.update(added.artifact.id, { tags: ['service'] }, dir)
  check('artifact update', updated.ok === true && updated.artifact.tags.includes('service'))
  const annotated = hub.artifacts.annotate(added.artifact.id, { x: 0.5, y: 0.5, text: 'check' }, dir)
  check('artifact annotate', annotated.ok === true && annotated.artifact.annotations.length === 1)

  const run = hub.runs.create({ engine: 'manual', label: 'Service run', status: 'succeeded' }, dir)
  check('run create', run.ok === true && run.run.engine === 'manual')
  const attached = hub.runs.attach(run.run.id, [added.artifact.id], dir)
  check('run attach', attached.ok === true && attached.run.outputs.includes(added.artifact.id))

  const context = hub.context.set({ project: 'service-test', systemId: 'antd' }, dir)
  check('context set', context.ok === true && context.context.project === 'service-test')
  check('context get', hub.context.get(dir).context.systemId === 'antd')
  hub.context.append({ kind: 'decision', title: 'Use service', summary: 'boundary' }, dir)
  check('context append', hub.context.get(dir).context.decisions.length === 1)

  const board = hub.boards.create({ title: 'Service board', artifactIds: [added.artifact.id] }, dir)
  check('board create', board.board.nodes.length === 1)
  const listed = hub.boards.list(dir)
  check('board list', listed.boards.length === 1)
} finally {
  rmSync(dir, { recursive: true, force: true })
}

console.log('design-hub service: ' + String(checks) + ' checks passed')
