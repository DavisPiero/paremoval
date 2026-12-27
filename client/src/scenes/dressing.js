// What makes each kind of place itself: panelling and pictures, hung ceilings, bare studs, brick
// vaults, iron railings, and what people left behind. Only drawn, never solid, so everything here is
// flat to a surface (6 cm at most), under 8 cm high on the floor, or above everybody's head.
// It goes into the same meshes as the building, and has its own random numbers: layouts never change.
import * as THREE from 'three';
import { seededRandom } from '../../../shared/sim/math.js';

const HEAD = 2.45;
// A stretch of wall from floor to top, as seen from one room. put() hangs a box on it: u along, y up.
export function wallRun(b, room) {
  const thin = b.size[0] < b.size[2] ? 0 : 2, long = 2 - thin, low = b.pos[1] - b.size[1] / 2, high = Math.min(room.h, b.pos[1] + b.size[1] / 2);
  if (low > 0.1 || high < 2.4) return null;
  const middle = thin === 0 ? room.x + room.w / 2 : room.z + room.d / 2, side = Math.sign(middle - b.pos[thin]);
  const from = Math.max(b.pos[long] - b.size[long] / 2, long === 0 ? room.x : room.z) + 0.1, to = Math.min(b.pos[long] + b.size[long] / 2, long === 0 ? room.x + room.w : room.z + room.d) - 0.1;
  if (to - from < 0.5) return null;
  const face = b.pos[thin] + side * b.size[thin] / 2;
  return { thin, long, side, from, to, face, high, length: to - from, out: [], put(kind, u, y, w, h, deep, tilt = 0, off = 0) {
    const pos = [0, y, 0], size = [0, h, 0]; pos[long] = u; pos[thin] = face + side * (deep / 2 + off); size[long] = w; size[thin] = deep;
    this.out.push({ kind, pos, size, room: room.id, drawn: true, ...(tilt && { rot: thin === 0 ? [tilt, 0, 0] : [0, 0, tilt] }) });
  } };
}

