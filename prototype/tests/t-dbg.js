const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on('pageerror', e => console.log('pageerror: ' + e.message));
  await p.goto('file://' + process.cwd() + '/cog2/model-hub-built.html');
  await p.waitForTimeout(1500);
  const idx = await p.evaluate(() => MODELS.findIndex(m => m.lxId === 'chatgpt'));
  await p.click(`#cardArea .card[data-index="${idx}"] .icon-btn-24`);
  await p.click('[data-mx="edit"]'); await p.waitForTimeout(300);
  await p.click('#modalPrimary'); await p.waitForTimeout(300);
  await p.click('#modalPrimary'); await p.waitForTimeout(1400);
  console.log(await p.evaluate(() => [$('modalPrimary').textContent, $('modalPrimary').disabled, form.step]));
  await p.click('#modalPrimary'); await p.waitForTimeout(3500);
  console.log(await p.evaluate(() => [LX.latest('model','chatgpt').tag, document.getElementById('lxCasScrim').className, $('modalScrim').className]));
  await b.close();
})();
