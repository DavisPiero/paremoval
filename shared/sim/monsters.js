// The monsters. They walk a grid made from the same boxes you bump into, see along rays that
// walls and doors block, and hear how loudly you move. What makes each one different is a
// flag in shared/constants/goods.js: wounds, shy, reaches, loud (its siren calls the
// others), still (moves unseen), airs (travels between televisions), charges, stared (comes
// when it is looked at), smells (blood: how hurt you are), airs: 'lockers' (springs out of those
// instead), tracks (follows footprints), greedy (faster, the fuller the cart). see: 0 is blind.
//
// One player is only ever hunted by one of them. Another that finds you waits its turn (prowl):
// it keeps its distance and gets in front of you. If you have not seen it, it may follow (creep).
//
// They only know what they saw or heard. Out of sight, a monster goes to where it last saw
// you (m.last), looks round there (search), then wanders. director.js sets the mood.
//
// Not everything that sees you comes for you. stalk is all of that, by m.game: watch (stands far
// off until you have seen it), cross (passes an opening), test (comes closer, stares, and then
// makes up its mind). How clever they are depends on the danger: WITS in constants/horror.js.
import { HUNT, JOB, TICK_DT } from '../constants/game.js';
import { MONSTERS } from '../constants/goods.js';
import { HORROR, TOUGH, WATCH } from '../constants/horror.js';
import { clearLine } from './interact.js';
import { eyeOf, gazeOf } from './math.js';
import { pushLeaves } from './doors.js';
import { FOAM, PIN } from '../constants/weapons.js';
import { watched } from './weapons.js';
import { haunt, vanish } from './toy.js';
import { inView } from './scares.js';

const G = 0.3;             // walking grid (m)
const THINK = 0.3;         // s between new routes
// s it stands and screams before a chase: your head start. first: the bandages or the veil come off.
const NOTICE = { usual: 0.75, dweller: 1.1, wendigo: 1.2, foghorn: 1.7, mascot: 0.5, exhibit: 0.9, yeti: 1.1, stowaway: 0.6, landlord: 1.2 }, BARING = { matron: 1.6, nun: 1.6 };
const TUNE = 2.6, EMERGE = 2.1; // s a television hisses before she comes, and s she takes to climb out
const SPRING = 0.55; // the clown is quicker
const BUSY = ['notice', 'hunt', 'windup', 'charge', 'reach', 'gloat', 'creep', 'tune', 'emerge', 'boo', 'scare', 'taunt']; // after somebody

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
    this.hills = level.hills || [];
    for (const h of this.hills) { // up the slope, never over the sides
      const long = Math.abs(h.top[0] - h.foot[0]) > Math.abs(h.top[1] - h.foot[1]), w = 0.36, up = long ? h.top[0] > h.foot[0] : h.top[1] > h.foot[1];
      if (long) { paint(h.x0, h.x1, h.z0 - w, h.z0 + w, 1); paint(h.x0, h.x1, h.z1 - w, h.z1 + w, 1); paint(up ? h.x1 - w : h.x0 - w, up ? h.x1 + w : h.x0 + w, h.z0, h.z1, 1); }
      else { paint(h.x0 - w, h.x0 + w, h.z0, h.z1, 1); paint(h.x1 - w, h.x1 + w, h.z0, h.z1, 1); paint(h.x0, h.x1, up ? h.z1 - w : h.z0 - w, up ? h.z1 + w : h.z0 + w, 1); }
    }
    for (const r of level.noGo || []) paint(r.x0 - 0.36, r.x1 + 0.36, r.z0 - 0.36, r.z1 + 0.36, 1);
    for (const b of level.boxes) {
      const lo = b.pos[1] - b.size[1] / 2, hi = b.pos[1] + b.size[1] / 2;
      if (hi < 0.35 || lo > 1.7 || this.hills.some((h) => b.pos[0] > h.x0 && b.pos[0] < h.x1 && b.pos[2] > h.z0 && b.pos[2] < h.z1)) continue;
      paint(b.pos[0] - b.size[0] / 2 - 0.36, b.pos[0] + b.size[0] / 2 + 0.36, b.pos[2] - b.size[2] / 2 - 0.36, b.pos[2] + b.size[2] / 2 + 0.36, 1);
    }
    // The entrance, the elevator and the locked room. Nothing follows you in.
    this.safe = rooms.filter((r) => ['entrance', 'lift', 'secret'].includes(r.type));
    for (const e of this.safe) paint(e.x, e.x + e.w, e.z, e.z + e.d, 1);
    this.keepLargest();
    // Rooms you can only crawl into: it waits outside the nearest hole.
    this.dens = rooms.filter((r) => r.den).map((r) => ({ r, out: level.doors.filter((d) => d.a === r.id || d.b === r.id).map((d) => { const s = d.axis === 'x' ? Math.sign(d.pos[0] - r.x - r.w / 2) : Math.sign(d.pos[2] - r.z - r.d / 2); return d.axis === 'x' ? [d.pos[0] + s * 0.9, d.pos[2]] : [d.pos[0], d.pos[2] + s * 0.9]; }) }));
  }
  // Only floor they can really get to counts, so nobody plans a way into a pocket or a den.
  keepLargest() {
    const mark = new Int32Array(this.g.length); let best = 0, most = 0, n = 0;
    for (let c = 0; c < this.g.length; c++) {
      if (this.g[c] || mark[c]) continue;
      const stack = [c]; mark[c] = ++n; let size = 0;
      while (stack.length) { const k = stack.pop(), i = k % this.w; size++; for (const [o, ok] of [[k - 1, i > 0], [k + 1, i < this.w - 1], [k - this.w, true], [k + this.w, true]]) if (ok && o >= 0 && o < this.g.length && !this.g[o] && !mark[o]) { mark[o] = n; stack.push(o); } }
      if (size > most) { most = size; best = n; }
    }
    for (let c = 0; c < this.g.length; c++) if (!this.g[c] && mark[c] !== best) this.g[c] = 1;
  }
  outside(goal) {
    const d = this.dens.find(({ r }) => goal[0] > r.x && goal[0] < r.x + r.w && goal[1] > r.z && goal[1] < r.z + r.d); if (!d) return goal;
    return d.out.reduce((a, b) => (Math.hypot(a[0] - goal[0], a[1] - goal[1]) < Math.hypot(b[0] - goal[0], b[1] - goal[1]) ? a : b));
  }
  // How high the ground is: only hills are not flat.
  rise(x, z) {
    for (const h of this.hills) if (x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1) { const dx = h.top[0] - h.foot[0], dz = h.top[1] - h.foot[1]; return Math.max(0, Math.min(1, ((x - h.foot[0]) * dx + (z - h.foot[1]) * dz) / (dx * dx + dz * dz))) * h.rise; }
    return 0;
  }
  // Something soft stands here for a while (foam.js). They can go through it, but walk up to FOAM.round steps further not to.
  block(id, { x0, x1, z0, z1 }) {
    this.soft ||= new Uint8Array(this.g.length); const cells = [];
    for (let c = 0; c < this.g.length; c++) { const [x, z] = this.at(c); if (x > x0 && x < x1 && z > z0 && z < z1) { this.soft[c]++; cells.push(c); } }
    (this.blocks ||= new Map()).set(id, cells);
  }
  unblock(id) { for (const c of this.blocks?.get(id) || []) this.soft[c]--; if (this.blocks?.delete(id) && !this.blocks.size) this.soft = null; }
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
    if (this.soft) return this.fieldRound(from, out);
    const queue = this.queue ||= new Int32Array(this.g.length);
    let head = 0, tail = 0;
    const { g, w } = this, all = g.length, try_ = (n, far) => { if (n >= 0 && n < all && !g[n] && out[n] < 0) { out[n] = far; queue[tail++] = n; } };
    queue[tail++] = from; out[from] = 0;
    while (head < tail) {
      const c = queue[head++], i = c % w, far = out[c] + 1;
      if (i > 0) try_(c - 1, far); if (i < w - 1) try_(c + 1, far); try_(c - w, far); try_(c + w, far);
    }
    return out;
  }
  // The same with soft cells in the way: they come FOAM.round steps later. Two queues, each in order already.
  fieldRound(from, out) {
    const { g, w, soft } = this, all = g.length, now = [from], late = []; out[from] = 0; let a = 0, b = 0;
    while (a < now.length || b < late.length) {
      const slow = b < late.length && (a >= now.length || out[late[b]] <= out[now[a]]), c = slow ? late[b++] : now[a++], i = c % w;
      for (const n of [i > 0 ? c - 1 : -1, i < w - 1 ? c + 1 : -1, c - w, c + w]) if (n >= 0 && n < all && !g[n] && out[n] < 0) { if (soft[n] && !soft[c]) { out[n] = out[c] + FOAM.round; late.push(n); } else { out[n] = out[c] + 1; (slow ? late : now).push(n); } }
    }
    return out;
  }
  open(ax, az, bx, bz) { // straight walk with nothing in the way
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / (G * 0.5));
    for (let i = 1; i <= n; i++) { const c = this.cell(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n); if (this.g[c] || this.soft?.[c]) return false; }
    return true;
  }
}

