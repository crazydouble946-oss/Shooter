// Sprites de 8 angulos gerados por codigo: um modelo 3D de elipsoides e renderizado de 8 direcoes
// (mesma ideia dos monstros do Doom: o frame depende do angulo entre voce e o inimigo).
const FRAME_H = 72, PPU = 64, K = 1.46;      // K = unidades de mundo por unidade do modelo (1.75 m)

function isect(q, ox, oy, oz, dx, dy, dz) {
  const ex = (ox - q.c[0]) / q.r[0], ey = (oy - q.c[1]) / q.r[1], ez = (oz - q.c[2]) / q.r[2];
  const fx = dx / q.r[0], fy = dy / q.r[1], fz = dz / q.r[2];
  const A = fx * fx + fy * fy + fz * fz, B = ex * fx + ey * fy + ez * fz;
  const D = B * B - A * (ex * ex + ey * ey + ez * ez - 1);
  return D < 0 ? -1 : (-B - Math.sqrt(D)) / A;
}

// parts: elipsoides do corpo (giram na queda, theta); ground: coisas no chao (poca)
function raster(parts, ground, view, theta, FW, X0) {
  const c = Math.cos(view), s = Math.sin(view), cp = .978, sp = .208, ct = Math.cos(theta), st = Math.sin(theta);
  const f = [-c * cp, -sp, -s * cp], r = [s, 0, -c], u = [-c * sp, cp, -s * sp];
  let L = [-.4 * r[0] + .8 * u[0] - .45 * f[0], -.4 * r[1] + .8 * u[1] - .45 * f[1], -.4 * r[2] + .8 * u[2] - .45 * f[2]];
  const ll = Math.hypot(...L); L = L.map(v => v / ll);
  const d = new Uint32Array(FW * FRAME_H);
  for (let py = 0; py < FRAME_H; py++) for (let px = 0; px < FW; px++) {
    const a = (px + .5) / PPU + X0, b = (FRAME_H - py - .5) / PPU - .06;
    const ox = -8 * f[0] + r[0] * a + u[0] * b, oy = -8 * f[1] + u[1] * b, oz = -8 * f[2] + r[2] * a + u[2] * b;
    let bt = 1e9, bq = null, body = false;
    for (const q of ground) { const t = isect(q, ox, oy, oz, f[0], f[1], f[2]); if (t > 0 && t < bt) { bt = t; bq = q; } }
    const bx = ox * ct + oy * st, by = -ox * st + oy * ct, dx = f[0] * ct + f[1] * st, dy = -f[0] * st + f[1] * ct;
    for (const q of parts) { const t = isect(q, bx, by, oz, dx, dy, f[2]); if (t > 0 && t < bt) { bt = t; bq = q; body = true; } }
    if (!bq) continue;
    let hx, hy, hz, nx, ny, nz;
    if (body) {
      hx = bx + dx * bt; hy = by + dy * bt; hz = oz + f[2] * bt;
      const mx = (hx - bq.c[0]) / (bq.r[0] * bq.r[0]), my = (hy - bq.c[1]) / (bq.r[1] * bq.r[1]);
      nz = (hz - bq.c[2]) / (bq.r[2] * bq.r[2]); nx = mx * ct - my * st; ny = mx * st + my * ct;
    } else {
      hx = ox + f[0] * bt; hy = oy + f[1] * bt; hz = oz + f[2] * bt;
      nx = (hx - bq.c[0]) / (bq.r[0] * bq.r[0]); ny = (hy - bq.c[1]) / (bq.r[1] * bq.r[1]); nz = (hz - bq.c[2]) / (bq.r[2] * bq.r[2]);
    }
    const col = typeof bq.col === 'function' ? bq.col(hx, hy, hz) : bq.col;
    const sh = .5 + .5 * Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / Math.hypot(nx, ny, nz));
    d[py * FW + px] = rgb(clamp(col[0] * sh), clamp(col[1] * sh), clamp(col[2] * sh));
  }
  return { d, w: FW, h: FRAME_H, ax: -X0 * PPU };
}
const views = (m, theta, FW, X0) => Array.from({ length: 8 }, (_, v) => raster(m.parts, m.ground, v * TAU / 8, theta, FW, X0));

