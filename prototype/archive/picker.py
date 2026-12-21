"""Archived items inside the builders' right-panel pickers.

The assistant builder (assistants.html) and the agent builder (the LX builder,
carried by agents, assistants, automations, tools, integrations, model-hub and
version-updates) each get a "Show archived" switch under their options: tools,
skills, guardrails, context and model. Archived artifacts never mix with the
ones you can pick, and a search never shows them: archived means hidden. A
small "Show archived" switch at the foot of each dropdown (off by default, no
counts) lists the archived items that match the search, each with Restore,
which brings the item back and adds it.

Called from apply.py with its sub() helper, so every patch must match exactly
once.
"""

# ── Assistant builder ────────────────────────────────────────────────────────
AS_DATA = r"""
/* Archived library items: kept out of the pickers' options, reachable only through each picker's Show archived switch */
const PA_DAY = 864e5;
const AS_ARCH = {
  tools: [{ id: 't21', name: 'Fax sender', desc: 'Sends documents to fax numbers through the e-fax gateway.', type: 'API', mk: 'mail', by: 'Maya Iyer', at: Date.now() - 12 * PA_DAY, sub: 'email' },
    { id: 't22', name: 'Legacy claims API', desc: 'Reads claims from the old mainframe export.', type: 'API', mk: 'db', by: 'Ethan Morales', at: Date.now() - 41 * PA_DAY, sub: 'struct' }],
  skills: [{ id: 's7', name: 'Claim triage (old)', desc: 'Sorted claims by urgency before Claim Analyzer took over.', by: 'Lina Patel', at: Date.now() - 23 * PA_DAY },
    { id: 's8', name: 'Letter drafter', desc: 'Drafted customer letters from a fixed template.', by: 'Savio Govindu', at: Date.now() - 64 * PA_DAY }],
  guards: [{ id: 'g15', name: 'PII masking (legacy)', desc: 'Masked personal details with asterisks. Replaced by PII redaction.', type: 'Prompt', tone: 'red', by: 'Sana', at: Date.now() - 9 * PA_DAY },
    { id: 'g16', name: 'Profanity blocklist', desc: 'Blocked a fixed list of words. Replaced by Toxicity filter.', type: 'Code', tone: 'orange', by: 'Veda', at: Date.now() - 30 * PA_DAY },
    { id: 'g17', name: 'Medical advice block', desc: 'Refused any question about treatment.', type: 'Prompt', tone: 'pink', by: 'Maya', at: Date.now() - 87 * PA_DAY }],
  ctx: [{ id: 'b5', name: 'Claims FAQ 2025', desc: 'Last year’s help-centre answers for claims.', n: 14, by: 'Savio Govindu', at: Date.now() - 18 * PA_DAY }],
  model: [{ id: 'm90', name: 'Claims Classifier', sub: 'gpt-3.5-turbo', p: 'openai', by: 'Anika', at: Date.now() - 51 * PA_DAY }]
};
const PA_NOUN = { tools: ['tool', 'tools'], skills: ['skill', 'skills'], guards: ['guardrail', 'guardrails'], ctx: ['context bundle', 'context bundles'], model: ['model', 'models'] };
"""

AS_FNS = r"""
/* "Show archived" at the foot of a picker: off by default, and only then do archived items show */
function asPa(k, ic) {
  if (!window.CQArchive) return '';
  const items = AS_ARCH[k] || [];
  return CQArchive.pick({ id: 'as-' + k, noun: PA_NOUN[k][0], plural: PA_NOUN[k][1], q: st.mq, on: !!st.paOpen,
    items: items.map(x => ({ v: x.id, name: x.name, ver: verOf(x.id), icon: ic(x), at: x.at, by: x.by })) });
}
function asRestore(id) {
  const k = st.node, list = AS_ARCH[k] || [], i = list.findIndex(x => x.id === id); if (i < 0) return;
  const x = list.splice(i, 1)[0];
  ({ tools: TOOLS, skills: SKILLS, guards: GUARDS, ctx: BUNDLES, model: MODELS })[k].push(x);
  if (k === 'model') { st.listOpen = false; commit(a => { a.model = id; }); }
  else commit(a => { if (!a[k].includes(id)) a[k] = a[k].concat(id); });
  st.focusMq = k !== 'model'; renderPanel();
  const pl = PA_NOUN[k][1];
  toast(`Restored ${x.name} and added it. It’s back in ${pl[0].toUpperCase() + pl.slice(1)}.`);
}
function renderPanel() {"""


