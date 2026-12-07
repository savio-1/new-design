"""Design-system treatment applied to every built page.

1. Token layer generated from the Figma library (Variable collection, Light/Dark):
   every semantic variable plus the primitive ramps, so a value changed in Figma
   maps to exactly one line here.
2. The full Geist type scale (28 Figma text styles) as tokens and classes.
3. A DS icon sprite (Figma Iconography + Tabler additions) and remaps of
   hand-drawn icons onto it.
4. Literal colours in CSS swapped for tokens; off-scale font sizes snapped to
   the DS scale.
"""
import re, os, json, hashlib

H = os.path.dirname(os.path.abspath(__file__))
rd = lambda p: open(p, encoding='utf-8').read()

# ── 1 · tokens ─────────────────────────────────────────────────────────────
PRIM = {}
for line in open(os.path.join(H, 'ds/primitives.txt')):
    fam, *vals = line.split()
    for v in vals:
        k, h = v.split(':')
        PRIM['--' + fam + '-' + k] = '#' + h
PRIM['--white'] = '#ffffff'

art = json.load(open(os.path.join(H, 'tokens-artifact.json')))
SEM = {}  # name -> (dark, light)
for k, d in art['dark'].items():
    if k.startswith(('--backgrounds-', '--strokes-', '--text-')) and d.strip().startswith('#'):
        SEM[k] = (d.strip(), art['light'].get(k, d).strip())
FIGMA_FIX = {  # values that had drifted from Figma (dark, light)
    '--backgrounds-badge-indigo': ('#06082a', '#f4f5ff'),
    '--strokes-icon-default': ('#9e9e9e', '#757575'),
    '--strokes-colour-green': ('#024626', '#cff7d3'),
    '--strokes-colour-indigo': ('#292fa3', '#dbddfc'),
    '--text-coloured-light-green': ('#689f38', '#689f38'),
}
SEM.update(FIGMA_FIX)
SEM.update({  # Figma: Effects/Focus ring and the Code/Syntax colours (added to the library after the first sync)
    '--effects-focus-ring': ('rgba(13, 153, 255, .40)', 'rgba(13, 153, 255, .30)'),
    '--effects-focus-ring-error': ('rgba(242, 72, 34, .35)', 'rgba(242, 72, 34, .25)'),
    '--code-syntax-plain': ('#ffffff', '#121212'), '--code-syntax-keyword': ('#44aaf3', '#0d99ff'),
    '--code-syntax-type': ('#bb7fff', '#9747ff'), '--code-syntax-string': ('#85e0a3', '#14ae5c'),
    '--code-syntax-literal': ('#ce7012', '#dd7c0e'), '--code-syntax-attribute': ('#35caf0', '#00a2c2'),
    '--code-syntax-function': ('#ff8f00', '#ff8f00'), '--code-syntax-comment': ('#8c8c8c', '#8c8c8c'),
    '--code-syntax-punctuation': ('#bdbdbd', '#616161'),
})
for line in open(os.path.join(H, 'ds/figma-missing.txt')):
    k, d, l = line.strip().split('|')
    SEM[k] = (d, l)

ALIAS = {  # names code already uses → the Figma variable they mean
    '--backgrounds-button-primary-colour': 'var(--backgrounds-button-primary)',
    '--vx-warn-ink': 'var(--backgrounds-page-bg-2)',
}
TYPE = [  # Figma text styles: name, size, line-height, letter-spacing %, weights
    ('head1', 48, 52, -4, {'reg': 400, 'med': 500}),
    ('head2', 36, 40, -4, {'reg': 400, 'med': 500}),
    ('subhead1', 24, 32, -4, {'reg': 400, 'med': 500, 'semibold': 600, 'bold': 700}),
    ('subhead2', 18, 28, -4, {'reg': 400, 'med': 500, 'semibold': 600, 'bold': 700}),
    ('body1', 16, 24, -4, {'light': 300, 'reg': 400, 'med': 500, 'semibold': 600, 'bold': 700}),
    ('body2', 14, 20, -4, {'light': 300, 'reg': 400, 'med': 500, 'semibold': 600, 'bold': 700}),
    ('caption1', 12, 16, -2, {'reg': 400, 'med': 500, 'semibold': 600}),
    ('caption2', 10, 14, -2, {'reg': 400, 'med': 500, 'semibold': 600}),
]
EXISTING_CLASSES = {'cq-subhead1-med', 'cq-subhead2-med', 'cq-body1-med', 'cq-body1-reg', 'cq-body2-med', 'cq-body2-reg'}

