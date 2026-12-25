// Headquarters: a garage with the contract board, the shop counter and the van behind a roller
// door, and a side room with your locker. Built by hand from the same box list as any building.
// spots: the three stations and the van. E works on them (shared/sim/interact.js); the
// screens they open are in client/src/ui/stations.js.
import { PIECES } from './furniture.js';

const boxes = [], T = 0.2, h = T / 2;
const box = (room, kind, x0, x1, y0, y1, z0, z1) => boxes.push({ kind, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0], room });
// A piece of furniture, turned in quarter turns, centred on x, z.
const put = (room, name, q, x, z, seed = 0.4) => {
  const turn = (u, v) => (q === 0 ? [u, v] : q === 1 ? [v, -u] : q === 2 ? [-u, -v] : [-v, u]);
  for (const [kind, x0, x1, y0, y1, z0, z1] of PIECES[name](() => seed).boxes) {
    const [ax, az] = turn(x0, z0), [bx, bz] = turn(x1, z1);
    box(room, kind, x + Math.min(ax, bx), x + Math.max(ax, bx), y0, y1, z + Math.min(az, bz), z + Math.max(az, bz));
  }
};

const rooms = [
  { id: 0, type: 'entrance', theme: 'garage', x: -8, z: -6, w: 16, d: 12, h: 4.8 },
  { id: 1, type: 'small', theme: 'changing', x: 8, z: -3, w: 6, d: 6, h: 3.2 },
  { id: 2, type: 'small', theme: 'bay', x: 1.1, z: 6, w: 5.6, d: 6, h: 3.8 },
];
for (const r of rooms) {
  box(r.id, 'floor', r.x, r.x + r.w, -0.2, 0, r.z, r.z + r.d);
  box(r.id, 'ceiling', r.x, r.x + r.w, r.h, r.h + 0.2, r.z, r.z + r.d);
}
// The garage. The south wall has the van's doorway in it, the east wall the locker room's.
const L = 2, R = 5.8, DOOR = 3.1; // the roller door
box(0, 'wall', -8 - h, 8 + h, -0.1, 4.9, -6 - h, -6 + h);
box(0, 'wall', -8 - h, L, -0.1, 4.9, 6 - h, 6 + h); box(0, 'wall', R, 8 + h, -0.1, 4.9, 6 - h, 6 + h); box(0, 'wall', L, R, DOOR, 4.9, 6 - h, 6 + h);
box(0, 'wall', -8 - h, -8 + h, -0.1, 4.9, -6 + h, 6 - h);
box(0, 'wall', 8 - h, 8 + h, -0.1, 4.9, -6 + h, -1.08); box(0, 'wall', 8 - h, 8 + h, -0.1, 4.9, 1.08, 6 - h);
box(0, 'wall', 8 - h, 8 + h, 2.28, 4.9, -1.08, 1.08);
for (const z of [-1.08, 1]) box(0, 'trim', 7.87, 8.13, 0, 2.2, z, z + 0.08);
box(0, 'trim', 7.87, 8.13, 2.2, 2.28, -1.08, 1.08);
// Yellow posts, the rolled-up shutter in its drum, and the last slats hanging down.
for (const x of [L - 0.22, R]) box(0, 'hazard', x, x + 0.22, 0, DOOR, 5.8, 5.9);
box(0, 'metal', L - 0.25, R + 0.25, DOOR, DOOR + 0.55, 5.4, 5.9);
box(0, 'enamel', L, R, DOOR - 0.28, DOOR, 5.97, 6.03);
// The locker room.
box(1, 'wall', 8 + h, 14 + h, -0.1, 3.3, -3 - h, -3 + h); box(1, 'wall', 8 + h, 14 + h, -0.1, 3.3, 3 - h, 3 + h); box(1, 'wall', 14 - h, 14 + h, -0.1, 3.3, -3 + h, 3 - h);
// The van's bay.
box(2, 'wall', 1.1 - h, 1.1 + h, -0.1, 3.9, 6 + h, 12 - h); box(2, 'wall', 6.7 - h, 6.7 + h, -0.1, 3.9, 6 + h, 12 - h); box(2, 'wall', 1.1 - h, 6.7 + h, -0.1, 3.9, 12 - h, 12 + h);

