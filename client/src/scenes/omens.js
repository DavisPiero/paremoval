// Things that were not there a moment ago: wet footprints on the floor, from a doorway to right behind
// you (shared/sim/scares.js, 'prints'). One small set, drawn in one go, warmed behind the loading screen.
import * as THREE from 'three';
import { lit } from './gi.js';

const MOST = 26, LONG = 16; // prints, and how long they stay (s)
function foot() { // a bare foot: a sole, a heel and five toes, flat
  const s = new THREE.Shape(); s.absellipse(0, 0.045, 0.043, 0.062, 0, Math.PI * 2);
  const heel = new THREE.Shape(); heel.absellipse(0.004, -0.075, 0.031, 0.042, 0, Math.PI * 2);
  const toes = [[-0.032, 0.122, 0.017], [-0.01, 0.132, 0.012], [0.01, 0.129, 0.011], [0.027, 0.119, 0.01], [0.041, 0.104, 0.009]].map(([x, y, r]) => { const t = new THREE.Shape(); t.absellipse(x, y, r, r * 1.2, 0, Math.PI * 2); return t; });
  return new THREE.ShapeGeometry([s, heel, ...toes], 7).rotateX(-Math.PI / 2);
}
export function createOmens(scene, site) {
  if (!['hospital', 'snow', 'house', 'graveyard'].includes(site)) return null;
  const material = lit(new THREE.MeshStandardMaterial({ color: site === 'snow' ? 0x59656f : 0x14100e, roughness: site === 'snow' ? 1 : 0.16, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  const mesh = new THREE.InstancedMesh(foot(), material, MOST); mesh.frustumCulled = false; mesh.visible = false; mesh.receiveShadow = true; scene.add(mesh);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), size = new THREE.Vector3(); let left = 0;
  return {
    warm() { mesh.visible = true; return () => { mesh.visible = left > 0; }; },
    prints([x, , z], [tx, tz]) {
      const long = Math.hypot(tx - x, tz - z), n = Math.min(MOST, Math.max(2, Math.floor(long / 0.42))), way = Math.atan2(-(tx - x), -(tz - z)), sx = Math.cos(way) * 0.13, sz = -Math.sin(way) * 0.13;
      for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, side = i % 2 ? 1 : -1; q.setFromAxisAngle(up, way + side * -0.12); mesh.setMatrixAt(i, m.compose(at.set(x + (tx - x) * k + sx * side, 0.012, z + (tz - z) * k + sz * side), q, size.set(side * 1.25, 1, 1.25))); }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true; left = LONG; mesh.visible = true;
    },
    update(dt) { if (left <= 0) return; left -= dt; material.opacity = Math.min(0.85, Math.max(0, left / 4)); mesh.visible = left > 0; },
  };
}
