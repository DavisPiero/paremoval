// Everything at headquarters that is more than a box: contracts pinned to the board, the
// shop's shelves and its keeper, your locker, and the van's tail. The screens that go with
// them are in ui/stations.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MONSTERS, SHOP } from '../../../shared/constants/goods.js';
import { SITES } from '../../../shared/levels/sites.js';
import { goodsMesh } from './goods.js';
import { BOLD, cash, panel, write } from './panel.js';
import { rounded, smooth } from './parts.js';
import { zapperParts } from './zapper.js';
import { createWorker } from './worker.js';

const block = (c, w, h, d, x, y, z, r = 0.02, rot) => smooth(rounded(w, h, d, r), c, [x, y, z], rot);
const round = (c, a, b, h, x, y, z, rot) => smooth(new THREE.CylinderGeometry(a, b, h, 24), c, [x, y, z], rot);
const ball = (c, r, x, y, z, scale) => smooth(new THREE.SphereGeometry(r, 20, 14), c, [x, y, z], undefined, scale);
const WARES = {
  battery: () => [block(0x24302a, 0.42, 0.26, 0.24, 0, 0.13, 0), block(0xe0b428, 0.43, 0.08, 0.25, 0, 0.13, 0), round(0xc09a3c, 0.03, 0.03, 0.06, -0.13, 0.29, 0), round(0xc03a28, 0.03, 0.03, 0.06, 0.13, 0.29, 0)],
  beam: () => [...zapperParts().map((g) => g.scale(1.5, 1.5, 1.5).translate(0, 0.2, 0.14)), round(0x2a2c30, 0.09, 0.12, 0.04, 0, 0.02, 0), round(0x2a2c30, 0.02, 0.02, 0.16, 0, 0.1, 0)],
  suit: () => [0, 1, 2].map((i) => block([0xd9a520, 0xc4931a, 0xe2b030][i], 0.46 - i * 0.03, 0.09, 0.32 - i * 0.02, 0, 0.05 + i * 0.085, 0, 0.04)),
  boots: () => [-0.1, 0.1].flatMap((x) => [round(0x2b2f35, 0.07, 0.075, 0.26, x, 0.19, -0.05), block(0x2b2f35, 0.14, 0.12, 0.28, x, 0.08, 0.03, 0.05), block(0xc9a227, 0.15, 0.03, 0.3, x, 0.015, 0.03, 0.01)]),
};
const LIFTED = 0.06; // m the counter's turntable stands proud

// A contract, on paper.
function contract(g, W, H, c) {
  const paper = g.createLinearGradient(0, 0, W, H);
  paper.addColorStop(0, '#efe6c8'); paper.addColorStop(1, '#d8c99c');
  g.fillStyle = paper; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(120, 90, 40, 0.10)';
  for (let i = 0; i < 60; i++) g.fillRect((i * 137.5) % W, (i * 211.3) % H, 2 + (i % 5) * 9, 2);
  g.beginPath(); g.arc(W * 0.8, H * 0.82, W * 0.14, 0, 7); g.lineWidth = 9; g.strokeStyle = 'rgba(110, 70, 30, 0.16)'; g.stroke(); // somebody's coffee
  const INK = '#2a2118', RED = '#a8261c', site = SITES[c.site], m = MONSTERS[site.monster];
  write(g, 'WORK ORDER', W / 2, H * 0.075, H * 0.045, 'rgba(42,33,24,0.65)');
  write(g, site.name.toUpperCase(), W / 2, H * 0.17, H * 0.125, INK, { font: BOLD, most: W * 0.88 });
  write(g, `PROPERTY NO. ${c.seed}`, W / 2, H * 0.265, H * 0.055, 'rgba(42,33,24,0.75)');
  g.fillStyle = INK; g.fillRect(W * 0.08, H * 0.315, W * 0.84, 3);
  write(g, `Quota ${cash(c.quota)}`, W / 2, H * 0.405, H * 0.095, INK, { font: BOLD });
  write(g, `Bonus +${cash(c.bonus)}`, W / 2, H * 0.505, H * 0.07, '#2c6a34', { font: BOLD });
  g.fillRect(W * 0.08, H * 0.565, W * 0.84, 2);
  write(g, 'Seen on site:', W / 2, H * 0.625, H * 0.052, 'rgba(42,33,24,0.75)');
  write(g, m.name, W / 2, H * 0.695, H * 0.08, RED, { font: BOLD });
  write(g, 'Danger', W * 0.3, H * 0.83, H * 0.06, INK);
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(W * (0.52 + i * 0.13), H * 0.828, W * 0.043, 0, 7); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); if (i < c.danger) { g.fillStyle = ['#4c9a3a', '#d8a01c', '#b8261c'][c.danger - 1]; g.fill(); } }
  if (c.taken) {
    g.translate(W * 0.5, H * 0.5); g.rotate(-0.32);
    g.strokeStyle = g.fillStyle = 'rgba(178, 28, 20, 0.86)'; g.lineWidth = 12; g.strokeRect(-W * 0.37, -H * 0.085, W * 0.74, H * 0.17);
    write(g, 'TAKEN', 0, H * 0.008, H * 0.15, 'rgba(178, 28, 20, 0.86)', { font: BOLD });
  }
}

