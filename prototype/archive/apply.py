#!/usr/bin/env python3
"""Wire the filter bar (Agents, Assistants) and Archive (every artifact page)
into the decoded pages of cogentiq-versioning.html.

    python3 apply.py <pagedir>

<pagedir> holds the decoded pages (index.html, agents.html, ...). Every patch
must match exactly once, so a page that has drifted fails loudly instead of
half-applying. Run it on freshly decoded pages, not on already-patched ones.
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import picker  # noqa: E402
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'skill-files'))
import skillfiles  # noqa: E402
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dropdown-ds'))
import ddds  # noqa: E402
import stdfilters  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
D = sys.argv[1]
FBAR = open(os.path.join(HERE, 'fbar.html')).read()
# it is copied into every list page, so drop its comments and blank lines to keep the bundle under 16 MB
FBAR = re.sub(r'\n[ \t]*\n+', '\n', re.sub(r'/\*.*?\*/|<!--.*?-->', '', FBAR, flags=re.S))
ARCH = open(os.path.join(HERE, 'archive.html')).read()
ARCH_PAGES = ['agents', 'assistants', 'automations', 'tools', 'integrations', 'model-hub', 'skills', 'doc-store']


def rd(p):
    return open(os.path.join(D, p + '.html'), encoding='utf-8').read()


def wr(p, s):
    open(os.path.join(D, p + '.html'), 'w', encoding='utf-8').write(s)


def sub(s, old, new, page, n=1):
    c = s.count(old)
    if c != n:
        raise SystemExit(f'{page}: expected {n} match(es), found {c}: {old[:90]!r}')
    return s.replace(old, new)


def before_last(s, marker, add, page):
    # pages are fragments: the adapter goes before a closing </body> if there is one, else at the end
    i = s.rfind(marker)
    return s + '\n' + add if i < 0 else s[:i] + add + s[i:]


# ── the shared ⋯ menu: an Archive item for anything a page registered ──
def card_menu(s, page):
    s = sub(s, "'#cardArea .card .icon-btn-24, .panel-actions [aria-label=\"More actions\"], #auPanel [aria-label=\"More actions\"]';",
            "'#cardArea .card .icon-btn-24, .panel-actions [aria-label=\"More actions\"], #auPanel [aria-label=\"More actions\"], .skill-card [data-menu], .doc-card [data-menu]';", page)
    s = sub(s, "/^More (?:actions|options) for (.+)$/", "/^(?:More (?:actions|options)|Options) for (.+)$/", page)
    s = sub(s, "var trig = null, name = '', smT = 0, bypass = false;", "var trig = null, name = '', smT = 0, bypass = false, axc = null;", page)
    s = sub(s, "    trig = t; name = nameOf(t);\n", "    trig = t; name = nameOf(t); axc = window.CQArchive ? CQArchive.ctx(t) : null;\n", page)
    s = sub(s, "'<span>Share</span>' + CHEV + '</button>';",
            "'<span>Share</span>' + CHEV + '</button>' +\n"
            "      (axc ? '<hr><button type=\"button\" role=\"menuitem\" data-am=\"archive\">' + CQArchive.icon + 'Archive</button>' : '');", page)
    s = sub(s, "    var t = trig, n = name; close();\n    if (!t || !t.isConnected) return;\n",
            "    var t = trig, n = name, ax = axc; close();\n"
            "    if (kind === 'archive') { if (ax) CQArchive.archive(ax.type, ax.key, t); return; }\n"
            "    if (!t || !t.isConnected) return;\n", page)
    return s


# ── the shared LX list (Tools, and the drafts strip): archived items leave it ──
LX_ARCH = "filter(e => !(window.CQArchive && CQArchive.has(kind, K(kind, e.id))))"


def lx_list(s, page):
    if 'function renderListBar()' not in s:
        return s
    s = sub(s, "  const items = all(kind).slice();\n  const drafts = items.filter(e => e.draft);\n  const creator",
            f"  const items = all(kind).{LX_ARCH};\n  const drafts = items.filter(e => e.draft);\n  const creator", page)
    s = sub(s, "items = all(kind).slice().sort((a, b) => (!!b.draft - !!a.draft)",
            f"items = all(kind).{LX_ARCH}.sort((a, b) => (!!b.draft - !!a.draft)", page)
    # list rows get the same ⋯ as cards, so Archive (and Share) are one click away
    s = sub(s, '<button class="cq-btn cq-btn--ghost cq-btn--sm" data-lpedit="${K(kind, e.id)}">Edit as new version</button>`}</span>',
            '<button class="cq-btn cq-btn--ghost cq-btn--sm" data-lpedit="${K(kind, e.id)}">Edit as new version</button>`}'
            '${LP.bar ? `<button class="cq-icon-btn cq-icon-btn--sm lp-more" data-lpmore="${K(kind, e.id)}" aria-label="More actions for ${esc(l.cfg.name)}" aria-haspopup="menu">${DOTS}</button>` : \'\'}</span>', page)
    s = sub(s, '.lp-act { display: flex; justify-content: flex-end; }', '.lp-act { display: flex; align-items: center; justify-content: flex-end; gap: 4px; }', page)
    return s


# ── Agents: filters, and archived agents leave the list ──
def agents(s):
    p = 'agents'
    s = sub(s, "function render() {\n  const items = L.all('agent').slice().sort(",
            "const fx = e => ({ tags: tagsOf(e), by: L.vers('agent', e.id)[0].by, days: CQFB.days(L.latest('agent', e.id).date) });\n"
            "function render() {\n  const items = L.all('agent').filter(e => !(window.CQArchive && CQArchive.has('agent', 'agent:' + e.id))).sort(", p)
    s = sub(s, "items.filter(e => (st.type === 'all' || typeOf(e) === st.type) && match(e)) : [];",
            "items.filter(e => (st.type === 'all' || typeOf(e) === st.type) && match(e) && FB.match(fx(e))) : [];\n  live = items;", p)
    s = re.sub(r'<div class="agl-tools"><span class="agl-tools__count cq-body2-reg">Showing <b>\$\{list\.length\}</b> .*?</span>\n',
               '<div class="agl-tools"><span class="cq-fb-slot"></span>\n', s, count=1, flags=re.S)
    assert '<span class="cq-fb-slot"></span>' in s, p
    s = sub(s, "st.q ? 'Try another search.' : 'Nothing of this type yet.'",
            "st.q || FB.active() ? 'Try another search, or clear a filter.' : 'Nothing of this type yet.'", p)
    s = sub(s, "  const sc2 = root.querySelector('.cq-page__content'); if (sc2) sc2.scrollTop = top;\n  if (q) { const i = document.getElementById('agQ');",
            "  FB.mount(root.querySelector('.cq-fb-slot'));\n"
            "  const sc2 = root.querySelector('.cq-page__content'); if (sc2) sc2.scrollTop = top;\n  if (q) { const i = document.getElementById('agQ');", p)
    s = sub(s, "L.host.listKind = 'agent';\nL.host.onSync = render;\nrender();",
            "let live = [];\n"
            "const uniq = a => [...new Set(a)].sort((x, y) => x.localeCompare(y));\n"
            "const FB = CQFB({ tags: () => uniq(live.flatMap(tagsOf)), people: () => uniq(live.map(e => fx(e).by)), onChange: render });\n"
            "if (window.CQArchive) CQArchive.register({ type: 'agent', noun: 'agent', plural: 'agents',\n"
            "  key: t => { const m = t.closest('[data-agmore]'); if (m) return m.dataset.agmore; return t.closest('.ap-panel') && selKey ? selKey : null; },\n"
            "  info: k => { const l = L.latest('agent', k.slice(6)); return l && { name: l.cfg.name, ver: l.tag, desc: l.cfg.goal || l.cfg.desc || '' }; },\n"
            "  icon: k => { const e = L.ent('agent', k.slice(6)); return e ? tile(e, 32) : ''; },\n"
            "  refresh: render, el: k => root.querySelector(`[data-agkey=\"${k}\"]`),\n"
            "  search: '#agQ', bar: () => ({ el: root.querySelector('.agl-tools'), before: root.querySelector('.agl-tools .lp-views') }), hint: () => root.querySelector('.agl-grid, .agl-table-wrap, .agl-empty'),\n"
            "  open: k => openPanel(k),\n"
            "  close: k => { if (panel && selKey === k) panel.close(); } });\n"
            "L.host.listKind = 'agent';\nL.host.onSync = render;\nrender();", p)
    return s


# ── Assistants: tags on the cards, the same filters, a count, and archive ──
AS_CSS = """<style id="asFbCss">
.as-land .agl-tools { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 32px; }
.as-land .agl-tools__count { color: var(--text-teritiary); white-space: nowrap; }
.as-land .agl-tools__count b { color: var(--text-secondary); font-weight: 500; }
.as-card .agl-tags { display: flex; align-items: center; gap: 6px; min-width: 0; overflow: hidden; margin-top: auto; padding-top: 16px; }
.as-card .agl-tags .cq-tag { flex: none; height: 16px; padding: 0 6px; border-radius: 6px; }
.as-card .agl-tags:empty { display: none; }
</style>
"""


def assistants(s):
    p = 'assistants'
    s = sub(s, "      <div class=\"agl-desc\"><span>${esc(a.desc || 'No description yet')}</span></div>\n    </div>\n    <div class=\"agl-card__bottom\">",
            "      <div class=\"agl-desc\"><span>${esc(a.desc || 'No description yet')}</span></div>\n    </div>\n"
            "    <div class=\"agl-tags\">${asTags(a).map(t => `<span class=\"cq-tag\" data-tone=\"${TAG_TONES[hash(t) % TAG_TONES.length]}\">${esc(t)}</span>`).join('')}</div>\n"
            "    <div class=\"agl-card__bottom\">", p)
    s = sub(s, "function renderList() {\n  const all = Object.values(AS).filter(a => !a.deleted).sort(",
            "/* Tags: what the assistant is for, read from its name and description, topped up to one to three */\n"
            "const TAG_TONES = ['blue', 'indigo', 'green', 'cyan', 'light-green'];\n"
            "const TAG_KW = [[/brand|campaign|content|newsletter|marketing/i, 'Marketing'], [/content|copy|blog|draft|knowledge|article|doc/i, 'Content'],\n"
            "  [/invoice|expense|finance|forecast|revenue|spend|budget|payroll/i, 'Finance'], [/contract|legal|clause/i, 'Legal'], [/complian|policy|audit|risk|claim/i, 'Compliance'],\n"
            "  [/bug|code|engineer|deploy|dev/i, 'Engineering'], [/access|\\bit\\b|security|incident|helpdesk/i, 'IT'], [/feedback|survey|support|ticket|refund|customer/i, 'Support'],\n"
            "  [/data|sql|warehouse|analy|report|insight/i, 'Analytics'], [/onboard|\\bhr\\b|hiring|people|recruit|benefit/i, 'HR'], [/vendor|procure|supplier|purchase/i, 'Procurement'],\n"
            "  [/meeting|summar|schedul|planner|calendar|q&a/i, 'Productivity'], [/sales|deal|pipeline|quote/i, 'Sales']];\n"
            "const TAG_FILL = ['Operations', 'Internal', 'Customer', 'Productivity', 'Research', 'Analytics'];\n"
            "function asTags(a) {\n"
            "  if (hash(a.id + ':none') % 7 === 3) return [];\n"
            "  const txt = `${a.name} ${a.desc || ''}`, h = hash(a.id), out = [];\n"
            "  TAG_KW.forEach(([re, t]) => { if (re.test(txt) && !out.includes(t)) out.push(t); });\n"
            "  for (let j = 0; out.length < 3 && j < TAG_FILL.length; j++) { const t = TAG_FILL[(h + j) % TAG_FILL.length]; if (!out.includes(t)) out.push(t); }\n"
            "  return out.slice(0, 1 + (hash(a.id + ':tags') % 3));\n"
            "}\n"
            "const asDays = a => a.lx && L ? CQFB.days(L.latest('assistant', a.id).date) : 0;\n"
            "const asArch = a => !!(window.CQArchive && CQArchive.has('assistant', a.id));\n"
            "let asLive = [];\n"
            "const asUniq = x => [...new Set(x)].sort((p, q) => p.localeCompare(q));\n"
            "const FB = CQFB({ tags: () => asUniq(asLive.flatMap(asTags)), people: () => asUniq(asLive.map(a => a.by)), onChange: () => renderList() });\n"
            "function renderList() {\n  const all = Object.values(AS).filter(a => !a.deleted && !asArch(a)).sort(", p)
    s = sub(s, "  const shown = st.tab === 'workspace' ? list.filter(a => !st.q || a.name.toLowerCase().includes(st.q)) : list.filter(a => a.market);",
            "  asLive = list;\n"
            "  const shown = st.tab === 'workspace' ? list.filter(a => (!st.q || a.name.toLowerCase().includes(st.q)) && FB.match({ tags: asTags(a), by: a.by, days: asDays(a) })) : list.filter(a => a.market);", p)
    s = sub(s, "    <div class=\"cq-page__content cq-scroll-y\"><div class=\"agl-land as-land\">\n    ${!list.length ? emptyHtml('No Assistants yet', '', true)",
            "    <div class=\"cq-page__content cq-scroll-y\"><div class=\"agl-land as-land\">\n"
            "    ${st.tab === 'workspace' && list.length ? `<div class=\"agl-tools\"><span class=\"cq-fb-slot\"></span></div>` : ''}\n"
            "    ${!list.length ? emptyHtml('No Assistants yet', '', true)", p)
    s = sub(s, "      : emptyHtml('No assistants match', 'Try another name.')}",
            "      : emptyHtml('No assistants match', FB.active() ? 'Try another name, or clear a filter.' : 'Try another name.')}", p)
    s = sub(s, "  const sc2 = root.querySelector('.cq-page__content'); if (sc2) sc2.scrollTop = top;\n  if (q) { const i = document.getElementById('asQ');",
            "  FB.mount(root.querySelector('.cq-fb-slot'));\n"
            "  const sc2 = root.querySelector('.cq-page__content'); if (sc2) sc2.scrollTop = top;\n  if (q) { const i = document.getElementById('asQ');", p)
    s = sub(s, "seed();\nrenderList();\n/* for tests and demos",
            "if (window.CQArchive) CQArchive.register({ type: 'assistant', noun: 'assistant', plural: 'assistants',\n"
            "  key: t => { const m = t.closest('[data-asmore]'); if (m) return m.dataset.asmore; return t.closest('.ap-panel') && st.sel ? st.sel : null; },\n"
            "  info: id => { const a = AS[id]; if (!a) return null; const lx = a.lx && L.ent('assistant', id); return { name: a.name, ver: a.status === 'draft' ? 'Draft' : lx ? L.latest('assistant', id).tag : 'v1', desc: a.desc }; },\n"
            "  icon: id => logo(32, AS[id] && (AS[id].status === 'offline' || AS[id].status === 'draft'), id),\n"
            "  refresh: () => renderList(), el: id => root.querySelector(`[data-ascard=\"${id}\"]`),\n"
            "  search: '#asQ', bar: () => root.querySelector('.as-land .agl-tools'), hint: () => root.querySelector('.as-land .agl-grid, .as-land .as-empty'),\n"
            "  open: id => openPanel(id),\n"
            "  close: id => { if (asP && st.sel === id) asP.close(); } });\n"
            "seed();\nrenderList();\n/* for tests and demos", p)
    return s


# ── Automations ──
def automations(s):
    p = 'automations'
    s = sub(s, "  return AUTOS.map((a, i) => ({ a, i })).filter(({ a }) =>\n    inScope(a) &&",
            "  return AUTOS.map((a, i) => ({ a, i })).filter(({ a }) =>\n    !auArch(a) && inScope(a) &&", p)
    s = sub(s, "function auFiltered() {",
            "const auArch = a => !!(window.CQArchive && CQArchive.has('automation', a.name));\n"
            "/* the sidebar and tab counts leave archived automations out */\n"
            "function auCounts() {\n"
            "  const L2 = AUTOS.filter(a => !auArch(a)), set = (id, n) => { const el = $(id); if (el) el.textContent = n; };\n"
            "  set('nAll', L2.length); set('nWaiting', L2.filter(a => a.pending > 0).length); set('nRunning', L2.filter(isRunning).length);\n"
            "  set('nTypeAll', L2.length); set('nJob', L2.filter(a => a.type === 'Job').length); set('nLive', L2.filter(a => a.type === 'Live').length);\n"
            "  const tc = document.querySelectorAll('#auTabs .au-seg-count')[0]; if (tc) tc.textContent = L2.length;\n"
            "  return L2.length;\n"
            "}\n"
            "function auFiltered() {", p)
    s = sub(s, "    ? `Showing <b>${rows.length}</b> of <b>${AUTOS.length}</b> automations",
            "    ? `Showing <b>${rows.length}</b> of <b>${auCounts()}</b> automations", p)
    s = sub(s, "<p class=\"au-count cq-body2-reg\" id=\"auCount\"></p>", "<p class=\"au-count cq-body2-reg\" id=\"auCount\" hidden></p>", p)
    s = sub(s, "  $('auEmpty').hidden = rows.length > 0;\n", "  $('auEmpty').hidden = rows.length > 0;\n  if (!rows.length) auCounts();\n", p)
    s = before_last(s, '</body>', """<script id="cqArchiveAu">
