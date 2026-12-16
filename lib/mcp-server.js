/**
 * Design Hub MCP adapter — a zero-dependency stdio Model Context Protocol server.
 *
 * Tools are listed from the static descriptor manifest generated from the real
 * Host tool definitions (scripts/build-mcp-manifest.mjs), and every call is
 * bridged to the running Design Hub Host over the same loopback JSON endpoint
 * the CLI uses. Nothing is reimplemented here: permissions, project memory,
 * validation, gates and renderers stay in the Host.
 */
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createInterface } from 'node:readline'

export const MCP_SERVER_NAME = 'design-hub'
export const MCP_SERVER_TITLE = '设计中心（Design Hub）'
export const MCP_LIMITED_PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']
export const MCP_LATEST_PROTOCOL_VERSION = MCP_LIMITED_PROTOCOL_VERSIONS[0]
export const MCP_DEFAULT_TIMEOUT_MS = 120000
export const MCP_TOOL_PROFILES = {
  all: null,
  entry: ['design_entry'],
  core: ['design_entry', 'design_catalog', 'design_plan', 'design_mobile', 'design_tokens', 'design_validate', 'design_prototype', 'design_evidence', 'design_gate'],
}

export const MCP_SERVER_INSTRUCTIONS = '设计中心（Design Hub）MCP server：24 个设计工具。进入后先调 design_entry({}) 或 design_entry({ goal: "<一句话目标>" })，一次获取工具索引、8 个移动模板、8 个流程样板、25 个部件/手势模块（5 类）、7 个登录交互原型模板、5 个跨 App 授权登录逻辑模板、16 个授权标准部件（P0 8 + P1 8：授权基础 + 账号恢复/二次验证/风控挑战/设备会话/多账号/游客升级/通知偏好/SDK 清单）、4 家 P2 扩展 Provider（passkey/apple/google/enterprise-sso，8 变体）、AI-native 接口设计与访问调度（design_ai_native：11 条设计原则、8 个界面模式、16 个原创自包含 HTML 原型、10 个调度模式 + Design Hub 参考访问策略、16 项检查表、2 套上游开放许可快照）、8 个页面配方、22 个设计系统 / 23 个设计引擎、DSH 插件设计引擎、场景路线与护栏，再按返回的路线调用对应工具。用户反馈与闭环设计调用 design_user_feedback：12 原则、12 模式（P0 7+P1 4 已交付、P2 1 保留）、四态+类型文案、契约不变量参考、11 模板 × desktop/mobile = 22 个原创原型、26 条审计、verify 与 save-prototype；模板独立原创，AI 草稿与语音反馈仅作采集入口，通用语音交互设计另立项。为 DeepSeek Harness 设计插件 UI/交互时调用 design_dsh（DSH 插件设计引擎：主题令牌、规则、模式与审计）。设计登录页/扫码/回跳/手机号绑定/身份冲突或企业微信、微信、抖音、支付宝授权登录时调用 design_mobile：login-templates / login-template / login-scaffold（三端可交互 HTML 原型，本地演示）、auth-flows / auth-flow（identity-chain + 4 家官方逻辑/身份链/安全规则）与 auth-components / auth-component / auth-kit（16 个标准部件 P0 8 + P1 8，7 类，支持 phase 过滤，独立/整合演示）；auth-contracts 提供 AuthErrorTaxonomy（17 个 AUTH_* 错误码）与 AuthProviderAdapter 契约/能力声明；auth-providers / auth-provider 提供 passkey、apple、google、enterprise-sso 扩展 Provider 标准件（门户、步骤、能力声明、信号映射、专项一致性场景、官方来源与 unknown/to_verify，复用既有组件与 Adapter 契约）。设计 AI-native 助手/Copilot/生成式 UI、审批门/长任务/转人工/隐私偏好或 AI 访问调度（准入预算、优先级公平、异步长任务、幂等重试、租约、上下文预算、熔断审计）时调用 design_ai_native：list / principles / patterns / pattern / scheduling / templates / template / scaffold / audit（19 条启发式规则审计界面/调度规格或内建模板）/ verify（audit + 通用 design_validate 组合校验，16 内建模板均 100 分，可 save:true）/ save-prototype（Host 内保存原型并自动审计，避免 CLI/MCP 传大 HTML 超 16KiB）/ checklist。以上均为设计/逻辑模板与本地演示，不是可直接上线的 SDK/后端。项目级工具（prototype / evidence / gate / artifact / asset / context / board 等）建议显式传 projectPath。若工具返回 Host 不可用，请用户先启动启用了设计中心（Design Hub）插件的 DeepSeek Harness；本适配器只通过本机回环端点调用 Host，不暴露远端网络也不保存凭据。护栏：design_validate 有 error 不交付；design_gate 只有 QA 全 pass 且有证据才 ready；official 与 adapter 值分开表述；移动样板/部件库/登录原型/授权标准部件是演示起点，不等同生产或真机验收。AI-native 原则/调度策略是 Design Hub adapter 整理与官方资料转述，不是厂商认证；audit 是启发式自检（不执行 HTML/JS），不是安全扫描/无障碍认证/合规审计；verify 组合校验也不含真实浏览器渲染/人工评审；designHubAccessPolicy 是建议参考（不代表当前运行时强制配额/队列/幂等/租约）；16 个原创原型是本地演示（无真实模型/网络/用户数据）；已拉取上游快照归原项目并按原许可使用、仅参考。'

