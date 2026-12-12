const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(__dirname+'/../assets/'+f+'.js','utf8');
const mem=new Map(),ui=new Map(),voices=[];
function $(name){
  if(!ui.has(name))ui.set(name,{textContent:'',dataset:{},style:{setProperty(){}},querySelector:$,hidden:false});
  return ui.get(name);
}
const state={$,previewLegend:"",specials:{efe:{name:"Efe 01",line:"Zirve"}},player:{legend:""},runner:{selectedIndex:0,options:Array.from({length:5},()=>({text:'koşucu'}))},panel:$('section'),gameSound:{
  shout(slug,i){voices.push([i,slug])},signature(){},quietVoice(){},voice(i,l){voices.push([i,l])},play(){},speaking(){return false}
},gameStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)},document:{hidden:false},run:{},mode:'menu',fall:0,challenge:'',reducedMotion:false,say(){}};
state.window=state;
vm.runInNewContext(read('lines')+'\n'+read('run').split('function hud')[0]+read('story'),state);
const {story,castLines}=state;
const advance=n=>{for(let i=0;i<n;i++)story.tick(.02)};
for(let i=0;i<5;i++){
  const table=castLines[i];
  assert.equal(table.length,25);
  assert.equal(new Set(table).size,25);
  for(let j=0;j<table.length;j++){
    const sound=i===3&&j===0?'lululu.wav':'rol-'+i+'-'+j+'.mp3';
    assert(fs.statSync(__dirname+'/../assets/'+sound).size>1500,sound);
  }
  state.runner.selectedIndex=i;
  story.launch(i,true);advance(200);assert.equal(state.mode,'menu');
  assert(!state.panel.hidden);
  story.reset(i);advance(100);assert.equal(state.mode,'intro');
  assert.equal(voices.at(-1)[1],table[1]);
  state.document.hidden=true;advance(240);assert.equal(state.mode,'intro');state.document.hidden=false;
  advance(100);assert.equal(state.mode,'run');
  const [speaker,line]=voices.at(-1);
  assert(castLines[speaker].includes(line));
  story.reset(i);advance(54);assert.equal(state.mode,'run');
  const reactions=new Set();
  for(let k=0;k<3;k++){
    state.run={};reactions.add(story.crashLine(i));
    state.fall=1.5;story.caught();reactions.add(voices.at(-1)[1]);
  }
  assert.equal(reactions.size,6);
}
state.reducedMotion=true;story.reset(0);assert.equal(state.mode,'run');
state.reducedMotion=false;state.challenge=true;story.reset(0);assert.equal(state.mode,'run');
state.challenge=false;story.launch(3,true);story.finishIntro();assert.equal(state.mode,'menu');
console.log('5 intro timelines, short replay, background freeze, 125 voice assets, 15 reactions, skip and replay OK');
state.previewLegend='efe';
story.launch(0,true);advance(80);
assert.equal(voices.at(-1)[1],'efe');
advance(120);assert.equal($('#castLine').textContent,'Zirve');
