/* ══════════════════════════════════════════════════════════════
   MOTION — publishing should feel like something happened.
   1. the Publish button works, then confirms
   2. a short "published" moment; the item's row flashes, its tag bumps
   3. the platform notices who uses it, counts them in, and asks
   ══════════════════════════════════════════════════════════════ */
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, REDUCED ? Math.min(ms, 80) : ms));
const CHECK_SVG = '<svg class="lx-chk" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3.5 8.5l3 3 6-7" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function buttonPublish(btn, fn, label = 'Publishing…') {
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
  const box = $id('lxMoment');
  const sparks = Array.from({ length: 10 }, (_, i) => `<i style="--a:${i * 36}deg;--d:${(i % 3) * 40}ms"></i>`).join('');
  box.innerHTML = `
    <div class="lx-mo__card">
      <span class="lx-mo__seal">${sparks}<svg viewBox="0 0 64 64" width="64" height="64"><circle class="ring" cx="32" cy="32" r="27"/><path class="tick" d="M20 33.5l8 8 16-18"/></svg></span>
      <span class="lx-mo__t"><b class="cq-body1-med">Published</b><span class="cq-body2-reg">${esc(name || nameOf(kind, id))} <span class="lx-mo__tag">${esc(tag || latest(kind, id).tag)}</span></span></span>
    </div>`;
  box.classList.remove('is-out');
  box.classList.add('is-on');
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
  $id('lxNoX').onclick = () => { closeNotice(); o.onLater && o.onLater(); };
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
    $id('lxNoLater').onclick = () => { closeNotice(); toast(`No problem. You can update them later from ${name}.`); o.onLater && o.onLater(); };
  });
  return true;
}
