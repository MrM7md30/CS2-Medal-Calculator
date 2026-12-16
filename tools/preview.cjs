// Build an offline copy for a design review. The GitHub Pages site uses index.html directly.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const dataURL = (file, type) => 'data:' + type + ';base64,' +
  fs.readFileSync(path.join(root, file)).toString('base64');

// The hosted policy allows only external scripts. This standalone copy embeds them.
let html = read('index.html').replace(/  <meta http-equiv="Content-Security-Policy"[^>]+>\s*/, '')
  .replace(/\?v=[\d.]+(?=")/g,'').replaceAll(/<link rel="preload"[^>]+>\s*/g, '');
const css = read('style.css').replaceAll(/assets\/[\w-]+\.ttf/g, file => dataURL(file, 'font/ttf'));
html = html.replace('<link rel="stylesheet" href="style.css">', () => '<style>' + css + '</style>')
  .replaceAll(/assets\/[\w-]+\.jpg/g, file => dataURL(file, 'image/jpeg'))
  .replaceAll(/assets\/[\w-]+\.png/g, file => dataURL(file, 'image/png'));
const scripts = [];
html = html.replaceAll(/<script defer src="([^"]+)"><\/script>/g, (_, file) => {
  scripts.push('<script>' + read(file).replaceAll(/assets\/[\w-]+\.png/g, asset => dataURL(asset, 'image/png')) + '</script>');
  return '';
});
const licenses = ['Plex', 'Kufi', 'BarlowCondensed'].map(font =>
  '<script type="text/plain" data-license="' + font + '">' + read('assets/' + font + '-OFL.txt') + '</script>');
html = html.replace('</body>', () => [...licenses, ...scripts, '</body>'].join('\n'));
if (scripts.length !== 7 || /(?:href|src)="assets\/|url\(["']?assets\/|thmanyah/i.test(html)) throw new Error('Incomplete offline build');
fs.writeFileSync(path.join(root,'CS2-2026-v11.html'), html, 'utf8');
console.log('CS2-2026-v11.html', Buffer.byteLength(html), 'bytes');
