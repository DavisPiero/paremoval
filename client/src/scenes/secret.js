// The locked room's door (levels/secret.js): striped steel that slides into the wall, a card
// reader that goes from red to green, a lit sign over it, and the notice on the wall inside.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lit } from './gi.js';
import { BOLD, panel, write } from './panel.js';
import { slab } from './parts.js';

const RED = 0xff4a30, GREEN = 0x58f06a, SLIDE = 1.1; // s it takes to open
// What hangs on the wall in there, by kind of room. The title first.
const NOTICES = {
  lounge: [['EXECUTIVE LOUNGE', 'For senior staff only.', 'There are no senior staff.', 'Please keep the coffee warm for them.'], ['BREAK ROOM', 'Breaks: one, of four minutes, in 1996.', 'You have missed it.'], ['QUIET PLEASE', 'It cannot come in here.', 'It can hear you enjoying yourself.'], ['HOUSE RULES', '1. No shop talk.', '2. No screaming.', '3. Whoever finishes the coffee', 'was never here.']],
  lost: [['LOST PROPERTY', 'Umbrellas, 41. Gloves, left, 212.', 'Colleagues, 9.', 'Claim within 30 days.'], ['FOUND', 'If you have lost something, ask.', 'If you have lost someone, form 12b.', 'If you ARE lost: sit. Wait. Stay.'], ['UNCLAIMED', 'One shadow, medium.', 'One Tuesday.', 'Somebody\'s good name, scratched.'], ['PLEASE NOTE', 'We are not responsible', 'for what follows you out.']],
  office: [['MANAGER', 'I am out. Leave the goods on the desk.', 'If I am in, do not.'], ['EMPLOYEE OF THE YEAR', 'This room.', 'It has not left once.'], ['TARGETS', 'Quota: met.  Morale: not found.', 'Exits: under review.'], ['MEMO', 'Whoever has the other key to this room:', 'there is no other key.', 'Please stop using it.']],
};

