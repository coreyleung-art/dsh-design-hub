/**
 * Design user feedback · independent original self-contained HTML prototypes (Phase 1 P0, 7 templates × 2 viewports).
 * Not derived from the user's Vue/React source or any third-party assets; only contracts/invariants/patterns absorbed.
 * Local synthetic interactions only: no network, no real backend, no real personal data.
 */
export const FEEDBACK_VIEWPORTS = ['desktop', 'mobile']

const FEEDBACK_CSS = `
:root{
  --bg:#f4f6fa;
  --surface:#ffffff;
  --surface-2:#eef2f8;
  --ink:#141a24;
  --muted:#596474;
  --line:#d7dde8;
  --accent:#2456d8;
  --accent-soft:#e8efff;
  --ok:#146c43;
  --ok-soft:#e4f5ec;
  --warn:#8a5200;
  --warn-soft:#fff2d6;
  --danger:#b42318;
  --danger-soft:#fde8e6;
  --on-accent:#ffffff;
  --radius:16px;
  --shadow:0 8px 28px rgba(20,26,36,.10);
  --sans:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
  --mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
}
@media (prefers-color-scheme:dark){:root{
  --bg:#0e131b;
  --surface:#171d28;
  --surface-2:#202939;
  --ink:#f2f5fa;
  --muted:#aab5c5;
  --line:#2e3a4d;
  --accent:#8db0ff;
  --accent-soft:#1c2d51;
  --ok:#87e0b0;
  --ok-soft:#143827;
  --warn:#f2c873;
  --warn-soft:#3a2c12;
  --danger:#ff9d94;
  --danger-soft:#421c1a;
  --on-accent:#0e131b;
  --shadow:0 8px 28px rgba(0,0,0,.35);
}}
*{box-sizing:border-box}html,body{margin:0;min-height:100%}body{font-family:var(--sans);background:var(--bg);color:var(--ink);font-size:15px;line-height:1.55}
button,input,textarea,select{font:inherit;color:inherit}button{cursor:pointer}button:disabled{cursor:not-allowed;opacity:.58}
button:focus-visible,a:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible,summary:focus-visible,[tabindex]:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
[hidden]{display:none!important}.fb-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
.fb-shell{max-width:1120px;margin:0 auto;padding:24px;display:flex;flex-direction:column;gap:16px;min-height:100vh}.fb-top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.fb-brand{display:flex;align-items:center;gap:8px;font-weight:750;letter-spacing:-.01em}.fb-logo{width:32px;height:32px;border-radius:8px;background:var(--accent);color:var(--on-accent);display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:800}
.fb-card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow);padding:20px;min-width:0}.fb-card h2{font-size:18px;line-height:1.3;margin:0}.fb-card h3{font-size:15px;margin:0}.fb-muted{color:var(--muted);font-size:13px;line-height:1.55;margin:0}.fb-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.fb-between{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}.fb-stack{display:flex;flex-direction:column;gap:12px;min-width:0}.fb-grow{flex:1;min-width:0}
.fb-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:1px solid var(--line);background:var(--surface);border-radius:12px;padding:8px 12px;min-height:40px;font-weight:600;font-size:14px}.fb-btn.is-primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}.fb-btn.is-danger{color:var(--danger);border-color:var(--danger)}.fb-btn.is-quiet{border-color:transparent;background:transparent;color:var(--muted);min-height:32px;padding:4px 8px;font-weight:500}.fb-btn.is-on{background:var(--accent-soft);border-color:transparent;color:var(--accent)}
.fb-input,.fb-textarea,.fb-select{width:100%;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:8px 12px;min-height:40px}.fb-textarea{resize:vertical;line-height:1.55;min-height:88px}.fb-field{display:flex;flex-direction:column;gap:4px}.fb-field>label,.fb-label{font-size:13px;font-weight:650}.fb-optional{color:var(--muted);font-weight:400;font-size:12px}.fb-error{font-size:12.5px;color:var(--danger);margin:0}.fb-status{font-size:13px;color:var(--muted);margin:0;line-height:1.55}.fb-status.is-error{color:var(--danger)}.fb-status.is-ok{color:var(--ok)}
.fb-pill{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--line);border-radius:999px;padding:4px 8px;font-size:12px;color:var(--muted);background:var(--surface);white-space:nowrap}.fb-pill.is-ok{color:var(--ok);background:var(--ok-soft);border-color:transparent}.fb-pill.is-warn{color:var(--warn);background:var(--warn-soft);border-color:transparent}.fb-pill.is-danger{color:var(--danger);background:var(--danger-soft);border-color:transparent}.fb-pill.is-accent{color:var(--accent);background:var(--accent-soft);border-color:transparent}
.fb-note{padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--surface-2);font-size:13px;color:var(--muted);line-height:1.55}.fb-note strong{color:var(--ink)}.fb-banner{padding:12px;border-radius:12px;background:var(--warn-soft);color:var(--warn);font-size:13px}.fb-banner.is-danger{background:var(--danger-soft);color:var(--danger)}.fb-banner.is-ok{background:var(--ok-soft);color:var(--ok)}
.fb-grid-2{display:grid;grid-template-columns:1fr 1fr;gap:16px}.fb-split{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:16px}.fb-grid-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.fb-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.fb-metric{background:var(--surface-2);border-radius:12px;padding:12px}.fb-metric strong{display:block;font-size:22px;line-height:1.2}.fb-metric span{font-size:12px;color:var(--muted)}
.fb-menu{display:flex;flex-direction:column;gap:8px}.fb-menu-item{display:flex;align-items:center;gap:12px;border:1px solid var(--line);border-radius:12px;padding:12px;background:var(--surface);text-align:left}.fb-menu-item:hover{border-color:var(--accent)}.fb-emoji{font-size:20px;flex:0 0 32px;text-align:center}.fb-menu-item b{display:block;font-size:15px}.fb-menu-item i{display:block;font-size:12px;color:var(--muted);font-style:normal}
.fb-launcher{position:fixed;right:24px;bottom:96px;z-index:20;width:56px;height:56px;border-radius:50%;border:0;background:var(--accent);color:var(--on-accent);font-weight:800;box-shadow:var(--shadow);touch-action:none;user-select:none}.fb-launcher:focus-visible{outline-offset:4px}.fb-badge{position:absolute;top:-4px;right:-4px;min-width:22px;height:22px;border-radius:999px;background:var(--danger);color:var(--on-accent);font-size:12px;display:inline-flex;align-items:center;justify-content:center;padding:0 4px;border:2px solid var(--surface)}
.fb-drawer{position:fixed;z-index:30;right:24px;bottom:96px;width:min(440px,calc(100vw - 32px));max-height:calc(100vh - 128px);overflow:auto;background:var(--surface);border:1px solid var(--line);border-radius:16px;box-shadow:var(--shadow);padding:20px}.fb-drawer-mobile{left:12px;right:12px;bottom:80px;width:auto;padding:16px;max-height:calc(100vh - 104px)}
.fb-list{display:flex;flex-direction:column;gap:8px;list-style:none;margin:0;padding:0}.fb-list-item{border:1px solid var(--line);border-radius:12px;padding:12px;background:var(--surface)}.fb-list-item.is-selected{border-color:var(--accent);background:var(--accent-soft)}.fb-list-item button{text-align:left;width:100%;border:0;background:transparent;padding:0;font:inherit}.fb-overline{font-size:12px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}.fb-mono{font-family:var(--mono);font-size:12px;overflow-wrap:anywhere}.fb-divider{border:0;border-top:1px solid var(--line);margin:0}
.fb-table{width:100%;border-collapse:collapse;font-size:13px}.fb-table th,.fb-table td{text-align:left;padding:8px;border-bottom:1px solid var(--line);vertical-align:top}.fb-table th{color:var(--muted);font-weight:600;white-space:nowrap}.fb-table-wrap{overflow:auto}.fb-tabs{display:flex;gap:8px;flex-wrap:wrap}.fb-tab{border:1px solid var(--line);background:var(--surface);border-radius:999px;padding:8px 12px;font-size:13px}.fb-tab[aria-selected=true]{background:var(--accent);color:var(--on-accent);border-color:var(--accent)}
.fb-chip-row{display:flex;flex-wrap:wrap;gap:8px}.fb-chip{border:1px solid var(--line);background:var(--surface);border-radius:999px;padding:8px 12px;font-size:13px}.fb-chip.is-on{background:var(--accent-soft);border-color:transparent;color:var(--accent)}
.fb-context{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px}.fb-context li{display:flex;justify-content:space-between;gap:8px;align-items:center;font-size:12px;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--surface)}
.fb-timeline{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}.fb-timeline li{border-left:3px solid var(--line);padding:0 0 0 12px;font-size:13px}.fb-timeline li.is-latest{border-left-color:var(--accent)}
.fb-kv{display:grid;grid-template-columns:minmax(88px,.5fr) 1fr;gap:4px 12px;margin:0;font-size:13px}.fb-kv dt{color:var(--muted)}.fb-kv dd{margin:0;min-width:0;overflow-wrap:anywhere}
.fb-canvas-wrap{border:1px solid var(--line);border-radius:12px;overflow:auto;background:var(--surface-2);padding:8px}.fb-canvas-wrap canvas{max-width:100%;height:auto;display:block;touch-action:none;cursor:crosshair;border-radius:8px;background:var(--surface)}.fb-tool{display:inline-flex;align-items:center;justify-content:center;min-width:40px;min-height:40px;border:1px solid var(--line);background:var(--surface);border-radius:12px;padding:8px 12px;font-size:13px;font-weight:600}.fb-tool[aria-pressed=true]{background:var(--accent-soft);border-color:var(--accent);color:var(--accent)}.fb-swatch{width:32px;height:32px;border-radius:50%;border:2px solid var(--line)}.fb-swatch[aria-pressed=true]{outline:3px solid var(--accent);outline-offset:2px}
.fb-attachment{display:flex;align-items:center;justify-content:space-between;gap:8px;border:1px solid var(--line);border-radius:12px;padding:8px 12px;font-size:13px;background:var(--surface)}
.fb-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:60;background:var(--ink);color:var(--surface);border-radius:999px;padding:8px 16px;font-size:13px;max-width:calc(100vw - 32px)}
.fb-step-dot{width:24px;height:24px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--surface-2);font-size:12px;font-weight:700}
@media(max-width:760px){.fb-shell{padding:16px}.fb-card{padding:16px}.fb-grid-2,.fb-split,.fb-grid-3{grid-template-columns:1fr}.fb-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.fb-launcher{right:16px;bottom:24px}.fb-drawer{right:16px;bottom:88px;width:calc(100vw - 32px)}.fb-table{min-width:560px}.fb-kv{grid-template-columns:1fr}.fb-optional{display:block}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}
`

