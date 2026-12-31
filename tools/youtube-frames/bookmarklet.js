/* YouTube -> Claude frame grabber. Source for the Edge favourite; run `node build.js` after editing.
   YouTube enforces Trusted Types, so build DOM with createElement only (no innerHTML). */
(() => {
  const ID = 'yt-claude-frames';
  const old = document.getElementById(ID);
  if (old) { old.remove(); return; }

  const PER_SHEET = 12;
  const MAX_FRAMES = 60;
  let frames = [];
  let busy = false;
  let cancelled = false;

  /* Shorts keep several <video> elements around: use the one most visible on screen. */
  const getVideo = () => {
    const visible = v => {
      const r = v.getBoundingClientRect();
      return Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) *
        Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
    };
    return [...document.querySelectorAll('video')]
      .filter(v => v.videoWidth)
      .sort((a, b) => visible(b) - visible(a))[0];
  };
  if (!getVideo()) {
    alert('No playable video found. Open a YouTube video, press play, then click this favourite again.');
    return;
  }

  const fmt = s => {
    const t = Math.floor(s * 10 + 0.001);
    const sec = Math.floor(t / 10);
    const p = n => String(n).padStart(2, '0');
    const h = Math.floor(sec / 3600);
    return (h ? h + ':' : '') + p(Math.floor(sec / 60) % 60) + ':' + p(sec % 60) + '.' + (t % 10);
  };
  const parse = str => {
    const parts = str.trim().split(':').map(Number);
    if (!str.trim() || parts.some(n => !Number.isFinite(n) || n < 0)) throw Error('Write times like 0:05 or 1:23.5');
    return parts.reduce((a, n) => a * 60 + n, 0);
  };
  const title = () => document.title.replace(/^\(\d+\)\s*/, '').replace(/ - YouTube$/, '');
  const link = () => {
    const id = new URL(location.href).searchParams.get('v');
    return id ? 'https://youtu.be/' + id : location.origin + location.pathname;
  };
  const slug = () => title().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 50) || 'youtube';
  const toBlob = (canvas, type, q) => new Promise((ok, no) =>
    canvas.toBlob(b => b ? ok(b) : no(Error('The browser could not export this frame')), type, q));
  const wait = ms => new Promise(r => setTimeout(r, ms));

  const checkAd = () => {
    if (document.querySelector('.html5-video-player.ad-showing')) throw Error('An ad is playing. Try again once it ends.');
  };

  const grab = async v => {
    checkAd();
    const c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    const time = v.currentTime;
    c.getContext('2d').drawImage(v, 0, 0);
    frames.push({ time, w: c.width, h: c.height, blob: await toBlob(c, 'image/jpeg', 0.92) });
  };

  const seek = async (v, t) => {
    const until = Date.now() + 20000;
    v.currentTime = t;
    await wait(60);
    while (v.seeking || v.readyState < 2) {
      if (cancelled) return;
      if (Date.now() > until) throw Error('The video stopped loading at ' + fmt(t));
      await wait(50);
    }
    await wait(120); /* let the new frame reach the screen */
  };

  const makeSheet = async list => {
    const portrait = list[0].h > list[0].w;
    const cols = Math.min(list.length, portrait ? 6 : list.length <= 4 ? 2 : 3);
    const cw = Math.floor((list.length === 1 && portrait ? 1080 : 1920) / cols);
    const ch = Math.round(cw * list[0].h / list[0].w);
    const bar = 34;
    const head = 72;
    const c = document.createElement('canvas');
    c.width = cw * cols;
    c.height = head + Math.ceil(list.length / cols) * (ch + bar);
    const g = c.getContext('2d');
    g.fillStyle = '#111';
    g.fillRect(0, 0, c.width, c.height);
    g.textBaseline = 'middle';
    g.fillStyle = '#fff';
    g.font = '600 26px Segoe UI, sans-serif';
    g.fillText(title(), 14, 24, c.width - 28);
    g.fillStyle = '#aaa';
    g.font = '20px Segoe UI, sans-serif';
    g.fillText(link(), 14, 54, c.width - 28);
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      const x = (i % cols) * cw;
      const y = head + Math.floor(i / cols) * (ch + bar);
      const bmp = await createImageBitmap(f.blob);
      const k = Math.min((cw - 4) / f.w, ch / f.h);
      g.imageSmoothingQuality = 'high';
      g.drawImage(bmp, x + (cw - f.w * k) / 2, y + (ch - f.h * k) / 2, f.w * k, f.h * k);
      bmp.close();
      g.fillStyle = '#ffd84d';
      g.font = '600 20px Consolas, monospace';
      g.fillText('#' + f.n + '  ' + fmt(f.time), x + 12, y + ch + bar / 2);
    }
    return toBlob(c, 'image/png');
  };

  const save = (blob, name) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };

  /* ---------- panel ---------- */
  const el = (tag, props, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids);
    return e;
  };
  const host = el('div', { id: ID });
  host.style.cssText = 'position:fixed;top:72px;right:16px;z-index:2147483647';
  /* Stop YouTube treating typed digits as player shortcuts. */
  ['keydown', 'keyup', 'keypress'].forEach(t => host.addEventListener(t, e => e.stopPropagation()));
  const root = host.attachShadow({ mode: 'open' });
  const css = new CSSStyleSheet();
  css.replaceSync(`
    .p{width:300px;max-height:calc(100vh - 110px);overflow:auto;box-sizing:border-box;padding:14px;background:#181818;color:#f1f1f1;
      border:1px solid #444;border-radius:12px;font:14px/1.4 "Segoe UI",sans-serif;box-shadow:0 8px 30px #0008}
    .r{display:flex;gap:8px;align-items:end;margin-top:10px}
    .r>*{flex:1;min-width:0}
    b{font-size:15px}
    label{font-size:12px;color:#bbb}
    input{display:block;width:100%;box-sizing:border-box;margin-top:3px;padding:6px 8px;background:#0c0c0c;color:#fff;border:1px solid #555;border-radius:6px;font:inherit}
    button{padding:8px;border:0;border-radius:6px;background:#3a3a3a;color:#fff;font:inherit;cursor:pointer}
    button:hover{background:#4a4a4a}
    button:disabled{opacity:.45;cursor:default}
    button:focus-visible,input:focus-visible{outline:2px solid #ffd84d;outline-offset:1px}
    .m{background:#ffd84d;color:#111;font-weight:600}
    .m:hover{background:#ffe48a}
    .x{flex:0 0 32px}
    .s{margin-top:10px;font-size:13px;color:#ccc;min-height:18px}
    .s.e{color:#ff9d8a}
    img{display:block;width:100%;margin-top:12px;border-radius:6px}
  `);
  root.adoptedStyleSheets = [css];

  const duration = getVideo().duration;
  const from = el('input', { value: '0:00' });
  const to = el('input', { value: Number.isFinite(duration) ? fmt(duration) : '' });
  const count = el('input', { type: 'number', min: 1, max: MAX_FRAMES, value: 12 });
  const status = el('div', { className: 's' });
  status.setAttribute('role', 'status');
  const sheets = el('div');
  const say = (msg, isError) => {
    status.textContent = msg;
    status.className = isError ? 's e' : 's';
  };
  const button = (text, onclick, className = '') => el('button', { textContent: text, onclick, className });

  let previews = [];
  const render = async () => {
    previews.forEach(u => URL.revokeObjectURL(u));
    previews = [];
    sheets.replaceChildren();
    frames.sort((a, b) => a.time - b.time).forEach((f, i) => { f.n = i + 1; });
    for (let i = 0; i < frames.length; i += PER_SHEET) {
      const blob = await makeSheet(frames.slice(i, i + PER_SHEET));
      const n = i / PER_SHEET + 1;
      const src = URL.createObjectURL(blob);
      previews.push(src);
      sheets.append(
        el('img', { src, alt: 'Contact sheet ' + n }),
        el('div', { className: 'r' },
          button('Copy sheet', async () => {
            try {
              await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
              say('Copied. Paste into Claude with Ctrl+V.');
            } catch (e) { say('Copy was blocked. Use Save sheet instead.', true); }
          }, 'm'),
          button('Save sheet', () => save(blob, slug() + '-sheet-' + n + '.png'))));
    }
    if (frames.length) {
      sheets.append(el('div', { className: 'r' },
        button('Save each frame', () => run(async () => {
          for (const f of frames) {
            save(f.blob, slug() + '-' + String(f.n).padStart(2, '0') + '-' + fmt(f.time).replace(/[:.]/g, '_') + '.jpg');
            await wait(250);
          }
          say('Saved ' + frames.length + ' frames. If Edge asks, allow multiple downloads.');
        })),
        button('Clear', () => run(async () => { frames = []; await render(); say('Cleared.'); }))));
    }
  };
  const done = () => {
    const f = frames[frames.length - 1];
    say(frames.length + ' frame' + (frames.length === 1 ? '' : 's') + ' at ' + f.w + '×' + f.h +
      (Math.min(f.w, f.h) < 700 ? '. For sharper frames, raise the quality in the player settings and grab again.' : '.'));
  };

  const run = async job => {
    if (busy) return;
    busy = true;
    cancelled = false;
    root.querySelectorAll('button:not(.x)').forEach(b => { b.disabled = true; });
    try { await job(); } catch (e) { say(e.message, true); }
    busy = false;
    root.querySelectorAll('button').forEach(b => { b.disabled = false; });
  };

  const grabOne = () => run(async () => {
    const v = getVideo();
    if (!v) throw Error('No video is loaded.');
    if (frames.length >= MAX_FRAMES) throw Error('Limit of ' + MAX_FRAMES + ' frames reached. Clear first.');
    await grab(v);
    await render();
    done();
  });

  const grabMany = () => run(async () => {
    const v = getVideo();
    if (!v) throw Error('No video is loaded.');
    checkAd();
    if (!Number.isFinite(v.duration)) throw Error('Live streams only support Grab this frame.');
    const a = parse(from.value);
    const b = Math.min(parse(to.value), v.duration - 0.1);
    const n = Math.round(Number(count.value));
    if (!(n >= 1 && n <= MAX_FRAMES)) throw Error('Frames must be between 1 and ' + MAX_FRAMES + '.');
    if (b <= a) throw Error('"To" must be later than "From".');
    const back = v.currentTime;
    const playing = !v.paused;
    const previous = frames;
    frames = [];
    v.pause();
    try {
      for (let i = 0; i < n && !cancelled; i++) {
        say('Grabbing ' + (i + 1) + ' of ' + n + '…');
        await seek(v, n === 1 ? a : a + (b - a) * i / (n - 1));
        if (!cancelled) await grab(v);
      }
    } finally {
      if (!frames.length) frames = previous;
      v.currentTime = back;
      if (playing) v.play().catch(() => {});
    }
    if (cancelled) return;
    await render();
    done();
  });

  const now = input => () => { const v = getVideo(); if (v) input.value = fmt(v.currentTime); };
  root.append(el('div', { className: 'p' },
    el('div', { className: 'r', style: 'margin:0;align-items:center' },
      el('b', { textContent: 'Frames for Claude' }),
      (() => {
        const x = button('✕', () => { cancelled = true; host.remove(); }, 'x');
        x.setAttribute('aria-label', 'Close');
        return x;
      })()),
    el('div', { className: 'r' }, button('Grab this frame', grabOne)),
    el('div', { className: 'r' }, el('label', {}, 'From', from), el('label', {}, 'To', to), el('label', {}, 'Frames', count)),
    el('div', { className: 'r' }, button('From = now', now(from)), button('To = now', now(to))),
    el('div', { className: 'r' }, button('Grab frames across range', grabMany, 'm')),
    status, sheets));
  document.documentElement.append(host);
})();
