'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const seasons = require('../season');
const calc = require('../calculator');
const backup = require('../backup');
const format = require('../format');
const read = file => fs.readFileSync(path.join(__dirname,'..',file),'utf8');

test('open the device season by default, including the 2027 rollover',()=>{
  assert.equal(seasons.select(null,2026).year,2026);
  assert.equal(seasons.select(null,2027).year,2027);
  assert.equal(seasons.select('2026',2027).key,'cs2.plan.2026');
  assert.equal(seasons.select('2027',2026).key,'cs2.plan.2027');
  for(const bad of ['2027.0','2028','<script>','constructor','']) assert.equal(seasons.select(bad,2026).year,2026);
  assert.equal(format.seasonDate('2026-12-17',2027),'2027-01-01');
  assert.equal(format.seasonDate('2027-04-17',2027),'2027-04-17');
  assert.equal(format.seasonDate('2028-01-01',2027),'2027-12-31');
});
test('2027 has a full calendar with no accidental cross-season plans',()=>{
  const input={start:'2027-01-01',end:'2027-12-31',current:0,target:1,level:1,xp:0,weekXP:0,missions:true};
  const c=calc.calendar(input);
  assert.equal(c.days,365);
  assert.equal(c.missions,52*876);
  assert.equal(c.weeks.length,53);
  assert.equal(c.missing,195000);
  for(const mode of calc.MODES) assert.ok(calc.estimate(c,mode).earned>=c.missing);
  for(const end of ['2028-01-01','2027-02-29','2027-04-31']) assert.throws(()=>calc.calendar({...input,end}));
  assert.throws(()=>calc.calendar({...input,start:'2026-12-31'}));
});
test('weekly reset spans New Year and 2027 announcements validate',()=>{
  assert.equal(calc.matchWeek(Date.parse('2027-01-01T12:00:00Z')).id,'2026-12-30');
  const week='2027-01-06';
  assert.equal(calc.matchWeek(Date.parse(week+'T02:00:00Z')).id,week);
  assert.equal(calc.missionForWeek(week,{week,mode:'Competitive'}).mode,'Competitive');
  assert.equal(calc.missionForWeek('2027-01-13',{week,mode:'Competitive'}),null);
});
test('2027 backups round-trip only into a 2027 plan, even when exported in 2026',()=>{
  const profile={start:'2027-01-01',end:'2027-12-31',level:12,xp:200,weekXP:0,week:'2026-12-30',
    minutes:60,current:0,target:1,log:[],period:'day',reward:876,mode:'rush',custom:false,
    isXP:false,autoDate:true,missions:true};
  const d=backup.create(profile,{lang:'ar',theme:'dark',sound:false},Date.parse('2026-12-17T12:00Z'));
  assert.equal(d.season,2027);
  assert.match(backup.filename(d.exportedAt,d.season),/S2027 - 2026/);
  assert.deepEqual(backup.parse(JSON.stringify(d),2027),d);
  assert.throws(()=>backup.parse(JSON.stringify(d),2026),/backupSeason/);
  assert.throws(()=>backup.parse(JSON.stringify({...d,season:2026}),2026));
  assert.throws(()=>backup.create({...profile,end:'2026-12-31'},d.preferences));
  assert.equal(backup.forToday({...profile,end:'2027-01-10'},'2027-02-01','2027-01-27').end,'2027-12-31');
});
test('browser bundles select the matching six local images for both years',()=>{
  for(const year of seasons.years) {
    const context=vm.createContext({location:{search:'?season='+year},URLSearchParams});
    for(const f of ['season.js','calculator.js','art.js','format.js','languages.js','backup.js']) vm.runInContext(read(f),context);
    const images=vm.runInContext('medalImages.slice(1)',context);
    assert.equal(images.length,6);
    for(const [i,file] of images.entries()) {
      assert.equal(file,'assets/medal-'+year+'-'+(i+1)+'.png');
      assert.ok(fs.statSync(path.join(__dirname,'..',file)).size>10000);
    }
    assert.equal(context.MedalFormat.seasonDate(year+'-11-01'),year+'-11-01');
  }
});
test('the Arabic walkthrough links to all seven illustrations and matches the worked example',()=>{
  const guide=read('README_AR.md');
  assert.match(read('README.md'),/\(README_AR.md\)/);
  assert.match(guide,/dir="rtl"/);
  const refs=[...guide.matchAll(/\]\(([^)]+)\)/g)].map(m=>m[1]).filter(v=>!v.startsWith('https://'));
  assert.equal(refs.filter(f=>f.endsWith('.jpg')).length,7);
  for(const f of refs)assert.ok(fs.statSync(path.join(__dirname,'..',f)).size>0);
  for(const value of ['18,750','2,628','16,122','27,048','3,298','11,166','0.175×']) assert.ok(guide.includes(value));
});
test('social metadata, production exclusions and the 404 route agree with the custom domain',()=>{
  const index=read('index.html');
  for(const key of ['og:type','og:url','og:image','twitter:card','canonical']) assert.ok(index.includes(key));
  assert.ok(fs.statSync(path.join(__dirname,'../assets/share.jpg')).size>10000);
  for(const lang of ['ar','en','tr','ru','es','pt-BR'])assert.ok(read('404.html').includes('/?lang='+lang));
  assert.doesNotMatch(read('404.html'),/\/CS2-Medal-Calculator\//);
  for(const folder of ['tests','tools','docs']) assert.ok(read('_config.yml').includes('- '+folder));
});
