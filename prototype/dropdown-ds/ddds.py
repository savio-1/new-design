"""Builder dropdowns on the Cogentiq design system.

The pickers in the agent and assistant builders' right panel follow the DS library
(Figma file HimR0mebP9NQmNK0LQ9MQC, page "Dropdowns & menus" and "Assistant builder"):

  Dropdown/Combobox field, Size=L   38px control, 8/12 padding, radius 8, Type/Default bg and stroke.
                                    Typing: 20px search icon, query, then an inline 24px "+ New …" button
                                    (4/8 padding, radius 6, Geist Medium 12/16); padding 7/7/7/12.
  Dropdown/Combobox (menu)          4px under the field, 4px padding, radius 12, Card/bg-3, Card/Default
                                    stroke and the DS menu shadow; options sit flush (no gap).
  Assistant builder/Resource option multi-select row: 36px, 6/8 padding, gap 8: checkbox 16, icon 18,
                                    name (Geist 14/20, Text/Primary) with its version tag, type pill at the end.
                                    Hover: Backgrounds/Dropdown options.
  Dropdown/Option · Artifact (Tick) single-select row: 36px, 8/12 padding, gap 12: leading icon 20,
                                    name (Text/Secondary, Text/Primary on hover or selected) with version tag,
                                    a blue tick for the selected one. Selected rows have no fill.

Before a search, each picker shows its first five options (plus any already picked);
typing searches the whole list.

Called from prototype/archive/apply.py after picker.py, with its sub() helper.
"""

CSS = r"""<style id="cqDdDs">
/* Dropdown/Combobox field · Size=L */
.asp-sel, .cq-combo__field.cq-control { height: 38px; min-height: 38px; padding: 0 12px; gap: 8px; border-radius: 8px; box-sizing: border-box; background: var(--backgrounds-type-default-bg-1); border: 1px solid var(--strokes-type-default); }
.asp-sel:has(.as-new), .cq-combo.is-open .cq-combo__field.cq-control { padding: 0 7px 0 12px; }
.asp-sel.is-focus, .cq-combo.is-open .cq-combo__field.cq-control { border-color: var(--strokes-type-focus); box-shadow: 0 0 0 2px var(--effects-focus-ring); }
.asp-sel input { height: 20px; }
.asp-sel__w { gap: 0; }
.cq-dd-ic, .cq-combo.is-open .cq-combo__ic { flex: none; width: 20px; height: 20px; color: var(--text-secondary); }
.asp-sel .as-new { display: inline-flex; }
.asp-sel .as-new, .cq-combo .cq-combo__new { flex: none; align-self: center; align-items: center; gap: 4px; height: 24px; padding: 4px 8px; margin: 0 0 0 auto; border-radius: 6px; box-sizing: border-box; font: 500 12px/16px var(--font-geist); letter-spacing: -.24px; }
.asp-sel .as-new svg, .cq-combo .cq-combo__new svg { width: 16px; height: 16px; flex: none; }
/* Dropdown/Combobox · menu */
.asp-list, .cq-combo__menu { padding: 4px; gap: 0; border-radius: 12px; background: var(--backgrounds-card-bg-3); border: 1px solid var(--strokes-card-default); box-shadow: 0 -1px 2px rgba(0,0,0,.06), 0 4px 8px rgba(0,0,0,.10), 0 2px 16px rgba(0,0,0,.14); }
.asp-dd > .asp-list { top: calc(100% + 4px); max-height: min(360px, 60vh); box-shadow: 0 -1px 2px rgba(0,0,0,.06), 0 4px 8px rgba(0,0,0,.10), 0 2px 16px rgba(0,0,0,.14); }
.cq-combo__menu { top: calc(100% + 4px); max-height: 340px; }
/* Assistant builder/Resource option · multi-select */
.asp-dd .asp-opt, .cq-combo__opt { min-height: 36px; padding: 6px 8px; gap: 8px; border-radius: 8px; align-items: center; box-sizing: border-box; }
.asp-dd .asp-opt:hover, .cq-combo__opt:hover { background: var(--backgrounds-dropdown-options); }
.asp-dd .asp-opt > .cq-tt, .asp-dd .asp-opt > .as-lt, .asp-dd .asp-opt > .as-lt28, .cq-combo .cq-combo__tile { flex: none; width: 18px !important; height: 18px !important; border-radius: 0; background: none !important; overflow: visible; }
.asp-dd .asp-opt > .as-lt svg, .asp-dd .asp-opt > .as-lt28 svg, .cq-combo .cq-combo__tile svg, .cq-combo .cq-combo__tile img { width: 18px !important; height: 18px !important; max-width: none; max-height: none; }
.cq-combo .cq-combo__tile > * { max-width: none; max-height: none; }
.asp-dd .asp-opt__txt, .cq-combo__lbl { flex: 1; min-width: 0; flex-direction: row; align-items: center; gap: 8px; }
.asp-dd .asp-opt__txt > .cq-artopt__nm, .cq-combo__lbl > .cq-artopt__nm { flex: 1; min-width: 0; gap: 6px; }
.asp-dd .asp-opt__txt .cq-artopt__nm b, .cq-combo__lbl .cq-artopt__nm b { font: 400 14px/20px var(--font-geist); letter-spacing: -.56px; color: var(--text-primary); }
.asp-dd .asp-opt__meta, .cq-combo__tag { flex: none; display: inline-flex; align-items: center; height: 24px; padding: 4px 8px; box-sizing: border-box; border-radius: 9999px; background: var(--backgrounds-page-bg-1); border: 1px solid var(--strokes-card-default); font: 500 12px/16px var(--font-geist); letter-spacing: -.24px; color: var(--text-teritiary); white-space: nowrap; }
/* Dropdown/Option · Artifact, Selection=Tick · single-select (model) */
.asp-opt--model { flex-direction: row; align-items: center; min-height: 36px; padding: 8px 12px; gap: 12px; }
.asp-opt--model.is-sel { background: none; }
.asp-opt--model:hover { background: var(--backgrounds-hover); }
.asp-opt--model > b { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; font: 400 14px/20px var(--font-geist); letter-spacing: -.56px; color: var(--text-secondary); }
.asp-opt--model > b > img, .asp-opt--model > b > svg { width: 20px; height: 20px; flex: none; }
.asp-opt--model:hover > b, .asp-opt--model.is-sel > b { color: var(--text-primary); }
.asp-opt--model .cq-artopt__nm { flex: 1; min-width: 0; }
.asp-opt--model .cq-artopt__nm b { color: inherit; }
.asp-tick { flex: none; width: 20px; height: 20px; display: grid; place-items: center; color: var(--text-coloured-blue); }
/* menu footer and empty line */
.asp-list .asp-all { align-self: stretch; justify-content: center; height: 36px; margin: 0; border-radius: 8px; font: 400 14px/20px var(--font-geist); letter-spacing: -.56px; }
.asp-list .asp-all:hover { background: var(--backgrounds-hover); }
.asp-empty, .cq-combo__empty { padding: 8px 12px; text-align: left; font: 400 14px/20px var(--font-geist); letter-spacing: -.56px; color: var(--text-teritiary); }
.cq-combo__opt[hidden] { display: none; }
/* agent builder model list: Dropdown/Option, Selection=Tick */
.ag-list { gap: 0; }
.ag-row { min-height: 36px; padding: 8px 12px; gap: 8px; }
.ag-row:hover { background: var(--backgrounds-hover); }
</style>"""

AS_JS = r"""
/* DS icons used by the builder dropdowns (Dropdown/Combobox field, Option tick) */
const DD_SEARCH = '<svg class="cq-dd-ic" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="9" r="5.25"/><path d="m13 13 3.5 3.5"/></svg>';
const DD_TICK = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 10.5 3.5 3.5 7.5-8"/></svg>';
const DD_FIRST = 5;
function renderPanel() {"""


