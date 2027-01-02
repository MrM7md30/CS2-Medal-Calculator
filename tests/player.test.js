'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../engine/calculator'), P = require('../engine/player');
const ID = '76561190000000001', raw = { id: ID, name: 'Player', level: 9, xp: 3219, read: 1e12 };

test('an account is read from an ID or a link, and anything else is a name to look for', () => {
  for (const s of [ID, ' ' + ID + ' ', 'https://steamcommunity.com/profiles/' + ID + '/', 'steamcommunity.com/profiles/' + ID + '?l=german', 'https://steamcommunity.com/profiles/' + ID + '/inventory/#730', 'lvlcs2.com/p/' + ID, 'https://csxp.gg/players/' + ID, 'https://leetify.com/app/profile/' + ID]) assert.equal(P.who(s), 'id/' + ID, s);
  for (const s of ['https://www.steamcommunity.com/id/Some_name-1/', 'id/Some_name-1', 'https://steamcommunity.com/id/Some_name-1/friends?l=german']) assert.equal(P.who(s), 'name/Some_name-1', s);
  for (const s of ['', null, 'a', 'two words', 'Some_name-1', '../mission.json', 'https://example.com/id/me', 'steamcommunity.com/groups/x', '<b>', 'x'.repeat(33), 'id/a/b', '%2e%2e', ID + '1', 'x' + ID, 'two words/' + ID, 'https://example.com/?' + ID]) assert.equal(P.who(s), null, String(s));
  for (const [s, path] of [[' MrM7md30 ', 'MrM7md30'], ['two words', 'two%20words'], ['محمد', encodeURIComponent('محمد')], ['a/b?c#d', 'a%2Fb%3Fc%23d'], ['<b>', '%3Cb%3E']]) assert.equal(P.name(s), 'find/' + path, s);
  for (const s of ['', null, 'a', '..', '—', 'x'.repeat(33), 'https://example.com/id/me', 'steamcommunity.com/groups/x', 'id/a/b']) assert.equal(P.name(s), null, String(s));
});

