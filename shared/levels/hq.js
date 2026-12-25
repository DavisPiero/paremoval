// Headquarters: a garage with the contract board, the shop and the van, and a locker room
// where you change your look. Built by hand from the same box list as any building.
// spots: things E works on. What each does is in shared/sim/interact.js.
import { PIECES } from './furniture.js';

const boxes = [], T = 0.2;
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
  { id: 1, type: 'small', theme: 'changing', x: 8, z: -4, w: 7, d: 8, h: 3.6 },
];
for (const r of rooms) {
  box(r.id, 'floor', r.x, r.x + r.w, -0.2, 0, r.z, r.z + r.d);
  box(r.id, 'ceiling', r.x, r.x + r.w, r.h, r.h + 0.2, r.z, r.z + r.d);
}
const h = T / 2;
box(0, 'wall', -8 - h, 8 + h, -0.1, 4.9, -6 - h, -6 + h);
box(0, 'wall', -8 - h, 8 + h, -0.1, 4.9, 6 - h, 6 + h);
box(0, 'wall', -8 - h, -8 + h, -0.1, 4.9, -6 + h, 6 - h);
box(0, 'wall', 8 - h, 8 + h, -0.1, 4.9, -6 + h, -1.08);
box(0, 'wall', 8 - h, 8 + h, -0.1, 4.9, 1.08, 6 - h);
box(0, 'wall', 8 - h, 8 + h, 2.28, 4.9, -1.08, 1.08);
for (const z of [-1.08, 1]) box(0, 'trim', 7.87, 8.13, 0, 2.2, z, z + 0.08);
box(0, 'trim', 7.87, 8.13, 2.2, 2.28, -1.08, 1.08);
box(1, 'wall', 8 + h, 15 + h, -0.1, 3.7, -4 - h, -4 + h);
box(1, 'wall', 8 + h, 15 + h, -0.1, 3.7, 4 - h, 4 + h);
box(1, 'wall', 15 - h, 15 + h, -0.1, 3.7, -4 + h, 4 - h);

const spots = [];
// The contract board: three old monitors on a steel desk.
box(0, 'metal', -4.6, 4.6, 0, 0.85, -5.9, -5.1);
for (let i = 0; i < 3; i++) {
  const x = (i - 1) * 3;
  box(0, 'enamel', x - 0.85, x + 0.85, 0.95, 2.25, -5.88, -5.3);
  box(0, 'metal', x - 0.3, x + 0.3, 0.85, 0.95, -5.8, -5.4);
  spots.push({ id: `contract:${i}`, pos: [x, 1.6, -5.28] });
}
// The shop: goods on plinths down the west wall.
['battery', 'pockets', 'suit', 'boots', 'catalyst'].forEach((id, i) => {
  const z = -3.9 + i * 1.75;
  box(0, 'metal', -7.88, -6.98, 0, 0.9, z - 0.5, z + 0.5);
  box(0, 'enamel', -7.88, -7.76, 1.35, 2.05, z - 0.5, z + 0.5);
  spots.push({ id: `shop:${id}`, pos: [-7.4, 1.15, z] });
});
// The van, backed in, its tail towards you.
box(0, 'hazard', 2.6, 5.2, 0.45, 2.5, 2.9, 5.8);
box(0, 'metal', 2.5, 5.3, 0.3, 0.45, 2.75, 5.85);
box(0, 'pole', 2.7, 3.0, 0, 0.3, 3.2, 3.9); box(0, 'pole', 4.8, 5.1, 0, 0.3, 3.2, 3.9);
box(0, 'pole', 2.7, 3.0, 0, 0.3, 4.9, 5.6); box(0, 'pole', 4.8, 5.1, 0, 0.3, 4.9, 5.6);
box(0, 'metal', 2.75, 3.86, 0.6, 2.35, 2.84, 2.9); box(0, 'metal', 3.94, 5.05, 0.6, 2.35, 2.84, 2.9);
box(0, 'enamel', 3.5, 4.3, 2.5, 2.68, 3.2, 3.6);
spots.push({ id: 'van', pos: [3.9, 1.3, 2.84] });
// A corner to sit in and something to climb while you wait.
put(0, 'sofa', 2, -4.6, 5.3); put(0, 'crateStack', 0, 7.1, 5.2); put(0, 'crate', 0, 5.95, 5.2, 0.5); put(0, 'rack', 3, 7.3, -3.6);
box(0, 'ledge', 6.2, 7.9, 2.55, 2.8, 2, 4.4);

// The changing room. Each open locker changes one thing; you stand on the plinth.
['hat', 'eyes', 'hair', 'color'].forEach((id, i) => {
  const z = -2.7 + i * 1.8;
  box(1, 'metal', 14.3, 14.88, 0, 2.1, z - 0.6, z + 0.6);
  box(1, 'enamel', 14.24, 14.3, 0.1, 2, z - 0.55, z + 0.55);
  spots.push({ id: `dress:${id}`, pos: [14.2, 1.35, z] });
});
box(1, 'ledge', 10.9, 12.1, 0, 0.25, -3.7, -2.5);
put(1, 'bench', 0, 11.4, 3.55);

export const HQ = {
  id: 'hq', seed: 11, site: 'hq', spawn: [0, 0, 2.4], spawnYaw: 0, boxes, rooms, spots, lockers: [],
  mannequin: [11.5, 0.25, -3.1],
  doors: [{ a: 0, b: 1, pos: [8, 0, 0], axis: 'x', width: 2, height: 2.2, leaves: [] }],
  lamps: [[-4, 4.74, -2, 0], [4, 4.74, -2, 0], [-4, 4.74, 3, 0], [2, 4.74, 1.5, 0], [11.5, 3.54, -1, 1], [11.5, 3.54, 2, 1]].map(([x, y, z, room]) => ({ pos: [x, y, z], room, on: true })),
};
