const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto('file://' + process.cwd() + '/final/integrations.html'); await p.waitForTimeout(1500);
  await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'light'));
  const r = await p.evaluate(() => {
    const q = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return { cls: e.className.toString().slice(0, 60), x: r.x, y: r.y, w: r.width, h: r.height, pad: c.padding, bg: c.backgroundColor, bd: c.borderBottom, r: c.borderRadius, font: c.font.slice(0, 60), gap: c.gap }; };
    const hdr = document.querySelector('header') || document.querySelector('.cq-header, .hdr, [class*=header]');
    const kids = hdr ? [...hdr.querySelectorAll('*')].filter(e => e.children.length === 0 || e.tagName === 'BUTTON').slice(0, 25).map(e => { const r = e.getBoundingClientRect(); return [e.tagName, e.className.toString().slice(0, 30), (e.textContent || '').trim().slice(0, 30), Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }) : [];
    return { hdr: hdr && q(hdr.tagName === 'HEADER' ? 'header' : '.' + hdr.className.toString().split(' ')[0]), kids, main: q('.cq-page, .cq-page__body, main'), content: q('.cq-page__content'), pagebar: q('.cq-page-bar, .page-bar, .cq-pagebar, .live-toolbar') };
  });
  console.log(JSON.stringify(r, null, 1));
  await b.close();
})();