export class Monster {
  constructor(id, kind, x, z, rng) {
    Object.assign(this, { id, kind, x, y: 0, z, yaw: rng() * 6.28, state: 'roam', time: 0, target: null, lost: 0, think: 0, goal: null, field: null, rest: 1, last: null, sees: false, sawAt: 0, locker: -1, plan: null });
    this.is = MONSTERS[kind];
    this.most = this.strength = this.is.strength * TOUGH.strength;
    this.rng = rng;
    this.speed = 0; this.zapped = 0; this.stuck = 0; this.lit = 0; this.after = 0; this.cool = 0; this.stare = 0; this.lunge = 0; this.way = [0, 0];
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
  if (p.mode === 'slide') n = Math.max(n, p.sled ? 14 : 11); else if (!p.crouched && p.grounded && speed > 1) n = Math.max(n, speed > 5 ? 11 : 4.5);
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
  const see = ((m.bare && m.is.bareSee) || m.is.see) * HORROR.senses;
  if (!see || p.hide >= 0 || p.out > 0 || p.masked || p.dig) return false;
  const d = flat(m, p.pos), far = see * (p.crouched ? 0.55 : 1);
  if (d > far) return false;
  const ahead = (-(p.pos.x - m.x) * Math.sin(m.yaw) - (p.pos.z - m.z) * Math.cos(m.yaw)) / (d || 1);
  if (!hunting && ahead < 0.25 && d > 1.6) return false;
  return clearLine(sim, { x: m.x, y: m.y + m.is.tall * 0.85, z: m.z }, eyeOf(p));
}

// Places to look, nearest trouble first: where it lost you, the way you were running, a locker or two,
// then round about. El Sibone reaches into lockers. The others can only stand outside, and listen.
// escaped: who got away just now. Whoever keeps hiding will find them looking there first.
function startSearch(m, job, x, z, escaped = null) {
  const { grid, mood, sim } = job, { wits } = mood;
  m.be('search'); m.field = null; m.rest = 0; m.locker = -1; m.long = wits.search;
  if (escaped !== null && sim.players.get(escaped)?.hide >= 0) mood.hid.set(escaped, (mood.hid.get(escaped) || 0) + 1);
  m.plan = [{ x, z }];
  const on = grid.near(x + m.way[0] * wits.ahead, z + m.way[1] * wits.ahead);
  if ((m.way[0] || m.way[1]) && on >= 0) { const [a, b] = grid.at(on); m.plan.push({ x: a, z: b }); }
  const wise = Math.max(0, ...mood.hid.values());
  if (m.rng() < Math.min(0.9, (m.is.reaches ? 0.6 : 0) + wits.lockers + wits.learns * wise)) {
    const near = sim.level.lockers.map((l, k) => ({ x: l.front[0], z: l.front[2], locker: k, d: Math.hypot(l.pos[0] - x, l.pos[2] - z) })).filter((l) => l.d < 8 && !grid.inSafe(l.x, l.z)).sort((a, b) => a.d - b.d);
    if (near.length) m.plan.push(near[Math.floor(m.rng() * Math.min(3, near.length))]);
  }
  for (let i = 0; i < wits.places; i++) { const [a, b] = mood.around(x, z, 3, 9); m.plan.push({ x: a, z: b }); }
  // It gives up. Or that is what it sounds like.
  if (escaped !== null && m.rng() < wits.lies) { const [a, b] = mood.around(x, z, 4, 8); m.plan.splice(2 + Math.floor(m.rng() * 2), 9, { x: a, z: b, wait: wits.wait * (0.7 + m.rng() * 0.6) }); m.long += wits.wait; }
}
// Can p see it standing there? near: how close to the middle of the view (cosine).
function looksAt(p, m, sim, near) {
  if (p.hide >= 0 || p.out > 0) return false;
  const eye = eyeOf(p), g = gazeOf(p), dx = m.x - eye.x, dz = m.z - eye.z, d = Math.hypot(dx, dz) || 0.01;
  return d < 26 && (dx * g.x + dz * g.z) / d / Math.max(0.05, Math.hypot(g.x, g.z)) > near && (clearLine(sim, eye, { x: m.x, y: m.y + m.is.tall * 0.8, z: m.z }) || clearLine(sim, eye, { x: m.x, y: m.y + 0.6, z: m.z }));
}
// Who is after this player already, if anybody.
const hunterOf = (job, id, not) => job.monsters.find((o) => o !== not && o.target === id && BUSY.includes(o.state));
// It has seen you, and lets you know. The loud one lets everybody know.
function notice(m, job, id) {
  const p = job.sim.players.get(id);
  m.be('notice'); m.target = id; m.sees = true; m.sawAt = job.sim.tick; m.after = 0; m.feint = job.mood.toy.feint(m); m.goal = null; m.field = null;
  if (m.is.loud) for (const o of job.monsters) if (o !== m && ['roam', 'search'].includes(o.state)) { const [x, z] = job.mood.around(p.pos.x, p.pos.z, 4, 10); o.be('roam'); o.goal = [x, z]; o.field = null; o.rest = 0; o.curious = true; }
}
// It has seen you first, and only wants to look. Running, shooting or coming too close changes its mind.
function tests(m, job, id, p, d) {
  const { is } = m, speed = Math.hypot(p.vel.x, p.vel.z);
  if (is.shy || is.still || is.airs || is.stared || !is.see || m.angry || m.zapped || d < WATCH.blunder || job.horror <= 0) return false;
  if (!job.mood.of(id).easy && (speed > 5 || (m.tested || 0) > job.sim.tick)) return false;
  if (m.rng() > WATCH.test[job.mood.of(id).now] * (p.crouched || speed < 0.6 ? 1.3 : 1)) { m.tested = job.sim.tick + 60 * WATCH.testGap; return false; }
  job.mood.of(id).fright(0.5); m.be('stalk'); m.game = 'test'; m.target = id; m.sees = true; m.sawAt = job.sim.tick; m.goal = null; m.field = null; m.stares = WATCH.stare[0] + m.rng() * (WATCH.stare[1] - WATCH.stare[0]);
  return true;
}
// Out of everybody's sight, by the shortest way.
function slip(m, job) {
  const all = [...job.sim.players.values()]; let best = null, least = 1e9;
  for (let i = 0; i < 40; i++) { const [x, z] = job.mood.around(m.x, m.z, 1.5, 11), d = Math.hypot(x - m.x, z - m.z); if (d < least && !all.some((p) => Math.hypot(p.pos.x - x, p.pos.z - z) < 5 || inView(p, x, z, job.sim, -1))) { least = d; best = [x, z]; } }
  m.game = 'slip'; m.time = 0; m.goal = best || job.mood.pick(); m.field = null;
}
// One step for one that is only looking. Returns [goal, speed], or null when it has moved on to something else.
function stalk(m, job, prey, thinking) {
  const { sim, grid, mood } = job, { is } = m, dt = TICK_DT, calm = mood.calm > 0 || mood.relief > 0;
  if (!prey || prey.out > 0 || inSafe(grid, prey.pos)) { m.be('roam'); m.target = null; m.goal = null; m.game = null; return null; }
  const d = flat(m, prey.pos), people = [...sim.players.values()];
  if (m.zapped || (!calm && d < 2.6)) { m.game = null; notice(m, job, m.target); m.feint = false; return null; }
  if (thinking) { m.clear = looksAt(prey, m, sim, 0.9); m.open = people.some((p) => inView(p, m.x, m.z, sim, 0)); }
  if (m.clear) m.seen = (m.seen || 0) + dt;
  if (m.game === 'cross') {
    if (Math.hypot(m.goal[0] - m.x, m.goal[1] - m.z) < 0.5 || m.time > 5) { if (m.open) slip(m, job); else { vanish(m, job); return null; } }
    return [m.goal, is.walk * 1.9];
  }
  if (m.game === 'slip') {
    if (!m.open && m.time > 0.4) { vanish(m, job); return null; } // you look round the corner, and there is nobody
    if (d < 4.5 || m.time > 9) { if (calm) { m.be('flee'); m.goal = null; } else notice(m, job, m.target); m.game = null; return null; }
    return [m.goal, is.walk * 1.7];
  }
  if (m.game === 'test') {
    const speed = Math.hypot(prey.vel.x, prey.vel.z), lost = m.lost > 2.5;
    // You ran. That was the wrong answer.
    if ((speed > 5.4 && m.time > 0.5 && !mood.of(m.target).easy) || lost) { m.game = null; if (lost) { startSearch(m, job, ...(m.last || [m.x, m.z])); m.target = null; } else { notice(m, job, m.target); m.feint = false; } return null; }
    if (m.time > m.stares) {
      const still = speed < 0.6 || prey.crouched;
      if (m.rng() < WATCH.comes[mood.of(m.target).now] * (still ? 0.6 : 1.3)) { m.game = null; notice(m, job, m.target); return null; }
      slip(m, job); return [m.goal, is.walk * 1.5];
    }
    facing(m, prey.pos.x, prey.pos.z, 0.12);
    return d > 4.6 && Math.sin(m.time * 1.3 + m.id) > -0.2 ? [[prey.pos.x, prey.pos.z], is.walk * 0.55] : [null, 0]; // a few steps, and it stops, and a few more
  }
  // watch
  facing(m, prey.pos.x, prey.pos.z, 0.12); m.speed = 0;
  if (m.seen > 0.25 && !m.open) { vanish(m, job); return null; } // you looked away
  if (d < WATCH.near && !calm) { m.game = null; notice(m, job, m.target); return null; }
  if (m.seen > (m.limit ?? 1) || d < WATCH.near) slip(m, job);
  else if (m.time > WATCH.long) { if (m.open) slip(m, job); else { vanish(m, job); return null; } }
  return [null, 0];
}
// Steps back for the other one.
export function yieldTo(m, other, job) {
  const id = m.target; if (!m.is.airs) { m.be('prowl'); m.goal = null; m.field = null; m.after = 0; }
  notice(other, job, id); other.bare = true;
}
// How badly somebody is bleeding, 0 to 1.
const blood = (p, job) => (p.out > 0 ? 0 : Math.max(0, Math.min(1, 1 - p.health / job.healthMost())));
const facing = (m, x, z, rate) => { m.yaw += wrap(Math.atan2(-(x - m.x), -(z - m.z)) - m.yaw) * rate; };

// Somebody nearby wears the mask: it takes them for one of its own and walks behind them, in a
// line. When the mask comes off, it is right there.
function following(m, job) {
  const { sim, grid } = job, was = m.leader !== undefined && m.leader !== null ? sim.players.get(m.leader) : null;
  if (was && !was.masked) {
    const id = m.leader; m.leader = null;
    if (!(was.out > 0) && !inSafe(grid, was.pos) && flat(m, was.pos) < 18) { m.be('notice'); m.bare = true; m.target = id; m.sees = true; m.sawAt = sim.tick; m.goal = null; m.field = null; return false; }
  }
  if (['reach', 'gloat', 'reel', 'flee', 'windup', 'charge', 'return'].includes(m.state) || m.deaf) { m.leader = null; return false; }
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
  if (!grid.open(m.x, m.z, tx, tz)) {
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
  const b = m.body; b.pos.x = m.x; b.pos.z = m.z; b.vel.x = (dx / d) * m.speed; b.vel.z = (dz / d) * m.speed; pushLeaves(sim.leaves, b, fx, fz, () => {});
}

// The girl. Most of the time she is nowhere but in the sets. True while there is nothing more to do.
function onAir(m, job) {
  const { sim, grid, mood } = job, dt = TICK_DT, boxed = m.is.airs === 'lockers', sets = (m.sets ||= boxed ? sim.level.lockers : (sim.level.screens || []).filter((o) => o.set)), taken = (k) => boxed && [...sim.players.values()].some((p) => p.hide === k);
  if (!sets.length) return false;
  const go = (k) => { m.set = k; const s = sets[k]; m.x = s.pos[0]; m.z = s.pos[2]; m.y = -30; m.yaw = Math.atan2(-s.face[0], -s.face[1]); m.speed = 0; m.target = null; m.sees = false; m.leader = null; };
  const away = (long) => { m.be('aired'); m.wait = long ?? mood.wits.aired[0] + m.rng() * (mood.wits.aired[1] - mood.wits.aired[0]); m.out = 0; };
  if (m.set === undefined) { go(Math.floor(m.rng() * sets.length)); away(); }
  if (m.state === 'aired') {
    m.y = -30;
    if (m.time < m.wait) return true;
    m.time = 0; m.wait = 1.5;
    const near = [];
    for (const [id, p] of sim.players) if (!(p.out > 0) && p.hide < 0 && !p.masked && !inSafe(grid, p.pos) && !hunterOf(job, id, m)) sets.forEach((s, k) => { const d = Math.hypot(s.pos[0] - p.pos.x, s.pos[2] - p.pos.z); if (d > 2 && d < 13 && !taken(k)) near.push([k, id, d]); });
    if (!near.length) return true;
    near.sort((a, b) => a[2] - b[2]); const [k, id] = near[Math.floor(m.rng() * Math.min(3, near.length))];
    go(k); m.target = id; m.be('tune'); return true;
  }
  if (m.state === 'tune') { // only a set hissing, so far
    const p = sim.players.get(m.target), d = p ? flat(m, p.pos) : 99;
    if (m.time < TUNE) return true;
    if (mood.calm > 0 || mood.relief > 0 || mood.of(m.target).easy || !p || p.out > 0 || p.hide >= 0 || d > 14 || inSafe(grid, p.pos) || taken(m.set) || hunterOf(job, m.target, m)) { go(m.set); away(mood.calm > 0 || mood.relief > 0 ? 12 : 4); return true; }
    m.y = 0; m.be('emerge'); m.sawAt = sim.tick; return true;
  }
  if (m.state === 'emerge') {
    const s = sets[m.set], k = Math.min(1, m.time / (boxed ? SPRING : EMERGE)); m.y = 0;
    m.x = s.pos[0] + (s.front[0] - s.pos[0]) * k; m.z = s.pos[2] + (s.front[2] - s.pos[2]) * k;
    if (k >= 1) { m.be('hunt'); m.sees = true; m.lost = 0; m.out = 0; const p = sim.players.get(m.target); if (p) m.last = [p.pos.x, p.pos.z]; m.field = null; }
    return true;
  }
  m.out = (m.out || 0) + dt;
  const p = m.target !== null ? sim.players.get(m.target) : null;
  if (['roam', 'search', 'flee', 'prowl', 'lurk'].includes(m.state) || (m.state === 'hunt' && m.out > HUNT.out && (!p || flat(m, p.pos) > 3))) {
    let best = 0; sets.forEach((s, k) => { if (Math.hypot(s.front[0] - m.x, s.front[2] - m.z) < Math.hypot(sets[best].front[0] - m.x, sets[best].front[2] - m.z)) best = k; });
    m.be('return'); m.target = null; m.sees = false; m.set = best; m.goal = [sets[best].front[0], sets[best].front[2]]; m.field = null;
  }
  if (m.state === 'return' && (Math.hypot(m.goal[0] - m.x, m.goal[1] - m.z) < 0.8 || m.time > 14)) { go(m.set); away(); return true; }
  return false;
}

// Where everybody has walked, as far as snow keeps it. Up on something you leave no prints.
function prints(m, sim) {
  m.trail ||= new Map();
  for (const [id, p] of sim.players) {
    if (!m.trail.has(id)) m.trail.set(id, []);
    const list = m.trail.get(id), end = list.at(-1);
    if (p.grounded && p.pos.y < 0.35 && p.hide < 0 && !(p.out > 0) && (!end || flat(end, p.pos) > 1.1)) { list.push({ x: p.pos.x, z: p.pos.z, t: sim.tick }); if (list.length > 40) list.shift(); }
  }
}

// One step for one monster. job: { sim, grid, rng, mood, hit(id, damage, monster), eject(id) }
export function stepMonster(m, job) {
  const { sim, grid, mood } = job, dt = TICK_DT, is = m.is, calm = mood.calm > 0 || mood.relief > 0; // calm: the first minutes, and after a chase. They keep away
  m.time += dt;
  m.zapped = Math.max(0, m.zapped - dt);
  if (m.state === 'trapped') return; // on its way into the can (job.js)
  if (m.state === 'snared') return snared(m, job);
  m.deaf = Math.max(0, (m.deaf || 0) - dt);
  if (haunt(m, job)) return;
  if (is.tracks) prints(m, sim);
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
    if (m.time > JOB.dazeTime) { m.strength = m.most * 0.5; m.be('roam'); }
    return;
  }
  if (m.zapped && calm) mood.wake();
  m.sore = Math.max(0, (m.sore || 0) - dt);
  if (!m.sore) { m.strength = Math.min(m.most, m.strength + TOUGH.heals * dt); m.took = 0; }

  // Its weakness.
  m.think -= dt;
  const thinking = m.think <= 0;
  if (thinking) m.think = THINK * (0.8 + m.rng() * 0.4);
  if (is.shy) {
    if ((m.look = (m.look || 0) - dt) <= 0) { m.look = 0.08; m.lit = torchOn(m, sim, 0.93, 11) ? 1 : 0; }
    if (m.lit && m.state !== 'flee') { m.be('flee'); m.goal = null; m.think = 0; }
  }

  // The one that only moves unseen. Stare too long, and he comes anyway.
  if (is.still && !['gloat', 'reel', 'reach'].includes(m.state)) {
    if ((m.look = (m.look || 0) - dt) <= 0) { m.look = 0.05; m.lit = [...sim.players.values()].some((p) => looksAt(p, m, sim, 0.6)) ? 1 : 0; }
    m.lunge = Math.max(0, m.lunge - dt);
    m.frozen = !!m.lit && !m.lunge;
    if (m.frozen) {
      m.time -= dt; m.speed = 0; m.shoveX = m.shoveZ = 0;
      if (m.state === 'hunt' || m.state === 'notice') { m.stare += dt; m.lost = 0; if (m.stare > HUNT.patience) { m.stare = 0; m.lunge = 2.3; m.frozen = false; m.be('windup'); } }
      if (thinking && !calm && m.state !== 'hunt') for (const [id, p] of sim.players) if (!inSafe(grid, p.pos) && canSee(m, p, sim, true) && !hunterOf(job, id, m)) { m.be('hunt'); m.target = id; m.sees = true; m.sawAt = sim.tick; m.last = [p.pos.x, p.pos.z]; break; }
      return;
    }
    m.stare = Math.max(0, m.stare - dt * 0.4);
  }
  if (is.airs && onAir(m, job)) return;
  m.cool = Math.max(0, m.cool - dt);

  if (following(m, job)) return;

  if (is.stared && !['roam', 'search', 'creep', 'prowl'].includes(m.state)) m.lit = null;
  // Two red lights, watching. It keeps still while you look; look too long and it comes.
  if (is.stared && !calm && ['roam', 'search', 'creep', 'prowl'].includes(m.state)) {
    if ((m.look = (m.look || 0) - dt) <= 0) { m.look = 0.05; m.lit = [...sim.players].find(([, p]) => !p.masked && !inSafe(grid, p.pos) && looksAt(p, m, sim, 0.95))?.[0] ?? null; }
    if (m.lit !== null && m.lit !== 0) {
      const p = sim.players.get(m.lit); m.stare += dt; m.speed = 0; if (p) facing(m, p.pos.x, p.pos.z, 0.1);
      if (m.stare > HUNT.stared && p && !hunterOf(job, m.lit, m)) { m.stare = 0; const id = m.lit; m.lit = null; notice(m, job, id); }
      return;
    }
    m.stare = Math.max(0, m.stare - dt * 0.5);
  }

  // Who has it noticed?
  if (calm) {
    if (!is.still && m.state !== 'flee' && m.state !== 'stalk') for (const p of sim.players.values()) if (!inSafe(grid, p.pos) && !(p.out > 0) && flat(m, p.pos) < HUNT.keepAway && !m.keep) { m.be('flee'); m.goal = null; m.keep = 2; }
    m.keep = Math.max(0, (m.keep || 0) - dt);
  } else if (thinking && !['gloat', 'flee', 'reach', 'reel', 'windup', 'charge', 'return'].includes(m.state)) {
    let best = null, near = Infinity;
    m.sees = false;
    for (const [id, p] of sim.players) {
      if (inSafe(grid, p.pos)) continue;
      const d = flat(m, p.pos), seen = canSee(m, p, sim, m.target === id && ['hunt', 'creep', 'prowl', 'stalk'].includes(m.state));
      const heard = !seen && ((!m.deaf && d < noiseOf(p) * is.hear * HORROR.senses * (mood.of(id).easy ? WATCH.deaf : 1)) || (is.smells && !p.masked && p.hide < 0 && d < blood(p, job) * HUNT.smell));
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
      const other = hunterOf(job, best, m);
      if (m.state === 'creep' || m.state === 'stalk') { if (best === m.target) m.sees = true; }
      else if (m.state === 'prowl') { if (!other) notice(m, job, best); }
      else if (m.state !== 'hunt' && m.state !== 'notice') {
        const p = sim.players.get(best);
        if (other) { m.be('prowl'); m.target = best; m.goal = null; m.after = 0; }
        else if (!is.heavy && !is.shy && !is.still && !is.airs && is.see && near > 6.5 && !looksAt(p, m, sim, 0.4) && m.rng() < HUNT.creep) { m.be('creep'); m.target = best; m.sees = true; m.seen = 0; }
        else if (tests(m, job, best, p, near)) { /* only looking */ }
        else if (mood.of(best).easy && near > WATCH.blunder && !m.zapped && !m.angry && !is.stared && job.horror > 0) { m.sees = false; if (!m.shuns) { m.shuns = true; m.be('roam'); m.goal = mood.pick(); m.field = null; m.rest = 0; m.curious = false; } }
        else { m.shuns = false; notice(m, job, best); }
      } else if (m.state === 'hunt' && best !== m.target && near < flat(m, sim.players.get(m.target)?.pos || { x: 1e3, z: 1e3 }) - 3) { m.target = best; m.sees = true; }
      if (m.sees) m.sawAt = sim.tick;
    }
  }

  const prey = m.target !== null ? sim.players.get(m.target) : null;
  if (BUSY.includes(m.state)) m.after += dt;
  if (m.sees && prey) { m.last = [prey.pos.x, prey.pos.z]; m.lost = 0; const v = Math.hypot(prey.vel.x, prey.vel.z); m.way = v > 1 ? [prey.vel.x / v, prey.vel.z / v] : [0, 0]; } else m.lost += dt;
  let goal = null, speed = 0;
  if (m.state === 'notice') {
    if (prey) facing(m, prey.pos.x, prey.pos.z, 0.2);
    if (m.time > ((!m.bare && BARING[m.kind]) || NOTICE[m.kind] || NOTICE.usual)) { m.bare = true; m.be('hunt'); }
  } else if (m.state === 'gloat' || m.state === 'reel') {
    if (m.time > (m.state === 'reel' ? m.reelFor || HUNT.reel : 2.2)) { m.lost = 0; m.reelFor = 0;
      const next = m.state === 'gloat' && job.monsters.find((o) => o.state === 'prowl' && o.target === m.target); // had its turn
      if (next && prey && !(prey.out > 0) && prey.hide < 0) { yieldTo(m, next, job); return; }
      if (m.state === 'gloat' && !next && m.rng() < WATCH.lets) { mood.toy.tell(m.target, 'spared', m.x, 1.6, m.z, m.kind); m.be('flee'); m.goal = null; m.target = null; m.sees = false; m.keep = HUNT.relief; mood.hint = Math.max(mood.hint, HUNT.relief); return; }
      if (prey && !(prey.out > 0) && prey.hide < 0 && !inSafe(grid, prey.pos)) m.be('hunt'); else { m.be('roam'); m.target = null; m.goal = null; } }
  } else if (m.state === 'flee') {
    speed = is.run * 0.85;
    if (!m.goal) { // the far side of somewhere else
      let far = -1;
      for (let i = 0; i < 6; i++) { const c = job.somewhere(), d = Math.min(...[...sim.players.values()].map((p) => Math.hypot(p.pos.x - c[0], p.pos.z - c[1]))); if (d > far) { far = d; m.goal = c; } }
      m.field = null;
    }
    goal = m.goal;
    if (m.time > 3.5 && !m.lit) { m.be('roam'); m.goal = null; if (m.angry) { m.angry = false; m.rest = 1.5; mood.hint = Math.min(mood.hint, 5); } } // it will be back, from somewhere else
  } else if (m.state === 'stalk') { // it has seen you, and it does not come. Yet
    const to = stalk(m, job, prey, thinking); if (!to) return;
    [goal, speed] = to;
  } else if (m.state === 'creep') { // right behind you, as quiet as it can
    const d = prey ? flat(m, prey.pos) : 0;
    if (!prey || prey.out > 0 || prey.hide >= 0 || inSafe(grid, prey.pos) || m.lost > 4) { m.sees = false; startSearch(m, job, ...(m.last || [m.x, m.z])); m.target = null; return; }
    goal = m.sees ? [prey.pos.x, prey.pos.z] : m.last; speed = d > 3.4 ? Math.min(is.run * 0.8, is.walk * 1.25 + Math.max(0, d - 7) * 0.5) : 0;
    if (thinking) m.clear = looksAt(prey, m, sim, 0.8);
    m.seen = m.clear ? (m.seen || 0) + dt : 0;
    if (m.seen > 0.3 || m.time > 13 || (d < 3 && m.sees)) { if (!m.zapped && m.rng() < WATCH.leaves[mood.of(m.target).now]) { m.be('stalk'); mood.of(m.target).fright(0.5); slip(m, job); } else notice(m, job, m.target); return; }
  } else if (m.state === 'prowl') { // the other one has you: get round in front, and wait
    const other = m.target !== null && hunterOf(job, m.target, m);
    if (!prey || prey.out > 0 || prey.hide >= 0 || inSafe(grid, prey.pos) || m.time > 45) { m.be('roam'); m.target = null; m.goal = null; m.rest = 0.5; return; }
    if (!other) { if (m.sees) notice(m, job, m.target); else { startSearch(m, job, prey.pos.x, prey.pos.z); m.target = null; } return; }
    const d = flat(m, prey.pos), [least, most] = HUNT.apart;
    if ((m.pick = (m.pick || 0) - dt) <= 0 || !m.goal || (d < least - 2 && !m.back)) {
      m.pick = 2.2 + m.rng(); m.back = d < least - 2; m.field = null;
      const v = Math.hypot(prey.vel.x, prey.vel.z) > 1 && !m.back ? 0.9 : 0;
      m.goal = mood.around(prey.pos.x + prey.vel.x * v, prey.pos.z + prey.vel.z * v, least, most);
    }
    goal = m.goal; speed = m.back ? is.run * 0.85 : is.walk * 1.8;
    if (Math.hypot(goal[0] - m.x, goal[1] - m.z) < 0.7) { speed = 0; facing(m, prey.pos.x, prey.pos.z, 0.12); }
  } else if (m.state === 'return') { // back to the nearest set
    goal = m.goal; speed = is.run * 0.75;
  } else if (m.state === 'windup') { // head down
    m.speed = 0;
    if (!prey) { m.be('roam'); return; }
    facing(m, prey.pos.x, prey.pos.z, 0.14);
    if (m.time > 0.65) { m.dir = m.yaw; m.be(is.charges ? 'charge' : 'hunt'); if (is.charges) m.speed = 5; }
    return;
  } else if (m.state === 'charge') { // straight on, whatever is there
    if (prey) m.dir += Math.max(-0.75 * dt, Math.min(0.75 * dt, wrap(Math.atan2(-(prey.pos.x - m.x), -(prey.pos.z - m.z)) - m.dir)));
    m.yaw = m.dir; m.speed += (11.5 - m.speed) * Math.min(1, dt * 6);
    const fx = m.x, fz = m.z, nx = m.x - Math.sin(m.dir) * m.speed * dt, nz = m.z - Math.cos(m.dir) * m.speed * dt;
    if (grid.g[grid.cell(nx, nz)]) { m.speed = 0; m.be('reel'); m.reelFor = 2.1; m.cool = 3.5; job.arsenal.tell('slam', m.kind, m.x, 1, m.z); return; }
    m.x = nx; m.z = nz; const b = m.body; b.pos.x = nx; b.pos.y = 0; b.pos.z = nz; b.vel.x = -Math.sin(m.dir) * m.speed; b.vel.z = -Math.cos(m.dir) * m.speed; pushLeaves(sim.leaves, b, fx, fz, () => {});
    for (const [id, p] of sim.players) if (p.hide < 0 && !(p.out > 0) && !p.dig && flat(m, p.pos) < 1.2 && Math.abs(p.pos.y - m.y) < 1.25) { m.target = id; job.hit(id, is.hit, m); m.cool = 4; m.be('gloat'); return; }
    if (m.time > 1.7) { m.cool = 3; m.be('hunt'); }
    return;
  } else if (m.state === 'hunt') {
    if (!prey || prey.out > 0 || prey.dig || inSafe(grid, prey.pos)) { m.sees = false; m.angry = false; startSearch(m, job, ...(m.last || [m.x, m.z])); m.target = null; } else if (prey.hide >= 0) {
      const l = sim.level.lockers[prey.hide];
      // Saw you climb in: it comes to the door. Only El Sibone can do anything about it.
      if (m.sawAt >= (prey.hidAt ?? 0) - 25) {
        goal = [l.front[0], l.front[2]]; speed = is.run; m.locker = prey.hide;
        if (Math.hypot(goal[0] - m.x, goal[1] - m.z) < 0.75 || m.lost > 9) { m.be(is.reaches && m.lost < 9 ? 'reach' : 'lurk'); m.did = m.tried = false; m.wait = 3.5 + m.rng() * 4; return; }
      } else { m.sees = false; startSearch(m, job, ...m.last, m.target); m.target = null; }
    } else if (m.sees || m.lost < (is.keeps && m.bare ? is.keeps : mood.wits.knows)) {
      speed = m.lunge ? is.run * 1.15 : is.run; goal = [prey.pos.x, prey.pos.z];
      const d = flat(m, prey.pos), t = Math.min(0.9, d / (is.run + 4)), ax = prey.pos.x + prey.vel.x * t, az = prey.pos.z + prey.vel.z * t;
      if (d > 3.5 && grid.open(prey.pos.x, prey.pos.z, ax, az)) goal = [ax, az]; // where you are going, not where you are
      if (is.charges && m.sees && !m.cool && d > 3 && d < 13 && Math.abs(prey.pos.y) < 1 && grid.open(m.x, m.z, prey.pos.x, prey.pos.z)) { m.be('windup'); return; }
    } else { // out of sight: to where you were
      const step = is.tracks && m.trail.get(m.target)?.find((s) => s.t > Math.max(m.mark || 0, m.sawAt) && s.t > sim.tick - HUNT.prints * 60);
      if (step) { m.last = [step.x, step.z]; m.lost = Math.min(m.lost, 2); if (flat(m, step) < 1) m.mark = step.t; }
      speed = is.run; goal = (m.last ||= prey ? [prey.pos.x, prey.pos.z] : [m.x, m.z]);
      if ((!step && Math.hypot(goal[0] - m.x, goal[1] - m.z) < 0.9) || m.lost > 7 || m.stuck > 5) { m.angry = false; startSearch(m, job, ...m.last, m.target); m.stuck = 0; m.target = null; }
    }
    if (m.state === 'hunt' && prey && prey.hide < 0) {
      const d = flat(m, prey.pos);
      if (m.feint && m.sees && d < 2.7 && Math.abs(prey.pos.y - m.y) < 1.25) { m.feint = false; m.be('taunt'); return; } // close enough to touch
      if (d < 1.15 && Math.abs(prey.pos.y - m.y) < 1.25 && clearLine(sim, { x: m.x, y: m.y + 0.8, z: m.z }, { x: prey.pos.x, y: prey.pos.y + 0.6, z: prey.pos.z })) { job.hit(m.target, is.hit, m); m.be('gloat'); return; }
      // Can't get at you: you are up on something. It waits below, then loses interest.
      m.stuck = d < 2.2 && prey.pos.y - m.y > 1.25 ? m.stuck + dt : Math.max(0, m.stuck - dt);
      if (m.stuck > 5) { m.stuck = 0; m.be('roam'); m.goal = mood.pick(); m.field = null; m.target = null; m.sees = false; }
    }
  } else if (m.state === 'reach') { // the door creaks, then a long arm comes in
    const l = sim.level.lockers[m.locker], who = [...sim.players].find(([, p]) => p.hide === m.locker);
    facing(m, l.pos[0], l.pos[2], 0.25); m.speed = 0;
    if (m.time > HUNT.reach && !m.did) {
      m.did = true; m.target = who ? who[0] : null;
      if (who) { job.eject(who[0]); job.hit(who[0], is.hit, m); m.be('gloat'); } else { m.be('search'); m.rest = 0.6; }
    }
    return;
  } else if (m.state === 'lurk') { // it knows, and it can't get in
    const l = sim.level.lockers[m.locker];
    facing(m, l.pos[0], l.pos[2], 0.15);
    m.sees = false; m.speed = 0;
    if (!m.tried && m.time > m.wait * 0.45) { m.tried = true; for (const [id, p] of sim.players) if (p.hide === m.locker) mood.toy.tell(id, 'handle', l.front[0], 1.2, l.front[2]); }
    // It walks off. Whether it stays away is another matter.
    if (m.time > m.wait) { const back = m.rng() < mood.wits.back && !m.again; m.again = back; m.be('roam'); m.target = null; m.rest = 0; m.field = null; m.goal = back ? mood.around(m.x, m.z, 4, 8) : mood.around(m.x, m.z, 14, 30); m.curious = back; }
    return;
  } else if (m.state === 'search') {
    const at = m.plan?.[0];
    if (!at || m.time > m.long) { m.be('roam'); m.goal = null; m.rest = 0.5; } else if (m.rest > 0) { m.rest -= dt; m.yaw += Math.sin(m.time * 2.2) * 1.6 * dt; } else {
      goal = [at.x, at.z]; speed = is.walk * 1.7;
      if (Math.hypot(at.x - m.x, at.z - m.z) < 0.75 || (m.at === at && m.stuckAt > 6)) {
        m.plan.shift(); m.field = null; m.rest = at.wait || 0.7 + m.rng() * 0.9;
        if (at.locker !== undefined) { m.locker = at.locker; m.did = m.tried = false; m.wait = 2.2 + m.rng() * 3; m.be(is.reaches ? 'reach' : 'lurk'); return; }
      }
      m.stuckAt = m.at === at ? m.stuckAt + dt : 0; m.at = at;
    }
  } else { // roam
    if (m.rest > 0) m.rest -= dt;
    else {
      if (!m.goal) { job.asking = m; m.goal = mood.pick(); job.asking = null; m.field = null; m.curious = false; }
      goal = m.goal; speed = is.walk * (m.curious ? 1.8 : 1);
      const bait = job.view.traps.some((t) => t.x === goal[0] && t.z === goal[1]); // sniffs at it, right up close
      if (Math.hypot(goal[0] - m.x, goal[1] - m.z) < (bait ? 0.3 : 0.9) || m.time > 25) {
        if (m.curious) startSearch(m, job, m.x, m.z);
        m.curious = m.shuns = false; m.goal = null; m.time = 0; m.rest = 1 + m.rng() * 2.5;
      }
    }
  }
  if (is.smells && prey && m.state === 'hunt') speed *= 1 + 0.27 * blood(prey, job);
  if (is.greedy && m.state === 'hunt') speed *= 1 + HUNT.greed * Math.min(1, job.view.items.filter((i) => i.slot >= 0).length / 8);
  if (m.zapped) speed *= is.heavy ? TOUGH.slowedHeavy : TOUGH.slowed;
  m.speed += (speed - m.speed) * Math.min(1, dt * (is.heavy ? 1.6 : 7));
  if (!goal || m.speed < 0.02) return;

  // Where to put the next foot.
  goal = grid.outside(goal);
  let tx = goal[0], tz = goal[1];
  if (thinking || !m.field) m.field = grid.field(grid.near(goal[0], goal[1]), m.field || undefined);
  let c = grid.near(m.x, m.z);
  if (c < 0 || m.field[c] < 0) { if (m.state !== 'return') m.goal = null; m.plan?.shift(); if (m.state === 'hunt') m.stuck += dt; return; }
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
  const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz);
  if (d < 0.02) return;
  m.yaw += wrap(Math.atan2(-dx, -dz) - m.yaw) * Math.min(1, dt * (is.heavy ? 5 : 11));
  const step = Math.min(d, m.speed * dt), fx = m.x, fz = m.z;
  m.x += (dx / d) * step; m.z += (dz / d) * step;
  const b = m.body;
  b.pos.x = m.x; b.pos.y = 0; b.pos.z = m.z; b.vel.x = (dx / d) * m.speed; b.vel.z = (dz / d) * m.speed;
  pushLeaves(sim.leaves, b, fx, fz, () => {}); // doors never stop it, only slow the reveal
}

