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
    return s + CSS


# ── Tool-type icons (DS "↳ Iconography") ─────────────────────────────────────
# One icon per tool type, as the DS Resource option's swappable 18px icon:
#   NL2SQL → SQL · Prompt → Prompt outline · Code / Custom → Code · App → Grid view ·
#   API → Api · RAG → Doc search Rag · Doc classification / extraction → File · MCP → MCP · other → Tool
# Each type keeps a Text/Coloured tone, so the rows in a picker read apart at a glance.
TOOL_ICONS = r"""<script id="cqToolTypeIcons">
(function () {
  var S = ' fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"';
  var F = ' fill="currentColor" stroke="none"';
  var I = {
    nl2sql: ['indigo', '<path' + F + ' d="M14.7467 2.09929C14.387 1.75003 13.959 1.47304 13.4875 1.28435C13.0161 1.09565 12.5105 0.99901 12 1.00001H5.33333C4.44928 1.00001 3.60143 1.33865 2.97631 1.94145C2.35119 2.54425 2 3.36181 2 4.21429V15.7857C2 16.6382 2.35119 17.4558 2.97631 18.0586C3.60143 18.6614 4.44928 19 5.33333 19H14.6667C15.5507 19 16.3986 18.6614 17.0237 18.0586C17.6488 17.4558 18 16.6382 18 15.7857V6.78572C17.9977 5.79233 17.5879 4.84017 16.86 4.13715L14.7467 2.09929ZM12.6667 2.37572C12.74 2.39251 12.8115 2.4162 12.88 2.44644C12.9875 2.47942 13.0904 2.52474 13.1867 2.58144L13.3467 2.67144C13.5075 2.76427 13.6554 2.87662 13.7867 3.00572L15.9 5.04358C15.9667 5.10786 16.0267 5.17858 16.0867 5.24929L16.2 5.40358C16.2425 5.45843 16.2804 5.51647 16.3133 5.57715C16.3519 5.63656 16.3853 5.69891 16.4133 5.76358C16.4642 5.8622 16.5044 5.9656 16.5333 6.07215V6.14286H13.3333C13.1565 6.14286 12.987 6.07513 12.8619 5.95457C12.7369 5.83402 12.6667 5.6705 12.6667 5.50001V2.36929V2.37572ZM14.6667 17.7143H5.33333C4.8029 17.7143 4.29419 17.5111 3.91912 17.1494C3.54405 16.7877 3.33333 16.2972 3.33333 15.7857V4.21429C3.33333 3.7028 3.54405 3.21226 3.91912 2.85059C4.29419 2.48891 4.8029 2.28572 5.33333 2.28572H11.3333V5.50001C11.3333 6.01149 11.544 6.50203 11.9191 6.86371C12.2942 7.22539 12.8029 7.42858 13.3333 7.42858H16.6667V15.7857C16.6667 16.2972 16.456 16.7877 16.0809 17.1494C15.7058 17.5111 15.1971 17.7143 14.6667 17.7143Z"/><path' + F + ' d="M6.05581 12.7951C6.13081 13.1901 6.40081 13.4451 6.86081 13.4451C7.21081 13.4451 7.44581 13.3051 7.44081 13.0401C7.44081 12.7651 7.20581 12.6151 6.63581 12.4701C5.89081 12.2951 5.39581 11.9851 5.39581 11.4101C5.39581 10.7701 5.92581 10.3701 6.71581 10.3701C7.51081 10.3701 8.04581 10.8551 8.12581 11.5651L7.40081 11.6001C7.35081 11.2201 7.09081 10.9851 6.70081 10.9851C6.36581 10.9851 6.12581 11.1551 6.13581 11.4201C6.14581 11.7401 6.52581 11.8401 6.90581 11.9301C7.67581 12.1051 8.18581 12.4451 8.18581 13.0101C8.18581 13.6851 7.58581 14.0601 6.83581 14.0601C5.98081 14.0601 5.38081 13.5851 5.32581 12.8351L6.05581 12.7951Z"/><path' + F + ' d="M10.2547 14.0801C9.20471 14.0801 8.55471 13.2801 8.55471 12.2301C8.55471 11.1801 9.20471 10.3701 10.2547 10.3701C11.3047 10.3701 11.9547 11.1801 11.9547 12.2301C11.9547 12.8601 11.7247 13.4051 11.3047 13.7351L11.7697 14.3151H11.1897L10.9147 13.9601C10.7197 14.0401 10.4947 14.0801 10.2547 14.0801ZM9.30471 12.2301C9.30471 12.8851 9.59971 13.4601 10.2547 13.4601C10.3397 13.4601 10.4147 13.4501 10.4847 13.4301L9.99971 12.8201H10.5797L10.8697 13.1851C11.0947 12.9701 11.2047 12.6151 11.2047 12.2301C11.2047 11.5701 10.9147 10.9901 10.2547 10.9901C9.59471 10.9901 9.30471 11.5701 9.30471 12.2301Z"/><path' + F + ' d="M12.3747 14.0001V10.4501H13.1047V13.3801H14.7547V14.0001H12.3747Z"/>'],
    prompt: ['purple', '<path' + S + ' d="M3.33337 16.6666H6.66671L15.4167 7.91663C15.6356 7.69776 15.8092 7.43793 15.9276 7.15196C16.0461 6.86599 16.1071 6.5595 16.1071 6.24997C16.1071 5.94044 16.0461 5.63394 15.9276 5.34797C15.8092 5.06201 15.6356 4.80217 15.4167 4.5833C15.1978 4.36443 14.938 4.19081 14.652 4.07236C14.3661 3.95391 14.0596 3.89294 13.75 3.89294C13.4405 3.89294 13.134 3.95391 12.848 4.07236C12.5621 4.19081 12.3022 4.36443 12.0834 4.5833L3.33337 13.3333V16.6666Z"/><path' + S + ' d="M11.25 5.41663L14.5833 8.74996"/><path' + F + ' d="M12.6335 13.2551C12.7594 12.915 13.2406 12.915 13.3665 13.2551L13.6764 14.0927C13.716 14.1997 13.8003 14.284 13.9073 14.3236L14.7449 14.6335C15.085 14.7594 15.085 15.2406 14.7449 15.3665L13.9073 15.6764C13.8003 15.716 13.716 15.8003 13.6764 15.9073L13.3665 16.7449C13.2406 17.085 12.7594 17.085 12.6335 16.7449L12.3236 15.9073C12.284 15.8003 12.1997 15.716 12.0927 15.6764L11.2551 15.3665C10.915 15.2406 10.915 14.7594 11.2551 14.6335L12.0927 14.3236C12.1997 14.284 12.284 14.1997 12.3236 14.0927L12.6335 13.2551Z"/>'],
    code: ['green', '<path' + S + ' d="M5.83333 6.66675L2.5 10.0001L5.83333 13.3334"/><path' + S + ' d="M14.1667 6.66675L17.5 10.0001L14.1667 13.3334"/><path' + S + ' d="M11.6666 3.33325L8.33331 16.6666"/>'],
    app: ['blue', '<path' + S + ' d="M3.33337 4.16659C3.33337 3.94557 3.42117 3.73361 3.57745 3.57733C3.73373 3.42105 3.94569 3.33325 4.16671 3.33325H7.50004C7.72105 3.33325 7.93302 3.42105 8.0893 3.57733C8.24558 3.73361 8.33337 3.94557 8.33337 4.16659V7.49992C8.33337 7.72093 8.24558 7.93289 8.0893 8.08917C7.93302 8.24545 7.72105 8.33325 7.50004 8.33325H4.16671C3.94569 8.33325 3.73373 8.24545 3.57745 8.08917C3.42117 7.93289 3.33337 7.72093 3.33337 7.49992V4.16659Z"/><path' + S + ' d="M11.6666 4.16659C11.6666 3.94557 11.7544 3.73361 11.9107 3.57733C12.067 3.42105 12.2789 3.33325 12.5 3.33325H15.8333C16.0543 3.33325 16.2663 3.42105 16.4225 3.57733C16.5788 3.73361 16.6666 3.94557 16.6666 4.16659V7.49992C16.6666 7.72093 16.5788 7.93289 16.4225 8.08917C16.2663 8.24545 16.0543 8.33325 15.8333 8.33325H12.5C12.2789 8.33325 12.067 8.24545 11.9107 8.08917C11.7544 7.93289 11.6666 7.72093 11.6666 7.49992V4.16659Z"/><path' + S + ' d="M3.33337 12.5001C3.33337 12.2791 3.42117 12.0671 3.57745 11.9108C3.73373 11.7545 3.94569 11.6667 4.16671 11.6667H7.50004C7.72105 11.6667 7.93302 11.7545 8.0893 11.9108C8.24558 12.0671 8.33337 12.2791 8.33337 12.5001V15.8334C8.33337 16.0544 8.24558 16.2664 8.0893 16.4227C7.93302 16.579 7.72105 16.6667 7.50004 16.6667H4.16671C3.94569 16.6667 3.73373 16.579 3.57745 16.4227C3.42117 16.2664 3.33337 16.0544 3.33337 15.8334V12.5001Z"/><path' + S + ' d="M11.6666 12.5001C11.6666 12.2791 11.7544 12.0671 11.9107 11.9108C12.067 11.7545 12.2789 11.6667 12.5 11.6667H15.8333C16.0543 11.6667 16.2663 11.7545 16.4225 11.9108C16.5788 12.0671 16.6666 12.2791 16.6666 12.5001V15.8334C16.6666 16.0544 16.5788 16.2664 16.4225 16.4227C16.2663 16.579 16.0543 16.6667 15.8333 16.6667H12.5C12.2789 16.6667 12.067 16.579 11.9107 16.4227C11.7544 16.2664 11.6666 16.0544 11.6666 15.8334V12.5001Z"/>'],
    api: ['orange', '<path' + S + ' d="M10 12.4999H4.58333C4.0308 12.4999 3.50089 12.2804 3.11019 11.8897C2.71949 11.499 2.5 10.9691 2.5 10.4166C2.5 9.86405 2.71949 9.33415 3.11019 8.94345C3.50089 8.55275 4.0308 8.33325 4.58333 8.33325H5"/><path' + S + ' d="M12.5 10V15.4167C12.5 15.9692 12.2805 16.4991 11.8898 16.8898C11.4991 17.2805 10.9692 17.5 10.4166 17.5C9.86411 17.5 9.33421 17.2805 8.94351 16.8898C8.55281 16.4991 8.33331 15.9692 8.33331 15.4167V15"/><path' + S + ' d="M10 7.5H15.4167C15.9692 7.5 16.4991 7.71949 16.8898 8.11019C17.2805 8.50089 17.5 9.0308 17.5 9.58333C17.5 10.1359 17.2805 10.6658 16.8898 11.0565C16.4991 11.4472 15.9692 11.6667 15.4167 11.6667H15"/><path' + S + ' d="M7.5 10V4.58333C7.5 4.0308 7.71949 3.50089 8.11019 3.11019C8.50089 2.71949 9.0308 2.5 9.58333 2.5C10.1359 2.5 10.6658 2.71949 11.0565 3.11019C11.4472 3.50089 11.6667 4.0308 11.6667 4.58333V5"/>'],
    rag: ['cyan', '<path' + S + ' d="M11.6666 9.16663H6.66665M8.33331 12.5H6.66665M13.3333 5.83329H6.66665M16.6666 8.74996V5.66663C16.6666 4.26649 16.6666 3.56643 16.3942 3.03165C16.1545 2.56124 15.772 2.17879 15.3016 1.93911C14.7668 1.66663 14.0668 1.66663 12.6666 1.66663H7.33331C5.93318 1.66663 5.23312 1.66663 4.69834 1.93911C4.22793 2.17879 3.84548 2.56124 3.6058 3.03165C3.33331 3.56643 3.33331 4.26649 3.33331 5.66663V14.3333C3.33331 15.7334 3.33331 16.4335 3.6058 16.9683C3.84548 17.4387 4.22793 17.8211 4.69834 18.0608C5.23312 18.3333 5.93318 18.3333 7.33331 18.3333H9.58331M18.3333 18.3333L17.0833 17.0833M17.9166 15C17.9166 16.6108 16.6108 17.9166 15 17.9166C13.3891 17.9166 12.0833 16.6108 12.0833 15C12.0833 13.3891 13.3891 12.0833 15 12.0833C16.6108 12.0833 17.9166 13.3891 17.9166 15Z"/>'],
    doc: ['pink', '<path' + S + ' d="M11.6667 2.5V5.83333C11.6667 6.05435 11.7545 6.26631 11.9107 6.42259C12.067 6.57887 12.279 6.66667 12.5 6.66667H15.8333"/><path' + S + ' d="M14.1667 17.5H5.83333C5.3913 17.5 4.96738 17.3244 4.65482 17.0118C4.34226 16.6993 4.16666 16.2754 4.16666 15.8333V4.16667C4.16666 3.72464 4.34226 3.30072 4.65482 2.98816C4.96738 2.67559 5.3913 2.5 5.83333 2.5H11.6667L15.8333 6.66667V15.8333C15.8333 16.2754 15.6577 16.6993 15.3452 17.0118C15.0326 17.3244 14.6087 17.5 14.1667 17.5Z"/><path' + S + ' d="M7.5 5.83325H8.33333M7.5 10.8333H12.5M10.8333 14.1667H12.5"/>'],
    mcp: ['secondary', '<path' + F + ' fill-rule="evenodd" d="M13.0733 1.9524C12.6707 1.56054 12.131 1.34127 11.5691 1.34127C11.0073 1.34127 10.4676 1.56054 10.065 1.9524L2.04331 9.81907C1.90907 9.94954 1.72926 10.0225 1.54206 10.0225C1.35486 10.0225 1.17504 9.94954 1.04081 9.81907C0.97509 9.75515 0.92285 9.67871 0.887179 9.59427C0.851509 9.50982 0.83313 9.41907 0.83313 9.3274C0.83313 9.23573 0.851509 9.14499 0.887179 9.06054C0.92285 8.97609 0.97509 8.89965 1.04081 8.83573L9.06248 0.969068C9.73349 0.316062 10.6328 -0.0493164 11.5691 -0.0493164C12.5055 -0.0493164 13.4048 0.316062 14.0758 0.969068C14.4641 1.34665 14.7574 1.81081 14.9318 2.32356C15.1062 2.8363 15.1567 3.38306 15.0791 3.91907C15.6223 3.84182 16.1759 3.89031 16.6973 4.06079C17.2187 4.23128 17.6941 4.51921 18.0866 4.9024L18.1283 4.94407C18.4569 5.26363 18.7181 5.64584 18.8965 6.06808C19.0748 6.49032 19.1667 6.94404 19.1667 7.4024C19.1667 7.86077 19.0748 8.31448 18.8965 8.73672C18.7181 9.15897 18.4569 9.54117 18.1283 9.86073L10.8733 16.9749C10.8514 16.9962 10.834 17.0216 10.8221 17.0498C10.8102 17.0779 10.8041 17.1081 10.8041 17.1387C10.8041 17.1692 10.8102 17.1994 10.8221 17.2275C10.834 17.2557 10.8514 17.2811 10.8733 17.3024L12.3633 18.7641C12.429 18.828 12.4813 18.9044 12.5169 18.9889C12.5526 19.0733 12.571 19.1641 12.571 19.2557C12.571 19.3474 12.5526 19.4381 12.5169 19.5226C12.4813 19.607 12.429 19.6835 12.3633 19.7474C12.2291 19.8779 12.0493 19.9509 11.8621 19.9509C11.6749 19.9509 11.495 19.8779 11.3608 19.7474L9.87081 18.2866C9.71734 18.1374 9.59535 17.9591 9.51204 17.762C9.42874 17.5649 9.38582 17.353 9.38582 17.1391C9.38582 16.9251 9.42874 16.7133 9.51204 16.5162C9.59535 16.3191 9.71734 16.1407 9.87081 15.9916L17.1258 8.87657C17.3229 8.68477 17.4795 8.45543 17.5864 8.20209C17.6934 7.94875 17.7485 7.67655 17.7485 7.40157C17.7485 7.12658 17.6934 6.85438 17.5864 6.60104C17.4795 6.34771 17.3229 6.11837 17.1258 5.92657L17.0841 5.88573C16.6819 5.49428 16.143 5.27504 15.5817 5.27457C15.0205 5.27411 14.4812 5.49245 14.0783 5.88323L8.10164 11.7449L8.09998 11.7466L8.01831 11.8274C7.88404 11.9581 7.70404 12.0313 7.51664 12.0313C7.32925 12.0313 7.14925 11.9581 7.01498 11.8274C6.94926 11.7635 6.89702 11.687 6.86135 11.6026C6.82568 11.5182 6.8073 11.4274 6.8073 11.3357C6.8073 11.2441 6.82568 11.1533 6.86135 11.0689C6.89702 10.9844 6.94926 10.908 7.01498 10.8441L13.0758 4.8999C13.2723 4.70797 13.4284 4.47866 13.5349 4.22546C13.6414 3.97226 13.6962 3.70031 13.696 3.42562C13.6957 3.15094 13.6405 2.87908 13.5336 2.62606C13.4266 2.37305 13.2701 2.14399 13.0733 1.9524Z"/><path' + F + ' fill-rule="evenodd" d="M12.0708 3.91914C12.1365 3.85522 12.1887 3.77878 12.2244 3.69433C12.2601 3.60989 12.2785 3.51914 12.2785 3.42747C12.2785 3.3358 12.2601 3.24505 12.2244 3.16061C12.1887 3.07616 12.1365 2.99972 12.0708 2.9358C11.9365 2.80508 11.7565 2.73193 11.5691 2.73193C11.3817 2.73193 11.2017 2.80508 11.0675 2.9358L5.13495 8.75414C4.80636 9.0737 4.54516 9.4559 4.36681 9.87815C4.18845 10.3004 4.09656 10.7541 4.09656 11.2125C4.09656 11.6708 4.18845 12.1245 4.36681 12.5468C4.54516 12.969 4.80636 13.3512 5.13495 13.6708C5.80607 14.3236 6.70538 14.6889 7.64162 14.6889C8.57787 14.6889 9.47718 14.3236 10.1483 13.6708L16.0816 7.85247C16.1473 7.78856 16.1996 7.71212 16.2353 7.62767C16.2709 7.54322 16.2893 7.45248 16.2893 7.3608C16.2893 7.26913 16.2709 7.17839 16.2353 7.09394C16.1996 7.00949 16.1473 6.93305 16.0816 6.86914C15.9473 6.73841 15.7674 6.66527 15.58 6.66527C15.3926 6.66527 15.2126 6.73841 15.0783 6.86914L9.14579 12.6875C8.74315 13.0793 8.20347 13.2986 7.64162 13.2986C7.07977 13.2986 6.5401 13.0793 6.13745 12.6875C5.9404 12.4957 5.78377 12.2663 5.67683 12.013C5.56988 11.7597 5.51478 11.4875 5.51478 11.2125C5.51478 10.9375 5.56988 10.6653 5.67683 10.4119C5.78377 10.1586 5.9404 9.92927 6.13745 9.73747L12.0708 3.91914Z"/>'],
    tool: ['secondary', '<g transform="scale(1.25)"><path fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" d="M13.9386 6.47217C13.9894 6.19338 14.0085 5.91133 13.9965 5.63121C13.9666 4.93228 13.1347 4.7612 12.6408 5.25663L11.552 6.3487C11.16 6.74195 10.5226 6.74048 10.1324 6.34541L9.69962 5.90727C9.31937 5.52229 9.31431 4.90469 9.68821 4.51354L10.7936 3.35715C11.2699 2.85883 11.0938 2.04132 10.4054 2.0052C10.1133 1.98988 9.81877 2.00835 9.52783 2.06136C8.77019 2.19941 8.07261 2.56507 7.52806 3.10962C6.9835 3.65418 6.61784 4.35176 6.4798 5.1094C6.38332 5.63891 6.40122 6.18019 6.52914 6.69766C6.62903 7.10173 6.56055 7.5452 6.26623 7.83952L2.39231 11.7134C2.14112 11.9646 2 12.3053 2 12.6606C2 13.0158 2.14112 13.3565 2.39231 13.6077C2.6435 13.8589 2.98419 14 3.33943 14C3.69467 14 4.03536 13.8589 4.28655 13.6077L8.16048 9.73377C8.4548 9.43945 8.89827 9.37097 9.30234 9.47086C9.81981 9.59878 10.3611 9.61668 10.8906 9.52021C11.6482 9.38216 12.3458 9.0165 12.8904 8.47194C13.4349 7.92739 13.8006 7.22981 13.9386 6.47217Z"/></g>']
  };
  function key(t) {
    t = String(t || '').toLowerCase();
    if (t.indexOf('nl2sql') === 0 || t === 'sql') return 'nl2sql';
    if (t.indexOf('prompt') === 0) return 'prompt';
    if (t.indexOf('code') === 0 || t.indexOf('custom') === 0 || t === 'python') return 'code';
    if (t.indexOf('app') === 0) return 'app';
    if (t.indexOf('api') === 0) return 'api';
    if (t.indexOf('rag') === 0) return 'rag';
    if (t.indexOf('doc') === 0) return 'doc';
    if (t.indexOf('mcp') === 0) return 'mcp';
    return 'tool';
  }
  /* the type's DS icon; tone = its Text/Coloured colour (otherwise it takes the surrounding colour) */
  window.ddTool = function (t, s, tone) {
    var k = key(t), x = I[k], c = x[0] === 'secondary' ? 'var(--text-secondary)' : 'var(--text-coloured-' + x[0] + ')';
    s = s || 16;
    return '<svg class="cq-tt" data-tt="' + k + '" width="' + s + '" height="' + s + '" viewBox="0 0 20 20" aria-hidden="true"' + (tone ? ' style="color:' + c + '"' : '') + '>' + x[1] + '</svg>';
  };
  /* the same icon on a soft tile of its tone, for tables and cards */
  window.ddToolTile = function (t, s) {
    var x = I[key(t)], c = x[0] === 'secondary' ? 'var(--text-secondary)' : 'var(--text-coloured-' + x[0] + ')';
    s = s || 28;
    return '<span class="cq-tt-tile" style="width:' + s + 'px;height:' + s + 'px;color:' + c + '">' + window.ddTool(t, Math.round(s * .64)) + '</span>';
  };
})();
</script>
<style id="cqToolTypeIconsCss">
.cq-tt { flex: none; display: block; }
.cq-tt-tile { flex: none; display: grid; place-items: center; border-radius: 6px; background: color-mix(in srgb, currentColor 10%, transparent); }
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