const picture = (r, rnd, u, y, scratched) => {
  const w = 0.3 + rnd() * 0.35, h = 0.35 + rnd() * 0.35, t = (rnd() - 0.5) * (rnd() < 0.3 ? 0.5 : 0.1);
  r.put('frame', u, y, w, h, 0.03, t); r.put('canvas', u, y, w - 0.09, h - 0.09, 0.034, t); r.put('face', u, y + 0.02, w * 0.3, h * 0.36, 0.037, t);
  if (scratched) for (const a of [0.7, -0.6, 0.95]) r.put('chalk', u, y + 0.03, 0.006, h * 0.5, 0.039, a);
};
const WALLS = {
  house(r, rnd, n) {
    const step = r.length / Math.max(1, Math.round(r.length / 0.62)); // panelling to the hip
    for (let u = r.from + step / 2; u < r.to; u += step) { r.put('skirting', u - step / 2 + 0.03, 0.54, 0.06, 0.8, 0.026); r.put('skirting', u, 0.55, step * 0.62, 0.5, 0.012); }
    r.put('skirting', (r.from + r.to) / 2, 0.97, r.length, 0.07, 0.045);
    for (let u = r.from + 0.6 + rnd(); u < r.to - 0.4; u += 0.9 + rnd() * 2.6) if (rnd() < 0.75) picture(r, rnd, u, 1.65 + rnd() * 0.3, rnd() < 0.3);
    if (r.length > 2.2 && rnd() < 0.22) { const u = (r.from + r.to) / 2, y = 2.1; r.put('hole', u, y, 1.1, 1.1, 0.04); for (let k = 0; k < 4; k++) r.put('wood', u, y - 0.42 + k * 0.28, 1.4, 0.17, 0.055, (rnd() - 0.5) * 0.18); }
    if (n === 'marks') for (let y = 0.8, u = r.from + 0.3; y < r.high - 0.1; y += 0.07 + rnd() * 0.11) r.put('chalk', u, y, 0.1 + rnd() * 0.06, 0.008, 0.05); // a child's height, and it does not stop
  },
  hospital(r, rnd) {
    r.put('band', (r.from + r.to) / 2, 1.42, r.length + 0.2, 0.09, 0.008); r.put('band', (r.from + r.to) / 2, 1.28, r.length + 0.2, 0.03, 0.008);
    for (let u = r.from + rnd() * 2; u < r.to; u += 2.4 + rnd() * 3) { r.put('enamel', u, 1.72, 0.3, 0.42, 0.05); if (rnd() < 0.5) r.put('hole', u, 1.72, 0.22, 0.3, 0.054); }
    if (rnd() < 0.4) r.put('conduit', r.from + rnd() * r.length, r.high / 2, 0.05, r.high, 0.05);
  },
  construction(r, rnd) {
    const kind = rnd();
    if (kind < 0.62) { for (let u = r.from; u <= r.to; u += 0.6) r.put('stud', u, r.high / 2, 0.055, r.high, 0.055); for (const y of [0.03, 1.3, 2.5]) r.put('stud', (r.from + r.to) / 2, y, r.length, 0.055, 0.05); } else if (kind < 0.86) {
      for (let u = r.from + 0.6; u < r.to; u += 1.25) r.put('plastic', u, r.high / 2, 1.3, r.high - 0.1, 0.01 + rnd() * 0.02, (rnd() - 0.5) * 0.03); for (let u = r.from + 0.3; u < r.to; u += 1.2) r.put('hazard', u, r.high - 0.25, 0.14, 0.06, 0.036, rnd() - 0.5);
    } else r.put('hazard', (r.from + r.to) / 2, 1.05, r.length, 0.07, 0.012, (rnd() - 0.5) * 0.05);
  },
  tunnel(r, rnd) {
    for (let u = r.from + 0.2; u < r.to; u += 1.9) r.put('trim', u, r.high / 2, 0.34, r.high, 0.06);
    // The spring of the vault, all along where the wall meets the roof.
    for (const [down, out, a, w] of [[0.3, 0.1, 0.42, 0.62], [0.1, 0.38, 1.05, 0.72]]) if (r.high - down - w / 2 > HEAD - 0.32) {
      const pos = [0, r.high - down, 0], size = [0, w, 0]; pos[r.long] = (r.from + r.to) / 2; size[r.long] = r.length + 0.2; pos[r.thin] = r.face + r.side * out; size[r.thin] = 0.1;
      r.out.push({ kind: 'vault', pos, size, drawn: true, rot: r.thin === 0 ? [0, 0, -r.side * a] : [r.side * a, 0, 0] });
    }
    if (rnd() < 0.3) { const u = r.from + rnd() * r.length, way = rnd() < 0.5 ? 1 : -1; r.put('chalk', u, 1.5, 0.5, 0.025, 0.066, 0.05); for (const a of [0.7, -0.7]) r.put('chalk', u + way * 0.18, 1.5 + (a > 0 ? 1 : -1) * way * -0.06 * (r.thin === 0 ? -1 : 1), 0.2, 0.025, 0.066, a); } // arrows, and they disagree
    if (r.length > 1.6 && rnd() < 0.1) { const u = (r.from + r.to) / 2; r.put('hole', u, 0.9, 0.8, 1.1, 0.064); for (let k = 0; k < 14; k++) r.put('stone', u + (rnd() - 0.5) * 1.1, 0.35 + rnd() * 1.1, 0.2, 0.08, 0.075, rnd() - 0.5); }
  },
  arcade(r, rnd) {
    r.put('band', (r.from + r.to) / 2, 1.1, r.length + 0.2, 0.07, 0.008); r.put('gilt', (r.from + r.to) / 2, 1.2, r.length + 0.2, 0.03, 0.008);
    for (let u = r.from + 0.5 + rnd() * 2; u < r.to - 0.5; u += 1.8 + rnd() * 3) { const t = (rnd() - 0.5) * 0.16; r.put('paper', u, 1.75, 0.55, 0.78, 0.012, t); r.put(['game', 'game2', 'game3'][Math.floor(rnd() * 3)], u, 1.83, 0.47, 0.5, 0.016, t); r.put('paper', u, 1.83, 0.2, 0.2, 0.02, t + 0.785); } // posters, all of the same smile
    if (rnd() < 0.3) for (let u = r.from + 0.2; u < r.to; u += 0.28) { const y = 2.55 - Math.abs(Math.sin(u * 1.6)) * 0.22; if (y < r.high - 0.1) r.put(['game', 'gilt', 'game2'][Math.floor(rnd() * 3)], u, y, 0.13, 0.13, 0.012, 0.785); } // bunting from somebody's birthday
  },
  theatre(r, rnd) {
    const step = r.length / Math.max(1, Math.round(r.length / 1.15));
    for (let u = r.from + step / 2; u < r.to; u += step) { r.put('frame', u - step / 2 + 0.03, 1.72, 0.045, 1.2, 0.022); r.put('skirting', u, 0.55, step * 0.72, 0.62, 0.016); }
    for (let u = r.from + 0.5 + rnd() * 2; u < r.to - 0.4; u += 2 + rnd() * 3) if (rnd() < 0.7) { r.put('frame', u, 1.72, 0.62, 0.9, 0.03); r.put('paper', u, 1.72, 0.52, 0.8, 0.034); r.put('fabric', u, 1.82, 0.44, 0.46, 0.037); r.put('face', u, 1.86, 0.17, 0.24, 0.04); if (rnd() < 0.35) r.put('hole', u, 1.86, 0.19, 0.26, 0.043); } // tonight's star
  },
  museum(r, rnd) {
    r.put('frame', (r.from + r.to) / 2, 2.3, r.length, 0.04, 0.03);
    for (let u = r.from + 0.8 + rnd(); u < r.to - 0.6; u += 1.8 + rnd() * 2.2) { const w = 0.7 + rnd() * 0.5, h = 0.6 + rnd() * 0.4, y = 1.72, k = rnd(); r.put('gilt', u, y, w, h, 0.04); r.put('canvas', u, y, w - 0.1, h - 0.1, 0.044); if (k < 0.6) r.put('face', u + (rnd() - 0.5) * 0.2, y + 0.03, 0.16, 0.24, 0.047); else r.put('bone', u, y - 0.08, w * 0.5, 0.05, 0.047, rnd() - 0.5); r.put('paper', u + w / 2 + 0.14, 1.35, 0.13, 0.09, 0.012); if (rnd() < 0.14) for (const a of [0.7, 0.6, 0.8]) r.put('hole', u + a * 0.2 - 0.14, y, 0.02, h * 0.9, 0.05, a - 0.3); }
  },
  fair(r, rnd) {
    const n = Math.max(1, Math.round(r.length / 0.9)), w = r.length / n;
    for (let i = 0; i < n; i++) r.put('stripe', r.from + (i + 0.5) * w, r.high / 2, w * 0.5, r.high, 0.012);
    r.put('gilt', (r.from + r.to) / 2, 1.08, r.length + 0.2, 0.06, 0.03);
    for (let u = r.from + 0.15; u < r.to; u += 0.45) { const y = Math.min(r.high - 0.15, 2.72 - Math.abs(Math.sin(u * 1.4)) * 0.2); r.put(rnd() < 0.72 ? 'bulb' : 'hole', u, y, 0.05, 0.065, 0.05); } // a string of bulbs, some of them gone
    for (let u = r.from + 0.6 + rnd() * 2; u < r.to - 0.5; u += 2.2 + rnd() * 3) { r.put('paper', u, 1.72, 0.56, 0.8, 0.016); r.put('hole', u, 1.72, 0.49, 0.73, 0.018); r.put('paper', u, 1.72, 0.47, 0.71, 0.02); for (let k = 0; k < 7; k++) r.put('face', u, 1.62 + k * 0.05, 0.3 * Math.sin(0.5 + k * 0.36), 0.052, 0.024); for (const s of [-1, 1]) { r.put('hole', u + s * 0.062, 1.84, 0.03, 0.075, 0.028); r.put('hole', u + s * 0.062, 1.84, 0.055, 0.03, 0.028); for (let k = 0; k < 4; k++) r.put('stripe', u + s * (0.155 + k * 0.012), 1.8 + k * 0.032, 0.05 - k * 0.008, 0.034, 0.024); r.put('hole', u + s * 0.095, 1.735, 0.03, 0.045, 0.028); } r.put('hole', u, 1.7, 0.17, 0.045, 0.028); r.put('stripe', u, 1.775, 0.036, 0.036, 0.03); for (let k = -3; k < 4; k++) r.put('paper', u + k * 0.022, 1.705, 0.015, 0.024, 0.031); } // he is on tonight. He is always on
  },
  snow(r, rnd) {
    if (r.high < 3.5) { for (let u = r.from + 0.3; u < r.to; u += 1.2) r.put('stud', u, r.high / 2, 0.07, r.high, 0.05); if (rnd() < 0.6) { const u = r.from + 0.4 + rnd() * (r.length - 0.8); r.put('paper', u, 1.6, 0.5, 0.38, 0.055, 0.03); for (let k = 0; k < 4; k++) r.put('hole', u - 0.15 + k * 0.1, 1.52 + rnd() * 0.16, 0.02, 0.02, 0.06); } return; } // a map, and where they were last seen
    for (let u = r.from + rnd() * 0.5; u < r.to; u += 0.4 + rnd() * 0.7) { const l = 0.25 + rnd() * 0.9; r.put('ice', u, r.high - l / 2, 0.05 + rnd() * 0.09, l, 0.055, (rnd() - 0.5) * 0.05); const w = 0.5 + rnd() * 0.5; r.put('snow', u, 0.05, w, 0.12, 0.07); r.put('snow', u + 0.05, 0.13, w * 0.55, 0.09, 0.055); }
    r.put('snow', (r.from + r.to) / 2, r.high - 0.08, r.length + 0.2, 0.16, 0.06);
  },
  ship(r, rnd) {
    const grown = rnd() < 0.35;
    for (let u = r.from + 0.1; u < r.to; u += 1.25) { r.put('hull2', u, r.high / 2, 0.16, r.high, 0.06); r.put('hull', u, r.high / 2, 0.05, r.high, 0.062, 0, 0); }
    for (let u = r.from + 0.72; u < r.to; u += 1.25) { const k = rnd(); r.put('hull', u, 1.5, 0.9, 0.7, 0.03); r.put('hull2', u, 0.65, 0.9, 0.62, 0.02); if (k < 0.22) for (let j = 0; j < 4; j++) r.put('iron', u, 1.32 + j * 0.12, 0.6, 0.05, 0.045); else if (k < 0.34) { r.put('iron', u, 1.5, 0.36, 0.26, 0.045); r.put('glow', u - 0.08, 1.54, 0.05, 0.03, 0.05); r.put('ember', u + 0.06, 1.54, 0.05, 0.03, 0.05); } }
    r.put('glow', (r.from + r.to) / 2, 0.24, r.length, 0.018, 0.034);
    if (grown) for (let k = 0; k < r.length * 5; k++) { const u = r.from + rnd() * r.length, y = rnd() * r.high; r.put('resin', u, y, 0.05 + rnd() * 0.09, 0.4 + rnd() * 1.3, 0.05 + rnd() * 0.04, (rnd() - 0.5) * 1.3); }
  },
  underworld(r, rnd) {
    for (let u = r.from + rnd() * 0.5; u < r.to; u += 0.55 + rnd() * 0.8) { r.put('basalt', u, rnd() * r.high, 0.5 + rnd() * 0.6, 0.7 + rnd() * 1.4, 0.03 + rnd() * 0.03, 0); if (rnd() < 0.2) { let x = u, y = rnd() * 1.6; for (let k = 0; k < 4; k++) { const a = (rnd() - 0.5) * 1.1; r.put('ember', x, y + 0.15, 0.018, 0.34, 0.064, a); x += (r.thin === 0 ? 1 : -1) * Math.sin(a) * 0.32; y += 0.31; } } }
    if (rnd() < 0.3) for (let u = r.from + 0.2; u < r.to; u += 0.3) { r.put('bone', u, 2.05, 0.17, 0.2, 0.075); for (const s of [-1, 1]) r.put('hole', u + s * 0.04, 2.06, 0.045, 0.05, 0.079); r.put('hole', u, 1.985, 0.08, 0.02, 0.079); } // everybody who worked late
    else if (rnd() < 0.5) for (let u = r.from + 0.5 + rnd(); u < r.to; u += 1.5 + rnd() * 2) for (let y = r.high; y > 1.2 + rnd(); y -= 0.12) r.put('iron', u, y, Math.round(y / 0.12) % 2 ? 0.05 : 0.018, 0.1, 0.02, 0, 0.05);
  },
  graveyard(r, rnd) {
    if (rnd() < 0.6) { for (let u = r.from; u <= r.to; u += 0.2) { const bent = rnd() < 0.08 ? (rnd() - 0.5) * 0.3 : 0; r.put('iron', u, 0.95, 0.024, 1.9, 0.024, bent, 0.025); r.put('iron', u, 1.93, 0.045, 0.045, 0.02, 0.785, 0.027); } for (const y of [0.22, 1.62]) r.put('iron', (r.from + r.to) / 2, y, r.length, 0.045, 0.02, 0, 0.02); } else for (let u = r.from + rnd(); u < r.to; u += 1 + rnd() * 2.5) r.put('stone', u, 0.35 + rnd() * 0.5, 0.5 + rnd() * 0.3, 0.9, 0.06, (rnd() - 0.5) * 0.24);
    for (let u = r.from; u < r.to; u += 0.5 + rnd()) r.put('bark', u, rnd() * 1.6, 0.03, 0.8 + rnd() * 1.8, 0.05, (rnd() - 0.5) * 0.9);
  },
};