if (window.CQArchive) CQArchive.register({ type: 'automation', noun: 'automation', plural: 'automations',
  key: t => { if (t.closest('[data-lpmore]')) return null; const h = t.closest('#auGrid [data-i], #auRows [data-i]'); const i = h ? +h.dataset.i : t.closest('#auPanel') && open.kind === 'auto' ? open.i : -1; return i >= 0 && AUTOS[i] ? AUTOS[i].name : null; },
  info: n => { const a = AUTOS.find(x => x.name === n); return a && { name: a.name, ver: a.version, desc: a.desc }; },
  refresh: renderAutos,
  el: n => { const i = AUTOS.findIndex(x => x.name === n); return document.querySelector(`#auGrid [data-i="${i}"], #auRows [data-i="${i}"]`); },
  search: '#auQ', bar: () => { const e = document.querySelector('#paneAutomations .au-filters__end'); return e && { el: e, before: e.firstElementChild }; }, hint: () => ['auGrid', 'auTable', 'auEmpty'].map(id => document.getElementById(id)).find(e => e && !e.hidden),
  open: n => { const i = AUTOS.findIndex(x => x.name === n); if (i >= 0) openPanel(i); },
  close: n => { if (open.kind === 'auto' && AUTOS[open.i] && AUTOS[open.i].name === n) closePanel(); } });
