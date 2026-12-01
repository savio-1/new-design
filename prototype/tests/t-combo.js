const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const mode of ['light']) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await p.addInitScript(m => { try { localStorage.setItem('cq-theme', m); localStorage.removeItem('vx-flow'); } catch (e) {} }, mode);
  await p.goto('file://' + process.cwd() + '/cog2/integrations-built.html'); await p.waitForTimeout(1500);
  await p.evaluate(m => document.documentElement.setAttribute('data-mode', m), mode);
  await p.click('[data-vxmenu="marketing-drive"]'); await p.click('#vxMenu [data-act="version"]');
  await p.fill('#vxf_tag', 'v3'); await p.click('#vxPrimary');
  // step tabs capture
  await p.waitForTimeout(300);
  const steps = await p.$('.vx-steps'); if (steps) await steps.screenshot({ path: `synccap/steps-${mode}.png` });
  // focus ring capture
  await p.focus('#vxf_folders'); await p.waitForTimeout(150);
  const fld = await p.$('#vxf_folders'); const fb = await fld.boundingBox(); await p.screenshot({ path: `synccap/focus-${mode}.png`, clip: { x: fb.x - 30, y: fb.y - 40, width: fb.width + 60, height: fb.height + 70 } });
  await p.fill('#vxf_folders', 'Campaigns, Brand assets, Press, Events');
  await p.click('#vxPrimary'); await p.waitForTimeout(1200);
  await p.click('#vxPrimary'); await p.waitForTimeout(500);
  const st = await p.$('.lx-stepper'); if (st) await st.screenshot({ path: `synccap/cas-steps-${mode}.png` });
  await p.screenshot({ path: `synccap/after-pub-${mode}.png` });
  await p.close(); }
  console.log(errs.length ? errs : 'no errors'); await b.close();
})();
