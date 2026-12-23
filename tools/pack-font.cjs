// Packs a TrueType font as WOFF2, about a fifth smaller on the wire than the gzip a server makes of the TTF:
//   node tools/pack-font.cjs <font.ttf> [output.woff2]
// The outlines stay byte for byte as they were. Only the glyph names go, which browsers never read. tools/split-font.cjs uses it as well.
const fs = require('fs'), zlib = require('zlib');
// The WOFF2 format knows these tables by number. Any other table is written with its name.
const KNOWN = 'cmap head hhea hmtx maxp name OS/2 post cvt_ fpgm glyf loca prep CFF_ VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB'.split(' ').map(t => t.replace('_', ' ')).concat(Array(18).fill(null), 'fvar', 'gvar');
const base128 = n => { const out = [n & 127]; while (n >>= 7) out.unshift(n & 127 | 128); return Buffer.from(out); };

// Takes { tag: Buffer } and gives the bytes of the WOFF2 file.
function pack(source, flavor = 0x10000) {
  const T = { ...source }; delete T.DSIG; delete T.loca;
  T.post = Buffer.concat([Buffer.from([0, 3, 0, 0]), T.post.subarray(4, 32)]);
  T.head = Buffer.from(T.head); T.head.writeUInt16BE(T.head.readUInt16BE(16) | 0x800, 16);      // says the file was repacked without loss
  const tables = Object.keys(T).sort().flatMap(tag => tag === 'glyf' ? [['glyf', T.glyf], ['loca', source.loca]] : [[tag, T[tag]]]);
  const directory = Buffer.concat(tables.flatMap(([tag, data]) => {
    const k = KNOWN.indexOf(tag), plain = tag === 'glyf' || tag === 'loca' ? 0xC0 : 0;    // 3 in the top bits: outlines as they are
    return [Buffer.from([(k < 0 ? 63 : k) | plain]), k < 0 ? Buffer.from(tag, 'latin1') : Buffer.alloc(0), base128(data.length)];
  }));
  const all = Buffer.concat(tables.map(t => t[1])), P = zlib.constants;
  const packed = zlib.brotliCompressSync(all, { params: { [P.BROTLI_PARAM_QUALITY]: 11, [P.BROTLI_PARAM_LGWIN]: 24, [P.BROTLI_PARAM_MODE]: P.BROTLI_MODE_FONT, [P.BROTLI_PARAM_SIZE_HINT]: all.length } });
  const end = 48 + directory.length + packed.length, length = end + 3 & ~3, head = Buffer.alloc(48);
  head.write('wOF2', 0, 'latin1'); head.writeUInt32BE(flavor, 4); head.writeUInt32BE(length, 8); head.writeUInt16BE(tables.length, 12);
  head.writeUInt32BE(12 + tables.length * 16 + tables.reduce((s, t) => s + (t[1].length + 3 & ~3), 0), 16);
  head.writeUInt32BE(packed.length, 20); head.writeUInt16BE(1, 24);
  return Buffer.concat([head, directory, packed, Buffer.alloc(length - end)]);
}
module.exports = { pack, KNOWN };

if (require.main === module) {
  const [from, to = from && from.replace(/\.ttf$/i, '.woff2')] = process.argv.slice(2);
  if (!from) { console.error('Usage: node tools/pack-font.cjs <font.ttf> [output.woff2]'); process.exit(1); }
  const ttf = fs.readFileSync(from), T = {};
  for (let i = 0; i < ttf.readUInt16BE(4); i++) { const o = 12 + i * 16, at = ttf.readUInt32BE(o + 8); T[ttf.toString('latin1', o, o + 4)] = ttf.subarray(at, at + ttf.readUInt32BE(o + 12)); }
  const out = pack(T, ttf.readUInt32BE(0)); fs.writeFileSync(to, out);
  console.log(to, (out.length / 1024).toFixed(0) + ' KB from ' + (ttf.length / 1024).toFixed(0) + ' KB');
}
