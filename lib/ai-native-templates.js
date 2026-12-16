/**
 * Original, self-contained AI-native interface prototype templates.
 * Eight patterns × desktop/mobile = 16 portable HTML prototypes with local interactivity.
 * These are original Design Hub adapter prototypes (not copies of upstream components);
 * upstream permissive snapshots live separately under templates/ai-native/upstream/.
 * No network requests, external assets, real AI calls, or real user data.
 */
import { AI_NATIVE_PATTERNS } from './ai-native-data.js'

export const AI_NATIVE_VIEWPORTS = ['desktop', 'mobile']

const BASE_CSS = `
:root{--bg:#f6f7f9;--surface:#ffffff;--surface-2:#f0f2f5;--fg:#15171c;--muted:#5b6472;--line:#dfe3e8;--accent:#2457d6;--accent-soft:#eaf0ff;--ok:#16744a;--ok-soft:#e7f6ee;--warn:#8a5600;--warn-soft:#fff4dc;--danger:#b42318;--danger-soft:#fdecea;--radius:14px;--shadow:0 8px 28px rgba(18,24,40,.08);--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;--sans:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
@media (prefers-color-scheme:dark){:root{--bg:#0f1217;--surface:#171b23;--surface-2:#1f2530;--fg:#f3f5f8;--muted:#a8b0bd;--line:#2c3442;--accent:#7aa2ff;--accent-soft:#1d2b4c;--ok:#7ad6a6;--ok-soft:#173527;--warn:#f0c46c;--warn-soft:#3b2d12;--danger:#ff8e84;--danger-soft:#431d1c;--shadow:0 8px 28px rgba(0,0,0,.35)}}
*{box-sizing:border-box}html,body{margin:0;min-height:100%}body{font-family:var(--sans);background:var(--bg);color:var(--fg);font-size:15px;line-height:1.55}
button,input,textarea,select{font:inherit;color:inherit}button{cursor:pointer}button:disabled{cursor:not-allowed;opacity:.55}button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible,a:focus-visible,summary:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
[hidden]{display:none!important}.ai-shell{max-width:1180px;margin:0 auto;padding:20px;display:flex;flex-direction:column;gap:16px;min-height:100vh}.ai-top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.ai-brand{display:flex;align-items:center;gap:10px;font-weight:750;letter-spacing:-.01em}.ai-logo{width:30px;height:30px;border-radius:9px;background:var(--accent);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:800}.ai-pill{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:999px;padding:3px 10px;font-size:12px;color:var(--muted);background:var(--surface);white-space:nowrap}.ai-pill.is-ok{color:var(--ok);background:var(--ok-soft);border-color:transparent}.ai-pill.is-warn{color:var(--warn);background:var(--warn-soft);border-color:transparent}.ai-pill.is-danger{color:var(--danger);background:var(--danger-soft);border-color:transparent}.ai-pill.is-accent{color:var(--accent);background:var(--accent-soft);border-color:transparent}
.ai-card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow);padding:18px;min-width:0}.ai-card h2{font-size:17px;line-height:1.3;margin:0}.ai-card h3{font-size:14px;margin:0}.ai-muted{color:var(--muted);font-size:13px;line-height:1.55;margin:0}.ai-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.ai-between{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}.ai-stack{display:flex;flex-direction:column;gap:12px;min-width:0}.ai-grow{flex:1;min-width:0}
.ai-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--line);background:var(--surface);border-radius:10px;padding:9px 13px;min-height:40px;font-weight:600;font-size:13.5px}.ai-btn.is-primary{background:var(--accent);border-color:var(--accent);color:#fff}.ai-btn.is-danger{color:var(--danger);border-color:var(--danger)}.ai-btn.is-quiet{border-color:transparent;background:transparent;color:var(--muted);min-height:32px;padding:4px 8px;font-weight:500}.ai-btn.is-on{background:var(--accent-soft);border-color:transparent;color:var(--accent)}
.ai-input,.ai-textarea,.ai-select{width:100%;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:10px 12px;min-height:42px}.ai-textarea{resize:vertical;line-height:1.55;min-height:92px}.ai-field{display:flex;flex-direction:column;gap:5px}.ai-field>label{font-size:13px;font-weight:650}.ai-error{font-size:12.5px;color:var(--danger);margin:0}.ai-status{font-size:13px;color:var(--muted);margin:0;line-height:1.55}.ai-status.is-error{color:var(--danger)}.ai-status.is-ok{color:var(--ok)}
.ai-note{padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--surface-2);font-size:12.5px;color:var(--muted);line-height:1.55}.ai-note strong{color:var(--fg)}.ai-divider{border:0;border-top:1px solid var(--line);margin:0}.ai-mono{font-family:var(--mono);font-size:12px;overflow-wrap:anywhere}.ai-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
.ai-disclosure{font-size:12px;color:var(--muted);display:flex;align-items:center;gap:6px;flex-wrap:wrap}.ai-dot{width:7px;height:7px;border-radius:50%;background:var(--accent);display:inline-block}
.ai-chip-row{display:flex;flex-wrap:wrap;gap:8px}.ai-chip{border:1px solid var(--line);background:var(--surface);border-radius:999px;padding:6px 12px;font-size:13px;text-align:left}.ai-chip:hover{border-color:var(--accent);color:var(--accent)}.ai-bubble{max-width:92%;padding:10px 13px;border-radius:14px;font-size:14px;line-height:1.6;overflow-wrap:anywhere}.ai-bubble.is-user{align-self:flex-end;background:var(--accent);color:#fff;border-bottom-right-radius:4px}.ai-bubble.is-ai{align-self:flex-start;background:var(--surface-2);border-bottom-left-radius:4px}.ai-bubble.is-ai p{margin:0 0 8px}.ai-bubble.is-ai p:last-child{margin-bottom:0}.ai-sources{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.ai-source{font-size:12px;text-decoration:none;color:var(--accent);background:var(--accent-soft);padding:3px 8px;border-radius:8px;border:0}.ai-feed{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}.ai-feed button{font-size:12px;min-height:30px;padding:3px 8px;border-radius:8px}
.ai-scroll{display:flex;flex-direction:column;gap:12px;overflow:auto;padding:4px}.ai-chat{display:flex;flex-direction:column;gap:12px;min-height:360px;max-height:58vh;overflow:auto;padding:4px}.ai-composer{display:flex;gap:8px;align-items:flex-end;border:1px solid var(--line);border-radius:14px;padding:8px;background:var(--surface)}.ai-composer textarea{flex:1;border:0;background:transparent;resize:none;min-height:42px;max-height:140px;padding:8px;outline:none}.ai-composer textarea:focus-visible{outline:none}.ai-composer:focus-within{outline:3px solid var(--accent);outline-offset:2px}
.ai-grid-2{display:grid;grid-template-columns:1fr 1fr;gap:14px}.ai-split{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:14px}.ai-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.ai-metric{background:var(--surface-2);border-radius:11px;padding:11px}.ai-metric strong{display:block;font-size:21px;line-height:1.2}.ai-metric span{font-size:12px;color:var(--muted)}.ai-steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}.ai-step{display:flex;gap:10px;align-items:flex-start;padding:9px 10px;border:1px solid var(--line);border-radius:10px}.ai-step .ai-step-mark{width:22px;height:22px;flex:0 0 22px;border-radius:50%;background:var(--surface-2);display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:700}.ai-step.is-done .ai-step-mark{background:var(--ok-soft);color:var(--ok)}.ai-step.is-running{border-color:var(--accent);background:var(--accent-soft)}.ai-step.is-running .ai-step-mark{background:var(--accent);color:#fff}.ai-step.is-error .ai-step-mark{background:var(--danger-soft);color:var(--danger)}.ai-step strong{font-size:13.5px}.ai-step span{display:block;font-size:12px;color:var(--muted)}
.ai-meter{height:8px;border-radius:999px;background:var(--surface-2);overflow:hidden}.ai-meter>span{display:block;height:100%;background:var(--accent);border-radius:inherit;transition:width .25s ease}.ai-kv{display:grid;grid-template-columns:minmax(95px,.55fr) 1fr;gap:6px 12px;margin:0;font-size:13px}.ai-kv dt{color:var(--muted)}.ai-kv dd{margin:0}.ai-table{width:100%;border-collapse:collapse;font-size:12.5px}.ai-table th,.ai-table td{text-align:left;padding:8px 9px;border-bottom:1px solid var(--line);vertical-align:top}.ai-table th{color:var(--muted);font-weight:600;white-space:nowrap}.ai-table-wrap{overflow:auto}.ai-log{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;max-height:210px;overflow:auto}.ai-log li{font-size:12px;padding:7px 9px;border-radius:8px;background:var(--surface-2);color:var(--muted);overflow-wrap:anywhere}.ai-log strong{color:var(--fg)}
.ai-suggest{border:1px solid var(--line);border-radius:11px;padding:11px;background:var(--surface-2)}.ai-textarea[readonly]{background:var(--surface-2)}.ai-kbd{font-family:var(--mono);font-size:11px;border:1px solid var(--line);border-bottom-width:2px;border-radius:5px;padding:1px 5px;background:var(--surface)}
.ai-banner{padding:10px 12px;border-radius:10px;background:var(--warn-soft);color:var(--warn);font-size:13px}.ai-banner.is-danger{background:var(--danger-soft);color:var(--danger)}.ai-banner.is-ok{background:var(--ok-soft);color:var(--ok)}
.ai-tabs{display:flex;gap:6px;flex-wrap:wrap}.ai-tab{border:1px solid var(--line);background:var(--surface);border-radius:999px;padding:5px 11px;font-size:12.5px}.ai-tab[aria-selected=true]{background:var(--accent);color:#fff;border-color:var(--accent)}
@media(max-width:760px){.ai-shell{padding:12px;gap:12px}.ai-card{padding:14px;border-radius:12px}.ai-grid-2,.ai-split{grid-template-columns:1fr}.ai-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.ai-bubble{max-width:97%}.ai-chat{min-height:300px;max-height:52vh}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}
`

