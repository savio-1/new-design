/* ══ Assistants · landing → New assistant → builder → publish → chat ══
   Figma "Assistants- Builder" (6399:205917). One module: the landing grid
   lives in #pgRoot; the builder covers the window (as in Figma, no rail);
   the chat sits over the page frame so the rail stays. */
(function () {
const L = window.LX, A = window.AG_ASSETS || {}, root = document.getElementById('pgRoot');
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const $ = (s, r = document) => r.querySelector(s);
const ds = (n, s = 20) => `<svg class="cq-ic" width="${s}" height="${s}" viewBox="0 0 ${n.startsWith('t-') ? 24 : 20} ${n.startsWith('t-') ? 24 : 20}" aria-hidden="true"><use href="#ds-${n}"/></svg>`;
const sv = (d, s = 16, w = 1.5) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
/* icons the design-system sprite has no symbol for (Tabler outlines, as in Figma) */
const I = {
  chevL: s => sv('<path d="M15 6l-6 6 6 6"/>', s), chevD: s => sv('<path d="M6 9l6 6 6-6"/>', s), chevR: s => sv('<path d="M9 6l6 6-6 6"/>', s),
  bulb: s => sv('<path d="M3 12h1m8-9v1m8 8h1M5.6 5.6l.7.7m12.1-.7-.7.7"/><path d="M9 16a5 5 0 1 1 6 0 3.5 3.5 0 0 0-1 3 2 2 0 0 1-4 0 3.5 3.5 0 0 0-1-3"/><path d="M9.7 17h4.6"/>', s),
  brain: s => sv('<path d="M15.5 13a3.5 3.5 0 0 0-3.5 3.5v1a3.5 3.5 0 0 0 7 0v-1.8"/><path d="M8.5 13a3.5 3.5 0 0 1 3.5 3.5v1a3.5 3.5 0 0 1-7 0v-1.8"/><path d="M17.5 16a3.5 3.5 0 0 0 0-7H17"/><path d="M19 9.3V6.5a3.5 3.5 0 0 0-7 0"/><path d="M6.5 16a3.5 3.5 0 0 1 0-7H7"/><path d="M5 9.3V6.5a3.5 3.5 0 0 1 7 0v10"/>', s),
  book: s => sv('<path d="M3 19a9 9 0 0 1 9 0 9 9 0 0 1 9 0M3 6a9 9 0 0 1 9 0 9 9 0 0 1 9 0M3 6v13M12 6v13M21 6v13"/>', s),
  tool: s => sv('<path d="M7 10h3V7L6.5 3.5a6 6 0 0 1 8 8l6 6a2 2 0 0 1-3 3l-6-6a6 6 0 0 1-8-8L7 10"/>', s),
  skill: s => sv('<path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2Z"/><path d="M9 13h6M9 17h3"/><path d="M15.5 15.5 17 14"/>', s),
  shield: s => sv('<path d="M12 3a12 12 0 0 0 8.5 3A12 12 0 0 1 12 21 12 12 0 0 1 3.5 6 12 12 0 0 0 12 3"/><path d="M12 3v18"/>', s),
  check: s => sv('<circle cx="12" cy="12" r="9" fill="currentColor" stroke="none"/><path d="M8.5 12.2l2.4 2.3 4.6-4.8" stroke="#fff" stroke-width="2"/>', s),
  tick: s => sv('<path d="M5 12l5 5L20 7"/>', s, 2),
  pen: s => sv('<path d="M4 20h4L18.5 9.5a2.8 2.8 0 0 0-4-4L4 16v4"/><path d="M13.5 6.5l4 4"/>', s),
  plus: s => sv('<path d="M12 5v14M5 12h14"/>', s, 2),
  x: s => sv('<path d="M18 6 6 18M6 6l12 12"/>', s),
  b: s => sv('<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM13 12h1a3.5 3.5 0 0 1 0 7H7v-7"/>', s, 2),
  i: s => sv('<path d="M11 5h6M7 19h6M14 5l-4 14"/>', s),
  u: s => sv('<path d="M7 5v5a5 5 0 0 0 10 0V5M5 19h14"/>', s),
  ul: s => sv('<path d="M9 6h11M9 12h11M9 18h11M5 6v.01M5 12v.01M5 18v.01"/>', s, 2),
  ol: s => sv('<path d="M11 6h9M11 12h9M12 18h8M4 16a2 2 0 1 1 4 0c0 .6-.5 1-1 1.5L4 20h4M6 10V4L4 6"/>', s),
  link: s => sv('<path d="M9 15l6-6M11 6l.5-.5a5 5 0 0 1 7 7l-.5.5M13 18l-.4.5a5 5 0 0 1-7-7L6 11"/>', s),
  tt: s => sv('<path d="M3 7V5h13v2M10 5v14M12 19H8M15 13v-1h6v1M18 12v7M17 19h2"/>', s),
  zoom: s => sv('<circle cx="10" cy="10" r="7"/><path d="M21 21l-6-6"/>', s),
  notes: s => sv('<path d="M13 20H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7"/><path d="M8 8h8M8 12h5"/><path d="M15.5 21.5l5-5-2-2-5 5v2z"/>', s),
  undo: s => sv('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>', s),
  redo: s => sv('<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>', s),
  trash: s => sv('<path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/>', s),
  share: s => sv('<path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>', s),
  cloudOff: s => sv('<path d="M3 3l18 18"/><path d="M18 18H6.7a4.6 4.6 0 0 1-.6-9.2A5.5 5.5 0 0 1 8 6.2M10.7 5.1A5.5 5.5 0 0 1 17.6 9 4.5 4.5 0 0 1 21 13.9"/>', s),
  chatPlus: s => sv('<path d="M8 9h8M8 13h4M12.5 20.5 8 18H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v5"/><path d="M16 19h6M19 16v6"/>', s),
  chat: s => sv('<path d="M8 9h8M8 13h6"/><path d="M18 4a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-5l-5 3v-3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z"/>', s),
  spin: s => sv('<path d="M12 6V3M16.25 7.75 18.4 5.6M18 12h3M16.25 16.25l2.15 2.15M12 18v3M7.75 16.25 5.6 18.4M6 12H3M7.75 7.75 5.6 5.6"/>', s, 2),
  dotsV: s => sv('<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>', s, 2),
  dots: s => sv('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>', s, 2),
  expand: s => sv('<path d="M16 4h4v4M14 10l6-6M8 20H4v-4M4 20l6-6M16 20h4v-4M14 14l6 6M8 4H4v4M4 4l6 6"/>', s),
  editor: s => sv('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><circle cx="12" cy="12" r="3"/>', s),
  logs: s => sv('<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5"/><path d="M9 3h6v4H9zM9 12h6M9 16h3"/><path d="M17 15v3l2 1"/><circle cx="17.5" cy="17.5" r="3.5"/>', s),
  asst: s => sv('<path d="M8 9h1M12 9h0"/><path d="M12.5 20.5 8 18H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h7"/><path d="M18.5 3.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z" fill="currentColor"/><path d="M21 11v4a3 3 0 0 1-3 3h-1"/>', s),
  deploy: s => sv('<path d="M7 18a4.6 4.4 0 0 1 0-9 5 4.5 0 0 1 11 2h1a3.5 3.5 0 0 1 0 7"/><path d="M12 13v9M9 19l3 3 3-3"/>', s),
  alert: s => sv('<circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>', s, 1.8),
  mic: s => sv('<rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M8 21h8M12 17v4"/>', s),
  send: s => sv('<path d="M12 19V5M6 11l6-6 6 6"/>', s, 2),
  canvas: s => sv('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 9v11"/>', s),
  copy: s => sv('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>', s),
  up: s => sv('<path d="M7 11v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3a4 4 0 0 0 4-4V6a2 2 0 0 1 4 0v5h3a2 2 0 0 1 2 2l-1 5a2 3 0 0 1-2 2h-7a3 3 0 0 1-3-3"/>', s),
  down: s => sv('<path d="M7 13V5a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h3a4 4 0 0 1 4 4v1a2 2 0 0 0 4 0v-5h3a2 2 0 0 0 2-2l-1-5a2 3 0 0 0-2-2h-7a3 3 0 0 0-3 3"/>', s),
  globe: s => sv('<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M11.5 3a17 17 0 0 0 0 18M12.5 3a17 17 0 0 1 0 18"/>', s),
  folder: s => sv('<path d="M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2"/>', s),
  thought: s => sv('<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>', s),
  pin: s => sv('<path d="M15 4.5l-4 4L7 10l-1.5 1.5 7 7L14 17l1.5-4 4-4M9 15l-4.5 4.5M14.5 4 20 9.5"/>', s),
  eye: s => sv('<circle cx="12" cy="12" r="2"/><path d="M22 12c-2.7 4.7-6 7-10 7s-7.3-2.3-10-7c2.7-4.7 6-7 10-7s7.3 2.3 10 7"/>', s),
  side: s => sv('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 4v16"/>', s),
  settings: s => sv('<path d="M10.3 4.3c.4-1.8 3-1.8 3.4 0a1.7 1.7 0 0 0 2.6 1.1c1.5-.9 3.3.8 2.4 2.4a1.7 1.7 0 0 0 1 2.5c1.8.5 1.8 3 0 3.5a1.7 1.7 0 0 0-1 2.6c.9 1.5-.9 3.3-2.4 2.4a1.7 1.7 0 0 0-2.6 1c-.4 1.8-3 1.8-3.4 0a1.7 1.7 0 0 0-2.6-1c-1.5.9-3.3-.9-2.4-2.4a1.7 1.7 0 0 0-1-2.6c-1.8-.4-1.8-3 0-3.4a1.7 1.7 0 0 0 1-2.6c-.9-1.5.9-3.3 2.4-2.4 1 .6 2.3.1 2.6-1.1z"/><circle cx="12" cy="12" r="3"/>', s),
  filter: s => sv('<path d="M4 6h16M7 12h10M10 18h4"/>', s),
  play: s => sv('<path d="M7 4v16l13-8z" fill="currentColor" stroke="none"/>', s),
  matrix: s => sv('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M4 15h16M10 4v16M15 4v16"/>', s),
  refresh: s => sv('<path d="M9 15l6-6M11 6l.5-.5a5 5 0 0 1 7 7l-.5.5M13 18l-.4.5a5 5 0 0 1-7-7L6 11"/>', s),
  info: s => sv('<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v4h1"/>', s)
};
const BRAND = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 4.5 19.5 18h-15z"/><circle cx="12" cy="4.5" r="1.6" fill="currentColor"/><circle cx="4.5" cy="18" r="1.6" fill="currentColor"/><circle cx="19.5" cy="18" r="1.6" fill="currentColor"/></svg>';
/* the assistant tile: Cogentiq gradient square with the brand mark */
const logo = (s = 24, off) => `<svg class="as-logo" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="asLg${off ? 'o' : ''}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${off ? '#9e9e9e' : '#ff8f00'}"/><stop offset=".5" stop-color="${off ? '#757575' : '#e91e63'}"/><stop offset="1" stop-color="${off ? '#616161' : '#5860ed'}"/></linearGradient></defs><rect width="24" height="24" rx="6" fill="url(#asLg${off ? 'o' : ''})"/><g fill="none" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"><path d="M12 6.8 16.6 15H7.4z"/></g><g fill="#fff"><circle cx="12" cy="6.8" r="1.2"/><circle cx="7.4" cy="15" r="1.2"/><circle cx="16.6" cy="15" r="1.2"/></g></svg>`;
/* provider marks: real logos where the artifact carries them, simple marks elsewhere */
const prov = (p, s = 16) => {
  const img = { openai: A.openai, claude: A.claude, gemini: A.gemini, hf: A.hf }[p];
  if (img) return `<img src="${img}" width="${s}" height="${s}" alt="" style="display:block;flex:none">`;
  if (p === 'azure') return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" style="flex:none"><path d="M10 3h5L8 21H2z" fill="#0d99ff"/><path d="M13 9l9 12H9l6-2z" fill="#007be5"/></svg>`;
  if (p === 'mistral') return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" style="flex:none"><path d="M3 4h4v4h3v4h4V8h3V4h4v16h-4v-4h-3v4h-4v-4H7v4H3z" fill="#ff8f00"/><path d="M3 12h18v4H3z" fill="#dc3412" opacity=".85"/></svg>`;
  return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="#689f38" stroke-width="1.6" aria-hidden="true" style="flex:none"><path d="M15.5 13a3.5 3.5 0 0 0-3.5 3.5v1a3.5 3.5 0 0 0 7 0v-1.8M8.5 13a3.5 3.5 0 0 1 3.5 3.5v1a3.5 3.5 0 0 1-7 0v-1.8M17.5 16a3.5 3.5 0 0 0 0-7H17M19 9.3V6.5a3.5 3.5 0 0 0-7 0M6.5 16a3.5 3.5 0 0 1 0-7H7M5 9.3V6.5a3.5 3.5 0 0 1 7 0v10"/></svg>`;
};
const AVC = ['#5860ed', '#0d99ff', '#14ae5c', '#ff8f00', '#e91e63', '#00a2c2', '#9747ff'];
const av = (name, photo) => photo && A.avatar ? `<img class="as-av" src="${A.avatar}" width="20" height="20" alt="" title="${esc(name)}">`
  : `<span class="cq-avatar" style="background:${AVC[hash(name) % AVC.length]}" title="${esc(name)}">${esc(name[0])}</span>`;
const cb = on => `<span class="cq-checkbox${on ? ' is-checked' : ''}" aria-hidden="true"><svg viewBox="0 0 12 12" fill="none"><path d="M2.5 6.2 5 8.5 9.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
const TONE = t => `--lb:var(--backgrounds-badge-${t});--ls:var(--strokes-colour-${t});--lt:var(--text-coloured-${t})`;
/* tool marks: a coloured tile with a glyph */
const TT = { cal: ['#0d99ff', '<rect x="5" y="6" width="14" height="13" rx="2"/><path d="M5 10h14M9 4v4M15 4v4"/>'], mail: ['#dc3412', '<rect x="4" y="6" width="16" height="12" rx="2"/><path d="M4 8l8 5 8-5"/>'],
  chat: ['#ff8f00', '<path d="M6 7h12v8H10l-4 3z"/>'], code: ['#689f38', '<path d="M9 8l-4 4 4 4M15 8l4 4-4 4"/>'], spark: ['#5860ed', '<path d="M12 4l1.8 4.7L18.5 10l-4.7 1.8L12 16.5l-1.8-4.7L5.5 10l4.7-1.3z"/>'],
  search: ['#5860ed', '<circle cx="11" cy="11" r="5"/><path d="M15 15l4 4"/>'], doc: ['#e91e63', '<path d="M8 4h6l4 4v12H8z"/><path d="M14 4v4h4"/>'], ppt: ['#dd7c0e', '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M12 15v4M9 19h6"/>'],
  img: ['#00a2c2', '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 16l5-5 4 4 2-2 5 5"/>'], chart: ['#9747ff', '<path d="M5 19V9M10 19V5M15 19v-7M20 19v-4"/>'], db: ['#007be5', '<ellipse cx="12" cy="6" rx="7" ry="2.5"/><path d="M5 6v12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5"/>'],
  map: ['#14ae5c', '<path d="M12 20s-6-5.4-6-10a6 6 0 0 1 12 0c0 4.6-6 10-6 10z"/><circle cx="12" cy="10" r="2"/>'], api: ['#616161', '<path d="M7 12h10M12 7v10"/><circle cx="12" cy="12" r="7"/>'] };
const tmark = (k, s = 24) => { const t = TT[k] || TT.api; return `<span class="as-lt" style="width:${s}px;height:${s}px;background:${t[0]}1a;color:${t[0]}"><svg width="${Math.round(s * .67)}" height="${Math.round(s * .67)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${t[1]}</svg></span>`; };

/* ── catalogues (Figma copy) ── */
const MODELS = [
  { id: 'm1', name: 'Marketing Campaign', sub: 'DALL-E-3-4ImageConcept', p: 'gemini' },
  { id: 'm2', name: 'Product Development', sub: 'GPT-4-32CodeReview', p: 'claude' },
  { id: 'm3', name: 'User Experience Design', sub: 'Midjourney-StyleConcepts', p: 'gemini' },
  { id: 'm4', name: 'Marketing Strategy', sub: 'ChatGPT-CampaignIdeas', p: 'azure' },
  { id: 'm5', name: 'Product Development', sub: 'GPT-4-32CodeReview', p: 'openai' },
  { id: 'h1', name: 'Bard model', sub: '', p: 'mistral', mid: 'gemini-ultra-2.0', by: 'Anika' },
  { id: 'h2', name: 'Client model new', sub: 'Analyzes user input to generate contextually relevant replies.', p: 'custom', mid: 'gemini-ultra-2.0', custom: 1, by: 'Savio' },
  { id: 'h3', name: 'Bard model', sub: 'Generates human-like text for chatbots and virtual agents.', p: 'claude', mid: 'gemini-ultra-2.0', by: 'Priya' },
  { id: 'h4', name: 'ChatGPT model', sub: 'Connects to the ChatGPT model to provide instant answers.', p: 'claude', mid: 'gpt-4o-new', by: 'Maya', photo: 1 },
  { id: 'h5', name: 'Apex AI', sub: '', p: 'openai', mid: 'gpt-4o-3423e31-opus', by: 'Rahul' },
  { id: 'h6', name: 'Gemini Pro 1.5', sub: 'Connects to the ChatGPT model to provide instant answers.', p: 'gemini', mid: 'gemini-1.5-pro', by: 'Arjun', photo: 1 },
  { id: 'h7', name: 'Apex AI', sub: '', p: 'openai', mid: 'gpt-4o-3423e31-opus', by: 'Kiran' },
  { id: 'h8', name: 'Apex AI', sub: 'Provides detailed market analysis and predictions.', p: 'openai', mid: 'gpt-4o-new', by: 'Sana' },
  { id: 'h9', name: 'NovaMind X1', sub: 'Enhances code generation with real-time debugging.', p: 'custom', mid: 'gemini-ultra-2.0', custom: 1, by: 'Sam' },
  { id: 'h10', name: 'CogniVerse', sub: '', p: 'openai', mid: 'gemini-ultra-2.0', by: 'Sofia' },
  { id: 'h11', name: 'Zenith Pro', sub: 'Creates personalized learning experiences with adaptive AI.', p: 'gemini', mid: 'zenith-pro', by: 'Lina' }
];
const PROVS = [['claude', 'Claude'], ['openai', 'Open AI'], ['azure', 'Azure Foundry'], ['gemini', 'Gemini'], ['mistral', 'Mistral AI'], ['hf', 'Hugging face'], ['custom', 'Custom']];
const CATS = [
  { k: 'kd', n: 'Knowledge & Data…', c: '#0d99ff', g: 'doc', subs: [['docs', 'Documents'], ['struct', 'Structured Data'], ['cloud', 'Cloud Storage'], ['vec', 'Vector & Graph']] },
  { k: 'ext', n: 'External Data', c: '#00a2c2', g: 'db', subs: [['web', 'Web Search'], ['fin', 'Financial & Market'], ['maps', 'Maps & Location']] },
  { k: 'pm', n: 'Project Mng & DevOps', c: '#e91e63', g: 'chart', subs: [['issues', 'Issue tracking'], ['ci', 'CI/CD']] },
  { k: 'ent', n: 'Enterprise Systems', c: '#dd7c0e', g: 'doc', subs: [['crm', 'CRM'], ['erp', 'ERP']] },
  { k: 'com', n: 'Communication', c: '#9747ff', g: 'chat', subs: [['email', 'Email'], ['msg', 'Messaging']] },
  { k: 'ana', n: 'Analytics & Decisioning', c: '#5860ed', g: 'chart', subs: [['bi', 'BI & Reporting'], ['fc', 'Forecasting']] },
  { k: 'oth', n: 'Others', c: '#616161', g: 'api', subs: [['api', 'API'], ['mcp', 'MCP']] }
];
const TOOLS = [
  ['t1', 'Client calendar', 'Handles common customer inquiries 24/7 to reduce support load.', 'App', 'cal', 'Lina Patel', '24 Mar, 2026', 'docs'],
  ['t2', 'Quantum Sync Module', 'Enables seamless data synchronization across multiple systems.', 'App', 'mail', 'Ethan Morales', '12 Apr, 2026', 'struct'],
  ['t3', 'NeuraChat Assistant', 'Integrates AI-driven chat support directly into customer portals.', 'NL2SQL', 'chat', 'Sofia Nguyen', '05 May, 2026', 'struct'],
  ['t4', 'VisionLens Analytics', 'Employs computer vision to analyze retail foot traffic.', 'Code', 'code', 'Carlos Mendoza', '12 Jul, 2026', 'vec'],
  ['t5', 'EcoFleet Manager', 'Monitors and manages the carbon footprint of delivery fleets.', 'Prompt', 'spark', 'Aisha Patel', '28 Jun, 2026', 'maps'],
  ['t6', 'MedSynth Diagnostix', 'Leverages AI to analyze medical imaging for early detection.', 'NL2SQL', 'chat', 'Liam O’Connor', '15 Aug, 2026', 'cloud'],
  ['t7', 'QuantumCoder', 'Utilizes quantum-inspired algorithms to accelerate code reviews.', 'RAG tool', 'search', 'Nina Kovalev', '22 Sep, 2026', 'ci'],
  ['t8', 'VoxStream Encoder', 'Enhances audio streaming quality with adaptive bitrate.', 'Doc classification', 'doc', 'Jamal Brooks', '22 Jun, 2026', 'docs'],
  ['t9', 'PPT creator', 'Builds slide decks from an outline or a report.', 'Code', 'ppt', 'Savio Govindu', '02 Oct, 2026', 'docs'],
  ['t10', 'Document reader', 'Reads PDFs and scans and returns structured text.', 'App', 'doc', 'Maya Iyer', '18 Sep, 2026', 'docs'],
  ['t11', 'Image analyzer', 'Describes photos and finds damage, labels and text.', 'Code', 'img', 'Carlos Mendoza', '30 Aug, 2026', 'vec'],
  ['t12', 'Data visualizer', 'Turns query results into charts for the chat.', 'NL2SQL', 'chart', 'Sofia Nguyen', '11 Oct, 2026', 'bi'],
  ['t13', 'Policy lookup', 'Finds the clauses of a policy that apply to a claim.', 'RAG tool', 'search', 'Lina Patel', '06 Oct, 2026', 'docs'],
  ['t14', 'CRM sync', 'Reads and updates accounts and contacts in the CRM.', 'App', 'db', 'Ethan Morales', '19 Sep, 2026', 'crm'],
  ['t15', 'Ticket router', 'Sends issues to the right queue by topic and urgency.', 'Prompt', 'spark', 'Nina Kovalev', '27 Aug, 2026', 'issues'],
  ['t16', 'Web search', 'Searches the public web and cites its sources.', 'App', 'search', 'Jamal Brooks', '14 Jul, 2026', 'web'],
  ['t17', 'Market feed', 'Pulls prices and filings for listed companies.', 'App', 'chart', 'Aisha Patel', '03 Jun, 2026', 'fin'],
  ['t18', 'Map locator', 'Geocodes addresses and finds the nearest branch.', 'App', 'map', 'Liam O’Connor', '29 May, 2026', 'maps'],
  ['t19', 'SQL runner', 'Runs read-only SQL on the claims warehouse.', 'NL2SQL', 'db', 'Savio Govindu', '20 Oct, 2026', 'struct'],
  ['t20', 'Mail notifier', 'Emails a summary to the people who need it.', 'API', 'mail', 'Maya Iyer', '09 Oct, 2026', 'email']
].map(([id, name, desc, type, mk, by, at, sub]) => ({ id, name, desc, type, mk, by, at, sub }));
const PANEL_TOOLS = ['t9', 't10', 't11', 't12', 't1'];
const SKILLS = [
  ['s1', 'Claim Analyzer', 'Analyzes claims data to identify patterns.'], ['s2', 'Policy Tracker', 'Monitors policy renewals and changes.'],
  ['s3', 'Customer Insights', 'Aggregates customer feedback for trends.'], ['s4', 'Risk Assessor', 'Evaluates risk factors in underwriting.'],
  ['s5', 'Fraud Detector', 'Flags claims that look like known fraud.'], ['s6', 'Report Writer', 'Writes a summary report in the house style.']
].map(([id, name, desc]) => ({ id, name, desc }));
const GUARDS = [
  ['g1', 'Quantum Sync Module', 'Keeps synced records inside the tenant.', 'Prompt', 'orange'], ['g2', 'Client calendar', 'Never shares another client’s meetings.', 'Code', 'indigo'],
  ['g3', 'VisionLens Analytics', 'Blurs faces and plates before analysis.', 'Prompt', 'cyan'], ['g4', 'EcoFleet Manager', 'Blocks location data outside office hours.', 'Code', 'red'],
  ['g5', 'QuantumCoder', 'Stops secrets from leaving in code answers.', 'Prompt', 'orange'],
  ['g6', 'Regulatory compliance', 'Ensures adherence to industry-specific regulations.', 'Prompt', 'pink', 'Maya'], ['g7', 'Data privacy shield', 'Protects sensitive user data with advanced encryption.', 'Prompt', 'orange', 'Sam'],
  ['g8', 'PII redaction', 'Removes personal details before the model sees them.', 'Prompt', 'red', 'Sana'], ['g9', 'Accessibility standards', 'Guarantees that digital content is accessible to all.', 'Prompt', 'orange', 'Vikram'],
  ['g10', 'Brand tone check', 'Keeps answers in the brand’s voice.', 'Prompt', 'orange', 'Vera'], ['g11', 'Security protocol', 'Offers robust protection against cyber threats.', 'Prompt', 'pink', 'Arjun', 1],
  ['g12', 'Performance metrics', 'Tracks key performance indicators to optimize answers.', 'Code', 'cyan', 'Savio', 1], ['g13', 'Prompt injection filter', 'Offers robust protection against prompt injection.', 'Code', 'cyan', 'Rahul', 1],
  ['g14', 'Toxicity filter', 'Blocks abusive or unsafe language.', 'Prompt', 'orange', 'Veda']
].map(([id, name, desc, type, tone, by, photo]) => ({ id, name, desc, type, tone, by: by || 'Savio', photo }));
const BUNDLES = [
  ['b1', 'Customer Support', 'The core artifacts for support assistants: glossary, rules and tone.', 12], ['b2', 'Business entity finder', 'Resolves company names and IDs across systems.', 8],
  ['b3', 'Rule checker', 'The policies and guardrail rules an assistant must follow.', 5], ['b4', 'Support related documents', 'Help-centre articles and macros for agents.', 9]
].map(([id, name, desc, n]) => ({ id, name, desc, n }));
const ARTS = [['Customer Glossary', 'Standard business terms and definitions', ['v2.1', 'v2.0', 'v3.0']], ['Customer Glossary', 'Standard business terms and definitions', ['v1.4', 'v1.3', 'v1.2']],
  ['Product Inventory', 'List of available items with stock counts', ['v12', 'v11', 'v10']], ['Employee Directory', 'Contact details and roles of all staff', ['v5', 'v4', 'v3']]];
const ATYPES = [['Glossary', 'Standard terms and definitions', '#0d99ff'], ['Ontology', 'Relationships and hierarchies', '#9747ff'], ['Data Binding', 'Pre-configured prompt templates', '#00a2c2'],
  ['Prompts', 'Connections to data sources', '#5860ed'], ['Tool Binding', 'Integrations with external APIs', '#e91e63'], ['Rules & Policies', 'Business rules and governance', '#14ae5c']];
const LAYERS = [['Domain Layer', 'How the domain works, universally', '#0d99ff'], ['Organization layer', 'How this enterprise works, specifically', '#8bc34a'], ['Solution layer', 'How a specific problem is solved', '#bb7fff']];
const NODES = [
  { k: 'ctx', label: 'Context', tone: 'light-green', ic: I.bulb, ph: 'Add context to your assistant', x: -127, y: -221, title: 'Context' },
  { k: 'model', label: 'Model', req: 1, tone: 'indigo', ic: I.brain, ph: 'Choose the model', x: -335, y: -133, title: 'Model configuration' },
  { k: 'de', label: 'Domain & Experience', req: 1, tone: 'orange', ic: I.book, ph: 'Define assistant’s specialization', x: 88, y: -133, title: 'Domain & Experience' },
  { k: 'tools', label: 'Tools', tone: 'purple', ic: I.tool, ph: 'Connect actions to perform', x: -335, y: 80, title: 'Tools' },
  { k: 'skills', label: 'Skills', tone: 'cyan', ic: I.skill, ph: 'Add capabilities for specific tasks.', x: 88, y: 81, title: 'Skills' },
  { k: 'guards', label: 'Guardrails', tone: 'red', ic: I.shield, ph: 'Set boundaries on what it can say', x: -127, y: 199, title: 'Guardrails' }
];
const WIRE = {
  ctx: 'M420 119 V270', model: 'M213 207 V224 Q213 240 229 240 H404 Q420 240 420 256 V270', de: 'M635 207 V224 Q635 240 619 240 H436 Q420 240 420 256 V270',
  tools: 'M341 400 H406 Q420 400 420 386', skills: 'M508 401 H434 Q420 401 420 387', guards: 'M420 358 V499'
};
const DOMAIN_EX = 'You are an expert in commercial and personal insurance claims, covering property, auto and health policies across North America.';
const EXP_EX = 'Senior claims adjuster with 10+ years of experience. Explain decisions in plain language, cite the policy clause, and flag anything that needs a human review.';

/* ── state ── */
const st = { tab: 'workspace', q: '', empty: false, cur: null, view: 'list', node: null, panel: null, zoom: 1, pan: [0, 0], mode: 'editor', menu: null, pop: null, hist: [], fut: [], ret: 'list', listOpen: true, mq: '' };
const AS = {};
const blank = (id, name, desc) => ({ id, name, desc, status: 'draft', model: null, domain: '', exp: '', tools: [], skills: [], guards: [], ctx: [], human: false, timeout: 30, notes: '', by: 'Savio Govindu', chats: [], dirty: false, isNew: true });
function seed() {
  const items = L ? L.all('assistant').slice().sort((a, b) => L.nameOf('assistant', a.id).localeCompare(L.nameOf('assistant', b.id))) : [];
  items.forEach((e, i) => {
    const l = L.latest('assistant', e.id), h = hash(e.id);
    const a = blank(e.id, l.cfg.name, l.cfg.desc || ''); a.isNew = false; a.lx = true; a.by = l.by || 'Savio Govindu'; a.photo = h % 3 === 0;
    a.status = i === 0 ? 'publishing' : i === 6 ? 'offline' : i === 4 ? 'draft' : 'live';
    if (a.status !== 'draft') { a.model = MODELS[h % 5].id; a.domain = 'Answers questions for the ' + l.cfg.name.replace(/ (Desk|Assistant|Helper|Q&A|Studio)$/, '').toLowerCase() + ' team.'; a.exp = EXP_EX; a.tools = [TOOLS[h % 20].id, TOOLS[(h + 5) % 20].id]; a.skills = [SKILLS[h % 6].id]; a.guards = [GUARDS[5 + h % 9].id]; }
    AS[e.id] = a;
  });
  const c = blank('AS-CLAIMS', 'Claims Review', 'Reviews insurance claims against the policy and flags what needs a human.');
  Object.assign(c, { isNew: false, status: 'live', model: 'm1', domain: DOMAIN_EX, exp: EXP_EX, tools: ['t9', 't10', 't11'], skills: ['s1', 's2', 's3', 's4'], guards: ['g6', 'g11'], ctx: ['b1'], photo: true });
  AS[c.id] = c;
  if (st.inFlight) clearTimeout(st.inFlight);
  /* the one that was deploying finishes on its own a little later */
  const dep = Object.values(AS).find(a => a.status === 'publishing'); if (dep) dep.t = setTimeout(() => { dep.status = 'live'; renderList(); if (st.cur === dep.id) renderTop(); }, 45000);
}
const cur = () => AS[st.cur];
const ready = a => !!(a.model && a.domain.trim() && a.exp.trim());
const modelOf = id => MODELS.find(m => m.id === id);
const byId = (arr, id) => arr.find(x => x.id === id);

/* ══ Landing ══ */
const STAT = { publishing: ['Assistant is getting deployed. Please try after sometime', I.deploy], offline: ['Assistant is currently unavailable due to technical issues.', I.alert] };
function card(a, i) {
  const s = STAT[a.status], lx = a.lx && L.ent('assistant', a.id), d = lx && lx.draft;
  return `<div class="as-card${a.status === 'offline' ? ' is-off' : ''}${st.sel === a.id ? ' is-selected' : ''}" data-ascard="${esc(a.id)}"${a.lx ? ` data-lpkey="assistant:${esc(a.id)}"` : ''} style="--i:${i}" role="button" tabindex="0" aria-label="Open ${esc(a.name)}">
    <div class="as-card__row">${logo(24, a.status === 'offline' || a.status === 'draft')}<span class="as-card__name">${esc(a.name)}</span>
      ${s ? `<span class="as-stat" tabindex="0" aria-label="${esc(s[0])}">${s[1](18)}<span class="as-tip" role="tooltip">${esc(s[0])}</span></span>` : ''}
      ${a.status === 'draft' ? '<span class="as-card__draft">Draft</span>' : ''}${d ? `<span class="agl-draft">Draft ${esc(d.tag)}</span>` : ''}</div>
    <div class="as-card__desc">${esc(a.desc || 'No description yet')}</div>
    <div class="as-card__bottom">
      <button class="as-chatchip" data-aschat="${esc(a.id)}" aria-label="Chat with ${esc(a.name)}" title="${a.status === 'live' ? 'Chat' : 'Chat opens once it is live'}"${a.status === 'live' ? '' : ' disabled'}>${I.chat(16)}</button>
      <div class="as-card__props">${d ? (L.draftBlockers('assistant', a.id).length ? `<span class="agl-wait">Waits for ${esc(L.draftBlockers('assistant', a.id).join(', '))}</span>` : `<button class="cq-btn cq-btn--primary cq-btn--sm" data-asdraft="${esc(a.id)}">Open draft</button>`) : ''}
        ${av(a.by, a.photo)}<button class="cq-icon-btn cq-icon-btn--sm" data-asmore="${esc(a.id)}" aria-label="More actions for ${esc(a.name)}" aria-haspopup="menu">${I.dots(16)}</button></div>
    </div></div>`;
}
const emptyHtml = (title, sub, btn) => `<div class="as-empty"><svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M23 9C14 9 8 14.6 8 21.5c0 3.8 1.8 7.1 4.6 9.4L11 38.5l8.2-4c1.2.3 2.5.5 3.8.5" stroke="#ff8f00" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M36.5 14.5c2.2 2 3.5 4.3 3.5 7" stroke="#ff8f00" stroke-width="2.6" stroke-linecap="round"/><path d="M35 24l2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2z" fill="#ff8f00"/></svg>
  <b>${title}</b>${sub ? `<p>${sub}</p>` : ''}${btn ? `<button class="cq-btn cq-btn--primary" data-asnew>${ds('plus')}New assistant</button>` : ''}</div>`;
function renderList() {
  const all = Object.values(AS).filter(a => !a.deleted).sort((a, b) => (b.isNew - a.isNew) || a.name.localeCompare(b.name));
  const list = st.empty ? [] : all;
  const shown = st.tab === 'workspace' ? list.filter(a => !st.q || a.name.toLowerCase().includes(st.q)) : list.filter(a => a.market);
  const q = document.activeElement && document.activeElement.id === 'asQ';
  const sc = root.querySelector('.cq-page__content'), top = sc ? sc.scrollTop : 0;
  const mk = list.filter(a => a.market).length;
  root.innerHTML = `<div class="cq-page__bar">
      <div class="cq-seg" role="tablist" aria-label="Assistants"><button class="${st.tab === 'workspace' ? 'is-active' : ''}" data-astab="workspace" role="tab" aria-selected="${st.tab === 'workspace'}">Workspace <span class="cq-seg-count">${list.length}</span></button><button class="${st.tab === 'market' ? 'is-active' : ''}" data-astab="market" role="tab" aria-selected="${st.tab === 'market'}">Marketplace <span class="cq-seg-count">${mk}</span></button></div>
      <div class="pg-bar__r">
        <label class="cq-search"><svg class="cq-ic" width="20" height="20" viewBox="0 0 20 20"><use href="#ds-search"/></svg><input id="asQ" class="cq-body2-reg" type="search" placeholder="Search assistants" value="${esc(st.q)}" aria-label="Search assistants"></label>
        <button class="cq-btn cq-btn--primary" id="asNew" data-asnew>${ds('plus')}New assistant</button>
      </div>
    </div>
    <div class="cq-page__content cq-scroll-y"><div class="as-land">
    ${!list.length ? emptyHtml('No Assistants yet', '', true)
      : shown.length ? `<div class="as-grid">${shown.map(card).join('')}</div>`
      : st.tab === 'market' ? emptyHtml('Nothing in the Marketplace yet', 'Post a live assistant to the Marketplace from its builder menu to share it with other teams.')
      : emptyHtml('No assistants match', 'Try another name.')}
  </div></div>`;
  const sc2 = root.querySelector('.cq-page__content'); if (sc2) sc2.scrollTop = top;
  if (q) { const i = document.getElementById('asQ'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
}
let menu = null, menuFor = null;
function openMenu(btn, items, id) {
  if (!menu) { menu = document.createElement('div'); menu.className = 'cq as-menu'; menu.setAttribute('role', 'menu'); document.body.appendChild(menu); }
  if (menuFor === id && menu.classList.contains('is-open')) return closeMenu();
  menuFor = id;
  menu.innerHTML = items.map(x => x === '-' ? '<hr>' : `<button role="menuitem" data-asact="${x[0]}" class="${x[3] || ''}">${x[2] || ''}${esc(x[1])}</button>`).join('');
  menu.classList.add('is-open');
  const r = btn.getBoundingClientRect();
  menu.style.left = Math.max(8, Math.min(r.right - menu.offsetWidth, innerWidth - menu.offsetWidth - 8)) + 'px';
  menu.style.top = (r.bottom + 4 + menu.offsetHeight > innerHeight ? r.top - menu.offsetHeight - 4 : r.bottom + 4) + 'px';
  btn.setAttribute('aria-expanded', 'true'); st.menuBtn = btn;
}
function closeMenu() { if (menu) menu.classList.remove('is-open'); menuFor = null; if (st.menuBtn) st.menuBtn.setAttribute('aria-expanded', 'false'); }
function cardMenu(btn, id) {
  const a = AS[id], lx = a.lx && L.ent('assistant', id);
  openMenu(btn, [['open', 'Open builder', I.editor(16)], ['chat', 'Chat', I.chat(16)], ...(lx ? [['version', lx.draft ? 'Open draft' : 'Edit as new version', I.pen(16)]] : []), ['dup', 'Duplicate', I.copy(16)], '-', ['del', 'Delete assistant', I.trash(16), 'is-danger']], 'card:' + id);
}

/* ══ Modal host ══ */
let scrim = null;
function modal(html, cls, onClose) {
  if (!scrim) { scrim = document.createElement('div'); scrim.className = 'cq as-scrim'; scrim.id = 'asScrim'; document.body.appendChild(scrim);
    scrim.addEventListener('mousedown', e => { if (e.target === scrim) closeModal(); }); }
  scrim.innerHTML = `<div class="as-modal ${cls || ''}" role="dialog" aria-modal="true">${html}</div>`;
  scrim.classList.add('is-open'); st.onModalClose = onClose;
  const f = scrim.querySelector('[autofocus]'); if (f) setTimeout(() => f.focus(), 30);
  return scrim.firstElementChild;
}
function closeModal() { if (!scrim) return; scrim.classList.remove('is-open'); scrim.innerHTML = ''; const f = st.onModalClose; st.onModalClose = null; f && f(); }
const head = t => `<div class="as-modal__head"><h2>${esc(t)}</h2><button class="as-x" data-asclose aria-label="Close">${I.x(20)}</button></div>`;

/* ── New assistant (6953:293955 · 9693:190068) ── */
function newModal() {
  const m = modal(`${head('New assistant')}
    <div class="as-modal__body">
      <div class="cq-field"><label class="cq-field__label" for="asNm">Assistant name<span class="as-req">*</span></label><div class="cq-control"><input id="asNm" placeholder="Enter the name of your assistant" autocomplete="off" autofocus maxlength="60"></div></div>
      <div class="cq-field"><label class="cq-field__label" for="asDs">Description<span class="as-req">*</span></label><div class="cq-control cq-control--textarea"><textarea id="asDs" placeholder="Describe what this assistant is supposed to do" maxlength="240"></textarea></div></div>
      <hr class="as-rule">
      <div class="as-row"><span id="asHumL">Enable human responses</span><button class="as-switch" id="asHum" role="switch" aria-checked="false" aria-labelledby="asHumL"></button></div>
      <div id="asTo" hidden><div class="cq-field"><label class="cq-field__label" for="asTv">Timeout</label><div class="cq-control"><input id="asTv" type="number" min="5" max="600" value="30"><span class="as-suffix">seconds</span></div>
        <span class="as-help">How long to wait for a human response. If no one responds to the question, the assistant proceeds with the recommended option on its own.</span></div></div>
    </div>
    <div class="as-modal__foot"><button class="cq-btn cq-btn--primary cq-btn--wide" id="asCreate" disabled>Create</button></div>`, '', null);
  m.style.width = '480px';
  const nm = $('#asNm', m), d = $('#asDs', m), go = $('#asCreate', m);
  const chk = () => { go.disabled = !(nm.value.trim() && d.value.trim()); };
  nm.addEventListener('input', chk); d.addEventListener('input', chk);
  $('#asHum', m).addEventListener('click', e => { const on = e.currentTarget.getAttribute('aria-checked') !== 'true'; e.currentTarget.setAttribute('aria-checked', String(on)); $('#asTo', m).hidden = !on; });
  m.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target === nm && !go.disabled) go.click(); });
  go.addEventListener('click', () => {
    const id = 'ASN-' + Date.now().toString(36);
    const a = blank(id, nm.value.trim(), d.value.trim()); a.human = $('#asHum', m).getAttribute('aria-checked') === 'true'; a.timeout = +$('#asTv', m).value || 30;
    AS[id] = a; closeModal(); st.empty = false; renderList(); openBuilder(id, 'model');
    toast(`Created ${a.name}. Pick a model and describe its domain to publish it.`);
  });
}

/* ══ Builder ══ */
let B = null;
function ensureBuilder() {
  if (B) return B;
  B = document.createElement('div'); B.className = 'cq asb'; B.id = 'asBuilder'; B.setAttribute('role', 'region'); B.setAttribute('aria-label', 'Assistant builder');
  B.innerHTML = `<header class="asb-top" id="asbTop"></header><div class="asb-body"><div class="asb-canvas" id="asbCanvas"><div class="asb-stage" id="asbStage"></div>
    <div class="asb-tb" id="asbTb"></div></div><div class="asl" id="asbLogs" hidden></div><aside class="asp" id="asbPanel" hidden aria-label="Node configuration"></aside></div>`;
  document.body.appendChild(B);
  wireBuilder();
  return B;
}
function openBuilder(id, node) {
  ensureBuilder(); st.cur = id; st.view = 'builder'; st.mode = 'editor'; st.hist = []; st.fut = []; st.zoom = 1; st.pan = [0, 0]; st.pop = null;
  closeChat(true);
  B.classList.add('is-open');
  renderTop(); renderCanvas(); renderTb();
  $('#asbLogs').hidden = true; $('#asbCanvas').hidden = false;
  openNode(node || null);
}
function closeBuilder() { if (!B) return; B.classList.remove('is-open'); st.view = 'list'; st.node = null; renderList(); }
function snapshot() { const a = cur(); return JSON.stringify({ model: a.model, domain: a.domain, exp: a.exp, tools: a.tools, skills: a.skills, guards: a.guards, ctx: a.ctx }); }
function commit(fn) {
  const a = cur(); st.hist.push(snapshot()); if (st.hist.length > 50) st.hist.shift(); st.fut = [];
  fn(a); a.dirty = true; renderTop(); renderCanvas(); renderTb();
}
function restore(s) { const a = cur(); Object.assign(a, JSON.parse(s)); a.dirty = true; renderTop(); renderCanvas(); renderTb(); if (st.node) renderPanel(); }

function renderTop() {
  const a = cur(); if (!a || !B) return;
  const r = ready(a), s = a.status;
  let acts;
  if (s === 'publishing') acts = `<span class="asb-state is-pub"><i></i>In progress<button data-asb="stop">Stop deployment</button></span><button class="cq-btn cq-btn--primary" disabled aria-busy="true" style="background:var(--backgrounds-button-primary);color:#fff;opacity:.9">${I.spin(18).replace('<svg', '<svg class="as-sp"')}Publishing</button>`;
  else if (s === 'live' && !a.dirty) acts = `<span class="asb-state"><i></i>Live<button data-asb="offline">Take it offline</button></span><button class="cq-btn cq-btn--tonal" data-asb="chat">${I.chatPlus(18)}Chat</button><button class="cq-btn cq-btn--primary" data-asb="publish" title="Publish again to redeploy">Publish</button>`;
  else if (s === 'live') acts = `<button class="cq-btn cq-btn--ghost" data-asb="offline">${I.cloudOff(18)}Disable deployment</button><button class="cq-btn cq-btn--outline2" data-asb="chat">${I.chatPlus(18)}Launch chat</button><button class="cq-btn cq-btn--primary" data-asb="publish"${r ? '' : ' disabled'}>Publish</button>`;
  else if (s === 'offline') acts = `<span class="asb-state is-off"><i></i>Offline<button data-asb="online">Bring online</button></span><button class="cq-btn cq-btn--outline2" data-asb="chat" disabled title="Chat opens once it is live">${I.chatPlus(18)}Launch chat</button><button class="cq-btn cq-btn--primary" data-asb="publish"${r ? '' : ' disabled'}>Publish</button>`;
  else acts = `<button class="cq-btn cq-btn--outline2" data-asb="chat"${r ? '' : ' disabled title="Pick a model and fill Domain & Experience to try it"'}>${I.chatPlus(18)}Launch chat</button><button class="cq-btn cq-btn--tonal" data-asb="draft">Draft</button><button class="cq-btn cq-btn--primary" data-asb="publish"${r ? '' : ' disabled title="Model and Domain & Experience are required"'}>Publish</button>`;
  $('#asbTop').innerHTML = `<div class="asb-crumb"><button class="as-sq" data-asb="back" aria-label="Back to assistants">${I.chevL(14)}</button>
      <span class="as-home" data-asb="back">${I.asst(18)}Assistants</span><span>/</span>${st.rename ? `<input id="asRen" value="${esc(a.name)}" aria-label="Assistant name" maxlength="60">` : `<b>${esc(a.name)}</b><button class="as-pen" data-asb="rename" aria-label="Rename">${I.pen(16)}</button>`}</div>
    <div class="asb-seg" role="tablist" aria-label="View"><button class="${st.mode === 'editor' ? 'is-on' : ''}" data-asb="editor" role="tab" aria-selected="${st.mode === 'editor'}">${I.editor(18)}Editor</button><button class="${st.mode === 'logs' ? 'is-on' : ''}" data-asb="logs" role="tab" aria-selected="${st.mode === 'logs'}">${I.logs(18)}Logs</button></div>
    <div class="asb-act">${acts}<button class="as-dots" data-asb="more" aria-label="More options" aria-haspopup="menu" aria-expanded="false">${I.dotsV(20)}</button></div>`;
  if (st.rename) { const i = $('#asRen'); i.focus(); i.select(); }
}
function nodeFilled(k, a) {
  return k === 'model' ? !!a.model : k === 'de' ? !!(a.domain.trim() && a.exp.trim()) : !!(a[k] && a[k].length);
}
function nodeVal(k, a) {
  const chips = (arr, src, mark) => { const f = byId(src, arr[0]); return `<span class="as-chip">${mark(f)}<span>${esc(f.name)}</span></span>${arr.length > 1 ? `<span class="as-more">+${arr.length - 1}</span>` : ''}`; };
  if (k === 'model') { const m = modelOf(a.model); return `<span class="as-chip">${prov(m.p)}<span>${esc(m.name)}</span></span>`; }
  if (k === 'de') return `<span class="as-chip"><span>${esc(a.domain.replace(/\s+/g, ' ').trim())}</span></span>`;
  if (k === 'tools') return chips(a.tools, TOOLS, t => tmark(t.mk, 18));
  if (k === 'skills') return chips(a.skills, SKILLS, () => `<span style="color:var(--text-coloured-cyan);display:grid">${I.skill(16)}</span>`);
  if (k === 'guards') return chips(a.guards, GUARDS, g => `<span style="color:var(--text-coloured-${g.tone === 'pink' ? 'pink' : g.tone});display:grid">${I.shield(16)}</span>`);
  if (k === 'ctx') return chips(a.ctx, BUNDLES, () => `<span style="color:var(--text-coloured-light-green);display:grid">${I.bulb(16)}</span>`);
}
function renderCanvas() {
  const a = cur(); if (!a || !B) return;
  const on = st.node;
  const wires = NODES.map(n => `<path d="${WIRE[n.k]}" class="${on === n.k ? 'is-on' : ''}"/>`).join('') + `<path d="M420 327 V358" class="${on === 'guards' ? 'is-on' : ''}"/>`;
  $('#asbStage').innerHTML = `<svg class="asb-wires" width="840" height="600" viewBox="0 0 840 600" aria-hidden="true">${wires}</svg>
    <div class="asb-hub"><span class="asb-orb">${BRAND}</span><span class="asb-hub__name">${esc(a.name.replace(/( assistant)?$/i, ' assistant').replace(/^(.)/, c => c.toUpperCase()))}</span></div>
    ${NODES.map(n => {
      const f = nodeFilled(n.k, a);
      return `<div class="asb-node${on === n.k ? ' is-focus' : ''}${f ? ' is-filled' : ''}" style="left:${n.x}px;top:${n.y - 28}px;${TONE(n.tone)}" data-asnode="${n.k}">
        <div class="asb-node__lab"><span class="asb-lab">${n.ic(14)}${esc(n.label)}${n.req ? '<sup aria-label="required">*</sup>' : ''}</span>${f ? `<span class="asb-ok" title="Done">${I.check(16)}</span>` : ''}</div>
        <div class="asb-pill" role="button" tabindex="0" aria-label="${esc(n.label)}${f ? ': configured' : ''}">${f ? `<span class="asb-val">${nodeVal(n.k, a)}</span><span class="asb-edit" aria-hidden="true">${I.pen(16)}</span>` : `<span class="asb-pill__ph">${esc(n.ph)}</span><span class="asb-add" aria-hidden="true">${I.plus(16)}</span>`}</div>
      </div>`;
    }).join('')}`;
  applyZoom();
}
function applyZoom() { const s = $('#asbStage'); if (s) s.style.transform = `translate(${st.pan[0]}px, ${st.pan[1]}px) scale(${st.zoom})`; }
function renderTb() {
  if (!B) return;
  const p = st.pop;
  $('#asbTb').innerHTML = `<div style="position:relative"><button class="is-zoom" data-asb="zoom" aria-haspopup="menu" aria-expanded="${p === 'zoom'}">${I.zoom(18)}${Math.round(st.zoom * 100)}%${I.chevD(16)}</button>
      ${p === 'zoom' ? `<div class="asb-pop" role="menu">${[0.5, 0.75, 1, 1.25, 1.5].map(z => `<button role="menuitemradio" aria-checked="${st.zoom === z}" data-aszoom="${z}">${z * 100}%${st.zoom === z ? I.tick(14) : ''}</button>`).join('')}<hr><button data-aszoom="fit">Fit to view</button></div>` : ''}</div>
    <i></i><div style="position:relative"><button data-asb="notes" aria-expanded="${p === 'notes'}">${I.notes(18)}Notes</button>
      ${p === 'notes' ? `<div class="asb-pop" style="left:50%;transform:translateX(-50%)"><div class="asb-pop__head">Notes</div><textarea id="asNotes" placeholder="Notes for your team about this assistant">${esc(cur().notes)}</textarea></div>` : ''}</div>
    <i></i><button data-asb="undo" aria-label="Undo"${st.hist.length ? '' : ' disabled'}>${I.undo(18)}</button><button data-asb="redo" aria-label="Redo"${st.fut.length ? '' : ' disabled'}>${I.redo(18)}</button>`;
  if (p === 'notes') { const t = $('#asNotes'); t.focus(); t.addEventListener('input', () => { cur().notes = t.value; }); }
}
function fit() {
  const c = $('#asbCanvas').getBoundingClientRect(), pw = st.node ? 360 : 0;
  const z = Math.max(.5, Math.min(1.5, Math.floor(Math.min((c.width - pw - 40) / 720, (c.height - 120) / 520) * 20) / 20));
  st.zoom = z; st.pan = [-pw / 2 + (pw ? 11 : 0), 0]; applyZoom(); renderTb();
}

/* ── node panels ── */
function openNode(k) {
  st.node = k; st.listOpen = true; st.mq = '';
  renderCanvas();
  const P = $('#asbPanel');
  if (!k) { P.hidden = true; return; }
  P.hidden = false; renderPanel();
}
function panelHead(n) { return `<div class="asp-head" style="${TONE(n.tone)}"><button class="as-sq" data-asb="pclose" aria-label="Close panel">${I.chevL(14)}</button><span class="asp-ic">${n.ic(20)}</span><h3>${esc(n.title)}</h3></div>`; }
function renderPanel() {
  const a = cur(), k = st.node, n = NODES.find(x => x.k === k), P = $('#asbPanel');
  let body = '';
  if (k === 'model') {
    const m = modelOf(a.model);
    const list = MODELS.slice(0, 5).filter(x => !st.mq || (x.name + ' ' + x.sub).toLowerCase().includes(st.mq));
    body = `<div class="asp-lab"><span>Select model<span class="as-req"> *</span></span></div>
      ${m && !st.listOpen ? `<div class="asp-sel is-value" data-asp="reopen" role="button" tabindex="0"><span class="as-val">${prov(m.p)}${esc(m.name)}</span>${I.chevD(16)}</div>`
        : `<div class="asp-sel is-focus"><input id="asMq" placeholder="${m ? esc(m.name) : ''}" value="${esc(st.mq)}" aria-label="Search models" autocomplete="off"><button class="as-new" data-asp="newmodel">+New Model</button></div>
      <div class="asp-list" role="listbox" aria-label="Models">${list.map(x => `<button class="asp-opt asp-opt--model${a.model === x.id ? ' is-sel' : ''}" role="option" aria-selected="${a.model === x.id}" data-asmodel="${x.id}"><b>${prov(x.p)}${esc(x.name)}</b><span class="as-help" style="padding-left:24px">${esc(x.sub)}</span></button>`).join('') || '<div class="asp-empty">No models match. Try View all.</div>'}
        <button class="as-link asp-all" data-asp="hub">${I.expand(16)}View all</button></div>`}
      ${m && !st.listOpen ? `<div class="asp-note">Answers come from <b>${esc(m.name)}</b> (${esc(m.mid || m.sub)}). Change it any time; the assistant keeps its other settings.</div>` : ''}`;
  } else if (k === 'de') {
    body = rte('dom', 'Domain', a.domain, 'The subject area or industry your assistant operates in', '') + '<div style="height:8px"></div>' + rte('exp', 'Experience', a.exp, 'The level of expertise and depth of knowledge your assistant should demonstrate', 'Description', true);
  } else {
    const conf = {
      tools: { lab: 'Select tools', nw: '+New Tool', src: PANEL_TOOLS.map(id => byId(TOOLS, id)), all: TOOLS, row: t => `${tmark(t.mk, 20)}<span class="asp-opt__txt"><b>${esc(t.name)}</b></span><span class="as-tag">${esc(t.type)}</span>`, view: 'tools' },
      skills: { lab: 'Select skills', nw: '+New Skill', src: SKILLS, all: SKILLS, row: s => `<span style="color:var(--text-coloured-cyan);display:grid">${I.skill(18)}</span><span class="asp-opt__txt"><b>${esc(s.name)}</b><span>${esc(s.desc)}</span></span>` },
      guards: { lab: 'Select Guardrails', nw: '+New Guardrail', src: GUARDS.slice(0, 5), all: GUARDS, row: g => `<span style="color:var(--text-coloured-${g.tone});display:grid">${I.shield(18)}</span><span class="asp-opt__txt"><b>${esc(g.name)}</b></span>${gtag(g.type)}`, view: 'guards' },
      ctx: { lab: 'Select context bundle', nw: '+New context', src: BUNDLES, all: BUNDLES, row: b => `<span style="color:var(--text-coloured-light-green);display:grid">${I.bulb(18)}</span><span class="asp-opt__txt"><b>${esc(b.name)}</b><span>${b.n} artifacts · ${esc(b.desc)}</span></span>`, view: 'ctx' }
    }[k];
    const sel = a[k], q = st.mq;
    const extra = sel.filter(id => !conf.src.some(x => x.id === id)).map(id => byId(conf.all, id)).filter(Boolean);
    const rows = conf.src.concat(extra).filter(x => !q || x.name.toLowerCase().includes(q));
    body = `<div class="asp-lab"><span>${conf.lab}<span class="as-req"> *</span></span></div>
      <div class="asp-sel is-focus"><span class="asp-sel__w">${sel.map(id => { const x = byId(conf.all, id); return x ? `<span class="as-chip">${esc(x.name)}<button data-asrm="${id}" aria-label="Remove ${esc(x.name)}">${I.x(12)}</button></span>` : ''; }).join('')}<input id="asMq" value="${esc(q)}" placeholder="${sel.length ? '' : 'Search'}" aria-label="${conf.lab}" autocomplete="off"></span><button class="as-new" data-asp="new-${k}">${conf.nw}</button></div>
      <div class="asp-list" role="listbox" aria-multiselectable="true">${rows.map(x => `<button class="asp-opt${sel.includes(x.id) ? ' is-checked' : ''}" role="option" aria-selected="${sel.includes(x.id)}" data-astog="${x.id}">${cb(sel.includes(x.id))}${conf.row(x)}</button>`).join('') || '<div class="asp-empty">Nothing matches.</div>'}
      ${conf.view ? `<button class="as-link asp-all" data-asp="view-${conf.view}">${I.expand(16)}View all</button>` : ''}</div>`;
  }
  P.innerHTML = panelHead(n) + `<div class="asp-body">${body}</div>`;
  P.style.cssText = TONE(n.tone);
  const mq = $('#asMq', P); if (mq && st.focusMq) { mq.focus(); mq.setSelectionRange(mq.value.length, mq.value.length); }
  if (k === 'de') wireRte(P);
}
const gtag = t => `<span class="as-tag" data-t="${t.toLowerCase()}">${t === 'Code' ? sv('<path d="M7 8l-4 4 4 4M17 8l4 4-4 4M14 4l-4 16"/>', 14) : I.pen(14)}${t}</span>`;
function rte(id, label, val, help, ph, big) {
  return `<div class="cq-field"><div class="asp-lab"><span>${label}<span class="as-req">*</span></span><button class="as-link" data-asex="${id}">See example</button></div>
    <div class="as-rte" id="asR_${id}"><div class="as-rte__bar" role="toolbar" aria-label="${label} formatting">
      <button data-cmd="bold" aria-label="Bold">${I.b(16)}</button><button data-cmd="italic" aria-label="Italic">${I.i(16)}</button><button data-cmd="underline" aria-label="Underline">${I.u(16)}</button>
      <button data-cmd="insertUnorderedList" aria-label="Bulleted list">${I.ul(16)}</button><button data-cmd="insertOrderedList" aria-label="Numbered list">${I.ol(16)}</button><button data-cmd="link" aria-label="Link">${I.link(16)}</button><i></i>
      <button class="as-size" data-cmd="size" aria-haspopup="menu">Medium${I.chevD(14)}</button></div>
      <div class="as-rte__ed" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${label}" data-f="${id}" data-ph="${esc(ph)}">${esc(val).replace(/\n/g, '<br>')}</div>
      ${big ? `<button class="as-rte__x" data-cmd="expand" aria-label="Expand">${I.tt(16)}</button>` : ''}</div>
    <span class="as-help">${help}</span></div>`;
}
function wireRte(P) {
  P.querySelectorAll('.as-rte__ed').forEach(ed => {
    ed.addEventListener('input', () => { const a = cur(); a[ed.dataset.f === 'dom' ? 'domain' : 'exp'] = ed.innerText.trim(); a.dirty = true; renderTop(); renderCanvas(); });
    ed.addEventListener('focus', () => { st.deSnap = snapshot(); });
    ed.addEventListener('blur', () => { if (st.deSnap && st.deSnap !== snapshot()) { st.hist.push(st.deSnap); st.fut = []; renderTb(); } st.deSnap = null; });
  });
  P.querySelectorAll('.as-rte__bar button, .as-rte__x').forEach(b => b.addEventListener('mousedown', e => e.preventDefault()));
  P.addEventListener('click', e => {
    const b = e.target.closest('[data-cmd]'); if (!b) return;
    const box = b.closest('.as-rte'), ed = box.querySelector('.as-rte__ed'), c = b.dataset.cmd;
    if (c === 'expand') { box.classList.toggle('is-big'); return; }
    if (c === 'size') {
      const old = box.querySelector('.as-sizes'); if (old) return old.remove();
      const m = document.createElement('div'); m.className = 'as-sizes'; m.setAttribute('role', 'menu');
      m.style.left = (b.offsetLeft) + 'px';
      m.innerHTML = [['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large'], ['xl', 'Extra Large']].map(([v, t]) => `<button role="menuitem" data-sz="${v}">${t}</button>`).join('');
      b.parentElement.appendChild(m);
      m.addEventListener('click', ev => { const s = ev.target.closest('[data-sz]'); if (!s) return; ev.stopPropagation(); ed.dataset.size = s.dataset.sz; b.firstChild.textContent = s.textContent; m.remove(); ed.focus(); });
      return;
    }
    ed.focus();
    if (c === 'link') { const u = prompt('Link address', 'https://'); if (u) document.execCommand('createLink', false, u); }
    else document.execCommand(c);
    b.classList.toggle('is-on', document.queryCommandState && document.queryCommandState(c));
    ed.dispatchEvent(new Event('input'));
  });
}

/* ── pickers ── */
function hubModal() {
  const s = { prov: new Set(), q: '', mine: false, sel: cur().model };
  const draw = () => {
    const list = MODELS.slice(5).filter(m => (!s.prov.size || s.prov.has(m.p)) && (!s.q || m.name.toLowerCase().includes(s.q)) && (!s.mine || m.by === 'Savio'));
    $('#asHubSide').innerHTML = `<div class="as-pk__cap">Model providers</div>${PROVS.map(([k, n]) => `<label class="as-pk__prov${s.prov.has(k) ? ' is-checked' : ''}" data-hp="${k}">${prov(k)}${n}${cb(s.prov.has(k))}</label>`).join('')}`;
    $('#asHubMine').classList.toggle('is-on', s.mine); $('#asHubMine').innerHTML = cb(s.mine) + 'Created by me';
    $('#asHubGrid').innerHTML = `<h3 class="as-pk__h">All models (${list.length})</h3><div class="as-mgrid">${list.map(m => `<div class="as-mcard${s.sel === m.id ? ' is-sel' : ''}" role="button" tabindex="0" data-hm="${m.id}" aria-pressed="${s.sel === m.id}">
      <div class="as-mcard__row"><span class="as-lt32">${prov(m.p, 20)}</span><span class="as-mcard__txt"><b>${esc(m.name)}</b>${m.sub ? `<span>${esc(m.sub)}</span>` : ''}</span></div>
      <div class="as-mcard__bot"><span class="as-tag">${esc(m.mid)}</span>${m.custom ? '<span class="as-tag">Custom</span>' : ''}${av(m.by, m.photo)}<span class="as-dots">${I.dots(16)}</span></div>
      ${s.sel === m.id ? `<span class="as-mcard__tick">${I.check(18)}</span>` : ''}</div>`).join('') || '<div class="asp-empty">No models match these filters.</div>'}</div>`;
  };
  const m = modal(`${head('Model hub')}<div class="as-pk__main"><aside class="as-pk__side" id="asHubSide"></aside><div class="as-pk__cont">
    <div class="as-pk__bar"><button class="as-fchip">Group by: All${I.chevD(16)}</button><button class="as-fchip as-fchip--sq" id="asHubMine"></button>
      <label class="cq-search">${ds('search')}<input id="asHubQ" placeholder="Search models" aria-label="Search models"></label><button class="cq-btn cq-btn--primary" data-asp="newmodel">${ds('plus')}New model</button></div>
    <div class="as-pk__scroll" id="asHubGrid"></div></div></div>`, 'as-pk');
  draw();
  m.addEventListener('click', e => {
    const p = e.target.closest('[data-hp]'); if (p) { e.preventDefault(); s.prov.has(p.dataset.hp) ? s.prov.delete(p.dataset.hp) : s.prov.add(p.dataset.hp); return draw(); }
    if (e.target.closest('#asHubMine')) { s.mine = !s.mine; return draw(); }
    const c = e.target.closest('[data-hm]'); if (c) { s.sel = c.dataset.hm; draw(); setTimeout(() => { closeModal(); st.listOpen = false; commit(a => { a.model = s.sel; }); renderPanel(); toast(`${modelOf(s.sel).name} is the model now.`); }, 220); }
  });
  $('#asHubQ', m).addEventListener('input', e => { s.q = e.target.value.trim().toLowerCase(); draw(); });
}
function toolsModal() {
  const s = { sel: new Set(cur().tools), cat: null, exp: new Set(['kd', 'ext', 'oth']), q: '', page: 0 };
  const draw = () => {
    const subs = s.cat ? (CATS.find(c => c.k === s.cat) ? CATS.find(c => c.k === s.cat).subs.map(x => x[0]) : [s.cat]) : null;
    const list = TOOLS.filter(t => (!subs || subs.includes(t.sub)) && (!s.q || (t.name + t.desc).toLowerCase().includes(s.q)));
    const pages = Math.max(1, Math.ceil(list.length / 10)); s.page = Math.min(s.page, pages - 1);
    const rows = list.slice(s.page * 10, s.page * 10 + 10), allOn = rows.length && rows.every(t => s.sel.has(t.id));
    $('#asTkSide').innerHTML = `<div class="as-pk__cap">Categories</div>${CATS.map(c => `<button class="as-cat${s.exp.has(c.k) ? ' is-exp' : ''}${s.cat === c.k ? ' is-on' : ''}" data-tc="${c.k}"><span class="as-lt" style="width:20px;height:20px;background:${c.c};color:#fff"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">${TT[c.g][1]}</svg></span><span>${esc(c.n)}</span><span class="as-cat__chev" data-tx="${c.k}">${I.chevD(16)}</span></button>
      ${s.exp.has(c.k) ? `<div class="as-sub">${c.subs.map(([k, n]) => `<button class="as-cat${s.cat === k ? ' is-on' : ''}" data-tc="${k}"><span>${esc(n)}</span></button>`).join('')}</div>` : ''}`).join('')}`;
    $('#asTkTbl').innerHTML = `<div class="as-tbl" role="table" aria-label="Tools"><div class="as-tr is-head" role="row"><span data-tall role="columnheader" style="cursor:pointer">${cb(allOn)}</span><span role="columnheader">Tool</span><span role="columnheader">Tool type</span><span role="columnheader">Created by</span><span role="columnheader">Last updated</span></div>
      ${rows.map(t => `<div class="as-tr${s.sel.has(t.id) ? ' is-sel' : ''}" role="row" data-tt="${t.id}" aria-selected="${s.sel.has(t.id)}"><span>${cb(s.sel.has(t.id))}</span><span class="as-tool">${tmark(t.mk, 28)}<span class="asp-opt__txt"><b>${esc(t.name)}</b><span>${esc(t.desc)}</span></span></span><span><span class="as-tag">${esc(t.type)}</span></span><span class="as-who">${av(t.by)}${esc(t.by)}</span><span class="as-date">${esc(t.at)}</span></div>`).join('') || '<div class="asp-empty" style="padding:32px">No tools in this category yet.</div>'}</div>
      <div class="as-pager"><span>Showing ${list.length ? s.page * 10 + 1 : 0}-${Math.min(list.length, s.page * 10 + 10)} of ${list.length}</span><span class="as-pager__p"><button data-tp="${s.page - 1}" aria-label="Previous page"${s.page ? '' : ' disabled'}>${I.chevL(16)}</button>${Array.from({ length: pages }, (_, i) => `<button class="${i === s.page ? 'is-on' : ''}" data-tp="${i}">${i + 1}</button>`).join('')}<button data-tp="${s.page + 1}" aria-label="Next page"${s.page < pages - 1 ? '' : ' disabled'}>${I.chevR(16)}</button></span></div>`;
    $('#asTkN').textContent = s.sel.size ? `${s.sel.size} Tool${s.sel.size > 1 ? 's' : ''} selected` : '';
    $('#asTkAdd').disabled = !s.sel.size;
  };
  const m = modal(`${head('All tools')}<div class="as-pk__main"><aside class="as-pk__side" id="asTkSide"></aside><div class="as-pk__cont">
    <div class="as-pk__bar"><button class="as-fchip">App${I.chevD(16)}</button><button class="as-fchip">${I.filter(16)}Sort by</button>
      <label class="cq-search">${ds('search')}<input id="asTkQ" placeholder="Search tools" aria-label="Search tools"></label><button class="cq-btn cq-btn--primary" data-asp="new-tools">${ds('plus')}New Tool</button></div>
    <div class="as-pk__scroll" id="asTkTbl"></div></div></div>
    <div class="as-modal__foot"><span class="as-foot-note is-r" id="asTkN"></span><button class="cq-btn cq-btn--primary" id="asTkAdd">Add selected tools</button></div>`, 'as-pk');
  m.style.width = '1364px'; m.style.height = 'min(756px, calc(100vh - 48px))';
  draw();
  m.addEventListener('click', e => {
    const x = e.target.closest('[data-tx]'); if (x) { e.stopPropagation(); s.exp.has(x.dataset.tx) ? s.exp.delete(x.dataset.tx) : s.exp.add(x.dataset.tx); return draw(); }
    const c = e.target.closest('[data-tc]'); if (c) { s.cat = s.cat === c.dataset.tc ? null : c.dataset.tc; if (CATS.some(k => k.k === c.dataset.tc)) s.exp.add(c.dataset.tc); s.page = 0; return draw(); }
    const r = e.target.closest('[data-tt]'); if (r) { s.sel.has(r.dataset.tt) ? s.sel.delete(r.dataset.tt) : s.sel.add(r.dataset.tt); return draw(); }
    if (e.target.closest('[data-tall]')) { const rows = [...m.querySelectorAll('[data-tt]')].map(n => n.dataset.tt), on = rows.every(id => s.sel.has(id)); rows.forEach(id => on ? s.sel.delete(id) : s.sel.add(id)); return draw(); }
    const p = e.target.closest('[data-tp]'); if (p && !p.disabled) { s.page = +p.dataset.tp; return draw(); }
    if (e.target.closest('#asTkAdd')) { const v = [...s.sel]; closeModal(); commit(a => { a.tools = v; }); renderPanel(); toast(`${v.length} tool${v.length > 1 ? 's' : ''} connected.`); }
  });
  $('#asTkQ', m).addEventListener('input', e => { s.q = e.target.value.trim().toLowerCase(); s.page = 0; draw(); });
}
function guardsModal() {
  const s = { sel: new Set(cur().guards), f: 'all', mine: false, q: '' };
  const draw = () => {
    const list = GUARDS.slice(5).concat(GUARDS.slice(0, 5)).filter(g => (s.f === 'all' || g.type.toLowerCase() === s.f) && (!s.mine || g.by === 'Savio') && (!s.q || g.name.toLowerCase().includes(s.q)));
    m.querySelectorAll('[data-gf]').forEach(b => b.classList.toggle('is-on', b.dataset.gf === s.f));
    $('#asGkMine').classList.toggle('is-on', s.mine); $('#asGkMine').innerHTML = cb(s.mine) + 'Created by me';
    $('#asGkGrid').innerHTML = `<div class="as-mgrid">${list.map(g => `<div class="as-mcard${s.sel.has(g.id) ? ' is-sel is-tint' : ''}" role="checkbox" tabindex="0" aria-checked="${s.sel.has(g.id)}" data-gg="${g.id}">
      <div class="as-mcard__row" style="padding-right:24px"><span class="as-lt32" style="color:var(--text-coloured-${g.tone})">${I.shield(18)}</span><span class="as-mcard__txt"><b>${esc(g.name)}</b><span>${esc(g.desc)}</span></span></div>
      <div class="as-mcard__bot">${gtag(g.type)}${av(g.by, g.photo)}</div>${cb(s.sel.has(g.id))}</div>`).join('') || '<div class="asp-empty">No guardrails match.</div>'}</div>`;
    $('#asGkN').textContent = s.sel.size ? `${s.sel.size} Guardrail${s.sel.size > 1 ? 's' : ''} selected` : '';
    $('#asGkAdd').disabled = !s.sel.size;
  };
  const m = modal(`${head('All Guardrails')}<div class="as-pk__cont" style="flex:1;min-height:0">
    <div class="as-pk__bar"><button class="as-fchip" data-gf="all">All</button><button class="as-fchip" data-gf="prompt">${I.pen(16)}Prompt</button><button class="as-fchip" data-gf="code">${sv('<path d="M7 8l-4 4 4 4M17 8l4 4-4 4M14 4l-4 16"/>', 16)}Code</button><button class="as-fchip as-fchip--sq" id="asGkMine"></button>
      <label class="cq-search">${ds('search')}<input id="asGkQ" placeholder="Search guardrails" aria-label="Search guardrails"></label><button class="cq-btn cq-btn--primary" data-asp="new-guards">${ds('plus')}New Guardrail</button></div>
    <div class="as-pk__scroll" id="asGkGrid"></div></div>
    <div class="as-modal__foot"><span class="as-foot-note is-r" id="asGkN"></span><button class="cq-btn cq-btn--primary" id="asGkAdd">Add selected Guardrails</button></div>`, 'as-gk');
  draw();
  m.addEventListener('click', e => {
    const f = e.target.closest('[data-gf]'); if (f) { s.f = f.dataset.gf; return draw(); }
    if (e.target.closest('#asGkMine')) { s.mine = !s.mine; return draw(); }
    const g = e.target.closest('[data-gg]'); if (g) { s.sel.has(g.dataset.gg) ? s.sel.delete(g.dataset.gg) : s.sel.add(g.dataset.gg); return draw(); }
    if (e.target.closest('#asGkAdd')) { const v = [...s.sel]; closeModal(); commit(a => { a.guards = v; }); renderPanel(); toast(`${v.length} guardrail${v.length > 1 ? 's' : ''} added.`); }
  });
  $('#asGkQ', m).addEventListener('input', e => { s.q = e.target.value.trim().toLowerCase(); draw(); });
}
function newGuardModal() {
  const s = { step: 1, type: 'Prompt' };
  const draw = () => {
    const nm = $('#asGn', m) ? $('#asGn', m).value : (s.nm || ''), ds_ = $('#asGd', m) ? $('#asGd', m).value : (s.ds || ''); s.nm = nm; s.ds = ds_;
    $('#asGsteps', m).innerHTML = `<button class="${s.step === 1 ? 'is-on' : ''}" data-gs="1">${s.step > 1 ? `<span class="as-sdone">${I.check(14)}</span>` : '<span class="as-sdot"></span>'}1. Basic details</button><button class="${s.step === 2 ? 'is-on' : ''}" data-gs="2"${s.nm.trim() ? '' : ' disabled'}><span class="as-sdot"></span>2. Define guardrail</button>`;
    $('#asGbody', m).innerHTML = s.step === 1 ? `<div class="cq-field"><label class="cq-field__label" for="asGn">Guardrail name<span class="as-req">*</span></label><div class="cq-control"><input id="asGn" value="${esc(s.nm)}" placeholder="e.g. Policy checker" autofocus></div></div>
        <div class="cq-field"><label class="cq-field__label" for="asGd">Description</label><div class="cq-control cq-control--textarea"><textarea id="asGd" placeholder="What this guardrail protects against">${esc(s.ds)}</textarea></div></div>
        <div class="cq-field"><span class="cq-field__label">Type</span><div class="as-type"><button class="${s.type === 'Prompt' ? 'is-on' : ''}" data-gty="Prompt">${I.pen(18)}<span><b>Prompt</b><span>Describe the rule in plain words.</span></span></button><button class="${s.type === 'Code' ? 'is-on' : ''}" data-gty="Code">${sv('<path d="M7 8l-4 4 4 4M17 8l4 4-4 4M14 4l-4 16"/>', 18)}<span><b>Code</b><span>Write a check that runs on every answer.</span></span></button></div></div>`
      : `<textarea class="as-big" id="asGp" placeholder="${s.type === 'Code' ? 'def check(answer):\n    return True' : 'Describe your guardrail by prompt'}" autofocus>${esc(s.pr || '')}</textarea>`;
    $('#asGnext', m).textContent = s.step === 1 ? 'Next' : 'Create guardrail';
    const val = () => { $('#asGnext', m).disabled = s.step === 1 ? !$('#asGn', m).value.trim() : !$('#asGp', m).value.trim(); };
    m.querySelectorAll('#asGbody input, #asGbody textarea').forEach(i => i.addEventListener('input', val)); val();
    const f = $('#asGbody [autofocus]', m); if (f) f.focus();
  };
  const m = modal(`${head('New Guardrail')}<div class="as-stepbar"><div class="as-steps" id="asGsteps"></div></div><div class="as-modal__body" id="asGbody" style="padding:12px 16px;min-height:400px"></div>
    <div class="as-modal__foot"><button class="cq-btn cq-btn--primary cq-btn--wide" id="asGnext">Next</button></div>`, '');
  m.style.width = '840px';
  draw();
  m.addEventListener('click', e => {
    const t = e.target.closest('[data-gty]'); if (t) { s.nm = $('#asGn', m).value; s.ds = $('#asGd', m).value; s.type = t.dataset.gty; return draw(); }
    const g = e.target.closest('[data-gs]'); if (g && !g.disabled) { if (s.step === 2) s.pr = $('#asGp', m).value; s.step = +g.dataset.gs; return draw(); }
    if (e.target.closest('#asGnext')) {
      if (s.step === 1) { s.nm = $('#asGn', m).value; s.ds = $('#asGd', m).value; s.step = 2; return draw(); }
      const id = 'g' + Date.now().toString(36);
      GUARDS.splice(5, 0, { id, name: s.nm.trim(), desc: s.ds.trim() || $('#asGp', m).value.trim().slice(0, 80), type: s.type, tone: 'blue', by: 'Savio' });
      closeModal(); commit(a => { a.guards = a.guards.concat(id); }); renderPanel(); toast(`Created ${s.nm.trim()} and added it to this assistant.`);
    }
  });
}
function bundleModal() {
  const s = { cells: {}, open: null, exp: 0 };
  const total = () => Object.keys(s.cells).length;
  const draw = () => {
    $('#asMx', m).innerHTML = `<div class="as-mx__col"><div class="as-mx__hd"><b>${I.matrix(18)}Artifact type</b><span>Select an artifact from any type</span></div>
      ${ATYPES.map(([n, d, c]) => `<div class="as-mx__rw"><b><span style="color:${c};display:grid">${I.skill(18)}</span>${n}</b><span>${d}</span></div>`).join('')}</div>
      <div class="as-mx__lay">${LAYERS.map(([n, d, c], li) => `<div><div class="as-mx__hd"><b><svg width="28" height="18" viewBox="0 0 28 18" aria-hidden="true"><path d="M14 1 27 9 14 17 1 9z" fill="${c}"/></svg>${n}</b><span>${d}</span></div>
        ${ATYPES.map((_, ri) => { const key = li + ':' + ri, v = s.cells[key], open = s.open === key;
          return `<div class="as-mx__cell"><button class="as-mx__sel${open ? ' is-open' : ''}${v ? ' is-set' : ''}" data-mx="${key}" aria-expanded="${open}">${v ? `<span style="display:inline-flex;align-items:center;gap:6px">${I.skill(16)}${esc(v)}</span>` : 'Select'}${v ? `<span data-mxrm="${key}" aria-label="Clear" role="button">${I.x(14)}</span>` : I.plus(16)}</button>
          ${open ? `<div class="as-mx__pop"><div style="display:flex;gap:8px"><label class="cq-search" style="flex:1">${ds('search', 16)}<input placeholder="Search artifacts..." aria-label="Search artifacts"></label><button class="cq-btn cq-btn--primary">${ds('plus')}New</button></div>
            ${ARTS.map(([an, ad, vs], ai) => `<div class="as-art"><div class="as-art__h" data-mxa="${ai}">${I.skill(16)}<span class="asp-opt__txt"><b>${an}</b><span>${ad}</span></span><span class="as-vers">${vs.length} vers.</span>${s.exp === ai ? I.chevD(16) : I.chevR(16)}</div>
              ${s.exp === ai ? vs.map((v, vi) => `<div class="as-art__v${vi === 0 ? ' is-on' : ''}" data-mxv="${an} ${v}">${v}${vi === 0 ? '<span class="as-latest">Latest</span>' : ''}<em>${['Aug 12, 2026', 'Jul 28, 2026', 'Jul 28, 2026'][vi]}</em></div>`).join('') : ''}</div>`).join('')}</div>` : ''}</div>`; }).join('')}</div>`).join('')}</div>`;
    $('#asBdN', m).textContent = `${total()} artifact${total() === 1 ? '' : 's'} selected in total`;
    $('#asBdGo', m).disabled = !($('#asBn', m).value.trim() && $('#asBdesc', m).value.trim() && total());
  };
  const m = modal(`<div class="as-modal__head"><h2 style="display:flex;align-items:center;gap:8px">${I.chevL(16)}<span style="color:var(--text-teritiary);font-weight:400">Context studio /</span> Create new bundle</h2><button class="as-x" data-asclose aria-label="Close">${I.x(20)}</button></div>
    <div class="as-modal__body" style="background:var(--backgrounds-page-bg-1);gap:0">
      <div class="as-bd__top"><div style="display:flex;flex-direction:column;gap:16px"><h2>New bundle</h2>
        <div class="cq-field"><label class="cq-field__label" for="asBn">Bundle Name<span class="as-req"> *</span></label><div class="cq-control"><input id="asBn" placeholder="e.g. Customer Support Master Context" autofocus></div></div>
        <div class="cq-field"><label class="cq-field__label" for="asBdesc">Description<span class="as-req"> *</span></label><div class="cq-control"><input id="asBdesc" placeholder="Brief explanation of what this collection of artifacts represent"></div></div></div>
        <div class="as-how"><span class="as-how__cap">How it works</span>
          <div class="as-how__it"><span class="as-lt" style="width:24px;height:24px;background:var(--backgrounds-badge-blue);color:var(--text-coloured-blue)">${I.tick(14)}</span><span><b>Pick one per type</b><span>Select exactly one artifact per type (e.g. Glossary, ontology) from each layer: Dom, Org, and Sol.</span></span></div>
          <div class="as-how__it"><span class="as-lt" style="width:24px;height:24px;background:var(--backgrounds-badge-purple);color:var(--text-coloured-purple)">${I.matrix(14)}</span><span><b>Build your matrix</b><span>Combine selections across layers to form a complete context bundle tailored to a specific use case.</span></span></div>
          <div class="as-how__it"><span class="as-lt" style="width:24px;height:24px;background:var(--backgrounds-badge-orange);color:var(--text-coloured-orange)">${I.link(14)}</span><span><b>Reuse everywhere</b><span>Attach the bundle to any assistant or agent. One bundle gives it all the context it needs.</span></span></div>
          <button class="cq-btn cq-btn--tonal cq-btn--sm" style="align-self:flex-start;height:24px;padding:0 8px">${I.play(12)}Watch tutorial</button></div></div>
      <div class="as-mx__h"><div><h3>Artifact Selection Matrix</h3><p>Map specialized domain knowledge, standards, and rules across your execution scopes.</p></div><span class="as-maxp">${I.info(16)}Max 1 of each type per layer</span></div>
      <div class="as-mx" id="asMx"></div></div>
    <div class="as-modal__foot"><span class="as-foot-note" id="asBdN"></span><button class="cq-btn cq-btn--outline2" data-asclose>Cancel</button><button class="cq-btn cq-btn--primary" id="asBdGo">Create Bundle</button></div>`, 'as-bd');
  draw();
  m.addEventListener('input', e => { if (e.target.id === 'asBn' || e.target.id === 'asBdesc') $('#asBdGo', m).disabled = !($('#asBn', m).value.trim() && $('#asBdesc', m).value.trim() && total()); });
  m.addEventListener('click', e => {
    const rm = e.target.closest('[data-mxrm]'); if (rm) { e.stopPropagation(); delete s.cells[rm.dataset.mxrm]; return draw(); }
    const c = e.target.closest('[data-mx]'); if (c) { s.open = s.open === c.dataset.mx ? null : c.dataset.mx; s.exp = 0; return draw(); }
    const ah = e.target.closest('[data-mxa]'); if (ah) { s.exp = s.exp === +ah.dataset.mxa ? -1 : +ah.dataset.mxa; return draw(); }
    const v = e.target.closest('[data-mxv]'); if (v) { s.cells[s.open] = v.dataset.mxv; s.open = null; return draw(); }
    if (e.target.closest('#asBdGo')) {
      const id = 'b' + Date.now().toString(36), name = $('#asBn', m).value.trim();
      BUNDLES.unshift({ id, name, desc: $('#asBdesc', m).value.trim(), n: total() });
      closeModal(); commit(a => { a.ctx = a.ctx.concat(id); }); renderPanel(); toast(`Created the ${name} bundle and attached it.`);
    }
  });
}

/* ── lifecycle ── */
function publish() {
  const a = cur(); if (!ready(a)) return;
  a.status = 'publishing'; a.dirty = false; renderTop(); renderList();
  clearTimeout(a.t);
  a.t = setTimeout(() => { a.status = 'live'; a.isNew = false; if (st.cur === a.id) renderTop(); renderList(); toast(`${a.name} is live. Your teams can chat with it now.`); }, 3200);
}
function logsHtml(a) {
  const rows = a.status === 'draft' && a.isNew ? [] : [
    ['Today, 10:42', 'Can you review this insurance claim and tell me if there are any issues or risks of rejection?', 'Maya Iyer', '2.4s', 'Answered'],
    ['Today, 09:15', 'What does the policy say about pre-authorization for knee surgery?', 'Rahul Shah', '1.8s', 'Answered'],
    ['Yesterday, 17:03', 'Draft a response to this denial letter.', 'Sana Kapoor', '3.1s', 'Answered'],
    ['Yesterday, 11:20', 'Explain the pre-authorization rules for imaging.', 'Arjun Rao', '—', 'Handed to a human'],
    ['20 Nov, 16:48', 'Brainstorm ways to reduce claim turnaround.', 'Savio Govindu', '2.0s', 'Answered']];
  return `<div class="asl-card"><div class="asl-h"><span>Conversations</span><span class="as-help">${rows.length ? 'Last 7 days' : ''}</span></div>
    ${rows.length ? `<div class="asl-r is-head"><span>When</span><span>Question</span><span>Asked by</span><span>Latency</span><span>Outcome</span></div>${rows.map(r => `<div class="asl-r"><span>${r[0]}</span><b>${esc(r[1])}</b><span>${r[2]}</span><span>${r[3]}</span><span>${r[4]}</span></div>`).join('')}`
      : `<div class="as-empty" style="min-height:280px"><b>No conversations yet</b><p>Logs show up here once the assistant is published and people chat with it.</p></div>`}</div>`;
}

function wireBuilder() {
  const cv = $('#asbCanvas');
  B.addEventListener('click', e => {
    const t = e.target.closest('[data-asb]');
    if (st.pop && !e.target.closest('.asb-tb')) { st.pop = null; renderTb(); }
    if (t) {
      const k = t.dataset.asb, a = cur();
      if (k === 'back') return closeBuilder();
      if (k === 'rename') { st.rename = true; return renderTop(); }
      if (k === 'editor' || k === 'logs') { st.mode = k; $('#asbCanvas').hidden = k !== 'editor'; $('#asbLogs').hidden = k !== 'logs'; $('#asbPanel').hidden = k !== 'editor' || !st.node; if (k === 'logs') $('#asbLogs').innerHTML = logsHtml(a); return renderTop(); }
      if (k === 'publish') return publish();
      if (k === 'draft') { a.dirty = false; renderList(); return toast(`Saved ${a.name} as a draft.`); }
      if (k === 'stop') { clearTimeout(a.t); a.status = 'draft'; renderTop(); renderList(); return toast('Stopped the deployment. The assistant is a draft again.'); }
      if (k === 'offline') { a.status = 'offline'; a.dirty = false; renderTop(); renderList(); return toast(`${a.name} is offline. Chats are paused until you bring it back.`); }
      if (k === 'online') return publish();
      if (k === 'chat') return openChat(a.id, 'builder');
      if (k === 'more') return openMenu(t, [['del', 'Delete assistant', I.trash(18), 'is-danger'], ['market', a.market ? 'Remove from Marketplace' : 'Post to Marketplace', I.share(18)]], 'b:' + a.id);
      if (k === 'pclose') return openNode(null);
      if (k === 'zoom' || k === 'notes') { st.pop = st.pop === k ? null : k; return renderTb(); }
      if (k === 'undo' && st.hist.length) { st.fut.push(snapshot()); return restore(st.hist.pop()); }
      if (k === 'redo' && st.fut.length) { st.hist.push(snapshot()); return restore(st.fut.pop()); }
      return;
    }
    const z = e.target.closest('[data-aszoom]'); if (z) { st.pop = null; if (z.dataset.aszoom === 'fit') return fit(); st.zoom = +z.dataset.aszoom; applyZoom(); return renderTb(); }
    const n = e.target.closest('[data-asnode]'); if (n && !st.moved) return openNode(n.dataset.asnode);
    const P = $('#asbPanel');
    if (P.contains(e.target)) {
      const a = cur();
      const mo = e.target.closest('[data-asmodel]'); if (mo) { st.listOpen = false; commit(x => { x.model = mo.dataset.asmodel; }); return renderPanel(); }
      const tg = e.target.closest('[data-astog]'); if (tg) { const id = tg.dataset.astog; st.focusMq = false; commit(x => { x[st.node] = x[st.node].includes(id) ? x[st.node].filter(y => y !== id) : x[st.node].concat(id); }); return renderPanel(); }
      const rm = e.target.closest('[data-asrm]'); if (rm) { const id = rm.dataset.asrm; commit(x => { x[st.node] = x[st.node].filter(y => y !== id); }); return renderPanel(); }
      const ex = e.target.closest('[data-asex]'); if (ex) { const ed = P.querySelector(`[data-f="${ex.dataset.asex}"]`); ed.innerText = ex.dataset.asex === 'dom' ? DOMAIN_EX : EXP_EX; st.hist.push(snapshot()); st.fut = []; ed.dispatchEvent(new Event('input')); renderTb(); return; }
      const p = e.target.closest('[data-asp]');
      if (p) { const v = p.dataset.asp;
        if (v === 'reopen') { st.listOpen = true; st.focusMq = true; return renderPanel(); }
        if (v === 'hub') return hubModal();
        if (v === 'view-tools') return toolsModal();
        if (v === 'view-guards') return guardsModal();
        if (v === 'view-ctx' || v === 'new-ctx') return bundleModal();
        if (v === 'new-guards') return newGuardModal();
        if (v === 'newmodel') return toast('New models are added in the Model hub. Opening it there keeps this assistant as a draft.');
        return toast(v === 'new-tools' ? 'New tools are built in the Tools library.' : 'New skills are written in the Skills library.');
      }
      const sel = e.target.closest('.asp-sel'); if (sel && !e.target.closest('button')) { const i = sel.querySelector('input'); if (i) i.focus(); }
    }
  });
  B.addEventListener('input', e => {
    if (e.target.id === 'asMq') { st.mq = e.target.value.trim().toLowerCase(); st.focusMq = true; renderPanel(); }
  });
  B.addEventListener('keydown', e => {
    if (e.target.id === 'asRen') { if (e.key === 'Enter' || e.key === 'Escape') { if (e.key === 'Enter' && e.target.value.trim()) { cur().name = e.target.value.trim(); renderCanvas(); renderList(); } st.rename = false; renderTop(); } return; }
    const n = e.target.closest('.asb-pill'); if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openNode(n.closest('[data-asnode]').dataset.asnode); }
  });
  B.addEventListener('focusout', e => { if (e.target.id === 'asRen') setTimeout(() => { if (st.rename) { if (e.target.value.trim()) { cur().name = e.target.value.trim(); renderCanvas(); renderList(); } st.rename = false; renderTop(); } }, 0); });
  /* pan the canvas by dragging its background; wheel + ctrl zooms */
  let drag = null;
  cv.addEventListener('mousedown', e => { if (e.button || e.target.closest('.asb-node, .asb-tb')) return; drag = { x: e.clientX, y: e.clientY, p: st.pan.slice() }; st.moved = false; });
  addEventListener('mousemove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 3) { st.moved = true; cv.classList.add('is-panning'); } st.pan = [drag.p[0] + dx, drag.p[1] + dy]; applyZoom(); });
  addEventListener('mouseup', () => { if (drag) { drag = null; cv.classList.remove('is-panning'); setTimeout(() => { st.moved = false; }, 0); } });
  cv.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); st.zoom = Math.max(.5, Math.min(1.5, Math.round((st.zoom - Math.sign(e.deltaY) * .1) * 10) / 10)); applyZoom(); renderTb(); }, { passive: false });
}

