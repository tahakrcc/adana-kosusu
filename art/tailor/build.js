// Tailored front/back UVs. Each cross-section holds height, radii, centre,
// portrait source line, source half-width, and (where needed) front relief.
import * as T from 'three';
import { Part, save } from './glb.js';
import { wardrobe } from './items.js';
const names = ['genc', 'teyze', 'dayi', 'hamam', 'usta'];
const top = [
  [
    [202, 0.4, 1, 0, 14, 3],
    [201, 4.9, 6.1, 0, 17, 10],
    [198.3, 7.8, 9, 0, 24, 16],
    [195, 8.4, 10, 0, 32, 17],
    [191.4, 8.54, 10, 0, 41, 17],
    [187.6, 8.18, 9.6, 0, 49, 16],
    [183, 7.3, 8.6, 0, 60, 15],
    [180, 6.4, 7.5, 0, 67, 13],
    [178, 5.5, 6.8, 0, 71, 10],
    [176, 5.37, 6.3, 0, 73, 12],
    [173, 6.1, 6.8, 0, 81, 14],
    [170, 8.4, 8, 0, 87, 19],
  ],
  [
    [191, 0.35, 1, 0, 18, 2],
    [189, 6, 7, 0, 22, 12],
    [185.5, 9, 10, 0, 31, 20],
    [179, 10.6, 11, 0, 47, 24],
    [173, 10.8, 11, 0, 62, 24],
    [168, 10, 10.2, 0, 74, 23],
    [164, 10.6, 9.3, 0, 84, 25],
    [161, 12.7, 9.4, 0, 92, 28],
  ],
  [
    [199, 0.6, 2, 0, 16, 3],
    [197, 7.5, 8.5, 0, 21, 17],
    [194, 11, 11, 0, 29, 25],
    [192, 11.2, 12, 0, 34, 25],
    [191, 9, 10.4, 0, 37, 20],
    [186.4, 8.7, 10.1, 0, 47, 18],
    [182.5, 8.5, 10.1, 0, 56, 18],
    [177, 7.4, 8.9, 0, 68, 16],
    [174, 6.2, 7.8, 0, 76, 14],
    [172, 5.4, 6.7, 0, 79, 12],
    [169, 6.1, 7.1, 0, 85, 15],
    [166, 8.8, 8.1, 0, 90, 19],
  ],
  [
    [197, 1, 2, 0, 43, 3],
    [195, 6.3, 8, 0, 47, 13],
    [191, 9.2, 10.8, 0, 55, 21],
    [188, 10.9, 11.5, 0, 62, 24],
    [184, 10.1, 11.4, 0, 71, 23],
    [180, 8.4, 10, 0, 80, 19],
    [176, 6.4, 8.2, 0, 90, 15],
    [172, 6.1, 7, 0, 99, 14],
    [168, 8.2, 7.8, 0, 106, 19],
  ],
  [
    [201, 0.5, 1, 0, 71, 4],
    [199, 5.1, 6, 0, 85, 30],
    [196, 8.3, 9.1, 0, 105, 50],
    [191, 9.1, 10.5, 0, 141, 58],
    [187, 9.2, 10.7, 0, 170, 59],
    [183, 9, 10.6, 0, 197, 57],
    [179, 8.4, 10.2, 0, 225, 54],
    [175, 7.6, 9.2, 0, 253, 50],
    [172.2, 6.2, 7.5, 0, 274, 41],
    [169, 7.5, 7.8, 0, 292, 50],
    [166, 9.6, 8.6, 0, 308, 66],
  ],
];
const data = [
  // shoulder height, width, chest depth, waist, seat, shirt top, hem, hand, knee, ankle, bottom
  [160, 21, 14.7, 17.7, 20, 91, 241, 282, 362, 448, 491],
  [151, 21, 16.7, 18.6, 27.4, 100, 308, 281, 370, 448, 490],
  [156, 21.8, 15.8, 20.3, 20, 94, 233, 282, 362, 455, 489],
  [158, 19, 12.8, 16.6, 19, 111, 252, 283, 366, 451, 491],
  [156, 23.2, 17.7, 21, 23, 335, 823, 900, 1110, 1387, 1464],
];
const interpolate = (a, b, u) => a + (b - a) * u;
const range = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
const gauss = (v) => Math.exp(-v * v);
function profile(rows, j, t, k) {
  const a = rows[j],
    b = rows[j + 1],
    prev = rows[j - 1] || a,
    next = rows[j + 2] || b;
  if (!k || k >= 4) return interpolate(a[k], b[k], t);
  const slope = (p, q, r) => ((r[k] - p[k]) / (r[0] - p[0])) * (b[0] - a[0]);
  const slope0 = slope(prev, a, b),
    slope1 = slope(a, b, next);
  return interpolate(a[k], b[k], t * t * (3 - 2 * t)) + t * (1 - t) * ((1 - t) * slope0 - t * slope1);
}
function build(i) {
  const chef = i === 4,
    [shoulder, w, d, waist, seat, sy, hem, hand, ky, ay, by] = data[i];
  const baseX = chef ? 264 : [195, 575, 959, 1344][i],
    backX = chef ? 768 : [194, 576, 960, 1344][i];
  const rows = top[i],
    neck = rows.at(-1)[0],
    end = [98, 77, 97, 97, 92][i],
    root = new Part(null, names[i]);
  root.tag = { hero: i };
  // Adjacent half rings share the same surface normal even at the UV seam.
  function skin(p, sections, anchor, kind, side = 0, segments = 14) {
    const rings = [];
    for (let j = 0; j < sections.length - 1; j++) {
      const n = Math.max(
        2,
        Math.ceil(
          (sections[j][0] - sections[j + 1][0]) / (kind === 'body' && sections[j][0] > neck ? 1.35 : 3.25),
        ),
      );
      for (let l = 0; l < n; l++) rings.push(sections[j].map((_, k) => profile(sections, j, l / n, k)));
    }
    rings.push(sections.at(-1));
    // Split the UV islands at the back collar without changing the silhouette.
    const jacket = i === 3 && kind === 'body' ? rings.findIndex((row) => row[4] === sy) : -1;
    if (jacket >= 0) rings.splice(jacket, 0, rings[jacket]);
    const joints = [];
    for (let back = 0; back < 2; back++) {
      const start = p.v.length / 3;
      for (const [j, [y, rx, rz, cx, ty, tx, sourceX = 0, zmid = 0]] of rings.entries()) {
        const row = p.v.length / 3;
        if (back)
          for (const a of [0, segments])
            joints.push([row + a, start - (segments + 1) * rings.length + j * (segments + 1) + a]);
        for (let k = 0; k <= segments; k++) {
          const a = (Math.PI * k) / segments,
            u = -Math.cos(a),
            sin = Math.sin(a);
          const isHead = kind === 'body' && y >= neck;
          const flat = isHead ? 0.59 : kind === 'body' ? 0.26 : 0;
          const arc = sin * (1 - flat) + Math.sqrt(Math.max(0, 1 - u ** 4)) * flat;
          let x = cx + u * rx,
            z = zmid + (back ? -1 : 1) * rz * arc;
          if (isHead) {
            const noseY = [187.5, 175, 181, 183, 180.5][i],
              q = y - noseY;
            const cheek = gauss((Math.abs(u) - 0.5) / 0.27) * gauss(q / 3.4);
            if (!back) {
              z +=
                sin *
                (gauss(u / 0.19) * (1.6 * gauss(q / 1.9) + 0.95 * gauss((q - 2) / 3.8)) +
                  0.58 * cheek -
                  0.49 * gauss((q - 3.45) / 1.34) * gauss((Math.abs(u) - 0.42) / 0.2));
              z += 0.58 * gauss((q + 5) / 2.3) * sin;
            }
            if (i === 0 || i === 2 || i === 4) x += 0.7 * u ** 9 * gauss((q - 0.54) / 2.8);
            if (i === 3 && !back) z += 2 * gauss((Math.abs(u) - 0.69) / 0.19) * gauss((q - 5) / 3.45);
          } else {
            const fold =
              kind === 'body'
                ? gauss((y - 112) / 11)
                : gauss((y - 22) / 6) + gauss((y - 56) / 8) + gauss((y - 124) / 10);
            z +=
              (back ? -1 : 1) *
              sin *
              fold *
              (0.32 * Math.sin(1.58 * y + 0.66 * x) + 0.18 * Math.sin(1.7 * x - 0.75 * y));
          }
          p.v.push(x - anchor[0], y - anchor[1], z);
          let py = ty;
          const isArm = kind === 'arm' || kind === 'hand';
          // Isolate the actual sleeve, including each back view's different taper.
          let crop = tx,
            source = sourceX;
          if (i === 3 && kind === 'body' && y < shoulder + 4) crop = Math.min(crop, ty > 221 ? 46 : 34);
          if (i === 3 && kind === 'leg' && back) py = Math.max(py, 282);
          if (isArm) {
            const paths = [
              [
                [91, 42, 2],
                [105, 50, 7],
                [142, 59, 9],
                [166, 66, 10],
                [185, 72, 9],
                [220, 79, 9],
                [241, 82, 7],
              ],
              [
                [100, 44, 2],
                [117, 52, 8],
                [158, 63, 10],
                [189, 71, 9],
                [211, 79, 8],
                [232, 86, 6],
                [241, 88, 5],
              ],
              [
                [94, 44, 2],
                [109, 51, 8],
                [156, 62, 9],
                [193, 71, 10],
                [211, 75, 8],
                [244, 80, 5],
              ],
              [
                [111, 43, 2],
                [122, 50, 4],
                [155, 58, 5],
                [183, 66, 5],
                [217, 78, 5],
                [243, 83, 4],
              ],
              [
                [335, 146, 5],
                [376, 165, 21],
                [475, 183, 27],
                [534, 182, 21],
                [601, 197, 19],
                [665, 207, 16],
                [707, 210, 12],
                [766, 211, 10],
              ],
            ][i];
            const line = Math.max(
              0,
              Math.min(
                paths.length - 2,
                paths.findLastIndex((r) => ty >= r[0]),
              ),
            );
            const a = paths[line],
              b = paths[line + 1],
              t = range(ty, a[0], b[0]);
            source = side * (interpolate(a[1], b[1], t) + (chef ? (back ? 5 : 0) - side * 6 : 0));
            crop = Math.min(tx, interpolate(a[2], b[2], t));
          }
          if (back && !chef) py += i === 1 ? 510 : 512;
          let px = (back ? backX : baseX) + (back ? -1 : 1) * (source + u * crop);
          // Keep the UV crop inside the same portrait at the temples.
          if (isHead && i === 2 && !back && y > 190) px += 1;
          // Retarget the single-layer portrait so printed accessories do not
          // double up with a real pack or wing set. Sample adjacent fabric.
          if (kind === 'body' && i === 0 && ty >= 87) {
            const yy = ty,
              xx = px - (back ? 194 : 195);
            if (yy < 164) px = (back ? 194 : 195) + (back ? 1 : -1) * Math.abs(xx);
            else if (yy < 186) px = (back ? 194 : 195) + (back ? -1 : 1) * (18 + Math.abs(xx) * 0.45);
            else if (yy < 234) px = (back ? 194 : 195) + (back ? -1 : 1) * Math.abs(xx);
          }
          if (jacket >= 0 && back && j > jacket) {
            py = Math.min(241, ty);
            px = 1344 + 29 + u * 4.5;
          }
          p.uv.push(px / (chef ? 1024 : 1536), py / (chef ? 1536 : 1024));
          const shirt = kind === 'body' || kind === 'arm';
          p.kit.push(
            (back ? 0.75 : 0.25) + ((back ? -1 : 1) * x) / 152,
            shirt ? (neck - y) / (neck - 99) : 2,
          );
          if (j && k) {
            const r = row + k,
              b = r - 1,
              c = r - segments - 1,
              a0 = c - 1;
            p.idx.push(...(back ? [a0, c, b, b, c, r] : [a0, b, c, b, r, c]));
          }
        }
      }
    }
    p.normals();
    for (const [a, b] of joints) {
      const v = new Array(3).fill(0).map((_, k) => p.n[a * 3 + k] + p.n[b * 3 + k]),
        len = Math.hypot(...v) || 1;
      v.forEach((n, k) => (p.n[3 * a + k] = p.n[3 * b + k] = n / len));
    }
  }
  const body = new Part(root, names[i] + '_body');
  body.tag = { surface: 'body' };
  const hemWidth = [47, 65, 48, 49, 155][i],
    cloth = chef ? 127 : 45;
  const shirt = [
    [shoulder + 6, w * 0.79, d * 0.64, 0, sy, cloth * 0.78],
    [shoulder + 1, w, d * 0.83, 0, sy + (chef ? 32 : 8), cloth],
    [shoulder - 9, w * 0.99, d, 0, sy + (chef ? 92 : 31), cloth],
    [shoulder - 22, w * 0.95, d * 0.98, 0, sy + (chef ? 172 : 61), cloth * 0.97],
    [116, waist, d * (i === 4 || i === 2 ? 1.05 : 0.88), 0, [193, 187, 187, 202, 632][i], cloth * 0.97],
    [
      108,
      i === 1 ? 24 : (seat + waist) / 2,
      d * (i === 1 ? 1.11 : 0.97),
      0,
      [215, 210, 207, 224, 704][i],
      cloth * 1.02,
    ],
    [end + 3, seat, d * (i === 1 ? 1.16 : 0.96), 0, hem - (chef ? 16 : 6), hemWidth],
    [end, seat - 0.38, d * (i === 1 ? 1.14 : 0.94), 0, hem, hemWidth],
    [end - 0.35, seat * 0.73, d * 0.65, 0, hem, hemWidth],
  ];
  skin(body, [...rows, ...shirt], [0, 0], 'body', 0, 32);
  const legY = [242, 312, 238, 253, 829][i];
  const skinTone = ['#bb7e58', '#bc805d', '#ad7350', '#673520', '#ab6745'][i];
  const ears = new Part(root, 'features_' + i, [0, 0, 0], 1);
  const detail = (parent, color, at, shape, rot) =>
    parent.add(new T.SphereGeometry(1, 12, 9), color, at, shape, rot);
  for (const dir of [-1, 1]) {
    if (i === 3) {
      detail(ears, '#31160e', [dir * 7.7, 188.3, 9.03], [3.2, 3.31, 2.78]);
      detail(ears, '#fff5d9', [dir * 7.1, 189.8, 11.38], [0.86, 0.79, 0.57]);
    } else if (i !== 1) {
      const earY = [187.3, 0, 181.9, 0, 181.5][i],
        earX = dir * [8.5, 0, 8.7, 0, 9.1][i];
      detail(ears, skinTone, [earX, earY, 0.52], [1.45, 2.94, 1.56], [0, 0, -dir * 0.16]);
      detail(ears, '#94583f', [earX + dir * 0.38, earY + 0.2, 1.74], [0.79, 1.69, 0.52], [0, 0, -dir * 0.16]);
    }
  }
  if (i === 1) root.children.pop();
  for (const side of [-1, 1]) {
    const sx = side * (w - 0.55),
      ex = side * (w + 6.4),
      ey = shoulder - 30;
    const arm = new Part(root, 'arm' + side + '_' + i, [sx, shoulder, 0]);
    arm.tag = { surface: 'arm' };
    const elbow = new Part(arm, 'elbow' + side + '_' + i, [ex - sx, -30, 0]);
    const thick = [7.1, 7.3, 7, 5.6, 8.2][i],
      forearm = chef ? 5.9 : i === 3 ? 4.6 : 6;
    const bend = chef ? 550 : [164, 164, 158, 178][i],
      unit = chef ? 3.18 : 1;
    const armLine = (y, rad, dx, py, half, offset) => [
      y,
      rad,
      rad * 1.06,
      side * (w + dx),
      py,
      half * unit,
      side * offset * unit,
    ];
    const joint = armLine(ey, forearm, 6.4, bend, 11, 65);
    skin(
      arm,
      [
        armLine(shoulder + 5.7, 1.1, -3, sy + 1, 3, 40),
        armLine(shoulder + 4, 4.65, -1.1, sy + 4 * unit, 7, 46),
        armLine(shoulder, thick - 0.5, 0.15, sy + 10 * unit, 10, 49),
        armLine(shoulder - 6, thick, 1.85, sy + 20 * unit, 12, 53),
        armLine(shoulder - 17, thick * 0.96, 4.4, interpolate(sy, bend, 0.62), 12, 59),
        joint,
        armLine(ey - 4, forearm * 0.8, 6.7, bend + 5 * unit, 9, 66),
        armLine(ey - 5.7, 0.46, 6.9, bend + 7 * unit, 2, 66),
      ],
      [sx, shoulder],
      'arm',
      side,
    );
    const handCenter = chef ? 63 : i === 3 ? 84 : 81,
      wy = ey - 30;
    skin(
      elbow,
      [
        armLine(ey + 5, 0.6, 6, bend - 4 * unit, 2, 64),
        armLine(ey + 3, forearm * 0.86, 6, bend - 2 * unit, 10, 64),
        joint,
        armLine(ey - 8, forearm * 1.06, 7.4, bend + 19 * unit, 11, 68),
        armLine(wy + 5, forearm * 0.84, 9, hand - 53 * unit, 9, handCenter - 3),
        armLine(wy + 1, i === 2 || chef ? 3.85 : 5, 9.5, hand - 43 * unit, 8, handCenter),
        armLine(wy, 3.24, 9.5, hand - 43 * unit, 6, handCenter),
        armLine(wy - 1.4, 2.8, 9.5, hand - 43 * unit, 5, handCenter),
      ],
      [ex, ey],
      'hand',
      side,
      12,
    );
    // Four relaxed fingers and an opposing thumb, built in forearm space.
    const handPart = new Part(elbow, 'hand' + side + '_' + i, [3 * side, -30, 0], 1);
    const tone = skinTone;
    detail(handPart, tone, [0, -2.68, 0.2], [3.11, 5.2, 3.68], [0, 0, -side * 0.045]);
    detail(handPart, tone, [side * 0.15, -6, 0.16], [2.63, 3.48, 4.04]);
    for (let n = 0; n < 4; n++) {
      const z = n * 1.77 - 2.63,
        len = [5.09, 6.38, 6.94, 6.33][n];
      detail(handPart, tone, [side * 0.48, -8.52, z], [1.25, 3.21, 1.04], [0, 0, side * 0.068]);
      detail(
        handPart,
        tone,
        [-side * 0.47, -10.43 - len * 0.22, z + 0.16],
        [1.04, len * 0.46, 0.94],
        [-0.058, 0, -side * 0.43],
      );
    }
    detail(handPart, tone, [-side * 1.22, -4.73, 3.0], [1.83, 3.82, 1.59], [-0.49, 0, -side * 0.16]);
    detail(handPart, tone, [-side * 2.47, -7.55, 4.39], [1.17, 2.52, 1.25], [-0.06, 0, -side * 0.42]);
    const hx = side * (i === 1 ? 10.7 : 9.65),
      kx = side * 13,
      fx = side * 15.7;
    const hip = new Part(root, 'leg' + side + '_' + i, [hx, 99, 0]);
    const knee = new Part(hip, 'knee' + side + '_' + i, [kx - hx, -44, 0]);
    const foot = new Part(knee, 'foot' + side + '_' + i, [fx - kx, -40, 0]);
    const thigh = [10.8, 10.5, 11.5, 9.2, 11.6][i],
      calf = [7, 11.7, 8.3, 5.6, 9][i];
    const leg = (y, rad, x, py, off = 29, zoom = 1, depth = 1.1, z = 0) => [
      y,
      rad,
      rad * depth,
      side * x,
      py,
      rad * 1.91 * unit * zoom,
      side * off * unit,
      z,
    ];
    const jointLeg = leg(55, calf, 13, ky, 30);
    skin(
      hip,
      [
        leg(106, 0.9, 9.6, legY, 23),
        leg(103, thigh * 0.87, 9.6, legY, 23),
        leg(98, thigh, 10, legY + 4 * unit, 23, 1, i === 1 ? 1.02 : 1.22),
        leg(84, thigh, 11.2, legY + 25 * unit, 25),
        leg(70, (thigh + calf) / 2, 12, interpolate(legY, ky, 0.68)),
        jointLeg,
        leg(51, calf * 0.83, 13, ky + 5 * unit),
        leg(48, 0.6, 13, ky + 7 * unit),
      ],
      [hx, 99],
      'leg',
      side,
    );
    skin(
      knee,
      [
        leg(61, 1, 13, ky - 4 * unit),
        leg(59, calf * 0.84, 13, ky - 2 * unit),
        jointLeg,
        leg(45, calf * 1.03, 14, ky + 21 * unit, 32),
        leg(27, calf * 0.87, 15, ay - 28 * unit, 36),
        leg(21, calf * 0.84, 15.3, ay - 12 * unit, 38),
        leg(17, calf * 0.89, 15.7, ay - 5 * unit, 39),
        leg(14, 5.3, 15.7, ay, 39),
        leg(12, 4.85, 15.7, ay + 2 * unit, 39),
      ],
      [kx, 55],
      'leg',
      side,
    );
    const boot = (y, rx, rz, z, py, off = 40) => [
      y,
      rx,
      rz,
      fx,
      interpolate(ay, by, py),
      rx * 1.85 * unit,
      side * off * unit,
      z,
    ];
    const sole = new Part(foot, 'sole' + side + '_' + i, [0, 0, 0], 1);
    const soleColor = ['#ddcfb5', '#442b1d', '#311f18', '#4d1c1c', '#221f20'][i];
    const rim = new T.LatheGeometry(
      [
        [0.1, 0.77],
        [0.86, 0.77],
        [0.98, 1.09],
        [1, 1.34],
        [1, 2.28],
        [0.97, 2.68],
        [0.88, 2.8],
      ].map((pt) => new T.Vector2(...pt)),
      24,
    );
    sole.add(rim, soleColor, [0, -15, 6.4], [6.85, 1, 15.04]);
    skin(
      foot,
      [
        boot(17, 4, 5, 0, 0),
        boot(13, 5.5, 7, 0.4, 0.15),
        boot(10, 5.95, 9.5, 2.4, 0.32),
        boot(7, 6.3, 13.8, 6, 0.56, 43),
        boot(4.4, 6.65, 14.7, 6.4, 0.75, 44),
        boot(1.1, 6.72, 14.75, 6.4, 0.9, 44),
        boot(0.75, 5.8, 13.66, 6.4, 0.92, 44),
        boot(0.7, 0.8, 1, 6.4, 0.92, 44),
      ],
      [fx, 15],
      'shoe',
      side,
    );
  }
  wardrobe(root, i, { shoulder, w, d, waist, seat, neck, end, shirt, top: rows[0][0] });
  return root;
}
const actors = [0, 1, 2, 3, 4].map(build);
save('mahalle', actors.slice(0, 4));
save('usta', [actors[4]]);

// A standalone art scene, with the same equipment the shop previews on entry.
actors.forEach((actor, i) => {
  actor.at[0] = (i - 2) * 122;
  actor.children = actor.children.filter((part) => !['pack', 'scarf'].includes(part.tag?.item));
});
for (const side of [-1, 1]) {
  const antenna = new Part(actors[3], 'antenna' + side, [0, 0, 0], 1);
  const points = [
    [4.5, 192.4, 2.8],
    [10.5, 200.5, 1.4],
    [17.8, 206.2, -1.8],
    [24.5, 205.1, -3.4],
    [29.4, 199.2, -2.4],
  ];
  const curve = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(side * x, y, z)));
  antenna.add(new T.TubeGeometry(curve, 18, 0.5, 6, false), '#653d2d');
}
save('Adana-Atolye', actors, true);
