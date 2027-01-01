// Renders the pages in headless Chrome in all eight languages, the calculator also from a link of the season that is over, from phone to desktop widths.
// CI serves the site at http://127.0.0.1:8080/ first. Locally: python3 -m http.server 8080, then node tools/check-ui.cjs
// (CHROME=/path/to/chrome when google-chrome is not on the PATH). No game or player accounts are used.
'use strict';
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const chrome = process.env.CHROME || 'google-chrome';
const profile = mkdtempSync(path.join(os.tmpdir(), 'lvl-ui-'));
require('../i18n.js'); require('../medals/text.js'); require('../xp/text.js');
const { LVL_I18N: I18N, LVL_MEDALS: MEDALS, LVL_XP: XP } = globalThis;
let runs = 0;                                        // a profile for each run: on Windows the one before may still be closing
const render = (address, width) => execFileSync(chrome, [
  '--headless', '--disable-gpu', '--no-sandbox', '--disable-background-networking', '--no-first-run',
  '--user-data-dir=' + path.join(profile, String(++runs)), '--window-size=' + width + ',920',
  '--virtual-time-budget=4000', '--dump-dom', 'http://127.0.0.1:8080/' + address
], { encoding: 'utf8', timeout: 60000, maxBuffer: 8000000 });
const TITLES = { en: 'CS2 XP Calculator', ar: 'حاسبة XP', es: 'Calculadora', 'pt-BR': 'Calculadora', ru: 'Калькулятор', tr: 'Hesaplayıcı', de: 'Rechner', pl: 'Kalkulator' };
try {
  for (const [lang, year, width] of [
    ['ar', 2027, 390], ['en', 2026, 1440], ['tr', 2027, 375], ['es', 2026, 360],
    ['ru', 2027, 768], ['pt-BR', 2026, 1280], ['de', 2027, 1024], ['pl', 2026, 412]
  ]) {
    const dom = render('calculator/?lang=' + lang + '&season=' + year, width);
    const html = dom.match(/<html[^>]*>/)[0];
    assert.ok(html.includes('lang="' + lang + '"'), lang + ' language');
    assert.ok(html.includes('<html lang') && /<html[^>]* dir="ltr"/.test(html), lang + ' direction');
    assert.doesNotMatch(html, /\bwait\b/, lang + ' page still held back');
    assert.ok(dom.match(/<title>([^<]*)<\/title>/)[1].includes(TITLES[lang]), lang + ' title');
    assert.doesNotMatch(dom, /data-season=|assets\/medal-2026-/, lang + ' season ' + year);
    assert.equal((dom.match(/<tr[^>]*data-mode="/g) || []).length, 8, lang + ' eight modes');
    assert.equal((dom.match(/data-pick="/g) || []).length, 8, lang + ' eight mode picks');
    assert.ok(dom.includes('assets/medal-2027-'), lang + ' medal art');
    // The page's own scripts and styles are files, so the body holds only what the player reads.
    assert.doesNotMatch(dom.slice(dom.indexOf('<body')), /\{(?:x|n|w|mode|map|text|d|h|m)\}/, lang + ' unfilled text');
    assert.ok(dom.includes(I18N[lang === 'pt-BR' ? 'pt' : lang].tabMedal + '</span></a>'), lang + ' link to the Service Medal page');
    assert.ok(dom.includes('id="tab-stats"') && dom.includes('>' + I18N[lang === 'pt-BR' ? 'pt' : lang].stLead + '<'), lang + ' account form');
    console.log('Rendered', lang, year, width);
  }
  // Chrome runs without a graphics card here, so this is also the page of a visitor without WebGL: every place shows its ordinary picture.
  for (const [lang, width] of [['en', 1440], ['ar', 390], ['es', 768], ['pt-BR', 412], ['ru', 1280], ['tr', 360], ['de', 1024], ['pl', 375]]) {
    const dom = render(lang === 'en' ? '?lang=en' : lang.slice(0, 2) + '/', width), html = dom.match(/<html[^>]*>/)[0], text = { ...I18N, ...MEDALS }[lang === 'pt-BR' ? 'pt' : lang], body = dom.slice(dom.indexOf('<body'), dom.indexOf('<footer'));
    assert.ok(html.includes('lang="' + lang + '"') && /<html[^>]* dir="ltr"/.test(html), lang + ' language and direction');
    assert.doesNotMatch(html, /\bwait\b/, lang + ' page still held back');
    assert.equal(dom.match(/<title>([^<]*)<\/title>/)[1], text.title, lang + ' title');
    const plain = body.replace(/<span class="num">([^<]*)<\/span>/g, '$1');      // figures inside a sentence have a face of their own
    for (const key of ['whatPrime', 'claimTitle', 'yearsTitle', 'kindsTitle', 'addsTitle', 'whyTitle', 'easyTitle', 'rulesTitle', 'planGo']) assert.ok(plain.includes('>' + text[key] + '<'), lang + ' ' + key);
    assert.equal((body.match(/data-tier="/g) || []).length, 12, lang + ' six colours, twice');
    assert.doesNotMatch(body, /\{\w+\}|undefined|NaN/, lang + ' unfilled text');
    console.log('Rendered the Service Medal page', lang, width);
  }
  // The table of the modes, also on the English page read in another language: then the script writes it again.
  for (const [lang, address, width] of [['ar', 'ar/xp/', 390], ['de', 'xp/?lang=de', 1440]]) {
    const dom = render(address, width), main = dom.match(/<main[^]*<\/main>/)[0];
    assert.doesNotMatch(dom.match(/<html[^>]*>/)[0], /\bwait\b/, lang + ' page still held back');
    assert.equal(dom.match(/<title>([^<]*)<\/title>/)[1], XP[lang].title, lang + ' title');
    assert.ok(main.includes('>' + XP[lang].h1 + '<') && main.includes('href="/' + lang + '/calculator/#calculator"'), lang + ' text and links');
    assert.equal((main.match(/<tr data-key="/g) || []).length, 7, lang + ' seven rows');
    assert.doesNotMatch(main, /\{\w+\}|undefined|NaN/, lang + ' unfilled text');
    console.log('Rendered the XP of the modes', lang, width);
  }
} finally { rmSync(profile, { recursive: true, force: true }); }
