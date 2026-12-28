// The company van in its bay at headquarters: half hearse, half ambulance, all second hand. Bottle green
// under cream, fins at the back, and a roof rack with the week's work on it. Looks only: what you bump into
// is in shared/levels/hq.js (x 2.85..4.95, z 6.5..12.7, the load up to 2.55 high). It stands with its tail
// to the garage, nose towards +z. The inside, on the road, is ride.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { device } from '../core/device.js';
import { lit } from './gi.js';
import { BOLD, sheet, write } from './panel.js';
import { cut, profile, slab, smooth } from './parts.js';

const PI = Math.PI, X = 3.9, GREEN = 0x2c5440, DEEP = 0x1c382c, CREAM = 0xa89a70, GOLD = 0xc8921c, CHROME = 0xaab2b2, GLASS = 0x0b1216, RUBBER = 0x141518, WINE = 0x6e2430, WOOD = 0x7e5630, RUST = 0x7a3e22;
const side = (c, pts, w, x = 0, more = {}) => profile(c, pts.map(([z, y]) => [-z, y]), w, { x, bevel: 0.02, worn: 0.12, ...more }); // pts: [z, y]
const can = (c, a, b, h, x, y, z, rot, n = 16) => smooth(new THREE.CylinderGeometry(a, b, h, n), c, [x, y, z], rot);
const ball = (c, r, x, y, z, s) => smooth(new THREE.SphereGeometry(r, 14, 10), c, [x, y, z], undefined, s);
const ring = (c, r, t, x, y, z, rot, n = 22) => smooth(new THREE.TorusGeometry(r, t, 7, n), c, [x, y, z], rot);
const rope = (c, pts, r, n = 20) => smooth(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 6), c);
// The upper half leans in, as they did then.
const lean = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - Math.max(0, p.getY(i) - 1.14) * 0.13)); return g; };
const WHEELS = [7.68, 11.67], arch = (z) => Array.from({ length: 9 }, (_, i) => { const a = PI - 0.18 - (i / 8) * (PI - 0.36); return [z + Math.cos(a) * 0.45, 0.34 + Math.sin(a) * 0.45]; });

