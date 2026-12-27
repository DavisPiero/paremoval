// Everything that can happen to you while nobody hunts you. toy.js picks from this list.
//   when: the moods it belongs to. weight: how likely, against the others. rest: s before the same one again.
//   size: how much of a fright it is (see mood.js). hide: may happen in a locker. sites: only there. most: times in one building.
//   do(toy, id, p): makes it happen. Returns false if it can't be done here; then something else is tried.
// Nothing in here hurts anybody or blocks the way. Clients hear of it as ['trick', who, what, x, y, z, more].
import { WATCH } from '../constants/horror.js';
import { RELICS } from '../constants/weapons.js';
import { clearLine } from './interact.js';
import { eyeOf, gazeOf } from './math.js';

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Can p see something standing at x, z? near: how far from the middle of the view still counts (cosine).
export function inView(p, x, z, sim, near = 0.35) {
  if (p.hide >= 0 || p.out > 0) return false;
  const eye = eyeOf(p), g = gazeOf(p), dx = x - eye.x, dz = z - eye.z, d = Math.hypot(dx, dz) || 0.01;
  return (dx * g.x + dz * g.z) / d / Math.max(0.05, Math.hypot(g.x, g.z)) > near && (clearLine(sim, eye, { x, y: 1.7, z }) || clearLine(sim, eye, { x, y: 0.7, z }));
}
const all = (toy) => [...toy.job.sim.players.values()], seen = (toy, x, z, near = 0.1) => all(toy).some((p) => inView(p, x, z, toy.job.sim, near));
const pick = (list, rng) => list[Math.floor(rng() * list.length)];

// Rooms you could hear something from: through one door (or two), never the elevator, never yours.
function beside(toy, p, far = 1) {
  const { sim, grid } = toy.job, { rooms, doors } = sim.level, home = toy.roomAt(p.pos.x, p.pos.z); if (!home) return [];
  const out = new Set([home.id]); let edge = [home.id];
  for (let i = 0; i < far; i++) { const next = []; for (const d of doors) for (const [a, b] of [[d.a, d.b], [d.b, d.a]]) if (edge.includes(a) && !out.has(b)) { out.add(b); next.push(b); } edge = next; }
  out.delete(home.id);
  // Empty ones: what you hear in there must not be somebody of the crew.
  return rooms.filter((r) => out.has(r.id) && !grid.safe.some((s) => s.id === r.id) && !all(toy).some((q) => q.pos.x > r.x && q.pos.x < r.x + r.w && q.pos.z > r.z && q.pos.z < r.z + r.d));
}
const within = (r, rng, edge = 0.8) => [r.x + edge + rng() * Math.max(0, r.w - edge * 2), r.z + edge + rng() * Math.max(0, r.d - edge * 2)];
// A sound in an empty room near you.
const elsewhere = (what, { y = 1, far = 1, more = 0 } = {}) => (toy, id, p) => { const r = pick(beside(toy, p, far), toy.job.rng); if (!r) return false; const [x, z] = within(r, toy.job.rng); toy.tell(id, what, x, y, z, more); return true; };
// Something goes from one side of an empty room to the other.
const across = (what, y = 0) => (toy, id, p) => {
  const { rng } = toy.job, r = pick(beside(toy, p), rng); if (!r) return false;
  const long = r.w > r.d, u = 0.2 + rng() * 0.6, way = rng() < 0.5, a = way ? 0.8 : -0.8, from = long ? [way ? r.x + a : r.x + r.w + a, r.z + r.d * u] : [r.x + r.w * u, way ? r.z + a : r.z + r.d + a], span = Math.min(7, (long ? r.w : r.d) - 1.6) * (way ? 1 : -1);
  toy.tell(id, what, from[0], y, from[1], [from[0] + (long ? span : 0), from[1] + (long ? 0 : span), toy.job.monsters[0].kind]); return true;
};
// On the ceiling over your head, or in the walls.
const above = (what) => (toy, id, p) => { const r = toy.roomAt(p.pos.x, p.pos.z), { rng } = toy.job; if (!r || r.sky || r.h > 5.5) return false; const a = rng() * 6.283; toy.tell(id, what, p.pos.x + Math.cos(a) * 3, r.h + 0.2, p.pos.z + Math.sin(a) * 3, [p.pos.x - Math.cos(a) * 3, p.pos.z - Math.sin(a) * 3]); return true; };
// A screen near you does something by itself.
const screen = (what, ok) => (toy, id, p) => {
  const { sim, rng } = toy.job, list = (sim.level.screens || []).map((s, i) => [s, i]).filter(([s]) => ok(s) && Math.hypot(s.pos[0] - p.pos.x, s.pos[2] - p.pos.z) > 3 && Math.hypot(s.pos[0] - p.pos.x, s.pos[2] - p.pos.z) < 15 && clearLine(sim, eyeOf(p), { x: s.pos[0] + s.face[0] * 0.4, y: s.pos[1], z: s.pos[2] + s.face[1] * 0.4 }));
  if (!list.length) return false; const [s, i] = pick(list, rng); toy.tell(id, what, ...s.pos, [i, 5 + rng() * 4]); return true;
};
// Prints that were not there, from a doorway up to where you stand. Behind you, of course.
function prints(toy, id, p) {
  const { sim, grid } = toy.job, r = toy.roomAt(p.pos.x, p.pos.z), g = gazeOf(p); if (!r || p.pos.y > 0.2) return false;
  for (const d of sim.level.doors) {
    if (d.a !== r.id && d.b !== r.id) continue;
    const dx = d.pos[0] - p.pos.x, dz = d.pos[2] - p.pos.z, far = Math.hypot(dx, dz);
    if (far < 3 || far > 10 || dx * g.x + dz * g.z > 0 || !grid.open(d.pos[0] - (dx / far) * 0.6, d.pos[2] - (dz / far) * 0.6, p.pos.x, p.pos.z) || seen(toy, p.pos.x + dx * 0.4, p.pos.z + dz * 0.4)) continue;
    toy.tell(id, 'prints', d.pos[0], 0, d.pos[2], [p.pos.x + (dx / far) * 1.1, p.pos.z + (dz / far) * 1.1]); return true;
  }
  return false;
}

