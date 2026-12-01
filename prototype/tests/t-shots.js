const { chromium } = require('playwright');
(async () => { const b = await chromium.launch();
const list = process.argv.slice(3); const mode = process.argv[2];
for (const u of list) { const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.addInitScript(m => { try { localStorage.setItem('cq-theme', m); localStorage.setItem('cq-theme-pref', m); } catch (e) {} }, mode);
await p.goto('file://' + process.cwd() + '/cog2/' + u + '-built.html'); await p.waitForTimeout(1300);
if (mode === 'light') await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'light'));
await p.waitForTimeout(200); await p.screenshot({ path: `ds-${u}-${mode}.png` }); await p.close(); }
await b.close(); })();
