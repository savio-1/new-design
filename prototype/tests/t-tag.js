const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const pg of ['tools','integrations']) for (const mode of ['dark','light']) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    await p.goto('file://' + process.cwd() + '/livepages/' + pg + '.html');
    await p.waitForTimeout(1200);
    await p.evaluate(m => document.documentElement.setAttribute('data-mode', m), mode);
    await p.waitForTimeout(400);
    const info = await p.evaluate(() => {
      const els = [...document.querySelectorAll('*')].filter(e => e.children.length === 0 && e.textContent.trim() === 'Channels' && e.offsetParent);
      return els.slice(0,3).map((e,i) => { let t = e; const cs0 = getComputedStyle(e); if (cs0.borderTopWidth === '0px' && e.parentElement) t = e.parentElement; t.setAttribute('data-tg', i); const cs = getComputedStyle(t); const r = t.getBoundingClientRect(); return { tag: t.tagName, cls: t.className, outer: t.outerHTML.slice(0,300), w: r.width, h: r.height, font: cs.font, ls: cs.letterSpacing, color: cs.color, bg: cs.backgroundColor, border: cs.border, radius: cs.borderRadius, pad: cs.padding, trans: cs.transition }; });
    });
    console.log(pg, mode, JSON.stringify(info, null, 1));
    for (let i = 0; i < info.length; i++) {
      const el = await p.$(`[data-tg="${i}"]`); await el.scrollIntoViewIfNeeded();
      const box = await el.boundingBox();
      await p.screenshot({ path: `tagcap/${pg}-${mode}-${i}.png`, clip: { x: box.x - 16, y: box.y - 12, width: box.width + 32, height: box.height + 24 } });
      await el.hover(); await p.waitForTimeout(400);
      const hv = await p.evaluate(i => { const t = document.querySelector(`[data-tg="${i}"]`); const cs = getComputedStyle(t); return { color: cs.color, bg: cs.backgroundColor, border: cs.border, shadow: cs.boxShadow }; }, i);
      console.log('hover', i, JSON.stringify(hv));
      await p.screenshot({ path: `tagcap/${pg}-${mode}-${i}-hover.png`, clip: { x: box.x - 16, y: box.y - 12, width: box.width + 32, height: box.height + 24 } });
      await p.mouse.move(0,0);
    }
    await p.close();
  }
  await b.close();
})();
