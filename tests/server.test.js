'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const ID = '76561190000000001', KEY = 'test-key', XP_KEY = 'csxp-test-key', real = globalThis.fetch;
// The bytes a service medal's icon has at the place that names its year and tier, as in Steam's own pictures.
const icon = (year, tier) => Buffer.concat([Buffer.alloc(60, 7), Buffer.from('e04463fd84f1d554e2451cfda1c4b0', 'hex'), Buffer.from([year[2].charCodeAt(0) ^ 0x9d, year[3].charCodeAt(0) ^ 0x42]), Buffer.from('64e3e4a2', 'hex'), Buffer.from([String(tier).charCodeAt(0) ^ 8]), Buffer.alloc(40, 9)]).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
const item = (name, pic, day) => ({ appid: 730, classid: '1', instanceid: '0', icon_url: pic, descriptions: [{ type: 'html', value: 'About "it"', name: 'description' }, ...(day ? [{ type: 'html', value: 'Date of Issue: ' + day + ' GMT', name: 'attr: issue date' }] : [])], tradable: 0, name, name_color: 'D2D2D2', type: 'Extraordinary Collectible', market_name: name });
const inventory = JSON.stringify({ assets: [{ appid: 730, contextid: '2', assetid: '1', classid: '1' }], descriptions: [item('Cologne 2026 Silver Coin', 'A'.repeat(100)), { ...item('MP9 | Pine', 'B'.repeat(100)), type: 'Consumer Grade SMG' }, item('2027 Service Medal', icon('2027', 3), 'Jan 14, 2027'), item('2026 Service Medal', icon('2026', 1), 'Sep 24, 2026')], total_inventory_count: 4, success: 1 });
const xml = '<?xml version="1.0"?><profile><steamID64>' + ID + '</steamID64><steamID><![CDATA[<b>Me</b>]]></steamID><avatarFull><![CDATA[https://avatars.example/' + 'a'.repeat(40) + '_full.jpg]]></avatarFull><memberSince>October 7, 2016</memberSince></profile>';
const played = { ranks: { premier: 15210, wingman: 9 }, recent_matches: [
  { finished_at: '2027-01-15T10:00:00.000Z', data_source: 'matchmaking', rank_type: 11, rank: 15340, outcome: 'loss', map_name: 'de_dust2', score: [13, 6] },
  { finished_at: '2027-01-16T10:00:00.000Z', data_source: 'matchmaking_competitive', rank: 14, outcome: 'win', map_name: 'de_nuke', score: [4, 13] },
  { finished_at: '2027-01-16T11:00:00.000Z', data_source: 'matchmaking_wingman', outcome: 'tie', map_name: 'de_vertigo', score: [8, 8] },
  { finished_at: '2027-01-16T12:00:00.000Z', data_source: 'faceit', outcome: 'win', map_name: 'de_nuke', score: [13, 2] },
  { finished_at: 'x', data_source: 'matchmaking', outcome: 'win', score: [13, 2] }, { finished_at: '2027-01-16T12:00:00.000Z', data_source: 'matchmaking', outcome: '?', score: [13, 2] }, null] };

const row = i => '<div class="search_row" role="button"> <div data-miniprofile="' + (229734409 + i) + '"><img src="https://avatars.fastly.steamstatic.com/' + 'b'.repeat(40) + '_medium.jpg"></div> <a class="searchPersonaName" href="https://steamcommunity.com/' + (i % 2 ? 'id/own-' + i : 'profiles/' + ID) + '">&lt;b&gt; &amp; ' + i + '</a><br /> <img src="https://evil.example/x.gif"> </div>';
const rows = k => JSON.stringify({ success: 1, search_result_count: k, html: '<div></div>' + Array.from({ length: k }, (_, i) => row(i)).join('') });

const site = () => require('node:fs').readFileSync(require('node:path').join(__dirname, '../calculator/index.html'), 'utf8');

