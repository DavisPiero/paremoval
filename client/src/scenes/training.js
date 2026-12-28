// The training room at headquarters: the cardboard monsters (which are down is view.range, a rule:
// shared/sim/range.js), and what is written on the walls. The room itself is in shared/levels/hq.js.
import * as THREE from 'three';
import { TRAINING } from '../../../shared/levels/hq.js';
import { MONSTERS } from '../../../shared/constants/goods.js';
import { device } from '../core/device.js';
import { BOLD, crisp, sheet, write } from './panel.js';
import { inkOf } from './posters.js';

const BOARD = '#a87c48', DARK = '#6e4a26', INK = '#1a120c';
const THICK = 0.022, FOOT = 0.17; // m: the cardboard, and the plank its feet are glued to

// One cutout: brown cardboard a hand wider than the figure, the figure on it, a target, its name below.
function drawCard(g, W, H, art, kind, tall) {
  const foot = (FOOT / tall) * H, h = H - foot * 0.55, w = (h * art.width) / art.height, x = (W - w) / 2, r = (0.05 / tall) * H;
  const flat = document.createElement('canvas'); flat.width = Math.ceil(w); flat.height = Math.ceil(h); const c = flat.getContext('2d'); c.drawImage(art, 0, 0, w, h); c.globalCompositeOperation = 'source-in';
  c.fillStyle = BOARD; c.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) g.drawImage(flat, x + Math.cos(i * 0.242) * r, r * 0.6 + Math.sin(i * 0.242) * r * 0.98);
  g.drawImage(art, x, r * 0.6, w, h - r * 0.6);
  g.save(); g.globalCompositeOperation = 'source-atop'; g.strokeStyle = 'rgba(60,36,14,0.2)'; g.lineWidth = 1; g.beginPath(); for (let k = 4; k < H; k += 7) { g.moveTo(0, k); g.lineTo(W, k); } g.stroke(); g.restore(); // the ribs in the board show through
  g.fillStyle = DARK; g.fillRect(W * 0.08, H - foot, W * 0.84, foot); g.fillStyle = '#d8a01c'; g.fillRect(W * 0.08, H - foot, W * 0.84, foot * 0.1);
  write(g, MONSTERS[kind].name.replace('The ', '').toUpperCase(), W / 2, H - foot * 0.42, foot * 0.92, '#ffdf9a', { font: BOLD, most: W * 0.76 });
}

