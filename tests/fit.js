// Exercise the same articulated models and wardrobe code that the game renders.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { motion } from '../art/motion.js';
import { addWardrobe, wearSignature } from '../art/wardrobe.js';

const roots = [];
for (const name of ['mahalle', 'usta']) {
  const bytes = readFileSync('art/raw/' + name + '.glb'),
    end = 20 + bytes.readUInt32LE(12);
  const doc = JSON.parse(bytes.subarray(20, end).toString());
  const data = (id) => {
    const a = doc.accessors[id],
      start = end + 8 + doc.bufferViews[a.bufferView].byteOffset;
    const count = a.count * { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type];
    const values =
      a.componentType === 5123
        ? new Uint16Array(bytes.buffer, bytes.byteOffset + start, count)
        : new Float32Array(bytes.buffer, bytes.byteOffset + start, count);
    assert(values.every(Number.isFinite));
    return values;
  };
  function read(index) {
    const node = doc.nodes[index],
      o = new T.Group();
    o.position.fromArray(node.translation);
    o.name = node.name;
    o.userData = { ...node.extras };
    if (node.mesh !== undefined) {
      const { attributes: a, indices } = doc.meshes[node.mesh].primitives[0];
      const points = data(a.POSITION).length / 3;
      assert(points > 0 && data(indices).every((index) => index < points));
      for (const id of Object.values(a)) {
        assert.equal(doc.accessors[id].count, points);
        data(id);
      }
      if (o.userData.surface) assert.equal(doc.accessors[a.TEXCOORD_1].type, 'VEC2');
    }
    for (const child of node.children || []) o.add(read(child));
    return o;
  }
  roots.push(...doc.scenes[0].nodes.map(read));
}
assert.deepEqual(
  roots.map((o) => o.name),
  ['genc', 'teyze', 'dayi', 'hamam', 'usta'],
);
const actors = roots.map((r, i) => {
  assert.equal(r.userData.hero, i);
  const joints = (joint) =>
    [-1, 1].map((s) => {
      const part = r.getObjectByName(joint + s + '_' + i);
      assert(part);
      return part;
    });
  const limbs = joints('arm').map((arm, n) => [arm, ...['leg', 'knee', 'foot'].map((k) => joints(k)[n])]);
  const elbows = joints('elbow');
  joints('hand').forEach((hand, n) => assert.equal(hand.parent, elbows[n]));
  const torso = new T.Group();
  torso.position.y = 0.84;
  r.add(torso);
  for (const child of [...r.children])
    if (child !== torso && !limbs.some(([, hip]) => hip === child)) torso.attach(child);
  return { r, torso, limbs, elbows };
});
const items = addWardrobe(actors);
const animate = motion({
  actors,
  material: (color) => new T.MeshBasicMaterial({ color }),
  catalog: { coin: new T.Group() },
});
let checks = 0;
for (const [id, { r, torso }] of actors.entries()) {
  const key = ['cap01', 'flowers', 'samovar', 'wings', 'pepper'][id];
  assert.deepEqual(Object.keys(items[id]).sort(), [key, 'scarf', 'pack'].sort());
  for (const selection of [key, 'scarf', 'pack', '']) {
    wearSignature(r, selection);
    for (const [item, obj] of Object.entries(items[id])) assert.equal(obj.visible, item === selection);
    for (const [jump, fall, gag, crouch] of [
      [0, 0, 0, 0],
      [0, 0, 0, 0.5],
      [0, 0, 0, 1],
      [0.39, 0, 0, 0],
      [0, 0.3, 0, 0],
      [0, 1.42, 0, 0],
      [0, 1.42, 1, 0],
      [0, 1.42, 2, 0],
    ]) {
      const s = { id, time: 1.3, jump, fall, x: 0, lane: 0, run: { gag } };
      animate(s, false, jump, crouch);
      r.updateMatrixWorld(true);
      r.traverse((part) => assert(part.matrixWorld.elements.every(Number.isFinite), part.name));
      const inv = torso.matrixWorld.clone().invert();
      for (const obj of Object.values(items[id])) {
        const pos = new T.Vector3().setFromMatrixPosition(obj.matrixWorld).applyMatrix4(inv);
        assert(pos.distanceTo(new T.Vector3(0, -0.84, 0)) < 1e-6);
      }
      checks++;
    }
  }
}
console.log('Wardrobe and motion checks passed:', checks);
