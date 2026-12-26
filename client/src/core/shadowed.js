import * as THREE from 'three';

// Moving things and rows of things each get shadow materials of their own. Sharing one with the
// walls makes three.js work out its shader again every time it goes from one to the other.
const shadow = {};
const blank = (m) => { m.colorWrite = m.depthWrite = false; return m; };
export function shadowed(mesh, { lamps = true } = {}) {
  const kind = mesh.isSkinnedMesh ? 'skin' : mesh.isInstancedMesh ? (mesh.instanceColor ? 'tinted' : 'many') : 'one';
  mesh.customDepthMaterial = shadow[kind] ||= new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking });
  // Lamps redraw their shadows only now and then, so a monster would leave its shadow behind on the wall.
  mesh.customDistanceMaterial = lamps ? (shadow[`${kind}Far`] ||= new THREE.MeshDistanceMaterial()) : (shadow[`${kind}None`] ||= blank(new THREE.MeshDistanceMaterial()));
  return mesh;
}
