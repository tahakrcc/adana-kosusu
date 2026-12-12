import * as T from 'three';
const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
const lerp=T.MathUtils.lerp;
export function makeOpening({stages,cast,tea,teaTop,box,material,signboard,cylinder,surface,shadowAt}){
 const [street,home,cafe,bath,shop]=stages;
 const ball=new T.SphereGeometry(1,14,10);
 function oval(g,c,x,y,z,w,h,d){
   const m=new T.Mesh(ball,material(c));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m;
 }
 const hand=(i,side)=>cast[i].limbs[side][1];
 const pack=new T.Group();hand(0,0).add(pack);pack.position.set(0,-.407,.03);
 cylinder(pack,0,0,0,.078,.032,.17,'#ffda83');
 for(let n=0;n<9;n++)oval(pack,'#352a26',.05*Math.sin(n*4),.08,n*.009-.03,.012,.019,.012);
 const coin=cylinder(street,0,0,0,.067,.067,.014,'#eaa33a');
 signboard(street,'ÇEKİRDEK',1.46,-.94,.92,.24,'#fff0c6','#b04728');street.children.at(-1).position.x=.96;
 // The doorway sits beside the window; the pan hides the actor crossing behind the wall.
 const door=new T.Group();home.add(door);door.position.set(1.92,0,.39);
 box(door,0,1,0,1.31,2.19,.08,'#295a56');
 box(door,0,1,.05,1.15,2.06,.08,'#292828');
 signboard(door,'01',2.21,.06,.28,.17,'#fff1bd','#2c6453');
 const cart=new T.Group();home.add(cart);
 box(cart,0,.4,0,.36,.57,.25,'#a22b30');
 for(let j=-2;j<=2;j++)box(cart,.066*j,.4,.129,.014,.55,.012,'#f6b06f');
 for(let j=-2;j<=2;j++)box(cart,0,.4+j*.11,.13,.36,.017,.01,'#f7dfac');
 for(const d of [-1,1]){
   box(cart,.155*d,.53,0,.019,.94,.02,'#ccc7ad');
   cylinder(cart,.193*d,.112,0,.106,.106,.05,'#363030').rotation.z=1.57;
 }
 box(cart,0,1,0,.34,.045,.04,'#452b28');
 for(let i=0;i<4;i++)oval(cart,i%2?'#dd6621':'#58832a',.11*Math.sin(i*4),.69,.07*Math.cos(i*4),.078,.067,.073);
 const rest=new T.Vector3(.6,.8,.29);
 const bill=new T.Group();cafe.add(bill);
 box(bill,0,0,0,.26,.33,.009,'#fbf1d3');
 signboard(bill,'HESAP',.106,.006,.232,.07,'#903519','#fff7d8');
 for(let i=0;i<4;i++)box(bill,-.02,-.045+i*.031,.01,.17,.006,.005,'#936854');
 signboard(bill,'₺ ₺ ₺',-.11,.008,.19,.058,'#883525','#f5eace');
 for(let j=0;j<6;j++){
   const tile=box(cafe,.68+j*.054,.816,.46,.051,.076,.024,'#fff1ce');
   oval(tile,j%2?'#1f4751':'#aa3220',tile.position.x,.83,.474,.009,.009,.006);
 }
 box(cafe,.825,.795,.49,.38,.019,.02,'#8f613a');
 for(let i=-4;i<6;i++)box(bath,0,1.45+i*.42,-1.079,6,.011,.019,'#c3e6dc');
 box(bath,-.56,1.59,-1.048,1.17,1.17,.06,'#efdfbe');
 box(bath,-.56,1.59,-1.01,1.09,1.09,.038,'#8aafb7');
 for(let i=0;i<2;i++)box(bath,-.78+i*.15,1.74,-.985,.073,.74,.015,'#bddde0').rotation.z=-.43;
 cylinder(bath,-.69,.39,-.27,.155,.19,.8,'#ebf0dd');
 oval(bath,'#faf5e8',-.69,.83,-.27,.427,.143,.324);
 box(bath,-.69,1,-.49,.046,.24,.046,'#bdb4a6');
 box(bath,-.69,1.13,-.42,.046,.04,.17,'#d4c9b5');
 const slipper=new T.Group();bath.add(slipper);
 oval(slipper,'#9c1918',0,0,0,.25,.048,.118);
 oval(slipper,'#ee4e35',.084,.05,0,.093,.09,.12);
 surface(shop,0,2,-1.2,12,4,.22,'#214345');
 for(let n=-6;n<=6;n++)box(shop,n*.28,1.24,-1.08,.26,2.43,.04,n%2?'#994534':'#ac513a');
 signboard(shop,'ADANA    •    KEBAP',2.23,-1.02,2.25,.36,'#ffeab5','#173739');
 box(shop,0,.89,.59,1.67,.22,.48,'#292527');
 for(const x of [-.73,.73])for(const z of [.42,.77])box(shop,x,.41,z,.045,.82,.045,'#363031');
 box(shop,0,.992,.59,1.58,.02,.42,'#ee5525');
 const flames=[];
 for(let n=-5;n<=5;n++){
   const x=n*.136;
   box(shop,x,1.041,.66,.015,.019,.79,'#8d897f');
   for(let j=0;j<4;j++)oval(shop,n%3===0?'#778534':'#94351c',x,1.045,.446+j*.093,.054,.056,.077);
   const m=new T.Mesh(new T.SphereGeometry(.088,9,8),new T.MeshBasicMaterial({color:n%2?0xff7c25:0xffd24b}));
   m.position.set(x,1,.53);shop.add(m);flames.push(m);
 }
 const fan=new T.Group();hand(4,0).add(fan);fan.position.set(0,-.42,0);
 box(fan,0,-.075,0,.035,.31,.032,'#936138');
 oval(fan,'#d19a56',0,-.29,0,.161,.18,.017);
 for(let n=-3;n<=3;n++)box(fan,n*.04,-.28,.018,.01,.24,.01,'#ad713e');
 const glow=new T.PointLight(0xff6f1e,1,2.7);glow.position.set(0,1.32,.56);shop.add(glow);
 shadowAt(shop,0,.02,1.3,.74);
 shadowAt(shop,0,.62,2.1,.63);
 function seatTea(t){
   const sip=Math.sin(ease(t,.01,.48)*Math.PI);
   tea.position.set(-.022,-.38,.019);
   hand(2,1).localToWorld(tea.position);
   tea.position.y-=.062;
   tea.position.lerp(rest,ease(t,.385,.49));
   tea.rotation.x=-sip*.44;
   teaTop.position.set(0,.164,0).applyEuler(tea.rotation).add(tea.position);
   teaTop.rotation.copy(tea.rotation);
 }
 function act(i,t,playing){
   const {model,limbs,torso}=cast[i],rise=ease(t,.39,.81),flinch=Math.sin(ease(t,.26,.69)*Math.PI);
   let aim=0;
   if(i===0){
     pack.visible=!model.userData.efe;
     if(model.userData.efe){coin.visible=false;return 0}
     const snack=playing?Math.sin(ease(t,0,.43)*Math.PI):0;
     limbs[1][0].rotation.x-=.4*snack;limbs[1][1].rotation.x-=1.27*snack;
     limbs[1][1].rotation.z=-.37-.37*snack;
     pack.rotation.x=1.2;
     coin.visible=playing&&t>.26&&t<.9;
     coin.rotation.x=1.57+t*21;coin.position.set(.34+t*.18,.75+Math.sin((t-.26)*4.9)*.96,.51);
     torso.rotation.y+=.63*flinch;
   }else if(i===1){
     const pan=ease(t,.34,.7);
     aim=1.92*pan;
     const leave=ease(t,.65,.97);
     model.position.set(t<.51?-.4*pan:1.92,0,t<.51?-.55*pan:.55+leave*.68);
     model.visible=t<.46||t>.57;
     model.rotation.y+=leave*.74;
     cart.position.set(-1.1+4.15*t,0,1.11);cart.rotation.z=.15;cart.rotation.y=-.45;
     limbs[1][0].rotation.z+=.46*Math.sin(t*21)*(1-rise);
     torso.rotation.x+=.24*flinch;
   }else if(i===2){
     const sip=playing?Math.sin(ease(t,.01,.48)*Math.PI):0;
     limbs[1][1].rotation.x-=1.01*sip;
     limbs[1][0].rotation.z-=.58*sip;
     bill.visible=playing&&t>.23;
     bill.position.set(.85,.953,.32);
     bill.scale.setScalar(ease(t,.23,.36));bill.rotation.z=.13*Math.sin(10*t);
     torso.rotation.z=.19*flinch;model.position.x=-rise*.29;
   }else if(i===3){
     slipper.visible=playing;slipper.position.set(-2.77+5.41*t,1.84+.125*Math.sin(5*t),.37);
     slipper.rotation.z=t*17;slipper.rotation.x=.6;
     const duck=Math.sin(ease(t,.32,.69)*Math.PI);
     torso.rotation.x+=.81*duck;
     for(const [j,[arm,elbow,hip,knee,foot]] of limbs.entries()){
       hip.rotation.x=-1.2*duck;knee.rotation.x=1.86*duck;foot.rotation.x=-.66*duck;
       elbow.rotation.z=(j?-1:1)*(.76-.63*duck);arm.rotation.z*=.4+duck;
     }
   }else{
     const fire=playing?Math.sin(ease(t,.21,.79)*Math.PI):0;
     glow.intensity=.42+fire*4.3;
     for(const [n,f] of flames.entries()){
       f.scale.y=(.12+fire*(.68-.08*Math.abs(n-5)))*(.9+.19*Math.sin(t*61+n*3));
       f.position.y=1.016+f.scale.y*.32;f.scale.y*=5.9;f.rotation.z=.24*Math.sin(n+t*17);
       f.material.color.setHSL(.047+.042*Math.sin(n+32*t),1,.56);
     }
     limbs[0][0].rotation.x=-.62-.41*Math.sin(29*t)-fire*.46;
     limbs[0][1].rotation.x=-.62;fan.rotation.x=.27;
     limbs[1][0].rotation.x=-.41-fire*.91;limbs[1][1].rotation.x=-.63-fire;
     torso.rotation.x=.12-fire*.49;
     model.position.x=rise*.65;
   }
   if(playing){
     for(const [j,[arm,elbow,hip,knee,foot]] of limbs.entries()){
       const stride=Math.sin(t*22)*(j?1:-1);
       hip.rotation.x=lerp(hip.rotation.x,-stride*.54,rise);hip.rotation.z*=1-rise;
       knee.rotation.x=lerp(knee.rotation.x,.12+.61*Math.max(0,stride),rise);
       foot.rotation.x=-(knee.rotation.x+hip.rotation.x);
       arm.rotation.x=lerp(arm.rotation.x,.62*stride,rise);
       elbow.rotation.x=lerp(elbow.rotation.x,-.95,rise);
     }
     model.rotation.y+=.85*ease(t,.74,1);torso.rotation.x=lerp(torso.rotation.x,.18,rise);
   }
   return aim;
 }
 act.seatTea=seatTea;
 return act;
}
