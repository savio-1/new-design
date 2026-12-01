const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const mode = process.argv[2] || 'dark';
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await p.addInitScript(m => { try { localStorage.setItem('cq-theme', m); localStorage.setItem('vx-flow', 'full'); } catch (e) {} }, mode);
  await p.goto('file://' + process.cwd() + '/cog2/integrations-built.html');
  await p.waitForTimeout(1500);
  const shot = n => p.screenshot({ path: `mo${n}-${mode}.png` });
  await p.click('[data-vxmenu="marketing-drive"]');
  await p.click('#vxMenu [data-act="version"]');
  await p.fill('#vxf_tag', 'v3');
  await p.click('#vxPrimary');
  await p.fill('#vxf_folders', 'Campaigns, Press');
  await p.click('#vxPrimary'); await p.waitForTimeout(1200);
  await p.click('#vxPrimary'); await p.waitForTimeout(350);
  await shot(1);                                   // Publishing…
  await p.waitForTimeout(600); await shot(2);      // Published ✓
  await p.waitForTimeout(1000); await shot(3);     // moment
  await p.waitForTimeout(1500); await shot(4);     // notice scanning
  await p.waitForTimeout(2200); await shot(5);     // notice question
  await p.click('#lxNoGo'); await p.waitForTimeout(250); await shot(6);   // modal rising in
  await p.waitForTimeout(800);
  await p.click('[data-lxupd="tool:TL-07"]'); await p.waitForTimeout(300);
  await p.click('#lxTlPrimary'); await p.waitForTimeout(300);
  await p.click('#lxTlPrimary'); await p.waitForTimeout(1200);
  await p.click('#lxTlPrimary'); await p.waitForTimeout(400); await shot(7);   // tool publishing
  await p.waitForTimeout(1000); await shot(8);     // row pop
  await p.click('#lxCasNext'); await p.waitForTimeout(800);
  await p.click('[data-lxupd="agent:AG-101"]'); await p.waitForTimeout(300);
  await p.click('#agBNext'); await p.waitForTimeout(400);
  await p.click('#agMain'); await p.waitForTimeout(1600);
  await p.click('#agMain'); await p.waitForTimeout(1700); await shot(9);   // scanning automations
  await p.waitForTimeout(1200); await shot(10);   // child slides in
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