export const MCP_HELP = `design-hub MCP adapter (stdio)

用法：
  design-hub-mcp [选项]                启动 stdio MCP server（写入 stdout 的只有 JSON-RPC）
  design-hub mcp [选项]                同上（CLI 子命令）
  design-hub-mcp --print-config        打印 MCP 客户端配置 JSON（带当前安装的绝对路径）
  design-hub-mcp --help                显示本帮助

选项：
  --tools <all|core|entry|name,name>  暴露的工具集/白名单；默认 all（24 个）。core 为 9 个高频工具，entry 只有 design_entry
  --url <origin>                       覆盖 Host 地址（默认读取 DESIGN_HUB_URL / ~/.dsh/design-hub/cli-endpoint.json / ./.design-hub/cli-endpoint.json）
  --timeout <ms>                       单次工具调用超时，默认 ${MCP_DEFAULT_TIMEOUT_MS}（也可用 DESIGN_HUB_MCP_TIMEOUT_MS）
  --print-config [--tools ...] [--url ...] [--timeout ...]
                                       输出可直接粘进 MCP 客户端配置的 JSON
  --help                               帮助

要求：
  * Node.js >= 20（无第三方依赖）；
  * 本机正在运行启用了「设计中心（Design Hub）」插件的 DeepSeek Harness（Host 提供回环端点）；
  * 只连接本机回环地址，不暴露网络端口，不读取或保存凭据；项目级操作建议显式传 projectPath。

MCP 客户端示例（Claude Desktop / Claude Code / Cursor / Codex 等支持 stdio MCP 的客户端）：
  {
    "mcpServers": {
      "design-hub": {
        "command": "node",
        "args": ["<此包绝对路径>/bin/design-hub-mcp.mjs"]
      }
    }
  }

工具调用由运行中的设计中心 Host 执行（与原生工具、CLI 共用同一实现）；设计中心未启动时 tools/list 仍可返回工具清单，调用会返回明确的 Host 不可用错误。`

const MANIFEST_URL = new URL('./mcp-tool-manifest.json', import.meta.url)
const PACKAGE_URL = new URL('../package.json', import.meta.url)

function readPackageVersion() {
  try { return JSON.parse(readFileSync(PACKAGE_URL, 'utf8')).version || '0.0.0' } catch (error) { return '0.0.0' }
}

