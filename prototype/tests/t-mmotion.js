const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const mode = process.argv[2] || 'dark', flow = process.argv[3] || 'easy';
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await p.addInitScript(([m, f]) => { try { localStorage.setItem('cq-theme', m); localStorage.setItem('vx-flow', f); } catch (e) {} }, [mode, flow]);
  await p.goto('file://' + process.cwd() + '/cog2/model-hub-built.html');
  await p.waitForTimeout(1500);
  if (mode === 'light') await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'light'));
  const shot = n => p.screenshot({ path: `mm${n}-${mode}-${flow}.png` });
  const idx = await p.evaluate(() => MODELS.findIndex(m => m.lxId === 'helix'));
  await p.click(`#cardArea .card[data-index="${idx}"] .icon-btn-24`); await p.waitForTimeout(200);
  await p.click('[data-mx="edit"]'); await p.waitForTimeout(300);
  await p.click('#modalPrimary'); await p.waitForTimeout(300);
  await p.click('#modalPrimary'); await p.waitForTimeout(1400);
  await p.click('#modalPrimary'); await p.waitForTimeout(1000); await shot(1);
  await p.waitForTimeout(1200); await shot(2);
  await p.waitForTimeout(1500); await shot(3);
  await p.waitForTimeout(2200); await shot(4);
  await p.click('#lxNoGo'); await p.waitForTimeout(900); await shot(5);
  if (flow === 'easy') {
    await p.click('#lxCasNext'); await p.waitForTimeout(6000); await shot(6);
    console.log(await p.textContent('#lxCasNext'), '|', await p.textContent('#lxCasSummary'));
  }
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
