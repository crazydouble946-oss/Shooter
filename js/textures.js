// Texturas procedurais (sem arquivos de imagem). Pixels no formato ABGR de 32 bits.
const TAU = Math.PI * 2;
const rgb = (r, g, b) => (255 << 24) | (b << 16) | (g << 8) | r;
const clamp = v => v < 0 ? 0 : v > 255 ? 255 : v | 0;
const lerp = (a, b, k) => a + (b - a) * k;
const hash = (x, y, s = 0) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function make(w, h, fn) {
  const t = new Uint32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) t[y * w + x] = fn(x, y);
  return t;
}
// ruido de valor que se repete na horizontal (periodo p)
function vn(x, y, p) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const s = t => t * t * (3 - 2 * t), u = s(fx), v = s(fy);
  const a = hash(x0 % p, y0, 9), b = hash((x0 + 1) % p, y0, 9);
  const c = hash(x0 % p, y0 + 1, 9), d = hash((x0 + 1) % p, y0 + 1, 9);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const Textures = {};
const SKY_W = 2048, SKY_H = 113;
const TEXNAMES = [null, 'brick', 'stone'];

Textures.grass = make(64, 64, (x, y) => {
  const n = hash(x, y, 1), m = hash(x >> 2, y >> 2, 2), b = hash(x, y, 3) > 0.9 ? -28 : 0;
  return rgb(clamp(38 + m * 20 + n * 15 + b), clamp(92 + m * 35 + n * 30 + b), clamp(24 + n * 10));
});

Textures.brick = make(64, 64, (x, y) => {
  const row = y >> 3, off = (row & 1) * 8, bx = (x + off) & 15, by = y & 7;
  if (by === 0 || bx === 0) return rgb(72, 64, 60);
  const v = hash(((x + off) >> 4) & 3, row, 4), n = hash(x, y, 5) * 22;
  return rgb(clamp(120 + v * 60 + n), clamp(45 + v * 20 + n * .5), clamp(35 + v * 10 + n * .4));
});

Textures.stone = make(64, 64, (x, y) => {
  if ((x & 31) === 0 || (y & 31) === 0) return rgb(38, 38, 42);
  const s = 88 + hash(x >> 5, y >> 5, 6) * 22 + hash(x, y, 7) * 30;
  return rgb(clamp(s), clamp(s), clamp(s + 6));
});

// Panorama de ceu: entardecer, sol baixo, nuvens e linha de arvores ao longe
Textures.sky = make(SKY_W, SKY_H, (x, y) => {
  const t = y / SKY_H;
  let r, g, b;
  if (t < .55) { const k = t / .55; r = lerp(32, 140, k); g = lerp(38, 70, k); b = lerp(98, 125, k); }
  else { const k = (t - .55) / .45; r = lerp(140, 255, k); g = lerp(70, 150, k); b = lerp(125, 72, k); }
  const dx0 = Math.abs(x - 300), dx = Math.min(dx0, SKY_W - dx0), dy = (y - SKY_H * .84) * 1.5, d = Math.hypot(dx, dy);
  const glow = Math.max(0, 1 - d / 280); r += glow * glow * 140; g += glow * glow * 90; b += glow * glow * 20;
  if (d < 22) { r = 255; g = 236; b = 175; }
  const c = vn(x * 24 / SKY_W, y / 12, 24) * .6 + vn(x * 64 / SKY_W, y / 6 + 7, 64) * .4;
  const cl = Math.min(1, Math.max(0, (c - .5) * 4)) * .75 * (1 - Math.max(0, t - .8) * 4);
  if (cl > 0) { r = lerp(r, lerp(90, 255, t), cl); g = lerp(g, lerp(50, 125, t), cl); b = lerp(b, lerp(115, 105, t), cl); }
  const ht = SKY_H - 7 - vn(x * 32 / SKY_W, .5, 32) * 6 - hash(x >> 1, 0, 11) * 3;
  if (y > ht) return rgb(26, 14, 22);
  return rgb(clamp(r), clamp(g), clamp(b));
});