function clone(value) { return JSON.parse(JSON.stringify(value)) }

/** Load the generated MCP tool descriptors (name / description / inputSchema). */
export function loadMcpToolManifest() {
  const raw = JSON.parse(readFileSync(MANIFEST_URL, 'utf8'))
  if (!raw || !Array.isArray(raw.tools)) throw new Error('lib/mcp-tool-manifest.json 无效；请运行 node scripts/build-mcp-manifest.mjs')
  return clone(raw.tools)
}

/** Filter tools by profile name(s) or explicit comma-separated tool names. */
export function selectMcpTools(tools, spec = '', warn = () => {}) {
  const text = typeof spec === 'string' ? spec.trim() : ''
  if (text === '' || text.toLowerCase() === 'all') return tools
  const wanted = new Set()
  for (const rawToken of text.split(',')) {
    const token = rawToken.trim()
    if (token === '') continue
    if (Object.prototype.hasOwnProperty.call(MCP_TOOL_PROFILES, token.toLowerCase())) {
      const profile = MCP_TOOL_PROFILES[token.toLowerCase()]
      if (profile === null) return tools
      for (const name of profile) wanted.add(name)
      continue
    }
    if (tools.some((tool) => tool.name === token)) wanted.add(token)
    else warn('未知的 MCP 工具/配置集 "' + token + '"，已忽略。')
  }
  if (wanted.size === 0) {
    warn('--tools 没有匹配到可用工具，回退为全部 ' + String(tools.length) + ' 个工具。')
    return tools
  }
  return tools.filter((tool) => wanted.has(tool.name))
}

export function parseMcpArgs(argv = []) {
  const options = { help: false, printConfig: false, tools: '', url: '', timeoutMs: undefined }
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === '--help' || arg === '-h' || arg === 'help') options.help = true
    else if (arg === '--print-config' || arg === 'config') options.printConfig = true
    else if (arg === '--tools') {
      const value = argv[++index]
      if (typeof value !== 'string' || value.trim() === '') throw new Error('--tools 需要一个值（all / core / entry 或逗号分隔的工具名）')
      options.tools = value.trim()
    } else if (arg === '--url') {
      const value = argv[++index]
      if (typeof value !== 'string' || value.trim() === '') throw new Error('--url 需要一个地址，例如 http://127.0.0.1:61150')
      options.url = value.trim()
    } else if (arg === '--timeout') {
      const value = Number(argv[++index])
      if (!Number.isFinite(value) || value <= 0) throw new Error('--timeout 需要正数毫秒')
      options.timeoutMs = Math.floor(value)
    } else if (arg.startsWith('--tools=')) options.tools = arg.slice('--tools='.length).trim()
    else if (arg.startsWith('--url=')) options.url = arg.slice('--url='.length).trim()
    else if (arg.startsWith('--timeout=')) {
      const value = Number(arg.slice('--timeout='.length))
      if (!Number.isFinite(value) || value <= 0) throw new Error('--timeout 需要正数毫秒')
      options.timeoutMs = Math.floor(value)
    } else throw new Error('未知参数：' + arg + '\n\n' + MCP_HELP)
  }
  return options
}

function isLoopbackHost(hostname) {
  return hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '::1' || hostname === '[::1]' || hostname === '::ffff:127.0.0.1'
}

function normalizeEndpointUrl(value, source) {
  let parsed
  try { parsed = new URL(String(value).trim()) } catch (error) { throw new Error('无效的 Host 地址（' + source + '）：' + String(value)) }
  if (parsed.protocol !== 'http:' || !isLoopbackHost(parsed.hostname)) throw new Error('MCP 适配器只连接本机回环 Host（http://127.0.0.1 或 localhost），拒绝：' + parsed.origin + '（来源：' + source + '）')
  return { url: parsed.origin + parsed.pathname.replace(/\/+$/, ''), source }
}

