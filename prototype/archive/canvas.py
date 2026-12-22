"""Builder canvases.

- Dots: thin, and the same size at every zoom. On the automation builder the dot layer no longer
  scales with the stage; its spacing and offset follow pan and zoom instead.
- Automation connectors: from the bottom-centre of one block exactly to the top-centre of the
  next, a solid arrowhead touching the target, an S-curve when blocks aren't lined up, and
  updated in place (no flicker) whenever a block moves.
- Hold and drag: any block on the automation canvas can be dragged; its wires follow. Empty
  canvas still pans. Hover and press states ease instead of jumping.
"""

THIN = "radial-gradient(circle, var(--canvas-dots) .7px, transparent 1px)"

AB_CSS = """<style id="cqCanvasCss">
.dots { inset: 0 !important; transform: none !important; transition: none !important; pointer-events: none; background-image: %s !important; }
.builder-canvas { background-image: %s !important; }
.wire-arrow { stroke-width: 1.25; stroke-linecap: butt; }
.node { cursor: grab; }
.node .node-port, .node button, .node input, .node textarea { cursor: pointer; }
.node.is-dragging { cursor: grabbing; z-index: 30; transition: none !important; }
.node.is-dragging > .card-node, .node.is-dragging > .node-start { box-shadow: var(--elev-hover), 0 14px 32px rgba(0, 0, 0, .16); }
.canvas.node-dragging, .canvas.node-dragging * { cursor: grabbing !important; user-select: none; }
.node-start { transition: border-color .2s var(--ease), box-shadow .2s var(--ease), transform .16s var(--ease); }
.node-start:hover { box-shadow: var(--elev-hover); }
.card-node:hover { transform: none; }
.node:not(.is-dragging) > .card-node:active, .node:not(.is-dragging) > .node-start:active { transform: scale(.985); }
/* view-only: blocks can still be hovered and moved; nothing else on them reacts until Edit */
.frame.ae-view .stage .node { pointer-events: auto; }
.frame.ae-view .stage .node-port, .frame.ae-view .stage .node button { display: none !important; }
</style>
""" % (THIN, THIN)

MARKERS = """<marker id="cqArrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
      <path d="M0 1.2 L10 5 L0 8.8 Z" style="fill: var(--wire)"/>
    </marker>
    <marker id="cqArrowBlue" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
      <path d="M0 1.2 L10 5 L0 8.8 Z" style="fill: var(--blue-500, #0d99ff)"/>
    </marker>
    <marker id="chevronHead" """

CONNECT = r"""/* a block's box in stage units */
function stageBoxOf(el){
  const s = stageEl.getBoundingClientRect(), r = el.getBoundingClientRect(), z = (typeof zoomLevel === 'number' && zoomLevel) || 1;
  return { x: (r.left - s.left) / z, y: (r.top - s.top) / z, w: r.width / z, h: r.height / z };
}
/* bottom-centre of one block to the top-centre of the next; an S-curve when they don't line up */
function wireD(fromEl, toEl){
  const f = stageBoxOf(fromEl), t = stageBoxOf(toEl);
  const a = { x: f.x + f.w / 2, y: f.y + f.h }, b = { x: t.x + t.w / 2, y: t.y };
  if (Math.abs(b.x - a.x) < 4 && b.y > a.y) return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${a.x.toFixed(1)} ${b.y.toFixed(1)}`;
  const dy = b.y - a.y, k = dy > 0 ? Math.max(14, dy / 2) : Math.min(140, 40 - dy / 2);
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} C${a.x.toFixed(1)} ${(a.y + k).toFixed(1)} ${b.x.toFixed(1)} ${(b.y - k).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}
function connectArrow(fromEl, toEl){
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('class', 'wire-arrow');
  path.setAttribute('d', wireD(fromEl, toEl));
  path.setAttribute('marker-end', 'url(#cqArrow)');
  $('#wires').appendChild(path);
  requestAnimationFrame(() => path.classList.add('show'));
  return path;
}
"""

