const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto('file://' + process.cwd() + '/livepages/integrations.html'); await p.waitForTimeout(1400);
  await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'light'));
  await p.click('.cq-row[data-id="marketing-drive"][data-vxv] .live-name'); await p.waitForTimeout(600);
  await p.click('.ap-panel.is-open [data-aptab="1"]'); await p.waitForTimeout(300);
  const dump = sels => p.evaluate(sels => { const o = {}; const P = document.querySelector('.ap-panel.is-open'); const pr = P.getBoundingClientRect(); for (const s of sels) { const e = P.querySelector(s); if (!e) { o[s] = null; continue; } const r = e.getBoundingClientRect(), c = getComputedStyle(e); o[s] = { x: Math.round(r.x - pr.x), y: Math.round(r.y - pr.y), w: Math.round(r.width), h: Math.round(r.height), font: c.fontWeight + ' ' + c.fontSize + '/' + c.lineHeight + ' ' + c.fontFamily.split(',')[0], ls: c.letterSpacing, color: c.color, bg: c.backgroundColor, bd: c.borderTopWidth + ' ' + c.borderTopColor, r: c.borderRadius, pad: c.padding, gap: c.gap, txt: e.children.length ? '' : e.textContent.trim().slice(0, 40) }; } return o; }, sels);
  console.log(JSON.stringify(await dump(['.ap-body', '.lx-lin', '.lx-lin__node', '.lx-lin__node.is-live', '.lx-lin__node.is-live .lx-lin__dot', '.lx-lin__node:not(.is-live) .lx-lin__dot', '.lx-lin__card', '.lx-lin__head', '.lx-lin__v', '.lx-lin__tag', '.lx-lin__when', '.lx-lin__note', '.lx-lin__use', '.lx-lin__origin', '.lx-lin__unused', '.cq-overline', 'h4', '.lx-lin__sub']), null, 0));
  const html = await p.evaluate(() => document.querySelector('.ap-panel.is-open .lx-lin').outerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '<svg/>').replace(/\s+/g, ' ').slice(0, 2500));
  console.log(html);
  await p.click('.ap-panel.is-open [data-linuse]'); await p.waitForTimeout(300);
  console.log(JSON.stringify(await dump(['.ap-crumbs', '.ap-crumb', '.ap-crumbs .is-current', '.ap-uhead', '.ap-uhead img', '.ap-uhead h3', '.ap-uhead p', '.ap-ulist', '.lx-lin__u', '.lx-lin__u .nm', '.lx-lin__u b', '.lx-lin__u .v', '.lx-lin__u .sub', '.lx-lin__u .ic']), null, 0));
  const html2 = await p.evaluate(() => { const P = document.querySelector('.ap-panel.is-open'); return P.innerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '<svg/>').replace(/<img[^>]*>/g, '<img/>').replace(/\s+/g, ' ').slice(0, 3000); });
  console.log(html2);
  await b.close();
})();