function shell() {
  const out = [
    side(GREEN, [[6.52, 0.42], ...arch(WHEELS[0]), ...arch(WHEELS[1]), [12.55, 0.42], [12.66, 0.6], [12.66, 0.94], [12.5, 1.1], [12.0, 1.19], [10.9, 1.25], [8.9, 1.16], [6.52, 1.16]], 1.96, 0, { bevel: 0.045 }),
    side(DEEP, [[6.9, 0.3], [12.3, 0.3], [12.3, 0.8], [6.9, 0.8]], 1.6),
    lean(side(CREAM, [[6.53, 1.12], [6.56, 1.84], [6.68, 1.95], [10.1, 1.95], [10.36, 1.9], [10.96, 1.2]], 1.84, 0, { bevel: 0.06 })),
    side(GREEN, [[11.0, 1.2], [12.45, 1.08], [12.5, 1.13], [12.0, 1.24], [11.0, 1.31]], 0.62, 0, { bevel: 0.03 }), // the ridge down the bonnet
    lean(side(GLASS, [[10.42, 1.85], [10.93, 1.26], [10.98, 1.28], [10.47, 1.88]], 1.5, 0, { bevel: 0.01 })), slab(CREAM, 0.05, 0.62, 0.05, 0, 1.56, 10.72, [-0.7, 0, 0]),
    ...[-0.35, 0.3].map((x) => slab(RUBBER, 0.02, 0.4, 0.015, x, 1.47, 10.84, [-0.7, 0, 0.5], 0.003, 0)),
    // Doors at the back, their windows, the handles.
    ...[-1, 1].flatMap((s) => [cut(CREAM, [[-0.4, -0.38], [0.4, -0.38], [0.37 - (s > 0 ? 0.03 : 0), 0.38], [-0.37 + (s < 0 ? 0.03 : 0), 0.38]], 0.05, [s * 0.415, 1.53, 6.52], { bevel: 0.015, worn: 0.15 }), cut(GLASS, [[-0.28, -0.24], [0.28, -0.24], [0.26, 0.2], [0.18, 0.25], [-0.18, 0.25], [-0.26, 0.2]], 0.02, [s * 0.415, 1.56, 6.492], { bevel: 0.006, worn: 0 }),
      cut(WINE, [[-0.27, 0.23], [0.27, 0.23], [0.26, 0.04], [0.12, 0.13], [0, 0.16], [-0.12, 0.13], [-0.26, 0.04]], 0.012, [s * 0.415, 1.55, 6.482], { bevel: 0.004, worn: 0 }), slab(GREEN, 0.8, 0.6, 0.05, s * 0.415, 0.82, 6.52, undefined, 0.02), slab(CHROME, 0.045, 0.24, 0.05, s * 0.075, 1.02, 6.475, undefined, 0.012), ...[0.7, 1.3, 1.78].map((y) => slab(CHROME, 0.1, 0.05, 0.04, s * 0.83, y, 6.505, undefined, 0.01))]),
    // Bumpers: one long bar, with two bosses at the front.
    ...[6.45, 12.72].map((z) => slab(CHROME, 2.02, 0.15, 0.12, 0, 0.47, z, undefined, 0.035)), ...[-0.55, 0.55].map((x) => ball(CHROME, 0.1, x, 0.52, 12.8, [1, 1, 1.3])), slab(DEEP, 1.6, 0.1, 0.1, 0, 0.35, 6.5),
    slab(RUBBER, 1.18, 0.3, 0.04, 0, 0.78, 12.66, undefined, 0.02, 0), ...Array.from({ length: 9 }, (_, i) => slab(CHROME, 0.035, 0.29, 0.05, (i - 4) * 0.13, 0.78, 12.69, undefined, 0.01)), slab(CHROME, 1.26, 0.05, 0.07, 0, 0.95, 12.68), slab(CHROME, 1.26, 0.04, 0.07, 0, 0.62, 12.68),
    ball(GOLD, 0.05, 0, 1.22, 12.46), slab(GOLD, 0.02, 0.12, 0.16, 0, 1.29, 12.4, [0.4, 0, 0]), // a small brass bell on the nose, for the look of it
  ];
  for (const s of [-1, 1]) {
    // Fins. They were cheaper than brakes.
    out.push(side(GREEN, [[9.1, 1.05], [9.1, 1.17], [7.7, 1.36], [6.34, 1.66], [6.42, 1.36], [6.52, 1.24], [6.42, 1.1], [6.52, 0.94]], 0.13, s * 0.955, { bevel: 0.04 }), side(CHROME, [[9.1, 1.17], [7.7, 1.36], [6.34, 1.66], [6.34, 1.69], [7.7, 1.395], [9.1, 1.2]], 0.05, s * 0.955, { bevel: 0.01 }),
      ...[1.12, 1.38].map((y) => ring(CHROME, 0.075, 0.016, s * 0.955, y, 6.43, [0, 0, 0], 16)), ...[-1, 1].map((k) => ring(CHROME, 0.115, 0.022, s * (0.79 + k * 0), 0.8 + (k > 0 ? 0.0 : 0), 12.69, [0, 0, 0], 20)).slice(0, 1),
      slab(CHROME, 0.02, 0.035, 5.6, s * 0.99, 1.075, 9.7, undefined, 0.008), slab(CHROME, 0.02, 0.03, 2.9, s * 0.99, 0.46, 9.68, undefined, 0.008));
    // Glass along the side, curtains in the back half, seams, handles, a mirror.
    out.push(lean(side(GLASS, [[9.72, 1.24], [10.68, 1.24], [10.28, 1.8], [9.72, 1.8]], 0.03, s * 0.915, { bevel: 0.008, worn: 0 })), ...[[6.85, 8.15], [8.3, 9.58]].flatMap(([a, b]) => [lean(side(GLASS, [[a, 1.26], [b, 1.26], [b, 1.72], [b - 0.09, 1.8], [a + 0.09, 1.8], [a, 1.72]], 0.03, s * 0.915, { bevel: 0.008, worn: 0 })), lean(side(WINE, [[a + 0.03, 1.79], [b - 0.03, 1.79], [b - 0.04, 1.3], [b - 0.22, 1.32], [b - 0.36, 1.62], [(a + b) / 2, 1.7], [a + 0.36, 1.62], [a + 0.22, 1.32], [a + 0.04, 1.3]], 0.035, s * 0.92, { bevel: 0.008, worn: 0 }))]),
      ...[9.64, 10.72].map((z) => slab(DEEP, 0.012, 0.66, 0.012, s * 0.985, 0.8, z, undefined, 0.002, 0)), slab(CHROME, 0.04, 0.035, 0.2, s * 1.0, 1.0, 9.9, undefined, 0.01), rope(CHROME, [[s * 0.95, 1.24, 10.75], [s * 1.08, 1.34, 10.78]], 0.012, 3), slab(CHROME, 0.18, 0.13, 0.05, s * 1.1, 1.39, 10.78, undefined, 0.02));
    for (const z of WHEELS) out.push(can(RUBBER, 0.34, 0.34, 0.22, s * 0.88, 0.34, z, [0, 0, PI / 2], 24), can(CREAM, 0.27, 0.27, 0.015, s * 0.995, 0.34, z, [0, 0, PI / 2], 24), can(RUBBER, 0.205, 0.205, 0.02, s * 0.997, 0.34, z, [0, 0, PI / 2], 20), ball(CHROME, 0.17, s * 0.995, 0.34, z, [0.3, 1, 1]), ball(GOLD, 0.05, s * 1.045, 0.34, z, [0.5, 1, 1]));
    out.push(can(RUST, 0.045, 0.045, 0.5, s * 0.55, 0.3, 6.6, [PI / 2, 0, 0], 12));
  }
  return out;
}