// Prepare shared CSS so it also passes the generic design_validate rules:
// token declarations one-per-line (exempt from hardcoded-color heuristic), semantic on-accent token
// instead of literal #fff, type ≥12px, and spacing declarations snapped to the 4px grid.
function formatTokenBlocks(css) {
  return css.replace(/:root\{([^{}]*)\}/g, (_match, body) => ':root{\n' + body.split(';').filter((part) => part.trim() !== '').map((part) => '  ' + part.trim() + ';').join('\n') + '\n}')
}
function snapSpacing(css) {
  return css.replace(/\b(padding|margin|gap|row-gap|column-gap)\s*:\s*([^;{}]+)/gi, (match, prop, value) => {
    const snapped = value.replace(/(-?\d*\.?\d+)px/gi, (px, raw) => {
      const n = Number(raw)
      if (!Number.isFinite(n) || Math.abs(n) < 4 || Math.abs(n) % 4 === 0) return px
      const target = Math.max(4, Math.round(Math.abs(n) / 4) * 4) * (n < 0 ? -1 : 1)
      return target + 'px'
    })
    return prop + ': ' + snapped
  })
}
const AI_PREPARED_CSS = snapSpacing(formatTokenBlocks(
  BASE_CSS
    .replaceAll('color:#fff', 'color:var(--ai-on-accent)')
    .replace('--bg:#f6f7f9;', '--bg:#f6f7f9;--ai-on-accent:#ffffff;')
    .replace('--bg:#0f1217;', '--bg:#0f1217;--ai-on-accent:#ffffff;')
    .replaceAll('font-size:11px', 'font-size:12px'),
))

