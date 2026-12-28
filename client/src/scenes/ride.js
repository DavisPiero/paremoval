// The back of the van (its outside is van.js) on its way somewhere: velvet from its days as a hearse, green
// panels from its days as an ambulance, the road going by in the windows, street lamps
// sweeping through, and every pothole. Looks only; the ride itself is in shared/sim/job.js.
import { lit } from './gi.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BOLD, sheet, write } from './panel.js';
import { rounded, slab, smooth } from './parts.js';

const box = (c, w, h, d, x, y, z, r = 0.02, rot) => smooth(rounded(w, h, d, r), c, [x, y, z], rot);
const LAMPS = 2.3; // s between street lamps

export function createRide(level, scene) {
  const room = level.rooms[0], back = room.z + room.d, front = room.z, paint = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 }));
  const add = (parts) => { const m = new THREE.Mesh(mergeGeometries(parts), paint); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  // Doors at the back, a hatch to the cab at the front, straps, and a shelf of somebody's life.
  add([...[-1, 1].flatMap((s) => [box(0x2c5440, 1.16, 1.98, 0.04, s * 0.6, 1.04, back - 0.03), box(0x2a2d2c, 0.7, 0.05, 0.05, s * 0.58, 1.78, back - 0.05), box(0x2a2d2c, 0.7, 0.05, 0.05, s * 0.58, 1.26, back - 0.05), ...[-1, 1].map((k) => box(0x2a2d2c, 0.05, 0.55, 0.05, s * 0.58 + k * 0.34, 1.52, back - 0.05)), box(0x98a2a6, 0.05, 0.36, 0.05, s * 0.08, 1.0, back - 0.07)]),
    ...[-1, 1].map((k) => box(0x2a2d2c, 0.05, 0.5, 0.05, k * 0.52, 1.5, front + 0.04)), box(0x2a2d2c, 1.08, 0.05, 0.05, 0, 1.75, front + 0.04), box(0x2a2d2c, 1.08, 0.05, 0.05, 0, 1.25, front + 0.04), ...[-3, -2, -1, 0, 1, 2, 3].map((i) => box(0x3a3f3e, 0.012, 0.48, 0.012, i * 0.13, 1.5, front + 0.06, 0.005)),
    box(0x3a5a86, 0.24, 0.16, 0.2, -1.08, 0.96, -2.35), box(0xb8904a, 0.22, 0.22, 0.24, -1.08, 0.99, -2.02), box(0x6a3a3a, 0.2, 0.3, 0.07, -1.07, 1.64, -2.3), box(0x3a6a4a, 0.2, 0.28, 0.06, -1.07, 1.63, -2.2), box(0xc8b070, 0.2, 0.32, 0.05, -1.07, 1.65, -2.11)]);
  const tins = [[-1.08, 1.53, -1.88, 0xb03a2a], [0.98, 1.2, -2.3, 0xd8d4c4], [0.86, 0.53, 1.4, 0x5a8a6a]].map(([x, y, z, c]) => { const m = add([smooth(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 20), c, [0, 0.06, 0]), smooth(new THREE.CylinderGeometry(0.052, 0.052, 0.012, 20), 0x98a2a6, [0, 0.12, 0])]); m.position.set(x, y, z); return { m, y, v: 0 }; });
  // The road, painted by a shader. dir: which way it goes.
  const roads = [[-0.58, 1.52, back - 0.054, Math.PI, 0.66, 0.48, 1], [0.58, 1.52, back - 0.054, Math.PI, 0.66, 0.48, 1], [0, 1.5, front + 0.012, 0, 1, 0.46, -1]].map(([x, y, z, yaw, w, h, dir]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uDir: { value: dir }, uShift: { value: x * (dir > 0 ? -1 : 1) }, uSize: { value: new THREE.Vector2(w, h) } },
      vertexShader: 'varying vec2 vP; uniform vec2 uSize; void main() { vP = (uv - 0.5) * uSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vP; uniform float uTime; uniform float uDir; uniform float uShift;
        float hash(float n) { return fract(sin(n * 91.7) * 43758.5); }
        void main() {
          vec2 p = vP + vec2(uShift, 0.05); float up = p.y; vec3 c = mix(vec3(0.012, 0.016, 0.022), vec3(0.03, 0.036, 0.04), smoothstep(0.0, 0.25, up));
          if (up < 0.0) { float far = 0.09 / max(0.004, -up), side = p.x * far * 4.0, go = far * 6.0 + uTime * 11.0 * uDir;
            c = vec3(0.03, 0.03, 0.032) * (0.7 + 0.3 * hash(floor(go * 2.0))) * smoothstep(5.0, 0.5, far);
            c += vec3(0.42, 0.36, 0.18) * step(abs(side), 0.05) * step(0.5, fract(go * 0.16)) * smoothstep(6.0, 0.4, far) * (uDir > 0.0 ? vec3(1.0, 0.25, 0.2) : vec3(1.0));
          } else { float a = atan(p.x, 0.12), trees = 0.05 + 0.06 * hash(floor(a * 14.0 + uTime * 0.4 * sign(p.x) * uDir)); if (up < trees) c = vec3(0.006, 0.009, 0.008); }
          for (int i = 0; i < 4; i++) { float t = fract(uTime / ${LAMPS.toFixed(1)} * 0.5 * uDir * -1.0 + float(i) * 0.25), s = i % 2 == 0 ? -1.0 : 1.0; vec2 q = vec2(s * 0.028 / (t + 0.03), 0.02 / (t + 0.03)); c += vec3(1.0, 0.62, 0.25) * 0.0011 / (dot(p - q, p - q) * (0.3 + 6.0 * t) + 0.0006); }
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    m.position.set(x, y, z); m.rotation.y = yaw;
    scene.add(m);
    return m;
  });
  // ---- What it used to be ----
  const [w, h] = [room.w / 2, room.h], WINE = 0x5e1c28, GREEN = 0x2c5440, BRASS = 0xa8842c, STEEL = 0x8c9698;
  const can = (c, r, l, x, y, z, rot, r2 = r) => smooth(new THREE.CylinderGeometry(r, r2, l, 12), c, [x, y, z], rot);
  // Buttoned velvet under the roof: a sheet pushed in at every button.
  const velvet = new THREE.PlaneGeometry(room.w, room.d - 0.02, 32, 64); { const p = velvet.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 3.2, v = p.getY(i) * 3.2, a = Math.abs(Math.sin((u + v) * Math.PI / 2)), b = Math.abs(Math.sin((u - v) * Math.PI / 2)); p.setZ(i, 0.075 * Math.sqrt(a * b) ** 0.7); } velvet.computeVertexNormals(); }
  // Pleated curtains, open a hand's width in the middle.
  const curtain = (x, z0, z1) => { const g = new THREE.PlaneGeometry(z1 - z0, 0.72, 26, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.022 + 0.018 * Math.sin((i % 27) * 2.05)); g.computeVertexNormals(); return smooth(g, 0x7a2834, [x, 1.5, (z0 + z1) / 2], [0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]); };
  const bays = [[-1, -1.25, -0.1], [-1, 0.55, 1.75], [1, 0.75, 1.95]], trim = [smooth(velvet, WINE, [0, h - 0.012, 0], [Math.PI / 2, 0, 0])];
  for (let i = -3; i <= 3; i++) for (let j = -8; j <= 8; j++) if ((i + j) % 2 === 0 && Math.abs(j / 3.2) < room.d / 2 - 0.05) trim.push(smooth(new THREE.SphereGeometry(0.02, 6, 4), BRASS, [i / 3.2, h - 0.016, j / 3.2], undefined, [1, 0.6, 1]));
  for (const [s, a, b] of bays) { const x = s * (w - 0.012), mid = (a + b) / 2; trim.push(slab(0x07090b, 0.012, 0.62, b - a, x, 1.5, mid, undefined, 0.003, 0), curtain(x - s * 0.01, a - 0.04, mid - 0.14), curtain(x - s * 0.01, mid + 0.14, b + 0.04), can(BRASS, 0.013, b - a + 0.2, x - s * 0.045, 1.87, mid, [Math.PI / 2, 0, 0]), ...[a - 0.1, b + 0.1].map((z) => smooth(new THREE.SphereGeometry(0.026, 10, 8), BRASS, [x - s * 0.045, 1.87, z])), slab(0x5c4028, 0.05, 0.04, b - a + 0.14, x - s * 0.02, 1.13, mid, undefined, 0.01)); }
  for (const s of [-1, 1]) trim.push(slab(GREEN, 0.024, 0.52, 3.5, s * (w - 0.012), 0.76, 0.2, undefined, 0.006), slab(BRASS, 0.03, 0.03, 3.5, s * (w - 0.015), 1.03, 0.2, undefined, 0.008), ...[-1.1, -0.25, 0.6, 1.45].map((z) => slab(WINE, 0.46, 0.05, 0.8, s * (w - 0.25), 0.5, z, undefined, 0.02, 0)), can(STEEL, 0.012, 3.3, s * 0.26, 0.012, 0.1, [Math.PI / 2, 0, 0])); // the rails the coffins rolled in on
  for (let i = 0; i < 9; i++) trim.push(...[-0.26, 0.26].map((x) => can(0x2a2d2c, 0.022, 0.05, x, 0.02, -1.4 + i * 0.38, [0, 0, Math.PI / 2])));
  // Drawers under the shelves, bottles by the door, a net under the roof with what nobody unpacks.
  trim.push(slab(GREEN, 0.3, 0.83, 0.88, -w + 0.15, 0.42, -2.15, undefined, 0.012)); for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) trim.push(slab(0x3c6a50, 0.02, 0.185, 0.41, -w + 0.308, 0.12 + r * 0.2, -2.365 + c * 0.43, undefined, 0.008), slab(BRASS, 0.02, 0.018, 0.1, -w + 0.33, 0.075 + r * 0.2, -2.365 + c * 0.43, undefined, 0.005));
  for (const [z, c] of [[2.18, 0x5a7a4a], [2.41, 0x8a6a2c]]) trim.push(can(c, 0.1, 0.92, -w + 0.13, 0.46, z), smooth(new THREE.SphereGeometry(0.1, 12, 8), c, [-w + 0.13, 0.92, z]), can(BRASS, 0.028, 0.12, -w + 0.13, 1.06, z), can(0x7a2018, 0.045, 0.02, -w + 0.13, 1.13, z)); trim.push(slab(0x3a2c20, 0.03, 0.05, 0.5, -w + 0.24, 0.62, 2.3, undefined, 0.006));
  for (let i = 0; i < 4; i++) trim.push(slab(BRASS, 0.05, 0.09, 0.02, w - 0.03, 1.72, -1.62 + i * 0.17, undefined, 0.006)); trim.push(slab(0xb8861c, 0.12, 0.62, 0.16, w - 0.1, 1.38, -1.62, undefined, 0.04), slab(0x2c5a8a, 0.12, 0.56, 0.15, w - 0.1, 1.41, -1.45, undefined, 0.04), slab(0xa03038, 0.11, 0.6, 0.15, w - 0.1, 1.39, -1.28, undefined, 0.04)); // overalls on hooks
  const old = add(trim); old.material.side = THREE.DoubleSide;
  scene.add(sheet([
    { w: 1.12, h: 0.78, at: [w - 0.02, 1.52, 0.0], yaw: -Math.PI / 2, draw: (g, W, H) => { g.fillStyle = '#ab9e76'; g.fillRect(0, 0, W, H); g.fillStyle = '#7a2018'; g.fillRect(0, 0, W, H * 0.27); write(g, 'IN CASE OF GHOST', W / 2, H * 0.145, H * 0.22, '#f0dca8', { font: BOLD, most: W * 0.92 }); ['1. DO NOT RUN', '2. RUN', '3. FORM 12-B'].forEach((t, i) => write(g, t, W * 0.08, H * (0.4 + i * 0.215), H * 0.215, '#1f1710', { font: BOLD, align: 'left', most: W * 0.86 })); } },
    ...['SALT', 'SALT', 'SOUP', 'FORMS', 'TEETH', 'LOST', 'NO', 'BITES'].map((t, i) => ({ w: 0.26, h: 0.075, at: [-w + 0.322, 0.145 + (3 - (i >> 1)) * 0.2, -2.365 + (1 - (i % 2)) * 0.43], yaw: Math.PI / 2, draw: (g, W, H) => { g.fillStyle = '#ab9e76'; g.fillRect(0, 0, W, H); write(g, t, W / 2, H * 0.56, H * 1.02, '#1f1710', { font: BOLD, most: W * 0.9 }); } })),
    { w: 1.0, h: 0.17, at: [0, 1.9, front + 0.02], draw: (g, W, H) => { g.fillStyle = '#1c382c'; g.fillRect(0, 0, W, H); write(g, 'DO NOT WAKE THE DRIVER', W / 2, H * 0.55, H * 0.82, '#e8c860', { font: BOLD, most: W * 0.94 }); } },
  ], 460, { glow: 0.12 }).mesh);
  // A pair of dice, from the driver's better days.
  const dice = new THREE.Group(); dice.position.set(0.5, h - 0.05, front + 0.3); scene.add(dice);
  { const m = new THREE.Mesh(mergeGeometries([[-0.05, 0.3, 0.3], [0.06, 0.4, -0.4]].flatMap(([x, y, a], k) => [can(0x1a1a1a, 0.003, y, x, -y / 2, 0), smooth(rounded(0.1, 0.1, 0.1, 0.02), 0x8c2430, [x, -y - 0.05, 0], [0, a, 0]), ...[[0, 0], [0.026, 0.026], [-0.026, -0.026]].slice(k).map(([u, v]) => smooth(new THREE.SphereGeometry(0.011, 6, 5), 0xd8d0b0, [x + Math.cos(a) * u + Math.sin(a) * 0.05, -y - 0.05 + v, Math.cos(a) * 0.05 - Math.sin(a) * u]))])), paint); m.castShadow = true; dice.add(m); }
  const wire = new THREE.Group(), bulb = new THREE.Mesh(mergeGeometries([smooth(new THREE.CylinderGeometry(0.004, 0.004, 0.24, 6), 0x111111, [0, -0.12, 0]), smooth(new THREE.SphereGeometry(0.035, 14, 10), 0xffe0a0, [0, -0.27, 0])]), new THREE.MeshBasicMaterial({ vertexColors: true }));
  wire.position.set(0, room.h, 0.4); wire.add(bulb);
  const passing = new THREE.PointLight(0xffa850, 0, 6, 1.2);
  scene.add(wire, passing);

  let time = 0, next = 1.5, hop = 0, hopV = 0, swing = 0, swingV = 0, tilt = 0, tiltV = 0;
  return {
    bumped: false, // a pothole this frame, for the sound
    kick: { y: 0, roll: 0, pitch: 0, x: 0 }, // what it does to your head
    update(dt) {
      dt = Math.min(dt, 0.05); time += dt;
      this.bumped = false;
      if ((next -= dt) < 0) { next = 1.1 + Math.random() * 3.2; const hard = 0.4 + Math.random() * 0.9; hopV += hard * 0.75; tiltV += (Math.random() - 0.5) * hard * 0.9; swingV += (Math.random() - 0.5) * hard * 7; for (const t of tins) t.v = hard * (0.8 + Math.random() * 0.6); this.bumped = hard; }
      hopV += (-160 * hop - 11 * hopV) * dt; hop += hopV * dt; tiltV += (-90 * tilt - 7 * tiltV) * dt; tilt += tiltV * dt; swingV += (-22 * swing - 1.1 * swingV) * dt + Math.sin(time * 0.8) * dt * 0.8; swing += swingV * dt;
      const rumble = Math.sin(time * 53) * Math.sin(time * 7.7);
      Object.assign(this.kick, { y: hop + rumble * 0.0035, x: Math.sin(time * 0.8) * 0.02 + tilt * 0.3, roll: Math.sin(time * 0.8) * 0.014 + tilt + rumble * 0.0008, pitch: hop * 0.35 });
      wire.rotation.z = swing * 0.4 - Math.sin(time * 0.8) * 0.05; wire.rotation.x = swing * 0.15; dice.rotation.set(Math.sin(time * 2.1) * 0.06 + swing * 0.2, Math.sin(time * 0.7) * 0.5, swing * 0.5);
      for (const t of tins) { t.v -= 9 * dt; t.m.position.y = Math.max(t.y, t.m.position.y + t.v * dt); if (t.m.position.y === t.y) t.v = 0; }
      for (const r of roads) r.material.uniforms.uTime.value = time;
      // Each lamp's light runs from the cab to the back doors.
      const k = (time / LAMPS) % 1, side = Math.floor(time / LAMPS) % 2 ? 1 : -1;
      passing.position.set(side * 0.7, 1.9, front + 0.4 + k * (room.d - 0.8));
      passing.intensity = 5 * Math.max(0, Math.sin(k * Math.PI)) ** 3;
    },
  };
}