def assistants(s, sub):
    p = 'assistants'
    s = sub(s, "const ARTS = [['Customer Glossary'", AS_DATA + "const ARTS = [['Customer Glossary'", p)
    s = sub(s, "\nfunction renderPanel() {", AS_FNS, p)
    s = sub(s, "  st.node = k; st.listOpen = !(MULTI.includes(k) && cur()[k] && cur()[k].length); st.mq = '';",
            "  st.node = k; st.listOpen = !(MULTI.includes(k) && cur()[k] && cur()[k].length); st.mq = ''; st.paOpen = false;", p)
    # the switch starts off each time a panel opens
    s = sub(s, """function openSide(k) {
  ag.side = k;""", """function openSide(k) {
  ag.side = k; Object.keys(AG_PA).forEach(x => { delete AG_PA[x]; });""", p)
    # model list: the switch sits above View all
    s = sub(s, """.join('') || '<div class="asp-empty">No models match. Try View all.</div>'}
        <button class="as-link asp-all" data-asp="hub">""",
            """.join('') || '<div class="asp-empty">No models match. Try View all.</div>'}${asPa('model', x => prov(x.p))}
        <button class="as-link asp-all" data-asp="hub">""", p)
    # multi pickers: a search looks through the whole library, not just the five shown first
    s = sub(s, "    const rows = conf.src.concat(extra).filter(x => !q || x.name.toLowerCase().includes(q));",
            "    const rows = (q ? conf.all : conf.src.concat(extra)).filter(x => !q || x.name.toLowerCase().includes(q));", p)
    s = sub(s, """.join('') || '<div class="asp-empty">Nothing matches.</div>'}
      ${conf.view ?""",
            """.join('') || '<div class="asp-empty">Nothing matches.</div>'}${asPa(k, conf.ic)}
      ${conf.view ?""", p)
    s = sub(s, """    if (P.contains(e.target)) {
      const a = cur();""", """    if (P.contains(e.target)) {
      const a = cur();
      const pt = e.target.closest('[data-pa-tog]');
      if (pt) { st.paOpen = pt.getAttribute('aria-checked') !== 'true'; st.focusMq = false; renderPanel(); const h = P.querySelector('[data-pa-tog]'); if (h) { h.focus({ preventScroll: true }); if (st.paOpen) h.closest('.cq-pa').scrollIntoView({ block: 'nearest' }); } return; }
      const pr = e.target.closest('[data-pa-restore]'); if (pr) return asRestore(pr.dataset.paRestore);""", p)
    return s


