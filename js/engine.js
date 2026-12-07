// Raycasting: paredes, janelas/portas (camadas), piso/teto por celula, ceu, sprites e neblina.
const W = 400, H = 225, HH = H >> 1, PL = 0.66, FOG = 36, WALLH = 2.25, MAXL = 4;
const HAZE = [215, 115, 72];

function shade(c, l, k) {
  const r = (c & 255) * l, g = ((c >> 8) & 255) * l * .93, b = ((c >> 16) & 255) * l * .82;
  return (255 << 24) | ((b + (HAZE[2] - b) * k) << 16) | ((g + (HAZE[1] - g) * k) << 8) | (r + (HAZE[0] - r) * k);
}

const Engine = {
  init(canvas) {
    canvas.width = W; canvas.height = H;
    this.ctx = canvas.getContext('2d');
    this.img = this.ctx.createImageData(W, H);
    this.buf = new Uint32Array(this.img.data.buffer);
    this.colAng = new Float32Array(W);
    for (let x = 0; x < W; x++) this.colAng[x] = Math.atan(PL * (2 * x / W - 1));
    this.zb = new Float32Array(W); this.lc = new Uint8Array(W);
    this.L = new Float32Array(W * MAXL * 5); this.su = new Int32Array(W);
  },

  // uma fatia vertical de parede. tipo 5 = porta que sobe (o = abertura 0..1)
  slice(x, per, tu, side, type, o) {
    const buf = this.buf, lh = H / per, top = HH - (WALLH - this.cz) * lh, bot = HH + this.cz * lh, hh = bot - top;
    const lift = type === 5 ? o * hh : 0, tT = top - lift;
    const y0 = top > 0 ? top | 0 : 0, y1 = Math.min(H - 1, (bot - lift) | 0), step = 64 / hh;
    const tex = Textures[TEXNAMES[type]], l = side ? .72 : 1, k = Math.min(1, per / FOG);
    let tp = (y0 - tT) * step;
    for (let y = y0; y <= y1; y++, tp += step) {
      const c = tex[((tp & 63) << 6) | tu], i = y * W + x;
      if (c) buf[i] = shade(c, l, k);
      else { const b = buf[i]; buf[i] = (255 << 24) | ((((b >> 16) & 255) * .82 + 36) << 16) | ((((b >> 8) & 255) * .82 + 31) << 8) | ((b & 255) * .82 + 22); }
    }
  },
  layer(x, m) { const L = this.L, j = (x * MAXL + m) * 5; this.slice(x, L[j], L[j + 1], L[j + 2], L[j + 3], L[j + 4]); },

  render(wd, p, sprites) {
    const buf = this.buf, MW = wd.w, MH = wd.h, sky = Textures.sky, su = this.su, zb = this.zb, lc = this.lc, L = this.L;
    const FL = [Textures.grass, Textures.piso, Textures.calcada], teto = Textures.teto;
    const dx = Math.cos(p.a), dy = Math.sin(p.a), plx = -dy * PL, ply = dx * PL;
    this.cz = p.z;

    // piso (textura por celula)
    for (let y = HH + 1; y < H; y++) {
      const d = p.z * H / (y - HH), k = Math.min(1, d / FOG), sx = d * 2 * plx / W, sy = d * 2 * ply / W;
      let fx = p.x + d * (dx - plx), fy = p.y + d * (dy - ply);
      for (let x = 0, i = y * W; x < W; x++, i++, fx += sx, fy += sy) {
        const t = fx >= 0 && fy >= 0 && fx < MW && fy < MH ? wd.floor[(fy | 0) * MW + (fx | 0)] : 0;
        buf[i] = shade(FL[t][(((fy * 64) & 63) << 6) | ((fx * 64) & 63)], 1, k);
      }
    }
    // ceu
    for (let x = 0; x < W; x++) su[x] = ((((p.a + this.colAng[x]) / TAU) % 1 + 1) % 1 * SKY_W) | 0;
    for (let y = 0; y <= HH; y++) for (let x = 0, r = y * SKY_W; x < W; x++) buf[y * W + x] = sky[r + su[x]];
    // teto da casa
    for (let y = 0; y < HH; y++) {
      const d = (WALLH - p.z) * H / (HH - y);
      if (d > 60) continue;
      const k = Math.min(1, d / FOG), sx = d * 2 * plx / W, sy = d * 2 * ply / W;
      let fx = p.x + d * (dx - plx), fy = p.y + d * (dy - ply);
      for (let x = 0, i = y * W; x < W; x++, i++, fx += sx, fy += sy)
        if (fx >= 0 && fy >= 0 && fx < MW && fy < MH && wd.ceil[(fy | 0) * MW + (fx | 0)])
          buf[i] = shade(teto[(((fy * 64) & 63) << 6) | ((fx * 64) & 63)], .85, k);
    }

    // paredes; janelas e portas entram como camadas (sao desenhadas de tras para frente)
    for (let x = 0; x < W; x++) {
      const cam = 2 * x / W - 1;
      let rx = dx + plx * cam, ry = dy + ply * cam;
      if (rx === 0) rx = 1e-9; if (ry === 0) ry = 1e-9;
      let mx = p.x | 0, my = p.y | 0;
      const ddx = Math.abs(1 / rx), ddy = Math.abs(1 / ry), stx = rx < 0 ? -1 : 1, sty = ry < 0 ? -1 : 1;
      let sdx = (rx < 0 ? p.x - mx : mx + 1 - p.x) * ddx, sdy = (ry < 0 ? p.y - my : my + 1 - p.y) * ddy;
      let side = 0, hit = 0, per = 0, tu = 0, n = 0;
      for (let i = 0; i < 80; i++) {
        if (sdx < sdy) { sdx += ddx; mx += stx; side = 0; } else { sdy += ddy; my += sty; side = 1; }
        const c = mx < 0 || my < 0 || mx >= MW || my >= MH ? 2 : wd.grid[my * MW + mx];
        if (!c) continue;
        per = Math.max(.01, side ? sdy - ddy : sdx - ddx);
        let wx = side ? p.x + per * rx : p.y + per * ry; wx -= Math.floor(wx);
        tu = (wx * 64) | 0;
        if ((side === 0 && rx > 0) || (side === 1 && ry < 0)) tu = 63 - tu;
        if (c === 4 || c === 5) {
          let o = 0;
          if (c === 5) { o = wd.door(my * MW + mx).o; if (o >= .999) continue; }
          if (n < MAXL) { const j = (x * MAXL + n) * 5; L[j] = per; L[j + 1] = tu; L[j + 2] = side; L[j + 3] = c; L[j + 4] = o; n++; }
          continue;
        }
        hit = c; break;
      }
      lc[x] = n;
      if (hit) { zb[x] = per; this.slice(x, per, tu, side, hit, 0); } else zb[x] = 1e9;
      for (let m = n - 1; m >= 0; m--) this.layer(x, m);
    }

    this.sprites(p, sprites, dx, dy, plx, ply);
    this.ctx.putImageData(this.img, 0, 0);
  },

  sprites(p, list, dx, dy, plx, ply) {
    const buf = this.buf, zb = this.zb, lc = this.lc;
    const order = list.map(s => ({ s, d: (s.x - p.x) ** 2 + (s.y - p.y) ** 2 })).sort((a, b) => b.d - a.d);
    for (const { s } of order) {
      const rx = s.x - p.x, ry = s.y - p.y;
      const ty = (rx * ply - plx * ry) / PL, tx = (dx * ry - dy * rx) / PL; // ty = profundidade
      if (ty < .15) continue;
      const sh = s.h * H / ty, sw = sh * s.fw / s.fh, left = (W / 2) * (1 + tx / ty) - sw / 2;
      const bot = HH + p.z * H / ty, top = bot - sh, k = Math.min(1, ty / FOG);
      const phi = Math.atan2(p.y - s.y, p.x - s.x) - s.facing;
      const fr = s.frames[Math.round((((phi / TAU) % 1) + 1) % 1 * 8) % 8];
      const x0 = Math.max(0, left | 0), x1 = Math.min(W - 1, (left + sw) | 0);
      const y0 = Math.max(0, top | 0), y1 = Math.min(H - 1, bot | 0);
      for (let x = x0; x <= x1; x++) {
        if (ty >= zb[x]) continue;
        const u = Math.min(s.fw - 1, Math.max(0, ((x - left) / sw * s.fw) | 0));
        for (let y = y0; y <= y1; y++) {
          const c = fr[Math.min(s.fh - 1, ((y - top) / sh * s.fh) | 0) * s.fw + u];
          if (c) buf[y * W + x] = shade(c, 1, k);
        }
        // janelas/portas mais perto que o sprite voltam por cima dele
        for (let m = lc[x] - 1; m >= 0; m--) if (this.L[(x * MAXL + m) * 5] < ty) this.layer(x, m);
      }
    }
  }
};
