// Writes a lighter copy of every medal picture beside it, in AVIF: the same picture at about half the size.
// The WebP stays the source, and the picture for browsers that do not know the format. Run it again after one of them changed:
//   node tools/pack-art.cjs        writes the copies that are missing or older than their picture
// It needs ffmpeg with libaom-av1 in the PATH.
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const dir = path.join(__dirname, '..', 'assets'), age = p => fs.existsSync(p) ? fs.statSync(p).mtimeMs : 0;
const todo = fs.readdirSync(dir).filter(f => /^medal-\d+-\d(-hd)?\.webp$/.test(f)).map(f => path.join(dir, f)).filter(p => age(p.replace('.webp', '.avif')) < age(p));

// Colour and transparency are taken over as the WebP holds them, plane by plane, so nothing is converted twice.
const TAGS = 'colorspace=smpte170m:color_primaries=bt709:color_trc=iec61966-2-1';
function pack(from) {
  const to = from.replace('.webp', '.avif'), [crf, clear, speed] = from.includes('-hd') ? [26, 28, 2] : [20, 24, 1];
  const args = ['-v', 'error', '-y', '-i', from, '-filter_complex', '[0:v]format=yuva420p,split[a][b];[a]format=yuv420p,setparams=' + TAGS + ':range=tv[c];[b]alphaextract,format=gray,setparams=' + TAGS + ':range=pc[d]',
    '-map', '[c]', '-map', '[d]', '-c:v', 'libaom-av1', '-still-picture', '1', '-cpu-used', speed, '-crf:v:0', crf, '-crf:v:1', clear, '-b:v', '0', to].map(String);
  return new Promise((done, fail) => spawn('ffmpeg', args, { stdio: 'inherit' }).on('error', fail).on('close', code => {
    if (code) return fail(new Error('ffmpeg could not write ' + path.basename(to)));
    console.log(path.basename(to), Math.round(fs.statSync(from).size / 1024) + ' → ' + Math.round(fs.statSync(to).size / 1024) + ' KB'); done();
  }));
}
(async () => { await Promise.all(Array.from({ length: 6 }, async () => { while (todo.length) await pack(todo.shift()); })); })().catch(e => { console.error(e.message); process.exit(1); });
