// Decides whether one of them is in the building at all, so fear comes in waves. It always knows where you are;
// the monsters never do. All it may tell one of them is a rough area to look in.
//   first   nobody is here. Nothing but a glimpse of something (ghosts.js)
//   here    it has come in, far from everybody and out of sight, and it is after you. Long
//   away    after a long hunt, or a long chase, it slips out when nobody can see it, and there are only glimpses
//           again, for less than a minute. Shoot, or pull the lever, and it is back at once
// So one that is really there never sees you and does nothing. Beside that every player has a mood of their own
// (mood.js), and there is a list of things that may happen to them (toy.js, scares.js).
import { HUNT, TICK_DT } from '../constants/game.js';
import { HORROR, MOODS, RHYTHM, TALKS, WITS } from '../constants/horror.js';
import { yieldTo } from './monsters.js';
import { Ghosts } from './ghosts.js';
import { Mood } from './mood.js';
import { say } from './talk.js';
import { Toy } from './toy.js';

const flat = (m, p) => Math.hypot(m.x - p.pos.x, m.z - p.pos.z);
const between = (rng, [a, b]) => a + rng() * (b - a);
const HUNTS = ['notice', 'hunt', 'reach', 'windup', 'charge', 'creep', 'gloat', 'emerge'];

export class Director {
  // out: the ones that live here, and are not in yet.
  constructor(job, danger, out = []) {
    Object.assign(this, { job, danger, out, here: false, opening: true, time: 0, left: between(job.rng, RHYTHM.opening), chased: 0, parting: false, hint: 5, moods: new Map(), hid: new Map(), talk: { at: -99, bags: {}, last: {} }, mutter: between(job.rng, TALKS.dark) });
    this.wits = Object.fromEntries(Object.entries(WITS).map(([k, v]) => [k, Array.isArray(v) ? v[danger - 1] : v])); this.toy = new Toy(job); this.ghosts = new Ghosts(job);
  }
  of(id) { if (!this.moods.has(id)) this.moods.set(id, new Mood(this.job.rng)); return this.moods.get(id); }
  prey() { const { sim, grid } = this.job; return [...sim.players.values()].filter((p) => !(p.out > 0) && !grid.inSafe(p.pos.x, p.pos.z)); }

  // Seconds until it comes, 0 when it is here. Set it to 0 and it is here now (tests, pictures); to more, and it is out for so long.
  get calm() { return this.here ? 0 : this.left; }
  set calm(v) { if (v > 0) { if (this.here) { this.out.push(...this.job.monsters); this.job.monsters = []; this.here = false; } this.left = v; } else if (!this.here) this.come(); }

  // Somebody shot, or pulled the lever: it hears that wherever it is. Only the first seconds are nobody's.
  wake() { this.parting = false; if (!this.here) this.left = Math.min(this.left, Math.max(RHYTHM.woken, this.opening ? RHYTHM.opening[0] - this.time : 0)); }
  // In it comes, far from everybody, where nobody sees it, and starts looking.
  come() {
    const { job } = this, { sim, rng } = job, all = [...sim.players.values()]; this.here = true; this.opening = this.parting = false; this.chased = 0; this.left = between(rng, RHYTHM.hunting[this.danger - 1]); this.hint = 3 + rng() * 4;
    for (const m of this.out) {
      const grid = job.gridOf(m); let best = null, top = -1e9;
      for (let i = 0; i < 60; i++) { const [x, z] = job.somewhere(); if (grid.g[grid.cell(x, z)] || grid.den(x, z)?.barred) continue; const d = Math.min(60, ...all.map((p) => Math.hypot(p.pos.x - x, p.pos.z - z))), score = Math.min(d, RHYTHM.comes) + (this.ghosts.hidden(x, z) ? 30 : 0) + rng() * 3; if (score > top) { top = score; best = [x, z]; } }
      const [x, z] = job.places?.cams?.enter() || best || job.somewhere();
      Object.assign(m, { x, y: 0, z, target: null, sees: false, goal: null, plan: null, rest: 0, curious: false, rush: false, set: undefined, strength: m.most, sore: 0, took: 0, zapped: 0, fury: 0, shoveX: 0, shoveZ: 0, frozen: false, angry: false, leader: null, speed: 0, bored: null, hx: undefined }); m.aware.clear(); m.be('roam');
      job.monsters.push(m); if (m.is.airs) m.y = -30; else this.nudge(m);
    }
    this.out = []; job.stir(true);
  }
  // Could it be gone, and nobody the wiser?
  unseen(m) { return !this.job.places?.cams?.pins(m) && !['dazed', 'fake', 'snared', 'trapped'].includes(m.state) && !HUNTS.includes(m.state) && !['lurk', 'boo', 'scare', 'gone', 'tune', 'follow', 'prowl', 'reel', 'flee'].includes(m.state) && m.target === null && !m.curious && ![...this.job.sim.players.values()].some((p) => !(p.out > 0) && flat(m, p) < 9) && (m.y < -10 || this.ghosts.hidden(m.x, m.z)); }
  depart() {
    const { job } = this; for (const m of [...job.monsters]) if (this.unseen(m)) { job.monsters = job.monsters.filter((o) => o !== m); this.out.push(m); }
    if (job.monsters.length) return;
    this.here = this.parting = false; this.chased = 0; this.left = between(job.rng, RHYTHM.away[this.danger - 1]); this.ghosts.next = 3 + job.rng() * 6; job.stir(false);
  }