def assistants(s, sub):
    p = 'assistants'
    s = sub(s, "\nfunction renderPanel() {", AS_JS, p)
    # model: five models until you search, then all of them (the current one always shows)
    s = sub(s, "const list = MODELS.slice(0, 5).filter(",
            "const list = (st.mq ? MODELS : MODELS.slice(0, DD_FIRST).concat(MODELS.slice(DD_FIRST).filter(x => x.id === a.model))).filter(", p)
    s = sub(s, """<input id="asMq" placeholder="${m ? esc(m.name) : ''}" value="${esc(st.mq)}" aria-label="Search models" autocomplete="off"><button class="as-new" data-asp="newmodel">+New Model</button>""",
            """${DD_SEARCH}<input id="asMq" placeholder="${m ? esc(m.name) : 'Search models'}" value="${esc(st.mq)}" aria-label="Search models" autocomplete="off"><button class="as-new" data-asp="newmodel">${I.plus(16)}New model</button>""", p)
    # model row: one line, leading 20px icon, tick for the selected model; the vendor model name is the tooltip
    s = sub(s, """data-asmodel="${x.id}"><b>${prov(x.p)}${artNm(x.id, x.name)}</b><span class="as-help" style="padding-left:24px">${esc(x.sub)}</span></button>""",
            """data-asmodel="${x.id}" title="${esc(x.sub)}"><b>${prov(x.p, 20)}${artNm(x.id, x.name)}</b>${a.model === x.id ? `<span class="asp-tick">${DD_TICK}</span>` : ''}</button>""", p)
    # multi pickers: search icon, DS "+ New …" button
    s = sub(s, """<span class="asp-sel__w"><input id="asMq" value="${esc(q)}" placeholder="Search" aria-label="${conf.lab}" autocomplete="off"></span><button class="as-new" data-asp="new-${k}">${conf.nw}</button>""",
            """${DD_SEARCH}<span class="asp-sel__w"><input id="asMq" value="${esc(q)}" placeholder="Search ${conf.lab.replace(/^Select /, '').toLowerCase()}" aria-label="${conf.lab}" autocomplete="off"></span><button class="as-new" data-asp="new-${k}">${I.plus(16)}${conf.nw.replace(/^\\+New (.)/, (m0, c0) => 'New ' + c0.toLowerCase())}</button>""", p)
    # five options before a search (plus any picked), the whole library once you type
    s = sub(s, "    const rows = (q ? conf.all : conf.src.concat(extra)).filter(x => !q || x.name.toLowerCase().includes(q));",
            "    const rows = (q ? conf.all : conf.src.filter((x, i) => i < DD_FIRST || sel.includes(x.id)).concat(extra)).filter(x => !q || x.name.toLowerCase().includes(q));", p)
    # rows are one line: skills drop the description, context bundles show their artifact count as the type pill
    s = sub(s, "${artNm(s.id, s.name)}<span>${esc(s.desc)}</span></span>", "${artNm(s.id, s.name)}</span>", p)
    s = tool_icons_assistants(s, sub)
    s = archived_assistants(s, sub)
    s = sub(s, "${artNm(b.id, b.name)}<span>${b.n} artifacts · ${esc(b.desc)}</span></span>",
            "${artNm(b.id, b.name)}<span class=\"asp-opt__meta\">${b.n} artifacts</span></span>", p)
    return s


def agents_builder(s, sub, p):
    # five options before a search (plus any picked); typing searches them all
    s = sub(s, "const picked = opts.filter(x => x.on);",
            "const picked = opts.filter(x => x.on); opts.forEach((x, i) => { x.more = i >= 5 && !x.on; });", p)
    s = sub(s, """<button type="button" class="cq-combo__opt${x.on ? ' is-on' : ''}" role="option\"""",
            """<button type="button" class="cq-combo__opt${x.on ? ' is-on' : ''}"${x.more ? ` data-more${q ? '' : ' hidden'}` : ''} role="option\"""", p)
    s = sub(s, "const hit = !q || o.textContent.toLowerCase().includes(q);",
            "const hit = q ? o.textContent.toLowerCase().includes(q) : !o.hasAttribute('data-more');", p)
    # the caption becomes the Resource option's type pill at the end of the row
    s = sub(s, """${x.sub ? `<span class="cq-combo__sub">${esc(x.sub)}</span>` : ''}</span></button>""",
            """</span>${x.sub ? `<span class="cq-combo__tag">${esc(x.sub)}</span>` : ''}</button>""", p)
    s = sub(s, "sub: TTYPE[latest('tool', t.id).cfg.ttype]",
            "sub: String(TTYPE[latest('tool', t.id).cfg.ttype] || '').replace(/ tool$/, '')", p)
    s = sub(s, "c: k, sub: k === 'skills' ? 'Skill' : 'Guardrail', on:", "c: k, on:", p)
    s = tool_icons_agents(s, sub, p)
    s = archived_agents(s, sub, p)
    s = chip_vtag(s, sub, p)
    s = agent_model_combo(s, sub, p)
    s = agent_final_combo(s, sub, p)
    s = canvas_arms(s, sub, p)
    return s + CSS


