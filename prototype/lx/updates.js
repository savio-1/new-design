
/* ══════════════════════════════════════════════════════════════
   VERSION UPDATES · a page of its own, linked from the profile menu
   "Needs review" lists everything that has a newer version while some of
   what uses it is still on an older one, with who is on which version.
   "Up to date" is the rest; "Activity" is what was published or put off.
   Pages share what they publish (see SYNC), so this page sees it all.
   ══════════════════════════════════════════════════════════════ */
const LOG = [];
const SRC_KINDS = ['integration', 'model', 'tool', 'agent'];
const upOpen = new Set();
const UP = { tab: 'review', kind: 'all', q: '', root: null };
const evKey = e => [e.type, e.kind, e.id, e.v || '', e.t].join('|');
function logEvent(ev) { LOG.unshift({ ...ev, t: Date.now() }); shareState(); refreshUpdates(); }
function sourceState(kind, id) {
  const l = latest(kind, id); if (!l) return null;
  const deps = dependents(kind, id);
  if (!deps.length) return null;
  const old = deps.filter(d => d.usesV < l.v), cur = deps.filter(d => d.usesV >= l.v);
  return { kind, id, l, deps, old, cur };
}
function updateSources() {
  const seen = new Map(LOG.map((e, i) => [K(e.kind, e.id), i]).reverse());
  const list = SRC_KINDS.flatMap(k => all(k).map(e => sourceState(k, e.id)).filter(Boolean));
  const rank = s => seen.has(K(s.kind, s.id)) ? seen.get(K(s.kind, s.id)) : 1e6;
  list.sort((a, b) => rank(a) - rank(b) || SRC_KINDS.indexOf(a.kind) - SRC_KINDS.indexOf(b.kind) || nameOf(a.kind, a.id).localeCompare(nameOf(b.kind, b.id)));
  return { pending: list.filter(s => s.old.length), done: list.filter(s => !s.old.length) };
}
const ago = t => { const s = Math.round((Date.now() - t) / 1000); return s < 45 ? 'Just now' : s < 3600 ? `${Math.round(s / 60)} min ago` : `${Math.round(s / 3600)} h ago`; };
const KIND_TABS = [['all', 'All'], ['integration', 'Integrations'], ['model', 'Models'], ['tool', 'Tools'], ['agent', 'Agents']];
const matchQ = s => !UP.q || [nameOf(s.kind, s.id), ...s.deps.map(d => d.name)].some(n => n.toLowerCase().includes(UP.q));
function vuRow(s, k) {
  const key = K(s.kind, s.id), open = upOpen.has(key), n = s.deps.length, pct = Math.round(s.cur.length / n * 100);
  const dep = d => `<div class="vu-dep${d.usesV < s.l.v ? ' is-old' : ''}">
      <span class="vu-dep__nm">${logoOf(d.kind, d.id)}<b class="cq-body2-med">${esc(d.name)}</b></span>
      <span class="cq-body2-reg vu-muted">${LABEL[d.kind]}</span>
      <span><span class="vu-tag">${esc(tagOf(s.kind, s.id, d.usesV))}</span></span>
      <span class="vu-st cq-body2-reg">${d.usesV < s.l.v ? `<i></i>Older version` : `<i></i>Latest`}</span>
    </div>`;
  return `<section class="vu-row${open ? ' is-open' : ''}${s.old.length ? '' : ' is-done'}" style="--i:${k}">
    <div class="vu-row__main" data-uptoggle="${key}" role="button" tabindex="0" aria-expanded="${open}">
      <span class="vu-chev"><svg width="14" height="14" viewBox="0 0 16 16"><path d="M6 4l4 4-4 4" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      <span class="vu-src">${logoOf(s.kind, s.id)}<span class="nm"><b class="cq-body1-med">${esc(nameOf(s.kind, s.id))}</b><span class="cq-caption-reg">${LABEL[s.kind]} · latest <span class="vu-tag">${esc(s.l.tag)}</span> published ${esc(s.l.date)}</span></span></span>
      <span class="vu-prog"><span class="vu-bar"><i style="width:${pct}%"></i></span><span class="cq-caption-reg"><b>${s.cur.length} of ${n}</b> on ${esc(s.l.tag)}</span></span>
      <span class="vu-left cq-body2-reg${s.old.length ? ' is-old' : ''}">${s.old.length ? `${s.old.length} on an older version` : 'All on the latest'}</span>
      <span class="vu-act">${s.old.length ? `<button class="cq-btn cq-btn--primary cq-btn--sm" data-upreview="${key}">Review updates</button>` : ''}</span>
    </div>
    ${open ? `<div class="vu-deps">
      <div class="vu-dep vu-dep--h cq-caption-med"><span>Used by</span><span>Type</span><span>Uses</span><span>Status</span></div>
      ${s.old.map(dep).join('')}${s.cur.map(dep).join('')}
    </div>` : ''}
  </section>`;
}
function renderUpdates() {
  const root = UP.root; if (!root) return;
  const { pending, done } = updateSources();
  const behind = new Set(pending.flatMap(s => s.old.map(d => K(d.kind, d.id))));
  root.querySelector('#vuStats').innerHTML = `
    <div class="vu-stat"><span class="cq-caption-reg">Need review</span><b>${pending.length}</b><span class="cq-caption-reg">have a newer version some of their users aren’t on</span></div>
    <div class="vu-stat is-warn"><span class="cq-caption-reg">On an older version</span><b>${behind.size}</b><span class="cq-caption-reg">tools, agents, assistants and automations</span></div>
    <div class="vu-stat is-ok"><span class="cq-caption-reg">Up to date</span><b>${done.length}</b><span class="cq-caption-reg">everything that uses them is on the latest</span></div>`;
  root.querySelector('#vuTabs').innerHTML = [['review', 'Needs review', pending.length], ['track', 'Up to date', done.length], ['log', 'Activity', LOG.length]]
    .map(([id, l, n]) => `<button class="vu-tab${UP.tab === id ? ' is-on' : ''}" data-uptab="${id}" role="tab" aria-selected="${UP.tab === id}">${l}<span>${n}</span></button>`).join('');
  root.querySelector('#vuKinds').innerHTML = KIND_TABS.map(([id, l]) => `<button class="vu-chip${UP.kind === id ? ' is-on' : ''}" data-upkind="${id}">${l}</button>`).join('');
  root.querySelector('#vuFilters').hidden = UP.tab === 'log';
  const box = root.querySelector('#vuBody');
  const pick = list => list.filter(s => (UP.kind === 'all' || s.kind === UP.kind) && matchQ(s));
  const head = `<div class="vu-head cq-caption-med"><span></span><span>Artifact</span><span>Adoption of the latest version</span><span>Still behind</span><span></span></div>`;
  if (UP.tab !== 'log') {
    const list = pick(UP.tab === 'review' ? pending : done);
    box.innerHTML = list.length ? head + list.map(vuRow).join('')
      : `<div class="vu-empty cq-body2-reg"><b>${UP.tab === 'review' ? (pending.length ? 'Nothing matches' : 'Everything is up to date') : (done.length ? 'Nothing matches' : 'Nothing fully up to date yet')}</b>${
        UP.tab === 'review' && !pending.length ? 'Every agent, tool, assistant and automation uses the latest version of what it depends on.' : 'Try another type or search.'}</div>`;
    return;
  }
  box.innerHTML = LOG.length
    ? `<div class="vu-log">${LOG.map(e => {
        const nm = esc(nameOf(e.kind, e.id)), tag = e.v ? esc(tagOf(e.kind, e.id, e.v)) : '';
        const txt = e.type === 'publish' ? `Published <b>${nm} ${tag}</b>` : `Put off updating what uses <b>${nm}</b>${e.n ? ` · ${e.n} left on an older version` : ''}`;
        const s = sourceState(e.kind, e.id);
        return `<div class="vu-ev"><span class="vu-dot is-${e.type}"></span><span class="tx cq-body2-reg"><span>${txt}</span><span class="cq-caption-reg">${LABEL[e.kind]} · ${ago(e.t)}</span></span>
          ${s && s.old.length ? `<button class="cq-btn cq-btn--tonal cq-btn--sm" data-upreview="${K(e.kind, e.id)}">Review updates</button>` : ''}</div>`;
      }).join('')}</div>`
    : `<div class="vu-empty cq-body2-reg"><b>No activity yet</b>Versions published on Integrations and Model hub, and updates you put off, show up here.</div>`;
}
function refreshUpdates() { if (UP.root) renderUpdates(); }
function mountUpdatesPage(root) {
  UP.root = root;
  root.innerHTML = `
    <div class="vu-stats" id="vuStats"></div>
    <div class="vu-tabs" id="vuTabs" role="tablist"></div>
    <div class="vu-filters" id="vuFilters">
      <div class="vu-chips" id="vuKinds"></div>
      <label class="cq-search vu-search"><svg class="cq-ic" width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="9" cy="9" r="5.5" stroke="currentColor" stroke-width="1.5"/><path d="m13.2 13.2 3.3 3.3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
        <input id="vuQ" class="cq-body2-reg" type="search" placeholder="Search by name" aria-label="Search versions"></label>
    </div>
    <div class="vu-body" id="vuBody"></div>`;
  root.querySelector('#vuQ').addEventListener('input', e => { UP.q = e.target.value.trim().toLowerCase(); renderUpdates(); });
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-uptab]'); if (t) { UP.tab = t.dataset.uptab; return renderUpdates(); }
    const c = e.target.closest('[data-upkind]'); if (c) { UP.kind = c.dataset.upkind; return renderUpdates(); }
    const r = e.target.closest('[data-upreview]');
    if (r) { e.stopPropagation(); const x = splitK(r.dataset.upreview); return cascade(x.kind, x.id, { onClose: refreshUpdates }); }
    const g = e.target.closest('[data-uptoggle]');
    if (g) { const k = g.dataset.uptoggle; upOpen.has(k) ? upOpen.delete(k) : upOpen.add(k); renderUpdates(); }
  });
  root.addEventListener('keydown', e => { const g = e.target.closest('[data-uptoggle]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); g.click(); } });
  renderUpdates();
}
/* a nudge toward the profile menu, where Version updates lives */
function pulseBell() {
  const a = document.querySelector('.cq-pm-trigger'); if (!a || !motionOn()) return;
  a.classList.remove('lx-up__pulse'); void a.offsetWidth; a.classList.add('lx-up__pulse');
}

/* ── SYNC: each page is its own frame, so what one publishes is shared
   through the shell and replayed by the others ── */
let PUBS = [];
const pubKey = p => `${p.kind}:${p.id}@${p.ver.v}`;
const appliedPubs = new Set();
function shareState() { if (window.parent !== window) parent.postMessage({ cqShare: { lxPubs: PUBS, lxLog: LOG } }, '*'); }
function recordPub(kind, id, ver) {
  const p = { kind, id, ver: clone(ver) };
  if (appliedPubs.has(pubKey(p))) return;
  appliedPubs.add(pubKey(p)); PUBS.push(p);
  logEvent({ type: 'publish', kind, id, v: ver.v });
}
function applyShared(sh) {
  let changed = false;
  (sh.lxPubs || []).forEach(p => {
    const key = pubKey(p); if (appliedPubs.has(key)) return;
    appliedPubs.add(key); PUBS.push(p);
    if (p.kind === 'integration' && host.intg && host.intg.apply) { if (host.intg.apply(p.id, clone(p.ver))) changed = true; return; }
    const e = ent(p.kind, p.id); if (!e || e.versions.some(x => x.v === p.ver.v)) return;
    e.versions.push(clone(p.ver)); e.versions.sort((a, b) => a.v - b.v);
    changed = true;
    host.onChange && host.onChange(p.kind, p.id, p.ver.v);
  });
  const have = new Set(LOG.map(evKey));
  (sh.lxLog || []).forEach(ev => { if (!have.has(evKey(ev))) { LOG.push(ev); have.add(evKey(ev)); changed = true; } });
  LOG.sort((a, b) => b.t - a.t);
  if (changed) { host.onSync && host.onSync(); refreshUpdates(); }
}
window.addEventListener('message', e => { const sh = e.data && e.data.cqShared; if (sh && (sh.lxPubs || sh.lxLog)) applyShared(sh); });
