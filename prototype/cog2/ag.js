
/* ══ Agent update · Figma agent editor ══
   Full update for an agent: the "New agent" basics modal with a version
   tag, then the graphical setup — Model, Instructions, Context on the
   left; Tools, Skills, Guardrails on the right. The integration being
   updated sits in the Tools arm, already moved to the new version. */
const SKILL_OPTS = ['Sentiment analysis', 'Summarization', 'Entity extraction', 'Policy lookup', 'Report writing'];
const GOAL_EG = 'Research a question across the web and internal docs, then write a short cited brief.';
const BACK_EG = 'You are a meticulous research analyst. You cite every source, keep numbers exact and say plainly when something can’t be found.';
let ag = null;   /* { key, base, draft:{tag,cfg}, o, tested, testing, side, basicsFor } */

const agUse = id => `<svg width="16" height="16"><use href="#ag-i-${id}"/></svg>`;
const agTaken = () => vers(ag.key).map(x => x.tag.toLowerCase());
const agTagErr = () => { const t = (ag.draft.tag || '').trim(); return t && agTaken().includes(t.toLowerCase()) ? `${t} is already used by an earlier version.` : ''; };
const agBasicMissing = () => {
  const c = ag.draft.cfg;
  if (!String(c.name || '').trim()) return 'Agent name is required';
  if (!String(c.goal || '').trim()) return 'Goal is required';
  if (!String(c.backstory || '').trim()) return 'Backstory is required';
  if (!(ag.draft.tag || '').trim()) return 'Add a version tag';
  if (agTagErr()) return 'Pick a version tag that isn’t already used';
  return '';
};

function openAgentUpdate(key, o) {
  const e = ENT[key], base = latestOf(key);
  const draft = e.draft ? clone(e.draft) : { tag: '', cfg: clone(base.cfg) };
  if (!draft.cfg.skills) draft.cfg.skills = [];
  if (o.preset) Object.entries(o.preset).forEach(([k, val]) => { draft.cfg[k] = typeof val === 'object' && !Array.isArray(val) ? { ...draft.cfg[k], ...val } : val; });
  ag = { key, base, draft, o, tested: false, testing: false, side: null, fromDraft: !!e.draft };
  if (ag.fromDraft && e.draft.step === 2) return openGraph();
  openBasics('new');
}

