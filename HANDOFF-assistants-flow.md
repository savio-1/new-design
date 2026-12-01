# Handoff — Cogentiq assistants flow (Figma + artifact)

Read this first. It carries everything the previous chat learned, so the new chat can continue without it.

## The task (user's words, condensed)

> The "Assistants- Builder" page in the **AI assistant <> User** Figma file has the assistants landing page and the
> assistant-building flow. Read the designs and recreate them exactly. The designs may lack the components we created,
> so update them to use the design system, then organise them neatly in a flow. If a component is missing, add it to
> the design-system library. Use only design-system components. Work on both the Figma designs **and** the artifact.
> The artifact will eventually become the complete Cogentiq experience.

### Decisions already made with the user

- **Where:** a **new page in the same AI assistant file** (e.g. `Assistants — Flow (DS)`), rebuilt from DS components and laid out as a numbered flow. **Leave the original page untouched.**
- **Modes:** **light only** (dark comes from the variable mode switch).
- **Old dark "Skills" section** (3-step "Create Assistant" wizard + chat with "Assistant knowledge" panel): **don't rebuild the wizard**. Only reuse its parts: the Skills node panel/picker and the chat "Assistant knowledge" panel.
- Standing rules from earlier work:
  - Never change the original artifact. Publish updates to the same artifact URL (below).
  - Match the source designs exactly.
  - Prioritise naming, categorisation and enterprise quality.
  - The user publishes the DS library; Claude can't. Until they do, new DS components are mirrored as clearly labelled **local stand-ins** ("LOCAL STAND-IN — swap to library … after publish") on a `_ Local components` page of the target file.

## Files and keys

| What | Key / URL |
|---|---|
| AI assistant <> User (source + target) | fileKey `d2Aeg6YIYnO838TlkmAkRP`, page "Assistants- Builder" = node `6399:205917` |
| Cogentiq design system (library) | fileKey `HimR0mebP9NQmNK0LQ9MQC`, libraryKey `lk-f956bb360068133e5c9e07cecc3f12109125131fd59461be023eb46780d157471a2bbf0ca8f82ce239ac509e73c55fe7a39e7dd06a139fe01fd1bc3ea78fb21b` (already linked to the AI assistant file) |
| Cogentiq Builder (other artifact flows, built last session) | fileKey `Cq3g1NA1RzLfySk1EM2n2V` |
| Published artifact (the HTML prototype) | https://claude.ai/code/artifact/1fe0647f-40e3-46eb-8d23-7aabb33d88cb |

**Performance warning:** the source page is huge (~1.6 MB of metadata, a dot-grid BG instance with thousands of
ellipses per screen). `get_metadata` on the page overflows; `setCurrentPageAsync` on it timed out. Reading a single
frame via `figma.getNodeByIdAsync(id)` without switching page works. Use `get_screenshot` per frame (URL mode +
curl) for visuals. `prototype/reference/assistants-figma/sheet1-4.png` are contact sheets of the light screens.

## What the source page contains (light screens; dark twins sit beside them)

Frame ids are on page `6399:205917`.

1. **Landing**
   - `6745:170366` Empty: "No Assistants yet" + New assistant.
   - Section `6668:150301` "Latest assistants": a 3-column grid of assistant cards.
     - Card states: deploying (orange icon + tooltip "Assistant is getting deployed. Please try after sometime"), offline/unavailable (tooltip "Assistant is currently unavailable due to technical issues."), Draft label.
     - Page bar: Workspace (24) / Marketplace tabs, Search assistants, + New assistant.
2. **New assistant modal**
   - `6953:293955` / `6953:294023`: Assistant name*, Description*, Create.
   - Variants: `9693:190068` adds "Enable human responses" switch + Timeout (seconds) field with helper text; `9699:193838` "Enable HITL responses" + Timeout(s).
