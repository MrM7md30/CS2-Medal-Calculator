'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../engine/calculator'), P = require('../engine/player');
const ID = '76561190000000001', raw = { id: ID, name: 'Player', level: 9, xp: 3219 };

test('an account is read from an ID or a link, and anything else is a name to look for', () => {
  for (const s of [ID, ' ' + ID + ' ', 'https://steamcommunity.com/profiles/' + ID + '/', 'steamcommunity.com/profiles/' + ID + '?l=german']) assert.equal(P.who(s), 'id/' + ID, s);
  for (const s of ['https://www.steamcommunity.com/id/Some_name-1/', 'id/Some_name-1']) assert.equal(P.who(s), 'name/Some_name-1', s);
  for (const s of ['', null, 'a', 'two words', 'Some_name-1', '../mission.json', 'https://example.com/id/me', 'steamcommunity.com/groups/x', '<b>', 'x'.repeat(33), 'id/a/b', '%2e%2e']) assert.equal(P.who(s), null, String(s));
  for (const [s, path] of [[' MrM7md30 ', 'MrM7md30'], ['two words', 'two%20words'], ['محمد', encodeURIComponent('محمد')], ['a/b?c#d', 'a%2Fb%3Fc%23d'], ['<b>', '%3Cb%3E']]) assert.equal(P.name(s), 'find/' + path, s);
  for (const s of ['', null, 'a', '..', '—', 'x'.repeat(33), 'https://example.com/id/me', 'steamcommunity.com/groups/x', 'id/a/b']) assert.equal(P.name(s), null, String(s));
});

test('an answer is checked value by value', () => {
  for (const bad of [null, 'x', {}, { ...raw, id: '1' }]) assert.equal(P.clean(bad), null);
  for (const odd of [{ ...raw, level: 41 }, { ...raw, xp: 5000 }, { ...raw, level: '9' }, { id: ID }]) assert.equal(P.clean(odd).level, null);
  const p = P.clean({ ...raw, name: 'a\u202eb\n', avatar: 'https://example.com/a.jpg', since: 1, medals: { 2025: { tier: 1, at: 'x' }, 2026: { tier: 2, at: 5 }, 2027: { tier: 9 }, x: { tier: 1 }, 2024: null }, shelf: [{ name: 'Coin', image: '/api/picture/a1.png' }, { name: 'Bad', image: '//example.com/a' }, { name: 'Up', image: '/api/../a' }],
    matches: [{ at: 1, mode: 'premier', map: 'Nuke', won: 13, lost: 4 }, { at: 3, mode: 'competitive', map: 'Mirage', won: 5, lost: 13 }, { at: 2, mode: 'casual', won: 1, lost: 1 }, { at: 2, mode: 'premier', won: -1, lost: 1 }] });
  assert.equal(p.name, 'ab'); assert.equal(p.avatar, null); assert.equal(p.since, null); assert.deepEqual(p.medals, { 2025: { tier: 1, at: null }, 2026: { tier: 2, at: 5 } });
  assert.deepEqual(p.shelf.map(x => x.name), ['Coin']); assert.deepEqual(p.matches.map(m => m.at), [3, 1]);
  assert.equal(P.clean({ ...raw, level: 40, xp: 12 }).xp, 0);
  assert.equal(P.clean(raw).medals, null); assert.equal(P.clean(raw).matches, null);
});

test('a week of matches adds up as the tracker would log it', () => {
  const rounds = [13, 9, 13, 6, 13, 8, 13, 11, 5, 7], matches = rounds.map((won, i) => ({ at: 100 + i, mode: 'premier', map: '', won, lost: won === 13 ? 7 : 13 })).reverse();
  const s = P.sum([...matches, { at: 5, mode: 'premier', map: '', won: 13, lost: 0 }], 100, 200);
  assert.equal(s.count, 11); assert.equal(s.week.length, 10); assert.ok(Math.abs(s.average - 111 / 11) < 1e-9); assert.ok(Math.abs(s.share - 5 / 11) < 1e-9);
  assert.equal(s.xp, C.fromBase(98 * 30)); assert.equal(s.week.at(-1).gain, 1560); assert.equal(s.week.at(-1).rate, 4);
  assert.deepEqual(P.sum([], 0, 1), { count: 0, average: 0, share: 0, week: [], xp: 0 });
  assert.equal(P.toCap(0, 300), 21); assert.equal(P.toCap(C.WEEK_CAP, 300), 0); assert.equal(P.toCap(0, 0), 0);
});