# ── Agent builder (shared LX builder) ────────────────────────────────────────
AG_DATA = r"""
/* Archived library items the agent builder's pickers keep out of their options (see Show archived).
   Tools and models also read the shared archive, so a tool archived on the Tools page shows up here. */
const AG_DAY = 864e5;
const AG_ARCH = {
  guards: [{ v: 'PII masking (legacy)', at: Date.now() - 9 * AG_DAY, by: 'Sana Qureshi' }, { v: 'Profanity blocklist', at: Date.now() - 30 * AG_DAY, by: 'Veda Rao' },
    { v: 'Read-only data (v1)', at: Date.now() - 72 * AG_DAY, by: 'Arjun Mehta' }],
  skills: [{ v: 'Sentiment scoring (old)', at: Date.now() - 16 * AG_DAY, by: 'Priya Nair' }, { v: 'Translation', at: Date.now() - 44 * AG_DAY, by: 'Daniel Kim' }],
  tools: [{ id: 'TL-90', name: 'fax-sender', desc: 'Sends a document to a fax number through the e-fax gateway.', ttype: 'api', at: Date.now() - 12 * AG_DAY, by: 'Maya Rodriguez' },
    { id: 'TL-91', name: 'legacy-claims-reader', desc: 'Reads claims from the old mainframe export.', ttype: 'nl2sql', at: Date.now() - 38 * AG_DAY, by: 'Ravi Krishnan' }],
  model: [{ id: 'mx-legacy', name: 'Atlas Reasoner (2024)', provider: 'openai', vendorModel: 'o1-mini', at: Date.now() - 55 * AG_DAY, by: 'Ada Byron' }]
};
const AG_PA = {};
const agArchived = (kind, id) => !!(window.CQArchive && CQArchive.has(kind, kind === 'tool' ? K('tool', id) : id));
/* archived items for one picker: the builder's own, plus the shared archive's for tools and models */
function agArchItems(k) {
  if (k === 'skills' || k === 'guard') { const key = k === 'skills' ? 'skills' : 'guards'; return AG_ARCH[key].map(x => ({ v: x.v, name: x.v, icon: agUse(ARMS[k].ic), at: x.at, by: x.by })); }
  const kind = k === 'tools' ? 'tool' : 'model', ids = new Set(all(kind).map(e => e.id));
  const shared = window.CQArchive ? CQArchive.list(kind).map(r => ({ id: kind === 'tool' ? String(r.key).replace(/^tool:/, '') : r.key, r })).filter(x => ids.has(x.id))
    .map(x => ({ v: x.id, name: x.r.name, ver: x.r.ver, icon: kind === 'tool' ? logoOf('tool', x.id) : agUse(ARMS.model.ic), at: x.r.at, by: x.r.by })) : [];
  return shared.concat(AG_ARCH[k === 'tools' ? 'tools' : 'model'].map(x => ({ v: x.id, name: x.name, ver: 'v1', icon: agUse(ARMS[k].ic), at: x.at, by: x.by })));
}
/* "Show archived" at the foot of a picker: off by default, and only then do archived items show */
function agPa(k, q) {
  if (!window.CQArchive) return '';
  const id = 'ag-' + k, noun = { tools: ['tool', 'tools'], skills: ['skill', 'skills'], guard: ['guardrail', 'guardrails'], model: ['model', 'models'] }[k];
  return CQArchive.pick({ id, noun: noun[0], plural: noun[1], q, on: !!AG_PA[id], items: agArchItems(k) });
}
/* Restore: back into the library, then picked */
function agRestore(k, v) {
  const c = ag.d.cfg;
  if (k === 'skills' || k === 'guard') {
    const key = k === 'skills' ? 'skills' : 'guards', list = AG_ARCH[key], i = list.findIndex(x => x.v === v); if (i < 0) return;
    list.splice(i, 1); (k === 'skills' ? SKILL_OPTS : GUARD_OPTS).push(v); c[key] = (c[key] || []).filter(x => x !== v).concat(v);
    return `Restored ${v} and added it. It’s back in ${k === 'skills' ? 'Skills' : 'Guardrails'}.`;
  }
  const kind = k === 'tools' ? 'tool' : 'model', own = AG_ARCH[k === 'tools' ? 'tools' : 'model'], i = own.findIndex(x => x.id === v);
  let name;
  if (i >= 0) { const x = own.splice(i, 1)[0]; name = x.name;
    window.LX.ensure(kind, x.id, kind === 'tool' ? { name: x.name, desc: x.desc, ttype: x.ttype } : { name: x.name, provider: x.provider, vendorModel: x.vendorModel, temp: '0.7' }, 1); }
  else { const r = CQArchive.restore(kind, kind === 'tool' ? K('tool', v) : v); if (!r) return; name = r.name; }
  if (kind === 'model') pinsOf(c, 'model').forEach(p => delete c.pins[p]);
  c.pins[K(kind, v)] = latest(kind, v).v;
  return `Restored ${name} and ${kind === 'model' ? 'picked it' : 'added it'}. It’s back in ${kind === 'tool' ? 'Tools' : 'Model hub'}.`;
}
if (window.CQArchive) CQArchive.onChange(() => { if (typeof ag !== 'undefined' && ag && ag.side) renderSide(); });
"""