# ── Tool-type icons (DS "↳ Iconography") ─────────────────────────────────────
# One icon per tool type, as the DS Resource option's swappable 18px icon:
#   Types with a tool template use its icon (Figma: Tools › New tool › From Cogentiq): NL2SQL, RAG,
#   Doc classification, Doc extraction, Prompt, Custom (also Code), Browser tool.
#   The rest use DS Iconography with a Text/Coloured tone: App → Grid view, API → Api, MCP → MCP, other → Tool.
TOOL_ICONS = r"""<svg id="cqToolTpl" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden">
<defs>
<linearGradient id="cqtt-g-n0" x1="24.3077" y1="8.75383" x2="6.93086" y2="26.8917" gradientUnits="userSpaceOnUse"><stop stop-color="#DD7C0E"/><stop offset=".5" stop-color="#FC9E24"/><stop offset="1" stop-color="#FCD19C"/></linearGradient>
<linearGradient id="cqtt-g-n1" x1="27.2301" y1="4.63478" x2="21.3516" y2="13.1819" gradientUnits="userSpaceOnUse"><stop stop-color="#DD7C0E"/><stop offset=".5" stop-color="#FC9E24"/><stop offset="1" stop-color="#FCD19C"/></linearGradient>
<linearGradient id="cqtt-g-r" x1="24.2961" y1="7.84491" x2="5.99898" y2="25.9873" gradientUnits="userSpaceOnUse"><stop stop-color="#454DE0"/><stop offset=".5" stop-color="#5860ED"/><stop offset="1" stop-color="#C2C5FA"/></linearGradient>
<linearGradient id="cqtt-g-dc" x1="23.5615" y1="7.84615" x2="5.51752" y2="23.0547" gradientUnits="userSpaceOnUse"><stop stop-color="#D81B60"/><stop offset=".5" stop-color="#E91E63"/><stop offset="1" stop-color="#F8ABC5"/></linearGradient>
<linearGradient id="cqtt-g-de" x1="22.6462" y1="7.84615" x2="4.81802" y2="21.9888" gradientUnits="userSpaceOnUse"><stop stop-color="#FFA000"/><stop offset=".5" stop-color="#FFC107"/><stop offset="1" stop-color="#FFECB3"/></linearGradient>
<linearGradient id="cqtt-g-p0" x1="13.3231" y1="6.73846" x2="6" y2="14" gradientUnits="userSpaceOnUse"><stop stop-color="#007BE5"/><stop offset=".5" stop-color="#0D99FF"/><stop offset="1" stop-color="#BDE3FF"/></linearGradient>
<linearGradient id="cqtt-g-p1" x1="22.7217" y1="9.4104" x2="7" y2="25" gradientUnits="userSpaceOnUse"><stop stop-color="#007BE5"/><stop offset=".5" stop-color="#0D99FF"/><stop offset="1" stop-color="#BDE3FF"/></linearGradient>
<linearGradient id="cqtt-g-p3" x1="24.5769" y1="20.4615" x2="20" y2="25" gradientUnits="userSpaceOnUse"><stop stop-color="#007BE5"/><stop offset=".5" stop-color="#0D99FF"/><stop offset="1" stop-color="#BDE3FF"/></linearGradient>
<linearGradient id="cqtt-g-c" x1="24.3077" y1="7.84629" x2="5.99987" y2="26.0001" gradientUnits="userSpaceOnUse"><stop stop-color="#7CB342"/><stop offset=".5" stop-color="#8BC34A"/><stop offset="1" stop-color="#AED581"/></linearGradient>
<linearGradient id="cqtt-g-b" x1="25.1385" y1="8.62458" x2="9.39189" y2="28.1428" gradientUnits="userSpaceOnUse"><stop stop-color="#8638E5"/><stop offset=".5" stop-color="#9747FF"/><stop offset="1" stop-color="#E4CCFF"/></linearGradient>
</defs>
<symbol id="cqtt-nl2sql" viewBox="4 4 24 24"><path d="M22 7C23.0609 7 24.0783 7.42143 24.8284 8.17157C25.5786 8.92172 26 9.93913 26 11V19C26 20.0609 25.5786 21.0783 24.8284 21.8284C24.0783 22.5786 23.0609 23 22 23H19.414L16.707 25.707C16.5348 25.8792 16.3057 25.9826 16.0627 25.9979C15.8197 26.0132 15.5794 25.9393 15.387 25.79L15.293 25.707L12.585 23H10C8.97376 23 7.98677 22.6056 7.24319 21.8983C6.4996 21.191 6.05631 20.225 6.005 19.2L6 19V11C6 9.93913 6.42143 8.92172 7.17157 8.17157C7.92172 7.42143 8.93913 7 10 7H22ZM18 16H12C11.7348 16 11.4804 16.1054 11.2929 16.2929C11.1054 16.4804 11 16.7348 11 17C11 17.2652 11.1054 17.5196 11.2929 17.7071C11.4804 17.8946 11.7348 18 12 18H18C18.2652 18 18.5196 17.8946 18.7071 17.7071C18.8946 17.5196 19 17.2652 19 17C19 16.7348 18.8946 16.4804 18.7071 16.2929C18.5196 16.1054 18.2652 16 18 16ZM20 12H12C11.7348 12 11.4804 12.1054 11.2929 12.2929C11.1054 12.4804 11 12.7348 11 13C11 13.2652 11.1054 13.5196 11.2929 13.7071C11.4804 13.8946 11.7348 14 12 14H20C20.2652 14 20.5196 13.8946 20.7071 13.7071C20.8946 13.5196 21 13.2652 21 13C21 12.7348 20.8946 12.4804 20.7071 12.2929C20.5196 12.1054 20.2652 12 20 12Z" fill="url(#cqtt-g-n0)"/><path d="M22.1433 4.13974C23.1494 3.83403 24.2585 4.03707 25.0583 4.67874C25.6936 5.18657 26.0612 5.90982 26.0905 6.66791L26.0919 6.76507L26.1336 6.76645C27.1877 6.81549 28.0325 7.66524 28.0815 8.72353L28.0833 8.82024C28.0833 9.92345 27.2194 10.8241 26.1331 10.8745L26.0369 10.8768H20.5928L20.491 10.8731C19.1435 10.8227 18.0541 9.77357 18.0023 8.46091L18 8.36191C18 7.10286 18.9533 6.06566 20.1927 5.87911L20.2449 5.87178L20.277 5.78882C20.5809 5.04632 21.2193 4.45691 22.032 4.17641L22.1438 4.13974H22.1433Z" fill="url(#cqtt-g-n1)"/></symbol>
<symbol id="cqtt-rag" viewBox="4 4 24 24"><path d="M13.8633 6.00079C15.3133 5.976 16.7429 6.34714 17.999 7.07208C18.9885 7.64324 19.8445 8.41993 20.5088 9.34943C21.1731 10.279 21.6308 11.3405 21.8506 12.4617C22.0704 13.583 22.0473 14.7388 21.7832 15.8504C21.5191 16.9618 21.0198 18.0036 20.3193 18.9061L25.7061 24.2938C25.8882 24.4824 25.9896 24.7347 25.9873 24.9969C25.985 25.259 25.8796 25.5098 25.6943 25.6951C25.509 25.8805 25.2582 25.9857 24.9961 25.9881C24.7339 25.9904 24.4806 25.89 24.292 25.7078L18.9043 20.3201C17.7584 21.2093 16.3923 21.7706 14.9521 21.9432C13.5121 22.1158 12.0521 21.8937 10.7285 21.3006C9.40487 20.7074 8.26705 19.7649 7.4375 18.575C6.60801 17.3852 6.1174 15.9918 6.01855 14.5447C5.9198 13.0978 6.216 11.6507 6.87598 10.3592C7.53598 9.06776 8.53514 7.98037 9.76562 7.21271C10.9963 6.44499 12.413 6.02563 13.8633 6.00079ZM14.6533 11.4442C14.4196 10.8517 13.5804 10.8517 13.3467 11.4442L12.9209 12.5252C12.8496 12.7061 12.7063 12.8494 12.5254 12.9207L11.4443 13.3475C10.852 13.5812 10.8519 14.4195 11.4443 14.6531L12.5254 15.0789C12.7062 15.1502 12.8495 15.2936 12.9209 15.4744L13.3467 16.5555C13.5803 17.1479 14.4197 17.1479 14.6533 16.5555L15.0791 15.4744C15.1505 15.2936 15.2938 15.1502 15.4746 15.0789L16.5557 14.6531C17.1481 14.4195 17.148 13.5812 16.5557 13.3475L15.4746 12.9207C15.2938 12.8494 15.1504 12.7061 15.0791 12.5252L14.6533 11.4442Z" fill="url(#cqtt-g-r)"/></symbol>
<symbol id="cqtt-docc" viewBox="4 4 24 24"><path d="M15 6L18 6.001V12C18 12.2449 18.09 12.4813 18.2527 12.6644C18.4155 12.8474 18.6397 12.9643 18.883 12.993L19 13H25V19C25 19.7956 24.6839 20.5587 24.1213 21.1213C23.5587 21.6839 22.7956 22 22 22H21V23C21 23.7956 20.6839 24.5587 20.1213 25.1213C19.5587 25.6839 18.7956 26 18 26H11C10.2044 26 9.44129 25.6839 8.87868 25.1213C8.31607 24.5587 8 23.7956 8 23V13C8 12.2044 8.31607 11.4413 8.87868 10.8787C9.44129 10.3161 10.2044 10 11 10H12V9C12 8.20435 12.3161 7.44129 12.8787 6.87868C13.4413 6.31607 14.2044 6 15 6ZM12 12H11C10.7348 12 10.4804 12.1054 10.2929 12.2929C10.1054 12.4804 10 12.7348 10 13V23C10 23.2652 10.1054 23.5196 10.2929 23.7071C10.4804 23.8946 10.7348 24 11 24H18C18.2652 24 18.5196 23.8946 18.7071 23.7071C18.8946 23.5196 19 23.2652 19 23V22H15C14.2044 22 13.4413 21.6839 12.8787 21.1213C12.3161 20.5587 12 19.7956 12 19V12ZM24.415 11H20V6.585L24.415 11Z" fill="url(#cqtt-g-dc)"/></symbol>
<symbol id="cqtt-doce" viewBox="4 4 24 24"><path d="M16 6L16.117 6.007C16.3402 6.03332 16.5481 6.13408 16.707 6.29301C16.8659 6.45194 16.9667 6.65978 16.993 6.883L17 7V11L17.005 11.15C17.0408 11.6262 17.2458 12.0738 17.5829 12.412C17.92 12.7502 18.3669 12.9567 18.843 12.994L19 13H23L23.117 13.007C23.3402 13.0333 23.5481 13.1341 23.707 13.293C23.8659 13.4519 23.9667 13.6598 23.993 13.883L24 14V23C24 23.7652 23.7077 24.5015 23.1827 25.0583C22.6578 25.615 21.9399 25.9501 21.176 25.995L21 26H11C10.2348 26 9.49849 25.7077 8.94174 25.1827C8.38499 24.6578 8.04989 23.9399 8.005 23.176L8 23V9C7.99996 8.23479 8.29233 7.49849 8.81728 6.94174C9.34224 6.38499 10.0601 6.04989 10.824 6.005L11 6H16ZM16 14C15.7348 14 15.4804 14.1054 15.2929 14.2929C15.1054 14.4804 15 14.7348 15 15V18.585L14.207 17.793C14.0348 17.6208 13.8057 17.5174 13.5627 17.5021C13.3197 17.4868 13.0794 17.5607 12.887 17.71L12.793 17.793C12.6055 17.9805 12.5002 18.2348 12.5002 18.5C12.5002 18.7652 12.6055 19.0195 12.793 19.207L15.293 21.707L15.337 21.749L15.405 21.804L15.515 21.875L15.629 21.929L15.734 21.964L15.884 21.994L16 22L16.117 21.993L16.234 21.973L16.342 21.94L16.423 21.906L16.521 21.854L16.613 21.79L16.707 21.707L19.207 19.207C19.3945 19.0195 19.4998 18.7652 19.4998 18.5C19.4998 18.2348 19.3945 17.9805 19.207 17.793L19.113 17.71C18.9206 17.5607 18.6803 17.4868 18.4373 17.5021C18.1943 17.5174 17.9652 17.6208 17.793 17.793L17 18.584V15C17 14.7551 16.91 14.5187 16.7473 14.3356C16.5845 14.1526 16.3603 14.0357 16.117 14.007L16 14ZM18.999 6.999L23 11H19L18.999 6.999Z" fill="url(#cqtt-g-de)"/></symbol>
<symbol id="cqtt-prompt" viewBox="4 4 24 24"><path d="M9.56784 6.30088C9.71629 5.89971 10.2837 5.89971 10.4322 6.30088C10.9922 7.81444 12.1856 9.00778 13.6991 9.56784C14.1003 9.71629 14.1003 10.2837 13.6991 10.4322C12.1856 10.9922 10.9922 12.1856 10.4322 13.6991C10.2837 14.1003 9.71629 14.1003 9.56784 13.6991C9.00778 12.1856 7.81444 10.9922 6.30088 10.4322C5.89971 10.2837 5.89971 9.71629 6.30088 9.56784C7.81444 9.00778 9.00778 7.81444 9.56784 6.30088Z" fill="url(#cqtt-g-p0)"/><path d="M23.59 11.41C24.37 10.63 24.37 9.37001 23.59 8.59001L23.41 8.41001C22.63 7.63001 21.37 7.63001 20.59 8.41001L8 21L7 25L11 24L23.59 11.41Z" fill="url(#cqtt-g-p1)" stroke="url(#cqtt-g-p1)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M22.6803 20.1306L22.7674 20.3669C23.0908 21.2251 23.7624 21.9092 24.6331 22.2326L24.8694 22.3197C25.0435 22.3818 25.0435 22.6182 24.8694 22.6803L24.6331 22.7674C23.7749 23.0908 23.0908 23.7624 22.7674 24.6331L22.6803 24.8694C22.6182 25.0435 22.3818 25.0435 22.3197 24.8694L22.2326 24.6331C21.9092 23.7749 21.2376 23.0908 20.3669 22.7674L20.1306 22.6803C19.9565 22.6182 19.9565 22.3818 20.1306 22.3197L20.3669 22.2326C21.2251 21.9092 21.9092 21.2376 22.2326 20.3669L22.3197 20.1306C22.3818 19.9565 22.6182 19.9565 22.6803 20.1306Z" fill="url(#cqtt-g-p3)" stroke="url(#cqtt-g-p3)" stroke-width="1"/></symbol>
<symbol id="cqtt-custom" viewBox="4 4 24 24"><path d="M21 7.34001C22.5202 8.2177 23.7826 9.48009 24.6603 11.0003C25.538 12.5205 26 14.245 26 16.0003C26 17.7557 25.5379 19.4802 24.6602 21.0003C23.7825 22.5205 22.5201 23.7829 20.9999 24.6606C19.4797 25.5383 17.7552 26.0003 15.9998 26.0003C14.2445 26.0002 12.52 25.5381 10.9998 24.6604C9.47965 23.7827 8.21729 22.5203 7.33963 21.0001C6.46198 19.4799 5.99996 17.7554 6 16L6.005 15.676C6.061 13.949 6.56355 12.266 7.46364 10.791C8.36373 9.31604 9.63065 8.09947 11.1409 7.2599C12.6511 6.42033 14.3531 5.98641 16.081 6.00045C17.8089 6.01449 19.5036 6.47601 21 7.34001ZM17.342 12.56C17.2186 12.5151 17.0875 12.4949 16.9562 12.5006C16.825 12.5063 16.6962 12.5379 16.5771 12.5934C16.458 12.6489 16.3511 12.7274 16.2624 12.8243C16.1736 12.9211 16.1049 13.0345 16.06 13.158L14.06 18.658C13.9693 18.9073 13.9813 19.1824 14.0935 19.4229C14.2056 19.6633 14.4087 19.8493 14.658 19.94C14.9073 20.0307 15.1824 20.0187 15.4228 19.9065C15.6633 19.7944 15.8493 19.5913 15.94 19.342L17.94 13.842C17.985 13.7186 18.0051 13.5875 17.9994 13.4562C17.9937 13.325 17.9622 13.1962 17.9066 13.0771C17.8511 12.9581 17.7726 12.8511 17.6758 12.7624C17.5789 12.6737 17.4655 12.6049 17.342 12.56ZM13.207 13.793C13.0195 13.6055 12.7652 13.5002 12.5 13.5002C12.2348 13.5002 11.9805 13.6055 11.793 13.793L10.293 15.293C10.1055 15.4805 10.0002 15.7348 10.0002 16C10.0002 16.2652 10.1055 16.5195 10.293 16.707L11.793 18.207C11.9805 18.3945 12.2348 18.4998 12.5 18.4998C12.7652 18.4998 13.0195 18.3945 13.207 18.207L13.29 18.113C13.4393 17.9206 13.5132 17.6804 13.4979 17.4373C13.4826 17.1943 13.3792 16.9652 13.207 16.793L12.415 16L13.207 15.207C13.3945 15.0195 13.4998 14.7652 13.4998 14.5C13.4998 14.2348 13.3945 13.9805 13.207 13.793ZM20.207 13.793C20.0195 13.6055 19.7652 13.5002 19.5 13.5002C19.2348 13.5002 18.9805 13.6055 18.793 13.793L18.71 13.887C18.5607 14.0794 18.4868 14.3197 18.5021 14.5627C18.5174 14.8057 18.6208 15.0348 18.793 15.207L19.585 16L18.793 16.793C18.6108 16.9816 18.51 17.2342 18.5123 17.4964C18.5146 17.7586 18.6198 18.0094 18.8052 18.1948C18.9906 18.3802 19.2414 18.4854 19.5036 18.4877C19.7658 18.49 20.0184 18.3892 20.207 18.207L21.707 16.707C21.8945 16.5195 21.9998 16.2652 21.9998 16C21.9998 15.7348 21.8945 15.4805 21.707 15.293L20.207 13.793Z" fill="url(#cqtt-g-c)"/></symbol>
<symbol id="cqtt-browser" viewBox="4 4 24 24"><path d="M23.7002 7C24.5753 7.00005 25.4144 7.34797 26.0332 7.9668C26.652 8.58562 26.9999 9.42466 27 10.2998V21.2998C27 22.175 26.6521 23.0149 26.0332 23.6338C25.4144 24.2524 24.5752 24.5996 23.7002 24.5996H8.2998C7.4248 24.5996 6.58559 24.2524 5.9668 23.6338C5.34793 23.0149 5 22.175 5 21.2998V10.2998C5.00005 9.42466 5.34797 8.58562 5.9668 7.9668C6.58562 7.34797 7.42466 7.00005 8.2998 7H23.7002ZM18.0684 13.1465C17.4418 13.0391 16.7973 13.1284 16.2236 13.4023C16.048 13.4863 15.9236 13.6509 15.8906 13.8428C15.8579 14.0345 15.9201 14.2306 16.0576 14.3682L17.3262 15.6357V16.0254H16.9365L15.6689 14.7568C15.5313 14.6193 15.3353 14.5571 15.1436 14.5898C14.9756 14.6187 14.8285 14.7175 14.7383 14.8594L14.7031 14.9229C14.4292 15.4965 14.3398 16.141 14.4473 16.7676C14.5548 17.3942 14.8542 17.9723 15.3037 18.4219C15.7533 18.8715 16.3313 19.1708 16.958 19.2783C17.4402 19.361 17.9325 19.3255 18.3955 19.1807L20.5957 21.3809C20.8722 21.6572 21.2477 21.8124 21.6387 21.8125C22.0297 21.8124 22.4051 21.6573 22.6816 21.3809C22.9582 21.1043 23.1132 20.7289 23.1133 20.3379C23.1133 19.9468 22.958 19.5715 22.6816 19.2949L20.4814 17.0947C20.6263 16.6317 20.6618 16.1395 20.5791 15.6572C20.4716 15.0305 20.1723 14.4526 19.7227 14.0029C19.273 13.5534 18.695 13.254 18.0684 13.1465ZM9.41113 10.2998C8.82 10.2998 8.3 10.79 8.3 11.4C8.3 12.01 8.79 12.5 9.4 12.5C10.01 12.5 10.51 12.01 10.51 11.4C10.51 10.79 10.02 10.3 9.41 10.3ZM12.7109 10.2998C12.1 10.2998 11.6 10.79 11.6 11.4C11.6 12.01 12.09 12.5 12.7 12.5C13.31 12.5 13.81 12.01 13.81 11.4C13.81 10.79 13.32 10.3 12.71 10.3Z" fill="url(#cqtt-g-b)"/></symbol>
</svg>
<script id="cqToolTypeIcons">
(function () {
  /* Tool templates (Figma: Cogentiq design system, Tools › New tool › From Cogentiq) for the types that have one;
     DS Iconography (one tone each) for App, API, MCP and anything else */
  var TPL = { nl2sql: 1, rag: 1, docc: 1, doce: 1, prompt: 1, custom: 1, browser: 1 };
  var S = ' fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"';
  var F = ' fill="currentColor" stroke="none"';
  var I = {
    app: ['blue', '<path' + S + ' d="M3.33337 4.16659C3.33337 3.94557 3.42117 3.73361 3.57745 3.57733C3.73373 3.42105 3.94569 3.33325 4.16671 3.33325H7.50004C7.72105 3.33325 7.93302 3.42105 8.0893 3.57733C8.24558 3.73361 8.33337 3.94557 8.33337 4.16659V7.49992C8.33337 7.72093 8.24558 7.93289 8.0893 8.08917C7.93302 8.24545 7.72105 8.33325 7.50004 8.33325H4.16671C3.94569 8.33325 3.73373 8.24545 3.57745 8.08917C3.42117 7.93289 3.33337 7.72093 3.33337 7.49992V4.16659Z"/><path' + S + ' d="M11.6666 4.16659C11.6666 3.94557 11.7544 3.73361 11.9107 3.57733C12.067 3.42105 12.2789 3.33325 12.5 3.33325H15.8333C16.0543 3.33325 16.2663 3.42105 16.4225 3.57733C16.5788 3.73361 16.6666 3.94557 16.6666 4.16659V7.49992C16.6666 7.72093 16.5788 7.93289 16.4225 8.08917C16.2663 8.24545 16.0543 8.33325 15.8333 8.33325H12.5C12.2789 8.33325 12.067 8.24545 11.9107 8.08917C11.7544 7.93289 11.6666 7.72093 11.6666 7.49992V4.16659Z"/><path' + S + ' d="M3.33337 12.5001C3.33337 12.2791 3.42117 12.0671 3.57745 11.9108C3.73373 11.7545 3.94569 11.6667 4.16671 11.6667H7.50004C7.72105 11.6667 7.93302 11.7545 8.0893 11.9108C8.24558 12.0671 8.33337 12.2791 8.33337 12.5001V15.8334C8.33337 16.0544 8.24558 16.2664 8.0893 16.4227C7.93302 16.579 7.72105 16.6667 7.50004 16.6667H4.16671C3.94569 16.6667 3.73373 16.579 3.57745 16.4227C3.42117 16.2664 3.33337 16.0544 3.33337 15.8334V12.5001Z"/><path' + S + ' d="M11.6666 12.5001C11.6666 12.2791 11.7544 12.0671 11.9107 11.9108C12.067 11.7545 12.2789 11.6667 12.5 11.6667H15.8333C16.0543 11.6667 16.2663 11.7545 16.4225 11.9108C16.5788 12.0671 16.6666 12.2791 16.6666 12.5001V15.8334C16.6666 16.0544 16.5788 16.2664 16.4225 16.4227C16.2663 16.579 16.0543 16.6667 15.8333 16.6667H12.5C12.2789 16.6667 12.067 16.579 11.9107 16.4227C11.7544 16.2664 11.6666 16.0544 11.6666 15.8334V12.5001Z"/>'],
    api: ['orange', '<path' + S + ' d="M10 12.4999H4.58333C4.0308 12.4999 3.50089 12.2804 3.11019 11.8897C2.71949 11.499 2.5 10.9691 2.5 10.4166C2.5 9.86405 2.71949 9.33415 3.11019 8.94345C3.50089 8.55275 4.0308 8.33325 4.58333 8.33325H5"/><path' + S + ' d="M12.5 10V15.4167C12.5 15.9692 12.2805 16.4991 11.8898 16.8898C11.4991 17.2805 10.9692 17.5 10.4166 17.5C9.86411 17.5 9.33421 17.2805 8.94351 16.8898C8.55281 16.4991 8.33331 15.9692 8.33331 15.4167V15"/><path' + S + ' d="M10 7.5H15.4167C15.9692 7.5 16.4991 7.71949 16.8898 8.11019C17.2805 8.50089 17.5 9.0308 17.5 9.58333C17.5 10.1359 17.2805 10.6658 16.8898 11.0565C16.4991 11.4472 15.9692 11.6667 15.4167 11.6667H15"/><path' + S + ' d="M7.5 10V4.58333C7.5 4.0308 7.71949 3.50089 8.11019 3.11019C8.50089 2.71949 9.0308 2.5 9.58333 2.5C10.1359 2.5 10.6658 2.71949 11.0565 3.11019C11.4472 3.50089 11.6667 4.0308 11.6667 4.58333V5"/>'],
    mcp: ['secondary', '<path' + F + ' fill-rule="evenodd" d="M13.0733 1.9524C12.6707 1.56054 12.131 1.34127 11.5691 1.34127C11.0073 1.34127 10.4676 1.56054 10.065 1.9524L2.04331 9.81907C1.90907 9.94954 1.72926 10.0225 1.54206 10.0225C1.35486 10.0225 1.17504 9.94954 1.04081 9.81907C0.97509 9.75515 0.92285 9.67871 0.887179 9.59427C0.851509 9.50982 0.83313 9.41907 0.83313 9.3274C0.83313 9.23573 0.851509 9.14499 0.887179 9.06054C0.92285 8.97609 0.97509 8.89965 1.04081 8.83573L9.06248 0.969068C9.73349 0.316062 10.6328 -0.0493164 11.5691 -0.0493164C12.5055 -0.0493164 13.4048 0.316062 14.0758 0.969068C14.4641 1.34665 14.7574 1.81081 14.9318 2.32356C15.1062 2.8363 15.1567 3.38306 15.0791 3.91907C15.6223 3.84182 16.1759 3.89031 16.6973 4.06079C17.2187 4.23128 17.6941 4.51921 18.0866 4.9024L18.1283 4.94407C18.4569 5.26363 18.7181 5.64584 18.8965 6.06808C19.0748 6.49032 19.1667 6.94404 19.1667 7.4024C19.1667 7.86077 19.0748 8.31448 18.8965 8.73672C18.7181 9.15897 18.4569 9.54117 18.1283 9.86073L10.8733 16.9749C10.8514 16.9962 10.834 17.0216 10.8221 17.0498C10.8102 17.0779 10.8041 17.1081 10.8041 17.1387C10.8041 17.1692 10.8102 17.1994 10.8221 17.2275C10.834 17.2557 10.8514 17.2811 10.8733 17.3024L12.3633 18.7641C12.429 18.828 12.4813 18.9044 12.5169 18.9889C12.5526 19.0733 12.571 19.1641 12.571 19.2557C12.571 19.3474 12.5526 19.4381 12.5169 19.5226C12.4813 19.607 12.429 19.6835 12.3633 19.7474C12.2291 19.8779 12.0493 19.9509 11.8621 19.9509C11.6749 19.9509 11.495 19.8779 11.3608 19.7474L9.87081 18.2866C9.71734 18.1374 9.59535 17.9591 9.51204 17.762C9.42874 17.5649 9.38582 17.353 9.38582 17.1391C9.38582 16.9251 9.42874 16.7133 9.51204 16.5162C9.59535 16.3191 9.71734 16.1407 9.87081 15.9916L17.1258 8.87657C17.3229 8.68477 17.4795 8.45543 17.5864 8.20209C17.6934 7.94875 17.7485 7.67655 17.7485 7.40157C17.7485 7.12658 17.6934 6.85438 17.5864 6.60104C17.4795 6.34771 17.3229 6.11837 17.1258 5.92657L17.0841 5.88573C16.6819 5.49428 16.143 5.27504 15.5817 5.27457C15.0205 5.27411 14.4812 5.49245 14.0783 5.88323L8.10164 11.7449L8.09998 11.7466L8.01831 11.8274C7.88404 11.9581 7.70404 12.0313 7.51664 12.0313C7.32925 12.0313 7.14925 11.9581 7.01498 11.8274C6.94926 11.7635 6.89702 11.687 6.86135 11.6026C6.82568 11.5182 6.8073 11.4274 6.8073 11.3357C6.8073 11.2441 6.82568 11.1533 6.86135 11.0689C6.89702 10.9844 6.94926 10.908 7.01498 10.8441L13.0758 4.8999C13.2723 4.70797 13.4284 4.47866 13.5349 4.22546C13.6414 3.97226 13.6962 3.70031 13.696 3.42562C13.6957 3.15094 13.6405 2.87908 13.5336 2.62606C13.4266 2.37305 13.2701 2.14399 13.0733 1.9524Z"/><path' + F + ' fill-rule="evenodd" d="M12.0708 3.91914C12.1365 3.85522 12.1887 3.77878 12.2244 3.69433C12.2601 3.60989 12.2785 3.51914 12.2785 3.42747C12.2785 3.3358 12.2601 3.24505 12.2244 3.16061C12.1887 3.07616 12.1365 2.99972 12.0708 2.9358C11.9365 2.80508 11.7565 2.73193 11.5691 2.73193C11.3817 2.73193 11.2017 2.80508 11.0675 2.9358L5.13495 8.75414C4.80636 9.0737 4.54516 9.4559 4.36681 9.87815C4.18845 10.3004 4.09656 10.7541 4.09656 11.2125C4.09656 11.6708 4.18845 12.1245 4.36681 12.5468C4.54516 12.969 4.80636 13.3512 5.13495 13.6708C5.80607 14.3236 6.70538 14.6889 7.64162 14.6889C8.57787 14.6889 9.47718 14.3236 10.1483 13.6708L16.0816 7.85247C16.1473 7.78856 16.1996 7.71212 16.2353 7.62767C16.2709 7.54322 16.2893 7.45248 16.2893 7.3608C16.2893 7.26913 16.2709 7.17839 16.2353 7.09394C16.1996 7.00949 16.1473 6.93305 16.0816 6.86914C15.9473 6.73841 15.7674 6.66527 15.58 6.66527C15.3926 6.66527 15.2126 6.73841 15.0783 6.86914L9.14579 12.6875C8.74315 13.0793 8.20347 13.2986 7.64162 13.2986C7.07977 13.2986 6.5401 13.0793 6.13745 12.6875C5.9404 12.4957 5.78377 12.2663 5.67683 12.013C5.56988 11.7597 5.51478 11.4875 5.51478 11.2125C5.51478 10.9375 5.56988 10.6653 5.67683 10.4119C5.78377 10.1586 5.9404 9.92927 6.13745 9.73747L12.0708 3.91914Z"/>'],
    tool: ['secondary', '<g transform="scale(1.25)"><path fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" d="M13.9386 6.47217C13.9894 6.19338 14.0085 5.91133 13.9965 5.63121C13.9666 4.93228 13.1347 4.7612 12.6408 5.25663L11.552 6.3487C11.16 6.74195 10.5226 6.74048 10.1324 6.34541L9.69962 5.90727C9.31937 5.52229 9.31431 4.90469 9.68821 4.51354L10.7936 3.35715C11.2699 2.85883 11.0938 2.04132 10.4054 2.0052C10.1133 1.98988 9.81877 2.00835 9.52783 2.06136C8.77019 2.19941 8.07261 2.56507 7.52806 3.10962C6.9835 3.65418 6.61784 4.35176 6.4798 5.1094C6.38332 5.63891 6.40122 6.18019 6.52914 6.69766C6.62903 7.10173 6.56055 7.5452 6.26623 7.83952L2.39231 11.7134C2.14112 11.9646 2 12.3053 2 12.6606C2 13.0158 2.14112 13.3565 2.39231 13.6077C2.6435 13.8589 2.98419 14 3.33943 14C3.69467 14 4.03536 13.8589 4.28655 13.6077L8.16048 9.73377C8.4548 9.43945 8.89827 9.37097 9.30234 9.47086C9.81981 9.59878 10.3611 9.61668 10.8906 9.52021C11.6482 9.38216 12.3458 9.0165 12.8904 8.47194C13.4349 7.92739 13.8006 7.22981 13.9386 6.47217Z"/></g>']
  };
  function key(t) {
    t = String(t || '').toLowerCase();
    if (t.indexOf('nl2sql') === 0 || t === 'sql') return 'nl2sql';
    if (t.indexOf('rag') === 0) return 'rag';
    if (t.indexOf('doc extraction') === 0) return 'doce';
    if (t.indexOf('doc') === 0) return 'docc';
    if (t.indexOf('prompt') === 0) return 'prompt';
    if (t.indexOf('code') === 0 || t.indexOf('custom') === 0 || t === 'python') return 'custom';
    if (t.indexOf('browser') === 0) return 'browser';
    if (t.indexOf('app') === 0) return 'app';
    if (t.indexOf('api') === 0) return 'api';
    if (t.indexOf('mcp') === 0) return 'mcp';
    return 'tool';
  }
  function tone(k) { var x = I[k]; return !x || x[0] === 'secondary' ? 'var(--text-secondary)' : 'var(--text-coloured-' + x[0] + ')'; }
  /* the type's icon; tone = colour the single-colour DS icons (template icons carry their own gradients) */
  window.ddTool = function (t, s, tn) {
    var k = key(t); s = s || 16;
    if (TPL[k]) return '<svg class="cq-tt cq-tt--tpl" data-tt="' + k + '" width="' + s + '" height="' + s + '" aria-hidden="true"><use href="#cqtt-' + k + '"/></svg>';
    return '<svg class="cq-tt" data-tt="' + k + '" width="' + s + '" height="' + s + '" viewBox="0 0 20 20" aria-hidden="true"' + (tn ? ' style="color:' + tone(k) + '"' : '') + '>' + I[k][1] + '</svg>';
  };
  /* on a tile, as the tool templates show them */
  window.ddToolTile = function (t, s) {
    var k = key(t); s = s || 28;
    return '<span class="cq-tt-tile' + (TPL[k] ? ' is-tpl' : '') + '" style="width:' + s + 'px;height:' + s + 'px;color:' + tone(k) + '">' + window.ddTool(t, Math.round(s * .75)) + '</span>';
  };
})();
</script>
<style id="cqToolTypeIconsCss">
.cq-tt { flex: none; display: block; }
.cq-tt-tile { flex: none; display: grid; place-items: center; border-radius: 6px; background: color-mix(in srgb, currentColor 10%, transparent); }
.cq-tt-tile.is-tpl, .lx-kic[data-k="tool"]:has(> .cq-tt--tpl) { background: var(--backgrounds-card-bg-5) !important; }
</style>"""


