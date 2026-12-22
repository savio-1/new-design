# UI Capture: no-install version

The UI Capture extension's code, packaged so it runs **without installing an extension**. Use this
when Edge won't let you load unpacked extensions (developer mode blocked, or file pickers disabled by policy).

Open **`install.html`** in Edge (download it, then double-click it) and follow one of the options:

- **Option A: favorites-bar button (bookmarklet).** Drag the button onto the favorites bar, then click it on any page.
- **Option B: DevTools console.** Copy the code, press F12 on the platform, paste it into the Console and press Enter.
  You can save it as a Snippet to reuse.

A small menu appears with **Pick a module** (P), **Capture whole page** (W) and **Export design tokens** (T).
These work the same as in the extension.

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
