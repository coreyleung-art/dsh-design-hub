/**
 * Artifact / Run index tests. Run: node tests/workbench.test.mjs
 */
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  archiveArtifact,
  attachArtifacts,
  addAnnotation,
  createArtifact,
  createRun,
  getArtifact,
  getRun,
  listArtifacts,
  listRuns,
  readWorkbench,
  removeAnnotation,
  renderArtifact,
  renderRun,
  updateArtifact,
  updateRun,
  writeWorkbench,
  workbenchPath,
} from '../lib/workbench.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const dir = mkdtempSync(join(tmpdir(), 'design-hub-workbench-'))
try {
  mkdirSync(join(dir, 'shots'), { recursive: true })
  writeFileSync(join(dir, 'shots', 'hero.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47]))
  writeFileSync(join(dir, 'shots', 'page.html'), '<!doctype html><title>Page</title>')

  const empty = readWorkbench(dir)
  check('empty workbench', empty.exists === false && empty.manifest.artifacts.length === 0)
  check('manifest path', empty.path === workbenchPath(dir))

  const run = createRun(empty.manifest, {
    engine: 'comfyui',
    label: 'Hero variants',
    input: { prompt: 'green cafe poster', seed: 42 },
  })
  check('create run', run.ok === true && run.run.id.startsWith('run-'))
  check('run status', run.run.status === 'running')

  const first = createArtifact(empty.manifest, {
    title: 'Hero A',
    paths: ['shots/hero.png'],
    runId: run.run.id,
    source: 'run',
    tags: ['hero', 'green'],
    lineage: { prompt: 'green cafe poster', seed: 42, model: 'sdxl', workflow: 'cafe-v1' },
    design: { systemId: 'antd' },
    print: { formatId: 'a2-poster', widthMm: 420, heightMm: 594, bleedMm: 3, dpi: 300, colorSpace: 'cmyk', pages: 1 },
  }, dir)
  check('create artifact', first.ok === true && first.artifact.id.startsWith('art-'))
  check('artifact kind', first.artifact.kind === 'image')
  check('artifact relative path', first.artifact.files[0].relativePath === 'shots/hero.png')
  check('artifact exists', first.artifact.files[0].exists === true)
  check('run output linked', getRun(empty.manifest, run.run.id).outputs.includes(first.artifact.id))
  check('lineage seed', first.artifact.lineage.seed === '42')
  check('print metadata', first.artifact.print.formatId === 'a2-poster' && first.artifact.print.dpi === 300)
  const printSummary = renderArtifact({ ok: true, artifact: first.artifact })
  check('print render', printSummary.includes('印前') && printSummary.includes('300dpi'))

  const second = createArtifact(empty.manifest, {
    title: 'HTML page',
    path: 'shots/page.html',
    status: 'candidate',
    tags: ['hero'],
  }, dir)
  check('html kind', second.artifact.kind === 'html')
  check('candidate status', second.artifact.status === 'candidate')

  writeWorkbench(dir, empty.manifest)
  const persisted = readWorkbench(dir)
  check('persisted', persisted.exists === true && persisted.manifest.artifacts.length === 2 && persisted.manifest.runs.length === 1)

  const listed = listArtifacts(persisted.manifest, { kind: 'image' })
  check('list kind', listed.length === 1 && listed[0].id === first.artifact.id)
  const tagged = listArtifacts(persisted.manifest, { tag: 'hero' })
  check('list tag', tagged.length === 2)
  const searched = listArtifacts(persisted.manifest, { q: 'hero a' })
  check('list search', searched.length === 1)
  check('list limit', listArtifacts(persisted.manifest, { limit: 1 }).length === 1)

  const updated = updateArtifact(persisted.manifest, first.artifact.id, {
    status: 'approved',
    notes: 'approved for hero',
    tags: ['hero', 'approved'],
  })
  check('update artifact', updated.ok === true && updated.artifact.status === 'approved')
  check('version increments', updated.artifact.version === 2)
  check('notes', updated.artifact.notes === 'approved for hero')

  const attached = attachArtifacts(persisted.manifest, run.run.id, [second.artifact.id])
  check('attach artifact', attached.ok === true && attached.attached.includes(second.artifact.id))
  check('artifact run backlink', getArtifact(persisted.manifest, second.artifact.id).runId === run.run.id)

  const finished = updateRun(persisted.manifest, run.run.id, {
    status: 'failed',
    logs: 'CUDA out of memory',
    error: 'OOM',
  })
  check('update run', finished.ok === true && finished.run.status === 'failed')
  check('run ended', finished.run.endedAt !== '')
  check('run error', finished.run.error === 'OOM')

  const runView = getRun(persisted.manifest, run.run.id)
  check('run outputs', runView.outputs.length === 2)
  check('list runs', listRuns(persisted.manifest, { engine: 'comfyui' }).length === 1)

  const missing = createArtifact(persisted.manifest, { paths: ['nope.png'] }, dir)
  check('missing file indexed', missing.ok === true && missing.artifact.files[0].exists === false)

  const invalid = createArtifact(persisted.manifest, { title: 'no file' }, dir)
  check('no file rejected', invalid.ok === false)

  const archived = archiveArtifact(persisted.manifest, second.artifact.id)
  check('archive', archived.ok === true && archived.artifact.status === 'archived')

  const annotated = addAnnotation(persisted.manifest, first.artifact.id, { x: 1.2, y: -0.2, text: 'Move this hero' })
  check('add annotation', annotated.ok === true && annotated.annotation.x === 1 && annotated.annotation.y === 0)
  check('annotation id', annotated.annotation.id.startsWith('ann-'))
  check('annotation text', annotated.artifact.annotations.length === 1)
  const removedAnnotation = removeAnnotation(persisted.manifest, first.artifact.id, annotated.annotation.id)
  check('remove annotation', removedAnnotation.ok === true && removedAnnotation.artifact.annotations.length === 0)
  const missingAnnotation = removeAnnotation(persisted.manifest, first.artifact.id, 'ann-nope')
  check('missing annotation', missingAnnotation.ok === false)

  check('render artifact list', renderArtifact({ ok: true, artifacts: listArtifacts(persisted.manifest, {}) }).includes('| id | 标题 |'))
  check('render artifact detail', renderArtifact({ ok: true, artifact: first.artifact }).includes('# Artifact · Hero A'))
  check('render run list', renderRun({ ok: true, runs: listRuns(persisted.manifest, {}) }).includes('| id | 引擎 |'))
  check('render run detail', renderRun({ ok: true, run: runView, artifacts: [first.artifact] }).includes('# Run · Hero variants'))
} finally {
  rmSync(dir, { recursive: true, force: true })
}

console.log('design-hub workbench: ' + String(checks) + ' checks passed')