function readEndpointFile(path) {
  try { const raw = JSON.parse(readFileSync(path, 'utf8')); return typeof raw.url === 'string' && raw.url.trim() !== '' ? raw.url : '' } catch (error) { return '' }
}

/** Same endpoint search order as the CLI, restricted to loopback Hosts. */
export function resolveMcpEndpoint(options = {}) {
  const env = options.env || process.env
  const explicit = typeof options.explicit === 'string' ? options.explicit : (typeof options.url === 'string' ? options.url : '')
  const candidates = []
  if (explicit.trim() !== '') candidates.push({ value: explicit, source: 'flag' })
  if (typeof env.DESIGN_HUB_URL === 'string' && env.DESIGN_HUB_URL.trim() !== '') candidates.push({ value: env.DESIGN_HUB_URL, source: 'env' })
  const home = options.home || homedir()
  const cwd = options.cwd || process.cwd()
  candidates.push({ value: readEndpointFile(join(home, '.dsh', 'design-hub', 'cli-endpoint.json')), source: 'home' })
  candidates.push({ value: readEndpointFile(join(cwd, '.design-hub', 'cli-endpoint.json')), source: 'workspace' })
  for (const candidate of candidates) {
    if (candidate.value !== '') return normalizeEndpointUrl(candidate.value, candidate.source)
  }
  throw new Error('找不到设计中心 Host 端点。请先启动启用了「设计中心（Design Hub）」插件的 DeepSeek Harness，或设置 DESIGN_HUB_URL / --url。')
}

/** Resolve the project root of this installed adapter (for --print-config). */
export function mcpAdapterScriptPath() {
  const actual = fileURLToPath(new URL('../bin/design-hub-mcp.mjs', import.meta.url))
  // When running from installed/releases/<version>, print the stable
  // installed/current path so external MCP configs survive future upgrades.
  const match = /^(.*)\/releases\/[^/]+\/(bin\/design-hub-mcp\.mjs)$/.exec(actual.replace(/\\/g, '/'))
  if (match !== null) {
    const stable = join(match[1], 'current', ...match[2].split('/'))
    if (existsSync(stable)) return stable
  }
  return actual
}

export function renderMcpConfig(options = {}) {
  const args = [options.scriptPath || mcpAdapterScriptPath()]
  if (options.tools) args.push('--tools', options.tools)
  if (options.url) args.push('--url', options.url)
  if (options.timeoutMs) args.push('--timeout', String(options.timeoutMs))
  return JSON.stringify({ mcpServers: { 'design-hub': { command: 'node', args } } }, null, 2)
}

function progressTokenAwareTimeout(timeoutMs) {
  const value = Number.isFinite(timeoutMs) && timeoutMs > 0 ? Math.floor(timeoutMs) : MCP_DEFAULT_TIMEOUT_MS
  return value
}

