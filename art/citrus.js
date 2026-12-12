import * as T from 'three';
import {batch} from './seyhan.js';

const pi=Math.PI, tau=pi*2;
const ball=new T.SphereGeometry(1,14,10);
const dot=new T.IcosahedronGeometry(1,0);

// Shape the skin and ribbing in object space so the seam stays closed.
export function fruitModels() {
  const models={};
  const pores=new Uint8Array(128*128);
  for(let i=0;i<pores.length;i++) pores[i]=Math.floor(128+127*Math.sin(i*765.31)*Math.cos(i*i*.029));
  const bump=new T.DataTexture(pores,128,128,T.RedFormat);
  bump.wrapS=bump.wrapT=T.RepeatWrapping;bump.repeat.set(3,2);bump.needsUpdate=true;
  for (const kind of ['limon','portakal','mandalina']) {
    const lemon=kind==='limon', small=kind==='mandalina';
    const group=models[kind]=new T.Group();
    const geo=new T.SphereGeometry(1,48,32);
    const p=geo.attributes.position, colors=[];
    const dark=new T.Color(lemon?0xe3ae04:small?0xc63508:0xe45a05);
    const light=new T.Color(lemon?0xffed25:small?0xff7512:0xffa00c);
    const height=lemon?.59:small?.315:.48;
    const radius=lemon?.35:small?.465:.49;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const az=Math.atan2(x,z);
      const ribs=(1-Math.abs(y)**10)*(1+Math.cos(az*10))*.5;
      const r=radius*(1-(small?.038:.006)*ribs-(lemon?.19:0)*y*y);
      const h=height*y*(1+(lemon?.13:small?-.18:-.08)*Math.abs(y)**17);
      p.setXYZ(i,r*x,h,r*z);
      const c=dark.clone().lerp(light,Math.min(1,.66+y*.32-.14*ribs+.04*Math.sin(128*x+56*y)));
      colors.push(c.r,c.g,c.b);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    const body=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.48,bumpMap:bump,bumpScale:.009}));
    group.add(body);
    const top=lemon?.65:small?.265:.44;
    const {part,finish}=batch();
    part(ball,'#675324',0,top+.047,0,.032,.10,.028,0,0,-.21);
    for(let i=0;i<5;i++) {
      const a=tau*i/5;
      part(ball,'#668223',.048*Math.cos(a),top+.01,.048*Math.sin(a),.084,.022,.031,0,-a);
    }
    for(const sign of small?[-1,1]:[1]){
      const size=sign<0?.73:1;
      const points=[],idx=[],tints=[];
      for(let j=0;j<=16;j++){
        const u=j/16, w=Math.sin(pi*u), v=top+.105+size*(.12*w+.12*u);
        for(let side=-1;side<=1;side++){
          points.push(sign*size*.53*u,v+side*w*.103*size,side*w*.098*size+(1-Math.abs(side))*.05*w+.088*u);
          tints.push(...new T.Color(side===0?0x549f1e:side<0?0x154f20:0x8eca28).toArray());
          const i=points.length/3-1;
          if(side!==-1 && j) idx.push(i-4,i-3,i,i-4,i,i-1);
        }
      }
      const leaf=new T.BufferGeometry();
      leaf.setAttribute('position',new T.Float32BufferAttribute(points,3));
      leaf.setAttribute('color',new T.Float32BufferAttribute(tints,3));
      leaf.setIndex(idx);leaf.computeVertexNormals();
      group.add(new T.Mesh(leaf,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true})));
      const vein=Array.from({length:9},(_,i)=>new T.Vector3(sign*size*.53*i/8,
        top+.105+size*(.12*Math.sin(pi*i/8)+.12*i/8),.052*Math.sin(pi*i/8)+.088*i/8+.004));
      part(new T.TubeGeometry(new T.CatmullRomCurve3(vein),10,.007,5),'#acda52',0,0,0);
    }
    group.add(finish());
    if(lemon) for(const child of group.children) child.rotation.z=-.91;
  }
  return models;
}

