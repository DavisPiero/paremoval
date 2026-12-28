// Everything at headquarters that is more than a box: contracts pinned to the board, the
// shop's shelves and its keeper, your locker, and the van's tail. The screens that go with
// them are in ui/stations.js.
import * as THREE from 'three';
import { EMOTES } from '../../../shared/constants/emotes.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MONSTERS, SHOP } from '../../../shared/constants/goods.js';
import { SITES, hostOf, livesIn } from '../../../shared/levels/sites.js';
import { GUNS } from '../../../shared/constants/weapons.js';
import { armMaterials, armShapes, makeArm } from './arms.js';
import { createColleagues } from './colleagues.js';
import { lit } from './gi.js';
import { goodsMesh } from './goods.js';
import { BOLD, cash, panel, sheet, write } from './panel.js';
import { rounded, smooth } from './parts.js';
import { createPosters } from './posters.js';
import { device } from '../core/device.js';
import { mineParts } from './mine.js';
import { SPEAKER } from '../core/lobby.js';
import { speakerParts } from './speaker.js';
import { createTraining } from './training.js';
import { createWorker } from './worker.js';

const block = (c, w, h, d, x, y, z, r = 0.02, rot) => smooth(rounded(w, h, d, r), c, [x, y, z], rot);
const round = (c, a, b, h, x, y, z, rot) => smooth(new THREE.CylinderGeometry(a, b, h, 24), c, [x, y, z], rot);
const ball = (c, r, x, y, z, scale) => smooth(new THREE.SphereGeometry(r, 20, 14), c, [x, y, z], undefined, scale);
const WARES = {
  battery: () => [block(0x24302a, 0.42, 0.26, 0.24, 0, 0.13, 0), block(0xe0b428, 0.43, 0.08, 0.25, 0, 0.13, 0), round(0xc09a3c, 0.03, 0.03, 0.06, -0.13, 0.29, 0), round(0xc03a28, 0.03, 0.03, 0.06, 0.13, 0.29, 0)],
  beam: () => [round(0x2a2c30, 0.11, 0.13, 0.05, 0, 0.025, 0), round(0x8c9494, 0.035, 0.05, 0.2, 0, 0.14, 0), ...[0.1, 0.145, 0.19].map((y) => smooth(new THREE.TorusGeometry(0.055, 0.014, 8, 22), 0xc09a3c, [0, y, 0], [Math.PI / 2, 0, 0])), ball(0xff9a3c, 0.062, 0, 0.29, 0), ...[-1, 1].map((s) => smooth(new THREE.TorusGeometry(0.095, 0.011, 8, 18, 2.2), 0x8c9494, [0, 0.29, 0], [0, 0, s > 0 ? -1.1 : 2.04]))],
  suit: () => [0, 1, 2].map((i) => block([0xd9a520, 0xc4931a, 0xe2b030][i], 0.46 - i * 0.03, 0.09, 0.32 - i * 0.02, 0, 0.05 + i * 0.085, 0, 0.04)),
  mine: () => mineParts(),
  boots: () => [-0.1, 0.1].flatMap((x) => [round(0x2b2f35, 0.07, 0.075, 0.26, x, 0.19, -0.05), block(0x2b2f35, 0.14, 0.12, 0.28, x, 0.08, 0.03, 0.05), block(0xc9a227, 0.15, 0.03, 0.3, x, 0.015, 0.03, 0.01)]),
};
const LIFTED = 0.06; // m the counter's turntable stands proud

