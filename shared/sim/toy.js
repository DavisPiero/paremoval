// They play with you. Between hunts the director picks on somebody, the one who is most alone, and does
// small things to them: a sound, a door, the lamps, a silence. What makes it work is not knowing:
//   most silences end in nothing. Some end with one of them standing right behind you.
// Nothing in here ever hurts anybody. Clients hear of it as news: ['trick', who, what, x, y, z, more].
import { HUNT, TICK_DT, TOY } from '../constants/game.js';
import { clearLine } from './interact.js';
import { eyeOf, gazeOf } from './math.js';

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const HAUNTING = ['boo', 'scare', 'gone', 'taunt'];
// Can p see something standing at x, z? near: how far from the middle of the view still counts (cosine).
function inView(p, x, z, sim, near = 0.35) {
  if (p.hide >= 0 || p.out > 0) return false;
  const eye = eyeOf(p), g = gazeOf(p), dx = x - eye.x, dz = z - eye.z, d = Math.hypot(dx, dz) || 0.01;
  return (dx * g.x + dz * g.z) / d / Math.max(0.05, Math.hypot(g.x, g.z)) > near && (clearLine(sim, eye, { x, y: 1.7, z }) || clearLine(sim, eye, { x, y: 0.7, z }));
}

export class Toy {
  constructor(job) { Object.assign(this, { job, next: TOY.first, boo: TOY.booGap * 0.5, hush: null, queue: [], last: '', feigned: false }); }
  tell(id, what, x = 0, y = 0, z = 0, more = 0) { this.job.arsenal.tell('trick', id, what, x, y, z, more); }
  roomAt(x, z) { return this.job.sim.level.rooms.find((r) => x > r.x && x < r.x + r.w && z > r.z && z < r.z + r.d); }

  // Will this chase be only for show? Never twice running.
  feint(m) {
    if (m.is.still || m.is.airs || m.is.charges || this.feigned) { this.feigned = false; return false; }
    return (this.feigned = this.job.rng() < TOY.feint);
  }

  step() {
    const { job } = this, { sim, rng, monsters } = job, dt = TICK_DT;
    this.boo -= dt;
    for (const q of this.queue) if ((q.wait -= dt) <= 0) q.go();
    this.queue = this.queue.filter((q) => q.wait > 0);
    // A real chase needs no help.
    if (monsters.some((m) => ['notice', 'hunt', 'windup', 'charge', 'reach', 'gloat', 'creep', 'tune', 'emerge', ...HAUNTING].includes(m.state))) { this.hush = null; this.next = Math.max(this.next, TOY.after); return; }
    if (this.hush) {
      const p = sim.players.get(this.hush.id);
      if (!p || p.out > 0) this.hush = null; else if ((this.hush.left -= dt) <= 0) { const { id } = this.hush; this.hush = null; this.payoff(id, p); }
      return;
    }
    if ((this.next -= dt) > 0) return;
    this.next = TOY.every[0] + rng() * (TOY.every[1] - TOY.every[0]);
    const found = this.victim(); if (!found) return;
    const [id, p] = found, deck = p.hide >= 0 ? ['knock'] : ['steps', 'door', 'lamps', 'knock', 'ear', 'hush', 'hush', 'hush'].filter((t) => t !== this.last || t === 'hush');
    for (let k = 0; k < 4; k++) { const trick = deck[Math.floor(rng() * deck.length)]; if (this[`do_${trick}`](id, p)) { this.last = trick; return; } }
  }
  // Whoever is furthest from the others.
  victim() {
    const { sim, grid, rng } = this.job, list = [...sim.players].filter(([, p]) => !(p.out > 0) && !p.dig && !p.masked && !grid.inSafe(p.pos.x, p.pos.z));
    if (!list.length) return null;
    if (rng() < 0.3) return list[Math.floor(rng() * list.length)];
    const alone = ([id, p]) => Math.min(99, ...[...sim.players].filter(([o]) => o !== id).map(([, o]) => flat(p.pos, o.pos)));
    return list.sort((a, b) => alone(b) - alone(a))[0];
  }