// Overhead and underfoot. lie(): flat on the floor. over(): under the ceiling.
const ROOMS = {
  house(room, rnd, { over, lie }) {
    if (room.w * room.d > 20 && rnd() < 0.7) for (let k = 0.8; k < Math.max(room.w, room.d); k += 1.7) over('beam', k, 0.2, 0.17, 0.02 * rnd());
    for (let k = 0; k < 5; k++) if (rnd() < 0.6) lie(rnd() < 0.5 ? 'book' : 'paper', 0.2, rnd() < 0.5 ? 0.04 : 0.005, 0.27);
  },
  hospital(room, rnd, { box, over, lie }) {
    for (let k = 0.6; k < Math.max(room.w, room.d); k += 1.2) over('band2', k, 0.02, 0.035);
    for (let k = 0.6; k < Math.min(room.w, room.d); k += 1.2) over('band2', k, 0.02, 0.035, 0, true);
    const holes = Math.round(room.w * room.d * (0.03 + rnd() * 0.07));
    for (let k = 0; k < holes; k++) { const i = Math.floor(rnd() * (room.w / 1.2 - 1)), j = Math.floor(rnd() * (room.d / 1.2 - 1)); box('hole', [room.x + 1.2 * (i + 1), room.h - 0.008, room.z + 1.2 * (j + 1)], [1.15, 0.012, 1.15]); if (rnd() < 0.6) box('ceiling', [room.x + 1.2 * (i + 1) + rnd() - 0.5, 0.02, room.z + 1.2 * (j + 1) + rnd() - 0.5], [0.55 + rnd() * 0.5, 0.025, 0.5], [0, rnd() * 3, 0]); }
    for (let k = 0; k < 4; k++) if (rnd() < 0.7) lie('paper', 0.21, 0.005, 0.3);
  },
  construction(room, rnd, { over, lie }) {
    if (!room.sky) for (let k = 0.4; k < Math.max(room.w, room.d); k += 0.8) over('stud', k, 0.24, 0.07);
    for (let k = 0; k < 9; k++) { const t = rnd(); if (t < 0.35) lie('stud', 0.1, 0.03, 0.9 + rnd()); else if (t < 0.8) lie('stone', 0.05 + rnd() * 0.12, 0.05, 0.06 + rnd() * 0.1); else lie('paper', 0.4, 0.005, 0.3); }
  },
  tunnel(room, rnd, { box, over, lie }) {
    if (room.type === 'corridor' || room.type === 'hall') { // the line runs on, whoever built the walls
      const x = room.w > room.d, l = Math.max(room.w, room.d) - 0.2, mid = [room.x + room.w / 2, room.z + room.d / 2];
      for (const s of [-0.36, 0.36]) box('rail2', [mid[0] + (x ? 0 : s), 0.045, mid[1] + (x ? s : 0)], x ? [l, 0.05, 0.045] : [0.045, 0.05, l]);
      for (let k = -l / 2 + 0.3; k < l / 2; k += 0.62) box('bark', [mid[0] + (x ? k : 0), 0.015, mid[1] + (x ? 0 : k)], x ? [0.17, 0.03, 1.15] : [1.15, 0.03, 0.17], [0, (rnd() - 0.5) * 0.12, 0]);
    }
    if (room.h > HEAD + 0.3) for (let k = 1.1; k < Math.max(room.w, room.d); k += 1.9) over('trim', k, 0.13, 0.34);
    for (let k = 0; k < 6; k++) lie('stone', 0.08 + rnd() * 0.14, 0.05 + rnd() * 0.025, 0.09);
  },
  arcade(room, rnd, { over, lie }) {
    if (room.type !== 'corridor') for (let k = 1; k < Math.max(room.w, room.d); k += 2.4) over('conduit', k, 0.12, 0.12);
    for (let k = 0; k < 9; k++) { const t = rnd(); if (t < 0.6) lie('paper', 0.05, 0.004, 0.11); else if (t < 0.85) lie('gilt', 0.03, 0.006, 0.03); else lie('paper', 0.21, 0.005, 0.3); } // tickets and tokens
  },
  theatre(room, rnd, { over, lie }) {
    if (room.w * room.d > 24) for (let k = 0.9; k < Math.max(room.w, room.d); k += 2) over('beam', k, 0.22, 0.16);
    for (let k = 0; k < 6; k++) if (rnd() < 0.7) lie(rnd() < 0.7 ? 'paper' : 'curtain', 0.21, 0.006, 0.3);
  },
  museum(room, rnd, { over, lie }) {
    if (room.w * room.d > 24) for (let k = 1.2; k < Math.max(room.w, room.d); k += 2.4) over('trim', k, 0.16, 0.24);
    for (let k = 0; k < 6; k++) { const t = rnd(); if (t < 0.5) lie('paper', 0.15, 0.005, 0.21); else if (t < 0.8) lie('stone', 0.05 + rnd() * 0.08, 0.04, 0.07); else lie('bone', 0.03, 0.03, 0.12 + rnd() * 0.2); }
  },
  fair(room, rnd, { over, lie }) {
    if (!room.sky) for (let k = 0.45; k < Math.max(room.w, room.d); k += 0.9) over('stripe', k, 0.03, 0.45);
    for (let k = 0; k < 12; k++) { const t = rnd(); if (t < 0.45) lie('straw', 0.02, 0.01, 0.2 + rnd() * 0.3); else if (t < 0.7) lie('paper', 0.05, 0.004, 0.11); else if (t < 0.9) lie(['stripe', 'game2', 'gilt'][Math.floor(rnd() * 3)], 0.04, 0.004, 0.04); else lie('stripe', 0.12, 0.05, 0.1); }
  },
  snow(room, rnd, { over, lie }) {
    if (!room.sky) { for (let k = 0.6; k < Math.max(room.w, room.d); k += 1.2) over('stud', k, 0.12, 0.08); for (let k = 0; k < 4; k++) lie(rnd() < 0.5 ? 'paper' : 'snow', 0.3, 0.008, 0.3); return; }
    for (let k = 0; k < 3; k++) if (rnd() < 0.5) lie('ice', 0.15 + rnd() * 0.2, 0.06, 0.12);
  },
  ship(room, rnd, { over, lie }) {
    for (let k = 0.62; k < Math.max(room.w, room.d); k += 1.25) over('hull2', k, 0.16, 0.2); for (let k = 0.5; k < Math.min(room.w, room.d); k += 1.1) over('conduit', k, 0.05, 0.05 + rnd() * 0.07, 0, true);
    for (let k = 0; k < 6; k++) { const t = rnd(); if (t < 0.6) lie('resin', 0.05 + rnd() * 0.08, 0.05, 0.4 + rnd() * 0.8); else lie('iron', 0.05, 0.03, 0.09); }
  },
  underworld(room, rnd, { box, over, lie }) {
    if (room.w * room.d > 20) for (let k = 0.8; k < Math.max(room.w, room.d); k += 1.6 + rnd()) over('basalt', k, 0.2 + rnd() * 0.3, 0.4 + rnd() * 0.4);
    for (let n = Math.round(room.w * room.d * 0.05); n > 0; n--) { let x = room.x + 0.8 + rnd() * (room.w - 1.6), z = room.z + 0.8 + rnd() * (room.d - 1.6), a = rnd() * 6.28; for (let k = 0; k < 6; k++) { const l = 0.25 + rnd() * 0.45; if (x < room.x + 0.4 || x > room.x + room.w - 0.4 || z < room.z + 0.4 || z > room.z + room.d - 0.4) break; box('ember', [x + Math.sin(a) * l / 2, 0.003, z + Math.cos(a) * l / 2], [0.055 - k * 0.007, 0.01, l + 0.03], [0, a, 0]); x += Math.sin(a) * l; z += Math.cos(a) * l; a += (rnd() - 0.5) * 1.5; } } // the floor is not very thick
    for (let k = 0; k < 7; k++) lie(rnd() < 0.5 ? 'basalt' : 'bone', 0.04 + rnd() * 0.08, 0.05, 0.08 + rnd() * 0.24);
  },
  graveyard(room, rnd, { box, lie }) {
    const x = room.w > room.d, l = Math.max(room.w, room.d);
    for (let k = 0.6; k < l - 0.4; k += 0.75 + rnd() * 0.5) if (rnd() < 0.8) box('stone', [x ? room.x + k : room.x + room.w / 2 + (rnd() - 0.5) * 0.5, 0.012, x ? room.z + room.d / 2 + (rnd() - 0.5) * 0.5 : room.z + k], [0.45 + rnd() * 0.3, 0.03, 0.4 + rnd() * 0.3], [0, rnd() * 0.8, (rnd() - 0.5) * 0.02]);
    for (let k = 0; k < 7; k++) lie('bark', 0.03, 0.03, 0.4 + rnd() * 0.9);
  },
};

