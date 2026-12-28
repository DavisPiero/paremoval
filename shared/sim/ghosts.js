// Glimpses. While the real one is not in the building (director.js) something is seen now and then, far off: it
// crosses an opening, or stands at the end of a corridor, walks into a room and is gone. It is never there.
// Ghosts are kept apart from job.monsters (job.ghosts), so nothing in the rules can hit, trap, hear or be hurt by one.
//   A ghost appears where nobody can see it, and it only ends where nobody can see it. Run at it, and it runs.
import { HORROR, RHYTHM } from '../constants/horror.js';
import { TICK_DT } from '../constants/game.js';
import { clearLine } from './interact.js';
import { eyeOf } from './math.js';
import { Monster } from './monsters.js';
import { inView } from './scares.js';
import { go } from './walk.js';

const between = (rng, [a, b]) => a + rng() * (b - a);

export class Ghosts {
  constructor(job) { Object.assign(this, { job, next: between(job.rng, RHYTHM.glimpse.first), n: 0 }); }
  eyes() { return [...this.job.sim.players.values()].filter((p) => !(p.out > 0)); }
  // Could anybody see something standing here, if they looked this way?
  hidden(x, z, all = this.eyes()) { const { sim } = this.job; return !all.some((p) => { const e = eyeOf(p); return clearLine(sim, e, { x, y: 1.75, z }) || clearLine(sim, e, { x, y: 0.7, z }); }); }

