// Everything with writing on it: the contract screens, shop price tags and wall signs at
// headquarters, the mannequin wearing your outfit, and the labels round the van.
import * as THREE from 'three';
import { MONSTERS, OUTFIT, SHOP, priceOf } from '../../../shared/constants/goods.js';
import { SITES } from '../../../shared/levels/sites.js';
import { COLORS } from '../../../shared/net/protocol.js';
import { goodsMesh } from './goods.js';
import { rounded, smooth } from './parts.js';
import { createWorker } from './worker.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const GREEN = '#7dff6a', YELLOW = '#ffe14a', WHITE = '#f2ffe6', FONT = 'VT323, ui-monospace, monospace';
const cash = (n) => `$${n.toLocaleString('en-US')}`;

// A glowing panel. draw(g, w, h) paints it; paint again with the same text costs nothing.
function panel(w, h, px) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * px); canvas.height = Math.round(h * px);
  const g = canvas.getContext('2d'), map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }));
  let was = null;
  return {
    mesh,
    paint(lines, { back = '#04140a', scan = true, border = GREEN, bright = 1 } = {}) {
      const key = JSON.stringify([lines, back, border]);
      if (key === was) return;
      was = key;
      const W = canvas.width, H = canvas.height;
      g.shadowBlur = 0;
      g.fillStyle = back; g.fillRect(0, 0, W, H);
      g.strokeStyle = border; g.lineWidth = H * 0.018; g.strokeRect(H * 0.035, H * 0.035, W - H * 0.07, H - H * 0.07);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const [text, y, size, color] of lines) {
        g.fillStyle = color || GREEN; g.shadowColor = g.fillStyle; g.shadowBlur = H * 0.05;
        g.font = `${H * size}px ${FONT}`;
        g.fillText(text, W / 2, H * y, W * 0.9);
      }
      g.shadowBlur = 0;
      if (scan) { g.fillStyle = 'rgba(0,0,0,0.28)'; for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 2); }
      mesh.material.color.setScalar(bright);
      map.needsUpdate = true;
    },
  };
}

// What stands on the shop's plinths.
const block = (c, w, h, d, x, y, z, r = 0.02) => smooth(rounded(w, h, d, r), c, [x, y, z]);
const round = (c, a, b, h, x, y, z, rot) => smooth(new THREE.CylinderGeometry(a, b, h, 20), c, [x, y, z], rot);
const WARES = {
  battery: () => [block(0x24302a, 0.42, 0.26, 0.24, 0, 0.13, 0), block(0xe0b428, 0.43, 0.08, 0.25, 0, 0.13, 0), round(0xc09a3c, 0.03, 0.03, 0.06, -0.13, 0.29, 0), round(0xc03a28, 0.03, 0.03, 0.06, 0.13, 0.29, 0)],
  pockets: () => [block(0x8a6a42, 0.36, 0.42, 0.2, 0, 0.21, 0, 0.07), block(0x6f5230, 0.28, 0.18, 0.09, 0, 0.13, 0.13, 0.03), block(0x5a4024, 0.37, 0.14, 0.23, 0, 0.36, 0.01, 0.06), block(0xd8c060, 0.05, 0.06, 0.02, 0, 0.29, 0.13, 0.005)],
  suit: () => [0, 1, 2].map((i) => block([0xd9a520, 0xc4931a, 0xe2b030][i], 0.46 - i * 0.03, 0.09, 0.32 - i * 0.02, 0, 0.05 + i * 0.085, 0, 0.04)),
  boots: () => [-0.1, 0.1].flatMap((x) => [round(0x2f6a48, 0.07, 0.075, 0.26, x, 0.19, -0.05), block(0x2f6a48, 0.14, 0.12, 0.28, x, 0.08, 0.03, 0.05), block(0x191a18, 0.15, 0.03, 0.3, x, 0.015, 0.03, 0.01)]),
};

