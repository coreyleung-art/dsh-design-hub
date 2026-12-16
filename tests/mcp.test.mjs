/**
 * MCP adapter tests: manifest sync with real Host definitions, stdio JSON-RPC
 * lifecycle, tools/list & tools/call over a deterministic fake Host, error
 * propagation, tool profiles, endpoint security/config helpers, and package wiring.
 */
import { spawn, spawnSync } from 'node:child_process'
import { createServer } from 'node:http'
import { createInterface } from 'node:readline'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describeDesignHubTools } from '../index.js'
import { buildDesignEntryManifest } from '../lib/entry.js'
import { getRegistry } from '../lib/plugin-registry.js'
import {
  createMcpServer,
  loadMcpToolManifest,
  parseMcpArgs,
  renderMcpConfig,
  resolveMcpEndpoint,
  selectMcpTools,
  MCP_LATEST_PROTOCOL_VERSION,
  MCP_LIMITED_PROTOCOL_VERSIONS,
  MCP_DEFAULT_TIMEOUT_MS,
} from '../lib/mcp-server.js'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const MCP_BIN = join(ROOT, 'bin', 'design-hub-mcp.mjs')
const CLI_BIN = join(ROOT, 'bin', 'design-hub.mjs')
const PACKAGE = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// ---------------------------------------------------------------- manifest sync
const manifestRaw = JSON.parse(readFileSync(join(ROOT, 'lib', 'mcp-tool-manifest.json'), 'utf8'))
const manifest = loadMcpToolManifest()
const actualTools = describeDesignHubTools()
const entryManifest = buildDesignEntryManifest()
check('manifest metadata', manifestRaw.schemaVersion === 1 && manifestRaw.serverName === 'design-hub' && manifestRaw.toolCount === 24 && manifestRaw.generatedBy === 'scripts/build-mcp-manifest.mjs')
check('manifest 24 tools', manifest.length === 24 && manifestRaw.tools.length === 24)
check('manifest sync with real definitions', JSON.stringify(manifest) === JSON.stringify(actualTools))
check('manifest tool names match entry', manifest.map((tool) => tool.name).sort().join(',') === entryManifest.tools.map((tool) => tool.name).sort().join(','))
check('manifest starts with design_entry', manifest[0].name === 'design_entry' && manifest[0].inputSchema.properties.section.enum.includes('modules') && manifest[0].inputSchema.properties.goal.type === 'string')
const manifestMobile = manifest.find((tool) => tool.name === 'design_mobile')
check('manifest design_mobile reflects 25 modules / gesture 2.37.2', manifestMobile.description.includes('25 个交互部件与手势模块') && manifestMobile.description.includes('手势动作') && manifestMobile.inputSchema.properties.category.description.includes('gesture') && manifestMobile.inputSchema.properties.componentId.description.includes('25 个') && manifestMobile.inputSchema.properties.componentId.description.includes('pull-refresh'))
check('manifest design_mobile reflects login + auth templates', manifestMobile.description.includes('7 个登录交互原型模板') && manifestMobile.description.includes('5 个跨 App 授权登录逻辑模板') && manifestMobile.description.includes('16 条安全规则') && manifestMobile.description.includes('29 个官方来源') && manifestMobile.inputSchema.properties.action.enum.includes('login-templates') && manifestMobile.inputSchema.properties.action.enum.includes('auth-flow') && manifestMobile.inputSchema.properties.flowId.description.includes('identity-chain') && manifestMobile.inputSchema.properties.variantId.description.includes('web-qr-login') && manifestMobile.inputSchema.properties.providerId.description.includes('wecom'))
check('manifest design_mobile reflects auth standard components + contracts', manifestMobile.description.includes('8 个 P0 授权标准部件') && manifestMobile.description.includes('8 个 P1 账号安全与恢复标准部件') && manifestMobile.description.includes('17 个 AUTH_* 标准错误码') && manifestMobile.description.includes('AuthProviderAdapter') && manifestMobile.description.includes('17 个一致性场景') && ['auth-components', 'auth-component', 'auth-kit', 'auth-contracts'].every((action) => manifestMobile.inputSchema.properties.action.enum.includes(action)) && manifestMobile.inputSchema.properties.componentId.description.includes('auth-provider-list') && manifestMobile.inputSchema.properties.componentId.description.includes('auth-result-recovery') && manifestMobile.inputSchema.properties.componentId.description.includes('account-recovery-panel') && manifestMobile.inputSchema.properties.componentId.description.includes('third-party-sdk-notice') && manifestMobile.inputSchema.properties.category.description.includes('entry / authorize / binding / account') && manifestMobile.inputSchema.properties.category.description.includes('recovery-security / sessions / privacy') && manifestMobile.inputSchema.properties.phase.enum.join(',') === 'P0,P1' && manifestMobile.inputSchema.properties.phase.description.includes('P1'))
check('manifest design_mobile reflects P2 extension providers', manifestMobile.description.includes('P2 扩展 Provider 标准件') && manifestMobile.description.includes('passkey') && manifestMobile.description.includes('enterprise-sso') && manifestMobile.description.includes('22 个官方来源') && manifestMobile.description.includes('21 个专项一致性场景') && manifestMobile.inputSchema.properties.action.enum.includes('auth-providers') && manifestMobile.inputSchema.properties.action.enum.includes('auth-provider') && manifestMobile.inputSchema.properties.providerId.description.includes('passkey') && manifestMobile.inputSchema.properties.providerId.description.includes('enterprise-sso') && manifestMobile.inputSchema.properties.variantId.description.includes('platform-authenticator') && manifestMobile.inputSchema.properties.variantId.description.includes('saml2-websso') && manifestMobile.inputSchema.properties.category.description.includes('passwordless / consumer-idp / enterprise-sso') && manifestMobile.inputSchema.properties.query.description.includes('auth-providers'))
const manifestDsh = manifest.find((tool) => tool.name === 'design_dsh')
check('manifest includes design_dsh', manifestDsh !== undefined && manifestDsh.description.includes('DSH 插件设计') && manifestDsh.description.includes('--dsw-alias-brand-primary') && manifestDsh.inputSchema.properties.action.enum.join(',') === 'list,profile,tokens,rules,patterns,audit,export' && manifestDsh.inputSchema.properties.theme.enum.join(',') === 'light,dark' && manifestDsh.inputSchema.properties.format.enum.join(',') === 'css,json,dtcg')
check('manifest descriptors shape', manifest.every((tool) => typeof tool.description === 'string' && tool.description.length > 20 && tool.inputSchema && tool.inputSchema.type === 'object' && typeof tool.inputSchema.properties === 'object' && !('outputSchema' in tool) && !('$schema' in tool.inputSchema)))
check('manifest has no outputSchema anywhere', !JSON.stringify(manifestRaw).includes('"outputSchema"'))
check('manifest has no local machine paths', !JSON.stringify(manifestRaw).includes('C:\\') && !JSON.stringify(manifestRaw).includes('D:\\') && !JSON.stringify(manifestRaw).includes('/mnt/'))
const manifestBytes = Buffer.byteLength(JSON.stringify(manifest), 'utf8')
check('manifest size stable', manifestBytes > 25000 && manifestBytes < 54000)

