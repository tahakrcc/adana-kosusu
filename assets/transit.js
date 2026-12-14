// Vehicle positions use the near bumper as their origin. Geometry, contact
// tests and roof pickups share these dimensions, even at maximum boost.
const transit = window.adanaTransit = (() => {
  const roof=2.48, length=11, miniRoof=1.57, miniLength=5.6;
  const lines=['7/C','8/A','8/B'];
  const minibuses=['Cemalpaşa','İtimat','Şakirpaşa'];
  function plan(seed,index) {
    const random=randomStream((seed ^ Math.imul(index,0x91e10da5) ^ 0x87662)>>>0);
    const first=Math.floor(random()*3);
    const at=index*320+52+random()*9,side=random()<.5?-1:1;
    const numbers=[lines[first],lines[(first+1+Math.floor(random()*2))%3]];
    const chance=random();
    const lane=index===1?1:Math.floor(random()*3)-1;
    const miniLane=lane===0?side:random()<.55?0:-lane;
    const name=index===1?minibuses[0]:minibuses[Math.floor(random()*minibuses.length)];
    const offset=33+random()*5;
    return {at,lane,side,numbers,chance,miniLane,name,offset,
      vehicles:[
        {k:'otobüs',l:lane,start:at,end:at+length},
        {k:'dolmuş',l:miniLane,start:at+offset,end:at+offset+miniLength}
      ]};
  }
  function available(bus,zone){
    return zone===7 || ([3,4,5,12,13,14,15,16].includes(zone)&&bus.chance<.56);
  }
  function arrange(slots,bus,zone,version) {
    if(!available(bus,zone))return;
    const [coach,van]=bus.vehicles;
    const landingSpace = version >= 4 ? 27 : 17;
    const clear=[-1,0,1].find(l=>l!==coach.l&&l!==van.l);
    // Keep an alternative lane open, including during a kebab boost.
    for(let i=slots.length-1;i>=0;i--){
      const o=slots[i];
      if(o.position<coach.start-27||o.position>van.end+landingSpace)continue;
      if(o.obstacle || o.k==='coin')slots.splice(i,1);
      else o.l=clear;
    }
    const free=p=>!slots.some(o=>Math.abs(o.position-p)<1.45);
    for(let i=-5;i<=3;i++){
      const position=coach.start+i*2.4;
      if(free(position))slots.push({k:'coin',position,l:clear});
    }
    for(let i=4;i>=1;i--){
      const position=van.start-i*2.65;
      if(free(position))slots.push({k:'coin',position,l:van.l});
    }
    slots.push({k:'bilet',position:van.start+miniLength/2,l:van.l,deck:miniRoof});
  }
  function ride(dt,dz=0) {
    const bus=course.stops[Math.floor(dist/320)];
    run.bus=bus;
    if(bus?.legacy)return legacyTransit.ride(dt);
    if(bus&&!bus.rang&&dist>=bus.at-54){bus.rang=true;gameSound.ding()}
    if (run.flight) return;
    if (run.overBus && dist > run.overBus.end) run.overBus = null;
    const wasOn=run.boarded;
    run.boarded=false;
    const arc=Math.sin(Math.PI*jump/.78)*1.72;
    if(!jump)run.roofLeap=false;
    if(bus)for(const v of bus.vehicles){
      if(dist<v.start-.48 || dist>v.end)continue;
      const mini=v.k==='dolmuş';
      const top=mini ? miniRoof : roof;
      if (Math.abs(x-v.l)<.52 && (run.overBus===v || (run.second && run.air+arc >= top))) {
        // At low speed the second arc can end before the rear bumper.
        run.overBus = v;
        run.boarded = true;
        run.deck = Math.max(0, top - arc - run.air);
        run.dropSpeed = 0;
        break;
      }
      // Use the instant of crossing, not the last position of a slow frame.
      const over=Math.max(0,dist-v.start+.48);
      const crossing=over<dz;
      const remaining=jump>0?jump+(crossing?dt*over/dz:0):0;
      const vault=mini&&remaining>=.115&&remaining<=.67;
      const same=Math.abs(x-v.l)<.52;
      if(same && (wasOn||vault)){
        run.boarded=true;
        run.deck=run.roofLeap?miniRoof:Math.max(0,miniRoof-arc);
        run.dropSpeed=0;
        break;
      }
      if(same&&crossing){
        obstacle(v);
        if(mode!=='run'){
          // Keep the runner outside the front bumper on the impact frame.
          dist=v.start-.48;
          return;
        }
        // A shield or Dayı's tea saves the runner, never removes the vehicle.
        lane=x=v.l===0?-1:0;
      }else if((same||lane===v.l)&&!vault){
        // Block late swipes into the solid side without snapping through it.
        lane=v.l===0?(x<0?-1:1):0;
        if(same)x=v.l+Math.sign(lane-v.l)*.55;
      }
    }
    if(!run.boarded){
      run.dropSpeed+=dt*31;
      run.deck=Math.max(0,run.deck-run.dropSpeed*dt);
    }
    run.cameraY+=((run.boarded&&!run.overBus?miniRoof:run.deck)-run.cameraY)*Math.min(1,dt*7);
  }
  function message(){
    const b=run.bus;
    if(!b)return '';
    if(b.legacy)return legacyTransit.message();
    if (run.flight || run.overBus) return '';
    const d=b.at-dist;
    if(d>54)return '';
    if(d>-.48){
      if (run.tangerine && Math.abs(x-b.lane)<.52 && d/groundSpeed()<.84)
        return '↑↑ Çift zıpla!';
      const warning=Math.abs(x-b.lane)<.52
        ? ['Sağa kaç →','Şerit değiştir','← Sola kaç']
        : ['Sol şerit kapalı','Orta şerit kapalı','Sağ şerit kapalı'];
      return b.numbers[0]+' · '+warning[b.lane+1];
    }
    const ahead=d+b.offset;
    if(ahead<-.5)return '';
    const speed = groundSpeed();
    if(Math.abs(x-b.miniLane)<.52 && ahead/speed<.59)return '↑ Şimdi zıpla!';
    return b.name+' · '+['Sol','Orta','Sağ'][b.miniLane+1]+' şeritte zıpla ↑';
  }
  return {roof,length,miniRoof,miniLength,minibuses,plan,arrange,available,ride,message};
})();
