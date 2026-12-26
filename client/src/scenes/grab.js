// The Lodger's hand, coming in through your locker door. Drawn right in front of your eyes.
import { lit } from './gi.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HUNT } from '../../../shared/constants/game.js';
import { smooth } from './parts.js';

const PALE = 0xa8a28c, NAIL = 0x2a2420;
const seg = (r1, r2, len) => mergeGeometries([smooth(new THREE.CylinderGeometry(r2, r1, len, 12), PALE, [0, len / 2, 0]), smooth(new THREE.SphereGeometry(r1 * 1.18, 14, 10), PALE)]);

export function createGrab(scene, camera) {
  const root = new THREE.Group(), material = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })), fingers = [];
  const make = (g) => { const m = new THREE.Mesh(g, material); m.frustumCulled = false; m.onBeforeRender = (r) => r.getContext().depthRange(0, 0.02); m.onAfterRender = (r) => r.getContext().depthRange(0, 1); return m; };
  // Forearm away from you, palm, four fingers with three joints each, and a thumb.
  root.add(make(mergeGeometries([smooth(new THREE.CylinderGeometry(0.026, 0.04, 0.95, 14), PALE, [0, -0.52, 0]), smooth(new THREE.SphereGeometry(1, 18, 14), PALE, [0, 0.03, 0], [0, 0, 0], [0.048, 0.075, 0.024]), smooth(new THREE.SphereGeometry(0.03, 14, 10), PALE, [0, -0.04, 0]), ...[-0.012, 0.012].map((x) => smooth(new THREE.CylinderGeometry(0.004, 0.006, 0.4, 6), PALE, [x, -0.26, 0.026]))])));
  for (const [x, y, spread, size] of [[-0.036, 0.09, 0.2, 0.9], [-0.012, 0.1, 0.06, 1.05], [0.013, 0.1, -0.07, 1], [0.036, 0.085, -0.22, 0.82], [0.052, 0.02, -0.95, 0.72]]) {
    const joints = []; let at = root;
    [[0.0115, 0.01, 0.075], [0.0098, 0.0085, 0.06], [0.0085, 0.004, 0.055]].forEach(([a, b, len], i) => {
      const g = new THREE.Group(), l = len * size;
      g.position.set(i ? 0 : x, i ? joints[i - 1].len : y, 0);
      if (!i) g.rotation.z = spread;
      g.add(make(i < 2 ? seg(a, b, l) : mergeGeometries([seg(a, b, l), smooth(new THREE.ConeGeometry(0.006, 0.035, 8), NAIL, [0, l + 0.008, 0.002])])));
      at.add(g); at = g; joints.push({ g, len: l, spread });
    });
    fingers.push(joints);
  }
  const light = new THREE.PointLight(0xb8d8c0, 0, 1.4, 1.2); // enough to see it by
  root.visible = false;
  scene.add(root, light);
  const v = new THREE.Vector3();
  return {
    // t: seconds since it touched the door, or -1 for not now.
    update(t) {
      root.visible = t > 0.55;
      light.intensity = 0;
      if (!root.visible) return;
      const k = Math.min(1, (t - 0.55) / (HUNT.reach - 0.55)), near = k * k * (3 - 2 * k), feel = Math.sin(t * 7) * (1 - near) * 0.05;
      // It feels about, low and to one side, then finds your face.
      v.set(0.26 * (1 - near) + feel, -0.3 + 0.24 * near + Math.sin(t * 5.3) * 0.02 * (1 - near), -0.72 + 0.47 * near).applyQuaternion(camera.quaternion).add(camera.position);
      root.position.copy(v);
      root.quaternion.copy(camera.quaternion);
      root.rotateX(1.15 - near * 0.25); root.rotateZ(0.5 * (1 - near) + Math.sin(t * 6) * 0.05);
      fingers.forEach((joints, i) => joints.forEach(({ g }, j) => { g.rotation.x = 0.12 + j * 0.16 + Math.sin(t * 11 + i * 1.3 + j) * 0.2 * (1 - near * 0.5) + (k > 0.92 ? 0.55 : 0); }));
      light.position.copy(camera.position); light.position.y += 0.12;
      light.intensity = 0.32 + near * 0.5;
    },
  };
}
