// Packs a TrueType font as WOFF2, about a fifth smaller on the wire than the gzip a server makes of the TTF:
//   node tools/pack-font.cjs <font.ttf> [output.woff2]
// The outlines stay byte for byte as they were. Only the glyph names go, which browsers never read.
const fs = require('fs'), zlib = require('zlib');
const [from, to = from && from.replace(/\.ttf$/i, '.woff2')] = process.argv.slice(2);
if (!from) { console.error('Usage: node tools/pack-font.cjs <font.ttf> [output.woff2]'); process.exit(1); }
const ttf = fs.readFileSync(from);
// The WOFF2 format knows these tables by number. Any other table is written with its name.
const KNOWN = 'cmap head hhea hmtx maxp name OS/2 post cvt_ fpgm glyf loca prep CFF_ VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB'.split(' ').map(t => t.replace('_', ' ')).concat(Array(18).fill(null), 'fvar', 'gvar');
let tables = Array.from({ length: ttf.readUInt16BE(4) }, (_, i) => {
  const o = 12 + i * 16, at = ttf.readUInt32BE(o + 8);
  return { tag: ttf.toString('latin1', o, o + 4), data: Buffer.from(ttf.subarray(at, at + ttf.readUInt32BE(o + 12))) };
}).filter(t => t.tag !== 'DSIG');
const table = tag => tables.find(t => t.tag === tag);
table('post').data = Buffer.concat([Buffer.from([0, 3, 0, 0]), table('post').data.subarray(4, 32)]);
table('head').data.writeUInt16BE(table('head').data.readUInt16BE(16) | 0x800, 16);      // says the file was repacked without loss
tables = tables.filter(t => t.tag !== 'loca').flatMap(t => t.tag === 'glyf' ? [t, table('loca')] : [t]);

const base128 = n => { const out = [n & 127]; while (n >>= 7) out.unshift(n & 127 | 128); return Buffer.from(out); };
const directory = Buffer.concat(tables.flatMap(({ tag, data }) => {
  const k = KNOWN.indexOf(tag), plain = tag === 'glyf' || tag === 'loca' ? 0xC0 : 0;    // 3 in the top bits: outlines as they are
  return [Buffer.from([(k < 0 ? 63 : k) | plain]), k < 0 ? Buffer.from(tag, 'latin1') : Buffer.alloc(0), base128(data.length)];
}));
const all = Buffer.concat(tables.map(t => t.data)), P = zlib.constants;
const packed = zlib.brotliCompressSync(all, { params: { [P.BROTLI_PARAM_QUALITY]: 11, [P.BROTLI_PARAM_LGWIN]: 24, [P.BROTLI_PARAM_MODE]: P.BROTLI_MODE_FONT, [P.BROTLI_PARAM_SIZE_HINT]: all.length } });
const end = 48 + directory.length + packed.length, length = end + 3 & ~3, head = Buffer.alloc(48);
head.write('wOF2', 0, 'latin1'); head.writeUInt32BE(ttf.readUInt32BE(0), 4); head.writeUInt32BE(length, 8); head.writeUInt16BE(tables.length, 12);
head.writeUInt32BE(12 + tables.length * 16 + tables.reduce((s, t) => s + (t.data.length + 3 & ~3), 0), 16);
head.writeUInt32BE(packed.length, 20); head.writeUInt16BE(1, 24);
fs.writeFileSync(to, Buffer.concat([head, directory, packed, Buffer.alloc(length - end)]));
console.log(to, (length / 1024).toFixed(0) + ' KB from ' + (ttf.length / 1024).toFixed(0) + ' KB');
