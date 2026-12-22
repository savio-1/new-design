"""Versions tab: a ⋯ menu on every version in the lineage, with Edit as new version and Archive.

- Edit as new version starts a draft from that version's configuration (the shared LX artifacts:
  tools, agents, assistants, models). The published version records it was edited from that
  version, so the lineage branches. Pages outside LX open their own edit flow.
- Archive hides nothing: the version stays in the lineage, dimmed, with an Archived tag and a
  Restore item. The latest version and versions other artifacts use can't be archived.
"""

HEAD_END = "</span></button>\n          ${det}\n"

DOTS_BTN = ("</span></button><button class=\"lt-dots\" data-ltmenu=\"${n.v}\" data-lttag=\"${esc(n.tag)}\" data-ltlive=\"${n.live ? 1 : ''}\" "
            "data-ltused=\"${used ? n.users.length : 0}\" aria-label=\"More actions for ${esc(n.tag)}\" aria-haspopup=\"menu\">"
            "<svg width=\"16\" height=\"16\" viewBox=\"0 0 16 16\" aria-hidden=\"true\"><circle cx=\"3.5\" cy=\"8\" r=\"1.25\" fill=\"currentColor\"/>"
            "<circle cx=\"8\" cy=\"8\" r=\"1.25\" fill=\"currentColor\"/><circle cx=\"12.5\" cy=\"8\" r=\"1.25\" fill=\"currentColor\"/></svg></button>\n          ${det}\n")

CSS = """<style id="cqVerMenuCss">
.lt-block { position: relative; }
.lt-block > .lt-head { padding-right: 48px; }
.lt-dots { position: absolute; top: 7px; right: 8px; width: 32px; height: 32px; display: grid; place-items: center; border-radius: 8px; color: var(--text-secondary); background: transparent; border: 0; cursor: pointer; }
.lt-dots:hover, .lt-dots[aria-expanded="true"] { background: var(--backgrounds-card-bg-4, rgba(127,127,127,.16)); color: var(--text-primary); }
.lt-dots:focus-visible { outline: 2px solid var(--strokes-type-focus); outline-offset: 1px; }
.lt-block.is-varch .lt-head > :not(.lt-chev):not(.lt-varch) { opacity: .55; }
.lt-varch { flex: none; display: inline-flex; align-items: center; height: 20px; padding: 0 6px; border-radius: 6px; border: 1px solid var(--strokes-line-1); color: var(--text-teritiary); font: 500 12px/16px var(--font-geist); }
.lt-menu { position: fixed; z-index: 1000; min-width: 200px; padding: 4px; border-radius: 12px; background: var(--backgrounds-card-bg-3); border: 1px solid var(--strokes-card-default); box-shadow: var(--shadow-pop, 0 8px 24px rgba(0,0,0,.32)); display: none; flex-direction: column; }
.lt-menu.is-open { display: flex; }
.lt-menu button { display: flex; align-items: center; gap: 8px; width: 100%; height: 36px; padding: 0 10px; border: 0; border-radius: 8px; background: transparent; color: var(--text-primary); font: 400 14px/20px var(--font-geist); letter-spacing: -.28px; text-align: left; cursor: pointer; }
.lt-menu button:hover:not(:disabled), .lt-menu button:focus-visible { background: var(--backgrounds-card-bg-4, rgba(127,127,127,.16)); outline: none; }
.lt-menu button:disabled { color: var(--text-teritiary); cursor: default; }
.lt-menu button svg { flex: none; width: 16px; height: 16px; }
.lt-menu small { display: block; padding: 0 10px 6px 34px; color: var(--text-teritiary); font: 400 12px/16px var(--font-geist); max-width: 240px; white-space: normal; }
</style>
"""