  // ---- The tricks. Each returns whether it could be done. ----
  do_steps(id) { this.tell(id, 'steps', 0, 0, 0, 5 + this.job.rng() * 4); return true; } // somebody walks when you walk
  do_ear(id) { this.tell(id, 'ear'); return true; }
  do_hush(id) { const left = TOY.hush[0] + this.job.rng() * (TOY.hush[1] - TOY.hush[0]); this.hush = { id, left }; this.tell(id, 'hush', 0, 0, 0, left); return true; }
  do_knock(id, p) { // three, on the nearest wall that is not in front of you. On your own locker, if you are in one
    if (p.hide >= 0) { const l = this.job.sim.level.lockers[p.hide]; this.tell(id, 'knock', l.front[0], 1.4, l.front[2]); return true; }
    const r = this.roomAt(p.pos.x, p.pos.z); if (!r) return false;
    const g = gazeOf(p), sides = [[r.x, p.pos.z], [r.x + r.w, p.pos.z], [p.pos.x, r.z], [p.pos.x, r.z + r.d]].filter(([x, z]) => (x - p.pos.x) * g.x + (z - p.pos.z) * g.z < 0.3).sort((a, b) => Math.hypot(a[0] - p.pos.x, a[1] - p.pos.z) - Math.hypot(b[0] - p.pos.x, b[1] - p.pos.z));
    if (!sides.length) return false;
    this.tell(id, 'knock', sides[0][0], 1.4, sides[0][1]); return true;
  }
  do_door(id, p, hard = false) { // one opens by itself, or falls shut behind you
    const near = this.job.sim.leaves.filter((l) => { const d = Math.hypot(l.hx - p.pos.x, l.hz - p.pos.z); return d > 1.9 && d < 10 && (hard ? Math.abs(l.angle) > 0.35 : l.angle === 0) && ![...this.job.sim.players.values()].some((o) => Math.hypot(l.hx - o.pos.x, l.hz - o.pos.z) < 1.9); });
    if (!near.length) return false;
    const l = near[Math.floor(this.job.rng() * near.length)]; l.vel = hard ? -Math.sign(l.angle) * 6 : (this.job.rng() < 0.5 ? 1 : -1) * 2.6; return true;
  }
  do_lamps(id, p) { // out, one room after another, towards you
    const { level } = this.job.sim, r = this.roomAt(p.pos.x, p.pos.z); if (!r) return false;
    const beside = level.doors.filter((d) => d.a === r.id || d.b === r.id).map((d) => (d.a === r.id ? d.b : d.a)).filter((o) => !this.job.grid.safe.some((s) => s.id === o)).slice(0, 2), list = [...beside, r.id];
    list.forEach((room, i) => this.queue.push({ wait: 0.01 + i * 1.15, go: () => this.tell(id, 'dark', 0, 0, 0, [room, 5.5 - i * 1.15 + (i === list.length - 1 ? 1.2 : 0)]) }));
    return true;
  }

  // How a silence ends.
  payoff(id, p) {
    const { job } = this, calm = job.mood.calm > 0, dice = job.rng();
    if (dice < TOY.nothing) return;
    if (!calm && this.boo <= 0 && dice < TOY.nothing + TOY.face && this.behind(id, p)) return;
    if (dice < 0.86 && this.do_door(id, p, true)) return;
    if (dice < 0.93) this.do_knock(id, p); else this.do_ear(id);
  }
  // Puts one of them right behind somebody, where nobody can see it arrive.
  behind(id, p) {
    const { sim, grid, monsters, rng } = this.job, g = gazeOf(p), way = Math.atan2(g.x, g.z), all = [...sim.players.values()];
    if (p.hide >= 0 || p.push || p.pos.y > 0.3 || p.dig) return false;
    const m = monsters.filter((o) => ['roam', 'search'].includes(o.state) && !o.is.still && !o.is.airs && !o.pin && !all.some((q) => flat(o, q.pos) < 7 || inView(q, o.x, o.z, sim, 0.2))).sort(() => rng() - 0.5)[0];
    if (!m) return false;
    for (let i = 0; i < 24; i++) {
      const a = way + Math.PI + (rng() - 0.5) * 1.5, d = 1.7 + rng() * 0.9, x = p.pos.x + Math.sin(a) * d, z = p.pos.z + Math.cos(a) * d;
      if (grid.g[grid.cell(x, z)] || grid.inSafe(x, z) || !grid.open(p.pos.x, p.pos.z, x, z) || !clearLine(sim, eyeOf(p), { x, y: 1.4, z }) || all.some((q) => inView(q, x, z, sim))) continue;
      Object.assign(m, { target: id, put: [x, z], then: 'boo', wait: 0.25, goal: null, field: null, plan: null, called: false, sees: false, curious: false }); m.be('gone');
      this.boo = TOY.booGap * (0.8 + rng() * 0.7); return true;
    }
    return false;
  }
}