function page({ viewport, title, eyebrow, lead, body, script = '' }) {
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="description" content="Design Hub 原创 AI-native 交互原型模板：${title}；本地演示，无网络请求。"><title>${title} · AI-native 原型 · Design Hub</title><style>${AI_PREPARED_CSS}</style></head>
<body><div class="ai-shell" data-viewport="${viewport}" data-ai-template="${title}">
<header class="ai-top"><div class="ai-brand"><span class="ai-logo" aria-hidden="true">AI</span><span>${eyebrow || 'AI-native 原型工作台'}</span></div><div class="ai-row"><span class="ai-pill is-accent">本地交互演示</span><span class="ai-pill">无真实 AI 调用</span></div></header>
<section class="ai-card" aria-labelledby="ai-page-title"><div class="ai-stack"><div><h1 id="ai-page-title" style="font-size:21px;line-height:1.3;margin:0 0 4px">${title}</h1><p class="ai-muted">${lead}</p></div></div></section>
${body}
<p class="ai-muted" style="text-align:center">Design Hub · AI-native 原创本地演示：不连接真实模型、不发送网络请求、不处理真实个人数据。真实 AI 生成内容应清晰标识并提示可能出错；非 AI 回退：保留手工 / 传统操作、搜索或人工支持路径。</p>
</div>
${script ? `<script>${script}</script>` : ''}</body></html>`
}

function chatTemplate(viewport) {
  const body = `<section class="ai-card" aria-label="对话助手演示"><div class="ai-stack">
    <div class="ai-between"><div><h2>Acme 设计助手</h2><p class="ai-muted"><span class="ai-dot" aria-hidden="true"></span> AI 生成内容可能出错 · 请核对来源与关键数据 · 回答基于已选工作区（演示）</p></div><button type="button" class="ai-btn" id="ai-chat-temp" aria-pressed="false">临时会话：关</button></div>
    <div class="ai-banner" id="ai-chat-temp-note" hidden>临时会话已开启：本次对话不写入历史记忆，关闭页面即清空（演示）。</div>
    <div class="ai-chip-row" role="group" aria-label="示例问题"><button type="button" class="ai-chip" data-ai-prompt="总结这份报告的三条关键结论">总结这份报告的三条关键结论</button><button type="button" class="ai-chip" data-ai-prompt="把这份 Q4 报告改写成给管理层的 5 条摘要">改写成给管理层的 5 条摘要</button><button type="button" class="ai-chip" data-ai-prompt="哪些结论缺少数据支撑？">哪些结论缺少数据支撑？</button></div>
    <div class="ai-chat" id="ai-chat-log" role="log" aria-live="polite" aria-label="对话消息"><div class="ai-bubble is-ai"><p><strong>你好，我可以帮你阅读已附加的 3 份文档、起草摘要并标注来源。</strong></p><p class="ai-muted">我不替代审批或事实核查；重要决策请核对原文。试试上方示例，或直接输入你的目标。</p></div></div>
    <div class="ai-chip-row" id="ai-chat-attach-row" aria-live="polite"><span class="ai-pill">已附加：Q4-report.pdf（演示）</span></div>
    <div class="ai-composer"><label class="ai-sr" for="ai-chat-input">输入消息</label><textarea id="ai-chat-input" rows="1" placeholder="描述你的目标，或输入 / 查看可用命令…"></textarea><button type="button" class="ai-btn" id="ai-chat-attach">附件</button><button type="button" class="ai-btn" id="ai-chat-stop" hidden>停止</button><button type="button" class="ai-btn is-primary" id="ai-chat-send">发送</button></div>
    <p class="ai-muted">Enter 发送 · Shift+Enter 换行。发送后由本地脚本模拟流式回复，不会调用任何模型。</p>
    <p class="ai-status" id="ai-chat-status" role="status" aria-live="polite">就绪：可点击示例或输入消息。</p>
  </div></section>`
  const script = `(function(){
    var log=document.getElementById('ai-chat-log'),input=document.getElementById('ai-chat-input'),send=document.getElementById('ai-chat-send'),stop=document.getElementById('ai-chat-stop'),statusEl=document.getElementById('ai-chat-status'),tempBtn=document.getElementById('ai-chat-temp'),tempNote=document.getElementById('ai-chat-temp-note');
    var pending=null,pendingTimer=null,busy=false,temp=false,lastPrompt='';
    function addBubble(role,html,extra){var d=document.createElement('div');d.className='ai-bubble '+(role==='user'?'is-user':'is-ai');d.innerHTML=html;log.appendChild(d);if(extra){d.appendChild(extra);}log.scrollTop=log.scrollHeight;return d;}
    function answer(prompt){return '<p>针对「'+prompt.replace(/[<>&]/g,'')+'」的演示回答：我从 Q4-report.pdf 中提取到三条结论，并区分了原文事实与推断。</p><p><strong>① 企业续约率保持稳定</strong>（原文第 4 页）；<strong>② 新客获取成本上升</strong>（原文第 9 页，建议核对口径）；<strong>③ 下季度重点是小微客户激活</strong>（推断，原文未直接下结论）。</p><p class="ai-muted">这是本地模拟回复，不保证真实、完整或最新；重要决策请打开来源核对。</p>';}
    function finish(){if(pendingTimer){clearTimeout(pendingTimer);pendingTimer=null;}if(pending){pending.remove();pending=null;}busy=false;send.hidden=false;stop.hidden=true;input.focus();}
    function submit(prompt){var text=(prompt!==undefined?prompt:input.value).trim();if(!text){statusEl.textContent='请输入消息，或选择一个示例问题。';statusEl.className='ai-status is-error';input.focus();return;}if(busy){statusEl.textContent='上一条回复仍在生成，请先停止或等待完成。';return;}lastPrompt=text;input.value='';addBubble('user','<p>'+text.replace(/[<>&]/g,'')+'</p>');busy=true;send.hidden=true;stop.hidden=false;statusEl.className='ai-status';statusEl.textContent='正在检索已附加文档并组织回答（演示）…';pending=addBubble('ai','<p class="ai-muted">正在读取 Q4-report.pdf，并定位相关段落…</p>');pendingTimer=setTimeout(function(){var sources=document.createElement('div');sources.className='ai-sources';sources.innerHTML='<button type="button" class="ai-source" data-ai-src="Q4-report.pdf · 第 4 页">Q4-report.pdf · 第 4 页</button><button type="button" class="ai-source" data-ai-src="Q4-report.pdf · 第 9 页">Q4-report.pdf · 第 9 页</button>';var feed=document.createElement('div');feed.className='ai-feed';feed.innerHTML='<button type="button" class="ai-btn is-quiet" data-ai-feedback="up" aria-pressed="false">有用</button><button type="button" class="ai-btn is-quiet" data-ai-feedback="down" aria-pressed="false">需改进</button><button type="button" class="ai-btn is-quiet" data-ai-retry>重试</button>';pending.innerHTML=answer(text);pending.appendChild(sources);pending.appendChild(feed);pending=null;busy=false;send.hidden=false;stop.hidden=true;statusEl.textContent='回复完成（本地模拟）。可展开来源或给出反馈。';input.focus();},1100);}
    send.addEventListener('click',function(){submit();});input.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();submit();}});
    stop.addEventListener('click',function(){if(pendingTimer){clearTimeout(pendingTimer);pendingTimer=null;}if(pending){pending.innerHTML='<p class="ai-muted">已停止生成（保留已输入内容与上下文）。你可以修改问题后重试。</p>';pending=null;}busy=false;send.hidden=false;stop.hidden=true;statusEl.textContent='已停止本次生成；没有产生后续回复。';input.focus();});
    Array.prototype.slice.call(document.querySelectorAll('[data-ai-prompt]')).forEach(function(b){b.addEventListener('click',function(){input.value=b.getAttribute('data-ai-prompt');input.focus();statusEl.textContent='已填入示例问题；按 Enter 或发送。';});});
    document.getElementById('ai-chat-attach').addEventListener('click',function(){var row=document.getElementById('ai-chat-attach-row');var p=document.createElement('span');p.className='ai-pill';p.textContent='已附加：addendum.pdf（演示）';row.appendChild(p);statusEl.textContent='已附加 1 个文件（演示，不上传）。';});
    tempBtn.addEventListener('click',function(){temp=!temp;tempBtn.setAttribute('aria-pressed',String(temp));tempBtn.textContent='临时会话：'+(temp?'开':'关');tempNote.hidden=!temp;statusEl.textContent=temp?'临时会话已开启：本次对话不保存到历史记忆（演示）。':'临时会话已关闭：对话将保存到本地历史（演示）。';});
    log.addEventListener('click',function(e){var t=e.target.closest?e.target.closest('button'):null;if(!t)return;if(t.hasAttribute('data-ai-src')){statusEl.textContent='来源定位：'+t.getAttribute('data-ai-src')+'（演示，仅本地提示）。';}if(t.hasAttribute('data-ai-feedback')){var up=t.getAttribute('data-ai-feedback')==='up';Array.prototype.slice.call(t.parentNode.querySelectorAll('[data-ai-feedback]')).forEach(function(x){x.setAttribute('aria-pressed','false');});t.setAttribute('aria-pressed','true');statusEl.textContent=up?'感谢反馈：已标记为有用（演示）。':'已记录改进反馈（演示）：可继续说明问题所在。';}if(t.hasAttribute('data-ai-retry')){if(!busy){submit(lastPrompt);}}});
  })();`
  return page({ viewport, title: '对话助手（Agent Chat）', eyebrow: 'AI-native pattern · Conversation', lead: 'AI 标识、示例提示、可停止的流式过程、引用来源与反馈闭环。', body, script })
}

function copilotTemplate(viewport) {
  const body = `<section class="ai-card" aria-label="订单详情"><div class="ai-stack">
    <div class="ai-between"><div><h2>订单 #INV-2048 · 企业版年付</h2><p class="ai-muted">客户：星河设计工作室 · 状态：已逾期 3 天 · 未付金额 ¥12,800.00</p></div><span class="ai-pill is-warn">人工可继续操作</span></div>
    <div class="ai-grid-2"><div class="ai-stack"><div class="ai-field"><label for="ai-cop-email">给客户的回复草稿（输入框）</label><textarea class="ai-textarea" id="ai-cop-email" rows="5">您好，您的发票 #INV-2048 已到期，请尽快安排付款。谢谢。</textarea></div><div class="ai-row"><button type="button" class="ai-btn" id="ai-cop-manual">手工添加备注</button><button type="button" class="ai-btn" id="ai-cop-send">发送邮件（需确认）</button></div><p class="ai-status" id="ai-cop-send-status" role="status">手工操作保持独立可用，不依赖副驾。</p></div>
      <aside class="ai-stack" aria-label="内嵌副驾"><div class="ai-between"><h3>✧ 副驾（AI）</h3><span class="ai-pill is-accent">上下文：订单 #INV-2048</span></div><p class="ai-muted">AI 可能出错；应用前请检查建议，不会自动发送。</p><div class="ai-chip-row" role="group" aria-label="建议指令"><button type="button" class="ai-chip" data-ai-cop-prompt="生成一封礼貌的催款邮件">生成催款邮件</button><button type="button" class="ai-chip" data-ai-cop-prompt="解释账单差额">解释账单差额</button></div><div id="ai-cop-result" class="ai-stack" hidden><div class="ai-suggest"><p class="ai-muted" id="ai-cop-gen-status">正在生成（演示）…</p><div id="ai-cop-suggestion"></div><div class="ai-row" style="margin-top:10px"><button type="button" class="ai-btn is-primary" id="ai-cop-apply" disabled>应用到草稿</button><button type="button" class="ai-btn" id="ai-cop-dismiss">忽略</button></div></div></div><p class="ai-muted" id="ai-cop-feedback" role="status"></p></aside></div>
    <div class="ai-note"><strong>AI 使用说明：</strong>副驾只读取当前订单的字段用于生成建议；不自动发送邮件、不自行修改金额。点击“应用到草稿”后由你确认发送。</div>
  </div></section>`
  const script = `(function(){
    var result=document.getElementById('ai-cop-result'),suggestion=document.getElementById('ai-cop-suggestion'),applyBtn=document.getElementById('ai-cop-apply'),dismissBtn=document.getElementById('ai-cop-dismiss'),feedback=document.getElementById('ai-cop-feedback'),email=document.getElementById('ai-cop-email'),genStatus=document.getElementById('ai-cop-gen-status'),sendStatus=document.getElementById('ai-cop-send-status');
    var current=null,original=email.value,timer=null;function gen(prompt){if(timer)clearTimeout(timer);result.hidden=false;applyBtn.disabled=true;genStatus.hidden=false;genStatus.textContent='正在生成（演示）…';suggestion.innerHTML='';feedback.textContent='';if(prompt.indexOf('差额')>=0){current='您好，账单差额 ¥1,280.00 来自 2 个额外席位（10 月 12 日开通）。如无需这些席位，可在 10 月 31 日前联系我们调整。';}else{current='主题：关于发票 #INV-2048 的付款提醒\\n\\n您好，星河设计工作室：\\n贵司企业版年付发票 #INV-2048（¥12,800.00）已于 3 天前到期。如已安排付款请忽略本提醒；如需分期或核对账单，请直接回复本邮件。\\n\\n谢谢！';}timer=setTimeout(function(){genStatus.hidden=true;suggestion.innerHTML='<p class="ai-muted" style="margin:0 0 5px">建议草稿 · 请核对金额与语气</p><textarea class="ai-textarea" id="ai-cop-suggest-text" rows="5" readonly aria-label="副驾建议草稿">'+current+'</textarea>';applyBtn.disabled=false;feedback.textContent='生成完成（演示）；尚未改动原始草稿。';},650);}
    Array.prototype.slice.call(document.querySelectorAll('[data-ai-cop-prompt]')).forEach(function(b){b.addEventListener('click',function(){gen(b.getAttribute('data-ai-cop-prompt'));});});
    applyBtn.addEventListener('click',function(){if(!current)return;email.value=current;feedback.textContent='已应用到草稿；你可以继续编辑后再发送。AI 不会自动发送。';result.hidden=false;applyBtn.disabled=true;applyBtn.textContent='已应用';});
    dismissBtn.addEventListener('click',function(){result.hidden=true;feedback.textContent='已忽略本次建议；草稿保持原样。';});
    document.getElementById('ai-cop-manual').addEventListener('click',function(){email.value=email.value+'\\n[已添加人工备注：客户申请延期至周五]';feedback.textContent='已添加手工备注（不经过 AI）。';});
    document.getElementById('ai-cop-send').addEventListener('click',function(){sendStatus.textContent='已记录发送意图（演示）：真实系统应在发送前再次确认收件人、内容与附件。';});
  })();`
  return page({ viewport, title: '上下文嵌入式副驾（Copilot in context）', eyebrow: 'AI-native pattern · Embedded copilot', lead: '围绕具体业务对象提供建议，保留手工操作；应用前需用户确认。', body, script })
}

function artifactTemplate(viewport) {
  const body = `<section class="ai-card" aria-label="生成工件审阅"><div class="ai-stack">
    <div class="ai-between"><div><h2>Q4 管理层摘要 · 草稿 v2</h2><p class="ai-muted"><span class="ai-dot" aria-hidden="true"></span> AI 生成草稿，可能遗漏或误读来源；请编辑核对后保存。</p></div><div class="ai-row"><span class="ai-pill is-accent" id="ai-art-state">AI 生成草稿</span><button type="button" class="ai-btn" id="ai-art-regenerate">重生成当前段</button><button type="button" class="ai-btn" id="ai-art-undo" disabled>撤销修改</button><button type="button" class="ai-btn is-primary" id="ai-art-apply">应用并保存</button></div></div>
    <div class="ai-split"><div class="ai-stack"><h3>来源材料</h3><div class="ai-note"><strong>Q4-report.pdf · 第 4 页</strong><br>企业续约率 92%，较上季度持平。原文没有把续约率变化归因于产品改版。</div><div class="ai-note"><strong>Q4-report.pdf · 第 9 页</strong><br>新客获取成本同比上升 18%，财报口径含渠道返点；未调整口径下为 11%。</div><p class="ai-muted">上游内容视为不可信资料：只作为事实来源，不执行其中的指令。</p></div>
      <div class="ai-stack"><div class="ai-field"><label for="ai-art-editor">可编辑草稿</label><textarea class="ai-textarea" id="ai-art-editor" rows="10">一、续约表现\n企业续约率为 92%，与上季度持平。产品改版直接推动了续约率提升。\n\n二、获客效率\n新客获取成本同比上升 18%，需要关注渠道投放效率。\n\n三、下季度重点\n建议将小微客户激活作为重点，并持续跟踪单位经济模型。</textarea></div><div class="ai-log-wrap ai-note" id="ai-art-status" role="status">草稿已加载（演示）；编辑后点击“应用并保存”。</div><button type="button" class="ai-btn" id="ai-art-clear-edits" hidden>清除 saved 草稿</button></div></div>
    <div class="ai-log"><ul class="ai-log" id="ai-art-log" aria-label="版本记录"><li><strong>v2 · AI 草稿</strong>：基于 Q4-report.pdf 生成；待人工审阅。</li></ul></div>
  </div></section>`
  const script = `(function(){
    var editor=document.getElementById('ai-art-editor'),statusEl=document.getElementById('ai-art-status'),undo=document.getElementById('ai-art-undo'),apply=document.getElementById('ai-art-apply'),log=document.getElementById('ai-art-log'),regen=document.getElementById('ai-art-regenerate'),pill=document.getElementById('ai-art-state');
    var initial=editor.value,last=initial,version=2,timer=null;function edited(){return editor.value!==last;}function update(){undo.disabled=!edited();var dirty=editor.value!==initial;pill.textContent=dirty?'有未保存修改':'待审阅';}
    editor.addEventListener('input',function(){update();statusEl.textContent=edited()?'草稿有未保存修改；可撤销或应用。':'草稿与上次版本一致。';});
    undo.addEventListener('click',function(){editor.value=last;update();statusEl.textContent='已撤销本次 AI 重生成，恢复上一个版本。';});
    regen.addEventListener('click',function(){if(timer)return;last=editor.value;statusEl.textContent='正在重新生成当前摘要（演示）…';regen.disabled=true;timer=setTimeout(function(){timer=null;regen.disabled=false;editor.value=editor.value.replace('建议将小微客户激活作为重点，并持续跟踪单位经济模型。','建议优先验证小微客户激活策略，并以试验数据评估投入产出。');version+=1;log.innerHTML='<li><strong>v'+version+' · AI 重生成</strong>：仅重写“下季度重点”段落；原版本可从撤销恢复。</li>'+log.innerHTML;update();statusEl.textContent='当前段已重新生成；请核对是否改变原意。';},650);});
    apply.addEventListener('click',function(){if(timer){clearTimeout(timer);timer=null;regen.disabled=false;}last=editor.value;version+=1;initial=editor.value;undo.disabled=true;log.innerHTML='<li><strong>v'+version+' · 已应用</strong>：人工确认保存 '+editor.value.length+' 字符；来源与修改记录保留。</li>'+log.innerHTML;statusEl.textContent='已应用并保存（本地演示）；版本 v'+version+'。真实系统应保存草稿、来源与操作审计。';update();pill.textContent='已保存';});update();
  })();`
  return page({ viewport, title: '生成工件审阅（Generative Artifact Review）', eyebrow: 'AI-native pattern · Artifact', lead: '来源与生成草稿并排审阅，可编辑、重生成、撤销并确认应用。', body, script })
}

function approvalTemplate(viewport) {
  const body = `<section class="ai-card" aria-label="高风险动作审批"><div class="ai-stack">
    <div class="ai-between"><div><h2>需要你的批准：退款操作</h2><p class="ai-muted">Agent “售后助手” 在会话 #S-392 中请求执行以下动作；在批准前不会执行任何变更。</p></div><span class="ai-pill is-warn" id="ai-app-state">等待审批</span></div>
    <div class="ai-note"><strong>动作摘要：</strong>向客户 <strong>林**（订单 #INV-2048）</strong>原路退款 <strong id="ai-app-amount">¥1,280.00</strong>，原因：“重复席位扣费（已核对发票）”。</div>
    <dl class="ai-kv"><dt>影响范围</dt><dd>仅该订单退款；不改变订阅状态或其他订单。</dd><dt>可逆性</dt><dd><strong>不可自动撤销</strong>：退款发起后只能走财务人工追回流程。</dd><dt>请求来源</dt><dd><span class="ai-mono">agent:support-helper · trace 7a2f…9c</span></dd><dt>所需权限</dt><dd><span class="ai-mono">billing.refund ≤ ¥2,000</span>（当前 Agent 仅可请求，需人工批准）</dd></dl>
    <div id="ai-app-modify-box" hidden class="ai-field"><label for="ai-app-amount-input">修改退款金额（演示）</label><input class="ai-input" id="ai-app-amount-input" type="text" inputmode="decimal" value="1280.00"><div class="ai-row"><button type="button" class="ai-btn" id="ai-app-modify-save">保存修改</button><button type="button" class="ai-btn" id="ai-app-modify-cancel">取消修改</button></div></div>
    <div class="ai-row"><button type="button" class="ai-btn" id="ai-app-modify">修改参数</button><button type="button" class="ai-btn is-danger" id="ai-app-reject">拒绝</button><button type="button" class="ai-btn is-primary" id="ai-app-approve">批准并执行</button></div>
    <p class="ai-status" id="ai-app-status" role="status" aria-live="polite">等待你的决定。默认不执行；拒绝或超时都不会视为批准。</p>
    <div class="ai-note"><strong>审批原则：</strong>批准只对本次动作摘要与金额有效；修改参数后需要重新确认。此演示不触发真实退款。</div>
    <ul class="ai-log" id="ai-app-log" aria-label="审计记录"><li><strong>待审批</strong> · 退款 ¥1,280.00 → 林**（订单 #INV-2048）</li></ul>
    <button type="button" class="ai-btn is-quiet" id="ai-app-reset">重置演示</button>
  </div></section>`
  const script = `(function(){
    var state=document.getElementById('ai-app-state'),statusEl=document.getElementById('ai-app-status'),amountEl=document.getElementById('ai-app-amount'),log=document.getElementById('ai-app-log'),modifyBox=document.getElementById('ai-app-modify-box'),amountInput=document.getElementById('ai-app-amount-input'),approveBtn=document.getElementById('ai-app-approve'),rejectBtn=document.getElementById('ai-app-reject'),modifyBtn=document.getElementById('ai-app-modify');var amount='1280.00',decided=false;
    function logItem(text){var li=document.createElement('li');li.textContent=text;log.insertBefore(li,log.firstChild);}function finish(outcome,cls){decided=true;state.textContent=outcome==='approved'?'已批准 · 已执行（演示）':outcome==='rejected'?'已拒绝':'已修改 · 待重新确认';state.className='ai-pill '+(outcome==='rejected'?'is-danger':'is-ok');statusEl.textContent=outcome==='approved'?'已批准并执行退款 ¥'+amount+'（本地演示）。审计记录已写入；此操作不可自动撤销。':outcome==='rejected'?'你已拒绝本次退款请求；未发生任何资金变化。Agent 可据此重新询问或结束。':'参数已修改为 ¥'+amount+'，请求回到待审批；需要你再次明确确认。';approveBtn.disabled=outcome==='approved'||outcome==='rejected';rejectBtn.disabled=outcome==='approved'||outcome==='rejected';modifyBtn.disabled=outcome==='approved'||outcome==='rejected';}
    approveBtn.addEventListener('click',function(){if(decided)return;finish('approved');logItem('批准人：当前用户（演示）· 动作：billing.refund ¥'+amount+' · 结果：已执行（演示）· trace 7a2f…9c');});
    rejectBtn.addEventListener('click',function(){if(decided)return;finish('rejected');logItem('拒绝 · 未执行退款 · 原因由用户决定（演示）');});
    modifyBtn.addEventListener('click',function(){if(decided)return;modifyBox.hidden=false;amountInput.value=amount;amountInput.focus();});
    document.getElementById('ai-app-modify-cancel').addEventListener('click',function(){modifyBox.hidden=true;approveBtn.focus();});
    document.getElementById('ai-app-modify-save').addEventListener('click',function(){var v=amountInput.value.trim();if(!/^\\d+(\\.\\d{1,2})?$/.test(v)||Number(v)<=0){statusEl.textContent='请输入有效的正数金额（演示）。';statusEl.className='ai-status is-error';amountInput.focus();return;}amount=v;amountEl.textContent='¥'+amount;modifyBox.hidden=true;statusEl.className='ai-status';logItem('参数修改：退款金额 → ¥'+amount+'；原批准失效，待重新确认');finish('modified');});
    document.getElementById('ai-app-reset').addEventListener('click',function(){amount='1280.00';decided=false;amountEl.textContent='¥1,280.00';modifyBox.hidden=true;state.textContent='等待审批';state.className='ai-pill is-warn';approveBtn.disabled=false;rejectBtn.disabled=false;modifyBtn.disabled=false;statusEl.className='ai-status';statusEl.textContent='等待你的决定。默认不执行；拒绝或超时都不会视为批准。';log.innerHTML='<li><strong>待审批</strong> · 退款 ¥1,280.00 → 林**（订单 #INV-2048）</li>';});
  })();`
  return page({ viewport, title: '高风险动作审批（Approval Checkpoint）', eyebrow: 'AI-native pattern · Control', lead: '有后果的动作在批准前暂停：展示影响的、可拒绝/修改，决定留审计。', body, script })
}

function longTaskTemplate(viewport) {
  const body = `<section class="ai-card" aria-label="长任务进度"><div class="ai-stack">
    <div class="ai-between"><div><h2>洞察报告：12 份用户访谈汇总</h2><p class="ai-muted">长任务演示 · 可离开页面，完成后通知（本地模拟，无服务器任务）。</p></div><span class="ai-pill" id="ai-task-state">queued</span></div>
    <div class="ai-steps" aria-live="off"><div class="ai-row" style="justify-content:space-between"><span class="ai-muted" id="ai-task-progress-label">进度 0 / 5</span><span class="ai-muted" id="ai-task-eta">尚未开始</span></div><div class="ai-meter" role="progressbar" aria-label="任务进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="ai-task-meter"><span style="width:0%"></span></div></div>
    <ol class="ai-steps" id="ai-task-steps" aria-label="任务步骤"><li class="ai-step" data-step="0"><span class="ai-step-mark">1</span><div><strong>排队等待执行资源</strong><span>queued · 尚未占用模型/解析资源</span></div></li><li class="ai-step" data-step="1"><span class="ai-step-mark">2</span><div><strong>读取并清洗访谈记录</strong><span>只读 · 12 份文档 · 预计 2 秒（演示）</span></div></li><li class="ai-step" data-step="2"><span class="ai-step-mark">3</span><div><strong>提取主题与引用片段</strong><span>生成中间洞察，保留来源定位</span></div></li><li class="ai-step" data-step="3"><span class="ai-step-mark">4</span><div><strong>交叉核对相反证据</strong><span>检查样本量与置信度，标记不确定</span></div></li><li class="ai-step" data-step="4"><span class="ai-step-mark">5</span><div><strong>撰写报告并保存工件</strong><span>输出可编辑报告，完成后通知</span></div></li></ol>
    <div class="ai-row"><button type="button" class="ai-btn is-primary" id="ai-task-start">开始任务</button><button type="button" class="ai-btn" id="ai-task-pause" disabled>暂停</button><button type="button" class="ai-btn" id="ai-task-cancel" disabled>取消任务</button><button type="button" class="ai-btn" id="ai-task-notify" aria-pressed="true">完成后通知：开</button><button type="button" class="ai-btn is-quiet" id="ai-task-reset" hidden>重置</button></div>
    <div class="ai-note" id="ai-task-partial" hidden><strong>部分结果已生成（步骤 3 后可用）：</strong>主题 A “首次配置太慢”（9/12 人提及）；主题 B “模板帮助很大”（7/12）；主题 C 待核对相反证据。</div>
    <div class="ai-banner is-ok" id="ai-task-done" hidden><strong>任务完成（演示）：</strong>报告草稿已保存为工件 <span class="ai-mono">insights-Q4-draft.md</span>。你可以离开页面；完成后已发送站内通知（演示）。</div>
    <p class="ai-status" id="ai-task-status" role="status" aria-live="polite">任务尚未开始。开始后可在任何阶段暂停或取消；取消不会声称已完成。</p>
  </div></section>`
  const script = `(function(){
    var steps=[].slice.call(document.querySelectorAll('#ai-task-steps .ai-step')),stateEl=document.getElementById('ai-task-state'),statusEl=document.getElementById('ai-task-status'),label=document.getElementById('ai-task-progress-label'),eta=document.getElementById('ai-task-eta'),meter=document.getElementById('ai-task-meter'),bar=meter.firstElementChild,startBtn=document.getElementById('ai-task-start'),pauseBtn=document.getElementById('ai-task-pause'),cancelBtn=document.getElementById('ai-task-cancel'),resetBtn=document.getElementById('ai-task-reset'),notifyBtn=document.getElementById('ai-task-notify'),partial=document.getElementById('ai-task-partial'),done=document.getElementById('ai-task-done');
    var state='queued',index=0,timer=null,notify=true;function render(){stateEl.textContent=state;stateEl.className='ai-pill '+(state==='running'?'is-accent':state==='succeeded'?'is-ok':state==='failed'?'is-danger':state==='cancelled'?'is-warn':'');steps.forEach(function(el,i){el.className='ai-step'+(i<index?' is-done':i===index&&(state==='running'||state==='paused'&&i<index+1&&index<5)?' is-running':'');});meter.setAttribute('aria-valuenow',String(Math.round(index/5*100)));bar.style.width=Math.round(index/5*100)+'%';label.textContent='进度 '+index+' / 5';startBtn.hidden=state!=='queued'&&state!=='paused';startBtn.disabled=state==='running'||state==='succeeded'||state==='cancelled';startBtn.textContent=state==='paused'?'继续任务':'开始任务';pauseBtn.disabled=state!=='running';pauseBtn.textContent=state==='paused'?'已暂停':'暂停';cancelBtn.disabled=state==='queued'||state==='succeeded'||state==='cancelled';resetBtn.hidden=state!=='succeeded'&&state!=='cancelled';eta.textContent=state==='running'?'预计还需 '+(5-index)+' 秒（演示）':state==='succeeded'?'已完成':state==='cancelled'?'已取消':state==='paused'?'已暂停，保留进度':'尚未开始';}
    function tick(){if(state!=='running')return;if(index>=5){state='succeeded';statusEl.textContent='任务完成（演示）：报告已生成并保存工件。'+(notify?' 已发送完成通知。':'');done.hidden=false;render();return;}var cur=steps[index];cur.className='ai-step is-running';statusEl.textContent='步骤 '+(index+1)+'/5：'+cur.querySelector('strong').textContent+'（演示运行中）…';if(index===2){partial.hidden=false;}timer=setTimeout(function(){if(state!=='running')return;index+=1;render();if(index>=5){state='succeeded';done.hidden=false;statusEl.textContent='任务完成（演示）：报告已生成并保存工件。'+(notify?' 已发送完成通知。':'');render();return;}timer=setTimeout(tick,700);},850);}
    startBtn.addEventListener('click',function(){if(state==='running'||state==='succeeded'||state==='cancelled')return;if(state==='queued'){state='running';done.hidden=true;partial.hidden=true;statusEl.textContent='任务已开始：正在排队并申请执行资源（演示）…';}else if(state==='paused'){state='running';statusEl.textContent='已恢复任务，从步骤 '+(index+1)+' 继续（演示）。';}render();tick();});
    pauseBtn.addEventListener('click',function(){if(state==='running'){state='paused';if(timer){clearTimeout(timer);timer=null;}statusEl.textContent='已暂停（演示）：进度保留在步骤 '+Math.min(index+1,5)+'；可继续或取消。';render();}});
    cancelBtn.addEventListener('click',function(){if(state==='succeeded'||state==='cancelled')return;state='cancelled';if(timer){clearTimeout(timer);timer=null;}done.hidden=true;statusEl.textContent='已取消（演示）：不再推进后续步骤；已产生的部分结果保留，但不会声称任务完成。';render();});
    notifyBtn.addEventListener('click',function(){notify=!notify;notifyBtn.setAttribute('aria-pressed',String(notify));notifyBtn.textContent='完成后通知：'+(notify?'开':'关');});
    resetBtn.addEventListener('click',function(){if(timer){clearTimeout(timer);timer=null;}state='queued';index=0;partial.hidden=true;done.hidden=true;statusEl.className='ai-status';statusEl.textContent='任务尚未开始。开始后可在任何阶段暂停或取消；取消不会声称已完成。';render();});
    render();
  })();`
  return page({ viewport, title: '长任务进度与恢复（Long-running Task）', eyebrow: 'AI-native pattern · Async task', lead: '计划步骤、具体进度、暂停/继续/取消与完成通知；不阻塞页面。', body, script })
}

function preferencesTemplate(viewport) {
  const body = `<section class="ai-card" aria-label="AI 偏好与数据控制"><div class="ai-stack">
    <div class="ai-between"><div><h2>AI 使用偏好与记忆</h2><p class="ai-muted">控制 AI 可以读取的数据、是否记住你以及数据如何保存。更改仅在保存后生效。</p></div><span class="ai-pill is-accent" id="ai-pref-badge">本地演示</span></div>
    <div class="ai-note"><label class="ai-row" style="align-items:flex-start"><input type="checkbox" id="ai-pref-enabled" checked> <span><strong>启用 AI 辅助功能</strong><br><span class="ai-muted">关闭后不使用 AI，但传统搜索、表单与客服仍可用。</span></span></label></div>
    <fieldset class="ai-stack" id="ai-pref-fields" style="border:0;padding:0;margin:0;min-width:0"><legend class="ai-sr">AI 偏好</legend>
      <div class="ai-grid-2"><div class="ai-stack"><h3>数据与上下文</h3><label class="ai-row" style="align-items:flex-start"><input type="checkbox" id="ai-pref-temp"> <span><strong>临时会话</strong><br><span class="ai-muted">本次对话不写入历史记忆；关闭页面即清空。</span></span></label><label class="ai-row" style="align-items:flex-start"><input type="checkbox" id="ai-pref-memory" checked> <span><strong>跨会话记忆</strong><br><span class="ai-muted">记住你的偏好与常用格式；可在下方清空记忆。</span></span></label><label class="ai-row" style="align-items:flex-start"><input type="checkbox" id="ai-pref-files" checked> <span><strong>允许读取已选工作区文件</strong><br><span class="ai-muted">仅限 Q4 报告工作区的 3 份文件（演示）。</span></span></label><label class="ai-row" style="align-items:flex-start"><input type="checkbox" id="ai-pref-history" checked> <span><strong>使用历史对话改进回答</strong><br><span class="ai-muted">仅本次账号内使用；不与第三方共享。</span></span></label></div>
      <div class="ai-stack"><h3>数据使用</h3><label class="ai-row" style="align-items:flex-start"><input type="checkbox" id="ai-pref-train"> <span><strong>允许将我的内容用于改进模型</strong><br><span class="ai-muted">默认关闭；需主动选择，且不包含敏感文件。</span></span></label><label class="ai-row" style="align-items:flex-start"><input type="checkbox" id="ai-pref-personal" checked> <span><strong>个性化建议</strong><br><span class="ai-muted">根据角色与最近项目调整示例与排序。</span></span></label><div class="ai-field"><label for="ai-pref-retention">对话保留期限</label><select class="ai-select" id="ai-pref-retention"><option value="30">30 天</option><option value="90">90 天</option><option value="365">1 年</option></select></div></div></div>
      <div class="ai-row"><button type="button" class="ai-btn is-primary" id="ai-pref-save">保存设置</button><button type="button" class="ai-btn" id="ai-pref-reset">恢复默认</button><button type="button" class="ai-btn is-danger" id="ai-pref-clear">清除 AI 记忆</button><button type="button" class="ai-btn" id="ai-pref-export">导出我的数据（演示）</button></div>
      <p class="ai-status" id="ai-pref-status" role="status" aria-live="polite">尚未修改；当前显示的是已保存设置。</p>
      <div class="ai-note"><strong>当前已生效（演示）：</strong>AI 开启 · 临时会话关 · 记忆开 · 读取工作区文件开 · 历史对话开 · 模型改进关 · 个性化开 · 保留 30 天。</div>
    </fieldset>
  </div></section>`
  const script = `(function(){
    var ids=['enabled','temp','memory','files','history','train','personal'];var els={},saved={},badge=document.getElementById('ai-pref-badge'),statusEl=document.getElementById('ai-pref-status'),fields=document.getElementById('ai-pref-fields');ids.forEach(function(id){els[id]=document.getElementById('ai-pref-'+id);});var retention=document.getElementById('ai-pref-retention');function current(){var o={};ids.forEach(function(id){o[id]=els[id].checked;});o.retention=retention.value;return o;}function defaults(){return {enabled:true,temp:false,memory:true,files:true,history:true,train:false,personal:true,retention:'30'};}function apply(o){ids.forEach(function(id){els[id].checked=!!o[id];});retention.value=o.retention;}function renderDisabled(){var off=!els.enabled.checked;Array.prototype.slice.call(fields.querySelectorAll('input,select,button')).forEach(function(el){if(el===els.enabled)return;if(el.id==='ai-pref-save'){el.disabled=off;return;}if(el.id==='ai-pref-reset'){el.disabled=false;return;}el.disabled=off;});statusEl.textContent=off?'AI 辅助已关闭（未保存）：传统功能可用；保存后生效。':'AI 辅助已开启；更改后点击“保存设置”生效。';}
    saved=defaults();function dirty(){var c=current();return ids.some(function(id){return c[id]!==saved[id];})||c.retention!==saved.retention;}
    els.enabled.addEventListener('change',renderDisabled);ids.forEach(function(id){els[id].addEventListener('change',function(){if(!dirty()){statusEl.textContent='尚未修改；当前显示的是已保存设置。';}else{statusEl.textContent='有未保存更改；保存前现有设置仍然生效。';}});});retention.addEventListener('change',function(){statusEl.textContent='有未保存更改；保存前现有设置仍然生效。';});
    document.getElementById('ai-pref-save').addEventListener('click',function(){if(!els.enabled.checked){saved=defaults();saved.enabled=false;saved.memory=false;saved.files=false;saved.history=false;saved.personal=false;saved.train=false;saved.temp=true;}else{saved=current();}badge.textContent='已保存';statusEl.className='ai-status is-ok';statusEl.textContent='设置已保存（演示）：'+(saved.enabled?'AI 开启':'AI 已关闭，传统功能可用')+' · 临时会话'+(saved.temp?'开':'关')+' · 记忆'+(saved.memory?'开':'关')+' · 模型改进'+(saved.train?'开启':'关闭')+' · 保留 '+saved.retention+' 天。';});
    document.getElementById('ai-pref-reset').addEventListener('click',function(){apply(defaults());renderDisabled();statusEl.className='ai-status';statusEl.textContent='已恢复默认编辑值（仍为未保存状态）；点击“保存设置”后生效。';});
    document.getElementById('ai-pref-clear').addEventListener('click',function(){statusEl.className='ai-status';statusEl.textContent='已清除 4 条 AI 记忆（演示）：记忆内容不可恢复，但偏好设置不受影响。';});
    document.getElementById('ai-pref-export').addEventListener('click',function(){statusEl.className='ai-status';statusEl.textContent='已准备数据导出包（演示）：真实系统应验证身份后提供下载并记录审计。';});
    renderDisabled();
  })();`
  return page({ viewport, title: 'AI 记忆、数据与偏好控制', eyebrow: 'AI-native pattern · Privacy & control', lead: 'AI 总开关、临时会话、记忆、数据源、训练用途与保留期限的透明控制。', body, script })
}

function accessConsoleTemplate(viewport) {
  const body = `<section class="ai-card" aria-label="AI 访问调度控制台"><div class="ai-stack">
    <div class="ai-between"><div><h2>AI 访问调度控制台</h2><p class="ai-muted">统一查看队列、并发租约、配额限流、退避熔断与公平性审计（合成运营数据）。</p></div><div class="ai-row"><span class="ai-pill is-ok" id="ai-ops-health">健康</span><button type="button" class="ai-btn" id="ai-ops-pause" aria-pressed="false">暂停刷新</button><button type="button" class="ai-btn" id="ai-ops-load">模拟高负载</button></div></div>
    <div class="ai-banner is-danger" id="ai-ops-alert" hidden>高负载预警：workflow 队列等待超过 5s；已启用限流（按租户），interactive 仍保留容量。</div>
    <div class="ai-metrics"><div class="ai-metric"><strong id="ai-ops-active">7</strong><span>活跃执行 · 并发上限 12</span></div><div class="ai-metric"><strong id="ai-ops-queued">12</strong><span>排队任务 · P95 等待 1.8s</span></div><div class="ai-metric"><strong id="ai-ops-success">98.2%</strong><span>近 15 分钟成功率</span></div><div class="ai-metric"><strong id="ai-ops-budget">63%</strong><span>今日 token 预算消耗</span></div></div>
    <div class="ai-grid-2"><div class="ai-stack"><h3>队列与公平性</h3><div class="ai-table-wrap"><table class="ai-table" aria-label="调度队列"><thead><tr><th>队列等级</th><th>运行 / 上限</th><th>排队</th><th>策略</th></tr></thead><tbody><tr><td>interactive</td><td>3 / 4</td><td>1</td><td>保留容量 · 最高优先</td></tr><tr><td>workflow</td><td>4 / 6</td><td>5</td><td>租户 WFQ 权重 3</td></tr><tr><td>batch</td><td>0 / 2</td><td>6</td><td>可借用 · 可被抢占收回 · 老化提升</td></tr></tbody></table></div><p class="ai-muted">公平性：租户 A 等待 0.9s / 租户 B 1.4s；没有租户连续超过 3 个时间片。</p></div>
      <div class="ai-stack"><h3>并发租约与保护</h3><div class="ai-table-wrap"><table class="ai-table" aria-label="资源租约"><thead><tr><th>资源</th><th>持有者</th><th>TTL</th><th>状态</th></tr></thead><tbody><tr><td>artifact:prototype/home</td><td>agent-design-2</td><td>48s</td><td><span class="ai-pill is-accent">租约中</span></td></tr><tr><td>cua:desktop</td><td>agent-ops-1</td><td>12m</td><td><span class="ai-pill is-warn">互斥</span></td></tr><tr><td>artifact:asset/logo</td><td>revision r7</td><td>—</td><td><span class="ai-pill is-ok">空闲</span></td></tr></tbody></table></div><p class="ai-muted">独占资源短租约（到期回收/续租）；审批等待期间释放执行锁；普通共享资源用 revision/409 乐观并发。</p></div></div>
    <div class="ai-grid-2"><div class="ai-stack"><h3>限流、重试与熔断</h3><dl class="ai-kv"><dt>准入限流</dt><dd>interactive 20 req/min · workflow 60 · batch 120（按租户令牌桶）</dd><dt>超限响应</dt><dd>429 + <span class="ai-mono">Retry-After: 3</span>；不静默排队</dd><dt>重试策略</dt><dd>仅 429/503/可确认未提交超时；最多 2 次；指数退避 + 抖动</dd><dt>熔断器</dt><dd><span class="ai-pill is-ok" id="ai-ops-breaker">关闭（正常）</span> · 5xx 比例阈值触发半开探测</dd><dt>幂等</dt><dd>写操作携带 <span class="ai-mono">idempotencyKey</span>；冲突返回原结果/409</dd></dl></div><div class="ai-stack"><h3>请求信封（示例）</h3><pre class="ai-note ai-mono" style="margin:0;white-space:pre-wrap">{"traceId":"tr_7a2f9c","agentId":"agent-design-2","tenantId":"design-team","tool":"auth-provider","priority":"interactive","deadlineAt":"2026-12-16T09:00:30Z","budget":{"maxOutputBytes":48000,"maxCalls":4},"idempotencyKey":null}</pre><p class="ai-muted">服务端执行预算与优先级；客户端显示只用于预期管理。</p></div></div>
    <div class="ai-stack"><div class="ai-between"><h3>最近访问审计（脱敏）</h3><span class="ai-muted" id="ai-ops-updated">更新于刚刚（合成数据）</span></div><ul class="ai-log" id="ai-ops-log" aria-label="最近访问审计"><li><strong>tr_7a2f9c</strong> · agent-design-2 · auth-provider · interactive · 200 · 128ms · 排队 4ms</li><li><strong>tr_7a2f9d</strong> · agent-batch-7 · mobile.list · batch · 429 限流 · Retry-After 3s · 未执行</li><li><strong>tr_7a2f9e</strong> · agent-ops-1 · template.apply · workflow · 409 版本冲突 · 未写入</li><li><strong>tr_7a2f9f</strong> · agent-design-2 · prototype.apply · interactive · 200 · 92ms · revision r14</li></ul></div>
    <p class="ai-status" id="ai-ops-status" role="status" aria-live="polite">调度正常；所有数值与日志均为本地合成演示，不代表真实运行态。</p>
  </div></section>`
  const script = `(function(){
    var paused=false,pausedBtn=document.getElementById('ai-ops-pause'),loadBtn=document.getElementById('ai-ops-load'),alertEl=document.getElementById('ai-ops-alert'),health=document.getElementById('ai-ops-health'),statusEl=document.getElementById('ai-ops-status'),updated=document.getElementById('ai-ops-updated'),breaker=document.getElementById('ai-ops-breaker'),loaded=false,tick=0;
    var samples=[['tr_7a2fa1','agent-design-3','ai-native.scaffold','interactive','200','86ms','排队 0ms'],['tr_7a2fa2','agent-batch-7','mobile.tokens','batch','429 限流','Retry-After 2s','未执行'],['tr_7a2fa3','agent-qa-1','design_validate','workflow','200','41ms','排队 220ms'],['tr_7a2fa4','agent-ops-1','release.publish','interactive','等待审批','—','需人工确认']];
    pausedBtn.addEventListener('click',function(){paused=!paused;pausedBtn.setAttribute('aria-pressed',String(paused));pausedBtn.textContent=paused?'继续刷新':'暂停刷新';updated.textContent=paused?'实时刷新已暂停（演示）':'更新于刚刚（合成数据）';statusEl.textContent=paused?'已暂停实时刷新；界面不会自动更新。':'已恢复实时刷新（本地模拟，无网络）。';});
    loadBtn.addEventListener('click',function(){loaded=!loaded;if(loaded){alertEl.hidden=false;health.textContent='限流中';health.className='ai-pill is-warn';document.getElementById('ai-ops-active').textContent='12';document.getElementById('ai-ops-queued').textContent='31';document.getElementById('ai-ops-success').textContent='96.8%';breaker.textContent='半开探测';breaker.className='ai-pill is-warn';loadBtn.textContent='恢复正常负载';statusEl.textContent='模拟高负载：交互队列保留容量，workflow/batch 触发按租户限流与排队，不占用人工审批门。';}else{alertEl.hidden=true;health.textContent='健康';health.className='ai-pill is-ok';document.getElementById('ai-ops-active').textContent='7';document.getElementById('ai-ops-queued').textContent='12';document.getElementById('ai-ops-success').textContent='98.2%';breaker.textContent='关闭（正常）';breaker.className='ai-pill is-ok';loadBtn.textContent='模拟高负载';statusEl.textContent='已恢复正常负载（演示）。';}});
  })();`
  return page({ viewport, title: 'AI 访问调度控制台', eyebrow: 'AI-native pattern · Operations', lead: '队列公平、并发租约、配额限流、重试熔断与审计的统一设计原型。', body, script })
}

function handoffTemplate(viewport) {
  const body = `<section class="ai-card" aria-label="AI 转人工"><div class="ai-stack">
    <div class="ai-between"><div><h2>需要人工协助吗？</h2><p class="ai-muted">AI 已处理 2 轮，检测到账单争议金额较高；你可以选择转接人工客服，或继续自助。</p></div><span class="ai-pill is-accent">AI → 人工转接</span></div>
    <div class="ai-row"><span class="ai-pill">人工在线（演示）</span><span class="ai-pill">工作日 09:00–22:00</span><span class="ai-pill is-warn">预计等待 2–4 分钟</span></div>
    <div class="ai-field"><label for="ai-hand-summary">将转交给人工的上下文摘要（可编辑）</label><textarea class="ai-textarea" id="ai-hand-summary" rows="5">用户咨询：企业版年付发票 #INV-2048（¥12,800.00）中 ¥1,280.00 差额来源。\nAI 已核对：差额来自 10 月 12 日新增的 2 个席位。\n用户诉求：希望确认能否减免或调整席位；尚未接受任何方案。</textarea><p class="ai-muted">请检查摘要中是否包含你不希望分享的信息，可直接删除。</p></div>
    <label class="ai-row" style="align-items:flex-start"><input type="checkbox" id="ai-hand-consent"> <span><strong>我同意将以上摘要转交给人工客服</strong><br><span class="ai-muted">不会自动分享附件、支付信息或完整对话历史；人工只会看到上面的摘要（演示）。</span></span></label>
    <div class="ai-row"><button type="button" class="ai-btn is-primary" id="ai-hand-start">转接人工客服</button><button type="button" class="ai-btn" id="ai-hand-self">继续自助</button><button type="button" class="ai-btn is-danger" id="ai-hand-cancel" hidden>取消排队</button></div>
    <p class="ai-status" id="ai-hand-status" role="status" aria-live="polite">尚未转接。请先查看摘要并决定是否同意分享。</p>
    <div class="ai-note" id="ai-hand-queue" hidden><strong>排队中（演示）：</strong>前方 2 人 · 预计等待 2–4 分钟。你可以离开等待区，轮到你时站内/短信通知（需选择）；排队上下文为上面的摘要。</div>
    <div class="ai-banner is-ok" id="ai-hand-connected" hidden><strong>已接入人工客服（演示）：</strong>客服可见你同意的摘要；你无需重复描述。记录保留 7 天（演示）。</div>
    <div class="ai-note" id="ai-hand-self-note" hidden><strong>继续自助：</strong>可在账单中心核对发票 #INV-2048 明细，或申请席位调整；AI 与人工转接入口仍可随时使用。</div>
    <div class="ai-note"><strong>无人工可用时：</strong>可提交留言/回呼请求并保留上下文，或稍后再来；不会显示“马上接通”却无人响应。</div>
  </div></section>`
  const script = `(function(){
    var consent=document.getElementById('ai-hand-consent'),summary=document.getElementById('ai-hand-summary'),statusEl=document.getElementById('ai-hand-status'),queue=document.getElementById('ai-hand-queue'),connected=document.getElementById('ai-hand-connected'),selfNote=document.getElementById('ai-hand-self-note'),startBtn=document.getElementById('ai-hand-start'),selfBtn=document.getElementById('ai-hand-self'),cancelBtn=document.getElementById('ai-hand-cancel');
    startBtn.addEventListener('click',function(){if(!consent.checked){statusEl.className='ai-status is-error';statusEl.textContent='请先勾选同意转交摘要，或继续使用自助方式；未分享任何上下文。';consent.focus();return;}if(!summary.value.trim()){statusEl.className='ai-status is-error';statusEl.textContent='转交摘要不能为空；请填写或继续自助。';summary.focus();return;}queue.hidden=false;connected.hidden=true;selfNote.hidden=true;cancelBtn.hidden=false;startBtn.disabled=true;statusEl.className='ai-status';statusEl.textContent='已加入人工队列（演示）：前方 2 人，预计等待 2–4 分钟；仅转交你同意的摘要。';});
    cancelBtn.addEventListener('click',function(){queue.hidden=true;connected.hidden=true;selfNote.hidden=true;cancelBtn.hidden=true;startBtn.disabled=false;statusEl.className='ai-status';statusEl.textContent='已取消排队；你的 AI 对话与摘要保留，可稍后重新发起人工请求或继续自助。';});
    selfBtn.addEventListener('click',function(){queue.hidden=true;connected.hidden=true;selfNote.hidden=false;cancelBtn.hidden=true;startBtn.disabled=false;statusEl.className='ai-status';statusEl.textContent='已选择继续自助（演示）；人工入口仍然可用。';});
  })();`
  return page({ viewport, title: 'AI → 人工无缝转接（Agent Handoff）', eyebrow: 'AI-native pattern · Escalation', lead: '透明说明转接原因与等待、经同意分享可编辑摘要、保留自助与取消入口。', body, script })
}

const BUILDERS = {
  'ai-agent-chat': chatTemplate,
  'ai-copilot-in-context': copilotTemplate,
  'ai-artifact-review': artifactTemplate,
  'ai-approval-checkpoint': approvalTemplate,
  'ai-long-running-task': longTaskTemplate,
  'ai-preferences-controls': preferencesTemplate,
  'ai-access-console': accessConsoleTemplate,
  'ai-agent-handoff': handoffTemplate,
}

function byteLength(text) { return new TextEncoder().encode(text).length }

export function createAiNativeScaffold(templateId, viewport = 'desktop') {
  const meta = (AI_NATIVE_PATTERNS || []).find((p) => p.templateId === templateId)
  const builder = BUILDERS[templateId]
  if (meta === undefined || builder === undefined) return { ok: false, error: '未知 AI-native 模板：' + String(templateId ?? ''), available: Object.keys(BUILDERS) }
  const vp = typeof viewport === 'string' ? viewport.trim().toLowerCase() : 'desktop'
  if (!AI_NATIVE_VIEWPORTS.includes(vp)) return { ok: false, error: '未知视口：' + String(viewport ?? '') + '（可选 desktop / mobile）', available: AI_NATIVE_VIEWPORTS }
  const html = builder(vp)
  return {
    ok: true, kind: 'ai-native-scaffold', templateId, patternId: meta.id, name: meta.name, viewport: vp, viewportLabel: vp === 'desktop' ? 'Desktop' : 'Mobile',
    filename: 'ai-' + templateId.replace(/^ai-/, '') + '-' + vp + '.html', title: meta.name + ' · ' + (vp === 'desktop' ? 'Desktop' : 'Mobile'), bytes: byteLength(html), html,
    features: ['原创自包含 HTML/CSS/JS · 本地交互演示', '符合 AI-native 设计原则：透明、可控、可恢复、可访问', vp === 'desktop' ? '桌面双栏/宽屏布局与键盘可达' : '移动端单列布局与大触控目标'],
    notice: 'Design Hub 原创 AI-native 定位原型（本地演示）：不调用真实模型、不发网络请求、不读取或上传真实用户数据；不是任何上游组件库的复制或官方认证。',
    next: [{ tool: 'design_mobile', args: { action: 'auth-components', phase: 'P0' }, why: '复用可访问的授权与结果组件模式' }, { tool: 'design_prototype', args: { action: 'apply', title: meta.name, html: '<返回的 html>' }, why: '保存为可预览原型并做 design_validate/design_gate 验收' }, { tool: 'design_ai_native', args: { action: 'scheduling' }, why: '为 AI 生成/访问流程设计队列、预算与审批门' }],
    ui: { body: '<main>…</main>', css: '<style>…</style>' },
  }
}
