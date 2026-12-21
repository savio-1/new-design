# UI Capture: Edge / Chrome extension

Captures the UI of any page you can open in your browser (including internal platforms behind
VPN/SSO, such as Cogentiq) as **self-contained HTML files** that open offline and can be redesigned
in this repo.

Everything runs inside your own browser using your existing login. The extension sends nothing anywhere: it only
re-fetches the page's own CSS, fonts and images so they can be embedded in the file.

## Install in Microsoft Edge

1. Get this folder onto your machine (clone the repo, or download it as a ZIP and unzip).
2. Open `edge://extensions` in Edge.
3. Turn on **Developer mode** (toggle in the left sidebar, or bottom left).
4. Click **Load unpacked** and select the `ui-capture-extension` folder (the one containing `manifest.json`).
5. Click the puzzle-piece icon in the toolbar and pin **UI Capture** so it's always visible.

The same steps work in Chrome via `chrome://extensions`.

## Use

Open the platform, log in as usual, go to the screen you want, then click the **UI Capture** icon.

| Button | What you get |
|---|---|
| **Pick a module** (`Alt+Shift+P`) | Hover to highlight, click to select. `↑`/`↓` (or the toolbar buttons) move to the parent/child element. Then **Download HTML** or **Copy HTML**. |
| **Capture whole page** | The full screen as one `.html` file. |
| **Export design tokens** | `.json` with the colors (and where they're used), font families, type scale, text styles, radii, shadows, spacing values and all CSS custom properties. |
| **Screenshot visible area** | `.png` of what's on screen. |

Files go to your Downloads folder, named like `cogentiqplatform-dev_projects_module-div-card_20261221-143005.html`.

### Editable vs pixel-exact (module capture)

- **Editable** (default, best for redesign): the module's real markup, class names and the platform's
  own CSS, with rules that can't apply to the module removed. Ancestor wrappers (`.app > .main > …`)
  are kept as empty shells so the platform's selectors still match. `:root` variables, `@font-face`,
  `@media` and `:hover` rules survive.
- **Pixel-exact**: every element's computed style is frozen into a generated class (`.uic-12{…}`).
  It renders exactly as it looked, but it's not the platform's real CSS. Use it when the editable
  version doesn't look right because the module depended on surrounding layout.

### What the capture handles

- Stylesheets from other domains/CDNs (re-fetched by the extension, so CORS doesn't block them)
- CSS-in-JS (styled-components, emotion, MUI): rules injected at runtime are read from the CSSOM
- Images, CSS backgrounds, fonts and favicons embedded as `data:` URLs (toggle in **Options**)
- Responsive images (the image actually displayed is kept), `<canvas>` charts (saved as images)
- SVG icon sprites, gradients and filters referenced from elsewhere on the page or from external sprite files
- Web components / shadow DOM (declarative shadow roots)
- Form state: typed text, checkboxes, selected options

### What it removes

- All `<script>`s and `on*` event handlers: the file is a static snapshot.
- **Password fields and hidden inputs** (often CSRF/session tokens) are blanked.

**Visible data is kept.** Whatever is on screen (names, numbers, client data) ends up in the
file. Prefer test/dev data, or scrub the file before sharing it outside the team.

### Limits

- Interactive states (hover menus, open dropdowns) are captured only if they're open on screen at capture time.
  Open the dropdown or modal first, then use `Alt+Shift+P` to pick it.
- `<iframe>` content (embedded dashboards) is not inlined. The iframe keeps its live URL.
- WebGL canvases may come out blank.
- Browser pages (`edge://…`) and the add-on store can't be captured. This is a browser restriction.

## Getting captures into this repo for UI/UX work

1. Capture the modules or screens you want to rework (plus **Export design tokens** once).
2. Put the files in this repo, e.g. `captures/cogentiq/`, and commit and push. You can also attach them in a Claude chat.
3. Ask Claude to redesign from them. The editable captures carry the real class names, so proposed
   changes map back onto the platform's components and CSS.

For changes you'll actually ship, the platform's frontend source repository is still the best input. Captures are
best for exploring and presenting redesigns.

## Files

```
manifest.json        Manifest V3 (Edge/Chrome)
background.js        service worker: cross-origin asset fetches, keyboard shortcut
popup.html/.css/.js  toolbar popup and options
content/capture.js   injected on demand: serializer, CSS collection and pruning, picker, tokens
icons/               toolbar icons
```

Permissions: `activeTab` and `scripting` (inject into the current tab when you click), `downloads` (screenshot),
`storage` (remember options), and host access (`<all_urls>`), so the platform's CSS, fonts and images can be fetched
from CDNs that don't send CORS headers. The content script is injected only when you click a button or press the shortcut.
