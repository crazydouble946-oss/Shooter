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

// ---- Zumbi: camisa do Maranhao Atletico Clube (azul, vermelho, preto e branco), carrega pistola
function zumbi({ s = 0, aim = .55, flash = 0, blood = 0, pool = false }) {
  const SK = [128, 154, 118], SKD = [100, 122, 94], PANT = [48, 56, 86], P = [];
  const add = (c, r, col) => P.push({ c, r, col });
  const BANDS = [[200, 30, 40], [240, 240, 240], [24, 24, 28], [40, 84, 196]];
  const MAC = (x, y, z) => {
    if (y < .52 && Math.abs(z - .07) < .035) return SK;                                 // rasgo mostrando a barriga
    if (blood > 0 && Math.hypot(x - .105, y - .70, z - .02) < blood) return [120, 14, 14];
    return BANDS[Math.max(0, Math.min(3, ((z + .13) / .26 * 4) | 0))];
  };
  add([.05, .90, 0], [.075, .09, .07], (x, y) => (y > .95 && x < .02) ? [40, 34, 30] : SK);
  add([.118, .915, .035], [.018, .016, .02], [10, 10, 12]); add([.118, .915, -.035], [.018, .016, .02], [10, 10, 12]);
  add([.124, .85, 0], [.012, .014, .036], [34, 8, 10]);
  add([.03, .80, 0], [.035, .04, .035], SK);
  add([.02, .64, 0], [.085, .19, .13], MAC);
  add([0, .43, 0], [.085, .10, .115], PANT);
  for (const sg of [1, -1]) {
    const hip = [0, .38, sg * .06], foot = [sg * s * .12, .04, sg * .06];
    for (let t = .08; t < .95; t += .09)
      add([hip[0] + (foot[0] - hip[0]) * t, hip[1] + (foot[1] - hip[1]) * t, hip[2]], [.052 - t * .012, .052 - t * .012, .052 - t * .012], t < .8 ? PANT : SKD);
    add([foot[0] + .035, .028, sg * .06], [.07, .025, .038], SKD);
    const sh = [.02, .75, sg * .145];
    let hand = sg === 1 ? [.05 + .31 * aim, .47 + .24 * aim, .16 - .09 * aim] : [.12, .58, -.15 - s * .02];
    for (const t of [.12, .26, .4, .53, .66, .8, .92, 1]) {
      const c = [sh[0] + (hand[0] - sh[0]) * t, sh[1] + (hand[1] - sh[1]) * t, sh[2] + (hand[2] - sh[2]) * t];
      add(c, t < .4 ? [.045, .045, .045] : [.034, .034, .034], t < .4 ? [200, 30, 40] : SK);
    }
    if (sg === 1) {                                                                    // pistola na mao direita
      add([hand[0] + .07, hand[1] + .02, hand[2]], [.075, .022, .02], [40, 40, 46]);
      add([hand[0], hand[1] - .04, hand[2]], [.02, .045, .02], [30, 30, 34]);
      if (flash) add([hand[0] + .21, hand[1] + .02, hand[2]], [.06, .05, .05], [255, 215, 80]);
    }
  }
  return { parts: P, ground: pool ? [{ c: [-.32, .015, 0], r: [.36, .02, .24], col: [118, 12, 14] }] : [] };
}
function makeZumbi() {
  const FW = 72, X0 = -.45, FWD = 136, XD = -1.05, rad = Math.PI / 180;
  return {
    walk: [0, .7, 0, -.7].map(s => views(zumbi({ s, aim: .55 }), 0, FW, X0)),
    atk: [[1, 0], [1, 1]].map(([aim, flash]) => views(zumbi({ aim, flash }), 0, FW, X0)),
    die: [[12, .035], [42, .05], [74, .07], [90, .085]].map(([deg, b], i) =>
      views(zumbi({ blood: b, aim: .15, s: .2, pool: i >= 2 }), deg * rad, FWD, XD))
  };
}

