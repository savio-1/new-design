const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto('file://' + process.cwd() + '/livepages/integrations.html'); await p.waitForTimeout(1400);
  await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'light'));
  await p.click('.cq-row[data-id="marketing-drive"][data-vxv] .live-name'); await p.waitForTimeout(600);
  await p.click('.ap-panel.is-open [data-aptab="1"]'); await p.waitForTimeout(300);
  const dump = sels => p.evaluate(sels => { const o = {}; const P = document.querySelector('.ap-panel.is-open'); const pr = P.getBoundingClientRect(); for (const s of sels) { const e = P.querySelector(s); if (!e) { o[s] = null; continue; } const r = e.getBoundingClientRect(), c = getComputedStyle(e); o[s] = { x: Math.round(r.x - pr.x), y: Math.round(r.y - pr.y), w: Math.round(r.width), h: Math.round(r.height), font: c.fontWeight + ' ' + c.fontSize + '/' + c.lineHeight + ' ' + c.fontFamily.split(',')[0], ls: c.letterSpacing, color: c.color, bg: c.backgroundColor, bd: c.borderTopWidth + ' ' + c.borderTopColor, r: c.borderRadius, pad: c.padding, gap: c.gap, txt: e.children.length ? '' : e.textContent.trim().slice(0, 40) }; } return o; }, sels);
  console.log(JSON.stringify(await dump(['.ap-sec__h', '.lx-lin__node.is-live .lx-lin__b', '.lx-lin__node.is-first .lx-lin__b', '.lx-lin__t', '.lx-lin__live', '.lx-lin__none', '.lx-lin__node.is-first .lx-lin__dot']), null, 0));
  /* p.evaluate(() => document.querySelector('.ap-panel.is-open .lx-lin').outerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '<svg/>').replace(/\s+/g, ' ').slice(0, 2500));
  */
  await p.click('.ap-panel.is-open [data-linuse]'); await p.waitForTimeout(300);
  console.log(JSON.stringify(await dump(['.ap-crumb__back', '.ap-crumb__sep', '.ap-crumb.is-cur', '.ap-close', '.ap-subhead', '.ap-logo', '.ap-subhead__t b', '.ap-subhead__t span', '.ap-sec', '.ap-sec__h', '.lx-kic', '.lx-lin__vt', '.lx-lin__u .cq-caption-reg', '.lx-lin__u + .lx-lin__u']), null, 0));
  /* p.evaluate(() => { const P = document.querySelector('.ap-panel.is-open'); return P.innerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '<svg/>').replace(/<img[^>]*>/g, '<img/>').replace(/\s+/g, ' ').slice(0, 3000); });
  */
  await b.close();
})();