AB_JS = r"""/* cq canvas: constant dots, block dragging */
(function () {
  /* dots: fixed size; spacing and offset follow the stage's pan and zoom, frame by frame while it animates */
  var BASE = 16;
  function paint() {
    var tr = getComputedStyle(stageEl).transform, m = new DOMMatrixReadOnly(tr && tr !== 'none' ? tr : undefined);
    var g = BASE * (m.a || 1);
    while (g < 12) g *= 2;
    while (g > 36) g /= 2;
    dotsEl.style.backgroundSize = g + 'px ' + g + 'px';
    dotsEl.style.backgroundPosition = (((m.e % g) + g) % g) + 'px ' + (((m.f % g) + g) % g) + 'px';
  }
  var until = 0, raf = 0;
  function loop() { paint(); raf = performance.now() < until ? requestAnimationFrame(loop) : 0; }
  new MutationObserver(function () { until = performance.now() + 450; if (!raf) raf = requestAnimationFrame(loop); })
    .observe(stageEl, { attributes: true, attributeFilter: ['style'] });
  paint(); addEventListener('resize', paint);

  /* hold and drag a block; its wires follow. A drag never counts as a click. */
  var drag = null, swallow = 0;
  stageEl.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || (typeof connecting !== 'undefined' && connecting)) return;
    var node = e.target.closest('.node');
    if (!node || e.target.closest('.node-port, button, input, textarea, select, a, [contenteditable="true"]')) return;
    drag = { node: node, x: e.clientX, y: e.clientY, l: parseFloat(node.style.left) || 0, t: parseFloat(node.style.top) || 0, on: false };
  });
  addEventListener('pointermove', function (e) {
    if (!drag) return;
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return;
      drag.on = true; drag.node.classList.add('is-dragging'); canvasEl.classList.add('node-dragging');
    }
    var z = (typeof zoomLevel === 'number' && zoomLevel) || 1;
    drag.node.style.left = (drag.l + (e.clientX - drag.x) / z) + 'px';
    drag.node.style.top = (drag.t + (e.clientY - drag.y) / z) + 'px';
    if (typeof redrawEdges === 'function') redrawEdges();
    if (typeof positionNodeUI === 'function') positionNodeUI();
  });
  function end() {
    if (!drag) return;
    if (drag.on) { swallow = performance.now(); drag.node.classList.remove('is-dragging'); canvasEl.classList.remove('node-dragging'); }
    drag = null;
  }
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  addEventListener('click', function (e) {
    if (performance.now() - swallow < 350) { e.preventDefault(); e.stopImmediatePropagation(); swallow = 0; return; }
    /* view-only: a click on a block doesn't select it */
    var fr = document.getElementById('frame');
    if (fr && fr.classList.contains('ae-view') && e.target.closest && e.target.closest('#stage .node')) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
})();
"""

AB_END = "else { aeRender(); parent.postMessage({ cqThemeRequest: true }, '*'); }   /* ask for the shared state rather than wait for it */\n"


def apply(s, sub, before_last, page):
    if page == 'automation-builder':
        a = s.index('function connectArrow(fromEl, toEl){')
        b = s.index('  return path;\n}\n', a) + len('  return path;\n}\n')
        s = s[:a] + CONNECT + s[b:]
        s = sub(s, "  edges.forEach(e => { e.path.remove(); e.path = connectArrow(anchorOf(e.from), anchorOf(e.to)); });",
                "  edges.forEach(e => e.path.setAttribute('d', wireD(anchorOf(e.from), anchorOf(e.to))));", page)
        s = sub(s, '<marker id="chevronHead" ', MARKERS, page)
        s = sub(s, "tempPath.setAttribute('marker-end', 'url(#chevronHeadBlue)');", "tempPath.setAttribute('marker-end', 'url(#cqArrowBlue)');", page)
        s = AB_CSS + s
        s = sub(s, AB_END, AB_END + AB_JS, page)
    elif page == 'agents':
        s = s.replace("background-image: radial-gradient(var(--strokes-line-1) 1px, transparent 1px); background-size: 16px 16px;",
                      "background-image: radial-gradient(circle, var(--strokes-canvas-dots, var(--strokes-line-1)) .7px, transparent 1px); background-size: 16px 16px;")
    if page in ('agents', 'assistants'):
        s = s.replace("background-image: radial-gradient(circle, var(--strokes-canvas-dots) 1px, transparent 1.2px); background-size: 20px 20px;",
                      "background-image: radial-gradient(circle, var(--strokes-canvas-dots) .7px, transparent 1px); background-size: 20px 20px;")
        s = s.replace("background-image: radial-gradient(var(--strokes-line-1) 1px, transparent 1px); background-size: 16px 16px;",
                      "background-image: radial-gradient(circle, var(--strokes-canvas-dots, var(--strokes-line-1)) .7px, transparent 1px); background-size: 16px 16px;")
    return s