const DAY = 864e5, W0 = Date.parse('2027-01-13T02:00:00Z'), game = (at, won = 10, mode = 'premier') => ({ at, mode, map: '', won, lost: 13 }), list = (...m) => m.sort((a, b) => b.at - a.at);
const base = { id: ID, level: null, xp: null };

test('Wingman gives XP and stays out of the averages', () => {
  const s = P.sum(list(game(W0 + 1), game(W0 + 2, 9, 'wingman')), W0, W0 + DAY);
  assert.equal(s.count, 1); assert.equal(s.average, 10); assert.equal(s.xp, 4 * 300 + 4 * 135);
});

test('the multiplier starts again with every week', () => {
  const many = Array.from({ length: 10 }, (_, i) => game(W0 - 7 * DAY + i + 1, 13)), one = game(W0 + 1);
  const week = P.sum(list(...many), W0 - 7 * DAY, W0).xp;
  assert.equal(P.gained(list(...many, one), 0, W0, W0 + 2), week + 1200);
  assert.equal(P.gained(list(...many, one), W0 - 7 * DAY + 9.5, W0, W0 + 2), P.gained(list(...many), 0, W0, W0) - P.gained(list(...many.slice(0, 9)), 0, W0, W0) + 1200, 'a match counts at its place in the week');
});

test('the level is counted on from the last service medal, or from what the player wrote down', () => {
  const now = W0 + 6 * DAY, issued = Date.parse('2027-01-14T00:00:00Z'), old = game(issued - 5 * DAY), m = [old, game(issued + 2 * DAY), game(issued + 3 * DAY)];
  const p = { ...base, medals: { 2026: { tier: 1, at: issued - 90 * DAY }, 2027: { tier: 1, at: issued } }, matches: list(...m) };
  assert.deepEqual(P.place(p, null, W0, now), { level: 1, xp: 2400, by: 'medal', since: issued });
  assert.equal(P.place({ ...p, matches: list(...m.slice(1)) }, null, W0, now), null, 'the matches do not reach back to the medal');
  assert.equal(P.place({ ...p, matches: null }, null, W0, now), null); assert.equal(P.place({ ...p, medals: null }, null, W0, now), null); assert.equal(P.place({ ...p, medals: {} }, null, W0, now), null);
  const told = P.own({ id: ID, level: 9, xp: 4000, at: issued + 2.5 * DAY, year: 2027, tier: 1 }, ID);
  assert.deepEqual(P.place(p, told, W0, now), { level: 10, xp: 200, by: 'told', since: told.at });
  assert.deepEqual(P.place({ ...p, matches: null }, told, W0, now), { level: 9, xp: 4000, by: 'told', since: told.at }, 'without matches it stays as written');
  assert.equal(P.place(p, { ...told, at: issued - DAY, level: 39 }, W0, now).by, 'medal', 'a newer medal starts again at level 1');
  assert.equal(P.place(p, { ...told, at: issued + 1, level: 40, xp: 0 }, W0, now).by, 'medal');
  assert.deepEqual(P.place(p, { ...told, level: 39, xp: 4999 }, W0, now), { level: 40, xp: 0, by: 'told', since: told.at });
  const lots = Array.from({ length: 1500 }, (_, i) => game(issued - 80 * DAY + i * 1.4 * 36e5, 13));
  assert.equal(P.place({ ...base, medals: { 2026: { tier: 1, at: issued - 79 * DAY } }, matches: list(...lots) }, null, W0, now), null, 'a full level is never a guess');
  assert.equal(P.place({ ...p, level: 5, xp: 6 }, told, W0, now).by, 'server');
});

test('what the player wrote down belongs to one account and one season', () => {
  const told = { id: ID, level: 3, xp: 5, at: 1, year: 2027, tier: 2 };
  assert.equal(P.own(told, '76561190000000002'), null); for (const bad of [null, 'x', { ...told, level: 0 }, { ...told, xp: 5000 }, { ...told, tier: 7 }, { ...told, at: '1' }]) assert.equal(P.own(bad, ID), null);
  assert.equal(P.tier({ medals: null }, told, 2027), 2); assert.equal(P.tier({ medals: null }, told, 2028), 0); assert.equal(P.tier({ medals: {} }, told, 2027), 0); assert.equal(P.tier({ medals: { 2027: { tier: 3 } } }, told, 2027), 3);
});
