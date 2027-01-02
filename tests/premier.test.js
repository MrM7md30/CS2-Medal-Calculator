'use strict';
// The medal of the Premier season: its bars and colours, what the account adds, and that its files are there and whole.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const P = require('../engine/premier'), Player = require('../engine/player');
const file = name => path.join(__dirname, '../assets/premier/season-' + P.SEASON.number + name), day = d => Date.parse(d + 'T18:00:00Z');
const match = (d, won, more) => ({ at: day(d), mode: 'premier', map: 'Nuke', won: won ? 13 : 5, lost: won ? 5 : 13, ...more });

test('a bar stands for 25 wins, and there are five', () => {
  const at = wins => { const s = P.standing({ season: 5, rating: null, wins, at: 1 }, '2026-12-28'); return [s.bars, s.left]; };
  assert.deepEqual([0, 24, 25, 38, 124, 125, 300].map(at), [[0, 25], [0, 1], [1, 25], [1, 12], [4, 1], [5, 0], [5, 0]]);
});
test('the colour follows the rating in steps of 5,000', () => {
  const at = rating => { const s = P.standing({ season: 5, rating, wins: 0, at: 0 }, '2026-12-28'); return [s.tier, s.more]; };
  assert.deepEqual([null, 1, 4999, 5000, 18420, 29999, 30000, 41000].map(at), [[null, 0], [0, 4999], [0, 1], [1, 5000], [3, 1580], [5, 1], [6, 0], [6, 0]]);
  assert.equal(P.COLORS.length, 7);
});
test('the season ends on the day Valve gave', () => {
  const at = today => { const s = P.standing(null, today); return [s.days, s.over]; };
  assert.deepEqual(['2026-12-28', '2027-01-11', '2027-01-12'].map(at), [[14, false], [0, false], [-1, true]]);
  assert.match(P.SEASON.news, /^https:\/\/store\.steampowered\.com\/news\/app\/730\/view\/\d+$/);
});
test('once the season has ended, its medal is one of the badges there are', () => {
  const of = (season, names = []) => Player.tally(names.map(name => ({ name, image: '' })), 2027, season).by.premier, { name, number } = P.SEASON;
  assert.equal(of('').total, number - 1, 'every earlier season is in the list of engine/player.js: with a new SEASON the one that ended goes in');
  assert.deepEqual([of(name).have, of(name).total, of(name).missing[0]], [0, number, name]); assert.deepEqual([of(name, ['Premier ' + name + ' Medal']).have, of('', ['Premier ' + name + ' Medal']).have], [1, 1]);
  assert.ok(fs.existsSync(path.join(__dirname, '../assets/badges', Player.art('premier', name))), 'and it has its picture');
});
test('the account counts the wins of this season, once each', () => {
  const now = day('2026-12-28'), first = { matches: [match('2026-12-27', true), match('2026-12-26', false), match('2026-12-20', true), match('2026-07-01', true), { ...match('2026-12-25', true), mode: 'competitive' }] };
  const a = P.follow(null, first, now); assert.deepEqual([a.wins, a.rating], [2, null]); assert.deepEqual(P.follow(a, first, now), a);
  // Old matches leave the list of the account; what was counted stays.
  const b = P.follow(a, { matches: [match('2026-12-28', true, { rating: 15200 })], rating: 14900 }, now + 1); assert.deepEqual([b.wins, b.rating], [3, 15200]);
  // A number typed in has everything up to then in it, and only later wins are added.
  const c = P.tell(b, 'wins', 61, now + 2); assert.equal(P.follow(c, first, now + 3).wins, 61); assert.equal(P.follow(c, { matches: [match('2027-01-02', true), match('2026-12-28', true)] }, day('2027-01-03')).wins, 62);
  // A match can come in after a later one. It counts once, unless the player wrote the number down after it or the page never saw as far back.
  const win = h => match('2026-12-28', true, { at: now + h * 36e5 }), seen = [win(1).at, win(4).at], k = P.follow(P.follow(null, first, now), { matches: [win(4), win(1)] }, now + 1e8, [win(1).at]); assert.equal(k.wins, 4);
  const late = P.follow(k, { matches: [win(4), win(2), win(1), win(-9)] }, now + 1e8, seen); assert.equal(late.wins, 5); assert.equal(P.follow(late, { matches: [win(4), win(2), win(1)] }, now + 1e8, [...seen, win(2).at]).wins, 5); assert.equal(P.follow(k, { matches: [win(4), win(2), win(1)] }, now + 1e8).wins, 4);
  assert.equal(P.follow(P.tell(k, 'wins', 61, now + 2e7), { matches: [win(4), win(2), win(1)] }, now + 1e8, seen).wins, 61); assert.deepEqual(P.clean(late), late); assert.equal('said' in P.clean({ ...late, said: '1' }), false);
  // A rating typed in first says nothing about the wins.
  assert.equal(P.follow(P.tell(null, 'rating', 9000, now), first, now).wins, 2); assert.equal(P.tell(c, 'rating', 0, now).rating, null);
  assert.equal(P.follow(null, { matches: [match('2027-01-20', true)] }, day('2027-01-21')), null); assert.equal(P.follow(null, { matches: null, rating: 20000 }, now), null);
});
test('what is kept is checked, and another season starts empty', () => {
  const ok = { season: 5, rating: 18420, wins: 38, at: 1 }; assert.deepEqual(P.clean({ ...ok, more: '<b>' }), ok);
  for (const bad of [null, 'x', [], { ...ok, season: 4 }, { ...ok, wins: '38' }, { ...ok, wins: -1 }, { ...ok, at: 1.5 }]) assert.equal(P.clean(bad), null);
  assert.equal(P.clean({ ...ok, rating: '<img>' }).rating, null);
  const p = Player.clean({ id: '76561190000000001', name: 'x', rating: 1e9, matches: [match('2026-12-27', true, { rating: 15200 }), match('2026-12-26', true, { rating: 'x' }), { ...match('2026-12-25', true, { rating: 14 }) }] });
  assert.equal(p.rating, null); assert.deepEqual(p.matches.map(m => m.rating), [15200, undefined, undefined]);
});
test('the shape is built whole, and there is a picture of every colour and bar', () => {
  require('../medals/coin'); const { v, index } = globalThis.LvlCoin.build(), n = v.length / 9, all = Array.from({ length: n }, (_, i) => [...v.slice(i * 9, i * 9 + 9)]), [WALL, FACE, CELL, REAR] = [1, 3, 6, 7];
  assert.ok(n > 2000 && n < 65536 && index.length % 3 === 0 && new Set(index).size === n && Math.max(...index) < n); assert.ok(v.every(Number.isFinite));
  for (const [x, y, z, a, b, c] of all) { assert.ok(Math.abs(x) < 5.43 && Math.abs(y) < 4.45 && z > -.93 && z < .78, [x, y, z].join()); assert.ok(Math.abs(Math.hypot(a, b, c) - 1) < .001); }
  assert.deepEqual([...new Set(all.map(p => p[8]))].sort(), [0, 1, 2, 3, 4, 5, 6, 7]);
  // Every bar runs from 0 at its lower end to 1 at its upper one: the pen draws along that.
  for (let i = 0; i < P.BARS; i++) { const t = all.filter(p => p[8] === CELL && Math.round(p[7]) === i).map(p => p[6]); assert.ok(Math.min(...t) >= 0 && Math.min(...t) < .05 && Math.max(...t) <= 1 && Math.max(...t) > .95, 'bar ' + i); }
  // Every triangle looks the way its corners say. The faces of the number leave no gap, and the back, its text the right way round, has none either.
  let number = 0, back = 0;
  for (let k = 0; k < index.length; k += 3) {
    const [a, b, c] = [0, 1, 2].map(j => all[index[k + j]]), u = b.map((x, j) => x - a[j]), w = c.map((x, j) => x - a[j]), g = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    assert.ok(g[0] * a[3] + g[1] * a[4] + g[2] * a[5] >= -1e-6); assert.ok(a[8] === b[8] && b[8] === c[8]);
    if (a[8] === FACE) number += g[2] / 2; if (a[8] === REAR) { back -= g[2] / 2; for (const p of [a, b, c]) assert.ok(Math.abs(p[6] - (.5 - p[0] / 10.84)) < .001 && Math.abs(p[7] - (.5 + p[1] / 8.88)) < .001); }
  }
  assert.ok(number > 7 && number < 12, 'the faces of the number: ' + number); assert.ok(back > 38 && back < 48, 'the back: ' + back); assert.ok(all.some(p => p[8] === WALL));
  for (const x of ['-0.webp', ...P.COLORS.flatMap((_, t) => Array.from({ length: P.BARS }, (_, i) => '-' + (t + 1) + (i + 1) + '.webp'))]) assert.ok(fs.existsSync(file(x)), x);
});
test('what stands on the back is there in all eight languages', () => {
  require('../i18n'); const all = Object.entries(globalThis.LVL_I18N); assert.equal(all.length, 8);
  for (const [lang, T] of all) { assert.ok(T.prSeason.includes('{n}') && T.prFrom.includes('{d}') && T.prTo.includes('{d}') && T.prFlip, lang); assert.ok([T.prSeason, T.prFrom, T.prTo].every(x => x.length < 20), lang + ' fits on the plate'); }
});
test('every bar has its sound of the game, and the files are light', () => {
  for (const name of ['line', ...Array.from({ length: P.BARS }, (_, i) => 'bar-' + (i + 1))]) { const size = fs.statSync(path.join(__dirname, '../assets/sounds/' + name + '.mp3')).size; assert.ok(size > 3000 && size < 30000, name + ' ' + size); }
});
test('a completed bar is drawn once, and the bars follow each other', () => {
  require('../medals/coin'); const { pen } = globalThis.LvlCoin, seen = [], tell = { line: i => seen.push('line ' + i), struck: i => seen.push('struck ' + i) }, run = (p, s, n) => { for (let i = 0; i < n; i++) p.move(s, .05); };
  const p = pen(tell); run(p, { bars: 0 }, 60); assert.deepEqual([p.done, seen, p.moving()], [[0, 0, 0, 0, 0], [], false]); run(p, { bars: 1 }, 60); assert.deepEqual(seen.splice(0), ['line 0', 'struck 0']); assert.deepEqual(p.done, [1, 0, 0, 0, 0]); assert.equal(p.moving(), false);
  // The 50th win: the second bar grows from its lower end, and nothing of it was there before.
  p.move({ bars: 2 }, .05); assert.ok(p.done[1] > 0 && p.done[1] < .1 && p.moving()); run(p, { bars: 2 }, 60); assert.deepEqual(seen.splice(0), ['line 1', 'struck 1']);
  // Three at once go one after the other, and taking wins away makes no sound.
  run(p, { bars: 5 }, 90); assert.deepEqual(seen.splice(0), ['line 2', 'line 3', 'struck 2', 'line 4', 'struck 3', 'struck 4']); run(p, { bars: 0 }, 90); assert.deepEqual([seen, p.done, p.moving()], [[], [0, 0, 0, 0, 0], false]);
  // Without motion everything stands there at once. Nothing is drawn before the medal is in view.
  const q = pen({ ...tell, still: true }); q.move({ bars: 3 }, 0); assert.deepEqual([q.done, seen], [[1, 1, 1, 0, 0], []]); q.move({ bars: 4 }, 0); assert.deepEqual(seen.splice(0), ['struck 3']);
  let view = false; const r = pen({ ...tell, seen: () => view }); run(r, { bars: 1 }, 60); assert.deepEqual([r.done[0], seen], [0, []]); view = true; run(r, { bars: 1 }, 60); assert.equal(r.done[0], 1);
});