async function ask(path, { answers = {}, headers = {}, method = 'GET', pass = true, env = {}, kept = new Map() } = {}) {
  const { default: worker } = await import('../server/worker.mjs'), asked = [], waits = [];
  globalThis.caches = { default: { match: async k => kept.get(k.url)?.clone(), put: async (k, v) => { kept.set(k.url, v); } } };
  globalThis.fetch = async (url, options) => {
    asked.push({ url, options });
    const kind = url.includes('/search/') ? 'search' : url.includes('/inventory/') ? 'items' : url.includes('leetify') ? 'games' : url.includes('?xml=1') ? 'page' : url.startsWith('https://csxp.gg/api/v1/') ? 'level' : url.startsWith('https://csxp.gg/api/') ? 'streak' : url === 'https://lvlcs2.com/calculator/' ? 'site' : 'image';
    const a = answers[kind] ?? { search: rows(2), page: xml, items: inventory, games: JSON.stringify(played), image: 'png', site: site(), streak: '{"steamid64":76561190000000001,"xp_overload":3}' }[kind];
    if (a instanceof Response) return a.clone();
    return typeof a === 'number' ? new Response('', { status: a }) : new Response(a, { headers: { 'content-type': kind === 'image' ? answers.type || 'image/png' : 'text/plain' } });
  };
  const gate = { limit: async () => ({ success: pass }) };
  try {
    const r = await worker.fetch(new Request('https://lvlcs2.com' + path, { method, headers }), { PLAYERS: gate, PICTURES: gate, LEETIFY_KEY: KEY, ...env }, { waitUntil: p => waits.push(p) });
    await Promise.all(waits); return { r, asked, kept, body: r.headers.get('content-type')?.includes('json') ? await r.clone().json() : null };
  } finally { globalThis.fetch = real; delete globalThis.caches; }
}

test('the server answers with a profile the page accepts', async () => {
  const { r, body, asked } = await ask('/api/player/id/' + ID), P = require('../engine/player');
  assert.equal(r.status, 200); assert.equal(asked.length, 4);
  const p = P.clean(body);
  assert.equal(p.streak, 3); assert.equal(p.vac, null, 'Steam did not say'); assert.equal((await ask('/api/player/id/' + ID, { answers: { page: xml.replace('<memberSince>', '<vacBanned>1</vacBanned><memberSince>'), streak: 500 } })).body.vac, true);
  assert.equal((await ask('/api/player/id/' + ID, { answers: { streak: '{"xp_overload":"<b>"}' } })).body.streak, null); assert.equal((await ask('/api/player/id/' + ID, { answers: { items: 403 } })).body.closed, true); assert.equal((await ask('/api/player/id/' + ID, { answers: { items: 429 } })).body.closed, false);
  assert.equal(p.name, '<b>Me</b>', 'the page writes it as text'); assert.equal(p.since, 2016); assert.equal(p.avatar, '/api/picture/avatar/' + 'a'.repeat(40) + '.jpg');
  assert.deepEqual(p.medals, { 2026: { tier: 1, at: Date.parse('2026-09-24T00:00:00Z') }, 2027: { tier: 3, at: Date.parse('2027-01-14T00:00:00Z') } });
  assert.deepEqual(p.shelf.map(x => x.name), ['2027 Service Medal', '2026 Service Medal', 'Cologne 2026 Silver Coin']);
  assert.deepEqual(p.matches.map(m => [m.mode, m.map, m.won, m.lost]), [['wingman', 'Vertigo', 8, 8], ['competitive', 'Nuke', 13, 4], ['premier', 'Dust II', 6, 13]]);
  assert.deepEqual([p.rating, ...body.matches.map(m => m.rating)], [15210, 15340, undefined, undefined], 'the CS Rating, and never the group of another mode'); assert.equal((await ask('/api/player/id/' + ID, { answers: { games: '{"ranks":{"premier":"<b>"},"recent_matches":[]}' } })).body.rating, null);
  assert.ok(!JSON.stringify([...r.headers]).includes(KEY) && !JSON.stringify(body).includes(KEY));
  for (const a of asked) { assert.equal(a.options.redirect, 'manual'); assert.equal(a.options.headers._leetify_key, a.url.startsWith('https://api-public.cs-prod.leetify.com/') ? KEY : undefined); }
});

