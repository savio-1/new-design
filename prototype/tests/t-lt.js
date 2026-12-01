const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const mode of ['light', 'dark']) {
    const p = await b.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 });
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(m => { try { localStorage.setItem('cq-theme', m); localStorage.setItem('cq-theme-pref', m); } catch (e) {} }, mode);
    await p.goto('file://' + process.cwd() + '/cog2/integrations-built.html'); await p.waitForTimeout(1400);
    await p.evaluate(m => document.documentElement.setAttribute('data-mode', m), mode);
    await p.click('.cq-row[data-id="support-tracker"][data-vxv] .live-name'); await p.waitForTimeout(600);
    await p.click('.ap-panel.is-open [data-aptab="1"]'); await p.waitForTimeout(300);
    const clip = { x: 1440 - 440, y: 0, width: 440, height: 1000 };
    await p.screenshot({ path: `synccap/lt-st-${mode}.png`, clip });
    // collapse all then screenshot
    await p.click('.ap-panel.is-open [data-ltall]'); await p.waitForTimeout(200);
    await p.screenshot({ path: `synccap/lt-st-collapsed-${mode}.png`, clip });
    await p.click('.ap-panel.is-open [data-ltall]'); await p.waitForTimeout(200);
    // open the used-by link of selected
    const u = await p.$('.ap-panel.is-open .lt-block.is-open [data-linuse], .ap-panel.is-open .lt-block.is-open [data-aplinuse]');
    if (u) { await u.click(); await p.waitForTimeout(300); await p.screenshot({ path: `synccap/lt-st-users-${mode}.png`, clip }); }
    await p.close();
  }
  console.log(errs.length ? errs : 'no errors');
  await b.close();
})();
