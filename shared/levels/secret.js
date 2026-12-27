// The locked room. About every second building has one, against the outside of one of its walls,
// behind a door that only a hall pass opens (shared/sim/errands.js). It is added when the building
// is finished, with dice of its own: without it the building would be exactly the same.
// Nothing you need is ever in there, and nothing that hunts goes in.
import { seededRandom } from '../sim/math.js';

export const SECRET_CHANCE = 0.55;  // of a building having one, if there is a wall for it
const W = 4.8, D = 4.4, H = 3;      // m: along the wall, away from it, high
const T = 0.2, h = T / 2, DOOR = { width: 1.4, height: 2.2 }, FRAME = 0.08;
const FULL = 915;                   // boxes: a building this full does without
const r4 = (v) => Math.round(v * 1e4) / 1e4 + 0;

// What it is. b(kind, u0, u1, y0, y1, v0, v1): u along the wall from the middle, v in from the door.
// Each gives back where the good things stand: [u, y, v]. The way in from the door stays free.
const INSIDE = {
  lounge(b) { // somebody's break room. The coffee is warm
    b('fabric', -1.05, 1.05, 0, 0.46, 3.55, 4.02); b('fabric', -1.05, 1.05, 0, 1, 4.02, 4.28); for (const s of [-1, 1]) b('fabric', s < 0 ? -1.27 : 1.05, s < 0 ? -1.05 : 1.27, 0, 0.7, 3.55, 4.28);
    b('wood', -0.5, 0.5, 0.36, 0.42, 2.45, 2.95); for (const s of [-0.45, 0.39]) b('wood', s, s + 0.06, 0, 0.36, 2.5, 2.9);
    b('game', -2.28, -1.62, 0, 1.95, 3.2, 4.28); b('marquee', -1.62, -1.58, 1.5, 1.85, 3.3, 4.18); b('metal', -1.62, -1.58, 0.25, 0.45, 3.45, 4.03); // drinks
    b('cabinet', 1.68, 2.28, 0, 0.9, 1.9, 3.9);
    return [[-0.28, 0.42, 2.7], [0.28, 0.42, 2.72], [1.98, 0.9, 2.2], [1.98, 0.9, 2.9], [1.98, 0.9, 3.6], [-0.5, 0.46, 3.72]];
  },
  lost(b) { // lost property: everything anybody ever dropped in here
    for (const s of [-1, 1]) for (const y of [0.35, 0.95, 1.55]) b('metal', s < 0 ? -2.28 : 1.83, s < 0 ? -1.83 : 2.28, y, y + 0.05, 1.85, 4.05);
    for (const s of [-1, 1]) for (const v of [1.8, 4.05]) b('metal', s < 0 ? -2.28 : 1.83, s < 0 ? -1.83 : 2.28, 0, 1.9, v, v + 0.05);
    b('wood', -1.15, 1.15, 0, 0.98, 3.3, 3.75); b('crate', -1.2, 1.2, 0.98, 1.05, 3.25, 3.8);
    return [[-2.05, 1, 2.3], [-2.05, 1, 3.4], [2.05, 1, 2.3], [2.05, 1, 3.4], [-0.6, 1.05, 3.5], [0.6, 1.05, 3.5]];
  },
  office(b) { // the manager's. He is out
    b('wood', -0.95, 0.95, 0.72, 0.78, 2.55, 3.3); for (const s of [-1, 1]) b('wood', s < 0 ? -0.93 : 0.5, s < 0 ? -0.5 : 0.93, 0, 0.72, 2.6, 3.25);
    b('fabric', -0.3, 0.3, 0, 0.48, 3.5, 3.88); b('fabric', -0.3, 0.3, 0, 1.25, 3.88, 4.0);
    for (let i = 0; i < 3; i++) b('enamel', 1.72, 2.28, 0, 1.2, 1.9 + i * 0.6, 2.47 + i * 0.6);
    b('hull2', -2.28, -1.6, 0, 0.9, 2.9, 3.7); b('gilt', -1.6, -1.56, 0.4, 0.55, 3.2, 3.4); // the safe
    return [[-0.6, 0.78, 2.85], [0, 0.78, 2.8], [0.6, 0.78, 2.85], [-1.94, 0.9, 3.3], [1.98, 1.2, 2.2], [1.98, 1.2, 3.35]];
  },
};

