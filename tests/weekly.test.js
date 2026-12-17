'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const MedalCalc = require('../calculator');
const source = fs.readFileSync(path.join(__dirname,'..','weekly.js'),'utf8');

function setup({motion=true,muted=false,suspended=false}={}) {
  const frames = new Map(), tones = [], nodes = {}, storage = new Map();
  let now = 0, serial = 0;
  const $ = id => nodes[id] ||= {
    dataset:{},style:{},classList:{toggle:(key,v)=>{nodes[id][key]=v;}},
    querySelector:sel=>$(sel),setAttribute:(k,v)=>{nodes[id][k]=v;}
  };
  if (muted) storage.set('cs2.sound','off');
  class Audio {
    state = suspended ? 'suspended' : 'running';
    get currentTime(){return now/1000;}
    async resume(){await Promise.resolve(); this.state='running';}
    createOscillator(){
      return {frequency:{},connect(){},start(at){tones.push({frequency:this.frequency.value,at});},stop(){}};
    }
    createGain(){
      return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(peak){assert.ok(peak>0&&peak<=.1);},exponentialRampToValueAtTime(){}}};
    }
  }
  const ctx = vm.createContext({
    MedalCalc, performance:{now:()=>now}, document:{addEventListener(){}},
    window:{AudioContext:Audio,requestAnimationFrame(fn){frames.set(++serial,fn);return serial;},cancelAnimationFrame(id){frames.delete(id);}},
    localStorage:{getItem:key=>storage.get(key),setItem:(key,v)=>storage.set(key,v)},setTimeout(){},
  });
  vm.runInContext(source,ctx);
  const meter=ctx.createWeeklyMeter({$,reduced:{matches:!motion},fmt:n=>n.toLocaleString('en-US'),
    labels:()=>({thisWeek:'Week',until:'{n} to {rate}',reduction:'reduced',log:'Log',mute:'Mute',unmute:'Enable'})});
  meter.refresh();
  function frame(ms){
    now=ms;
    for(const [id,fn] of [...frames]){frames.delete(id);fn(ms);}
  }
  return {meter,$,frame,tones,storage};
}

test('restoring a saved week is silent, then new XP triggers a cue at the next stage',()=>{
  const {meter,$,frame,tones}=setup();
  meter.set(4400);
  frame(1100);
  assert.ok(['2,199','2,200'].includes($('ringValue').textContent));
  frame(2200);
  assert.equal(tones.length,0);
  meter.set(4600,true);
  frame(3750);
  assert.equal($('ringRate').textContent,'2×');
  assert.deepEqual(tones.map(x=>x.frequency),[494,622,659,880]);
});
test('visual completion only happens once while the running total continues',()=>{
  const {meter,$,frame,tones}=setup();
  meter.set(12500,true);
  frame(1200);frame(1700);
  assert.equal($('ringBolt').hidden,true);
  frame(2650);
  assert.ok($('ring').full);
  assert.equal($('ringBolt').hidden,false);
  frame(3100);
  assert.equal($('ringValue').textContent,'12,500');
  assert.equal($('ringRate').textContent,'0.175×');
  for (const i of [0,1,2]) assert.equal($('arc'+i)['stroke-dashoffset'],'0');
  assert.equal(tones.filter(x=>x.frequency===1318).length,1);
  meter.set(13200,true);frame(5400);
  assert.equal($('ringValue').textContent,'13,200');
  assert.equal(tones.filter(x=>x.frequency===1318).length,1);
  meter.set(0);frame(6300);
  assert.equal($('ring').full,false);
});
test('muted and interrupted animations settle at the last entry',()=>{
  const {meter,$,frame,tones,storage}=setup({muted:true});
  meter.set(5000,true); frame(800);
  meter.set(8000,true); frame(4000);
  assert.equal($('ringValue').textContent,'8,000');
  assert.equal(tones.length,0);
  $('sound').onclick();
  assert.equal(storage.get('cs2.sound'),'on');
  assert.deepEqual(tones.map(x=>x.frequency),[523,659]);
});
test('the first progress cue waits for a suspended audio context to resume',async()=>{
  const {meter,$,tones}=setup({suspended:true,motion:false});
  meter.set(375,true);
  assert.equal($('ringValue').textContent,'375');
  assert.equal(tones.length,0);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal($('audioMessage').hidden,true);
  assert.deepEqual(tones.map(x=>x.frequency),[494,622]);
});

test('the badge, bar and extra XP follow both sides of every weekly boundary',()=>{
  const {meter,$}=setup({motion:false});
  for(const [xp,stage] of [[0,0],[4499,0],[4500,1],[7499,1],[7500,2],[11165,2],[11166,3],[11167,3],[25000,3],[11165,2],[0,0]]){
    meter.set(xp);
    assert.equal($('ring').dataset.stage,stage);
    assert.equal($('ring').full,xp>=11166);
    assert.equal($('ringBolt').hidden,xp<11166);
    assert.equal($('overloadValue').hidden,xp<=11166);
    if(xp>11166)assert.equal($('overloadValue').textContent,'+'+(xp-11166).toLocaleString('en-US')+' XP');
  }
});
