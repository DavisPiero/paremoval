// What a lamp looks like: hospital tubes, lampshades, caged bulbs, dish lights, lanterns. The
// solid part and the glowing part are one mesh each per shape, however many lamps there are.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const at = (g, x, y, z, rx = 0, rz = 0) => { g = g.index ? g.toNonIndexed() : g; if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); return g.translate(x, y, z); };
const box = (w, h, d, ...p) => at(new THREE.BoxGeometry(w, h, d), ...p), can = (a, b, h, n, ...p) => at(new THREE.CylinderGeometry(a, b, h, n), ...p), ring = (r, t, ...p) => at(new THREE.TorusGeometry(r, t, 6, 20), ...p);
const lathe = (pts, ...p) => at(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 28), ...p);
// [solid, glow, paint, metal?]. y 0 is where the lamp hangs from.
const SHAPES = {
  tube: () => [[box(1.24, 0.05, 0.2, 0, 0.02, 0), box(0.05, 0.09, 0.17, -0.6, -0.03, 0), box(0.05, 0.09, 0.17, 0.6, -0.03, 0)], [can(0.017, 0.017, 1.14, 10, 0, -0.045, 0.045, 0, Math.PI / 2), can(0.017, 0.017, 1.14, 10, 0, -0.045, -0.045, 0, Math.PI / 2)], 0xb8beb4],
  shade: () => [[lathe([[0.05, 0.01], [0.06, -0.02], [0.012, -0.03]], 0, 0.04, 0), can(0.006, 0.006, 0.14, 6, 0, -0.05, 0), lathe([[0.07, -0.1], [0.14, -0.12], [0.24, -0.26], [0.245, -0.262], [0.145, -0.115], [0.07, -0.095]], 0, 0, 0)], [at(new THREE.SphereGeometry(0.045, 14, 10), 0, -0.2, 0)], 0x5c7050],
  cage: () => [[can(0.06, 0.07, 0.07, 14, 0, 0.01, 0), ...[0, 1, 2, 3, 4, 5].map((i) => at(new THREE.TorusGeometry(0.085, 0.004, 5, 12, Math.PI).rotateZ(Math.PI).rotateY((i * Math.PI) / 6), 0, -0.1, 0)), ring(0.086, 0.004, 0, -0.1, 0, Math.PI / 2), ring(0.078, 0.004, 0, -0.14, 0, Math.PI / 2)], [at(new THREE.CapsuleGeometry(0.036, 0.05, 4, 12), 0, -0.08, 0)], 0x6c6a60],
  dish: () => [[can(0.05, 0.05, 0.06, 12, 0, 0.02, 0), can(0.012, 0.012, 0.3, 8, 0, -0.14, 0), lathe([[0.05, -0.24], [0.09, -0.27], [0.12, -0.33], [0.29, -0.42], [0.3, -0.44], [0.285, -0.43], [0.11, -0.345], [0.05, -0.29]], 0, 0, 0)], [at(new THREE.SphereGeometry(0.075, 16, 12), 0, -0.36, 0)], 0x3c5a4c],
  bowl: () => [[...[0, 1, 2].map((i) => at(new THREE.CylinderGeometry(0.006, 0.006, 0.34, 5).rotateZ(0.5).translate(0.085, -0.15, 0).rotateY((i * Math.PI * 2) / 3), 0, 0, 0)), lathe([[0.02, -0.44], [0.12, -0.41], [0.18, -0.33], [0.19, -0.3], [0.17, -0.32], [0.1, -0.39]], 0, 0, 0)], [at(new THREE.SphereGeometry(0.13, 10, 6).scale(1, 0.4, 1), 0, -0.33, 0), at(new THREE.ConeGeometry(0.07, 0.2, 7), 0.02, -0.22, 0), at(new THREE.ConeGeometry(0.045, 0.14, 6), -0.06, -0.25, 0.03)], 0x2c2422],
  lantern: () => [[box(0.2, 0.02, 0.2, 0, -0.3, 0), at(new THREE.ConeGeometry(0.16, 0.1, 4).rotateY(Math.PI / 4), 0, -0.01, 0), ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => box(0.014, 0.26, 0.014, a * 0.085, -0.17, b * 0.085))], [at(new THREE.SphereGeometry(0.04, 12, 10).scale(1, 1.6, 1), 0, -0.18, 0)], 0x3a3630],
};

// Returns { set(i, colour), changed() } for the glow of lamp number i.
export function fittings(scene, lamps, lit) {
  const where = [], glows = [], m = new THREE.Matrix4(), DEAD = new THREE.Color(0x141412);
  for (const shape of new Set(lamps.map((l) => l.shape))) {
    const list = lamps.map((l, i) => [l, i]).filter(([l]) => l.shape === shape), [solid, light, paint] = SHAPES[shape]();
    const body = new THREE.InstancedMesh(mergeGeometries(solid), lit(new THREE.MeshStandardMaterial({ color: paint, roughness: 0.45, metalness: 0.4, side: THREE.DoubleSide, emissive: paint, emissiveIntensity: 0.02 })), list.length);
    const glow = new THREE.InstancedMesh(mergeGeometries(light), new THREE.MeshBasicMaterial({ color: 0xffffff }), list.length);
    list.forEach(([l, i], k) => {
      m.makeRotationY((l.pos.x * 3 + l.pos.z) % 2 > 1 ? Math.PI / 2 : 0).setPosition(l.pos.x, l.pos.y, l.pos.z);
      body.setMatrixAt(k, m); glow.setMatrixAt(k, m); glow.setColorAt(k, l.on ? l.color.clone().multiplyScalar(9) : DEAD); where[i] = [glow, k];
    });
    body.frustumCulled = glow.frustumCulled = false; body.name = 'fittings';
    scene.add(body, glow); glows.push(glow);
  }
  return { set(i, c) { where[i][0].setColorAt(where[i][1], c); }, changed() { for (const g of glows) g.instanceColor.needsUpdate = true; } };
}
