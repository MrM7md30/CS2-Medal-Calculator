// Renders the page in headless Chrome in all eight languages, both seasons and phone to desktop widths.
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
const TITLES = { en: 'CS2 XP Calculator', ar: 'حاسبة ميدالية الخدمة', es: 'Calculadora', 'pt-BR': 'Calculadora', ru: 'Калькулятор', tr: 'Hesaplayıcı', de: 'Rechner', pl: 'Kalkulator' };
try {
  for (const [lang, year, width] of [
    ['ar', 2027, 390], ['en', 2026, 1440], ['tr', 2027, 375], ['es', 2026, 360],
    ['ru', 2027, 768], ['pt-BR', 2026, 1280], ['de', 2027, 1024], ['pl', 2026, 412]
  ]) {
    const url = 'http://127.0.0.1:8080/?lang=' + lang + '&season=' + year;
    const dom = execFileSync(chrome, [
      '--headless', '--disable-gpu', '--no-sandbox', '--disable-background-networking', '--no-first-run',
      '--user-data-dir=' + profile, '--window-size=' + width + ',920',
      '--virtual-time-budget=4000', '--dump-dom', url
    ], { encoding: 'utf8', timeout: 60000, maxBuffer: 8000000 });
    const html = dom.match(/<html[^>]*>/)[0];
    assert.ok(html.includes('lang="' + lang + '"'), lang + ' language');
    assert.ok(html.includes('dir="' + (lang === 'ar' ? 'rtl' : 'ltr') + '"'), lang + ' direction');
    assert.doesNotMatch(html, /\bwait\b/, lang + ' page still held back');
    assert.ok(dom.match(/<title>([^<]*)<\/title>/)[1].includes(TITLES[lang]), lang + ' title');
    assert.ok(dom.includes('data-season="' + year + '" aria-checked="true"') || new RegExp('data-season="' + year + '"[^>]*aria-checked="true"').test(dom), lang + ' season ' + year);
    assert.equal((dom.match(/<tr[^>]*data-mode="/g) || []).length, 8, lang + ' eight modes');
    assert.equal((dom.match(/data-pick="/g) || []).length, 8, lang + ' eight mode picks');
    assert.ok(dom.includes('assets/medal-' + year + '-'), lang + ' medal art');
    // The page's own scripts and styles are files, so the body holds only what the player reads.
    assert.doesNotMatch(dom.slice(dom.indexOf('<body')), /\{(?:x|n|w|mode|map|text|d|h|m)\}/, lang + ' unfilled text');
    console.log('Rendered', lang, year, width);
  }
} finally { rmSync(profile, { recursive: true, force: true }); }