export function dressRoom(level, room, walls) {
  const site = level.site, out = []; if (!WALLS[site] || ['lift', 'secret'].includes(room.type)) return { boxes: out, runs: walls.map((b) => wallRun(b, room)).filter(Boolean) };
  const rnd = seededRandom(((level.seed ?? 0) * 7919 + room.id * 101 + 13) >>> 0), runs = walls.map((b) => wallRun(b, room)).filter(Boolean);
  for (const [k, r] of runs.entries()) { WALLS[site](r, rnd, k === 0 && room.id % 6 === 2 ? 'marks' : ''); out.push(...r.out); }
  const lamps = (level.lamps || []).filter((l) => l.room === room.id), long = room.w > room.d;
  const box = (kind, pos, size, rot) => out.push({ kind, pos, size, drawn: true, ...(rot && { rot }) });
  ROOMS[site](room, rnd, { box,
    over(kind, k, high, wide, tilt = 0, other = false) { // k metres along the room, right across it
      if (room.sky || room.h - high < HEAD) return; const x = long !== other, p = (x ? room.x : room.z) + k; if (high > 0.05 && lamps.some((l) => Math.abs(l.pos[x ? 0 : 2] - p) < 0.35)) return;
      box(kind, [x ? p : room.x + room.w / 2, room.h - high / 2, x ? room.z + room.d / 2 : p], x ? [wide, high, room.d - 0.2] : [room.w - 0.2, high, wide], tilt ? [x ? tilt : 0, 0, x ? 0 : tilt] : undefined);
    },
    lie(kind, w, h, d) { const e = 0.6, a = rnd(), side = rnd() < 0.7, near = () => (rnd() < 0.5 ? e + rnd() * 0.5 : -e - rnd() * 0.5), x = side ? near() : NaN; box(kind, [Number.isNaN(x) ? room.x + e + rnd() * (room.w - 2 * e) : x > 0 ? room.x + x : room.x + room.w + x, h / 2 + 0.002, room.z + e + a * (room.d - 2 * e)], [w, h, d], [0, rnd() * 6.28, 0]); },
  });
  // Shoes, side by side, all pointing at one door.
  if (site === 'hospital' && room.id % 5 === 3) { const d = level.doors.find((o) => o.a === room.id || o.b === room.id); if (d) for (let k = 0; k < 6; k++) { const px = room.x + 1 + rnd() * (room.w - 2), pz = room.z + 1 + rnd() * (room.d - 2), a = Math.atan2(d.pos[0] - px, d.pos[2] - pz); for (const s of [-0.07, 0.07]) box('shoe', [px + Math.cos(a) * s, 0.035, pz - Math.sin(a) * s], [0.085, 0.07, 0.25], [0, a, 0]); } }
  return { boxes: out.filter((b) => b.pos[1] > 0.3 || bare(level, b.pos[0], b.pos[2], Math.min(0.3, b.size[2] / 2))), runs };
}

