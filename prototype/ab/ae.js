
/* ══════════════════════════════════════════════════════════════════
   AUTOMATION EDITOR · inside CogentIQ
   Opened from the Automations page. "Edit as new version" there asks for
   name, description and a version tag, then lands here in edit mode with
   that automation's steps on the canvas. Test, and once it passes the
   button turns into Publish. Publishing makes the new version live and,
   if any assistant uses this automation as a tool, offers to update them.
   "Open in builder" lands here view-only (Figma · After publishing).
   ══════════════════════════════════════════════════════════════════ */
const inShell = window.parent !== window;
const goPage = url => { if (inShell) parent.postMessage({ cqNav: url }, '*'); };
const share = obj => { if (inShell) parent.postMessage({ cqShare: obj }, '*'); };
const TODAY = 'Nov 18, 2026';
const AUTO = { i: -1, name: '', desc: '', versions: [], live: '', draft: null, usedBy: [], by: '' };
let aeMode = 'view';            /* view | edit */
let aeTest = 'idle';            /* idle | testing | passed */
let aeModalFor = 'new';         /* new | details */
let aeLoadedAt = 0;
let aeFlow = 'full';
const aeMotion = () => ['easy', 'draft', 'panel'].includes(aeFlow);
const vN = t => +(String(t).match(/^v(\d+)/) || [0, 0])[1];
const aeNextTag = tags => 'v' + (Math.max(0, ...tags.map(vN)) + 1);

/* the shell needs this to know the page has drawn */
document.querySelector('#frame').insertAdjacentHTML('afterbegin', '<span aria-label="Platform" hidden></span>');

/* ── chrome: chip, actions, view-only banner ─────────────────────── */
const aeTitle = $('.trail-cur');
const aeTitleText = aeTitle.firstChild;
$('.crumbs').insertAdjacentHTML('beforeend', `
  <div class="ae-verwrap">
    <button class="ae-ver" id="aeVer" aria-haspopup="true"></button>
    <div class="ae-vmenu" id="aeVMenu"></div>
  </div>`);
$('.nav-actions').insertAdjacentHTML('beforeend', `<span id="aeActs" style="display:flex;gap:8px"></span>`);
$('#canvas').insertAdjacentHTML('beforeend', `
  <div class="ae-vo" id="aeVo"><span>View-only mode. Click edit to make changes</span>
    <button class="btn btn-primary" id="aeVoEdit">${ico('edit', 14)}Edit</button></div>`);
aeTitle.style.cursor = 'pointer';
aeTitle.title = 'Edit details';
$('#aeVoEdit').addEventListener('click', () => aeOpenModal('new'));
/* back and the Automations crumb return to the list */
$('.topbar .crumb-back').addEventListener('click', () => goPage('automations.html'));
const crumbSeg = $('.trail-seg.muted'); crumbSeg.style.cursor = 'pointer';
crumbSeg.addEventListener('click', () => goPage('automations.html'));

