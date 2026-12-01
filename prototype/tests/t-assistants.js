// Walks the Assistants flow end to end: landing → New assistant → builder →
// model, Domain & Experience, tools (All tools modal), skills, guardrails (All
// guardrails + New guardrail), context (New bundle) → publish → live → chat.
// Usage: node tests/t-assistants.js [light|dark] [outDir]   (run from prototype/)
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const mode = process.argv[2] || 'light', out = process.argv[3] || '.';
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 820 }, deviceScaleFactor: 1 });
  const errs = [], fails = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  p.on('dialog', d => d.accept('https://example.com/policy'));
  await p.addInitScript(m => { try { localStorage.setItem('cq-theme', m); } catch (e) {} }, mode);
  await p.goto('file://' + path.resolve('cog2/assistants-built.html'));
  await p.waitForTimeout(900);
  let n = 0;
  const shot = async name => p.screenshot({ path: path.join(out, `as-${String(++n).padStart(2, '0')}-${name}-${mode}.png`) });
  const ok = (c, msg) => { if (!c) fails.push(msg); };
  const W = ms => p.waitForTimeout(ms);

  // 1 · landing + states
  ok(await p.$$eval('.as-card', c => c.length) > 20, 'landing shows the assistant grid');
  ok(await p.$('.as-card .as-stat'), 'a card shows a deploying/offline state');
  await p.hover('.as-card .as-stat'); await W(200); await shot('landing');
  await p.evaluate(() => window.ASX.setEmpty(true)); await W(100);
  ok(await p.$('.as-empty b') && (await p.textContent('.as-empty b')) === 'No Assistants yet', 'empty state');
  await shot('empty');
  await p.evaluate(() => window.ASX.setEmpty(false));

  // 2 · New assistant
  await p.click('#asNew'); await W(150);
  ok(await p.$eval('#asCreate', b => b.disabled), 'Create starts disabled');
  await p.fill('#asNm', 'Claims Triage');
  await p.fill('#asDs', 'Sorts new claims by urgency and checks them against the policy.');
  await p.click('#asHum'); await W(80);
  ok(await p.isVisible('#asTv'), 'timeout field shows with human responses');
  await shot('new-modal');
  await p.click('#asCreate'); await W(300);

  // 3 · builder · model
  ok(await p.isVisible('#asBuilder'), 'builder opens');
  ok(await p.$eval('[data-asb="publish"]', b => b.disabled), 'Publish disabled before model + D&E');
  await shot('builder-model-panel');
  await p.click('[data-asp="hub"]'); await W(200);
  await shot('model-hub');
  await p.click('[data-hm="h4"]'); await W(500);
  ok((await p.textContent('[data-asnode="model"] .asb-val')).includes('ChatGPT model'), 'model node filled from Model hub');

  // 4 · Domain & Experience
  await p.click('[data-asnode="de"] .asb-pill'); await W(150);
  await p.click('[data-asex="dom"]'); await W(80);
  await p.click('[data-f="exp"]');
  await p.keyboard.type('Senior adjuster. Cite the clause behind every decision.');
  await p.keyboard.press('Control+a'); await p.click('#asR_exp [data-cmd="bold"]');
  await shot('domain-experience');
  ok(!(await p.$eval('[data-asb="publish"]', b => b.disabled)), 'Publish enabled once required nodes are filled');

  // 5 · tools via All tools
  await p.click('[data-asnode="tools"] .asb-pill'); await W(150);
  await p.click('[data-asp="view-tools"]'); await W(200);
  await p.click('[data-tt="t1"]'); await p.click('[data-tt="t3"]'); await p.click('[data-tt="t4"]');
  await shot('all-tools');
  await p.click('#asTkAdd'); await W(200);
  ok((await p.textContent('[data-asnode="tools"] .asb-val')).includes('+2'), 'tools node shows first tool +2');
  await p.click('[data-astog="t9"]'); await W(100);
  await shot('tools-panel');

  // 6 · skills
  await p.click('[data-asnode="skills"] .asb-pill'); await W(120);
  await p.click('[data-astog="s1"]'); await p.click('[data-astog="s4"]'); await W(100);

  // 7 · guardrails: list, All guardrails, New guardrail
  await p.click('[data-asnode="guards"] .asb-pill'); await W(120);
  await p.click('[data-astog="g1"]'); await W(80);
  await shot('guardrails-panel');
  await p.click('[data-asp="view-guards"]'); await W(200);
  await p.click('[data-gf="prompt"]'); await p.click('[data-gg="g6"]'); await W(80);
  await shot('all-guardrails');
  await p.click('#asGkAdd'); await W(150);
  await p.click('[data-asp="new-guards"]'); await W(150);
  await p.fill('#asGn', 'Policy checker');
  await p.click('#asGnext'); await W(100);
  await p.fill('#asGp', 'Never promise a payout. Say the claim will be reviewed and cite the policy clause.');
  await shot('new-guardrail');
  await p.click('#asGnext'); await W(150);
  ok((await p.textContent('[data-asnode="guards"] .asb-val')).length > 0, 'guardrails node filled');

  // 8 · context: New bundle
  await p.click('[data-asnode="ctx"] .asb-pill'); await W(120);
  await p.click('[data-asp="new-ctx"]'); await W(200);
  await p.fill('#asBn', 'Claims context'); await p.fill('#asBdesc', 'Glossary and rules for claims.');
  await p.click('[data-mx="1:0"]'); await W(100);
  await shot('new-bundle');
  await p.click('[data-mxv]'); await W(100);
  await p.click('#asBdGo'); await W(200);

  // 9 · zoom, notes, undo/redo
  await p.click('[data-asb="zoom"]'); await W(80);
  await p.click('[data-aszoom="0.75"]'); await W(250);
  await p.click('[data-asb="undo"]'); await W(80); await p.click('[data-asb="redo"]'); await W(80);
  await p.click('[data-asb="pclose"]'); await W(100);
  await p.click('[data-aszoom="fit"]').catch(() => {});
  await shot('builder-filled');

  // 10 · publish lifecycle
  await p.click('[data-asb="publish"]'); await W(250);
  ok(await p.$('.asb-state.is-pub'), 'publishing state');
  await shot('publishing');
  await W(3400);
  ok((await p.textContent('.asb-state')).includes('Live'), 'live state');
  await p.click('[data-asb="more"]'); await W(100);
  await shot('live-menu');
  await p.keyboard.press('Escape');

  // 11 · chat
  await p.click('[data-asb="chat"]'); await W(300);
  ok(await p.isVisible('#asChat'), 'chat opens');
  await p.click('[data-cc="cfg"]'); await W(100);
  await shot('chat-empty');
  await p.fill('#ascIn', 'Can you review this insurance claim and tell me if there are any issues or risks of rejection?');
  await p.keyboard.press('Enter'); await W(2600);
  await p.click('.asc-reason'); await W(100);
  ok(await p.$('.asc-acts'), 'answer finished with actions');
  await shot('chat-answer');

  // 12 · back to landing: card reflects live
  await p.click('[data-cc="home"]'); await W(300);
  const st = await p.evaluate(() => Object.values(window.ASX.data).find(a => a.name === 'Claims Triage').status);
  ok(st === 'live', 'landing card is live');
  await shot('landing-after');
  console.log(fails.length ? 'FAIL\n' + fails.join('\n') : 'all checks passed');
  console.log(errs.join('\n') || 'no errors');
  await b.close();
  process.exit(fails.length || errs.length ? 1 : 0);
})();
