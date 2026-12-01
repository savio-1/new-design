const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.addInitScript(() => { try { localStorage.setItem('cq-theme', 'light'); localStorage.setItem('cq-theme-pref', 'light'); } catch (e) {} });
  await p.goto('file://' + process.cwd() + '/final/model-hub.html'); await p.waitForTimeout(1500);
  await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'light'));
  // dismiss popover
  await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find(b => /close|dismiss/i.test(b.getAttribute('aria-label') || '')); if (x) x.click(); });
  const card = await p.$('.lp-card, [class*=card]');
  const cls = await p.evaluate(() => [...new Set([...document.querySelectorAll('[class*=card]')].map(e => e.className.toString().split(' ')[0]))].slice(0, 10));
  console.log(cls);
  await p.click('.card .card-title').catch(e => console.log('click fail', e.message));
  await p.waitForTimeout(800);
  await p.screenshot({ path: 'finalcap/mh-panel.png' });
  const tabs = await p.evaluate(() => [...document.querySelectorAll('.ap-tab, .sp-tab, [role=tab]:not([aria-hidden])')].map(t => t.textContent.trim()));
  console.log('tabs', tabs);
  for (const t of tabs.slice(1, 3)) {
    await p.evaluate(tt => { const e = [...document.querySelectorAll('.ap-tab, .sp-tab, [role=tab]:not([aria-hidden])')].find(x => x.textContent.trim() === tt); if (e) e.click(); }, t);
    await p.waitForTimeout(500); await p.screenshot({ path: `finalcap/mh-panel-${t.replace(/\W+/g, '')}.png` });
  }
  await b.close();
})();
