const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + process.cwd() + '/cog2/model-hub-built.html');
  await p.waitForTimeout(1500);
  const idx = await p.evaluate(() => MODELS.findIndex(m => m.lxId === 'orion'));
  await p.click(`#cardArea .card[data-index="${idx}"] .card-title`); await p.waitForTimeout(500);
  await p.evaluate(() => document.getElementById('mxUsed').scrollIntoView());
  await p.waitForTimeout(200);
  await p.screenshot({ path: 'tmp-panel.png' });
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
