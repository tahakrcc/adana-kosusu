const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = ['lines','citrus','transit-v2','transit','course','run']
  .map(id => fs.readFileSync(__dirname+'/../assets/'+id+'.js','utf8')).join('\n');
const ui = {};
const env = {
  assert, console, foods:['kebap','şalgam','şırdan','bici','muzlu süt'],
  runner:{selectedIndex:1}, document:{addEventListener(){}}, currency:String, say(){},
  $:s=>ui[s]??={dataset:{},hidden:true}, gameSound:{play(){},voice(){},score(){},horn(){},ding(){},bridge(){}},
  neighbourhood:{tick(){},hide(){}}
};
env.window=env;
vm.runInNewContext(source + `
let dist,age,coins,objects,jump,slide,speech,spice,boost,shield,course,mode,fall,x,lane,ghost;
function init(){
  dist=age=coins=jump=slide=speech=spice=boost=fall=x=lane=0;
  objects=[]; shield='';mode='run';run=newRun();
  course=newCourse(345);course.extend(0,[]);course.extend=()=>{};
}
const tally=[0,0,0];
for(let seed=1;seed<=500;seed++){
  const first=newCourse(seed), row=[], repeat=[], old=[];
  first.extend(250,row);
  newCourse(seed).extend(250,repeat);
  assert.deepEqual(row,repeat);
  newCourse(seed,5).extend(250,old);
  assert(!old.some(o=>fruits.includes(o.k)));
  for(const o of row)if(fruits.includes(o.k))tally[fruits.indexOf(o.k)]++;
  assert.equal(first.exits[1][0],8);
}
assert(tally[1]<tally[0] && tally[1]<tally[2] && tally[1]>0);
for(const hz of [20,30,60,120]){
  const dt=1/hz;
  init();
  const base=groundSpeed();
  hit({k:'limon'});
  assert.equal(groundSpeed(),base*.65);
  for(let i=0;i<4*hz+1;i++)stepRun(dt);
  assert.equal(groundSpeed(),runSpeed(dist,false));
  init();
  hit({k:'limon'}); hit({k:'mandalina'}); hit({k:'portakal'});
  assert.equal(run.vitamin,5);
  hit({k:'coin'}); assert.equal(coins,0);
  hit({k:'coin',sky:true}); assert.equal(coins,3);
  objects.push({k:'araba',obstacle:true,l:0,z:10,position:10});
  for(let i=0;i<6*hz+1;i++){
    stepRun(dt);
    assert(run.air>=0&&run.air<=4.55);
  }
  assert.equal(mode,'run');assert.equal(run.air,0);
  assert.equal(run.vitamin,0);assert.equal(run.flight,0);
  assert(!objects.some(o=>o.sky));assert(coins>3);
  assert(run.trace.some(p=>p[5]===455));
  for(let i=0;i<4*hz;i++)stepRun(dt);
  assert.equal(run.tangerine,0);
  init();hit({k:'limon'});run.clock=31;hit({k:'mandalina'});hit({k:'portakal'});
  assert.equal(run.vitamin,0);
  for(const slow of [false,true]){
    init();
    hit({k:'mandalina'});if(slow)hit({k:'limon'});
    const start=groundSpeed()*.62;
    const bus={l:0,start,end:start+11,k:'otobüs'};
    course.stops[0]={at:start,vehicles:[bus],numbers:['7/C'],lane:0,offset:36,name:'Cemalpaşa',miniLane:1};
    runnerJump();
    while(age<.3)stepRun(dt);
    runnerJump();stepRun(dt);
    const remaining=jump;
    runnerJump();assert.equal(jump,remaining);
    while(dist<bus.end+10 && mode==='run'){
      stepRun(dt);
      if(dist>=bus.start && dist<=bus.end)
        assert(run.deck+run.air+1.72*Math.sin(Math.PI*jump/.78)>=2.479);
    }
    assert.equal(mode,'run');assert.equal(run.deck,0);assert.equal(run.air,0);
  }
  init();runnerJump();stepRun(dt);runnerJump();assert(jump<.78);
  init();hit({k:'portakal'});
  run.flight=.6;
  objects.push({k:'kasa',obstacle:true,l:0,z:7.5,position:7.5});
  for(let i=0;i<hz;i++) stepRun(dt);
  assert.notEqual(lane,0);assert.equal(mode,'run');
}
console.log('500 repeatable courses, fruit counts',tally,'4 frame rates, combo, flight, landing and coach jumps OK');
`,env);