</script>
""", p)
    return s


# ── Tools (the shared LX list page) ──
def tools(s):
    p = 'tools'
    s = sub(s, "window.LX = { host, cascade, lineage, mountListPage,",
            "window.LX = { apOpen, apClose: k => { if (apP && apKey === k) apP.close(); }, host, cascade, lineage, mountListPage,", p)
    s = sub(s, "LX.mountListPage(document.getElementById('pgRoot'), 'tool', { bar: true });",
            "LX.mountListPage(document.getElementById('pgRoot'), 'tool', { bar: true });\n"
            "(function () {\n"
            "  if (!window.CQArchive) return;\n"
            "  let last = null;\n"
            "  document.addEventListener('click', e => { const r = e.target.closest && e.target.closest('[data-lpkey]'); if (r) last = r.dataset.lpkey; }, true);\n"
            "  CQArchive.register({ type: 'tool', noun: 'tool', plural: 'tools',\n"
            "    key: t => { const m = t.closest('[data-lpmore]'); if (m) return m.dataset.lpmore; return t.closest('.ap-panel') && last && last.indexOf('tool:') === 0 ? last : null; },\n"
            "    info: k => { const l = LX.latest('tool', k.slice(5)); return l && { name: l.cfg.name, ver: l.tag, desc: l.cfg.desc || '' }; },\n"
            "    refresh: () => { if (LX.host.onSync) LX.host.onSync(); },\n"
            "    el: k => document.querySelector(`#pgRoot [data-lpkey=\"${k}\"]`),\n"
            "    search: '#lpQ', bar: () => document.querySelector('#pgRoot .lp-toolbar'), hint: () => document.querySelector('#pgRoot .lp-table'),\n"
            "    open: k => LX.apOpen(k), close: k => LX.apClose(k) });\n"
            "})();", p)
    return s


# ── Integrations ──
def integrations(s):
    p = 'integrations'
    s = sub(s, "  const rows = LIVE.filter(it => {\n    if (liveState.createdBy",
            "  const rows = LIVE.filter(it => {\n    if (window.CQArchive && CQArchive.has('integration', it.id)) return false;\n    if (liveState.createdBy", p)
    s = before_last(s, '</body>', """<script id="cqArchiveVx">
