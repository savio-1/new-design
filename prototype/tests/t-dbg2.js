const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (let run = 0; run < 6; run++) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    const live = async () => (await p.$('iframe.is-live')).contentFrame();
    await p.goto('file://' + process.cwd() + '/cogentiq-integration-versions.html'); await p.waitForTimeout(2000);
    let f = await live();
    await f.evaluate(() => parent.postMessage({ cqNav: 'integrations.html' }, '*')); await p.waitForTimeout(2500); f = await live();
    await f.click('#vxFlowBtn'); await p.waitForTimeout(200); await f.click('[data-flow="easy"]'); await p.waitForTimeout(300);
    await f.evaluate(() => parent.postMessage({ cqNav: 'automations.html' }, '*'));
    await p.waitForTimeout(3000);
    f = await live();
    const t0 = await f.evaluate(() => document.title);
    await f.click('#auGrid .au-card:nth-child(1) [data-more]'); await p.waitForTimeout(250);
    await f.click('#axMenu [data-act="edit"]'); await p.waitForTimeout(400);
    await f.click('#axGo'); await p.waitForTimeout(3500);
    f = await live();
    const t1 = await f.evaluate(() => document.title);
    const hasMain = !!(await f.$('#aeMain'));
    const frames = await p.$$eval('iframe', r => r.map(x => x.id + ':' + x.className));
    console.log(run, t0, '→', t1, '| aeMain:', hasMain, '| frames:', frames.join(' '), '|', errs.slice(0, 3).join(' / '));
    await p.close();
  }
  await b.close();
})();
