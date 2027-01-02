/* The small server behind My Stats, a Cloudflare Worker on lvlcs2.com/api/* and lvlcs2.com/p/*. It only reads, and only these:
   /p/<SteamID64>                                                  the short link to a profile: the calculator page, which opens it (boot.js)
   /api/player/id/<SteamID64> and /api/player/name/<custom name>   a public Steam profile, its matches on Leetify, and its level, XP, medals and XP Overload streak on csxp.gg
   /api/week/<SteamID64>                                           when csxp.gg read which level and XP of a player lately, to add up the week
   /api/find/<text>                                                players whose Steam name is like the text
   /api/picture/avatar/<hash>.jpg, /coin/<name>.png and /item/<icon>.png  the pictures of that answer, so no visitor is sent elsewhere for them
   Every address it asks is built here from a checked value. It keeps no list of who was looked up. The keys are the secrets LEETIFY_KEY and CSXP_KEY. */
const STEAM = 'https://steamcommunity.com', LEETIFY = 'https://api-public.cs-prod.leetify.com', CSXP = 'https://csxp.gg/api/', SITE = 'https://lvlcs2.com';
const FRESH = 600, SHELF = 3600, LEVEL = 3600, COINS = 3 * 86400, WAIT = 7000, MOST = 8e6, PICTURE = 1e6;
const SAFE = { 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", 'cross-origin-resource-policy': 'same-origin', 'x-robots-tag': 'noindex' };
const json = (body, status = 200, seconds = 0) => new Response(JSON.stringify(body), { status, headers: { ...SAFE, 'content-type': 'application/json; charset=utf-8', 'cache-control': seconds ? 'public, max-age=' + seconds : 'no-store' } });
const sorry = status => json({ error: status }, status);

// One address, no redirects, a time limit and a size limit.
async function get(url, headers = {}, most = MOST, wait = WAIT) {
  const r = await fetch(url, { headers, redirect: 'manual', signal: AbortSignal.timeout(wait) });
  const { status, headers: said } = r;
  if (status !== 200) { await r.body?.cancel(); return { status, said }; }
  if (+r.headers.get('content-length') > most) { await r.body?.cancel(); return { status: 413 }; }
  const bytes = new Uint8Array(await r.arrayBuffer());                            // in one go: piece by piece costs more time than a free Worker has
  if (bytes.length > most) return { status: 413 };
  return { status, said, type: (r.headers.get('content-type') || '').split(';')[0], bytes };
}
const words = got => new TextDecoder().decode(got.bytes);
const quiet = promise => promise.catch(() => ({ status: 0 }));
// Who is asking, for the limit of questions a minute. On IPv6 every home and every phone has a whole block of addresses (/64) and could ask each
// time from another one, so the block counts as one visitor.
export function visitor(request) {
  const ip = request.headers.get('cf-connecting-ip') || 'none'; if (!ip.includes(':') || ip.includes('.')) return ip;
  const [a, b] = ip.split('::'), head = a ? a.split(':') : [], tail = b ? b.split(':') : [];
  return [...head, ...Array(b === undefined ? 0 : Math.max(0, 8 - head.length - tail.length)).fill('0'), ...tail].slice(0, 4).join(':');
}

/* ---- Steam ---- */
// What players write stands in CDATA there, with its signs as HTML writes them (&amp;). ID and ban are read without these parts, so no text can pass for them.
export function profile(xml) {
  const bare = xml.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, ''), tag = (name, from = xml) => (from.match(new RegExp('<' + name + '>(?:<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>|([^<]*))</' + name + '>')) || []).slice(1).find(x => x !== undefined)?.trim() || '';
  const id = tag('steamID64', bare);
  if (!/^7656119\d{10}$/.test(id)) return null;
  const face = tag('avatarFull').match(/\/([0-9a-f]{40})_full\.jpg$/), since = tag('memberSince').match(/\b(20\d\d)$/), vac = tag('vacBanned', bare);
  return { id, name: plain(tag('steamID')), avatar: face ? '/api/picture/avatar/' + face[1] + '.jpg' : null, since: since ? +since[1] : null, vac: vac === '1' ? true : vac === '0' ? false : null };
}
// Steam's own player search. A row gives the number behind the ID, the picture, the name and, if there is one, the custom name.
const plain = s => s.replace(/&#(x[\da-f]{1,6}|\d{1,7});/gi, (_, c) => { const v = /^x/i.test(c) ? parseInt(c.slice(1), 16) : +c; return v && v <= 0x10ffff ? String.fromCodePoint(v) : ''; }).replace(/&(quot|apos|lt|gt|nbsp|amp);/g, (_, c) => ({ quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', amp: '&' })[c]).trim();
export function people(html) {
  return html.split('<div class="search_row"').slice(1).map(row => {
    const account = row.match(/data-miniprofile="(\d{1,10})"/), who = row.match(/class="searchPersonaName" href="https:\/\/steamcommunity\.com\/(?:profiles\/\d{17}|id\/([\w-]{2,32}))\/?">([^<]*)<\/a>/), face = row.match(/steamstatic\.com\/([0-9a-f]{40})_medium\.jpg/);
    return account && who ? { id: String(76561197960265728n + BigInt(account[1])), name: plain(who[2]), custom: who[1] || null, avatar: face ? '/api/picture/avatar/' + face[1] + '.jpg' : null } : null;
  }).filter(Boolean);
}
async function find(text) {
  const pass = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');       // Steam wants the same word twice, any word
  const [rows, page] = await Promise.all([
    quiet(get(STEAM + '/search/SearchCommunityAjax?text=' + encodeURIComponent(text) + '&filter=users&sessionid=' + pass + '&steamid_user=false&page=1', { cookie: 'sessionid=' + pass })),
    /^[\w-]{2,32}$/.test(text) ? quiet(get(STEAM + '/id/' + text + '/?xml=1')) : { status: 0 }]);
  let raw = null; if (rows.status === 200) try { raw = JSON.parse(words(rows)); } catch { /* said below */ }
  const own = page.status === 200 ? profile(words(page)) : null, read = raw?.success === 1 && typeof raw.html === 'string';
  if (!read && !own) return sorry(502);
  // The owner of exactly this custom name comes first.
  const all = [...(own ? [{ id: own.id, name: own.name, custom: text, avatar: own.avatar }] : []), ...(read ? people(raw.html).filter(x => x.id !== own?.id) : [])];
  return json({ found: all.slice(0, 8), more: all.length > 8 }, 200, read ? FRESH : 60);
}
// Steam does not name the tier of a service medal, but its picture does: the icon is the picture's path with every byte turned
// by a fixed key, "…service_medal_2026_lvl2…". Read here: the year's third and fourth digit, and the tier.
export function medalOf(icon) {
  let raw; try { raw = atob(icon.replace(/-/g, '+').replace(/_/g, '/')); } catch { return null; }
  const at = raw.indexOf('\xe0\x44\x63\xfd\x84\xf1\xd5\x54\xe2\x45\x1c\xfd\xa1\xc4\xb0');
  if (at < 0 || raw.slice(at + 17, at + 21) !== '\x64\xe3\xe4\xa2') return null;
  const code = (i, key) => String.fromCharCode(raw.charCodeAt(at + i) ^ key), year = '20' + code(15, 0x9d) + code(16, 0x42), tier = +code(21, 0x08);
  return /^20\d\d$/.test(year) && tier >= 1 && tier <= 6 ? { year, tier } : null;
}
// The inventory can hold thousands of items, so it is searched for medals, coins and pins, and only their entries are read.
// For the search every byte is one letter, which is quick and keeps the places the same.
export function collection(bytes) {
  const text = new TextDecoder('latin1').decode(bytes); if (!text.slice(-300).includes('"success":1')) return null;
  const medals = {}, shelf = [], seen = new Set(), start = '{"appid":730,"classid":"', sign = ' Collectible"';
  for (let hit = text.indexOf(sign), next; hit >= 0; hit = next < 0 ? -1 : text.indexOf(sign, next)) {
    const at = text.lastIndexOf(start, hit); next = text.indexOf(start, hit);
    if (at < 0) continue;
    const item = new TextDecoder().decode(bytes.subarray(at, next < 0 ? at + 6000 : next));
    const pick = key => { const m = item.match(new RegExp('"' + key + '":("(?:[^"\\\\]|\\\\.)*")')); try { return m ? JSON.parse(m[1]) : ''; } catch { return ''; } };
    // The market name tells a genuine pin from a plain one. The same medal can be there more than once and is shown once.
    const name = pick('market_name'), icon = pick('icon_url'), key = name + icon;
    if (!name || !/^[\w-]{60,400}$/.test(icon) || seen.has(key)) continue;
    seen.add(key);
    const medal = medalOf(icon), day = item.match(/Date of Issue: (\w{3} \d{1,2}, 20\d\d) GMT/), given = day ? Date.parse(day[1] + ' 00:00:00 GMT') : NaN;
    if (medal && name.endsWith('Service Medal') && !(medals[medal.year]?.tier >= medal.tier)) medals[medal.year] = { tier: medal.tier, at: Number.isFinite(given) ? given : null };
    shelf.push({ name, image: '/api/picture/item/' + icon + '.png' });
  }
  return { medals, shelf: shelf.sort((a, b) => b.name.endsWith('Service Medal') - a.name.endsWith('Service Medal')).slice(0, 600) };
}

/* ---- Leetify ---- */
const MAPS = { de_dust2: 'Dust II', cs_italy: 'Italy', cs_office: 'Office' };
const mapName = m => typeof m === 'string' && /^[a-z]{2}_\w{2,24}$/.test(m) ? MAPS[m] || m.slice(3).split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : '';
// Only Valve's own matches give XP. Premier and Competitive give the same for a round won.
function modeOf(m) {
  const s = String(m.data_source || '');
  if (!s.startsWith('matchmaking')) return null;
  return /wingman/.test(s) || m.rank_type === 7 || m.rank_type === 'wingman' ? 'wingman' : /competitive/.test(s) || m.rank_type === 12 || m.rank_type === 'competitive' ? 'competitive' : 'premier';
}
const rated = v => Number.isInteger(v) && v >= 100 && v <= 60000;          // a CS Rating; the skill groups of the other modes end at 18
export function matches(raw) {
  const out = [];
  for (const m of Array.isArray(raw?.recent_matches) ? raw.recent_matches : []) {
    const mode = m && modeOf(m), at = Date.parse(m?.finished_at), score = Array.isArray(m?.score) ? m.score : [];
    if (!mode || !Number.isFinite(at) || score.length !== 2 || !score.every(Number.isInteger)) continue;
    const [low, high] = [Math.min(...score), Math.max(...score)], won = m.outcome === 'win';      // the result says whose score is whose
    if (!won && m.outcome !== 'loss' && low !== high) continue;
    out.push({ at, mode, map: mapName(m.map_name), won: won ? high : low, lost: won ? low : high, ...(mode === 'premier' && rated(m.rank) ? { rating: m.rank } : {}) });
  }
  return out;
}

// The medals in a public Steam inventory, for players csxp.gg does not know. They change seldom and are slow to read, so they are kept for an hour.
// The address they are kept under cannot be asked for from outside.
async function inventory(id, keep) {
  const key = new Request('https://lvlcs2.com/api/kept/2/' + id), had = await caches.default.match(key);
  if (had) return { open: await had.json() };
  const got = await quiet(get(STEAM + '/inventory/' + id + '/730/2?l=english&count=2000')), open = got.status === 200 ? collection(got.bytes) : null;
  if (open) keep(caches.default.put(key, json(open, 200, SHELF)));
  return { open, hidden: got.status === 401 || got.status === 403 || got.status === 200 && !open };
}
// Weeks in a row past the XP Overload threshold, from the one address of csxp.gg that is open to all. Nothing waits long for it.
async function overload(id) {
  const got = await quiet(get(CSXP + id, {}, 1e5, 2500)); if (got.status !== 200) return null;
  try { const weeks = JSON.parse(words(got)).xp_overload; return Number.isInteger(weeks) && weeks >= 0 && weeks < 1000 ? weeks : null; } catch { return null; }
}
// Level and XP as csxp.gg last read them in the game, with the time of that reading. The key has a number of requests a month, so an answer is kept
// for an hour, and while more than half of an even share is gone already nobody is asked for: the page then counts on from what it has.
export function reading(raw) {
  const d = raw?.data, at = d?.cs?.updated_at * 1000, whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, out = {};
  if (d?.cs?.exact_xp === true && whole(d.cs.level, 1, 40) && whole(d.cs.level_xp, 0, 4999) && whole(at, 1, Date.now() + 6e5)) Object.assign(out, { level: d.cs.level, xp: d.cs.level_xp, read: at });
  if (whole(d?.service_medal?.year, 2015, 2100) && whole(d.service_medal.tier, 0, 6)) out.service = { year: d.service_medal.year, tier: d.service_medal.tier };
  if (whole(d?.cs?.collectible_count, 1, 9999)) out.count = d.cs.collectible_count;
  const bans = d?.steam?.bans, days = bans?.days_since_last_ban;
  if (whole(bans?.game_bans, 0, 999)) out.gameBans = bans.game_bans;                                            // of all games on Steam
  if (out.gameBans && whole(days, 0, 9999)) out.banned = Date.now() - days * 864e5;                             // the latest moment the last one can be from
  return out;
}
export const thrifty = (limit, left, reset, now) => limit > 0 && left < limit * Math.min(1, Math.max(0, reset - now / 1000) / 2629800) / 2;
const at = name => new Request('https://lvlcs2.com/api/kept/' + name);
// One question with the key. It has a number of requests a month: when they go too fast, nobody is asked for for a while.
async function csxp(path, env, keep, most) {
  if (!env.CSXP_KEY || await caches.default.match(at('pause'))) return { status: 0 };
  const got = await quiet(get(CSXP + 'v1/players/' + path, { authorization: 'Bearer ' + env.CSXP_KEY }, most, 2500)), told = name => Number(got.said?.get(name) ?? NaN);
  const rest = got.status === 429 ? Math.min(LEVEL, Math.max(60, told('retry-after') || 60)) : got.status === 401 || got.status === 403 || thrifty(told('x-quota-limit'), told('x-quota-remaining'), told('x-quota-reset'), Date.now()) ? FRESH : 0;
  if (rest) keep(caches.default.put(at('pause'), json({}, 200, rest)));
  let raw = null; if (got.status === 200) try { raw = JSON.parse(words(got)); } catch { /* nothing then */ }
  return { status: got.status, raw, soon: got.status === 404 && !!told('retry-after') };                      // 404 with a time: looked up for the first time now
}
async function level(id, env, keep) {
  const had = await caches.default.match(at('level/' + id)); if (had) return had.json();
  const got = await csxp(id, env, keep, 1e5), out = reading(got.raw);
  if (got.status === 200 || got.status === 404) keep(caches.default.put(at('level/' + id), json(out, 200, got.soon ? 120 : LEVEL)));
  return out;
}
// The readings of the last two weeks and the one before them, oldest first: [first seen, last seen, level, XP]. They tell where the week began.
export function readings(raw, now) {
  const rows = raw?.data, whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi; if (!Array.isArray(rows)) return null;
  const good = rows.filter(x => x?.exact_xp === true && whole(x.level, 1, 40) && whole(x.level_xp, 0, 4999) && whole(x.observed_from, 1, now / 1000 + 600) && whole(x.observed_until, x.observed_from, now / 1000 + 600))
    .map(x => [x.observed_from * 1000, x.observed_until * 1000, x.level, x.level_xp]).sort((a, b) => a[0] - b[0]), first = good.findIndex(x => x[1] >= now - 14 * 864e5);
  return first < 0 ? good.slice(-1) : good.slice(Math.max(0, first - 1)).slice(-300);
}
async function week(id, env, keep) {
  const got = await csxp(id + '/xp-history', env, keep, 2e6), rows = got.status === 404 ? [] : readings(got.raw, Date.now());
  return rows ? json({ rows }, 200, FRESH) : sorry(503);
}
// Medals, coins, pins and trophies as csxp.gg lists them, under the names the game gives: the tier of a service medal and the rating of a
// Premier medal are told by its picture.
export function coins(raw) {
  const list = raw?.data?.collectibles, medals = {}, shelf = []; if (!Array.isArray(list)) return null;
  for (const x of list) {
    const art = typeof x?.image_url === 'string' && x.image_url.match(/\/images\/([a-z0-9_]{3,60}?)(?:_small)?_png\.png$/)?.[1]; if (!art || typeof x.name !== 'string') continue;
    const [, year, tier = 1] = art.match(/^service_medal_(20\d\d)(?:_(?:lvl)?([1-6]))?$/) || [];
    if (year && !(medals[year]?.tier >= +tier)) medals[year] = { tier: +tier, at: null };
    shelf.push({ name: x.name.replace(/(Service Medal) Tier \d$|^(Premier Season .*?Medal) ·.*$/, '$1$2'), image: '/api/picture/coin/' + art + '.png' });
  }
  return shelf.length ? { medals, shelf: shelf.slice(0, 600) } : null;
}
// They cost a request of their own, so they are asked for again only when their number or the service medal has changed, or after three days.
// Steam's inventory stands in for a player csxp.gg has no level of, and while its requests have to last.
async function collected(id, stands, env, keep) {
  const { count, read, service } = await stands, mark = [count, service?.year, service?.tier].join(), key = at('coins/' + id), had = count && await caches.default.match(key), old = had ? await had.json() : null;
  if (old?.mark === mark) return { open: old.open };
  const seen = async () => { const open = count ? coins((await csxp(id + '/collectibles', env, keep, 1e6)).raw) : null; if (open) keep(caches.default.put(key, json({ mark, open }, 200, COINS))); return open && { open }; };
  const known = read && await seen(); if (known) return known;
  const own = await inventory(id, keep); if (own.open) return own;
  return !read && await seen() || (old ? { open: old.open } : own);
}
async function player(kind, value, env, keep) {
  const played = id => env.LEETIFY_KEY ? quiet(get(LEETIFY + '/v3/profile?steam64_id=' + id, { _leetify_key: env.LEETIFY_KEY })) : { status: 0 };
  const page = quiet(get(STEAM + (kind === 'id' ? '/profiles/' : '/id/') + value + '/?xml=1'));
  const all = id => { const stands = level(id, env, keep); return [collected(id, stands, env, keep), played(id), overload(id), stands]; }, early = kind === 'id' ? all(value) : null;
  const got = await page;
  if (got.status !== 200) return sorry(502);
  const who = profile(words(got));
  if (!who) return json({ error: 404 }, 404, 300);
  const [{ open, hidden }, games, streak, { count, ...stands }] = await Promise.all(early || all(who.id));
  let history = null, rating = null;
  if (games.status === 200) try { const told = JSON.parse(words(games)); history = matches(told); if (rated(told?.ranks?.premier)) rating = told.ranks.premier; } catch { /* said below: the matches cannot be read now */ }
  if (games.status === 404) history = [];
  const whole = (open || hidden) && history;                                     // an answer with a part missing is asked for again soon
  return json({ ...who, updated: Date.now(), ...(open || { medals: null, shelf: [], closed: !!hidden }), ...stands, matches: history, rating, streak }, 200, whole ? FRESH : 60);
}

// A name as Steam allows it: 2 to 32 signs with a letter or digit among them.
function wanted(path) {
  const m = path.match(/^\/api\/find\/([^/]{2,300})$/); let text; try { text = m && decodeURIComponent(m[1]).trim(); } catch { return null; }
  return text && [...text].length >= 2 && [...text].length <= 32 && /[\p{L}\p{N}]/u.test(text) && !/[\p{C}]/u.test(text) ? text : null;
}

async function picture(kind, name) {
  const url = kind === 'avatar' ? 'https://avatars.fastly.steamstatic.com/' + name + '_full.jpg' : kind === 'coin' ? SITE + '/assets/coins/' + name + '.webp' : 'https://community.akamai.steamstatic.com/economy/image/' + name + '/128fx96f';
  let got = await quiet(get(url, {}, PICTURE)), days = 7;
  if (kind === 'coin' && got.status !== 200) { got = await quiet(get('https://csxp.gg/images/' + name + '_small_png.png', {}, PICTURE)); days = 1; }      // newer than the pictures here: a small one until they are added
  if (got.status !== 200 || !/^image\/(?:png|jpeg|webp)$/.test(got.type)) return sorry(got.status === 404 ? 404 : 502);
  return new Response(got.bytes, { headers: { ...SAFE, 'content-type': got.type, 'cache-control': 'public, max-age=' + days * 86400 + ', immutable' } });
}

/* ---- The short link ---- */
// Programs that draw a preview of a link in a chat. Only they get the player's name and picture in the head of the page: it costs a question to Steam.
const PREVIEW = /bot\b|facebookexternalhit|whatsapp|telegram|slack|discord|twitter|linkedin|skype|embedly|vkshare|preview/i;
const safe = s => s.replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export function preview(page, who) {
  const name = safe(who.name || who.id), title = name + ' – CS2 | LVL CS2', about = 'Service medals, badges, matches and weekly XP of ' + name + '.', url = SITE + '/p/' + who.id, image = SITE + who.avatar;
  const set = (key, value) => { page = page.replace(new RegExp('(<meta (?:property|name)="' + key + '" content=")[^"]*'), (_, head) => head + value); };
  page = page.replace(/<title>[^<]*/, () => '<title>' + title);
  for (const k of ['og:title', 'twitter:title']) set(k, title);
  for (const k of ['description', 'og:description', 'twitter:description']) set(k, about);
  set('og:url', url); set('og:type', 'profile');
  if (who.avatar) { for (const k of ['og:image', 'twitter:image']) set(k, image); for (const k of ['og:image:alt', 'twitter:image:alt']) set(k, name); set('og:image:width', '184'); set('og:image:height', '184'); set('twitter:card', 'summary'); }
  return page;
}
async function link(id, request, env) {
  const base = await quiet(get(SITE + '/calculator/', {}, PICTURE));
  if (base.status !== 200) return Response.redirect(SITE + '/calculator/#stats', 302);
  let body = base.bytes;
  if (PREVIEW.test(request.headers.get('user-agent') || '') && (await env.PLAYERS.limit({ key: visitor(request) })).success) {
    const got = await quiet(get(STEAM + '/profiles/' + id + '/?xml=1', {}, MOST, 2500)), who = got.status === 200 ? profile(words(got)) : null;
    if (who?.id === id) body = preview(words(base), who);
  }
  return new Response(body, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' } });
}

export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname, linked = path.match(/^\/p\/(7656119\d{10})\/?$/);
    if (path.startsWith('/p/') && !linked) return Response.redirect(SITE + '/calculator/#stats', 302);
    if (linked && (request.method === 'GET' || request.method === 'HEAD')) return link(linked[1], request, env);
    if (request.method !== 'GET') return sorry(405);
    const from = request.headers.get('sec-fetch-site');
    if (from && from !== 'same-origin' && from !== 'none') return sorry(403);    // other sites cannot use it for their visitors
    const { origin, pathname } = new URL(request.url);
    const asked = pathname.match(/^\/api\/player\/(?:(id)\/(7656119\d{10})|(name)\/([\w-]{2,32}))$/), shown = pathname.match(/^\/api\/picture\/(?:(avatar)\/([0-9a-f]{40})\.jpg|(item)\/([\w-]{60,400})\.png|(coin)\/([a-z0-9_]{3,60})\.png)$/);
    const weekly = pathname.match(/^\/api\/week\/(7656119\d{10})$/), sought = asked || shown || weekly ? null : wanted(pathname);
    if (!asked && !shown && !weekly && !sought) return sorry(404);
    // What was read a moment ago is handed out again. The question mark and all behind it are left out, so they cannot force a new reading.
    const key = new Request(origin + (asked || sought ? pathname.toLowerCase() : pathname)), cache = caches.default, had = await cache.match(key);
    if (had) return had;
    const gate = asked || sought || weekly ? env.PLAYERS : env.PICTURES;
    if (!gate || !(await gate.limit({ key: visitor(request) })).success) return sorry(429);
    const answer = sought ? await find(sought) : weekly ? await week(weekly[1], env, p => ctx.waitUntil(p)) : asked ? await player(asked[1] || asked[3], asked[2] || asked[4], env, p => ctx.waitUntil(p)) : await picture(shown[1] || shown[3] || shown[5], shown[2] || shown[4] || shown[6]);
    if (/max-age/.test(answer.headers.get('cache-control'))) ctx.waitUntil(cache.put(key, answer.clone()));
    return answer;
  }
};
