const { chromium } = require('playwright');
(async () => { const b = await chromium.launch();
for (const u of process.argv.slice(2)) { const p = await b.newPage(); const e = []; p.on('pageerror', x => e.push(x.message + ' @ ' + (x.stack||'').split('\n')[1])); p.on('console', m => { if (m.type()==='error') e.push('console: ' + m.text()); });
await p.goto('file://' + process.cwd() + '/' + u); await p.waitForTimeout(1200); console.log(u, e.slice(0,4)); await p.close(); }
await b.close(); })();
