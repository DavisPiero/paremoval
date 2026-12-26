// The monsters. They walk a grid made from the same boxes you bump into, see along rays that
// walls and doors block, and hear how loudly you move. What makes each one different is a
// flag in shared/constants/goods.js: statue, shy, ghost, blind (see 0), reaches.
//
// They only know what they saw or heard. Out of sight, a monster goes to where it last saw
// you (m.last), looks round there (search), then wanders. director.js sets the mood.
import { HUNT, JOB, TICK_DT } from '../constants/game.js';
import { MONSTERS } from '../constants/goods.js';
import { clearLine } from './interact.js';
import { eyeOf, gazeOf } from './math.js';
import { pushLeaves } from './doors.js';
import { PIN } from '../constants/weapons.js';
import { watched } from './weapons.js';

const G = 0.3;             // walking grid (m)
const THINK = 0.3;         // s between new routes
const NOTICE = 0.7;        // s it stands and screams before a chase: your head start
const BARING = 1.6;       // s the Matron's first one lasts: the bandages have to come off

export class WalkGrid {
  constructor(level) {
    const rooms = level.rooms;
    this.x0 = Math.min(...rooms.map((r) => r.x)); this.z0 = Math.min(...rooms.map((r) => r.z));
    this.w = Math.ceil((Math.max(...rooms.map((r) => r.x + r.w)) - this.x0) / G); this.d = Math.ceil((Math.max(...rooms.map((r) => r.z + r.d)) - this.z0) / G);
    const g = this.g = new Uint8Array(this.w * this.d).fill(1);
    const paint = (x0, x1, z0, z1, v) => {
      for (let j = Math.max(0, Math.ceil((z0 - this.z0) / G - 0.5)); j <= Math.min(this.d - 1, Math.floor((z1 - this.z0) / G - 0.5)); j++)
        for (let i = Math.max(0, Math.ceil((x0 - this.x0) / G - 0.5)); i <= Math.min(this.w - 1, Math.floor((x1 - this.x0) / G - 0.5)); i++) g[j * this.w + i] = v;
    };
    for (const r of rooms) paint(r.x, r.x + r.w, r.z, r.z + r.d, 0);
    for (const b of level.boxes) {
      const lo = b.pos[1] - b.size[1] / 2, hi = b.pos[1] + b.size[1] / 2;
      if (hi < 0.35 || lo > 1.7) continue;
      paint(b.pos[0] - b.size[0] / 2 - 0.36, b.pos[0] + b.size[0] / 2 + 0.36, b.pos[2] - b.size[2] / 2 - 0.36, b.pos[2] + b.size[2] / 2 + 0.36, 1);
    }
    // The entrance and the elevator. Nothing follows you in.
    this.safe = rooms.filter((r) => r.type === 'entrance' || r.type === 'lift');
    for (const e of this.safe) paint(e.x, e.x + e.w, e.z, e.z + e.d, 1);
  }
  inSafe(x, z) { return this.safe.some((e) => x > e.x && x < e.x + e.w && z > e.z && z < e.z + e.d); }
  cell(x, z) { return Math.min(this.d - 1, Math.max(0, Math.floor((z - this.z0) / G))) * this.w + Math.min(this.w - 1, Math.max(0, Math.floor((x - this.x0) / G))); }
  at(c) { return [this.x0 + ((c % this.w) + 0.5) * G, this.z0 + (Math.floor(c / this.w) + 0.5) * G]; }
  // The nearest open cell, within about 1.5 m. -1 if none.
  near(x, z) {
    const c = this.cell(x, z), ci = c % this.w, cj = Math.floor(c / this.w);
    for (let r = 0; r < 6; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r || ci + i < 0 || ci + i >= this.w || cj + j < 0 || cj + j >= this.d) continue;
      const n = (cj + j) * this.w + ci + i;
      if (!this.g[n]) return n;
    }
    return -1;
  }
  // Steps to every cell from one of them.
  field(from, out = new Int32Array(this.g.length)) {
    out.fill(-1);
    if (from < 0) return out;
    const queue = this.queue ||= new Int32Array(this.g.length);
    let head = 0, tail = 0;
    queue[tail++] = from; out[from] = 0;
    while (head < tail) {
      const c = queue[head++], i = c % this.w;
      for (const n of [i > 0 ? c - 1 : -1, i < this.w - 1 ? c + 1 : -1, c - this.w, c + this.w]) {
        if (n < 0 || n >= this.g.length || this.g[n] || out[n] >= 0) continue;
        out[n] = out[c] + 1; queue[tail++] = n;
      }
    }
    return out;
  }
  open(ax, az, bx, bz) { // straight walk with nothing in the way
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / (G * 0.5));
    for (let i = 1; i <= n; i++) if (this.g[this.cell(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n)]) return false;
    return true;
  }
}

