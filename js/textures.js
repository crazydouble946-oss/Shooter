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
const TEXNAMES = [null, 'casa', 'muro', null, 'janela', 'porta'];

Textures.grass = make(64, 64, (x, y) => {
  const n = hash(x, y, 1), m = hash(x >> 2, y >> 2, 2), b = hash(x, y, 3) > 0.9 ? -28 : 0;
  return rgb(clamp(38 + m * 20 + n * 15 + b), clamp(92 + m * 35 + n * 30 + b), clamp(24 + n * 10));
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

// ---- Etapa 2: casa brasileira ----
const casaPx = (x, y) => {
  const n = hash(x, y, 12) * 10, st = hash(x >> 3, 0, 13) * 8;
  if (y >= 56) return rgb(clamp(150 + n), clamp(78 + n), clamp(52 + n)); // barra
  return rgb(clamp(228 + n - st * .5), clamp(206 + n - st * .5), clamp(150 + n - st));
};
Textures.casa = make(64, 64, casaPx);
Textures.muro = make(64, 64, (x, y) => {
  const g = clamp(150 + hash(x, y, 14) * 18 - hash(x, 0, 15) * 14 * (y / 64) - (y >= 54 ? 30 : 0));
  return rgb(g, clamp(g - 4), clamp(g - 14));
});
// janela: 0 = vidro transparente
Textures.janela = make(64, 64, (x, y) => {
  if (x >= 14 && x < 50 && y >= 22 && y < 48) return (x >= 31 && x < 33) || (y >= 34 && y < 36) ? rgb(235, 235, 225) : 0;
  if (x >= 10 && x < 54 && y >= 18 && y < 52) return rgb(235, 235, 228);
  if (x >= 8 && x < 56 && y >= 52 && y < 55) return rgb(180, 170, 150);
  return casaPx(x, y);
});
Textures.porta = make(64, 64, (x, y) => {
  if (x < 3 || x > 60 || y < 2) return rgb(70, 42, 22);
  if ((x & 7) === 0) return rgb(60, 34, 18);
  if (x >= 6 && x < 58 && ((y >= 10 && y <= 11) || (y >= 30 && y <= 31) || (y >= 52 && y <= 53))) return rgb(78, 46, 24);
  if (x >= 49 && x <= 52 && y >= 33 && y <= 38) return rgb(214, 172, 60);
  const n = hash(x, y >> 1, 16) * 20;
  return rgb(clamp(122 + n), clamp(74 + n * .6), clamp(38 + n * .3));
});
// piso de ceramica com relevo (rejunte + chanfro claro/escuro)
Textures.piso = make(64, 64, (x, y) => {
  const lx = x & 15, ly = y & 15;
  if (lx === 0 || ly === 0) return rgb(104, 94, 84);
  let b = ((((x >> 4) + (y >> 4)) & 1) ? 0 : -14) + hash(x, y, 17) * 12;
  if (lx <= 2 || ly <= 2) b += 22; else if (lx >= 14 || ly >= 14) b -= 24;
  return rgb(clamp(206 + b), clamp(172 + b), clamp(128 + b));
});
Textures.calcada = make(64, 64, (x, y) => {
  if ((x & 31) === 0 || (y & 31) === 0) return rgb(95, 92, 88);
  const n = hash(x, y, 18) * 22;
  return rgb(clamp(165 + n), clamp(162 + n), clamp(155 + n));
});
Textures.teto = make(64, 64, (x, y) => {
  const n = hash(x, y, 19) * 10;
  return rgb(clamp(236 + n), clamp(232 + n), clamp(222 + n));
});
