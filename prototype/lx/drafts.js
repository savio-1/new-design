
/* ══════════════════════════════════════════════════════════════
   TEST PANEL · Version 4 and 5
   Inputs on the left, the output on the right, like the model and
   integration test panes. Agents and assistants are tested as a chat;
   tools and automations with their inputs and a response or run log.
   ══════════════════════════════════════════════════════════════ */
const panelTests = () => flow() === 'draft' || flow() === 'panel';
const CHAT_KINDS = ['agent', 'assistant'];
let tp = null;
const tpPins = cfg => Object.keys(cfg.pins || {}).map(k => { const x = splitK(k); return `${nameOf(x.kind, x.id)} ${tagOf(x.kind, x.id, cfg.pins[k])}`; });
function tpReply(o, input) {
  const c = o.cfg, pins = tpPins(c), name = c.name;
  const tools = Object.keys(c.pins || {}).filter(k => k.startsWith('tool:')).map(k => { const x = splitK(k); return `${nameOf('tool', x.id)} ${tagOf('tool', x.id, c.pins[k])}`; });
  const model = Object.keys(c.pins || {}).filter(k => k.startsWith('model:')).map(k => { const x = splitK(k); return `${nameOf('model', x.id)} ${tagOf('model', x.id, c.pins[k])}`; })[0];
  if (o.kind === 'agent') return {
    text: `Here’s what I found for “${input.slice(0, 60)}${input.length > 60 ? '…' : ''}”: three relevant updates this week, each with its source. The launch brief moved to Friday, two assets were approved and one ticket is still open.`,
    meta: `${tools.length ? 'Used ' + tools.join(', ') + ' · ' : ''}${model ? model + ' · ' : ''}3 steps · 3.8s` };
  return { text: `Sure. ${input.length > 4 ? 'Based on what the team has shared, here is a short answer with the next step to take.' : 'Ask me anything about the team’s work.'}`, meta: `${model || pins[0] || name} · 1.1s` };
}
function tpRun(o) {
  const c = o.cfg, ins = tp.inputs;
  if (o.kind === 'tool') {
    const first = Object.values(ins)[0] || '';
    const model = Object.keys(c.pins || {}).filter(k => k.startsWith('model:')).map(k => { const x = splitK(k); return `${nameOf('model', x.id)} ${tagOf('model', x.id, c.pins[k])}`; })[0];
    const body = c.ttype === 'nl2sql'
      ? { sql: 'SELECT region, SUM(revenue) AS revenue FROM sales GROUP BY region ORDER BY revenue DESC LIMIT 100', rows: 4, ms: 640 }
      : c.ttype === 'prompt'
        ? { result: `Processed: ${String(first).slice(0, 48)}${String(first).length > 48 ? '…' : ''}`, tokens: 312, model: model || 'default' }
        : { items: 3, first: `${String(first).slice(0, 32) || 'result'} (newest)`, source: tpPins(c).join(', ') || 'connected app' };
    return [
      { t: `→ Running ${c.name} ${o.tag}` },
      { t: `  input  ${JSON.stringify(ins)}` },
      { t: `← 200 OK · 0.8s`, ok: true },
      { t: JSON.stringify(body, null, 2) },
    ];
  }
  const agents = Object.keys(c.pins || {}).filter(k => k.startsWith('agent:')).map(k => { const x = splitK(k); return `${nameOf('agent', x.id)} ${tagOf('agent', x.id, c.pins[k])}`; });
  return [
    { t: `▶ Trigger received · ${String(ins.trigger || '').slice(0, 60)}` },
    ...agents.map((a, i) => ({ t: `✓ ${a} · ${(2.1 + i * 1.3).toFixed(1)}s`, ok: true })),
    { t: '✓ Output delivered', ok: true },
    { t: `Run finished in ${(3.2 + agents.length * 1.3).toFixed(1)}s · no errors` },
  ];
}
function openTestPanel(o) {
  const node = { kind: o.kind, id: o.id, key: K(o.kind, o.id), parents: [] };
  const saved = o.inputs && Object.keys(o.inputs).length ? o.inputs : (ezSaved(node) || {});
  tp = { ...o, node, fields: ezFields(node), inputs: { ...saved }, saved: !!Object.keys(saved).length, state: 'idle', msgs: [], lines: [] };
  $id('lxTpLogo').innerHTML = logoOf(o.kind, o.id);
  $id('lxTpT').textContent = `Test ${o.cfg.name} ${o.tag}`;
  $id('lxTpSub').textContent = `${LABEL[o.kind]}${o.sub ? ' · ' + o.sub : ''}`;
  renderTp();
  $id('lxTpScrim').classList.add('is-open'); $id('lxTpScrim').setAttribute('aria-hidden', 'false');
  setTimeout(() => { const f = $id('lxTpScrim').querySelector('textarea, input'); f && f.focus(); }, 60);
}
function closeTp() { tp = null; $id('lxTpScrim').classList.remove('is-open'); $id('lxTpScrim').setAttribute('aria-hidden', 'true'); }
function renderTp() {
  if (!tp) return;
  const chat = CHAT_KINDS.includes(tp.kind), pins = tpPins(tp.cfg);
  const scope = `<div class="lx-tp__scope"><span class="cq-caption-med">What’s being tested</span>
      <div class="lx-tp__kv"><span>Version</span><b class="lx-mono">${esc(tp.tag)}</b></div>
      ${pins.map(p => `<div class="lx-tp__kv"><span>Uses</span><b>${esc(p)}</b></div>`).join('')}</div>`;
  if (chat) {
    const ex = tp.saved ? Object.values(tp.inputs)[0] : '';
    $id('lxTpForm').innerHTML = scope + (ex ? `<div class="lx-tp__ex"><span class="cq-caption-med">Last test message</span><button class="lx-tp__exb cq-body2-reg" data-tpex>${esc(ex)}</button><span class="cq-caption-reg vx-hint">Click to send it again, or write a new one.</span></div>` : '');
    $id('lxTpOut').hidden = true; $id('lxTpChat').hidden = false;
    $id('lxTpChat').innerHTML = `
      <div class="lx-tp__msgs" id="lxTpMsgs">${tp.msgs.length ? tp.msgs.map(m => m.you
        ? `<p class="lx-tp__msg is-you cq-body2-reg">${esc(m.text)}</p>`
        : `<div class="lx-tp__msg cq-body2-reg">${m.wait ? '<span class="lx-tp__dots"><i></i><i></i><i></i></span>' : `${esc(m.text)}<span class="cq-caption-reg">${esc(m.meta)}</span>`}</div>`).join('')
        : `<div class="lx-tp__empty cq-body2-reg">Send a message to test ${esc(tp.cfg.name)} ${esc(tp.tag)}</div>`}</div>
      <div class="lx-tp__send"><label class="cq-caption-med" for="lxTpMsg">Test message</label>
        <span class="lx-tp__ctl"><input id="lxTpMsg" class="cq-body2-reg" placeholder="Write anything" autocomplete="off"${tp.state === 'running' ? ' disabled' : ''}>
        <button class="lx-tp__go" id="lxTpGo" aria-label="Send test message"><svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button></span></div>`;
    const m = $id('lxTpMsgs'); m.scrollTop = m.scrollHeight;
  } else {
    const filled = tp.fields.every(f => String(tp.inputs[f.k] || '').trim());
    $id('lxTpForm').innerHTML = scope + tp.fields.map(f => `<div class="cq-field"><label class="cq-field__label cq-caption-med">${esc(f.label)}<span class="vx-req">*</span></label>
        <div class="cq-control${f.area ? ' cq-control--textarea lx-ez__ta' : ''}">${f.area ? `<textarea data-tpin="${f.k}" placeholder="${esc(f.ph || 'Enter a value to test with')}">${esc(tp.inputs[f.k] || '')}</textarea>`
          : `<input data-tpin="${f.k}" value="${esc(tp.inputs[f.k] || '')}" placeholder="${esc(f.ph || 'Enter a value to test with')}">`}</div></div>`).join('')
      + `<div class="lx-tp__run"><span class="cq-caption-reg vx-hint">${tp.saved ? 'Filled in with the input from its last test.' : 'Not tested before. This input is kept for its next test.'}</span>
         <button class="cq-btn cq-btn--primary cq-btn--sm" id="lxTpRun"${!filled || tp.state === 'running' ? ' disabled' : ''}>${tp.state === 'running' ? '<span class="vx-spin"></span>Running…' : tp.state === 'pass' ? 'Run again' : 'Run test'}</button></div>`;
    $id('lxTpChat').hidden = true; $id('lxTpOut').hidden = false;
    $id('lxTpOut').innerHTML = tp.lines.length
      ? `<pre class="lx-tp__pre">${tp.lines.map(l => `<span class="${l.ok ? 'is-ok' : ''}">${esc(l.t)}</span>`).join('\n')}</pre>`
      : `<div class="lx-tp__empty cq-body2-reg">${tp.state === 'running' ? 'Running…' : 'Run a test to see the output here'}</div>`;
  }
  $id('lxTpSt').innerHTML = tp.state === 'pass' ? `<span class="lx-tp__pass">${OKDOT}Passed</span>` : tp.state === 'running' ? '<span class="lx-tp__running"><span class="vx-spin"></span>Running</span>' : '';
  $id('lxTpNote').textContent = tp.state === 'pass' ? 'Test passed. You can run it again with other inputs.' : chat ? 'Send at least one message to test it.' : 'Run the test to check the output.';
  $id('lxTpDone').disabled = tp.state !== 'pass';
}
function tpSend(text) {
  if (!tp || tp.state === 'running' || !String(text || '').trim()) return;
  const token = tp;
  tp.inputs[tp.fields[0].k] = text;
  tp.msgs.push({ you: true, text }, { wait: true });
  tp.state = 'running'; renderTp();
  setTimeout(() => { if (tp !== token) return; const r = tpReply(tp, text); tp.msgs[tp.msgs.length - 1] = { text: r.text, meta: r.meta }; tp.state = 'pass'; renderTp(); const i = $id('lxTpMsg'); i && i.focus(); }, motionOn() ? 1100 : 700);
}
function tpRunForm() {
  if (!tp || tp.state === 'running') return;
  const token = tp, lines = tpRun(tp);
  tp.state = 'running'; tp.lines = []; renderTp();
  lines.forEach((l, i) => setTimeout(() => { if (tp !== token) return; tp.lines.push(l); if (i === lines.length - 1) tp.state = 'pass'; renderTp(); }, 260 + i * 280));
}
$id('lxTpScrim').addEventListener('input', e => { const k = e.target.dataset.tpin; if (!tp || !k) return; tp.inputs[k] = e.target.value; if (tp.state === 'pass') tp.state = 'idle'; const r = $id('lxTpRun'); if (r) r.disabled = !tp.fields.every(f => String(tp.inputs[f.k] || '').trim()); $id('lxTpDone').disabled = tp.state !== 'pass'; $id('lxTpSt').innerHTML = ''; });
$id('lxTpScrim').addEventListener('click', e => {
  if (!tp) return;
  if (e.target === $id('lxTpScrim') || e.target.closest('#lxTpX, #lxTpCancel')) { const c = tp.onCancel; closeTp(); return c && c(); }
  if (e.target.closest('#lxTpRun')) return tpRunForm();
  if (e.target.closest('#lxTpGo')) { const i = $id('lxTpMsg'); return tpSend(i && i.value); }
  const ex = e.target.closest('[data-tpex]'); if (ex) return tpSend(ex.textContent);
  if (e.target.closest('#lxTpDone') && tp.state === 'pass') { const o = tp; SAVED[o.node.key] = { ...o.inputs }; closeTp(); o.onPass && o.onPass({ ...o.inputs }); }
});
$id('lxTpScrim').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'lxTpMsg') { e.preventDefault(); tpSend(e.target.value); } });

