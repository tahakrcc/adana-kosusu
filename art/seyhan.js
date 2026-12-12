import * as T from 'three';
const pi = Math.PI,
  sides = [-1, 1],
  span = 136 / 14;
const unit = new T.BoxGeometry(),
  orb = new T.IcosahedronGeometry(1, 0);
const plaster = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.89, flatShading: true });
// Bake static details into one buffer per reusable building or bridge span.
export function batch() {
  const positions = [],
    colors = [],
    indices = [],
    v = new T.Vector3(),
    m = new T.Matrix4(),
    q = new T.Quaternion(),
    c = new T.Color();
  function part(g, col, x, y, z, w = 1, h = 1, d = 1, rx = 0, ry = 0, rz = 0) {
    const start = positions.length / 3;
    q.setFromEuler(new T.Euler(rx, ry, rz, 'YXZ'));
    m.compose(v.set(x, y, z), q, new T.Vector3(w, h, d));
    const p = g.attributes.position;
    c.set(col);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m);
      positions.push(v.x, v.y, v.z);
      const fade = 0.69 + 0.31 * T.MathUtils.smoothstep(v.y, -0.18, 2.7);
      colors.push(c.r * fade, c.g * fade, c.b * fade);
    }
    if (g.index) for (const i of g.index.array) indices.push(start + i);
    else for (let i = 0; i < p.count; i++) indices.push(start + i);
  }
  const box = (...a) => part(unit, ...a);
  function finish() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return new T.Mesh(g, plaster);
  }
  return { box, part, finish };
}

export function stones(g, n) {
  let seed = 51;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#81786e';
  g.fillRect(0, 0, n, n);
  function slab(x, y, w, h, t) {
    g.fillStyle = 'rgb(' + [t + 4, t + 1, t - 4].join(',') + ')';
    g.beginPath();
    g.roundRect(x + 0.9, y + 1, w - 1.8, h - 2, 2 + rand() * 4);
    g.fill();
    g.fillStyle = '#fff5d965';
    g.fillRect(x + 4, y + 1, w - 8, 1.6);
    g.fillStyle = '#42331e38';
    g.fillRect(x + 4, y + h - 3, w - 8, 1.7);
  }
  for (let row = 0; row < 16; row++) {
    const y = row * 64;
    for (const side of [0, 1]) {
      slab(side * (n - 44), y, 44, 64, 120 + rand() * 24);
      slab(44 + side * (n - 130), y, 42, 64, 142 + rand() * 20);
    }
    let start = 86;
    for (let j = 0; j < 8; j++) {
      const end = j === 7 ? n - 86 : 86 + ((j + 1) * (n - 172)) / 8 + (row % 2 ? 20 : -20) + rand() * 20;
      slab(start, y, end - start, 64, 155 + rand() * 25);
      start = end;
    }
  }
  const pixels = g.getImageData(0, 0, n, n);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const grain = (rand() - 0.5) * 19 + Math.sin(((i / 4) % n) * 0.023) * 2;
    for (let j = 0; j < 3; j++) pixels.data[i + j] += grain;
  }
  g.putImageData(pixels, 0, 0);
  for (let j = 0; j < 1900; j++) {
    g.fillStyle = j % 2 ? '#ffefd338' : '#2e20182a';
    g.fillRect(rand() * n, rand() * n, rand() * 6 + 1, rand() * 2 + 1);
  }
  const shade = g.createLinearGradient(0, 0, n, 0);
  for (const [stop, alpha] of [
    [0, 0.48],
    [0.06, 0.16],
    [0.18, 0],
    [0.82, 0],
    [0.94, 0.16],
    [1, 0.48],
  ])
    shade.addColorStop(stop, 'rgba(47,33,28,' + alpha + ')');
  g.fillStyle = shade;
  g.fillRect(0, 0, n, n);
}

