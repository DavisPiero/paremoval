// The arcade's cameras: where they hang, what they can see, and the three marks only they can see. The marks are
// the code of the prize vault. Worked out when the building is finished, with dice of its own.
// No trigonometry here (generate.js says why): directions are kept as arrows of length 1.
import { seededRandom } from '../sim/math.js';

export const MARKS = ['star', 'moon', 'bell', 'fish', 'key', 'eye']; // what can be painted there, and stands on the vault's six buttons
export const CODE = 3, MOST = 8;    // marks in the code; cameras in a building
export const LENS = { tall: 0.727, wide: 1.09 }; // half the picture at 1 m: 72 degrees high, and at least 3:2 wide
export const SIZE = 0.84; const EDGE = 0.1;      // m: a mark; half a wall
const r4 = (v) => Math.round(v * 1e4) / 1e4 + 0;
const NAMES = { aGames: 'The games', aParty: 'Party room', aFloor: 'The main floor', aShow: 'The show stage', aStaff: 'Staff only', aPrizes: 'Prizes', aRepair: 'Repairs', aCorridor: 'Long corridor', aSecurity: 'Security', aFoyer: 'Foyer', kArcade: "Barnaby's Burrow", passage: 'Passage', shaft: 'The shaft' };
const plain = (r) => NAMES[r?.theme] || 'Store room';
// What a room is called. Two of a kind get a number, so "the fuse box is in Party room 2" is one place.
export const nameOfRoom = (level, id) => { const r = level.rooms.find((o) => o.id === id), name = plain(r), same = level.rooms.filter((o) => plain(o) === name); return same.length > 1 && r ? `${name} ${same.indexOf(r) + 1}` : name; };

// Where a point lands in a camera's picture: [across, up] from -1 to 1, or null if it is outside. slack: 1 is the whole picture.
export function inPicture(c, x, y, z, slack = 1) {
  const dx = x - c.pos[0], dy = y - c.pos[1], dz = z - c.pos[2], [fx, fy, fz] = c.to, far = dx * fx + dy * fy + dz * fz; if (far < 0.2) return null;
  const flat = Math.sqrt(fx * fx + fz * fz), rx = -fz / flat, rz = fx / flat; // to the right
  const u = (dx * rx + dz * rz) / far / LENS.wide, v = (dx * -rz * fy + dy * flat + dz * rx * fy) / far / LENS.tall;
  return Math.abs(u) <= slack && Math.abs(v) <= slack ? [u, v] : null;
}
// Is the line from a to b free of all these boxes?
function clear(boxes, a, b) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  for (const { lo, hi } of boxes) {
    let near = 0, far = 1;
    for (let k = 0; k < 3 && near <= far; k++) {
      if (Math.abs(d[k]) < 1e-9) { if (a[k] < lo[k] || a[k] > hi[k]) near = 2; continue; }
      const p = (lo[k] - a[k]) / d[k], q = (hi[k] - a[k]) / d[k]; near = Math.max(near, Math.min(p, q)); far = Math.min(far, Math.max(p, q));
    }
    if (near <= far) return false;
  }
  return true;
}
const about = (b) => { const grow = b.rot ? Math.max(b.size[0], b.size[2]) * 0.21 : 0; return { kind: b.kind, lo: b.pos.map((v, k) => v - b.size[k] / 2 - (k === 1 ? 0 : grow)), hi: b.pos.map((v, k) => v + b.size[k] / 2 + (k === 1 ? 0 : grow)) }; };