async function callHostTool(name, args, context) {
  const endpoint = resolveMcpEndpoint({ explicit: context.url, env: context.env, cwd: context.cwd })
  const timeoutMs = progressTokenAwareTimeout(context.timeoutMs)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new Error('MCP tool call timed out after ' + String(timeoutMs) + 'ms')), timeoutMs)
  const onCancel = () => controller.abort(new Error('cancelled'))
  context.signal.addEventListener('abort', onCancel, { once: true })
  let response
  try {
    response = await fetch(endpoint.url + '/design-hub/cli?render=1', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ tool: name, args: args && typeof args === 'object' ? args : {} }),
      signal: controller.signal,
    })
  } catch (error) {
    if (context.signal.aborted) throw new Error('工具调用已取消')
    if (controller.signal.aborted) throw new Error('设计中心工具 ' + name + ' 调用超时（' + String(timeoutMs) + 'ms）。Host 可能仍在执行；可增大 DESIGN_HUB_MCP_TIMEOUT_MS 或 --timeout 后重试。')
    throw new Error('设计中心 Host 不可用（' + endpoint.url + '，来源：' + endpoint.source + '）：' + String(error && error.message ? error.message : error) + '。请确认已启动启用了「设计中心（Design Hub）」插件的 DeepSeek Harness。')
  } finally {
    clearTimeout(timer)
    context.signal.removeEventListener('abort', onCancel)
  }
  const text = await response.text()
  let body
  try { body = JSON.parse(text) } catch (error) { throw new Error('设计中心 Host 返回非 JSON（HTTP ' + String(response.status) + '）：' + text.slice(0, 200)) }
  if (!response.ok || body === null || body.ok !== true) {
    const detail = body !== null && typeof body.error === 'string' ? body.error : ('HTTP ' + String(response.status))
    throw new Error('设计中心 Host 调用失败：' + detail)
  }
  const result = body.result
  let rendered = typeof body.rendered === 'string' && body.rendered.trim() !== '' ? body.rendered : ''
  if (rendered === '') {
    try { rendered = JSON.stringify(result, null, 2) } catch (error) { rendered = String(result) }
  }
  if (result !== null && typeof result === 'object' && result.ok === false) {
    const failureText = rendered !== '' && rendered !== '{}' ? rendered : String(result.error || '工具返回 ok=false')
    return { content: [{ type: 'text', text: failureText }], isError: true }
  }
  return { content: [{ type: 'text', text: rendered === undefined ? '' : rendered }] }
}

/**
 * Create a protocol handler. `handle(message, send)` processes one decoded
 * JSON-RPC message; `send(object)` writes one response object.
 */
