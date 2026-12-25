// The monsters. They walk a grid made from the same boxes you bump into, see along rays that
// walls and doors block, and hear how loudly you move. What makes each one different is a
// flag in shared/constants/goods.js: statue, shy, ghost, blind (see 0), searches.
import { JOB, TICK_DT } from '../constants/game.js';
import { MONSTERS } from '../constants/goods.js';
import { clearLine, eyeOf, gazeOf } from './interact.js';
import { pushLeaves } from './doors.js';

const G = 0.3;             // walking grid (m)
const THINK = 0.3;         // s between new routes
const FORGET = 3.5;        // s it keeps chasing after losing you
const NOTICE = 0.7;        // s it stands and screams before a chase: your head start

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
    // The entrance is where the van is. Nothing follows you in.
    const e = rooms[0];
    paint(e.x, e.x + e.w, e.z, e.z + e.d, 1);
    this.safe = e;
  }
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
    Object.assign(this, { id, kind, x, y: 0, z, yaw: rng() * 6.28, state: 'roam', time: 0, target: null, lost: 0, think: 0, goal: null, field: null, rest: 1 });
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
  if (p.hide >= 0 || p.out > 0) return 0;
  const speed = Math.hypot(p.vel.x, p.vel.z);
  let n = p.zapping ? 13 : 0;
  if (p.sinceLanded < 0.1 && p.landedSpeed > 5) n = Math.max(n, 5 + p.landedSpeed * 0.5);
  if (p.mode === 'slide') n = Math.max(n, 11); else if (!p.crouched && p.grounded && speed > 1) n = Math.max(n, speed > 5 ? 11 : 4.5);
  return n;
}

const inSafe = (grid, o) => { const e = grid.safe; return o.x > e.x && o.x < e.x + e.w && o.z > e.z && o.z < e.z + e.d; };

// Is somebody's torch on it?
function torchOn(m, sim, narrow, far) {
  for (const p of sim.players.values()) {
    if (!p.light || p.hide >= 0 || p.out > 0) continue;
    const eye = eyeOf(p), mid = { x: m.x, y: m.y + m.is.tall * 0.6, z: m.z }, d = Math.hypot(mid.x - eye.x, mid.y - eye.y, mid.z - eye.z);
    if (d > far) continue;
    const g = gazeOf(p);
    if (((mid.x - eye.x) * g.x + (mid.y - eye.y) * g.y + (mid.z - eye.z) * g.z) / d > narrow && clearLine(sim, eye, mid)) return p;
  }
  return null;
}

function canSee(m, p, sim, hunting) {
  if (!m.is.see || p.hide >= 0 || p.out > 0) return false;
  const d = flat(m, p.pos), far = m.is.see * (p.light ? 1 : 0.7) * (p.crouched ? 0.55 : 1);
  if (d > far) return false;
  if (m.is.ghost) return true; // walls are nothing to it
  const ahead = (-(p.pos.x - m.x) * Math.sin(m.yaw) - (p.pos.z - m.z) * Math.cos(m.yaw)) / (d || 1);
  if (!hunting && ahead < 0.25 && d > 1.6) return false;
  return clearLine(sim, { x: m.x, y: m.y + m.is.tall * 0.85, z: m.z }, eyeOf(p));
}

