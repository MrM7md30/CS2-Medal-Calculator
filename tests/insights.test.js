'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {calendar,estimate,MODES,milestones} = require('../calculator');
const {outcome,labels,overload} = require('../insights');
const forecast=(cal,mode,tier,minutes)=>outcome(cal,estimate(cal,mode,minutes),tier).date;
const comp = MODES.find(m=>m.key==='competitive');
const make=(data={})=>calendar({current:0,target:1,start:'2027-01-05',end:'2027-01-06',level:39,xp:4000,weekXP:0,missions:false,...data});

test('complete matches, claimable medals and out-of-window arrival dates',()=>{
  const cal=make({end:'2027-01-05'});
  assert.equal(forecast(cal,comp,1,31),null);
  assert.equal(forecast(cal,comp,1,32),'2027-01-05');
  assert.equal(forecast(make({level:40,xp:0}),comp,1,0),'ready');
  assert.equal(forecast(make({level:40,xp:0,target:2}),comp,2,0),null);
});
test('Wednesday reopens the bonus and a mission only applies during active play',()=>{
  const cal=make({weekXP:25000});
  assert.equal(forecast(cal,comp,1,32),'2027-01-06');
  assert.equal(forecast(make({start:'2027-01-06',xp:3000,missions:true,reward:876}),comp,1,32),'2027-01-06');
  assert.equal(forecast(make({start:'2027-01-06',xp:3000,missions:false}),comp,1,32),null);
  assert.equal(forecast(make({start:'2027-01-06',missions:true,reward:5000}),comp,1,0),null);
});
test('the projected threshold excludes mission rewards and never carries a past balance',()=>{
  const cal=make({weekXP:11160,missions:true,reward:5000});
  const [first,second]=estimate(cal,comp,32).schedule;
  assert.equal(overload(cal,first),100);
  assert.equal(second.mission,5000);
  assert.equal(overload(cal,second),10);
  assert.equal(overload(cal,{...second,xp:11165.99}),99);
  assert.equal(overload(cal,{...second,xp:11166}),100);
});
test('forecasts use the actual XP planner across all modes, seasons, tiers and paces',()=>{
  for(const year of [2026,2027])for(const mode of MODES)for(const tier of [1,2,4,6]){
    const cal=make({start:year+'-01-01',end:year+'-12-31',level:15,xp:333,target:tier,missions:true,reward:876});
    for(const m of [0,15,60,120,1440]){
      const projection=estimate(cal,mode,m);
      const date=forecast(cal,mode,tier,m);
      assert.equal(Boolean(date),projection.medals>=tier);
      if(date)assert.equal(date,milestones(cal,projection).find(v=>v.tier===tier).date);
    }
  }
});
test('eight native language choices include codes, complete insights and translated presets',()=>{
  const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
  assert.equal(Object.keys(labels).length,8);
  for (const [language,copy] of Object.entries(labels)) {
    assert.ok(html.includes('value="'+language+'" lang="'+language+'"'));
    assert.ok(html.includes('('+language.toUpperCase()+')</option>'));
    assert.equal(copy.length,labels.en.length);
    assert.ok(copy.every(x=>x.trim().length>0));
  }
});
test('the not-found page can return to the calculator in every supported language',()=>{
  const html=fs.readFileSync(require.resolve('../404.html'),'utf8');
  for(const lang of Object.keys(labels)) assert.ok(html.includes('/?lang='+lang),lang);
});

test('Premier first week and arrival share one full plan, even when an hour a day falls short',()=>{
  const cal=make({start:'2027-01-01',end:'2027-12-31',target:3,level:9,xp:0,missions:true,reward:876});
  const mode=MODES.find(m=>m.key==='premier');
  const plan=estimate(cal,mode),first=plan.schedule[0];
  assert.deepEqual([first.count,first.minutes,first.xp,overload(cal,first)],[11,385,8175,73]);
  assert.equal(outcome(cal,estimate(cal,mode,60),3).date,null);
  assert.equal(outcome(cal,plan,3).date,'2027-12-31');
  assert.equal(outcome(cal,plan,3).next.tier,1);
  assert.equal(outcome(cal,plan,3).deficit,0);
  assert.ok(outcome(cal,estimate(cal,mode,5),1).deficit>0);
  assert.equal(outcome(cal,estimate(cal,mode,120),3).date,'2027-11-07');
});
test('impossible daily schedules never claim a date or quote theoretical XP as missing',()=>{
  const cal=make({end:'2027-01-05',level:1,xp:0});
  assert.deepEqual(outcome(cal,estimate(cal,comp),1),{date:null,deficit:null});
});
