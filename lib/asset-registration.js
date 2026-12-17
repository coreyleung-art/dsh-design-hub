/**
 * Standard asset registration — logical operation `asset.register` (Design Hub).
 *
 * One call turns a produced deliverable into a governed, reusable asset:
 *   validate request → fingerprint files → project workbench artifact
 *   → global asset library (content-addressed blobs + revision) → rights → project link
 *   → optional collection membership → standard receipt.
 *
 * Contract: design-hub.asset-registration/v1 (schemaVersion 1.0)
 * Boundaries: local-first; no network; no upload to third-party services; does not review
 * licence correctness or replace human rights review. Defaults are safe: rights=needs-review,
 * license=unknown, allowedUses=[internal]. A `clear` rights status requires an explicit
 * non-unknown license. `.design-hub` is a local durable store under the project path.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from 'node:path'
import { readWorkbench, writeWorkbench, createArtifact } from './workbench.js'
import {
  ASSET_KINDS, RIGHTS_STATUSES, importManifest, updateAssetRights, linkAsset, getAsset,
  listCollections, addToCollection,
} from './asset-library.js'

export const ASSET_REGISTRATION_CONTRACT = 'design-hub.asset-registration/v1'
export const ASSET_REGISTRATION_SCHEMA_VERSION = '1.0'
export const ASSET_REGISTRATION_STATUSES = ['draft', 'candidate', 'approved', 'archived']
export const ASSET_REGISTRATION_USES = ['internal', 'marketing', 'print', 'resale']
export const ASSET_REGISTRATION_DEFAULT_RIGHTS = { status: 'needs-review', license: 'unknown', allowedUses: ['internal'] }
export const ASSET_REGISTRATION_LEDGER_RELATIVE = '.design-hub/assets/registrations.json'
export const ASSET_REGISTRATION_FIELDS = ['schemaVersion', 'title', 'path', 'paths', 'files', 'kind', 'status', 'source', 'tags', 'notes', 'license', 'rights', 'role', 'localName', 'collection', 'runId', 'lineage', 'design', 'print', 'model3d', 'video', 'idempotencyKey', 'dryRun']

const MIME_BY_EXT = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.avif': 'image/avif',
  '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.m4v': 'video/x-m4v',
  '.html': 'text/html', '.htm': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.ts': 'text/typescript', '.tsx': 'text/typescript',
  '.json': 'application/json', '.pdf': 'application/pdf', '.md': 'text/markdown', '.txt': 'text/plain', '.csv': 'text/csv',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.obj': 'model/obj', '.stl': 'model/stl', '.3mf': 'model/3mf',
  '.py': 'text/x-python', '.vue': 'text/x-vue', '.java': 'text/x-java', '.go': 'text/x-go', '.rs': 'text/x-rust', '.sql': 'application/sql',
}

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const trim = (value) => (typeof value === 'string' ? value.trim() : '')
const sha256 = (value) => createHash('sha256').update(value).digest('hex')

function inferKind(path) {
  const ext = extname(path).toLowerCase()
  if (['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.avif', '.bmp'].includes(ext)) return 'image'
  if (['.mp4', '.mov', '.webm', '.m4v', '.ogv'].includes(ext)) return 'video'
  if (['.html', '.htm'].includes(ext)) return 'html'
  if (['.pdf', '.md', '.txt', '.csv', '.doc', '.docx'].includes(ext)) return 'doc'
  if (['.glb', '.gltf', '.obj', '.stl', '.3mf'].includes(ext)) return 'model3d'
  if (['.js', '.mjs', '.ts', '.tsx', '.jsx', '.css', '.py', '.vue', '.java', '.go', '.rs', '.sql'].includes(ext)) return 'source'
  if (ext === '.json' && /token/i.test(basename(path))) return 'tokens'
  return 'other'
}

function artifactKindFor(assetKind) {
  if (assetKind === 'model3d') return 'model'
  if (assetKind === 'prototype') return 'html'
  if (assetKind === 'evidence') return 'image'
  if (assetKind === 'source') return 'code'
  if (assetKind === 'print' || assetKind === 'tokens') return assetKind === 'tokens' ? 'tokens' : 'other'
  if (['image', 'video', 'html', 'doc', 'other'].includes(assetKind)) return assetKind
  return 'other'
}

function parseRequest(options) {
  const opts = isObject(options) ? options : {}
  let base = {}
  const nested = opts.registration !== undefined ? opts.registration : opts.request
  if (nested !== undefined) {
    if (typeof nested === 'string') {
      try { base = JSON.parse(nested) } catch (error) { return { ok: false, errors: [{ code: 'AR-4001', field: 'registration', message: 'registration JSON 解析失败：' + String(error.message || error) }] } }
    } else if (isObject(nested)) base = { ...nested }
    else return { ok: false, errors: [{ code: 'AR-4001', field: 'registration', message: 'registration 必须是对象或 JSON 字符串。' }] }
  }
  if (!isObject(base)) return { ok: false, errors: [{ code: 'AR-4001', field: 'registration', message: '登记请求必须是对象。' }] }
  for (const key of ['schemaVersion', 'title', 'path', 'paths', 'files', 'kind', 'status', 'tags', 'notes', 'source', 'runId', 'lineage', 'design', 'print', 'model3d', 'video', 'license', 'rights', 'role', 'localName', 'collection', 'idempotencyKey', 'dryRun']) {
    if (opts[key] === undefined) continue
    if (key === 'rights' && isObject(base.rights) && isObject(opts.rights)) base.rights = { ...base.rights, ...opts.rights }
    else base[key] = opts[key]
  }
  return { ok: true, raw: base }
}

function normalizeRequest(raw, projectDir) {
  const errors = []
  const add = (code, field, message) => errors.push({ code, field, message })
  if (!isObject(raw)) return { errors: [{ code: 'AR-4001', field: 'request', message: '登记请求必须是对象。' }] }
  for (const key of Object.keys(raw)) if (!ASSET_REGISTRATION_FIELDS.includes(key)) add('AR-4001', key, '未知的标准登记字段：' + key + '（请使用 asset-registration/v1 schema 中的字段；自定义上下文放入 notes 或通过 lineage.params 透传）。')
  const schemaVersion = raw.schemaVersion === undefined ? ASSET_REGISTRATION_SCHEMA_VERSION : String(raw.schemaVersion)
  if (schemaVersion !== ASSET_REGISTRATION_SCHEMA_VERSION) add('AR-4001', 'schemaVersion', '仅支持 schemaVersion="1.0"。')
  const title = trim(raw.title)
  if (title === '') add('AR-4002', 'title', 'title 必填，且不能为空。')
  else if (title.length > 160) add('AR-4001', 'title', 'title 不能超过 160 字符。')

  const rawFiles = Array.isArray(raw.files) && raw.files.length > 0 ? raw.files : (Array.isArray(raw.paths) && raw.paths.length > 0 ? raw.paths : (raw.path !== undefined ? [raw.path] : []))
  if (!Array.isArray(rawFiles) || rawFiles.length === 0) add('AR-4002', 'files', '至少需要一个文件：path、paths 或 files。')
  const files = []
  const seen = new Set()
  for (let i = 0; i < rawFiles.length; i += 1) {
    const entry = rawFiles[i]
    const value = typeof entry === 'string' ? { path: entry } : entry
    if (!isObject(value) || typeof value.path !== 'string' || value.path.trim() === '') { add('AR-4001', 'files[' + i + ']', '每个文件必须是路径字符串或含 path 的对象。'); continue }
    const absolute = isAbsolute(value.path) ? resolve(value.path) : resolve(projectDir, value.path)
    if (seen.has(absolute)) continue
    seen.add(absolute)
    if (!existsSync(absolute)) { add('AR-4003', 'files[' + i + '].path', '文件不存在：' + value.path); continue }
    let stat
    try { stat = statSync(absolute) } catch (error) { add('AR-4003', 'files[' + i + '].path', '文件不可读：' + value.path); continue }
    if (!stat.isFile()) { add('AR-4003', 'files[' + i + '].path', '不是普通文件：' + value.path); continue }
    let hash
    try { hash = sha256(readFileSync(absolute)) } catch (error) { add('AR-4003', 'files[' + i + '].path', '读取文件失败：' + value.path); continue }
    const rel = relative(projectDir, absolute)
    const inside = rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)
    files.push({
      absolutePath: absolute, path: inside ? rel.replace(/\\/g, '/') : value.path, relativePath: inside ? rel.replace(/\\/g, '/') : '', sha256: hash, bytes: stat.size,
      mime: trim(value.mime) || MIME_BY_EXT[extname(absolute).toLowerCase()] || 'application/octet-stream',
      ...(Number.isFinite(value.width) && value.width > 0 ? { width: Math.round(value.width) } : {}),
      ...(Number.isFinite(value.height) && value.height > 0 ? { height: Math.round(value.height) } : {}),
    })
  }
  if (files.length > 0 && files.length < rawFiles.length && errors.length === 0) { /* duplicate entries are de-duplicated intentionally */ }

  let kind = trim(raw.kind)
  if (kind !== '') { if (!ASSET_KINDS.includes(kind)) add('AR-4001', 'kind', 'kind 不在标准枚举：' + ASSET_KINDS.join(' / ')) }
  else if (files.length > 0) kind = inferKind(files[0].absolutePath)
  else kind = 'other'

  const status = raw.status === undefined ? 'draft' : String(raw.status)
  if (!ASSET_REGISTRATION_STATUSES.includes(status)) add('AR-4001', 'status', 'status 只允许：' + ASSET_REGISTRATION_STATUSES.join(' / '))

  const source = raw.source === undefined ? 'register' : trim(raw.source)
  if (source === '' || source.length > 40) add('AR-4001', 'source', 'source 必须为 1–40 字符（默认 register）。')
  let tags = []
  if (raw.tags !== undefined) {
    if (!Array.isArray(raw.tags) || raw.tags.some((tag) => typeof tag !== 'string')) add('AR-4001', 'tags', 'tags 必须是字符串数组。')
    else {
      tags = [...new Set(raw.tags.map((tag) => tag.trim()).filter(Boolean))]
      if (tags.length > 20 || tags.some((tag) => tag.length > 40)) add('AR-4001', 'tags', 'tags 最多 20 个，每个不超过 40 字符。')
    }
  }
  const notes = raw.notes === undefined ? '' : (typeof raw.notes === 'string' ? raw.notes.trim() : '')
  if (raw.notes !== undefined && (typeof raw.notes !== 'string' || notes.length > 2000)) add('AR-4001', 'notes', 'notes 必须为字符串且不超过 2000 字符。')
  const role = raw.role === undefined ? 'asset' : trim(raw.role)
  if (role === '' || role.length > 60) add('AR-4001', 'role', 'role 必须为 1–60 字符（默认 asset）。')
  const localName = raw.localName === undefined ? title : trim(raw.localName)
  if (localName === '' || localName.length > 160) add('AR-4001', 'localName', 'localName 必须为 1–160 字符。')
  const collection = raw.collection === undefined ? '' : trim(raw.collection)
  if (collection.length > 120) add('AR-4001', 'collection', 'collection 不能超过 120 字符。')

  if (raw.rights !== undefined && !isObject(raw.rights)) add('AR-4001', 'rights', 'rights 必须是对象。')
  const rr = isObject(raw.rights) ? raw.rights : {}
  const rightsStatus = rr.status === undefined ? 'needs-review' : String(rr.status)
  if (!RIGHTS_STATUSES.includes(rightsStatus)) add('AR-4001', 'rights.status', 'rights.status 只允许：' + RIGHTS_STATUSES.join(' / '))
  const license = trim(rr.license !== undefined ? rr.license : (raw.license !== undefined ? raw.license : 'unknown')) || 'unknown'
  if (license.length > 120) add('AR-4001', 'rights.license', 'license 不能超过 120 字符。')
  let allowedUses = ['internal']
  if (rr.allowedUses !== undefined) {
    if (!Array.isArray(rr.allowedUses) || rr.allowedUses.length === 0 || rr.allowedUses.some((use) => !ASSET_REGISTRATION_USES.includes(use))) add('AR-4001', 'rights.allowedUses', 'allowedUses 只能使用：' + ASSET_REGISTRATION_USES.join(' / ') + '（非空数组）。')
    else allowedUses = [...new Set(rr.allowedUses)]
  }
  if (rightsStatus === 'clear' && license === 'unknown') add('AR-4001', 'rights.status', 'rights.status=clear 需要显式非 unknown 的 license；否则请使用 needs-review。')
  const rights = { status: rightsStatus, license, allowedUses }
  for (const key of ['attribution', 'restrictions', 'expiresAt']) { if (rr[key] !== undefined) { if (typeof rr[key] !== 'string' || rr[key].length > 500) add('AR-4001', 'rights.' + key, 'rights.' + key + ' 必须为字符串且不超过 500 字符。'); else if (rr[key].trim() !== '') rights[key] = rr[key].trim() } }

  for (const key of ['lineage', 'design', 'print', 'model3d', 'video']) if (raw[key] !== undefined && !isObject(raw[key])) add('AR-4001', key, key + ' 必须是对象。')
  if (raw.runId !== undefined && (typeof raw.runId !== 'string' || raw.runId.length > 80)) add('AR-4001', 'runId', 'runId 必须为不超过 80 字符的字符串。')
  if (raw.idempotencyKey !== undefined && (typeof raw.idempotencyKey !== 'string' || raw.idempotencyKey.trim() === '' || raw.idempotencyKey.trim().length > 120)) add('AR-4001', 'idempotencyKey', 'idempotencyKey 必须为 1–120 字符的字符串。')
  if (raw.dryRun !== undefined && typeof raw.dryRun !== 'boolean') add('AR-4001', 'dryRun', 'dryRun 必须是布尔值。')

  return {
    errors, title, files, kind, status, source, tags, notes, role, localName, collection,
    rights, rightsSpecified: raw.rights !== undefined || raw.license !== undefined,
    license, schemaVersion, artifactKind: artifactKindFor(kind), tagsProvided: raw.tags !== undefined,
    dryRun: raw.dryRun === true, idempotencyKeyInput: raw.idempotencyKey === undefined ? '' : raw.idempotencyKey.trim(),
    lineage: isObject(raw.lineage) ? raw.lineage : undefined, design: isObject(raw.design) ? raw.design : undefined,
    print: isObject(raw.print) ? raw.print : undefined, model3d: isObject(raw.model3d) ? raw.model3d : undefined, video: isObject(raw.video) ? raw.video : undefined,
    runId: typeof raw.runId === 'string' ? raw.runId.trim() : '', parentId: typeof raw.parentId === 'string' ? raw.parentId.trim() : '',
  }
}