3. **Builder canvas** (`7348:124555`, `7852:280414`, `7852:284330`, `6411:207787` …)
   - Top bar: back, Assistants / Claims Review (edit), Editor | Logs tabs, Launch chat, Draft, Publish (+ Disable deployment). The DS has `Shell/Nav bar · Assistant` (single, dark).
   - Canvas: a dot grid. The hub "Claims review assistant" (gradient orb) sits in the centre, with config nodes wired to it:
     - **Context** (green, "Coming soon" in some), Model* (blue), Domain & Experience* (orange) above;
     - **Tools** (purple), **Skills** (cyan) below the sides;
     - **Guardrails** (red) at the bottom.
   - Each node is a coloured label chip plus an input pill ("Choose the model", "Define assistant's specialization", "Connect actions to perform", "Add capabilities for specific tasks.", "Set boundaries on what it can say", "Add context to your assistant") with a blue + button.
   - Node states: empty / focused (blue border + connector highlighted) / filled (value + edit pencil + green check, e.g. "Marketing Campaign", "PPT creator +2").
   - Bottom canvas toolbar: zoom 100% (menu 50–150%, Fit to view), Notes, undo/redo. The DS has `Shell/Canvas toolbar`.
4. **Right config panel** (per node; header has back chevron, icon and title)
   - **Model configuration:** "Select model*" combobox with "+New Model" inline button; list of models with provider logos and subtitles; "View all".
     - Selected state shows a filled select ("Marketing campaign").
     - "View all" opens the **Model hub modal** (`7785:150021`): provider filter sidebar with checkboxes, Group by, Created by me, search, + New model, 3-column model cards, selected card with check.
   - **Domain & Experience** (`8651:178503`, `8651:178795`): two rich-text fields (Domain*, Experience*), each with a toolbar (B I U, bullet and numbered lists, link, size Medium) and "See example" links.
     - Formatting states are in section `8651:194257` (size menu Small/Medium/Large/Extra Large, bold/italic, lists, link). An expanded modal version also exists.
   - **Tools:** "Select tools*" combobox + "+New Tool", a list with type tags (NL2SQL, Code, App), "View all" → **All tools modal** (`6411:208237`/`208823`):
     - category sidebar (Knowledge & Data…, External Data…, Project Mng & DevOps, Enterprise Systems, Communication, Analytics & Decisioning, Others);
     - App/Sort filters, search, + New Tool;
     - table with checkboxes (Tool, Tool type, Created by, Last updated), pagination;
     - footer "2 Tools selected" + "Add selected tools".
     - After selection, the panel shows removable chips (PPT creator ×, Document reader ×, Image analyzer ×, Data visualizer ×).
   - **Guardrails** (`6433:138291`): a checkbox list + "+New Guardrail", type tags (Prompt / Code).
     - **All guardrails modal** (`6433:138757`): All / Prompt / Code filter, Created by me, search, + New Guardrail, selectable cards, "2 Guardrails selected" + "Add selected Guardrails".
     - **New guardrail** step modal (`7918:200386`): 1. Basic details / 2. Define guardrail, "Describe your guardrail by prompt" textarea, Next.
     - Selected state: chips (Policy checker ×, Document reader ×, Check code quality ×).
   - **Context:** "Select context bundle*" + "+New context", bundle list ("Context bundle · 12 artifacts" …).
     - Section `9272:320828` + frame `9244:291125`: **New bundle** page/modal (Bundle name, Description, How it works, Artifact Selection Matrix with Domain / Organization / Solution layers × Glossary, Ontology, Data Binding, Prompts, Tool Binding, Rules & Policies, a version picker).
     - A bundle detail modal ("Customer Support", N artifacts attached, Add to assistant).
5. **Lifecycle**
   - Draft → Publish → **Publishing** (`7348:124654`: "In progress" + "Stop deployment" + "Publishing" spinner button) → **Live** (`7392:222039`: "● Live", "Take it offline", "Chat", Publish).
   - Options menu (`7348:124753`): Delete assistant / Post to Marketplace.
