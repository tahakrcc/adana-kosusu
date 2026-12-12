import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const turn = Math.PI * 2;
function fireTrail() {
  const material = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 st;
      void main(){
        st=uv;
        float v=uv.y;
        vec3 p=vec3((uv.x-.5)*1.46,.78-.65*v+.28*v*v,.12+v*2.95);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform float clock;
      varying vec2 st;
      void main(){
        float v=st.y;
        float drift=13.*v-clock*9.;
        float x=2.*st.x-1.+v*(.11*sin(drift)+.065*sin(drift*1.89));
        float flicker=.12*sin(18.*x+drift)+.08*sin(29.*x-drift*.5)+.07*sin(43.*x+drift*1.4);
        float heat=1.-v-abs(x)*(.95+.20*sin(drift)) + flicker*smoothstep(0.,.5,v);
        heat-=.32*exp(-v*16.);
        vec3 c=mix(vec3(.95,.018,.002),vec3(1.,.30,.008),smoothstep(.04,.29,heat));
        c=mix(c,vec3(1.,.89,.12),smoothstep(.27,.54,heat));
        c=mix(c,vec3(1.,1.,.91),smoothstep(.52,.79,heat));
        float alpha=smoothstep(-.1,.11,heat)*smoothstep(0.,.1,v)*(1.-smoothstep(.82,1.,v));
        gl_FragColor=vec4(c,alpha);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1, 1, 10), material);
  mesh.frustumCulled = false;
  return mesh;
}

export function makePickupEffects(parent) {
  const root = new T.Group(),
    ice = new T.Group(),
    spice = new T.Group(),
    fire = new T.Group();
  parent.add(root);
  root.add(ice, spice, fire);
  const trail = fireTrail();
  fire.add(trail);
  const shard = new T.OctahedronGeometry(1);
  const cube = new RoundedBoxGeometry(0.185, 0.185, 0.185, 2, 0.04);
  const frost = new T.MeshPhongMaterial({
    color: 0x57edff,
    emissive: 0x0d6685,
    shininess: 75,
    transparent: true,
    opacity: 0.89,
  });
  const syrup = new T.MeshPhongMaterial({ color: 0xef1559, emissive: 0x810022 });
  function batch(group, count, geometry, material) {
    const particles = new T.InstancedMesh(geometry, material, count);
    particles.frustumCulled = false;
    particles.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(particles);
    return particles;
  }
  const cubes = batch(ice, 9, cube, frost);
  const drops = batch(ice, 9, new T.SphereGeometry(1, 8, 6), syrup);
  const seeds = batch(spice, 36, shard, new T.MeshBasicMaterial());
  const sparks = batch(fire, 28, shard, new T.MeshBasicMaterial());
  for (const particles of [seeds, sparks]) {
    for (let i = 0; i < particles.count; i++) {
      const colors = particles === seeds ? [0xe2380d, 0xffbc19, 0x9d3e0e] : [0xfff79c, 0xff9f13, 0xff4d0a];
      particles.setColorAt(i, new T.Color(colors[i % 3]));
    }
  }
  const ring = new T.Mesh(new T.TorusGeometry(0.82, 0.018, 6, 68), syrup);
  ice.add(ring);
  const point = new T.Object3D();
  function put(group, i) {
    point.updateMatrix();
    group.setMatrixAt(i, point.matrix);
  }
  let hadShield = false,
    burst = -1;
  return function draw(s, lift, crouch) {
    root.visible = s.mode === 'run' || s.mode === 'paused';
    if (!root.visible) {
      hadShield = false;
      burst = -1;
      return;
    }
    const t = s.time;
    root.position.set(s.x * 1.75, lift, 0);
    root.scale.y = 1 - crouch * 0.47;
    if (hadShield && !s.shield) burst = t;
    hadShield = !!s.shield;
    const crack = s.shield ? 0 : Math.min(1, (t - burst) / 0.42);
    ice.visible = crack < 1;
    if (ice.visible) {
      ring.visible = !!s.shield;
      ring.rotation.set(Math.PI / 2 + 0.38, t * 1.9, 0, 'YXZ');
      ring.position.y = 0.94;
      for (let i = 0; i < cubes.count; i++) {
        const a = t * 2 + (i * turn) / 9,
          r = 0.82 + crack * 0.75;
        point.position.set(
          Math.cos(a) * r,
          1 + 0.64 * Math.sin(a * 2 + t) + crack * (1 - 1.3 * crack),
          Math.sin(a) * r,
        );
        point.rotation.set(t + i, a, t * 3 + i);
        point.scale.setScalar(1 - crack);
        put(cubes, i);
        point.position.y -= 0.135;
        point.scale.set(0.056, 0.086, 0.056).multiplyScalar(1 - crack);
        put(drops, i);
      }
      cubes.instanceMatrix.needsUpdate = drops.instanceMatrix.needsUpdate = true;
    }
    spice.visible = s.spice > 0;
    if (spice.visible) {
      for (let i = 0; i < seeds.count; i++) {
        const u = (i * 0.618 + t * 1.22) % 1,
          a = u * 4.2 + (i % 2) * Math.PI + i * 0.06;
        const r = 1.8 - 1.48 * u;
        point.position.set(Math.cos(a) * r, 0.14 + u * 1.1, Math.sin(a) * r * 0.57);
        point.rotation.set(a, i, a * 2);
        point.scale.set(0.043, 0.11, 0.042).multiplyScalar(Math.sin(u * Math.PI) * Math.min(1, s.spice * 3));
        put(seeds, i);
      }
      seeds.instanceMatrix.needsUpdate = true;
    }
    fire.visible = s.boost > 0;
    if (fire.visible) {
      trail.material.uniforms.clock.value = t;
      fire.scale.set(1, 1, Math.min(1, s.boost * 3) * (s.inferno ? 1.32 : 1));
      for (let i = 0; i < sparks.count; i++) {
        const u = (i * 0.618 + t * (1.35 + (i % 5) * 0.16)) % 1;
        point.position.set(
          (0.24 + u * 0.74) * Math.sin(i * 23.4),
          0.5 + u * (0.4 + 0.35 * Math.cos(i * 5)),
          0.15 + u * 2.9,
        );
        point.rotation.set(0.25, 0, i * 0.17);
        point.scale.set(0.041, 0.078, 0.104).multiplyScalar(1 - u);
        put(sparks, i);
      }
      sparks.instanceMatrix.needsUpdate = true;
    }
  };
}