// ---------------------------------------------------------------- selectors / arguments
let warnings = []
const core = selectMcpTools(manifest, 'core', (message) => warnings.push(message))
check('core profile 9 tools', core.length === 9 && core.map((tool) => tool.name).join(',') === 'design_entry,design_catalog,design_validate,design_plan,design_tokens,design_mobile,design_prototype,design_evidence,design_gate')
check('entry profile', selectMcpTools(manifest, 'entry').map((tool) => tool.name).join(',') === 'design_entry')
check('all/default', selectMcpTools(manifest, '').length === 24 && selectMcpTools(manifest, 'all').length === 24 && selectMcpTools(manifest, 'ALL').length === 24)
const custom = selectMcpTools(manifest, 'design_entry,design_validate,design_mobile')
check('custom allowlist', custom.map((tool) => tool.name).join(',') === 'design_entry,design_validate,design_mobile')
check('mixed profiles dedupe in manifest order', selectMcpTools(manifest, 'core,design_export,design_entry').length === 10 && selectMcpTools(manifest, 'core,design_export').map((tool) => tool.name).includes('design_export'))
warnings = []
const unknownFilter = selectMcpTools(manifest, 'nope,design_recipe', (message) => warnings.push(message))
check('unknown name warned but valid kept', unknownFilter.map((tool) => tool.name).join(',') === 'design_recipe' && warnings.length === 1 && warnings[0].includes('nope'))
warnings = []
check('all-invalid falls back to all', selectMcpTools(manifest, 'nope', (message) => warnings.push(message)).length === 24 && warnings.length === 2)
const parsed = parseMcpArgs(['--tools', 'core', '--url', 'http://127.0.0.1:9999', '--timeout', '5000'])
check('parse args', parsed.tools === 'core' && parsed.url === 'http://127.0.0.1:9999' && parsed.timeoutMs === 5000 && parsed.printConfig === false)
check('parse equals + flags', parseMcpArgs(['--tools=entry', '--timeout=2500', '--print-config']).tools === 'entry' && parseMcpArgs(['--timeout=2500']).timeoutMs === 2500 && parseMcpArgs(['--print-config']).printConfig === true)
check('parse help', parseMcpArgs(['--help']).help === true && parseMcpArgs(['-h']).help === true)
let rejected = false
try { parseMcpArgs(['--timeout', '0']) } catch (error) { rejected = error.message.includes('--timeout') }
check('parse invalid timeout rejected', rejected)
rejected = false
try { parseMcpArgs(['--unknown']) } catch (error) { rejected = error.message.includes('未知参数') }
check('parse unknown arg rejected', rejected)
check('default timeout', MCP_DEFAULT_TIMEOUT_MS === 120000 && MCP_LATEST_PROTOCOL_VERSION === '2025-11-25' && MCP_LIMITED_PROTOCOL_VERSIONS.includes('2024-11-05'))

