// Sprites de 8 angulos gerados por codigo: um modelo 3D de elipsoides e renderizado
// de 8 direcoes. Mesma ideia dos monstros do Doom (frame escolhido pelo angulo de visao).
// partes: [cx, cy, cz, rx, ry, rz, cor]  (x = frente do cachorro, y = cima)
const DOG_PARTS = [
  [0, .38, 0, .36, .17, .15, [176, 118, 56]], [.22, .42, 0, .2, .2, .16, [176, 118, 56]],
  [.52, .58, 0, .15, .13, .12, [184, 126, 62]], [.67, .53, 0, .1, .065, .07, [214, 174, 112]],
  [.76, .55, 0, .03, .03, .03, [20, 20, 20]],
  [.5, .7, .11, .05, .1, .04, [96, 56, 28]], [.5, .7, -.11, .05, .1, .04, [96, 56, 28]],
  [.6, .63, .07, .02, .02, .02, [15, 15, 15]], [.6, .63, -.07, .02, .02, .02, [15, 15, 15]],
  [.25, .16, .09, .05, .16, .05, [160, 106, 48]], [.25, .16, -.09, .05, .16, .05, [160, 106, 48]],
  [-.25, .16, .09, .05, .16, .05, [160, 106, 48]], [-.25, .16, -.09, .05, .16, .05, [160, 106, 48]],
  [-.4, .5, 0, .05, .05, .05, [176, 118, 56]], [-.47, .58, 0, .045, .045, .045, [176, 118, 56]],
  [-.52, .66, 0, .04, .04, .04, [176, 118, 56]]
];

function makeDog() {
  const FW = 48, FH = 28, PPU = 32, frames = [];
  for (let f = 0; f < 8; f++) {
    const ph = f * TAU / 8, c = Math.cos(ph), s = Math.sin(ph), fr = new Uint32Array(FW * FH);
    const lx = -.4 * s + .45 * c, ly = .8, lz = .4 * c + .45 * s, ll = Math.hypot(lx, ly, lz);
    for (let py = 0; py < FH; py++) for (let px = 0; px < FW; px++) {
      const a = (px + .5) / PPU - .75, b = (FH - py - .5) / PPU;
      const ox = c * 5 + s * a, oy = b, oz = s * 5 - c * a;
      let bt = 1e9, bp = null;
      for (const q of DOG_PARTS) {
        const ex = (ox - q[0]) / q[3], ey = (oy - q[1]) / q[4], ez = (oz - q[2]) / q[5];
        const dx = -c / q[3], dz = -s / q[5];
        const A = dx * dx + dz * dz, B = ex * dx + ez * dz, D = B * B - A * (ex * ex + ey * ey + ez * ez - 1);
        if (D < 0) continue;
        const t = (-B - Math.sqrt(D)) / A;
        if (t < bt) { bt = t; bp = q; }
      }
      if (!bp) continue;
      const hx = (ox - c * bt - bp[0]) / (bp[3] * bp[3]), hy = (oy - bp[1]) / (bp[4] * bp[4]), hz = (oz - s * bt - bp[2]) / (bp[5] * bp[5]);
      const sh = .5 + .5 * Math.max(0, (hx * lx + hy * ly + hz * lz) / (Math.hypot(hx, hy, hz) * ll)), col = bp[6];
      fr[py * FW + px] = rgb(clamp(col[0] * sh), clamp(col[1] * sh), clamp(col[2] * sh));
    }
    frames.push(fr);
  }
  return { frames, fw: FW, fh: FH };
}
