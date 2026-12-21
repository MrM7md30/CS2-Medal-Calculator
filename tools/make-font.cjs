// node tools/make-font.cjs  →  assets/LVL-Black.ttf and assets/LVL-Medium.ttf
// Numerals cut from the LVL CS2 wordmark: 38-unit height, square corners, .21 shear.
const fs = require('fs'), path = require('path');
const H = 38, SHEAR = 0.21, SCALE = 20, UPM = 1000;

/* ---------- geometry ---------- */
// Union of axis-aligned rectangles [x0,y0,x1,y1] (y grows downwards) → closed outlines.
function trace(rects) {
  const xs = [...new Set(rects.flatMap(r => [r[0], r[2]]))].sort((a, b) => a - b);
  const ys = [...new Set(rects.flatMap(r => [r[1], r[3]]))].sort((a, b) => a - b);
  const filled = (i, j) => i >= 0 && j >= 0 && i < xs.length - 1 && j < ys.length - 1 &&
    rects.some(r => r[0] <= xs[i] && r[2] >= xs[i + 1] && r[1] <= ys[j] && r[3] >= ys[j + 1]);
  const next = new Map(), key = (i, j) => i + ',' + j;
  const edge = (a, b) => next.set(key(...a), b);
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    if (!filled(i, j)) continue;
    if (!filled(i, j - 1)) edge([i, j], [i + 1, j]);
    if (!filled(i + 1, j)) edge([i + 1, j], [i + 1, j + 1]);
    if (!filled(i, j + 1)) edge([i + 1, j + 1], [i, j + 1]);
    if (!filled(i - 1, j)) edge([i, j + 1], [i, j]);
  }
  const loops = [];
  while (next.size) {
    const first = next.keys().next().value;
    let at = first.split(',').map(Number), pts = [];
    do { const k = key(...at); const to = next.get(k); next.delete(k); pts.push(at); at = to; } while (key(...at) !== first);
    // Drop points in the middle of a straight run.
    pts = pts.filter((p, n) => {
      const a = pts[(n + pts.length - 1) % pts.length], b = pts[(n + 1) % pts.length];
      return !((a[0] === p[0] && p[0] === b[0]) || (a[1] === p[1] && p[1] === b[1]));
    });
    loops.push(pts.map(([i, j]) => [xs[i], ys[j]]));
  }
  return loops;
}

/* ---------- letterforms ---------- */
// w: width, s: stem, b: bar, m: top of the middle bar, gap: space between glyphs.
function glyphs({ w, s, b, m, gap, tabular }) {
  const n = m + b, out = {};
  const add = (ch, loops, width = w) => { out[ch] = { loops, adv: width + gap }; };
  const top = [0, 0, w, b], mid = [0, m, w, n], low = [0, H - b, w, H];
  const L = [0, 0, s, H], R = [w - s, 0, w, H];
  const LT = [0, 0, s, n], RT = [w - s, 0, w, n], LB = [0, m, s, H], RB = [w - s, m, w, H];

  add('0', trace([top, low, L, R]));
  if (tabular) {
    const c = (w - s) / 2 + s * .12;
    add('1', trace([[c, 0, c + s, H], [c - s * 1.05, 0, c + s, b], [w * .06, H - b, w * .94, H]]));
  } else {
    const flag = s * .62;
    add('1', trace([[flag, 0, flag + s, H], [0, 0, flag + s, b]]), flag + s);
  }
  add('2', trace([top, RT, mid, LB, low]));
  add('3', trace([top, R, [w * .2, m, w, n], low]));
  add('4', trace([LT, mid, R]));
  add('5', trace([top, LT, mid, RB, low]));
  add('6', trace([top, L, mid, RB, low]));
  const foot = w * .2;
  add('7', [[[0, 0], [w, 0], [w, b], [foot + s * 1.04, H], [foot, H], [w - s * 1.08, b], [0, b]]]);
  add('8', trace([top, mid, low, L, R]));
  add('9', trace([top, LT, mid, R, low]));

  const d = Math.max(s * .82, b); // dot
  add('.', trace([[0, H - d, d, H]]), d);
  add(',', [[[0, H - d], [d, H - d], [d, H - d * .1], [d * .42, H + d * .62], [0, H + d * .62], [d * .28, H], [0, H]]], d);
  add(':', trace([[0, H * .24, d, H * .24 + d], [0, H * .86 - d, d, H * .86]]), d);
  const bar = b * .86, px = w * .74, py = H * .55;
  add('+', trace([[0, py - bar / 2, px, py + bar / 2], [px / 2 - bar / 2, py - px / 2, px / 2 + bar / 2, py + px / 2]]), px);
  add('-', trace([[0, py - bar / 2, w * .5, py + bar / 2]]), w * .5);
  out['−'] = { loops: trace([[0, py - bar / 2, px, py + bar / 2]]), adv: px + gap };
  add('/', [[[w * .42, 0], [w * .42 + s * .86, 0], [s * .86, H], [0, H]]], w * .42 + s * .86);
  // × keeps equal arms after the shear, so it is drawn on the diagonal.
  const x = w * (tabular ? .74 : .72), t = b * (tabular ? .62 : .6), c0 = H - x - b * (tabular ? .5 : .35);
  add('×', [
    [[t, c0], [x / 2, c0 + x / 2 - t], [x - t, c0], [x, c0 + t], [x / 2 + t, c0 + x / 2], [x, c0 + x - t], [x - t, c0 + x],
      [x / 2, c0 + x / 2 + t], [t, c0 + x], [0, c0 + x - t], [x / 2 - t, c0 + x / 2], [0, c0 + t]]
  ], x);
  const q = w * .42, qi = Math.max(2.2, q - b * 1.15), qb = (q - qi) / 2, qh = H * .4;
  const ring = (x0, y0) => trace([[x0, y0, x0 + q, y0 + qb], [x0, y0 + qh - qb, x0 + q, y0 + qh], [x0, y0, x0 + qb, y0 + qh], [x0 + q - qb, y0, x0 + q, y0 + qh]]);
  const pw = w * 1.18;
  add('%', [...ring(0, 0), ...ring(pw - q, H - qh), [[pw * .62, 0], [pw * .62 + s * .6, 0], [pw * .38, H], [pw * .38 - s * .6, H]]], pw);

  // Letters used as units beside the numerals: XP, LVL.
  const xs = s * 1.12;
  add('X', [[[0, 0], [xs, 0], [w / 2, H / 2 - xs * .86], [w - xs, 0], [w, 0], [w / 2 + xs * .56, H / 2], [w, H], [w - xs, H], [w / 2, H / 2 + xs * .86], [xs, H], [0, H], [w / 2 - xs * .56, H / 2]]]);
  const pn = Math.max(n + 1, H * .62);
  add('P', trace([top, L, [w - s, 0, w, pn], [0, pn - b, w, pn]]));
  add('L', trace([[0, 0, s, H], [0, H - b, w * .8, H]]), w * .8);
  // V follows the wordmark: a near-upright left arm and a raked right one.
  const vw = w * 1.2;
  add('V', [[[0, 0], [s * 1.08, 0], [vw * .5, H * .68], [vw - s * 1.08, 0], [vw, 0], [vw * .5 + s * .62, H], [vw * .5 - s * .62, H]]], vw);
  const space = w * .42;
  for (const ch of [' ', '\u00a0', '\u202f', '\u2009']) out[ch] = { loops: [], adv: space };
  return out;
}