function aeRender(){
  const editing = aeMode === 'edit';
  frame.classList.toggle('ae-view', !editing);
  aeTitleText.nodeValue = editing ? AUTO.draft.name : AUTO.name;
  const v = $('#aeVer');
  v.classList.toggle('draft', editing);
  v.innerHTML = `<span class="ae-dot"></span><span class="tag">${esc(editing ? AUTO.draft.tag : AUTO.live || 'draft')}</span>` +
    `${editing ? 'Draft' : 'Live'}${ico('chev-down', 13)}`;
  const acts = $('#aeActs');
  if (!editing){ acts.innerHTML = ''; }
  else {
    const main = aeTest === 'testing' ? `<button class="btn btn-primary ae-tb testing" id="aeMain"><span class="mini-spin"></span>Testing…</button>`
               : aeTest === 'passed'  ? `<button class="btn btn-primary ae-tb" id="aeMain">Publish ${esc(AUTO.draft.tag)}</button>`
               :                        `<button class="btn btn-primary ae-tb" id="aeMain">Test</button>`;
    acts.innerHTML = `<button class="btn-tonal ae-tb" id="aeDraftBtn">Save as draft</button>${main}`;
    $('#aeDraftBtn').addEventListener('click', aeSaveDraft);
    $('#aeMain').addEventListener('click', () => aeTest === 'passed' ? aePublishButton() : aeRunTest());
  }
  aeRenderMenu();
}
function aeRenderMenu(){
  const rows = AUTO.versions.slice().reverse().slice(0, 6).map(t => `
    <div class="ae-vrow"><span class="ae-vtg">${esc(t)}</span>
      <span class="ae-vmt">${t === AUTO.live ? 'Live version' : 'Earlier version'}</span>
      ${t === AUTO.live ? '<span class="ae-pill live">Live</span>' : ''}</div>`).join('');
  const more = AUTO.versions.length > 6 ? `<div class="ae-vrow"><span class="ae-vmt">+${AUTO.versions.length - 6} earlier versions</span></div>` : '';
  const draft = AUTO.draft ? `
    <div class="ae-vrow"><span class="ae-vtg">${esc(AUTO.draft.tag)}</span>
      <span class="ae-vmt">Editing · ${esc(memberName(CURRENT_USER))}</span>
      <span class="ae-pill draft">Draft</span></div>` : '';
  $('#aeVMenu').innerHTML = `<div class="ae-vmenu-t">Versions</div>${draft}${rows || '<div class="ae-vrow"><span class="ae-vmt">Not published yet</span></div>'}${more}`;
}
$('#aeVer').addEventListener('click', e => { e.stopPropagation(); $('#aeVMenu').classList.toggle('open'); });
document.addEventListener('click', e => { if (!e.target.closest('.ae-verwrap')) $('#aeVMenu').classList.remove('open'); });
aeTitle.addEventListener('click', () => aeOpenModal(aeMode === 'edit' ? 'details' : 'new'));

/* ── the automation's steps, drawn on the canvas ─────────────────── */
const STEP_LOOK = {
  trigger: ['bolt', '#44aaf3'], schedule: ['history', '#44aaf3'], email: ['doc', '#44aaf3'], webhook: ['api', '#44aaf3'],
  data: ['server', '#35caf0'], sync: ['refresh', '#35caf0'], branch: ['nt-decision', '#dd7c0e'], guard: ['guard', '#9747ff'],
  checkpoint: ['nt-hitl', '#e91e63'], action: ['ext', '#14ae5c'], notify: ['send', '#14ae5c'], doc: ['doc', '#8c8c8c'],
};
const CARD_KIND = { agent: ['Agent', 'agent', 'badge-agent', '#5860ed'], model: ['Model', 'model', 'badge-agent', '#5860ed'], tool: ['Tool', 'tools', 'badge-tool', '#44aaf3'] };
function stepNode(s){
  const n = document.createElement('div');
  const card = CARD_KIND[s.k];
  if (card){
    n.className = 'node node-group';
    n.innerHTML = `<span class="${card[2]}">${ico(card[1], 16, card[3])}${card[0]}</span>
      <div class="card-node"><span class="node-port node-port-in" title="Connect here"></span>
        <div style="display:flex;flex-direction:column;gap:4px"><div class="card-title">${esc(s.l)}</div><div class="card-sub">${esc(s.s || '')}</div></div>
        <span class="node-port node-port-out" title="Click to connect"></span></div>`;
  } else {
    const [ic, col] = STEP_LOOK[s.k] || ['nt-code', '#14ae5c'];
    n.className = 'node';
    n.innerHTML = `<div class="node-start"><span class="node-port node-port-in" title="Connect here"></span>${ico(ic, 16, col)}${esc(s.l)}<span class="ae-pillsub">· ${esc(s.s || '')}</span><span class="node-port node-port-out" title="Click to connect"></span></div>`;
  }
  return n;
}
/* stack everything under Start, centred on it */
function layoutFlow(){
  const start = $('#startNode').parentElement;
  const cx = (parseFloat(start.style.left) || 684) + start.offsetWidth / 2;
  let y = (parseFloat(start.style.top) || 113) + start.offsetHeight + 46;
  [...$('#builtSlot').children].forEach(n => {
    n.style.top = y + 'px';
    n.style.left = Math.round(cx - n.offsetWidth / 2) + 'px';
    y += n.offsetHeight + 46;
  });
  builtCount = $('#builtSlot').children.length;
}
restackBuilt = layoutFlow;
function aeDrawSteps(steps){
  deselectNode();
  [...edges].forEach(removeEdge);
  const seed = $('#cardStatic'); if (seed) seed.parentElement.remove();
  $('#builtSlot').innerHTML = '';
  flowNodes.length = 0;
  flowNodes.push($('#startNode').parentElement);
  (steps || []).forEach(s => { const n = stepNode(s); $('#builtSlot').appendChild(n); flowNodes.push(n); });
  layoutFlow();
  requestAnimationFrame(() => {
    layoutFlow();
    for (let k = 1; k < flowNodes.length; k++) drawEdge(flowNodes[k - 1], flowNodes[k]);
    aeFrame();
  });
}
/* frame the flow: fit a tall one, never zoom past 100% */
function aeFrame(){
  const nodes = $$('.node', stageEl);
  if (!nodes.length) return;
  const bottom = Math.max(...nodes.map(n => (parseFloat(n.style.top) || 0) + n.offsetHeight));
  const room = canvasEl.clientHeight - 90;
  zoomLevel = Math.min(1, Math.max(0.4, room / (bottom - 60)));
  panY = Math.round(-60 * zoomLevel + 40);
  centerContent(false);
  redrawEdges();
}

