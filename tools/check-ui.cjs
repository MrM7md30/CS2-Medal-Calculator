// Run against a local preview served by CI. No game or player accounts are used.
'use strict';
const {execFileSync} = require('node:child_process');
const {mkdtempSync,rmSync} = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const copy = require('../panorama-i18n');
const {MODES} = require('../calculator');
const seasons = require('../season');
const profile=mkdtempSync(path.join(os.tmpdir(),'lvl-ui-'));

function render(page, lang, year, width) {
  const url = 'http://127.0.0.1:'+(process.env.PREVIEW_PORT || 8080)+'/'+page+'?lang='+lang+'&season='+year;
  return execFileSync(process.env.CHROME_BIN || 'google-chrome',[
    '--headless','--disable-gpu','--disable-background-networking','--no-first-run',
    '--user-data-dir='+path.join(profile,page || 'panorama'),'--window-size='+width+',920',
    '--virtual-time-budget=2000','--dump-dom',url
  ],{encoding:'utf8',timeout:30000,maxBuffer:3000000});
}

function checkCalculator(dom, lang, year) {
  const season = seasons.select(String(year), year);
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  assert.ok(dom.includes('<html lang="'+lang+'" dir="'+dir+'"'),lang+' direction');
  assert.ok(dom.includes('<title>CS2 XP Calculator — '+year+' Service Medal Calculator | LVL CS2</title>'),'title');
  assert.equal(dom.match(/<h1[^>]*id="guided-title"[^>]*>([^<]+)<\/h1>/)?.[1],copy[lang].title);
  assert.equal(dom.match(/id="subtitle"[^>]*>([^<]+)</)?.[1]?.replaceAll('&amp;','&'),copy[lang].subtitle.replace('{year}',year));
  const art = dom.match(/<img [^>]*id="art"[^>]*>/)?.[0] || '';
  assert.ok(art.includes('src="'+season.images[4]+'"'),'target medal');
  for (const id of ['start','end']) {
    const input = dom.match(new RegExp('<input [^>]*id="'+id+'"[^>]*>'))?.[0] || '';
    assert.ok(input.includes('type="date"') && input.includes('min="'+season.first+'"') &&
      input.includes('max="'+season.last+'"'),id+' date bounds');
  }
  const headline = dom.match(/id="headline"[^>]*>([\s\S]*?)<\/div>/)?.[1] || '';
  assert.match(headline.replace(/<[^>]+>/g,''),/\d/,'daily result');
  const metrics = dom.match(/id="metrics"[^>]*>([\s\S]*?)<\/dl>/)?.[1] || '';
  assert.equal(metrics.match(/<dd>/g)?.length,3,'calculated metrics');
  assert.match(metrics,/\d XP</,'XP remaining');
  const rows = dom.match(/<tbody id="modeRows"[^>]*>([\s\S]*?)<\/tbody>/)?.[1] || '';
  const buttons = Array.from(rows.matchAll(/<button [^>]*data-mode="([^"]+)"/g),m=>m[1]);
  assert.equal(buttons.length,8);
  assert.deepEqual(buttons.sort(),MODES.filter(m=>m.type!=='hourly').map(m=>m.key).sort());
  assert.doesNotMatch(rows,/NaN|undefined|\{season\}/);
}

function checkClassic(dom, lang, year) {
  assert.ok(dom.includes('<html lang="'+lang+'"'),lang+' language');
  assert.ok(dom.includes('id="seasonYear" dir="ltr">'+year+'</em>'),'heading');
  assert.ok(dom.includes('assets/medal-'+year+'-1.png'),'medal art');
  assert.match(dom,/<button[^>]*data-mode="competitive"/);
  assert.doesNotMatch(dom,/\{season\}/);
  assert.ok(dom.includes('id="end" type="hidden" value="'+year+'-12-31"'),'end date');
  assert.match(dom,/id="guided" dir="ltr"/);
  assert.ok(dom.includes('id="g-season" dir="ltr">'+year+'</b>'));
  assert.match(dom,/id="ringAmount" dir="ltr"><span class="overload-emblem"[^]*?id="ringValue"/);
}

try {
  for (const [lang,year,width] of [
    ['ar',2027,390],
    ['en',2026,1440],
    ['tr',2027,375],
    ['es',2026,360],
    ['ru',2027,768],
    ['pt-BR',2026,1280],
    ['de',2027,1024],
    ['pl',2026,412]
  ]) {
    for (const selected of seasons.years) {
      console.log('Checking calculator',lang,selected,width);
      checkCalculator(render('',lang,selected,width),lang,selected);
    }
    console.log('Checking classic',lang,year,width);
    checkClassic(render('classic.html',lang,year,width),lang,year);
  }
} finally { rmSync(profile,{recursive:true,force:true,maxRetries:3}); }
