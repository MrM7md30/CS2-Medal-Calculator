'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {duration,durationHTML,compactTime,splitTime,countdown,localDay,seasonDate,localTime} = require('../format');
const {weeklyProgress} = require('../calculator');
const read = file => fs.readFileSync(path.join(__dirname, '..', file),'utf8');
const locales = vm.runInNewContext(read('languages.js') + ';strings');
test('Arabic example separates the two periods without double counting minutes',()=>{
  const p = splitTime(1809*60+20,1072*60+22);
  assert.equal(duration(p.total,'ar'),'1,809 ساعة و20 دقيقة');
  assert.equal(duration(p.before,'ar'),'736 ساعة و58 دقيقة');
  assert.equal(duration(p.after,'ar'),'1,072 ساعة و22 دقيقة');
  assert.equal(p.before+p.after,p.total);
  assert.equal(compactTime(p.total),'1,809:20');
});
test('Arabic units handle singular, dual and plural quantities and sub-minute averages',()=>{
  const samples = [[0,'0 دقيقة'],[.25,'أقل من دقيقة'],[1,'دقيقة واحدة'],[2,'دقيقتان'],[10,'10 دقائق'],
    [11,'11 دقيقة'],[60,'ساعة واحدة'],[62,'ساعة واحدة ودقيقتان'],[120,'ساعتان'],
    [185,'3 ساعات و5 دقائق'],[660,'11 ساعة'],[119.98,'ساعتان']];
  for (const [minutes,text] of samples) assert.equal(duration(minutes,'ar'),text);
  assert.equal(compactTime(150),'2:30');
  assert.equal(compactTime(59.8),'1:00');
  assert.equal(duration(120,'en'),'2 h');
  assert.equal(duration(120,'tr'),'2 sa');
});
test('Arabic forecast uses the object form of the dual without changing standalone times',()=>{
  const {arabicCount}=require('../format');
  const sentence=locales.ar.playSummary.replace('{play}',duration(120,'ar','oblique'))
    .replace('{matchesCount}',arabicCount(2,'match','oblique')).replace('{mode}','Rush');
  assert.equal(sentence,'إذا خصّصت ساعتين يومياً، يمكنك لعب مباراتين في طور Rush خلال فترة الخطة.');
  assert.equal(duration(122,'ar','oblique'),'ساعتين ودقيقتين');
  assert.equal(duration(122,'ar'),'ساعتان ودقيقتان');
  assert.equal(arabicCount(2,'day'),'يومان');
});
test('rounded times still sum across partial matches',()=>{
  for(let n=0;n<2000;n++){
    const p=splitTime(n+.5,n*.43);
    assert.equal(p.before+p.after,p.total);
    assert.ok(p.before>=0 && p.after>=0);
  }
});
test('countdown rolls across day, hour, minute and second boundaries without negative digits',()=>{
  const target = Date.parse('2026-12-16T02:00:00Z');
  assert.deepEqual(countdown(target,target-7*86400000),['07','00','00','00']);
  assert.deepEqual(countdown(target,target-86400000+1000),['00','23','59','59']);
  assert.deepEqual(countdown(target,target-1),['00','00','00','01']);
  assert.deepEqual(countdown(target,target+1),['00','00','00','00']);
  assert.match(localTime(target,'ar',{timeZone:'Europe/Istanbul'}),/05:00/);
});
test('season dates begin on the device calendar day and never roll beyond the medal year',()=>{
  assert.equal(localDay(new Date(2026,11,16,0,1)),'2026-12-16');
  assert.equal(seasonDate('2026-07-17'),'2026-07-17');
  assert.equal(seasonDate('2025-12-31'),'2026-01-01');
  assert.equal(seasonDate('2027-01-01'),'2026-12-31');
});
test('the second XP counter is independent of the bonus meter',()=>{
  for (const [n,extra] of [[0,0],[4500,0],[11165,0],[11166,0],[12500,1334],[400000,388834]]) {
    assert.equal(weeklyProgress(n).extra,extra);
    assert.equal(weeklyProgress(n).fill+extra,n);
  }
});
test('all classic locales define the same interface and field help',()=>{
  const page=read('classic.html');
  for(const locale of Object.values(locales)){
    assert.deepEqual(Object.keys(locale).sort(),Object.keys(locales.ar).sort());
    assert.deepEqual(Object.keys(locale.hints).sort(),Object.keys(locales.ar.hints).sort());
    for(const [,key] of page.matchAll(/data-(?:t|label)="(\w+)"/g)) assert.ok(locale[key],key);
  }
  assert.doesNotMatch(JSON.stringify(locales.ar),/\{all\}|1,809 س |لمستوى 35/);
});
test('bundled fonts have verified files and licenses',()=>{
  const known = {PlexRegular:'e779068718b9801b809605b2bf3067121cce524c',PlexBold:'211ff62d8d1778bff69a1b3a906b2ad1686564bc',Kufi:'9bb606f2ba004955109ea00a883cc23959b8d8e2',BarlowCondensed:'9e480f467d703009e3abfce290b2ec2b7d24e188',NotoSansArabic:'c80ecec81070a912b111f3915e4f53981e8fe319'};
  const css=read('style.css');
  const sources=[css,read('classic.html'),read('app.js'),read('assets/lvl-cs2.svg')].join('\n');
  assert.doesNotMatch(sources,/thmanyah|ثمانية/i);
  assert.deepEqual(sources.match(/[\w/-]+\.woff2?/gi),['assets/NotoSansArabic.woff2']);
  const fonts=[...css.matchAll(/url\("assets\/(\w+)\.(ttf|woff2)"\)/g)];
  assert.deepEqual(fonts.map(m=>m[1]),Object.keys(known));
  assert.equal((css.match(/@font-face/g)||[]).length,fonts.length+2);
  for(const [,font,ext] of fonts) {
    const b=fs.readFileSync(path.join(__dirname,'../assets',font+'.'+ext));
    const sha=createHash('sha1').update('blob '+b.length+'\x00').update(b).digest('hex');
    assert.equal(sha,known[font]);
    assert.match(read('assets/'+(font.startsWith('Plex')?'Plex':font)+'-OFL.txt'),/SIL Open Font License, Version 1.1/);
  }
});
test('Arabic uses local Calibri and falls back to the bundled Noto Sans Arabic',()=>{
  const css=read('style.css');
  const faces=css.match(/@font-face\s*\{[^}]*\}/g).filter(f=>f.includes('font-family:LVLCalibri'));
  assert.equal(faces.length,2);
  assert.match(faces[0],/src:local\("Calibri"\).*font-weight:400/);
  assert.match(faces[1],/src:local\("Calibri Bold"\).*font-weight:700/);
  for(const face of faces){
    assert.doesNotMatch(face,/url\s*\(/i);
    assert.match(face,/unicode-range:U\+0600-06FF/);
  }
  assert.match(css,/:root\[lang=ar\]\{\s*--arabic-ui:LVLCalibri,"Noto Sans Arabic"/);
  assert.ok(!fs.readdirSync(path.join(__dirname,'../assets')).some(f=>/^calibri/i.test(f)));
});

test('duration groups keep hours before minutes and isolate the digits in each script',()=>{
  const groups = (value,lang)=>Array.from(durationHTML(value,lang).matchAll(
    /class="measure" dir="(\w+)"><bdi dir="ltr">([\d,]+)<\/bdi> <span>([^<]+)<\/span>/g),m=>m.slice(1));
  assert.deepEqual(groups(93,'ar'),[['rtl','1','ساعة'],['rtl','33','دقيقة']]);
  assert.deepEqual(groups(33*60+9,'ar'),[['rtl','33','ساعة'],['rtl','9','دقائق']]);
  assert.deepEqual(groups(1072*60+22,'ar'),[['rtl','1,072','ساعة'],['rtl','22','دقيقة']]);
  assert.deepEqual(groups(93,'en'),[['ltr','1','h'],['ltr','33','min']]);
  assert.deepEqual(groups(93,'tr'),[['ltr','1','sa'],['ltr','33','dk']]);
  assert.deepEqual(groups(59.9,'ar'),[['rtl','1','ساعة']]);
  assert.deepEqual(groups(0,'ar'),[['rtl','0','دقيقة']]);
  assert.match(durationHTML(.1,'ar'),/أقل من دقيقة/);
  assert.match(durationHTML(.1,'en'),/&lt; 1 min/);
});
test('sub-minute values remain plain text in every language',()=>{
  for (const [lang,dir,label] of [['tr','ltr','&lt; 1 dk'],['en','ltr','&lt; 1 min'],['ar','rtl','أقل من دقيقة']]) {
    assert.equal(durationHTML(0.25,lang),`<span dir="${dir}">${label}</span>`);
  }
});
test('the classic Arabic heading reads from the title to the year inside the fixed frame',()=>{
  assert.match(read('classic.html'),/<h1 data-flow dir="rtl"><span id="heroTitle"><\/span> <em id="seasonYear" dir="ltr"><\/em><\/h1>/);
  assert.match(read('app.js'),/document\.title = pageTitle\(\)/);
  assert.match(read('style.css'),/\.duration\[dir=rtl\],\.measure\[dir=rtl\]\{direction:rtl\}/);
});

test('Turkish XP totals and time values agree with the hints',()=>{
  const {number}=require('../format');
  for(const lang of ['en','ar'])assert.equal(number(11166,lang),'11,166');
  assert.equal(number(11166,'tr'),'11.166');
  assert.equal(number(3.5,'tr'),'3,5');
  assert.equal(duration(60000,'tr'),'1.000 sa');
});
test('classic assets and external links have consistent browser settings',()=>{
  const page=read('classic.html');
  assert.match(page,/script-src 'self'/);
  for(const [,attrs] of page.matchAll(/<a\s+([^>]+)>/g)){
    if(attrs.includes('target="_blank"'))assert.match(attrs,/rel="noopener noreferrer"/);
  }
  const scripts=[...page.matchAll(/<script defer src="([^"?]+)\?v=([\d.]+)"><\/script>/g)];
  assert.deepEqual(scripts.map(m=>m[1]),['season.js','calculator.js','art.js','languages.js','format.js','weekly.js','backup.js','insights.js','app.js','guide.js','analytics.js']);
  for(const [,src,version] of scripts){
    assert.equal(version,scripts[0][2]);
    assert.ok(read(src).length);
  }
});

for (const [file,script] of [['index.html','panorama.js'],['classic.html','app.js']]) {
  test(file+' uses the same brand paths as the standalone SVG',()=>{
    const page=read(file), logo=read('assets/lvl-cs2.svg');
    const paths=svg=>Array.from(svg.matchAll(/<path [^>]*?d="([^"]+)"/g),m=>m[1]);
    const brand=page.match(/<a class="brand"[\s\S]*?<\/a>/)[0];
    assert.equal(paths(brand).length,5);
    assert.deepEqual(paths(brand),paths(logo));
    assert.doesNotMatch(logo,/<text|@font-face|href=/i);
    assert.match(page,/<title>CS2 XP Calculator — 2027 Service Medal Calculator \| LVL CS2<\/title>/);
  });

  test(script+' prefers the shared language, then saved, browser and English',()=>{
    const app = read(script);
    const source = app.slice(app.indexOf('function preferredLanguage('),app.indexOf('function updateMetadata('));
    const language = (search,saved,languages)=>vm.runInNewContext(source+';preferredLanguage()', {
      URLSearchParams, labels:locales, location:{search}, navigator:{languages},
      localStorage:{getItem:key=>key==='medal.2026.lang' ? saved : null}
    });
    assert.equal(language('?lang=en&season=2026','ar',['de-DE']),'en');
    assert.equal(language('?lang=constructor','ar',['de-DE']),'ar');
    assert.equal(language('',null,['ar-IQ']),'ar');
    assert.equal(language('',null,['fr-FR','pt-PT']),'pt-BR');
    assert.equal(language('',null,['ja-JP']),'en');
    assert.equal(language('',null,[]),'en');
  });

  test(file+' English search and social metadata point to every language in the sitemap',()=>{
    const page = read(file);
    const sitemap = read('sitemap.xml');
    assert.match(page,/<html lang="en"/);
    const site = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(site.name,'CS2 XP Calculator');
    assert.deepEqual(site.alternateName,['LVL CS2','CS2 Service Medal Calculator','2027 Service Medal Calculator']);
    assert.match(page, /<h1[^>]*id="guided-title"[^>]*>CS2 XP Calculator<\/h1>/);
    assert.equal(site.url,'https://lvlcs2.com/');
    for (const field of ['og:title','twitter:title']) assert.ok(page.includes(`"${field}" content="CS2 XP Calculator — 2027 Service Medal Calculator | LVL CS2"`));
    for (const field of ['og:image','twitter:image']) assert.ok(page.includes(`"${field}" content="https://lvlcs2.com/assets/share.jpg?v=2.4.1"`));
    for (const lang of ['x-default',...Object.keys(locales)]) {
      const url = lang==='x-default' ? site.url : site.url+'?lang='+lang;
      assert.ok(page.includes(`hreflang="${lang}" href="${url}"`),lang);
      assert.ok(sitemap.includes(`<loc>${url}</loc>`),lang);
    }
  });
}

test('all locales keep the full three decimal places of the reduced multiplier',()=>{
  const {multiplier}=require('../format');
  for (const lang of Object.keys(locales)) {
    assert.equal(multiplier(.175,lang),['en','ar'].includes(lang)?'0.175×':'0,175×');
    assert.deepEqual([4,2,1].map(rate=>multiplier(rate,lang)),['4×','2×','1×']);
  }
});
test('simple copy and weekly counter labels are available in every supported language',()=>{
  const source=read('guide.js');
  const dictionary=vm.runInNewContext(source.slice(source.indexOf('const words='),source.indexOf('const $=id'))+';words');
  const required=[...read('classic.html').matchAll(/data-g="(\w+)"/g)].map(m=>m[1])
    .filter(k=>!['missionAverage','missionWarn','missionNote'].includes(k));
  for(const [lang,t] of Object.entries(locales)){
    for(const key of ['socialLinks','calculatorNav','weekTitle','reducedActive','overloadXP'])assert.ok(t[key],lang+' '+key);
    for(const key of required)assert.ok(dictionary[lang][key],lang+' '+key);
    for(const [key,english] of Object.entries(dictionary.en)){
      const fields=value=>Array.from(value.matchAll(/{\w+}/g),m=>m[0]).sort();
      assert.deepEqual(fields(dictionary[lang][key]),fields(english),lang+' '+key);
    }
  }
});
