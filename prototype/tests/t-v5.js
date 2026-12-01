const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const mode = process.argv[2] || 'dark';
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await p.addInitScript(m => { try { localStorage.setItem('cq-theme', m); localStorage.setItem('vx-flow', 'panel'); } catch (e) {} }, mode);
  await p.goto('file://' + process.cwd() + '/cog2/integrations-built.html'); await p.waitForTimeout(1500);
  if (mode === 'light') await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'light'));
  const shot = n => p.screenshot({ path: `v5-${n}-${mode}.png` });
  const isOpen = sel => p.$eval(sel, e => e.classList.contains('is-open')).catch(() => false);
  await p.click('[data-vxmenu="marketing-drive"]'); await p.click('#vxMenu [data-act="version"]');
  await p.fill('#vxf_tag', 'v3'); await p.click('#vxPrimary');
  await p.fill('#vxf_folders', 'Campaigns, Press'); await p.click('#vxPrimary'); await p.waitForTimeout(1200);
  await p.click('#vxPrimary'); await p.waitForTimeout(6200);
  await p.click('#lxNoGo'); await p.waitForTimeout(900);
  await shot(1);
  const rows = await p.$$eval('#lxCasBody .lx-ez__row:not(.is-root)', r => r.map(x => x.querySelector('b').textContent + (x.querySelector('input[type=checkbox]') ? ' [cb]' : '') + (x.querySelector('[data-ezupd]') ? ' [Update]' : '')));
  console.log('rows:', JSON.stringify(rows));
  const runPanel = async () => {
    await p.waitForTimeout(400);
    if (await p.$('#lxTpMsg:visible')) { await p.fill('#lxTpMsg', 'Quick check after the update'); await p.click('#lxTpGo'); await p.waitForTimeout(1300); }
    else { const ins = await p.$$('#lxTpForm [data-tpin]'); for (const el of ins) if (!(await el.inputValue())) await el.fill('Find the November launch deck'); await p.click('#lxTpRun'); await p.waitForTimeout(1700); }
    await p.click('#lxTpDone'); await p.waitForTimeout(3500);
  };
  const steps = [];
  for (let i = 0; i < 14; i++) {
    const t = (await p.textContent('#lxCasNext')).trim();
    steps.push(t);
    if (t === 'Done') break;
    await p.click('#lxCasNext'); await p.waitForTimeout(700);
    if (await isOpen('#lxToolScrim')) { if (i === 0) await shot(2); await p.click('#lxTlPrimary'); await p.waitForTimeout(400); await p.click('#lxTlPrimary'); }
    else if (await isOpen('#agBasicsScrim')) { await shot(3); await p.click('#agBNext'); await p.waitForTimeout(700); await shot(4); await p.click('#agMain'); }
    else if (await isOpen('#lxMiniScrim')) { await p.click('#lxMiPrimary'); }
    else { console.log('no editor opened at', t); break; }
    if (!(await isOpen('#lxTpScrim'))) { await p.waitForTimeout(500); }
    await runPanel();
    if (i === 0) await shot(5);
  }
  console.log('steps:', steps.join(' → '));
  console.log('final:', await p.textContent('#lxCasSummary'));
  await shot(6);
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