/* ── step 1 · basics ── */
function openBasics(mode) {
  ag.basicsFor = mode;
  const c = ag.draft.cfg;
  $$('agBTitle').textContent = mode === 'edit' ? 'Agent details' : `Update ${ag.base.cfg.name}`;
  $$('agBFrom').textContent = `From ${ag.base.tag} → new version`;
  $$('agBNext').textContent = mode === 'edit' ? 'Save' : 'Next';
  $$('agBDraft').hidden = mode === 'edit';
  const field = (id, label, req, ctl, help, eg) => `
    <div class="cq-field"><label class="cq-field__label" for="${id}">${label}${req ? '<span class="vx-req">*</span>' : ''}${eg ? `<button type="button" class="ag-eg" data-eg="${eg}">Example</button>` : ''}</label>${ctl}${help ? `<span class="cq-caption-reg vx-hint" id="${id}_h">${help}</span>` : ''}</div>`;
  $$('agBBody').innerHTML =
    field('agName', 'Agent name', true, `<div class="cq-control"><input id="agName" value="${esc(c.name)}" placeholder="Policy compliance checker" autocomplete="off"></div>`) +
    field('agGoal', 'Goal', true, `<div class="cq-control"><input id="agGoal" value="${esc(c.goal)}" placeholder="Define agent’s goal" autocomplete="off"></div>`, 'Define the agent’s goal in 1-2 lines', 'goal') +
    field('agBack', 'Backstory', true, `<div class="cq-control cq-control--textarea"><textarea id="agBack" placeholder="Define agent’s backstory">${esc(c.backstory)}</textarea></div>`, 'Define the agent’s expertise, skills, and personality to guide its behaviour.', 'back') +
    field('agTag', 'Version tag', true, `<div class="cq-control vx-tagctl">${TAG_IC}<input id="agTag" value="${esc(ag.draft.tag)}" placeholder="e.g. v${ag.base.v + 1}" autocomplete="off"></div>`, '', '') +
    `<label class="ag-sub"><span class="ag-sub__t"><span class="cq-body2-reg vx-strong">Make this agent a sub-agent?</span><span class="cq-caption-reg vx-hint">When enabled, this will be used as a sub-agent under agent orchestrator</span></span>
      <input type="checkbox" class="vx-switch" id="agSubT" ${c.subagent === 'true' ? 'checked' : ''} aria-label="Make this agent a sub-agent"></label>`;
  agBasicsSync();
  $$('agBasicsScrim').classList.add('is-open');
  $$('agBasicsScrim').setAttribute('aria-hidden', 'false');
  setTimeout(() => { const t = $$('agTag'); if (t) { t.focus(); t.select(); } }, 60);
}
function agBasicsSync() {
  const err = agTagErr();
  const tagField = $$('agTag').closest('.cq-field');
  let h = tagField.querySelector('.vx-hint, .vx-err');
  if (!h) { h = document.createElement('span'); tagField.appendChild(h); }
  h.className = 'cq-caption-reg ' + (err ? 'vx-err' : 'vx-hint');
  h.textContent = err || `Must be unique. Current version: ${ag.base.tag}.`;
  const m = agBasicMissing();
  $$('agBNext').disabled = !!m;
  $$('agBNote').textContent = m;
}
function closeBasics() {
  $$('agBasicsScrim').classList.remove('is-open');
  $$('agBasicsScrim').setAttribute('aria-hidden', 'true');
}
$$('agBBody').addEventListener('input', e => {
  if (!ag) return;
  const c = ag.draft.cfg, id = e.target.id;
  if (id === 'agName') c.name = e.target.value;
  if (id === 'agGoal') c.goal = e.target.value;
  if (id === 'agBack') c.backstory = e.target.value;
  if (id === 'agTag') ag.draft.tag = e.target.value;
  agBasicsSync();
});
$$('agBBody').addEventListener('change', e => { if (ag && e.target.id === 'agSubT') ag.draft.cfg.subagent = String(e.target.checked); });
$$('agBBody').addEventListener('click', e => {
  const eg = e.target.closest('[data-eg]'); if (!eg || !ag) return;
  e.preventDefault();
  if (eg.dataset.eg === 'goal') { ag.draft.cfg.goal = GOAL_EG; $$('agGoal').value = GOAL_EG; }
  else { ag.draft.cfg.backstory = BACK_EG; $$('agBack').value = BACK_EG; }
  agBasicsSync();
});
$$('agBClose').addEventListener('click', () => { closeBasics(); if (ag && ag.basicsFor !== 'edit') ag = null; });
$$('agBDraft').addEventListener('click', () => agSaveDraft(1));
$$('agBNext').addEventListener('click', () => {
  if (!ag || agBasicMissing()) return;
  closeBasics();
  if (ag.basicsFor === 'edit') { agInvalidate(); renderGraph(); return; }
  openGraph();
});

/* ── step 2 · graphical setup ── */
const ARMS = {
  model:  { label: 'Model',        ic: 'model', req: true, ph: 'Choose the model' },
  instr:  { label: 'Instructions', ic: 'instr', ph: 'Write task specific instructions' },
  ctx:    { label: 'Context',      ic: 'ctx',   ph: 'Add context to your assistant' },
  tools:  { label: 'Tools',        ic: 'tools', ph: 'Connect actions to perform' },
  skills: { label: 'Skills',       ic: 'skill', ph: 'Add capabilities for specific tasks.' },
  guard:  { label: 'Guardrails',   ic: 'guard', ph: 'Set boundaries on what it can say' },
};
const LEFT = ['model', 'instr', 'ctx'], RIGHT = ['tools', 'skills', 'guard'];
const ROW_Y = [0, 125, 250];          /* badge tops; the card's middle sits 45px lower */

