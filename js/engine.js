// Motor de raycasting: paredes texturizadas, chao texturizado, ceu panoramico e neblina.
const W = 400, H = 225, HH = H >> 1, PL = 0.66, FOG = 36;
const HAZE = [215, 115, 72]; // cor da neblina do fim de tarde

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
  },

  render(map, p) {
    const buf = this.buf, grass = Textures.grass, sky = Textures.sky;
    const dx = Math.cos(p.a), dy = Math.sin(p.a), plx = -dy * PL, ply = dx * PL;

    // chao
    for (let y = HH + 1; y < H; y++) {
      const d = p.z * H / (y - HH), k = Math.min(1, d / FOG);
      let fx = p.x + d * (dx - plx), fy = p.y + d * (dy - ply);
      const sx = d * 2 * plx / W, sy = d * 2 * ply / W;
      for (let x = 0, i = y * W; x < W; x++, i++) {
        buf[i] = shade(grass[(((fy * 64) & 63) << 6) | ((fx * 64) & 63)], 1, k);
        fx += sx; fy += sy;
      }
    }

    for (let x = 0; x < W; x++) {
      // ceu (depende so do angulo da coluna)
      const u = (((p.a + this.colAng[x]) / TAU) % 1 + 1) % 1, su = (u * SKY_W) | 0;
      for (let y = 0; y <= HH; y++) buf[y * W + x] = sky[y * SKY_W + su];

      // parede (DDA)
      const cam = 2 * x / W - 1;
      let rx = dx + plx * cam, ry = dy + ply * cam;
      if (rx === 0) rx = 1e-9; if (ry === 0) ry = 1e-9;
      let mx = p.x | 0, my = p.y | 0;
      const ddx = Math.abs(1 / rx), ddy = Math.abs(1 / ry);
      const stx = rx < 0 ? -1 : 1, sty = ry < 0 ? -1 : 1;
      let sdx = (rx < 0 ? p.x - mx : mx + 1 - p.x) * ddx, sdy = (ry < 0 ? p.y - my : my + 1 - p.y) * ddy;
      let side = 0, hit = 0;
      for (let i = 0; i < 64; i++) {
        if (sdx < sdy) { sdx += ddx; mx += stx; side = 0; } else { sdy += ddy; my += sty; side = 1; }
        const row = map[my], c = row === undefined || row[mx] === undefined ? 1 : row[mx];
        if (c) { hit = c; break; }
      }
      if (!hit) continue;
      const perp = Math.max(.01, side === 0 ? sdx - ddx : sdy - ddy);
      let wx = side === 0 ? p.y + perp * ry : p.x + perp * rx; wx -= Math.floor(wx);
      let tu = (wx * 64) | 0;
      if ((side === 0 && rx > 0) || (side === 1 && ry < 0)) tu = 63 - tu;

      const lineH = H / perp, top = HH - (1 - p.z) * lineH, bot = HH + p.z * lineH;
      const y0 = Math.max(0, top | 0), y1 = Math.min(H - 1, bot | 0), step = 64 / lineH;
      let tp = (y0 - top) * step;
      const tex = Textures[TEXNAMES[hit]], l = side ? .72 : 1, k = Math.min(1, perp / FOG);
      for (let y = y0; y <= y1; y++, tp += step) buf[y * W + x] = shade(tex[((tp & 63) << 6) | tu], l, k);
    }
    this.ctx.putImageData(this.img, 0, 0);
  }
};