function ledgerPath(projectDir) { return join(projectDir, ASSET_REGISTRATION_LEDGER_RELATIVE) }
function readLedger(projectDir) {
  try {
    const parsed = JSON.parse(readFileSync(ledgerPath(projectDir), 'utf8'))
    if (isObject(parsed) && isObject(parsed.registrations)) return { version: 1, registrations: parsed.registrations }
  } catch (error) { /* fresh ledger */ }
  return { version: 1, registrations: {} }
}
function writeLedger(projectDir, ledger) {
  const path = ledgerPath(projectDir)
  mkdirSync(dirname(path), { recursive: true })
  const temp = path + '.tmp-' + String(process.pid)
  writeFileSync(temp, JSON.stringify({ version: 1, updatedAt: new Date().toISOString(), registrations: ledger.registrations }, null, 2) + '\n', 'utf8')
  renameSync(temp, path)
}

function standardError(code, errors, extra = {}) {
  const list = Array.isArray(errors) ? errors : [{ code, field: '', message: String(errors) }]
  return {
    ok: false, action: 'register', contract: ASSET_REGISTRATION_CONTRACT, schemaVersion: ASSET_REGISTRATION_SCHEMA_VERSION,
    errorCode: code, error: list.map((item) => (item.field ? item.field + ': ' : '') + item.message).join('；'), errors: list,
    hint: '修正后重试；可用 design-hub asset action=register dryRun=true 或 design_asset({ action:"register", dryRun:true, ... }) 预检。', ...extra,
  }
}

