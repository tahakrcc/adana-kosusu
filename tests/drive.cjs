const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync('assets/garage.js','utf8');
for(const fps of [20,30,60,120]){
 const ctx={age:0,dist:0,x:0,lane:0,mode:'drive',run:{drive:{velocity:0,follow:0,points:0,lean:0}},
 gameSound:{motor(){},score(){},play(){}},$:()=>({})};
 vm.runInNewContext(source.slice(source.indexOf('function driveDistance')),ctx);
 let finished=false;
 ctx.finishDrive=()=>finished=true;
 ctx.objects=Array.from({length:12},(_,i)=>({l:i%2,z:ctx.driveDistance(1.85+i*1.15)+2}));
 for(let frame=0;frame<=17*fps&&!finished;frame++){
   const t=frame/fps-1.5;
   ctx.lane=Math.max(0,Math.floor((t-1.25)/1.15))%2;
   ctx.driveTick(1/fps);
   assert.ok(ctx.x>=-1e-7&&ctx.x<=1.000001);
   assert.ok(ctx.run.drive.yaw*ctx.run.drive.velocity<=0);
   if(t<0)assert.ok(ctx.dist<.02);
 }
 assert.ok(finished);
 assert.equal(ctx.run.drive.points,12);
 assert.ok(Math.abs(ctx.dist-312.02655)<.001);
 console.log(fps+' fps, 12/12, '+ctx.dist.toFixed(2)+' m');
}
