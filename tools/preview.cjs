// Packs the calculator into one file that opens with a double click, for a review away from the web:
//   node tools/preview.cjs  →  LVL-CS2-preview.html (git leaves it out)
// The site itself is served as it is. The copy drops the security policy, which allows no inline script,
// and analytics, which only runs on lvlcs2.com.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const at = p => path.join(root, p), text = p => fs.readFileSync(at(p), 'utf8').replace(/\r\n/g, '\n');   // a Windows checkout has CRLF lines
const TYPES = { '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.png': 'image/png' };
const banner = name => '/* ' + '='.repeat(24) + ' ' + name + ' ' + '='.repeat(24) + ' */\n';
const uri = p => 'data:' + TYPES[path.extname(p)] + ';base64,' + fs.readFileSync(at(p)).toString('base64');
const medals = ['assets/', 'assets/premier/'].flatMap(dir => fs.readdirSync(at(dir)).filter(f => f.endsWith('.webp') && f !== 'season-5.webp').map(f => dir + f));      // the metal of the 3D coin is of no use without its shape

const css = text('style.css').replace(/url\((assets\/[^)]+)\)/g, (_, p) => 'url(' + uri(p) + ')');
let html = text('calculator/index.html').replace(/\?v=[\d.]+(?=")/g, '')
  .replace(/href="\/((?:privacy|terms)\/)?"/g, (_, p) => 'href="https://lvlcs2.com/' + (p || '') + '"')          // the other pages are not in the copy
  .replace(/(src|href|srcset)="\/(?=\w)/g, '$1="')
  .replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n/, '')
  .replace(/<!-- Scripts come [^>]*-->\n/, '')
  .replace(/<link rel="preload"[^>]*>\n/g, '')
  .replace(/<source type="image\/avif"[^>]*>/g, '')                          // the copy carries the WebP pictures only
  .replace('<script defer src="analytics.js"></script>\n', '');
html = html.replace('<link rel="stylesheet" href="style.css">', () => '<style>\n' + banner('CSS · style.css') + css + '</style>');
// Each page script sits on a line of its own; that line takes the file itself. A script inside the page cannot wait
// for the page as the deferred files do, so those go to its end, in their order.
const art = '<script>\n' + banner('MEDAL ART · assets/*.webp, inlined') + 'globalThis.LVL_ASSETS = ' + JSON.stringify(Object.fromEntries(medals.map(p => [p, uri(p)]))) + ';</script>';
const inline = p => {
  const js = text(p);
  if (/<\/script/i.test(js)) throw new Error(p + ' contains a closing script tag');
  return '<script>\n' + banner('JS · ' + p) + js + '</script>';
};
const late = [art];
html = html.replace(/^<script( defer)?[^>]* src="([^"]+)"><\/script>\n/gm, (_, defer, p) => { if (!defer) return inline(p) + '\n'; late.push(inline(p)); return ''; });
html = html.replace(/<\/body>(?![^]*<\/body>)/, () => late.join('\n') + '\n</body>');
html = html.replace(/(src|href)="(assets\/[^"]+)"/g, (_, a, p) => a + '="' + uri(p) + '"');
const left = html.match(/(?:src|href)="(?:\/|(?:assets|engine|medals)\/)[^"]*"|(?:src|href)="[\w-]+\.(?:js|css)"|url\(assets[^)]*\)|Content-Security-Policy/g);
if (left) throw new Error('Not inlined: ' + left.join(', '));
const out = at('LVL-CS2-preview.html');
fs.writeFileSync(out, html);
console.log(path.basename(out), (html.length / 1048576).toFixed(2) + ' MB');