// All pictures on one sheet; each cutout is one small mesh that turns about its foot.
function createCards(cards) {
  const root = new THREE.Group(), px = device.mobile ? 190 : 330, PAD = 4, canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mat = crisp(new THREE.MeshStandardMaterial({ map, roughness: 0.95, alphaTest: 0.5 }), 0.1, { hatch: true, moves: true }); mat.shadowSide = THREE.DoubleSide;
  const list = cards.map((c) => ({ c, mesh: null, angle: 0, speed: 0, rest: 0 }));
  const files = Promise.all(cards.map((c) => inkOf(c.kind))).then((arts) => {
    let x = 0, y = 0, row = 0, wide = 0; const spots = arts.map((art, i) => { if (!art) return null; const w = ((cards[i].tall * art.width) / art.height + 0.12), W = Math.ceil(w * px), H = Math.ceil(cards[i].tall * px); if (x + W + PAD * 2 > 2048) { x = 0; y += row; row = 0; } const s = { x: x + PAD, y: y + PAD, W, H, w }; x += W + PAD * 2; wide = Math.max(wide, x); row = Math.max(row, H + PAD * 2); return s; });
    canvas.width = wide + 24; canvas.height = y + row; const g = canvas.getContext('2d'), brown = [wide + 6, wide + 18]; g.fillStyle = '#8c6236'; g.fillRect(wide, 0, 24, canvas.height); // a strip of plain cardboard for backs and struts
    spots.forEach((s, i) => { if (!s) return; g.save(); g.translate(s.x, s.y); g.beginPath(); g.rect(0, 0, s.W, s.H); g.clip(); drawCard(g, s.W, s.H, arts[i], cards[i].kind, cards[i].tall); g.restore(); });
    spots.forEach((s, i) => {
      if (!s) return; const pos = [], nor = [], uv = [], tall = cards[i].tall, U = (v) => v / canvas.width, V = (v) => 1 - v / canvas.height;
      const face = (p, n, t) => { for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...p[k]); nor.push(...n); uv.push(...t[k]); } }, plain = [0, 1, 2, 3].map((k) => [U(brown[k % 2]), V(20 + k)]);
      const a = s.w / 2, d = THICK / 2, pic = [[U(s.x), V(s.y + s.H)], [U(s.x + s.W), V(s.y + s.H)], [U(s.x + s.W), V(s.y)], [U(s.x), V(s.y)]];
      face([[d, 0, a], [d, 0, -a], [d, tall, -a], [d, tall, a]], [1, 0, 0], pic); // looks towards +x, where you stand
      face([[-d, 0, -a], [-d, 0, a], [-d, tall, a], [-d, tall, -a]], [-1, 0, 0], [pic[1], pic[0], pic[3], pic[2]]);
      for (const z of [-a * 0.55, a * 0.55]) for (const [z0, n] of [[z - 0.012, -1], [z + 0.012, 1]]) { const p = [[-0.34, 0, z0], [0.2, 0, z0], [0.02, 0.24, z0], [-0.02, 0.5, z0]]; face(n > 0 ? p : [p[1], p[0], p[3], p[2]], [0, 0, n], plain); } // what it stands on
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      const m = list[i].mesh = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.position.set(cards[i].x, 0.004, cards[i].z); root.add(m);
    });
    map.needsUpdate = true;
  });
  return { root, files, list, update(dt, down) {
    for (const o of list) {
      const { mesh: m } = o; if (!m) continue; const to = -(down[list.indexOf(o)] || 0) * 1.5;
      if (to && Math.abs(o.angle) < 1.5) { o.speed += (Math.sin(Math.max(0.12, Math.abs(o.angle))) * 22 * Math.sign(to)) * dt + (o.speed ? 0 : Math.sign(to) * 1.6); o.angle += o.speed * dt; if (Math.abs(o.angle) >= 1.5) { o.angle = to; o.speed *= -0.26; if (Math.abs(o.speed) < 0.5) o.speed = 0; else o.angle += o.speed * dt; } }
      else if (!to && (o.angle || o.speed)) { o.speed += (-o.angle * 60 - o.speed * 8) * dt; o.angle += o.speed * dt; if (Math.abs(o.angle) + Math.abs(o.speed) < 0.004) o.angle = o.speed = 0; } // up again, with a wobble
      m.rotation.z = o.angle;
    }
  } };
}