function lamps(toy, id, p) { // out, one room after another, towards you
  const { level } = toy.job.sim, r = toy.roomAt(p.pos.x, p.pos.z); if (!r) return false;
  const near = level.doors.filter((d) => d.a === r.id || d.b === r.id).map((d) => (d.a === r.id ? d.b : d.a)).filter((o) => !toy.job.grid.safe.some((s) => s.id === o)).slice(0, 2), list = [...near, r.id];
  list.forEach((room, i) => toy.queue.push({ wait: 0.01 + i * 1.15, go: () => toy.tell(id, 'dark', 0, 0, 0, [room, 5.5 - i * 1.15 + (i === list.length - 1 ? 1.2 : 0)]) }));
  return true;
}
export function knock(toy, id, p) { // three, on the nearest wall that is not in front of you. On your own locker, if you are in one
  if (p.hide >= 0) { const l = toy.job.sim.level.lockers[p.hide]; toy.tell(id, 'knock', l.front[0], 1.4, l.front[2]); return true; }
  const r = toy.roomAt(p.pos.x, p.pos.z); if (!r) return false;
  const g = gazeOf(p), to = (a) => Math.hypot(a[0] - p.pos.x, a[1] - p.pos.z), sides = [[r.x, p.pos.z], [r.x + r.w, p.pos.z], [p.pos.x, r.z], [p.pos.x, r.z + r.d]].filter(([x, z]) => (x - p.pos.x) * g.x + (z - p.pos.z) * g.z < 0.3).sort((a, b) => to(a) - to(b));
  if (!sides.length) return false;
  toy.tell(id, 'knock', sides[0][0], 1.4, sides[0][1]); return true;
}
export function door(toy, id, p, hard = false) { // one opens by itself, or falls shut behind you
  const near = toy.job.sim.leaves.filter((l) => { const d = Math.hypot(l.hx - p.pos.x, l.hz - p.pos.z); return d > 1.9 && d < 10 && (hard ? Math.abs(l.angle) > 0.35 : l.angle === 0) && !all(toy).some((o) => Math.hypot(l.hx - o.pos.x, l.hz - o.pos.z) < 1.9); });
  if (!near.length) return false;
  const l = pick(near, toy.job.rng); l.vel = hard ? -Math.sign(l.angle) * 6 : (toy.job.rng() < 0.5 ? 1 : -1) * 2.6; return true;
}
function ajar(toy, id, p) { // it was shut
  const { sim, rng } = toy.job, k = pick(sim.leaves.map((l, i) => i).filter((i) => { const l = sim.leaves[i], d = Math.hypot(l.hx - p.pos.x, l.hz - p.pos.z); return l.angle === 0 && l.vel === 0 && d > 3 && d < 16 && !all(toy).some((o) => Math.hypot(l.hx - o.pos.x, l.hz - o.pos.z) < 2.5) && !seen(toy, l.hx + l.ux * l.len * 0.5, l.hz + l.uz * l.len * 0.5); }), rng);
  if (k === undefined) return false;
  toy.tell(id, 'ajar', 0, 0, 0, k); sim.leaves[k].angle = (rng() < 0.5 ? 1 : -1) * (0.35 + rng() * 0.5); return true;
}
function moved(toy, id, p) { // something valuable is not where it was. Still in the same room, still within reach
  const { job } = toy, { view, rng } = job, ok = view.items.filter((i) => !i.by && i.slot < 0 && i.value > 0 && !RELICS[i.kind] && i.kind !== 'caught' && !job.bodies.has(i.id) && Math.hypot(i.x - p.pos.x, i.z - p.pos.z) < 18 && !all(toy).some((q) => Math.hypot(i.x - q.pos.x, i.z - q.pos.z) < 3) && !seen(toy, i.x, i.z));
  for (let n = 0; n < 4 && ok.length; n++) {
    const [item] = ok.splice(Math.floor(rng() * ok.length), 1), r = toy.roomAt(item.x, item.z), to = r && job.spots.findIndex(([x, , z]) => toy.roomAt(x, z) === r && Math.hypot(x - item.x, z - item.z) > 0.6 && !seen(toy, x, z) && !view.items.some((o) => Math.hypot(o.x - x, o.z - z) < 0.6));
    if (!r || to < 0) continue;
    const was = [item.x, item.y, item.z]; [item.x, item.y, item.z] = job.spots[to]; job.spots[to] = was; job.touch(); toy.tell(id, 'moved'); return true;
  }
  return false;
}

