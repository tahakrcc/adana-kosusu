const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=name=>fs.readFileSync(__dirname+'/../assets/'+name+'.js','utf8');
const club=source('club'),season=source('season');
async function test(peer,expected){
  let calls=0,tick;
  const status={};
  const app={mode:'run',document:{hidden:false},runId:'A',sending:false,dist:20,
    run:{deck:0,air:0},runner:{selectedIndex:0},x:0,course:{routes:[0]},peers:[],
    competition:{code:'ABC'},performance,runSpeed:()=>15,$:()=>status,
    setInterval:(fn,ms)=>{tick=fn;assert.equal(ms,570)},
    api:async()=>{calls++;return {...peer}}};
  vm.runInNewContext(season.slice(season.indexOf('function showRival'))+
    club.slice(club.indexOf('let lastLiveRun'),club.indexOf('let countedIG')),app);
  const advance=async n=>{while(n--)await tick()};
  await advance(300);
  assert.equal(calls,expected);
  app.document.hidden=true;
  await advance(50);
  assert.equal(calls,expected);
  app.document.hidden=false;
  if(peer.score!=null){
    app.mode='over';
    await app.finishDuel();
    assert.equal(calls,expected);
    assert.match(status.textContent,/Kazandın/);
  }
  app.mode='run';app.runId='B';app.competition={};calls=0;
  app.api=async()=>{calls++;throw Error()};
  await advance(100);
  assert.ok(calls<12 && calls>=6);
}
(async()=>{
  await test({dist:24},100);
  await test({dist:120},60);
  await test({score:0,name:'Test'},43);
  console.log('Duel cadence and result OK');
})().catch(e=>{console.error(e);process.exitCode=1});
