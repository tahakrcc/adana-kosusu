import * as T from 'three';

// Every runner has three tailored meshes. Only the current one is rendered.
export function addWardrobe(actors) {
  return actors.map(({ torso }) => {
    const result = {};
    for (const obj of torso.children) {
      const key = obj.userData.item;
      if (!key) continue;
      obj.visible = false;
      obj.name = key === 'scarf' ? 'fular' : key === 'pack' ? 'canta' : 'signature';
      result[key] = obj;
    }
    return result;
  });
}
export function wearSignature(model, key) {
  if (model.userData.wearing === key) return;
  model.userData.wearing = key;
  const item = model.getObjectByName('signature');
  item.visible = key === item.userData.item;
  model.getObjectByName('fular').visible = key === 'scarf';
  model.getObjectByName('canta').visible = key === 'pack';
}

// The second UV set is a physical shirt pattern. Front and back share the stripe
// repeat. Faces, trousers and hands never sample the kit texture.
function makeKit(key) {
  const c = document.createElement('canvas');
  c.width = 1536;
  c.height = 768;
  const g = c.getContext('2d'),
    blue = key === 'demir';
  const alt={sun:['#ae2335','#ffb226','SICAK'],night:['#121331','#59e2c9','GECE'],gold:['#996312','#ffde75','ŞAMPİYON']}[key];
  const color = alt?.[0] || (blue ? '#4ab4f5' : '#f66c16'),
    dark = blue ? '#102c5b' : '#a12f12',
    trim = alt?.[1] || (blue ? '#193867' : '#fffaeb');
  for (let back = 0; back < 2; back++) {
    g.save();
    g.translate(384 + 768 * back, 0);
    g.fillStyle = color;
    g.fillRect(-384, 0, 768, 768);
    g.fillStyle = trim;
    if (blue) for (let j = -3; j <= 3; j++) g.fillRect(j * 126 - 31, 0, 62, 768);
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      g.fillStyle = trim;
      g.fillRect(222, 0, 162, 768);
      g.fillStyle = color;
      g.fillRect(241, 0, 6, 768);
      g.strokeStyle = blue ? '#b4e3ff' : '#fff7db';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(71, 25);
      g.quadraticCurveTo(177, 52, 244, 125);
      g.stroke();
      g.restore();
    }
    g.fillStyle = trim;
    g.fillRect(-384, 721, 768, 40);
    g.fillStyle = color;
    g.fillRect(-384, 729, 768, 7);
    const mat = g.createLinearGradient(0, 0, 0, 768);
    mat.addColorStop(0, '#17152260');
    mat.addColorStop(0.28, '#ffffff10');
    mat.addColorStop(0.62, '#ffffff00');
    mat.addColorStop(0.95, '#13112823');
    mat.addColorStop(1, '#10081848');
    g.fillStyle = mat;
    g.fillRect(-384, 0, 768, 768);
    for (let y = 4; y < 768; y += 6) {
      g.fillStyle = '#ffffff17';
      for (let x = (y % 12) - 384; x < 384; x += 6) g.fillRect(x, y, 2, 2);
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    function type(str, x, y, px, max) {
      g.font = '1000 ' + px + 'px system-ui';
      g.fillStyle = '#fffbee';
      g.strokeStyle = dark;
      g.lineWidth = px * 0.064;
      g.strokeText(str, x, y, max);
      g.fillText(str, x, y, max);
    }
    if (back) {
      type(alt?.[2]||(blue ? 'DEMİRSPOR' : 'ADANASPOR'), 0, 192, 48, 338);
      type('01', 0, 403, 310, 306);
    } else {
      g.fillStyle = '#fff5d5';
      g.strokeStyle = dark;
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(66, 158);
      g.lineTo(131, 158);
      g.lineTo(127, 211);
      g.lineTo(99, 230);
      g.lineTo(69, 211);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = dark;
      g.font = '1000 36px system-ui';
      g.fillText('01', 99, 191);
      g.fillStyle = '#fff5d5';
      for (let j = 0; j < 3; j++) g.fillRect(-124 + j * 14, 182 - j * 6, 8, 15 + j * 6);
      type('ADANA', 0, 355, 88, 306);
    }
    g.restore();
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 4;
  return tex;
}

export function tailor(actors, expression, sour = {value:0}) {
  const cloth = new Map(),
    kits = new Map();
  function material(i, key, arm) {
    const code = i + '/' + key + '/' + arm;
    if (cloth.has(code)) return cloth.get(code);
    const base = actors[i].r.getObjectByName(
      ['genc', 'teyze', 'dayi', 'hamam', 'usta'][i] + (i===0?'_body_surface':'_body'),
    ).material;
    const m = base.clone();
    m.customProgramCacheKey = () => code;
    const lip = [1.828, 1.699, 1.768, 1.79, 1.79][i];
    const collar = [1.7, 1.61, 1.66, 1.68, 1.66][i];
    if (key && !kits.has(key)) kits.set(key, makeKit(key));
    m.onBeforeCompile = (shader) => {
      shader.uniforms.jaw = expression;
      shader.uniforms.sour = sour;
      shader.vertexShader =
        'uniform float jaw; uniform float sour; varying float litFace;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      float mouth=(1.-smoothstep(.023,.064,abs(position.x)))*(1.-smoothstep(.012,.052,abs(position.y-${lip})));
      transformed.y-=.010*jaw*mouth*smoothstep(.026,.075,position.z);
      float pinch=sour*mouth*smoothstep(.026,.075,position.z);
      transformed.x*=1.-.32*pinch;
      transformed.z+=.014*pinch;
      transformed.y-=.008*pinch*smoothstep(.012,.045,abs(position.x));
      litFace=smoothstep(${collar},${collar + 0.06},position.y);`,
        );
      shader.fragmentShader =
        'varying float litFace;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
       outgoingLight=mix(outgoingLight,diffuseColor.rgb,.61*litFace);
       #include <opaque_fragment>`,
        );
      if (!key) return;
      shader.uniforms.team = { value: kits.get(key) };
      shader.vertexShader =
        '#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\nvarying vec2 cut;\n' +
        shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\ncut=uv1;');
      const blue = key === 'demir';
      shader.fragmentShader =
        'uniform sampler2D team; varying vec2 cut;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
      #include <map_fragment>
      float dx=abs(fract(cut.x*2.)-.5);
      float neck= cut.x>.5 ? .026 : .018+.118*max(0.,1.-dx/.146);
      float seam=${arm ? '0.467-cut.y' : 'cut.y-neck'};
      if(seam>=0. && cut.y<.984){
        vec3 dye=texture2D(team,cut).rgb;
        ${arm ? 'dye=' + (blue ? 'vec3(.012,.045,.147)' : 'vec3(.98,.932,.842)') + ';' : ''}
        ${arm ? 'if(seam<.064)dye=' + (blue ? 'vec3(.076,.43,.92)' : 'vec3(1.,.16,.003)') + ';' : ''}
        if(seam<.025 || (seam>.047 && seam<.059)) dye=${blue ? 'vec3(.012,.042,.14)' : 'vec3(1.,.946,.81)'};
        diffuseColor.rgb=dye;
      }`,
        );
    };
    cloth.set(code, m);
    return m;
  }
  let current;
  function dress(root, key = '',guest) {
    if(guest){
      key='visitor';
      if(current!==guest.ref){
        current=guest.ref;
        const tex=kits.get(key)||makeKit('night');kits.set(key,tex);
        const g=tex.image.getContext('2d');
        g.fillStyle='#142e43';g.fillRect(965,111,374,553);
        g.fillStyle='#ffcf51';g.font='bold 44px system-ui';g.textAlign='center';
        g.fillText('@'+guest.handle,1152,189,341);
        g.save();g.beginPath();g.arc(1152,407,161,0,2*Math.PI);g.clip();
        g.drawImage(guest.pic,991,246,322,322);g.restore();tex.needsUpdate=true;
      }
    }
    if (root.userData.kit === key) return;
    const i = root.userData.hero;
    root.userData.kit = key;
    root.traverse((obj) => {
      if (!obj.isMesh || !obj.userData.surface) return;
      obj.material = material(i, key, obj.userData.surface === 'arm');
    });
  }
  for (const { r } of actors) dress(r);
  return dress;
}
