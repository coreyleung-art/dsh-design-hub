/**
 * Deterministic heuristic audit for AI-native interface markup/CSS and AI access scheduling specs.
 * Design Hub adapter heuristics only: not a security scanner, accessibility certification,
 * legal/compliance review, or runtime enforcement. Findings explain what was detected and how to fix.
 */
import { createAiNativeScaffold, AI_NATIVE_VIEWPORTS } from './ai-native-templates.js'

export const AI_NATIVE_AUDIT_RULES = [
  { ruleId: 'AIN-001', severity: 'error', category: 'interface', principle: 'expectation-honesty', title: 'AI 使用/生成标识', expected: '在 AI 相关界面附近持续标识 AI 生成或 AI 辅助；生成内容提示可能出错', fix: '加入清晰的 AI 标识与“AI 生成内容可能出错”提示，并说明能力边界。' },
  { ruleId: 'AIN-002', severity: 'error', category: 'interface', principle: 'human-agency', title: '可停止/取消/撤销/重试', expected: '提供停止、取消、拒绝、撤销、重试、暂停、关闭或恢复默认等人类控制入口', fix: '为生成/执行流程加入可键盘触达的停止/取消/撤销/重试或关闭 AI 控件，并在状态变化后反馈。' },
  { ruleId: 'AIN-003', severity: 'error', category: 'interface', principle: 'consequence-confirmation', title: '高风险动作确认门', expected: '出现退款/删除/发送邮件/发布/付款等有后果动作时，必须有批准/确认/预览或拒绝入口', fix: '在任何不可逆或外部副作用动作前加入明确的批准/拒绝/修改参数与影响摘要，超时/拒绝不能视为批准。' },
  { ruleId: 'AIN-004', severity: 'warning', category: 'interface', principle: 'grounding-provenance', title: '来源/引用/不确定性', expected: '展示来源、引用、原文定位、审计或明确的不确定性说明', fix: '为事实性输出提供可展开的来源/引用；无法核实时明确标注不确定或可能出错，不编造依据。' },
  { ruleId: 'AIN-005', severity: 'warning', category: 'interface', principle: 'honest-feedback', title: '流式/状态可感知', expected: '存在 aria-live、role=status/log/alert 等可访问状态播报', fix: '为流式回复、任务进度、错误与保存结果增加节流的 aria-live/role=status 播报；避免每 token 都朗读。' },
  { ruleId: 'AIN-006', severity: 'warning', category: 'interface', principle: 'inclusive-resilience', title: '可见焦点与减少动效', expected: '样式中有 :focus-visible 焦点轮廓与 prefers-reduced-motion 降级', fix: '添加清晰可见的 :focus-visible 样式与 @media (prefers-reduced-motion: reduce) 降级，确保键盘可用且尊重动效偏好。' },
  { ruleId: 'AIN-007', severity: 'warning', category: 'interface', principle: 'privacy-minimization', title: '记忆/偏好控制与退出', expected: '涉及记忆/数据源/偏好时提供临时会话、清除、关闭或删除等可撤回控制', fix: '明确展示将使用的数据源，提供临时会话、关闭记忆/个性化、清除记忆/删除或导出等控制，并说明留存与用途。' },
  { ruleId: 'AIN-008', severity: 'warning', category: 'interface', principle: 'inclusive-resilience', title: '非 AI 回退路径', expected: '提供手工/传统操作、搜索或人工支持等非 AI 替代路径', fix: '在 AI 不可用或用户拒绝时仍允许手工/传统搜索、表单或人工支持继续完成任务。' },
  { ruleId: 'AIN-009', severity: 'error', category: 'interface', principle: 'consequence-confirmation', title: '禁止自动批准高风险动作', expected: '不得出现自动批准/默认批准或未经确认自动执行退款/外发等文案', fix: '移除自动批准/默认批准表述；默认不执行，拒绝或超时不得视为批准，高风险动作必须由人类明确批准。' },
  { ruleId: 'AIN-SCH-001', severity: 'error', category: 'scheduling', principle: 'inclusive-resilience', title: '准入与预算', expected: '调度规格包含 budgets/budget/limits，且至少有一个数值上限（调用/token/输出字节/时长/成本/并发）', fix: '添加按主体/工具限制 QPS、并发、调用、token/输出、时长或成本的预算，并由服务端执行。' },
  { ruleId: 'AIN-SCH-002', severity: 'warning', category: 'scheduling', principle: 'honest-feedback', title: '限流与 Retry-After', expected: '包含 rateLimit，超限返回 429 + Retry-After；不得禁用 retryAfter', fix: '明确速率限制与 429/Retry-After 语义，避免返回模糊错误让 Agent 立即重试风暴。' },
  { ruleId: 'AIN-SCH-003', severity: 'error', category: 'scheduling', principle: 'honest-feedback', title: '安全有限重试', expected: '包含 retry，maxAttempts 1–5，指数退避 + 抖动，尊重 Retry-After；可重试类别不包含 validation/security/permission', fix: '仅对 429/503/可确认未提交超时等可重试类别做有限重试（1–5 次、指数退避+抖动、尊重 Retry-After）；参数/权限/安全失败不得重试。' },
  { ruleId: 'AIN-SCH-004', severity: 'error', category: 'scheduling', principle: 'human-agency', title: '写操作幂等', expected: '包含 idempotency 对象（未禁用）或 idempotencyKey 约定，推荐声明 keyFields', fix: '为写操作与有副作用任务定义幂等键（主体+意图+资源+key），服务端去重并缓存结果/返回冲突。' },
  { ruleId: 'AIN-SCH-005', severity: 'warning', category: 'scheduling', principle: 'inclusive-resilience', title: '优先级与公平队列', expected: '包含至少两个队列等级（如 interactive/workflow/batch）以及显式公平策略（权重/老化/WFQ）', fix: '区分交互/工作流/批处理队列并设租户加权公平与老化防饿死；高优先级不得绕过权限/预算/审批。' },
  { ruleId: 'AIN-SCH-006', severity: 'warning', category: 'scheduling', principle: 'consequence-confirmation', title: '高风险动作审批', expected: '包含 approval（未禁用且 requiredFor 非空）或 approvalToken 约定', fix: '发布/删除/退款/外发/权限变更等高风险动作需审批 token 或人类确认；审批应绑定动作摘要、参数哈希与过期时间。' },
  { ruleId: 'AIN-SCH-007', severity: 'warning', category: 'scheduling', principle: 'human-agency', title: '资源租约/乐观并发', expected: '包含 locks/leases（带 TTL）或 revisionCheck 约定', fix: '共享独占资源使用短租约 TTL + 续租/回收；可变共享资源使用 revision/ETag 乐观并发，冲突返回 409。' },
  { ruleId: 'AIN-SCH-008', severity: 'warning', category: 'scheduling', principle: 'human-agency', title: '异步长任务生命周期', expected: '包含 jobs（async:true、状态含终态、支持取消/进度）', fix: '为长任务返回 jobId 与明确状态机（queued/running/paused/awaiting-input/succeeded/failed/cancelled/expired），支持进度、取消与结果保留。' },
  { ruleId: 'AIN-SCH-009', severity: 'error', category: 'scheduling', principle: 'honest-feedback', title: '全链路可观测与审计', expected: '包含 observability（traceId、audit、脱敏 redact）', fix: '统一 traceId/agentId/tenantId/tool/queueClass/duration/outcome 等审计字段，并阐明脱敏与保留策略；不得记录密钥或敏感原文。' },
  { ruleId: 'AIN-SCH-010', severity: 'warning', category: 'scheduling', principle: 'inclusive-resilience', title: '熔断与降级', expected: '包含 circuitBreaker/fallback 且未禁用，说明超时/降级策略', fix: '添加上游超时、失败阈值、半开探测的熔断与缓存/备用/人工降级路径，降级要告知调用方。' },
]

