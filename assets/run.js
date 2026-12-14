const chaseLines = [
  'Gardaş, hesabı kim ödeyecek?',
  'Şırdanın parası nerede?',
  'Dur hele, terliğim nerede?',
  'Gardaş, üstünü unuttun!',
];
const roleNames = ['Kebapçı', 'Şırdancı', 'Teyze', 'Esnaf'];
function hud() {
  fruitHud();
  const meters = $('#meters'),
    money = $('#money');
  if (meters.dataset.value !== String(Math.floor(dist))) {
    meters.dataset.value = Math.floor(dist);
    meters.textContent = meters.dataset.value + ' m';
  }
  if (money.dataset.value !== String(coins)) {
    money.dataset.value = coins;
    money.textContent = currency(coins);
  }
  const zone = course.routes[Math.floor(dist / 320)];
  const zoneLabel =
    zone === 0
      ? dist % 320 < 89
        ? 'Seyhan kıyısı'
        : dist % 320 < 219
          ? 'Taşköprü'
          : 'Yüreğir'
      : zones[zone];
  if ($('#zone').textContent !== zoneLabel) $('#zone').textContent = zoneLabel;
}
function end() {
  if (mode !== 'falling') return;
  mode = 'over';
  gameSound.quietVoice();
  $('main').dataset.state = 'over';
  $('#toMenu').hidden = false;
  $('#skip').hidden = true;
  record = Math.max(record, player.best);
  const best=Math.floor(dist)>record;
  $('#info').textContent=Math.floor(dist).toLocaleString('tr-TR')+' m   ·   +'+currency(coins);
  $('h1').textContent=best?'Yeni rekor!':roleNames[run.chase]+' yakaladı!';
  record = Math.max(record, Math.floor(dist));
  panel.hidden = false;
  $('#quip').textContent = '';
  $('#start').textContent = 'Tekrar koş';
  $('#share').hidden = false;
  $('#share').disabled = true;
  bankRun();
  finishDuel();
  window.clips?.finish();
  if (!instagram && !isInstalled() && !gameStorage.getItem('adana.installHint') &&
      (installPrompt || appleMobile || /Android/i.test(navigator.userAgent))) {
    $('#installHint').hidden = false;
    gameStorage.setItem('adana.installHint', 'shown');
  }
}
function crash() {
  neighbourhood.hide();
  clearRunUI();
  gameSound.bridge(0);
  mode = 'falling';
  fall = 0;
  boost = spice = slide = 0;
  $('#pause').hidden = true;
  $('#skip').hidden = false;
  const line = window.story?.crashLine(runner.selectedIndex) || heroes[runner.selectedIndex][1];
  say(line);
  gameSound.play('impact');
  gameSound.voice(runner.selectedIndex, line);
}
function obstacle(o) {
  if (run.flight || (run.second && run.air + 1.72*Math.sin(Math.PI*jump/.78) > 2.5)) return;
  const jumping = jump > 0.1 && jump < 0.69;
  const low = ['slipper','kasa', 'demirBank', 'adanaBank', 'karpuz','bale'].includes(o.k);
  if ((low && !o.truck && jumping) || (o.k === 'tente' && (slide > 0 || run.small)) || run.grace) return;
  if(o.k==='rain'){
    if(!jumping){run.wet=1.6;gameSound.play('drink',.7);say('Ayakkabılar su aldı!')}
    return
  }
  if (run.frozen && low) {
    o.scatter = 0;
    gameSound.play('break');
    return;
  }
  if (shield) {
    gameSound.play('break');
    say('Buz çatladı!');
    shield = '';
    o.scatter = 0;
    return;
  }
  if (runner.selectedIndex === 1 && run.slipper && o.k === 'kasa') {
    run.slipper = false;
    o.scatter = 0;
    say('Terliği yedin!');
    gameSound.play('impact');
    return;
  }
  if (runner.selectedIndex === 2 && run.tea) {
    run.tea = false;
    run.grace = 2;
    o.scatter = 0;
    say('Bir çay daha!');
    gameSound.play('drink');
    return;
  }
  crash();
}
function hit(o) {
  if (o.gone || !!o.sky !== !!run.flight) return;
  if (fruits.includes(o.k)) return collectFruit(o.k);
  if (o.obstacle) {
    obstacle(o);
    return;
  }
  if(o.deck && !o.sky && !run.boarded)return;
  if(o.k==='bilet'){
    if(!run.bus?.legacy||jump>.09 && jump<.70){award(6);gameSound.ding();say('Aktarma! +3 ₺')}
    return;
  }
  if (o.k === 'coin') {
    if (o.high && !o.attracted && jump < 0.12) return;
    window.flyCoin?.(o);
    if(run.event?.kind==='drum' && o.l===run.event.side && Math.abs(o.position-run.event.at)<=18 && (run.rhythm||0)<6){award(1);run.rhythm=(run.rhythm||0)+1;gameSound.event01('beat')}
    coins++;
    run.collected++;
    if (run.triple || run.vitamin) award(2);else if(run.festival)award(1);
    if (runner.selectedIndex === 0 && run.collected % 10 === 0) award(1);
    gameSound.play('coin', 1 + (coins % 4) * 0.025);
    return;
  }
  const cue = {
    kebap: 'fire',
    şalgam: 'drink',
    bici: 'shield',
    şırdan: 'spice',
    'muzlu süt': 'pickup',
    külah: 'pickup',
  };
  gameSound.play(cue[o.k]);
  switch (o.k) {
    case 'külah':
      award(6);
      say('Yakaladım! +3 ₺');
      return;
    case 'muzlu süt':
      coins += 2;
      say('Kazım Büfe’den muzlu süt! +1 ₺');
      break;
    case 'kebap':
      boost = runner.selectedIndex === 4 ? 6 : 5;
      say('Yandım anam!');
      break;
    case 'şalgam':
      for (const v of objects)
        if (v.z > 0 && v.z < 45 && v.obstacle && v.scatter === undefined) v.scatter = 0;
      say('Yol açıldı!');
      break;
    case 'şırdan':
      spice = 6;
      say('Bol kimyon! Kuruşlar buraya!');
      break;
    case 'bici':
      shield = 'bici';
      run.cooled = true;
      say('Gül şuruplu buz kalkanı!');
      break;
  }
  eat(o.k);
  window.story?.talk(8+['kebap','şalgam','bici','şırdan','muzlu süt'].indexOf(o.k));
}
function stepRun(dt) {
  run.wet=Math.max(0,(run.wet||0)-dt);
  age += dt;
  const dz = dt * groundSpeed();
  dist += dz;
  x += (lane - x) * Math.min(1, dt * 15);
  jump = Math.max(0, jump - dt);
  slide = Math.max(0, slide - dt);
  boost = Math.max(0, boost - dt);
  spice = Math.max(0, spice - dt);
  speech -= dt;
  if (speech <= 0) $('#quip').textContent = '';
  if (run.clock > 3.15 && $('#pursuit').textContent) $('#pursuit').textContent = '';
  tickFruit(dt);
  const beforeTraffic=dist;
  transit.ride(dt,dz);
  if(mode!=='run'){
    for(const o of objects)o.z-=dz+(dist-beforeTraffic);
    hud();
    return;
  }
  updateRun(dt);
  window.story?.progress();
  neighbourhood.tick(dist);
  gameSound.score(course.routes[Math.floor(dist / 320)]);
  for (const o of objects) {
    const oldZ=o.z;
    o.z -= dz;
    // Moving hazards accelerate toward the player, independently of the frame rate.
    if(course.version>=7 && (o.k==='tractor'||o.k==='karpuz'&&!o.truck)){
      const progress=Math.max(0,Math.min(1,(54-(o.position-dist))/48));
      o.z=o.position-dist-progress*(o.k==='tractor'?10:13);
    }
    if (o.gone || !!o.sky !== !!run.flight) continue;
    if (o.scatter !== undefined) {
      o.scatter += dt;
      continue;
    }
    if (o.k === 'coin' && !!o.deck===run.boarded && spice > 0 && o.z >= -dz && o.z < 7 && Math.abs(o.l - x) <= 1.12) o.attracted = true;
    if (o.k === 'tente' && runner.selectedIndex === 3 && Math.abs(o.l - x) < 0.6 && o.z < 8 && o.z > 0)
      run.small = 0.75;
    const contact = o.k==='tractor'?1.8:o.obstacle ? 0.65 : 0;
    if (oldZ <= contact || o.z > contact) continue;
    const gap = Math.abs(o.l - x);
    if (o.attracted || gap < 0.52) {
      hit(o);
      o.gone = !o.obstacle;
      if (mode !== 'run') break;
    } else if (o.obstacle && gap < 0.74) {
      run.close = Math.max(1.38, run.close - 2);
      if (!objects.some((v) => v.obstacle && v.z > 1 && v.z < 16)) run.flash = 0.3;
      say('Teğet geçtin!');
    }
  }
  objects = objects.filter((o) => !o.gone && o.z > -12 && !(o.scatter > 1.2));
  extendCourse();
  skyCoins();
  hud();
}
let lastPaint=-100;
function frame(t) {
  if(document.hidden){prev=t;requestAnimationFrame(frame);return}
  if((mode==='menu'||mode==='paused'||mode==='over')&&t-lastPaint<31){requestAnimationFrame(frame);return}
  lastPaint=t;
  const dt = Math.min(0.05, (t - prev) / 1000);
  prev = t;
  if(mode==='drive')driveTick(dt);else if (mode === 'intro') story.tick(dt);
  else if (mode === 'run') stepRun(dt * (run.flash && !reducedMotion ? 0.65 : 1));
  else if (mode === 'falling') {
    fall += dt;
    window.story?.caught();
    if (fall >= 3.42 && (fall>=4.26||!gameSound.speaking())) end();
  }
  if (window.paintWorld && W && H) {
    const outfit=outfitForFrame();
    window.paintWorld({
      w: W,
      h: H,
      mode,
      intro: window.story?.clip,
      time: mode === 'menu' ? t / 1000 : age,
      dist,
      x,
      lane,
      jump,
      slide,
      boost,
      spice,
      shield,
      fall,
      id: run.guest?.hero ?? window.story?.clip?.id ?? runner.selectedIndex,
      speaking: gameSound.speaking(),
      preview: castPreview,
      legend: run.guest ? "" : castPreview>=0 ? previewLegend : player?.legend,
      champion:run.champion,
      items: objects,
      bends: course.bends,
      peers: visiblePeers(),
      equipped: outfit.equipped,
      jersey: outfit.jersey,
      fitting: fittingRoom,
      transit,
      run,
      routes: course.routes,
      exits: course.exits,
      inferno: run.inferno,
      lowQuality,
      reducedMotion,
    });
  }
  requestAnimationFrame(frame);
}
function start() {
  $('#installHint').hidden = true;
  if (mode !== 'paused') {
    clearRunUI();
    neighbourhood.reset();
    dist = coins = lane = x = boost = spice = jump = slide = fall = age = speech = 0;
    shield = '';
    objects = [];
    run = newRun();
    run.fixed=!!competition.fixed;
    run.champion=competition.champion;
    run.festival=competition.festival;run.sponsor=competition.sponsor;run.flag=competition.flag;
    run.guest=competition.guest;
    course = newCourse(runSeed,runVersion);
    window.clips?.reset();
    extendCourse();
    hud();
  }
  const resume=mode==='paused';
  mode = 'run';
  $('main').dataset.state = 'run';
  $('#share').hidden = true;
  $('#toMenu').hidden = true;
  panel.hidden = true;
  $('#pause').hidden = false;
  $('#quip').textContent = '';
  if(resume)window.clips?.resume();
  if(!resume){
    if(competition.code){run.chase=[0,3,3,2,1][runner.selectedIndex];$('#pause').hidden=true}
    else story.reset(runner.selectedIndex);
    if(player.legend && mode==='run')cityPlay.call(player.legend);
    if(run.festival)say(run.festival+' • 2 kat para!');
  }
}
function pause() {
  if (mode !== 'run') return;
  if(competition.code){if(document.hidden){crash();end()}return}
  neighbourhood.hide();
  gameSound.stop();
  mode = 'paused';
  $('main').dataset.state = 'paused';
  panel.hidden = false;
  $('#pause').hidden = true;
  $('h1').textContent = 'Mola';
  $('#toMenu').hidden=false;
  $('#info').textContent = Math.floor(dist).toLocaleString('tr-TR')+' m  ·  '+currency(coins);
  $('#start').textContent = 'Devam et';
}
$('#skip').onclick = () => mode==='intro'?story.finishIntro():end();
$('#start').onclick = () => begin();
$('#pause').onclick = pause;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause();
    gameSound.stop();
  }
});
