const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const flow = process.argv[2] || 'full';
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(f => { try { localStorage.setItem('vx-flow', f); } catch (e) {} }, flow);
  await p.goto('file://' + process.cwd() + '/cog2/model-hub-built.html');
  await p.waitForTimeout(1500);
  console.log(await p.evaluate(() => MODELS.map(m => { const d = LX.dependents('model', m.lxId); return ['tool','agent','assistant'].map(k => d.filter(x => x.kind === k).length).join('/'); }).join(' ')));
  console.log('agents without automations:', await p.evaluate(() => LX.all('agent').filter(a => !LX.dependents('agent', a.id).length).length));
  const sh = n => p.screenshot({ path: `t2${n}-${flow}.png` });
  await p.click('#cardArea .card[data-index="0"] .icon-btn-24');
  await p.click('[data-mx="edit"]'); await p.waitForTimeout(300);
  await p.click('#modalPrimary'); await p.waitForTimeout(300);
  await p.click('#modalPrimary'); await p.waitForTimeout(1400);
  await p.click('#modalPrimary'); await p.waitForTimeout(800);
  await sh(1);
  const ak = await p.$eval('#lxCasBody [data-lxupd^="agent:"], #lxCasBody [data-lxqon^="agent:"]', el => el.dataset.lxupd || el.dataset.lxqon);
  if (flow === 'full') {
    await p.click(`[data-lxupd="${ak}"]`); await p.waitForTimeout(300);
    await p.click('#agBNext'); await p.waitForTimeout(400);
    await p.click('#agMain'); await p.waitForTimeout(1600);
    await p.click('#agMain'); await p.waitForTimeout(3200);
  } else {
    await p.click(`.vx-check:has([data-lxqon="${ak}"])`); await p.waitForTimeout(200);
    await p.click(`[data-lxqtest="${ak}"]`); await p.waitForTimeout(1100);
    await p.click(`[data-lxqpub="${ak}"]`); await p.waitForTimeout(2800);
  }
  await sh(2);
  await p.click('#lxCas2Later'); await p.waitForTimeout(500);
  await sh(3);
  console.log(await p.evaluate(() => document.getElementById('lxCasNext').textContent));
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
