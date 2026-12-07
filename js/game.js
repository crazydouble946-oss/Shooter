// ---- Jogador, combate, inimigos e HUD ----
const EYE = 1.37, WALK = 4.2, RUN = 6.8, RADIUS = .28, MOUSE = .0022;
const P = { x: START.x, y: START.y, a: START.a, vx: 0, vy: 0, fz: 0, gz: 0, z: EYE, bob: 0, amp: 0, hp: 100 };
const Weapon = { cd: 0, t: 9 };

const cellAt = (x, y) => { const cx = Math.floor(x), cy = Math.floor(y); return cx < 0 || cy < 0 || cx >= MW || cy >= MH ? -1 : cy * MW + cx; };

// cabe em (x,y)? degrau maximo .36, altura livre minima 1.55 (porta fechada bloqueia)
function canStand(x, y, gz, r) {
  for (const [ox, oy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
    const i = cellAt(x + ox, y + oy);
    if (i < 0 || GRID[i] || FLR[i] - gz > .36 || CLG[i] - Math.max(FLR[i], gz) < 1.55) return false;
  }
  return true;
}
const alive = e => e.state !== 'dying' && e.state !== 'dead';

// ---- Inimigos: Malandro ----
const MAL = makeMalandro(), PISTOL = makePistol();
const ENEMIES = SPAWNS.map(([x, y]) => ({
  x, y, fz: FLR[cellAt(x, y)], h: FRAME_H / PPU * K, drop: .06 * K, facing: Math.random() * TAU,
  hp: 100, state: 'idle', t: 0, cool: 0, anim: 0, dt: 0, awake: false, hitDone: false,
  pick(v) {
    if (this.state === 'dying' || this.state === 'dead') return MAL.die[Math.min(3, Math.floor(this.dt / .17))][v];
    if (this.state === 'attack') return MAL.atk[this.t > .2 ? 0 : 1][v];
    return MAL.walk[this.state === 'chase' ? Math.floor(this.anim * 6) % 4 : 0][v];
  }
}));

function los(x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / .25);
  for (let k = 1; k < n; k++) {
    const i = cellAt(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n);
    if (i < 0 || GRID[i] || CLG[i] - FLR[i] < 1.2) return false;
  }
  return true;
}
function blocked(self, x, y) {
  if (self !== P && Math.hypot(x - P.x, y - P.y) < .6) return true;
  for (const e of ENEMIES) if (e !== self && alive(e) && Math.hypot(x - e.x, y - e.y) < .6) return true;
  return false;
}
function moveEnemy(e, vx, vy, dt) {
  const nx = e.x + vx * dt, ny = e.y + vy * dt;
  if (canStand(nx, e.y, e.fz, .3) && !blocked(e, nx, e.y)) e.x = nx;
  if (canStand(e.x, ny, e.fz, .3) && !blocked(e, e.x, ny)) e.y = ny;
  const i = cellAt(e.x, e.y); if (i >= 0) e.fz = FLR[i];
}

function hurtPlayer(d) {
  if (P.hp <= 0) return;
  P.hp = Math.max(0, P.hp - d); flash = .55; Sfx.hurt();
  if (P.hp === 0) { deadEl.hidden = false; document.exitPointerLock(); }
}
function hurtEnemy(e, d) {
  e.hp -= d; e.awake = true;
  if (e.hp <= 0) { e.state = 'dying'; e.dt = 0; Sfx.die(); }
  else { e.state = 'pain'; e.t = .2; Sfx.hit(); }
}

