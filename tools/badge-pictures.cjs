// Cuts the pictures of the medals, coins, pins and trophies out of an installed game and writes them, 128 × 96, to assets/coins.
// Run it after an update of the game that brings new ones, with the folder that holds pak01_dir.vpk:
//   node tools/badge-pictures.cjs "D:/SteamLibrary/steamapps/common/Counter-Strike Global Offensive/game/csgo"
// It writes only what is missing and needs ffmpeg with libwebp in the PATH. The names are the game's own; csxp.gg uses the same.
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const game = process.argv[2], to = path.join(__dirname, '..', 'assets', 'coins');
if (!game) { console.error('Which folder is pak01_dir.vpk in?'); process.exit(1); }
const FOLDERS = /^panorama\/images\/econ\/(?:status_icons|premier_seasons|tournaments\/\w+)$/;
const WANTED = /^(?!.*_(?:pass|store|large)$)(?:\d+yearcoin|coin_csgo|prime_badge|(?:service_medal|collectible_pin|maptoken|premier_season)_\w+|\w+_(?:bronze|silver|gold|platinum|crystal|champion|(?:\w+)?finalist)|trophy_\w+|community_support_pass_coin\d)$/;

// The list at the start of the archive: extension, folder, name, and where each file lies.
const b = fs.readFileSync(path.join(game, 'pak01_dir.vpk')), end = (b.readUInt32LE(4) === 2 ? 28 : 12) + b.readUInt32LE(8), files = [];
let p = b.readUInt32LE(4) === 2 ? 28 : 12;
const word = () => { const e = b.indexOf(0, p), s = b.toString('utf8', p, e); p = e + 1; return s; };
for (let ext; p < end && (ext = word());) for (let dir; (dir = word());) for (let name; (name = word());) {
  const pre = b.readUInt16LE(p + 4), at = { part: b.readUInt16LE(p + 6), from: b.readUInt32LE(p + 8), size: b.readUInt32LE(p + 12) }; p += 18 + pre;
  const own = ext === 'vtex_c' && FOLDERS.test(dir) && !name.endsWith('_small_png') && name.match(/^(.+)_png$/)?.[1];
  if (own && WANTED.test(own)) files.push({ name: own, ...at });
}
// The picture inside a file: a PNG, or for the coins since 2025 bare pixels in two sizes, the smaller first, each packed as an LZ4 block.
function picture(raw) {
  const png = raw.indexOf(Buffer.from('89504e470d0a1a0a', 'hex')); if (png >= 0) return { as: ['-f', 'png_pipe'], bytes: raw.subarray(png) };
  const list = 8 + raw.readUInt32LE(8); let at = 0;
  for (let i = 0; i < raw.readUInt32LE(12); i++) { const e = list + i * 12; if (raw.toString('latin1', e, e + 4) === 'DATA') at = e + 4 + raw.readUInt32LE(e + 4); }
  const wide = raw.readUInt16LE(at + 20) / 2, high = raw.readUInt16LE(at + 22) / 2, out = Buffer.alloc(wide * high * 4);
  if (!at || raw[at + 26] !== 28 || raw[at + 27] !== 2) return null;                                           // 28: blue, green, red, clear
  let from = raw.readUInt32LE(0), n = 0;
  const more = short => { let all = short, x; if (short === 15) do { x = raw[from++]; all += x; } while (x === 255); return all; };
  while (n < out.length) {
    const token = raw[from++], plain = more(token >> 4); raw.copy(out, n, from, from + plain); from += plain; n += plain;
    if (n >= out.length) break;
    const back = raw.readUInt16LE(from); from += 2; if (!back || back > n) return null;
    for (let left = more(token & 15) + 4; left-- && n < out.length; n++) out[n] = out[n - back];
  }
  return { as: ['-f', 'rawvideo', '-pixel_format', 'bgra', '-video_size', wide + 'x' + high], bytes: out };
}
fs.mkdirSync(to, { recursive: true });
const todo = files.filter(f => !fs.existsSync(path.join(to, f.name + '.webp'))), odd = [];
function write(f) {
  const from = fs.openSync(path.join(game, 'pak01_' + String(f.part).padStart(3, '0') + '.vpk'), 'r'), raw = Buffer.alloc(f.size);
  fs.readSync(from, raw, 0, f.size, f.from); fs.closeSync(from);
  const found = picture(raw); if (!found) { odd.push(f.name); return null; }
  return new Promise((done, fail) => {
    const run = spawn('ffmpeg', ['-v', 'error', '-y', ...found.as, '-i', '-', '-frames:v', '1', '-vf', 'scale=128:96:force_original_aspect_ratio=decrease:flags=lanczos,format=yuva420p,pad=128:96:-1:-1:color=0x00000000', '-c:v', 'libwebp', '-quality', '82', '-compression_level', '6', path.join(to, f.name + '.webp')], { stdio: ['pipe', 'inherit', 'inherit'] });
    run.stdin.on('error', () => {}); run.on('error', fail).on('close', code => code ? fail(new Error(f.name)) : done()); run.stdin.end(found.bytes);
  });
}
Promise.all(Array.from({ length: 4 }, async () => { while (todo.length) await write(todo.shift()); }))
  .then(() => console.log(files.length + ' pictures' + (odd.length ? ', none in: ' + odd.join(' ') : ''))).catch(e => { console.error('Could not write ' + e.message); process.exit(1); });
