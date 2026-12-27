// The hats, one after another in the order of HATS (shared/constants/goods.js). Each is built round the
// middle of the helmet and tipped back a little, so that the display stays clear of the brim. Colours are
// darkened by the worker's own material: a white here is a grey there, and pure white would be the suit.
// A hat is { still: () => parts, top?: { at, parts, how: 'bob' | 'spin' }, shine?: () => [{ g, m, top }] }.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cut, slab, smooth } from './parts.js';

const HEAD = [0.325, 0.285, 0.3]; // the helmet's half sizes, as in worker.js
const BLACK = 0x17181b, STEEL = 0x98a2a6, DULL = 0x565f66, GOLD = 0xd4aa30, CREAM = 0xe8dcbc, RED = 0xc8362c;
const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---- Shapes ----
class Path extends THREE.Curve { constructor(f) { super(); this.f = f; } getPoint(t, to = new THREE.Vector3()) { return to.copy(this.f(t)); } }
const curve = (at) => (typeof at === 'function' ? new Path(at) : new THREE.CatmullRomCurve3(at.map((p) => V(...p))));
const rope = (c, at, r, n = 28, closed = false, sides = 6) => smooth(new THREE.TubeGeometry(curve(at), n, r, sides, closed), c);
// Where a surface that goes all the way round meets itself, both edges must face the same way or it shows.
const seam = (g, pairs) => { g.computeVertexNormals(); const n = g.attributes.normal, a = V(0, 0, 0), b = V(0, 0, 0); for (const [i, j] of pairs) { a.fromBufferAttribute(n, i).add(b.fromBufferAttribute(n, j)).normalize(); n.setXYZ(i, a.x, a.y, a.z); n.setXYZ(j, a.x, a.y, a.z); } };
// A tube that is r(t) thick at t: horns, the bend of a witch's hat.
const horn = (c, at, r, n = 16, sides = 12) => {
  const path = curve(at), g = new THREE.TubeGeometry(path, n, 1, sides), p = g.attributes.position;
  for (let i = 0; i <= n; i++) { const mid = path.getPointAt(i / n), k = r(i / n); for (let j = 0; j <= sides; j++) { const at = i * (sides + 1) + j; p.setXYZ(at, mid.x + (p.getX(at) - mid.x) * k, mid.y + (p.getY(at) - mid.y) * k, mid.z + (p.getZ(at) - mid.z) * k); } }
  seam(g, Array.from({ length: n + 1 }, (_, i) => [i * (sides + 1), i * (sides + 1) + sides])); return smooth(g, c);
};
const ball = (c, pos, size, rot, n = 18) => smooth(new THREE.SphereGeometry(1, n, Math.round(n * 0.7)), c, pos, rot, Array.isArray(size) ? size : [size, size, size]);
const can = (c, a, b, h, pos, rot, n = 24, open = false) => smooth(new THREE.CylinderGeometry(a, b, h, n, 1, open), c, pos, rot);
const ring = (c, r, t, pos, { rot = [Math.PI / 2, 0, 0], scale, n = 36, sides = 8 } = {}) => smooth(new THREE.TorusGeometry(r, t, sides, n), c, pos, rot, scale);
const turned = (c, pts, { n = 32, from = 0, len = TAU, bend } = {}) => { // pts: [radius, height]; bend: moves a point
  const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n, from, len);
  if (bend) { const p = g.attributes.position, v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); bend(v); p.setXYZ(i, v.x, v.y, v.z); } seam(g, len < TAU ? [] : pts.map((_, i) => [i, n * pts.length + i])); }
  return smooth(g, c);
};
// A cap that follows the helmet, `fat` times its size, down to height `edge`. part: [from, how much of the way round].
const cap = (c, fat, edge, { part = [0, TAU], n = 30, bump } = {}) => {
  const g = new THREE.SphereGeometry(1, n, 12, part[0], part[1], 0, Math.acos(Math.max(-1, Math.min(1, edge / (HEAD[1] * fat))))), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = fat + (bump ? bump(Math.atan2(x, z), y) : 0); p.setXYZ(i, x * HEAD[0] * k, y * HEAD[1] * k, z * HEAD[2] * k); }
  if (bump) g.computeVertexNormals(); return smooth(g, c);
};
const round = (fat, y) => { const k = Math.sqrt(Math.max(0, 1 - (y / (HEAD[1] * fat)) ** 2)) * fat; return [HEAD[0] * k, HEAD[2] * k]; }; // that cap's half width and depth at a height
const lip = (c, fat, y, t, sides = 8, more = 0) => { const [a, b] = round(fat, y); return rope(c, (t_) => V(Math.sin(t_ * TAU) * (a + more), y, Math.cos(t_ * TAU) * (b + more)), t, 40, true, sides); };
const over = (c, fat, x, t, [from, to] = [0.12, 0.9], k = 1) => rope(c, (u) => { const a = (from + (to - from) * u) * Math.PI, w = Math.sqrt(1 - (x / (HEAD[0] * fat)) ** 2); return V(x, Math.sin(a) * HEAD[1] * fat * w * k, -Math.cos(a) * HEAD[2] * fat * w); }, t, 24); // a rib from front to back
// A peak on that cap's front: `out` long in the middle, `half` a turn wide each way, hanging `droop` low.
const peak = (c, fat, y, out, half, droop, thick = 0.016) => {
  const n = 18, m = 5, [a, b] = round(fat, y), g = new THREE.BoxGeometry(1, 1, 1, n, 1, m), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const s = p.getX(i) * 2, u = 0.5 - p.getZ(i), w = s * half, far = out * Math.sqrt(Math.max(0, 1 - s * s * 0.96)) * u; p.setXYZ(i, Math.sin(w) * (a - 0.02 + far), y - droop * u * u * (1 - s * s) + p.getY(i) * thick * (1 - 0.4 * u), -Math.cos(w) * (b - 0.02 + far)); }
  g.computeVertexNormals(); return smooth(g, c);
};
const tip = (parts, back, side = 0, up = 0) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(back, 0, side)).setPosition(0, up, 0); for (const g of parts) g.applyMatrix4(m); return parts; };
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i, i / n)).flat();
const heart = (c, x, y, z, s, rot) => cut(c, Array.from({ length: 22 }, (_, i) => { const t = (i / 22) * TAU; return [16 * Math.sin(t) ** 3 * s, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s]; }).reverse(), 0.02, [x, y, z], { rot, bevel: 0.004, worn: 0 });
const kernel = (i, pos, s) => { const c = [0xe8d8a4, 0xdcc070, 0xe6dab4][i % 3]; return [ball(c, pos, s, undefined, 7), ...[0, 1, 2].map((k) => { const a = i * 1.7 + k * 2.1; return ball(c, [pos[0] + Math.cos(a) * s * 0.7, pos[1] + Math.sin(i + k) * s * 0.5, pos[2] + Math.sin(a) * s * 0.7], s * 0.72, undefined, 6); })]; };

