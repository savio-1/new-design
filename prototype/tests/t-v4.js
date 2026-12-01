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
  const nav = async page => { const f = await live(); await f.evaluate(pg => parent.postMessage({ cqNav: pg }, '*'), page); await p.waitForTimeout(2600); return live(); };
  const shot = n => p.screenshot({ path: `v4-${n}-${mode}.png` });
  let f = await nav('integrations.html');
  await f.click('#vxFlowBtn'); await p.waitForTimeout(200); await f.click('[data-flow="draft"]'); await p.waitForTimeout(300);
  console.log('flow:', await f.$eval('#vxFlowBtn', e => e.textContent.replace(/\s+/g, ' ').trim()));
  await f.click('[data-vxmenu="marketing-drive"]'); await f.click('#vxMenu [data-act="version"]');
  await f.fill('#vxf_tag', 'v3'); await f.click('#vxPrimary');
  await f.fill('#vxf_folders', 'Campaigns, Press'); await f.click('#vxPrimary'); await p.waitForTimeout(1200);
  await f.click('#vxPrimary'); await p.waitForTimeout(6200);
  await f.click('#lxNoGo'); await p.waitForTimeout(900);
  await shot(1);
  console.log('tree:', await f.$eval('#lxCasNext', e => e.textContent), '|', await f.$eval('#lxCasSummary', e => e.textContent));
  await f.click('#lxCasNext'); await p.waitForTimeout(5200);
  await shot(2);
  console.log('after save:', await f.$eval('#lxCasSummary', e => e.textContent), '| drafted rows:', await f.$$eval('.lx-ez__chip.is-draft', r => r.map(x => x.textContent.trim())));
  /* open one draft on the Tools page */
  await f.click('[data-ezgo]'); await p.waitForTimeout(3600);
  f = await live();
  console.log('page:', await f.evaluate(() => document.title), '| tool editor open:', await f.$eval('#lxToolScrim', e => e.classList.contains('is-open')));
  await shot(3);
  await f.click('#lxTlPrimary'); await p.waitForTimeout(400);    /* Next → configuration */
  await f.click('#lxTlPrimary'); await p.waitForTimeout(500);    /* Test → panel */
  console.log('test panel:', await f.$eval('#lxTpScrim', e => e.classList.contains('is-open')));
  const ins = await f.$$('#lxTpForm [data-tpin]');
  for (const el of ins) { if (!(await el.inputValue())) await el.fill('Summarise the Q3 launch brief'); }
  await f.click('#lxTpRun'); await p.waitForTimeout(1800);
  await shot(4);
  console.log('panel footer:', await f.textContent('#lxTpDone'), '| pass bar:', await f.$eval('#lxTpPass', e => !e.hidden && e.textContent));
  await f.click('#lxTpDone'); await p.waitForTimeout(4800);
  function motion() { return true; }
  await shot(5);
  console.log('notice:', await f.$eval('#lxNotice', e => e.classList.contains('is-on')));
  /* the tools list after publishing */
  await f.evaluate(() => LX.closeNotice && LX.closeNotice());
  console.log('drafts left on Tools:', await f.$$eval('.lp-row.has-draft', r => r.map(x => x.querySelector('b').textContent)));
  await p.waitForTimeout(500);
  await shot(6);
  /* Version updates shows the draft that's left */
  f = await nav('version-updates.html');
  { const a = await nav('agents.html'); console.log('agents waiting:', JSON.stringify(await a.$$eval('.agl-wait', r => r.map(x => x.closest('.agl-card').querySelector('.agl-name').textContent + ' → ' + x.textContent))), '| openable:', JSON.stringify(await a.$$eval('[data-agopen]', r => r.map(x => x.closest('.agl-card').querySelector('.agl-name').textContent)))); await p.screenshot({ path: 'v4-8-dark.png' }); f = await nav('version-updates.html'); }
  console.log('VU drafts tile:', await f.$eval('.vu-stat.is-draft b', e => e.textContent));
  await f.click('.vu-row__main[data-uptoggle="integration:marketing-drive"]'); await p.waitForTimeout(300);
  console.log('VU actions:', JSON.stringify(await f.$$eval('.vu-row.is-open [data-upupd]', r => r.map(x => x.textContent.trim()))));
  console.log('VU statuses:', JSON.stringify(await f.$$eval('.vu-row.is-open .vu-st', r => r.map(x => x.textContent.trim()))));
  await shot(7);
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
