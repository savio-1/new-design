import json, base64, os, re
src = open('cogentiq-integration-versions.html', encoding='utf-8').read()
i = src.index('var PAGES = ') + len('var PAGES = ')
j = src.index(';\n', i)
pages = json.loads(src[i:j])
os.makedirs('final', exist_ok=True)
for name, b64 in pages.items():
    open(os.path.join('final', name), 'w', encoding='utf-8').write(base64.b64decode(b64).decode('utf-8'))
print(sorted(pages))
