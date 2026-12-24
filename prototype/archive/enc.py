# usage: enc.py <bundle.html> <pagedir> <out.html> -- re-encode pages from pagedir into bundle (same order).
# Big <style>/<script> bodies that several pages share are stored once (SHARED, base64) and each
# page holds a marker in their place; the shell's decode() puts them back. Pages are unchanged.
import re, json, base64, sys, os, collections
t = open(sys.argv[1], encoding='utf8').read(); m = re.search(r'var PAGES = (\{.*?\});\n', t, re.S); P = json.loads(m.group(1))
pages = {k: open(os.path.join(sys.argv[2], k), encoding='utf8').read() for k in P}
cnt = collections.Counter()
for s in pages.values():
    for b in set(x.group(2) for x in re.finditer(r'<(style|script)\b[^>]*>(.*?)</\1>', s, re.S) if len(x.group(2)) > 4000): cnt[b] += 1
shared = sorted([b for b, c in cnt.items() if c > 1], key=len, reverse=True)
idx = {b: i for i, b in enumerate(shared)}
MK = lambda i: '\u0001CQS%d\u0001' % i
for k, s in pages.items():
    assert '\u0001' not in s
    s = re.sub(r'(<(style|script)\b[^>]*>)(.*?)(</\2>)', lambda x: x.group(1) + (MK(idx[x.group(3)]) if x.group(3) in idx else x.group(3)) + x.group(4), s, flags=re.S)
    P[k] = base64.b64encode(s.encode('utf8')).decode('ascii')
b64 = lambda s: base64.b64encode(s.encode('utf8')).decode('ascii')
new = '{' + ', '.join(json.dumps(k) + ': ' + json.dumps(v) for k, v in P.items()) + '}'
o = t[:m.start(1)] + new + t[m.end(1):]
o = o.replace('var PAGES = ', 'var SHARED = [' + ', '.join(json.dumps(b64(b)) for b in shared) + '];\nvar PAGES = ', 1)
OLD = "    return new TextDecoder('utf-8').decode(bytes);\n  }"
NEW = ("    return new TextDecoder('utf-8').decode(bytes);\n  }\n"
       "  // blocks several pages share are stored once; put them back into the page\n"
       "  var decode1 = decode, sharedText = [];\n"
       "  decode = function (b64) { return decode1(b64).replace(/\\u0001CQS(\\d+)\\u0001/g, function (m, i) { return sharedText[i] || (sharedText[i] = decode1(SHARED[i])); }); };")
assert o.count(OLD) == 1; o = o.replace(OLD, NEW)
open(sys.argv[3], 'w', encoding='utf8').write(o); print(len(o), 'limit', 16777216, 'ok' if len(o.encode()) <= 16777216 else 'OVER', 'shared', len(shared))
