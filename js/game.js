// ---- Jogador, armas, inimigos, combate e HUD ----
const EYE = 1.37, WALK = 4.2, RUN = 6.8, RADIUS = .28, MOUSE = .0022;
const WEAPONS = {
  fist:     { name: 'Socos',    melee: true, dmg: 1, range: 1.15, arc: .55, rate: .38 },
  pistola:  { name: 'Pistola',  dmg: 1, mag: 12, range: 60, rate: .28, snd: 'pistola' },
  revolver: { name: 'Revólver', dmg: 2, mag: 6,  range: 60, rate: .55, snd: 'revolver' },
  trabuco:  { name: 'Trabuco',  dmg: 4, mag: 4,  range: 9,  rate: .95, cone: .2, snd: 'trabuco' },
  katana:   { name: 'Katana',   melee: true, dmg: 3, range: 1.8, arc: .75, rate: .5 }
};
const ETYPES = {   // act = momento (s restantes) em que o golpe/tiro acontece
  noia:  { name: 'Nóia',  hp: 6,  speed: 2.5, range: 1.0,  dmg: [7, 11], wind: .5,  act: .2,  cool: .8 },
  zumbi: { name: 'Zumbi', hp: 10, speed: 1.3, range: 7,    dmg: [5, 8],  wind: .65, act: .25, cool: 1.1, ranged: true },
  lobo:  { name: 'Lobo',  hp: 8,  speed: 5.4, range: 1.15, dmg: [8, 12], wind: .4,  act: .18, cool: .55 }
};
const P = { x: START.x, y: START.y, a: START.a, vx: 0, vy: 0, fz: 0, gz: 0, z: EYE, bob: 0, amp: 0,
            hp: 100, chakra: 100, weapon: { type: 'pistola', ammo: 12 } };
const Weapon = { cd: 0, t: 9, alt: 0 };
const wp = () => WEAPONS[P.weapon ? P.weapon.type : 'fist'];
const clampf = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = ([a, b]) => a + Math.random() * (b - a) | 0;
const angDiff = (a, b) => ((a - b + Math.PI) % TAU + TAU) % TAU - Math.PI;
const cellAt = (x, y) => { const cx = Math.floor(x), cy = Math.floor(y); return cx < 0 || cy < 0 || cx >= MW || cy >= MH ? -1 : cy * MW + cx; };

function canStand(x, y, gz, r) {          // degrau maximo .36; altura livre minima 1.55 (porta fechada bloqueia)
  for (const [ox, oy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
    const i = cellAt(x + ox, y + oy);
    if (i < 0 || GRID[i] || FLR[i] - gz > .36 || CLG[i] - Math.max(FLR[i], gz) < 1.55) return false;
  }
  return true;
}
const alive = e => e.state !== 'dying' && e.state !== 'dead';
function los(x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .25);
  for (let k = 1; k < n; k++) {
    const i = cellAt(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n);
    if (i < 0 || GRID[i] || CLG[i] - FLR[i] < 1.2) return false;
  }
  return true;
}

// ---- Itens no chao, armas arremessadas, inimigos (criados depois que os sprites ficam prontos) ----
let MAL, ZUM, LOB, FACES, WFR, ITEMFR = {}, ENEMIES = [], ITEMS = [], PROJ = [];
const SETS = {};
function newItem(type, x, y, ammo) {
  const i = cellAt(x, y), fl = i >= 0 ? FLR[i] : 0;
  return { x, y, type, ammo, fl, fz: fl, h: .42, drop: 0, facing: 0, delay: 0, ph: Math.random() * 6, pick() { return ITEMFR[this.type]; } };
}
function boot() {
  MAL = makeMalandro(); ZUM = makeZumbi(); LOB = makeLobo();
  SETS.noia = MAL; SETS.zumbi = ZUM; SETS.lobo = LOB;
  FACES = makeFaces(); WFR = makeWeaponFrames();
  for (const t of ['pistola', 'revolver', 'katana', 'trabuco']) ITEMFR[t] = itemIcon(t);
  ITEMS = ITEMSPAWN.map(([x, y, t]) => newItem(t, x, y, WEAPONS[t].mag || 0));
  ENEMIES = SPAWNS.map(([x, y, type]) => ({
    type, x, y, rad: .32, fz: FLR[cellAt(x, y)], h: FRAME_H / PPU * K, drop: .06 * K, facing: Math.random() * TAU,
    hp: ETYPES[type].hp, state: 'idle', t: 0, cool: 0, anim: 0, dt: 0, awake: false, done: false,
    pick(v) {
      const S = SETS[this.type];
      if (this.state === 'dying' || this.state === 'dead') return S.die[Math.min(3, Math.floor(this.dt / .17))][v];
      if (this.state === 'attack') return S.atk[this.t > ETYPES[this.type].act ? 0 : 1][v];
      return S.walk[this.state === 'chase' ? Math.floor(this.anim * 6) % 4 : 0][v];
    }
  }));
  drawFaceCanvas(); updateHud();
}