// What a week leaves on the roof.
function load() {
  const Y = 2.02, out = [];
  for (const s of [-1, 1]) { out.push(...[2.0, 2.22].map((y) => can(CHROME, 0.018, 0.018, 3.5, s * 0.74, y, 8.65, [PI / 2, 0, 0], 8)), ...[6.92, 7.8, 8.65, 9.5, 10.38].map((z) => can(CHROME, 0.015, 0.015, 0.28, s * 0.74, 2.08, z, undefined, 8))); }
  for (const z of [6.92, 7.5, 8.1, 8.65, 9.2, 9.8, 10.38]) out.push(can(CHROME, 0.015, 0.015, 1.48, 0, 2.0, z, [0, 0, PI / 2], 8));
  // A cage with nobody in it any more, a trunk, somebody's rug, the ladder, a horn, a spare wheel, a tank.
  const cage = [-0.36, 7.42], bar = (x, z) => can(RUBBER, 0.011, 0.011, 0.44, cage[0] + x, Y + 0.24, cage[1] + z, undefined, 6);
  for (const y of [Y + 0.02, Y + 0.47]) out.push(slab(GOLD, 0.62, 0.035, 0.72, cage[0], y, cage[1], undefined, 0.01)); for (let i = 0; i < 6; i++) { const k = -0.27 + i * 0.108; out.push(bar(k, -0.33), bar(k, 0.33)); } for (let i = 0; i < 5; i++) { const k = -0.22 + i * 0.11; out.push(bar(-0.28, k), bar(0.28, k)); }
  out.push(slab(WOOD, 0.62, 0.36, 0.8, -0.34, Y + 0.19, 8.42, undefined, 0.025), ...[-0.24, 0.24].map((z) => slab(DEEP, 0.64, 0.38, 0.05, -0.34, Y + 0.19, 8.42 + z, undefined, 0.01)), slab(GOLD, 0.02, 0.09, 0.1, -0.665, Y + 0.24, 8.42, undefined, 0.006),
    slab(0x4c6a80, 0.5, 0.2, 0.62, -0.36, Y + 0.11, 9.28, [0, 0.12, 0], 0.03), slab(WOOD, 0.42, 0.16, 0.5, -0.34, Y + 0.3, 9.26, [0, -0.1, 0], 0.03), slab(CHROME, 0.12, 0.03, 0.02, -0.34, Y + 0.3, 9.0, [0, -0.1, 0], 0.005),
    can(WINE, 0.13, 0.13, 2.3, 0.14, Y + 0.13, 8.2, [PI / 2, 0, 0], 16), ...[7.045, 9.355].map((z) => ring(CREAM, 0.07, 0.018, 0.14, Y + 0.13, z, [0, 0, 0], 16)), ...[7.5, 8.9].map((z) => ring(WOOD, 0.137, 0.012, 0.14, Y + 0.13, z, [0, 0, 0], 16)));
  for (const x of [0.4, 0.68]) out.push(slab(GOLD, 0.045, 0.07, 3.3, x, Y + 0.05, 8.6, undefined, 0.01)); for (let i = 0; i < 10; i++) out.push(can(GOLD, 0.016, 0.016, 0.28, 0.54, Y + 0.05, 7.15 + i * 0.32, [0, 0, PI / 2], 7));
  out.push(can(RUBBER, 0.31, 0.31, 0.19, 0.5, Y + 0.19, 7.5, undefined, 22), can(CHROME, 0.15, 0.17, 0.02, 0.5, Y + 0.295, 7.5, undefined, 16), ring(CREAM, 0.23, 0.012, 0.5, Y + 0.285, 7.5, [PI / 2, 0, 0]));
  out.push(can(0x5a7a4a, 0.12, 0.12, 0.95, 0.52, Y + 0.22, 8.75, [PI / 2, 0, 0], 16), ball(0x5a7a4a, 0.12, 0.52, Y + 0.22, 8.275), ball(0x5a7a4a, 0.12, 0.52, Y + 0.22, 9.225), can(GOLD, 0.03, 0.03, 0.1, 0.52, Y + 0.22, 9.36, [PI / 2, 0, 0], 8), rope(RUBBER, [[0.52, Y + 0.22, 9.4], [0.42, Y + 0.4, 9.5], [0.2, Y + 0.3, 9.62], [-0.05, Y + 0.12, 9.7], [-0.4, Y + 0.1, 9.72]], 0.022));
  out.push(smooth(new THREE.CylinderGeometry(0.21, 0.04, 0.42, 20, 1, true), GOLD, [0.3, Y + 0.26, 9.98], [PI / 2, 0, 0]), can(DEEP, 0.045, 0.045, 0.16, 0.3, Y + 0.26, 9.7, [PI / 2, 0, 0], 10), can(CHROME, 0.02, 0.02, 0.26, 0.3, Y + 0.1, 9.86, undefined, 8), ring(GOLD, 0.21, 0.014, 0.3, Y + 0.26, 10.19, [0, 0, 0])); // the horn
  for (const [a, b] of [[7.1, 7.75], [8.15, 8.72], [9.05, 9.5]]) for (const z of [a, b]) out.push(rope(CREAM, [[-0.74, Y + 0.02, z], [-0.62, Y + 0.44 - (z > 9 ? 0.04 : 0), z], [-0.05, Y + 0.45, z + 0.02], [0.12, Y + 0.28, z], [0.3, Y + 0.05, z]], 0.009, 14)); // tied down by an optimist
  out.push(can(CHROME, 0.008, 0.004, 0.95, -0.66, 2.42, 10.3, [-0.12, 0, 0.05], 6), slab(DEEP, 1.5, 0.06, 0.2, 0, 2.25, 10.42, undefined, 0.02), ...[-0.7, 0.7].map((x) => slab(DEEP, 0.05, 0.3, 0.05, x, 2.1, 10.42, undefined, 0.01)));
  return out;
}
const beacons = () => [-0.52, 0.52].flatMap((x) => [can(0xffffff, 0.085, 0.095, 0.15, x, 2.35, 10.42, undefined, 16), ball(0xffffff, 0.085, x, 2.425, 10.42, [1, 0.6, 1])]);
const lights = () => [...[-1, 1].flatMap((s) => [...[1.12, 1.38].map((y, i) => smooth(new THREE.ConeGeometry(0.064, 0.17, 14), i ? 0xff5a14 : 0xf02010, [s * 0.955, y, 6.36], [-PI / 2, 0, 0])), ball(0xffe0a0, 0.1, s * 0.79, 0.8, 12.675, [1, 1, 0.45]), slab(0xf02010, 0.16, 0.06, 0.02, s * 0.7, 0.62, 6.485, undefined, 0.006, 0)])];