function updateEnemies(dt) {
  for (const e of ENEMIES) {
    if (e.state === 'dead') continue;
    if (e.state === 'dying') { e.dt += dt; if (e.dt > .7) e.state = 'dead'; continue; }
    const dx = P.x - e.x, dy = P.y - e.y, dist = Math.hypot(dx, dy);
    e.cool -= dt; e.t -= dt;
    if (!e.awake) { if (dist < 11 && los(e.x, e.y, P.x, P.y)) e.awake = true; else continue; }
    if (e.state === 'idle') e.state = 'chase';
    if (e.state === 'pain') { if (e.t <= 0) e.state = 'chase'; continue; }
    e.facing = Math.atan2(dy, dx);
    if (e.state === 'attack') {
      if (!e.hitDone && e.t <= .2) { e.hitDone = true; if (dist < 1.2 && Math.abs(e.fz - P.gz) < .5) hurtPlayer(7 + Math.random() * 5 | 0); }
      if (e.t <= 0) { e.state = 'chase'; e.cool = .8; }
      continue;
    }
    if (dist < 1 && e.cool <= 0 && Math.abs(e.fz - P.gz) < .5) { e.state = 'attack'; e.t = .5; e.hitDone = false; Sfx.swing(); continue; }
    if (dist > .85) { e.anim += dt; moveEnemy(e, dx / dist * 2.3, dy / dist * 2.3, dt); }
  }
}

// ---- Tiro (hitscan) ----
function castWall(ox, oy, dx, dy, z) {
  let mx = Math.floor(ox), my = Math.floor(oy), side = 0;
  const ddx = Math.abs(1 / (dx || 1e-9)), ddy = Math.abs(1 / (dy || 1e-9)), stx = dx < 0 ? -1 : 1, sty = dy < 0 ? -1 : 1;
  let sdx = (dx < 0 ? ox - mx : mx + 1 - ox) * ddx, sdy = (dy < 0 ? oy - my : my + 1 - oy) * ddy;
  for (let n = 0; n < 100; n++) {
    if (sdx < sdy) { sdx += ddx; mx += stx; side = 0; } else { sdy += ddy; my += sty; side = 1; }
    const D = side ? sdy - ddy : sdx - ddx, i = cellAt(mx + .5, my + .5);
    if (i < 0) return { D, key: -1 };
    if (GRID[i] || z <= FLR[i] || z >= CLG[i]) {
      let u = side ? ox + D * dx : oy + D * dy; u -= Math.floor(u);
      return { D, key: i * 4 + (side ? (dy > 0 ? 2 : 3) : (dx > 0 ? 0 : 1)), u };
    }
  }
  return { D: 100, key: -1 };
}
function shoot() {
  Weapon.cd = .4; Weapon.t = 0; Sfx.shot();
  const z = P.fz + EYE, dx = Math.cos(P.a), dy = Math.sin(P.a), w = castWall(P.x, P.y, dx, dy, z);
  let best = null, bd = w.D;
  for (const e of ENEMIES) {
    if (!alive(e)) continue;
    const ex = e.x - P.x, ey = e.y - P.y, al = ex * dx + ey * dy;
    if (al <= 0 || al >= bd || Math.abs(ex * dy - ey * dx) > .32 || z < e.fz - .05 || z > e.fz + 1.55) continue;
    bd = al; best = e;
  }
  if (best) hurtEnemy(best, 16 + Math.random() * 8 | 0);
  else if (w.key >= 0) {                                  // buraco de bala na parede
    const a = WORLD.decals.get(w.key) || []; a.push({ u: w.u, z }); if (a.length > 12) a.shift(); WORLD.decals.set(w.key, a);
  }
  for (const e of ENEMIES) if (alive(e) && Math.hypot(e.x - P.x, e.y - P.y) < 20) e.awake = true;   // barulho acorda inimigos
}

// ---- Porta (tecla E) ----
function doorAhead() {
  for (const d of [.7, 1.2, 1.7]) {
    const i = cellAt(P.x + Math.cos(P.a) * d, P.y + Math.sin(P.a) * d);
    if (i === DOOR.i) return true;
  }
  return false;
}
function interact() {
  if (!doorAhead()) return;
  if (DOOR.t === 0) DOOR.t = 1;
  else if (cellAt(P.x, P.y) !== DOOR.i && !ENEMIES.some(e => alive(e) && cellAt(e.x, e.y) === DOOR.i)) DOOR.t = 0;
  Sfx.door();
}