def tool_icons_assistants(s, sub):
    p = 'assistants'
    s = sub(s, "ic: t => tmark(t.mk, 16), row: t => `${tmark(t.mk, 28)}", "ic: t => ddTool(t.type, 16, true), row: t => `${ddTool(t.type, 18, true)}", p)
    s = sub(s, "chips(a.tools, TOOLS, t => tmark(t.mk, 18))", "chips(a.tools, TOOLS, t => ddTool(t.type, 18, true))", p)
    s = sub(s, '<span class="as-tool">${tmark(t.mk, 28)}', '<span class="as-tool">${ddToolTile(t.type, 28)}', p)
    s = sub(s, "asc-ci\">${k === 'tools' ? tmark(x.mk, 28)", "asc-ci\">${k === 'tools' ? ddToolTile(x.type, 28)", p)
    s = sub(s, "list('tools', 'Tools', a.tools, TOOLS, t => tmark(t.mk, 14))", "list('tools', 'Tools', a.tools, TOOLS, t => ddTool(t.type, 14, true))", p)
    return s


def tool_icons_agents(s, sub, p):
    # every tool icon in the shared builder (chips, lists, lineage) shows its type
    s = sub(s, 'return `<span class="lx-kic" data-k="${kind}">${ICON[kind]}</span>`;',
            "if (kind === 'tool' && window.ddTool) { let tt = ''; try { tt = latest('tool', id).cfg.ttype; } catch (er) { tt = ''; } return `<span class=\"lx-kic\" data-k=\"tool\">${ddTool(tt)}</span>`; }\n  return `<span class=\"lx-kic\" data-k=\"${kind}\">${ICON[kind]}</span>`;", p)
    # in the tools picker each type keeps its own colour
    s = sub(s, "ic: logoOf('tool', t.id), sub:", "ic: ddTool(latest('tool', t.id).cfg.ttype, 18, true), sub:", p)
    return TOOL_ICONS + s