function arch() {
  const { part, box, finish } = batch(),
    half = span / 2;
  const bridge = new T.Shape();
  bridge.moveTo(-half, -3.9);
  bridge.lineTo(-3.84, -3.9);
  bridge.lineTo(-3.84, -3.03);
  bridge.absellipse(0, -3.03, 3.84, 2.4, pi, 0, true, 0);
  bridge.lineTo(3.84, -3.9);
  bridge.lineTo(half, -3.9);
  bridge.lineTo(half, -0.025);
  bridge.lineTo(-half, -0.025);
  bridge.closePath();
  const extrude = (shape, depth) =>
    new T.ExtrudeGeometry(shape, { depth, curveSegments: 16, bevelEnabled: false });
  part(extrude(bridge, 7.18), '#89796d', -3.59, 0, 0, 1, 1, 1, 0, pi / 2);
  const stone = ['#b9a896', '#cab9a2', '#aea08e', '#baa994', '#c2b298'];
  for (const side of sides) {
    const x = side * 3.49;
    for (let i = 0; i < 21; i++) {
      const wedge = new T.Shape();
      for (const [k, a] of [i + 0.02, i + 0.98, i + 0.98, i + 0.02].entries()) {
        const r = k < 2 ? 0 : 1,
          theta = (a * pi) / 21;
        wedge[k ? 'lineTo' : 'moveTo'](
          (3.83 + 0.48 * r) * Math.cos(theta),
          -3.03 + (2.4 + 0.44 * r) * Math.sin(theta),
        );
      }
      wedge.closePath();
      part(extrude(wedge, 0.105), stone[(i * 3) % 5], side === 1 ? 3.58 : -3.685, 0, 0, 1, 1, 1, 0, pi / 2);
    }
    // Cutwaters on the river piers.
    part(new T.CylinderGeometry(1.04, 1.13, 2.69, 4), '#8b8079', x, -2.35, half);
    part(new T.ConeGeometry(1.07, 0.86, 4), '#b0a08c', x, -0.59, half);
    box('#76685b', x, 0.28, 0, 0.34, 0.7, span);
    box('#b6a694', x, -0.062, 0, 0.61, 0.17, span);
    for (let j = 0; j < 3; j++) {
      const count = j === 2 ? 7 : 9;
      for (let i = 0; i < count; i++)
        box(
          stone[(i * 3 + j) % 5],
          x,
          0.125 + j * 0.25,
          ((i + 0.5) * span) / count - half,
          0.43 + (j === 2 ? 0.13 : 0),
          0.238,
          span / count - 0.017,
        );
    }
  }
  return finish();
}
function lantern() {
  const { part, box, finish } = batch();
  const iron = '#233334';
  for (const [y, r, h, t] of [
    [0.9, 0.132, 0.44, 0.096],
    [1.83, 0.057, 1.56, 0.039],
    [2.6, 0.16, 0.09, 0.16],
    [2.86, 0.122, 0.45, 0.192],
    [3.11, 0.26, 0.09, 0.26],
    [3.245, 0.265, 0.21, 0.044],
    [3.4, 0.039, 0.12, 0.02],
  ])
    part(new T.CylinderGeometry(t, r, h, y > 2.6 ? 6 : 10), y === 2.86 ? '#ffe7a6' : iron, 0, y, 0);
  for (let j = 0; j < 6; j++)
    box(
      iron,
      0.154 * Math.cos((j * pi) / 3),
      2.86,
      0.154 * Math.sin((j * pi) / 3),
      0.022,
      0.48,
      0.022,
      0,
      (-j * pi) / 3,
      -0.145,
    );
  return finish();
}
function house(i) {
  const { box, part, finish } = batch();
  const stucco = ['#e5dcc7', '#c48a6e', '#a2c2c2', '#dfbf89'][i],
    wood = ['#513a32', '#483332', '#3a3d3e', '#55392d'][i],
    shutter = ['#28635f', '#574038', '#485866', '#496853'][i];
  const roof = ['#a9482f', '#90402c', '#ae5134', '#a9482f'][i],
    glass = '#253b46';
  const bay = i === 1 ? 0.35 : 0.84;
  box('#a49280', 0, 0.2, 0, 6.42, 0.4, 4.84);
  box(stucco, 0, 3.02, 0, 6.4, 5.62, 4.8);
  box(stucco, 0, 4.25, 2.39 + bay / 2, 3.7, 2.85, bay);
  for (const y of [2.83, 5.61, 5.8]) {
    box(wood, 0, y, 0, 6.54, 0.135, 4.94);
    box(wood, 0, y, 2.4 + bay / 2, 3.83, 0.15, bay + 0.18);
  }
  for (const a of sides) {
    box(wood, a * 1.8, 4.25, 2.4 + bay, 0.105, 2.84, 0.11);
    box(wood, a * 1.69, 2.32, 2.4 + bay / 2, 0.135, Math.hypot(1, bay), 0.15, Math.atan(bay));
    for (const b of sides) box(wood, a * 3.18, 3, b * 2.39, 0.145, 5.6, 0.16);
  }
  function windowAt(x, y, z, side, blinds) {
    function rect(col, u, v, w, h, depth = 0.07, t = 0.05) {
      box(col, x + (side ? side * depth : u), y + v, z + (side ? u : depth), side ? t : w, h, side ? w : t);
    }
    rect(wood, 0, 0, 1, 1.85);
    rect(glass, 0, 0, 0.83, 1.64, 0.106);
    rect('#688285', 0, 0.44, 0.81, 0.69, 0.133, 0.012);
    rect('#e6d2af', 0, 0.035, 0.85, 0.05, 0.15);
    rect('#e6d2af', 0, 0, 0.044, 1.62, 0.15);
    rect('#dec4a4', 0, -0.93, 1.15, 0.09, 0.12, 0.24);
    if (blinds)
      for (const s of sides) {
        rect(shutter, s * 0.73, 0, 0.4, 1.82, 0.08, 0.09);
        for (let j = -2; j <= 2; j++) rect(wood, s * 0.73, 0.34 * j, 0.4, 0.038, 0.14);
      }
  }
  for (const a of sides) {
    windowAt(a * 2.1, 1.5, 2.4, 0, true);
    windowAt(a * 2.5, 4.26, 2.4, 0, false);
    for (const w of [-1.1, 1.1]) for (const y of [1.54, 4.26]) windowAt(a * 3.2, y, w, a, y > 2);
  }
  for (let w = -1; w <= 1; w++) windowAt(w * 1.15, 4.26, 2.4 + bay, 0, false);
  box(wood, 0, 1.35, 2.48, 1.68, 2.7, 0.14);
  for (const a of sides) {
    box(shutter, a * 0.36, 1.2, 2.57, 0.67, 2.23, 0.07);
    for (let k = 0; k < 3; k++) box(wood, a * 0.36, 0.48 + 0.7 * k, 2.61, 0.51, 0.55, 0.025);
    part(orb, '#d69c3a', a * 0.1, 1.12, 2.65, 0.055, 0.055, 0.055);
  }
  box('#b8a791', 0, 0.085, 2.68, 1.95, 0.17, 0.58);
  box('#b75a3a', 0, 3.28, 2.65 + bay, 2.49, 0.22, 0.26);
  for (let j = 0; j < 24; j++) {
    const z = 2.7 + bay + Math.sin(j * 5) * 0.08;
    part(orb, j % 2 ? '#426036' : '#628444', j * 0.1 - 1.15, 3.45, z, 0.19, 0.17, 0.18);
    part(
      orb,
      j % 3 ? '#cf2859' : '#f29099',
      j * 0.1 - 1.15,
      3.47 + Math.cos(j * 4) * 0.12,
      z + 0.11,
      0.103,
      0.109,
      0.108,
    );
  }
  box('#553a32', 0, 5.88, 0.28, 7.16, 0.2, 6.63);
  for (const a of sides) {
    box(roof, 0, 6.46, 0.28 + a * 1.65, 7.19, 0.18, 3.47, a * 0.3);
    for (let k = 0; k < 34; k++)
      box('#c26141', k * 0.21 - 3.46, 6.57, 0.28 + a * 1.65, 0.086, 0.065, 3.47, a * 0.3);
    const gable = new T.Shape();
    gable.moveTo(-3.26, 5.96);
    gable.lineTo(0, 6.98);
    gable.lineTo(3.26, 5.96);
    part(
      new T.ExtrudeGeometry(gable, { depth: 0.1, bevelEnabled: false }),
      stucco,
      a * 3.15,
      0,
      0.28,
      1,
      1,
      1,
      0,
      pi / 2,
    );
  }
  box('#853e2b', 0, 7.04, 0.28, 7.3, 0.19, 0.26);
  box('#c4b29c', -2, 6.97, -0.75, 0.49, 1.61, 0.51);
  box(wood, -2, 7.8, -0.75, 0.62, 0.14, 0.63);
  return finish();
}
function orangeTree() {
  const { part, box, finish } = batch();
  box('#74503b', 0, 1.2, 0, 0.21, 2.4, 0.21);
  for (const s of sides) box('#71503b', s * 0.31, 1.97, 0, 0.095, 1.24, 0.095, 0, 0, -s * 0.58);
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4,
      r = i < 12 ? 0.78 : 0.4;
    part(
      orb,
      ['#2e512e', '#4c773d', '#849c38'][Math.floor(i / 6)],
      Math.cos(a) * r,
      2.35 + i * 0.084,
      r * Math.sin(a),
      0.82,
      0.94,
      0.86,
    );
    part(orb, '#fa8913', 1.48 * Math.cos(a), 2.38 + i * 0.058, 1.48 * Math.sin(a), 0.102, 0.112, 0.104);
  }
  for (let i = 0; i < 86; i++) {
    const theta = i * 2.4,
      level = i / 86,
      r = 1.48 * Math.sqrt(1 - (level * 2 - 1) ** 2);
    part(
      orb,
      ['#335627', '#669035', '#577832', '#84a23d'][i % 4],
      Math.cos(theta) * r,
      1.81 + level * 2.83,
      r * Math.sin(theta),
      0.32,
      0.27,
      0.31,
    );
    if (i % 4 === 0)
      part(
        orb,
        '#ff8c05',
        Math.cos(theta) * (r + 0.26),
        1.83 + level * 2.83,
        Math.sin(theta) * (r + 0.26),
        0.094,
        0.098,
        0.096,
      );
  }
  return finish();
}

