const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const mode = process.argv[2] || 'dark';
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await p.addInitScript(m => { try { localStorage.setItem('cq-theme', m); localStorage.setItem('vx-flow', 'easy'); } catch (e) {} }, mode);
  await p.goto('file://' + process.cwd() + '/cog2/integrations-built.html');
  await p.waitForTimeout(1500);
  const shot = n => p.screenshot({ path: `tz${n}-${mode}.png` });
  const btn = () => p.textContent('#lxCasNext');
  await p.click('[data-vxmenu="marketing-drive"]');
  await p.click('#vxMenu [data-act="version"]');
  await p.fill('#vxf_tag', 'v3');
  await p.click('#vxPrimary');
  await p.fill('#vxf_folders', 'Campaigns, Press');
  await p.click('#vxPrimary'); await p.waitForTimeout(1200);
  await p.click('#vxPrimary'); await p.waitForTimeout(6200); await p.click('#lxNoGo'); await p.waitForTimeout(700);
  await shot(1); console.log('1', await btn(), '|', await p.textContent('#lxCasSummary'));
  await p.click('[data-ezopen="tool:TL-07"]'); await p.waitForTimeout(150);
  await shot(3);
  await p.click('#lxCasNext'); await p.waitForTimeout(6000);
  await shot(4); console.log('4', await btn(), '|', await p.textContent('#lxCasSummary'));
  for (let i = 0; i < 6; i++) {
    const need = await p.$('.lx-ez__chip.is-need'); if (!need) break;
    const t = await btn();
    if (/Add test input/.test(t)) await p.click('#lxCasNext'); else await need.click();
    await p.waitForTimeout(400);
    const inputs = await p.$$('.lx-ez__test textarea:not([disabled]), .lx-ez__test input:not([disabled])');
    for (const el of inputs) { if (!(await el.inputValue())) await el.fill('Find the November launch deck'); }
    await p.waitForTimeout(100);
    if (i === 0) await shot(5);
    const run = await p.$('[data-ezrun]:not([disabled])'); if (run) { await run.click(); await p.waitForTimeout(900); }
  }
  await shot(6); console.log('6', await btn(), '|', await p.textContent('#lxCasSummary'));
  await p.click('#lxCasNext'); await p.waitForTimeout(4000);
  await shot(7); console.log('7', await btn(), '|', await p.textContent('#lxCasSummary'));
  await p.click('#lxCasNext'); await p.waitForTimeout(4500);
  await shot(8); console.log('8', await btn(), '|', await p.textContent('#lxCasSummary'));
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
