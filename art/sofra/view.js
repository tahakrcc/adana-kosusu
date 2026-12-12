import * as T from 'three';
import { fruitModels } from '../citrus.js';
import { fleet } from '../fleet.js';
export async function showcase(loader, url) {
  const lines = new URLSearchParams(location.search).has('hatlar');
  const makeBus = lines ? fleet(window.adanaTransit) : null;
  const gltf = lines ? null : await loader.loadAsync(url);
  if (lines) {
    document.querySelector('main').classList.add('lines');
    document.querySelector('header span').textContent = 'ADANA HATLARI';
    document.title = 'Adana Koşusu · Adana Hatları';
  }
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 35);
  cam.position.z = 14;
  scene.add(new T.HemisphereLight(0xfffaff, 0xb6bac5, 1.92));
  for (const [x, y, z, col, k] of [
    [-4, 6, 4, 0xfff5df, 2.5],
    [3, 3, -4, 0xffdbb2, 2.3],
    [3, 2, 4, 0xb7e6ff, 0.82],
  ]) {
    const light = new T.DirectionalLight(col, k);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const list = lines
    ? [
        ['7/C', '7C', 'Özel halk otobüsü', 0.086, -0.21],
        ['8/A', '8A', 'Özel halk otobüsü', 0.086, -0.21],
        ['8/B', '8B', 'Özel halk otobüsü', 0.093, 0.24],
        ['Cemalpaşa', 'Cemalpaşa', 'Dolmuş', 0.1, -0.36],
      ]
    : [
        ['kebap', 'Adana kebap', 'Acısıyla hızlanırsın. Engellere dikkat!', 0.16, -0.28],
        ['salgam', 'Şalgam', 'Önündeki engelleri savurur.', 0.1, -0.13],
        ['sirdan', 'Şırdan', '6 saniye boyunca yakındaki kuruşları çeker.', 0.31, -0.11],
        ['bici', 'Bici bici', 'Buz kalkanı seni bir çarpışmadan korur.', 0.22, -0.14],
        ['muzluSut','Muzlu süt','Kazım Büfe’den cüzdanına 1 ₺ eklenir.',.16,-.16],
        ['limon','Limon','4 saniye boyunca %35 yavaşlarsın.',.14,-.23],
        ['portakal','Portakal','6 saniye uç, havadaki 50 kuruşları topla.',.18,-.25],
        ['mandalina','Mandalina','10 saniye boyunca havada tekrar zıplayabilirsin.',.25,-.26],
        ['coin', '50 kuruş', 'İki tane topla, cüzdanına 1 ₺ ekle.', 0.08, -0.26],
      ];
  const el = document.querySelector('canvas'),
    nav = document.querySelector('nav');
  const renderer = new T.WebGLRenderer({ canvas: el, alpha: true, antialias: true });
  const holder = new T.Group();
  scene.add(holder);
  let item = 0,
    drag = null;
  const fruit = lines ? {} : fruitModels();
  const models = list.map(([id]) => {
    if (lines) {
      const { model, options } = makeBus(id === 'Cemalpaşa');
      options[id].visible = true;
      const box = new T.Box3().setFromObject(model, true);
      model.position.copy(box.getCenter(new T.Vector3())).negate();
      return model;
    }
    const model = fruit[id] || gltf.scene.getObjectByName(id);
    model.position.set(0, 0, 0);
    const b = new T.Box3().setFromObject(model, true),
      size = b.getSize(new T.Vector3());
    model.position.copy(b.getCenter(new T.Vector3())).negate();
    const wrapper = new T.Group();
    wrapper.add(model);
    wrapper.scale.setScalar(1.52 / Math.max(size.x, size.y, size.z));
    return wrapper;
  });
  const frame = new T.Box3(),
    extent = new T.Vector3();
  function fit() {
    // Fit the projected footprint as the long vehicle turns side-on.
    if (!lines) return;
    holder.scale.setScalar(1);
    frame.setFromObject(holder).getSize(extent);
    holder.scale.setScalar(
      Math.min(((cam.right - cam.left) * 0.86) / extent.x, ((cam.top - cam.bottom) * 0.8) / extent.y),
    );
  }
  function render() {
    fit();
    renderer.render(scene, cam);
  }
  function setModel(i) {
    item = i;
    holder.clear();
    holder.add(models[i]);
    holder.rotation.set(list[i][3], list[i][4], 0, lines ? 'XYZ' : 'YXZ');
  }
  function select(i) {
    setModel(i);
    document.querySelector('h1').textContent = list[i][1];
    document.querySelector('p').textContent = list[i][2];
    [...nav.children].forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    render();
  }
  renderer.setSize(144, 144, false);
  list.forEach(([id, title], i) => {
    setModel(i);
    if (lines) holder.rotation.set(0.06, -0.035, 0);
    render();
    const img = new Image();
    img.src = el.toDataURL();
    img.alt = '';
    const b = document.createElement('button');
    b.append(img, title === 'Adana kebap' ? 'Kebap' : title);
    b.onclick = () => select(i);
    nav.append(b);
  });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  function resize() {
    const w = el.clientWidth,
      h = el.clientHeight;
    const v = 1.03 * Math.max(1, h / w);
    cam.left = (-w / h) * v;
    cam.right = -cam.left;
    cam.top = v;
    cam.bottom = -v;
    cam.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    render();
  }
  select(Math.max(0,list.findIndex(([id])=>id===new URLSearchParams(location.search).get('model'))));
  resize();
  new ResizeObserver(resize).observe(el);
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY, holder.rotation.y, holder.rotation.x];
  };
  el.onpointermove = (e) => {
    if (!drag) return;
    holder.rotation.y = drag[2] + (e.clientX - drag[0]) * 0.015;
    holder.rotation.x = T.MathUtils.clamp(drag[3] + (e.clientY - drag[1]) * 0.011, -1.47, 1.47);
    render();
  };
  el.onlostpointercapture = () => (drag = null);
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) select((item + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length);
  });
}
