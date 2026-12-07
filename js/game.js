// ---- Mundo: quintal murado com uma casa no meio ----
// 0 vazio | 1 parede da casa | 2 muro | 4 janela | 5 porta
const MW = 32, MH = 28, HX = 10, HY = 9;
const GRID = new Uint8Array(MW * MH), FLOOR = new Uint8Array(MW * MH), CEIL = new Uint8Array(MW * MH);
const DOORS = new Map();
const HOUSE = [           // 2 quartos, sala/cozinha integradas, porta e 2 janelas na frente (sul)
  "11111111111",
  "1....1....1",
  "1....1....1",
  "1....1....1",
  "11.11111.11",
  "1.........1",
  "1.........1",
  "1.........1",
  "11411511411"
];
for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++)
  if (!x || !y || x === MW - 1 || y === MH - 1) GRID[y * MW + x] = 2;
HOUSE.forEach((row, j) => [...row].forEach((ch, i) => {
  const idx = (HY + j) * MW + HX + i;
  if (ch === '.') { FLOOR[idx] = 1; CEIL[idx] = 1; }
  else {
    GRID[idx] = +ch;
    if (ch === '5') { FLOOR[idx] = 1; CEIL[idx] = 1; DOORS.set(idx, { o: 0, t: 0 }); }
  }
}));
for (let x = HX + 3; x <= HX + 7; x++) FLOOR[(HY + 9) * MW + x] = 2;      // varanda
for (let y = HY + 9; y < MH - 1; y++) FLOOR[y * MW + HX + 5] = 2;         // calcada
const WORLD = { w: MW, h: MH, grid: GRID, floor: FLOOR, ceil: CEIL, door: i => DOORS.get(i) };

// ---- Sprite de teste (futuro inimigo): cachorro parado dentro da casa ----
const DOG = { x: HX + 7.5, y: HY + 6.5, facing: Math.atan2(2, -2), h: .6, ...makeDog() };
const SPRITES = [DOG];

// ---- Jogador ----
const EYE = 1.37;
const P = { x: 15.5, y: 22.5, a: -Math.PI / 2, vx: 0, vy: 0, z: EYE, bob: 0, amp: 0 };
const WALK = 4.2, RUN = 6.8, RADIUS = .28, MOUSE = .0022;

function solid(x, y) {
  const cx = Math.floor(x), cy = Math.floor(y);
  if (cx < 0 || cy < 0 || cx >= MW || cy >= MH) return true;
  const i = cy * MW + cx, c = GRID[i];
  return c === 0 ? false : c === 5 ? DOORS.get(i).o < .75 : true;
}
const free = (x, y) => !(solid(x - RADIUS, y - RADIUS) || solid(x + RADIUS, y - RADIUS) ||
  solid(x - RADIUS, y + RADIUS) || solid(x + RADIUS, y + RADIUS)) && Math.hypot(x - DOG.x, y - DOG.y) > .45;

function doorAhead() {
  for (const d of [.6, 1.05, 1.5]) {
    const x = Math.floor(P.x + Math.cos(P.a) * d), y = Math.floor(P.y + Math.sin(P.a) * d);
    if (DOORS.has(y * MW + x)) return { d: DOORS.get(y * MW + x), x, y };
  }
  return null;
}
function interact() {
  const r = doorAhead(); if (!r) return;
  if (r.d.t === 0) r.d.t = 1;
  else if (!(Math.floor(P.x) === r.x && Math.floor(P.y) === r.y)) r.d.t = 0; // nao fecha em cima de voce
}

let prevE = false;
function update(dt) {
  const k = Input.keys;
  if (k.KeyE && !prevE) interact(); prevE = !!k.KeyE;
  for (const d of DOORS.values()) d.o += Math.sign(d.t - d.o) * Math.min(Math.abs(d.t - d.o), 1.4 * dt);
  hint.hidden = !doorAhead();

  P.a += Input.dx * MOUSE; Input.dx = 0;
  P.a += ((k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0)) * 2.6 * dt;
  let f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
  let s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
  const len = Math.hypot(f, s) || 1; f /= len; s /= len;
  const sp = (k.ShiftLeft || k.ShiftRight) ? RUN : WALK, cx = Math.cos(P.a), cy = Math.sin(P.a);
  const acc = 1 - Math.exp(-(f || s ? 16 : 11) * dt);
  P.vx += ((cx * f - cy * s) * sp - P.vx) * acc;
  P.vy += ((cy * f + cx * s) * sp - P.vy) * acc;
  const nx = P.x + P.vx * dt, ny = P.y + P.vy * dt;
  if (free(nx, P.y)) P.x = nx; else P.vx = 0;
  if (free(P.x, ny)) P.y = ny; else P.vy = 0;

  const spd = Math.hypot(P.vx, P.vy);
  P.amp += (Math.min(1, spd / WALK) - P.amp) * Math.min(1, 10 * dt);
  P.bob += dt * spd * 2.3;
  P.z = EYE + Math.sin(P.bob) * .07 * P.amp;
}

const canvas = document.getElementById('screen');
const menu = document.getElementById('menu'), pause = document.getElementById('pause'), hint = document.getElementById('hint');
let started = false, running = false, last = 0;
Engine.init(canvas);

function lock() { canvas.requestPointerLock(); }
document.getElementById('start').onclick = () => {
  started = true; running = true;
  menu.style.display = 'none'; canvas.style.display = 'block';
  lock();
};
pause.onclick = lock;
Input.onLockChange = locked => {
  if (!started) return;
  running = locked; pause.hidden = locked; if (!locked) hint.hidden = true;
};

function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  if (running) update(dt);
  if (started) Engine.render(WORLD, P, SPRITES);
}
requestAnimationFrame(loop);
