const paints={cream:['Porselen','#ebe6cf',0],red:['Vişne','#af1836',90],blue:['Elektrik','#167ba2',90],black:['Gece','#222837',120]};
function garagePage(body){
 const angle=run.previewCar?.angle??.98;
 const car=player.car,kit=player.owned.includes('trackKit');
 run.previewCar={...car,color:paints[car.paint][1],kit,preview:true,angle};

 const headline=line(body,'Şahin','h3');line(headline,'Rekor '+(gameStorage.getItem('01.stars')||0)+' / 12','small');
 const row=line(body,'','div');row.className='plateRow';line(row,'TR','b');
 const plate=fieldV2(row,'01 ABC 01',10);plate.value=car.plate;
 plate.setAttribute('aria-label','Adana plakası');
 const normalized=()=>plate.value.trim().toUpperCase().replace(/\s+/g,' ');
 const hint=line(body,'');hint.className='hint01';hint.setAttribute('aria-live','polite');
 plate.oninput=()=>preview(paint);
 const save=async(id)=>{
   player=await api('garage',{plate:normalized(),previousPlate:car.plate,platePrice:car.platePrice,paint:id,price:paints[id][2]});
   balance();if(body.dataset.view==='garage')openPage('garage');
 };
 let paint=car.paint;
 const apply=button('Kaydet',()=>save(paint));
 row.append(apply);
 const palette=line(body,'','div');palette.className='paints';
 function preview(id){
   paint=id;
   run.previewCar.color=paints[id][1];
   const value=normalized(),valid=/^01 [A-Z]{1,3} [0-9]{2,4}$/.test(value);
   const changing=value!==car.plate;
   run.previewCar.plate=valid?value:car.plate;
   const cost=(player.owned.includes('paint_'+id)?0:paints[id][2])+(changing?car.platePrice:0);
   hint.textContent=!valid?'Örnek plaka: 01 TK 01':changing?
     'Özel plaka 500 ₺. '+car.plate+' boşa çıkacak.':'Plakan sana özel. Değiştirmek 500 ₺.';
   for(const el of palette.children)el.setAttribute('aria-pressed',String(el.dataset.paint===id));
   apply.disabled=!valid||cost>player.coins;
   apply.textContent=!valid?'Geçersiz':apply.disabled?'Bakiye az':cost?'Al · '+(cost/2)+' ₺':'Kaydet';
 }
 for(const [id,[name,color,cost]] of Object.entries(paints)){
   const b=button('',()=>preview(id));b.dataset.paint=id;
   b.style.setProperty('--paint',color);line(b,name,'span');
   line(b,car.paint===id?'Kayıtlı':!cost||player.owned.includes('paint_'+id)?'Sende':currency(cost),'small');
   palette.append(b);
 }
 preview(paint);

 if(kit)line(body,'✓ Altın jant ve kanat takılı');
 else {
   const buy=button('Altın jant + kanat   •   75 ₺',async()=>{
     player=await api('tuning',{price:150});balance();if(body.dataset.view==='garage')openPage('garage')
   });
   buy.disabled=player.coins<150;body.append(buy);
 }
 body.append(button('Sürüşe başla  ·  15 sn  ›',()=>{
   gameSound.unlock();gameSound.horn();home();panel.hidden=true;mode='drive';$('main').dataset.state='drive';
   dist=x=age=lane=0;course=newCourse(12001);course.extend(320,[]);
   run=newRun();run.drive={...car,kit,color:paints[car.paint][1],points:0,speed:0,velocity:0,follow:0,yaw:0,lean:0,throttle:0};
   // Space targets in time, with at most one lane change between them.
   let target=0;
   objects=Array.from({length:12},(_,i)=>{
     if(i && (target===0||Math.random()>.22))target=target===0?(Math.random()<.5?-1:1):0;
     return {k:'coin',l:target,z:driveDistance(1.85+i*1.15)+2,high:true}
   });
   $('#driveInfo').hidden=false;driveTick(0);
 }));
}
let dragCar;
canvas.addEventListener('pointerdown',e=>{
 if(run.previewCar)dragCar={id:e.pointerId,x:e.clientX,angle:run.previewCar.angle}
});
canvas.addEventListener('pointermove',e=>{
 if(run.previewCar&&dragCar?.id===e.pointerId)run.previewCar.angle=dragCar.angle+(e.clientX-dragCar.x)*5/Math.max(280,W)
});
canvas.addEventListener('lostpointercapture',()=>dragCar=null);
document.querySelectorAll('#wheel01 button').forEach((b,i)=>b.onclick=()=>action(i?'ArrowRight':'ArrowLeft'));
function driveDistance(t){return 24*(t+2*Math.expm1(-t/2))}
function driveTick(dt){
 age+=dt;
 const d=run.drive,t=Math.min(15,Math.max(0,age-1.5)),step=Math.min(t,dt),old=dist,oldX=x;
 dist=driveDistance(t);d.speed=24*(1-Math.exp(-t/2));d.throttle=t>0?Math.exp(-t/2):0;
 // Exact critically damped lateral spring, including mid-turn reversals.
 const k=12,delta=x-lane,v=d.velocity+k*delta,decay=Math.exp(-k*step);
 x=lane+(delta+v*step)*decay;
 d.velocity=(d.velocity-k*v*step)*decay;
 d.follow+=(x-d.follow)*(1-Math.exp(-10*step));
 d.yaw=-Math.atan2(1.75*d.velocity,Math.max(16,d.speed))*.68;
 d.lean+=(d.velocity/4.5-d.lean)*(1-Math.exp(-14*step));
 gameSound.motor(Math.floor(age*8),d.speed);gameSound.score(13);
 for(const o of objects){
   const z=o.z;o.z-=dist-old;
   if(z>2&&o.z<=2){
     const at=oldX+(x-oldX)*(z-2)/(dist-old);
     if(Math.abs(o.l-at)<.55){d.points++;o.gone=true;gameSound.play('coin')}
   }
 }
 objects=objects.filter(o=>!o.gone&&o.z>-6);
 $('#speed01').textContent=Math.round(d.speed*3.6)+' km/sa';
 $('#stars01').textContent=d.points+' / 12';
 $('#time01').textContent=t===0?'Hazır':Math.ceil(15-t)+' sn';
 if(t>=15)finishDrive(false);
}
function finishDrive(cancel){
 if(mode!=='drive')return;
 const points=run.drive.points;
 if(!cancel)gameStorage.setItem('01.stars',String(Math.max(points,+gameStorage.getItem('01.stars')||0)));
 $('#driveInfo').hidden=true;enterLobby();openPage('garage');
 if(!cancel)notice(points+' / 12 topladın!');
}
