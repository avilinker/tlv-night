// Canvas-drawn facade, sign and prop textures. Everything here is original.
import * as THREE from 'three';
const mk = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
export const mulberry = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* Facade cells, one bay (3.2 m) by one floor (3.1 m) each.
   colour canvas: rgb = albedo, black alpha-mask canvas: r = glass, g = keeps own colour (not tinted), b = roughness; height canvas -> normals */
export const LAYERS = 20;
export function facadeArrays(S) {
  const col = new Uint8Array(S * S * 4 * LAYERS), nor = new Uint8Array(S * S * 4 * LAYERS);
  const R = mulberry(11), k = S / 512;
  for (let L = 0; L < LAYERS; L++) {
    const [c, a] = mk(S), [m, b] = mk(S), [h, d] = mk(S);
    for (const x of [a, b, d]) x.scale(k, k);
    a.fillStyle = '#fff'; a.fillRect(0, 0, 512, 512); b.fillStyle = 'rgb(0,0,215)'; b.fillRect(0, 0, 512, 512); d.fillStyle = 'rgb(128,128,128)'; d.fillRect(0, 0, 512, 512);
    const O = [], open = (x, y, w, H) => O.push([x * k, y * k, (x + w) * k, (y + H) * k]);
    const box = (x, y, w, H, color, z, own = 255, rough = 120, glass = 0) => { a.fillStyle = color; a.fillRect(x, y, w, H); b.fillStyle = `rgb(${glass},${own},${rough})`; b.fillRect(x, y, w, H); d.fillStyle = `rgb(${z},${z},${z})`; d.fillRect(x, y, w, H); };
    const glass = (x, y, w, H) => box(x, y, w, H, '#0b0f14', 70, 255, 18, 255);
    const ao = (x, y, w, H, s = .5) => { const g = a.createLinearGradient(0, y, 0, y + H); g.addColorStop(0, `rgba(0,0,0,${s})`); g.addColorStop(1, 'rgba(0,0,0,0)'); a.fillStyle = g; a.fillRect(x, y, w, H); };
    const stain = (x, y, w, H, s = .2) => { for (let i = 0; i < w / 5; i++) { const X = x + R() * w, l = H * (.25 + R() * .75), g = a.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, `rgba(48,38,28,${s * R()})`); g.addColorStop(1, 'rgba(48,38,28,0)'); a.fillStyle = g; a.fillRect(X, y, 2 + R() * 7, l); } };
    // slatted plastic shutter ("trisim")
    const slats = (x, y, w, H, base = [214, 208, 194]) => { box(x, y, w, H, `rgb(${base})`, 120, 255, 105); for (let Y = y; Y < y + H - 2; Y += 9) { a.fillStyle = 'rgba(0,0,0,.42)'; a.fillRect(x, Y, w, 2.2); a.fillStyle = 'rgba(255,255,255,.22)'; a.fillRect(x, Y + 2.2, w, 2); d.fillStyle = 'rgb(90,90,90)'; d.fillRect(x, Y, w, 2.4); d.fillStyle = 'rgb(142,142,142)'; d.fillRect(x, Y + 3, w, 4); } stain(x, y, w, H, .25); };
    const win = (x, y, w, H, n, fr = '#d9d6cc', t = 9) => { open(x - 6, y - 6, w + 12, H + 12); box(x - 12, y - 12, w + 24, H + 24, '#c9c5ba', 105, 0, 200); box(x - 6, y - 6, w + 12, H + 12, fr, 96); const W = w / n; for (let i = 0; i < n; i++) glass(x + i * W + t / 2, y + t / 2, W - t, H - t); ao(x, y, w, 26, .7); box(x - 16, y + H + 10, w + 32, 12, '#e5e2d8', 175, 0, 200); ao(x - 16, y + H + 22, w + 32, 22, .45); stain(x - 10, y + H + 30, w + 20, 130, .3); };
    stain(0, 0, 512, 500, .06);
    if (L == 0) { win(18, 150, 476, 190, 4); slats(24, 150, 470, 52); }
    if (L == 1) { win(80, 130, 352, 225, 2); slats(84, 134, 344, 217); }
    if (L == 2) { win(300, 120, 110, 100, 1); box(120, 0, 15, 512, '#b9b4a8', 190); box(170, 0, 9, 512, '#4e4a44', 170); box(118, 236, 60, 7, '#77736a', 180); stain(110, 240, 80, 270, .5); }
    if (L == 3) { win(60, 95, 390, 405, 3, '#cfccc3'); slats(64, 99, 256, 200); }
    if (L == 4) { stain(0, 0, 512, 512, .16); d.fillStyle = 'rgb(110,110,110)'; d.fillRect(0, 498, 512, 5); a.fillStyle = 'rgba(0,0,0,.1)'; a.fillRect(0, 499, 512, 2); }
    if (L == 5) { win(170, 92, 172, 300, 2, '#6e5038', 8); for (const X of [62, 346]) { box(X, 88, 104, 308, '#3f6b5c', 165, 255, 150); for (let Y = 100; Y < 384; Y += 12) { a.fillStyle = 'rgba(0,0,0,.45)'; a.fillRect(X + 10, Y, 84, 4); d.fillStyle = 'rgb(118,118,118)'; d.fillRect(X + 10, Y, 84, 5); } } box(150, 58, 212, 22, '#e8e2d2', 190, 0, 200); box(140, 50, 232, 9, '#efe9da', 205, 0, 200); ao(150, 80, 212, 16, .5); }
    if (L == 6) { win(110, 140, 292, 210, 2, '#8d8a83'); for (let X = 118; X < 402; X += 24) box(X, 134, 5, 222, '#24262a', 205, 255, 110); for (const Y of [150, 246, 342]) box(108, Y, 296, 5, '#24262a', 210, 255, 110); }
    if (L == 7) { box(190, 0, 132, 512, '#c9c5ba', 100, 0, 200); for (let Y = 6; Y < 512; Y += 63) for (let X = 198; X < 312; X += 40) glass(X, Y, 35, 56); }
    if (L == 8) { open(170, 124, 170, 254); box(0, 120, 512, 262, '#a9a59a', 90, 255); slats(8, 124, 162, 254, [226, 222, 212]); glass(178, 130, 154, 244); slats(178, 130, 154, 90, [226, 222, 212]); slats(340, 124, 164, 254, [205, 198, 182]); box(0, 380, 512, 14, '#e2ded2', 180, 0, 200); ao(0, 394, 512, 30, .4); }
    if (L == 9) { box(0, 0, 512, 512, '#1b2026', 120, 255, 70); for (let X = 0; X < 512; X += 128) glass(X + 5, 8, 118, 380); box(0, 392, 512, 116, '#2b333c', 118, 255, 40); }
    if (L == 10 || L == 14) { box(0, 0, 512, 512, '#23262a', 140, 255, 120); glass(12, 74, 300, 400); glass(330, 74, 170, 420); open(8, 70, 496, 440); box(330, 74, 5, 420, '#9da2a6', 160); box(470, 260, 7, 90, '#d8dadc', 210, 255, 60); box(0, 474, 325, 38, L == 10 ? '#3c3a37' : '#5d4a38', 150, 255, 150); }
    if (L == 11) { box(0, 0, 512, 512, '#6d6a65', 120, 255, 190); box(14, 60, 484, 440, '#8f9296', 110, 255, 110); for (let Y = 62; Y < 498; Y += 13) { a.fillStyle = 'rgba(0,0,0,.38)'; a.fillRect(14, Y, 484, 3); d.fillStyle = 'rgb(80,80,80)'; d.fillRect(14, Y, 484, 4); d.fillStyle = 'rgb(140,140,140)'; d.fillRect(14, Y + 5, 484, 5); }
      a.lineCap = 'round'; for (const [q, w] of [['#3a4148', 9], ['#7d8a92', 4]]) { a.strokeStyle = q; a.lineWidth = w; a.beginPath(); a.moveTo(60, 380); a.bezierCurveTo(90, 180, 150, 180, 150, 330); a.bezierCurveTo(150, 420, 220, 420, 230, 260); a.bezierCurveTo(260, 180, 320, 220, 300, 320); a.bezierCurveTo(290, 420, 400, 400, 440, 230); a.stroke(); } stain(14, 60, 484, 430, .4); }
    if (L == 12) { open(96, 86, 320, 426); box(0, 0, 512, 512, '#8c867b', 128, 0, 180); box(96, 86, 320, 426, '#3b2f26', 80, 255, 120); glass(108, 98, 140, 414); glass(262, 98, 142, 414); box(246, 98, 18, 414, '#74706a', 110, 255, 70); for (let Y = 200; Y < 420; Y += 44) for (const X of [24, 58]) box(X, Y, 28, 36, '#9b9c9d', 165, 255, 90); box(434, 260, 40, 78, '#c8cacb', 165, 255, 60); }
    if (L == 13) { box(0, 0, 512, 512, '#4a4742', 40, 255, 230); { const q = a.createLinearGradient(0, 40, 0, 512); q.addColorStop(0, 'rgba(16,15,13,.86)'); q.addColorStop(.6, 'rgba(30,28,25,.55)'); q.addColorStop(1, 'rgba(40,37,32,.2)'); a.fillStyle = q; a.fillRect(0, 40, 512, 472); for (const X of [40, 330]) { a.fillStyle = 'rgba(70,66,60,.35)'; a.fillRect(X, 190, 120, 322); } } open(0, 40, 196, 472); open(288, 40, 224, 472); box(0, 0, 512, 40, '#cfcabd', 150, 0, 200); box(196, 40, 92, 472, '#d9d4c7', 170, 0, 200); ao(0, 40, 512, 120, .8); stain(196, 60, 92, 450, .4); }
    if (L == 16) { // stone arch over a tall window
      open(168, 112, 176, 300); win(174, 150, 164, 256, 2, '#5b3b28', 8); a.fillStyle = '#5b3b28'; for (const [q, z, v, w1] of [[a, '#0b0f14', '', 0], [b, 'rgb(255,255,18)', '', 0], [d, 'rgb(70,70,70)', '', 0]]) { q.fillStyle = z; q.beginPath(); q.arc(256, 156, 76, Math.PI, 0); q.fill(); } a.strokeStyle = '#5b3b28'; a.lineWidth = 8; a.beginPath(); a.moveTo(256, 80); a.lineTo(256, 156); a.stroke(); for (let i = 0; i <= 10; i++) { const t = Math.PI + i / 10 * Math.PI, c0 = Math.cos(t), s0 = Math.sin(t); a.save(); a.translate(256 + c0 * 100, 156 + s0 * 100); a.rotate(t + Math.PI / 2); a.fillStyle = i % 2 ? '#fff7e6' : '#ece0c8'; a.fillRect(-15, -20, 30, 40); a.restore(); d.save(); d.translate(256 + c0 * 100, 156 + s0 * 100); d.rotate(t + Math.PI / 2); d.fillStyle = 'rgb(168,168,168)'; d.fillRect(-14, -20, 28, 40); d.restore(); } ao(168, 90, 176, 40, .4); }
    if (L == 17) { win(40, 60, 432, 440, 3, '#3a3d42', 10); box(40, 330, 432, 8, '#c9ced2', 180, 255, 60); slats(332, 66, 134, 428, [168, 150, 128]); }
    if (L == 18) { win(186, 110, 140, 260, 2, '#ece7da', 8); for (const X of [92, 330]) { box(X, 104, 90, 272, '#3d6f8e', 175, 255, 150); a.fillStyle = 'rgba(0,0,0,.25)'; a.fillRect(X, 238, 90, 5); for (let Y = 114; Y < 366; Y += 11) { a.fillStyle = 'rgba(0,0,0,.34)'; a.fillRect(X + 9, Y, 72, 4); d.fillStyle = 'rgb(130,130,130)'; d.fillRect(X + 9, Y, 72, 5); } } stain(92, 376, 330, 100, .25); }
    if (L == 19) { win(70, 140, 170, 210, 2); slats(74, 144, 162, 120); win(300, 140, 150, 210, 2, '#e9e6de'); for (let X = 306; X < 446; X += 12) { a.fillStyle = X % 24 ? 'rgba(226,218,200,.8)' : 'rgba(200,190,170,.8)'; a.fillRect(X, 148, 12, 194); } b.fillStyle = 'rgb(90,255,120)'; b.fillRect(306, 148, 138, 194); }
    if (L == 15) { open(10, 56, 492, 338); box(0, 0, 512, 512, '#4a2f1f', 140, 255, 130); for (const X of [14, 180, 346]) { glass(X, 60, 152, 330); box(X, 150, 152, 7, '#5b3a26', 165); } box(0, 398, 512, 114, '#58372314'.slice(0, 7), 150, 255, 140); for (let X = 20; X < 500; X += 84) box(X, 414, 66, 82, '#4b2d1c', 135); }
    const A = a.getImageData(0, 0, S, S).data, B = b.getImageData(0, 0, S, S).data, H = d.getImageData(0, 0, S, S).data, o = L * S * S * 4;
    for (const q of O) for (let y = Math.max(0, q[1] | 0); y < Math.min(S, q[3]); y++) for (let x = Math.max(0, q[0] | 0); x < Math.min(S, q[2]); x++) { const i = (y * S + x) * 4; if (B[i] < 90) B[i] = 90; }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4, g = (X, Y) => H[(Math.max(0, Math.min(S - 1, Y)) * S + (X + S) % S) * 4];
      const dx = (g(x - 1, y) - g(x + 1, y)) / 90 * Math.min(1, S / 512 + .3), dy = (g(x, y + 1) - g(x, y - 1)) / 90 * Math.min(1, S / 512 + .3), l = 1 / Math.hypot(dx, dy, 1);
      col[o + i] = A[i]; col[o + i + 1] = A[i + 1]; col[o + i + 2] = A[i + 2]; col[o + i + 3] = B[i];
      nor[o + i] = (dx * l * .5 + .5) * 255; nor[o + i + 1] = (dy * l * .5 + .5) * 255; nor[o + i + 2] = B[i + 2]; nor[o + i + 3] = B[i + 1];
    }
  }
  return [col, nor].map((q, i) => { const t = new THREE.DataArrayTexture(q, S, S, LAYERS); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = i ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.needsUpdate = true; return t; });
}

