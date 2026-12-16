/**
 * User feedback heuristics audit. Structural/keyword only (no HTML/JS execution).
 * Not a security scan, real browser/a11y test or compliance certification.
 */
import { createUserFeedbackScaffold } from './user-feedback-templates.js'

export const USER_FEEDBACK_AUDIT_RULES = [
  { id: 'entry.boundary', category: 'trust', title: '说明反馈不是即时客服/投诉并给出边界' },
  { id: 'entry.accessible-name', category: 'accessibility', title: '按钮/交互控件有可访问名称' },
  { id: 'form.label', category: 'accessibility', title: '输入控件有真实 label 或可访问名称' },
  { id: 'form.error-text', category: 'accessibility', title: '输入错误有文本说明并关联字段' },
  { id: 'form.status-region', category: 'accessibility', title: '状态/结果用 live region 或 role=status' },
  { id: 'form.focus-style', category: 'accessibility', title: '有 :focus-visible 可见焦点' },
  { id: 'form.reduced-motion', category: 'accessibility', title: '支持 prefers-reduced-motion' },
  { id: 'form.touch-target', category: 'accessibility', title: '关键控件触控目标足够大' },
  { id: 'form.draft-retention', category: 'resilience', title: '草稿/内容在切换或失败时保留并说明' },
  { id: 'privacy.no-storage-read', category: 'privacy', title: '原型不读取 Cookie/本地存储，不发起网络请求' },
  { id: 'privacy.context-visible', category: 'privacy', title: '上下文相关界面展示用途、移除或脱敏说明' },
  { id: 'privacy.attachments', category: 'privacy', title: '附件/截图有敏感信息与权限边界提示' },
  { id: 'ai.human-confirm', category: 'ai', title: 'AI/语音相关内容明确只做草稿、人工确认、不自动提交' },
  { id: 'status.type-labels', category: 'status', title: '状态语义按故障/需求分叉且文本可见' },
  { id: 'loop.my-trace', category: 'loop', title: '我的反馈支持处理说明/时间线/深链定位' },
  { id: 'loop.permission-explain', category: 'loop', title: '只读/无权限状态有明确权限解释' },
  { id: 'origin.self-contained', category: 'original', title: '自包含原创：无外链脚本/样式/远程资源/网络调用' },
  { id: 'origin.synthetic', category: 'original', title: '合成演示与不发送真实数据说明' },
  { id: 'original.no-project-copy', category: 'original', title: '模板不包含用户项目源码/组件签名或品牌仿制标识' },
  { id: 'content.empty-error-distinct', category: 'content', title: '失败≠空：有可区分错误文案与下一步' },
  { id: 'ai.draft-editable', category: 'ai', title: 'AI/规则草稿可编辑、有兜底标识、不自动提交' },
  { id: 'ai.voice-fallback', category: 'ai', title: '语音仅采集入口、失败可改用文字、不扩展通用语音设计' },
  { id: 'outcome.tri-state', category: 'evaluation', title: '结果评价三态可跳过，正确率口径注明不是真实准确率' },
  { id: 'outcome.per-item-optional', category: 'evaluation', title: '逐条错误标记标注为可选增强并保留备注基线' },
  { id: 'monitor.ops-signals', category: 'operations', title: '洞察看板包含探针阈值、心跳与备份 fail-closed 信号' },
  { id: 'loop.verify-options', category: 'loop', title: '修复验证含已解决/未解决/不确定与可选 CSAT/重开' },
  { id: 'board.similar-search', category: 'community', title: '公共反馈板提交前查重，建议投票/补充/仍然新建' },
  { id: 'board.vote-accessible', category: 'community', title: '投票按钮 aria-pressed、票数文本与登录/匿名说明' },
  { id: 'board.merge-transparent', category: 'community', title: '合并透明：原帖只读审计、票数/支持者转移计入并告知' },
  { id: 'board.privacy-roadmap', category: 'community', title: '公共板含匿名/防刷票/票数显示、路线图与更新日志' },
]

