'use strict';
// Checks on the page itself: its files, languages, search tags, version and weekly mission.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { missionForWeek, MODES } = require('../engine/calculator');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
const sandbox = {};
vm.runInNewContext(read('i18n.js').replace(/^globalThis\./m, 'this.'), sandbox);
const I18N = sandbox.LVL_I18N;
const LANGS = ['en', 'ar', 'es', 'pt', 'ru', 'tr', 'de', 'pl'];
const HREFLANG = ['en', 'ar', 'es', 'pt-BR', 'ru', 'tr', 'de', 'pl'];

test('the app and the translations list the same eight languages', () => {
  assert.match(read('app.js'), /LANGS = \['en', 'ar', 'es', 'pt', 'ru', 'tr', 'de', 'pl'\]/);
  assert.deepEqual(Object.keys(I18N).sort(), [...LANGS].sort());
});

test('every language has every text, with the same placeholders', () => {
  const holes = s => typeof s === 'string' ? [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join() : '';
  for (const lang of LANGS) {
    for (const key of Object.keys(I18N.en)) {
      assert.ok(key in I18N[lang], lang + ' is missing ' + key);
      const value = I18N[lang][key];
      if (typeof value === 'string') {
        assert.ok(value.trim(), lang + '.' + key + ' is empty');
        assert.equal(holes(value), holes(I18N.en[key]), lang + '.' + key + ' placeholders');
      }
    }
  }
});

test('every file the page asks for is in the site', () => {
  const local = [...html.matchAll(/(?:src|href)="([^"#:]+?)(?:\?v=[\d.]+)?"/g)].map(m => m[1]).filter(p => !p.startsWith('/'));
  assert.ok(local.length > 8);
  for (const file of local) assert.ok(fs.existsSync(path.join(root, file)), file);
  for (const m of read('style.css').matchAll(/url\((assets\/[^)]+)\)/g)) assert.ok(fs.existsSync(path.join(root, m[1])), m[1]);
  for (const m of read('404.html').matchAll(/(?:src="|url\(')\/(assets\/[^"']+)/g)) assert.ok(fs.existsSync(path.join(root, m[1])), m[1]);
  for (const year of [2026, 2027]) for (let tier = 1; tier <= 6; tier++) for (const hd of ['', '-hd']) {
    assert.ok(fs.existsSync(path.join(root, 'assets/medal-' + year + '-' + tier + hd + '.webp')), year + ' medal ' + tier + hd);
  }
});

test('the security policy holds: no inline script but the structured data', () => {
  assert.match(html, /<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https:\/\/www\.googletagmanager\.com\/gtag\/js;/);
  for (const m of html.matchAll(/<script\b([^>]*)>([^]*?)<\/script[^>]*>/gi)) {
    if (/type="application\/ld\+json"/.test(m[1])) { JSON.parse(m[2]); continue; }
    assert.match(m[1], / src="/, 'inline script: ' + m[2].slice(0, 60));
    assert.equal(m[2], '');
  }
  assert.doesNotMatch(html, / on[a-z]+="/);
});

// Runs boot.js on an address and returns the canonical link it adds.
function canonical(search) {
  const added = [], links = [...html.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map(m => ({ hreflang: m[1], href: m[2] }));
  const root = { classList: { add() {}, remove() {} }, dataset: {} };
  vm.runInNewContext(read('boot.js'), { URLSearchParams, setTimeout() {}, location: { search }, localStorage: { getItem: () => null }, document: { documentElement: root, createElement: () => ({}), querySelectorAll: () => links, head: { append: l => added.push(l) } } });
  assert.deepEqual(added.map(l => l.rel), ['canonical']);
  return added[0].href;
}

test('search engines see one page in eight languages', () => {
  const sitemap = read('sitemap.xml');
  assert.doesNotMatch(html, /rel="canonical"/, 'boot.js adds the one canonical link');
  for (const [search, want] of [['', ''], ['?lang=ar', '?lang=ar'], ['?season=2027&lang=pt-BR&want=3', '?lang=pt-BR'], ['?lang=xx', '']]) assert.equal(canonical(search), 'https://lvlcs2.com/' + want, search);
  for (const lang of HREFLANG) {
    assert.ok(html.includes('<link rel="alternate" hreflang="' + lang + '" href="https://lvlcs2.com/?lang=' + lang + '">'), lang);
    assert.ok(sitemap.includes('<loc>https://lvlcs2.com/?lang=' + lang + '</loc>'), 'sitemap ' + lang);
  }
  assert.equal(sitemap.match(/<url>/g).length, HREFLANG.length + 1);
  assert.match(read('robots.txt'), /Sitemap: https:\/\/lvlcs2\.com\/sitemap\.xml/);
  assert.equal(read('CNAME').trim(), 'lvlcs2.com');
});

test('the page, its scripts and the changelog carry one version', () => {
  const top = read('CHANGELOG.md').match(/^## (\d+\.\d+\.\d+)/m)[1];
  const versions = new Set([...html.matchAll(/\?v=([\d.]+)"/g)].map(m => m[1]));
  assert.deepEqual([...versions], [top]);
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
