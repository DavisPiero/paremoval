// Errands and hall passes. Miss Hatch and Norm (constants/errands.js) each want one odd thing at a
// time, out of a certain kind of place. Say yes and it is in the next building of that kind you go
// into. Bring it up in the elevator and hand it over at headquarters. All of it belongs to the crew,
// like the money, and is part of the job's view:
//   view.errands[who] = { id, state: 'offer' | 'taken' | 'got' | 'rest', met }
//   view.done: errands done this time round. view.questsDone: how many ever. view.passes: hall passes.
//   view.site.secret: 'shut' | 'open', in a building with a locked room (levels/secret.js).
import { ERRANDS, ERRAND_IDS, PASSES, SECRET, STAFF, STAFF_IDS } from '../constants/errands.js';
import { LOOT } from '../constants/goods.js';
import { RELICS } from '../constants/weapons.js';
import { SITES } from '../levels/sites.js';
import { inLift } from './interact.js';
import { seededRandom } from './math.js';

const STATES = ['offer', 'taken', 'got', 'rest'], count = (v, most) => (Number.isFinite(v) ? Math.max(0, Math.min(most, Math.floor(v))) : 0);

export class Errands {
  constructor(job, saved) {
    this.job = job; const { view } = job;
    view.passes = count(saved?.passes, PASSES.most); view.questsDone = count(saved?.questsDone, 1e6);
    view.done = Array.isArray(saved?.done) ? ERRAND_IDS.filter((id) => saved.done.includes(id)) : [];
    view.errands = Object.fromEntries(STAFF_IDS.map((who) => {
      const was = saved?.errands?.[who], known = Object.hasOwn(ERRANDS, was?.id) && ERRANDS[was.id].who === who && STATES.includes(was.state);
      return [who, { id: known ? was.id : null, state: known ? was.state : 'rest', met: was?.met === true }];
    }));
  }
  get save() { const { passes, questsDone, done, errands } = this.job.view; return { passes, questsDone, done, errands }; }

  // A new day: whoever has nothing going on wants something, if possible from a place on the board.
  newDay() {
    const { view, seed } = this.job, rng = seededRandom((seed * 31 + view.day * 7717 + 0x3e55) >>> 0), here = new Set(view.contracts.map((c) => c.site));
    for (const who of STAFF_IDS) {
      const e = view.errands[who], own = ERRAND_IDS.filter((id) => ERRANDS[id].who === who); if (e.state === 'taken' || e.state === 'got') continue;
      if (own.every((id) => view.done.includes(id))) view.done = view.done.filter((id) => !own.includes(id)); // all of it again: things get lost again
      const left = own.filter((id) => !view.done.includes(id)), near = left.filter((id) => here.has(ERRANDS[id].site)), list = near.length ? near : left;
      Object.assign(e, { id: list[Math.floor(rng() * list.length)], state: 'offer' });
    }
    this.steer();
  }
  // What somebody is waiting for is always on the board: a paper changes its address if it has to.
  steer() {
    const { view } = this.job, wanted = STAFF_IDS.map((who) => view.errands[who]).filter((e) => e.state === 'taken').map((e) => ERRANDS[e.id].site);
    for (const site of wanted) {
      if (SITES[site].special || view.contracts.some((c) => c.site === site)) continue; // those are always in the cabinet
      const k = [1, 3, 0, 2, 4].find((i) => i !== view.chosen && !wanted.includes(view.contracts[i].site)); if (k !== undefined) view.contracts[k].site = site;
    }
  }

  // Talking to one of them. Asked for by a screen, so nothing about it is taken on trust.
  order({ who, act }) {
    if (!Object.hasOwn(STAFF, who)) return;
    const { job } = this, { view } = job, e = view.errands[who], q = ERRANDS[e.id];
    if (act === 'meet' && !e.met) { e.met = true; if (who === 'hatch') view.passes = Math.min(PASSES.most, view.passes + PASSES.first); }
    else if (act === 'take' && e.state === 'offer') { e.state = 'taken'; this.steer(); }
    else if (act === 'drop' && e.state === 'taken') e.state = 'offer';
    else if (act === 'give' && e.state === 'got') {
      e.state = 'rest'; view.done.push(e.id); view.questsDone++;
      view.passes = Math.min(PASSES.most, view.passes + (q.pay.passes || 0)); view.money += q.pay.cash || 0; view.kits = Math.min(job.kitsMost, view.kits + (q.pay.kits || 0));
    } else return;
    job.touch();
  }

  // A building is being filled (job.stock). Everything here rolls its own dice, so the rest of it stays the same.
  stock(spots, price) {
    const { job } = this, { view, sim } = job, { site, seed } = view.stage, { secret, lift } = sim.level;
    for (const [k, who] of STAFF_IDS.entries()) {
      const e = view.errands[who], rng = seededRandom((Math.imul(seed + 7 + k * 101, 0x9e3779b1) ^ 0xe44a) >>> 0);
      if (e.state !== 'taken' || ERRANDS[e.id].site !== site) continue;
      // Somewhere nothing else is, not close to the elevator. If every place is taken: on the floor.
      const far = (p) => Math.hypot(p[0] - lift.spawn[0], p[2] - lift.spawn[2]), free = spots.filter((p) => view.items.every((i) => Math.hypot(i.x - p[0], i.y - p[1], i.z - p[2]) > 0.7)).sort((a, b) => far(b) - far(a));
      const cell = () => { const [x, z] = job.grid.at(job.cells[Math.floor(job.cells.length * (0.4 + 0.5 * rng()))]); return [x, 0.02, z]; };
      const at = free.length ? free[Math.floor(rng() * Math.ceil(free.length * 0.6))] : cell();
      Object.assign(job.leave(e.id, ...at), { quest: who });
    }
    if (!secret) return;
    const rng = seededRandom((Math.imul(seed + 5, 0x9e3779b1) ^ 0x10cd) >>> 0), places = [...secret.loot], take = () => places.splice(Math.floor(rng() * places.length), 1)[0], table = [...LOOT[site]].filter((t) => t[2] < 3);
    view.site.secret = 'shut'; sim.lock();
    if (rng() < SECRET.relic) { const ids = Object.keys(RELICS); job.leave(ids[Math.floor(rng() * ids.length)], ...take()); }
    for (let i = 0; i < SECRET.loot && places.length; i++) { const t = table[Math.floor(rng() * table.length)]; job.leave(t[0], ...take()).value = Math.max(10, Math.round((t[3] + rng() * (t[4] - t[3])) * price * SECRET.worth / 10) * 10); }
  }

  // E at the door of a locked room. From the inside it always opens.
  open(inside) {
    const { job } = this, { view, sim } = job, { secret } = sim.level;
    if (view.site?.secret !== 'shut' || (!inside && view.passes < 1)) return;
    if (!inside) view.passes--;
    view.site.secret = 'open'; sim.unlock();
    job.arsenal.tell('gear', 'secret', ...secret.door); job.places.lure(secret.door[0], secret.door[2], SECRET.loud, 2); job.touch();
  }
  // Going up: what came along? held: is it inside?
  home(aboard) {
    const { view } = this.job;
    for (const i of view.items) if (i.quest && view.errands[i.quest].state === 'taken' && aboard(i)) view.errands[i.quest].state = 'got';
  }
}
export const isAboard = (view, level, i) => (i.slot >= 0 ? !!view.cart && inLift(level.lift, view.cart.x, view.cart.z) : inLift(level.lift, i.x, i.z));
