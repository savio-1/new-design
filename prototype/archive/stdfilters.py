"""One filter bar on every list page, and the marketplace mark.

Every list page gets the same filters in the same order (fbar.html):
    Type · Status · Tags · Created by · time range
then whatever view controls it already had (Sort by, Group by), with
Archived and the view switch on the right. Type replaces the type
sidebars (Agents, Models, Automations' Job/Live); Status holds drafts,
"From marketplace" and a page's own run states.

Artifacts brought in from the marketplace carry a Marketplace tag beside
their workspace version on cards and rows. The details panel shows where
each came from and names both versions: the marketplace's and the
workspace's.
"""
import os
import re

TYPE_NOTE = '/* standard filters (stdfilters.py) */'


def ap_head(s, sub, page):
    """The details panel, on every page that has it: a Marketplace tag, and the source block under the description."""
    if 'const tags = (o.tags || []).map(t => `<span class="ap-tag"' not in s:
        return s
    s = sub(s, "    const tags = (o.tags || []).map(t => `<span class=\"ap-tag\" data-tone=\"${esc(t.tone || 'blue')}\">${esc(t.t)}</span>`).join('');\n",
            "    const mk = window.CQMkt && o.key ? CQMkt.of(o.key) : null;\n"
            "    const tags = (o.tags || []).map(t => `<span class=\"ap-tag\" data-tone=\"${esc(t.tone || 'blue')}\">${esc(t.t)}</span>`).join('') + (mk ? CQMkt.ptag() : '');\n", page)
    s = sub(s, "          ${o.desc ? `<p class=\"ap-desc\">${esc(o.desc)}</p>` : ''}\n        </div>\n      </div>\n      ${actions(o.title, BUILT(o))}",
            "          ${o.desc ? `<p class=\"ap-desc\">${esc(o.desc)}</p>` : ''}\n          ${mk ? CQMkt.strip(mk, o.ver) : ''}\n        </div>\n      </div>\n      ${actions(o.title, BUILT(o))}", page)
    return s


def lx_list(s, sub, page):
    """Tools (the shared LX list): Type and Status replace Created by and Status; Sort stays."""
    if 'function renderListBar()' not in s:
        return s
    s = sub(s, "function renderListBar() {\n",
            "function lpFB(kind, items) {\n"
            "  LP.fbItems = items;\n"
            "  if (!LP.fb) {\n"
            "    CQMkt.seed(all(kind).map(e => K(kind, e.id)));\n"
            "    const ty = e => latest(kind, e.id).cfg.ttype;\n"
            "    LP.fb = CQFB({ types: () => [...new Set(LP.fbItems.map(ty))].filter(Boolean).map(t => [t, TTYPE[t] || t, logoOf(kind, LP.fbItems.find(e => ty(e) === t).id)]).sort((a, b) => a[1].localeCompare(b[1])),\n"
            "      people: () => [...new Set(LP.fbItems.map(e => vers(kind, e.id)[0].by))].sort(), onChange: renderList });\n"
            "  }\n"
            "  return LP.fb;\n"
            "}\n"
            "function renderListBar() {\n", page)
    s = sub(s, "  let list = items.filter(e => (LP.filter === 'all' || e.draft) && (!LP.by || creator(e) === LP.by) && (!LP.q || nameOf(kind, e.id).toLowerCase().includes(LP.q)));",
            "  const fb = lpFB(kind, items);\n"
            "  let list = items.filter(e => fb.match({ type: latest(kind, e.id).cfg.ttype, st: CQFB.st(K(kind, e.id), !!e.draft), by: creator(e), days: CQFB.days(latest(kind, e.id).date) }) && (!LP.q || nameOf(kind, e.id).toLowerCase().includes(LP.q)));", page)
    s = sub(s, "        ${lpDrop('by', 'Created by: ' + (LP.by || 'Anyone'), [['', 'Anyone'], ...people.map(p => [p, p])], LP.by, 'data-lpby')}\n"
               "        ${lpDrop('status', 'Status: ' + (LP.filter === 'drafts' ? `Drafts (${drafts.length})` : 'All'), LP_STATUS.map(([k, l]) => [k, k === 'drafts' ? `${l} (${drafts.length})` : l]), LP.filter, 'data-lpf')}\n",
            "        <span class=\"cq-fb-slot\"></span>\n", page)
    s = sub(s, "    </div></div>`;\n  tcSide();\n", "    </div></div>`;\n  if (live) fb.mount(root.querySelector('.cq-fb-slot'));\n  tcSide();\n", page)
    s = sub(s, "${list.length ? list.map(lpRow).join('') : `<div class=\"vu-empty cq-body2-reg\"><b>${LP.filter === 'drafts' ? 'No drafts' : 'Nothing matches'}</b>${LP.filter === 'drafts' ? 'Drafts saved from Version updates show up here.' : 'Try another search or filter.'}</div>`}",
            "${list.length ? list.map(lpRow).join('') : `<div class=\"vu-empty cq-body2-reg\"><b>Nothing matches</b>Try another search, or clear a filter.</div>`}", page)
    s = sub(s, '<span class="vu-tag" title="Published version">${esc(l.tag)}</span>',
            '<span class="vu-tag" title="Workspace version">${esc(l.tag)}</span>${window.CQMkt ? CQMkt.tag(K(kind, e.id)) : \'\'}', page)
    return s


