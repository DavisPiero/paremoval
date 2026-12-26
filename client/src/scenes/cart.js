// The cart: a wire hospital trolley somebody painted yellow. Its shape follows CART in
// shared/constants/game.js; what stands in it is drawn by goods.js.
import { lit } from './gi.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CART } from '../../../shared/constants/game.js';
import { rounded, smooth } from './parts.js';
import { getTextures } from './textures.js';

const YELLOW = 0xd8a424, STEEL = 0x8f9a9c, DARK = 0x1c1a1c, W = CART.width / 2, L = CART.length / 2, B = CART.bed, H = CART.high;
const rod = (c, a, b, r = 0.012) => { const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), d = to.clone().sub(from), g = new THREE.CylinderGeometry(r, r, d.length(), 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return smooth(g, c, from.add(to).multiplyScalar(0.5).toArray()); };
let shape = null, wheel = null, material = null;

export function createCart(scene, preset) {
  shape ||= mergeGeometries([
    smooth(rounded(W * 2, 0.04, L * 2, 0.015), YELLOW, [0, B - 0.03, 0]), smooth(rounded(W * 1.7, 0.02, L * 1.7, 0.008), DARK, [0, B - 0.005, 0]),
    // Basket: posts, two rails, bars between.
    ...[[-W, -L], [W, -L], [-W, L], [W, L]].flatMap(([x, z]) => [rod(YELLOW, [x, B, z], [x, H, z], 0.017), rod(STEEL, [x * 0.86, 0.14, z * 0.84], [x * 0.92, B - 0.03, z * 0.9], 0.018)]),
    ...[B + 0.2, H].flatMap((y, i) => { const r = i ? 0.018 : 0.01, c = i ? YELLOW : STEEL; return [rod(c, [-W, y, -L], [W, y, -L], r), rod(c, [-W, y, L], [W, y, L], r), rod(c, [-W, y, -L], [-W, y, L], r), rod(c, [W, y, -L], [W, y, L], r)]; }),
    ...Array.from({ length: 7 }, (_, i) => -L + ((i + 1) * 2 * L) / 8).flatMap((z) => [-W, W].map((x) => rod(STEEL, [x, B, z], [x, H, z], 0.006))),
    ...Array.from({ length: 5 }, (_, i) => -W + ((i + 1) * 2 * W) / 6).flatMap((x) => [-L, L].map((z) => rod(STEEL, [x, B, z], [x, H, z], 0.006))),
    // A handle at each end, so nobody has to walk round it.
    ...[-1, 1].flatMap((s) => [rod(STEEL, [-W, H - 0.02, s * L], [-W, H + 0.07, s * (L + 0.13)], 0.014), rod(STEEL, [W, H - 0.02, s * L], [W, H + 0.07, s * (L + 0.13)], 0.014), rod(DARK, [-W, H + 0.07, s * (L + 0.13)], [W, H + 0.07, s * (L + 0.13)], 0.021)]),
    smooth(rounded(0.3, 0.13, 0.015, 0.006), 0xe8e2c8, [0, B + 0.1, -L - 0.012]), smooth(rounded(0.3, 0.13, 0.015, 0.006), 0xe8e2c8, [0, B + 0.1, L + 0.012]),
  ]);
  wheel ||= mergeGeometries([smooth(new THREE.CylinderGeometry(0.075, 0.075, 0.035, 20), DARK, [0, 0, 0], [0, 0, Math.PI / 2]), smooth(new THREE.CylinderGeometry(0.03, 0.03, 0.042, 12), STEEL, [0, 0, 0], [0, 0, Math.PI / 2])]);
  material ||= lit(new THREE.MeshStandardMaterial({ vertexColors: true, map: getTextures(preset).metal, roughness: 0.45, metalness: 0.25, emissive: 0xffffff, emissiveIntensity: 0.012 }));
  const root = new THREE.Group(), make = (g) => { const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; return m; };
  root.add(make(shape));
  const wheels = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => { const w = make(wheel), arm = new THREE.Group(); arm.position.set(a * W * 0.82, 0.075, b * L * 0.8); arm.add(w); root.add(arm); return { arm, w }; });
  root.visible = false;
  scene.add(root);
  let was = null, rattle = 0;
  return {
    root, speed: 0,
    // c: { x, z, yaw } or null.
    update(dt, c) {
      root.visible = !!c;
      if (!c) { was = null; this.speed = 0; return; }
      const dx = was ? c.x - was.x : 0, dz = was ? c.z - was.z : 0, d = Math.hypot(dx, dz);
      this.speed += ((dt > 0 && d < 1 ? d / dt : 0) - this.speed) * Math.min(1, dt * 10);
      // Slow enough for any screen to show. Faster than about 60 radians a second it flickers instead of rolling.
      rattle += d * 7;
      root.position.set(c.x, (1 + Math.sin(rattle)) * 0.0015 * Math.min(1, this.speed), c.z);
      root.rotation.set(0, c.yaw, Math.sin(rattle * 0.61) * 0.003 * Math.min(1, this.speed));
      if (d > 1e-4) for (const { arm, w } of wheels) { const want = Math.atan2(-dx, -dz) - c.yaw; arm.rotation.y += Math.atan2(Math.sin(want - arm.rotation.y), Math.cos(want - arm.rotation.y)) * Math.min(1, d * 12); w.rotation.x -= d / 0.075; }
      was = { x: c.x, z: c.z };
    },
  };
}
