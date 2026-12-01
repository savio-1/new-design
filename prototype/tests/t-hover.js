// Hover sweep: hover every visible interactive element and report the ones whose look does not change.
const { chromium } = require('playwright');
const fs = require('fs');
const pages = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const out = {};
  for (const u of pages) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    await p.goto('file://' + process.cwd() + '/' + u); await p.waitForTimeout(1300);
    for (const sel of (process.env.PRE || '').split(';').filter(Boolean)) { try { await p.click(sel, { timeout: 3000 }); await p.waitForTimeout(500); } catch (e) { console.log('pre-click failed', sel); } }
    const res = await p.evaluate((scope) => {
      const SEL = 'button, a[href], [role="button"], [role="tab"], [role="menuitem"], [role="option"], summary, label.cq-search, .cq-dropdown, select, [data-lpkey], [data-vxv], [tabindex="0"]';
      const root = scope ? document.querySelector(scope) : document; if (!root) return []; const els = [...root.querySelectorAll(SEL)].filter(e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && cs.visibility !== 'hidden' && cs.pointerEvents !== 'none' && !e.disabled; });
      return els.slice(0, 400).map((e, i) => { e.setAttribute('data-hv', i); const r = e.getBoundingClientRect(); return { i, cls: (e.className && e.className.baseVal === undefined ? e.className : '') || e.tagName.toLowerCase(), tag: e.tagName.toLowerCase(), text: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30), x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    }, process.env.SCOPE || '');
    const snap = i => p.evaluate(i => { const e = document.querySelector(`[data-hv="${i}"]`); if (!e) return null; const pick = n => { const cs = getComputedStyle(n); return [cs.backgroundColor, cs.color, cs.borderColor, cs.boxShadow, cs.filter, cs.opacity, cs.textDecorationLine, cs.outlineStyle, cs.transform].join('|'); }; const kids = [...e.querySelectorAll('*')].slice(0, 12).map(pick).join('#'); return pick(e) + '##' + kids; }, i);
    const flat = [];
    for (const el of res) {
      await p.mouse.move(1430, 5); await p.waitForTimeout(30);
      const a = await snap(el.i); if (a == null) continue;
      try { await p.hover(`[data-hv="${el.i}"]`, { timeout: 600, force: true }); } catch (e) { continue; }
      await p.waitForTimeout(260);
      const z = await snap(el.i);
      if (a === z) flat.push(el);
    }
    out[u] = { total: res.length, noHover: flat.map(e => `${e.tag}.${String(e.cls).split(' ').slice(0, 3).join('.')} "${e.text}"`) };
    await p.close();
  }
  fs.writeFileSync('hover-report.json', JSON.stringify(out, null, 1));
  for (const [u, r] of Object.entries(out)) { console.log(`\n${u}: ${r.noHover.length} of ${r.total} have no hover`); const c = {}; r.noHover.forEach(s => { const k = s.split(' "')[0]; c[k] = (c[k] || 0) + 1; }); Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 25).forEach(([k, n]) => console.log('  ' + n + '× ' + k)); }
  await b.close();
})();
