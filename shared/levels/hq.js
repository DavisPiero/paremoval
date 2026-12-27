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
box(0, 'wood', -3, 3, 0.75, 3.05, -5.9, -5.82);
for (const y of [0.65, 3.05]) box(0, 'crate', -3.1, 3.1, y, y + 0.1, -5.9, -5.76);
for (const x of [-3.1, 3]) box(0, 'crate', x, x + 0.1, 0.75, 3.05, -5.9, -5.76);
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
put(0, 'sofa', 2, -4.6, 5.3); put(0, 'sofa', 1, -7.36, 4.62, 0.9); put(0, 'crateStack', 0, 7.1, 5.2); put(0, 'rack', 3, 7.3, -3.6);
box(0, 'rug', -6.1, -3.1, 0, 0.012, 3.0, 5.9); box(0, 'wood', -5.1, -4.1, 0.36, 0.42, 3.5, 4.05); for (const x of [-5.05, -4.21]) box(0, 'wood', x, x + 0.06, 0, 0.36, 3.55, 4.0);
box(0, 'metal', -6.52, -6.24, 0, 0.03, 5.36, 5.64); box(0, 'metal', -6.395, -6.365, 0.03, 1.72, 5.485, 5.515); // a standing lamp
// Somewhere to mend things, and somewhere to lose the paperwork.
put(0, 'workbench', 0, -4.9, -5.36, 0.3);
for (let i = 0; i < 3; i++) { box(0, 'enamel', 3.3 + i * 0.56, 3.83 + i * 0.56, 0, 1.32, -5.9, -5.3); for (let k = 0; k < 3; k++) { box(0, 'enamel', 3.33 + i * 0.56, 3.8 + i * 0.56, 0.06 + k * 0.42, 0.44 + k * 0.42, -5.3, -5.28); box(0, 'metal', 3.48 + i * 0.56, 3.65 + i * 0.56, 0.27 + k * 0.42, 0.29 + k * 0.42, -5.28, -5.255); } }
box(0, 'crate', 3.45, 3.95, 1.32, 1.62, -5.8, -5.4);
// What holds the roof up: three steel beams on posts, and the pipes along them.
for (const z of [-3.2, 0, 3.2]) { box(0, 'beam', -7.9, 7.9, 4.24, 4.29, z - 0.13, z + 0.13); box(0, 'beam', -7.9, 7.9, 4.29, 4.5, z - 0.025, z + 0.025); box(0, 'beam', -7.9, 7.9, 4.5, 4.55, z - 0.13, z + 0.13); }
for (const z of [-3.2, 3.2]) for (const s of [-1, 1]) { box(0, 'beam', s < 0 ? -7.9 : 7.68, s < 0 ? -7.68 : 7.9, 0, 4.24, z - 0.12, z + 0.12); box(0, 'concrete', s < 0 ? -7.9 : 7.6, s < 0 ? -7.6 : 7.9, 0, 0.3, z - 0.2, z + 0.2); }
for (const x of [-6.4, -2.1, 2.1, 6.4]) box(0, 'beam', x - 0.04, x + 0.04, 4.56, 4.66, -5.9, 5.9);
box(0, 'pipe', -7.5, -7.36, 3.98, 4.12, -5.9, 5.9); box(0, 'conduit', -7.24, -7.18, 4.02, 4.08, -5.9, 5.9);
// Painted on the floor: where the van backs in, and where to stand while it does.
for (const x of [2.05, 5.65]) box(0, 'line', x, x + 0.1, 0, 0.004, 1.2, 5.9); box(0, 'line', 2.05, 5.75, 0, 0.004, 1.1, 1.2);
for (let i = 0; i < 6; i++) box(0, 'line', 2.45 + i * 0.55, 2.72 + i * 0.55, 0, 0.004, 1.35, 1.75);

// Where you can sit: pos on the floor under you, seat: how high (m), face: which way you look.
const chairs = [[-4.6, 5.12, 0, -1, 0.48], [-7.16, 4.2, 1, 0, 0.48], [-7.16, 5.04, 1, 0, 0.48], [10.75, 2.42, 0, -1, 0.5], [11.65, 2.42, 0, -1, 0.5]].map(([x, z, fx, fz, seat]) => ({ pos: [x, 0, z], face: [fx, fz], seat }));
// The two who are always here (constants/errands.js). A post each to stand at: solid, and drawn by scenes/colleagues.js.
const staff = { hatch: { pos: [6.0, 0, -5.0], yaw: Math.PI }, norm: { pos: [6.95, 0, 2.15], yaw: Math.PI / 2 } };
for (const [id, { pos: [x, , z] }] of Object.entries(staff)) { box(0, 'hidden', x - 0.27, x + 0.27, 0, 2.7, z - 0.27, z + 0.27); spots.push({ id: `open:${id}`, pos: [x, 1.25, z] }); }

export const HQ = {
  id: 'hq', seed: 11, site: 'hq', spawn: [0, 0, 2.6], spawnYaw: 0, boxes, rooms, spots, chairs, staff, lockers: [],
  you: [12.35, 0, -0.1], keeper: [-6.95, 0, -0.2],
  doors: [{ a: 0, b: 1, pos: [8, 0, 0], axis: 'x', width: 2, height: 2.2, leaves: [] }, { a: 0, b: 2, pos: [3.9, 0, 6], axis: 'z', width: 3.8, height: DOOR, leaves: [] }],
  // Warm over the work, colder in the locker room, sodium orange behind the van.
  lamps: [[0, 4.22, -3.2, 0, 0xffb060, 0.62], [-4.3, 4.22, 0, 0, 0xffa850, 0.8], [3.9, 4.22, 3.2, 0, 0xffb868, 1], [-6.38, 1.98, 5.5, 0, 0xff8a3c, 0.3, 'shade'], [11, 3.12, 0, 1, 0xcfe6ff, 0.62, 'tube'], [3.9, 3.7, 11, 2, 0xff6a2c, 0.8, 'cage']].map(([x, y, z, room, color, power, shape]) => ({ pos: [x, y, z], room, on: true, steady: true, color, power, shape })),
  spots3d: [{ x: 0, y: 4.0, z: -5.3, r: 0.12, g: 1, b: 0.42, power: 16, range: 13, decay: 2 }], // the neon sign
};
