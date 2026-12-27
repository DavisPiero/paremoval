// What a pose is made of (emotes.js and dances.js are lists of them), and how to get from one to another.
// x, y: the whole body aside and up. yaw, roll, lean (+ is forward): the whole body turned. suck: how far into the
// suit the helmet is, 0..1. nod (+ is up), tilt: the head. armR.. foreL: [x, y, z], see emotes.js. stepR, stepL: a boot
// lifted forward, 0..1. wide: how far the boots are apart.
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const rest = () => ({ x: 0, y: 0, yaw: 0, roll: 0, lean: 0, suck: 0, nod: 0, tilt: 0, armR: [0.1, 0, 0.42], armL: [0.1, 0, -0.42], foreR: [0.5, 0, -0.18], foreL: [0.5, 0, 0.18], stepR: 0, stepL: 0, wide: 0.1 });
export const pose = (o) => Object.assign(rest(), o);
export function mix(a, b, k) {
  if (k <= 0) return a; if (k >= 1) return b;
  const o = {}; for (const n of Object.keys(a)) o[n] = Array.isArray(a[n]) ? a[n].map((v, i) => v + (b[n][i] - v) * k) : a[n] + (b[n] - a[n]) * k;
  return o;
}
