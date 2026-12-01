import re, json, base64, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dstreat
SRC, BUILDER, COG, OUT = sys.argv[1:5]
here = os.path.dirname(os.path.abspath(__file__))
pdir = os.path.join(COG, 'pages')
lxd = os.path.join(here, 'lx')
rd = lambda p: open(p, encoding='utf-8').read()

def once(s, old, new):
    assert s.count(old) == 1, (old[:90], s.count(old))
    return s.replace(old, new)

LX_MARKUP = rd(os.path.join(lxd, 'ap.html')) + '\n' + rd(os.path.join(lxd, 'lx-base.html')) + '\n' + rd(os.path.join(lxd, 'lx-extra.html'))
LX_JS = '<script>\n' + rd(os.path.join(lxd, 'lx.js')) + '\n</script>\n'

# ── integrations: versioning (vx) + the lineage chain (lx) ──
vx = rd(os.path.join(COG, 'vx.html'))
VX_CSS = vx[:vx.index('</style>') + len('</style>')]
vx = once(vx, '\n<script>\n(function () {', '\n' + LX_MARKUP + '\n' + LX_JS + '<script>\n(function () {')
# integrations are used by tools only — the chain starts there
vx = once(vx, """const usersOf = id => DEP_KEYS.filter(k => latestOf(k).cfg.uses[id] != null)
  .map(k => ({ id: k, kind: ENT[k].kind, name: latestOf(k).cfg.name, desc: latestOf(k).cfg.desc || latestOf(k).cfg.goal, v: latestOf(k).v, tag: latestOf(k).tag, usesV: latestOf(k).cfg.uses[id] }));""",
  "const usersOf = id => LX.dependents('integration', id);")
vx = once(vx, 'function openUsages(id, justPublished) {',
  "function openUsages(id, justPublished) {\n  return LX.cascade('integration', id, { published: justPublished, onClose: () => { renderTable(); setTimeout(() => openPanel(id, latestOf(id).v), 0); } });\n}\nfunction openUsagesOld(id, justPublished) {")
vx = once(vx, 'No agents or tools use it yet.', 'No tools use it yet.')
vx = once(vx, '\nrenderTable();\n})();\n</script>',
  "\nLX.host.intg = { versions: id => vers(id), name: id => liveById(id).name, apply: (id, ver) => { if (!ENT[id] || vers(id).some(x => x.v === ver.v)) return false; vers(id).push(ver); vers(id).sort((a, b) => a.v - b.v); syncLive(liveById(id)); return true; } };\nLX.host.logo = id => mark(liveById(id).lg);\nLX.host.flow = () => FLOW;\nLX.host.toast = toast;\nLX.syncMotion();\nrenderTable();\n})();\n</script>")
p = rd(os.path.join(pdir, 'integrations.html'))
a = p.index('<script>\nconst $ = id => document.getElementById(id);')
b = p.index('</script>', a) + len('</script>')
intg = p[:b] + '\n' + vx + p[b:]
open(os.path.join(COG, 'integrations-built.html'), 'w', encoding='utf-8').write(intg)

# ── model hub: cq components + vx styles + lineage + edit-as-new-version ──
lines = p.split('\n')
CQ_CSS = '<style>\n' + '\n'.join(lines[243:600] + lines[741:804] + lines[1339:1419]) + '\n</style>\n'
mh = rd(os.path.join(pdir, 'model-hub.html'))
i = mh.rindex('</body>')
mh = mh[:i] + CQ_CSS + VX_CSS + '\n' + LX_MARKUP + '\n' + LX_JS + rd(os.path.join(lxd, 'mh-x.html')) + rd(os.path.join(lxd, 'fam-mh.html')) + '\n' + mh[i:]
open(os.path.join(COG, 'model-hub-built.html'), 'w', encoding='utf-8').write(mh)

# ── automations: row menu + edit-as-new-version modal ──
au = rd(os.path.join(pdir, 'automations.html'))
i = au.rindex('</body>')
au = au[:i] + rd(os.path.join(COG, 'au-x.html')) + '\n' + VX_CSS + '\n' + LX_MARKUP + '\n' + LX_JS + "<script>\nLX.syncMotion();\nLX.mountListPage(document.getElementById('lxAuDrafts'), 'automation', { draftsOnly: true });\n</script>\n" + rd(os.path.join(lxd, 'ap-au.html')) + au[i:]
au = once(au, '<div class="cq-card-grid au-grid" id="auGrid"></div>', '<div id="lxAuDrafts" hidden></div>\n            <div class="cq-card-grid au-grid" id="auGrid"></div>')
open(os.path.join(COG, 'automations-built.html'), 'w', encoding='utf-8').write(au)