/* ── load what the Automations page handed over ──────────────────── */
function aeLoad(p){
  if (!p || p.at <= aeLoadedAt) return;
  aeLoadedAt = p.at;
  AUTO.i = p.i; AUTO.by = p.by || '';
  AUTO.versions = (p.versions || []).slice();
  AUTO.live = p.from === 'draft' ? '' : p.from;
  AUTO.usedBy = (p.usedBy || []).map(a => ({ ...a, tags: a.tags.slice() }));
  AUTO.name = p.mode === 'edit' && p.base ? p.base.name : p.name;
  AUTO.desc = p.mode === 'edit' && p.base ? p.base.desc : p.desc;
  aeTest = 'idle';
  if (p.mode === 'edit'){ AUTO.draft = { tag: p.tag, name: p.name, desc: p.desc, note: p.note || '' }; aeMode = 'edit'; }
  else { AUTO.draft = null; aeMode = 'view'; }
  aeDrawSteps(p.steps);
  aeRender();
  if (p.mode === 'edit') toast(ico('edit', 15, '#44aaf3'), `Editing ${p.tag}`, AUTO.live ? `${AUTO.live} stays live until you publish` : 'publish it when the test passes');
}
addEventListener('message', e => {
  const d = e.data || {};
  if (d.cqShared && d.cqShared.lxFlow) { aeFlow = d.cqShared.lxFlow; document.documentElement.classList.toggle('ae-motion', aeMotion()); }
  if (d.cqShared && d.cqShared.auEdit) aeLoad(d.cqShared.auEdit);
  if (d.cqTheme === 'light' || d.cqTheme === 'dark') applyTheme(d.cqTheme);
});
/* the theme belongs to the whole app: follow the shell, and tell it when it flips here */
const curTheme = () => document.documentElement.getAttribute('data-theme') || resolvedTheme();
paintThemeButton = function(){
  const light = curTheme() === 'light';
  $('#themeIcon').setAttribute('href', light ? '#i-moon' : '#i-sun');
  $('#themeBtn').setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
};
$('#themeBtn').addEventListener('click', e => {
  e.stopImmediatePropagation();
  const next = curTheme() === 'light' ? 'dark' : 'light';
  applyTheme(next);
  if (inShell) parent.postMessage({ cqTheme: next }, '*');
}, true);
paintThemeButton();

