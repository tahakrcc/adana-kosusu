// Neighbourhood voices use run distance, so pausing never queues a second call.
const neighbourhood=(()=>{
 const corner=document.querySelector('#streetCall'),text=corner.querySelector('span'),face=corner.querySelector('i');
 const calls=[
   ['Gardaş, elli kuruş versene!'],
   ['He komşum, dinliyorum!','Gel hele, buz gibi bici bici!'],
   ['Çaylar benden gardaş!',castLines[2][18]],
   ['Lülülü!',castLines[3][18]]
 ];
 let next=0,until=0,previous=-1,remaining=[];
 function hide(){corner.hidden=true;until=0}
 function reset(){
   hide();next=between(62,104);previous=-1;remaining=[];
 }
 function nextSpeaker(){
   if(!remaining.length)remaining=[0,1,2,3];
   const options=remaining.filter(id=>id!==previous);
   const id=choose(options);
   remaining.splice(remaining.indexOf(id),1);previous=id;return id;
 }
 function call(id,line,dist){
   face.style.backgroundPositionX=(id*100/3)+'%';
   text.textContent=line;corner.classList.toggle('right',Math.random()<.5);
   corner.hidden=false;
   until=dist+40;gameSound.voice(id,line);
 }
 function tick(dist){
   const station=course.routes[Math.floor(dist/320)]===0?dist%320:0;
   const water=Math.max(0,Math.min(1,(station-82)/13,(225-station)/13));
   gameSound.bridge(water);
   if(until&&dist>=until)hide();
   if(dist<next||gameSound.speaking())return;
   const id=nextSpeaker();
   call(id,choose(calls[id]),dist);
   next=dist+between(95,220);
 }
 return {reset,tick,hide};
})();
