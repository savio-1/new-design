const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await p.addInitScript(() => { try { localStorage.setItem('cq-theme', 'light'); localStorage.setItem('cq-theme-pref', 'light'); } catch (e) {} });
  await p.goto('file://' + process.cwd() + '/cogentiq-integration-versions.html'); await p.waitForTimeout(2500);
  const live = async () => (await p.$('iframe.is-live')).contentFrame();
  const nav = async page => { const f = await live(); await f.evaluate(pg => parent.postMessage({ cqNav: pg }, '*'), page); await p.waitForTimeout(2600); return live(); };
  let f = await nav('version-updates.html');
  console.log('page:', await f.evaluate(() => document.title), '| first:', await f.$eval('.vu-row .vu-src b', e => e.textContent));
  /* update a tool from this page (as the review flow would) */
  await f.evaluate(() => { const l = LX.latest('tool', 'TL-07'); const cfg = JSON.parse(JSON.stringify(l.cfg)); cfg.pins['model:chatgpt'] = 3; LX.publishVersion('tool', 'TL-07', 'v3', cfg, 'Moved to ChatGPT model v3'); });
  await p.waitForTimeout(400);
  await p.screenshot({ path: 'vu5-light.png' });
  f = await nav('model-hub.html');
  console.log('model hub sees tool:', await f.evaluate(() => LX.latest('tool', 'TL-07').tag), '| chatgpt users on v3:', await f.evaluate(() => LX.dependents('model', 'chatgpt').filter(d => d.usesV === 3).map(d => d.name).join(', ')));
  f = await nav('integrations.html');
  console.log('integrations sees tool:', await f.evaluate(() => LX.latest('tool', 'TL-07').tag));
  f = await nav('version-updates.html');
  console.log('rows after revisit:', JSON.stringify(await f.$$eval('.vu-row .vu-src b', r => r.map(x => x.textContent))));
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
