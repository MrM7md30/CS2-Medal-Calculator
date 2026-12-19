'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const {buildPreview} = require('../tools/preview.cjs');
const seasons = require('../season');
const copy = require('../panorama-i18n');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const page = read('index.html');

test('one live calculator groups inputs, presets, results and comparison controls', () => {
  const ids = Array.from(page.matchAll(/\sid="([^"]+)"/g), m => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'each ID must be unique');
  for (const id of ['current','target','level','xp','hours','minutes','missions','weekXP','reward',
    'overload','art','metrics','share','weeks','modeRows']) assert.ok(ids.includes(id), id);
  assert.match(page, /id="headline"[^>]*aria-live="polite"/);
  assert.match(page, /<details id="advanced">/);
  for (const id of ['start','end']) assert.ok(page.includes('type="date" id="'+id+'" dir="ltr"'));
  assert.equal(page.match(/class="tab"/g)?.length, 3);
  assert.match(page, /aria-current="page" href="#calculator"/);
  assert.doesNotMatch(page, /id="(?:coffee|sparks|guided|g-open)"|type="submit"/);
  const options = key => Array.from(page.matchAll(new RegExp('data-'+key+'="(\\w+)"','g')),m=>m[1]);
  assert.deepEqual(options('preset'), ['hour','bonus','red']);
  assert.deepEqual(options('kind'), ['goal','time']);
  assert.deepEqual(options('period'), ['total','week','day']);
});

test('calculator translations cover visible copy, field labels and tips for every language option', () => {
  const common = vm.runInNewContext(read('languages.js')+';strings');
  const options = page.match(/<select id="language"[^>]*>([\s\S]*?)<\/select>/)[1];
  const languages = Array.from(options.matchAll(/<option value="([^"]+)"/g),m=>m[1]);
  assert.deepEqual(languages.sort(), Object.keys(copy).sort());
  for (const lang of languages) {
    for (const [,source,key] of page.matchAll(/data-(ui|tip|t|label)="(\w+)"/g)) {
      const dictionary = source === 'ui' || source === 'tip' ? copy : common;
      assert.ok(dictionary[lang][key]?.trim(), lang+'.'+key);
    }
  }
});

test('the new entry point loads only its own UI and keeps the classic view out of search', () => {
  assert.match(read('classic.html'), /name="robots" content="noindex"/);
  assert.doesNotMatch(page, /noindex/);
  assert.match(page, /rel="canonical" href="https:\/\/lvlcs2.com\/"/);
  assert.match(page, /script-src 'self'/);
  for (const [tag] of page.matchAll(/<a [^>]*target="_blank"[^>]*>/g)) {
    assert.match(tag, /rel="noopener noreferrer"/);
  }
  const version = page.match(/href="panorama\.css\?v=([\d.]+)"/)[1];
  const scripts = Array.from(page.matchAll(/<script defer src="([^"?]+)\?v=([\d.]+)"><\/script>/g));
  assert.deepEqual(scripts.map(m=>m[1]), ['season.js','calculator.js','art.js','languages.js',
    'format.js','backup.js','panorama-i18n.js','panorama-model.js','panorama-share.js','panorama.js','analytics.js']);
  for (const [,file,revision] of scripts) {
    assert.equal(revision, version, file);
    assert.ok(read(file).length, file);
  }
});

test('the offline review embeds licensed fonts, both medal sets and the share renderer', () => {
  const html = buildPreview();
  assert.ok(!/<script [^>]*src=|rel="stylesheet"|assets\/medal-|analytics\.js/.test(html));
  assert.ok(html.includes("connect-src 'none'"));
  assert.ok(html.includes('data:font/woff2;base64,'));
  assert.ok(html.includes('data-license="NotoSansArabic"'));
  const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
  assert.equal(scripts.length,10);
  for (const source of scripts) {
    const hash = createHash('sha256').update(source.replace(/\r\n?/g,'\n')).digest('base64');
    assert.ok(html.includes("'sha256-"+hash+"'"),'offline script allowed by CSP');
  }
  for (const year of seasons.years) {
    const context = vm.createContext({location:{search:'?season='+year+'&lang=ar'}, URLSearchParams});
    // The last script starts the DOM. All of its dependencies must be usable first.
    for (const source of scripts.slice(0,-1)) vm.runInContext(source,context);
    assert.equal(typeof context.PanoramaShare.render,'function');
    assert.equal(typeof context.PanoramaModel.compute,'function');
    assert.equal(context.PanoramaCopy.ar.title,copy.ar.title);
    assert.equal(context.MedalSeason.active.key,'review.cs2.plan.'+year);
    assert.equal(context.MedalSeason.active.images,context.GuidedMedals);
    for (const [tier,file] of seasons.select(String(year),year).images.entries()) {
      if (!tier) continue;
      const expected = fs.readFileSync(path.join(__dirname,'..',file),'base64');
      assert.ok(context.GuidedMedals[tier] === 'data:image/png;base64,'+expected, year+' T'+tier);
    }
  }
});
