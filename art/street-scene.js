import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function buildStreet({ scene, chase, actors, shadow, material, signboard, box, texture, catalog }) {
  const sphere = new T.SphereGeometry(1, 20, 14);
  const block = new RoundedBoxGeometry(1, 1, 1, 2, 0.085);
  function solid(group, geo, col, x, y, z, w, h, d) {
    const mesh = new T.Mesh(geo, typeof col === 'string' ? material(col) : col);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    group.add(mesh);
    return mesh;
  }
  function rounded(g, ...args) {
    return solid(g, block, ...args);
  }
  const fruit = texture((ctx, size) => {
    ctx.fillStyle = '#175b28';
    ctx.fillRect(0, 0, size, size);
    for (let j = -1; j < 13; j++) {
      ctx.beginPath();
      for (let y = 0; y <= size; y++) {
        const x = (j * size) / 12 + 5 * Math.sin(y * 0.052 + j) + 2 * Math.sin(y * 0.26);
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = '#88b32a';
      ctx.lineWidth = 21;
      ctx.stroke();
      ctx.strokeStyle = '#b3c849';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  }, 512);
  const melon = new T.Mesh(sphere, new T.MeshStandardMaterial({ map: fruit, roughness: 0.56 }));
  const ball = new T.Group();
  melon.scale.set(0.5, 0.43, 0.43);
  ball.add(melon);
  catalog.karpuz = ball;
  const truck = new T.Group();
  scene.add(truck);
  rounded(truck, '#307486', 0, 1.16, -1.3, 1.9, 2.2, 1.28);
  rounded(truck, '#263840', 0, 1.64, -1.28, 1.95, 0.84, 1.14);
  rounded(truck, '#237286', 0, 0.58, 0.07, 2, 0.4, 3.6);
  const bed = new T.Group();
  truck.add(bed);
  bed.position.set(0, 0.77, 1.79);
  box(bed, 0, 0, -1.14, 1.94, 0.16, 2.3, '#8a5733');
  for (const side of [-1, 1]) {
    for (const z of [-1.14, 1.13]) {
      solid(
        truck,
        new T.CylinderGeometry(0.39, 0.39, 0.22, 20),
        '#28302a',
        side * 0.96,
        0.4,
        z,
        1,
        1,
        1,
      ).rotation.z = Math.PI / 2;
      solid(truck, sphere, '#dab289', side * 1.08, 0.4, z, 0.04, 0.19, 0.19);
    }
    for (let i = 0; i < 3; i++) box(bed, side * 0.98, 0.14 + 0.23 * i, -1.14, 0.08, 0.18, 2.33, '#a36932');
    box(truck, side * 0.76, 0.55, 1.92, 0.32, 0.18, 0.06, '#ef3921');
  }
  for (let i = 0; i < 9; i++) {
    const m = melon.clone();
    m.scale.setScalar(0.314);
    m.position.set(((i % 3) - 1) * 0.63, 0.39, -0.34 - Math.floor(i / 3) * 0.65);
    bed.add(m);
  }
  signboard(truck, 'KARPUZ', 0.94, 1.89, 1.78, 0.43, '#fff5da', '#26633a');
  const car = new T.Group();
  catalog.gelin = car;
  rounded(car, '#f8e5cf', 0, 0.61, 0, 1.58, 0.66, 2.7);
  rounded(car, '#284460', 0, 1.02, -0.17, 1.34, 0.69, 1.67);
  rounded(car, '#f9eee4', 0, 1.37, -0.19, 1.37, 0.1, 1.46);
  for (const side of [-1, 1]) {
    for (const z of [-0.86, 0.86]) solid(car, sphere, '#282433', side * 0.72, 0.3, z, 0.16, 0.31, 0.31);
    rounded(car, '#fff490', side * 0.54, 0.67, 1.35, 0.34, 0.18, 0.03);
    box(car, side * 0.31, 0.955, 0.93, 0.08, 0.03, 1.08, '#e63a46').rotation.y = -side * 0.59;
  }
  signboard(car, 'EVLENİYORUZ', 0.42, 1.36, 0.91, 0.18, '#bc2831', '#fffde5');
  const cone = new T.Group();
  catalog['külah'] = cone;
  solid(cone, new T.ConeGeometry(0.19, 0.52, 14), '#cc853d', 0, 0.26, 0, 1, 1, 1).rotation.z = Math.PI;
  solid(cone, sphere, '#ff6691', 0, 0.57, 0, 0.205, 0.205, 0.205);
  const dance = new T.Group();
  catalog.halay = dance;
  for (const side of [-1, 1]) {
    const index = side < 0 ? 1 : 2;
    const actor = actors[index].r.clone(true);
    actor.getObjectByName('fular').visible = actor.getObjectByName('canta').visible = false;
    dance.add(actor);
    actor.position.x = side * 0.4;
    for (const arm of [-1, 1]) actor.getObjectByName('arm' + arm + '_' + index).rotation.z = arm * 1.12;
  }
  function uniform(torso, k) {
    const color = k ? '#05605b' : '#bb2b1d';
    rounded(torso, color, 0, 0.34, -0.147, 0.438, 0.59, 0.036);
    rounded(torso, color, 0, 0.34, 0.142, 0.421, 0.62, 0.028);
    box(torso, 0, 0.25, -0.168, 0.5, 0.046, 0.014, '#fff0be');
    signboard(torso, k ? 'ŞIRDAN' : 'KEBAP', 0.43, -0.168, 0.42, 0.136, '#fff8d6', color);
    torso.children.at(-1).rotation.y = Math.PI;
    solid(torso, new T.CylinderGeometry(0.129, 0.114, 0.101, 24), '#fff1df', 0, 1.145, 0, 1, 1, 1);
    for (let j = -1; j <= 1; j++) solid(torso, sphere, '#fff2df', 0.064 * j, 1.211, 0, 0.1, 0.08, 0.155);
  }

  const pursuers = [4, 0, 1, 0].map((index, k) => {
    const model = actors[index].r.clone(true);
    chase.add(model);
    const torso = model.getObjectByName('upperBody');
    model.getObjectByName('fular').visible = false;
    model.getObjectByName('canta').visible = false;
    if (k === 1) uniform(torso, k);
    if (k === 3) {
      rounded(torso,'#5f3625',0,.36,-.147,.42,.54,.027);
      signboard(torso,'ÇAYCI',.48,-.172,.37,.123,'#fff1bf','#5f3625');
      torso.children.at(-1).rotation.y=Math.PI;
    }
    if (k === 2) rounded(model.getObjectByName('elbow1_1'), '#dd4d3a', 0, -0.28, 0.07, 0.12, 0.28, 0.06);
    const limbs = [-1, 1].map((side) =>
      ['leg', 'knee', 'arm', 'elbow'].map((n) => model.getObjectByName(n + side + '_' + index)),
    );
    const shade = shadow.clone();
    chase.add(shade);
    return { model, limbs, shade };
  });
  const grill = new T.Group();
  chase.add(grill);
  for (const side of [-1, 1]) {
    for (const z of [-0.25, 0.25]) box(grill, side * 0.65, 0.42, z, 0.047, 0.82, 0.047, '#382725');
    box(grill, side * 0.67, 1.66, -0.33, 0.04, 1.72, 0.04, '#764524');
  }
  rounded(grill, '#552e2a', 0, 0.83, 0, 1.59, 0.32, 0.72);
  for (let j = -4; j <= 4; j++) {
    const x = j * 0.18;
    box(grill, x, 1, 0, 0.018, 0.025, 1, '#584230');
    for (let i = -2; i <= 2; i++)
      solid(grill, sphere, i === 2 ? '#d63414' : '#9f3c1c', x, 1.025, i * 0.13, 0.079, 0.082, 0.102);
    const red = j % 2 ? '#fff1bf' : '#cc3223';
    box(grill, x, 2.52, -0.18, 0.182, 0.05, 1.14, red).rotation.x = 0.18;
    rounded(grill, red, x, 2.33, 0.38, 0.183, 0.24, 0.05);
  }
  signboard(grill, 'ADANA KEBAP', 0.78, 0.37, 1.45, 0.32, '#fff3ce', '#a63021');
  const haze = texture((g, s) => {
    const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grad.addColorStop(0, '#fffde8ae');
    grad.addColorStop(1, '#fffde800');
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
  }, 64);
  const steam = Array.from({ length: 10 }, () => {
    const puff = new T.Sprite(new T.SpriteMaterial({ map: haze, transparent: true, depthWrite: false }));
    grill.add(puff);
    return puff;
  });
  const exitSigns = new T.Group();
  scene.add(exitSigns);
  const boards = [-1, 1].map((side) => {
    const group = new T.Group();
    exitSigns.add(group);
    group.position.x = side * 2.12;
    box(group, 0, 1.6, 0, 0.07, 3.2, 0.07, '#435a59');
    return group;
  });
  const labels = [
    'Taşköprü',
    'Kazancılar',
    'Büyük Saat',
    'Ziyapaşa',
    'Çakmak Cd.',
    'Baraj Yolu',
    'Portakal Çiçeği','Optimum AVM','Narenciye','Pamuk Tarlaları','Varda Köprüsü',
  ];
  const arrows = boards.map((group, i) =>
    labels.map((name) => {
      signboard(group, i ? name + ' →' : '← ' + name, 3.17, 0.06, 2.88, 0.72, '#fffeef', '#146155');
      return group.children.at(-1);
    }),
  );
  const bike = new T.Group();
  scene.add(bike);
  for (const z of [-0.56, 0.56]) {
    solid(bike, new T.TorusGeometry(0.36, 0.038, 8, 26), '#243441', 0, 0.38, z, 1, 1, 1).rotation.y =
      Math.PI / 2;
    box(bike, 0, 0.62, z * 0.78, 0.05, 0.6, 0.06, '#129184').rotation.x = z * 0.8;
  }
  box(bike, 0, 0.58, 0, 0.06, 0.06, 1.14, '#fc601c');
  box(bike, 0, 0.83, 0, 0.06, 0.06, 0.86, '#fc601c');
  box(bike, 0, 0.96, -0.44, 0.09, 0.09, 0.31, '#402f31');
  box(bike, 0, 1, 0.41, 0.56, 0.045, 0.07, '#284441');
  const bus = new T.Group();
  scene.add(bus);
  rounded(bus, '#ffbb37', 0, 1.26, 0, 2.1, 1.95, 4.2);
  rounded(bus, '#285169', 0, 1.58, 0, 2.14, 0.77, 4.24);
  for (const x of [-1, 1])
    for (const z of [-1.33, 1.33]) solid(bus, sphere, '#283330', x, 0.43, z, 0.23, 0.41, 0.41);
  signboard(bus, 'DOLMUŞ', 2.14, 2.13, 1.32, 0.33, '#1f323c', '#fff3ca');
  const boat = new T.Group();
  scene.add(boat);
  solid(boat, sphere, '#9b4435', 0, 0, 0, 0.98, 0.31, 2.01);
  solid(boat, sphere, '#ffefcf', 0, 0.21, 0, 0.85, 0.13, 1.74);
  box(boat, 0, 1, 0, 0.06, 2, 0.06, '#402926');
  solid(boat, new T.ConeGeometry(0.86, 1.73, 3), '#fff0cc', 0, 1.2, 0, 1, 1, 0.23);
  const flags = new T.Group();
  scene.add(flags);
  for(const side of [-1,1]) box(flags,side*4.12,3.58,0,.075,7.16,.075,'#725834');
  const rope = new T.CatmullRomCurve3(Array.from({length:19},(_,i)=>{
    const x = (i-9)*4.12/9;
    return new T.Vector3(x,6.13+x*x*.052,0);
  }));
  solid(flags,new T.TubeGeometry(rope,24,.017,4),'#68452a',0,0,0,1,1,1);
  for (let j = -8; j <= 8; j++) {
    const flag = solid(
      flags,
      new T.ConeGeometry(0.27, 0.59, 3),
      ['#f65935', '#fcc642', '#28969b'][(j + 9) % 3],
      j * 0.48,
      5.84 + j * j * 0.012,
      0,
      1,
      1,
      0.1,
    );
    flag.rotation.z = Math.PI;
  }
  const petals = new T.InstancedMesh(new T.BoxGeometry(0.07, 0.11, 0.014), new T.MeshBasicMaterial(), 96);
  petals.frustumCulled = false;
  chase.add(petals);
  const flake = new T.Object3D();
  for (let i = 0; i < petals.count; i++)
    petals.setColorAt(i, new T.Color([0xff6e15, 0xfff5d9, 0xf43859, 0xffb700][i % 4]));
  const smokeStall = grill.clone(true);
  scene.add(smokeStall);
  const balcony = new T.Group();
  scene.add(balcony);
  box(balcony, 0, 1.65, 0, 2.5, 3.3, 1.05, '#dc935e');
  box(balcony, 0, 2.46, 0.54, 1.8, 1.3, 0.04, '#394748');
  box(balcony, 0, 3.32, 0, 2.64, 0.12, 1.28, '#793828');
  function extra(parent,i,x,y,z){
    const r=actors[i].r.clone(true);r.visible=true;r.position.set(x,y,z);parent.add(r);
    for(const n of ['fular','signature','canta'])r.getObjectByName(n).visible=false;
    return r;
  }
  const aunt=extra(balcony,1,0,1.37,.53);
  const cook=extra(smokeStall,4,0,0,-.48);
  const fan=box(cook.getObjectByName('elbow1_4'),0,-.48,0,.29,.34,.04,'#d49d52');
  const rug = new T.Group();
  balcony.add(rug);
  rug.position.set(0, 2.33, 0.6);
  box(rug, 0, -0.74, 0, 1.54, 1.5, 0.04, '#a41d30');
  for (const side of [-1, 1]) {
    box(rug, side * 0.67, -0.74, 0.024, 0.065, 1.47, 0.018, '#ffc667');
    box(rug, 0, side * 0.65 - 0.74, 0.024, 1.48, 0.07, 0.018, '#ffce8a');
  }
  box(rug, 0, -0.74, 0.03, 0.64, 0.64, 0.02, '#f6ae41').rotation.z = 0.785;
  box(rug, 0, -0.74, 0.05, 0.41, 0.41, 0.018, '#174954').rotation.z = 0.785;
  const lights = new T.Group();
  scene.add(lights);
  const lamp = new T.MeshBasicMaterial({ color: 0xffca58 });
  for (const side of [-1, 1])
    for (let i = -3; i <= 3; i++) box(lights, side * 4.4, 2.5, i * 7, 0.16, 3.2, 0.16, '#323c45');
  for (const child of lights.children.slice())
    solid(lights, sphere, lamp, child.position.x, 4.22, child.position.z, 0.24, 0.33, 0.24);
  return function street(s, place, zone, stacked) {
    const menu = s.mode === 'menu',
      t = s.time;
    const show = s.run.event;
    const section = s.dist % 320;
    exitSigns.visible = !menu && !!s.exits[Math.floor(s.dist/320)] && section > 191 && section < 286;
    if (exitSigns.visible) {
      const exits = s.exits[Math.floor(s.dist / 320)];
      arrows.forEach((group, i) => group.forEach((mesh, id) => (mesh.visible = id === exits[i])));
      exitSigns.rotation.y = 0;
      place(exitSigns, 274 - section, 0);
    }
    bike.visible = zone === 5;
    bike.rotation.y = 0.06;
    place(bike, 55 - (section % 80), 3.92);
    bus.visible = zone === 4 && !s.run.bus;
    bus.rotation.y = 0;
    place(bus, 62 - (section % 98), -3.94);
    boat.visible = zone === 0 && section > 81 && section < 220;
    boat.rotation.y = 0.64;
    boat.position.y = -2.8 + 0.08 * Math.sin(t * 2);
    place(boat, 172 - section, 7.6);

    truck.visible = show?.kind === 'melon' && !menu;
    if (truck.visible) {
      truck.rotation.y = -show.side * 0.16;
      place(truck, show.at + 3 - s.dist, show.side * 2.23);
      bed.rotation.x = 0.44 * T.MathUtils.smoothstep(s.dist, show.at - 56, show.at - 22);
    }
    petals.visible = (zone === 6 || zone === 8 || show?.kind==='derby') && !s.reducedMotion && !s.lowQuality;
    if (petals.visible) {
      for (let i = 0; i < petals.count; i++) {
        flake.position.set(
          5 * Math.cos(i * 173) + 0.7 * Math.sin(t * 2 + i),
          6 - ((t * 1.8 + i * 0.94) % 6),
          2 - ((i * 1.77 + 32 - (s.dist % 32) + 32) % 32),
        );
        flake.rotation.set(i * t * 0.07, i, t * 2 + i);
        flake.updateMatrix();
        petals.setMatrixAt(i, flake.matrix);
      }
      petals.instanceMatrix.needsUpdate = true;
    }
    flags.visible = !s.run.flight && (zone === 6 || zone === 8 || show?.kind === 'derby');
    flags.rotation.y = 0;
    place(flags, 34 - (s.dist % 42), 0);
    lights.visible = s.run.night>.47 && zone!==10;
    lights.rotation.y = 0;
    place(lights, 18 - (s.dist % 7), 0);
    const gx = stacked ? 1.49 : 2.05;
    const gz = stacked ? -4.72 : -2.36;
    balcony.visible = show?.kind === 'dust';
    smokeStall.visible = show?.kind === 'smoke';
    if (balcony.visible) {
      balcony.rotation.y = -show.side * 1.05;
      place(balcony, show.at - s.dist, show.side * 4.01);
      for(const d of [-1,1])aunt.getObjectByName('arm'+d+'_1').rotation.x=-.86-.21*Math.sin(t*13);
      rug.rotation.x = -0.52 - 0.44 * Math.sin(t * 13);
    }
    if (smokeStall.visible) {
      cook.getObjectByName('arm1_4').rotation.x=-1.32-.34*Math.sin(t*12);
      fan.rotation.x=.4*Math.sin(t*12);
      smokeStall.rotation.y = -show.side * 0.82;
      place(smokeStall, show.at - s.dist, show.side * 3.94);
      smokeStall.children
        .filter((o) => o.isSprite)
        .forEach((p, i) => {
          const a = (t * 0.57 + i * 0.31) % 1;
          p.position.set(-show.side * a * 1.4, 1 + a * 1.45, a * 1.4);
          p.scale.setScalar(0.4 + 2 * a);
          p.material.opacity = 1 - a;
        });
    }
    grill.visible = menu&&!s.run.previewCar;
    grill.position.set(gx, 0, gz);
    grill.rotation.y = -0.38;
    if (menu)
      steam.forEach((p, i) => {
        const a = (t * 0.68 + i * 0.41) % 1;
        p.position.set(0.37 * Math.cos(i * 4) + a * 0.12, 1 + a * 1.16, 0.07);
        p.scale.setScalar(0.19 + a * 0.58);
        p.material.opacity = 1 - a;
      });
    for (const [k, { model, shade, limbs }] of pursuers.entries()) {
      model.visible = shade.visible = menu ? !s.run.previewCar && k === 0 && s.id!==4 : !s.run.drive && k === s.run.chase && (!s.intro||s.intro.t>.91);
      if (!model.visible) continue;
      const caught = T.MathUtils.smoothstep(s.fall, 0, 1.1);
      const stride = menu ? 0 : Math.sin(t * 13.2) * (1 - caught);
      const offset = 0.87 - 1.74 * T.MathUtils.smoothstep(s.x, 0.1, 0.76);
      model.position.set(
        menu ? gx + 0.04 : T.MathUtils.lerp(s.run.follow,s.x,caught)*1.75 + offset * (0.72 + caught * 0.4),
        0.055 * Math.abs(stride),
        menu ? gz - 0.68 : T.MathUtils.lerp(s.run.close, .64, caught),
      );
      model.rotation.set(0, menu ? -0.33 : Math.PI + 2.13 * caught * Math.sign(offset), stride * 0.045);
      if(!menu&&s.run.bus?.legacy){
        const bus=s.run.bus,deck=window.legacyTransit.level(s.dist-bus.at-model.position.z);
        if(deck && Math.abs(model.position.x-1.75*bus.lane)<1.13){
          if(s.run.boarded){model.position.x=1.75*bus.lane;model.position.y+=deck}
          else model.position.x=0;
        }
      }
      if(!menu&&s.run.bus?.vehicles){
        const d=s.dist-model.position.z;
        for(const v of s.run.bus.vehicles){
          if(d<v.start-.5||d>v.end+.4||Math.abs(model.position.x-v.l*1.75)>1.19)continue;
          model.position.x=v.l===0?(model.position.x<0?-1.75:1.75):0;
        }
      }
      shade.position.set(model.position.x, 0.021+model.position.y-.055*Math.abs(stride), model.position.z);
      limbs.forEach(([leg, knee, arm, elbow], i) => {
        const step = (i ? 1 : -1) * stride;
        leg.rotation.x = -0.74 * step;
        knee.rotation.x = 0.74 * Math.max(0, step);
        arm.rotation.x = menu ? -0.34 : 0.75 * step - caught*(.44+(i?.26:.13)*Math.sin(s.fall*8));
        elbow.rotation.x = menu ? -0.96 + 0.2 * Math.sin(t * 3 + i) : -0.81;
      });
    }
  };
}