def agents(s, sub):
    p = 'agents'
    s = sub(s, "const fx = e => ({ tags: tagsOf(e), by: L.vers('agent', e.id)[0].by, days: CQFB.days(L.latest('agent', e.id).date) });",
            "const fx = e => ({ type: typeOf(e), st: CQFB.st('agent:' + e.id, !!e.draft), tags: tagsOf(e), by: L.vers('agent', e.id)[0].by, days: CQFB.days(L.latest('agent', e.id).date) });", p)
    # Type is a filter now, so the type sidebar goes
    s = sub(s, "  side(st.tab === 'workspace' ? items : []);\n", "  { const sd = document.querySelector('nav.cq-page__sidebar#agSide'); if (sd) sd.remove(); }\n", p)
    s = sub(s, "const FB = CQFB({ tags: () => uniq(live.flatMap(tagsOf)), people: () => uniq(live.map(e => fx(e).by)), onChange: render });",
            "CQMkt.seed(L.all('agent').map(e => 'agent:' + e.id));\n"
            "const FB = CQFB({ types: () => ['agent', 'orch', 'remote'].map(t => [t, TYPES[t].plural, TYPES[t].ic]), tags: () => uniq(live.flatMap(tagsOf)), people: () => uniq(live.map(e => fx(e).by)), onChange: render });", p)
    s = sub(s, "  st.tab = 'workspace'; st.type = 'remote'; st.q = '';", "  st.tab = 'workspace'; st.q = '';", p)
    s = sub(s, '<span class="agl-ver">${esc(l.tag)}</span>${d ? `', '<span class="agl-ver">${esc(l.tag)}</span>${CQMkt.tag(key)}${d ? `', p, 2)
    return s


def assistants(s, sub):
    p = 'assistants'
    s = sub(s, "const FB = CQFB({ tags: () => asUniq(asLive.flatMap(asTags)), people: () => asUniq(asLive.map(a => a.by)), onChange: () => renderList() });",
            "const FB = CQFB({ status: [['live', 'Live'], ['offline', 'Offline']], tags: () => asUniq(asLive.flatMap(asTags)), people: () => asUniq(asLive.map(a => a.by)), onChange: () => renderList() });", p)
    # the assistants are seeded after this script's top level runs, so they're handed over on first render
    s = sub(s, "function renderList() {\n  const all = Object.values(AS)",
            "function renderList() {\n  if (!asSeeded && Object.keys(AS).length) { asSeeded = true; CQMkt.seed(Object.values(AS).filter(a => !a.isNew).map(a => 'assistant:' + a.id)); }\n  const all = Object.values(AS)", p)
    s = sub(s, "let asLive = [];\n", "let asLive = [], asSeeded = false;\n", p)
    s = sub(s, "FB.match({ tags: asTags(a), by: a.by, days: asDays(a) })",
            "FB.match({ st: CQFB.st('assistant:' + a.id, a.status === 'draft' || !!(a.lx && L.ent('assistant', a.id) && L.ent('assistant', a.id).draft), [a.status]), tags: asTags(a), by: a.by, days: asDays(a) })", p)
    s = sub(s, '<span class="as-card__state">', "${CQMkt.tag('assistant:' + a.id)}<span class=\"as-card__state\">", p)
    return s


