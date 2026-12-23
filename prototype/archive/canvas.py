"""Builder canvases, modelled on the beautifului.dev flowchart. Our cards keep their own structure.

- Dots: 1px dots on a 22px grid in the canvas-dot colour. On the automation builder they stay the
  same size at every zoom; only their spacing and offset follow pan and zoom.
- Connectors: a smooth curve from the bottom-centre of one block to the top-centre of the next,
  vertical at both ends, 1.25px, in the same faint colour as the dots, with no arrowhead.
  Wires of a hovered block darken. Updated in place while a block moves.
- Movement: hold any block and it follows the pointer 1:1, wires and all; the block you move
  comes to the front and stays there. Empty canvas pans. Hover lifts the card's shadow (150ms).
"""

DOTS = "radial-gradient(circle, var(--canvas-dots) 1px, transparent 1.25px)"
DOTS_AS = "radial-gradient(circle, var(--strokes-canvas-dots, var(--strokes-line-1)) 1px, transparent 1.25px)"

AB_CSS = """<style id="cqCanvasCss">
.dots { inset: 0 !important; transform: none !important; transition: none !important; pointer-events: none; background-image: %s !important; }
.builder-canvas { background-image: %s !important; background-size: 22px 22px !important; }
#wires .wire-arrow { stroke: var(--canvas-dots); stroke-width: 1.25px; vector-effect: non-scaling-stroke; stroke-linecap: round; transition: opacity .5s var(--ease), stroke .15s ease; }
.node { cursor: pointer; touch-action: none; }
.node.is-dragging { transition: none !important; }
.canvas.node-dragging, .canvas.node-dragging * { cursor: grabbing !important; user-select: none; }
.card-node, .node-start { transition: border-color .15s ease, box-shadow .15s ease !important; }
.card-node:hover, .node-start:hover { transform: none; box-shadow: var(--elev-hover); }
/* light mode: a subtle grey ground so white cards stand off it */
:root[data-theme="light"] .canvas, :root[data-theme="light"] .builder-canvas { background-color: var(--grey-150, #f0f0f0); }
@media (prefers-color-scheme: light) { :root:not([data-theme="dark"]) .canvas, :root:not([data-theme="dark"]) .builder-canvas { background-color: var(--grey-150, #f0f0f0); } }
/* view-only: blocks can still be hovered and moved; nothing else on them reacts until Edit */
.frame.ae-view .stage .node { pointer-events: auto; }
.frame.ae-view .stage .node-port, .frame.ae-view .stage .node button { display: none !important; }
</style>
""" % (DOTS, DOTS)

CONNECT = r"""/* a block's box in stage units */
function stageBoxOf(el){
  const s = stageEl.getBoundingClientRect(), r = el.getBoundingClientRect(), z = (typeof zoomLevel === 'number' && zoomLevel) || 1;
  return { x: (r.left - s.left) / z, y: (r.top - s.top) / z, w: r.width / z, h: r.height / z };
}
/* a curve that leaves and arrives vertically */
function curveD(a, b){
  const k = Math.max(24, Math.abs(b.y - a.y) * 0.55), f = v => v.toFixed(1);
  return `M ${f(a.x)} ${f(a.y)} C ${f(a.x)} ${f(a.y + k)}, ${f(b.x)} ${f(b.y - k)}, ${f(b.x)} ${f(b.y)}`;
}
/* bottom-centre of one block to the top-centre of the next */
function wireD(fromEl, toEl){
  const f = stageBoxOf(fromEl), t = stageBoxOf(toEl);
  const a = { x: f.x + f.w / 2, y: f.y + f.h }, b = { x: t.x + t.w / 2, y: t.y };
  if (Math.abs(b.x - a.x) < 4) a.x = b.x = (a.x + b.x) / 2;   /* near-aligned: draw it straight */
  return curveD(a, b);
}
function connectArrow(fromEl, toEl){
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('class', 'wire-arrow');
  path.setAttribute('d', wireD(fromEl, toEl));
  $('#wires').appendChild(path);
  requestAnimationFrame(() => path.classList.add('show'));
  return path;
}
"""