const stripScripts = (html) => html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
const extractCss = (markup, css) => (typeof css === 'string' && css.trim() !== '' ? css : [...String(markup).matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n'))

export function auditUserFeedback(input = {}) {
  const options = input !== null && typeof input === 'object' && !Array.isArray(input) ? input : {}
  const templateId = typeof options.templateId === 'string' ? options.templateId.trim() : ''
  const markupInput = typeof options.markup === 'string' ? options.markup : ''
  const cssInput = typeof options.css === 'string' ? options.css : ''
  let markup = markupInput
  let css = cssInput
  let template = null
  let viewport = typeof options.viewport === 'string' && options.viewport.trim() !== '' ? options.viewport.trim().toLowerCase() : 'desktop'
  if (templateId !== '') {
    if (markupInput.trim() !== '' || cssInput.trim() !== '') return { ok: false, action: 'audit', error: 'audit 的 templateId 不能与 markup/css 同时提供；请二选一。' }
    const built = createUserFeedbackScaffold(templateId, viewport)
    if (built.ok !== true) return { ...built, action: 'audit' }
    markup = built.html
    css = extractCss(markup)
    template = { id: built.templateId, name: built.name, viewport: built.viewport, filename: built.filename, bytes: built.bytes }
  } else {
    if (markup.trim() === '' && css.trim() === '') return { ok: false, action: 'audit', error: 'audit 需要 templateId + viewport，或提供 markup/css（或完整 HTML）进行自定义启发式审计。' }
    if (css.trim() === '') css = extractCss(markup)
  }
  const staticMarkup = stripScripts(markup)
  const findings = []
  const fail = (ruleId, where, expected, actual, fix) => {
    const rule = USER_FEEDBACK_AUDIT_RULES.find((r) => r.id === ruleId)
    findings.push({ ruleId, category: rule?.category || 'general', severity: 'error', title: rule?.title || ruleId, where, expected, actual, fix })
  }
  const check = (ruleId, ok, where, expected, actual, fix) => { if (!ok) fail(ruleId, where, expected, actual, fix) }
  const hasInteractive = /<(button|input|select|textarea)\b/i.test(staticMarkup)
  const hasFormField = /<(textarea|select)\b/i.test(staticMarkup) || /<input\b[^>]*type="text"/i.test(staticMarkup) || /<input\b[^>]*type="search"/i.test(staticMarkup)

  // 1 trust boundary (P0 kit includes this in the intro; custom markup must state it too)
  check('entry.boundary', /不等于|不是/.test(staticMarkup) && /(客服|投诉|紧急)/.test(staticMarkup), 'markup', '写出“反馈不等同于即时客服/投诉”等边界与替代渠道说明', '未找到反馈边界说明', '在入口/说明区写明反馈不是即时客服/投诉，并给出紧急/人工渠道或响应预期。')

  // 2 accessible names for buttons
  const unnamedButtons = []
  const buttonRe = /<button\b([^>]*)>([\s\S]*?)<\/button>/gi
  let bm
  while ((bm = buttonRe.exec(staticMarkup)) !== null) {
    if (/\baria-label(?:ledby)?\s*=|\btitle\s*=/i.test(bm[1])) continue
    const text = bm[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    if (text === '') unnamedButtons.push(bm[0].slice(0, 60))
  }
  check('entry.accessible-name', !hasInteractive || unnamedButtons.length === 0, 'markup buttons', '每个 button 有可见文本或 aria-label', unnamedButtons.length + ' 个无名称按钮：' + unnamedButtons.slice(0, 2).join(' | '), '给图标按钮补 aria-label；不要用 title 当唯一名称。')

  // 3 form labels
  const controlRe = /<(input|select|textarea)\b([^>]*)>/gi
  const labeledFor = new Set([...staticMarkup.matchAll(/<label\b[^>]*\bfor="([^"]+)"/gi)].map((m) => m[1]))
  const unlabeled = []
  let cm
  while ((cm = controlRe.exec(staticMarkup)) !== null) {
    const tag = cm[1].toLowerCase()
    const attrs = cm[2]
    if (tag === 'input' && /type="(hidden|radio)"/i.test(attrs)) continue
    const id = (attrs.match(/\bid="([^"]+)"/) || [])[1]
    const hasLabel = (id && labeledFor.has(id)) || /\baria-label(?:ledby)?\s*=/.test(attrs) || (tag === 'input' && /type="radio"/i.test(attrs))
    if (!hasLabel) unlabeled.push('<' + tag + (id ? '#' + id : '') + '>')
  }
  check('form.label', unlabeled.length === 0, 'markup form controls', '每个 input/select/textarea 有 for 关联的 label 或 aria-label', unlabeled.slice(0, 3).join(', '), '补 label for/id 或 aria-label；radio 放在带 legend 的 fieldset 中。')

  // 4 error text + association for forms
  const errorText = /role="alert"|aria-describedby=|\.fb-error|class="[^"]*fb-error/.test(markup)
  const errorDescribed = /aria-describedby=|role="alert"/.test(markup)
  check('form.error-text', !hasFormField || (errorText && errorDescribed), 'markup', '表单有文本错误说明并关联字段/role=alert', '缺少可定位的错误文本或 aria 关联', '错误用文本说明哪个字段错、如何修正，并用 aria-describedby/aria-invalid 或 role=alert 关联。')

  // 5 live/status region
  check('form.status-region', /role="status"|aria-live="polite"|aria-live="assertive"/.test(markup), 'markup', '状态/结果有 role=status 或 aria-live', '未发现状态可播报区域', '提交成功/失败、上传、保存等状态用 role="status"（节流）或按需 assertive，不要只靠颜色变化。')

  // 6-8 accessibility css
  check('form.focus-style', /:focus-visible\b/.test(css), 'css', ':focus-visible { outline: ... }', '未发现 :focus-visible 规则', '为按钮/输入/链接提供可见焦点环，勿全局 outline:none。')
  check('form.reduced-motion', /prefers-reduced-motion/i.test(css), 'css', '@media (prefers-reduced-motion: reduce)', '未发现减少动效降级', '在 prefers-reduced-motion 下缩短/关闭动画，但保留状态变化。')
  check('form.touch-target', /min-height\s*:\s*(40|44|48)px/.test(css) || /min-height\s*:\s*2\.5rem/.test(css), 'css', '关键控件 min-height 至少 40px（建议 44px）', '未发现触控目标尺寸', '按钮/输入/菜单项提高可点击高度，避免仅小图标可点。')

  // 9 draft retention / failure preservation
  check('form.draft-retention', !hasFormField || /(草稿|保留|不丢|不会因|丢失|恢复)/.test(markup), 'markup', '说明/实现草稿不因收起、切换或失败而丢失', '未发现草稿保护或失败保留说明/逻辑', '表单常驻或持久化草稿；提交失败保留输入并给出复制/重试兜底；上传失败不要清空附件。')

  // 10 privacy: no storage/cookie reads or network calls
  const scriptText = [...String(markup).matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join('\n')
  const badStorage = /localStorage|sessionStorage|document\.cookie|\bindexedDB\b|XMLHttpRequest|\bfetch\s*\(|new\s+WebSocket|navigator\.sendBeacon/.test(scriptText)
  check('privacy.no-storage-read', !badStorage, 'script', '原型不读 localStorage/sessionStorage/cookie/IndexedDB，不发网络请求', '发现存储读取或网络调用模式', '演示仅用内存合成数据；真实接入须最小化采集并先告知/征得同意。')
  check('privacy.context-visible', !/上下文|client_context|fb-ev-context/.test(markup) || /(白名单|不读|不采集|移除|脱敏|可移除)/.test(markup), 'markup', '上下文相关界面说明范围/白名单、可移除或脱敏；不读输入值', '未发现上下文收集的透明说明', '显示将附带的上下文字段并让用户移除；绝不读取 input value；URL 去 query/hash。')
  check('privacy.attachments', !( /附件（可选）|截图标注|截图/.test(staticMarkup) && /png|附件|截图/.test(staticMarkup) ) || /(敏感|遮挡|鉴权|不公开直链|权限|本人)/.test(markup), 'markup', '附件/截图提示敏感信息遮挡与权限边界', '未发现截图/附件隐私或权限提示', '提醒遮挡敏感信息；附件保留原图+标注；下载鉴权、不公开直链。')

  // 11 AI/voice guardrail: built-in shell states the P1 boundary; if user interface mentions AI draft, require human confirmation/no auto-submit phrasing.
  check('ai.human-confirm', !/AI\s*草稿|AI\s*整理|语音反馈/.test(markup) || /(不自动提交|永不自动提交|可编辑草稿|人工确认|人确认)/.test(markup), 'markup', 'AI/语音只作可编辑草稿、人工确认、不自动提交（通用语音交互另立模块）', '缺少 AI 人工确认/不自动提交的边界说明', '在 AI/语音界面写清仅生成可编辑草稿，用户确认后提交；LLM 不可用有规则兜底与手填；语音失败有文字回退。')

  // 12 status labels (for status-bearing screens)
  if (templateId === 'feedback-my-feedback' || templateId === 'feedback-admin-triage') {
    const labelsOk = ['待处理', '待评估', '已修复', '已上线', '不处理', '不采纳'].every((w) => markup.includes(w))
    check('status.type-labels', labelsOk, 'status labels', '故障与需求各自状态文案都可见（待处理/待评估/已修复/已上线/不处理/不采纳）', '缺少按类型的状态文案', '状态文案按 type 分叉并从唯一产出读取；同时保持文本+颜色双编码，不用纯颜色表状态。')
  }

  // 13-14 loop / permission
  if (templateId === 'feedback-my-feedback') {
    check('loop.my-trace', /focus/.test(markup) && /(时间线|处理说明)/.test(markup), 'markup', '我的反馈有处理说明/时间线与 ?focus 深链定位', '未发现处理说明、时间线或 focus 深链', '通知深链 ?focus=<id> 打开对应详情并高亮；详情含处理说明与时间线；空态/错误区分。')
  }
  if (templateId === 'feedback-admin-triage' || templateId === 'feedback-ops-insights') {
    check('loop.permission-explain', /feedback:manage/.test(markup) && /(权限|只读)/.test(markup), 'markup', '只读/无权限时明确说明需要 feedback:manage 等权限', '未发现只读权限解释', '只读账号隐藏处理区并解释所需权限，不要让用户误以为系统故障。')
  }

  // 15-17 origin/self-contained
  check('origin.self-contained', !/(<script[^>]+\bsrc=|<link[^>]+rel="stylesheet"|@import\s+|https?:\/\/)/i.test(markup), 'markup', '自包含 HTML：无外链脚本/样式/远程资源 URL', '发现外链或远程 URL', '内联 CSS/JS、无外部依赖、无网络请求；不引用 third-party 模板或用户项目源码。')
  check('origin.synthetic', /(合成|演示)/.test(staticMarkup) && /(不发送网络请求|不连接真实后端|无网络)/.test(markup), 'markup', '明确本地合成演示、无真实数据/网络', '缺少合成演示与不发送真实数据说明', '在页面说明数据为合成、演示不发起真实提交/调用模型；不采集真实个人信息。')
  check('original.no-project-copy', !/(flower-server-java|ErrorFeedbackHost|FeedbackHost\.tsx|activity-schedule|\.vue\b|@ant-design|element-plus)/i.test(markup), 'markup', '模板独立原创，不包含用户项目源码/组件签名/品牌仿制标识', '发现项目源码或组件库签名', '只吸收契约与不变量；界面/DOM/CSS/JS 独立原创，不复制 Vue/React 组件、DDL 或品牌资产。')

  // 18 empty vs error distinct (all built-ins offer error+empty/fallback statements)
  check('content.empty-error-distinct', /(失败|错误)/.test(markup) && /(空|暂无|未发现|没有符合|尚未|没有符合)/.test(markup), 'markup', '区分失败与空数据，并给出下一步', '未发现失败/空态的区分与下一步', '查询失败显示错误与重试，不伪装成“暂无数据”；空态给引导下一步。')

  // 19-24 P1-specific guardrails (applied when the relevant UI patterns are present)
  check('ai.draft-editable', !/规则草稿|ai_fallback|生成草稿/.test(markup) || (/可编辑|草稿卡|应用草稿|应用此草稿/.test(markup) && /永不自动提交|不自动提交|人工确认|人确认/.test(markup) && /规则兜底|规则草稿|ai_fallback/.test(markup)), 'markup', 'AI/规则草稿可编辑、有人工确认/不自动提交、规则兜底标识可见', '缺少可编辑/不自动提交/规则兜底标识之一', 'AI 只生成可编辑草稿，用户确认后才提交；无模型时规则兜底并显示 ai_fallback=true，不得伪装成 AI 生成或自动提交。')
  check('ai.voice-fallback', !(templateId === 'feedback-ai-draft' || /按住说话|语音网关不可用/.test(markup)) || (/改用文字|改用文字反馈/.test(markup) && /网关|不可用/.test(markup) && /另行独立立项|独立立项/.test(markup) && /永不自动提交|不自动提交/.test(markup)), 'markup', '语音采集失败可改用文字、不假装在听、永不自动提交；通用语音交互另行独立立项', '语音边界/失败回退不完整', '语音仅作反馈采集入口：失败三态明确并切文字；不自动提交；通用语音交互设计在独立模块交付。')
  check('outcome.tri-state', !/全部正确|部分错误|完全错误/.test(markup) || (/全部正确/.test(markup) && /部分错误/.test(markup) && /完全错误/.test(markup) && /跳过|可跳过/.test(markup) && /不是真实准确率/.test(markup) && /已反馈/.test(markup)), 'markup', '三态评价、可跳过、正确率（正确÷已反馈）≠真实准确率', '三态/可跳过/正确率口径提醒不完整', '提供全部正确/部分错误/完全错误及跳过；注明识别正确率=正确÷已反馈，不是真实准确率，低样本保护。')
  check('outcome.per-item-optional', !(templateId === 'feedback-outcome-rating' || /逐条错误|逐项错误/.test(markup)) || (/可选/.test(markup) && /漏识别/.test(markup) && /多识别/.test(markup) && /备注/.test(markup)), 'markup', '逐条错误标记为可选增强，三态+备注为基线，标注错/漏/多', '未标注可选增强或缺少基线备注/错漏多原因', '保留三态+备注基线；逐项标记明确标注（可选增强），用结构化选项优于自由文本关键词近似。')
  check('monitor.ops-signals', !(templateId === 'feedback-ops-insights' || (/js_error/.test(markup) && /slow_api/.test(markup) && /心跳/.test(markup))) || (/心跳/.test(markup) && /3000/.test(markup) && /备份/.test(markup) && /失败不删|失败.*不删|fail-closed|先备份/.test(markup) && /js_error/.test(markup) && /http_5xx/.test(markup) && /只读|管理员/.test(markup) && /feedback:manage|管理员/.test(markup)), 'markup', '看板含探针规则阈值(如 slow_api ≥3000ms)、心跳、清理先备份失败不删、只读/管理员权限解释', '缺少探针阈值/心跳/备份 fail-closed/只读说明之一', '展示可解释指标、探针规则默认阈值与最近命中、每日心跳、清理备份成功才删；管理员操作需确认/权限解释。')
  check('loop.verify-options', !(templateId === 'feedback-close-loop' || (/还没解决/.test(markup) && /CSAT/.test(markup))) || (/已解决/.test(markup) && /还没解决/.test(markup) && /不确定/.test(markup) && /CSAT/.test(markup) && /重新打开|重开/.test(markup) && /跳过|稍后|可选/.test(markup)), 'markup', '修复验证含已解决/还没解决/不确定；可选 CSAT/跳过/稍后；未解决可重开', '缺少验证选项/CSAT 可跳过/重开路径之一', '修复后邀请用户确认三种状态；未解决可重开/回归并保留审计；CSAT 可跳过/稍后、不强制评分。')

  // 25-28 P2 community board guardrails (applied when public-board patterns are present)
  const isBoard = templateId === 'feedback-public-board' || (/相似反馈/.test(markup) && /仍然新建/.test(markup) && /防刷票/.test(markup))
  check('board.similar-search', !isBoard || (/相似反馈/.test(markup) && /去投票/.test(markup) && /补充我的场景/.test(markup) && /仍然新建/.test(markup) && /已有类似反馈/.test(markup)), 'markup', '公共反馈板发帖前给出相似反馈，提供去投票/补充场景/仍然新建', '缺少查重结果或去投票/补充/仍然新建路径', '发帖前先查重：显示相似反馈与支持数，提供去投票、补充场景与仍然新建；避免重复发帖。')
  check('board.vote-accessible', !(isBoard || (templateId === 'feedback-public-board') || (/aria-pressed/.test(markup) && /投票支持/.test(markup) && /票数/.test(markup))) || (/aria-pressed/.test(markup) && /投票支持/.test(markup) && /已投票/.test(markup) && /人支持/.test(markup) && /登录/.test(markup) && /匿名/.test(markup)), 'markup', '投票按钮 aria-pressed + 票数文本；登录/匿名策略可读；键盘可用', '缺少 aria-pressed、票数文本或登录/匿名说明', '投票使用原生 button + aria-pressed + 票数文本；说明登录/匿名与票数显示策略，颜色/图形不是唯一反馈。')
  check('board.merge-transparent', !isBoard || (/合并/.test(markup) && /票数/.test(markup) && /原帖只读保留审计|保留审计|只读/.test(markup) && /计入|转移/.test(markup) && /已告知|告知|通知/.test(markup)), 'markup', '合并到主帖保留原帖只读与审计，票数/支持者转移计入并告知关注者', '合并透明信息不完整', '重复反馈合并需显示主帖、原帖只读、票数/支持者转移计入与关注者告知；不做无说明删除。')
  check('board.privacy-roadmap', !isBoard || (/匿名/.test(markup) && /防刷票/.test(markup) && /隐藏票数/.test(markup) && /显示票数/.test(markup) && /路线图/.test(markup) && /更新日志/.test(markup) && /已上线/.test(markup) && /不公开/.test(markup)), 'markup', '公共板含匿名/防刷票/票数显示隐私、路线图与更新日志/已上线', '缺少匿名/防刷票/票数显示或路线图/更新日志', '公开说明匿名/登录、防刷票、票数显示/隐藏策略；提供路线图与更新日志；不公开 PII，不诱导好评。')

  const passed = USER_FEEDBACK_AUDIT_RULES.length - findings.length
  const errors = findings.filter((f) => f.severity === 'error').length
  const warnings = findings.filter((f) => f.severity === 'warning').length
  const score = Math.max(0, Math.round((passed / USER_FEEDBACK_AUDIT_RULES.length) * 100))
  const verdict = errors > 0 ? 'fail' : warnings > 0 ? 'needs-attention' : 'pass'
  return {
    ok: true, action: 'audit', packVersion: '2026.12.1', ...(template ? { templateId: template.id, viewport: template.viewport, filename: template.filename, bytes: template.bytes } : {}),
    verdict, score, errors, warnings, passed, total: USER_FEEDBACK_AUDIT_RULES.length, findings,
    rules: USER_FEEDBACK_AUDIT_RULES.map((r) => ({ id: r.id, category: r.category, title: r.title })),
    boundary: '反馈专项启发式自检（关键词/结构，不执行 HTML/JS）：覆盖入口/表单/错误/焦点/草稿/上下文隐私/附件/AI 人工确认/状态/闭环/权限/原创自包含；不等于真实浏览器、无障碍、安全、隐私或合规认证。',
  }
}