// ---- Marks: cracks, damp, hands, tallies. One picture of sixteen, one mesh a room. They darken what is
// under them, so they need no light of their own and cost next to nothing. ----
let sheet = null;
function marks() {
  if (sheet) return sheet;
  const S = 1024, C = S / 4, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), rnd = seededRandom(777), R = (a, b) => a + (b - a) * rnd();
  g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); g.lineCap = 'round';
  const line = (x, y, a, l, w, shade, wander = 0.5, fork = 0) => { while (l > 0 && w > 0.4) { const s = R(5, 14), nx = x + Math.cos(a) * s, ny = y + Math.sin(a) * s; if (nx < 14 || ny < 14 || nx > C - 14 || ny > C - 14) return; g.strokeStyle = shade; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; a += R(-wander, wander); l -= s; w *= 0.975; if (rnd() < fork) line(x, y, a + R(-1.2, 1.2), l * 0.5, w * 0.6, shade, wander, fork * 0.6); } };
  const blot = (x, y, r, shade, n = 40) => { for (let i = 0; i < n; i++) { const a = R(0, 6.3), d = Math.sqrt(rnd()) * r, s = R(0.12, 0.4) * r * (1.1 - d / r), q = g.createRadialGradient(x + Math.cos(a) * d, y + Math.sin(a) * d, 0, x + Math.cos(a) * d, y + Math.sin(a) * d, Math.max(1, s)); q.addColorStop(0, shade); q.addColorStop(0.75, shade); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, Math.max(1, s), 0, 7); g.fill(); } };
  const text = (words, size, tilt = 0) => { g.save(); g.translate(C / 2, C / 2); g.rotate(tilt); g.textAlign = 'center'; g.font = `${size}px "Jersey 10", monospace`; g.fillStyle = 'rgba(25,14,10,0.88)'; words.forEach((w, i) => g.fillText(w, R(-5, 5), (i - (words.length - 1) / 2) * size * 0.95 + size * 0.3, C - 36)); g.restore(); };
  const draw = [
    () => line(C * 0.2, 20, 1.2, 420, 5, 'rgba(15,12,12,0.9)', 0.6, 0.14), () => { line(C / 2, C / 2, 0.4, 200, 5, 'rgba(15,12,12,0.9)', 0.7, 0.2); line(C / 2, C / 2, 3.4, 200, 5, 'rgba(15,12,12,0.9)', 0.7, 0.2); line(C / 2, C / 2, 1.9, 160, 4, 'rgba(15,12,12,0.9)', 0.7, 0.2); },
    () => { for (let i = 0; i < 16; i++) { const x = R(40, C - 40), l = R(50, C - 60), q = g.createLinearGradient(0, 16, 0, 16 + l); q.addColorStop(0, 'rgba(60,42,26,0.6)'); q.addColorStop(1, 'rgba(60,42,26,0)'); g.fillStyle = q; g.fillRect(x, 16, R(3, 14), l); } },
    () => { g.strokeStyle = 'rgba(80,58,34,0.35)'; for (let i = 0; i < 6; i++) { g.lineWidth = R(3, 9); g.beginPath(); g.ellipse(C / 2, C / 2, 95 - i * 11, 78 - i * 9, R(0, 1), 0, 7); g.stroke(); } blot(C / 2, C / 2, 70, 'rgba(90,70,44,0.12)'); },
    () => { for (let i = 0; i < 190; i++) { const a = R(0, 6.3), d = rnd() * rnd() * 110; g.fillStyle = `rgba(22,30,22,${R(0.2, 0.7)})`; g.beginPath(); g.arc(C / 2 + Math.cos(a) * d, C / 2 + Math.sin(a) * d, R(1, 9), 0, 7); g.fill(); } },
    () => { for (let i = 0; i < 4; i++) line(70 + i * 34, 30 + R(0, 20), 1.75, 190, 9, 'rgba(12,8,8,0.92)', 0.07); },
    () => { const s = 'rgba(58,16,10,0.75)'; blot(C / 2, 165, 34, s, 26); for (const [x, y, a] of [[95, 100, -1.9], [115, 84, -1.7], [138, 84, -1.5], [160, 98, -1.25], [84, 150, -2.6]]) { g.strokeStyle = s; g.lineWidth = 15; g.beginPath(); g.moveTo(C / 2 + (x - 128) * 0.5, 150); g.lineTo(x + Math.cos(a) * 24, y + Math.sin(a) * 24); g.stroke(); } for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(58,16,10,0.4)'; g.fillRect(R(100, 155), 180, 3, R(20, 55)); } },
    () => { for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) { if (y === 4 && x > 1) continue; for (let k = 0; k < 4; k++) line(24 + x * 54 + k * 9, 26 + y * 43, 1.57, 30, 3.4, 'rgba(15,10,10,0.9)', 0.05); line(18 + x * 54, 50 + y * 43, -0.45, 46, 3.4, 'rgba(15,10,10,0.9)', 0.04); } },
    () => { for (let i = 0; i < 7; i++) blot(C / 2 + R(-20, 20), C / 2 + R(-20, 20), 105, 'rgba(14,12,12,0.12)', 34); }, () => { blot(C / 2, C / 2, 48, 'rgba(52,14,10,0.6)', 40); for (let i = 0; i < 50; i++) { const a = R(0, 6.3), d = R(40, 112); g.fillStyle = 'rgba(52,14,10,0.7)'; g.beginPath(); g.arc(C / 2 + Math.cos(a) * d, C / 2 + Math.sin(a) * d, R(1, 6), 0, 7); g.fill(); } },
    () => { for (const [x, y] of [[88, 82], [168, 158]]) { g.fillStyle = 'rgba(20,16,14,0.75)'; g.beginPath(); g.ellipse(x, y - 24, 20, 32, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y + 36, 15, 19, 0, 0, 7); g.fill(); } },
    () => text(['IT KNOWS', 'YOUR', 'NAME'], 62, -0.08), () => text(['PAREMOVAL', 'CREW 6', 'GOOD RIDDANCE'], 44), () => text(["DON'T", 'LOOK UP'], 78, 0.07),
    () => { for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${R(40, 90) | 0},${R(30, 56) | 0},20,0.75)`; g.beginPath(); g.ellipse(R(24, C - 24), R(24, C - 24), R(5, 11), R(3, 5), R(0, 3), 0, 7); g.fill(); } }, () => { for (let i = 0; i < 26; i++) line(R(20, 60), R(40, C - 40), R(-0.15, 0.15), R(80, 200), R(2, 6), 'rgba(24,18,16,0.4)', 0.05); },
  ];
  draw.forEach((f, i) => { g.save(); g.translate((i % 4) * C, Math.floor(i / 4) * C); g.beginPath(); g.rect(4, 4, C - 8, C - 8); g.clip(); f(); g.restore(); });
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return (sheet = map);
}
const CRACK = 0, STAR = 1, DRIP = 2, RING = 3, MOULD = 4, CLAW = 5, HAND = 6, TALLY = 7, SOOT = 8, BLOOD = 9, FEET = 10, NAME = 11, GRAVE = 12, UP = 13, LEAVES = 14, SCUFF = 15;
const LIKELY = { // on walls, on floors; the more often it is listed the more there are
  house: [[DRIP, DRIP, RING, CRACK, CLAW, SOOT, HAND], [RING, SCUFF, SCUFF, SOOT, BLOOD]], hospital: [[DRIP, MOULD, HAND, TALLY, CRACK, DRIP, UP], [BLOOD, SCUFF, SCUFF, RING, FEET]],
  construction: [[CRACK, CRACK, STAR, DRIP, SOOT], [FEET, FEET, RING, STAR, SCUFF]], tunnel: [[SOOT, SOOT, MOULD, DRIP, DRIP, CLAW, NAME], [SOOT, RING, SCUFF, MOULD]],
  arcade: [[DRIP, SOOT, HAND, HAND, SCUFF, TALLY], [RING, RING, SCUFF, SCUFF, FEET, BLOOD]], theatre: [[DRIP, DRIP, SOOT, CRACK, HAND, UP], [SCUFF, SCUFF, RING, FEET, SOOT]], museum: [[CRACK, DRIP, CLAW, CLAW, STAR], [SCUFF, FEET, BLOOD, CLAW]],
  fair: [[DRIP, DRIP, HAND, SOOT, CLAW, NAME], [FEET, SCUFF, LEAVES, BLOOD, RING]], snow: [[CRACK, CRACK, STAR, CLAW, HAND], [FEET, FEET, BLOOD, SCUFF]], ship: [[DRIP, SOOT, CLAW, CLAW, HAND, TALLY], [SCUFF, BLOOD, RING, FEET]], underworld: [[SOOT, SOOT, CRACK, HAND, HAND, TALLY, NAME], [SOOT, BLOOD, SCUFF, CRACK]],
  graveyard: [[MOULD, MOULD, DRIP, CRACK, CLAW], [LEAVES, LEAVES, LEAVES, SOOT]], hq: [[DRIP, SOOT, CRACK], [RING, SCUFF, SOOT, FEET]],
};
// Is there floor here to lie on, or a hole or a hill?
const bare = (level, x, z, s = 0) => ![...(level.pits || []), ...(level.hills || [])].some((p) => x > p.x0 - s && x < p.x1 + s && z > p.z0 - s && z < p.z1 + s);
export function buildMarks(level, room, runs) {
  const kinds = LIKELY[level.site]; if (!kinds || ['lift', 'secret'].includes(room.type)) return null;
  const rnd = seededRandom(((level.seed ?? 0) * 6037 + room.id * 313 + 5) >>> 0), pos = [], uv = [], list = [], bad = 0.5 + rnd() * 1.1; let words = rnd() < 0.3 ? 1 : 0; // some rooms had it worse
  const quad = (c, a, b, k) => { const u = (k % 4) / 4, v = 1 - Math.floor(k / 4) / 4 - 0.25, f = rnd() < 0.5 && ![NAME, GRAVE, UP].includes(k), i = pos.length / 3; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(c[0] + a[0] * s + b[0] * t, c[1] + a[1] * s + b[1] * t, c[2] + a[2] * s + b[2] * t); uv.push(u + (0.01 + 0.98 * ((f ? -s : s) + 1) / 2) / 4, v + (0.01 + 0.98 * (t + 1) / 2) / 4); } list.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  for (const r of runs) for (let n = Math.round(r.length * 0.5 * bad * (0.5 + rnd())); n > 0; n--) {
    let k = kinds[0][Math.floor(rnd() * kinds[0].length)]; if ((k === UP || k === NAME) && --words < 0) k = SOOT; // written once, in a room here and there
    const half = Math.min(r.length / 2, [DRIP, CRACK, SOOT, MOULD].includes(k) ? 0.4 + rnd() * 0.75 : k === HAND ? 0.17 : 0.3 + rnd() * 0.2), tall = k === DRIP ? half * (1 + rnd()) : half;
    const u = r.from + half + rnd() * Math.max(0, r.length - 2 * half), y = k === DRIP ? r.high - tall : k === NAME || k === UP ? 1.95 : k === HAND || k === TALLY ? 1.1 + rnd() * 0.7 : tall + rnd() * Math.max(0, r.high - 2 * tall), t = [DRIP, NAME, UP, TALLY].includes(k) ? 0 : (rnd() - 0.5) * (k === HAND ? 0.8 : 3);
    const c = [0, y, 0], a = [0, Math.sin(t) * half, 0], b = [0, Math.cos(t) * tall, 0], way = r.thin === 0 ? -r.side : r.side; c[r.thin] = r.face + r.side * 0.004; c[r.long] = u; a[r.long] = Math.cos(t) * half * way; b[r.long] = -Math.sin(t) * tall * way; quad(c, a, b, k);
  }
  for (let n = Math.round(room.w * room.d * 0.1 * bad); n > 0; n--) { const k = kinds[1][Math.floor(rnd() * kinds[1].length)], s = k === FEET ? 0.3 : 0.35 + rnd() * 0.7, t = rnd() * 6.28, x = room.x + s + 0.1 + rnd() * Math.max(0, room.w - 2 * s - 0.2), z = room.z + s + 0.1 + rnd() * Math.max(0, room.d - 2 * s - 0.2), a = [Math.cos(t) * s, 0, Math.sin(t) * s], b = [Math.sin(t) * s, 0, -Math.cos(t) * s]; if (!bare(level, x, z, k === FEET ? 3 : s)) continue; quad([x, 0.005, z], a, b, k); if (k === FEET) for (let i = 1; i < 5; i++) quad([x + b[0] * 2 * i, 0.005, z + b[2] * 2 * i], a, b, k); } // they walk off, and stop
  if (level.site === 'graveyard' && room.id % 7 === 4 && runs[0]) { const r = runs[0], c = [0, 1.25, 0], a = [0, 0, 0]; c[r.thin] = r.face + r.side * 0.07; c[r.long] = (r.from + r.to) / 2; a[r.long] = 0.5 * (r.thin === 0 ? -r.side : r.side); quad(c, a, [0, 0.5, 0], GRAVE); }
  if (!list.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(list);
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: marks(), side: THREE.DoubleSide, forceSinglePass: true, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  mesh.name = `marks-${room.id}`; mesh.matrixAutoUpdate = false; return mesh;
}