function publicFiles(files) { return files.map((file) => ({ path: file.path, sha256: file.sha256, bytes: file.bytes, mime: file.mime, ...(file.width ? { width: file.width } : {}), ...(file.height ? { height: file.height } : {}) })) }

function computeIdempotencyKey(projectDir, norm) {
  if (norm.idempotencyKeyInput) return norm.idempotencyKeyInput
  return 'reg_auto_' + sha256(JSON.stringify({ project: projectDir, kind: norm.kind, title: norm.title, role: norm.role, files: norm.files.map((file) => file.sha256) })).slice(0, 32)
}

/**
 * Register one deliverable through the standard registration flow.
 * @param {object} options { projectPath?, root?, dryRun?, ...registration fields or registration:{...} }
 */
export function registerAsset(options = {}) {
  const opts = isObject(options) ? options : {}
  const projectDir = resolve(typeof opts.projectPath === 'string' && opts.projectPath.trim() !== '' ? opts.projectPath : process.cwd())
  const root = typeof opts.root === 'string' && opts.root.trim() !== '' ? opts.root : (typeof opts.libraryRoot === 'string' && opts.libraryRoot.trim() !== '' ? opts.libraryRoot : undefined)
  const parsed = parseRequest(opts)
  if (parsed.ok !== true) return standardError('AR-4001', parsed.errors)
  const norm = normalizeRequest(parsed.raw, projectDir)
  if (norm.errors.length > 0) return standardError(norm.errors[0].code, norm.errors)
  const dryRun = opts.dryRun === true || norm.dryRun === true
  const idempotencyKey = computeIdempotencyKey(projectDir, norm)
  const ledger = readLedger(projectDir)
  const existing = ledger.registrations[idempotencyKey]

  if (existing !== undefined) {
    if (dryRun) {
      return {
        ok: true, action: 'register', contract: ASSET_REGISTRATION_CONTRACT, schemaVersion: ASSET_REGISTRATION_SCHEMA_VERSION, dryRun: true, status: 'planned', idempotentReplay: true, idempotencyKey,
        plan: { title: norm.title, kind: norm.kind, status: norm.status, files: publicFiles(norm.files), rights: norm.rights, role: norm.role, localName: norm.localName, ...(norm.collection ? { collection: norm.collection } : {}) },
        warnings: ['dryRun=true：未写入 manifest、资产库、项目引用或集合。该幂等键已存在，真实执行会回放原登记。'],
      }
    }
    const found = getAsset({ root, id: existing.assetId })
    if (found.ok !== true) return standardError('AR-4091', [{ code: 'AR-4091', field: 'idempotencyKey', message: '已有登记记录指向的资产不存在：' + String(existing.assetId || '') + '；请恢复/校验资产库，或使用新的 idempotencyKey 重新登记。' }], { idempotencyKey, existingReceipt: existing, hint: '校验/恢复资产库，或使用新的 idempotencyKey 重新登记；可用 dryRun:true 预检。' })
    const warnings = []
    const linked = linkAsset({ root, projectPath: projectDir, id: existing.assetId, revisionId: existing.revisionId, role: existing.role, localName: existing.localName })
    if (linked.ok !== true) warnings.push('项目链接刷新失败：' + String(linked.error || 'unknown'))
    if (norm.rightsSpecified) { const updated = updateAssetRights({ root, id: existing.assetId, rights: { ...norm.rights, restrictions: norm.rights.restrictions || '' } }); if (updated.ok !== true) warnings.push('权利更新失败：' + String(updated.error || 'unknown')) }
    if (norm.collection) { const cols = listCollections({ root }); const col = cols.ok ? (cols.collections.find((entry) => entry.name === norm.collection || entry.id === norm.collection) || null) : null; if (col) { const added = addToCollection({ root, name: col.name, id: existing.assetId }); if (added.ok !== true) warnings.push('加入集合失败：' + String(added.error || 'unknown')) } else warnings.push('集合不存在，未加入：' + norm.collection) }
    const fresh = getAsset({ root, id: existing.assetId })
    const receipt = { ...existing, ...(fresh.ok === true ? { rights: fresh.asset.rights || existing.rights, status: fresh.asset.status || existing.status } : {}), warnings: [...(existing.warnings || []), ...warnings] }
    ledger.registrations[idempotencyKey] = receipt
    writeLedger(projectDir, ledger)
    return { ok: true, action: 'register', contract: ASSET_REGISTRATION_CONTRACT, schemaVersion: ASSET_REGISTRATION_SCHEMA_VERSION, dryRun: false, status: 'replayed', idempotentReplay: true, idempotencyKey, receipt, warnings, next: nextSteps(receipt) }
  }

  if (dryRun) {
    return {
      ok: true, action: 'register', contract: ASSET_REGISTRATION_CONTRACT, schemaVersion: ASSET_REGISTRATION_SCHEMA_VERSION, dryRun: true, status: 'planned', idempotentReplay: false, idempotencyKey,
      plan: { title: norm.title, kind: norm.kind, status: norm.status, files: publicFiles(norm.files), rights: norm.rights, role: norm.role, localName: norm.localName, ...(norm.collection ? { collection: norm.collection } : {}) },
      warnings: ['dryRun=true：校验通过，但未写入 manifest、全局资产库、项目引用或集合；去掉 dryRun 后执行真实登记。'],
    }
  }

  const workbench = readWorkbench(projectDir)
  if (workbench.error) return standardError('AR-5001', [{ code: 'AR-5001', field: 'projectPath', message: '读取 workbench manifest 失败：' + workbench.error }])
  const created = createArtifact(workbench.manifest, {
    title: norm.title, kind: norm.artifactKind,
    files: norm.files.map((file) => ({ path: file.absolutePath, mime: file.mime, ...(file.width ? { width: file.width } : {}), ...(file.height ? { height: file.height } : {}) })),
    source: norm.source, runId: norm.runId || undefined, lineage: norm.lineage, design: norm.design, print: norm.print, model3d: norm.model3d, video: norm.video,
    status: norm.status, tags: norm.tags, notes: norm.notes, parentId: norm.parentId || undefined,
  }, projectDir)
  if (created.ok !== true) return standardError('AR-4001', [{ code: 'AR-4001', field: 'artifact', message: created.error || '创建文稿失败' }])
  const artifact = created.artifact
  artifact.assetKind = norm.kind
  writeWorkbench(projectDir, workbench.manifest)

  const rollback = () => {
    try {
      const latest = readWorkbench(projectDir)
      latest.manifest.artifacts = latest.manifest.artifacts.filter((entry) => entry.id !== artifact.id)
      for (const run of latest.manifest.runs || []) if (Array.isArray(run.outputs)) run.outputs = run.outputs.filter((id) => id !== artifact.id)
      writeWorkbench(projectDir, latest.manifest)
    } catch (error) { /* best effort rollback */ }
  }

  let imported
  try { imported = importManifest({ root, projectPath: projectDir, dryRun: false, autoLink: false }) } catch (error) { rollback(); return standardError('AR-5001', [{ code: 'AR-5001', field: 'assetLibrary', message: '导入全局资产库异常：' + String(error.message || error) }]) }
  if (!imported || imported.ok !== true) { rollback(); return standardError('AR-5001', [{ code: 'AR-5001', field: 'assetLibrary', message: '导入全局资产库失败：' + String(imported?.warnings?.map((w) => w.error || '').filter(Boolean).join('、') || imported?.error || 'unknown') }], { warnings: imported?.warnings || [] }) }
  const entry = (imported.imported || []).find((item) => item.legacyId === 'artifact:' + artifact.id)
  if (entry === undefined) {
    rollback()
    const related = (imported.warnings || []).filter((item) => item.artifactId === artifact.id || item.error === 'file-not-found' || item.error === 'no-readable-files')
    return standardError('AR-5002', [{ code: 'AR-5002', field: 'assetLibrary', message: '资产库未接收该登记（未找到导入条目）' }], { warnings: imported.warnings || [], relatedWarnings: related })
  }
  const warnings = [...(created.warnings || []), ...(imported.warnings || []).filter((item) => item.artifactId === artifact.id)]
  if (!norm.rightsSpecified || norm.rights.status !== 'clear' || norm.rights.license !== 'unknown') {
    // apply the normalized rights (including safe defaults needs-review/unknown/internal)
    const updated = updateAssetRights({ root, id: entry.assetId, rights: { ...norm.rights, restrictions: norm.rights.restrictions || '' } })
    if (updated.ok !== true) warnings.push('权利写入失败，资产保留默认 needs-review：' + String(updated.error || 'unknown'))
  }
  const linked = linkAsset({ root, projectPath: projectDir, id: entry.assetId, revisionId: entry.revisionId, role: norm.role, localName: norm.localName })
  if (linked.ok !== true) warnings.push('项目链接失败：' + String(linked.error || 'unknown'))
  let collectionName = ''
  if (norm.collection) {
    const cols = listCollections({ root })
    const col = cols.ok ? (cols.collections.find((item) => item.name === norm.collection || item.id === norm.collection) || null) : null
    if (col === null) warnings.push('集合不存在，未加入：' + norm.collection)
    else { const added = addToCollection({ root, name: col.name, id: entry.assetId }); if (added.ok !== true) warnings.push('加入集合失败：' + String(added.error || 'unknown')); else collectionName = col.name }
  }
  const fresh = getAsset({ root, id: entry.assetId })
  const finalAsset = fresh.ok === true ? fresh.asset : null
  const receipt = {
    registrationId: idempotencyKey.startsWith('reg_') ? idempotencyKey : 'reg_' + sha256(idempotencyKey).slice(0, 24),
    idempotencyKey, registeredAt: new Date().toISOString(), schemaVersion: ASSET_REGISTRATION_SCHEMA_VERSION,
    title: norm.title, kind: norm.kind, status: norm.status, artifactId: artifact.id, assetId: entry.assetId, revisionId: entry.revisionId,
    role: norm.role, localName: norm.localName, sha256: norm.files[0].sha256, bytes: norm.files.reduce((sum, file) => sum + file.bytes, 0), files: publicFiles(norm.files),
    rights: finalAsset?.rights || norm.rights, tags: norm.tags, source: norm.source, ...(collectionName ? { collection: collectionName } : {}),
    links: { project: projectDir, refsPath: join(projectDir, '.design-hub', 'asset-refs.json'), manifestPath: join(projectDir, '.design-hub', 'workbench', 'manifest.json') },
    warnings: warnings.length ? warnings : [],
  }
  ledger.registrations[idempotencyKey] = receipt
  writeLedger(projectDir, ledger)
  return { ok: true, action: 'register', contract: ASSET_REGISTRATION_CONTRACT, schemaVersion: ASSET_REGISTRATION_SCHEMA_VERSION, dryRun: false, status: 'registered', idempotentReplay: false, idempotencyKey, receipt, warnings: receipt.warnings, next: nextSteps(receipt) }
}

