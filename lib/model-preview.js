/**
 * Dependency-free 3D turntable snapshots.
 *
 * Reads GLB/GLTF/OBJ/STL geometry and draws four orthographic views into one
 * SVG contact sheet. It is a geometry preview, not a PBR renderer: no textures,
 * lighting rigs, shadows or real-time viewing.
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, isAbsolute, resolve } from 'node:path'

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function readGlb(path) {
  const buffer = readFileSync(path)
  if (buffer.length < 20 || buffer.readUInt32LE(0) !== 0x46546c67) throw new Error('不是合法 GLB')
  let offset = 12
  let json
  let bin
  while (offset + 8 <= buffer.length) {
    const length = buffer.readUInt32LE(offset)
    const type = buffer.readUInt32LE(offset + 4)
    const start = offset + 8
    const end = start + length
    if (end > buffer.length) break
    if (type === 0x4e4f534a) json = JSON.parse(buffer.subarray(start, end).toString('utf8').trim())
    else if (type === 0x004e4942) bin = buffer.subarray(start, end)
    offset = end
  }
  if (json === undefined) throw new Error('GLB 缺少 JSON')
  return { json, bin }
}

function readDataUri(uri) {
  const comma = uri.indexOf(',')
  if (comma < 0) throw new Error('data URI 无效')
  return Buffer.from(uri.slice(comma + 1), 'base64')
}

function buffersOf(json, baseDir, bin) {
  const buffers = Array.isArray(json.buffers) ? json.buffers : []
  return buffers.map((entry, index) => {
    if (index === 0 && bin !== undefined) return bin
    if (typeof entry.uri !== 'string') return Buffer.alloc(0)
    if (entry.uri.startsWith('data:')) return readDataUri(entry.uri)
    const path = isAbsolute(entry.uri) ? entry.uri : resolve(baseDir, entry.uri)
    return existsSync(path) ? readFileSync(path) : Buffer.alloc(0)
  })
}

const COMPONENT = {
  5120: { size: 1, read: (buffer, offset) => buffer.readInt8(offset), array: Int8Array },
  5121: { size: 1, read: (buffer, offset) => buffer.readUInt8(offset), array: Uint8Array },
  5122: { size: 2, read: (buffer, offset) => buffer.readInt16LE(offset), array: Int16Array },
  5123: { size: 2, read: (buffer, offset) => buffer.readUInt16LE(offset), array: Uint16Array },
  5125: { size: 4, read: (buffer, offset) => buffer.readUInt32LE(offset), array: Uint32Array },
  5126: { size: 4, read: (buffer, offset) => buffer.readFloatLE(offset), array: Float32Array },
}
const TYPE_SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }

function accessorValues(json, index, buffers) {
  const accessor = Array.isArray(json.accessors) ? json.accessors[index] : undefined
  if (accessor === undefined) return undefined
  const view = Array.isArray(json.bufferViews) ? json.bufferViews[accessor.bufferView] : undefined
  if (view === undefined) return undefined
  const buffer = buffers[view.buffer]
  if (buffer === undefined) return undefined
  const component = COMPONENT[accessor.componentType]
  const width = TYPE_SIZE[accessor.type]
  if (component === undefined || width === undefined) return undefined
  const stride = Number.isInteger(view.byteStride) ? view.byteStride : component.size * width
  const start = (Number(view.byteOffset) || 0) + (Number(accessor.byteOffset) || 0)
  const count = Number(accessor.count) || 0
  const values = new Array(count)
  for (let row = 0; row < count; row += 1) {
    const base = start + row * stride
    const item = new Array(width)
    for (let column = 0; column < width; column += 1) item[column] = component.read(buffer, base + column * component.size)
    values[row] = width === 1 ? item[0] : item
  }
  return values
}

function identity() {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
}

function multiply(left, right) {
  const out = new Array(16).fill(0)
  for (let row = 0; row < 4; row += 1) {
    for (let column = 0; column < 4; column += 1) {
      for (let k = 0; k < 4; k += 1) out[row * 4 + column] += left[row * 4 + k] * right[k * 4 + column]
    }
  }
  return out
}

function nodeMatrix(node) {
  if (Array.isArray(node.matrix) && node.matrix.length === 16) return node.matrix.map(Number)
  const translation = Array.isArray(node.translation) ? node.translation : [0, 0, 0]
  const scale = Array.isArray(node.scale) ? node.scale : [1, 1, 1]
  const [x, y, z, w] = Array.isArray(node.rotation) ? node.rotation : [0, 0, 0, 1]
  const rotation = [
    1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 0,
    2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 0,
    2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y), 0,
    0, 0, 0, 1,
  ]
  for (let index = 0; index < 4; index += 1) {
    rotation[index] *= scale[0]
    rotation[4 + index] *= scale[1]
    rotation[8 + index] *= scale[2]
  }
  rotation[12] = translation[0]
  rotation[13] = translation[1]
  rotation[14] = translation[2]
  return rotation
}

function applyMatrix(matrix, point) {
  const [x, y, z] = point
  return [
    matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12],
    matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13],
    matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14],
  ]
}

function gltfGeometry(json, bin, baseDir) {
  const buffers = buffersOf(json, baseDir, bin)
  const nodes = Array.isArray(json.nodes) ? json.nodes : []
  const meshes = Array.isArray(json.meshes) ? json.meshes : []
  const children = new Set()
  for (const node of nodes) for (const child of Array.isArray(node.children) ? node.children : []) children.add(child)
  const roots = nodes.map((_node, index) => index).filter((index) => children.has(index) === false)
  const vertices = []
  const triangles = []
  function addMesh(meshIndex, matrix) {
    const mesh = meshes[meshIndex]
    if (mesh === undefined) return
    for (const primitive of Array.isArray(mesh.primitives) ? mesh.primitives : []) {
      if (primitive.mode !== undefined && primitive.mode !== 4) continue
      const positions = accessorValues(json, primitive.attributes?.POSITION, buffers)
      if (positions === undefined) continue
      const base = vertices.length
      for (const point of positions) vertices.push(applyMatrix(matrix, point))
      const indices = Number.isInteger(primitive.indices) ? accessorValues(json, primitive.indices, buffers) : undefined
      if (indices !== undefined) {
        for (let index = 0; index + 2 < indices.length; index += 3) triangles.push([base + indices[index], base + indices[index + 1], base + indices[index + 2]])
      } else {
        for (let index = 0; index + 2 < positions.length; index += 3) triangles.push([base + index, base + index + 1, base + index + 2])
      }
    }
  }
  function walk(index, parent) {
    const node = nodes[index]
    if (node === undefined) return
    const matrix = multiply(parent, nodeMatrix(node))
    if (Number.isInteger(node.mesh)) addMesh(node.mesh, matrix)
    for (const child of Array.isArray(node.children) ? node.children : []) walk(child, matrix)
  }
  if (nodes.length === 0) {
    meshes.forEach((_mesh, index) => addMesh(index, identity()))
  } else {
    for (const root of roots) walk(root, identity())
  }
  return { format: 'gltf', vertices, triangles }
}

function objGeometry(text) {
  const vertices = []
  const triangles = []
  const faces = []
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('v ')) {
      const parts = line.trim().split(/\s+/)
      vertices.push([Number(parts[1]) || 0, Number(parts[2]) || 0, Number(parts[3]) || 0])
    } else if (line.startsWith('f ')) {
      const parts = line.trim().split(/\s+/).slice(1).map((part) => {
        const index = Number(part.split('/')[0])
        return index < 0 ? vertices.length + index : index - 1
      }).filter((index) => Number.isInteger(index) && index >= 0 && index < vertices.length)
      if (parts.length >= 3) faces.push(parts)
    }
  }
  for (const face of faces) for (let index = 1; index + 1 < face.length; index += 1) triangles.push([face[0], face[index], face[index + 1]])
  return { format: 'obj', vertices, triangles }
}

function stlGeometry(buffer) {
  const ascii = buffer.subarray(0, Math.min(512, buffer.length)).toString('utf8').toLowerCase().includes('facet')
  const vertices = []
  const triangles = []
  if (ascii) {
    const text = buffer.toString('utf8')
    const points = []
    for (const match of text.matchAll(/vertex\s+(-?[\d.eE+]+)\s+(-?[\d.eE+]+)\s+(-?[\d.eE+]+)/g)) {
      points.push([Number(match[1]), Number(match[2]), Number(match[3])])
    }
    for (let index = 0; index + 2 < points.length; index += 3) {
      const base = vertices.length
      vertices.push(points[index], points[index + 1], points[index + 2])
      triangles.push([base, base + 1, base + 2])
    }
  } else {
    const count = buffer.length >= 84 ? buffer.readUInt32LE(80) : 0
    for (let index = 0; index < count; index += 1) {
      const offset = 84 + index * 50
      if (offset + 50 > buffer.length) break
      const base = vertices.length
      for (let vertex = 0; vertex < 3; vertex += 1) {
        const start = offset + 12 + vertex * 12
        vertices.push([buffer.readFloatLE(start), buffer.readFloatLE(start + 4), buffer.readFloatLE(start + 8)])
      }
      triangles.push([base, base + 1, base + 2])
    }
  }
  return { format: 'stl', vertices, triangles }
}

export function loadModelGeometry(path) {
  if (typeof path !== 'string' || path === '') return { ok: false, error: '需要模型路径。' }
  if (!existsSync(path)) return { ok: false, error: '文件不存在：' + path }
  if (!statSync(path).isFile()) return { ok: false, error: '不是普通文件：' + path }
  const ext = extname(path).toLowerCase()
  try {
    let geometry
    if (ext === '.glb') {
      const { json, bin } = readGlb(path)
      geometry = gltfGeometry(json, bin, dirname(path))
      geometry.format = 'glb'
    } else if (ext === '.gltf') {
      geometry = gltfGeometry(JSON.parse(readFileSync(path, 'utf8')), undefined, dirname(path))
      geometry.format = 'gltf'
    } else if (ext === '.obj') geometry = objGeometry(readFileSync(path, 'utf8'))
    else if (ext === '.stl') geometry = stlGeometry(readFileSync(path))
    else return { ok: false, error: '快照暂只支持 GLB / GLTF / OBJ / STL：' + ext }
    if (geometry.triangles.length === 0) return { ok: false, error: '没有可渲染的三角面。' }
    return { ok: true, geometry }
  } catch (error) {
    return { ok: false, error: String(error && error.message ? error.message : error) }
  }
}

function project(point, yaw, pitch) {
  const [x, y, z] = point
  const cosYaw = Math.cos(yaw)
  const sinYaw = Math.sin(yaw)
  const x1 = x * cosYaw - z * sinYaw
  const z1 = x * sinYaw + z * cosYaw
  const cosPitch = Math.cos(pitch)
  const sinPitch = Math.sin(pitch)
  const y2 = y * cosPitch - z1 * sinPitch
  const z2 = y * sinPitch + z1 * cosPitch
  return [x1, y2, z2]
}

function escapeXml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function renderModelSnapshot(path, options = {}) {
  const loaded = loadModelGeometry(path)
  if (loaded.ok !== true) return loaded
  const geometry = loaded.geometry
  const angles = Array.isArray(options.angles) && options.angles.length > 0 ? options.angles.slice(0, 8).map((angle) => Number(angle) || 0) : [0, 90, 180, 270]
  const width = Math.max(320, Math.min(2400, Number(options.width) || 960))
  const height = Math.max(180, Math.min(1200, Number(options.height) || 300))
  const panelWidth = width / angles.length
  const margin = 16
  const pitch = -Math.PI / 9
  const all = []
  for (const point of geometry.vertices) {
    for (const angle of angles) {
      const projected = project(point, angle * Math.PI / 180, pitch)
      all.push(projected[0], projected[1])
    }
  }
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (let index = 0; index + 1 < all.length; index += 2) {
    minX = Math.min(minX, all[index]); maxX = Math.max(maxX, all[index])
    minY = Math.min(minY, all[index + 1]); maxY = Math.max(maxY, all[index + 1])
  }
  const spanX = Math.max(0.0001, maxX - minX)
  const spanY = Math.max(0.0001, maxY - minY)
  const scale = Math.min((panelWidth - margin * 2) / spanX, (height - margin * 2 - 20) / spanY)
  const centerX = (minX + maxX) / 2
  const centerY = (minY + maxY) / 2

  const parts = []
  parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + String(width) + '" height="' + String(height) + '" viewBox="0 0 ' + String(width) + ' ' + String(height) + '">')
  parts.push('<rect width="100%" height="100%" fill="#f6f7f9"/>')
  const cap = 4000
  for (const [panel, angle] of angles.entries()) {
    const offsetX = panel * panelWidth + panelWidth / 2
    const offsetY = height / 2 + 6
    const projected = geometry.vertices.map((point) => {
      const value = project(point, angle * Math.PI / 180, pitch)
      return [offsetX + (value[0] - centerX) * scale, offsetY - (value[1] - centerY) * scale, value[2]]
    })
    const step = Math.max(1, Math.ceil(geometry.triangles.length / cap))
    const faces = []
    for (let index = 0; index < geometry.triangles.length; index += step) {
      const triangle = geometry.triangles[index]
      const a = projected[triangle[0]]
      const b = projected[triangle[1]]
      const c = projected[triangle[2]]
      if (a === undefined || b === undefined || c === undefined) continue
      const ux = b[0] - a[0]; const uy = b[1] - a[1]
      const vx = c[0] - a[0]; const vy = c[1] - a[1]
      const area = ux * vy - uy * vx
      if (Math.abs(area) < 0.01) continue
      const normal = Math.abs(area) / Math.max(1, Math.hypot(ux, uy) * Math.hypot(vx, vy))
      const light = 0.45 + 0.55 * Math.min(1, normal * 1.4)
      const lightness = Math.round(35 + light * 42)
      faces.push({ depth: (a[2] + b[2] + c[2]) / 3, points: [a, b, c], fill: 'hsl(212,14%,' + String(lightness) + '%)' })
    }
    faces.sort((left, right) => left.depth - right.depth)
    for (const face of faces) {
      parts.push('<polygon points="' + face.points.map((point) => String(Math.round(point[0] * 10) / 10) + ',' + String(Math.round(point[1] * 10) / 10)).join(' ') + '" fill="' + face.fill + '" stroke="rgba(20,30,45,.18)" stroke-width="0.35"/>')
    }
    parts.push('<text x="' + String(Math.round(offsetX)) + '" y="' + String(height - 8) + '" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" fill="#4a5568">' + escapeXml(String(angle) + '°') + '</text>')
  }
  parts.push('</svg>')
  const svg = parts.join('\n')

  const projectDir = typeof options.projectDir === 'string' && options.projectDir !== '' ? resolve(options.projectDir) : process.cwd()
  const safeBase = basename(path).replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 60) || 'model'
  const out = typeof options.out === 'string' && options.out !== ''
    ? (isAbsolute(options.out) ? options.out : resolve(projectDir, options.out))
    : resolve(projectDir, '.design-hub', 'workbench', 'previews', safeBase + '-turntable.svg')
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, svg + '\n', 'utf8')
  const relativePath = out.startsWith(projectDir) ? out.slice(projectDir.length + 1) : out
  return {
    ok: true,
    preview: {
      path: out,
      relativePath,
      format: geometry.format,
      angles,
      width,
      height,
      vertices: geometry.vertices.length,
      triangles: geometry.triangles.length,
      bytes: Buffer.byteLength(svg, 'utf8'),
    },
  }
}