export function createSecret(level, scene) {
  const s = level.secret; if (!s) return null;
  const group = new THREE.Group(), out = Math.atan2(-s.face[0], -s.face[1]), [dx, , dz] = s.door, side = [Math.cos(out), -Math.sin(out)]; group.userData.room = s.host; scene.add(group); // side: to the right, seen from outside
  const steel = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 })), W = s.width, H = s.height, make = (parts, to) => { const m = new THREE.Mesh(mergeGeometries(parts), steel); m.castShadow = m.receiveShadow = true; to.add(m); return m; };
  const door = new THREE.Group(); door.position.set(dx, 0, dz); door.rotation.y = out; group.add(door);
  make([slab(0x34383a, W + 0.06, H + 0.04, 0.09, 0, H / 2, 0, undefined, 0.006, 0.2)], door);
  const stripes = (g, w, h) => { // hazard stripes round a plate that says what it wants
    g.fillStyle = '#c8961a'; g.fillRect(0, 0, w, h); g.fillStyle = '#17171a'; for (let i = -12; i < 24; i += 2) { g.beginPath(); g.moveTo(i * w * 0.14, h); g.lineTo((i + 1) * w * 0.14, h); g.lineTo((i + 1) * w * 0.14 + h * 0.5, 0); g.lineTo(i * w * 0.14 + h * 0.5, 0); g.fill(); }
    g.fillStyle = '#23282a'; g.fillRect(w * 0.1, h * 0.075, w * 0.8, h * 0.85); g.fillStyle = 'rgba(0,0,0,0.22)'; for (let i = 0; i < 70; i++) g.fillRect(w * 0.1 + ((i * 137.5) % (w * 0.72)), h * 0.08 + ((i * 211.3) % (h * 0.82)), 3 + (i % 5) * 12, 2);
    g.fillStyle = '#c8961a'; g.fillRect(w * 0.18, h * 0.2, w * 0.64, h * 0.27); write(g, 'HALL PASS', w / 2, h * 0.275, h * 0.092, '#17171a', { font: BOLD, most: w * 0.58 }); write(g, 'REQUIRED', w / 2, h * 0.39, h * 0.082, '#17171a', { font: BOLD, most: w * 0.58 });
    write(g, 'NOT ON THE PLAN', w / 2, h * 0.56, h * 0.07, '#d8caa0', { font: BOLD, most: w * 0.62 }); write(g, 'ACCESS CONTROL', w / 2, h * 0.64, h * 0.05, '#a89c78', { font: BOLD, most: w * 0.6 }); g.strokeStyle = '#c8961a'; g.lineWidth = 6; g.strokeRect(w * 0.14, h * 0.105, w * 0.72, h * 0.79);
  };
  const front = panel(W, H, 330, stripes, { lit: false, hatch: true }).at(0, H / 2, 0.0465); front.mesh.receiveShadow = true; door.add(front.mesh);
  make([slab(0x8c9494, 0.05, 0.42, 0.05, -W * 0.36, 1.05, -0.06, undefined, 0.012), slab(0xc8961a, W * 0.9, 0.12, 0.012, 0, 1.6, -0.048, undefined, 0.003), slab(0xc8961a, W * 0.9, 0.12, 0.012, 0, 0.5, -0.048, undefined, 0.003)], door); // from inside: a bar to pull

  // A reader on each side, with its light.
  const lamp = new THREE.MeshBasicMaterial({ color: RED }), bulb = new THREE.BoxGeometry(0.09, 0.022, 0.012);
  for (const [at, yaw, inside] of [[s.reader, out, false], [s.inner, out + Math.PI, true]]) {
    const g = new THREE.Group(); g.position.set(...at); g.rotation.y = yaw; group.add(g);
    make([slab(0x23282a, 0.17, 0.3, 0.06, 0, 0, 0, undefined, 0.012), slab(0xc8961a, 0.185, 0.05, 0.05, 0, -0.14, 0, undefined, 0.006), slab(0x0c0d0e, 0.12, 0.014, 0.03, 0, -0.03, 0.022, undefined, 0.002, 0), slab(0x8c9494, 0.14, 0.05, 0.03, 0, -0.03, 0.016, undefined, 0.006)], g);
    const l = new THREE.Mesh(bulb, lamp); l.position.set(0, 0.095, 0.032); g.add(l);
    const words = panel(0.16, 0.062, 700, (c, w, h) => { c.fillStyle = '#0a1410'; c.fillRect(0, 0, w, h); write(c, inside ? 'PUSH' : 'INSERT PASS', w / 2, h * 0.55, h * 0.92, '#ffdc70', { font: BOLD, most: w * 0.92 }); }).at(0, 0.045, 0.0315); g.add(words.mesh);
  }
  // Over the door, on the outside.
  const sign = panel(1.5, 0.34, 300, (g, w, h, open) => { g.fillStyle = '#0c0f0e'; g.fillRect(0, 0, w, h); g.strokeStyle = open ? '#3a8a48' : '#a87c18'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); write(g, open ? 'WALK, DO NOT RUN' : 'PASS HOLDERS ONLY', w / 2, h * 0.55, h * 0.8, open ? '#8cf09c' : '#ffc040', { font: BOLD, most: w * 0.9 }); });
  sign.at(dx - s.face[0] * 0.18, H + 0.31, dz - s.face[1] * 0.18, out); group.add(sign.mesh); sign.set(false);
  // And the notice inside, across from the door.
  const list = NOTICES[s.what], [title, ...lines] = list[s.line % list.length];
  const notice = panel(1.7, 0.95, 260, (g, w, h) => { g.fillStyle = '#c4b98c'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(80,50,20,0.1)'; for (let i = 0; i < 40; i++) g.fillRect((i * 137.5) % w, (i * 211.3) % h, 3 + (i % 5) * 9, 2); g.fillStyle = '#5a2a20'; g.fillRect(0, 0, w, h * 0.27); write(g, title, w / 2, h * 0.145, h * 0.2, '#e8d8a4', { font: BOLD, most: w * 0.92 }); lines.forEach((t, i) => write(g, t, w / 2, h * (0.62 + (i - (lines.length - 1) / 2) * 0.155), h * 0.165, '#1f1710', { font: BOLD, most: w * 0.93 })); }, { lit: false, hatch: true }).at(...s.sign, out + Math.PI);
  notice.mesh.material.color.setHex(0xa8a49c); notice.mesh.position.x -= s.face[0] * 0.004; notice.mesh.position.z -= s.face[1] * 0.004; notice.mesh.rotation.y = out; group.add(notice.mesh);

  let open = null, k = 0;
  return {
    update(dt, view, seen) {
      group.visible = !seen || seen.has(s.host) || seen.has(s.room);
      const now = view.site?.secret === 'open'; if (open === null) k = now ? 1 : 0;
      if (now !== open) { open = now; lamp.color.setHex(now ? GREEN : RED); sign.set(now); }
      if (k === (now ? 1 : 0) && door.visible === k < 1) return;
      k = Math.max(0, Math.min(1, k + (now ? dt : -dt) / SLIDE)); const e = k * k * (3 - 2 * k) * (W + 0.02); door.position.set(dx - side[0] * e, 0, dz - side[1] * e); door.visible = k < 1;
    },
  };
}
