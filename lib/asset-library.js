import { DatabaseSync } from 'node:sqlite'
import { createHash, randomUUID } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, extname, isAbsolute, join, resolve } from 'node:path'
import { ensureThumbnail } from './thumbs.js'
import { compareProvenance, extractImageProvenance } from './run-ops.js'

export const ASSET_LIBRARY_VERSION = 1
export const ASSET_KINDS = ['image', 'video', 'doc', 'html', 'model3d', 'print', 'tokens', 'prototype', 'evidence', 'source', 'other']
export const ASSET_STATUSES = ['draft', 'candidate', 'approved', 'restricted', 'archived']
export const RIGHTS_STATUSES = ['clear', 'needs-review', 'restricted', 'expired', 'unknown']

const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.obj': 'model/obj', '.stl': 'model/stl',
  '.html': 'text/html', '.htm': 'text/html', '.pdf': 'application/pdf', '.md': 'text/markdown', '.json': 'application/json',
  '.csv': 'text/csv', '.txt': 'text/plain', '.zip': 'application/zip', '.3mf': 'model/3mf',
}

const dbCache = new Map()

function now() { return new Date().toISOString() }
function id(prefix) { return prefix + '_' + randomUUID().replace(/-/g, '').slice(0, 26) }
function sha256(buffer) { return createHash('sha256').update(buffer).digest('hex') }
function safeJson(value, fallback) { try { return JSON.stringify(value ?? fallback) } catch { return JSON.stringify(fallback) } }
function parseJson(value, fallback) { try { return value === null || value === undefined || value === '' ? fallback : JSON.parse(value) } catch { return fallback } }
function resolveRoot(projectDir) { return resolve(typeof projectDir === 'string' && projectDir.trim() !== '' ? projectDir : process.cwd()) }
function libraryRoot(explicit) {
  if (typeof explicit === 'string' && explicit.trim() !== '') return resolve(explicit)
  if (typeof process.env.DSH_DESIGN_LIBRARY === 'string' && process.env.DSH_DESIGN_LIBRARY.trim() !== '') return resolve(process.env.DSH_DESIGN_LIBRARY)
  const home = typeof process.env.DSH_HOME === 'string' && process.env.DSH_HOME.trim() !== '' ? process.env.DSH_HOME : join(homedir(), '.dsh')
  return join(home, 'design-hub', 'library')
}

export function libraryPaths(root) {
  const base = libraryRoot(root)
  return {
    root: base,
    db: join(base, 'index.sqlite'),
    blobs: join(base, 'blobs', 'sha256'),
    thumbs: join(base, 'thumbs'),
    exports: join(base, 'exports'),
    backups: join(base, 'backups'),
  }
}

function openDb(root) {
  const paths = libraryPaths(root)
  if (dbCache.has(paths.db)) return dbCache.get(paths.db)
  mkdirSync(paths.root, { recursive: true })
  mkdirSync(paths.blobs, { recursive: true })
  mkdirSync(paths.thumbs, { recursive: true })
  mkdirSync(paths.exports, { recursive: true })
  mkdirSync(paths.backups, { recursive: true })
  const db = new DatabaseSync(paths.db)
  db.exec('PRAGMA journal_mode = WAL')
  db.exec('PRAGMA busy_timeout = 5000')
  db.exec('PRAGMA foreign_keys = ON')
  db.exec(`
    CREATE TABLE IF NOT EXISTS assets (
      id TEXT PRIMARY KEY,
      legacy_id TEXT UNIQUE,
      kind TEXT NOT NULL,
      subtype TEXT,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT NOT NULL,
      current_revision_id TEXT,
      primary_file_id TEXT,
      primary_hash TEXT,
      bytes INTEGER NOT NULL DEFAULT 0,
      mime TEXT,
      design_system_id TEXT,
      rights_status TEXT NOT NULL DEFAULT 'unknown',
      rights_json TEXT NOT NULL DEFAULT '{}',
      source_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_assets_updated ON assets(updated_at DESC);
    CREATE INDEX IF NOT EXISTS idx_assets_kind ON assets(kind);
    CREATE INDEX IF NOT EXISTS idx_assets_status ON assets(status);
    CREATE INDEX IF NOT EXISTS idx_assets_hash ON assets(primary_hash);

    CREATE TABLE IF NOT EXISTS revisions (
      id TEXT PRIMARY KEY,
      asset_id TEXT NOT NULL,
      parent_revision_id TEXT,
      note TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY(asset_id) REFERENCES assets(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_revisions_asset ON revisions(asset_id, created_at);

    CREATE TABLE IF NOT EXISTS files (
      id TEXT PRIMARY KEY,
      revision_id TEXT NOT NULL,
      role TEXT NOT NULL,
      blob_hash TEXT NOT NULL,
      rel_path TEXT NOT NULL,
      bytes INTEGER NOT NULL,
      mime TEXT,
      width INTEGER,
      height INTEGER,
      duration REAL,
      FOREIGN KEY(revision_id) REFERENCES revisions(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_files_revision ON files(revision_id);
    CREATE INDEX IF NOT EXISTS idx_files_hash ON files(blob_hash);

    CREATE TABLE IF NOT EXISTS tags (
      asset_id TEXT NOT NULL,
      tag TEXT NOT NULL,
      PRIMARY KEY(asset_id, tag),
      FOREIGN KEY(asset_id) REFERENCES assets(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS collections (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS collection_items (
      collection_id TEXT NOT NULL,
      asset_id TEXT NOT NULL,
      added_at TEXT NOT NULL,
      PRIMARY KEY(collection_id, asset_id),
      FOREIGN KEY(collection_id) REFERENCES collections(id) ON DELETE CASCADE,
      FOREIGN KEY(asset_id) REFERENCES assets(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS relations (
      id TEXT PRIMARY KEY,
      from_asset TEXT NOT NULL,
      type TEXT NOT NULL,
      to_asset TEXT NOT NULL,
      note TEXT,
      created_at TEXT NOT NULL,
      UNIQUE(from_asset, type, to_asset)
    );
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      workspace_path TEXT NOT NULL UNIQUE,
      name TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS project_assets (
      project_id TEXT NOT NULL,
      asset_id TEXT NOT NULL,
      pinned_revision_id TEXT,
      local_name TEXT,
      role TEXT,
      added_at TEXT NOT NULL,
      PRIMARY KEY(project_id, asset_id, role),
      FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY(asset_id) REFERENCES assets(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS asset_events (
      id TEXT PRIMARY KEY,
      asset_id TEXT,
      type TEXT NOT NULL,
      payload_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );
    CREATE VIRTUAL TABLE IF NOT EXISTS asset_fts USING fts5(
      asset_id UNINDEXED,
      title,
      description,
      tags
    );
  `)
  for (const column of ['favorite', 'cover']) {
    try { db.exec('ALTER TABLE assets ADD COLUMN ' + column + ' INTEGER NOT NULL DEFAULT 0') } catch (error) { /* already exists */ }
  }
  dbCache.set(paths.db, db)
  return db
}

