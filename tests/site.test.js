'use strict';
// Checks on the two pages themselves: their files, languages, search tags, version and weekly mission.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { missionForWeek, MODES, MEDAL, AVERAGE, baseXP, fromBase, calendar, estimate } = require('../engine/calculator');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html'), medals = read('medals/index.html');
// Each page with the folder it sits in, which is also its address after lvlcs2.com/
const PAGES = [['', html], ['medals/', medals]];
const sandbox = {};
for (const file of ['i18n.js', 'medals/text.js']) vm.runInNewContext(read(file), sandbox);
const I18N = sandbox.LVL_I18N, MEDALS = sandbox.LVL_MEDALS;
const LANGS = ['en', 'ar', 'es', 'pt', 'ru', 'tr', 'de', 'pl'];
const HREFLANG = ['en', 'ar', 'es', 'pt-BR', 'ru', 'tr', 'de', 'pl'];

test('the pages and the translations list the same eight languages', () => {
  for (const file of ['app.js', 'medals/medals.js']) assert.match(read(file), /LANGS = \['en', 'ar', 'es', 'pt', 'ru', 'tr', 'de', 'pl'\]/, file);
  for (const table of [I18N, MEDALS]) assert.deepEqual(Object.keys(table).sort(), [...LANGS].sort());
});