export function createHq(level, scene, preset) {
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1 });
  const make = (parts, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(mergeGeometries(parts), paint); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); return m; };

  // ---- The board ----
  const papers = [0, 1, 2].map((i) => {
    const g = new THREE.Group(), p = panel(0.98, 1.36, 520, contract, { lit: false }), pin = make([ball(0xc8261c, 0.032, 0, 0.6, 0.045), round(0x9aa0a4, 0.005, 0.005, 0.05, 0, 0.6, 0.02, [Math.PI / 2, 0, 0])]);
    p.mesh.castShadow = p.mesh.receiveShadow = true; p.mesh.material.side = THREE.DoubleSide;
    p.mesh.userData.contract = i;
    g.add(p.mesh, pin);
    g.position.set((i - 1) * 1.28, 1.86, -5.79); g.rotation.z = [0.035, -0.02, 0.028][i];
    scene.add(g);
    return { g, p, tilt: g.rotation.z, up: 0 };
  });
  scene.add(panel(2.9, 0.42, 260, (g, W, H) => { g.fillStyle = '#3b2716'; g.fillRect(0, 0, W, H); g.strokeStyle = '#20140a'; g.lineWidth = 10; g.strokeRect(0, 0, W, H); write(g, 'CONTRACTS', W / 2, H * 0.54, H * 0.86, '#f0dca0', { font: BOLD }); }, { lit: false }).at(0, 3.42, -5.88).mesh);
  const boardLamp = new THREE.SpotLight(0xffe2ac, 20, 8, 0.85, 0.6, 1.4);
  boardLamp.position.set(0, 4.3, -3.4); boardLamp.target.position.set(0, 1.7, -5.8);
  scene.add(boardLamp, boardLamp.target);

  // ---- The shop ----
  const ids = Object.keys(SHOP), ware = (id) => (WARES[id] ? make(WARES[id]()) : goodsMesh(id, preset));
  ids.forEach((id, i) => { // two of each on the shelves
    for (const k of [-1, 1]) { const m = ware(id); m.position.set(-7.68, [0.755, 1.405, 2.055][i % 3], -1.35 + Math.floor(i / 3) * 2.3 + k * 0.4); m.rotation.y = Math.PI / 2 + k * 0.25; m.scale.setScalar(0.8); scene.add(m); }
  });
  const table = make([round(0x2a2c30, 0.3, 0.33, LIFTED, 0, LIFTED / 2, 0), round(0xc9a227, 0.302, 0.302, 0.012, 0, LIFTED * 0.6, 0)], -5.9, 1.06, -0.2), shown = {};
  scene.add(table);
  for (const id of ids) { shown[id] = ware(id); shown[id].position.set(-5.9, 1.06 + LIFTED, -0.2); shown[id].visible = false; scene.add(shown[id]); }
  scene.add(panel(2.6, 0.46, 240, (g, W, H) => { g.fillStyle = '#10261a'; g.fillRect(0, 0, W, H); write(g, 'COMPANY SHOP', W / 2, H * 0.54, H * 0.86, '#ffe14a', { font: BOLD }); }).at(-7.88, 3.1, -0.2, Math.PI / 2).mesh);
  const shopLamp = new THREE.SpotLight(0xffe6b8, 26, 8, 0.7, 0.6, 1.4);
  shopLamp.position.set(-4.2, 3.9, 0.6); shopLamp.target.position.set(-6.3, 1.2, -0.2);
  scene.add(shopLamp, shopLamp.target);
  const keeper = createWorker({ outfit: { color: 7, hat: 6 } }, preset);
  scene.add(keeper.root);
  const [kx, ky, kz] = level.keeper;
  const pose = (x, y, z, yaw) => ({ x, y, z, vx: 0, vy: 0, vz: 0, yaw, pitch: 0, mode: 'walk', grounded: true, crouched: false, light: false, landings: 0, landedSpeed: 0, climb: 0 });
  const keeps = pose(kx, ky, kz, -Math.PI / 2);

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

  // ---- The van's tail ----
  const van = make([
    ...[-1, 1].flatMap((s) => [block(0x74500c, 1.12, 1.78, 0.05, 3.9 + s * 0.58, 1.56, 6.33, 0.03), block(0x101614, 0.62, 0.46, 0.02, 3.9 + s * 0.58, 2.02, 6.3, 0.04), block(0x98a2a6, 0.05, 0.3, 0.04, 3.9 + s * 0.1, 1.45, 6.29, 0.01), ...[0.85, 2.2].map((y) => block(0x565f66, 0.12, 0.07, 0.05, 3.9 + s * 1.13, y, 6.3, 0.01)),
      block(0xb8261c, 0.12, 0.34, 0.05, 3.9 + s * 1.24, 1.1, 6.32, 0.02), block(0xe0882c, 0.12, 0.12, 0.05, 3.9 + s * 1.24, 1.36, 6.32, 0.02), smooth(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 28), 0x17181b, [3.9 + s * 1.02, 0.34, 7.2], [0, 0, Math.PI / 2])]),
    block(0x3a3f45, 2.7, 0.16, 0.2, 3.9, 0.46, 6.18, 0.03), block(0xe8e2c8, 0.5, 0.13, 0.02, 3.9, 0.62, 6.29, 0.01),
  ]);
  scene.add(van);
  scene.add(panel(1.5, 0.3, 300, (g, W, H) => { write(g, 'PAREMOVAL', W / 2, H * 0.54, H * 1.05, '#20261f', { font: BOLD }); }, { lit: false }).at(3.9, 1.6, 6.295, Math.PI).mesh);
  scene.children.at(-1).material.transparent = true;
  const where = panel(2.4, 0.4, 240, (g, W, H, [text, on]) => { g.fillStyle = '#0a1410'; g.fillRect(0, 0, W, H); write(g, text, W / 2, H * 0.55, H * 0.84, on ? '#ffe14a' : '#7f9a80', { most: W * 0.94 }); }).at(3.9, 3.42, 5.38, Math.PI);
  scene.add(where.mesh);

  let time = 0, item = null, spin = 0, open = 0, station = null, look = '', hover = -1;
  return {
    papers: papers.map((p) => p.p.mesh),
    // What a screen wants shown: a station (or null), the shop item, the paper under the mouse.
    show(s, id = item, over = -1) { station = s; item = id; hover = over; },
    turn(by) { spin += by; },
    update(dt, view, me, camera) {
      time += dt;
      view.contracts.forEach((c, i) => {
        const p = papers[i], taken = view.chosen === i;
        p.p.set({ ...c, taken });
        p.up += ((hover === i || taken ? 1 : 0) - p.up) * (1 - Math.exp(-12 * dt));
        p.g.position.z = -5.79 + p.up * 0.09; p.g.scale.setScalar(1 + p.up * 0.05); p.g.rotation.z = p.tilt * (1 - p.up);
      });
      where.set(view.chosen < 0 ? ['PICK A CONTRACT FIRST', false] : [`NEXT STOP: ${SITES[view.contracts[view.chosen].site].name.toUpperCase()}`, true]);

      const id = station === 'shop' ? item : ids[Math.floor(time / 6) % ids.length];
      spin += dt * 0.6;
      for (const k of ids) { shown[k].visible = k === id; shown[k].rotation.y = spin; }
      table.rotation.y = spin;
      // The keeper looks at whoever comes near.
      const dx = camera.position.x - kx, dz = camera.position.z - kz, near = Math.hypot(dx, dz) < 6;
      keeps.yaw = near ? Math.max(-2.7, Math.min(-0.45, Math.atan2(-dx, -dz))) : -Math.PI / 2 + Math.sin(time * 0.4) * 0.5;
      keeps.pitch = Math.sin(time * 0.7) * 0.06;
      keeper.update(keeps, dt, { bare: true });

      const mine = station === 'locker', o = view.crew[me]?.outfit;
      open += ((mine ? 1 : 0) - open) * (1 - Math.exp(-7 * dt));
      door.rotation.y = -open * 1.9;
      lockerLamp.intensity = 26 * open; rim.intensity = 5 * open;
      if (o) { const key = `${o.color}.${o.hat}`; if (look && key !== look) { stand.landings++; stand.landedSpeed = 6; } look = key; you.dress(o); } // a pleased wobble at every change
      stand.yaw = Math.PI / 2 + Math.sin(time * 0.6) * 0.55 + spin * 0;
      you.update(stand, dt, { bare: true });
      you.root.visible = mine;
    },
  };
}