/* ── details modal: name, description, version tag ───────────────── */
const aeDim = $('#aeDim'), aeModal = $('#aeModal');
const aeTaken = () => AUTO.versions.map(t => t.toLowerCase());
function aeOpenModal(kind){
  aeModalFor = kind;
  const d = kind === 'details' ? AUTO.draft : null;
  $('#aeModalTitle').textContent = kind === 'details' ? 'Version details' : 'Edit as new version';
  $('#aeModalFrom').textContent = AUTO.live ? `from ${AUTO.live}` : '';
  $('#aeName').value = d ? d.name : AUTO.name;
  $('#aeDesc').value = d ? d.desc : AUTO.desc;
  $('#aeTag').value  = d ? d.tag  : aeNextTag(AUTO.versions);
  $('#aeVNote').value = d ? (d.note || '') : '';
  $('#aeGo').textContent = kind === 'details' ? 'Save' : 'Start editing';
  aeValidate();
  aeDim.classList.add('show');
  aeModal.classList.add('show');
  setTimeout(() => { const t = $('#aeTag'); t.focus(); t.select(); }, 180);
}
function aeCloseModal(){
  aeModal.classList.remove('show');
  if (!$('#aeUse').classList.contains('show')) aeDim.classList.remove('show');
}
function aeValidate(){
  const tag = $('#aeTag').value.trim();
  const dup = tag && aeTaken().includes(tag.toLowerCase());
  $('#aeTag').classList.toggle('ae-bad', !!dup);
  const help = $('#aeTagHelp');
  help.classList.toggle('ae-bad', !!dup);
  help.textContent = dup ? `${tag} already exists. Use a new tag.`
                         : `Must be unique.${AUTO.live ? ` Current version: ${AUTO.live}.` : ''}`;
  $('#aeGo').disabled = !($('#aeName').value.trim() && tag && !dup);
}
['aeName', 'aeDesc', 'aeTag'].forEach(id => $('#' + id).addEventListener('input', aeValidate));
$('#aeTag').addEventListener('keydown', e => { if (e.key === 'Enter' && !$('#aeGo').disabled) $('#aeGo').click(); });
$('#aeModalX').addEventListener('click', aeCloseModal);
$('#aeCancel').addEventListener('click', aeCloseModal);
$('#aeGo').addEventListener('click', () => {
  const next = { tag: $('#aeTag').value.trim(), name: $('#aeName').value.trim(), desc: $('#aeDesc').value.trim(), note: $('#aeVNote').value.trim() };
  AUTO.draft = next;
  aeCloseModal();
  if (aeModalFor !== 'details'){ aeMode = 'edit'; aeTest = 'idle'; }
  aeRender();
  toast(ico('edit', 15, '#44aaf3'), aeModalFor === 'details' ? 'Details saved' : `Editing ${next.tag}`,
    aeModalFor === 'details' ? `${next.tag} · ${next.name}` : `${AUTO.live} stays live until you publish`);
});

