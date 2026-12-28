'use strict';
// The medal of the Premier season: its bars and colours, what the account adds, and that its files are there and whole.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const P = require('../engine/premier'), Player = require('../engine/player');
const file = name => path.join(__dirname, '../assets/premier/season-' + P.SEASON.number + name), day = d => Date.parse(d + 'T18:00:00Z');
const match = (d, won, more) => ({ at: day(d), mode: 'premier', map: 'Nuke', won: won ? 13 : 5, lost: won ? 5 : 13, ...more });

test('a bar stands for 25 wins, and there are five', () => {
  const at = wins => { const s = P.standing({ season: 5, rating: null, wins, at: 1 }, '2026-12-28'); return [s.bars, s.left, +s.part.toFixed(2)]; };
  assert.deepEqual([0, 24, 25, 38, 124, 125, 300].map(at), [[0, 25, 0], [0, 1, .96], [1, 25, 0], [1, 12, .52], [4, 1, .96], [5, 0, 0], [5, 0, 0]]);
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
test('the account counts the wins of this season, once each', () => {
  const now = day('2026-12-28'), first = { matches: [match('2026-12-27', true), match('2026-12-26', false), match('2026-12-20', true), match('2026-07-01', true), { ...match('2026-12-25', true), mode: 'competitive' }] };
  const a = P.follow(null, first, now); assert.deepEqual([a.wins, a.rating], [2, null]); assert.deepEqual(P.follow(a, first, now), a);
  // Old matches leave the list of the account; what was counted stays.
  const b = P.follow(a, { matches: [match('2026-12-28', true, { rating: 15200 })], rating: 14900 }, now + 1); assert.deepEqual([b.wins, b.rating], [3, 15200]);
  // A number typed in has everything up to then in it, and only later wins are added.
  const c = P.tell(b, 'wins', 61, now + 2); assert.equal(P.follow(c, first, now + 3).wins, 61); assert.equal(P.follow(c, { matches: [match('2027-01-02', true), match('2026-12-28', true)] }, day('2027-01-03')).wins, 62);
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
test('the shape, its metal and a picture of every colour and bar are there', () => {
  const b = zlib.gunzipSync(fs.readFileSync(file('.bin'))), [n, tris, , , plate] = [0, 2, 4, 6, 8].map(o => b.readUInt16LE(o)); assert.equal(b.length, 10 + (n * 6 + tris * 3) * 2); assert.ok(plate > 0 && plate < tris);
  let last = 0; for (let i = n * 6; i < n * 6 + tris * 3; i++) { last = (last + (b[10 + i] | b[10 + n * 6 + tris * 3 + i] << 8)) & 65535; assert.ok(last < n); }
  for (const x of ['.webp', '-0.webp', ...P.COLORS.flatMap((_, t) => Array.from({ length: P.BARS }, (_, i) => '-' + (t + 1) + (i + 1) + '.webp'))]) assert.ok(fs.existsSync(file(x)), x);
});