// A contract, on paper. Five things on it, each big enough to read from the middle of the floor on a
// phone: where, for how much, the bonus, who lives there, and how bad.
const ODDS = ['#3f8a34', '#c98a12', '#b8261c'];
// A name in one line, or in two when it is long.
function name(g, text, x, y, size, color, most, two = 0.8) {
  g.font = `${size}px ${BOLD}`; const parts = text.split(' ');
  if (parts.length < 2 || g.measureText(text).width < most * 1.2) return write(g, text, x, y, size, color, { font: BOLD, most });
  let k = 1, best = 1e9; for (let i = 1; i < parts.length; i++) { const w = Math.max(...[parts.slice(0, i), parts.slice(i)].map((l) => g.measureText(l.join(' ')).width)); if (w < best) { best = w; k = i; } }
  const s = Math.min(size * two, (size * most * 1.15) / best); write(g, parts.slice(0, k).join(' '), x, y - s * 0.46, s, color, { font: BOLD, most }); write(g, parts.slice(k).join(' '), x, y + s * 0.46, s, color, { font: BOLD, most });
}
function terms(g, W, H, c, top) { // the lower part, the same on a contract and on a special file
  const INK = '#1f1710', k = (H * (1 - top)) / 0.8, y = (n) => H * top + k * n;
  write(g, `${cash(c.quota)}`, W / 2, y(0.085), k * 0.2, INK, { font: BOLD, most: W * 0.9 });
  write(g, `BONUS +${cash(c.bonus)}`, W / 2, y(0.225), k * 0.1, '#1f5a28', { font: BOLD, most: W * 0.88 });
  g.fillStyle = INK; g.fillRect(W * 0.05, y(0.295), W * 0.9, k * 0.2);
  name(g, livesIn(c.site, c.seed).map((m) => MONSTERS[m].name.replace('The ', '')).join(' + ').toUpperCase(), W / 2, y(0.402), k * 0.15, '#ffb24a', W * 0.84, 0.66);
  for (let i = 0; i < 3; i++) { const x = W * (0.24 + i * 0.26), v = y(0.625), r = k * 0.082; g.beginPath(); g.moveTo(x, v - r); g.lineTo(x + r * 1.12, v + r * 0.86); g.lineTo(x - r * 1.12, v + r * 0.86); g.closePath(); g.lineJoin = 'round'; g.lineWidth = k * 0.016; g.strokeStyle = INK; if (i < c.danger) { g.fillStyle = ODDS[c.danger - 1]; g.fill(); } else g.globalAlpha = 0.35; g.stroke(); if (i < c.danger) write(g, '!', x, v + r * 0.2, r * 1.35, '#fff3cf', { font: BOLD }); g.globalAlpha = 1; }
}
function contract(g, W, H, c) {
  const paper = g.createLinearGradient(0, 0, W, H);
  paper.addColorStop(0, '#efe6c8'); paper.addColorStop(1, '#d8c99c');
  g.fillStyle = paper; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(120, 90, 40, 0.10)';
  for (let i = 0; i < 60; i++) g.fillRect((i * 137.5) % W, (i * 211.3) % H, 2 + (i % 5) * 9, 2);
  g.beginPath(); g.arc(W * 0.86, H * 0.36, W * 0.13, 0, 7); g.lineWidth = 8; g.strokeStyle = 'rgba(110, 70, 30, 0.14)'; g.stroke(); // somebody's coffee
  name(g, SITES[c.site].name.toUpperCase(), W / 2, H * 0.13, H * 0.155, '#1f1710', W * 0.9);
  g.fillStyle = '#1f1710'; g.fillRect(W * 0.05, H * 0.255, W * 0.9, 5);
  terms(g, W, H, c, 0.27);
  if (c.taken) {
    g.translate(W * 0.5, H * 0.42); g.rotate(-0.3);
    g.fillStyle = 'rgba(232, 220, 184, 0.8)'; g.fillRect(-W * 0.45, -H * 0.1, W * 0.9, H * 0.2); g.strokeStyle = 'rgba(178, 28, 20, 0.95)'; g.lineWidth = 12; g.strokeRect(-W * 0.45, -H * 0.1, W * 0.9, H * 0.2);
    write(g, 'TAKEN', 0, H * 0.012, H * 0.2, 'rgba(178, 28, 20, 0.95)', { font: BOLD, most: W * 0.8 });
  }
}

