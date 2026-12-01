const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const mode = process.argv[2] || 'dark';
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await p.addInitScript(m => { try { localStorage.setItem('cq-theme', m); localStorage.setItem('cq-theme-pref', m); } catch (e) {} }, mode);
  await p.goto('file://' + process.cwd() + '/cogentiq-integration-versions.html'); await p.waitForTimeout(2500);
  const live = async () => (await p.$('iframe.is-live')).contentFrame();
  const nav = async page => { const f = await live(); await f.evaluate(pg => parent.postMessage({ cqNav: pg }, '*'), page); await p.waitForTimeout(2800); return live(); };
  const shot = n => p.screenshot({ path: `vu3-${n}-${mode}.png` });
  let f = await nav('version-updates.html');
  console.log('tabs gone:', !(await f.$('#vuTabs')), '| chips:', await f.$eval('#vuKinds', e => e.textContent.replace(/\s+/g, ' ').trim()));
  const rows = await f.$$eval('.vu-row .vu-src b', r => r.map(x => x.textContent));
  console.log('rows:', JSON.stringify(rows));
  await f.click('.vu-row__main'); await p.waitForTimeout(400);
  await shot(1);
  /* automations used by assistants */
  await f.click('[data-upkind="automation"]'); await p.waitForTimeout(300);
  console.log('automation rows:', JSON.stringify(await f.$$eval('.vu-row .vu-src b', r => r.map(x => x.textContent))));
  await f.click('.vu-row__main'); await p.waitForTimeout(300);
  await shot(2);
  /* update one child on its own */
  await f.click('.vu-row.is-open [data-upupd]'); await p.waitForTimeout(600);
  console.log('mini editor:', await f.$eval('#lxMiniScrim', e => e.classList.contains('is-open')), await f.$eval('#lxMiniScrim', e => e.textContent.replace(/\s+/g, ' ').slice(0, 120)));
  await f.click('#lxMiPrimary'); await p.waitForTimeout(1300);
  await f.click('#lxMiPrimary'); await p.waitForTimeout(3500);
  console.log('after child update, automation rows:', JSON.stringify(await f.$$eval('.vu-row .vu-src b', r => r.map(x => x.textContent))), '| statuses:', JSON.stringify(await f.$$eval('.vu-row.is-open .vu-st', r => r.map(x => x.textContent.trim()))));
  await shot(3);
  /* finish review removes a row */
  await f.click('[data-upkind="all"]'); await p.waitForTimeout(300);
  const before = await f.$$eval('.vu-row', r => r.length);
  await f.click('.vu-row [data-upfinish]'); await p.waitForTimeout(700);
  console.log('rows before/after finish:', before, await f.$$eval('.vu-row', r => r.length));
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