  // An idea where somebody is, never better than that.
  nudge(m) {
    const { rng } = this.job, able = this.prey(); if (!able.length) return;
    const p = able[Math.floor(rng() * able.length)]; m.be('roam'); m.goal = this.around(p.pos.x, p.pos.z, ...this.wits.off); m.rest = 0; m.curious = true; m.rush = false;
  }
  // Somewhere for a monster to wander to. Away from people when it is on its way out.
  pick() {
    if (!this.parting) return this.bait() || this.job.somewhere();
    const prey = this.prey(); let best = null, most = -1;
    for (let i = 0; i < 9; i++) { const c = this.job.somewhere(), d = Math.min(99, ...prey.map((p) => Math.hypot(c[0] - p.pos.x, c[1] - p.pos.z))); if (d > most) { most = d; best = c; } }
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
    for (let i = 0; i < 60; i++) { const c = this.job.somewhere(), d = Math.hypot(c[0] - x, c[1] - z), off = d < least ? least - d : d > most ? d - most : 0; if (off < miss) { miss = off; best = c; } if (!off) break; }
    return best;
  }

  step() {
    const { job } = this, dt = TICK_DT, { rng } = job; this.time += dt;
    for (const [id, p] of job.sim.players) { // told to the client only when it changes, or for the F3 panel now and then
      const mood = this.of(id), changed = mood.step(p, id, job, dt, job.force);
      if (changed || job.sim.tick % 120 === 0) this.toy.tell(id, 'mood', 0, 0, 0, [MOODS.indexOf(mood.now), Math.round(mood.pressure * 100), this.toy.last || '']);
    }
    const living = this.here ? job.monsters.length : this.out.length;
    this.ghosts.step(!this.here && living > 0 && this.left > 2);
    if (!living) { if (this.here) { this.here = false; this.left = 1e9; job.stir(false); } return; } // caught, all of them
    this.toy.step();
    if (!this.here) { if ((this.left -= dt * (this.opening ? 1 : job.places?.cams?.haste ?? 1)) <= 0) this.come(); return; } // in the arcade: how restless he is
    this.left -= dt; const { monsters } = job, prey = this.prey(), hunting = monsters.some((m) => HUNTS.includes(m.state));
    if (hunting) this.chased += dt; else if (!this.parting && (this.left <= 0 || this.chased > RHYTHM.chased)) this.parting = true;
    if (this.parting && job.sim.tick % 6 === 0) { this.depart(); if (!this.here) return; }
    // Two of them take turns: after a while the one that waited comes, and this one falls back.
    for (const m of monsters) if (m.state === 'hunt' && m.after > HUNT.turn) {
      const next = monsters.find((o) => o !== m && o.state === 'prowl' && o.target === m.target), p = job.sim.players.get(m.target);
      if (next && p && flat(m, p) > 2.5 && flat(next, p) < 20) { yieldTo(m, next, job); break; }
    }
    if (hunting) { this.hint = this.wits.hint * 0.5; return; }
    if ((this.mutter -= dt) <= 0) { this.mutter = between(rng, TALKS.dark); const m = monsters.find((o) => ['roam', 'search', 'wait'].includes(o.state) && o.y > -10 && !prey.some((p) => flat(o, p) < 7)); if (m) say(m, job, 'dark'); } // to nobody, from the dark
    if (this.parting || (this.hint -= dt) > 0) return;
    const free = monsters.filter((m) => m.state === 'roam' && !m.curious && m.y > -10); if (!free.length || !prey.length) { this.hint = 1; return; }
    this.nudge(free[Math.floor(rng() * free.length)]); this.hint = (this.wits.hint * (0.7 + rng() * 0.6)) / Math.max(0.05, HORROR.encounters);
  }
}
