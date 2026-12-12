import * as T from 'three';
import { writeFileSync } from 'node:fs';
import { artwork, milkPrint } from './atlas.js';
const { PI, sin, cos } = Math;
export const tau = 2 * PI;
let seed = 3407;
export const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const records = [];
let part;
export function start(name, roughness = 0.55, metallic = 0) {
  part = { name, roughness, metallic, pos: [], indices: [], uv: [], norm: [], col: [] };
  records.push(part);
}
// All subparts of a reward share a single draw call. UV coordinates are
// in image space (top left). Unprinted areas sample a white corner.
export function add(geo, color, at = [0, 0, 0], rotate = [0, 0, 0], uv) {
  const offset = part.pos.length / 3,
    c = new T.Color(),
    p = new T.Vector3(),
    n = new T.Vector3();
  const mat = new T.Matrix4().makeRotationFromEuler(new T.Euler(...rotate));
  const a = geo.attributes;
  for (let j = 0; j < a.position.count; j++) {
    p.fromBufferAttribute(a.position, j);
    n.fromBufferAttribute(a.normal, j);
    c.set(typeof color === 'function' ? color(p, n, j) : color);
    part.col.push(c.r, c.g, c.b);
    part.uv.push(...(uv ? uv(p, n, j) : [0.992, 0.015]));
    p.applyMatrix4(mat);
    n.transformDirection(mat);
    part.pos.push(at[0] + p.x, at[1] + p.y, at[2] + p.z);
    part.norm.push(n.x, n.y, n.z);
  }
  if (geo.index) for (const q of geo.index.array) part.indices.push(offset + q);
  else for (let j = 0; j < a.position.count; j++) part.indices.push(offset + j);
}
export function oval(color, at, size, rot = [0, 0, 0], seg = 10) {
  add(new T.SphereGeometry(1, seg, Math.max(4, Math.ceil(seg * 0.62))).scale(...size), color, at, rot);
}
export function ring(color, at, r, width, rot = [PI / 2, 0, 0], seg = 36) {
  add(new T.TorusGeometry(r, width, 6, seg), color, at, rot);
}
export function lathe(color, profile, at = [0, 0, 0], seg = 44, rot = [0, 0, 0]) {
  add(
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      seg,
    ),
    color,
    at,
    rot,
  );
}
export function pipe(color, points, r, n = 12, segs = 7) {
  const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  add(new T.TubeGeometry(path, n, r, segs, false), color);
}
export function block(color, at, size, rot) {
  add(new T.BoxGeometry(...size), color, at, rot);
}
export function grid(rows, cols, f, shade) {
  const v = [],
    idx = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      v.push(...f(i / rows, (j * tau) / cols, i, j));
      const n = i * (cols + 1) + j;
      if (i && j) idx.push(n - cols - 2, n - cols - 1, n, n, n - 1, n - cols - 2);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const a = geo.attributes.normal;
  for (let i = 0; i <= rows; i++) {
    const u = i * (cols + 1),
      n = new T.Vector3()
        .fromBufferAttribute(a, u)
        .add(new T.Vector3().fromBufferAttribute(a, u + cols))
        .normalize();
    a.setXYZ(u, n.x, n.y, n.z);
    a.setXYZ(u + cols, n.x, n.y, n.z);
  }
  add(geo, shade);
}
export function write() {
  const doc = {
    asset: { version: '2.0', generator: 'Adana Sofrası' },
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    materials: [],
    textures: [{ source: 0 },{source:1}],
    images: [],
    buffers: [],
    bufferViews: [],
    accessors: [],
  };
  const bins = [];
  let size = 0;
  function view(buf) {
    const id = doc.bufferViews.push({ buffer: 0, byteOffset: size, byteLength: buf.length }) - 1;
    const pad = (4 - (buf.length % 4)) % 4;
    bins.push(buf, Buffer.alloc(pad));
    size += buf.length + pad;
    return id;
  }
  doc.images.push({ mimeType: 'image/png', bufferView: view(artwork()) });
  doc.images.push({ mimeType: 'image/png', bufferView: view(milkPrint()) });
  function data(array, stride, index = false) {
    if (!array.every(Number.isFinite)) throw Error('Geometry error');
    const buf = index ? new Uint16Array(array) : new Float32Array(array);
    const entry = {
      componentType: index ? 5123 : 5126,
      bufferView: view(Buffer.from(buf.buffer)),
      count: buf.length / stride,
      type: stride === 1 ? 'SCALAR' : 'VEC' + stride,
    };
    if (stride === 3) {
      const box = new T.Box3().setFromArray(buf);
      entry.min = box.min.toArray();
      entry.max = box.max.toArray();
    }
    return doc.accessors.push(entry) - 1;
  }
  for (const [i, p] of records.entries()) {
    if (p.pos.length / 3 > 65535 || p.indices.some((j) => j >= p.pos.length / 3))
      throw Error('Invalid index');
    const attributes = {
      POSITION: data(p.pos, 3),
      NORMAL: data(p.norm, 3),
      COLOR_0: data(p.col, 3),
      TEXCOORD_0: data(p.uv, 2),
    };
    doc.materials.push({
      name: p.name,
      doubleSided: true,
      pbrMetallicRoughness: {
        baseColorTexture: { index: p.name==='muzluSut'?1:0 },
        metallicFactor: p.metallic,
        roughnessFactor: p.roughness,
      },
    });
    doc.meshes.push({
      name: p.name,
      primitives: [{ attributes, indices: data(p.indices, 1, true), material: i }],
    });
    // A spaced lineup on import. The game places each mesh in its own lane.
    doc.nodes.push({
      name: p.name,
      mesh: i,
      translation: [(i - (records.length-1)/2) * 1.18, -doc.accessors[attributes.POSITION].min[1], 0],
    });
    doc.scenes[0].nodes.push(i);
    console.log(p.name, p.pos.length / 3, 'vertices', p.indices.length / 3, 'triangles');
  }
  doc.buffers.push({ byteLength: size });
  const head = Buffer.from(JSON.stringify(doc)),
    json = Buffer.concat([head, Buffer.alloc((4 - (head.length % 4)) % 4, 32)]);
  const n = (i) => {
    const b = Buffer.alloc(4);
    b.writeUInt32LE(i);
    return b;
  };
  writeFileSync(
    'art/raw/adana.glb',
    Buffer.concat([
      Buffer.from('glTF'),
      n(2),
      n(28 + json.length + size),
      n(json.length),
      Buffer.from('JSON'),
      json,
      n(size),
      Buffer.from('BIN\0'),
      ...bins,
    ]),
  );
}
