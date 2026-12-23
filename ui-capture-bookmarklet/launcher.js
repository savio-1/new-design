// UI Capture: no-install launcher (bookmarklet / DevTools console).
// Runs the extension's capture code directly in the page. build.js swaps the
// CAPTURE marker below for ../ui-capture-extension/content/capture.js.
(function () {
  if (!window.__uiCaptureRun) {
    let listener = null;
    // Stand-in for the extension APIs. Without the extension, cross-origin
    // files the page itself can't read stay as links instead of being embedded.
    const chrome = {
      runtime: {
        sendMessage: () => Promise.reject(new Error('standalone')),
        onMessage: { addListener: (fn) => { listener = fn; } },
      },
      storage: { sync: { set: async () => {}, get: async () => ({}) } },
    };
    /*__CAPTURE__*/
    window.__uiCaptureRun = (action, options) =>
      new Promise((resolve) => listener({ type: 'uic-run', action, options: options || {} }, null, resolve));
  }

  const existing = document.getElementById('uic-launcher');
  if (existing) { existing.remove(); return; } // clicking the favorite again closes the menu

  const host = document.createElement('uic-launcher');
  host.id = 'uic-launcher';
  host.setAttribute('data-uic-ui', '');
  host.style.cssText = 'all:initial;position:fixed;top:16px;right:16px;z-index:2147483647;display:block;';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    * { box-sizing: border-box; font-family: "Segoe UI", system-ui, -apple-system, sans-serif; }
    .panel { width: 270px; background: #fff; color: #111827; border: 1px solid #e5e7eb; border-radius: 12px; padding: 12px;
      box-shadow: 0 10px 30px rgba(17,24,39,.18), 0 2px 6px rgba(17,24,39,.08); display: grid; gap: 6px; font-size: 13px; }
    .hd { display: flex; align-items: center; justify-content: space-between; margin-bottom: 2px; }
    .hd b { font-size: 14px; }
    button { all: unset; cursor: pointer; display: flex; justify-content: space-between; align-items: center; gap: 8px;
      padding: 9px 11px; border-radius: 8px; background: #f3f4f6; font-weight: 600; font-size: 13px; color: #111827; }
    button:hover { background: #e5e7eb; }
    button.primary { background: #4f46e5; color: #fff; }
    button.primary:hover { background: #4338ca; }
    button.x { padding: 4px 8px; background: transparent; color: #6b7280; font-weight: 500; }
    kbd { font: 600 11px ui-monospace, Consolas, monospace; opacity: .7; }
    p { margin: 2px 0 0; color: #6b7280; font-size: 11.5px; line-height: 1.4; }
  </style>
  <div class="panel" role="dialog" aria-label="UI Capture">
    <div class="hd"><b>UI Capture</b><button class="x" data-a="close" title="Close (Esc)">✕</button></div>
    <button class="primary" data-a="pick">Pick a module <kbd>P</kbd></button>
    <button data-a="page">Capture whole page <kbd>W</kbd></button>
    <button data-a="tokens">Export design tokens <kbd>T</kbd></button>
    <button data-a="explore">Explore whole module (auto) <kbd>E</kbd></button>
    <p>Files are saved to Downloads. Use the keys to keep the platform's open menus and modals open.</p>
  </div>`;

  const keys = { p: 'pick', w: 'page', t: 'tokens', e: 'explore', escape: 'close' };
  const go = (action) => {
    host.remove();
    removeEventListener('keydown', onKey, true);
    if (action === 'explore') window.__uiCrawl.open();
    else if (action !== 'close') window.__uiCaptureRun(action, {});
  };
  function onKey(e) {
    const a = keys[e.key.toLowerCase()];
    if (!a || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    go(a);
  }
  addEventListener('keydown', onKey, true);
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) go(b.dataset.a);
  });
  // Keep "click outside closes it" handlers in the platform from reacting to the menu.
  ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'click'].forEach((t) => host.addEventListener(t, (e) => e.stopPropagation()));
  document.documentElement.appendChild(host);
})();
