// UI Capture — service worker.
// 1. Fetches resources the page itself cannot read (cross-origin CSS, fonts,
//    images without CORS headers) and returns them as data: URLs.
// 2. Handles the keyboard shortcut that starts the module picker.

const MAX_RESOURCE_BYTES = 15 * 1024 * 1024;

function bytesToBase64(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function fetchResource(url, as) {
  const res = await fetch(url, { credentials: 'include', cache: 'force-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (as === 'text') return { ok: true, text: await res.text() };
  const buf = new Uint8Array(await res.arrayBuffer());
  if (buf.length > MAX_RESOURCE_BYTES) throw new Error('too large');
  const type = (res.headers.get('content-type') || 'application/octet-stream').split(';')[0].trim();
  return { ok: true, dataUrl: `data:${type};base64,${bytesToBase64(buf)}` };
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === 'uic-fetch') {
    fetchResource(msg.url, msg.as)
      .then(sendResponse)
      .catch((err) => sendResponse({ ok: false, error: String(err && err.message || err) }));
    return true; // async response
  }
  return false;
});

async function startOnTab(tabId, action) {
  await chrome.scripting.executeScript({ target: { tabId }, files: ['content/capture.js'] });
  const { options } = await chrome.storage.sync.get('options');
  await chrome.tabs.sendMessage(tabId, { type: 'uic-run', action, options: options || {} });
}

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command === 'pick-module' && tab && tab.id != null) {
    try { await startOnTab(tab.id, 'pick'); } catch (e) { console.warn('UI Capture:', e); }
  }
});