// rooms, doors and out (boxes, lamps...) are the finished building's. Returns what the rules and
// the screen need to know about the room, or null.
export function addSecret(seed, rooms, doors, out, lift) {
  const rng = seededRandom((Math.imul(seed + 3, 0x5bd1e995) ^ 0x4a11) >>> 0), wanted = rng() < SECRET_CHANCE;
  if (!wanted || out.boxes.length > FULL) return null;
  const places = [];
  for (const [i, wall] of out.boxes.entries()) {
    if (wall.kind !== 'wall' || wall.pos[1] - wall.size[1] / 2 > 0.1 || wall.size[1] < H) continue;
    const along = wall.size[0] > wall.size[2] ? 0 : 2, line = wall.pos[2 - along], from = wall.pos[along] - wall.size[along] / 2, to = wall.pos[along] + wall.size[along] / 2;
    if (Math.abs(wall.size[2 - along] - T) > 1e-6 || to - from < DOOR.width + 0.9) continue;
    for (const side of [-1, 1]) {
      const host = rooms.find((r) => r.id === wall.room), [near, far] = along === 0 ? [host.z, host.z + host.d] : [host.x, host.x + host.w];
      if (Math.abs(line - (side < 0 ? near : far)) > 1e-3 || host.den || ['entrance', 'lift', 'key', 'shaft'].includes(host.type)) continue;
      for (let at = from + DOOR.width / 2 + 0.4; at <= to - DOOR.width / 2 - 0.4 + 1e-6; at += 0.6) for (const shift of [0, 1.2, -1.2]) {
        const mid = at + shift, rect = (a0, a1, v0, v1) => { const p = [line + side * v0, line + side * v1].sort((p, q) => p - q); return along === 0 ? { x0: a0, x1: a1, z0: p[0], z1: p[1] } : { x0: p[0], x1: p[1], z0: a0, z1: a1 }; };
        const all = rect(mid - W / 2, mid + W / 2, 0.25, D), front = rect(at - 1.15, at + 1.15, -1.75, -h - 1e-3), hits = (a, b, gap = 0) => a.x0 < b.x1 + gap && a.x1 > b.x0 - gap && a.z0 < b.z1 + gap && a.z1 > b.z0 - gap;
        if (all.z1 > lift.z0 - 0.3) continue; // never beside the elevator
        if (rooms.some((r) => hits(all, { x0: r.x, x1: r.x + r.w, z0: r.z, z1: r.z + r.d }, r.type === 'lift' ? 0.4 : 0.25 - 1e-6))) continue;
        if ([...out.pits, ...out.hills, ...out.noGo].some((p) => hits(front, p, 0.3)) || doors.some((d) => hits(front, { x0: d.pos[0], x1: d.pos[0], z0: d.pos[2], z1: d.pos[2] }, 1.05)) || out.gear.some((g) => hits(front, { x0: g.pos[0], x1: g.pos[0], z0: g.pos[2], z1: g.pos[2] }, 0.3))) continue;
        if (out.boxes.some((b) => b !== wall && b.pos[1] + b.size[1] / 2 > 0.02 && b.pos[1] - b.size[1] / 2 < 2.3 && hits(front, { x0: b.pos[0] - b.size[0] / 2, x1: b.pos[0] + b.size[0] / 2, z0: b.pos[2] - b.size[2] / 2, z1: b.pos[2] + b.size[2] / 2 }))) continue;
        places.push({ i, wall, host, along, line, from, to, side, at, mid });
      }
    }
  }
  // Every place that is left stands in its own room; the room is drawn first, so long walls don't win.
  const hosts = [...new Set(places.map((p) => p.host.id))]; if (!hosts.length) return null;
  const home = hosts[Math.floor(rng() * hosts.length)], mine = places.filter((p) => p.host.id === home), { i, wall, host, along, line, from, to, side, at, mid } = mine[Math.floor(rng() * mine.length)];
  const id = rooms.length, kinds = Object.keys(INSIDE), what = kinds[Math.floor(rng() * kinds.length)], way = along === 0 ? 0 : 1;
  // Boxes by where along the wall (a) and how far out from it (v).
  const put = (room, kind, a0, a1, y0, y1, v0, v1) => {
    const p = [line + side * v0, line + side * v1], mids = [r4((a0 + a1) / 2), r4((p[0] + p[1]) / 2)], sizes = [r4(a1 - a0), r4(Math.abs(v1 - v0))];
    out.boxes.push({ kind, pos: way ? [mids[1], r4((y0 + y1) / 2), mids[0]] : [mids[0], r4((y0 + y1) / 2), mids[1]], size: way ? [sizes[1], r4(y1 - y0), sizes[0]] : [sizes[0], r4(y1 - y0), sizes[1]], room });
  };
  const place = (a, y, v) => (way ? [r4(line + side * v), y, r4(a)] : [r4(a), y, r4(line + side * v)]), l = at - DOOR.width / 2, r = at + DOOR.width / 2, top = wall.pos[1] + wall.size[1] / 2, a0 = mid - W / 2, a1 = mid + W / 2;
  // The doorway, cut out of the wall that is there.
  out.boxes.splice(i, 1);
  put(host.id, 'wall', from, l - FRAME, -h, top, -h, h); put(host.id, 'wall', r + FRAME, to, -h, top, -h, h); put(host.id, 'wall', l - FRAME, r + FRAME, DOOR.height + FRAME, top, -h, h);
  // Then the room: a skin of its own against that wall, three walls more, a floor and a ceiling.
  put(id, 'wall', a0 + h, l - FRAME, -h, H + h, h, T); put(id, 'wall', r + FRAME, a1 - h, -h, H + h, h, T); put(id, 'wall', l - FRAME, r + FRAME, DOOR.height + FRAME, H + h, h, T);
  put(id, 'wall', a0 - h, a0 + h, -h, H + h, h, D - h); put(id, 'wall', a1 - h, a1 + h, -h, H + h, h, D - h); put(id, 'wall', a0 - h, a1 + h, -h, H + h, D - h, D + h);
  put(id, 'floor', a0, a1, -T, 0, h, D); put(id, 'floor', l - FRAME, r + FRAME, -T, 0, 0, h); put(id, 'ceiling', a0, a1, H, H + T, h, D);
  for (const [b0, b1] of [[l - FRAME, l], [r, r + FRAME]]) put(host.id, 'trim', b0, b1, 0, DOOR.height, -h - 0.05, T + 0.04);
  put(host.id, 'trim', l - FRAME, r + FRAME, DOOR.height, DOOR.height + FRAME, -h - 0.05, T + 0.04);
  // Furniture keeps out of the way of the door, so it moves over if the door is not in the middle.
  const flip = at > mid ? -1 : 1, stuff = INSIDE[what]((kind, u0, u1, ...rest) => put(id, kind, mid + Math.min(u0 * flip, u1 * flip), mid + Math.max(u0 * flip, u1 * flip), ...rest));
  const rect = way ? { x: r4(Math.min(line, line + side * D)), z: r4(a0), w: D, d: W } : { x: r4(a0), z: r4(Math.min(line, line + side * D)), w: W, d: D };
  rooms.push({ id, type: 'secret', theme: 'secret', ...rect, h: H });
  doors.push({ a: host.id, b: id, pos: place(at, 0, 0), axis: way ? 'x' : 'z', width: DOOR.width, height: DOOR.height, leaves: [], secret: true });
  out.lamps.push({ pos: place(mid, r4(H - 0.35), 2.6), room: id, on: true, steady: true, color: 0xffb060, power: 0.75, shape: 'shade' });
  const face = way ? [side, 0] : [0, side]; // into the room
  return {
    room: id, host: host.id, what, line: Math.floor(rng() * 1000), face, width: DOOR.width, height: DOOR.height,
    door: place(at, 0, h * 0.4), solid: { pos: place(at, DOOR.height / 2, h * 0.4), size: way ? [0.12, DOOR.height, DOOR.width] : [DOOR.width, DOOR.height, 0.12] },
    reader: place(at + (DOOR.width / 2 + 0.3), 1.25, -h - 0.03), inner: place(at + (DOOR.width / 2 + 0.3), 1.25, T + 0.03), sign: place(mid, 1.95, D - h - 0.012),
    loot: stuff.map(([u, y, v]) => place(mid + u * flip, y, v)),
  };
}
