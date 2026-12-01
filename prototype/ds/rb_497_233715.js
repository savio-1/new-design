const PAGES = ['497:233715','497:237687','497:230501'];
const EXT = ['VariableCollectionId:355b8b26d170844966949cb99e0348832abb53d3/218:169','VariableCollectionId:11507cbfa33604c14f842cf8ba1537093aeb3e4b/35:0'];
const loc = await figma.variables.getLocalVariablesAsync();
const byName = {}; loc.forEach(v => byName[v.name] = v);
const FIX = { 'Text/Teritiary': 'Text/Tertiary', 'Backgrounds/Type/bg-1': 'Backgrounds/Type/Default/bg-1', 'Backgrounds/Type/bg-2': 'Backgrounds/Type/Default/bg-2' };
const map = {}; const miss = new Set();
for (const cid of EXT) { const c = await figma.variables.getVariableCollectionByIdAsync(cid); if (!c) continue; for (const vid of c.variableIds) { const v = await figma.variables.getVariableByIdAsync(vid); if (!v) continue; let n = FIX[v.name] || v.name.replace(/- /g, '-'); const t = byName[n]; if (t) map[vid] = t; else miss.add(v.name); } }
const res = {}; const t0 = Date.now(); let fonts = 0;
const fixPaints = arr => { let ch = false; const out = arr.map(p => { const b = p.boundVariables && p.boundVariables.color; if (b && map[b.id]) { ch = true; return figma.variables.setBoundVariableForPaint(p, 'color', map[b.id]); } return p; }); return ch ? out : null; };
for (const pid of PAGES) {
  if (Date.now() - t0 > 40000) { res[pid] = 'skipped'; continue; }
  const pg = await figma.getNodeByIdAsync(pid); await pg.loadAsync();
  let n = 0; const todo = [];
  const walk = x => { todo.push(x); if (x.type === 'INSTANCE') return; if ('children' in x) for (const c of x.children) walk(c); };
  for (const c of pg.children) walk(c);
  for (const x of todo) {
    const inInst = x.type !== 'INSTANCE' && false;
    try {
      if (x.type === 'TEXT') {
        const segs = x.getStyledTextSegments(['fills']);
        const need = segs.some(s => s.fills.some(p => p.boundVariables && p.boundVariables.color && map[p.boundVariables.color.id]));
        if (need) { for (const f of x.getRangeAllFontNames(0, x.characters.length)) await figma.loadFontAsync(f); fonts++; for (const s of segs) { const np = fixPaints(s.fills); if (np) { x.setRangeFills(s.start, s.end, np); n++; } } }
      } else if ('fills' in x && Array.isArray(x.fills)) { const np = fixPaints(x.fills); if (np) { x.fills = np; n++; } }
      if ('strokes' in x && Array.isArray(x.strokes)) { const np = fixPaints(x.strokes); if (np) { x.strokes = np; n++; } }
      const bv = x.boundVariables || {};
      for (const [k, b] of Object.entries(bv)) { if (['fills', 'strokes', 'effects', 'textRangeFills', 'componentProperties'].includes(k) || Array.isArray(b)) continue; if (b && map[b.id] && x.type !== 'INSTANCE') { x.setBoundVariable(k, map[b.id]); n++; } }
    } catch (e) { res.err = res.err || []; if (res.err.length < 5) res.err.push(x.id + ' ' + String(e).slice(0, 100)); }
  }
  res[pg.name] = { nodes: todo.length, rebound: n, ms: Date.now() - t0 };
}
return { res, miss: [...miss], fonts };