// ---------------------------------------------------------------- endpoint resolution & config
const tmp = mkdtempSync(join(tmpdir(), 'dsh-design-hub-mcp-'))
try {
  const home = join(tmp, 'home')
  const cwd = join(tmp, 'workspace')
  mkdirSync(join(home, '.dsh', 'design-hub'), { recursive: true })
  mkdirSync(join(cwd, '.design-hub'), { recursive: true })
  check('explicit endpoint', resolveMcpEndpoint({ explicit: 'http://127.0.0.1:41111/', env: {}, home, cwd }).url === 'http://127.0.0.1:41111' && resolveMcpEndpoint({ explicit: 'http://127.0.0.1:41111/', env: {}, home, cwd }).source === 'flag')
  check('env endpoint precedence over files', resolveMcpEndpoint({ env: { DESIGN_HUB_URL: 'http://localhost:42222' }, home, cwd }).url === 'http://localhost:42222' && resolveMcpEndpoint({ env: { DESIGN_HUB_URL: 'http://localhost:42222' }, home, cwd }).source === 'env')
  writeFileSync(join(home, '.dsh', 'design-hub', 'cli-endpoint.json'), JSON.stringify({ url: 'http://127.0.0.1:43333', version: 'x' }))
  check('home endpoint', resolveMcpEndpoint({ env: {}, home, cwd }).url === 'http://127.0.0.1:43333' && resolveMcpEndpoint({ env: {}, home, cwd }).source === 'home')
  writeFileSync(join(cwd, '.design-hub', 'cli-endpoint.json'), JSON.stringify({ url: 'http://127.0.0.1:44444' }))
  check('home beats workspace', resolveMcpEndpoint({ env: {}, home, cwd }).source === 'home')
  rmSync(join(home, '.dsh', 'design-hub', 'cli-endpoint.json'))
  check('workspace fallback', resolveMcpEndpoint({ env: {}, home, cwd }).url === 'http://127.0.0.1:44444' && resolveMcpEndpoint({ env: {}, home, cwd }).source === 'workspace')
  let remoteRejected = false
  try { resolveMcpEndpoint({ explicit: 'http://192.168.1.20:44444', env: {}, home, cwd }) } catch (error) { remoteRejected = error.message.includes('只连接本机回环') }
  check('remote host rejected', remoteRejected)
  remoteRejected = false
  try { resolveMcpEndpoint({ env: { DESIGN_HUB_URL: 'https://example.com' }, home: join(tmp, 'empty'), cwd: join(tmp, 'empty2') }) } catch (error) { remoteRejected = error.message.includes('只连接本机回环') }
  check('https remote rejected', remoteRejected)
  rmSync(join(cwd, '.design-hub', 'cli-endpoint.json'))
  let missing = false
  try { resolveMcpEndpoint({ env: {}, home, cwd }) } catch (error) { missing = error.message.includes('找不到设计中心 Host 端点') }
  check('missing endpoint error', missing)
  let badUrl = false
  try { normalizeBad() } catch (error) { badUrl = error.message.includes('无效的 Host 地址') }
  function normalizeBad() { return resolveMcpEndpoint({ explicit: 'not a url', env: {}, home, cwd }) }
  check('invalid endpoint error', badUrl)
} finally { rmSync(tmp, { recursive: true, force: true }) }

