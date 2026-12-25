// The zapper's beam: a few jagged green strands between two points, redrawn every frame.
import * as THREE from 'three';

const STRANDS = 3, BITS = 14;

export function createBolt(scene) {
  const count = STRANDS * BITS, at = new Float32Array(count * 12), index = [];
  for (let i = 0; i < count; i++) { const n = i * 4; index.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage));
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 5, 1.1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  const along = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), across = new THREE.Vector3(), eye = new THREE.Vector3();
  const bend = (v) => v + (Math.random() - 0.5);

  return {
    mesh,
    hide() { mesh.visible = false; },
    show(from, to, camera) {
      mesh.visible = true;
      along.subVectors(to, from);
      const wild = Math.min(0.35, along.length() * 0.09);
      let n = 0;
      for (let s = 0; s < STRANDS; s++) {
        a.copy(from);
        let ox = 0, oy = 0, oz = 0;
        const thick = s ? 0.006 : 0.014;
        for (let i = 1; i <= BITS; i++) {
          const k = i / BITS, tie = Math.sin(k * Math.PI);
          ox = bend(ox * 0.6); oy = bend(oy * 0.6); oz = bend(oz * 0.6);
          b.copy(from).addScaledVector(along, k);
          b.x += ox * wild * tie; b.y += oy * wild * tie; b.z += oz * wild * tie;
          eye.subVectors(camera.position, a);
          across.subVectors(b, a).cross(eye).normalize().multiplyScalar(thick);
          for (const [p, d] of [[a, 1], [a, -1], [b, 1], [b, -1]]) { at[n++] = p.x + across.x * d; at[n++] = p.y + across.y * d; at[n++] = p.z + across.z * d; }
          a.copy(b);
        }
      }
      g.attributes.position.needsUpdate = true;
    },
  };
}

// Where a player's beam ends: on the monster it is biting, or whatever is in the way.
export function boltEnd(out, from, dir, monsters, wall, range) {
  let best = 0.93;
  out.copy(from).addScaledVector(dir, Math.min(wall, range));
  for (const m of monsters) {
    if (!m.zapped) continue;
    const x = m.x - from.x, y = m.y + 0.9 - from.y, z = m.z - from.z, d = Math.hypot(x, y, z) || 1, dot = (x * dir.x + z * dir.z) / Math.hypot(x, z) / Math.hypot(dir.x, dir.z);
    if (d < range + 1 && dot > best) { best = dot; out.set(m.x, m.y + Math.max(0.3, Math.min(1.8, from.y - m.y + dir.y * d)), m.z); }
  }
  return out;
}
