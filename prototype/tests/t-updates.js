const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const mode = process.argv[2] || 'dark';
  const flow = process.argv[3] || 'easy';
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await p.addInitScript(([m, f]) => { try { localStorage.setItem('cq-theme', m); localStorage.setItem('vx-flow', f); } catch (e) {} }, [mode, flow]);
  await p.goto('file://' + process.cwd() + '/cog2/integrations-built.html');
  await p.waitForTimeout(1500);
  if (mode === 'light') await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'light'));
  const badge = () => p.$eval('.lx-up__badge', e => e.hidden ? '(hidden)' : e.textContent);
  console.log('badge at start:', await badge());
  await p.click('[data-vxmenu="marketing-drive"]');
  await p.click('#vxMenu [data-act="version"]');
  await p.fill('#vxf_tag', 'v3');
  await p.click('#vxPrimary');
  await p.fill('#vxf_folders', 'Campaigns, Press');
  await p.click('#vxPrimary'); await p.waitForTimeout(1200);
  await p.click('#vxPrimary');
  if (flow === 'easy') {
    await p.waitForTimeout(6200);
    await p.screenshot({ path: `up0-${mode}.png` });
    await p.click('#lxNoX'); await p.waitForTimeout(600);
  } else {
    await p.waitForTimeout(1500);
    await p.click('#lxCasLater'); await p.waitForTimeout(400);
  }
  console.log('toast:', await p.evaluate(() => { const t = document.querySelector('.cq-toast, #toast, .toast, #lxToast'); return t ? t.textContent.trim() : '?'; }));
  console.log('badge after close:', await badge());
  await p.screenshot({ path: `up1-${mode}-${flow}.png` });
  await p.click('.lx-up__bell'); await p.waitForTimeout(500);
  const first = await p.$eval('.lx-up__card .lx-up__top b', e => e.textContent.trim());
  console.log('first card:', first, '| tabs:', await p.$eval('#lxUpTabs', e => e.textContent.replace(/\s+/g, ' ').trim()));
  await p.click('.lx-up__card .lx-up__top'); await p.waitForTimeout(300);
  await p.screenshot({ path: `up2-${mode}-${flow}.png` });
  await p.click('[data-uptab="log"]'); await p.waitForTimeout(200);
  console.log('log:', await p.$$eval('.lx-up__ev .tx', r => r.map(x => x.textContent.replace(/\s+/g, ' ').trim())));
  await p.screenshot({ path: `up3-${mode}-${flow}.png` });
  await p.click('[data-uptab="review"]'); await p.waitForTimeout(200);
  await p.click('.lx-up__card [data-upreview]'); await p.waitForTimeout(900);
  console.log('cascade open:', await p.$eval('#lxCasScrim', e => e.classList.contains('is-open')), 'one-click tree:', await p.$eval('#lxCasScrim .lx-cas', e => e.classList.contains('is-ez')));
  await p.screenshot({ path: `up4-${mode}-${flow}.png` });
  /* model hub has the same bell */
  const q = await b.newPage({ viewport: { width: 1440, height: 900 } });
  q.on('pageerror', e => errs.push('mh: ' + e.message));
  await q.goto('file://' + process.cwd() + '/cog2/model-hub-built.html'); await q.waitForTimeout(1500);
  console.log('mh badge:', await q.$eval('.lx-up__badge', e => e.hidden ? '(hidden)' : e.textContent));
  await q.click('.lx-up__bell'); await q.waitForTimeout(500);
  console.log('mh cards:', await q.$$eval('.lx-up__card', r => r.length));
  await q.screenshot({ path: `up5-${mode}.png` });
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
