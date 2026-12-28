// The cardboard monsters in the training room at headquarters (level.range, levels/hq.js). Hit one, or
// run into it, and it falls over; a few seconds later it stands up again. The rules know only which are
// down, so everybody sees the same: view.range, one number each: 0 stands, 1 or -1 fell towards +x or -x.
import { TICK_DT } from '../constants/game.js';
import { RANGE } from '../constants/range.js';

export class Range {
  constructor(job, cards) { this.job = job; this.cards = cards; this.left = cards.map(() => 0); job.view.range = cards.map(() => 0); }
  // How far along this stretch of its way a bolt meets a standing one. { t, n } or null.
  meets(from, dir, far) {
    let best = null;
    this.cards.forEach((c, n) => {
      if (this.job.view.range[n] || Math.abs(dir.x) < 1e-6) return;
      const t = (c.x - from.x) / dir.x, y = from.y + dir.y * t, z = from.z + dir.z * t;
      if (t >= 0 && t <= far && (!best || t < best.t) && Math.abs(z - c.z) < c.half + RANGE.miss && y > c.low - RANGE.miss && y < c.high + RANGE.miss) best = { t, n };
    });
    return best;
  }
  fell(n, way, by) {
    const { job } = this, c = this.cards[n]; if (job.view.range[n]) return;
    job.view.range[n] = way < 0 ? -1 : 1; this.left[n] = RANGE.lies;
    job.arsenal.tell('tock', n, c.x, (c.low + c.high) / 2, c.z, by); job.touch();
  }
  step() {
    const { view, sim } = this.job;
    this.cards.forEach((c, n) => {
      let near = null; for (const [id, p] of sim.players) if (Math.hypot(p.pos.x - c.x, p.pos.z - c.z) < RANGE.bump && p.pos.y < 1) near = [id, p];
      if (!view.range[n]) { if (near) this.fell(n, near[1].vel.x || near[1].pos.x - c.x, near[0]); return; }
      if (near) this.left[n] = Math.max(this.left[n], 1); // not while somebody stands on it
      if ((this.left[n] -= TICK_DT) <= 0) { view.range[n] = 0; this.job.touch(); }
    });
  }
}
