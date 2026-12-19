'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const C=require('../calculator.js');
const B=require('../backup.js');
const competitive=C.MODES.find(m=>m.key==='competitive');
const profile={level:1,xp:0,current:0,target:1,weekXP:0,
  start:'2027-01-01',end:'2027-12-31',missions:true,reward:C.AVERAGE};
function plan(extra={}){return C.estimate(C.calendar({...profile,...extra}),competitive)}
test('a later plan starts with a fresh bonus without losing the saved balance',()=>{
  const active='2026-12-16', live='2026-12-18';
  const player={...profile,level:39,xp:4000,weekXP:11166,missions:false};
  const forecast=(start,end)=>{
    const weekXP=C.planWeekXP(start,player.weekXP,active,live);
    return C.calendar({...player,start,end,weekXP});
  };
  const current=forecast('2026-12-18','2026-12-22');
  const next=forecast('2026-12-24','2026-12-29');
  assert.equal(current.missing,1000);
  assert.equal(C.estimate(current,competitive).count,20);
  assert.equal(C.estimate(next,competitive).count,1);
  assert.equal(C.estimate(next,competitive).minutes,32);
  // Six 300 base XP matches exhaust 1,125 at 4x and leave 675 at 2x.
  assert.equal(C.estimate(next,competitive,32).earned,1125*4+675*2);
  assert.equal(forecast('2026-12-22','2026-12-29').weeks[0].used,11166);
  assert.equal(forecast('2026-12-22','2026-12-29').weeks[1].used,0);
  assert.equal(player.weekXP,11166);
});
test('the local day follows the live reset across midnight in winter and summer',()=>{
  for(const [reset,previous,current] of [
    ['2026-12-23T02:00:00Z','2026-12-16','2026-12-23'],
    ['2027-06-09T01:00:00Z','2027-06-02','2027-06-09']
  ]){
    const before=C.matchWeek(Date.parse(reset)-1).id;
    const after=C.matchWeek(Date.parse(reset)).id;
    assert.equal(before,previous);
    assert.equal(after,current);
    assert.equal(C.planWeekXP(current,11166,before,current),11166);
    assert.equal(C.planWeekXP(current,11166,before,null),0);
    assert.equal(C.planWeekXP(current,0,after,current),0);
    assert.equal(C.planWeekXP(previous,500,after,current),0);
    assert.equal(C.planWeekXP(current,500,after,current),500);
  }
  // In the Americas the weekly reset can already have occurred on Tuesday.
  assert.equal(C.planWeekXP('2026-12-22',3200,'2026-12-23','2026-12-22'),3200);
});
test('a projected season opens on the right week at the year boundary',()=>{
  const week=C.weekOf('2027-01-01');
  assert.equal(week,'2026-12-30');
  assert.equal(C.planWeekXP('2027-01-05',3120,week,null),3120);
  assert.equal(C.planWeekXP('2027-01-06',3120,week,null),0);
  assert.equal(C.planWeekXP('2027-01-01',99999,week,null),25000);
  assert.equal(C.planWeekXP('2027-02-29',3120,week,null),0);
});
test('missions change whole matches and minutes, never weekly bonus tier',()=>{
  const on=plan(), off=plan({missions:false});
  assert.ok(on.minutes<off.minutes);
  assert.equal(on.missions,52*C.AVERAGE);
  assert.equal(off.missions,0);
  assert.equal(off.count,plan({reward:0}).count);
  assert.equal(on.minutes,competitive.minutes*on.count);
  assert.equal(plan({end:'2027-01-05'}).missions,0);
  for(const missions of [true,false]){
    assert.equal(C.calendar({...profile,weekXP:3120,missions}).weeks[0].used,3120);
  }
});
test('a completed rank needs no games and no fictitious mission credit',()=>{
  const r=plan({level:40});assert.equal(r.minutes,0);assert.equal(r.missions,0);
});
test('a stale file cannot replace or add to current weekly XP and history',()=>{
  const week='2027-01-13',today='2027-01-14';
  const old={...profile,week:'2027-01-06',autoDate:true,weekXP:7777,log:[{week:'2027-01-06'}]};
  const local={week,weekXP:3120,log:[{week},{week:old.week}]};
  const merged=B.forToday(old,today,week,local);
  assert.equal(merged.weekXP,3120);
  assert.equal(merged.start,today);
  assert.deepEqual(merged.log,local.log);
  assert.deepEqual(B.forToday(old,today,week,merged),merged);
  assert.equal(old.weekXP,7777);
  assert.equal(B.forToday(old,today,week,{...local,weekXP:25001}).weekXP,0);
  assert.equal(B.forToday(old,today,week,{...local,week:old.week}).weekXP,0);
  assert.equal(B.forToday({...old,week},today,week,local).weekXP,7777);
});
test('classic mission control and primary action precede secondary details and edit',()=>{
  const html=fs.readFileSync(path.join(__dirname,'..','classic.html'),'utf8');
  assert.match(html, /id="g-missions"[^>]*role="switch"[^>]*checked[^>]*>[\s\S]+<details[^>]*id="g-mission-settings"/);
  assert.match(html,/class="primary" id="g-open"[\s\S]+class="quiet" id="g-edit"/);
  assert.match(html,/id="coffee" hidden/);
  assert.match(html,/href="mailto:info@lvlcs2.com"/);
  assert.match(html,/rel="canonical" href="https:\/\/lvlcs2.com\/"/);
});
test('classic date selectors share the season and expose only day and month in both modes',()=>{
  const html=fs.readFileSync(path.join(__dirname,'..','classic.html'),'utf8');
  for(const id of ['start','end','g-start','g-date']){
    assert.ok(html.includes('<select id="'+id+'Day"'));
    assert.ok(html.includes('<select id="'+id+'Month"'));
    assert.ok(html.includes('<input id="'+id+'" type="hidden"'));
    assert.ok(!html.includes('id="'+id+'Year"'));
  }
  assert.equal((html.match(/class="date-year"/g)||[]).length,4);
  assert.doesNotMatch(html,/id="g-games"|id="g-pace"|type="date"/);
  assert.ok(html.indexOf('class="overload-emblem"')<html.indexOf('id="ringValue"'));
});
test('the actual date menu clamps the day, locks the year, and calls only its own handler',()=>{
  const app=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
  const fn=app.slice(app.indexOf('  function dateMenus('),app.indexOf('  const popover ='));
  for (const year of [2026,2027]) for (const lang of ['ar','en','tr','es','pt-BR','ru']){
    const el=()=>({setAttribute(){},value:''});
    const nodes={'g-start':el(),'g-startDay':el(),'g-startMonth':el()};
    const values=[];
    const context={year,lang,$:k=>nodes[k],t:{start:'Start',day:'day',month:'month'}};
    nodes['g-start'].value=year+'-01-31';
    const makeMenus=require('node:vm').runInNewContext(fn+'\ndateMenus',context);
    makeMenus('g-start','start',()=>values.push(nodes['g-start'].value));
    const month=nodes['g-startMonth'],day=nodes['g-startDay'];
    month.value='2';month.onchange();
    assert.equal(day.value,'28');
    assert.equal((day.innerHTML.match(/<option/g)||[]).length,28);
    month.value='12';month.onchange();
    day.value='31';day.onchange();
    assert.deepEqual(values,[year+'-02-28',year+'-12-28',year+'-12-31']);
  }
});
