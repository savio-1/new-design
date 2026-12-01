const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.addInitScript(() => { try { localStorage.setItem('cq-theme', 'light'); localStorage.setItem('cq-theme-pref', 'light'); } catch (e) {} });
  await p.goto('file://' + process.cwd() + '/final/context.html'); await p.waitForTimeout(1500);
  await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'light'));
  await p.mouse.move(900, 600); await p.waitForTimeout(800);
  await p.screenshot({ path: 'finalcap/context2.png' });
  const side = await p.evaluate(() => [...document.querySelectorAll('aside *, nav *')].filter(e => e.children.length === 0 && e.offsetParent && e.getBoundingClientRect().x > 60 && e.getBoundingClientRect().x < 320).map(e => e.textContent.trim()).filter(Boolean).slice(0, 30));
  console.log(JSON.stringify(side));
  await b.close();
})();
