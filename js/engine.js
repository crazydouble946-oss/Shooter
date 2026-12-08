// Raycaster com alturas de piso e teto (degraus, portas que sobem), sprites e marcas de tiro.
// Cada raio atravessa as celulas de frente para tras desenhando piso, teto e as faces entre alturas.
const W = 400, H = 160, HH = H >> 1, FV = 225, PL = 0.66, FOG = 22, WALLH = 2.25, STEP = .15, DR = .05, DR2 = DR * DR;
const HAZE = [24, 15, 12];

function shade(c, l, k) {
  const r = (c & 255) * l, g = ((c >> 8) & 255) * l * .95, b = ((c >> 16) & 255) * l * .88;
  return (255 << 24) | ((b + (HAZE[2] - b) * k) << 16) | ((g + (HAZE[1] - g) * k) << 8) | (r + (HAZE[0] - r) * k);
}

const Engine = {
  init(canvas) {
    canvas.width = W; canvas.height = H;
    this.ctx = canvas.getContext('2d');
    this.img = this.ctx.createImageData(W, H);
    this.buf = new Uint32Array(this.img.data.buffer);
    this.dep = new Float32Array(W * H);
  },

  plane(x, rx, ry, p, r0, r1, hh, tex, l, ceil) {          // piso ou teto de uma celula, linha a linha
    const buf = this.buf, dep = this.dep, cz = this.cz, k0 = ceil ? (hh - cz) * FV : (cz - hh) * FV;
    for (let r = r0; r <= r1; r++) {
      const d = k0 / (ceil ? HH - (r + .5) : (r + .5) - HH), wx = p.x + d * rx, wy = p.y + d * ry, i = r * W + x;
      buf[i] = shade(tex[(((wy * 64) & 63) << 6) | ((wx * 64) & 63)], l, d >= FOG ? 1 : d / FOG); dep[i] = d;
    }
  },

  // face vertical entre as alturas hB..hT na distancia D. ty = (href - altura)*fac + off
  face(x, D, hT, hB, tex, href, fac, off, wx, u, l, key, alt) {
    const cz = this.cz, buf = this.buf, dep = this.dep;
    const ya = Math.max(this.yt, Math.ceil(HH - (hT - cz) * FV / D - .5)), yz = Math.min(this.yb, Math.ceil(HH - (hB - cz) * FV / D - .5) - 1);
    if (ya > yz) return;
    const kD = D / FV, k = D >= FOG ? 1 : D / FOG, dty = kD * fac;
    let ty = (href - (cz + (HH - (ya + .5)) * kD)) * fac + off, dl = null;
    if (key >= 0) { const a = this.wd.decals.get(key); if (a) { dl = a.filter(d => Math.abs(wx - d.u) < DR); if (!dl.length) dl = null; } }
    for (let r = ya; r <= yz; r++, ty += dty) {
      const i = r * W + x, c = ((ty < 0 && alt) ? alt : tex)[(((ty | 0) & 63) << 6) | u];
      let ll = l;
      if (dl) { const hh = cz + (HH - (r + .5)) * kD; for (const d of dl) { const q = (wx - d.u) ** 2 + (hh - d.z) ** 2; if (q < DR2) ll *= q < DR2 * .3 ? .22 : .6; } }
      buf[i] = shade(c, ll, k); dep[i] = D;
    }
  },

  render(wd, p, sprites) {
    const buf = this.buf, MW = wd.w, MH = wd.h, grid = wd.grid, fl = wd.fl, cl = wd.cl, ft = wd.ft, isDoor = wd.isDoor;
    const cz = this.cz = p.z; this.wd = wd; this.dep.fill(1e9);
    const FL = [Textures.piso, Textures.granito, Textures.ceramica];
    const dx = Math.cos(p.a), dy = Math.sin(p.a), plx = -dy * PL, ply = dx * PL;
    const Y = (h, D) => Math.ceil(HH - (h - cz) * FV / D - .5);
    this.dir = [dx, dy, plx, ply];

    for (let x = 0; x < W; x++) {
      const cam = 2 * x / W - 1;
      let rx = dx + plx * cam, ry = dy + ply * cam;
      if (rx === 0) rx = 1e-9; if (ry === 0) ry = 1e-9;
      let mx = p.x | 0, my = p.y | 0;
      const ddx = Math.abs(1 / rx), ddy = Math.abs(1 / ry), stx = rx < 0 ? -1 : 1, sty = ry < 0 ? -1 : 1;
      let sdx = (rx < 0 ? p.x - mx : mx + 1 - p.x) * ddx, sdy = (ry < 0 ? p.y - my : my + 1 - p.y) * ddy;
      this.yt = 0; this.yb = H - 1;
      let d0 = 1e-4, side = 0, pi = my * MW + mx, pf = fl[pi], pc = cl[pi], pft = ft[pi];

      for (let it = 0; it < 120 && this.yt <= this.yb; it++) {
        if (sdx < sdy) { sdx += ddx; mx += stx; side = 0; } else { sdy += ddy; my += sty; side = 1; }
        const D = Math.max(1e-3, side ? sdy - ddy : sdx - ddx);
        // piso e teto da celula anterior entre d0 e D
        if (pf < cz) {
          const ya = Y(pf, D), ye = Math.min(this.yb, Y(pf, d0) - 1), r0 = Math.max(this.yt, ya);
          if (r0 <= ye) this.plane(x, rx, ry, p, r0, ye, pf, FL[pft], 1, false);
          if (ya - 1 < this.yb) this.yb = ya - 1;
        }
        if (pc > cz) {
          const cb = Y(pc, D) - 1, ca = Math.max(this.yt, Y(pc, d0)), ce = Math.min(this.yb, cb);
          if (ca <= ce) this.plane(x, rx, ry, p, ca, ce, pc, Textures.teto, .88, true);
          if (cb + 1 > this.yt) this.yt = cb + 1;
        }
        if (this.yt > this.yb) break;
        const out = mx < 0 || my < 0 || mx >= MW || my >= MH, ni = out ? -1 : my * MW + mx, g = out ? 1 : grid[ni];
        let wx = side ? p.x + D * rx : p.y + D * ry; wx -= Math.floor(wx);
        let u = (wx * 64) | 0;
        if ((side === 0 && rx > 0) || (side === 1 && ry < 0)) u = 63 - u;
        const key = out ? -1 : ni * 4 + (side ? (ry > 0 ? 2 : 3) : (rx > 0 ? 0 : 1)), l = side ? .78 : 1;
        if (g) { this.face(x, D, pc, pf, Textures[WALLTEX[g]], pf, 64 / Math.max(.5, pc - pf), 64, wx, u, l, key); this.yt = H; break; }
        const cf = fl[ni], cc = cl[ni];
        if (cf > pf) {                                    // degrau (espelho)
          const top = Math.min(cf, pc);
          this.face(x, D, top, pf, Textures.degrau, cf, 64 / STEP, 0, wx, u, l, key);
          this.yb = Math.min(this.yb, Y(top, D) - 1);
        }
        if (cc < pc) {                                    // teto mais baixo / porta
          const bot = Math.max(cc, pf);
          if (isDoor[ni]) this.face(x, D, pc, bot, Textures.porta, cc, 64 / WALLH, 64, wx, u, l, key, Textures.reboco);
          else this.face(x, D, pc, bot, Textures.reboco, pc, 64 / WALLH, 0, wx, u, l, key);
          this.yt = Math.max(this.yt, Y(bot, D));
        }
        d0 = D; pf = cf; pc = cc; pft = ft[ni];
      }
      for (let r = this.yt; r <= this.yb; r++) buf[r * W + x] = 0xff0c0808;
    }
    this.sprites(p, sprites);
    this.ctx.putImageData(this.img, 0, 0);
  },

  sprites(p, list) {
    const buf = this.buf, dep = this.dep, cz = this.cz, [dx, dy, plx, ply] = this.dir;
    const order = list.map(s => ({ s, d: (s.x - p.x) ** 2 + (s.y - p.y) ** 2 })).sort((a, b) => b.d - a.d);
    for (const { s } of order) {
      const rx = s.x - p.x, ry = s.y - p.y;
      const ty = (rx * ply - plx * ry) / PL, tx = (dx * ry - dy * rx) / PL;     // ty = profundidade
      if (ty < .2) continue;
      const view = Math.round(((((Math.atan2(p.y - s.y, p.x - s.x) - s.facing) / TAU) % 1) + 1) % 1 * 8) % 8;
      const f = s.pick(view), sc = s.h * FV / ty / f.h;
      const left = (W / 2) * (1 + tx / ty) - f.ax * sc, wpx = f.w * sc;
      const bot = HH + (cz - s.fz + s.drop) * FV / ty, top = bot - f.h * sc, k = Math.min(1, ty / FOG);
      const x0 = Math.max(0, left | 0), x1 = Math.min(W - 1, (left + wpx) | 0), y0 = Math.max(0, top | 0), y1 = Math.min(H - 1, bot | 0);
      for (let x = x0; x <= x1; x++) {
        const u = Math.min(f.w - 1, Math.max(0, ((x + .5 - left) / sc) | 0));
        for (let y = y0; y <= y1; y++) {
          const c = f.d[Math.min(f.h - 1, ((y + .5 - top) / sc) | 0) * f.w + u];
          if (c && ty < dep[y * W + x]) buf[y * W + x] = shade(c, 1, k);
        }
      }
    }
  }
};
