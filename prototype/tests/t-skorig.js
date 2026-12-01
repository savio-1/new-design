const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
p.on('pageerror', e => errs.push(e.message)); await p.goto('file://' + process.cwd() + '/cog2/pages/skills.html'); await p.waitForTimeout(1200);
await p.click('[data-index]'); await p.waitForTimeout(400); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
console.log('original skills errors:', errs.join(' | ') || 'none'); await b.close(); })();
