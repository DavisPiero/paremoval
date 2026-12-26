// Draws every swinging door leaf in one go. The angles come from the simulation.
import * as THREE from 'three';
import { shadowed } from '../core/shadowed.js';

const T = 0.05;
// One leaf, one metre long, hinge at x = 0. [kind, x0, x1, y0, y1, z0, z1]
const LEAF = [
  ['door', 0, 1, 0.015, 2.185, -T / 2, T / 2],
  ...[-1, 1].flatMap((s) => [[0.1, 0.46, 1.18, 2.04], [0.54, 0.9, 1.18, 2.04], [0.1, 0.46, 0.18, 0.86], [0.54, 0.9, 0.18, 0.86]]
    .map(([x0, x1, y0, y1]) => ['door', x0, x1, y0, y1, s > 0 ? T / 2 : -T / 2 - 0.012, s > 0 ? T / 2 + 0.012 : -T / 2])),
  ['metal', 0.88, 0.96, 0.94, 1.1, -T / 2 - 0.02, T / 2 + 0.02],
  ['metal', 0.8, 0.94, 1.0, 1.035, -T / 2 - 0.06, -T / 2 - 0.03],
  ['metal', 0.8, 0.94, 1.0, 1.035, T / 2 + 0.03, T / 2 + 0.06],
];
export const leafBoxes = LEAF.map(([kind, x0, x1, y0, y1, z0, z1]) => ({
  kind, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0],
}));

export function createDoors(scene, leaves, geometry, material) {
  if (!leaves.length) return { update: () => [] };
  const mesh = new THREE.InstancedMesh(geometry, material, leaves.length);
  mesh.name = 'doors';
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false; shadowed(mesh);
  scene.add(mesh);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), size = new THREE.Vector3();
  const shown = leaves.map(() => NaN);
  const moving = [];
  return {
    // Eases towards the simulated angle: smooth on fast screens, and it hides small
    // corrections from the server. Returns the leaves that moved.
    update(dt) {
      moving.length = 0;
      leaves.forEach((l, i) => {
        if (shown[i] === l.angle) return;
        let a = Number.isNaN(shown[i]) ? l.angle : shown[i] + (l.angle - shown[i]) * (1 - Math.exp(-32 * dt));
        if (Math.abs(a - l.angle) < 0.001) a = l.angle;
        shown[i] = a;
        q.setFromAxisAngle(up, Math.atan2(-l.uz, l.ux) + a);
        mesh.setMatrixAt(i, m.compose(at.set(l.hx, 0, l.hz), q, size.set(l.len, 1, 1)));
        moving.push(l);
      });
      if (moving.length) mesh.instanceMatrix.needsUpdate = true;
      return moving;
    },
  };
}
