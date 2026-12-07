// 0 = vazio, 1 = tijolo, 2 = pedra
const MAP = [
  "222222222222222222222222",
  "2......................2",
  "2......................2",
  "2...1111...............2",
  "2...1..1.......2.......2",
  "2...1..........2.......2",
  "2...1111.......2.......2",
  "2......................2",
  "2.............1........2",
  "2.............1........2",
  "2..........1111........2",
  "2......................2",
  "2..22..................2",
  "2..22.........111111...2",
  "2.............1....1...2",
  "2.............1........2",
  "2.............1....1...2",
  "2......................2",
  "2...1.1.1.1............2",
  "2......................2",
  "2......................2",
  "2.......2..............2",
  "2......................2",
  "222222222222222222222222"
].map(r => [...r].map(c => c === '.' ? 0 : +c));

const P = { x: 10.5, y: 11.5, a: 0, vx: 0, vy: 0, z: .5, bob: 0, amp: 0 };
const WALK = 3.8, RUN = 6.4, RADIUS = .25, MOUSE = .0022;

const solid = (x, y) => { const r = MAP[Math.floor(y)]; return !r || r[Math.floor(x)] !== 0; };
const free = (x, y) => !(solid(x - RADIUS, y - RADIUS) || solid(x + RADIUS, y - RADIUS) ||
                         solid(x - RADIUS, y + RADIUS) || solid(x + RADIUS, y + RADIUS));

function update(dt) {
  const k = Input.keys;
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

  // balanço de cabeça estilo Doom
  const spd = Math.hypot(P.vx, P.vy);
  P.amp += (Math.min(1, spd / WALK) - P.amp) * Math.min(1, 10 * dt);
  P.bob += dt * spd * 2.6;
  P.z = .5 + Math.sin(P.bob) * .03 * P.amp;
}

const canvas = document.getElementById('screen');
const menu = document.getElementById('menu'), pause = document.getElementById('pause');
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
  running = locked; pause.hidden = locked;
};

function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  if (running) update(dt);
  if (started) Engine.render(MAP, P);
}
requestAnimationFrame(loop);
