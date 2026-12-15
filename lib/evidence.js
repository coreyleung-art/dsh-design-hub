import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { getPrototype, prototypeHtml } from './prototype.js'

export const EVIDENCE_VERSION = 1

function root(projectDir) { return resolve(typeof projectDir === 'string' && projectDir.trim() !== '' ? projectDir : process.cwd()) }
function evidenceDir(projectDir) { return join(root(projectDir), '.design-hub', 'evidence') }
function now() { return new Date().toISOString() }

export function browserCandidates() {
  const candidates = []
  if (process.env.DSH_DESIGN_BROWSER) candidates.push(process.env.DSH_DESIGN_BROWSER)
  if (process.platform === 'win32') {
    candidates.push(
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    )
  } else if (process.platform === 'darwin') {
    candidates.push('/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
  } else {
    candidates.push('/usr/bin/microsoft-edge', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser')
  }
  return candidates.filter((entry) => existsSync(entry))
}

function runBrowser(browser, args, timeoutMs) {
  return new Promise((resolvePromise) => {
    let settled = false
    let stderr = ''
    const child = spawn(browser, args, { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] })
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      try { child.kill('SIGKILL') } catch { /* ignore */ }
      resolvePromise({ ok: false, error: '浏览器截图超时（' + String(timeoutMs) + 'ms）', stderr })
    }, timeoutMs)
    child.stderr.on('data', (chunk) => { if (stderr.length < 8000) stderr += String(chunk) })
    child.on('error', (error) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolvePromise({ ok: false, error: String(error.message || error), stderr })
    })
    child.on('exit', (code) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolvePromise({ ok: code === 0, code, error: code === 0 ? '' : '浏览器退出码 ' + String(code), stderr })
    })
  })
}

const EVIDENCE_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data: blob:; script-src 'unsafe-inline'; font-src data:; connect-src 'none'; frame-src 'none'"

export function constrainHtml(html) {
  let output = String(html).replace(/<base\b[^>]*>/gi, '')
  output = output.replace(/\b(src|href|poster|srcset)\s*=\s*(["'])(?:file|https?):\/\/[\s\S]*?\2/gi, '$1=""')
  const meta = '<meta http-equiv="Content-Security-Policy" content="' + EVIDENCE_CSP + '">'
  if (/<head[^>]*>/i.test(output)) return output.replace(/<head([^>]*)>/i, '<head$1>' + meta)
  return '<!doctype html><html><head>' + meta + '</head><body>' + output + '</body></html>'
}

/**
 * Render a trusted, locally-generated HTML string with an isolated headless
 * browser profile. No caller-supplied URL is accepted, so this cannot be used
 * as a general web fetcher. External DNS is mapped to NOTFOUND.
 */
export async function captureHtml(projectDir, html, options = {}) {
  if (typeof html !== 'string' || html.trim() === '') return { ok: false, error: '需要 HTML。' }
  const browser = browserCandidates()[0]
  if (browser === undefined) return { ok: false, error: '未找到 Edge/Chrome/Chromium；可设置 DSH_DESIGN_BROWSER。' }
  const width = Math.max(320, Math.min(2400, Number(options.width) || 1440))
  const height = Math.max(240, Math.min(2400, Number(options.height) || 1000))
  const timeoutMs = Math.max(3000, Math.min(30000, Number(options.timeoutMs) || 15000))
  const outputDir = evidenceDir(projectDir)
  mkdirSync(outputDir, { recursive: true })
  const token = 'ev-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7)
  // Keep the temporary page/profile inside the project evidence folder.
  // On Windows, Chrome's network sandbox can be denied writes under the OS
  // temp directory even when the parent process can create files there.
  const temp = mkdtempSync(join(outputDir, '.capture-'))
  const page = join(temp, 'page.html')
  const profile = join(temp, 'profile')
  const shot = join(outputDir, (options.name || token) + '.png')
  try {
    mkdirSync(profile, { recursive: true })
    writeFileSync(page, constrainHtml(html), 'utf8')
    const headlessShell = basename(browser).toLowerCase().includes('chrome-headless-shell')
    const args = [
      // chrome-headless-shell already is headless and needs no Windows sandbox;
      // passing --headless=new to it crashes (exit 0x80000003). Regular Chrome
      // keeps the explicit new headless switch.
      ...(headlessShell ? ['--no-sandbox'] : ['--headless=new']),
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-sync',
      '--disable-background-networking',
      '--disable-component-update',
      '--disable-default-apps',
      '--disable-features=Translate,OptimizationHints,MediaRouter',
      '--no-proxy-server',
      '--proxy-server=direct://',
      '--proxy-bypass-list=*',
      '--no-pings',
      '--metrics-recording-only',
      '--mute-audio',
      '--force-device-scale-factor=1',
      '--run-all-compositor-stages-before-draw',
      '--virtual-time-budget=4000',
      '--host-resolver-rules=MAP * ~NOTFOUND',
      '--allow-file-access-from-files',
      '--user-data-dir=' + profile,
      '--window-size=' + String(width) + ',' + String(height),
      '--screenshot=' + shot,
      pathToFileURL(page).href,
    ]
    const result = await runBrowser(browser, args, timeoutMs)
    if (result.ok !== true) return { ok: false, error: result.error, stderr: result.stderr.slice(0, 1200), browser }
    if (existsSync(shot) !== true) return { ok: false, error: '浏览器没有生成截图。', stderr: result.stderr.slice(0, 1200), browser }
    const bytes = statSync(shot).size
    if (bytes < 100) return { ok: false, error: '截图文件为空。', browser }
    return { ok: true, path: shot, relativePath: join('.design-hub', 'evidence', basename(shot)), bytes, width, height, browser, createdAt: now() }
  } catch (error) {
    return { ok: false, error: String(error.message || error), browser }
  } finally {
    try { rmSync(temp, { recursive: true, force: true }) } catch { /* ignore */ }
  }
}

export async function capturePrototype(projectDir, id, revision, options = {}) {
  const found = getPrototype(projectDir, id, Number.isInteger(revision) ? revision : undefined)
  if (found.ok !== true) return found
  const rendered = prototypeHtml(projectDir, id, Number.isInteger(revision) ? revision : found.revision.revision, false)
  if (rendered.ok !== true) return rendered
  const name = 'prototype-' + id + '-r' + String(found.revision.revision) + '-' + Date.now().toString(36)
  const result = await captureHtml(projectDir, rendered.html, { ...options, name })
  if (result.ok !== true) return result
  return { ...result, prototypeId: id, revision: found.revision.revision }
}

export function listEvidence(projectDir) {
  const dir = evidenceDir(projectDir)
  if (existsSync(dir) !== true) return { ok: true, evidence: [] }
  const evidence = readdirSync(dir)
    .filter((name) => name.toLowerCase().endsWith('.png'))
    .map((name) => {
      const path = join(dir, name)
      return { path, relativePath: join('.design-hub', 'evidence', name), bytes: statSync(path).size }
    })
    .sort((a, b) => b.path.localeCompare(a.path))
  return { ok: true, evidence }
}