// ---- Dano ----
function hurtPlayer(d) {
  if (P.hp <= 0) return;
  const a = Math.min(P.chakra, d * .5); P.chakra -= a; d -= a;        // chackra (armadura) absorve metade
  P.hp = Math.max(0, P.hp - d); flash = .55; faceHurt = .9; Sfx.hurt();
  if (P.hp === 0) { deadEl.hidden = false; document.exitPointerLock && document.exitPointerLock(); }
  updateHud(); drawFaceCanvas();
}
function hurtEnemy(e, d) {
  e.hp -= d; e.awake = true;
  if (e.hp <= 0) {
    e.state = 'dying'; e.dt = 0; Sfx.die();
    if (e.type === 'zumbi') ITEMS.push(newItem('pistola', e.x, e.y, 8));   // zumbi dropa a pistola
  } else { e.state = 'pain'; e.t = .2; Sfx.hit(); }
}
function alertEnemies(r) { for (const e of ENEMIES) if (alive(e) && !e.awake && Math.hypot(e.x - P.x, e.y - P.y) < r) e.awake = true; }

// ---- Ataque do jogador ----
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
function addDecal(key, u, z) {
  const a = WORLD.decals.get(key) || []; a.push({ u: Math.min(.98, Math.max(.02, u)), z }); if (a.length > 14) a.shift(); WORLD.decals.set(key, a);
}
function attack() {
  if (Weapon.cd > 0 || P.hp <= 0) return;
  const w = wp();
  if (w.melee) { Weapon.cd = w.rate; Weapon.t = 0; Weapon.alt ^= 1; return melee(w); }
  if (P.weapon.ammo <= 0) { Sfx.click(); Weapon.cd = .3; return; }
  Weapon.cd = w.rate; Weapon.t = 0; P.weapon.ammo--; Sfx.shot(w.snd); fire(w); alertEnemies(26); updateHud();
}
function melee(w) {
  const katana = P.weapon && P.weapon.type === 'katana';
  katana ? Sfx.slash() : Sfx.swing();
  let hits = [];
  for (const e of ENEMIES) {
    if (!alive(e)) continue;
    const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy);
    if (d > w.range + e.rad || Math.abs(angDiff(Math.atan2(dy, dx), P.a)) > w.arc || Math.abs(e.fz - P.gz) > .7 || !los(P.x, P.y, e.x, e.y)) continue;
    hits.push({ e, d });
  }
  if (!katana) hits = hits.sort((a, b) => a.d - b.d).slice(0, 1);
  for (const h of hits) { hurtEnemy(h.e, w.dmg); katana ? Sfx.slash() : Sfx.punch(); }
  alertEnemies(8);
}
function fire(w) {                // tiro "estilo Doom": acerta sempre que a mira esta alinhada na horizontal
  const z = P.fz + EYE, dx = Math.cos(P.a), dy = Math.sin(P.a), wall = castWall(P.x, P.y, dx, dy, z);
  if (w.cone) {                   // trabuco: cone largo, atinge todos no alcance medio
    for (const e of ENEMIES) {
      if (!alive(e)) continue;
      const ex = e.x - P.x, ey = e.y - P.y, al = ex * dx + ey * dy;
      if (al <= 0 || al > w.range || al > wall.D || Math.abs(Math.atan2(ex * dy - ey * dx, al)) > w.cone) continue;
      hurtEnemy(e, w.dmg);
    }
    if (wall.key >= 0 && wall.D <= w.range + 3) for (let k = 0; k < 4; k++) addDecal(wall.key, wall.u + (Math.random() - .5) * .45, z + (Math.random() - .5) * .6);
    return;
  }
  let best = null, bd = Math.min(wall.D, w.range);
  for (const e of ENEMIES) {
    if (!alive(e)) continue;
    const ex = e.x - P.x, ey = e.y - P.y, al = ex * dx + ey * dy;
    if (al <= 0 || al >= bd || Math.abs(ex * dy - ey * dx) > e.rad + .08) continue;
    bd = al; best = e;
  }
  if (best) hurtEnemy(best, w.dmg);
  else if (wall.key >= 0 && wall.D <= w.range) addDecal(wall.key, wall.u, z);
}
function throwWeapon() {
  if (!P.weapon || P.hp <= 0) return;
  const t = P.weapon; P.weapon = null; Sfx.throw(); Weapon.t = 9; updateHud();
  const i = cellAt(P.x, P.y);
  PROJ.push({ x: P.x, y: P.y, dx: Math.cos(P.a), dy: Math.sin(P.a), type: t.type, ammo: t.ammo, dist: 0,
              fl: i >= 0 ? FLR[i] : 0, spr: Object.assign(newItem(t.type, P.x, P.y, t.ammo), { h: .42 }) });
}
function updateProj(dt) {
  for (let i = PROJ.length - 1; i >= 0; i--) {
    const q = PROJ[i], step = 14 * dt, land = () => { const it = newItem(q.type, q.x, q.y, q.ammo); it.delay = .5; ITEMS.push(it); PROJ.splice(i, 1); };
    const hit = ENEMIES.find(e => alive(e) && Math.hypot(e.x - q.x, e.y - q.y) < e.rad + .3);
    if (hit) { hurtEnemy(hit, 1); land(); continue; }                  // arma arremessada: 1 de dano
    const nx = q.x + q.dx * step, ny = q.y + q.dy * step, ci = cellAt(nx, ny);
    if (ci < 0 || GRID[ci] || CLG[ci] - FLR[ci] < .9 || FLR[ci] - q.fl > .4) { land(); continue; }
    q.x = nx; q.y = ny; q.dist += step; q.fl = FLR[ci];
    if (q.dist > 11) { land(); continue; }
    q.spr.x = q.x; q.spr.y = q.y; q.spr.fz = q.fl + Math.max(.12, 1 - q.dist * .08);
  }
}

