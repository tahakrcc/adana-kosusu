import * as T from 'three';
const ease=(u,a,b)=>T.MathUtils.smoothstep(u,a,b),mix=T.MathUtils.lerp;
// cadence, reach, arm drive, lean, sway, jump knee, slide depth, twist
const styles=[
 [14,.81,.76,.13,.055,1.13,1.86,.24],
 [14.6,.62,.46,.06,.094,.97,1.74,-.24],
 [11.6,.69,.56,.18,.072,.88,1.68,.15],
 [16.1,.84,.87,.20,.13,1.38,1.98,-.33],
 [12.7,.77,.64,.14,.062,1.18,1.77,.29]
];
const shoe=new T.Vector3();
export function motion({actors,box,material,catalog}){
 const ball=new T.SphereGeometry(1,16,10);
 function oval(g,c,x,y,z,w,h,d){
   const m=new T.Mesh(ball,material(c));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m;
 }
 const terlik=new T.Group();actors[1].elbows[0].add(terlik);terlik.position.set(0,-.382,0);
 oval(terlik,'#b53326',0,-.095,0,.066,.144,.024);
 oval(terlik,'#ed6c49',0,-.18,.02,.068,.053,.042);
 const feelers=actors[3].torso.children.filter(o=>o.geometry?.type==='TubeGeometry');
 const token=catalog.coin.clone(true);actors[0].elbows[1].add(token);token.position.set(0,-.467,0);token.scale.setScalar(.22);
 const glass=new T.Group();actors[2].elbows[1].add(glass);glass.position.set(0,-.39,.05);
 oval(glass,'#8f3120',0,0,0,.049,.084,.049);
 const pepper=new T.Group();actors[4].elbows[1].add(pepper);pepper.position.set(0,-.48,0);
 oval(pepper,'#be2613',0,0,0,.049,.124,.047);
 oval(pepper,'#47803b',0,-.135,0,.021,.035,.018);
 oval(pepper,'#b8200e',.018,.105,0,.029,.071,.03).rotation.z=-.35;

 return function animate(s,menu,lift,crouch){
   const i=s.id,{r,torso,limbs,elbows}=actors[i];
   for(const a of actors)a.r.visible=a.r===r;
   const [freq,reach,drive,lean,sway,kick,fold,twist]=styles[i];
   const entry=s.intro?ease(s.intro.t,.72,1):1;
   const phase=s.intro?entry*9.42478:s.time*freq;
   const glide=s.run.flight?ease(s.run.air,0,3):0;
   const sour=s.run.lemon&&!s.reducedMotion?ease(s.run.lemon,2.75,3.6):0;
   const flying=Math.max(glide,Math.sin(Math.PI*s.jump/.78));
   const stride=menu||s.fall?0:Math.sin(phase)*(1-flying)*(1-crouch);
   const caught=ease(s.fall,.68,1.44),gag=s.run.gag||0;
   const flail=Math.sin(s.fall*9+i);
   const turn=menu?(s.fitting?(s.fitting.back?Math.PI+.34:-.34):.10*Math.sin(phase*.055)):Math.PI*(.24+.76*entry);
   r.scale.setScalar(s.run.small&&!menu?.52:1);
   r.rotation.set(0,turn+twist*crouch,(s.x-s.lane)*.16,'YXZ');
   r.position.set(s.x*1.75,0,0);
   torso.rotation.set(menu?.016*Math.sin(s.time*1.7):lean+.055*Math.abs(stride)+(.38+lean)*crouch+.14*flying,
      stride*(.095+sway)+twist*crouch,menu?.014*Math.sin(s.time*1.76):sway*stride);
   torso.rotation.x+=.35*glide+.24*sour;
   torso.rotation.z+=sour*.085*Math.sin(s.time*21);
   terlik.visible=!menu;terlik.rotation.x=.63*stride+flail*caught;
   for(const ant of feelers)ant.rotation.x=.024*stride;
   token.visible=i===0&&caught>.2&&gag===0;
   glass.visible=i===2&&caught>.2&&gag===0;
   pepper.visible=i===4&&caught>.2&&gag===1;
   const tumble=ease(s.fall,0,.56);
   if(s.fall){
     const side=[1,-1,1,-1,1][i]*(gag===1?-1:1);
     r.rotation.y=Math.PI+side*1.05*tumble+side*1.89*caught;
     r.rotation.x=-tumble*(1.48-caught*.98);
     r.rotation.z=side*tumble*(.19+.19*gag)*(1-.77*caught);
     torso.rotation.x=tumble*(.14+caught*(gag===2?.68:.46));
     torso.rotation.y=caught*(twist+.1*flail);
     r.position.z=.75*tumble+.78*caught;
   }
   for(const [j,[arm,hip,knee,foot]] of limbs.entries()){
     const sign=j?1:-1,step=stride*sign;
     arm.rotation.set(menu?0:.16+step*drive-crouch*(j?.81:.45)-flying*(j?.95:.22),0,sign*((i===3?.21:.06)+.16*crouch+flying*sway*4));
     elbows[j].rotation.set(menu?-.06:-.72-.19*step-.46*crouch-(i===2?.24:0),0,sign*-.055);
     hip.rotation.set(-step*reach-(menu?0:.13)-flying*(j?kick:.22)-crouch*(fold+(j?-.14:.11)),0,sign*(crouch*.19+flying*.07));
     knee.rotation.x=menu?0:.19+.78*Math.max(0,step)+crouch*(j?2.07:2.17)+flying*(j?.96:1.31);
     if(glide){
       arm.rotation.z=mix(arm.rotation.z,sign*1.24,glide);
       arm.rotation.x=mix(arm.rotation.x,-.18,glide);
       elbows[j].rotation.x=mix(elbows[j].rotation.x,-.28,glide);
       hip.rotation.x=mix(hip.rotation.x,.14+sign*.09,glide);
       knee.rotation.x=mix(knee.rotation.x,.45+sign*.15,glide);
     }
     let wave=0;
     if(s.fall){
       wave=[.36,.63,.22,.94,.53][i]*flail;
       arm.rotation.x=-tumble*(.94+wave*.35)-caught*(j?(.55+.38*gag+wave):-.83);
       arm.rotation.z=sign*(.13+.46*tumble+.25*wave);
       elbows[j].rotation.x=-.62-caught*(j?.55:.15);
       hip.rotation.x=-tumble*(j?.28:.1)-caught*(j?1.62:1.05);
       hip.rotation.z=sign*.21*tumble;
       knee.rotation.x=tumble*(.27+caught*(j?1.3:.35));
     }
     if(caught>0){
       // Offer a coin or tea, protest, or check the head after a tumble.
       const offer=gag===0,protest=gag===1;
       if(offer){
         arm.rotation.x=mix(arm.rotation.x,j?-1.19:-.01,caught);
         arm.rotation.z=mix(arm.rotation.z,j?.63:-.38,caught);
         elbows[j].rotation.x=mix(elbows[j].rotation.x,j?-.54:-.18,caught);
       }else if(protest){
         arm.rotation.z+=sign*caught*(.44+wave*.54);
         arm.rotation.x-=caught*(j?.09:.58);
       }else if(j){
         arm.rotation.x=mix(arm.rotation.x,-1.19,caught);
         arm.rotation.z=mix(arm.rotation.z,.31,caught);
         elbows[j].rotation.set(-1.2-.97*caught,0,-.78*caught);
       }
       if(i===1&&!j)arm.rotation.x-=caught*(1.28+.39*flail);
       if(i===3)arm.rotation.z+=sign*.32*flail*caught;
     }
     foot.rotation.x=-(knee.rotation.x+hip.rotation.x)*(.65+.35*crouch);
   }
   let soleY=Infinity;
   for(const [,,,foot] of limbs){
     foot.localToWorld(shoe.set(0,-.143,.06));soleY=Math.min(soleY,shoe.y);
   }
   r.position.y=lift-soleY+(.031+sway*.12)*Math.abs(stride);
   if(s.fall)r.position.y=mix(r.position.y,.17-Math.cos(r.rotation.x)*.96,tumble)+.085*Math.sin(tumble*Math.PI);
 };
}