if (window.CQArchive) CQArchive.register({ type: 'integration', noun: 'integration', plural: 'integrations',
  key: t => { const m = t.closest('[data-vxmenu]'); if (m) return m.dataset.vxmenuv ? null : m.dataset.vxmenu; return t.closest('#livePanel') && liveState.selected ? liveState.selected : null; },
  info: id => { const it = liveById(id); if (!it) return null; let ver = ''; try { ver = latestOf(id).tag; } catch (e) { /* */ } return { name: it.name, ver, desc: it.appLabel + ' · ' + it.desc }; },
  icon: id => { const it = liveById(id); return it ? `<span class="cq-logo-tile cq-logo-tile--sm">${mark(it.lg)}</span>` : ''; },
  refresh: renderTable, el: id => document.querySelector(`#tableWrap [data-id="${id}"]`),
  search: '#liveQ', bar: () => document.getElementById('liveToolbar'), hint: () => document.getElementById('tableWrap'),
  open: id => openPanel(id),
  close: id => { if (liveState.selected === id) closePanel(); } });
</script>
""", p)
    return s


# ── Model hub ──
def model_hub(s):
    p = 'model-hub'
    s = sub(s, "  return MODELS.filter(m => {\n    if (state.provider !== 'all'",
            "  return MODELS.filter(m => {\n    if (window.CQArchive && CQArchive.has('model', m.lxId)) return false;\n    if (state.provider !== 'all'", p)
    s = before_last(s, '</body>', """<script id="cqArchiveMx">