export class Monster {
  constructor(id, kind, x, z, rng) {
    Object.assign(this, { id, kind, x, y: 0, z, yaw: rng() * 6.28, state: 'roam', time: 0, target: null, lost: 0, think: 0, goal: null, field: null, rest: 1, last: null, sees: false, sawAt: 0, locker: -1, plan: null });
    this.is = MONSTERS[kind];
    this.most = this.strength = this.is.strength;
    this.rng = rng;
    this.speed = 0; this.zapped = 0; this.stuck = 0; this.lit = 0;
    this.body = { pos: { x, y: 0, z }, vel: { x: 0, y: 0, z: 0 } }; // what pushes doors
  }
  be(state) { this.state = state; this.time = 0; }
}

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const wrap = (a) => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };

// How far away a player can be heard (m).
export function noiseOf(p) {
  if (p.hide >= 0 || p.out > 0 || p.masked) return 0;
  if (p.dig) return 9;
  const speed = Math.hypot(p.vel.x, p.vel.z);
  let n = p.noise || 0;
  if (p.sinceLanded < 0.1 && p.landedSpeed > 5) n = Math.max(n, 5 + p.landedSpeed * 0.5);
  if (p.push && speed > 1) n = Math.max(n, 7); // a wheel squeaks
  if (p.mode === 'slide') n = Math.max(n, 11); else if (!p.crouched && p.grounded && speed > 1) n = Math.max(n, speed > 5 ? 11 : 4.5);
  return n;
}

const inSafe = (grid, o) => grid.inSafe(o.x, o.z);

// Is somebody's lamp on it? (It is always on, except in a locker.)
function torchOn(m, sim, narrow, far) {
  for (const p of sim.players.values()) {
    if (p.hide >= 0 || p.out > 0) continue;
    const eye = eyeOf(p), mid = { x: m.x, y: m.y + m.is.tall * 0.6, z: m.z }, d = Math.hypot(mid.x - eye.x, mid.y - eye.y, mid.z - eye.z);
    if (d > far) continue;
    const g = gazeOf(p);
    if (((mid.x - eye.x) * g.x + (mid.y - eye.y) * g.y + (mid.z - eye.z) * g.z) / d > narrow && clearLine(sim, eye, mid)) return p;
  }
  return null;
}

function canSee(m, p, sim, hunting) {
  if (!m.is.see || p.hide >= 0 || p.out > 0 || p.masked || p.dig) return false;
  const d = flat(m, p.pos), far = m.is.see * (p.crouched ? 0.55 : 1);
  if (d > far) return false;
  const ahead = (-(p.pos.x - m.x) * Math.sin(m.yaw) - (p.pos.z - m.z) * Math.cos(m.yaw)) / (d || 1);
  if (!hunting && ahead < 0.25 && d > 1.6) return false;
  return clearLine(sim, { x: m.x, y: m.y + m.is.tall * 0.85, z: m.z }, eyeOf(p));
}

// Places to look, nearest trouble first: where it lost you, then round about. The Lodger
// also tries the lockers there, whether or not anyone is in them.
function startSearch(m, job, x, z) {
  m.be('search'); m.field = null; m.rest = 0; m.locker = -1;
  m.plan = [{ x, z }];
  if (m.is.reaches) {
    const near = job.sim.level.lockers.map((l, k) => ({ x: l.front[0], z: l.front[2], locker: k, d: Math.hypot(l.pos[0] - x, l.pos[2] - z) })).filter((l) => l.d < 7).sort((a, b) => a.d - b.d);
    if (near.length && m.rng() < 0.75) m.plan.push(near[Math.floor(m.rng() * Math.min(3, near.length))]);
  }
  for (let i = 0; i < 3; i++) { const [a, b] = job.mood.around(x, z, 3, 9); m.plan.push({ x: a, z: b }); }
}
const facing = (m, x, z, rate) => { m.yaw += wrap(Math.atan2(-(x - m.x), -(z - m.z)) - m.yaw) * rate; };