// ---- Lobo negro: em pe, com TRES pernas, avanca rapido e morde
function lobo({ s = 0, bite = 0, lean = .12, blood = 0, pool = false }) {
  const FUR = [38, 38, 52], FURL = [66, 66, 90], P = [];
  const add = (c, r, col) => P.push({ c, r, col });
  const X = (x, y) => x + lean * (y - .35);                                              // inclina o tronco pra frente
  add([X(0, .62), .62, 0], [.1, .2, .12], (x, y, z) => blood > 0 && Math.hypot(x - .1, y - .66, z) < blood ? [110, 12, 14] : FUR);
  add([X(.04, .72), .72, 0], [.09, .12, .11], FURL);
  add([X(.05, .83), .83, 0], [.06, .07, .06], FUR);
  const hx = X(.1, .9) + bite * .03;
  add([hx, .9, 0], [.085, .075, .07], FUR);
  add([hx + .12, .878, 0], [.12, .038, .042], FURL);                                      // focinho
  add([hx + .235, .888, 0], [.02, .02, .02], [6, 6, 10]);                                 // nariz
  add([hx + .11, .845 - bite * .055, 0], [.1, .022, .032], FUR);                         // mandibula
  if (bite > 0) {
    add([hx + .11, .858 - bite * .02, 0], [.08, .004 + bite * .012, .026], [150, 20, 40]);  // boca aberta
    for (const z of [-.028, .028]) { add([hx + .19, .856, z], [.008, .014, .006], [245, 245, 235]); add([hx + .19, .846 - bite * .05 + .02, z], [.008, .014, .006], [245, 245, 235]); }
  }
  for (const z of [-.04, .04]) {
    add([hx + .12, .928, z], [.016, .014, .016], [255, 215, 40]);                         // olhos amarelos
    add([hx - .01, 1.0, z * 1.1], [.025, .06, .02], FUR);                                  // orelhas
  }
  add([X(-.1, .55) - .06, .5, 0], [.06, .05, .05], FUR); add([X(-.1, .55) - .13, .43, 0], [.05, .04, .04], FUR); add([X(-.1, .55) - .2, .38, 0], [.04, .035, .035], FURL);  // rabo
  for (const sg of [1, -1]) {                                                             // bracos com garras
    const sh = [X(0, .76), .76, sg * .13], hand = [X(.3, .6) - sg * s * .08, .6 + bite * .04, sg * .11];
    for (const t of [.2, .4, .6, .8, 1]) add([sh[0] + (hand[0] - sh[0]) * t, sh[1] + (hand[1] - sh[1]) * t, sh[2] + (hand[2] - sh[2]) * t], [.04, .04, .04], FUR);
    for (const dz of [-.02, 0, .02]) add([hand[0] + .04, hand[1] - .015, hand[2] + dz], [.03, .008, .005], [200, 200, 205]);
  }
  [[-.02, .08, 1], [-.02, -.08, -1], [-.1, 0, -.6]].forEach(([hxp, hz, k]) => {           // TRES pernas
    const hip = [hxp, .36, hz], knee = [hxp - .07, .21, hz], foot = [hxp + k * s * .13 - .02, .03, hz];
    for (const t of [0, .5, 1]) add([hip[0] + (knee[0] - hip[0]) * t, hip[1] + (knee[1] - hip[1]) * t, hz], [.055 - t * .01, .055 - t * .01, .05], FUR);
    for (const t of [.25, .5, .75, 1]) add([knee[0] + (foot[0] - knee[0]) * t, knee[1] + (foot[1] - knee[1]) * t, hz], [.04, .04, .04], FUR);
    add([foot[0] + .04, .02, hz], [.07, .02, .03], FURL);
  });
  return { parts: P, ground: pool ? [{ c: [-.32, .015, 0], r: [.34, .02, .22], col: [100, 10, 12] }] : [] };
}
function makeLobo() {
  const FW = 64, X0 = -.45, FWD = 136, XD = -1.05, rad = Math.PI / 180;
  return {
    walk: [0, .9, 0, -.9].map(s => views(lobo({ s }), 0, FW, X0)),
    atk: [{ bite: .5, lean: .2 }, { bite: 1, lean: .27 }].map(o => views(lobo(o), 0, FW, X0)),
    die: [[12, .035], [42, .05], [74, .07], [90, .085]].map(([deg, b], i) =>
      views(lobo({ blood: b, s: .2, lean: .05, pool: i >= 2 }), deg * rad, FWD, XD))
  };
}
