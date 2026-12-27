// Decides how the monsters behave as a whole, so fear comes in waves. It always knows where
// you are; the monsters never do. All it may tell one of them is a rough area to look in.
//   calm    the first minutes: they keep away. Nobody is told when that is over
//   hunting they search with their own eyes and ears, helped by a vague hint now and then
//   relief  after a long chase they all go somewhere else for a while
// Beside that every player has a mood of their own (mood.js), and there is a list of things that may happen to them (toy.js, scares.js).
import { HUNT, TICK_DT } from '../constants/game.js';
import { HORROR, MOODS, WITS } from '../constants/horror.js';
import { yieldTo } from './monsters.js';
import { Mood } from './mood.js';
import { Toy } from './toy.js';

const flat = (m, p) => Math.hypot(m.x - p.pos.x, m.z - p.pos.z);

export class Director {
  constructor(job, danger) {
    Object.assign(this, { job, danger, calm: HUNT.calm[danger - 1] * (0.95 + job.rng() * 0.75), tension: 0, relief: 0, hint: 6, moods: new Map(), hid: new Map() });
    this.wits = Object.fromEntries(Object.entries(WITS).map(([k, v]) => [k, v[danger - 1]])); this.toy = new Toy(job);
  }
  of(id) { if (!this.moods.has(id)) this.moods.set(id, new Mood(this.job.rng)); return this.moods.get(id); }

  prey() { const { sim, grid } = this.job; return [...sim.players.values()].filter((p) => !(p.out > 0) && !grid.inSafe(p.pos.x, p.pos.z)); }
  // They stop holding back: time is up, or somebody shot one.
  wake() { this.relief = 0; if (this.calm <= 0) return; this.calm = 0; this.hint = 6 + this.job.rng() * 14; this.job.woke(); if (this.job.rng() < 0.3) this.toy.tell(0, 'howl'); }

  // Somewhere for a monster to wander to. Far from people while they are keeping away.
  pick() {
    const bait = this.bait();
    if (bait) return bait;
    const { job } = this, prey = this.prey();
    // Nobody is on edge: it keeps to its own side of the building, more or less.
    const early = this.calm > 0 || this.relief > 0, quiet = [...this.moods.values()].every((o) => o.now === 'calm' || o.now === 'relief');
    if (!prey.length || !(early || quiet)) return job.somewhere();
    let best = null, most = -1;
    for (let i = 0; i < (early ? 9 : 4); i++) { const c = job.somewhere(), d = Math.min(...prey.map((p) => Math.hypot(c[0] - p.pos.x, c[1] - p.pos.z))); if (d > most) { most = d; best = c; } }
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

  // Enough for now: they go somewhere else, and keep away for a while, unless somebody shoots or pulls the lever.
  rest(seconds) {
    this.tension = 0; this.relief = Math.max(this.relief, seconds); this.hint = Math.max(this.hint, seconds + this.job.rng() * 20);
    for (const m of this.job.monsters) if (['roam', 'search', 'hunt', 'lurk', 'prowl', 'creep'].includes(m.state)) { m.be('roam'); m.target = null; m.sees = false; m.goal = this.pick(); m.field = null; m.rest = 0; m.curious = false; }
  }
  step() {
    const { job } = this, { monsters, rng } = job, prey = this.prey(), dt = TICK_DT;
    for (const [id, p] of job.sim.players) { // told to the client only when it changes, or for the F3 panel now and then
      const mood = this.of(id), changed = mood.step(p, id, job, dt, job.force);
      if (changed && mood.now === 'relief' && monsters.every((m) => m.target === null || m.target === id)) this.rest(mood.stay * 0.8);
      if (changed || job.sim.tick % 120 === 0) this.toy.tell(id, 'mood', 0, 0, 0, [MOODS.indexOf(mood.now), Math.round(mood.pressure * 100), this.toy.last || '']);
    }
    if (!monsters.length) return;
    this.toy.step(); if (this.toy.hush) return; // nobody moves while it is quiet
    const free = monsters.filter((m) => m.state === 'roam' && !m.is.still);
    if (this.calm > 0) {
      if ((this.calm -= dt) <= 0) { this.calm = 1; this.wake(); }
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
      this.rest(HUNT.relief); return;
    }
    if (hunting) { this.hint = this.wits.hint * 0.6; return; }
    if ((this.hint -= dt) > 0 || !prey.length || !free.length) return;
    // Somebody who is only just getting over it is left alone. The more tense, the sooner.
    const soon = { calm: 0.6, uneasy: 0.9, tension: 1.4, danger: 1, relief: 0 }, able = [...job.sim.players].filter(([id, p]) => prey.includes(p) && soon[this.of(id).now]);
    if (!able.length) { this.hint = 4; return; }
    const [id, p] = able[Math.floor(rng() * able.length)], m = free[Math.floor(rng() * free.length)];
    this.hint = (this.wits.hint * (0.6 + rng() * 0.9)) / soon[this.of(id).now] / Math.max(0.05, HORROR.encounters);
    m.goal = this.around(p.pos.x, p.pos.z, ...this.wits.off); m.field = null; m.rest = 0; m.curious = true; m.time = 0;
  }
}