/* ══════════════════════════════════════════════════════════════
   DRAFTS · Version 4
   The review list saves drafts; each is opened, tested and published from
   its own page. Drafts are shared between pages like published versions.
   ══════════════════════════════════════════════════════════════ */
const DR = {};
const PAGE_OF = { tool: 'tools.html', agent: 'agents.html', assistant: 'assistants.html', automation: 'automations.html' };
const PAGE_LABEL = { tool: 'Tools', agent: 'Agents', assistant: 'Assistants', automation: 'Automations' };
function setDraft(kind, id, d) {
  const e = ent(kind, id); if (!e) return;
  e.draft = d ? clone(d) : null;
  DR[K(kind, id)] = { d: d ? clone(d) : null, t: Date.now() };
  shareState(); refreshUpdates(); host.onSync && host.onSync();
}
const allDrafts = () => ['tool', 'agent', 'assistant', 'automation'].flatMap(k => all(k).filter(e => e.draft).map(e => ({ kind: k, id: e.id, d: e.draft })));
let openedAt = 0;
function openDraft(key) {
  const x = splitK(key), e = ent(x.kind, x.id); if (!e) return;
  openUpdate(x.kind, x.id, {
    onDraft: () => { DR[key] = { d: clone(e.draft), t: Date.now() }; shareState(); refreshUpdates(); host.onSync && host.onSync(); },
    onPublish: v => {
      host.onSync && host.onSync();
      const behind = dependents(x.kind, x.id).filter(d => d.usesV < v);
      if (behind.length && !notice(x.kind, x.id, { onReview: () => cascade(x.kind, x.id, { published: true, onClose: () => host.onSync && host.onSync() }) })) cascade(x.kind, x.id, { published: true });
    },
  });
}
function openDraftPage(key) {
  const x = splitK(key);
  if (host.listKind === x.kind) return openDraft(key);
  if (window.parent !== window) {
    parent.postMessage({ cqShare: { lxOpen: { key, t: Date.now() } } }, '*');
    parent.postMessage({ cqNav: PAGE_OF[x.kind] }, '*');
  } else toast(`Open the ${PAGE_LABEL[x.kind]} page to test and publish this draft.`);
}
window.addEventListener('message', e => {
  const sh = e.data && e.data.cqShared; if (!sh) return;
  const o = sh.lxOpen;
  if (o && o.t > openedAt && Date.now() - o.t < 8000 && host.listKind && splitK(o.key).kind === host.listKind) {
    openedAt = o.t; setTimeout(() => openDraft(o.key), motionOn() ? 450 : 150);
  }
});

