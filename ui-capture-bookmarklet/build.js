// Builds the no-install versions from the extension's capture code.
//   node build.js            (minifies with terser when it can be found)
// Outputs: ui-capture-console.js (paste into DevTools) and install.html (bookmarklet).
const fs = require('fs');
const path = require('path');

const here = __dirname;
const capture = fs.readFileSync(path.join(here, '../ui-capture-extension/content/capture.js'), 'utf8');
const crawler = fs.readFileSync(path.join(here, 'crawler.js'), 'utf8');
const launcher = fs.readFileSync(path.join(here, 'launcher.js'), 'utf8');
const marker = '/*__CAPTURE__*/';
if (!launcher.includes(marker)) throw new Error('marker missing in launcher.js');
const full = launcher.replace(marker, () => `${capture}\n${crawler}`);

(async () => {
  let min = full;
  try {
    const terser = require(process.env.TERSER || 'terser');
    min = (await terser.minify(full, { compress: { passes: 2 }, mangle: true, format: { comments: false } })).code;
  } catch (e) {
    console.warn('terser not found: bookmarklet is not minified (' + e.message + ')');
  }
  const bookmarklet = 'javascript:' + encodeURIComponent(min);
  fs.writeFileSync(path.join(here, 'ui-capture-console.js'),
    '// UI Capture: paste this whole file into the DevTools Console (F12) on the page to capture, then press Enter.\n' + min + '\n');

  const tpl = fs.readFileSync(path.join(here, 'install.template.html'), 'utf8');
  const escAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const html = tpl
    .replace('__BOOKMARKLET_HREF__', () => escAttr(bookmarklet))
    .replace('__CONSOLE_CODE_JSON__', () => JSON.stringify(min).replace(/</g, '\\u003c'))
    .replace('__BOOKMARKLET_JSON__', () => JSON.stringify(bookmarklet).replace(/</g, '\\u003c'));
  fs.writeFileSync(path.join(here, 'install.html'), html);
  console.log(`console snippet: ${(min.length / 1024).toFixed(1)} KB · bookmarklet: ${(bookmarklet.length / 1024).toFixed(1)} KB`);
})();
