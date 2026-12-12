import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Part } from './glb.js';
const { sin, cos, PI, sqrt } = Math,
  TAU = PI * 2;
const V = (p) => new T.Vector3(...p);
const gold = '#f4b648',
  brass = '#a56626',
  cream = '#ffedc6',
  ink = '#172938',
  rust = '#be5028';
export function wardrobe(root, i, { w, d, neck, shoulder, shirt }) {
  const group = (key) => {
    const g = new Part(root, key + '_' + i, [0, 0, 0], 1);
    g.tag = { item: key };
    return g;
  };
  let p;
  function add(geo, c, pos, scale, rot) {
    p.add(geo, c, pos, scale, rot);
  }
  const oval = (c, pos, size, rotation) => add(new T.SphereGeometry(1, 12, 8), c, pos, size, rotation);
  const panel = (c, pos, dims, r = 0.65, rot) =>
    add(new RoundedBoxGeometry(...dims, 1, r), c, pos, undefined, rot);
  const curve = (pts) => new T.CatmullRomCurve3(pts.map(V));
  const pipe = (c, pts, r, n = 18, segments = 6) => add(new T.TubeGeometry(curve(pts), n, r, segments), c);
  const loop = (c, pos, r, t, scale = [1, 1, 1], rot = [0, 0, 0]) =>
    add(new T.TorusGeometry(r, t, 6, 24), c, pos, scale, rot);
  function lathe(c, pts, at, scale = [1, 1, 1], rot, segments = 28) {
    add(
      new T.LatheGeometry(
        pts.map(([x, y]) => new T.Vector2(x, y)),
        segments,
      ),
      c,
      at,
      scale,
      rot,
    );
  }
  // Find a point on this person's section instead of applying a common offset.
  const contour = [[neck, 8, 8], ...shirt];
  function surface(x, y) {
    let a = contour[0],
      b = contour[1];
    for (let j = 1; j < contour.length; j++) {
      a = contour[j - 1];
      b = contour[j];
      if (y >= b[0]) break;
    }
    const t = T.MathUtils.clamp((a[0] - y) / (a[0] - b[0]), 0, 1);
    const u = Math.min(1, Math.abs(x) / T.MathUtils.lerp(a[1], b[1], t));
    return T.MathUtils.lerp(a[2], b[2], t) * (0.74 * sqrt(1 - u * u) + 0.26 * sqrt(1 - u ** 4));
  }
  function strap(c, pts, width, thickness = 0.38) {
    const path = curve(pts),
      geo = new T.BufferGeometry(),
      vs = [],
      index = [];
    for (let j = 0; j <= 36; j++) {
      const t = j / 36,
        at = path.getPointAt(t),
        dir = path.getTangentAt(t);
      const across = new T.Vector3(1, 0, 0);
      across.addScaledVector(dir, -across.dot(dir)).normalize();
      const normal = dir.clone().cross(across);
      for (let k = 0; k < 8; k++) {
        const a = (k * TAU) / 8,
          point = at
            .clone()
            .addScaledVector(across, width * 0.5 * cos(a))
            .addScaledVector(normal, thickness * sin(a));
        vs.push(...point.toArray());
        if (j) {
          const a0 = (j - 1) * 8 + k,
            b = (j - 1) * 8 + ((k + 1) % 8);
          index.push(a0, b, a0 + 8, b, b + 8, a0 + 8);
        }
      }
    }
    geo.setAttribute('position', new T.Float32BufferAttribute(vs, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    add(geo, c);
  }
  function harness(c, leather, y, z, width = 3.3) {
    for (const side of [-1, 1]) {
      const x = w * 0.58 * side;
      const path = [
        [x, y + 14, z],
        [x, shoulder - 7, -surface(x, shoulder - 7) - 0.61],
        [x, shoulder + 3, -surface(x, shoulder + 3) - 0.6],
        [x, shoulder + 7.9, -4],
        [x, shoulder + 7.9, 3],
        [x, shoulder + 4, surface(x, shoulder + 4) + 0.5],
      ];
      for (let h = shoulder; h > y + 1; h -= 4) {
        const u = (shoulder - h) / (shoulder - y),
          xx = x * (1 - 0.07 * sin(PI * u) + 0.19 * u * u);
        path.push([xx, h, surface(xx, h) + 0.72]);
      }
      path.push(
        [side * w * 0.88, y - 3, surface(w * 0.88, y - 3) + 0.56],
        [side * (i === 1 ? w + 1.6 : w - 0.1), y - 4, -1],
        [side * w * 0.83, y - 4, -surface(w * 0.83, y - 4)],
        [side * w * 0.53, y - 4, z],
      );
      strap(c, path, width);
      const bx = x * 0.98,
        by = shoulder - 18,
        bz = surface(bx, by) + 1.34;
      panel(leather, [bx, by, bz], [width + 0.22, 5, 0.62], 0.3, [0, side * 0.38, 0]);
      for (let k of [-1, 1])
        panel(brass, [bx, by + k * 1.5, bz + 0.39], [width + 0.45, 0.44, 0.6], 0.18, [0, side * 0.38, 0]);
    }
  }
  // Two band folds, piped edges, a knot and two tapered fabric tails.
  p = group('scarf');
  const cy = neck - 0.83,
    rad = [9.04, 12.12, 9.17, 8.94, 10.28][i];
  const orange = '#e5531d';
  lathe(
    orange,
    [
      [rad - 2, -4],
      [rad + 0.5, -3.3],
      [rad + 0.9, -2],
      [rad + 0.6, -0.6],
      [rad + 1, 0.4],
      [rad + 0.7, 2.2],
      [rad, 3.3],
      [rad - 4.9, 2.5],
    ],
    [0, cy, 0],
    [1.07, 1, 1],
    [0.14, 0, -0.135],
  );
  for (const y of [-2.2, 1.8])
    lathe(
      y < 0 ? cream : '#ff9a3d',
      [
        [rad + 1, y],
        [rad + 1.02, y + 0.4],
      ],
      [0, cy, 0],
      [1.07, 1, 1],
      [0.14, 0, -0.135],
    );
  const sy = cy - 4;
  for (const s of [-1, 1]) {
    const path = [];
    for (let j = 0; j <= 8; j++) {
      const t = j / 8,
        y = sy - (s === 1 ? 21 : 15) * t,
        x = 5 + 4 * sin(t * PI) + s * t * 5;
      path.push([x, y, Math.max(surface(x, y) + 1.05, rad - 1) + 0.6 * sin(t * PI * 3)]);
    }
    strap(orange, path, 5.2, 0.7);
    pipe(
      '#ffac4b',
      path.map(([x, y, z]) => [x + 1.55, y, z + 0.61]),
      0.19,
    );
  }
  oval('#ff7629', [5, sy, rad - 0.45], [3.65, 3.6, 3], [0, 0.32, -0.52]);
  // Rounded canvas packs, contrast gusset, real shoulder straps and zip pulls.
  p = group('pack');
  const leather = '#78472e',
    trim = '#ca8a4a',
    canvas = ['#193e47', '#81404d', '#46503b', '#582f49', '#28394b'][i];
  const y = shoulder - 25,
    z = -d - 5.25,
    k = w / 21;
  harness(canvas, leather, y - 10, z);
  panel('#392e28', [0, y, z + 2.4], [29 * k, 37, 8.3], 3.8);
  panel(canvas, [0, y, z], [30 * k, 38, 12.8], 5);
  const border = (x, h, z) => [
    [-x + 3, y - h, z],
    [-x, y - h + 3, z],
    [-x, y + 4, z],
    [-x + 1, y + h - 3, z],
    [-x + 6, y + h, z],
    [x - 6, y + h, z],
    [x - 1, y + h - 3, z],
    [x, y + 4, z],
    [x, y - h + 3, z],
    [x - 3, y - h, z],
    [-x + 3, y - h, z],
  ];
  pipe(leather, border(14.6 * k, 17.5, z - 3.2), 0.53, 48);
  pipe(trim, border(14.1 * k, 17, z - 3.92), 0.26, 48);
  pipe(
    leather,
    [
      [-5, y + 17, z],
      [-4, y + 21, z],
      [0, y + 22, z],
      [4, y + 21, z],
      [5, y + 17, z],
    ],
    0.94,
  );
  panel(leather, [0, y - 7.6, z - 6.35], [25 * k, 14, 4], 1.8);
  panel(trim, [0, y - 3.55, z - 8], [24 * k, 5.15, 1.75], 0.87);
  panel('#563522', [0, y - 6.1, z - 8.8], [3, 5, 1], 0.45);
  oval(gold, [0, y - 7, z - 9.4], [0.61, 0.61, 0.22]);
  for (const s of [-1, 1]) {
    panel(trim, [s * 9 * k, y + 8, z - 6.25], [2.15, 17, 1.18], 0.54);
    panel(brass, [s * 9 * k, y + 3, z - 6.91], [2.9, 2.42, 0.75], 0.35);
    panel(leather, [s * 9 * k, y + 3, z - 7.35], [1.82, 1.23, 0.41], 0.15);
  }
  panel(trim, [0, y + 9, z - 6.53], [5.45, 5.45, 0.54], 0.25, [0, 0, 0.785]);
  for (const s of [-1, 1]) panel(leather, [s * 0.87, y + 9, z - 6.86], [0.71, 3, 0.28], 0.13);
  p = group(['cap01', 'flowers', 'samovar', 'wings', 'pepper'][i]);
  const signature = p;
  const metal = () => {
    const child = new Part(signature, 'metal_' + i, [0, 0, 0], 2);
    p = child;
  };
  if (i === 0) {
    const cap = '#122539',
      crown = 194.2;
    lathe(
      cap,
      [
        [9.35, -1],
        [9.68, -0.3],
        [9.6, 1.2],
        [9.35, 4],
        [8.4, 6.4],
        [6.2, 8.15],
        [2.7, 9.4],
        [0.05, 9.65],
      ],
      [0, crown, 0],
      [1, 1, 1.18],
      [-0.073, 0, -0.034],
    );
    for (let j = 0; j < 6; j++) {
      const a = (j * PI) / 3 + PI / 6;
      pipe(
        '#2f4356',
        [
          [9.64, 0.45],
          [9.43, 4],
          [8.52, 6.4],
          [6.3, 8.2],
          [2, 9.55],
          [0, 9.7],
        ].map(([r, y]) => [r * sin(a), crown + y + 0.8 * cos(a), r * cos(a) * 1.18 - 0.44]),
        0.095,
        14,
        5,
      );
    }
    oval(cap, [0, crown + 9.81, -0.63], [0.99, 0.51, 1.04]);
    // Curved baseball visor. The underside follows the same crown section.
    for (const [dy, c] of [
      [-0.39, '#bf8645'],
      [0, cap],
    ]) {
      const g = new T.BufferGeometry(),
        pos = [],
        idx = [];
      for (let j = 0; j < 2; j++)
        for (let a = 0; a <= 24; a++) {
          const u = a / 12 - 1,
            f = sqrt(1 - u * u);
          pos.push(u * 9.47, crown + dy - 0.86 + 1.78 * f - j * 0.56, 3.05 + f * (j ? 14.45 : 7.1));
          if (j && a) idx.push(a - 1, a + 24, a, a, a + 24, a + 25);
        }
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      add(g, c);
    }
    metal();
    loop(gold, [-1.55, 198.35, 10.35], 1.22, 0.32, [0.85, 1.46, 1], [-0.28, -0.15, 0]);
    panel(gold, [1.64, 198.35, 10.36], [0.68, 3.98, 0.47], 0.18, [-0.28, 0.15, 0]);
    panel(gold, [1.12, 199.75, 10.02], [1.65, 0.72, 0.43], 0.18, [-0.28, 0.12, 0.55]);
    const chain = [];
    for (let j = 0; j <= 30; j++) {
      const t = j / 15 - 1,
        h = 144 + 26 * Math.abs(t) ** 1.61,
        x = t * 10.3;
      chain.push([x, h, surface(x, h) + 1.08]);
    }
    chain[0] = [-8.4, 171, -1];
    chain[30] = [8.4, 171, -1];
    pipe('#d69323', chain, 0.34, 54);
    const spline = curve(chain);
    for (let j = 0; j < 39; j++) {
      const pt = spline.getPointAt(j / 38),
        dir = spline.getTangentAt(j / 38);
      add(
        new T.TorusGeometry(0.58, 0.2, 5, 9),
        gold,
        pt.toArray(),
        [1.72, 1, 1],
        [j % 2 ? 0.8 : -0.33, 0, Math.atan2(dir.y, dir.x)],
      );
    }
    const cz = surface(0, 142) + 1.29;
    oval(brass, [0, 141.72, cz], [1.94, 2.08, 0.42]);
    loop(gold, [0, 141.72, cz + 0.32], 1.76, 0.21);
    panel(cream, [0, 141.72, cz + 0.42], [1.54, 1.54, 0.15], 0.07, [0, 0, 0.786]);
  } else if (i === 1) {
    const yy = 119,
      zz = -d - 8;
    harness('#7b4022', '#ab6634', 113, zz, 2.75);
    lathe(
      '#986032',
      [
        [0.01, -11],
        [12, -11],
        [15, 9],
        [14, 10],
        [12, 7],
        [0.1, 4],
      ],
      [0, yy, zz],
      [1.11, 1, 0.72],
    );
    for (let j = 0; j < 12; j++)
      loop(
        j % 2 ? '#ca8742' : '#e7af64',
        [0, yy - 10 + j * 1.8, zz],
        12.19 + j * 0.277,
        0.76,
        [1.11, 0.72, 1],
        [PI / 2, 0, 0],
      );
    for (let j = 0; j < 18; j++) {
      const a = (j * TAU) / 18;
      pipe(
        '#815027',
        [
          [13.81 * cos(a), yy - 10, zz + 9 * sin(a)],
          [15.44 * cos(a), yy, zz + 10.1 * sin(a)],
          [17.09 * cos(a), yy + 9, zz + 11.1 * sin(a)],
        ],
        0.4,
        6,
        4,
      );
    }
    for (let j = 0; j < 12; j++) {
      const a = j * 2.4,
        x = 12 * sin(a),
        z = zz + 7 * cos(a),
        y = yy + 10.5 + 1.6 * sin(j * 1.7);
      oval(j % 2 ? '#427642' : '#235733', [x, y, z], [2.18, 5.2, 1.44], [0.65 * cos(a), 0, -0.93 * sin(a)]);
    }
    for (let j = 0; j < 6; j++) {
      const a = j * 2.42;
      oval(
        j % 2 ? '#ff9322' : '#f57513',
        [10 * cos(a), yy + 12 + j * 0.78, zz + 5 * sin(a)],
        [3.97, 3.82, 4.1],
      );
    }
    for (const [x, y, z] of [
      [-11, 11, -9],
      [-5, 17, -7],
      [4, 13, -8],
      [12, 12, -7],
      [4, 19, 0],
      [0, 13, -10],
    ]) {
      for (let k = 0; k < 5; k++) {
        const a = k * 1.257;
        oval('#fff6e5', [x + 1.49 * cos(a), yy + y + 1.49 * sin(a), zz + z], [1.47, 0.87, 0.72], [0, 0, a]);
      }
      oval(gold, [x, yy + y, zz + z - 0.64], [0.85, 0.85, 0.74]);
    }
  } else if (i === 2) {
    const yy = 130,
      zz = -d - 10;
    harness('#603c24', '#af7944', 115, zz);
    panel('#603b26', [0, yy - 1, zz + 8.1], [20, 34, 4.5], 2);
    panel('#6a412c', [0, yy - 17, zz], [23, 2.9, 21], 1.2);
    metal();
    const copper = '#b4562c',
      turquoise = '#195559';
    lathe(
      copper,
      [
        [8, -16],
        [10, -15],
        [7, -12],
        [7, -10],
        [10, -5],
        [10.5, 3],
        [9.3, 7],
        [6, 9],
        [5.8, 10],
      ],
      [0, yy, zz],
    );
    for (const [r, h] of [
      [9.5, -14.6],
      [8.8, -7],
      [10.4, -3],
      [10.5, 2.6],
      [9.7, 6.7],
      [6.9, 9],
    ])
      loop(gold, [0, yy + h, zz], r, 0.47, [1, 1, 1], [PI / 2, 0, 0]);
    for (let j = 0; j < 15; j++) {
      const a = (j * TAU) / 15;
      panel('#ffcf81', [10.48 * sin(a), yy - 0.19, zz + 10.48 * cos(a)], [1.92, 1.92, 0.34], 0.15, [
        0,
        a,
        0.785,
      ]);
    }
    lathe(
      turquoise,
      [
        [0.4, 9],
        [5.8, 9.3],
        [7.8, 12],
        [8, 14.7],
        [6.9, 17],
        [5.5, 18],
        [3.8, 19.35],
        [0.01, 20],
      ],
      [0, yy, zz],
    );
    loop(gold, [0, yy + 18, zz], 5.93, 0.44, [1, 1, 1], [PI / 2, 0, 0]);
    oval(gold, [0, yy + 20.7, zz], [1.49, 1.29, 1.49]);
    pipe(
      turquoise,
      [
        [6, yy + 12, zz],
        [10, yy + 13, zz],
        [12, yy + 16, zz],
        [15.5, yy + 18.4, zz],
      ],
      1.37,
    );
    pipe(
      ink,
      [
        [-5, yy + 11, zz],
        [-11, yy + 11, zz],
        [-12, yy + 15, zz],
        [-10, yy + 17, zz],
        [-5, yy + 16, zz],
      ],
      0.98,
    );
    pipe(
      gold,
      [
        [0, yy - 5, zz - 9],
        [0, yy - 5, zz - 14],
        [0, yy - 8, zz - 15],
      ],
      0.95,
    );
    panel(ink, [0, yy - 3.6, zz - 13], [4.25, 1.04, 1.42]);
  } else if (i === 3) {
    const h = neck - 5;
    for (const side of [-1, 1]) {
      oval('#b72a58', [side * 4.16, h, 9.6], [4.66, 3.1, 1.86], [0, side * 0.21, side * 0.16]);
      oval('#f67299', [side * 4.54, h + 0.34, 10.62], [3.84, 2.24, 1.26], [0, side * 0.2, side * 0.23]);
      const center = [side * 10, shoulder - 34, -15.9];
      oval('#63263e', center, [12.63, 33.3, 4.03], [0, 0, side * 0.121]);
      oval('#be4e73', [center[0], center[1], -17.7], [11.64, 31.5, 3.5], [0, 0, side * 0.121]);
      for (const n of [-1, 0, 1])
        pipe(
          '#f8aa96',
          Array.from({ length: 13 }, (_, j) => {
            const t = j / 12,
              x = side * (6.7 + 6.65 * t + n * 7.11 * sin(PI * t));
            return [
              x,
              shoulder - 6 - 56 * t,
              -17.74 - 3.64 * sqrt(1 - (t * 1.82 - 0.91) ** 2 - (n * 0.57 * sin(PI * t)) ** 2),
            ];
          }),
          0.21,
        );
      for (let k = 0; k < 3; k++)
        oval(gold, [side * (8 + k * 1.79), shoulder - 18 - k * 15, -21.07], [0.94, 0.97, 0.41]);
    }
    oval('#7f1f47', [0, h, 11.56], [2.16, 2.45, 1.76]);
    oval(gold, [0, h, 13.1], [1.17, 1.29, 0.5]);
  } else {
    // Curved chillies tied to a braided cord that follows the apron.
    const cord = [
      [-8, 168, -3],
      [-11, 164, 4],
    ];
    for (let j = -9; j <= 9; j++) {
      const x = j * 1.43,
        y = 143 + 16 * (j / 9) ** 2;
      cord.push([x, y, surface(x, y) + 1.29]);
    }
    cord.push([11, 164, 4], [8, 168, -3]);
    pipe('#e1bd78', cord, 0.39, 34);
    for (let j = -3; j <= 3; j++) {
      const x = j * 3.88,
        y = 143 + 16 * (x / 12.87) ** 2,
        z = surface(x, y) + 1.63,
        a = -j * 0.148;
      const h = 7.75 + 1.46 * sin(j * 2.37);
      const c = j % 3 ? '#bf2517' : '#eb4321';
      pipe(
        '#3c702e',
        [
          [x, y + 0.17, z],
          [x, y - 0.7, z + 0.43],
          [x, y - 1.45, z + 0.42],
        ],
        0.45,
        5,
      );
      oval('#447334', [x, y - 1.63, z + 0.34], [1.59, 0.87, 1.67]);
      const shape = new T.LatheGeometry(
        [
          [0.03, -h - 2],
          [0.66, -h],
          [1.47, -h * 0.64],
          [1.72, -3],
          [1.38, -1.9],
          [0.21, -1.63],
        ].map((v) => new T.Vector2(...v)),
        14,
      );
      const attr = shape.attributes.position;
      for (let k = 0; k < attr.count; k++) {
        const t = attr.getY(k) / h;
        attr.setX(k, attr.getX(k) + 1.35 * t * t * t);
        attr.setZ(k, attr.getZ(k) + t * t * 0.98);
      }
      shape.computeVertexNormals();
      add(shape, c, [x, y, z + 0.64], undefined, [-0.22, 0, a]);
    }
  }
}
