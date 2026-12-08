// Graficos desenhados por codigo (canvas): rosto da protagonista, icones dos poderes,
// armas em primeira pessoa e armas no chao.
const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const poly = (g, col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
const ell = (g, col, x, y, rx, ry, rot) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, TAU); g.fill(); };

// ---------- Rosto da protagonista (olha pros lados como o Doomguy) ----------
// look: -1 esquerda, 0 centro, 1 direita | mood: 'normal', 'hurt', 'dead'
function drawFace(g, look, mood) {
  const dx = look * 6.5, ex = look * 2.8;
  const SK = '#7b4a37', SKD = '#5c3526', SKL = '#98634b', HAIR = '#f6f6fb', HAIRD = '#c3c3d8';
  g.save(); g.scale(g.canvas.width / 100, g.canvas.height / 150);
  g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, 100, 150);
  // cabelo de tras (volume + mechas longas)
  ell(g, HAIRD, 50 + dx * .4, 66, 44, 55); ell(g, HAIR, 50 + dx * .4, 64, 42, 53);
  for (const sg of [-1, 1]) {
    poly(g, HAIR, [[50 + sg * 36 + dx * .4, 58], [50 + sg * 45 + dx * .4, 98], [50 + sg * 40, 142], [50 + sg * 22, 134], [50 + sg * 26, 84]]);
    g.strokeStyle = HAIRD; g.lineWidth = .8; g.beginPath();
    g.moveTo(50 + sg * 41, 90); g.lineTo(50 + sg * 37, 138); g.moveTo(50 + sg * 35, 96); g.lineTo(50 + sg * 31, 132); g.stroke();
  }
  // ombros (moletom preto) + pescoco + gargantilha
  poly(g, SKD, [[41, 100], [59, 100], [60, 128], [40, 128]]);
  poly(g, '#14141a', [[0, 150], [4, 134], [30, 124], [42, 122], [58, 122], [70, 124], [96, 134], [100, 150]]);
  g.strokeStyle = '#f0f0f5'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(43, 124); g.lineTo(42, 146); g.moveTo(57, 124); g.lineTo(58, 146); g.stroke();
  poly(g, '#0c0c10', [[40, 116], [60, 116], [60, 121], [40, 121]]); ell(g, '#cfd3da', 50, 123.5, 2.2, 2.2); ell(g, '#14141a', 50, 123.5, .9, .9);
  // rosto
  const face = () => { g.beginPath(); g.moveTo(50 + dx, 30); g.bezierCurveTo(70 + dx, 30, 81 + dx, 51, 79 + dx, 72);
    g.bezierCurveTo(77 + dx, 92, 63 + dx, 108, 50 + dx, 112); g.bezierCurveTo(37 + dx, 108, 23 + dx, 92, 21 + dx, 72);
    g.bezierCurveTo(19 + dx, 51, 30 + dx, 30, 50 + dx, 30); g.closePath(); };
  face(); g.fillStyle = SK; g.fill();
  g.save(); face(); g.clip();
  const gr = g.createLinearGradient(21 + dx, 0, 79 + dx, 0); gr.addColorStop(0, 'rgba(20,8,4,.28)'); gr.addColorStop(.28, 'rgba(0,0,0,0)'); gr.addColorStop(.72, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(20,8,4,.3)');
  g.fillStyle = gr; g.fillRect(0, 0, 100, 150);
  ell(g, 'rgba(160,70,70,.28)', 34 + dx, 88, 7, 4.5); ell(g, 'rgba(160,70,70,.28)', 66 + dx, 88, 7, 4.5);   // bochechas
  g.restore();
  // olhos
  const eye = (sg) => {
    const cx = 50 + dx + sg * 14.5, cy = 70;
    g.save(); g.translate(cx, cy); g.rotate(-sg * .15);
    ell(g, 'rgba(70,30,100,.5)', 0, -6.5, 11.5, 4.6);                                                     // sombra roxa
    if (mood === 'dead') {
      g.strokeStyle = '#150a1c'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-6, -5); g.lineTo(6, 6); g.moveTo(6, -5); g.lineTo(-6, 6); g.stroke();
    } else if (mood === 'hurt') {
      g.strokeStyle = '#120818'; g.lineWidth = 3.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(-9 * sg, -3); g.lineTo(7 * sg, 2); g.lineTo(-9 * sg, 6); g.stroke();
    } else {
      const sc = () => { g.beginPath(); g.moveTo(-10, 1.5); g.quadraticCurveTo(0, -10, 10, 1.5); g.quadraticCurveTo(0, 8.5, -10, 1.5); g.closePath(); };
      sc(); g.fillStyle = '#f6f1f6'; g.fill(); g.save(); sc(); g.clip();
      const ig = g.createLinearGradient(0, -6, 0, 8); ig.addColorStop(0, '#3a1670'); ig.addColorStop(1, '#a75de0');
      g.fillStyle = ig; g.beginPath(); g.ellipse(ex * .9, 1, 5.8, 7.4, 0, 0, TAU); g.fill();
      ell(g, '#10061a', ex * .9, 1.2, 2.7, 4); ell(g, '#fff', ex * .9 - 2, -2, 1.7, 1.7); ell(g, '#fff', ex * .9 + 2, 4, .9, .9);
      g.fillStyle = 'rgba(20,6,30,.45)'; g.fillRect(-12, -9, 24, 6);                                       // pala do olho (olhar irritado)
      g.restore();
      g.strokeStyle = '#0d0610'; g.lineWidth = 2.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(-10, 1.5); g.quadraticCurveTo(0, -10, 10, 1.5); g.stroke();
      g.lineWidth = 1.8; g.beginPath(); g.moveTo(sg * 9, 0); g.lineTo(sg * 15, -4.5); g.stroke();           // delineado gatinho
      g.strokeStyle = 'rgba(40,12,50,.55)'; g.lineWidth = .9; g.beginPath(); g.moveTo(-8, 5.5); g.quadraticCurveTo(0, 9.5, 8, 5.5); g.stroke();   // olheira
    }
    g.restore();
    g.strokeStyle = '#231a24'; g.lineWidth = 3.1; g.lineCap = 'round'; g.beginPath();                      // sobrancelha brava
    g.moveTo(50 + dx + sg * 24, 54.5); g.quadraticCurveTo(50 + dx + sg * 15, 55, 50 + dx + sg * 6, 61); g.stroke();
  };
  eye(-1); eye(1);
  // nariz largo
  g.strokeStyle = 'rgba(50,24,16,.4)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(46 + dx, 70); g.quadraticCurveTo(44 + dx, 78, 43 + dx, 82); g.moveTo(54 + dx, 70); g.quadraticCurveTo(56 + dx, 78, 57 + dx, 82); g.stroke();
  ell(g, SKL, 50 + dx, 80.5, 6.6, 4.6); ell(g, '#6a3b2a', 43.6 + dx, 82.4, 3.5, 2.7, -.3); ell(g, '#6a3b2a', 56.4 + dx, 82.4, 3.5, 2.7, .3);
  ell(g, '#2a110b', 47 + dx, 83.6, 1.8, 1.1); ell(g, '#2a110b', 53 + dx, 83.6, 1.8, 1.1); ell(g, 'rgba(255,220,200,.35)', 50 + dx, 78.5, 2.2, 1.3);
  // labios carnudos (roxo escuro)
  if (mood === 'hurt') { ell(g, '#2a0d1b', 50 + dx, 99, 8, 5.2); ell(g, '#8c3556', 50 + dx, 96, 9, 2.2); }
  else {
    g.fillStyle = '#7d2a4a'; g.beginPath(); g.moveTo(37 + dx, 98); g.quadraticCurveTo(44 + dx, 92, 50 + dx, 94.6); g.quadraticCurveTo(56 + dx, 92, 63 + dx, 98); g.quadraticCurveTo(50 + dx, 100, 37 + dx, 98); g.fill();
    g.fillStyle = '#94365b'; g.beginPath(); g.moveTo(37 + dx, 98); g.quadraticCurveTo(50 + dx, 100, 63 + dx, 98); g.quadraticCurveTo(58 + dx, 109, 50 + dx, 109.5); g.quadraticCurveTo(42 + dx, 109, 37 + dx, 98); g.fill();
    ell(g, 'rgba(255,190,215,.38)', 50 + dx, 104, 6, 1.7);
    g.strokeStyle = '#27091a'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(36.5 + dx, 99.2); g.quadraticCurveTo(50 + dx, 98.8, 63.5 + dx, 99.2); g.stroke();
    ell(g, '#d5d9e0', 43 + dx, 111, 1.2, 1.2); ell(g, '#d5d9e0', 57 + dx, 111, 1.2, 1.2);                  // piercings
  }
  // franja emo picotada + presilhas
  poly(g, HAIR, [[20 + dx * .4, 52], [22 + dx * .4, 36], [34, 26], [50, 22], [66, 26], [79 + dx * .4, 36], [81 + dx * .4, 58], [74, 50], [70, 63], [62, 49], [56, 58], [47, 45], [38, 56], [31, 44], [26, 54]]);
  g.strokeStyle = HAIRD; g.lineWidth = .9; g.beginPath(); g.moveTo(34, 30); g.lineTo(31, 48); g.moveTo(48, 26); g.lineTo(46, 44); g.moveTo(60, 28); g.lineTo(58, 52); g.moveTo(72, 34); g.lineTo(70, 58); g.stroke();
  g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(24 + dx * .4, 34); g.lineTo(31 + dx * .4, 42); g.moveTo(31 + dx * .4, 34); g.lineTo(24 + dx * .4, 42); g.stroke();
  if (mood === 'hurt') { g.fillStyle = 'rgba(190,0,0,.3)'; g.fillRect(0, 0, 100, 150); }
  if (mood === 'dead') { g.fillStyle = 'rgba(40,40,60,.45)'; g.fillRect(0, 0, 100, 150); }
  g.restore();
}
function makeFaces() {
  const out = {};
  for (const mood of ['normal', 'hurt', 'dead']) for (const look of [-1, 0, 1]) { const c = mkc(190, 278); drawFace(c.getContext('2d'), look, mood); out[mood + look] = c; }
  return out;
}

