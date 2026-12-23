// node tools/split-font.cjs  →  assets/Kufi-latin.woff2, Kufi-arabic.woff2 and Kufi-rare.woff2
// Cuts assets/Kufi.woff2 (167 KB: every script, every weight) into parts, so a visitor downloads only the letters a page shows. style.css names
// the characters of each part, and a test compares both. Outlines, joining and kerning stay exactly as they were; only the weights under 400 go,
// which the site never uses. Every glyph keeps its number. What a part does not need is emptied, and empty bytes pack to nothing.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { pack, KNOWN } = require('./pack-font.cjs');
const ASSETS = path.join(__dirname, '..', 'assets');
// Characters as [first, last]. latin: the site's Latin languages. arabic: Arabic with the letters of Persian, Urdu and Kurdish. rare: all the rest.
const PARTS = {
  latin: [[0, 0x7E], [0xA0, 0xFF], [0x104, 0x107], [0x118, 0x119], [0x11E, 0x11F], [0x130, 0x131], [0x141, 0x144], [0x15A, 0x15B], [0x15E, 0x15F], [0x179, 0x17C], [0x2010, 0x2044], [0x2212, 0x2212]],
  arabic: [[0x60C, 0x60C], [0x61B, 0x61B], [0x61F, 0x61F], [0x621, 0x63A], [0x640, 0x655], [0x660, 0x671], [0x679, 0x679], [0x67E, 0x67E], [0x686, 0x686], [0x688, 0x688], [0x691, 0x691], [0x695, 0x695], [0x698, 0x698], [0x6A4, 0x6A4], [0x6A9, 0x6A9], [0x6AF, 0x6AF], [0x6B5, 0x6B5], [0x6BA, 0x6BA], [0x6BE, 0x6BE], [0x6C1, 0x6C1], [0x6C6, 0x6C6], [0x6CC, 0x6CC], [0x6CE, 0x6CE], [0x6D2, 0x6D2], [0x6D4, 0x6D5]]
};
const within = (ranges, u) => ranges.some(([a, b]) => u >= a && u <= b), LATIN_SCRIPT = u => u < 0x600 || u >= 0x1E00 && u < 0xFB50;

/* ---------- reading ---------- */
function open(file) {
  const b = fs.readFileSync(file), T = {}, dir = []; let o = 48;
  const base128 = () => { let v = 0; for (;;) { const x = b[o++]; v = v * 128 + (x & 127); if (!(x & 128)) return v; } };
  for (let i = b.readUInt16BE(12); i--;) { const f = b[o++], tag = (f & 63) === 63 ? b.toString('latin1', o, o += 4) : KNOWN[f & 63]; dir.push([tag, base128()]); }
  const all = zlib.brotliDecompressSync(b.subarray(o, o + b.readUInt32BE(20))); let at = 0;
  for (const [tag, length] of dir) { T[tag] = Buffer.from(all.subarray(at, at + length)); at += length; }
  return T;
}
function characters(t) {
  const map = new Map();
  for (let i = 0; i < t.readUInt16BE(2); i++) {
    const o = t.readUInt32BE(8 + i * 8); if (t.readUInt16BE(o) !== 12) continue;
    for (let g = 0; g < t.readUInt32BE(o + 12); g++) { const [a, b, id] = [16, 20, 24].map(k => t.readUInt32BE(o + k + g * 12)); for (let u = a; u <= b; u++) map.set(u, id + u - a); }
  }
  return map;
}