// Somebody nearby wears the mask: it takes them for one of its own and walks behind them, in a
// line. When the mask comes off, it is right there.
function following(m, job) {
  const { sim, grid } = job, was = m.leader !== undefined && m.leader !== null ? sim.players.get(m.leader) : null;
  if (was && !was.masked) {
    const id = m.leader; m.leader = null;
    if (!(was.out > 0) && !inSafe(grid, was.pos) && flat(m, was.pos) < 18) { m.be('notice'); m.bare = true; m.target = id; m.sees = true; m.sawAt = sim.tick; m.goal = null; m.field = null; return false; }
  }
  if (['reach', 'gloat', 'reel', 'flee'].includes(m.state) || m.deaf) { m.leader = null; return false; }
  const near = [...sim.players].filter(([, p]) => p.masked && !(p.out > 0) && !inSafe(grid, p.pos) && flat(m, p.pos) < 15).sort(([, a], [, b]) => flat(m, a.pos) - flat(m, b.pos))[0];
  if (!near) { m.leader = null; return false; }
  const [id, p] = near;
  if (m.leader !== id || m.state !== 'follow') { m.be('follow'); m.leader = id; m.target = null; m.sees = false; m.field = null; job.mood.wake(); }
  // Each one keeps its place behind the one before it.
  const line = job.monsters.filter((o) => o.leader === id && o.state === 'follow'), k = line.indexOf(m), ahead = k > 0 ? line[k - 1] : { x: p.pos.x, z: p.pos.z };
  const d = flat(m, ahead), gap = 1.7, speed = d > gap ? Math.min(m.is.run * 0.9, 1.2 + (d - gap) * 2.4) : 0;
  if (speed) walk(m, job, [ahead.x, ahead.z], speed); else { m.speed = 0; facing(m, p.pos.x, p.pos.z, 0.1); }
  return true;
}
// A plain walk along the grid, for the procession.
function walk(m, job, goal, speed) {
  const { sim, grid } = job, dt = TICK_DT; let [tx, tz] = goal;
  if (!m.is.ghost && !grid.open(m.x, m.z, tx, tz)) {
    if (!m.field || m.think <= dt) m.field = grid.field(grid.near(tx, tz), m.field || undefined);
    let c = grid.near(m.x, m.z); if (c < 0 || m.field[c] < 0) { m.speed = 0; return; }
    [tx, tz] = grid.at(c);
    for (let i = 0; i < 10; i++) { const next = [c - 1, c + 1, c - grid.w, c + grid.w].find((n) => m.field[n] >= 0 && m.field[n] < m.field[c]); if (next === undefined) break; c = next; const [nx, nz] = grid.at(c); if (i > 1 && !grid.open(m.x, m.z, nx, nz)) break; tx = nx; tz = nz; }
  }
  m.speed += (speed - m.speed) * Math.min(1, dt * 7);
  const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz); if (d < 0.02) return;
  m.yaw += wrap(Math.atan2(-dx, -dz) - m.yaw) * Math.min(1, dt * 11);
  const fx = m.x, fz = m.z, step = Math.min(d, m.speed * dt); m.x += (dx / d) * step; m.z += (dz / d) * step;
  if (inSafe(grid, m)) { m.x = fx; m.z = fz; return; }
  if (m.is.ghost) return;
  const b = m.body; b.pos.x = m.x; b.pos.z = m.z; b.vel.x = (dx / d) * m.speed; b.vel.z = (dz / d) * m.speed; pushLeaves(sim.leaves, b, fx, fz, () => {});
}