function citrusSlice() {
  const {part,finish}=batch();
  const start=-pi*.47, sweep=.94*pi;
  part(new T.CylinderGeometry(.67,.67,.11,40,1,false,start,sweep).rotateX(pi/2).rotateZ(pi/2),'#ff7706',0,0,0);
  for(const side of [-1,1]){
    const disk=(color,r,z,a,arc)=>part(new T.CircleGeometry(r,40,a,arc),color,0,0,side*z,1,1,1,side<0?pi:0);
    disk('#ffedb0',.62,.058,start,sweep);
    for(let j=0;j<6;j++) {
      const a=start+j*sweep/6;
      disk(j%2?'#ff9b12':'#ffbb26',.56,.062,a+.032,sweep/6-.064);
      const mid=a+sweep/12;
      part(ball,'#ffdc64',.411*Math.cos(mid),.411*Math.sin(mid),side*.063,.106,.018,.006,0,0,mid);
    }
    disk('#fff1bb',.108,.066,start,sweep);
  }
  const slice=finish();
  slice.material=new T.MeshBasicMaterial({vertexColors:true});
  return slice;
}
export function citrusEffects(chase,models) {
  const slice=citrusSlice();
  const wings=[-1,1].map(sign=>{
    const wing=new T.Group();chase.add(wing);
    for(let i=0;i<2;i++){
      const piece=slice.clone();
      piece.scale.setScalar(i===0?1.22:.9);
      piece.position.set(sign*(i===0?.58:.49),i===0?.19:-.23,-i*.11);
      piece.rotation.set(0,sign<0?pi:0,i===0?.64:-.64);
      wing.add(piece);
    }
    return wing;
  });
  const orbit=Array.from({length:4},()=>{const m=slice.clone();chase.add(m);return m});
  const spiral=Array.from({length:9},(_,i)=>{
    const m=Object.values(models)[i%3].clone();chase.add(m);return m;
  });
  const drops=new T.InstancedMesh(ball,new T.MeshBasicMaterial({color:0xffec36}),22);
  drops.frustumCulled=false;chase.add(drops);
  const tmp=new T.Object3D();
  return (s,lift)=>{
    const {flight,lemon,tangerine,second,vitamin}=s.run;
    const x=s.x*1.75,t=s.time,live=s.mode==='run'||s.mode==='paused';
    wings.forEach((wing,i)=>{
      wing.visible=live&&flight>0;
      if (!wing.visible) return;
      const sign=i?1:-1;
      wing.scale.setScalar(Math.min(1,flight*3,(6-flight)*3));
      wing.position.set(x+sign*.14,lift+1.17,.18);
      wing.rotation.set(-.18,sign*(.25+(s.reducedMotion?0:.47*Math.sin(10*t))),sign*.16);
    });
    orbit.forEach((m,i)=>{
      m.visible=live&&tangerine>0&&!flight&&!s.reducedMotion;
      if(!m.visible)return;
      const a=t*4.1+i*pi/2,r=.65+(second?1.25*(.78-s.jump):0);
      m.position.set(x+r*Math.cos(a),lift+.44+.11*Math.sin(a*2),r*Math.sin(a));
      m.rotation.set(.28,a,1.16);m.scale.setScalar(.29);
    });
    spiral.forEach((m,i)=>{
      m.visible=live&&vitamin>0&&!s.reducedMotion;
      if(!m.visible)return;
      const a=t*5+i*2.4,u=(t*.73+i/9)%1;
      m.position.set(x+1.12*Math.cos(a),lift+2.5*u,1.05*Math.sin(a));
      m.scale.setScalar(.32*Math.sin(pi*u));m.rotation.y=a;
    });
    drops.visible=live&&!s.reducedMotion&&!!(lemon||second);
    if(!drops.visible)return;
    drops.material.color.set(second?0xff9027:0xffef2f);
    for(let i=0;i<drops.count;i++){
      const u=second?Math.min(1,(.78-s.jump)*2.1):(t*1.55+i/22)%1;
      const a=i*2.4,r=(second?1.77:1.02)*u;
      tmp.position.set(x+r*Math.sin(a),lift+(second?.15:1.52)+1.6*u-2.85*u*u,.13+r*Math.cos(a));
      tmp.rotation.z=-a;tmp.scale.set(.044,.105,.044).multiplyScalar(1-u);
      tmp.updateMatrix();drops.setMatrixAt(i,tmp.matrix);
    }
    drops.instanceMatrix.needsUpdate=true;
  };
}