def automations(s, sub, before_last):
    p = 'automations'
    s = sub(s, "  return AUTOS.map((a, i) => ({ a, i })).filter(({ a }) =>\n"
               "    !auArch(a) && inScope(a) &&\n"
               "    (auState.type === 'all' || a.type === auState.type) &&\n"
               "    (!auState.tags.size || a.tags.some(t => auState.tags.has(t))) &&\n"
               "    (!auState.by.size || auState.by.has(a.by)) &&\n"
               "    a.lastN <= WHEN_MAX[auState.when] &&\n",
            "  return AUTOS.map((a, i) => ({ a, i })).filter(({ a, i }) =>\n"
            "    !auArch(a) &&\n"
            "    (!window.AUFB || AUFB.match({ type: a.type, st: CQFB.st('auto:' + i, a.status === 'Draft', [a.status, ...(isRunning(a) ? ['running'] : []), ...(a.pending > 0 ? ['waiting'] : [])]), tags: a.tags, by: a.by, days: a.lastN / 1440 })) &&\n", p)
    # the sidebar only holds the marketplace's categories now
    s = sub(s, "  $('sideAutos').hidden = market;\n  $('sideType').hidden = market;\n",
            "  $('sideAutos').hidden = true;\n  $('sideType').hidden = true;\n  $('sideAutos').parentNode.style.display = market ? '' : 'none';\n", p)
    s = sub(s, '      <span class="au-card__name cq-body1-med cq-truncate">${esc(a.name)}</span>\n',
            '      <span class="au-card__nm"><span class="au-card__name cq-body1-med cq-truncate">${esc(a.name)}</span>${CQMkt.tag(\'auto:\' + i)}</span>\n', p)
    s = sub(s, '        <span class="cq-body2-med cq-truncate">${esc(a.name)}</span>\n        <span class="au-row__desc',
            '        <span class="au-row__nm"><span class="cq-body2-med cq-truncate">${esc(a.name)}</span>${CQMkt.tag(\'auto:\' + i)}</span>\n        <span class="au-row__desc', p)
    s = before_last(s, '</body>', """<script>
/* standard filters: Type (Job / Live) and Status join Tags, Created by and time */
(function () {
  CQMkt.seed(AUTOS.map((a, i) => 'auto:' + i));
  const ic = n => `<svg class="cq-ic" width="16" height="16" viewBox="0 0 16 16"><use href="#i-${n}"/></svg>`;
  window.AUFB = CQFB({ types: () => [['Job', 'Job', ic('clock')], ['Live', 'Live', ic('bolt')]],
    status: [['Active', 'Active'], ['Paused', 'Paused'], ['running', 'Running now'], ['waiting', 'Waiting for approval']],
    tags: () => ALL_TAGS, people: () => ALL_BY, onChange: renderAutos });
  const bar = document.querySelector('#paneAutomations .au-filters');
  bar.querySelectorAll(':scope > .cq-filter-group').forEach(g => { g.style.display = 'none'; });
  AUFB.place(bar.querySelector('.au-filters__end'));
  const side = document.getElementById('sideAutos').parentNode;
  if (!document.getElementById('paneAutomations').hidden) side.style.display = 'none';
  renderAutos();
})();
</script>
""", p)
    return s


