// The elevator you arrive in and leave by: folding gate, the shaft sliding past, the lever,
// and a board that counts what is aboard. Every kind of place has its own.
import { lit } from './gi.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { haul } from '../../../shared/sim/interact.js';
import { SITES } from '../../../shared/levels/sites.js';
import { BOLD, cash, panel, write } from './panel.js';
import { rounded, smooth } from './parts.js';

// gate, trim, shaft wall, whether the car is an open cage
const STYLES = {
  house: { gate: 0xb88a3c, trim: 0x6a4426, wall: '#4a3226', name: 'SERVICE LIFT' }, hospital: { gate: 0xc6d0bc, trim: 0x7f9a8c, wall: '#56645c', name: 'BED LIFT' },
  construction: { gate: 0xd8a424, trim: 0x3a3f45, wall: '#6a655a', name: 'HOIST' }, tunnel: { gate: 0x8a5a34, trim: 0x4a3626, wall: '#3c3028', name: 'MINE CAGE' },
  arcade: { gate: 0xb04a78, trim: 0x3c2c4c, wall: '#3c3048', name: 'STAFF LIFT' }, theatre: { gate: 0xb8903c, trim: 0x5c2420, wall: '#4a2c24', name: 'STAGE LIFT' }, museum: { gate: 0x9c8858, trim: 0x4c4438, wall: '#4c5048', name: 'GOODS LIFT' }, fair: { gate: 0xc09838, trim: 0x8c2c2c, wall: '#5c3428', name: 'RIDE ENTRANCE' }, snow: { gate: 0x9cacb4, trim: 0x8c5438, wall: '#4c5c68', name: 'ICE SHAFT' }, ship: { gate: 0x6c7c80, trim: 0x2c3436, wall: '#242c2e', name: 'AIRLOCK 3' }, underworld: { gate: 0x4c3430, trim: 0x74302a, wall: '#3c1c18', name: 'DOWN' },
  graveyard: { gate: 0x3a4444, trim: 0x59645f, wall: '#3a443c', name: 'CRYPT LIFT' },
};
const rod = (c, a, b, r) => { const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), d = to.clone().sub(from), g = new THREE.CylinderGeometry(r, r, d.length(), 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return smooth(g, c, from.add(to).multiplyScalar(0.5).toArray()); };

