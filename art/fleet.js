import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const black = '#101926',
  white = '#f7faff',
  green = '#00a67f',
  orange = '#f85113';
const half = Math.PI / 2;

// The liveries are printed only once. Parked and playable versions reuse the
// same geometry, textures and materials, including the old replay format.
function print(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  const fill = (c, x, y, w, h, r = 0) => {
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  };
  const poly = (c, ...a) => {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]);
    g.closePath();
    g.fill();
  };
  const text = (t, x, y, size, width, c, italic = false) => {
    g.font = (italic ? 'italic ' : '') + '1000 ' + size + 'px system-ui, sans-serif';
    g.fillStyle = c;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(t, x, y, width);
  };
  const grad = (y, end, ...colors) => {
    const p = g.createLinearGradient(0, y, 0, end);
    colors.forEach((c, i) => p.addColorStop(i / (colors.length - 1), c));
    return p;
  };
  paint({ g, fill, poly, text, grad });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshBasicMaterial({ map, alphaTest: 0.4 });
}
function front(mini) {
  const h = mini ? 528 : 800;
  return print(640, h, ({ g, fill, poly, text, grad }) => {
    const start = mini ? 61 : 98,
      stop = mini ? 266 : 459;
    fill(grad(0, h, '#cbdaee', '#fcfdff', '#f0f5fc', '#dae0e7'), 0, 0, 640, h, 32);
    if (!mini) {
      for (const y of [30, 60]) fill('#7f92ab', 0, y, 640, 12);
      fill('#ffffff', 0, 79, 640, 13);
    }
    fill('#0d1421', 0, start - 8, 640, stop - start + 23, 19);
    fill(grad(start, stop, '#101b35', '#263c5b', '#21334a', '#0c1426'), 10, start, 620, stop - start, 14);
    // Cabin details behind the tinted windscreen.
    for (const x of [45, 250, 534]) {
      fill('#0d1c30', x, start + 6, 13, stop - start - 10);
      fill('#d2ebff33', x + 8, start + 5, 3, stop - start - 10);
    }
    for (const x of [141, 329, 456]) {
      fill('#172031', x, stop - 109, 88, 102, 25);
      fill('#40516a', x + 4, stop - 109, 78, 6, 3);
    }
    g.lineWidth = 11;
    g.strokeStyle = '#080f1e';
    g.beginPath();
    g.ellipse(468, stop - 18, 77, 39, 0, Math.PI, 2 * Math.PI);
    g.stroke();
    fill('#182335', 9, stop - 23, 621, 27, 7);
    poly('#bddfff20', 12, start, 214, start, 101, stop - 39, 10, stop - 36);
    poly('#d7edff19', 245, start, 312, start, 197, stop, 151, stop);
    poly('#afceff1f', 539, start, 605, start, 523, stop, 471, stop);
    fill('#a4c9ec47', 12, start, 613, 5);
    if (mini) {
      // A narrow hanging ornament and a light folded cloth on the dashboard.
      fill('#b5997d', 301, start, 3, 36);
      for (let k = 0; k < 5; k++)
        fill(k % 2 ? '#ee857e' : '#ca3e55', 297 + (k % 2) * 3, start + 30 + k * 8, 10, 10, 4);
      poly('#bfcbdc', 362, 241, 393, 227, 457, 231, 481, 239, 490, 249, 357, 249);
      poly('#f9efe6', 383, 240, 401, 229, 455, 233, 465, 241);
    }
    if (mini) {
      poly('#101623', 0, 296, 640, 296, 635, 331, 546, 366, 92, 366, 6, 328);
      poly('#0b0e18', 6, 304, 632, 304, 606, 324, 547, 354, 87, 354);
      poly(
        '#242932',
        0,
        355,
        145,
        410,
        495,
        410,
        640,
        354,
        640,
        448,
        480,
        473,
        432,
        526,
        205,
        526,
        154,
        468,
        0,
        448,
      );
      poly('#0c111b', 131, 408, 507, 408, 448, 518, 196, 518);
      for (let i = 0; i < 3; i++) fill('#333b44', 159 + i * 12, 411 + i * 13, 320 - i * 24, 5);
      fill('#bf3726', 307, 419, 27, 23, 4);
      poly(white, 313, 430, 326, 421, 331, 422, 323, 430, 331, 439, 326, 439);
    } else {
      fill('#8497a5', 42, 522, 556, 3);
      fill('#f8fbfb', 42, 527, 556, 100, 9);
      text('ADANA BÜYÜKŞEHİR BELEDİYESİ', 320, 560, 34, 477, '#007451');
      text('ÖZEL HALK OTOBÜSÜ', 320, 601, 31, 343, '#007451');
      poly('#99a5ac', 0, 624, 138, 666, 504, 666, 640, 624, 640, 693, 512, 707, 132, 707, 0, 693);
      fill('#f5f9fb', 125, 672, 390, 46, 9);
      for (const x of [0, 464]) fill(green, x, 481, 176, 10);
    }
    for (const s of [1, -1]) {
      g.save();
      g.translate(s < 0 ? 640 : 0, 0);
      g.scale(s, 1);
      const y = mini ? 402 : 663;
      poly(mini ? '#0b101b' : '#374354', 7, y - 34, 127, y + 6, 138, y + 47, 7, y + 26);
      [31, 73, 109].forEach((x, i) => {
        const cy = y + i * 11;
        fill('#111925', x - 17, cy - 17, 34, 34, 17);
        fill(i ? '#9fb2c1' : '#e68016', x - 13, cy - 13, 26, 26, 13);
        fill(i ? '#fdfbed' : '#ffe26a', x - 8, cy - 9, 16, 15, 8);
      });
      fill('#8a919b', 65, h - 52, 34, 34, 17);
      fill('#344358', 70, h - 47, 24, 24, 12);
      fill('#f4fbfc', 75, h - 44, 10, 6, 3);
      g.restore();
    }
    const y = mini ? 455 : 727;
    fill('#243046', 211, y, 218, 49, 5);
    fill(white, 215, y + 4, 210, 41, 3);
    fill('#174898', 215, y + 4, 20, 41);
    text(mini ? '01 M 0755' : '01 J 0167', 328, y + 24, 33, 176, '#132135');
  });
}
function sideGlass(mini) {
  const count = mini ? 5 : 9,
    w = count * 160;
  return print(w, 160, ({ fill, poly, grad }) => {
    fill(black, 0, 0, w, 160);
    for (let j = 0; j < count; j++) {
      const x = j * 160;
      fill(grad(0, 154, '#11213b', '#233953', '#384e64', '#182235'), x + 4, 5, 152, 149, 5);
      for (let k = 0; k < 2; k++) fill('#182738', x + 20 + k * 71, 102, 40, 51, 7);
      poly('#aacaff1b', x + 6, 5, x + 88, 5, x + 44, 153, x + 5, 153);
      fill('#101e2e', x + 4, 47, 152, 4);
      fill('#8191a4', x + 5, 51, 149, 1);
      fill('#081421', x + 86, 5, 4, 44);
    }
  });
}
function plane(parent, mat, w, h, x, y, z, ry = 0, rx = 0) {
  const p = new T.Mesh(new T.PlaneGeometry(w, h), mat);
  p.position.set(x, y, z);
  p.rotation.set(rx, ry, 0, 'YXZ');
  parent.add(p);
  return p;
}
// Merge fixed fittings, including the trim and wheel hubs, into one mesh.
function fittings(group) {
  const parts = [];
  function piece(geom, color, x, y, z, rx = 0, ry = 0, rz = 0) {
    const a = geom.index ? geom.toNonIndexed() : geom;
    a.deleteAttribute('uv');
    a.clearGroups();
    a.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz))).translate(x, y, z);
    const c = new T.Color(color),
      rgb = new Float32Array(a.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i);
    a.setAttribute('color', new T.BufferAttribute(rgb, 3));
    parts.push(a);
  }
  function box(col, x, y, z, w, h, d, r = 0, rz = 0) {
    piece(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), col, x, y, z, 0, 0, rz);
  }
  function wheel(s, x, z, r) {
    for (const [offset, k, c] of [
      [-0.035, 1, '#161b24'],
      [0.025, 0.75, '#303745'],
      [0.032, 0.62, '#b5c2cc'],
      [0.037, 0.46, '#52606c'],
      [0.041, 0.27, '#e1e8ec'],
    ]) {
      piece(
        new T.CylinderGeometry(r * k, r * k, offset < 0 ? 0.12 : 0.017, 24),
        c,
        s * (x + offset),
        r,
        z,
        0,
        0,
        half,
      );
    }
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      piece(
        new T.CylinderGeometry(0.025, 0.025, 0.013, 7),
        '#3e4653',
        s * (x + 0.047),
        r + r * 0.53 * Math.sin(a),
        z + r * 0.53 * Math.cos(a),
        0,
        0,
        half,
      );
    }
  }
  function end() {
    const g = mergeGeometries(parts);
    group.add(
      new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.57, metalness: 0.055 })),
    );
    parts.forEach((p) => p.dispose());
  }
  return { box, wheel, end };
}
function shell(mini, h, L) {
  const root = new T.Group(),
    { box, wheel, end } = fittings(root);
  const F = L / 2,
    x = mini ? 0.77 : 0.845,
    bottom = mini ? 0.193 : 0.246;
  const glass = sideGlass(mini),
    glassY = mini ? 1.087 : 1.741,
    glassH = mini ? 0.602 : 1.073;
  const top = mini ? h - 0.025 : h - 0.06;
  box(white, 0, (top + bottom) / 2, 0, x * 2, top - bottom, L - 0.064, 0.099);
  box('#22293a', 0, 0.215, 0, x * 1.72, 0.103, L - 0.35);
  plane(root, front(mini), x * 2 - 0.052, top - bottom - 0.046, 0, (top + bottom) / 2, F - 0.025);
  for (const s of [-1, 1]) {
    plane(root, glass, L - 0.27, glassH, s * (x + 0.004), glassY, 0, s * half);
    for (const z of [-1, 1]) wheel(s, x, z * L * (mini ? 0.31 : 0.309), mini ? 0.302 : 0.413);
    for (let i = 0; i < (mini ? 4 : 7); i++) {
      box(
        '#b8c1ce',
        s * (x + 0.001),
        mini ? 0.465 : 0.583,
        (i - (mini ? 1.5 : 3)) * 1.36,
        0.005,
        mini ? 0.35 : 0.556,
        0.009,
      );
    }
    // Door frames and inset glass on the passenger side.
    if (s < 0) {
      for (const z of mini ? [F - 1.59] : [F - 0.69, -0.31]) {
        const y = mini ? 0.845 : 1.265,
          w = mini ? 0.77 : 1.03,
          d = mini ? 1.14 : 1.96;
        box('#192635', -x - 0.013, y, z, 0.019, d, w);
        for (const side of [-1, 1]) {
          box('#283c52', -x - 0.026, y + 0.014, z + side * w * 0.245, 0.012, d - 0.12, w * 0.436);
          box('#87919c', -x - 0.034, y - 0.24, z + side * w * 0.245, 0.009, 0.027, w * 0.384);
        }
      }
    }
    if (!mini) {
      box(green, s * (x + 0.012), 1.115, 0, 0.017, 0.139, L - 0.22);
      box('#02ad7c', s * (x + 0.012), 0.973, 0, 0.017, 0.065, L - 0.22);
    }
    const ym = mini ? 1.118 : 1.828;
    box(black, s * (x + 0.064), ym - 0.128, F - 0.18, 0.159, 0.024, 0.045);
    box(black, s * (x + 0.121), ym - 0.035, F - 0.17, 0.028, 0.213, 0.04);
    box(mini ? white : black, s * (x + 0.113), ym + 0.03, F - 0.157, 0.11, mini ? 0.26 : 0.352, 0.103, 0.031);
    box('#1f2834', s * (x + 0.113), ym + 0.03, F - 0.211, 0.089, mini ? 0.227 : 0.322, 0.019, 0.009);
    box('#c32020', s * (x - 0.11), 0.64, -F + 0.033, 0.11, 0.45, 0.04, 0.016);
    box('#ffb119', s * (x - 0.11), 0.705, -F + 0.011, 0.096, 0.074, 0.008);
    // Two blades follow the base of the windscreen.
    const wy = mini ? 0.852 : 1.181;
    box('#121b29', s * 0.335, wy, F - 0.012, 0.591, 0.017, 0.014, 0, -s * 0.106);
    box('#101923', s * 0.511, wy - 0.055, F - 0.006, 0.25, 0.024, 0.011, 0, -s * 0.482);
    box('#ffbf48', s * (x - 0.183), top - 0.056, F - 0.041, 0.079, 0.028, 0.036);
  }
  box('#182237', 0, glassY, -F + 0.024, x * 1.72, glassH * 0.86, 0.038, 0.017);
  box('#aab6c2', 0, 0.382, -F + 0.021, x * 1.76, 0.062, 0.025);
  const ac = mini ? 0.72 : 1.07;
  box('#d5dfea', 0, top + (h - top) * 0.35, F * 0.24, ac, h - top, L * 0.36, 0.028);
  for (let j = -3; j < 4; j++) box('#a5b0c3', 0, h - 0.002, F * 0.24 + j * 0.066, ac * 0.73, 0.004, 0.027);
  box(white, 0, top + (h - top) * 0.45, -F * 0.51, ac * 0.73, h - top, 0.58, 0.02);
  end();
  return root;
}
function lineSigns(title, mini, h, L) {
  const g = new T.Group(),
    F = L / 2;
  g.name = title;
  if (!mini) {
    const ink = '#008658';
    const mat = print(512, 128, ({ fill, text }) => {
      fill('#f6fffa', 0, 0, 512, 128, 6);
      fill(ink, 5, 5, 502, 118, 4);
      text(title, 256, 61, 119, 424, '#fffef0');
    });
    plane(g, mat, 1.32, 0.344, 0, 2.174, F - 0.018);
    plane(g, mat, 1.26, 0.426, 0, h + 0.004, F * 0.68, 0, -half);
    for (const s of [-1, 1]) plane(g, mat, 1.15, 0.365, s * 0.861, 1.786, F * 0.52, s * half);
    const card = print(256, 80, ({ fill, text }) => {
      fill(ink, 0, 0, 256, 80);
      text(title, 57, 39, 54, 99, white);
      text('ADANA', 172, 39, 31, 129, white);
    });
    plane(g, card, 0.57, 0.159, -0.451, 1.388, F - 0.017);
  } else {
    const cemal = title === 'Cemalpaşa',
      name = title.toLocaleUpperCase('tr-TR');
    const primary = cemal ? orange : '#008c86',
      secondary = cemal ? '#1983ca' : '#26373f';
    const logo = print(512, 80, ({ text }) => {
      text(name, 258, 43, 75, 485, secondary, true);
      text(name, 253, 37, 72, 480, primary, true);
    });
    plane(g, logo, 0.79, 0.099, 0, 0.562, F - 0.016);
    const card = print(256, 132, ({ fill, text }) => {
      fill(white, 0, 0, 256, 132);
      fill('#ce2539', 4, 4, 248, 83);
      text(cemal ? '1' : name[0], 43, 44, 84, 66, white);
      text(name, 161, 46, 27, 161, white);
      fill('#ffde59', 5, 92, 246, 36);
      text(cemal ? 'ATATÜRK CAD.' : 'ADANA', 128, 108, 27, 233, black);
    });
    plane(g, card, 0.469, 0.239, -0.386, 1.042, F - 0.013);
    const trim = fittings(g);
    for (const s of [-1, 1]) {
      trim.box(primary, s * 0.779, 0.752, 0, 0.012, 0.041, L - 0.24);
      trim.box(secondary, s * 0.779, 0.718, 0, 0.012, 0.017, L - 0.24);
      plane(g, logo, 0.567, 0.094, s * 0.782, 0.57, F - 0.449, s * half);
    }
    trim.end();
    plane(g, logo, 1.045, 0.135, 0, 0.666, -F + 0.009, Math.PI);
  }
  return g;
}
export function fleet(transit) {
  const { length, roof, miniRoof, miniLength } = transit;
  const bus = shell(false, roof, length),
    van = shell(true, miniRoof, miniLength);
  for (const name of ['7/C', '8/A', '8/B']) bus.add(lineSigns(name, false, roof, length));
  for (const name of transit.minibuses) van.add(lineSigns(name, true, miniRoof, miniLength));
  return function build(mini = false) {
    const model = (mini ? van : bus).clone(true);
    const options = Object.fromEntries(model.children.filter((c) => c.name).map((c) => [c.name, c]));
    for (const card of Object.values(options)) card.visible = false;
    return { model, options };
  };
}
