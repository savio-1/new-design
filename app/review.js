/* ════════════════════════════════════════════════════════════════════
   MARKETPLACE REVIEW
   Shared by every page in the app. Anything that moves between a
   workspace and the Marketplace passes five stages, export then import:

     publishing (Finance → Marketplace)        adding (Marketplace → Finance)
     1 Export policy check   Finance policy    1 Export policy check   Marketplace policy
     2 Export admin approval Workspace admin    2 Export admin approval Platform admin
     3 Travel                                  3 Travel
     4 Import policy check   Marketplace       4 Import policy check   Finance policy
     5 Import admin approval Platform admin    5 Import admin approval Workspace admin

   Policy checks and travel run on their own; admin approvals wait for a
   person. Workspace admins approve from Monitoring, the platform admin
   from the Admin panel; the bell on every page says when one is waiting.
   The state lives with the shell (cqWorkspace); approvals are written
   back to it, so every page sees the same request.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  if (window.cqReview) return;
  var inShell = window.parent !== window;
  function post(m) { if (inShell) parent.postMessage(m, '*'); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function byId(id) { return document.getElementById(id); }
  function listAnd(xs) { return xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]; }
  function clock(t) { return new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); }

  var HOME = 'Finance';
  var WS_ADMINS = ['Priya Nair', 'Arjun Mehta'];
  var PLATFORM_ADMIN = 'Hitesh Vijay';
  var AUTO_MS = 1500;
  /* In this prototype an admin answers your own requests after a short
     wait, so the flow can be followed end to end. Other people's requests
     (the samples) wait for you to decide in the Admin panel or Monitoring. */
  var ADMIN_MS = 3500;
  var ITEMS = [];          /* requests from the shell */
  var SAMPLES = [];        /* other people's requests, for the admin views */
  var subs = [];

  /* ── The stages ── */
  function isPub(w) { return w.flow === 'publish'; }
  /* Shared from your workspace straight to another workspace. */
  function isWsShare(w) { return w.flow === 'share-ws'; }
  function isOut(w) { return isPub(w) || isWsShare(w); }
  function stagesOf(w) {
    var ws = w.workspace || HOME;
    if (isWsShare(w)) return [
      { k: 'xpol', name: 'Export policy check', who: 'Workspace policy', auto: true,
        checks: [['Sharing rules', 'Only the details marked shared leave the workspace'], ['Secrets', w.secrets && w.secrets.length ? 'Keys shared for ' + listAnd(w.secrets) + ' are allowed to leave' : 'No keys or sign-ins leave the workspace']] },
      { k: 'xadm', name: 'Export admin approval', who: 'Workspace admin', role: 'ws', ws: ws },
      { k: 'travel', name: 'Travel', who: 'Copied into the ' + (w.target || 'other') + ' workspace', auto: true },
      { k: 'ipol', name: 'Import policy check', who: (w.target || 'Target') + ' workspace policy', auto: true,
        checks: [['Integrations allowed', 'The integrations it uses are on the ' + (w.target || 'target') + ' allow-list'], ['Model allowed', (w.model || 'Its model') + ' is approved there']] },
      { k: 'iadm', name: 'Import admin approval', who: (w.target || 'Target') + ' workspace admin', role: 'ws', ws: w.target }
    ];
    return isPub(w) ? [
      { k: 'xpol', name: 'Export policy check', who: 'Workspace policy', auto: true,
        checks: [['Sharing rules', 'Only the details marked shared leave the workspace'], ['Secrets', w.secrets && w.secrets.length ? 'Keys shared for ' + listAnd(w.secrets) + ' are allowed to leave' : 'No keys or sign-ins leave the workspace'], ['Data classification', 'Nothing classified confidential is attached']] },
      { k: 'xadm', name: 'Export admin approval', who: 'Workspace admin', role: 'ws', ws: ws },
      { k: 'travel', name: 'Travel', who: 'Packaged and moved to the Marketplace', auto: true },
      { k: 'ipol', name: 'Import policy check', who: 'Marketplace import policy', auto: true,
        checks: [['Listing complete', 'Name, description, about, industry and function are filled in'], ['No customer data', 'Nothing in the shared details holds customer or personal data'], ['Naming guidelines', 'The name and description follow the Marketplace guidelines']] },
      { k: 'iadm', name: 'Import admin approval', who: 'Platform admin', role: 'platform' }
    ] : [
      { k: 'xpol', name: 'Export policy check', who: 'Marketplace export policy', auto: true,
        checks: [['Publisher verified', (w.publisher || 'The publisher') + ' is a verified Marketplace publisher'], ['Listing current', 'This is the latest approved version']] },
      { k: 'xadm', name: 'Export admin approval', who: 'Platform admin', role: 'platform' },
      { k: 'travel', name: 'Travel', who: 'Copied into the ' + ws + ' workspace', auto: true },
      { k: 'ipol', name: 'Import policy check', who: 'Workspace policy', auto: true,
        checks: [['Integrations allowed', w.shared && w.shared.length ? listAnd(w.shared) + (w.shared.length === 1 ? ' is' : ' are') + ' on the allow-list' : 'Uses no integrations'], ['Model allowed', (w.model || 'Its model') + ' is approved here'], ['Credential policy', w.secrets && w.secrets.length ? 'Publisher keys in ' + listAnd(w.secrets) + ' are allowed' : 'No publisher keys included'], ['Data residency', 'Runs in the workspace region, EU West']] },
      { k: 'iadm', name: 'Import admin approval', who: 'Workspace admin', role: 'ws', ws: ws }
    ];
  }
  /* Where a request stands: the stage it is on, and whether that stage is
     running, waiting for a person, done or rejected. */
  function stageOf(w) {
    var S = stagesOf(w), t = w.requestedAt || Date.now(), now = Date.now(), ap = w.approvals || {}, times = [], seen = {};
    for (var i = 0; i < S.length; i++) {
      var st = S[i];
      if (st.auto) {
        if (now < t + AUTO_MS) return { i: i, state: 'running', stages: S, times: times, ap: seen };
        t += AUTO_MS; times[i] = t;
      } else {
        var a = ap[st.k];
        if (!a && !w.sample && now >= t + ADMIN_MS) a = { by: st.role === 'platform' ? PLATFORM_ADMIN : WS_ADMINS[0], at: t + ADMIN_MS };
        if (!a) return { i: i, state: 'waiting', stages: S, times: times, ap: seen };
        if (a.rejected) return { i: i, state: 'rejected', stages: S, times: times, by: a.by, note: a.note, ap: seen };
        seen[st.k] = a; t = Math.max(t, a.at); times[i] = a.at;
      }
    }
    return { i: S.length, state: 'done', stages: S, times: times, ap: seen };
  }
  function doneLabel(w) { return isWsShare(w) ? 'Shared to ' + (w.target || 'the workspace') : isPub(w) ? 'Live on the Marketplace' : 'Ready to add'; }
  function stateLabel(w, s) {
    s = s || stageOf(w);
    if (s.state === 'done') return doneLabel(w);
    var st = s.stages[s.i];
    if (s.state === 'rejected') return 'Rejected at ' + st.name.toLowerCase();
    if (s.state === 'waiting') return 'Waiting for ' + (st.role === 'platform' ? 'platform admin' : 'workspace admin');
    return st.k === 'travel' ? 'In transit' : st.k === 'xpol' ? 'Checking export policy' : 'Checking import policy';
  }
  var SD = {
    check: '<svg viewBox="0 0 8 8" fill="none" aria-hidden="true"><path d="m1.9 4.1 1.4 1.4 2.8-3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    clock: '<svg viewBox="0 0 8 8" fill="none" aria-hidden="true"><path d="M4 2v2l1.3.9" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    x: '<svg viewBox="0 0 8 8" fill="none" aria-hidden="true"><path d="m2.4 2.4 3.2 3.2m0-3.2-3.2 3.2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>'
  };
  var IC = {
    check: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    up: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 12.5v-9M4 7.5l4-4 4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    down: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 3.5v9M4 8.5l4 4 4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    clock: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.5"/><path d="M8 4.8V8l2.2 1.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    x: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4.5 4.5 7 7m0-7-7 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    spin: '<span class="cqr-spin" aria-hidden="true"></span>',
    bell: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 6.5a4 4 0 0 1 8 0v2.8l1.2 2.2H2.8L4 9.3V6.5Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M6.5 13a1.6 1.6 0 0 0 3 0" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>'
  };
  /* The tag says only where it stands; the full line is its tooltip. */
  function shortLabel(w, s) {
    if (s.state === 'done') return isWsShare(w) ? 'Shared' : isPub(w) ? 'Live' : 'Ready';
    if (s.state === 'rejected') return 'Rejected';
    if (s.state === 'waiting') return 'Waiting';
    return s.stages[s.i].k === 'travel' ? 'In transit' : 'Checking';
  }
  /* The status, kept short: the tag and, while it is moving, the stage it is on. */
  function statusCell(w, s) {
    s = s || stageOf(w);
    var open = s.state !== 'done' && s.state !== 'rejected';
    return '<span class="cqr-stage__top">' + pill(w, s) + (open ? '<span class="cqr-stage__s">' + E(s.stages[s.i].name) + '</span>' : '') + '</span>';
  }
  function typeTag(w) { return isWsShare(w) ? '<span class="cqr-type is-pub">' + IC.up + 'Share to workspace</span>' : isPub(w) ? '<span class="cqr-type is-pub">' + IC.up + 'Share to marketplace</span>' : '<span class="cqr-type is-add">' + IC.down + 'Add to workspace</span>'; }
  function wsColor(n) { var c = { Finance: '#2f7bff', Marketing: '#7c5cff', Sales: '#e8632b', Support: '#159f7a', 'Customer success': '#159f7a', 'Design systems': '#e8632b' }; return c[n] || '#5a5a5a'; }
  function pill(w, s) {
    s = s || stageOf(w);
    var cls = s.state === 'done' ? 'is-ok' : s.state === 'waiting' ? 'is-wait' : s.state === 'rejected' ? 'is-rej' : '';
    var ic = s.state === 'done' ? IC.check : s.state === 'waiting' ? IC.clock : s.state === 'rejected' ? IC.x : IC.spin;
    return '<span class="cqr-pill ' + cls + '" title="' + E(stateLabel(w, s)) + '">' + ic + E(shortLabel(w, s)) + '</span>';
  }
  function bars(w, s) {
    s = s || stageOf(w);
    return '<span class="cqr-bars" aria-hidden="true">' + s.stages.map(function (_, j) {
      var c = s.state === 'done' || j < s.i ? 'is-done' : j === s.i ? (s.state === 'waiting' ? 'is-wait' : s.state === 'rejected' ? 'is-rej' : 'is-now') : '';
      return '<i class="' + c + '"></i>';
    }).join('') + '</span>';
  }
  function stepText(w, s) {
    s = s || stageOf(w);
    return s.state === 'done' ? 'All 5 stages passed' : 'Stage ' + (s.i + 1) + ' of 5 · ' + s.stages[s.i].name;
  }
  /* The tracker. opts.role ('ws' | 'platform') adds Approve and Reject to
     the stage that role decides; opts.links adds, for the requester, a
     shortcut to where that admin reviews it. */
  /* The stages, kept light: one line each, a time on the right, and a
     second line only where someone has to act or something went wrong. */
  function trackerHTML(w, opts) {
    opts = opts || {};
    var s = stageOf(w), t0 = w.requestedAt || Date.now(), ap = w.approvals || {};
    var step = function (c, dot, title, time, sub, extra) {
      return '<li class="cqr-step ' + c + '"><span class="cqr-sd">' + dot + '</span><span class="cqr-step__b"><span class="cqr-step__t">' + title +
        (time ? '<span class="cqr-time">' + time + '</span>' : '') + '</span>' + (sub ? '<span class="cqr-step__s">' + E(sub) + '</span>' : '') + (extra || '') + '</span></li>';
    };
    var html = '<ol class="cqr-steps">' + step('is-done', SD.check, isOut(w) ? 'Submitted' : 'Requested', clock(t0), 'by ' + (w.requester || 'you'));
    s.stages.forEach(function (st, j) {
      var c = s.state === 'done' || j < s.i ? 'is-done' : j === s.i ? (s.state === 'waiting' ? 'is-wait' : s.state === 'rejected' ? 'is-rej' : 'is-now') : 'is-todo';
      var dot = c === 'is-done' ? SD.check : c === 'is-wait' ? SD.clock : c === 'is-rej' ? SD.x : '';
      var sub = '', time = '', extra = '';
      if (c === 'is-done') {
        if (!st.auto) { var a = s.ap[st.k] || ap[st.k] || {}; sub = 'Approved by ' + (a.by || 'an admin') + (a.note ? ' · “' + a.note + '”' : ''); time = clock(a.at || Date.now()); }
        else time = s.times[j] ? clock(s.times[j]) : '';
      } else if (c === 'is-now') {
        sub = st.k === 'travel' ? 'Moving' : 'Running ' + (st.checks ? st.checks.length + ' checks' : 'checks');
      } else if (c === 'is-wait') {
        sub = 'Waiting for ' + st.who.toLowerCase();
        if (opts.role && opts.role === st.role) {
          extra = '<div class="cqr-decide">' +
            '<div class="cqr-decide__acts"><button type="button" class="cqr-btn cqr-btn--ghost" data-cqr-reject="' + E(w.ref) + '|' + st.k + '">Reject</button>' +
            '<button type="button" class="cqr-btn cqr-btn--primary" data-cqr-approve="' + E(w.ref) + '|' + st.k + '">Approve</button></div></div>';
        } else if (opts.links) {
          extra = '<button type="button" class="cqr-link" data-cqr-goto="' + (st.role === 'platform' ? 'admin' : 'monitoring') + '|' + E(w.ref) + '">' +
            (st.role === 'platform' ? 'Open in Admin panel' : 'Open in Monitoring') + ' →</button>';
        }
      } else if (c === 'is-rej') {
        sub = 'Rejected by ' + (s.by || 'an admin') + (s.note ? ' · “' + s.note + '”' : '');
      }
      html += step(c, dot, E(st.name), time, sub, extra);
    });
    var last = s.state === 'done';
    html += step(last ? 'is-done' : 'is-todo', last ? IC.check : '', doneLabel(w), '', '') + '</ol>';
    return html;
  }

  /* ── Who has to act ── */
  function all() { return ITEMS.concat(SAMPLES); }
  function requests() { return all().filter(function (w) { return isOut(w) || w.status === 'requested' || w.approvals; }); }
  function pendingFor(role) {
    return requests().filter(function (w) { var s = stageOf(w); return s.state === 'waiting' && s.stages[s.i].role === role; });
  }
  function find(ref) { var a = all(); for (var i = 0; i < a.length; i++) if (a[i].ref === ref) return a[i]; return null; }
  function decide(ref, key, ok, note) {
    var w = find(ref); if (!w) return;
    w.approvals = w.approvals || {};
    w.approvals[key] = { by: 'You', at: Date.now(), rejected: !ok, note: note || '' };
    if (!w.sample) post({ cqWsUpdate: w });
    emit();
  }
  function emit() { subs.forEach(function (f) { try { f(); } catch (e) {} }); paintBells(); }

  /* ── Styles, against the platform's own tokens ── */
  var css = document.createElement('style');
  css.textContent = [
    ':root{--backgrounds-badge-orange:#241101;--strokes-colour-orange:#8a480f;--text-coloured-orange:#ffc470;--backgrounds-badge-red:#2b0a08;--strokes-colour-red:#771208;--text-coloured-red:#ffafa3}',
    ':root[data-mode="light"]{--backgrounds-badge-orange:#fff4e5;--strokes-colour-orange:#fcd19c;--text-coloured-orange:#8a480f;--backgrounds-badge-red:#fff5f5;--strokes-colour-red:#ffc7c2;--text-coloured-red:#dc3412}',
    '.cqr-spin{width:10px;height:10px;flex:none;display:inline-block;border-radius:50%;border:1.6px solid currentColor;border-right-color:transparent;animation:cqr-rot .8s linear infinite}',
    '@keyframes cqr-rot{to{transform:rotate(360deg)}}',
    '.cqr-pill{height:22px;box-sizing:border-box;display:inline-flex;align-items:center;gap:5px;padding:0 8px 0 7px;border-radius:11px;white-space:nowrap;vertical-align:middle;font:500 11px/1 var(--font-geist);letter-spacing:0;',
    '.cqr-pill svg{width:12px;height:12px;flex:none;display:block}',
    '.cqr-pill .cqr-spin{width:10px;height:10px;border-width:1.6px;box-sizing:border-box}',
    '  background:var(--backgrounds-badge-blue);border:1px solid var(--strokes-colour-blue);color:var(--text-coloured-blue)}',
    '.cqr-pill.is-ok{background:var(--backgrounds-badge-green);border-color:var(--strokes-colour-green);color:var(--text-coloured-green)}',
    '.cqr-pill.is-wait{background:var(--backgrounds-badge-orange);border-color:var(--strokes-colour-orange);color:var(--text-coloured-orange)}',
    '.cqr-pill.is-rej{background:var(--backgrounds-badge-red,rgba(220,52,18,.12));border-color:var(--strokes-colour-red,rgba(220,52,18,.4));color:var(--text-coloured-red,#ff7a5c)}',
    '.cqr-bars{display:grid;grid-template-columns:repeat(5,1fr);gap:3px;min-width:120px}',
    '.cqr-bars i{height:4px;border-radius:2px;background:var(--backgrounds-card-bg-4)}',
    '.cqr-bars i.is-done{background:var(--text-coloured-green)}',
    '.cqr-bars i.is-wait{background:var(--text-coloured-orange)}',
    '.cqr-bars i.is-rej{background:var(--text-coloured-red,#ff7a5c)}',
    '.cqr-bars i.is-now{background:var(--text-coloured-blue)}',
    '.cqr-steps{display:flex;flex-direction:column;margin:0;padding:0;list-style:none}',
    '.cqr-step{position:relative;display:grid;grid-template-columns:12px minmax(0,1fr);column-gap:14px;padding-bottom:14px}',
    '.cqr-time{margin-left:auto;padding-left:8px;color:var(--text-teritiary);font:400 12px/16px var(--font-geist)}',
    '.cqr-step.is-todo .cqr-step__t{color:var(--text-teritiary);font-weight:400}',
    '.cqr-step:last-child{padding-bottom:0}',
    '.cqr-step::before{content:"";position:absolute;left:5px;top:22px;bottom:-2px;width:2px;border-radius:1px;background:var(--strokes-line-1)}',
    '.cqr-step:last-child::before{display:none}',
    '.cqr-step.is-done::before{background:var(--text-coloured-green)}',
    '.cq-seg > button{transition:background .15s ease,color .15s ease}',
    '.cq-seg > button:not(.is-active):hover{color:var(--text-primary);background:color-mix(in srgb,var(--backgrounds-card-bg-2) 55%,transparent)}',
    '.cqr-sd{position:relative;z-index:1;width:12px;height:12px;margin-top:6px;box-sizing:border-box;border-radius:50%;display:flex;align-items:center;justify-content:center;border:1.5px solid var(--strokes-line-1);background:var(--backgrounds-card-bg-2,#1c1c1c);color:var(--backgrounds-page-bg-1,#121212)}',
    '.cqr-sd svg{width:8px;height:8px;display:block}',
    '.is-done > .cqr-sd{border:0;background:var(--text-coloured-green)}',
    '.is-wait > .cqr-sd{border:0;background:var(--text-coloured-orange)}',
    '.is-rej > .cqr-sd{border:0;background:var(--text-coloured-red,#ff7a5c)}',
    '.is-now > .cqr-sd{border-color:var(--text-coloured-blue);border-right-color:transparent;background:none;animation:cqr-rot .8s linear infinite}',
    '.cqr-step__b{display:flex;flex-direction:column;gap:2px;min-width:0;padding-top:2px}',
    '.cqr-step__t{display:flex;align-items:center;gap:8px;color:var(--text-primary);font:500 14px/20px var(--font-geist);letter-spacing:-.4px}',
    '.is-todo .cqr-step__t{color:var(--text-teritiary)}',
    '.cqr-n{color:var(--text-teritiary);font:400 11px/1 var(--font-geist-mono,monospace)}',
    '.cqr-step__s{color:var(--text-secondary);font:400 12px/16px var(--font-geist)}',
    '.cqr-tag{height:20px;display:inline-flex;align-items:center;gap:5px;padding:0 7px;border-radius:10px;font:500 11px/1 var(--font-geist);background:var(--backgrounds-badge-blue);color:var(--text-coloured-blue)}',
    '.cqr-tag.is-ok{background:var(--backgrounds-badge-green);color:var(--text-coloured-green)}',
    '.cqr-tag.is-wait{background:var(--backgrounds-badge-orange);color:var(--text-coloured-orange)}',
    '.cqr-tag.is-rej{background:var(--backgrounds-badge-red,rgba(220,52,18,.12));color:var(--text-coloured-red,#ff7a5c)}',
    '.cqr-checks{margin:8px 0 0;padding:8px 10px;list-style:none;display:flex;flex-direction:column;gap:6px;border-radius:10px;background:var(--backgrounds-page-bg-2);border:1px solid var(--strokes-line-3)}',
    '.cqr-checks li{display:grid;grid-template-columns:16px minmax(0,1fr);gap:8px;color:var(--text-teritiary);font:400 12px/16px var(--font-geist)}',
    '.cqr-checks li b{display:block;font-weight:500;color:var(--text-secondary)}',
    '.cqr-checks li.is-ok .ci{color:var(--text-coloured-green)}',
    '.cqr-checks .ci{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;color:var(--text-coloured-blue)}',
    '.cqr-decide{display:flex;flex-direction:column;gap:8px;margin-top:10px;padding:10px;border-radius:10px;background:var(--backgrounds-badge-orange);border:1px solid var(--strokes-colour-orange)}',
    '.cqr-note{width:100%;box-sizing:border-box;min-height:56px;padding:8px 10px;border-radius:8px;resize:vertical;background:var(--backgrounds-type-default-bg-1);border:1px solid var(--strokes-type-default);',
    '  color:var(--text-primary);font:400 13px/18px var(--font-geist)}',
    '.cqr-note:focus{outline:none;border-color:var(--strokes-card-selected)}',
    '.cqr-decide__acts{display:flex;justify-content:flex-end;gap:8px}',
    '.cqr-btn{height:32px;padding:0 12px;border-radius:8px;border:0;cursor:pointer;font:500 13px/18px var(--font-geist)}',
    '.cqr-btn--primary{background:var(--backgrounds-button-primary);color:#fff}',
    '.cqr-btn--ghost{background:none;border:1px solid var(--strokes-line-1);color:var(--text-primary)}',
    '.cqr-link{align-self:flex-start;margin-top:6px;padding:0;border:0;background:none;cursor:pointer;color:var(--text-coloured-blue);font:500 12px/16px var(--font-geist)}',
    '.cqr-link:hover{text-decoration:underline}',
    /* Menus off the header: bell and workspace switch */
    '.cqr-menu{position:fixed;z-index:500;width:360px;max-height:min(480px,calc(100vh - 80px));overflow-y:auto;padding:6px;border-radius:12px;',
    '  background:var(--backgrounds-card-bg-2);border:1px solid var(--strokes-card-default);box-shadow:0 12px 32px rgba(0,0,0,.35);font-family:var(--font-geist);color:var(--text-primary)}',
    '.cqr-menu[hidden]{display:none}',
    '.cqr-menu--ws{width:260px}',
    '.cqr-menu__h{display:flex;align-items:center;justify-content:space-between;padding:8px 10px 6px;color:var(--text-teritiary);font:500 11px/16px var(--font-geist);letter-spacing:.04em;text-transform:uppercase}',
    '.cqr-mi{width:100%;display:flex;align-items:flex-start;gap:10px;padding:8px 10px;border:0;border-radius:8px;background:none;cursor:pointer;text-align:left;color:inherit;font:400 13px/18px var(--font-geist)}',
    '.cqr-mi:hover{background:var(--backgrounds-card-bg-4)}',
    '.cqr-mi .av{width:20px;height:20px;flex:none;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font:500 11px/1 var(--font-geist);color:#fff}',
    '.cqr-mi .tx{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px}',
    '.cqr-mi .tx b{font-weight:500}',
    '.cqr-mi .tx small{color:var(--text-teritiary);font-size:12px;line-height:16px}',
    '.cqr-mi .ck{flex:none;color:var(--text-coloured-blue);display:inline-flex;margin-top:2px}',
    '.cqr-mi .ic{width:28px;height:28px;flex:none;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;background:var(--backgrounds-badge-orange);color:var(--text-coloured-orange)}',
    '.cqr-mi--admin{align-items:center}',
    '.cqr-mi--one{align-items:center}',
    '.cqr-mi--admin .ic{background:var(--backgrounds-badge-blue);color:var(--text-coloured-blue)}',
    '.cqr-menu--pm{width:280px}',
    '.cqr-mi--req{align-items:center}',
    '.cqr-mdot{width:8px;height:8px;margin-left:auto;align-self:center;border-radius:50%;background:var(--red-500,#f24822);flex:none}',
    '.cqr-av-dot{position:absolute;top:0;right:0;width:9px;height:9px;border-radius:50%;background:var(--red-500,#f24822);box-shadow:0 0 0 2px var(--backgrounds-card-bg-5,#1b1b1b);pointer-events:none}',
    '.cqr-av-pulse{animation:cqr-pulse 1.1s ease-out 2;border-radius:50%}',
    '@keyframes cqr-pulse{0%{box-shadow:0 0 0 0 rgba(13,153,255,.7)}100%{box-shadow:0 0 0 12px rgba(13,153,255,0)}}',
    '.cqr-fly{position:fixed;z-index:700;width:12px;height:12px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#7cc4ff,#0d99ff 60%);box-shadow:0 0 0 3px rgba(13,153,255,.18),0 0 16px rgba(13,153,255,.7);pointer-events:none;will-change:transform}',
    /* Design-system Tooltip: the dark grey-950 bubble, white text, 6px corners and a soft shadow, with a
       rounded caret that points at the middle of the avatar (--tip-x is set where it is placed). */
    '.cqr-hint{position:fixed;z-index:650;max-width:248px;padding:8px 10px;border-radius:6px;background:#1b1b1b;color:#fff;box-shadow:0 2px 8px rgba(0,0,0,.18),0 8px 24px rgba(0,0,0,.22);cursor:pointer;opacity:0;transform:translateY(-4px);transform-origin:var(--tip-x,90%) 0;transition:opacity .18s ease,transform .18s ease;font-family:var(--font-geist);letter-spacing:-.01em}',
    '.cqr-hint.is-shown{opacity:1;transform:none}',
    /* On the dark theme the grey-950 bubble sits on a near-black header, so a hairline edge (traced round the caret too) keeps it legible. */
    ':root:not([data-mode="light"]) .cqr-hint{box-shadow:none;filter:drop-shadow(0 0 .6px rgba(255,255,255,.4)) drop-shadow(0 6px 16px rgba(0,0,0,.45))}',
    '.cqr-hint::before{content:"";position:absolute;top:-6px;left:calc(var(--tip-x,90%) - 8px);width:16px;height:7px;background:#1b1b1b;-webkit-mask:url(data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2216%22%20height%3D%227%22%20viewBox%3D%220%200%2016%207%22%3E%3Cpath%20d%3D%22M0%207C3.2%207%205.6%201.4%207%20.5a1.8%201.8%200%200%201%202%200C10.4%201.4%2012.8%207%2016%207Z%22%2F%3E%3C%2Fsvg%3E) center/16px 7px no-repeat;mask:url(data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2216%22%20height%3D%227%22%20viewBox%3D%220%200%2016%207%22%3E%3Cpath%20d%3D%22M0%207C3.2%207%205.6%201.4%207%20.5a1.8%201.8%200%200%201%202%200C10.4%201.4%2012.8%207%2016%207Z%22%2F%3E%3C%2Fsvg%3E) center/16px 7px no-repeat}',
    '.cqr-hint b{display:block;font:500 12px/16px var(--font-geist);color:#fff}',
    '.cqr-hint small{display:block;margin-top:2px;color:rgba(255,255,255,.72);font:400 11px/15px var(--font-geist)}',
    '@media (prefers-reduced-motion:reduce){.cqr-hint{transition:none}}',
    'body.cqr-hinting .mk-tidbit, body.cqr-hinting .mkws-tidbit, body.cqr-hinting #rqToast{top:176px !important}',
    '.cqr-menu--pm .cqr-mi .ic{background:var(--backgrounds-card-bg-4);color:var(--text-secondary)}',
    '.cqr-pm-id img{width:34px;height:34px;border-radius:50%;flex:none}',
    '.cqr-pm-id .av{width:34px !important;height:34px !important;border-radius:50% !important}',
    '.cqr-pm-seg{display:flex;gap:2px;margin:0 6px 4px;padding:3px;border-radius:9px;background:var(--backgrounds-seg-control-tabs-1,var(--backgrounds-card-bg-4))}',
    '.cqr-pm-seg button{flex:1 1 0;height:28px;display:inline-flex;align-items:center;justify-content:center;gap:5px;border:0;border-radius:7px;background:none;cursor:pointer;color:var(--text-secondary);font:500 12px/16px var(--font-geist)}',
    '.cqr-pm-seg button[aria-pressed="true"]{background:var(--backgrounds-card-bg-2);color:var(--text-primary);box-shadow:0 1px 2px rgba(18,18,18,.25)}',
    '.cqr-pm-out:hover b{color:var(--text-coloured-red)}',
    '.cqr-rail-n{position:absolute;top:4px;left:22px;min-width:15px;height:15px;padding:0 4px;border-radius:8px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;background:var(--backgrounds-button-primary);color:#fff;font:600 9px/1 var(--font-geist);pointer-events:none}',
    '.cqr-rail-n[hidden]{display:none}',
    '.cqr-sep{height:1px;margin:6px 4px;background:var(--strokes-line-1)}',
    '.cqr-empty{padding:16px 10px;color:var(--text-teritiary);font:400 13px/18px var(--font-geist);text-align:center}',
    '.cqr-bell-dot{position:absolute;top:4px;right:4px;min-width:16px;height:16px;padding:0 4px;border-radius:8px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;',
    '  background:var(--red-500,#f24822);color:#fff;font:600 10px/1 var(--font-geist);box-shadow:0 0 0 2px var(--backgrounds-card-bg-5,#1b1b1b);pointer-events:none}',
    /* The approvals queue (Admin panel, Monitoring) */
    '.cqr-q{display:flex;flex-direction:column;gap:16px}',
    '.cqr-q__bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
    '.cqr-switch{display:inline-flex;gap:2px;padding:3px;border-radius:10px;background:var(--backgrounds-seg-control-tabs-1,var(--backgrounds-card-bg-4))}',
    '.cqr-switch button{height:30px;display:inline-flex;align-items:center;gap:6px;padding:0 12px;border:0;border-radius:8px;background:none;cursor:pointer;color:var(--text-secondary);font:500 13px/18px var(--font-geist);letter-spacing:-.3px;white-space:nowrap}',
    '.cqr-switch button:hover{color:var(--text-primary)}',
    '.cqr-switch button[aria-selected="true"]{background:var(--backgrounds-card-bg-2);color:var(--text-primary);box-shadow:0 1px 2px rgba(18,18,18,.25)}',
    '.cqr-switch .n{min-width:18px;height:18px;padding:0 5px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;background:var(--backgrounds-card-bg-4);color:var(--text-secondary);font:500 11px/1 var(--font-geist)}',
    '.cqr-switch button[aria-selected="true"] .n{background:var(--backgrounds-badge-blue);color:var(--text-coloured-blue)}',
    '.cqd{position:relative}',
    /* Trigger, fields and panel follow the design system Select (size s) and Input: grey field fill with a 1px
       grey-300 ring, grey-500 ring on hover, blue ring and halo when open; the panel is the white menu surface. */
    ':root{--cq-ring-hover:#9e9e9e}:root:not([data-mode="light"]){--cq-ring-hover:#757575}',
    '.cqd-btn{height:32px;display:inline-flex;align-items:center;gap:8px;padding:0 10px 0 12px;border:0;border-radius:8px;background:var(--backgrounds-type-default-bg-1);box-shadow:inset 0 0 0 1px var(--strokes-type-default);color:var(--text-primary);cursor:pointer;white-space:nowrap;font:400 14px/20px var(--font-geist);transition:box-shadow .12s ease,background .12s ease}',
    '.cqd-btn span{padding:0 2px}',
    '.cqd-btn svg{color:var(--strokes-icon-default,#757575);flex:none}',
    '.cqd-btn:hover{box-shadow:inset 0 0 0 1px var(--cq-ring-hover,#9e9e9e)}',
    '.cqd-btn[aria-expanded="true"]{box-shadow:inset 0 0 0 1px #0d99ff,0 0 0 2px rgba(13,153,255,.3)}',

    '.cqd-pop{position:absolute;top:40px;right:0;z-index:60;display:flex;width:158px;padding:0;background:var(--backgrounds-page-bg-2);border:1px solid var(--strokes-card-default);border-radius:8px;box-shadow:0 8px 28px rgba(0,0,0,.12);transition:width .18s cubic-bezier(.4,0,.2,1)}',
    '.cqd-pop.is-wide{width:462px}',
    '@media (prefers-reduced-motion:reduce){.cqd-pop{transition:none}}',
    '.cqd-rail{width:156px;flex:none;display:flex;flex-direction:column;padding:4px}',
    '.cqd-pop.is-wide .cqd-rail{border-right:1px solid var(--strokes-card-default)}',
    '.cqd-preset{height:36px;padding:0 12px;border-radius:var(--radius-md,8px);display:flex;align-items:center;gap:8px;background:none;border:0;cursor:pointer;text-align:left;color:var(--text-primary);font:500 14px/20px var(--font-geist);transition:background .12s ease}',
    '.cqd-preset:hover{background:var(--backgrounds-card-bg-4)}',
    '.cqd-preset .tick{margin-left:auto;flex:none}',
    '.cqd-preset.is-picked,.cqd-preset--custom{color:var(--text-coloured-blue)}',
    '.cqd-rule{height:1px;margin:4px 8px;background:var(--strokes-card-default)}',
    '.cqd-panel{flex:1 1 auto;min-width:0;padding:12px 16px 16px}',
    '.cqd-inputs{display:grid;grid-template-columns:1fr 1fr;gap:12px}',
    '.cqd-lbl{display:block;margin-bottom:6px;color:var(--text-primary);font:500 14px/20px var(--font-geist)}',
    '.cqd-field{height:36px;display:flex;align-items:center;gap:8px;padding:0 12px;border-radius:8px;background:var(--backgrounds-type-default-bg-1);box-shadow:inset 0 0 0 1px var(--strokes-type-default);color:var(--text-primary);font:400 14px/20px var(--font-geist);font-variant-numeric:tabular-nums;transition:box-shadow .12s ease}',
    '.cqd-field svg{color:var(--strokes-icon-default,#757575);flex:none}',
    '.cqd-field.is-active{box-shadow:inset 0 0 0 1px #0d99ff,0 0 0 2px rgba(13,153,255,.3)}',
    '.cqd-field.is-empty{color:var(--text-teritiary)}',
    '.cqd-cal{margin-top:14px}',
    '.cqd-cal__head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}',
    '.cqd-cal__head b{color:var(--text-primary);font:500 13px/20px var(--font-geist)}',
    '.cqd-nav{width:24px;height:24px;display:inline-flex;align-items:center;justify-content:center;border:0;background:none;border-radius:6px;color:var(--text-secondary);cursor:pointer}',
    '.cqd-nav:hover{background:var(--backgrounds-card-bg-4);color:var(--text-primary)}',
    '.cqd-dow,.cqd-grid{display:grid;grid-template-columns:repeat(7,1fr)}',
    '.cqd-dow span{text-align:center;color:var(--text-teritiary);font:400 11px/14px var(--font-geist);padding-bottom:6px}',
    '.cqd-cell{height:32px;border:0;background:none;cursor:pointer;color:var(--text-primary);font:400 12px/1 var(--font-geist);font-variant-numeric:tabular-nums}',
    '.cqd-cell.is-out{color:var(--text-teritiary);opacity:.55}',
    '.cqd-cell:hover:not(.is-in-range):not(.is-edge){background:var(--backgrounds-table-select);color:var(--text-coloured-blue);border-radius:var(--radius-md,8px)}',
    '.cqd-cell.is-in-range{background:var(--backgrounds-table-select)}',
    '.cqd-cell.is-edge{background:var(--backgrounds-button-primary);color:var(--text-button-white,#fff);border-radius:var(--radius-md,8px)}',
    '.cqd-cell.is-edge.is-start:not(.is-end){border-radius:var(--radius-md,8px) 0 0 var(--radius-md,8px)}',
    '.cqd-cell.is-edge.is-end:not(.is-start){border-radius:0 var(--radius-md,8px) var(--radius-md,8px) 0}',
    '.cqr-filters{display:inline-flex;align-items:center;gap:8px}',
    '.cqr-dd{position:relative}',
    '.cqr-dd__btn{height:32px;display:inline-flex;align-items:center;gap:8px;padding:0 10px 0 12px;border:0;border-radius:8px;background:var(--backgrounds-type-default-bg-1);box-shadow:inset 0 0 0 1px var(--strokes-type-default);color:var(--text-primary);cursor:pointer;white-space:nowrap;font:400 14px/20px var(--font-geist);transition:box-shadow .12s ease,background .12s ease}',
    '.cqr-dd__btn:hover{box-shadow:inset 0 0 0 1px var(--cq-ring-hover,#9e9e9e)}',
    '.cqr-dd__btn[aria-expanded="true"]{box-shadow:inset 0 0 0 1px #0d99ff,0 0 0 2px rgba(13,153,255,.3)}',
    '.cqr-dd__btn .l{color:var(--text-teritiary);font-weight:400}',
    '.cqr-dd__menu{position:absolute;right:0;top:calc(100% + 6px);z-index:30;min-width:240px;padding:4px;background:var(--backgrounds-page-bg-2);border:1px solid var(--strokes-card-default);border-radius:8px;box-shadow:0 8px 28px rgba(0,0,0,.12)}',
    '.cqr-dd__menu[hidden]{display:none}',
    '.cqr-dd__menu button{width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:36px;padding:8px 12px;border:0;border-radius:8px;background:none;cursor:pointer;text-align:left;color:var(--text-primary);font:500 14px/20px var(--font-geist);transition:background .12s ease}',
    '.cqr-dd__menu button:hover{background:var(--backgrounds-card-bg-4)}',
    '.cqr-dd__menu button .n{color:var(--text-teritiary)}',
    '.cqr-dd__menu button[aria-checked="true"]{background:none;color:var(--text-coloured-blue)}',
    '.cqr-dd__menu button[aria-checked="true"] .n{color:inherit}',
    '.cqr-chip{height:32px;display:inline-flex;align-items:center;gap:6px;padding:0 12px;border-radius:999px;cursor:pointer;background:none;border:1px solid var(--strokes-card-default);',
    '  color:var(--text-secondary);font:500 13px/18px var(--font-geist)}',
    '.cqr-chip .n{color:var(--text-teritiary);font-weight:400}',
    '.cqr-chip[aria-pressed="true"]{background:var(--backgrounds-badge-blue);border-color:var(--strokes-colour-blue);color:var(--text-coloured-blue)}',
    '.cqr-chip[aria-pressed="true"] .n{color:inherit;opacity:.75}',
    '.cqr-sp{flex:1 1 auto}',
    '.cqr-table{width:100%;border-collapse:separate;border-spacing:0;border:1px solid var(--strokes-card-default);border-radius:12px;overflow:hidden;background:var(--backgrounds-card-bg-2)}',
    '.cqr-table th{text-align:left;padding:12px;background:var(--backgrounds-page-bg-3,var(--backgrounds-card-bg-5));color:var(--text-secondary);font:500 13px/18px var(--font-geist);border-bottom:1px solid var(--strokes-card-default)}',
    '.cqr-table td{padding:12px;border-bottom:1px solid var(--strokes-line-3);color:var(--text-primary);font:400 13px/18px var(--font-geist);vertical-align:middle}',
    '.cqr-table tr:last-child td{border-bottom:0}',
    '.cqr-table tbody tr{cursor:pointer}',
    '.cqr-table tbody tr:hover td{background:var(--backgrounds-card-bg-4)}',
    '.cqr-table tbody tr.is-sel td{background:var(--backgrounds-badge-blue)}',
    '.cqr-art{display:flex;align-items:center;gap:10px;min-width:0}',
    '.cqr-art .ic{width:32px;height:32px;flex:none;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;background:var(--backgrounds-card-bg-4);color:var(--text-secondary)}',
    '.cqr-art .tx{display:flex;flex-direction:column;min-width:0}',
    '.cqr-art .tx b{font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.cqr-art .tx small{color:var(--text-teritiary);font-size:12px}',
    '.cqr-ws{display:inline-flex;align-items:center;gap:8px;white-space:nowrap}',
    '.cqr-ws .av{width:20px;height:20px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;color:#fff;font:600 11px/1 var(--font-geist)}',
    '.cqr-type{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 9px;border-radius:6px;white-space:nowrap;font:500 12px/16px var(--font-geist);letter-spacing:-.2px}',
    '.cqr-type.is-pub{background:var(--backgrounds-badge-blue);color:var(--text-coloured-blue);box-shadow:inset 0 0 0 1px var(--strokes-colour-blue,rgba(68,170,243,.35))}',
    '.cqr-type.is-add{background:var(--backgrounds-badge-purple,#17092b);color:var(--text-coloured-purple,#c9a3ff);box-shadow:inset 0 0 0 1px rgba(151,71,255,.35)}',
    '.cqr-dir{display:inline-flex;align-items:center;gap:6px;color:var(--text-secondary);white-space:nowrap}',
    '.cqr-stage{display:flex;flex-direction:column;gap:8px;min-width:240px}',
    '.cqr-stage__top{display:flex;align-items:center;gap:8px;min-width:0}',
    '.cqr-stage__top b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text-primary);font:500 13px/18px var(--font-geist);letter-spacing:-.3px}',
    '.cqr-st-td{width:30%}',
    '.cqr-stage__s{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text-secondary);font:400 13px/18px var(--font-geist)}',
    '.cqr-table td.cqr-fit{width:1%;white-space:nowrap}',
    '.cqr-act{height:30px;padding:0 12px;border-radius:8px;cursor:pointer;font:500 12px/16px var(--font-geist);background:var(--backgrounds-button-primary);color:#fff;border:0;white-space:nowrap}',
    '.cqr-act--ghost{background:none;border:1px solid var(--strokes-line-1);color:var(--text-primary)}',
    '.cqr-qempty{padding:40px 16px;text-align:center;color:var(--text-teritiary);border:1px dashed var(--strokes-line-1);border-radius:12px;font:400 14px/20px var(--font-geist)}',
    /* Detail drawer */
    '.cqr-drawer{position:fixed;top:57px;right:8px;bottom:8px;border-radius:0 0 12px 0;z-index:400;width:440px;max-width:100vw;display:flex;flex-direction:column;background:var(--backgrounds-page-bg-2);',
    '  border-left:1px solid var(--strokes-line-3);box-shadow:-8px 0 24px rgba(0,0,0,.25);transform:translateX(100%);transition:transform .26s cubic-bezier(.4,0,.2,1);font-family:var(--font-geist);color:var(--text-primary)}',
    '.cqr-drawer.is-open{transform:none}',
    '.cqr-drawer__head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:14px 16px;border-bottom:1px solid var(--strokes-line-1)}',
    '.cqr-drawer__x{width:32px;height:32px;border-radius:8px;border:0;background:none;cursor:pointer;color:var(--text-secondary);display:inline-flex;align-items:center;justify-content:center}',
    '.cqr-drawer__x:hover{background:var(--backgrounds-card-bg-4);color:var(--text-primary)}',
    '.cqr-drawer__body{flex:1 1 auto;overflow-y:auto;display:flex;flex-direction:column}',
    '.cqr-sec{display:flex;flex-direction:column;gap:12px;padding:16px;border-bottom:1px solid var(--strokes-line-1)}',
    '.cqr-sec:last-child{border-bottom:0}',
    '.cqr-sec__l{color:var(--text-teritiary);font:500 11px/16px var(--font-geist);letter-spacing:.04em;text-transform:uppercase}',
    '.cqr-kv{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-bottom:1px solid var(--strokes-line-3);font:400 13px/18px var(--font-geist)}',
    '.cqr-kv:last-child{border-bottom:0}',
    '.cqr-kv span{color:var(--text-teritiary)}',
    '.cqr-kv b{font-weight:400;text-align:right}',
    '@media (prefers-reduced-motion: reduce){.cqr-spin,.is-now > .cqr-sd{animation:none}.cqr-drawer{transition:none}}'
  ].join('\n');
  (document.head || document.documentElement).appendChild(css);

  /* ── The bell: what is waiting on you ── */
  var NAME_HUE = ['#5860ed', '#0d99ff', '#14ae5c', '#dd7c0e', '#9747ff', '#e91e63'];
  function hue(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return NAME_HUE[h % NAME_HUE.length]; }
  function bellItems() {
    return pendingFor('ws').map(function (w) { return { w: w, role: 'ws' }; })
      .concat(pendingFor('platform').map(function (w) { return { w: w, role: 'platform' }; }));
  }
  var bellMenu = null, wsMenu = null;
  function placeMenu(menu, btn) {
    var r = btn.getBoundingClientRect();
    menu.style.top = Math.round(r.bottom + 8) + 'px';
    menu.style.left = Math.max(8, Math.round(Math.min(window.innerWidth - menu.offsetWidth - 8, r.right - menu.offsetWidth))) + 'px';
  }
  function paintBellMenu() {
    if (!bellMenu) return;
    var list = bellItems();
    bellMenu.innerHTML = '<div class="cqr-menu__h"><span>Approvals waiting on you</span><span>' + list.length + '</span></div>' +
      (list.length ? list.map(function (x) {
        var w = x.w, s = stageOf(w);
        var who = w.requester || 'Savio Govindu';
        return '<button type="button" class="cqr-mi" data-cqr-open="' + (x.role === 'platform' ? 'admin' : 'monitoring') + '|' + E(w.ref) + '">' +
          '<span class="av" style="background:' + hue(who) + '">' + E(who[0]) + '</span>' +
          '<span class="tx"><span><b>' + E(who) + '</b> ' + (isOut(w) ? 'wants to share ' : 'wants to add ') + '<b>' + E(w.name) + '</b>' + (isWsShare(w) ? ' to the ' + E(w.target) + ' workspace' : isPub(w) ? ' to the Marketplace' : ' to ' + (w.workspace || HOME)) + '</span>' +
          '<small>' + E(s.stages[s.i].name) + ' · as ' + (x.role === 'platform' ? 'platform admin' : 'workspace admin') + '</small></span></button>';
      }).join('') : '<div class="cqr-empty">Nothing waiting on you</div>');
  }
  function paintBells() {
    var n = bellItems().length;
    document.querySelectorAll('button[title="Notifications"], .cqr-bell').forEach(function (b) {
      var d = b.querySelector('.cqr-bell-dot');
      if (!n) { if (d) d.remove(); return; }
      if (!d) { d = document.createElement('span'); d.className = 'cqr-bell-dot'; if (getComputedStyle(b).position === 'static') b.style.position = 'relative'; b.appendChild(d); }
      d.textContent = n;
    });
    if (bellMenu && !bellMenu.hidden) paintBellMenu();
  }
  function closeMenus() { if (bellMenu) bellMenu.hidden = true; if (wsMenu) wsMenu.hidden = true; if (pmMenu) pmMenu.hidden = true; }
  /* ── The profile menu: the same on every page ── */
  var pmMenu = null;
  var PM_IC = {
    user: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="5.5" r="2.5" stroke="currentColor" stroke-width="1.3"/><path d="M3.5 13.5a4.5 4.5 0 0 1 9 0" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
    team: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="5" cy="6" r="2" stroke="currentColor" stroke-width="1.2"/><circle cx="11" cy="6" r="2" stroke="currentColor" stroke-width="1.2"/><path d="M1.5 13a3.5 3.5 0 0 1 7 0M7.5 13a3.5 3.5 0 0 1 7 0" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>',
    shield: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 1.8 13.2 4v3.6c0 3-2.2 5.4-5.2 6.6-3-1.2-5.2-3.6-5.2-6.6V4L8 1.8Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="m5.8 8 1.6 1.6 2.9-3.2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    out: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6.2 13.3H3.6a1 1 0 0 1-1-1V3.7a1 1 0 0 1 1-1h2.6M10.5 11l3-3-3-3M13.5 8H6.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    sun: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="3" stroke="currentColor" stroke-width="1.4"/><path d="M8 1.5v1.6M8 12.9v1.6M14.5 8h-1.6M3.1 8H1.5M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1M12.6 12.6l-1.1-1.1M4.5 4.5 3.4 3.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
    moon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M13.5 9.6A5.6 5.6 0 0 1 6.4 2.5a5.6 5.6 0 1 0 7.1 7.1Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
    gear: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="2.3" stroke="currentColor" stroke-width="1.4"/><path d="M12.8 9.7a1 1 0 0 0 .2 1.1l.1.1a1.2 1.2 0 1 1-1.7 1.7l-.1-.1a1 1 0 0 0-1.1-.2 1 1 0 0 0-.6.9v.2a1.2 1.2 0 0 1-2.4 0v-.1a1 1 0 0 0-.7-.9 1 1 0 0 0-1.1.2l-.1.1a1.2 1.2 0 1 1-1.7-1.7l.1-.1a1 1 0 0 0 .2-1.1 1 1 0 0 0-.9-.6h-.2a1.2 1.2 0 0 1 0-2.4h.1a1 1 0 0 0 .9-.7 1 1 0 0 0-.2-1.1l-.1-.1a1.2 1.2 0 1 1 1.7-1.7l.1.1a1 1 0 0 0 1.1.2h.1a1 1 0 0 0 .6-.9v-.2a1.2 1.2 0 0 1 2.4 0v.1a1 1 0 0 0 .6.9 1 1 0 0 0 1.1-.2l.1-.1a1.2 1.2 0 1 1 1.7 1.7l-.1.1a1 1 0 0 0-.2 1.1v.1a1 1 0 0 0 .9.6h.2a1.2 1.2 0 0 1 0 2.4h-.1a1 1 0 0 0-.9.6Z" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    inbox: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2.5 9.5h3l1 1.5h3l1-1.5h3" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M3.5 3.5h9l1 6v3a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-3l1-6Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
    sys: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none"><rect x="1.9" y="2.9" width="12.2" height="8.2" rx="1.3" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 13.6h5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>'
  };
  var themePref = null;
  /* What the workspace has open with the Marketplace, for the menu line. */
  function openCount() {
    return ITEMS.filter(function (w) { var st = stageOf(w); return (isOut(w) && st.state !== 'done' && st.state !== 'rejected') || (!isOut(w) && w.status === 'requested' && st.state !== 'rejected'); }).length;
  }
  /* A red dot on the avatar while anything is pending. */
  function avatarEl() { return document.querySelector('.cq-pm-trigger') || document.querySelector('.hdr-avatar, .ad-avatar'); }
  setInterval(function () {
    var a = avatarEl(); if (!a) return;
    var img = a.tagName === 'IMG', host = img ? a.offsetParent : a;
    if (!host) return;
    if (!img && getComputedStyle(host).position === 'static') host.style.position = 'relative';
    var d = host.querySelector(':scope > .cqr-av-dot');
    if (openCount()) {
      if (!d) { d = document.createElement('span'); d.className = 'cqr-av-dot'; host.appendChild(d); }
      if (img) { d.style.left = (a.offsetLeft + a.offsetWidth - 8) + 'px'; d.style.top = a.offsetTop + 'px'; d.style.right = 'auto'; }
    } else if (d) d.remove();
  }, 800);
  /* Where requests are tracked, shown the moment one is made: a dot
     travels from the button to the avatar, the avatar pulses, and a
     small card under it says where to look. */
  window.cqHintRequests = function (fromEl, opts) {
    opts = opts || {};
    var a = avatarEl(); if (!a) return;
    var to = a.getBoundingClientRect(), from = fromEl && fromEl.getBoundingClientRect ? fromEl.getBoundingClientRect() : null;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var show = function () {
      if (a.animate && !reduce) a.animate([{ boxShadow: '0 0 0 0 rgba(13,153,255,.55)' }, { boxShadow: '0 0 0 10px rgba(13,153,255,0)' }], { duration: 900, easing: 'ease-out' });
      var old = document.getElementById('cqrHint'); if (old) old.remove();
      var h = document.createElement('div'); h.id = 'cqrHint'; h.className = 'cqr-hint'; h.setAttribute('role', 'status');
      h.innerHTML = '<b>' + E(opts.title || 'Request added') + '</b><small>Track it under Marketplace requests in your profile menu.</small>';
      document.body.appendChild(h);
      /* Under the avatar, its right edge just past the avatar's, the caret on the avatar's centre. */
      var cx = to.left + to.width / 2, w = h.offsetWidth;
      var left = Math.max(8, Math.min(window.innerWidth - w - 8, Math.round(cx + 18 - w)));
      h.style.top = Math.round(to.bottom + 10) + 'px';
      h.style.left = left + 'px';
      h.style.setProperty('--tip-x', Math.round(Math.max(14, Math.min(w - 14, cx - left))) + 'px');
      requestAnimationFrame(function () { h.classList.add('is-shown'); });
      var done = function () { h.classList.remove('is-shown'); setTimeout(function () { h.remove(); }, 350); };
      h.onclick = function () { h.remove(); openProfile(a); };
      setTimeout(done, 5500);
    };
    if (!from || reduce || !document.body.animate) return show();
    /* A soft dot rises from the button and arcs over to the avatar. */
    var sx = from.left + from.width / 2, sy = from.top + from.height / 2, ex = to.left + to.width / 2, ey = to.top + to.height / 2;
    var dot = document.createElement('span'); dot.className = 'cqr-fly';
    dot.style.left = (sx - 6) + 'px'; dot.style.top = (sy - 6) + 'px';
    document.body.appendChild(dot);
    var dx = ex - sx, dy = ey - sy, lift = Math.min(160, Math.abs(dx) * 0.35 + 60);
    var pts = [0, .25, .5, .75, 1].map(function (t) {
      var x = dx * t, y = dy * t - lift * 4 * t * (1 - t);
      return { transform: 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + (1 + 0.25 * Math.sin(Math.PI * t) - 0.45 * t * t).toFixed(2) + ')', opacity: t < 0.85 ? 1 : 0.4, offset: t };
    });
    var anim = dot.animate(pts, { duration: 900, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'forwards' });
    anim.onfinish = function () { dot.remove(); show(); };
  };
  function openProfile(btn) {
    if (!pmMenu) { pmMenu = document.createElement('div'); pmMenu.hidden = true; pmMenu.className = 'cqr-menu cqr-menu--pm'; pmMenu.setAttribute('role', 'menu'); document.body.appendChild(pmMenu); }
    var was = !pmMenu.hidden;
    closeMenus();
    if (was) return;
    var img = btn.querySelector && (btn.tagName === 'IMG' ? btn : btn.querySelector('img'));
    var mode = document.documentElement.dataset.mode === 'light' ? 'light' : 'dark', pref = themePref || mode;
    var page = (location.pathname.split('/').pop() || '');
    pmMenu.innerHTML =
      '<button type="button" class="cqr-mi cqr-pm-id" data-cqr-pm="profile">' + (img ? '<img src="' + img.getAttribute('src') + '" alt="" />' : '<span class="av" style="background:#5860ed">S</span>') +
        '<span class="tx"><b>Savio Govindu</b><small>savio.govindu@fractal.ai</small></span></button>' +
      '<button type="button" class="cqr-mi cqr-mi--req" data-cqr-pm="requests"><span class="ic">' + PM_IC.inbox + '</span><span class="tx"><b>Marketplace requests</b></span>' + (openCount() ? '<span class="cqr-mdot" aria-label="Pending requests"></span>' : '') + '</button>' +
      '<div class="cqr-sep"></div><div class="cqr-menu__h"><span>Settings</span></div>' +
      '<button type="button" class="cqr-mi cqr-mi--one" data-cqr-pm="wsadmin"><span class="ic">' + PM_IC.gear + '</span><span class="tx"><b>Workspace settings</b></span></button>' +
      '<button type="button" class="cqr-mi" data-cqr-pm="admin"><span class="ic">' + PM_IC.shield + '</span><span class="tx"><b>Admin panel</b><small>Platform admin · every workspace</small></span></button>' +
      '<div class="cqr-sep"></div><div class="cqr-menu__h"><span>Theme</span></div>' +
      '<div class="cqr-pm-seg" role="group" aria-label="Theme">' + [['light', PM_IC.sun, 'Light'], ['dark', PM_IC.moon, 'Dark'], ['system', PM_IC.sys, 'System']].map(function (o) {
        return '<button type="button" data-cqr-theme="' + o[0] + '" aria-pressed="' + (pref === o[0]) + '">' + o[1] + o[2] + '</button>';
      }).join('') + '</div>' +
      '<div class="cqr-sep"></div>' +
      '<button type="button" class="cqr-mi cqr-mi--one cqr-pm-out" data-cqr-pm="signout"><span class="ic">' + PM_IC.out + '</span><span class="tx"><b>Sign out</b></span></button>';
    pmMenu.hidden = false;
    placeMenu(pmMenu, btn);
  }
  function setThemePref(p) {
    themePref = p;
    var mode = p === 'system' ? (window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : p;
    document.documentElement.dataset.mode = mode;
    if (inShell) parent.postMessage({ cqThemePref: p, cqTheme: mode }, '*');
    if (pmMenu) pmMenu.querySelectorAll('[data-cqr-theme]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-cqr-theme') === p)); });
  }
  window.addEventListener('message', function (e) { var d = e.data || {}; if (d.cqThemePref) themePref = d.cqThemePref; });
  function openBell(btn) {
    if (!bellMenu) { bellMenu = document.createElement('div'); bellMenu.hidden = true; bellMenu.className = 'cqr-menu'; bellMenu.setAttribute('role', 'menu'); document.body.appendChild(bellMenu); }
    var was = !bellMenu.hidden && bellMenu.dataset.for === 'bell';
    closeMenus();
    if (was) return;
    bellMenu.dataset.for = 'bell';
    paintBellMenu();
    bellMenu.hidden = false;
    placeMenu(bellMenu, btn);
  }
  /* ── The workspace switch, with the Admin panel at its foot ── */
  var WORKSPACES = [['Finance', '#2f7bff', 'Admin'], ['Marketing', '#7c5cff', 'Member'], ['Design systems', '#e8632b', 'Editor'], ['Customer success', '#159f7a', 'Admin']];
  function openWs(btn) {
    if (!wsMenu) { wsMenu = document.createElement('div'); wsMenu.hidden = true; wsMenu.className = 'cqr-menu cqr-menu--ws'; wsMenu.setAttribute('role', 'menu'); document.body.appendChild(wsMenu); }
    var was = !wsMenu.hidden;
    closeMenus();
    if (was) return;
    var cur = ((btn.textContent || '').trim().split(/\s+/).slice(1).join(' ') || HOME);
    wsMenu.innerHTML = '<div class="cqr-menu__h"><span>Workspaces</span></div>' + WORKSPACES.map(function (w) {
      return '<button type="button" class="cqr-mi" data-cqr-ws="' + E(w[0]) + '"><span class="av" style="background:' + w[1] + '">' + E(w[0][0]) + '</span>' +
        '<span class="tx"><b>' + E(w[0]) + '</b><small>' + w[2] + '</small></span>' + (cur.indexOf(w[0]) === 0 || (w[0] === HOME && cur === 'MDLZ') ? '<span class="ck">' + IC.check + '</span>' : '') + '</button>';
    }).join('') + '<div class="cqr-sep"></div>' + (document.body.hasAttribute('data-cq-admin')
      ? '<button type="button" class="cqr-mi cqr-mi--admin" data-cqr-portal><span class="ic"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="3.5" cy="8" r="1.6" stroke="currentColor" stroke-width="1.2"/><circle cx="12.5" cy="3.5" r="1.6" stroke="currentColor" stroke-width="1.2"/><circle cx="12.5" cy="12.5" r="1.6" stroke="currentColor" stroke-width="1.2"/><path d="M5.1 8h3m0-4.5h2.9M8 12.5h2.9M8 3.5v9" stroke="currentColor" stroke-width="1.2"/></svg></span>' +
        '<span class="tx"><b>Switch to Builder portal</b><small>Back to your workspace</small></span></button>' :
      '<button type="button" class="cqr-mi cqr-mi--admin" data-cqr-admin><span class="ic"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 1.8 13.2 4v3.6c0 3-2.2 5.4-5.2 6.6-3-1.2-5.2-3.6-5.2-6.6V4L8 1.8Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="m5.8 8 1.6 1.6 2.9-3.2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
      '<span class="tx"><b>Switch to Admin panel</b><small>Users, workspaces, roles and Marketplace approvals</small></span></button>');
    wsMenu.hidden = false;
    placeMenu(wsMenu, btn);
  }
  /* The platform pages this app carries; the rest open a placeholder. */
  var RAIL = { home: 'index.html', automations: 'automations.html', agents: 'agents.html', monitoring: 'monitoring.html', monitor: 'monitoring.html',
    skills: 'skills.html', skill: 'skills.html', integrations: 'integrations.html', 'model hub': 'model-hub.html', 'doc store': 'doc-store.html',
    context: 'context.html', 'requests': 'requests.html', 'marketplace requests': 'requests.html' };
  function go(page, focus) {
    closeMenus();
    if (inShell) parent.postMessage(focus ? { cqNav: page, cqFocus: focus } : { cqNav: page }, '*');
  }
  document.addEventListener('click', function (e) {
    var t = e.target, x;
    if ((x = t.closest('button[title="Notifications"], .cqr-bell'))) { e.preventDefault(); e.stopPropagation(); return openBell(x); }
    if ((x = t.closest('.ws-pill[title="Switch workspace"], .cqr-ws-pill'))) { e.preventDefault(); e.stopPropagation(); return openWs(x); }
    if ((x = t.closest('[data-cqr-open]'))) { e.stopPropagation(); var p = x.getAttribute('data-cqr-open').split('|'); return go(p[0] + '.html', 'mkapp:' + p[1]); }
    if ((x = t.closest('[data-cqr-goto]'))) { e.stopPropagation(); var q = x.getAttribute('data-cqr-goto').split('|'); return go(q[0] + '.html', 'mkapp:' + q[1]); }
    if (t.closest('[data-cqr-admin]')) { e.stopPropagation(); return go('admin.html', 'mkapp:'); }
    if (t.closest('[data-cqr-portal]')) { e.stopPropagation(); return go('marketplace.html'); }
    if ((x = t.closest('.cq-pm-trigger, .hdr-avatar, .ad-avatar')) && !t.closest('.cqr-menu')) { e.preventDefault(); e.stopPropagation(); return openProfile(x.closest('.cq-pm-trigger') || x); }
    if ((x = t.closest('[data-cqr-theme]'))) { e.stopPropagation(); return setThemePref(x.getAttribute('data-cqr-theme')); }
    if ((x = t.closest('[data-cqr-pm]'))) {
      e.stopPropagation();
      var a = x.getAttribute('data-cqr-pm');
      if (a === 'profile') return go('profile.html');
      if (a === 'wsadmin') return go('settings.html', 'settings:users');
      if (a === 'requests') return go('requests.html');
      if (a === 'admin') return go('admin.html', 'approvals');
      closeMenus(); if (window.mkwsSay) window.mkwsSay('Signing out is not part of this prototype.'); return;
    }
    if ((x = t.closest('[data-cqr-ws]'))) { e.stopPropagation(); closeMenus(); return; }
    /* Rail items for parts of the platform this prototype does not carry
       open a placeholder, rather than doing nothing. */
    if ((x = t.closest('[aria-label="Platform"] .rail-btn, [aria-label="Platform"] .cq-rail-btn')) && !x.classList.contains('is-active')) {
      var ttl = (x.getAttribute('title') || '').trim(), dest = RAIL[ttl.toLowerCase()];
      if (ttl) { e.preventDefault(); e.stopPropagation(); return dest ? go(dest) : go('soon.html', 'soon:' + ttl); }
    }
    if (t.closest('[aria-label="Platform"] .rail-market, [aria-label="Platform"] .cq-rail-market') && !/marketplace/.test(location.pathname + document.title.toLowerCase())) { e.preventDefault(); e.stopPropagation(); return go('marketplace.html'); }
    if (!t.closest('.cqr-menu')) closeMenus();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenus(); });
  window.addEventListener('resize', closeMenus);

  /* ── The queue, for the two admin views ── */
  function artIcon(kind) {
    return '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">' + (kind === 'automation'
      ? '<circle cx="3.5" cy="8" r="1.6" stroke="currentColor" stroke-width="1.2"/><circle cx="12.5" cy="3.5" r="1.6" stroke="currentColor" stroke-width="1.2"/><circle cx="12.5" cy="8" r="1.6" stroke="currentColor" stroke-width="1.2"/><circle cx="12.5" cy="12.5" r="1.6" stroke="currentColor" stroke-width="1.2"/><path d="M5.1 8h5.8M8 3.5h2.9M8 12.5h2.9M8 3.5v9" stroke="currentColor" stroke-width="1.2"/>'
      : '<rect x="3" y="5" width="10" height="8" rx="2" stroke="currentColor" stroke-width="1.2"/><path d="M8 5V2.8M6 9v.5M10 9v.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>') + '</svg>';
  }
  /* ── Date filter ───────────────────────────────────────────────
     The design system's date range, as Monitoring has it: a preset rail,
     and Custom range opening a month grid beside it. Pick a start, then
     an end; the band between them follows the cursor until the second
     click. Shared by the approvals queue and Marketplace requests. */
  var DPRE = [['all', 'All time'], ['today', 'Today'], ['1w', 'Last 1 week'], ['1m', 'Last 1 month'], ['3m', 'Last 3 months'], ['6m', 'Last 6 months'], ['1y', 'Last 1 year']];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DIC = {
    cal: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2.5" y="3.5" width="11" height="10" rx="2" stroke="currentColor" stroke-width="1.3"/><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
    down: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    left: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M10 4 6 8l4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    right: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m6 4 4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  function dateState() { var v = new Date(); v.setDate(1); v.setHours(0, 0, 0, 0); return { p: 'all', open: false, custom: false, start: null, end: null, hover: null, view: v }; }
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var day = function (s) { return new Date(s + 'T00:00:00'); };
  var dmy = function (d) { return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear(); };
  var short = function (d) { return d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3); };
  function dateLabel(D) {
    if (D.p === 'custom' && D.start && D.end) return short(D.start) + ' – ' + short(D.end);
    return (DPRE.filter(function (x) { return x[0] === D.p; })[0] || DPRE[0])[1];
  }
  /* Whether a time falls inside the chosen span. */
  function dateIn(D, t) {
    if (D.p === 'all' || (D.p === 'custom' && !(D.start && D.end))) return true;
    t = t || Date.now();
    if (D.p === 'custom') return t >= D.start.getTime() && t < D.end.getTime() + 864e5;
    var from = new Date(); from.setHours(0, 0, 0, 0);
    var back = { today: [0, 0], '1w': [0, 7], '1m': [1, 0], '3m': [3, 0], '6m': [6, 0], '1y': [12, 0] }[D.p];
    from.setMonth(from.getMonth() - back[0]); from.setDate(from.getDate() - back[1]);
    return t >= from.getTime();
  }
  function span(D) {
    var other = D.end || (D.start ? D.hover : null);
    if (!D.start) return [null, null];
    if (!other) return [D.start, null];
    return D.start <= other ? [D.start, other] : [other, D.start];
  }
  function calCells(D) {
    var v = D.view, lead = new Date(v.getFullYear(), v.getMonth(), 1).getDay(), out = [], sp = span(D);
    for (var i = 0; i < 42; i++) {
      var d = new Date(v.getFullYear(), v.getMonth(), 1 - lead + i);
      if (i >= 35 && d.getMonth() !== v.getMonth()) break;
      out.push('<button type="button" class="cqd-cell' + (d.getMonth() !== v.getMonth() ? ' is-out' : '') + bandCls(d, sp) + '" data-cqd-day="' + iso(d) + '">' + d.getDate() + '</button>');
    }
    return out.join('');
  }
  function bandCls(d, sp) {
    var lo = sp[0], hi = sp[1], s = function (a, b) { return a && b && iso(a) === iso(b); }, c = '';
    if (lo && hi && d > lo && d < hi) c += ' is-in-range';
    if (s(d, lo) || s(d, hi)) c += ' is-edge';
    if (s(d, lo)) c += ' is-start';
    if (s(d, hi) || (s(d, lo) && !hi)) c += ' is-end';
    return c;
  }
  /* The design system Select marks the picked option with this tick. */
  var DTICK = '<svg class="tick" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5l3 3 6-6.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function dateHTML(D) {
    var sp = span(D);
    return '<div class="cqd">' +
      '<button type="button" class="cqd-btn' + (D.p !== 'all' ? ' is-set' : '') + '" data-cqd-toggle aria-haspopup="dialog" aria-expanded="' + D.open + '">' + DIC.cal + '<span>' + E(dateLabel(D)) + '</span>' + DIC.down + '</button>' +
      (D.open ? '<div class="cqd-pop' + (D.custom ? ' is-wide' : '') + '" role="dialog" aria-label="Date range">' +
        '<div class="cqd-rail">' + DPRE.map(function (x) { return '<button type="button" class="cqd-preset' + (D.p === x[0] ? ' is-picked' : '') + '" data-cqd-preset="' + x[0] + '">' + x[1] + (D.p === x[0] ? DTICK : '') + '</button>'; }).join('') +
          '<div class="cqd-rule"></div><button type="button" class="cqd-preset cqd-preset--custom' + (D.p === 'custom' ? ' is-picked' : '') + '" data-cqd-custom>' + DIC.cal + 'Custom range</button></div>' +
        (D.custom ? '<div class="cqd-panel"><div class="cqd-inputs">' +
            '<div><span class="cqd-lbl">Start date</span><div class="cqd-field' + (!sp[0] ? ' is-empty' : '') + (!D.start || D.end ? ' is-active' : '') + '">' + DIC.cal + '<span>' + (sp[0] ? dmy(sp[0]) : 'DD/MM/YYYY') + '</span></div></div>' +
            '<div><span class="cqd-lbl">End date</span><div class="cqd-field' + (!D.end ? ' is-empty' : '') + (D.start && !D.end ? ' is-active' : '') + '">' + DIC.cal + '<span>' + (D.end ? dmy(sp[1]) : 'DD/MM/YYYY') + '</span></div></div></div>' +
          '<div class="cqd-cal"><div class="cqd-cal__head"><button type="button" class="cqd-nav" data-cqd-month="-1" aria-label="Previous month">' + DIC.left + '</button><b>' + MONTHS[D.view.getMonth()] + ' ' + D.view.getFullYear() + '</b>' +
            '<button type="button" class="cqd-nav" data-cqd-month="1" aria-label="Next month">' + DIC.right + '</button></div>' +
            '<div class="cqd-dow">' + ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' +
            '<div class="cqd-grid" data-cqd-grid>' + calCells(D) + '</div></div></div>' : '') +
      '</div>' : '') + '</div>';
  }
  /* Handles a click for the filter; returns true when it was one, and
     calls repaint when the view changed. */
  function dateClick(D, t, repaint) {
    var x;
    if (t.closest('[data-cqd-toggle]')) { D.open = !D.open; if (!D.open) dropHalf(D); repaint(); return true; }
    if (!D.open) return false;
    if ((x = t.closest('[data-cqd-preset]'))) { D.p = x.getAttribute('data-cqd-preset'); D.start = D.end = D.hover = null; D.custom = false; D.open = false; repaint(true); return true; }
    if (t.closest('[data-cqd-custom]')) { D.custom = true; repaint(); return true; }
    if ((x = t.closest('[data-cqd-month]'))) { D.view.setMonth(D.view.getMonth() + (+x.getAttribute('data-cqd-month'))); repaint(); return true; }
    if ((x = t.closest('[data-cqd-day]'))) {
      var d = day(x.getAttribute('data-cqd-day'));
      if (!D.start || D.end) { D.start = d; D.end = null; D.hover = d; repaint(); }
      else { var lo = D.start <= d ? D.start : d, hi = D.start <= d ? d : D.start; D.start = lo; D.end = hi; D.hover = null; D.p = 'custom'; repaint(true); }
      return true;
    }
    if (t.closest('.cqd-pop')) return true;
    D.open = false; dropHalf(D); repaint(); return false;
  }
  function dropHalf(D) { if (D.start && !D.end) { D.start = D.hover = null; } D.custom = D.p === 'custom'; }
  /* Between the two clicks the band follows the cursor, repainting the
     cells in place so the grid is never rebuilt under the pointer. */
  function dateHover(D, root, t) {
    var cell = t.closest && t.closest('[data-cqd-day]');
    if (!cell || !D.start || D.end) return;
    D.hover = day(cell.getAttribute('data-cqd-day'));
    var sp = span(D);
    root.querySelectorAll('[data-cqd-day]').forEach(function (c) {
      var cls = bandCls(day(c.getAttribute('data-cqd-day')), sp);
      ['is-in-range', 'is-edge', 'is-start', 'is-end'].forEach(function (k) { c.classList.toggle(k, cls.indexOf(' ' + k) >= 0); });
    });
    var f = root.querySelectorAll('.cqd-field span'); if (f[0]) f[0].textContent = dmy(sp[0]);
  }
  function mountQueue(host, role) {
    var Q = { role: role, view: 'waiting', flow: 'all', sel: null, date: dateState() };
    var drawer = document.createElement('aside');
    drawer.className = 'cqr-drawer'; drawer.setAttribute('aria-label', 'Request');
    document.body.appendChild(drawer);
    function mine(w) {
      var S = stagesOf(w);
      return S.some(function (st) { return st.role === role; });
    }
    /* Three views: what waits on you, what is still moving, and history
       (live, ready or rejected). */
    function viewOf(w) {
      var s = stageOf(w);
      if (s.state === 'done' || s.state === 'rejected') return 'history';
      return s.state === 'waiting' && s.stages[s.i].role === role ? 'waiting' : 'progress';
    }
    function flowKey(w) { return isWsShare(w) ? 'share-ws' : isPub(w) ? 'publish' : 'add'; }
    var FLOWS = [['all', 'All'], ['publish', 'Share to marketplace'], ['share-ws', 'Share to workspace'], ['add', 'Add to workspace']];
    function rows() {
      return requests().filter(mine).filter(function (w) {
        if (Q.flow !== 'all' && flowKey(w) !== Q.flow) return false;
        if (!dateIn(Q.date, w.requestedAt)) return false;
        return viewOf(w) === Q.view;
      }).sort(function (a, b) { return (b.requestedAt || 0) - (a.requestedAt || 0); });
    }
    /* Request type, as a dropdown: All by default. */
    function flowDD() {
      var inView = requests().filter(mine).filter(function (w) { return viewOf(w) === Q.view && dateIn(Q.date, w.requestedAt); });
      var cur = FLOWS.filter(function (f) { return f[0] === Q.flow; })[0];
      return '<div class="cqr-dd"><button type="button" class="cqr-dd__btn" data-cqr-dd aria-haspopup="menu" aria-expanded="' + !!Q.dd + '"><span class="l">Request</span>' + cur[1] +
        '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
        '<div class="cqr-dd__menu" role="menu"' + (Q.dd ? '' : ' hidden') + '>' + FLOWS.map(function (f) {
          var c = inView.filter(function (w) { return f[0] === 'all' || flowKey(w) === f[0]; }).length;
          return '<button type="button" role="menuitemradio" aria-checked="' + (Q.flow === f[0]) + '" data-cqr-flow="' + f[0] + '"><span>' + f[1] + '</span><span class="n">' + c + '</span></button>';
        }).join('') + '</div></div>';
    }
    function paint() {
      var n = { waiting: 0, progress: 0, history: 0 };
      requests().filter(mine).filter(function (w) { return dateIn(Q.date, w.requestedAt); }).forEach(function (w) { n[viewOf(w)]++; });
      var list = rows();
      var chip = function (attr, v, label, n, on) { return '<button type="button" class="cqr-chip" data-cqr-' + attr + '="' + v + '" aria-pressed="' + on + '">' + label + (n != null ? ' <span class="n">' + n + '</span>' : '') + '</button>'; };
      host.innerHTML = '<div class="cqr-q">' +
        '<div class="cqr-q__bar"><div class="cqr-switch" role="tablist" aria-label="Requests">' +
          [['waiting', 'Waiting on you'], ['progress', 'In progress'], ['history', 'History']].map(function (v) {
            return '<button type="button" role="tab" data-cqr-view="' + v[0] + '" aria-selected="' + (Q.view === v[0]) + '">' + v[1] + ' <span class="n">' + n[v[0]] + '</span></button>';
          }).join('') + '</div>' +
          '<span class="cqr-sp"></span><span class="cqr-filters">' + dateHTML(Q.date) + flowDD() + '</span></div>' +
        (list.length ? '<table class="cqr-table"><thead><tr><th>Artifact</th>' + (role === 'platform' ? '<th>Workspace</th>' : '') + '<th>Requested by</th><th>Status</th><th>Request</th><th></th></tr></thead><tbody>' +
          list.map(function (w) {
            var s = stageOf(w), mineNow = s.state === 'waiting' && s.stages[s.i].role === role;
            return '<tr data-cqr-row="' + E(w.ref) + '"' + (Q.sel === w.ref ? ' class="is-sel"' : '') + '>' +
              '<td><span class="cqr-art"><span class="ic">' + artIcon(w.kind) + '</span><span class="tx"><b>' + E(w.name) + '</b><small>' + (w.kind === 'automation' ? 'Automation' : 'Agent') + '</small></span></span></td>' +
              (role === 'platform' ? '<td><span class="cqr-ws"><span class="av" style="background:' + wsColor(w.workspace || HOME) + '">' + E((w.workspace || HOME)[0]) + '</span>' + E(w.workspace || HOME) + '</span></td>' : '') +
              '<td>' + E(w.requester || 'Savio Govindu') + '</td>' +
              /* Where it stands, next to the action it asks for. */
              '<td class="cqr-st-td">' + statusCell(w, s) + '</td>' +
              /* What is being asked, as a tag, right before the action. */
              '<td class="cqr-fit">' + typeTag(w) + '</td>' +
              '<td class="cqr-fit" style="text-align:right"><button type="button" class="cqr-act' + (mineNow ? '' : ' cqr-act--ghost') + '" data-cqr-row="' + E(w.ref) + '">' + (mineNow ? 'Review' : 'View') + '</button></td></tr>';
          }).join('') + '</tbody></table>'
          : '<div class="cqr-qempty">' + (Q.view === 'waiting' ? 'Nothing is waiting on you. New requests show up here and on the bell.' : Q.view === 'progress' ? 'Nothing else is in review right now.' : 'Decided requests show up here.') + '</div>') +
      '</div>';
      paintDrawer();
    }
    function paintDrawer() {
      var w = Q.sel && find(Q.sel);
      if (!w) { drawer.classList.remove('is-open'); return; }
      var keep = drawer.querySelector('[data-cqr-note]'), note = keep ? keep.value : '', focused = keep && document.activeElement === keep;
      drawer.innerHTML = '<div class="cqr-drawer__head">' + pill(w) + '<button type="button" class="cqr-drawer__x" data-cqr-close aria-label="Close">' + IC.x.replace('width="12" height="12"', 'width="18" height="18"') + '</button></div>' +
        '<div class="cqr-drawer__body">' +
          '<div class="cqr-sec"><span class="cqr-art"><span class="ic">' + artIcon(w.kind) + '</span><span class="tx"><b style="font-size:16px;line-height:24px">' + E(w.name) + '</b>' +
            '<small>' + (w.kind === 'automation' ? 'Automation' : 'Agent') + ' · ' + (isWsShare(w) ? E(w.workspace || HOME) + ' → ' + E(w.target) : isPub(w) ? E(w.workspace || HOME) + ' → Marketplace' : 'Marketplace → ' + E(w.workspace || HOME)) + '</small></span></span>' +
            '<div>' +
              (isPub(w) ? '<div class="cqr-kv"><span>Industry · Domain</span><b>' + E((w.industry || '—') + ' · ' + (w.func || '—')) + '</b></div>' +
                          '<div class="cqr-kv"><span>Shared</span><b>' + E(String(w.sharedSummary || '—').split(' · ')[0]) + '</b></div>'
                        : '<div class="cqr-kv"><span>Publisher</span><b>' + E(w.publisher || '—') + '</b></div>') +
              (w.secrets && w.secrets.length ? '<div class="cqr-kv"><span>Keys included</span><b>' + E(listAnd(w.secrets)) + '</b></div>' : '') +
            '</div>' +
            (window.cqView ? '<button type="button" class="cqr-open" data-cqr-see="' + E(w.ref) + '"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z" stroke="currentColor" stroke-width="1.3"/><circle cx="8" cy="8" r="2" stroke="currentColor" stroke-width="1.3"/></svg>View ' + (w.kind === 'automation' ? 'automation' : 'agent') + '</button>' : '') +
          '</div>' +
          '<div class="cqr-sec"><span class="cqr-sec__l">Review stages</span>' + trackerHTML(w, { role: role }) + '</div>' +
        '</div>';
      var n2 = drawer.querySelector('[data-cqr-note]'); if (n2) { n2.value = note; if (focused) n2.focus(); }
      requestAnimationFrame(function () { drawer.classList.add('is-open'); });
    }
    function onClick(e) {
      var t = e.target, x;
      if (t.closest('.cqd') || Q.date.open) { if (Q.dd) Q.dd = false; if (dateClick(Q.date, t, function () { paint(); })) return; }
      if (Q.dd && !t.closest('.cqr-dd')) { Q.dd = false; if (!t.closest('[data-cqr-view], [data-cqr-row]')) return paint(); }
      if ((x = t.closest('[data-cqr-view]'))) { Q.view = x.getAttribute('data-cqr-view'); return paint(); }
      if ((x = t.closest('[data-cqr-flow]'))) { Q.flow = x.getAttribute('data-cqr-flow'); Q.dd = false; return paint(); }
      if (t.closest('[data-cqr-dd]')) { Q.dd = !Q.dd; Q.date.open = false; return paint(); }
      if ((x = t.closest('[data-cqr-row]'))) { Q.sel = x.getAttribute('data-cqr-row'); return paint(); }
    }
    host.addEventListener('click', onClick);
    document.addEventListener('click', function (e) { if ((Q.dd || Q.date.open) && e.target.isConnected && !host.contains(e.target)) { Q.dd = false; if (Q.date.open) { Q.date.open = false; dropHalf(Q.date); } paint(); } });
    document.addEventListener('keydown', function (e) { if ((Q.dd || Q.date.open) && e.key === 'Escape') { Q.dd = false; if (Q.date.open) { Q.date.open = false; dropHalf(Q.date); } paint(); } });
    host.addEventListener('mouseover', function (e) { if (Q.date.open) dateHover(Q.date, host, e.target); });
    drawer.addEventListener('click', function (e) {
      var t = e.target, x;
      if (t.closest('[data-cqr-close]')) { Q.sel = null; return paint(); }
      if ((x = t.closest('[data-cqr-see]')) && window.cqView) return window.cqView.open(find(x.getAttribute('data-cqr-see')), role);
      if ((x = t.closest('[data-cqr-approve], [data-cqr-reject]'))) {
        var ok = x.hasAttribute('data-cqr-approve'), p = x.getAttribute(ok ? 'data-cqr-approve' : 'data-cqr-reject').split('|');
        var note = (drawer.querySelector('[data-cqr-note]') || {}).value || '';
        decide(p[0], p[1], ok, note.trim());
        if (window.mkwsSay) window.mkwsSay((ok ? 'Approved ' : 'Rejected ') + (find(p[0]) || {}).name);
        return paint();
      }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && Q.sel) { Q.sel = null; paint(); } });
    var sig = '';
    subs.push(function () { sig = ''; paint(); });
    setInterval(function () {
      var now = requests().map(function (w) { var s = stageOf(w); return w.ref + s.i + s.state; }).join('|');
      if (now !== sig) { sig = now; paint(); }
    }, 500);
    paint();
    return { open: function (ref) { var w = ref && find(ref); if (w) { Q.view = viewOf(w); Q.sel = ref; } paint(); }, close: function () { Q.sel = null; paint(); }, paint: paint };
  }

  /* ── Sharing policy ──
     Each workspace's admin sets it in Sharing settings: whether it may share
     to the Marketplace or to other workspaces, and add from them; whether
     an admin approves first; and which details of each kind of resource
     are shared by default. The share flows read it: details left unticked
     here start unticked when someone shares, and they can still change them.
     The shell keeps it, so every page sees the same copy. */
  var SP_SETS = {
    agent: 'agent_goal agent_backstory task_description expected_output llm_model tools_list guardrails_list max_iter',
    apiTool: 'connection_id connection_payload pydantic_output_schema',
    customTool: 'tool_class_name custom_tool_code requirements_text custom_variables',
    apiInt: 'endpoint auth_type request_method bearer_token timeout',
    modelInt: 'model custom_llm_provider api_key base_url api_version',
    skill: 'skill_name skill_description management_tag adls_directory',
    guardrail: 'guardrail_name guardrail_type guardrail_desc guardrail_content attached_tool'
  };
  for (var spk in SP_SETS) SP_SETS[spk] = SP_SETS[spk].split(' ');
  var SP_WHY = {};
  [['Secret', 'api_key bearer_token custom_variables'], ['Link', 'endpoint base_url adls_directory connection_id connection_payload']]
    .forEach(function (p) { p[1].split(' ').forEach(function (k) { SP_WHY[k] = p[0]; }); });
  var SP_WORDS = { llm: 'LLM', id: 'ID', url: 'URL', api: 'API', iter: 'iterations', adls: 'ADLS', pydantic: 'Pydantic', desc: 'description' };
  var SP_LABEL = { adls_directory: 'Skill files', pydantic_output_schema: 'Output schema', custom_llm_provider: 'Provider', connection_id: 'Connection', connection_payload: 'Connection payload', max_iter: 'Max iterations', llm_model: 'LLM model' };
  function spLabel(k) { if (SP_LABEL[k]) return SP_LABEL[k]; var s = k.split('_').map(function (w) { return SP_WORDS[w] || w; }).join(' '); return s[0].toUpperCase() + s.slice(1); }
  /* The kinds of resource, grouped as Customize what's shared groups them. */
  var SP_GROUPS = [
    ['agents', 'Agents', [['agent', 'Standalone agent', 'What it is told to do and how it runs']]],
    ['tools', 'Tools', [['apiTool', 'API tool', 'Runs on an integration'], ['customTool', 'Custom tool', 'Runs your own code']]],
    ['integrations', 'Integrations', [['apiInt', 'Integration', 'API, data, messaging and webhook connections']]],
    ['models', 'Models', [['modelInt', 'Model integration', 'The model and the account it runs on']]],
    ['skills', 'Skills', [['skill', 'Skill', 'Instructions and files an agent can use']]],
    ['guardrails', 'Guardrails', [['guardrail', 'Guardrail', 'Checks on what goes in and comes out']]]
  ];
  var SP_ALL_WS = ['Marketing', 'Sales', 'Customer success', 'Data platform', 'Design systems', 'HR', 'IT', 'Product'];
  var SP_DEF_WS = ['Marketing', 'Sales', 'Customer success', 'Data platform', 'Design systems'];
  var SP = {};
  function spDefault() {
    var share = function () { var o = {}; for (var k in SP_SETS) o[k] = SP_SETS[k].filter(function (f) { return !SP_WHY[f]; }); return o; };
    return { marketplace: { exp: { allowed: true, approval: true, share: share() }, imp: { allowed: true, approval: true } },
             workspace: { exp: { allowed: SP_DEF_WS.slice(), approval: true, share: share() }, imp: { allowed: SP_DEF_WS.slice(), approval: true } } };
  }
  function spGet(ws) { ws = ws || HOME; return SP[ws] || (SP[ws] = spDefault()); }
  function spSave() { post({ cqPolicy: SP }); }
  function spReset(ws) { SP[ws || HOME] = spDefault(); spSave(); return SP[ws || HOME]; }

  /* ── The sharing policy panel ──
     Shared by the Admin panel's Sharing settings sheet and the Settings page's
     Resource sharing pane. Two tabs, Marketplace sharing and Workspace sharing,
     each with an export policy (allowed, admin approval, and which details go
     along by default, picked the way Customize what's shared picks them) and an
     import policy (allowed, admin approval). opts.picker adds a workspace picker
     for the platform admin; otherwise it is opts.ws (the home workspace). */
  var SPS_CSS = ".sps-ico{width:32px;height:32px;flex:none;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;background:var(--backgrounds-card-bg-4);color:var(--text-button-tonal-2)}\n.sps-chiprow{display:flex;flex-wrap:wrap;gap:6px}\n.sps-opt { width: 100%; display: flex; align-items: center; min-height: 36px; padding: 8px 12px; border: 0; border-radius: 8px; background: none; cursor: pointer; text-align: left; color: var(--text-primary); font: 500 14px/20px var(--font-geist); }\n.sps-opt:hover { background: var(--backgrounds-card-bg-4); }\n.sps-opt[aria-selected=\"true\"] { color: var(--text-coloured-blue); }\n.sps-chip{position:relative;display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;cursor:pointer;background:none;border:1px solid var(--strokes-card-default);color:var(--text-secondary);font:500 12px/16px var(--font-geist)}\n.sps-chip .n{color:var(--text-teritiary);font-weight:400}\n.sps-chip[aria-selected=\"true\"]{background:var(--backgrounds-button-tonal-1);border-color:var(--strokes-card-selected,#0d99ff);color:var(--text-coloured-blue)}\n.sps-chip.flag::after{content:\"\";position:absolute;top:-2px;right:-2px;width:7px;height:7px;border-radius:50%;background:var(--sps-warn-fg);box-shadow:0 0 0 2px var(--backgrounds-page-bg-2)}\n.sps-list{border:1px solid var(--strokes-card-default);border-radius:8px}\n.sps-res+.sps-res{border-top:1px solid var(--strokes-card-default)}\n.sps-res__h{width:100%;display:flex;align-items:center;gap:12px;padding:12px;text-align:left;cursor:pointer;background:none;border:0;color:inherit;border-radius:8px}\n.sps-res__h:hover{background:rgba(255,255,255,.03)}\n.sps-res__h .txt{flex:1 1 auto;min-width:0;display:flex;flex-direction:column}\n.sps-res__h .t{font:400 14px/20px var(--font-geist)}\n.sps-res__h .s{color:var(--text-teritiary);font:400 12px/16px var(--font-geist)}\n.sps-res__n{flex:none;color:var(--text-teritiary);font:400 12px/16px var(--font-geist)}\n.sps-res__n.all{color:var(--text-coloured-blue)}\n.sps-res__h .chev{flex:none;color:var(--text-teritiary);transition:transform .15s;display:inline-flex}\n.sps-res.is-open .chev{transform:rotate(180deg)}\n.sps-res__p{display:flex;flex-direction:column;gap:6px;padding:0 12px 12px 56px}\n.sps-res__p[hidden]{display:none}\n.sps-cb{display:flex;align-items:center;gap:8px;min-width:0;padding:4px 0;cursor:pointer;font:400 12px/16px var(--font-geist)}\n.sps-cb .l{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.sps-cb input{-webkit-appearance:none;appearance:none;width:16px;height:16px;margin:0;flex:none;border-radius:4px;cursor:pointer;background:var(--backgrounds-checkbox-default,#fff) center/12px 12px no-repeat;box-shadow:inset 0 0 0 1px var(--strokes-checkbox-default,#bdbdbd);transition:background-color .12s ease,box-shadow .12s ease}\n.sps-cb:hover input:not(:checked){box-shadow:inset 0 0 0 1px var(--backgrounds-checkbox-focus,#0d99ff)}\n.sps-cb input:checked{background-color:var(--backgrounds-checkbox-focus,#0d99ff);background-image:url(data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20width%3D%2712%27%20height%3D%2712%27%20viewBox%3D%270%200%2016%2016%27%20fill%3D%27none%27%3E%3Cpath%20d%3D%27M3.5%208.5l3%203%206-6.5%27%20stroke%3D%27white%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%2F%3E%3C%2Fsvg%3E);box-shadow:none}\n.sps-cb input:focus-visible{outline:2px solid var(--backgrounds-checkbox-focus,#0d99ff);outline-offset:2px}\n.sps-all{padding-bottom:6px;border-bottom:1px dashed var(--strokes-line-3,var(--strokes-card-default));font-weight:500}\n.sps-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 16px}\n.sps-why{flex:none;padding:0 5px;border-radius:4px;border:1px solid var(--strokes-card-default);color:var(--text-teritiary);font:400 10px/14px var(--font-geist)}\n.sps-why--secret{border-color:var(--sps-warn-edge);color:var(--sps-warn-fg)}\n:root { --sps-warn-bg: #241101; --sps-warn-edge: #502500; --sps-warn-fg: #ffc470; }\n:root[data-mode=\"light\"] { --sps-warn-bg: #fff4e5; --sps-warn-edge: #fcd19c; --sps-warn-fg: #ce7012; }\n/* Sharing settings: tabs for where things go, then export and import policies. */\n.sps-scope { display: flex; align-items: center; gap: 12px; }\n.sps-scope > span { color: var(--text-secondary); font: 400 13px/18px var(--font-geist); }\n.sps-tabs { display: flex; gap: 8px; }\n.sps-tabs button { display: inline-flex; align-items: center; height: 36px; padding: 0 16px; border: 0; border-radius: 100px; cursor: pointer; white-space: nowrap; background: var(--backgrounds-seg-control-tabs-1); color: var(--text-secondary); font: 500 14px/20px var(--font-geist); letter-spacing: -.01em; }\n.sps-tabs button:hover { color: var(--text-primary); }\n.sps-tabs button[aria-selected=\"true\"] { background: var(--backgrounds-button-tonal-1); box-shadow: inset 0 0 0 1px var(--strokes-card-selected); color: var(--text-coloured-blue); }\n.sps-tabs button:focus-visible { outline: 2px solid var(--strokes-card-selected); outline-offset: 2px; }\n.sps-sec { border-radius: 12px; border: 1px solid var(--strokes-line-3); background: var(--backgrounds-card-bg-5); }\n.sps-sec__h { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 16px; border-bottom: 1px solid var(--strokes-line-3); }\n.sps-sec__h h3 { margin: 0; color: var(--text-primary); font: 500 16px/24px var(--font-geist); letter-spacing: -.64px; }\n.sps-sec__h p { margin: 0; color: var(--text-teritiary); font: 400 12px/16px var(--font-geist); letter-spacing: -.24px; text-align: right; }\n.sps-row { display: flex; align-items: center; gap: 16px; padding: 16px; }\n.sps-row + .sps-row, .sps-row + .sps-attrs, .sps-chips + .sps-row, .sps-chips + .sps-attrs { border-top: 1px solid var(--strokes-line-3); }\n.sps-row .txt { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }\n.sps-row .txt b { color: var(--text-primary); font: 500 14px/20px var(--font-geist); letter-spacing: -.56px; }\n.sps-row .txt small { color: var(--text-teritiary); font: 400 12px/16px var(--font-geist); }\n.sps-row.is-off .txt b, .sps-attrs.is-off { opacity: .5; }\n.sps-attrs { padding: 16px; display: flex; flex-direction: column; gap: 10px; }\n.sps-attrs.is-off { pointer-events: none; }\n.sps-attrs__h b { display: block; font: 500 14px/20px var(--font-geist); }\n.sps-attrs__h small { display: block; margin-top: 2px; color: var(--text-teritiary); font: 400 12px/16px var(--font-geist); }\n.sps-ms { position: relative; flex: none; }\n.sps-ms__btn { width: 220px; height: 32px; display: flex; align-items: center; gap: 8px; padding: 0 10px 0 12px; border: 0; border-radius: 8px; cursor: pointer; background: var(--backgrounds-type-default-bg-1); box-shadow: inset 0 0 0 1px var(--strokes-type-default); color: var(--text-primary); font: 400 14px/20px var(--font-geist); transition: box-shadow .12s ease; }\n.sps-ms__btn span { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: left; }\n.sps-ms__btn span.ph { color: var(--text-teritiary); }\n.sps-ms__btn svg { flex: none; color: var(--strokes-icon-default, #757575); transition: transform .12s ease; }\n.sps-ms__btn:hover { box-shadow: inset 0 0 0 1px #9e9e9e; }\n.sps-ms__btn[aria-expanded=\"true\"] { box-shadow: inset 0 0 0 1px #0d99ff, 0 0 0 2px rgba(13,153,255,.3); }\n.sps-ms__btn[aria-expanded=\"true\"] svg { transform: rotate(180deg); }\n.sps-ms__menu { position: absolute; right: 0; top: calc(100% + 4px); z-index: 5; width: 260px; padding: 4px; background: var(--backgrounds-page-bg-2); border: 1px solid var(--strokes-card-default); border-radius: 8px; box-shadow: 0 8px 28px rgba(0,0,0,.12); }\n.sps-ms__q { display: flex; align-items: center; gap: 8px; height: 36px; margin: 0 0 4px; padding: 0 12px; border-radius: 8px; background: var(--backgrounds-type-default-bg-1); box-shadow: inset 0 0 0 1px var(--strokes-type-default); color: var(--strokes-icon-default, #757575); }\n.sps-ms__q input { flex: 1 1 auto; min-width: 0; border: 0; outline: 0; background: none; color: var(--text-primary); font: 400 14px/20px var(--font-geist); }\n.sps-ms__q input:focus, .sps-ms__q input:focus-visible { outline: none; box-shadow: none; }\n.sps-ms__q:focus-within { box-shadow: inset 0 0 0 1px #0d99ff, 0 0 0 2px rgba(13,153,255,.3); }\n.sps-ms__menu .sps-cb { min-height: 36px; padding: 8px 12px; border-radius: 8px; font: 500 14px/20px var(--font-geist); }\n.sps-ms__menu .sps-cb:hover { background: var(--backgrounds-card-bg-4); }\n.sps-ms__menu hr { border: 0; border-top: 1px solid var(--strokes-card-default); margin: 4px 8px; }\n.sps-ms__empty { padding: 8px 12px; color: var(--text-teritiary); font: 400 13px/18px var(--font-geist); }\n.sps-chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 16px 12px; margin-top: -4px; }\n.sps-chips span { display: inline-flex; align-items: center; height: 24px; gap: 2px; padding: 0 2px 0 8px; border-radius: 6px; background: var(--backgrounds-card-bg-4); color: var(--text-secondary); font: 400 12px/16px var(--font-geist); }\n.sps-chip-x { width: 18px; height: 18px; flex: none; display: inline-flex; align-items: center; justify-content: center; padding: 0; border: 0; border-radius: 4px; background: none; cursor: pointer; color: var(--text-teritiary); }\n.sps-chip-x:hover { background: rgba(127,127,127,.22); color: var(--text-primary); }\n.sps-chip-x:focus-visible { outline: 2px solid var(--strokes-card-selected); outline-offset: 0; }\n.sps-link { border: 0; background: none; padding: 0; cursor: pointer; color: var(--text-coloured-blue); font: 500 13px/18px var(--font-geist); }\n.sps { display: flex; flex-direction: column; gap: 16px; }\n.sps-sw { width: 32px; height: 18px; flex: none; position: relative; border: 0; padding: 0; border-radius: 9px; cursor: pointer; background: var(--backgrounds-button-primary); transition: background .15s ease; }\n.sps-sw::after { content: \"\"; position: absolute; top: 2px; left: 16px; width: 14px; height: 14px; border-radius: 50%; background: #fff; transition: left .15s ease; }\n.sps-sw.off { background: var(--backgrounds-seg-control-tabs-1); }\n.sps-sw.off::after { left: 2px; }\n.sps-sw:focus-visible { outline: 2px solid var(--strokes-card-selected); outline-offset: 2px; }";
  var SIC = {
    x: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4.5 4.5 7 7m0-7-7 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    down: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    search: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="7.25" cy="7.25" r="4.75" stroke="currentColor" stroke-width="1.5"/><path d="m10.75 10.75 3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    agents: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="3" y="5" width="10" height="8" rx="2" stroke="currentColor" stroke-width="1.3"/><path d="M8 2.5V5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><circle cx="6" cy="9" r=".9" fill="currentColor"/><circle cx="10" cy="9" r=".9" fill="currentColor"/></svg>',
    tools: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M9.8 2.2a3.3 3.3 0 0 0-3.9 4.4L2.3 10.2a1.3 1.3 0 0 0 1.8 1.8l3.6-3.6a3.3 3.3 0 0 0 4.4-3.9l-2 2-1.6-.5-.5-1.6 2-2Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
    integrations: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 2v3M10 2v3M4.5 5h7v2.5a3.5 3.5 0 0 1-7 0V5ZM8 11v3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    models: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-width="1.3"/><path d="M8 2.5v11M2.5 8h11" stroke="currentColor" stroke-width="1.1" opacity=".6"/></svg>',
    skills: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m8 2 1.7 3.6 3.8.5-2.8 2.6.7 3.8L8 10.7l-3.4 1.8.7-3.8-2.8-2.6 3.8-.5L8 2Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
    guardrails: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 1.75 13 3.5v4c0 3-2.2 5.4-5 6.75C5.2 12.9 3 10.5 3 7.5v-4L8 1.75Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>'
  };
  function sharingPanel(host, opts) {
    opts = opts || {};
    if (!document.getElementById('cqSpsCss')) { var st = document.createElement('style'); st.id = 'cqSpsCss'; st.textContent = SPS_CSS; document.head.appendChild(st); }
    var PF = !!opts.platform;
    var S = { tab: 'marketplace', ws: PF ? 'Platform' : (opts.ws || HOME), rk: 'agents', open: null, dd: null, q: '' };
    host.classList.add('sps');
    function pol() { var p = spGet(S.ws); return S.tab === 'marketplace' ? p.marketplace : p.workspace; }
    function sw(key, on) { return '<button type="button" class="sps-sw' + (on ? '' : ' off') + '" role="switch" aria-checked="' + on + '" data-sps-sw="' + key + '"></button>'; }
    function row(title, sub, ctl, off) { return '<div class="sps-row' + (off ? ' is-off' : '') + '"><span class="txt"><b>' + title + '</b><small>' + sub + '</small></span>' + ctl + '</div>'; }
    function others() { return SP_ALL_WS.filter(function (w) { return w !== S.ws; }); }
    function wsPicker(key, list) {
      var open = S.dd === key, all = others();
      var q = S.q.trim().toLowerCase(), hit = all.filter(function (w) { return !q || w.toLowerCase().indexOf(q) >= 0; });
      var label = !list.length ? '<span class="ph">No workspaces</span>' : '<span>' + (list.length === all.length ? 'All workspaces' : E(list.slice(0, 2).join(', ')) + (list.length > 2 ? ' +' + (list.length - 2) : '')) + '</span>';
      return '<div class="sps-ms"><button type="button" class="sps-ms__btn" data-sps-dd="' + key + '" aria-haspopup="listbox" aria-expanded="' + open + '">' + label + SIC.down + '</button>' +
        (open ? '<div class="sps-ms__menu" role="listbox" aria-multiselectable="true">' +
          '<label class="sps-ms__q">' + SIC.search + '<input type="text" data-sps-q placeholder="Search workspaces" value="' + E(S.q) + '" autocomplete="off" aria-label="Search workspaces" /></label>' +
          (q ? '' : '<label class="sps-cb"><input type="checkbox" data-sps-wsall="' + key + '"' + (list.length === all.length ? ' checked' : '') + ' /><span class="l">All workspaces</span></label><hr />') +
          (hit.length ? hit.map(function (w) { return '<label class="sps-cb"><input type="checkbox" data-sps-ws="' + key + '|' + E(w) + '"' + (list.indexOf(w) >= 0 ? ' checked' : '') + ' /><span class="l">' + E(w) + '</span></label>'; }).join('')
                      : '<p class="sps-ms__empty">Nothing matches “' + E(S.q) + '”</p>') +
        '</div>' : '') + '</div>';
    }
    function attrsHTML(share, off) {
      var G = SP_GROUPS.filter(function (g) { return g[0] === S.rk; })[0] || SP_GROUPS[0];
      var tabs = SP_GROUPS.map(function (g) {
        return '<button type="button" role="tab" class="sps-chip" data-sps-rk="' + g[0] + '" aria-selected="' + (g[0] === G[0]) + '">' + g[1] + ' <span class="n">' + g[2].length + '</span></button>';
      }).join('');
      var rows = G[2].map(function (k) {
        var set = k[0], keys = SP_SETS[set], on = share[set] || [], n = on.length, t = keys.length, isOpen = S.open === set;
        return '<div class="sps-res' + (isOpen ? ' is-open' : '') + '">' +
          '<button type="button" class="sps-res__h" data-sps-res="' + set + '" aria-expanded="' + isOpen + '"><span class="sps-ico">' + SIC[G[0]] + '</span>' +
            '<span class="txt"><span class="t">' + k[1] + '</span><span class="s">' + k[2] + '</span></span>' +
            '<span class="sps-res__n' + (n === t ? ' all' : '') + '">' + (n === t ? 'All ' + t : n + ' of ' + t) + ' shared</span><span class="chev">' + SIC.down + '</span></button>' +
          '<div class="sps-res__p"' + (isOpen ? '' : ' hidden') + '>' +
            '<label class="sps-cb sps-all"><input type="checkbox" data-sps-all="' + set + '"' + (n === t ? ' checked' : '') + ' /><span class="l">Select all</span></label>' +
            '<div class="sps-grid">' + keys.map(function (f) {
              var why = SP_WHY[f];
              return '<label class="sps-cb" title="' + f + '"><input type="checkbox" data-sps-f="' + set + '|' + f + '"' + (on.indexOf(f) >= 0 ? ' checked' : '') + ' />' +
                '<span class="l">' + E(spLabel(f)) + '</span>' + (why ? '<span class="sps-why' + (why === 'Secret' ? ' sps-why--secret' : '') + '">' + why + '</span>' : '') + '</label>';
            }).join('') + '</div></div></div>';
      }).join('');
      return '<div class="sps-attrs' + (off ? ' is-off' : '') + '"><div class="sps-attrs__h"><b>Shared by default</b><small>Ticked details go along when someone shares. Unticked ones start unticked, and people can still tick them for an artifact.</small></div>' +
        '<div class="sps-chiprow" role="tablist" aria-label="Kind of resource">' + tabs + '</div><div class="sps-list">' + rows + '</div></div>';
    }
    function body() {
      var mk = S.tab === 'marketplace', P = pol(), ex = P.exp, im = P.imp, who = E(S.ws);
      var exOn = mk ? ex.allowed : ex.allowed.length > 0, imOn = mk ? im.allowed : im.allowed.length > 0;
      var chips = function (key, list) { return list.length ? '<div class="sps-chips">' + list.map(function (w) { return '<span>' + E(w) + '<button type="button" class="sps-chip-x" data-sps-rm="' + key + '|' + E(w) + '" aria-label="Remove ' + E(w) + '" title="Remove ' + E(w) + '">' + SIC.x + '</button></span>'; }).join('') + '</div>' : ''; };
      return (opts.picker ? '<div class="sps-scope"><span>Workspace</span><div class="sps-ms"><button type="button" class="sps-ms__btn" data-sps-dd="scope" aria-haspopup="listbox" aria-expanded="' + (S.dd === 'scope') + '"><span>' + who + '</span>' + SIC.down + '</button>' +
            (S.dd === 'scope' ? '<div class="sps-ms__menu" role="listbox" style="left:0;right:auto">' + [HOME].concat(SP_ALL_WS).map(function (w) {
              return '<button type="button" class="sps-opt" data-sps-scope="' + E(w) + '" role="option" aria-selected="' + (w === S.ws) + '">' + E(w) + '</button>'; }).join('') + '</div>' : '') + '</div></div>' : '') +
        (PF ? '' : '<div class="sps-tabs" role="tablist" aria-label="Sharing">' + [['marketplace', 'Marketplace sharing'], ['workspace', 'Workspace sharing']].map(function (t) {
          return '<button type="button" role="tab" data-sps-tab="' + t[0] + '" aria-selected="' + (S.tab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>') +
        '<section class="sps-sec"><div class="sps-sec__h"><h3>Export policy</h3><p>' + (PF ? 'When workspaces share to the Marketplace' : 'When people in ' + who + ' share ' + (mk ? 'to the Marketplace' : 'with other workspaces')) + '</p></div>' +
          (mk ? row('Allowed', PF ? 'Workspaces can share to the Marketplace.' : 'People in ' + who + ' can share to the Marketplace.', sw('exp.allowed', ex.allowed))
              : row('Allowed workspaces', 'Who people in ' + who + ' can share with.', wsPicker('exp', ex.allowed)) + chips('exp', ex.allowed)) +
          row('Admin approval required', PF ? 'A platform admin approves before anything is listed on the Marketplace.' : 'A workspace admin approves before anything leaves ' + who + '.', sw('exp.approval', ex.approval), !exOn) +
          attrsHTML(ex.share, !exOn) +
        '</section>' +
        '<section class="sps-sec"><div class="sps-sec__h"><h3>Import policy</h3><p>' + (PF ? 'When workspaces add from the Marketplace' : 'When people in ' + who + ' add ' + (mk ? 'from the Marketplace' : 'from other workspaces')) + '</p></div>' +
          (mk ? row('Allowed', PF ? 'Workspaces can add from the Marketplace.' : 'People in ' + who + ' can add from the Marketplace.', sw('imp.allowed', im.allowed))
              : row('Allowed workspaces', 'Who people in ' + who + ' can add from.', wsPicker('imp', im.allowed)) + chips('imp', im.allowed)) +
          row('Admin approval required', PF ? 'A platform admin approves before a Marketplace item reaches a workspace.' : 'A workspace admin approves before it can be used in ' + who + '.', sw('imp.approval', im.approval), !imOn) +
        '</section>';
    }
    function paint() {
      var q = document.activeElement && host.contains(document.activeElement) && document.activeElement.hasAttribute('data-sps-q');
      var sc = host.closest('.ad-set__b, .cq-scroll-y'), top = sc ? sc.scrollTop : 0;
      host.innerHTML = body();
      if (sc) sc.scrollTop = top;
      if (q) { var qi = host.querySelector('[data-sps-q]'); if (qi) { qi.focus({ preventScroll: true }); qi.setSelectionRange(qi.value.length, qi.value.length); } }
    }
    function save() {
      var P = pol();
      /* Keep picked workspaces in the list's own order. */
      ['exp', 'imp'].forEach(function (d) { if (Array.isArray(P[d].allowed)) P[d].allowed = SP_ALL_WS.filter(function (w) { return P[d].allowed.indexOf(w) >= 0; }); });
      spSave(); paint();
    }
    host.addEventListener('click', function (e) {
      var t = e.target, P = pol(), x, k;
      if (S.dd && !t.closest('.sps-ms')) { S.dd = null; S.q = ''; paint(); }
      if ((x = t.closest('[data-sps-tab]'))) { S.tab = x.getAttribute('data-sps-tab'); S.open = null; return paint(); }
      if ((x = t.closest('[data-sps-scope]'))) { S.ws = x.getAttribute('data-sps-scope'); S.dd = null; return paint(); }
      if ((x = t.closest('[data-sps-dd]'))) { k = x.getAttribute('data-sps-dd'); S.dd = S.dd === k ? null : k; S.q = ''; paint(); var qi = host.querySelector('[data-sps-q]'); if (qi) qi.focus({ preventScroll: true }); return; }
      if ((x = t.closest('[data-sps-rm]'))) { k = x.getAttribute('data-sps-rm').split('|'); P[k[0]].allowed = P[k[0]].allowed.filter(function (w) { return w !== k[1]; }); return save(); }
      if ((x = t.closest('[data-sps-sw]'))) { k = x.getAttribute('data-sps-sw').split('.'); P[k[0]][k[1]] = !P[k[0]][k[1]]; return save(); }
      if ((x = t.closest('[data-sps-rk]'))) { S.rk = x.getAttribute('data-sps-rk'); S.open = null; return paint(); }
      if ((x = t.closest('[data-sps-res]'))) { k = x.getAttribute('data-sps-res'); S.open = S.open === k ? null : k; return paint(); }
    });
    /* A click outside the panel closes an open picker. */
    document.addEventListener('click', function (e) { if (S.dd && e.target.isConnected && !host.contains(e.target)) { S.dd = null; S.q = ''; paint(); } });
    host.addEventListener('change', function (e) {
      var t = e.target, P = pol(), k, sh = P.exp.share;
      if (t.hasAttribute('data-sps-all')) { k = t.getAttribute('data-sps-all'); sh[k] = t.checked ? SP_SETS[k].slice() : []; }
      else if (t.hasAttribute('data-sps-f')) { k = t.getAttribute('data-sps-f').split('|'); var on = sh[k[0]] || (sh[k[0]] = []); if (t.checked) { if (on.indexOf(k[1]) < 0) on.push(k[1]); } else sh[k[0]] = on.filter(function (f) { return f !== k[1]; }); }
      else if (t.hasAttribute('data-sps-wsall')) { k = t.getAttribute('data-sps-wsall'); P[k].allowed = t.checked ? others() : []; }
      else if (t.hasAttribute('data-sps-ws')) { k = t.getAttribute('data-sps-ws').split('|'); var l = P[k[0]].allowed; P[k[0]].allowed = t.checked ? l.concat(l.indexOf(k[1]) < 0 ? [k[1]] : []) : l.filter(function (w) { return w !== k[1]; }); }
      else return;
      save();
    });
    host.addEventListener('input', function (e) { if (e.target.hasAttribute('data-sps-q')) { S.q = e.target.value; paint(); } });
    paint();
    return {
      paint: paint,
      reset: function () { spReset(S.ws); paint(); },
      /* Esc: closes an open picker first; returns true when it did. */
      escape: function () { if (!S.dd) return false; S.dd = null; S.q = ''; paint(); return true; }
    };
  }

  /* ── State from the shell ── */
  window.addEventListener('message', function (e) {
    var d = e.data || {};
    if (Array.isArray(d.cqWorkspace)) {
      ITEMS = JSON.parse(JSON.stringify(d.cqWorkspace));
      emit();
    }
    if (d.cqPolicy && typeof d.cqPolicy === 'object') SP = JSON.parse(JSON.stringify(d.cqPolicy));
  });
  /* Stages that run on their own move on even when nothing else changes. */
  var lastBell = '';
  setInterval(function () {
    var s = bellItems().map(function (x) { return x.w.ref + x.role; }).join('|');
    if (s !== lastBell) { lastBell = s; paintBells(); }
  }, 500);
  if (inShell) post({ cqWsRequest: true });

  window.cqReview = {
    stagesOf: stagesOf, stageOf: stageOf, stateLabel: stateLabel, pill: pill, bars: bars, stepText: stepText, typeTag: typeTag, statusCell: statusCell,
    trackerHTML: trackerHTML, isPub: isPub, isWsShare: isWsShare, isOut: isOut, wsColor: wsColor, isDone: function (w) { return stageOf(w).state === 'done'; },
    isRejected: function (w) { return stageOf(w).state === 'rejected'; },
    dateFilter: { state: dateState, html: dateHTML, click: dateClick, hover: dateHover, test: dateIn }, pendingFor: pendingFor, requests: requests, find: find, decide: decide, mountQueue: mountQueue,
    addSamples: function (list) { SAMPLES = SAMPLES.concat(list.map(function (w) { w.sample = true; return w; })); emit(); },
    onChange: function (f) { subs.push(f); }, items: function () { return ITEMS; }, HOME: HOME,
    sharePolicy: { get: spGet, save: spSave, reset: spReset, sets: SP_SETS, why: SP_WHY, label: spLabel, groups: SP_GROUPS, workspaces: SP_ALL_WS },
    sharingPanel: sharingPanel
  };
})();