// ---- Atualizacao ----
let prevE = false, flash = 0;
function update(dt) {
  const k = Input.keys;
  if (k.KeyE && !prevE) interact(); prevE = !!k.KeyE;
  DOOR.o += Math.sign(DOOR.t - DOOR.o) * Math.min(Math.abs(DOOR.t - DOOR.o), 1.1 * dt);
  CLG[DOOR.i] = FLR[DOOR.i] + DOOR.o * WALLH;
  hint.hidden = !doorAhead();

  P.a += Input.dx * MOUSE; Input.dx = 0;
  P.a += ((k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0)) * 2.6 * dt;
  let f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
  const len = Math.hypot(f, s) || 1; f /= len; s /= len;
  const sp = (k.ShiftLeft || k.ShiftRight) ? RUN : WALK, cx = Math.cos(P.a), cy = Math.sin(P.a);
  const acc = 1 - Math.exp(-(f || s ? 16 : 11) * dt);
  P.vx += ((cx * f - cy * s) * sp - P.vx) * acc; P.vy += ((cy * f + cx * s) * sp - P.vy) * acc;
  const ci = cellAt(P.x, P.y); if (ci >= 0) P.gz = FLR[ci];
  const nx = P.x + P.vx * dt, ny = P.y + P.vy * dt;
  if (canStand(nx, P.y, P.gz, RADIUS) && !blocked(P, nx, P.y)) P.x = nx; else P.vx = 0;
  if (canStand(P.x, ny, P.gz, RADIUS) && !blocked(P, P.x, ny)) P.y = ny; else P.vy = 0;

  const spd = Math.hypot(P.vx, P.vy);
  P.amp += (Math.min(1, spd / WALK) - P.amp) * Math.min(1, 10 * dt);
  P.bob += dt * spd * 2.3;
  P.fz += (P.gz - P.fz) * Math.min(1, dt * 12);             // sobe/desce degraus suavemente
  P.z = P.fz + EYE + Math.sin(P.bob) * .07 * P.amp;

  Weapon.cd -= dt; Weapon.t += dt;
  if ((Input.mouse || k.Space || k.ControlLeft) && Weapon.cd <= 0 && P.hp > 0) shoot();
  updateEnemies(dt);
  flash = Math.max(0, flash - dt * 1.5);
}

function drawWeapon() {
  if (!PISTOL.length) return;
  const t = Weapon.t, img = t < .06 ? PISTOL[1] : t < .15 ? PISTOL[2] : PISTOL[0];
  const bx = Math.sin(P.bob) * 5 * P.amp, by = Math.abs(Math.cos(P.bob)) * 4 * P.amp;
  Engine.ctx.drawImage(img, Math.round(W / 2 - 48 + bx), Math.round(H - 90 + by));
}

// ---- Interface ----
const canvas = document.getElementById('screen'), menu = document.getElementById('menu'), pause = document.getElementById('pause');
const hint = document.getElementById('hint'), hpEl = document.getElementById('hp'), flashEl = document.getElementById('flash'), deadEl = document.getElementById('dead'), hud = document.getElementById('hud');
let started = false, running = false, last = 0;
Engine.init(canvas);

function lock() { canvas.requestPointerLock(); }
document.getElementById('start').onclick = () => {
  Sfx.init(); started = true; running = true;
  menu.style.display = 'none'; canvas.style.display = 'block'; hud.hidden = false;
  lock();
};
pause.onclick = lock;
deadEl.onclick = () => location.reload();
Input.onLockChange = locked => {
  if (!started || P.hp <= 0) return;
  running = locked; pause.hidden = locked; if (!locked) hint.hidden = true;
};

function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  if (running) update(dt);
  if (started) {
    Engine.render(WORLD, P, ENEMIES);
    drawWeapon();
    hpEl.textContent = P.hp; flashEl.style.opacity = flash;
  }
}
requestAnimationFrame(loop);