// Can somebody big walk from a doorway to where this chair stands? On squares of 0.3 m, in this room only. Room 0 is the entrance: he cannot come through there.
function walkUp(all, r, doors, x, z) {
  const G = 0.3, w = Math.floor(r.w / G), d = Math.floor(r.d / G), boxes = all.filter((b) => b.hi[1] > 0.35 && b.lo[1] < 1.8 && b.lo[0] < r.x + r.w && b.hi[0] > r.x && b.lo[2] < r.z + r.d && b.hi[2] > r.z), at = (c) => [r.x + ((c % w) + 0.5) * G, r.z + (Math.floor(c / w) + 0.5) * G];
  const free = Array.from({ length: w * d }, (_, c) => { const [a, b] = at(c); return !boxes.some((o) => a > o.lo[0] - 0.42 && a < o.hi[0] + 0.42 && b > o.lo[2] - 0.42 && b < o.hi[2] + 0.42); });
  const gates = doors.filter((o) => !o.crawl && !o.secret && o.a !== 0 && o.b !== 0 && (o.a === r.id || o.b === r.id)), stack = [], seen = new Set();
  free.forEach((ok, c) => { const [a, b] = at(c); if (ok && gates.some((o) => (o.pos[0] - a) ** 2 + (o.pos[2] - b) ** 2 < 0.8)) { stack.push(c); seen.add(c); } });
  while (stack.length) { const c = stack.pop(), [a, b] = at(c); if ((a - x) ** 2 + (b - z) ** 2 < 1) return true; const i = c % w; for (const [n, ok] of [[c - 1, i > 0], [c + 1, i < w - 1], [c - w, c >= w], [c + w, c + w < w * d]]) if (ok && free[n] && !seen.has(n)) { seen.add(n); stack.push(n); } }
  return false;
}

