const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const mode = process.argv[2] || 'dark';
  const pages = [
    ['model-hub', '/cog2/model-hub-built.html', '#cardArea .card', '#panel'],
    ['integrations', '/cog2/integrations-built.html', '.cq-row[data-vxv] .live-name', '#livePanel'],
    ['automations', '/cog2/automations-built.html', '#auGrid .au-card', '#auPanel'],
    ['agents', '/cog2/agents-built.html', '.agl-card .agl-desc', '.ap-panel'],
    ['tools', '/cog2/tools-built.html', '.lp-card .lp-card__desc', '.ap-panel'],
    ['assistants', '/cog2/assistants-built.html', '.lp-card .lp-card__desc', '.ap-panel'],
    ['skills', '/cog2/skills-built.html', '.card, .skill-card, [data-index]', '#panel'],
  ];
  for (const [name, url, card, panel] of pages) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    p.on('pageerror', e => errs.push(name + ': ' + e.message));
    await p.addInitScript(m => { try { localStorage.setItem('cq-theme', m); localStorage.setItem('cq-theme-pref', m); } catch (e) {} }, mode);
    await p.goto('file://' + process.cwd() + url); await p.waitForTimeout(1400);
    const c = await p.$(card); if (!c) { console.log(name, 'no card'); await p.close(); continue; }
    await c.click(); await p.waitForTimeout(700);
    const info = await p.evaluate(sel => {
      const pn = document.querySelector(sel); if (!pn) return 'no panel';
      const acts = [...pn.querySelectorAll('.ap-actions button')].filter(x => x.offsetParent).map(x => x.textContent.trim() || x.getAttribute('aria-label'));
      const tiq = [...pn.querySelectorAll('button')].some(x => /Ask Tiq/.test(x.textContent) && x.offsetParent);
      return { open: pn.classList.contains('is-open') || pn.getAttribute('aria-hidden') === 'false', acts, tiq, title: (pn.querySelector('.ap-title, .panel-title, .panel-skill-name') || {}).textContent };
    }, panel);
    console.log(name, JSON.stringify(info));
    await p.screenshot({ path: `ap-${name}-${mode}.png`, clip: { x: 1440 - 440, y: 0, width: 440, height: 340 } });
    const more = await p.$(`${panel} .ap-more`);
    if (more) { await more.click(); await p.waitForTimeout(200); console.log('  menu:', await p.$eval('.ap-menu', e => e.textContent.replace(/\s+/g, ' ').trim())); await p.keyboard.press('Escape'); await p.mouse.click(5, 450); }
    await p.close();
  }
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
