import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildRunLock, classifyRunRisk, compareProvenance, extractPngText, extractImageProvenance, preflightWorkflow, readRunPolicy, setRunKillSwitch, writeRunLock, readRunLock } from '../lib/run-ops.js'
import { createSnapshot, listSnapshots, restoreSnapshot } from '../lib/project-snapshot.js'
import { getWorkflow, instantiateTemplate, listWorkflows, restoreWorkflow, saveWorkflow } from '../lib/workflow-store.js'
import { listModels, registerModel } from '../lib/model-registry.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const root = mkdtempSync(join(tmpdir(), 'design-hub-run-'))
try {
  const workflow = {
    1: { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: 'base.safetensors' } },
    2: { class_type: 'KSampler', inputs: { seed: 42, steps: 20, cfg: 7, model: ['1', 0], positive: ['3', 0], negative: ['4', 0], latent_image: ['5', 0] } },
    3: { class_type: 'CLIPTextEncode', inputs: { text: 'hero', clip: ['1', 1] } },
    4: { class_type: 'CLIPTextEncode', inputs: { text: 'blur', clip: ['1', 1] } },
    5: { class_type: 'EmptyLatentImage', inputs: { width: 1024, height: 1024, batch_size: 1 } },
    6: { class_type: 'SaveImage', inputs: { images: ['2', 0], filename_prefix: 'design' } },
  }
  const objectInfo = {
    CheckpointLoaderSimple: { input: { required: { ckpt_name: [['base.safetensors']] } } },
    KSampler: { input: { required: { seed: ['INT'], steps: ['INT'], cfg: ['FLOAT'], model: ['MODEL'], positive: ['CONDITIONING'], negative: ['CONDITIONING'], latent_image: ['LATENT'] } } },
    CLIPTextEncode: { input: { required: { text: ['STRING'], clip: ['CLIP'] } } },
    EmptyLatentImage: { input: { required: { width: ['INT'], height: ['INT'], batch_size: ['INT'] } } },
    SaveImage: { input: { required: { images: ['IMAGE'], filename_prefix: ['STRING'] } }, output_node: true },
  }
  const okPreflight = preflightWorkflow(workflow, objectInfo)
  check('preflight ok', okPreflight.ok === true && okPreflight.outputCount === 1)
  check('preflight hash', okPreflight.workflowHash.length === 64)

  const broken = structuredClone(workflow)
  broken[1].inputs.ckpt_name = 'missing.safetensors'
  broken[2].inputs.model = ['99', 0]
  const bad = preflightWorkflow(broken, objectInfo)
  check('preflight missing model', bad.ok === false && bad.blockers.some((entry) => entry.includes('missing.safetensors')))
  check('preflight missing link', bad.blockers.some((entry) => entry.includes('不存在的节点')))
  const missingNode = structuredClone(workflow)
  missingNode[7] = { class_type: 'UnknownNode', inputs: {} }
  check('preflight missing node', preflightWorkflow(missingNode, objectInfo).blockers.some((entry) => entry.includes('UnknownNode')))

  const lock = buildRunLock({ workflow })
  check('lock hash', lock.workflowHash.length === 64 && lock.classes.includes('KSampler'))
  check('lock models', lock.models.some((entry) => entry.value === 'base.safetensors'))
  check('risk local', classifyRunRisk({ engine: 'comfyui', baseUrl: 'http://127.0.0.1:8188' }).level === 'medium')
  check('risk remote', classifyRunRisk({ engine: 'comfyui', baseUrl: 'http://10.0.0.2:8188' }).level === 'high')
  check('risk blocked', classifyRunRisk({ engine: 'comfyui', actions: ['shell'] }).level === 'blocked')

  const policy = setRunKillSwitch(root, true, 'pause')
  check('kill switch', readRunPolicy(root).killSwitch === true && policy.ok === true)
  writeRunLock(root, 'run-test', lock)
  check('read lock', readRunLock(root, 'run-test').lock.workflowHash === lock.workflowHash)

  const template = instantiateTemplate({ 1: { class_type: 'KSampler', inputs: { seed: '{{seed}}', text: '{{prompt}}' } } }, { seed: 7, prompt: 'hero' })
  check('template', template.workflow[1].inputs.seed === '7' && template.workflow[1].inputs.text === 'hero')

  mkdirSync(join(root, '.design-hub', 'workbench'), { recursive: true })
  writeFileSync(join(root, '.design-hub', 'workbench', 'manifest.json'), JSON.stringify({ version: 1, artifacts: [], runs: [] }))
  writeFileSync(join(root, '.design-hub', 'context.json'), JSON.stringify({ systemId: 'antd' }))
  const snap = createSnapshot(root, { label: 'before' })
  check('snapshot files', snap.ok === true && snap.snapshot.files.length >= 2)
  writeFileSync(join(root, '.design-hub', 'context.json'), JSON.stringify({ systemId: 'shadcn' }))
  const restored = restoreSnapshot(root, snap.snapshot.id)
  check('snapshot restore', restored.ok === true && JSON.parse(readFileSync(join(root, '.design-hub', 'context.json'), 'utf8')).systemId === 'antd')
  check('snapshot list', listSnapshots(root).snapshots.some((entry) => entry.id === snap.snapshot.id))

  const wf = saveWorkflow(root, { title: 'Hero', workflow })
  check('workflow save', wf.ok === true && wf.workflow.revisions.length === 1)
  const wf2 = saveWorkflow(root, { id: wf.workflow.id, workflow: broken, note: 'v2' })
  check('workflow revision', wf2.workflow.revisions.length === 2)
  check('workflow get', getWorkflow(root, wf.workflow.id, 1).workflow[1].inputs.ckpt_name === 'base.safetensors')
  check('workflow restore', restoreWorkflow(root, wf.workflow.id, 1).workflow.revisions.length === 3)
  check('workflow list', listWorkflows(root).workflows.length === 1)

  const modelPath = join(root, 'models', 'hero.safetensors')
  mkdirSync(join(root, 'models'), { recursive: true })
  writeFileSync(modelPath, 'fake model')
  const model = registerModel(root, { path: modelPath, baseModel: 'SDXL', type: 'lora', triggerWords: ['hero'] })
  check('model register', model.ok === true && model.model.hash.length === 64)
  check('model list', listModels(root).models.length === 1 && listModels(root).missing === 0)

  const chunk = (type, data) => {
    const header = Buffer.alloc(8)
    header.writeUInt32BE(data.length, 0)
    header.write(type, 4, 'latin1')
    return Buffer.concat([header, data, Buffer.from([0, 0, 0, 0])])
  }
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0])),
    chunk('tEXt', Buffer.from('prompt\0' + JSON.stringify(workflow), 'utf8')),
  ])
  const pngPath = join(root, 'hero.png')
  writeFileSync(pngPath, png)
  const chunks = extractPngText(png)
  check('png text', typeof chunks.prompt === 'string' && chunks.prompt.includes('KSampler'))
  const prov = extractImageProvenance(pngPath)
  check('provenance', prov.hasPrompt === true && prov.provenance.sampler.seed === 42 && prov.provenance.models.ckpt_name === 'base.safetensors')
  const diff = compareProvenance(prov.provenance, prov.provenance)
  check('compare same', diff.same === true)
} finally {
  rmSync(root, { recursive: true, force: true })
}

console.log('design-hub run ops: ' + String(checks) + ' checks passed')
