import * as T from 'three';

// The whole facade is one atlas per shop so upper floors cost one draw call.
export function shopFronts(texture) {
  const shops = [
    ['KAZANCILAR', '#145558', '#c37c4c'],
    ['ŞIRDANCI', '#ac3127', '#edb879'],
    ['BİCİ BİCİ', '#a42d54', '#efbba4'],
    ['ÇAY EVİ', '#28504b', '#efc183'],
    ['BAKIRCI', '#783c2a', '#e69261'],
    ['KEBAPÇI', '#a12b19', '#ffc986'],
  ];
  return shops.map(([title, trim, wall], index) => {
    const map = texture((g, s) => {
      function rect(x, y, w, h, color) {
        g.fillStyle = color;
        g.fillRect(x, y, w, h);
      }
      rect(0, 0, s, s, wall);
      for (let i = 0; i < 13; i++) rect(0, i * 39, 512, 1, '#4d2e2518');
      rect(0, 0, 512, 12, trim);
      rect(0, 12, 512, 9, '#5e341d66');
      for (let x = 28; x < 490; x += 122) {
        rect(x - 5, 56, 96, 137, '#ffe4ac');
        rect(x, 61, 86, 126, '#402d2b');
        for (const dx of [6, 45]) {
          rect(x + dx, 66, 34, 112, index % 2 ? '#405360' : '#35505b');
          rect(x + dx, 66, 11, 112, '#ffffff36');
          rect(x + dx, 149, 34, 29, index % 2 ? '#ffc56b' : '#74a799');
        }
        rect(x - 10, 183, 106, 11, trim);
        rect(x - 10, 194, 106, 7, '#481c2659');
        if (x < 200) {
          rect(x + 14, 165, 59, 19, '#ab5637');
          for (let j = 0; j < 25; j++) {
            g.fillStyle = ['#305b32', '#4b833b', '#bf204c', '#fc5266'][j % 4];
            g.beginPath();
            g.arc(x + 42 + Math.sin(j * 9) * 32, 157 + Math.cos(j * 7) * 11, 6, 0, Math.PI * 2);
            g.fill();
          }
        }
      }
      rect(8, 216, 496, 278, '#4c3222');
      rect(14, 226, 484, 254, trim);
      for (let x = 21; x < 480; x += 94) {
        rect(x, 260, 86, 204, '#183338');
        rect(x + 5, 266, 18, 196, '#b8f8fa29');
        rect(x, 310, 86, 6, '#f4b061');
        for (let i = 0; i < 5; i++)
          rect(x + 6 + i * 15, 292 - (i % 3) * 6, 8, 18 + (i % 3) * 6, i % 2 ? '#e97927' : '#e9c681');
      }
      rect(8, 215, 496, 64, trim);
      g.font = 'bold 38px system-ui';
      g.fillStyle = '#fff0c7';
      g.textAlign = 'center';
      g.fillText(title, 256, 261, 410);
      rect(0, 494, 512, 18, '#644032');
    });
    return new T.MeshBasicMaterial({ map });
  });
}
