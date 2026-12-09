/**
 * 3D asset review tests. Run: node tests/model3d.test.mjs
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  MODEL_FORMATS,
  inspectModel,
  preflightModel,
  renderModelInspect,
  renderModelPreflight,
} from '../lib/model3d.js'
import { renderModelSnapshot } from '../lib/model-preview.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

function makeGlb(json) {
  const jsonText = JSON.stringify(json)
  const padded = jsonText + ' '.repeat((4 - (Buffer.byteLength(jsonText) % 4)) % 4)
  const jsonBuffer = Buffer.from(padded, 'utf8')
  const bin = Buffer.alloc(4)
  const binPadded = bin.subarray(0, 4)
  const total = 12 + 8 + jsonBuffer.length + 8 + binPadded.length
  const header = Buffer.alloc(12)
  header.writeUInt32LE(0x46546c67, 0)
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(total, 8)
  const jsonHeader = Buffer.alloc(8)
  jsonHeader.writeUInt32LE(jsonBuffer.length, 0)
  jsonHeader.writeUInt32LE(0x4e4f534a, 4)
  const binHeader = Buffer.alloc(8)
  binHeader.writeUInt32LE(binPadded.length, 0)
  binHeader.writeUInt32LE(0x004e4942, 4)
  return Buffer.concat([header, jsonHeader, jsonBuffer, binHeader, binPadded])
}

const dir = mkdtempSync(join(tmpdir(), 'design-hub-model3d-'))
try {
  const gltf = {
    asset: { version: '2.0', generator: 'test' },
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, material: 0 }] }],
    accessors: [
      { count: 3, min: [-1, -1, -1], max: [1, 1, 1] },
      { count: 3 },
    ],
    materials: [{ name: 'Mat' }],
  }
  const glbPath = join(dir, 'hero.glb')
  writeFileSync(glbPath, makeGlb(gltf))
  const inspected = inspectModel(glbPath)
  check('inspect ok', inspected.ok === true)
  check('format glb', inspected.model.format === 'glb')
  check('triangles', inspected.model.triangles === 1)
  check('vertices', inspected.model.vertices === 3)
  check('materials', inspected.model.materials === 1)
  check('bounds', inspected.model.bounds.min[0] === -1 && inspected.model.bounds.max[2] === 1)
  check('bytes', inspected.model.bytes > 0)

  const objPath = join(dir, 'hero.obj')
  writeFileSync(objPath, 'v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n')
  const obj = inspectModel(objPath)
  check('obj inspect', obj.ok === true && obj.model.format === 'obj' && obj.model.triangles === 1)
  check('obj vertices', obj.model.vertices === 3)

  const png = Buffer.alloc(24)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png, 0)
  png.writeUInt32BE(1024, 16)
  png.writeUInt32BE(512, 20)
  writeFileSync(join(dir, 'tex.png'), png)
  writeFileSync(join(dir, 'textured.gltf'), JSON.stringify({
    asset: { version: '2.0' },
    textures: [{ source: 0 }],
    images: [{ uri: 'tex.png' }],
    materials: [{ pbrMetallicRoughness: { baseColorTexture: { index: 0 } }, normalTexture: { index: 0 } }],
  }))
  const textured = inspectModel(join(dir, 'textured.gltf'))
  check('texture inspect', textured.ok === true && textured.model.textureDetails.length >= 1)
  const baseColorTexture = textured.model.textureDetails.find((texture) => texture.roles.includes('baseColor'))
  check('texture size', baseColorTexture.width === 1024 && baseColorTexture.height === 512)
  check('texture color role', baseColorTexture.colorSpace === 'srgb')
  check('material detail', textured.model.materialDetails[0].normalTexture === true && textured.model.materialDetails[0].hasTangents === false)
  const materialWarning = preflightModel({ ...textured.model, bytes: 2048, units: 'm' })
  check('normal tangent info', materialWarning.findings.some((finding) => finding.ruleId === 'model.normal-tangent'))

  const snapshot = renderModelSnapshot(objPath, { projectDir: dir, out: 'test-turntable.svg' })
  check('snapshot ok', snapshot.ok === true && snapshot.preview.angles.length === 4)
  check('snapshot file', existsSync(join(dir, 'test-turntable.svg')))
  const svg = readFileSync(join(dir, 'test-turntable.svg'), 'utf8')
  check('snapshot svg', svg.startsWith('<svg') && svg.includes('0°') && svg.includes('270°'))
  check('snapshot triangles', snapshot.preview.triangles === 1)

  const good = preflightModel({
    format: 'glb',
    bytes: 1024,
    meshes: 1,
    triangles: 100000,
    materials: 4,
    textures: 2,
    animations: 0,
    lods: 1,
    units: 'm',
    bounds: { min: [-1, -1, -1], max: [1, 1, 1] },
  })
  check('good pass', good.verdict === 'pass' && good.score === 100)

  const warn = preflightModel({ format: 'glb', bytes: 1024, triangles: 2500000, materials: 40, textures: 70 })
  check('warn verdict', warn.verdict === 'warn')
  check('triangle warning', warn.findings.some((finding) => finding.ruleId === 'model.triangles'))
  check('material warning', warn.findings.some((finding) => finding.ruleId === 'model.materials'))
  check('texture warning', warn.findings.some((finding) => finding.ruleId === 'model.textures'))
  check('units warning', warn.findings.some((finding) => finding.ruleId === 'model.units'))

  const bad = preflightModel({ format: 'fbx', bytes: 10, triangles: 6000000 })
  check('bad fail', bad.verdict === 'fail')
  check('format fallback', bad.findings.some((finding) => finding.ruleId === 'model.format') === false)
  check('triangle error', bad.findings.some((finding) => finding.ruleId === 'model.triangles' && finding.severity === 'error'))

  check('formats', MODEL_FORMATS.includes('glb') && MODEL_FORMATS.includes('fbx'))
  check('inspect render', renderModelInspect(inspected).includes('GLB') && renderModelInspect(inspected).includes('triangles'))
  check('preflight render', renderModelPreflight(warn).includes('WARN') && renderModelPreflight(warn).includes('model.triangles'))
  check('manual', warn.manual.length >= 4)
} finally {
  rmSync(dir, { recursive: true, force: true })
}

console.log('design-hub model3d: ' + String(checks) + ' checks passed')
