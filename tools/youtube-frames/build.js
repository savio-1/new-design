// Embeds bookmarklet.js into install.html as a javascript: URL. Usage: node build.js
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const src = read('bookmarklet.js').replace(/^\s+/gm, '').trim().replace(/;$/, '');
const url = 'javascript:' + encodeURIComponent('void ' + src.slice(src.indexOf('(() =>'))).replace(/'/g, '%27');
fs.writeFileSync(path.join(__dirname, 'install.html'), read('install.template.html').replaceAll('__BOOKMARKLET__', () => url));
console.log('install.html written, favourite is ' + url.length + ' characters');