// One step for one monster. job: { sim, grid, rng, hit(id, damage, monster), eject(id) }
export function stepMonster(m, job) {
  const { sim, grid } = job, dt = TICK_DT, is = m.is;
  m.time += dt;
  m.zapped = Math.max(0, m.zapped - dt);
  if (m.state === 'dazed') {
    if (m.time > JOB.dazeTime) { m.strength = m.most * 0.5; m.be('roam'); }
    return;
  }
  if (!m.zapped) m.strength = Math.min(m.most, m.strength + 3 * dt);

  // Its weakness.
  let held = false;
  m.think -= dt;
  const thinking = m.think <= 0;
  if (thinking) m.think = THINK * (0.8 + m.rng() * 0.4);
  if (is.statue || is.shy) {
    if ((m.look = (m.look || 0) - dt) <= 0) { m.look = 0.08; m.lit = torchOn(m, sim, is.statue ? 0.86 : 0.93, is.statue ? 20 : 11) ? 1 : 0; }
    held = is.statue && m.lit > 0;
    if (is.shy && m.lit && m.state !== 'flee') { m.be('flee'); m.goal = null; m.think = 0; }
  }

  // Who has it noticed?
  if (thinking && m.state !== 'gloat' && m.state !== 'flee') {
    let best = null, near = Infinity;
    for (const [id, p] of sim.players) {
      if (inSafe(grid, p.pos)) continue;
      const d = flat(m, p.pos), seen = canSee(m, p, sim, m.target === id);
      const heard = !seen && d < noiseOf(p) * is.hear;
      if (seen || (heard && is.see === 0)) { if (d < near) { near = d; best = id; } } else if (heard && m.state === 'roam') { m.goal = [p.pos.x, p.pos.z]; m.field = null; m.rest = 0; m.curious = true; }
    }
    if (best !== null) {
      if (m.state === 'roam') { m.be('notice'); m.target = best; } else if (m.state === 'hunt' && (best === m.target || near < flat(m, sim.players.get(m.target)?.pos || { x: 1e3, z: 1e3 }) - 3)) m.target = best;
      m.lost = 0; m.sawAt = sim.tick;
    }
  }

  const prey = m.target !== null ? sim.players.get(m.target) : null;
  let goal = null, speed = 0;
  if (m.state === 'notice') {
    if (prey) m.yaw += wrap(Math.atan2(-(prey.pos.x - m.x), -(prey.pos.z - m.z)) - m.yaw) * 0.2;
    if (m.time > NOTICE) m.be('hunt');
  } else if (m.state === 'gloat') {
    if (m.time > 2.2) m.be(prey && !prey.out ? 'hunt' : 'roam');
  } else if (m.state === 'flee') {
    speed = is.run * 0.85;
    if (!m.goal) { // the far side of somewhere else
      let far = -1;
      for (let i = 0; i < 6; i++) { const c = job.somewhere(), d = Math.min(...[...sim.players.values()].map((p) => Math.hypot(p.pos.x - c[0], p.pos.z - c[1]))); if (d > far) { far = d; m.goal = c; } }
      m.field = null;
    }
    goal = m.goal;
    if (m.time > 3.5 && !m.lit) { m.be('roam'); m.goal = null; }
  } else if (m.state === 'hunt') {
    m.lost += dt;
    const gone = !prey || prey.out > 0 || inSafe(grid, prey.pos);
    if (prey && prey.hide >= 0) {
      // Saw you climb in: hauls you out. Otherwise it gives up, or goes looking.
      if (m.sawAt >= (prey.hidAt ?? 0) - 25) { goal = [prey.pos.x, prey.pos.z]; speed = is.run; if (flat(m, prey.pos) < 1.4) { job.eject(m.target); job.hit(m.target, is.hit, m); m.be('gloat'); return; } } else { m.be('roam'); m.goal = is.searches ? [prey.pos.x + (m.rng() - 0.5) * 4, prey.pos.z + (m.rng() - 0.5) * 4] : null; m.field = null; m.target = null; }
    } else if (gone || m.lost > FORGET || m.stuck > 5) {
      m.goal = prey && !gone ? [prey.pos.x, prey.pos.z] : null; m.field = null; m.stuck = 0;
      m.target = null; m.be('roam'); m.rest = 0;
    } else {
      speed = is.run; goal = [prey.pos.x, prey.pos.z];
      const d = flat(m, prey.pos);
      if (d < 1.15 && Math.abs(prey.pos.y - m.y) < 1.25 && !held && (is.ghost || clearLine(sim, { x: m.x, y: m.y + 0.8, z: m.z }, { x: prey.pos.x, y: prey.pos.y + 0.6, z: prey.pos.z }))) { job.hit(m.target, is.hit, m); m.be('gloat'); return; }
      // Can't get at you: you are up on something. It waits below, then loses interest.
      m.stuck = d < 2.2 && prey.pos.y - m.y > 1.25 && !is.ghost ? m.stuck + dt : Math.max(0, m.stuck - dt);
    }
  } else { // roam
    if (m.rest > 0) m.rest -= dt;
    else {
      if (!m.goal) { m.goal = job.somewhere(); m.field = null; m.curious = false; }
      goal = m.goal; speed = is.walk * (m.curious ? 1.8 : 1);
      if (Math.hypot(goal[0] - m.x, goal[1] - m.z) < 0.9 || m.time > 25) { m.goal = null; m.time = 0; m.rest = 1 + m.rng() * 2.5; }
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
    const up = m.state === 'hunt' && prey ? prey.pos.y : 0;
    m.y += Math.max(-1.5 * dt, Math.min(1.5 * dt, up - m.y));
  } else {
    if (thinking || !m.field) m.field = grid.field(grid.near(goal[0], goal[1]), m.field || undefined);
    let c = grid.near(m.x, m.z);
    if (c < 0 || m.field[c] < 0) { m.goal = null; if (m.state === 'hunt') m.stuck += dt; return; }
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

// A player's zapper: wears down the first monster in the beam. Returns true if it bites.
export function zap(p, monsters, sim) {
  const eye = eyeOf(p), g = gazeOf(p);
  let best = null, near = JOB.zapRange;
  for (const m of monsters) {
    if (m.state === 'dazed') continue;
    // The nearest point on its body to where you aim.
    const d = Math.max(0.1, Math.hypot(m.x - eye.x, m.z - eye.z)), aimY = eye.y + (g.y / Math.max(0.05, Math.hypot(g.x, g.z))) * d;
    const to = { x: m.x, y: Math.max(m.y + 0.15, Math.min(m.y + m.is.tall, aimY)), z: m.z };
    const x = to.x - eye.x, y = to.y - eye.y, z = to.z - eye.z, far = Math.hypot(x, y, z), along = x * g.x + y * g.y + z * g.z;
    if (far > near || along <= 0 || Math.sqrt(Math.max(0, far * far - along * along)) > 0.75) continue;
    if (!clearLine(sim, eye, to, 0.2)) continue;
    near = far; best = m;
  }
  if (!best) return false;
  best.strength -= JOB.zapPower * TICK_DT;
  best.zapped = 0.25;
  if (best.strength <= 0) { best.strength = 0; best.be('dazed'); best.speed = 0; best.target = null; best.y = 0; }
  return true;
}
