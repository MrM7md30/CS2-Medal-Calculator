// Redraws the game's 512 × 384 medal art at three times the size for the 3D stage on large screens:
//   node panorama/tools/sharpen-medals.cjs <folder with medal-2026-1.png or medal-2027-1.png …> [output folder]
// No detail is invented: shrunk again, the result differs from the original by about 1 level in 255.
// Between the original's pixels, edges stay narrow and are smoothed only along their own direction,
// where plain enlarging would blur them.
// Needs ffmpeg for reading PNG and writing WebP.
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
// ALONG smooths an edge lengthwise, ACROSS narrows it. PULL returns towards the original, except for misses
// under NOISE, which would come back as stripes; the last rounds only smooth.
const ROUNDS = 8, LAST = 4, ALONG = .3, ACROSS = .1, PULL = .35, NOISE = .025;
const K = 3, W = 512, H = 384, BW = W * K, BH = H * K, N = BW * BH;
const ff = (args, input) => execFileSync('ffmpeg', ['-v', 'error', ...args], { input, maxBuffer: 1 << 28 });

const lanczos = x => { x = Math.abs(x); if (x < 1e-6) return 1; if (x >= 3) return 0; const p = Math.PI * x; return 3 * Math.sin(p) * Math.sin(p / 3) / (p * p); };
// Six source pixels and their weights for each of the K positions inside a pixel.
const TAPS = Array.from({ length: K }, (_, i) => { const at = (i + .5) / K - .5, w = []; for (let k = -2; k <= 3; k++) w.push(lanczos(at - k)); const s = w.reduce((a, b) => a + b); return w.map(v => v / s); });
const clamp = (v, hi) => v < 0 ? 0 : v > hi ? hi : v;
function enlarge(src) {
  const mid = new Float32Array(BW * H), out = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < BW; x++) { const c = Math.floor(x / K), t = TAPS[x % K]; let v = 0; for (let k = 0; k < 6; k++) v += t[k] * src[y * W + clamp(c + k - 2, W - 1)]; mid[y * BW + x] = v; }
  for (let y = 0; y < BH; y++) { const c = Math.floor(y / K), t = TAPS[y % K]; for (let k = 0; k < 6; k++) { const row = clamp(c + k - 2, H - 1) * BW, f = t[k]; for (let x = 0; x < BW; x++) out[y * BW + x] += f * mid[row + x]; } }
  return out;
}
function shrink(src) {
  const out = new Float32Array(W * H);
  for (let y = 0; y < BH; y++) { const row = Math.floor(y / K) * W; for (let x = 0; x < BW; x++) out[row + Math.floor(x / K)] += src[y * BW + x] / (K * K); }
  return out;
}
function soften(a, radius) {
  const b = new Float32Array(N), w = radius * 2 + 1;
  for (let y = 0; y < BH; y++) { const r = y * BW; let s = 0; for (let x = -radius; x <= radius; x++) s += a[r + clamp(x, BW - 1)]; for (let x = 0; x < BW; x++) { b[r + x] = s / w; s += a[r + clamp(x + radius + 1, BW - 1)] - a[r + clamp(x - radius, BW - 1)]; } }
  for (let x = 0; x < BW; x++) { let s = 0; for (let y = -radius; y <= radius; y++) s += b[clamp(y, BH - 1) * BW + x]; for (let y = 0; y < BH; y++) { a[y * BW + x] = s / w; s += b[clamp(y + radius + 1, BH - 1) * BW + x] - b[clamp(y - radius, BH - 1) * BW + x]; } }
  return a;
}
// The direction every edge runs in, shared by all channels so colours never drift apart.
function directions(big) {
  const l = new Float32Array(N), xx = new Float32Array(N), xy = new Float32Array(N), yy = new Float32Array(N), tx = new Float32Array(N), ty = new Float32Array(N), run = new Float32Array(N);
  for (let i = 0; i < N; i++) l[i] = big[0][i] * .3 + big[1][i] * .59 + big[2][i] * .11 + big[3][i] * .5;
  for (let y = 1; y < BH - 1; y++) for (let x = 1; x < BW - 1; x++) { const i = y * BW + x, gx = (l[i + 1] - l[i - 1]) / 2, gy = (l[i + BW] - l[i - BW]) / 2; xx[i] = gx * gx; xy[i] = gx * gy; yy[i] = gy * gy; }
  for (const m of [xx, xy, yy]) soften(soften(m, 1), 1);
  for (let i = 0; i < N; i++) {
    const d = xx[i] - yy[i], root = Math.sqrt(d * d + 4 * xy[i] * xy[i]), sum = xx[i] + yy[i], a = .5 * Math.atan2(2 * xy[i], d) + Math.PI / 2;
    tx[i] = Math.cos(a); ty[i] = Math.sin(a); run[i] = sum > 1e-7 ? (root / (sum + 1.5e-4)) ** 2 : 0;
  }
  return { tx, ty, run };
}
function settle(a, { tx, ty, run }, along, across) {
  const out = Float32Array.from(a);
  for (let y = 1; y < BH - 1; y++) for (let x = 1; x < BW - 1; x++) {
    const i = y * BW + x, c = run[i]; if (c < .02) continue;
    const u = tx[i], v = ty[i], hxx = a[i + 1] - 2 * a[i] + a[i - 1], hyy = a[i + BW] - 2 * a[i] + a[i - BW], hxy = (a[i + BW + 1] - a[i + BW - 1] - a[i - BW + 1] + a[i - BW - 1]) / 4;
    const t = u * u * hxx + 2 * u * v * hxy + v * v * hyy, n = v * v * hxx - 2 * u * v * hxy + u * u * hyy;
    const gx = (a[i + 1] - a[i - 1]) / 2, gy = (a[i + BW] - a[i - BW]) / 2;
    out[i] += c * (along * t - across * Math.tanh(n * 40) * Math.abs(gx * v - gy * u));
  }
  return out;
}
function redraw(file) {
  const raw = ff(['-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-']);
  if (raw.length !== W * H * 4) throw new Error(file + ' is not ' + W + ' × ' + H);
  const src = [0, 1, 2, 3].map(c => { const a = new Float32Array(W * H); for (let i = 0; i < a.length; i++) a[i] = c < 3 ? raw[i * 4 + c] / 255 * raw[i * 4 + 3] / 255 : raw[i * 4 + 3] / 255; return a; });
  let big = src.map(enlarge), way;
  for (let r = 0; r < ROUNDS; r++) {
    if (r % 4 === 0) way = directions(big);
    big = big.map((a, c) => {
      const b = settle(a, way, ALONG, ACROSS);
      if (r >= ROUNDS - LAST) return b.map(v => clamp(v, 1));
      const miss = enlarge(shrink(b).map((v, i) => { const d = src[c][i] - v; return Math.sign(d) * Math.max(0, Math.abs(d) - NOISE) * PULL; }));
      for (let i = 0; i < N; i++) b[i] = clamp(b[i] + miss[i], 1);
      return b;
    });
  }
  const out = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) { const a = big[3][i]; for (let c = 0; c < 3; c++) out[i * 4 + c] = a > .002 ? Math.round(clamp(big[c][i] / a, 1) * 255) : 0; out[i * 4 + 3] = Math.round(a * 255); }
  let worst = 0; src.forEach((s, c) => shrink(big[c]).forEach((v, i) => { worst += Math.abs(v - s[i]); }));
  return { out, drift: worst / (W * H * 4) * 255 };
}

const [from, to = path.join(__dirname, '..', 'assets')] = process.argv.slice(2);
if (!from) { console.error('Usage: node sharpen-medals.cjs <folder with the original PNG files> [output folder]'); process.exit(1); }
const only = process.env.ONLY;                        // ONLY=3 redraws one medal
for (const f of fs.readdirSync(from).filter(f => /^medal-20\d\d-\d\.png$/.test(f) && (!only || f.includes('-' + only + '.')))) {
  const { out, drift } = redraw(path.join(from, f)), name = f.replace('.png', '-hd.webp');
  ff(['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', BW + 'x' + BH, '-i', '-', '-c:v', 'libwebp', '-quality', '86', '-compression_level', '6', '-pix_fmt', 'yuva420p', path.join(to, name)], out);
  console.log(name, (fs.statSync(path.join(to, name)).size / 1024).toFixed(0) + ' KB', 'difference from the original after shrinking: ' + drift.toFixed(2) + ' of 255');
}
