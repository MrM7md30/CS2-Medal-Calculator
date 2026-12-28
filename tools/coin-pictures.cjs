// Draws the still pictures of the Premier medal (assets/premier) with the painter of the 3D one, face-on and at rest:
//   node tools/coin-pictures.cjs
// They stand there until the 3D is ready, and for visitors without WebGL2. Run it after a change to the look of medals/coin.js or a
// new season, and raise the "r" in premier.js, or browsers go on showing the ones they kept.
// Needs Playwright (playwright or playwright-core). With playwright-core, CHROME=/path/to/chrome-or-edge picks the browser.
'use strict';
const fs = require('node:fs'), path = require('node:path');
let pw;
try { pw = require('playwright'); } catch { pw = require('playwright-core'); }
const { SEASON, COLORS, BARS } = require('../engine/premier');
const root = path.join(__dirname, '..'), WIDE = 460, HIGH = 384;

(async () => {
  const browser = await pw.chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] });
  try {
    const page = await browser.newPage(); page.on('pageerror', e => { throw e; });
    await page.addScriptTag({ content: fs.readFileSync(path.join(root, 'medals/coin.js'), 'utf8') });
    const pictures = await page.evaluate(async ({ COLORS, BARS, WIDE, HIGH }) => {
      // Drawn four times as large and halved twice, which keeps the thin edges clean.
      const [big, half, small] = [4, 2, 1].map(k => Object.assign(document.createElement('canvas'), { width: WIDE * k, height: HIGH * k })), out = {}, coin = await globalThis.LvlCoin.painter({ still: true })(big);
      const shrink = (from, to) => { const g = to.getContext('2d'); g.imageSmoothingQuality = 'high'; g.clearRect(0, 0, to.width, to.height); g.drawImage(from, 0, 0, to.width, to.height); };
      // "0" has no bar yet; the others are the colour, counted from 1, and the number of bars.
      for (const [name, tier, bars] of [['0', 0, 0], ...COLORS.flatMap((_, t) => Array.from({ length: BARS }, (_, i) => ['' + (t + 1) + (i + 1), t, i + 1]))]) {
        const piece = coin.strike({ color: COLORS[tier], gold: tier === COLORS.length - 1, bars, part: 0 });
        for (let i = 0; i < 2; i++) coin.paint(piece, { yaw: 0, pitch: 0, roll: 0, lift: 0, hover: [0, 0], sweep: -.4, pulse: 0, glow: 0 });
        shrink(big, half); shrink(half, small); out[name] = small.toDataURL('image/webp', .8).split(',')[1];
      }
      return out;
    }, { COLORS, BARS, WIDE, HIGH });
    let size = 0;
    for (const [name, data] of Object.entries(pictures)) { const file = Buffer.from(data, 'base64'); size += file.length; fs.writeFileSync(path.join(root, 'assets/premier/season-' + SEASON.number + '-' + name + '.webp'), file); }
    console.log(Object.keys(pictures).length + ' pictures, ' + (size / 1024).toFixed(0) + ' KB');
  } finally { await browser.close(); }
})();
