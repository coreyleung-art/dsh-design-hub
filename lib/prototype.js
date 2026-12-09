import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

export const PROTOTYPE_VERSION = 1
export const MAX_HTML = 400000
export const MAX_REVISIONS = 40
export const MAX_DESIGNS = 32

function now() { return new Date().toISOString() }
function root(projectDir) { return resolve(typeof projectDir === 'string' && projectDir.trim() !== '' ? projectDir : process.cwd()) }
function file(projectDir) { return join(root(projectDir), '.design-hub', 'prototypes.json') }
function nextId() { return 'proto-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) }
function cleanTitle(value, fallback) { return String(value || fallback).trim().slice(0, 120) || fallback }

function emptyStore() { return { version: PROTOTYPE_VERSION, updatedAt: '', designs: [], selections: {} } }

function cleanSession(value) { return String(value || 'default').replace(/[^a-zA-Z0-9._:-]/g, '_').slice(0, 120) || 'default' }

function isSelection(value) {
  return value !== null && typeof value === 'object' && (typeof value.selector === 'string' || typeof value.tag === 'string')
}

function selectionMap(store, designId) {
  const value = store.selections[designId]
  if (value === null || value === undefined) return {}
  if (isSelection(value)) return { default: value }
  if (typeof value === 'object' && Array.isArray(value) !== true) return { ...value }
  return {}
}

function readSessionSelection(store, designId, sessionId) {
  return selectionMap(store, designId)[cleanSession(sessionId)] || null
}

function writeSessionSelection(store, designId, sessionId, selection) {
  const map = selectionMap(store, designId)
  const key = cleanSession(sessionId)
  if (selection === null || selection === undefined) delete map[key]
  else map[key] = selection
  store.selections[designId] = map
}

function normalizeStore(raw) {
  const store = raw !== null && typeof raw === 'object' ? raw : emptyStore()
  if (Array.isArray(store.designs) !== true) store.designs = []
  if (store.selections === null || typeof store.selections !== 'object' || Array.isArray(store.selections)) store.selections = {}
  if (typeof store.version !== 'number') store.version = PROTOTYPE_VERSION
  return store
}

export function readPrototypes(projectDir) {
  const path = file(projectDir)
  if (existsSync(path) !== true) return emptyStore()
  try { return normalizeStore(JSON.parse(readFileSync(path, 'utf8'))) } catch { return emptyStore() }
}

export function writePrototypes(projectDir, store) {
  const normalized = normalizeStore(store)
  normalized.updatedAt = now()
  const path = file(projectDir)
  mkdirSync(join(path, '..'), { recursive: true })
  writeFileSync(path, JSON.stringify(normalized, null, 2) + '\n', 'utf8')
  return normalized
}

export function listPrototypes(projectDir, sessionId = 'default') {
  const store = readPrototypes(projectDir)
  return {
    ok: true,
    designs: store.designs.map((design) => ({
      id: design.id,
      name: design.name,
      title: design.title,
      currentRevision: design.currentRevision,
      revisions: design.revisions.length,
      updatedAt: design.updatedAt,
      createdAt: design.createdAt,
      selection: readSessionSelection(store, design.id, sessionId),
    })),
    updatedAt: store.updatedAt,
  }
}

export function getPrototype(projectDir, id, revision, sessionId = 'default') {
  const store = readPrototypes(projectDir)
  const design = store.designs.find((entry) => entry.id === id)
  if (design === undefined) return { ok: false, error: 'design 不存在：' + id }
  const revisionNumber = Number.isInteger(revision) ? revision : design.currentRevision
  const entry = design.revisions.find((item) => item.revision === revisionNumber)
  if (entry === undefined) return { ok: false, error: '修订不存在：r' + revisionNumber }
  return { ok: true, design: summary(design), revision: entry, selection: readSessionSelection(store, id, sessionId) }
}

function summary(design) {
  return {
    id: design.id,
    name: design.name,
    title: design.title,
    currentRevision: design.currentRevision,
    revisions: design.revisions.length,
    createdAt: design.createdAt,
    updatedAt: design.updatedAt,
  }
}

export function applyPrototype(projectDir, input = {}, sessionId = 'default') {
  if (typeof input.oldString === 'string' && input.oldString !== '' && typeof input.newString !== 'string') return { ok: false, error: 'oldString 需要配 newString。' }
  if (typeof input.newString === 'string' && input.newString.length > 0 && typeof input.oldString !== 'string') return { ok: false, error: 'newString 需要配 oldString。' }
  const store = readPrototypes(projectDir)
  let design = input.asNew === true ? undefined : store.designs.find((entry) => entry.id === input.id)
  if (design === undefined && input.id !== undefined && input.id !== '' && input.asNew !== true) return { ok: false, error: 'design 不存在：' + input.id }
  if (design === undefined) {
    if (store.designs.length >= MAX_DESIGNS) return { ok: false, error: '原型方案已达到上限 ' + MAX_DESIGNS }
    const title = cleanTitle(input.title || input.name, 'Prototype ' + (store.designs.length + 1))
    design = {
      id: nextId(),
      name: cleanTitle(input.name || input.title, title),
      title,
      createdAt: now(),
      updatedAt: now(),
      currentRevision: 0,
      revisions: [],
    }
    store.designs.push(design)
  }
  const current = design.revisions.find((entry) => entry.revision === design.currentRevision)
  let html = typeof input.html === 'string' ? input.html : ''
  if (typeof input.oldString === 'string' && input.oldString !== '') {
    if (current === undefined) return { ok: false, error: '当前没有 HTML，不能做局部替换。' }
    if (typeof input.newString !== 'string') return { ok: false, error: '需要 newString。' }
    const matches = current.html.split(input.oldString).length - 1
    if (matches !== 1) return { ok: false, error: 'oldString 需要恰好匹配一次，当前匹配 ' + matches + ' 次。' }
    html = current.html.replace(input.oldString, input.newString)
  }
  if (html === '') return { ok: false, error: '需要 html，或 oldString + newString。' }
  if (html.length > MAX_HTML) return { ok: false, error: 'HTML 超过 ' + MAX_HTML + ' 字符。' }
  if (design.revisions.length >= MAX_REVISIONS) return { ok: false, error: '修订已达到上限 ' + MAX_REVISIONS }
  design.currentRevision += 1
  const revision = {
    revision: design.currentRevision,
    title: cleanTitle(input.title, design.title),
    note: String(input.note || '').slice(0, 500),
    html,
    createdAt: now(),
  }
  design.revisions.push(revision)
  design.title = revision.title
  design.updatedAt = revision.createdAt
  writeSessionSelection(store, design.id, sessionId, null)
  writePrototypes(projectDir, store)
  return { ok: true, design: summary(design), revision, project: root(projectDir), session: cleanSession(sessionId) }
}

export function setSelection(projectDir, input = {}, sessionId = 'default') {
  const store = readPrototypes(projectDir)
  const design = store.designs.find((entry) => entry.id === input.id)
  if (design === undefined) return { ok: false, error: 'design 不存在：' + input.id }
  const selection = input.selection !== null && typeof input.selection === 'object' ? input.selection : null
  const key = cleanSession(sessionId)
  if (selection === null) {
    writeSessionSelection(store, design.id, key, null)
  } else {
    writeSessionSelection(store, design.id, key, {
      revision: Number(selection.revision) || design.currentRevision,
      tag: String(selection.tag || '').slice(0, 40),
      selector: String(selection.selector || '').slice(0, 500),
      text: String(selection.text || '').slice(0, 500),
      outerHTML: String(selection.outerHTML || '').slice(0, 2000),
      rect: selection.rect !== null && typeof selection.rect === 'object' ? selection.rect : null,
      at: now(),
    })
  }
  writePrototypes(projectDir, store)
  return { ok: true, selection: readSessionSelection(store, design.id, key), session: key }
}

export function getSelection(projectDir, id, sessionId = 'default') {
  const store = readPrototypes(projectDir)
  return { ok: true, selection: readSessionSelection(store, id, sessionId), session: cleanSession(sessionId) }
}

function escapeForScript(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

export function prototypeHtml(projectDir, id, revision, select) {
  const found = getPrototype(projectDir, id, Number.isInteger(revision) ? revision : undefined)
  if (found.ok !== true) return found
  if (select !== true) return { ok: true, html: found.revision.html }
  const payload = escapeForScript({ type: 'design-hub:selection' })
  const script = [
    '<script>',
    '(function(){',
    'var pick=' + (select === true ? 'true' : 'false') + ';',
    'function cssPath(el){if(!el||el.nodeType!==1)return "";if(el.id)return "#"+String(el.id).replace(/([^a-zA-Z0-9_-])/g,"\\\\$1");var parts=[];while(el&&el.nodeType===1&&parts.length<4){var part=el.tagName.toLowerCase();if(el.className&&typeof el.className==="string"){var first=el.className.trim().split(/\\s+/)[0];if(first)part+="."+first.replace(/([^a-zA-Z0-9_-])/g,"\\\\$1");}var parent=el.parentElement;if(parent){var same=0;for(var i=0;i<parent.children.length;i++){if(parent.children[i]===el)break;if(parent.children[i].tagName===el.tagName)same++;}if(same>0)part+=":nth-of-type("+(same+1)+")";}parts.unshift(part);el=parent;}return parts.join(" > ");}',
    'if(pick){document.addEventListener("click",function(e){var el=e.target;if(!el||el.nodeType!==1)return;e.preventDefault();e.stopPropagation();var r=el.getBoundingClientRect();parent.postMessage({type:"design-hub:selection",selection:{tag:el.tagName.toLowerCase(),selector:cssPath(el),text:(el.textContent||"").trim().slice(0,300),outerHTML:String(el.outerHTML||"").slice(0,2000),rect:{x:r.x,y:r.y,width:r.width,height:r.height}},"*");},true);}',
    '})();',
    '</script>',
  ].join('')
  return { ok: true, html: found.revision.html.replace(/<\/body>/i, script + '</body>') + (found.revision.html.match(/<\/body>/i) ? '' : script) }
}