test('every language has every text, with the same placeholders', () => {
  const holes = s => typeof s === 'string' ? [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join() : '';
  for (const table of [I18N, MEDALS]) for (const lang of LANGS) {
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

// The medals page can be read before, or without, its scripts. Its markup then has to say what the text table says.
test('the medals page carries its English text in the markup', () => {
  const words = key => MEDALS.en[key] ?? I18N.en[key];
  const texts = [...medals.matchAll(/ data-t="(\w+)"[^>]*>([^<]+)</g)], figures = [...medals.matchAll(/ data-n="(\w+)"[^>]*>([^<]+)</g)];
  assert.ok(texts.length > 60 && figures.length > 7);
  for (const [, key, text] of texts) assert.equal(text, words(key), key);
  for (const [, key, text] of figures) assert.match(text, new RegExp('^' + words(key).split(/\{\w+\}/).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+') + '$'), key);
  for (const [, key] of medals.matchAll(/ data-[tnl]="(\w+)"/g)) assert.ok(words(key), key + ' has no text');
});

test('the figures written into the medals page are the ones the engine gives', () => {
  // The starting point of medals.js: an even Competitive match with its search and the minute between two matches.
  const match = { ...MODES.find(m => m.key === 'competitive'), value: 8, minutes: 39 }, pace = 5;
  const daily = target => { const year = calendar({ start: '2027-01-01', end: '2027-12-31', current: 0, target, level: 1, xp: 0, missions: true, reward: AVERAGE, weekXP: 0 }); return estimate(year, match).minutes / year.days; };
  assert.ok(medals.includes('>The first colour costs ' + Math.round(daily(1)) + ' minutes a day, the sixth ' + Math.round(daily(6) / 60) + ' hours<'));
  const weeks = Math.ceil(MEDAL / (Math.floor(fromBase(pace * baseXP(match))) + AVERAGE));
  assert.ok(medals.includes('id="total">' + Math.round(weeks * pace * match.minutes / 60) + ' h<'));
});

test('every file the pages ask for is in the site', () => {
  for (const [folder, page] of PAGES) {
    const local = [...page.matchAll(/(?:src|href)="([^"#:]+?)(?:\?v=[\d.]+)?"/g)].map(m => m[1]).filter(p => !p.startsWith('/'));
    assert.ok(local.length > 8);
    for (const file of local) assert.ok(fs.existsSync(path.join(root, folder, file, file.endsWith('/') ? 'index.html' : '')), folder + file);
    assert.ok(fs.existsSync(path.join(root, page.match(/og:image" content="https:\/\/lvlcs2\.com\/([^"?]+)/)[1])), folder + ' share picture');
  }
  for (const m of read('style.css').matchAll(/url\((assets\/[^)]+)\)/g)) assert.ok(fs.existsSync(path.join(root, m[1])), m[1]);
  for (const m of read('404.html').matchAll(/(?:src="|url\(')\/(assets\/[^"']+)/g)) assert.ok(fs.existsSync(path.join(root, m[1])), m[1]);
  for (const year of [2026, 2027]) for (let tier = 1; tier <= 6; tier++) for (const hd of ['', '-hd']) {
    assert.ok(fs.existsSync(path.join(root, 'assets/medal-' + year + '-' + tier + hd + '.webp')), year + ' medal ' + tier + hd);
  }
});

test('the security policy holds: no inline script but the structured data', () => {
  const policy = page => page.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)[1];
  assert.match(policy(html), /^default-src 'self'; script-src 'self' https:\/\/www\.googletagmanager\.com\/gtag\/js;/);
  assert.equal(policy(medals), policy(html));
  for (const [, page] of PAGES) {
    for (const m of page.matchAll(/<script\b([^>]*)>([^]*?)<\/script[^>]*>/gi)) {
      if (/type="application\/ld\+json"/.test(m[1])) { JSON.parse(m[2]); continue; }
      assert.match(m[1], / src="/, 'inline script: ' + m[2].slice(0, 60));
      assert.equal(m[2], '');
    }
    assert.doesNotMatch(page, / on[a-z]+="/);
  }
});

// Runs boot.js on an address of a page and returns the canonical link it adds.
function canonical(page, search) {
  const added = [], links = [...page.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map(m => ({ hreflang: m[1], href: m[2] }));
  const root = { classList: { add() {}, remove() {} }, dataset: {} };
  vm.runInNewContext(read('boot.js'), { URLSearchParams, setTimeout() {}, location: { search }, localStorage: { getItem: () => null }, document: { documentElement: root, createElement: () => ({}), querySelectorAll: () => links, querySelector: () => links.find(l => l.hreflang === 'x-default'), head: { append: l => added.push(l) } } });
  assert.deepEqual(added.map(l => l.rel), ['canonical']);
  return added[0].href;
}

test('search engines see each page in eight languages', () => {
  const sitemap = read('sitemap.xml');
  for (const [folder, page] of PAGES) {
    const address = 'https://lvlcs2.com/' + folder;
    assert.doesNotMatch(page, /rel="canonical"/, 'boot.js adds the one canonical link');
    for (const [search, want] of [['', ''], ['?lang=ar', '?lang=ar'], ['?season=2027&lang=pt-BR&want=3', '?lang=pt-BR'], ['?lang=xx', '']]) assert.equal(canonical(page, search), address + want, search);
    assert.ok(sitemap.includes('<loc>' + address + '</loc>'), 'sitemap ' + address);
    for (const lang of HREFLANG) {
      assert.ok(page.includes('<link rel="alternate" hreflang="' + lang + '" href="' + address + '?lang=' + lang + '">'), folder + lang);
      assert.ok(sitemap.includes('<loc>' + address + '?lang=' + lang + '</loc>'), 'sitemap ' + folder + lang);
    }
  }
  assert.equal(sitemap.match(/<url>/g).length, PAGES.length * (HREFLANG.length + 1));
  assert.match(read('robots.txt'), /Sitemap: https:\/\/lvlcs2\.com\/sitemap\.xml/);
  assert.equal(read('CNAME').trim(), 'lvlcs2.com');
});

test('the pages, their scripts and the changelog carry one version', () => {
  const top = read('CHANGELOG.md').match(/^## (\d+\.\d+\.\d+)/m)[1];
  for (const [folder, page] of PAGES) assert.deepEqual([...new Set([...page.matchAll(/\?v=([\d.]+)"/g)].map(m => m[1]))], [top], folder);
});

test('mission.json holds missions the page accepts for their own weeks', () => {
  const data = JSON.parse(read('mission.json'));
  if (!Object.keys(data).length) return;             // {} hides the mission
  const { next } = data;
  if (next) assert.equal(Date.parse(next.week) - Date.parse(data.week), 7 * 864e5, 'next is the week after');
  for (const m of next ? [data, next] : [data]) {
    const mission = missionForWeek(m.week, m);
    assert.ok(mission, 'mission.json is not accepted: ' + m.week);
    assert.equal(mission.goals.length, mission.payouts.length);
    assert.ok(MODES.some(x => x.type !== 'hourly' && x.name === mission.mode), 'mission.json names an unknown mode: ' + mission.mode);
  }
});

test('the first visit, the theme and the support button have their parts on the page', () => {
  for (const id of ['welcome', 'welcomeForm', 'wLevel', 'wXP', 'welcomeSkip', 'tour', 'tourNext', 'tourSkip', 'tourAgain', 'theme', 'cup', 'cupTop', 'support', 'supportAgain'])
    assert.equal(html.split(' id="' + id + '"').length, 2, id);
  assert.match(html, /<a [^>]*href="https:\/\/buymeacoffee\.com\/mrm7md30" target="_blank" rel="noopener noreferrer"/);
  assert.match(read('style.css'), /url\(assets\/lvl-cs2-ink\.svg\)/);
  assert.match(read('assets/lvl-cs2-ink.svg'), /<svg/);
});
