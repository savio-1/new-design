"""The standard Filters button on Doc store and on Context's Glossary.

Both pages keep their own filter row: the Filters button sits at its start and the old
Type / Added by / Tags / Created by / Any time dropdowns step aside (.cq-has-fb).
The filter code (fbkit.html + fbar.html) goes in after each page's <title>; F marks
where, so the live patch can carry one copy of it for both pages.

PAIRS: (old, new) replacements on the decoded pages, shared with the live patch.
"""
F = '\u0000F\u0000'   # stands for the filter code (fbkit + fbar)

DOC = [
    ('  <title>Cogentiq Builder — Doc store</title>\n', '  <title>Cogentiq Builder — Doc store</title>\n' + F),
    ('<div class="filter-row" id="filterRow">', '<div class="filter-row cq-has-fb" id="filterRow">'),
    ("const dsArch = d => !!(window.CQArchive && CQArchive.has('doc', d.id));\n", "const dsArch = d => !!(window.CQArchive && CQArchive.has('doc', d.id));\nconst DSFB = window.CQFB ? CQFB({\n"
     "  types: () => Object.keys(TYPES).filter(t => DOCS.some(d => d.type === t && !dsArch(d))).map(t => [t, TYPES[t].label]),\n"
     "  status: false, byLabel: 'Added by',\n"
     "  people: () => [...new Set(DOCS.filter(d => !dsArch(d)).map(d => PEOPLE[d.by].name))].sort(),\n"
     "  onChange: () => render() }) : null;\n"
     "if (DSFB) document.querySelector('#filterRow .filter-left').prepend(DSFB.el);\n"),
    ("  !!state.search.trim() || state.types.size > 0", "  !!state.search.trim() || !!(DSFB && DSFB.active()) || state.types.size > 0"),
    ("    if (state.types.size && !state.types.has(d.type)) return false;",
     "    if (DSFB && !DSFB.match({ type: d.type, by: PEOPLE[d.by].name, days: d.ago })) return false;\n    if (state.types.size && !state.types.has(d.type)) return false;"),
]

CTX = [
    ('  <title>Cogentiq Builder — Context</title>\n', '  <title>Cogentiq Builder — Context</title>\n' + F),
    ('<!-- Tags / Created by / Any time, and the view toggle -->\n            <div class="filter-row">',
     '<!-- Tags / Created by / Any time, and the view toggle -->\n            <div class="filter-row cq-has-fb">'),
    ("function visible() {\n  const q = state.query.trim().toLowerCase();",
     "/* the Filters button: status, tags, who made it and when it last changed */\n"
     "const GLFB = window.CQFB ? CQFB({\n"
     "  statusOnly: [['published', 'Published'], ['draft', 'Has a draft']],\n"
     "  tags: () => ALL_TAGS, people: () => ALL_AUTHORS,\n"
     "  onChange: () => render() }) : null;\n"
     "if (GLFB) document.querySelector('.gl-scroll .filter-row .filter-left').prepend(GLFB.el);\n"
     "function visible() {\n  const q = state.query.trim().toLowerCase();"),
    ("    if (state.tags.size && !g.tags.some((t) => state.tags.has(t))) return false;",
     "    if (GLFB && !GLFB.match({ st: [...new Set(g.versions.map((v) => v.status))], tags: g.tags, by: g.by, days: Math.max(0, Math.round(monthsAgo(g.updated))) })) return false;\n"
     "    if (state.tags.size && !g.tags.some((t) => state.tags.has(t))) return false;"),
]

PAIRS = DOC + CTX


def apply(s, sub, p, code):
    for a, b in (DOC if p == 'doc-store' else CTX if p == 'context' else []):
        s = sub(s, a, b.replace(F, code), p)
    return s
