// They play with you. Between hunts something is picked from the list in scares.js for whoever is most
// alone. When, depends on that player's mood (mood.js), and is drawn anew every time. Nothing repeats
// soon, big frights are followed by a long rest, and most of it means nothing at all.
// What makes it work is not knowing: most silences end in nothing. Some end with one of them behind you.
// Nothing in here ever hurts anybody. Clients hear of it as news: ['trick', who, what, x, y, z, more].
import { HUNT, TICK_DT } from '../constants/game.js';
import { TOY } from '../constants/horror.js';
import { clearLine } from './interact.js';
import { eyeOf, gazeOf } from './math.js';
import { SCARES, door, inView, knock } from './scares.js';

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const HAUNTING = ['boo', 'scare', 'gone', 'taunt'];
const BUSY = ['notice', 'hunt', 'windup', 'charge', 'reach', 'gloat', 'creep', 'tune', 'emerge', 'stalk', 'lurk', ...HAUNTING];
const CHASE = ['hunt', 'charge', 'reach', 'gloat', 'emerge', 'lurk', 'taunt'];
const between = (rng, [a, b]) => a + rng() * (b - a);

export class Toy {
  constructor(job) {
    const { rng } = job;
    Object.assign(this, { job, next: between(rng, TOY.first), hush: null, queue: [], feigned: false, clock: 0, was: new Map(), times: {}, lately: [], faces: rng() < TOY.faces ? 1 : 0 });
    this.list = SCARES.filter((s) => !s.sites || s.sites.includes(job.view.stage.site));
  }
  tell(id, what, x = 0, y = 0, z = 0, more = 0) { this.job.arsenal.tell('trick', id, what, x, y, z, more); }
  roomAt(x, z) { return this.job.sim.level.rooms.find((r) => x > r.x && x < r.x + r.w && z > r.z && z < r.z + r.d); }
  silence(id) { const left = between(this.job.rng, TOY.hush); this.hush = { id, left }; this.tell(id, 'hush', 0, 0, 0, left); return true; }

  // Will this chase be only for show? Never twice running.
  feint(m) {
    if (m.is.still || m.is.airs || m.is.charges || this.feigned || m.angry) { this.feigned = false; return false; }
    return (this.feigned = this.job.rng() < TOY.feint);
  }

  step() {
    const { job } = this, { sim, rng, monsters } = job, dt = TICK_DT;
    this.clock += dt;
    for (const q of this.queue) if ((q.wait -= dt) <= 0) q.go();
    if (this.queue.length) this.queue = this.queue.filter((q) => q.wait > 0);
    // A real chase needs no help.
    if (monsters.some((m) => BUSY.includes(m.state))) {
      this.hush = null; this.busy = true;
      if (monsters.some((m) => CHASE.includes(m.state))) { if (!this.rest) this.rest = between(rng, TOY.after); this.next = Math.max(this.next, this.rest); }
      return;
    }
    this.busy = false; this.rest = 0;
    if (this.hush) {
      const p = sim.players.get(this.hush.id);
      if (!p || p.out > 0) this.hush = null; else if ((this.hush.left -= dt) <= 0) { const { id } = this.hush; this.hush = null; this.payoff(id, p); }
      return;
    }
    if (job.horror <= 0 || (this.next -= dt * job.horror) > 0) return;
    const found = this.victim(); if (!found) { this.next = 8; return; }
    const [id, p] = found, mood = job.mood.of(id).now, every = TOY.every[mood];
    if (!every) { this.next = 5; return; } // hunted, or getting over it: leave them be
    this.next = between(rng, every) * (rng() < TOY.long ? 2 : 1);
    this.play(id, p, mood);
  }
  // Something from the list, by weight. What this building has already done counts for less.
  play(id, p, mood) {
    const { rng } = this.job, ok = this.list.filter((s) => s.when.includes(mood) && (p.hide < 0 || s.hide) && this.clock - (this.was.get(s.id) ?? -1e9) > s.rest && (this.times[s.id] || 0) < (s.most || 99) && !this.lately.includes(s.id));
    for (let k = 0; k < 5 && ok.length; k++) {
      const worth = ok.map((s) => s.weight / (1 + (this.times[s.id] || 0))); let dice = rng() * worth.reduce((a, b) => a + b, 0), i = 0;
      while (i < ok.length - 1 && (dice -= worth[i]) > 0) i++;
      const [s] = ok.splice(i, 1); if (!s.do(this, id, p)) continue;
      this.was.set(s.id, this.clock); this.times[s.id] = (this.times[s.id] || 0) + 1; this.lately.push(s.id); if (this.lately.length > TOY.again) this.lately.shift();
      this.last = s.id; this.job.mood.of(id).fright(s.size); return s.id;
    }
    return null;
  }
  // Whoever is furthest from the others.
  victim() {
    const { sim, grid, rng } = this.job, list = [...sim.players].filter(([, p]) => !(p.out > 0) && !p.dig && !p.masked && !grid.inSafe(p.pos.x, p.pos.z));
    if (!list.length) return null;
    if (rng() < 0.3) return list[Math.floor(rng() * list.length)];
    const alone = ([id, p]) => Math.min(99, ...[...sim.players].filter(([o]) => o !== id).map(([, o]) => flat(p.pos, o.pos)));
    return list.sort((a, b) => alone(b) - alone(a))[0];
  }

  // How a silence ends.
  payoff(id, p) {
    const { job } = this, { rng } = job, dice = rng();
    if (dice < TOY.nothing) return;
    if (job.mood.calm <= 0 && this.faces > 0 && dice < TOY.nothing + TOY.face && this.behind(id, p)) { this.faces--; job.mood.of(id).fright(1); this.next = Math.max(this.next, between(rng, TOY.afterBig)); return; }
    if (rng() < 0.6 && door(this, id, p, true)) return;
    knock(this, id, p);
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
      return true;
    }
    return false;
  }
}

// Away, to somewhere nobody is looking.
export function vanish(m, job) {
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
    if (m.time >= m.wait && m.then !== 'roam' && [...sim.players.values()].some((q) => inView(q, m.put[0], m.put[1], sim, m.then === 'boo' ? 0.2 : m.game === 'cross' ? -0.2 : 0.5))) { vanish(m, job); return true; }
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