// Away, to somewhere nobody is looking.
function vanish(m, job) {
  const all = [...job.sim.players.values()]; let best = null, far = -1;
  for (let i = 0; i < 14; i++) { const c = job.somewhere(), d = Math.min(...all.map((p) => Math.hypot(c[0] - p.pos.x, c[1] - p.pos.z))) - (all.some((p) => inView(p, c[0], c[1], job.sim, 0)) ? 50 : 0); if (d > far || !best) { far = d; best = c; } }
  Object.assign(m, { put: best, then: 'roam', wait: 0.6, target: null, sees: false, goal: null, field: null, rest: 3 }); m.be('gone');
}
// One step for a monster that is only playing. True while it is.
export function haunt(m, job) {
  if (!HAUNTING.includes(m.state)) return false;
  const { sim, grid } = job, p = m.target !== null ? sim.players.get(m.target) : null, toy = job.mood.toy, face = (rate) => { const w = Math.atan2(-(p.pos.x - m.x), -(p.pos.z - m.z)) - m.yaw; m.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * rate; };
  m.speed = 0;
  if (m.state === 'gone') {
    m.y = -30; m.shoveX = m.shoveZ = 0;
    // Somebody turned round in the meantime: not now.
    if (m.time >= m.wait && m.then === 'boo' && [...sim.players.values()].some((q) => inView(q, m.put[0], m.put[1], sim, 0.2))) { vanish(m, job); return true; }
    if (m.time >= m.wait) { [m.x, m.z] = m.put; m.body.pos.x = m.x; m.body.pos.z = m.z; m.y = 0; m.be(m.then); if (p && m.then === 'boo') face(1); }
    return true;
  }
  if (m.zapped && p) { m.be('notice'); m.bare = true; m.sees = true; m.sawAt = sim.tick; m.feint = false; return false; } // it does not like that
  if (m.state === 'boo') { // breathing on your neck
    if (!p || p.out > 0 || p.hide >= 0 || p.masked || p.dig || grid.inSafe(p.pos.x, p.pos.z) || flat(m, p.pos) > 6 || m.time > TOY.waits) { vanish(m, job); return true; }
    face(0.3);
    if (m.time > TOY.waits * 0.5 && !m.called) { m.called = true; toy.tell(m.target, 'ear', m.x, 1.6, m.z); }
    if (m.time > 0.3 && (inView(p, m.x, m.z, sim, 0.78) || flat(m, p.pos) < 0.9)) { m.be('scare'); toy.tell(m.target, 'boo', m.x, 1.6, m.z, m.id); }
    return true;
  }
  if (m.state === 'scare') { // and by the time you have screamed it is not there
    if (p) face(0.5);
    if (m.time > TOY.scare) { const r = toy.roomAt(m.x, m.z); if (r) toy.tell(m.target, 'dark', 0, 0, 0, [r.id, 1.7]); vanish(m, job); }
    return true;
  }
  // taunt: it had you, and it looks at you, and it leaves
  if (p) face(0.3);
  if (m.time > 1.5) { toy.tell(m.target, 'spared', m.x, 1.6, m.z, m.kind); m.be('flee'); m.goal = null; m.target = null; m.sees = false; m.keep = HUNT.relief; }
  return true;
}