// Each roadside prop is one shared mesh, with signs kept separate for legibility.
export function tractor() {
  const {box,part,finish}=batch();
  const wheel=new T.CylinderGeometry(1,1,1,16);
  for(const side of [-1,1]){
    for(const [r,z] of [[.79,-.86],[.46,1.14]]){
      for(const [ratio,color,width] of [[1,'#292d32',.39],[.62,'#eee1bf',.41],[.38,'#a42e23',.43]])
        part(wheel,color,side*.79,r,z,r*ratio,width,r*ratio,0,0,pi/2);
      for(let i=0;i<12;i++) {
        const a=tau*i/12;
        box('#383a39',side*.79,r+r*Math.sin(a),z+r*Math.cos(a),.41,r*.23,.077,-a,0,.08);
      }
    }
    box('#c83c22',side*.81,1.66,-.84,.59,.095,1.93);
    box('#353538',side*.59,2.05,-1.31,.062,1.9,.064);
    part(ball,'#fff3b3',side*.37,1.2,1.74,.112,.112,.085);
  }
  box('#373636',0,.67,.2,1.28,.4,2.8);
  box('#df4222',0,1.17,.86,1.21,.81,1.63);
  box('#ff6031',0,1.61,.86,1.22,.12,1.63);
  box('#272e34',0,1.1,1.693,.99,.71,.035);
  for(let i=-3;i<=3;i++)box('#aca491',0,.94+i*.059,1.72,.88,.022,.055);
  box('#242c31',-.39,2.08,.4,.097,1.27,.09);
  box('#2e302b',0,1.2,-.85,.84,.18,.64);
  box('#43322b',0,1.5,-1.18,.84,.66,.16);
  box('#f1d388',0,2.95,-.83,1.63,.12,1.69);
  return finish();
}
function vendor(signboard){
  const {box,part,finish}=batch();
  for (const side of [-1,1]) {
    box('#835436',side*1.33,1.31,0,.095,2.62,.095);
    box('#333633',side*.155,.46,-.32,.22,.9,.28);
    part(ball,'#c58251',side*.33,1.24,-.23,.095,.336,.11,.47,0,side*.21);
    part(ball,'#341c14',side*.084,1.73,-.124,.022,.03,.018);
  }
  part(ball,'#f5d78e',0,1.19,-.36,.34,.44,.23);
  part(ball,'#d28a58',0,1.69,-.36,.237,.274,.236);
  part(ball,'#4a291b',0,1.62,-.112,.114,.032,.034);
  part(ball,'#e44929',0,1.905,-.36,.246,.111,.255);
  box('#bd3421',0,1.9,-.12,.47,.045,.32);
  box('#277973',0,.49,.38,2.86,.89,1.05);
  for(let i=-5;i<=5;i++){
    const c=i%2?'#ed6321':'#fff1b4';
    box(c,i*.286,2.53,.16,.29,.12,2,.14);
    box(c,i*.286,2.35,1.14,.29,.26,.11);
  }
  for(let n=-1;n<=1;n++){
    box('#ce8e49',n*.92,.986,.371,.87,.24,1.08);
    for(let i=0;i<16;i++)
      part(dot,['#ffc516','#f76105','#ff9620'][n+1],n*.92+(i%4-1.5)*.2,1.13+(i%3)*.026,.06+Math.floor(i/4)*.23,.125,.12,.125);
  }
  const stall=finish();
  signboard(stall,'TAZE SIKMA',.57,.942,2.55,.52,'#fff9d5','#136053');
  return stall;
}
export function grove({segments,tree,put,signboard,crate}){
  const farm=tractor(),shop=vendor(signboard);
  const {box,part,finish}=batch();
  for (const side of [-1,1]){
    box('#82a345',side*8.8,.026,0,9.5,.038,8.18);
    for(const z of [-3,1])box('#936336',side*4.36,.54,z,.12,1.04,.12);
    for(const h of [.4,.84])box('#d29a54',side*4.36,h,0,.09,.1,8.1);
    for(let j=0;j<15;j++)part(dot,j%2?'#97bc32':'#48833a',side*(4.68+.3*Math.sin(j)),.27,j*.51-3.7,.38,.32,.46);
  }
  const strip=finish();
  return segments.map((seg,i)=>{
    const g=new T.Group();seg.add(g);
    g.add(strip.clone());
    const side=i%2?1:-1;
    for(const sign of [-1,1]){
      const near=put(g,tree,sign*6.5,.056,-2.1);
      near.scale.setScalar(1.06+(i%3)*.13);
      const far=put(g,tree,sign*10.2,.056,1.5);
      far.scale.setScalar(1.43);
    }
    if (i%5===0) put(g,farm,side*6.2,.06,1.9,-side*.54);
    else if(i%5===2) put(g,shop,side*5.97,.06,1.9,-side*.83);
    else if(i%3===1) put(g,crate,side*5.23,.06,1.61,-side*.48);
    g.visible=false;
    return g;
  });
}