// ---- Seeing one ----
// The one that can show itself: on its feet, free, and nobody looking at it now.
const actor = (toy) => toy.job.monsters.filter((m) => ['roam', 'search'].includes(m.state) && !m.is.still && !m.is.airs && !m.pin && !all(toy).some((q) => flat(m, q.pos) < 7) && !seen(toy, m.x, m.z, 0))[0];
// At the end of what you can see, standing. Look again and it is gone.
export function watch(toy, id, p) {
  const { job } = toy, { sim, grid, rng } = job, m = actor(toy); if (!m || p.hide >= 0) return false;
  const eye = eyeOf(p), g = gazeOf(p), way = Math.hypot(g.x, g.z) || 1; let best = null, most = 0;
  for (let i = 0; i < 70; i++) {
    const [x, z] = job.somewhere(), dx = x - p.pos.x, dz = z - p.pos.z, d = Math.hypot(dx, dz); if (d < WATCH.far[0] || d > WATCH.far[1]) continue;
    const ahead = (dx * g.x + dz * g.z) / d / way; if (ahead > 0.55 && ahead < 1.01 && d < 14) continue; // it must not pop up in the middle of your picture
    if (all(toy).some((q) => Math.hypot(q.pos.x - x, q.pos.z - z) < WATCH.far[0]) || !clearLine(sim, eye, { x, y: 1.5, z }) || seen(toy, x, z, 0.5)) continue;
    // Best of all in a doorway or at the end of a corridor, a long way off.
    const score = d / WATCH.far[1] + (sim.level.doors.some((o) => Math.hypot(o.pos[0] - x, o.pos[2] - z) < 1.6) ? 0.6 : 0) + rng() * 0.3; if (score > most) { most = score; best = [x, z]; }
  }
  if (!best || grid.inSafe(...best)) return false;
  Object.assign(m, { target: id, put: best, then: 'stalk', game: 'watch', wait: 0.25, seen: 0, limit: WATCH.looked[0] + rng() * (WATCH.looked[1] - WATCH.looked[0]), goal: best, field: null, plan: null, sees: false, curious: false }); m.be('gone'); return true;
}
// It crosses an opening, far off, and is gone again.
export function cross(toy, id, p) {
  const { job } = toy, { sim, grid, rng } = job, m = actor(toy); if (!m || p.hide >= 0) return false;
  const hidden = (x, z) => !grid.inSafe(x, z) && !seen(toy, x, z, -0.2);
  for (const d of sim.level.doors.filter((o) => { const far = Math.hypot(o.pos[0] - p.pos.x, o.pos[2] - p.pos.z); return far > 5 && far < 17 && inView(p, o.pos[0], o.pos[2], sim, 0.75); }).sort(() => rng() - 0.5).slice(0, 4)) {
    const nx = d.axis === 'x' ? Math.sign(d.pos[0] - p.pos.x) : 0, nz = d.axis === 'x' ? 0 : Math.sign(d.pos[2] - p.pos.z); // straight on through it
    for (const deep of [1.3, 2.2, 3.2]) for (const span of [1.9, 2.8]) {
      const x = d.pos[0] + nx * deep, z = d.pos[2] + nz * deep, s = rng() < 0.5 ? 1 : -1, a = [x + nz * span * s, z + nx * span * s], b = [x - nz * span * s, z - nx * span * s];
      if (!grid.open(...a, ...b) || grid.g[grid.cell(...a)] || !hidden(...a) || !hidden(...b) || !inView(p, x, z, sim, 0.6)) continue;
      Object.assign(m, { target: id, put: a, then: 'stalk', game: 'cross', wait: 0.25, goal: b, field: null, plan: null, sees: false, curious: false, yaw: Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])) }); m.be('gone'); return true;
    }
  }
  return false;
}

