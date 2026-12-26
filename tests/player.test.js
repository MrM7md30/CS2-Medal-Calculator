'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../engine/calculator'), P = require('../engine/player');
const ID = '76561190000000001', raw = { id: ID, name: 'Player', level: 9, xp: 3219 };

test('an account is read from an ID, a link or a custom name, and from nothing else', () => {
  for (const s of [ID, ' ' + ID + ' ', 'https://steamcommunity.com/profiles/' + ID + '/', 'steamcommunity.com/profiles/' + ID + '?l=german']) assert.equal(P.who(s), 'id/' + ID, s);
  for (const s of ['Some_name-1', 'https://www.steamcommunity.com/id/Some_name-1/', 'id/Some_name-1']) assert.equal(P.who(s), 'name/Some_name-1', s);
  for (const s of ['', null, 'a', 'two words', '../mission.json', 'https://example.com/id/me', 'steamcommunity.com/groups/x', '<b>', 'x'.repeat(33), 'id/a/b', '%2e%2e']) assert.equal(P.who(s), null, String(s));
});

test('an answer is checked value by value', () => {
  for (const bad of [null, 'x', {}, { ...raw, id: '1' }, { ...raw, level: 41 }, { ...raw, xp: 5000 }, { ...raw, level: '9' }]) assert.equal(P.clean(bad), null);
  const p = P.clean({ ...raw, name: 'a\u202eb\n', avatar: 'https://example.com/a.jpg', since: 1, tiers: { 2026: 2, 2027: 9, x: 1 }, shelf: [{ name: 'Coin', image: '/api/picture/a1.png' }, { name: 'Bad', image: '//example.com/a' }, { name: 'Up', image: '/api/../a' }],
    matches: [{ at: 1, mode: 'premier', map: 'Nuke', won: 13, lost: 4 }, { at: 3, mode: 'competitive', map: 'Mirage', won: 5, lost: 13 }, { at: 2, mode: 'casual', won: 1, lost: 1 }, { at: 2, mode: 'premier', won: -1, lost: 1 }] });
  assert.equal(p.name, 'ab'); assert.equal(p.avatar, null); assert.equal(p.since, null); assert.deepEqual(p.tiers, { 2026: 2 });
  assert.deepEqual(p.shelf.map(x => x.name), ['Coin']); assert.deepEqual(p.matches.map(m => m.at), [3, 1]);
  assert.equal(P.clean({ ...raw, level: 40, xp: 12 }).xp, 0);
});

test('a week of matches adds up as the tracker would log it', () => {
  const rounds = [13, 9, 13, 6, 13, 8, 13, 11, 5, 7], matches = rounds.map((won, i) => ({ at: 100 + i, mode: 'premier', map: '', won, lost: won === 13 ? 7 : 13 })).reverse();
  const s = P.sum([...matches, { at: 5, mode: 'premier', map: '', won: 13, lost: 0 }], 100, 200);
  assert.equal(s.count, 11); assert.equal(s.week.length, 10); assert.ok(Math.abs(s.average - 111 / 11) < 1e-9); assert.ok(Math.abs(s.share - 5 / 11) < 1e-9);
  assert.equal(s.xp, C.fromBase(98 * 30)); assert.equal(s.week.at(-1).gain, 1560); assert.equal(s.week.at(-1).rate, 4);
  assert.deepEqual(P.sum([], 0, 1), { count: 0, average: 0, share: 0, week: [], xp: 0 });
  assert.equal(P.toCap(0, 300), 21); assert.equal(P.toCap(C.WEEK_CAP, 300), 0); assert.equal(P.toCap(0, 0), 0);
});
