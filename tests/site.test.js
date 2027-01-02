'use strict';
// Checks on the pages themselves: their files, languages, search tags, version and weekly mission.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { missionForWeek, MODES, MEDAL, AVERAGE, baseXP, fromBase, calendar, estimate } = require('../engine/calculator');
const typical = require('../engine/typical');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const home = read('index.html'), calculator = read('calculator/index.html'), modes = read('xp/index.html');
// Each page with the folder it sits in, which is also its address after lvlcs2.com/
const PAGES = [['', home], ['calculator/', calculator], ['xp/', modes]];
const sandbox = {};
for (const file of ['i18n.js', 'medals/text.js', 'xp/text.js']) vm.runInNewContext(read(file), sandbox);
const I18N = sandbox.LVL_I18N, MEDALS = sandbox.LVL_MEDALS, XP = sandbox.LVL_XP;
const LANGS = ['en', 'ar', 'es', 'pt', 'ru', 'tr', 'de', 'pl'];
const HREFLANG = ['en', 'ar', 'es', 'pt-BR', 'ru', 'tr', 'de', 'pl'];

test('the pages and the translations list the same eight languages', () => {
  for (const file of ['app.js', 'medals/medals.js', 'xp/xp.js']) assert.match(read(file), /LANGS = \['en', 'ar', 'es', 'pt', 'ru', 'tr', 'de', 'pl'\]/, file);
  for (const table of [I18N, MEDALS, XP]) assert.deepEqual(Object.keys(table).sort(), [...LANGS].sort());
});