const LOW = ['calm', 'uneasy'], MID = ['uneasy', 'tension'], ANY = ['calm', 'uneasy', 'tension'], HIGH = ['tension'];
export const SCARES = [
  // Hardly anything. Is that the building, or not?
  { id: 'drop', when: ANY, weight: 3, rest: 90, size: 0.2, do: elsewhere('drop', { far: 2, y: 0.4 }) },
  { id: 'ajar', when: ANY, weight: 3, rest: 120, size: 0.1, do: ajar },
  { id: 'moved', when: ANY, weight: 3, rest: 150, size: 0.1, do: moved },
  { id: 'cry', when: ANY, weight: 2, rest: 160, size: 0.3, do: (toy, id) => { const m = toy.job.monsters.find((o) => o.y > -10 && !['dazed', 'trapped', 'snared'].includes(o.state)); if (!m) return false; toy.tell(id, 'cry', m.x, 1.5, m.z, m.kind); return true; } }, // where it really is
  // Somebody is here.
  { id: 'pace', when: MID, weight: 4, rest: 110, size: 0.4, do: across('pace') },
  { id: 'drag', when: MID, weight: 3, rest: 160, size: 0.4, do: across('drag', 0.2) },
  { id: 'door', when: MID, weight: 2.5, rest: 120, size: 0.4, do: door },
  { id: 'knock', when: MID, weight: 2, rest: 140, size: 0.4, hide: true, do: knock },
  { id: 'steps', when: MID, weight: 3, rest: 150, size: 0.4, do: (toy, id) => { toy.tell(id, 'steps', 0, 0, 0, 5 + toy.job.rng() * 5); return true; } }, // somebody walks when you walk
  { id: 'watch', when: ANY, weight: 4, rest: 130, size: 0.6, do: watch },
  { id: 'cross', when: MID, weight: 5, rest: 140, size: 0.6, do: cross },
  // Right here.
  { id: 'lungs', when: HIGH, weight: 3, rest: 180, size: 0.5, hide: true, do: (toy, id, p) => { const d = toy.job.sim.level.doors.map((o) => [Math.hypot(o.pos[0] - p.pos.x, o.pos[2] - p.pos.z), o]).filter(([far]) => far > 1.5 && far < 9).sort((a, b) => a[0] - b[0])[0]; if (!d) return false; toy.tell(id, 'lungs', d[1].pos[0], 1.5, d[1].pos[2], 3.5 + toy.job.rng() * 3); return true; } },
  { id: 'ear', when: HIGH, weight: 1.5, rest: 300, size: 0.7, most: 2, do: (toy, id) => { toy.tell(id, 'ear'); return true; } },
  { id: 'lamps', when: HIGH, weight: 2.5, rest: 220, size: 0.7, most: 2, do: lamps },
  { id: 'hush', when: MID, weight: 4, rest: 110, size: 0.5, do: (toy, id) => toy.silence(id) },
  // Only there.
  { id: 'ring', when: LOW, weight: 5, rest: 400, size: 0.4, most: 1, sites: ['house'], do: elsewhere('ring', { far: 2 }) },
  { id: 'overhead', when: MID, weight: 5, rest: 240, size: 0.4, sites: ['house', 'theatre'], do: above('overhead') },
  { id: 'flatline', when: MID, weight: 5, rest: 300, size: 0.4, most: 2, sites: ['hospital'], do: elsewhere('flatline') },
  { id: 'prints', when: MID, weight: 5, rest: 200, size: 0.5, sites: ['hospital', 'snow', 'house', 'graveyard'], do: prints },
  { id: 'hook', when: MID, weight: 5, rest: 220, size: 0.4, sites: ['construction'], do: elsewhere('hook', { y: 3 }) },
  { id: 'brown', when: LOW, weight: 4, rest: 260, size: 0.4, sites: ['construction', 'ship', 'tunnel'], do: (toy, id, p) => { const r = toy.roomAt(p.pos.x, p.pos.z), list = [r, ...beside(toy, p)].filter(Boolean); toy.tell(id, 'brown', p.pos.x, 3, p.pos.z); for (const o of list.slice(0, 4)) toy.tell(id, 'dark', 0, 0, 0, [o.id, 1.6, 1]); return true; } },
  { id: 'train', when: MID, weight: 5, rest: 420, size: 0.6, most: 1, sites: ['tunnel'], do: across('train') },
  { id: 'rail', when: LOW, weight: 5, rest: 200, size: 0.3, sites: ['tunnel'], do: across('rail') },
  { id: 'game', when: ANY, weight: 7, rest: 170, size: 0.4, sites: ['arcade'], do: screen('game', (s) => !s.set) },
  { id: 'set', when: ANY, weight: 5, rest: 200, size: 0.4, sites: ['theatre', 'ship'], do: screen('set', () => true) },
  { id: 'clap', when: MID, weight: 5, rest: 420, size: 0.6, most: 1, sites: ['theatre'], do: elsewhere('clap', { far: 2 }) },
  { id: 'rattle', when: MID, weight: 6, rest: 200, size: 0.4, sites: ['museum', 'underworld'], do: elsewhere('rattle') },
  { id: 'case', when: LOW, weight: 4, rest: 400, size: 0.4, most: 1, sites: ['museum'], do: elsewhere('case', { far: 2 }) },
  { id: 'toll', when: ANY, weight: 5, rest: 420, size: 0.5, most: 1, sites: ['graveyard'], do: elsewhere('toll', { far: 2, y: 6 }) },
  { id: 'digging', when: MID, weight: 5, rest: 240, size: 0.5, sites: ['graveyard', 'snow'], do: elsewhere('digging', { y: 0.1 }) },
  { id: 'organ', when: ANY, weight: 5, rest: 420, size: 0.4, most: 2, sites: ['fair'], do: elsewhere('organ', { far: 2 }) },
  { id: 'laugh', when: MID, weight: 5, rest: 220, size: 0.5, sites: ['fair', 'arcade'], do: elsewhere('laugh') },
  { id: 'mayday', when: LOW, weight: 5, rest: 420, size: 0.4, most: 2, sites: ['snow', 'ship'], do: elsewhere('mayday', { far: 2 }) },
  { id: 'vents', when: MID, weight: 6, rest: 170, size: 0.5, sites: ['ship'], do: above('vents') },
  { id: 'chains', when: MID, weight: 5, rest: 200, size: 0.4, sites: ['underworld'], do: across('chains', 0.3) },
  { id: 'hymn', when: MID, weight: 5, rest: 360, size: 0.5, most: 2, sites: ['underworld', 'graveyard'], do: elsewhere('hymn', { far: 2 }) },
];