// Caught by the ankles in a trap, wide awake and as strong as ever. It can still hit whoever comes
// too close, and in the end it tears itself loose. Stun it in there and the trap does the rest.
function snared(m, job) {
  m.speed = 0; m.shoveX = m.shoveZ = 0; m.swipe = Math.max(0, (m.swipe || 0) - TICK_DT);
  const near = [...job.sim.players].filter(([, p]) => p.hide < 0 && !(p.out > 0) && !p.dig).sort(([, a], [, b]) => flat(m, a.pos) - flat(m, b.pos))[0];
  if (near) {
    const [id, p] = near; facing(m, p.pos.x, p.pos.z, 0.06);
    if (!m.swipe && flat(m, p.pos) < 1.3 && Math.abs(p.pos.y - m.y) < 1.25) { m.swipe = 2; job.hit(id, m.is.hit, m); }
  }
  if (m.time < job.mood.wits.snare) return;
  if (near && !inSafe(job.grid, near[1].pos)) { m.be('notice'); m.bare = true; m.target = near[0]; m.sees = true; m.sawAt = job.sim.tick; } else m.be('roam');
  m.goal = null; m.field = null;
  job.say(`${m.is.name} tore itself out of the trap.`);
}

// Can a bolt do it any harm? Only while it is held fast, or off its balance.
export const exposed = (m) => ['snared', 'reel', 'gloat', 'dazed'].includes(m.state);
// Hit hard while it hunts: it breaks off, heals, and comes back from somewhere else.
export function hurting(m, much) {
  m.sore = TOUGH.rests; m.took = (m.took || 0) + much;
  if (m.took > m.most * TOUGH.breaks && m.state === 'hunt' && !m.is.still && !m.is.airs) { m.took = 0; m.angry = true; m.be('flee'); m.goal = null; m.sees = false; }
}
// Down it goes. In a trap that is all the trap was waiting for.
export function stun(m) { m.be('dazed'); m.pin = 0; m.speed = 0; m.target = null; m.sees = false; m.y = 0; }
