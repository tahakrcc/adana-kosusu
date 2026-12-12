const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const read = (f) => fs.readFileSync(__dirname + '/../' + f, 'utf8');
const code = read('art/seyhan.js');
const bend = code
  .slice(code.indexOf('export function streetBends'), code.indexOf('export function riverTexture'))
  .replace('export ', '');
const source = ['citrus','transit-v2', 'transit', 'course'].map((n) => read('assets/' + n + '.js')).join('\n');
const { newCourse, streetBends } = vm.runInNewContext(source + '\n' + bend + '\n({newCourse,streetBends})', {
  window: {},
  foods: ['kebap', 'şalgam', 'şırdan', 'bici', 'muzlu süt'],
});
let crossings = 0,
  early = 0,
  late = 0;
for (let seed = 1; seed <= 500; seed++) {
  const c = newCourse(Math.imul(seed, 2654435761) >>> 0),
    items = [];
  for (let i = 0; i < 8; i++) {
    const at = i * 320;
    c.extend(at + 60, items);
    const zone = (d) => c.routes[Math.floor(d / 320)];
    const original = JSON.stringify(c.bends);
    const bends = streetBends(c.bends, zone);
    assert.equal(JSON.stringify(c.bends), original);
    if (zone(at) === 0) {
      crossings++;
      for (const b of bends) {
        assert(b.end <= at + 86 || b.start >= at + 222);
        if (!b.turn && b.start >= at && b.start < at + 86) early++;
        if (!b.turn && b.start >= at + 222 && b.start < at + 284) late++;
      }
    }
    bends.forEach((b, j) => {
      if (b.turn || zone(b.start) !== 0) assert.equal(b, c.bends[j]);
      if (j)
        assert(b.start >= bends[j - 1].end, JSON.stringify({ bends, original, seed, at, routes: c.routes }));
    });
    c.extend(at + 271, items);
    const choice = (i + seed) % 2;
    c.routes[i + 1] = c.exits[i][choice];
    c.takeExit(i, choice);
  }
}
assert(early && late && crossings > 500);
console.log(crossings + ' crossings, straight deck, preserved exits and replay data OK');