function shaftTexture(color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, 256, 512);
  for (let j = 0; j < 16; j++) for (let i = -1; i < 5; i++) { g.fillStyle = `rgba(${(i * 7 + j * 13) % 3 ? '0,0,0' : '255,230,190'},${0.05 + ((i * 31 + j * 17 + 60) % 10) / 90})`; g.fillRect(i * 64 + (j % 2) * 32 + 2, j * 32 + 2, 60, 28); }
  g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 0, 256, 34); g.fillStyle = 'rgba(255,220,150,0.25)'; g.fillRect(0, 34, 256, 4);
  const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createLift(level, scene) {
  const { lift } = level, cx = (lift.x0 + lift.x1) / 2, z = lift.z0, style = STYLES[level.site] || STYLES.house, W = 1, H = 2.2;
  const paint = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.35 })), make = (parts) => { const m = new THREE.Mesh(mergeGeometries(parts), paint); m.castShadow = m.receiveShadow = true; return m; };

  // Two halves that fold to the sides.
  const leaf = [rod(style.gate, [0, 0.02, 0], [W, 0.02, 0], 0.018), rod(style.gate, [0, H - 0.04, 0], [W, H - 0.04, 0], 0.018), ...[0.02, 0.27, 0.52, 0.77, 0.98].map((x) => rod(style.gate, [x * W, 0, 0], [x * W, H - 0.03, 0], 0.014))];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = i * 0.25, b = a + 0.25, y = 0.06 + j * 0.53; leaf.push(rod(style.gate, [a, y, 0.012], [b, y + 0.53, 0.012], 0.008), rod(style.gate, [b, y, -0.012], [a, y + 0.53, -0.012], 0.008)); }
  const shape = make(leaf), gates = [-1, 1].map((s) => { const g = new THREE.Group(), m = shape.clone(); g.position.set(cx + s * W, 0, z + 0.17); g.rotation.y = s > 0 ? Math.PI : 0; g.add(m); scene.add(g); return m; });

  // What you see through the gate while it moves.
  const map = shaftTexture(style.wall), shaft = new THREE.Mesh(new THREE.PlaneGeometry(W * 2 + 0.3, 2.6), new THREE.MeshStandardMaterial({ map, roughness: 0.95 }));
  map.repeat.y = 0.6;
  scene.add(shaft);

  // Lever box on the right-hand wall by the door.
  const [lx, ly, lz] = lift.lever, box = make([smooth(rounded(0.12, 0.46, 0.3, 0.02), style.trim, [0.06, 0, 0]), smooth(rounded(0.02, 0.3, 0.05, 0.008), 0x121314, [-0.005, 0, 0]), smooth(rounded(0.05, 0.05, 0.05, 0.015), 0xc9a227, [0, 0.19, 0.1]), smooth(rounded(0.05, 0.05, 0.05, 0.015), 0xc9a227, [0, 0.19, -0.1])]);
  box.position.set(lx, ly, lz);
  const lever = make([rod(0x98a2a6, [0, 0, 0], [-0.22, 0, 0], 0.014), smooth(new THREE.SphereGeometry(0.04, 18, 14), 0xb8261c, [-0.24, 0, 0])]);
  lever.position.set(lx, ly, lz);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), new THREE.MeshBasicMaterial({ color: 0x401010 }));
  bulb.position.set(lx - 0.01, ly + 0.27, lz);
  scene.add(box, lever, bulb);

  // Over the door, inside and out.
  const board = panel(1.8, 0.42, 300, (g, w, h, [aboard, quota, met, going]) => {
    g.fillStyle = '#0a120e'; g.fillRect(0, 0, w, h);
    write(g, going || `${cash(aboard)} / ${cash(quota)}`, w / 2, h * 0.56, h * 0.95, going ? '#ff6a4a' : met ? '#ffe14a' : '#7dff9a', { font: BOLD, most: w * 0.94 });
  }).at(cx, 2.47, z + 0.12, 0);
  const sign = panel(1.9, 0.38, 300, (g, w, h) => { g.fillStyle = '#15110c'; g.fillRect(0, 0, w, h); write(g, style.name, w / 2, h * 0.56, h * 0.98, '#ffd070', { font: BOLD, most: w * 0.92 }); }).at(cx, 2.45, z - 0.14, Math.PI);
  sign.set(1);
  scene.add(board.mesh, sign.mesh);
  const inside = new THREE.PointLight(0xffd9a0, 5, 5, 1.4);
  inside.position.set(cx, 2.35, z + 1.6);
  scene.add(inside);

  let open = 0, slid = 0, pull = 0, time = 0, was = '';
  return {
    shake: 0, moving: 0, event: null, // event: 'gate' or 'ding' on the frame it happens, for the sound
    update(dt, view) {
      time += dt;
      const s = view.site, l = s?.lift;
      this.event = null;
      if (!l) return;
      if (was && was !== l.phase) this.event = l.phase === 'open' && was === 'down' ? 'ding' : l.phase === 'up' ? 'gate' : null;
      was = l.phase;
      const gone = l.of - l.left, shut = l.phase === 'down' || l.phase === 'up' || (l.phase === 'leaving' && l.left < 0.9);
      open += ((shut ? 0 : 1) - open) * (1 - Math.exp(-(shut ? 7 : 3.2) * dt));
      for (const g of gates) g.scale.x = 1 - open * 0.84;
      // Down: the wall slides up and, at the last moment, its bottom edge shows the floor you want.
      const speed = l.phase === 'down' ? Math.min(1, l.left / 1.6) : l.phase === 'up' ? Math.min(1, gone / 1.6) : 0, end = l.phase === 'down' ? Math.max(0, 1 - l.left / 1.5) : l.phase === 'up' ? Math.max(0, 1 - gone / 1.3) : 1;
      slid += speed * dt * 1.5 * (l.phase === 'up' ? 1 : -1);
      map.offset.y = slid * 0.23;
      shaft.visible = end < 1;
      shaft.position.set(cx, 1.3 + end * end * 2.5, z - 0.01);
      this.moving = speed;
      this.shake = speed * 0.5 + (l.phase === 'down' && l.left < 0.18 ? 2 : 0);
      inside.intensity = 5 * (speed > 0.1 && Math.sin(time * 37) * Math.sin(time * 11.3) > 0.72 ? 0.35 : 1) * (l.phase === 'leaving' ? 0.75 + 0.35 * Math.sin(time * 9) : 1);
      inside.color.setHex(l.phase === 'leaving' ? 0xff7a50 : 0xffd9a0);
      const { aboard } = haul(view, level), met = aboard >= s.quota;
      pull += ((l.phase === 'leaving' || l.phase === 'up' ? 1 : 0) - pull) * (1 - Math.exp(-9 * dt));
      lever.rotation.z = -0.7 + pull * 1.4;
      bulb.material.color.setHex(met ? (Math.sin(time * 6) > 0 ? 0x70ff70 : 0x1c5a24) : 0x501414);
      board.set([aboard, s.quota, met, l.phase === 'leaving' ? `GOING UP IN ${Math.max(0, Math.ceil(l.left))}` : l.phase === 'down' ? SITES[level.site].name.toUpperCase() : '']);
    },
  };
}
