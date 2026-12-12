const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=['citrus','transit-v2','transit','course','run'].map(f=>fs.readFileSync(__dirname+'/../assets/'+f+'.js','utf8')).join('\n');
vm.runInNewContext(source+`
const foods=['kebap','şalgam','şırdan','bici','muzlu süt'];
const hits=new Map(), types=new Set(),sides=new Set();
let course,dist,x,lane,ghost,coins,objects,speech,age,fall,mode,boost,jump,spice,slide,shield;
for(let seed=1;seed<=500;seed++){
  const c=newCourse(seed,2);
  const items=[];
  for(let i=0;i<8;i++){
    const d=320*i+271;
    c.extend(d,items);
    const zone=c.routes[i+1]=c.exits[i][i===0?1:seed%2];
    c.takeExit(i,i===0?1:seed%2);
    c.extend(d+100,items);
    const b=c.stops[i+1];
    if(!i)assert.equal(zone,7);
    if(zone===7)assert(b);
    if(!b)continue;
    assert([3,4,5,7].includes(zone));
    const track=items.filter(o=>o.position>=b.at && o.position<=b.at+legacyTransit.span);
    assert(!track.some(o=>o.obstacle));
    assert(track.filter(o=>o.k==='bilet').length===1);
    assert(!track.some(o=>o.l===b.lane&&!o.deck));
    assert.equal(b.numbers.length,2);assert.notEqual(...b.numbers);
    for(const id of b.numbers)types.add(id);
    sides.add(b.lane);
    assert(!c.bends.some(o=>o.start<b.at+legacyTransit.span&&o.end>b.at));
  }
}
assert.equal(types.size,3);assert.equal(sides.size,2);
const old=newCourse(234,1);old.extend(271,[]);assert.deepEqual(Array.from(old.exits[0]).join(','),'1,2');
for(const speed of [0,4])for(const dt of [1/60,.05])for(const kind of ['street','roof','ticket','leave']){
  mode='run';course=newCourse(1234,2);run=newRun();objects=[];dist=271;
  coins=age=jump=slide=speech=spice=fall=0;shield='';boost=speed;
  x=lane=1;extendCourse();updateRun(0);extendCourse();
  const b=course.stops[1];
  dist=b.at-9;extendCourse();
  objects=objects.filter(o=>o.deck);
  for(const o of objects)o.z=o.position-dist;
  x=lane=kind==='street'?0:b.lane;
  let peak=0,started=false;
  while(dist<b.at+54){
    if(kind==='ticket'&&!started&&dist>b.at+15){jump=.78;started=true}
    if(kind==='leave'&&dist>b.at+12)lane=0;
    stepRun(dt);peak=Math.max(peak,run.deck);
    assert.equal(mode,'run');
  }
  assert.equal(peak,kind==='street'?0:legacyTransit.roof);
  assert.equal(run.deck,0);assert.equal(run.bonus,kind==='ticket'?6:0);
  if(kind==='street')assert.equal(coins,0);
  if(kind==='roof')assert(coins>=12);
}
console.log('4000 blocks, 16 crossings, legacy exit and all 3 lines OK');
`,{assert,console,$:()=>({dataset:{}}),window:{},document:{addEventListener(){}},runner:{selectedIndex:1},gameSound:{horn(){},ding(){},score(){},play(){}},neighbourhood:{tick(){}},dailyMode:false,currency:String,say(){}});
