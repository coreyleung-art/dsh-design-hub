/**
 * Blender bridge unit tests. Actual PBR rendering is opt-in and not part of the
 * standard suite; it requires a local Blender installation.
 */
import {
  blenderStatus,
  buildBlenderScript,
  candidateBlenderPaths,
  findBlender,
} from '../lib/blender.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const script = buildBlenderScript({
  modelPath: 'C:\\models\\hero.glb',
  outDir: 'C:\\out\\pbr',
  angles: [0, 90],
  width: 320,
  height: 240,
  samples: 8,
  engine: 'cycles',
})
check('script import', script.includes('import bpy') && script.includes('import_scene.gltf'))
check('script input escaped', script.includes('C:\\\\models\\\\hero.glb'))
check('script angles', script.includes('ANGLES = [0,90]'))
check('script cycles', script.includes('ENGINE = "CYCLES"'))
check('script manifest', script.includes('render-manifest.json') && script.includes('BLENDER_RENDER_OK'))

const explicit = buildBlenderScript({ modelPath: 'a.glb', outDir: 'b', engine: 'eevee' })
check('script eevee', explicit.includes('ENGINE = "BLENDER_EEVEE_NEXT"'))

const status = blenderStatus()
check('status shape', status.ok === true && typeof status.available === 'boolean')
if (status.available === true) {
  check('status version', typeof status.version === 'string' && status.version.length > 0)
  check('status path executable', findBlender(status.path).found === true)
} else {
  check('status hint', typeof status.hint === 'string' && status.hint.length > 20)
}

const candidates = candidateBlenderPaths()
check('candidates array', Array.isArray(candidates))

console.log('design-hub blender: ' + String(checks) + ' checks passed')
