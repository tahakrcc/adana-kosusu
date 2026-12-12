const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=['citrus','transit-v2','transit','course','run'].map(f=>fs.readFileSync(__dirname+'/../assets/'+f+'.js','utf8')).join('\n');
vm.runInNewContext(source+`
const foods=['kebap','şalgam','şırdan','bici','muzlu süt'];
let course,dist,x,lane,ghost,coins,objects,speech,age,fall,mode,boost,jump,spice,slide,shield;
const lines=new Set(),names=new Set();
for(let seed=1;seed<=500;seed++){
  const c=newCourse(seed),items=[];
  for(let i=0;i<8;i++){
    const d=320*i+271;
    c.extend(d,items);
    const zone=c.routes[i+1]=c.exits[i][i===0?1:seed%2];
    c.takeExit(i,i===0?1:seed%2);
    c.extend(d+100,items);
    const b=c.stops[i+1];
    if(zone===7)assert(b);
    if(i===0)assert.equal(b.name,'Cemalpaşa');
    if(!b)continue;
    const [coach,van]=b.vehicles;
    lines.add(b.numbers[0]);names.add(b.name);
    assert(!b.legacy);
    assert.notEqual(coach.l,van.l);
    assert(van.start>coach.end+20);
    const segment=items.filter(o=>o.position>=coach.start-20&&o.position<=van.end+15);
    assert(!segment.some(o=>o.obstacle));
    assert.equal(segment.filter(o=>o.k==='bilet'&&o.deck===transit.miniRoof&&o.l===van.l).length,1);
    assert(!segment.some(o=>o.deck&&o.position<van.start));
    assert(!c.bends.some(o=>o.start<van.end&&o.end>coach.start));
  }
}
assert.equal(lines.size,3);assert.equal(names.size,3);
let count=0;
for(const dt of [1/120,1/60,1/30,.05])for(const turbo of [0,9])for(const fast of [false,true]){
 for(const kind of ['bus','jumpBus','shield','tea','street','miss','vault','early','side','leave']){
   mode='run';run=newRun();course=newCourse(1234);objects=[];dist=271;
   runner.selectedIndex=kind==='tea'?2:1;
   coins=age=jump=slide=speech=spice=fall=0;shield=kind==='shield'?'bici':'';boost=turbo;
   x=lane=1;extendCourse();updateRun(0);extendCourse();
   const b=course.stops[1];
   dist=b.at-28;extendCourse();objects=objects.filter(o=>o.deck);
   if(fast){
     // Repeat the same obstacle at the speed cap.
     const shift=1280;
     dist+=shift;b.at+=shift;
     for(const v of b.vehicles){v.start+=shift;v.end+=shift}
     for(const o of objects)o.position+=shift;
     course.stops[5]=b;course.routes[5]=7;course.exits[5]=[1,2];course.shows[5]={at:b.at+110,kind:'dust'};
     course.extend=()=>{};
   }
   for(const o of objects)o.z=o.position-dist;
   const [bus,van]=b.vehicles;
   const safe=[-1,0,1].find(l=>l!==bus.l&&l!==van.l);
   x=lane=['bus','jumpBus','shield','tea'].includes(kind)?bus.l:kind==='street'||kind==='side'?safe:van.l;
   let started=false,boarded=false;
   while(mode==='run'&&dist<van.end+14){
     if(kind==='jumpBus'&&!started&&bus.start-dist<(turbo?10:6)){jump=.78;started=true}
     if(kind==='early'&&!started&&van.start-dist<24&&!turbo&&!fast){jump=.78;started=true}
     if(['vault','leave'].includes(kind)&&!started&&transit.message().includes('Şimdi')){jump=.78;started=true}
     if(kind==='side'&&dist>bus.start+1&&dist<bus.end-1)lane=bus.l;
     if(kind==='leave'&&run.boarded)lane=safe;
     if(['side','shield','tea'].includes(kind)&&dist>bus.end+1)lane=safe;
     stepRun(dt);boarded ||= run.boarded;
     if(run.boarded)assert(dist>=van.start-.5&&dist<=van.end);
     if(mode==='run'&&dist>=bus.start&&dist<bus.end)assert(Math.abs(x-bus.l)>=.52);
   }
   const crashExpected=['bus','jumpBus','miss','early'].includes(kind);
   assert.equal(mode,crashExpected?'falling':'run',[kind,dt,turbo,fast,dist].join(' '));
   assert.equal(boarded,kind==='vault'||kind==='leave');
   if(kind==='vault')assert.equal(run.bonus,6);
   if(kind==='street')assert.equal(coins,0);
   if(kind==='shield')assert.equal(shield,'');
   if(kind==='tea')assert.equal(run.tea,false);
   assert.equal(run.deck,0);
   count++;
 }
}
console.log('4000 blocks, '+count+' vehicle scenarios, all routes OK');
`,{assert,console,heroes:[[],[],[]],$:()=>({dataset:{}}),window:{},document:{addEventListener(){}},runner:{selectedIndex:1},gameSound:{bridge(){},voice(){},horn(){},ding(){},score(){},play(){}},neighbourhood:{tick(){},hide(){}},dailyMode:false,currency:String,say(){}});