test('level and XP come from csxp.gg with the time they were read, within what the key allows', async () => {
  const id = '/api/player/id/' + ID, env = { CSXP_KEY: XP_KEY }, at = Math.floor(Date.now() / 1000) - 3600, month = 2629800;
  const told = (cs, more = {}, left = 9000) => new Response(JSON.stringify({ data: { cs: { exact_xp: true, level: 11, level_xp: 3942, updated_at: at, ...cs }, service_medal: { year: 2026, tier: 2 }, name: '<b>', ...more } }), { headers: { 'x-quota-limit': '10000', 'x-quota-remaining': String(left), 'x-quota-reset': String(at + 3600 + month) } });
  const one = await ask(id, { env, answers: { level: told() } }), { level, xp, read, service } = one.body, asked = one.asked.find(a => a.url.includes('/v1/'));
  assert.deepEqual({ level, xp, read, service }, { level: 11, xp: 3942, read: at * 1000, service: { year: 2026, tier: 2 } });
  assert.equal(asked.url, 'https://csxp.gg/api/v1/players/' + ID); assert.equal(asked.options.headers.authorization, 'Bearer ' + XP_KEY); assert.equal(asked.options.redirect, 'manual');
  assert.ok(one.asked.every(a => a === asked || !JSON.stringify(a.options).includes(XP_KEY)) && !(JSON.stringify([...one.r.headers]) + JSON.stringify(one.body)).includes(XP_KEY));
  const p = require('../engine/player').clean(one.body); assert.deepEqual([p.level, p.xp, p.read], [11, 3942, at * 1000]);
  one.kept.delete('https://lvlcs2.com' + id); const two = await ask(id, { env, kept: one.kept }); assert.equal(two.body.level, 11); assert.ok(two.asked.every(a => !a.url.includes('/v1/')), 'kept for an hour');
  for (const bad of [told({ exact_xp: false }), told({ level: 41 }), told({ level_xp: 5000 }), told({ level: '<b>' }), told({ updated_at: at + 1e6 }), told({}, { cs: null }), 'no json', 500, 404]) { const { r, body } = await ask(id, { env, answers: { level: bad } }); assert.equal(r.status, 200); assert.equal(body.level, undefined); }
  const rests = async answer => { const x = await ask(id, { env, answers: { level: answer } }), other = await ask(id.replace(/1$/, '2'), { env, kept: x.kept, answers: { page: xml } }); return other.asked.every(a => !a.url.includes('/v1/')); };
  assert.equal(await rests(told()), false); assert.equal(await rests(told({}, {}, 4000)), true, 'more than half an even share is gone'); for (const status of [401, 403, 429]) assert.equal(await rests(status), true); assert.equal(await rests(500), false);
  const { thrifty } = await import('../server/worker.mjs'), now = 1e12; assert.equal(thrifty(10000, 4000, now / 1000 + month / 2, now), false); assert.equal(thrifty(10000, 2000, now / 1000 + month / 2, now), true); assert.equal(thrifty(NaN, NaN, NaN, now), false);
  assert.ok((await ask(id)).asked.every(a => !a.url.includes('/v1/')), 'nothing is asked without a key');
});

test('a custom name is looked up first, and a second question is answered from the cache', async () => {
  const one = await ask('/api/player/name/Some_Name-1'); assert.equal(one.r.status, 200); assert.equal(one.asked[0].url, 'https://steamcommunity.com/id/Some_Name-1/?xml=1');
  const two = await ask('/api/player/name/some_name-1?again=1', { kept: one.kept, pass: false }); assert.equal(two.r.status, 200); assert.equal(two.asked.length, 0);
});

