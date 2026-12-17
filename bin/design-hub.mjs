#!/usr/bin/env node
/**
 * Design Hub CLI.
 *
 * One implementation behind two surfaces: the agent tools and this CLI both
 * execute the same Host tool definitions. The Host exposes them through
 * `POST /design-hub/cli`; this process only discovers the local endpoint,
 * parses arguments, and prints JSON.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildDesignEntry, renderEntry } from '../lib/entry.js'
import { runMcpCommand } from '../lib/mcp-server.js'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, '..')
const VERSION = readPackageVersion()

const ALIASES = {
  catalog: 'design_catalog',
  bridge: 'design_bridge',
  validate: 'design_validate',
  plan: 'design_plan',
  recipe: 'design_recipe',
  tokens: 'design_tokens',
  mobile: 'design_mobile',
  'ai-native': 'design_ai_native',
  ai_native: 'design_ai_native',
  'user-feedback': 'design_user_feedback',
  user_feedback: 'design_user_feedback',
  feedback: 'design_user_feedback',
  dsh: 'design_dsh',
  context: 'design_context',
  export: 'design_export',
  artifact: 'design_artifact',
  asset: 'design_asset',
  prototype: 'design_prototype',
  evidence: 'design_evidence',
  gate: 'design_gate',
  graphic: 'design_graphic',
  '3d': 'design_3d',
  video: 'design_video',
  run: 'design_run',
  board: 'design_board',
  registry: 'design_registry',
}

function readPackageVersion() {
  try {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
    return typeof pkg.version === 'string' ? pkg.version : '0.0.0'
  } catch (error) {
    return '0.0.0'
  }
}

function usage() {
  return [
    'design-hub ' + VERSION,
    '',
    '用法：',
    '  design-hub entry                      一页统一入口',
    '  design-hub tools                      列出可调用工具',
    '  design-hub call <tool> [json|key=value ...]',
    '  design-hub <别名> [json|key=value ...]',
    '  design-hub register-asset [json|key=value ...]  标准登记资产（= design_asset action=register）',
    '  design-hub skill list|show <name>     查看随包技能文档',
    '  design-hub mcp [选项]                 启动 stdio MCP 适配器（--print-config 输出客户端配置）',
    '  design-hub endpoint                   打印当前解析到的 Host 地址',
    '  design-hub doctor                     检查端点与工具',
    '',
    '通用参数：',
    '  --url <origin>    覆盖 Host 地址（也可用 DESIGN_HUB_URL）',
    '  --file <path>     从 JSON 文件读取参数',
    '  --json            紧凑 JSON 输出',
    '  --help            显示帮助',
    '',
    '别名：' + Object.keys(ALIASES).join(', '),
    '',
    '示例：',
    '  design-hub catalog \'{"query":"dashboard"}\'',
    '  design-hub validate --file audit.json',
    '  design-hub asset action=stats',
    '  design-hub plan brief="后台数据看板" framework=vue',
    '',
    '端点解析顺序：--url > DESIGN_HUB_URL > ~/.dsh/design-hub/cli-endpoint.json > ./.design-hub/cli-endpoint.json',
  ].join('\n')
}

function parseArguments(argv) {
  const options = { url: '', file: '', json: false, help: false, rest: [] }
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === '--help' || arg === '-h') options.help = true
    else if (arg === '--json') options.json = true
    else if (arg === '--url') options.url = argv[++index] || ''
    else if (arg === '--file') options.file = argv[++index] || ''
    else options.rest.push(arg)
  }
  return options
}

function resolveEndpoint(explicit) {
  const candidates = []
  if (explicit) candidates.push({ kind: 'flag', value: explicit })
  if (process.env.DESIGN_HUB_URL) candidates.push({ kind: 'env', value: process.env.DESIGN_HUB_URL })
  candidates.push({ kind: 'home', value: readEndpoint(join(homedir(), '.dsh', 'design-hub', 'cli-endpoint.json')) })
  candidates.push({ kind: 'workspace', value: readEndpoint(join(process.cwd(), '.design-hub', 'cli-endpoint.json')) })
  for (const candidate of candidates) {
    if (typeof candidate.value === 'string' && candidate.value !== '') return { url: candidate.value.replace(/\/+$/, ''), source: candidate.kind }
  }
  throw new Error('找不到 Design Hub 端点。请启动 Design Hub 插件，或设置 DESIGN_HUB_URL / --url。')
}

function readEndpoint(path) {
  try {
    const value = JSON.parse(readFileSync(path, 'utf8'))
    return typeof value.url === 'string' ? value.url : ''
  } catch (error) {
    return ''
  }
}

function coerce(value) {
  if (value === 'true') return true
  if (value === 'false') return false
  if (value === 'null') return null
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value)
  if (value.includes(',') && value.split(',').every((entry) => entry.trim() !== '')) return value.split(',').map((entry) => entry.trim())
  return value
}

function parseToolArguments(parts, file) {
  let merged = {}
  if (file) {
    const path = isAbsolutePath(file) ? file : resolve(process.cwd(), file)
    const parsed = JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''))
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('--file 必须包含一个 JSON 对象')
    merged = { ...parsed }
  }
  if (parts.length === 0) return merged
  if (parts.length === 1 && parts[0].trim().startsWith('{')) {
    const parsed = JSON.parse(parts[0])
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('内联 JSON 必须是对象')
    return { ...merged, ...parsed }
  }
  const result = merged
  for (const part of parts) {
    const eq = part.indexOf('=')
    if (eq <= 0) throw new Error('参数应为 JSON 或 key=value：' + part)
    result[part.slice(0, eq)] = coerce(part.slice(eq + 1))
  }
  return result
}

function expandLongFlags(parts) {
  const output = []
  for (let index = 0; index < parts.length; index += 1) {
    const part = String(parts[index])
    const match = /^--([A-Za-z][A-Za-z0-9]*)$/.exec(part)
    if (match === null) { output.push(parts[index]); continue }
    const next = parts[index + 1]
    if (next !== undefined && !String(next).startsWith('--')) { output.push(match[1] + '=' + String(next)); index += 1 }
    else output.push(match[1] + '=true')
  }
  return output
}

function isAbsolutePath(value) {
  return /^[A-Za-z]:[\\/]/.test(value) || value.startsWith('/') || value.startsWith('\\\\')
}

async function request(endpoint, method, tool, args) {
  const response = await fetch(endpoint + '/design-hub/cli', {
    method,
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: method === 'POST' ? JSON.stringify({ tool, args: args || {} }) : undefined,
  })
  const text = await response.text()
  let body
  try { body = JSON.parse(text) } catch (error) { throw new Error('Host 返回非 JSON：' + text.slice(0, 200)) }
  return { status: response.status, body }
}

function print(value, compact) {
  process.stdout.write(JSON.stringify(value, null, compact ? 0 : 2) + '\n')
}

function listSkills() {
  const dir = join(ROOT, 'skills')
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((name) => name.endsWith('.md') && name !== 'README.md').sort()
}

function showSkill(name) {
  const clean = String(name || '').replace(/[^a-z0-9-]/gi, '')
  const path = join(ROOT, 'skills', clean + '.md')
  if (clean === '' || !existsSync(path)) throw new Error('未知技能：' + name)
  return readFileSync(path, 'utf8')
}

function printEntry(endpoint, host, entry) {
  const tools = Array.isArray(host.tools) ? host.tools : []
  const skills = listSkills().map((name) => name.replace(/\.md$/, ''))
  if (entry !== null && entry !== undefined) {
    const lines = [
      '# 设计中心 · 统一入口',
      '',
      '```text',
      'design-hub ' + VERSION,
      'endpoint: ' + endpoint.url + ' (' + endpoint.source + ')',
      'tools: ' + String(tools.length) + ' / skills: ' + String(skills.length),
      '```',
      '',
      renderEntry(entry).replace(/^# [^\n]*\n+/, ''),
      '',
      '完整文档：`design-hub/ENTRY.md`、`skills/design-hub-cli.md`。',
    ]
    return lines.join('\n') + '\n'
  }
  return [
    '# Design Hub 统一入口',
    '',
    '```text',
    'design-hub ' + VERSION,
    'endpoint: ' + endpoint.url + ' (' + endpoint.source + ')',
    'tools: ' + String(tools.length) + ' / skills: ' + String(skills.length),
    '```',
    '',
    '## 立即领取',
    '',
    '```bash',
    'design-hub entry',
    'design-hub tools',
    'design-hub skill list',
    '```',
    '',
    '没有 PATH 命令时：',
    '',
    '```powershell',
    '& "$env:USERPROFILE\\.dsh\\design-hub\\design-hub.cmd" entry',
    '```',
    '',
    '## 工具',
    '',
    tools.map((tool) => '- `' + tool + '`').join('\n'),
    '',
    '## 技能',
    '',
    skills.map((skill) => '- `' + skill + '`').join('\n'),
    '',
    '## 说明',
    '',
    '- 直接 UI 设计优先加载 `design-master`；',
    '- 终端、CI、外部 Agent 用 `design-hub-cli` + CLI；',
    '- CLI 与 Agent 工具共用同一套 Host 实现；',
    '- 只监听本机回环地址，不保存凭据。',
    '',
    '完整文档：`design-hub/ENTRY.md`、`skills/design-hub-cli.md`。',
  ].join('\n') + '\n'
}

async function main() {
  const options = parseArguments(process.argv.slice(2))
  if (options.rest[0] === 'mcp') {
    const mcpArgs = options.rest.slice(1)
    if (options.help) mcpArgs.unshift('--help')
    if (options.url) mcpArgs.push('--url', options.url)
    await runMcpCommand(mcpArgs, { env: process.env, stdin: process.stdin, stdout: process.stdout, stderr: process.stderr })
    return
  }
  if (options.help || options.rest.length === 0) {
    process.stdout.write(usage() + '\n')
    return
  }
  const command = options.rest[0]
  if (command === 'skill' || command === 'skills') {
    const action = options.rest[1] || 'list'
    if (action === 'list') print({ ok: true, skills: listSkills() })
    else if (action === 'show') process.stdout.write(showSkill(options.rest[2]))
    else throw new Error('skill 需要 list 或 show。')
    return
  }

  const endpoint = resolveEndpoint(options.url)
  if (command === 'endpoint') {
    print({ ok: true, url: endpoint.url, source: endpoint.source })
    return
  }
  if (command === 'entry' || command === 'manifest') {
    const response = await request(endpoint.url, 'GET')
    const goal = options.rest.slice(1).join(' ').trim()
    let entry = null
    try {
      const toolResponse = await request(endpoint.url, 'POST', 'design_entry', goal === '' ? {} : { goal })
      if (toolResponse.status === 200 && toolResponse.body !== null && toolResponse.body.ok === true && toolResponse.body.result !== undefined) entry = toolResponse.body.result
    } catch (error) { /* 旧 Host 尚无 design_entry 时使用本地同版实现兜底 */ }
    if (entry === null) entry = buildDesignEntry(goal === '' ? {} : { goal })
    if (options.json) {
      print({ ok: response.body.ok === true, version: VERSION, endpoint: endpoint.url, source: endpoint.source, tools: response.body.tools || [], skills: listSkills().map((name) => name.replace(/\.md$/, '')), entry })
      return
    }
    process.stdout.write(printEntry(endpoint, response.body, entry))
    return
  }
  if (command === 'tools' || command === 'list') {
    const response = await request(endpoint.url, 'GET')
    print(response.body)
    return
  }
  if (command === 'doctor') {
    const response = await request(endpoint.url, 'GET')
    print({ ok: response.body.ok === true, url: endpoint.url, source: endpoint.source, host: response.body })
    return
  }
  if (command === 'call') {
    const tool = options.rest[1]
    if (!tool) throw new Error('call 需要工具名。')
    const args = parseToolArguments(options.rest.slice(2), options.file)
    const response = await request(endpoint.url, 'POST', tool, args)
    print(response.body, options.json)
    if (response.body.ok !== true) process.exitCode = 1
    return
  }

  if (command === 'register-asset' || command === 'asset-register') {
    const args = parseToolArguments(expandLongFlags(options.rest.slice(1)), options.file)
    args.action = 'register'
    const response = await request(endpoint.url, 'POST', 'design_asset', args)
    const wrapped = response.body !== null && typeof response.body === 'object' && response.body.result !== undefined && response.body.tool !== undefined
    const payload = wrapped ? response.body.result : response.body
    print(payload, options.json)
    if (payload === null || payload === undefined || payload.ok !== true) process.exitCode = 1
    return
  }

  const tool = ALIASES[command] || (command.startsWith('design_') ? command : '')
  if (tool === '') throw new Error('未知命令：' + command + '\n\n' + usage())
  const args = parseToolArguments(options.rest.slice(1), options.file)
  const response = await request(endpoint.url, 'POST', tool, args)
  print(response.body, options.json)
  if (response.body.ok !== true) process.exitCode = 1
}

main().catch((error) => {
  process.stderr.write('design-hub: ' + String(error && error.message ? error.message : error) + '\n')
  process.exitCode = 1
})
