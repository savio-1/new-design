"""Merge the start-screen exports (Figma node 328:137949) into icons.json.

These arrive as whole, clean icons, so they only need their ids scoped and
their single stroke colour bound to currentColor. They also replace the
versions of the same glyphs that build-icons.py reassembled from fragments.
"""
import json, re, pathlib
here = pathlib.Path(__file__).parent
store = here / 'icons.json'
icons = json.loads(store.read_text())
KEEP_COLOR = {'prompt', 'tileicon'}
RENAME = {'search': 'search20'}          # 'search' is already the 16px glyph

for f in sorted((here / 'start-screen').glob('*.svg')):
    name = RENAME.get(f.stem, f.stem)
    src = f.read_text()
    vb = re.search(r'viewBox="([^"]+)"', src).group(1)
    body = re.sub(r'^.*?<svg[^>]*>', '', src, flags=re.S)
    body = re.sub(r'</svg>\s*$', '', body).strip()
    for i in set(re.findall(r'id="((?:clip|paint)[^"]*)"', body)):
        body = body.replace(f'id="{i}"', f'id="{name}_{i}"').replace(f'url(#{i})', f'url(#{name}_{i})')
    body = re.sub(r'\sid="(?!%s_)[^"]*"' % name, '', body)
    if name not in KEEP_COLOR:
        body = re.sub(r'stroke="#[0-9A-Fa-f]{6}"', 'stroke="currentColor"', body)
    icons[name] = {'vb': vb, 'body': body}

store.write_text(json.dumps(icons, indent=1))
print(len(icons), 'icons')
