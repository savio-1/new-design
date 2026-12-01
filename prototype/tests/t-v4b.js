const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await p.goto('file://' + process.cwd() + '/cogentiq-integration-versions.html'); await p.waitForTimeout(2500);
  const live = async () => (await p.$('iframe.is-live')).contentFrame();
  const nav = async page => { const f = await live(); await f.evaluate(pg => parent.postMessage({ cqNav: pg }, '*'), page); await p.waitForTimeout(2600); return live(); };
  const shot = n => p.screenshot({ path: `v4b-${n}.png` });
  let f = await nav('model-hub.html');
  await f.click('#lxFlowBtn'); await p.waitForTimeout(200); await f.click('[data-lxflow="draft"]'); await p.waitForTimeout(300);
  /* publish a new ChatGPT model version, then review */
  await f.evaluate(() => { const l = LX.latest('model', 'chatgpt'); LX.publishVersion('model', 'chatgpt', 'v4', JSON.parse(JSON.stringify(l.cfg)), 'Updated'); LX.cascade('model', 'chatgpt', { published: true }); });
  await p.waitForTimeout(900);
  console.log('mh tree:', await f.textContent('#lxCasNext'), '|', await f.textContent('#lxCasSummary'));
  await f.click('#lxCasNext'); await p.waitForTimeout(7000);
  const go = await f.$$eval('[data-ezgo]', r => r.map(x => x.dataset.ezgo + ' → ' + x.textContent));
  console.log('open buttons:', JSON.stringify(go));
  await shot(1);
  const asst = await f.$('[data-ezgo^="assistant:"]');
  await asst.click(); await p.waitForTimeout(3600);
  f = await live();
  console.log('page:', await f.evaluate(() => document.title), '| mini open (should be false, it waits for its automation draft):', await f.$eval('#lxMiniScrim', e => e.classList.contains('is-open')));
  console.log('assistants waiting:', JSON.stringify(await f.$$eval('.lp-wait', r => r.map(x => x.textContent))));
  await shot(3);
  /* an automation draft opened from the Automations page */
  await f.evaluate(() => { const l = LX.latest('automation', 'AU-1'); const cfg = JSON.parse(JSON.stringify(l.cfg)); LX.setDraft('automation', 'AU-1', { tag: 'v5', cfg, step: 1, savedAt: 'Nov 24, 2026' }); });
  f = await nav('automations.html');
  await p.waitForTimeout(1500); console.log('dbg drafts on automations page:', await f.evaluate(() => LX.allDrafts().map(x => x.kind + ':' + x.id + ' ' + JSON.stringify(LX.draftBlockers(x.kind, x.id)))), await f.evaluate(() => document.querySelector('#lxAuDrafts').outerHTML.slice(0, 300)));
  console.log('automations strip rows:', await f.$$eval('#lxAuDrafts .lp-row.has-draft', r => r.map(x => x.querySelector('b').textContent)));
  await shot(4);
  await f.click('#lxAuDrafts button[data-lpopen="automation:AU-1"]'); await p.waitForTimeout(600);
  await f.click('#lxMiPrimary'); await p.waitForTimeout(500);
  const ins = await f.$$('#lxTpForm [data-tpin]'); for (const el of ins) if (!(await el.inputValue())) await el.fill('New brief uploaded: November launch');
  await f.click('#lxTpRun'); await p.waitForTimeout(2200);
  await shot(5);
  await f.click('#lxTpDone'); await p.waitForTimeout(3300);
  console.log('automation strip after publish hidden:', await f.$eval('#lxAuDrafts', e => e.hidden));
  /* the agents page shows the agent drafts saved from the model */
  f = await nav('agents.html');
  console.log('agents drafts:', JSON.stringify(await f.$$eval('.lp-row.has-draft', r => r.map(x => x.querySelector('b').textContent))));
  await shot(6);
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
