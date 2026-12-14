import {bindChampion} from './champion.js';
import {festival,styleBonus,valley} from './festival.js';
import {fruitModels,citrusEffects,grove} from './citrus.js';
import {city,stones,streetBends,tour,riverTexture} from './seyhan.js';
import {makeNeighbors} from './neighborhood.js';
import {motion} from './motion.js';
import {fittingStudio} from './studio.js';
import {addWardrobe,wearSignature,tailor} from './wardrobe.js';
import {boulevard} from './boulevard.js';
import {shopFronts} from './shops.js';
import {makePickupEffects} from './pickup-effects.js';
import {avenues} from './avenues.js';
import {sahin} from './sahin.js';
import {buildStreet} from './street-scene.js';
import * as T from 'three';
import {makeCastStage} from './cast-stage.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

function roadCenter(distance,bends){
 let center=bends[0]?.from??0;
 for(const bend of bends){
   if(distance<=bend.start)break;
   const u=T.MathUtils.clamp((distance-bend.start)/(bend.end-bend.start),0,1);
   center=bend.from+bend.offset*u*u*(3-2*u);
   if(distance<bend.end)break;
 }
 return center;
}
function roadHeading(distance,bends){
 return -Math.atan(roadCenter(distance+.5,bends)-roadCenter(distance-.5,bends));
}

