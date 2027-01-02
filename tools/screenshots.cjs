// Takes the README pictures (docs/images) and the link previews (share.jpg) from the pages themselves.
//   node tools/screenshots.cjs             all of them, or only those whose name holds a word: node tools/screenshots.cjs xp/
// Needs Playwright (playwright or playwright-core). With playwright-core, CHROME=/path/to/chrome-or-edge picks the browser.
// The page is served from this folder, with the clock fixed, so the same code gives the same pictures.
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
let pw;
try { pw = require('playwright'); } catch { pw = require('playwright-core'); }

const root = path.join(__dirname, '..');
const NOW = '2027-01-02T20:00';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

// The table of the modes as one picture: closer together than on the page, and only what can be read in a chat.
const TABLE = '.pay .tabs, .pay .tools, .pay .intro-pay p, .pay .rate-ask, .pay .method { display: none; } .pay .top { height: 52px; } .pay .intro-pay { display: block; padding-top: 20px; } .intro-pay h1 { font-size: 46px; } .pay .rate { padding-top: 12px; } .pay .pays { padding-top: 6px; } .pays thead th { height: 34px; } .pays tbody :is(th, td) { height: 45px; padding-block: 2px; }';
const SHOTS = [
  // file, language, hash, width, height, scale, what to keep (a selector, or the whole view), the page's folder, styles of the picture alone
  ['docs/images/medals.jpg', 'en', '', 1440, 900, 2],
  ['medals/share.jpg', 'en', '', 1200, 630, 1],
  ['docs/images/overview.jpg', 'en', '', 1440, 900, 2, '', 'calculator/'],
  ['docs/images/arabic.jpg', 'ar', '', 1440, 900, 2, '', 'calculator/'],
  ['docs/images/modes.jpg', 'en', '', 1440, 1120, 2, '.dock.modes', 'calculator/'],                                   // high enough for the whole column, or the header lies over it
  ['docs/images/weekly.jpg', 'en', '#tracker', 1440, 900, 2, '', 'calculator/'],
  ['docs/images/card.jpg', 'en', '#profile', 1440, 900, 2, '', 'calculator/'],
  ['docs/images/mobile.jpg', 'en', '', 390, 844, 3, '', 'calculator/'],
  ['assets/share.jpg', 'en', '', 1200, 630, 1, '', 'calculator/', '#cupTop, #turn { display: none !important; }'],                    // in a chat nobody can press them, and the edge cuts one of them off
  ['xp/share.jpg', 'en', '', 1200, 630, 1, '', 'xp/', TABLE]
];

(async () => {
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await pw.chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  try {
    for (const [file, lang, hash, width, height, scale, only, folder = '', style = ''] of SHOTS.filter(([file]) => file.includes(process.argv[2] || ''))) {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, locale: 'en-US', reducedMotion: 'reduce' });
      // No questions or cookie card in the pictures: the visitor has already answered both.
      await context.addInitScript(() => { localStorage.setItem('lvl.panorama.consent', '"min"'); localStorage.setItem('lvl.panorama.welcome', '1'); });
      const page = await context.newPage();
      await page.goto(base + folder + '?lang=' + lang + '&now=' + NOW + hash, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready); if (style) await page.addStyleTag({ content: style });
      await page.waitForTimeout(1500);
      const target = only ? page.locator(only).first() : page;
      await target.screenshot({ path: path.join(root, file), type: 'jpeg', quality: 84 });
      console.log(file, fs.statSync(path.join(root, file)).size >> 10, 'KB');
      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
