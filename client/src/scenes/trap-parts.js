// A trap, in pieces. Open, it is a steel flower lying on the floor: six petals round a small red eye.
// Each petal is five plates that slide out of one another, with a tooth on the end. Standing up,
// slid out and with the teeth folded in, the same pieces are a cage; slid back in, a catalyst.
import * as THREE from 'three';
import { rounded, smooth } from './parts.js';

export const PETALS = 6, PLATES = 5, PLATE = 0.36, BASE = 0.075; // PLATE: length of one plate (m)
const STEEL = 0x8b9698, DARK = 0x23262a, YELLOW = 0xe0a020, CORE = 0x8a3414;
const can = (c, a, b, h, x = 0, y = 0, z = 0, rot, n = 24) => smooth(new THREE.CylinderGeometry(a, b, h, n), c, [x, y, z], rot), box = (c, w, h, d, x = 0, y = 0, z = 0, rot, r = 0.006) => smooth(rounded(w, h, d, r), c, [x, y, z], rot), ring = (c, r, t, y) => smooth(new THREE.TorusGeometry(r, t, 8, 30), c, [0, y, 0], [Math.PI / 2, 0, 0]);

export const base = () => [
  can(DARK, 0.2, 0.215, 0.05, 0, 0.025, 0, undefined, 6), can(YELLOW, 0.185, 0.198, 0.022, 0, 0.058, 0, undefined, 6), can(DARK, 0.13, 0.15, 0.02, 0, 0.073), ring(STEEL, 0.1, 0.012, 0.085), ring(YELLOW, 0.058, 0.008, 0.086),
  ...Array.from({ length: PETALS }, (_, i) => { const a = (i * Math.PI) / 3 + Math.PI / 6; return can(STEEL, 0.017, 0.017, 0.13, Math.cos(a) * 0.178, 0.072, -Math.sin(a) * 0.178, [Math.PI / 2, 0, a - Math.PI / 2 + Math.PI / 2]); }),
];
// Standing up from its hinge, outside towards +z. n: 0 the outermost plate, 4 the innermost.
export const plate = () => [
  box(STEEL, 0.17, PLATE, 0.01, 0, PLATE / 2, 0), box(DARK, 0.11, PLATE * 0.62, 0.006, 0, PLATE / 2, 0.006), box(YELLOW, 0.17, 0.022, 0.014, 0, PLATE - 0.02, 0.001),
  ...[-1, 1].flatMap((s) => [box(STEEL, 0.016, PLATE, 0.022, s * 0.08, PLATE / 2, 0), can(DARK, 0.007, 0.007, 0.008, s * 0.062, 0.04, 0.008, [Math.PI / 2, 0, 0], 8), can(DARK, 0.007, 0.007, 0.008, s * 0.062, PLATE - 0.05, 0.008, [Math.PI / 2, 0, 0], 8)]),
];
// The tooth on the end: together six of them make the lid.
export const tooth = () => {
  const shape = new THREE.Shape([[-0.086, 0], [0.086, 0], [0.02, 0.145], [-0.02, 0.145]].map(([x, y]) => new THREE.Vector2(x, y)));
  return [smooth(new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1 }), YELLOW, [0, 0, -0.006]), can(DARK, 0.013, 0.013, 0.165, 0, 0, 0, [0, 0, Math.PI / 2], 10), box(DARK, 0.03, 0.09, 0.008, 0, 0.06, 0.012)];
};
// Where petal i's hinge is, and how it stands. fold: 0 flat on the floor .. 1 upright.
const m = new THREE.Matrix4(), t = new THREE.Matrix4();
export function hinge(i, fold, out, into) {
  return into.makeRotationY((i * Math.PI) / 3).multiply(m.makeTranslation(0, BASE + (1 - fold) * -0.02, out)).multiply(t.makeRotationX((1 - fold) * (Math.PI / 2 - 0.06)));
}
// Closed: how a full or empty one looks on a shelf, in the cart or on the floor.
export function closed(core = CORE) {
  const parts = [...base(), can(core, 0.115, 0.115, PLATE - 0.02, 0, BASE + PLATE / 2, 0), can(DARK, 0.055, 0.085, 0.035, 0, BASE + PLATE + 0.04, 0, undefined, 6), smooth(new THREE.TorusGeometry(0.055, 0.012, 8, 20), DARK, [0, BASE + PLATE + 0.085, 0])], h = new THREE.Matrix4();
  for (let i = 0; i < PETALS; i++) {
    hinge(i, 1, 0.155, h);
    for (const g of plate()) parts.push(g.applyMatrix4(h));
    const lean = h.clone().multiply(m.makeTranslation(0, PLATE, 0)).multiply(t.makeRotationX(-1.25));
    for (const g of tooth()) parts.push(g.applyMatrix4(lean));
  }
  return parts;
}
