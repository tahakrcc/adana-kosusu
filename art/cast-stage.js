import {styleBonus} from './festival.js';
import {makeOpening} from './acting.js';
import {wearSignature} from './wardrobe.js';
import * as T from 'three';

export function makeCastStage({actors, box, material, signboard, texture, shadow, dress}){
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(34,1,.08,34);
 scene.background=new T.Color('#d4bd9d');scene.fog=new T.FogExp2('#d4bd9d',.024);
 scene.add(new T.HemisphereLight(0xfff4df,0xc2ae97,1.9));
 const sun=new T.DirectionalLight(0xffe5c3,2.1);sun.position.set(-3,6,4);scene.add(sun);
 const stages=actors.map(()=>{const group=new T.Group();scene.add(group);return group});
 const cast=actors.map(({r},i)=>{
   const model=r.clone(true);stages[i].add(model);
   const limbs=[-1,1].map(side=>['arm','elbow','leg','knee','foot'].map(j=>model.getObjectByName(j+side+'_'+i)));
   return {model,torso:model.getObjectByName('upperBody'),limbs};
 });
 function surface(group,x,y,z,w,h,d,base){
   const mesh=box(group,x,y,z,w,h,d,base);
   const map=texture((g,s)=>{
     g.fillStyle='#fff';g.fillRect(0,0,s,s);
     for(let j=0;j<4000;j++){g.fillStyle=j%5?'#69593f14':'#98866335';g.fillRect((j*131.7)%s,(j*j*13.37)%s,1+j%4,1+j%2)}
   },256);
   map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(Math.max(1,w/1.4),Math.max(1,h/1.4));
   mesh.material=mesh.material.clone();mesh.material.map=map;
   return mesh;
 }
 function cylinder(parent,x,y,z,top,bottom,h,color){
   const obj=new T.Mesh(new T.CylinderGeometry(top,bottom,h,24),material(color));obj.position.set(x,y,z);parent.add(obj);return obj;
 }
 function shadowAt(group,x,z,w,d){
   const m=shadow.clone();m.position.set(x,.012,z);m.scale.set(w/1.65,d/1.18,1);group.add(m);
 }
 const [street,windowSet,cafe,stage]=stages;
 for(const [i,group] of stages.entries()){
   surface(group,0,-.08,0,24,.16,18,['#b9a590','#ad9b88','#998470','#ba9a85','#a48b6d'][i]);
 }
 // Street stoop, old paint and a tiled skirting along the wall.
 surface(street,0,2,-1.08,12,4,.20,'#dfa981');
 box(street,0,.28,-.94,12,.55,.11,'#739389');
 box(street,0,.58,-.94,12,.055,.12,'#eee1bb');
 for(let i=-6;i<=6;i++)box(street,i*.68,.27,-.875,.012,.51,.012,'#637e74');
 box(street,-1.45,1.02,-.93,.64,2.02,.14,'#41675d');
 for(const x of [-1.64,-1.25])box(street,x,1.14,-.846,.14,1.28,.025,'#50786c');
 signboard(street,'01',1.57,-.925,.32,.23,'#f7e4b2','#386c70');
 shadowAt(street,0,.18,1.22,1.10);

 // Open apartment window: the sill masks the lower torso, with the runner
 // physically between the exterior facade and the dark room behind her.
 surface(windowSet,0,.45,.25,12,.90,.20,'#dba680');
 for(const x of [-3.48,3.48])surface(windowSet,x,2.1,.25,5.15,2.4,.20,'#dba680');
 surface(windowSet,0,3.45,.25,12,2,.20,'#dba680');
 box(windowSet,0,1.68,-.85,2.20,2.0,.10,'#49483f');
 for(const x of [-.93,.93]){
   box(windowSet,x,1.65,.29,.09,1.58,.22,'#37685e');
   for(let j=0;j<5;j++)box(windowSet,x*.85+Math.sign(x)*j*.034,1.7,-.33,.06,1.6,.07,j%2?'#d7c8ae':'#f1dfbf');
 }
 box(windowSet,0,2.45,.29,1.95,.11,.22,'#37685e');
 box(windowSet,0,.94,.33,2.15,.12,.47,'#f0d8ac');
 for(const x of [-.77,.76]){
   cylinder(windowSet,x,1.10,.33,.10,.075,.21,'#ac593c');
   for(let j=0;j<5;j++){
     const a=j*1.35;const stem=box(windowSet,x+.05*Math.sin(a),1.26,.33+.045*Math.cos(a),.045,.18,.052,'#567647');stem.rotation.z=.34*Math.sin(a);
     const flower=new T.Mesh(new T.IcosahedronGeometry(.047,1),material('#b55159'));flower.position.copy(stem.position);flower.position.y+=.10;windowSet.add(flower);
   }
 }

 surface(cafe,0,2,-1.23,12,4,.16,'#d5be92');
 box(cafe,0,.6,-1.1,12,1.2,.10,'#49776a');
 box(cafe,0,1.22,-1.04,12,.07,.10,'#76533d');
 signboard(cafe,'KIRAATHANE',1.94,-1.08,1.72,.35,'#f3ddaf','#30594f');
 box(cafe,0,.50,-.02,.55,.10,.54,'#805339');
 for(const x of [-.22,.22])for(const z of [-.23,.20])box(cafe,x,.24,z,.055,.49,.055,'#614532');
 for(const x of [-.22,.22])box(cafe,x,.86,-.25,.055,.77,.06,'#614532');
 box(cafe,0,1.12,-.25,.50,.18,.06,'#936b45');
 const tableX=.73;
 cylinder(cafe,tableX,.74,.24,.42,.42,.074,'#85573d');cylinder(cafe,tableX,.37,.24,.07,.095,.69,'#584a3d');cylinder(cafe,tableX,.055,.24,.26,.29,.08,'#5b5145');
 cylinder(cafe,.60,.79,.29,.097,.084,.018,'#e7d9b8');
 const tea=new T.Mesh(new T.LatheGeometry([[.045,0],[.05,.03],[.036,.085],[.063,.16],[.060,.168]].map(([x,y])=>new T.Vector2(x,y)),24),material('#9a3420'));
 tea.position.set(.60,.80,.29);cafe.add(tea);
 const teaTop=cylinder(cafe,.60,.964,.29,.060,.058,.009,'#602515');
 for(let i=0;i<3;i++)box(cafe,.86+i*.05,.81,.14,.047,.07,.019,'#efe2be').rotation.x=-.22;
 shadowAt(cafe,.24,.14,1.68,1.22);

 surface(stage,0,2,-1.22,12,4,.18,'#639087');
 for(let i=-5;i<=5;i++){
   box(stage,i*.42,1.45,-1.08,.025,3,.035,'#547f76');
 }
 box(stage,0,.28,-1.04,12,.55,.10,'#d29a80');
 shadowAt(stage,0,0,1.26,.86);

 const act=makeOpening({stages,cast,tea,teaTop,box,material,signboard,cylinder,surface,shadowAt});
 const sole=new T.Vector3(),bubblePos=new T.Vector3(),line=document.querySelector('#castLine');
 return function render(renderer,s,panel,stacked){
   const intro=s.intro,u=intro?intro.t/.72:0;
   const i=s.preview,t=intro?u*2.8:s.time,beat=Math.sin(t*2.5);
   stages.forEach((stage,j)=>stage.visible=i===j);
   const {model,torso,limbs}=cast[s.preview];
   model.visible=true;
   styleBonus(model,s.legend);wearSignature(model,s.legend?'':s.equipped);
   dress(model,s.jersey||'');
   model.position.set(0,0,0);
   model.rotation.y=[-.20,.30+.055*beat,-.24,.10*Math.sin(t*3),.07*beat][i];
   torso.rotation.set([.27,.14,.09,.05*Math.cos(t*5),.12][i],[.04,.14+.04*beat,.025,.08*beat,.09*beat][i],i===3?.07*beat:0);
   for(const [j,[arm,elbow,hip,knee,foot]] of limbs.entries()){
     for(const node of [arm,elbow,hip,knee,foot])node.rotation.set(0,0,0);
     const side=j?1:-1;
     if(i===0){
       hip.rotation.set(-1.88,0,.28*side);knee.rotation.x=2.48;foot.rotation.x=-.60;
       arm.rotation.set(-.58,0,-.18*side);elbow.rotation.set(-.63,0,-.34*side);
     }else if(i===1){
       arm.rotation.set(j?-.48:-.52,0,j?.49+.08*beat:-.14);elbow.rotation.x=j?-1.25-.16*beat:-.86;
     }else if(i===2){
       hip.rotation.set(-1.49,0,.13*side);knee.rotation.x=1.53;foot.rotation.x=-.04;
       arm.rotation.set(j?-.56:-.36,0,.15*side);elbow.rotation.x=j?-1.06:-.75;
     }else{
       arm.rotation.set(-.44-.14*beat,0,side*(.65+.18*beat));elbow.rotation.x=-1.52+.17*beat*side;
     }
   }
   const champion=i===0&&s.legend==='efe';
   if(champion){
     const wave=intro?Math.sin(Math.PI*Math.min(1,u*1.2)):0;
     model.rotation.y=-.29+.13*beat+(intro?T.MathUtils.smoothstep(u,.44,.96)*Math.PI*2:0);
     torso.rotation.set(.025+.014*beat,.03*beat,0);
     for(const [j,[arm,elbow,hip,knee,foot]] of limbs.entries()){
       const side=j?1:-1;
       hip.rotation.set(0,0,side*.025);knee.rotation.x=foot.rotation.x=0;
       arm.rotation.set(-.07,0,j?wave*.9:.03);
       elbow.rotation.set(j?-.24-1.88*wave:-.1,0,j?-.09-.4*wave:0);
     }
   }
   const aim=act(i,u,!!intro);
   let floor=Infinity;
   for(const [,,,,foot] of limbs){foot.localToWorld(sole.set(0,-.143,.06));floor=Math.min(floor,sole.y)}
   model.position.y=-floor;
   if(i===2)act.seatTea(intro?u:1);
   // Center the tableau in the screen area left clear by the character list.
   const w=s.w,h=s.h,rect=panel.getBoundingClientRect(),vx=stacked||intro?0:Math.min(w*.52,rect.right+12);
   const vh=stacked&&!intro?Math.max(80,rect.top):h,vw=w-vx;
   const open=T.MathUtils.smoothstep(u,.22,.89);
   const cy=champion?1.04:[.72,1.58,.96,1.12,1.21][i]+(intro?[.52,-.32,.27,.1,.06][i]*open-.045:0);
   const framedHeight=champion?2.52:intro?2.61+open*.67:[1.78,1.78,2.28,2.65,2.73][i];
   const halfTan=Math.tan(camera.fov*Math.PI/360);
   const distance=.38+Math.max(framedHeight*h/vh,(intro?2.02+.33*open:2.45)*h/vw)/(2*halfTan);
   camera.aspect=w/h;camera.position.set(aim+(intro&&!s.reducedMotion?.38-.74*u:0),cy+.28,distance);camera.lookAt(aim,cy,0);
   camera.setViewOffset(w,h,-vx/2,(h-vh)/2,w,h);
   renderer.render(scene,camera);
   if(line.textContent){
     model.localToWorld(bubblePos.set(.22,[2.06,1.96,2.04,2.14,2.11][i],0));bubblePos.project(camera);
     const pad=Math.min(w/2,line.offsetWidth/2+6);
     line.style.left=Math.max(pad,Math.min(w-pad,(1+bubblePos.x)*w/2))+'px';
     line.style.top=Math.max(line.offsetHeight+8,(1-bubblePos.y)*h/2)+'px';
   }
 };
}