export function city() {
  const bridge = new T.Group(),
    homes = [0, 1, 2, 3].map(house),
    tree = orangeTree(),
    light = lantern(),
    opening = arch();
  const shadeCanvas = document.createElement('canvas');
  shadeCanvas.width = shadeCanvas.height = 64;
  const ctx = shadeCanvas.getContext('2d'),
    grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, '#241813bc');
  grad.addColorStop(0.56, '#26191080');
  grad.addColorStop(1, '#22151000');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const shadeMaterial = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(shadeCanvas),
    transparent: true,
    depthWrite: false,
  });
  for (const obj of [...homes, tree]) {
    const isTree = obj === tree;
    const shade = new T.Mesh(new T.PlaneGeometry(isTree ? 4 : 10, isTree ? 3.4 : 8.6), shadeMaterial);
    shade.position.set(0.34, 0.047, isTree ? 0.12 : 0.35);
    shade.rotation.x = -pi / 2;
    obj.add(shade);
  }
  function put(parent, model, x, y, z, rot = 0) {
    const item = model.clone();
    item.position.set(x, y, z);
    item.rotation.y = rot;
    parent.add(item);
    return item;
  }
  for (let j = 0; j < 14; j++) {
    put(bridge, opening, 0, 0, -68 + (j + 0.5) * span);
    if (j % 2) for (const a of sides) put(bridge, light, a * 3.49, 0, -68 + (j + 1) * span);
  }
  const quay = batch();
  for (const side of sides) {
    for (let i = 0; i < 6; i++) {
      put(bridge, light, side * (7.65 + i * 8), 0, -69.08);
      put(bridge, light, side * (7.65 + i * 8), 0, 69.08);
    }
  }
  for (const a of sides) {
    quay.box('#69615b', 0, -2, a * 73, 114, 3.91, 10);
    quay.box('#b29f86', 0, -0.045, a * 73.1, 113.8, 0.078, 10);
    for (let row = 0; row < 6; row++) {
      for (let j = -36; j < 36; j++) {
        const x = 1.55 * (j + 0.25 + (row % 2) * 0.5);
        const col = ['#958579', '#a89786', '#b1a18b', '#8e8178', '#a9988b'][Math.abs(3 * j + row) % 5];
        quay.box(col, x, -0.3 - 0.51 * row, a * 68, 1.53, 0.488, 0.13);
      }
    }
    for (const b of sides) {
      quay.box('#c1b199', b * 29, -0.05, a * 68.27, 50, 0.32, 0.54);
      for (let j = 0; j < 5; j++) {
        const h = put(
          bridge,
          homes[(j + (a + b + 2) / 2) % 4],
          b * (14 + 8 * j),
          0,
          a * (73.2 + (j % 2) * 1.7),
          a > 0 ? pi : 0,
        );
        h.scale.y = 0.86 + ((j + 2) % 3) * 0.13;
        put(bridge, tree, b * (10 + j * 8), 0, a * 70.48);
      }
    }
  }
  bridge.add(quay.finish());
  return { bridge, homes, tree, put };
}