AB_JS = r"""/* cq canvas: constant dots, block dragging */
(function () {
  /* dots: fixed size; spacing and offset follow the stage's pan and zoom, frame by frame while it animates */
  var BASE = 22;
  function paint() {
    var tr = getComputedStyle(stageEl).transform, m = new DOMMatrixReadOnly(tr && tr !== 'none' ? tr : undefined);
    var g = BASE * (m.a || 1);
    while (g < 14) g *= 2;
    while (g > 44) g /= 2;
    dotsEl.style.backgroundSize = g + 'px ' + g + 'px';
    dotsEl.style.backgroundPosition = (((m.e % g) + g) % g) + 'px ' + (((m.f % g) + g) % g) + 'px';
  }
  var until = 0, raf = 0;
  function loop() { paint(); raf = performance.now() < until ? requestAnimationFrame(loop) : 0; }
  new MutationObserver(function () { until = performance.now() + 450; if (!raf) raf = requestAnimationFrame(loop); })
    .observe(stageEl, { attributes: true, attributeFilter: ['style'] });
  paint(); addEventListener('resize', paint);

  /* a hovered block's wires darken */
  var hot = null;
  function heat(node) {
    if (node === hot) return; hot = node;
    edges.forEach(function (e) { e.path.classList.toggle('hot', !!node && (e.from === node || e.to === node)); });
  }
  stageEl.addEventListener('pointerover', function (e) { heat(e.target.closest('.node')); });
  stageEl.addEventListener('pointerleave', function () { if (!drag) heat(null); });

  /* hold and drag a block: it follows the pointer 1:1 and comes to the front. A drag never counts as a click. */
  var drag = null, swallow = 0, zTop = 20;
  stageEl.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || (typeof connecting !== 'undefined' && connecting)) return;
    var node = e.target.closest('.node');
    if (!node || e.target.closest('.node-port, button, input, textarea, select, a, [contenteditable="true"]')) return;
    drag = { node: node, x: e.clientX, y: e.clientY, l: parseFloat(node.style.left) || 0, t: parseFloat(node.style.top) || 0, on: false };
  });
  addEventListener('pointermove', function (e) {
    if (!drag) return;
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 3) return;
      drag.on = true; drag.node.style.zIndex = ++zTop;
      drag.node.classList.add('is-dragging'); canvasEl.classList.add('node-dragging'); heat(drag.node);
    }
    var z = (typeof zoomLevel === 'number' && zoomLevel) || 1;
    drag.node.style.left = (drag.l + (e.clientX - drag.x) / z) + 'px';
    drag.node.style.top = (drag.t + (e.clientY - drag.y) / z) + 'px';
    redrawEdges();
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

LIGHT_AS = """<style id="cqCanvasLight">
:root[data-mode="light"] .ag-canvas, :root[data-mode="light"] .asb-canvas { background-color: var(--grey-150, #f0f0f0); }
svg.ag-wires path, svg.asb-wires path { stroke: var(--strokes-canvas-dots); stroke-width: 1.25px; opacity: 1; vector-effect: non-scaling-stroke; stroke-linecap: round; }
svg.asb-wires path.is-on { stroke: var(--strokes-type-focus); }
</style>
"""

# the same soft curves as the automation builder; these builders keep their fixed layout (no dragging)
AG_ELBOW_OLD = """  const elbow = (x1, y1, x2, y2) => {
    if (Math.abs(y1 - y2) < 2) return `M${x1} ${y1}L${x2} ${y2}`;
    const mx = (x1 + x2) / 2, s = y2 > y1 ? 1 : -1;
    return `M${x1} ${y1}L${mx - r} ${y1}Q${mx} ${y1} ${mx} ${y1 + r * s}L${mx} ${y2 - r * s}Q${mx} ${y2} ${mx + r} ${y2}L${x2} ${y2}`;
  };
"""
AG_ELBOW_NEW = """  const elbow = (x1, y1, x2, y2) => {   /* leaves and arrives level, like the automation wires turned on their side */
    if (Math.abs(y1 - y2) < 2) return `M${x1} ${y1}L${x2} ${y2}`;
    const k = Math.max(24, Math.abs(x2 - x1) * 0.55);
    return `M${x1} ${y1}C${x1 + k} ${y1} ${x2 - k} ${y2} ${x2} ${y2}`;
  };
"""
AS_WIRE_OLD = """  ctx: 'M420 119 V270', model: 'M213 207 V224 Q213 240 229 240 H404 Q420 240 420 256 V270', de: 'M635 207 V224 Q635 240 619 240 H436 Q420 240 420 256 V270',
  tools: 'M341 400 H406 Q420 400 420 386', skills: 'M508 401 H434 Q420 401 420 387', guards: 'M420 358 V499'
"""
AS_WIRE_NEW = """  ctx: 'M420 119 V270', model: 'M213 207 C213 241.7 420 235.3 420 270', de: 'M635 207 C635 241.7 420 235.3 420 270',
  tools: 'M420 327 C420 385 380 400 341 400', skills: 'M420 327 C420 385 460 401 508 401', guards: 'M420 327 V499'
"""
AS_STUB_OLD = """ + `<path d="M420 327 V358" class="${on === 'guards' ? 'is-on' : ''}"/>`"""

AB_END = "else { aeRender(); parent.postMessage({ cqThemeRequest: true }, '*'); }   /* ask for the shared state rather than wait for it */\n"
TEMP_OLD = "  connecting.tempPath.setAttribute('d', `M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${b.x.toFixed(1)} ${b.y.toFixed(1)}`);"


def apply(s, sub, before_last, page):
    if page == 'automation-builder':
        a = s.index('function connectArrow(fromEl, toEl){')
        b = s.index('  return path;\n}\n', a) + len('  return path;\n}\n')
        s = s[:a] + CONNECT + s[b:]
        s = sub(s, "  edges.forEach(e => { e.path.remove(); e.path = connectArrow(anchorOf(e.from), anchorOf(e.to)); });",
                "  edges.forEach(e => e.path.setAttribute('d', wireD(anchorOf(e.from), anchorOf(e.to))));", page)
        s = sub(s, "  tempPath.setAttribute('marker-end', 'url(#chevronHeadBlue)');\n", "", page)
        s = sub(s, TEMP_OLD, "  connecting.tempPath.setAttribute('d', curveD(a, b));", page)
        s = AB_CSS + s
        s = sub(s, AB_END, AB_END + AB_JS, page)
    if page in ('agents', 'assistants'):
        s = LIGHT_AS + s
        assert s.count(AG_ELBOW_OLD) == 1, page; s = s.replace(AG_ELBOW_OLD, AG_ELBOW_NEW)
        if page == 'assistants':
            for o, n in ((AS_WIRE_OLD, AS_WIRE_NEW), (AS_STUB_OLD, '')):
                assert s.count(o) == 1, o; s = s.replace(o, n)
        s = s.replace("background-image: radial-gradient(circle, var(--strokes-canvas-dots) 1px, transparent 1.2px); background-size: 20px 20px;",
                      "background-image: %s; background-size: 22px 22px;" % DOTS_AS)
        s = s.replace("background-image: radial-gradient(var(--strokes-line-1) 1px, transparent 1px); background-size: 16px 16px;",
                      "background-image: %s; background-size: 22px 22px;" % DOTS_AS)
    return s