if (window.CQArchive) CQArchive.register({ type: 'model', noun: 'model', plural: 'models',
  key: t => { const c = t.closest('#cardArea .card[data-index]'), d = t.closest('[data-mxdots]');
    const i = c ? +c.dataset.index : d ? +d.dataset.mxdots : t.closest('.panel-actions') && state.selected != null ? state.selected : -1;
    return i >= 0 && MODELS[i] ? MODELS[i].lxId : null; },
  info: n => { const m = MODELS.find(x => x.lxId === n); return m && { name: m.name, ver: m.vendor + ' · ' + m.vendorModel, desc: m.desc }; },
  icon: n => { const m = MODELS.find(x => x.lxId === n); return m ? `<span class="prov" style="width:20px;height:20px">${logoHTML(m.provider, 20)}</span>` : ''; },
  refresh: renderCards,
  el: n => { const i = MODELS.findIndex(x => x.lxId === n); return document.querySelector(state.view === 'grid' ? `#cardArea [data-index="${i}"]` : `#tableBody [data-index="${i}"]`); },
  search: '#modelSearch', bar: () => { const r = document.querySelector('.filter-row'); return r && { el: r, before: r.children.length > 1 ? r.lastElementChild : null }; }, hint: () => document.getElementById(state.view === 'grid' ? 'cardArea' : 'tableArea'),
  open: n => { const i = MODELS.findIndex(x => x.lxId === n); if (i >= 0) openPanel(i); },
  close: n => { if (state.selected != null && MODELS[state.selected] && MODELS[state.selected].lxId === n) closePanel(); } });
