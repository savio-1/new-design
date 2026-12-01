const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const mode = process.argv[2] || 'dark';
  const pages = [
    ['model-hub', '/cog2/model-hub-built.html', '#cardArea .card'],
    ['integrations', '/cog2/integrations-built.html', '.cq-row[data-vxv] .live-name'],
    ['automations', '/cog2/automations-built.html', '#auGrid .au-card'],
    ['agents', '/cog2/agents-built.html', '.agl-card .agl-desc'],
    ['tools', '/cog2/tools-built.html', '.lp-row .nm'],
    ['assistants', '/cog2/assistants-built.html', '.lp-card .lp-card__desc'],
    ['skills', '/cog2/skills-built.html', '[data-index]'],
  ];
  for (const [name, url, card] of pages) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    p.on('pageerror', e => errs.push(name + ': ' + e.message));
    await p.addInitScript(m => { try { localStorage.setItem('cq-theme', m); localStorage.setItem('cq-theme-pref', m); } catch (e) {} }, mode);
    await p.goto('file://' + process.cwd() + url); await p.waitForTimeout(1400);
    await p.click(card); await p.waitForTimeout(700);
    const info = await p.evaluate(() => {
      const pn = document.querySelector('.ap-panel.is-open'); if (!pn) return 'NO SHARED PANEL';
      const native = [...document.querySelectorAll('#panel.is-open, #livePanel.is-open, #auPanel.is-open')].length;
      return { tabs: [...pn.querySelectorAll('[data-aptab]')].map(x => x.textContent), secs: [...pn.querySelectorAll('.ap-sec__h')].map(x => x.textContent), rows: [...pn.querySelectorAll('.ap-row .k')].map(x => x.textContent).join(', '), native };
    });
    console.log(name, JSON.stringify(info));
    await p.screenshot({ path: `ap3-${name}-${mode}.png`, clip: { x: 1440 - 440, y: 0, width: 440, height: 900 } });
    await p.click('.ap-panel.is-open [data-apact="share"]'); await p.waitForTimeout(200);
    const share = await p.$eval('.ap-menu.is-open', e => e.textContent.replace(/\s+/g, ' ').trim()).catch(() => 'no menu');
    if (name === 'model-hub') await p.screenshot({ path: `ap3-share-${mode}.png`, clip: { x: 1440 - 440, y: 0, width: 440, height: 340 } });
    await p.click('.ap-menu [data-apm="shareWorkspace"]').catch(() => {}); await p.waitForTimeout(200);
    await p.click('.ap-panel.is-open [data-aptab="1"]'); await p.waitForTimeout(300);
    const lin = await p.$$eval('.ap-panel.is-open .lt-block', r => r.length);
    if (name === 'integrations' || name === 'automations') await p.screenshot({ path: `ap3-${name}-versions-${mode}.png`, clip: { x: 1440 - 440, y: 0, width: 440, height: 900 } });
    console.log('   share menu:', share, '| version nodes:', lin, '| still open after tab click:', await p.$$eval('.ap-panel.is-open', r => r.length));
    await p.close();
  }
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
