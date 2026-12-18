'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../calculator');
const B=require('../backup');
const {weekly}=require('../insights');
const mode=C.MODES.find(m=>m.key==='competitive');
const reset=Date.parse('2026-12-16T02:00:00Z');
const next=C.matchWeek(reset).next;
const goal=(played,balance,now=reset)=>C.overloadGoal(mode,played,balance,now);
test('time alone counts complete games and all three bonus bands',()=>{
  const fresh=goal(0,null);
  assert.deepEqual([fresh.days,fresh.minutes,fresh.matches,fresh.daily,fresh.left],[7,672,21,96,11166]);
  assert.equal(goal(31,null).left,11166);
  assert.equal(goal(32,null).left,9966);
  assert.equal(goal(4*32,null).left,6516);
  assert.equal(goal(5*32,null).minutes,16*32);
  assert.equal(goal(20*32,null).matches,1);
  assert.equal(goal(21*32,null).percent,100);
  assert.equal(goal(21*32,null).daily,0);
});
test('known XP overrides playtime including zero without duplicating rewards',()=>{
  for(const value of [0,4499,4500,7499,7500,11165,11166,25000]){
    const first=goal(0,value);
    assert.deepEqual(goal(2000,value),first);
    assert.equal(first.left,Math.max(0,11166-value));
    assert.equal(first.estimated,false);
    assert.equal(first.matches,Math.ceil(Math.max(0,6291-C.toBase(value))/300));
  }
  assert.equal(goal(0,11165).percent,99);
});
test('all mode caps, edited rates and minute estimates use the same overload threshold',()=>{
  for(const m of C.MODES){
    const r=C.overloadGoal(m,0,null,reset);
    assert.ok(C.overloadGoal(m,r.minutes-1,null,reset).left>0);
    assert.equal(C.overloadGoal(m,r.minutes,null,reset).left,0);
  }
  assert.equal(C.overloadGoal({...mode,value:8,minutes:35},210,null,reset).matches,21);
  const hourly=C.MODES.find(m=>m.type==='hourly');
  assert.equal(C.overloadGoal(hourly,1,11165,reset).minutes,1);
  assert.equal(C.overloadGoal(hourly,524,null,reset).minutes,1);
});
test('short final window, reset boundary, summer time and exhausted clock',()=>{
  assert.equal(goal(0,11165,next-31*60000).impossible,true);
  assert.equal(goal(0,11165,next-32*60000).impossible,false);
  assert.equal(goal(0,11166,next-1).impossible,false);
  assert.equal(goal(0,11166,next-1).daily,0);
  assert.equal(goal(0,null,next-86400000-60000).daily,672);
  assert.equal(goal(0,null,next).days,7);
  for(const id of ['2026-03-04','2026-10-28']){
    const r=goal(0,null,Date.parse(id+'T02:00Z'));
    assert.equal(r.days,7);
    assert.equal(r.id,id);
  }
});
test('invalid time and XP never become a plan',()=>{
  for(const bad of [-1,NaN,1.6,169*60+1])assert.throws(()=>goal(bad,null),RangeError);
  for(const bad of [-1,Infinity,2.5,25001])assert.throws(()=>goal(0,bad),RangeError);
  assert.throws(()=>C.overloadGoal({...mode,value:0},20,null,reset),RangeError);
  for(const lang of Object.values(weekly)) {
    assert.deepEqual(Object.keys(lang),Object.keys(weekly.en));
    assert.ok(Object.values(lang).every(s=>s.trim().length));
  }
});
test('old backup files cannot bring back the previous weekly time or wipe current time',()=>{
  const profile={week:'2026-12-16',weekMinutes:111,weekXP:5200,log:[],start:'2026-12-16',end:'2026-12-31'};
  const current={week:'2026-12-23',weekMinutes:155,weekXP:2367};
  const adapt=local=>B.forToday(profile,current.week,current.week,local);
  assert.equal(adapt(current).weekMinutes,155);
  assert.equal(adapt(current).weekXP,2367);
  assert.equal(adapt(null).weekMinutes,undefined);
  assert.equal(B.forToday(profile,profile.start,profile.week,null).weekMinutes,111);
});
