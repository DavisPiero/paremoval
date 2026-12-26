// Valuables, first aid kits, catalysts, and the monster in the can: small models, and where each one is.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GOODS } from '../../../shared/constants/goods.js';
import { slotAt } from '../../../shared/sim/cart.js';
import { RELICS } from '../../../shared/constants/weapons.js';
import { armMaterials, makeArm } from './arms.js';
import { rounded, smooth } from './parts.js';
import { lit } from './gi.js';
import { getTextures } from './textures.js';
import { closed } from './trap-parts.js';

const ball = (c, x, y, z, a, b = a, d = a) => smooth(new THREE.SphereGeometry(1, 20, 14), c, [x, y, z], [0, 0, 0], [a, b, d]);
const can = (c, a, b, h, x = 0, y = 0, z = 0, rot) => smooth(new THREE.CylinderGeometry(a, b, h, 24), c, [x, y, z], rot);
const box = (c, w, h, d, x = 0, y = 0, z = 0, rot, r = 0.012) => smooth(rounded(w, h, d, r), c, [x, y, z], rot);
const ring = (c, r, t, x, y, z, rot) => smooth(new THREE.TorusGeometry(r, t, 10, 28), c, [x, y, z], rot);
const turned = (c, pts) => smooth(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(28), 32), c);
const gem = (c, r, h, x, y, z, rot) => smooth(new THREE.CylinderGeometry(0.001, r, h, 6), c, [x, y, z], rot);
const GOLD = 0xe0b040, BRASS = 0xb88a3c, DARK = 0x1c1a1c, WOOD = 0x7a4a2a, STEEL = 0x9aa6a8, BONE = 0xdcd2b0, GLASS = 0x8fd0b0;
const skull = () => [ball(BONE, 0, 0.13, 0.01, 0.085, 0.08, 0.1), box(BONE, 0.09, 0.06, 0.08, 0, 0.05, -0.04), ball(DARK, 0.034, 0.125, -0.075, 0.023, 0.025, 0.02), ball(DARK, -0.034, 0.125, -0.075, 0.023, 0.025, 0.02), box(DARK, 0.06, 0.006, 0.01, 0, 0.05, -0.08)];