const config = JSON.parse(renderMcpConfig({ tools: 'core', timeoutMs: 5000 }))
check('print-config shape', config.mcpServers && config.mcpServers['design-hub'] && config.mcpServers['design-hub'].command === 'node')
const configArgs = config.mcpServers['design-hub'].args
check('print-config absolute mcp bin', configArgs[0] === MCP_BIN && configArgs.includes('--tools') && configArgs.includes('core') && configArgs.includes('--timeout') && configArgs.includes('5000'))
const helpResult = spawnSync(process.execPath, [MCP_BIN, '--help'], { encoding: 'utf8', timeout: 15000 })
check('mcp bin help', helpResult.status === 0 && helpResult.stdout.includes('design-hub MCP adapter (stdio)') && helpResult.stdout.includes('--tools <all|core|entry') && helpResult.stdout.includes('--print-config'))
const configResult = spawnSync(process.execPath, [MCP_BIN, '--print-config', '--tools', 'entry'], { encoding: 'utf8', timeout: 15000 })
let printed = null
try { printed = JSON.parse(configResult.stdout) } catch (error) { printed = null }
check('mcp bin print-config CLI', configResult.status === 0 && printed !== null && printed.mcpServers['design-hub'].args[0] === MCP_BIN && printed.mcpServers['design-hub'].args.includes('entry'))
const cliMcpHelp = spawnSync(process.execPath, [CLI_BIN, 'mcp', '--help'], { encoding: 'utf8', timeout: 15000 })
check('design-hub mcp --help', cliMcpHelp.status === 0 && cliMcpHelp.stdout.startsWith('design-hub MCP adapter (stdio)'))
const cliMcpConfig = spawnSync(process.execPath, [CLI_BIN, 'mcp', '--print-config', '--tools', 'core'], { encoding: 'utf8', timeout: 15000 })
let cliConfig = null
try { cliConfig = JSON.parse(cliMcpConfig.stdout) } catch (error) { cliConfig = null }
check('design-hub mcp --print-config', cliMcpConfig.status === 0 && cliConfig !== null && cliConfig.mcpServers['design-hub'].args[0] === MCP_BIN && cliConfig.mcpServers['design-hub'].args.includes('--tools') && cliConfig.mcpServers['design-hub'].args.includes('core'))

