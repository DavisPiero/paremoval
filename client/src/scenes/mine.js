// Landmines, the company's kind, and the switch that goes with them. A mine is a cake tin with a
// paint tin's worth of trouble in it; it does nothing until whoever laid it presses the switch.
// The rules are in shared/sim/mines.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lit } from './gi.js';
import { slab, smooth } from './parts.js';

const YELLOW = 0xd8a024, STEEL = 0x858d8e, DARK = 0x24262a, TAPE = 0xa8a294, RED = 0xa83424, BRASS = 0xb48a3a, LYING = [Math.PI / 2, 0, 0];
const can = (c, a, b, h, x = 0, y = 0, z = 0, rot, n = 20) => smooth(new THREE.CylinderGeometry(a, b, h, n), c, [x, y, z], rot), ring = (c, r, t, y) => smooth(new THREE.TorusGeometry(r, t, 6, 26), c, [0, y, 0], LYING);
const wire = (c, pts, r = 0.004) => smooth(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 14, r, 5), c);

export const mineParts = () => [
  can(STEEL, 0.17, 0.185, 0.055, 0, 0.0275), ring(DARK, 0.181, 0.008, 0.012), ring(STEEL, 0.168, 0.007, 0.055), can(YELLOW, 0.128, 0.14, 0.028, 0, 0.066), can(DARK, 0.062, 0.07, 0.018, 0, 0.086), can(RED, 0.045, 0.045, 0.012, 0, 0.098),
  ...[0, 1, 2, 3, 4, 5].map((i) => can(DARK, 0.0085, 0.0085, 0.012, Math.cos(i * 1.047 + 0.3) * 0.152, 0.06, Math.sin(i * 1.047 + 0.3) * 0.152, undefined, 6)), ...[0, 1, 2].map((i) => slab(DARK, 0.034, 0.02, 0.05, Math.sin(i * 2.094) * 0.18, 0.012, Math.cos(i * 2.094) * 0.18, [0, i * 2.094, 0], 0.004)),
  slab(TAPE, 0.05, 0.004, 0.27, 0.03, 0.082, 0, [0, 0.35, 0], 0.001), slab(DARK, 0.05, 0.03, 0.036, -0.082, 0.088, 0.05, [0, 0.5, 0], 0.004), can(STEEL, 0.0025, 0.004, 0.17, -0.09, 0.18, 0.054, [0.06, 0, 0.12], 6), can(BRASS, 0.006, 0.006, 0.01, -0.1, 0.264, 0.059, undefined, 8), // the receiver, and its bit of aerial
  wire(RED, [[-0.06, 0.1, 0.04], [-0.03, 0.125, 0.03], [0.0, 0.12, 0.01], [0.01, 0.1, 0]]), wire(BRASS, [[-0.07, 0.1, 0.03], [-0.05, 0.12, -0.02], [-0.02, 0.115, -0.03], [-0.01, 0.1, -0.02]]),
];
const LAMP = [-0.066, 0.108, 0.062];

// In the fist (the origin): a grip off a drill, a box, and one large button under its own little roof.
export const switchParts = () => [
  smooth(new THREE.CylinderGeometry(0.023, 0.027, 0.13, 12), DARK, [0, -0.045, 0.004]), slab(YELLOW, 0.07, 0.05, 0.062, 0, 0.044, 0.006, undefined, 0.009, 0.5), slab(DARK, 0.074, 0.008, 0.066, 0, 0.071, 0.006, undefined, 0.003), slab(TAPE, 0.073, 0.016, 0.02, 0, 0.044, -0.012, [0, 0, 0.05], 0.002),
  can(STEEL, 0.0022, 0.0034, 0.17, -0.026, 0.158, -0.014, [-0.1, 0, 0.08], 6), can(BRASS, 0.005, 0.005, 0.009, -0.033, 0.243, -0.0225, undefined, 8), ...[-1, 1].map((s) => slab(STEEL, 0.004, 0.026, 0.034, s * 0.024 - 0.004, 0.087, -0.004, undefined, 0.001)), wire(RED, [[0.03, 0.05, 0.03], [0.045, 0.02, 0.034], [0.034, -0.03, 0.028], [0.018, -0.06, 0.02]], 0.0034),
];
export const switchTop = () => [can(RED, 0.015, 0.0165, 0.017, -0.004, 0.084, -0.004, undefined, 16), can(0xc84a34, 0.0125, 0.015, 0.004, -0.004, 0.0945, -0.004, undefined, 16)];

const FLIGHT = 0.3, clamp01 = (v) => Math.max(0, Math.min(1, v));
export function createMines(scene) {
  const shape = mergeGeometries(mineParts()), steel = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.3 })), eye = new THREE.SphereGeometry(0.009, 10, 8), now = new Map(), from = new THREE.Vector3();
  let first = true, time = 0; const spare = make({ x: 0, y: -50, z: 0, yaw: 0 }); // so that the chip has met one
  function make(t) {
    const root = new THREE.Group(), body = new THREE.Mesh(shape, steel), lamp = new THREE.Mesh(eye, new THREE.MeshBasicMaterial()); body.castShadow = body.receiveShadow = true; lamp.position.set(...LAMP);
    root.add(body, lamp); root.position.set(t.x, t.y, t.z); root.rotation.y = t.yaw || 0; scene.add(root); return { root, lamp, by: t.by, age: 9, from: null };
  }
  return {
    lob(me) { let k = 1; for (const o of now.values()) if (o.by === me && o.age < 0.42) k = Math.min(k, o.age / 0.42); return k; },
    // laid: view.laid. hand(id): where somebody's hand is.
    update(dt, laid, hand) {
      time += dt;
      for (const [id, o] of now) if (!laid.some((t) => t.id === id)) { o.root.removeFromParent(); o.lamp.material.dispose(); now.delete(id); }
      for (const t of laid) {
        if (!now.has(t.id)) { const o = make(t); if (!first) { o.age = 0; o.from = hand(t.by).clone().sub(o.root.position); } now.set(t.id, o); }
        const o = now.get(t.id), k = clamp01((o.age += dt) / FLIGHT), f = o.from || from.set(0, 0, 0), hop = clamp01((o.age - FLIGHT) / 0.12);
        o.root.position.set(t.x + f.x * (1 - k), t.y + f.y * (1 - k * k) + Math.sin(hop * Math.PI) * 0.025, t.z + f.z * (1 - k)); o.root.rotation.set((1 - k) * -1.2, t.yaw || 0, Math.sin(hop * Math.PI) * 0.1);
        o.lamp.material.color.setRGB(1, 0.09, 0.03).multiplyScalar(t.hot ? 7 : (time + t.id * 0.3) % 1.4 < 0.16 ? 5 : 0.3);
      }
      first = false; spare.root.visible = false;
    },
  };
}