const stripes = (g, x, y, w, h, n) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#d29a1e'; g.fillRect(x, y, w, h); g.fillStyle = '#16130f'; const s = w / n; g.beginPath(); for (let i = -1; i <= n; i++) { g.moveTo(x + i * s, y + h); g.lineTo(x + i * s + s * 0.5, y + h); g.lineTo(x + i * s + s * 0.5 + h, y); g.lineTo(x + i * s + h, y); g.closePath(); } g.fill(); g.restore(); };
// Our mark: a moving box, and somebody still in it.
const mark = (g, x, y, s) => {
  g.save(); g.translate(x, y); g.lineJoin = 'round'; g.lineWidth = s * 0.07; g.strokeStyle = '#120f0c';
  g.fillStyle = '#c8a066'; g.beginPath(); g.rect(-s * 0.5, -s * 0.12, s, s * 0.6); g.fill(); g.stroke(); g.fillStyle = '#0a0d0c'; g.beginPath(); g.moveTo(-s * 0.5, -s * 0.12); g.lineTo(-s * 0.36, -s * 0.36); g.lineTo(s * 0.36, -s * 0.36); g.lineTo(s * 0.5, -s * 0.12); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#b08850'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * s * 0.5, -s * 0.12); g.lineTo(k * s * 0.72, -s * 0.36); g.lineTo(k * s * 0.56, -s * 0.52); g.lineTo(k * s * 0.36, -s * 0.36); g.closePath(); g.fill(); g.stroke(); }
  g.fillStyle = '#ffd84a'; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * s * 0.13, -s * 0.22, s * 0.075, s * 0.055, 0, 0, 7); g.fill(); } g.fillStyle = '#7a2018'; g.font = `${s * 0.34}px ${BOLD}`; g.fillText('THIS WAY UP', 0, s * 0.2, s * 0.86); g.restore();
};
function livery(yaw, x) {
  return { w: 2.9, h: 0.56, at: [x, 0.755, 9.68], yaw, draw: (g, W, H) => { g.fillStyle = '#ab9e76'; g.fillRect(0, 0, W, H); stripes(g, 0, H * 0.8, W, H * 0.2, 26); mark(g, W * 0.105, H * 0.42, H * 0.6); write(g, 'PAREMOVAL', W * 0.57, H * 0.33, H * 0.62, '#1c382c', { font: BOLD, most: W * 0.72 }); write(g, 'PARANORMAL REMOVALS. WE LIFT ANYTHING.', W * 0.57, H * 0.68, H * 0.2, '#7a2018', { font: BOLD, most: W * 0.74 }); } };
}