6. **Chat** (section `6621:160898` "Builder- chat")
   - Chat with a history sidebar (New chat, Search, "Your previous chats" grouped by date, hover actions).
   - Empty state: assistant icon + "Claims Review Assistant" + gradient "Where should we begin?" + composer ("Ask anything…", +, Canvas, model "Claude Haiku 4.5", mic, send).
   - "Assistant configuration" right panel with Tools / Skills / Guardrails tabs.
   - Answer state: user bubble, "Reasoning" collapsible, structured answer, actions (copy / like / dislike, All sources, Assets, See my thoughts).
   - DS already has: `Chat/Conversation · model picker` (composer, 10 states), `Chat/History panel`, `Chat/History item`, `Knowledge/Side panel`, `Chat/Inline source`.

## DS components that already fit (library keys)

- Card/Assistant set `5083220bc4165a73b691b922f623d1f10e30f58e` (Default / Hover / Selected)
- Empty state `b3df925d6673a5bd0cdf5bb700edbb1ab82fc6dc`
- Tooltip `65ec71907094286059f9ad730c439f286ed91e90`
- Input/Tag input `fbb182e70d02fe1b0e11b3ae069a05c205c5009c` (removable chips)
- Shell/Nav bar · Assistant `5362ce506c8e8d3bbf1af97aafa9ff019a653997` (one dark state; needs a Stage variant set: Draft, Ready, Publishing, Live, Offline)
- Shell/Nav bar · Agents `3d71a6813091a6f860fe8715327e4709c6fd6343`
- Shell/Canvas toolbar `ae39353b9c4a84600ae0a00d5cd892ad7e473b53` (has explicit Dark mode; set the Light mode on the instance)
- Chat/Conversation · model picker `e320b578c17b9eadd48b83535760b77a990e3287`
- Chat/History panel `f4a339e3e8e60dbf44ec97b15a1cf38af119f5df`
- Knowledge/Side panel `9b3491dab1cb525333ee441ef2aacc5339f5e793`
- Modal set `6ffe9632d84cb040eed14b360b0326709e433c57`, Modal part/Header `c3504653dd76f9af308218e09b1f79ffaa7a72b6`, Modal part/Step tabs `2bf844380eecbe5efa85d5dbbb6a4e6a01a865af`, Modal part/Footer `45f71629d86911170cc79dd0e3f6884ec1353101`
- Input/Text field `8d321b49c8dfb4a011e5694a748b793990871514`, Input/Textarea `59170c51115fa33d7209eeca29d1199a5c7fb550`, Dropdown/Combobox field `5e6b8923108f9b4801d467ecaea310ab4fc45cd1`, Selection/Switch `29106f1145e1d1662ca6e8bb320a1d0c7fce105d`
- Side panel (resource) `287bd0d44759fa6240a5d7bb7bae0a423ee1622a`, Card/Model `3e727d48a07d6aa37b19584cc0dad7108dc71434`, Table/Cell `b624b9b0ebf2e5f9efc6cb2e8791916476b77feb`, Table/Header cell `5615e1d615d059306f1dd5a7bce01d1ab622bd71`, Pagination `e9391be889d6abe79eb5af73df23764658b1e8fb`
- Shell/Rail `bff254de5e4648a81f529f339b8a4a147a8faa74`, Page bar `a60e445e4d9433bec2d5337f7e35c69bae749449`, Button `a73590ee2d3240fcc41ae780337a24da7af61686`, Dropdown/Filter chip `1d07c4252427bf4cd912766c95fc5750a9686785`, Input/Search `08e5a7250798a81b71e3cc0268cb6a6aa242fe1c`, Tag/Mono `7a2a28fe1689b819942ca334ea97f33285c4a279`, Status pill `d244920d58190bb712869054387e63835c8e386f`, Count badge `e70715be3c8baf695fe7e0ee41f2a3e8a1b588ee`
- Added last session (not yet published, so mirror them as stand-ins): Tabs/View toggle, Input/Slider, Button/Write with Tiq, Context/Studio hero, Tabs/Underline tab, Leaderboard/Podium step, Selection/Colour option, Automations/Step node, Automations/Block node, Automations/View-only banner, Side panel Artifact=Model variant, Card State=Selected.

## Likely missing DS components (to add to the DS file, then stand-ins)

