
/* ══════════════════════════════════════════════════════════════
   LINEAGE · what uses what, and the update chain after a publish
   integration → tools → agents → automations
   model       → agents · tools · assistants → agents → automations
   Every item is versioned; a dependent pins the exact version it uses
   (cfg.pins["kind:id"] = v). Publishing something offers, step by step,
   to move what uses it onto the new version. Each step is optional.
   ══════════════════════════════════════════════════════════════ */
(function () {
const $id = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const today = () => new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const K = (kind, id) => kind + ':' + id;
const splitK = k => { const i = k.indexOf(':'); return { kind: k.slice(0, i), id: k.slice(i + 1) }; };
const TAG_IC = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2 3.2v4.1c0 .3.1.6.4.8l5.5 5.5a1.1 1.1 0 0 0 1.6 0l4-4a1.1 1.1 0 0 0 0-1.6L8 2.4a1.1 1.1 0 0 0-.8-.4H3.2C2.5 2 2 2.5 2 3.2z" stroke="currentColor" stroke-width="1.3"/><circle cx="5.2" cy="5.2" r="1" fill="currentColor"/></svg>`;
const CHK = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.4 6.3l2.4 2.4 4.6-5.4" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const OKDOT = `<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="currentColor"/><path d="M5 8.2l2 2 4-4.6" stroke="var(--backgrounds-page-bg-2)" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const WARN = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M7.13 2.5a1 1 0 0 1 1.74 0l5.6 9.75a1 1 0 0 1-.87 1.5H2.4a1 1 0 0 1-.87-1.5L7.13 2.5z" fill="currentColor"/><path d="M8 6v3.2M8 11.2v.1" stroke="var(--vx-warn-ink)" stroke-width="1.5" stroke-linecap="round"/></svg>`;
const CHEV = `<svg class="cq-ic" width="16" height="16" viewBox="0 0 16 16"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON = {
  integration: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6.5 9.5 9.5 6.5M7 4.5l1-1a2.5 2.5 0 0 1 3.5 3.5l-1 1M9 11.5l-1 1A2.5 2.5 0 0 1 4.5 9l1-1" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
  model: '<svg width="16" height="16"><use href="#ag-i-model"/></svg>',
  tool: '<svg width="16" height="16"><use href="#ag-i-tools"/></svg>',
  agent: '<svg width="16" height="16"><use href="#ag-i-agent"/></svg>',
  automation: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M11.3 13.3h-.1c-1.1 0-1.7 0-2.1-.2a2 2 0 0 1-.9-.9C8 11.8 8 11.3 8 10.1V5.9c0-1.1 0-1.7.2-2.1a2 2 0 0 1 .9-.9c.4-.2 1-.2 2.1-.2h.1M11.3 13.3a1.3 1.3 0 1 0 2.7 0 1.3 1.3 0 0 0-2.7 0Zm0-10.6a1.3 1.3 0 1 0 2.7 0 1.3 1.3 0 0 0-2.7 0ZM4.7 8h6.6M4.7 8a1.3 1.3 0 1 1-2.7 0 1.3 1.3 0 0 1 2.7 0Zm6.6 0a1.3 1.3 0 1 0 2.7 0 1.3 1.3 0 0 0-2.7 0Z" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  assistant: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2.5 4.5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H7l-3 2.3v-2.3a2 2 0 0 1-1.5-2v-5Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M5.5 7h.01M8 7h.01M10.5 7h.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
};
const LABEL = { integration: 'Integration', model: 'Model', tool: 'Tool', agent: 'Agent', automation: 'Automation', assistant: 'Assistant' };
const plural = (k, n) => `${n} ${LABEL[k].toLowerCase()}${n === 1 ? '' : 's'}`;
const NEXT = { integration: ['tool'], model: ['agent', 'tool', 'assistant'], tool: ['agent'], agent: ['automation'], automation: ['assistant'], assistant: [] };
const ORDER = ['tool', 'agent', 'assistant', 'automation'];

/* ── Host hooks: a page can serve its own integrations or models ── */
const host = { intg: null, flow: null, logo: null, toast: null, onChange: null };

/* ── The store ── */
const E = {};
const V = (v, date, by, note, cfg) => ({ v, tag: 'v' + v, date, by, note, cfg });
const DATES = ['Mar 3, 2026', 'Jun 21, 2026', 'Sep 12, 2026', 'Oct 1, 2026', 'Oct 20, 2026'];
function seed(kind, id, n, by, cfgAt) {
  E[K(kind, id)] = { kind, id, draft: null, versions: Array.from({ length: n }, (_, i) => V(i + 1, DATES[i] || 'Oct 28, 2026', by, i ? 'Updated' : 'Created', cfgAt(i + 1))) };
}
/* Integrations — a page that owns them (Integrations) serves them through host.intg */
const INTG = { 'marketing-drive': ['Marketing Drive', 2, 'gdrive'], 'release-notes-bot': ['Release Notes Bot', 1, 'slack'], 'support-tracker': ['Support Tracker', 3, 'jira'],
  'analytics-warehouse': ['Analytics Warehouse', 2, 'snowflake'], 'customer-db': ['Customer DB', 1, 'postgres'], 'growth-repo': ['Growth Repo', 1, 'github'], 'team-inbox': ['Team Inbox', 2, 'gmail'] };
Object.entries(INTG).forEach(([id, [name, n]]) => seed('integration', id, n, 'Priya Nair', () => ({ name })));
/* Lineage is a tree: Support Tracker v3 was edited from v1, not v2 */
E[K('integration', 'support-tracker')].versions[2].from = 1;
E[K('integration', 'support-tracker')].versions[2].note = 'Longer timeout, kept on OAuth for the US team';
/* Models — the Model hub's own */
const MODELS = { chatgpt: ['ChatGPT model', 3, 'openai', 'gpt-4.0-mini'], helix: ['Helix Draft', 2, 'claude', 'claude-sonnet'], atlas: ['Atlas Reasoner', 2, 'openai', 'o4-mini'],
  orion: ['Orion Support', 2, 'mistral', 'mistral-large'], lumen: ['Lumen Insights', 1, 'azure', 'gpt-4o'], nova: ['NovaMind X1', 1, 'azure', 'phi-3-medium'] };
Object.entries(MODELS).forEach(([id, [name, n, provider, vm]]) => seed('model', id, n, 'Ada Byron', () => ({ name, provider, vendorModel: vm, temp: '0.7' })));

/* Tools — Figma tool types: prompt, app (integration action), nl2sql, api */
const TOOLS = [
  ['TL-07', 'document-summarizer', 'Condenses long documents into short briefs that keep the key numbers.', 'prompt', 2, { 'model:chatgpt': 2, 'integration:marketing-drive': 2 }, { prompt: 'Summarise {document} in under 150 words. Keep every number.' }],
  ['TL-15', 'asset-finder', 'Finds the latest approved logo, deck or image in the shared folders.', 'app', 1, { 'integration:marketing-drive': 2 }, { folder: 'Brand assets/', actionType: 'Search', action: 'Newest first' }],
  ['TL-11', 'slack-notifier', 'Posts run summaries and alerts to the right channel.', 'app', 2, { 'integration:release-notes-bot': 1 }, { folder: '#product-releases', actionType: 'Post message', action: 'Thread replies' }],
  ['TL-08', 'ticket-triage', 'Classifies a ticket and sets its queue and priority.', 'prompt', 2, { 'model:orion': 2, 'integration:support-tracker': 2 }, { prompt: 'Classify {ticket} into a queue and a priority from P1 to P4.' }],
  ['TL-04', 'sql-runner', 'Writes and runs read-only SQL with a row limit.', 'nl2sql', 2, { 'model:atlas': 1, 'integration:analytics-warehouse': 2 }, { tables: ['2024-2025 Financial data', 'Sales figures', 'Monthly sales tracker'] }],
  ['TL-12', 'crm-lookup', 'Looks up an account’s owner, stage and open deals.', 'app', 1, { 'integration:customer-db': 1 }, { folder: 'accounts', actionType: 'Search', action: 'Exact match' }],
  ['TL-06', 'email-drafting', 'Drafts email replies in the team’s voice.', 'prompt', 3, { 'model:helix': 1, 'integration:team-inbox': 2 }, { prompt: 'Draft a reply to {email} in the team’s voice. Keep it under 120 words.' }],
  ['TL-20', 'web-search', 'Searches the public web and returns cited snippets.', 'api', 1, {}, { endpoint: 'https://api.search.cogentiq.com/v1/search', method: 'GET' }],
  ['TL-21', 'chart-builder', 'Turns a table into a chart with a one-line takeaway.', 'prompt', 1, { 'model:lumen': 1 }, { prompt: 'Chart {table} and write one line on what changed.' }],
];
const TTYPE = { prompt: 'Prompt tool', app: 'App tool', nl2sql: 'NL2SQL tool', api: 'API tool' };
TOOLS.forEach(([id, name, desc, ttype, n, pins, extra]) => seed('tool', id, n, 'Arjun Mehta', () => ({ name, desc, ttype, pins: clone(pins), pydantic: 'false', className: '', ...clone(extra) })));

const AGENTS = [
  ['AG-101', 'Research agent', 'Researches a question across the web and internal docs, then writes a cited brief.', 3, { 'model:chatgpt': 2, 'tool:TL-07': 2, 'tool:TL-15': 1, 'tool:TL-20': 1 }],
  ['AG-112', 'Campaign planner', 'Plans campaign calendars from briefs and past performance.', 1, { 'model:helix': 1, 'tool:TL-15': 1 }],
  ['AG-115', 'Brand voice agent', 'Rewrites copy to the brand guide and flags anything off-tone.', 2, { 'model:helix': 1, 'tool:TL-07': 2 }],
  ['AG-118', 'Press release writer', 'Drafts press releases from launch notes and past coverage.', 1, { 'model:chatgpt': 2, 'tool:TL-07': 1, 'tool:TL-15': 1 }],
  ['AG-104', 'Ops agent', 'Schedules meetings and posts run summaries to Slack.', 1, { 'model:chatgpt': 1, 'tool:TL-11': 2 }],
  ['AG-103', 'Support agent', 'Drafts replies to customer tickets from the policy docs.', 3, { 'model:orion': 2, 'tool:TL-08': 2, 'tool:TL-06': 3 }],
  ['AG-109', 'Ticket Triage Agent', 'Labels, routes and prioritizes incoming tickets.', 2, { 'model:orion': 2, 'tool:TL-08': 1 }],
  ['AG-102', 'Data agent', 'Answers questions from the warehouse with read-only SQL.', 2, { 'model:atlas': 1, 'tool:TL-04': 2, 'tool:TL-21': 1 }],
  ['AG-106', 'Finance agent', 'Checks invoices and expenses against policy.', 2, { 'model:atlas': 1, 'tool:TL-04': 1 }],
  ['AG-105', 'Sales agent', 'Pulls account snapshots and drafts outreach.', 2, { 'model:chatgpt': 2, 'tool:TL-12': 1 }],
];
const GUARD_OPTS = ['PII redaction', 'Brand tone', 'Cite sources', 'Read-only data', 'Approval over $250k'];
const SKILL_OPTS = ['Sentiment analysis', 'Summarization', 'Entity extraction', 'Policy lookup', 'Report writing'];
const snake = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
AGENTS.forEach(([id, name, goal, n, pins], i) => seed('agent', id, n, 'Arjun Mehta', () => ({
  name, goal, pins: clone(pins), subagent: i % 3 === 1 ? 'true' : 'false',
  backstory: `You are the ${name} for the Cogentiq workspace. You are careful with numbers, cite your sources and ask before doing anything that can’t be undone.`,
  instructions: `${goal}\n- Work only from the connected tools.\n- Keep the answer under 200 words.\n- Say when something can’t be found.`,
  expected: 'A short summary with a source for every claim', outparam: snake(name) + '_output', context: '',
  skills: i % 2 ? ['Summarization'] : [], guards: i % 2 ? ['PII redaction', 'Cite sources'] : ['PII redaction'], maxiter: '20', planning: i % 2 ? 'true' : 'false', finaltool: '' })));

const AUTOS = [
  ['AU-1', 'Weekly content digest', 'Collects the week’s briefs and posts a digest to the marketing channel.', 4, { 'agent:AG-101': 3, 'agent:AG-115': 2 }],
  ['AU-2', 'Press kit publisher', 'Drafts the release, pulls approved assets and stages the press kit.', 2, { 'agent:AG-118': 1, 'agent:AG-112': 1 }],
  ['AU-3', 'Ticket Triage & First Reply', 'Routes each new ticket and drafts the first reply for review.', 6, { 'agent:AG-109': 2, 'agent:AG-103': 3 }],
  ['AU-4', 'Expense Audit Bot', 'Audits expense reports against policy every night.', 3, { 'agent:AG-106': 2 }],
  ['AU-5', 'Slack Notification Bot', 'Turns pipeline events into one readable Slack post per channel.', 11, { 'agent:AG-104': 1 }],
  ['AU-6', 'Lead Scoring Engine', 'Scores new leads and routes the top band to an owner.', 5, { 'agent:AG-105': 2, 'agent:AG-102': 2 }],
];
AUTOS.forEach(([id, name, desc, n, pins]) => seed('automation', id, n, 'Mike Torres', () => ({ name, desc, pins: clone(pins) })));
const ASSIST = [
  ['AS-1', 'Marketing Assistant', 'Plans campaigns and drafts launch copy for the brand team.', 4, { 'model:chatgpt': 2, 'automation:AU-1': 3 }],
  ['AS-2', 'Support Copilot', 'Answers agents’ questions from the help centre and past tickets.', 3, { 'model:orion': 2, 'automation:AU-3': 5 }],
  ['AS-3', 'Finance Q&A', 'Answers spend and budget questions for finance partners.', 2, { 'model:atlas': 1 }],
  ['AS-4', 'Brand Desk Assistant', 'Answers brand-guideline questions and routes approvals.', 2, { 'model:helix': 1, 'automation:AU-2': 2 }],
];
ASSIST.forEach(([id, name, desc, n, pins]) => seed('assistant', id, n, 'Savio Govindu', () => ({ name, desc, pins: clone(pins) })));

/* ── Reading the store ── */
const ent = (kind, id) => E[K(kind, id)];
function vers(kind, id) {
  if (kind === 'integration' && host.intg) return host.intg.versions(id);
  const e = ent(kind, id); return e ? e.versions : [];
}
const latest = (kind, id) => { const v = vers(kind, id); return v[v.length - 1]; };
const tagOf = (kind, id, v) => ((vers(kind, id).find(x => x.v === v)) || {}).tag || ('v' + v);
function nameOf(kind, id) {
  if (kind === 'integration' && host.intg) return host.intg.name(id);
  if (kind === 'integration') return (INTG[id] || [id])[0];
  const l = latest(kind, id); return l ? l.cfg.name : id;
}
const descOf = (kind, id) => { const l = latest(kind, id); return l ? (l.cfg.desc || l.cfg.goal || '') : ''; };
function logoOf(kind, id) {
  if (kind === 'integration' && host.logo) { const h = host.logo(id); if (h) return `<span class="cq-logo-tile cq-logo-tile--sm lx-tile">${h}</span>`; }
  return `<span class="lx-kic" data-k="${kind}">${ICON[kind]}</span>`;
}
const all = kind => Object.values(E).filter(e => e.kind === kind);
/* Who uses kind:id — items whose latest version pins it */
function dependents(kind, id) {
  const key = K(kind, id);
  return NEXT[kind].flatMap(dk => all(dk).filter(e => latest(dk, e.id).cfg.pins[key] != null).map(e => {
    const l = latest(dk, e.id);
    return { kind: dk, id: e.id, name: l.cfg.name, desc: l.cfg.desc || l.cfg.goal || '', v: l.v, tag: l.tag, usesV: l.cfg.pins[key] };
  }));
}
function publishVersion(kind, id, tag, cfg, note) {
  const e = ent(kind, id), v = latest(kind, id).v + 1;
  e.versions.push({ v, tag, from: latest(kind, id).v, date: today(), by: 'You', note: note || 'Published', cfg: clone(cfg) });
  e.draft = null;
  DR[K(kind, id)] = { d: null, t: Date.now() };
  host.onChange && host.onChange(kind, id, v);
  recordPub(kind, id, e.versions[e.versions.length - 1]);
  return v;
}
const tagTaken = (kind, id, t) => !!t && vers(kind, id).some(x => x.tag.toLowerCase() === t.trim().toLowerCase());
const nextTag = (kind, id) => 'v' + (latest(kind, id).v + 1);

/* ── Toast ── */
let tt = null;
function toast(msg) {
  if (host.toast) return host.toast(msg);
  const el = $id('lxToast');
  el.innerHTML = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${esc(msg)}</span>`;
  el.classList.add('is-on');
  clearTimeout(tt); tt = setTimeout(() => el.classList.remove('is-on'), 4500);
}
const ALL_FLOWS = ['full', 'quick', 'easy', 'draft', 'panel'];
/* Versions 3, 4 and 5 all review everything in one list */
const treeFlow = f => f === 'easy' || f === 'draft' || f === 'panel';
const flow = () => (host.flow ? host.flow() : LX_FLOW);
let LX_FLOW = 'full';
try { const f = localStorage.getItem('vx-flow'); if (ALL_FLOWS.includes(f)) LX_FLOW = f; } catch (e) { /* private mode */ }

/* ══════════════════════════════════════════════════════════════
   MOTION — publishing should feel like something happened.
   1. the Publish button works, then confirms
   2. a short "published" moment; the item's row flashes, its tag bumps
   3. the platform notices who uses it, counts them in, and asks
   ══════════════════════════════════════════════════════════════ */
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* motion belongs to Version 3 only; Versions 1 and 2 keep the instant modals */
const motionOn = () => treeFlow(flow());
function syncMotion() { document.documentElement.classList.toggle('lx-motion', motionOn()); }
const wait = ms => new Promise(r => setTimeout(r, REDUCED ? Math.min(ms, 80) : ms));
const CHECK_SVG = '<svg class="lx-chk" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3.5 8.5l3 3 6-7" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function buttonPublish(btn, fn, label = 'Publishing…') {
  syncMotion();
  if (!motionOn()) return fn();
  if (!btn || btn.dataset.lxbusy) return;
  btn.dataset.lxbusy = '1';
  btn.style.minWidth = btn.offsetWidth + 'px';
  btn.classList.add('lx-btn-busy');
  btn.innerHTML = `<span class="lx-bspin"></span>${label}`;
  wait(750).then(() => {
    btn.classList.remove('lx-btn-busy');
    btn.classList.add('lx-btn-ok');
    btn.innerHTML = `${CHECK_SVG}Published`;
    return wait(520);
  }).then(() => {
    delete btn.dataset.lxbusy;
    btn.classList.remove('lx-btn-ok');
    btn.style.minWidth = '';
    fn();
  });
}
function flash(el) {
  if (!el) return;
  el.classList.remove('lx-flash'); void el.offsetWidth; el.classList.add('lx-flash');
  const badge = el.querySelector('.vx-ver, .mx-ver, .ax-v');
  if (badge) { badge.classList.remove('lx-bump'); void badge.offsetWidth; badge.classList.add('lx-bump'); }
  setTimeout(() => { el.classList.remove('lx-flash'); badge && badge.classList.remove('lx-bump'); }, 2200);
}
function publishMoment({ kind, id, name, tag, el }) {
  syncMotion();
  if (!motionOn()) return Promise.resolve();
  const box = $id('lxMoment');
  const sparks = Array.from({ length: 10 }, (_, i) => `<i style="--a:${i * 36}deg;--d:${(i % 3) * 40}ms"></i>`).join('');
  box.innerHTML = `
    <div class="lx-mo__card">
      <span class="lx-mo__seal">${sparks}<svg viewBox="0 0 64 64" width="64" height="64"><circle class="ring" cx="32" cy="32" r="27"/><path class="tick" d="M20 33.5l8 8 16-18"/></svg></span>
      <span class="lx-mo__t"><b class="cq-body1-med">Published</b><span class="cq-body2-reg">${esc(name || nameOf(kind, id))} <span class="lx-mo__tag">${esc(tag || latest(kind, id).tag)}</span></span></span>
    </div>`;
  box.classList.remove('is-out');
  box.classList.add('is-on');
  if (el) el.scrollIntoView({ block: 'nearest', behavior: REDUCED ? 'auto' : 'smooth' });
  setTimeout(() => flash(el), REDUCED ? 0 : 420);
  return wait(1500).then(() => { box.classList.add('is-out'); return wait(320); })
    .then(() => { box.classList.remove('is-on', 'is-out'); box.innerHTML = ''; });
}
/* "the platform noticed": who uses it, counted in, then the question */
let noticeTok = 0;
function closeNotice() {
  const el = $id('lxNotice');
  noticeTok++;
  if (!el.classList.contains('is-on')) return;
  el.classList.add('is-out');
  setTimeout(() => { el.classList.remove('is-on', 'is-out'); }, REDUCED ? 0 : 260);
}
function notice(kind, id, o = {}) {
  const t = buildTree(kind, id);
  if (!t.order.length) return false;
  if (!motionOn()) { o.onReview && o.onReview(); return true; }
  const tok = ++noticeTok, el = $id('lxNotice'), name = nameOf(kind, id), tag = latest(kind, id).tag;
  const direct = t.order.filter(n => n.depth === 0), deeper = t.order.filter(n => n.depth > 0);
  const counts = ORDER.map(k => ({ k, n: t.order.filter(n => n.kind === k).length })).filter(c => c.n);
  const phrase = list => { const c = ORDER.map(k => [k, list.filter(n => n.kind === k).length]).filter(x => x[1]).map(([k, n]) => plural(k, n)); return c.length > 1 ? c.slice(0, -1).join(', ') + ' and ' + c[c.length - 1] : c[0]; };
  el.innerHTML = `
    <div class="lx-no__head">
      <span class="lx-no__ic"><svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 1.6l1.4 3.7 3.7 1.4-3.7 1.4L8 11.8 6.6 8.1 2.9 6.7l3.7-1.4L8 1.6Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg></span>
      <b class="cq-body2-med" id="lxNoTitle">Checking where ${esc(name)} is used…</b>
      <button class="cq-icon-btn lx-no__x" id="lxNoX" aria-label="Dismiss"><svg width="14" height="14"><use href="#ag-i-x"/></svg></button>
    </div>
    <div class="lx-no__scan"><i></i></div>
    <div class="lx-no__chips">${counts.map((c, i) => `<span class="lx-no__chip" style="--i:${i}">${ICON[c.k]}<b data-to="${c.n}">0</b>${LABEL[c.k].toLowerCase()}${c.n === 1 ? '' : 's'}</span>`).join('')}</div>
    <div class="lx-no__body" id="lxNoBody"></div>`;
  el.classList.remove('is-out', 'is-done');
  el.classList.add('is-on');
  const keep = () => { logEvent({ type: 'later', kind, id, n: t.order.filter(n => n.depth === 0).length }); pulseBell(); toast('Saved to Version updates. Open it anytime from your profile menu.'); };
  $id('lxNoX').onclick = () => { closeNotice(); keep(); o.onLater && o.onLater(); };
  /* count each kind in, one after another */
  el.querySelectorAll('.lx-no__chip b').forEach((b, i) => {
    const to = +b.dataset.to;
    setTimeout(() => {
      if (tok !== noticeTok) return;
      b.parentElement.classList.add('is-in');
      let n = 0; const step = () => { if (tok !== noticeTok) return; n++; b.textContent = n; if (n < to) setTimeout(step, REDUCED ? 0 : Math.max(40, 260 / to)); };
      step();
    }, REDUCED ? 0 : 450 + i * 320);
  });
  wait(1200 + counts.length * 320).then(() => {
    if (tok !== noticeTok) return;
    el.classList.add('is-done');
    $id('lxNoTitle').textContent = `${name} has a newer version`;
    $id('lxNoBody').innerHTML = `
      <p class="cq-body2-reg"><b>${esc(tag)}</b> is published. ${phrase(direct)} ${direct.length > 1 ? 'still use' : 'still uses'} an earlier version${deeper.length ? `, and ${phrase(deeper)} ${deeper.length > 1 ? 'depend' : 'depends'} on ${direct.length > 1 ? 'them' : 'it'}` : ''}. Do you want to update them as well?</p>
      <div class="lx-no__acts"><button class="cq-btn cq-btn--tonal2 cq-btn--sm" id="lxNoLater">Not now</button><button class="cq-btn cq-btn--primary cq-btn--sm" id="lxNoGo">Review updates</button></div>`;
    $id('lxNoGo').onclick = () => { closeNotice(); setTimeout(() => o.onReview && o.onReview(), REDUCED ? 0 : 200); };
    $id('lxNoLater').onclick = () => { closeNotice(); keep(); o.onLater && o.onLater(); };
  });
  return true;
}

/* ══════════════════════════════════════════════════════════════
   THE CHAIN — one modal, one step per level of what uses what
   ══════════════════════════════════════════════════════════════ */
let cas = null;   /* { root, levels: [{ sources, rows, done, q }], i, layer, parent, skip } */
const C = name => $id((cas && cas.layer ? 'lxCas2' : 'lxCas') + name);
function behindRows(sources) {
  const map = new Map();
  sources.forEach(s => dependents(s.kind, s.id).filter(d => d.usesV < s.v).forEach(d => {
    const k = K(d.kind, d.id);
    if (!map.has(k)) map.set(k, { kind: d.kind, id: d.id, from: [] });
    map.get(k).from.push({ kind: s.kind, id: s.id, was: d.usesV, to: s.v });
  }));
  return [...map.values()].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
}
function cascade(kind, id, opts = {}) {
  const l = latest(kind, id);
  const rows = behindRows([{ kind, id, v: l.v }]);
  if (!rows.length) {
    if (!opts.quiet) toast(dependents(kind, id).length ? `Everything that uses ${nameOf(kind, id)} is already on ${l.tag}.` : `Nothing uses ${nameOf(kind, id)} yet.`);
    return false;
  }
  const parent = opts.child ? cas : null;
  cas = { root: { kind, id, v: l.v, published: !!opts.published }, levels: [{ sources: [{ kind, id, v: l.v }], rows, done: {}, q: {} }], i: 0,
    onClose: opts.onClose, layer: parent ? 1 : 0, parent, skip: new Set() };
  if (treeFlow(flow()) && !parent) cas.easy = buildTree(kind, id, flow());
  C('Logo').innerHTML = logoOf(kind, id);
  C('Title').textContent = kind === 'agent' ? `Update automations using ${nameOf(kind, id)} ${l.tag}` : `Update where ${nameOf(kind, id)} is used`;
  renderCas();
  enter();
  C('Scrim').classList.add('is-open');
  C('Scrim').setAttribute('aria-hidden', 'false');
  return true;
}
const kindsLabel = kinds => {
  const names = kinds.map(k => LABEL[k].toLowerCase() + 's');
  const s = names.length > 1 ? names.slice(0, -1).join(', ') + ' & ' + names[names.length - 1] : names[0];
  return s.charAt(0).toUpperCase() + s.slice(1);
};
const levelKinds = lv => ORDER.filter(k => lv.rows.some(r => r.kind === k));
function futureKinds(kinds) {
  const out = [];
  let cur = kinds;
  for (let n = 0; n < 4; n++) {
    const nx = ORDER.filter(k => cur.some(c => NEXT[c].includes(k)));
    if (!nx.length) break;
    out.push(nx); cur = nx;
  }
  return out;
}
/* DS Navigation/Form state: Done / Current / Todo */
const FORM_STATE = st => st === 'done'
  ? '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="var(--green-600, #009951)"/><path d="M8.5 12.5l2 2 5-5" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  : `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="${st === 'current' ? 'var(--text-coloured-blue)' : 'var(--strokes-icon-default)'}" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="0.5 2.9"/></svg>`;
function renderStepper() {
  const lv = cas.levels[cas.i];
  const chips = [`<span class="lx-step is-done" role="listitem">${FORM_STATE('done')}${esc(nameOf(cas.root.kind, cas.root.id))} ${esc(tagOf(cas.root.kind, cas.root.id, cas.root.v))}</span>`];
  cas.levels.forEach((l, i) => chips.push(`<span class="lx-step${i === cas.i ? ' is-on' : ' is-done'}" role="listitem"${i === cas.i ? ' aria-current="step"' : ''}>${FORM_STATE(i < cas.i ? 'done' : 'current')}${esc(kindsLabel(levelKinds(l)))}</span>`));
  futureKinds(levelKinds(lv)).forEach(ks => chips.push(`<span class="lx-step is-todo" role="listitem">${FORM_STATE('todo')}${esc(kindsLabel(ks))}</span>`));
  return `<div class="lx-stepper" role="list" aria-label="Steps">${chips.join('')}</div>`;
}
const rowLatest = r => latest(r.kind, r.id);
const isDone = (lv, r) => lv.done[K(r.kind, r.id)] != null;
function usesLine(r) {
  return r.from.map(f => `${esc(nameOf(f.kind, f.id))} <span class="lx-mono">${esc(tagOf(f.kind, f.id, f.was))}</span>`).join(' · ');
}
function enter() { syncMotion(); if (!motionOn()) return; const b = C('Body'); b.classList.add('lx-enter'); setTimeout(() => b.classList.remove('lx-enter'), 900); }
function renderCas() {
  C('Scrim').querySelector('.lx-cas').classList.toggle('is-ez', !!cas.easy);
  if (cas.easy) return renderEasy();
  const lv = cas.levels[cas.i], rows = lv.rows;
  const counts = ORDER.filter(k => rows.some(r => r.kind === k)).map(k => plural(k, rows.filter(r => r.kind === k).length));
  const usedBy = counts.length > 1 ? counts.slice(0, -1).join(', ') + ' and ' + counts[counts.length - 1] : counts[0];
  const many = rows.length > 1;
  const src = cas.i === 0
    ? `${cas.root.published ? `<b>${esc(nameOf(cas.root.kind, cas.root.id))} ${esc(tagOf(cas.root.kind, cas.root.id, cas.root.v))} is published.</b> ` : ''}${usedBy} ${many ? 'are' : 'is'} already using a previous version. You can update ${many ? 'them' : 'it'} too. This step is optional.`
    : `<b>You updated ${lv.sources.filter(s => rows.some(r => r.from.some(f => f.kind === s.kind && f.id === s.id))).map(s => esc(nameOf(s.kind, s.id))).join(', ')}.</b> ${usedBy} ${many ? 'use' : 'uses'} a previous version. You can update ${many ? 'them' : 'it'} too. This step is optional.`;
  const kinds = levelKinds(lv).map(k => LABEL[k].toLowerCase());
  const body = `
    <p class="cq-body2-reg">${src}</p>
    <div class="vx-warn vx-warn--line" role="note">${WARN}<div class="cq-body2-reg">Updating ${kinds.length > 1 ? 'any of these' : 'a' + (/^[aeiou]/.test(kinds[0]) ? 'n ' : ' ') + kinds[0]} creates a new version of it too.</div></div>
    ${levelKinds(lv).map(k => card(lv, k)).join('')}`;
  C('Body').innerHTML = body;
  const doneN = rows.filter(r => isDone(lv, r)).length;
  C('Summary').textContent = `${doneN} of ${rows.length} updated`;
  const nxt = nextRows();
  const p = C('Next');
  p.textContent = nxt.length ? `Next: ${kindsLabel(ORDER.filter(k => nxt.some(r => r.kind === k))).toLowerCase()} (${nxt.length})` : 'Done';
}
function card(lv, kind) {
  const list = lv.rows.filter(r => r.kind === kind);
  const quick = flow() === 'quick';
  return `<section class="vx-card" style="--i:${ORDER.indexOf(kind)}" aria-label="${LABEL[kind]}s">
    <div class="vx-card__title cq-body2-med">${ICON[kind]}${LABEL[kind]}s <span class="n">${list.length}</span></div>
    ${list.map(r => quick ? quickRow(lv, r) : fullRow(lv, r)).join('')}
  </section>`;
}
const doneChip = tag => `<span class="vx-done cq-caption-med">${OKDOT}Updated · ${esc(tag)}</span>`;
function rowText(r) {
  const l = rowLatest(r), lv = cas.levels[cas.i], scan = lv.scanning === K(r.kind, r.id);
  return `<span class="t"><b class="cq-body2-med">${esc(l.cfg.name)} <span class="vx-rowtag">${esc(l.tag)}</span></b><span class="cq-caption-reg${scan ? ' lx-shim' : ''}">${scan ? 'Checking which automations use it…' : 'Uses ' + usesLine(r)}</span></span>`;
}
function fullRow(lv, r) {
  const e = ent(r.kind, r.id), k = K(r.kind, r.id);
  const act = isDone(lv, r) ? doneChip(tagOf(r.kind, r.id, lv.done[k]))
    : e.draft && e.draft.lxLevel === cas.i ? `<span class="vx-rowact"><span class="cq-caption-reg vx-hint">Draft saved</span><button class="cq-btn cq-btn--tonal cq-btn--sm" data-lxupd="${k}">Continue draft</button></span>`
    : `<button class="cq-btn cq-btn--tonal cq-btn--sm" data-lxupd="${k}">Update</button>`;
  return `<div class="vx-crow vx-crow--act${lv.just === k ? ' lx-just' : ''}">${rowText(r)}${act}</div>`;
}
const qs = (lv, k) => (lv.q[k] = lv.q[k] || { on: false, tag: '', test: 'idle' });
function quickRow(lv, r) {
  const k = K(r.kind, r.id);
  if (isDone(lv, r)) return `<div class="vx-crow vx-crow--act${lv.just === k ? ' lx-just' : ''}">${rowText(r)}${doneChip(tagOf(r.kind, r.id, lv.done[k]))}</div>`;
  const s = qs(lv, k), err = tagTaken(r.kind, r.id, s.tag) ? `${s.tag.trim()} is already used by ${nameOf(r.kind, r.id)}` : '';
  const noTag = !s.tag.trim() || !!err;
  const btn = s.test === 'publishing' ? `<button class="cq-btn cq-btn--primary vx-qbtn" disabled><span class="lx-bspin"></span></button>`
    : s.test === 'ok'
    ? `<button class="cq-btn cq-btn--primary vx-qbtn" data-lxqpub="${k}"${noTag ? ' disabled' : ''}>Publish</button>`
    : `<button class="cq-btn cq-btn--tonal vx-qbtn" data-lxqtest="${k}"${noTag || s.test === 'running' ? ' disabled' : ''}>${s.test === 'running' ? '<span class="vx-spin"></span>' : 'Test'}</button>`;
  const msg = err ? `<span class="cq-caption-reg vx-err" role="alert">${esc(err)}</span>`
    : s.test === 'ok' ? `<span class="cq-caption-reg vx-qstat is-ok">${OKDOT}Test passed. Publish to save it as ${esc(s.tag.trim())}.</span>`
    : `<span class="cq-caption-reg vx-hint">Saved as a new version of ${esc(nameOf(r.kind, r.id))}</span>`;
  return `<div class="vx-crow vx-qrow${s.on ? ' is-on' : ''}">
    ${rowText(r)}
    <label class="vx-check cq-body2-reg${s.on ? ' is-checked' : ''}">
      <input type="checkbox" data-lxqon="${k}"${s.on ? ' checked' : ''} aria-label="Update ${esc(nameOf(r.kind, r.id))}" />
      <span class="cq-checkbox${s.on ? ' is-checked' : ''}">${CHK}</span>
    </label>
    ${s.on ? `<div class="vx-qedit cq-field">
      <label class="cq-field__label cq-caption-med" for="lxq_${r.id}">Version tag<span class="vx-req">*</span></label>
      <div class="vx-qline"><div class="cq-control vx-tagctl">${TAG_IC}<input id="lxq_${r.id}" data-lxqtag="${k}" type="text" value="${esc(s.tag)}" placeholder="e.g. ${nextTag(r.kind, r.id)}" /></div>${btn}</div>
      ${msg}</div>` : ''}
  </div>`;
}
/* the pins a row should move to, from this level's sources */
const pinsFor = r => Object.fromEntries(r.from.map(f => [K(f.kind, f.id), f.to]));
function markDone(r, v) {
  const lv = cas.levels[cas.i];
  const key = K(r.kind, r.id), token = cas;
  lv.done[key] = v;
  lv.just = key;
  const child = r.kind === 'agent' && !cas.layer && behindRows([{ kind: 'agent', id: r.id, v }]).length;
  if (child && motionOn()) lv.scanning = key;
  renderCas();
  setTimeout(() => { if (lv.just === key) lv.just = null; }, 1500);
  if (child && !motionOn()) setTimeout(() => { if (cas === token) cascade('agent', r.id, { published: true, child: true }); }, 250);
  else if (child) wait(1300).then(() => { if (cas !== token) return; lv.scanning = null; renderCas(); cascade('agent', r.id, { published: true, child: true }); });
}
function nextRows() {
  const lv = cas.levels[cas.i];
  const sources = lv.rows.filter(r => isDone(lv, r)).map(r => ({ kind: r.kind, id: r.id, v: lv.done[K(r.kind, r.id)] }));
  return sources.length ? behindRows(sources).filter(r => !cas.skip.has(K(r.kind, r.id))) : [];
}
function closeCas(silent) {
  setTimeout(refreshUpdates, 0);
  if (cas && cas.parent) {
    const child = cas, cb = child.onClose;
    C('Scrim').classList.remove('is-open');
    C('Scrim').setAttribute('aria-hidden', 'true');
    cas = child.parent;
    child.levels[0].rows.forEach(r => cas.skip.add(K(r.kind, r.id)));
    renderCas();
    cb && cb();
    return;
  }
  const done = cas ? cas.levels.reduce((n, l) => n + Object.keys(l.done).length, 0) : 0;
  const cb = cas && cas.onClose;
  cas = null;
  $id('lxCasLater').hidden = false; $id('lxCasLater').disabled = false; $id('lxCasNext').disabled = false;
  $id('lxCasScrim').classList.remove('is-open');
  $id('lxCasScrim').setAttribute('aria-hidden', 'true');
  if (!silent && done) toast(`Published ${done} new version${done > 1 ? 's' : ''} along the chain.`);
  cb && cb();
}
['lxCas', 'lxCas2'].forEach(P => {
$id(P + 'Next').addEventListener('click', () => {
  if (!cas) return;
  if (cas.easy) return cas.easy.ran ? closeCas() : runEasy();
  const nx = nextRows();
  if (!nx.length) return closeCas();
  const lv = cas.levels[cas.i];
  cas.levels = cas.levels.slice(0, cas.i + 1);
  cas.levels.push({ sources: lv.rows.filter(r => isDone(lv, r)).map(r => ({ kind: r.kind, id: r.id, v: lv.done[K(r.kind, r.id)] })), rows: nx, done: {}, q: {} });
  cas.i++;
  renderCas();
  enter();
  C('Body').scrollTop = 0;
});
$id(P + 'Later').addEventListener('click', () => {
  if (!cas) return;
  let left = 0;
  try { const lv = cas.levels[cas.i]; left = lv.rows.filter(r => !isDone(lv, r)).length; } catch (err) { /* one-click list */ }
  const root = cas.root;
  closeCas(true);
  if (left && root) { logEvent({ type: 'later', kind: root.kind, id: root.id, n: left }); pulseBell(); }
  toast(left ? `${left} ${left > 1 ? 'items stay' : 'item stays'} on the previous version. Review ${left > 1 ? 'them' : 'it'} anytime from Version updates in your profile menu.` : 'All set.');
});
$id(P + 'Close').addEventListener('click', () => closeCas());
});
const rowByK = k => cas && cas.levels[cas.i].rows.find(r => K(r.kind, r.id) === k);
['lxCasBody', 'lxCas2Body'].forEach(B => {
$id(B).addEventListener('click', e => {
  const u = e.target.closest('[data-lxupd]');
  if (u) {
    const r = rowByK(u.dataset.lxupd); if (!r) return;
    openUpdate(r.kind, r.id, { pins: pinsFor(r), level: cas.i, onPublish: v => markDone(r, v), onDraft: () => renderCas() });
    return;
  }
  const t = e.target.closest('[data-lxqtest]');
  if (t && !t.disabled) {
    const lv = cas.levels[cas.i], s = qs(lv, t.dataset.lxqtest);
    s.test = 'running'; renderCas();
    const token = cas;
    setTimeout(() => { if (cas !== token) return; s.test = 'ok'; renderCas(); }, 900);
    return;
  }
  const p = e.target.closest('[data-lxqpub]');
  if (p && !p.disabled) {
    const r = rowByK(p.dataset.lxqpub), lv = cas.levels[cas.i], s = qs(lv, p.dataset.lxqpub), token = cas;
    if (motionOn()) { s.test = 'publishing'; renderCas(); }
    (motionOn() ? wait(750) : Promise.resolve()).then(() => {
      if (cas !== token) return;
      const cfg = clone(rowLatest(r).cfg);
      Object.assign(cfg.pins, pinsFor(r));
      const v = publishVersion(r.kind, r.id, s.tag.trim(), cfg, 'Moved to ' + r.from.map(f => nameOf(f.kind, f.id) + ' ' + tagOf(f.kind, f.id, f.to)).join(', '));
      markDone(r, v);
      toast(`Published ${nameOf(r.kind, r.id)} ${s.tag.trim()}.`);
    });
  }
});
$id(B).addEventListener('change', e => {
  const c = e.target.closest('[data-lxqon]'); if (!c) return;
  const lv = cas.levels[cas.i], s = qs(lv, c.dataset.lxqon), r = rowByK(c.dataset.lxqon);
  s.on = c.checked;
  if (s.on && !s.tag) s.tag = nextTag(r.kind, r.id);
  renderCas();
  if (s.on) { const i = C('Body').querySelector(`[data-lxqtag="${c.dataset.lxqon}"]`); i && (i.focus(), i.select()); }
});
$id(B).addEventListener('input', e => {
  const t = e.target.closest('[data-lxqtag]'); if (!t) return;
  const lv = cas.levels[cas.i], s = qs(lv, t.dataset.lxqtag);
  s.tag = t.value; s.test = 'idle';
  const pos = t.selectionStart, key = t.dataset.lxqtag;
  renderCas();
  const n = C('Body').querySelector(`[data-lxqtag="${key}"]`); n && (n.focus(), n.setSelectionRange(pos, pos));
});
});


/* ══════════════════════════════════════════════════════════════
   VERSION 3 · ONE-CLICK UPDATE
   Everything downstream of what you published, as one tree, all ticked.
   Each row carries its version tag (next number by default, or one tag
   for all) and its test. Tests reuse the input saved from the item's last
   test; an item whose test needs values asks for them inline. One button
   runs the tests, then publishes once every ticked item has passed.
   ══════════════════════════════════════════════════════════════ */
/* test cases saved with each item's current version */
const SAVED = {
  'tool:TL-07': { document: 'Q3 board pack — 12 pages, revenue up 12%, two new enterprise logos, churn flat at 2.1%.' },
  'tool:TL-08': { ticket: 'Customer can’t export invoices since Tuesday; blocking month-end close.' },
  'tool:TL-04': { question: 'Total revenue by region for last quarter' },
  'tool:TL-11': { message: 'Release 4.12 is live: faster exports and a new audit log.' },
  'agent:AG-101': { message: 'What did we launch in October, and how was it covered?' },
  'agent:AG-103': { message: 'A customer asks why their refund is still pending after 10 days.' },
  'agent:AG-104': { message: 'Summarise last night’s pipeline runs for #ops.' },
  'agent:AG-102': { message: 'Which region grew fastest last quarter?' },
  'automation:AU-1': { trigger: 'Scheduled run · Monday 09:00 · 6 new briefs in Campaigns/' },
  'automation:AU-3': { trigger: 'New ticket SUP-2214 · priority unset · from enterprise customer' },
  'automation:AU-5': { trigger: 'Pipeline event · deploy-prod succeeded · 3 services' },
  'assistant:AS-1': { question: 'Draft three subject lines for the November launch email.' },
  'assistant:AS-2': { question: 'How do I reset a customer’s SSO settings?' },
};
const hashK = k => [...k].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
function ezFields(n) {
  const c = latest(n.kind, n.id).cfg;
  if (n.kind === 'tool') {
    if (c.ttype === 'prompt') {
      const vars = [...new Set((String(c.prompt || '').match(/\{(\w+)\}/g) || []).map(v => v.slice(1, -1)))];
      return (vars.length ? vars : ['input_text']).map(v => ({ k: v, label: v.replace(/_/g, ' '), area: /document|email|ticket|table|text/.test(v) }));
    }
    if (c.ttype === 'nl2sql') return [{ k: 'question', label: 'Question to turn into SQL' }];
    if (/slack/.test(c.name)) return [{ k: 'message', label: 'Message to post' }];
    return [{ k: 'query', label: 'Search query' }];
  }
  if (n.kind === 'agent') return [{ k: 'message', label: 'Test message', area: true }];
  if (n.kind === 'assistant') return [{ k: 'question', label: 'Sample question', area: true }];
  return [{ k: 'trigger', label: 'Trigger input', area: true, ph: 'An event, file or payload to start the run with' }];
}
function ezSaved(n) {
  if (SAVED[n.key]) return SAVED[n.key];
  if (hashK(n.key) % 3 === 0) return null;      /* about a third have no saved test yet */
  const name = latest(n.kind, n.id).cfg.name;
  const v = { tool: 'Sample input from the last test of ' + name, agent: 'What changed this week that the team should know about?', assistant: 'What can you help me with today?', automation: 'Last successful run’s trigger, replayed' }[n.kind];
  return Object.fromEntries(ezFields(n).map(f => [f.k, v]));
}
function ezOutput(n) {
  const c = latest(n.kind, n.id).cfg;
  const uses = n.parents.map(p => { const x = splitK(p); return nameOf(x.kind, x.id); }).join(', ');
  if (n.kind === 'tool') return `200 OK in 0.8s · used ${uses}\nReturned a ${c.ttype === 'nl2sql' ? '4-row result' : 'response'} that matches the expected format`;
  if (n.kind === 'agent') return `Ran 3 steps in 4.1s using ${uses}\nAnswer: a short summary with a source for every claim`;
  if (n.kind === 'assistant') return `Answered in 1.2s using ${uses}\nThe reply follows the assistant’s instructions`;
  return `All steps completed in 6.2s using ${uses}\nNo errors · output delivered`;
}
function buildTree(kind, id, mode = 'easy') {
  const rootK = K(kind, id), rootV = latest(kind, id).v;
  const nodes = new Map(), order = [];
  const q = [{ kind, id, key: rootK, depth: -1 }];
  while (q.length) {
    const n = q.shift();
    dependents(n.kind, n.id).filter(d => n.key !== rootK || d.usesV < rootV).forEach(d => {
      const k = K(d.kind, d.id);
      if (nodes.has(k)) { if (!nodes.get(k).parents.includes(n.key)) nodes.get(k).parents.push(n.key); return; }
      const node = { kind: d.kind, id: d.id, key: k, parents: [n.key], depth: n.depth + 1, on: true, state: 'idle', test: 'idle', open: false, tag: null, inputs: {} };
      nodes.set(k, node); order.push(node); q.push(node);
    });
  }
  order.forEach(n => { const s = ezSaved(n); n.saved = !!s; n.inputs = s ? { ...s } : {}; });
  /* Version 4: only what uses the new version directly gets a draft now;
     what depends on those comes up once they're published */
  return { rootK, rootV, nodes, order, ran: false, running: false, tagMode: 'next', sameTag: '', mode };
}
const ezParentOn = (t, n) => n.parents.some(p => p === t.rootK || (t.nodes.get(p) && t.nodes.get(p).on));
function ezSet(t, n, on) {
  if (n.later) return;
  n.on = on;
  if (!on) n.open = false;
  if (on) { if (!ezParentOn(t, n)) ezSet(t, t.nodes.get(n.parents[0]), true); return; }
  t.order.filter(c => c.on && c.parents.includes(n.key) && !ezParentOn(t, c)).forEach(c => ezSet(t, c, false));
}
const ezTag = (t, n) => n.tag != null ? n.tag : t.tagMode === 'same' ? t.sameTag : 'v' + (latest(n.kind, n.id).v + 1);
const ezTagErr = (t, n) => { const g = ezTag(t, n).trim(); return !g ? 'Add a tag' : tagTaken(n.kind, n.id, g) ? `${g} is already used` : ''; };
const ezFilled = n => ezFields(n).every(f => String(n.inputs[f.k] || '').trim());
function ezTestChip(n) {
  if (n.test === 'running') return `<span class="lx-ez__chip is-run"><span class="vx-spin"></span>Testing…</span>`;
  if (n.test === 'pass') return `<button class="lx-ez__chip is-ok${n.pop ? ' lx-pop' : ''}" data-ezopen="${n.key}">${OKDOT}Passed</button>`;
  if (!ezFilled(n)) return `<button class="lx-ez__chip is-need" data-ezopen="${n.key}">Needs test input</button>`;
  return `<button class="lx-ez__chip" data-ezopen="${n.key}" title="${n.saved ? 'Uses the same input as the last test. Click to see or change it.' : 'Click to see the test input'}">${n.saved ? 'Test input ready' : 'Ready to test'}</button>`;
}
const DRAFT_IC = '<svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M3 13h3l7-7-3-3-7 7v3Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
function tpChip(n) {
  if (n.test === 'pass') return `<button class="lx-ez__chip is-ok${n.pop ? ' lx-pop' : ''}" data-tpopen="${n.key}" title="Open the test panel again">${OKDOT}Passed</button>`;
  return `<button class="cq-btn cq-btn--tonal cq-btn--sm lx-ez__testbtn" data-tpopen="${n.key}">Test</button>`;
}
/* what a row is on now, and the version of each thing it uses */
const usesNow = n => n.parents.map(p => { const x = splitK(p), v = latest(n.kind, n.id).cfg.pins[p]; return `${esc(nameOf(x.kind, x.id))} ${esc(tagOf(x.kind, x.id, v))}`; });
/* what a draft will use: the new version of the root, and the drafts above it */
const draftUses = (t, n) => n.parents.map(p => {
  const x = splitK(p);
  if (p === t.rootK) return `${esc(nameOf(x.kind, x.id))} ${esc(tagOf(x.kind, x.id, t.rootV))}`;
  const pn = t.nodes.get(p);
  return pn.on ? `${esc(nameOf(x.kind, x.id))} ${esc(ezTag(t, pn).trim())} (draft)` : `${esc(nameOf(x.kind, x.id))} ${esc(tagOf(x.kind, x.id, latest(n.kind, n.id).cfg.pins[p]))}`;
});
function ezRowDraft(t, n) {
  const l = latest(n.kind, n.id), parents = n.parents.map(p => { const x = splitK(p); return esc(nameOf(x.kind, x.id)); });
  const lock = t.ran || t.running, err = n.on && !t.ran ? ezTagErr(t, n) : '';
  let end;
  if (n.later) end = `<span class="lx-ez__st cq-caption-reg">Comes up after ${parents.join(', ')} ${parents.length > 1 ? 'are' : 'is'} published</span>`;
  else if (n.state === 'drafted') end = `<span class="lx-ez__end"><span class="lx-ez__saved cq-caption-med${n.pop2 ? ' lx-pop' : ''}">${DRAFT_IC}Draft ${esc(n.dtag)} saved</span>${t.running ? '' : `<button class="cq-btn cq-btn--tonal cq-btn--sm" data-ezgo="${n.key}">Open in ${PAGE_LABEL[n.kind]}</button>`}</span>`;
  else if (n.state === 'saving') end = `<span class="lx-ez__chip is-run"><span class="vx-spin"></span>Saving draft…</span>`;
  else if (t.ran || !n.on) end = `<span class="lx-ez__st cq-caption-reg">Stays on ${esc(l.tag)}</span>`;
  else end = `<span class="lx-ez__tagcol"><span class="lx-ez__cap cq-caption-reg">Draft version tag</span><span class="lx-ez__tag${err ? ' is-bad' : ''}" title="${esc(err)}"><span class="lx-mono">${esc(l.tag)} →</span><input data-eztag="${n.key}" value="${esc(ezTag(t, n))}" aria-label="Draft version tag for ${esc(l.cfg.name)}"${lock ? ' disabled' : ''}></span></span>`;
  const cb = n.later ? '<span class="lx-ez__cb lx-ez__cb--none"></span>' : `<label class="vx-check lx-ez__cb${n.on ? ' is-checked' : ''}"><input type="checkbox" data-ez="${n.key}"${n.on ? ' checked' : ''}${lock ? ' disabled' : ''} aria-label="Save a draft of ${esc(l.cfg.name)}">
      <span class="cq-checkbox${n.on ? ' is-checked' : ''}">${CHK}</span></label>`;
  return `<div class="lx-ez__row${n.pop2 ? ' lx-just' : ''}${n.on ? '' : ' is-off'}${n.later ? ' is-later' : ''}" style="--d:${n.depth};--i:${t.order.indexOf(n)}">
    ${cb}${logoOf(n.kind, n.id)}
    <span class="lx-ez__t"><b class="cq-body2-med">${esc(l.cfg.name)}</b><span class="cq-caption-reg">${LABEL[n.kind]} ${esc(l.tag)} · ${n.on && !t.ran ? `draft will use ${draftUses(t, n).join(', ')}` : `uses ${usesNow(n).join(', ')}`}</span></span>
    ${end}
  </div>`;
}
/* a row can be tested once everything it uses in this list is published */
const ezReady = (t, n) => n.parents.every(p => p === t.rootK || !t.nodes.get(p).on || t.nodes.get(p).state === 'done');
const ezWaitsFor = (t, n) => n.parents.filter(p => p !== t.rootK && t.nodes.get(p).on && t.nodes.get(p).state !== 'done').map(p => { const x = splitK(p); return nameOf(x.kind, x.id); });
function ezRowPanel(t, n) {
  const l = latest(n.kind, n.id), lock = t.running, err = n.on && n.state !== 'done' ? ezTagErr(t, n) : '';
  const ready = ezReady(t, n), waits = ezWaitsFor(t, n), open = ready && n.state !== 'done';
  let end;
  if (n.state === 'done') end = `<span class="vx-done cq-caption-med${n.pop2 ? ' lx-pop' : ''}">${OKDOT}Published ${esc(tagOf(n.kind, n.id, n.newV))}</span>`;
  else if (!n.on) end = `<span class="lx-ez__st cq-caption-reg">Stays on ${esc(l.tag)}</span>`;
  else if (!ready) end = `<span class="lx-ez__st cq-caption-reg">After ${esc(waits.join(', '))} ${waits.length > 1 ? 'are' : 'is'} published</span>`;
  else end = `<span class="lx-ez__end"><span class="lx-ez__tagcol"><span class="lx-ez__cap cq-caption-reg">New version tag</span><span class="lx-ez__tag${err ? ' is-bad' : ''}" title="${esc(err)}"><span class="lx-mono">${esc(l.tag)} →</span><input data-eztag="${n.key}" value="${esc(ezTag(t, n))}" aria-label="New version tag for ${esc(l.cfg.name)}"${lock ? ' disabled' : ''}></span></span>
      <span class="lx-ez__acts"><button class="cq-btn cq-btn--primary cq-btn--sm lx-ez__act" data-ezupd="${n.key}"${lock || err ? ' disabled' : ''} title="Open it in its editor to test and publish">Update</button></span></span>`;
  const cb = open
    ? `<label class="vx-check lx-ez__cb${n.on ? ' is-checked' : ''}"><input type="checkbox" data-ez="${n.key}"${n.on ? ' checked' : ''}${lock ? ' disabled' : ''} aria-label="Update ${esc(l.cfg.name)}"><span class="cq-checkbox${n.on ? ' is-checked' : ''}">${CHK}</span></label>`
    : '<span class="lx-ez__cb lx-ez__cb--none"></span>';
  return `<div class="lx-ez__row${n.pop2 ? ' lx-just' : ''}${n.on ? '' : ' is-off'}${n.on && !ready && n.state !== 'done' ? ' is-wait' : ''}" style="--d:${n.depth};--i:${t.order.indexOf(n)}">
    ${cb}${logoOf(n.kind, n.id)}
    <span class="lx-ez__t"><b class="cq-body2-med">${esc(l.cfg.name)}</b><span class="cq-caption-reg">${LABEL[n.kind]} ${esc(l.tag)} · uses ${usesNow(n).join(', ')}</span></span>
    ${end}
  </div>`;
}
/* rows that can't be updated yet follow what they use: on while any of it is being updated */
function ezPanelSync(t) {
  t.order.forEach(n => { if (n.state !== 'done' && !ezReady(t, n)) n.on = n.parents.some(p => p === t.rootK || t.nodes.get(p).on); });
}
/* open a row in its own editor (the agent builder for agents), with the new versions it should use */
function ezPanelEdit(t, n) {
  const pins = {};
  n.parents.forEach(p => { if (p === t.rootK) pins[p] = t.rootV; else if (t.nodes.get(p).newV) pins[p] = t.nodes.get(p).newV; });
  const token = cas;
  openUpdate(n.kind, n.id, { pins, tag: ezTag(t, n).trim(), level: 0,
    onPublish: v => {
      if (cas !== token) return;
      n.newV = v; n.state = 'done'; n.pop2 = true; n.test = 'pass';
      const on = t.order.filter(x => x.on);
      ezPanelSync(t);
      if (on.every(x => x.state === 'done')) t.ran = true;
      renderEasy();
      const unlocked = t.order.filter(x => x.on && x.state !== 'done' && ezReady(t, x) && x.parents.includes(n.key));
      if (unlocked.length) setTimeout(() => toast(`${unlocked.map(x => latest(x.kind, x.id).cfg.name).slice(0, 3).join(', ')} can be updated now.`), 600);
    },
    onDraft: () => renderEasy() });
}
/* publish rows that passed, one after another; what uses them unlocks */
function ezPanelPublish(t, list) {
  const token = cas;
  list = list.filter(n => n.on && n.test === 'pass' && n.state === 'idle' && ezReady(t, n) && !ezTagErr(t, n));
  if (!list.length) return;
  t.running = true; t.total = list.length; t.step = 0;
  const next = () => {
    if (cas !== token) return;
    const n = list.find(x => x.state === 'idle');
    if (!n) {
      t.running = false;
      const on = t.order.filter(x => x.on);
      if (on.every(x => x.state === 'done')) { t.ran = true; renderEasy(); return toast(`Published ${on.length} new version${on.length > 1 ? 's' : ''}.`); }
      renderEasy();
      const unlocked = on.filter(x => x.state === 'idle' && x.test !== 'pass' && ezReady(t, x));
      return toast(`Published ${list.map(x => latest(x.kind, x.id).cfg.name).join(', ')}.${unlocked.length ? ` ${unlocked.map(x => latest(x.kind, x.id).cfg.name).slice(0, 2).join(', ')}${unlocked.length > 2 ? ' and more' : ''} can be tested now.` : ''}`);
    }
    t.step++; n.state = 'publishing'; renderEasy();
    setTimeout(() => {
      if (cas !== token) return;
      const cfg = clone(latest(n.kind, n.id).cfg);
      n.parents.forEach(p => { if (p === t.rootK) cfg.pins[p] = t.rootV; else if (t.nodes.get(p).newV) cfg.pins[p] = t.nodes.get(p).newV; });
      cfg.testCase = { ...n.inputs };
      n.newV = publishVersion(n.kind, n.id, ezTag(t, n).trim(), cfg, 'Moved to the latest versions it uses');
      SAVED[n.key] = { ...n.inputs };
      n.state = 'done'; n.pop2 = true;
      next();
    }, 380);
  };
  next();
}
function ezRow(t, n) {
  if (t.mode === 'draft') return ezRowDraft(t, n);
  if (t.mode === 'panel') return ezRowPanel(t, n);
  const l = latest(n.kind, n.id), parents = n.parents.map(p => { const x = splitK(p); return esc(nameOf(x.kind, x.id)); });
  const lock = t.ran || t.running, err = n.on && !t.ran ? ezTagErr(t, n) : '';
  let end;
  if (n.state === 'done') end = `<span class="vx-done cq-caption-med${n.pop2 ? ' lx-pop' : ''}">${OKDOT}Published ${esc(tagOf(n.kind, n.id, n.newV))}</span>`;
  else if (n.state === 'publishing') end = `<span class="lx-ez__chip is-run"><span class="vx-spin"></span>Publishing…</span>`;
  else if (t.ran || !n.on) end = `<span class="lx-ez__st cq-caption-reg">Stays on ${esc(l.tag)}</span>`;
  else end = `<span class="lx-ez__tagcol"><span class="lx-ez__cap cq-caption-reg">New version tag</span><span class="lx-ez__tag${err ? ' is-bad' : ''}" title="${esc(err)}"><span class="lx-mono">${esc(l.tag)} →</span><input data-eztag="${n.key}" value="${esc(ezTag(t, n))}" aria-label="New version tag for ${esc(l.cfg.name)}"${lock ? ' disabled' : ''}></span></span>${t.mode === 'panel' ? tpChip(n) : ezTestChip(n)}`;
  const panel = t.mode === 'easy' && n.open && n.on && !t.ran ? `
    <div class="lx-ez__test" style="--d:${n.depth}">
      ${ezFields(n).map(f => `<div class="cq-field"><label class="cq-field__label cq-caption-med">${esc(f.label)}<span class="vx-req">*</span></label>
        <div class="cq-control${f.area ? ' cq-control--textarea lx-ez__ta' : ''}">${f.area ? `<textarea data-ezin="${n.key}" data-f="${f.k}" placeholder="${esc(f.ph || 'Enter a value to test with')}"${lock ? ' disabled' : ''}>${esc(n.inputs[f.k] || '')}</textarea>`
          : `<input data-ezin="${n.key}" data-f="${f.k}" value="${esc(n.inputs[f.k] || '')}" placeholder="${esc(f.ph || 'Enter a value to test with')}"${lock ? ' disabled' : ''}>`}</div></div>`).join('')}
      <div class="lx-ez__trow">
        <span class="cq-caption-reg vx-hint">${n.saved ? `This is the input ${esc(l.tag)} was last tested with. Change it if this version needs a different one.` : 'This item hasn’t been tested before. The input you add is kept for its next update.'}</span>
        <button class="cq-btn cq-btn--tonal cq-btn--sm" data-ezrun="${n.key}"${!ezFilled(n) || lock || n.test === 'running' ? ' disabled' : ''}>${n.test === 'pass' ? 'Run again' : 'Run test'}</button>
      </div>
      ${n.test === 'pass' ? `<pre class="vx-resp">${esc(ezOutput(n))}</pre>` : ''}
    </div>` : '';
  return `<div class="lx-ez__row${n.pop2 ? ' lx-just' : ''}${n.on ? '' : ' is-off'}${n.open && !t.ran ? ' is-open' : ''}" style="--d:${n.depth};--i:${t.order.indexOf(n)}">
    <label class="vx-check lx-ez__cb${n.on ? ' is-checked' : ''}"><input type="checkbox" data-ez="${n.key}"${n.on ? ' checked' : ''}${lock ? ' disabled' : ''} aria-label="Update ${esc(l.cfg.name)}">
      <span class="cq-checkbox${n.on ? ' is-checked' : ''}">${CHK}</span></label>
    ${logoOf(n.kind, n.id)}
    <span class="lx-ez__t"><b class="cq-body2-med">${esc(l.cfg.name)}</b><span class="cq-caption-reg">${LABEL[n.kind]} ${esc(l.tag)} · uses ${usesNow(n).join(', ')}</span></span>
    ${end}
  </div>${panel}`;
}
function ezBranch(t, key) {
  return t.order.filter(n => n.parents[0] === key).map(n => ezRow(t, n) + ezBranch(t, n.key)).join('');
}
function ezCounts(t) {
  const on = t.order.filter(n => n.on);
  if (t.mode === 'draft') return { on, untested: [], need: [], tagErr: on.filter(n => ezTagErr(t, n)) };
  if (t.mode === 'panel') return { on, untested: on.filter(n => n.test !== 'pass'), need: [], tagErr: on.filter(n => ezTagErr(t, n)) };
  return { on, untested: on.filter(n => n.test !== 'pass'), need: on.filter(n => n.test !== 'pass' && !ezFilled(n)), tagErr: on.filter(n => ezTagErr(t, n)) };
}
function renderEasy() {
  const t = cas.easy, root = splitK(t.rootK), body = C('Body');
  if (t.mode === 'panel') ezPanelSync(t);
  /* keep the caret where it was while the list re-renders */
  const a = document.activeElement, focusSel = a && body.contains(a)
    ? (a.dataset.eztag ? `[data-eztag="${a.dataset.eztag}"]` : a.dataset.ezin ? `[data-ezin="${a.dataset.ezin}"][data-f="${a.dataset.f}"]` : a.id === 'lxEzSame' ? '#lxEzSame' : null) : null;
  const pos = focusSel && a.selectionStart, scroll = body.scrollTop;
  const rootTag = tagOf(root.kind, root.id, t.rootV), lock = t.ran || t.running;
  const { on, untested, need, tagErr } = ezCounts(t);
  body.innerHTML = `
    <p class="cq-body2-reg">${cas.root.published ? `<b>${esc(nameOf(root.kind, root.id))} ${esc(rootTag)} is published.</b> ` : ''}${t.mode === 'draft'
      ? `Everything below uses an earlier version. Each one you keep ticked is saved as a draft, all at once. Drafts further down use the drafts above them, so test and publish them in order from their own pages: first the ${LABEL[t.order[0] ? t.order[0].kind : 'tool'].toLowerCase()}s, then what uses them. Nothing is published yet.`
      : t.mode === 'panel' ? 'Everything below uses an earlier version. Go in order: open each one with Update, test it in the test panel and publish it. What uses it unlocks once it’s published, so tools come first, then agents, then automations. Untick anything you want to keep as it is.'
      : 'Everything below uses an earlier version. Untick anything you want to keep as it is. The rest is tested, then published together.'}</p>
    <div class="vx-warn vx-warn--line" role="note">${WARN}<div class="cq-body2-reg">${t.mode === 'draft' ? 'Drafts aren’t used anywhere until they’re tested and published.' : 'Each item you update is saved as a new version of it.'}</div></div>
    <div class="lx-ez">
      <div class="lx-ez__row is-root">${logoOf(root.kind, root.id)}<span class="lx-ez__t"><b class="cq-body2-med">${esc(nameOf(root.kind, root.id))}</b><span class="cq-caption-reg">${LABEL[root.kind]}</span></span>
        <span class="vx-done cq-caption-med">${OKDOT}Published ${esc(rootTag)}</span></div>
      ${ezBranch(t, t.rootK)}
    </div>`;
  body.scrollTop = scroll;
  if (focusSel) { const el = body.querySelector(focusSel); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) { /* */ } } }
  const done = t.order.filter(n => n.state === 'done').length;
  if (t.mode === 'draft' || t.mode === 'panel') {
    const b = C('Next'), later = t.order.filter(n => n.later).length, drafted = t.order.filter(n => n.state === 'drafted').length;
    if (t.mode === 'draft') {
      C('Summary').textContent = t.ran ? `${drafted} draft${drafted === 1 ? '' : 's'} saved · test and publish them in order, starting with the ${LABEL[t.order[0].kind].toLowerCase()}s`
        : `${on.length} to save as drafts${tagErr.length ? ` · ${tagErr.length} tag${tagErr.length > 1 ? 's' : ''} to fix` : ''}`;
      if (t.running) { b.disabled = true; b.innerHTML = `<span class="vx-spin"></span>Saving ${t.step} of ${t.total}…`; }
      else if (t.ran) { b.disabled = false; b.textContent = 'Done'; }
      else { b.disabled = !on.length || !!tagErr.length; b.textContent = on.length ? `Save ${on.length} as draft${on.length > 1 ? 's' : ''}` : 'Save as drafts'; }
    } else {
      const pub = on.filter(n => n.state === 'done').length;
      const toPub = [];
      const canTest = on.filter(n => n.state === 'idle' && ezReady(t, n) && !ezTagErr(t, n));
      const waiting = on.filter(n => n.state === 'idle' && !ezReady(t, n)).length;
      C('Summary').textContent = t.ran ? `${done} published · ${t.order.length - done} kept`
        : `${on.length} selected · ${pub} published${waiting ? ` · ${waiting} waiting for what they use` : ''}${tagErr.length ? ` · ${tagErr.length} tag${tagErr.length > 1 ? 's' : ''} to fix` : ''}`;
      if (t.running) { b.disabled = true; b.innerHTML = `<span class="vx-spin"></span>Publishing ${t.step} of ${t.total}…`; }
      else if (t.ran || (on.length && pub === on.length)) { t.ran = true; b.disabled = false; b.textContent = 'Done'; }
      else if (!on.length) { b.disabled = true; b.textContent = 'Publish'; }
      else if (toPub.length) { b.disabled = false; b.textContent = `Publish ${toPub.length} tested`; }
      else if (canTest.length) { b.disabled = false; b.textContent = `Update next: ${latest(canTest[0].kind, canTest[0].id).cfg.name}`; }
      else { b.disabled = true; b.textContent = 'Publish'; }
    }
    C('Later').hidden = t.ran;
    C('Later').disabled = !!t.running;
    t.order.forEach(n => { n.pop = false; n.pop2 = false; });
    return;
  }
  C('Summary').textContent = t.ran ? `${done} published · ${t.order.length - done} kept`
    : `${on.length} selected · ${on.length - untested.length} passed${need.length ? ` · ${need.length} need test input` : ''}${tagErr.length ? ` · ${tagErr.length} tag${tagErr.length > 1 ? 's' : ''} to fix` : ''}`;
  const b = C('Next');
  if (t.running) { b.disabled = true; b.innerHTML = `<span class="vx-spin"></span>${t.phase === 'test' ? `Testing ${t.step} of ${t.total}…` : `Publishing ${t.step} of ${t.total}…`}`; }
  else if (t.ran) { b.disabled = false; b.textContent = 'Done'; }
  else if (!on.length) { b.disabled = true; b.textContent = 'Publish'; }
  else if (untested.length && untested.length === need.length) { b.disabled = false; b.textContent = `Add test input (${need.length})`; }
  else if (untested.length) { b.disabled = false; b.textContent = `Run tests (${untested.length - need.length})`; }
  else { b.disabled = !!tagErr.length; b.textContent = `Publish ${on.length}`; }
  C('Later').hidden = t.ran;
  C('Later').disabled = !!t.running;
  t.order.forEach(n => { n.pop = false; n.pop2 = false; });
}
function ezOpenFirstNeed(t) {
  const n = ezCounts(t).need[0]; if (!n) return;
  n.open = true; renderEasy();
  const el = C('Body').querySelector(`[data-ezin="${n.key}"]`);
  if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus(); }
}
/* Version 5: test one row in the panel, with the versions it will use */
function ezTestPanel(t, n) {
  const cfg = clone(latest(n.kind, n.id).cfg);
  n.parents.forEach(p => { if (p === t.rootK) cfg.pins[p] = t.rootV; else if (t.nodes.get(p).on) { const x = splitK(p); cfg.pins[p] = latest(x.kind, x.id).v + 1; } });
  cfg.name = latest(n.kind, n.id).cfg.name;
  const uses = n.parents.map(p => { const x = splitK(p); return `${nameOf(x.kind, x.id)} ${p === t.rootK ? tagOf(x.kind, x.id, t.rootV) : ezTag(t, t.nodes.get(p))}`; }).join(', ');
  openTestPanel({ kind: n.kind, id: n.id, cfg, tag: ezTag(t, n).trim() || 'new version', sub: `uses ${uses}`, inputs: n.inputs,
    onPass: (ins, tag) => { if (!cas || !cas.easy) return; n.inputs = ins; n.tag = tag; n.test = 'pass'; n.pop = true; renderEasy(); },
    onPublish: (ins, tag) => { if (!cas || !cas.easy) return; n.inputs = ins; n.tag = tag; n.test = 'pass'; ezPanelPublish(t, [n]); } });
}
/* Version 4: save a draft of each ticked row */
function runDrafts(t) {
  const token = cas, on = t.order.filter(n => n.on);
  if (!on.length || ezCounts(t).tagErr.length) return;
  t.running = true; t.total = on.length; t.step = 0;
  const root = splitK(t.rootK);
  const next = () => {
    if (cas !== token) return;
    const n = on.find(x => x.state === 'idle');
    if (!n) {
      t.running = false; t.ran = true; renderEasy();
      logEvent({ type: 'drafts', kind: root.kind, id: root.id, v: t.rootV, n: on.length });
      return toast(`Saved ${on.length} draft${on.length > 1 ? 's' : ''}. Open each one from its own page to test and publish it.`);
    }
    t.step++; n.state = 'saving'; renderEasy();
    setTimeout(() => {
      if (cas !== token) return;
      const cfg = clone(latest(n.kind, n.id).cfg), waits = [];
      n.parents.forEach(p => {
        if (p === t.rootK) cfg.pins[p] = t.rootV;
        else if (t.nodes.get(p).on) { const x = splitK(p); cfg.pins[p] = latest(x.kind, x.id).v + 1; waits.push(p); }
      });
      n.dtag = ezTag(t, n).trim();
      setDraft(n.kind, n.id, { tag: n.dtag, cfg, step: 1, savedAt: today(), from: t.rootK, fromV: t.rootV, waitsFor: waits });
      n.state = 'drafted'; n.pop2 = true;
      next();
    }, 340);
  };
  next();
}
function runEasy() {
  const t = cas.easy, token = cas, { on, untested, need, tagErr } = ezCounts(t);
  if (t.mode === 'draft') return runDrafts(t);
  if (!on.length) return;
  if (t.mode === 'panel') {
    const next = on.filter(n => n.state === 'idle' && ezReady(t, n) && !ezTagErr(t, n))[0];
    if (next) return ezPanelEdit(t, next);
    return;
  }
  if (untested.length && untested.length === need.length) return ezOpenFirstNeed(t);
  if (untested.length) {
    const todo = untested.filter(ezFilled);
    t.running = true; t.phase = 'test'; t.total = todo.length; t.step = 0;
    const next = () => {
      if (cas !== token) return;
      const n = todo.find(x => x.test !== 'pass');
      if (!n) { t.running = false; renderEasy(); if (ezCounts(t).need.length) { toast('Tests passed. Some items still need test input.'); ezOpenFirstNeed(t); } else toast(`All ${on.length} tests passed. Ready to publish.`); return; }
      t.step++; n.test = 'running'; renderEasy();
      setTimeout(() => { if (cas !== token) return; n.test = 'pass'; n.pop = true; next(); }, 520);
    };
    return next();
  }
  if (tagErr.length) return;
  t.running = true; t.phase = 'publish'; t.total = on.length; t.step = 0;
  const ready = n => n.parents.every(p => p === t.rootK || !t.nodes.get(p).on || t.nodes.get(p).state === 'done');
  const next = () => {
    if (cas !== token) return;
    const n = on.find(x => x.state === 'idle' && ready(x));
    if (!n) { t.running = false; t.ran = true; renderEasy(); return toast(`Published ${t.total} new version${t.total > 1 ? 's' : ''}.`); }
    t.step++; n.state = 'publishing'; renderEasy();
    setTimeout(() => {
      if (cas !== token) return;
      const cfg = clone(latest(n.kind, n.id).cfg);
      n.parents.forEach(p => { if (p === t.rootK) cfg.pins[p] = t.rootV; else if (t.nodes.get(p).newV) cfg.pins[p] = t.nodes.get(p).newV; });
      cfg.testCase = { ...n.inputs };
      n.newV = publishVersion(n.kind, n.id, ezTag(t, n).trim(), cfg, 'Moved to the latest versions it uses');
      SAVED[n.key] = { ...n.inputs };
      n.state = 'done'; n.pop2 = true;
      next();
    }, 380);
  };
  next();
}
const ezRunOne = key => {
  const t = cas.easy, n = t.nodes.get(key), token = cas;
  n.test = 'running'; renderEasy();
  setTimeout(() => { if (cas !== token) return; n.test = 'pass'; n.pop = true; renderEasy(); }, 800);
};
['lxCasBody', 'lxCas2Body'].forEach(B => {
  $id(B).addEventListener('change', e => {
    if (!cas || !cas.easy) return;
    const t = cas.easy;
    const c = e.target.closest('[data-ez]');
    if (c) { ezSet(t, t.nodes.get(c.dataset.ez), c.checked); return renderEasy(); }
    if (e.target.matches('[data-ezmode]')) { t.tagMode = e.target.value; t.order.forEach(n => { n.tag = null; }); renderEasy(); const s = $id('lxEzSame'); s && s.focus(); }
  });
  $id(B).addEventListener('input', e => {
    if (!cas || !cas.easy) return;
    const t = cas.easy, el = e.target;
    if (el.dataset.eztag) { t.nodes.get(el.dataset.eztag).tag = el.value; return renderEasy(); }
    if (el.id === 'lxEzSame') { t.sameTag = el.value; return renderEasy(); }
    if (el.dataset.ezin) { const n = t.nodes.get(el.dataset.ezin); n.inputs[el.dataset.f] = el.value; n.test = 'idle'; return renderEasy(); }
  });
  $id(B).addEventListener('click', e => {
    if (!cas || !cas.easy) return;
    const o = e.target.closest('[data-ezopen]');
    if (o) { const n = cas.easy.nodes.get(o.dataset.ezopen); n.open = !n.open; return renderEasy(); }
    const r = e.target.closest('[data-ezrun]');
    if (r && !r.disabled) ezRunOne(r.dataset.ezrun);
    const tb = e.target.closest('[data-tpopen]');
    if (tb && !tb.disabled && !cas.easy.running && ezReady(cas.easy, cas.easy.nodes.get(tb.dataset.tpopen))) return ezTestPanel(cas.easy, cas.easy.nodes.get(tb.dataset.tpopen));
    const ub = e.target.closest('[data-ezupd]');
    if (ub && !ub.disabled && !cas.easy.running) { const n = cas.easy.nodes.get(ub.dataset.ezupd); if (ezReady(cas.easy, n)) return ezPanelEdit(cas.easy, n); }
    const pb = e.target.closest('[data-tppub]');
    if (pb && !pb.disabled && !cas.easy.running) return ezPanelPublish(cas.easy, [cas.easy.nodes.get(pb.dataset.tppub)]);
    const g = e.target.closest('[data-ezgo]');
    if (g) { const k = g.dataset.ezgo; closeCas(true); return setTimeout(() => openDraftPage(k), 120); }
  });
});


/* ══════════════════════════════════════════════════════════════
   TEST PANEL · Version 4 and 5
   Inputs on the left, the output on the right, like the model and
   integration test panes. Agents and assistants are tested as a chat;
   tools and automations with their inputs and a response or run log.
   ══════════════════════════════════════════════════════════════ */
const panelTests = () => flow() === 'draft' || flow() === 'panel';
const CHAT_KINDS = ['agent', 'assistant'];
let tp = null;
const tpPins = cfg => Object.keys(cfg.pins || {}).map(k => { const x = splitK(k); return `${nameOf(x.kind, x.id)} ${tagOf(x.kind, x.id, cfg.pins[k])}`; });
function tpReply(o, input) {
  const c = o.cfg, pins = tpPins(c), name = c.name;
  const tools = Object.keys(c.pins || {}).filter(k => k.startsWith('tool:')).map(k => { const x = splitK(k); return `${nameOf('tool', x.id)} ${tagOf('tool', x.id, c.pins[k])}`; });
  const model = Object.keys(c.pins || {}).filter(k => k.startsWith('model:')).map(k => { const x = splitK(k); return `${nameOf('model', x.id)} ${tagOf('model', x.id, c.pins[k])}`; })[0];
  if (o.kind === 'agent') return {
    text: `Here’s what I found for “${input.slice(0, 60)}${input.length > 60 ? '…' : ''}”: three relevant updates this week, each with its source. The launch brief moved to Friday, two assets were approved and one ticket is still open.`,
    meta: `${tools.length ? 'Used ' + tools.join(', ') + ' · ' : ''}${model ? model + ' · ' : ''}3 steps · 3.8s` };
  return { text: `Sure. ${input.length > 4 ? 'Based on what the team has shared, here is a short answer with the next step to take.' : 'Ask me anything about the team’s work.'}`, meta: `${model || pins[0] || name} · 1.1s` };
}
function tpRun(o) {
  const c = o.cfg, ins = tp.inputs;
  if (o.kind === 'tool') {
    const first = Object.values(ins)[0] || '';
    const model = Object.keys(c.pins || {}).filter(k => k.startsWith('model:')).map(k => { const x = splitK(k); return `${nameOf('model', x.id)} ${tagOf('model', x.id, c.pins[k])}`; })[0];
    const body = c.ttype === 'nl2sql'
      ? { sql: 'SELECT region, SUM(revenue) AS revenue FROM sales GROUP BY region ORDER BY revenue DESC LIMIT 100', rows: 4, ms: 640 }
      : c.ttype === 'prompt'
        ? { result: `Processed: ${String(first).slice(0, 48)}${String(first).length > 48 ? '…' : ''}`, tokens: 312, model: model || 'default' }
        : { items: 3, first: `${String(first).slice(0, 32) || 'result'} (newest)`, source: tpPins(c).join(', ') || 'connected app' };
    return [
      { t: `→ Running ${c.name} ${o.tag}` },
      { t: `  input  ${JSON.stringify(ins)}` },
      { t: `← 200 OK · 0.8s`, ok: true },
      { t: JSON.stringify(body, null, 2) },
    ];
  }
  const agents = Object.keys(c.pins || {}).filter(k => k.startsWith('agent:')).map(k => { const x = splitK(k); return `${nameOf('agent', x.id)} ${tagOf('agent', x.id, c.pins[k])}`; });
  return [
    { t: `▶ Trigger received · ${String(ins.trigger || '').slice(0, 60)}` },
    ...agents.map((a, i) => ({ t: `✓ ${a} · ${(2.1 + i * 1.3).toFixed(1)}s`, ok: true })),
    { t: '✓ Output delivered', ok: true },
    { t: `Run finished in ${(3.2 + agents.length * 1.3).toFixed(1)}s · no errors` },
  ];
}
function openTestPanel(o) {
  const node = { kind: o.kind, id: o.id, key: K(o.kind, o.id), parents: [] };
  const saved = o.inputs && Object.keys(o.inputs).length ? o.inputs : (ezSaved(node) || {});
  tp = { ...o, node, fields: ezFields(node), inputs: { ...saved }, saved: !!Object.keys(saved).length, state: 'idle', msgs: [], lines: [] };
  $id('lxTpLogo').innerHTML = logoOf(o.kind, o.id);
  $id('lxTpT').textContent = `Test ${o.cfg.name} ${o.tag}`;
  $id('lxTpSub').textContent = `${LABEL[o.kind]}${o.sub ? ' · ' + o.sub : ''}`;
  renderTp();
  $id('lxTpScrim').classList.add('is-open'); $id('lxTpScrim').setAttribute('aria-hidden', 'false');
  setTimeout(() => { const f = $id('lxTpScrim').querySelector('textarea, input'); f && f.focus(); }, 60);
}
function closeTp() { tp = null; $id('lxTpScrim').classList.remove('is-open'); $id('lxTpScrim').setAttribute('aria-hidden', 'true'); }
function renderTp() {
  if (!tp) return;
  const chat = CHAT_KINDS.includes(tp.kind), pins = tpPins(tp.cfg);
  const cur = latest(tp.kind, tp.id), terr = tpTagErr();
  const scope = `<div class="lx-tp__tagrow"><label class="cq-caption-med" for="lxTpTag">New version tag<span class="vx-req">*</span></label>
      <span class="lx-ez__tag lx-tp__tag${terr ? ' is-bad' : ''}"><span class="lx-mono">${esc(cur.tag)} →</span><input id="lxTpTag" value="${esc(tp.tag)}" aria-label="New version tag"${tp.state === 'running' ? ' disabled' : ''}></span>
      <span class="cq-caption-reg lx-tp__terr" id="lxTpTagErr">${esc(terr || `Published as a new version of ${tp.cfg.name}. ${cur.tag} stays as it is.`)}</span></div>
    <div class="lx-tp__scope"><span class="cq-caption-med">What’s being tested</span>
      ${pins.map(p => `<div class="lx-tp__kv"><span>Uses</span><b>${esc(p)}</b></div>`).join('')}</div>`;
  if (chat) {
    const ex = tp.saved ? Object.values(tp.inputs)[0] : '';
    $id('lxTpForm').innerHTML = scope + (ex ? `<div class="lx-tp__ex"><span class="cq-caption-med">Last test message</span><button class="lx-tp__exb cq-body2-reg" data-tpex>${esc(ex)}</button><span class="cq-caption-reg vx-hint">Click to send it again, or write a new one.</span></div>` : '');
    $id('lxTpOut').hidden = true; $id('lxTpOut').innerHTML = ''; $id('lxTpChat').hidden = false;
    $id('lxTpChat').innerHTML = `
      <div class="lx-tp__msgs" id="lxTpMsgs">${tp.msgs.length ? tp.msgs.map(m => m.you
        ? `<p class="lx-tp__msg is-you cq-body2-reg">${esc(m.text)}</p>`
        : `<div class="lx-tp__msg cq-body2-reg">${m.wait ? '<span class="lx-tp__dots"><i></i><i></i><i></i></span>' : `${esc(m.text)}<span class="cq-caption-reg">${esc(m.meta)}</span>`}</div>`).join('')
        : `<div class="lx-tp__empty cq-body2-reg">Send a message to test ${esc(tp.cfg.name)} ${esc(tp.tag)}</div>`}</div>
      <div class="lx-tp__send"><label class="cq-caption-med" for="lxTpMsg">Test message</label>
        <span class="lx-tp__ctl"><input id="lxTpMsg" class="cq-body2-reg" placeholder="Write anything" autocomplete="off"${tp.state === 'running' ? ' disabled' : ''}>
        <button class="lx-tp__go" id="lxTpGo" aria-label="Send test message"><svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button></span></div>`;
    const m = $id('lxTpMsgs'); m.scrollTop = m.scrollHeight;
  } else {
    const filled = tp.fields.every(f => String(tp.inputs[f.k] || '').trim());
    $id('lxTpForm').innerHTML = scope + tp.fields.map(f => `<div class="cq-field"><label class="cq-field__label cq-caption-med">${esc(f.label)}<span class="vx-req">*</span></label>
        <div class="cq-control${f.area ? ' cq-control--textarea lx-ez__ta' : ''}">${f.area ? `<textarea data-tpin="${f.k}" placeholder="${esc(f.ph || 'Enter a value to test with')}">${esc(tp.inputs[f.k] || '')}</textarea>`
          : `<input data-tpin="${f.k}" value="${esc(tp.inputs[f.k] || '')}" placeholder="${esc(f.ph || 'Enter a value to test with')}">`}</div></div>`).join('')
      + `<div class="lx-tp__run"><span class="cq-caption-reg vx-hint">${tp.saved ? 'Filled in with the input from its last test.' : 'Not tested before. This input is kept for its next test.'}</span>
         <button class="cq-btn cq-btn--primary cq-btn--sm" id="lxTpRun"${!filled || tp.state === 'running' ? ' disabled' : ''}>${tp.state === 'running' ? '<span class="vx-spin"></span>Running…' : tp.state === 'pass' ? 'Run again' : 'Run test'}</button></div>`;
    $id('lxTpChat').hidden = true; $id('lxTpChat').innerHTML = ''; $id('lxTpOut').hidden = false;
    $id('lxTpOut').innerHTML = tp.lines.length
      ? `<pre class="lx-tp__pre">${tp.lines.map(l => `<span class="${l.ok ? 'is-ok' : ''}">${esc(l.t)}</span>`).join('\n')}</pre>`
      : `<div class="lx-tp__empty cq-body2-reg">${tp.state === 'running' ? 'Running…' : 'Run a test to see the output here'}</div>`;
  }
  tpFoot();
}
const tpTagErr = () => { const g = String(tp.tag || '').trim(); return !g ? 'Add a version tag' : tagTaken(tp.kind, tp.id, g) ? `${g} is already used. Pick a different tag.` : ''; };
function tpFoot() {
  const chat = CHAT_KINDS.includes(tp.kind), pass = tp.state === 'pass', terr = tpTagErr();
  $id('lxTpSt').innerHTML = pass ? `<span class="lx-tp__pass">${OKDOT}Passed</span>` : tp.state === 'running' ? '<span class="lx-tp__running"><span class="vx-spin"></span>Running</span>' : '';
  const bar = $id('lxTpPass');
  bar.hidden = !pass;
  bar.innerHTML = pass ? `${OKDOT}<span><b>Test passed.</b> ${esc(tp.cfg.name)} ${esc(String(tp.tag).trim())} works with ${esc(tpPins(tp.cfg).join(', ') || 'its settings')}.</span>` : '';
  $id('lxTpNote').textContent = pass ? (terr || `Ready to publish ${tp.cfg.name} ${String(tp.tag).trim()}.`) : chat ? 'Send at least one message to test it.' : 'Run the test to check the output.';
  $id('lxTpNote').classList.toggle('is-ok', pass && !terr);
  const d = $id('lxTpDone');
  d.textContent = tp.onPublish ? 'Publish to new version' : 'Done';
  d.disabled = !pass || (tp.onPublish && !!terr);
  $id('lxTpT').textContent = `Test ${tp.cfg.name} ${String(tp.tag).trim()}`;
}
function tpSend(text) {
  if (!tp || tp.state === 'running' || !String(text || '').trim()) return;
  const token = tp;
  tp.inputs[tp.fields[0].k] = text;
  tp.msgs.push({ you: true, text }, { wait: true });
  tp.state = 'running'; renderTp();
  setTimeout(() => { if (tp !== token) return; const r = tpReply(tp, text); tp.msgs[tp.msgs.length - 1] = { text: r.text, meta: r.meta }; tp.state = 'pass'; renderTp(); const i = $id('lxTpMsg'); i && i.focus(); }, motionOn() ? 1100 : 700);
}
function tpRunForm() {
  if (!tp || tp.state === 'running') return;
  const token = tp, lines = tpRun(tp);
  tp.state = 'running'; tp.lines = []; renderTp();
  lines.forEach((l, i) => setTimeout(() => { if (tp !== token) return; tp.lines.push(l); if (i === lines.length - 1) tp.state = 'pass'; renderTp(); }, 260 + i * 280));
}
$id('lxTpScrim').addEventListener('input', e => {
  if (tp && e.target.id === 'lxTpTag') {
    tp.tag = e.target.value; const terr = tpTagErr();
    e.target.closest('.lx-tp__tag').classList.toggle('is-bad', !!terr);
    $id('lxTpTagErr').textContent = terr || `Published as a new version of ${tp.cfg.name}. ${latest(tp.kind, tp.id).tag} stays as it is.`;
    $id('lxTpTagErr').classList.toggle('is-bad', !!terr);
    return tpFoot();
  }
});
$id('lxTpScrim').addEventListener('input', e => { const k = e.target.dataset.tpin; if (!tp || !k) return; tp.inputs[k] = e.target.value; if (tp.state === 'pass') tp.state = 'idle'; const r = $id('lxTpRun'); if (r) r.disabled = !tp.fields.every(f => String(tp.inputs[f.k] || '').trim()); $id('lxTpDone').disabled = tp.state !== 'pass'; $id('lxTpSt').innerHTML = ''; });
$id('lxTpScrim').addEventListener('click', e => {
  if (!tp) return;
  if (e.target === $id('lxTpScrim') || e.target.closest('#lxTpX, #lxTpCancel')) {
    /* closing after a pass keeps the pass */
    const o = tp; closeTp();
    if (o.state === 'pass') { SAVED[o.node.key] = { ...o.inputs }; return o.onPass && o.onPass({ ...o.inputs }, String(o.tag).trim()); }
    return o.onCancel && o.onCancel();
  }
  if (e.target.closest('#lxTpRun')) return tpRunForm();
  if (e.target.closest('#lxTpGo')) { const i = $id('lxTpMsg'); return tpSend(i && i.value); }
  const ex = e.target.closest('[data-tpex]'); if (ex) return tpSend(ex.textContent);
  if (e.target.closest('#lxTpDone') && tp.state === 'pass' && !$id('lxTpDone').disabled) {
    const o = tp, tag = String(o.tag).trim(); SAVED[o.node.key] = { ...o.inputs }; closeTp();
    if (o.onPublish) return o.onPublish({ ...o.inputs }, tag);
    o.onPass && o.onPass({ ...o.inputs }, tag);
  }
});
$id('lxTpScrim').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'lxTpMsg') { e.preventDefault(); tpSend(e.target.value); } });

/* ══════════════════════════════════════════════════════════════
   DRAFTS · Version 4
   The review list saves drafts; each is opened, tested and published from
   its own page. Drafts are shared between pages like published versions.
   ══════════════════════════════════════════════════════════════ */
const DR = {};
const PAGE_OF = { tool: 'tools.html', agent: 'agents.html', assistant: 'assistants.html', automation: 'automations.html' };
const PAGE_LABEL = { tool: 'Tools', agent: 'Agents', assistant: 'Assistants', automation: 'Automations' };
function setDraft(kind, id, d) {
  const e = ent(kind, id); if (!e) return;
  e.draft = d ? clone(d) : null;
  DR[K(kind, id)] = { d: d ? clone(d) : null, t: Date.now() };
  shareState(); refreshUpdates(); host.onSync && host.onSync();
}
const allDrafts = () => ['tool', 'agent', 'assistant', 'automation'].flatMap(k => all(k).filter(e => e.draft).map(e => ({ kind: k, id: e.id, d: e.draft })));
let openedAt = 0;
/* drafts it uses that aren't published yet */
function draftBlockers(kind, id) {
  const e = ent(kind, id), d = e && e.draft; if (!d || !d.waitsFor) return [];
  return d.waitsFor.filter(p => { const x = splitK(p), l = latest(x.kind, x.id); return l && l.v < d.cfg.pins[p]; })
    .map(p => { const x = splitK(p), pe = ent(x.kind, x.id); return `${nameOf(x.kind, x.id)}${pe && pe.draft ? ' ' + pe.draft.tag : ''}`; });
}
function openDraft(key) {
  const x = splitK(key), e = ent(x.kind, x.id); if (!e) return;
  const blk = draftBlockers(x.kind, x.id);
  if (blk.length) return toast(`This draft uses ${blk.join(', ')}. Test and publish ${blk.length > 1 ? 'those' : 'that'} first, then open this one.`);
  openUpdate(x.kind, x.id, {
    onDraft: () => { DR[key] = { d: clone(e.draft), t: Date.now() }; shareState(); refreshUpdates(); host.onSync && host.onSync(); },
    onPublish: v => {
      host.onSync && host.onSync();
      /* drafts that were waiting for this one can be tested now */
      const ready = all('tool').concat(all('agent'), all('automation'), all('assistant')).filter(o => o.draft && (o.draft.waitsFor || []).includes(key) && !draftBlockers(o.kind, o.id).length);
      if (ready.length) toast(`${ready.map(o => nameOf(o.kind, o.id)).join(', ')} ${ready.length > 1 ? 'drafts are' : 'draft is'} ready to test now.`);
      const behind = dependents(x.kind, x.id).filter(d => d.usesV < v && !(ent(d.kind, d.id) && ent(d.kind, d.id).draft));
      if (behind.length && !ready.length && !notice(x.kind, x.id, { onReview: () => cascade(x.kind, x.id, { published: true, onClose: () => host.onSync && host.onSync() }) })) cascade(x.kind, x.id, { published: true });
    },
  });
}
function openDraftPage(key) {
  const x = splitK(key);
  if (host.listKind === x.kind) return openDraft(key);
  if (window.parent !== window) {
    parent.postMessage({ cqShare: { lxOpen: { key, t: Date.now() } } }, '*');
    parent.postMessage({ cqNav: PAGE_OF[x.kind] }, '*');
  } else toast(`Open the ${PAGE_LABEL[x.kind]} page to test and publish this draft.`);
}
window.addEventListener('message', e => {
  const sh = e.data && e.data.cqShared; if (!sh) return;
  const o = sh.lxOpen;
  if (o && o.t > openedAt && Date.now() - o.t < 8000 && host.listKind && splitK(o.key).kind === host.listKind) {
    openedAt = o.t; setTimeout(() => openDraft(o.key), motionOn() ? 450 : 150);
  }
});

/* ── List pages: Tools, Agents, Assistants (and the drafts on Automations) ── */
const LP = { kind: null, root: null, filter: 'all', q: '', draftsOnly: false, view: 'grid', bar: false, tab: 'live', by: '', sort: 'drafts', pop: null, tcat: 'all', tsub: null, tq: '' };
const KIND_SUB = { tool: 'Tools your agents call to read, write and run things.', agent: 'Agents that plan and run tasks with your tools.', assistant: 'Assistants your teams chat with.' };
function lpUses(kind, id, cfg) {
  return Object.keys(cfg.pins || {}).map(k => {
    const x = splitK(k), v = cfg.pins[k], lt = latest(x.kind, x.id), old = lt && v < lt.v;
    return `<span class="lp-use${old ? ' is-old' : ''}" title="${old ? `${esc(lt.tag)} is available` : 'Latest version'}">${esc(nameOf(x.kind, x.id))} <span class="vu-tag">${esc(tagOf(x.kind, x.id, v))}</span></span>`;
  }).join('') || '<span class="vu-muted cq-body2-reg">—</span>';
}
function lpRow(e) {
  const kind = LP.kind, l = latest(kind, e.id), d = e.draft, first = vers(kind, e.id)[0];
  return `<div class="lp-row${d ? ' has-draft' : ''}" data-lpkey="${K(kind, e.id)}" role="button" tabindex="0">
    <span class="vu-src">${logoOf(kind, e.id)}<span class="nm"><span class="lp-nmrow"><b class="cq-body1-med">${esc(l.cfg.name)}</b><span class="vu-tag" title="Published version">${esc(l.tag)}</span>${d ? `<span class="lp-draft" title="Draft saved ${esc(d.savedAt || today())}">Draft ${esc(d.tag || '')}</span>` : ''}</span><span class="cq-caption-reg">${esc(l.cfg.desc || l.cfg.goal || '')}</span></span></span>
    <span class="lp-uses">${lpUses(kind, e.id, d ? d.cfg : l.cfg)}</span>
    <span class="vu-by"><span class="cq-body2-reg">${esc(l.by)}</span><span class="cq-caption-reg">Created by ${esc(first.by)}</span></span>
    <span class="lp-act">${d ? (draftBlockers(kind, e.id).length ? `<span class="lp-wait" title="Publish ${esc(draftBlockers(kind, e.id).join(', '))} first">Waits for ${esc(draftBlockers(kind, e.id).join(', '))}</span>` : `<button class="cq-btn cq-btn--primary cq-btn--sm" data-lpopen="${K(kind, e.id)}">Open draft</button>`) : `<button class="cq-btn cq-btn--ghost cq-btn--sm" data-lpedit="${K(kind, e.id)}">Edit as new version</button>`}</span>
  </div>`;
}

/* Tools: the Integrations page's layout — tabs, search and the one action in the page bar; filters; the table */
/* Tool templates: the catalogue (window.TOOL_CATALOG, lx/tool-catalog.js) in the Integrations templates layout */
const TC = () => window.TOOL_CATALOG || { cats: [], items: [] };
const tcCat = sub => TC().cats.find(c => c.subs.some(s => s.id === sub));
const tcIc = ic => !ic ? '' : ic.ds ? `<svg class="cq-ic" width="16" height="16" viewBox="0 0 20 20"><use href="#ds-${ic.ds}"/></svg>`
  : `<svg class="cq-ic" width="16" height="16" viewBox="0 0 16 16" fill="none">${ic.svg}</svg>`;
const tcLogo = it => it.logo ? `<img class="lg" src="${it.logo}" alt="" loading="lazy">` : `<svg class="lg" viewBox="0 0 20 20" width="24" height="24"><use href="#${it.ds}"/></svg>`;
function tcVisible() {
  const q = LP.tq;
  return TC().items.filter(it => (LP.tcat === 'all' || tcCat(it.sub).id === LP.tcat) && (!LP.tsub || it.sub === LP.tsub)
    && (!q || it.n.toLowerCase().includes(q) || it.d.toLowerCase().includes(q)));
}
function tcSide() {
  const body = LP.root.closest('.cq-page__body'); if (!body) return;
  let nav = body.querySelector('#lpSide');
  if (!nav) { nav = document.createElement('nav'); nav.className = 'cq-page__sidebar cq-scroll-y'; nav.id = 'lpSide'; nav.setAttribute('aria-label', 'Categories'); body.insertBefore(nav, body.firstChild); nav.addEventListener('click', e => { const el = e.target.closest('[data-tcat]'); if (!el) return; LP.tcat = el.dataset.tcat; LP.tsub = el.dataset.tsub || null; renderList(); }); }
  nav.hidden = LP.tab !== 'templates';
  if (nav.hidden) return;
  const all = TC().items;
  nav.innerHTML = `<button class="cq-nav-item side-all${LP.tcat === 'all' && !LP.tsub ? ' is-active' : ''}" data-tcat="all"><span class="cq-nav-item__label">All</span><span class="n cq-mono">${all.length}</span></button>` +
    TC().cats.filter(c => c.nav !== false).map(c => `<div class="side-group">
      <button class="side-cat cq-caption-med${LP.tcat === c.id && !LP.tsub ? ' is-active' : ''}" data-tcat="${c.id}"><span class="cq-truncate">${esc(c.label)}</span><span class="n">${all.filter(it => tcCat(it.sub).id === c.id).length}</span></button>
      <div class="side-sub">${c.subs.filter(s => all.some(it => it.sub === s.id)).map(s => `<button class="cq-nav-item${LP.tsub === s.id ? ' is-active' : ''}" data-tcat="${c.id}" data-tsub="${s.id}">${tcIc(s.ic)}<span class="cq-nav-item__label">${esc(s.label)}</span></button>`).join('')}</div></div>`).join('');
}
function tcView() {
  const items = tcVisible(), all = TC().items;
  const shelf = all.filter(it => it.logo).slice(6, 30).map(it => `<span class="mq-tile">${tcLogo(it)}</span>`).join('');
  const secs = TC().cats.map(c => {
    const inCat = items.filter(it => tcCat(it.sub).id === c.id); if (!inCat.length) return '';
    return `<section class="cat-sec"><div class="cat-head"><h2 class="cq-subhead2-med">${esc(c.head || c.label)}</h2><span class="cq-badge" data-tone="${c.tone}">${inCat.length}</span></div>
      ${c.subs.map(s => { const inSub = inCat.filter(it => it.sub === s.id); if (!inSub.length) return '';
        return `${s.label ? `<div class="sub-head cq-body2-med">${tcIc(s.ic)}${esc(s.label)}</div>` : '<div class="sub-head sub-head--none"></div>'}
        <div class="cq-card-grid cq-card-grid--3up">${inSub.map(it => `<div class="cq-card intg-card lp-tpl">
          <div class="intg-card__top"><span class="cq-logo-tile">${tcLogo(it)}</span><button class="cq-btn cq-btn--sm cq-btn--tonal">${it.act}</button></div>
          <div class="intg-card__body"><span class="intg-card__name cq-body1-med cq-truncate">${esc(it.n)}</span><span class="intg-card__desc">${esc(it.d)}</span></div></div>`).join('')}</div>`; }).join('')}</section>`;
  }).join('');
  return `<div class="intg-banner"><span class="intg-banner__label">Tool templates</span>
      <label class="cq-search intg-banner__search"><svg class="cq-ic" width="20" height="20" viewBox="0 0 20 20"><use href="#ds-search"/></svg>
        <input id="tcQ" class="cq-body2-reg" type="search" placeholder="Search tools" value="${esc(LP.tq)}" aria-label="Search tool templates"></label>
      <div class="mq" aria-hidden="true"><div class="mq-track">${shelf}</div><div class="mq-track">${shelf}</div></div></div>
    ${secs || `<div class="empty cq-body2-reg"><b>No tools match</b>Try a different search, or clear the category filter.</div>`}`;
}
const LP_SORTS = [['drafts', 'Drafts first'], ['az', 'Name A–Z'], ['za', 'Name Z–A']];
const LP_STATUS = [['all', 'All'], ['drafts', 'Drafts']];
function lpDrop(id, label, opts, cur, attr) {
  const open = LP.pop === id;
  return `<div class="cq-filter-group"><button class="cq-dropdown${open ? ' is-open' : ''}" data-lppop="${id}" aria-expanded="${open}"><span>${esc(label)}</span><svg class="cq-ic" width="16" height="16" viewBox="0 0 20 20"><use href="#ds-arrow-down"/></svg></button>
    <div class="cq-pop${open ? ' is-open' : ''}"><div class="cq-pop__list">${opts.map(([k, l]) => `<button class="cq-option${cur === k ? ' is-picked' : ''}" ${attr}="${esc(k)}"><span class="cq-option__label">${esc(l)}</span><svg class="cq-option__tick" width="16" height="16" viewBox="0 0 20 20"><use href="#ds-tick"/></svg></button>`).join('')}</div></div></div>`;
}
function renderListBar() {
  const root = LP.root, kind = LP.kind, L = LABEL[kind].toLowerCase();
  const sc = root.querySelector('.cq-page__content'), top = sc ? sc.scrollTop : 0;
  const items = all(kind).slice();
  const drafts = items.filter(e => e.draft);
  const creator = e => vers(kind, e.id)[0].by;
  const people = [...new Set(items.map(creator))].sort();
  let list = items.filter(e => (LP.filter === 'all' || e.draft) && (!LP.by || creator(e) === LP.by) && (!LP.q || nameOf(kind, e.id).toLowerCase().includes(LP.q)));
  list.sort((a, b) => LP.sort === 'za' ? nameOf(kind, b.id).localeCompare(nameOf(kind, a.id))
    : LP.sort === 'az' ? nameOf(kind, a.id).localeCompare(nameOf(kind, b.id))
    : (!!b.draft - !!a.draft) || nameOf(kind, a.id).localeCompare(nameOf(kind, b.id)));
  const live = LP.tab === 'live';
  root.innerHTML = `
    <div class="cq-page__bar">
      <div class="cq-seg" role="tablist" aria-label="${LABEL[kind]} views">
        <button class="${live ? 'is-active' : ''}" data-lptab="live" role="tab" aria-selected="${live}">Live ${L}s</button>
        <button class="${live ? '' : 'is-active'}" data-lptab="templates" role="tab" aria-selected="${!live}">${LABEL[kind]} templates</button>
      </div>
      ${live ? `<div class="pg-bar__r">
        <label class="cq-search"><svg class="cq-ic" width="20" height="20" viewBox="0 0 20 20"><use href="#ds-search"/></svg>
          <input id="lpQ" class="cq-body2-reg" type="search" placeholder="Search live ${L}s" value="${esc(LP.q)}" aria-label="Search live ${L}s"></label>
        <a class="cq-btn cq-btn--tonal" href="#" target="_blank" rel="noopener noreferrer">New ${L}<svg class="cq-ic" width="16" height="16" viewBox="0 0 20 20"><use href="#ds-external"/></svg></a>
      </div>` : ''}
    </div>
    <div class="cq-page__content cq-scroll-y"><div class="${live ? 'vu' : 'tc'}">
      ${live ? `
      ${drafts.length ? `<div class="lp-callout cq-body2-reg"><span class="lp-draft">${drafts.length} draft${drafts.length > 1 ? 's' : ''}</span>Saved from Version updates to use newer versions. Open each draft to test it, then publish it as a new version.</div>` : ''}
      <div class="lp-toolbar">
        ${lpDrop('by', 'Created by: ' + (LP.by || 'Anyone'), [['', 'Anyone'], ...people.map(p => [p, p])], LP.by, 'data-lpby')}
        ${lpDrop('status', 'Status: ' + (LP.filter === 'drafts' ? `Drafts (${drafts.length})` : 'All'), LP_STATUS.map(([k, l]) => [k, k === 'drafts' ? `${l} (${drafts.length})` : l]), LP.filter, 'data-lpf')}
        ${lpDrop('sort', 'Sort by: ' + LP_SORTS.find(s => s[0] === LP.sort)[1], LP_SORTS, LP.sort, 'data-lpsort')}
      </div>
      <div class="vu-body lp-table">${lpHead()}${list.length ? list.map(lpRow).join('') : `<div class="vu-empty cq-body2-reg"><b>${LP.filter === 'drafts' ? 'No drafts' : 'Nothing matches'}</b>${LP.filter === 'drafts' ? 'Drafts saved from Version updates show up here.' : 'Try another search or filter.'}</div>`}</div>`
      : tcView()}
    </div></div>`;
  tcSide();
  const sc2 = root.querySelector('.cq-page__content'); if (sc2) sc2.scrollTop = top;
  const tq = root.querySelector('#tcQ'); if (tq && LP.focusTq) { tq.focus(); tq.setSelectionRange(tq.value.length, tq.value.length); }
  const q = root.querySelector('#lpQ');
  if (q && LP.focusQ) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}
function renderList() {
  const root = LP.root; if (!root) return;
  if (LP.bar && !LP.draftsOnly) return renderListBar();
  const kind = LP.kind, items = all(kind).slice().sort((a, b) => (!!b.draft - !!a.draft) || nameOf(kind, a.id).localeCompare(nameOf(kind, b.id)));
  const drafts = items.filter(e => e.draft);
  if (LP.draftsOnly) {
    root.hidden = !drafts.length;
    root.innerHTML = drafts.length ? `<div class="lp-strip"><div class="lp-strip__h"><b class="cq-body1-med">Drafts waiting to be tested</b><span class="cq-caption-reg">${drafts.length} saved from Version updates. Open one to test it and publish it as a new version.</span></div>
      <div class="vu-body lp-table">${lpHead()}${drafts.map(lpRow).join('')}</div></div>` : '';
    return;
  }
  const list = items.filter(e => (LP.filter === 'all' || e.draft) && (!LP.q || nameOf(kind, e.id).toLowerCase().includes(LP.q)));
  root.innerHTML = `
    ${drafts.length ? `<div class="lp-callout cq-body2-reg"><span class="lp-draft">${drafts.length} draft${drafts.length > 1 ? 's' : ''}</span>Saved from Version updates to use newer versions. Open each draft to test it, then publish it as a new version.</div>` : ''}
    <div class="vu-filters">
      <div class="vu-chips"><button class="vu-chip${LP.filter === 'all' ? ' is-on' : ''}" data-lpf="all">All ${items.length}</button><button class="vu-chip${LP.filter === 'drafts' ? ' is-on' : ''}" data-lpf="drafts">Drafts ${drafts.length}</button></div>
      <label class="cq-search vu-search"><svg class="cq-ic" width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="9" cy="9" r="5.5" stroke="currentColor" stroke-width="1.5"/><path d="m13.2 13.2 3.3 3.3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
        <input id="lpQ" class="cq-body2-reg" type="search" placeholder="Search ${LABEL[kind].toLowerCase()}s" value="${esc(LP.q)}" aria-label="Search"></label>
      <div class="lp-views" role="group" aria-label="View">
        <button class="lp-view${LP.view === 'grid' ? ' is-on' : ''}" data-lpview="grid" aria-label="Card view" aria-pressed="${LP.view === 'grid'}"><svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" stroke="currentColor" stroke-width="1.3"/><rect x="9" y="2.5" width="4.5" height="4.5" rx="1" stroke="currentColor" stroke-width="1.3"/><rect x="2.5" y="9" width="4.5" height="4.5" rx="1" stroke="currentColor" stroke-width="1.3"/><rect x="9" y="9" width="4.5" height="4.5" rx="1" stroke="currentColor" stroke-width="1.3"/></svg></button>
        <button class="lp-view${LP.view === 'list' ? ' is-on' : ''}" data-lpview="list" aria-label="List view" aria-pressed="${LP.view === 'list'}"><svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M5.5 4h8M5.5 8h8M5.5 12h8" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><circle cx="2.8" cy="4" r=".9" fill="currentColor"/><circle cx="2.8" cy="8" r=".9" fill="currentColor"/><circle cx="2.8" cy="12" r=".9" fill="currentColor"/></svg></button>
      </div>
    </div>
    ${LP.view === 'grid' && list.length ? `<div class="lp-grid">${list.map(lpCard).join('')}</div>` : ''}
    <div class="vu-body lp-table"${LP.view === 'grid' && list.length ? ' hidden' : ''}>${lpHead()}${list.length ? list.map(lpRow).join('') : `<div class="vu-empty cq-body2-reg"><b>${LP.filter === 'drafts' ? 'No drafts' : 'Nothing matches'}</b>${LP.filter === 'drafts' ? 'Drafts saved from Version updates show up here.' : 'Try another search.'}</div>`}</div>`;
  const q = root.querySelector('#lpQ');
  if (q && LP.focusQ) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}
/* card view: the same card as the Model hub's, for tools, agents and assistants */
const DOTS = '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="3.5" cy="8" r="1.2" fill="currentColor"/><circle cx="8" cy="8" r="1.2" fill="currentColor"/><circle cx="12.5" cy="8" r="1.2" fill="currentColor"/></svg>';
function lpCard(e) {
  const kind = LP.kind, l = latest(kind, e.id), d = e.draft, key = K(kind, e.id), cfg = d ? d.cfg : l.cfg;
  const uses = Object.keys(cfg.pins || {}).map(k => {
    const x = splitK(k), v = cfg.pins[k], lt = latest(x.kind, x.id), old = lt && v < lt.v;
    return `<span class="lp-pill${old ? ' is-old' : ''}" title="${old ? `Uses ${esc(tagOf(x.kind, x.id, v))} · ${esc(lt.tag)} is available` : 'The latest version'}">${esc(nameOf(x.kind, x.id))} ${esc(tagOf(x.kind, x.id, v))}</span>`;
  });
  return `<div class="lp-card${d ? ' has-draft' : ''}" data-lpcard="${key}" data-lpkey="${key}" role="button" tabindex="0">
    <span class="lp-card__top">
      <span class="lp-card__row">${logoOf(kind, e.id)}<b class="cq-body1-med">${esc(l.cfg.name)}</b><span class="lp-card__v">${esc(l.tag)}</span>${d ? `<span class="lp-draft">Draft ${esc(d.tag)}</span>` : ''}</span>
      <span class="lp-card__desc">${esc(l.cfg.desc || l.cfg.goal || '')}</span>
    </span>
    <span class="lp-card__bottom">
      <span class="lp-card__uses"><span class="lp-card__k">Uses</span>${uses.join('')}${uses.length ? '' : '<span class="lp-card__k">nothing yet</span>'}</span>
      <span class="lp-card__props">${d ? (draftBlockers(kind, e.id).length ? `<span class="lp-wait">Waits for ${esc(draftBlockers(kind, e.id).join(', '))}</span>` : `<button class="cq-btn cq-btn--primary cq-btn--sm" data-lpopen="${key}">Open draft</button>`) : ''}
        <span class="cq-avatar" title="Updated by ${esc(l.by)}">${esc((l.by || '?')[0])}</span>
        <button class="cq-icon-btn cq-icon-btn--sm lp-more" data-lpmore="${key}" aria-label="More actions for ${esc(l.cfg.name)}" aria-haspopup="menu">${DOTS}</button></span>
    </span>
  </div>`;
}
let lpMenuFor = null;
function lpMenu(btn, key) {
  let m = $id('lpMenu');
  if (!m) { m = document.createElement('div'); m.id = 'lpMenu'; m.className = 'cq lp-menu'; m.setAttribute('role', 'menu'); document.body.appendChild(m); }
  if (lpMenuFor === key && m.classList.contains('is-open')) { m.classList.remove('is-open'); lpMenuFor = null; return; }
  lpMenuFor = key;
  const x = splitK(key), e = ent(x.kind, x.id);
  m.innerHTML = `<button class="cq-option cq-body2-reg" data-lpact="edit">${e && e.draft ? 'Open draft' : 'Edit as new version'}</button>
    <button class="cq-option cq-body2-reg" data-lpact="dup">Duplicate</button>`;
  const r = btn.getBoundingClientRect();
  m.classList.add('is-open');
  m.style.left = Math.max(8, Math.min(r.right - m.offsetWidth, innerWidth - m.offsetWidth - 8)) + 'px';
  m.style.top = (r.bottom + 4 + m.offsetHeight > innerHeight ? r.top - m.offsetHeight - 4 : r.bottom + 4) + 'px';
}
document.addEventListener('click', e => {
  const m = $id('lpMenu'); if (!m || !m.classList.contains('is-open')) return;
  const a = e.target.closest('[data-lpact]');
  if (a) { const key = lpMenuFor; m.classList.remove('is-open'); lpMenuFor = null;
    if (a.dataset.lpact === 'edit') return openDraft(key);
    return toast(`Duplicated ${nameOf(splitK(key).kind, splitK(key).id)}.`); }
  if (!e.target.closest('[data-lpmore]')) { m.classList.remove('is-open'); lpMenuFor = null; }
});
/* the artifact panel: the same header and layout on every page */
let apP = null, apKey = null;
const apPill = (cfg, k) => { const x = splitK(k); return `<span class="ap-pill">${esc(nameOf(x.kind, x.id))} <b>${esc(tagOf(x.kind, x.id, cfg.pins[k]))}</b></span>`; };
function apDetails(kind, id) {
  const vs = vers(kind, id), l = vs[vs.length - 1], f = vs[0];
  return window.AP.details({ ver: l.tag, created: f.by, by: l.by, at: l.date });
}
const apVersions = (kind, id, sel) => ({ label: 'Versions', html: () => {
  const l = latest(kind, id), behind = dependents(kind, id).filter(d => d.usesV < l.v).length;
  return window.AP.versions(lineage(kind, id, { sel: sel != null ? sel : l.v }), behind ? `<button class="cq-btn cq-btn--tonal cq-btn--sm" data-apupd="${K(kind, id)}">Update ${behind} to ${esc(l.tag)}</button>` : '');
} });
document.addEventListener('click', e => {
  const u = e.target.closest('[data-apupd]'); if (!u) return;
  e.stopPropagation();
  const x = splitK(u.dataset.apupd);
  cascade(x.kind, x.id, { onClose: () => { host.onSync && host.onSync(); document.querySelectorAll('.ap-panel.is-open').forEach(() => {}); } });
}, true);
/* kinds that have a canvas builder: their panel's Configuration tab opens it */
const BUILT_KINDS = ['agent', 'automation', 'assistant'];
function apOpen(key) {
  if (!window.AP) return openDraft(key);
  const x = splitK(key), e = ent(x.kind, x.id); if (!e) return;
  apP = apP || (() => { const p = window.AP.panel('Details'); p.onClose = () => { apKey = null; document.querySelectorAll('[data-lpkey].is-selected').forEach(n => n.classList.remove('is-selected')); }; return p; })();
  apKey = key;
  document.querySelectorAll('[data-lpkey]').forEach(n => n.classList.toggle('is-selected', n.dataset.lpkey === key));
  const l = latest(x.kind, x.id), c = l.cfg, uses = Object.keys(c.pins || {}).map(k => apPill(c, k)).join('') || '—';
  const rows = x.kind === 'tool' ? [['Type', esc(TTYPE[c.ttype] || 'Tool')], ['Uses', uses], ...(c.prompt ? [['Prompt', esc(c.prompt), true]] : []), ...(c.endpoint ? [['Endpoint', esc(c.endpoint), true]] : [])]
    : [['Uses', uses], ...(c.desc ? [['Answers', esc(c.desc), true]] : [])];
  apP.open({ tags: [{ t: LABEL[x.kind] }, ...(e.draft ? [{ t: `Draft ${e.draft.tag}`, tone: 'cyan' }] : [])], logo: logoOf(x.kind, x.id), title: c.name, ver: l.tag, desc: c.desc || c.goal || '',
    key, tabs: [{ label: 'Configuration', html: () => window.AP.sec(`${LABEL[x.kind]} configuration`, rows, BUILT_KINDS.includes(x.kind) && window.AP.builder ? window.AP.builder(LABEL[x.kind]) : '') + apDetails(x.kind, x.id) }, apVersions(x.kind, x.id)] },
    { edit: () => openDraft(key), builder: () => { apP.close(); openDraft(key); }, duplicate: () => toast(`Duplicated ${c.name} as a new ${LABEL[x.kind].toLowerCase()}.`), delete: () => { apP.close(); toast(`Deleted ${c.name} and its versions.`); } });
}
const lpHead = () => `<div class="lp-row lp-head cq-caption-med"><span>Name</span><span>Uses</span><span>Last updated by</span><span></span></div>`;
function mountListPage(root, kind, o = {}) {
  Object.assign(LP, { root, kind, draftsOnly: !!o.draftsOnly, bar: !!o.bar });
  host.listKind = kind;
  host.onSync = renderList;
  root.addEventListener('click', e => {
    const tb = e.target.closest('[data-lptab]'); if (tb) { LP.tab = tb.dataset.lptab; LP.pop = null; return renderList(); }
    const pp = e.target.closest('[data-lppop]'); if (pp) { e.stopPropagation(); LP.pop = LP.pop === pp.dataset.lppop ? null : pp.dataset.lppop; return renderList(); }
    const by = e.target.closest('[data-lpby]'); if (by) { LP.by = by.dataset.lpby; LP.pop = null; return renderList(); }
    const so = e.target.closest('[data-lpsort]'); if (so) { LP.sort = so.dataset.lpsort; LP.pop = null; return renderList(); }
    const f = e.target.closest('[data-lpf]'); if (f) { LP.filter = f.dataset.lpf; LP.pop = null; return renderList(); }
    const vw = e.target.closest('[data-lpview]'); if (vw) { LP.view = vw.dataset.lpview; return renderList(); }
    const mo = e.target.closest('[data-lpmore]'); if (mo) { e.stopPropagation(); return lpMenu(mo, mo.dataset.lpmore); }

    const ed = e.target.closest('[data-lpedit]'); if (ed) { e.stopPropagation(); return openDraft(ed.dataset.lpedit); }
    const op = e.target.closest('button[data-lpopen]'); if (op) { e.stopPropagation(); return openDraft(op.dataset.lpopen); }
    const row = e.target.closest('[data-lpkey]');
    if (row && !e.target.closest('button')) { e.stopPropagation(); return LP.draftsOnly ? openDraft(row.dataset.lpkey) : apOpen(row.dataset.lpkey); }
  });
  document.addEventListener('click', e => { if (LP.pop && !e.target.closest('.cq-filter-group')) { LP.pop = null; renderList(); } });
  root.addEventListener('input', e => { if (e.target.id === 'tcQ') { LP.tq = e.target.value.trim().toLowerCase(); LP.focusTq = true; renderList(); LP.focusTq = false; } });
  root.addEventListener('input', e => { if (e.target.id === 'lpQ') { LP.q = e.target.value.trim().toLowerCase(); LP.focusQ = true; renderList(); LP.focusQ = false; } });
  renderList();
}

/* ══════════════════════════════════════════════════════════════
   VERSION LINEAGE · for the side panel
   Every version of an integration or model, newest first, joined by a
   line. Each one has a link to what uses it; the link opens that list.
   ══════════════════════════════════════════════════════════════ */
function lineage(kind, id, o = {}) {
  const vs = vers(kind, id), lt = latest(kind, id), deps = dependents(kind, id);
  const rows = vs.map(x => {
    const users = deps.filter(d => d.usesV === x.v);
    return { v: x.v, tag: x.tag, from: x.from != null ? x.from : (x.v > 1 ? x.v - 1 : null), date: x.date, by: x.by, note: x.note, live: x.v === lt.v, sel: o.sel === x.v,
      linuse: `${K(kind, id)}@${x.v}`,
      users: users.map(u => `<div class="lx-lin__u">${logoOf(u.kind, u.id)}<span class="nm"><b class="cq-body2-med">${esc(u.name)} <span class="lx-lin__vt">${esc(u.tag)}</span></b><span class="cq-caption-reg">${LABEL[u.kind]} ${esc(u.tag)} uses ${esc(nameOf(kind, id))} ${esc(x.tag)}</span></span></div>`) };
  });
  return window.AP && window.AP.tree ? window.AP.tree(rows, { key: K(kind, id) }) : '';
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-linuse]'); if (!b || b.closest('.ap-panel')) return;
  e.stopPropagation();
  const list = b.parentElement.querySelector(`[data-linlist="${b.dataset.linuse}"]`); if (!list) return;
  const open = list.hidden;
  list.hidden = !open;
  b.classList.toggle('is-open', open);
  b.setAttribute('aria-expanded', String(open));
}, true);


/* ══════════════════════════════════════════════════════════════
   VERSION UPDATES · a page of its own, linked from the profile menu
   "Needs review" lists everything that has a newer version while some of
   what uses it is still on an older one, with who is on which version.
   "Up to date" is the rest; "Activity" is what was published or put off.
   Pages share what they publish (see SYNC), so this page sees it all.
   ══════════════════════════════════════════════════════════════ */
const LOG = [];
const SRC_KINDS = ['integration', 'model', 'tool', 'agent', 'automation'];
/* source → the latest version it was marked reviewed at */
const DISMISS = {};
const upOpen = new Set();
const UP = { tab: 'review', kind: 'all', q: '', root: null };
const evKey = e => [e.type, e.kind, e.id, e.v || '', e.t].join('|');
function logEvent(ev) { LOG.unshift({ ...ev, t: Date.now() }); shareState(); refreshUpdates(); }
function sourceState(kind, id) {
  const l = latest(kind, id); if (!l) return null;
  const deps = dependents(kind, id);
  if (!deps.length) return null;
  const old = deps.filter(d => d.usesV < l.v), cur = deps.filter(d => d.usesV >= l.v);
  return { kind, id, l, deps, old, cur };
}
function updateSources() {
  const seen = new Map(LOG.map((e, i) => [K(e.kind, e.id), i]).reverse());
  const list = SRC_KINDS.flatMap(k => all(k).map(e => sourceState(k, e.id)).filter(Boolean));
  const rank = s => seen.has(K(s.kind, s.id)) ? seen.get(K(s.kind, s.id)) : 1e6;
  list.sort((a, b) => rank(a) - rank(b) || SRC_KINDS.indexOf(a.kind) - SRC_KINDS.indexOf(b.kind) || nameOf(a.kind, a.id).localeCompare(nameOf(b.kind, b.id)));
  return { pending: list.filter(s => s.old.length && !(DISMISS[K(s.kind, s.id)] >= s.l.v)), done: list.filter(s => !s.old.length) };
}
const ago = t => { const s = Math.round((Date.now() - t) / 1000); return s < 45 ? 'Just now' : s < 3600 ? `${Math.round(s / 60)} min ago` : `${Math.round(s / 3600)} h ago`; };
const KIND_TABS = [['all', 'All'], ['integration', 'Integrations'], ['model', 'Models'], ['tool', 'Tools'], ['agent', 'Agents'], ['automation', 'Automations']];
const matchQ = s => !UP.q || [nameOf(s.kind, s.id), ...s.deps.map(d => d.name)].some(n => n.toLowerCase().includes(UP.q));
/* who published the version in use, with who first made it underneath */
const vuBy = (kind, id) => { const vs = vers(kind, id), l = vs[vs.length - 1] || {}, f = vs[0] || {};
  return `<span class="vu-by"><span class="cq-body2-reg">${esc(l.by || '—')}</span><span class="cq-caption-reg">Created by ${esc(f.by || '—')}</span></span>`; };
function vuRow(s, k) {
  const key = K(s.kind, s.id), open = upOpen.has(key), n = s.deps.length, pct = Math.round(s.cur.length / n * 100);
  const dep = (d, i, list) => {
    const dk = K(d.kind, d.id), dr = ent(d.kind, d.id) && ent(d.kind, d.id).draft, old = d.usesV < s.l.v;
    const st = dr && old ? `<span class="vu-st is-draft cq-body2-reg"><i></i>Draft ${esc(dr.tag)} saved</span>`
      : `<span class="vu-st cq-body2-reg"><i></i>${old ? 'Older version' : 'Latest'}</span>`;
    const act = !old ? '<span class="vu-act"></span>'
      : `<span class="vu-act"><button class="cq-btn cq-btn--tonal cq-btn--sm" data-upupd="${dk}|${key}">${dr ? (draftBlockers(d.kind, d.id).length ? 'Waits for a draft' : 'Open draft') : 'Update'}</button></span>`;
    return `<div class="vu-grid vu-dep${old ? ' is-old' : ''}${i === list.length - 1 ? ' is-last' : ''}">
      <span class="vu-tree"></span>
      <span class="vu-src">${logoOf(d.kind, d.id)}<span class="nm"><b class="cq-body1-med">${esc(d.name)} <span class="vu-tag">${esc(d.tag)}</span></b><span class="cq-caption-reg">${LABEL[d.kind]}</span></span></span>
      ${vuBy(d.kind, d.id)}
      <span class="vu-uses"><span class="vu-tag">${esc(tagOf(s.kind, s.id, d.usesV))}</span></span>
      ${st}${act}
    </div>`;
  };
  const kids = [...s.old, ...s.cur];
  return `<section class="vu-row${open ? ' is-open' : ''}" style="--i:${k}">
    <div class="vu-grid vu-row__main" data-uptoggle="${key}" role="button" tabindex="0" aria-expanded="${open}">
      <span class="vu-chev"><svg width="14" height="14" viewBox="0 0 16 16"><path d="M6 4l4 4-4 4" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      <span class="vu-src">${logoOf(s.kind, s.id)}<span class="nm"><b class="cq-body1-med">${esc(nameOf(s.kind, s.id))} <span class="vu-tag">${esc(s.l.tag)}</span></b><span class="cq-caption-reg">${LABEL[s.kind]} · ${esc(s.l.tag)} is the latest, published ${esc(s.l.date)}</span></span></span>
      ${vuBy(s.kind, s.id)}
      <span class="vu-prog"><span class="vu-bar"><i style="width:${pct}%"></i></span><span class="cq-caption-reg"><b>${s.cur.length} of ${n}</b> on ${esc(s.l.tag)}</span></span>
      <span class="vu-left cq-body2-reg is-old">${s.old.length} on an older version</span>
      <span class="vu-act"><button class="cq-btn cq-btn--ghost cq-btn--sm vu-finish" data-upfinish="${key}" title="Remove it from this list. What's still on an older version stays as it is.">Finish review</button></span>
    </div>
    ${open ? `<div class="vu-deps">
      <div class="vu-grid vu-dep vu-dep--h cq-caption-med"><span></span><span>Used by</span><span>Last updated by</span><span>Uses version</span><span>Status</span><span></span></div>
      ${kids.map(dep).join('')}
    </div>` : ''}
  </section>`;
}
function renderUpdates() {
  const root = UP.root; if (!root) return;
  const { pending } = updateSources();
  const behind = new Set(pending.flatMap(s => s.old.map(d => K(d.kind, d.id))));
  const drafts = allDrafts();
  root.querySelector('#vuStats').innerHTML = `
    <div class="vu-stat"><span class="cq-caption-reg">To review</span><b>${pending.length}</b><span class="cq-caption-reg">have a newer version some of their users aren’t on</span></div>
    <div class="vu-stat is-warn"><span class="cq-caption-reg">On an older version</span><b>${behind.size}</b><span class="cq-caption-reg">tools, agents, assistants and automations</span></div>
    <div class="vu-stat is-draft"><span class="cq-caption-reg">Drafts to test</span><b>${drafts.length}</b><span class="cq-caption-reg">saved to use a newer version, not published yet</span></div>`;
  root.querySelector('#vuKinds').innerHTML = KIND_TABS.map(([id, l]) => {
    const n = id === 'all' ? pending.length : pending.filter(s => s.kind === id).length;
    return `<button class="vu-chip${UP.kind === id ? ' is-on' : ''}" data-upkind="${id}">${l}<span>${n}</span></button>`;
  }).join('');
  const box = root.querySelector('#vuBody');
  const list = pending.filter(s => (UP.kind === 'all' || s.kind === UP.kind) && matchQ(s));
  const head = `<div class="vu-grid vu-head cq-caption-med"><span></span><span>Artifact</span><span>Last updated by</span><span>Adoption of the latest version</span><span>Still behind</span><span></span></div>`;
  box.innerHTML = list.length ? head + list.map(vuRow).join('')
    : `<div class="vu-empty cq-body2-reg"><b>${pending.length ? 'Nothing matches' : 'Nothing to review'}</b>${pending.length ? 'Try another type or search.' : 'Everything uses the latest version of what it depends on, or has been reviewed.'}</div>`;
}
function refreshUpdates() { if (UP.root) renderUpdates(); }
function mountUpdatesPage(root) {
  UP.root = root;
  root.innerHTML = `
    <div class="vu-stats" id="vuStats"></div>
    <div class="vu-filters" id="vuFilters">
      <div class="vu-chips" id="vuKinds"></div>
      <label class="cq-search vu-search"><svg class="cq-ic" width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="9" cy="9" r="5.5" stroke="currentColor" stroke-width="1.5"/><path d="m13.2 13.2 3.3 3.3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
        <input id="vuQ" class="cq-body2-reg" type="search" placeholder="Search by name" aria-label="Search versions"></label>
    </div>
    <div class="vu-body" id="vuBody"></div>`;
  root.querySelector('#vuQ').addEventListener('input', e => { UP.q = e.target.value.trim().toLowerCase(); renderUpdates(); });
  root.addEventListener('click', e => {
    const c = e.target.closest('[data-upkind]'); if (c) { UP.kind = c.dataset.upkind; return renderUpdates(); }
    const f = e.target.closest('[data-upfinish]');
    if (f) {
      e.stopPropagation();
      const k = f.dataset.upfinish, x = splitK(k), s = sourceState(x.kind, x.id);
      DISMISS[k] = latest(x.kind, x.id).v; upOpen.delete(k); shareState();
      const row = f.closest('.vu-row');
      const done = () => { renderUpdates(); toast(`Finished reviewing ${nameOf(x.kind, x.id)} ${latest(x.kind, x.id).tag}.${s && s.old.length ? ` ${s.old.length} stay on an older version.` : ''}`); };
      if (row && motionOn()) { row.classList.add('is-leaving'); setTimeout(done, 260); } else done();
      return;
    }
    const u = e.target.closest('[data-upupd]');
    if (u) {
      e.stopPropagation();
      const [dk, sk] = u.dataset.upupd.split('|'), d = splitK(dk), s = splitK(sk);
      if (ent(d.kind, d.id) && ent(d.kind, d.id).draft) return openDraft(dk);
      return openUpdate(d.kind, d.id, { pins: { [sk]: latest(s.kind, s.id).v }, onPublish: () => refreshUpdates(), onDraft: () => refreshUpdates() });
    }
    const g = e.target.closest('[data-uptoggle]');
    if (g) { const k = g.dataset.uptoggle; upOpen.has(k) ? upOpen.delete(k) : upOpen.add(k); renderUpdates(); }
  });
  root.addEventListener('keydown', e => { const g = e.target.closest('[data-uptoggle]'); if (g && e.target === g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); g.click(); } });
  renderUpdates();
}
/* a nudge toward the profile menu, where Version updates lives */
function pulseBell() {
  const a = document.querySelector('.cq-pm-trigger'); if (!a || !motionOn()) return;
  a.classList.remove('lx-up__pulse'); void a.offsetWidth; a.classList.add('lx-up__pulse');
}

/* ── SYNC: each page is its own frame, so what one publishes is shared
   through the shell and replayed by the others ── */
let PUBS = [];
const pubKey = p => `${p.kind}:${p.id}@${p.ver.v}`;
const appliedPubs = new Set();
function shareState() { if (window.parent !== window) parent.postMessage({ cqShare: { lxPubs: PUBS, lxLog: LOG, lxDrafts: DR, lxDismiss: DISMISS } }, '*'); }
function recordPub(kind, id, ver) {
  const p = { kind, id, ver: clone(ver) };
  if (appliedPubs.has(pubKey(p))) return;
  appliedPubs.add(pubKey(p)); PUBS.push(p);
  logEvent({ type: 'publish', kind, id, v: ver.v });
}
function applyShared(sh) {
  let changed = false;
  (sh.lxPubs || []).forEach(p => {
    const key = pubKey(p); if (appliedPubs.has(key)) return;
    appliedPubs.add(key); PUBS.push(p);
    if (p.kind === 'integration' && host.intg && host.intg.apply) { if (host.intg.apply(p.id, clone(p.ver))) changed = true; return; }
    const e = ent(p.kind, p.id); if (!e || e.versions.some(x => x.v === p.ver.v)) return;
    e.versions.push(clone(p.ver)); e.versions.sort((a, b) => a.v - b.v);
    changed = true;
    host.onChange && host.onChange(p.kind, p.id, p.ver.v);
  });
  Object.entries(sh.lxDrafts || {}).forEach(([k, r]) => {
    if (DR[k] && DR[k].t >= r.t) return;
    DR[k] = r; const x = splitK(k), e = ent(x.kind, x.id);
    if (e) { e.draft = r.d ? clone(r.d) : null; changed = true; }
  });
  Object.entries(sh.lxDismiss || {}).forEach(([k, v]) => { if (!(DISMISS[k] >= v)) { DISMISS[k] = v; changed = true; } });
  const have = new Set(LOG.map(evKey));
  (sh.lxLog || []).forEach(ev => { if (!have.has(evKey(ev))) { LOG.push(ev); have.add(evKey(ev)); changed = true; } });
  LOG.sort((a, b) => b.t - a.t);
  if (changed) { host.onSync && host.onSync(); refreshUpdates(); }
}
window.addEventListener('message', e => { const sh = e.data && e.data.cqShared; if (sh && (sh.lxPubs || sh.lxLog || sh.lxDrafts || sh.lxDismiss)) applyShared(sh); });

/* ══════════════════════════════════════════════════════════════
   EDITORS — the full update for each kind
   ══════════════════════════════════════════════════════════════ */
function openUpdate(kind, id, o) {
  if (kind === 'tool') return openTool(id, o);
  if (kind === 'agent') return openAgent(id, o);
  return openMini(kind, id, o);
}
/* the draft every editor starts from: a saved draft, or the latest version with the new pins */
function startDraft(kind, id, o) {
  const e = ent(kind, id), base = latest(kind, id);
  const d = e.draft ? clone(e.draft) : { tag: o.tag || 'v' + (base.v + 1), cfg: clone(base.cfg), step: 1 };
  if (o.pins) Object.assign(d.cfg.pins, o.pins);
  return { kind, id, base, d, o, tested: false, testing: false };
}
function saveDraft(st, step) {
  setDraft(st.kind, st.id, { tag: (st.d.tag || '').trim(), note: (st.d.note || '').trim(), cfg: clone(st.d.cfg), step, lxLevel: st.o.level, savedAt: today() });
  toast(`Saved a draft of ${st.d.cfg.name}. Continue it from this list.`);
  st.o.onDraft && st.o.onDraft();
}
function finishPublish(st) {
  const note = Object.entries(st.d.cfg.pins).filter(([k, v]) => st.base.cfg.pins[k] !== v).map(([k, v]) => { const x = splitK(k); return `${nameOf(x.kind, x.id)} ${tagOf(x.kind, x.id, v)}`; });
  const v = publishVersion(st.kind, st.id, st.d.tag.trim(), st.d.cfg, (st.d.note || '').trim() || (note.length ? 'Moved to ' + note.join(', ') : 'Updated'));
  toast(`Published ${st.d.cfg.name} ${st.d.tag.trim()}.`);
  st.o.onPublish && st.o.onPublish(v);
}
/* A pinned dependency: name, version picker, and v2 → v3 when it changed */
const CHIP_X = '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
/* Selected items of a multi-select, shown as chips under the field. Pinned artifacts get a tiny version picker. */
function pinChip(st, key, rmAttr) {
  const x = splitK(key), cur = st.d.cfg.pins[key], vs = vers(x.kind, x.id), lt = latest(x.kind, x.id), nm = nameOf(x.kind, x.id);
  return `<span class="cq-chip" title="${esc(nm)}"><span class="cq-chip__ic">${logoOf(x.kind, x.id)}</span><span class="cq-chip__n">${esc(nm)}</span>
    <span class="cq-chip__ver"><select data-pin="${key}" aria-label="${esc(nm)} version" title="${cur === lt.v ? 'Latest version' : 'A newer version is available: ' + esc(lt.tag)}">${vs.map(z => `<option value="${z.v}"${z.v === cur ? ' selected' : ''}>${esc(z.tag)}</option>`).join('')}</select></span>
    <button type="button" class="cq-chip__x" ${rmAttr}="${key}" aria-label="Remove ${esc(nm)}">${CHIP_X}</button></span>`;
}
function pinRow(st, key, opts = {}) {
  const x = splitK(key), cur = st.d.cfg.pins[key], was = st.base.cfg.pins[key];
  const vs = vers(x.kind, x.id), lt = latest(x.kind, x.id);
  return `<div class="lx-pin">
    ${logoOf(x.kind, x.id)}
    <span class="lx-pin__n cq-body2-reg"><span>${esc(nameOf(x.kind, x.id))}${was != null && cur !== was ? ` <span class="cq-badge lx-pin__b" data-tone="blue">${esc(tagOf(x.kind, x.id, was))} → ${esc(tagOf(x.kind, x.id, cur))}</span>` : ''}</span>${opts.sub ? `<span class="cq-caption-reg vx-hint">${esc(opts.sub)}</span>` : ''}</span>
    <div class="cq-control lx-pin__sel"><select data-pin="${key}" aria-label="${esc(nameOf(x.kind, x.id))} version">${vs.map(z => `<option value="${z.v}"${z.v === cur ? ' selected' : ''}>${esc(z.tag)}${z.v === lt.v ? ' (latest)' : ''}</option>`).join('')}</select>${CHEV}</div>
    ${opts.remove ? `<button class="cq-icon-btn lx-pin__x" data-unpin="${key}" aria-label="Remove ${esc(nameOf(x.kind, x.id))}"><svg width="14" height="14"><use href="#ag-i-x"/></svg></button>` : ''}
  </div>`;
}
const pinsOf = (cfg, kind) => Object.keys(cfg.pins).filter(k => k.startsWith(kind + ':'));
const tagField = (st, id) => {
  const err = tagTaken(st.kind, st.id, st.d.tag) ? `${st.d.tag.trim()} is already used by an earlier version. Pick a different tag.` : '';
  return `<div class="cq-field"><label class="cq-field__label" for="${id}">Version tag<span class="vx-req">*</span></label>
    <div class="cq-control vx-tagctl">${TAG_IC}<input id="${id}" data-f="tag" value="${esc(st.d.tag)}" placeholder="e.g. ${nextTag(st.kind, st.id)}" autocomplete="off"></div>
    <span class="cq-caption-reg ${err ? 'vx-err' : 'vx-hint'}" data-tagmsg>${err || `Must be unique. Current version: ${esc(st.base.tag)}.`}</span></div>` + noteField(st, id + 'Note');
};
/* What changed in this version — shown in the version history. Optional: left empty, the history says what moved. */
let NOTE_ST = null;
const noteField = (st, id) => {
  NOTE_ST = st;
  return `<div class="cq-field lx-vnote"><label class="cq-field__label" for="${id}">What changed <span class="lx-opt">Optional</span></label>
    <div class="cq-control cq-control--textarea"><textarea id="${id}" data-vnote rows="2" maxlength="160" placeholder="e.g. Tighter output format and a longer timeout">${esc(st.d.note || '')}</textarea></div>
    <span class="cq-caption-reg vx-hint">Shown in the version history so others know what’s different in this version.</span></div>`;
};
document.addEventListener('input', e => { if (e.target.matches && e.target.matches('[data-vnote]') && NOTE_ST) NOTE_ST.d.note = e.target.value; }, true);
const tagMissing = st => !(st.d.tag || '').trim() ? 'Add a version tag' : tagTaken(st.kind, st.id, st.d.tag) ? 'Pick a version tag that isn’t already used' : '';
function refreshTagMsg(scope, st) {
  const m = scope.querySelector('[data-tagmsg]'); if (!m) return;
  const err = tagTaken(st.kind, st.id, st.d.tag);
  m.className = 'cq-caption-reg ' + (err ? 'vx-err' : 'vx-hint');
  m.textContent = err ? `${st.d.tag.trim()} is already used by an earlier version. Pick a different tag.` : `Must be unique. Current version: ${st.base.tag}.`;
}

/* ── Tool · Figma tool configuration modal ── */
let tl = null;
function openTool(id, o) {
  tl = startDraft('tool', id, o);
  tl.step = tl.d.step || 1;
  $id('lxToolType').innerHTML = `<span class="lx-kic" data-k="tool">${ICON.tool}</span>`;
  $id('lxToolTitle').textContent = `${TTYPE[tl.d.cfg.ttype]} · ${tl.base.cfg.name}`;
  $id('lxToolFrom').textContent = ent('tool', id).draft ? `Draft ${tl.d && tl.d.tag ? tl.d.tag : 'v1'}` : `From ${tl.base.tag} → new version`;
  renderTool();
  $id('lxToolScrim').classList.add('is-open');
  $id('lxToolScrim').setAttribute('aria-hidden', 'false');
  setTimeout(() => { const t = $id('lxTlTag'); t && t.focus(); }, 40);
}
function closeTool() { tl = null; $id('lxToolScrim').classList.remove('is-open'); $id('lxToolScrim').setAttribute('aria-hidden', 'true'); }
const stepIc = s => s === 'done'
  ? `<svg class="vx-step-ic" viewBox="0 0 14 14"><circle cx="7" cy="7" r="7" fill="var(--green-500, #22a447)"/><path d="M4.2 7.2l1.9 1.9 3.7-4.2" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  : `<svg class="vx-step-ic" viewBox="0 0 14 14"><circle cx="7" cy="7" r="6" fill="none" stroke="${s === 'current' ? 'var(--text-coloured-blue)' : 'var(--strokes-icon-default)'}" stroke-width="1.4" stroke-dasharray="${s === 'current' ? '3 2' : '2 2'}"/></svg>`;
const radioCards = (name, opts, cur) => `<div class="lx-rcards">${opts.map(op => `
  <label class="lx-rcard${op === cur ? ' is-on' : ''}"><input type="radio" name="${name}" value="${esc(op)}" data-f="${name}"${op === cur ? ' checked' : ''}><span class="dot"></span><span>${esc(op)}</span></label>`).join('')}</div>`;
const TABLES = ['Finance data', '2026_Report analysis', '2024-2025 Financial data', 'Marketing insights', 'Q1_2026 Campaign review', '2025 Market trends summary', 'Sales figures', 'Monthly sales tracker', '2024-2025 Revenue comparison'];
function toolConfigHTML() {
  const c = tl.d.cfg, intg = pinsOf(c, 'integration'), mdl = pinsOf(c, 'model');
  const box = (ic, title, inner, req) => `<div class="lx-box"><span class="lx-box__h cq-body2-med">${ic}${title}${req ? '<span class="vx-req">*</span>' : ''}</span>${inner}</div>`;
  const modelBox = mdl.length ? box(ICON.model, 'Model selection', mdl.map(k => pinRow(tl, k)).join(''), true) : '';
  if (c.ttype === 'prompt') return `
    ${modelBox}
    ${intg.length ? box(ICON.integration, 'Integration', intg.map(k => pinRow(tl, k)).join(''), true) : ''}
    <div class="cq-field"><label class="cq-field__label">Prompt<span class="vx-req">*</span></label>
      <div class="cq-control cq-control--textarea lx-ta"><textarea data-f="prompt" placeholder="Enter your prompt">${esc(c.prompt)}</textarea></div>
      <span class="cq-caption-reg vx-hint">Write your detailed prompt. Use placeholders like {input_text} for variables.</span></div>
    ${box('', 'Output structure <span class="vx-hint" style="font-weight:400">(Optional)</span>', `
      <label class="vx-box vx-togglebox lx-inner"><span class="vx-togglebox__t"><span class="cq-body2-reg vx-strong">Pydantic</span><span class="cq-caption-reg vx-hint">Structures LLM output into typed fields. Without Pydantic, output is raw text.</span></span>
        <input type="checkbox" class="vx-switch" data-f="pydantic" ${c.pydantic === 'true' ? 'checked' : ''}></label>
      ${c.pydantic === 'true' ? `<div class="cq-field"><label class="cq-field__label">Class name<span class="vx-req">*</span></label><div class="cq-control"><input data-f="className" value="${esc(c.className)}" placeholder="Enter class name"></div></div>` : ''}`)}`;
  if (c.ttype === 'app') return `
    <div class="cq-field"><label class="cq-field__label">Select integration<span class="vx-req">*</span></label>${intg.map(k => pinRow(tl, k)).join('')}</div>
    <div class="cq-field"><label class="cq-field__label">${/slack/.test(c.name) ? 'Channel' : 'Folder or path'}<span class="vx-req">*</span></label><div class="cq-control"><input data-f="folder" value="${esc(c.folder)}"></div>
      <span class="cq-caption-reg vx-hint">Limit the tool to one folder, path or channel.</span></div>
    ${box('<svg width="16" height="16"><use href="#ag-i-model"/></svg>', 'Choose action type', `${radioCards('actionType', /slack/.test(c.name) ? ['Post message', 'Update message'] : ['Search', 'Upload', 'Download'], c.actionType)}
      <span class="cq-field__label">Action<span class="vx-req">*</span></span>${radioCards('action', /slack/.test(c.name) ? ['Thread replies', 'New post each time'] : ['Exact match', 'Newest first', 'All matches'], c.action)}`, true)}`;
  if (c.ttype === 'nl2sql') return `
    ${modelBox}
    ${box(ICON.integration, 'Knowledge base', `${radioCards('kb', ['Upload CSV', 'Connect Database'], 'Connect Database')}
      <span class="cq-field__label">Database<span class="vx-req">*</span></span>${intg.map(k => pinRow(tl, k)).join('')}`, true)}
    ${box('<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2" y="3" width="12" height="10" rx="1.5" stroke="currentColor" stroke-width="1.4"/><path d="M2 6.5h12M6.5 6.5V13" stroke="currentColor" stroke-width="1.4"/></svg>', 'Select tables from database', `<div class="lx-tables">${TABLES.map(t => `
      <label class="lx-tbl${(c.tables || []).includes(t) ? ' is-on' : ''}"><input type="checkbox" data-table="${esc(t)}"${(c.tables || []).includes(t) ? ' checked' : ''}><span class="cq-checkbox${(c.tables || []).includes(t) ? ' is-checked' : ''}">${CHK}</span>${esc(t)}</label>`).join('')}</div>`, true)}`;
  return `
    <div class="cq-field"><label class="cq-field__label">Endpoint<span class="vx-req">*</span></label><div class="cq-control"><input data-f="endpoint" value="${esc(c.endpoint)}"></div></div>
    ${box('', 'Method', radioCards('method', ['GET', 'POST'], c.method), true)}
    ${modelBox}`;
}
function renderTool() {
  const s1 = tl.step === 1 ? 'current' : 'done';
  $id('lxTlStep1').innerHTML = `${stepIc(s1)}1. Basic details`;
  $id('lxTlStep2').innerHTML = `${stepIc(tl.step === 2 ? 'current' : 'todo')}2. Configuration`;
  $id('lxTlStep1').className = tl.step === 1 ? 'is-active' : 'is-done';
  $id('lxTlStep2').className = tl.step === 2 ? 'is-active' : '';
  const c = tl.d.cfg;
  $id('lxToolForm').innerHTML = tl.step === 1 ? `
    <div class="cq-field"><label class="cq-field__label">Tool name<span class="vx-req">*</span></label><div class="cq-control"><input data-f="name" value="${esc(c.name)}"></div></div>
    <div class="cq-field"><label class="cq-field__label">Description<span class="vx-req">*</span></label><div class="cq-control cq-control--textarea"><textarea data-f="desc">${esc(c.desc)}</textarea></div></div>
    ${tagField(tl, 'lxTlTag')}` : toolConfigHTML() + (tl.tested ? `<div class="vx-ok">${OKDOT}Test passed · ran with a sample input in 0.8s</div>` : '');
  toolFoot();
}
function toolMissing() {
  const c = tl.d.cfg;
  if (!String(c.name || '').trim()) return 'Tool name is required';
  const t = tagMissing(tl); if (t) return t;
  if (tl.step === 1) return '';
  if (c.ttype === 'prompt' && !String(c.prompt || '').trim()) return 'Prompt is required';
  if (c.ttype === 'nl2sql' && !(c.tables || []).length) return 'Select at least one table';
  return '';
}
function toolFoot() {
  const p = $id('lxTlPrimary'), m = toolMissing();
  $id('lxTlBack').hidden = tl.step === 1;
  $id('lxTlNote').textContent = m || (tl.step === 2 && !tl.tested ? 'Test the tool before you publish' : tl.tested ? 'Test passed' : '');
  p.disabled = !!m || tl.testing;
  p.innerHTML = tl.step === 1 ? 'Next' : tl.testing ? '<span class="vx-spin"></span>Testing…' : tl.tested ? `Publish ${esc(tl.d.tag.trim())}` : 'Test';
}
function toolSet(t) {
  const c = tl.d.cfg;
  if (t.dataset.pin) { c.pins[t.dataset.pin] = Number(t.value); tl.tested = false; return renderTool(); }
  if (t.dataset.table != null) { const list = new Set(c.tables || []); t.checked ? list.add(t.dataset.table) : list.delete(t.dataset.table); c.tables = [...list]; tl.tested = false; return renderTool(); }
  const f = t.dataset.f; if (!f) return;
  if (f === 'tag') { tl.d.tag = t.value; refreshTagMsg($id('lxToolForm'), tl); return toolFoot(); }
  c[f] = t.type === 'checkbox' ? String(t.checked) : t.value;
  tl.tested = false;
  if (t.type === 'radio' || t.type === 'checkbox') return renderTool();
  toolFoot();
}
$id('lxToolForm').addEventListener('input', e => { if (tl && e.target.type !== 'radio' && e.target.type !== 'checkbox' && e.target.tagName !== 'SELECT') toolSet(e.target); });
$id('lxToolForm').addEventListener('change', e => { if (tl && (e.target.type === 'radio' || e.target.type === 'checkbox' || e.target.tagName === 'SELECT')) toolSet(e.target); });
$id('lxTlStep1').addEventListener('click', () => { if (tl) { tl.step = 1; renderTool(); } });
$id('lxTlStep2').addEventListener('click', () => { if (tl && !toolMissing()) { tl.step = 2; renderTool(); } });
$id('lxTlBack').addEventListener('click', () => { if (tl) { tl.step = 1; renderTool(); } });
$id('lxTlClose').addEventListener('click', closeTool);
$id('lxTlDraft').addEventListener('click', () => { if (!tl) return; const st = tl; closeTool(); saveDraft(st, st.step); });
$id('lxTlPrimary').addEventListener('click', () => {
  if (!tl || $id('lxTlPrimary').disabled) return;
  if (tl.step === 1) { tl.step = 2; return renderTool(); }
  if (!tl.tested && panelTests()) { const st = tl; return openTestPanel({ kind: 'tool', id: st.kind === 'tool' ? st.id : st.id, cfg: st.d.cfg, tag: st.d.tag.trim(), sub: 'Draft', onPass: (i, tag) => { if (tl !== st) return; tl.d.tag = tag; tl.tested = true; renderTool(); },
    onPublish: (i, tag) => { if (tl !== st) return; tl.d.tag = tag; tl.tested = true; renderTool(); $id('lxTlPrimary').click(); } }); }
  if (!tl.tested) {
    tl.testing = true; toolFoot();
    const token = tl;
    setTimeout(() => { if (tl !== token) return; tl.testing = false; tl.tested = true; renderTool(); }, 900);
    return;
  }
  buttonPublish($id('lxTlPrimary'), () => { const st = tl; if (!st) return; closeTool(); finishPublish(st); });
});

/* ── Automation and assistant · name, version tag, what it uses ── */
let mi = null;
function openMini(kind, id, o) {
  mi = startDraft(kind, id, o);
  $id('lxMiniIc').innerHTML = `<span class="lx-kic" data-k="${kind}">${ICON[kind]}</span>`;
  $id('lxMiniTitle').textContent = `Update ${mi.base.cfg.name}`;
  $id('lxMiniFrom').textContent = ent(kind, id).draft ? `Draft ${mi.d && mi.d.tag ? mi.d.tag : 'v1'}` : `From ${mi.base.tag} → new version`;
  renderMini();
  $id('lxMiniScrim').classList.add('is-open');
  $id('lxMiniScrim').setAttribute('aria-hidden', 'false');
  setTimeout(() => { const t = $id('lxMiTag'); t && t.focus(); }, 40);
}
function closeMini() { mi = null; $id('lxMiniScrim').classList.remove('is-open'); $id('lxMiniScrim').setAttribute('aria-hidden', 'true'); }
function renderMini() {
  const c = mi.d.cfg, depKind = mi.kind === 'automation' ? 'agent' : 'model';
  const moved = pinsOf(c, depKind).filter(k => c.pins[k] !== mi.base.cfg.pins[k]).map(k => { const x = splitK(k); return `<b>${esc(nameOf(x.kind, x.id))}</b> was updated to ${esc(tagOf(x.kind, x.id, c.pins[k]))}`; });
  $id('lxMiniForm').innerHTML = `
    ${moved.length ? `<p class="cq-body2-reg lx-moved">${moved.join(' and ')}. Publishing saves ${esc(c.name)} as a new version that uses ${moved.length > 1 ? 'them' : 'it'}.</p>` : ''}
    <div class="cq-field"><label class="cq-field__label">${LABEL[mi.kind]} name<span class="vx-req">*</span></label><div class="cq-control"><input data-f="name" value="${esc(c.name)}"></div></div>
    ${tagField(mi, 'lxMiTag')}
    <div class="lx-box"><span class="lx-box__h cq-body2-med">${ICON[depKind]}${depKind === 'agent' ? 'Agents in this automation' : 'Model'}</span>
      ${pinsOf(c, depKind).map(k => pinRow(mi, k)).join('')}</div>
    ${mi.tested ? `<div class="vx-ok">${OKDOT}Test passed · ${mi.kind === 'automation' ? `${pinsOf(c, 'agent').length + 1} steps ran in 3.4s` : 'answered the sample question in 1.1s'}</div>` : ''}`;
  miniFoot();
}
function miniFoot() {
  const m = !String(mi.d.cfg.name || '').trim() ? 'Name is required' : tagMissing(mi);
  const p = $id('lxMiPrimary');
  $id('lxMiNote').textContent = m || (mi.tested ? 'Test passed' : `Test the ${LABEL[mi.kind].toLowerCase()} before you publish`);
  p.disabled = !!m || mi.testing;
  p.innerHTML = mi.testing ? '<span class="vx-spin"></span>Testing…' : mi.tested ? `Publish ${esc(mi.d.tag.trim())}` : 'Test';
}
$id('lxMiniForm').addEventListener('input', e => {
  if (!mi) return; const f = e.target.dataset.f; if (!f) return;
  if (f === 'tag') { mi.d.tag = e.target.value; refreshTagMsg($id('lxMiniForm'), mi); } else mi.d.cfg[f] = e.target.value;
  miniFoot();
});
$id('lxMiniForm').addEventListener('change', e => { if (mi && e.target.dataset.pin) { mi.d.cfg.pins[e.target.dataset.pin] = Number(e.target.value); mi.tested = false; renderMini(); } });
$id('lxMiClose').addEventListener('click', closeMini);
$id('lxMiDraft').addEventListener('click', () => { if (!mi) return; const st = mi; closeMini(); saveDraft(st, 1); });
$id('lxMiPrimary').addEventListener('click', () => {
  if (!mi || $id('lxMiPrimary').disabled) return;
  if (!mi.tested && panelTests()) { const st = mi; return openTestPanel({ kind: st.kind, id: st.id, cfg: st.d.cfg, tag: st.d.tag.trim(), sub: 'Draft', onPass: (i, tag) => { if (mi !== st) return; mi.d.tag = tag; mi.tested = true; renderMini(); },
    onPublish: (i, tag) => { if (mi !== st) return; mi.d.tag = tag; mi.tested = true; renderMini(); $id('lxMiPrimary').click(); } }); }
  if (!mi.tested) {
    mi.testing = true; miniFoot();
    const token = mi;
    setTimeout(() => { if (mi !== token) return; mi.testing = false; mi.tested = true; renderMini(); }, 1000);
    return;
  }
  buttonPublish($id('lxMiPrimary'), () => { const st = mi; if (!st) return; closeMini(); finishPublish(st); });
});

/* ── Agent · Figma "New agent" basics, then the graphical setup ── */
const GOAL_EG = 'Research a question across the web and internal docs, then write a short cited brief.';
const BACK_EG = 'You are a meticulous research analyst. You cite every source, keep numbers exact and say plainly when something can’t be found.';
let ag = null;
const agUse = i => `<svg width="16" height="16"><use href="#ag-i-${i}"/></svg>`;
function openAgent(id, o) {
  ag = startDraft('agent', id, o);
  ag.side = null;
  if (ent('agent', id).draft && ent('agent', id).draft.step === 2) return openGraph();
  openBasics('new');
}
const agBasicMissing = () => {
  const c = ag.d.cfg;
  if (!String(c.name || '').trim()) return 'Agent name is required';
  if (!String(c.goal || '').trim()) return 'Goal is required';
  if (!String(c.backstory || '').trim()) return 'Backstory is required';
  return tagMissing(ag);
};
function openBasics(mode) {
  ag.basicsFor = mode;
  const c = ag.d.cfg;
  $id('agBTitle').textContent = mode === 'edit' ? 'Agent details' : `Update ${ag.base.cfg.name}`;
  $id('agBFrom').textContent = `From ${ag.base.tag} → new version`;
  $id('agBNext').textContent = mode === 'edit' ? 'Save' : 'Next';
  $id('agBDraft').hidden = mode === 'edit';
  const field = (id, label, ctl, help, eg) => `
    <div class="cq-field"><label class="cq-field__label" for="${id}">${label}<span class="vx-req">*</span>${eg ? `<button type="button" class="ag-eg" data-eg="${eg}">Example</button>` : ''}</label>${ctl}${help ? `<span class="cq-caption-reg vx-hint">${help}</span>` : ''}</div>`;
  $id('agBBody').innerHTML =
    field('agName', 'Agent name', `<div class="cq-control"><input id="agName" data-b="name" value="${esc(c.name)}" placeholder="Policy compliance checker" autocomplete="off"></div>`) +
    field('agGoal', 'Goal', `<div class="cq-control"><input id="agGoal" data-b="goal" value="${esc(c.goal)}" placeholder="Define agent’s goal" autocomplete="off"></div>`, 'Define the agent’s goal in 1-2 lines', 'goal') +
    field('agBack', 'Backstory', `<div class="cq-control cq-control--textarea"><textarea id="agBack" data-b="backstory" placeholder="Define agent’s backstory">${esc(c.backstory)}</textarea></div>`, 'Define the agent’s expertise, skills, and personality to guide its behaviour.', 'back') +
    tagField(ag, 'agTag') +
    `<label class="ag-sub"><span class="ag-sub__t"><span class="cq-body2-reg vx-strong">Make this agent a sub-agent?</span><span class="cq-caption-reg vx-hint">When enabled, this will be used as a sub-agent under agent orchestrator</span></span>
      <input type="checkbox" class="vx-switch" id="agSubT" ${c.subagent === 'true' ? 'checked' : ''} aria-label="Make this agent a sub-agent"></label>`;
  basicsSync();
  $id('agBasicsScrim').classList.add('is-open');
  $id('agBasicsScrim').setAttribute('aria-hidden', 'false');
  setTimeout(() => { const t = $id('agTag'); if (t) { t.focus(); t.select(); } }, 60);
}
function basicsSync() { const m = agBasicMissing(); $id('agBNext').disabled = !!m; $id('agBNote').textContent = m; refreshTagMsg($id('agBBody'), ag); }
function closeBasics() { $id('agBasicsScrim').classList.remove('is-open'); $id('agBasicsScrim').setAttribute('aria-hidden', 'true'); }
$id('agBBody').addEventListener('input', e => {
  if (!ag) return;
  if (e.target.dataset.f === 'tag') ag.d.tag = e.target.value;
  else if (e.target.dataset.b) ag.d.cfg[e.target.dataset.b] = e.target.value;
  basicsSync();
});
$id('agBBody').addEventListener('change', e => { if (ag && e.target.id === 'agSubT') ag.d.cfg.subagent = String(e.target.checked); });
$id('agBBody').addEventListener('click', e => {
  const eg = e.target.closest('[data-eg]'); if (!eg || !ag) return;
  e.preventDefault();
  if (eg.dataset.eg === 'goal') { ag.d.cfg.goal = GOAL_EG; $id('agGoal').value = GOAL_EG; } else { ag.d.cfg.backstory = BACK_EG; $id('agBack').value = BACK_EG; }
  basicsSync();
});
$id('agBClose').addEventListener('click', () => { closeBasics(); if (ag && ag.basicsFor !== 'edit') ag = null; });
$id('agBDraft').addEventListener('click', () => { if (!ag) return; const st = ag; closeBasics(); ag = null; saveDraft(st, 1); });
$id('agBNext').addEventListener('click', () => {
  if (!ag || agBasicMissing()) return;
  closeBasics();
  if (ag.basicsFor === 'edit') { ag.tested = false; return renderGraph(); }
  openGraph();
});

const ARMS = {
  model:  { label: 'Model',        ic: 'model', req: true, ph: 'Choose the model' },
  instr:  { label: 'Instructions', ic: 'instr', ph: 'Write task specific instructions' },
  ctx:    { label: 'Context',      ic: 'ctx',   ph: 'Add context to your assistant' },
  tools:  { label: 'Tools',        ic: 'tools', ph: 'Connect actions to perform' },
  skills: { label: 'Skills',       ic: 'skill', ph: 'Add capabilities for specific tasks.' },
  guard:  { label: 'Guardrails',   ic: 'guard', ph: 'Set boundaries on what it can say' },
};
const LEFT = ['model', 'instr', 'ctx'], RIGHT = ['tools', 'skills', 'guard'], ROW_Y = [0, 125, 250];
function openGraph() {
  $id('agWrap').classList.add('is-open');
  $id('agWrap').setAttribute('aria-hidden', 'false');
  closeSide();
}
function closeGraph() { $id('agWrap').classList.remove('is-open', 'side-open'); $id('agWrap').setAttribute('aria-hidden', 'true'); ag = null; }
const changedPins = kind => pinsOf(ag.d.cfg, kind).filter(k => ag.d.cfg.pins[k] !== ag.base.cfg.pins[k]);
function armBody(k) {
  const c = ag.d.cfg;
  const chips = list => `<span class="chips">${list.slice(0, 2).join('')}${list.length > 2 ? `<span class="ag-chip more">+${list.length - 2}</span>` : ''}</span>`;
  const pinChip = key => { const x = splitK(key); return `<span class="ag-chip${changedPins(x.kind).includes(key) ? ' is-intg' : ''}">${esc(nameOf(x.kind, x.id))} ${esc(tagOf(x.kind, x.id, c.pins[key]))}</span>`; };
  if (k === 'model') { const m = pinsOf(c, 'model'); return m.length ? chips(m.map(pinChip)) : ''; }
  if (k === 'instr') return c.instructions ? `<span class="tx">${esc(c.instructions.split('\n')[0])}</span>` : '';
  if (k === 'ctx') return c.context ? `<span class="tx">${esc(c.context)}</span>` : '';
  if (k === 'tools') { const t = pinsOf(c, 'tool'); return t.length ? chips(t.map(pinChip)) : ''; }
  if (k === 'skills') return (c.skills || []).length ? chips(c.skills.map(s => `<span class="ag-chip">${esc(s)}</span>`)) : '';
  if (k === 'guard') return (c.guards || []).length ? chips(c.guards.map(s => `<span class="ag-chip">${esc(s)}</span>`)) : '';
  return '';
}
function nodeHTML(k, x, y) {
  const a = ARMS[k], body = armBody(k);
  const upd = (k === 'tools' && changedPins('tool').length) || (k === 'model' && changedPins('model').length);
  return `<div class="ag-node${ag.side === k ? ' is-sel' : ''}${upd ? ' is-upd' : ''}" style="left:${x}px;top:${y}px">
    <span class="ag-badge" data-c="${k}">${agUse(a.ic)}${a.label}${a.req ? '<span class="req">*</span>' : ''}</span>${upd ? '<span class="ag-updtag">Updated</span>' : ''}
    <button class="ag-card${body ? ' is-filled' : ''}" data-open="${k}">${body || `<span class="tx">${a.ph}</span>`}<span class="ag-add">${agUse(body ? 'edit' : 'plus')}</span></button>
  </div>`;
}
function renderGraph() {
  const c = ag.d.cfg;
  $id('agHName').textContent = c.name || ag.base.cfg.name;
  $id('agHTag').textContent = `${ag.d.tag} · Draft`;
  const mid = 170, r = 8;
  const elbow = (x1, y1, x2, y2) => {
    if (Math.abs(y1 - y2) < 2) return `M${x1} ${y1}L${x2} ${y2}`;
    const mx = (x1 + x2) / 2, s = y2 > y1 ? 1 : -1;
    return `M${x1} ${y1}L${mx - r} ${y1}Q${mx} ${y1} ${mx} ${y1 + r * s}L${mx} ${y2 - r * s}Q${mx} ${y2} ${mx + r} ${y2}L${x2} ${y2}`;
  };
  const wires = ROW_Y.map(y => elbow(256, y + 45, 296, mid)).concat(ROW_Y.map(y => elbow(552, mid, 592, y + 45)));
  $id('agGraph').innerHTML = `
    <svg class="ag-wires">${wires.map(d => `<path d="${d}"/>`).join('')}</svg>
    ${LEFT.map((k, i) => nodeHTML(k, 0, ROW_Y[i])).join('')}
    <div class="ag-center" style="top:${mid - 74}px">
      <span class="ag-cbadge">${agUse('agent')}<span>${esc(c.name)}</span></span>
      <div class="ag-ccard">
        <button class="ag-crow" data-basics="1"><span class="t"><span class="k">Goal</span><span class="v">${esc(c.goal)}</span></span>${agUse('edit')}</button>
        <button class="ag-crow" data-basics="1"><span class="t"><span class="k">Backstory</span><span class="v">${esc(c.backstory)}</span></span>${agUse('edit')}</button>
      </div>
    </div>
    ${RIGHT.map((k, i) => nodeHTML(k, 592, ROW_Y[i])).join('')}`;
  const b = $id('agMain');
  b.classList.toggle('is-testing', ag.testing);
  b.innerHTML = ag.testing ? '<span class="ag-spin"></span>Testing…' : ag.tested ? `Publish ${esc(ag.d.tag)}` : 'Test Agent';
  fitGraph();
}
function fitGraph() {
  const cv = document.querySelector('.ag-canvas'); if (!cv || !cv.clientWidth) return;
  const w = cv.clientWidth - (ag && ag.side ? 360 : 0) - 48, h = cv.clientHeight - 48;
  const s = Math.max(0.55, Math.min(1, w / 848, h / 340));
  $id('agGraph').style.transform = s < 1 ? `scale(${s})` : '';
}
addEventListener('resize', () => { if (ag && $id('agWrap').classList.contains('is-open')) fitGraph(); });
$id('agGraph').addEventListener('click', e => {
  if (!ag) return;
  if (e.target.closest('[data-basics]')) return openBasics('edit');
  const o = e.target.closest('[data-open]'); if (o) openSide(o.dataset.open);
});
function openSide(k) {
  ag.side = k;
  const a = ARMS[k];
  $id('agSHead').innerHTML = `<span class="ag-badge" data-c="${k}" style="margin:0">${agUse(a.ic)}${a.label}</span><span class="sp"></span><button class="cq-icon-btn" id="agSX" aria-label="Close panel"><svg width="16" height="16"><use href="#ag-i-x"/></svg></button>`;
  renderSide();
  $id('agWrap').classList.add('side-open');
  renderGraph();
}
function closeSide() { if (!ag) return; ag.side = null; $id('agWrap').classList.remove('side-open'); renderGraph(); }
const tick = `<svg class="tick" width="16" height="16"><use href="#ag-i-check"/></svg>`;
/* ── Combobox (DS: Dropdown/Combobox) ──
   Closed it reads like a select. Clicked, it turns into a search field with a typing caret and an
   inline action ("+ New …"), with multi-select options underneath (checkbox first, then the item's icon tile, name and caption — the same row in every picker). */
const COMBO = {};
const COMBO_SEARCH = '<svg class="cq-combo__ic" width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="9" cy="9" r="5.5" stroke="currentColor" stroke-width="1.5"/><path d="m13.2 13.2 3.3 3.3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
const COMBO_PLUS = '<svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 4.5v11M4.5 10h11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
const COMBO_TICK = '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function comboHtml(id, opts, o) {
  const st = COMBO[id] || (COMBO[id] = { open: false, q: '' });
  const q = st.q.trim().toLowerCase(), shown = opts.filter(x => !q || x.label.toLowerCase().includes(q));
  const picked = opts.filter(x => x.on);
  return `<div class="cq-combo${st.open ? ' is-open' : ''}" data-combo="${id}">
    <div class="cq-control cq-combo__field" data-combo-field>
      ${COMBO_SEARCH}
      <span class="cq-combo__ph">${esc(o.placeholder)}</span>
      <input class="cq-combo__q" data-combo-q value="${esc(st.q)}" placeholder="${esc(o.search)}" aria-label="${esc(o.search)}" autocomplete="off" role="combobox" aria-expanded="${st.open}">
      <button type="button" class="cq-btn cq-btn--primary cq-btn--sm cq-combo__new" data-combo-new>${COMBO_PLUS}${esc(o.create)}</button>
      ${CHEV}
    </div>
    <div class="cq-combo__menu" role="listbox" aria-multiselectable="true">${shown.map(x => `
      <button type="button" class="cq-combo__opt${x.on ? ' is-on' : ''}" role="option" aria-selected="${!!x.on}" data-combo-opt="${esc(x.v)}"><span class="cq-combo__cb">${COMBO_TICK}</span>${x.ic ? `<span class="cq-combo__tile"${x.c ? ` data-c="${x.c}"` : ''}>${x.ic}</span>` : ''}<span class="cq-combo__lbl">${x.ver === undefined ? esc(x.label) : `<span class="cq-artopt__nm"><b>${esc(x.label)}</b>${x.ver ? `<span class="cq-vtag" title="Published version">${esc(x.ver)}</span>` : `<span class="cq-vtag is-draft" title="Draft · not published yet">Draft ${esc(x.draftVer || 'v1')}</span>`}</span>`}${x.sub ? `<span class="cq-combo__sub">${esc(x.sub)}</span>` : ''}</span></button>`).join('')
      || `<p class="cq-combo__empty">No ${esc(o.noun || 'tool')} called “${esc(st.q)}”. Use ${esc(o.create)} to make one.</p>`}</div>
  </div>`;
}
function comboFocus(id) { requestAnimationFrame(() => { const i = document.querySelector(`[data-combo="${id}"] [data-combo-q]`); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }); }
document.addEventListener('mousedown', e => {
  Object.keys(COMBO).forEach(id => { if (COMBO[id].open && !e.target.closest(`[data-combo="${id}"]`)) { COMBO[id].open = false; const el = document.querySelector(`[data-combo="${id}"]`); if (el) el.classList.remove('is-open'); } });
}, true);
function renderSide() {
  const k = ag.side, c = ag.d.cfg, body = $id('agSBody');
  const label = (t, req) => `<span class="cq-field__label">${t}${req ? '<span class="vx-req">*</span>' : ''}</span>`;
  if (k === 'model') {
    const cur = pinsOf(c, 'model')[0];
    body.innerHTML = `<div class="ag-sec">${label('Select model', true)}<div class="ag-list">${all('model').map(m => `
      <button class="ag-row${cur === K('model', m.id) ? ' is-on' : ''}" data-model="${m.id}">${esc(nameOf('model', m.id))}<span class="sub">${esc(latest('model', m.id).cfg.vendorModel)}</span>${tick}</button>`).join('')}</div></div>
      ${cur ? `<div class="ag-sec">${label('Version')}${pinRow(ag, cur)}</div>` : ''}`;
  }
  if (k === 'instr') body.innerHTML = `
    <div class="cq-field">${label('Instructions', true)}<div class="cq-control cq-control--textarea"><textarea data-f="instructions">${esc(c.instructions)}</textarea></div><span class="ag-help">Detailed instructions on what the agent should do. Include step-by-step guidance.</span></div>
    <div class="cq-field">${label('Expected output', true)}<div class="cq-control"><input data-f="expected" value="${esc(c.expected)}"></div><span class="ag-help">Define the format and content of the agent’s final output.</span></div>
    <div class="cq-field">${label('Output parameter', true)}<div class="cq-control"><input data-f="outparam" value="${esc(c.outparam)}"></div><span class="ag-help">Give a name to the output of the agent</span></div>
    <div class="ag-adv"><span class="cq-caption-med" style="color:var(--text-secondary)">Adv. options</span>
      <div class="ag-adv__r">Max. iterations<input type="range" min="1" max="50" value="${esc(c.maxiter)}" data-f="maxiter"><span class="num" id="agIter">${esc(c.maxiter)}</span></div>
      <label class="ag-adv__r">Include planning before executing<span style="flex:1"></span><input type="checkbox" class="vx-switch" data-f="planning" ${c.planning === 'true' ? 'checked' : ''}></label></div>`;
  if (k === 'ctx') body.innerHTML = `<div class="cq-field">${label('Context')}<div class="cq-control cq-control--textarea"><textarea data-f="context" placeholder="Add context to your assistant">${esc(c.context)}</textarea></div><span class="ag-help">Anything the agent should always know: links, docs, team conventions.</span></div>`;
  if (k === 'tools') {
    const mine = pinsOf(c, 'tool'), left = all('tool').filter(t => !mine.includes(K('tool', t.id)));
    body.innerHTML = `
      <div class="ag-sec">${label('Select tools', true)}${comboHtml('agTools', all('tool').map(t => ({ v: t.id, label: nameOf('tool', t.id), ver: t.versions.length ? latest('tool', t.id).tag : '', ic: logoOf('tool', t.id), sub: TTYPE[latest('tool', t.id).cfg.ttype], on: mine.includes(K('tool', t.id)) })), { placeholder: 'Select', search: 'Search tools', create: 'New tool' })}
        <div class="cq-chips">${mine.map(key => pinChip(ag, key, 'data-unpin')).join('')}</div></div>
      <div class="ag-sec">${label('Use a tool’s output as the final answer <span class="vx-hint" style="font-weight:400">(optional)</span>')}
        <div class="cq-control"><select data-f="finaltool"><option value="">Select</option>${mine.map(key => { const n = nameOf('tool', splitK(key).id); return `<option${c.finaltool === n ? ' selected' : ''}>${esc(n)}</option>`; }).join('')}</select>${CHEV}</div>
        <span class="ag-help">Choose one of the selected tools whose result should be returned as the agent’s final answer. Leave empty to let the agent compose its own response.</span></div>`;
  }
  if (k === 'skills' || k === 'guard') {
    const key = k === 'skills' ? 'skills' : 'guards', opts = k === 'skills' ? SKILL_OPTS : GUARD_OPTS;
    const noun = k === 'skills' ? 'skill' : 'guardrail', picked = c[key] || [], cid = k === 'skills' ? 'agSkills' : 'agGuards';
    body.innerHTML = `<div class="ag-sec">${label(k === 'skills' ? 'Select skills' : 'Select guardrails')}${comboHtml(cid, opts.map(s => ({ v: s, label: s, ic: agUse(ARMS[k].ic), c: k, sub: k === 'skills' ? 'Skill' : 'Guardrail', on: picked.includes(s) })), { placeholder: 'Select', search: 'Search ' + noun + 's', create: 'New ' + noun, noun })}
      <div class="cq-chips">${picked.map(s => `<span class="cq-chip" title="${esc(s)}"><span class="cq-chip__ic" data-c="${k}">${agUse(ARMS[k].ic)}</span><span class="cq-chip__n">${esc(s)}</span><button type="button" class="cq-chip__x" data-toggle="${key}" data-val="${esc(s)}" aria-label="Remove ${esc(s)}">${CHIP_X}</button></span>`).join('')}</div></div>`;
  }
}
const agChanged = () => { ag.tested = false; renderGraph(); };
$id('agSBody').addEventListener('click', e => {
  if (!ag) return;
  const c = ag.d.cfg;
  const m = e.target.closest('[data-model]');
  if (m) { pinsOf(c, 'model').forEach(k => delete c.pins[k]); c.pins[K('model', m.dataset.model)] = latest('model', m.dataset.model).v; renderSide(); return agChanged(); }
  const t = e.target.closest('[data-toggle]');
  if (t) { const k = t.dataset.toggle, list = [...(c[k] || [])], i = list.indexOf(t.dataset.val); i >= 0 ? list.splice(i, 1) : list.push(t.dataset.val); c[k] = list; renderSide(); return agChanged(); }
  const r = e.target.closest('[data-unpin]');
  if (r) { delete c.pins[r.dataset.unpin]; renderSide(); agChanged(); return; }
  const cbx = e.target.closest('[data-combo="agSkills"], [data-combo="agGuards"]');
  if (cbx) {
    const id = cbx.dataset.combo, st = COMBO[id], key = id === 'agSkills' ? 'skills' : 'guards', opt = e.target.closest('[data-combo-opt]');
    if (e.target.closest('[data-combo-new]')) { st.open = false; renderSide(); return toast(`A new ${id === 'agSkills' ? 'skill' : 'guardrail'}${st.q.trim() ? ` called “${st.q.trim()}”` : ''} opens in its library. Come back to add it here.`); }
    if (opt) { const list = [...(c[key] || [])], v = opt.dataset.comboOpt, i = list.indexOf(v); i >= 0 ? list.splice(i, 1) : list.push(v); c[key] = list; st.open = true; renderSide(); comboFocus(id); return agChanged(); }
    if (e.target.closest('[data-combo-field]') && !st.open) { st.open = true; renderSide(); comboFocus(id); }
    return;
  }
  const cb = e.target.closest('[data-combo="agTools"]');
  if (cb) {
    const st = COMBO.agTools, opt = e.target.closest('[data-combo-opt]');
    if (e.target.closest('[data-combo-new]')) { st.open = false; renderSide(); return toast(`A new tool${st.q.trim() ? ` called “${st.q.trim()}”` : ''} opens in Tools. Come back to add it here.`); }
    if (opt) { const k = K('tool', opt.dataset.comboOpt); if (c.pins[k] != null) delete c.pins[k]; else c.pins[k] = latest('tool', opt.dataset.comboOpt).v; st.open = true; renderSide(); comboFocus('agTools'); return agChanged(); }
    if (e.target.closest('[data-combo-field]') && !st.open) { st.open = true; renderSide(); comboFocus('agTools'); }
  }
});
$id('agSBody').addEventListener('input', e => {
  if (!ag) return;
  if (e.target.matches('[data-combo-q]')) {
    const box = e.target.closest('[data-combo]'), id = box.dataset.combo, q = e.target.value.trim().toLowerCase(); COMBO[id].q = e.target.value; COMBO[id].open = true;
    let n = 0; box.querySelectorAll('[data-combo-opt]').forEach(o => { const hit = !q || o.textContent.toLowerCase().includes(q); o.hidden = !hit; n += hit; });
    let em = box.querySelector('.cq-combo__empty'); if (!em) { em = document.createElement('p'); em.className = 'cq-combo__empty'; box.querySelector('.cq-combo__menu').appendChild(em); }
    em.hidden = !!n; em.textContent = `Nothing matches “${e.target.value.trim()}”. Use New tool to make it.`;
    return;
  }
  const f = e.target.dataset.f; if (!f || e.target.type === 'checkbox' || e.target.tagName === 'SELECT') return;
  ag.d.cfg[f] = e.target.value;
  if (f === 'maxiter') $id('agIter').textContent = e.target.value;
  agChanged();
});
$id('agSBody').addEventListener('change', e => {
  if (!ag) return;
  const c = ag.d.cfg, t = e.target;
  if (t.dataset.pin) { c.pins[t.dataset.pin] = Number(t.value); renderSide(); return agChanged(); }
  if (t.dataset.f === 'planning') { c.planning = String(t.checked); return agChanged(); }
  if (t.dataset.f === 'finaltool') { c.finaltool = t.value; agChanged(); }
});
$id('agSHead').addEventListener('click', e => { if (e.target.closest('#agSX')) closeSide(); });
$id('agSDone').addEventListener('click', closeSide);
$id('agMain').addEventListener('click', () => {
  if (!ag || ag.testing) return;
  if (ag.tested) return buttonPublish($id('agMain'), () => { const st = ag; if (!st) return; closeGraph(); finishPublish(st); });
  const c = ag.d.cfg;
  if (!pinsOf(c, 'model').length) { openSide('model'); return toast('Choose a model first.'); }
  if (!String(c.instructions || '').trim()) { openSide('instr'); return toast('Add task instructions first.'); }
  if (panelTests()) { const st = ag; return openTestPanel({ kind: 'agent', id: st.id, cfg: st.d.cfg, tag: st.d.tag, sub: 'Draft', onPass: (i, tag) => { if (ag !== st) return; ag.d.tag = tag; ag.tested = true; renderGraph(); },
    onPublish: (i, tag) => { if (ag !== st) return; ag.d.tag = tag; ag.tested = true; renderGraph(); $id('agMain').click(); } }); }
  ag.testing = true; renderGraph();
  const token = ag;
  setTimeout(() => {
    if (ag !== token) return;
    ag.testing = false; ag.tested = true; renderGraph();
    toast(`Test passed. ${c.name} ran 3 steps in 4.2s using ${pinsOf(c, 'tool').map(k => nameOf('tool', splitK(k).id) + ' ' + tagOf('tool', splitK(k).id, c.pins[k])).join(', ')}.`);
  }, 1300);
});
$id('agDraft').addEventListener('click', () => { if (!ag) return; const st = ag; closeGraph(); saveDraft(st, 2); });
$id('agClose').addEventListener('click', closeGraph);

/* ── Escape closes the top-most layer only ── */
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (ag && $id('agBasicsScrim').classList.contains('is-open')) { e.stopImmediatePropagation(); return $id('agBClose').click(); }
  if (ag && ag.side) { e.stopImmediatePropagation(); return closeSide(); }
  if (ag && $id('agWrap').classList.contains('is-open')) { e.stopImmediatePropagation(); return closeGraph(); }
  if (tp) { e.stopImmediatePropagation(); return closeTp(); }
  if (tl) { e.stopImmediatePropagation(); return closeTool(); }
  if (mi) { e.stopImmediatePropagation(); return closeMini(); }
  if (cas) { e.stopImmediatePropagation(); return closeCas(); }
}, true);