// ---- Malandro: ~19 anos, cabelo loiro raspado, juliette verde e azul, camisa listrada, short verde, sandalia
function malandro({ s = 0, a = 0, blood = 0, pool = false }) {
  const SK = [234, 194, 160], GR = [55, 140, 70], HAIR = [214, 180, 88], P = [];
  const add = (c, r, col) => P.push({ c, r, col });
  const stripe = (x, y) => ((y * 16) | 0) & 1 ? [238, 238, 238] : [28, 28, 30];
  add([.02, .90, 0], [.075, .09, .07], (x, y) => (y > .94 || x < 0) ? HAIR : SK);            // cabeca + cabelo raspado
  add([.088, .918, 0], [.02, .022, .068], (x, y) => y > .918 ? [30, 170, 90] : [30, 110, 210]); // juliette verde/azul
  add([.02, .90, .073], [.02, .025, .012], SK); add([.02, .90, -.073], [.02, .025, .012], SK);
  add([0, .80, 0], [.035, .04, .035], SK);                                                    // pescoco
  add([0, .64, 0], [.085, .19, .13], (x, y, z) =>                                             // camisa listrada + sangue
    blood > 0 && Math.hypot(x - .085, y - .70, z - .03) < blood ? [150, 18, 18] : stripe(x, y));
  add([0, .43, 0], [.085, .10, .115], GR);                                                    // short verde
  for (const sg of [1, -1]) {
    const hip = [0, .38, sg * .06], foot = [sg * s * .13, .04, sg * .06];
    for (let t = .08; t < .95; t += .09)
      add([hip[0] + (foot[0] - hip[0]) * t, hip[1] + (foot[1] - hip[1]) * t, hip[2]], [.052 - t * .012, .052 - t * .012, .052 - t * .012], t < .42 ? GR : SK);
    add([foot[0] + .035, .028, sg * .06], [.07, .025, .038], [146, 100, 58]);                 // sandalia
    const sh = [0, .75, sg * .145];
    let hand = [-sg * s * .11, .47, sg * .16];
    if (a > 0 && sg === 1) hand = [.06 + .26 * a, .66 + .02 * a, .12];                       // soco
    for (const t of [.12, .26, .4, .53, .66, .8, .92, 1]) {
      const c = [sh[0] + (hand[0] - sh[0]) * t, sh[1] + (hand[1] - sh[1]) * t, sh[2] + (hand[2] - sh[2]) * t];
      add(c, t < .5 ? [.043, .043, .043] : [.035, .035, .035], t < .5 ? stripe : SK);
    }
  }
  return { parts: P, ground: pool ? [{ c: [-.32, .015, 0], r: [.36, .02, .24], col: [118, 12, 14] }] : [] };
}
function makeMalandro() {
  const FW = 48, X0 = -.375, FWD = 136, XD = -1.05, rad = Math.PI / 180;
  return {
    walk: [0, .85, 0, -.85].map(s => views(malandro({ s }), 0, FW, X0)),
    atk: [.35, 1].map(a => views(malandro({ a }), 0, FW, X0)),
    die: [[12, .035], [42, .05], [74, .07], [90, .085]].map(([deg, b], i) =>
      views(malandro({ blood: b, s: .2, pool: i >= 2 }), deg * rad, FWD, XD))
  };
}

// ---- Pistola em primeira pessoa (3 quadros: parada, disparo com clarao, recuo)
function makePistol() {
  if (typeof document === 'undefined') return [];
  const mk = (dy, flash) => {
    const cv = document.createElement('canvas'); cv.width = 96; cv.height = 96;
    const g = cv.getContext('2d'), poly = (col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); };
    g.save(); g.translate(0, dy);
    poly('#4f5a6b', [[18, 110], [78, 110], [69, 80], [27, 80]]);                 // manga
    poly('#d8a07e', [[30, 82], [66, 82], [61, 64], [35, 64]]);                   // pulso
    g.fillStyle = '#d8a07e'; g.beginPath(); g.ellipse(48, 70, 18, 11, 0, 0, TAU); g.fill();
    poly('#2b2e34', [[40, 68], [56, 68], [53, 24], [43, 24]]);                   // ferrolho
    poly('#6a707a', [[46, 66], [50, 66], [49.5, 26], [46.5, 26]]);               // brilho
    g.fillStyle = '#3b3f46'; g.fillRect(44, 18, 8, 7);
    g.fillStyle = '#111'; g.fillRect(46, 17, 4, 3); g.fillRect(47, 22, 2, 3); g.fillRect(41, 60, 5, 3); g.fillRect(50, 60, 5, 3);
    g.fillStyle = '#c58a68'; g.beginPath(); g.ellipse(37, 62, 4, 8, -.2, 0, TAU); g.fill();
    if (flash) {
      for (const [r, col] of [[12, 'rgba(255,150,30,.9)'], [8, '#ffd96a'], [4, '#fff']]) { g.fillStyle = col; g.beginPath(); g.arc(48, 13, r, 0, TAU); g.fill(); }
      g.strokeStyle = '#ffb347'; g.lineWidth = 2;
      for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(48, 13); g.lineTo(48 + Math.cos(i * .785) * 17, 13 + Math.sin(i * .785) * 17); g.stroke(); }
    }
    g.restore(); return cv;
  };
  return [mk(0, false), mk(-7, true), mk(-3, false)];
}