/* ---------- TrueType container ---------- */
const u8 = n => Buffer.from([n & 255]);
const u16 = n => { const b = Buffer.alloc(2); b.writeUInt16BE(n & 65535); return b; };
const i16 = n => { const b = Buffer.alloc(2); b.writeInt16BE(n); return b; };
const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b; };
const cat = (...a) => Buffer.concat(a.flat());

function buildFont(set, { family, style, weight, gap }) {
  const px = ([x, y]) => [Math.round((x + SHEAR * (H / 2 - y) + gap / 2) * SCALE), Math.round((H - y) * SCALE)];
  const area = p => p.reduce((sum, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return sum + x * v - u * y; }, 0);
  const list = [{ ch: null, adv: 500, loops: [] }, ...Object.entries(set).map(([ch, g]) => ({ ch, ...g })).sort((a, b) => a.ch.codePointAt(0) - b.ch.codePointAt(0))];
  const glyf = [], loca = [0], hmtx = [];
  let at = 0, maxPts = 0, maxCtr = 0, box = [0, 0, 0, 0], maxAdv = 0;
  for (const g of list) {
    // Outer outlines run clockwise and counters the other way; trace() already gives
    // opposite windings, and single outlines are normalised here.
    const loops = g.loops.map(l => l.map(px)).map((p, i, all) => {
      const inside = all.some((o, k) => k !== i && Math.abs(area(o)) > Math.abs(area(p)) &&
        p.every(([x, y]) => x > Math.min(...o.map(q => q[0])) && x < Math.max(...o.map(q => q[0])) && y > Math.min(...o.map(q => q[1])) && y < Math.max(...o.map(q => q[1]))));
      const clockwise = area(p) < 0;
      return clockwise === !inside ? p : [...p].reverse();
    });
    const adv = Math.round(g.adv * SCALE), pts = loops.flat();
    maxAdv = Math.max(maxAdv, adv);
    let data = Buffer.alloc(0), xMin = 0;
    if (pts.length) {
      const X = pts.map(p => p[0]), Y = pts.map(p => p[1]);
      const b = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)];
      xMin = b[0]; box = [Math.min(box[0], b[0]), Math.min(box[1], b[1]), Math.max(box[2], b[2]), Math.max(box[3], b[3])];
      let end = -1; const ends = loops.map(l => u16(end += l.length));
      const dx = [], dy = []; let lx = 0, ly = 0;
      for (const [x, y] of pts) { dx.push(i16(x - lx)); dy.push(i16(y - ly)); lx = x; ly = y; }
      data = cat(i16(loops.length), ...b.map(i16), ends, u16(0), pts.map((_, i) => u8(i ? 1 : 0x41)), dx, dy);
      maxPts = Math.max(maxPts, pts.length); maxCtr = Math.max(maxCtr, loops.length);
    }
    if (data.length % 4) data = cat(data, Buffer.alloc(4 - data.length % 4));
    glyf.push(data); at += data.length; loca.push(at); hmtx.push(u16(adv), i16(xMin));
  }
  const mapped = list.map((g, i) => [g.ch && g.ch.codePointAt(0), i]).filter(([c]) => c);
  const segs = [...mapped.map(([c, i]) => [c, c, i - c]), [0xffff, 0xffff, 1]];
  const log = Math.floor(Math.log2(segs.length)), range = 2 * 2 ** log;
  const sub = cat(u16(4), u16(16 + segs.length * 8), u16(0), u16(segs.length * 2), u16(range), u16(log), u16(segs.length * 2 - range),
    segs.map(s => u16(s[1])), u16(0), segs.map(s => u16(s[0])), segs.map(s => u16(s[2])), segs.map(() => u16(0)));
  const names = { 1: family, 2: style, 3: family + ' ' + style, 4: family + ' ' + style, 5: 'Version 1.000', 6: (family + '-' + style).replace(/\s/g, '') };
  const text = Object.entries(names).map(([id, s]) => [id, Buffer.from(s, 'utf16le').swap16()]);
  let off = 0;
  const nameTable = cat(u16(0), u16(text.length), u16(6 + text.length * 12),
    text.map(([id, s]) => { const r = cat(u16(3), u16(1), u16(0x409), u16(+id), u16(s.length), u16(off)); off += s.length; return r; }), text.map(t => t[1]));
  const asc = 800, desc = -200;
  const tables = {
    'OS/2': cat(u16(4), i16(600), u16(weight), u16(5), u16(0), [650, 600, 0, 75, 650, 600, 0, 350, 50, 300].map(i16), i16(0), Buffer.alloc(10), u32(1), u32(0), u32(0), u32(0),
      Buffer.from('LVL '), u16(0x40), u16(0x20), u16(0x202f), i16(asc), i16(desc), i16(0), u16(950), u16(250), u32(1), u32(0), i16(Math.round(H * SCALE * .72)), i16(H * SCALE), u16(0), u16(32), u16(2)),
    cmap: cat(u16(0), u16(1), u16(3), u16(1), u32(12), sub),
    glyf: cat(glyf),
    head: cat(u32(0x10000), u32(0x10000), u32(0), u32(0x5F0F3CF5), u16(3), u16(UPM), Buffer.alloc(16), box.map(i16), u16(0), u16(8), i16(2), i16(1), i16(0)),
    hhea: cat(u32(0x10000), i16(asc), i16(desc), i16(0), u16(maxAdv), i16(box[0]), i16(0), i16(box[2]), i16(1), i16(0), i16(0), Buffer.alloc(8), i16(0), u16(list.length)),
    hmtx: cat(hmtx),
    loca: cat(loca.map(u32)),
    maxp: cat(u32(0x10000), u16(list.length), u16(maxPts), u16(maxCtr), u16(0), u16(0), u16(1), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0)),
    name: nameTable,
    post: cat(u32(0x30000), u32(0), i16(-75), i16(50), u32(0), u32(0), u32(0), u32(0), u32(0))
  };
  const pad = b => b.length % 4 ? cat(b, Buffer.alloc(4 - b.length % 4)) : b;
  const sum = b => { let s = 0; const p = pad(b); for (let i = 0; i < p.length; i += 4) s = (s + p.readUInt32BE(i)) >>> 0; return s; };
  const tags = Object.keys(tables).sort(), k = Math.floor(Math.log2(tags.length)), r = 16 * 2 ** k;
  let pos = 12 + tags.length * 16;
  const dir = tags.map(t => { const b = tables[t], e = cat(Buffer.from(t), u32(sum(b)), u32(pos), u32(b.length)); pos += pad(b).length; return e; });
  const font = cat(u32(0x10000), u16(tags.length), u16(r), u16(k), u16(tags.length * 16 - r), dir, tags.map(t => pad(tables[t])));
  const headAt = font.readUInt32BE(12 + tags.indexOf('head') * 16 + 8);
  font.writeUInt32BE((0xB1B0AFBA - sum(font)) >>> 0, headAt + 8);
  return font;
}

const out = path.join(__dirname, '..', 'assets');
const weights = [
  // Same stems, bars and 3-unit fit as the wordmark.
  { file: 'LVL-Black.ttf', family: 'LVL', style: 'Black', weight: 900, w: 30, s: 10.6, b: 9, m: 14, gap: 3.4 },
  // Opened counters and equal widths, for figures at table size.
  { file: 'LVL-Medium.ttf', family: 'LVL Text', style: 'Medium', weight: 500, w: 25, s: 6.2, b: 5.6, m: 15.6, gap: 5.4, tabular: true }
];
for (const spec of weights) {
  const font = buildFont(glyphs(spec), spec);
  fs.writeFileSync(path.join(out, spec.file), font);
  console.log(spec.file, font.length + ' bytes');
}