// ---- Inimigos ----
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
function strike(e, T, dist) {
  if (T.ranged) {                                                      // zumbi atira com a pistola
    Sfx.shot('zumbi');
    if (los(e.x, e.y, P.x, P.y) && Math.random() < clampf(.9 - dist * .055, .3, .85)) hurtPlayer(rnd(T.dmg));
  } else if (dist < T.range + .3 && Math.abs(e.fz - P.gz) < .55) { e.type === 'lobo' ? Sfx.bite() : Sfx.punch(); hurtPlayer(rnd(T.dmg)); }
}
function updateEnemies(dt) {
  for (const e of ENEMIES) {
    if (e.state === 'dead') continue;
    if (e.state === 'dying') { e.dt += dt; if (e.dt > .7) e.state = 'dead'; continue; }
    const T = ETYPES[e.type], dx = P.x - e.x, dy = P.y - e.y, dist = Math.hypot(dx, dy);
    e.cool -= dt; e.t -= dt;
    if (!e.awake) { if (dist < 12 && los(e.x, e.y, P.x, P.y)) { e.awake = true; if (e.type === 'lobo') Sfx.growl(); } else continue; }
    if (e.state === 'idle') e.state = 'chase';
    if (e.state === 'pain') { if (e.t <= 0) e.state = 'chase'; continue; }
    e.facing = Math.atan2(dy, dx);
    if (e.state === 'attack') {
      if (!e.done && e.t <= T.act) { e.done = true; strike(e, T, dist); }
      if (e.t <= 0) { e.state = 'chase'; e.cool = T.cool; }
      continue;
    }
    const vis = los(e.x, e.y, P.x, P.y);
    if (e.cool <= 0 && Math.abs(e.fz - P.gz) < .55 && dist <= T.range && (!T.ranged || vis)) {
      e.state = 'attack'; e.t = T.wind; e.done = false; if (!T.ranged) e.type === 'lobo' ? Sfx.growl() : Sfx.swing(); continue;
    }
    if (dist > (T.ranged ? (vis ? T.range * .75 : .9) : .85)) { e.anim += dt; moveEnemy(e, dx / dist * T.speed, dy / dist * T.speed, dt); }
  }
}

