
/* ══════════════════════════════════════════════════════════════
   VERSION LINEAGE · for the side panel
   Every version of an integration or model, newest first, joined by a
   line. Each one has a link to what uses it; the link opens that list.
   ══════════════════════════════════════════════════════════════ */
function lineage(kind, id, o = {}) {
  const vs = vers(kind, id), lt = latest(kind, id), deps = dependents(kind, id);
  const items = vs.slice().reverse();
  return `<div class="lx-lin" data-lin="${K(kind, id)}">${items.map((x, k) => {
    const users = deps.filter(d => d.usesV === x.v), live = x.v === lt.v, sel = o.sel === x.v, key = `${K(kind, id)}@${x.v}`;
    const counts = ORDER.filter(kk => users.some(u => u.kind === kk)).map(kk => plural(kk, users.filter(u => u.kind === kk).length));
    return `<div class="lx-lin__node${live ? ' is-live' : ''}${sel ? ' is-sel' : ''}${k === items.length - 1 ? ' is-first' : ''}" style="--i:${k}">
      <span class="lx-lin__dot"></span>
      <div class="lx-lin__b">
        <div class="lx-lin__t"><b class="lx-lin__tag">${esc(x.tag)}</b>${live ? '<span class="lx-lin__live">Live</span>' : ''}${k === items.length - 1 ? '<span class="lx-lin__origin cq-caption-reg">First version</span>' : ''}
          <span class="lx-lin__when cq-caption-reg">${esc(x.date)} · ${esc(x.by)}</span></div>
        <div class="lx-lin__note cq-body2-reg">${esc(x.note || 'Published')}</div>
        ${users.length
          ? `<button class="lx-lin__use cq-caption-med" data-linuse="${key}" aria-expanded="false">Used by ${users.length} · ${counts.join(', ')}<svg width="12" height="12" viewBox="0 0 16 16"><path d="M6 4l4 4-4 4" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
             <div class="lx-lin__list" data-linlist="${key}" hidden>${users.map(u => `
               <div class="lx-lin__u">${logoOf(u.kind, u.id)}<span class="nm"><b class="cq-body2-med">${esc(u.name)}</b><span class="cq-caption-reg">${LABEL[u.kind]} · ${esc(u.tag)}</span></span>
                 ${u.v === latest(u.kind, u.id).v ? '' : ''}<span class="lx-lin__k cq-caption-reg">uses ${esc(x.tag)}</span></div>`).join('')}</div>`
          : `<span class="lx-lin__none cq-caption-reg">Not used by any ${kind === 'integration' ? 'tool' : 'agent, tool or assistant'}</span>`}
      </div>
    </div>`;
  }).join('')}</div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-linuse]'); if (!b) return;
  e.stopPropagation();
  const list = b.parentElement.querySelector(`[data-linlist="${b.dataset.linuse}"]`); if (!list) return;
  const open = list.hidden;
  list.hidden = !open;
  b.classList.toggle('is-open', open);
  b.setAttribute('aria-expanded', String(open));
}, true);
