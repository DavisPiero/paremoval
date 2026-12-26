// Draws a level from its box list (the same list the physics uses), plus
// plain lighting. The movement test yard only: grey boxes, no art.
import { lit } from './gi.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createDoors, leafBoxes } from './doors.js';

const COLORS = { floor: 0x4a4a4f, wall: 0x6b6862, crate: 0x8a6a42, step: 0x5d6b73, ramp: 0x5d6b73 };

export function buildLevelScene(level, preset, leaves) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x15161a);
  scene.fog = new THREE.Fog(0x15161a, 18, 45);

  // One material per kind, shared by every box of that kind.
  const mats = {};
  for (const [kind, color] of Object.entries(COLORS)) mats[kind] = lit(new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
  const unit = new THREE.BoxGeometry(1, 1, 1);

  for (const box of level.boxes) {
    const mesh = new THREE.Mesh(unit, mats[box.kind] || mats.wall);
    mesh.position.set(...box.pos);
    mesh.scale.set(...box.size);
    if (box.rot) mesh.rotation.set(...box.rot);
    mesh.castShadow = box.kind !== 'floor';
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false; // never moves
    mesh.updateMatrix();
    scene.add(mesh);
  }

  // A 1 m grid on the floor, so distance and speed are easy to judge.
  const grid = new THREE.GridHelper(32, 32, 0x3a3a40, 0x3a3a40);
  grid.position.y = 0.002;
  scene.add(grid);

  scene.add(new THREE.HemisphereLight(0xb8c2d4, 0x4a443c, 2.2));
  const key = new THREE.DirectionalLight(0xfff1dc, 2.2);
  key.position.set(8, 14, 6);
  if (preset.shadows) {
    key.castShadow = true;
    key.shadow.mapSize.set(preset.shadowSize, preset.shadowSize);
    const c = key.shadow.camera;
    c.left = -18; c.right = 18; c.top = 18; c.bottom = -18; c.near = 1; c.far = 40;
    key.shadow.bias = -0.0005;
  }
  scene.add(key);
  const doors = createDoors(scene, leaves, doorGeometry(), new THREE.MeshStandardMaterial({ color: 0x8a5a3c, roughness: 0.8 }));
  return { scene, update(dt) { doors.update(dt); } };
}

function doorGeometry() {
  return mergeGeometries(leafBoxes.map((b) => new THREE.BoxGeometry(...b.size).translate(...b.pos)));
}