JS = r"""<script id="cqVerMenuJs">
(function () {
  if (window.CQVerMenu) return;
  var KEY = 'cq.verArch.v1', store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  var save = function () { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var sv = function (b) { return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + b + '</svg>'; };
  var IC = { edit: sv('<path d="M10.5 2.5l3 3L6 13H3v-3z"/><path d="M9 4l3 3"/>'), arch: sv('<rect x="2" y="3" width="12" height="3" rx="1"/><path d="M3 6v6.5a1 1 0 001 1h8a1 1 0 001-1V6M6.5 9h3"/>'), rest: sv('<path d="M3 8a5 5 0 105-5H5"/><path d="M6.5 1.5L5 3l1.5 1.5"/>') };
  var keyOf = function (lt) {
    if (lt.dataset.lin) return lt.dataset.lin;
    var p = lt.closest('.ap-panel, aside, [role="dialog"]'), t = p && p.querySelector('.ap-title');
    return 'panel:' + (t ? t.textContent.trim() : location.pathname);
  };
  var has = function (k, v) { return !!(store[k] && store[k].indexOf(+v) >= 0); };
  function mark(root) {
    (root.querySelectorAll ? root : document).querySelectorAll('.lt').forEach(function (lt) {
      var k = keyOf(lt);
      lt.querySelectorAll(':scope .lt-node').forEach(function (n) {
        var b = n.querySelector(':scope > .lt-block'), on = has(k, n.dataset.ltv), tag = b && b.querySelector('.lt-varch');
        if (!b) return;
        b.classList.toggle('is-varch', on);
        if (on && !tag) { var t = b.querySelector('.lt-tag'); if (t) t.insertAdjacentHTML('afterend', '<span class="lt-varch">Archived</span>'); }
        if (!on && tag) tag.remove();
      });
    });
  }
  new MutationObserver(function (ms) { if (ms.some(function (m) { return [].some.call(m.addedNodes, function (x) { return x.nodeType === 1 && (x.matches('.lt') || x.querySelector('.lt')); }); })) mark(document); })
    .observe(document.documentElement, { childList: true, subtree: true });
  var menu, ctx = null;
  function close() { if (menu) menu.classList.remove('is-open'); if (ctx && ctx.btn) ctx.btn.setAttribute('aria-expanded', 'false'); ctx = null; }
  function say(msg) { if (window.CQArchive && CQArchive.toast) return CQArchive.toast(msg); if (window.LX && LX.toast) return LX.toast(msg); if (window.AP && AP.toast) return AP.toast(msg); }
  function open(btn) {
    if (!menu) { menu = document.createElement('div'); menu.className = 'lt-menu cq'; menu.setAttribute('role', 'menu'); document.body.appendChild(menu); }
    if (ctx && ctx.btn === btn) return close();
    close();
    var lt = btn.closest('.lt'), k = keyOf(lt), v = +btn.dataset.ltmenu, arch = has(k, v), live = !!btn.dataset.ltlive, used = +btn.dataset.ltused || 0;
    ctx = { btn: btn, lt: lt, k: k, v: v, tag: btn.dataset.lttag };
    var why = live ? 'The latest version can’t be archived.' : used ? 'Used by ' + used + ' artifact' + (used === 1 ? '' : 's') + '. Move ' + (used === 1 ? 'it' : 'them') + ' to another version first.' : '';
    menu.innerHTML = '<button role="menuitem" data-ltact="edit">' + IC.edit + 'Edit as new version</button>' +
      (arch ? '<button role="menuitem" data-ltact="restore">' + IC.rest + 'Restore version</button>'
            : '<button role="menuitem" data-ltact="archive"' + (why ? ' disabled aria-describedby="ltWhy"' : '') + '>' + IC.arch + 'Archive version</button>' + (why ? '<small id="ltWhy">' + esc(why) + '</small>' : ''));
    btn.setAttribute('aria-expanded', 'true');
    menu.classList.add('is-open');
    var r = btn.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(r.right - menu.offsetWidth, innerWidth - menu.offsetWidth - 8)) + 'px';
    menu.style.top = (r.bottom + 4 + menu.offsetHeight > innerHeight ? r.top - menu.offsetHeight - 4 : r.bottom + 4) + 'px';
    var f = menu.querySelector('button:not(:disabled)'); if (f) f.focus();
  }
  function act(a) {
    var c = ctx; close(); if (!c) return;
    if (a === 'archive' || a === 'restore') {
      var l = store[c.k] = store[c.k] || [];
      if (a === 'archive') { if (l.indexOf(c.v) < 0) l.push(c.v); } else store[c.k] = l.filter(function (x) { return x !== c.v; });
      save(); mark(document);
      return say(a === 'archive' ? 'Archived ' + c.tag + '. It stays in the lineage; restore it from its menu.' : 'Restored ' + c.tag + '.');
    }
    /* Edit as new version: a draft that starts from this version */
    var lk = c.lt.dataset.lin ? c.lt.dataset.lin.slice(0, c.lt.dataset.lin.indexOf(':')) : '';
    if (/^(tool|agent|assistant)$/.test(lk) && window.LX && LX.openDraft) {
      var x = c.lt.dataset.lin, e = LX.ent && LX.ent(x.slice(0, x.indexOf(':')), x.slice(x.indexOf(':') + 1));
      if (e && e.draft) say('There’s already a draft (' + (e.draft.tag || 'new version') + '). Opening it; publish or discard it to start another.');
      return LX.openDraft(x, { fromV: c.v });
    }
    var p = c.lt.closest('.ap-panel, aside, [role="dialog"]') || document;
    var b = [].find.call(p.querySelectorAll('button'), function (x) { return /^(edit\b.*\bnew version|edit)$/i.test(x.textContent.trim()) && x.getClientRects().length; });
    if (b) b.click(); else say('Open the editor to make a new version from ' + c.tag + '.');
  }
  document.addEventListener('click', function (e) {
    var d = e.target.closest('[data-ltmenu]');
    if (d) { e.preventDefault(); e.stopPropagation(); return open(d); }
    var a = e.target.closest('[data-ltact]');
    if (a && menu && menu.contains(a)) { e.stopPropagation(); return act(a.dataset.ltact); }
    if (menu && !menu.contains(e.target)) close();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ctx) { e.stopPropagation(); var b = ctx.btn; close(); b.focus(); } }, true);
  addEventListener('scroll', function (e) { if (ctx && !(menu && menu.contains(e.target))) close(); }, true);
  window.CQVerMenu = { has: has, mark: mark };
})();
</script>
"""