/* ── Update flow switcher, for pages that don't have their own ── */
const FLOWS = [
  { id: 'full', label: 'Version 1 · Full update', desc: 'Each item goes through its own editor: details, version tag, configuration, test and publish.' },
  { id: 'quick', label: 'Version 2 · Quick update', desc: 'Tick items, add a version tag, test and publish from one list.' },
  { id: 'easy', label: 'Version 3 · One-click update', desc: 'Everything affected in one list: set the version tags, run the tests and publish it all together.' },
  { id: 'draft', label: 'Version 4 · Save as drafts', desc: 'Everything affected in one list, saved as drafts. Open each draft from its own page to test it and publish it.' },
  { id: 'panel', label: 'Version 5 · Test in a panel', desc: 'Everything affected in one list. Test each one in a test panel with your own input, then publish them together.' },
];
function mountFlowSwitch(hostEl) {
  const g = document.createElement('div');
  g.className = 'cq-filter-group vx-flow lx-flow';
  hostEl.prepend(g);
  const render = () => {
    const cur = FLOWS.find(f => f.id === LX_FLOW);
    g.innerHTML = `<button class="cq-dropdown vx-flow__btn" id="lxFlowBtn" aria-haspopup="listbox" aria-expanded="false">
        <span class="vx-flow__k cq-caption-reg">Update flow</span><span class="cq-body2-med">${esc(cur.label)}</span>${CHEV}</button>
      <div class="cq-pop vx-flow__pop" id="lxFlowPop" role="listbox">${'<div class="cq-pop__list">' + FLOWS.map(f => `
        <button class="cq-option vx-flow__opt${f.id === LX_FLOW ? ' is-picked' : ''}" role="option" data-lxflow="${f.id}">
          <span class="cq-option__label"><span class="vx-strong">${esc(f.label)}</span><span class="vx-vopt__sub">${esc(f.desc)}</span></span></button>`).join('') + '</div>'}</div>`;
  };
  render();
  addEventListener('message', e => {
    const f = e.data && e.data.cqShared && e.data.cqShared.lxFlow;
    if (ALL_FLOWS.includes(f) && f !== LX_FLOW) { LX_FLOW = f; try { localStorage.setItem('vx-flow', f); } catch (err) { /* */ } render(); syncMotion(); if (cas) renderCas(); }
  });
  g.addEventListener('click', e => {
    const o = e.target.closest('[data-lxflow]');
    if (o) { e.stopPropagation(); LX_FLOW = o.dataset.lxflow; try { localStorage.setItem('vx-flow', LX_FLOW); } catch (err) { /* */ } render(); syncMotion(); if (window.parent !== window) parent.postMessage({ cqShare: { lxFlow: LX_FLOW } }, '*'); if (cas) renderCas(); toast(`${FLOWS.find(f => f.id === LX_FLOW).label} is on.`); return; }
    if (e.target.closest('#lxFlowBtn')) { e.stopPropagation(); const p = $id('lxFlowPop'); p.classList.toggle('is-open'); }
  });
  document.addEventListener('click', e => { if (!e.target.closest('.lx-flow')) { const p = $id('lxFlowPop'); p && p.classList.remove('is-open'); } });
}

