// Separate random stream so fruit placement cannot change traffic or obstacle rolls.
const fruits = ['limon', 'portakal', 'mandalina'];
function scatterFruit(slots, seed, index, zone, stop) {
  const rng = randomStream(seed ^ Math.imul(index + 7, 0x4d95ba91));
  const orchard = zone === 8;
  const count = orchard ? 6 : 3;
  const base = index * 320;
  for (let i = 0; i < count; i++) {
    const roll = rng();
    let k = roll < .2 ? 'portakal' : roll < .6 ? 'limon' : 'mandalina';
    if (orchard && i < 3) k = ['mandalina', 'limon', 'portakal'][i];
    if (!index && i === 0 && seed >= 2147483648) k = 'mandalina';
    for (let attempt = 0; attempt < 24; attempt++) {
      const position = base + 36 + (i + .08 + .78 * rng()) * (252 / count);
      const l = Math.floor(rng()*3)-1;
      if (stop?.vehicles.some(v => position > v.start - 9 && position < v.end + 6)) continue;
      if (slots.some(o => o.l === l && Math.abs(o.position - position) < (o.obstacle ? 9 : o.k === 'coin' ? 2 : 5))) continue;
      slots.push({ k, l, position });
      break;
    }
  }
}
function groundSpeed() {
  return runSpeed(dist, boost > 0, course.version) * (run.lemon > 0 ? .65 : run.wet ? .78 : 1);
}
function collectFruit(kind) {
  const id = fruits.indexOf(kind);
  const line = castLines[runner.selectedIndex][22+id];
  gameSound.play(['drink','pickup','spice'][id]);
  gameSound.voice(runner.selectedIndex, line);
  say(line);
  if (id === 0) run.lemon = 4;
  if (id === 1) {
    run.launchY = run.deck + run.air + Math.sin(Math.PI * jump / .78) * 1.72;
    run.air = run.launchY;
    run.flight = 6;
    run.nextSky = dist + 12;
    run.skyLane = lane;
    run.skyIndex = 0;
    run.deck = jump = slide = run.second = run.cameraY = 0;
    run.boarded = false;
  }
  if (id === 2) run.tangerine = 10;
  run.fruitTimes[id] = run.clock;
  if (run.fruitTimes.every(t => run.clock - t <= 30)) {
    run.vitamin = 5;
    run.fruitTimes.fill(-Infinity);
    run.combos.push('Vitamin Bombası');
    gameSound.ding();
  }
}
function runnerJump() {
  if (run.flight) return;
  if (!jump) {
    run.roofLeap = run.boarded && !run.bus?.legacy;
    slide = 0;
    jump = .78;
    window.story?.talk(13 + (Math.random() < .5 ? 1 : 0), true);
  } else if (run.tangerine && !run.second) {
    run.launchY = Math.sin(Math.PI * jump / .78) * 1.72;
    run.second = 1;
    jump = .78;
    gameSound.play('pickup', 1.35);
  }
}
function tickFruit(dt) {
  for (const key of ['lemon','tangerine','vitamin']) run[key] = Math.max(0,run[key]-dt);
  if (run.second && !jump) run.second = 0;
  run.air = run.second ? run.launchY * jump / .78 + 1.53 * Math.sin(Math.PI * jump / .78) : 0;
  if (!run.flight) return;
  run.flight = Math.max(0, run.flight - dt);
  const u = Math.min(1, (6-run.flight)/.65, run.flight/.65);
  const ease = u*u*(3-2*u);
  run.air = 4.55*ease + (run.flight > 5 ? run.launchY*(1-ease) : 0);
  // Bring the runner down in a clear lane, accounting for the full vehicle length.
  if (run.flight <= .65) {
    const until = groundSpeed() * run.flight;
    const clear = l => !objects.some(o => o.obstacle && o.scatter === undefined && o.l === l &&
        o.z > until - 7 && o.z < until + 12) &&
      !course.stops[Math.floor((dist+until)/320)]?.vehicles.some(v =>
        v.l === l && v.end >= dist+until-7 && v.start <= dist+until+12);
    if (!clear(lane)) lane = [0,-1,1].find(clear) ?? lane;
  }
  if (!run.flight) {
    run.grace = Math.max(run.grace, .6);
    for (const o of objects) if (o.sky) o.gone = true;
  }
}
function skyCoins() {
  if (!run.flight) return;
  const ahead = Math.min(50, (run.flight-.42)*groundSpeed());
  while (run.nextSky <= dist+ahead) {
    const row = Math.floor(run.skyIndex/6);
    const l = [run.skyLane,run.skyLane === 0 ? 1 : 0,run.skyLane,run.skyLane === 0 ? -1 : 0][row%4];
    objects.push({k:'coin', sky:true, l, position:run.nextSky, z:run.nextSky-dist, deck:4.55});
    run.skyIndex++;
    run.nextSky += run.skyIndex%6 ? 2.7 : 8;
  }
}
function fruitHud() {
  const bar = $('#fruitBar');
  const active = [];
  if (run.lemon) active.push('Limon −%35 · '+Math.ceil(run.lemon)+' sn');
  if (run.flight) active.push('Uçuş · '+Math.ceil(run.flight)+' sn');
  if (run.tangerine) active.push('Çift zıpla ↑↑ · '+Math.ceil(run.tangerine)+' sn');
  if (run.vitamin) active.push('Vitamin Bombası ×3 · '+Math.ceil(run.vitamin)+' sn');
  const recent = run.fruitTimes.filter(t => run.clock - t <= 30);
  if (recent.length === 2 && !run.vitamin) {
    const missing = fruits[run.fruitTimes.findIndex(t => run.clock-t>30)];
    active.push('2/3 · '+missing+' topla · '+Math.ceil(30-run.clock+Math.min(...recent))+' sn');
  }
  const label = active.join('   ');
  if (bar.textContent !== label) bar.textContent = label;
  const banner = $('#vitamin');
  const show = run.vitamin > 3.35;
  if (banner.hidden === show) banner.hidden = !show;
}
