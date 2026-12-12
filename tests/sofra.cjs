const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const load = (name) => {
  const b = readFileSync(name);
  assert.equal(b.toString('ascii', 0, 4), 'glTF');
  assert.equal(b.readUInt32LE(8), b.length);
  const end = 20 + b.readUInt32LE(12);
  const doc = JSON.parse(b.subarray(20, end));
  const bin = b.subarray(end + 8);
  assert.equal(bin.length, doc.buffers[0].byteLength);
  return { doc, bin };
};
const { doc, bin } = load('art/raw/adana.glb');
const packed = load('assets/adana.glb');
assert.deepEqual(
  doc.nodes.map((n) => n.name),
  ['coin', 'kebap', 'salgam', 'sirdan', 'bici', 'muzluSut'],
);
assert.deepEqual(packed.doc.nodes, doc.nodes);
assert(packed.doc.extensionsRequired.includes('EXT_meshopt_compression'));
assert.equal(doc.images.length, 2);
const tex = doc.bufferViews[doc.images[0].bufferView];
assert.equal(bin.readUInt32BE(tex.byteOffset + 16), 1024);
assert.equal(bin.readUInt32BE(tex.byteOffset + 20), 512);
let right = -Infinity;
for (const o of doc.nodes) {
  const meshes = doc.meshes[o.mesh].primitives;
  assert.equal(meshes.length, 1);
  const [{ attributes: a, indices }] = meshes;
  const pos = doc.accessors[a.POSITION];
  assert(pos.count > 100 && pos.count < 65536);
  assert(pos.min[0] + o.translation[0] > right);
  assert(Math.abs(pos.min[1] + o.translation[1]) < 0.00001);
  right = pos.max[0] + o.translation[0];
  for (const key of ['POSITION', 'NORMAL', 'COLOR_0', 'TEXCOORD_0']) {
    const acc = doc.accessors[a[key]],
      view = doc.bufferViews[acc.bufferView];
    assert.equal(acc.count, pos.count);
    for (let i = 0; i < view.byteLength; i += 4) {
      let value = bin.readFloatLE(view.byteOffset + i);
      assert(Number.isFinite(value));
      if (key === 'TEXCOORD_0') assert(value >= 0 && value <= 1);
    }
  }
  const index = doc.accessors[indices],
    view = doc.bufferViews[index.bufferView];
  assert.equal(index.count % 3, 0);
  for (let i = 0; i < index.count; i++) assert(bin.readUInt16LE(view.byteOffset + i * 2) < pos.count);
}
const gallery = readFileSync('public/assets/sofra.html', 'utf8');
const bundle = gallery.match(/src="(world-[0-9a-f]+\.js)"/)[1];
assert(existsSync('public/assets/' + bundle));
assert(readFileSync('public/index.html', 'utf8').includes('assets/' + bundle));
for (const file of ['adana.glb', 'kurus.png'])
  assert(readFileSync('assets/' + file).equals(readFileSync('public/assets/' + file)));
console.log('6 models, single draw per model, UV, indices, texture, lineup and shared production bundle OK');