// A special file: a buff folder with a tab, and where the idea came from.
function caseFile(g, W, H, c) {
  const site = SITES[c.site], INK = '#1f1710';
  g.fillStyle = '#7e2a22'; g.fillRect(W * 0.06, 0, W * 0.6, H * 0.1); write(g, c.taken ? 'TAKEN' : 'SPECIAL FILE', W * 0.36, H * 0.056, H * 0.085, '#ffe2b0', { font: BOLD, most: W * 0.52 });
  g.fillStyle = '#c9a466'; g.fillRect(0, H * 0.08, W, H); g.fillStyle = 'rgba(70,40,10,0.13)'; for (let i = 0; i < 50; i++) g.fillRect((i * 137.5) % W, H * 0.08 + ((i * 211.3) % H), 2 + (i % 5) * 9, 2);
  name(g, site.name.toUpperCase(), W / 2, H * 0.185, H * 0.13, INK, W * 0.9);
  g.fillStyle = '#efe6cc'; g.fillRect(W * 0.04, H * 0.28, W * 0.92, H * 0.69);
  write(g, `After ${site.special}`, W / 2, H * 0.33, H * 0.07, '#8c1f18', { font: BOLD, most: W * 0.86 });
  terms(g, W, H, c, 0.375);
}

export function createHq(level, scene, preset) {
  const training = createTraining(level, scene);
  const paint = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1 }));
  const make = (parts, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(mergeGeometries(parts), paint); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); return m; };

  // ---- The board ----
  const papers = [0, 1, 2, 3, 4].map((i) => {
    const g = new THREE.Group(), p = panel(1.12, 1.74, device.mobile ? 340 : 460, contract, { lit: false }), pin = make([ball(0xc8261c, 0.036, 0, 0.82, 0.045), round(0x9aa0a4, 0.005, 0.005, 0.05, 0, 0.82, 0.02, [Math.PI / 2, 0, 0])]);
    p.mesh.castShadow = p.mesh.receiveShadow = true; p.mesh.material.side = THREE.DoubleSide; p.mesh.material.color.setHex(0xc4bcae);
    p.mesh.userData.contract = i;
    g.add(p.mesh, pin);
    g.position.set((i - 2) * 1.175, 1.9, -5.79); g.rotation.z = [0.02, -0.014, 0.018, -0.02, 0.012][i];
    scene.add(g);
    return { g, p, tilt: g.rotation.z, up: 0 };
  });
  // ---- The cabinet beside it: special files ----
  const [fx, fy, fz] = [3.565, 1.09, -5.27], drawer = make([block(0x7e2a22, 0.5, 0.4, 0.03, 0, 0, 0, 0.015), block(0xb8b0a0, 0.17, 0.025, 0.03, 0, -0.03, 0.03, 0.008), ...[-1, 1].map((s) => block(0x5a1c18, 0.02, 0.3, 0.54, s * 0.23, -0.03, -0.28, 0.005)), block(0x5a1c18, 0.46, 0.02, 0.54, 0, -0.18, -0.28, 0.005), ...Array.from({ length: 9 }, (_, i) => block([0xc9a466, 0xb89050, 0xd8b87c][i % 3], 0.42, 0.25, 0.012, (i % 2) * 0.01, -0.03 + (i % 4) * 0.008, -0.08 - i * 0.05, 0.004))], fx, fy, fz);
  scene.add(drawer); drawer.userData.contract = 99;
  const label = panel(0.4, 0.1, 500, (g, W, H) => { g.fillStyle = '#efe6cc'; g.fillRect(0, 0, W, H); write(g, 'SPECIAL FILES', W / 2, H * 0.55, H * 0.9, '#7e2a22', { font: BOLD, most: W * 0.94 }); }, { lit: false }).at(0, 0.11, 0.018).mesh; label.userData.contract = 99; drawer.add(label);
  const files = [5, 6, 7].map((n, i) => { const p = panel(0.44, 0.6, 900, caseFile, { lit: false }); p.mesh.material.transparent = true; p.mesh.material.alphaTest = 0.5; p.mesh.material.side = THREE.DoubleSide; p.mesh.material.emissive.setHex(0xffffff); p.mesh.material.emissiveMap = p.mesh.material.map; p.mesh.material.emissiveIntensity = 0.12; p.mesh.castShadow = true; p.mesh.userData.contract = n; scene.add(p.mesh); return { p, out: 0, up: 0, i }; });
  let pulled = 0, filing = false;
  const boardLamp = new THREE.SpotLight(0xffd69a, 9, 8, 1, 0.6, 1.4);
  boardLamp.position.set(0, 4.3, -3.4); boardLamp.target.position.set(0, 1.7, -5.8);
  scene.add(boardLamp, boardLamp.target);

  // ---- The shop ----
  const ids = Object.keys(SHOP), ware = (id) => (WARES[id] ? make(WARES[id]()) : goodsMesh(id, preset));
  ids.forEach((id, i) => { // two of each on the shelves; the seventh kind goes in the gap between
    for (const k of [-1, 1]) { const m = ware(id); m.position.set(-7.68, [0.755, 1.405, 2.055][i < 6 ? i % 3 : 1], i < 6 ? -1.35 + Math.floor(i / 3) * 2.3 + k * 0.4 : -0.2 + k * 0.27); m.rotation.y = Math.PI / 2 + k * 0.25; m.scale.setScalar(0.8); scene.add(m); }
  });
  const mats = armMaterials(preset);
  const table = make([round(0x2a2c30, 0.3, 0.33, LIFTED, 0, LIFTED / 2, 0), round(0xc9a227, 0.302, 0.302, 0.012, 0, LIFTED * 0.6, 0)], -5.9, 1.06, -0.2), shown = {};
  scene.add(table);
  for (const id of ids) { shown[id] = ware(id); shown[id].position.set(-5.9, 1.06 + LIFTED, -0.2); shown[id].visible = false; scene.add(shown[id]); }
  for (const id of Object.keys(GUNS)) {
    const g = new THREE.Group(), a = makeArm(id, mats), size = armShapes(id).solid; size.computeBoundingBox(); const { min, max } = size.boundingBox, k = Math.min(1.5, 0.62 / (max.z - min.z));
    a.root.position.set(0, 0.24 - (min.y + max.y) / 2 * k, -(min.z + max.z) / 2 * k); a.root.scale.setScalar(k); a.update(0, 0, 1); g.add(a.root); g.position.set(-5.9, 1.06 + LIFTED, -0.2); g.visible = false; scene.add(g); shown[id] = g;
  }
  const shopLamp = new THREE.SpotLight(0xffd8a0, 15, 8, 0.7, 0.6, 1.4);
  shopLamp.position.set(-4.2, 3.9, 0.6); shopLamp.target.position.set(-6.3, 1.2, -0.2);
  scene.add(shopLamp, shopLamp.target);
  const keeper = createWorker({ outfit: { color: 7, hat: 6 } }, preset);
  scene.add(keeper.root);
  const [kx, ky, kz] = level.keeper;
  const pose = (x, y, z, yaw) => ({ x, y, z, vx: 0, vy: 0, vz: 0, yaw, pitch: 0, mode: 'walk', grounded: true, crouched: false, landings: 0, landedSpeed: 0, climb: 0 });
  const staff = createColleagues(level.staff, scene, preset);
  const keeps = pose(kx, ky, kz, -Math.PI / 2);

  // ---- The company's name in lights ----
  const neon = (text, w, h, x, y, z, yaw, color, px = 220) => {
    const p = panel(w, h, px, (g, W, H) => {
      const hex = `#${new THREE.Color(color).getHexString()}`; g.font = `700 ${H * 0.74}px ${BOLD}`; g.lineJoin = 'round'; g.shadowColor = hex;
      for (const [blur, wide, tone] of [[H * 0.2, H * 0.05, hex], [H * 0.08, H * 0.045, hex], [0, H * 0.018, '#ffffff']]) { g.shadowBlur = blur; g.lineWidth = wide; g.strokeStyle = tone; g.strokeText(text, W / 2, H * 0.54, W * 0.92); }
    }).at(x, y, z, yaw);
    p.mesh.material.transparent = true; p.mesh.material.depthWrite = false; p.mesh.material.color.setScalar(4.6); scene.add(p.mesh); return p.mesh.material;
  };
  const sign = neon('PAREMOVAL', 4.6, 1.0, 0, 4.12, -5.84, 0, 0x2cff7c), glow = new THREE.PointLight(0x38ff88, 9, 9, 1.8);
  glow.position.set(0, 3.95, -5.2); scene.add(glow);

  // ---- Walls with something on them ----
  const wood = 0x6a4a2c, steel = 0x9aa2a4, red = 0xa82a20, black = 0x1c1d20;
  scene.add(make([ // tools on a board over the bench
    block(0x4a5a50, 2.5, 1.05, 0.03, 0, 0, 0, 0.01), ...Array.from({ length: 5 }, (_, i) => block(0x3a4840, 2.5, 0.012, 0.012, 0, -0.42 + i * 0.21, 0.018, 0.002)),
    round(wood, 0.014, 0.017, 0.34, -1.05, 0.0, 0.05), block(steel, 0.17, 0.06, 0.05, -1.05, 0.18, 0.05, 0.012), round(wood, 0.014, 0.017, 0.42, -0.82, -0.02, 0.05), block(red, 0.2, 0.09, 0.03, -0.8, 0.2, 0.05, 0.012),
    ...[0, 1, 2, 3, 4].flatMap((i) => [block(steel, 0.028, 0.24 - i * 0.026, 0.012, -0.55 + i * 0.09, 0.14, 0.04, 0.005), smooth(new THREE.TorusGeometry(0.026 - i * 0.002, 0.009, 8, 16), steel, [-0.55 + i * 0.09, 0.28 - i * 0.013, 0.04])]),
    block(steel, 0.5, 0.11, 0.008, 0.35, 0.24, 0.04, 0.003, [0, 0, 0.06]), block(wood, 0.13, 0.13, 0.03, 0.06, 0.24, 0.05, 0.03), ...[0, 1, 2].flatMap((i) => [round([red, 0xd8a01c, 0x2c5a8a][i], 0.017, 0.015, 0.11, 0.2 + i * 0.09, -0.12, 0.05), round(steel, 0.005, 0.005, 0.16, 0.2 + i * 0.09, -0.25, 0.05)]),
    smooth(new THREE.TorusGeometry(0.14, 0.018, 8, 28), 0xd8701c, [0.95, 0.12, 0.05]), smooth(new THREE.TorusGeometry(0.12, 0.018, 8, 28), 0xd8701c, [0.96, 0.1, 0.075]), round(0x7a2018, 0.06, 0.06, 0.2, -0.85, -0.32, 0.09), round(0x3a5a40, 0.05, 0.05, 0.16, -0.65, -0.34, 0.09), block(0xc8b088, 0.2, 0.13, 0.12, -0.38, -0.35, 0.08),
  ], -4.9, 1.78, -5.87));
  scene.add(make([block(black, 0.46, 0.2, 0.26, 0, 0.1, 0, 0.02), round(steel, 0.02, 0.02, 0.3, 0, 0.12, 0, [0, 0, Math.PI / 2]), round(0xb8b0a0, 0.04, 0.035, 0.09, 0.55, 0.045, 0.1), round(0xa83028, 0.04, 0.035, 0.09, 0.68, 0.045, -0.02), block(0xd8ceb0, 0.34, 0.012, 0.24, -0.5, 0.006, 0.1, 0.003, [0, 0.3, 0])], -5.0, 0.98, -5.4));
  // Lounge: last night's pizza and this morning's coffee.
  scene.add(make([block(0xc8a878, 0.36, 0.045, 0.36, -4.75, 0.443, 3.78, 0.008, [0, 0.2, 0]), block(0xc09868, 0.36, 0.045, 0.36, -4.73, 0.488, 3.77, 0.008, [0, -0.15, 0]), round(0xd8d0bc, 0.038, 0.032, 0.09, -4.35, 0.465, 3.9), round(0x5a8a78, 0.038, 0.032, 0.09, -4.28, 0.465, 3.68)]));
  // Two traps with something still in them, kept where everybody can see.
  [[4.2, 0.5], [4.72, -0.4]].forEach(([x, turn], i) => { const m = goodsMesh('caught', preset); m.position.set(x, 1.33, -5.6); m.rotation.y = turn; m.scale.setScalar(0.85 + i * 0.1); scene.add(m); });
  // What is written on the walls and never changes: one sheet, one draw call.
  const boardOf = (g, W, H, text, back, edge, ink) => { g.fillStyle = back; g.fillRect(0, 0, W, H); g.strokeStyle = edge; g.lineWidth = H * 0.07; g.strokeRect(0, 0, W, H); write(g, text, W / 2, H * 0.54, H * 0.92, ink, { font: BOLD, most: W * 0.93 }); };
  const signs = sheet([
    { w: 3.3, h: 0.52, at: [0, 3.42, -5.88], draw: (g, W, H) => boardOf(g, W, H, 'CONTRACTS', '#3b2716', '#20140a', '#ffe09a') },
    { w: 3.4, h: 0.68, at: [-7.88, 3.08, -0.2], yaw: Math.PI / 2, draw: (g, W, H) => boardOf(g, W, H, 'COMPANY SHOP', '#10261a', '#c9a227', '#ffe14a') },
    { w: 1.9, h: 0.6, at: [-7.86, 2.74, -4.6], yaw: Math.PI / 2, draw: (g, W, H) => { boardOf(g, W, H, '', '#d8a01c', '#1c1712', ''); write(g, 'TRAINING', W / 2, H * 0.55, H * 0.98, '#1c1712', { font: BOLD, most: W * 0.86 }); } },
    { w: 2.3, h: 1.1, at: [7.885, 3.0, 0], yaw: -Math.PI / 2, draw: (g, W, H) => {
      g.fillStyle = '#d8d2b8'; g.fillRect(0, 0, W, H); g.fillStyle = '#1f4a34'; g.fillRect(H * 0.04, H * 0.04, W - H * 0.08, H * 0.34); write(g, 'SAFETY FIRST', W / 2, H * 0.225, H * 0.36, '#f4e8c0', { font: BOLD, most: W * 0.9 });
      write(g, 'DAYS WITHOUT', W * 0.36, H * 0.56, H * 0.22, '#1f1710', { font: BOLD, most: W * 0.62 }); write(g, 'AN ACCIDENT', W * 0.36, H * 0.79, H * 0.22, '#1f1710', { font: BOLD, most: W * 0.62 }); g.fillStyle = '#14100c'; g.fillRect(W * 0.72, H * 0.42, W * 0.24, H * 0.52); write(g, '0', W * 0.84, H * 0.7, H * 0.6, '#ff5a48', { font: BOLD });
    } },
  ], device.mobile ? 260 : 420, { glow: 0.3 }); scene.add(signs.mesh);
  // Know your monster: what each is weak to, on the wall you pass on the way to the van.
  const posters = createPosters(0.8, 1.12, (i) => ({ at: [-3.6 + (i % 7) * 0.815, (i > 6 ? 1.24 : 2.44) + (i % 2) * 0.025, 5.885], yaw: Math.PI, roll: [0.014, -0.02, 0.01, 0.022, -0.012][i % 5] })); scene.add(posters.mesh);

  // ---- Your locker, and the ones that aren't ----
  const tin = (w) => [block(0x4d6a5a, 0.035, 1.98, w, 0, 0, w / 2, 0.012), ...[0, 1, 2, 3].map((i) => block(0x1a201c, 0.01, 0.018, w * 0.5, -0.018, 0.62 + i * 0.075, w / 2, 0.004)), block(0xa8b0a4, 0.03, 0.12, 0.03, -0.03, 0, w * 0.86, 0.01)];
  const door = make(tin(0.96), 13.285, 1.1, -0.48);
  scene.add(door);
  for (const z of [-2.04, -1.02, 1.02, 2.04]) scene.add(make(tin(0.94), 13.285, 1.1, z - 0.47));
  scene.add(panel(0.42, 0.12, 400, (g, W, H) => { g.fillStyle = '#e8e2c8'; g.fillRect(0, 0, W, H); write(g, 'YOURS', W / 2, H * 0.55, H * 0.95, '#a8261c', { font: BOLD }); }, { lit: false }).at(-0.024, 0.42, 0.48, -Math.PI / 2).mesh.translateX(0));
  door.add(scene.children.at(-1));
  // Inside it: a rail, two hangers, a spare helmet on the shelf.
  scene.add(make([round(0x98a2a6, 0.012, 0.012, 0.9, 13.6, 1.72, 0, [Math.PI / 2, 0, 0]), ...[-0.2, 0.05, 0.25].map((z, i) => block([0x5fd8bc, 0xe8587e, 0xf0b01c][i], 0.3, 0.85, 0.09, 13.62, 1.24, z, 0.05))]));
  const you = createWorker({ outfit: { color: 0, hat: 0 } }, preset), [yx, yy, yz] = level.you, stand = pose(yx, yy, yz, Math.PI / 2);
  scene.add(you.root);
  you.root.visible = false;
  const lockerLamp = new THREE.SpotLight(0xfff0cc, 0, 7, 0.8, 0.7, 1.3), rim = new THREE.PointLight(0x5cffa0, 0, 4, 1.6);
  lockerLamp.position.set(10.2, 2.7, 1.3); lockerLamp.target.position.set(yx, 0.9, yz); rim.position.set(13.1, 2.1, -1.2);
  scene.add(lockerLamp, lockerLamp.target, rim);

  const speaker = make(speakerParts(level.rooms.find((r) => r.theme === 'garage').h - SPEAKER[1]), ...SPEAKER); speaker.rotation.y = 2.5; scene.add(speaker); // the theme comes out of it
  // ---- The van's tail ----
  const van = make([
    ...[-1, 1].flatMap((s) => [block(0x74500c, 1.12, 1.78, 0.05, 3.9 + s * 0.58, 1.56, 6.33, 0.03), block(0x101614, 0.62, 0.46, 0.02, 3.9 + s * 0.58, 2.02, 6.3, 0.04), block(0x98a2a6, 0.05, 0.3, 0.04, 3.9 + s * 0.1, 1.45, 6.29, 0.01), ...[0.85, 2.2].map((y) => block(0x565f66, 0.12, 0.07, 0.05, 3.9 + s * 1.13, y, 6.3, 0.01)),
      block(0xb8261c, 0.12, 0.34, 0.05, 3.9 + s * 1.24, 1.1, 6.32, 0.02), block(0xe0882c, 0.12, 0.12, 0.05, 3.9 + s * 1.24, 1.36, 6.32, 0.02), smooth(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 28), 0x17181b, [3.9 + s * 1.02, 0.34, 7.2], [0, 0, Math.PI / 2])]),
    block(0x3a3f45, 2.7, 0.16, 0.2, 3.9, 0.46, 6.18, 0.03), block(0xe8e2c8, 0.5, 0.13, 0.02, 3.9, 0.62, 6.29, 0.01),
  ]);
  scene.add(van);
  scene.add(panel(1.5, 0.3, 300, (g, W, H) => { write(g, 'PAREMOVAL', W / 2, H * 0.54, H * 1.05, '#20261f', { font: BOLD }); }, { lit: false }).at(3.9, 1.6, 6.295, Math.PI).mesh);
  scene.children.at(-1).material.transparent = true;
  const where = panel(3.5, 0.54, 240, (g, W, H, [text, on]) => { g.fillStyle = '#0a1410'; g.fillRect(0, 0, W, H); write(g, text, W / 2, H * 0.55, H * 0.9, on ? '#ffe14a' : '#a8c8a4', { font: BOLD, most: W * 0.94 }); }).at(3.9, 3.42, 5.38, Math.PI);
  scene.add(where.mesh);

  let time = 0, item = null, spin = 0, open = 0, station = null, look = '', hover = -1, acted = 0;
  return {
    files: Promise.all([posters.files, training.files]), standing: training.standing,
    papers: [...papers.map((p) => p.p.mesh), ...files.map((f) => f.p.mesh), drawer, label],
    // What a screen wants shown: a station (or null), the shop item, the paper under the mouse.
    show(s, id = item, over = -1, open_ = false) { filing = s === 'board' && open_; if (id !== item || s !== station) spin = -0.35; station = s; item = id; hover = over; }, // a new one is shown side on first
    turn(by) { spin += by; },
    speak: staff.speak,
    // You, in front of the locker, showing an emote (its place in EMOTES plus one). 0: stop.
    perform(n) { stand.emote = n; acted = 0; },
    get emote() { return station === 'locker' ? stand.emote || 0 : 0; },
    update(dt, view, me, camera, beat, seen) {
      training.update(dt, view, seen);
      time += dt; acted += dt; const { long } = EMOTES[(stand.emote || 0) - 1] || {}; if (long && acted > long) stand.emote = 0;
      // One letter's worth of bad wiring.
      const buzz = Math.sin(time * 0.7) + Math.sin(time * 0.31) > 1.6 && Math.sin(time * 61) > 0 ? 0.35 : 1; sign.color.setScalar(4.6 * buzz); glow.intensity = 9 * buzz;
      pulled += ((filing ? 1 : hover === 99 ? 0.12 : 0) - pulled) * (1 - Math.exp(-7 * dt)); drawer.position.z = fz + pulled * 0.5;
      files.forEach((f) => { // up out of the drawer, one after the other, and side by side
        const c = view.contracts[5 + f.i], m = f.p.mesh, taken = view.chosen === 5 + f.i; f.out += ((filing && pulled > 0.35 + f.i * 0.2 ? 1 : 0) - f.out) * (1 - Math.exp(-(filing ? 6 : 16) * dt)); f.up += ((hover === 5 + f.i || taken ? 1 : 0) - f.up) * (1 - Math.exp(-12 * dt));
        m.visible = !!c && f.out > 0.02; if (!m.visible) return; f.p.set({ ...c, taken });
        const k = f.out, side = (f.i - 1) * 0.47; m.position.set(fx + side * k, fy + 0.02 + k * 0.4 + Math.sin(k * Math.PI) * 0.12 + f.up * 0.02, fz + pulled * 0.5 - 0.3 + k * 0.12 + f.up * 0.05); m.rotation.set(-0.42 * k, 0, (1 - k) * 0 + [0.03, -0.015, -0.035][f.i] * k * (1 - f.up)); m.scale.setScalar(0.86 + 0.14 * k);
      });
      view.contracts.slice(0, papers.length).forEach((c, i) => {
        const p = papers[i], taken = view.chosen === i;
        p.p.set({ ...c, taken });
        p.up += ((hover === i || taken ? 1 : 0) - p.up) * (1 - Math.exp(-12 * dt));
        p.g.position.z = -5.79 + p.up * 0.09; p.g.scale.setScalar(1 + p.up * 0.05); p.g.rotation.z = p.tilt * (1 - p.up);
      });
      where.set(view.chosen < 0 ? ['PICK A CONTRACT FIRST', false] : [`NEXT STOP: ${SITES[view.contracts[view.chosen].site].name.toUpperCase()}`, true]);

      const id = station === 'shop' ? item : ids[Math.floor(time / 6) % ids.length];
      spin += dt * (station === 'shop' ? 0.22 : 0.6);
      for (const k of Object.keys(shown)) { shown[k].visible = k === id; shown[k].rotation.y = spin; }
      table.rotation.y = spin;
      // The keeper looks at whoever comes near.
      const dx = camera.position.x - kx, dz = camera.position.z - kz, near = Math.hypot(dx, dz) < 6;
      keeps.yaw = near ? Math.max(-2.7, Math.min(-0.45, Math.atan2(-dx, -dz))) : -Math.PI / 2 + Math.sin(time * 0.4) * 0.5;
      keeps.pitch = Math.sin(time * 0.7) * 0.06;
      keeper.update(keeps, dt, { bare: true }); staff.update(dt, view, camera);

      const mine = station === 'locker', o = view.crew[me]?.outfit;
      open += ((mine ? 1 : 0) - open) * (1 - Math.exp(-7 * dt));
      door.rotation.y = -open * 1.9;
      lockerLamp.intensity = 26 * open; rim.intensity = 5 * open;
      if (o) { const key = `${o.color}.${o.hat}`; if (look && key !== look) { stand.landings++; stand.landedSpeed = 6; } look = key; you.dress(o); } // a pleased wobble at every change
      stand.yaw = Math.PI / 2 + Math.sin(time * 0.6) * (stand.emote ? 0.25 : 0.55);
      you.update(stand, dt, { bare: true, beat });
      you.root.visible = mine;
    },
  };
}