# ── automation builder page ──
bd = rd(BUILDER)
abd = os.path.join(here, 'ab')
bd = once(bd, '<title>Cogentiq Builder — Ask Tiq</title>', '<title>Automation editor</title>')
bd = bd.replace('</style>', rd(os.path.join(abd, 'ae.css')) + '\n</style>', 1)
bd = once(bd, '  <!-- step 2 · graphical setup · Figma 783:12334 -->', rd(os.path.join(abd, 'ae-markup.html')) + '\n  <!-- step 2 · graphical setup · Figma 783:12334 -->')
bd = once(bd, 'setTimeout(openPanel, reduced ? 0 : 620);', '/* the Tiq panel stays closed here; ⌘K or the launcher opens it */')
bd = once(bd, '\n})();\n</script>\n\n</body></html>', '\n' + rd(os.path.join(abd, 'ae.js')) + '\n})();\n</script>\n\n</body></html>')
open(os.path.join(COG, 'automation-builder.html'), 'w', encoding='utf-8').write(bd)

# ── Pages of our own (Version updates, Tools, Agents, Assistants), built on the account pages' frame ──
def own_page(title, sub, mount, rail=None, bar=False):
    t = rd(os.path.join(pdir, 'pat-tokens.html'))
    t = once(t, '<title>Cogentiq Builder · Personal access tokens</title>', '<title>Cogentiq Builder · ' + title + '</title>')
    t = once(t, '<span class="cq-subhead2-med">Personal access tokens</span><span class="hdr-sub cq-caption-reg">Tokens that let scripts and tools act as you.</span>',
      '<span class="cq-subhead2-med">' + title + '</span><span class="hdr-sub cq-caption-reg">' + sub + '</span>')
    a = t.index('<div class="cq-page__content cq-scroll-y">')
    z = t.index('        </section>', a)
    # the Agents landing renders the platform page bar itself; the other own pages mount inside the scroll area
    t = t[:a] + ('<div class="pg-root" id="pgRoot"></div>\n' if bar else '<div class="cq-page__content cq-scroll-y"><div class="vu" id="pgRoot"></div></div>\n') + t[z:]
    a = t.index('<script>', t.index('        </section>'))
    z = t.index('</script>', a) + len('</script>')
    assert 'ptRows' in t[a:z]
    t = t[:a] + t[z:]
    if rail:
        t = once(t, '<button class="rail-btn" title="' + rail + '">', '<button class="rail-btn is-active" title="' + rail + '" aria-current="page">')
    i = t.rindex('</body>')
    return t[:i] + VX_CSS + '\n' + LX_MARKUP + '\n' + LX_JS + "<script>\nLX.syncMotion();\n" + mount + "\n</script>\n" + t[i:]
vu = own_page('Version updates', 'What is on the latest version, and what still uses an older one.', "LX.mountUpdatesPage(document.getElementById('pgRoot'));")
open(os.path.join(COG, 'version-updates-built.html'), 'w', encoding='utf-8').write(vu)
LISTS = {}
for kind, fn, title, sub, rail in [('tool', 'tools.html', 'Tools', 'Tools your agents call to read, write and run things.', 'Tools'),
                                   ('agent', 'agents.html', 'Agents', 'Agents that plan and run tasks with your tools.', 'Agents'),
                                   ('assistant', 'assistants.html', 'Assistants', 'Assistants your teams chat with.', 'Assistants')]:
    if kind == 'agent':
        # the Agents landing follows its own Figma frame, with the design-system agent icons
        t = own_page(title, sub, '', rail, bar=True)
        i = t.rindex('</body>')
        LISTS[fn] = t[:i] + rd(os.path.join(lxd, 'agents-assets.html')) + rd(os.path.join(lxd, 'agents-page.html')) + t[i:]
    else:
        if kind == 'tool':  # the Integrations page's layout
            LISTS[fn] = own_page(title, sub, "LX.mountListPage(document.getElementById('pgRoot'), 'tool', { bar: true });", rail, bar=True)
            LISTS[fn] = LISTS[fn].replace('<script>\nLX.syncMotion();', '<script>\n' + rd(os.path.join(lxd, 'tool-catalog.js')) + '</script>\n<script>\nLX.syncMotion();', 1)
        elif kind == 'assistant':
            # the Assistants flow follows Figma "Assistants- Builder": landing, New assistant, builder canvas, publish, chat
            t = own_page(title, sub, '', rail, bar=True)
            i = t.rindex('</body>')
            LISTS[fn] = t[:i] + rd(os.path.join(lxd, 'agents-assets.html')) + (lambda a: a[:a.index('</style>') + 8])(rd(os.path.join(lxd, 'agents-page.html'))) + '\n' + rd(os.path.join(lxd, 'assistants-page.html')) + '<script>\n' + rd(os.path.join(lxd, 'assistants.js')) + '\n</script>\n' + t[i:]
        else:
            LISTS[fn] = own_page(title, sub, "LX.mountListPage(document.getElementById('pgRoot'), '" + kind + "');", rail)
    open(os.path.join(COG, fn.replace('.html', '-built.html')), 'w', encoding='utf-8').write(LISTS[fn])

# every page's profile menu links to it
PM_ROW = """'<button type="button" class="cq-pm-row" data-act="settings">' +"""
PM_NEW = """'<button type="button" class="cq-pm-row" data-act="versions">' + '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="4" cy="3.5" r="1.6" stroke="currentColor" stroke-width="1.3"/><circle cx="4" cy="12.5" r="1.6" stroke="currentColor" stroke-width="1.3"/><circle cx="12" cy="6" r="1.6" stroke="currentColor" stroke-width="1.3"/><path d="M4 5.1v5.8M12 7.6c0 2.4-2.6 2.6-6.6 4.2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>' +
        '<span class="lbl">Version updates</span></button>' +
      """ + PM_ROW
