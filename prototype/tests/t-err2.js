const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('file://' + process.cwd() + '/cog2/model-hub-built.html'); await p.waitForTimeout(1500);
console.log(await p.evaluate(() => ({ cards: document.querySelectorAll('#cardArea .card').length, area: (document.getElementById('cardArea')||{}).innerHTML?.slice(0,300), body: document.body.innerText.slice(0, 300) })));
await p.screenshot({ path: 'dbg-mh.png' }); await b.close(); })();