</script>
""", p)
    return s


# ── Skills ──
def skills(s):
    p = 'skills'
    s = sub(s, "  return list.map((s, i) => ({ s, i })).filter(({ s }) => {\n    if (q && !`${s.name} ${s.desc} ${s.type}`",
            "  return list.map((s, i) => ({ s, i })).filter(({ s }) => {\n    if (window.CQArchive && CQArchive.has('skill', s.name)) return false;\n    if (q && !`${s.name} ${s.desc} ${s.type}`", p)
    s = before_last(s, '</body>', """<script id="cqArchiveSk">
if (window.CQArchive) CQArchive.register({ type: 'skill', noun: 'skill', plural: 'skills',
  key: t => { const m = t.closest('.skill-card [data-menu]'); const i = m ? +m.dataset.menu : -1; const s = activeList()[i];
    return state.tab === 'workspace' && s ? s.name : null; },
  info: n => { const s = SKILLS.find(x => x.name === n); return s && { name: s.name, ver: s.version || '', desc: s.desc }; },
  icon: () => '<svg class="cq-skill-ic" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><use href="#ic-skill"/></svg>',
  refresh: render,
  el: n => { const i = SKILLS.findIndex(x => x.name === n); return document.querySelector(state.view === 'grid' ? `#skillsGrid [data-index="${i}"]` : `#tableBody [data-index="${i}"]`); },
  search: '#skillSearch', bar: () => { const r = document.querySelector('.filter-row'); return r && { el: r, before: r.children.length > 1 ? r.lastElementChild : null }; }, hint: () => document.getElementById(state.view === 'grid' ? 'skillsGrid' : 'tableArea'),
  open: n => { const i = activeList().findIndex(x => x.name === n); if (i >= 0) openPanel(i); },
  close: n => { const s = state.selected != null && activeList()[state.selected]; if (s && s.name === n) closePanel(); } });
