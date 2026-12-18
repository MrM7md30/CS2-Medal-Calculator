// Run against a local preview served by CI. No game or player accounts are used.
'use strict';
const {execFileSync} = require('node:child_process');
const {mkdtempSync,rmSync} = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const profile=mkdtempSync(path.join(os.tmpdir(),'lvl-ui-'));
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
    const url='http://127.0.0.1:8080/?lang='+lang+'&season='+year;
    const dom=execFileSync('google-chrome',[
      '--headless','--disable-gpu','--disable-background-networking','--no-first-run',
      '--user-data-dir='+profile,'--window-size='+width+',920',
      '--virtual-time-budget=2000','--dump-dom',url
    ],{encoding:'utf8',timeout:30000,maxBuffer:3000000});
    assert.ok(dom.includes('<html lang="'+lang+'"'),lang+' language');
    assert.ok(dom.includes('id="seasonYear" dir="ltr">'+year+'</em>'),'heading');
    assert.ok(dom.includes('assets/medal-'+year+'-1.png'),'medal art');
    assert.match(dom,/<button[^>]*data-mode="competitive"/);
    assert.doesNotMatch(dom,/\{season\}/);
    assert.ok(dom.includes('id="end" type="hidden" value="'+year+'-12-31"'),'end date');
    assert.match(dom,/id="guided" dir="ltr"/);
    assert.ok(dom.includes('id="g-season" dir="ltr">'+year+'</b>'));
    assert.match(dom,/id="ringAmount" dir="ltr"><span class="overload-emblem"[^]*?id="ringValue"/);
    console.log('Rendered',lang,year,width);
  }
} finally { rmSync(profile,{recursive:true,force:true}); }
