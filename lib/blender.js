/**
 * Blender CLI bridge — optional PBR turntable rendering.
 *
 * The rest of Design Hub is dependency-free; Blender is detected at runtime.
 * When absent, callers get a clear status/error instead of a fake render.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, isAbsolute, resolve } from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'

function isFile(path) {
  try { return existsSync(path) && statSync(path).isFile() } catch { return false }
}

function candidateRoots() {
  const roots = []
  if (process.env.ProgramFiles) roots.push(resolve(process.env.ProgramFiles, 'Blender Foundation'))
  if (process.env['ProgramFiles(x86)']) roots.push(resolve(process.env['ProgramFiles(x86)'], 'Blender Foundation'))
  if (process.env.LOCALAPPDATA) {
    roots.push(resolve(process.env.LOCALAPPDATA, 'Programs', 'Blender Foundation'))
    roots.push(resolve(process.env.LOCALAPPDATA, 'Blender Foundation'))
  }
  return roots
}

export function candidateBlenderPaths() {
  const candidates = []
  if (typeof process.env.BLENDER_PATH === 'string' && process.env.BLENDER_PATH !== '') candidates.push(process.env.BLENDER_PATH)
  for (const root of candidateRoots()) {
    if (!existsSync(root)) continue
    const direct = resolve(root, 'blender.exe')
    if (isFile(direct)) candidates.push(direct)
    try {
      for (const name of readdirSync(root)) {
        const candidate = resolve(root, name, 'blender.exe')
        if (isFile(candidate)) candidates.push(candidate)
      }
    } catch { /* unreadable install dir */ }
  }
  const toolsRoot = resolve(process.cwd(), 'tools')
  const parentToolsRoot = resolve(process.cwd(), '..', 'tools')
  const packageToolsRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'tools')
  for (const root of Array.from(new Set([toolsRoot, parentToolsRoot, packageToolsRoot]))) {
    if (!existsSync(root)) continue
    try {
      for (const name of readdirSync(root)) {
        const candidate = resolve(root, name, 'blender.exe')
        if (isFile(candidate)) candidates.push(candidate)
        const nestedRoot = resolve(root, name)
        if (!existsSync(nestedRoot) || !statSync(nestedRoot).isDirectory()) continue
        try {
          for (const nested of readdirSync(nestedRoot)) {
            const nestedCandidate = resolve(nestedRoot, nested, 'blender.exe')
            if (isFile(nestedCandidate)) candidates.push(nestedCandidate)
          }
        } catch { /* unreadable nested tools dir */ }
      }
    } catch { /* unreadable tools dir */ }
  }
  return Array.from(new Set(candidates))
}

function whereBlender() {
  const command = process.platform === 'win32' ? 'where' : 'which'
  try {
    const result = spawnSync(command, ['blender'], { encoding: 'utf8', timeout: 5000, windowsHide: true })
    if (result.status !== 0 || typeof result.stdout !== 'string') return []
    return result.stdout.split(/\r?\n/).map((line) => line.trim()).filter(isFile)
  } catch {
    return []
  }
}

export function findBlender(explicitPath) {
  if (typeof explicitPath === 'string' && explicitPath !== '' && isFile(explicitPath)) {
    return { found: true, path: explicitPath, source: 'explicit' }
  }
  const fromEnv = typeof process.env.BLENDER_PATH === 'string' && process.env.BLENDER_PATH !== '' && isFile(process.env.BLENDER_PATH)
    ? process.env.BLENDER_PATH
    : undefined
  if (fromEnv !== undefined) return { found: true, path: fromEnv, source: 'env' }
  for (const candidate of candidateBlenderPaths()) return { found: true, path: candidate, source: 'install' }
  for (const candidate of whereBlender()) return { found: true, path: candidate, source: 'path' }
  return { found: false, candidates: candidateBlenderPaths() }
}

export function blenderVersion(blenderPath) {
  try {
    const result = spawnSync(blenderPath, ['--version'], { encoding: 'utf8', timeout: 15000, windowsHide: true })
    if (result.status !== 0) return ''
    const text = String(result.stdout || '') + '\n' + String(result.stderr || '')
    const match = text.match(/Blender\s+([0-9][^\r\n]*)/i)
    return match === null ? '' : match[1].trim()
  } catch {
    return ''
  }
}

export function blenderStatus(options = {}) {
  const found = findBlender(options.blenderPath)
  if (found.found !== true) {
    return {
      ok: true,
      available: false,
      ...found,
      hint: '未找到 Blender。安装 Blender 4.2+ 后重试，或设置 BLENDER_PATH 指向 blender.exe。PBR 渲染需要 Blender；几何转台/查看器不依赖它。',
    }
  }
  const version = blenderVersion(found.path)
  return { ok: true, available: true, path: found.path, version, source: found.source }
}

function pythonString(value) {
  return JSON.stringify(String(value))
}

