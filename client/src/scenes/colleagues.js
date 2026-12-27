// The two who are always at headquarters (constants/errands.js). The same helmets as the crew, with
// a face in them, and nothing else the same. Miss Hatch, Access Control: short, wide, on castors.
// Norm, night shift: long, thin, and holding on to his mop. Looks only: where they stand is levels/hq.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createFace } from './face.js';
import { cut, rounded, slab, smooth } from './parts.js';
import { getTextures } from './textures.js';
import { helmet, skinMaterial, visor } from './worker.js';

const PI = Math.PI, SUIT = 0xffffff, RUBBER = 0x17181b, STEEL = 0x98a2a6, DULL = 0x565f66, GOLD = 0xc9a227, PAPER = 0xd8ceb0, WOOD = 0x7a5430, HAIR = 0x6c6470, RED = 0xa8302a;
const V = (p) => new THREE.Vector3(...p), ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const ball = (c, x, y, z, a, b = a, d = a, rot) => smooth(new THREE.SphereGeometry(1, 24, 16), c, [x, y, z], rot, [a, b, d]);
const can = (c, a, b, h, x = 0, y = 0, z = 0, rot, n = 20) => smooth(new THREE.CylinderGeometry(a, b, h, n), c, [x, y, z], rot);
const ring = (c, r, t, x, y, z, rot = [PI / 2, 0, 0], scale) => smooth(new THREE.TorusGeometry(r, t, 10, 36), c, [x, y, z], rot, scale);
const hose = (c, pts, r, n = 28) => smooth(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V)), n, r, 9), c);
const turned = (c, pts, scale) => smooth(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(44), 40), c, [0, 0, 0], [0, 0, 0], scale);
const glove = (c, y) => [ball(c, 0, y, 0, 0.062, 0.066, 0.058), ...[-0.032, 0, 0.032].map((z) => smooth(new THREE.CapsuleGeometry(0.022, 0.045, 4, 10), c, [0, y - 0.065, z])), smooth(new THREE.CapsuleGeometry(0.02, 0.035, 4, 10), c, [0, y - 0.02, -0.066], [1, 0, 0])];
// An arm hangs down from its shoulder: two pieces, the second in the first.
const upper = (len, r) => [ball(SUIT, 0, 0, 0, r * 1.15), can(SUIT, r, r * 0.86, len, 0, -len / 2, 0), ball(RUBBER, 0, -len, 0, r * 0.8)], lower = (len, r, c) => [can(SUIT, r * 0.86, r * 0.95, len, 0, -len / 2, 0), can(RUBBER, r * 1.05, r * 1.05, 0.03, 0, -len, 0), ...glove(c, -len - 0.06)];