/* ══ Chat ══ */
let C = null;
const HIST = [['Today', ['What’s the best use of this assistant?', 'Collaborating effectively with the claims team', 'What’s the best way to flag a risky claim?', 'Generating creative ideas for renewals']],
  ['Yesterday', ['What’s the best use of this assistant?', 'Draft a response to this denial letter', 'Explain the pre-authorization rules']], ['20 Nov', ['Appeal a denied claim using the policy', 'Share insights with the appeals team', 'Brainstorm ways to reduce claim turnaround']]];
const CHAT_MODELS = [['claude', 'Claude Haiku 4.5'], ['claude', 'Claude Sonnet 4.5'], ['openai', 'GPT-4o'], ['gemini', 'Gemini 1.5 Pro']];
function frameRect() { const f = document.querySelector('.cq-page__frame'); return f ? f.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight }; }
function placeChat() { if (!C) return; const r = frameRect(); Object.assign(C.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); }
addEventListener('resize', placeChat);
function openChat(id, from) {
  const a = AS[id]; if (!a) return;
  if (!C) { C = document.createElement('div'); C.className = 'cq asc'; C.id = 'asChat'; C.setAttribute('role', 'region'); C.setAttribute('aria-label', 'Assistant chat'); document.body.appendChild(C); wireChat(); }
  st.ret = from || 'list'; st.chatId = id; st.cfgOpen = st.cfgOpen ?? false; st.cfgTab = 'tools'; st.histOpen = true; st.msgs = a.chats; st.cmodel = 0; st.mpop = false; st.hsel = -1;
  if (B) B.classList.remove('is-open');
  placeChat(); C.classList.add('is-open'); st.view = 'chat';
  renderChat();
  setTimeout(() => { const t = $('#ascIn'); if (t) t.focus(); }, 30);
}
function closeChat(silent) {
  if (!C || !C.classList.contains('is-open')) return;
  C.classList.remove('is-open');
  if (silent) return;
  if (st.ret === 'builder' && st.cur === st.chatId) { B.classList.add('is-open'); st.view = 'builder'; renderTop(); } else { st.view = 'list'; renderList(); }
}
function cfgItems(a) {
  const k = st.cfgTab;
  const ids = k === 'tools' ? a.tools : k === 'skills' ? a.skills : a.guards, src = k === 'tools' ? TOOLS : k === 'skills' ? SKILLS : GUARDS;
  const items = ids.map(id => byId(src, id)).filter(Boolean);
  return items.length ? items.map(x => `<div class="asc-ci">${k === 'tools' ? tmark(x.mk, 28) : `<span class="as-lt32" style="width:28px;height:28px;color:var(--text-coloured-${k === 'skills' ? 'cyan' : x.tone})">${k === 'skills' ? I.skill(16) : I.shield(16)}</span>`}<span class="asp-opt__txt"><b>${esc(x.name)}</b><span>${esc(x.desc)}</span></span><button aria-label="View ${esc(x.name)}" title="View">${I.eye(16)}</button></div>`).join('')
    : `<div class="asp-empty">No ${k === 'guards' ? 'guardrails' : k} on this assistant yet. Add them in the editor.</div>`;
}
function botHtml(m) {
  const acts = `<div class="asc-acts"><button aria-label="Copy" data-ca="copy">${I.copy(16)}</button><button aria-label="Helpful" data-ca="up" class="${m.fb === 'up' ? 'is-on' : ''}">${I.up(16)}</button><button aria-label="Not helpful" data-ca="down" class="${m.fb === 'down' ? 'is-on' : ''}">${I.down(16)}</button><i></i><button data-ca="src">${I.globe(16)}All sources</button><button data-ca="assets">${I.folder(16)}Assets</button><button data-ca="think">${I.thought(16)}See my thoughts</button></div>`;
  return `<div class="asc-bot" data-mi="${m.i}"><button class="asc-reason" data-ca="reason" aria-expanded="${!!m.open}"><span style="display:grid">${I.skill(14)}</span>Reasoning${I.chevD(14)}</button>
    ${m.open ? `<div class="asc-steps">${m.steps.map(s => `<div>${esc(s)}</div>`).join('')}</div>` : ''}
    ${m.html.slice(0, m.shown).join('')}${m.shown < m.html.length ? '<span class="asc-typing" aria-label="Writing"><i></i><i></i><i></i></span>' : acts}</div>`;
}
function renderChat() {
  const a = AS[st.chatId], cm = CHAT_MODELS[st.cmodel];
  C.innerHTML = `<header class="asc-top"><div class="asb-crumb"><button class="as-sq" data-cc="back" aria-label="Back">${I.chevL(14)}</button><span class="as-home" data-cc="home">${I.asst(18)}Assistants</span><span>/</span><b>${esc(a.name)}</b><button class="asc-open" data-cc="editor">Open Editor</button></div>
      <button class="cq-btn cq-btn--outline2 cq-btn--sm" data-cc="assets" style="height:32px">${I.folder(16)}Assets</button><button class="asc-ib${st.histOpen ? ' is-on' : ''}" data-cc="hist" aria-label="Chat history" aria-pressed="${st.histOpen}">${I.side(18)}</button><button class="asc-ib${st.cfgOpen ? ' is-on' : ''}" data-cc="cfg" aria-label="Assistant configuration" aria-pressed="${!!st.cfgOpen}">${I.settings(18)}</button></header>
    <div class="asc-body">
      <aside class="asc-hist"${st.histOpen ? '' : ' hidden'} aria-label="Chat history"><button class="asc-new" data-cc="new">${I.chatPlus(18)}New chat</button><label class="cq-search">${ds('search', 18)}<input placeholder="Search" aria-label="Search chats"></label>
        <div class="asc-hcap">Your previous chats</div>${HIST.map(([g, xs], gi) => `<div class="asc-hgrp">${g}</div>${xs.map((x, i) => `<div class="asc-hi${st.hsel === gi * 10 + i ? ' is-on' : ''}" data-hi="${gi * 10 + i}" role="button" tabindex="0"><span>${esc(x)}</span><span class="asc-hi__a"><button aria-label="Pin" data-hia="pin">${I.pin(14)}</button><button aria-label="Rename" data-hia="ren">${I.pen(14)}</button><button aria-label="Delete" class="is-del" data-hia="del">${I.trash(14)}</button></span></div>`).join('')}`).join('')}</aside>
      <section class="asc-main"><div class="asc-scroll" id="ascScroll">${st.msgs.length ? `<div class="asc-thread">${st.msgs.map(m => m.who === 'u' ? `<div class="asc-user">${esc(m.t)}</div>` : botHtml(m)).join('')}</div>`
        : `<div class="asc-hero"><span class="asc-hero__ic">${I.asst(18)}</span><span class="asc-hero__nm">${esc(a.name)}${/assistant$/i.test(a.name) ? '' : ' Assistant'}</span><h2>Where should we begin?</h2>
          <div class="asc-sugg">${['Can you review this insurance claim and tell me if there are any issues or risks of rejection?', 'What does the policy say about pre-authorization?', 'Draft a reply to a denied claim'].map(s => `<button data-sug="${esc(s)}">${esc(s.length > 60 ? s.slice(0, 58) + '…' : s)}</button>`).join('')}</div></div>`}</div>
        <div class="asc-comp-wrap"><div class="asc-comp"><textarea id="ascIn" rows="1" placeholder="Ask anything..." aria-label="Message ${esc(a.name)}"></textarea>
          <div class="asc-comp__row"><button class="asc-cbtn" aria-label="Attach">${I.plus(18)}</button><button class="asc-cbtn asc-cbtn--pill${st.canvas ? ' is-on' : ''}" data-cc="canvas" aria-pressed="${!!st.canvas}">${I.canvas(16)}Canvas</button><span class="sp"></span>
            <button class="asc-cbtn" data-cc="model" aria-haspopup="menu" aria-expanded="${st.mpop}">${prov(cm[0], 14)}${esc(cm[1])}${I.chevD(14)}</button><button class="asc-cbtn" aria-label="Voice input">${I.mic(18)}</button><button class="asc-send" id="ascSend" aria-label="Send" disabled>${I.send(16)}</button>
            ${st.mpop ? `<div class="asc-mpop" role="menu">${CHAT_MODELS.map((x, i) => `<button role="menuitemradio" aria-checked="${i === st.cmodel}" class="${i === st.cmodel ? 'is-on' : ''}" data-cm="${i}">${prov(x[0], 14)}${esc(x[1])}</button>`).join('')}</div>` : ''}</div></div></div></section>
      <aside class="asc-cfg"${st.cfgOpen ? '' : ' hidden'} aria-label="Assistant configuration"><div class="asc-cfg__h">${I.settings(18)}<span>Assistant configuration</span><button class="as-x" data-cc="cfg" aria-label="Close">${I.x(18)}</button></div>
        <div class="asc-cfg__b"><div class="asb-seg" role="tablist">${[['tools', 'Tools'], ['skills', 'Skills'], ['guards', 'Guardrails']].map(([k, t]) => `<button class="${st.cfgTab === k ? 'is-on' : ''}" role="tab" aria-selected="${st.cfgTab === k}" data-ct="${k}">${t}</button>`).join('')}</div>${cfgItems(a)}</div></aside>
    </div>`;
  const sc = $('#ascScroll'); if (sc) sc.scrollTop = sc.scrollHeight;
  const ta = $('#ascIn');
  ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(160, ta.scrollHeight) + 'px'; $('#ascSend').disabled = !ta.value.trim() || st.busy; });
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
}
function answer(q, a) {
  const tl = a.tools.map(id => byId(TOOLS, id)).filter(Boolean).map(t => t.name), gl = a.guards.map(id => byId(GUARDS, id)).filter(Boolean).map(g => g.name);
  const claim = /claim|policy|denial|reject|authori/i.test(q);
  const steps = [`Read the question and matched it to the ${a.domain ? 'assistant’s domain' : 'request'}.`, tl.length ? `Planned to use ${tl.slice(0, 2).join(' and ')}.` : 'No tools needed for this answer.', gl.length ? `Checked the answer against ${gl.slice(0, 2).join(' and ')}.` : 'Checked the answer for anything it should not say.'];
  const html = claim ? [
    '<p>Here’s a quick review of the claim and potential risks:</p>',
    '<h4>✅ What looks good</h4><ul><li>Claim amount is within the policy coverage limit</li><li>Procedure (knee arthroscopy) is typically covered under most policies</li></ul>',
    '<h4>⚠️ Potential Issues / Risks</h4><ol><li>Missing Pre-authorization<ul><li>Some insurers require pre-approval for planned procedures</li><li>This could lead to partial approval or additional scrutiny</li></ul></li><li>Incomplete Documentation<ul><li>Diagnostic reports (e.g., MRI/X-ray) are missing</li><li>These are usually required to justify the procedure</li></ul></li></ol>',
    '<p>Next step: ask the provider for the pre-authorization reference and the MRI report before you submit.</p>']
    : [`<p>Here’s what I can do as <b>${esc(a.name)}</b>:</p>`, `<ul><li>${esc(a.domain || 'Answer questions in my area')}</li>${tl.length ? `<li>Use ${esc(tl.join(', '))} to look things up and act</li>` : ''}${gl.length ? `<li>Stay within ${esc(gl.join(', '))}</li>` : ''}</ul>`, '<p>Ask me about a specific case and I’ll walk through it step by step.</p>'];
  return { who: 'b', steps, html, shown: 0 };
}
function send(text) {
  const ta = $('#ascIn'), q = (text || ta.value).trim(); if (!q || st.busy) return;
  const a = AS[st.chatId];
  st.msgs.push({ who: 'u', t: q });
  const m = answer(q, a); m.i = st.msgs.length; st.msgs.push(m);
  st.busy = true; renderChat();
  const step = () => { m.shown++; renderChat(); if (m.shown < m.html.length) setTimeout(step, 380); else st.busy = false; };
  setTimeout(step, 650);
}
function wireChat() {
  C.addEventListener('click', e => {
    const c = e.target.closest('[data-cc]'), a = AS[st.chatId];
    if (st.mpop && !e.target.closest('.asc-mpop') && !(c && c.dataset.cc === 'model')) { st.mpop = false; renderChat(); }
    if (c) { const k = c.dataset.cc;
      if (k === 'back') return closeChat();
      if (k === 'home') { st.ret = 'list'; return closeChat(); }
      if (k === 'editor') { C.classList.remove('is-open'); return openBuilder(a.id); }
      if (k === 'hist') { st.histOpen = !st.histOpen; return renderChat(); }
      if (k === 'cfg') { st.cfgOpen = !st.cfgOpen; return renderChat(); }
      if (k === 'new') { a.chats = []; st.msgs = a.chats; st.hsel = -1; return renderChat(); }
      if (k === 'canvas') { st.canvas = !st.canvas; return renderChat(); }
      if (k === 'model') { st.mpop = !st.mpop; return renderChat(); }
      if (k === 'assets') return toast('Files this assistant made show up in Assets.');
    }
    const cm = e.target.closest('[data-cm]'); if (cm) { st.cmodel = +cm.dataset.cm; st.mpop = false; return renderChat(); }
    const ct = e.target.closest('[data-ct]'); if (ct) { st.cfgTab = ct.dataset.ct; return renderChat(); }
    const sg = e.target.closest('[data-sug]'); if (sg) return send(sg.dataset.sug);
    const ha = e.target.closest('[data-hia]'); if (ha) { e.stopPropagation(); const r = ha.closest('[data-hi]'); if (ha.dataset.hia === 'del') { r.remove(); return toast('Deleted the chat.'); } return toast(ha.dataset.hia === 'pin' ? 'Pinned to the top.' : 'Renaming opens here.'); }
    const hi = e.target.closest('[data-hi]'); if (hi) { st.hsel = +hi.dataset.hi; const q = hi.querySelector('span').textContent; a.chats = []; st.msgs = a.chats; renderChat(); return send(q); }
    const ca = e.target.closest('[data-ca]'); if (ca) { const m = st.msgs[+ca.closest('[data-mi]').dataset.mi]; const k = ca.dataset.ca;
      if (k === 'reason' || k === 'think') { m.open = !m.open; return renderChat(); }
      if (k === 'up' || k === 'down') { m.fb = m.fb === k ? null : k; return renderChat(); }
      if (k === 'copy') { try { navigator.clipboard.writeText(ca.closest('.asc-bot').innerText); } catch (x) {} return toast('Copied the answer.'); }
      return toast(k === 'src' ? 'Sources: Claims policy handbook §4.2, Provider pre-authorization list.' : 'No files were made for this answer.');
    }
    if (e.target.closest('#ascSend')) return send();
  });
}