export function buildBlenderScript(options = {}) {
  const input = isAbsolute(String(options.modelPath)) ? String(options.modelPath) : resolve(String(options.modelPath))
  const outDir = isAbsolute(String(options.outDir)) ? String(options.outDir) : resolve(String(options.outDir))
  const angles = Array.isArray(options.angles) && options.angles.length > 0 ? options.angles.slice(0, 8).map((angle) => Number(angle) || 0) : [0, 90, 180, 270]
  const width = Math.max(128, Math.min(4096, Number(options.width) || 960))
  const height = Math.max(128, Math.min(4096, Number(options.height) || 960))
  const samples = Math.max(1, Math.min(512, Number(options.samples) || 48))
  const engine = options.engine === 'eevee' ? 'BLENDER_EEVEE_NEXT' : 'CYCLES'
  return [
    'import bpy, math, os, json',
    'from mathutils import Vector',
    '',
    'INPUT = ' + pythonString(input),
    'OUT_DIR = ' + pythonString(outDir),
    'ANGLES = ' + JSON.stringify(angles),
    'WIDTH = ' + String(width),
    'HEIGHT = ' + String(height),
    'SAMPLES = ' + String(samples),
    'ENGINE = ' + pythonString(engine),
    '',
    'def import_model(path):',
    '    ext = os.path.splitext(path)[1].lower()',
    '    if ext in (".glb", ".gltf"):',
    '        bpy.ops.import_scene.gltf(filepath=path)',
    '    elif ext == ".obj":',
    '        try: bpy.ops.wm.obj_import(filepath=path)',
    '        except Exception: bpy.ops.import_scene.obj(filepath=path)',
    '    elif ext == ".stl":',
    '        try: bpy.ops.wm.stl_import(filepath=path)',
    '        except Exception: bpy.ops.import_mesh.stl(filepath=path)',
    '    elif ext == ".fbx":',
    '        bpy.ops.import_scene.fbx(filepath=path)',
    '    else:',
    '        raise RuntimeError("unsupported format: " + ext)',
    '',
    'bpy.ops.wm.read_factory_settings(use_empty=True)',
    'os.makedirs(OUT_DIR, exist_ok=True)',
    'import_model(INPUT)',
    'meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]',
    'if not meshes:',
    '    raise RuntimeError("no mesh objects imported")',
    'coords = []',
    'for obj in meshes:',
    '    for corner in obj.bound_box:',
    '        coords.append(obj.matrix_world @ Vector(corner))',
    'lo = Vector((min(p.x for p in coords), min(p.y for p in coords), min(p.z for p in coords)))',
    'hi = Vector((max(p.x for p in coords), max(p.y for p in coords), max(p.z for p in coords)))',
    'center = (lo + hi) * 0.5',
    'radius = max((hi - lo).length * 0.5, 0.01)',
    '',
    'world = bpy.data.worlds.new("World")',
    'world.use_nodes = True',
    'world.node_tree.nodes["Background"].inputs[0].default_value = (0.035, 0.045, 0.06, 1)',
    'world.node_tree.nodes["Background"].inputs[1].default_value = 0.8',
    'bpy.context.scene.world = world',
    '',
    'camera_data = bpy.data.cameras.new("Camera")',
    'camera = bpy.data.objects.new("Camera", camera_data)',
    'bpy.context.scene.collection.objects.link(camera)',
    'bpy.context.scene.camera = camera',
    'camera_data.lens = 52',
    'camera_data.clip_end = radius * 100',
    '',
    'key_data = bpy.data.lights.new("Key", "AREA")',
    'key = bpy.data.objects.new("Key", key_data)',
    'bpy.context.scene.collection.objects.link(key)',
    'key_data.energy = max(400.0, radius * radius * 900)',
    'key_data.size = max(1.0, radius * 3.0)',
    'key.location = center + Vector((radius * 2.5, -radius * 2.5, radius * 3.0))',
    'key.rotation_euler = (math.radians(50), 0, math.radians(35))',
    '',
    'rim_data = bpy.data.lights.new("Rim", "AREA")',
    'rim = bpy.data.objects.new("Rim", rim_data)',
    'bpy.context.scene.collection.objects.link(rim)',
    'rim_data.energy = max(180.0, radius * radius * 420)',
    'rim_data.size = max(1.0, radius * 2.0)',
    'rim.location = center + Vector((-radius * 2.0, radius * 2.0, radius * 2.2))',
    'rim.rotation_euler = (math.radians(55), 0, math.radians(-130))',
    '',
    'scene = bpy.context.scene',
    'scene.render.engine = ENGINE',
    'try:',
    '    scene.eevee.taa_render_samples = SAMPLES',
    'except Exception:',
    '    pass',
    'try:',
    '    scene.cycles.samples = SAMPLES',
    'except Exception:',
    '    pass',
    'try:',
    '    scene.view_settings.view_transform = "AgX"',
    'except Exception:',
    '    pass',
    'scene.render.resolution_x = WIDTH',
    'scene.render.resolution_y = HEIGHT',
    'scene.render.resolution_percentage = 100',
    'scene.render.image_settings.file_format = "PNG"',
    'scene.render.image_settings.color_mode = "RGBA"',
    'scene.render.film_transparent = False',
    '',
    'distance = radius * 2.7',
    'camera.location = center + Vector((0, -distance, radius * 0.55))',
    'direction = center - camera.location',
    'camera.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()',
    '',
    'files = []',
    'for index, angle in enumerate(ANGLES):',
    '    theta = math.radians(angle)',
    '    camera.location = center + Vector((math.sin(theta) * distance, -math.cos(theta) * distance, radius * 0.55))',
    '    direction = center - camera.location',
    '    camera.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()',
    '    filename = "angle-" + str(index).zfill(3) + ".png"',
    '    path = os.path.join(OUT_DIR, filename)',
    '    scene.render.filepath = path',
    '    bpy.ops.render.render(write_still=True)',
    '    files.append({"angle": angle, "file": filename, "path": path})',
    '',
    'manifest = {"blender": bpy.app.version_string, "engine": ENGINE, "samples": SAMPLES, "width": WIDTH, "height": HEIGHT, "angles": ANGLES, "files": files}',
    'with open(os.path.join(OUT_DIR, "render-manifest.json"), "w", encoding="utf-8") as handle:',
    '    json.dump(manifest, handle, ensure_ascii=False, indent=2)',
    'print("BLENDER_RENDER_OK " + json.dumps(manifest))',
  ].join('\n')
}