// ---------- Icones dos poderes ----------
function drawFuria(g, w, h) {            // sharingan roxo
  g.fillStyle = '#a24aa8'; g.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, R = h * .44;
  const gr = g.createRadialGradient(cx, cy, 2, cx, cy, R); gr.addColorStop(0, '#f0c8ff'); gr.addColorStop(1, '#8a36b8');
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
  g.strokeStyle = '#120618'; g.lineWidth = R * .12; g.stroke();
  g.lineWidth = R * .06; g.beginPath(); g.arc(cx, cy, R * .62, 0, TAU); g.stroke();
  ell(g, '#120618', cx, cy, R * .2, R * .2);
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3 - Math.PI / 2, rr = R * .62;
    for (let k = 0; k < 9; k++) { const an = a - k * .13, r = R * .17 * (1 - k / 11); ell(g, '#120618', cx + Math.cos(an) * rr, cy + Math.sin(an) * rr, r, r); }
  }
}
function drawNitro(g, w, h) {            // tenis azul com raios
  g.fillStyle = '#3f4bd1'; g.fillRect(0, 0, w, h);
  g.save(); g.scale(w / 68, h / 41);
  g.fillStyle = '#ffe14a'; g.strokeStyle = '#7a5a00'; g.lineWidth = .8;
  for (const [x, y, k] of [[10, 4, 1], [22, 2, .8], [6, 22, .9], [14, 33, .7]]) {
    g.save(); g.translate(x, y); g.scale(k, k); g.beginPath(); g.moveTo(0, 0); g.lineTo(-5, 8); g.lineTo(-1, 8); g.lineTo(-5, 17); g.lineTo(5, 6); g.lineTo(1, 6); g.lineTo(5, 0); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(2, 15); g.lineTo(14, 15); g.moveTo(4, 20); g.lineTo(17, 20); g.moveTo(2, 25); g.lineTo(12, 25); g.stroke();
  g.translate(18, 8);
  g.fillStyle = '#25b6ff'; g.strokeStyle = '#06104f'; g.lineWidth = 1.5; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(3, 4); g.lineTo(12, 2); g.lineTo(16, 8); g.lineTo(26, 12); g.lineTo(34, 17); g.quadraticCurveTo(37, 20, 35, 22); g.lineTo(2, 22); g.quadraticCurveTo(0, 14, 3, 4); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#f2f6ff'; g.beginPath(); g.moveTo(1, 21); g.lineTo(35.5, 21); g.lineTo(36, 25); g.lineTo(1.5, 25); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = '#f2f6ff'; g.lineWidth = 1.3; g.beginPath(); for (const [a, b] of [[14, 6], [18, 9], [22, 11.5]]) { g.moveTo(a, b); g.lineTo(a + 3, b - 3.4); } g.stroke();
  g.restore();
}
function drawDiabo(g, w, h) {            // mascara oni / hannya
  g.fillStyle = '#ff0a7d'; g.fillRect(0, 0, w, h);
  g.save(); g.scale(w / 68, h / 41); g.translate(34, 25); g.scale(.8, .8);
  g.fillStyle = '#111'; g.beginPath(); g.moveTo(-15, -4); g.quadraticCurveTo(-21, 10, -13, 18); g.lineTo(-9, 6); g.moveTo(15, -4); g.quadraticCurveTo(21, 10, 13, 18); g.lineTo(9, 6); g.fill();   // cabelo
  const horn = (s) => { g.fillStyle = '#ffd24a'; g.strokeStyle = '#6a3a00'; g.lineWidth = .9; g.beginPath(); g.moveTo(s * 7, -13); g.quadraticCurveTo(s * 12, -22, s * 6, -29); g.quadraticCurveTo(s * 17, -22, s * 14, -9); g.closePath(); g.fill(); g.stroke(); };
  horn(-1); horn(1);
  g.fillStyle = '#f7efe6'; g.strokeStyle = '#3a0a1a'; g.lineWidth = 1; g.beginPath(); g.moveTo(-12, -14); g.quadraticCurveTo(0, -19, 12, -14); g.lineTo(13, 0); g.quadraticCurveTo(12, 12, 4, 16); g.lineTo(0, 18); g.lineTo(-4, 16); g.quadraticCurveTo(-12, 12, -13, 0); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#d4202a'; g.beginPath(); g.moveTo(-12, -4); g.lineTo(-3, -1); g.lineTo(-12, 3); g.closePath(); g.moveTo(12, -4); g.lineTo(3, -1); g.lineTo(12, 3); g.closePath(); g.fill();
  for (const s of [-1, 1]) {                                                  // olhos dourados bravos
    g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(s * 2.5, -5); g.lineTo(s * 10, -9); g.lineTo(s * 9, -3); g.closePath(); g.fill(); g.stroke();
    ell(g, '#111', s * 7, -5.4, 1.2, 1.4);
    g.strokeStyle = '#111'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(s * 2, -9); g.lineTo(s * 11, -12); g.stroke();
  }
  g.strokeStyle = '#3a0a1a'; g.lineWidth = .9; g.beginPath(); g.moveTo(0, -4); g.lineTo(-1.5, 3); g.lineTo(1.5, 3); g.stroke();
  g.fillStyle = '#7a0a1c'; g.beginPath(); g.moveTo(-9, 8); g.quadraticCurveTo(0, 5, 9, 8); g.quadraticCurveTo(0, 15, -9, 8); g.fill();
  g.fillStyle = '#fff'; for (let x = -7; x <= 7; x += 3.5) { g.beginPath(); g.moveTo(x, 7); g.lineTo(x + 1.2, 11); g.lineTo(x + 2.4, 7); g.fill(); }
  g.restore();
}

// ---------- Armas em primeira pessoa (quadros 224x112, desenhados em coordenadas "arte") ----------
const SKIN = '#7a4a37', SKIND = '#5a3425', SKINL = '#94604a', SLV = '#14141a';
function sleeve(g, x, y, w, h) { poly(g, SLV, [[x, y + h], [x + w, y + h], [x + w * .86, y], [x + w * .14, y]]); g.fillStyle = '#e9e9f2'; g.fillRect(x + w * .12, y + 2, w * .76, 3); }
function fpPistol(g, dy, flash, rev) {
  g.save(); g.translate(64, dy + 14);
  sleeve(g, 20, 84, 56, 40); poly(g, SKIN, [[30, 84], [66, 84], [61, 64], [35, 64]]);
  if (rev) {
    poly(g, '#8d939c', [[42, 66], [54, 66], [52, 18], [44, 18]]); poly(g, '#c9ced6', [[47, 66], [49.5, 66], [49, 18], [47, 18]]);
    ell(g, '#5b616b', 48, 52, 11, 9); for (let i = 0; i < 3; i++) ell(g, '#22262c', 43 + i * 5, 52, 1.8, 3);
    g.fillStyle = '#222'; g.fillRect(47, 12, 2, 6); g.fillRect(44, 62, 8, 3);
  } else {
    poly(g, '#2b2e34', [[40, 68], [56, 68], [53, 24], [43, 24]]); poly(g, '#6a707a', [[46, 66], [50, 66], [49.5, 26], [46.5, 26]]);
    g.fillStyle = '#3b3f46'; g.fillRect(44, 18, 8, 7); g.fillStyle = '#111'; g.fillRect(46, 17, 4, 3); g.fillRect(47, 22, 2, 3); g.fillRect(41, 60, 5, 3); g.fillRect(50, 60, 5, 3);
  }
  ell(g, SKIN, 48, 70, 18, 11); ell(g, SKINL, 48, 66, 12, 4); ell(g, SKIND, 37, 62, 4, 8, -.2);
  if (flash) {
    for (const [r, col] of [[12, 'rgba(255,150,30,.9)'], [8, '#ffd96a'], [4, '#fff']]) ell(g, col, 48, rev ? 12 : 13, r, r);
    g.strokeStyle = '#ffb347'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(48, 13); g.lineTo(48 + Math.cos(i * .785) * 18, 13 + Math.sin(i * .785) * 18); g.stroke(); }
  }
  g.restore();
}
function fpTrabuco(g, dy, flash) {
  g.save(); g.translate(64, dy + 26);
  sleeve(g, 18, 86, 60, 40); poly(g, '#6b3d1c', [[40, 100], [58, 100], [56, 62], [42, 62]]);                 // coronha
  poly(g, '#8a5226', [[44, 100], [50, 100], [49.5, 64], [45, 64]]);
  poly(g, '#33363c', [[43, 64], [53, 64], [52, 30], [44, 30]]); poly(g, '#5a5e66', [[47, 64], [49.5, 64], [49, 30], [47, 30]]);
  poly(g, '#b88a2e', [[43, 32], [53, 32], [68, 8], [28, 8]]); poly(g, '#e2b84c', [[46, 32], [49, 32], [52, 8], [44, 8]]);
  ell(g, '#2a1c08', 48, 8, 20, 3.4); ell(g, '#0d0905', 48, 8.4, 16.5, 2.4);
  g.fillStyle = '#b88a2e'; g.fillRect(42, 46, 12, 3); g.fillRect(42, 56, 12, 3);
  ell(g, SKIN, 48, 74, 17, 11); ell(g, SKINL, 48, 70, 11, 4); ell(g, SKIN, 46, 50, 12, 7); ell(g, SKIND, 40, 49, 3.5, 6);
  if (flash) {
    for (const [r, col] of [[26, 'rgba(255,120,20,.85)'], [18, '#ffb23a'], [10, '#fff1a0']]) ell(g, col, 48, 4, r, r * .8);
    poly(g, 'rgba(255,190,60,.8)', [[28, 8], [10, -6], [30, 2], [48, -14], [66, 2], [86, -6], [68, 8]]);
  }
  g.restore();
}
function fpKatana(g, ang, blur) {
  g.save(); g.translate(140, 128);
  const blade = (a, alpha) => { g.save(); g.rotate(a * Math.PI / 180); g.globalAlpha = alpha;
    poly(g, '#d9dde6', [[-3.6, -38], [-3.6, -118], [1, -134], [3.6, -120], [3.6, -38]]);
    poly(g, '#f6f8fc', [[-3.6, -38], [-3.6, -118], [-1.2, -121], [-1.2, -38]]);
    g.strokeStyle = '#9aa1b0'; g.lineWidth = .8; g.beginPath(); g.moveTo(1.4, -42); for (let y = -50; y > -112; y -= 10) g.quadraticCurveTo(0, y - 5, 1.4, y - 10); g.stroke();
    g.restore(); };
  if (blur) { g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 128, (-90 + blur[0]) * Math.PI / 180, (-90 + blur[1]) * Math.PI / 180); g.closePath(); g.fill(); }
  blade(ang, 1);
  g.rotate(ang * Math.PI / 180);
  poly(g, '#0c0c10', [[-5, -4], [5, -4], [4.2, -38], [-4.2, -38]]);
  g.strokeStyle = '#e8e8ee'; g.lineWidth = .9; g.beginPath(); for (let y = -8; y > -36; y -= 7) { g.moveTo(-4, y); g.lineTo(0, y - 3.5); g.lineTo(4, y); } g.stroke();
  ell(g, '#d9a92c', 0, -39, 11, 3.6); ell(g, '#8a6612', 0, -39, 6, 1.6); ell(g, '#d9a92c', 0, -3, 6, 2.4);
  ell(g, SKIN, 0, -17, 9.5, 12); ell(g, SKIND, -6, -17, 3, 9); for (let y = -24; y < -9; y += 5) { g.strokeStyle = SKIND; g.lineWidth = .8; g.beginPath(); g.moveTo(-8, y); g.lineTo(8, y); g.stroke(); }
  g.rotate(-ang * Math.PI / 180); sleeve(g, -24, 0, 50, 40);
  g.restore();
}
function fist(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  sleeve(g, -17, 12, 34, 70); poly(g, SKIN, [[-12, 22], [12, 22], [14, 10], [-14, 10]]);
  g.fillStyle = SKIN; g.beginPath(); g.roundRect(-16, -16, 32, 30, 9); g.fill();
  g.fillStyle = SKINL; g.beginPath(); g.roundRect(-14, -15, 28, 8, 4); g.fill();
  g.strokeStyle = SKIND; g.lineWidth = 1.2; g.beginPath(); for (const xx of [-8, 0, 8]) { g.moveTo(xx, -15); g.lineTo(xx, -5); } g.moveTo(-14, 0); g.quadraticCurveTo(0, 6, 14, 0); g.stroke();
  ell(g, SKIND, -15, 2, 4, 8); g.restore();
}
function fpFists(g, mode) {      // 0 guarda, 1 soco direito, 2 soco esquerdo
  g.save(); g.translate(0, 0);
  if (mode === 1) { fist(g, 78, 96, .9); fist(g, 118, 52, 1.35); }
  else if (mode === 2) { fist(g, 150, 96, .9); fist(g, 106, 52, 1.35); }
  else { fist(g, 78, 92, 1); fist(g, 146, 92, 1); }
  g.restore();
}
function makeWeaponFrames() {
  const mk = (fn) => { const c = mkc(224, 112); fn(c.getContext('2d')); return c; };
  return {
    fist: [mk(g => fpFists(g, 0)), mk(g => fpFists(g, 1)), mk(g => fpFists(g, 2))],
    pistola: [mk(g => fpPistol(g, 0, false)), mk(g => fpPistol(g, -7, true)), mk(g => fpPistol(g, -3, false))],
    revolver: [mk(g => fpPistol(g, 0, false, true)), mk(g => fpPistol(g, -9, true, true)), mk(g => fpPistol(g, -4, false, true))],
    trabuco: [mk(g => fpTrabuco(g, 0, false)), mk(g => fpTrabuco(g, -12, true)), mk(g => fpTrabuco(g, -6, false))],
    katana: [mk(g => fpKatana(g, 16)), mk(g => fpKatana(g, 36, [10, 36])), mk(g => fpKatana(g, 8, [-14, 28])), mk(g => fpKatana(g, -30, [-46, 6])), mk(g => fpKatana(g, -60, [-72, -28]))]
  };
}

