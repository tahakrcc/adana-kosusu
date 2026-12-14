// A run is reproducible from its seed and the exits the runner takes.
const zones = [
  'Taşköprü',
  'Kazancılar',
  'Büyük Saat',
  'Ziyapaşa',
  'Çakmak Caddesi',
  'Baraj Yolu',
  'Portakal Çiçeği',
  'Optimum AVM',
  'Narenciye Bahçeleri', 'Pamuk Tarlaları', 'Varda Köprüsü',
  'Menderes Sahili','Gazipaşa','Uğur Mumcu Meydanı','Dörtyol Ağzı','Adana Garı','Çukurova Üniversitesi',
];
const lanes = [-1, 0, 1];
const barriers = ['kasa', 'tente', 'araba', 'demirBank', 'adanaBank'];
const events = {
  melon: 'Karpuzlar dökülüyor!',
  convoy: 'Düğün konvoyu!',
  dance: 'Halay var!',
  dust: 'Halı silkeleniyor!',
  smoke: 'Mangal dumanı!',
  heat: 'Adana sıcağı!',
  derby: 'Derbi günü!',
  ice: 'Dondurmayı yakala!',
  chair: 'Dayı yola çıkıyor!', hose:'Hortuma dikkat!', motor:'Gardaş nereye böyle?',
  swarm:'Sivrisinek sürüsü!', harvest:'Traktör geliyor!',
  slipper:'Teyzenin terliği! Zıpla!', rain:'Su birikintisi! Zıpla!',drum:'Davul zurna • Altın sırayı yakala!',
};
const recipes = [
  ['kebap', 'şalgam', 'Acılı Menü'],
  ['şırdan', 'şalgam', 'Gece Mesaisi'],
  ['bici', 'muzlu süt', 'Buz Devri'],
  ['kebap', 'kebap', 'kebap', 'Cehennem Adana'],
];
function randomStream(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
const courseVersion = 8;
function difficulty(distance) {
  return distance / (distance + 1000);
}
function runSpeed(distance, boosted, version = courseVersion) {
  // Shared by movement and the dolmuş jump cue. Replays keep their original pace.
  // Keep obstacle generation independent of pace. Half the extra speed arrives by 600 m.
  let base;
  if (version >= 5) base = 12 + 24 * (distance / (distance + 600));
  else if (version === 4) base = 12 + 20 * difficulty(distance);
  else base = 12 + Math.min(10, distance / 140);
  return boosted ? Math.min(38, base * 1.65) : base;
}
function newCourse(seed = crypto.getRandomValues(new Uint32Array(1))[0], version = courseVersion) {
  const rng = randomStream(seed),
    curve = randomStream(seed ^ 0xaf621bbe);
  const pick = (values) => values[Math.floor(rng() * values.length)];
  const range = (a, b) => a + rng() * (b - a);
  const traffic=version===2?legacyTransit:transit;
  const stops=[], candidates=version===1?[1,2,3,4,5,6]:[1,2,3,4,5,6,7];
  if (version >= 6) candidates.push(8);
  if (version >= 7) candidates.push(9,10);
  if(version>=8)candidates.push(11,12,13,14,15,16);
  const rows = [],
    bends = [],
    routes = [0],
    exits = [],
    shows = [];
  let center = 0,
    nextBend = 38 + curve() * 112,
    block = 0;
  const tutorial = seed >= 2147483648;
  const order = tutorial ? ['melon'] : [];
  const bag = Object.keys(events).filter(k=>k!=='harvest').slice(order.length,version>=8?15:version>=7?12:8);
  while (bag.length) order.push(bag.splice(Math.floor(rng() * bag.length), 1)[0]);
  function buildBlock() {
    const base = block * 320;
    const left = block === 0 ? 1 : version >= 6 && block === 1 ? 8 : version>=7 && block===2 ? 10 : pick(candidates.filter((i) => i !== routes[block]));
    const right =
      block === 0 ? (version===1?2:7) : version>=7 && block===1 ? 9 : pick([0,...candidates].filter((i) => i !== left && i !== routes[block]));
    exits.push([left, right]);
    routes.push(left);
    const kind = order[block % order.length];
    const at = base + range(152, 177);
    const side = pick([-1, 1]);
    shows.push({ kind, at, side });
    const slots = [];
    function put(k, l, position, obstacle = false) {
      slots.push({ k, l, position, obstacle });
    }
    if(kind==='slipper'||kind==='rain'){
      put(kind,side,at,true);
      put(kind,0,at+15,true);
    }else if(kind==='drum'){
      for(let j=0;j<6;j++)put('coin',side,at-18+j*6);
    }else if (kind === 'melon') {
      put('karpuz', side, at, true);
      slots[0].truck = true;
      put('karpuz', 0, at + 10, true);
    } else if (kind === 'chair') {
      put('dayi',side,at,true);
    } else if (kind === 'convoy') {
      put('gelin', side, at, true);
      put('gelin', 0, at + 15, true);
    } else if (kind === 'dance') {
      put('halay', side, at, true);
      put('halay', 0, at, true);
    } else if (kind === 'ice') put('külah', side, at);
    else if (kind === 'derby') {
      for (let i = 0; i < 9; i++) put('coin', side, at + 2 * i);
    }
    // Keep the opening block and the fork clear of extra hazards.
    const level = version >= 4 ? difficulty(base) : 0;
    const first = block === 0 ? range(102, 114) : range(10, 30);
    const eventEnd = at + (level ? 40 : 30);
    const gap = () => range(29 - 5 * level, 46 - 16 * level);
    for (let p = base + first; p < base + 213; p += gap()) {
      if (block === 0 && p < 132) continue;
      if (p > at - 62 && p < eventEnd && ['melon', 'dance', 'convoy','chair','rain','slipper','drum'].includes(kind)) continue;
      if (slots.some((o) => Math.abs(o.position - p) < 5)) continue;
      const type = pick(barriers), occupied = pick(lanes);
      put(type, occupied, p, true);
      if (level && rng() < 0.62 * level) {
        // A second obstacle can always be jumped or ducked. One lane stays open.
        const extra = pick(lanes.filter(l => l !== occupied));
        put(pick(['kasa', 'tente', 'demirBank', 'adanaBank']), extra, p, true);
      }
    }
    function free(a, b) {
      return lanes.filter((l) => !slots.some((o) => o.l === l && o.position >= a - 3 && o.position <= b + 3));
    }
    if (kind === 'heat') put('bici', pick(free(at - 5, at - 5)), at - 5);
    const recipe = tutorial && block === 0 ? recipes[0] : pick(recipes);
    let p = base + range(21, 39);
    for (const food of recipe.slice(0, -1)) {
      const options = free(p, p);
      put(food, tutorial && block === 0 ? 0 : pick(options), p);
      p += range(20, 28);
    }
    for (const pos of [base + range(102, 115), base + range(206, 216), base + range(231, 244)]) {
      const options = free(pos, pos);
      if (options.length) put(pick(foods), pick(options), pos);
    }
    for (let start = base + range(6, 12); start < base + 297;) {
      const count = Math.floor(range(3, 8)),
        gap = range(1.85, 2.55);
      const end = start + (count - 1) * gap;
      const options = free(start, end);
      if (options.length) {
        const l = pick(options);
        for (let i = 0; i < count; i++) put('coin', l, start + i * gap);
      }
      start = end + range(6, 16);
    }
    if(version>=6 && block===0) scatterFruit(slots, seed, block, 0);
    if(version>=2 && block>0){
      const bus=traffic.plan(seed,block);
      // Never reuse the gameplay RNG for a branch-specific layout.
      bus.slots=slots;
      stops[block]=bus;
    }else rows.push(...slots.sort((a, b) => a.position - b.position));
    block++;
  }
  function extend(distance, items) {
    while (block * 320 < distance + 145) buildBlock();
    while (nextBend < distance + 180) {
      // Keep the exit clear for its automatic turn.
      if (nextBend % 320 > 192) nextBend = Math.ceil(nextBend / 320) * 320 + 72;
      if (nextBend % 320 < 56) nextBend += 56;
      if(version>=2 && nextBend>=320 && nextBend%320<120)
        nextBend+=120-nextBend%320;
      const end = nextBend + 62 + curve() * 23,
        offset = (curve() < 0.5 ? -1 : 1) * (12 + curve() * 6);
      bends.push({ start: nextBend, end, from: center, offset });
      center += offset;
      nextBend = end + 135 + curve() * 109;
    }
    // Reveal the chosen curve over the approach, including objects further ahead.
    for (const [i, bend] of bends.entries()) {
      if (!bend.turn || bend.offset === bend.turn) continue;
      const u = Math.max(0, Math.min(1, (distance - bend.start + 13) / 22));
      const target = bend.turn * u * u * (3 - 2 * u);
      const delta = target - bend.offset;
      bend.offset = target;
      for (let j = i + 1; j < bends.length; j++) bends[j].from += delta;
      center += delta;
    }
    while (bends.length > 1 && bends[1].start < distance - 24) bends.shift();
    while (rows.length && rows[0].position <= distance + 110) {
      const item = rows.shift();
      item.z = item.position - distance;
      items.push(item);
    }
  }
  function takeExit(index, selection) {
    const bus=stops[index+1];
    if(bus?.slots){
      const zone=routes[index+1], slots=bus.slots;
      delete bus.slots;
      if(zone===9){
        const e=shows[index+1];
        e.kind='harvest';
        for(let i=slots.length-1;i>=0;i--){
          const o=slots[i];
          if(o.obstacle && Math.abs(o.position-e.at)<64)slots.splice(i,1);
          else if(o.k==='kasa')o.k='bale';
        }
        slots.push({k:'tractor',l:e.side,position:e.at,obstacle:true},
                   {k:'bale',l:0,position:e.at+13,obstacle:true});
        for(let j=slots.length-1;j>=0;j--){
          const o=slots[j];
          if(!o.obstacle && Math.abs(o.position-e.at)<17 && o.l!==-e.side)slots.splice(j,1);
        }
      }
      traffic.arrange(slots, bus, zone, version);
      if(!traffic.available(bus,zone))stops[index+1]=null;
      if (version >= 6) scatterFruit(slots, seed, index+1, zone, stops[index+1]);
      // Reveal the block after the fork, including all rows in the lookahead.
      rows.push(...slots.sort((a,b)=>a.position-b.position));
    }
    const start = index * 320 + 284;
    const upcoming = bends.findIndex((b) => b.start >= start);
    const insert = upcoming === -1 ? bends.length : upcoming;
    const previous = bends[insert - 1];
    const from = previous ? previous.from + previous.offset : 0;
    bends.splice(insert, 0, { start, end: start + 68, from, offset: 0, turn: selection === 1 ? 12 : -12 });
  }
  return { seed, version, stops, bends, shows, exits, routes, extend, takeExit };
}
function extendCourse() {
  course.extend(dist, objects);
}
function newRun() {
  return {
    clock: 0,
    lemon:0, flight:0, tangerine:0, vitamin:0, air:0, second:0,
    fruitTimes:[-Infinity,-Infinity,-Infinity],
    deck:0, cameraY:0, dropSpeed:0, boarded:false, roofLeap:false, bus:null,
    close: 1.45,
    follow: 0,
    tea: true,
    slipper: true,
    small: 0,
    grace: 0,
    history: [],
    chain: 0,
    triple: 0,
    frozen: 0,
    inferno: 0,
    bonus: 0,
    collected: 0,
    combos: [],
    event: null,
    lastEvent: -1,
    cooled: false,
    exit: -1,
    turns: [],
    trace: [],
    nextSample: 0,
    sampleStep: 0.2,
    chase: 0,
    flash: 0,
    boostView: 0,
  };
}
let run = newRun();
function award(count) {
  coins += count;
  run.bonus += count;
}
function eat(food) {
  run.history.push(food);
  run.history = run.history.slice(-3);
  run.chain = 8;
  const match = recipes.find((r) => r.slice(0, -1).join('|') === run.history.slice(1 - r.length).join('|'));
  if (!match) return;
  const title = match.at(-1);
  if (title === 'Acılı Menü') boost += 2;
  if (title === 'Gece Mesaisi') run.triple = 6;
  if (title === 'Buz Devri') run.frozen = 4;
  if (title === 'Cehennem Adana') {
    run.inferno = 5;
    boost = 5;
  }
  run.history = [];
  run.chain = 0;
  run.combos.push(title);
  say(title + '!');
  gameSound.play('pickup', 1.22);
}
function hint() {
  if (run.triple) return '×3 kuruş · ' + Math.ceil(run.triple) + ' sn';
  if (run.frozen) return 'Buz Devri · ' + Math.ceil(run.frozen) + ' sn';
  if (run.inferno) return 'Cehennem Adana · ' + Math.ceil(run.inferno) + ' sn';
  if (run.chain) {
    const last = run.history.at(-1);
    if (run.history.slice(-2).join('|') === 'kebap|kebap')
      return '2 kebap + kebap · ' + Math.ceil(run.chain) + ' sn';
    const recipe = recipes.find((r) => r[0] === last);
    if (recipe) return last + ' + ' + recipe[1] + ' · ' + Math.ceil(run.chain) + ' sn';
  }
  return '';
}
function fixedTurn(i){
  return (Math.imul(course.seed ^ 0x17b3, 1664525)+Math.imul(i,1013904223))>>>31;
}
function updateRun(dt) {
  const index = Math.floor(dist / 320),
    local = dist % 320;
  const show = course.shows[index];
  run.clock += dt;
  run.follow += (x - run.follow) * Math.min(1, dt * 4);
  run.close = Math.min(5.5, run.close + dt * (boost ? 1.6 : 0.36));
  run.boostView += ((boost > 0 ? 1 : 0) - run.boostView) * Math.min(1, dt * 4);
  for (const key of ['chain', 'small', 'grace', 'triple', 'frozen', 'inferno', 'flash'])
    run[key] = Math.max(0, run[key] - dt);
  if (!run.chain) run.history.length = 0;
  if (run.clock >= run.nextSample) {
    // Thin the whole replay uniformly instead of dropping the end of a long run.
    if (run.trace.length >= 1800) {
      run.trace = run.trace.filter((_, i) => i % 2 === 0);
      run.sampleStep *= 2;
    }
    run.trace.push([
      Math.round(run.clock * 10),
      Math.round(dist * 10),
      Math.round(x * 100),
      Math.round(jump * 100),
      Math.round(slide * 100),
      Math.round((run.deck + run.air) * 100),
    ]);
    run.nextSample += run.sampleStep;
  }
  if (local >= 271 && run.exit !== index) {
    run.exit = index;
    const selection = (ghost?.turns?.[index] ?? (run.fixed ? fixedTurn(index) : lane === 1 ? 1 : 0));
    course.routes[index + 1] = course.exits[index][selection];
    run.turns.push(selection);
    // Turn the road automatically while the runner stays in the chosen lane.
    course.takeExit(index, selection);
  }
  if (dist >= show.at - 60 && run.lastEvent !== index) {
    run.lastEvent = index;
    run.event = show;run.rhythm=0;
    run.cooled = false;
    if(course.version>=7) window.cityPlay?.call(show.kind);
    if(course.version>=8)gameSound.event01?.(show.kind);
    if (show.kind === 'convoy') gameSound.horn();
    else gameSound.play('pickup', 0.76);
  }
  if (run.event && dist > run.event.at + 24) run.event = null;
  const event = run.event;
  const choices = course.exits[index];
  const warning = $('#warning');
  let message = '';
  if (local>215 && local<271 && run.fixed) message='Yarış rotası · '+zones[choices[fixedTurn(index)]];
  else if (local > 215 && local < 271 && ghost?.turns?.[index] !== undefined)
    message = 'Hayalet rotası · ' + zones[choices[ghost.turns[index]]];
  else if (local > 215 && local < 271) message = '← ' + zones[choices[0]] + '　 ' + zones[choices[1]] + ' →';
  else if (local >= 271 && local < 314) message = zones[course.routes[index + 1]] + ' yönü';
  else if (event) {
    message = events[event.kind];
    if (['melon', 'dance', 'convoy','chair','harvest'].includes(event.kind))
      message += event.side === 1 ? '  ← Sola geç' : '  Sağa geç →';
    if(event.kind==='heat'){
      run.temp=run.cooled?32:Math.min(course.version>=8?52:50,Math.floor(37+(dist-event.at+60)*.33));
      message=run.cooled?'32°C · Oh, serinledin!':run.temp+'°C · Bici biciyle serinle!';
    }
  }
  message=transit.message()||message;
  if (warning.textContent !== message) warning.textContent = message;
  const effect = event && !(event.kind === 'heat' && (run.cooled||run.temp<50)) ? event.kind : '';
  if ($('#weather').className !== effect) $('#weather').className = effect;
  const label = hint();
  if ($('#combo').textContent !== label) $('#combo').textContent = label;
}
function clearRunUI() {
  $('#warning').textContent = $('#combo').textContent = $('#pursuit').textContent = '';
  $('#weather').className = '';
}
