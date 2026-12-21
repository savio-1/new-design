const DEFAULTS = { moduleMode: 'editable', embedAssets: true, lockWidth: true, includeShadow: true };
const statusEl = document.getElementById('status');

function setStatus(text, kind) {
  statusEl.textContent = text;
  statusEl.className = kind || '';
}

async function loadOptions() {
  const { options } = await chrome.storage.sync.get('options');
  return { ...DEFAULTS, ...(options || {}) };
}

async function saveOptions() {
  const opts = {
    moduleMode: document.querySelector('input[name="moduleMode"]:checked').value,
    embedAssets: document.querySelector('input[name="embedAssets"]').checked,
    lockWidth: document.querySelector('input[name="lockWidth"]').checked,
    includeShadow: document.querySelector('input[name="includeShadow"]').checked,
  };
  await chrome.storage.sync.set({ options: opts });
  return opts;
}

async function activeTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function stamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

async function run(action) {
  const tab = await activeTab();
  if (!tab || tab.id == null) throw new Error('No active tab.');

  if (action === 'screenshot') {
    const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
    const host = (() => { try { return new URL(tab.url).hostname.split('.')[0]; } catch { return 'page'; } })();
    await chrome.downloads.download({ url: dataUrl, filename: `${host}_screenshot_${stamp()}.png` });
    return { ok: true, summary: 'Screenshot saved to Downloads.' };
  }

  const options = await saveOptions();
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content/capture.js'] });
  if (action === 'pick') {
    await chrome.tabs.sendMessage(tab.id, { type: 'uic-run', action, options });
    window.close(); // hand the page over to the picker
    return { ok: true };
  }
  return chrome.tabs.sendMessage(tab.id, { type: 'uic-run', action, options });
}

document.querySelectorAll('.action').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const action = btn.dataset.action;
    document.querySelectorAll('.action').forEach((b) => { b.disabled = true; });
    setStatus(action === 'page' ? 'Capturing page… large pages can take a little while.' : 'Working…');
    try {
      const res = await run(action);
      if (res && res.ok) {
        setStatus(res.file ? `Saved ${res.file}${res.summary ? ` · ${res.summary}` : ''}` : (res.summary || 'Done.'), 'ok');
      } else {
        setStatus((res && res.error) || 'Something went wrong.', 'err');
      }
    } catch (err) {
      const msg = String(err && err.message || err);
      setStatus(/Cannot access|cannot be scripted|chrome:|edge:|extensions gallery/i.test(msg)
        ? 'This page cannot be captured (browser or store pages are off-limits to extensions).'
        : msg, 'err');
    } finally {
      document.querySelectorAll('.action').forEach((b) => { b.disabled = false; });
    }
  });
});

(async () => {
  const opts = await loadOptions();
  document.querySelector(`input[name="moduleMode"][value="${opts.moduleMode}"]`).checked = true;
  for (const k of ['embedAssets', 'lockWidth', 'includeShadow']) document.querySelector(`input[name="${k}"]`).checked = !!opts[k];
  document.querySelectorAll('input').forEach((i) => i.addEventListener('change', saveOptions));
})();