/* ---------- joining, marks and kerning ---------- */
// Walks one lookup table of GSUB or GPOS. Every byte that a kept glyph can lead to is marked as used. `glyphs` is the set of kept glyphs.
function walker(t, positions, glyphs) {
  const u = o => t.readUInt16BE(o), have = g => glyphs.has(g), offsets = o => Array.from({ length: u(o) }, (_, i) => u(o + 2 + i * 2));
  return function walk(type, o) {
    const used = new Uint8Array(Math.min(t.length - o, 65536)), cut = [], calls = [], makes = [], variations = []; let from = [];
    const take = (at, n) => { used.fill(1, at - o, at - o + n); return at; };
    const coverage = at => { const n = u(at + 2), out = []; take(at, 4 + n * (u(at) === 1 ? 2 : 6)); for (let i = 0; i < n; i++) if (u(at) === 1) out.push(u(at + 4 + i * 2)); else for (let g = u(at + 4 + i * 6); g <= u(at + 6 + i * 6); g++) out.push(g); return out; };
    const classes = at => take(at, u(at) === 1 ? 6 + u(at + 4) * 2 : 4 + u(at + 2) * 6);
    const value = v => { if (v & 0xF0) throw new Error('kerning that changes with the weight is not read here'); return [1, 2, 4, 8].filter(b => v & b).length * 2; };
    const anchor = at => { take(at, [0, 6, 8, 10][u(at)]); if (u(at) === 3) for (const k of [6, 8]) if (u(at + k)) { const d = take(at + u(at + k), 6); variations.push([u(d), u(d + 2)]); } };
    const anchors = (at, list) => { take(at, 2 + list.length * 2); list.forEach((g, i) => { const p = at + 2 + i * 2; if (!u(p)) return; if (have(g)) anchor(at + u(p)); else cut.push([p - o, 0]); }); };
    const calling = q => { take(q, 2 + u(q) * 4); for (let i = 0; i < u(q); i++) calls.push(u(q + 4 + i * 4)); };
    const kind = u(o), first = () => { from = coverage(o + u(o + 2)); return from; };
    const is = (...k) => k.some(([a, b]) => a === type && b === kind);
    if (positions && is([1, 1], [1, 2])) { first(); take(o, kind === 1 ? 6 + value(u(o + 4)) : 8 + u(o + 6) * value(u(o + 4))); }
    else if (positions && is([2, 1])) { first(); take(o, 10 + u(o + 8) * 2); const step = 2 + value(u(o + 4)) + value(u(o + 6)); const spare = from.findIndex(have); from.forEach((g, i) => { if (spare < 0) return; const slot = o + 10 + i * 2; if (have(g)) take(o + u(slot), 2 + u(o + u(slot)) * step); else cut.push([slot - o, u(o + 10 + spare * 2)]); }); }
    else if (positions && is([2, 2])) { first(); classes(o + u(o + 8)); classes(o + u(o + 10)); take(o, 16 + u(o + 12) * u(o + 14) * (value(u(o + 4)) + value(u(o + 6)))); }
    else if (positions && is([4, 1], [5, 1], [6, 1])) {
      take(o, 12); const n = u(o + 6), marks = o + u(o + 8), at = o + u(o + 10); from = coverage(o + u(o + 4));
      coverage(o + u(o + 2)).forEach((_, i) => { take(marks, 4 + i * 4 + 2); anchor(marks + u(marks + 4 + i * 4)); });
      if (type !== 5) anchors(at, from.flatMap(g => Array(n).fill(g))); else { take(at, 2 + from.length * 2); from.forEach((g, i) => { const p = at + u(at + 2 + i * 2); anchors(p, Array(u(p) * n).fill(g)); }); }
    } else if (positions ? is([8, 3]) : is([6, 3])) { take(o, 2); let q = o + 2; for (let k = 0; k < 3; k++) { offsets(q).forEach((c, i) => { const g = coverage(o + c); if (k === 1 && !i) from = g; }); q = take(q, 2 + u(q) * 2) + 2 + u(q) * 2; } calling(q); }
    else if (is([1, 1], [1, 2])) { first(); take(o, 6 + (kind === 2 ? u(o + 4) * 2 : 0)); from.forEach((g, i) => { if (have(g)) makes.push(kind === 1 ? g + u(o + 4) & 0xFFFF : u(o + 6 + i * 2)); }); }
    else if (is([2, 1], [3, 1])) { first(); take(o, 6 + u(o + 4) * 2); from.forEach((g, i) => { const p = o + u(o + 6 + i * 2); take(p, 2 + u(p) * 2); if (have(g)) makes.push(...offsets(p)); }); }
    else if (is([4, 1])) { first(); take(o, 6 + u(o + 4) * 2); from.forEach((g, i) => { const set = o + u(o + 6 + i * 2); take(set, 2 + u(set) * 2); for (const l of offsets(set)) { const q = set + l, n = u(q + 2) - 1; take(q, 4 + n * 2); if (have(g) && Array.from({ length: n }, (_, k) => u(q + 4 + k * 2)).every(have)) makes.push(u(q)); } }); }
    else if (is([5, 3])) { const n = u(o + 2), k = u(o + 4); take(o, 6 + n * 2 + k * 4); for (let i = 0; i < n; i++) { const g = coverage(o + u(o + 6 + i * 2)); if (!i) from = g; } for (let i = 0; i < k; i++) calls.push(u(o + 8 + n * 2 + i * 4)); }
    else if (is([6, 1])) { first(); take(o, 6 + u(o + 4) * 2); for (const p of offsets(o + 4)) { const set = take(o + p, 2 + u(o + p) * 2); for (const r of offsets(set)) { let q = set + r; for (const less of [0, 1, 0]) q = take(q, 2 + (u(q) - less) * 2) + 2 + (u(q) - less) * 2; calling(q); } } }
    else throw new Error((positions ? 'position ' : 'substitution ') + type + '.' + kind + ' is not read here');
    return { at: o, used, cut, calls, makes, variations, useful: from.some(have) };
  };
}
const lookupsOf = t => { const base = t.readUInt16BE(8); return Array.from({ length: t.readUInt16BE(base) }, (_, i) => { const o = base + t.readUInt16BE(base + 2 + i * 2), n = t.readUInt16BE(o + 4); return { o, type: t.readUInt16BE(o), flag: t.readUInt16BE(o + 2), tail: t.subarray(o + 6 + n * 2, o + 6 + n * 2 + (t.readUInt16BE(o + 2) & 16 ? 2 : 0)), subs: Array.from({ length: n }, (_, k) => o + t.readUInt16BE(o + 6 + k * 2)) }; }); };
const featuresOf = t => { const base = t.readUInt16BE(6); return Array.from({ length: t.readUInt16BE(base) }, (_, i) => { const o = base + t.readUInt16BE(base + 6 + i * 6); return { o, tag: t.toString('latin1', base + 2 + i * 6, base + 6 + i * 6), lookups: Array.from({ length: t.readUInt16BE(o + 2) }, (_, k) => t.readUInt16BE(o + 4 + k * 2)) }; }); };