const WHO = {
  // Height of the head, of the shoulders; how big the head is; suit; the light in her display.
  hatch: {
    head: 1.2, neck: 0.98, size: 0.86, suit: 0x7a3f5c, light: 0xe8c890, arm: [0.2, 0.2, 0.066], shoulder: [0.31, 0.86], rest: ['stern', 'calm'], says: ['tut', 'stern'],
    body: () => [
      turned(SUIT, [[0.001, 0.3], [0.3, 0.31], [0.4, 0.4], [0.385, 0.58], [0.33, 0.78], [0.26, 0.92], [0.2, 0.97], [0.001, 0.98]], [1, 1, 0.88]), // a skirt and a jacket, as firm as a bell
      ring(SUIT, 0.394, 0.02, 0, 0.42, 0, undefined, [1, 0.88, 1]), ring(RUBBER, 0.362, 0.026, 0, 0.655, 0, undefined, [1, 0.88, 1]), slab(GOLD, 0.07, 0.055, 0.02, 0, 0.655, -0.34, undefined, 0.006),
      ...[0.74, 0.83].map((y, i) => ball(GOLD, -0.03, y, -0.302 + i * 0.03, 0.016)), ring(PAPER, 0.17, 0.032, 0, 0.975, 0, undefined, [1, 0.95, 1]), ball(0x8ed0c0, 0, 0.935, -0.195, 0.026, 0.026, 0.016), // a white collar, and a brooch
      hose(0xd06a1c, [[0.17, 0.98, -0.08], [0.1, 0.87, -0.262], [-0.08, 0.755, -0.315], [-0.24, 0.66, -0.26], [-0.325, 0.62, -0.08]], 0.03), hose(0xd06a1c, [[0.17, 0.98, -0.08], [0.2, 0.96, 0.1], [0, 0.82, 0.29], [-0.22, 0.68, 0.24], [-0.325, 0.62, -0.08]], 0.03), // hall monitor
      // Half an office chair.
      can(DULL, 0.045, 0.045, 0.22, 0, 0.22, 0), can(RUBBER, 0.09, 0.07, 0.05, 0, 0.15, 0), ...[0, 1, 2, 3, 4].flatMap((i) => { const a = (i * PI * 2) / 5, x = Math.sin(a), z = -Math.cos(a); return [slab(DULL, 0.05, 0.035, 0.27, x * 0.13, 0.105, z * 0.13, [0, -a, 0], 0.008), can(RUBBER, 0.042, 0.042, 0.04, x * 0.25, 0.042, z * 0.25, [0, 0, PI / 2 - a * 0.4], 14)]; }),
      // A ring of keys on her belt. None of them fits anything.
      ring(STEEL, 0.05, 0.006, 0.31, 0.57, -0.2, [0, 0.9, 0]), ...[-1, 0, 1].map((i) => slab([GOLD, STEEL, GOLD][i + 1], 0.012, 0.075, 0.006, 0.31 + i * 0.016, 0.49, -0.2 - i * 0.016, [0, 0.9, i * 0.3], 0.002)),
    ],
    helm: () => [ball(HAIR, 0, 0.3, 0.06, 0.15, 0.1, 0.14), ball(HAIR, 0, 0.42, 0.07, 0.092, 0.085, 0.09), ...[-1, 1].map((s) => hose(WOOD, [[s * 0.15, 0.5, 0.0], [-s * 0.12, 0.36, 0.13]], 0.008, 4)), // hair in a bun, two pencils through it
      ...[-1, 1].flatMap((s) => [ring(RED, 0.09, 0.011, s * 0.112, 0.0, -0.312, [0.02, -s * 0.3, 0], [1.12, 0.82, 1]), hose(RED, [[s * 0.2, 0.045, -0.28], [s * 0.245, 0.1, -0.27]], 0.014, 5)]), hose(RED, [[-0.02, 0.01, -0.327], [0, 0.022, -0.332], [0.02, 0.01, -0.327]], 0.009, 6), // glasses, over a screen
      hose(GOLD, [[0.31, 0, -0.1], [0.34, -0.12, 0.05], [0.2, -0.24, 0.2], [0, -0.26, 0.24], [-0.2, -0.24, 0.2], [-0.34, -0.12, 0.05], [-0.31, 0, -0.1]], 0.005, 40)],
    // Left: the clipboard. Right: the stamp.
    left: () => [slab(WOOD, 0.26, 0.012, 0.36, 0.05, -0.29, -0.1, [0, 0, 0], 0.004), slab(PAPER, 0.225, 0.006, 0.3, 0.05, -0.281, -0.09, undefined, 0.001, 0), slab(STEEL, 0.1, 0.02, 0.03, 0.05, -0.278, -0.262, undefined, 0.004), ...[0, 1, 2, 3, 4].map((i) => slab(RUBBER, 0.16 - (i % 3) * 0.03, 0.002, 0.008, 0.045, -0.277, -0.19 + i * 0.04, undefined, 0.0005, 0)), slab(RED, 0.07, 0.002, 0.045, 0.1, -0.277, 0.025, [0, 0.3, 0], 0.0005, 0)],
    right: () => [can(WOOD, 0.018, 0.02, 0.09, 0, -0.32, -0.02), ball(WOOD, 0, -0.27, -0.02, 0.028), slab(RUBBER, 0.09, 0.03, 0.06, 0, -0.375, -0.02, undefined, 0.006), slab(RED, 0.084, 0.008, 0.054, 0, -0.393, -0.02, undefined, 0.002, 0)],
  },
  norm: {
    head: 1.92, neck: 1.52, size: 0.74, suit: 0x5c7484, light: 0xa8c4d8, arm: [0.38, 0.36, 0.056], shoulder: [0.235, 1.44], rest: ['gloom', 'calm'], says: ['moan', 'gloom'],
    body: () => [
      turned(SUIT, [[0.001, 0.78], [0.15, 0.79], [0.19, 0.9], [0.165, 1.08], [0.2, 1.32], [0.19, 1.47], [0.1, 1.53], [0.001, 1.54]], [1, 1, 0.8]), ring(RUBBER, 0.172, 0.018, 0, 1.03, 0, undefined, [1, 0.8, 1]),
      ...[0, 1, 2, 3, 4].map((i) => ring(i % 2 ? DULL : RUBBER, 0.066 - i * 0.002, 0.021, 0, 1.55 + i * 0.036, -i * i * 0.0025)), // a neck like a drain
      ...[-1, 1].flatMap((s) => [can(SUIT, 0.092, 0.074, 0.38, s * 0.095, 0.63, 0), ball(SUIT, s * 0.095, 0.43, -0.008, 0.076), slab(DULL, 0.1, 0.09, 0.03, s * 0.095, 0.43, -0.072, undefined, 0.01), can(SUIT, 0.072, 0.084, 0.34, s * 0.095, 0.25, 0), can(0x3a5a48, 0.094, 0.088, 0.2, s * 0.095, 0.15, 0), ball(0x3a5a48, s * 0.1, 0.055, -0.07, 0.088, 0.055, 0.17), slab(RUBBER, 0.17, 0.03, 0.3, s * 0.1, 0.016, -0.06, undefined, 0.01)]), // rubber boots, two sizes up
      slab(PAPER, 0.11, 0.045, 0.012, 0.085, 1.33, -0.158, [0.08, 0, 0], 0.003, 0), slab(RED, 0.07, 0.012, 0.004, 0.085, 1.33, -0.167, [0.08, 0, 0], 0.001, 0), hose(0xb8a878, [[-0.15, 1.05, -0.13], [-0.2, 0.93, -0.17], [-0.17, 0.78, -0.16], [-0.22, 0.68, -0.13]], 0.026, 14), // NORM, in red thread. A cloth
      ball(0xe0c060, -0.12, 1.36, -0.15, 0.03, 0.03, 0.012), // a badge: 40 years
    ],
    helm: () => [cut(0x3c4c58, [[-0.27, 0], [0.27, 0], [0.22, 0.1], [-0.22, 0.1]], 0.5, [0, 0.21, 0.03], { bevel: 0.03, worn: 0.1 }), slab(0x2c3840, 0.36, 0.022, 0.2, 0, 0.215, -0.31, [0.22, 0, 0], 0.008), ...[-1, 1].map((s) => ball(0x3c4c58, s * 0.31, -0.02, 0.05, 0.05, 0.1, 0.09)), // a cap, ear flaps down
      ...[-3, -2, -1, 0, 1, 2, 3].map((i) => smooth(new THREE.CapsuleGeometry(0.021, 0.07 - Math.abs(i) * 0.006, 4, 8), 0x8c8a80, [i * 0.031, -0.185 - Math.abs(i) * -0.004, -0.262 + Math.abs(i) * 0.01], [0.35, 0, i * 0.14]))], // and a moustache like a brush
    left: () => [], right: () => [],
  },
};
// His mop stands by itself: he only holds on to it.
const mop = () => [can(WOOD, 0.017, 0.017, 1.55, 0, 0.93, 0), slab(STEEL, 0.2, 0.05, 0.05, 0, 0.15, 0, undefined, 0.01), ...Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, r = 0.03 + (i % 4) * 0.022; return hose(i % 3 ? 0xa09c8c : 0x86806c, [[Math.cos(a) * r * 0.8, 0.145, Math.sin(a) * r * 0.6], [Math.cos(a) * r * 1.6, 0.07, Math.sin(a) * r * 1.4], [Math.cos(a) * (r + 0.09), 0.014, Math.sin(a) * (r + 0.075)]], 0.013, 6); })];
const bucket = () => [smooth(new THREE.CylinderGeometry(0.17, 0.135, 0.28, 24, 1, true), 0xb8901c, [0, 0.19, 0]), can(0xb8901c, 0.135, 0.135, 0.02, 0, 0.06, 0), can(0x26302c, 0.158, 0.158, 0.01, 0, 0.27, 0), ring(0xb8901c, 0.171, 0.012, 0, 0.33, 0), ...[0, 1, 2, 3].map((i) => ball(RUBBER, Math.cos(i * PI / 2 + 0.8) * 0.12, 0.026, Math.sin(i * PI / 2 + 0.8) * 0.12, 0.028)), smooth(new THREE.TorusGeometry(0.17, 0.006, 6, 24, PI), STEEL, [0, 0.33, 0], [-0.9, 0, 0]), smooth(rounded(0.16, 0.05, 0.12, 0.02), 0x9c5a2c, [0, 0.345, 0.12])];