/* ── edit, then test → publish ───────────────────────────────────── */
const aePulse = pulseSave;
pulseSave = function(){
  aePulse();
  layoutFlow();
  requestAnimationFrame(redrawEdges);
  if (aeMode === 'edit' && aeTest === 'passed'){ aeTest = 'idle'; aeRender(); }
};
function aeSaveDraft(){
  toast(ico('check', 15, '#7cb342'), `Draft ${AUTO.draft.tag} saved`, AUTO.live ? `${AUTO.live} is still live` : 'publish it when you are ready');
}
function aeRunTest(){
  if (aeTest !== 'idle') return;
  aeTest = 'testing';
  aeRender();
  setTimeout(() => {
    aeTest = 'passed';
    aeRender();
    toast(ico('check', 15, '#7cb342'), 'Test passed', `${flowNodes.length} steps ran in 3.8s · ready to publish`);
  }, reduced ? 200 : 1500);
}
function aePublish(){
  const d = AUTO.draft, was = AUTO.name, prev = AUTO.live;
  AUTO.versions.push(d.tag);
  AUTO.name = d.name; AUTO.desc = d.desc;
  AUTO.live = d.tag;
  AUTO.draft = null;
  aeMode = 'view'; aeTest = 'idle';
  aeRender();
  const at = Date.now();
  share({ ['auPub_' + at]: { at, i: AUTO.i, was, name: d.name, desc: d.desc, tag: d.tag, note: d.note || '' } });
  aeCelebrate(d.tag, prev);
}
/* ── publishing feels like something happened ────────────────────── */
const aeWait = ms => new Promise(r => setTimeout(r, reduced ? Math.min(ms, 80) : ms));
let aeBusy = false;
function aePublishButton(){
  if (!aeMotion()) return aePublish();
  const b = $('#aeMain'); if (!b || aeBusy) return;
  aeBusy = true;
  b.style.minWidth = b.offsetWidth + 'px';
  b.classList.add('ae-busy');
  b.innerHTML = '<span class="mini-spin"></span>Publishing…';
  aeWait(750).then(() => {
    b.classList.remove('ae-busy'); b.classList.add('ae-ok');
    b.innerHTML = `<svg class="ae-chk" width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M3.5 8.5l3 3 6-7" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>Published`;
    return aeWait(520);
  }).then(() => { aeBusy = false; aePublish(); });
}
function aeCelebrate(tag, prev){
  if (!aeMotion()) {
    toast(ico('check', 15, '#7cb342'), `${tag} published`, prev ? `replaces ${prev} as the live version` : 'it is now live');
    if (AUTO.usedBy.length && prev) setTimeout(() => aeOpenUsages(prev), reduced ? 0 : 700);
    return;
  }
  /* every step of the flow lights up in order, the version chip bumps */
  flowNodes.forEach((n, i) => {
    const el = n.querySelector('.card-node, .node-start') || n;
    el.style.setProperty('--ae-d', (i * 110) + 'ms');
    el.classList.remove('ae-glow'); void el.offsetWidth; el.classList.add('ae-glow');
    setTimeout(() => el.classList.remove('ae-glow'), 1600 + i * 110);
  });
  const chip = $('#aeVer'); chip.classList.remove('ae-bump'); void chip.offsetWidth; chip.classList.add('ae-bump');
  const mo = $('#aeMoment');
  mo.innerHTML = `<div class="ae-mo__card"><span class="ae-mo__seal">${Array.from({ length: 10 }, (_, i) => `<i style="--a:${i * 36}deg;--d:${(i % 3) * 40}ms"></i>`).join('')}
    <svg viewBox="0 0 64 64" width="60" height="60"><circle class="ring" cx="32" cy="32" r="27"/><path class="tick" d="M20 33.5l8 8 16-18"/></svg></span>
    <span class="ae-mo__t"><b>Published</b><span>${esc(AUTO.name)} <em>${esc(tag)}</em></span></span></div>`;
  mo.classList.remove('is-out'); mo.classList.add('is-on');
  aeWait(1500).then(() => { mo.classList.add('is-out'); return aeWait(320); }).then(() => {
    mo.classList.remove('is-on', 'is-out'); mo.innerHTML = '';
    if (AUTO.usedBy.length && prev) aeNotice(prev);
    else toast(ico('check', 15, '#7cb342'), `${tag} is live`, prev ? `replaces ${prev}` : 'nothing uses it as a tool yet');
  });
}
function aeNotice(prev){
  const el = $('#aeNotice'), n = AUTO.usedBy.length;
  el.innerHTML = `<div class="ae-no__head"><span class="ae-no__ic">${ico('sparkle', 15)}</span><b id="aeNoTitle">Checking where ${esc(AUTO.name)} is used…</b>
      <button class="ae-no__x" id="aeNoX" aria-label="Dismiss">${ico('x', 13)}</button></div>
    <div class="ae-no__scan"><i></i></div>
    <div class="ae-no__chips"><span class="ae-no__chip">${ico('agent', 13)}<b>0</b>assistant${n === 1 ? '' : 's'}</span></div>
    <div class="ae-no__body" id="aeNoBody"></div>`;
  el.classList.remove('is-out', 'is-done'); el.classList.add('is-on');
  const close = () => { el.classList.add('is-out'); setTimeout(() => el.classList.remove('is-on', 'is-out'), reduced ? 0 : 260); };
  $('#aeNoX').onclick = close;
  const chip = el.querySelector('.ae-no__chip'), num = chip.querySelector('b');
  setTimeout(() => { chip.classList.add('is-in'); let k = 0; const step = () => { num.textContent = ++k; if (k < n) setTimeout(step, 200); }; step(); }, reduced ? 0 : 500);
  aeWait(1700).then(() => {
    el.classList.add('is-done');
    $('#aeNoTitle').textContent = `${AUTO.name} has a newer version`;
    $('#aeNoBody').innerHTML = `<p><em>${esc(AUTO.live)}</em> is live. ${n === 1 ? '1 assistant still uses' : n + ' assistants still use'} ${esc(prev)} as a tool. Do you want to update ${n === 1 ? 'it' : 'them'} as well?</p>
      <div class="ae-no__acts"><button class="btn-tonal ae-tb" id="aeNoLater">Not now</button><button class="btn btn-primary ae-tb" id="aeNoGo">Review updates</button></div>`;
    $('#aeNoGo').onclick = () => { close(); setTimeout(() => aeOpenUsages(prev), reduced ? 0 : 200); };
    $('#aeNoLater').onclick = () => { close(); toast(ico('info', 15, '#8c8c8c'), 'No problem', 'you can update them later'); };
  });
}

