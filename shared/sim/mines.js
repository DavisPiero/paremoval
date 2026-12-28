// Landmines, the company's kind: laid by hand, and set off by hand, all of yours at once. view.mines is
// how many the crew has in the bag, view.laid what lies about: [{ id, x, y, z, yaw, by }].
import { JOB } from '../constants/game.js';
import { MINE } from '../constants/weapons.js';
import { clearLine } from './interact.js';
import { hurting } from './monsters.js';

export class Mines {
  constructor(job) { this.job = job; this.n = 0; }
  lay(id, p) {
    const { job } = this, { view } = job;
    if (view.stage.kind !== 'site' || p.hide >= 0 || p.carriedBy || p.mode === 'climb' || p.ride) return;
    if (!view.mines) return job.say('No mines in the bag. The shop sells them.');
    if (view.laid.filter((t) => t.by === id).length >= JOB.mines) return job.say(`You have ${JOB.mines} down already. Press X to set them off.`);
    const at = job.spotAhead(p); if (!at) return job.say('No room for a mine here.');
    view.mines--; view.laid.push({ id: ++this.n, ...at, yaw: p.yaw, by: id }); job.arsenal.tell('mineSet', 'mine', at.x, at.y, at.z, id); job.touch();
  }
  // The switch. They go one after the other, too quick to count.
  blow(id, p) {
    const { job } = this, mine = job.view.laid.filter((t) => t.by === id && !t.hot); if (!mine.length) return;
    job.arsenal.tell('mineClick', 'mine', p.pos.x, p.pos.y + 1, p.pos.z, id);
    mine.forEach((t, i) => { t.hot = true; job.places.after(MINE.fuse + i * 0.14, () => this.bang(t)); });
  }
  bang(t) {
    const { job } = this, { view, sim, arsenal } = job, { x, y, z, by } = t, { wide } = MINE, from = { x, y: y + 0.5, z }; if (!view.laid.includes(t)) return;
    view.laid = view.laid.filter((o) => o !== t); job.touch(); arsenal.tell('mineBang', 'mine', x, y, z, by); arsenal.loud(x, y, z, MINE.loud, by);
    for (const m of job.monsters) {
      const dx = m.x - x, dz = m.z - z, d = Math.hypot(dx, dz) || 1e-3, k = 1 - (d / wide) ** 2;
      if (k <= 0 || m.ghost || Math.abs(m.y - y) > 2.5 || ['trapped', 'dazed', 'fake', 'aired', 'tune', 'gone'].includes(m.state) || !clearLine(sim, from, { x: m.x, y: m.y + m.is.tall * 0.5, z: m.z }, 0.3)) continue;
      const least = Math.min(m.strength, m.most * MINE.leaves), much = Math.min(m.strength - least, m.most * MINE.takes * (0.35 + 0.65 * k)); // badly hurt, never finished
      job.mood?.wake(); arsenal.hurt(m, 0, by, (dx / d) * MINE.throws * k, (dz / d) * MINE.throws * k); m.strength -= much; m.zapped = 0.25; hurting(m, much);
      if (m.state !== 'snared') { m.be('reel'); m.target = by; m.reelFor = MINE.reels * (m.is.heavy ? 0.7 : 1); }
    }
    for (const [id, p] of sim.players) {
      const dx = p.pos.x - x, dz = p.pos.z - z, d = Math.hypot(dx, dz) || 1e-3, k = 1 - (d / wide) ** 2;
      if (k <= 0 || Math.abs(p.pos.y - y) > 2 || p.hide >= 0 || p.dig || p.out > 0 || !clearLine(sim, from, { x: p.pos.x, y: p.pos.y + 0.8, z: p.pos.z })) continue;
      if (p.carriedBy) job.letGo(p.carriedBy); job.letGo(id); arsenal.fling(p, (dx / d) * MINE.flings * k, MINE.flings * (0.3 + 0.35 * k), (dz / d) * MINE.flings * k); job.harm(id, Math.round(MINE.hurts * k), 'A landmine');
    }
    for (const l of sim.leaves) { const dx = l.hx - x, dz = l.hz - z; if (Math.hypot(dx, dz) < wide) l.vel += 9 * (l.angle >= 0 ? 1 : -1); } // doors fly
    arsenal.foam.burst(x, y, z, wide * 0.8); job.places.struck(x, 1, z);
    for (const o of view.laid.filter((o) => Math.hypot(o.x - x, o.z - z) < 1.6 && !o.hot)) { o.hot = true; job.places.after(0.12, () => this.bang(o)); } // one sets off the next
  }
}
