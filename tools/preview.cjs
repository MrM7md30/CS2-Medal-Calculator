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
const css = read('style.css').replaceAll(/assets\/[\w-]+\.(ttf|woff2)/g,
  (file, format) => dataURL(file, 'font/' + format));
html = html.replace('<link rel="stylesheet" href="style.css">', () => '<style>' + css + '</style>')
  .replaceAll(/(?<=")assets\/[\w-]+\.jpg/g, file => dataURL(file, 'image/jpeg'))
  .replaceAll(/assets\/[\w-]+\.png/g, file => dataURL(file, 'image/png'));
html = html.replace('href="assets/lvl-cs2.svg"', () => 'href="'+dataURL('assets/lvl-cs2.svg','image/svg+xml')+'"');
const seasons = require('../season');
const medals = Object.fromEntries(seasons.years.map(year => [year,
  seasons.select(String(year),year).images.map(asset=>asset && dataURL(asset,'image/png'))
]));
const scripts = [];
html = html.replaceAll(/<script defer src="([^"]+)"><\/script>/g, (_, file) => {
  scripts.push('<script>' + read(file).replace('const medalImages = globalThis.GuidedMedals = MedalSeason.active.images;', () => 'const medalImages = globalThis.GuidedMedals = '+JSON.stringify(medals)+'[MedalSeason.active.year];') + '</script>');
  return '';
});
const current=JSON.stringify(JSON.parse(read('mission.json'))).replaceAll('<','\\u003c');
const seed='<script>globalThis.MedalMissionPreview='+current+';</script>';
const licenses = ['Plex', 'Kufi', 'BarlowCondensed', 'NotoSansArabic'].map(font =>
  '<script type="text/plain" data-license="' + font + '">' + read('assets/' + font + '-OFL.txt') + '</script>');
html = html.replace('</body>', () => [...licenses, seed, ...scripts, '</body>'].join('\n'));
if (scripts.length !== 10 || /(?:href|src)="assets\/|url\(["']?assets\/|thmanyah/i.test(html)) throw new Error('Incomplete offline build');

const {createHash}=require('node:crypto');
// Sandbox this file preview from other copies opened in the same browser.
html=html.replaceAll("cs2.plan.","review.cs2.plan.").replaceAll("medal.2026.","review.medal.2026.");
const hashes=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>
  "'sha256-"+createHash('sha256').update(m[1].replace(/\r\n?/g,'\n')).digest('base64')+"'");
const policy="default-src 'none'; script-src "+hashes.join(" ")+"; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'";
html=html.replace('<meta charset="utf-8">','<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+policy+'">');
fs.writeFileSync(path.join(root,'LVL-CS2-preview.html'), html, 'utf8');
console.log('LVL-CS2-preview.html', Buffer.byteLength(html), 'bytes');
