// Fire-stop foam. A gob that reaches a doorway swells until it fills it; anywhere else it leaves a
// low, sticky lump. Nobody sees or shoots through a full plug. You can wade through, slowly. A
// monster goes round if that is not much further, and otherwise stands there tearing at it.
// The list is part of the view (view.foam) and hangs on the sim too, because it slows your steps:
// { id, x, y, z, axis, w, h, d, low, stage }. axis: which way you walk through it. stage: 4 whole .. 1 nearly gone.
import { TICK_DT } from '../constants/game.js';
import { FOAM } from '../constants/weapons.js';

const half = (f) => (f.axis === 'z' ? [f.w / 2, f.d / 2] : [f.d / 2, f.w / 2]);
export function foamAt(list, x, y, z, fat = 0) {
  for (const f of list) { const [hx, hz] = half(f); if (Math.abs(x - f.x) < hx + fat && Math.abs(z - f.z) < hz + fat && y > f.y - 1.5 && y < f.y + f.h) return f; }
  return null;
}
// How far along a line the first full plug is. From inside one you can see out.
export function foamRay(list, from, dir, max) {
  for (const f of list || []) {
    if (f.low) continue; const [hx, hz] = half(f); let near = -Infinity, far = Infinity;
    for (const [o, v, a, b] of [[from.x, dir.x, f.x - hx * 0.9, f.x + hx * 0.9], [from.y, dir.y, f.y, f.y + f.h], [from.z, dir.z, f.z - hz * 0.6, f.z + hz * 0.6]]) {
      if (Math.abs(v) < 1e-9) { if (o < a || o > b) far = -Infinity; continue; }
      const t0 = (a - o) / v, t1 = (b - o) / v; near = Math.max(near, Math.min(t0, t1)); far = Math.min(far, Math.max(t0, t1));
    }
    if (near > 0 && near <= far && near < max) max = near;
  }
  return max;
}
const canFill = (d, rooms) => !d.crawl && !d.secret && d.width < 2.4 && ![d.a, d.b].some((r) => rooms?.find((o) => o.id === r)?.type === 'lift');

export class Foam {
  constructor(job) { this.job = job; this.of = new Map(); this.n = 0; }
  get list() { return this.job.view.foam; }
  clear() { this.of.clear(); this.job.view.foam = this.job.sim.foam = []; }

  // The doorway a gob flies through on this stretch of its way, or lands next to. [door, how far] or null.
  doorway(from, dir, far) {
    const { level } = this.job.sim; let best = null;
    for (const d of level.doors || []) {
      if (!canFill(d, level.rooms)) continue;
      const base = d.up && from.y > d.up ? d.up : d.pos[1], z = d.axis === 'z', v = z ? dir.z : dir.x, t = Math.abs(v) < 1e-6 ? -1 : ((z ? d.pos[2] : d.pos[0]) - (z ? from.z : from.x)) / v;
      const side = z ? from.x + dir.x * t - d.pos[0] : from.z + dir.z * t - d.pos[2], y = from.y + dir.y * t - base;
      if (t >= 0 && t <= far + 0.45 && Math.abs(side) < d.width / 2 + 0.35 && y > -0.3 && y < d.height + 0.3 && (!best || t < best[1])) best = [d, t, base];
    }
    return best;
  }
  fill([d, , y]) {
    const { job } = this, was = this.list.find((f) => !f.low && Math.hypot(f.x - d.pos[0], f.z - d.pos[2]) < 0.3 && Math.abs(f.y - y) < 1);
    if (was) { Object.assign(this.of.get(was.id), { hp: 1, left: FOAM.holds }); was.stage = 4; job.touch(); } else this.add({ x: d.pos[0], y, z: d.pos[2], axis: d.axis, w: d.width, h: d.height, d: FOAM.deep, low: false }, FOAM.holds);
  }
  lump(x, y, z) { this.add({ x, y, z, axis: 'z', w: 1.4, h: 0.4, d: 1.4, low: true }, FOAM.lies); }
  add(f, left) {
    const { job } = this; if (this.list.length >= FOAM.most) this.drop(this.list[0]);
    f.id = ++this.n; f.stage = 4; this.list.push(f); this.of.set(f.id, { hp: 1, left });
    for (const g of Object.values(job.grids || {})) this.onto(g, [f]);
    job.arsenal.tell('foamSet', 'foam', f.x, f.y + f.h * 0.5, f.z); job.touch();
  }
  // Every size of monster has a floor of its own: a plug is in the way on each.
  onto(grid, list = this.list) { for (const f of list) if (!f.low && f.y < 1) { const [hx, hz] = half(f); grid.block(f.id, { x0: f.x - hx, x1: f.x + hx, z0: f.z - hz, z1: f.z + hz }); } }
  drop(f, how = 'foamRip') {
    const { job } = this; this.list.splice(this.list.indexOf(f), 1); this.of.delete(f.id); for (const g of Object.values(job.grids || {})) g.unblock(f.id);
    if (how) job.arsenal.tell(how, 'foam', f.x, f.y + f.h * 0.5, f.z); job.touch();
  }
  // much: share of a whole plug.
  wear(f, much) {
    const o = this.of.get(f.id); if (!o) return; o.hp -= much;
    if (o.hp <= 0) return this.drop(f);
    const stage = Math.ceil(o.hp * 4); if (stage !== f.stage) { f.stage = stage; this.job.arsenal.tell('foamRip', 'foam', f.x, f.y + f.h * 0.5, f.z); this.job.touch(); }
  }
  shot(x, y, z, hurt) { const f = foamAt(this.list, x, y, z, 0.12); if (f) this.wear(f, hurt / FOAM.tough); return f; }
  burst(x, y, z, wide) { for (const f of [...this.list]) if (Math.hypot(f.x - x, f.z - z) < wide && Math.abs(f.y - y) < 2.4) this.drop(f); }
  step() { for (const f of [...this.list]) if ((this.of.get(f.id).left -= TICK_DT) <= 0) this.drop(f); }

  // After a monster's own step: what foam lets it keep of that step. fx, fz: where it was before.
  hold(m, fx, fz) {
    m.foamed = Math.max(0, (m.foamed || 0) - TICK_DT);
    if (Math.hypot(m.x - fx, m.z - fz) > 1) return; // not walking: it came out of somewhere
    const f = this.list.length && foamAt(this.list, m.x, m.y, m.z, 0.3); let keep = m.foamed ? (m.is.heavy ? FOAM.coatHeavy : FOAM.coat) : 1;
    if (f) { keep = Math.min(keep, f.low ? FOAM.coat : 0.07); if (!f.low && !['reel', 'dazed', 'fake', 'snared', 'trapped'].includes(m.state)) this.wear(f, m.state === 'charge' ? 0.5 : TICK_DT / (m.is.heavy || m.is.charges ? FOAM.tears[2] : m.is.tall < 1.65 ? FOAM.tears[0] : FOAM.tears[1])); }
    if (keep < 1) { m.x = fx + (m.x - fx) * keep; m.z = fz + (m.z - fz) * keep; m.speed *= 1 - (1 - keep) * 0.12; }
  }
}
