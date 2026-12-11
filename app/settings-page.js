/* Workspace settings: the page a workspace admin reaches from the profile
   menu. Laid out like the platform's own Settings page (a category list
   on the left, one pane on the right) and cut down to the two things a
   workspace admin looks after here: who is in the workspace, and what it
   may share and bring in. Built on the platform page's frame: the rail
   and header stay, the body is replaced. */
(function () {
  if (!window.cqReview) return;
  var CR = window.cqReview;
  var inShell = window.parent !== window;
  var WS = 'Finance';
  var $ = function (id) { return document.getElementById(id); };
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ── The page's frame ── */
  document.title = 'Cogentiq Builder · Workspace settings';
  var head = document.querySelector('.cq-page__header');
  if (head) {
    var t = head.querySelector('.cq-subhead2-med'), sub = head.querySelector('.hdr-sub');
    if (t) t.textContent = 'Workspace settings';
    if (sub) sub.textContent = 'Settings for the ' + WS + ' workspace.';
  }
  var bar = document.querySelector('.cq-page__bar');
  if (bar) bar.style.display = 'none';
  var content = document.querySelector('.cq-page__content');
  if (!content) return;
  Array.prototype.forEach.call(content.children, function (c) { c.style.display = 'none'; });
  document.querySelectorAll('[aria-label="Platform"] .is-active').forEach(function (b) { b.classList.remove('is-active'); b.removeAttribute('aria-current'); });

  var css = document.createElement('style');
  css.textContent = [
    '.st-wrap { display: grid; grid-template-columns: 236px minmax(0, 1fr); gap: 20px; align-items: start; }',
    '.st-nav { position: sticky; top: 0; display: flex; flex-direction: column; gap: 2px; }',
    '.st-nav__grp { padding: 10px 12px 6px; color: var(--text-teritiary); }',
    '.st-nav button { display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 12px; border-radius: var(--radius-md); color: var(--text-secondary); text-align: left; transition: background .15s ease, color .15s ease; }',
    '.st-nav button:hover { background: var(--backgrounds-card-bg-4); color: var(--text-primary); }',
    '.st-nav button.is-on { background: var(--backgrounds-button-tonal-1); color: var(--text-button-tonal-1); }',
    '.st-nav button .cq-ic { width: 16px; height: 16px; flex: none; }',
    '.st-nav button .lbl { flex: 1 1 auto; min-width: 0; }',
    '.st-nav button .n { flex: none; color: var(--text-teritiary); }',
    '.st-nav button.is-on .n { color: inherit; opacity: .8; }',
    '.st-pane { display: flex; flex-direction: column; gap: 16px; }',
    '.st-pane[hidden] { display: none !important; }',
    '.st-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 2px; }',
    '.st-head__t { display: flex; flex-direction: column; gap: 2px; min-width: 0; }',
    '.st-head .cq-subhead2-med { color: var(--text-primary); }',
    '.st-head .cq-body2-reg { color: var(--text-teritiary); }',
    '.ac-card { background: var(--backgrounds-card-bg-5); border: 1px solid var(--strokes-line-3); border-radius: var(--radius-lg); overflow: hidden; }',
    '.ac-card__head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 16px; border-bottom: 1px solid var(--strokes-line-3); }',
    '.ac-card__head .cq-body1-med { color: var(--text-primary); }',
    '.ac-card__sub { color: var(--text-teritiary); }',
    '.st-members__sub { display: flex; align-items: center; gap: 12px; }',
    '.cq-table.st-team { --cq-cols: minmax(220px, 1.6fr) 150px 150px 56px; border: 0; border-radius: 0; }',
    '.st-team .cq-thead > * { text-align: left; }',
    '.st-team .cq-row { height: 56px; cursor: default; }',
    '.st-who { display: flex; align-items: center; gap: 10px; min-width: 0; }',
    '.st-who__av { width: 28px; height: 28px; flex: none; border-radius: 50%; color: #fff; display: flex; align-items: center; justify-content: center; font: 500 12px/1 var(--font-geist); }',
    '.st-who__t { display: flex; flex-direction: column; gap: 1px; min-width: 0; }',
    '.st-who__t .cq-body2-med { color: var(--text-primary); }',
    '.st-who__t .cq-caption-reg { color: var(--text-teritiary); }',
    '.st-team .cq-cell .cq-body2-reg { color: var(--text-primary); }',
    '.st-team .cq-badge { height: 20px; padding: 0 8px; font: 500 12px/16px var(--font-geist); letter-spacing: -.24px; }',
    '.st-team .cq-cell:last-child { justify-content: flex-end; padding-right: 8px; }',
    '.st-team .cq-icon-btn { opacity: .55; }',
    '.st-team .cq-row:hover .cq-icon-btn { opacity: 1; }',
    '.st-team .cq-icon-btn:hover { color: color-mix(in srgb, var(--red-500, #f44336) 80%, var(--text-primary)); }',
    '.st-nav button .n.is-alert { min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; display: inline-flex; align-items: center; justify-content: center; background: var(--backgrounds-badge-red, #f44336); color: var(--text-coloured-red, #fff); opacity: 1; }',
    /* Sharing settings, in a side sheet over the page. */
    '.ad-set { position: fixed; inset: 0; z-index: 320; pointer-events: none; }',
    '.ad-set__scrim { position: absolute; inset: 0; background: rgba(18,18,18,.5); opacity: 0; transition: opacity .2s ease; }',
    '.ad-set__sheet { position: absolute; top: 8px; right: 8px; bottom: 8px; width: min(600px, calc(100vw - 16px)); display: flex; flex-direction: column; border-radius: 12px; background: var(--backgrounds-page-bg-2); border: 1px solid var(--strokes-card-default); box-shadow: 0 16px 40px rgba(0,0,0,.4); transform: translateX(24px); opacity: 0; transition: transform .22s ease, opacity .2s ease; }',
    '.ad-set.is-open { pointer-events: auto; }',
    '.ad-set.is-open .ad-set__scrim { opacity: 1; }',
    '.ad-set.is-open .ad-set__sheet { transform: none; opacity: 1; }',
    '.ad-set__h { display: flex; align-items: center; gap: 8px; padding: 14px 16px; border-bottom: 1px solid var(--strokes-line-3); }',
    '.ad-set__h h2 { flex: 1 1 auto; margin: 0; color: var(--text-primary); font: 500 16px/24px var(--font-geist); letter-spacing: -.64px; }',
    '.ad-set__b { flex: 1 1 auto; overflow-y: auto; padding: 16px; }',
    '.ad-set__x { width: 28px; height: 28px; border-radius: 6px; border: 0; outline: 0; background: none; color: var(--text-secondary); cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }',
    '.ad-set__x:hover { background: var(--backgrounds-card-bg-4); color: var(--text-primary); }',
    '.ad-set__x:focus-visible { outline: 2px solid var(--strokes-card-selected); outline-offset: 1px; }',
    '.ad-set__f { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 12px 16px; border-top: 1px solid var(--strokes-line-3); }',
    '.ad-set__f p { margin: 0; color: var(--text-teritiary); font: 400 12px/16px var(--font-geist); }',
    '.st-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; color: var(--text-teritiary); }',
    /* Add member: the design system's Input and Select. */
    '.st-modal { width: 440px; max-width: calc(100vw - 48px); }',
    '.st-modal__b { display: flex; flex-direction: column; gap: 16px; padding: 16px; }',
    '.st-modal .cq-field__label { color: var(--text-secondary); }',
    '.st-in { display: flex; align-items: center; height: 36px; padding: 0 12px; border-radius: 8px; background: var(--backgrounds-type-default-bg-1); box-shadow: inset 0 0 0 1px var(--strokes-type-default); color: var(--text-primary); transition: box-shadow .12s ease; }',
    '.st-in:hover { box-shadow: inset 0 0 0 1px #9e9e9e; }',
    '.st-in:focus-within { box-shadow: inset 0 0 0 1px #0d99ff, 0 0 0 2px rgba(13,153,255,.3); }',
    '.st-in.is-invalid { box-shadow: inset 0 0 0 1px var(--strokes-colour-red, #f44336); }',
    '.st-in input, .st-in select { flex: 1 1 auto; min-width: 0; height: 100%; border: 0; outline: 0; background: none; color: inherit; font: 400 14px/20px var(--font-geist); }',
    '.st-in select { -webkit-appearance: none; appearance: none; cursor: pointer; }',
    '.st-in svg { flex: none; color: var(--strokes-icon-default, #757575); pointer-events: none; }',
    '.st-in input::placeholder { color: var(--text-teritiary); }',
    '.st-help { color: var(--text-teritiary); }',
    '.st-help.is-err { color: var(--text-coloured-red, #f44336); }',
    '.st-toast { position: fixed; left: 50%; bottom: 28px; transform: translate(-50%, 8px); z-index: 300; padding: 8px 14px; border-radius: var(--radius-md); background: var(--backgrounds-card-bg-3, var(--backgrounds-page-bg-2)); border: 1px solid var(--strokes-card-default); color: var(--text-primary); box-shadow: var(--shadow-pop); opacity: 0; font: 400 14px/20px var(--font-geist); transition: opacity .16s ease, transform .16s ease; pointer-events: none; }',
    '.st-toast.is-on { opacity: 1; transform: translate(-50%, 0); }',
    '@media (max-width: 1000px) { .st-wrap { grid-template-columns: 1fr; } .st-nav { position: static; flex-direction: row; flex-wrap: wrap; } .st-nav__grp { display: none; } }'
  ].join('\n');
  document.head.appendChild(css);

  var IC = {
    users: '<svg class="cq-ic" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="7.5" cy="7" r="3" stroke="currentColor" stroke-width="1.5"/><path d="M2.5 16.5c.6-2.6 2.6-4.1 5-4.1s4.4 1.5 5 4.1M13.4 4.3a3 3 0 0 1 0 5.4M15.2 12.8c1.2.6 2 1.8 2.3 3.7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    sharing: '<svg class="cq-ic" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="5" cy="10" r="2.2" stroke="currentColor" stroke-width="1.5"/><circle cx="15" cy="4.8" r="2.2" stroke="currentColor" stroke-width="1.5"/><circle cx="15" cy="15.2" r="2.2" stroke="currentColor" stroke-width="1.5"/><path d="m7 9 6-3.2M7 11l6 3.2" stroke="currentColor" stroke-width="1.5"/></svg>',
    plus: '<svg class="cq-ic" width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 4.5v11M4.5 10h11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    del: '<svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3.5 5.5h13M8 5.5V4c0-.6.4-1 1-1h2c.6 0 1 .4 1 1v1.5M5.2 5.5l.7 10.1c.1.8.7 1.4 1.5 1.4h5.2c.8 0 1.4-.6 1.5-1.4l.7-10.1M8.4 8.8v5M11.6 8.8v5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    close: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5.5 5.5 9 9m0-9-9 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    gear: '<svg class="cq-ic" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M13.25 4.18c.23.13.42.32.55.55.13.23.2.49.2.75v4.86c0 .54-.3 1.04-.77 1.3l-4.5 2.84a1.5 1.5 0 0 1-1.46 0l-4.5-2.84A1.5 1.5 0 0 1 2 10.33V5.48c0-.54.3-1.04.77-1.3l4.5-2.65a1.54 1.54 0 0 1 1.5 0l4.5 2.65h-.02Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 8a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    down: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  var CATS = [['users', 'Users'], ['sharing', 'Resource sharing']];

  var rootEl = document.createElement('div');
  rootEl.className = 'st-wrap';
  rootEl.innerHTML =
    '<nav class="st-nav" id="stNav" aria-label="Settings sections"></nav>' +
    '<div>' +
      '<section class="st-pane" id="st-users" role="region" aria-label="Users">' +
        '<div class="st-head"><div class="st-head__t"><span class="cq-subhead2-med">Users</span>' +
          '<span class="cq-body2-reg">Who is in ' + WS + ', and what each of them can do here.</span></div></div>' +
        '<section class="ac-card">' +
          '<div class="ac-card__head"><span class="cq-body1-med">Members</span>' +
            '<span class="st-members__sub"><span class="ac-card__sub cq-caption-reg" id="stTeamNote"></span>' +
            '<button class="cq-btn cq-btn--sm cq-btn--primary" type="button" id="stAddMember">' + IC.plus + 'Add member</button></span></div>' +
          '<div class="cq-table st-team" role="table" aria-label="Workspace members">' +
            '<div class="cq-thead" role="row"><div class="cq-cell cq-caption-reg">Member</div><div class="cq-cell cq-caption-reg">Role</div>' +
              '<div class="cq-cell cq-caption-reg">Last active</div><div class="cq-cell cq-caption-reg"></div></div>' +
            '<div id="stTeamRows"></div>' +
          '</div>' +
        '</section>' +
      '</section>' +
      '<section class="st-pane" id="st-sharing" role="region" aria-label="Resource sharing" hidden>' +
        '<div class="st-head"><div class="st-head__t"><span class="cq-subhead2-med">Resource sharing</span>' +
          '<span class="cq-body2-reg">Requests to share from ' + WS + ' or add to it that wait on a workspace admin.</span></div>' +
          '<button class="cq-btn cq-btn--sm cq-btn--tonal" type="button" data-st-settings>' + IC.gear + 'Sharing settings</button></div>' +
        '<div id="stQueue"></div>' +
      '</section>' +
    '</div>';
  content.appendChild(rootEl);

  var scrim = document.createElement('div');
  scrim.className = 'cq-scrim'; scrim.id = 'stInvite';
  scrim.setAttribute('role', 'dialog'); scrim.setAttribute('aria-modal', 'true'); scrim.setAttribute('aria-labelledby', 'stInvTitle');
  scrim.innerHTML = '<div class="cq-modal st-modal">' +
    '<div class="cq-modal__head"><span class="cq-body1-med" id="stInvTitle">Add member</span>' +
      '<button class="cq-icon-btn" type="button" data-st-close aria-label="Close">' + IC.close + '</button></div>' +
    '<div class="st-modal__b">' +
      '<label class="cq-field"><span class="cq-field__label cq-body2-reg">Email</span>' +
        '<span class="st-in"><input id="stInvEmail" type="email" placeholder="name@fractal.ai" autocomplete="off" /></span>' +
        '<span class="st-help cq-caption-reg" id="stInvNote">They get an email with a link to join ' + WS + '.</span></label>' +
      '<label class="cq-field"><span class="cq-field__label cq-body2-reg">Role in this workspace</span>' +
        '<span class="st-in"><select id="stInvRole"><option>Admin</option><option>Editor</option><option selected>Member</option><option>Viewer</option></select>' + IC.down + '</span></label>' +
    '</div>' +
    '<div class="cq-modal__foot"><button class="cq-btn cq-btn--ghost" type="button" data-st-close>Cancel</button>' +
      '<button class="cq-btn cq-btn--primary" type="button" id="stInvSend">Send invitation</button></div>' +
  '</div>';
  document.body.appendChild(scrim);

  /* ── Category list ── */
  var cat = 'users';
  function paintNav() {
    $('stNav').innerHTML = '<span class="st-nav__grp cq-caption-med">Settings</span>' + CATS.map(function (c) {
      return '<button type="button" data-cat="' + c[0] + '" class="cq-body2-reg' + (c[0] === cat ? ' is-on' : '') + '" aria-current="' + (c[0] === cat) + '">' +
        IC[c[0]] + '<span class="lbl">' + c[1] + '</span>' + (c[0] === 'users' ? '<span class="n cq-caption-reg">' + TEAM.length + '</span>' : pending() ? '<span class="n is-alert cq-caption-med">' + pending() + '</span>' : '') + '</button>';
    }).join('');
  }
  function showCat(id) {
    cat = CATS.some(function (c) { return c[0] === id; }) ? id : 'users';
    CATS.forEach(function (c) { $('st-' + c[0]).hidden = c[0] !== cat; });
    paintNav();
    content.scrollTop = 0;
    if (cat === 'sharing') queue.paint(); else queue.close();
  }

  /* ── Members ── */
  var TONE = { Admin: 'orange', Editor: 'indigo', Member: 'blue', Viewer: 'grey' };
  var HUES = ['#7c5cff', '#2f7bff', '#e8632b', '#159f7a', '#0aa2c0', '#d6336c', '#8b5cf6'];
  var TEAM = [
    ['Savio Govindu', 'Admin', 'Now', true],
    ['Priya Nair', 'Admin', 'Today'],
    ['Marcus Diaz', 'Editor', 'Yesterday'],
    ['Arjun Mehta', 'Editor', '3 days ago'],
    ['Nina Foster', 'Member', 'Last week'],
    ['Sofia Patel', 'Member', '2 weeks ago'],
    ['Hana Sato', 'Viewer', 'Never']
  ].map(function (m, i) {
    return { name: m[0], email: m[0].toLowerCase().replace(' ', '.') + '@fractal.ai', role: m[1], active: m[2], hue: HUES[i % HUES.length], you: !!m[3] };
  });
  function paintTeam() {
    $('stTeamRows').innerHTML = TEAM.map(function (m, i) {
      return '<div class="cq-row" role="row">' +
        '<div class="cq-cell"><div class="st-who"><span class="st-who__av" style="background:' + m.hue + '">' + E(m.name[0]) + '</span>' +
          '<div class="st-who__t"><span class="cq-body2-med cq-truncate">' + E(m.name) + (m.you ? ' (you)' : '') + '</span>' +
          '<span class="cq-caption-reg cq-truncate">' + E(m.email) + '</span></div></div></div>' +
        '<div class="cq-cell"><span class="cq-badge cq-caption-med" data-tone="' + TONE[m.role] + '">' + m.role + '</span></div>' +
        '<div class="cq-cell"><span class="cq-body2-reg">' + E(m.active) + '</span></div>' +
        '<div class="cq-cell">' + (m.you ? '' : '<button class="cq-icon-btn cq-icon-btn--sm" type="button" data-rm="' + i + '" title="Remove ' + E(m.name) + '" aria-label="Remove ' + E(m.name) + '">' + IC.del + '</button>') + '</div>' +
      '</div>';
    }).join('');
    var admins = TEAM.filter(function (m) { return m.role === 'Admin'; }).length;
    $('stTeamNote').textContent = TEAM.length + ' members · ' + admins + ' admin' + (admins === 1 ? '' : 's');
    paintNav();
  }

  var tt = null;
  function toast(msg) {
    var el = $('stToast');
    if (!el) { el = document.createElement('div'); el.id = 'stToast'; el.className = 'st-toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg; el.classList.add('is-on');
    clearTimeout(tt); tt = setTimeout(function () { el.classList.remove('is-on'); }, 2200);
  }
  function openInvite() {
    $('stInvEmail').value = ''; $('stInvRole').value = 'Member';
    $('stInvEmail').parentNode.classList.remove('is-invalid');
    $('stInvNote').textContent = 'They get an email with a link to join ' + WS + '.'; $('stInvNote').classList.remove('is-err');
    scrim.classList.add('is-open'); setTimeout(function () { $('stInvEmail').focus(); }, 30);
  }
  function closeInvite() { scrim.classList.remove('is-open'); }
  function sendInvite() {
    var v = $('stInvEmail').value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) {
      $('stInvEmail').parentNode.classList.add('is-invalid');
      $('stInvNote').textContent = 'Enter a working email address.'; $('stInvNote').classList.add('is-err');
      $('stInvEmail').focus(); return;
    }
    var nm = v.split('@')[0].split(/[._-]/).filter(Boolean).map(function (w) { return w[0].toUpperCase() + w.slice(1); }).join(' ') || v;
    TEAM.push({ name: nm, email: v, role: $('stInvRole').value, active: 'Invited', hue: HUES[TEAM.length % HUES.length], you: false });
    paintTeam(); closeInvite(); toast('Invitation sent to ' + v);
  }

  /* ── Resource sharing: the workspace admin's request queue, with the
     sharing policy one click away in a side sheet ── */
  function pending() { return CR.pendingFor ? CR.pendingFor('ws').length : 0; }
  var now = Date.now(), H = 3600000;
  CR.addSamples([
    { ref: 'smp:expense', kind: 'agent', flow: 'add', name: 'Expense Policy Checker', desc: 'Checks expense claims against policy and explains anything it holds back.',
      publisher: 'Sofia Patel', requester: 'Nina Foster', workspace: 'Finance', requestedAt: now - 2 * H, model: 'GPT-4.1', shared: ['SharePoint'],
      approvals: { xadm: { by: 'Hitesh Vijay', at: now - 1.5 * H } } },
    { ref: 'smp:close', kind: 'automation', flow: 'publish', name: 'Month-end Close Checklist', desc: 'Runs the month-end close checklist and chases owners for anything still open.',
      requester: 'Marcus Diaz', workspace: 'Finance', requestedAt: now - 30 * 60000, industry: 'Banking & Financial Services', func: 'Finance', sharedSummary: '24 of 30 details shared · keys and links kept private' }
  ]);
  var queue = CR.mountQueue($('stQueue'), 'ws');
  var lastN = -1;
  function count() { var n = pending(); if (n !== lastN) { lastN = n; paintNav(); } }
  if (CR.onChange) CR.onChange(function () { count(); if (cat === 'sharing') queue.paint(); });

  var panel = null;
  function openSettings() {
    var el = $('stSet');
    if (!el) { el = document.createElement('div'); el.id = 'stSet'; el.className = 'ad-set'; document.body.appendChild(el); }
    el.innerHTML = '<div class="ad-set__scrim" data-st-set-close></div><aside class="ad-set__sheet" role="dialog" aria-label="Sharing settings">' +
      '<div class="ad-set__h"><h2>' + WS + ' sharing settings</h2><button type="button" class="ad-set__x" data-st-set-close aria-label="Close">' + IC.close + '</button></div>' +
      '<div class="ad-set__b"><div id="stSharing"></div></div>' +
      '<div class="ad-set__f"><button type="button" class="sps-link" data-st-reset>Reset to defaults</button><p>Changes save as you go.</p></div></aside>';
    panel = CR.sharingPanel($('stSharing'), { ws: WS });
    requestAnimationFrame(function () { el.classList.add('is-open'); });
  }
  function closeSettings() { var el = $('stSet'); panel = null; if (el) { el.classList.remove('is-open'); setTimeout(function () { if (!panel) el.remove(); }, 200); } }

  document.addEventListener('click', function (e) {
    var t = e.target, b;
    if ((b = t.closest('[data-cat]'))) return showCat(b.getAttribute('data-cat'));
    if ((b = t.closest('[data-rm]'))) {
      var m = TEAM.splice(+b.getAttribute('data-rm'), 1)[0];
      paintTeam(); return toast(m.name + ' removed from ' + WS);
    }
    if (t.closest('#stAddMember')) return openInvite();
    if (t.closest('#stInvSend')) return sendInvite();
    if (t.closest('[data-st-close]') || t === scrim) return closeInvite();
    if (t.closest('[data-st-settings]')) return openSettings();
    if (t.closest('[data-st-set-close]')) return closeSettings();
    if (t.closest('[data-st-reset]') && panel) { panel.reset(); return toast('Sharing settings are back to the defaults'); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target && e.target.id === 'stInvEmail') { e.preventDefault(); return sendInvite(); }
    if (e.key !== 'Escape') return;
    if (scrim.classList.contains('is-open')) return closeInvite();
    if (panel) { if (!panel.escape()) closeSettings(); }
  });
  /* The profile menu can open a given pane. */
  window.addEventListener('message', function (e) {
    var f = e.data && e.data.cqFocus;
    if (typeof f === 'string' && f.indexOf('settings:') === 0) showCat(f.slice(9));
    if (typeof f === 'string' && f.indexOf('mkapp:') === 0) { showCat('sharing'); var ref = f.slice(6); if (ref) setTimeout(function () { queue.open(ref); }, 50); }
  });

  paintTeam();
  showCat('users');
})();
