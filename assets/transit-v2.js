// Only for replaying shared Duraklar v2 races with their original geometry.
// World units and route generation are shared by the renderer and simulation.
const legacyTransit = window.legacyTransit = (() => {
  const ramp=9, roof=2.48, length=11, link=2, span=2*ramp+2*length+link;
  const lines=['7/C','8/A','8/B'];
  function plan(seed,index) {
    const random=randomStream((seed ^ Math.imul(index,0x91e10da5) ^ 0x87662)>>>0);
    const first=Math.floor(random()*3);
    return {legacy:true,at:index*320+52+random()*9, lane:random()<.5?-1:1,
      numbers:[lines[first],lines[(first+1+Math.floor(random()*2))%3]],chance:random()};
  }
  function available(bus,zone){
    return zone===7 || ([3,4,5].includes(zone)&&bus.chance<.56);
  }
  function level(u){return roof*Math.max(0,Math.min(1,u/ramp,(span-u)/ramp))}
  function arrange(slots,bus,zone) {
    if(!available(bus,zone))return;
    const {lane:l,at}=bus;
    // The first zone choice is locked before these rows reach the player.
    for(let i=slots.length-1;i>=0;i--){
      const o=slots[i],u=o.position-at;
      if(u< -13||u>span+12)continue;
      if(o.obstacle||o.k==='coin'&&(o.l===l||slots.some(food=>!food.obstacle&&food.k!=='coin'&&Math.abs(food.position-o.position)<1.2)))slots.splice(i,1);
      else if(o.l===l)o.l=0;
    }
    for(let u=2;u<span;u+=2.5){
      if(Math.abs(u-span/2)<2.5)continue;
      slots.push({k:'coin',position:at+u,l,deck:level(u)});
    }
    slots.push({k:'bilet',position:at+span/2,l,deck:roof,high:true});
  }
  function ride(dt) {
    const bus=course.stops[Math.floor(dist/320)];
    run.bus=bus;
    const u=bus?dist-bus.at:Infinity;
    if(bus&&u>=-54&&u<0&&!bus.rang){bus.rang=true;gameSound.ding()}
    const h=level(u);
    if(h>.66 && !run.boarded && lane===bus.lane){
      // A late swipe hits the side rail. Stay in the clear ground lane.
      lane=0;
      if(x*bus.lane>0)x=0;
    }
    run.boarded=h>0 && Math.abs(x-bus.lane)<.54 && (run.boarded||h<=.66);
    if(run.boarded){run.deck=h;run.dropSpeed=0}
    else{
      run.dropSpeed+=dt*31;
      run.deck=Math.max(0,run.deck-run.dropSpeed*dt);
    }
    run.cameraY+=(run.deck-run.cameraY)*Math.min(1,dt*9);
  }
  function message(){
    if(!run.bus)return '';
    const {at,numbers,lane}=run.bus;
    if(dist<at-54||dist>at+span)return '';
    if(dist<at+2)return numbers[0]+' · '+(lane>0?'Rampa sağda →':'← Rampa solda');
    if(run.boarded && dist<at+span/2)return '↑ Altın bilete zıpla!';
    return '';
  }
  return {ramp,roof,length,link,span,level,plan,arrange,available,ride,message};
})();
