// Texturas procedurais (sem arquivos de imagem). Pixels ABGR de 32 bits; 0 = transparente.
const TAU = Math.PI * 2;
const rgb = (r, g, b) => (255 << 24) | (b << 16) | (g << 8) | r;
const clamp = v => v < 0 ? 0 : v > 255 ? 255 : v | 0;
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
const Textures = {};
const WALLTEX = [null, 'reboco', 'verde'];            // tipos de parede do mapa

// parede de reboco creme com barra terracota
Textures.reboco = make(64, 64, (x, y) => {
  const n = hash(x, y, 12) * 10, st = hash(x >> 3, 0, 13) * 8;
  if (y >= 56) return rgb(clamp(150 + n), clamp(78 + n), clamp(52 + n));
  return rgb(clamp(228 + n - st * .5), clamp(206 + n - st * .5), clamp(150 + n - st));
});
// parede verde-claro com faixa de azulejo branco e friso azul
Textures.verde = make(64, 64, (x, y) => {
  const n = hash(x, y, 20) * 10;
  if (y >= 60) return rgb(90, 70, 55);
  if (y >= 34) {
    if (y < 36) return rgb(40, 86, 170);
    if ((x & 7) === 0 || ((y - 36) & 7) === 0) return rgb(185, 192, 198);
    return rgb(clamp(234 + n * .3), clamp(238 + n * .3), clamp(240 + n * .3));
  }
  return rgb(clamp(168 + n), clamp(204 + n), clamp(158 + n));
});
Textures.porta = make(64, 64, (x, y) => {
  if (x < 3 || x > 60 || y < 2) return rgb(70, 42, 22);
  if ((x & 7) === 0) return rgb(60, 34, 18);
  if (x >= 6 && x < 58 && ((y >= 10 && y <= 11) || (y >= 30 && y <= 31) || (y >= 52 && y <= 53))) return rgb(78, 46, 24);
  if (x >= 49 && x <= 52 && y >= 33 && y <= 38) return rgb(214, 172, 60);
  const n = hash(x, y >> 1, 16) * 20;
  return rgb(clamp(122 + n), clamp(74 + n * .6), clamp(38 + n * .3));
});
// pisos: 0 ceramica bege com relevo, 1 granito (degraus), 2 ceramica vermelha
Textures.piso = make(64, 64, (x, y) => {
  const lx = x & 15, ly = y & 15;
  if (lx === 0 || ly === 0) return rgb(104, 94, 84);
  let b = ((((x >> 4) + (y >> 4)) & 1) ? 0 : -14) + hash(x, y, 17) * 12;
  if (lx <= 2 || ly <= 2) b += 22; else if (lx >= 14 || ly >= 14) b -= 24;
  return rgb(clamp(206 + b), clamp(172 + b), clamp(128 + b));
});
Textures.granito = make(64, 64, (x, y) => {
  const h = hash(x, y, 21); let g = 150 + hash(x >> 1, y >> 1, 22) * 14;
  if (h > .93) g = 70; else if (h > .88) g = 215;
  return rgb(clamp(g), clamp(g - 2), clamp(g - 8));
});
Textures.ceramica = make(64, 64, (x, y) => {
  const lx = x & 15, ly = y & 15;
  if (lx === 0 || ly === 0) return rgb(96, 80, 70);
  let b = hash(x >> 4, y >> 4, 25) * 26 - 8 + hash(x, y, 26) * 10;
  if (lx <= 2 || ly <= 2) b += 16; else if (lx >= 14 || ly >= 14) b -= 18;
  return rgb(clamp(176 + b), clamp(78 + b * .6), clamp(52 + b * .4));
});
Textures.degrau = make(64, 64, (x, y) => {   // espelho do degrau
  const g = 128 + hash(x >> 1, y >> 1, 23) * 14 + (hash(x, y, 24) > .94 ? -40 : 0);
  if (y < 8) return rgb(clamp(g + 50), clamp(g + 48), clamp(g + 40));
  if (y >= 58) return rgb(clamp(g - 45), clamp(g - 45), clamp(g - 50));
  return rgb(clamp(g), clamp(g - 3), clamp(g - 10));
});
Textures.teto = make(64, 64, (x, y) => {
  const n = hash(x, y, 19) * 10;
  return rgb(clamp(236 + n), clamp(232 + n), clamp(222 + n));
});