# ── Archived items: shown only while searching, and selectable ───────────────
# The default five-row view has no "Show archived" switch; it appears once you type.
# Turned on, its rows pick like any other option (checkbox, or a tick for the model).
def archived_assistants(s, sub):
    p = 'assistants'
    s = sub(s, "${asPa(k, conf.ic)}", "${q ? asPa(k, conf.ic) : ''}", p)
    s = sub(s, "${asPa('model', x => prov(x.p))}", "${st.mq ? asPa('model', x => prov(x.p)) : ''}", p)
    s = sub(s, "q: st.mq, on: !!st.paOpen,", "q: st.mq, on: !!st.paOpen, sel: k === 'model' ? [cur().model] : (cur()[k] || []), single: k === 'model',", p)
    # a picked archived item resolves like the rest (chips, canvas, the model field)
    s = sub(s, "const modelOf = id => MODELS.find(m => m.id === id);",
            "const modelOf = id => MODELS.find(m => m.id === id) || asArchOf(id);\n"
            "function asArchOf(id) { try { return Object.values(AS_ARCH).flat().find(x => x.id === id); } catch (er) { return undefined; } }", p)
    s = sub(s, "const byId = (arr, id) => arr.find(x => x.id === id);",
            "const byId = (arr, id) => arr.find(x => x.id === id) || asArchOf(id);", p)
    s = sub(s, """      const pt = e.target.closest('[data-pa-tog]');
      if (pt) { st.paOpen""", """      const pp = e.target.closest('[data-pa-pick]');
      if (pp) { const id = pp.dataset.paPick;
        if (st.node === 'model') { st.listOpen = false; st.mq = ''; commit(x => { x.model = id; }); return renderPanel(); }
        st.focusMq = true; commit(x => { x[st.node] = x[st.node].includes(id) ? x[st.node].filter(y => y !== id) : x[st.node].concat(id); }); return renderPanel(); }
      const pt = e.target.closest('[data-pa-tog]');
      if (pt) { st.paOpen""", p)
    return s


