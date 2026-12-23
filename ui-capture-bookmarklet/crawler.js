// UI Capture: auto-explorer.
// Walks a module of a single-page app inside the user's own logged-in tab, clicking tabs,
// menus, rows and links, and captures every new state (pages, dialogs, drawers, menus,
// tab panels) into one ZIP with a shared assets/ folder and an index.html.
//
// Safety: destructive-looking controls are never clicked; in read-only mode data-changing
// requests (PUT/PATCH/DELETE, and POST other than search/query/GraphQL queries) are blocked
// and confirm() dialogs are answered "No". Runs in the page's main world (bookmarklet/console).
(function () {
  if (window.__uiCrawl) return;

  const UI_ATTR = 'data-uic-ui';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const cap = () => window.__uiCapture;

  const DEFAULT_SKIP = [
    'delete', 'remove', 'archive', 'discard', 'reject', 'approve', 'decline', 'revoke', 'terminate', 'deactivate',
    'disable', 'enable', 'submit', 'save', 'publish', 'unpublish', 'deploy', 'send', 'confirm', 'apply', 'execute', 'run', 'rerun',
    'retry', 'trigger', 'start', 'stop', 'sync', 'import', 'upload', 'download', 'export', 'logout', 'log out', 'sign out',
    'signout', 'reset', 'purge', 'clear', 'yes', 'ok', 'accept', 'assign', 'unassign', 'escalate', 'close case', 'mark as',
  ].join(', ');

  const cfgDefaults = () => ({
    scope: location.origin + location.pathname.replace(/\/$/, ''),
    maxStates: 150,
    perGroup: 2,            // items opened per table/list/card group, instances per detail-page type
    maxRouteDepth: 6,
    maxActionsPerRoute: 80,
    readOnly: true,
    postAllow: 'search|query|list|filter|fetch|find|lookup|graphql|count|aggregate',
    skipWords: DEFAULT_SKIP,
    settleMs: 700,
    maxWaitMs: 10000,
  });

  // ───────────────────────── state ─────────────────────────
  const S = {
    running: false, paused: false, stopped: false, done: false,
    cfg: null, skipRe: null,
    states: [], files: [], fps: new Set(), tried: new Set(), triedGlobal: new Set(), groupTries: new Map(),
    visitedUrls: new Set(), tplCount: new Map(), actions: 0,
    notFollowed: new Map(), skippedUnsafe: new Map(), blocked: [], log: [],
    startUrl: '', startedAt: 0, zipBlob: null, zipName: '',
  };

  function log(msg) {
    S.log.push(`${new Date().toLocaleTimeString()}  ${msg}`);
    if (S.log.length > 400) S.log.shift();
    ui.render();
  }

  // ───────────────────────── safety guards ─────────────────────────
  const orig = {};
  const net = { pending: 0 };

  function writeAllowed(method, url, body) {
    method = String(method || 'GET').toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
    if (!S.cfg.readOnly) return true;
    if (method !== 'POST') return false;
    const b = typeof body === 'string' ? body : '';
    if (/\bmutation\b/.test(b)) return false;
    if (/"query"\s*:\s*"\s*(query\b|\{)/.test(b)) return true; // GraphQL read query
    try { return new RegExp(S.cfg.postAllow, 'i').test(new URL(url, location.href).pathname); } catch { return false; }
  }

  function noteBlocked(method, url) {
    const line = `${String(method).toUpperCase()} ${url}`;
    S.blocked.push(line);
    log(`Blocked request: ${line}`);
  }

  function installGuards() {
    orig.fetch = window.fetch;
    window.fetch = function (input, init) {
      const method = (init && init.method) || (input && typeof input === 'object' && input.method) || 'GET';
      const url = typeof input === 'string' ? input : (input && input.url) || String(input);
      if (!writeAllowed(method, url, init && init.body)) {
        noteBlocked(method, url);
        return Promise.reject(new TypeError('Blocked by UI Capture explorer (read-only mode)'));
      }
      net.pending++;
      return orig.fetch.apply(this, arguments).finally(() => { net.pending--; });
    };
    const XP = XMLHttpRequest.prototype;
    orig.open = XP.open; orig.send = XP.send;
    XP.open = function (m, u) { this.__uic = { m, u }; return orig.open.apply(this, arguments); };
    XP.send = function (body) {
      const i = this.__uic || {};
      if (!writeAllowed(i.m, i.u, body)) {
        noteBlocked(i.m, i.u);
        setTimeout(() => { try { this.dispatchEvent(new ProgressEvent('error')); this.dispatchEvent(new ProgressEvent('loadend')); } catch { /* ignore */ } });
        return undefined;
      }
      net.pending++;
      this.addEventListener('loadend', () => { net.pending--; }, { once: true });
      return orig.send.apply(this, arguments);
    };
    orig.confirm = window.confirm; orig.alert = window.alert; orig.prompt = window.prompt; orig.open_ = window.open;
    window.confirm = (m) => { log(`confirm() answered "No": ${String(m).slice(0, 80)}`); return false; };
    window.alert = (m) => { log(`alert(): ${String(m).slice(0, 80)}`); };
    window.prompt = () => null;
    window.open = (u) => { if (u) S.notFollowed.set(String(new URL(u, location.href)), 'opens a new window'); return null; };
    orig.submit = HTMLFormElement.prototype.submit;
    orig.requestSubmit = HTMLFormElement.prototype.requestSubmit;
    HTMLFormElement.prototype.submit = function () { log('form.submit() blocked'); };
    HTMLFormElement.prototype.requestSubmit = function () { log('form.requestSubmit() blocked'); };
    addEventListener('submit', onSubmitGuard, false);
    addEventListener('click', onClickGuard, false);
    addEventListener('beforeunload', onUnloadGuard);
  }

  function removeGuards() {
    if (!orig.fetch) return;
    window.fetch = orig.fetch;
    XMLHttpRequest.prototype.open = orig.open; XMLHttpRequest.prototype.send = orig.send;
    window.confirm = orig.confirm; window.alert = orig.alert; window.prompt = orig.prompt; window.open = orig.open_;
    HTMLFormElement.prototype.submit = orig.submit; HTMLFormElement.prototype.requestSubmit = orig.requestSubmit;
    removeEventListener('submit', onSubmitGuard, false);
    removeEventListener('click', onClickGuard, false);
    removeEventListener('beforeunload', onUnloadGuard);
    orig.fetch = null;
  }

  // A native form submission would reload the page and end the run.
  function onSubmitGuard(e) { if (S.running && !e.defaultPrevented) e.preventDefault(); }
  // Links the app's router did not handle would load a new document: record instead of following.
  function onClickGuard(e) {
    if (!S.running || e.defaultPrevented) return;
    const a = e.composedPath().find((n) => n.tagName === 'A' && n.href);
    if (!a) return;
    e.preventDefault();
    S.notFollowed.set(a.href, 'full page load (outside the single-page app)');
  }
  function onUnloadGuard(e) { if (S.running) { e.preventDefault(); e.returnValue = ''; } }

  // ───────────────────────── page helpers ─────────────────────────
  function isId(s) {
    if (!s) return false;
    return /^\d+$/.test(s) || /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(s) || /^[0-9a-f]{12,}$/i.test(s) ||
      (s.length >= 8 && /\d/.test(s) && /^[\w-]+$/.test(s));
  }

  function template(href) {
    try {
      const u = new URL(href, location.href);
      const norm = (p) => p.split('/').map((s) => (isId(decodeURIComponent(s)) ? ':id' : s)).join('/');
      const q = Array.from(u.searchParams.keys()).sort().map((k) => {
        const v = u.searchParams.get(k);
        return `${k}=${isId(v) ? ':id' : v}`;
      }).join('&');
      const hash = u.hash.startsWith('#/') ? norm(u.hash) : '';
      return u.origin + norm(u.pathname).replace(/\/$/, '') + (q ? `?${q}` : '') + hash;
    } catch { return href; }
  }

  const normUrl = (href) => { try { const u = new URL(href, location.href); if (!u.hash.startsWith('#/')) u.hash = ''; return u.href.replace(/\/$/, ''); } catch { return href; } };
  const inScope = (href) => normUrl(href).startsWith(S.cfg.scope.replace(/\/$/, ''));

  function visible(el) {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05;
  }

  function labelOf(el) {
    const own = (el.getAttribute('aria-label') || el.getAttribute('title') || '').trim();
    const text = (el.innerText || el.value || '').trim().replace(/\s+/g, ' ');
    let label = own || text;
    if (!label) {
      const icon = el.querySelector('svg, i, img, [data-icon]');
      const hint = icon && (icon.getAttribute('data-icon') || icon.getAttribute('aria-label') || icon.getAttribute('alt') ||
        (typeof icon.className === 'string' ? icon.className : (icon.className && icon.className.baseVal) || ''));
      label = hint ? `[icon ${String(hint).trim().split(/\s+/).slice(0, 2).join(' ')}]` : `[${el.tagName.toLowerCase()}]`;
    }
    return { label: label.slice(0, 80), own };
  }

  const OVERLAY_SEL = [
    '[role=dialog]', '[role=alertdialog]', '[aria-modal="true"]', 'dialog[open]', '[role=menu]', '[role=listbox]',
    '.modal.show', '.modal.in', '.dropdown-menu.show', '.MuiPopover-root', '.MuiDialog-root', '.MuiDrawer-modal', '.ant-modal-wrap',
    '.ant-drawer-open', '.ant-dropdown:not(.ant-dropdown-hidden)', '.ant-popover:not(.ant-popover-hidden)',
    '[data-radix-popper-content-wrapper]', '.cdk-overlay-pane', '.p-dialog', '.chakra-modal__content-container', '.offcanvas.show',
  ].join(',');
  const MENU_SEL = '[role=menu],[role=listbox],.dropdown-menu,.ant-dropdown,[data-radix-popper-content-wrapper]';

  function overlaysNow() {
    const found = new Set(Array.from(document.querySelectorAll(OVERLAY_SEL)).filter((el) =>
      !el.matches('button,a,[role=button],[role=tab],[role=combobox]') && visible(el)));
    // Portals without ARIA roles: new visible fixed/absolute children of <body>.
    for (const el of Array.from(document.body.children)) {
      if (el.hasAttribute(UI_ATTR) || /^(SCRIPT|STYLE|LINK|NOSCRIPT|TEMPLATE)$/.test(el.tagName)) continue;
      const pos = getComputedStyle(el).position;
      if ((pos === 'fixed' || pos === 'absolute') && visible(el) && el.querySelector('a,button,[role=button],input,[role=menuitem]')) found.add(el);
    }
    // Keep outermost only.
    return Array.from(found).filter((el) => !Array.from(found).some((o) => o !== el && o.contains(el)));
  }

  const isMenu = (ov) => ov.matches(MENU_SEL) || (!ov.querySelector('[role=dialog],[aria-modal="true"]') && !!ov.querySelector('[role=menuitem],[role=option]'));

  const CLICKABLE = 'a[href],button,[role=button],[role=tab],[role=menuitem],[role=menuitemradio],[role=link],[role=treeitem],summary,' +
    '[aria-haspopup]:not([aria-haspopup=false]),[aria-expanded],input[type=button],[data-toggle],[data-bs-toggle],[onclick]';
  const GLOBAL_SEL = 'header,nav,aside,[role=banner],[role=navigation],[role=complementary]';
  const REPEAT_ITEM = 'tr,[role=row],li,[role=listitem],[role=article],article';
  const NO_REPEAT_IN = 'nav,[role=navigation],[role=tablist],[role=menu],[role=menubar],[role=tree],ol.breadcrumb';
  const PAGINATION = '[aria-label*=pagination i],.pagination,.MuiPagination-root,.ant-pagination,[class*=pagination i],[class*=pager i]';

  function unsafeReason(el, label, own) {
    const text = label.length > 40 ? own : label;
    if (text && S.skipRe.test(text)) return 'label';
    const attrs = [el.id, typeof el.className === 'string' ? el.className : '', el.getAttribute('data-testid'), el.getAttribute('data-test'),
      el.getAttribute('data-action'), el.getAttribute('name')].join(' ');
    if (/delete|remove|destroy|danger|destructive|logout|log-out|signout|sign-out|trash|approve|reject|submit/i.test(attrs)) return 'attribute';
    if (el.querySelector && el.querySelector('[data-icon*=trash i],[class*=trash i],[class*=delete i],[data-testid*=delete i]')) return 'icon';
    // Only controls that would really submit a form (a bare <button> reports type "submit" even outside forms).
    if (el.form && (el.type === 'submit' || el.type === 'image')) return 'submit button';
    if (el.matches('[download],a[href^="mailto:"],a[href^="tel:"],a[href^="javascript:"]')) return 'download/mail';
    return null;
  }

  function candidates(region, routeKey) {
    const set = new Set(region.querySelectorAll(CLICKABLE));
    for (const el of region.querySelectorAll('div,span,li,td,tr,img,svg,i,h1,h2,h3,h4,h5,h6,p')) {
      if (set.has(el) || el.closest(CLICKABLE)) continue;
      if (getComputedStyle(el).cursor !== 'pointer') continue;
      if (el.parentElement && getComputedStyle(el.parentElement).cursor === 'pointer') continue;
      set.add(el);
    }
    const raw = [];
    for (const el of set) {
      if (el.closest(`[${UI_ATTR}]`) || !visible(el)) continue;
      if (el.disabled || el.getAttribute('aria-disabled') === 'true' || el.closest('fieldset[disabled],[aria-disabled="true"]')) continue;
      if (el.matches('input:not([type=button]),select,textarea,[contenteditable=""],[contenteditable=true],[role=switch],[role=checkbox],[role=radio],[role=slider],[role=option]')) continue;
      if (el.matches('[aria-selected="true"][role=tab]')) continue;
      const { label, own } = labelOf(el);
      const why = unsafeReason(el, label, own);
      if (why) { S.skippedUnsafe.set(label, why); continue; }
      if (el.tagName === 'A') {
        const href = el.href;
        if (!/^https?:/i.test(href)) continue;
        if (normUrl(href) === normUrl(location.href)) continue;
        if (!inScope(href)) { S.notFollowed.set(href, 'outside the scope'); continue; }
        if (el.target && el.target !== '_self') { S.notFollowed.set(href, 'opens in a new tab'); continue; }
        if (S.visitedUrls.has(normUrl(href)) || (S.tplCount.get(template(href)) || 0) >= S.cfg.perGroup) continue;
      }
      const role = el.getAttribute('role') || '';
      // App chrome (top bar, sidebar) is explored once for the whole run, not on every page.
      const hasMain = !!document.querySelector('main,[role=main]');
      const global = region === document.body && !el.closest('main,[role=main]') && (hasMain || !!el.closest(GLOBAL_SEL));
      const pag = el.closest(PAGINATION);
      const item = !pag && el.closest(REPEAT_ITEM);
      const repeated = !!item && !item.closest(NO_REPEAT_IN) && item.parentElement &&
        Array.from(item.parentElement.children).filter((c) => c.tagName === item.tagName).length >= 3;
      let base;
      if (pag) base = 'pagination';
      else if (repeated) base = `row|${el.tagName}|${role}|${own}`;
      else base = `${el.tagName}|${role}|${label}`;
      raw.push({ el, label, base, global, group: pag || repeated ? base : null });
    }
    // Same base key on 3+ elements = repeated structure (cards, "View" buttons): cap like rows.
    const counts = new Map();
    raw.forEach((c) => counts.set(c.base, (counts.get(c.base) || 0) + 1));
    const seen = new Map();
    const out = [];
    for (const c of raw) {
      const i = seen.get(c.base) || 0;
      seen.set(c.base, i + 1);
      if (!c.group && counts.get(c.base) >= 3) c.group = c.base;
      c.key = `${c.global ? 'global' : routeKey}|${c.base}#${i}`;
      const triedSet = c.global ? S.triedGlobal : S.tried;
      if (triedSet.has(c.key)) continue;
      if (c.group && (S.groupTries.get(`${routeKey}|${c.group}`) || 0) >= S.cfg.perGroup) continue;
      out.push(c);
    }
    return out;
  }

  function markTried(c, routeKey) {
    (c.global ? S.triedGlobal : S.tried).add(c.key);
    if (c.group) { const k = `${routeKey}|${c.group}`; S.groupTries.set(k, (S.groupTries.get(k) || 0) + 1); }
  }

  async function settle(extra = 0) {
    const t0 = Date.now();
    let last = Date.now();
    const mo = new MutationObserver(() => { last = Date.now(); });
    mo.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
    await sleep(150 + extra);
    while (Date.now() - t0 < S.cfg.maxWaitMs) {
      const quiet = Date.now() - last >= S.cfg.settleMs;
      const busy = net.pending > 0 && Date.now() - t0 < 5000;
      const loading = !!document.querySelector('[aria-busy="true"],[role=progressbar]:not([aria-valuenow]),.spinner,.loading,.MuiCircularProgress-root,.ant-spin-spinning') && Date.now() - t0 < 6000;
      if (quiet && !busy && !loading) break;
      await sleep(100);
    }
    mo.disconnect();
  }

  function clickLike(el) {
    el.scrollIntoView({ block: 'center', inline: 'center' });
    const r = el.getBoundingClientRect();
    const base = { bubbles: true, cancelable: true, composed: true, view: window, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0 };
    const pointer = { ...base, pointerId: 1, pointerType: 'mouse', isPrimary: true };
    el.dispatchEvent(new PointerEvent('pointerover', pointer));
    el.dispatchEvent(new MouseEvent('mouseover', base));
    el.dispatchEvent(new PointerEvent('pointerdown', { ...pointer, buttons: 1 }));
    el.dispatchEvent(new MouseEvent('mousedown', { ...base, buttons: 1 }));
    if (typeof el.focus === 'function') el.focus({ preventScroll: true });
    el.dispatchEvent(new PointerEvent('pointerup', pointer));
    el.dispatchEvent(new MouseEvent('mouseup', base));
    el.dispatchEvent(new MouseEvent('click', base));
  }

  function pressEscape() {
    const t = document.activeElement && document.activeElement !== document.body ? document.activeElement : document.body;
    for (const type of ['keydown', 'keyup']) {
      t.dispatchEvent(new KeyboardEvent(type, { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true, cancelable: true, composed: true }));
    }
  }

  function fingerprint(kind) {
    const text = (document.body.innerText || '').replace(/\d+/g, '#').replace(/\s+/g, ' ');
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    // Content-based: the same screen reached a different way is not captured twice.
    return `${template(location.href)}|${(h >>> 0).toString(36)}|${text.length}`;
  }

  async function waitUrlChange(from, ms) {
    const t0 = Date.now();
    while (location.href === from && Date.now() - t0 < ms) await sleep(50);
  }

  async function returnTo(url, usedPush) {
    if (location.href === url) return true;
    if (usedPush) {
      for (let i = 0; i < 2 && location.href !== url; i++) {
        const from = location.href;
        history.back();
        await waitUrlChange(from, 2000);
        await settle();
      }
    }
    if (location.href !== url) {
      history.pushState(history.state, '', url);
      dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
      await settle();
    }
    if (location.href !== url) log(`Could not return to ${url}`);
    return location.href === url;
  }

  async function closeOverlay(ov, url, wasPush) {
    const gone = () => !ov.isConnected || !visible(ov);
    pressEscape(); await settle(-50);
    if (gone()) return true;
    const btn = Array.from(ov.querySelectorAll('button,[role=button],a,[aria-label]')).find((b) => {
      const l = `${b.getAttribute('aria-label') || ''} ${b.innerText || ''} ${typeof b.className === 'string' ? b.className : ''} ${b.getAttribute('data-dismiss') || ''} ${b.getAttribute('data-bs-dismiss') || ''}`.trim();
      return /^(×|✕|✖|x)$/i.test((b.innerText || '').trim()) || /\b(close|cancel|dismiss|not now|no thanks|modal)\b/i.test(l) || /btn-close|close/i.test(l);
    });
    if (btn && visible(btn)) { clickLike(btn); await settle(-50); if (gone()) return true; }
    const corner = document.elementFromPoint(3, 3);
    // Click outside only when that spot is a full-screen backdrop, never ordinary page content.
    const cr = corner && corner.getBoundingClientRect();
    const isBackdrop = cr && cr.width >= innerWidth * 0.9 && cr.height >= innerHeight * 0.9 && /fixed|absolute/.test(getComputedStyle(corner).position);
    if (isBackdrop && !ov.contains(corner) && !corner.closest(`[${UI_ATTR}]`)) { clickLike(corner); await settle(-50); if (gone()) return true; }
    if (location.href !== url) { await returnTo(url, wasPush); if (gone()) return true; }
    log('A dialog could not be closed; skipping the rest of this page.');
    return false;
  }

  // ───────────────────────── capture & storage ─────────────────────────
  const store = {
    map: new Map(), files: new Map(), bytes: 0, n: 0,
    put(url) {
      if (!this.map.has(url)) {
        this.map.set(url, (async () => {
          try {
            const r = await (orig.fetch || window.fetch).call(window, url, { credentials: 'include' });
            if (!r.ok) return null;
            const buf = new Uint8Array(await r.arrayBuffer());
            if (buf.length > 15 * 1024 * 1024) return null;
            const type = (r.headers.get('content-type') || '').split(';')[0];
            const m = (new URL(url, location.href).pathname.match(/\.([a-z0-9]{2,5})$/i) || [])[1];
            const ext = m || ({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/svg+xml': 'svg', 'image/gif': 'gif', 'image/webp': 'webp',
              'font/woff2': 'woff2', 'font/woff': 'woff', 'text/css': 'css' }[type] || 'bin');
            const path = `assets/${String(++this.n).padStart(4, '0')}.${ext.toLowerCase()}`;
            this.files.set(path, buf);
            this.bytes += buf.length;
            return path;
          } catch { return null; }
        })());
      }
      return this.map.get(url);
    },
  };
  const cssFiles = new Map(); // hash -> { path, text }

  async function externalizeCss(html) {
    const m = html.match(/<style id="uic-styles">\n?([\s\S]*?)<\/style>/);
    if (!m) return html;
    // The stylesheet itself lives in assets/, so its asset URLs are relative to that folder.
    const css = m[1].replace(/<\\\/style/gi, '</style').replace(/url\("assets\//g, 'url("');
    let h = 2166136261;
    for (let i = 0; i < css.length; i++) { h ^= css.charCodeAt(i); h = Math.imul(h, 16777619); }
    const key = `${(h >>> 0).toString(16)}-${css.length.toString(16)}`;
    if (!cssFiles.has(key)) cssFiles.set(key, { path: `assets/styles-${key}.css`, text: css });
    return html.replace(m[0], () => `<link rel="stylesheet" href="${cssFiles.get(key).path}">`);
  }

  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

  async function captureState(kind, path, overlay) {
    if (S.states.length >= S.cfg.maxStates) { S.stopped = true; log(`Reached the limit of ${S.cfg.maxStates} states.`); return; }
    const fp = fingerprint(kind);
    if (S.fps.has(fp)) return;
    S.fps.add(fp);
    const n = S.states.length + 1;
    const u = new URL(location.href);
    const where = slug(u.pathname.split('/').filter(Boolean).slice(-2).join('-') || 'home');
    const what = path.length ? slug(path[path.length - 1]) : '';
    const name = `${String(n).padStart(3, '0')}_${where}${what ? `__${what}` : ''}${kind !== 'page' ? `__${kind}` : ''}`;
    const opts = { embedAssets: true, includeShadow: true, assetStore: store };
    const page = await cap().capturePage(opts);
    const entry = { n, kind, url: location.href, template: template(location.href), title: document.title, path: [...path], file: `${name}.html` };
    S.files.push({ name: entry.file, html: await externalizeCss(page.html) });
    if (overlay && kind !== 'page') {
      const target = overlay.matches('[role=dialog],[role=alertdialog],[role=menu],[role=listbox]') ? overlay
        : overlay.querySelector('[role=dialog],[role=alertdialog],[role=menu],[role=listbox]') || overlay;
      if (target.getRootNode() === document && document.body.contains(target)) {
        try {
          const mod = await cap().captureModule(target, { ...opts, moduleMode: 'editable' });
          entry.moduleFile = `${name}__module.html`;
          S.files.push({ name: entry.moduleFile, html: await externalizeCss(mod.html) });
        } catch (e) { log(`Module capture failed: ${e.message}`); }
      }
    }
    S.states.push(entry);
    log(`Captured #${n} ${kind}: ${path.join(' › ') || u.pathname}`);
  }

  // ───────────────────────── exploration ─────────────────────────
  async function checkpoint() {
    while (S.paused && !S.stopped) await sleep(200);
    return !S.stopped;
  }

  // Click one control and deal with whatever it opened. Returns false when the page
  // could not be restored and the caller should stop exploring it.
  async function act(c, ctx) {
    const { url, routeKey, path, depth, inOverlay } = ctx;
    S.actions++;
    ui.status(`Clicking “${c.label}”`);
    const before = { url: location.href, len: history.length, overlays: overlaysNow(), fp: fingerprint('state') };
    try { clickLike(c.el); } catch { return true; }
    await settle();
    const here = [...path, c.label];

    if (location.href !== before.url) {
      const pushed = history.length > before.len;
      const now = location.href;
      if (!inScope(now)) S.notFollowed.set(now, 'outside the scope');
      else if (S.visitedUrls.has(normUrl(now)) || (S.tplCount.get(template(now)) || 0) >= S.cfg.perGroup || depth >= S.cfg.maxRouteDepth) {
        if (c.group) S.groupTries.set(`${routeKey}|${c.group}`, S.cfg.perGroup);
      } else {
        await exploreRoute(depth + 1, here);
      }
      return returnTo(url, pushed || location.href !== now);
    }

    const fresh = overlaysNow().filter((o) => !before.overlays.includes(o));
    if (fresh.length) {
      const ov = fresh[fresh.length - 1];
      if (isMenu(ov)) {
        await captureState('menu', here, ov);
        if (!inOverlay) await exploreMenu(c, ov, ctx, here);
        pressEscape(); await settle(-100);
        return true;
      }
      await captureState('dialog', here, ov);
      if (!ctx.inDialog) await exploreOverlay(ov, { ...ctx, path: here, inOverlay: true, inDialog: true });
      return closeOverlay(ov, url, history.length > before.len);
    }

    if (fingerprint('state') !== before.fp) await captureState('state', here);
    return true;
  }

  // Tabs, steps and expanders inside an open dialog or drawer.
  async function exploreOverlay(ov, ctx) {
    for (let i = 0; i < 20 && (await checkpoint()); i++) {
      if (!ov.isConnected || !visible(ov)) return;
      const c = candidates(ov, ctx.routeKey).find((x) => x.el.matches('[role=tab],[aria-expanded],summary,[data-toggle=tab],[data-bs-toggle=tab]'));
      if (!c) return;
      markTried(c, ctx.routeKey);
      await act(c, ctx);
    }
  }

  // Each safe item of an open menu: re-open the menu (by its trigger) before every item.
  async function exploreMenu(trigger, ov, ctx, here) {
    const labels = candidates(ov, ctx.routeKey).map((c) => c.label);
    for (const label of labels.slice(0, 8)) {
      if (!(await checkpoint())) return;
      let menu = ov.isConnected && visible(ov) ? ov : null;
      if (!menu) {
        if (!trigger.el.isConnected) return;
        const before = overlaysNow();
        clickLike(trigger.el); await settle();
        menu = overlaysNow().filter((o) => !before.includes(o)).pop();
        if (!menu) return;
      }
      const item = candidates(menu, ctx.routeKey).find((c) => c.label === label);
      if (!item) continue;
      markTried(item, ctx.routeKey);
      if (!(await act(item, { ...ctx, path: here, inOverlay: true }))) return;
      ov = menu;
    }
  }

  async function exploreRoute(depth, path) {
    const url = location.href;
    const routeKey = template(url);
    S.visitedUrls.add(normUrl(url));
    S.tplCount.set(routeKey, (S.tplCount.get(routeKey) || 0) + 1);
    log(`Exploring ${new URL(url).pathname}${new URL(url).search}`);
    await settle();
    await captureState('page', path);
    let n = 0;
    while (n++ < S.cfg.maxActionsPerRoute && (await checkpoint())) {
      if (location.href !== url && !(await returnTo(url, false))) return;
      const open = overlaysNow();
      if (open.length) { if (!(await closeOverlay(open[open.length - 1], url, false))) return; }
      const c = candidates(document.body, routeKey)[0];
      if (!c) break;
      markTried(c, routeKey);
      if (!(await act(c, { url, routeKey, path, depth, inOverlay: false }))) return;
    }
  }

  async function run(cfg) {
    S.cfg = cfg;
    const words = cfg.skipWords.split(',').map((w) => w.trim()).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    S.skipRe = new RegExp(`\\b(?:${words.join('|') || '(?!x)x'})\\b`, 'i');
    Object.assign(S, {
      running: true, paused: false, stopped: false, done: false, states: [], files: [], fps: new Set(), tried: new Set(),
      triedGlobal: new Set(), groupTries: new Map(), visitedUrls: new Set(), tplCount: new Map(), actions: 0,
      notFollowed: new Map(), skippedUnsafe: new Map(), blocked: [], log: [], startUrl: location.href, startedAt: Date.now(), zipBlob: null,
    });
    store.map.clear(); store.files.clear(); store.bytes = 0; store.n = 0; cssFiles.clear();
    installGuards();
    log(`Started. Scope: ${cfg.scope}. Read-only: ${cfg.readOnly ? 'on' : 'off'}.`);
    try {
      let tokens = null;
      try { tokens = cap().extractTokens(); } catch { /* optional */ }
      await exploreRoute(0, []);
      await returnTo(S.startUrl, true);
      S.tokens = tokens;
    } catch (e) {
      log(`Stopped by an error: ${e && e.message}`);
    } finally {
      removeGuards();
      S.running = false;
    }
    await finishZip();
  }

  // ───────────────────────── packaging ─────────────────────────
  const CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function makeZip(entries) {
    const enc = new TextEncoder();
    const d = new Date();
    const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const parts = [], central = [];
    let offset = 0, cdSize = 0;
    for (const e of entries) {
      const name = enc.encode(e.name);
      const data = typeof e.data === 'string' ? enc.encode(e.data) : e.data;
      const crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30));
      [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, time, 2], [12, date, 2], [14, crc, 4], [18, data.length, 4],
        [22, data.length, 4], [26, name.length, 2], [28, 0, 2]].forEach(([o, v, s]) => (s === 4 ? lh.setUint32(o, v, true) : lh.setUint16(o, v, true)));
      parts.push(lh, name, data);
      const ch = new DataView(new ArrayBuffer(46));
      [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, time, 2], [14, date, 2], [16, crc, 4], [20, data.length, 4],
        [24, data.length, 4], [28, name.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, offset, 4]]
        .forEach(([o, v, s]) => (s === 4 ? ch.setUint32(o, v, true) : ch.setUint16(o, v, true)));
      central.push(ch, name);
      cdSize += 46 + name.length;
      offset += 30 + name.length + data.length;
    }
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, end], { type: 'application/zip' });
  }

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function linkPages() {
    // Point links between captured pages at the local files, so the export can be clicked through offline.
    const map = new Map();
    for (const st of S.states) if (st.kind === 'page' && !map.has(normUrl(st.url))) map.set(normUrl(st.url), st.file);
    for (const f of S.files) {
      f.html = f.html.replace(/(<a\b[^>]*?\shref=")([^"]+)(")/g, (m, a, href, b) => {
        const local = map.get(normUrl(href.replace(/&amp;/g, '&')));
        return local ? `${a}${local}${b}` : m;
      });
    }
  }

  function indexHtml() {
    const byTpl = new Map();
    for (const st of S.states) { if (!byTpl.has(st.template)) byTpl.set(st.template, []); byTpl.get(st.template).push(st); }
    const mins = Math.round((Date.now() - S.startedAt) / 60000);
    const rows = Array.from(byTpl.entries()).map(([tpl, list]) => `
      <section><h2>${esc(tpl.replace(location.origin, '') || '/')}</h2><table>
      ${list.map((st) => `<tr data-q="${esc(`${st.path.join(' ')} ${st.kind} ${st.url}`.toLowerCase())}">
        <td class="n">${st.n}</td><td><span class="k k-${st.kind}">${st.kind}</span></td>
        <td><a href="${esc(st.file)}">${esc(st.path.length ? st.path.join(' › ') : 'Page')}</a>
          ${st.moduleFile ? ` · <a class="sub" href="${esc(st.moduleFile)}">${st.kind} only</a>` : ''}<div class="u">${esc(st.url)}</div></td></tr>`).join('')}
      </table></section>`).join('');
    const list = (m) => (m.size ? `<ul>${Array.from(m.entries()).map(([k, v]) => `<li><code>${esc(k)}</code> · ${esc(v)}</li>`).join('')}</ul>` : '<p class="muted">None</p>');
    return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>UI Capture export · ${esc(document.title)}</title><style>
body{margin:0;background:#f3f4f6;color:#111827;font:14px/1.5 "Segoe UI",system-ui,-apple-system,sans-serif}
main{max-width:1000px;margin:32px auto;padding:0 20px 60px}h1{font-size:24px;margin:0 0 4px}.muted{color:#6b7280}
.stats{display:flex;gap:10px;flex-wrap:wrap;margin:16px 0}.stat{background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:10px 14px}
.stat b{display:block;font-size:20px}input[type=search]{width:100%;padding:10px 12px;border:1px solid #d1d5db;border-radius:10px;font:inherit;margin:8px 0 16px}
section{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:14px 18px;margin-bottom:12px}
h2{font-size:14px;margin:0 0 8px;font-family:ui-monospace,Consolas,monospace;color:#4338ca;word-break:break-all}
table{width:100%;border-collapse:collapse;table-layout:fixed}td{padding:6px 8px;border-top:1px solid #f3f4f6;vertical-align:top}td.n{color:#9ca3af;width:44px}td:nth-child(2){width:84px}
.k{font-size:11.5px;font-weight:600;border-radius:999px;padding:1px 8px;background:#f3f4f6}.k-page{background:#e0e7ff;color:#3730a3}
.k-dialog{background:#fef3c7;color:#92400e}.k-menu{background:#dcfce7;color:#166534}.k-state{background:#f3e8ff;color:#6b21a8}
a{color:#111827;font-weight:600}a.sub{font-weight:500;color:#4f46e5}.u{color:#9ca3af;font-size:12px;word-break:break-all}
details{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:12px 18px;margin-top:12px}summary{font-weight:600;cursor:pointer}
code{font-size:12.5px;word-break:break-all}
</style></head><body><main>
<h1>${esc(document.title)}: UI export</h1>
<p class="muted">Captured from <code>${esc(S.cfg.scope)}</code> on ${esc(new Date().toLocaleString())} by the UI Capture explorer.
Each page is a static snapshot; scripts were removed. Links between captured pages work offline.</p>
<div class="stats"><div class="stat"><b>${S.states.length}</b>states</div><div class="stat"><b>${byTpl.size}</b>page types</div>
<div class="stat"><b>${S.states.filter((s) => s.kind === 'dialog').length}</b>dialogs</div><div class="stat"><b>${S.actions}</b>clicks</div>
<div class="stat"><b>${mins}</b>minutes</div><div class="stat"><b>${S.blocked.length}</b>blocked requests</div></div>
<input type="search" placeholder="Filter by name, kind or URL…" oninput="const q=this.value.toLowerCase();document.querySelectorAll('tr[data-q]').forEach(r=>r.hidden=!r.dataset.q.includes(q))">
${rows}
<details><summary>Not followed (${S.notFollowed.size})</summary>${list(S.notFollowed)}</details>
<details><summary>Not clicked because they could change data (${S.skippedUnsafe.size})</summary>${list(S.skippedUnsafe)}</details>
<details><summary>Blocked requests (${S.blocked.length})</summary>${S.blocked.length ? `<ul>${S.blocked.map((b) => `<li><code>${esc(b)}</code></li>`).join('')}</ul>` : '<p class="muted">None</p>'}</details>
<details><summary>Run log</summary><pre style="white-space:pre-wrap;font-size:12px">${esc(S.log.join('\n'))}</pre></details>
</main></body></html>`;
  }

  async function finishZip() {
    ui.status('Building ZIP…');
    linkPages();
    const entries = [{ name: 'index.html', data: indexHtml() }];
    for (const f of S.files) entries.push({ name: f.name, data: f.html });
    for (const { path, text } of cssFiles.values()) entries.push({ name: path, data: text });
    for (const [path, data] of store.files) entries.push({ name: path, data });
    entries.push({ name: 'manifest.json', data: JSON.stringify({ scope: S.cfg.scope, startUrl: S.startUrl, capturedAt: new Date().toISOString(), states: S.states }, null, 2) });
    if (S.tokens) entries.push({ name: 'design-tokens.json', data: JSON.stringify(S.tokens, null, 2) });
    S.zipBlob = makeZip(entries);
    const host = slug(location.hostname.split('.')[0]);
    const area = slug(new URL(S.cfg.scope).pathname) || 'app';
    const d = new Date();
    const p2 = (n) => String(n).padStart(2, '0');
    S.zipName = `${host}_${area}_export_${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}.zip`;
    S.done = true;
    downloadZip();
    log(`Done: ${S.states.length} states, ${(S.zipBlob.size / 1048576).toFixed(1)} MB.`);
  }

  function downloadZip() {
    if (!S.zipBlob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(S.zipBlob);
    a.download = S.zipName;
    a.setAttribute(UI_ATTR, '');
    document.documentElement.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 120000);
  }

  // ───────────────────────── panel UI ─────────────────────────
  const ui = {
    host: null, root: null, statusText: '',
    open() {
      if (this.host && this.host.isConnected) return;
      const host = document.createElement('uic-explorer');
      host.setAttribute(UI_ATTR, '');
      host.style.cssText = 'all:initial;position:fixed;top:16px;right:16px;z-index:2147483647;display:block;';
      const root = host.attachShadow({ mode: 'open' });
      root.innerHTML = `<style>
        *{box-sizing:border-box;font-family:"Segoe UI",system-ui,-apple-system,sans-serif}
        .p{width:360px;max-height:calc(100vh - 32px);overflow:auto;background:#fff;color:#111827;border:1px solid #e5e7eb;border-radius:12px;padding:14px;
          box-shadow:0 10px 30px rgba(17,24,39,.2),0 2px 6px rgba(17,24,39,.08);font-size:13px}
        .hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}.hd b{font-size:14px}
        label{display:block;margin:8px 0 3px;font-weight:600;font-size:12px;color:#374151}
        input[type=text],input[type=number],textarea{width:100%;font:12.5px ui-monospace,Consolas,monospace;padding:7px 8px;border:1px solid #d1d5db;border-radius:7px;color:#111827;background:#fff}
        textarea{height:64px;resize:vertical}.row{display:flex;gap:10px}.row>div{flex:1}
        .chk{display:flex;gap:7px;align-items:flex-start;font-weight:500;font-size:12.5px;color:#111827}.chk input{margin-top:2px}
        .hint{color:#6b7280;font-size:11.5px;line-height:1.4;margin:3px 0 0}
        button{all:unset;cursor:pointer;font-weight:600;font-size:13px;padding:8px 12px;border-radius:8px;background:#f3f4f6;color:#111827;text-align:center}
        button:hover{background:#e5e7eb}button.pr{background:#4f46e5;color:#fff}button.pr:hover{background:#4338ca}
        button.x{padding:3px 8px;background:transparent;color:#6b7280}.acts{display:flex;gap:6px;margin-top:12px}.acts button{flex:1}
        .stats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:4px 0 8px}.stats div{background:#f9fafb;border:1px solid #f3f4f6;border-radius:8px;padding:6px 8px;font-size:11.5px;color:#6b7280}
        .stats b{display:block;font-size:16px;color:#111827}.st{font-size:12.5px;color:#4338ca;min-height:18px;margin:4px 0;word-break:break-word}
        .log{font:11px/1.45 ui-monospace,Consolas,monospace;color:#4b5563;background:#f9fafb;border-radius:8px;padding:8px;max-height:150px;overflow:auto;white-space:pre-wrap;word-break:break-all}
        .warn{background:#fffbeb;border:1px solid #fde68a;color:#92400e;border-radius:8px;padding:8px 10px;font-size:12px;line-height:1.45;margin-bottom:6px}
      </style><div class="p"></div>`;
      document.documentElement.appendChild(host);
      ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'click', 'keydown'].forEach((t) => host.addEventListener(t, (e) => e.stopPropagation()));
      this.host = host; this.root = root;
      this.render();
    },
    status(t) { this.statusText = t; this.render(); },
    render() {
      if (!this.root) return;
      const p = this.root.querySelector('.p');
      if (!S.running && !S.done) {
        const c = S.cfg || cfgDefaults();
        p.innerHTML = `<div class="hd"><b>Explore &amp; capture a module</b><button class="x" data-a="close">✕</button></div>
          <div class="warn">The explorer clicks through this module by itself. It never clicks buttons like Delete, Approve or Save,
            and in read-only mode it blocks requests that change data. Run it on <b>dev or test data</b>, and don't use this tab while it runs.</div>
          <label>Explore pages whose URL starts with</label><input type="text" id="scope" value="${esc(c.scope)}">
          <p class="hint">Go to the module's main page first (e.g. Governance). Links outside this URL are not followed.</p>
          <div class="row"><div><label>Max states</label><input type="number" id="max" min="5" max="1000" value="${c.maxStates}"></div>
            <div><label>Items per list/table</label><input type="number" id="per" min="1" max="10" value="${c.perGroup}"></div></div>
          <label class="chk"><input type="checkbox" id="ro" ${c.readOnly ? 'checked' : ''}> Read-only: block requests that change data</label>
          <label>Never click controls labelled</label><textarea id="skip">${esc(c.skipWords)}</textarea>
          <label>POST requests allowed in read-only mode (URL pattern)</label><input type="text" id="post" value="${esc(c.postAllow)}">
          <p class="hint">Many apps load lists with POST /search or /query. Blocked requests are listed in the export so you can widen this.</p>
          <div class="acts"><button class="pr" data-a="start">Start exploring</button></div>`;
      } else {
        const done = S.done;
        p.innerHTML = `<div class="hd"><b>${done ? 'Export ready' : S.paused ? 'Paused' : 'Exploring…'}</b>${done ? '<button class="x" data-a="close">✕</button>' : ''}</div>
          <div class="stats"><div><b>${S.states.length}</b>states</div><div><b>${S.tplCount.size}</b>page types</div><div><b>${S.actions}</b>clicks</div>
            <div><b>${S.states.filter((s) => s.kind === 'dialog').length}</b>dialogs</div><div><b>${S.blocked.length}</b>blocked</div>
            <div><b>${((store.bytes + S.files.reduce((n, f) => n + f.html.length, 0)) / 1048576).toFixed(1)}</b>MB</div></div>
          <div class="st">${esc(done ? `Saved ${S.zipName}` : this.statusText)}</div>
          <div class="log">${esc(S.log.slice(-12).join('\n'))}</div>
          <div class="acts">${done ? '<button class="pr" data-a="again">Download again</button><button data-a="new">New run</button>'
            : `<button data-a="pause">${S.paused ? 'Resume' : 'Pause'}</button><button class="pr" data-a="stop">Stop &amp; download</button>`}</div>`;
        const lg = p.querySelector('.log');
        lg.scrollTop = lg.scrollHeight;
      }
      p.onclick = (e) => {
        const b = e.target.closest('button');
        if (b) this.action(b.dataset.a);
      };
    },
    action(a) {
      const r = this.root;
      if (a === 'close') { this.host.remove(); this.host = null; this.root = null; return; }
      if (a === 'start') {
        const cfg = cfgDefaults();
        cfg.scope = r.getElementById('scope').value.trim() || cfg.scope;
        cfg.maxStates = Math.max(5, +r.getElementById('max').value || cfg.maxStates);
        cfg.perGroup = Math.max(1, +r.getElementById('per').value || cfg.perGroup);
        cfg.readOnly = r.getElementById('ro').checked;
        cfg.skipWords = r.getElementById('skip').value;
        cfg.postAllow = r.getElementById('post').value.trim() || '(?!x)x';
        if (!location.href.startsWith(cfg.scope.replace(/\/$/, ''))) {
          // eslint-disable-next-line no-alert
          if (!(orig.confirm || window.confirm)(`This page is outside “${cfg.scope}”. Start anyway?`)) return;
        }
        run(cfg);
        return;
      }
      if (a === 'pause') { S.paused = !S.paused; this.render(); return; }
      if (a === 'stop') { S.stopped = true; S.paused = false; this.status('Stopping after the current step…'); return; }
      if (a === 'again') { downloadZip(); return; }
      if (a === 'new') { S.done = false; this.render(); }
    },
  };

  window.__uiCrawl = {
    open: () => ui.open(),
    start: (cfg) => { ui.open(); return run({ ...cfgDefaults(), ...(cfg || {}) }); },
    stop: () => { S.stopped = true; },
    state: S,
  };
})();
