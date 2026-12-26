// The back of the van on its way somewhere: the road going by in the windows, street lamps
// sweeping through, and every pothole. Looks only; the ride itself is in shared/sim/job.js.
import { lit } from './gi.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BOLD, panel, write } from './panel.js';
import { rounded, smooth } from './parts.js';

const box = (c, w, h, d, x, y, z, r = 0.02, rot) => smooth(rounded(w, h, d, r), c, [x, y, z], rot);
const LAMPS = 2.3; // s between street lamps

export function createRide(level, scene) {
  const room = level.rooms[0], back = room.z + room.d, front = room.z, paint = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 }));
  const add = (parts) => { const m = new THREE.Mesh(mergeGeometries(parts), paint); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  // Doors at the back, a hatch to the cab at the front, straps, and a shelf of somebody's life.
  add([...[-1, 1].flatMap((s) => [box(0x4a504a, 1.16, 1.98, 0.04, s * 0.6, 1.04, back - 0.03), box(0x2a2d2c, 0.7, 0.05, 0.05, s * 0.58, 1.78, back - 0.05), box(0x2a2d2c, 0.7, 0.05, 0.05, s * 0.58, 1.26, back - 0.05), ...[-1, 1].map((k) => box(0x2a2d2c, 0.05, 0.55, 0.05, s * 0.58 + k * 0.34, 1.52, back - 0.05)), box(0x98a2a6, 0.05, 0.36, 0.05, s * 0.08, 1.0, back - 0.07)]),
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
  scene.add(panel(0.72, 0.5, 340, (g, w, h) => { g.fillStyle = '#d8cca0'; g.fillRect(0, 0, w, h); write(g, 'IN THE EVENT OF GHOST', w / 2, h * 0.2, h * 0.15, '#7a2018', { font: BOLD, most: w * 0.9 }); ['1. do not run', '2. run', '3. fill in form 12-B'].forEach((t, i) => write(g, t, w * 0.14, h * (0.42 + i * 0.18), h * 0.15, '#2a2118', { align: 'left' })); }, { lit: false }).at(room.x + room.w - 0.012, 1.5, 0.3, -Math.PI / 2).mesh);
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
      wire.rotation.z = swing * 0.4 - Math.sin(time * 0.8) * 0.05; wire.rotation.x = swing * 0.15;
      for (const t of tins) { t.v -= 9 * dt; t.m.position.y = Math.max(t.y, t.m.position.y + t.v * dt); if (t.m.position.y === t.y) t.v = 0; }
      for (const r of roads) r.material.uniforms.uTime.value = time;
      // Each lamp's light runs from the cab to the back doors.
      const k = (time / LAMPS) % 1, side = Math.floor(time / LAMPS) % 2 ? 1 : -1;
      passing.position.set(side * 0.7, 1.9, front + 0.4 + k * (room.d - 0.8));
      passing.intensity = 5 * Math.max(0, Math.sin(k * Math.PI)) ** 3;
    },
  };
}