AG_PICK = r"""
/* which archived items this agent already uses, so their rows show checked */
function agSel(k) {
  const c = ag && ag.d && ag.d.cfg; if (!c) return [];
  if (k === 'skills') return c.skills || [];
  if (k === 'guard') return c.guards || [];
  return pinsOf(c, k === 'tools' ? 'tool' : 'model').map(x => splitK(x).id);
}
/* pick an archived item like any other; the builder's own archived tools and models are brought in first */
function agPickArch(k, v) {
  const c = ag.d.cfg;
  if (k === 'skills' || k === 'guard') {
    const key = k === 'skills' ? 'skills' : 'guards', list = [...(c[key] || [])], i = list.indexOf(v);
    i >= 0 ? list.splice(i, 1) : list.push(v); c[key] = list;
  } else {
    const kind = k === 'tools' ? 'tool' : 'model', key = K(kind, v);
    if (!E[key]) {
      const x = AG_ARCH[k === 'tools' ? 'tools' : 'model'].find(y => y.id === v); if (!x) return;
      seed(kind, v, parseInt(String(x.ver || 'v1').slice(1), 10) || 1, 'Arjun Mehta', () => kind === 'tool'
        ? { name: x.name, desc: x.desc, ttype: x.ttype, pins: {}, pydantic: 'false', className: '' }
        : { name: x.name, provider: x.provider, vendorModel: x.vendorModel, temp: '0.7' });
    }
    if (kind === 'model') { pinsOf(c, 'model').forEach(x => { delete c.pins[x]; }); c.pins[key] = latest('model', v).v; }
    else if (c.pins[key] != null) delete c.pins[key];
    else c.pins[key] = latest('tool', v).v;
  }
  const cid = { tools: 'agTools', skills: 'agSkills', guard: 'agGuards' }[k];
  if (cid && COMBO[cid]) COMBO[cid].open = true;
  renderSide(); if (cid) comboFocus(cid); agChanged();
}
"""