</script>
""", p)
    return s


# ── Doc store ──
def doc_store(s):
    p = 'doc-store'
    s = sub(s, "const docsIn = fid => DOCS.filter(d => d.folder === fid);",
            "const dsArch = d => !!(window.CQArchive && CQArchive.has('doc', d.id));\n"
            "const docsIn = fid => DOCS.filter(d => d.folder === fid && !dsArch(d));", p)
    s = sub(s, "  return list.filter(d => {\n    if (q && !`${d.name} ${d.file}",
            "  return list.filter(d => {\n    if (dsArch(d)) return false;\n    if (q && !`${d.name} ${d.file}", p)
    s = sub(s, "  $('cntAll').textContent = DOCS.length;", "  $('cntAll').textContent = DOCS.filter(d => !dsArch(d)).length;", p)
    s = before_last(s, '</body>', """<script id="cqArchiveDs">
if (window.CQArchive) CQArchive.register({ type: 'doc', noun: 'doc', plural: 'docs',
  key: t => { const m = t.closest('.doc-card [data-menu]'); return m ? m.dataset.menu : null; },
  info: id => { const d = DOCS.find(x => x.id === id); return d && { name: d.name, ver: TYPES[d.type].label, desc: d.desc || d.file }; },
  icon: id => { const d = DOCS.find(x => x.id === id); return d ? tileHTML(d.type, 20) : ''; },
  refresh: render, el: id => document.querySelector(`.doc-card[data-doc="${id}"]`),
  search: '#docSearch', bar: () => document.getElementById('filterRow'), hint: () => document.getElementById('docsBody'),
  open: id => openViewer(id), panel: () => document.getElementById('dvScrim'),
  notePlace: p => { const m = p.firstElementChild; return m && m.firstElementChild ? m.firstElementChild.nextElementSibling || m.firstElementChild : null; },
  close: id => { if (draft.id === id) closeViewer(); } });
</script>
""", p)
    return s


# Home: the two build cards stand off the page the way a raised surface does in the design
# system: a white card, a hairline edge and the popover shadow (--shadow-pop), in both modes.
HOME_OLD = """.hero-card { box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .06); }
:root[data-mode="light"] .hero-card { box-shadow: none; }"""
HOME_NEW = """.hero-card { box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .06), var(--shadow-pop); }
:root[data-mode="light"] .hero-card { border-color: var(--strokes-line-1); box-shadow: var(--shadow-pop); }
.hero-cardwrap:is(:hover, :focus-within) .hero-card, :root[data-mode="light"] .hero-cardwrap:is(:hover, :focus-within) .hero-card { border-color: var(--blue-600); box-shadow: var(--shadow-modal), var(--shadow-pop); }"""


PAGE_FN = {'agents': agents, 'assistants': assistants, 'automations': automations, 'tools': tools,
           'integrations': integrations, 'model-hub': model_hub, 'skills': skills, 'doc-store': doc_store}

for f in sorted(os.listdir(D)):
    if not f.endswith('.html'):
        continue
    p = f[:-5]
    s = rd(p)
    s = card_menu(s, p)
    s = lx_list(s, p)
    if p in ARCH_PAGES:
        head = ARCH + (FBAR + (AS_CSS if p == 'assistants' else '') if p != 'doc-store' else '')
        s = head + s  # the pages are fragments that open on their token styles
        s = PAGE_FN[p](s)
    s = stdfilters.apply(s, p, sub, before_last, D)
    if p in picker.AG_PAGES:
        s = picker.agents_builder(s, sub, p)
    if p == 'assistants':
        s = picker.assistants(s, sub)
        s = ddds.assistants(s, sub)
    if p in picker.AG_PAGES:
        s = ddds.agents_builder(s, sub, p)
    if p == 'skills':
        s = skillfiles.skills(s, sub)
    if p == 'index':
        s = sub(s, HOME_OLD, HOME_NEW, p)
    wr(p, s)
    print('patched', p)
