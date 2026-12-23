// UI Capture — content script.
// Injected on demand (popup button or Alt+Shift+P). Everything runs locally in
// the page; nothing is sent anywhere except fetches of the page's own assets.
(() => {
  if (window.__uiCapture) return; // already injected into this tab

  const NONCE = Math.random().toString(36).slice(2, 10);
  const HOST_ID = 'uic-host';
  const MAX_ASSET_BYTES = 15 * 1024 * 1024;

  const DEFAULT_OPTIONS = {
    embedAssets: true,      // inline images, fonts and CSS backgrounds as data: URLs
    moduleMode: 'editable', // 'editable' = page CSS, pruned · 'exact' = frozen computed styles
    lockWidth: true,        // keep the module at its on-screen width
    includeShadow: true,    // serialize shadow DOM as declarative shadow roots
  };

  const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
  const SKIP = new Set(['script', 'noscript', 'style', 'template', 'base']);

  // ───────────────────────── small helpers ─────────────────────────

  const escAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const escText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\u00a0/g, '&nbsp;');
  const safeCssInStyle = (css) => css.replace(/<\/style/gi, '<\\/style');

  function absUrl(u, base) {
    if (u == null) return u;
    const s = String(u).trim();
    if (!s || s.startsWith('#') || /^(data|blob|javascript|mailto|tel|about):/i.test(s)) return s;
    try { return new URL(s, base || document.baseURI).href; } catch { return s; }
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });
  }

  async function viaBackground(url, as) {
    try {
      const res = await chrome.runtime.sendMessage({ type: 'uic-fetch', url, as });
      if (res && res.ok) return as === 'text' ? res.text : res.dataUrl;
    } catch { /* extension context gone */ }
    return null;
  }

  // Cross-origin assets go straight to the service worker (host permission, no CORS);
  // same-origin ones are fetched here so the page's own session cookies apply.
  function sameOrigin(url) {
    try { const u = new URL(url); return u.protocol === 'blob:' || u.origin === location.origin; } catch { return true; }
  }

  const dataUrlCache = new Map();
  function fetchDataUrl(url) {
    if (!url || url.startsWith('data:')) return Promise.resolve(url);
    if (!dataUrlCache.has(url)) {
      dataUrlCache.set(url, (async () => {
        if (!sameOrigin(url)) return viaBackground(url, 'data');
        try {
          // Same-origin first: carries the page's own session cookies.
          const r = await fetch(url, { credentials: 'include' });
          if (!r.ok) throw new Error(String(r.status));
          const b = await r.blob();
          if (b.size > MAX_ASSET_BYTES) return null;
          return await blobToDataUrl(b);
        } catch {
          return url.startsWith('blob:') ? null : viaBackground(url, 'data');
        }
      })());
    }
    return dataUrlCache.get(url);
  }

  async function fetchText(url) {
    if (!sameOrigin(url)) return viaBackground(url, 'text');
    try {
      const r = await fetch(url, { credentials: 'include' });
      if (!r.ok) throw new Error(String(r.status));
      return await r.text();
    } catch {
      return viaBackground(url, 'text');
    }
  }

  async function pool(items, n, fn) {
    const out = new Array(items.length);
    let i = 0;
    const worker = async () => {
      while (i < items.length) {
        const k = i++;
        try { out[k] = await fn(items[k]); } catch { out[k] = null; }
      }
    };
    await Promise.all(Array.from({ length: Math.min(n, items.length) }, worker));
    return out;
  }

  // Collects URLs while serializing; replaced with data: URLs at the end.
  class Assets {
    // store (optional): { put(url) => Promise<relative path | null> } writes assets to shared files
    // instead of embedding them (used by the crawler so pages share one assets/ folder).
    constructor(embed, store) { this.embed = embed; this.store = store || null; this.list = []; this.map = new Map(); this.failed = 0; }
    ref(url) {
      if (!this.embed || !url || /^(data|javascript|mailto|tel|about):/i.test(url) || url.startsWith('#')) return url;
      let t = this.map.get(url);
      if (!t) {
        t = `__UIC_ASSET_${this.list.length}_${NONCE}__`;
        this.map.set(url, t);
        this.list.push(url);
      }
      return t;
    }
    async resolve(str) {
      if (!this.list.length) return str;
      const results = await pool(this.list, 6, this.store ? (u) => this.store.put(u) : fetchDataUrl);
      this.failed = results.filter((r) => !r).length;
      const re = new RegExp(`__UIC_ASSET_(\\d+)_${NONCE}__`, 'g');
      return str.replace(re, (_, i) => results[+i] || this.list[+i]);
    }
  }

  function rewriteCssUrls(text, base, assets) {
    return text.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)'"\s]*))\s*\)/g, (m, a, b, c) => {
      const raw = a ?? b ?? c ?? '';
      if (!raw || raw.startsWith('#')) return m;
      return `url("${assets.ref(absUrl(raw, base))}")`;
    });
  }

  function getShadow(el) {
    if (el.id === HOST_ID) return null;
    try {
      if (chrome.dom && chrome.dom.openOrClosedShadowRoot) return chrome.dom.openOrClosedShadowRoot(el) || null;
    } catch { /* not available */ }
    return el.shadowRoot || null;
  }

  function describe(el) {
    if (!el || el.nodeType !== 1) return '';
    let s = el.localName;
    if (el.id) s += `#${el.id}`;
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean) : [];
    if (cls.length) s += '.' + cls.slice(0, 3).join('.');
    return s.length > 70 ? s.slice(0, 69) + '…' : s;
  }

  // ───────────────────────── CSS collection ─────────────────────────

  async function blockFromSheet(sheet, depth = 0) {
    const media = sheet.media && sheet.media.mediaText;
    const base = sheet.href || document.baseURI;
    try {
      return { rules: Array.from(sheet.cssRules), base, media };
    } catch {
      // Cross-origin stylesheet: CSSOM is locked, so fetch and re-parse the text.
      if (!sheet.href) return null;
      const text = await fetchText(sheet.href);
      if (text == null) return { rules: [], base, media, failed: sheet.href };
      return parseCssText(text, sheet.href, media, depth);
    }
  }

  async function parseCssText(text, base, media, depth = 0) {
    const imports = [];
    const stripped = text.replace(/@import\s+(?:url\(\s*)?["']?([^"')\s;]+)["']?\s*\)?([^;]*);/g, (_, url, m) => {
      imports.push({ url: absUrl(url, base), media: m.trim() });
      return '';
    });
    const sheet = new CSSStyleSheet();
    try { sheet.replaceSync(stripped); } catch { /* keep what parsed */ }
    const rules = [];
    if (depth < 4) {
      for (const imp of imports) {
        const t = await fetchText(imp.url);
        if (t != null) rules.push({ __block: true, ...(await parseCssText(t, imp.url, imp.media, depth + 1)) });
      }
    }
    return { rules: rules.concat(Array.from(sheet.cssRules)), base, media };
  }

  async function serializeBlock(block, ctx) {
    if (!block) return '';
    let out = '';
    for (const r of block.rules) {
      out += r && r.__block ? await serializeBlock(r, ctx) : await serializeRule(r, block.base, ctx);
    }
    if (out && block.media && block.media !== 'all') out = `@media ${block.media} {\n${out}}\n`;
    return out;
  }

  async function serializeRule(rule, base, ctx) {
    const css = rule.cssText || '';
    if (css.startsWith('@import')) {
      let sub = null;
      try { if (rule.styleSheet) sub = await blockFromSheet(rule.styleSheet); } catch { /* ignore */ }
      if (!sub) {
        const href = absUrl(rule.href, base);
        const t = href && (await fetchText(href));
        if (t != null) sub = await parseCssText(t, href, '');
      }
      if (sub && rule.media && rule.media.mediaText) sub.media = rule.media.mediaText;
      return sub ? serializeBlock(sub, ctx) : '';
    }
    const isStyleRule = rule.selectorText !== undefined && !css.startsWith('@');
    if (isStyleRule) {
      if (ctx.keep && !ctx.keep(rule.selectorText)) return '';
      return rewriteCssUrls(css, base, ctx.assets) + '\n';
    }
    if (rule.cssRules && !/^@(-webkit-)?keyframes/.test(css)) {
      // Grouping rule (@media, @supports, @container, @layer {…}, @scope …)
      const prelude = css.slice(0, css.indexOf('{')).trim();
      let inner = '';
      for (const r of Array.from(rule.cssRules)) inner += await serializeRule(r, base, ctx);
      return inner ? `${prelude} {\n${inner}}\n` : '';
    }
    // @font-face, @keyframes, @property, @layer statements, @page …
    return rewriteCssUrls(css, base, ctx.assets) + '\n';
  }

  async function collectCss(root, ctx) {
    const sheets = Array.from(root.styleSheets || []).filter((s) => !s.disabled);
    const adopted = Array.from(root.adoptedStyleSheets || []);
    const failed = [];
    let css = '';
    for (const sheet of sheets.concat(adopted)) {
      const block = await blockFromSheet(sheet);
      if (block && block.failed) failed.push(block.failed);
      css += await serializeBlock(block, ctx);
    }
    return { css, failed };
  }

  // Which style rules does the captured fragment actually need?
  function splitSelectors(text) {
    const parts = [];
    let depth = 0, cur = '', quote = '';
    for (const ch of text) {
      if (quote) { cur += ch; if (ch === quote) quote = ''; continue; }
      if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
      if (ch === '(' || ch === '[') depth++;
      if (ch === ')' || ch === ']') depth--;
      if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; continue; }
      cur += ch;
    }
    parts.push(cur);
    return parts.map((p) => p.trim()).filter(Boolean);
  }

  const PSEUDO_ELEMENT_RE = /::[\w-]+(\([^)]*\))?|:(?:before|after|first-line|first-letter)(?![\w-])/g;
  const STATE_PSEUDO_RE = /:(?:hover|focus-visible|focus-within|focus|active|visited|link|any-link|target-within|target|checked|indeterminate|disabled|enabled|placeholder-shown|autofill|-webkit-autofill|default|invalid|valid|user-invalid|user-valid|in-range|out-of-range|required|optional|read-only|read-write|open|closed|popover-open|modal|fullscreen|playing|paused|empty)(?![\w-])/g;

  function makeKeep(kept) {
    const keptArr = Array.from(kept);
    const cache = new Map();
    const matchesKept = (sel) => {
      let s = sel.replace(PSEUDO_ELEMENT_RE, '').replace(STATE_PSEUDO_RE, '').trim();
      if (!s) return true;
      if (/[>+~]$/.test(s)) s += ' *';
      try {
        if (keptArr.length < 4000) return keptArr.some((n) => n.matches(s));
        for (const n of document.querySelectorAll(s)) if (kept.has(n)) return true;
        return false;
      } catch {
        return true; // unparseable after stripping: keep it, to be safe
      }
    };
    return (selectorText) => {
      if (cache.has(selectorText)) return cache.get(selectorText);
      const res = splitSelectors(selectorText).some(matchesKept);
      cache.set(selectorText, res);
      return res;
    };
  }

  // ───────────────────── pixel-exact (computed) styles ─────────────────────

  const INHERITED = new Set(('color font-family font-size font-style font-variant font-weight font-stretch font-size-adjust ' +
    'font-kerning font-feature-settings font-variation-settings font-optical-sizing font-variant-ligatures font-variant-caps ' +
    'font-variant-numeric font-variant-east-asian font-variant-alternates font-variant-position font-synthesis-weight ' +
    'font-synthesis-style font-synthesis-small-caps font-palette line-height letter-spacing word-spacing text-align text-align-last ' +
    'text-indent text-transform text-shadow text-rendering text-underline-position text-underline-offset text-wrap text-wrap-mode ' +
    'text-wrap-style white-space white-space-collapse word-break overflow-wrap hyphens tab-size visibility cursor direction ' +
    'writing-mode list-style-type list-style-position list-style-image quotes border-collapse border-spacing caption-side ' +
    'empty-cells orphans widows pointer-events user-select -webkit-user-select -webkit-font-smoothing -webkit-text-fill-color ' +
    '-webkit-text-stroke-color -webkit-text-stroke-width -webkit-text-security -webkit-line-break -webkit-locale ' +
    '-webkit-print-color-adjust print-color-adjust color-scheme accent-color caret-color image-rendering paint-order ' +
    'fill fill-opacity fill-rule stroke stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit ' +
    'stroke-opacity stroke-width shape-rendering text-anchor dominant-baseline clip-rule color-interpolation ' +
    'color-interpolation-filters marker-start marker-mid marker-end ruby-position math-depth math-style').split(' '));

  const LOGICAL_PROP_RE = /(^|-)(inline|block)(-|$)|^border-(start|end)-/;

  class ExactStyler {
    constructor() { this.rules = []; this.count = 0; this.baselines = new Map(); this.parentVals = new WeakMap(); }

    async init() {
      this.frame = document.createElement('iframe');
      this.frame.id = 'uic-exact-frame';
      this.frame.setAttribute('aria-hidden', 'true');
      this.frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:800px;height:600px;border:0;visibility:hidden;';
      const loaded = new Promise((r) => { this.frame.onload = r; });
      this.frame.srcdoc = '<!DOCTYPE html><html><head></head><body><svg id="s"></svg></body></html>';
      document.documentElement.appendChild(this.frame);
      await loaded;
      this.fdoc = this.frame.contentDocument;
      const cs = getComputedStyle(document.documentElement);
      this.props = [];
      for (let i = 0; i < cs.length; i++) {
        const p = cs[i];
        if (!p.startsWith('--') && !LOGICAL_PROP_RE.test(p)) this.props.push(p);
      }
    }

    destroy() { if (this.frame) this.frame.remove(); }

    baseline(el) {
      const svg = el.namespaceURI === 'http://www.w3.org/2000/svg' && el.localName !== 'svg';
      const key = (svg ? 'svg:' : '') + el.localName;
      if (!this.baselines.has(key)) {
        const d = this.fdoc;
        const node = svg ? d.createElementNS('http://www.w3.org/2000/svg', el.localName) : d.createElement(el.localName);
        (svg ? d.getElementById('s') : d.body).appendChild(node);
        const cs = d.defaultView.getComputedStyle(node);
        const vals = {};
        for (const p of this.props) vals[p] = cs.getPropertyValue(p);
        this.baselines.set(key, vals);
        node.remove();
      }
      return this.baselines.get(key);
    }

    // Returns the class to add to this element.
    style(el, isRoot) {
      const cs = getComputedStyle(el);
      const base = this.baseline(el);
      const parentVals = isRoot ? null : this.parentVals.get(el.parentElement);
      const own = {};
      const decls = [];
      for (const p of this.props) {
        const v = cs.getPropertyValue(p);
        if (INHERITED.has(p)) {
          own[p] = v;
          const ref = parentVals ? parentVals[p] : base[p];
          if (v !== ref) decls.push(`${p}:${v}`);
        } else if (v !== base[p]) {
          decls.push(`${p}:${v}`);
        }
      }
      this.parentVals.set(el, own);
      const cls = `uic-${++this.count}`;
      if (decls.length) this.rules.push(`.${cls}{${decls.join(';')}}`);
      for (const pseudo of ['::before', '::after']) {
        const ps = getComputedStyle(el, pseudo);
        const content = ps.getPropertyValue('content');
        if (!content || content === 'none' || content === 'normal') continue;
        const pd = [`content:${content}`];
        const pbase = this.baseline({ localName: 'span', namespaceURI: '' });
        for (const p of this.props) {
          if (p === 'content') continue;
          const v = ps.getPropertyValue(p);
          if (INHERITED.has(p) ? v !== own[p] : v !== pbase[p]) pd.push(`${p}:${v}`);
        }
        this.rules.push(`.${cls}${pseudo}{${pd.join(';')}}`);
      }
      return cls;
    }
  }

  // ───────────────────────── DOM serialization ─────────────────────────

  function attrString(el, ctx) {
    const tag = el.localName;
    const a = ctx.assets;
    let s = '';
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name;
      const lname = name.toLowerCase();
      let v = attr.value;
      if (lname.startsWith('on') || lname === 'nonce' || lname === 'integrity') continue;
      if (tag === 'img' && (lname === 'src' || lname === 'srcset' || lname === 'sizes' || lname === 'loading')) continue;
      if (tag === 'input' && (lname === 'value' || lname === 'checked')) continue;
      if (tag === 'option' && lname === 'selected') continue;
      if (lname === 'style') {
        if (ctx.exactEl) continue;
        v = rewriteCssUrls(v, document.baseURI, a);
      } else if (lname === 'class' && ctx.exactEl) {
        v = `${v} ${ctx.exactEl}`.trim();
      } else if (lname === 'href' || lname === 'xlink:href') {
        if (tag === 'use') {
          if (!v.startsWith('#') && v.includes('#')) {
            const abs = absUrl(v, document.baseURI);
            const hash = abs.indexOf('#');
            ctx.sprites.add(abs.slice(0, hash));
            v = abs.slice(hash);
          }
        } else if (tag === 'image' || tag === 'feImage' || (tag === 'link' && /icon/i.test(el.rel))) {
          v = a.ref(absUrl(v));
        } else if (!v.startsWith('#')) {
          v = absUrl(v);
        }
      } else if (lname === 'src') {
        v = tag === 'input' ? a.ref(absUrl(v)) : absUrl(v);
      } else if (lname === 'poster') {
        v = a.ref(absUrl(v));
      } else if (lname === 'srcset') {
        v = v.split(',').map((part) => {
          const [u, ...rest] = part.trim().split(/\s+/);
          return [absUrl(u), ...rest].join(' ');
        }).join(', ');
      } else if (lname === 'action' || lname === 'formaction' || lname === 'data' && tag === 'object') {
        v = absUrl(v);
      }
      s += ` ${name}="${escAttr(v)}"`;
    }
    if (ctx.exactEl && !el.hasAttribute('class')) s += ` class="${ctx.exactEl}"`;
    if (tag === 'img') {
      const src = el.currentSrc || el.getAttribute('src');
      if (src) s += ` src="${escAttr(a.ref(absUrl(src)))}"`;
    } else if (tag === 'input') {
      const type = (el.type || '').toLowerCase();
      if (type === 'checkbox' || type === 'radio') {
        if (el.checked) s += ' checked';
      } else if (type !== 'password' && type !== 'hidden' && type !== 'file' && el.value !== '') {
        s += ` value="${escAttr(el.value)}"`;
      }
    } else if (tag === 'option' && el.selected) {
      s += ' selected';
    }
    if (el === ctx.root && ctx.markRoot) s += ' data-uic-root=""';
    return s;
  }

  function serializeChildren(parent, ctx, out) {
    for (const child of Array.from(parent.childNodes)) serializeNode(child, ctx, out);
  }

  function serializeNode(node, ctx, out) {
    if (node.nodeType === 3) {
      out.push(escText(node.data));
      return;
    }
    if (node.nodeType !== 1) return; // comments, processing instructions
    const el = node;
    const tag = el.localName;
    if (el.id === HOST_ID || el.hasAttribute('data-uic-ui') || SKIP.has(tag)) return;
    if (tag === 'link' && !/icon/i.test(el.rel || '')) return;
    if (tag === 'meta' && /content-security-policy|refresh/i.test(el.httpEquiv || '')) return;
    if (tag === 'source' && ctx.assets.embed && el.parentElement && el.parentElement.localName === 'picture') return;
    if (tag === 'iframe' && el.id === 'uic-exact-frame') return;

    if (ctx.exact && !ctx.inShadow) ctx.exactEl = ctx.exact.style(el, el === ctx.root);
    else ctx.exactEl = null;

    if (tag === 'canvas') {
      let data = '';
      try { data = el.toDataURL('image/png'); } catch { /* tainted canvas */ }
      out.push(`<img${attrString(el, ctx)} src="${escAttr(data)}" data-uic-from="canvas">`);
      return;
    }

    out.push(`<${tag}${attrString(el, ctx)}>`);
    if (VOID.has(tag)) return;
    if (tag === 'textarea') {
      out.push(escText(el.value), '</textarea>');
      return;
    }

    const shadow = ctx.options.includeShadow ? getShadow(el) : null;
    if (shadow) {
      const id = ctx.shadows.push(shadow) - 1;
      out.push(`<template shadowrootmode="open"><style>__UIC_SHADOW_${id}_${NONCE}__</style>`);
      const prev = ctx.inShadow;
      ctx.inShadow = true;
      serializeChildren(shadow, ctx, out);
      ctx.inShadow = prev;
      out.push('</template>');
    }

    serializeChildren(el, ctx, out);
    out.push(`</${tag}>`);
  }

  // Serialize ancestors as bare wrappers (same tags, ids, classes) around the target.
  function serializeChain(chain, i, ctx, out) {
    const el = chain[i];
    if (i === chain.length - 1) { serializeNode(el, ctx, out); return; }
    ctx.exactEl = null;
    out.push(`<${el.localName}${attrString(el, ctx)}>`);
    serializeChain(chain, i + 1, ctx, out);
    out.push(`</${el.localName}>`);
  }

  // SVG gradients, symbols, filters… referenced from the module but defined elsewhere.
  function collectSvgRefs(target) {
    const found = new Set();
    const queue = [target];
    while (queue.length) {
      const root = queue.shift();
      const els = [root, ...root.querySelectorAll('*')];
      for (const el of els) {
        for (const attr of Array.from(el.attributes || [])) {
          const ids = [];
          const isSvg = el.namespaceURI === 'http://www.w3.org/2000/svg';
          if (isSvg && (attr.name === 'href' || attr.name === 'xlink:href') && attr.value.startsWith('#')) ids.push(attr.value.slice(1));
          for (const m of attr.value.matchAll(/url\(\s*["']?#([^"')]+)["']?\s*\)/g)) ids.push(m[1]);
          for (const id of ids) {
            const ref = document.getElementById(id);
            if (ref && !target.contains(ref) && !found.has(ref)) { found.add(ref); queue.push(ref); }
          }
        }
      }
    }
    return Array.from(found);
  }

  async function spriteDefs(ctx) {
    let html = '';
    for (const url of ctx.sprites) {
      const text = await fetchText(url);
      if (!text) continue;
      const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
      const svg = doc.documentElement;
      if (svg && svg.localName === 'svg') html += svg.innerHTML;
    }
    return html;
  }

  // ───────────────────────── capture entry points ─────────────────────────

  function headerComment(info) {
    const lines = [
      'Captured with UI Capture (browser extension)',
      `Source:   ${location.href}`,
      `Title:    ${document.title}`,
      info.element ? `Element:  ${info.element}` : null,
      `Mode:     ${info.mode}`,
      `Viewport: ${innerWidth}×${innerHeight} @${devicePixelRatio}x`,
      `Captured: ${new Date().toISOString()}`,
      'Scripts, event handlers, password and hidden-input values were removed.',
    ].filter(Boolean);
    return `<!--\n  ${lines.join('\n  ').replace(/--/g, '- -')}\n-->\n`;
  }

  function headHtml(extraCss, ctx) {
    const viewport = document.querySelector('meta[name="viewport"]');
    const icon = document.querySelector('link[rel~="icon"]');
    let h = '<meta charset="utf-8">\n';
    h += `<meta name="viewport" content="${escAttr(viewport ? viewport.content : 'width=device-width, initial-scale=1')}">\n`;
    h += `<title>${escText(document.title)}</title>\n`;
    if (icon && icon.href) h += `<link rel="icon" href="${escAttr(ctx.assets.ref(icon.href))}">\n`;
    // Stylesheets that could not be read are linked instead, so they still load when online.
    for (const href of ctx.failedSheets || []) h += `<link rel="stylesheet" href="${escAttr(href)}">\n`;
    h += `<style id="uic-styles">\n${safeCssInStyle(extraCss)}</style>\n`;
    return h;
  }

  function docOpen(ctx) {
    const dt = document.doctype;
    const doctype = dt ? `<!DOCTYPE ${dt.name}${dt.publicId ? ` PUBLIC "${dt.publicId}"` : ''}${dt.systemId ? ` "${dt.systemId}"` : ''}>\n` : '';
    ctx.exactEl = null;
    return `${doctype}`;
  }

  async function finish(html, ctx) {
    // Shadow-root styles (never pruned: they are scoped already).
    for (let i = 0; i < ctx.shadows.length; i++) {
      const { css } = await collectCss(ctx.shadows[i], { assets: ctx.assets, keep: null });
      html = html.replace(`__UIC_SHADOW_${i}_${NONCE}__`, () => safeCssInStyle(css));
    }
    const defs = await spriteDefs(ctx);
    html = html.replace(`__UIC_DEFS_${NONCE}__`, () => (ctx.defsHtml || defs)
      ? `<svg aria-hidden="true" data-uic-defs="" style="position:absolute;width:0;height:0;overflow:hidden"><defs>${ctx.defsHtml || ''}${defs}</defs></svg>`
      : '');
    return ctx.assets.resolve(html);
  }

  function newCtx(options, root) {
    return {
      options,
      root,
      assets: new Assets(options.embedAssets !== false, options.assetStore),
      shadows: [],
      sprites: new Set(),
      inShadow: false,
      exact: null,
      exactEl: null,
      markRoot: false,
    };
  }

  async function capturePage(options) {
    options = { ...DEFAULT_OPTIONS, ...(options || {}) };
    const ctx = newCtx(options, null);
    const { css, failed } = await collectCss(document, { assets: ctx.assets, keep: null });
    ctx.failedSheets = failed;
    const out = [];
    serializeNode(document.body, ctx, out);
    let body = out.join('');
    body = body.replace(/<\/body>$/, `__UIC_DEFS_${NONCE}__</body>`);
    let html = docOpen(ctx) + headerComment({ mode: 'full page' }) +
      `<html${attrString(document.documentElement, ctx)}>\n<head>\n${headHtml(css, ctx)}</head>\n${body}\n</html>\n`;
    html = await finish(html, ctx);
    return { html, stats: stats(html, ctx, failed) };
  }

  async function captureModule(target, options) {
    options = { ...DEFAULT_OPTIONS, ...(options || {}) };
    if (!target || target === document.body || target === document.documentElement) return capturePage(options);
    const mode = options.moduleMode === 'exact' ? 'exact' : 'editable';
    const ctx = newCtx(options, target);
    const rect = target.getBoundingClientRect();
    const label = `${describe(target)} (${Math.round(rect.width)}×${Math.round(rect.height)})`;
    const out = [];
    let css, failed;

    if (mode === 'exact') {
      ctx.exact = new ExactStyler();
      await ctx.exact.init();
      try {
        ({ css, failed } = await collectCss(document, { assets: ctx.assets, keep: () => false })); // fonts & keyframes only
        ctx.failedSheets = failed;
        serializeNode(target, ctx, out);
        css += rewriteCssUrls(ctx.exact.rules.join('\n'), document.baseURI, ctx.assets) + '\n';
      } finally {
        ctx.exact.destroy();
      }
      let bg = 'transparent';
      for (let p = target.parentElement; p; p = p.parentElement) {
        const c = getComputedStyle(p).backgroundColor;
        if (c && c !== 'transparent' && c !== 'rgba(0, 0, 0, 0)') { bg = c; break; }
      }
      css += `html,body{margin:0;background:${bg}}\nbody{padding:24px}\n`;
      const defs = collectSvgRefs(target);
      if (defs.length) {
        const dctx = { ...ctx, exact: null, exactEl: null };
        const dout = [];
        defs.forEach((d) => serializeNode(d, dctx, dout));
        ctx.defsHtml = dout.join('');
      }
      let html = docOpen(ctx) + headerComment({ mode: 'module · pixel-exact (computed styles)', element: label }) +
        `<html lang="${escAttr(document.documentElement.lang || 'en')}">\n<head>\n${headHtml(css, ctx)}</head>\n<body>\n${out.join('')}\n__UIC_DEFS_${NONCE}__</body>\n</html>\n`;
      html = await finish(html, ctx);
      return { html, label, stats: stats(html, ctx, failed) };
    }

    // Editable: real markup + the page's own CSS, pruned to rules that can apply.
    const chain = [];
    for (let el = target; el && el !== document.documentElement; el = el.parentElement) chain.unshift(el);
    const defs = collectSvgRefs(target);
    const kept = new Set([document.documentElement, ...chain, ...target.querySelectorAll('*')]);
    defs.forEach((d) => { kept.add(d); d.querySelectorAll('*').forEach((n) => kept.add(n)); });
    ({ css, failed } = await collectCss(document, { assets: ctx.assets, keep: makeKeep(kept) }));
    ctx.failedSheets = failed;

    if (options.lockWidth !== false) {
      ctx.markRoot = true;
      const w = getComputedStyle(target).width;
      if (w && w !== 'auto') {
        css += `\n/* UI Capture: holds the module at its captured width (${w}). Remove to let it reflow. */\n` +
          `[data-uic-root]{width:${w}!important;max-width:none!important;flex:none!important}\n`;
      }
    }

    serializeChain(chain, 0, ctx, out);
    if (defs.length) {
      const dout = [];
      defs.forEach((d) => serializeNode(d, { ...ctx, exactEl: null }, dout));
      ctx.defsHtml = dout.join('');
    }
    let body = out.join('').replace(/<\/body>$/, `__UIC_DEFS_${NONCE}__</body>`);
    let html = docOpen(ctx) + headerComment({ mode: 'module · editable (page CSS, unused rules removed)', element: label }) +
      `<html${attrString(document.documentElement, ctx)}>\n<head>\n${headHtml(css, ctx)}</head>\n${body}\n</html>\n`;
    html = await finish(html, ctx);
    return { html, label, stats: stats(html, ctx, failed) };
  }

  function stats(html, ctx, failedSheets) {
    return {
      bytes: new Blob([html]).size,
      assets: ctx.assets.list.length,
      failedAssets: ctx.assets.failed,
      failedStylesheets: failedSheets || [],
    };
  }

  // ───────────────────────── design tokens ─────────────────────────

  function toHex(c) {
    const m = c.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/);
    if (!m) return c;
    const hex = '#' + [m[1], m[2], m[3]].map((n) => (+n).toString(16).padStart(2, '0')).join('');
    if (m[4] === undefined || +m[4] === 1) return hex;
    return hex + Math.round(+m[4] * 255).toString(16).padStart(2, '0');
  }

  function extractTokens() {
    const tally = () => new Map();
    const bump = (map, key, extra) => {
      if (!key) return;
      const e = map.get(key) || { value: key, count: 0 };
      e.count++;
      if (extra) e[extra] = (e[extra] || 0) + 1;
      map.set(key, e);
    };
    const colors = tally(), families = tally(), sizes = tally(), weights = tally(), lineHeights = tally();
    const radii = tally(), shadows = tally(), spacing = tally(), textStyles = tally();
    const isClear = (c) => !c || c === 'transparent' || c === 'rgba(0, 0, 0, 0)';

    let scanned = 0;
    for (const el of document.body.querySelectorAll('*')) {
      if (el.closest('#' + HOST_ID) || SKIP.has(el.localName)) continue;
      if (!el.getClientRects().length) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      scanned++;
      const hasText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.data.trim());
      if (hasText) {
        bump(colors, toHex(cs.color), 'text');
        const fam = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
        bump(families, fam); bump(sizes, cs.fontSize); bump(weights, cs.fontWeight); bump(lineHeights, cs.lineHeight);
        bump(textStyles, `${fam} · ${cs.fontWeight} · ${cs.fontSize}/${cs.lineHeight}`);
      }
      if (!isClear(cs.backgroundColor)) bump(colors, toHex(cs.backgroundColor), 'background');
      for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
        if (parseFloat(cs[`border${side}Width`]) > 0 && cs[`border${side}Style`] !== 'none' && !isClear(cs[`border${side}Color`])) {
          bump(colors, toHex(cs[`border${side}Color`]), 'border');
          break;
        }
      }
      if (cs.borderRadius && cs.borderRadius !== '0px') bump(radii, cs.borderRadius);
      if (cs.boxShadow && cs.boxShadow !== 'none') bump(shadows, cs.boxShadow);
      for (const p of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginBottom', 'rowGap', 'columnGap']) {
        const v = cs[p];
        if (v && v !== '0px' && v !== 'normal' && v !== 'auto') bump(spacing, v);
      }
    }

    // CSS custom properties declared anywhere in readable stylesheets, resolved at :root.
    const varNames = new Set();
    const walk = (rules) => {
      for (const r of rules) {
        if (r.style) for (let i = 0; i < r.style.length; i++) if (r.style[i].startsWith('--')) varNames.add(r.style[i]);
        if (r.cssRules) { try { walk(Array.from(r.cssRules)); } catch { /* ignore */ } }
      }
    };
    for (const s of [...document.styleSheets, ...(document.adoptedStyleSheets || [])]) {
      try { walk(Array.from(s.cssRules)); } catch { /* cross-origin */ }
    }
    const rootCs = getComputedStyle(document.documentElement);
    const bodyCs = getComputedStyle(document.body);
    const cssVariables = {};
    for (const n of Array.from(varNames).sort()) {
      const v = (rootCs.getPropertyValue(n) || bodyCs.getPropertyValue(n)).trim();
      if (v) cssVariables[n] = v;
    }

    const sorted = (m, n = 60) => Array.from(m.values()).sort((a, b) => b.count - a.count).slice(0, n);
    const px = (m) => sorted(m, 200).sort((a, b) => parseFloat(a.value) - parseFloat(b.value));
    return {
      source: location.href,
      title: document.title,
      capturedAt: new Date().toISOString(),
      viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
      elementsScanned: scanned,
      colors: sorted(colors, 80),
      typography: {
        families: sorted(families),
        sizes: px(sizes),
        weights: sorted(weights).sort((a, b) => +a.value - +b.value),
        lineHeights: sorted(lineHeights),
        textStyles: sorted(textStyles, 40),
      },
      radii: sorted(radii, 30),
      shadows: sorted(shadows, 30),
      spacing: px(spacing),
      cssVariables,
    };
  }

  // ───────────────────────── output ─────────────────────────

  function fileName(kind, ext) {
    const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
    const d = new Date();
    const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-` +
      `${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}${String(d.getSeconds()).padStart(2, '0')}`;
    const page = slug(location.pathname.replace(/\/$/, '')) || 'home';
    return [slug(location.hostname.split('.')[0]), page, slug(kind), stamp].filter(Boolean).join('_') + '.' + ext;
  }

  function download(text, name, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.style.display = 'none';
    (ui.host && ui.host.isConnected ? ui.shadow : document.documentElement).appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.documentElement.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    }
  }

  const kb = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

  function summary(st) {
    let s = kb(st.bytes);
    if (st.failedAssets) s += ` · ${st.failedAssets} asset(s) could not be embedded`;
    if (st.failedStylesheets.length) s += ` · ${st.failedStylesheets.length} stylesheet(s) unreadable`;
    return s;
  }

  // ───────────────────────── on-page UI (picker + toasts) ─────────────────────────

  const ui = { host: null, shadow: null, toastTimer: 0 };

  const UI_CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; font-family: "Segoe UI", system-ui, -apple-system, sans-serif; }
    .box { position: fixed; pointer-events: none; border: 2px solid #4f46e5; background: rgba(79,70,229,.10);
      border-radius: 3px; transition: all .06s ease-out; display: none; z-index: 1; }
    .box.locked { border-color: #059669; background: rgba(5,150,105,.10); border-style: solid; }
    .tag { position: fixed; pointer-events: none; display: none; z-index: 2; background: #1e1b4b; color: #fff;
      font: 600 11px/1 ui-monospace, "Cascadia Mono", Consolas, monospace; padding: 5px 7px; border-radius: 4px; white-space: nowrap; }
    .tag.locked { background: #065f46; }
    .bar { position: fixed; left: 50%; transform: translateX(-50%); bottom: 16px; display: none; z-index: 3;
      pointer-events: auto; align-items: center; gap: 8px; padding: 8px 10px; max-width: calc(100vw - 32px);
      background: #fff; color: #111827; border: 1px solid #e5e7eb; border-radius: 12px;
      box-shadow: 0 10px 30px rgba(17,24,39,.18), 0 2px 6px rgba(17,24,39,.08); font-size: 13px; }
    .bar.top { bottom: auto; top: 16px; }
    .bar .hint { color: #4b5563; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding: 0 4px; }
    .bar .sel { font: 600 12px/1.2 ui-monospace, "Cascadia Mono", Consolas, monospace; color: #065f46; white-space: nowrap;
      overflow: hidden; text-overflow: ellipsis; max-width: 280px; padding: 0 4px; }
    kbd { font: 600 11px ui-monospace, Consolas, monospace; background: #f3f4f6; border: 1px solid #e5e7eb; border-bottom-width: 2px;
      border-radius: 4px; padding: 1px 5px; color: #111827; }
    button { all: unset; cursor: pointer; font-size: 13px; font-weight: 600; padding: 7px 11px; border-radius: 8px;
      color: #111827; background: #f3f4f6; white-space: nowrap; }
    button:hover { background: #e5e7eb; }
    button.primary { background: #4f46e5; color: #fff; }
    button.primary:hover { background: #4338ca; }
    button.icon { padding: 7px 9px; color: #4b5563; background: transparent; }
    button.icon:hover { background: #f3f4f6; color: #111827; }
    .seg { display: inline-flex; background: #f3f4f6; border-radius: 9px; padding: 2px; }
    .seg button { padding: 5px 9px; background: transparent; font-weight: 500; color: #4b5563; }
    .seg button.on { background: #fff; color: #111827; font-weight: 600; box-shadow: 0 1px 2px rgba(0,0,0,.12); }
    .sep { width: 1px; align-self: stretch; background: #e5e7eb; margin: 2px 2px; }
    .locked-only { display: none; }
    .bar.is-locked .locked-only { display: inline-flex; }
    .bar.is-locked .hover-only { display: none; }
    .toast { position: fixed; right: 16px; bottom: 16px; z-index: 4; max-width: 380px; pointer-events: auto;
      background: #111827; color: #f9fafb; padding: 11px 14px; border-radius: 10px; font-size: 13px; line-height: 1.4;
      box-shadow: 0 10px 30px rgba(0,0,0,.25); display: none; }
    .toast b { color: #fff; }
    .toast.err { background: #7f1d1d; }
    .bar.busy { opacity: .6; pointer-events: none; }
  `;

  function ensureUi() {
    if (ui.host && ui.host.isConnected) return ui;
    const host = document.createElement('uic-root');
    host.id = HOST_ID;
    host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;display:block;';
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `<style>${UI_CSS}</style>
      <div class="box"></div><div class="tag"></div>
      <div class="bar" role="toolbar" aria-label="UI Capture">
        <span class="hint hover-only">Hover a module and click to select · <kbd>↑</kbd> parent · <kbd>Esc</kbd> cancel</span>
        <span class="sel locked-only"></span>
        <span class="locked-only" style="gap:4px">
          <button class="icon" data-act="parent" title="Select parent (↑)">↑ Parent</button>
          <button class="icon" data-act="child" title="Select child (↓)">↓ Child</button>
        </span>
        <span class="sep locked-only"></span>
        <span class="seg locked-only" title="How the module's styles are captured">
          <button data-act="mode-editable" title="Real markup and the platform's own CSS (unused rules removed). Best for redesign.">Editable</button>
          <button data-act="mode-exact" title="Every element's computed style frozen into classes. Renders exactly as on screen; harder to edit.">Pixel-exact</button>
        </span>
        <button class="primary locked-only" data-act="download" title="Download as a self-contained .html (Enter)">Download HTML</button>
        <button class="locked-only" data-act="copy" title="Copy the HTML to the clipboard">Copy HTML</button>
        <button class="icon locked-only" data-act="repick" title="Pick a different module">Re-pick</button>
        <button class="icon" data-act="move" title="Move this bar to the other edge">⇅</button>
        <button class="icon" data-act="cancel" title="Close (Esc)">✕</button>
      </div>
      <div class="toast" role="status"></div>`;
    document.documentElement.appendChild(host);
    ui.host = host;
    ui.shadow = shadow;
    ui.box = shadow.querySelector('.box');
    ui.tag = shadow.querySelector('.tag');
    ui.bar = shadow.querySelector('.bar');
    ui.sel = shadow.querySelector('.sel');
    ui.toastEl = shadow.querySelector('.toast');
    return ui;
  }

  function toast(html, isError, ms = 5000) {
    ensureUi();
    ui.toastEl.innerHTML = html;
    ui.toastEl.classList.toggle('err', !!isError);
    ui.toastEl.style.display = 'block';
    clearTimeout(ui.toastTimer);
    ui.toastTimer = setTimeout(() => {
      ui.toastEl.style.display = 'none';
      if (!picker.active && ui.host) { ui.host.remove(); ui.host = null; ui.shadow = null; }
    }, ms);
  }

  const picker = { active: false, locked: false, current: null, history: [], options: { ...DEFAULT_OPTIONS } };

  function draw() {
    const el = picker.current;
    if (!el || !el.isConnected) { ui.box.style.display = ui.tag.style.display = 'none'; return; }
    const r = el.getBoundingClientRect();
    Object.assign(ui.box.style, { display: 'block', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    ui.box.classList.toggle('locked', picker.locked);
    ui.tag.textContent = `${describe(el)}  ${Math.round(r.width)}×${Math.round(r.height)}`;
    ui.tag.classList.toggle('locked', picker.locked);
    ui.tag.style.display = 'block';
    const tagTop = r.top > 26 ? r.top - 24 : Math.min(r.bottom + 4, innerHeight - 24);
    ui.tag.style.top = `${tagTop}px`;
    ui.tag.style.left = `${Math.max(4, Math.min(r.left, innerWidth - ui.tag.offsetWidth - 4))}px`;
    ui.bar.classList.toggle('is-locked', picker.locked);
    ui.sel.textContent = `${describe(el)} · ${Math.round(r.width)}×${Math.round(r.height)}`;
    for (const b of ui.bar.querySelectorAll('.seg button')) {
      b.classList.toggle('on', b.dataset.act === `mode-${picker.options.moduleMode === 'exact' ? 'exact' : 'editable'}`);
    }
  }

  const fromUi = (e) => ui.host && e.composedPath().includes(ui.host);

  function pickable(el) {
    if (!el || el.nodeType !== 1 || el.id === HOST_ID) return null;
    if (el === document.documentElement) return document.body;
    return el;
  }

  function onMove(e) {
    if (!picker.active || picker.locked || fromUi(e)) return;
    const el = pickable(document.elementFromPoint(e.clientX, e.clientY));
    if (el && el !== picker.current) { picker.current = el; picker.history = []; draw(); }
  }

  function swallow(e) {
    if (!picker.active) return;
    if (fromUi(e)) {
      // Keep the app from seeing clicks on our toolbar (e.g. "click outside closes the modal").
      e.stopPropagation();
      if (e.type === 'click') {
        const btn = e.composedPath().find((n) => n.dataset && n.dataset.act);
        if (btn) act(btn.dataset.act);
      }
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.type === 'click') {
      if (!picker.locked) {
        const el = pickable(document.elementFromPoint(e.clientX, e.clientY)) || picker.current;
        if (el) { picker.current = el; picker.locked = true; draw(); }
      }
    }
  }

  function onKey(e) {
    if (!picker.active) return;
    const keys = ['Escape', 'ArrowUp', 'ArrowDown', 'Enter'];
    if (!keys.includes(e.key)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.key === 'Escape') act('cancel');
    else if (e.key === 'ArrowUp') act('parent');
    else if (e.key === 'ArrowDown') act('child');
    else if (e.key === 'Enter' && picker.locked) act('download');
  }

  function onScroll() { if (picker.active) draw(); }

  async function saveOptions() {
    try { await chrome.storage.sync.set({ options: picker.options }); } catch { /* ignore */ }
  }

  async function act(name) {
    const el = picker.current;
    switch (name) {
      case 'parent':
        if (el && el.parentElement && el !== document.body) {
          picker.history.push(el);
          picker.current = el.parentElement;
          picker.locked = true;
          draw();
        }
        break;
      case 'child': {
        let next = picker.history.pop();
        if (!next && el) next = Array.from(el.children).find((c) => c.getClientRects().length && c.id !== HOST_ID);
        if (next) { picker.current = next; picker.locked = true; draw(); }
        break;
      }
      case 'mode-editable':
      case 'mode-exact':
        picker.options.moduleMode = name === 'mode-exact' ? 'exact' : 'editable';
        saveOptions();
        draw();
        break;
      case 'repick':
        picker.locked = false; picker.history = []; draw();
        break;
      case 'move':
        ui.bar.classList.toggle('top');
        break;
      case 'cancel':
        stopPicker();
        break;
      case 'download':
      case 'copy': {
        if (!el || !picker.locked) return;
        ui.bar.classList.add('busy');
        toast('Capturing module…', false, 60_000);
        try {
          const res = await captureModule(el, picker.options);
          const kind = `${picker.options.moduleMode === 'exact' ? 'exact' : 'module'}-${describe(el).split(/[.#]/).slice(0, 2).join('-')}`;
          if (name === 'download') {
            const fname = fileName(kind, 'html');
            download(res.html, fname, 'text/html');
            stopPicker();
            toast(`<b>Saved</b> ${escText(fname)}<br>${escText(summary(res.stats))}`);
          } else {
            const ok = await copyText(res.html);
            stopPicker();
            toast(ok ? `<b>Copied</b> module HTML · ${escText(summary(res.stats))}` : 'Copy failed. Use Download instead.', !ok);
          }
        } catch (err) {
          ui.bar.classList.remove('busy');
          toast(`Capture failed: ${escText(err && err.message || err)}`, true, 8000);
        }
        break;
      }
      default:
    }
  }

  const PICK_EVENTS = ['click', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'dblclick', 'auxclick', 'contextmenu', 'touchstart', 'touchend'];

  function startPicker(options) {
    picker.options = { ...DEFAULT_OPTIONS, ...options };
    if (picker.active) return;
    ensureUi();
    picker.active = true; picker.locked = false; picker.current = null; picker.history = [];
    ui.bar.style.display = 'flex';
    ui.bar.classList.remove('busy', 'is-locked');
    addEventListener('mousemove', onMove, true);
    PICK_EVENTS.forEach((t) => addEventListener(t, swallow, { capture: true, passive: false }));
    addEventListener('keydown', onKey, true);
    addEventListener('scroll', onScroll, true);
    addEventListener('resize', onScroll, true);
    draw();
  }

  function stopPicker() {
    if (!picker.active) return;
    picker.active = false;
    removeEventListener('mousemove', onMove, true);
    PICK_EVENTS.forEach((t) => removeEventListener(t, swallow, { capture: true }));
    removeEventListener('keydown', onKey, true);
    removeEventListener('scroll', onScroll, true);
    removeEventListener('resize', onScroll, true);
    if (ui.host) {
      ui.bar.style.display = 'none';
      ui.box.style.display = ui.tag.style.display = 'none';
      if (ui.toastEl.style.display !== 'block') { ui.host.remove(); ui.host = null; ui.shadow = null; }
    }
  }

  // ───────────────────────── message handling ─────────────────────────

  async function run(action, options) {
    const opts = { ...DEFAULT_OPTIONS, ...(options || {}) };
    if (action === 'pick') {
      startPicker(opts);
      return { ok: true };
    }
    if (action === 'page') {
      toast('Capturing page…', false, 120_000);
      const res = await capturePage(opts);
      const fname = fileName('page', 'html');
      download(res.html, fname, 'text/html');
      toast(`<b>Saved</b> ${escText(fname)}<br>${escText(summary(res.stats))}`);
      return { ok: true, file: fname, summary: summary(res.stats), stats: res.stats };
    }
    if (action === 'tokens') {
      const tokens = extractTokens();
      const fname = fileName('design-tokens', 'json');
      download(JSON.stringify(tokens, null, 2), fname, 'application/json');
      toast(`<b>Saved</b> ${escText(fname)}<br>${tokens.colors.length} colors · ${tokens.typography.textStyles.length} text styles · ${Object.keys(tokens.cssVariables).length} CSS variables`);
      return { ok: true, file: fname };
    }
    return { ok: false, error: `Unknown action ${action}` };
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || msg.type !== 'uic-run') return false;
    run(msg.action, msg.options)
      .then(sendResponse)
      .catch((err) => {
        toast(`Capture failed: ${escText(err && err.message || err)}`, true, 8000);
        sendResponse({ ok: false, error: String(err && err.message || err) });
      });
    return true;
  });

  // Exposed for automated tests; returns HTML strings without downloading.
  window.__uiCapture = { capturePage, captureModule, extractTokens, startPicker, stopPicker };
})();