test('an answer is checked value by value', () => {
  for (const bad of [null, 'x', {}, { ...raw, id: '1' }]) assert.equal(P.clean(bad), null);
  for (const odd of [{ ...raw, level: 41 }, { ...raw, xp: 5000 }, { ...raw, level: '9' }, { ...raw, read: undefined }, { ...raw, read: '1' }, { id: ID }]) assert.equal(P.clean(odd).level, null);
  const p = P.clean({ ...raw, name: 'a\u202eb\n', avatar: 'https://example.com/a.jpg', since: 1, medals: { 2025: { tier: 1, at: 'x' }, 2026: { tier: 2, at: 5 }, 2027: { tier: 9 }, x: { tier: 1 }, 2024: null }, shelf: [{ name: 'Coin', image: '/api/picture/a1.png' }, { name: 'Bad', image: '//example.com/a' }, { name: 'Up', image: '/api/../a' }],
    matches: [{ at: 1, mode: 'premier', map: 'Nuke', won: 13, lost: 4 }, { at: 3, mode: 'competitive', map: 'Mirage', won: 5, lost: 13 }, { at: 2, mode: 'casual', won: 1, lost: 1 }, { at: 2, mode: 'premier', won: -1, lost: 1 }] });
  assert.equal(p.name, 'ab'); assert.equal(P.clean({ ...raw, name: 'a' + '😀'.repeat(40) }).name, 'a' + '😀'.repeat(31), 'no letter is cut in half'); assert.equal(p.avatar, null); assert.equal(p.since, null); assert.deepEqual(p.medals, { 2025: { tier: 1, at: null }, 2026: { tier: 2, at: 5 } });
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
  // What csxp.gg read in the game stands from that moment on, until something newer is known.
  const seen = { ...p, level: 5, xp: 6, read: told.at + 1 }, later = Math.round(P.gained(p.matches, seen.read, W0, now));
  assert.deepEqual(P.place(seen, told, W0, now), { level: 5 + Math.floor((6 + later) / 5000), xp: (6 + later) % 5000, by: 'read', since: seen.read });
  assert.deepEqual(P.place(seen, null, W0, now), P.place(seen, told, W0, now), 'for a player nobody wrote a level down for');
  assert.equal(P.place({ ...seen, read: told.at }, told, W0, now).by, 'told'); assert.equal(P.reading(seen, { ...told, read: seen.read }), null, 'each reading is taken once');
  assert.equal(P.place({ ...seen, level: 39, read: issued - 1 }, null, W0, now), null, 'read before the newest medal'); assert.equal(P.reading(p, told), null);
  assert.equal(P.own({ ...told, read: seen.read }, ID).read, seen.read); assert.equal(P.own({ ...told, read: 'x' }, ID).read, undefined);
  assert.equal(P.tier({ medals: null, service: { year: 2027, tier: 2 } }, null, 2027), 2); assert.equal(P.tier({ medals: {}, service: { year: 2027, tier: 2 } }, null, 2027), 0, 'an open inventory knows better');
  assert.deepEqual(P.clean({ ...raw, service: { year: 2026, tier: 2 } }).service, { year: 2026, tier: 2 }); assert.equal(P.clean({ ...raw, service: { year: 2026, tier: 7 } }).service, null);
  // A medal taken after the level was written down starts it again, once.
  const calm = { ...p, matches: null }, high = { ...told, level: 39, xp: 4600, at: issued - DAY, seen: [] }, fresh = { level: 1, xp: 0, medal: issued };
  assert.deepEqual(P.restart(calm, high, W0, now), fresh); assert.deepEqual(P.restart(calm, { ...high, medal: 0 }, W0, now), fresh);
  assert.equal(P.restart(p, high, W0, now).level * 5000 + P.restart(p, high, W0, now).xp, 5000 + Math.round(P.gained(p.matches, issued + DAY - 1, W0, now)), 'with the matches of the days after it');
  assert.equal(P.restart(calm, { ...high, medal: issued }, W0, now), null, 'once for each medal');
  assert.equal(P.restart(calm, { ...high, at: issued + DAY }, W0, now), null, 'written down after the medal');
  assert.deepEqual(P.restart(calm, { ...high, at: issued + 1, medal: 0 }, W0, now), fresh, 'the same day, before the medal');
  assert.equal(P.restart(calm, { ...high, at: issued + 1, medal: 0, level: 2 }, W0, now), null, 'the same day, after it');
  assert.equal(P.restart(calm, { ...high, at: issued + 1 }, W0, now), null, 'kept by an earlier version: nobody knows which');
  assert.equal(P.restart({ ...calm, medals: null }, high, W0, now), null); assert.equal(P.restart(calm, null, W0, now), null);
  const kept = P.own({ ...high, ...fresh, at: issued + 1, id: ID }, ID); assert.equal(kept.medal, issued); assert.equal(P.own({ ...high, medal: 'x' }, ID).medal, undefined);
  assert.equal(P.place(calm, { ...kept, level: 40, xp: 0 }, W0, now).level, 40, 'a level that grew to 40 after the medal is known');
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

test('every badge to collect has its picture on the site', () => {
  const by = P.tally([], 2027).by, fs = require('node:fs'), path = require('node:path');
  for (const [kind, g] of Object.entries(by)) if (kind !== 'service') for (const x of g.missing) assert.ok(fs.existsSync(path.join(__dirname, '..', 'assets', 'badges', P.art(kind, x))), kind + ': ' + x + ' has no picture ' + P.art(kind, x));
});

test('two players are scored line by line, and an unknown figure gives no point', () => {
  const now = Date.UTC(2026, 11, 27), at = (won, lost) => ({ at: now - 36e5, won, lost, mode: 'premier', map: 'Dust II' });
  const player = more => ({ medals: {}, shelf: [], streak: 0, matches: [], ...more }), medal = { name: '2026 Service Medal', image: '/api/picture/a1.png' };
  const v = P.versus(player({ matches: [at(13, 5)], shelf: [medal] }), player({ matches: [at(8, 13)], streak: 4 }), [1560.4, 960]);
  assert.deepEqual(v.rows.map(r => [r.key, r.a, r.b]), [['rounds', 13, 8], ['share', 100, 0], ['week', 1560, 960], ['streak', null, 4], ['service', 1, 0], ['all', 1, 0]]);
  assert.deepEqual([v.a, v.b], [5, 0]);
  assert.deepEqual(P.versus(player({ medals: null, matches: null }), player({}), [null, 0]), { rows: [{ key: 'week', a: null, b: 0 }, { key: 'service', a: null, b: 0 }, { key: 'all', a: null, b: 0 }], a: 0, b: 0 });
});

test('matches of the account join the week that is logged by hand, each once', () => {
  const now = W0 + 6 * DAY, a = game(W0 - DAY), b = game(W0 + DAY), c = game(W0 + 2 * DAY, 6), run = more => P.follow({ log: [], matches: list(a, b, c), since: Infinity, seen: [], from: W0, now, ...more });
  const first = run();
  assert.deepEqual(first.log.map(e => [e.m, e.value, e.rate]), [[b.at, b.won, 4], [c.at, 6, 4]], 'only this week, and nothing twice');
  assert.ok(first.added.every(x => !x.counts), 'the level written down has them in it'); assert.equal(first.added.length, 2);
  assert.equal(run({ log: first.log, seen: first.seen }).added.length, 0);
  assert.equal(run({ log: first.log.slice(1), seen: first.seen }).added.length, 0, 'a match taken out stays out');
  const hand = { t: c.at + 18e5, key: 'premier', value: 6, xp: 700, rate: 4 }, known = run({ log: [hand], since: 0 });
  assert.deepEqual(known.log.find(e => e.m === c.at), { ...hand, m: c.at }, 'logged by hand: the same match, with the XP that was typed');
  assert.deepEqual(known.added.map(x => [x.entry.m, x.counts]), [[a.at, true], [b.at, true]], 'played after the level was written: it counts, whatever the week');
  assert.equal(run({ log: [{ ...hand, demo: true }] }).log.some(e => e.demo), false, 'sample matches give way');
  const late = run({ log: [{ t: W0 + 5e5, key: 'rush', value: 8, xp: 4600, rate: 4 }] });
  assert.equal(late.log.find(e => e.m === b.at).rate, 2, 'other modes logged by hand are in the week too');
});

test('the week is measured by the readings of csxp.gg, and only by what is sure to be of it', () => {
  const C = require('../engine/calculator'), h = 36e5, reset = C.matchWeek(Date.parse('2026-12-31T12:00:00Z')).next - 7 * 864e5, id = '2026-12-30';
  const p = (hours, level, xp) => ({ level, xp, read: reset + hours * h }), row = (a, b, level, xp) => ({ from: reset + a * h, until: reset + b * h, level, xp }), at = reset + 40 * h;
  assert.equal(P.measure(null, p(20, 12, 262), at), undefined, 'the start of the week is asked for');
  const one = P.measure(null, p(20, 12, 262), at, [row(-50, 16, 11, 3942)]); assert.deepEqual(one, { w: id, level: 12, xp: 262, read: reset + 20 * h, since: reset, gain: 1320 });
  // Nobody read around the reset: what came between the two readings may be of last week.
  const late = P.measure(null, p(20, 12, 262), at, [row(-50, -3, 11, 0), row(5, 9, 11, 3942)]); assert.deepEqual([late.since, late.gain], [reset + 5 * h, 1320]);
  assert.equal(P.measure(null, p(20, 12, 262), at, [row(-50, -3, 12, 262), row(5, 9, 12, 262)]).since, reset, 'the same XP on both sides leaves no doubt');
  assert.equal(P.measure(null, p(20, 12, 262), at, []).gain, 0);
  assert.equal(P.measure(null, p(20, 1, 300), at, [row(-50, 1, 39, 4000), row(4, 5, 40, 0)]).gain, 1300, 'through a service medal');
  // After that no more is asked this week, and none when the XP stood still over the reset.
  const two = P.measure(one, p(30, 12, 1262), at); assert.deepEqual([two.gain, two.since, two.read], [2320, reset, reset + 30 * h]); assert.equal(P.measure(two, p(25, 12, 900), at), two);
  assert.deepEqual(P.measure({ ...one, w: '2026-12-23', read: reset - h }, p(3, 12, 262), at), { w: id, level: 12, xp: 262, read: reset + 3 * h, since: reset, gain: 0 });
  assert.equal(P.measure(null, p(-9, 12, 262), at).gain, 0); assert.equal(P.measure(null, { level: null }, at), null);
  // A match that comes in takes the place of its XP. A mission is no part of the week.
  const e = (hours, xp, more) => ({ t: reset + hours * h, key: 'premier', value: 11, xp, rate: 4, ...more });
  assert.equal(P.unlisted(one, id, []), 1320); assert.equal(P.unlisted(one, id, [], 550), 770); assert.equal(P.unlisted(one, '2027-01-06', []), 0); assert.equal(P.unlisted(null, id, []), 0);
  assert.equal(P.unlisted(one, id, [e(19, 1320)]), 0); assert.equal(P.unlisted(one, id, [e(19, 1400)]), 0); assert.equal(P.unlisted(one, id, [e(-5, 900), e(25, 600), e(10, 500, { demo: true })]), 1320); assert.equal(P.unlisted(one, id, [e(25, 1320, { read: true })]), 0);
  const got = P.follow({ log: [], matches: [{ at: reset + 19 * h, mode: 'premier', map: 'Mirage', won: 11, lost: 13 }], since: reset + 20 * h, seen: [], from: reset, now: at, week: one, paid: 0 });
  assert.deepEqual([got.added[0].entry.xp, got.added[0].counts, P.unlisted(one, id, got.log)], [1320, false, 0]);
  const next = P.follow({ log: [], matches: [{ at: reset + 25 * h, mode: 'premier', map: 'Mirage', won: 13, lost: 3 }], since: reset + 20 * h, seen: [], from: reset, now: at, week: { ...one, gain: 4500 }, paid: 0 });
  assert.equal(next.added[0].entry.rate, 2, 'the multiplier knows what was read before the match');
  assert.deepEqual(P.own({ id: '76561190000000001', level: 12, xp: 262, at: 5, year: 2026, tier: 1, week: one }, '76561190000000001').week, one);
  for (const bad of [{ ...one, gain: -1 }, { ...one, w: 'x' }, { ...one, level: '<b>' }, { ...one, since: one.read + 1 }, 5]) assert.equal(P.own({ id: '76561190000000001', level: 12, xp: 262, at: 5, year: 2026, tier: 1, week: bad }, '76561190000000001').week, undefined);
});

test('the week of any player is what csxp.gg read, with or without matches', () => {
  const C = require('../engine/calculator'), h = 36e5, reset = C.matchWeek(Date.parse('2026-12-31T12:00:00Z')).next - 7 * 864e5, at = reset + 40 * h;
  const p = (hours, matches = [], level = 12, xp = 900) => ({ level, xp, read: reset + hours * h, matches }), row = (a, b, level, xp) => ({ from: reset + a * h, until: reset + b * h, level, xp }), m = (hours, won) => ({ at: reset + hours * h, mode: 'premier', map: 'Mirage', won, lost: 13 });
  const week = (...x) => { const s = P.theirs(...x); return [s.by, s.xp, s.more || 0, s.from ? (s.from - reset) / h : null]; }, known = [row(-40, 1, 11, 3000)];
  assert.deepEqual(week(p(20), at), ['wait', null, 0, null], 'the readings around the reset are asked for');
  assert.deepEqual(week(p(20), at, known), ['read', 2900, 0, null], 'no matches at all, and the week is known');
  assert.deepEqual(week(p(20, null), at, known), ['read', 2900, 0, null], 'the list of matches cannot be reached');
  assert.deepEqual(week(p(20, [m(10, 8), m(30, 5)]), at, known), ['read', 2900 + 600, 0, null], 'only the match after the reading is put on top');
  // Nobody read around the reset: how much of what came between the two readings is of this week, nobody can tell. A match in the list can.
  const open = [row(-60, -20, 11, 1000), row(9, 9, 11, 4500)];
  assert.deepEqual(week(p(20), at, open), ['read', 1400, 3500, null]); assert.deepEqual(week(p(20, [m(5, 8)]), at, open), ['read', 1400 + 960, 2540, null]);
  assert.deepEqual(week(p(20), at, [row(9, 9, 11, 4500)]), ['read', 1400, 0, 9], 'the first reading there is'); assert.deepEqual(week(p(20), at, []), ['read', 0, 0, 20]);
  assert.deepEqual(week(p(20), at, [row(-900, -400, 3, 0), row(9, 9, 11, 4500)]), ['read', 1400, 0, 9], 'a reading of weeks ago tells nothing');
  // Not read since the reset, or the server is down: the matches tell it, and without them nobody does.
  assert.deepEqual(week(p(-9, [m(10, 8)]), at), ['play', 960, 0, null]); assert.deepEqual(week(p(-9), at), [null, null, 0, null]); assert.deepEqual(week({ level: null, matches: null }, at), [null, null, 0, null]);
  assert.deepEqual(week(p(20, [m(10, 8)]), at, null), ['fail', 960, 0, null]); assert.deepEqual(week(p(20), at, null), ['fail', null, 0, null]);
});

test('what is logged by hand and what csxp.gg reads are never counted twice', () => {
  const C = require('../engine/calculator'), h = 36e5, reset = C.matchWeek(Date.parse('2026-12-31T12:00:00Z')).next - 7 * 864e5, id = '2026-12-30', at = reset + 40 * h;
  const week = { w: id, level: 12, xp: 900, read: reset + 20 * h, since: reset, gain: 1320 }, e = (hours, xp, more) => ({ t: reset + hours * h, key: 'premier', value: 11, xp, rate: 4, ...more });
  assert.equal(P.gap(week, id, [e(19, 1400)]), -80, 'the matches were estimated too high'); assert.equal(P.gap(week, id, [e(19, 600)], 250), 470); assert.equal(P.gap(week, '2027-01-06', [e(19, 1400)]), 0);
  // XP nobody can tell the week of: what the log has from before the first reading of the week is part of it.
  const open = P.measure(null, { level: 12, xp: 900, read: reset + 20 * h }, at, [{ from: reset - 60 * h, until: reset - 20 * h, level: 11, xp: 1000 }, { from: reset + 9 * h, until: reset + 9 * h, level: 11, xp: 4500 }]);
  assert.deepEqual([open.gain, open.more, open.since], [1400, 3500, reset + 9 * h]);
  assert.equal(P.unsure(open, id, []), 3500); assert.equal(P.unsure(open, id, [e(5, 600), e(12, 400), e(3, 100, { demo: true })]), 2900); assert.equal(P.unsure(week, id, []), 0); assert.equal(P.unsure(open, '2027-01-06', []), 0); assert.equal(P.unsure(open, id, [e(5, 600)], 250), 2650, 'and so is what the mission gave by then');
  const later = P.measure(open, { level: 12, xp: 1900, read: reset + 30 * h }, at); assert.deepEqual([later.gain, later.more], [2400, 3500], 'the next reading keeps the doubt');
  assert.deepEqual(P.own({ id: '76561190000000001', level: 12, xp: 900, at: 5, year: 2026, tier: 1, week: open }, '76561190000000001').week, open);
  // Put in by hand while the reading was on its way: in it, as far as it brought more XP than the log explains.
  const hand = (hours, xp) => ({ t: reset + hours * h, xp }), got = (spare, ...list) => P.caught(spare, week.read, list).map(x => (x.t - reset) / h);
  assert.deepEqual(got(600, hand(20.5, 600)), [20.5]); assert.deepEqual(got(560, hand(20.5, 600)), [20.5], 'an estimate may be a little off'); assert.deepEqual(got(300, hand(20.5, 600)), []);
  assert.deepEqual(got(700, hand(21, 600), hand(20.5, 600)), [20.5], 'the earlier one'); assert.deepEqual(got(900, hand(23, 600), hand(19, 600)), [], 'too late for it, or before it');
});

test('a match written down after the reset stays in the week it was played in', () => {
  const now = W0 + 6 * DAY, H = 36e5, a = game(W0 - 2 * H, 13), b = game(W0 + 3 * DAY, 13), c = game(W0 + 3 * DAY + H, 6), seen = [a.at, b.at, c.at];
  const hand = (t, value = 13, key = a.mode) => ({ t, key, value, xp: 1560, rate: 4 }), auto = m => ({ ...hand(m.at, m.won), m: m.at });
  const run = (log, more) => P.follow({ log, matches: list(a, b, c), since: W0 + 4 * DAY, seen, from: W0, now, ...more }), week = r => r.log.filter(e => e.t >= W0).length;
  const moved = run([hand(W0 + 14 * H), auto(b), auto(c)]);
  assert.equal(week(moved), 2, 'played before the reset, logged after it'); assert.deepEqual(moved.log[0], { ...hand(a.at), m: a.at }); assert.equal(moved.added.length, 0); assert.deepEqual([...moved.moved], [[a.at, W0 + 14 * H]], 'and it is said where it stood');
  const joined = run([hand(W0 + H)], { matches: list(a), seen: [], since: W0 - DAY }); assert.deepEqual([joined.log.map(e => [e.t, e.m]), joined.added.length, [...joined.moved]], [[[a.at, a.at]], 0, [[a.at, W0 + H]]], 'the same while no later match is known');
  assert.deepEqual(run(moved.log).log, moved.log, 'and stays there');
  assert.equal(week(run([hand(W0 + 14 * H, 12), auto(b), auto(c)])), 3, 'another result is another match');
  assert.equal(week(run([hand(W0 + 14 * H, 13, 'rush'), auto(b), auto(c)])), 3, 'another mode too');
  assert.equal(week(run([hand(W0 + 14 * H)], { matches: list(a), seen: [a.at] })), 1, 'the account may not have the new match yet');
  assert.equal(week(run([{ ...hand(W0 - H), m: a.at }, hand(W0 + 14 * H), auto(b), auto(c)])), 3, 'a match already in the log is not taken twice');
  const late = run([hand(b.at + 20 * H)], { matches: list(a, b, c, game(b.at + 21 * H, 4)), seen: [a.at], since: Infinity });
  assert.equal(late.log.filter(e => e.value === 13).length, 1, 'logged the day after: still one match');
});

test('the mission of the week is read from the matches on its map and in its mode', () => {
  const mission = { mode: 'Competitive', map: 'Dust 2', objective: 'roundWins', goals: [5, 11, 18], payouts: [1, 2, 3] }, now = W0 + 6 * DAY, on = (h, won, map = 'Dust II', mode = 'competitive') => ({ at: W0 + h * 36e5, mode, map, won, lost: 7 });
  const m = [on(1, 6), on(2, 13, 'Office'), on(3, 13, 'Dust II', 'premier'), on(4, 13), on(-1, 13)];
  assert.deepEqual(P.goals(mission, m, W0, now), [m[0].at, m[3].at, m[3].at]);
  assert.deepEqual(P.goals({ ...mission, map: '', objective: 'matchWins', goals: [1, 2, 9] }, m, W0, now), [m[1].at, m[3].at]);
  assert.deepEqual(P.goals({ ...mission, objective: 'dmPoints' }, m, W0, now), []); assert.deepEqual(P.goals(null, m, W0, now), []);
});

test('missions of weeks nobody looked in are made up for once', () => {
  const from = C.matchWeek(W0 + DAY).next - 7 * DAY, H = 36e5, id = k => C.matchWeek(from - k * 7 * DAY + DAY).id, mission = { mode: 'Competitive', map: 'Cache', objective: 'roundWins', goals: [5, 11, 18], payouts: [300, 350, 400] };
  const on = (k, h, won, map = 'Cache') => ({ at: from - k * 7 * DAY + h * H, mode: 'competitive', map, won, lost: 7 }), known = { [id(1)]: mission, [id(2)]: mission }, missionOf = w => known[w] || null, xp = r => r.paid.map(x => x.xp);
  const matches = [on(2, 5, 13), on(1, 5, 6), on(1, 30, 13), on(1, 40, 13, 'Nuke'), on(0, 5, 13)], ask = more => P.missed({ missionOf, matches, seen: [], since: from - 20 * DAY, from, ...more });
  const all = ask(); assert.deepEqual(xp(all), [300, 350, 300, 350, 400]); assert.deepEqual([all.done[id(2)], all.done[id(1)], all.done[id(0)]], [2, 3, undefined]);
  assert.deepEqual(xp(ask({ done: all.done, seen: matches.map(m => m.at) })), [], 'only once');
  assert.deepEqual(xp(ask({ seen: [matches[0].at, matches[1].at] })), [350, 400], 'what was seen before was counted then');
  assert.deepEqual(xp(ask({ quest: { week: id(1), done: 3, auto: 1 } })), [300, 350], 'goals pressed by hand are not paid again');
  assert.deepEqual(xp(ask({ since: matches[1].at })), [350, 400], 'a level typed in has the goals before it in it');
  // A mission that was not written down yet is paid later, and a mode the account does not show never is.
  const late = ask({ missionOf: () => null }); assert.deepEqual(xp(late), []); assert.equal(xp(ask({ done: late.done, seen: matches.map(m => m.at) })).length, 5);
  known[id(1)] = { ...mission, mode: 'Deathmatch', map: '', objective: 'dmPoints' }; assert.deepEqual(xp(ask()), [300, 350]);
  const told = { id: ID, level: 9, xp: 1, at: W0, year: 2027, tier: 0, seen: [] }; assert.deepEqual(P.own({ ...told, quests: { '2026-12-16': 2, x: 1, '2026-12-23': 7, '2026-12-30': '1' } }, ID).quests, { '2026-12-16': 2 });
});

test('a level that is kept up to date does not count its matches again', () => {
  const now = W0 + 6 * DAY, told = { id: ID, level: 9, xp: 4000, at: W0, year: 2027, tier: 0, seen: [W0 + DAY], rounds: 9.5 };
  assert.deepEqual(P.own(told, ID), told); assert.deepEqual(P.own({ ...told, seen: 'x', rounds: 99 }, ID), { id: ID, level: 9, xp: 4000, at: W0, year: 2027, tier: 0 });
  assert.deepEqual(P.place({ ...base, medals: {}, matches: list(game(W0 + DAY)) }, told, W0, now), { level: 9, xp: 4000, by: 'told', since: W0 });
});

test('each week keeps the level it ended on, and a missed one adds nothing', () => {
  let trail = [];
  const at = (w, tier, level, xp) => { trail = P.mark(trail, { w, tier, level, xp }); };
  at('2026-12-23', 0, 11, 1549); at('2026-12-23', 0, 12, 100); at('2026-12-30', 0, 13, 100); at('2027-01-13', 1, 1, 500);
  assert.deepEqual(trail.map(x => x.w), ['2026-12-23', '2026-12-30', '2027-01-13']); assert.equal(trail[0].level, 12, 'the running week is written again');
  const all = P.weeks(trail, '2027-01-20', 26);
  assert.deepEqual(all.map(x => [x.w, x.level, x.gain, x.seen]), [['2026-12-23', 12, null, true], ['2026-12-30', 13, 5000, true], ['2027-01-06', 13, 0, false], ['2027-01-13', 1, 195500 - 60100, true], ['2027-01-20', 1, 0, false]]);
  assert.equal(P.weeks(trail, '2027-01-20', 2).length, 2); assert.deepEqual(P.weeks([], '2027-01-20', 26), []);
  at('2027-01-20', 1, 1, 200); assert.equal(P.weeks(trail, '2027-01-20', 1)[0].gain, 0, 'a level put right is no loss');
});

test('a kept history is checked on the way in', () => {
  assert.deepEqual(P.cleanTrail(null), []); assert.deepEqual(P.cleanTrail({}), []);
  assert.deepEqual(P.cleanTrail([null, 5, { w: '<b>', tier: 0, level: 2, xp: 0 }, { w: '2027-13-45', tier: 0, level: 2, xp: 0 }, { w: '2027-01-06', tier: 9, level: 2, xp: 0 }, { w: '2027-01-06', tier: 0, level: '2', xp: 0 },
    { w: '2027-01-13', tier: 0, level: 40, xp: 9, more: 1 }, { w: '2027-01-06', tier: 0, level: 3, xp: 4 }]), [{ w: '2027-01-06', tier: 0, level: 3, xp: 4 }, { w: '2027-01-13', tier: 0, level: 40, xp: 0 }]);
});

test('a removed match stays removed when an answer comes without matches', () => {
  const from = Date.parse('2026-12-30T02:00:00Z'), at = from + 36e5, seen = [at - 864e5, at], now = from + 1728e5;
  const empty = P.follow({ log: [], matches: [], since: from, seen, from, now });
  assert.deepEqual([...empty.seen], seen);
  assert.equal(P.follow({ log: [], matches: [{ mode: 'premier', won: 13, lost: 5, at }], since: from, seen: empty.seen, from, now }).added.length, 0);
});

test('a week in which the clocks change is counted from its own start', () => {
  const H = 36e5, now = Date.parse('2027-11-03T01:20:00Z'), { from } = C.matchWeek(now), early = game(from + H / 4, 13), last = game(from - H / 4, 13), id = '2027-11-03';
  assert.equal(from, Date.parse('2027-11-03T01:00:00Z'));
  const got = P.follow({ log: [], matches: list(last, early), since: from - DAY, seen: [], from, now });
  assert.deepEqual(got.added.map(x => [x.entry.t, x.entry.rate]), [[last.at, 4], [early.at, 4]]); assert.equal(P.gained(list(last, early), 0, from, now), 3120);
  const week = P.measure(null, { level: 3, xp: 2000, read: now }, now, [{ from: from - H, until: from + H / 8, level: 3, xp: 440 }]); assert.deepEqual([week.w, week.since, week.gain], [id, from, 1560]);
  assert.equal(P.gap(week, id, got.log), 0, 'the match of the first hour is in it');
});