- **Assistant builder** group:
  - Hub node (orb + name);
  - Config node (colour-coded label chip + input pill + add button; states Empty / Focused / Filled with value, pencil, check and "+N"; kinds Context / Model / Domain & Experience / Tools / Skills / Guardrails);
  - connector lines (default / highlighted).
- Shell/Nav bar · Assistant as a component set with **Stage** variants (Draft, Ready to publish, Publishing, Live, Offline) plus the options menu.
- Config side panel (builder): header with back + icon + title; select field with inline "+New …"; option list with logos/tags; "View all".
- Rich-text field (toolbar B / I / U / lists / link / size, states incl. size menu).
- Selection modals:
  - All tools: category sidebar + checkbox table + selection footer;
  - All guardrails: filterable selectable cards;
  - Model hub picker: provider filter + selectable model cards.
- Card/Guardrail (selectable, type tag Prompt/Code).
- Card/Assistant status states: Deploying / Offline (with tooltip) / Draft label.
- Chat: assistant welcome hero ("Where should we begin?"), answer block with Reasoning, Assistant configuration panel with tabs.

## Artifact (HTML prototype) — how to build and publish

The build sources were copied into the repo under `prototype/`. The build reproduces the published file byte for byte:

```bash
cd prototype && python3 build4.py inputs/base-shell.html inputs/builder-page.html cog2 /path/to/out.html
```

- `cog2/pages/*.html`: one file per artifact page (assistants is built from the agents list page with `lx/agents-page.html`; see build4.py).
- `lx/`: shared modules (side panel `ap.html`, lineage `lx.js`, `lx-base.html`, `lx-extra.html`, …).
- `cog2/vx.html`: version / lineage UI. `ab/`: automation builder extras. `dstreat.py`: maps artifact CSS to DS tokens (needs `ds/`, `tabler/`, `tokens-artifact.json`).
- `extract_pages.py` + `cap-final.js` dump and screenshot pages (Playwright is pre-installed).
- Publish with the Artifact tool: `file_path` = the built HTML, `url` = https://claude.ai/code/artifact/1fe0647f-40e3-46eb-8d23-7aabb33d88cb. Read it first in a new conversation, because a publish to an unread artifact is refused.
- The assistants page in the artifact today is a list page (cards + side panel with "Open builder").
  - Still to add: the empty state, card states, New assistant modal, the full builder canvas with node panels and pickers, the publish lifecycle, and the assistant chat.
  - Reuse the DS tokens and components already mapped in `dstreat.py`.

## Suggested order

1. Add the missing DS components to the DS file (builder node set, nav bar stages, config panel, rich-text field, picker modals, guardrail card, assistant card states, chat hero/answer). Screenshot each one to verify.
2. Mirror them as stand-ins on `_ Local components` in the AI assistant file.
3. On the new page, build the flow in labelled sections:
   - 1 Landing
   - 2 Create
   - 3 Builder canvas: Model → Domain & Experience → Tools → Skills → Guardrails → Context
   - 4 Pickers & modals
   - 5 Publish lifecycle
   - 6 Chat

   Use 1440×820 frames, arrows/labels between steps, and DS instances only.
4. Implement the same flow in the artifact (`prototype/`), build, test with Playwright, publish to the same URL.
5. Tell the user to publish the DS library, then swap the stand-ins.

---

## Progress log — session 2 (1 Dec 2026)

### Artifact (done, published v58 to the same URL)
- `prototype/lx/assistants-page.html` + `prototype/lx/assistants.js` implement the whole flow (landing, new modal, builder canvas + node panels + pickers, publish lifecycle, chat). Test: `node tests/t-assistants.js [light|dark] <outDir>` (all checks pass, both themes).
- Landing cards reuse the Agents card CSS (`agl-*`, injected by build4.py from `lx/agents-page.html`), so spacing/metrics match the Agents page (430×130 cards, 12px grid gap).
- Card + chat-hero icons = DS builder assistant icons (`Illustration/AI assistant`, PNG exports in `prototype/assets/asst-*.png`); hub orb = new round variant (`assets/assistant-orb-blue-violet.png`).
- dstreat.py fix: CSS comments are shielded before declaration parsing (a comment containing "colour: white" had turned `--white` into a self-reference on every page).
- Old tests `t-agent.js` etc. fail on the pre-fix build too (stale selectors), not regressions.

