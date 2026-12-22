"""No Workspace | Marketplace tabs on the list pages: a count of what the page shows ("38 agents"),
following search and filters. Tools and Integrations keep their Live | Templates tabs, with the
count on the Live tab."""

COUNT_CSS = """
.cq-count-title { margin: 0; color: var(--text-primary); font: 500 16px/24px var(--font-geist); letter-spacing: -.64px; white-space: nowrap; font-variant-numeric: tabular-nums; }
.cq-count-title > span { color: var(--text-secondary); }
.cq-tabcount { margin-left: 4px; padding: 0 5px; border-radius: var(--radius-sm, 4px); background: var(--backgrounds-card-bg-4); color: var(--text-teritiary); font: 400 12px/16px var(--font-geist-mono, monospace); }
"""


def _cut_seg(s, start, repl):
    a = s.index(start)
    b = s.index('</div>\n', a) + len('</div>\n')
    return s[:a] + repl + s[b:]


def counts(s, sub, page):
    if 'id="cqFbarCss"' in s:
        s = s.replace('<style id="cqFbarCss">', '<style id="cqFbarCss">' + COUNT_CSS, 1)
    if page == 'agents':
        s = _cut_seg(s, '      <div class="cq-seg" role="tablist" aria-label="Agents">',
                     '      <h2 class="cq-count-title" aria-live="polite">${list.length} <span>${list.length === 1 ? \'agent\' : \'agents\'}</span></h2>\n')
    elif page == 'assistants':
        s = _cut_seg(s, '      <div class="cq-seg" role="tablist" aria-label="Assistants">',
                     '      <h2 class="cq-count-title" aria-live="polite">${shown.length} <span>${shown.length === 1 ? \'assistant\' : \'assistants\'}</span></h2>\n')
    elif page == 'automations':
        s = sub(s, '<div class="cq-seg" id="auTabs" role="tablist" aria-label="Automations views">',
                '<h2 class="cq-count-title" id="auCountT" aria-live="polite">15 <span>automations</span></h2>\n'
                '            <div class="cq-seg" id="auTabs" role="tablist" aria-label="Automations views" hidden style="display:none">', page)
        s = sub(s, "  const rows = auFiltered();\n",
                "  const rows = auFiltered();\n"
                "  { const c = document.getElementById('auCountT'); if (c) c.innerHTML = rows.length + ' <span>' + (rows.length === 1 ? 'automation' : 'automations') + '</span>'; }\n", page)
    elif page == 'skills':
        # Escape: closeUpsell lives inside another script's closure, so the panel never closed
        s = sub(s, "  closePops();\n  closeUpsell();\n", "  closePops();\n  if (typeof closeUpsell === 'function') closeUpsell();\n", page)
        s = sub(s, '<div class="seg-control" role="tablist" aria-label="Skill source">',
                '<h2 class="cq-count-title" id="skCountT" aria-live="polite">13 <span>skills</span></h2>\n'
                '              <div class="seg-control" role="tablist" aria-label="Skill source" hidden style="display:none">', page)
        s = sub(s, "  $('skillCount').textContent = filterList(SKILLS).length;\n",
                "  $('skillCount').textContent = filterList(SKILLS).length;\n"
                "  $('skCountT').innerHTML = list.length + ' <span>' + (list.length === 1 ? 'skill' : 'skills') + '</span>';\n", page)
    elif page == 'model-hub':
        s = sub(s, '<span class="count-pill t-caption1-reg" id="modelCount">32</span>',
                '<span class="count-pill t-caption1-reg" id="modelCount" hidden style="display:none">32</span>', page)
        s = sub(s, '<h1 class="t-subhead1-med" style="margin:0" id="pageTitle">All models</h1>',
                '<h1 class="cq-count-title" id="pageTitle" aria-live="polite">32 <span>models</span></h1>', page)
        s = sub(s, "  $('pageTitle').textContent = !p || p.id === 'all' ? 'All models'\n    : /models$/i.test(p.name) ? p.name\n    : `${p.name} models`;\n",
                "  const n = +$('modelCount').textContent || 0; $('pageTitle').innerHTML = n + ' <span>' + (n === 1 ? 'model' : 'models') + '</span>';\n", page)
        s = sub(s, "  $('modelCount').textContent = list.length;\n",
                "  $('modelCount').textContent = list.length; renderTitle();\n", page)
        s = sub(s, "  $('modelCount').textContent = state.group === 'none' ? list.reduce((n, m) => n + VS(m).length, 0) : list.length;",
                "  $('modelCount').textContent = state.group === 'none' ? list.reduce((n, m) => n + VS(m).length, 0) : list.length; renderTitle();", page)
    elif page == 'tools':
        s = sub(s, 'data-lptab="live" role="tab" aria-selected="${live}">Live ${L}s</button>',
                'data-lptab="live" role="tab" aria-selected="${live}">Live ${L}s <span class="cq-seg-count">${list.length}</span></button>', page)
    elif page == 'integrations':
        s = sub(s, "  const rows = liveVisible(), wrap = $$('tableWrap');\n",
                "  const rows = liveVisible(), wrap = $$('tableWrap');\n"
                "  { const b = document.querySelector('[data-tab=\"live\"]'); if (b) b.innerHTML = 'Live integrations <span class=\"cq-tabcount\">' + rows.length + '</span>'; }\n", page)
    return s