// The glyphs that the characters of a part can turn into. Contexts are not checked, so a glyph too many may stay, never one too few.
const OFF = ['aalt', 'dlig', 'pnum', 'tnum', 'ordn'];                       // off unless a style asks for them, and none does
function reach(T, start) {
  const glyphs = new Set(start), lookups = lookupsOf(T.GSUB), on = new Set(featuresOf(T.GSUB).filter(f => !OFF.includes(f.tag)).flatMap(f => f.lookups)), walk = walker(T.GSUB, false, glyphs);
  for (let before = -1; before !== glyphs.size + on.size;) {
    before = glyphs.size + on.size;
    for (const i of [...on]) for (const o of lookups[i].subs) { const x = walk(lookups[i].type, o); if (x.useful) { x.calls.forEach(c => on.add(c)); x.makes.forEach(g => glyphs.add(g)); } }
    for (const g of [...glyphs]) { const d = T.glyf.subarray(T.start(g), T.start(g + 1)); if (!d.length || d.readInt16BE(0) >= 0) continue; let o = 10, f; do { f = d.readUInt16BE(o); glyphs.add(d.readUInt16BE(o + 2)); o += 4 + (f & 1 ? 4 : 2) + (f & 8 ? 2 : f & 64 ? 4 : f & 128 ? 8 : 0); } while (f & 32); }
  }
  return glyphs;
}
const words = (...v) => { const b = Buffer.alloc(v.length * 2); v.forEach((x, i) => b.writeUInt16BE(x, i * 2)); return b; };
// GSUB or GPOS with only the lookups that can touch a kept glyph. Everything stays in its place, so no number changes; the rest is left empty.
// `skip` names lookup types that a part has no use for.
function rules(t, glyphs, positions, skip = []) {
  const walk = walker(t, positions, glyphs), lookups = lookupsOf(t), kept = new Map(), out = Buffer.alloc(t.length), base = t.readUInt16BE(8), features = featuresOf(t);
  const add = i => { const l = lookups[i]; if (kept.has(i) || skip.includes(l.type)) return; const subs = l.subs.map(o => walk(l.type, o)).filter(x => x.useful); if (!subs.length) return; kept.set(i, subs); subs.forEach(x => x.calls.forEach(add)); };
  features.filter(f => !OFF.includes(f.tag)).forEach(f => f.lookups.forEach(add));
  // The head, the scripts with their languages, the features, and the list of lookups.
  const u = o => t.readUInt16BE(o), copy = (o, n) => t.copy(out, o, o, o + n), scripts = u(4), system = o => copy(o, 6 + u(o + 4) * 2);
  copy(0, 10); copy(scripts, 2 + u(scripts) * 6); copy(u(6), 2 + u(u(6)) * 6); copy(base, 2 + lookups.length * 2);
  for (let i = 0; i < u(scripts); i++) { const o = scripts + u(scripts + 6 + i * 6); copy(o, 4 + u(o + 2) * 6); if (u(o)) system(o + u(o)); for (let k = 0; k < u(o + 2); k++) system(o + u(o + 8 + k * 6)); }
  for (const f of features) { const l = OFF.includes(f.tag) ? [] : f.lookups.filter(i => kept.has(i)); words(0, l.length, ...l).copy(out, f.o); }
  const [spare] = kept.keys(); lookups.forEach((l, i) => { if (!kept.has(i)) out.writeUInt16BE(lookups[spare].o - base, base + 2 + i * 2); });      // no feature calls these any more, but the list must lead somewhere
  for (const [i, subs] of kept) {
    const l = lookups[i]; Buffer.concat([words(l.type, l.flag, subs.length, ...subs.map(x => x.at - l.o)), l.tail]).copy(out, l.o);
    for (const x of subs) for (let k = 0; k < x.used.length; k++) if (x.used[k]) out[x.at + k] = t[x.at + k];
  }
  for (const subs of kept.values()) for (const x of subs) for (const [p, v] of x.cut) out.writeUInt16BE(v, x.at + p);      // places of glyphs that went
  return { table: out, variations: [...kept.values()].flat().flatMap(x => x.variations) };
}
// Empties every row of a store of variations that nothing refers to. `rows` holds [table, row] pairs.
function thin(t, store, rows) {
  const out = Buffer.from(t), used = new Set(rows.map(([a, b]) => a << 16 | b));
  for (let i = 0; i < t.readUInt16BE(store + 6); i++) { const p = store + t.readUInt32BE(store + 8 + i * 4), wide = t.readUInt16BE(p + 2) & 0x7FFF, n = t.readUInt16BE(p + 4), row = n + wide; for (let r = 0; r < t.readUInt16BE(p); r++) if (!used.has(i << 16 | r)) out.fill(0, p + 6 + n * 2 + r * row, p + 6 + n * 2 + (r + 1) * row); }
  return out;
}