def integrations(s, sub, before_last):
    p = 'integrations'
    s = sub(s, "    if (window.CQArchive && CQArchive.has('integration', it.id)) return false;\n",
            "    if (window.CQArchive && CQArchive.has('integration', it.id)) return false;\n"
            "    if (window.IVFB && !IVFB.match({ type: it.lg, st: CQFB.st('integration:' + it.id, !!(typeof ENT !== 'undefined' && ENT[it.id] && ENT[it.id].draft)), tags: [subOf(it.sub).label], by: it.creator, days: CQFB.days(it.connected) })) return false;\n", p)
    s = sub(s, "Draft ${esc(d.tag || '')}</span>` : ''}`);",
            "Draft ${esc(d.tag || '')}</span>` : ''}${window.CQMkt ? CQMkt.tag('integration:' + it.id) : ''}`);", p)
    s = sub(s, '<span class="cq-badge vx-ver vx-ver--old">${esc(x.tag)}</span>',
            '<span class="cq-badge vx-ver vx-ver--old">${esc(x.tag)}</span>${window.CQMkt ? CQMkt.tag(\'integration:\' + it.id) : \'\'}', p)
    s = before_last(s, '</body>', """<script>
/* standard filters: Type (the app) and Status replace Created by and App; Sort and Group stay */
(function () {
  CQMkt.seed(LIVE.map(it => 'integration:' + it.id));
  const uniq = a => [...new Set(a)].sort((x, y) => x.localeCompare(y));
  window.IVFB = CQFB({ types: () => { const seen = {}; LIVE.forEach(it => { seen[it.lg] = seen[it.lg] || it.appLabel; }); return Object.keys(seen).map(k => [k, seen[k], mark(k)]).sort((a, b) => a[1].localeCompare(b[1])); },
    tags: () => uniq(LIVE.map(it => subOf(it.sub).label)), people: () => uniq(LIVE.map(it => it.creator)), onChange: renderTable });
  ['createdByBtn', 'appBtn'].forEach(id => { const b = document.getElementById(id); if (b) b.parentNode.style.display = 'none'; });
  const sort = document.getElementById('sortByBtn');
  IVFB.place(sort.parentNode);
  renderTable();
})();
</script>
""", p)
    return s


def model_hub(s, sub, before_last):
    p = 'model-hub'
    s = sub(s, "    if (window.CQArchive && CQArchive.has('model', m.lxId)) return false;\n",
            "    if (window.CQArchive && CQArchive.has('model', m.lxId)) return false;\n"
            "    if (window.MHFB && !MHFB.match({ type: m.provider, st: CQFB.st('model:' + m.lxId, !!(window.LX && LX.ent('model', m.lxId) && LX.ent('model', m.lxId).draft)), tags: m.tags, by: m.author, days: CQFB.days(m.updatedAt) })) return false;\n", p)
    s = sub(s, "`$1<span class=\"mx-ver\">${esc(verOf(m))}</span>`);",
            "`$1<span class=\"mx-ver\">${esc(verOf(m))}</span>${window.CQMkt ? CQMkt.tag('model:' + m.lxId) : ''}`);", p)
    s = before_last(s, '</body>', """<script>
/* standard filters: Type (the provider) and Status join Tags, Created by and time; the provider sidebar goes */
(function () {
  CQMkt.seed(MODELS.map(m => 'model:' + m.lxId));
  const uniq = a => [...new Set(a)].sort((x, y) => x.localeCompare(y));
  window.MHFB = CQFB({ types: () => PROVIDERS.filter(p => p.id !== 'all' && MODELS.some(m => m.provider === p.id)).map(p => [p.id, p.name, logoHTML(p.logo, 16)]),
    tags: () => uniq(MODELS.flatMap(m => m.tags)), people: () => uniq(MODELS.map(m => m.author)), onChange: () => renderCards() });
  ['tagsDropdown', 'peopleDropdown', 'dateDropdown'].forEach(id => { const b = document.getElementById(id); if (b) b.closest('.filter-group').style.display = 'none'; });
  const left = document.querySelector('.filter-left');
  left.insertBefore(MHFB.el, left.firstChild);
  state.provider = 'all';
  const nav = document.getElementById('providerNav'); if (nav) nav.style.display = 'none';
  if (typeof renderTitle === 'function') renderTitle();
  renderCards();
})();
</script>
""", p)
    return s