function hqSigns(level, scene, preset, spots) {
  const place = (p, x, y, z, yaw = 0) => { p.mesh.position.set(x, y, z); p.mesh.rotation.y = yaw; scene.add(p.mesh); return p; };
  const screens = [0, 1, 2].map((i) => place(panel(1.5, 1.12, 340), (i - 1) * 3, 1.6, -5.292));
  const tags = Object.keys(SHOP).map((id) => ({ id, p: place(panel(0.94, 0.62, 340), -7.752, 1.7, spots[`shop:${id}`][2], Math.PI / 2) }));
  const tabs = ['hat', 'face', 'hair', 'color'].map((id) => ({ id, p: place(panel(0.9, 0.5, 340), 14.232, 1.62, spots[`dress:${id}`][2], -Math.PI / 2) }));
  const board = place(panel(6.4, 1.2, 190), 0, 3.35, -5.89);
  board.paint([['PAREMOVAL', 0.32, 0.5, YELLOW], ['1  TAKE A CONTRACT     2  GET IN THE VAN     3  FILL THE QUOTA', 0.74, 0.25, GREEN]]);
  place(panel(2.2, 0.55, 200), 7.89, 2.72, 0, -Math.PI / 2).paint([['LOCKER ROOM', 0.52, 0.72, WHITE]]);
  place(panel(2.4, 0.5, 200), -7.89, 2.6, -0.4, Math.PI / 2).paint([['COMPANY SHOP', 0.52, 0.76, YELLOW]], { border: YELLOW });
  const van = place(panel(1.9, 0.42, 240), 3.9, 2.95, 2.88, Math.PI);
  const glow = new THREE.PointLight(0x70ff60, 2.6, 7, 1.6); // the screens light the desk
  glow.position.set(0, 1.7, -4.7);
  scene.add(glow);

  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  for (const id of Object.keys(SHOP)) {
    const ware = WARES[id] ? new THREE.Mesh(mergeGeometries(WARES[id]()), paint) : goodsMesh(id, preset);
    ware.castShadow = ware.receiveShadow = true;
    ware.position.set(-7.42, 0.9, spots[`shop:${id}`][2]);
    ware.rotation.y = Math.PI / 2 - 0.35;
    scene.add(ware);
  }

  const you = createWorker({ outfit: { color: 0, hat: 1, face: 0, hair: 0 } }, preset);
  scene.add(you.root);
  const [mx, my, mz] = level.mannequin, face = Math.atan2(-0.8, -0.6);
  const pose = { x: mx, y: my, z: mz, vx: 0, vy: 0, vz: 0, yaw: face, pitch: 0, mode: 'walk', grounded: true, crouched: false, light: false, landings: 0, landedSpeed: 0, climb: 0 };
  let time = 0, key = '';
  return function update(dt, view, me) {
    time += dt;
    const o = view.crew[me]?.outfit;
    if (o) {
      const now = JSON.stringify(o);
      if (key && now !== key) { pose.landings++; pose.landedSpeed = 5; } // a pleased wobble at every change
      key = now;
      you.dress(o);
      for (const t of tabs) t.p.paint([[t.id === 'color' ? 'SUIT' : t.id.toUpperCase(), 0.32, 0.4, YELLOW], [t.id === 'color' ? `COLOUR ${o.color + 1}/${COLORS.length}` : OUTFIT[t.id][o[t.id]].toUpperCase(), 0.7, 0.3, WHITE]]);
    }
    pose.yaw = face + Math.sin(time * 0.45) * 0.9;
    you.update(pose, dt);
    view.contracts.forEach((c, i) => {
      const taken = view.chosen === i, s = SITES[c.site];
      screens[i].paint([
        [s.name.toUpperCase(), 0.2, 0.2, taken ? YELLOW : WHITE], [`SEEN: ${MONSTERS[s.monster].name.toUpperCase()}`, 0.4, 0.125],
        [`DANGER ${'!'.repeat(c.danger)}`, 0.56, 0.15, c.danger > 1 ? YELLOW : GREEN], [`BONUS ${cash(c.bonus)}`, 0.71, 0.13], [taken ? '>> TAKEN <<' : '[E] TAKE IT', 0.87, 0.13, taken ? YELLOW : GREEN],
      ], { back: taken ? '#1c1a02' : '#04140a', border: taken ? YELLOW : GREEN, bright: 1.25 });
    });
    for (const { id, p } of tags) {
      const owned = view.up[id] || 0, g = SHOP[id], full = owned >= g.most, price = priceOf(id, owned);
      p.paint([[g.name.toUpperCase(), 0.2, 0.2, WHITE], [g.what, 0.42, 0.17], [full ? 'SOLD OUT' : cash(price), 0.68, 0.32, full || view.money < price ? '#6f8a5e' : YELLOW], [`${owned} of ${g.most}`, 0.89, 0.13]]);
    }
    van.paint([[view.chosen < 0 ? 'NO CONTRACT YET' : `TO: ${SITES[view.contracts[view.chosen].site].name.toUpperCase()}`, 0.52, 0.72, view.chosen < 0 ? '#8aa27a' : YELLOW]]);
  };
}

// Round the back of the van on a job: what each thing is, with a live quota screen.
function vanSigns(level, scene, preset) {
  const v = level.van, wall = v.hopper[2] + 0.45 - 0.03;
  const label = (pos, text, up, color = GREEN) => {
    const p = panel(0.62, 0.17, 420);
    p.paint([[text, 0.54, 0.86, color]], { border: '#04140a', scan: false });
    p.mesh.position.set(pos[0], pos[1] + up, wall);
    p.mesh.rotation.y = Math.PI; // the van stands at the south wall, facing in
    scene.add(p.mesh);
  };
  label(v.catalyst, 'CATALYST', 0.25); label(v.aid, 'FIRST AID', 0.4, WHITE); label(v.lever, 'GO HOME', 0.55, YELLOW);
  const quota = panel(1.3, 0.5, 300);
  quota.mesh.position.set(v.hopper[0], v.hopper[1] + 0.85, wall);
  quota.mesh.rotation.y = Math.PI;
  scene.add(quota.mesh);
  const cans = [-0.2, 0.05, 0.3].map((x) => { const c = goodsMesh('catalyst', preset); c.position.set(v.catalyst[0] + x, 1, v.catalyst[2]); scene.add(c); return c; });
  return function update(dt, view) {
    const s = view.site;
    if (!s) return;
    cans.forEach((c, i) => { c.visible = i < s.catalysts; });
    const met = s.banked >= s.quota;
    quota.paint([[met ? 'QUOTA MET' : 'QUOTA', 0.28, 0.36, met ? YELLOW : GREEN], [`${cash(s.banked)} / ${cash(s.quota)}`, 0.68, 0.4, WHITE]], { bright: 1.2 });
  };
}

export function createSigns(level, scene, preset) {
  if (level.id === 'hq') return hqSigns(level, scene, preset, Object.fromEntries(level.spots.map((s) => [s.id, s.pos])));
  if (level.van) return vanSigns(level, scene, preset);
  return () => {};
}