def ls(size, pct): return f'{round(size * pct / 100, 2)}px'

def token_css():
    o = ['<style id="cqDsTokens">',
         '/* Cogentiq design system · generated from the Figma library (Variable collection, Light/Dark). Do not hand-edit values. */',
         ':root {']
    o += [f'  {k}: {v};' for k, v in PRIM.items()]
    o += [f'  {k}: {d};' for k, (d, l) in SEM.items()]
    o += [f'  {k}: {v};' for k, v in ALIAS.items()]
    o.append('  ' + ' '.join(f'--space-{n}: {n}px;' for n in (2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48)) + '  /* Figma: Dimensions / Spacing */')
    o.append('  --text-tertiary: var(--text-teritiary);  /* Figma: Text/Tertiary (renamed from Teritiary) */')
    for n, s, lh, p, _ in TYPE:
        o.append(f'  --fs-{n}: {s}px; --lh-{n}: {lh}px; --ls-{n}: {ls(s, p)};')
    o.append('}')
    o.append(':root[data-mode="dark"] {' + ' '.join(f'{k}: {d};' for k, (d, l) in SEM.items()) + '}')
    o.append(':root[data-mode="light"] {' + ' '.join(f'{k}: {l};' for k, (d, l) in SEM.items()) + '}')
    # text styles: one class per Figma style (the eight the pages already had are left as they are)
    for n, s, lh, p, ws in TYPE:
        names = [n] + (['caption'] if n == 'caption1' else [])
        for w, wv in ws.items():
            lh2 = 24 if (n == 'subhead2' and w == 'med') else lh
            for nm in names:
                cls = f'cq-{nm}-{w}'
                if cls in EXISTING_CLASSES: continue
                if nm == 'caption' and w in ('reg', 'med'): continue
                o.append(f'.{cls} {{ font: {wv} {s}px/{lh2}px var(--font-geist); letter-spacing: {ls(s, p)}; }}')
    # Geist Mono: the Mono/* text styles added to the Figma library (figures, IDs, versions, timestamps, code)
    for n, sz, lh in [('caption2', 10, 14), ('caption1', 12, 16), ('body2', 14, 20), ('body1', 16, 24), ('subhead1', 24, 32)]:
        for w, wv in [('reg', 400), ('med', 500)]:
            o.append(f'.cq-mono-{n}-{w} {{ font: {wv} {sz}px/{lh}px var(--font-geist-mono); letter-spacing: 0; }}')
    # Icons: every stroke draws at exactly 1.5px, at whatever size the icon is shown (DS icon grid: 1.5 stroke).
    # Art that only lives in a sprite (logos, avatars, illustrations, file tiles) keeps its own strokes.
    art = ['ic-pp_ellipse', 'ic-pp_icon', 'ic-pp_group', 'ic-pp_line', 'cx-illus', 'ic-fig-', 'df-', 'ic-logoonly', 'ic-openai',
           'ic-huggingface', 'ic-avatar', 'cx-avatar', 'cx-b-', 'cb-dia-', 'cx-dot-', 'ic-pilldiv', 'ic-online', 'ic-tiq']
    notart = ''.join(f':not([id^="{a}"])' for a in art)
    sized = ':is(.cq-ic,.ic,[width="12"],[width="14"],[width="16"],[width="18"],[width="20"],[width="24"])'
    o.append(f'symbol{notart} [stroke]:not([stroke="none"]), symbol{notart}[stroke]:not([stroke="none"]) *, '
             f'svg{sized} [stroke="currentColor"], svg{sized}[stroke="currentColor"] * '
             '{ stroke-width: 1.5px; vector-effect: non-scaling-stroke; }')
    # Hover: every interactive control answers the pointer (DS hover tokens)
    o += [
        '.cq-seg > button:not(.is-active):hover { color: var(--text-primary); background: color-mix(in srgb, var(--backgrounds-card-bg-2) 55%, transparent); }',
        '.cq-seg--icon > button:not(.is-active):hover { color: var(--text-secondary); background: var(--backgrounds-hover); }',
        'label.cq-search:hover:not(:focus-within) { background: var(--backgrounds-type-search-hover); border-color: var(--strokes-type-hover); }',
        '.lp-row:hover, .vu-row:hover { background: var(--backgrounds-table-hover); }',
        '.seg-control > button:not(.is-active):hover { color: var(--text-primary); background: color-mix(in srgb, var(--backgrounds-card-bg-2) 55%, transparent); }',
        '.seg-view > button:not(.is-active):hover { color: var(--text-secondary); background: var(--backgrounds-hover); }',
        '.panel-link:hover { color: var(--text-primary); text-decoration: underline; text-underline-offset: 3px; }',
        '.ctx-toggle:hover .ctx-q, .ctx-toggle:hover .ctx-chev { color: var(--text-primary); }',
        '.rail-market:hover { filter: brightness(1.08); }',
        '.cq-pm-trigger:hover:not([aria-expanded="true"]) { box-shadow: 0 0 0 2px var(--strokes-card-hover); }',
    ]
    # Focus: a focused field keeps its blue stroke and gains the DS focus glow (Effects/Focus ring, 2px spread)
    o += [
        '.cq-control:focus-within, .cq-search:focus-within, .ac-input:focus-within, .lx-ez__tag:focus-within, .lx-tp__ctl:focus-within, .pt-date__btn.is-open, .pt-date__btn:focus-visible, .cq-input:focus, .cq-textarea:focus, .vx-input:focus, .vx-field input:focus, .vx-field textarea:focus { box-shadow: 0 0 0 2px var(--effects-focus-ring); }',
        '.cq-control.is-error:focus-within, .cq-control[aria-invalid="true"]:focus-within, .is-error > .cq-control:focus-within { box-shadow: 0 0 0 2px var(--effects-focus-ring-error); }',
    ]
    # Step tabs: the DS Form state (Done / Current / Todo) at 16px
    o += ['.vx-step-ic { width: 16px; height: 16px; }', '.vx-steps .cq-seg > button.is-done { color: var(--text-primary); }']
    # Code: the DS Code/Syntax colours (keyword, type, string, literal, attribute, function, comment, punctuation, plain)
    o += ['.sx-k, .sx-t, .sx-s, .sx-l, .sx-a, .sx-f, .sx-c, .sx-p { font-style: normal; }',
          '.sx-k { color: var(--code-syntax-keyword); } .sx-t { color: var(--code-syntax-type); } .sx-s { color: var(--code-syntax-string); } .sx-l { color: var(--code-syntax-literal); }',
          '.sx-a { color: var(--code-syntax-attribute); } .sx-f { color: var(--code-syntax-function); } .sx-c { color: var(--code-syntax-comment); } .sx-p { color: var(--code-syntax-punctuation); }',
          '.au-cv-pill--code, .ckcv-pill--code { color: var(--code-syntax-plain) !important; }']
    # buttons: the Figma sizes and styles the pages lacked, and hover from the DS hover tokens
    o += [
        '.cq-btn--xl { height: 44px; padding: 0 16px; }',
        '.cq-btn--l { height: 36px; padding: 0 12px; }',
        '.cq-btn--tonal:hover:not(:disabled), .cq-btn--tonal-1:hover:not(:disabled) { filter: none; background: var(--backgrounds-button-hover-tonal-1); }',
        '.cq-btn--tonal-2:hover:not(:disabled) { filter: none; background: var(--backgrounds-button-hover-tonal-2); }',
        '.cq-btn--ghost:hover:not(:disabled) { background: var(--backgrounds-hover); }',
        '.cq-btn--outline { background: transparent; color: var(--text-primary); box-shadow: inset 0 0 0 1px var(--strokes-type-default); }',
        '.cq-btn--outline:hover:not(:disabled) { box-shadow: inset 0 0 0 1px var(--strokes-type-hover); background: var(--backgrounds-hover); }',
        '.cq-btn--text { background: transparent; color: var(--text-coloured-blue); padding-left: 4px; padding-right: 4px; }',
        '.cq-btn--text:hover:not(:disabled) { text-decoration: underline; text-underline-offset: 3px; }',
    ]
    # Version tag (DS Version tag · Size=Compact): one look for the version beside every artifact name, on every page.
    # Neutral grey for a published version, blue "Draft" for an artifact that has no published version yet
    # (or "Draft v3" when a new version is saved but not published). 16px, 10px Geist Mono, 4px corners.
    VT = '.agl-ver, .ap-ver, .mx-ver, .lp-card__v, .vx-ver, .vu-tag, .cq-vtag, .ae-rnm .ae-vtg'
    DT = '.lp-draft, .agl-draft, .vx-drafttag, .as-card__draft, .cq-vtag--draft, .agl-ver.is-draft, .ap-ver.is-draft, .cq-vtag.is-draft'
    o += [
        VT + ' { flex: none; display: inline-flex !important; align-items: center; box-sizing: border-box; height: 16px !important; min-width: 0; padding: 0 4px !important; border: 0 !important; border-radius: 4px !important; background: var(--backgrounds-badge-grey) !important; color: var(--text-secondary) !important; font: 500 10px/16px var(--font-geist-mono) !important; letter-spacing: 0 !important; white-space: nowrap; vertical-align: middle; text-transform: none; }',
        DT + ' { flex: none; display: inline-flex !important; align-items: center; box-sizing: border-box; height: 16px !important; padding: 0 5px !important; border: 0 !important; border-radius: 4px !important; background: var(--backgrounds-badge-blue) !important; color: var(--text-coloured-blue) !important; font: 500 10px/16px var(--font-geist) !important; letter-spacing: 0 !important; white-space: nowrap; vertical-align: middle; }',
        '.vx-ver--old { color: var(--text-teritiary) !important; }',
        '.ax-v { font-size: 10px; }',
        '.cq-artopt__nm { display: flex; align-items: center; gap: 6px; min-width: 0; }',
        '.cq-artopt__nm > b { min-width: 0; font-weight: inherit; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    ]
    o.append('</style>')
    return '\n'.join(o) + '\n'

# ── 3 · icons ──────────────────────────────────────────────────────────────
DSI = json.load(open(os.path.join(H, 'ds/ds-icons.json')))
TAB = {}
for f in sorted(os.listdir(os.path.join(H, 'tabler'))):
    s = rd(os.path.join(H, 'tabler', f))
    body = re.sub(r'^[\s\S]*?<path stroke="none"[^>]*/>', '', s)
    body = re.sub(r'</svg>\s*$', '', body).strip()
    body = re.sub(r'\s*\n\s*', '', body).replace(' />', '/>')
    TAB['t-' + f[:-4]] = body

def sprite():
    o = ['<svg id="cqDsIcons" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden">',
         '<!-- Design-system icons. 20px set: Figma Iconography (496:227152). t-*: Tabler additions, also added to the Figma library. -->']
    for k, b in DSI.items():
        o.append(f'<symbol id="ds-{k}" viewBox="0 0 20 20" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">{b}</symbol>')
    for k, b in TAB.items():
        if k == 't-star-filled':
            o.append(f'<symbol id="ds-{k}" viewBox="0 0 24 24" fill="currentColor">{b}</symbol>')
        else:
            o.append(f'<symbol id="ds-{k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{b}</symbol>')
    o.append('</svg>')
    return '\n'.join(o) + '\n'

def symbol_body(name):
    if name.startswith('t-'):
        if name == 't-star-filled':
            return 'viewBox="0 0 24 24" fill="currentColor"', TAB[name]
        return 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"', TAB[name]
    return 'viewBox="0 0 20 20" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"', DSI[name]

# Symbols in the page sprites that duplicate a DS icon (or need a Tabler one)
SYM_MAP = {
    'i-search': 'search', 'i-bell': 'bell', 'i-close': 'close', 'i-x': 'close', 'ag-i-x': 'close',
    'i-check': 'tick', 'ic-check': 'tick', 'ic-tick': 'tick', 'ag-i-check': 'tick', 'i-dots': 'options',
    'i-pencil': 'edit', 'i-edit': 'edit', 'dc-pencil': 'edit', 'ag-i-edit': 'edit',
    'i-clock': 'clock', 'ic-clock': 'clock', 'i-play': 'play-outline', 'i-extlink': 'external',
    'i-sun': 'light', 'ic-sun': 'light', 'i-moon': 'dark', 'ic-moon': 'dark', 'i-info': 'info',
    'i-chev-left': 'arrow-left', 'i-back': 'arrow-left', 'i-chev-right': 'arrow-right', 'i-caret': 'arrow-right',
    'ic-arrowright': 'arrow-right', 'i-chev-down': 'arrow-down', 'i-arrow-right': 'big-arrow-right', 'i-arrow-r': 'big-arrow-right',
    'i-plus': 'plus', 'ag-i-plus': 'plus', 'i-code': 'code', 'i-nt-code': 'code', 'i-chat': 'chat', 'i-people': 'users',
    'i-refresh': 'reload', 'i-expand': 'expand', 'i-alert': 't-alert-triangle', 'i-shield': 'guardrails', 'i-globe': 'web',
    'i-cal': 'calendar', 'i-db': 'data', 'i-doc': 'file', 'sk-file': 'file', 'i-api': 'api', 'i-cloud': 'cloud',
    'i-hitl': 'hitl', 'i-nt-hitl': 'hitl', 'i-spark': 'ai', 'ic-sparkle': 'ai', 'i-chart': 'trend', 'i-filter': 'filter',
    'i-gears': 'settings', 'i-bars': 'dashboard', 'i-branch': 't-git-branch', 'i-bolt': 't-bolt', 'i-pause': 't-player-pause',
    'i-pin': 't-pin', 'i-dollar': 't-currency-dollar', 'i-layers': 't-stack-2', 'i-flow': 'automation',
    'i-automation-flow': 'automation', 'i-automations': 'automation', 'i-tools': 'tools', 'ag-i-tools': 'tools',
    'i-skill': 'skill', 'ag-i-skill': 'skill', 'i-key': 'key', 'ic-gridview': 't-layout-grid', 'ic-listview': 't-list',
    'ic-chevronsright': 't-chevrons-right', 'ic-panelright': 'open-panel', 'dc-star': 't-star', 'dc-star-fill': 't-star-filled',
    'dc-download': 'download', 'dc-folder': 'folder', 'ag-i-agent': 'agent', 'i-agent': 'agent', 'ag-i-model': 'brain',
}
# Inline hand-drawn icons, by fingerprint of their markup (viewBox + body)
INLINE_MAP = {
    '0bcdc992c0': 'dark', '6f9302a37f': 'external', '67d6a6d3d7': 'external', '44946b4fdf': 'settings', '4bbfdc9647': 'chat',
    '0753a8348a': 'key', '9b1a12688d': 'close', '02d54ec133': 'tick', 'd003b23b52': 'arrow-right', 'dfd8ac2f25': 'done',
    'e1654631b2': 'tick', '9262e69ba9': 'search', '6c5b365ec7': 'plus', '15fe673d25': 'copy', 'd0c18aba6e': 'show',
    '6a52ecee59': 't-alert-triangle', 'a8966d5aad': 'tick', '3754d87b26': 'arrow-left', 'ae713dbc6b': 'arrow-right',
    'c680894d3a': 'delete', 'e0cd5472bc': 'key', '3ae38c26a4': 'big-arrow-right', '1d8abf4d66': 't-tag', '9dc7ddcda7': 'tick',
    'f2af405cf1': 'copy', '4b3a82015e': 'close', '7b1d0b2d50': 'expand', 'f7863c5719': 'close', '199050688f': 'close',
    '0c0dc033f8': 't-git-branch', '2dfde90680': 'data', '0b9fb49ef4': 'link', '4e351aec7d': 'edit', 'b910077c08': 'guardrails',
    'd476178426': 'calendar', 'feda073c3d': 'arrow-down', '3ee890196f': 'error', 'de9bde626e': 'hide', 'c739eed2e8': 'tick',
    '48021633a1': 'edit', '920fb61bc8': 'guardrails', '6494fcbab1': 'web', 'fec7a62ce7': 'bell', '87c978c570': 't-star-filled',
    '0357b36bd8': 'user', '99977ba1dd': 'light', 'abdb23d9f1': 'users', '22d8d56365': 'upload', '895a4e80cf': 'tick',
    'ce66dc69d6': 'edit', 'f3a4b0c52a': 'share', '2a43554fb0': 'arrow-down', '1b55e2866d': 'arrow-left', 'd190b48809': 'options-v',
    '9fba608051': 'close', '16eeb5c639': 't-building-store', 'fde0cf2e8e': 'users', 'ff27d8ff37': 'copy', '2a1a59fb0e': 'delete',
    '29d823103b': 'tools', '2eb9298138': 'arrow-down', 'ab91d9183c': 'integrations', '3aed4b4b3e': 'automation',
    '882c1a1b93': 'assistant', '6507c7a733': 'ai', 'ba44efcc75': 'edit', '7cd729a009': 't-layout-grid', 'c1bf13f18e': 't-list',
    '400b869307': 'options', 'f364d0bd0c': 'chat', '91f59ee67b': 'delete', '11ea39e8a4': 'done', 'b46b64e5d4': 'ai',
    'c6fdf37e3a': 't-git-branch', 'f8512f1942': 'copy', 'f0c6045f76': 'share', '0616d5f79f': 'tools', 'a948a1e20b': 'big-arrow-right',
    '3d836c8fe1': 'key', '483eb430d4': 'show', '2cd48a30c5': 'done', '74712cb641': 'delete', '0ea83afcde': 'tick',
}

def fp(vb, body): return hashlib.md5((vb + body).encode()).hexdigest()[:10]

def remap_icons(t, stats):
    def sym(m):
        sid = m.group(1)
        name = SYM_MAP.get(sid)
        if not name: return m.group(0)
        attrs, body = symbol_body(name)
        stats['symbols'] += 1
        return f'<symbol id="{sid}" {attrs}>{body}</symbol>'
    t = re.sub(r'<symbol id="([^"]+)" viewBox="[^"]+"[^>]*>[\s\S]*?</symbol>', sym, t)
    def inl(m):
        attrs, body = m.group(1), m.group(2)
        vb = re.search(r'viewBox="([^"]+)"', attrs)
        if not vb: return m.group(0)
        name = INLINE_MAP.get(fp(vb.group(1), body))
        if not name: return m.group(0)
        stats['inline'] += 1
        a = re.sub(r'\s*viewBox="[^"]+"', '', attrs)
        a = re.sub(r'\s*fill="none"', '', a)
        return f'<svg{a} viewBox="0 0 {24 if name.startswith("t-") else 20} {24 if name.startswith("t-") else 20}"><use href="#ds-{name}"/></svg>'
    t = re.sub(r'<svg\b([^>]*)>((?:(?!<svg\b)[\s\S])*?)</svg>', inl, t)
    return t

# ── 4 · colours and type inside CSS ────────────────────────────────────────
HEX = re.compile(r'(?<![\w&])#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![\w-])')
BY_HEX = {}
for k, v in PRIM.items(): BY_HEX.setdefault(v, k)
for k, (d, l) in SEM.items():  # alpha tints are semantic only
    if len(d) == 9 and d == l: BY_HEX.setdefault(d, k)
SNAP = {  # off-palette UI colours → nearest DS ramp step
    '#9b7bff': '--purple-450', '#22a447': '--green-500', '#ffb02f': '--orange-500', '#e8833a': '--orange-800',
    '#2ba6ff': '--blue-450', '#4a4a4a': '--grey-800', '#3a3a3a': '--grey-800', '#262626': '--grey-900',
    '#2e2e2e': '--grey-850', '#2b2b2b': '--grey-850', '#e5484d': '--red-500', '#ececec': '--grey-200',
    '#f4f5f8': '--grey-100', '#22a04b': '--green-500', '#8a4a0e': '--orange-950', '#3f3cc4': '--indigo-700',
    '#0d3b4d': '--cyan-900', '#0d3524': '--green-1000', '#4d2a06': '--orange-1000', '#26247a': '--indigo-900',
}
def norm_hex(h):
    h = h.lower()
    if len(h) == 3: h = ''.join(c * 2 for c in h)
    return '#' + h
SKIP_PROPS = ('mask', '-webkit-mask', 'mask-image', '-webkit-mask-image')

def swap_hex_in_value(val, prop, stats, self_name=None):
    if prop.strip().lower().startswith(SKIP_PROPS) or 'url(' in val: return val
    def rep(m):
        h = norm_hex(m.group(1))
        tok = BY_HEX.get(h) or SNAP.get(h)
        if not tok or tok == self_name: return m.group(0)
        stats['hex'] += 1
        if h in SNAP: stats['snapped'] += 1
        return f'var({tok})'
    return HEX.sub(rep, val)

SIZE_MAP = {9: 10, 9.5: 10, 10: 10, 10.5: 10, 11: 12, 11.5: 12, 12: 12, 12.5: 12, 13: 14, 13.5: 14, 14: 14, 15: 16, 16: 16,
            17: 18, 18: 18, 20: 18, 22: 24, 24: 24, 26: 24, 28: 24, 32: 36, 36: 36, 48: 48}
LH = {10: 14, 12: 16, 14: 20, 16: 24, 18: 24, 24: 32, 36: 40, 48: 52}
PCT = {10: -2, 12: -2}

def snap_font(body, stats):
    """body is one rule's declarations (no braces)."""
    changed = False
    def short(m):
        nonlocal changed
        w, size, lh, rest = m.group(1), float(m.group(2)), m.group(3), m.group(4)
        s2 = SIZE_MAP.get(size)
        if s2 is None: return m.group(0)
        px = lh is not None and lh.endswith('px')
        if s2 == size and (lh is None or not px or float(lh[:-2]) == LH[s2]): return m.group(0)
        changed = True; stats['font'] += 1
        n2 = int(s2)
        lh2 = f'{LH[n2]}px' if (lh is None or px) else lh   # unitless / normal line-heights keep their ratio
        return f'font: {w} {n2}px/{lh2}{rest}'
    nb = re.sub(r'font:\s*(\d{3})\s+([\d.]+)px(?:/([\d.]+px|[\d.]+|normal))?(\s+[^;]*)', short, body)
    def fsz(m):
        nonlocal changed
        size = float(m.group(1)); s2 = SIZE_MAP.get(size)
        if s2 is None or s2 == size: return m.group(0)
        changed = True; stats['font'] += 1
        return f'font-size: {int(s2)}px'
    nb = re.sub(r'font-size:\s*([\d.]+)px', fsz, nb)
    if changed and 'letter-spacing' not in nb and 'mono' not in nb:
        m = re.search(r'font:\s*\d{3}\s+(\d+)px', nb)
        if m:
            s = int(m.group(1)); nb = nb.rstrip().rstrip(';') + f'; letter-spacing: {ls(s, PCT.get(s, -4))};'
    return nb

def treat_css(css, stats):
    out = []; pos = 0
    for m in re.finditer(r'([^{}]*)\{([^{}]*)\}', css):
        sel, body = m.group(1), m.group(2)
        saved = []
        body = re.sub(r'url\((?:"[^"]*"|\'[^\']*\'|[^)]*)\)', lambda u: saved.append(u.group(0)) or f'\x00{len(saved) - 1}\x00', body)
        # comments too: prose like "colour: white …" must not parse as a declaration
        body = re.sub(r'/\*[\s\S]*?\*/', lambda u: saved.append(u.group(0)) or f'\x00{len(saved) - 1}\x00', body)
        is_root = re.search(r'(^|,|\s)(:root|html)(\[[^\]]*\])?\s*$', sel.strip()) is not None
        def decl(dm):
            prop, val = dm.group(1), dm.group(2)
            if prop.strip().startswith('--'):
                if is_root: return dm.group(0)
                return prop + ':' + swap_hex_in_value(val, prop, stats, self_name=prop.strip())
            return prop + ':' + swap_hex_in_value(val, prop, stats)
        body2 = re.sub(r'([\w-]+\s*):([^;]*)', decl, body)
        body2 = snap_font(body2, stats)
        body2 = re.sub(r'\x00(\d+)\x00', lambda u: saved[int(u.group(1))], body2)
        out.append(css[pos:m.start()] + sel + '{' + body2 + '}')
        pos = m.end()
    out.append(css[pos:])
    return ''.join(out)

TOKENS = token_css()
SPRITE = sprite()

def treat(t, name=''):
    stats = dict(hex=0, snapped=0, font=0, symbols=0, inline=0)
    t = re.sub(r'family=Geist:wght@[\d;]+', 'family=Geist:wght@300;400;500;600;700', t)
    # CSS blocks (but never the generated token block itself)
    def style(m):
        if 'id="cqDsTokens"' in m.group(1): return m.group(0)
        return m.group(1) + treat_css(m.group(2), stats) + m.group(3)
    t = re.sub(r'(<style[^>]*>)([\s\S]*?)(</style>)', style, t)
    def sattr(m):
        return m.group(1) + ';'.join(
            (d.split(':', 1)[0] + ':' + swap_hex_in_value(d.split(':', 1)[1], d.split(':', 1)[0], stats)) if ':' in d else d
            for d in m.group(2).split(';')) + m.group(3)
    t = re.sub(r'(style=")([^"]*)(")', sattr, t)
    t = remap_icons(t, stats)
    if 'id="cqDsTokens"' not in t:
        i = t.find('</head>')
        t = (t[:i] + TOKENS + t[i:]) if i >= 0 else TOKENS + t
        m = re.search(r'<body[^>]*>', t)
        if m: t = t[:m.end()] + '\n' + SPRITE + t[m.end():]
        else: t = t.replace(TOKENS, TOKENS + SPRITE, 1)
    t = add_motion(t)
    treat.log.append((name, stats))
    return t
treat.log = []

# Shared micro-interaction layer (prototype/motion.html): appended at the end of <body>
# so it loads after every page's own styles and scripts.
_HERE = os.path.dirname(os.path.abspath(__file__))
MOTION = ''.join(open(os.path.join(_HERE, f)).read() for f in ('builder-tweaks.html', 'panel-tweaks.html', 'card-menu.html', 'motion.html'))
def add_motion(t):
    # Replace, never stack: drop any earlier copy (a page merged from the live
    # artifact already carries one) and append the current version once.
    t = re.sub(r'<!-- ══ Builder tweaks[\s\S]*?</style>\n?', '', t)
    t = re.sub(r'<!-- ══ CogentIQ motion layer[\s\S]*?</script>\n?', '', t)
    t = re.sub(r'<!-- ══ Panel tweaks[\s\S]*?</script>\n?', '', t)
    t = re.sub(r'<!-- ══ Card menu[\s\S]*?</script>\n?', '', t)
    i = t.rfind('</body>')
    return (t[:i] + MOTION + t[i:]) if i >= 0 else t + MOTION

if __name__ == '__main__':
    print(len(TOKENS), len(SPRITE), len(SEM), 'semantic', len(PRIM), 'primitives')
