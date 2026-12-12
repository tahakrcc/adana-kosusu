import * as T from 'three';
// Only nearby scenes render. All props live outside the playable lanes.
export function makeNeighbors({scene,actors,box,material,signboard,shadow}){
 const sets=[];
 function group(){
   const root=new T.Group();scene.add(root);sets.push(root);return root;
 }
 const sphere=new T.SphereGeometry(1,12,8);
 function oval(g,x,y,z,w,h,d,color){
   const m=new T.Mesh(sphere,material(color));g.add(m);m.scale.set(w,h,d);m.position.set(x,y,z);return m;
 }
 function person(group,i,x,z,yaw,scale=1){
   const r=actors[i].r.clone(true);r.position.set(x,.03,z);r.rotation.y=yaw;r.scale.setScalar(scale);group.add(r);
   for(const n of ['canta','fular','signature'])r.getObjectByName(n).visible=false;
   const contact=shadow.clone();contact.position.set(x,.046,z);contact.scale.setScalar(.7*scale);group.add(contact);
   return r;
 }
 const queue=group();
 for(let j=0;j<3;j++)person(queue,[2,0,1][j],.12*j,.71*j,-2.61,.94);
 const fish=group();
 for(let j=0;j<2;j++){
   const m=person(fish,j?2:0,0,j*1.9,1.57);
   m.getObjectByName('arm1_'+(j?2:0)).rotation.x=-.54;
   m.getObjectByName('elbow1_'+(j?2:0)).rotation.x=-.94;
   box(fish,1.29,1.62,j*1.9-.24,.026,2.5,.026,'#584326').rotation.z=-1.13;
   box(fish,2.42,.52,j*1.9-.24,.009,3.33,.009,'#ffffff');
   oval(fish,2.42,-1.11,j*1.9-.24,.049,.098,.049,'#f44925');
 }
 const kids=group();
 const kickers=[person(kids,0,0,-1.86,0,.62),person(kids,0,0,1.86,Math.PI,.68)];
 const ball=oval(kids,0,.15,0,.144,.144,.144,'#fff2b4');
 for(let j=0;j<5;j++)oval(ball,Math.sin(j*1.257)*.95,Math.cos(j*1.257)*.95,0,.28,.28,.28,'#193c48');
 const stall=group();
 person(stall,4,.14,-.33,-.29);
 box(stall,0,.51,.24,1.34,.95,.59,'#a83a21');
 box(stall,0,.97,.24,1.41,.08,.63,'#afaea6');
 signboard(stall,'GECE ŞIRDAN',.75,.55,1.24,.29,'#ffe9a3','#0f3342');
 for(const d of [-1,1])box(stall,d*.644,1.64,.21,.047,1.43,.047,'#655542');
 box(stall,0,2.37,.25,1.51,.13,.94,'#c94c20');
 const light=new T.Mesh(new T.BoxGeometry(1.27,.043,.06),new T.MeshBasicMaterial({color:0xffec97}));
 light.position.set(0,2.27,.56);stall.add(light);
 const pot=new T.Mesh(new T.CylinderGeometry(.29,.24,.29,20),material('#bdb9a9'));pot.position.set(-.18,1.14,.17);stall.add(pot);
 for(let i=0;i<5;i++)oval(stall,-.21+Math.sin(i*2)*.15,1.29,.17+Math.cos(i*2)*.15,.089,.07,.068,'#ae6539');
 const steam=Array.from({length:4},()=>oval(stall,0,0,0,.09,.14,.1,'#ffefe4'));
 for(const p of steam){p.material.transparent=true;p.material.depthWrite=false}
 return function draw(s,place,zone,kiosk){
   for(const g of sets)g.visible=false;
   if(s.mode==='menu'||s.intro||s.lowQuality)return;
   const section=s.dist%320,t=s.time;
   function set(g,d,x,angle){
     if(d< -12||d>45)return false;
     g.visible=true;g.rotation.y=angle;place(g,d,x);return true;
   }
   if(kiosk.visible)set(queue,65.85-section,-5.42,.18);
   if(zone===0)set(fish,151-section,2.99,0);
   if([0,5,7].includes(zone)&&set(kids,254-section,-4.1,0)){
     const a=Math.sin(3.32*t);
     ball.position.set(.13*a,.19+.46*(1-a*a),a*1.53);ball.rotation.x=8*t;
     kickers.forEach((r,i)=>{r.getObjectByName('leg1_0').rotation.x=-.92*Math.pow(Math.max(0,i?a:-a),8)});
   }
   if(zone===3&&set(stall,164-section,4.03,-.77)){
     for(const [i,m] of steam.entries()){
       const u=(t*.69+i/4)%1;
       m.position.set(-.18+.07*Math.sin(t*5+i),1.38+.8*u,.23);m.material.opacity=.53*(1-u);
     }
   }
 };
}