def archived_agents(s, sub, p):
    s = sub(s, "if (window.CQArchive) CQArchive.onChange(() => { if (typeof ag !== 'undefined' && ag && ag.side) renderSide(); });",
            "if (window.CQArchive) CQArchive.onChange(() => { if (typeof ag !== 'undefined' && ag && ag.side) renderSide(); });" + AG_PICK, p)
    # the builder's own archived tools and models count as archived once brought in
    s = sub(s, "const agArchived = (kind, id) => !!(window.CQArchive && CQArchive.has(kind, kind === 'tool' ? K('tool', id) : id));",
            "const agArchived = (kind, id) => !!(window.CQArchive && CQArchive.has(kind, kind === 'tool' ? K('tool', id) : id)) || AG_ARCH[kind === 'tool' ? 'tools' : 'model'].some(x => x.id === id);", p)
    # a picked archived tool sits in the main list only while not searching; a search shows it under Show archived
    s = sub(s, "mine.includes(K('tool', t.id))).map(t => ({ v: t.id,", "mine.includes(K('tool', t.id))).map(t => ({ arch: agArchived('tool', t.id), v: t.id,", p)
    s = sub(s, """${x.more ? ` data-more${q ? '' : ' hidden'}` : ''} role="option""",
            """${x.more ? ` data-more${q ? '' : ' hidden'}` : x.arch ? ` data-arch${q ? ' hidden' : ''}` : ''} role="option""", p)
    s = sub(s, "const hit = q ? o.textContent.toLowerCase().includes(q) : !o.hasAttribute('data-more');",
            "const hit = q ? !o.hasAttribute('data-arch') && o.textContent.toLowerCase().includes(q) : !o.hasAttribute('data-more');", p)
    s = sub(s, "items: agArchItems(k) });", "items: agArchItems(k), sel: agSel(k), single: k === 'model' });", p)
    # the switch is hidden until you type
    s = sub(s, "${o.pa ? o.pa() : ''}</div>", """${o.pa ? o.pa().replace('<div class="cq-pa"', '<div class="cq-pa"' + (q ? '' : ' hidden')) : ''}</div>""", p)
    s = sub(s, "if (pa) { pa.before(em);", "if (pa) { pa.hidden = !q; pa.before(em);", p)
    s = sub(s, """  const pt = e.target.closest('[data-pa-tog]');
  if (pt) { const id = pt.closest('[data-pa]').dataset.pa;""", """  const pp = e.target.closest('[data-pa-pick]');
  if (pp) { agPickArch(ag.side, pp.dataset.paPick); return; }
  const pt = e.target.closest('[data-pa-tog]');
  if (pt) { const id = pt.closest('[data-pa]').dataset.pa;""", p)
    return s


# ── Chips: the picked item's version as a plain tag, no version dropdown ─────
def chip_vtag(s, sub, p):
    s = sub(s, """    <span class="cq-chip__ver"><select data-pin="${key}" aria-label="${esc(nm)} version" title="${cur === lt.v ? 'Latest version' : 'A newer version is available: ' + esc(lt.tag)}">${vs.map(z => `<option value="${z.v}"${z.v === cur ? ' selected' : ''}>${esc(z.tag)}</option>`).join('')}</select></span>""",
            """    <span class="cq-vtag" title="${cur === lt.v ? 'Latest version' : 'A newer version is available: ' + esc(lt.tag)}">${esc((vs.find(z => z.v === cur) || lt).tag)}</span>""", p)
    return s


# ── Agent builder: the model is a single-select dropdown like the other pickers ──
# Search field, five models before you type, a tick on the picked one, Show archived only while searching.
def agent_model_combo(s, sub, p):
    # comboHtml learns single-select: no checkbox, a tick at the end, the picked value in the closed field
    s = sub(s, """      <span class="cq-combo__ph">${esc(o.placeholder)}</span>""",
            """      <span class="cq-combo__ph${o.value ? ' has-value' : ''}">${esc(o.value || o.placeholder)}${o.value && o.valueTag ? `<span class="cq-vtag">${esc(o.valueTag)}</span>` : ''}</span>""", p)
    s = sub(s, """<div class="cq-combo__menu" role="listbox" aria-multiselectable="true">""",
            """<div class="cq-combo__menu" role="listbox" aria-multiselectable="${!o.single}">""", p)
    s = sub(s, """data-combo-opt="${esc(x.v)}"><span class="cq-combo__cb">${COMBO_TICK}</span>""",
            """data-combo-opt="${esc(x.v)}">${o.single ? '' : `<span class="cq-combo__cb">${COMBO_TICK}</span>`}""", p)
    s = sub(s, """${x.sub ? `<span class="cq-combo__tag">${esc(x.sub)}</span>` : ''}</button>`).join('')""",
            """${x.sub ? `<span class="cq-combo__tag">${esc(x.sub)}</span>` : ''}${o.single ? `<span class="cq-combo__tick">${x.on ? DD_TICK20 : ''}</span>` : ''}</button>`).join('')""", p)
    s = sub(s, """    body.innerHTML = `<div class="ag-sec">${label('Select model', true)}<div class="ag-list">${all('model').filter(m => !agArchived('model', m.id) || cur === K('model', m.id)).map(m => `
      <button class="ag-row${cur === K('model', m.id) ? ' is-on' : ''}" data-model="${m.id}">${esc(nameOf('model', m.id))}<span class="sub">${esc(latest('model', m.id).cfg.vendorModel)}</span>${tick}</button>`).join('')}</div>${agPa('model', '')}</div>""",
            """    const ms = all('model').filter(m => !agArchived('model', m.id) || cur === K('model', m.id));
    body.innerHTML = `<div class="ag-sec">${label('Select model', true)}${comboHtml('agModel', ms.map(m => ({ arch: agArchived('model', m.id), v: m.id, label: nameOf('model', m.id), ver: m.versions.length ? latest('model', m.id).tag : '', sub: latest('model', m.id).cfg.vendorModel, on: cur === K('model', m.id) })),
        { single: true, value: cur ? nameOf('model', splitK(cur).id) : '', valueTag: cur ? (vers('model', splitK(cur).id).find(z => z.v === c.pins[cur]) || latest('model', splitK(cur).id)).tag : '', placeholder: 'Select a model', search: 'Search models', create: 'New model', noun: 'model', pa: () => agPa('model', (COMBO.agModel || {}).q) })}</div>""", p)
    s = sub(s, """  const cb = e.target.closest('[data-combo="agTools"]');""",
            """  const mc = e.target.closest('[data-combo="agModel"]');
  if (mc) {
    const st = COMBO.agModel, opt = e.target.closest('[data-combo-opt]');
    if (e.target.closest('[data-combo-new]')) { st.open = false; renderSide(); return toast(`A new model${st.q.trim() ? ` called “${st.q.trim()}”` : ''} opens in the Model hub. Come back to pick it here.`); }
    if (opt) { pinsOf(c, 'model').forEach(k => delete c.pins[k]); c.pins[K('model', opt.dataset.comboOpt)] = latest('model', opt.dataset.comboOpt).v; st.open = false; st.q = ''; renderSide(); return agChanged(); }
    if (e.target.closest('[data-combo-field]') && !st.open) { st.open = true; renderSide(); comboFocus('agModel'); }
    return;
  }
  const cb = e.target.closest('[data-combo="agTools"]');""", p)
    s = sub(s, """
      ${cur ? `<div class="ag-sec">${label('Version')}${pinRow(ag, cur)}</div>` : ''}`;""", "`;", p)
    s = sub(s, "const nn = { agTools: 'tool', agSkills: 'skill', agGuards: 'guardrail' }[id] || 'tool';",
            "const nn = { agTools: 'tool', agSkills: 'skill', agGuards: 'guardrail', agModel: 'model' }[id] || 'tool';", p)
    # an archived model picked from Show archived closes the dropdown like any other pick
    s = sub(s, "  renderSide(); if (cid) comboFocus(cid); agChanged();",
            "  if (k === 'model' && COMBO.agModel) { COMBO.agModel.open = false; COMBO.agModel.q = ''; }\n  renderSide(); if (cid) comboFocus(cid); agChanged();", p)
    return s + MODEL_CSS


