import {fleet} from './fleet.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Batch static panels by material. The only moving parts are the route plates.
function batch(group){
 const batches=new Map();
 for(const m of [...group.children]){
   if(!m.isMesh||!m.geometry.index||m.material.map)continue;
   const list=batches.get(m.material)||[];
   list.push(m);batches.set(m.material,list);
 }
 for(const [mat,list] of batches){
   if(list.length<2)continue;
   const geometries=list.map(m=>{m.updateMatrix();group.remove(m);return m.geometry.clone().applyMatrix4(m.matrix)});
   group.add(new T.Mesh(mergeGeometries(geometries),mat));
   geometries.forEach(g=>g.dispose());
 }
}
export function boulevard({scene,catalog,material,box,signboard,texture,transit}){
 const {roof,length}=transit;
 const dark='#182932',white='#f9f8eb',yellow='#ffb51c',green='#147855';
 const mall=new T.Group(),stop=new T.Group(),route=new T.Group();scene.add(mall,stop,route);
 const ticket=new T.Group();catalog.bilet=ticket;
 ticket.add(new T.Mesh(new RoundedBoxGeometry(.94,.56,.096,2,.04),material(yellow)));
 for(const side of [-1,1]){
   signboard(ticket,'01',0,side*.057,.54,.365,dark,'#ffdd63');
   if(side<0)ticket.children.at(-1).rotation.y=Math.PI;
   for(let i=-2;i<3;i++)box(ticket,side*.32,i*.099,0,.021,.062,.102,dark);
 }
 // Blue glass, travertine bands and a cantilevered entrance canopy.
 box(mall,0,4.4,0,19,8.8,4,'#c9ac88');
 const windowMap=texture((g,w)=>{
   const sky=g.createLinearGradient(0,0,w*.3,w);
   sky.addColorStop(0,'#254266');sky.addColorStop(.44,'#5699bc');sky.addColorStop(.76,'#aad4d7');sky.addColorStop(1,'#31546b');
   g.fillStyle=sky;g.fillRect(0,0,w,w);g.fillStyle='#f7edda34';
   for(const x of [38,66,300]){g.beginPath();g.moveTo(x,0);g.lineTo(x+17,0);g.lineTo(x+230,w);g.lineTo(x+190,w);g.fill()}
   g.fillStyle='#183446';for(let i=0;i<12;i++){g.fillRect(i*w/12,0,3,w);g.fillRect(0,i*w/6,w,4)}
 });
 const windows=new T.Mesh(new T.PlaneGeometry(13,7.5),new T.MeshBasicMaterial({map:windowMap}));
 windows.position.set(0,4.1,2.055);mall.add(windows);
 for(const side of [-1,1]){
   box(mall,side*7.6,4.6,2.03,2.5,9.2,.5,'#e2c4a1');
   for(let j=0;j<8;j++)box(mall,side*7.6,.55+j*1.1,2.3,2.48,.035,.03,'#ae8f70');
 }
 box(mall,0,3.25,2.7,13.5,.29,2.2,'#fff2d4');
 box(mall,0,3.07,3.72,13.3,.12,.16,'#ff9931');
 for(let j=-2;j<=2;j++)box(mall,j*2.8,1.53,3.47,.15,3.06,.15,'#dedacc');
 signboard(mall,'OPTIMUM',7.98,2.34,10,1.85,'#ec570e','#fff3dc');
 signboard(mall,'P   Kapalı Otopark  →',2.04,2.39,4.8,.77,'#ffffff','#204966');
 batch(mall);
 for(const x of [-1.15,1.15])box(stop,x,1.35,0,.1,2.7,.12,dark);
 box(stop,0,2.68,0,2.7,.21,1.1,green);
 box(stop,0,.54,0,2.45,.114,.58,'#eba452');
 signboard(stop,'DURAK',2.27,.09,2.3,.62,'#fff9df',green);
 signboard(stop,'7/C   8/A   8/B',1.66,.092,2.3,.52,dark,white);
 const create=fleet(transit);
 const {model:parked,options:parkedSigns}=create();scene.add(parked);
 const trees=[];
 const palm=new T.Group();
 const trunk=new T.Mesh(new T.CylinderGeometry(.102,.19,4.7,9),material('#84553b'));trunk.position.y=2.35;palm.add(trunk);
 for(let j=0;j<10;j++){
   const blade=new T.Mesh(new T.SphereGeometry(1,8,5),material(j%2?'#4d853d':'#357043'));
   const a=j*2.4;blade.scale.set(.34,.108,1.39);
   blade.rotation.order='YXZ';blade.rotation.y=a;blade.rotation.x=j%2?.39:-.19;
   blade.position.set(1.07*Math.sin(a),j%2?4.28:4.82,1.07*Math.cos(a));palm.add(blade);
 }
 box(palm,0,.24,0,1.68,.48,1.68,'#dfc9a2');
 box(palm,0,.52,0,1.51,.15,1.51,'#648345');batch(palm);
 for(let j=0;j<10;j++){const tree=palm.clone(true);trees.push(tree);scene.add(tree)}
 const {model:van,options:cards}=create(true);
 const h=transit.miniRoof,L=transit.miniLength;
 signboard(van,'↑',h+.009,1.67,1.18,.86,'#123736','#ffcf3a');
 van.children.at(-1).rotation.x=-Math.PI/2;
 // The sliding passenger door stays within the dolmuş footprint.
 const door=new T.Group();van.add(door);
 box(door,0,0,0,.042,1.13,.757,'#f3f4f5');
 box(door,-.026,.235,0,.018,.575,.675,'#20364a');
 box(door,-.032,-.136,0,.015,.045,.75,'#ff612a');
 box(door,-.032,-.181,0,.015,.023,.75,'#2983db');
 box(door,-.038,-.056,.26,.026,.035,.115,'#222a33');
 route.add(van);
 const vehicles=[];
 function vehicle(){
   const bus=create();route.add(bus.model);vehicles.push(bus);
 }
 vehicle();
 for(const [parent,len] of [[vehicles[0].model,length],[van,L],[parked,length]]){
   const shade=new T.Mesh(new T.PlaneGeometry(1.93,len+.48),new T.MeshBasicMaterial({color:'#402611',transparent:true,opacity:.24,depthWrite:false}));
   shade.rotation.x=-Math.PI/2;shade.position.y=.034;parent.add(shade);
 }
 let historical=null;

 function buildHistorical(){
   // Reconstruct the original layout only when playing an archived v2 link.
   const {ramp:runUp,span,link}=window.legacyTransit;
   historical=new T.Group();route.add(historical);vehicle();
 box(historical,0,roof-.058,-span/2,1.695,.116,link+.22,yellow);
 const path=texture((g,w)=>{
   g.fillStyle='#314352';g.fillRect(0,0,w,w);
   g.fillStyle='#ffd345';g.fillRect(0,0,32,w);g.fillRect(w-32,0,32,w);
   for(let i=0;i<5;i++){
     const y=i*100;g.beginPath();g.moveTo(80,y+54);g.lineTo(256,y+10);g.lineTo(432,y+54);
     g.lineWidth=23;g.strokeStyle='#ffdb43';g.stroke();
   }
 });
 for(const side of [-1,1]){
   const ramp=new T.Mesh(new T.PlaneGeometry(1.68,Math.hypot(runUp,roof)),new T.MeshStandardMaterial({map:path,side:T.DoubleSide}));
   ramp.position.set(0,roof/2+.01,side===1?-runUp/2:-span+runUp/2);
   ramp.rotation.x=-Math.PI/2+side*Math.atan2(roof,runUp);
   historical.add(ramp);
 }
 }
 return (s,place,zone)=>{
   const local=s.dist%320,b=s.run.bus;
   mall.visible=zone===7&&local<145;
   if(mall.visible){mall.rotation.y=-.97;place(mall,112-local,12.25)}
   trees.forEach((tree,i)=>{
     const d=23+i*23-local;
     tree.visible=zone===7&&i!==2&&d>-12&&d<94;
     if(tree.visible){tree.rotation.y=0;place(tree,d,i===2||i===3||i===4?-7.8:i%2?5.7:-7.2)}
   });
   const side=b?.side??b?.lane;
   parked.visible=!!b&&zone===7&&s.dist<b.at+17;
   if(parked.visible){
     parked.rotation.y=side*.37;place(parked,b.at+7-s.dist,-side*7.15);
     const unused=b.numbers[1];
     for(const id in parkedSigns)parkedSigns[id].visible=id===unused;
   }
   route.visible=!!b&&s.dist<b.at+56&&s.dist>=b.at-85;
   stop.visible=route.visible&&s.dist<b.at+3;
   if(!route.visible)return;
   stop.rotation.y=side*.56;place(stop,b.at-11-s.dist,-side*4.83);
   if(b.legacy&&!historical)buildHistorical();
   if(historical)historical.visible=!!b.legacy;
   const lateral=b.lane*1.75;
   route.rotation.y=0;place(route,b.at-s.dist,lateral);
   van.visible=!b.legacy;
   if(van.visible){
     const gap=b.at+b.offset-s.dist;
     const open=b.name==='Cemalpaşa'?T.MathUtils.smoothstep(28-gap,0,14):0;
     door.position.set(-.845,.845,L/2-1.59-open*.79);
     van.position.set(b.miniLane*1.75-lateral,0,-b.offset-L/2);
     for(const id in cards)cards[id].visible=id===b.name;
   }
   vehicles.forEach(({model,options},i)=>{
     model.visible=i===0||!!b.legacy;
     model.position.z=-length/2-(b.legacy?window.legacyTransit.ramp+i*(length+window.legacyTransit.link):0);
     for(const name in options)options[name].visible=b.numbers[i]===name;
   });
 };
}
