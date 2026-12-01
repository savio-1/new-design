const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 });
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + process.cwd() + '/cog2/automations-built.html'); await p.waitForTimeout(1500);
  await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'light'));
  const cards = await p.$$('.au-card'); await cards[0].click(); await p.waitForTimeout(600);
  await p.click('.ap-panel.is-open [data-aptab="1"]'); await p.waitForTimeout(300);
  console.log('blocks:', await p.$$eval('.ap-panel.is-open .lt-block', r => r.length));
  await p.screenshot({ path: 'synccap/au-lin.png', clip: { x: 1000, y: 0, width: 440, height: 1000 } });
  console.log(errs.length ? errs : 'no errors'); await b.close();
})();