export function createMcpServer(options = {}) {
  const tools = Array.isArray(options.tools) ? options.tools : loadMcpToolManifest()
  const byName = new Map(tools.map((tool) => [tool.name, tool]))
  const version = options.version || readPackageVersion()
  const env = options.env || process.env
  const cwd = options.cwd || process.cwd()
  const url = options.url || ''
  const timeoutMs = options.timeoutMs
  const serverInfo = { name: MCP_SERVER_NAME, title: MCP_SERVER_TITLE, version }
  const pending = new Map()
  const keyOf = (id) => (typeof id === 'string' ? 's:' : 'n:') + String(id)

  async function handle(message, send) {
    if (message === null || typeof message !== 'object' || Array.isArray(message) || message.jsonrpc !== '2.0' || typeof message.method !== 'string') {
      if (message !== null && typeof message === 'object' && Object.prototype.hasOwnProperty.call(message, 'id')) send({ jsonrpc: '2.0', id: message.id, error: { code: -32600, message: 'Invalid Request' } })
      return
    }
    const hasId = Object.prototype.hasOwnProperty.call(message, 'id')
    const id = message.id
    const method = message.method
    const params = message.params !== null && typeof message.params === 'object' ? message.params : {}
    const respond = (result) => { if (hasId) send({ jsonrpc: '2.0', id, result }) }
    const fail = (code, text) => { if (hasId) send({ jsonrpc: '2.0', id, error: { code, message: text } }) }

    if (method === 'initialize') {
      const requested = typeof params.protocolVersion === 'string' ? params.protocolVersion : ''
      const protocolVersion = MCP_LIMITED_PROTOCOL_VERSIONS.includes(requested) ? requested : MCP_LATEST_PROTOCOL_VERSION
      respond({ protocolVersion, capabilities: { tools: { listChanged: false } }, serverInfo, instructions: MCP_SERVER_INSTRUCTIONS })
      return
    }
    if (!hasId) {
      if (method === 'notifications/cancelled' && params.requestId !== undefined) {
        const controller = pending.get(keyOf(params.requestId))
        if (controller !== undefined) controller.abort(new Error(typeof params.reason === 'string' ? params.reason : 'cancelled'))
      }
      return
    }
    if (method === 'ping') { respond({}); return }
    if (method === 'tools/list') {
      respond({ tools: tools.map((tool) => ({ name: tool.name, description: tool.description, inputSchema: tool.inputSchema })) })
      return
    }
    if (method === 'tools/call') {
      const name = typeof params.name === 'string' ? params.name : ''
      const tool = byName.get(name)
      if (tool === undefined) { fail(-32602, 'Unknown tool: ' + (name || '<missing>') + '。可调用 tools/list 查看已暴露工具。'); return }
      const args = params.arguments === undefined || params.arguments === null ? {} : params.arguments
      if (typeof args !== 'object' || Array.isArray(args)) { fail(-32602, 'Tool arguments must be a JSON object'); return }
      const controller = new AbortController()
      const key = keyOf(id)
      pending.set(key, controller)
      try {
        const result = await callHostTool(name, args, { url, env, cwd, timeoutMs, signal: controller.signal })
        if (!controller.signal.aborted) respond(result)
      } catch (error) {
        if (!controller.signal.aborted) fail(-32603, String(error && error.message ? error.message : error))
      } finally {
        pending.delete(key)
      }
      return
    }
    if (method === 'resources/list') {
      // Not advertised in capabilities; return an empty valid result for tolerant clients.
      respond({ resources: [] })
      return
    }
    if (method === 'prompts/list') { respond({ prompts: [] }); return }
    fail(-32601, 'Method not found: ' + method)
  }

  async function start(stdin, stdout, stderr = process.stderr) {
    let writeFailed = false
    const writeLine = (value) => {
      if (writeFailed) return
      try { stdout.write(JSON.stringify(value) + '\n') } catch (error) { writeFailed = true }
    }
    stdout.on?.('error', () => { writeFailed = true })
    const rl = createInterface({ input: stdin, crlfDelay: Infinity })
    const closed = new Promise((resolve) => {
      rl.on('close', () => {
        for (const controller of pending.values()) controller.abort(new Error('client closed stdin'))
        pending.clear()
        resolve()
      })
    })
    rl.on('line', (line) => {
      const trimmed = line.trim()
      if (trimmed === '') return
      let message
      try { message = JSON.parse(trimmed) } catch (error) {
        writeLine({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error: ' + String(error && error.message ? error.message : error) } })
        return
      }
      void handle(message, writeLine).catch((error) => {
        try { stderr.write('design-hub-mcp: ' + String(error && error.stack ? error.stack : error) + '\n') } catch (cause) { /* ignore */ }
      })
    })
    await closed
  }

  return { handle, start, tools, serverInfo }
}

export async function runMcpCommand(argv = [], runtime = {}) {
  const options = parseMcpArgs(argv)
  const stdout = runtime.stdout || process.stdout
  const stderr = runtime.stderr || process.stderr
  const env = runtime.env || process.env
  if (options.help) { stdout.write(MCP_HELP + '\n'); return }
  if (options.printConfig) {
    stdout.write(renderMcpConfig({ tools: options.tools || env.DESIGN_HUB_MCP_TOOLS || '', url: options.url || env.DESIGN_HUB_URL || '', timeoutMs: options.timeoutMs }) + '\n')
    return
  }
  const allTools = loadMcpToolManifest()
  const tools = selectMcpTools(allTools, options.tools || env.DESIGN_HUB_MCP_TOOLS || '', (warning) => stderr.write('design-hub-mcp: ' + warning + '\n'))
  const envTimeout = Number(env.DESIGN_HUB_MCP_TIMEOUT_MS)
  const timeoutMs = options.timeoutMs !== undefined ? options.timeoutMs : (Number.isFinite(envTimeout) && envTimeout > 0 ? Math.floor(envTimeout) : MCP_DEFAULT_TIMEOUT_MS)
  const server = createMcpServer({ tools, url: options.url || '', env, timeoutMs })
  await server.start(runtime.stdin || process.stdin, stdout, stderr)
}