export const REST = ['פלאפל הירח', 'שווארמה שלוש בלילה', 'פיצה בטטה', 'סושי ים־תיכוני', 'המבורגר שכונתי', 'חומוס אלף לילה', 'נודלס של רינה', 'קפה נרקיס', 'בורקס המלכה', 'מרק בארבע', 'ג׳חנון שבת', 'גלידה קוטב'];
export const SHOPS = [...REST, 'פיצוציה 24/7', 'בית מרקחת לב', 'ספרים בגשם', 'תקליטים', 'אופטיקה מבט', 'מספרת שוש', 'פרחי לילה', 'קיוסק השדרה', 'בר המרפסת', 'יין ועוד', 'סנדלריה', 'סטודיו קעקועים', 'אופניים בסיבוב', 'כביסה עצמית', 'מנעולן 24 שעות', 'גלריה לבנה', 'הטאבון', 'חיות פינוק', 'מכולת השכונה', 'בגדי יד שנייה'];
export const NEON = [[255, 60, 90], [60, 230, 255], [255, 190, 60], [120, 255, 140], [255, 90, 220], [255, 245, 220], [110, 140, 255], [255, 120, 40]];
// sign atlas: 4 x 8 cells of 512x128
export function signAtlas() {
  const [c, a] = mk(2048, 1024), R = mulberry(5), F = ['Secular One', 'Suez One', 'Karantina', 'Heebo', 'Varela Round'];
  SHOPS.forEach((t, i) => {
    const x = (i % 4) * 512, y = (i >> 2) * 128, n = NEON[i % 8], s = i % 3, rgb = n.join(',');
    a.save(); a.beginPath(); a.rect(x + 3, y + 3, 506, 122); a.clip();
    a.fillStyle = s == 0 ? '#07080b' : s == 1 ? `rgb(${n.map(v => v * .72 + 6 | 0)})` : `rgb(${n.map(v => v * .16 | 0)})`; a.fillRect(x, y, 512, 128);
    a.direction = 'rtl'; a.textAlign = 'center'; a.textBaseline = 'middle';
    let f = 78; const font = F[i % 5]; do { f -= 3; a.font = `${font == 'Heebo' ? 900 : font == 'Karantina' ? 700 : 400} ${f * (font == 'Karantina' ? 1.35 : 1)}px "${font}",sans-serif`; } while (a.measureText(t).width > 450);
    if (s == 0) { a.shadowColor = `rgb(${rgb})`; for (const b of [34, 16]) { a.shadowBlur = b; a.strokeStyle = `rgb(${rgb})`; a.lineWidth = 7; a.strokeText(t, x + 256, y + 68); } a.shadowBlur = 0; a.fillStyle = '#0a0a0d'; a.fillText(t, x + 256, y + 68); a.strokeStyle = `rgb(${n.map(v => Math.min(255, v + 110))})`; a.lineWidth = 2.6; a.strokeText(t, x + 256, y + 68); if (i % 2) { a.strokeStyle = `rgba(${rgb},.9)`; a.lineWidth = 3; a.strokeRect(x + 14, y + 12, 484, 104); } }
    else if (s == 1) { a.fillStyle = n[0] * .3 + n[1] * .59 + n[2] * .11 < 125 ? '#fff' : '#0d0b0c'; a.fillText(t, x + 256, y + 68); a.fillStyle = 'rgba(0,0,0,.18)'; a.fillRect(x, y + 116, 512, 12); }
    else { a.shadowColor = `rgb(${rgb})`; a.shadowBlur = 18; a.fillStyle = `rgb(${n.map(v => v * .35 + 165 | 0)})`; a.fillText(t, x + 256, y + 68); a.fillText(t, x + 256, y + 68); }
    a.restore();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// Prop atlas 4x4 cells: 0 white, 1 railing, 2 AC fan, 3 leaves/hedge, 4 solar, 5 laundry, 6 awning, 7 poster, 8 manhole, 9 bench slats, 10 brand decal, 11 street plate, 12 rail glass, 13 bus ad
export function propAtlas() {
  const N = 1024, C = 256, [c, a] = mk(N), R = mulberry(9), at = (i, f) => { a.save(); a.translate((i % 4) * C, (i >> 2) * C); a.beginPath(); a.rect(0, 0, C, C); a.clip(); f(); a.restore(); };
  at(0, () => { a.fillStyle = '#fff'; a.fillRect(0, 0, C, C); });
  at(1, () => { a.fillStyle = '#e8e8e8'; a.fillRect(0, 4, C, 16); a.fillRect(0, 232, C, 12); for (let x = 5; x < C; x += 25.6) a.fillRect(x, 8, 8, 236); });
  at(2, () => { a.fillStyle = '#cfcfc9'; a.fillRect(0, 0, C, C); a.fillStyle = '#4c4f50'; a.beginPath(); a.arc(104, 128, 92, 0, 7); a.fill(); a.strokeStyle = '#b9bab5'; a.lineWidth = 4; for (let r = 16; r < 92; r += 13) { a.beginPath(); a.arc(104, 128, r, 0, 7); a.stroke(); } a.fillStyle = '#9da09c'; for (let y = 30; y < 230; y += 14) a.fillRect(212, y, 34, 6); });
  at(3, () => { a.fillStyle = '#16210f'; a.fillRect(0, 0, C, C); for (let i = 0; i < 900; i++) { const g = 60 + R() * 90; a.fillStyle = `rgb(${g * .55 | 0},${g | 0},${g * .35 | 0})`; a.beginPath(); a.ellipse(R() * C, R() * C, 9, 4, R() * 6, 0, 7); a.fill(); } });
  for (const [i, bg, fg, nm] of [[14, '#d9480f', '#fff3d6', 'טיל'], [15, '#5b2a86', '#ffe14a', 'זריז']]) at(i, () => { a.fillStyle = bg; a.fillRect(0, 0, C, C); a.fillStyle = fg; a.beginPath(); for (const [x, y] of i == 14 ? [[128, 26], [168, 96], [156, 150], [100, 150], [88, 96]] : [[150, 22], [84, 104], [124, 104], [104, 158], [176, 78], [134, 78]]) a.lineTo(x, y); a.fill(); a.font = '400 72px "Secular One",sans-serif'; a.textAlign = 'center'; a.textBaseline = 'middle'; a.fillText(nm, 128, 208); });
  at(4, () => { a.fillStyle = '#0c1626'; a.fillRect(0, 0, C, C); a.fillStyle = '#25364f'; for (let x = 0; x < C; x += 32) a.fillRect(x, 0, 3, C); a.strokeStyle = '#b8bcc0'; a.lineWidth = 12; a.strokeRect(0, 0, C, C); });
  at(5, () => { a.fillStyle = '#999'; a.fillRect(0, 10, C, 3); ['#dfe3e8', '#33507a', '#a23c3c', '#e6dcc0', '#4d6b52'].forEach((q, i) => { a.fillStyle = q; a.fillRect(8 + i * 50, 10, 40, 90 + R() * 110); }); });
  at(6, () => { for (let x = 0; x < C; x += 32) { a.fillStyle = x % 64 ? '#f2efe6' : '#777'; a.fillRect(x, 0, 32, C); } });
  at(7, () => { a.fillStyle = '#e9e2d0'; a.fillRect(0, 0, C, C); a.fillStyle = '#d4483b'; a.fillRect(0, 0, C, 110); a.fillStyle = '#fff'; a.font = '400 58px "Secular One"'; a.textAlign = 'center'; a.direction = 'rtl'; a.fillText('הופעה', 128, 76); a.fillStyle = '#222'; a.font = '700 34px Heebo'; a.fillText('הלילה בעיר', 128, 160); a.fillText('22:30', 128, 206); });
  at(8, () => { a.fillStyle = '#4a4b4c'; a.beginPath(); a.arc(128, 128, 124, 0, 7); a.fill(); a.strokeStyle = '#2a2b2c'; a.lineWidth = 7; for (let i = -120; i < 130; i += 26) { a.beginPath(); a.moveTo(20, 128 + i); a.lineTo(236, 128 + i); a.stroke(); } a.strokeStyle = '#66686a'; a.lineWidth = 10; a.beginPath(); a.arc(128, 128, 116, 0, 7); a.stroke(); });
  at(9, () => { a.fillStyle = '#7b5233'; a.fillRect(0, 0, C, C); a.fillStyle = '#1b1410'; for (let y = 0; y < C; y += 64) a.fillRect(0, y, C, 10); });
  at(10, () => { a.fillStyle = '#0fb5a2'; a.fillRect(0, 0, C, C); a.fillStyle = '#06302d'; a.beginPath(); a.arc(92, 96, 44, 0, 7); a.arc(164, 96, 44, 0, 7); a.fill(); a.fillStyle = '#ffe9a8'; a.beginPath(); a.arc(92, 96, 33, 0, 7); a.arc(164, 96, 33, 0, 7); a.fill(); a.fillStyle = '#06302d'; a.beginPath(); a.arc(98, 100, 17, 0, 7); a.arc(158, 100, 17, 0, 7); a.fill(); a.fillStyle = '#ff9d3c'; a.beginPath(); a.moveTo(118, 118); a.lineTo(138, 118); a.lineTo(128, 142); a.fill(); a.fillStyle = '#fff'; a.font = '400 74px "Secular One"'; a.textAlign = 'center'; a.direction = 'rtl'; a.fillText('ינשוף', 128, 224); });
  at(11, () => { a.fillStyle = '#f2c21a'; a.fillRect(0, 0, C, C); a.fillStyle = '#1d4fa8'; a.fillRect(0, 0, 34, C); a.fillStyle = '#111'; a.font = '900 92px Heebo'; a.textAlign = 'center'; a.fillText('724', 146, 110); a.fillText('19·83', 146, 212, 200); });
  at(12, () => { for (let i = 0; i < 46; i++) { const x = 128 + (R() - .5) * 150, y = 30 + R() * 200; a.strokeStyle = '#4b3f2a'; a.lineWidth = 2; if (i % 3 == 0) { a.beginPath(); a.moveTo(128 + (R() - .5) * 60, 256); a.quadraticCurveTo(128, 170, x, y); a.stroke(); } } for (let i = 0; i < 330; i++) { const t = R(), y = 14 + t * 236, w = 60 + 62 * Math.sin(Math.min(1, t * 1.5) * 2.2), x = 128 + (R() * 2 - 1) * Math.min(118, w), g = 95 + R() * 95 - t * 35, l = 9 + R() * 9; a.save(); a.translate(x, y); a.rotate(R() * 6.283); a.fillStyle = `rgb(${g * .62 | 0},${g | 0},${g * .4 | 0})`; a.beginPath(); a.moveTo(-l, 0); a.quadraticCurveTo(0, -l * .55, l, 0); a.quadraticCurveTo(0, l * .55, -l, 0); a.fill(); a.restore(); } });
  at(13, () => { const g = a.createLinearGradient(0, 0, C, C); g.addColorStop(0, '#ff7a45'); g.addColorStop(1, '#7a1fa8'); a.fillStyle = g; a.fillRect(0, 0, C, C); a.fillStyle = '#fff'; a.font = '400 60px "Secular One"'; a.textAlign = 'center'; a.direction = 'rtl'; a.fillText('רעבים?', 128, 96); a.font = '700 36px Heebo'; a.fillText('ינשוף כבר בדרך', 128, 158); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; return t;
}
export function leafTexture() {
  const [c, a] = mk(512), R = mulberry(21); a.translate(256, 256);
  for (let i = 0; i < 95; i++) { const r = Math.sqrt(R()) * 205, t = R() * 6.283, l = 26 + R() * 20, g = 80 + R() * 105; a.save(); a.translate(Math.cos(t) * r, Math.sin(t) * r); a.rotate(R() * 6.283);
    a.fillStyle = `rgb(${g * .56 | 0},${g | 0},${g * .34 | 0})`; a.beginPath(); a.moveTo(-l, 0); a.quadraticCurveTo(0, -l * .62, l, 0); a.quadraticCurveTo(0, l * .62, -l, 0); a.fill(); a.strokeStyle = 'rgba(220,240,170,.35)'; a.lineWidth = 2; a.beginPath(); a.moveTo(-l, 0); a.lineTo(l, 0); a.stroke(); a.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function glowTexture() { const [c, a] = mk(128), g = a.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.09, 'rgba(255,255,255,.75)'); g.addColorStop(.25, 'rgba(255,255,255,.2)'); g.addColorStop(.6, 'rgba(255,255,255,.04)'); g.addColorStop(1, 'rgba(255,255,255,0)'); a.fillStyle = '#000'; a.fillRect(0, 0, 128, 128); a.fillStyle = g; a.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }
export function beamTexture() { const [c, a] = mk(128, 256); const I = a.createImageData(128, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) { const v = y / 255, w = .12 + v * .85, u = (x / 127 - .5) * 2 / w, q = Math.max(0, 1 - u * u) ** 1.5 * Math.min(1, v * 9) * (1 - v) ** 1.7 * 255; const i = (y * 128 + x) * 4; I.data[i] = I.data[i + 1] = I.data[i + 2] = q; I.data[i + 3] = 255; } a.putImageData(I, 0, 0); return new THREE.CanvasTexture(c); }