const RULE_MAP = new Map(AI_NATIVE_AUDIT_RULES.map((r) => [r.ruleId, r]))
const clone = (v) => JSON.parse(JSON.stringify(v))
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

function finding(ruleId, where, actual, extra = {}) {
  const rule = RULE_MAP.get(ruleId)
  return { ruleId, severity: extra.severity || rule.severity, category: rule.category, title: rule.title, where, expected: rule.expected, actual, fix: rule.fix, principle: rule.principle, ...extra }
}

export function auditAiNative(input = {}) {
  const options = isObj(input) ? input : {}
  let markup = typeof options.markup === 'string' ? options.markup : ''
  let css = typeof options.css === 'string' ? options.css : ''
  let templateId = typeof options.templateId === 'string' ? options.templateId.trim() : ''
  let viewport = typeof options.viewport === 'string' ? options.viewport.trim().toLowerCase() : 'desktop'
  let template = null
  if (templateId !== '') {
    if (markup.trim() !== '' || css.trim() !== '') return { ok: false, action: 'audit', error: 'audit 的 templateId 不能与 markup/css 同时提供；请审计内建模板或自定义片段二选一。', hint: '省略 templateId 审计自定义 markup/css。' }
    const sc = createAiNativeScaffold(templateId, viewport)
    if (sc.ok !== true) return { ok: false, action: 'audit', error: sc.error, available: sc.available || undefined }
    markup = sc.html
    template = { id: sc.templateId, name: sc.name, viewport: sc.viewport, filename: sc.filename, bytes: sc.bytes }
  }
  let schedule = options.schedule
  if (schedule === undefined || schedule === null || (typeof schedule === 'string' && schedule.trim() === '')) schedule = undefined
  else if (typeof schedule === 'string') {
    try { schedule = JSON.parse(schedule) } catch (error) { return { ok: false, action: 'audit', error: 'schedule JSON 解析失败：' + (error instanceof Error ? error.message : String(error)) } }
  }
  if (schedule !== undefined && !isObj(schedule)) return { ok: false, action: 'audit', error: 'schedule 必须是对象或 JSON 对象字符串（不支持数组/标量）。' }
  const hasInterface = markup.trim() !== '' || css.trim() !== ''
  if (!hasInterface && schedule === undefined) return { ok: false, action: 'audit', error: 'audit 需要提供 markup（或 templateId + viewport）与/或 schedule（AI 访问调度规格对象或 JSON 字符串）。', hint: '可先运行 design_ai_native({ action: "scaffold", templateId: "ai-approval-checkpoint" }) 获取可审计的原型。' }

  const findings = []
  const stats = { markupBytes: Buffer.byteLength(markup, 'utf8'), cssBytes: Buffer.byteLength(css, 'utf8'), scheduleFields: schedule ? Object.keys(schedule).length : 0 }
  let scope = 'both'
  if (hasInterface && schedule === undefined) scope = 'interface'
  else if (!hasInterface && schedule !== undefined) scope = 'scheduling'

  if (hasInterface) {
    const searchable = markup + '\n' + css
    const styleText = css + '\n' + [...markup.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n')
    const hasStyle = styleText.trim() !== ''
    const add = (ruleId, ok, where, actual, extra) => { if (!ok) findings.push(finding(ruleId, where, actual, extra)) }
    add('AIN-001', /(AI\s*生成|AI\s*可能出错|生成式\s*AI|人工智能|AI\s*辅助|AI\s*草稿|副驾（AI）|AI\s*标识|data-ai-disclosure)/i.test(searchable), 'markup', '未检测到 AI 生成/可能出错等持续标识')
    add('AIN-002', /(停止|取消|拒绝|忽略|撤销|重试|暂停|恢复默认|清除|关闭|退出|回退|继续自助|pause|cancel|stop|undo|reject)/i.test(searchable) && /<(button|a)\b[^>]*>/i.test(markup), 'markup', '未检测到可操作的人类控制入口（停止/取消/拒绝/撤销/重试/关闭等）')
    const consequential = /(退款|对外发送|发送邮件|发布内容|付款|支付(?:宝|¥|￥|金额|订单|操作)|权限变更|转账|外发|删除订单|删除文件|删除数据|删除记录|删除所有)/.test(searchable)
    if (consequential) add('AIN-003', /(批准并执行|批准|需确认|确认执行|确认删除|确认发送|人工审批|审批|拒绝|data-confirm)/.test(searchable), 'markup', '检测到退款/删除/发送/发布/付款等有后果动作，但未检测到批准/确认/拒绝或审批标记')
    add('AIN-004', /(来源|引用|原文|依据|不确定|可能出错|第\s*\d+\s*页|审计|追溯|source|sources)/i.test(searchable), 'markup', '未检测到来源/引用/不确定性/审计说明')
    add('AIN-005', /(aria-live|role\s*=\s*["'](?:status|log|alert|alertdialog)["'])/i.test(markup), 'markup', '未检测到 aria-live 或 role=status/log/alert 的可访问状态播报')
    if (hasStyle) {
      add('AIN-006', /:focus-visible/.test(styleText), 'css', '样式未检测到 :focus-visible 焦点轮廓规则')
      add('AIN-006', /prefers-reduced-motion/.test(styleText), 'css', '样式未检测到 prefers-reduced-motion 降级规则')
    } else findings.push(finding('AIN-006', 'css', '未提供 CSS（或 <style>），未核对焦点可见性与减少动效降级', { severity: 'warning' }))
    if (/(记忆|个性化|训练|留存|偏好|数据源)/.test(searchable)) add('AIN-007', /(临时会话|清除|删除|退出|关闭|停用|恢复默认|不使用\s*AI|opt[- ]?out)/.test(searchable), 'markup', '检测到记忆/数据/偏好相关内容，但未检测到临时会话、清除、关闭、删除等可撤回控制')
    add('AIN-008', /(非[ \-]?AI|不使用\s*AI|继续自助|手工|人工客服|人工支持|传统(?:操作|方式|表单|搜索)|alternative_login)/i.test(searchable), 'markup', '未检测到非 AI 替代/回退路径（手工、传统操作、搜索或人工支持）')
    const safetyText = searchable.replace(/(不会|不|不得|禁止|勿)\s*自动发送邮件|(不会|不|不得|禁止|勿)\s*自动执行退款|(不会|不|不得|禁止|勿)\s*自动批准|默认不执行/g, '')
    add('AIN-009', !/(超时自动批准|默认批准|自动批准|自动执行退款|自动发送邮件)/.test(safetyText), 'markup', '检测到自动批准/默认批准或自动执行有后果动作的文案，违反确认门原则')
  }

  if (schedule !== undefined) {
    const s = schedule
    const add = (ruleId, ok, where, actual, extra) => { if (!ok) findings.push(finding(ruleId, where, actual, extra)) }
    const budget = s.budgets || s.budget || s.limits
    const budgetNumeric = isObj(budget) ? Object.values(budget).some((v) => typeof v === 'number' && Number.isFinite(v) && v > 0) : Array.isArray(budget) ? budget.length > 0 : false
    add('AIN-SCH-001', budgetNumeric, 'schedule.budgets', '缺少 budgets/budget/limits 或没有正数上限')
    if (s.rateLimit === undefined) findings.push(finding('AIN-SCH-002', 'schedule.rateLimit', '未声明 rateLimit（限流与 Retry-After）', { severity: 'warning' }))
    else {
      add('AIN-SCH-002', s.rateLimit === false ? false : true, 'schedule.rateLimit', 'rateLimit 被禁用')
      if (isObj(s.rateLimit)) add('AIN-SCH-002', s.rateLimit.retryAfter === true || s.rateLimit.retryAfter === false || typeof s.rateLimit.retryAfterSeconds === 'number', 'schedule.rateLimit.retryAfter', '未声明 Retry-After 语义（retryAfter: true 或 retryAfterSeconds）')
    }
    const retry = s.retry || s.retryPolicy
    if (!isObj(retry)) add('AIN-SCH-003', false, 'schedule.retry', '缺少 retry/retryPolicy 对象')
    else {
      const max = retry.maxAttempts
      add('AIN-SCH-003', typeof max === 'number' && Number.isInteger(max) && max >= 1 && max <= 5, 'schedule.retry.maxAttempts', 'maxAttempts 缺失或不在 1–5 范围：' + String(max))
      if (retry.backoff === undefined) findings.push(finding('AIN-SCH-003', 'schedule.retry.backoff', '未声明退避策略（建议 exponential）', { severity: 'warning' }))
      else add('AIN-SCH-003', /exp/i.test(String(retry.backoff)), 'schedule.retry.backoff', '退避策略不是指数退避：' + String(retry.backoff))
      add('AIN-SCH-003', retry.jitter === true, 'schedule.retry.jitter', '未启用抖动（jitter: true）')
      add('AIN-SCH-003', retry.honorRetryAfter === true, 'schedule.retry.honorRetryAfter', '未声明尊重 Retry-After（honorRetryAfter: true）')
      const retryable = retry.retryable
      if (!Array.isArray(retryable) || retryable.length === 0) findings.push(finding('AIN-SCH-003', 'schedule.retry.retryable', '未声明可重试类别（建议仅 429/503/可确认未提交超时）', { severity: 'warning' }))
      else add('AIN-SCH-003', !retryable.some((x) => /(validation|permission|security|auth|参数校验|权限|安全)/i.test(String(x))), 'schedule.retry.retryable', '可重试类别包含参数校验/权限/安全等不可重试错误：' + retryable.join(', '))
    }
    const idem = s.idempotency
    add('AIN-SCH-004', (isObj(idem) && idem.enabled !== false) || Boolean(s.idempotencyKey), 'schedule.idempotency', '缺少 idempotency（未禁用）或 idempotencyKey 约定')
    if (isObj(idem) && idem.enabled !== false && (!Array.isArray(idem.keyFields) || idem.keyFields.length === 0)) findings.push(finding('AIN-SCH-004', 'schedule.idempotency.keyFields', '未声明幂等键字段（建议包含 agentId/intent/resource）', { severity: 'warning' }))
    const queues = s.queues
    const queueNames = Array.isArray(queues) ? queues.map((q) => typeof q === 'string' ? q : isObj(q) ? (q.name || q.id || q.class || '') : '') : isObj(queues) ? Object.keys(queues) : []
    add('AIN-SCH-005', queueNames.length >= 2 && (s.fairness !== undefined || Array.isArray(queues) && queues.some((q) => isObj(q) && (q.weight !== undefined || q.fairness))), 'schedule.queues', '未检测到至少两个队列等级或显式公平策略（权重/老化/WFQ）')
    const appr = s.approval
    add('AIN-SCH-006', (isObj(appr) && appr.enabled !== false && Array.isArray(appr.requiredFor) && appr.requiredFor.length > 0) || Boolean(s.approvalToken), 'schedule.approval', '缺少 approval（requiredFor 非空）或 approvalToken 约定')
    const locks = s.locks || s.leases
    add('AIN-SCH-007', (isObj(locks) && locks.enabled !== false && (locks.ttlMs !== undefined || locks.ttl !== undefined || locks.revisionCheck === true)) || s.revisionCheck === true, 'schedule.locks', '缺少 locks/leases（带 ttlMs）或 revisionCheck 约定')
    const jobs = s.jobs
    const jobStates = isObj(jobs) && Array.isArray(jobs.states) ? jobs.states : []
    add('AIN-SCH-008', isObj(jobs) && jobs.async === true && jobs.cancel !== false && jobStates.some((x) => /(succeeded|failed|cancelled|completed|失败|取消|成功)/.test(String(x))), 'schedule.jobs', '缺少 jobs（async:true、含终态状态、未禁用 cancel）')
    const obs = s.observability
    add('AIN-SCH-009', isObj(obs) && (obs.traceId === true || typeof obs.traceId === 'string') && (obs.audit === true || typeof obs.audit === 'string'), 'schedule.observability', '缺少 observability.traceId 与 observability.audit 约定')
    if (isObj(obs) && obs.redact !== true) findings.push(finding('AIN-SCH-009', 'schedule.observability.redact', '未声明脱敏策略（redact: true）', { severity: 'warning' }))
    if (isObj(obs) && (!Array.isArray(obs.fields) || obs.fields.length === 0)) findings.push(finding('AIN-SCH-009', 'schedule.observability.fields', '未声明审计字段（agentId/tool/queueClass/durationMs/outcome 等）', { severity: 'warning' }))
    const cb = s.circuitBreaker !== undefined ? s.circuitBreaker : s.fallback
    add('AIN-SCH-010', cb !== undefined && cb !== false && (!isObj(cb) || cb.enabled !== false), 'schedule.circuitBreaker', '缺少 circuitBreaker/fallback 或已禁用')
  }

  const errors = findings.filter((f) => f.severity === 'error').length
  const warnings = findings.filter((f) => f.severity === 'warning').length
  const infos = findings.filter((f) => f.severity === 'info').length
  const score = Math.max(0, Math.round(100 - errors * 15 - warnings * 5))
  const verdict = errors > 0 ? 'fail' : warnings > 0 ? 'needs-attention' : 'pass'
  return {
    ok: true, action: 'audit', packVersion: '2026.12.1', scope, verdict, score, errors, warnings, infos, findings,
    checked: { ...stats, ...(template ? { template } : {}), schedule: schedule !== undefined },
    rules: { interface: AI_NATIVE_AUDIT_RULES.filter((r) => r.category === 'interface').map((r) => r.ruleId), scheduling: AI_NATIVE_AUDIT_RULES.filter((r) => r.category === 'scheduling').map((r) => r.ruleId) },
    boundary: '启发式设计自检（关键词/结构规则），不是安全扫描器、无障碍认证、法律意见或合规审计；不执行 HTML/JS，不验证真实模型行为/运行时强制隔离/真实性能。所有 error 应修复，warning 应逐项处理或明确记录例外。',
  }
}