function nextSteps(receipt) {
  return [
    { tool: 'present', args: { files: receipt.files.map((file) => ({ path: isAbsolute(file.path) ? file.path : join(receipt.links.project, file.path) })) }, why: '用官方交付卡/右侧栏打开产物；不要自建预览器。' },
    { tool: 'design_asset', args: { action: 'get', id: receipt.assetId }, why: '读取全局资产详情与修订族。' },
    { tool: 'design_asset', args: { action: 'query', text: receipt.title }, why: '按标题检索已登记资产。' },
  ]
}

export function renderAssetRegistration(value) {
  if (!isObject(value)) return '资产登记返回为空。'
  if (value.ok !== true) {
    return ['# 资产登记失败', '', '- 错误码：' + String(value.errorCode || 'unknown'), '- 错误：' + String(value.error || '未知错误'), ...(Array.isArray(value.errors) ? value.errors.map((item) => '- ' + (item.field ? '`' + item.field + '`：' : '') + item.message) : []), value.hint ? '- 提示：' + value.hint : ''].filter(Boolean).join('\n')
  }
  if (value.dryRun === true) {
    const plan = value.plan || {}
    return ['# 资产登记预检（dryRun · ' + String(value.status || 'planned') + '）', '', '- 契约：`' + value.contract + '` v' + value.schemaVersion + ' · 幂等键：`' + value.idempotencyKey + '`' + (value.idempotentReplay ? '（已存在，真实执行会回放）' : ''), '- 标题：' + String(plan.title || '') + ' · kind：' + String(plan.kind || '') + ' · status：' + String(plan.status || ''), '- 文件数：' + String((plan.files || []).length) + ' · 权利：' + JSON.stringify(plan.rights || {}), ...(value.warnings || []).map((item) => '- ' + item)].join('\n')
  }
  const r = value.receipt || {}
  const lines = ['# 资产登记 ' + (value.idempotentReplay ? '回放（幂等）' : '成功'), '', '- 契约：`' + value.contract + '` v' + value.schemaVersion + ' · 幂等键：`' + value.idempotencyKey + '`', '- 标题：' + String(r.title || '') + ' · kind：' + String(r.kind || '') + ' · status：' + String(r.status || ''), '- artifact：`' + String(r.artifactId || '') + '` · asset：`' + String(r.assetId || '') + '` · revision：`' + String(r.revisionId || '') + '`', '- sha256：`' + String(r.sha256 || '') + '` · bytes：' + String(r.bytes ?? '') + ' · files：' + String((r.files || []).length), '- 权利：' + String(r.rights?.status || '') + ' / ' + String(r.rights?.license || '') + ' / allowedUses=' + String((r.rights?.allowedUses || []).join(','))]
  if (r.collection) lines.push('- 集合：' + r.collection)
  if ((value.warnings || []).length) lines.push('- warnings：' + value.warnings.join('；'))
  lines.push('', '> 默认权利 needs-review / license unknown / allowedUses internal；clear 需显式非 unknown 许可。登记不代表版权/合规结论，仍需人工权利复核。')
  return lines.join('\n')
}