const MODELS = {
  clock: () => [box(WOOD, 0.34, 0.06, 0.14, 0, 0.03), box(WOOD, 0.26, 0.2, 0.12, 0, 0.16), can(WOOD, 0.13, 0.13, 0.12, 0, 0.26, 0, [Math.PI / 2, 0, 0]), can(BONE, 0.09, 0.09, 0.01, 0, 0.24, -0.064, [Math.PI / 2, 0, 0]), ring(BRASS, 0.092, 0.009, 0, 0.24, -0.068), box(DARK, 0.008, 0.07, 0.006, 0, 0.265, -0.074), box(DARK, 0.05, 0.008, 0.006, 0.02, 0.24, -0.074)],
  radio: () => [box(WOOD, 0.36, 0.24, 0.15, 0, 0.12, 0, undefined, 0.05), box(0xc8b078, 0.17, 0.16, 0.01, -0.07, 0.12, -0.076), box(0xd8e060, 0.11, 0.05, 0.01, 0.1, 0.16, -0.076), can(DARK, 0.02, 0.02, 0.03, 0.07, 0.07, -0.08, [Math.PI / 2, 0, 0]), can(DARK, 0.02, 0.02, 0.03, 0.13, 0.07, -0.08, [Math.PI / 2, 0, 0])],
  cash: () => [box(0x2f5a44, 0.3, 0.12, 0.2, 0, 0.06), box(0x3a6e54, 0.31, 0.04, 0.21, 0, 0.135), ring(STEEL, 0.04, 0.007, 0, 0.17, 0), box(0x8fb070, 0.14, 0.03, 0.07, 0.05, 0.17, 0.03, [0, 0.4, 0])],
  vase: () => [turned(0x3c6aa8, [[0.001, 0], [0.06, 0.005], [0.11, 0.12], [0.1, 0.22], [0.045, 0.3], [0.06, 0.36], [0.05, 0.355]]), ring(GOLD, 0.108, 0.006, 0, 0.14, 0, [Math.PI / 2, 0, 0]), ring(GOLD, 0.06, 0.007, 0, 0.36, 0, [Math.PI / 2, 0, 0])],
  painting: () => [box(GOLD, 0.62, 0.05, 0.05, 0, 0.03), box(GOLD, 0.62, 0.05, 0.05, 0, 0.53), box(GOLD, 0.05, 0.5, 0.05, -0.285, 0.28), box(GOLD, 0.05, 0.5, 0.05, 0.285, 0.28), box(0x3a3226, 0.54, 0.46, 0.02, 0, 0.28), ball(0xc8a888, 0, 0.33, -0.01, 0.07, 0.09, 0.008), ball(0x5c2030, 0, 0.16, -0.01, 0.15, 0.1, 0.006), ball(DARK, 0.022, 0.345, -0.017, 0.01, 0.014, 0.004), ball(DARK, -0.022, 0.345, -0.017, 0.01, 0.014, 0.004)],
  silver: () => [turned(0xc4ccce, [[0.001, 0], [0.09, 0.005], [0.03, 0.03], [0.025, 0.1], [0.12, 0.17], [0.13, 0.24], [0.12, 0.235]]), can(0xc4ccce, 0.012, 0.012, 0.26, 0.16, 0.02, 0.02, [Math.PI / 2, 0, 0.2]), can(0xc4ccce, 0.012, 0.012, 0.24, -0.16, 0.02, 0, [Math.PI / 2, 0, -0.3])],
  tv: () => [box(WOOD, 0.66, 0.48, 0.42, 0, 0.3, 0, undefined, 0.05), box(0x4a5a4a, 0.42, 0.34, 0.03, -0.07, 0.32, -0.205, undefined, 0.06), can(DARK, 0.03, 0.03, 0.03, 0.24, 0.4, -0.215, [Math.PI / 2, 0, 0]), can(DARK, 0.03, 0.03, 0.03, 0.24, 0.31, -0.215, [Math.PI / 2, 0, 0]), can(STEEL, 0.006, 0.006, 0.36, 0.1, 0.7, 0, [0, 0, -0.5]), can(STEEL, 0.006, 0.006, 0.36, -0.1, 0.7, 0, [0, 0, 0.5]), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => can(WOOD, 0.02, 0.015, 0.08, a * 0.26, 0.03, b * 0.15))],
  doll: () => [turned(0xa83a50, [[0.12, 0], [0.09, 0.12], [0.04, 0.2], [0.001, 0.21]]), ball(0xe8c8b0, 0, 0.27, 0, 0.065, 0.07, 0.065), ball(0x3a2014, 0, 0.29, 0.015, 0.075, 0.07, 0.07), ball(DARK, 0.024, 0.275, -0.058, 0.012), ball(DARK, -0.024, 0.275, -0.058, 0.012), can(0xe8c8b0, 0.014, 0.012, 0.13, 0.09, 0.14, 0, [0, 0, 0.8]), can(0xe8c8b0, 0.014, 0.012, 0.13, -0.09, 0.14, 0, [0, 0, -0.8])],
  scope: () => [box(DARK, 0.16, 0.03, 0.2, 0, 0.015), can(STEEL, 0.02, 0.02, 0.24, 0, 0.14, 0.07), box(DARK, 0.1, 0.012, 0.1, 0, 0.11, -0.02), can(BRASS, 0.03, 0.024, 0.2, 0, 0.26, -0.02, [-0.35, 0, 0]), can(DARK, 0.024, 0.03, 0.05, 0, 0.365, 0.02, [-0.35, 0, 0]), can(BRASS, 0.028, 0.028, 0.03, 0.03, 0.18, 0.07, [0, 0, Math.PI / 2])],
  heart: () => [box(0xc4ccb8, 0.44, 0.36, 0.34, 0, 0.42, 0, undefined, 0.04), box(0x0c2814, 0.28, 0.2, 0.02, -0.04, 0.45, -0.17), box(0x70ff90, 0.24, 0.008, 0.01, -0.04, 0.44, -0.182), box(0x70ff90, 0.008, 0.1, 0.01, 0, 0.46, -0.182), can(STEEL, 0.02, 0.02, 0.24, 0, 0.13), box(DARK, 0.42, 0.03, 0.34, 0, 0.03), ...[0.36, 0.44, 0.52].map((y) => can(0xb42a2a, 0.014, 0.014, 0.02, 0.16, y, -0.175, [Math.PI / 2, 0, 0]))],
  organ: () => [can(GLASS, 0.1, 0.1, 0.24, 0, 0.13), can(BRASS, 0.105, 0.105, 0.03, 0, 0.26), can(BRASS, 0.105, 0.105, 0.02, 0, 0.01), ball(0xb04850, 0, 0.12, -0.05, 0.065, 0.075, 0.065), can(0xe0d8b8, 0.101, 0.101, 0.06, 0, 0.06)],
  pills: () => [box(0xc8c0a0, 0.44, 0.26, 0.3, 0, 0.13), box(0xb42a2a, 0.16, 0.045, 0.01, 0, 0.14, -0.152), box(0xb42a2a, 0.045, 0.16, 0.011, 0, 0.14, -0.152), can(0xc87830, 0.035, 0.035, 0.1, -0.1, 0.3, 0), can(0xf0ece0, 0.037, 0.037, 0.025, -0.1, 0.36, 0), can(0xc87830, 0.035, 0.035, 0.1, 0.06, 0.3, 0.05)],
  skull,
  drill: () => [box(0x2f7a5a, 0.09, 0.09, 0.24, 0, 0.2, 0, undefined, 0.035), can(DARK, 0.02, 0.035, 0.07, 0, 0.2, -0.15, [-Math.PI / 2, 0, 0]), can(STEEL, 0.004, 0.009, 0.14, 0, 0.2, -0.25, [-Math.PI / 2, 0, 0]), box(DARK, 0.055, 0.15, 0.065, 0, 0.1, 0.05, [0.2, 0, 0], 0.02), box(0x2f7a5a, 0.09, 0.05, 0.12, 0, 0.025, 0.06)],
  copper: () => [0, 1, 2, 3].map((i) => ring(0xd07a40, 0.17 - (i % 2) * 0.015, 0.032, 0, 0.035 + i * 0.05, 0, [Math.PI / 2, 0, 0])),
  safe: () => [box(0x4a5458, 0.56, 0.56, 0.5, 0, 0.3, 0, undefined, 0.04), box(0x5c686c, 0.46, 0.46, 0.03, 0, 0.3, -0.255), can(STEEL, 0.06, 0.06, 0.04, 0.08, 0.32, -0.28, [Math.PI / 2, 0, 0]), ring(BRASS, 0.07, 0.012, -0.1, 0.3, -0.29), box(DARK, 0.5, 0.03, 0.44, 0, 0.015)],
  blueprint: () => [can(0x3c62a0, 0.035, 0.035, 0.5, 0, 0.04, 0, [0, 0, Math.PI / 2]), can(0x4a72b4, 0.035, 0.035, 0.46, 0.02, 0.04, 0.075, [0, 0.1, Math.PI / 2]), can(0x3c62a0, 0.035, 0.035, 0.48, 0, 0.1, 0.04, [0, -0.08, Math.PI / 2]), ring(0xb42a2a, 0.037, 0.005, 0.1, 0.1, 0.04, [0, Math.PI / 2, 0])],
  jack: () => [ball(GOLD, 0, 0.05, 0, 0.16, 0.13, 0.18), ball(GOLD, 0, 0.05, -0.06, 0.17, 0.015, 0.19), ring(GOLD, 0.12, 0.018, 0, 0.06, 0, [0, Math.PI / 2, 0])],
  crystal: () => [gem(0x70e0a0, 0.06, 0.34, 0, 0.17, 0), gem(0x90f0b8, 0.045, 0.24, 0.07, 0.11, 0.02, [0, 0, -0.5]), gem(0x58c890, 0.045, 0.22, -0.06, 0.1, -0.02, [0.2, 0, 0.55]), gem(0x80e8a8, 0.03, 0.16, 0.01, 0.07, -0.07, [-0.7, 0, 0]), ball(0x4a4a44, 0, 0.02, 0, 0.11, 0.04, 0.1)],
  valve: () => [ring(0xc23a2a, 0.17, 0.02, 0, 0.26, 0, [Math.PI / 2, 0, 0]), box(0xc23a2a, 0.32, 0.018, 0.03, 0, 0.26), box(0xc23a2a, 0.03, 0.018, 0.32, 0, 0.26), can(BRASS, 0.03, 0.03, 0.14, 0, 0.18), can(BRASS, 0.08, 0.08, 0.3, 0, 0.09, 0, [Math.PI / 2, 0, 0]), can(BRASS, 0.11, 0.11, 0.03, 0, 0.1, -0.15, [Math.PI / 2, 0, 0]), can(BRASS, 0.11, 0.11, 0.03, 0, 0.1, 0.15, [Math.PI / 2, 0, 0])],
  lantern: () => [can(BRASS, 0.08, 0.09, 0.07, 0, 0.035), can(0xffd890, 0.055, 0.055, 0.13, 0, 0.13), can(BRASS, 0.04, 0.08, 0.06, 0, 0.225), ring(STEEL, 0.07, 0.006, 0, 0.29, 0), ...[0, 1, 2, 3].map((i) => can(BRASS, 0.005, 0.005, 0.14, Math.cos(i * 1.57) * 0.07, 0.13, Math.sin(i * 1.57) * 0.07))],
  ore: () => [ball(0x4c4844, 0, 0.2, 0, 0.3, 0.2, 0.25), ball(0x5a544e, 0.16, 0.24, 0.05, 0.16, 0.15, 0.16), ...[[-0.12, 0.32, -0.12], [0.1, 0.34, -0.08], [0.2, 0.2, -0.16], [-0.2, 0.18, -0.15], [0, 0.18, -0.24], [-0.05, 0.38, 0.05]].map(([x, y, z], i) => ball(GOLD, x, y, z, 0.035 + (i % 3) * 0.012, 0.03, 0.04))],
  fossil: () => [box(0x8a8270, 0.32, 0.06, 0.28, 0, 0.03, 0, undefined, 0.025), ...[0.1, 0.07, 0.045, 0.022].map((r, i) => ring(0xd0c4a0, r, 0.014, i * 0.008, 0.065, 0, [Math.PI / 2, 0, 0]))],
  urn: () => [turned(0x4c6a60, [[0.001, 0], [0.07, 0.005], [0.05, 0.04], [0.12, 0.16], [0.11, 0.26], [0.06, 0.3]]), can(0x5c7a70, 0.02, 0.075, 0.05, 0, 0.325), ball(GOLD, 0, 0.365, 0, 0.022), ring(GOLD, 0.115, 0.007, 0, 0.2, 0, [Math.PI / 2, 0, 0]), ring(0x4c6a60, 0.035, 0.01, 0.135, 0.22, 0), ring(0x4c6a60, 0.035, 0.01, -0.135, 0.22, 0)],
  ring: () => [box(0x5c1c2c, 0.16, 0.05, 0.12, 0, 0.025), ring(GOLD, 0.03, 0.007, -0.03, 0.08, 0), ring(GOLD, 0.03, 0.007, 0.04, 0.08, 0.01, [0, 0.6, 0]), ball(0x80f0a0, -0.03, 0.116, 0, 0.013), ball(0xff7060, 0.04, 0.116, 0.01, 0.013), box(0x5c1c2c, 0.16, 0.1, 0.02, 0, 0.09, 0.06, [0.3, 0, 0])],
  bust: () => [box(0xc4c4b8, 0.3, 0.1, 0.26, 0, 0.05), can(0xc4c4b8, 0.07, 0.11, 0.1, 0, 0.15), ball(0xd0d0c4, 0, 0.27, 0, 0.21, 0.12, 0.12), can(0xd0d0c4, 0.055, 0.07, 0.12, 0, 0.39), ball(0xd0d0c4, 0, 0.52, 0, 0.09, 0.125, 0.105), ball(0xb8b8ac, 0, 0.58, 0.02, 0.1, 0.09, 0.105), ball(0xd0d0c4, 0, 0.51, -0.105, 0.015, 0.03, 0.02)],
  candle: () => [can(BRASS, 0.05, 0.11, 0.04, 0, 0.02), can(BRASS, 0.015, 0.02, 0.3, 0, 0.18), smooth(new THREE.TorusGeometry(0.14, 0.012, 8, 24, Math.PI), BRASS, [0, 0.34, 0], [Math.PI, 0, 0]), ...[-0.14, 0, 0.14].flatMap((x) => [can(BRASS, 0.035, 0.02, 0.03, x, 0.35), can(BONE, 0.018, 0.018, 0.11, x, 0.42), ball(0xffc860, x, 0.49, 0, 0.009, 0.02, 0.009)])],
  medkit: () => [box(0xd8d4c4, 0.32, 0.2, 0.14, 0, 0.1, 0, undefined, 0.03), box(0xb42a2a, 0.12, 0.036, 0.01, 0, 0.1, -0.072), box(0xb42a2a, 0.036, 0.12, 0.011, 0, 0.1, -0.072), box(0xb42a2a, 0.12, 0.01, 0.036, 0, 0.201, 0), box(0xb42a2a, 0.036, 0.011, 0.12, 0, 0.201, 0), ring(DARK, 0.04, 0.009, 0, 0.21, 0)],
  catalyst: () => closed(0x3a5048),
  caught: () => closed(),
};
export const GOODS_IDS = Object.keys(MODELS);

