// Decides how the monsters behave as a whole, so fear comes in waves. It always knows where
// you are; the monsters never do. All it may tell one of them is a rough area to look in.
//   calm    the first minutes: they keep away, and sometimes stand and watch you
//   hunting they search with their own eyes and ears, helped by a vague hint now and then
//   relief  after a long chase they all go somewhere else for a while
import { HUNT, TICK_DT } from '../constants/game.js';
import { clearLine } from './interact.js';
import { eyeOf } from './math.js';
import { yieldTo } from './monsters.js';
import { Toy } from './toy.js';

const flat = (m, p) => Math.hypot(m.x - p.pos.x, m.z - p.pos.z);

export class Director {
  constructor(job, danger) { Object.assign(this, { job, calm: HUNT.calm[danger - 1], tension: 0, relief: 0, hint: 6, watch: 18 }); this.toy = new Toy(job); }

  prey() { const { sim, grid } = this.job; return [...sim.players.values()].filter((p) => !(p.out > 0) && !grid.inSafe(p.pos.x, p.pos.z)); }
  // They stop holding back: time is up, or somebody shot one.
  wake() { if (this.calm <= 0) return; this.calm = 0; this.hint = 4; this.job.say('Something has noticed you.'); this.job.woke(); }

  // Somewhere for a monster to wander to. Far from people while they are keeping away.
  pick() {
    const bait = this.bait();
    if (bait) return bait;
    const { job } = this, prey = this.prey();
    if (!prey.length || (this.calm <= 0 && this.relief <= 0)) return job.somewhere();
    let best = null, most = -1;
    for (let i = 0; i < 9; i++) { const c = job.somewhere(), d = Math.min(...prey.map((p) => Math.hypot(c[0] - p.pos.x, c[1] - p.pos.z))); if (d > most) { most = d; best = c; } }
    return best;
  }
  // A set trap one of them might wander to: loot beside it is bait, and smells much further.
  bait() {
    const { job } = this, m = job.asking;
    if (!m || job.rng() > HUNT.baitEvery) return null;
    const near = job.view.traps.filter((t) => t.state === 'set' && Math.hypot(t.x - m.x, t.z - m.z) < (job.baited(t) ? HUNT.baitSmell : HUNT.baitSmell / 4));
    if (!near.length) return null;
    const t = near[Math.floor(job.rng() * near.length)];
    return [t.x, t.z];
  }
  // An open spot about this far from a point.
  around(x, z, least, most) {
    let best = null, miss = Infinity;
    for (let i = 0; i < 40; i++) { const c = this.job.somewhere(), d = Math.hypot(c[0] - x, c[1] - z), off = d < least ? least - d : d > most ? d - most : 0; if (off < miss) { miss = off; best = c; } if (!off) break; }
    return best;
  }

  step() {
    const { job } = this, { monsters, rng } = job, prey = this.prey(), dt = TICK_DT;
    if (!monsters.length) return;
    this.toy.step(); if (this.toy.hush) return; // nobody moves while it is quiet
    const free = monsters.filter((m) => m.state === 'roam' && !m.is.still);
    if (this.calm > 0) {
      if ((this.calm -= dt) <= 0) { this.calm = 1; this.wake(); return; }
      if ((this.watch -= dt) > 0 || !prey.length || !free.length) return;
      this.watch = 22 + rng() * 22;
      // One of them goes to stand where you might catch sight of it.
      const p = prey[Math.floor(rng() * prey.length)], eye = eyeOf(p);
      for (let i = 0; i < 60; i++) {
        const [x, z] = job.somewhere(), d = Math.hypot(x - p.pos.x, z - p.pos.z);
        if (d < 9 || d > 16 || !clearLine(job.sim, eye, { x, y: 1.5, z })) continue;
        const m = free.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b));
        m.be('stalk'); m.goal = [x, z]; m.field = null; m.target = [...job.sim.players].find(([, q]) => q === p)[0]; m.seen = 0;
        break;
      }
      return;
    }
    // Two of them take turns: after a while the one that waited comes, and this one falls back.
    for (const m of monsters) if (m.state === 'hunt' && m.after > HUNT.turn) {
      const next = monsters.find((o) => o !== m && o.state === 'prowl' && o.target === m.target), p = job.sim.players.get(m.target);
      if (next && p && flat(m, p) > 2.5 && flat(next, p) < 20) { yieldTo(m, next, job); break; }
    }
    if (this.relief > 0) { this.relief -= dt; return; }
    const hunting = monsters.some((m) => ['hunt', 'reach', 'windup', 'charge', 'creep'].includes(m.state)), close = prey.some((p) => monsters.some((m) => !['dazed', 'snared'].includes(m.state) && flat(m, p) < 7));
    this.tension = Math.max(0, this.tension + dt * (hunting ? 1 : close ? 0.5 : -0.5));
    if (this.tension > HUNT.tension && !monsters.some((m) => m.state === 'hunt' && prey.some((p) => flat(m, p) < 6))) {
      this.tension = 0; this.relief = HUNT.relief; this.hint = 5;
      for (const m of monsters) if (['roam', 'search', 'hunt', 'lurk', 'prowl', 'creep'].includes(m.state)) { m.be('roam'); m.target = null; m.goal = this.pick(); m.field = null; m.rest = 0; }
      return;
    }
    if (hunting) { this.hint = HUNT.hintEvery * 0.6; return; }
    if ((this.hint -= dt) > 0 || !prey.length || !free.length) return;
    this.hint = HUNT.hintEvery * (0.7 + rng() * 0.6);
    const p = prey[Math.floor(rng() * prey.length)], m = free[Math.floor(rng() * free.length)];
    m.goal = this.around(p.pos.x, p.pos.z, ...HUNT.hintOff); m.field = null; m.rest = 0; m.curious = true; m.time = 0;
  }
}