// ---- What shines by itself ----
let lamps = null;
const light = () => (lamps ||= { warm: new THREE.MeshBasicMaterial({ color: 0xffecc0 }), amber: new THREE.MeshBasicMaterial({ color: 0xff8c1c, transparent: true, opacity: 0.6 }), core: new THREE.MeshBasicMaterial({ color: 0xffc860 }), halo: new THREE.MeshStandardMaterial({ color: 0xf0c050, roughness: 0.4, emissive: 0xc88a20, emissiveIntensity: 0.8 }), pink: new THREE.MeshStandardMaterial({ color: 0xff7f9a, roughness: 0.35, emissive: 0xff4a70, emissiveIntensity: 0.55 }), shade: new THREE.MeshBasicMaterial({ color: 0xc88a3c }) });
const bare = (g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); return g; };

// ---- The hats ----
export const HAT_MODELS = [
  { // Antenna: a spring in a rubber foot, with a lamp on it
    still: () => [can(BLACK, 0.034, 0.05, 0.035, [0.1, 0.272, 0], [0, 0, -0.3], 16), ring(STEEL, 0.04, 0.006, [0.103, 0.283, 0], { rot: [Math.PI / 2, 0.3, 0], n: 18, sides: 6 })],
    top: { at: [0.105, 0.28, 0], how: 'bob', parts: () => [rope(STEEL, (t) => V(Math.cos(t * TAU * 6) * 0.017, t * 0.1, Math.sin(t * TAU * 6) * 0.017), 0.0045, 72, false, 5), rope(BLACK, (t) => V(t * t * 0.03, 0.09 + t * 0.17, 0), 0.009, 10), can(STEEL, 0.026, 0.016, 0.02, [0.03, 0.262, 0], undefined, 14)] },
    shine: () => [{ g: new THREE.SphereGeometry(0.05, 20, 14).translate(0.03, 0.31, 0), m: 'pink', top: true }],
  },
  { // Hard hat
    still: () => tip([cap(0xe2b81c, 1.1, 0.085), over(0xe2b81c, 1.1, 0, 0.03, [0.13, 0.9], 1.0), ...[-1, 1].flatMap((s) => [over(0xe2b81c, 1.105, s * 0.105, 0.014, [0.2, 0.85]), slab(0xb8940f, 0.03, 0.05, 0.09, s * 0.345, 0.12, 0.04, [0, 0, s * 0.2], 0.008)]),
      lip(0xe2b81c, 1.1, 0.085, 0.016), peak(0xe2b81c, 1.12, 0.09, 0.13, 1.15, 0.03), slab(CREAM, 0.13, 0.085, 0.014, 0, 0.2, -0.3, [-0.72, 0, 0], 0.006, 0), ball(BLACK, [0, 0.206, -0.31], [0.026, 0.03, 0.008], [-0.72, 0, 0], 12), slab(BLACK, 0.052, 0.014, 0.008, 0, 0.183, -0.323, [-0.72, 0, 0], 0.002, 0), rope(BLACK, [[-0.33, 0.09, 0.02], [-0.2, 0.05, 0.29], [0, 0.03, 0.335], [0.2, 0.05, 0.29], [0.33, 0.09, 0.02]], 0.01, 24)], 0.34),
  },
  { // Traffic cone
    still: () => tip([slab(0x24262a, 0.6, 0.035, 0.6, 0, 0.185, 0, undefined, 0.014, 0.15), turned(0xd0531a, [[0.275, 0.2], [0.272, 0.222], [0.242, 0.232], [0.226, 0.26], [0.06, 0.7], [0.056, 0.715], [0.04, 0.716], [0.036, 0.69], [0.001, 0.66]]), ...[[0.33, 0.45], [0.53, 0.61]].map(([a, b]) => turned(CREAM, [a, a + 0.004, b - 0.004, b].map((y, i) => [0.226 - (y - 0.26) * 0.3773 + (i % 3 ? 0.006 : 0), y]))),
      ...many(4, (i) => { const a = (i * Math.PI) / 2; return slab(0xd0531a, 0.1, 0.012, 0.045, Math.sin(a) * 0.24, 0.208, Math.cos(a) * 0.24, [0, a, 0], 0.004, 0.2); }), slab(0x3a2a20, 0.012, 0.09, 0.004, 0.1, 0.49, -0.105, [-0.36, -0.7, 0.5], 0.001, 0)], 0.06, -0.09),
  },
  { // Bucket: somebody painted a room with it first
    still: () => tip([turned(0x93a09e, [[0.318, 0.06], [0.338, 0.05], [0.35, 0.06], [0.35, 0.075], [0.334, 0.085], [0.312, 0.2], [0.318, 0.208], [0.31, 0.218], [0.292, 0.33], [0.298, 0.338], [0.288, 0.348], [0.272, 0.43], [0.262, 0.44], [0.25, 0.44], [0.244, 0.425], [0.001, 0.425]], { bend: (v) => { const a = Math.atan2(v.x, -v.z); if (v.y > 0.15 && v.y < 0.4) { const k = 1 - 0.09 * Math.exp(-(((a - 0.75) / 0.3) ** 2) - (((v.y - 0.29) / 0.06) ** 2)); v.x *= k; v.z *= k; } } }),
      ...[-1, 1].flatMap((s) => [can(DULL, 0.03, 0.03, 0.02, [s * 0.338, 0.13, 0], [0, 0, Math.PI / 2 - s * 0.16], 14)]), rope(DULL, (t) => V(Math.cos(t * Math.PI) * 0.35, 0.13 + Math.sin(t * Math.PI) * 0.03, Math.sin(t * Math.PI) * 0.37), 0.007, 30), can(0x8a5a30, 0.018, 0.018, 0.13, [0, 0.16, 0.37], [0, 0, Math.PI / 2], 12),
      ...[[-0.9, 0.17, 0.05], [-0.72, 0.24, 0.035], [-0.6, 0.13, 0.045], [-1.08, 0.3, 0.03]].map(([a, long, w]) => { const y = 0.435 - long / 2, r = 0.27 + (0.43 - y) * 0.17; return ball(0x3fa89a, [Math.sin(a) * r, y, -Math.cos(a) * r], [w, long / 2, 0.014], [0.18, -a, 0], 12); }), turned(0x3fa89a, [[0.256, 0.446], [0.274, 0.436], [0.28, 0.41], [0.268, 0.4]], { from: Math.PI + 0.45, len: 0.85, n: 8 })], 0.36, 0.05, 0.02),
  },
  { // Miner's lamp
    still: () => tip([cap(0x6a4a30, 1.09, 0.08), over(0x4a3220, 1.1, 0, 0.018, [0.12, 0.88]), ...[-1, 1].map((s) => rope(0x4a3220, (t) => { const a = (t - 0.5) * Math.PI * 0.84; return V(Math.sin(a) * HEAD[0] * 1.1, Math.cos(a) * HEAD[1] * 1.1, s * 0.012); }, 0.013, 24)), lip(BLACK, 1.09, 0.08, 0.017), peak(0x4a3220, 1.1, 0.085, 0.075, 1.0, 0.015),
      slab(DULL, 0.13, 0.1, 0.02, 0, 0.2, -0.285, [-0.7, 0, 0], 0.008), can(STEEL, 0.078, 0.052, 0.075, [0, 0.215, -0.335], [-Math.PI / 2 - 0.3, 0, 0], 22), ring(0xb87a2c, 0.077, 0.012, [0, 0.2255, -0.37], { rot: [-0.3, 0, 0], n: 24, sides: 8 }), can(0xb87a2c, 0.014, 0.014, 0.05, [0.082, 0.215, -0.33], [0, 0, Math.PI / 2], 10),
      rope(BLACK, [[0.03, 0.26, -0.29], [0.07, 0.315, -0.12], [0.06, 0.32, 0.08], [0.05, 0.2, 0.28], [0.05, 0.07, 0.335], [0.06, -0.1, 0.31]], 0.01, 30), ...[0.1, 0.27].map((z) => ring(STEEL, 0.02, 0.006, [0.058, z < 0.2 ? 0.305 : 0.21, z], { rot: [z < 0.2 ? 0.2 : 1, 0, 0], n: 10, sides: 5 }))], 0.32),
    shine: () => [{ g: new THREE.SphereGeometry(1, 20, 10).scale(0.066, 0.066, 0.014).rotateX(-0.3).translate(0, 0.2255, -0.371).rotateX(0.32), m: 'warm' }],
  },
  { // Propeller
    still: () => tip([...many(8, (i) => cap([0xd23a34, 0x3a74c8, 0xdeb82e, 0x3a9a55][i % 4], 1.07, 0.09, { part: [(i * TAU) / 8, TAU / 8 + 0.01], n: 5 })), ...many(8, (i) => { const a = (i * TAU) / 8; return rope(0x2a2c30, (t) => { const b = 0.06 + t * 1.2; return V(-Math.cos(a) * Math.sin(b) * HEAD[0] * 1.075, Math.cos(b) * HEAD[1] * 1.075, Math.sin(a) * Math.sin(b) * HEAD[2] * 1.075); }, 0.0045, 10, false, 4); }), lip(0x3a74c8, 1.07, 0.1, 0.02), peak(0xd23a34, 1.08, 0.095, 0.1, 0.8, 0.02), can(0xdeb82e, 0.03, 0.04, 0.03, [0, 0.312, 0], undefined, 16)], 0.3),
    top: { at: [0, 0.31, 0.09], how: 'spin', parts: () => [can(STEEL, 0.009, 0.009, 0.1, [0, 0.03, 0], undefined, 10), ball(0xdeb82e, [0, 0.085, 0], 0.024), ...[-1, 1].map((s) => { const g = new THREE.BoxGeometry(1, 0.01, 1, 10, 1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, w = p.getZ(i) * (0.035 + 0.075 * Math.sin(Math.min(1, u * 1.1) * 2.6)), tw = 0.75 - u * 0.45; p.setXYZ(i, s * (0.012 + u * 0.23), 0.08 + p.getY(i) - w * Math.sin(tw), s * w * Math.cos(tw)); } g.computeVertexNormals(); return smooth(g, s > 0 ? 0xd23a34 : 0xdeb82e); })] },
  },
  { // Top hat: with last year's ticket still in the band
    still: () => tip([turned(0x26242c, [[0.2, 0.182], [0.3, 0.178], [0.365, 0.186], [0.374, 0.194], [0.365, 0.202], [0.3, 0.194], [0.236, 0.2], [0.226, 0.24], [0.216, 0.38], [0.228, 0.52], [0.246, 0.612], [0.24, 0.624], [0.2, 0.618], [0.001, 0.612]], { n: 40, bend: (v) => { const r = Math.hypot(v.x, v.z); if (r > 0.25 && v.y < 0.25) v.y += ((v.x / r) ** 2 * 0.075 - (v.z / r) ** 2 * 0.012) * ((r - 0.25) / 0.12); } }),
      turned(0x8e2438, [[0.232, 0.212], [0.24, 0.216], [0.228, 0.292], [0.219, 0.294]]), slab(0x8e2438, 0.03, 0.085, 0.02, -0.225, 0.253, -0.06, [0, 1.3, 0.05], 0.006, 0), ...[-1, 1].map((s) => slab(0x8e2438, 0.055, 0.07, 0.012, -0.238, 0.253, -0.06 + s * 0.038, [0, 1.3, s * 0.12], 0.005, 0)), slab(CREAM, 0.075, 0.12, 0.006, 0.12, 0.31, -0.193, [0, -0.55, -0.16], 0.002, 0), slab(0x8e2438, 0.045, 0.01, 0.004, 0.121, 0.335, -0.199, [0, -0.55, -0.16], 0.001, 0)], 0.13, -0.08, 0.005),
  },
  { // Crown
    still: () => tip([turned(CREAM, [[0.245, 0.17], [0.268, 0.155], [0.292, 0.165], [0.3, 0.19], [0.29, 0.214], [0.265, 0.222], [0.245, 0.21]], { n: 36, bend: (v) => { const a = Math.atan2(v.x, v.z), k = 1 + 0.012 * Math.sin(a * 17); v.x *= k; v.z *= k; } }), ...many(12, (i, t) => ball(BLACK, [Math.sin(t * TAU) * 0.299, 0.185 + (i % 2) * 0.014, Math.cos(t * TAU) * 0.299], [0.009, 0.015, 0.009], undefined, 7)),
      turned(GOLD, [[0.262, 0.215], [0.276, 0.217], [0.28, 0.224], [0.274, 0.23], [0.276, 0.262], [0.283, 0.268], [0.277, 0.276], [0.262, 0.276]]), turned(0x8a1f30, [[0.262, 0.235], [0.268, 0.3], [0.235, 0.355], [0.13, 0.372], [0.001, 0.352]], { n: 24, bend: (v) => { const a = Math.atan2(v.x, v.z); if (v.y > 0.25) v.y += 0.012 * Math.cos(a * 8); } }),
      ...many(8, (i, t) => { const a = t * TAU, tall = i % 2 ? 0 : 0.035, at = (r, y) => [Math.sin(a) * r, y, -Math.cos(a) * r]; return [cut(GOLD, [[-0.07, 0], [0.07, 0], [0.03, 0.055], [0.014, 0.115 + tall], [-0.014, 0.115 + tall], [-0.03, 0.055]], 0.014, at(0.274, 0.27), { rot: [0, -a, 0], bevel: 0.004, worn: 0 }), ball(i % 2 ? CREAM : GOLD, at(0.274, 0.398 + tall), 0.019, undefined, 10), ball([0xb82840, 0x2f8a55, 0x3560b8, 0x8a4ab0][i % 4], at(0.281, 0.246), [0.02, 0.016, 0.012], [0, -a, 0], 8)]; })], 0.16, 0.06, 0.0),
  },
  { // Beanie
    still: () => tip([cap(0xa8442e, 1.09, 0.13, { n: 72, bump: (a) => 0.011 * Math.sin(a * 18) }), turned(0xd8b070, [[0.302, 0.075], [0.345, 0.085], [0.357, 0.125], [0.347, 0.165], [0.3, 0.175]], { n: 72, bend: (v) => { const a = Math.atan2(v.x, v.z), k = 1 + 0.009 * Math.sin(a * 18); v.x *= k; v.z *= k * 0.93; } }), slab(BLACK, 0.085, 0.055, 0.01, 0.12, 0.128, -0.315, [0, -0.38, 0], 0.003, 0), slab(GOLD, 0.05, 0.014, 0.006, 0.122, 0.128, -0.321, [0, -0.38, 0], 0.001, 0)], 0.36),
    top: { at: [0, 0.29, 0.11], how: 'bob', parts: () => many(26, (i) => { const y = 1 - (2 * (i + 0.5)) / 26, a = i * 2.4, r = Math.sqrt(1 - y * y); return ball(i % 4 ? 0xd8b070 : 0xc09450, [Math.cos(a) * r * 0.055, 0.075 + y * 0.055, Math.sin(a) * r * 0.055], 0.032, undefined, 6); }) },
  },
  { // Fedora: for people who ask questions
    still: () => tip([turned(0x6e5a48, [[0.2, 0.176], [0.3, 0.172], [0.392, 0.168], [0.4, 0.175], [0.392, 0.182], [0.3, 0.186], [0.258, 0.194], [0.252, 0.22], [0.238, 0.34], [0.21, 0.4], [0.17, 0.425], [0.1, 0.43], [0.001, 0.425]], { n: 44, bend: (v) => { const r = Math.hypot(v.x, v.z), f = -v.z / Math.max(0.01, r);
      if (r > 0.27 && v.y < 0.2) { const k = (r - 0.27) / 0.13; v.y += k * ((v.x / r) ** 2 * 0.035 - Math.max(0, f) ** 2 * 0.02 + Math.max(0, -f) ** 2 * 0.045); } // brim up at the sides, down in front
      if (v.y > 0.26) { const h = Math.min(1, (v.y - 0.26) / 0.14); v.y -= 0.075 * h * Math.exp(-((v.x / 0.07) ** 2)) * (v.z < 0.16 ? 1 : 0.4); if (v.z < 0) v.x *= 1 - 0.38 * h * Math.min(1, -v.z / 0.2); v.y += v.z * -0.12 * h; } } }),
      turned(0x2a2220, [[0.255, 0.196], [0.266, 0.2], [0.257, 0.258], [0.248, 0.26]]), slab(0x2a2220, 0.09, 0.055, 0.014, 0.258, 0.228, 0.03, [0, Math.PI / 2, 0.1], 0.004, 0), cut(0xb8743a, [[0, 0], [0.025, 0.06], [0.02, 0.15], [0, 0.19], [-0.015, 0.14], [-0.012, 0.05]], 0.008, [0.262, 0.215, 0.05], { rot: [0.35, Math.PI / 2, 0], bevel: 0.002, worn: 0 })], 0.14, 0.05, 0.005),
  },
  { // Party hat
    still: () => tip([...many(6, (i) => { const g = new THREE.CylinderGeometry(0.012, 0.165, 0.42, 5, 10, true, (i * TAU) / 6, TAU / 6 + 0.01), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const a = p.getY(k) * 4.2, x = p.getX(k), z = p.getZ(k); p.setX(k, x * Math.cos(a) - z * Math.sin(a)); p.setZ(k, x * Math.sin(a) + z * Math.cos(a)); } g.computeVertexNormals(); return smooth(g, [0xc84a6e, 0xdcb840, 0x3a94a8][i % 3], [0, 0.435, 0]); }), ring(GOLD, 0.165, 0.011, [0, 0.228, 0], { n: 28, sides: 6 }),
      ...many(14, (i, t) => { const a = t * TAU; return ball(i % 2 ? GOLD : 0xc84a6e, [Math.sin(a) * 0.17, 0.215, Math.cos(a) * 0.17], [0.014, 0.024, 0.014], undefined, 6); }), ...many(11, (i) => { const y = -0.7 + i * 0.14, a = i * 2.4; return rope([0xc84a6e, 0xdcb840, 0x3a94a8][i % 3], [[0, 0.63, 0], [Math.cos(a) * 0.03, 0.67 + y * 0.02, Math.sin(a) * 0.03], [Math.cos(a) * 0.075, 0.67 + y * 0.03, Math.sin(a) * 0.075]], 0.0075, 5, false, 4); })], 0.0, -0.2, 0).concat(rope(BLACK, (t) => { const a = -2.35 + t * 4.7; return V(Math.sin(a) * 0.329, Math.cos(a) * -0.289, 0.115 - 0.1 * Math.abs(Math.sin(a / 2)) * 0.2); }, 0.006, 30, false, 5)),
  },
  { // Plunger: it was a hard fight
    still: () => tip([turned(0xa83226, [[0.225, 0.2], [0.246, 0.197], [0.252, 0.212], [0.238, 0.232], [0.226, 0.3], [0.19, 0.35], [0.12, 0.378], [0.06, 0.385], [0.052, 0.42], [0.034, 0.43], [0.001, 0.43]]), ...[0.262, 0.32].map((y) => ring(0x8a2820, y < 0.3 ? 0.235 : 0.212, 0.007, [0, y, 0], { sides: 5 }))], 0.06, -0.14),
    top: { at: [0.058, 0.41, 0.025], how: 'bob', parts: () => tip([can(0xb08850, 0.018, 0.022, 0.27, [0, 0.135, 0], undefined, 12), ball(0xb08850, [0, 0.27, 0], [0.026, 0.02, 0.026], undefined, 12), ...[0.05, 0.22].map((y) => ring(0x7a5a30, 0.021, 0.004, [0, y, 0], { n: 12, sides: 4 }))], 0.06, -0.14) },
  },
  { // Nurse's cap
    still: () => tip([turned(0xdcd8c6, [[0.262, 0.17], [0.272, 0.172], [0.306, 0.365], [0.3, 0.374], [0.292, 0.366], [0.262, 0.2]], { from: Math.PI - 1.32, len: 2.64, n: 26, bend: (v) => { const a = Math.atan2(v.x, -v.z); v.y -= Math.max(0, v.y - 0.17) * 0.75 * (Math.abs(a) / 1.32) ** 2.4; } }), turned(0x3f9a86, [[0.2785, 0.196], [0.2815, 0.196], [0.287, 0.222], [0.284, 0.223]], { from: Math.PI - 1.27, len: 2.54, n: 24 }),
      smooth(new THREE.SphereGeometry(1, 24, 8, 0, TAU, 0, 1.45), 0xc8c4b2, [0, 0.19, 0.03], [0, 0, 0], [0.262, 0.15, 0.245]), ...[-0.5, 0, 0.5].map((k) => rope(0xaaa694, [[k * 0.12, 0.335, -0.08], [k * 0.3, 0.32, 0.12], [k * 0.36, 0.25, 0.22]], 0.006, 10, false, 4)), heart(RED, 0, 0.292, -0.304, 0.0031, [0.17, 0, 0])], 0.12, 0, 0.012),
  },
  { // Beacon: for men at work
    still: () => tip([can(BLACK, 0.128, 0.148, 0.05, [0, 0.31, 0], undefined, 28), ring(DULL, 0.13, 0.01, [0, 0.337, 0], { n: 28, sides: 6 }), ...many(4, (i) => { const a = i * 1.571 + 0.78; return can(STEEL, 0.011, 0.011, 0.016, [Math.sin(a) * 0.137, 0.33, Math.cos(a) * 0.137], undefined, 8); }), ...[-1, 1].map((s) => rope(BLACK, [[s * 0.12, 0.305, 0], [s * 0.24, 0.225, 0.0], [s * 0.318, 0.1, 0.01], [s * 0.335, 0.03, 0.03]], 0.017, 16)), rope(0xb8a020, [[0.05, 0.3, 0.12], [0.06, 0.26, 0.2], [0.06, 0.12, 0.3], [0.05, -0.04, 0.315], [0.04, -0.16, 0.27]], 0.009, 18), ...many(18, (i, t) => slab(i % 3 ? GOLD : BLACK, 0.05, 0.034, 0.005, Math.sin(t * TAU) * 0.138, 0.309, Math.cos(t * TAU) * 0.138, [-0.38, t * TAU, 0], 0.001, 0))], 0.05),
    top: { at: [0, 0.34, 0.016], how: 'spin', parts: () => [can(DULL, 0.03, 0.04, 0.03, [0, 0.015, 0], undefined, 12), turned(STEEL, [[0.06, 0.02], [0.074, 0.075], [0.06, 0.135]], { from: Math.PI / 2, len: Math.PI, n: 10 })] },
    shine: () => [{ g: new THREE.SphereGeometry(0.032, 12, 10).translate(0, 0.075, 0), m: 'core', top: true }, { g: new THREE.LatheGeometry([[0.118, 0], [0.118, 0.09], [0.112, 0.125], [0.096, 0.155], [0.072, 0.176], [0.04, 0.188], [0.0001, 0.191]].map(([x, y]) => new THREE.Vector2(x, y)), 32).translate(0, 0.338, 0.016), m: 'amber' }],
  },
  { // Popcorn
    still: () => tip([...many(12, (i) => turned(i % 2 ? CREAM : RED, [[0.185, 0.215], [0.188, 0.215], [0.245, 0.5], [0.251, 0.505], [0.246, 0.51], [0.236, 0.505]], { from: (i * TAU) / 12, len: TAU / 12 + 0.005, n: 3 })), ...many(5, (i) => kernel(i, [Math.sin(i * 1.26) * 0.06, 0.575 + (i % 2) * 0.02, Math.cos(i * 1.26) * 0.06], 0.05)), ...many(10, (i, t) => kernel(i + 1, [Math.sin(t * TAU) * 0.165, 0.525 + (i % 3) * 0.012, Math.cos(t * TAU) * 0.165], 0.05)), can(0xdcc070, 0.225, 0.225, 0.02, [0, 0.5, 0], undefined, 16),
      ...[[1.9, 0.19], [-2.2, 0.2], [0.1, 0.18], [-1.1, 0.14]].flatMap(([a, y], i) => { const [w, d] = round(1.05, y); return kernel(i, [Math.sin(a) * w, y + 0.01, Math.cos(a) * d], 0.03); }), ball(CREAM, [0, 0.36, -0.215], [0.085, 0.075, 0.012], [-0.2, 0, 0], 16), heart(RED, 0, 0.36, -0.23, 0.0024, [0.2, 0, 0])], 0.05, 0.09),
  },
  { // Viking helmet
    still: () => tip([cap(0x8a9498, 1.09, 0.1), lip(0xa87a34, 1.1, 0.11, 0.026), over(0xa87a34, 1.1, 0, 0.019, [0.1, 0.9]), rope(0xa87a34, (t) => { const a = (t - 0.5) * Math.PI * 0.8; return V(Math.sin(a) * HEAD[0] * 1.1, Math.cos(a) * HEAD[1] * 1.1, 0); }, 0.019, 22), can(0xa87a34, 0.03, 0.05, 0.03, [0, 0.325, 0], undefined, 14), ball(0xa87a34, [0, 0.345, 0], 0.024, undefined, 10),
      ...many(14, (i, t) => { const a = t * TAU, [w, d] = round(1.1, 0.11); return ball(0xd2c080, [Math.sin(a) * (w + 0.024), 0.112, Math.cos(a) * (d + 0.024)], 0.011, undefined, 6); }),
      ...[-1, 1].flatMap((s) => [can(0xa87a34, 0.058, 0.074, 0.05, [s * 0.32, 0.19, 0], [0, 0, -s * 1.0], 16), horn(0xd8c8a0, [[s * 0.32, 0.19, 0], [s * 0.42, 0.225, 0], [s * 0.485, 0.31, -0.01], [s * 0.49, 0.42, -0.02], [s * 0.45, 0.52, -0.03]], (t) => 0.056 * (1 - t) ** 0.75 + 0.004), ring(0x6a5230, 0.049, 0.008, [s * 0.4, 0.217, 0], { rot: [0, Math.PI / 2, 0], n: 16, sides: 5, scale: [1, 1, 1] })])], 0.32),
  },
  { // Witch's hat
    still: () => tip([turned(0x3a3046, [[0.18, 0.17], [0.3, 0.166], [0.43, 0.15], [0.44, 0.156], [0.43, 0.164], [0.3, 0.18], [0.24, 0.19]], { n: 44, bend: (v) => { const r = Math.hypot(v.x, v.z), a = Math.atan2(v.x, -v.z), k = Math.max(0, r - 0.26) / 0.18; v.y += k * (0.022 * Math.sin(a * 5 + 1) + 0.03 * Math.cos(a * 2 + Math.PI) + 0.02); } }),
      horn(0x3a3046, [[0, 0.18, 0], [0, 0.3, 0.005], [0.01, 0.43, 0.02], [0.05, 0.54, 0.045], [0.135, 0.6, 0.06], [0.215, 0.575, 0.05]], (t) => (0.244 * (1 - t) ** 1.05 + 0.012) * (1 + 0.05 * Math.sin(t * 40) * t), 30, 22), turned(0x7a4a92, [[0.236, 0.196], [0.25, 0.2], [0.232, 0.262], [0.222, 0.264]]),
      ...[[-0.034, 0, 0.012, 0.07], [0.034, 0, 0.012, 0.07], [0, 0.03, 0.08, 0.012], [0, -0.03, 0.08, 0.012]].map(([x, y, w, h]) => slab(GOLD, w, h, 0.012, x, 0.23 + y, -0.246, [0.28, 0, 0], 0.003, 0))], 0.16, 0, 0.005),
  },
  { // Fur hat, for the snow
    still: () => { const fur = (a, b) => 1 + 0.045 * Math.sin(a * 23 + b * 9) + 0.035 * Math.sin(a * 37 - b * 14), F = 0x9a7a58; const pad = (pos, size, rot, c = F) => { const g = new THREE.SphereGeometry(1, 20, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = (v) => Math.sign(v) * Math.abs(v) ** 0.6, k = fur(Math.atan2(y, z) + x * 2, x * 3); p.setXYZ(i, q(x) * k, q(y) * k, q(z) * k); } g.computeVertexNormals(); return smooth(g, c, pos, rot, size); };
      return tip([cap(0x4e3d2e, 1.12, 0.1), rope(0x3a2c20, (t) => { const a = (t - 0.5) * 2.6; return V(Math.sin(a) * HEAD[0] * 1.125, Math.cos(a) * HEAD[1] * 1.125, 0); }, 0.008, 18, false, 4), turned(F, [[0.29, 0.06], [0.36, 0.055], [0.392, 0.1], [0.385, 0.16], [0.345, 0.185], [0.29, 0.17]], { n: 60, bend: (v) => { const a = Math.atan2(v.x, v.z), k = fur(a * 0.8, v.y * 30); v.x *= 0.98 * k; v.z *= 0.93 * k; } }), pad([0, 0.2, -0.315], [0.17, 0.085, 0.035], [-0.3, 0, 0], 0xa88862), can(GOLD, 0.034, 0.034, 0.012, [0, 0.205, -0.36], [Math.PI / 2 - 0.3, 0, 0], 16), ball(0xb82a20, [0, 0.207, -0.366], [0.018, 0.018, 0.008], [-0.3, 0, 0], 10)], 0.3)
        .concat(...[-1, 1].map((s) => [pad([s * 0.375, -0.045, 0.055], [0.04, 0.14, 0.105], [0, 0, s * 0.1]), rope(0x3a2c20, [[s * 0.385, -0.17, 0.05], [s * 0.37, -0.23, 0.04], [s * 0.38, -0.27, 0.05]], 0.007, 8, false, 4), ball(F, [s * 0.38, -0.285, 0.05], 0.02, undefined, 7)])); },
  },
  { // Halo: on a wire, like in the school play
    still: () => [can(BLACK, 0.026, 0.034, 0.03, [0, 0.2, 0.235], [0.85, 0, 0], 12)],
    top: { at: [0, 0.21, 0.25], how: 'bob', parts: () => [rope(STEEL, [[0, 0, 0], [0.004, 0.09, 0.05], [-0.004, 0.2, 0.035], [0, 0.27, -0.03]], 0.007, 18, false, 6), ...[-1, 1].map((s) => rope(STEEL, [[0, 0.2, 0.035], [s * 0.04, 0.262, -0.02], [s * 0.075, 0.276, -0.075]], 0.005, 8, false, 5)), can(CREAM, 0.012, 0.012, 0.035, [0, 0.1, 0.05], [0.1, 0, 0], 8)] },
    shine: () => [{ g: new THREE.TorusGeometry(0.2, 0.023, 10, 40).rotateX(Math.PI / 2 + 0.12).translate(0, 0.285, -0.235), m: 'halo', top: true }],
  },
  { // Rubber duck
    still: () => [ring(0x3a94a8, 0.15, 0.028, [0, 0.285, 0.01], { n: 26, scale: [1, 1, 0.8] })],
    top: { at: [0, 0.285, 0.01], how: 'bob', parts: () => { const Y = 0xe6bc24; return [ball(Y, [0, 0.085, 0.02], [0.135, 0.105, 0.165]), horn(Y, [[0, 0.1, 0.12], [0, 0.14, 0.19], [0, 0.2, 0.225]], (t) => 0.075 * (1 - t) + 0.008, 8, 10), ball(Y, [0, 0.245, -0.07], [0.1, 0.095, 0.098]), ...[-1, 1].flatMap((s) => [ball(0xd2a61a, [s * 0.125, 0.105, 0.04], [0.028, 0.06, 0.095], [0.35, s * 0.15, 0], 14), ball(0xd2a61a, [s * 0.122, 0.135, 0.11], [0.02, 0.035, 0.05], [0.6, s * 0.15, 0], 10), ball(BLACK, [s * 0.052, 0.272, -0.145], [0.019, 0.024, 0.014], [0, -s * 0.4, 0], 10), ball(0xd0d0c0, [s * 0.047, 0.281, -0.158], 0.006, undefined, 6)]),
      ball(0xd8701c, [0, 0.238, -0.175], [0.058, 0.014, 0.05], [-0.18, 0, 0], 14), ball(0xc0601a, [0, 0.219, -0.165], [0.045, 0.011, 0.038], [0.15, 0, 0], 12), rope(Y, [[0, 0.33, -0.07], [0.01, 0.365, -0.055], [0.03, 0.375, -0.03]], 0.012, 6, false, 5)]; } },
  },
  { // Lampshade
    still: () => tip([turned(0xc09048, [[0.386, 0.1], [0.38, 0.106], [0.33, 0.2], [0.262, 0.33], [0.215, 0.435], [0.206, 0.442], [0.2, 0.436]], { n: 64, bend: (v) => { const a = Math.atan2(v.x, v.z), k = 1 + 0.014 * Math.sin(a * 32) * (v.y > 0.12 && v.y < 0.42 ? 1 : 0.2); v.x *= k; v.z *= k; } }), ring(0x7a2a34, 0.386, 0.014, [0, 0.105, 0], { n: 44, sides: 6 }), ring(0x7a2a34, 0.212, 0.012, [0, 0.436, 0], { n: 32, sides: 6 }),
      ...many(30, (i, t) => { const a = t * TAU; return a > 2.35 && a < 3.93 ? [] : [can(i % 2 ? 0x7a2a34 : GOLD, 0.006, 0.013, 0.055, [Math.sin(a) * 0.387, 0.07, Math.cos(a) * 0.387], undefined, 6)]; }), ...many(3, (i, t) => rope(DULL, [[0, 0.43, 0], [Math.sin(t * TAU) * 0.205, 0.436, Math.cos(t * TAU) * 0.205]], 0.006, 2, false, 5)), can(GOLD, 0.02, 0.028, 0.03, [0, 0.445, 0], undefined, 12), ball(GOLD, [0, 0.48, 0], [0.02, 0.028, 0.02], undefined, 10),
      rope(GOLD, [[0.24, 0.1, 0.24], [0.243, 0.02, 0.243], [0.24, -0.07, 0.24]], 0.0045, 8, false, 4), ball(0x7a2a34, [0.24, -0.085, 0.24], 0.018, undefined, 8)], 0.36),
    shine: () => [{ g: new THREE.CircleGeometry(0.2, 24).rotateX(-Math.PI / 2).translate(0, 0.418, 0).rotateX(0.36), m: 'shade' }],
  },
  { // A ghost of your own
    still: () => [],
    top: { at: [0, 0.26, 0.02], how: 'bob', parts: () => { const G = 0xb4d8c4; return [turned(G, [[0.001, 0.045], [0.1, 0.05], [0.155, 0.02], [0.168, 0.012], [0.166, 0.03], [0.145, 0.09], [0.13, 0.17], [0.125, 0.25], [0.108, 0.318], [0.066, 0.362], [0.001, 0.378]], { n: 48, bend: (v) => { const r = Math.hypot(v.x, v.z), a = Math.atan2(v.x, v.z), low = Math.max(0, 1 - v.y / 0.13); if (r > 0.05) { const k = 1 + 0.1 * low * Math.sin(a * 7); v.x *= k; v.z *= k; v.y += low * 0.022 * Math.cos(a * 7); } v.z += Math.max(0, v.y - 0.1) ** 2 * 0.5; } }),
      ...[-1, 1].flatMap((s) => [horn(G, [[s * 0.115, 0.19, -0.02], [s * 0.165, 0.2, -0.05], [s * 0.2, 0.245, -0.07]], (t) => 0.036 * (1 - t * 0.45), 8, 10), ball(G, [s * 0.202, 0.25, -0.071], 0.022, undefined, 9), ball(BLACK, [s * 0.043, 0.275, -0.106], [0.018, 0.028, 0.012], [0.12, -s * 0.36, 0], 10), ball(0xc86a80, [s * 0.075, 0.232, -0.1], [0.018, 0.01, 0.006], [0, -s * 0.6, 0], 8)]), ball(BLACK, [0, 0.224, -0.125], [0.022, 0.018, 0.01], undefined, 10)]; } },
  },
];

// ---- Putting one on ----
const built = [];
// make: the worker's own way to turn a geometry into a mesh. Returns { root, top, how }: top is the part that moves.
export function createHat(n, make) {
  const model = HAT_MODELS[n] || HAT_MODELS[0], g = (built[n] ||= (() => { const still = model.still(); return { still: still.length ? mergeGeometries(still) : null, top: model.top ? mergeGeometries(model.top.parts()) : null, shine: (model.shine?.() || []).map((s) => ({ ...s, g: bare(s.g) })) }; })());
  const root = new THREE.Group(), top = model.top ? new THREE.Group() : null;
  if (g.still) root.add(make(g.still));
  if (top) { top.position.set(...model.top.at); top.add(make(g.top)); root.add(top); }
  for (const s of g.shine) { const m = new THREE.Mesh(s.g, light()[s.m]); (s.top ? top : root).add(m); }
  return { root, top, how: model.top?.how };
}