### DS library (HimR0mebP9NQmNK0LQ9MQC) — added/changed, NOT yet published
| Component | Node id | Page |
|---|---|---|
| Assistant builder/Config node (Kind×State, 18) | 4090:507 | ↳ Assistant builder (4090:2) |
| Assistant builder/Hub node | 4092:207 | ↳ Assistant builder |
| Assistant builder/Connector (Shape×State, 6) | 4092:227 | ↳ Assistant builder |
| Assistant builder/Panel header | 4109:424 | ↳ Assistant builder |
| Assistant builder/Resource option (4) | 4109:496 | ↳ Assistant builder |
| Input/Rich text field (4 states) | 4110:457 | ↳ Assistant builder |
| Illustration/AI assistant · Round (6 colours × S/M/L) | 4097:319 (L Blue violet 4097:127) | ↳ Iconography |
| Icons Underline / List bullets / List numbers | 4094:106 / 4094:114 / 4094:121 | ↳ Iconography |
| Card/Assistant — now Agent-card anatomy + Status (Live/Deploying/Offline/Draft) × State | 3903:561 | ↳ Cards |
| Shell/Nav bar · Assistant — now a set, Stage=Draft/Ready/Publishing/Live/Offline | 4107:2681 | ↳ Platform shell |
| Chat/Welcome hero | 4112:927 | ↳ Assistant & chat |
| Chat/User message | 4112:942 | ↳ Assistant & chat |
| Chat/Answer (Reasoning Collapsed/Expanded) | 4112:1066 | ↳ Assistant & chat |
| Chat/Assistant configuration panel | 4112:1067 | ↳ Assistant & chat |

Existing DS pieces to reuse for pickers: Modal 6ffe9632…, Picker card/Guardrail add1cd6b…, Picker card/LLM f4003ebd…, Card/Model 3e727d48…, Dropdown/Combobox 0edeb79e…, Dropdown/Combobox field 5e6b8923…, Dropdown/Menu 3495ca77…, Dropdown/Option (local 3879:878), Menu/Filter panel 9f75e8e5…, Sidebar nav item 0a3f8c76…, Table/Row ca3f77d3…, Menu/Action menu 7ccf44d5…, Card/Context bundle f4669e62….

### Flow page (done) — AI assistant file, page "Assistants — Flow (DS)" (10009:38678)
Built only from published library instances (light mode set explicitly on each screen), six numbered sections of 1440×820 frames with step labels, notes and arrows:
1 Landing (10011:39732): 1.1 No assistants yet · 1.2 Latest assistants (Deploying/Offline tooltips, Draft)
2 Create (10011:43937): 2.1 New assistant · 2.2 Human responses on (timeout)
3 Builder canvas (10014:43193): 3.1 Model · 3.2 Domain & Experience · 3.3 Tools · 3.4 Skills · 3.5 Guardrails · 3.6 Context · 3.7 Ready to publish
4 Pickers & modals (10017:45768): 4.1 Model hub · 4.2 All tools · 4.3 All guardrails · 4.4 New guardrail step 2 · 4.5 New context bundle
5 Publish lifecycle (10019:48305): 5.1 Publishing · 5.2 Live + ⋯ menu · 5.3 Offline
6 Chat (10019:49634): 6.1 Where should we begin? (+ Assistant configuration) · 6.2 Answer with reasoning
No local stand-ins were needed (the library was published first).

### Open items
- Card/Assistant: the status variants' Name/Version/Description text-property bindings were fixed in the library after the publish (and descriptions now truncate to one line). Republish the library; the flow page currently overrides those texts directly.
- Canvas dot grid is not drawn (plain Backgrounds/Canvas/builder) — the source uses thousands of ellipses per screen.