/* ── assistants that use this automation as a tool ───────────────── */
const aeUse = $('#aeUse');
const AE_GRADS = [AGENT_GRADIENTS[1], AGENT_GRADIENTS[3], AGENT_GRADIENTS[0]];
let aeSel = {};
function aeOpenUsages(prev){
  aeSel = {};
  const list = AUTO.usedBy, n = list.length;
  $('#aeUseBody').innerHTML = `
    <p class="ae-intro">${n === 1 ? '<b>1 assistant</b> is' : `<b>${n} assistants</b> are`} already using
      <b>${esc(AUTO.name)}</b> ${esc(prev)} as a tool. You can update ${n === 1 ? 'it' : 'them'} to ${esc(AUTO.live)} too —
      it's not a mandatory step.</p>
    <div class="ae-warn">${ico('info', 14)}Updating an assistant publishes a new version of that assistant.</div>
    <div class="ae-list">${list.map((a, k) => `
      <div class="ae-row" data-aid="${a.id}">
        <button class="ae-rtop" data-tog="${a.id}">
          <span class="ae-cb">${ico('check', 12)}</span>
          <span class="ae-tile" style="background:linear-gradient(135deg,${AE_GRADS[k % 3][0]},${AE_GRADS[k % 3][1]})">${ico('agenticon-single', 18)}</span>
          <span class="ae-rtx"><span class="ae-rnm" style="display:block">${esc(a.name)} <span class="ae-vtg" style="color:var(--text-tertiary);font-size:11px">${esc(a.ver)}</span></span>
            <span class="ae-rds" style="display:block">${esc(a.sub)}</span></span>
          <span class="ae-rmeta">${esc(prev)}<span class="arrow">→</span>${esc(AUTO.live)}</span>
        </button>
        <div class="ae-rexp" data-exp="${a.id}"></div>
      </div>`).join('')}</div>`;
  $$('[data-tog]', aeUse).forEach(b => b.addEventListener('click', () => aeToggle(b.dataset.tog)));
  aeSync();
  aeDim.classList.add('show');
  aeUse.classList.add('show');
}
function aeToggle(id){
  const s = aeSel[id];
  if (s && (s.state === 'done' || s.state === 'testing')) return;
  const a = AUTO.usedBy.find(x => x.id === id);
  if (s) delete aeSel[id];
  else aeSel[id] = { tag: aeNextTag(a.tags), state: 'idle' };
  aeRenderRow(id);
  aeSync();
  if (aeSel[id]) setTimeout(() => { const i = $(`#aeT_${id}`); if (i){ i.focus(); i.select(); } }, 30);
}
function aeRenderRow(id){
  const row = $(`.ae-row[data-aid="${id}"]`, aeUse), s = aeSel[id], exp = $(`[data-exp="${id}"]`, aeUse);
  const a = AUTO.usedBy.find(x => x.id === id);
  row.classList.toggle('on', !!s);
  row.classList.toggle('done', !!s && s.state === 'done');
  if (!s){ exp.innerHTML = ''; return; }
  if (s.state === 'done'){
    exp.innerHTML = `<span class="ae-done">${ico('check', 14)}Published ${esc(s.tag)} · now on ${esc(AUTO.live)}</span>`;
    return;
  }
  const dup = a.tags.map(t => t.toLowerCase()).includes(s.tag.trim().toLowerCase());
  const btn = s.state === 'testing' ? `<button class="btn-primary testing"><span class="mini-spin"></span>Testing…</button>`
            : s.state === 'passed'  ? `<button class="btn-primary" data-pub="${id}">Publish</button>`
            : `<button class="btn-primary" data-test="${id}" ${!s.tag.trim() || dup ? 'disabled' : ''}>Test</button>`;
  exp.innerHTML = `
    <div class="na-field">
      <div class="row"><label class="req" for="aeT_${id}">New version tag for ${esc(a.name)}</label></div>
      <input id="aeT_${id}" value="${esc(s.tag)}" autocomplete="off" style="font-family:var(--mono)" class="${dup ? 'ae-bad' : ''}" ${s.state !== 'idle' ? 'disabled' : ''}>
      ${dup ? `<div class="help ae-bad">${esc(s.tag)} already exists for this assistant.</div>` : ''}
    </div>${btn}`;
  const inp = $(`#aeT_${id}`);
  inp.addEventListener('input', () => {
    s.tag = inp.value;
    const at = inp.selectionStart;
    aeRenderRow(id);
    const again = $(`#aeT_${id}`); again.focus(); again.setSelectionRange(at, at);
  });
  const t = $(`[data-test="${id}"]`, exp);
  if (t) t.addEventListener('click', () => {
    s.state = 'testing'; aeRenderRow(id);
    setTimeout(() => { s.state = 'passed'; aeRenderRow(id); }, reduced ? 150 : 1100);
  });
  const p = $(`[data-pub="${id}"]`, exp);
  if (p) p.addEventListener('click', () => {
    s.tag = s.tag.trim();
    a.tags.push(s.tag); a.ver = s.tag;
    s.state = 'done';
    aeRenderRow(id); aeSync();
    toast(ico('check', 15, '#7cb342'), `${a.name} ${s.tag} published`, `uses ${AUTO.name} ${AUTO.live}`);
  });
}
function aeSync(){
  const done = Object.values(aeSel).filter(s => s.state === 'done').length;
  const total = $$('.ae-row', aeUse).length;
  $('#aeUseCnt').textContent = done ? `${done} of ${total} updated` : '';
  $('#aeUseDone').disabled = !done;
}
function aeCloseUsages(){
  aeUse.classList.remove('show');
  aeDim.classList.remove('show');
}
$('#aeUseX').addEventListener('click', aeCloseUsages);
$('#aeUseDone').addEventListener('click', aeCloseUsages);
$('#aeUseLater').addEventListener('click', () => {
  const left = AUTO.usedBy.length - Object.values(aeSel).filter(s => s.state === 'done').length;
  aeCloseUsages();
  toast(ico('info', 15, '#8c8c8c'), 'No problem',
    `${left === 1 ? '1 assistant stays' : left + ' assistants stay'} on the previous version for now`);
});

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (aeUse.classList.contains('show')){ e.stopImmediatePropagation(); aeCloseUsages(); }
  else if (aeModal.classList.contains('show')){ e.stopImmediatePropagation(); aeCloseModal(); }
  else if ($('#aeVMenu').classList.contains('open')){ e.stopImmediatePropagation(); $('#aeVMenu').classList.remove('open'); }
}, true);

/* outside the app (opened on its own), show a sample so the page isn't empty */
if (!inShell) aeLoad({ mode: 'view', at: 1, i: 0, name: 'Slack Notification Bot', desc: 'Turns pipeline and incident events into one readable Slack post per channel.',
  from: 'v11', versions: Array.from({ length: 11 }, (_, n) => 'v' + (n + 1)), steps: [
    { k: 'trigger', l: 'Ops event', s: 'event bus' }, { k: 'model', l: 'Summarise', s: 'haiku' }, { k: 'notify', l: 'Post to Slack', s: '#ops' }],
  usedBy: [{ id: 'ops', name: 'Ops Assistant', sub: 'Answers on-call questions.', ver: 'v6', tags: ['v1','v2','v3','v4','v5','v6'] }] });
else { aeRender(); parent.postMessage({ cqThemeRequest: true }, '*'); }   /* ask for the shared state rather than wait for it */