// One step for one monster. job: { sim, grid, rng, mood, hit(id, damage, monster), eject(id) }
export function stepMonster(m, job) {
  const { sim, grid, mood } = job, dt = TICK_DT, is = m.is, calm = mood.calm > 0;
  m.time += dt;
  m.zapped = Math.max(0, m.zapped - dt);
  if (m.state === 'trapped') return; // on its way into the can (job.js)
  m.deaf = Math.max(0, (m.deaf || 0) - dt);
  if (m.shoveX || m.shoveZ) { // knocked back, as far as there is floor
    const sx = m.x + m.shoveX * dt, sz = m.z + m.shoveZ * dt, fade = Math.exp(-6 * dt);
    if (!inSafe(grid, { x: sx, z: sz }) && !grid.g[grid.cell(sx, sz)]) { m.x = sx; m.z = sz; } else m.shoveX = m.shoveZ = 0;
    m.shoveX *= fade; m.shoveZ *= fade; if (Math.hypot(m.shoveX, m.shoveZ) < 0.1) m.shoveX = m.shoveZ = 0;
  }
  if (m.state === 'dazed' && m.pin) { // nailed: for as long as somebody looks at it
    m.pin = watched(m, sim) ? PIN.grace : m.pin - dt;
    if (m.pin > 0) return;
    m.pin = 0; job.leave('nail', m.x, 0.02, m.z); job.say('Somebody looked away.');
    const [id] = [...sim.players].sort(([, a], [, b]) => flat(m, a.pos) - flat(m, b.pos))[0] || [null];
    m.be('notice'); m.bare = true; m.target = id; m.sees = true; m.sawAt = sim.tick; return;
  }
  if (m.state === 'dazed') {
    if (m.time > (m.snared ? JOB.snareTime : JOB.dazeTime)) { m.strength = m.most * 0.5; m.snared = false; m.be('roam'); }
    return;
  }
  if (m.zapped && calm) mood.wake();
  if (!m.zapped) m.strength = Math.min(m.most, m.strength + 3 * dt);

  // Its weakness.
  let held = false;
  m.think -= dt;
  const thinking = m.think <= 0;
  if (thinking) m.think = THINK * (0.8 + m.rng() * 0.4);
  if (is.statue || is.shy) {
    if ((m.look = (m.look || 0) - dt) <= 0) { m.look = 0.08; m.lit = torchOn(m, sim, is.statue ? 0.86 : 0.93, is.statue ? 20 : 11) ? 1 : 0; }
    held = is.statue && m.bare && m.lit > 0 && !calm; // light only stops her once the bandages are off: nobody misses that
    if (is.shy && m.lit && m.state !== 'flee') { m.be('flee'); m.goal = null; m.think = 0; }
  }

  if (following(m, job)) return;

  // Who has it noticed?
  if (calm) {
    if (m.state !== 'flee' && m.state !== 'stalk') for (const p of sim.players.values()) if (!inSafe(grid, p.pos) && !(p.out > 0) && flat(m, p.pos) < HUNT.keepAway && !m.keep) { m.be('flee'); m.goal = null; m.keep = 2; }
    m.keep = Math.max(0, (m.keep || 0) - dt);
  } else if (thinking && !['gloat', 'flee', 'reach', 'reel'].includes(m.state)) {
    let best = null, near = Infinity;
    m.sees = false;
    for (const [id, p] of sim.players) {
      if (inSafe(grid, p.pos)) continue;
      const d = flat(m, p.pos), seen = canSee(m, p, sim, m.target === id && m.state === 'hunt');
      const heard = !seen && !m.deaf && d < noiseOf(p) * is.hear;
      if (seen || (heard && is.see === 0)) {
        if (id === m.target) m.sees = true;
        if (d < near) { near = d; best = id; }
      } else if (heard && (m.state === 'roam' || m.state === 'search')) { // a sound gives a place, and not an exact one
        const off = Math.min(2.5, d * 0.25);
        if (m.state === 'search') m.be('roam');
        m.goal = [p.pos.x + (m.rng() - 0.5) * 2 * off, p.pos.z + (m.rng() - 0.5) * 2 * off]; m.field = null; m.rest = 0; m.curious = true;
      }
    }
    if (best !== null) {
      if (m.state !== 'hunt' && m.state !== 'notice') { m.be('notice'); m.target = best; m.sees = true; } else if (m.state === 'hunt' && best !== m.target && near < flat(m, sim.players.get(m.target)?.pos || { x: 1e3, z: 1e3 }) - 3) { m.target = best; m.sees = true; }
      if (m.sees) m.sawAt = sim.tick;
    }
  }

  const prey = m.target !== null ? sim.players.get(m.target) : null;
  if (m.sees && prey) { m.last = [prey.pos.x, prey.pos.z]; m.lost = 0; } else m.lost += dt;
  let goal = null, speed = 0;
  if (m.state === 'notice') {
    if (prey) facing(m, prey.pos.x, prey.pos.z, 0.2);
    if (m.time > (m.kind === 'matron' && !m.bare ? BARING : NOTICE)) { m.bare = true; m.be('hunt'); }
  } else if (m.state === 'gloat' || m.state === 'reel') {
    if (m.time > (m.state === 'reel' ? m.reelFor || HUNT.reel : 2.2)) { m.lost = 0; if (prey && !(prey.out > 0) && prey.hide < 0 && !inSafe(grid, prey.pos)) m.be('hunt'); else { m.be('roam'); m.target = null; m.goal = null; } }
  } else if (m.state === 'flee') {
    speed = is.run * 0.85;
    if (!m.goal) { // the far side of somewhere else
      let far = -1;
      for (let i = 0; i < 6; i++) { const c = job.somewhere(), d = Math.min(...[...sim.players.values()].map((p) => Math.hypot(p.pos.x - c[0], p.pos.z - c[1]))); if (d > far) { far = d; m.goal = c; } }
      m.field = null;
    }
    goal = m.goal;
    if (m.time > 3.5 && !m.lit) { m.be('roam'); m.goal = null; }
  } else if (m.state === 'stalk') { // stands where you can see it, until you look
    goal = m.goal; speed = is.walk * 1.5;
    if (!prey || prey.out > 0 || inSafe(grid, prey.pos) || m.time > 26) { m.be('flee'); m.goal = null; } else {
      if (Math.hypot(goal[0] - m.x, goal[1] - m.z) < 0.7) { speed = 0; m.speed = 0; facing(m, prey.pos.x, prey.pos.z, 0.12); }
      const eye = eyeOf(prey), g = gazeOf(prey), d = Math.max(0.1, flat(m, prey.pos)), to = { x: m.x, y: m.y + is.tall * 0.8, z: m.z };
      const looked = ((m.x - eye.x) * g.x + (m.z - eye.z) * g.z) / d / Math.max(0.05, Math.hypot(g.x, g.z)) > 0.9 && (!thinking || (m.clear = clearLine(sim, eye, to))) && m.clear;
      if (looked) m.seen = (m.seen || 0) + dt;
      if (m.seen > 1.1 || d < 6) { m.be('flee'); m.goal = null; }
    }
  } else if (m.state === 'hunt') {
    if (!prey || prey.out > 0 || prey.dig || inSafe(grid, prey.pos)) { m.sees = false; startSearch(m, job, ...(m.last || [m.x, m.z])); m.target = null; } else if (prey.hide >= 0) {
      const l = sim.level.lockers[prey.hide];
      // Saw you climb in: it comes to the door. Only the Lodger can do anything about it.
      if (m.sawAt >= (prey.hidAt ?? 0) - 25) {
        goal = [l.front[0], l.front[2]]; speed = is.run; m.locker = prey.hide;
        if (Math.hypot(goal[0] - m.x, goal[1] - m.z) < 0.75 || m.lost > 9) { m.be(is.reaches && m.lost < 9 ? 'reach' : 'lurk'); m.took = false; m.wait = 3.5 + m.rng() * 3; return; }
      } else { m.sees = false; startSearch(m, job, ...m.last); m.target = null; }
    } else if (m.sees || m.lost < HUNT.knows) {
      speed = is.run; goal = [prey.pos.x, prey.pos.z];
    } else { // out of sight: to where you were
      speed = is.run; goal = m.last;
      if (Math.hypot(goal[0] - m.x, goal[1] - m.z) < 0.9 || m.lost > 7 || m.stuck > 5) { startSearch(m, job, ...m.last); m.stuck = 0; m.target = null; }
    }
    if (m.state === 'hunt' && prey && prey.hide < 0) {
      const d = flat(m, prey.pos);
      if (d < 1.15 && Math.abs(prey.pos.y - m.y) < 1.25 && !held && (is.ghost || clearLine(sim, { x: m.x, y: m.y + 0.8, z: m.z }, { x: prey.pos.x, y: prey.pos.y + 0.6, z: prey.pos.z }))) { job.hit(m.target, is.hit, m); m.be('gloat'); return; }
      // Can't get at you: you are up on something. It waits below, then loses interest.
      m.stuck = d < 2.2 && prey.pos.y - m.y > 1.25 && !is.ghost ? m.stuck + dt : Math.max(0, m.stuck - dt);
      if (m.stuck > 5) { m.stuck = 0; m.be('roam'); m.goal = mood.pick(); m.field = null; m.target = null; m.sees = false; }
    }
  } else if (m.state === 'reach') { // the door creaks, then a long arm comes in
    const l = sim.level.lockers[m.locker], who = [...sim.players].find(([, p]) => p.hide === m.locker);
    facing(m, l.pos[0], l.pos[2], 0.25); m.speed = 0;
    if (m.time > HUNT.reach && !m.took) {
      m.took = true; m.target = who ? who[0] : null;
      if (who) { job.eject(who[0]); job.hit(who[0], is.hit, m); m.be('gloat'); } else { m.be('search'); m.rest = 0.6; }
    }
    return;
  } else if (m.state === 'lurk') { // it knows, and it can't get in
    const l = sim.level.lockers[m.locker];
    facing(m, l.pos[0], l.pos[2], 0.15);
    m.sees = false; m.speed = 0;
    if (m.time > m.wait) { m.be('roam'); m.target = null; m.rest = 0; m.field = null; m.goal = mood.around(m.x, m.z, 14, 30); }
    return;
  } else if (m.state === 'search') {
    const at = m.plan?.[0];
    if (!at || m.time > HUNT.searchTime) { m.be('roam'); m.goal = null; m.rest = 0.5; } else if (m.rest > 0) { m.rest -= dt; m.yaw += Math.sin(m.time * 2.2) * 1.6 * dt; } else {
      goal = [at.x, at.z]; speed = is.walk * 1.7;
      if (Math.hypot(at.x - m.x, at.z - m.z) < 0.75 || (m.at === at && m.stuckAt > 6)) {
        m.plan.shift(); m.field = null; m.rest = 0.7 + m.rng() * 0.9;
        if (at.locker !== undefined) { m.locker = at.locker; m.took = false; m.be('reach'); return; }
      }
      m.stuckAt = m.at === at ? m.stuckAt + dt : 0; m.at = at;
    }
  } else { // roam
    if (m.rest > 0) m.rest -= dt;
    else {
      if (!m.goal) { job.asking = m; m.goal = mood.pick(); job.asking = null; m.field = null; m.curious = false; }
      goal = m.goal; speed = is.walk * (m.curious ? 1.8 : 1);
      if (Math.hypot(goal[0] - m.x, goal[1] - m.z) < 0.9 || m.time > 25) {
        if (m.curious) startSearch(m, job, m.x, m.z);
        m.curious = false; m.goal = null; m.time = 0; m.rest = 1 + m.rng() * 2.5;
      }
    }
  }
  if (held) speed = 0;
  if (m.zapped) speed *= is.heavy ? 0.65 : 0.45;
  m.speed += (speed - m.speed) * Math.min(1, dt * (is.heavy ? 1.6 : 7));
  if (held) m.speed = 0;
  if (!goal || m.speed < 0.02) return;

  // Where to put the next foot.
  let tx = goal[0], tz = goal[1];
  if (is.ghost) {
    const up = m.state === 'hunt' && prey && m.sees ? prey.pos.y : 0;
    m.y += Math.max(-1.5 * dt, Math.min(1.5 * dt, up - m.y));
  } else {
    if (thinking || !m.field) m.field = grid.field(grid.near(goal[0], goal[1]), m.field || undefined);
    let c = grid.near(m.x, m.z);
    if (c < 0 || m.field[c] < 0) { m.goal = null; m.plan?.shift(); if (m.state === 'hunt') m.stuck += dt; return; }
    if (!grid.open(m.x, m.z, tx, tz)) {
      [tx, tz] = grid.at(c);
      for (let i = 0; i < 14; i++) {
        let next = -1;
        for (const n of [c - 1, c + 1, c - grid.w, c + grid.w]) if (m.field[n] >= 0 && m.field[n] < m.field[c]) { next = n; if (m.rng() < 0.5) break; }
        if (next < 0) break;
        c = next;
        const [nx, nz] = grid.at(c);
        if (i > 1 && !grid.open(m.x, m.z, nx, nz)) break;
        tx = nx; tz = nz;
      }
    }
  }
  const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz);
  if (d < 0.02) return;
  m.yaw += wrap(Math.atan2(-dx, -dz) - m.yaw) * Math.min(1, dt * (is.heavy ? 5 : 11));
  const step = Math.min(d, m.speed * dt), fx = m.x, fz = m.z;
  m.x += (dx / d) * step; m.z += (dz / d) * step;
  if (is.ghost) { if (inSafe(grid, m)) { m.x = fx; m.z = fz; } return; }
  const b = m.body;
  b.pos.x = m.x; b.pos.y = 0; b.pos.z = m.z; b.vel.x = (dx / d) * m.speed; b.vel.z = (dz / d) * m.speed;
  pushLeaves(sim.leaves, b, fx, fz, () => {}); // doors never stop it, only slow the reveal
}

// Down it goes. snared: by a trap it walked into, which holds longer but is not a real stun:
// the trap that did it is spent.
export function stun(m, snared = false) { m.be('dazed'); m.pin = 0; m.snared = snared; m.speed = 0; m.target = null; m.sees = false; m.y = 0; }