def link(t):
    t = t.replace("    'automations': 'automations.html',\n", "    'automations': 'automations.html',\n    'tools': 'tools.html',\n    'agents': 'agents.html',\n    'assistants': 'assistants.html',\n", 1)
    if PM_ROW not in t: return t
    t = t.replace(PM_ROW, PM_NEW, 1)
    return t.replace("      settings: { url: 'settings.html',   title: 'Settings' }", "      settings: { url: 'settings.html',   title: 'Settings' },\n      versions: { url: 'version-updates.html', title: 'Version updates' }", 1)

sk = rd(os.path.join(pdir, 'skills.html'))
i = sk.rindex('</body>')
sk = sk[:i] + rd(os.path.join(lxd, 'ap.html')) + rd(os.path.join(lxd, 'ap-skills.html')) + sk[i:]
open(os.path.join(COG, 'skills-built.html'), 'w', encoding='utf-8').write(sk)
built = {'integrations.html': intg, 'automations.html': au, 'model-hub.html': mh, 'skills.html': sk}
pages = {}
for name in sorted(os.listdir(pdir)):
    t = built.get(name) or rd(os.path.join(pdir, name))
    pages[name] = base64.b64encode(dstreat.treat(link(t), name).encode('utf-8')).decode('ascii')
pages['version-updates.html'] = base64.b64encode(dstreat.treat(link(vu), 'version-updates.html').encode('utf-8')).decode('ascii')
for fn, t in LISTS.items(): pages[fn] = base64.b64encode(dstreat.treat(link(t), fn).encode('utf-8')).decode('ascii')
pages['automation-builder.html'] = base64.b64encode(dstreat.treat(bd, 'automation-builder.html').encode('utf-8')).decode('ascii')
# the standalone built pages the tests open get the same treatment
for fn in os.listdir(COG):
    if fn.endswith('-built.html') or fn == 'automation-builder.html':
        fp = os.path.join(COG, fn); _t = dstreat.treat(rd(fp), fn); open(fp, 'w', encoding='utf-8').write(_t)

shell = rd(SRC)
shell = shell[shell.index('<title>'):].replace('</body></html>', '').rstrip() + '\n'
m = re.search(r'var PAGES = (\{.*?\});\n', shell, re.S)
order = list(json.loads(m.group(1)).keys()) + ['automation-builder.html', 'version-updates.html', 'tools.html', 'agents.html', 'assistants.html']
assert set(order) == set(pages), set(order) ^ set(pages)
new = '{' + ', '.join(json.dumps(k) + ': ' + json.dumps(pages[k]) for k in order) + '}'
shell = shell[:m.start(1)] + new + shell[m.end(1):]
shell = once(shell, '  var brand = null;\n', '  var brand = null;\n  var shared = {};\n')
shell = once(shell, '{ cqTheme: theme, cqThemePref: themePref, cqBrand: brand }', '{ cqTheme: theme, cqThemePref: themePref, cqBrand: brand, cqShared: shared }')
shell = once(shell, "    if (typeof data.cqNav === 'string') show(data.cqNav);",
             "    if (data.cqShare && typeof data.cqShare === 'object') { for (var k in data.cqShare) shared[k] = data.cqShare[k]; frames.forEach(tellState); }\n    if (typeof data.cqNav === 'string') show(data.cqNav);")
shell = once(shell, '<title>CogentIQ Platform</title>', '<title>CogentIQ Versioning</title>')
# every open starts fresh: forget the update flow, workspace and last page
shell = once(shell, '  var brand = null;\n  var shared = {};\n', '  var brand = null;\n  var shared = {};\n  try { localStorage.removeItem(\'vx-flow\'); localStorage.removeItem(\'cq-brand\'); } catch (e) {}\n  window.addEventListener(\'pageshow\', function (e) { if (e.persisted) location.reload(); });\n')
shell = once(shell, "    if (h && PAGES[h + '.html']) initial = h + '.html';\n", "    if (h) history.replaceState(null, '', location.pathname + location.search);\n")
# a frame being reused still holds the old page for a moment; don't take that for the new one
shell = once(shell, "    incoming.addEventListener('load', once);\n    incoming.srcdoc = decode(PAGES[name]);",
  "    var oldDoc = null; try { oldDoc = incoming.contentDocument; } catch (e) {}\n    incoming.addEventListener('load', once);\n    incoming.srcdoc = decode(PAGES[name]);")
shell = once(shell, "      if (doc && doc.readyState !== 'loading' && doc.querySelector('[aria-label=\"Platform\"]')) return once();",
  "      if (doc && doc !== oldDoc && doc.readyState !== 'loading' && doc.querySelector('[aria-label=\"Platform\"]')) return once();")
open(OUT, 'w', encoding='utf-8').write(shell)
print('ok', len(shell))
