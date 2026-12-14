import {showChampion} from './champion.js';
import * as T from 'three';
import {batch} from './seyhan.js';
import {tractor} from './citrus.js';
const dot=new T.IcosahedronGeometry(1,0),round=new T.SphereGeometry(1,16,10);
const pi=Math.PI;
function cotton(){
  const {part,box,finish}=batch();
  for(const side of [-1,1]){
    box('#798536',side*17,0,0,27,.18,8.2);
    for(let r=0;r<3;r++)part(dot,'#497333',side*(14+r*2),.9+r*.26,r*3-3,2.5,1.32+.5*Math.cos(4*r),2.37);
    for(let row=0;row<7;row++){
      const x=side*(4.5+row*1.52);
      box('#666c32',x,.18,0,1.15,.27,8.1);
      for(let i=0;i<8;i++){
        const z=i-3.6, y=.52+.14*Math.sin(i*46+row*21);
        part(dot,i%2?'#718832':'#536f36',x,y,z,.75,.56,.73);
        for(let j=0;j<(row<2?5:2);j++)
          part(dot,j%3?'#fffcf0':'#fff4d5',x+.4*Math.cos(j*2.4+i),y+.43+.08*Math.sin(j+i),z+.33*Math.sin(j*2.4+i),.2,.19,.21);
      }
    }
    for(const z of [-2,2])box('#805739',side*3.85,.54,z,.11,1.02,.11);
    box('#d4995f',side*3.85,.84,0,.13,.13,8.05);
  }
  return finish();
}
function gorge(n){
  const {part,box,finish}=batch();
  box('#b59a77',0,-.44,0,7.52,.85,8.15);
  for(const side of [-1,1]){
    for(const h of [.52,1.05])box('#374957',side*3.47,h,0,.091,.085,8.1);
    for(let i=0;i<6;i++)box('#415461',side*3.47,.53,i*8/6-4,.068,1.07,.068);
    box('#b8a183',side*3.48,.62,-4,.46,1.24,.58);
    box('#f9dfab',side*3.48,1.3,-4,.53,.13,.62);
    box('#927964',side*2.5,-15,-4,2,30,1.18);
    for(let i=0;i<13;i++){
      const a=pi*(i+.5)/13;
      box('#c4a885',side*2.5,-5.2+4*Math.sin(a),4*Math.cos(a),2.1,1.26,1.07,-pi/2+a);
    }
    for(let i=0;i<2;i++){
      part(dot,i?'#87816d':'#526660',side*(19+i*6),-17+i*5,i*4-2,11,16,9);
      if(Math.sin(n*3.11+i*5+side)>.1)part(new T.ConeGeometry(1,1,7),'#284940',side*(18+i*4),-2+i*5+1.8*Math.cos(n*3.84),i*4-2,1.6,5+Math.sin(n*4.71),1.6);
    }
    box('#725440',side*1.22,.034,0,.072,.06,8.1);
    box('#a7a6a0',side*1.22,.068,0,.096,.028,8.1);
  }
  return finish();
}
function clothes(actors){
  for(const [i,k] of [[0,'pilot'],[2,'farmer']]){
    const {part,box,finish}=batch();
    const hat=new T.CylinderGeometry(1,1,1,28);
    if(i===0){
      const shell=new T.SphereGeometry(1,22,12,0,pi*2,0,pi*.55);
      part(shell,'#ff7315',0,1.09,0,.18,.157,.191);
      part(round,'#528633',.057,1.247,0,.085,.023,.04,0,0,.39);
      part(shell,'#fff1cf',0,1.09,0,.041,.16,.193);
      for(const side of [-1,1]){
        part(round,'#163c4b',side*.155,.971,0,.044,.095,.082);
        part(round,'#ffbd36',side*.182,.966,0,.025,.056,.055);
        part(round,'#382222',side*.072,1.063,.162,.081,.057,.032);
        part(round,'#87e0ee',side*.072,1.063,.174,.064,.043,.027);
        box('#e2641e',side*.165,.405,-.177,.079,.51,.073);
      }
      box('#263c49',0,.405,-.185,.3,.42,.17);
      box('#ffac28',0,.41,-.28,.31,.066,.028);
    }else{
      part(hat,'#f1ba57',0,1.14,0,.315,.038,.3);
      part(hat,'#d5a548',0,1.211,0,.175,.14,.173);
      part(hat,'#92492c',0,1.178,0,.179,.044,.177);
      part(hat,'#e45933',0,.776,0,.161,.081,.151);
      part(hat,'#a96833',0,.287,-.249,.236,.395,.182);
      for(let j=0;j<5;j++)part(hat,'#d7a15e',0,.12+j*.085,-.249,.24,.024,.186);
      for(let j=0;j<15;j++)part(dot,'#fff9db',.161*Math.cos(j*2.4),.5+.029*(j%3),-.249+.124*Math.sin(j*2.4),.095,.111,.088);
    }
    const gear=finish();gear.name='bonusGear';gear.visible=false;gear.userData.slug=k;
    actors[i].torso.add(gear);
  }
}
export function styleBonus(actor,slug){
  showChampion(actor,slug==='efe');
  const gear=actor.getObjectByName('bonusGear');
  if(gear)gear.visible=gear.userData.slug===slug;
}
export function festival({actors,scene,chase,segments,catalog,material,box,signboard,dress}){
  const field=cotton();
  const pieces=segments.map((seg,n)=>{
    const c=field.clone(),v=gorge(n);seg.add(c,v);return {c,v};
  });
  const sets=[];
  function group(){const g=new T.Group();sets.push(g);scene.add(g);return g}
  function person(id,parent){
    const a=actors[id].r.clone(true);a.visible=true;parent.add(a);
    for(const name of ['signature','fular','canta'])a.getObjectByName(name).visible=false;
    return a;
  }
  const banner=group(),ad=group();
  box(banner,0,1.95,0,.07,3.9,.07,'#182432');
  box(ad,0,1.1,0,.15,2.2,.15,'#2d3d42');
  function placard(root,value,ink,paper){
    if(root.name===value)return;
    root.name=value;
    const last=root.children[1];
    if(last){root.remove(last);last.geometry.dispose();last.material.map.dispose();last.material.dispose()}
    signboard(root,value,root===ad?2.3:3.55,0,3.12,.95,ink,paper)
  }
  const aunt=group(),thrower=person(1,aunt);
  const shoe=new T.Group();
  const sole=new T.Mesh(round,material('#eb3547'));sole.scale.set(.26,.062,.49);shoe.add(sole);
  const band=new T.Mesh(new T.TorusGeometry(.212,.065,8,16,pi),material('#fff1ae'));band.position.z=.1;shoe.add(band);
  catalog.slipper=shoe;
  const puddle=new T.Mesh(round,new T.MeshStandardMaterial({color:'#46c5fe',transparent:true,opacity:.78}));
  puddle.scale.set(.76,.022,1.6);catalog.rain=puddle;
  catalog.tractor=tractor();
  const bale=batch();
  bale.box('#e9dbb9',0,.47,0,1.5,.9,.95);
  for(let i=0;i<22;i++)bale.part(dot,i%2?'#fff3d6':'#fffbea',.56*Math.sin(i*3.8),.78+.09*Math.cos(i),.29*Math.cos(i*1.5),.23,.22,.21);
  for(const x of [-.47,.47])bale.box('#6c7449',x,.52,0,.063,1.05,.99);
  catalog.bale=bale.finish();
  const seated=catalog.dayi=new T.Group();person(2,seated);
  const stool=group();
  box(stool,0,.48,0,.68,.12,.6,'#c63e29');
  for(const x of [-.25,.25])for(const z of [-.21,.21])box(stool,x,.24,z,.08,.48,.08,'#ab2c21');
  const hose=group(),man=person(2,hose);
  man.getObjectByName('arm1_2').rotation.x=-1.05;
  const arc=new T.CatmullRomCurve3([[-.25,.01,-3],[-.45,.1,-.3],[-.1,.88,.04],[.29,1.03,.48]].map(v=>new T.Vector3(...v)));
  hose.add(new T.Mesh(new T.TubeGeometry(arc,22,.034,7),material('#136647')));
  const splash=new T.InstancedMesh(dot,new T.MeshBasicMaterial({color:0x88edff,transparent:true,opacity:.72}),70);
  splash.frustumCulled=false;hose.add(splash);
  const tmp=new T.Object3D();
  const motor=group(),rider=person(0,motor);
  rider.position.y=-.07;rider.rotation.y=pi;
  rider.getObjectByName('upperBody').rotation.x=.22;
  for(const side of [-1,1]){
    rider.getObjectByName('leg'+side+'_0').rotation.x=-1.2;
    rider.getObjectByName('knee'+side+'_0').rotation.x=1.65;
    rider.getObjectByName('arm'+side+'_0').rotation.x=-1.08;
    const tire=new T.Mesh(new T.TorusGeometry(.29,.072,7,21),material('#26232b'));
    tire.rotation.y=pi/2;tire.position.set(0,.37,side*.66);motor.add(tire);
    box(motor,0,.58,.55*side,.14,.62,.13,'#9eaeba').rotation.x=.22;
  }
  box(motor,0,.7,0,.42,.28,1.33,'#d33622');
  box(motor,0,.85,.19,.44,.09,.84,'#2b2834');
  box(motor,0,.75,.675,.24,.112,.04,'#ff631e');
  box(motor,0,1.08,-.55,.71,.056,.08,'#313a42');
  const fanBanks=[-1,1].map(side=>{
    const g=group();
    const color=side===1?'#ed5b1a':'#1b529c';
    for(let j=0;j<4;j++){
      const fan=person(j%2?0:2,g);dress(fan,side===1?'adanaspor':'demir');
      fan.position.set(0,0,j*1.13);
      for(const a of [-1,1])fan.getObjectByName('arm'+a+'_'+(j%2?0:2)).rotation.z=2.7*a;
    }
    box(g,-side*.41,.52,1.75,.065,.95,5,color);
    for(let j=0;j<8;j++)box(g,-side*.44,.52,j*.64-.54,.075,.95,.28,side===1?'#fff6da':'#4ab2ff');
    signboard(g,side===1?'ADANASPOR':'ADANA DEMİRSPOR',2.71,4.1,2.75,.58,'#fff9e5',color);
    return g;
  });
  const nightStall=group();
  person(4,nightStall);
  box(nightStall,0,.53,.64,2.75,1,.75,'#70273a');
  box(nightStall,0,1.04,.64,2.92,.09,.81,'#ccad73');
  for(const side of [-1,1])box(nightStall,side*1.29,1.55,.42,.076,2.69,.076,'#3d2845');
  signboard(nightStall,'01 • GECE KEBAP',2.55,.51,2.98,.77,'#ffdc78','#7b1954');
  nightStall.children.at(-1).material.fog=false;
  for(const [y,col] of [[2.97,0xff4cbd],[2.15,0x67faff],[.77,0xff906a]]){
    const m=box(nightStall,0,y,y<1?1.04:.53,3,.063,.045,'#ffffff');m.material=new T.MeshBasicMaterial({color:col});
  }
  for(let i=-4;i<=4;i++)box(nightStall,i*.244,1.16,.65,.118,.1,.6,'#e45a26');
  clothes(actors);
  const panel=group();
  box(panel,0,2.31,0,3.7,2.25,.16,'#163949');
  for(const x of [-1.55,1.55])box(panel,x,.69,-.04,.14,1.38,.13,'#564342');
  const sheet=document.createElement('canvas');sheet.width=640;sheet.height=384;
  const ctx=sheet.getContext('2d'),map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
  const poster=new T.Mesh(new T.PlaneGeometry(3.58,2.13),new T.MeshBasicMaterial({map}));
  panel.add(poster);poster.position.set(0,2.31,.09);
  let winner,previous;
  const gnats=new T.Group();chase.add(gnats);
  for(let j=0;j<14;j++){
    const g=new T.Group();gnats.add(g);
    box(g,0,0,0,.023,.052,.021,'#22232a');
    for(const a of [-1,1]){
      const wing=new T.Mesh(dot,material('#c8dce3'));wing.position.x=.027*a;
      wing.scale.set(.026,.013,.012);g.add(wing);
      box(g,.012*a,-.021,0,.004,.043,.004,'#181920').rotation.z=.69*a;
    }
  }
  function draw(s,place,night,cam){
    for(const g of sets)g.visible=false;
    gnats.visible=false;
    if(s.mode==='menu'||s.intro)return;
    const e=s.run.event,k=e?.kind,t=s.time,local=s.dist%320,delta=e?.at-s.dist;
    const zone=s.routes[Math.floor(s.dist/320)];
    function put(g,f,x,a=0){
      if(f< -13||f>68)return;
      g.visible=true;g.rotation.y=a;place(g,f,x);
    }
    if(s.run.flag&&zone!==10){
      placard(banner,'🏆 '+s.run.flag,'#152b37','#ffc848');
      put(banner,42-local,4.7,-.32)
    }
    if(s.run.sponsor&&![0,9,10].includes(zone)){
      placard(ad,'REKLAM • '+s.run.sponsor,'#fff1c7','#124553');
      put(ad,259-local,4.75,-.57)
    }
    if(k==='slipper'){
      put(aunt,delta+1,e.side*2.95,-e.side*1.2);
      thrower.getObjectByName('arm1_1').rotation.x=-1.7+Math.cos(delta*.16)*.9;
    }
    if(k==='chair')put(stool,delta,e.side*3.03);
    if(k==='hose'){
      put(hose,delta,e.side*3.91,-e.side*pi/2);
      for(let j=0;j<splash.count;j++){
        const u=(t*1.68+j*.183)%1;
        tmp.position.set(.26+.16*Math.sin(j+t*6),1.03+2.32*u-3.35*u*u,.48+4.78*u);
        tmp.scale.setScalar(.034+(j%3)*.009);tmp.updateMatrix();splash.setMatrixAt(j,tmp.matrix);
      }
      splash.instanceMatrix.needsUpdate=true;
    }
    if(k==='motor')put(motor,17-delta*.45,e.side*2.82);
    if(k==='derby')fanBanks.forEach((g,j)=>{
      put(g,delta+1,j?4.22:-4.22,j?-.32:.32);
      g.children.slice(0,4).forEach((o,i)=>o.position.y=.24*Math.abs(Math.sin(6*t+i)));
    });
    if(k==='swarm'&&!s.reducedMotion){
      gnats.visible=true;gnats.position.copy(cam.position);gnats.quaternion.copy(cam.quaternion);
      gnats.children.forEach((o,i)=>{
        o.position.set((i%2?1:-1)*.81*cam.aspect*(.77+.16*Math.sin(i+t*3)),.59*Math.cos(i*43+t*2.24),-2);
        o.rotation.z=Math.sin(t*8+i);o.scale.x=.82+.35*Math.sin(t*49+i);
      });
    }
    if(night>.33 && ![9,10].includes(zone))put(nightStall,234-local,-4.52,.74);
    const c=s.champion;
    if(c && ![9,10].includes(zone) && !s.run.bus && local<93){
      if(previous!==c){
        previous=c;
        if(winner)panel.remove(winner);
        winner=person(c.hero,panel);winner.position.set(-1.15,1.34,.35);winner.scale.setScalar(.96);
        styleBonus(winner,c.legend);
        winner.getObjectByName('upperBody').rotation.set(0,0,0);
        for(const a of [-1,1])for(const n of ['leg','knee','arm','elbow','foot'])
          winner.getObjectByName(n+a+'_'+c.hero).rotation.set(0,0,0);
        ctx.fillStyle='#074148';ctx.fillRect(0,0,640,384);
        ctx.fillStyle='#ffbf34';ctx.beginPath();ctx.arc(97,182,155,0,2*pi);ctx.fill();
        ctx.textAlign='center';ctx.font='900 34px system-ui';ctx.fillText('HAFTANIN LİDERİ',433,115,362);
        ctx.fillStyle='#fff5da';ctx.font='900 56px system-ui';ctx.fillText(c.name,433,200,354);
        ctx.font='800 44px system-ui';ctx.fillText(c.best+' m',433,277,352);map.needsUpdate=true;
      }
      put(panel,74-local,5.37,-.45);
    }
  }
  return {draw,pieces};
}

