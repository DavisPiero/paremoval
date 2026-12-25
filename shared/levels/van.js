// The back of the company van. You ride in it between headquarters and the job: a steel box
// with two benches and somebody else's rubbish. It drives towards -Z, whoever is driving.
const boxes = [], T = 0.1, W = 2.5, D = 5.2, H = 2.15;
const box = (kind, x0, x1, y0, y1, z0, z1) => boxes.push({ kind, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0], room: 0 });
const w = W / 2, d = D / 2;
box('floor', -w, w, -0.2, 0, -d, d);
box('ceiling', -w, w, H, H + 0.2, -d, d);
box('wall', -w - T, -w, -0.1, H + 0.1, -d, d); box('wall', w, w + T, -0.1, H + 0.1, -d, d);
box('wall', -w - T, w + T, -0.1, H + 0.1, -d - T, -d); box('wall', -w - T, w + T, -0.1, H + 0.1, d, d + T);
for (const k of [-1, 1]) { // benches, on legs
  const a = k < 0 ? -w : w - 0.5;
  box('wood', a, a + 0.5, 0.4, 0.48, -1.5, 1.9);
  for (const z of [-1.4, 1.7]) box('metal', a + 0.05, a + 0.45, 0, 0.4, z, z + 0.08);
}
for (const y of [0.85, 1.45]) box('metal', -w, -w + 0.32, y, y + 0.03, -d, -1.7); // shelves by the cab
box('crate', w - 0.75, w, 0, 0.7, -d, -d + 0.7); box('crate', w - 0.55, w - 0.05, 0.7, 1.15, -d + 0.05, -d + 0.55);
for (const z of [-0.85, 0.35, 1.5]) box('metal', -w, w, H - 0.06, H, z, z + 0.05); // roof ribs

export const VAN = {
  id: 'van', seed: 4, site: 'van', spawn: [0, 0, 0.9], seats: [[-0.35, 0], [0.35, 0], [-0.35, 0.9], [0.35, 0.9]], spawnYaw: 0,
  boxes, rooms: [{ id: 0, type: 'van', theme: 'van', x: -w, z: -d, w: W, d: D, h: H }], doors: [], lockers: [], spots: [],
  lamps: [{ pos: [0, H - 0.06, -0.3], room: 0, on: true }],
};