export function createColleagues(staff, scene, preset) {
  const textures = getTextures(preset), all = Object.entries(staff).map(([id, { pos, yaw }]) => {
    const w = WHO[id], mat = skinMaterial(preset, textures), face = createFace(), make = (parts) => { const m = new THREE.Mesh(mergeGeometries(parts), mat); m.castShadow = m.receiveShadow = true; return m; };
    mat.recolor(w.suit); face.material.color.setHex(w.light);
    const root = new THREE.Group(), body = make(w.body()), head = new THREE.Group(), [a, b, r] = w.arm, hand = id === 'hatch' ? PAPER : 0xb8862c;
    head.add(make([helmet(), ...w.helm()]), new THREE.Mesh(visor(), face.material)); head.scale.setScalar(w.size); head.position.y = w.head;
    const arms = [1, -1].map((s) => { const up = make(upper(a, r)), low = make([...lower(b, r, hand), ...(s > 0 ? w.right() : w.left())]); up.position.set(s * w.shoulder[0], w.shoulder[1], 0); low.position.y = -a; up.rotation.order = 'YXZ'; up.add(low); return { up, low }; });
    root.add(body, head, ...arms.map((m) => m.up)); root.position.set(...pos); root.rotation.y = yaw; scene.add(root);
    const prop = id === 'norm' ? make(mop()) : null; if (prop) { root.add(prop); const pail = make(bucket()); pail.position.set(-0.48, 0, 0.1); root.add(pail); }
    return { id, w, yaw, root, body, head, face, arms, prop, turn: 0, nod: 0, near: 0, talk: 0, time: id === 'norm' ? 4 : 0, since: 9 };
  });
  // One lamp for the two: over whoever you are with, brighter while you talk.
  const lamp = new THREE.SpotLight(0xffd8a8, 0, 6, 0.75, 0.7, 1.3); scene.add(lamp, lamp.target); let lit = null;
  let talking = null, mood = null, loud = false;
  return {
    // Who has something to say, with which face (or null), and whether words are coming out just now.
    speak(who, how = null, now = false) { talking = who; mood = how; loud = now; },
    update(dt, view, camera) {
      const away = (p) => Math.hypot(camera.position.x - p.root.position.x, camera.position.z - p.root.position.z), want = all.find((p) => p.id === talking) || all.reduce((a, b) => (away(b) < away(a) ? b : a));
      if (want !== lit && lamp.intensity > 0.1 && lit) lamp.intensity = ease(lamp.intensity, 0, 9, dt); else { if (want !== lit) { lit = want; const [fx, fz] = [-Math.sin(want.yaw), -Math.cos(want.yaw)], { x, z } = want.root.position; lamp.position.set(x + fx * 1.5 + fz * 0.9, want.w.head + 0.9, z + fz * 1.5 - fx * 0.9); lamp.target.position.set(x, want.w.head - 0.35, z); } lamp.intensity = ease(lamp.intensity, talking ? 18 : 6, 5, dt); }
      for (const p of all) {
        p.time += dt; const { root, head, body, arms: [right, left], w, id } = p, t = p.time, mine = talking === id;
        const dx = camera.position.x - root.position.x, dz = camera.position.z - root.position.z, far = Math.hypot(dx, dz), close = mine || far < 4.2;
        let to = Math.atan2(-dx, -dz) - p.yaw; to = Math.atan2(Math.sin(to), Math.cos(to)); const sees = close && Math.abs(to) < 2.1;
        if (sees && !p.near) p.since = 0; p.near = sees ? 1 : 0; p.since += dt; p.talk = ease(p.talk, mine ? 1 : 0, 6, dt);
        const chat = mine && loud ? Math.sin(t * 21) * 0.5 + Math.sin(t * 13) * 0.5 : 0, breath = Math.sin(t * 1.9), beat = Math.floor(t * 5) % 2;
        const e = view.errands?.[id], pleased = e?.state === 'got';
        p.face.update(dt, { idle: 0 }, mine ? mood || (loud ? w.says[beat] : w.rest[0]) : sees ? (p.since < 1.3 ? (pleased ? 'happy' : id === 'hatch' ? 'stern' : 'smile') : pleased ? 'happy' : 'calm') : id === 'norm' && t % 40 > 26 ? 'asleep' : w.rest[t % 14 > 9 ? 1 : 0]);
        if (id === 'hatch') { // looks over the list, stamps it, looks up to see who is running
          const k = t % 11, stamp = !sees && k > 6 && k < 8.4 ? Math.max(0, Math.sin((k - 6) * 2.62 * 2)) : 0, looks = !sees && k > 9 ? Math.sin((k - 9) * PI) * 0.7 : 0, reads = !sees && k < 8.6 ? 0.42 : 0;
          p.turn = ease(p.turn, sees ? Math.max(-1.2, Math.min(1.2, to)) : looks, 6, dt); p.nod = ease(p.nod, sees ? 0.1 * (far < 2 ? 1 : 0.4) : -reads, 7, dt);
          body.rotation.y = p.turn * 0.35; root.position.y = 0; root.rotation.y = p.yaw + p.turn * 0.25 + Math.sin(t * 0.5) * 0.05; body.scale.set(1 - breath * 0.006, 1 + breath * 0.008, 1);
          head.position.y = w.head + breath * 0.006 + chat * 0.012; head.rotation.set(p.nod + chat * 0.05, p.turn * 0.6, Math.sin(t * 0.8) * 0.03 + p.talk * 0.08 * Math.sin(t * 1.7), 'YXZ');
          left.up.rotation.set(0.55 + breath * 0.02, -0.5, -0.1); left.low.rotation.set(1.05, 0, 0.35);
          right.up.rotation.set(0.7 - stamp * 0.15 + p.talk * (0.35 + 0.18 * Math.sin(t * 5)), 0.25 - p.talk * 0.5, 0.25 + p.talk * 0.2); right.low.rotation.set(1.15 - stamp * 0.75 + p.talk * 0.5, 0, -0.5 * (1 - p.talk));
        } else { // a few strokes of the mop, then a rest on it that takes longer every time
          const k = t % 40, works = !sees && k < 16 ? Math.min(1, k, 16 - k) : 0, sleeps = !sees && k > 26 ? Math.min(1, k - 26, 40 - k) : 0, push = Math.sin(t * 2.6) * works;
          p.turn = ease(p.turn, sees ? Math.max(-1.1, Math.min(1.1, to)) : Math.sin(t * 0.3) * 0.25 * (1 - sleeps), 3, dt); p.nod = ease(p.nod, sees ? 0.12 : -0.28 - sleeps * 0.35 - works * 0.1, 3, dt);
          const stoop = 0.1 + works * 0.12 + sleeps * 0.08; body.rotation.set(-stoop * 0.35, p.turn * 0.2, 0); body.scale.set(1, 1 + breath * 0.004, 1);
          head.position.set(p.turn * -0.03, w.head - 0.015 - sleeps * 0.045 + chat * 0.012, -stoop * 0.9 - 0.02); head.rotation.set(p.nod + chat * 0.04 + breath * 0.012, p.turn, Math.sin(t * 0.6) * 0.035 + p.talk * 0.05 * Math.sin(t * 1.1), 'YXZ');
          const mx = 0.13 + push * 0.13, mz = -0.44 - Math.abs(push) * 0.05; p.prop.position.set(mx + 0.1, 0, mz); p.prop.rotation.set(-0.1 + 0.12 * works, 0, 0.12 - push * 0.12);
          right.up.rotation.set(0.62 + works * 0.08, 0.05 - push * 0.2, 0.06); right.low.rotation.set(1.05, 0, -0.1 + push * 0.1);
          left.up.rotation.set(0.72 - p.talk * (0.15 + 0.12 * Math.sin(t * 2.3)), -0.36 + p.talk * 0.4 - push * 0.2, -0.06 - p.talk * 0.12); left.low.rotation.set(0.78 + p.talk * (0.5 + 0.14 * Math.sin(t * 3.1)), 0, 0.42 * (1 - p.talk));
          for (const m of [right.up, left.up]) m.position.z = -stoop * 0.5;
        }
      }
    },
  };
}