const cache = {};
let material = null;
const glowing = {};
// The mesh for one kind of thing. Shapes are shared; valuables catch a little light of their own.
export function goodsMesh(kind, preset) {
  if (RELICS[kind]) return relicMesh(kind, preset);
  const geometry = (cache[kind] ||= mergeGeometries(MODELS[kind]().map((g) => { g.setIndex(null); return g; })));
  material ||= lit(new THREE.MeshStandardMaterial({ vertexColors: true, map: getTextures(preset).metal, roughness: 0.42, metalness: 0.12, emissive: 0xffffff, emissiveIntensity: 0.03 }));
  if (kind === 'caught') glowing.caught ||= lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3, emissive: 0xff5a20, emissiveIntensity: 0.07 }));
  const m = new THREE.Mesh(geometry, glowing[kind] || material);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// An artifact doesn't lie down like other things. It hangs in the air, upright, and turns.
let old = null;
function relicMesh(kind, preset) {
  const g = new THREE.Group(), a = makeArm(kind, (old ||= armMaterials(preset))), box = new THREE.Box3(), mid = new THREE.Vector3(), tall = ['staff', 'bone', 'horn', 'mask'].includes(kind);
  if (tall) a.root.rotation.z = 0.25; else a.root.rotation.x = 0.35;
  a.root.scale.setScalar(kind === 'staff' ? 0.8 : 1); a.root.updateMatrixWorld(true); box.setFromObject(a.root); box.getCenter(mid); a.root.position.sub(mid).setY(-box.min.y); g.add(a.root); g.userData.relic = a;
  return g;
}