// Keep the crossing rectilinear, including all three lanes and their pickups.
// Bend locations are a rendering choice. Server/replay distances stay intact.
export function streetBends(bends, zoneAt) {
  return bends.map((b) => {
    if (b.turn || zoneAt(b.start) !== 0) return b;
    const base = 320 * Math.floor(b.start / 320);
    if (b.start >= base + 222 || b.end <= base + 86) return b;
    return base === 0 && b.start < 118
      ? { ...b, start: 10, end: 81 }
      : { ...b, start: base + 224, end: base + 283 };
  });
}

export function riverTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const g = canvas.getContext('2d');
  g.fillStyle = '#21737b';
  g.fillRect(0, 0, 512, 512);
  let seed = 14;
  function rand() {
    return (seed = (seed * 16807) % 2147483647) / 2147483647;
  }
  for (let j = 0; j < 4200; j++) {
    g.fillStyle = ['#103d5650', '#5cb5ad65', '#95ccc868', '#4da8a866', '#ffdaa372'][j % 5];
    const x = rand() * 512,
      y = rand() * 512,
      w = rand() ** 2 * 43 + 1,
      h = rand() * 1.45 + 0.54;
    for (const u of [x, x - 512]) {
      g.beginPath();
      g.ellipse(u, y, w, h, 0.028, 0, pi * 2);
      g.fill();
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(14, 10);
  return map;
}
export async function tour() {
  const $ = (s) => document.querySelector(s),
    canvas = $('canvas');
  $('#sofra').classList.add('tour');
  document.title = 'Adana Koşusu · Seyhan';
  $('header span').textContent = 'SEYHAN';
  $('small').textContent = 'Bakış açısını değiştirmek için sürükle.';
  $('nav').setAttribute('aria-label', 'Seyhan manzaraları');
  canvas.setAttribute('aria-label', '3D Taşköprü ve kıyı evleri');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(46, 1, 0.1, 360);
  const sun = new T.DirectionalLight(0xffe6c2, 2.45);
  sun.position.set(5, 8, 4);
  const { bridge } = city();
  scene.add(bridge, sun, new T.HemisphereLight(0xfff5ea, 0xb8afab, 1.9));
  scene.fog = new T.FogExp2(0xfcdab8, 0.008);
  const paving = document.createElement('canvas');
  paving.width = paving.height = 1024;
  stones(paving.getContext('2d'), 1024);
  const roadMap = new T.CanvasTexture(paving);
  roadMap.colorSpace = T.SRGBColorSpace;
  roadMap.wrapT = T.RepeatWrapping;
  roadMap.repeat.y = 24;
  roadMap.anisotropy = 4;
  const road = new T.Mesh(new T.PlaneGeometry(6.8, 160), new T.MeshStandardMaterial({ map: roadMap }));
  road.rotation.x = -pi / 2;
  scene.add(road);
  const map = riverTexture(),
    water = new T.Mesh(
      new T.PlaneGeometry(430, 360),
      new T.MeshStandardMaterial({ map, transparent: true, opacity: 0.84, fog: false }),
    );
  const reflection = bridge.clone();
  reflection.scale.y = -1;
  reflection.position.y = -5.82;
  reflection.traverse((obj) => {
    if (obj.material === undefined) return;
    if (obj.material.transparent) obj.visible = false;
  });
  scene.add(reflection);
  water.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      diffuseColor.a *= 1.0 - smoothstep(47.0, 86.0, vViewPosition.z);
      #include <opaque_fragment>`,
    );
  };
  map.repeat.set(33, 22);
  water.position.y = -2.91;
  water.rotation.x = -pi / 2;
  scene.add(water);
  const views = [
    ['Kemerler', 'Taşköprü', [23, 2.45, 5], [0, -0.7, -23]],
    ['Köprü üstü', 'Seyhan geçişi', [0.8, 2.25, -37], [0, 1, -55]],
    ['Evler', 'Kıyı evleri', [16, 2, -54], [21, 3, -72]],
  ];
  let view = 0,
    dx = 0,
    dy = 0,
    drag;
  const buttons = views.map(([label], i) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = () => select(i);
    $('nav').append(b);
    return b;
  });
  function select(i) {
    view = i;
    dx = dy = 0;
    $('h1').textContent = views[i][1];
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
  }
  select(0);
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY, dx, dy];
  };
  canvas.onlostpointercapture = () => (drag = null);
  canvas.onpointermove = (e) => {
    if (drag) {
      dx = T.MathUtils.clamp(drag[2] + (drag[0] - e.clientX) / canvas.clientWidth, -1, 1);
      dy = T.MathUtils.clamp(drag[3] + (e.clientY - drag[1]) / canvas.clientHeight, -0.6, 0.6);
    }
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) select((view + (e.key === 'ArrowLeft' ? 2 : 1)) % 3);
  });
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = w < h ? 58 : 44;
    cam.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  const target = new T.Vector3(),
    offset = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  function draw(t) {
    requestAnimationFrame(draw);
    if (document.hidden) return;
    target.fromArray(views[view][3]);
    offset.fromArray(views[view][2]).sub(target);
    offset.applyAxisAngle(up, dx * [0.65, 0.14, 0.63][view]);
    cam.position.copy(target).add(offset);
    cam.position.y += dy * [14, 6, 8][view];
    cam.position.y = Math.max(view === 1 ? 1.1 : -1.75, cam.position.y);
    cam.lookAt(target);
    // Match the painted bank to the camera horizon when orbiting.
    const level =
      0.5 -
      (cam.position.y - target.y) / (Math.hypot(offset.x, offset.z) * 2 * Math.tan((cam.fov * pi) / 360));
    const imgHeight = Math.max(canvas.clientHeight, canvas.clientWidth / 1.5);
    const pos = Math.min(0, (level + 0.07) * canvas.clientHeight - 0.71 * imgHeight);
    canvas.style.backgroundPosition = 'center ' + pos.toFixed(1) + 'px';
    map.offset.x = t * 0.000018;
    renderer.render(scene, cam);
  }
  requestAnimationFrame(draw);
}