function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])) }

function shell({ viewport, templateId, title, eyebrow, lead, body, script = '' }) {
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="description" content="Design Hub 原创用户反馈原型：${esc(title)}；本地合成演示，无网络请求。"><title>${esc(title)} · 用户反馈 · Design Hub</title><style>${FEEDBACK_CSS}</style></head>
<body><div class="fb-shell" data-viewport="${viewport}" data-feedback-template="${templateId}">
<header class="fb-top"><div class="fb-brand"><span class="fb-logo" aria-hidden="true">FB</span><span>${esc(eyebrow)}</span></div><div class="fb-row"><span class="fb-pill is-accent">原创本地原型</span><span class="fb-pill">P0 · v2.46</span></div></header>
<section class="fb-card" aria-labelledby="fb-page-title"><div class="fb-stack"><h1 id="fb-page-title" style="font-size:22px;line-height:1.3;margin:0 0 4px">${esc(title)}</h1><p class="fb-muted">${esc(lead)}</p><p class="fb-note" style="margin:0"><strong>边界：</strong>反馈是产品改进渠道，不等于即时客服、投诉或紧急求助。成功、失败、错误、空态与加载态会分别给出下一步；草稿不丢，提交失败会保留内容并支持复制/重试。原创本地演示不连接真实后端/模型、不发送网络请求、不采集真实个人信息；只吸收契约与不变量，模板独立原创。AI 草稿与语音反馈只生成可编辑草稿、永不自动提交（仅作采集入口）属 P1；通用语音交互设计另行独立立项。</p></div></section>
${body}
<p class="fb-muted" style="text-align:center">Design Hub · 用户反馈与闭环原创原型 · 所有数据、接口、图片与事件均为本地合成演示。</p>
</div><div class="fb-sr" id="fb-live" role="status" aria-live="polite"></div>
${script ? `<script>${script}</script>` : ''}</body></html>`
}

function announce(text) { const live = document.getElementById('fb-live'); if (live) live.textContent = text }

function entryTemplate(viewport) {
  const body = `<section class="fb-card" aria-label="全局反馈入口演示"><div class="fb-stack">
    <div class="fb-between"><div><h2>应用页面（背景演示）</h2><p class="fb-muted">点击右下角“反馈”按钮打开入口；可拖动按钮；Esc 关闭并归还焦点。</p></div><span class="fb-pill">当前：活动排期 / 列表</span></div>
    <div class="fb-grid-3"><div class="fb-note"><strong>活动排期</strong><br>09:00 晨会 · 场地 A<br><span class="fb-muted">示例业务内容（非真实数据）</span></div><div class="fb-note"><strong>客户联系</strong><br>待确认 2 位<br><span class="fb-muted">演示页面，无真实业务操作</span></div><div class="fb-note"><strong>最近更新</strong><br>新增“场地冲突提醒”<br><span class="fb-muted">演示页面内容</span></div></div>
    <div class="fb-note"><strong>反馈 ≠ 客服：</strong>故障/需求会进入反馈池，可在“我提过的”看进度（演示）。账号安全/付款申诉等紧急问题请联系专门人工渠道；这里不承诺即时回复。</div>
  </div></section>
  <div class="fb-drawer" id="fb-entry-panel" role="dialog" aria-modal="false" aria-labelledby="fb-entry-title" hidden><div class="fb-stack">
    <div class="fb-between"><h2 id="fb-entry-title">反馈与建议</h2><button type="button" class="fb-btn is-quiet" id="fb-entry-close" aria-label="收起反馈面板">收起</button></div>
    <div id="fb-entry-menu" class="fb-menu">
      <button type="button" class="fb-menu-item" data-entry-target="bug"><span class="fb-emoji" aria-hidden="true">🐞</span><span><b>遇到故障</b><i>打不开 / 报错 / 数据不对</i></span></button>
      <button type="button" class="fb-menu-item" data-entry-target="feature"><span class="fb-emoji" aria-hidden="true">💡</span><span><b>提需求</b><i>希望多一个功能 / 改一下流程</i></span></button>
      <button type="button" class="fb-menu-item" data-entry-target="mine"><span class="fb-emoji" aria-hidden="true">🧾</span><span><b>我提过的</b><i>看我提交过的反馈到哪一步了</i></span></button>
      <div class="fb-note">只想评价一次识别/生成结果？P1 将提供就地“结果评价”。当前演示为 P0 入口。</div>
    </div>
    <div id="fb-entry-detail" hidden><button type="button" class="fb-btn is-quiet" id="fb-entry-back">← 返回菜单</button><p class="fb-status" id="fb-entry-status" role="status" aria-live="polite"></p></div>
  </div></div>
  <button type="button" class="fb-launcher" id="fb-entry-launcher" aria-label="问题反馈，2 条待处理" aria-expanded="false" aria-controls="fb-entry-panel">反馈<span class="fb-badge" id="fb-entry-badge" aria-hidden="true">2</span></button>`
  const script = `(function(){
    var launcher=document.getElementById('fb-entry-launcher'),panel=document.getElementById('fb-entry-panel'),close=document.getElementById('fb-entry-close'),menu=document.getElementById('fb-entry-menu'),detail=document.getElementById('fb-entry-detail'),back=document.getElementById('fb-entry-back'),statusEl=document.getElementById('fb-entry-status'),badge=document.getElementById('fb-entry-badge');
    var open=false,tip=document.createElement('div');tip.className='fb-toast';tip.setAttribute('role','status');tip.hidden=true;document.body.appendChild(tip);var tipTimer=null;
    if(${viewport === 'mobile'}){panel.classList.add('fb-drawer-mobile');}
    function say(text){announce(text);if(statusEl)statusEl.textContent=text;tip.textContent=text;tip.hidden=false;if(tipTimer)clearTimeout(tipTimer);tipTimer=setTimeout(function(){tip.hidden=true;},2400);}
    function setOpen(v){open=v;panel.hidden=!v;launcher.setAttribute('aria-expanded',String(v));launcher.setAttribute('aria-label',v?'收起问题反馈面板':(badge&&badge.textContent?'问题反馈，2 条待处理':'问题反馈'));if(v){var first=panel.querySelector('button');if(first)first.focus();}else{launcher.focus();}}
    launcher.addEventListener('click',function(){setOpen(!open);});
    launcher.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();setOpen(true);}});
    close.addEventListener('click',function(){setOpen(false);});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&open){setOpen(false);}});
    menu.addEventListener('click',function(e){var btn=e.target.closest?e.target.closest('[data-entry-target]'):null;if(!btn)return;var target=btn.getAttribute('data-entry-target');menu.hidden=true;detail.hidden=false;if(target==='bug')say('已选择“遇到故障”：演示将打开故障提报表单（P0 模板 user-feedback-bug-form）。');else if(target==='feature')say('已选择“提需求”：演示将打开需求提报表单（P0 模板 user-feedback-feature-form）。');else say('“我提过的”：只看本人反馈；演示列表包含待处理/处理中/已修复（P0 模板 user-feedback-my-feedback）。');back.focus();});
    back.addEventListener('click',function(){menu.hidden=false;detail.hidden=true;say('已返回反馈菜单；草稿与附件不会因收起/切换而丢失。');var first=menu.querySelector('button');if(first)first.focus();});
    var dragging=false,ox=0,oy=0;
    launcher.addEventListener('pointerdown',function(e){if(e.pointerType==='mouse'&&e.button!==0)return;dragging=true;ox=e.clientX;oy=e.clientY;var r=launcher.getBoundingClientRect();launcher.dataset.left=String(r.left);launcher.dataset.top=String(r.top);try{launcher.setPointerCapture(e.pointerId);}catch(err){}});
    launcher.addEventListener('pointermove',function(e){if(!dragging)return;var dx=e.clientX-ox,dy=e.clientY-oy;var left=Math.max(8,Math.min(window.innerWidth-64,(Number(launcher.dataset.left)||0)+dx));var top=Math.max(8,Math.min(window.innerHeight-64,(Number(launcher.dataset.top)||0)+dy));launcher.style.left=left+'px';launcher.style.top=top+'px';launcher.style.right='auto';launcher.style.bottom='auto';});
    launcher.addEventListener('pointerup',function(){dragging=false;});
    launcher.addEventListener('pointercancel',function(){dragging=false;});
  })();`
  return shell({ viewport, templateId: 'feedback-entry', title: '全局反馈入口与菜单', eyebrow: '用户反馈与闭环 · Entry', lead: '可拖拽悬浮球 + 单抽屉菜单：报故障、提需求、我提过的；移动端底部入口安全区。', body, script })
}

function bugFormTemplate(viewport) {
  const body = `<section class="fb-card" aria-label="故障提报表单"><div class="fb-stack">
    <div><h2>报告故障</h2><p class="fb-muted">描述你做了什么、看到了什么、期望是什么；页面与定位信息已自动带入，可在提交前查看或移除。</p></div>
    <div class="fb-note"><strong>页面归属（可改）：</strong>活动排期列表 · /activities/list <button type="button" class="fb-btn is-quiet" id="fb-bug-change-page">不是这一页？</button></div>
    <div class="fb-note" id="fb-bug-context"><strong>自动附带定位信息（不采集输入框内容）：</strong> 页面 /activities/list · 视口 ${viewport === 'mobile' ? '390×844' : '1440×900'} · 版本 2.46.0 · 最近接口 GET /api/activities → HTTP 500 · 追踪号 3f2a9c81（合成）。<button type="button" class="fb-btn is-quiet" id="fb-bug-toggle-context" aria-expanded="true">移除上下文</button></div>
    <div class="fb-field"><label for="fb-bug-what">发生了什么 <span aria-hidden="true">*</span></label><textarea class="fb-textarea" id="fb-bug-what" maxlength="4000" aria-describedby="fb-bug-what-hint fb-bug-what-error" placeholder="例：点「导出」没反应，页面一直转圈"></textarea><p class="fb-muted" id="fb-bug-what-hint">必填。说明你看到的现象即可，不必写技术细节。</p><p class="fb-error" id="fb-bug-what-error" role="alert" hidden>请用至少 4 个字描述发生了什么（例如：点导出后一直转圈，没有文件下载）。</p></div>
    <div class="fb-grid-2"><div class="fb-field"><label for="fb-bug-steps">操作步骤 <span class="fb-optional">（可选）</span></label><textarea class="fb-textarea" id="fb-bug-steps" maxlength="2000" placeholder="例：打开活动列表 → 翻到第 2 页 → 点导出"></textarea></div><div class="fb-field"><label for="fb-bug-expected">期望结果 <span class="fb-optional">（可选）</span></label><textarea class="fb-textarea" id="fb-bug-expected" maxlength="2000" placeholder="例：应该下载当前页的 CSV 文件"></textarea></div></div>
    <div class="fb-field"><span class="fb-label">附件 <span class="fb-optional">（可选，最多 5 个）</span></span><div class="fb-row"><button type="button" class="fb-btn" id="fb-bug-attach">＋ 添加示例截图</button><span class="fb-muted" id="fb-bug-attach-count">0 / 5</span></div><div id="fb-bug-attachments" class="fb-stack"></div><p class="fb-muted">上传中会禁用提交；截图请遮挡敏感信息。演示添加的是本地占位附件。</p></div>
    <div class="fb-note" id="fb-bug-error" role="alert" hidden></div>
    <div class="fb-row"><button type="button" class="fb-btn is-primary" id="fb-bug-submit">提交反馈</button><button type="button" class="fb-btn" id="fb-bug-fail">模拟提交失败</button><button type="button" class="fb-btn is-quiet" id="fb-bug-copy">复制完整反馈</button><span class="fb-muted">反馈进入故障池；不是即时客服</span></div>
    <p class="fb-status" id="fb-bug-status" role="status" aria-live="polite">尚未提交；草稿仅保存在当前本地演示中。</p>
    <div class="fb-banner is-ok" id="fb-bug-success" hidden role="status"><strong>已提交（本地演示）：</strong>单号 <span class="fb-mono">FB-2026-0042</span> · 已合并到同类问题，当前已有 3 人遇到。你可以在“我的反馈”查看进度。 </div>
  </div></section>`
  const script = `(function(){
    var what=document.getElementById('fb-bug-what'),err=document.getElementById('fb-bug-what-error'),statusEl=document.getElementById('fb-bug-status'),submit=document.getElementById('fb-bug-submit'),fail=document.getElementById('fb-bug-fail'),copy=document.getElementById('fb-bug-copy'),success=document.getElementById('fb-bug-success'),errorBox=document.getElementById('fb-bug-error'),count=document.getElementById('fb-bug-attach-count'),atts=document.getElementById('fb-bug-attachments'),attachBtn=document.getElementById('fb-bug-attach'),ctxBtn=document.getElementById('fb-bug-toggle-context'),ctx=document.getElementById('fb-bug-context');
    var n=0,busy=false;
    function setError(msg){if(msg){errorBox.hidden=false;errorBox.className='fb-banner is-danger';errorBox.textContent=msg;}else{errorBox.hidden=true;}statusEl.textContent=msg||'已记录草稿（本地演示）；尚未提交。';statusEl.className=msg?'fb-status is-error':'fb-status';}
    function validate(){if(what.value.trim().length<4){err.hidden=false;what.setAttribute('aria-invalid','true');what.setAttribute('aria-describedby','fb-bug-what-hint fb-bug-what-error');what.focus();setError('还差一点：请描述发生了什么（至少 4 个字）。');return false;}err.hidden=true;what.removeAttribute('aria-invalid');what.setAttribute('aria-describedby','fb-bug-what-hint');return true;}
    what.addEventListener('input',function(){if(what.value.trim().length>=4){err.hidden=true;what.removeAttribute('aria-invalid');}setError('');});
    attachBtn.addEventListener('click',function(){if(n>=5){setError('最多添加 5 个附件；可先移除不需要的文件。');return;}n+=1;count.textContent=n+' / 5';var row=document.createElement('div');row.className='fb-attachment';row.innerHTML='<span>📎 示例截图 '+n+'.png <span class="fb-muted">（合成，128 KB）</span></span>';var rm=document.createElement('button');rm.type='button';rm.className='fb-btn is-quiet';rm.textContent='移除';rm.setAttribute('aria-label','移除示例截图 '+n);rm.addEventListener('click',function(){row.remove();n-=1;count.textContent=n+' / 5';announce('已移除一个附件');});row.appendChild(rm);atts.appendChild(row);announce('已添加示例截图 '+n+'（本地演示，不上传）');});
    ctxBtn.addEventListener('click',function(){var hidden=ctx.hidden;ctx.hidden=!hidden;ctxBtn.textContent=hidden?'移除上下文':'恢复上下文';ctxBtn.setAttribute('aria-expanded',String(hidden));announce(hidden?'已附带定位信息':'已从本次反馈移除自动上下文');});
    document.getElementById('fb-bug-change-page').addEventListener('click',function(){announce('演示：将打开页面确认/点选（见 user-feedback-context-evidence）；真实产品需让用户确认归属页面。');});
    submit.addEventListener('click',function(){if(busy)return;if(!validate())return;busy=true;submit.disabled=true;submit.textContent='提交中…';statusEl.className='fb-status';statusEl.textContent='正在提交并检查重复…';setTimeout(function(){busy=false;submit.disabled=false;submit.textContent='提交反馈';success.hidden=false;setError('');announce('提交成功：单号 FB-2026-0042，已合并到同类问题，当前 3 人遇到。');},700);});
    fail.addEventListener('click',function(){if(!validate())return;setError('提交失败（模拟网络中断）：已保留你的内容与 '+n+' 个附件。请稍后重试，或复制完整反馈发给我们；重试会复用同一幂等键，不会生成重复单。');var undo=document.createElement('button');undo.type='button';undo.className='fb-btn is-quiet';undo.textContent='重试';undo.addEventListener('click',function(){setError('');submit.click();});errorBox.appendChild(document.createTextNode(' '));errorBox.appendChild(undo);});
    copy.addEventListener('click',function(){var text='故障反馈\\n页面：/activities/list\\n发生了什么：'+what.value+'\\n步骤：'+document.getElementById('fb-bug-steps').value+'\\n期望：'+document.getElementById('fb-bug-expected').value;if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){announce('已复制完整反馈（本地演示）');},function(){announce('复制不可用，请手动选择文本（演示）');});}else{announce('复制不可用，请手动选择文本（演示）');}statusEl.textContent='已准备可复制的完整反馈（页面/现象/步骤/期望/附件数）。';});
  })();`
  return shell({ viewport, templateId: 'feedback-bug-form', title: '故障提报表单', eyebrow: '用户反馈与闭环 · Bug report', lead: '最少必填 + 自动定位信息 + 可选步骤/期望/附件；失败保留并可复制兜底。', body, script })
}

function featureFormTemplate(viewport) {
  const body = `<section class="fb-card" aria-label="需求提报表单"><div class="fb-stack">
    <div><h2>提出需求</h2><p class="fb-muted">这不是故障，是希望系统多做的事或改的流程。写清场景与影响范围，帮助评估价值。</p></div>
    <div class="fb-note"><strong>页面归属：</strong>活动排期列表 · /activities/list <span class="fb-muted">（可改；自动上下文同故障表单，已在此省略演示）</span></div>
    <div class="fb-field"><label for="fb-feat-want">想要什么 <span aria-hidden="true">*</span></label><textarea class="fb-textarea" id="fb-feat-want" maxlength="4000" aria-describedby="fb-feat-want-hint fb-feat-want-error" placeholder="例：活动列表能否按客户分组折叠"></textarea><p class="fb-muted" id="fb-feat-want-hint">必填。一句话说清愿望即可，不必写实现方案。</p><p class="fb-error" id="fb-feat-want-error" role="alert" hidden>请用至少 4 个字描述你想要什么。</p></div>
    <div class="fb-field"><label for="fb-feat-workaround">现在怎么做 <span class="fb-optional">（绕行办法，可选）</span></label><textarea class="fb-textarea" id="fb-feat-workaround" maxlength="2000" placeholder="例：现在逐个复制到表格里，一次大约 20 分钟"></textarea></div>
    <fieldset class="fb-field" style="border:0;padding:0;margin:0;min-width:0"><legend class="fb-label" style="padding:0">影响范围 <span aria-hidden="true">*</span></legend><div class="fb-row" role="radiogroup" aria-label="影响范围"><label class="fb-chip"><input type="radio" name="fb-feat-impact" value="only_me" checked> 只有我</label><label class="fb-chip"><input type="radio" name="fb-feat-impact" value="team"> 我们店 / 团队</label><label class="fb-chip"><input type="radio" name="fb-feat-impact" value="company"> 全公司</label></div><p class="fb-muted">进入需求指纹，用于评估影响与紧急度；不是只按“呼声高”排期。</p></fieldset>
    <div class="fb-field"><label for="fb-feat-benefit">期望收益 <span class="fb-optional">（可选）</span></label><textarea class="fb-textarea" id="fb-feat-benefit" maxlength="2000" placeholder="例：每周能省 1 小时，也不容易抄错"></textarea></div>
    <div class="fb-note"><strong>需求池说明：</strong>提交后会进入需求池，按影响范围、频次与价值评估；不承诺具体排期，可在“我的反馈”看到待评估/评估中/已上线/不采纳（演示）。</div>
    <div class="fb-row"><button type="button" class="fb-btn is-primary" id="fb-feat-submit">提交需求</button><button type="button" class="fb-btn is-quiet" id="fb-feat-copy">复制需求内容</button></div>
    <p class="fb-status" id="fb-feat-status" role="status" aria-live="polite">尚未提交；草稿仅保存在当前本地演示中。</p>
    <div class="fb-banner is-ok" id="fb-feat-success" hidden role="status"><strong>需求已提交（本地演示）：</strong>单号 <span class="fb-mono">FB-2026-0043</span> · 影响范围：<span id="fb-feat-impact-out">只有我</span> · 当前状态：待评估。可在“我的反馈”查看更新。</div>
  </div></section>`
  const script = `(function(){
    var want=document.getElementById('fb-feat-want'),err=document.getElementById('fb-feat-want-error'),statusEl=document.getElementById('fb-feat-status'),submit=document.getElementById('fb-feat-submit'),success=document.getElementById('fb-feat-success'),out=document.getElementById('fb-feat-impact-out');
    var labels={only_me:'只有我',team:'我们店 / 团队',company:'全公司'};
    function errShow(show){err.hidden=!show;if(show){want.setAttribute('aria-invalid','true');want.focus();statusEl.textContent='请先填写“想要什么”（至少 4 个字）。';statusEl.className='fb-status is-error';}else{want.removeAttribute('aria-invalid');}}
    want.addEventListener('input',function(){if(want.value.trim().length>=4)errShow(false);statusEl.textContent='已记录草稿（本地演示）；尚未提交。';statusEl.className='fb-status';});
    document.querySelectorAll('input[name="fb-feat-impact"]').forEach(function(r){r.addEventListener('change',function(){if(r.checked){announce('影响范围：'+labels[r.value]);}});});
    submit.addEventListener('click',function(){var v=want.value.trim();if(v.length<4){errShow(true);return;}errShow(false);var r=document.querySelector('input[name="fb-feat-impact"]:checked');var impact=r?r.value:'only_me';out.textContent=labels[impact];submit.disabled=true;submit.textContent='提交中…';statusEl.textContent='正在提交到需求池（演示）…';setTimeout(function(){submit.disabled=false;submit.textContent='提交需求';success.hidden=false;statusEl.className='fb-status is-ok';statusEl.textContent='需求已提交（本地演示）；可去“我的反馈”查看评估状态。';announce('需求已提交，单号 FB-2026-0043，当前待评估。');},600);});
    document.getElementById('fb-feat-copy').addEventListener('click',function(){var r=document.querySelector('input[name="fb-feat-impact"]:checked');var text='需求反馈\\n想要什么：'+want.value+'\\n现在怎么做：'+document.getElementById('fb-feat-workaround').value+'\\n影响范围：'+(labels[r?r.value:'only_me'])+'\\n期望收益：'+document.getElementById('fb-feat-benefit').value;if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){announce('已复制需求内容（本地演示）');},function(){announce('复制不可用，请手动选择文本（演示）');});}else{announce('复制不可用，请手动选择文本（演示）');}statusEl.textContent='已准备可复制的完整需求内容。';});
  })();`
  return shell({ viewport, templateId: 'feedback-feature-form', title: '需求提报表单', eyebrow: '用户反馈与闭环 · Feature request', lead: '想要什么 + 影响范围（只有我 / 我们店 / 全公司）+ 绕行与收益；不承诺排期。', body, script })
}

function contextEvidenceTemplate(viewport) {
  const body = `<section class="fb-card" aria-label="页面确认与点选定位"><div class="fb-stack">
    <div class="fb-between"><div><h2>先确认：是在这一页遇到吗？</h2><p class="fb-muted">当前页面“活动排期列表 · /activities/list”。归因要经过你确认；离开页面后再反馈也能改。</p></div><span class="fb-pill is-accent" id="fb-ev-state">确认页面</span></div>
    <div id="fb-ev-confirm" class="fb-stack"><div class="fb-row"><button type="button" class="fb-btn is-primary" id="fb-ev-yes">是，就在这一页</button><button type="button" class="fb-btn" id="fb-ev-no">不是</button><button type="button" class="fb-btn" id="fb-ev-pick">说不清，让我点一下</button><button type="button" class="fb-btn is-quiet" id="fb-ev-skip">不指定页面，直接反馈</button></div><button type="button" class="fb-btn is-quiet" id="fb-ev-back" hidden>← 返回确认</button></div>
    <div id="fb-ev-recent" class="fb-note" hidden><strong>那你刚才是在哪一页？</strong><div class="fb-menu" style="margin-top:8px"><button type="button" class="fb-menu-item" data-ev-page="活动详情 · /activities/42"><span class="fb-emoji" aria-hidden="true">📄</span><span><b>活动详情</b><i>/activities/42</i></span></button><button type="button" class="fb-menu-item" data-ev-page="客户列表 · /customers"><span class="fb-emoji" aria-hidden="true">👥</span><span><b>客户列表</b><i>/customers</i></span></button><button type="button" class="fb-menu-item" data-ev-page="场地日历 · /venues/calendar"><span class="fb-emoji" aria-hidden="true">🗓️</span><span><b>场地日历</b><i>/venues/calendar</i></span></button></div><p class="fb-muted">最近页面最多 5 个、已去重且不含当前页（演示显示 3 个）。</p></div>
    <div id="fb-ev-picker" class="fb-note" hidden><strong id="fb-ev-picker-hint">点击要反馈的位置 · Esc 取消</strong><div class="fb-grid-3" style="margin-top:8px"><button type="button" class="fb-btn" data-ev-pick="筛选栏 › 状态下拉（select）|x=.11,y=.22,w=.24,h=.06">筛选区域</button><button type="button" class="fb-btn" data-ev-pick="列表 › “导出”按钮（button · 无水印）|x=.72,y=.18,w=.16,h=.07">“导出”按钮</button><button type="button" class="fb-btn" data-ev-pick="分页 › 下一页（button）|x=.84,y=.78,w=.1,h=.07">分页“下一页”</button></div><p class="fb-muted">演示：真实点选会在页面上画高亮框、拦截点击不触发业务；触屏先高亮再确认。键盘/读屏可用上面的元素列表完成同样定位。</p><div class="fb-row" id="fb-ev-pick-actions" hidden><button type="button" class="fb-btn is-primary" id="fb-ev-confirm-pick">确认选中</button><button type="button" class="fb-btn" id="fb-ev-cancel-pick">取消</button></div></div>
    <div class="fb-field"><label for="fb-ev-input">演示输入框（应被排除在上下文外）</label><input class="fb-input" id="fb-ev-input" type="text" placeholder="在这里输入任何内容，都不会被点选/上下文采集" autocomplete="off" aria-describedby="fb-ev-input-hint"><p class="fb-muted" id="fb-ev-input-hint">点选只读取标签名、role、aria-label、placeholder、name、可见文本（≤60 字）与归一化坐标，<strong>绝不读取你在这里输入的内容</strong>。</p></div>
    <div><div class="fb-between"><h3>将在提交时附带的上下文（白名单）</h3><button type="button" class="fb-btn is-quiet" id="fb-ev-remove-all">全部移除上下文</button></div><ul class="fb-context" id="fb-ev-context"><li><span><strong>页面</strong> 活动排期列表 · /activities/list</span><button type="button" class="fb-btn is-quiet" data-ev-remove="页面">移除</button></li><li><span><strong>视口</strong> ${viewport === 'mobile' ? '390×844 @3x' : '1440×900 @1x'} · 版本 2.46.0</span><button type="button" class="fb-btn is-quiet" data-ev-remove="视口">移除</button></li><li><span><strong>最近接口</strong> GET /api/activities?status=open → HTTP 500（已去 query）</span><button type="button" class="fb-btn is-quiet" data-ev-remove="最近接口">移除</button></li><li><span><strong>最近操作</strong> 打开活动列表 › 点击“导出”（语义标签）</span><button type="button" class="fb-btn is-quiet" data-ev-remove="最近操作">移除</button></li></ul><p class="fb-muted">URL 已去掉 query/hash；不采输入值、Cookie、令牌或全量本地存储；演示不会发送任何数据。</p></div>
    <p class="fb-status" id="fb-ev-status" role="status" aria-live="polite">请选择页面归属。</p>
  </div></section>`
  const script = `(function(){
    var stateEl=document.getElementById('fb-ev-state'),statusEl=document.getElementById('fb-ev-status'),confirm=document.getElementById('fb-ev-confirm'),recent=document.getElementById('fb-ev-recent'),picker=document.getElementById('fb-ev-picker'),back=document.getElementById('fb-ev-back'),pickHint=document.getElementById('fb-ev-picker-hint'),pickActions=document.getElementById('fb-ev-pick-actions');
    var chosen='',pick=null;
    function say(t){statusEl.textContent=t;announce(t);}
    function home(){confirm.hidden=false;recent.hidden=true;picker.hidden=true;pickActions.hidden=true;back.hidden=true;stateEl.textContent='确认页面';}
    function showRecent(){confirm.hidden=false;recent.hidden=false;picker.hidden=true;back.hidden=false;stateEl.textContent='选择最近页面';say('请选择你刚才是从哪一页遇到问题的；没有合适的可点“说不清，让我点一下”。');}
    document.getElementById('fb-ev-yes').addEventListener('click',function(){chosen='活动排期列表 · /activities/list';home();stateEl.textContent='已确认页面';say('已确认页面：活动排期列表。现在可以提交并附带定位信息。');});
    document.getElementById('fb-ev-no').addEventListener('click',showRecent);
    document.getElementById('fb-ev-skip').addEventListener('click',function(){chosen='';home();stateEl.textContent='不指定页面';say('不指定页面直接反馈：归因可能变弱，但不会阻止提交。');});
    back.addEventListener('click',home);
    recent.addEventListener('click',function(e){var b=e.target.closest?e.target.closest('[data-ev-page]'):null;if(!b)return;chosen=b.getAttribute('data-ev-page');home();stateEl.textContent='已确认页面';say('已确认页面：'+chosen+'。');});
    document.getElementById('fb-ev-pick').addEventListener('click',function(){confirm.hidden=true;recent.hidden=true;picker.hidden=false;back.hidden=false;pickActions.hidden=true;stateEl.textContent='点选位置';say('点选提示：点击要反馈的位置；触屏先高亮再确认；Esc 取消。也可用按钮列表定位。');var first=picker.querySelector('[data-ev-pick]');if(first)first.focus();});
    picker.addEventListener('click',function(e){var b=e.target.closest?e.target.closest('[data-ev-pick]'):null;if(!b)return;pick=b.getAttribute('data-ev-pick');var parts=pick.split('|');pickHint.textContent='已高亮：'+parts[0]+' · '+parts[1];pickActions.hidden=false;say('已高亮所选元素（不会触发页面业务）。请确认选中或取消。');});
    document.getElementById('fb-ev-confirm-pick').addEventListener('click',function(){if(!pick){say('请先选择要高亮的元素。');return;}var txt=pick.split('|')[0].replace('|','');chosen='';home();stateEl.textContent='已点选元素';say('已选中位置：'+txt+'。已加入上下文，可移除。');var ul=document.getElementById('fb-ev-context');var li=document.createElement('li');var sp=document.createElement('span');sp.innerHTML='<strong>点选元素</strong> '+txt+'（坐标归一化）';var rm=document.createElement('button');rm.type='button';rm.className='fb-btn is-quiet';rm.textContent='移除';rm.addEventListener('click',function(){li.remove();announce('已移除点选元素上下文');});li.appendChild(sp);li.appendChild(rm);ul.appendChild(li);});
    document.getElementById('fb-ev-cancel-pick').addEventListener('click',function(){pick=null;pickActions.hidden=true;pickHint.textContent='点击要反馈的位置 · Esc 取消';say('已取消本次点选；没有选中任何元素。');});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!picker.hidden){pick=null;home();say('已取消点选（Esc）。');}});
    document.getElementById('fb-ev-context').addEventListener('click',function(e){var b=e.target.closest?e.target.closest('[data-ev-remove]'):null;if(!b)return;var li=b.parentNode;li.remove();announce('已移除上下文项：'+b.getAttribute('data-ev-remove'));say('已移除一项自动上下文；其余仍将附带。');});
    document.getElementById('fb-ev-remove-all').addEventListener('click',function(){document.getElementById('fb-ev-context').innerHTML='';say('已移除全部自动上下文；将只提交你明确填写的内容。');});
  })();`
  return shell({ viewport, templateId: 'feedback-context-evidence', title: '页面确认与点选定位', eyebrow: '用户反馈与闭环 · Context evidence', lead: '先问“是不是这一页” → 最近页/点选/跳过；上下文白名单预览、可移除、绝不读输入框值。', body, script })
}

function screenshotTemplate(viewport) {
  const body = `<section class="fb-card" aria-label="截图标注与附件"><div class="fb-stack">
    <div><h2>截图标注与附件</h2><p class="fb-muted">模拟页面截图：用矩形/箭头/文字标出问题位置；保留原图 + 标注图两份。全部为本地 canvas 合成演示。</p></div>
    <div class="fb-row" aria-label="标注工具"><button type="button" class="fb-tool" id="fb-shot-tool-rect" aria-pressed="true">▭ 矩形</button><button type="button" class="fb-tool" id="fb-shot-tool-arrow" aria-pressed="false">↗ 箭头</button><button type="button" class="fb-tool" id="fb-shot-tool-text" aria-pressed="false">T 文字</button><span class="fb-row" role="group" aria-label="标注颜色"><button type="button" class="fb-swatch" style="background:#e8493a" aria-label="红色" aria-pressed="true" data-color="#e8493a"></button><button type="button" class="fb-swatch" style="background:#f0a500" aria-label="橙色" aria-pressed="false" data-color="#f0a500"></button><button type="button" class="fb-swatch" style="background:#2f7de1" aria-label="蓝色" aria-pressed="false" data-color="#2f7de1"></button><button type="button" class="fb-swatch" style="background:#2f9e44" aria-label="绿色" aria-pressed="false" data-color="#2f9e44"></button></span><button type="button" class="fb-btn" id="fb-shot-undo">撤销</button><button type="button" class="fb-btn" id="fb-shot-clear">清空标注</button></div>
    <div class="fb-field"><label for="fb-shot-text">文字标注内容（选择“文字”工具后在截图上点击放置）</label><input class="fb-input" id="fb-shot-text" type="text" maxlength="24" value="这里缺少导出按钮" placeholder="例：这里缺少导出按钮" aria-describedby="fb-shot-text-hint"><p class="fb-muted" id="fb-shot-text-hint">最多 24 个字；选择“文字”工具后点击截图放置。仅本地 canvas 演示。</p></div>
    <div class="fb-canvas-wrap"><canvas id="fb-shot-canvas" width="900" height="460" aria-label="模拟活动列表页面的可标注截图；可点击添加矩形/箭头/文字标注"><p class="fb-muted">你的浏览器不支持 canvas；仍可用下方“添加示例附件”。</p></canvas></div>
    <p class="fb-muted">已保留原图 + 标注图：<strong>原图</strong>（合成截图）+ <strong>标注图</strong>（含你画的标记）。当前标记数：<span id="fb-shot-marks">0</span>。敏感信息请遮挡或裁剪后再提交；真实产品需提供隐私提醒与权限下载。</p>
    <div class="fb-row"><button type="button" class="fb-btn is-primary" id="fb-shot-add">加入附件（原图 + 标注图）</button><button type="button" class="fb-btn" id="fb-shot-add-file">选择文件（演示）</button><span class="fb-muted" id="fb-shot-count">0 / 5 个附件</span></div>
    <div id="fb-shot-list" class="fb-stack" aria-live="polite"></div>
    <div class="fb-row"><button type="button" class="fb-btn is-primary" id="fb-shot-upload">模拟上传附件</button><button type="button" class="fb-btn" id="fb-shot-fail">模拟上传失败</button><span class="fb-muted">上传中会禁用“提交”；附件失败不回滚已提交的主单。</span></div>
    <p class="fb-status" id="fb-shot-status" role="status" aria-live="polite">尚未添加附件；标注仅保存在当前本地内存。</p>
  </div></section>`
  const script = `(function(){
    var canvas=document.getElementById('fb-shot-canvas');if(!canvas||!canvas.getContext){return;}var ctx=canvas.getContext('2d');var marks=[],tool='rect',color='#e8493a',drawing=null,count=0,names=['原图（合成）','标注图（合成）','附件-C.pdf'];
    var statusEl=document.getElementById('fb-shot-status'),list=document.getElementById('fb-shot-list'),countEl=document.getElementById('fb-shot-count'),marksEl=document.getElementById('fb-shot-marks');
    function base(){ctx.fillStyle='#ffffff';ctx.fillRect(0,0,900,460);ctx.fillStyle='#eef2f8';ctx.fillRect(0,0,900,56);ctx.fillStyle='#141a24';ctx.font='bold 20px sans-serif';ctx.fillText('活动排期 · 列表（合成截图）',24,35);ctx.fillStyle='#eef2f8';ctx.fillRect(24,76,180,40);ctx.fillRect(216,76,180,40);ctx.fillRect(408,76,180,40);ctx.fillStyle='#596474';ctx.font='14px sans-serif';ctx.fillText('筛选',36,102);ctx.fillText('活动名称',228,102);ctx.fillText('日期范围',420,102);ctx.fillStyle='#d7dde8';for(var i=0;i<5;i++){ctx.fillRect(24,140+i*56,852,1);}ctx.fillStyle='#6b7687';ctx.font='14px sans-serif';ctx.fillText('示例活动 A    09:00–10:30    场地 A   已确认',24,174);ctx.fillText('示例活动 B    11:00–12:00    场地 B   待确认',24,230);ctx.fillText('示例活动 C    14:00–15:00    场地 C   已确认',24,286);ctx.fillStyle='#2456d8';ctx.fillRect(700,96,176,40);ctx.fillStyle='#ffffff';ctx.fillText('导出列表',750,121);ctx.fillStyle='#6b7687';ctx.fillText('分页：上一页  1  2  下一页',24,420);ctx.fillStyle='#eef2f8';ctx.fillRect(0,368,900,92);}
    function render(){base();marks.forEach(function(m){ctx.strokeStyle=m.color;ctx.fillStyle=m.color;ctx.lineWidth=4;if(m.type==='rect'){ctx.strokeRect(m.x,m.y,m.w,m.h);}else if(m.type==='arrow'){ctx.beginPath();ctx.moveTo(m.x,m.y);ctx.lineTo(m.x2,m.y2);ctx.stroke();var a=Math.atan2(m.y2-m.y,m.x2-m.x);ctx.beginPath();ctx.moveTo(m.x2,m.y2);ctx.lineTo(m.x2-14*Math.cos(a-.5),m.y2-14*Math.sin(a-.5));ctx.lineTo(m.x2-14*Math.cos(a+.5),m.y2-14*Math.sin(a+.5));ctx.closePath();ctx.fill();}else if(m.type==='text'){ctx.font='bold 16px sans-serif';ctx.fillText(m.text,m.x,m.y);}});marksEl.textContent=String(marks.length);}
    function pos(e){var r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};}
    canvas.addEventListener('pointerdown',function(e){var p=pos(e);if(tool==='text'){var input=document.getElementById('fb-shot-text');var text=(input.value||'文字标注').trim().slice(0,24);marks.push({type:'text',x:p.x,y:p.y,color:color,text:text});render();statusEl.textContent='已添加文字标注：'+text;announce('已添加文字标注');return;}drawing={type:tool,x:p.x,y:p.y,x2:p.x,y2:p.y,color:color,startX:p.x,startY:p.y};});
    canvas.addEventListener('pointermove',function(e){if(!drawing)return;var p=pos(e);drawing.x2=p.x;drawing.y2=p.y;});
    canvas.addEventListener('pointerup',function(e){if(!drawing)return;var p=pos(e);var d=drawing;drawing=null;if(d.type==='rect'){var x=Math.min(d.x,d.x2),y=Math.min(d.y,d.y2),w=Math.abs(d.x2-d.x),h=Math.abs(d.y2-d.y);if(w<4||h<4){statusEl.textContent='矩形太小，未添加；请拖大一些。';return;}marks.push({type:'rect',x:x,y:y,w:w,h:h,color:d.color});}else{marks.push({type:'arrow',x:d.x,y:d.y,x2:d.x2,y2:d.y2,color:d.color});}render();statusEl.textContent='已添加标注（共 '+marks.length+' 个）；可撤销/清空或继续画。';announce('已添加标注，共 '+marks.length+' 个');});
    document.getElementById('fb-shot-undo').addEventListener('click',function(){if(marks.length){marks.pop();render();statusEl.textContent='已撤销最近一个标注（剩 '+marks.length+' 个）。';announce('已撤销最近标注');}else statusEl.textContent='没有可撤销的标注。';});
    document.getElementById('fb-shot-clear').addEventListener('click',function(){marks=[];render();statusEl.textContent='已清空标注；原图不受影响。';announce('已清空全部标注');});
    var tools=[['fb-shot-tool-rect','rect'],['fb-shot-tool-arrow','arrow'],['fb-shot-tool-text','text']];tools.forEach(function(t){document.getElementById(t[0]).addEventListener('click',function(){tool=t[1];tools.forEach(function(x){document.getElementById(x[0]).setAttribute('aria-pressed',String(x[0]===t[0]));});statusEl.textContent='当前工具：'+(tool==='rect'?'矩形':tool==='arrow'?'箭头':'文字')+'。';});});
    document.querySelectorAll('.fb-swatch').forEach(function(b){b.addEventListener('click',function(){color=b.getAttribute('data-color');document.querySelectorAll('.fb-swatch').forEach(function(x){x.setAttribute('aria-pressed',String(x===b));});announce('已选择标注颜色');});});
    function addFile(name){if(count>=5){statusEl.textContent='最多添加 5 个附件；请先移除不需要的文件。';return;}count+=1;countEl.textContent=count+' / 5 个附件';var row=document.createElement('div');row.className='fb-attachment';var span=document.createElement('span');span.textContent='📎 '+name+' '+(name.indexOf('标注图')>=0?'（含 '+marks.length+' 个标记）':'（合成）');var rm=document.createElement('button');rm.type='button';rm.className='fb-btn is-quiet';rm.textContent='移除';rm.setAttribute('aria-label','移除附件 '+name);rm.addEventListener('click',function(){row.remove();count-=1;countEl.textContent=count+' / 5 个附件';announce('已移除附件 '+name);});row.appendChild(span);row.appendChild(rm);list.appendChild(row);}
    document.getElementById('fb-shot-add').addEventListener('click',function(){addFile('原图（合成）.png');addFile('标注图（合成）.png');statusEl.textContent='已加入附件：原图 + 标注图（共 '+count+' / 5）。原图始终保留，便于处理人分辨哪些是后来标注。';announce('已加入原图与标注图两份附件');});
    document.getElementById('fb-shot-add-file').addEventListener('click',function(){addFile('需求说明.pdf');statusEl.textContent='已选择示例文件（本地路径演示，不上传）。';});
    document.getElementById('fb-shot-upload').addEventListener('click',function(){if(!count){statusEl.textContent='请先加入至少一个附件再上传。';return;}statusEl.textContent='上传中 40%…（本地模拟）';setTimeout(function(){statusEl.textContent='上传完成（本地模拟）：'+count+' 个附件已就绪；上传中提交按钮应禁用。';announce('附件上传完成');},500);});
    document.getElementById('fb-shot-fail').addEventListener('click',function(){statusEl.textContent='上传失败（模拟网络中断）：附件保留在列表，可重试；主单若已提交不会回滚，只提示附件绑定失败。';statusEl.className='fb-status is-error';announce('上传失败，可重试');});
    render();
  })();`
  return shell({ viewport, templateId: 'feedback-screenshot-attachments', title: '截图标注与附件', eyebrow: '用户反馈与闭环 · Screenshot & attachments', lead: '矩形/箭头/文字 + 4 色 + 撤销/清空；原图与标注图双保留；上传状态/失败/上限与隐私提示。', body, script })
}

function myFeedbackTemplate(viewport) {
  const body = `<section class="fb-card" aria-label="我的反馈与详情时间线"><div class="fb-stack">
    <div class="fb-between"><div><h2>我的反馈</h2><p class="fb-muted">只看你本人提交的反馈（数据由后端按当前身份收敛，前端不传用户名）。点“查看”看处理说明与时间线；支持通知深链定位。</p></div><button type="button" class="fb-btn" id="fb-my-new">＋ 提交反馈</button></div>
    <div class="fb-row"><div class="fb-tabs" role="tablist" aria-label="反馈类型"><button type="button" class="fb-tab" role="tab" aria-selected="true" data-my-type="all">全部</button><button type="button" class="fb-tab" role="tab" aria-selected="false" data-my-type="bug">我的故障</button><button type="button" class="fb-tab" role="tab" aria-selected="false" data-my-type="feature">我的需求</button></div><label class="fb-sr" for="fb-my-status-filter">状态筛选</label><select class="fb-select" id="fb-my-status-filter" style="width:auto"><option value="">全部状态</option><option value="open">待处理/待评估</option><option value="processing">处理中/评估中</option><option value="fixed">已修复/已上线</option><option value="dropped">不处理/不采纳</option></select><label class="fb-sr" for="fb-my-search">搜索</label><input class="fb-input" id="fb-my-search" type="search" placeholder="搜索描述 / 页面" style="width:200px"></div>
    <div class="fb-row"><button type="button" class="fb-btn" id="fb-my-focus">模拟通知深链 ?focus=FB-2026-0042</button><button type="button" class="fb-btn is-quiet" id="fb-my-empty-toggle">切换空态</button><button type="button" class="fb-btn is-quiet" id="fb-my-error-toggle">切换加载失败</button></div>
    <div class="fb-banner" id="fb-my-focus-note" hidden role="status">来自修复通知：已为你定位并高亮反馈 <span class="fb-mono">FB-2026-0042</span>。深链只携带单号，不携带 token/敏感内容。</div>
    <div id="fb-my-error" class="fb-banner is-danger" role="alert" hidden>加载我的反馈失败（模拟网络错误）：不是“没有反馈”。请检查网络后重试；你已填写的内容不会丢失。<button type="button" class="fb-btn is-quiet" id="fb-my-retry">重试</button></div>
    <div id="fb-my-empty" class="fb-note" hidden><strong>还没有提交过反馈。</strong><br>点右下角反馈按钮或上方“提交反馈”即可开始；提交后可以在这里看处理进度。</div>
    <div class="fb-split" id="fb-my-main"><div><ul class="fb-list" id="fb-my-list"></ul><p class="fb-muted" id="fb-my-more">已显示全部 3 条（演示）；真实列表分页/加载更多会说明“还有 N 条”。</p></div>
      <aside class="fb-card" id="fb-my-detail" aria-live="polite" hidden><div class="fb-stack"><div class="fb-between"><h3 id="fb-my-detail-title">反馈详情</h3><button type="button" class="fb-btn is-quiet" id="fb-my-detail-close">关闭</button></div><div class="fb-row" id="fb-my-detail-tags"></div><p class="fb-muted" id="fb-my-detail-meta"></p><div class="fb-note" id="fb-my-detail-note"></div><div><h3>时间线</h3><ol class="fb-timeline" id="fb-my-timeline"></ol></div><p class="fb-muted">用户只读：不能修改状态；由处理人推进并在非 open 状态变化时通知你。缺失字段显示“—”，不编造。</p></div></aside></div>
    <p class="fb-status" id="fb-my-status" role="status" aria-live="polite">显示 3 条本人反馈（合成演示数据）。</p>
  </div></section>`
  const script = `(function(){
    var items=[
      {id:'FB-2026-0042',type:'bug',status:'fixed',occurrences:3,page:'活动排期列表 · /activities/list',created:'2026-12-15 09:12',note:'已修复：导出接口分页参数错误，今日已发布热修复。可回来确认是否恢复。',timeline:['12-15 09:12 提交反馈','12-15 09:12 已合并到同类问题（共 3 人遇到）','12-15 10:20 处理人开始处理：导出接口分页参数错误','12-16 08:40 标记为「已修复」并通知你']},
      {id:'FB-2026-0043',type:'feature',status:'processing',occurrences:1,page:'活动排期列表 · /activities/list',created:'2026-12-16 10:05',note:'评估中：我们会按客户分组折叠，已纳入下个迭代候选，尚未承诺排期。',timeline:['12-16 10:05 提交需求（影响范围：我们店/团队）','12-16 11:30 处理人开始评估：已关联 2 个相似需求']},
      {id:'FB-2026-0044',type:'feature',status:'dropped',occurrences:1,page:'活动排期列表 · /activities/list',created:'2026-12-16 11:10',note:'不采纳：与当前权限模型冲突；可通过“按客户筛选 + 保存视图”替代。如仍需要可重新打开。',timeline:['12-16 11:10 提交需求（影响范围：只有我）','12-16 15:00 标记为「不采纳」并说明原因','12-16 15:00 通知你']},
      {id:'FB-2026-0045',type:'bug',status:'open',occurrences:2,page:'活动详情 · /activities/42',created:'2026-12-16 16:20',note:'',timeline:['12-16 16:20 提交故障（自动附带最近接口 HTTP 500）','12-16 16:20 已合并到同类问题（共 2 次反馈）','等待处理人查看']}
    ];
    var labels={bug:{open:'待处理',processing:'处理中',fixed:'已修复',dropped:'不处理'},feature:{open:'待评估',processing:'评估中',fixed:'已上线',dropped:'不采纳'}};
    var typeFilter='all',statusFilter='',keyword='',empty=false,error=false,selectedId=null;
    var list=document.getElementById('fb-my-list'),detail=document.getElementById('fb-my-detail'),statusEl=document.getElementById('fb-my-status'),errorEl=document.getElementById('fb-my-error'),emptyEl=document.getElementById('fb-my-empty'),more=document.getElementById('fb-my-more');
    function topTag(it){var tag=document.createElement('div');tag.className='fb-row';var type=document.createElement('span');type.className='fb-pill '+(it.type==='bug'?'is-danger':'is-accent');type.textContent=it.type==='bug'?'故障':'需求';var st=document.createElement('span');st.className='fb-pill '+(it.status==='fixed'?'is-ok':it.status==='processing'?'is-warn':it.status==='dropped'?'':'is-danger');st.textContent=labels[it.type][it.status];tag.appendChild(type);tag.appendChild(st);if(it.occurrences>1){var oc=document.createElement('span');oc.className='fb-pill';oc.textContent='合并 '+it.occurrences+' 次';tag.appendChild(oc);}return tag;}
    function render(){errorEl.hidden=!error;emptyEl.hidden=!(empty&&!error);list.innerHTML='';if(error){statusEl.textContent='加载失败：显示错误与重试，不显示空列表。';more.hidden=true;return;}var visible=items.filter(function(it){return (typeFilter==='all'||it.type===typeFilter)&&(!statusFilter||it.status===statusFilter)&&(!keyword||(it.id+' '+it.page+' '+it.note).toLowerCase().indexOf(keyword)>=0);});if(empty){more.hidden=true;statusEl.textContent='空态：还没有提交过反馈（引导下一步）。';return;}more.hidden=false;if(visible.length===0){var li=document.createElement('li');li.className='fb-note';li.textContent='没有符合筛选条件的反馈。可以清空筛选或切换类型查看。';list.appendChild(li);}visible.forEach(function(it){var li=document.createElement('li');li.className='fb-list-item'+(it.id===selectedId?' is-selected':'');var btn=document.createElement('button');btn.type='button';btn.setAttribute('aria-label','查看反馈 '+it.id);var head=document.createElement('div');head.className='fb-between';var id=document.createElement('strong');id.className='fb-mono';id.textContent=it.id;head.appendChild(id);head.appendChild(topTag(it));btn.appendChild(head);var msg=document.createElement('p');msg.style.margin='8px 0 4px';msg.textContent=it.type==='bug'?'导出列表后没有文件下载，页面一直转圈。':'希望活动列表能按客户分组折叠。';btn.appendChild(msg);var meta=document.createElement('span');meta.className='fb-muted';meta.textContent=it.page+' · 提交 '+it.created+' · 处理说明：'+(it.note?it.note.slice(0,24)+'…':'还没有处理说明');btn.appendChild(meta);btn.addEventListener('click',function(){selectedId=it.id;render();openDetail(it);});li.appendChild(btn);list.appendChild(li);});statusEl.textContent='显示 '+visible.length+' 条本人反馈（合成演示数据）；共 '+items.length+' 条。';}
    function openDetail(it){detail.hidden=false;document.getElementById('fb-my-detail-title').textContent='反馈详情 · '+it.id;var tags=document.getElementById('fb-my-detail-tags');tags.innerHTML='';tags.appendChild(topTag(it));document.getElementById('fb-my-detail-meta').textContent='页面：'+it.page+' · 提交：'+it.created+' · 来源：手动';document.getElementById('fb-my-detail-note').innerHTML='<strong>处理说明：</strong>'+(it.note||'还没有处理说明，已进入待办队列。');var tl=document.getElementById('fb-my-timeline');tl.innerHTML='';it.timeline.forEach(function(t,i){var li=document.createElement('li');if(i===it.timeline.length-1)li.className='is-latest';li.textContent=t;tl.appendChild(li);});announce('已打开反馈 '+it.id+' 详情');}
    document.querySelectorAll('[data-my-type]').forEach(function(b){b.addEventListener('click',function(){typeFilter=b.getAttribute('data-my-type');document.querySelectorAll('[data-my-type]').forEach(function(x){x.setAttribute('aria-selected',String(x===b));});render();});});
    document.getElementById('fb-my-status-filter').addEventListener('change',function(e){statusFilter=e.target.value;render();});
    document.getElementById('fb-my-search').addEventListener('input',function(e){keyword=e.target.value.trim().toLowerCase();render();});
    document.getElementById('fb-my-detail-close').addEventListener('click',function(){detail.hidden=true;selectedId=null;render();var first=list.querySelector('button');if(first)first.focus();});
    document.getElementById('fb-my-new').addEventListener('click',function(){announce('演示：将打开反馈入口/表单；见 user-feedback-entry 与 user-feedback-bug-form。');statusEl.textContent='已准备打开提交入口（演示）；当前查看我的反馈状态保持。';});
    document.getElementById('fb-my-empty-toggle').addEventListener('click',function(){empty=!empty;render();announce(empty?'已切换为空态演示':'已退出空态演示');});
    document.getElementById('fb-my-error-toggle').addEventListener('click',function(){error=!error;render();announce(error?'已模拟加载失败：不是空列表':'已恢复列表');});
    document.getElementById('fb-my-retry').addEventListener('click',function(){error=false;render();announce('重试成功，列表已加载（演示）');});
    document.getElementById('fb-my-focus').addEventListener('click',function(){empty=false;error=false;selectedId='FB-2026-0042';typeFilter='all';statusFilter='';document.querySelectorAll('[data-my-type]').forEach(function(x){x.setAttribute('aria-selected',String(x.getAttribute('data-my-type')==='all'));});document.getElementById('fb-my-status-filter').value='';render();openDetail(items[0]);var note=document.getElementById('fb-my-focus-note');note.hidden=false;announce('来自修复通知：已定位并高亮 FB-2026-0042');});
    render();
  })();`
  return shell({ viewport, templateId: 'feedback-my-feedback', title: '我的反馈与详情时间线', eyebrow: '用户反馈与闭环 · My feedback', lead: '只看本人反馈：类型/状态筛选、搜索、状态按类型文案、处理说明与时间线；通知深链 focus 定位并高亮。', body, script })
}

function adminTriageTemplate(viewport) {
  const body = `<section class="fb-card" aria-label="反馈处理台"><div class="fb-stack">
    <div class="fb-between"><div><h2>反馈处理台</h2><p class="fb-muted">双重工单视图：故障工单（待处理/处理中/已修复/不处理）与需求池（待评估/评估中/已上线/不采纳）；同一条反复出现累计频次，越多越应先看。</p></div><div class="fb-row"><button type="button" class="fb-btn" id="fb-adm-scan" hidden>立即巡检（管理员）</button><button type="button" class="fb-btn" id="fb-admin-readonly-toggle">切换只读视角</button><button type="button" class="fb-btn is-quiet" id="fb-adm-refresh">刷新</button></div></div>
    <div class="fb-row"><div class="fb-tabs" role="tablist" aria-label="工单类型"><button type="button" class="fb-tab" role="tab" aria-selected="true" data-adm-type="bug">故障工单 <b>2</b> · 待处理 1</button><button type="button" class="fb-tab" role="tab" aria-selected="false" data-adm-type="feature">需求池 <b>1</b> · 待评估 0</button></div><span class="fb-pill">共 3 条（合成演示）</span></div>
    <div class="fb-row"><label class="fb-sr" for="fb-adm-status">状态筛选</label><select class="fb-select" id="fb-adm-status" style="width:auto"><option value="">全部状态</option><option value="open">待处理/待评估</option><option value="processing">处理中/评估中</option><option value="fixed">已修复/已上线</option><option value="dropped">不处理/不采纳</option></select><label class="fb-sr" for="fb-adm-search">关键词搜索</label><input class="fb-input" id="fb-adm-search" type="search" placeholder="搜索描述 / 页面（不搜完整上下文）" style="width:260px"><span class="fb-muted">关键词只匹配 message/page_title/page_path，不搜 detail 避免追踪号噪声。</span></div>
    <div class="fb-banner" id="fb-adm-conflict" hidden role="alert"><strong>保存冲突（409 FB-1409）：</strong>这条反馈已被其他处理人更新；已加载最新版本，请确认后再操作。 <button type="button" class="fb-btn is-quiet" id="fb-adm-reload">载入最新</button></div>
    <div class="fb-table-wrap"><table class="fb-table" aria-label="反馈列表"><thead><tr><th>摘要 / 页面</th><th>标签</th><th>状态</th><th>提报人</th><th>最近出现</th><th>操作</th></tr></thead><tbody id="fb-adm-rows"></tbody></table></div>
    <div class="fb-split"><section class="fb-card" id="fb-adm-detail" aria-live="polite" hidden><div class="fb-stack"><div class="fb-between"><h3 id="fb-adm-detail-title">反馈详情</h3><button type="button" class="fb-btn is-quiet" id="fb-adm-close">关闭</button></div><div class="fb-row" id="fb-adm-tags"></div><dl class="fb-kv" id="fb-adm-kv"></dl><div class="fb-note"><strong>用户描述：</strong><span id="fb-adm-message"></span></div><div><div class="fb-between"><strong>完整反馈文本 / 现场信息</strong><button type="button" class="fb-btn is-quiet" id="fb-adm-copy">复制全部</button></div><pre class="fb-note fb-mono" id="fb-adm-context" style="white-space:pre-wrap;max-height:180px;overflow:auto"></pre></div><div><h3>事件时间线</h3><ol class="fb-timeline" id="fb-adm-timeline"></ol></div>
      <div id="fb-adm-readonly-note" class="fb-note" hidden><strong>只读权限：</strong>你可以查看反馈与上下文，但推进状态需要 <span class="fb-mono">feedback:manage</span> 权限。请联系管理员或相应处理人；这不是系统故障。</div>
      <div id="fb-adm-process" class="fb-stack"><hr class="fb-divider"><h3>处理</h3><div class="fb-field"><label for="fb-adm-note">处理说明（会随状态通知提报人）<span class="fb-optional">（可选，建议填写）</span></label><textarea class="fb-textarea" id="fb-adm-note" rows="3" maxlength="2000" placeholder="例：已确认导出接口分页参数错误，预计今天热修复。"></textarea></div><div class="fb-row" id="fb-adm-actions"></div><p class="fb-muted">只展示合法下一状态；标记终态/不采纳会通知提报人，当前为本地演示需确认。</p></div>
      </div></section></div>
    <p class="fb-status" id="fb-adm-status" role="status" aria-live="polite">当前视角：处理人（可推进状态）；只读账号可切换查看解释。</p>
  </div></section>`
  const script = `(function(){
    var labels={bug:{open:'待处理',processing:'处理中',fixed:'已修复',dropped:'不处理'},feature:{open:'待评估',processing:'评估中',fixed:'已上线',dropped:'不采纳'}};
    var next={open:['processing','fixed','dropped'],processing:['fixed','dropped','open'],fixed:['open','processing'],dropped:['open','processing']};
    var items=[{id:'FB-2026-0042',type:'bug',status:'open',occurrences:3,message:'导出列表后没有文件下载，页面一直转圈。',page:'活动排期列表 · /activities/list',api:'GET /api/activities/export → HTTP 500 · trace 3f2a9c81',source:'手动',reporter:'林**（运营）',handler:'—',last:'2026-12-16 09:40',detail:'页面 /activities/list · 视口 1440×900 · 最近接口 GET /api/activities → HTTP 500 · 最近操作：打开活动列表 › 点击导出 · 点选元素：列表 › 导出按钮（button）',timeline:['12-16 09:12 用户提交故障（自动带页面/接口/HTTP 500）','12-16 09:14 同指纹合并，occurrences=3，刷新最近出现','等待处理人查看']},{id:'FB-2026-0046',type:'bug',status:'processing',occurrences:1,message:'客户详情页保存后弹出“无权限”，但实际保存成功。',page:'客户详情 · /customers/18',api:'PUT /api/customers/18 → HTTP 403 · trace 81ac20',source:'自动监察',reporter:'自动监察',handler:'张工',last:'2026-12-16 11:20',detail:'自动监察规则 http_403：近 2h 出现 3 次 · 页面 /customers/18 · 最近操作：编辑客户 › 点击保存',timeline:['12-16 10:50 自动监察新建故障（js_error/http_403 规则）','12-16 11:20 张工开始处理，并写入处理说明']},{id:'FB-2026-0043',type:'feature',status:'open',occurrences:1,message:'希望活动列表能按客户分组折叠。',page:'活动排期列表 · /activities/list',api:'—',source:'手动',reporter:'陈**（销售）',handler:'—',last:'2026-12-16 10:05',detail:'影响范围：我们店/团队 · 现在逐个复制到表格，一次约 20 分钟 · 期望每周省 1 小时',timeline:['12-16 10:05 提交需求（影响范围：team）','等待处理人评估']}];
    var type='bug',statusFilter='',keyword='',selected=null,readonly=false;
    var rows=document.getElementById('fb-adm-rows'),detail=document.getElementById('fb-adm-detail'),statusEl=document.getElementById('fb-adm-status'),conflict=document.getElementById('fb-adm-conflict'),readonlyNote=document.getElementById('fb-adm-readonly-note'),process=document.getElementById('fb-adm-process');
    function rowTags(it){var div=document.createElement('div');div.className='fb-row';var t=document.createElement('span');t.className='fb-pill '+(it.type==='bug'?'is-danger':'is-accent');t.textContent=it.type==='bug'?'故障':'需求';div.appendChild(t);if(it.occurrences>1){var o=document.createElement('span');o.className='fb-pill is-warn';o.textContent='×'+it.occurrences;div.appendChild(o);}if(it.source==='自动监察'){var p=document.createElement('span');p.className='fb-pill';p.textContent='自动监察';div.appendChild(p);}return div;}
    function render(){rows.innerHTML='';var vis=items.filter(function(it){return it.type===type&&(!statusFilter||it.status===statusFilter)&&(!keyword||(it.message+' '+it.page+' '+it.page).toLowerCase().indexOf(keyword)>=0);});if(!vis.length){var tr=document.createElement('tr');var td=document.createElement('td');td.colSpan=6;td.textContent='没有符合筛选条件的反馈（空态，不是加载失败）。';tr.appendChild(td);rows.appendChild(tr);}vis.forEach(function(it){var tr=document.createElement('tr');var td1=document.createElement('td');var strong=document.createElement('div');strong.style.fontWeight='650';strong.textContent=it.message;var sub=document.createElement('div');sub.className='fb-muted';sub.textContent=it.page+' · '+it.api;td1.appendChild(strong);td1.appendChild(sub);tr.appendChild(td1);var td2=document.createElement('td');td2.appendChild(rowTags(it));tr.appendChild(td2);var td3=document.createElement('td');var st=document.createElement('span');st.className='fb-pill '+(it.status==='fixed'?'is-ok':it.status==='processing'?'is-warn':it.status==='dropped'?'':'is-danger');st.textContent=labels[it.type][it.status];td3.appendChild(st);tr.appendChild(td3);var td4=document.createElement('td');td4.textContent=it.reporter;tr.appendChild(td4);var td5=document.createElement('td');td5.textContent=it.last;tr.appendChild(td5);var td6=document.createElement('td');var b=document.createElement('button');b.type='button';b.className='fb-btn';b.textContent='详情';b.setAttribute('aria-label','查看反馈 '+it.id+' 详情');b.addEventListener('click',function(){selected=it;openDetail();});td6.appendChild(b);tr.appendChild(td6);rows.appendChild(tr);});}
    function openDetail(){if(!selected)return;detail.hidden=false;document.getElementById('fb-adm-detail-title').textContent='反馈详情 · '+selected.id;var tags=document.getElementById('fb-adm-tags');tags.innerHTML='';tags.appendChild(rowTags(selected));var kv=document.getElementById('fb-adm-kv');kv.innerHTML='<dt>状态</dt><dd>'+labels[selected.type][selected.status]+'</dd><dt>页面</dt><dd>'+selected.page+'</dd><dt>接口</dt><dd>'+selected.api+'</dd><dt>提报人 / 来源</dt><dd>'+selected.reporter+' · '+selected.source+'</dd><dt>处理人</dt><dd>'+selected.handler+'</dd><dt>最近出现</dt><dd>'+selected.last+'</dd>';document.getElementById('fb-adm-message').textContent=selected.message;document.getElementById('fb-adm-context').textContent=selected.detail;var tl=document.getElementById('fb-adm-timeline');tl.innerHTML='';selected.timeline.forEach(function(t,i){var li=document.createElement('li');if(i===selected.timeline.length-1)li.className='is-latest';li.textContent=t;tl.appendChild(li);});readonlyNote.hidden=!readonly;process.hidden=readonly;var actions=document.getElementById('fb-adm-actions');actions.innerHTML='';if(!readonly){next[selected.status].forEach(function(st){var b=document.createElement('button');b.type='button';b.className='fb-btn'+(st==='fixed'?' is-primary':'')+(st==='dropped'?' is-danger':'');b.textContent='标记为「'+labels[selected.type][st]+'」';b.addEventListener('click',function(){advance(st);});actions.appendChild(b);});}document.getElementById('fb-adm-note').value=selected.status==='processing'&&selected.handler==='张工'?'已确认权限拦截误报，正在和后端核对保存接口。':'';statusEl.textContent='已打开 '+selected.id+' 详情'+(readonly?'（只读视角）':'')+'；仅显示合法下一状态。';}
    function advance(target){if(!selected||readonly)return;if(target==='dropped'||target==='fixed'){if(target==='dropped'&&!window.confirm('标记为不处理/不采纳会通知提报人，确认继续？（演示确认）'))return;}selected.status=target;selected.handler=selected.handler==='—'?'当前处理人':selected.handler;selected.timeline.push('刚刚 当前处理人标记为「'+labels[selected.type][target]+'」'+(target==='fixed'?'并通知提报人（通知失败不回滚状态）':target==='dropped'?'并说明原因、通知提报人':'并写入事件时间线'));if(target==='dropped'||target==='fixed')selected.timeline.push(target==='fixed'?'写入 handled_at；可在“我的反馈”验证是否修好/重开':'写入 handled_at；可在“我的反馈”查看处理说明');render();openDetail();statusEl.textContent='已更新为「'+labels[selected.type][target]+'」（本地演示）；列表已刷新，通知独立发送失败不影响状态。';announce('状态已更新为'+labels[selected.type][target]);}
    document.querySelectorAll('[data-adm-type]').forEach(function(b){b.addEventListener('click',function(){type=b.getAttribute('data-adm-type');document.querySelectorAll('[data-adm-type]').forEach(function(x){x.setAttribute('aria-selected',String(x===b));});selected=null;detail.hidden=true;render();announce('已切换到'+(type==='bug'?'故障工单':'需求池'));});});
    document.getElementById('fb-adm-status').addEventListener('change',function(e){statusFilter=e.target.value;render();});
    document.getElementById('fb-adm-search').addEventListener('input',function(e){keyword=e.target.value.trim().toLowerCase();render();});
    document.getElementById('fb-adm-close').addEventListener('click',function(){detail.hidden=true;selected=null;render();});
    document.getElementById('fb-adm-actions').addEventListener('click',function(){});
    document.getElementById('fb-admin-readonly-toggle').addEventListener('click',function(){readonly=!readonly;if(selected)openDetail();statusEl.textContent=readonly?'当前视角：只读账号（可看，不可推进状态）—— 推进状态需要 feedback:manage 权限。':'当前视角：处理人（可推进状态）；所有操作写入事件时间线（演示）。';announce(statusEl.textContent);});
    document.getElementById('fb-adm-conflict').addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#fb-adm-reload')){conflict.hidden=true;announce('已载入最新版本；未覆盖他人更新');statusEl.textContent='已重新载入最新版本（演示）；请确认后再操作。';}});
    document.getElementById('fb-adm-refresh').addEventListener('click',function(){conflict.hidden=false;announce('检测到版本冲突：409 FB-1409');statusEl.textContent='模拟版本冲突：409 FB-1409；打开抽屉不会覆盖，需确认。';});
    document.getElementById('fb-adm-scan').addEventListener('click',function(){if(window.confirm('立即巡检会按探针规则尝试建单/合并，确认执行？（管理员，仅本地演示不触发真实任务）')){statusEl.textContent='立即巡检完成（本地模拟）：5 条规则扫描，0 个新建，0 个合并；心跳已记录 2026-12-16 09:20。';announce('本地模拟巡检完成');}});
    document.getElementById('fb-adm-copy').addEventListener('click',function(){if(!selected)return;var text=selected.id+'\\n'+selected.message+'\\n'+selected.detail;if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){announce('已复制完整反馈');},function(){announce('复制不可用，请手动选择文本');});}else{announce('复制不可用，请手动选择文本');}statusEl.textContent='已准备复制完整反馈 / 现场信息。';});
    document.getElementById('fb-adm-scan').hidden=false;
    render();
  })();`
  return shell({ viewport, templateId: 'feedback-admin-triage', title: '反馈处理台与详情抽屉', eyebrow: '用户反馈与闭环 · Triage console', lead: '故障/需求双 Tab + 待办计数；筛选/列表→详情抽屉；只显示合法状态动作，只读账号有权限解释，409 冲突可重载。', body, script })
}

const BUILDERS = {
  'feedback-entry': entryTemplate,
  'feedback-bug-form': bugFormTemplate,
  'feedback-feature-form': featureFormTemplate,
  'feedback-context-evidence': contextEvidenceTemplate,
  'feedback-screenshot-attachments': screenshotTemplate,
  'feedback-my-feedback': myFeedbackTemplate,
  'feedback-admin-triage': adminTriageTemplate,
}

export function createUserFeedbackScaffold(templateId, viewport = 'desktop') {
  const builder = BUILDERS[templateId]
  if (builder === undefined) {
    const planned = templateId ? null : null
    return { ok: false, error: '当前 v2.46.0（P0）未提供此用户反馈模板：' + String(templateId ?? ''), available: Object.keys(BUILDERS), plannedInfo: 'P1 的 AI 草稿/语音、结果评价、洞察与自动监察、修复回访；P2 的公共反馈板将在后续阶段提供。' }
  }
  const vp = typeof viewport === 'string' ? viewport.trim().toLowerCase() : 'desktop'
  if (!FEEDBACK_VIEWPORTS.includes(vp)) return { ok: false, error: '未知视口：' + String(viewport ?? '') + '（可选 desktop / mobile）', available: FEEDBACK_VIEWPORTS }
  const meta = {
    'feedback-entry': { patternId: 'feedback-entry', name: '全局反馈入口与菜单' },
    'feedback-bug-form': { patternId: 'feedback-bug-form', name: '故障提报表单' },
    'feedback-feature-form': { patternId: 'feedback-feature-form', name: '需求提报表单' },
    'feedback-context-evidence': { patternId: 'feedback-context-evidence', name: '页面确认与点选定位' },
    'feedback-screenshot-attachments': { patternId: 'feedback-screenshot-attachments', name: '截图标注与附件' },
    'feedback-my-feedback': { patternId: 'feedback-my-feedback', name: '我的反馈与详情时间线' },
    'feedback-admin-triage': { patternId: 'feedback-admin-triage', name: '反馈处理台与详情抽屉' },
  }[templateId]
  const html = builder(vp)
  return {
    ok: true, kind: 'user-feedback-scaffold', templateId, patternId: meta.patternId, name: meta.name, viewport: vp,
    viewportLabel: vp === 'desktop' ? 'Desktop' : 'Mobile', filename: 'user-feedback-' + templateId.replace(/^feedback-/, '') + '-' + vp + '.html', title: meta.name + ' · ' + (vp === 'desktop' ? 'Desktop' : 'Mobile'),
    bytes: Buffer.byteLength(html, 'utf8'), html,
    features: ['原创自包含 HTML/CSS/JS · 本地合成交互（无网络/真实后端/真实模型/真实个人信息）', '只吸收契约与不变量；模板独立原创，不复制 RFID / activity-schedule 源码或组件', '覆盖反馈入口、最少必填表单、页面确认/点选/上下文隐私、截图标注、我的反馈/深链、管理处理台/状态与权限', 'WCAG 2.2 AA 基线：真实 label/按钮/焦点可见/Esc 归还/错误文本/role=status/light-dark/reduced-motion'],
    notice: 'Design Hub 原创用户反馈与闭环原型（本地演示）；不连接真实后端/模型、不发送网络请求、不处理真实个人信息。只吸收契约与不变量，模板独立原创。AI 草稿与语音（仅反馈采集入口）属 P1；通用语音交互设计另行独立立项；P2 公共反馈板保留在后续阶段。',
    next: [{ tool: 'design_user_feedback', args: { action: 'audit', templateId, viewport: vp } }, { tool: 'design_user_feedback', args: { action: 'verify', templateId, viewport: vp, save: false } }, { tool: 'design_prototype', args: { action: 'apply', title: meta.name, html: '<返回的 html>' } }],
  }
}