// Everything lying about, standing in the cart or hanging in somebody's beam. Moving things
// are smoothed a little, so 60 steps a second (or 20 over the network) never shows.
export function createGoods(scene, preset) {
  const shown = new Map(), v = new THREE.Vector3();
  let time = 0;
  return {
    shown,
    update(dt, items, cart) {
      time += dt;
      for (const [id, o] of shown) if (!items.some((i) => i.id === id && i.kind === o.kind)) { o.mesh.removeFromParent(); shown.delete(id); }
      for (const i of items) {
        let o = shown.get(i.id);
        if (!o) { o = { kind: i.kind, mesh: goodsMesh(i.kind, preset), at: null, spin: (i.id * 2.4) % 6.28, tip: 0, roll: 0 }; shown.set(i.id, o); scene.add(o.mesh); }
        const { mesh } = o, inCart = i.slot >= 0 && cart, weight = GOODS[i.kind].weight;
        if (inCart) v.set(...slotAt(cart, i.slot)); else v.set(i.x, i.y, i.z);
        if (!o.at || o.at.distanceTo(v) > 4) o.at = v.clone();
        const dx = v.x - o.at.x, dz = v.z - o.at.z;
        o.settle = inCart ? Math.min(1, (o.settle || 0) + dt * 5) : 0; // drops into its place, then rides along stiffly
        o.at.lerp(v, inCart && o.settle >= 1 ? 1 : 1 - Math.exp(-(i.by ? 30 : 18) * dt));
        // Swings and tips with its own speed while it hangs.
        const k = Math.min(1, dt * 8), far = i.by ? 0.9 : 0;
        o.tip += (Math.max(-far, Math.min(far, dz * 7)) - o.tip) * k; o.roll += (Math.max(-far, Math.min(far, -dx * 7)) - o.roll) * k;
        if (i.by) o.spin += dt * 0.35;
        const shiver = i.kind === 'caught' && Math.sin(time * 1.7 + i.id) > 0.2 ? Math.sin(time * 23) * 0.05 : 0;
        mesh.position.copy(o.at);
        mesh.rotation.set(o.tip, inCart ? cart.yaw + ((i.id * 1.57) % 0.6) : o.spin, o.roll + shiver);
        if (mesh.userData.relic) { const rest = i.by ? 0 : 1; mesh.position.y += (0.12 + Math.sin(time * 1.6) * 0.05) * rest; if (rest) o.spin += dt * 0.7; mesh.userData.relic.update(dt, 0.25, 1.5 + Math.sin(time * 2.3) * 0.7); }
        mesh.scale.setScalar(inCart ? [1, 0.75, 0.62][weight - 1] : 1);
      }
    },
  };
}