/* ---------- writing ---------- */
function outlines(T, glyphs, n) {
  const body = [], loca = Buffer.alloc((n + 1) * 4); let at = 0;
  for (let g = 0; g < n; g++) { loca.writeUInt32BE(at, g * 4); if (!glyphs.has(g)) continue; const d = T.glyf.subarray(T.start(g), T.start(g + 1)); body.push(d); at += d.length; }
  loca.writeUInt32BE(at, n * 4); return [Buffer.concat(body), loca];
}
// How the outlines change with the weight. The changes towards the thinnest weight go.
function changes(t, glyphs, n) {
  const shared = t.readUInt32BE(8), data = t.readUInt32BE(16), long = t.readUInt16BE(14) & 1, off = g => long ? t.readUInt32BE(20 + g * 4) : t.readUInt16BE(20 + g * 2) * 2;
  if (t.readUInt16BE(4) !== 1) throw new Error('one axis expected');
  const points = (d, o) => { const from = o; let count = d[o++]; if (count & 128) count = (count & 127) << 8 | d[o++]; for (let i = 0; i < count;) { const c = d[o++], run = (c & 127) + 1; o += run * (c & 128 ? 2 : 1); i += run; } return o - from; };
  const body = [], head = Buffer.alloc(20 + (n + 1) * 4); let at = 0;
  for (let g = 0; g < n; g++) {
    head.writeUInt32BE(at, 20 + g * 4); const d = t.subarray(data + off(g), data + off(g + 1)); if (!glyphs.has(g) || !d.length) continue;
    const count = d.readUInt16BE(0), heads = [], parts = []; let o = 4, q = d.readUInt16BE(2);
    if (count & 0x8000) { const size = points(d, q); parts.push(d.subarray(q, q + size)); q += size; }
    for (let i = count & 0xFFF; i--;) {
      const from = o, size = d.readUInt16BE(o), index = d.readUInt16BE(o + 2); o += 4; let peak = t.readInt16BE(shared + (index & 0xFFF) * 2); if (index & 0x8000) { peak = d.readInt16BE(o); o += 2; } if (index & 0x4000) o += 4;
      if (peak > 0) { heads.push(d.subarray(from, o)); parts.push(d.subarray(q, q + size)); } q += size;
    }
    if (!heads.length) continue;
    const table = Buffer.concat(heads), x = Buffer.concat([words(count & 0xF000 | heads.length, 4 + table.length), table, ...parts]); body.push(x); at += x.length; if (x.length & 1) { body.push(Buffer.alloc(1)); at++; }
  }
  head.writeUInt32BE(at, 20 + n * 4);
  const tuples = t.subarray(shared, shared + t.readUInt16BE(6) * 2); t.copy(head, 0, 0, 14); head.writeUInt16BE(1, 14); head.writeUInt32BE(head.length, 8); head.writeUInt32BE(head.length + tuples.length, 16);
  return Buffer.concat([head, tuples, ...body]);
}
function charmap(chars) {
  const runs = []; for (const [u, g] of [...chars].sort((a, b) => a[0] - b[0])) { const r = runs.at(-1); if (r && u === r[1] + 1 && g === r[2] + u - r[0]) r[1] = u; else runs.push([u, u, g]); }
  const wide = Buffer.alloc(16 + runs.length * 12); wide.writeUInt16BE(12, 0); wide.writeUInt32BE(wide.length, 4); wide.writeUInt32BE(runs.length, 12); runs.forEach((r, i) => r.forEach((v, k) => wide.writeUInt32BE(v, 16 + i * 12 + k * 4)));
  const seg = [...runs.filter(r => r[1] < 0xFFFF), [0xFFFF, 0xFFFF, 0]], n = seg.length, log = Math.floor(Math.log2(n)), small = Buffer.concat([words(4, 16 + n * 8, 0, n * 2, 2 ** log * 2, log, n * 2 - 2 ** log * 2), words(...seg.map(r => r[1])), words(0), words(...seg.map(r => r[0])), words(...seg.map(([a, , g]) => a === 0xFFFF ? 1 : g - a & 0xFFFF)), Buffer.alloc(n * 2)]);
  return runs.at(-1)[1] < 0xFFFF ? Buffer.concat([words(0, 1, 3, 1, 0, 12), small]) : Buffer.concat([words(0, 2, 3, 1, 0, 20, 3, 10, 0, 20 + small.length), small, wide]);
}
// Its name and copyright. The licence lies beside the fonts, in Kufi-OFL.txt.
function names(t) {
  const from = t.readUInt16BE(4), list = Array.from({ length: t.readUInt16BE(2) }, (_, i) => Array.from({ length: 6 }, (_, k) => t.readUInt16BE(6 + i * 12 + k * 2))).filter(r => r[0] === 3 && [0, 1, 2, 4, 6].includes(r[3])); let at = 0;
  return Buffer.concat([words(0, list.length, 6 + list.length * 12), ...list.map(r => words(...r.slice(0, 5), (at += r[4]) - r[4])), ...list.map(r => t.subarray(from + r[5], from + r[5] + r[4]))]);
}

