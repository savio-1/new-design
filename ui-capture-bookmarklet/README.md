# UI Capture: no-install version

The UI Capture extension's code, packaged so it runs **without installing an extension**. Use this
when Edge won't let you load unpacked extensions (developer mode blocked, or file pickers disabled by policy).

Open **`install.html`** in Edge (download it, then double-click it) and follow one of the options:

- **Option A: favorites-bar button (bookmarklet).** Drag the button onto the favorites bar, then click it on any page.
- **Option B: DevTools console.** Copy the code, press F12 on the platform, paste it into the Console and press Enter.
  You can save it as a Snippet to reuse.

A small menu appears with **Pick a module** (P), **Capture whole page** (W), **Export design tokens** (T) and
**Explore whole module** (E). The first three work the same as in the extension.

## Explore whole module (auto-explorer)

Go to the module's main page (for example Governance), press **E**, check the scope URL and press **Start exploring**.
It explores every page under that URL by itself:

- Clicks tabs, accordions, filters, toolbar buttons, row "⋮" menus (and their safe items), table rows, cards, pagination and links.
- Captures each new screen it finds: pages, dialogs, drawers, menus and tab panels. Dialogs and menus are also saved on their own.
- Explores tabs inside dialogs, then closes the dialog (Esc, the close button, Cancel, or the backdrop).
- Repeated items are sampled, not exhausted: by default it opens 2 rows per table and 2 detail pages per page type
  (`/policies/:id`). The top bar and sidebar are explored once for the whole run.
- Leaves your tab where it started and downloads **one ZIP**:
  - `index.html`: every captured state grouped by page type, with how it was reached ("Policies › ⋮ › Edit")
  - `NNN_<page>__<action>__<kind>.html`: the captures, with links between captured pages rewritten so the export can be clicked through offline
  - `assets/`: shared CSS, images and fonts (stored once, not per page)
  - `manifest.json` (machine-readable list) and `design-tokens.json`

**Safety.** It is designed to look, not to change anything:
1. It never clicks controls whose label, id or class suggests a change, such as Delete, Remove, Approve, Reject, Submit, Save,
   Publish, Send, Run, Export, Download or Sign out. It also skips buttons that would submit a form and icon-only trash buttons.
   The list is editable in the panel.
2. **Read-only mode** (on by default) blocks PUT/PATCH/DELETE requests and POST requests other than search/query-style ones
   (the URL pattern is editable) and GraphQL queries. GraphQL mutations are always blocked.
3. `confirm()` pop-ups are answered **No**, `alert()`/`prompt()` are suppressed, new windows are not opened,
   and links that would reload the whole page are recorded instead of followed.

Everything that was skipped, blocked or not followed is listed at the bottom of `index.html`. Even so, **run it on a dev
environment or test data**, and don't use the tab while it runs (switching to another tab is fine).

Tips:
- If lists come up empty because the platform loads data with POST, look at "Blocked requests" in the index and add
  the endpoint's word to the "POST requests allowed" pattern.
- Use **Pause** or **Stop & download** at any time; a stopped run still downloads what it captured.
- The default limit is 150 states. Raise it for a big module.

Differences from the extension:
- There's no screenshot button. Use Edge's built-in `Ctrl+Shift+S`.
- Without the extension's permissions, files the page itself can't read (CSS/fonts/images on another domain
  without CORS headers) are linked instead of embedded. The capture still looks right while you're on the
  network, but those parts won't load offline.

## Rebuilding

`install.html` and `ui-capture-console.js` are generated from `launcher.js` plus
`../ui-capture-extension/content/capture.js`. After changing either, run:

```
npm i terser   # once, optional: without it the output is just larger
node build.js
```