/* ── List pages: Tools, Agents, Assistants (and the drafts on Automations) ── */
const LP = { kind: null, root: null, filter: 'all', q: '', draftsOnly: false };
const KIND_SUB = { tool: 'Tools your agents call to read, write and run things.', agent: 'Agents that plan and run tasks with your tools.', assistant: 'Assistants your teams chat with.' };
function lpUses(kind, id, cfg) {
  return Object.keys(cfg.pins || {}).map(k => {
    const x = splitK(k), v = cfg.pins[k], lt = latest(x.kind, x.id), old = lt && v < lt.v;
    return `<span class="lp-use${old ? ' is-old' : ''}" title="${old ? `${esc(lt.tag)} is available` : 'Latest version'}">${esc(nameOf(x.kind, x.id))} <span class="vu-tag">${esc(tagOf(x.kind, x.id, v))}</span></span>`;
  }).join('') || '<span class="vu-muted cq-body2-reg">—</span>';
}
function lpRow(e) {
  const kind = LP.kind, l = latest(kind, e.id), d = e.draft, first = vers(kind, e.id)[0];
  return `<div class="lp-row${d ? ' has-draft' : ''}"${d ? ` data-lpopen="${K(kind, e.id)}" role="button" tabindex="0"` : ''}>
    <span class="vu-src">${logoOf(kind, e.id)}<span class="nm"><b class="cq-body1-med">${esc(l.cfg.name)}</b><span class="cq-caption-reg">${esc(l.cfg.desc || l.cfg.goal || '')}</span></span></span>
    <span class="lp-ver">${d ? `<span class="lp-draft">Draft ${esc(d.tag || '')}</span><span class="cq-caption-reg">Live <span class="vu-tag">${esc(l.tag)}</span> · saved ${esc(d.savedAt || today())}</span>` : `<span class="vu-tag">${esc(l.tag)}</span>`}</span>
    <span class="lp-uses">${lpUses(kind, e.id, d ? d.cfg : l.cfg)}</span>
    <span class="vu-by"><span class="cq-body2-reg">${esc(l.by)}</span><span class="cq-caption-reg">Created by ${esc(first.by)}</span></span>
    <span class="lp-act">${d ? `<button class="cq-btn cq-btn--primary cq-btn--sm" data-lpopen="${K(kind, e.id)}">Open draft</button>` : `<button class="cq-btn cq-btn--ghost cq-btn--sm" data-lpedit="${K(kind, e.id)}">Edit as new version</button>`}</span>
  </div>`;
}
function renderList() {
  const root = LP.root; if (!root) return;
  const kind = LP.kind, items = all(kind).slice().sort((a, b) => (!!b.draft - !!a.draft) || nameOf(kind, a.id).localeCompare(nameOf(kind, b.id)));
  const drafts = items.filter(e => e.draft);
  if (LP.draftsOnly) {
    root.hidden = !drafts.length;
    root.innerHTML = drafts.length ? `<div class="lp-strip"><div class="lp-strip__h"><b class="cq-body1-med">Drafts waiting to be tested</b><span class="cq-caption-reg">${drafts.length} saved from Version updates. Open one to test it and publish it as a new version.</span></div>
      <div class="vu-body lp-table">${lpHead()}${drafts.map(lpRow).join('')}</div></div>` : '';
    return;
  }
  const list = items.filter(e => (LP.filter === 'all' || e.draft) && (!LP.q || nameOf(kind, e.id).toLowerCase().includes(LP.q)));
  root.innerHTML = `
    ${drafts.length ? `<div class="lp-callout cq-body2-reg"><span class="lp-draft">${drafts.length} draft${drafts.length > 1 ? 's' : ''}</span>Saved from Version updates to use newer versions. Open each draft to test it, then publish it as a new version.</div>` : ''}
    <div class="vu-filters">
      <div class="vu-chips"><button class="vu-chip${LP.filter === 'all' ? ' is-on' : ''}" data-lpf="all">All ${items.length}</button><button class="vu-chip${LP.filter === 'drafts' ? ' is-on' : ''}" data-lpf="drafts">Drafts ${drafts.length}</button></div>
      <label class="cq-search vu-search"><svg class="cq-ic" width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="9" cy="9" r="5.5" stroke="currentColor" stroke-width="1.5"/><path d="m13.2 13.2 3.3 3.3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
        <input id="lpQ" class="cq-body2-reg" type="search" placeholder="Search ${LABEL[kind].toLowerCase()}s" value="${esc(LP.q)}" aria-label="Search"></label>
    </div>
    <div class="vu-body lp-table">${lpHead()}${list.length ? list.map(lpRow).join('') : `<div class="vu-empty cq-body2-reg"><b>${LP.filter === 'drafts' ? 'No drafts' : 'Nothing matches'}</b>${LP.filter === 'drafts' ? 'Drafts saved from Version updates show up here.' : 'Try another search.'}</div>`}</div>`;
  const q = root.querySelector('#lpQ');
  if (q && LP.focusQ) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}
const lpHead = () => `<div class="lp-row lp-head cq-caption-med"><span>Name</span><span>Version</span><span>Uses</span><span>Updated by</span><span></span></div>`;
function mountListPage(root, kind, o = {}) {
  Object.assign(LP, { root, kind, draftsOnly: !!o.draftsOnly });
  host.listKind = kind;
  host.onSync = renderList;
  root.addEventListener('click', e => {
    const f = e.target.closest('[data-lpf]'); if (f) { LP.filter = f.dataset.lpf; return renderList(); }
    const ed = e.target.closest('[data-lpedit]'); if (ed) { e.stopPropagation(); return openDraft(ed.dataset.lpedit); }
    const op = e.target.closest('[data-lpopen]'); if (op) { e.stopPropagation(); return openDraft(op.dataset.lpopen); }
  });
  root.addEventListener('input', e => { if (e.target.id === 'lpQ') { LP.q = e.target.value.trim().toLowerCase(); LP.focusQ = true; renderList(); LP.focusQ = false; } });
  renderList();
}