// ---- What is written in there ----
const arrow = (g, x, y, s, way, color) => { g.fillStyle = color; g.beginPath(); for (const [a, b] of [[1, 0], [0.1, -0.8], [0.1, -0.32], [-1, -0.32], [-1, 0.32], [0.1, 0.32], [0.1, 0.8]]) g.lineTo(x + a * s * way, y + b * s); g.fill(); };
const board = (n, big, small, color = '#d8a01c') => (g, W, H) => {
  g.fillStyle = color; g.fillRect(0, 0, W, H); g.strokeStyle = INK; g.lineWidth = H * 0.045; g.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H * 0.9);
  const left = n ? H * 0.78 : 0; if (n) { g.fillStyle = INK; g.beginPath(); g.arc(H * 0.5, H * 0.5, H * 0.33, 0, 7); g.fill(); write(g, n, H * 0.5, H * 0.53, H * 0.6, color, { font: BOLD }); }
  const mid = (W + left) / 2, most = W - left - H * 0.28; write(g, big, mid, H * 0.36, H * 0.52, INK, { font: BOLD, most }); write(g, small, mid, H * 0.76, H * 0.27, '#5a1a10', { font: BOLD, most });
};
function signs() {
  const N = -11.085, S = 1.085, MID = -8.19, facingEast = Math.PI / 2;
  const { over, under, second } = TRAINING;
  return sheet([
    { w: 2.7, h: 0.95, at: [over[0] + 1.2, 2.1, N], draw: board('1', 'OVER', 'Press Space at the crate') },
    { w: 2.0, h: 0.85, at: [under[0] + 0.735, 1.72, -9.72], yaw: facingEast, draw: board('2', 'UNDER', 'Run, then hold C') },
    { w: 2.7, h: 0.95, at: [-31.88, 3.55, -9.7], yaw: facingEast, draw: board('3', 'UP', 'Press Space at the wall') },
    { w: 3.4, h: 1.1, at: [-26.4, 3.55, MID], draw: board('4', 'SLIDE AND JUMP', 'Hold C, then press Space') },
    { w: 3.0, h: 1.0, at: [-19.6, 3.75, MID], draw: board('5', 'OFF THE WALL', 'Touch it, press Space again') },
    { w: 3.3, h: 1.5, at: [-15.4, 2.2, MID], draw: (g, W, H) => { g.fillStyle = '#b8431c'; g.fillRect(0, 0, W, H); for (let i = 0; i < 4; i++) arrow(g, W * (0.15 + i * 0.235), H * (0.62 - (i % 2) * 0.22), H * 0.2, 1, '#ffcf6a'); } }, // the wall to push off
    { w: 2.2, h: 0.5, at: [-10.585, 0.62, (MID + -4.6) / 2], yaw: facingEast, draw: (g, W, H) => { g.fillStyle = INK; g.fillRect(0, 0, W, H); write(g, 'START', W * 0.38, H * 0.55, H * 0.86, '#ffd25a', { font: BOLD, most: W * 0.55 }); arrow(g, W * 0.82, H * 0.5, H * 0.32, 1, '#ffd25a'); } },
    { w: 2.6, h: 1.25, at: [-8.115, 3.4, -8.3], yaw: -facingEast, draw: (g, W, H) => { g.fillStyle = '#17261c'; g.fillRect(0, 0, W, H); write(g, 'FASTEST TIME', W / 2, H * 0.2, H * 0.27, '#9fd8a8', { font: BOLD, most: W * 0.9 }); write(g, 'NORM, 1974', W / 2, H * 0.52, H * 0.36, '#ffe14a', { font: BOLD, most: W * 0.9 }); write(g, 'HE SMELLED SOUP', W / 2, H * 0.84, H * 0.22, '#d8d2b8', { font: BOLD, most: W * 0.9 }); } },
    { w: 3.6, h: 1.0, at: [-14.6, 2.5, S], yaw: Math.PI, draw: board('', 'SHOOTING RANGE', 'They are cardboard. Probably.') },
    { w: 2.6, h: 0.8, at: [-23.4, 2.6, S], yaw: Math.PI, draw: (g, W, H) => { g.fillStyle = '#d8d2b8'; g.fillRect(0, 0, W, H); write(g, 'AIM FOR THE RENT', W / 2, H * 0.54, H * 0.6, '#7a1c14', { font: BOLD, most: W * 0.9 }); } },
  ], device.mobile ? 200 : 300, { glow: 0.34 });
}

export function createTraining(level, scene) {
  const cards = createCards(level.range), wall = signs(); scene.add(cards.root, wall.mesh);
  return {
    files: cards.files,
    // What of them a bolt can be seen to hit: the same shape of news as a monster (shots.js).
    standing: (view) => level.range.flatMap((c, n) => (view.range?.[n] ? [] : [{ id: `card${n}`, kind: c.high < 1.2 ? 'grub' : 'card', state: 'card', x: c.x, y: 0, z: c.z, yaw: 0 }])),
    update(dt, view, seen) { cards.root.visible = wall.mesh.visible = !seen || seen.has(3); cards.update(Math.min(dt, 0.05), view.range || []); },
  };
}