window.LX = { host, cascade, lineage, mountListPage, openDraft, apDetails, apVersions, draftBlockers, openTestPanel, openDraftPage, setDraft, allDrafts, logEvent, recordPub, refreshUpdates, mountUpdatesPage, syncMotion, publishMoment, notice, closeNotice, buttonPublish, flash, wait, dependents, latest, vers, tagOf, nameOf, publishVersion, ent, all, K, toast, mountFlowSwitch, openUpdate,
  ensure(kind, id, cfg, n) { if (!E[K(kind, id)]) seed(kind, id, n || 1, 'You', () => clone(cfg)); return E[K(kind, id)]; },
  render() { if (cas) renderCas(); } };

/* ── Model hub's models and what uses them: the same in every page ── */
(function seedHub() {
const L = window.LX;
const HUB = [{"name":"Bard model","provider":"mistral","vendorModel":"mistral-large","temp":"0.7"},{"name":"Bard model","provider":"claude","vendorModel":"claude-sonnet","temp":"0.6"},{"name":"NovaMind X1","provider":"azure","vendorModel":"phi-3-medium","temp":"0.4"},{"name":"Gemini Pro 1.5","provider":"gemini","vendorModel":"gemini-1.5-pro","temp":"0.7"},{"name":"ChatGPT model","provider":"openai","vendorModel":"gpt-4.0-mini","temp":"0.7"},{"name":"Gemini Pro 1.5","provider":"claude","vendorModel":"claude-haiku","temp":"0.5"},{"name":"Apex AI","provider":"gemini","vendorModel":"gemini-1.20","temp":"0.8"},{"name":"Gemini Pro 1.5","provider":"gemini","vendorModel":"gemini-1.20","temp":"0.7"},{"name":"Gemini Pro 1.5","provider":"gemini","vendorModel":"gemini-1.20","temp":"0.7"},{"name":"ChatGPT model","provider":"openai","vendorModel":"gpt-4.0-mini","temp":"0.6"},{"name":"Atlas Reasoner","provider":"openai","vendorModel":"o4-mini","temp":"0.3"},{"name":"Helix Draft","provider":"claude","vendorModel":"claude-sonnet","temp":"0.9"},{"name":"Orion Support","provider":"mistral","vendorModel":"mistral-large","temp":"0.5"},{"name":"Lumen Insights","provider":"azure","vendorModel":"gpt-4o","temp":"0.2"},{"name":"Falcon Outreach","provider":"huggingface","vendorModel":"falcon-11b","temp":"0.7"},{"name":"Nimbus Router","provider":"custom","vendorModel":"nimbus-router","temp":"0.4"},{"name":"Sable Compose","provider":"gemini","vendorModel":"gemini-1.20","temp":"0.8"},{"name":"Vertex Deals","provider":"openai","vendorModel":"gpt-4.0","temp":"0.6"},{"name":"Ember Onboard","provider":"claude","vendorModel":"claude-haiku","temp":"0.5"},{"name":"Quartz Guard","provider":"mistral","vendorModel":"mistral-small","temp":"0.2"},{"name":"Cobalt Digest","provider":"azure","vendorModel":"gpt-4o-mini","temp":"0.4"},{"name":"Willow Reply","provider":"huggingface","vendorModel":"mixtral-8x7b","temp":"0.7"},{"name":"Pilot Summary","provider":"openai","vendorModel":"gpt-4.0-mini","temp":"0.3"},{"name":"Delta Forecast","provider":"custom","vendorModel":"delta-forecast","temp":"0.2"},{"name":"Halo Campaign","provider":"gemini","vendorModel":"gemini-1.20","temp":"0.9"},{"name":"Bard model","provider":"mistral","vendorModel":"mistral-large","temp":"0.7"},{"name":"Slate Notes","provider":"claude","vendorModel":"claude-haiku","temp":"0.6"},{"name":"Prism Score","provider":"azure","vendorModel":"gpt-4o","temp":"0.3"},{"name":"Cedar Assist","provider":"huggingface","vendorModel":"zephyr-7b","temp":"0.7"},{"name":"Onyx Classify","provider":"custom","vendorModel":"onyx-classify","temp":"0.1"},{"name":"Tidal Convert","provider":"openai","vendorModel":"gpt-4.0-mini","temp":"0.8"},{"name":"Vela Research","provider":"mistral","vendorModel":"mistral-large","temp":"0.4"}];
const SEEDED = { 'ChatGPT model': 'chatgpt', 'Helix Draft': 'helix', 'Atlas Reasoner': 'atlas', 'Orion Support': 'orion', 'Lumen Insights': 'lumen', 'NovaMind X1': 'nova' };
const taken = new Set();
HUB.forEach((m, i) => {
  const s = SEEDED[m.name];
  if (s && !taken.has(s)) { m.lxId = s; taken.add(s); }
  else { m.lxId = 'mh-' + i; L.ensure('model', m.lxId, { name: m.name, provider: m.provider, vendorModel: m.vendorModel, temp: m.temp }, 1); }
});
/* every model is used by at least 2 tools, an agent and an assistant, and
   every agent sits in an automation — so publishing any model shows all three
   kinds, and publishing one of its agents shows the automations behind it */
/* Agents, tools, assistants and automations are named for the job they do,
   never for the model under them, so a model, an agent and an automation
   can't be mistaken for one another. One use case per model:
   [agent, what it does, tool 1, tool 2, assistant, automation] */
const USE = [
  ['Invoice checker', 'Checks supplier invoices against purchase orders and flags mismatches.', 'invoice-parser', 'po-matcher', 'Accounts Payable Desk', 'Nightly invoice intake'],
  ['Contract reviewer', 'Reads contracts and flags risky clauses before legal review.', 'clause-extractor', 'risk-highlighter', 'Legal Desk', 'Contract review queue'],
  ['Lead qualifier', 'Scores inbound leads and writes a one-line reason for each score.', 'lead-enricher', 'fit-scorer', 'Sales Desk', 'Inbound lead routing'],
  ['Meeting summarizer', 'Turns meeting transcripts into decisions and action items.', 'transcript-cleaner', 'action-item-finder', 'Meeting Helper', 'Meeting notes sync'],
  ['Churn watcher', 'Spots accounts at risk of churning from usage and ticket signals.', 'usage-trend-reader', 'sentiment-scorer', 'Customer Success Desk', 'Weekly churn report'],
  ['Survey analyst', 'Codes open survey answers into themes and counts them.', 'survey-coder', 'theme-grouper', 'Research Desk', 'Survey results rollup'],
  ['Onboarding guide', 'Walks new hires through their first-week checklist.', 'checklist-builder', 'policy-finder', 'People Desk', 'New hire onboarding flow'],
  ['Policy checker', 'Checks requests against company policy and explains the answer.', 'policy-matcher', 'exception-logger', 'Policy Q&A', 'Policy change review'],
  ['Resume screener', 'Screens resumes against the role and shortlists the best fits.', 'resume-parser', 'skills-matcher', 'Recruiting Desk', 'Candidate shortlist pipeline'],
  ['Vendor risk scorer', 'Scores vendors on security, finance and delivery risk.', 'questionnaire-reader', 'risk-scorer', 'Procurement Desk', 'Quarterly vendor review'],
  ['Incident responder', 'Summarises alerts and suggests the first steps to take.', 'log-summarizer', 'runbook-finder', 'IT Ops Desk', 'On-call incident digest'],
  ['Pricing advisor', 'Suggests discounts within the approved pricing bands.', 'price-calculator', 'margin-checker', 'Pricing Q&A', 'Price change approvals'],
  ['Renewal tracker', 'Tracks upcoming renewals and drafts the reminder emails.', 'date-extractor', 'renewal-drafter', 'Renewals Desk', 'Renewal reminder run'],
  ['Compliance auditor', 'Audits records for compliance gaps and lists what to fix.', 'pii-scrubber', 'control-checker', 'Compliance Q&A', 'Monthly compliance check'],
  ['Knowledge base curator', 'Finds outdated help articles and drafts the updates.', 'faq-matcher', 'article-rewriter', 'Help Center Assistant', 'Help article refresh'],
  ['Quote generator', 'Builds customer quotes from the price book and deal notes.', 'quote-formatter', 'discount-checker', 'Deal Desk', 'Quote-to-approval flow'],
  ['Order status agent', 'Answers where-is-my-order questions from the order system.', 'order-lookup', 'eta-estimator', 'Order Desk', 'Order update notifications'],
  ['Refund handler', 'Decides refund requests against policy and drafts the reply.', 'refund-calculator', 'receipt-reader', 'Billing Desk', 'Refund request queue'],
  ['Feedback classifier', 'Tags product feedback by feature and urgency.', 'topic-tagger', 'urgency-scorer', 'Voice of Customer Desk', 'Feedback tagging run'],
  ['Forecast planner', 'Updates the revenue forecast from the latest pipeline.', 'trend-detector', 'table-extractor', 'FP&A Assistant', 'Monthly forecast refresh'],
  ['Procurement agent', 'Checks purchase requests and routes them for approval.', 'po-validator', 'budget-checker', 'Purchasing Desk', 'Purchase request approvals'],
  ['Content drafter', 'Drafts blog posts and newsletters from a short brief.', 'outline-writer', 'tone-checker', 'Content Studio', 'Blog draft pipeline'],
  ['SEO optimizer', 'Suggests titles, keywords and fixes for web pages.', 'keyword-planner', 'page-auditor', 'Web Team Assistant', 'SEO audit schedule'],
  ['Social listener', 'Finds brand mentions and sums up the sentiment.', 'mention-finder', 'language-detector', 'Social Desk', 'Brand mention alerts'],
  ['Translation agent', 'Translates documents and keeps product terms consistent.', 'translator', 'glossary-checker', 'Localization Desk', 'Docs localization run'],
  ['Code reviewer', 'Reviews pull requests and explains each suggested change.', 'diff-explainer', 'test-gap-finder', 'Engineering Q&A', 'Pull request review queue'],
  ['Release notes writer', 'Turns merged tickets into customer-facing release notes.', 'changelog-writer', 'ticket-grouper', 'Product Updates Desk', 'Release notes publishing'],
  ['Bug triager', 'Reproduces bug reports and sets the severity.', 'stacktrace-reader', 'duplicate-finder', 'QA Desk', 'Bug intake triage'],
  ['Expense approver', 'Checks expense claims against the travel and spend policy.', 'expense-reader', 'currency-converter', 'Expense Desk', 'Expense approval flow'],
  ['Travel planner', 'Plans trips within the travel policy and books the options.', 'itinerary-builder', 'fare-comparer', 'Travel Desk', 'Trip booking requests'],
  ['IT access agent', 'Grants and revokes app access after the right approvals.', 'permission-checker', 'access-logger', 'IT Helpdesk', 'Access request handling'],
  ['Training coach', 'Builds short quizzes and nudges people to finish training.', 'quiz-generator', 'progress-tracker', 'Learning Desk', 'Weekly training nudges'],
];
const autoFor = {};          /* agent id → automation name for its use case */
HUB.forEach((m, i) => {
  const mk = L.K('model', m.lxId), mv = L.latest('model', m.lxId).v, u = USE[i % USE.length];
  const deps = L.dependents('model', m.lxId), count = k => deps.filter(d => d.kind === k).length;
  const newTools = [];
  for (let n = count('tool'); n < 2; n++) {
    const id = `TLX-${i}-${n}`, t = u[2 + n];
    L.ensure('tool', id, { name: t, desc: `Runs ${t.replace(/-/g, ' ')} on whatever it is given and returns JSON.`, ttype: 'prompt',
      pins: { [mk]: mv }, prompt: 'Process {input_text} and return the result as JSON.', pydantic: 'false', className: '' }, 1 + ((i + n) % 3));
    newTools.push(id);
  }
  if (!count('agent')) {
    const id = 'AGX-' + i, an = u[0], goal = u[1];
    const pins = { [mk]: mv };
    newTools.slice(0, 1).forEach(t => { pins[L.K('tool', t)] = L.latest('tool', t).v; });
    autoFor[id] = u[5];
    L.ensure('agent', id, { name: an, goal, pins, subagent: 'false',
      backstory: `You are the ${an.toLowerCase()} for the Cogentiq workspace. You are careful, concise and cite what you used.`,
      instructions: `${goal}\n- Keep the answer under 200 words.\n- Say when something can’t be found.`,
      expected: 'A short answer with sources', outparam: an.toLowerCase().replace(/[^a-z0-9]+/g, '_') + '_output', context: '',
      skills: [], guards: ['PII redaction'], maxiter: '20', planning: 'false', finaltool: '' }, 2);
  }
  if (!count('assistant'))
    L.ensure('assistant', 'ASX-' + i, { name: u[4], desc: `Answers the team’s questions for the ${u[4].replace(/ (Desk|Assistant|Helper|Q&A|Studio)$/, '').toLowerCase()} team.`, pins: { [mk]: mv } }, 1 + (i % 3));
});
/* any agent no automation uses gets one, named for the workflow it runs */
L.all('agent').forEach((a, n) => {
  if (L.dependents('agent', a.id).length) return;
  const nm = L.latest('agent', a.id).cfg.name;
  L.ensure('automation', 'AUX-' + a.id, { name: autoFor[a.id] || `${nm} weekly run`, desc: `Runs the ${nm.toLowerCase()} on a schedule and posts what it finds.`,
    pins: { [L.K('agent', a.id)]: L.latest('agent', a.id).v } }, 1 + (n % 4));
});
L.hubIds = HUB.map(m => m.lxId);
})();
})();
