// A small glTF writer for this rig. Geometry is in centimetres in the workshop.
import * as T from 'three';
import { readFileSync, writeFileSync } from 'node:fs';
export function save(name, roots, lineup = false) {
  const buffers = [];
  let offset = 0;
  const doc = {
    asset: { version: '2.0', generator: 'Adana Karakter Atölyesi' },
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    buffers: [],
    bufferViews: [],
    accessors: [],
    materials: [],
    images: [],
    textures: [{ source: 0 }],
  };
  const push = (list, x) => list.push(x) - 1;
  function view(b) {
    const byteOffset = offset;
    const pad = (4 - (b.length % 4)) % 4;
    buffers.push(b, Buffer.alloc(pad));
    offset += b.length + pad;
    return push(doc.bufferViews, { buffer: 0, byteLength: b.length, byteOffset });
  }
  doc.images.push({
    bufferView: view(readFileSync('art/tailor/' + (lineup ? 'mahalle' : name) + '.jpg')),
    mimeType: 'image/jpeg',
  });
  for (const [key, m, r] of [
    ['portrait', 0, 0.9],
    ['weave', 0, 0.81],
    ['hardware', 0.32, 0.34],
  ]) {
    const pbrMetallicRoughness = { metallicFactor: m, roughnessFactor: r };
    if (!doc.materials.length) pbrMetallicRoughness.baseColorTexture = { index: 0 };
    doc.materials.push({ name: key, pbrMetallicRoughness, doubleSided: true });
  }
  if (lineup) {
    doc.images.push({ bufferView: view(readFileSync('art/tailor/usta.jpg')), mimeType: 'image/jpeg' });
    doc.textures.push({ source: 1 });
    const mat = structuredClone(doc.materials[0]);
    mat.name = 'usta';
    mat.pbrMetallicRoughness.baseColorTexture.index = 1;
    doc.materials.push(mat);
  }
  function encode(array, n, idx = false) {
    if (!array.every(Number.isFinite)) throw Error('Invalid data');
    const a = idx ? new Uint16Array(array) : new Float32Array(array);
    const item = {
      bufferView: view(Buffer.from(a.buffer)),
      componentType: idx ? 5123 : 5126,
      type: n === 1 ? 'SCALAR' : 'VEC' + n,
      count: a.length / n,
    };
    if (n === 3) {
      const box = new T.Box3().setFromArray(a);
      item.min = box.min.toArray();
      item.max = box.max.toArray();
    }
    return push(doc.accessors, item);
  }
  function add(p, chef = false) {
    const node = { name: p.name, translation: p.at.map((x) => x * 0.01) };
    const id = push(doc.nodes, node);
    if (p.children.length) node.children = p.children.map((child) => add(child, chef));
    if (p.tag) node.extras = p.tag;
    if (p.v.length) {
      if (p.v.length / 3 > 65535) throw Error('Split ' + p.name);
      const pos = encode(
        p.v.map((x) => x * 0.01),
        3,
      );
      const attributes = { POSITION: pos, NORMAL: encode(p.n, 3) };
      if (p.mat === 0) {
        attributes.TEXCOORD_0 = encode(p.uv, 2);
        attributes.TEXCOORD_1 = encode(p.kit, 2);
      } else attributes.COLOR_0 = encode(p.colors, 3);
      node.mesh = push(doc.meshes, {
        name: p.name,
        primitives: [
          { attributes, material: chef && p.mat === 0 ? 3 : p.mat, indices: encode(p.idx, 1, true) },
        ],
      });
    }
    return id;
  }
  doc.scenes[0].nodes = roots.map((root) => add(root, lineup && root.name === 'usta'));
  doc.buffers.push({ byteLength: offset });
  const header = Buffer.from(JSON.stringify(doc)),
    json = Buffer.concat([header, Buffer.alloc((4 - (header.length % 4)) % 4, 32)]);
  const num = (x) => {
    let b = Buffer.alloc(4);
    b.writeUInt32LE(x);
    return b;
  };
  const glb = Buffer.concat([
    Buffer.from('glTF'),
    num(2),
    num(28 + offset + json.length),
    num(json.length),
    Buffer.from('JSON'),
    json,
    num(offset),
    Buffer.from('BIN\0'),
    ...buffers,
  ]);
  writeFileSync('art/raw/' + name + '.glb', glb);
  console.log(name, doc.nodes.length, 'joints and parts', glb.length, 'bytes');
}
export class Part {
  constructor(parent, name, at = [0, 0, 0], mat = 0) {
    Object.assign(this, { name, at, mat, children: [], v: [], n: [], uv: [], kit: [], idx: [], colors: [] });
    if (parent) parent.children.push(this);
  }
  add(geo, color, at = [0, 0, 0], scale = [1, 1, 1], rotation = [0, 0, 0]) {
    const c = new T.Color(color),
      m = new T.Matrix4().compose(
        new T.Vector3(...at),
        new T.Quaternion().setFromEuler(new T.Euler(...rotation)),
        new T.Vector3(...scale),
      );
    const base = this.v.length / 3;
    geo.applyMatrix4(m);
    const { position, normal } = geo.attributes;
    this.v.push(...position.array);
    this.n.push(...normal.array);
    for (let i = 0; i < position.count; i++) this.colors.push(c.r, c.g, c.b);
    if (geo.index) for (const index of geo.index.array) this.idx.push(base + index);
    else for (let i = 0; i < position.count; i++) this.idx.push(base + i);
  }
  normals() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.v, 3));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    this.n = Array.from(g.attributes.normal.array);
  }
}