// Five overlapping ridgelines recede into mist behind the viaduct.
export function valley(){
  const c=document.createElement('canvas');c.width=1600;c.height=760;
  const g=c.getContext('2d'),sky=g.createLinearGradient(0,0,0,650);
  sky.addColorStop(0,'#78b0d6');sky.addColorStop(.48,'#ffe5b7');sky.addColorStop(1,'#b1c8d3');
  g.fillStyle=sky;g.fillRect(0,0,1600,760);
  g.fillStyle='#fff9d5';g.beginPath();g.arc(1030,203,62,0,2*pi);g.fill();
  const noise=x=>Math.abs(Math.sin(x*127.13)*43758.5453)%1;
  for(let i=0;i<5;i++){
    const ink=['#a5b4c0','#7d98aa','#527689','#3f6567','#204950'][i];
    const fade=g.createLinearGradient(0,125,0,695);fade.addColorStop(0,ink);fade.addColorStop(1,'#aec4cf');
    g.fillStyle=fade;g.beginPath();g.moveTo(0,760);
    for(let x=0;x<=1600;x+=3){
      const y=252+i*82-Math.abs(x-800)*(.21+.035*i)+Math.sin(x*.012+i*5)*48+Math.cos(x*.043+i)*9+noise(x+i)*8;
      if(i>=3){
        const h=8+noise(x+i*3)*41;
        g.lineTo(x-6,y);g.lineTo(x,y-h);g.lineTo(x+5,y);
      }else g.lineTo(x,y);
    }
    g.lineTo(1600,760);g.fill();
  }
  return c.toDataURL('image/jpeg',.9);
}