test('medals are kept for a while, so a new reading asks for the matches alone', async () => {
  const id = '/api/player/id/' + ID, one = await ask(id); one.kept.delete('https://lvlcs2.com' + id);
  const two = await ask(id, { kept: one.kept }); assert.deepEqual(two.body.medals, one.body.medals); assert.deepEqual(two.body.shelf, one.body.shelf);
  assert.ok(two.asked.length === 3 && two.asked.every(a => !a.url.includes('/inventory/')));
  assert.equal((await ask('/api/kept/' + ID, { kept: one.kept })).r.status, 404, 'what is kept has no address outside');
  const shut = await ask(id, { answers: { items: 429 } }); assert.equal(shut.kept.size, 1, 'a failed reading is not kept');
  const star = await ask(id, { answers: { items: inventory.replace('Cologne 2026 Silver Coin', '★ Kraków Coin').replace('Cologne 2026 Silver Coin', '★ Kraków Coin') } }); assert.ok(star.body.shelf.some(x => x.name === '★ Kraków Coin'));
});

test('what cannot be read is said, never invented', async () => {
  const id = '/api/player/id/' + ID;
  assert.equal((await ask(id, { answers: { page: '<response><error>none</error></response>' } })).r.status, 404);
  assert.equal((await ask(id, { answers: { page: 503 } })).r.status, 502);
  const closed = await ask(id, { answers: { items: 403, games: 404 } }); assert.equal(closed.body.medals, null); assert.deepEqual(closed.body.matches, []); assert.match(closed.r.headers.get('cache-control'), /=600$/);
  const down = await ask(id, { answers: { items: 429, games: 500 } }); assert.equal(down.body.medals, null); assert.equal(down.body.matches, null); assert.match(down.r.headers.get('cache-control'), /=60$/);
  const keyless = await ask(id, { env: { LEETIFY_KEY: undefined } }); assert.equal(keyless.body.matches, null); assert.ok(keyless.asked.every(a => !a.url.includes('leetify')));
});

test('nothing but the known addresses is asked for', async () => {
  for (const path of ['/', '/api/', '/api/player/id/1', '/api/player/id/' + ID + '/x', '/api/player/name/a%2f..%2fb', '/api/player/name/..', '/api/player/name/' + 'x'.repeat(33), '/api/picture/avatar/evil.jpg', '/api/picture/item/' + 'a'.repeat(60) + '%2f.png', '/api/picture/item/https:evil.png', '/api/player/https://example.com']) {
    const { r, asked } = await ask(path); assert.equal(r.status, 404, path); assert.equal(asked.length, 0, path);
  }
  for (const method of ['POST', 'PUT', 'DELETE', 'OPTIONS']) assert.equal((await ask('/api/player/id/' + ID, { method })).r.status, 405);
  const other = await ask('/api/player/id/' + ID, { headers: { 'sec-fetch-site': 'cross-site' } }); assert.equal(other.r.status, 403); assert.equal(other.asked.length, 0);
  const many = await ask('/api/player/id/' + ID, { pass: false }); assert.equal(many.r.status, 429); assert.equal(many.asked.length, 0);
  assert.equal((await ask('/api/player/id/' + ID, { env: { PLAYERS: undefined } })).r.status, 429, 'without its limit it stays shut');
});