function openGraph() {
  renderGraph();
  agCloseSide();
  $$('agWrap').classList.add('is-open');
  $$('agWrap').setAttribute('aria-hidden', 'false');
  agFit();
}
function closeGraph() {
  $$('agWrap').classList.remove('is-open', 'side-open');
  $$('agWrap').setAttribute('aria-hidden', 'true');
  ag = null;
}
const updatedIntg = () => Object.keys(ag.draft.cfg.uses || {}).filter(i => ag.draft.cfg.uses[i] !== ag.base.cfg.uses[i]);

function armBody(k) {
  const c = ag.draft.cfg;
  const chips = list => `<span class="chips">${list.slice(0, 2).map(x => x).join('')}${list.length > 2 ? `<span class="ag-chip more">+${list.length - 2}</span>` : ''}</span>`;
  if (k === 'model') return c.model ? `<span class="tx">${esc(c.model)}</span>` : '';
  if (k === 'instr') return c.instructions ? `<span class="tx">${esc(c.instructions.split('\n')[0])}</span>` : '';
  if (k === 'ctx') return c.context ? `<span class="tx">${esc(c.context)}</span>` : '';
  if (k === 'tools') {
    const intg = Object.keys(c.uses || {}).map(i => `<span class="ag-chip is-intg">${esc(liveById(i).name)} ${esc(tagOf(i, c.uses[i]))}</span>`);
    const tl = (c.tools || []).map(t => `<span class="ag-chip">${esc(t)}</span>`);
    const all = [...intg, ...tl];
    return all.length ? chips(all) : '';
  }
  if (k === 'skills') return (c.skills || []).length ? chips(c.skills.map(s => `<span class="ag-chip">${esc(s)}</span>`)) : '';
  if (k === 'guard') return (c.guards || []).length ? chips(c.guards.map(s => `<span class="ag-chip">${esc(s)}</span>`)) : '';
  return '';
}
function nodeHTML(k, x, y) {
  const a = ARMS[k], body = armBody(k);
  const upd = k === 'tools' && updatedIntg().length;
  return `<div class="ag-node${ag.side === k ? ' is-sel' : ''}${upd ? ' is-upd' : ''}" style="left:${x}px;top:${y}px" data-arm="${k}">
    <span class="ag-badge" data-c="${k}">${agUse(a.ic)}${a.label}${a.req ? '<span class="req">*</span>' : ''}</span>${upd ? '<span class="ag-updtag">Updated</span>' : ''}
    <button class="ag-card${body ? ' is-filled' : ''}" data-open="${k}">${body || `<span class="tx">${a.ph}</span>`}
      <span class="ag-add">${agUse(body ? 'edit' : 'plus')}</span></button>
  </div>`;
}
function renderGraph() {
  const c = ag.draft.cfg;
  $$('agHName').textContent = c.name || ag.base.cfg.name;
  $$('agHTag').textContent = `${ag.draft.tag} · Draft`;
  /* connectors: card edges at x 256 / 296 and 552 / 592; the centre card's middle is at 170 */
  const mid = 170, r = 8;
  const elbow = (x1, y1, x2, y2) => {
    if (Math.abs(y1 - y2) < 2) return `M${x1} ${y1}L${x2} ${y2}`;
    const mx = (x1 + x2) / 2, s = y2 > y1 ? 1 : -1;
    return `M${x1} ${y1}L${mx - r} ${y1}Q${mx} ${y1} ${mx} ${y1 + r * s}L${mx} ${y2 - r * s}Q${mx} ${y2} ${mx + r} ${y2}L${x2} ${y2}`;
  };
  const wires = ROW_Y.map(y => elbow(256, y + 45, 296, mid)).concat(ROW_Y.map(y => elbow(552, mid, 592, y + 45)));
  $$('agGraph').innerHTML = `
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
  renderMain();
  agFit();
}
/* shrink the graph to fit beside the side panel on smaller screens */
function agFit() {
  const cv = document.querySelector('.ag-canvas'); if (!cv || !cv.clientWidth) return;
  const w = cv.clientWidth - (ag && ag.side ? 360 : 0) - 48, h = cv.clientHeight - 48;
  const s = Math.max(0.55, Math.min(1, w / 848, h / 340));
  $$('agGraph').style.transform = s < 1 ? `scale(${s})` : '';
}
addEventListener('resize', () => { if (ag) agFit(); });
function renderMain() {
  const b = $$('agMain');
  b.classList.toggle('is-testing', ag.testing);
  if (ag.testing) b.innerHTML = `<span class="ag-spin"></span>Testing…`;
  else if (ag.tested) b.textContent = `Publish ${ag.draft.tag}`;
  else b.textContent = 'Test Agent';
}
function agInvalidate() { if (ag.tested) { ag.tested = false; renderMain(); } }

$$('agGraph').addEventListener('click', e => {
  if (!ag) return;
  if (e.target.closest('[data-basics]')) { openBasics('edit'); return; }
  const o = e.target.closest('[data-open]');
  if (o) agOpenSide(o.dataset.open);
});

/* side panels, one per arm */
function agOpenSide(k) {
  ag.side = k;
  const a = ARMS[k];
  $$('agSHead').innerHTML = `<span class="ag-badge" data-c="${k}" style="margin:0">${agUse(a.ic)}${a.label}</span><span class="sp"></span>
    <button class="cq-icon-btn" id="agSX" aria-label="Close panel"><svg width="16" height="16"><use href="#ag-i-x"/></svg></button>`;
  renderSide();
  $$('agWrap').classList.add('side-open');
  renderGraph();
}
function agCloseSide() {
  if (!ag) return;
  ag.side = null;
  $$('agWrap').classList.remove('side-open');
  renderGraph();
}
const tick = `<svg class="tick" width="16" height="16"><use href="#ag-i-check"/></svg>`;
function renderSide() {
  const k = ag.side, c = ag.draft.cfg, body = $$('agSBody');
  const label = (t, req) => `<span class="cq-field__label">${t}${req ? '<span class="vx-req">*</span>' : ''}</span>`;
  if (k === 'model') {
    body.innerHTML = `<div class="ag-sec">${label('Select model', true)}<div class="ag-list">${MODELS.map(m => `
      <button class="ag-row${c.model === m ? ' is-on' : ''}" data-model="${esc(m)}">${esc(m)}${tick}</button>`).join('')}</div></div>`;
  }
  if (k === 'instr') {
    body.innerHTML = `
      <div class="cq-field">${label('Instructions', true)}<div class="cq-control cq-control--textarea"><textarea data-f="instructions" >${esc(c.instructions)}</textarea></div>
        <span class="ag-help">Detailed instructions on what the agent should do. Include step-by-step guidance.</span></div>
      <div class="cq-field">${label('Expected output', true)}<div class="cq-control"><input data-f="expected" value="${esc(c.expected)}"></div>
        <span class="ag-help">Define the format and content of the agent’s final output.</span></div>
      <div class="cq-field">${label('Output parameter', true)}<div class="cq-control"><input data-f="outparam" value="${esc(c.outparam)}"></div>
        <span class="ag-help">Give a name to the output of the agent</span></div>
      <div class="ag-adv"><span class="cq-caption-med" style="color:var(--text-secondary)">Adv. options</span>
        <div class="ag-adv__r">Max. iterations<input type="range" min="1" max="50" value="${esc(c.maxiter)}" data-f="maxiter"><span class="num" id="agIter">${esc(c.maxiter)}</span></div>
        <label class="ag-adv__r">Include planning before executing<span style="flex:1"></span><input type="checkbox" class="vx-switch" data-f="planning" ${c.planning === 'true' ? 'checked' : ''}></label>
      </div>`;
  }
  if (k === 'ctx') {
    body.innerHTML = `<div class="cq-field">${label('Context')}<div class="cq-control cq-control--textarea"><textarea data-f="context"  placeholder="Add context to your assistant">${esc(c.context)}</textarea></div>
      <span class="ag-help">Anything the agent should always know: links, docs, team conventions.</span></div>`;
  }
  if (k === 'tools') {
    const left = TOOL_OPTS.filter(t => !(c.tools || []).includes(t));
    body.innerHTML = `
      <div class="ag-sec">${label('Integrations')}
        ${Object.keys(c.uses || {}).map(iid => {
          const cur = c.uses[iid], was = ag.base.cfg.uses[iid];
          return `<div class="ag-intg"><div class="ag-intg__r">
              <span class="cq-logo-tile cq-logo-tile--sm">${mark(liveById(iid).lg)}</span>
              <span class="n">${esc(liveById(iid).name)}</span>
              <div class="cq-control"><select data-uses="${iid}">${vers(iid).map(x => `<option value="${x.v}"${x.v === cur ? ' selected' : ''}>${esc(x.tag)}${x.v === latestOf(iid).v ? ' (latest)' : ''}</option>`).join('')}</select><svg class="cq-ic" width="16" height="16" viewBox="0 0 16 16"><use href="#ic-pp_chevron"/></svg></div>
            </div>${cur !== was ? `<span class="cq-badge" data-tone="blue" style="align-self:flex-start">${esc(tagOf(iid, was))} → ${esc(tagOf(iid, cur))}</span>` : ''}</div>`;
        }).join('')}
      </div>
      <div class="ag-sec">${label('Select tools', true)}
        <div class="cq-control"><select id="agAddTool"><option value="">Select</option>${left.map(t => `<option>${esc(t)}</option>`).join('')}</select><svg class="cq-ic" width="16" height="16" viewBox="0 0 16 16"><use href="#ic-pp_chevron"/></svg></div>
        <div class="ag-pills">${(c.tools || []).map(t => `<span class="ag-pill">${esc(t)}<button data-rmtool="${esc(t)}" aria-label="Remove ${esc(t)}"><svg width="12" height="12"><use href="#ag-i-x"/></svg></button></span>`).join('')}</div>
      </div>
      <div class="ag-sec">${label('Use a tool’s output as the final answer <span class="vx-hint" style="font-weight:400">(optional)</span>')}
        <div class="cq-control"><select data-f="finaltool"><option value="">Select</option>${(c.tools || []).map(t => `<option${c.finaltool === t ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select><svg class="cq-ic" width="16" height="16" viewBox="0 0 16 16"><use href="#ic-pp_chevron"/></svg></div>
        <span class="ag-help">Choose one of the selected tools whose result should be returned as the agent’s final answer. Leave empty to let the agent compose its own response.</span>
      </div>`;
  }
  if (k === 'skills' || k === 'guard') {
    const key = k === 'skills' ? 'skills' : 'guards', opts = k === 'skills' ? SKILL_OPTS : GUARD_OPTS;
    body.innerHTML = `<div class="ag-sec">${label(k === 'skills' ? 'Add skills' : 'Set boundaries')}<div class="ag-list">${opts.map(s => `
      <button class="ag-row${(c[key] || []).includes(s) ? ' is-on' : ''}" data-toggle="${key}" data-val="${esc(s)}">${esc(s)}${tick}</button>`).join('')}</div></div>`;
  }
}
const agChanged = () => { agInvalidate(); renderGraph(); };
$$('agSBody').addEventListener('click', e => {
  if (!ag) return;
  const c = ag.draft.cfg;
  const m = e.target.closest('[data-model]');
  if (m) { c.model = m.dataset.model; renderSide(); agChanged(); return; }
  const t = e.target.closest('[data-toggle]');
  if (t) { const k = t.dataset.toggle, list = [...(c[k] || [])], i = list.indexOf(t.dataset.val); i >= 0 ? list.splice(i, 1) : list.push(t.dataset.val); c[k] = list; renderSide(); agChanged(); return; }
  const r = e.target.closest('[data-rmtool]');
  if (r) { c.tools = c.tools.filter(x => x !== r.dataset.rmtool); if (c.finaltool === r.dataset.rmtool) c.finaltool = ''; renderSide(); agChanged(); }
});
$$('agSBody').addEventListener('input', e => {
  if (!ag) return;
  const f = e.target.dataset.f; if (!f || e.target.type === 'checkbox' || e.target.tagName === 'SELECT') return;
  ag.draft.cfg[f] = e.target.value;
  if (f === 'maxiter') $$('agIter').textContent = e.target.value;
  agChanged();
});
$$('agSBody').addEventListener('change', e => {
  if (!ag) return;
  const c = ag.draft.cfg, t = e.target;
  if (t.dataset.uses) { c.uses = { ...c.uses, [t.dataset.uses]: Number(t.value) }; renderSide(); agChanged(); return; }
  if (t.id === 'agAddTool' && t.value) { c.tools = [...(c.tools || []), t.value]; renderSide(); agChanged(); return; }
  if (t.dataset.f === 'planning') { c.planning = String(t.checked); agChanged(); return; }
  if (t.dataset.f === 'finaltool') { c.finaltool = t.value; agChanged(); }
});
$$('agSHead').addEventListener('click', e => { if (e.target.closest('#agSX')) agCloseSide(); });
$$('agSDone').addEventListener('click', agCloseSide);

/* test → publish */
function agMissing() {
  const c = ag.draft.cfg;
  if (!c.model) return ['model', 'Choose a model first'];
  if (!String(c.instructions || '').trim()) return ['instr', 'Add task instructions first'];
  if (!(c.tools || []).length && !Object.keys(c.uses || {}).length) return ['tools', 'Connect at least one tool'];
  return null;
}
$$('agMain').addEventListener('click', () => {
  if (!ag || ag.testing) return;
  if (ag.tested) return agPublish();
  const miss = agMissing();
  if (miss) { agOpenSide(miss[0]); toast(miss[1]); return; }
  ag.testing = true; renderMain();
  const token = ag;
  setTimeout(() => {
    if (ag !== token) return;
    ag.testing = false; ag.tested = true; renderMain();
    const c = ag.draft.cfg;
    const intg = Object.keys(c.uses || {}).map(i => `${liveById(i).name} ${tagOf(i, c.uses[i])}`).join(', ');
    toast(`Test passed. ${c.name} ran 3 steps in 4.2s using ${intg}.`);
  }, 1300);
});
function agSaveDraft(step) {
  if (!ag) return;
  ENT[ag.key].draft = { tag: (ag.draft.tag || '').trim(), cfg: clone(ag.draft.cfg), step, savedAt: today() };
  const o = ag.o;
  closeBasics(); closeGraph();
  o.onDraft && o.onDraft();
}
$$('agDraft').addEventListener('click', () => agSaveDraft(2));
$$('agClose').addEventListener('click', closeGraph);
function agPublish() {
  const key = ag.key, e = ENT[key], v = ag.base.v + 1;
  const ch = changes(key, ag.base.cfg, ag.draft.cfg).map(c => c.k.toLowerCase());
  const note = ch.length ? 'Changed ' + (ch.length > 1 ? ch.slice(0, -1).join(', ') + ' and ' + ch[ch.length - 1] : ch[0]) : 'Published';
  e.versions.push({ v, tag: ag.draft.tag.trim(), date: today(), by: ME, note, cfg: clone(ag.draft.cfg) });
  e.draft = null;
  const o = ag.o;
  closeGraph();
  o.onPublish(v);
}

/* Full update: an agent opens this editor instead of the form editor. */
$$('vxUseBody').addEventListener('click', e => {
  const b = e.target.closest('[data-upd]'); if (!b || FLOW === 'quick') return;
  const key = b.dataset.upd;
  if (ENT[key].kind !== 'agent') return;
  e.stopImmediatePropagation();
  const l = latestOf(key), it = liveById(up.id), tag = tagOf(up.id, up.v);
  openAgentUpdate(key, {
    preset: { uses: { [up.id]: up.v } },
    onPublish: (v) => { renderUsages(); toast(`Published ${latestOf(key).cfg.name} ${tagOf(key, v)}. It now uses ${it.name} ${tag}.`); },
    onDraft: () => { renderUsages(); toast(`Saved a draft of ${l.cfg.name}. Continue it from this list.`); },
  });
}, true);
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !ag) return;
  e.stopImmediatePropagation();
  if ($$('agBasicsScrim').classList.contains('is-open')) { $$('agBClose').click(); return; }
  if (ag.side) { agCloseSide(); return; }
  closeGraph();
}, true);