def apply(s, sub, page):
    if HEAD_END not in s or '<button class="lt-head" data-ltdet' not in s:
        return s
    s = sub(s, HEAD_END, DOTS_BTN, page)
    # LX: a draft can start from any version, and the published version records where it came from
    if 'function startDraft(kind, id, o) {' in s:
        s = sub(s, "  const e = ent(kind, id), base = latest(kind, id);\n  const d = e.draft ? clone(e.draft) : { tag: o.tag || 'v' + (base.v + 1), cfg: clone(base.cfg), step: 1 };\n",
                "  const e = ent(kind, id), base = latest(kind, id);\n"
                "  const src = !e.draft && o && o.fromV != null ? vers(kind, id).find(x => x.v === o.fromV) : null;\n"
                "  const d = e.draft ? clone(e.draft) : { tag: o.tag || 'v' + (base.v + 1), cfg: clone((src || base).cfg), step: 1, ...(src && src.v !== base.v ? { from: src.v } : {}) };\n"
                "  LX_FROM[K(kind, id)] = d.from;\n", page)
        s = sub(s, "function startDraft(kind, id, o) {\n", "const LX_FROM = {};\nfunction startDraft(kind, id, o) {\n", page)
        s = sub(s, "  setDraft(st.kind, st.id, { tag: (st.d.tag || '').trim(), note: (st.d.note || '').trim(), cfg: clone(st.d.cfg), step,",
                "  setDraft(st.kind, st.id, { tag: (st.d.tag || '').trim(), note: (st.d.note || '').trim(), cfg: clone(st.d.cfg), step, ...(st.d.from != null ? { from: st.d.from } : {}),", page)
        s = sub(s, "  e.versions.push({ v, tag, from: latest(kind, id).v, date: today(), by: 'You', note: note || 'Published', cfg: clone(cfg) });\n",
                "  const fr = LX_FROM[K(kind, id)] != null ? LX_FROM[K(kind, id)] : e.draft && e.draft.from != null ? e.draft.from : latest(kind, id).v; delete LX_FROM[K(kind, id)];\n"
                "  e.versions.push({ v, tag, from: fr, date: today(), by: 'You', note: note || 'Published', cfg: clone(cfg) });\n", page)
        s = sub(s, "  openUpdate(x.kind, x.id, {\n    page: !!(opt && opt.page),\n",
                "  openUpdate(x.kind, x.id, {\n    page: !!(opt && opt.page),\n    fromV: opt && opt.fromV,\n", page)
        # the editor says which version it started from
        fromTag = "${(x => x ? x.tag : %s.base.tag)(%s.d.from != null ? vers(%s.kind, %s.id).find(v => v.v === %s.d.from) : null)}"
        s = sub(s, "`From ${tl.base.tag} → new version`", "`From " + fromTag % (('tl',) * 5) + " → new version`", page)
        s = sub(s, "`From ${mi.base.tag} → new version`", "`From " + fromTag % (('mi',) * 5) + " → new version`", page)
        s = sub(s, "`From ${ag.base.tag} → new version`", "`From " + fromTag % (('ag',) * 5) + " → new version`", page)
    return CSS + JS + s