const spots = [];
// Contracts: papers pinned to a wooden board (drawn in client/src/scenes/hq.js).
box(0, 'wood', -2.1, 2.1, 0.75, 3.05, -5.9, -5.82);
for (const y of [0.65, 3.05]) box(0, 'crate', -2.2, 2.2, y, y + 0.1, -5.9, -5.76);
for (const x of [-2.2, 2.1]) box(0, 'crate', x, x + 0.1, 0.75, 3.05, -5.9, -5.76);
spots.push({ id: 'open:board', pos: [0, 1.75, -5.8] });
// The shop: a counter you stand at, and shelves behind it.
box(0, 'wood', -6.3, -5.55, 0, 0.98, -2.5, 2.1); box(0, 'crate', -6.4, -5.45, 0.98, 1.06, -2.6, 2.2);
for (const y of [0.7, 1.35, 2]) box(0, 'metal', -7.9, -7.5, y, y + 0.05, -2.4, 2);
for (const z of [-2.45, 2]) box(0, 'metal', -7.9, -7.5, 0, 2.6, z, z + 0.05);
spots.push({ id: 'open:shop', pos: [-5.6, 1.2, -0.2] });
// Your locker: an open steel box. Its door is drawn, and swings.
box(1, 'metal', 13.3, 13.9, 0, 0.1, -0.5, 0.5); box(1, 'metal', 13.3, 13.9, 2.1, 2.2, -0.5, 0.5);
for (const z of [-0.5, 0.45]) box(1, 'metal', 13.3, 13.9, 0.1, 2.1, z, z + 0.05);
box(1, 'metal', 13.86, 13.9, 0.1, 2.1, -0.45, 0.45);
for (const z of [-2.04, -1.02, 1.02, 2.04]) box(1, 'enamel', 13.3, 13.9, 0, 2.2, z - 0.5, z + 0.5);
spots.push({ id: 'open:locker', pos: [13.28, 1.3, 0] });
put(1, 'bench', 0, 11.2, 2.5); put(1, 'crate', 0, 9, -2.3, 0.5);
// The van, backed up to the roller door so only its tail shows.
box(2, 'hazard', 2.7, 5.1, 0.5, 2.6, 6.35, 10.6); box(2, 'metal', 2.6, 5.2, 0.34, 0.5, 6.2, 10.7);
for (const x of [2.72, 4.78]) for (const z of [7, 9.6]) box(2, 'pole', x, x + 0.3, 0, 0.34, z, z + 0.7);
spots.push({ id: 'van', pos: [3.9, 1.4, 6.33] });
// A corner to sit in and something to climb while you wait.
put(0, 'sofa', 2, -4.6, 5.3); put(0, 'crateStack', 0, 7.1, 5.2); put(0, 'rack', 3, 7.3, -3.6);

export const HQ = {
  id: 'hq', seed: 11, site: 'hq', spawn: [0, 0, 2.6], spawnYaw: 0, boxes, rooms, spots, lockers: [],
  you: [12.35, 0, -0.1], keeper: [-6.95, 0, -0.2],
  doors: [{ a: 0, b: 1, pos: [8, 0, 0], axis: 'x', width: 2, height: 2.2, leaves: [] }, { a: 0, b: 2, pos: [3.9, 0, 6], axis: 'z', width: 3.8, height: DOOR, leaves: [] }],
  lamps: [[0, 4.74, -4, 0], [-4.6, 4.74, -0.2, 0], [3.9, 4.74, 3.4, 0], [11, 3.14, 0, 1], [3.9, 3.74, 11, 2]].map(([x, y, z, room]) => ({ pos: [x, y, z], room, on: true })),
};
