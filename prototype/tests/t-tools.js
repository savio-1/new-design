const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.addInitScript(() => { try { localStorage.setItem('cq-theme', 'light'); localStorage.setItem('cq-theme-pref', 'light'); } catch (e) {} });
  await p.goto('file://' + process.cwd() + '/final/tools.html'); await p.waitForTimeout(1500);
  await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'light'));
  const row = await p.$('tbody tr, [role=row]:not(:first-child), .lx-row');
  if (row) { await row.click({ position: { x: 150, y: 20 } }); await p.waitForTimeout(700); }
  await p.screenshot({ path: 'finalcap/tools-panel.png' });
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await p.evaluate(() => { const e = [...document.querySelectorAll('button, a')].find(x => /Edit as new version/.test(x.textContent) && x.offsetParent); e && e.click(); });
  await p.waitForTimeout(800); await p.screenshot({ path: 'finalcap/tools-edit.png' });
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await p.evaluate(() => { const e = [...document.querySelectorAll('button')].find(x => /Tool templates/.test(x.textContent) && x.offsetParent); e && e.click(); });
  await p.waitForTimeout(800); await p.screenshot({ path: 'finalcap/tools-templates.png' });
  await b.close();
})();
