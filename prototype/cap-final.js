const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  fs.mkdirSync('finalcap', { recursive: true });
  const names = process.argv.slice(2);
  for (const n of names) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    await p.addInitScript(() => { try { localStorage.setItem('cq-theme', 'light'); localStorage.setItem('cq-theme-pref', 'light'); } catch (e) {} });
    await p.goto('file://' + process.cwd() + '/final/' + n + '.html'); await p.waitForTimeout(1600);
    await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'light'));
    await p.waitForTimeout(300);
    await p.screenshot({ path: `finalcap/${n}.png` });
    // full scroll height of main scroll area
    const info = await p.evaluate(() => {
      const t = [...document.querySelectorAll('h1, .cq-subhead2-med, [class*=title]')].slice(0, 3).map(e => e.textContent.trim().slice(0, 60));
      return t;
    });
    console.log(n, JSON.stringify(info));
    await p.close();
  }
  await b.close();
})();