def skills(s, sub, before_last, ds_css):
    p = 'skills'
    s = sub(s, "    if (window.CQArchive && CQArchive.has('skill', s.name)) return false;\n",
            "    if (window.CQArchive && CQArchive.has('skill', s.name)) return false;\n"
            "    if (window.SKFB && !SKFB.match({ type: s.type, st: CQFB.st('skill:' + s.name, false, [s.published && 'shared', s.official && 'official'].filter(Boolean)), by: (PEOPLE[s.by] || {}).name, days: CQFB.days(s.updatedAt) })) return false;\n", p)
    s = sub(s, "['Source', s.official ? 'Cogentiq skill' : 'Workspace skill']",
            "['Source', s.official ? 'Cogentiq skill' : window.CQMkt && CQMkt.of('skill:' + s.name) ? 'Marketplace · ' + AP.esc(CQMkt.of('skill:' + s.name).pub) : 'Workspace skill']", p)
    s = sub(s, "const badgeHTML = s => s.official ? `<span class=\"skill-badge\">Cogentiq skill</span>` : '';",
            "const badgeHTML = s => (s.official ? `<span class=\"skill-badge\">Cogentiq skill</span>` : '') + (window.CQMkt ? CQMkt.tag('skill:' + s.name) : '');", p)
    s = before_last(s, '</body>', '<style id="cqFbarDs">' + ds_css + """
.filter-left .cq-fbar .cq-body2-reg, .filter-left .cq-fbar .cq-dropdown { font: 400 14px/20px var(--font-geist); letter-spacing: -.56px; }
.skill-card .cq-mkt { margin-left: 6px; }
</style>
<script>
/* standard filters: Type and Status join Created by and time.
   A marketplace skill's panel offers to add it; once added it's a workspace
   skill at v1.0.0, marked as from the marketplace with its marketplace version. */
(function () {
  CQMkt.seed(SKILLS.filter(s => !s.official).map(s => 'skill:' + s.name));
  const uniq = a => [...new Set(a.filter(Boolean))].sort((x, y) => x.localeCompare(y));
  window.SKFB = CQFB({ types: () => uniq(activeList().map(s => s.type)).map(t => [t, t]),
    status: [['shared', 'Shared to marketplace'], ['official', 'Cogentiq skills']],
    people: () => uniq(activeList().map(s => (PEOPLE[s.by] || {}).name)), onChange: render });
  ['peopleDropdown', 'dateDropdown'].forEach(id => { const b = document.getElementById(id); if (b) b.closest('.filter-group').style.display = 'none'; });
  const left = document.querySelector('.filter-left');
  left.insertBefore(SKFB.el, left.firstChild);
  const base = openPanel;
  openPanel = function (i) {
    base(i);
    if (state.tab !== 'marketplace') return;
    const s = activeList()[i], act = document.querySelector('.ap-panel.is-open .ap-actions');
    if (!s || !act) return;
    const have = SKILLS.some(x => x.name === s.name);
    act.innerHTML = have ? '<button class="ap-btn ap-btn--secondary" disabled>Already in your workspace</button>'
      : `<button class="ap-btn ap-btn--primary" data-skadd><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><use href="#ds-plus"/></svg>Add to workspace</button>`;
    const b = act.querySelector('[data-skadd]');
    if (b) b.addEventListener('click', e => {
      e.stopPropagation();
      const copy = Object.assign({}, s, { version: 'v1.0.0', updatedAt: new Date(), published: false });
      SKILLS.push(copy);
      CQMkt.set('skill:' + s.name, { pub: (PEOPLE[s.by] || {}).name || 'the marketplace', mver: s.version, added: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) });
      closePanel(); setTab('workspace');
      toggleSelect(SKILLS.indexOf(copy));
      AP.toast(`Added ${s.name} to your workspace as v1.0.0. The marketplace has it at ${s.version}.`);
    });
  };
  render();
})();
</script>
""", p)
    return s


def ds_dropdown_css(src):
    """The DS dropdown, popover, option and checkbox rules, for a page built without them (Skills)."""
    a = src.index('.cq-search {\n')
    b = src.index('.cq-option.is-picked .cq-option__tick { display: block; }', a)
    css = src[a:b] + '.cq-option.is-picked .cq-option__tick { display: block; }\n'
    m = re.search(r'\.cq-avatar \{[^}]*\}', src)
    return css + (m.group(0) if m else '') + '\n.cq-pop__head .cq-search { width: 100%; }\n'


def apply(s, p, sub, before_last, D):
    s = ap_head(s, sub, p)
    s = lx_list(s, sub, p)
    if p == 'agents':
        s = agents(s, sub)
    elif p == 'assistants':
        s = assistants(s, sub)
    elif p == 'automations':
        s = automations(s, sub, before_last)
    elif p == 'integrations':
        s = integrations(s, sub, before_last)
    elif p == 'model-hub':
        s = model_hub(s, sub, before_last)
    elif p == 'skills':
        src = open(os.path.join(D, 'integrations.html')).read()
        s = skills(s, sub, before_last, ds_dropdown_css(src))
    return s