// ---------------------------------------------------------------- protocol unit checks
const sent = []
const unitServer = createMcpServer({ tools: manifest, version: '9.9.9' })
const send = (object) => sent.push(object)
await unitServer.handle({ jsonrpc: '2.0', id: 7, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'unit', version: '1' } } }, send)
check('unit initialize legacy echoes', sent[0].result.protocolVersion === '2025-06-18' && sent[0].result.serverInfo.version === '9.9.9')
await unitServer.handle({ jsonrpc: '2.0', id: 8, method: 'initialize', params: { protocolVersion: '2026-07-28', capabilities: {}, clientInfo: { name: 'unit', version: '1' } } }, send)
check('unit initialize future falls back', sent[1].result.protocolVersion === MCP_LATEST_PROTOCOL_VERSION && sent[1].result.capabilities.tools.listChanged === false && sent[1].result.instructions.includes('design_entry'))
const beforeNotifications = sent.length
await unitServer.handle({ jsonrpc: '2.0', method: 'notifications/initialized', params: {} }, send)
await unitServer.handle({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 9999 } }, send)
check('unit notifications silent', sent.length === beforeNotifications)
await unitServer.handle({ jsonrpc: '2.0', id: 9, method: 'ping' }, send)
check('unit ping', sent[2].result && Object.keys(sent[2].result).length === 0)
await unitServer.handle({ jsonrpc: '2.0', id: 10, method: 'tools/list' }, send)
check('unit tools/list', sent[3].result.tools.length === 24 && sent[3].result.tools.every((tool) => Object.keys(tool).sort().join(',') === 'description,inputSchema,name'))
await unitServer.handle({ jsonrpc: '2.0', id: 11, method: 'tools/call', params: { name: 'nope', arguments: {} } }, send)
check('unit unknown tool', sent[4].error.code === -32602 && sent[4].error.message.includes('Unknown tool'))
await unitServer.handle({ jsonrpc: '2.0', id: 12, method: 'tools/call', params: { name: 'design_entry', arguments: [] } }, send)
check('unit arguments must be object', sent[5].error.code === -32602 && sent[5].error.message.includes('JSON object'))
await unitServer.handle({ jsonrpc: '2.0', id: 13, method: 'resources/list' }, send)
check('unit resources empty', sent[6].result.resources.length === 0)
await unitServer.handle({ jsonrpc: '2.0', id: 14, method: 'prompts/list' }, send)
check('unit prompts empty', sent[7].result.prompts.length === 0)
await unitServer.handle({ jsonrpc: '2.0', id: 15, method: 'foo/bar' }, send)
check('unit unknown method', sent[8].error.code === -32601)
await unitServer.handle({ jsonrpc: '1.0', id: 16, method: 'ping' }, send)
check('unit invalid request', sent[9].error.code === -32600)
await unitServer.handle({ jsonrpc: '2.0', method: 'tools/list' }, send)
check('unit notification without id silent', sent.length === 10)

// ---------------------------------------------------------------- fake Host + real stdio processes
const received = []
const host = createServer((req, res) => {
  let raw = ''
  req.on('data', (chunk) => { raw += String(chunk) })
  req.on('end', () => {
    const url = new URL(req.url || '/', 'http://127.0.0.1')
    if (req.method !== 'POST' || url.pathname !== '/design-hub/cli') {
      res.writeHead(404, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'not found' })); return
    }
    let payload = {}
    try { payload = JSON.parse(raw) } catch (error) { payload = {} }
    received.push({ render: url.searchParams.get('render'), tool: payload.tool, args: payload.args })
    const sendJson = (status, value) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(value)) }
    if (payload.tool === 'design_entry') return sendJson(200, { ok: true, tool: payload.tool, result: { ok: true, mode: 'goal' }, rendered: '# 设计中心 · 按目标出发\n\nfake entry goal=' + String(payload.args && payload.args.goal) })
    if (payload.tool === 'design_mobile') return sendJson(200, { ok: true, tool: payload.tool, result: { ok: true }, rendered: '# 移动交互部件与模块目录\n\n共 5 / 25 个模块；pull-refresh' })
    if (payload.tool === 'design_validate') return sendJson(200, { ok: true, tool: payload.tool, result: { ok: true, verdict: 'pass', score: 100 } })
    if (payload.tool === 'design_recipe') return sendJson(200, { ok: true, tool: payload.tool, result: { ok: false, error: '未知配方：nope' }, rendered: '配方读取失败：未知配方：nope' })
    if (payload.tool === 'design_context') return sendJson(500, { ok: false, tool: payload.tool, error: 'fake host exploded' })
    return sendJson(200, { ok: true, tool: payload.tool, result: { ok: true }, rendered: 'ok ' + String(payload.tool) })
  })
})
await new Promise((resolve, reject) => { host.once('error', reject); host.listen(0, '127.0.0.1', resolve) })
const hostUrl = 'http://127.0.0.1:' + String(host.address().port)

