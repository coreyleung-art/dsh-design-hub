/**
 * 3D asset review pack — metadata and deterministic preflight.
 *
 * It does not render or author 3D scenes. It reads GLB/GLTF/OBJ/STL headers,
 * records meshes/triangles/materials/textures/animations, and checks handoff
 * risks. Preview stays in the shipped sidebar when a raster snapshot exists;
 * real-time 3D viewing is a separate client concern.
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, extname, isAbsolute, resolve } from 'node:path'

export const MODEL_FORMATS = ['glb', 'gltf', 'obj', 'stl', 'fbx', 'usdz', 'blend']
export const MODEL_EXTENSIONS = ['.glb', '.gltf', '.obj', '.stl', '.fbx', '.usdz', '.blend']

function formatOf(path) {
  const ext = extname(String(path)).toLowerCase()
  return ext.startsWith('.') ? ext.slice(1) : ext
}

function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function imageSize(buffer) {
  if (buffer.length >= 24 && buffer.readUInt32BE(0) === 0x89504e47) {
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20), mime: 'image/png' }
  }
  if (buffer.length >= 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2
    while (offset + 9 < buffer.length) {
      if (buffer[offset] !== 0xff) { offset += 1; continue }
      const marker = buffer[offset + 1]
      const length = buffer.readUInt16BE(offset + 2)
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { width: buffer.readUInt16BE(offset + 7), height: buffer.readUInt16BE(offset + 5), mime: 'image/jpeg' }
      }
      offset += 2 + length
    }
    return { width: 0, height: 0, mime: 'image/jpeg' }
  }
  if (buffer.length >= 30 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    const chunk = buffer.toString('ascii', 12, 16)
    if (chunk === 'VP8X' && buffer.length >= 30) {
      return { width: 1 + buffer.readUIntLE(24, 3), height: 1 + buffer.readUIntLE(27, 3), mime: 'image/webp' }
    }
    return { width: 0, height: 0, mime: 'image/webp' }
  }
  return { width: 0, height: 0, mime: 'application/octet-stream' }
}

function readImageBytes(image, bufferViews, bin, baseDir) {
  if (Number.isInteger(image.bufferView)) {
    const view = Array.isArray(bufferViews) ? bufferViews[image.bufferView] : undefined
    if (view === undefined || bin === undefined) return { warning: 'bufferView 无法解析（缺少 BIN 或视图越界）' }
    const start = number(view.byteOffset, 0)
    const length = number(view.byteLength, 0)
    if (start + length > bin.length) return { warning: '图片 bufferView 越界' }
    return { buffer: bin.subarray(start, start + length) }
  }
  if (typeof image.uri === 'string' && image.uri.startsWith('data:')) {
    const comma = image.uri.indexOf(',')
    if (comma < 0) return { warning: 'data URI 格式无效' }
    try {
      return { buffer: Buffer.from(image.uri.slice(comma + 1), 'base64') }
    } catch {
      return { warning: 'data URI 解码失败' }
    }
  }
  if (typeof image.uri === 'string' && image.uri !== '') {
    const imagePath = isAbsolute(image.uri) ? image.uri : resolve(baseDir, image.uri)
    if (!existsSync(imagePath)) return { warning: '外部图片不存在：' + image.uri }
    return { buffer: readFileSync(imagePath) }
  }
  return { warning: '图片没有 bufferView 或 uri' }
}

function textureDetailsOf(json, context) {
  const textures = Array.isArray(json.textures) ? json.textures : []
  const images = Array.isArray(json.images) ? json.images : []
  const materials = Array.isArray(json.materials) ? json.materials : []
  const bufferViews = Array.isArray(json.bufferViews) ? json.bufferViews : []
  const roles = [
    ['pbrMetallicRoughness.baseColorTexture', 'baseColor', 'srgb'],
    ['pbrMetallicRoughness.metallicRoughnessTexture', 'metallicRoughness', 'linear'],
    ['normalTexture', 'normal', 'linear'],
    ['occlusionTexture', 'occlusion', 'linear'],
    ['emissiveTexture', 'emissive', 'srgb'],
  ]
  const byKey = new Map()
  for (const material of materials) {
    for (const [field, role, colorSpace] of roles) {
      const index = field.split('.').reduce((value, key) => value?.[key], material)?.index
      if (!Number.isInteger(index) || !Number.isInteger(textures[index]?.source)) continue
      const imageIndex = textures[index].source
      const key = String(imageIndex) + ':' + colorSpace
      let entry = byKey.get(key)
      if (entry === undefined) {
        const image = images[imageIndex] || {}
        const read = readImageBytes(image, bufferViews, context.bin, context.baseDir)
        const size = read.buffer === undefined ? { width: 0, height: 0, mime: '' } : imageSize(read.buffer)
        entry = {
          name: typeof image.name === 'string' ? image.name : (typeof image.uri === 'string' ? image.uri : 'image-' + String(imageIndex)),
          imageIndex,
          width: size.width,
          height: size.height,
          mime: image.mimeType || size.mime || '',
          bytes: read.buffer === undefined ? 0 : read.buffer.length,
          colorSpace,
          roles: [],
          warning: read.warning || '',
        }
        byKey.set(key, entry)
      }
      if (!entry.roles.includes(role)) entry.roles.push(role)
    }
  }
  return Array.from(byKey.values())
}

function animationDetailsOf(json) {
  const animations = Array.isArray(json.animations) ? json.animations : []
  const accessors = Array.isArray(json.accessors) ? json.accessors : []
  return animations.slice(0, 64).map((animation, index) => {
    let duration = 0
    for (const sampler of Array.isArray(animation.samplers) ? animation.samplers : []) {
      const input = Number.isInteger(sampler.input) ? accessors[sampler.input] : undefined
      if (Array.isArray(input?.max) && Number.isFinite(Number(input.max[0]))) duration = Math.max(duration, Number(input.max[0]))
    }
    return {
      name: typeof animation.name === 'string' ? animation.name : 'animation-' + String(index),
      channels: Array.isArray(animation.channels) ? animation.channels.length : 0,
      duration: Math.round(duration * 1000) / 1000,
    }
  })
}

function gltfStats(json, format, context = {}) {
  const meshes = Array.isArray(json.meshes) ? json.meshes : []
  const accessors = Array.isArray(json.accessors) ? json.accessors : []
  const materials = Array.isArray(json.materials) ? json.materials : []
  const textures = Array.isArray(json.textures) ? json.textures : []
  const images = Array.isArray(json.images) ? json.images : []
  const animations = Array.isArray(json.animations) ? json.animations : []
  const skins = Array.isArray(json.skins) ? json.skins : []
  const nodes = Array.isArray(json.nodes) ? json.nodes : []
  let vertices = 0
  let triangles = 0
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (const mesh of meshes) {
    for (const primitive of Array.isArray(mesh.primitives) ? mesh.primitives : []) {
      const mode = primitive.mode === undefined ? 4 : primitive.mode
      if (mode !== 4) continue
      const positionIndex = primitive.attributes?.POSITION
      const position = Number.isInteger(positionIndex) ? accessors[positionIndex] : undefined
      const indices = Number.isInteger(primitive.indices) ? accessors[primitive.indices] : undefined
      const vertexCount = number(position?.count, 0)
      const triangleCount = indices === undefined ? Math.floor(vertexCount / 3) : Math.floor(number(indices.count, 0) / 3)
      vertices += vertexCount
      triangles += triangleCount
      if (Array.isArray(position?.min) && Array.isArray(position?.max)) {
        for (let index = 0; index < 3; index += 1) {
          min[index] = Math.min(min[index], number(position.min[index], 0))
          max[index] = Math.max(max[index], number(position.max[index], 0))
        }
      }
    }
  }
  const bounds = min[0] === Infinity ? undefined : { min, max }
  const extents = bounds === undefined ? undefined : max.map((value, index) => value - min[index])
  const center = bounds === undefined ? undefined : max.map((value, index) => (value + min[index]) / 2)
  const generator = typeof json.asset?.generator === 'string' ? json.asset.generator : ''
  const extras = json.asset?.extras !== null && typeof json.asset?.extras === 'object' ? json.asset.extras : {}
  const units = typeof extras.units === 'string' ? extras.units : ''
  const upAxis = typeof extras.upAxis === 'string' ? extras.upAxis : ''
  const forwardAxis = typeof extras.forwardAxis === 'string' ? extras.forwardAxis : ''
  const lodMeshes = meshes.filter((mesh) => /lod/i.test(String(mesh.name || ''))).length
  const lodNodes = nodes.filter((node) => /lod/i.test(String(node.name || ''))).length
  const lodExtensions = Array.isArray(extras.MSFT_lod) ? extras.MSFT_lod.length : 0
  const textureDetails = textureDetailsOf(json, context)
  const animationDetails = animationDetailsOf(json)
  const hasTangents = meshes.some((mesh) => (Array.isArray(mesh.primitives) ? mesh.primitives : []).some((primitive) => Number.isInteger(primitive.attributes?.TANGENT)))
  const materialDetails = materials.slice(0, 64).map((material, index) => {
    const pbr = material.pbrMetallicRoughness || {}
    return {
      name: typeof material.name === 'string' ? material.name : 'material-' + String(index),
      alphaMode: typeof material.alphaMode === 'string' ? material.alphaMode : 'OPAQUE',
      doubleSided: material.doubleSided === true,
      baseColorTexture: Number.isInteger(pbr.baseColorTexture?.index),
      normalTexture: Number.isInteger(material.normalTexture?.index),
      metallicRoughnessTexture: Number.isInteger(pbr.metallicRoughnessTexture?.index),
      occlusionTexture: Number.isInteger(material.occlusionTexture?.index),
      emissiveTexture: Number.isInteger(material.emissiveTexture?.index),
      hasTangents,
    }
  })
  return {
    format,
    version: typeof json.asset?.version === 'string' ? json.asset.version : '',
    generator,
    meshes: meshes.length,
    nodes: nodes.length,
    vertices,
    triangles,
    materials: materials.length,
    textures: textures.length,
    images: images.length,
    animations: animations.length,
    skins: skins.length,
    lods: lodMeshes + lodNodes + lodExtensions,
    lodDetails: [
      ...meshes.filter((mesh) => /lod/i.test(String(mesh.name || ''))).map((mesh) => String(mesh.name)),
      ...nodes.filter((node) => /lod/i.test(String(node.name || ''))).map((node) => String(node.name)),
    ].slice(0, 32),
    extensionsUsed: Array.isArray(json.extensionsUsed) ? json.extensionsUsed.slice(0, 40) : [],
    units,
    upAxis,
    forwardAxis,
    bounds,
    extents,
    center,
    textureDetails,
    animationDetails,
    materialDetails,
  }
}

function inspectGlb(path) {
  const buffer = readFileSync(path)
  if (buffer.length < 20 || buffer.readUInt32LE(0) !== 0x46546c67) throw new Error('不是合法 GLB：magic 不匹配')
  const version = buffer.readUInt32LE(4)
  const totalLength = buffer.readUInt32LE(8)
  if (totalLength > buffer.length) throw new Error('GLB 声明长度超过文件大小')
  let offset = 12
  let json
  let bin
  while (offset + 8 <= buffer.length) {
    const chunkLength = buffer.readUInt32LE(offset)
    const chunkType = buffer.readUInt32LE(offset + 4)
    const start = offset + 8
    const end = start + chunkLength
    if (end > buffer.length) break
    if (chunkType === 0x4e4f534a) json = JSON.parse(buffer.subarray(start, end).toString('utf8').trim())
    else if (chunkType === 0x004e4942) bin = buffer.subarray(start, end)
    offset = end
  }
  if (json === undefined) throw new Error('GLB 缺少 JSON chunk')
  return gltfStats(json, 'glb', { bin, baseDir: dirname(path) })
}

function inspectGltf(path) {
  return gltfStats(JSON.parse(readFileSync(path, 'utf8')), 'gltf', { baseDir: dirname(path) })
}

function emptyModel(format) {
  return {
    format,
    version: '',
    generator: '',
    meshes: 0,
    nodes: 0,
    vertices: 0,
    triangles: 0,
    materials: 0,
    textures: 0,
    images: 0,
    animations: 0,
    skins: 0,
    lods: 0,
    extensionsUsed: [],
    units: '',
    upAxis: '',
    forwardAxis: '',
    bounds: undefined,
    extents: undefined,
    center: undefined,
    textureDetails: [],
    animationDetails: [],
    materialDetails: [],
    lodDetails: [],
  }
}

function inspectObj(path) {
  const text = readFileSync(path, 'utf8')
  let vertices = 0
  let triangles = 0
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('v ')) vertices += 1
    else if (line.startsWith('f ')) {
      const parts = line.trim().split(/\s+/).slice(1)
      if (parts.length >= 3) triangles += parts.length - 2
    }
  }
  return Object.assign(emptyModel('obj'), { meshes: 1, nodes: 1, vertices, triangles })
}

function inspectStl(path) {
  const buffer = readFileSync(path)
  const ascii = buffer.subarray(0, Math.min(512, buffer.length)).toString('utf8').toLowerCase().includes('facet')
  if (ascii) {
    const text = buffer.toString('utf8')
    return Object.assign(emptyModel('stl'), { meshes: 1, nodes: 1, vertices: 0, triangles: (text.match(/\bfacet\s+normal\b/gi) || []).length })
  }
  const triangles = buffer.length >= 84 ? buffer.readUInt32LE(80) : 0
  return Object.assign(emptyModel('stl'), { meshes: 1, nodes: 1, vertices: triangles * 3, triangles })
}

export function inspectModel(path) {
  if (typeof path !== 'string' || path.trim() === '') return { ok: false, error: 'inspect 需要文件路径。' }
  if (!existsSync(path)) return { ok: false, error: '文件不存在：' + path }
  const stat = statSync(path)
  if (!stat.isFile()) return { ok: false, error: '不是普通文件：' + path }
  const format = formatOf(path)
  if (!MODEL_FORMATS.includes(format)) return { ok: false, error: '不支持的 3D 格式：' + format }
  try {
    let model
    if (format === 'glb') model = inspectGlb(path)
    else if (format === 'gltf') model = inspectGltf(path)
    else if (format === 'obj') model = inspectObj(path)
    else if (format === 'stl') model = inspectStl(path)
    else model = emptyModel(format)
    model.bytes = stat.size
    model.path = path
    return { ok: true, model, warnings: format === 'fbx' || format === 'usdz' || format === 'blend' ? ['该格式只登记元数据，未解析网格统计。'] : [] }
  } catch (error) {
    return { ok: false, error: String(error && error.message ? error.message : error) }
  }
}

export function preflightModel(input = {}) {
  const model = input !== null && typeof input === 'object' ? input : {}
  const findings = []
  const format = typeof model.format === 'string' ? model.format : ''
  if (!MODEL_FORMATS.includes(format)) findings.push({ ruleId: 'model.format', severity: 'error', where: 'model.format', expected: MODEL_FORMATS.join(' / '), actual: format || 'missing', fix: '登记 glb/gltf/obj/stl 等受支持格式。' })
  if (!(number(model.bytes, 0) > 0)) findings.push({ ruleId: 'model.file', severity: 'error', where: 'model.bytes', expected: '> 0', actual: String(model.bytes || 0), fix: '确认文件存在且非空。' })
  if (number(model.triangles, 0) > 5_000_000) findings.push({ ruleId: 'model.triangles', severity: 'error', where: 'model.triangles', expected: '<= 5,000,000', actual: String(model.triangles), fix: '减面或拆分资产，按平台预算优化。' })
  else if (number(model.triangles, 0) > 2_000_000) findings.push({ ruleId: 'model.triangles', severity: 'warning', where: 'model.triangles', expected: '<= 2,000,000 for review', actual: String(model.triangles), fix: '生成 LOD 或减面后复审。' })
  if (number(model.textures, 0) > 64) findings.push({ ruleId: 'model.textures', severity: 'warning', where: 'model.textures', expected: '<= 64', actual: String(model.textures), fix: '合并图集或压缩贴图。' })
  if (number(model.materials, 0) > 32) findings.push({ ruleId: 'model.materials', severity: 'warning', where: 'model.materials', expected: '<= 32', actual: String(model.materials), fix: '合并材质，减少 draw call。' })
  if (typeof model.units !== 'string' || model.units === '') findings.push({ ruleId: 'model.units', severity: 'warning', where: 'model.units', expected: 'm / cm / mm', actual: 'missing', fix: '在资产或导出说明中声明单位，避免场景比例错误。' })
  if (model.bounds === undefined) findings.push({ ruleId: 'model.bounds', severity: 'info', where: 'model.bounds', expected: 'min/max', actual: 'missing', fix: '补充包围盒，便于相机 framing 与碰撞检查。' })
  if (number(model.lods, 0) === 0) findings.push({ ruleId: 'model.lod', severity: 'info', where: 'model.lods', expected: '>= 1 for realtime', actual: '0', fix: '实时场景准备 LOD0/LOD1。' })
  if (number(model.animations, 0) > 0 && number(model.skins, 0) === 0) findings.push({ ruleId: 'model.animation', severity: 'info', where: 'model.animations', expected: 'skin/clip metadata', actual: 'animation without skin', fix: '确认动画是对象动画还是骨骼动画。' })
  const textureDetails = Array.isArray(model.textureDetails) ? model.textureDetails : []
  for (const [index, texture] of textureDetails.entries()) {
    const where = 'textures[' + String(index) + ']'
    if (texture.warning) findings.push({ ruleId: 'model.texture-data', severity: 'warning', where, expected: 'readable image data', actual: texture.warning, fix: '补齐内嵌图片/外部贴图路径。' })
    if (!(number(texture.width, 0) > 0) || !(number(texture.height, 0) > 0)) {
      findings.push({ ruleId: 'model.texture-size', severity: 'info', where, expected: 'width/height', actual: 'unknown', fix: '确认贴图可读并记录尺寸。' })
    } else {
      const longest = Math.max(number(texture.width, 0), number(texture.height, 0))
      if (longest < 512) findings.push({ ruleId: 'model.texture-resolution', severity: 'warning', where, expected: '>= 512px', actual: String(texture.width) + '×' + String(texture.height), fix: '换更高分辨率贴图，或确认远景 LOD 可接受。' })
      if (longest > 8192) findings.push({ ruleId: 'model.texture-resolution', severity: 'warning', where, expected: '<= 8192px', actual: String(texture.width) + '×' + String(texture.height), fix: '压缩/降采样贴图，确认目标 GPU 支持。' })
    }
  }
  if (Array.isArray(model.extents) && model.extents.length === 3 && Math.max(...model.extents.map((entry) => number(entry, 0))) > 1000) {
    findings.push({ ruleId: 'model.extents', severity: 'warning', where: 'model.extents', expected: '<= 1000 units', actual: model.extents.join(' × '), fix: '检查单位与缩放；游戏/实时场景通常以米或厘米交付。' })
  }
  if (number(model.animations, 0) > 0 && Array.isArray(model.animationDetails) && model.animationDetails.length === 0) {
    findings.push({ ruleId: 'model.animation-metadata', severity: 'info', where: 'model.animationDetails', expected: 'clip names/durations', actual: 'missing', fix: '补充动画片段名称与时长，便于引擎导入。' })
  }
  const materialDetails = Array.isArray(model.materialDetails) ? model.materialDetails : []
  for (const [index, material] of materialDetails.entries()) {
    if (material.normalTexture === true && material.hasTangents === false) {
      findings.push({ ruleId: 'model.normal-tangent', severity: 'info', where: 'materials[' + String(index) + ']', expected: 'TANGENT attribute or derivative-safe pipeline', actual: 'normal texture without TANGENT', fix: '导入端确认切线空间；必要时导出 TANGENT 或使用兼容的法线贴图流程。' })
    }
    if (material.alphaMode === 'BLEND') {
      findings.push({ ruleId: 'model.alpha-blend', severity: 'info', where: 'materials[' + String(index) + ']', expected: 'MASK/OPAQUE unless transparency required', actual: 'BLEND', fix: '确认透明排序与性能；不需要透明时改为 MASK/OPAQUE。' })
    }
  }
  const errors = findings.filter((entry) => entry.severity === 'error').length
  const warnings = findings.filter((entry) => entry.severity === 'warning').length
  return {
    ok: true,
    verdict: errors > 0 ? 'fail' : warnings > 0 ? 'warn' : 'pass',
    score: Math.max(0, Math.min(100, 100 - errors * 20 - warnings * 8)),
    model: {
      format,
      bytes: number(model.bytes, 0),
      meshes: number(model.meshes, 0),
      vertices: number(model.vertices, 0),
      triangles: number(model.triangles, 0),
      materials: number(model.materials, 0),
      textures: number(model.textures, 0),
      animations: number(model.animations, 0),
      lods: number(model.lods, 0),
      units: typeof model.units === 'string' ? model.units : '',
      upAxis: typeof model.upAxis === 'string' ? model.upAxis : '',
      forwardAxis: typeof model.forwardAxis === 'string' ? model.forwardAxis : '',
    },
    findings,
    counts: { errors, warnings, infos: findings.length - errors - warnings },
    manual: [
      '检查法线、UV、材质通道与贴图色彩空间',
      '检查模型单位、轴向、原点与包围盒',
      '检查 LOD、动画片段、骨骼与顶点数预算',
      '检查贴图/模型/字体授权与来源',
    ],
  }
}

export function renderModelInspect(value) {
  if (value === null || value === undefined || value.ok !== true) return '# 3D inspect\n\n' + String(value?.error || 'No result.')
  const model = value.model
  const lines = [
    '# 3D inspect · ' + String(model.format).toUpperCase(),
    '',
    '- bytes: ' + String(model.bytes),
    '- meshes: ' + String(model.meshes) + ' · nodes: ' + String(model.nodes),
    '- vertices: ' + String(model.vertices) + ' · triangles: ' + String(model.triangles),
    '- materials: ' + String(model.materials) + ' · textures: ' + String(model.textures),
    '- animations: ' + String(model.animations) + ' · skins: ' + String(model.skins) + ' · lods: ' + String(model.lods),
    '- units: ' + (model.units || 'missing') + ' · up: ' + (model.upAxis || 'unknown') + ' · forward: ' + (model.forwardAxis || 'unknown'),
    '- generator: ' + (model.generator || 'unknown'),
  ]
  if (Array.isArray(model.extents) && model.extents.length === 3) lines.push('- extents: ' + model.extents.join(' × '))
  if (Array.isArray(model.lodDetails) && model.lodDetails.length > 0) lines.push('- LOD names: ' + model.lodDetails.join(', '))
  if (Array.isArray(model.animationDetails) && model.animationDetails.length > 0) {
    lines.push('', '## Animation clips')
    for (const clip of model.animationDetails.slice(0, 12)) lines.push('- ' + clip.name + ' · ' + String(clip.channels) + ' channels · ' + String(clip.duration) + 's')
  }
  if (Array.isArray(model.textureDetails) && model.textureDetails.length > 0) {
    lines.push('', '## Textures')
    for (const texture of model.textureDetails.slice(0, 16)) {
      lines.push('- ' + texture.name + ' · ' + String(texture.width) + '×' + String(texture.height) + ' · ' + texture.colorSpace + ' · ' + texture.roles.join('/') + (texture.warning ? ' · ' + texture.warning : ''))
    }
  }
  if (Array.isArray(value.warnings) && value.warnings.length > 0) {
    lines.push('', '## Warnings')
    for (const warning of value.warnings) lines.push('- ' + warning)
  }
  return lines.join('\n')
}

export function renderModelPreflight(value) {
  if (value === null || value === undefined || value.ok !== true) return '# 3D preflight\n\n' + String(value?.error || 'No result.')
  const lines = [
    '# 3D preflight · ' + String(value.verdict).toUpperCase(),
    '',
    '- score: ' + String(value.score) + '/100',
    '- errors: ' + String(value.counts.errors) + ' · warnings: ' + String(value.counts.warnings),
  ]
  for (const item of value.findings) lines.push('- [' + item.severity + '] `' + item.ruleId + '` ' + item.where + ' · expected ' + item.expected + ' · actual ' + item.actual)
  if (value.manual.length > 0) {
    lines.push('', '## Manual')
    for (const item of value.manual) lines.push('- ' + item)
  }
  return lines.join('\n')
}