export function createVan(scene) {
  const root = new THREE.Group(); root.position.x = X; scene.add(root);
  const body = new THREE.Mesh(mergeGeometries([...shell(), ...load()]), lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.08, side: THREE.DoubleSide }))); body.castShadow = body.receiveShadow = true;
  const glow = new THREE.Mesh(mergeGeometries(lights()), new THREE.MeshBasicMaterial({ vertexColors: true })), lamp = new THREE.Mesh(mergeGeometries(beacons()), new THREE.MeshBasicMaterial({ color: 0xff9a1c }));
  const signs = sheet([livery(PI / 2, 0.993), livery(-PI / 2, -0.993),
    { w: 1.5, h: 0.36, at: [0, 0.94, 6.487], yaw: PI, draw: (g, W, H) => { g.fillStyle = '#ab9e76'; g.fillRect(0, 0, W, H); write(g, 'PAREMOVAL', W / 2, H * 0.56, H * 1.02, '#1c382c', { font: BOLD, most: W * 0.92 }); } },
    { w: 1.94, h: 0.12, at: [0, 0.47, 6.386], yaw: PI, draw: (g, W, H) => stripes(g, 0, 0, W, H, 14) }, { w: 0.46, h: 0.13, at: [0, 0.68, 6.487], yaw: PI, draw: (g, W, H) => { g.fillStyle = '#d8a01c'; g.fillRect(0, 0, W, H); write(g, '2 LATE', W / 2, H * 0.56, H * 0.98, '#16130f', { font: BOLD, most: W * 0.9 }); } },
    { w: 0.46, h: 0.13, at: [0, 0.47, 12.79], draw: (g, W, H) => { g.fillStyle = '#d8a01c'; g.fillRect(0, 0, W, H); write(g, '2 LATE', W / 2, H * 0.56, H * 0.98, '#16130f', { font: BOLD, most: W * 0.9 }); } },
  ], device.mobile ? 220 : 380, { glow: 0.12 });
  root.add(body, glow, lamp, signs.mesh);
  return { root, update(time, on) { root.visible = on; const k = Math.max(0, Math.sin(time * 2.6)) ** 6; lamp.material.color.setRGB(0.5 + 3.4 * k, 0.2 + 1.7 * k, 0.02 + 0.12 * k); } };
}