function spawnMcp(envOverride = {}, args = []) {
  const child = spawn(process.execPath, [MCP_BIN, ...args], { cwd: ROOT, env: { ...process.env, ...envOverride }, stdio: ['pipe', 'pipe', 'pipe'] })
  let stderr = ''
  child.stderr.on('data', (chunk) => { stderr += String(chunk) })
  const rl = createInterface({ input: child.stdout })
  const pending = new Map()
  const unsolicited = []
  let nextId = 1
  let exited = false
  const exitedPromise = new Promise((resolve) => child.once('exit', (code, signal) => { exited = true; for (const entry of pending.values()) { clearTimeout(entry.timer); entry.reject(new Error('child exited')) }; pending.clear(); resolve({ code, signal }) }))
  rl.on('line', (line) => {
    let message
    try { message = JSON.parse(line) } catch (error) { unsolicited.push({ raw: line }); return }
    if (message.id !== undefined && pending.has(message.id)) {
      const entry = pending.get(message.id); pending.delete(message.id); clearTimeout(entry.timer); entry.resolve(message)
    } else unsolicited.push(message)
  })
  return {
    child, exitedPromise, unsolicited, stderr: () => stderr,
    request(method, params, timeoutMs = 15000) {
      const id = nextId++
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => { pending.delete(id); reject(new Error('MCP request timeout: ' + method)) }, timeoutMs)
        pending.set(id, { resolve, reject, timer })
        child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, ...(params === undefined ? {} : { params }) }) + '\n')
      })
    },
    notify(method, params) { child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, ...(params === undefined ? {} : { params }) }) + '\n') },
    async close() { if (!exited) child.stdin.end(); const exit = await exitedPromise; rl.close(); return { ...exit, stderr } },
    async waitUnsolicited(predicate, timeoutMs = 5000) { const start = Date.now(); while (Date.now() - start < timeoutMs) { const found = unsolicited.find(predicate); if (found !== undefined) return found; await sleep(20) } return undefined },
  }
}