def agents_builder(s, sub, p):
    # the helpers need ARMS, so they go right after it
    s = sub(s, "const LEFT = ['model', 'instr', 'ctx'], RIGHT = ['tools', 'skills', 'guard'], ROW_Y = [0, 125, 250];",
            "const LEFT = ['model', 'instr', 'ctx'], RIGHT = ['tools', 'skills', 'guard'], ROW_Y = [0, 125, 250];" + AG_DATA, p)
    # comboHtml takes the switch as o.pa, at the foot of its menu
    s = sub(s, """      || `<p class="cq-combo__empty">No ${esc(o.noun || 'tool')} called “${esc(st.q)}”. Use ${esc(o.create)} to make one.</p>`}</div>""",
            """      || `<p class="cq-combo__empty">No ${esc(o.noun || 'tool')} called “${esc(st.q)}”. Use ${esc(o.create)} to make one.</p>`}${o.pa ? o.pa() : ''}</div>""", p)
    # model list
    s = sub(s, """    body.innerHTML = `<div class="ag-sec">${label('Select model', true)}<div class="ag-list">${all('model').map(m => `""",
            """    body.innerHTML = `<div class="ag-sec">${label('Select model', true)}<div class="ag-list">${all('model').filter(m => !agArchived('model', m.id) || cur === K('model', m.id)).map(m => `""", p)
    s = sub(s, """<span class="sub">${esc(latest('model', m.id).cfg.vendorModel)}</span>${tick}</button>`).join('')}</div></div>""",
            """<span class="sub">${esc(latest('model', m.id).cfg.vendorModel)}</span>${tick}</button>`).join('')}</div>${agPa('model', '')}</div>""", p)
    # tools combo: archived tools leave the options (unless this agent already uses one) and only show with the switch on
    s = sub(s, """${comboHtml('agTools', all('tool').map(t => ({""",
            """${comboHtml('agTools', all('tool').filter(t => !agArchived('tool', t.id) || mine.includes(K('tool', t.id))).map(t => ({""", p)
    s = sub(s, """{ placeholder: 'Select', search: 'Search tools', create: 'New tool' })}""",
            """{ placeholder: 'Select', search: 'Search tools', create: 'New tool', pa: () => agPa('tools', (COMBO.agTools || {}).q) })}""", p)
    s = sub(s, """{ placeholder: 'Select', search: 'Search ' + noun + 's', create: 'New ' + noun, noun })}""",
            """{ placeholder: 'Select', search: 'Search ' + noun + 's', create: 'New ' + noun, noun, pa: () => agPa(k, (COMBO[cid] || {}).q) })}""", p)
    # clicks: the Show archived switch and Restore come before the combo's own handling
    s = sub(s, """$id('agSBody').addEventListener('click', e => {
  if (!ag) return;
  const c = ag.d.cfg;""", """$id('agSBody').addEventListener('click', e => {
  if (!ag) return;
  const c = ag.d.cfg;
  const pt = e.target.closest('[data-pa-tog]');
  if (pt) { const id = pt.closest('[data-pa]').dataset.pa; AG_PA[id] = pt.getAttribute('aria-checked') !== 'true'; renderSide();
    const h = document.querySelector(`[data-pa="${id}"] [data-pa-tog]`); if (h) { h.focus({ preventScroll: true }); if (AG_PA[id]) h.closest('.cq-pa').scrollIntoView({ block: 'nearest' }); } return; }
  const pr = e.target.closest('[data-pa-restore]');
  if (pr) { const k = pr.closest('[data-pa]').dataset.pa.slice(3), msg = agRestore(k, pr.dataset.paRestore); renderSide();
    const cid = { tools: 'agTools', skills: 'agSkills', guard: 'agGuards' }[k]; if (cid) comboFocus(cid); agChanged(); if (msg) toast(msg); return; }""", p)
    # typing filters in place: shown archived rows re-match too
    s = sub(s, """    em.hidden = !!n; em.textContent = `Nothing matches “${e.target.value.trim()}”. Use New tool to make it.`;""",
            """    const nn = { agTools: 'tool', agSkills: 'skill', agGuards: 'guardrail' }[id] || 'tool';
    em.hidden = !!n; em.textContent = `Nothing matches “${e.target.value.trim()}”. Use New ${nn} to make it.`;
    const pa = box.querySelector('[data-pa]'); if (pa) { pa.before(em); if (window.CQArchive) CQArchive.pickFilter(pa, q); }""", p)
    return s


AG_PAGES = ['agents', 'assistants', 'automations', 'tools', 'integrations', 'model-hub', 'version-updates']