/* ══ toast + global wiring ══ */
let tEl = null, tT = 0;
function toast(msg) { if (!tEl) { tEl = document.createElement('div'); tEl.className = 'as-toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl); } tEl.textContent = msg; tEl.classList.add('is-on'); clearTimeout(tT); tT = setTimeout(() => tEl.classList.remove('is-on'), 3200); }
document.addEventListener('click', e => {
  if (menu && menu.classList.contains('is-open')) {
    const x = e.target.closest('[data-asact]');
    if (x) { const f = menuFor; closeMenu(); return menuAct(x.dataset.asact, f); }
    if (!e.target.closest('[data-asmore], [data-asb="more"]')) closeMenu();
  }
  if (e.target.closest('[data-asclose]')) closeModal();
});
function menuAct(act, f) {
  const id = f.replace(/^(card|b):/, ''), a = AS[id];
  if (act === 'open') return openBuilder(id);
  if (act === 'chat') return a.status === 'live' ? openChat(id, 'list') : toast('Chat opens once the assistant is live.');
  if (act === 'version') return L.openDraft('assistant:' + id);
  if (act === 'dup') { const nid = 'ASN-' + Date.now().toString(36); AS[nid] = Object.assign(JSON.parse(JSON.stringify(a)), { id: nid, name: a.name + ' copy', status: 'draft', isNew: true, lx: false, chats: [], market: false }); renderList(); return toast(`Duplicated ${a.name} as a draft.`); }
  if (act === 'market') { a.market = !a.market; renderList(); return toast(a.market ? `Posted ${a.name} to the Marketplace.` : `Removed ${a.name} from the Marketplace.`); }
  if (act === 'del') {
    const m = modal(`${head('Delete assistant?')}<div class="as-modal__body"><p style="margin:0;font:400 14px/20px var(--font-geist);color:var(--text-secondary)">${esc(a.name)} and its chat history will be deleted. People who use it lose access right away.</p></div>
      <div class="as-modal__foot"><button class="cq-btn cq-btn--outline2" data-asclose>Cancel</button><button class="cq-btn" id="asDel" style="background:var(--backgrounds-button-error);color:#fff">Delete assistant</button></div>`);
    m.style.width = '440px';
    $('#asDel', m).addEventListener('click', () => { a.deleted = true; clearTimeout(a.t); closeModal(); if (B && B.classList.contains('is-open')) closeBuilder(); renderList(); toast(`Deleted ${a.name}.`); });
  }
}
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (scrim && scrim.classList.contains('is-open')) return closeModal();
  if (menu && menu.classList.contains('is-open')) return closeMenu();
  if (st.pop) { st.pop = null; return renderTb(); }
});
root.addEventListener('click', e => {
  const t = e.target.closest('[data-astab]'); if (t) { st.tab = t.dataset.astab; return renderList(); }
  if (e.target.closest('[data-asnew]')) return newModal();
  const m = e.target.closest('[data-asmore]'); if (m) { e.stopPropagation(); return cardMenu(m, m.dataset.asmore); }
  const d = e.target.closest('[data-asdraft]'); if (d) { e.stopPropagation(); return L.openDraft('assistant:' + d.dataset.asdraft); }
  const ch = e.target.closest('[data-aschat]'); if (ch) { e.stopPropagation(); return openChat(ch.dataset.aschat, 'list'); }
  const c = e.target.closest('[data-ascard]'); if (c && !e.target.closest('button, .as-stat')) return openBuilder(c.dataset.ascard);
});
root.addEventListener('keydown', e => { const c = e.target.closest('[data-ascard]'); if (c && e.target === c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openBuilder(c.dataset.ascard); } });
root.addEventListener('input', e => { if (e.target.id === 'asQ') { st.q = e.target.value.trim().toLowerCase(); renderList(); } });

if (L) { L.host.listKind = 'assistant'; L.host.onSync = renderList; }
seed();
renderList();
/* for tests and demos: show the first-run empty state */
window.ASX = { setEmpty(v) { st.empty = !!v; renderList(); }, state: st, data: AS };
})();