test('every language has every text, with the same placeholders', () => {
  const holes = s => typeof s === 'string' ? [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join() : '';
  for (const lang of LANGS) assert.deepEqual(Object.entries(XP[lang].rules).map(([key, text]) => [key, holes(text)]), Object.entries(XP.en.rules).map(([key, text]) => [key, holes(text)]), lang + ' rules of the modes');
  for (const table of [I18N, MEDALS, XP]) for (const lang of LANGS) {
    for (const key of Object.keys(table.en)) {
      assert.ok(key in table[lang], lang + ' is missing ' + key);
      const value = table[lang][key];
      if (typeof value === 'string') {
        assert.ok(value.trim(), lang + '.' + key + ' is empty');
        assert.equal(holes(value), holes(table.en[key]), lang + '.' + key + ' placeholders');
      }
    }
  }
});

// The ranks carry the names CS2 gives them in each language. It has no Arabic, so Arabic players read the English ones in the game too.
test('every level from 1 to 40 has a rank in every language', () => {
  for (const lang of LANGS) {
    const ranks = MEDALS[lang].ranks; if (lang === 'ar') { assert.equal(ranks, null); continue; }
    const from = Object.keys(ranks).map(Number), names = Object.values(ranks);
    assert.deepEqual([from[0], from.at(-1)], [1, 40], lang); assert.ok(from.length >= 15 && from.every((x, i) => !i || x > from[i - 1]), lang);
    assert.equal(new Set(names).size, names.length, lang); assert.ok(names.every(x => x.trim() && !/[<&]/.test(x)), lang);
  }
});

// The Service Medal page can be read before, or without, its scripts. Its markup then has to say what the text table says.
test('the Service Medal page carries its English text in the markup', () => {
  const words = key => MEDALS.en[key] ?? I18N.en[key];
  const texts = [...home.matchAll(/ data-t="(\w+)"[^>]*>([^<]+)</g)], figures = [...home.matchAll(/ data-n="(\w+)"[^>]*>([^<]+)</g)];
  assert.ok(texts.length > 60 && figures.length > 7);
  for (const [, key, text] of texts) assert.equal(text, words(key), key);
  for (const [, key, text] of figures) assert.match(text, new RegExp('^' + words(key).split(/\{\w+\}/).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+') + '$'), key);
  for (const [, key] of home.matchAll(/ data-[tnl]="(\w+)"/g)) assert.ok(words(key), key + ' has no text');
});

test('all pages start from the same match: 8 rounds won in 30 minutes', () => {
  assert.equal(typical.ROUNDS, 8);
  for (const key of ['premier', 'competitive']) { const { value, minutes } = typical.matchOf(key); assert.deepEqual([value, minutes], [8, 30], key); }
  for (const [folder, page] of PAGES) assert.ok(page.indexOf('engine/calculator.js') < page.indexOf('engine/typical.js') && page.indexOf('engine/typical.js') < page.search(/(?:app|medals|xp)\.js\?/), folder + ' loads it before its own script');
  // The player's own rounds and minutes replace it, and a better player is not compared by an average player's score.
  assert.deepEqual((m => [m.value, m.minutes])(typical.matchOf('competitive', { rounds: 11.5, tune: { competitive: { minutes: 38 } } })), [11.5, 38]);
  assert.ok(typical.matchOf('casual', { rounds: 12 }).value > typical.matchOf('casual').value);
});

test('Premier and Competitive lead the comparison, and no other modes tie', () => {
  const rate = rounds => typical.MODES.map(m => { const match = typical.matchOf(m.key, { rounds }); return [m.key, baseXP(match) / match.minutes]; }).sort((a, b) => b[1] - a[1]);
  for (let rounds = 1; rounds <= 13; rounds += .5) assert.deepEqual(rate(rounds).slice(0, 2).map(x => x[0]).sort(), ['competitive', 'premier'], rounds + ' rounds');
  assert.equal(new Set(rate(8).map(x => x[1].toFixed(3))).size, 7);
});

test('the figures written into the Service Medal page are the ones the engine gives', () => {
  const match = typical.matchOf('competitive'), pace = Math.ceil(1125 / baseXP(match));      // the matches that use up the 4× of a week
  const daily = target => { const year = calendar({ start: '2027-01-01', end: '2027-12-31', current: 0, target, level: 1, xp: 0, missions: true, reward: AVERAGE, weekXP: 0 }); return estimate(year, match).minutes / year.days; };
  assert.ok(home.includes('>The first colour costs ' + Math.round(daily(1)) + ' minutes a day, the sixth ' + Math.round(daily(6) / 60) + ' hours<'));
  assert.ok(home.includes('id="hueTime">' + Math.round(daily(1)) + ' min<'));
  const weeks = Math.ceil(MEDAL / (Math.floor(fromBase(pace * baseXP(match))) + AVERAGE));
  assert.ok(home.includes('id="total">' + Math.round(weeks * pace * match.minutes / 60) + ' h<'));
  assert.ok(home.includes('>Your average in Premier or Competitive. Not sure? Leave it at ' + typical.ROUNDS + '.<'));
});

// The page about the XP of the modes is written by the engine, in every language, and a search engine reads what a player reads.
test('the table of the modes says what the engine gives', () => {
  const { ROWS, level, lost, main } = require('../xp/xp.js'), plain = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.deepEqual(ROWS.map(r => r.key).sort(), typical.MODES.map(m => m.key).filter(key => key !== 'competitive').sort(), 'Premier and Competitive share a row, and nothing is missing');
  assert.deepEqual(['premier', 'competitive'].map(key => { const m = typical.matchOf(key); return [baseXP(m), m.minutes, m.factor]; }).map(String).filter((x, i, a) => x !== a[0]), [], 'so they have to be the same');
  assert.equal(ROWS[0].key, 'premier'); for (const [i, r] of ROWS.entries()) { const m = typical.matchOf(r.key); assert.equal(Math.floor(r.xp + 1e-9), baseXP(m), r.key); assert.ok(!i || r.speed < ROWS[i - 1].speed, r.key); }
  assert.deepEqual([level, lost], [6, 300]);
  for (const lang of LANGS) {
    const T = { ...I18N[lang], ...XP[lang] }, page = read((lang === 'en' ? '' : lang + '/') + 'xp/index.html'), n = new Intl.NumberFormat(T.locale, { useGrouping: 'always', maximumFractionDigits: 0 });
    assert.ok(page.includes('>' + T.h1 + '</h1>') && page.includes('<main data-lang="' + lang + '">'), lang);
    assert.deepEqual([...page.matchAll(/<tr data-key="(\w+)"[^]*?<b>\+([^<]+)<\/b>/g)].map(m => [m[1], m[2]]), ROWS.map(r => [r.key, n.format(r.xp * 4)]), lang);
    for (const figure of [4500, 7500, 11166, 5000]) assert.ok(plain(page).includes(plain(n.format(figure))), lang + ' ' + figure);
    assert.doesNotMatch(page.match(/<main[^]*<\/main>/)[0], /\{\w+\}|undefined|NaN|\*|\.\.</, lang);
    assert.ok(main(T, '/x/').includes('href="/x/calculator/#calculator"'), 'the way to the calculator in the language chosen on the page');
  }
});

test('every file the pages ask for is in the site', () => {
  for (const [folder, page] of [...PAGES, ...LANGS.slice(1).flatMap(l => PAGES.map(([folder]) => [l + '/' + folder, read(l + '/' + folder + 'index.html')]))]) {
    const local = [...page.matchAll(/ (?:src|href|srcset)="([^"]+)"/g)].flatMap(m => m[1].split(', ')).map(p => p.replace(/ \d+w$|[?#].*/g, '')).filter(p => p && !/^https?:/.test(p));
    assert.ok(local.length > 8);
    for (const file of local) assert.ok(file.startsWith('/') && fs.existsSync(path.join(root, file, file.endsWith('/') ? 'index.html' : '')), folder + ' asks for ' + file);
    assert.ok(fs.existsSync(path.join(root, page.match(/og:image" content="https:\/\/lvlcs2\.com\/([^"?]+)/)[1])), folder + ' share picture');
  }
  // The address changes with the language, so a script must not ask for a file by a relative path.
  for (const file of ['app.js', 'stage.js', 'stats.js', 'card.js', 'medals/medals.js', 'medals/medal.js', 'premier.js', 'medals/coin.js', 'xp/xp.js']) assert.doesNotMatch(read(file), /(?:src|srcset|href)="(?:\.\.?\/|assets|medals|calculator)|(?:fetch|new URL)\('(?!\/|https?:)[a-z.]|[=:] '(?:\.\.\/|assets\/(?!medal-' \+ y))/, file);
  for (const m of read('style.css').matchAll(/url\((assets\/[^)]+)\)/g)) assert.ok(fs.existsSync(path.join(root, m[1])), m[1]);
  for (const m of read('404.html').matchAll(/(?:src="|url\(')\/(assets\/[^"']+)/g)) assert.ok(fs.existsSync(path.join(root, m[1])), m[1]);
  for (const year of [2026, 2027]) for (let tier = 1; tier <= 6; tier++) for (const hd of ['', '-hd']) {
    assert.ok(fs.existsSync(path.join(root, 'assets/medal-' + year + '-' + tier + hd + '.webp')), year + ' medal ' + tier + hd);
    assert.ok(fs.existsSync(path.join(root, 'assets/medal-' + year + '-' + tier + hd + '.avif')), 'its lighter copy (tools/pack-art.cjs): ' + year + ' medal ' + tier + hd);
  }
});

const policy = page => page.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)[1];
// Whether the policy lets a page ask for an address, as a browser decides it: a path that ends in a slash covers what lies below it, any other path only itself.
function lets(directive, address) {
  const { host, pathname } = new URL(address), sources = policy(home).split('; ').find(x => x.startsWith(directive + ' ')).split(' ').slice(1);
  return sources.some(source => {
    const [, name, path] = source.match(/^https:\/\/([^/]+)(\/.*)?$/) || [];
    return name && (name.startsWith('*.') ? host.endsWith(name.slice(1)) : host === name) && (!path || (path.endsWith('/') ? pathname.startsWith(path) : pathname === path));
  });
}

test('the visit counters can load and report, and nothing else from their hosts', () => {
  // Cloudflare adds its counter to every page by itself, with a version in the address, and it reports to this site.
  assert.ok(lets('script-src', 'https://static.cloudflareinsights.com/beacon.min.js/vce701823e78c4301a35b7e07294d87301792088814092'));
  assert.match(policy(home), /; connect-src 'self' /);
  // Google's tag turns to its second address when the first cannot be reached.
  assert.ok(lets('script-src', 'https://www.googletagmanager.com/gtag/js?id=G-0'));
  for (const address of ['https://www.google-analytics.com/g/collect?v=2', 'https://www.google.com/g/collect?v=2']) assert.ok(lets('connect-src', address), address);
  for (const [directive, address] of [['script-src', 'https://www.googletagmanager.com/gtm.js?id=GTM-0'], ['script-src', 'https://static.cloudflareinsights.com/other.js'], ['connect-src', 'https://www.google.com/search?q=1']]) assert.ok(!lets(directive, address), address);
});

test('the security policy holds: no inline script but the structured data', () => {
  assert.match(policy(home), /^default-src 'self'; script-src 'self' https:/);
  assert.doesNotMatch(policy(home).match(/script-src [^;]+/)[0], /unsafe|\*|data:|blob:/);
  for (const [, page] of PAGES) assert.equal(policy(home), policy(page));
  for (const [, page] of PAGES) {
    for (const m of page.matchAll(/<script\b([^>]*)>([^]*?)<\/script[^>]*>/gi)) {
      if (/type="application\/ld\+json"/.test(m[1])) { JSON.parse(m[2]); continue; }
      assert.match(m[1], / src="/, 'inline script: ' + m[2].slice(0, 60));
      assert.equal(m[2], '');
    }
    assert.doesNotMatch(page, / on[a-z]+="/);
  }
});

// The page font comes in three parts. A letter that two parts claim, or the wrong one, costs every visitor a file they do not need.
test('each letter of the page font belongs to one part of it, and the site needs only the first two', () => {
  const css = read('style.css'), parts = Object.fromEntries([...css.matchAll(/Kufi-(\w+)\.woff2[^]*?unicode-range: ([^;]+);/g)].map(([, part, list]) => [part, list.split(',').map(x => x.trim().slice(2).split('-').map(h => parseInt(h, 16)))]));
  const of = u => Object.keys(parts).filter(part => parts[part].some(([a, b = a]) => u >= a && u <= b));
  assert.deepEqual(Object.keys(parts).sort(), ['arabic', 'latin', 'rare']);
  for (let u = 0; u < 0x11000; u++) assert.ok(of(u).length < 2, 'U+' + u.toString(16) + ' in ' + of(u));
  for (const { part, chars } of require('../tools/split-font.cjs').split()) if (part !== 'rare') for (const u of chars) assert.deepEqual(of(u), [part], 'U+' + u.toString(16));
  const texts = JSON.stringify([I18N, MEDALS, XP]) + home + calculator + modes + read('app.js') + read('medals/medals.js') + read('xp/xp.js');
  for (const c of new Set(texts)) assert.notDeepEqual(of(c.codePointAt(0)), ['rare'], 'the site writes ' + c);
});

// Runs boot.js on an address of a page. Returns the canonical link it leaves, the address it moves on to, if any, the language it finds
// and what a file that does not arrive does to the page.
function boot(page, search, hash = '', kept = {}, languages = [], pathname = '/' + (PAGES.find(p => p[1] === page)?.[0] || '')) {
  const added = [], main = { href: page.match(/<link rel="canonical" href="([^"]+)">/)?.[1] }, links = [...page.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map(m => ({ hreflang: m[1], href: m[2] }));
  const held = new Set(), root = { classList: { add: c => held.add(c), remove: c => held.delete(c), contains: c => held.has(c) }, dataset: { page: page.match(/<html[^>]* data-page="(\w+)"/)?.[1], lang: page.match(/<html[^>]* data-lang="(\w+)"/)?.[1] } };
  let to = null, fail = null, shown = null;
  const box = { URLSearchParams, URL, setTimeout() {}, addEventListener: (type, fn) => { if (type === 'error') fail = fn; }, navigator: { languages }, history: { replaceState: (a, b, v) => { shown = v; } }, location: { pathname, search, hash, protocol: 'https:', origin: 'https://lvlcs2.com', replace: v => { to = v; } }, localStorage: { getItem: key => kept[key] ?? null }, document: { currentScript: null, documentElement: root, createElement: () => ({}), querySelectorAll: () => links, querySelector: () => main, head: { append: l => added.push(l) } } };
  vm.runInNewContext(read('boot.js'), box);
  assert.deepEqual(added, [], 'no second canonical link');
  return { canonical: main.href, to, shown, lang: box.LVL_LANG, root, waits: () => held.has('wait'), lost: src => fail({ target: { localName: 'script', src } }) };
}

test('the start finds the language, and a lost file never leaves the page empty', () => {
  const plans = lang => ({ 'lvl.panorama.state': JSON.stringify({ prefs: { lang } }) });
  for (const [search, kept, languages, want] of [['?lang=de', plans('ar'), ['pl'], 'de'], ['', plans('ar'), ['pl'], 'ar'], ['', { 'medal.2026.lang': 'tr' }, ['pl'], 'tr'], ['', {}, ['fr-FR', 'pt-BR'], 'pt'], ['?lang=xx', { 'lvl.panorama.state': '{' }, ['fr'], 'en']]) assert.equal(boot(home, search, '', kept, languages).lang, want);
  const page = boot(home, '?lang=ar');
  assert.equal(page.root.lang, 'ar'); assert.equal(page.root.dir, 'ltr', 'no language turns the layout round');
  page.lost('https://lvlcs2.com/analytics.js?v=1'); page.lost('https://www.googletagmanager.com/gtag/js');
  assert.ok(page.waits(), 'an ad blocker does not open the page early');
  page.lost('https://lvlcs2.com/app.js?v=1');
  assert.ok(!page.waits()); assert.equal(page.root.dir, 'ltr');       // open, as it was written, in English
});

test('the address of an open profile is its link, and no counter is told', () => {
  const ID = '76561197960287930', opened = (pathname, state) => {
    const root = { classList: { add() {}, remove() {}, contains: () => false }, dataset: { page: 'calculator' } }; let shown = null;
    const box = { URLSearchParams, URL, setTimeout() {}, addEventListener() {}, navigator: { languages: ['en'] }, history: { state, replaceState: (a, b, v) => { shown = v; } }, location: { pathname, search: '', hash: '', protocol: 'https:', origin: 'https://lvlcs2.com' }, localStorage: { getItem: () => null }, document: { currentScript: null, documentElement: root, createElement: () => ({}), querySelectorAll: () => [], querySelector: () => null, head: { append() {} } } };
    vm.runInNewContext(read('boot.js'), box); return [box.LVL_LINK, box.LVL_GUEST, shown];
  };
  assert.deepEqual(opened('/p/' + ID, null), [ID, true, '/calculator/#stats'], 'a link someone sent'); assert.deepEqual(opened('/p/' + ID, { profile: 'guest' }), [ID, true, '/calculator/#stats']);
  assert.deepEqual(opened('/p/' + ID, { profile: 'own' }), [ID, false, '/calculator/#stats'], 'loaded again after it was opened here'); assert.deepEqual(opened('/calculator/', null), [null, false, null]);
  // address() of app.js: the counter is over before the short link is shown, and never earlier than the visit is counted.
  const code = read('app.js').replace(/\r\n/g, '\n').match(/  function address\(\) \{\n[\s\S]*?\n  \}\n/)[0], at = (tab, visited, id, beacon) => {
    const said = [], box = { tab, visited, stats: { shown: () => id, guest: () => false }, usual: () => '/de/calculator/?season=2026', __cfBeacon: beacon, document: { querySelector: () => null, createElement: () => ({}), head: { append: m => said.push(m.name + ' ' + m.content) } } };
    box.history = { replaceState: (state, _, v) => said.push(v, state && state.profile, box.__cfBeacon) }; vm.runInNewContext(code + 'address();', box); return JSON.parse(JSON.stringify(said));
  }, token = { token: 'x' };
  assert.deepEqual(at('stats', true, ID, token), ['referrer strict-origin', '/p/' + ID, 'own', null]); assert.deepEqual(at('stats', true, ID, undefined), ['referrer strict-origin', '/p/' + ID, 'own', { load: 'single' }]);
  for (const [tab, visited, id, hash] of [['stats', false, ID, '#stats'], ['stats', true, null, '#stats'], ['calc', true, ID, '#calculator'], ['week', true, ID, '#tracker'], ['card', true, ID, '#profile']]) assert.deepEqual(at(tab, visited, id, token), ['/de/calculator/?season=2026' + hash, null, token]);
});

test('Google starts only when allowed, with the short address, and never again once a profile is open', () => {
  const start = (kept, pathname = '/de/calculator/') => {
    const scripts = [], cookies = [], box = { URL, URLSearchParams, Date, location: { origin: 'https://lvlcs2.com', pathname, search: '?season=2027&utm_source=steam' }, localStorage: { getItem: () => JSON.stringify(kept) }, addEventListener() {},
      document: { referrer: 'https://example.org/a?b=1', querySelector: () => ({ content: 'G-ABCDEF1' }), createElement: () => ({}), head: { append: s => scripts.push(s.src) }, set cookie(v) { cookies.push(v); } } };
    box.window = box; vm.runInNewContext(read('analytics.js'), box); return { box, scripts, cookies, said: () => JSON.parse(JSON.stringify((box.dataLayer || []).map(a => [...a]))) };
  };
  const yes = start('all'), said = yes.said(); assert.equal(yes.scripts.length, 1); assert.deepEqual(said.map(a => a[0]), ['set', 'consent', 'js', 'config'], 'the settings come first, or Google passes them over');
  assert.equal(said[0][1].page_location, 'https://lvlcs2.com/calculator/?utm_source=steam'); assert.equal(said[0][1].page_referrer, 'https://example.org/'); assert.equal(said[0][1].cookie_domain, 'none');
  yes.box.LVL_ANALYTICS('over'); assert.equal(yes.box['ga-disable-G-ABCDEF1'], true); yes.box.LVL_ANALYTICS('all'); assert.equal(yes.box['ga-disable-G-ABCDEF1'], true);
  yes.box.LVL_ANALYTICS('min'); for (const name of ['_ga=', '_ga_ABCDEF1=']) for (const whole of [true, false]) assert.ok(yes.cookies.some(c => c.startsWith(name) && c.includes('Domain=') === whole && c.includes('Max-Age=0')), name);
  for (const [pathname, want] of [['/xp/', '/xp/'], ['/ar/xp/', '/xp/'], ['/ar/', '/'], ['/', '/'], ['/xpx/', '/']]) assert.equal(start('all', pathname).said()[0][1].page_location, 'https://lvlcs2.com' + want + '?utm_source=steam', pathname);
  const later = start(null); later.box.LVL_ANALYTICS('over'); later.box.LVL_ANALYTICS('all'); assert.equal(later.scripts.length, 0); assert.equal(start('min').scripts.length, 0);
});

test('the pages of the languages are the ones the texts give (node tools/build-pages.cjs)', () => {
  for (const [file, text] of Object.entries(require('../tools/build-pages.cjs').build())) assert.ok(read(file).replace(/\r\n/g, '\n') === text, file + ' is out of date');
});

test('the privacy policy and the terms say the same in every language, and name what the site uses', () => {
  const { TEXT } = require('../tools/legal-text.cjs'), holes = s => [...s.matchAll(/\{\w+\}/g)].map(m => m[0]).sort().join();
  for (const kind of ['privacy', 'terms']) for (const lang of LANGS) {
    const doc = TEXT[lang][kind], en = TEXT.en[kind], page = read((lang === 'en' ? '' : lang + '/') + kind + '/index.html');
    assert.deepEqual(doc.parts.map(p => p.map(holes)), en.parts.map(p => p.map(holes)), lang + ' ' + kind);
    assert.doesNotMatch(page, /\{\w+\}|undefined|noindex| on[a-z]+="|<script(?![^>]* src=)/, lang + ' ' + kind);
    for (const m of page.matchAll(/(?:src|href)="(\/[^"?]*)/g)) assert.ok(fs.existsSync(path.join(root, m[1], m[1].endsWith('/') ? 'index.html' : '')), kind + ' ' + lang + ' ' + m[1]);
  }
  for (const name of ['Cloudflare Web Analytics', 'Google Analytics', 'GitHub Pages']) assert.ok(read('privacy/index.html').includes(name), name);
  for (const [folder, page] of PAGES) for (const kind of ['privacy/', 'terms/']) assert.ok(page.includes('data-legal="' + kind + '"'), folder + ' links to ' + kind);
});

test('search engines see each page in eight languages', () => {
  const sitemap = read('sitemap.xml');
  for (const [folder, page] of PAGES) {
    const address = 'https://lvlcs2.com/' + folder, at = l => 'https://lvlcs2.com/' + (l === 'en' ? '' : l + '/') + folder;
    assert.deepEqual([...page.matchAll(/<link rel="canonical" href="([^"]+)">/g)].map(m => m[1]), [address], 'the one canonical link stands in the file');
    for (const [search, want] of [['', 'en'], ['?lang=ar', 'ar'], ['?season=2027&lang=pt-BR&want=3', 'pt'], ['?lang=en', 'en'], ['?lang=xx', 'en']]) assert.equal(boot(page, search).canonical, at(want), search);
    assert.ok(sitemap.includes('<loc>' + address + '</loc>'), 'sitemap ' + address);
    for (const [i, lang] of HREFLANG.entries()) {
      const own = at(LANGS[i]), text = i ? read(LANGS[i] + '/' + folder + 'index.html') : page;
      assert.ok(sitemap.includes('<loc>' + own + '</loc>'), 'sitemap ' + own);
      for (const p of [page, text]) assert.ok(p.includes('<link rel="alternate" hreflang="' + lang + '" href="' + own + '">'), folder + lang);
      if (i) assert.ok(text.includes('<link rel="canonical" href="' + own + '">') && text.includes(' data-lang="' + LANGS[i] + '"'), own);
      assert.match(text, new RegExp('<html lang="' + lang + '" dir="ltr"'));
      assert.doesNotMatch(text, /noindex/);
      for (const m of text.matchAll(/ data-t="(\w+)"[^>]*>([^<]*)</g)) assert.ok(m[2].trim(), own + ' has no text for ' + m[1]);
    }
  }
  assert.equal(sitemap.match(/<url>/g).length, PAGES.length * HREFLANG.length);
  assert.match(read('robots.txt'), /Sitemap: https:\/\/lvlcs2\.com\/sitemap\.xml/);
  assert.equal(read('CNAME').trim(), 'lvlcs2.com');
});

test('a season that is over is planned no more, and what was saved in it stays readable', () => {
  const Seasons = require('../engine/season');
  assert.deepEqual([...Seasons.open], [2027]); assert.ok(Seasons.open.every(y => Seasons.years.includes(y)));
  assert.ok(Seasons.years.includes(2026) && Seasons.validDate('2026-12-30'), 'saved plans, codes and missions of 2026');
  assert.doesNotMatch(calculator, /data-season=|2026/); for (const l of LANGS) assert.match(I18N[l].title, /2027/) || assert.doesNotMatch(I18N[l].title, /2026/);
});

// Before version 3.2 the calculator was the home page, and its links are all over Steam, Discord and search results.
test('an address of the earlier calculator still opens the calculator', () => {
  for (const [search, hash] of [['?season=2027&lang=en&lead=goal&have=0&want=3&lvl=14&xp=1800&btw=1', '#calculator'], ['?season=2026', ''], ['', '#tracker'], ['?lang=ar', '#profile'], ['', '#calculator']]) {
    assert.equal(boot(home, search, hash).to, '/calculator/' + search + hash);
    assert.equal(boot(calculator, search, hash).to, null, 'and stays there');
  }
  for (const [search, hash] of [['', ''], ['?lang=ar', ''], ['?utm_source=steam', ''], ['', '#easy']]) assert.equal(boot(home, search, hash).to, null, 'the home page stays: ' + search + hash);
  const arabic = home.replace('<html lang="en"', '<html data-lang="ar" lang="ar"'); assert.equal(boot(arabic, '?want=3', '', {}, [], '/ar/').to, '/ar/calculator/?want=3', 'in its language');
});

// A browser takes what follows two slashes for another site and refuses to write such an address, which stopped the calculator.
test('a link with a slash too many, or with the name of the file, opens the same page', () => {
  for (const [page, pathname, want] of [[calculator, '//calculator/', '/calculator/?want=3#calculator'], [calculator, '/calculator//', '/calculator/?want=3#calculator'], [calculator, '/calculator/index.html', '/calculator/?want=3#calculator'], [home, '/index.html', '/?want=3#calculator'], [home, '//', '/?want=3#calculator'], [modes, '//ar//xp/', '/ar/xp/?want=3#calculator'], [calculator, '/calculator/', null]]) assert.equal(boot(page, '?want=3', '#calculator', {}, ['en'], pathname).shown, want, pathname);
});

test('the address names the language, and the addresses of version 3.3 move on', () => {
  for (const [page, search, hash, languages, want] of [[home, '', '', ['ar-IQ'], '/ar/'], [home, '?utm_source=steam', '#easy', ['pt-BR'], '/pt/?utm_source=steam#easy'], [calculator, '?want=3&lang=de', '#calculator', [], '/de/calculator/?want=3#calculator'], [home, '', '', ['en-US'], null], [home, '?want=3', '', ['ar'], null], [modes, '', '', ['ar-IQ'], '/ar/xp/'], [modes, '?utm_source=x', '', ['de'], '/de/xp/?utm_source=x'], [modes, '', '', ['en-US'], null]]) assert.equal(boot(page, search, hash, {}, languages).shown, want, search);
  for (const l of LANGS.slice(1)) for (const folder of ['', 'calculator/', 'privacy/', 'terms/']) assert.ok(read(folder + l + '.html').includes('content="0; url=/' + l + '/' + folder + '"'), folder + l);
});

test('the pages, their scripts and the changelog carry one version', () => {
  const top = read('CHANGELOG.md').match(/^## (\d+\.\d+\.\d+)/m)[1];
  for (const [folder, page] of PAGES) assert.deepEqual([...new Set([...page.matchAll(/\?v=([\d.]+)"/g)].map(m => m[1]))], [top], folder);
});

test('mission.json holds missions the page accepts for their own weeks', () => {
  const data = JSON.parse(read('mission.json'));
  if (!Object.keys(data).length) return;             // {} hides the mission
  const { next, past = [] } = data;
  // The weeks before stay under `past`, newest first and without a gap, eight at most: players who were away get their missions from there.
  const first = Date.parse('2026-12-16'), back = Math.min(8, (Date.parse(data.week) - first) / (7 * 864e5));
  assert.deepEqual(past.map(m => m.week), Array.from({ length: back }, (_, i) => new Date(Date.parse(data.week) - (i + 1) * 7 * 864e5).toISOString().slice(0, 10)), 'move the mission of the week before to the top of `past`');
  const copy = read('app.js').match(/let MISSION = (\{[\s\S]*?\n  \});/)[1]; assert.deepEqual(new Function('return ' + copy)(), data, 'the copy in app.js is the same');
  if (next) assert.equal(Date.parse(next.week) - Date.parse(data.week), 7 * 864e5, 'next is the week after');
  for (const m of next ? [data, next, ...past] : [data, ...past]) {
    const mission = missionForWeek(m.week, m);
    assert.ok(mission, 'mission.json is not accepted: ' + m.week);
    assert.equal(mission.goals.length, mission.payouts.length);
    assert.ok(MODES.some(x => x.type !== 'hourly' && x.name === mission.mode), 'mission.json names an unknown mode: ' + mission.mode);
  }
});

test('the first visit, the theme and the support button have their parts on the page', () => {
  for (const id of ['welcome', 'welcomeForm', 'wLevel', 'wXP', 'welcomeSkip', 'tour', 'tourNext', 'tourSkip', 'tourAgain', 'theme', 'cup', 'cupTop', 'support', 'supportAgain'])
    assert.equal(calculator.split(' id="' + id + '"').length, 2, id);
  assert.match(calculator, /<a [^>]*href="https:\/\/buymeacoffee\.com\/mrm7md30" target="_blank" rel="noopener noreferrer"/);
  assert.match(read('style.css'), /url\(assets\/lvl-cs2-ink\.svg\)/);
  assert.match(read('assets/lvl-cs2-ink.svg'), /<svg/);
});

test('nothing in My Stats stays in view, because the badges below would slide under it', () => {
  const sticky = [...read('style.css').matchAll(/([^{}]+)\{[^{}]*position: sticky[^{}]*\}/g)].map(m => m[1].trim()).filter(s => /\.arena|\.modes/.test(s));
  assert.ok(sticky.length > 0);
  for (const s of sticky) assert.match(s, /\.calc:not\(\.stats\)/, s);
});

test('a player answer is never taken from the browser store, and a page without a player shows no badges', () => {
  const stats = read('stats.js');
  assert.match(stats, /fetch\('\/api\/' \+ path, \{ mode: 'same-origin', credentials: 'omit', cache: 'no-store', signal \}\)/); assert.equal(stats.split('fetch(').length, 2, 'every question goes through ask()');
  assert.match(stats, /if \(!on\) \{ \$\('sCase'\)\.hidden = \$\('sVs'\)\.hidden = true; return; \}/);
});

test('what opens in place is moved by the shared fold', () => {
  for (const [folder, page] of PAGES) for (const [tag] of page.matchAll(/<details class="(?!info)[^>]*>/g)) assert.ok(tag.includes('data-fold'), folder + tag);
  assert.match(read('boot.js'), /globalThis\.LVL_FOLD = /);
});

test('a name has its looks in one style sheet only', () => {
  // The first page loads both sheets, and a name used in both has taken its scoreboard apart. The ones below were looked at and are meant or harmless; give a new part a name of its own.
  const known = 'at bad bar btn cap caret cup cookie entry face field gold held hint legal live meter num on out over pcard quiet row shut sm steps tabs top wait weeks what wide won'.split(' ');
  const names = file => new Set([...read(file).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)].flatMap(m => [...m[1].matchAll(/\.([a-z][\w-]*)/gi)]).map(m => m[1]));
  const own = names('medals/medals.css');
  const table = [...names('xp/xp.css')].filter(name => !['btn', 'num', 'tag', 'tale'].includes(name));
  assert.deepEqual(table.filter(name => own.has(name) || names('style.css').has(name)), [], 'the page of the modes loads all three');
  assert.deepEqual([...names('style.css')].filter(name => own.has(name) && !known.includes(name)), []);
  assert.match(read('style.css'), /picture > source \{ display: none; \}/, 'a source takes no cell of the grid its picture stands in');
});

test('of two tabs only the one in use writes, and the other takes over what has changed', () => {
  const app = read('app.js'), from = app.indexOf('  const OWN = ['), to = app.indexOf('  function catchUp()'), end = app.indexOf('\n', app.indexOf("addEventListener('focus', catchUp)"));
  assert.ok(from > 0 && to > from && end > to);
  const kept = new Map([['lvl.panorama.state', '{"log":[]}']]), localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
  const open = () => {
    const tab = { used: false, loads: 0, on: {} }, hear = (name, act) => { (tab.on[name] ||= []).push(act); };
    const page = { localStorage, visiting: () => false, location: { reload: () => tab.loads++ }, addEventListener: hear, document: { get hidden() { return !tab.used; }, hasFocus: () => tab.used, addEventListener: hear } };
    tab.store = vm.runInNewContext('(() => {' + app.slice(from, end) + '\nreturn store; })()', page);
    tab.look = v => { tab.used = v; if (v) for (const act of [...tab.on.visibilitychange, ...tab.on.focus]) act(); };
    return tab;
  };
  const a = open(), b = open();
  a.look(true); a.store.set('state', { log: [960] }); a.look(false);
  b.store.set('state', { log: [] }); assert.equal(kept.get('lvl.panorama.state'), '{"log":[960]}');                // in the background: nothing is put back
  b.look(true); assert.equal(b.loads, 1); b.store.set('state', { log: [] }); assert.equal(kept.get('lvl.panorama.state'), '{"log":[960]}');      // on its way to load again
  const c = open(); c.look(true); assert.equal(c.loads, 0); c.store.set('state', { log: [960, 480] }); c.look(false); c.look(true); assert.equal(c.loads, 0);
  const d = open(); d.store.set('state', { log: [7] }); assert.equal(kept.get('lvl.panorama.state'), '{"log":[960,480]}'); d.look(true); assert.deepEqual([d.loads, kept.get('lvl.panorama.state')], [0, '{"log":[7]}']);      // an answer that came in the background is kept once the tab is looked at
  a.store.set('weekly', { xp: 1 }); assert.equal(kept.get('lvl.panorama.weekly'), undefined);                       // told by the tab in use only
  a.store.set('player', { id: 1 }); assert.equal(kept.get('lvl.panorama.player'), '{"id":1}');                       // what is looked at is no one's record
});

// JavaScript keeps only the last of two equal keys without a word, and one message then says what the other was written for.
test('no text is written down twice in one language', () => {
  for (const file of ['i18n.js', 'medals/text.js', 'xp/text.js']) {
    const text = read(file).replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '"');
    const parts = text.match(/[\w$]+|\S/g), open = [], twice = [];
    parts.forEach((x, i) => {
      if ('{[('.includes(x)) open.push(x === '{' ? new Set() : null);
      else if ('}])'.includes(x)) open.pop();
      else if (parts[i + 1] === ':' && '{,'.includes(parts[i - 1]) && open.at(-1)) { if (open.at(-1).has(x)) twice.push(x); open.at(-1).add(x); }
    });
    assert.ok(parts.length > 200, file); assert.deepEqual(twice, [], file);
  }
});

test('the start of a week comes from the engine', () => {
  for (const file of ['app.js', 'stats.js', 'premier.js', 'medals/medals.js', 'xp/xp.js', 'engine/player.js']) assert.doesNotMatch(read(file), /\bnext - (?:7|WEEK)/, file + ': not every week has seven days');
});
