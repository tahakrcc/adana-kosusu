// Artwork for the two coin faces, bottle and the wallet. The pictures are
// baked at build time. No fonts, canvas packages or text layout at runtime.
import { createCanvas } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
export function artwork() {
  const c = createCanvas(1024, 512),
    g = c.getContext('2d');
  const tau = Math.PI * 2;
  const gradient = (colors, x = -180, y = -230, u = 170, v = 220) => {
    const grad = g.createLinearGradient(x, y, u, v);
    colors.forEach((col, i) => grad.addColorStop(i / (colors.length - 1), col));
    return grad;
  };
  function disc(x, y, r, fill) {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, r, 0, tau);
    g.fill();
  }
  function type(text, x, y, size, max, color, outline, w = 4) {
    g.font = '900 ' + size + 'px "Arial Black", Helvetica, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    if (outline) {
      g.strokeStyle = outline;
      g.lineWidth = w;
      g.strokeText(text, x, y, max);
    }
    g.fillStyle = color;
    g.fillText(text, x, y, max);
  }
  const gold = ['#ab5c13', '#ffcc41', '#fff8b0', '#ee9b10', '#975311', '#ffdf68', '#fffac3'];
  g.save();
  g.translate(256, 256);
  g.fillStyle = '#ffc13b';
  g.fillRect(-256, -256, 512, 512);
  disc(0, 0, 254, gradient(gold));
  disc(0, 0, 247, '#98561a');
  disc(0, 0, 244, gradient(gold, 250, 100, -235, -140));
  for (let j = 0; j < 64; j++) {
    g.rotate(tau / 64);
    disc(0, 230, 6, '#874c1a');
    disc(-1.5, 228, 5, '#fff5ac');
  }
  disc(0, 0, 215, '#fff6ae');
  disc(0, 0, 210, '#965319');
  disc(0, 0, 205, gradient(['#66748a', '#e2ebf6', '#fffcf3', '#aebbc9', '#fffdeb', '#acb7c4', '#faf2d9']));
  disc(0, 0, 192, '#687284');
  disc(0, 0, 189, gradient(['#faf4d7', '#a8b7c9', '#f8faf5', '#e2e7e7', '#99a6b3']));
  const ink = '#34282b';
  function star(x, y, r, n, color) {
    g.beginPath();
    for (let i = 0; i < 2 * n; i++) {
      const a = (i * Math.PI) / n - Math.PI / 2,
        t = r * (i % 2 ? 0.44 : 1);
      g.lineTo(x + t * Math.cos(a), y + t * Math.sin(a));
    }
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  star(0, -146, 26, 5, ink);
  for (const d of [-1, 1]) {
    disc(d * 47, -143, 6, ink);
    disc(d * 67, -136, 4, ink);
  }
  type('50', 0, -9, 231, 326, '#fafbfe', '#fff7cf', 10);
  type('50', 0, -15, 231, 326, gradient(['#574025', '#171e2d', '#513a28'], 0, -102, 0, 90), ink, 3);
  type('KURUŞ', 0, 108, 55, 245, '#fafaff', '#fff', 5);
  type('KURUŞ', 0, 105, 55, 245, ink);
  g.restore();
  const icon = createCanvas(96, 96),
    ctx = icon.getContext('2d');
  ctx.beginPath();
  ctx.arc(48, 48, 48, 0, tau);
  ctx.clip();
  ctx.drawImage(c, 0, 0, 512, 512, 0, 0, 96, 96);
  writeFileSync('assets/kurus.png', icon.toBuffer('image/png'));
  g.save();
  g.translate(768, 256);
  const cream = '#fff6cf',
    wine = '#560324';
  g.fillStyle = wine;
  g.fillRect(-256, -256, 512, 512);
  for (const [k, color] of [
    [245, '#ffc65e'],
    [233, cream],
    [222, '#bb1232'],
    [215, cream],
  ]) {
    g.fillStyle = color;
    g.fillRect(-256, -k, 512, 2 * k);
  }
  for (let i = -6; i <= 6; i++)
    for (const side of [-1, 1]) {
      g.save();
      g.translate(i * 43, side * 188);
      g.rotate(tau / 8);
      g.fillStyle = i % 2 ? '#dc2737' : wine;
      g.fillRect(-9, -9, 18, 18);
      g.restore();
    }
  g.fillStyle = wine;
  g.beginPath();
  g.roundRect(-235, -63, 470, 161, 29);
  g.fill();
  type('A D A N A', 0, -108, 48, 311, wine);
  type('ŞALGAM', 0, 6, 94, 415, cream, cream, 1.25);
  type('A C I L I', 0, 141, 39, 252, '#bd1434');
  g.restore();
  g.fillStyle = '#fff';
  g.fillRect(992, 0, 32, 32);
  return c.toBuffer('image/png');
}

export function milkPrint(){
 const c=createCanvas(512,320),g=c.getContext('2d');
 g.fillStyle='#075545';g.fillRect(0,0,512,320);
 g.fillStyle='#fbe8a6';
 for(const y of [9,307])g.fillRect(0,y,512,3);
 for(const x of [52,460])for(let j=0;j<3;j++){
   g.beginPath();g.arc(x,140+27*j,j===1?7:4,0,Math.PI*2);g.fill();
 }
 g.textAlign='center';g.textBaseline='middle';
 g.fillStyle='#fdd051';g.font='900 83px "Arial Black", sans-serif';
 g.fillText('MUZLU',256,152,320);
 g.fillStyle='#fffbe3';g.font='900 92px "Arial Black", sans-serif';g.fillText('SÜT',256,242,216);
 g.fillStyle='#d73622';g.beginPath();g.roundRect(107,29,298,63,24);g.fill();
 g.fillStyle='#fffbe3';g.font='900 38px "Arial Black",sans-serif';g.fillText('KAZIM BÜFE',256,60,254);
 g.fillStyle='#ffffff';g.fillRect(496,0,16,9);
 return c.toBuffer('image/png');
}