function runBlender(blenderPath, scriptPath, timeoutMs) {
  return new Promise((resolvePromise) => {
    const child = spawn(blenderPath, ['-b', '--factory-startup', '--python', scriptPath], {
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let stdout = ''
    let stderr = ''
    let finished = false
    const timer = setTimeout(() => {
      if (finished) return
      finished = true
      try { child.kill() } catch { /* ignore */ }
      resolvePromise({ ok: false, code: -1, stdout, stderr: stderr + '\n[timeout] Blender render exceeded ' + String(timeoutMs) + 'ms', timedOut: true })
    }, timeoutMs)
    child.stdout.on('data', (chunk) => { if (stdout.length < 1024 * 1024) stdout += chunk.toString() })
    child.stderr.on('data', (chunk) => { if (stderr.length < 1024 * 1024) stderr += chunk.toString() })
    child.on('error', (error) => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      resolvePromise({ ok: false, code: -1, stdout, stderr: stderr + '\n' + String(error && error.message ? error.message : error) })
    })
    child.on('close', (code) => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      resolvePromise({ ok: code === 0, code, stdout, stderr })
    })
  })
}

export async function renderTurntable(options = {}) {
  const status = blenderStatus({ blenderPath: options.blenderPath })
  if (status.available !== true) return { ok: false, error: status.hint, status }
  const modelPath = typeof options.modelPath === 'string' ? options.modelPath : ''
  if (modelPath === '' || !isFile(modelPath)) return { ok: false, error: '模型文件不存在：' + modelPath }
  const projectDir = typeof options.projectDir === 'string' && options.projectDir !== '' ? resolve(options.projectDir) : process.cwd()
  const base = basename(modelPath).replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 60) || 'model'
  const outDir = typeof options.outDir === 'string' && options.outDir !== ''
    ? (isAbsolute(options.outDir) ? options.outDir : resolve(projectDir, options.outDir))
    : resolve(projectDir, '.design-hub', 'workbench', 'renders', base + '-pbr')
  mkdirSync(outDir, { recursive: true })
  const scriptPath = resolve(outDir, 'render-' + randomUUID().slice(0, 8) + '.py')
  const script = buildBlenderScript({
    modelPath,
    outDir,
    angles: options.angles,
    width: options.width,
    height: options.height,
    samples: options.samples,
    engine: options.engine,
  })
  writeFileSync(scriptPath, script, 'utf8')
  const timeoutMs = Math.max(30000, Math.min(15 * 60 * 1000, Number(options.timeoutMs) || 10 * 60 * 1000))
  const result = await runBlender(status.path, scriptPath, timeoutMs)
  const manifestPath = resolve(outDir, 'render-manifest.json')
  let manifest
  if (existsSync(manifestPath)) {
    try { manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) } catch { manifest = undefined }
  }
  const files = Array.isArray(manifest?.files)
    ? manifest.files.map((file) => {
        const path = resolve(outDir, String(file.file))
        return { angle: Number(file.angle) || 0, path, bytes: existsSync(path) ? statSync(path).size : 0, exists: isFile(path) }
      })
    : []
  if (result.ok !== true || files.length === 0 || files.some((file) => file.exists !== true)) {
    return {
      ok: false,
      error: 'Blender 渲染失败。',
      code: result.code,
      timedOut: result.timedOut === true,
      log: (result.stdout + '\n' + result.stderr).trim().slice(-12000),
      outDir,
      scriptPath,
      manifestPath,
      files,
    }
  }
  return {
    ok: true,
    blender: status.version,
    path: status.path,
    outDir,
    scriptPath,
    manifestPath,
    angles: manifest.angles,
    engine: manifest.engine,
    samples: manifest.samples,
    width: manifest.width,
    height: manifest.height,
    files,
    log: (result.stdout + '\n' + result.stderr).trim().slice(-4000),
  }
}