// ---------- Armas no chao (sprites 64x32) ----------
function itemIcon(type) {
  const c = mkc(64, 32), g = c.getContext('2d'); g.lineJoin = 'round'; g.lineWidth = 1.4; g.strokeStyle = '#000';
  const P = (col, pts) => { poly(g, col, pts); g.stroke(); };
  if (type === 'pistola') { P('#2b2e34', [[12, 8], [46, 8], [48, 12], [40, 12], [40, 16], [28, 16], [26, 14], [12, 14]]); P('#3b3f46', [[14, 14], [24, 14], [28, 16], [24, 18], [18, 18], [16, 26], [9, 26], [11, 14]]); ell(g, '#14161a', 31, 17.5, 4, 2.2); }
  if (type === 'revolver') { P('#8d939c', [[14, 9], [54, 9], [54, 14], [30, 14], [26, 16], [14, 16]]); P('#b9bec6', [[22, 7], [34, 7], [34, 17], [22, 17]]); P('#7a4a22', [[12, 15], [22, 15], [24, 27], [14, 28], [9, 24]]); ell(g, '#2a2d33', 28, 12, 2, 3); }
  if (type === 'katana') { P('#dfe3ec', [[20, 15], [58, 9], [62, 8], [58, 12], [20, 18]]); P('#0c0c10', [[3, 16], [20, 14], [20, 19], [3, 20]]); ell(g, '#d9a92c', 21, 16.5, 2.2, 5); g.stroke(); }
  if (type === 'trabuco') { P('#6b3d1c', [[3, 18], [24, 14], [28, 16], [26, 24], [10, 28], [3, 24]]); P('#33363c', [[24, 14], [46, 12], [46, 17], [26, 19]]); P('#b88a2e', [[44, 11], [62, 6], [62, 24], [44, 18]]); ell(g, '#2a1c08', 61, 15, 3, 8); }
  const d = c.getContext('2d').getImageData(0, 0, 64, 32).data, u = new Uint32Array(64 * 32), u8 = new Uint8Array(d.buffer.slice(0));
  const v = new Uint32Array(u8.buffer);
  for (let i = 0; i < v.length; i++) u[i] = (v[i] >>> 24) >= 110 ? (v[i] | 0xff000000) >>> 0 : 0;
  return { d: u, w: 64, h: 32, ax: 32, canvas: c };
}
