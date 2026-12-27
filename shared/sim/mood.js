// How tense things are for one player. Nobody sees it: it decides what may happen to them (scares.js),
// how often (toy.js), how the building sounds (client core/unease.js) and how soon they are found (director.js).
//   calm -> uneasy -> tension -> either nothing at all, or danger -> relief -> calm
// Danger is only ever real: one of them is after you.
import { MOOD } from '../constants/horror.js';

const AFTER = ['notice', 'hunt', 'windup', 'charge', 'reach', 'gloat', 'emerge', 'lurk', 'taunt'];
const EVERY = 0.25; // s between two looks: nobody needs this sixty times a second

export class Mood {
  constructor(rng) { Object.assign(this, { rng, now: 'calm', time: 0, stay: this.pick(rng, 'calm'), pressure: 0, tired: 0, wait: rng() * EVERY, still: 0, since: 0, told: '' }); }
  pick(rng, mood) { const [a, b] = MOOD.stay[mood]; return a + rng() * (b - a); }
  // Nothing has built up yet: whatever sees them only looks.
  get easy() { return this.now === 'calm' || this.now === 'relief'; }
  go(mood) { if (this.now === mood) return; this.now = mood; this.time = 0; this.stay = this.pick(this.rng, mood); }
  // Something frightened them: size 1 is a face behind you, 0.3 a knock.
  fright(size) { this.tired = Math.min(1, this.tired + MOOD.tired[0] * size * 2); this.since = 0; }

  // True when it changed. calm: the first minutes, when they keep away.
  step(p, id, job, dt, force) {
    this.time += dt; this.since += dt;
    if ((this.wait -= dt) > 0) return false;
    this.wait += EVERY;
    const { grid, monsters, sim } = job, was = this.now, d = (m) => Math.hypot(m.x - p.pos.x, m.z - p.pos.z), safe = grid.inSafe(p.pos.x, p.pos.z);
    this.tired = Math.max(0, this.tired - (EVERY * MOOD.tired[0]) / MOOD.tired[1]);
    this.still = Math.hypot(p.vel.x, p.vel.z) < 0.6 ? this.still + EVERY : 0;
    const hunted = !(p.out > 0) && monsters.some((m) => m.target === id && AFTER.includes(m.state));
    const near = Math.min(99, ...monsters.filter((m) => m.y > -10 && !['dazed', 'trapped', 'snared'].includes(m.state)).map(d)), [spawnX, , spawnZ] = sim.level.spawn;
    const mates = [...sim.players].filter(([o, q]) => o !== id && !(q.out > 0)).map(([, q]) => Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z)), least = Math.min(99, ...mates);
    const want = safe || p.out > 0 ? 0 : MOOD.time[0] * Math.min(1, sim.tick / 60 / MOOD.time[1]) + MOOD.deep[0] * Math.min(1, Math.hypot(p.pos.x - spawnX, p.pos.z - spawnZ) / MOOD.deep[1])
      + (least > MOOD.alone[1] ? MOOD.alone[0] : 0) + MOOD.hurt * Math.max(0, 1 - p.health / job.healthMost()) + (p.push || p.carries || p.pace < 0.97 ? MOOD.loaded : 0) + (p.hide >= 0 ? MOOD.hiding : 0) + (this.still > 6 ? MOOD.still : 0)
      + MOOD.near[0] * Math.max(0, 1 - near / MOOD.near[1]) - this.tired;
    const gap = Math.max(0, Math.min(1, want)) - this.pressure;
    this.pressure += Math.sign(gap) * Math.min(Math.abs(gap), (gap > 0 ? MOOD.rise : MOOD.fall) * EVERY);
    if (force) this.go(force);
    else if (hunted) this.go('danger');
    else if (was === 'danger') { if (this.time > this.stay) { this.go('relief'); this.pressure *= 0.55; } }
    else if (safe) { if (was !== 'relief') this.go('calm'); }
    else if (this.time > this.stay) {
      if (was === 'relief') this.go('calm');
      else if (was === 'calm' && this.pressure > MOOD.uneasy) this.go('uneasy');
      else if (was === 'uneasy') { if (this.pressure > MOOD.tension) this.go('tension'); else if (this.pressure < MOOD.uneasy * 0.8) this.go('calm'); }
      else if (was === 'tension') { this.go(this.rng() < 0.5 ? 'calm' : 'uneasy'); this.tired = Math.min(1, this.tired + 0.15); } // it came to nothing. It often does
    }
    return this.now !== was;
  }
}
