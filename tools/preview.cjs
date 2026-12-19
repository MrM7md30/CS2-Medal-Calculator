// Build an offline copy for a design review. The GitHub Pages site uses index.html directly.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const seasons = require('../season');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const dataURL = (file, type) => 'data:' + type + ';base64,' +
  fs.readFileSync(path.join(root, file)).toString('base64');

function offlineSeason(source) {
  // Both art.js and the share card must see the same image for the chosen year.
  const medals = Object.fromEntries(seasons.years.map(year => [year,
    seasons.select(String(year), year).images.map(asset => asset && dataURL(asset, 'image/png'))
  ]));
  const result = source.replace(/images:\[null,[^\n]*\]/, () => 'images:' + JSON.stringify(medals) + '[year]');
  if (result === source) throw new Error('Cannot embed seasonal medal images');
  return result;
}

function buildPreview() {
  // The hosted policy allows only external scripts. This standalone copy embeds them.
  let html = read('index.html')
    .replace(/<meta http-equiv="Content-Security-Policy"[^>]+>\s*/, '')
    .replace(/<script defer src="analytics\.js[^"]*"><\/script>\s*/, '')
    .replaceAll(/<link rel="preload"[^>]+>\s*/g, '')
    .replace(/<link rel="stylesheet" href="([\w-]+\.css)\?v=[\d.]+">/, (_, file) => {
      const css = read(file).replaceAll(/assets\/[\w-]+\.(ttf|woff2)/g,
        (font, format) => dataURL(font, 'font/' + format));
      return '<style>' + css + '</style>';
    })
    .replaceAll(/(?<=")assets\/[\w-]+\.jpg/g, file => dataURL(file, 'image/jpeg'))
    .replaceAll(/(?<=")assets\/[\w-]+\.png/g, file => dataURL(file, 'image/png'));
  const scripts = [];
  html = html.replaceAll(/<script defer src="([\w-]+\.js)\?v=[\d.]+"><\/script>/g, (_, file) => {
    const source = read(file);
    scripts.push('<script>' + (file === 'season.js' ? offlineSeason(source) : source) + '</script>');
    return '';
  });
  const licenses = ['Plex', 'Kufi', 'BarlowCondensed', 'NotoSansArabic'].map(font =>
    '<script type="text/plain" data-license="' + font + '">' + read('assets/' + font + '-OFL.txt') + '</script>');
  html = html.replace('</body>', () => [...licenses, ...scripts, '</body>'].join('\n'));
  if (scripts.length !== 10 || /rel="stylesheet"|<script [^>]*src=|(?:href|src)="assets\/|url\(["']?assets\/|thmanyah/i.test(html)) {
    throw new Error('Incomplete offline build');
  }

  // Isolate review saves and calculate the policy hashes after all substitutions.
  html = html.replaceAll('cs2.plan.', 'review.cs2.plan.').replaceAll('medal.2026.', 'review.medal.2026.');
  const hashes = scriptsFrom(html).map(source =>
    "'sha256-" + createHash('sha256').update(source.replace(/\r\n?/g, '\n')).digest('base64') + "'");
  const policy = "default-src 'none'; script-src " + hashes.join(' ') +
    "; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'";
  return html.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' + policy + '">');
}

function scriptsFrom(html) {
  return Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g), match => match[1]);
}

module.exports = {buildPreview};
if (require.main === module) {
  const html = buildPreview();
  fs.writeFileSync(path.join(root,'LVL-CS2-preview.html'), html, 'utf8');
  console.log('LVL-CS2-preview.html', Buffer.byteLength(html), 'bytes');
}