test('a picture is handed on only if it is one', async () => {
  const path = '/api/picture/item/' + 'a'.repeat(100) + '.png', good = await ask(path);
  assert.equal(good.r.status, 200); assert.equal(good.r.headers.get('content-type'), 'image/png'); assert.equal(good.r.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(good.asked[0].url, 'https://community.akamai.steamstatic.com/economy/image/' + 'a'.repeat(100) + '/128fx96f');
  for (const type of ['text/html', 'image/svg+xml']) assert.equal((await ask(path, { answers: { type } })).r.status, 502);
  assert.equal((await ask(path, { answers: { image: 'x'.repeat(1e6 + 1) } })).r.status, 502);
});

test('a name is looked for on Steam, and only what the page needs is handed on', async () => {
  const P = require('../engine/player'), { r, body, asked } = await ask('/api/find/' + encodeURIComponent('محمد & me'));
  assert.equal(r.status, 200); assert.equal(asked.length, 1, 'no custom name can look like this');
  const url = new URL(asked[0].url); assert.equal(url.origin + url.pathname, 'https://steamcommunity.com/search/SearchCommunityAjax'); assert.equal(url.searchParams.get('text'), 'محمد & me');
  assert.equal(asked[0].options.headers.cookie, 'sessionid=' + url.searchParams.get('sessionid')); assert.equal(asked[0].options.redirect, 'manual');
  assert.deepEqual(P.found(body), { more: false, list: [{ id: '76561198190000137', name: '<b> & 0', custom: null, avatar: '/api/picture/avatar/' + 'b'.repeat(40) + '.jpg' }, { id: '76561198190000138', name: '<b> & 1', custom: 'own-1', avatar: '/api/picture/avatar/' + 'b'.repeat(40) + '.jpg' }] });
  const exact = await ask('/api/find/Some_Name'); assert.equal(exact.body.found[0].id, ID, 'the owner of the custom name comes first'); assert.equal(exact.body.found.length, 3);
  const many = await ask('/api/find/two%20words', { answers: { search: rows(20) } }); assert.equal(many.body.found.length, 8); assert.equal(many.body.more, true);
});

test('a search that cannot be read or is no name is refused', async () => {
  const none = await ask('/api/find/two%20words', { answers: { search: JSON.stringify({ success: 1, search_result_count: 0, html: '<h2>none</h2>' }) } }); assert.deepEqual(none.body, { found: [], more: false });
  for (const search of [429, 'no json', '{"success":21}']) { const { r } = await ask('/api/find/two%20words', { answers: { search } }); assert.equal(r.status, 502); assert.match(r.headers.get('cache-control'), /no-store/); }
  for (const path of ['/api/find/', '/api/find/a', '/api/find/%2e%2e', '/api/find/a/b', '/api/find/%zz', '/api/find/a%00b', '/api/find/%E2%80%AEabc', '/api/find/' + 'x'.repeat(33)]) { const { r, asked } = await ask(path); assert.equal(r.status, 404, path); assert.equal(asked.length, 0, path); }
  const shut = await ask('/api/find/two%20words', { pass: false }); assert.equal(shut.r.status, 429); assert.equal(shut.asked.length, 0);
});

test('the short link hands out the calculator, and tells only chat apps whose profile it is', async () => {
  const link = '/p/' + ID, cross = { 'sec-fetch-site': 'cross-site', 'user-agent': 'Mozilla/5.0 Chrome/140' }, plain = await ask(link, { headers: cross });
  assert.equal(plain.r.status, 200); assert.equal(await plain.r.text(), site()); assert.deepEqual(plain.asked.map(a => a.url), ['https://lvlcs2.com/calculator/']);
  assert.equal(plain.r.headers.get('x-robots-tag'), 'noindex'); assert.match(plain.r.headers.get('content-type'), /^text\/html/);
  const chat = await (await ask(link, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)' } })).r.text();
  assert.ok(chat.includes('<meta property="og:title" content="&#60;b&#62;Me&#60;/b&#62; – CS2 | LVL CS2">') && !chat.includes('<b>Me</b>'), 'the name goes in as text');
  assert.ok(chat.includes('<meta property="og:image" content="https://lvlcs2.com/api/picture/avatar/' + 'a'.repeat(40) + '.jpg">') && chat.includes('<meta property="og:url" content="https://lvlcs2.com/p/' + ID + '">'));
  assert.equal(chat.split('<meta').length, site().split('<meta').length);
  for (const more of [{ pass: false }, { answers: { page: 503 } }]) assert.equal(await (await ask(link, { headers: { 'user-agent': 'Discordbot' }, ...more })).r.text(), site(), 'without Steam the page is the usual one');
  for (const bad of ['/p/123', '/p/' + ID + '/x', '/p/<b>']) { const { r, asked } = await ask(bad); assert.equal(r.status, 302); assert.equal(r.headers.get('location'), 'https://lvlcs2.com/calculator/#stats'); assert.equal(asked.length, 0); }
  assert.equal((await ask(link, { method: 'POST' })).r.status, 405); assert.equal((await ask(link, { answers: { site: 500 } })).r.status, 302);
});