// Null: this building will not do (fewer than three rooms where a mark can be read, or nowhere to run for the power).
export function addCameras(seed, rooms, doors, out) {
  const rng = seededRandom((Math.imul(seed + 11, 0x27d4eb2f) ^ 0xca3e) >>> 0), all = out.boxes.map(about), desks = out.gear.filter((g) => g.kind === 'cams'), vault = out.gear.find((g) => g.kind === 'vault'), power = out.gear.find((g) => g.kind === 'fuse');
  const safe = new Set(desks.map((g) => g.room)); if (!vault || !power || safe.has(vault.room) || safe.has(power.room)) return null;
  if (desks.some((g) => (g.pos[0] - power.pos[0]) ** 2 + (g.pos[2] - power.pos[2]) ** 2 < 81)) return null; // a run, not a step
  if (!desks.every((g) => walkUp(all, rooms.find((r) => r.id === g.room), doors, g.pos[0] + g.face[0] * 0.95, g.pos[2] + g.face[1] * 0.95))) return null; // nobody sits out of his reach
  const watched = rooms.filter((r) => !r.den && !safe.has(r.id) && !['lift', 'entrance', 'secret', 'shaft'].includes(r.type) && r.w * r.d > 26).sort((a, b) => b.w * b.d - a.w * a.d || a.id - b.id).slice(0, MOST).sort((a, b) => a.id - b.id);
  const near = (r) => all.filter((b) => b.lo[0] < r.x + r.w && b.hi[0] > r.x && b.lo[2] < r.z + r.d && b.hi[2] > r.z);
  const cams = watched.map((r) => { // of its four corners the one that shows most
    const boxes = near(r); let best = null, most = -1;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const pos = [r4(r.x + r.w / 2 + sx * (r.w / 2 - 0.42)), r4(Math.min(r.h - 0.38, 3.05)), r4(r.z + r.d / 2 + sz * (r.d / 2 - 0.42))];
      const d = [r.x + r.w / 2 - sx * r.w * 0.1 - pos[0], 0.7 - pos[1], r.z + r.d / 2 - sz * r.d * 0.1 - pos[2]], long = Math.sqrt(d[0] ** 2 + d[1] ** 2 + d[2] ** 2), cam = { room: r.id, pos, to: d.map((v) => r4(v / long)) };
      let sees = 0; for (let x = r.x + 0.6; x < r.x + r.w - 0.4; x += 0.8) for (let z = r.z + 0.6; z < r.z + r.d - 0.4; z += 0.8) if (inPicture(cam, x, 1.2, z) && clear(boxes, pos, [x, 1.2, z])) sees++;
      if (sees > most) { most = sees; best = cam; }
    }
    return best;
  });
  // Every spot on a wall where a mark can be read from there.
  const spots = cams.map((c, cam) => {
    const r = rooms.find((o) => o.id === c.room), boxes = near(r), walls = boxes.filter((b) => b.kind === 'wall'), list = [];
    for (const [k, side] of [[0, -1], [0, 1], [2, -1], [2, 1]]) {
      const from = k === 0 ? r.z : r.x, to = k === 0 ? r.z + r.d : r.x + r.w, line = k === 0 ? (side < 0 ? r.x + EDGE : r.x + r.w - EDGE) : (side < 0 ? r.z + EDGE : r.z + r.d - EDGE);
      for (let a = from + 0.75; a < to - 0.7; a += 0.55) for (const y of [2, 1.55]) {
        const at = (u, v, off) => (k === 0 ? [line - side * off, y + v, a + u] : [a + u, y + v, line - side * off]), mid = at(0, 0, 0.03), dx = mid.map((v, i) => c.pos[i] - v), far = Math.sqrt(dx[0] ** 2 + dx[1] ** 2 + dx[2] ** 2), faces = (-side * dx[k]) / far;
        if (faces < 0.42 || far < 1.8 || faces / far < 0.075) continue;
        if (doors.some((d) => (d.pos[0] - mid[0]) ** 2 + (d.pos[2] - mid[2]) ** 2 < 1.96)) continue; // an open door would hide it
        if (doors.some((d) => { const [vx, vz] = [mid[0] - c.pos[0], mid[2] - c.pos[2]], t = Math.max(0, Math.min(1, ((d.pos[0] - c.pos[0]) * vx + (d.pos[2] - c.pos[2]) * vz) / (vx * vx + vz * vz))); return c.pos[1] + (y - 0.5 - c.pos[1]) * t < 2.45 && (c.pos[0] + vx * t - d.pos[0]) ** 2 + (c.pos[2] + vz * t - d.pos[2]) ** 2 < 1.69; })) continue; // nor may one stand in between
        const h = SIZE / 2, dots = [[0, 0], [-h, -h], [h, -h], [-h, h], [h, h], [0, h], [0, -h], [-h, 0], [h, 0]];
        if (!dots.every(([u, v]) => { const p = at(u, v, 0.03), q = at(u, v, -0.05); return inPicture(c, ...p, 0.86) && walls.some((b) => q.every((n, i) => n > b.lo[i] && n < b.hi[i])) && clear(boxes, c.pos, p); })) continue;
        list.push({ cam, room: c.room, pos: mid.map(r4), face: k === 0 ? [-side, 0] : [0, -side], size: SIZE, clear: faces / far });
      }
    }
    return list.sort((a, b) => b.clear - a.clear || a.pos[0] - b.pos[0] || a.pos[2] - b.pos[2]);
  });
  const able = spots.map((_, i) => i).filter((i) => spots[i].length); if (able.length < CODE) return null;
  const code = [], marks = [];
  for (let n = 0; n < CODE; n++) {
    const [i] = able.splice(Math.floor(rng() * able.length), 1), good = spots[i].slice(0, Math.max(1, Math.ceil(spots[i].length * 0.6))), { clear: _, ...spot } = good[Math.floor(rng() * good.length)];
    code.push(Math.floor(rng() * MARKS.length)); marks.push({ ...spot, no: n, what: code[n] });
  }
  // A shutter in every doorway of the two security rooms. A hole you crawl through has none: nothing big comes in there.
  const shutters = doors.filter((d) => !d.crawl && !d.secret && (safe.has(d.a) || safe.has(d.b))).map((d) => ({ rooms: [d.a, d.b].filter((id) => safe.has(id)), pos: [...d.pos], axis: d.axis, width: d.width, height: d.height }));
  const seat = (g) => [r4(g.pos[0] + g.face[0] * 0.95), r4(g.pos[2] + g.face[1] * 0.95)];
  return { cams, marks, code, shutters, desks: desks.map((g) => ({ gear: g, room: g.room, seat: seat(g) })), vault, power };
}
// The six buttons on the vault's door, in the order of MARKS, and the door itself. gear: the vault's.
export const vaultButtons = ({ pos: [x, , z], face: [fx, fz] }) => MARKS.map((_, k) => { const u = ((k % 3) - 1) * 0.32, y = k < 3 ? 1.5 : 1.18; return [x + fz * u + fx * 0.05, y, z - fx * u + fz * 0.05]; });
export const vaultDoor = ({ pos: [x, , z], face: [fx, fz] }) => ({ pos: [x - fx * 0.02, 1.01, z - fz * 0.02], size: fx ? [0.06, 1.84, 1.54] : [1.54, 1.84, 0.06] });
export const shutterBox = (s) => ({ pos: [s.pos[0], s.height / 2, s.pos[2]], size: s.axis === 'x' ? [0.12, s.height, s.width] : [s.width, s.height, 0.12] });