// ---- Porta (tecla E) ----
function doorAhead() {
  for (const d of [.7, 1.2, 1.7]) if (cellAt(P.x + Math.cos(P.a) * d, P.y + Math.sin(P.a) * d) === DOOR.i) return true;
  return false;
}
function interact() {
  if (!doorAhead()) return;
  if (DOOR.t === 0) DOOR.t = 1;
  else if (cellAt(P.x, P.y) !== DOOR.i && !ENEMIES.some(e => alive(e) && cellAt(e.x, e.y) === DOOR.i)) DOOR.t = 0;
  Sfx.door();
}

// ---- Atualizacao ----
let prevE = false, flash = 0, faceHurt = 0, faceT = 0, faceLook = 0, gameT = 0;
function update(dt) {
  const k = Input.keys; gameT += dt;
  if (k.KeyE && !prevE) interact(); prevE = !!k.KeyE;
  DOOR.o += Math.sign(DOOR.t - DOOR.o) * Math.min(Math.abs(DOOR.t - DOOR.o), 1.1 * dt);
  CLG[DOOR.i] = FLR[DOOR.i] + DOOR.o * WALLH;
  hint.hidden = !doorAhead();

  if (P.hp > 0) {
    P.a += Input.dx * MOUSE; Input.dx = 0;
    P.a += ((k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0)) * 2.6 * dt;
    let f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
    const len = Math.hypot(f, s) || 1; f /= len; s /= len;
    const sp = (k.ShiftLeft || k.ShiftRight) ? RUN : WALK, cx = Math.cos(P.a), cy = Math.sin(P.a);
    const acc = 1 - Math.exp(-(f || s ? 16 : 11) * dt);
    P.vx += ((cx * f - cy * s) * sp - P.vx) * acc; P.vy += ((cy * f + cx * s) * sp - P.vy) * acc;
  }
  const ci = cellAt(P.x, P.y); if (ci >= 0) P.gz = FLR[ci];
  const nx = P.x + P.vx * dt, ny = P.y + P.vy * dt;
  if (canStand(nx, P.y, P.gz, RADIUS) && !blocked(P, nx, P.y)) P.x = nx; else P.vx = 0;
  if (canStand(P.x, ny, P.gz, RADIUS) && !blocked(P, P.x, ny)) P.y = ny; else P.vy = 0;
  const spd = Math.hypot(P.vx, P.vy);
  P.amp += (Math.min(1, spd / WALK) - P.amp) * Math.min(1, 10 * dt);
  P.bob += dt * spd * 2.3;
  P.fz += (P.gz - P.fz) * Math.min(1, dt * 12);
  P.z = P.fz + EYE + Math.sin(P.bob) * .07 * P.amp;

  Weapon.cd -= dt; Weapon.t += dt;
  if (P.hp > 0) {
    if (Input.mouse || k.Space || k.ControlLeft) attack();
    if (Input.rclick) { Input.rclick = false; throwWeapon(); }
    if (!P.weapon) for (let i = ITEMS.length - 1; i >= 0; i--) {                    // pegar arma ao passar por cima
      const it = ITEMS[i];
      if (it.delay <= 0 && Math.hypot(it.x - P.x, it.y - P.y) < .7 && Math.abs(it.fl - P.gz) < .5) {
        P.weapon = { type: it.type, ammo: it.ammo }; ITEMS.splice(i, 1); Weapon.t = 9; Sfx.pickup(); updateHud(); break;
      }
    }
  }
  for (const it of ITEMS) { it.delay -= dt; it.fz = it.fl + .04 + Math.sin(gameT * 2.2 + it.ph) * .035; }
  updateProj(dt); updateEnemies(dt);
  flash = Math.max(0, flash - dt * 1.5);
  faceHurt = Math.max(0, faceHurt - dt); faceT -= dt;
  if (faceT <= 0) { faceLook = [-1, 0, 0, 1][Math.random() * 4 | 0]; faceT = .7 + Math.random() * 1.6; drawFaceCanvas(); }
}