MODEL_CSS = """<script>var DD_TICK20 = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4.5 10.5 3.5 3.5 7.5-8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';</script>
<style id="cqAgModelCombo">
.cq-combo__tick { flex: none; display: grid; place-items: center; width: 20px; height: 20px; margin-left: auto; color: var(--text-coloured-blue); }
.cq-combo__tag + .cq-combo__tick { margin-left: 0; }
.cq-combo__ph .cq-vtag { margin-left: 8px; vertical-align: 1px; }
</style>"""


# ── Agent builder: "Use a tool's output as the final answer" is a dropdown like the others ──
def agent_final_combo(s, sub, p):
    s = sub(s, """      <button type="button" class="cq-btn cq-btn--primary cq-btn--sm cq-combo__new" data-combo-new>${COMBO_PLUS}${esc(o.create)}</button>""",
            """      ${o.create ? `<button type="button" class="cq-btn cq-btn--primary cq-btn--sm cq-combo__new" data-combo-new>${COMBO_PLUS}${esc(o.create)}</button>` : ''}""", p)
    s = sub(s, """        <div class="cq-control"><select data-f="finaltool"><option value="">Select</option>${mine.map(key => { const n = nameOf('tool', splitK(key).id); return `<option${c.finaltool === n ? ' selected' : ''}>${esc(n)}</option>`; }).join('')}</select>${CHEV}</div>""",
            """        ${comboHtml('agFinal', [{ v: '', label: 'None', sub: 'Agent writes it', on: !c.finaltool }].concat(mine.map(key => { const id = splitK(key).id, n = nameOf('tool', id); return { v: id, label: n, ver: (vers('tool', id).find(z => z.v === c.pins[key]) || latest('tool', id)).tag, ic: ddTool(latest('tool', id).cfg.ttype, 18, true), on: c.finaltool === n }; })),
          { single: true, value: c.finaltool || '', placeholder: 'Select', search: 'Search selected tools', noun: 'tool' })}""", p)
    s = sub(s, """  const mc = e.target.closest('[data-combo="agModel"]');""",
            """  const fc = e.target.closest('[data-combo="agFinal"]');
  if (fc) {
    const st = COMBO.agFinal, opt = e.target.closest('[data-combo-opt]');
    if (opt) { const v = opt.dataset.comboOpt; c.finaltool = v ? nameOf('tool', v) : ''; st.open = false; st.q = ''; renderSide(); return agChanged(); }
    if (e.target.closest('[data-combo-field]') && !st.open) { st.open = true; renderSide(); comboFocus('agFinal'); }
    return;
  }
  const mc = e.target.closest('[data-combo="agModel"]');""", p)
    s = sub(s, "em.hidden = !!n; em.textContent = `Nothing matches “${e.target.value.trim()}”. Use New ${nn} to make it.`;",
            "em.hidden = !!n; em.textContent = id === 'agFinal' ? `None of the selected tools matches “${e.target.value.trim()}”.` : `Nothing matches “${e.target.value.trim()}”. Use New ${nn} to make it.`;", p)
    return s


# ── Builder canvas arms (Figma: Assistant builder › Tools · 09) ──────────────
# Card 44px, padding 8/12, gap 12, radius 12, Card/bg-2 on Card/Default-2. Inside: the first pick as a pill
# (28px, padding 4/8, gap 4, radius 80, Button/Tonal-2, 20px icon, Geist Medium 12/16) and a "+N" pill.
# No "Updated" tag or blue outline on the canvas when something changes.
def canvas_arms(s, sub, p):
    s = sub(s, """  const chips = list => `<span class="chips">${list.slice(0, 2).join('')}${list.length > 2 ? `<span class="ag-chip more">+${list.length - 2}</span>` : ''}</span>`;
  const pinChip = key => { const x = splitK(key); return `<span class="ag-chip${changedPins(x.kind).includes(key) ? ' is-intg' : ''}">${esc(nameOf(x.kind, x.id))} ${esc(tagOf(x.kind, x.id, c.pins[key]))}</span>`; };""",
            """  const chips = list => `<span class="chips">${list[0]}${list.length > 1 ? `<span class="ag-chip more">+${list.length - 1}</span>` : ''}</span>`;
  const pinChip = key => { const x = splitK(key); return `<span class="ag-chip" title="${esc(nameOf(x.kind, x.id))}"><span class="ag-chip__ic">${logoOf(x.kind, x.id)}</span><span class="ag-chip__n">${esc(nameOf(x.kind, x.id))}</span></span>`; };
  const nameChip = (s, a) => `<span class="ag-chip" title="${esc(s)}"><span class="ag-chip__ic" data-c="${a}">${agUse(ARMS[a].ic)}</span><span class="ag-chip__n">${esc(s)}</span></span>`;""", p)
    s = sub(s, """  if (k === 'skills') return (c.skills || []).length ? chips(c.skills.map(s => `<span class="ag-chip">${esc(s)}</span>`)) : '';
  if (k === 'guard') return (c.guards || []).length ? chips(c.guards.map(s => `<span class="ag-chip">${esc(s)}</span>`)) : '';""",
            """  if (k === 'skills') return (c.skills || []).length ? chips(c.skills.map(s => nameChip(s, 'skills'))) : '';
  if (k === 'guard') return (c.guards || []).length ? chips(c.guards.map(s => nameChip(s, 'guard'))) : '';""", p)
    s = sub(s, "  const upd = (k === 'tools' && changedPins('tool').length) || (k === 'model' && changedPins('model').length);\n  return `<div class=\"ag-node",
            "  const upd = false;\n  return `<div class=\"ag-node", p)
    # the wires meet the taller card at its middle
    s = sub(s, "const wires = ROW_Y.map(y => elbow(256, y + 45, 296, mid)).concat(ROW_Y.map(y => elbow(552, mid, 592, y + 45)));",
            "const wires = ROW_Y.map(y => elbow(256, y + 49, 296, mid)).concat(ROW_Y.map(y => elbow(552, mid, 592, y + 49)));", p)
    return s + ARM_CSS


ARM_CSS = """<style id="cqArmPills">
.ag-card { height: 44px; padding: 8px 12px; gap: 12px; border-radius: 12px; background: var(--backgrounds-card-bg-2); border-color: var(--strokes-card-default-2); }
.ag-card .ag-add { width: 24px; height: 24px; border-radius: 6px; }
.ag-card .chips { gap: 4px; }
.ag-chip { height: 28px; max-width: 168px; box-sizing: border-box; padding: 4px 8px; gap: 4px; border: 0; border-radius: 80px; background: var(--backgrounds-button-tonal-2); color: var(--text-primary); font: 500 12px/16px var(--font-geist); letter-spacing: -.24px; }
.ag-chip.more { max-width: none; }
.ag-chip__n { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ag-chip__ic { flex: none; width: 20px; height: 20px; display: grid; place-items: center; }
.ag-chip__ic .lx-kic, .ag-chip__ic .cq-logo-tile { width: 20px !important; height: 20px !important; background: none !important; border: 0 !important; box-shadow: none !important; display: grid; place-items: center; }
.ag-chip__ic svg, .ag-chip__ic img { width: 18px !important; height: 18px !important; }
.ag-chip__ic[data-c="skills"] { color: var(--text-coloured-cyan); }
.ag-chip__ic[data-c="guard"] { color: var(--text-coloured-red); }
.ag-node.is-upd .ag-card { border-color: var(--strokes-card-default-2); }
.ag-updtag { display: none; }
.asb-pill { height: 44px; padding: 8px 12px; gap: 12px; border-radius: 12px; border-color: var(--strokes-card-default-2); }
.asb-val { gap: 4px; }
.asb-val .as-chip { height: 28px; padding: 4px 8px; gap: 4px; border-radius: 80px; background: var(--backgrounds-button-tonal-2); font: 500 12px/16px var(--font-geist); }
.asb-val .as-chip > svg, .asb-val .as-chip > span:first-child:not(:last-child), .asb-val .as-chip > img { flex: none; width: 20px; height: 20px; }
.asb-val .as-more { min-width: 0; padding: 4px 8px; border-radius: 80px; background: var(--backgrounds-button-tonal-2); }
/* list tables (Figma: Tools › Live tools): header Page/bg-3, 48px, Geist Medium 14/20 Text/Primary; rows Table/Default */
.lp-table { background: var(--backgrounds-table-default); }
.lp-table > .lp-row { background: var(--backgrounds-table-default); }
.lp-table > .lp-row:hover { background: var(--backgrounds-table-hover); }
.lp-table > .lp-head, .lp-table > .lp-head:hover { min-height: 48px; background: var(--backgrounds-page-bg-3); color: var(--text-primary); font: 500 14px/20px var(--font-geist); letter-spacing: -.28px; }
</style>"""
