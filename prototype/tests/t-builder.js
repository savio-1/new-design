const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const shot = async (p, name) => p.screenshot({ path: 'synccap/' + name, clip: { x: 1000, y: 0, width: 440, height: 760 } });
  for (const [page, sel] of [['automations', '.au-card'], ['agents', '.agl-card'], ['assistants', '.lp-card, [data-lpkey], .lp-row:not(.lp-head)'], ['tools', '[data-lpkey], .lp-row:not(.lp-head)']]) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    p.on('pageerror', e => errs.push(page + ': ' + e.message));
    await p.goto('file://' + process.cwd() + '/cog2/' + page + '-built.html'); await p.waitForTimeout(1500);
    await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'light'));
    const el = await p.$(sel); if (!el) { console.log(page, 'no item'); await p.close(); continue; }
    await el.click(); await p.waitForTimeout(600);
    const btn = await p.$('.ap-panel.is-open [data-apact="builder"]');
    console.log(page, 'builder button:', !!btn);
    await shot(p, `builder-${page}.png`);
    if (btn && page !== 'automations') { await btn.click(); await p.waitForTimeout(600); console.log(page, 'after click panel open:', await p.$$eval('.ap-panel.is-open', r => r.length), 'editor:', await p.$$eval('.ag-wrap.is-open, .lx-scrim.is-open, .lx-tp-scrim.is-open, [class*="scrim"].is-open', r => r.map(x => x.className.split(' ')[0]))); }
    await p.close();
  }
  console.log(errs.length ? errs : 'no errors'); await b.close();
})();