// ---- Arma em primeira pessoa ----
function weaponFrame() {
  const t = Weapon.t, ty = P.weapon ? P.weapon.type : 'fist', F = WFR[ty];
  if (ty === 'fist') return t < .14 ? F[1 + Weapon.alt] : F[0];
  if (ty === 'katana') return t < .06 ? F[1] : t < .12 ? F[2] : t < .2 ? F[3] : t < .3 ? F[4] : F[0];
  if (ty === 'trabuco') return t < .09 ? F[1] : t < .35 ? F[2] : F[0];
  const r = ty === 'revolver' ? 1.4 : 1;
  return t < .06 * r ? F[1] : t < .15 * r ? F[2] : F[0];
}
function drawWeapon() {
  const f = weaponFrame(), sc = .72, bx = Math.sin(P.bob) * 5 * P.amp, by = Math.abs(Math.cos(P.bob)) * 4 * P.amp;
  Engine.ctx.imageSmoothingEnabled = false;
  Engine.ctx.drawImage(f, Math.round(W / 2 - 112 * sc + bx), Math.round(H - 112 * sc + 6 + by), 224 * sc, 112 * sc);
}

// ---- Interface ----
const canvas = document.getElementById('screen'), menu = document.getElementById('menu'), pause = document.getElementById('pause');
const gameEl = document.getElementById('game'), hint = document.getElementById('hint'), flashEl = document.getElementById('flash'), deadEl = document.getElementById('dead');
const hpEl = document.getElementById('hp'), chEl = document.getElementById('ch'), amEl = document.getElementById('am'), faceCv = document.getElementById('face'), startBtn = document.getElementById('start');
function updateHud() {
  hpEl.textContent = P.hp; chEl.textContent = P.chakra;
  const w = wp(); amEl.textContent = w.mag ? P.weapon.ammo + '/' + w.mag : '—';
}
function drawFaceCanvas() {
  if (!FACES) return;
  const mood = P.hp <= 0 ? 'dead' : (faceHurt > 0 || P.hp < 30) ? 'hurt' : 'normal';
  const g = faceCv.getContext('2d'); g.clearRect(0, 0, faceCv.width, faceCv.height); g.drawImage(FACES[mood + (mood === 'dead' ? 0 : faceLook)], 0, 0);
}
function drawIcons() {
  for (const [id, fn] of [['ic-furia', drawFuria], ['ic-nitro', drawNitro], ['ic-diabo', drawDiabo]]) { const c = document.getElementById(id); fn(c.getContext('2d'), c.width, c.height); }
}
function fit() { const s = Math.min(innerWidth / 1113, innerHeight / 586); gameEl.style.transform = 'translate(-50%,-50%) scale(' + s + ')'; }
addEventListener('resize', fit); fit(); drawIcons();
Engine.init(canvas);

function lock() { canvas.requestPointerLock && canvas.requestPointerLock(); }
startBtn.onclick = () => {
  Sfx.init(); started = true; running = true;
  menu.style.display = 'none'; gameEl.style.display = 'block'; fit();
  lock();
};
pause.onclick = lock;
deadEl.onclick = () => location.reload();
Input.onLockChange = locked => {
  if (!started || P.hp <= 0) return;
  running = locked; pause.hidden = locked; if (!locked) hint.hidden = true;
};

let started = false, running = false, last = 0, ready = false;
function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  if (!ready || !started) return;
  if (running) update(dt);
  Engine.render(WORLD, P, [...ENEMIES, ...ITEMS, ...PROJ.map(q => q.spr)]);
  drawWeapon();
  flashEl.style.opacity = flash;
}
requestAnimationFrame(loop);
setTimeout(() => { boot(); ready = true; startBtn.disabled = false; startBtn.textContent = 'Iniciar jogo'; }, 40);
