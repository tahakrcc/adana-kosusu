import {styleBonus} from './festival.js';
import * as T from 'three';
import { wearSignature } from './wardrobe.js';

// This scene is independent of the track, so the camera can orbit without
// moving the runner, track, pursuers, or other players.
export function fittingStudio({ actors, dress, shadow }) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(28, 1, 0.05, 42);
  const models = actors.map(({ r }, i) => {
    const m = r.clone(true);
    scene.add(m);
    const torso = m.getObjectByName('upperBody');
    const limbs = [-1, 1].map((side) =>
      ['arm', 'elbow', 'leg', 'knee', 'foot'].map((j) => m.getObjectByName(j + side + '_' + i)),
    );
    return { m, torso, limbs };
  });
  const hemi = new T.HemisphereLight(0xfffaff, 0xdde1ee, 1.63);
  const soft = new T.DirectionalLight(0xffefda, 2.22),
    edge = new T.DirectionalLight(0xffe8b8, 2.95),
    fill = new T.DirectionalLight(0xb2ecff, 0.81);
  soft.position.set(-3, 4, 3.8);
  edge.position.set(1, 3, -3);
  fill.position.set(4, 1, 3);
  scene.add(hemi, soft, edge, fill);
  const xy = new T.Vector2();
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms: { center: { value: xy }, screen: { value: new T.Vector2() } },
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.9999,1.);}',
      fragmentShader: `uniform vec2 center,screen;varying vec2 v;
  void main(){
    vec2 p=(v-center)*screen;
    float d=length(p*vec2(1.,.78));
    vec3 c=mix(vec3(.042,.167,.20),vec3(.17,.465,.465),exp(-d*d*3.3));
    c+=vec3(.11,.105,.06)*exp(-d*d*9.);
    float r=length(p-vec2(0.,.045));
    c+=vec3(.062,.062,.039)*(1.-smoothstep(.412,.414,r));
    c+=vec3(.12,.097,.045)*(1.-smoothstep(.0008,.0025,abs(r-.428)));
    float a=atan(p.y-.045,p.x);
    float tick=1.-smoothstep(.025,.066,abs(sin(36.*a)));
    c+=vec3(.20,.19,.095)*tick*smoothstep(.432,.434,r)*(1.-smoothstep(.445,.448,r));
    c=mix(c,vec3(.021,.108,.142),smoothstep(.19,.65,-p.y));
    float noise=fract(sin(dot(gl_FragCoord.xy,vec2(45.233,19.427)))*1523.19);
    gl_FragColor=vec4(c+.016*(noise-.5),1.);
  }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -1000;
  scene.add(sky);
  for (const [r, y, h, c] of [
    [0.638, -0.078, 0.087, 0x0c242d],
    [0.64, -0.046, 0.015, 0xf5a636],
    [0.625, -0.024, 0.045, 0x1f4553],
    [0.598, -0.006, 0.01, 0x47717a],
  ]) {
    const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 72), new T.MeshStandardMaterial({ color: c }));
    m.position.y = y;
    scene.add(m);
  }
  const circ = new T.Mesh(new T.RingGeometry(0.565, 0.572, 80), new T.MeshBasicMaterial({ color: 0xffce80 }));
  circ.rotation.x = -Math.PI / 2;
  circ.position.y = 0.0005;
  scene.add(circ);
  const contact = shadow.clone();
  contact.scale.set(0.77, 0.68, 1);
  contact.position.set(0, 0.004, 0);
  scene.add(contact);
  let hero = -1,
    angle = 0,
    zoom = 0,
    prev = 0;
  return function draw(renderer, s, panel, stacked) {
    const { w, h, time: t, fitting: f } = s,
      i = f.hero;
    for (let j = 0; j < 5; j++) models[j].m.visible = j === i;
    const { m, torso, limbs } = models[i];
    const target = (f.back ? Math.PI + 0.26 : -0.24) + (f.spin || 0);
    const snap = i !== hero || s.reducedMotion || t - prev > 0.28;
    const blend = snap || f.dragging ? 1 : 1 - Math.exp(-14 * Math.max(0, t - prev));
    angle += Math.atan2(Math.sin(target - angle), Math.cos(target - angle)) * blend;
    zoom += (Number(f.close || 0) - zoom) * blend;
    hero = i;
    prev = t;
    const bonus=s.legend!=='efe'&&s.id===i && !s.equipped?s.legend:'';
    styleBonus(m,bonus);wearSignature(m, s.equipped);
    dress(m, s.jersey || '');
    const move = s.reducedMotion ? 0 : Math.sin(t * 1.86 + i);
    m.rotation.y = angle;
    torso.rotation.set(0.008 * move, 0.009 * move, -0.014);
    for (const [j, [arm, elbow, hip, knee, foot]] of limbs.entries()) {
      const sign = j ? 1 : -1;
      arm.rotation.set(0.14 + 0.035 * sign + 0.017 * move, 0, sign * (0.089 + 0.015 * move));
      elbow.rotation.set(-0.27 - 0.065 * sign, 0, -sign * 0.055);
      hip.rotation.set(sign * 0.067, 0, sign * 0.014);
      knee.rotation.x = 0.047;
      foot.rotation.set(-0.047 - sign * 0.067, sign * 0.086, 0);
    }
    const rect = panel.getBoundingClientRect(),
      left = stacked ? 0 : Math.min(w * 0.6, rect.right),
      vh = stacked ? Math.max(80, rect.top) : h,
      vw = w - left;
    const offset = 1 - (vh / h) * 0.5;
    xy.set(((w + left) * 0.5) / w, offset);
    sky.material.uniforms.screen.value.set(w / vh, h / vh);
    const height = [2.05, 1.91, 2, 2.07, 2.02][i],
      aim = T.MathUtils.lerp(height * 0.49, height - 0.565, zoom);
    const extent = T.MathUtils.lerp(height + 0.37, 1.29, zoom);
    const distance =
      (Math.max((extent * h) / vh, (1.34 * h) / vw) * 0.5) / Math.tan((cam.fov * Math.PI) / 360) + 0.065;
    cam.position.set(0, aim + distance * (0.1 - 0.08 * zoom), distance);
    cam.lookAt(0, aim, 0);
    cam.setViewOffset(w, h, -left * 0.5, (h - vh) * 0.5, w, h);
    renderer.render(scene, cam);
  };
}
