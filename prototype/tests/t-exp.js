const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const h of ['', '#model-hub', '#automations']) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + process.cwd() + '/export/cogentiq-lineage.html' + h);
    await p.waitForTimeout(2500);
    const f = await (await p.$('iframe.is-live')).contentFrame();
    console.log(h || '(default)', await f.evaluate(() => [document.title, typeof window.LX, !!document.getElementById('axMenu')]));
    await p.close();
  }
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + process.cwd() + '/export/cogentiq-lineage.html');
  await p.waitForTimeout(2500);
  const f = await (await p.$('iframe.is-live')).contentFrame();
  await f.click('[data-vxmenu="marketing-drive"]');
  await f.click('#vxMenu [data-act="version"]');
  await f.fill('#vxf_tag', 'v3');
  await f.click('#vxPrimary');
  await f.fill('#vxf_folders', 'Campaigns, Press');
  await f.click('#vxPrimary'); await p.waitForTimeout(1200);
  await f.click('#vxPrimary'); await p.waitForTimeout(6500); await f.click('#lxNoGo'); await p.waitForTimeout(800);
  console.log('chain:', await f.textContent('#lxCasTitle'));
  await p.screenshot({ path: 'texp.png' });
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
