import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { PLUGIN_REGISTRY, isApprovedPlugin, registrySummary, validateRegistry } from './plugin-registry.js'

// 开发工具不是产品能力插件：保留 profile 依赖，但不进入能力登记/能力图。
const DEV_ONLY_PACKAGES = new Set(['@local/plugin-reloader'])

export function defaultProfilePath() {
  return join(homedir(), '.dsh', 'profiles', 'desktop', 'package.json')
}

function readJson(path) {
  try { return JSON.parse(readFileSync(path, 'utf8')) } catch { return undefined }
}

function walk(dir, out, depth = 0) {
  if (depth > 4) return
  let entries = []
  try { entries = readdirSync(dir, { withFileTypes: true }) } catch { return }
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === 'tests' || entry.name.startsWith('.')) continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) walk(path, out, depth + 1)
    else if (entry.name.endsWith('.js') || entry.name.endsWith('.mjs')) out.push(path)
  }
}

function discoverTools(dir) {
  const files = []
  walk(dir, files)
  const names = new Set()
  const known = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)+$/
  for (const file of files) {
    let text = ''
    try { text = readFileSync(file, 'utf8') } catch { continue }
    for (const match of text.matchAll(/\bname:\s*['"]([a-z][a-z0-9_]{2,60})['"]/g)) {
      if (known.test(match[1])) names.add(match[1])
    }
  }
  return Array.from(names).sort()
}

function discoverSkills(dir) {
  const files = []
  walk(dir, files)
  const names = new Set()
  for (const file of files) {
    let text = ''
    try { text = readFileSync(file, 'utf8') } catch { continue }
    for (const match of text.matchAll(/\b[A-Z0-9_]+_SKILL_NAME\s*=\s*['"]([a-z][a-z0-9-]+)['"]/g)) names.add(match[1])
  }
  return Array.from(names).sort()
}

function inferLayer(description) {
  const text = String(description || '').toLowerCase()
  if (/(unity|ui toolkit|uxml|uss)/.test(text)) return 'design-delivery'
  if (/(digital twin|twin|telemetry|asset tree|数字孪生|glb|gltf)/.test(text)) return 'digital-twin'
  if (/(3d print|printing|stl|slicer|fdm|print)/.test(text)) return 'fabrication'
  if (/(kicad|pcb|gerber|step|ifc|bim|cad|drc)/.test(text)) return 'engineering-review'
  if (/(connector|mcp|router|sidebar|aurora|ui shell)/.test(text)) return 'platform-infrastructure'
  if (/(event|reimbursement|merchant|product selling|sales)/.test(text)) return 'business-domain'
  if (/(learning|rules|progress|course)/.test(text)) return 'knowledge-productivity'
  if (/(design|token|canvas|artifact)/.test(text)) return 'design-core'
  return 'experimental'
}

function inferRole(name, description) {
  const text = String(description || '').toLowerCase()
  if (/unity/.test(text)) return 'unity-ui-adapter'
  if (/twin|数字孪生|glb|gltf/.test(text)) return 'digital-twin-workbench'
  if (/design/.test(text)) return 'design-capability'
  if (/connector/.test(text)) return 'connector'
  if (/event/.test(text)) return 'event-workbench'
  return basename(name).replace(/^@local\//, '')
}

export function scanProfile(profilePath = defaultProfilePath()) {
  const profile = readJson(profilePath)
  if (profile === undefined) return { ok: false, error: 'profile package.json 不可读：' + profilePath }
  const dependencies = profile.dependencies !== null && typeof profile.dependencies === 'object' ? profile.dependencies : {}
  const bundles = Array.isArray(profile.dsh?.profile?.bundles) ? profile.dsh.profile.bundles : []
  const packages = []
  const excluded = []
  for (const [name, spec] of Object.entries(dependencies)) {
    if (DEV_ONLY_PACKAGES.has(name)) { excluded.push(name); continue }
    const isLocal = name.startsWith('@local/') || String(spec).startsWith('link:')
    if (isLocal === false) continue
    const dir = String(spec).replace(/^link:/, '')
    const pkg = readJson(join(dir, 'package.json'))
    if (pkg === undefined) continue
    packages.push({
      name,
      dir,
      version: pkg.version || '',
      description: pkg.description || '',
      bundle: bundles.includes(name),
      client: Boolean(pkg.dsh?.client),
      tools: discoverTools(dir),
      skills: discoverSkills(dir),
    })
  }
  packages.sort((left, right) => left.name.localeCompare(right.name))
  return { ok: true, profilePath, profile: resolve(profilePath, '..'), bundles, packages, excluded }
}

function newRecord(pkg) {
  return {
    id: pkg.name.replace(/^@local\//, '').replace(/^dsh-/, ''),
    package: pkg.name,
    name: pkg.name.replace(/^@local\//, ''),
    version: pkg.version,
    layer: inferLayer(pkg.description),
    role: inferRole(pkg.name, pkg.description),
    domain: pkg.name.includes('design') || pkg.name.includes('unity') ? 'design' : 'platform',
    capabilities: (pkg.tools || []).slice(0, 6),
    tools: pkg.tools || [],
    skills: pkg.skills || [],
    associations: [{ type: 'profile', target: 'dsh-profile', note: '自动发现，待人工确认层级' }],
    installed: true,
    discovered: true,
    status: 'pending',
  }
}

export function syncProfileRegistry(profilePath = defaultProfilePath(), base = PLUGIN_REGISTRY) {
  const scanned = scanProfile(profilePath)
  if (scanned.ok !== true) return scanned
  const map = new Map(base.map((entry) => [entry.package, Object.assign({}, entry)]))
  const added = []
  const updated = []
  for (const pkg of scanned.packages) {
    const existing = map.get(pkg.name)
    if (existing === undefined) {
      const record = newRecord(pkg)
      map.set(pkg.name, record)
      added.push(record.id)
    } else {
      const before = JSON.stringify([existing.version, existing.tools, existing.skills, existing.installed])
      existing.version = pkg.version || existing.version
      existing.installed = true
      if (existing.status === undefined) existing.status = existing.discovered === true ? 'pending' : 'approved'
      if (Array.isArray(existing.tools) && existing.tools.length === 0 && pkg.tools.length > 0) existing.tools = pkg.tools
      if (Array.isArray(existing.skills) && existing.skills.length === 0 && pkg.skills.length > 0) existing.skills = pkg.skills
      if (Array.isArray(existing.capabilities) && existing.capabilities.length === 0) existing.capabilities = pkg.tools.length > 0 ? pkg.tools.slice(0, 6) : ['plugin']
      const after = JSON.stringify([existing.version, existing.tools, existing.skills, existing.installed])
      if (before !== after) updated.push(existing.id)
    }
  }
  const removed = []
  for (const entry of map.values()) {
    const present = scanned.packages.some((pkg) => pkg.name === entry.package)
    if (present === false) {
      if (entry.installed !== false) removed.push(entry.id)
      entry.installed = false
    }
  }
  const registry = Array.from(map.values())
  const installed = registry.filter((entry) => entry.installed !== false)
  const validation = validateRegistry(installed, scanned.packages.map((pkg) => pkg.name))
  return {
    ok: validation.ok,
    profilePath: scanned.profilePath,
    registry,
    summary: registrySummary(registry),
    validation,
    added,
    removed,
    updated,
    excluded: scanned.excluded,
    discovered: scanned.packages.filter((pkg) => base.every((entry) => entry.package !== pkg.name)).map((pkg) => pkg.name),
  }
}

export function pluginBoardGraph(registry) {
  const active = registry.filter((entry) => isApprovedPlugin(entry))
  const nodes = active.map((entry, index) => ({
    id: 'plugin-' + entry.id,
    kind: 'component',
    refId: entry.id,
    label: entry.name + (entry.discovered === true ? ' [new]' : ''),
    x: (index % 3) * 300,
    y: Math.floor(index / 3) * 150,
    w: 260,
    h: 110,
  }))
  const edgeKinds = { extends: 'derived-from', 'delivers-to': 'uses', uses: 'uses', provides: 'uses', 'depends-on': 'depends-on', contains: 'contains' }
  const ids = new Set(active.map((entry) => entry.id))
  const edges = []
  for (const entry of active) {
    for (const association of entry.associations || []) {
      if (ids.has(association.target) === false) continue
      edges.push({ id: 'edge-' + entry.id + '-' + association.target, from: 'plugin-' + entry.id, to: 'plugin-' + association.target, kind: edgeKinds[association.type] || 'uses', label: association.type })
    }
  }
  return { nodes, edges }
}

export function syncPluginBoard(hub, projectDir, registry, title = 'Plugin Capability Map') {
  if (hub === undefined || hub === null) return { ok: false, error: 'designHub 服务不可用。' }
  const graph = pluginBoardGraph(registry)
  const listed = hub.boards.list(projectDir)
  const existing = Array.isArray(listed.boards) ? listed.boards.find((board) => board.title === title) : undefined
  if (existing !== undefined) {
    const saved = hub.boards.save(Object.assign({}, existing, { nodes: graph.nodes, edges: graph.edges }), projectDir)
    if (saved !== undefined && saved.board !== undefined) return { ok: true, board: saved.board, nodes: graph.nodes.length, edges: graph.edges.length, mode: 'updated' }
  }
  const created = hub.boards.create({ title, nodes: graph.nodes, edges: graph.edges }, projectDir)
  if (created === undefined || created.board === undefined) return { ok: false, error: '画布创建失败。' }
  return { ok: true, board: created.board, nodes: graph.nodes.length, edges: graph.edges.length, mode: 'created' }
}
