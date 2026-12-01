const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + process.cwd() + '/cog2/model-hub-built.html');
  await p.waitForTimeout(1500);
  console.log('models without users:', await p.evaluate(() => MODELS.filter(m => !LX.dependents('model', m.lxId).length).length));
  // edit the first card through the panel's Edit button
  await p.click('#cardArea .card[data-index="0"] .card-title'); await p.waitForTimeout(400);
  await p.click('.panel-actions .btn-primary'); await p.waitForTimeout(300);
  await p.click('#modalPrimary'); await p.waitForTimeout(300);
  await p.click('#modalPrimary'); await p.waitForTimeout(1400);
  await p.click('#modalPrimary'); await p.waitForTimeout(800);
  await p.screenshot({ path: 'tany.png' });
  await p.click('[data-lxupd^="agent:"]'); await p.waitForTimeout(300);
  await p.click('#agBNext'); await p.waitForTimeout(400);
  await p.click('#agMain'); await p.waitForTimeout(1600);
  await p.click('#agMain'); await p.waitForTimeout(400);
  console.log(await p.evaluate(() => document.getElementById('lxCasSummary').textContent));
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
