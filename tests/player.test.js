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

test('the level is counted on from what the player wrote down, never guessed', () => {
  const now = W0 + 6 * DAY, issued = Date.parse('2027-01-14T00:00:00Z'), old = game(issued - 5 * DAY), m = [old, game(issued + 2 * DAY), game(issued + 3 * DAY)];
  const p = { ...base, medals: { 2026: { tier: 1, at: issued - 90 * DAY }, 2027: { tier: 1, at: issued } }, matches: list(...m) };
  assert.equal(P.place(p, null, W0, now), null, 'missions and other modes are not among the matches');
  const told = P.own({ id: ID, level: 9, xp: 4000, at: issued + 2.5 * DAY, year: 2027, tier: 1 }, ID);
  assert.deepEqual(P.place(p, told, W0, now), { level: 10, xp: 200, by: 'told', since: told.at });
  assert.deepEqual(P.place({ ...p, matches: null }, told, W0, now), { level: 9, xp: 4000, by: 'told', since: told.at }, 'without matches it stays as written');
  assert.equal(P.place(p, { ...told, at: issued - DAY, level: 39 }, W0, now), null, 'a newer medal starts again at level 1');
  assert.equal(P.place(p, { ...told, at: issued + 1, level: 40, xp: 0 }, W0, now), null);
  assert.deepEqual(P.place(p, { ...told, level: 39, xp: 4999 }, W0, now), { level: 40, xp: 0, by: 'told', since: told.at });
  assert.equal(P.place({ ...p, level: 5, xp: 6 }, told, W0, now).by, 'server');
});

test('what the player wrote down belongs to one account and one season', () => {
  const told = { id: ID, level: 3, xp: 5, at: 1, year: 2027, tier: 2 };
  assert.equal(P.own(told, '76561190000000002'), null); for (const bad of [null, 'x', { ...told, level: 0 }, { ...told, xp: 5000 }, { ...told, tier: 7 }, { ...told, at: '1' }]) assert.equal(P.own(bad, ID), null);
  assert.equal(P.tier({ medals: null }, told, 2027), 2); assert.equal(P.tier({ medals: null }, told, 2028), 0); assert.equal(P.tier({ medals: {} }, told, 2027), 0); assert.equal(P.tier({ medals: { 2027: { tier: 3 } } }, told, 2027), 3);
});

test('badges are sorted into the groups of the game by their names', () => {
  const names = ['Loyalty Badge', 'Dust II Pin', 'Genuine Dust II Pin', '2025 Service Medal', 'Cologne 2026 Silver Coin', 'Premier Season Three Medal', 'Silver Operation Breakout Coin', '2026 Service Medal', 'Champion at DreamHack 2014', '5 Year Veteran Coin', 'Museum Map Coin', 'Something New'];
  const shelf = P.clean({ ...raw, shelf: names.map(name => ({ name, image: '/api/picture/a1.png' })) }).shelf, got = P.kinds(shelf);
  assert.deepEqual(got.map(g => [g.kind, g.items.map(x => x.name)]), [['service', ['2026 Service Medal', '2025 Service Medal']], ['premier', ['Premier Season Three Medal']], ['major', ['Cologne 2026 Silver Coin']], ['operation', ['Silver Operation Breakout Coin']],
    ['trophy', ['Champion at DreamHack 2014']], ['pin', ['Dust II Pin']], ['genuine', ['Genuine Dust II Pin']], ['map', ['Museum Map Coin']], ['badge', ['Loyalty Badge', '5 Year Veteran Coin', 'Something New']]]);
  assert.deepEqual(P.kinds([]), []);
});

test('a ban and a streak are said only when the server is sure', () => {
  for (const [vac, told] of [[true, true], [false, false], [undefined, null], ['1', null]]) assert.equal(P.clean({ ...raw, vac }).vac, told);
  for (const [streak, told] of [[3, 3], [0, 0], [null, 0], [-1, 0], ['3', 0]]) assert.equal(P.clean({ ...raw, streak }).streak, told);
  assert.equal(P.clean({ ...raw, closed: true }).closed, true); assert.equal(P.clean(raw).closed, false);
});

test('a collection is counted against what there is to collect', () => {
  const of = names => P.tally(P.clean({ ...raw, shelf: names.map(name => ({ name, image: '/api/picture/a1.png' })) }).shelf, 2026);
  const none = of([]);
  assert.deepEqual([none.have, none.total], [0, 136]);
  assert.deepEqual(Object.entries(none.by).map(([k, g]) => k + g.total), ['service11', 'premier4', 'major26', 'operation11', 'pin45', 'genuine34', 'badge5']);
  const some = of(['2025 Service Medal', '2026 Service Medal', 'Cologne 2016 Fantasy Trophy', "Silver Kraków 2017 Pick'Em Trophy", 'Operation Riptide Challenge Coin', 'Diamond Operation Hydra Coin', 'Genuine Inferno 2 Pin', 'Guardian Pin', '5 Year Veteran Coin', 'Somewhere 2030 Gold Coin', 'Museum Map Coin']);
  assert.deepEqual([some.by.service.have, some.by.service.total], [2, 12], 'the medal of the running year counts only for those who hold it');
  assert.ok(!some.by.major.missing.includes('Krakow 2017') && !some.by.major.missing.includes('Cologne 2016 Fantasy') && some.by.major.missing.includes('Cologne 2016'));
  assert.deepEqual([some.by.major.have, some.by.major.total], [3, 27], 'a new event counts for its holder');
  assert.equal(some.by.operation.have, 2); assert.deepEqual([some.by.genuine.have, some.by.pin.have, some.by.badge.have], [1, 1, 1]);
  assert.ok(some.by.genuine.missing.includes('Inferno') && some.by.pin.missing.includes('Guardian 2'));
});

test('two players are scored line by line, and an unknown figure gives no point', () => {
  const now = Date.UTC(2026, 11, 27), at = (won, lost) => ({ at: now - 36e5, won, lost, mode: 'premier', map: 'Dust II' });
  const player = more => ({ medals: {}, shelf: [], streak: 0, matches: [], ...more }), medal = { name: '2026 Service Medal', image: '/api/picture/a1.png' };
  const v = P.versus(player({ matches: [at(13, 5)], shelf: [medal] }), player({ matches: [at(8, 13)], streak: 4 }), now - 864e5, now);
  assert.deepEqual(v.rows.map(r => [r.key, r.a, r.b]), [['rounds', 13, 8], ['share', 100, 0], ['week', v.rows[2].a, v.rows[2].b], ['streak', null, 4], ['service', 1, 0], ['all', 1, 0]]);
  assert.ok(v.rows[2].a > v.rows[2].b); assert.deepEqual([v.a, v.b], [5, 0]);
  assert.deepEqual(P.versus(player({ medals: null, matches: null }), player({}), now - 864e5, now), { rows: [{ key: 'week', a: null, b: 0 }, { key: 'service', a: null, b: 0 }, { key: 'all', a: null, b: 0 }], a: 0, b: 0 });
});