function ftsUpsert(db, asset) {
  db.prepare('DELETE FROM asset_fts WHERE asset_id = ?').run(asset.id)
  db.prepare('INSERT INTO asset_fts(asset_id, title, description, tags) VALUES (?, ?, ?, ?)')
    .run(asset.id, asset.title || '', asset.description || '', (asset.tags || []).join(' '))
}

function event(db, assetId, type, payload) {
  db.prepare('INSERT INTO asset_events(id, asset_id, type, payload_json, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(id('evt'), assetId || null, type, safeJson(payload, {}), now())
}

function blobPath(paths, hash) { return join(paths.blobs, hash.slice(0, 2), hash.slice(2, 4), hash) }
function blobRel(hash) { return join('blobs', 'sha256', hash.slice(0, 2), hash.slice(2, 4), hash) }

function readSource(path, projectDir) {
  const candidate = isAbsolute(path) ? path : resolve(projectDir, path)
  if (existsSync(candidate) === false) return null
  const stat = statSync(candidate)
  if (!stat.isFile()) return null
  const bytes = readFileSync(candidate)
  return { path: candidate, bytes, hash: sha256(bytes), size: stat.size }
}

function assetSummary(row) {
  if (row === undefined) return null
  return {
    id: row.id,
    kind: row.kind,
    subtype: row.subtype || '',
    title: row.title,
    description: row.description || '',
    status: row.status,
    currentRevisionId: row.current_revision_id,
    primaryFileId: row.primary_file_id,
    primaryHash: row.primary_hash,
    bytes: row.bytes,
    mime: row.mime || '',
    designSystemId: row.design_system_id || '',
    rights: parseJson(row.rights_json, {}),
    rightsStatus: row.rights_status,
    favorite: row.favorite === 1,
    cover: row.cover === 1,
    source: parseJson(row.source_json, {}),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function getTags(db, assetId) {
  return db.prepare('SELECT tag FROM tags WHERE asset_id = ? ORDER BY tag').all(assetId).map((row) => row.tag)
}

function getProjectsForAsset(db, assetId) {
  return db.prepare(`
    SELECT p.workspace_path AS workspacePath, pa.pinned_revision_id AS pinnedRevisionId,
           pa.local_name AS localName, pa.role AS role
    FROM project_assets pa JOIN projects p ON p.id = pa.project_id
    WHERE pa.asset_id = ? ORDER BY p.workspace_path
  `).all(assetId)
}

function ensureProject(db, projectDir) {
  const workspace = resolveRoot(projectDir)
  const existing = db.prepare('SELECT * FROM projects WHERE workspace_path = ?').get(workspace)
  if (existing !== undefined) return existing
  const project = { id: id('prj'), workspace_path: workspace, name: basename(workspace), created_at: now() }
  db.prepare('INSERT INTO projects(id, workspace_path, name, created_at) VALUES (?, ?, ?, ?)')
    .run(project.id, project.workspace_path, project.name, project.created_at)
  return project
}

function readRefs(projectDir) {
  const path = join(resolveRoot(projectDir), '.design-hub', 'asset-refs.json')
  if (existsSync(path) === false) return { version: 1, refs: [] }
  try {
    const value = JSON.parse(readFileSync(path, 'utf8'))
    if (value !== null && typeof value === 'object' && Array.isArray(value.refs)) return value
  } catch { /* ignore */ }
  return { version: 1, refs: [] }
}

function writeRefs(projectDir, refs) {
  const path = join(resolveRoot(projectDir), '.design-hub', 'asset-refs.json')
  mkdirSync(join(path, '..'), { recursive: true })
  writeFileSync(path, JSON.stringify({ version: 1, updatedAt: now(), refs }, null, 2) + '\n', 'utf8')
  return path
}

function assetFiles(db, revisionId) {
  return db.prepare('SELECT * FROM files WHERE revision_id = ? ORDER BY role, id').all(revisionId).map((row) => {
    const file = {
      id: row.id,
      role: row.role,
      blobHash: row.blob_hash,
      relativePath: row.rel_path,
      bytes: row.bytes,
      mime: row.mime || '',
    }
    if (row.width !== null && row.width !== undefined) file.width = row.width
    if (row.height !== null && row.height !== undefined) file.height = row.height
    if (row.duration !== null && row.duration !== undefined) file.duration = row.duration
    return file
  })
}

function fullAsset(db, row) {
  if (row === undefined) return null
  const revisions = db.prepare('SELECT * FROM revisions WHERE asset_id = ? ORDER BY created_at ASC').all(row.id)
    .map((revision) => ({ id: revision.id, parentRevisionId: revision.parent_revision_id || '', note: revision.note || '', createdAt: revision.created_at, files: assetFiles(db, revision.id) }))
  return { ...assetSummary(row), tags: getTags(db, row.id), projects: getProjectsForAsset(db, row.id), revisions }
}

export function importManifest(options = {}) {
  const projectDir = resolveRoot(options.projectPath)
  const paths = libraryPaths(options.root)
  const db = openDb(options.root)
  const manifestPath = typeof options.from === 'string' && options.from !== ''
    ? (isAbsolute(options.from) ? options.from : resolve(projectDir, options.from))
    : join(projectDir, '.design-hub', 'workbench', 'manifest.json')
  if (existsSync(manifestPath) === false) return { ok: false, error: 'manifest 不存在：' + manifestPath }
  let manifest
  try { manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) } catch (error) { return { ok: false, error: 'manifest 解析失败：' + String(error.message || error) } }
  const artifacts = Array.isArray(manifest.artifacts) ? manifest.artifacts : []
  const dryRun = options.dryRun === true
  const imported = []
  const skipped = []
  const warnings = []
  const project = dryRun ? null : ensureProject(db, projectDir)
  for (const artifact of artifacts) {
    const legacyId = 'artifact:' + String(artifact.id || '')
    const existing = db.prepare('SELECT id FROM assets WHERE legacy_id = ?').get(legacyId)
    if (existing !== undefined) { skipped.push({ legacyId, assetId: existing.id, reason: 'already-imported' }); continue }
    const sourceFiles = Array.isArray(artifact.files) ? artifact.files : []
    const resolvedFiles = []
    for (const file of sourceFiles) {
      const path = typeof file.path === 'string' ? file.path : file.relativePath
      if (typeof path !== 'string' || path === '') continue
      const source = readSource(path, projectDir)
      if (source === null) { warnings.push({ artifactId: artifact.id, path, error: 'file-not-found' }); continue }
      resolvedFiles.push({ ...file, ...source })
    }
    if (resolvedFiles.length === 0) { warnings.push({ artifactId: artifact.id, error: 'no-readable-files' }); continue }
    const primary = resolvedFiles[0]
    const rights = {
      status: 'needs-review',
      license: 'unknown',
      allowedUses: ['internal'],
      restrictions: '迁移资产版权未确认',
    }
    if (dryRun) { imported.push({ legacyId, title: artifact.title, hash: primary.hash, files: resolvedFiles.length }); continue }
    const assetId = id('ast')
    const revisionId = id('rev')
    const status = ASSET_STATUSES.includes(artifact.status) ? artifact.status : 'draft'
    const createdAt = typeof artifact.createdAt === 'string' ? artifact.createdAt : now()
    const updatedAt = now()
    try {
      db.exec('BEGIN')
      for (const file of resolvedFiles) {
        const target = blobPath(paths, file.hash)
        if (existsSync(target) === false) {
          mkdirSync(join(target, '..'), { recursive: true })
          copyFileSync(file.path, target)
        }
      }
      db.prepare(`INSERT INTO assets(id, legacy_id, kind, subtype, title, description, status, rights_status, rights_json, source_json, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(assetId, legacyId, ASSET_KINDS.includes(artifact.assetKind) ? artifact.assetKind : (ASSET_KINDS.includes(artifact.kind) ? artifact.kind : 'other'), artifact.design?.recipe || null,
          String(artifact.title || basename(primary.path)), String(artifact.notes || ''), status, rights.status, safeJson(rights, {}),
          safeJson({ type: artifact.source || 'migration', originPath: primary.path, runId: artifact.runId || '', lineage: artifact.lineage || {} }, {}), createdAt, updatedAt)
      db.prepare('INSERT INTO revisions(id, asset_id, parent_revision_id, note, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(revisionId, assetId, null, 'migration: ' + manifestPath, updatedAt)
      const fileIds = []
      for (const file of resolvedFiles) {
        const fileId = id('fil')
        fileIds.push(fileId)
        db.prepare(`INSERT INTO files(id, revision_id, role, blob_hash, rel_path, bytes, mime, width, height, duration)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
          .run(fileId, revisionId, fileIds.length === 1 ? 'original' : 'sidecar', file.hash, blobRel(file.hash), file.size,
            file.mime || MIME[extname(file.path).toLowerCase()] || 'application/octet-stream', file.width || null, file.height || null, file.duration || null)
      }
      db.prepare('UPDATE assets SET current_revision_id = ?, primary_file_id = ?, primary_hash = ?, bytes = ?, mime = ? WHERE id = ?')
        .run(revisionId, fileIds[0], primary.hash, resolvedFiles.reduce((sum, file) => sum + file.size, 0),
          resolvedFiles[0].mime || MIME[extname(primary.path).toLowerCase()] || 'application/octet-stream', assetId)
      for (const tag of Array.isArray(artifact.tags) ? artifact.tags : []) db.prepare('INSERT OR IGNORE INTO tags(asset_id, tag) VALUES (?, ?)').run(assetId, String(tag))
      const row = db.prepare('SELECT * FROM assets WHERE id = ?').get(assetId)
      ftsUpsert(db, { ...row, tags: Array.isArray(artifact.tags) ? artifact.tags : [] })
      if (project !== null && options.autoLink !== false) db.prepare('INSERT OR IGNORE INTO project_assets(project_id, asset_id, pinned_revision_id, local_name, role, added_at) VALUES (?, ?, ?, ?, ?, ?)')
        .run(project.id, assetId, revisionId, artifact.title || '', artifact.kind || 'other', now())
      event(db, assetId, 'imported', { legacyId, manifestPath, files: resolvedFiles.length })
      db.exec('COMMIT')
      imported.push({ legacyId, assetId, revisionId, title: artifact.title, hash: primary.hash, files: resolvedFiles.length })
    } catch (error) {
      try { db.exec('ROLLBACK') } catch { /* ignore */ }
      warnings.push({ artifactId: artifact.id, error: String(error.message || error) })
    }
  }
  if (dryRun === false && project !== null && options.autoLink !== false) {
    const refs = readRefs(projectDir)
    for (const entry of imported) {
      if (refs.refs.some((ref) => ref.assetId === entry.assetId)) continue
      refs.refs.push({ assetId: entry.assetId, revisionId: entry.revisionId, role: 'migration', localName: entry.title || '', addedAt: now() })
    }
    writeRefs(projectDir, refs.refs)
  }
  return {
    ok: warnings.every((entry) => entry.error === 'file-not-found') || imported.length > 0,
    dryRun,
    library: paths.root,
    manifest: manifestPath,
    imported,
    skipped,
    warnings,
    counts: { artifacts: artifacts.length, imported: imported.length, skipped: skipped.length, warnings: warnings.length },
  }
}

function insertBufferAsset(db, paths, project, input) {
  const existing = db.prepare('SELECT id FROM assets WHERE legacy_id = ?').get(input.legacyId)
  if (existing !== undefined) return { skipped: true, assetId: existing.id, legacyId: input.legacyId }
  const hash = sha256(input.buffer)
  const target = blobPath(paths, hash)
  const assetId = id('ast')
  const revisionId = id('rev')
  const fileId = id('fil')
  const nowValue = now()
  const rights = { status: 'needs-review', license: 'unknown', allowedUses: ['internal'], restrictions: '本地资产版权未确认' }
  db.exec('BEGIN')
  try {
    if (existsSync(target) === false) {
      mkdirSync(join(target, '..'), { recursive: true })
      writeFileSync(target, input.buffer)
    }
    db.prepare(`INSERT INTO assets(id, legacy_id, kind, subtype, title, description, status, rights_status, rights_json, source_json, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(assetId, input.legacyId, input.kind, input.subtype || null, input.title, input.description || '', input.status || 'draft',
        rights.status, safeJson(rights, {}), safeJson(input.source || {}, {}), nowValue, nowValue)
    db.prepare('INSERT INTO revisions(id, asset_id, parent_revision_id, note, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(revisionId, assetId, null, input.note || 'local import', nowValue)
    db.prepare(`INSERT INTO files(id, revision_id, role, blob_hash, rel_path, bytes, mime)
      VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run(fileId, revisionId, 'original', hash, blobRel(hash), input.buffer.length, input.mime || 'application/octet-stream')
    db.prepare('UPDATE assets SET current_revision_id = ?, primary_file_id = ?, primary_hash = ?, bytes = ?, mime = ? WHERE id = ?')
      .run(revisionId, fileId, hash, input.buffer.length, input.mime || 'application/octet-stream', assetId)
    for (const tag of Array.isArray(input.tags) ? input.tags : []) db.prepare('INSERT OR IGNORE INTO tags(asset_id, tag) VALUES (?, ?)').run(assetId, String(tag))
    ftsUpsert(db, { id: assetId, title: input.title, description: input.description || '', tags: input.tags || [] })
    if (project !== null) db.prepare('INSERT OR IGNORE INTO project_assets(project_id, asset_id, pinned_revision_id, local_name, role, added_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(project.id, assetId, revisionId, input.title, input.kind, nowValue)
    event(db, assetId, 'imported-local', { legacyId: input.legacyId, kind: input.kind })
    db.exec('COMMIT')
    return { skipped: false, assetId, revisionId, legacyId: input.legacyId, title: input.title, hash }
  } catch (error) {
    try { db.exec('ROLLBACK') } catch { /* ignore */ }
    throw error
  }
}

export function importLocal(options = {}) {
  const projectDir = resolveRoot(options.projectPath)
  const paths = libraryPaths(options.root)
  const db = openDb(options.root)
  const dryRun = options.dryRun === true
  const project = dryRun ? null : ensureProject(db, projectDir)
  const imported = []
  const skipped = []
  const warnings = []
  const entries = []
  const evidenceDir = join(projectDir, '.design-hub', 'evidence')
  if (existsSync(evidenceDir)) {
    for (const name of readdirSync(evidenceDir).filter((entry) => /\.(png|jpe?g|webp)$/i.test(entry))) {
      const path = join(evidenceDir, name)
      entries.push({
        legacyId: 'evidence:' + name,
        title: 'Evidence · ' + name.replace(/\.[^.]+$/, ''),
        kind: 'evidence',
        mime: MIME[extname(name).toLowerCase()] || 'image/png',
        buffer: readFileSync(path),
        tags: ['evidence', 'screenshot'],
        source: { type: 'screenshot', originPath: path },
        note: 'imported from .design-hub/evidence',
      })
    }
  }
  const directionBoard = join(projectDir, '.design-hub', 'gate', 'directions.svg')
  if (existsSync(directionBoard)) {
    entries.push({
      legacyId: 'gate:directions',
      title: 'Direction board',
      kind: 'evidence',
      subtype: 'direction-board',
      mime: 'image/svg+xml',
      buffer: readFileSync(directionBoard),
      tags: ['evidence', 'direction-board', 'gate'],
      source: { type: 'gate', originPath: directionBoard },
      note: 'imported from .design-hub/gate',
    })
  }
  const prototypesPath = join(projectDir, '.design-hub', 'prototypes.json')
  if (existsSync(prototypesPath)) {
    try {
      const store = JSON.parse(readFileSync(prototypesPath, 'utf8'))
      for (const design of Array.isArray(store.designs) ? store.designs : []) {
        for (const revision of Array.isArray(design.revisions) ? design.revisions : []) {
          if (typeof revision.html !== 'string' || typeof revision.revision !== 'number') continue
          entries.push({
            legacyId: 'prototype:' + design.id + ':r' + String(revision.revision),
            title: design.title + ' · r' + String(revision.revision),
            kind: 'prototype',
            mime: 'text/html',
            buffer: Buffer.from(revision.html, 'utf8'),
            tags: ['prototype', 'html'].concat(revision.revision === design.currentRevision ? ['current'] : ['history']),
            source: { type: 'prototype', prototypeId: design.id, revision: revision.revision },
            note: revision.note || ('prototype revision ' + String(revision.revision)),
          })
        }
      }
    } catch (error) {
      warnings.push({ path: prototypesPath, error: String(error.message || error) })
    }
  }
  for (const entry of entries) {
    const existing = db.prepare('SELECT id FROM assets WHERE legacy_id = ?').get(entry.legacyId)
    if (existing !== undefined) { skipped.push({ legacyId: entry.legacyId, assetId: existing.id }); continue }
    if (dryRun) { imported.push({ legacyId: entry.legacyId, title: entry.title, kind: entry.kind }); continue }
    try {
      imported.push(insertBufferAsset(db, paths, project, entry))
    } catch (error) {
      warnings.push({ legacyId: entry.legacyId, error: String(error.message || error) })
    }
  }
  if (!dryRun && project !== null) {
    const refs = readRefs(projectDir)
    for (const entry of imported) {
      if (entry.skipped === true || entry.assetId === undefined) continue
      if (refs.refs.some((ref) => ref.assetId === entry.assetId)) continue
      refs.refs.push({ assetId: entry.assetId, revisionId: entry.revisionId, role: 'local-import', localName: entry.title || '', addedAt: now() })
    }
    writeRefs(projectDir, refs.refs)
  }
  return { ok: warnings.length === 0 || imported.length > 0, dryRun, library: paths.root, imported, skipped, warnings, counts: { candidates: entries.length, imported: imported.length, skipped: skipped.length, warnings: warnings.length } }
}

export function listCollections(options = {}) {
  const db = openDb(options.root)
  const rows = db.prepare(`SELECT c.*, COUNT(ci.asset_id) AS assets FROM collections c LEFT JOIN collection_items ci ON ci.collection_id = c.id GROUP BY c.id ORDER BY c.name`).all()
  return { ok: true, collections: rows.map((row) => ({ id: row.id, name: row.name, description: row.description || '', assets: row.assets, createdAt: row.created_at })) }
}

export function createCollection(options = {}) {
  const db = openDb(options.root)
  const name = String(options.name || '').trim().slice(0, 120)
  if (name === '') return { ok: false, error: '集合需要 name。' }
  const existing = db.prepare('SELECT * FROM collections WHERE name = ?').get(name)
  if (existing !== undefined) return { ok: true, collection: { id: existing.id, name: existing.name, assets: 0 }, existing: true }
  const collection = { id: id('col'), name, description: String(options.description || '').slice(0, 500), created_at: now() }
  db.prepare('INSERT INTO collections(id, name, description, created_at) VALUES (?, ?, ?, ?)').run(collection.id, collection.name, collection.description, collection.created_at)
  return { ok: true, collection: { id: collection.id, name: collection.name, description: collection.description, assets: 0 } }
}

export function addToCollection(options = {}) {
  const db = openDb(options.root)
  const name = String(options.name || '').trim()
  const collection = db.prepare('SELECT * FROM collections WHERE id = ? OR name = ?').get(name, name)
  if (collection === undefined) return { ok: false, error: '集合不存在：' + name }
  const ids = Array.isArray(options.assetIds) ? options.assetIds.filter((id) => typeof id === 'string') : [String(options.id || '')]
  const added = []
  const skipped = []
  for (const id of ids) {
    const asset = db.prepare('SELECT id FROM assets WHERE id = ? AND deleted_at IS NULL').get(id)
    if (asset === undefined) { skipped.push({ id, reason: 'missing' }); continue }
    db.prepare('INSERT OR IGNORE INTO collection_items(collection_id, asset_id, added_at) VALUES (?, ?, ?)').run(collection.id, asset.id, now())
    added.push(asset.id)
  }
  return { ok: true, collection: { id: collection.id, name: collection.name }, assetId: added.length === 1 ? added[0] : undefined, added, skipped }
}

export function removeFromCollection(options = {}) {
  const db = openDb(options.root)
  const name = String(options.name || '').trim()
  const collection = db.prepare('SELECT * FROM collections WHERE id = ? OR name = ?').get(name, name)
  if (collection === undefined) return { ok: false, error: '集合不存在：' + name }
  db.prepare('DELETE FROM collection_items WHERE collection_id = ? AND asset_id = ?').run(collection.id, String(options.id || ''))
  return { ok: true, collection: { id: collection.id, name: collection.name }, assetId: String(options.id || '') }
}

export function updateCollection(options = {}) {
  const db = openDb(options.root)
  const current = db.prepare('SELECT * FROM collections WHERE id = ? OR name = ?').get(String(options.collection || options.name || ''), String(options.collection || options.name || ''))
  if (current === undefined) return { ok: false, error: '集合不存在。' }
  const name = String(options.newName || options.name || current.name).trim().slice(0, 120)
  if (name === '') return { ok: false, error: '集合需要 name。' }
  db.prepare('UPDATE collections SET name = ?, description = ? WHERE id = ?').run(name, String(options.description ?? current.description ?? '').slice(0, 500), current.id)
  return { ok: true, collection: { id: current.id, name, description: String(options.description ?? current.description ?? '') } }
}

export function deleteCollection(options = {}) {
  const db = openDb(options.root)
  const current = db.prepare('SELECT * FROM collections WHERE id = ? OR name = ?').get(String(options.collection || options.name || ''), String(options.collection || options.name || ''))
  if (current === undefined) return { ok: false, error: '集合不存在。' }
  db.prepare('DELETE FROM collection_items WHERE collection_id = ?').run(current.id)
  db.prepare('DELETE FROM collections WHERE id = ?').run(current.id)
  return { ok: true, collection: { id: current.id, name: current.name }, deleted: true }
}

export function cleanupOrphans(options = {}) {
  const paths = libraryPaths(options.root)
  const db = openDb(options.root)
  const referenced = new Set(db.prepare('SELECT DISTINCT blob_hash FROM files WHERE blob_hash IS NOT NULL').all().map((row) => row.blob_hash))
  const dryRun = options.dryRun !== false
  const orphans = []
  const blobsRoot = join(paths.root, 'blobs', 'sha256')
  let scanned = 0
  let bytes = 0
  if (existsSync(blobsRoot)) {
    for (const prefix of readdirSync(blobsRoot)) {
      const prefixDir = join(blobsRoot, prefix)
      if (!statSync(prefixDir).isDirectory()) continue
      for (const suffix of readdirSync(prefixDir)) {
        const suffixDir = join(prefixDir, suffix)
        if (!statSync(suffixDir).isDirectory()) continue
        for (const name of readdirSync(suffixDir)) {
          const hash = name
          const path = join(suffixDir, name)
          const info = statSync(path)
          scanned++
          if (referenced.has(hash) || info.size === 0) continue
          orphans.push({ hash, bytes: info.size })
          bytes += info.size
          if (!dryRun) rmSync(path, { force: true })
        }
      }
    }
  }
  if (!dryRun) {
    for (const prefix of existsSync(blobsRoot) ? readdirSync(blobsRoot) : []) {
      const prefixDir = join(blobsRoot, prefix)
      if (!statSync(prefixDir).isDirectory()) continue
      for (const suffix of readdirSync(prefixDir)) {
        const suffixDir = join(prefixDir, suffix)
        if (!statSync(suffixDir).isDirectory()) continue
        if (readdirSync(suffixDir).length === 0) rmSync(suffixDir, { recursive: true, force: true })
      }
      if (readdirSync(prefixDir).length === 0) rmSync(prefixDir, { recursive: true, force: true })
    }
  }
  return { ok: true, dryRun, scanned, orphans, orphanCount: orphans.length, bytes, removed: dryRun ? 0 : orphans.length }
}

function primaryAssetPath(db, paths, id) {
  const asset = db.prepare('SELECT * FROM assets WHERE id = ? AND deleted_at IS NULL').get(String(id || ''))
  if (asset === undefined || asset.primary_file_id === null) return { ok: false, error: '资产没有主文件。' }
  const file = db.prepare('SELECT * FROM files WHERE id = ?').get(asset.primary_file_id)
  if (file === undefined) return { ok: false, error: '资产文件记录不存在。' }
  return { ok: true, asset, file, path: resolve(paths.root, file.rel_path) }
}

export function setAssetFavorite(options = {}) {
  const db = openDb(options.root)
  const asset = db.prepare('SELECT id FROM assets WHERE id = ? AND deleted_at IS NULL').get(String(options.id || ''))
  if (asset === undefined) return { ok: false, error: '资产不存在：' + String(options.id || '') }
  db.prepare('UPDATE assets SET favorite = ?, updated_at = ? WHERE id = ?').run(options.favorite === false ? 0 : 1, now(), asset.id)
  return { ok: true, assetId: asset.id, favorite: options.favorite !== false }
}

export function setAssetCover(options = {}) {
  const db = openDb(options.root)
  const asset = db.prepare('SELECT id FROM assets WHERE id = ? AND deleted_at IS NULL').get(String(options.id || ''))
  if (asset === undefined) return { ok: false, error: '资产不存在：' + String(options.id || '') }
  db.prepare('UPDATE assets SET cover = 0 WHERE cover = 1').run()
  db.prepare('UPDATE assets SET cover = 1, updated_at = ? WHERE id = ?').run(now(), asset.id)
  return { ok: true, assetId: asset.id, cover: true }
}

export function assetProvenance(options = {}) {
  const db = openDb(options.root)
  const paths = libraryPaths(options.root)
  const found = primaryAssetPath(db, paths, options.id)
  if (found.ok !== true) return found
  try {
    const value = extractImageProvenance(found.path)
    return { ok: true, assetId: found.asset.id, mime: found.file.mime, ...value }
  } catch (error) {
    return { ok: false, error: String(error.message || error) }
  }
}

export function compareAssetProvenance(options = {}) {
  const left = assetProvenance({ root: options.root, id: options.id })
  if (left.ok !== true) return left
  const right = assetProvenance({ root: options.root, id: options.compareId })
  if (right.ok !== true) return right
  if (left.provenance === undefined || right.provenance === undefined) return { ok: false, error: '两张图片至少有一张没有 ComfyUI 元数据。' }
  return { ok: true, left: { assetId: left.assetId, provenance: left.provenance }, right: { assetId: right.assetId, provenance: right.provenance }, diff: compareProvenance(left.provenance, right.provenance) }
}

export function gallery(options = {}) {
  const db = openDb(options.root)
  const rows = db.prepare('SELECT * FROM assets WHERE deleted_at IS NULL ORDER BY updated_at DESC LIMIT 500').all()
  const groups = new Map()
  for (const row of rows) {
    const source = parseJson(row.source_json, {})
    const runId = typeof source.runId === 'string' && source.runId !== '' ? source.runId : 'unassigned'
    if (options.runId && String(options.runId) !== runId) continue
    if (!groups.has(runId)) groups.set(runId, [])
    groups.get(runId).push({ ...assetSummary(row), tags: getTags(db, row.id) })
  }
  return {
    ok: true,
    groups: Array.from(groups.entries()).map(([runId, assets]) => ({
      runId,
      count: assets.length,
      cover: assets.find((asset) => asset.cover === true) || null,
      favorites: assets.filter((asset) => asset.favorite === true).map((asset) => asset.id),
      assets,
    })),
  }
}

export function updateAssetRights(options = {}) {  const db = openDb(options.root)
  const asset = db.prepare('SELECT * FROM assets WHERE id = ? AND deleted_at IS NULL').get(String(options.id || ''))
  if (asset === undefined) return { ok: false, error: '资产不存在：' + String(options.id || '') }
  const input = options.rights !== null && typeof options.rights === 'object' ? options.rights : {}
  const current = parseJson(asset.rights_json, {})
  const status = RIGHTS_STATUSES.includes(input.status) ? input.status : (RIGHTS_STATUSES.includes(asset.rights_status) ? asset.rights_status : 'unknown')
  const rights = {
    ...current,
    ...input,
    status,
    allowedUses: Array.isArray(input.allowedUses) ? input.allowedUses.filter((entry) => ['internal', 'marketing', 'print', 'resale'].includes(entry)) : (Array.isArray(current.allowedUses) ? current.allowedUses : ['internal']),
    reviewedAt: now(),
  }
  db.prepare('UPDATE assets SET rights_status = ?, rights_json = ?, updated_at = ? WHERE id = ?').run(status, safeJson(rights, {}), now(), asset.id)
  event(db, asset.id, 'rights-updated', { status, reviewedAt: rights.reviewedAt })
  return { ok: true, asset: fullAsset(db, db.prepare('SELECT * FROM assets WHERE id = ?').get(asset.id)) }
}

export function queryAssets(options = {}) {
  const db = openDb(options.root)
  const where = ['a.deleted_at IS NULL']
  const params = []
  if (options.kind) { where.push('a.kind = ?'); params.push(String(options.kind)) }
  if (options.status) { where.push('a.status = ?'); params.push(String(options.status)) }
  if (options.rights) { where.push('a.rights_status = ?'); params.push(String(options.rights)) }
  if (options.tag) { where.push('EXISTS (SELECT 1 FROM tags t WHERE t.asset_id = a.id AND t.tag = ?)'); params.push(String(options.tag)) }
  if (options.collection) {
    where.push('EXISTS (SELECT 1 FROM collection_items ci JOIN collections c ON c.id = ci.collection_id WHERE ci.asset_id = a.id AND (c.id = ? OR c.name = ?))')
    params.push(String(options.collection), String(options.collection))
  }
  if (options.favorite === true) where.push('a.favorite = 1')
  if (options.runId) { where.push("json_extract(a.source_json, '$.runId') = ?"); params.push(String(options.runId)) }
  if (options.project) {
    where.push('EXISTS (SELECT 1 FROM project_assets pa JOIN projects p ON p.id = pa.project_id WHERE pa.asset_id = a.id AND p.workspace_path = ?)')
    params.push(resolveRoot(options.project))
  }
  if (typeof options.text === 'string' && options.text.trim() !== '') {
    const terms = options.text.trim().split(/\s+/).slice(0, 6).map((term) => '"' + term.replace(/["']/g, '') + '"')
    where.push('a.id IN (SELECT asset_id FROM asset_fts WHERE asset_fts MATCH ?)')
    params.push(terms.join(' AND '))
  }
  const limit = Math.max(1, Math.min(100, Number(options.limit) || 30))
  const offset = Math.max(0, Number(options.offset) || 0)
  const rows = db.prepare(`SELECT a.* FROM assets a WHERE ${where.join(' AND ')} ORDER BY a.updated_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset)
  const total = db.prepare(`SELECT COUNT(*) AS n FROM assets a WHERE ${where.join(' AND ')}`).get(...params).n
  return { ok: true, total, limit, offset, assets: rows.map((row) => ({ ...assetSummary(row), tags: getTags(db, row.id), projects: getProjectsForAsset(db, row.id) })) }
}

export function getAsset(options = {}) {
  const db = openDb(options.root)
  const row = db.prepare('SELECT * FROM assets WHERE id = ? AND deleted_at IS NULL').get(String(options.id || ''))
  if (row === undefined) return { ok: false, error: '资产不存在：' + String(options.id || '') }
  return { ok: true, asset: fullAsset(db, row) }
}

export function linkAsset(options = {}) {
  const db = openDb(options.root)
  const projectDir = resolveRoot(options.projectPath)
  const asset = db.prepare('SELECT * FROM assets WHERE id = ? AND deleted_at IS NULL').get(String(options.id || ''))
  if (asset === undefined) return { ok: false, error: '资产不存在：' + String(options.id || '') }
  const project = ensureProject(db, projectDir)
  const revisionId = typeof options.revisionId === 'string' && options.revisionId !== '' ? options.revisionId : asset.current_revision_id
  const role = String(options.role || 'asset')
  db.prepare('INSERT OR REPLACE INTO project_assets(project_id, asset_id, pinned_revision_id, local_name, role, added_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(project.id, asset.id, revisionId, String(options.localName || asset.title || ''), role, now())
  event(db, asset.id, 'linked', { project: projectDir, revisionId, role })
  const refs = readRefs(projectDir)
  const existing = refs.refs.find((ref) => ref.assetId === asset.id && ref.role === role)
  if (existing === undefined) refs.refs.push({ assetId: asset.id, revisionId, role, localName: String(options.localName || asset.title || ''), addedAt: now() })
  else { existing.revisionId = revisionId; existing.localName = String(options.localName || asset.title || '') }
  const path = writeRefs(projectDir, refs.refs)
  return { ok: true, assetId: asset.id, revisionId, project: projectDir, refs: path }
}

export function linkAllAssets(options = {}) {
  const projectDir = resolveRoot(options.projectPath)
  const linked = []
  const skipped = []
  let offset = 0
  while (true) {
    const page = queryAssets({ root: options.root, kind: options.kind, status: options.status, rights: options.rights, project: options.scope === 'project' ? projectDir : '', limit: 100, offset })
    if (page.assets.length === 0) break
    for (const asset of page.assets) {
      const result = linkAsset({ root: options.root, projectPath: projectDir, id: asset.id, role: options.role || 'library' })
      if (result.ok === true) linked.push({ assetId: asset.id, title: asset.title })
      else skipped.push({ assetId: asset.id, error: result.error })
    }
    offset += page.assets.length
    if (offset >= page.total) break
  }
  return { ok: true, project: projectDir, linked, skipped }
}

export function unlinkAsset(options = {}) {
  const db = openDb(options.root)
  const projectDir = resolveRoot(options.projectPath)
  const project = db.prepare('SELECT * FROM projects WHERE workspace_path = ?').get(projectDir)
  if (project !== undefined) {
    db.prepare('DELETE FROM project_assets WHERE project_id = ? AND asset_id = ?').run(project.id, String(options.id || ''))
    event(db, String(options.id || ''), 'unlinked', { project: projectDir })
  }
  const refs = readRefs(projectDir)
  refs.refs = refs.refs.filter((ref) => ref.assetId !== String(options.id || ''))
  const path = writeRefs(projectDir, refs.refs)
  return { ok: true, assetId: String(options.id || ''), project: projectDir, refs: path }
}

export function verifyLibrary(options = {}) {
  const db = openDb(options.root)
  const rows = db.prepare('SELECT * FROM files').all()
  const missing = []
  const corrupt = []
  for (const row of rows) {
    const path = join(libraryPaths(options.root).root, row.rel_path)
    if (existsSync(path) === false) { missing.push({ fileId: row.id, path }); continue }
    try {
      const hash = sha256(readFileSync(path))
      if (hash !== row.blob_hash) corrupt.push({ fileId: row.id, path, expected: row.blob_hash, actual: hash })
    } catch (error) { corrupt.push({ fileId: row.id, path, error: String(error.message || error) }) }
  }
  const stats = db.prepare('SELECT COUNT(*) AS assets FROM assets WHERE deleted_at IS NULL').get()
  return { ok: missing.length === 0 && corrupt.length === 0, stats: { assets: stats.assets, files: rows.length }, missing, corrupt }
}

export function getAssetFile(options = {}) {
  const db = openDb(options.root)
  const asset = db.prepare('SELECT id FROM assets WHERE id = ? AND deleted_at IS NULL').get(String(options.id || ''))
  if (asset === undefined) return { ok: false, error: '资产不存在：' + String(options.id || '') }
  const file = db.prepare('SELECT * FROM files WHERE id = ? AND revision_id IN (SELECT id FROM revisions WHERE asset_id = ?)').get(String(options.fileId || ''), asset.id)
  if (file === undefined) return { ok: false, error: '文件不存在：' + String(options.fileId || '') }
  const root = libraryPaths(options.root).root
  const path = resolve(root, file.rel_path)
  if (!path.startsWith(resolve(root) + '\\') && !path.startsWith(resolve(root) + '/')) return { ok: false, error: '文件路径越界。' }
  return { ok: true, file: { id: file.id, path, mime: file.mime || 'application/octet-stream', bytes: file.bytes, blobHash: file.blob_hash } }
}

export function getAssetThumbnail(options = {}) {
  const db = openDb(options.root)
  const asset = db.prepare('SELECT * FROM assets WHERE id = ? AND deleted_at IS NULL').get(String(options.id || ''))
  if (asset === undefined || asset.primary_file_id === null) return { ok: false, error: '资产没有缩略图。' }
  const file = db.prepare('SELECT * FROM files WHERE id = ?').get(asset.primary_file_id)
  if (file === undefined) return { ok: false, error: '资产文件不存在。' }
  const paths = libraryPaths(options.root)
  const source = resolve(paths.root, file.rel_path)
  const thumb = ensureThumbnail(paths.root, { id: asset.id, files: [{ path: source, mime: file.mime, exists: true }] }, 0, { cacheDir: paths.thumbs })
  if (thumb === undefined) return { ok: false, error: '缩略图不可用。' }
  return { ok: true, path: thumb.path, mime: 'image/jpeg', generated: thumb.generated }
}

export function exportLibrary(options = {}) {
  const db = openDb(options.root)
  const rows = db.prepare('SELECT * FROM assets WHERE deleted_at IS NULL ORDER BY updated_at DESC').all()
  const records = rows.map((row) => fullAsset(db, row))
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
  const path = join(libraryPaths(options.root).exports, 'asset-library-' + stamp + '.jsonl')
  writeFileSync(path, records.map((record) => JSON.stringify(record)).join('\n') + '\n', 'utf8')
  return { ok: true, path, count: records.length }
}

export function libraryStats(options = {}) {
  const db = openDb(options.root)
  const assets = db.prepare('SELECT COUNT(*) AS n FROM assets WHERE deleted_at IS NULL').get().n
  const revisions = db.prepare('SELECT COUNT(*) AS n FROM revisions').get().n
  const files = db.prepare('SELECT COUNT(*) AS n FROM files').get().n
  const linked = db.prepare('SELECT COUNT(*) AS n FROM project_assets').get().n
  const kinds = db.prepare('SELECT kind, COUNT(*) AS n FROM assets WHERE deleted_at IS NULL GROUP BY kind ORDER BY kind').all()
  const rights = db.prepare('SELECT rights_status, COUNT(*) AS n FROM assets WHERE deleted_at IS NULL GROUP BY rights_status').all()
  return { ok: true, assets, revisions, files, linked, kinds, rights, library: libraryPaths(options.root).root }
}

export function renderAsset(value) {
  if (value === null || value === undefined || value.ok !== true) return '资产操作失败：' + String(value?.error ?? '未知错误')
  if (Array.isArray(value.assets)) {
    const lines = ['# 资产库', '', '- 总数：' + String(value.total), '']
    for (const asset of value.assets) lines.push('- `' + asset.id + '` ' + asset.title + ' · ' + asset.kind + ' · ' + asset.status + ' · rights ' + asset.rightsStatus)
    return lines.join('\n')
  }
  if (value.asset !== undefined) {
    const asset = value.asset
    return ['# ' + asset.title, '', '- id: `' + asset.id + '`', '- kind: ' + asset.kind, '- status: ' + asset.status, '- rights: ' + asset.rightsStatus, '- revisions: ' + String(asset.revisions.length), '- tags: ' + (asset.tags.length === 0 ? '无' : asset.tags.join(', ')), '- projects: ' + String(asset.projects.length)].join('\n')
  }
  if (Array.isArray(value.linked)) return '# 资产加入项目\n\n- project: `' + value.project + '`\n- linked: ' + String(value.linked.length) + '\n- skipped: ' + String(value.skipped.length)
  if (Array.isArray(value.collections)) return '# 资产集合\n\n' + (value.collections.length === 0 ? '没有集合。' : value.collections.map((collection) => '- `' + collection.id + '` ' + collection.name + ' · ' + String(collection.assets) + ' assets').join('\n'))
  if (value.boardId !== undefined && Array.isArray(value.added)) return '# 资产加入画布\n\n- board: `' + value.boardId + '`\n- added: ' + String(value.added.length)
  if (value.orphanCount !== undefined) return '# 孤儿 blob 清理\n\n- dryRun: ' + String(value.dryRun) + '\n- scanned: ' + String(value.scanned) + '\n- orphans: ' + String(value.orphanCount) + '\n- bytes: ' + String(value.bytes) + '\n- removed: ' + String(value.removed)
  if (value.collection !== undefined) return '# 集合\n\n- `' + value.collection.id + '` ' + value.collection.name + (value.assetId === undefined ? '' : '\n- asset: `' + value.assetId + '`')
  if (Array.isArray(value.groups)) return '# 生成画廊\n\n' + value.groups.map((group) => '- `' + group.runId + '` · ' + String(group.count) + ' assets' + (group.cover ? ' · cover ' + group.cover.id : '')).join('\n')
  if (Array.isArray(value.models)) return '# 模型库\n\n- models: ' + String(value.models.length) + '\n- missing: ' + String(value.missing) + '\n\n' + value.models.map((model) => '- `' + model.id + '` ' + model.name + ' · ' + model.type + (model.missing ? ' · MISSING' : '')).join('\n')
  if (value.diff !== undefined) return '# 生成溯源对比\n\n- same: ' + String(value.diff.same) + '\n- changed: ' + String(value.diff.changed.length) + '\n- added: ' + String(value.diff.added.length) + '\n- removed: ' + String(value.diff.removed.length)
  if (value.provenance !== undefined) return '# 生成溯源\n\n- models: ' + JSON.stringify(value.provenance.models) + '\n- sampler: ' + JSON.stringify(value.provenance.sampler) + '\n- loras: ' + String(value.provenance.loras.length)
  if (value.counts !== undefined) return '# 资产导入\n\n- ' + JSON.stringify(value.counts) + '\n- library: `' + value.library + '`\n- warnings: ' + String(value.warnings.length)
  if (value.path !== undefined && value.count !== undefined) return '# 资产导出\n\n- 记录：' + String(value.count) + '\n- 文件：`' + value.path + '`'
  if (value.missing !== undefined) return '# 资产库校验\n\n- 状态：' + (value.ok ? 'pass' : 'fail') + '\n- assets: ' + String(value.stats.assets) + ' / files: ' + String(value.stats.files) + '\n- missing: ' + String(value.missing.length) + ' / corrupt: ' + String(value.corrupt.length)
  if (value.stats !== undefined) return '# 资产库状态\n\n```json\n' + JSON.stringify(value.stats, null, 2) + '\n```'
  if (value.assets !== undefined && value.revisions !== undefined) {
    return ['# 资产库统计', '', '- assets: ' + String(value.assets), '- revisions: ' + String(value.revisions), '- files: ' + String(value.files), '- linked: ' + String(value.linked), '- library: `' + value.library + '`'].join('\n')
  }
  return JSON.stringify(value, null, 2)
}

export function closeLibraries() {
  for (const db of dbCache.values()) { try { db.close() } catch { /* ignore */ } }
  dbCache.clear()
}
