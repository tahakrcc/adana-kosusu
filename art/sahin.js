import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function sahin({scene,box,material,signboard}){
 const car=new T.Group(),body=new T.Group(),wing=new T.Group();
 scene.add(car);car.add(body);body.add(wing);
 const paint=material('#ebe6cf'),steel=material('#c2cbd6'),alloy=material('#eceff3');
 paint.roughness=.29;paint.metalness=.17;
 const trim=material('#181e26'),seal=material('#0b1018'),chrome=material('#dee9f2');
 const red=material('#bd0714'),amber=material('#ff7912'),lamp=material('#fff5ce');
 red.emissive.set('#820207');amber.emissive.set('#a54608');lamp.emissive.set('#ffe7aa');
 function mesh(parent,geom,mat,x=0,y=0,z=0){
   const m=new T.Mesh(geom,mat);parent.add(m);m.position.set(x,y,z);return m
 }
 function part(x,y,z,w,h,d,mat=paint,r=0,parent=body){
   if(r)return mesh(parent,new RoundedBoxGeometry(w,h,d,1,r),mat,x,y,z);
   const m=box(parent,x,y,z,w,h,d,'#ffffff');m.material=mat;return m
 }
 // Side silhouette in longitudinal / vertical coordinates, including open wheel wells.
 const outline=new T.Shape();
 outline.moveTo(-2.09,.28);outline.lineTo(-1.64,.22);
 for(const z of [-1.28,1.28]){
   outline.lineTo(z-.36,.31);outline.absarc(z,.31,.36,Math.PI,0,true);outline.lineTo(z+.36,.22)
 }
 for(const p of [[2.08,.27],[2.08,.84],[2.02,.9],[1.33,.92],[-1.12,.89],[-2.04,.8],[-2.09,.74]])outline.lineTo(...p);
 outline.closePath();
 const hull=new T.ExtrudeGeometry(outline,{depth:1.58,bevelThickness:.026,bevelSize:.019,bevelSegments:3,curveSegments:14});
 hull.translate(0,0,-.79);hull.rotateY(-Math.PI/2);mesh(body,hull,paint);
 part(0,.44,0,1.19,.43,3.92,trim,.055);
 part(0,.871,-1.56,1.48,.054,.95,paint,.026).rotation.x=-.086;
 // Continuous raked glass with a reflected skyline and painted window surrounds.
 const paneCanvas=document.createElement('canvas');paneCanvas.width=4;paneCanvas.height=128;
 const ctx=paneCanvas.getContext('2d'),sky=ctx.createLinearGradient(0,0,0,128);
 ['#92b9cf','#506e86','#2c4459','#172734','#102034','#293c50'].forEach((c,i)=>sky.addColorStop(i/5,c));
 ctx.fillStyle=sky;ctx.fillRect(0,0,4,128);
 const tex=new T.CanvasTexture(paneCanvas);tex.colorSpace=T.SRGBColorSpace;
 const glass=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});
 function pane(a,b,c,d){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...d],3));
   g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
   g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();mesh(body,g,glass)
 }
 function bar(a,b,w,mat){
   const start=new T.Vector3(...a),end=new T.Vector3(...b),mid=start.clone().lerp(end,.5);
   const m=part(...mid.toArray(),w,w,start.distanceTo(end)+.01,mat);m.lookAt(end)
 }
 const wheels=[];
 for(const s of [-1,1]){
   const a=[s*.789,.88,-1.15],b=[s*.789,.9,1.38],c=[s*.674,1.426,.823],e=[s*.674,1.426,-.49];
   pane(a,b,c,e);bar(a,e,.076,paint);bar(b,c,.116,paint);bar(a,b,.043,seal);
   bar([s*.79,.89,.16],[s*.68,1.43,.16],.089,seal);
   bar([s*.79,.9,1.05],[s*.68,1.43,.76],.032,trim);
   bar([s*.79,.89,1.2],[s*.68,1.43,.8],.087,paint);
   part(.82*s,.496,0,.022,.06,1.89,trim);
   part(.82*s,.25,0,.025,.067,1.81,trim);
   for(const z of [-.91,.16,.921])part(.818*s,.564,z,.006,.646,.012,trim);
   for(const z of [.008,.786])part(s*.831,.777,z,.028,.053,.162,trim,.012);
   part(s*.835,.959,-.815,.155,.056,.064,trim);
   part(s*.954,1.012,-.831,.207,.124,.106,trim,.032);
   part(s*.96,1.015,-.773,.163,.085,.01,steel);
   // Rear clusters and period bumpers.
   part(0,.365,s*2.073,1.728,.202,.163,trim,.04);
   part(0,.405,s*2.157,1.651,.017,.009,steel);
   part(s*.591,.677,2.106,.439,.231,.034,seal,.014);
   part(s*.591,.624,2.128,.411,.085,.022,red);
   part(s*.712,.732,2.128,.168,.083,.022,amber);
   part(s*.556,.732,2.128,.121,.083,.022,red);
   part(s*.439,.732,2.128,.091,.083,.022,steel);
   part(s*.676,.351,2.156,.129,.043,.016,red);
   part(s*.591,.657,-2.114,.438,.19,.032,seal);
   part(s*.55,.66,-2.135,.318,.162,.018,lamp);
   part(s*.758,.66,-2.135,.079,.162,.019,amber);
   part(s*.566,.341,-2.158,.184,.063,.012,lamp);
   part(s*.52,.992,1.918,.056,.162,.15,trim,0,wing);
   for(const z of [-1.28,1.28]){
     const pivot=new T.Group(),rim=new T.Group();car.add(pivot);pivot.add(rim);
     pivot.position.set(.736*s,.308,z);wheels.push({pivot,rim,front:z<0});
     for(const [r,w,m] of [[.308,.2,seal],[.226,.207,chrome],[.197,.212,trim],[.055,.234,alloy]]){
       mesh(rim,new T.CylinderGeometry(r,r,w,32),m).rotation.z=Math.PI/2
     }
     for(let j=0;j<8;j++)part(s*.11,0,0,.014,.032,.408,alloy,0,rim).rotation.x=j*Math.PI/8;
     part(s*.122,0,0,.014,.053,.053,seal,0,rim);
   }
 }
 pane([-.789,.88,-1.15],[.789,.88,-1.15],[.674,1.426,-.49],[-.674,1.426,-.49]);
 pane([-.789,.9,1.38],[.789,.9,1.38],[.674,1.426,.823],[-.674,1.426,.823]);
 part(0,1.443,.167,1.419,.09,1.429,paint,.045);
 const heater=material('#364453');
 for(let i=1;i<=7;i++){
   const u=i/9;
   part(0,.90+.526*u,1.386-.557*u,1.42-.21*u,.004,.006,heater)
 }
 part(0,.965,1.331,.326,.038,.031,trim);
 part(0,.967,1.35,.277,.022,.008,red);
 part(0,.928,1.719,1.564,.042,.681,paint,.021);
 part(0,.68,2.112,.727,.222,.021,trim);
 part(0,.679,-2.113,.741,.192,.026,seal);
 for(let j=0;j<4;j++)part(0,.61+j*.042,-2.13,.708,.012,.015,steel);
 part(0,.677,-2.145,.072,.075,.018,chrome);
 part(0,1.073,1.925,1.63,.059,.192,trim,.023,wing);
 part(0,1.07,2.022,1.114,.022,.008,red,0,wing);
 for(const [x,name] of [[-.55,'TOFAŞ'],[.55,'ŞAHİN']]){
   signboard(body,name,.855,2.111,.29,.064,'#edf2f5','#151c24');body.children.at(-1).position.x=x
 }
 for(const [r,m,z] of [[.056,chrome,2.098],[.042,seal,2.106]])mesh(body,new T.CylinderGeometry(r,r,.195,18),m,-.55,.206,z).rotation.x=Math.PI/2;
 // Soft contact shadow follows the rectangular chassis.
 const mask=document.createElement('canvas');mask.width=128;mask.height=256;
 const brush=mask.getContext('2d');
 for(let i=0;i<18;i++){
   brush.fillStyle='rgba(23,12,16,.055)';
   brush.fillRect(5+i,8+i,118-i*2,240-i*2)
 }
 const shadowMap=new T.CanvasTexture(mask);shadowMap.colorSpace=T.SRGBColorSpace;
 const shade=mesh(car,new T.PlaneGeometry(2.32,4.85),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}),0,.028,0);
 shade.rotation.x=-Math.PI/2;
 // Batch fixed components by finish, keeping movable parts independent.
 for(const group of [body,wing,...wheels.map(w=>w.rim)]){
   const buckets=new Map();
   for(const m of group.children)if(m.isMesh){
     if(!buckets.has(m.material))buckets.set(m.material,[]);
     buckets.get(m.material).push(m)
   }
   for(const [mat,parts] of buckets)if(parts.length>1){
     const geos=parts.map(m=>{m.updateMatrix();return (m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(m.matrix)});
     group.remove(...parts);mesh(group,mergeGeometries(geos),mat);geos.forEach(g=>g.dispose())
   }
 }
 let tag;
 return (s,actor,shadow)=>{
   const d=s.run.drive||s.run.previewCar;car.visible=!!d;if(!d)return;
   if(tag?.name!==d.plate){
     if(tag){body.remove(tag);tag.material.map.dispose();tag.material.dispose();tag.geometry.dispose()}
     signboard(body,d.plate,.68,2.13,.618,.157,'#111b2f','#fafafa');tag=body.children.at(-1);tag.name=d.plate
   }
   wing.visible=d.kit;alloy.color.set(d.kit?'#ffb82f':'#e4e9ed');paint.color.set(d.color);
   actor.visible=shadow.visible=false;
   const preview=d.preview,lean=s.reducedMotion||preview?0:d.lean;
   car.position.set(preview?0:s.x*1.75,0,0);
   car.rotation.y=preview?(d.angle??.87):d.yaw;
   body.rotation.set(preview||s.reducedMotion?0:-.013*d.throttle,0,lean*.032);
   for(const {pivot,rim,front} of wheels){
     pivot.rotation.y=front?(preview?-.22:lean*-.24):0;
     rim.rotation.x=preview?0:-s.dist/.308
   }
 }
}
