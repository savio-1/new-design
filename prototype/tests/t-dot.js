const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('file://' + process.cwd() + '/cog2/integrations-built.html'); await p.waitForTimeout(1200);
await p.click('.cq-row[data-id="marketing-drive"][data-vxv] .live-name'); await p.waitForTimeout(500);
await p.click('.ap-panel.is-open [data-aptab="1"]'); await p.waitForTimeout(300);
console.log(await p.$eval('.ap-panel.is-open .lx-lin__node.is-live .lx-lin__dot', e => { const s = getComputedStyle(e); return [s.backgroundImage.slice(0, 80), s.backgroundSize, s.zIndex, s.position, s.left, s.display]; }));
const r = await p.$eval('.ap-panel.is-open .lx-lin__node.is-live .lx-lin__dot', e => JSON.stringify(e.getBoundingClientRect()));
console.log(r); await p.screenshot({ path: 'dotzoom.png', clip: { x: 1000, y: 280, width: 200, height: 80 } }); await b.close(); })();