import {showcase} from './sofra/view.js';
const rewards='adana.glb?v=seyhan23';
async function init() {
 const display=document.createElement('canvas');
 const renderer=new T.WebGLRenderer({canvas:display,alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 const [props,cast,chefFile,championFile]=await Promise.all([loader.loadAsync('assets/'+rewards),loader.loadAsync('assets/mahalle.glb?v=classic02'),loader.loadAsync('assets/usta.glb?v=20b'),loader.loadAsync('assets/efe.glb?v=01')]);
 const library=props.scene;
 for(const model of library.children)model.position.set(0,0,0);
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(47,1,.1,115);
 scene.fog=new T.FogExp2(0xf6cfa6,.017);
 scene.add(new T.HemisphereLight(0xfff4dc,0xbb9679,2.15));
 const key=new T.DirectionalLight(0xffdfad,2.7);key.position.set(-5,8,4);scene.add(key);
 const rim=new T.DirectionalLight(0xffce98,1.65);rim.position.set(4,3,-5);scene.add(rim);
 display.id='world';display.setAttribute('aria-hidden','true');document.querySelector('main').prepend(display);
 const catalog={};for(const id of ['coin','kebap','salgam','sirdan','bici'])catalog[id]=library.getObjectByName(id);
 function material(col){return new T.MeshStandardMaterial({color:col,roughness:.76})}
 const cube=new T.BoxGeometry(),mats=new Map();
 function box(parent,x,y,z,w,h,d,col){if(!mats.has(col))mats.set(col,material(col));const m=new T.Mesh(cube,mats.get(col));m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m}
 function texture(paint,size=512){const c=document.createElement('canvas');c.width=c.height=size;paint(c.getContext('2d'),size);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}

 const paving=texture(stones,1024);
 paving.wrapS=paving.wrapT=T.RepeatWrapping;paving.repeat.set(1,18);paving.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const road=new T.Mesh(new T.PlaneGeometry(6.8,120,1,80),new T.MeshStandardMaterial({map:paving}));road.rotation.x=-Math.PI/2;road.position.z=-50;scene.add(road);
 road.frustumCulled=false;
 const vertices=road.geometry.attributes.position;
 const baseVertices=vertices.array.slice();
 const chase=new T.Group();scene.add(chase);chase.add(cam);
 const fronts=shopFronts(texture),facade=new T.PlaneGeometry(6.8,4);
 const {bridge,homes,tree,put}=city();
 scene.add(bridge);
 const segments=[],markets=[],buildings=[],verges=[];const street=new T.Group();scene.add(street);
 for(let i=0;i<15;i++){let segment=new T.Group();scene.add(segment);segments.push(segment);
   const verge=new T.Group();segment.add(verge);verges.push(verge);
   for(const side of [-1,1]){
     box(verge,side*3.75,-.12,0,.72,.20,8.06,'#aa9776');
     box(verge,side*3.5,.07,0,.21,.14,8.06,'#d4bf9e');
   }
   for(let sign of [-1,1]){
 const id=(i*3+sign+1)%4;
 const exterior=new T.Group();segment.add(exterior);buildings.push(exterior);
 const house=put(exterior,homes[id],sign*(8.9+.41*(i%3)),.02,0,-sign*Math.PI/2);
 house.scale.y=.81+.087*(i%4);
 if((i+sign+1)%3!==1)put(exterior,tree,sign*5.56,.015,2.99);
 let shop=new T.Group();segment.add(shop);markets.push(shop);let side=sign*6.65;box(shop,side,2,0,3.8,4,6.8,['#ce9469','#dcaf7a','#b98268'][i%3]);
 const front=new T.Mesh(facade,fronts[(i+(sign===1?3:0))%fronts.length]);
 front.rotation.y=-sign*Math.PI/2;front.position.set(side-sign*1.91,2,0);shop.add(front);
 box(shop,side,4,0,4.12,.14,7.12,'#ac5135');
 for(let j=-2;j<=2;j++){let m=box(shop,side-sign*2.33,1.80,j*.67,1.2,.12,.67,j%2?'#bf5040':'#f4d496');m.rotation.z=sign*.2}
 }}
 // Use shared road cross-sections for the pavement. Neighbouring strips
 // meet at the same points even where shop segments turn at different angles.
 const pavementGeometry=new T.BufferGeometry();
 const pavementPoints=new T.BufferAttribute(new Float32Array(segments.length*8*3),3);
 pavementPoints.setUsage(T.DynamicDrawUsage);
 pavementGeometry.setAttribute('position',pavementPoints);
 const pavementIndices=[],pavementNormals=[],pavementUV=[];
 for(let n=0;n<segments.length*2;n++){
   const v=n*4;
   pavementIndices.push(v,v+1,v+2,v+2,v+1,v+3);
   for(let j=0;j<4;j++){pavementNormals.push(0,1,0);pavementUV.push(j%2*4,Math.floor(j/2)*2)}
 }
 pavementGeometry.setIndex(pavementIndices);
 pavementGeometry.setAttribute('normal',new T.Float32BufferAttribute(pavementNormals,3));
 pavementGeometry.setAttribute('uv',new T.Float32BufferAttribute(pavementUV,2));
 const sidewalkMap=paving.clone();sidewalkMap.repeat.set(.53,.66);
 const pavement=new T.Mesh(pavementGeometry,new T.MeshStandardMaterial({map:sidewalkMap,color:'#bbab9e'}));
 pavement.frustumCulled=false;scene.add(pavement);
 const tower=new T.Group();scene.add(tower);box(tower,0,4,0,2.4,8,2.4,'#ab6b4d');box(tower,0,8.05,0,2.7,.34,2.7,'#f2c592');box(tower,0,8.8,0,2.1,1.2,2.1,'#c89166');box(tower,0,9.55,0,2.45,.34,2.45,'#85563d');
 const dial=new T.Mesh(new T.CircleGeometry(.46,32),material('#faf0cd'));dial.position.set(0,8.85,1.06);tower.add(dial);box(tower,0,8.99,1.08,.035,.29,.03,'#564437');box(tower,.1,8.85,1.08,.23,.045,.03,'#564437');
 const shadowMap=texture((g,s)=>{let grad=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);grad.addColorStop(0,'#36231ac0');grad.addColorStop(1,'#36231a00');g.fillStyle=grad;g.fillRect(0,0,s,s)},64);
 const shadow=new T.Mesh(new T.PlaneGeometry(1.65,1.18),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.016;scene.add(shadow);
 bindChampion(cast.scene.getObjectByName('genc'),championFile.scene.getObjectByName('efe'));
 const actors=['genc','teyze','dayi','hamam','usta'].map((name,index)=>{
   const r=(index===4?chefFile:cast).scene.getObjectByName(name);scene.add(r);
   if(name==='hamam'){
     for(const side of [-1,1]){
       const points=[[.045,1.924,.028],[.105,2.005,.014],[.178,2.062,-.018],[.245,2.051,-.034],[.294,1.992,-.024]];
       const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(side*x,y,z)));
       r.add(new T.Mesh(new T.TubeGeometry(curve,18,.005,6,false),material('#653d2d')));
     }
   }
   const limbs=[-1,1].map(side=>['arm','leg','knee','foot'].map(joint=>r.getObjectByName(joint+side+'_'+index)));
   const torso=new T.Group();torso.name='upperBody';torso.position.y=.84;r.add(torso);
   for(const child of [...r.children]){
     if(child!==torso&&!limbs.some(([,hip])=>hip===child))torso.attach(child);
   }
   return {r,limbs,torso,elbows:[-1,1].map(side=>r.getObjectByName('elbow'+side+'_'+index))};
 });
 const expression={value:0}, sour={value:0};
 const dress=tailor(actors,expression,sour);
 const horizons=['seyhan','kazancilar','buyuk-saat','buyuk-saat','kazancilar','seyhan','kazancilar','seyhan','seyhan','seyhan','seyhan','seyhan','kazancilar','buyuk-saat','kazancilar','buyuk-saat','seyhan'].map((name,i)=>{
   const layer=document.createElement('div');layer.className='horizon';
   layer.style.backgroundImage='none';
   layer.dataset.src='url("assets/'+name+'.jpg")';
   layer.style.filter=['','','','brightness(.52) hue-rotate(212deg)','saturate(.83)','hue-rotate(-12deg)','saturate(1.4)','saturate(.96)','saturate(1.15) hue-rotate(11deg)','hue-rotate(24deg)','','','','','','',''][i];
   layer.style.backgroundPositionX=['50%','50%','50%','90%','8%','10%','90%','94%','78%','75%','93%','83%','21%','30%','56%','71%','88%'][i];
   display.before(layer);return layer;
 });
 const fogPalette=[0xf6cfa6,0xe8ad87,0xc1a0ae,0x625079,0xf5bf89,0xe9a066,0xffbf8e,0xffd9b6,0xffda93,0xf7ce9a,0xa4bcc8,0x84bacd,0xffcc99,0xeeb890,0xd4bc96,0xf3c197,0xaed7c1].map(c=>new T.Color(c));
 const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
 const coolKey=new T.Color(0x8dbdff),coolRim=new T.Color(0xff447a);
 const cameraTarget=new T.Vector3();
 const crate=new T.Group();box(crate,0,.42,0,1.45,.75,.75,'#774e33');for(let i=0;i<3;i++)box(crate,0,.15+i*.275,.40,1.5,.19,.085,'#ce9150');const brace=box(crate,0,.42,.455,1.5,.11,.06,'#e8b56b');brace.rotation.z=.42;
 const awning=new T.Group();for(let s of [-1,1])box(awning,s*.84,1.02,0,.08,2.04,.08,'#594738');for(let j=0;j<6;j++){box(awning,-.76+j*.3,1.91,0,.31,.14,1.3,j%2?'#eac899':'#ab4239');box(awning,-.76+j*.3,1.68,.6,.31,.38,.08,j%2?'#eac899':'#ab4239')}
 // Painted stall signs face the approaching runner.
 function signboard(parent,text,y,z,width,height,ink,paper){
   const c=document.createElement('canvas');c.width=512;c.height=128;
   const g=c.getContext('2d');g.fillStyle=paper;g.fillRect(0,0,512,128);
   g.strokeStyle=ink;g.lineWidth=5;g.strokeRect(8,8,496,112);
   g.font='900 63px system-ui';g.textAlign='center';g.textBaseline='middle';
   g.fillStyle=ink;g.fillText(text,256,64,470);
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
   const sign=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:tex}));
   sign.position.set(0,y,z);parent.add(sign);
 }
 function rounded(parent,geo,mat,x,y,z,a,b,c){
   const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.scale.set(a,b,c);parent.add(mesh);return mesh;
 }
 const sphere=new T.SphereGeometry(1,12,8),orange=material('#ff9226'),leaf=material('#498349');
 for(let j=0;j<3;j++)for(let i=0;i<5;i++){
   const x=(i-2)*.26+(j%2)*.045,z=(j-1)*.21,y=.83+.045*Math.cos(i+j);
   rounded(crate,sphere,orange,x,y,z,.153,.15,.146);
   if((i+j)%3===0)rounded(crate,sphere,leaf,x+.06,y+.14,z,.08,.019,.034);
 }
 signboard(crate,'ÇUKUROVA',.42,.515,.96,.25,'#185445','#ffe9ad');
 signboard(awning,'KAZANCILAR',1.72,.668,1.47,.29,'#7b3125','#fff0c4');
 const cart=new T.Group();
 box(cart,0,.78,0,1.65,.82,.96,'#733344');
 box(cart,0,1.23,0,1.78,.12,1.06,'#edbd83');
 const tire=material('#403734'),hub=material('#e6b367'),wheel=new T.CylinderGeometry(1,1,1,16);
 for(const x of [-.82,.82])for(const z of [-.33,.33]){
   rounded(cart,wheel,tire,x,.3,z,.29,.13,.29).rotation.z=Math.PI/2;
   rounded(cart,wheel,hub,x*1.075,.3,z,.12,.14,.12).rotation.z=Math.PI/2;
 }
 for(const x of [-.77,.77])box(cart,x,1.87,0,.06,1.25,.06,'#b18859');
 for(let i=0;i<7;i++)box(cart,(i-3)*.26,2.49,0,.265,.14,1.17,i%2?'#f7d5a1':'#a43c52');
 signboard(cart,'ŞALGAM',.84,.49,1.36,.42,'#6e2038','#ffdeae');
 for(const x of [-.47,.02,.48]){
   const bottle=catalog.salgam.clone(true);bottle.scale.setScalar(.94);
   bottle.position.set(x,1.497,.06);cart.add(bottle);
 }
 const milk=library.getObjectByName('muzluSut');
 catalog['muzlu süt']=milk;
 const districtSigns=['SEYHAN','YÜREĞİR','ÇUKUROVA','SARIÇAM'].map(name=>{
   const sign=new T.Group();scene.add(sign);
   box(sign,0,.92,0,.085,1.84,.085,'#647672');
   signboard(sign,name,1.9,.055,2.15,.52,'#faf4db','#24634e');return sign;
 });
 const waterMap=riverTexture();
 // Blend the river into its painted far bank. Applying the road's sand-
 // coloured fog to translucent water used to put a straight beige veil over it.
 const riverSurface=new T.MeshStandardMaterial({map:waterMap,roughness:.68,transparent:true,depthWrite:false,fog:false});
 riverSurface.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
     diffuseColor.a *= 1.0 - smoothstep(15.0, 48.0, vViewPosition.z);
     #include <opaque_fragment>`);
 };
 const water=new T.Mesh(new T.PlaneGeometry(180,160),riverSurface);
 water.rotation.x=-Math.PI/2;water.position.set(0,-2.91,-52);scene.add(water);
 const kiosk=new T.Group();scene.add(kiosk);
 box(kiosk,0,1.15,0,3.3,2.3,2.65,'#e6c397');
 box(kiosk,0,1.39,1.34,2.86,1.04,.09,'#315448');
 box(kiosk,0,.91,1.52,3.15,.14,.52,'#db9b56');
 box(kiosk,0,2.48,0,3.57,.3,2.95,'#ac3c31');
 signboard(kiosk,'KAZIM BÜFE',2.48,1.49,2.98,.57,'#fff2c5','#aa372c');
 signboard(kiosk,'MUZLU SÜT',.58,1.35,1.86,.37,'#386044','#ffe4a4');
 for(const dx of [-.75,-.17,.46]){const cup=milk.clone();cup.position.set(dx,.98+.285*.74,1.556);cup.scale.setScalar(.74);kiosk.add(cup)}
 addWardrobe(actors);

 const drawBoulevard=boulevard({scene,catalog,material,box,signboard,texture,transit:window.adanaTransit});
 const nearby=new Map();
 function remoteRunner(peer){
   const actor=actors[peer.hero].r.clone(true);actor.visible=true;scene.add(actor);dress(actor,peer.jersey||'');
   styleBonus(actor,peer.legend);
   actor.getObjectByName('upperBody').rotation.set(0,0,0);
   wearSignature(actor,'');actor.scale.setScalar(1);
   if(peer.ghost||peer.duel)actor.traverse(part=>{
     if(part.isMesh){const old=part.material;part.material=old.clone();part.material.onBeforeCompile=old.onBeforeCompile;part.material.customProgramCacheKey=old.customProgramCacheKey;part.material.transparent=true;part.material.opacity=.46}
   });
   const labelCanvas=document.createElement('canvas');labelCanvas.width=384;labelCanvas.height=64;
   const g=labelCanvas.getContext('2d');g.fillStyle='#24453e';g.fillRect(0,0,384,64);
   g.font='bold 33px system-ui';g.fillStyle='#ffebbe';g.textAlign='center';g.fillText(peer.name,192,44,360);
   const tex=new T.CanvasTexture(labelCanvas);tex.colorSpace=T.SRGBColorSpace;
   const label=new T.Sprite(new T.SpriteMaterial({map:tex}));label.scale.set(1.65,.32,1);label.position.y=2.48;actor.add(label);
   return {actor,label,faded:peer.ghost||peer.duel,forward:peer.dist,lane:peer.lane,legs:[-1,1].map(side=>actor.getObjectByName('leg'+side+'_'+peer.hero))};
 }
 function parkBench(team,primary,secondary){
   const bench=new T.Group(),iron='#454b47';
   for(const x of [-.62,.62]){
     box(bench,x,.22,0,.085,.44,.64,iron);
     box(bench,x,.58,-.26,.067,.68,.071,iron);
     box(bench,x,.45,0,.115,.07,.71,iron);
   }
   for(let j=0;j<4;j++)box(bench,0,.52,-.21+j*.145,1.82,.075,.125,j%2?secondary:primary);
   for(let j=0;j<2;j++)box(bench,0,.72+j*.15,-.27,1.82,.13,.065,j?primary:secondary);
   signboard(bench,team,.87,-.228,1.02,.12,'#fff6dc',primary);
   return bench;
 }
 catalog.demirBank=parkBench('ADANA DEMİRSPOR','#192f5a','#54ace0');
 catalog.adanaBank=parkBench('ADANASPOR','#d96526','#f8f1dd');
 Object.assign(catalog,{kasa:crate,tente:awning,araba:cart,'şalgam':catalog.salgam,'şırdan':catalog.sirdan});
 chase.add(shadow,...actors.map(actor=>actor.r));
 const fruit=fruitModels();
 Object.assign(catalog,fruit);
 const drawCitrus=citrusEffects(chase,fruit);
 const farms=grove({segments,tree,put,signboard,crate});
 const drawEffects=makePickupEffects(chase);
 const drawStreet=buildStreet({scene,chase,actors,shadow,material,signboard,box,texture,catalog});
 const balloon=document.querySelector("#quip"),head=new T.Vector3();
 const treats={limon:[1,.56],portakal:[1.08,.76],mandalina:[1,.81],'muzlu süt':[1.82,.39],kebap:[1.48,.36],'şalgam':[1.79,.32],'şırdan':[1.74,.42],bici:[1.78,.55],coin:[1,.67]};
 const pools=new Map();let width=0,height=0;
 const coinMeshes=new WeakMap(),pickupPoint=new T.Vector3(),hud=document.querySelector('#money');
 window.flyCoin=o=>{
   const source=coinMeshes.get(o);if(!source)return;
   source.getWorldPosition(pickupPoint).project(cam);
   const viewport=display.getBoundingClientRect(),target=hud.getBoundingClientRect();
   const x=(pickupPoint.x+1)*viewport.width/2,y=(1-pickupPoint.y)*viewport.height/2;
   const dx=target.left-viewport.left+19-x,dy=target.top-viewport.top+target.height/2-y;
   const coin=document.createElement('i');coin.className='flyingCoin';coin.setAttribute('aria-hidden','true');
   coin.style.left=(x-12)+'px';coin.style.top=(y-12)+'px';display.parentElement.append(coin);
   const flight=coin.animate([{transform:'translate(0,0) scale(1)'},{transform:'translate('+dx*.36+'px,'+(dy*.68-20)+'px) scale(1.16)',offset:.48},{transform:'translate('+dx+'px,'+dy+'px) scale(.55)'}],{duration:480,easing:'ease-in'});
   flight.onfinish=()=>{coin.remove();hud.animate([{transform:'scale(1.08)'},{transform:'scale(1)'}],{duration:135})};flight.oncancel=()=>coin.remove();
 };
 const cityLife=festival({actors,scene,chase,segments,catalog,material,box,signboard,dress});
 const studio=fittingStudio({actors,dress,shadow});
 const darkFog=new T.Color('#342e59');
 const drizzle=new T.InstancedMesh(new T.BoxGeometry(.012,.38,.012),new T.MeshBasicMaterial({color:0xc1ddff,transparent:true,opacity:.51,depthWrite:false}),164);
 drizzle.frustumCulled=false;chase.add(drizzle);
 const drop=new T.Object3D();
 const shimmer={value:0},phase={value:0};
 road.material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{shimmer,phase});
   shader.fragmentShader='uniform float shimmer;uniform float phase;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 uvHeat=vMapUv;
    uvHeat.x+=shimmer*.006*sin(gl_FragCoord.y*.27+phase*8.)*smoothstep(6.,22.,vViewPosition.z);
    diffuseColor*=texture2D(map,uvHeat);`);
 };
 const renderCast=makeCastStage({actors,box,material,signboard,texture,shadow,dress});
 const drawNeighbors=makeNeighbors({scene,actors,box,material,signboard,shadow});
 const drawAvenues=avenues(scene,signboard);
 let driveCar;
 const animate=motion({actors,box,material,catalog});
 const lobbyPanel=document.querySelector('main section');
 const stackedPanel=window.matchMedia('(max-aspect-ratio:6/5), (max-width:799px) and (min-height:481px)');
 function frameLobby(){
   const available=stackedPanel.matches?Math.max(1,lobbyPanel.getBoundingClientRect().top-display.getBoundingClientRect().top):height;
   const titleSpace=lobbyPanel.querySelector('.rack')?0:stackedPanel.matches?Math.min(height*.25,available*.42):0;
   const usableHeight=Math.max(1,Math.min((available-titleSpace)*.95,height*.79));
   const focalPixels=height/(2*Math.tan(T.MathUtils.degToRad(cam.fov/2)));
   const distance=Math.max(3.8,2.22*focalPixels/usableHeight+.25);
   cam.position.set(.045,1.56,distance);cam.lookAt(0,1.0,0);
   cam.projectionMatrix.elements[8]=stackedPanel.matches?.16:-.22;
   // Shift the lens to center the figure in the space above the controls.
   cam.projectionMatrix.elements[9]=(available+titleSpace)/height-1;
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
 }
 window.paintWorld=s=>{
 const ratio=Math.min(devicePixelRatio,s.lowQuality?1:1.6,Math.sqrt((s.lowQuality?1100000:2600000)/(s.w*s.h)));
 if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
 if(width!==s.w||height!==s.h){width=s.w;height=s.h;renderer.setSize(width,height,false);cam.aspect=width/height;cam.updateProjectionMatrix()}
 sour.value=s.run.lemon?smooth(2.7,3.42,s.run.lemon):0;
 expression.value=s.speaking?Math.max(0,Math.sin(s.time*22)+.38*Math.sin(s.time*33)):0;
 if(s.intro&&s.intro.t<.72){renderCast(renderer,{...s,preview:s.id},lobbyPanel,false);return}
 if(!s.intro&&Number.isInteger(s.preview)&&s.preview>=0){
   renderCast(renderer,s,lobbyPanel,stackedPanel.matches);return;
 }
 if(s.fitting){studio(renderer,s,lobbyPanel,stackedPanel.matches);return}
 const menu=s.mode==='menu',t=s.time,index=Math.floor(s.dist/320),district=s.routes[index];
 const zoneAt=d=>s.routes[Math.max(0,Math.floor(d/320))]??district;
 const section=s.dist%320,upcoming=s.routes[index+1],blend=smooth(274,320,section);
 const cycle=menu?0:(s.dist%1520);
 const night=s.run.night=Math.max((district===3?1-blend:0)+(upcoming===3?blend:0),smooth(364,571,cycle)*(1-smooth(917,1135,cycle)));
 const rain=s.run.event?.kind==="rain"?1:smooth(1040,1100,cycle)*(1-smooth(1290,1360,cycle));
 drizzle.visible=rain>.04&&!s.lowQuality&&!s.reducedMotion;
 if(drizzle.visible){
   drizzle.material.opacity=.45*rain;
   for(let i=0;i<drizzle.count;i++){
     drop.position.set(Math.sin(i*14)*7,10-((t*16+i*.83)%10),6-((i*1.755+s.dist*.12)%32));
     drop.rotation.z=.15;drop.updateMatrix();drizzle.setMatrixAt(i,drop.matrix);
   }
   drizzle.instanceMatrix.needsUpdate=true;
 }
 shimmer.value=+(s.run.temp>=50&&s.run.event?.kind==='heat'&&!s.run.cooled&&!s.reducedMotion);
 phase.value=t;
 key.intensity=2.7-2.45*night;rim.intensity=1.65+night;
 key.color.set(0xffdfad).lerp(coolKey,night);
 rim.color.set(0xffce98).lerp(coolRim,night);
 // Paint opaque base first; fade the approaching district over it.
 horizons.forEach((layer,i)=>{
   if((i===district||i===upcoming&&section>195)&&layer.dataset.src){
     layer.style.backgroundImage=i===10?'url("'+valley()+'")':layer.dataset.src;delete layer.dataset.src;
   }
   if(i===district||i===upcoming){
     layer.dataset.base??=layer.style.filter;
     layer.style.filter=layer.dataset.base+' brightness('+(1-.62*night-.24*rain).toFixed(2)+') saturate('+(1-.49*night).toFixed(2)+')';
   }
   layer.style.zIndex=i===upcoming?'-1':'-2';
   layer.style.opacity=i===district?'1':i===upcoming?String(blend):'0';
 });
 scene.fog.density=.017-.004*((district===0?1-blend:0)+(upcoming===0?blend:0))-.006*((district===7?1-blend:0)+(upcoming===7?blend:0));
 scene.fog.color.copy(fogPalette[district]).lerp(fogPalette[upcoming]||fogPalette[district],blend).lerp(darkFog,night*.87);
 scene.fog.density+=.009*rain+(district===10?.009:0);
 // V decreases toward the camera. Advance the texture phase to keep each stone beside its lamp.
 const metersPerRepeat=road.geometry.parameters.height/paving.repeat.y;
 paving.offset.y=(s.dist%metersPerRepeat)/metersPerRepeat;
 const bends=streetBends(s.bends,zoneAt);
 const origin=roadCenter(s.dist,bends);
 chase.rotation.y=roadHeading(s.dist,bends);
 // Plane-local Y points forward after the ground rotation.
 for(let i=0;i<vertices.count;i+=2){
   const forward=baseVertices[i*3+1]-road.position.z;
   const distance=s.dist+forward;
   const center=roadCenter(distance,bends)-origin,heading=roadHeading(distance,bends);
   for(let j=i;j<i+2;j++){
     const lateral=baseVertices[j*3];
     vertices.setXY(j,center+lateral*Math.cos(heading),baseVertices[j*3+1]+lateral*Math.sin(heading));
   }
 }
 vertices.needsUpdate=true;
 function placeOnRoad(obj,forward,lateral){
   const at=s.dist+forward,heading=roadHeading(at,bends);
   obj.position.x=roadCenter(at,bends)-origin+lateral*Math.cos(heading);
   obj.position.z=-forward-lateral*Math.sin(heading);
   obj.rotation.y+=heading;
 }
 const bridgeBase=district===0?s.dist-section:s.dist-section+320;
 bridge.visible=(district===0&&section<243)||(district!==0&&upcoming===0&&section>292);
 if(bridge.visible)bridge.position.set(roadCenter(bridgeBase+154,bends)-origin,0,s.dist-bridgeBase-154);
 let pavementCount=0;
 segments.forEach((segment,i)=>{
   segment.position.z=14-((i*8-s.dist)%(segments.length*8)+segments.length*8)%(segments.length*8);
   segment.rotation.y=0;placeOnRoad(segment,-segment.position.z,0);
   segment.scale.z=1/Math.cos(segment.rotation.y);
   const alongRoad=Math.max(0,s.dist-segment.position.z);
   const zone=zoneAt(alongRoad+.001);
   farms[i].visible=zone===8;
   cityLife.pieces[i].c.visible=zone===9;
   cityLife.pieces[i].v.visible=zone===10;
   const hasShops=![0,5,7,8,9,10].includes(zone) && !(s.run.bus&&Math.abs(alongRoad-s.run.bus.at+11)<9);
   const onBridge=zone===10||zone===0&&alongRoad%320>=86&&alongRoad%320<222;
   if(!onBridge){
     const forward=-segment.position.z;
     for(const side of [-1,1]){
       for(const edge of [forward-4,forward+4]){
         const heading=roadHeading(s.dist+edge,bends);
         const center=roadCenter(s.dist+edge,bends)-origin;
         const station=Math.max(0,s.dist+edge)%320;
         const town=![0,5].includes(zoneAt(s.dist+edge))?1:0;
         const kioskApron=side<0?1-smooth(4,13,Math.abs(station-68)):0;
         const outer=zoneAt(s.dist+edge)===7?24:zoneAt(s.dist+edge)===0?16:5.3+8.5*Math.max(town,kioskApron, s.run.bus&&Math.abs(s.dist+edge-s.run.bus.at+11)<22?1:0);
         for(const lateral of (side<0?[-outer,-3.36]:[3.36,outer])){
           pavementPoints.setXYZ(pavementCount++,center+lateral*Math.cos(heading),.025,-edge-lateral*Math.sin(heading));
         }
       }
     }
   }
   verges[i].visible=!onBridge;
   const shopsHere=hasShops&&i%3!==1;
   const openPlaza=s.champion&&!s.run.bus&&Math.abs(alongRoad%320-74)<8.25;
   const stallSpace=night>.05&&Math.abs(alongRoad%320-234)<8.25;
   markets[2*i].visible=shopsHere&&!stallSpace&&Math.abs(alongRoad%320-68)>6;
   markets[2*i+1].visible=!(Math.abs(alongRoad%320-157)<14&&[2,3,5,11,12,13,14,15,16].includes(zone))&&shopsHere&&!openPlaza;
   const local=alongRoad%320;
   for(const side of [-1,1]){
     const clear=!(side<0&&(Math.abs(local-68)<10||(zone===2&&Math.abs(local-160)<9)));
     const residential=zone===0&&!onBridge&&Math.abs(local-86)>6&&Math.abs(local-222)>6;
     buildings[2*i+(side>0?1:0)].visible=clear&&!(side>0?openPlaza:stallSpace)&&((residential&&(i+side+1)%4!==1)||
       (hasShops&&!shopsHere&&[1,2,4,6].includes(zone)));
   }
 });
 pavementGeometry.setDrawRange(0,pavementCount/4*6);
 pavementPoints.needsUpdate=true;
 const crossing=district===0?section:0;
 water.material.opacity=smooth(10,62,crossing)*(1-smooth(222,245,crossing));water.visible=water.material.opacity>.001;
 waterMap.offset.y=-s.dist/16+t*.008;waterMap.offset.x=t*.018;
 districtSigns.forEach((sign,i)=>{
   const forward=(i*240+34)-(s.dist%960);
   const ahead=forward < -14 ? forward+960 : forward;
   sign.visible=ahead>-14&&ahead<94;sign.rotation.y=i%2?-.14:.14;
   if(sign.visible)placeOnRoad(sign,ahead,i%2?4.35:-4.35);
 });
 const kioskAhead=68-s.dist%320;
 kiosk.visible=district<8&&district!==7&&!s.run.bus&&kioskAhead>-14&&kioskAhead<100;kiosk.rotation.y=.18;
 placeOnRoad(kiosk,kioskAhead,-6.18);
 drawStreet(s,placeOnRoad,district,stackedPanel.matches);
 drawNeighbors(s,placeOnRoad,district,kiosk);
 drawBoulevard(s,placeOnRoad,district);
 const live=s.mode==='run'?s.peers:[];
 for(const [id,other] of nearby)if(!live.some(p=>p.id===id)){
   if(other.faded)other.actor.traverse(o=>{if(o.isMesh)o.material.dispose()});
   scene.remove(other.actor);other.label.material.map.dispose();other.label.material.dispose();nearby.delete(id);
 }
 for(const peer of live){
   let other=nearby.get(peer.id);
   if(!other){other=remoteRunner(peer);nearby.set(peer.id,other)}
   dress(other.actor,peer.jersey||'');
   other.forward=T.MathUtils.lerp(other.forward,peer.dist,peer.duel?.42:.10);other.lane=T.MathUtils.lerp(other.lane,peer.lane,.14);
   other.actor.rotation.set(0,Math.PI,0);other.actor.position.y=(peer.height||0)+.05*Math.abs(Math.sin(t*13))+Math.sin(Math.PI*(peer.jump||0)/.78)*1.72;
   other.actor.getObjectByName('upperBody').rotation.x=peer.slide?1.15:0;
   placeOnRoad(other.actor,other.forward-s.dist,other.lane*1.75);
   other.legs.forEach((leg,j)=>leg.rotation.x=Math.sin(t*13)*(j?.6:-.6));
 }
 const towerZ=section-160;tower.visible=district===2&&towerZ>-110&&towerZ<16;tower.rotation.y=0;placeOnRoad(tower,-towerZ,-7.8);
 for(const pool of pools.values()){pool.used=0}
 for(const o of s.items){
   if(o.z>(s.lowQuality?60:76)||o.z< -9)continue;
   let pool=pools.get(o.k);
   if(!pool){
     const bounds=new T.Box3().setFromObject(catalog[o.k],true);
     pool={used:0,meshes:[],bottom:bounds.min.y,size:bounds.getSize(new T.Vector3())};
     pools.set(o.k,pool);
   }
   const slot=pool.used++;
   const treat=treats[o.k],scale=treat?treat[0]:o.obstacle?1:1.65;
   let entry=pool.meshes[slot];
   if(!entry){
     const root=new T.Group(),model=catalog[o.k].clone(true),contact=shadow.clone();
     model.scale.setScalar(scale);
     contact.position.set(0,.012,0);
     contact.scale.set(Math.max(.45,pool.size.x*scale)*1.2/1.65,Math.max(.38,pool.size.z*scale)*1.35/1.18,1);
     root.add(model,contact);scene.add(root);
     entry={root,model,contact};pool.meshes.push(entry);
   }
   const {root,model,contact}=entry;
   root.visible=!menu;root.rotation.set(0,0,0);root.position.y=o.deck||0;
   const pull=o.attracted?1-smooth(0,7,o.z):0;
   let lateral=T.MathUtils.lerp(o.l,s.x,pull)*1.75;
   if(o.k==='slipper')lateral=T.MathUtils.lerp(lateral,(s.run.event?.side||1)*2.95,smooth(10,37,o.z));
   if(o.k==='dayi')lateral=o.l*(1.75+1.28*smooth(14,34,o.z));
   if(o.k==='karpuz')lateral=T.MathUtils.lerp(lateral,s.run.event?.side*2.23||lateral,smooth(9,37,o.z));
   if(o.k==='külah')lateral*=smooth(11,20,o.z)*-1+1;
   placeOnRoad(root,o.z,lateral);
   model.position.y=-pool.bottom*scale+(o.high?1.25:0)+Math.sin(Math.PI*pull)*.55+pull*.34;
   if(o.k==='karpuz'){
     model.rotation.x=t*10;
     model.position.y+=smooth(24,37,o.z)*.66+.16*Math.abs(Math.sin(o.z*.49));
   }
   if(o.k==='dayi'){
     const sitting=smooth(34,46,o.z);
     model.position.y-=.31*sitting;
     for(const d of [-1,1]){
       model.getObjectByName('leg'+d+'_2').rotation.x=-1.49*sitting+.53*Math.sin(t*11)*d*(1-sitting);
       model.getObjectByName('knee'+d+'_2').rotation.x=1.45*sitting;
       model.getObjectByName('arm'+d+'_2').rotation.z=d*(1-sitting)*1.31;
     }
   }
   if(o.k==='halay'){
     model.position.y+=.16*Math.abs(Math.sin(t*7));
     model.position.x=.096*Math.sin(t*7);
   }
   if(o.obstacle&&o.scatter===undefined&&s.run.frozen&&['kasa','karpuz','demirBank','adanaBank'].includes(o.k)){
     model.rotation.z=.043*Math.sin(t*30);
   }else model.rotation.z=0;
   if(treat){
     const coin=o.k==='coin';
     model.rotation.y=s.reducedMotion?0:treat[1]*Math.sin(coin?t*2.1+o.z*.105:t*1.7+o.l);
     if(o.k==='kebap'){
       // The skewer rests on the end of its handle, left of the meat.
       contact.position.x=-.33*scale*Math.cos(model.rotation.y);
       contact.position.z=.33*scale*Math.sin(model.rotation.y);
     }
   }else model.rotation.y=o.obstacle?0:o.k==='bilet'?.38*Math.sin(t*3):t*.85;
   if(o.k==='slipper'){
     model.position.y+=.24+1.35*smooth(0,30,o.z);model.rotation.x=s.reducedMotion?0:o.z*.43
   }
   if(o.k==='rain')model.rotation.y=0;
   contact.visible=o.k!=='rain'&&!o.sky&&o.scatter===undefined;
   if(o.scatter!==undefined){
     const a=o.scatter;
     root.position.x+=(o.l<0?-1:1)*11*a;
     root.position.y=Math.max(0,7*a-5*a*a);root.rotation.z=a*4;
   }
   if(o.k==='coin')coinMeshes.set(o,model);
 }
 pools.forEach(p=>p.meshes.slice(p.used).forEach(entry=>entry.root.visible=false));
 const lift=s.run.deck+s.run.air+Math.sin(Math.PI*s.jump/.78)*1.72;
 const crouch=smooth(0,.18,.8-s.slide)*smooth(0,.24,s.slide);
 animate(s,menu,lift,crouch);
 const actor=actors[s.id].r;styleBonus(actor,s.legend);wearSignature(actor,s.legend?'':s.equipped);dress(actor,s.jersey||'',s.run.guest);
 drawCitrus(s,lift);
 drawEffects(s,lift,crouch);shadow.visible=true;shadow.position.x=s.x*1.75;shadow.position.z=actor.position.z-.4*smooth(.44,1.36,s.fall);shadow.position.y=.024+(s.run.boarded?(s.run.overBus?.k==='otobüs'?s.transit.roof:s.run.bus?.legacy?s.run.deck:s.transit.miniRoof):0);
 if(menu){
   cam.fov=47;cam.updateProjectionMatrix();frameLobby();
 }else{
   cam.fov=47+(s.reducedMotion?0:s.run.boostView*5);cam.updateProjectionMatrix();
   const portrait=cam.aspect<.72;
   const cut=s.intro?1-smooth(.72,1,s.intro.t):0;
   const caught=s.reducedMotion?0:smooth(.12,1.47,s.fall);
   const zoom=Math.max(cut,caught),focus=s.x*1.75;
   const cameraLift=s.run.cameraY+s.run.air*(s.run.flight?.96:.33);
   cam.position.set(T.MathUtils.lerp(s.x*.2,focus+cut*1.5,zoom),T.MathUtils.lerp(5.15+cameraLift,1.55+.48*caught,zoom),T.MathUtils.lerp(portrait?10.3:9,4.23+1.08*caught,zoom));
   cam.lookAt(chase.localToWorld(cameraTarget.set(T.MathUtils.lerp(s.x*.09,focus,zoom),T.MathUtils.lerp(1.38+cameraLift*.83,1.07,zoom),T.MathUtils.lerp(-8.2,caught,zoom))));
 }
 cityLife.draw(s,placeOnRoad,night,cam);
 drawAvenues(s,placeOnRoad);
 if(!driveCar&&(s.run.drive||s.run.previewCar))driveCar=sahin({scene:chase,box,material,signboard});
 driveCar?.(s,actor,shadow);
 if(s.run.previewCar){
   const usable=stackedPanel.matches?Math.max(.2,lobbyPanel.getBoundingClientRect().top/height):1;
   const distance=Math.max(6.35,5.95/cam.aspect,3.35/usable);
   cam.position.set(0,.81+distance*.205,distance);cam.lookAt(chase.localToWorld(cameraTarget.set(0,.75,0)));
   cam.projectionMatrix.elements[8]=stackedPanel.matches?0:-.29;
   cam.projectionMatrix.elements[9]=usable-1;
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
 }
 if(s.run.drive){
   const d=s.run.drive,pace=s.reducedMotion?0:d.speed/24,portrait=cam.aspect<.8;
   const intro=s.reducedMotion?0:1-smooth(0,1.52,t);
   cam.fov=48+pace*4;cam.updateProjectionMatrix();
   const zoom=portrait?Math.max(8.65,3.92/cam.aspect):7.18;
   cam.position.set(1.36*d.follow-2.98*intro,3.28+.34*pace-1.45*intro,zoom+.46*pace-(portrait?-.25:2.34)*intro);
   const bend=roadHeading(s.dist+9,bends)-chase.rotation.y;
   cam.lookAt(chase.localToWorld(cameraTarget.set(1.54*d.follow-bend*4,.68,-4.8+intro*(portrait?5.94:4.7))));
 }
 renderer.render(scene,cam);
 if(s.mode==='run'||s.mode==='falling')window.clips?.sample(display,s,horizons[district]);
 if(balloon.textContent){
   if(s.fall>.48){head.set(actor.position.x,1.44+smooth(.65,1.46,s.fall)*.62,actor.position.z);chase.localToWorld(head)}
   else{head.set(0,s.id===3?2.54:2.26,0);actor.localToWorld(head)}head.project(cam);
   const pad=balloon.offsetWidth/2+6;
   balloon.style.left=Math.max(pad,Math.min(width-pad,(head.x+1)*width/2))+'px';
   balloon.style.top=Math.max(balloon.offsetHeight+6,(1-head.y)*height/2-8)+'px';
 }
 };
 document.body.classList.add('ready3d');window.sceneReady()
}
if(document.querySelector('#sofra')){
  (new URLSearchParams(location.search).has('kopru')?tour():showcase(new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),rewards)).catch(e=>{
    document.querySelector('h1').textContent='Modeller yüklenemedi'; console.error(e);
  });
}else init().catch(e=>{console.error('3D sahne yüklenemedi',e);window.sceneFailed()});
