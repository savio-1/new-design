const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const mode = process.argv[2] || 'dark';
  const pg = async url => {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(m => { try { localStorage.setItem('cq-theme', m); } catch (e) {} }, mode);
    await p.goto('file://' + process.cwd() + url);
    await p.waitForTimeout(1500);
    if (mode === 'light') await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'light'));
    return p;
  };
  /* integrations */
  const q = await pg('/cog2/integrations-built.html');
  console.log('int rows none:', await q.$$eval('.cq-row[data-vxv]', r => r.length), 'old:', await q.$$eval('.vx-vrow.is-old', r => r.length));
  await q.screenshot({ path: `li1-${mode}.png` });
  const old = await q.$('.vx-vrow.is-old'); await old.click(); await q.waitForTimeout(500);
  await q.click('.ap-panel.is-open [data-aptab="1"]'); await q.waitForTimeout(250);
  console.log('panel lineage nodes:', await q.$$eval('.ap-panel.is-open .lt-block', r => r.length), 'sel:', await q.$$eval('.ap-panel.is-open .lt-block.is-sel', r => r.length));
  for (const h of await q.$$('.ap-panel.is-open .lt-block:not(.is-open) [data-ltdet]')) await h.click();
  const use = await q.$('.ap-panel.is-open [data-linuse]');
  if (use) { await use.click(); await q.waitForTimeout(250); console.log('list open:', await q.$$eval('.ap-panel.is-open .lx-lin__list:not([hidden]) .lx-lin__u', r => r.length)); }
  await q.evaluate(() => 0); await q.screenshot({ path: `li2-${mode}.png` });
  await q.keyboard.press('Escape'); await q.mouse.click(700, 120); await q.waitForTimeout(300);
  await q.click('#groupByBtn'); await q.click('[data-grp="family"]'); await q.waitForTimeout(400);
  console.log('int family rows:', await q.$$eval('.cq-row[data-vxv]', r => r.length), 'folds:', await q.$$eval('[data-vxfam]', r => r.length));
  await q.click('[data-vxfam]'); await q.waitForTimeout(300);
  console.log('after expand rows:', await q.$$eval('.cq-row[data-vxv]', r => r.length), 'children:', await q.$$eval('.vx-vrow.is-child', r => r.length));
  await q.screenshot({ path: `li3-${mode}.png` });
  /* model hub */
  const p = await pg('/cog2/model-hub-built.html');
  console.log('mh cards none:', await p.$$eval('#cardArea .card', r => r.length), 'old:', await p.$$eval('#cardArea .card.is-oldv', r => r.length));
  await p.screenshot({ path: `lm1-${mode}.png` });
  await p.click('#cardArea .card.is-oldv'); await p.waitForTimeout(500);
  await p.click('.ap-panel.is-open [data-aptab="1"]'); await p.waitForTimeout(250);
  console.log('mh lineage nodes:', await p.$$eval('.ap-panel.is-open .lt-block', r => r.length), 'sel:', await p.$$eval('.ap-panel.is-open .lt-block.is-sel .lt-tag', r => r.map(x => x.textContent)));
  for (const h of await p.$$('.ap-panel.is-open .lt-block:not(.is-open) [data-ltdet]')) await h.click();
  const mu = await p.$('.ap-panel.is-open [data-linuse]'); if (mu) { await mu.click(); await p.waitForTimeout(250); }
  await p.screenshot({ path: `lm2-${mode}.png` });
  await p.click('.ap-panel.is-open .ap-close'); await p.waitForTimeout(300);
  await p.click('#mxGroupDd'); await p.click('[data-grp="family"]'); await p.waitForTimeout(400);
  console.log('mh family cells:', await p.$$eval('#cardArea .mx-fam', r => r.length), 'stacked:', await p.$$eval('.mx-fam.has-more', r => r.length));
  await p.screenshot({ path: `lm3-${mode}.png` });
  await p.click('.mx-fam__more'); await p.waitForTimeout(400);
  await p.screenshot({ path: `lm4-${mode}.png` });
  await p.click('#viewTableBtn'); await p.waitForTimeout(300);
  await p.click('#tableBody [data-mxfam]'); await p.waitForTimeout(300);
  await p.screenshot({ path: `lm5-${mode}.png` });
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
