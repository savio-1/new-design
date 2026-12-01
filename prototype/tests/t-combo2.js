const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await p.goto('file://' + process.cwd() + '/cog2/agents-built.html'); await p.waitForTimeout(1500);
  await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'light'));
  await p.click('.agl-card [data-agmore]'); await p.waitForTimeout(200);
  const items = await p.$$eval('.agl-menu button, .agl-menu [role=menuitem]', r => r.map(x => x.textContent.trim()));
  console.log(items);
  const edit = await p.$('.agl-menu button:has-text("Edit as new version"), .agl-menu [role=menuitem]:has-text("Edit")');
  await edit.click(); await p.waitForTimeout(600);
  console.log(await p.evaluate(() => [...document.querySelectorAll('[data-open]')].map(e => e.dataset.open).join(',')));
  await p.screenshot({ path: 'synccap/ag-editor-light.png' });
  const nx = await p.$('#agBNext'); if (nx && await nx.isVisible()) { await nx.click(); await p.waitForTimeout(400); }
  await p.screenshot({ path: 'synccap/ag-editor2-light.png' });
  const t = await p.$('[data-open="tools"]'); if (t) { await t.click(); await p.waitForTimeout(400); }
  const side = await p.$('#agSBody'); const sb = await side.boundingBox(); const clip = { x: sb.x - 20, y: sb.y - 20, width: sb.width + 40, height: 700 };
  await p.screenshot({ path: 'synccap/combo-closed-light.png', clip });
  await p.click('[data-combo="agTools"] [data-combo-field]'); await p.waitForTimeout(300);
  await p.screenshot({ path: 'synccap/combo-open-light.png', clip });
  await p.keyboard.type('sum'); await p.waitForTimeout(300);
  console.log('typed:', await p.$eval('[data-combo-q]', e => e.value), 'visible opts:', await p.$$eval('[data-combo-opt]:not([hidden])', r => r.map(x => x.textContent.trim())));
  await p.click('[data-combo="agTools"] [data-combo-opt]:not([hidden]):nth-of-type(2)').catch(()=>{}); await p.waitForTimeout(300);
  await p.screenshot({ path: 'synccap/combo-picked-light.png', clip });
  await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'dark')); await p.waitForTimeout(200);
  await p.screenshot({ path: 'synccap/combo-picked-dark.png', clip });
  await b.close(); console.log(errs.length ? errs : 'no errors');
})();
