/* ══════════════════════════════════════════════════════════════
   VERSION 3 · ONE-CLICK UPDATE
   Everything downstream of what you published, as one tree, all ticked.
   Each row carries its version tag (next number by default, or one tag
   for all) and its test. Tests reuse the input saved from the item's last
   test; an item whose test needs values asks for them inline. One button
   runs the tests, then publishes once every ticked item has passed.
   ══════════════════════════════════════════════════════════════ */
/* test cases saved with each item's current version */
const SAVED = {
  'tool:TL-07': { document: 'Q3 board pack — 12 pages, revenue up 12%, two new enterprise logos, churn flat at 2.1%.' },
  'tool:TL-08': { ticket: 'Customer can’t export invoices since Tuesday; blocking month-end close.' },
  'tool:TL-04': { question: 'Total revenue by region for last quarter' },
  'tool:TL-11': { message: 'Release 4.12 is live: faster exports and a new audit log.' },
  'agent:AG-101': { message: 'What did we launch in October, and how was it covered?' },
  'agent:AG-103': { message: 'A customer asks why their refund is still pending after 10 days.' },
  'agent:AG-104': { message: 'Summarise last night’s pipeline runs for #ops.' },
  'agent:AG-102': { message: 'Which region grew fastest last quarter?' },
  'automation:AU-1': { trigger: 'Scheduled run · Monday 09:00 · 6 new briefs in Campaigns/' },
  'automation:AU-3': { trigger: 'New ticket SUP-2214 · priority unset · from enterprise customer' },
  'automation:AU-5': { trigger: 'Pipeline event · deploy-prod succeeded · 3 services' },
  'assistant:AS-1': { question: 'Draft three subject lines for the November launch email.' },
  'assistant:AS-2': { question: 'How do I reset a customer’s SSO settings?' },
};
const hashK = k => [...k].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
function ezFields(n) {
  const c = latest(n.kind, n.id).cfg;
  if (n.kind === 'tool') {
    if (c.ttype === 'prompt') {
      const vars = [...new Set((String(c.prompt || '').match(/\{(\w+)\}/g) || []).map(v => v.slice(1, -1)))];
      return (vars.length ? vars : ['input_text']).map(v => ({ k: v, label: v.replace(/_/g, ' '), area: /document|email|ticket|table|text/.test(v) }));
    }
    if (c.ttype === 'nl2sql') return [{ k: 'question', label: 'Question to turn into SQL' }];
    if (/slack/.test(c.name)) return [{ k: 'message', label: 'Message to post' }];
    return [{ k: 'query', label: 'Search query' }];
  }
  if (n.kind === 'agent') return [{ k: 'message', label: 'Test message', area: true }];
  if (n.kind === 'assistant') return [{ k: 'question', label: 'Sample question', area: true }];
  return [{ k: 'trigger', label: 'Trigger input', area: true, ph: 'An event, file or payload to start the run with' }];
}
function ezSaved(n) {
  if (SAVED[n.key]) return SAVED[n.key];
  if (hashK(n.key) % 3 === 0) return null;      /* about a third have no saved test yet */
  const name = latest(n.kind, n.id).cfg.name;
  const v = { tool: 'Sample input from the last test of ' + name, agent: 'What changed this week that the team should know about?', assistant: 'What can you help me with today?', automation: 'Last successful run’s trigger, replayed' }[n.kind];
  return Object.fromEntries(ezFields(n).map(f => [f.k, v]));
}
function ezOutput(n) {
  const c = latest(n.kind, n.id).cfg;
  const uses = n.parents.map(p => { const x = splitK(p); return nameOf(x.kind, x.id); }).join(', ');
  if (n.kind === 'tool') return `200 OK in 0.8s · used ${uses}\nReturned a ${c.ttype === 'nl2sql' ? '4-row result' : 'response'} that matches the expected format`;
  if (n.kind === 'agent') return `Ran 3 steps in 4.1s using ${uses}\nAnswer: a short summary with a source for every claim`;
  if (n.kind === 'assistant') return `Answered in 1.2s using ${uses}\nThe reply follows the assistant’s instructions`;
  return `All steps completed in 6.2s using ${uses}\nNo errors · output delivered`;
}
function buildTree(kind, id) {
  const rootK = K(kind, id), rootV = latest(kind, id).v;
  const nodes = new Map(), order = [];
  const q = [{ kind, id, key: rootK, depth: -1 }];
  while (q.length) {
    const n = q.shift();
    dependents(n.kind, n.id).filter(d => n.key !== rootK || d.usesV < rootV).forEach(d => {
      const k = K(d.kind, d.id);
      if (nodes.has(k)) { if (!nodes.get(k).parents.includes(n.key)) nodes.get(k).parents.push(n.key); return; }
      const node = { kind: d.kind, id: d.id, key: k, parents: [n.key], depth: n.depth + 1, on: true, state: 'idle', test: 'idle', open: false, tag: null, inputs: {} };
      nodes.set(k, node); order.push(node); q.push(node);
    });
  }
  order.forEach(n => { const s = ezSaved(n); n.saved = !!s; n.inputs = s ? { ...s } : {}; });
  return { rootK, rootV, nodes, order, ran: false, running: false, tagMode: 'next', sameTag: '' };
}
const ezParentOn = (t, n) => n.parents.some(p => p === t.rootK || (t.nodes.get(p) && t.nodes.get(p).on));
function ezSet(t, n, on) {
  n.on = on;
  if (!on) n.open = false;
  if (on) { if (!ezParentOn(t, n)) ezSet(t, t.nodes.get(n.parents[0]), true); return; }
  t.order.filter(c => c.on && c.parents.includes(n.key) && !ezParentOn(t, c)).forEach(c => ezSet(t, c, false));
}
const ezTag = (t, n) => n.tag != null ? n.tag : t.tagMode === 'same' ? t.sameTag : 'v' + (latest(n.kind, n.id).v + 1);
const ezTagErr = (t, n) => { const g = ezTag(t, n).trim(); return !g ? 'Add a tag' : tagTaken(n.kind, n.id, g) ? `${g} is already used` : ''; };
const ezFilled = n => ezFields(n).every(f => String(n.inputs[f.k] || '').trim());
function ezTestChip(n) {
  if (n.test === 'running') return `<span class="lx-ez__chip is-run"><span class="vx-spin"></span>Testing…</span>`;
  if (n.test === 'pass') return `<button class="lx-ez__chip is-ok" data-ezopen="${n.key}">${OKDOT}Passed</button>`;
  if (!ezFilled(n)) return `<button class="lx-ez__chip is-need" data-ezopen="${n.key}">Needs test input</button>`;
  return `<button class="lx-ez__chip" data-ezopen="${n.key}">${n.saved ? 'Saved test' : 'Ready to test'}</button>`;
}
function ezRow(t, n) {
  const l = latest(n.kind, n.id), parents = n.parents.map(p => { const x = splitK(p); return esc(nameOf(x.kind, x.id)); });
  const lock = t.ran || t.running, err = n.on && !t.ran ? ezTagErr(t, n) : '';
  let end;
  if (n.state === 'done') end = `<span class="vx-done cq-caption-med">${OKDOT}Published ${esc(tagOf(n.kind, n.id, n.newV))}</span>`;
  else if (n.state === 'publishing') end = `<span class="lx-ez__chip is-run"><span class="vx-spin"></span>Publishing…</span>`;
  else if (t.ran || !n.on) end = `<span class="lx-ez__st cq-caption-reg">Stays on ${esc(l.tag)}</span>`;
  else end = `<span class="lx-ez__tag${err ? ' is-bad' : ''}" title="${esc(err)}"><span class="lx-mono">${esc(l.tag)} →</span><input data-eztag="${n.key}" value="${esc(ezTag(t, n))}" aria-label="New version tag for ${esc(l.cfg.name)}"${lock ? ' disabled' : ''}></span>${ezTestChip(n)}`;
  const panel = n.open && n.on && !t.ran ? `
    <div class="lx-ez__test" style="--d:${n.depth}">
      ${ezFields(n).map(f => `<div class="cq-field"><label class="cq-field__label cq-caption-med">${esc(f.label)}<span class="vx-req">*</span></label>
        <div class="cq-control${f.area ? ' cq-control--textarea lx-ez__ta' : ''}">${f.area ? `<textarea data-ezin="${n.key}" data-f="${f.k}" placeholder="${esc(f.ph || 'Enter a value to test with')}"${lock ? ' disabled' : ''}>${esc(n.inputs[f.k] || '')}</textarea>`
          : `<input data-ezin="${n.key}" data-f="${f.k}" value="${esc(n.inputs[f.k] || '')}" placeholder="${esc(f.ph || 'Enter a value to test with')}"${lock ? ' disabled' : ''}>`}</div></div>`).join('')}
      <div class="lx-ez__trow">
        <span class="cq-caption-reg vx-hint">${n.saved ? `Saved with ${esc(l.tag)}’s last test. Change it if this version needs different input.` : 'This item has no saved test yet. The input you add is saved with the new version.'}</span>
        <button class="cq-btn cq-btn--tonal cq-btn--sm" data-ezrun="${n.key}"${!ezFilled(n) || lock || n.test === 'running' ? ' disabled' : ''}>${n.test === 'pass' ? 'Run again' : 'Run test'}</button>
      </div>
      ${n.test === 'pass' ? `<pre class="vx-resp">${esc(ezOutput(n))}</pre>` : ''}
    </div>` : '';
  return `<div class="lx-ez__row${n.on ? '' : ' is-off'}${n.open ? ' is-open' : ''}" style="--d:${n.depth}">
    <label class="vx-check lx-ez__cb${n.on ? ' is-checked' : ''}"><input type="checkbox" data-ez="${n.key}"${n.on ? ' checked' : ''}${lock ? ' disabled' : ''} aria-label="Update ${esc(l.cfg.name)}">
      <span class="cq-checkbox${n.on ? ' is-checked' : ''}">${CHK}</span></label>
    ${logoOf(n.kind, n.id)}
    <span class="lx-ez__t"><b class="cq-body2-med">${esc(l.cfg.name)}</b><span class="cq-caption-reg">${LABEL[n.kind]} · uses ${parents.join(', ')}</span></span>
    ${end}
  </div>${panel}`;
}
function ezBranch(t, key) {
  return t.order.filter(n => n.parents[0] === key).map(n => ezRow(t, n) + ezBranch(t, n.key)).join('');
}
function ezCounts(t) {
  const on = t.order.filter(n => n.on);
  return { on, untested: on.filter(n => n.test !== 'pass'), need: on.filter(n => n.test !== 'pass' && !ezFilled(n)), tagErr: on.filter(n => ezTagErr(t, n)) };
}
function renderEasy() {
  const t = cas.easy, root = splitK(t.rootK), body = C('Body');
  /* keep the caret where it was while the list re-renders */
  const a = document.activeElement, focusSel = a && body.contains(a)
    ? (a.dataset.eztag ? `[data-eztag="${a.dataset.eztag}"]` : a.dataset.ezin ? `[data-ezin="${a.dataset.ezin}"][data-f="${a.dataset.f}"]` : a.id === 'lxEzSame' ? '#lxEzSame' : null) : null;
  const pos = focusSel && a.selectionStart, scroll = body.scrollTop;
  const rootTag = tagOf(root.kind, root.id, t.rootV), lock = t.ran || t.running;
  const { on, untested, need, tagErr } = ezCounts(t);
  body.innerHTML = `
    <p class="cq-body2-reg">${cas.root.published ? `<b>${esc(nameOf(root.kind, root.id))} ${esc(rootTag)} is published.</b> ` : ''}Everything below uses an earlier version. Untick anything you want to keep as it is. The rest is tested, then published together.</p>
    <div class="vx-warn vx-warn--line" role="note">${WARN}<div class="cq-body2-reg">Each item you update is saved as a new version of it.</div></div>
    ${t.ran ? '' : `<div class="lx-ez__tags">
      <span class="cq-body2-med">Version tags</span>
      <label class="vx-radio cq-body2-reg"><input type="radio" name="lxEzMode" value="next" data-ezmode${t.tagMode === 'next' ? ' checked' : ''}${lock ? ' disabled' : ''}><span class="dot"></span><span>Next number for each</span></label>
      <label class="vx-radio cq-body2-reg"><input type="radio" name="lxEzMode" value="same" data-ezmode${t.tagMode === 'same' ? ' checked' : ''}${lock ? ' disabled' : ''}><span class="dot"></span><span>Same tag for all</span></label>
      ${t.tagMode === 'same' ? `<div class="cq-control vx-tagctl lx-ez__same">${TAG_IC}<input id="lxEzSame" value="${esc(t.sameTag)}" placeholder="e.g. ${esc(nameOf(root.kind, root.id).toLowerCase().replace(/[^a-z0-9]+/g, '-'))}-${esc(rootTag)}"${lock ? ' disabled' : ''}></div>` : ''}
      <span class="cq-caption-reg vx-hint lx-ez__tagnote">You can still change any row’s tag.</span>
    </div>`}
    <div class="lx-ez">
      <div class="lx-ez__row is-root">${logoOf(root.kind, root.id)}<span class="lx-ez__t"><b class="cq-body2-med">${esc(nameOf(root.kind, root.id))}</b><span class="cq-caption-reg">${LABEL[root.kind]}</span></span>
        <span class="vx-done cq-caption-med">${OKDOT}Published ${esc(rootTag)}</span></div>
      ${ezBranch(t, t.rootK)}
    </div>`;
  body.scrollTop = scroll;
  if (focusSel) { const el = body.querySelector(focusSel); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) { /* */ } } }
  const done = t.order.filter(n => n.state === 'done').length;
  C('Summary').textContent = t.ran ? `${done} published · ${t.order.length - done} kept`
    : `${on.length} selected · ${on.length - untested.length} passed${need.length ? ` · ${need.length} need test input` : ''}${tagErr.length ? ` · ${tagErr.length} tag${tagErr.length > 1 ? 's' : ''} to fix` : ''}`;
  const b = C('Next');
  if (t.running) { b.disabled = true; b.innerHTML = `<span class="vx-spin"></span>${t.phase === 'test' ? `Testing ${t.step} of ${t.total}…` : `Publishing ${t.step} of ${t.total}…`}`; }
  else if (t.ran) { b.disabled = false; b.textContent = 'Done'; }
  else if (!on.length) { b.disabled = true; b.textContent = 'Publish'; }
  else if (untested.length && untested.length === need.length) { b.disabled = false; b.textContent = `Add test input (${need.length})`; }
  else if (untested.length) { b.disabled = false; b.textContent = `Run tests (${untested.length - need.length})`; }
  else { b.disabled = !!tagErr.length; b.textContent = `Publish ${on.length}`; }
  C('Later').hidden = t.ran;
  C('Later').disabled = !!t.running;
}
function ezOpenFirstNeed(t) {
  const n = ezCounts(t).need[0]; if (!n) return;
  n.open = true; renderEasy();
  const el = C('Body').querySelector(`[data-ezin="${n.key}"]`);
  if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus(); }
}
function runEasy() {
  const t = cas.easy, token = cas, { on, untested, need, tagErr } = ezCounts(t);
  if (!on.length) return;
  if (untested.length && untested.length === need.length) return ezOpenFirstNeed(t);
  if (untested.length) {
    const todo = untested.filter(ezFilled);
    t.running = true; t.phase = 'test'; t.total = todo.length; t.step = 0;
    const next = () => {
      if (cas !== token) return;
      const n = todo.find(x => x.test !== 'pass');
      if (!n) { t.running = false; renderEasy(); if (ezCounts(t).need.length) { toast('Tests passed. Some items still need test input.'); ezOpenFirstNeed(t); } else toast(`All ${on.length} tests passed. Ready to publish.`); return; }
      t.step++; n.test = 'running'; renderEasy();
      setTimeout(() => { if (cas !== token) return; n.test = 'pass'; next(); }, 450);
    };
    return next();
  }
  if (tagErr.length) return;
  t.running = true; t.phase = 'publish'; t.total = on.length; t.step = 0;
  const ready = n => n.parents.every(p => p === t.rootK || !t.nodes.get(p).on || t.nodes.get(p).state === 'done');
  const next = () => {
    if (cas !== token) return;
    const n = on.find(x => x.state === 'idle' && ready(x));
    if (!n) { t.running = false; t.ran = true; renderEasy(); return toast(`Published ${t.total} new version${t.total > 1 ? 's' : ''}.`); }
    t.step++; n.state = 'publishing'; renderEasy();
    setTimeout(() => {
      if (cas !== token) return;
      const cfg = clone(latest(n.kind, n.id).cfg);
      n.parents.forEach(p => { if (p === t.rootK) cfg.pins[p] = t.rootV; else if (t.nodes.get(p).newV) cfg.pins[p] = t.nodes.get(p).newV; });
      cfg.testCase = { ...n.inputs };
      n.newV = publishVersion(n.kind, n.id, ezTag(t, n).trim(), cfg, 'Moved to the latest versions it uses');
      SAVED[n.key] = { ...n.inputs };
      n.state = 'done';
      next();
    }, 300);
  };
  next();
}
const ezRunOne = key => {
  const t = cas.easy, n = t.nodes.get(key), token = cas;
  n.test = 'running'; renderEasy();
  setTimeout(() => { if (cas !== token) return; n.test = 'pass'; renderEasy(); }, 700);
};
['lxCasBody', 'lxCas2Body'].forEach(B => {
  $id(B).addEventListener('change', e => {
    if (!cas || !cas.easy) return;
    const t = cas.easy;
    const c = e.target.closest('[data-ez]');
    if (c) { ezSet(t, t.nodes.get(c.dataset.ez), c.checked); return renderEasy(); }
    if (e.target.matches('[data-ezmode]')) { t.tagMode = e.target.value; t.order.forEach(n => { n.tag = null; }); renderEasy(); const s = $id('lxEzSame'); s && s.focus(); }
  });
  $id(B).addEventListener('input', e => {
    if (!cas || !cas.easy) return;
    const t = cas.easy, el = e.target;
    if (el.dataset.eztag) { t.nodes.get(el.dataset.eztag).tag = el.value; return renderEasy(); }
    if (el.id === 'lxEzSame') { t.sameTag = el.value; return renderEasy(); }
    if (el.dataset.ezin) { const n = t.nodes.get(el.dataset.ezin); n.inputs[el.dataset.f] = el.value; n.test = 'idle'; return renderEasy(); }
  });
  $id(B).addEventListener('click', e => {
    if (!cas || !cas.easy) return;
    const o = e.target.closest('[data-ezopen]');
    if (o) { const n = cas.easy.nodes.get(o.dataset.ezopen); n.open = !n.open; return renderEasy(); }
    const r = e.target.closest('[data-ezrun]');
    if (r && !r.disabled) ezRunOne(r.dataset.ezrun);
  });
});
