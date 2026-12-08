// Fase provisoria: casa grande com corredores, escadas e uma porta final para uma sala vazia.
// Alturas em "degraus" (STEP). Estilos de parede: 1 = reboco, 2 = verde com azulejo.
const MW = 46, MH = 34;
const GRID = new Uint8Array(MW * MH).fill(1), FLR = new Float32Array(MW * MH), CLG = new Float32Array(MW * MH).fill(WALLH);
const FTX = new Uint8Array(MW * MH), STY = new Uint8Array(MW * MH), ISDOOR = new Uint8Array(MW * MH);

function carve(x0, y0, x1, y1, idx, style, ftex, ch) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * MW + x; GRID[i] = 0; FLR[i] = idx * STEP; CLG[i] = FLR[i] + (ch || WALLH); FTX[i] = ftex; STY[i] = style;
  }
}
carve(2, 22, 9, 29, 0, 1, 0);                 // sala de partida
carve(10, 25, 19, 26, 0, 2, 2);               // corredor 1
carve(20, 22, 22, 28, 0, 1, 0);               // patamar 1
for (let y = 21; y >= 14; y--) carve(20, y, 22, y, 22 - y, 2, 1);   // escada 1 (sobe 8 degraus)
carve(20, 9, 24, 13, 8, 1, 0);                // patamar 2
carve(25, 10, 33, 11, 8, 2, 2);               // corredor 2
carve(34, 5, 42, 13, 8, 1, 0);                // sala alta
for (let y = 14; y <= 21; y++) carve(37, y, 39, y, 21 - y, 2, 1);   // escada 2 (desce 8 degraus)
carve(35, 22, 41, 26, 0, 1, 0);               // patamar 3
carve(24, 22, 33, 31, 0, 1, 0, 3.0);          // GRANDE SALA VAZIA (teto mais alto)
const DOOR = { i: 24 * MW + 34, o: 0, t: 0 };
carve(34, 24, 34, 24, 0, 1, 0); ISDOOR[DOOR.i] = 1; CLG[DOOR.i] = FLR[DOOR.i];   // porta fechada
for (let i = 0; i < GRID.length; i++) if (GRID[i]) {                               // estilo das paredes
  for (const n of [i - 1, i + 1, i - MW, i + MW]) if (n >= 0 && n < GRID.length && !GRID[n] && STY[n]) { GRID[i] = STY[n]; break; }
}
const WORLD = { w: MW, h: MH, grid: GRID, fl: FLR, cl: CLG, ft: FTX, isDoor: ISDOOR, decals: new Map() };
// Inimigos: [x, y, tipo]  (noia, zumbi, lobo)
const SPAWNS = [[16.5, 25.5, 'noia'], [21.5, 27.5, 'lobo'], [21.5, 23.5, 'noia'], [22.5, 11.5, 'zumbi'], [23.5, 9.5, 'noia'],
                [29.5, 10.5, 'lobo'], [38.5, 7.5, 'zumbi'], [40.5, 11.5, 'noia'], [36.5, 6.5, 'lobo'], [37.5, 16.5, 'noia'], [38.5, 24.5, 'zumbi']];
// Armas espalhadas pelo mapa: [x, y, tipo]  (a pistola ja comeca na mao)
const ITEMSPAWN = [[3.5, 28.5, 'revolver'], [12.5, 26.5, 'katana'], [21.5, 28.0, 'pistola'], [21.5, 17.5, 'trabuco'],
                   [22.5, 9.5, 'revolver'], [26.5, 11.0, 'katana'], [35.5, 6.5, 'katana'], [41.5, 12.5, 'trabuco'],
                   [36.5, 25.5, 'revolver'], [38.5, 20.5, 'pistola'], [28.5, 26.5, 'trabuco'], [30.5, 29.5, 'katana']];
const START = { x: 5.5, y: 25.5, a: 0 };
