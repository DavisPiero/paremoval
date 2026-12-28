// The two who are always at headquarters (constants/errands.js). The same helmets as the crew, with
// a face in them, and nothing else the same. Miss Hatch, the intern who runs Access Control: small, quick,
// and never on both heels at once. Norm, night shift: long, thin, and dancing with his mop. Looks only: where they stand is levels/hq.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createFace } from './face.js';
import { cut, rounded, slab, smooth } from './parts.js';
import { getTextures } from './textures.js';
import { helmet, skinMaterial, visor } from './worker.js';

const PI = Math.PI, SUIT = 0xffffff, RUBBER = 0x17181b, STEEL = 0x98a2a6, DULL = 0x565f66, GOLD = 0xc9a227, PAPER = 0xd8ceb0, WOOD = 0x7a5430, HAIR = 0xa84424, RED = 0xb0322a, PINK = 0xd86a78, TEAL = 0x2c8c84;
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
    head: 1.4, neck: 1.12, size: 0.8, suit: 0x2f9086, light: 0xffd88a, arm: [0.2, 0.19, 0.05], shoulder: [0.2, 1.01], rest: ['smile', 'happy'], says: ['chat', 'happy'],
    body: () => [
      turned(SUIT, [[0.001, 0.6], [0.17, 0.61], [0.205, 0.66], [0.2, 0.78], [0.17, 0.93], [0.15, 1.03], [0.08, 1.1], [0.001, 1.11]], [1, 1, 0.82]), ring(PINK, 0.19, 0.022, 0, 0.635, 0, undefined, [1, 0.82, 1]), // a hooded sweater, a size too big
      ring(SUIT, 0.115, 0.05, 0, 1.08, 0.035, [1.35, 0, 0], [1.1, 1.15, 1]), ...[-1, 1].map((k) => hose(PAPER, [[k * 0.045, 1.05, -0.105], [k * 0.055, 0.98, -0.15], [k * 0.05, 0.9, -0.16]], 0.008, 6)), cut(SUIT, [[-0.12, -0.07], [0.12, -0.07], [0.075, 0.06], [-0.075, 0.06]], 0.03, [0, 0.73, -0.163], { bevel: 0.01, worn: 0.3 }),
      ...[-1, 1].flatMap((k) => [can(0x28303c, 0.075, 0.056, 0.36, k * 0.088, 0.45, 0), can(PINK, 0.057, 0.057, 0.05, k * 0.088, 0.245, 0), can(PAPER, 0.058, 0.058, 0.05, k * 0.088, 0.195, 0), can(PINK, 0.058, 0.06, 0.05, k * 0.088, 0.145, 0), // odd socks would be a rumour
        ball(RED, k * 0.092, 0.085, -0.045, 0.068, 0.058, 0.125), ball(PAPER, k * 0.092, 0.07, -0.145, 0.055, 0.04, 0.05), slab(PAPER, 0.14, 0.035, 0.27, k * 0.092, 0.018, -0.045, undefined, 0.012, 0), ...[0, 1, 2].map((i) => slab(PAPER, 0.07, 0.01, 0.012, k * 0.092, 0.137 - i * 0.012, -0.05 - i * 0.03, undefined, 0.003, 0))]), // running shoes, laced for it
      // A lanyard with everything on it, and a satchel full of hall passes.
      hose(GOLD, [[-0.09, 1.09, -0.05], [-0.06, 0.95, -0.16], [0, 0.86, -0.178], [0.06, 0.95, -0.16], [0.09, 1.09, -0.05]], 0.009, 18), slab(PAPER, 0.095, 0.12, 0.01, 0, 0.81, -0.186, undefined, 0.003, 0), slab(PINK, 0.095, 0.032, 0.006, 0, 0.85, -0.193, undefined, 0.001, 0), slab(RUBBER, 0.035, 0.04, 0.006, -0.02, 0.805, -0.193, undefined, 0.001, 0), ...[0, 1].map((i) => slab(RUBBER, 0.06, 0.008, 0.006, 0.0, 0.776 - i * 0.014, -0.193, undefined, 0.001, 0)),
      hose(0x8a5a2c, [[-0.13, 1.06, -0.04], [0.0, 0.94, -0.185], [0.15, 0.78, -0.15], [0.225, 0.66, 0.0]], 0.014), hose(0x8a5a2c, [[-0.13, 1.06, -0.04], [-0.05, 1.0, 0.14], [0.12, 0.8, 0.17], [0.225, 0.66, 0.0]], 0.014), slab(0x8a5a2c, 0.08, 0.2, 0.25, 0.25, 0.58, 0.0, [0, 0, 0.06], 0.02), slab(0x6a4420, 0.02, 0.11, 0.25, 0.295, 0.63, 0.0, [0, 0, 0.06], 0.008),
      ...[0, 1, 2, 3].map((i) => slab([0xe0b428, PAPER, 0xe0b428, PINK][i], 0.012, 0.13, 0.075, 0.232 + i * 0.012, 0.7, -0.075 + i * 0.048, [0.12 * (i - 1.5), 0, 0.05], 0.002, 0)), ball(PINK, 0.302, 0.56, -0.08, 0.008, 0.022, 0.022), ball(GOLD, 0.302, 0.53, 0.05, 0.008, 0.02, 0.02),
      ring(RUBBER, 0.135, 0.014, 0, 1.13, 0.01, [1.25, 0, 0]), ...[-1, 1].map((k) => can(PINK, 0.05, 0.05, 0.035, k * 0.13, 1.1, -0.06, [PI / 2, 0, k * 0.5])), // headphones, round her neck out of respect
    ],
    helm: () => [ball(HAIR, 0, 0.17, 0.09, 0.27, 0.17, 0.25), ball(HAIR, -0.1, 0.235, -0.12, 0.18, 0.07, 0.15, [0.35, 0, 0.25]), ball(HAIR, 0.13, 0.215, -0.11, 0.13, 0.065, 0.14, [0.35, 0, -0.35]), ...[-1, 1].map((k) => hose(HAIR, [[k * 0.25, 0.2, -0.1], [k * 0.325, 0.06, -0.12], [k * 0.3, -0.1, -0.13]], 0.026, 8)), // a fringe that goes its own way
      ...[-1, 1].map((k) => hose(WOOD, [[k * 0.2, 0.4, 0.05], [-k * 0.1, 0.27, 0.2]], 0.009, 4)), ...[0, 1, 2, 3, 4].map((i) => slab(GOLD, 0.022, 0.07, 0.014, 0.21 + Math.sin(i * 1.2566) * 0.022, 0.22 + Math.cos(i * 1.2566) * 0.022, -0.2, [0, -0.5, -i * 1.2566], 0.004, 0)), // two pencils, and a gold star she gave herself
      ...[-1, 1].map((k) => ball(PINK, k * 0.19, -0.09, -0.262, 0.03, 0.018, 0.012, [0, -k * 0.5, 0]))],
    // Left: the clipboard, with stickers. Right: the third coffee.
    left: () => [slab(PINK, 0.24, 0.012, 0.33, 0.05, -0.28, -0.1, [0, 0, 0], 0.004), slab(PAPER, 0.205, 0.006, 0.27, 0.05, -0.271, -0.09, undefined, 0.001, 0), slab(GOLD, 0.1, 0.02, 0.03, 0.05, -0.268, -0.25, undefined, 0.004), ...[0, 1, 2, 3, 4].map((i) => slab(RUBBER, 0.13 - (i % 3) * 0.025, 0.002, 0.008, 0.035, -0.267, -0.19 + i * 0.038, undefined, 0.0005, 0)), ...[0, 1, 2].map((i) => ball([GOLD, TEAL, RED][i], 0.125, -0.268, -0.18 + i * 0.05, 0.014, 0.003, 0.014))],
    right: () => [can(PAPER, 0.054, 0.04, 0.17, 0, -0.27, -0.075, [-PI / 2, 0, 0]), can(TEAL, 0.054, 0.048, 0.08, 0, -0.27, -0.08, [-PI / 2, 0, 0]), can(WOOD, 0.058, 0.058, 0.022, 0, -0.27, -0.168, [-PI / 2, 0, 0]), can(PINK, 0.007, 0.007, 0.12, 0.012, -0.265, -0.225, [-PI / 2, 0, -0.2], 6)],
    // Her ponytail has a life of its own: a piece by itself, from the back of her head.
    tail: () => [ring(TEAL, 0.05, 0.024, 0, 0.02, 0.02, [0.9, 0, 0]), ball(HAIR, 0, 0.07, 0.07, 0.075, 0.085, 0.075), ball(HAIR, 0, 0.02, 0.15, 0.095, 0.1, 0.085), ball(HAIR, 0, -0.1, 0.185, 0.085, 0.12, 0.07), ball(HAIR, 0.01, -0.23, 0.175, 0.05, 0.11, 0.045), ball(HAIR, 0.02, -0.33, 0.15, 0.022, 0.06, 0.02)], tailAt: [0, 0.27, 0.24],
  },
  norm: {
    head: 1.92, neck: 1.52, size: 0.74, suit: 0x3f7898, light: 0xffd9a0, arm: [0.38, 0.36, 0.056], shoulder: [0.235, 1.44], rest: ['smile', 'happy'], says: ['chat', 'happy'],
    body: () => [
      turned(SUIT, [[0.001, 0.78], [0.15, 0.79], [0.19, 0.9], [0.165, 1.08], [0.2, 1.32], [0.19, 1.47], [0.1, 1.53], [0.001, 1.54]], [1, 1, 0.8]), ring(RUBBER, 0.172, 0.018, 0, 1.03, 0, undefined, [1, 0.8, 1]),
      ...[0, 1, 2, 3, 4].map((i) => ring(i % 2 ? DULL : RUBBER, 0.066 - i * 0.002, 0.021, 0, 1.55 + i * 0.036, -i * i * 0.0025)), // a neck like a drain
      ...[-1, 1].flatMap((s) => [can(SUIT, 0.092, 0.074, 0.38, s * 0.095, 0.63, 0), ball(SUIT, s * 0.095, 0.43, -0.008, 0.076), slab(DULL, 0.1, 0.09, 0.03, s * 0.095, 0.43, -0.072, undefined, 0.01), can(SUIT, 0.072, 0.084, 0.34, s * 0.095, 0.25, 0), can(0x3a5a48, 0.094, 0.088, 0.2, s * 0.095, 0.15, 0), ball(0x3a5a48, s * 0.1, 0.055, -0.07, 0.088, 0.055, 0.17), slab(RUBBER, 0.17, 0.03, 0.3, s * 0.1, 0.016, -0.06, undefined, 0.01)]), // rubber boots, two sizes up
      slab(PAPER, 0.11, 0.045, 0.012, 0.085, 1.33, -0.158, [0.08, 0, 0], 0.003, 0), slab(RED, 0.07, 0.012, 0.004, 0.085, 1.33, -0.167, [0.08, 0, 0], 0.001, 0), hose(0xb8a878, [[-0.15, 1.05, -0.13], [-0.2, 0.93, -0.17], [-0.17, 0.78, -0.16], [-0.22, 0.68, -0.13]], 0.026, 14), // NORM, in red thread. A cloth
      ball(0xe0c060, -0.12, 1.36, -0.15, 0.03, 0.03, 0.012), // a badge: 40 years
      ...[-1, 1].map((k) => cut(RED, [[0, -0.018], [k * 0.095, -0.05], [k * 0.095, 0.05], [0, 0.018]], 0.03, [0, 1.485, -0.13], { bevel: 0.01, worn: 0.1 })), ball(0xc8921c, 0, 1.485, -0.142, 0.024, 0.026, 0.018), ...[-1, 1].flatMap((k) => [0.02, -0.02].map((y) => ball(PAPER, k * 0.062, 1.485 + y, -0.147, 0.009, 0.009, 0.004))), // his Sunday bow tie. It is always Sunday somewhere
      hose(0x4a7a3c, [[0.12, 1.34, -0.165], [0.125, 1.4, -0.175], [0.12, 1.45, -0.18]], 0.006, 5), ...[0, 1, 2, 3, 4].map((i) => ball(PAPER, 0.12 + Math.sin(i * 1.2566) * 0.026, 1.462 + Math.cos(i * 1.2566) * 0.026, -0.186, 0.017, 0.017, 0.008)), ball(GOLD, 0.12, 1.462, -0.193, 0.014, 0.014, 0.009), // a daisy for his pocket
      ...[-1, 1].map((k) => hose(0x8a5a2c, [[k * 0.12, 1.5, -0.08], [k * 0.13, 1.25, -0.165], [k * 0.115, 1.05, -0.145]], 0.016, 10)),
    ],
    helm: () => [ball(0x3a7ca4, 0.015, 0.2, 0.06, 0.315, 0.17, 0.3, [-0.1, 0, -0.08]), ring(0x24465c, 0.3, 0.022, 0.0, 0.2, 0.03, [PI / 2 - 0.12, -0.06, 0], [1, 0.98, 1.6]), can(0x24465c, 0.21, 0.21, 0.022, 0.0, 0.215, -0.24, [0.2, 0, -0.06], 22), ball(GOLD, 0.01, 0.285, -0.225, 0.034, 0.034, 0.014), ...[-1, 1].map((k) => ball(PAPER, k * 0.31, -0.02, 0.06, 0.045, 0.085, 0.085)), // the cap pushed back, white tufts at the sides
      ...[-1, 1].flatMap((k) => [ball(PAPER, k * 0.06, -0.145, -0.29, 0.075, 0.036, 0.034, [0, 0, k * 0.2]), hose(PAPER, [[k * 0.1, -0.14, -0.285], [k * 0.17, -0.125, -0.27], [k * 0.21, -0.065, -0.245], [k * 0.185, -0.03, -0.25]], 0.019, 10), ball(PINK, k * 0.2, -0.06, -0.262, 0.032, 0.02, 0.012, [0, -k * 0.5, 0])])], // a moustache with its ends up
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
    const tail = w.tail ? make(w.tail()) : null; if (tail) { tail.position.set(...w.tailAt); head.add(tail); }
    const prop = id === 'norm' ? make(mop()) : null; if (prop) { root.add(prop); const pail = make(bucket()); pail.position.set(-0.48, 0, 0.1); root.add(pail); }
    return { id, w, yaw, root, body, head, face, arms, prop, tail, turn: 0, nod: 0, near: 0, talk: 0, time: id === 'norm' ? 4 : 0, since: 9 };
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
        p.face.update(dt, { idle: 0 }, mine ? mood || (loud ? w.says[beat] : w.rest[0]) : sees ? (p.since < 2.4 || pleased ? 'happy' : 'smile') : w.rest[t % 14 > 9 ? 1 : 0]);
        const hello = sees && p.since < 2.2 ? Math.min(1, p.since * 5, (2.2 - p.since) * 4) : 0; // glad to see you
        if (id === 'hatch') { // up on her toes, a look at the list, a sip, a little dance to nobody's music; when you come near, a hop and a wave
          const k = t % 12, sips = !sees && k > 5 && k < 7.4 ? Math.min(1, k - 5, 7.4 - k) * 1.0 : 0, dance = !sees && k > 8 ? Math.min(1, k - 8, 12 - k) : 0, reads = !sees && k < 5 ? 0.3 : 0, hop = Math.abs(Math.sin(t * (hello ? 8.5 : dance ? 6.2 : 3.1))) * (0.012 + hello * 0.075 + dance * 0.035 + p.talk * 0.016), sway = Math.sin(t * (dance ? 3.1 : 1.55));
          p.turn = ease(p.turn, sees ? Math.max(-1.3, Math.min(1.3, to)) : dance * sway * 0.5, 9, dt); p.nod = ease(p.nod, sees ? 0.14 * (far < 2 ? 1 : 0.4) : sips ? 0.3 : -reads, 9, dt);
          root.position.y = hop; root.rotation.y = p.yaw + p.turn * 0.5; body.rotation.set(p.talk * -0.05, p.turn * 0.1, sway * (0.02 + dance * 0.07)); body.scale.set(1, 1 - (0.05 - hop) * 0.12, 1);
          head.position.set(sway * dance * -0.05, w.head + breath * 0.005 + chat * 0.014 - (0.03 - hop) * 0.15, p.talk * -0.05); head.rotation.set(p.nod + chat * 0.07, p.turn * 0.45, sway * (0.03 + dance * 0.12) + p.talk * 0.12 * Math.sin(t * 2.6), 'YXZ');
          const pull = (-hop * 9 - p.tail.rotation.x) * 60 - (p.lift || 0) * 7; p.lift = (p.lift || 0) + pull * dt; p.tail.rotation.x += p.lift * dt; p.tail.rotation.z = -sway * (0.1 + dance * 0.35);
          left.up.rotation.set(0.5 + hello * 2.2 + dance * 0.35, -0.4 * (1 - hello), -0.1 - hello * (0.35 + 0.3 * Math.sin(t * 15)) - dance * 0.3); left.low.rotation.set(1.05 - hello * 0.75, 0, 0.3 * (1 - hello));
          right.up.rotation.set(0.45 + sips * 0.75 + p.talk * (0.35 + 0.25 * Math.sin(t * 6)) + dance * 0.4, 0.1 - p.talk * 0.4 + sips * 0.35, 0.22 + p.talk * 0.15 + dance * 0.2); right.low.rotation.set(1.3 + sips * 0.75 + p.talk * 0.2 * Math.sin(t * 7 + 1), 0, -0.3 * (1 - p.talk) - sips * 0.35);
        } else { // sweeps in time to a tune he hums, leans on the mop to admire it, then a waltz with it round the bucket
          const k = t % 34, works = !sees && k < 15 ? Math.min(1, k, 15 - k) : 0, waltz = !sees && k > 20 ? Math.min(1, k - 20, 34 - k) : 0, push = Math.sin(t * 2.9) * works, sway = Math.sin(t * 2.1) * waltz, lilt = Math.abs(Math.sin(t * 2.1)) * waltz * 0.03 + Math.abs(Math.sin(t * 7)) * hello * 0.02;
          p.turn = ease(p.turn, sees ? Math.max(-1.1, Math.min(1.1, to)) : Math.sin(t * 0.5) * 0.3 + sway * 0.25, 5, dt); p.nod = ease(p.nod, sees ? 0.1 : -0.12 - works * 0.14 + waltz * 0.2, 4, dt);
          const stoop = 0.035 + works * 0.12; root.position.y = lilt; root.rotation.y = p.yaw + sway * 0.45; body.rotation.set(-stoop * 0.35, p.turn * 0.2, sway * 0.035); body.scale.set(1, 1 + breath * 0.004, 1);
          head.position.set(p.turn * -0.03 - sway * 0.05, w.head + 0.01 + chat * 0.014, -stoop * 0.9 - 0.02); head.rotation.set(p.nod + chat * 0.06 + breath * 0.012, p.turn, Math.sin(t * 0.9) * 0.04 + sway * 0.14 + p.talk * 0.09 * Math.sin(t * 1.9), 'YXZ');
          const mx = 0.13 + push * 0.13, mz = -0.44 - Math.abs(push) * 0.05; p.prop.position.set(mx + 0.1, 0, mz); p.prop.rotation.set(-0.1 + 0.12 * works, 0, 0.12 - push * 0.12 + sway * 0.1);
          right.up.rotation.set(0.62 + works * 0.08, 0.05 - push * 0.2, 0.06); right.low.rotation.set(1.05, 0, -0.1 + push * 0.1);
          left.up.rotation.set(0.72 + hello * 1.95 - p.talk * (0.1 + 0.2 * Math.sin(t * 2.9)), (-0.36 + p.talk * 0.45 - push * 0.2) * (1 - hello), -0.06 - p.talk * 0.2 - hello * (0.3 + 0.24 * Math.sin(t * 9))); left.low.rotation.set(0.78 * (1 - hello * 0.6) + p.talk * (0.5 + 0.25 * Math.sin(t * 3.7)), 0, 0.42 * (1 - p.talk) * (1 - hello));
          for (const m of [right.up, left.up]) m.position.z = -stoop * 0.5;
        }
      }
    },
  };
}
