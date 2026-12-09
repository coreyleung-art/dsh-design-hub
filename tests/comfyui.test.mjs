/**
 * ComfyUI adapter + design_run integration tests. Run: node tests/comfyui.test.mjs
 */
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  applyWorkflowOverrides,
  cancelComfyRun,
  collectComfyOutputs,
  normalizeComfyBaseUrl,
  summarizeComfyHistory,
  workflowHash,
} from '../lib/engines/comfyui.js'
import { __internals } from '../index.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
let promptBody
const server = createServer((request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1')
  if (request.method === 'POST' && url.pathname === '/prompt') {
    let body = ''
    request.on('data', (chunk) => { body += chunk })
    request.on('end', () => {
      promptBody = JSON.parse(body)
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ prompt_id: 'p1', number: 1, node_errors: {} }))
    })
    return
  }
  if (request.method === 'GET' && url.pathname === '/history/p1') {
    response.writeHead(200, { 'content-type': 'application/json' })
    response.end(JSON.stringify({
      p1: {
        status: { status_str: 'success', completed: true, messages: [] },
        outputs: { 9: { images: [{ filename: 'hero.png', subfolder: '', type: 'output' }] } },
      },
    }))
    return
  }
  if (request.method === 'GET' && url.pathname === '/view') {
    response.writeHead(200, { 'content-type': 'image/png', 'content-length': String(png.length) })
    response.end(png)
    return
  }
  if (request.method === 'POST' && (url.pathname === '/queue' || url.pathname === '/interrupt')) {
    response.writeHead(200, { 'content-type': 'application/json' })
    response.end('{}')
    return
  }
  response.writeHead(404)
  response.end()
})

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const port = server.address().port
const baseUrl = 'http://127.0.0.1:' + String(port)

try {
  check('local url', normalizeComfyBaseUrl(baseUrl) === baseUrl)
  let rejected = false
  try {
    normalizeComfyBaseUrl('http://10.0.0.1:8188')
  } catch (error) {
    rejected = true
  }
  check('remote rejected', rejected)
  check('remote allowed', normalizeComfyBaseUrl('http://10.0.0.1:8188', true) === 'http://10.0.0.1:8188')

  const workflow = {
    3: { class_type: 'KSampler', inputs: { seed: 1, steps: 20 } },
    6: { class_type: 'CLIPTextEncode', inputs: { text: 'old' } },
  }
  const patched = applyWorkflowOverrides(workflow, { 6: { text: 'new' } }, { '3.seed': 42 })
  check('override node', patched[6].inputs.text === 'new')
  check('override param', patched[3].inputs.seed === 42)
  check('input not mutated', workflow[6].inputs.text === 'old')
  check('workflow hash', workflowHash(workflow) === workflowHash(workflow))

  const history = {
    status: { status_str: 'success', completed: true, messages: [] },
    outputs: { 9: { images: [{ filename: '../evil.png', subfolder: '', type: 'output' }] } },
  }
  const summary = summarizeComfyHistory(history)
  check('summary succeeded', summary.status === 'succeeded')
  const projectDir = mkdtempSync(join(tmpdir(), 'design-hub-comfy-'))
  const collected = await collectComfyOutputs({ baseUrl, history, outputDir: join(projectDir, 'out'), runId: 'run-test' })
  check('collect one file', collected.files.length === 1)
  check('collect sanitized', collected.files[0].filename === 'evil.png')
  check('collect writes', existsSync(collected.files[0].path))

  const runDef = __internals.runDefinition({ get: () => undefined })
  const submitted = await runDef.execute({
    action: 'submit',
    projectPath: projectDir,
    baseUrl,
    workflow,
    overrides: { 6: { text: 'a green cafe poster' } },
    params: { '3.seed': 42 },
    label: 'Hero test',
    input: { prompt: 'a green cafe poster', seed: 42, model: 'sdxl' },
  })
  check('submit ok', submitted.ok === true)
  check('submit workflow override', promptBody.prompt[6].inputs.text === 'a green cafe poster')
  check('submit seed', promptBody.prompt[3].inputs.seed === 42)
  check('submit remote id', submitted.run.remoteId === 'p1')

  const status = await runDef.execute({ action: 'status', projectPath: projectDir, id: submitted.run.id })
  check('status succeeded', status.ok === true && status.run.status === 'succeeded')
  check('status next collect', status.next.args.action === 'collect')

  const collect = await runDef.execute({ action: 'collect', projectPath: projectDir, id: submitted.run.id })
  check('collect artifacts', collect.ok === true && collect.artifacts.length === 1)
  check('collect kind', collect.artifacts[0].kind === 'image')
  check('collect lineage seed', collect.artifacts[0].lineage.seed === '42')
  check('collect file exists', existsSync(collect.artifacts[0].files[0].path))

  const second = await runDef.execute({ action: 'submit', projectPath: projectDir, baseUrl, workflow, label: 'Cancel me' })
  check('second submit', second.ok === true)
  const cancelled = await runDef.execute({ action: 'cancel', projectPath: projectDir, id: second.run.id })
  check('cancel', cancelled.ok === true && cancelled.run.status === 'cancelled')

  const badBase = await runDef.execute({ action: 'submit', projectPath: projectDir, baseUrl: 'http://10.0.0.1:8188', workflow })
  check('remote submit rejected', badBase.ok === false)

  rmSync(projectDir, { recursive: true, force: true })
} finally {
  await new Promise((resolve) => server.close(resolve))
}

console.log('design-hub comfyui: ' + String(checks) + ' checks passed')
