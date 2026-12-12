const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = ['citrus','transit-v2', 'transit', 'course'].map(name =>
  fs.readFileSync(__dirname + '/../assets/' + name + '.js', 'utf8')).join('\n');
const { newCourse, runSpeed, courseVersion } = vm.runInNewContext(
  source + '\n({newCourse, runSpeed, courseVersion})',
  {window: {}, foods: ['kebap', 'şalgam', 'şırdan', 'bici', 'muzlu süt']},
);
assert.equal(courseVersion, 7);
assert.equal(runSpeed(0, false), 12);
assert.equal(runSpeed(600, false), 24);
assert.equal(runSpeed(1000, false), 27);
assert.equal(runSpeed(1000, true), 38);
assert.equal(runSpeed(0, false, 4), 12);
let previous = 0;
for (const distance of [0,100,320,640,1000,1400,2000,3000,5000,10000,50000]) {
  const speed = runSpeed(distance, false, courseVersion);
  const boost = runSpeed(distance, true, courseVersion);
  const v4 = 12 + 20 * (distance / (distance + 1000));
  assert.equal(runSpeed(distance, false, 4), v4);
  assert.equal(runSpeed(distance, true, 4), Math.min(38, 1.65 * v4));
  assert(speed < 36 && (distance === 0 || speed > v4));
  assert(speed > previous && speed < boost && boost <= 38);
  previous = speed;
  for (const version of [1,2,3]) {
    const old = 12 + Math.min(10, distance / 140);
    assert.equal(runSpeed(distance, false, version), old);
    assert.equal(runSpeed(distance, true, version), old * 1.65);
  }
}
const seeds = 400, blocks = 20;
const counts = Array(blocks).fill(0);
for (let n = 1; n <= seeds; n++) {
  const seed = Math.imul(n, 2654435761) >>> 0;
  const track = newCourse(seed), items = [], old = [];
  track.extend(271, items);
  newCourse(seed, 3).extend(271, old);
  const previous=[];newCourse(seed,6).extend(271,previous);
  assert.deepEqual(previous.filter(o => !["limon","mandalina","portakal"].includes(o.k)), old);
  for (let b = 0; b < blocks; b++) {
    const base = 320*b;
    track.extend(base + 271, items);
    const selection = (n+b)%2;
    track.routes[b+1] = track.exits[b][selection];
    track.takeExit(b, selection);
    const obstacles = items.filter(o => o.obstacle);
    counts[b] += obstacles.length;
    for (const item of items) {
      assert([-1,0,1].includes(item.l));
      assert(item.position >= base && item.position < base + 320);
    }
    const bus = track.stops[b];
    if (bus) {
      const [coach, van] = bus.vehicles;
      assert(obstacles.every(o => o.position < coach.start-27 || o.position > van.end+27));
    }
    for (const obstacle of obstacles) {
      assert(obstacle.position < base+213);
      // Even at full boost a 24 m window must have a lane passable without a jump.
      const window = obstacles.filter(o => o.position >= obstacle.position && o.position < obstacle.position+24);
      assert(new Set(window.map(o => o.l)).size < 3, JSON.stringify({seed,b,window}));
    }
    items.length = 0;
  }
}
const mean = (a,b) => counts.slice(a,b).reduce((x,y)=>x+y,0)/(b-a)/seeds;
assert(mean(1,4) > mean(0,1));
assert(mean(6,10) > mean(1,4));
assert(mean(15,20) > mean(6,10));
console.log(seeds*blocks, 'blocks with an open lane, average barriers:', [mean(0,1),mean(1,4),mean(6,10),mean(15,20)].map(x=>x.toFixed(2)));
const cities=new Set(),shows=new Set();
for(let n=0;n<90;n++){
  const c=newCourse(n),items=[];
  for(let i=0;i<12;i++){
    const at=i*320+271,side=n%2;
    c.extend(at,items);
    const zone=c.routes[i+1]=c.exits[i][side];
    c.takeExit(i,side);
    cities.add(zone);
    shows.add(c.shows[i].kind);
    if(i===1)assert.deepEqual([...c.exits[i]],[8,9]);
    if(i===2)assert.equal(c.exits[i][0],10);
    if(c.routes[i]===9){
      for(const k of ['tractor','bale'])assert(items.some(o=>o.k===k && o.position>=i*320));
    }
  }
}
assert.equal(cities.size,11);
assert.equal(shows.size,13);
console.log('11 districts, 13 events, cotton field obstacles and Varda exit OK');
