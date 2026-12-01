const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  const url = 'file://' + process.cwd() + '/cogentiq-integration-versions.html';
  let p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  /* names: every model's dependents, none named after the model */
  const mh = await ctx.newPage(); mh.on('pageerror', e => errs.push(e.message));
  await mh.goto('file://' + process.cwd() + '/cog2/model-hub-built.html'); await mh.waitForTimeout(1500);
  const bad = await mh.evaluate(() => {
    const out = [];
    MODELS.forEach(m => {
      const first = m.name.split(' ')[0].toLowerCase();
      LX.dependents('model', m.lxId).forEach(d => {
        if (d.name.toLowerCase().includes(first)) out.push(m.name + ' → ' + d.kind + ': ' + d.name);
        LX.dependents(d.kind, d.id).forEach(x => { if (x.name.toLowerCase().includes(first)) out.push(m.name + ' → ' + x.kind + ': ' + x.name); });
      });
    });
    return out;
  });
  console.log('named after model:', bad.length, bad.slice(0, 8));
  console.log('sample:', await mh.evaluate(() => { const m = MODELS.find(x => x.name === 'Bard model'); return LX.dependents('model', m.lxId).map(d => d.kind + ': ' + d.name + ' ← ' + LX.dependents(d.kind, d.id).map(x => x.kind + ': ' + x.name).join(', ')); }));
  /* fresh: pick Version 3 and go to Model hub, then reopen */
  await p.goto(url); await p.waitForTimeout(2500);
  let f = await (await p.$('iframe.is-live')).contentFrame();
  await f.evaluate(() => parent.postMessage({ cqNav: 'integrations.html' }, '*')); await p.waitForTimeout(2500);
  f = await (await p.$('iframe.is-live')).contentFrame();
  await f.click('#vxFlowBtn'); await p.waitForTimeout(200); await f.click('[data-flow="easy"]'); await p.waitForTimeout(400);
  console.log('stored flow:', await p.evaluate(() => localStorage.getItem('vx-flow')), 'hash:', await p.evaluate(() => location.hash));
  await p.close();
  p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(url + '#integrations'); await p.waitForTimeout(2500);
  console.log('after reopen flow:', await p.evaluate(() => localStorage.getItem('vx-flow')), 'hash:', JSON.stringify(await p.evaluate(() => location.hash)));
  f = await (await p.$('iframe.is-live')).contentFrame();
  console.log('page shown:', await f.evaluate(() => document.title));
  await f.evaluate(() => parent.postMessage({ cqNav: 'integrations.html' }, '*')); await p.waitForTimeout(2500);
  f = await (await p.$('iframe.is-live')).contentFrame();
  console.log('flow label:', await f.$eval('#vxFlowBtn', e => e.textContent.replace(/\s+/g, ' ').trim()));
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
