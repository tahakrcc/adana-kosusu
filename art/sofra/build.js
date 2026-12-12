import {milk} from './milk.js';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { add, block, grid, lathe, oval, pipe, ring, roll, start, tau, write } from './mesh.js';
const { PI, sin, cos, abs, sqrt, pow } = Math;
const pick = (arr) => arr[Math.floor(roll() * arr.length)];
const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), Math.max(0, Math.min(1, t)));
function kurus() {
  start('coin', 0.31, 0.28);
  const gold = '#ffba25';
  lathe(
    (p) => (abs(p.y) > 0.046 ? '#ffdf61' : '#ba6113'),
    [
      [0.383, -0.05],
      [0.421, -0.05],
      [0.436, -0.039],
      [0.436, 0.039],
      [0.421, 0.05],
      [0.383, 0.05],
    ],
    [0, 0, 0],
    56,
    [PI / 2, 0, 0],
  );
  for (let i = 0; i < 52; i++) {
    const a = (tau * i) / 52;
    block(
      i % 2 ? '#eba035' : '#ffcc51',
      [0.436 * cos(a), 0.436 * sin(a), 0],
      [0.005, 0.024, 0.065],
      [0, 0, a],
    );
  }
  for (const side of [-1, 1]) {
    add(new T.CircleGeometry(0.42, 56), '#ffffff', [0, 0, side * 0.051], [0, side === 1 ? 0 : PI, 0], (p) => [
      0.25 + (p.x * 0.5) / 0.844,
      0.5 - p.y / 0.844,
    ]);
    ring(gold, [0, 0, side * 0.052], 0.419, 0.009, [0, 0, 0], 52);
    ring('#fee787', [0, 0, side * 0.052], 0.347, 0.006, [0, 0, 0], 44);
  }
}
function drink() {
  start('salgam', 0.21, 0.055);
  const bands = [
    [0.001, -0.22],
    [0.141, -0.22],
    [0.166, -0.215],
    [0.184, -0.196],
    [0.191, -0.169],
    [0.191, -0.14],
    [0.186, -0.129],
    [0.186, 0.148],
    [0.191, 0.162],
    [0.191, 0.189],
    [0.182, 0.223],
    [0.166, 0.246],
    [0.128, 0.274],
    [0.093, 0.299],
    [0.078, 0.326],
    [0.076, 0.419],
    [0.089, 0.427],
    [0.09, 0.458],
    [0.069, 0.48],
    [0.001, 0.48],
  ];
  lathe(
    (p, n) => {
      const h = Math.atan2(p.x, p.z);
      const light = pow(abs(cos(h + 0.82)), 32) * 0.24 + pow(abs(cos(h - 0.98)), 100) * 0.56;
      return mix(
        p.y > 0.255 ? '#831040' : '#480921',
        p.y > 0.26 ? '#ff93af' : '#ec397f',
        light + Math.max(0, n.y) * 0.21,
      );
    },
    bands,
    [0, 0, 0],
    64,
  );
  ring('#9b1844', [0, -0.17, 0], 0.187, 0.005);
  ring('#ffb079', [0, 0.168, 0], 0.19, 0.005);
  ring('#ffc664', [0, -0.141, 0], 0.187, 0.005);
  lathe('#d91d28', [
    [0.073, 0.387],
    [0.083, 0.388],
    [0.086, 0.417],
    [0.087, 0.434],
  ]);
  ring('#f8b648', [0, 0.42, 0], 0.085, 0.005);
  lathe('#d80e28', [
    [0.074, 0.432],
    [0.094, 0.439],
    [0.095, 0.49],
    [0.089, 0.5],
    [0.055, 0.503],
    [0.001, 0.503],
  ]);
  for (let i = 0; i < 28; i++) {
    const a = (i * tau) / 28;
    block('#ff4c33', [0.096 * sin(a), 0.467, 0.096 * cos(a)], [0.008, 0.044, 0.006], [0, a, 0]);
  }
  ring('#fd7662', [0, 0.502, 0], 0.074, 0.003);
  for (const angle of [0, PI]) {
    const arc = 2.76;
    const label = new T.CylinderGeometry(0.189, 0.189, 0.284, 36, 1, true, -arc / 2, arc);
    add(label, '#ffffff', [0, 0.011, 0], [0, angle, 0], (p, n, i) => [
      0.5 + 0.5 * label.attributes.uv.getX(i),
      1 - label.attributes.uv.getY(i),
    ]);
  }
  for (let i = 0; i < 32; i++) {
    const a = roll() * tau,
      y = roll() > 0.32 ? 0.171 + roll() * 0.06 : -0.158 - 0.027 * roll(),
      r = y > 0.2 ? 0.18 - 0.43 * (y - 0.2) : 0.19;
    const u = 0.003 + roll() * 0.007;
    oval('#cb6184', [r * sin(a), y, r * cos(a)], [u, u * 1.34, u], [], 6);
  }
}
// A continuous flattened strip of minced meat, ridged where it was pressed
// onto the blade. Warm pepper flakes and cold char occupy separate bands.
function kebap() {
  start('kebap', 0.58);
  const tilt = 0.71;
  const at = (x, y, z) => [x * cos(tilt) - y * sin(tilt), x * sin(tilt) + y * cos(tilt), z];
  block('#a6b6c8', at(0.032, 0, 0), [1.116, 0.054, 0.024], [0, 0, tilt]);
  block('#f7e8cf', at(0.034, 0.024, 0.014), [1.095, 0.009, 0.005], [0, 0, tilt]);
  add(new T.ConeGeometry(0.037, 0.125, 4).scale(1, 1, 0.38), '#bcceda', at(0.639, 0, 0), [
    0,
    0,
    tilt - PI / 2,
  ]);
  add(new RoundedBoxGeometry(0.244, 0.099, 0.069, 2, 0.025), '#7d3113', at(-0.519, 0, 0), [0, 0, tilt]);
  for (const x of [-0.61, -0.457, -0.43]) block('#f5bb5c', at(x, 0, 0), [0.014, 0.101, 0.071], [0, 0, tilt]);
  for (const x of [-0.55, -0.48]) oval('#f3cc86', at(x, 0, 0.035), [0.011, 0.011, 0.005]);
  const meat = (u, a) => {
    const x = u * 0.708 - 0.393;
    const wriggle = sin(a * 4 + u * 44) * 0.04 + sin(a * 11 - u * 59) * 0.055 + sin(a * 6 - u * 101) * 0.032;
    const cut = pow(0.5 + 0.5 * cos(u * tau * 7 + 0.58 * sin(a * 2)), 2.1);
    const r = (1 + wriggle - 0.19 * cut) * Math.min(1, Math.sqrt(64 * Math.min(u, 1 - u)) + 0.065);
    return [x, 0.148 * r * cos(a), 0.098 * r * sin(a)];
  };
  grid(
    76,
    24,
    (u, a) => at(...meat(u, a)),
    (p, n, j) => {
      const u = Math.floor(j / 25) / 76,
        a = ((j % 25) * tau) / 24;
      const ridge = cos(tau * 7 * u + 0.58 * sin(a * 2));
      const crust = sin(u * 39 + a * 4) + cos(a * 7 - u * 76) + roll() * 0.85;
      if (crust > 1.83 || ridge > 0.9) return pick(['#421717', '#622113', '#371612']);
      return pick(['#b33213', '#de4a15', '#ad3511', '#e36524', '#a82e16', '#cb471c']);
    },
  );
  for (let j = 0; j < 99; j++) {
    const u = 0.04 + 0.92 * roll(),
      a = tau * roll(),
      q = 0.004 + roll() * 0.009;
    oval(
      pick(['#ffaf37', '#ff7c15', '#ffea95', '#39170d', '#4d231c']),
      at(...meat(u, a)),
      [q * 1.25, q, q],
      [0, 0, tilt],
      5,
    );
  }
  const tomato = at(0.428, 0, 0);
  oval((p) => (p.y > 0.075 ? '#fe5123' : '#dc1407'), tomato, [0.127, 0.127, 0.121], [0, 0, tilt], 22);
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6;
    oval('#506d10', at(0.529, cos(a) * 0.039, sin(a) * 0.042), [0.017, 0.022, 0.057], [a, 0, tilt], 8);
  }
  for (let j = 0; j < 9; j++) {
    const a = tau * roll(),
      y = 0.072 * sin(a);
    oval('#7b200e', at(0.43 + 0.08 * cos(a), y, 0.098), [0.009, 0.019, 0.008], [0, 0, tilt]);
  }
  const pepper = (u, a) => {
    const r = 0.057 * pow(1 - u, 0.58) + 0.003;
    return at(
      -0.328 + 0.621 * u,
      -0.125 - 0.096 * sin(PI * u) + r * cos(a),
      0.092 + r * sin(a) + 0.041 * sin(PI * u),
    );
  };
  grid(26, 12, pepper, () =>
    roll() > 0.91 ? '#536209' : pick(['#589a09', '#8acf14', '#99c600', '#64a612']),
  );
  pipe('#408017', [at(-0.316, -0.141, 0.094), at(-0.38, -0.118, 0.095), at(-0.448, -0.146, 0.132)], 0.014);
  oval('#538511', at(-0.327, -0.128, 0.096), [0.027, 0.061, 0.057], [0, 0, tilt]);
}
function dessert() {
  start('bici', 0.42);
  const mint = '#42e9ed',
    berry = '#c9003c';
  lathe(
    (p) => mix('#075772', '#00d4d7', (p.y + 0.207) * 3.85),
    [
      [0, -0.234],
      [0.126, -0.234],
      [0.156, -0.228],
      [0.157, -0.212],
      [0.128, -0.194],
      [0.094, -0.184],
      [0.086, -0.161],
      [0.096, -0.142],
      [0.159, -0.126],
      [0.219, -0.095],
      [0.28, -0.046],
      [0.309, 0.018],
      [0.316, 0.065],
      [0.31, 0.077],
      [0.289, 0.077],
      [0.28, 0.045],
      [0, 0.045],
    ],
  );
  ring(mint, [0, -0.218, 0], 0.149, 0.008);
  ring('#ffdc73', [0, -0.152, 0], 0.091, 0.006);
  ring('#fff6e3', [0, 0.058, 0], 0.309, 0.011);
  ring('#fff8db', [0, 0.002, 0], 0.301, 0.006);
  ring(berry, [0, 0.076, 0], 0.289, 0.009);
  for (let i = 0; i < 20; i++) {
    const a = (tau * i) / 20;
    block(
      i % 2 ? mint : '#fff1b4',
      [0.31 * sin(a), 0.032, 0.31 * cos(a)],
      [0.031, 0.031, 0.007],
      [-0.15, a, 0.785],
    );
  }
  oval('#c90448', [0, 0.069, 0], [0.297, 0.045, 0.297], [], 32);
  function ice(u, a) {
    const r = 0.262 * sin((u * PI) / 2) * (1 + 0.038 * sin(11 * a + u * 15) + 0.025 * cos(23 * a - u * 21));
    return [
      -r * sin(a),
      0.079 + 0.26 * cos((u * PI) / 2) ** 1.55 + 0.013 * sin(17 * a + u * 37) * u,
      r * cos(a),
    ];
  }
  grid(15, 38, ice, (p, n) =>
    mix(
      pick(['#e30339', '#c90040', '#ff386e', '#d40543']),
      pick(['#fffafe', '#fff5ee', '#ffdee2']),
      Math.max(0, (p.y - 0.18) * 4.6 + roll() * 0.72 - 0.35),
    ),
  );
  for (let i = 0; i < 83; i++) {
    const [x, y, z] = ice(0.15 + roll() * 0.8, roll() * tau),
      s = 0.008 + 0.017 * roll();
    add(
      new T.OctahedronGeometry(s),
      y > 0.244 ? '#fff7fa' : pick(['#ffd5db', '#ff4e7c', '#fff5f8', '#ff7f97']),
      [x, y, z],
      [roll(), roll(), roll()],
    );
  }
  for (let i = 0; i < 14; i++) {
    const a = (tau * i) / 14;
    add(
      new RoundedBoxGeometry(0.068, 0.076, 0.083, 1, 0.009),
      i % 4 === 1 ? '#ffaac8' : '#fff5e3',
      [0.248 * sin(a), 0.105 + roll() * 0.03, 0.248 * cos(a)],
      [roll() * 0.41, a, 0.13],
    );
  }
  for (let i = 0; i < 3; i++) {
    const x = -0.17 + 0.058 * i,
      y = 0.231 + 0.04 * i;
    add(new T.CylinderGeometry(0.068, 0.068, 0.037, 16), '#ffdf89', [x, y, 0.092], [1.31, -0.1, 0.41]);
    oval('#fff5b8', [x, y + 0.005, 0.111], [0.057, 0.054, 0.006], [0, 0, 0], 16);
    for (let j = 0; j < 3; j++)
      oval(
        '#bf7530',
        [x + 0.014 * cos(j * 2.1), y + 0.018 * sin(j * 2.1), 0.117],
        [0.006, 0.009, 0.006],
        [0, 0, j * 2.1],
        6,
      );
  }
  oval('#e10639', [0.019, 0.348, 0], [0.071, 0.062, 0.07], [], 18);
  pipe(
    '#4d7324',
    [
      [0.02, 0.391, 0],
      [0.054, 0.45, -0.027],
      [0.048, 0.465, -0.028],
    ],
    0.005,
  );
  oval('#50a018', [0.081, 0.435, -0.026], [0.055, 0.021, 0.019], [0, 0, -0.42]);
  pipe(
    '#f4c970',
    [
      [0.131, 0.173, -0.135],
      [0.232, 0.334, -0.164],
      [0.297, 0.464, -0.179],
    ],
    0.018,
  );
  oval('#ffd178', [0.286, 0.441, -0.176], [0.032, 0.079, 0.017], [0, 0, -0.45]);
}
function stuffed() {
  start('sirdan', 0.52);

  lathe(
    (p) => mix('#863321', '#f99b4c', 0.5 + 0.45 * sin(74 * p.y)),
    [
      [0, -0.172],
      [0.242, -0.172],
      [0.25, -0.158],
      [0.339, -0.127],
      [0.388, -0.092],
      [0.403, -0.057],
      [0.393, -0.041],
      [0.368, -0.06],
      [0.344, -0.097],
      [0.315, -0.111],
      [0, -0.111],
    ],
  );
  ring('#ffcb71', [0, -0.052, 0], 0.395, 0.012);
  ring('#f9ae55', [0, -0.14, 0], 0.305, 0.008);
  for (let i = 0; i < 28; i++) {
    const a = (tau * i) / 28;
    oval('#f69940', [0.378 * sin(a), -0.089, 0.378 * cos(a)], [0.021, 0.018, 0.014], [0, a, 0], 7);
  }
  oval('#b04619', [0, -0.105, 0], [0.337, 0.017, 0.337], [0, 0, 0], 26);
  // A single curved pouch: a broad filled base, narrowing into an upturned neck.
  const path = new T.CatmullRomCurve3(
    [
      [-0.314, 0.039, 0.025],
      [-0.224, 0.072, 0.028],
      [-0.089, 0.08, 0.023],
      [0.058, 0.075, 0.009],
      [0.193, 0.127, -0.014],
      [0.245, 0.225, -0.008],
      [0.245, 0.316, 0.016],
      [0.205, 0.398, 0.055],
    ].map((p) => new T.Vector3(...p)),
  );
  function point(u, a) {
    const q = path.getPoint(u),
      v = path.getTangent(u);
    const r = [0.012, 0.166, 0.188, 0.173, 0.129, 0.086, 0.071, 0.054],
      k = Math.min(6, Math.floor(7 * u));
    const w =
      T.MathUtils.lerp(r[k], r[k + 1], 7 * u - k) *
      (1 + 0.033 * cos(9 * a + u * 3) + 0.025 * sin(54 * u + 3 * sin(a)));
    return [q.x - v.y * w * cos(a), q.y + v.x * w * cos(a), q.z + w * sin(a)];
  }
  grid(52, 34, point, (p, n, i) => {
    const a = ((i % 35) * tau) / 34,
      u = Math.floor(i / 35) / 52;
    return mix(
      '#992c09',
      '#ffcb74',
      0.44 + 0.18 * sin(a * 9 + u * 3) + 0.12 * sin(52 * u + 3 * sin(a)) + 0.28 * roll(),
    );
  });
  oval('#cb752f', path.getPoint(0.04).toArray(), [0.038, 0.067, 0.067]);
  oval('#c57425', path.getPoint(1).toArray(), [0.053, 0.041, 0.052]);
  for (let k = 0; k < 14; k++) {
    const a = k * 2.4,
      r = 0.035 * sqrt(k / 14);
    oval(
      k % 3 ? '#ffe2aa' : '#f5a33a',
      [0.185 + r * sin(a), 0.429 + 0.45 * r * sin(a), 0.067 + r * cos(a)],
      [0.013, 0.009, 0.007],
      [0, a, 0.23],
      7,
    );
  }
  const seam = Array.from({ length: 18 }, (_, j) => point(0.082 + j * 0.048, 0.94));
  pipe('#88411d', seam, 0.009, 24);
  for (let i = 0; i < 10; i++) {
    const u = 0.145 + i * 0.074;
    pipe('#ffeaac', [point(u - 0.024, 0.69), point(u, 0.938), point(u + 0.019, 1.15)], 0.006, 4, 5);
  }
  for (let i = 0; i < 105; i++) {
    const u = 0.1 + roll() * 0.86,
      a = roll() * tau;
    oval(
      pick(['#803715', '#d92008', '#933300', '#f4400a']),
      point(u, a),
      [0.011, 0.006, 0.007],
      [roll(), roll(), roll()],
      5,
    );
  }
  for (let i = 0; i < 24; i++) {
    const a = roll() * tau;
    oval('#ffe1a0', [0.269 * sin(a), -0.077, 0.258 * cos(a)], [0.026, 0.012, 0.011], [0, a, 0.19], 6);
  }
  const lemon = [-0.165, -0.056, 0.256];
  add(
    new T.CylinderGeometry(0.126, 0.126, 0.064, 28, 1, false, PI / 2, PI).rotateX(PI / 2).rotateZ(0.25),
    '#ffb300',
    lemon,
  );
  for (let j = 0; j < 5; j++) {
    const arc = PI / 5;
    add(
      new T.CircleGeometry(0.102, 8, j * arc + 0.03, arc - 0.06),
      j % 2 ? '#fff17b' : '#ffdf32',
      [lemon[0], lemon[1], 0.289],
      [0, 0, 0.25],
    );
  }
  add(new T.TorusGeometry(0.108, 0.007, 5, 24, PI), '#fffaca', [lemon[0], lemon[1], 0.289], [0, 0, 0.25]);
  block('#fff4aa', [lemon[0], lemon[1], 0.289], [0.227, 0.009, 0.006], [0, 0, 0.25]);
  for (let i = 0; i < 3; i++) {
    const x = 0.053 + 0.055 * i,
      z = 0.28 - 0.043 * i;
    oval('#4d9f1a', [x, -0.026, z], [0.049, 0.024, 0.079], [0.48, i * 0.48, 0.4]);
    oval('#80c123', [x + 0.037, -0.014, z], [0.029, 0.024, 0.066], [0.58, 1.21, 0.61]);
  }
}
kurus();
kebap();
drink();
stuffed();
dessert();
milk();
write();