function split() {
  const T = open(path.join(ASSETS, 'Kufi.woff2')), n = T.maxp.readUInt16BE(4), all = characters(T.cmap);
  T.start = g => T.head.readInt16BE(50) ? T.loca.readUInt32BE(g * 4) : T.loca.readUInt16BE(g * 2) * 2;
  const JOINERS = [0x200C, 0x200D, 0x25CC];                                   // needed beside Arabic letters, whichever part they come from
  return ['latin', 'arabic', 'rare'].map(part => {
    const chars = [...all].filter(([u]) => part === 'rare' ? !within([...PARTS.latin, ...PARTS.arabic], u) || JOINERS.includes(u) : within(PARTS[part], u) || part === 'arabic' && JOINERS.includes(u));
    const glyphs = reach(T, [0, ...chars.map(c => c[1])]), latin = part === 'latin', out = { ...T }; delete out.start; delete out.STAT;
    const shape = rules(T.GSUB, glyphs, false), marks = rules(T.GPOS, glyphs, true, latin ? [] : part === 'arabic' ? [2] : []);      // the kerning is for Latin letters alone
    out.GSUB = shape.table; out.GPOS = marks.table; out.GDEF = thin(T.GDEF, T.GDEF.readUInt32BE(14), marks.variations);
    const map = T.HVAR.readUInt32BE(8), entry = g => T.HVAR.readUInt16BE(map + 4 + g * 2); out.HVAR = thin(T.HVAR, T.HVAR.readUInt32BE(4), [...glyphs].map(g => [entry(g) >> 8, entry(g) & 255]));
    out.head = Buffer.from(T.head); out.head.writeInt16BE(1, 50); [out.glyf, out.loca] = outlines(T, glyphs, n); out.gvar = changes(T.gvar, glyphs, n); out.cmap = charmap(chars); out.name = names(T.name);
    out.hmtx = Buffer.from(T.hmtx); for (let g = 0; g < n; g++) if (!glyphs.has(g)) { out.HVAR.writeUInt16BE(0, map + 4 + g * 2); if (g < T.hhea.readUInt16BE(34) - 1) out.hmtx.fill(0, g * 4, g * 4 + 4); }
    const axis = T.fvar.readUInt16BE(4); out.fvar = Buffer.from(T.fvar.subarray(0, axis + 20)); out.fvar.writeInt32BE(400 * 65536, axis + 4); out.fvar.writeUInt16BE(0, 12);
    return { part, chars: chars.map(c => c[0]).sort((a, b) => a - b), glyphs: glyphs.size, tables: out };
  });
}
module.exports = { split, PARTS };

if (require.main === module) for (const { part, chars, glyphs, tables } of split()) {
  const file = 'Kufi-' + part + '.woff2', out = pack(tables); fs.writeFileSync(path.join(ASSETS, file), out);
  console.log(file.padEnd(18), String(chars.length).padStart(4), 'characters', String(glyphs).padStart(5), 'glyphs', (out.length / 1024).toFixed(1).padStart(6), 'KB');
}