// full server: lifecycle, list, calls, errors, cancellation parsing
const mcp = spawnMcp({ DESIGN_HUB_URL: hostUrl })
try {
  const init = await mcp.request('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'design-hub-test', version: '1.0.0' } })
  check('stdio initialize', init.result && init.result.protocolVersion === '2025-11-25' && init.result.serverInfo.name === 'design-hub' && init.result.serverInfo.version === PACKAGE.version && init.result.serverInfo.title === '设计中心（Design Hub）')
  check('stdio capabilities only tools', JSON.stringify(init.result.capabilities) === JSON.stringify({ tools: { listChanged: false } }))
  check('stdio instructions', typeof init.result.instructions === 'string' && init.result.instructions.includes('design_entry({})') && init.result.instructions.includes('25 个部件/手势模块') && init.result.instructions.includes('24 个设计工具') && init.result.instructions.includes('design_user_feedback') && init.result.instructions.includes('design_ai_native') && init.result.instructions.includes('不代表当前运行时') && init.result.instructions.includes('7 个登录交互原型模板') && init.result.instructions.includes('16 个授权标准部件（P0 8 + P1 8') && init.result.instructions.includes('auth-flow') && init.result.instructions.includes('auth-contracts') && init.result.instructions.includes('4 家 P2 扩展 Provider') && init.result.instructions.includes('auth-providers') && init.result.instructions.includes('auth-provider') && Buffer.byteLength(init.result.instructions, 'utf8') < 4096)
  mcp.notify('notifications/initialized', {})
  const ping = await mcp.request('ping', {})
  check('stdio ping', ping.result && Object.keys(ping.result).length === 0)
  const listed = await mcp.request('tools/list', {})
  check('stdio tools/list 23', listed.result && listed.result.tools.length === 24 && listed.result.tools[0].name === 'design_entry' && listed.result.tools.some((tool) => tool.name === 'design_dsh') && listed.result.tools.some((tool) => tool.name === 'design_ai_native'))
  check('stdio tools/list descriptors', JSON.stringify(listed.result.tools) === JSON.stringify(manifest))
  check('stdio no unsolicited messages after ping', mcp.unsolicited.length === 0 && received.length === 0)

  const calledEntry = await mcp.request('tools/call', { name: 'design_entry', arguments: { goal: '移动端手势组件' } })
  const entryText = calledEntry.result && calledEntry.result.content && calledEntry.result.content[0] && calledEntry.result.content[0].text
  check('stdio call design_entry', calledEntry.result !== undefined && calledEntry.result.isError === undefined && calledEntry.result.content.length === 1 && calledEntry.result.content[0].type === 'text' && entryText.startsWith('# 设计中心 · 按目标出发') && entryText.includes('移动端手势组件'))
  check('bridge sends render=1 + args', received.length === 1 && received[0].render === '1' && received[0].tool === 'design_entry' && received[0].args.goal === '移动端手势组件')

  const calledMobile = await mcp.request('tools/call', { name: 'design_mobile', arguments: { action: 'components', category: 'gesture' } })
  const mobileText = calledMobile.result.content[0].text
  check('stdio call design_mobile', calledMobile.result.isError === undefined && mobileText.includes('pull-refresh') && mobileText.includes('25 个模块') && received[1].args.action === 'components' && received[1].args.category === 'gesture')

  const calledValidate = await mcp.request('tools/call', { name: 'design_validate', arguments: { tokens: {} } })
  const validateText = calledValidate.result.content[0].text
  check('stdio JSON fallback when Host has no rendered', calledValidate.result.isError === undefined && validateText.includes('"verdict": "pass"') && validateText.includes('"score": 100'))

  const calledRecipe = await mcp.request('tools/call', { name: 'design_recipe', arguments: { id: 'nope' } })
  check('stdio tool-level error becomes isError', calledRecipe.error === undefined && calledRecipe.result.isError === true && calledRecipe.result.content[0].text.includes('未知配方：nope'))

  const beforeUnknown = received.length
  const badTool = await mcp.request('tools/call', { name: 'does_not_exist', arguments: {} })
  check('stdio unknown tool JSON-RPC error', badTool.error && badTool.error.code === -32602 && received.length === beforeUnknown)
  const badArgs = await mcp.request('tools/call', { name: 'design_entry', arguments: ['bad'] })
  check('stdio non-object arguments rejected', badArgs.error && badArgs.error.code === -32602 && received.length === beforeUnknown)
  const httpError = await mcp.request('tools/call', { name: 'design_context', arguments: { action: 'get' } })
  check('stdio Host HTTP error surfaces', httpError.error && httpError.error.code === -32603 && httpError.error.message.includes('fake host exploded'))
  const unknownMethod = await mcp.request('foo/bar', {})
  check('stdio unknown method', unknownMethod.error && unknownMethod.error.code === -32601)
  const negotiate = await mcp.request('initialize', { protocolVersion: '2026-07-28', capabilities: {}, clientInfo: { name: 'future', version: '1' } })
  check('stdio future version negotiates down to supported', negotiate.result.protocolVersion === MCP_LATEST_PROTOCOL_VERSION)

  // malformed JSON line → parse error response without breaking the session
  mcp.child.stdin.write('{not valid json\n')
  const parseError = await mcp.waitUnsolicited((message) => message !== null && typeof message === 'object' && message.error !== undefined && message.error.code === -32700)
  check('stdio parse error response', parseError !== undefined && parseError.id === null && parseError.jsonrpc === '2.0')
  const afterParse = await mcp.request('ping', {})
  check('stdio survives parse error', afterParse.result && Object.keys(afterParse.result).length === 0)

  const closed = await mcp.close()
  check('stdio clean exit', closed.code === 0 && closed.stderr === '')
} catch (error) {
  try { await mcp.close() } catch (closeError) { /* ignore */ }
  throw error
}

// filtered tools via environment: core profile, recipe is not exposed
const filtered = spawnMcp({ DESIGN_HUB_URL: hostUrl, DESIGN_HUB_MCP_TOOLS: 'core' })
try {
  const init = await filtered.request('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'filter-test', version: '1' } })
  check('filtered initialize', init.result && init.result.protocolVersion === '2025-11-25')
  const listed = await filtered.request('tools/list', {})
  check('filtered tools/list core=9', listed.result.tools.length === 9 && listed.result.tools.map((tool) => tool.name).join(',') === 'design_entry,design_catalog,design_validate,design_plan,design_tokens,design_mobile,design_prototype,design_evidence,design_gate')
  const blocked = await filtered.request('tools/call', { name: 'design_recipe', arguments: { id: 'auth' } })
  check('filtered hidden tool rejected', blocked.error && blocked.error.code === -32602 && blocked.error.message.includes('Unknown tool'))
  const allowed = await filtered.request('tools/call', { name: 'design_entry', arguments: {} })
  check('filtered allowed tool works', allowed.result && allowed.result.content[0].text.startsWith('# 设计中心 · 按目标出发'))
  const closed = await filtered.close()
  check('filtered clean exit', closed.code === 0 && closed.stderr === '')
} catch (error) { try { await filtered.close() } catch (closeError) { /* ignore */ } throw error }

// args-based filtering and Host-unavailable behavior (tools/list still works offline)
const offline = spawnMcp({ DESIGN_HUB_URL: 'http://127.0.0.1:1', DESIGN_HUB_MCP_TIMEOUT_MS: '4000' }, ['--tools', 'entry,design_validate'])
try {
  const init = await offline.request('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'offline-test', version: '1' } })
  check('offline initialize', init.result && init.result.protocolVersion === '2025-11-25')
  const listed = await offline.request('tools/list', {})
  check('offline static tools/list works', listed.result.tools.map((tool) => tool.name).join(',') === 'design_entry,design_validate')
  const failed = await offline.request('tools/call', { name: 'design_entry', arguments: {} })
  check('offline call clear Host error', failed.error && failed.error.code === -32603 && failed.error.message.includes('设计中心 Host 不可用') && failed.error.message.includes('DeepSeek Harness'))
  const closed = await offline.close()
  check('offline clean exit', closed.code === 0 && closed.stderr === '')
} catch (error) { try { await offline.close() } catch (closeError) { /* ignore */ } throw error }

await new Promise((resolve) => host.close(resolve))

// ---------------------------------------------------------------- package / registry wiring
check('package bin entries', PACKAGE.bin['design-hub'] === './bin/design-hub.mjs' && PACKAGE.bin['design-hub-mcp'] === './bin/design-hub-mcp.mjs')
for (const file of ['bin/design-hub-mcp.mjs', 'bin/design-hub-mcp.cmd', 'lib/mcp-server.js', 'lib/mcp-tool-manifest.json']) {
  check('package files ' + file, PACKAGE.files.includes(file))
}
check('package exports mcp-server', PACKAGE.exports['./mcp-server'] === './lib/mcp-server.js')
const designHubRecord = getRegistry('design-hub')
check('registry mcp capabilities', designHubRecord.capabilities.includes('mcp-server') && designHubRecord.capabilities.includes('mcp-stdio-bridge') && designHubRecord.capabilities.includes('mcp-output-render') && designHubRecord.associations.some((item) => item.target === 'mcp-server'))
check('registry tools 23', designHubRecord.tools.length === 24 && designHubRecord.tools.includes('design_entry') && designHubRecord.tools.includes('design_dsh') && designHubRecord.tools.includes('design_ai_native') && designHubRecord.skills.includes('design-ai-native'))
check('registry dsh design capabilities', designHubRecord.capabilities.includes('dsh-plugin-design-engine') && designHubRecord.capabilities.includes('dsh-design-tokens') && designHubRecord.skills.includes('design-dsh-plugin') && designHubRecord.associations.some((item) => item.target === 'dsh-plugin-design-engine'))
check('registry mobile auth capabilities', designHubRecord.capabilities.includes('mobile-login-prototypes') && designHubRecord.capabilities.includes('mobile-auth-flows') && designHubRecord.capabilities.includes('mobile-cross-app-auth') && designHubRecord.associations.some((item) => item.target === 'mobile-login-prototypes') && designHubRecord.associations.some((item) => item.target === 'mobile-auth-flows'))
check('registry mobile auth standard component capabilities', designHubRecord.capabilities.includes('mobile-auth-components') && designHubRecord.capabilities.includes('mobile-auth-error-taxonomy') && designHubRecord.capabilities.includes('mobile-auth-provider-adapter') && designHubRecord.associations.some((item) => item.target === 'mobile-auth-components') && designHubRecord.associations.some((item) => item.target === 'mobile-auth-provider-adapter'))
check('registry mobile auth extension provider capabilities', designHubRecord.capabilities.includes('mobile-auth-extension-providers') && designHubRecord.associations.some((item) => item.target === 'mobile-auth-extension-providers' && item.note.includes('passkey')))
check('registry mobile auth P1 standard component capabilities', designHubRecord.capabilities.includes('mobile-auth-p1-components') && designHubRecord.associations.some((item) => item.target === 'mobile-auth-p1-components' && item.note.includes('P1')))

console.log('design-hub MCP adapter: ' + String(checks) + ' checks passed')
