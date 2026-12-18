'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../backup');
const C = require('../calculator');
const instant=Date.parse('2026-12-17T12:00:00Z');
const prefs={lang:'tr',theme:'light',sound:false};
function fixture(){
  const before={level:38,xp:4950,weekXP:24999};
  const after=C.recordMatch(before,160);
  const log=[{mode:'rush',before,after,amount:160,estimated:false,time:instant,week:'2026-12-16',current:1}];
  return {current:1,target:3,...after,start:'2026-12-17',end:'2026-12-31',minutes:120,week:'2026-12-16',
    log,mode:'rush',modes:B.modeSettings(C.MODES),period:'week',custom:false,missions:true,
    reward:876,autoDate:true,isXP:true};
}
const make=()=>B.create(fixture(),prefs,instant);
test('a stale tab can edit a target without overwriting a match or reviving a reset',()=>{
  const played=fixture();
  const base={...played,...played.log[0].before,log:[]};
  const edited={...base,target:5};
  assert.deepEqual(B.mergeChanges(base,edited,played),{...played,target:5});
  assert.deepEqual(B.mergeChanges(base,played,edited),{...played,target:5});
  const reset={...base,current:0,target:1,level:1,xp:0,weekXP:0};
  assert.deepEqual(B.mergeChanges(played,{...played,minutes:300},reset),{...reset,minutes:300});
});
test('simultaneous saved matches replay in order, including a level change',()=>{
  const first=fixture();
  const before=first.log[0].before;
  const base={...first,...before,log:[]};
  const after=C.recordMatch(before,200);
  const second={...base,...after,log:[{...first.log[0],time:instant+1,amount:200,after}]};
  const merged=B.mergeChanges(base,second,first);
  assert.deepEqual(merged.log.map(m=>m.amount),[200,160]);
  assert.deepEqual(merged.log[0].before,first.log[0].after);
  assert.equal(merged.level,39);
  assert.equal(merged.xp,310);
  assert.deepEqual(B.create(merged,prefs,instant).profile,merged);
  assert.equal(first.log.length,1);
});
test('a local backup round trip preserves the log, capped XP, mode, time and preferences',()=>{
  const d=make();
  const file=JSON.stringify(d);
  assert.deepEqual(B.parse(file),d);
  assert.deepEqual(B.parse('\uFEFF'+file).profile,fixture());
  assert.equal(d.profile.xp,110);
  assert.equal(d.profile.weekXP,25000);
  assert.doesNotMatch(file,/\.png|<img|assets|\.jpg|\.svg|https:|#fff/);
});
test('profiles saved before 1.2 keep all custom values even when the display order changes',()=>{
  const old=C.MODES.map(m=>[m.value,m.minutes]);
  old[1]=[13,44];
  const later=B.modeSettings(B.restoreModes(old));
  assert.deepEqual(later.competitive,{value:13,minutes:44});
  const reverse=Object.fromEntries(Object.entries(later).reverse());
  delete reverse.premier;
  const restored=B.restoreModes(reverse);
  assert.equal(restored.find(m=>m.key==='competitive').minutes,44);
  assert.deepEqual(restored[0],C.MODES[0]);
});
test('optional fields and new UI artwork do not enter the restored data',()=>{
  const d=make(),expected=make();
  d.profile.badgeArt='art-v2.png';
  d.profile.log[0].map='abc';
  d.profile.modes.rush.factor=10000;
  d.profile.modes.future={value:3,minutes:2};
  d.futureOption=true;
  assert.deepEqual(B.parse(JSON.stringify(d)),expected);
});
test('weekly XP expires without touching levels, settings, history or the original backup',()=>{
  const s=fixture();
  const fresh=B.forToday(s,'2026-12-18','2026-12-16');
  assert.equal(fresh.weekXP,25000);
  const later=B.forToday(s,'2026-12-24','2026-12-23');
  assert.deepEqual(later,{...s,weekXP:0,week:'2026-12-23',start:'2026-12-24'});
  assert.equal(s.weekXP,25000);
  assert.equal(B.forToday({...s,autoDate:false},'2026-12-24','2026-12-23').start,s.start);
});
test('a broken backup or a different format, version or season does not restore',()=>{
  for(const input of ['','null','{}','{','[]','"backup"'])assert.throws(()=>B.parse(input));
  const d=make();
  for(const [key,value] of Object.entries({format:'other',version:0,exportedAt:'nope',profile:[],preferences:null})){
    assert.throws(()=>B.parse(JSON.stringify({...d,[key]:value})));
  }
  assert.throws(()=>B.parse(JSON.stringify({...d,version:2})),/backupNewer/);
  assert.throws(()=>B.parse(JSON.stringify({...d,season:2027})),/backupSeason/);
  assert.throws(()=>B.parse(' '.repeat(B.MAX_BYTES+1)),/backupLarge/);
});
test('bad dates, unknown selections, invalid settings and inconsistent matches are rejected',()=>{
  for(const [key,val] of Object.entries({start:'2026-02-29',week:'2026-12-18',target:1,level:41,xp:-5,
        reward:5001,weekXP:25001,mode:'removed',minutes:1445,period:'month',missions:'false',log:[null]})){
    assert.throws(()=>B.create({...fixture(),[key]:val},prefs));
  }
  const d=make();
  d.profile.log[0].after.xp++;
  assert.throws(()=>B.parse(JSON.stringify(d)));
  const bad=fixture();
  bad.modes.competitive.value=999;
  assert.throws(()=>B.create(bad,prefs));
  assert.throws(()=>B.create(fixture(),{...prefs,lang:'zzz'}));
});
test('import checks the level as a whole number before opening the preview',()=>{
  const doc=make();
  for (const level of ['39','Level 39',null,false,0,39.5,41]) {
    doc.profile.level=level;
    assert.throws(()=>B.parse(JSON.stringify(doc)),/backupInvalid/);
  }
  doc.profile.level=39;
  assert.equal(B.parse(JSON.stringify(doc)).profile.level,39);
});
test('insufficient storage rolls back preferences and retains the previous profile',()=>{
  const old=[['cs2.plan.2026','previous'],['medal.2026.lang','ar'],['cs2.sound','on']];
  const memory=new Map(old);
  const store={getItem:key=>memory.get(key)??null, removeItem:key=>memory.delete(key),
    setItem(key,v){if(key==='cs2.plan.2026')throw Error('quota'); memory.set(key,v);}};
  assert.throws(()=>B.commit(store,'cs2.plan.2026',fixture(),prefs),/quota/);
  assert.deepEqual(memory,new Map(old));
  store.setItem=(key,v)=>memory.set(key,v);
  B.commit(store,'cs2.plan.2026',fixture(),prefs);
  assert.deepEqual(JSON.parse(memory.get('cs2.plan.2026')),fixture());
  assert.equal(memory.get('medal.2026.lang'),'tr');
});

test('the download name uses local time, one date and no reserved filename characters',()=>{
  const d=new Date(2026,11,16,19,5,17,23);
  assert.equal(B.filename(d.toISOString()),'LVL CS2 - 2026-12-16 19-05.json');
  assert.equal(B.filename(new Date(2027,0,1,0,1).toISOString()),'LVL CS2 - 2027-01-01 00-01.json');
  assert.throws(()=>B.filename('bad date'),RangeError);
  assert.equal(B.parse(JSON.stringify(make())).version,1);
});