  step(allowed) {
    const { job } = this, dt = TICK_DT;
    const { cams } = job.places; // the arcade's: who stands in a camera's picture (m.posed) is moved by them
    for (const m of job.ghosts) { if (m.posed) continue; this.move(m); if (m.over && cams?.pins(m)) m.over = false; if (m.over && this.eyes().some((p) => inView(p, m.x, m.z, job.sim, 0.3))) m.over = false; } // somebody turned round just now
    if (job.ghosts.some((m) => m.over)) job.ghosts = job.ghosts.filter((m) => !m.over);
    if (!allowed || job.ghosts.some((m) => !m.posed || cams?.pins(m)) || job.horror <= 0 || (this.next -= dt * Math.min(2, job.horror * HORROR.encounters)) > 0) return;
    const list = this.eyes().filter((p) => p.hide < 0 && !p.dig); if (!list.length) { this.next = 2; return; }
    this.next = this.show(list[Math.floor(job.rng() * list.length)]) ? between(job.rng, RHYTHM.glimpse.every) : 0.4;
  }
  // Finds a doorway p can see, and a walk through it that begins and ends out of everybody's sight.
  show(p) {
    const { job } = this, { sim, rng } = job, all = this.eyes(), [near, far] = RHYTHM.glimpse.far, kind = job.kinds[Math.floor(rng() * job.kinds.length)], m = new Monster(50 + (this.n++ % 40), kind, 0, 0, rng), grid = job.gridOf(m);
    const doors = sim.level.doors.filter((d) => { const l = Math.hypot(d.pos[0] - p.pos.x, d.pos[2] - p.pos.z); return !d.crawl && !d.up && l > near + 0.5 && l < far && inView(p, d.pos[0], d.pos[2], sim, 0.62); }).sort(() => rng() - 0.5);
    for (const d of doors.slice(0, 2)) {
      const from = grid.near(d.pos[0], d.pos[2], 3); if (from < 0) continue;
      const steps = grid.field(from, this.steps), away = []; this.steps = steps;
      for (let c = 0; c < steps.length; c++) if (steps[c] > 2 && steps[c] < 27 && !(c % 2)) away.push(c);
      const dark = []; for (let i = 0; i < 40 && dark.length < 14 && away.length; i++) { const [c] = away.splice(Math.floor(rng() * away.length), 1), [x, z] = grid.at(c); if (this.hidden(x, z, all)) dark.push({ c, x, z, n: steps[c] }); }
      dark.sort((a, b) => a.n - b.n); if (dark.length < 2) continue;
      const path = (c) => { const out = []; for (let k = 0; k < 40 && c !== from; k++) { out.push(grid.at(c)); let next = c; for (const n of [c - 1, c + 1, c - grid.w, c + grid.w]) if (steps[n] >= 0 && steps[n] < steps[next]) next = n; if (next === c) break; c = next; } return out; };
      const still = m.is.still || rng() < 0.3, eye = p.pos;
      for (const b of dark.slice(0, 4)) for (const a of dark.slice(0, 9)) {
        if (a === b || Math.hypot(a.x - b.x, a.z - b.z) < 1.6) continue;
        const way = [...path(a.c), grid.at(from), ...path(b.c).reverse()], seen = way.filter(([x, z], i) => i % 2 === 0 && inView(p, x, z, sim, 0.5)), long = seen.length * 0.6;
        if (long < RHYTHM.glimpse.shows[0] || long > RHYTHM.glimpse.shows[1] || way.some(([x, z], i) => i % 3 === 0 && all.some((o) => Math.hypot(o.pos.x - x, o.pos.z - z) < near))) continue;
        if (still) { // it stands there, and nobody saw it come
          const [x, z] = seen[seen.length >> 1]; if (all.some((o) => inView(o, x, z, sim, 0.3))) continue;
          Object.assign(m, { x, z, mode: 'stand', yaw: Math.atan2(-(eye.x - x), -(eye.z - z)) });
        } else Object.assign(m, { x: a.x, z: a.z, mode: 'walk', yaw: Math.atan2(-(d.pos[0] - a.x), -(d.pos[2] - a.z)) });
        Object.assign(m, { ghost: true, state: 'stalk', by: d.pos, exit: [b.x, b.z], pace: Math.max(1.7, Math.min(4.2, long / 1.7)), seen: 0, bold: 0.5 + rng() * 1.1, age: 0, look: 0 });
        job.ghosts.push(m); return true;
      }
    }
    return false;
  }
  move(m) {
    const { job } = this, { sim } = job, grid = job.gridOf(m), dt = TICK_DT, all = this.eyes(), close = Math.min(99, ...all.map((p) => Math.hypot(p.pos.x - m.x, p.pos.z - m.z))); m.age += dt;
    if ((m.look -= dt) <= 0) { m.look = 0.1; m.gone = this.hidden(m.x, m.z, all); m.looked = all.some((p) => inView(p, m.x, m.z, sim, 0.55)); if (m.looked && !m.seen) for (const [id, p] of sim.players) if (inView(p, m.x, m.z, sim, 0.55)) job.mood.of(id).fright(0.5); }
    if (m.looked) m.seen += dt;
    const rushed = close < RHYTHM.glimpse.far[0]; if (rushed) m.hurry = true;
    if (m.mode === 'stand') {
      m.speed = 0; if (m.is.still) { m.frozen = !!m.looked; if (!m.looked && (m.seen > 0.2 || m.age > 14)) { m.over = true; return; } } // Barnaby: you looked away
      if (!m.looked && !rushed && m.age > 14 && !all.some((p) => inView(p, m.x, m.z, sim, 0))) { m.over = true; return; }
      if (!rushed && m.seen < (m.is.still ? 2.6 : m.bold)) return; // he does not like being stared at for long
      m.mode = 'leave'; m.frozen = false; if (m.is.still) m.hurry = true;
    }
    if (m.gone && (m.seen > 0 || m.mode === 'leave' || m.age > 9) && m.age > 0.3) { m.over = true; return; }
    if (m.mode === 'walk' && Math.hypot(m.by[0] - m.x, m.by[2] - m.z) < 0.7) m.mode = 'leave';
    // Somebody came along and can see where it was going: somewhere else then.
    if (m.mode === 'leave' && (m.wait = (m.wait || 0) - dt) <= 0 && !this.hidden(...m.exit, all)) {
      m.wait = 0.3; const steps = grid.field(grid.near(m.x, m.z), this.steps), near = all.sort((a, b) => Math.hypot(a.pos.x - m.x, a.pos.z - m.z) - Math.hypot(b.pos.x - m.x, b.pos.z - m.z))[0]; let best = null, least = 1e9; this.steps = steps;
      for (let i = 0; i < 260; i++) { const c = Math.floor(job.rng() * steps.length); if (steps[c] < 1 || steps[c] > 60) continue; const [x, z] = grid.at(c), toward = near ? (x - m.x) * (near.pos.x - m.x) + (z - m.z) * (near.pos.z - m.z) > 0 : false, cost = steps[c] + (toward ? 40 : 0); if (cost < least && this.hidden(x, z, all)) { least = cost; best = [x, z]; } }
      if (best) m.exit = best;
    }
    go(m, grid, m.mode === 'walk' ? [m.by[0], m.by[2]] : m.exit, m.hurry ? Math.max(8.4, m.is.run * 1.2) : m.pace, sim);
    if (m.age > 25 && !m.looked && !all.some((p) => inView(p, m.x, m.z, sim, 0))) m.over = true;
  }
}
