// Podge, the company's worker: a pear-shaped, ham-pink man with a big nose, jug ears and one
// heavy eyebrow, zipped into a hazmat suit that was not cut for him. Our own character.
// What he wears on his head and face, his hair and suit colour are chosen in the locker room.
// All the wobble is springs driven by how he moves. Looks only; it never touches the game.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PLAYER } from '../../../shared/constants/game.js';
import { COLORS } from '../../../shared/net/protocol.js';
import { rounded, smooth } from './parts.js';
import { getTextures } from './textures.js';

const SUIT = 0xffffff; // takes the player's colour
const SKIN = 0xd98d7e, BLUSH = 0xc4685c, GLOVE = 0x4f8f5c, BOOT = 0x3d5a46, RUBBER = 0x1b1a1c, STEEL = 0x98a2a6, DULL = 0x5f676a, TAPE = 0xcfcab4, MOUTH = 0x5e2226, LAMP = 0xd0772c, HAIR = 0x5a3a22;
const HIP = 0.24, SHOULDER = 0.8, EYES = 1.19;
const ease = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));

// ---- The body ----

// Radius at each height. Everything he wears is hung on this curve, so it always fits.
const outline = new THREE.SplineCurve([[0.001, 0.17], [0.22, 0.18], [0.41, 0.25], [0.515, 0.39], [0.505, 0.54], [0.43, 0.7], [0.335, 0.83], [0.27, 0.93], [0.275, 1.0], [0.305, 1.09], [0.31, 1.18], [0.285, 1.28], [0.22, 1.37], [0.12, 1.425], [0.001, 1.442]].map(([x, y]) => new THREE.Vector2(x, y)));
const LINE = outline.getPoints(160);
function radius(y) {
  if (y <= LINE[0].y) return 0;
  for (let i = 1; i < LINE.length; i++) if (LINE[i].y >= y) { const a = LINE[i - 1], b = LINE[i]; return a.x + ((b.x - a.x) * (y - a.y)) / Math.max(1e-6, b.y - a.y); }
  return 0;
}
// A point on him. around: 0 is dead ahead (-Z), + to his right (+X). off: metres out from the skin.
function on(around, y, off = 0) {
  const e = 0.01, slope = (radius(y + e) - radius(y - e)) / (2 * e), k = 1 / Math.hypot(1, slope), r = radius(y);
  const out = new THREE.Vector3(Math.sin(around) * k, -slope * k, -Math.cos(around) * k);
  return { p: new THREE.Vector3(Math.sin(around) * r, y, -Math.cos(around) * r).addScaledVector(out, off), out };
}
// A sheet lying on him: around and height both run between functions or numbers.
function wrap(color, a0, a1, y0, y1, off, na = 48, ny = 20, puff = 0) {
  const pos = [], nor = [], index = [], v = (f, x) => (typeof f === 'function' ? f(x) : f);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= na; i++) {
    const a = a0 + ((a1 - a0) * i) / na, y = v(y0, a) + ((v(y1, a) - v(y0, a)) * j) / ny;
    const s = on(a, y, off + puff * Math.sin((i / na) * Math.PI) * Math.sin((j / ny) * Math.PI));
    pos.push(...s.p); nor.push(...s.out);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < na; i++) { const c = j * (na + 1) + i; index.push(c, c + na + 1, c + 1, c + 1, c + na + 1, c + na + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(index);
  return smooth(g, color);
}
class Path extends THREE.Curve { constructor(f) { super(); this.f = f; } getPoint(t, to = new THREE.Vector3()) { return to.copy(this.f(t)); } }
const rope = (color, f, r, n = 40, closed = false, sides = 8) => smooth(new THREE.TubeGeometry(new Path(f), n, r, sides, closed), color);
const ball = (color, pos, scale, rot) => smooth(new THREE.SphereGeometry(1, 24, 18), color, pos, rot, scale);
const can = (color, a, b, h, pos, rot, n = 24) => smooth(new THREE.CylinderGeometry(a, b, h, n), color, pos, rot);
const ring = (color, r, t, pos, rot, n = 40) => smooth(new THREE.TorusGeometry(r, t, 14, n), color, pos, rot);

// Where the suit stops: a collar round what neck he has.
const neck = (a) => 0.925 - 0.02 * Math.cos(a);

function bodyParts() {
  const at = (a, y, off) => on(a, y, off).p.toArray();
  const parts = [
    wrap(SKIN, -Math.PI, Math.PI, 0.86, 1.4415, 0, 72, 48),
    // The suit: loose, a little proud of the skin, with a rolled rubber collar.
    wrap(SUIT, -Math.PI, Math.PI, 0.1705, neck, 0.018, 72, 36),
    rope(RUBBER, (t) => on(t * Math.PI * 2, neck(t * Math.PI * 2), 0.014).p, 0.03, 72, true, 10),
    rope(SUIT, (t) => on(t * Math.PI * 2, neck(t * Math.PI * 2) - 0.04, 0.016).p, 0.017, 72, true, 10),
    // Creases where it bunches over the hips.
    ...[[-0.9, 0.3], [0.95, 0.27], [2.4, 0.3], [-2.4, 0.27]].map(([a, y]) => rope(SUIT, (t) => on(a + (t - 0.5) * 0.9, y + Math.sin(t * Math.PI) * 0.035, 0.013).p, 0.014, 18)),
    // Zip, storm flap, pull.
    wrap(DULL, -0.022, 0.022, 0.2, (a) => neck(a) - 0.05, 0.026, 3, 24), wrap(SUIT, 0.03, 0.115, 0.2, (a) => neck(a) - 0.05, 0.028, 4, 24, 0.008),
    ball(STEEL, at(0, 0.8, 0.036), [0.014, 0.024, 0.01]),
    // Belt, losing the fight, with a buckle and a pouch.
    wrap(RUBBER, -Math.PI, Math.PI, 0.355, 0.41, 0.03, 72, 3), rope(RUBBER, (t) => on(t * Math.PI * 2, 0.41, 0.026).p, 0.006, 60, true, 6), rope(RUBBER, (t) => on(t * Math.PI * 2, 0.355, 0.026).p, 0.006, 60, true, 6),
    // Chest patch: the company's P on a yellow lozenge, half peeled.
    wrap(0xe8d23a, -0.52, -0.3, 0.475, 0.56, 0.03, 8, 6), wrap(RUBBER, -0.47, -0.44, 0.487, 0.548, 0.033, 2, 4), wrap(RUBBER, -0.44, -0.37, 0.538, 0.548, 0.033, 4, 1), wrap(RUBBER, -0.44, -0.37, 0.514, 0.524, 0.033, 4, 1), wrap(RUBBER, -0.39, -0.37, 0.514, 0.548, 0.033, 2, 2),
    // Mended with tape.
    wrap(TAPE, 0.5, 0.86, (a) => 0.44 + (a - 0.5) * 0.22, (a) => 0.475 + (a - 0.5) * 0.22, 0.03, 10, 2), wrap(TAPE, 0.5, 0.86, (a) => 0.52 - (a - 0.5) * 0.22, (a) => 0.555 - (a - 0.5) * 0.22, 0.032, 10, 2),
    // The face: nose first, then everything else round it. Jowls, a doubtful mouth, one tooth.
    ball(BLUSH, [0, 1.115, -0.375], [0.078, 0.092, 0.1]), ball(BLUSH, [0.055, 1.085, -0.335], [0.042, 0.04, 0.05]), ball(BLUSH, [-0.055, 1.085, -0.335], [0.042, 0.04, 0.05]),
    ball(SKIN, [0.15, 1.02, -0.2], [0.1, 0.075, 0.09]), ball(SKIN, [-0.15, 1.02, -0.2], [0.1, 0.075, 0.09]),
    rope(MOUTH, (t) => on((t - 0.5) * 0.66, 1.0 + Math.sin(t * 9) * 0.006 - Math.abs(t - 0.45) * 0.03, 0.004).p, 0.009, 28), smooth(rounded(0.026, 0.032, 0.012, 0.005), 0xe8dcb8, at(0.12, 0.988, 0.008), [0, -0.12, 0]),
    // Jug ears.
    ...[-1, 1].flatMap((s) => [ball(SKIN, [s * 0.335, 1.16, 0.02], [0.035, 0.088, 0.066], [0, s * -0.5, s * -0.25]), ball(BLUSH, [s * 0.352, 1.16, 0.002], [0.018, 0.054, 0.04], [0, s * -0.5, s * -0.25])]),
    // One eyebrow, doing the work of two.
    rope(HAIR, (t) => on((t - 0.5) * 1.0, 1.262 + Math.sin(t * Math.PI * 2) * 0.012 - (t - 0.5) ** 2 * 0.08, 0.012).p, 0.021, 32),
    // Air: two bottles on a frame, valves, a hose over the shoulder.
    ...[-0.115, 0.115].flatMap((x) => [
      smooth(new THREE.CapsuleGeometry(0.092, 0.3, 10, 24), STEEL, [x, 0.6, 0.545]), can(LAMP, 0.0945, 0.0945, 0.05, [x, 0.66, 0.545]), can(DULL, 0.03, 0.036, 0.07, [x, 0.875, 0.545]), ring(RUBBER, 0.032, 0.009, [x, 0.905, 0.545], [Math.PI / 2, 0, 0], 16),
    ]),
    smooth(rounded(0.36, 0.045, 0.1, 0.015), RUBBER, [0, 0.5, 0.52]), smooth(rounded(0.36, 0.045, 0.1, 0.015), RUBBER, [0, 0.72, 0.53]),
    rope(RUBBER, (t) => new THREE.CatmullRomCurve3([[0.115, 0.9, 0.545], [0.27, 0.92, 0.42], [0.41, 0.82, 0.22], [0.5, 0.66, 0.02], [0.46, 0.52, -0.3], [0.3, 0.48, -0.45]].map((p) => new THREE.Vector3(...p))).getPoint(t), 0.019, 60, false, 10),
    can(STEEL, 0.034, 0.034, 0.05, [0.3, 0.48, -0.46], [Math.PI / 2, 0, 0.5]),
  ];
  const buckle = on(0, 0.382, 0.036), pouch = on(0.85, 0.36, 0.05);
  parts.push(smooth(rounded(0.1, 0.075, 0.024, 0.012), STEEL, buckle.p.toArray()), smooth(rounded(0.15, 0.13, 0.07, 0.025), 0x4a4338, pouch.p.toArray(), [0, -0.85, 0]), smooth(rounded(0.156, 0.05, 0.08, 0.02), 0x5a5142, [pouch.p.x, pouch.p.y + 0.045, pouch.p.z], [0, -0.85, 0]));
  return mergeGeometries(parts);
}

// What he can wear on his face. The eyes themselves never change: small, and too close together.
const FACE_EYES = [-0.088, 0.088].map((x) => ({ x, z: -0.262, r: 0.056, tilt: -x * 1.6 }));
const FACES = [
  () => null,
  () => mergeGeometries([ // respirator: a snout with two filters
    ball(RUBBER, [0, 1.06, -0.34], [0.135, 0.115, 0.12]), can(STEEL, 0.045, 0.055, 0.05, [0, 1.05, -0.465], [-Math.PI / 2, 0, 0]),
    ...[-1, 1].flatMap((s) => [can(TAPE, 0.066, 0.066, 0.06, [s * 0.14, 1.02, -0.4], [-1.35, 0, -s * 0.7]), can(LAMP, 0.05, 0.05, 0.066, [s * 0.14, 1.02, -0.4], [-1.35, 0, -s * 0.7])]),
    wrap(RUBBER, 0.35, Math.PI * 2 - 0.35, 1.045, 1.085, 0.014, 60, 3),
  ]),
  () => mergeGeometries([-1, 1].map((s) => rope(HAIR, (t) => new THREE.Vector3(s * (0.012 + t * 0.21), 1.035 - t * 0.075 + Math.max(0, t - 0.6) * 0.28, -0.355 + t * t * 0.13), 0.026, 24))), // moustache
];

const strand = (a, tilt, len, r, bend) => {
  const s = on(a, 1.44 - tilt * 0.12, -0.01).p, dir = new THREE.Vector3(Math.sin(a) * tilt, 1, -Math.cos(a) * tilt).normalize(), side = new THREE.Vector3(Math.sin(a), 0, -Math.cos(a));
  const g = new THREE.TubeGeometry(new Path((t) => s.clone().addScaledVector(dir, t * len).addScaledVector(side, t * t * bend)), 8, r, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { // taper to a point
    const t = Math.floor(i / 7) / 8, mid = s.clone().addScaledVector(dir, t * len).addScaledVector(side, t * t * bend), k = 1 - 0.85 * t;
    p.setXYZ(i, mid.x + (p.getX(i) - mid.x) * k, mid.y + (p.getY(i) - mid.y) * k, mid.z + (p.getZ(i) - mid.z) * k);
  }
  return smooth(g, HAIR);
};
const HAIR_STYLES = [
  // A comb-over: everything he has left, laid flat from one ear to the other.
  () => mergeGeometries(Array.from({ length: 9 }, (_, i) => rope(HAIR, (t) => { const a = -1.15 + t * 2.1, z = (i - 4) * 0.03; return new THREE.Vector3(Math.sin(a) * 0.3, 1.15 + Math.cos(a) * 0.3 - z * z * 1.6, z); }, 0.011, 26))),
  () => null,
  () => mergeGeometries(Array.from({ length: 70 }, (_, i) => strand(i * 2.4, 0.1 + Math.sqrt(i / 70) * 1.5, 0.12 + (i % 5) * 0.014, 0.0085, 0.1))),
  () => mergeGeometries(Array.from({ length: 26 }, (_, i) => { const k = i / 25 - 0.5; return strand(k > 0 ? Math.PI : 0, Math.abs(k) * 1.9, 0.2 - Math.abs(k) * 0.13 + (i % 2) * 0.02, 0.014, 0.01); })),
];

// Headgear. Each returns { solid, glass, bald } geometry; bald = covers the hair.
const cap = (color, y0, off, squash = 1) => smooth(new THREE.LatheGeometry(LINE.filter((p) => p.y >= y0).map((p) => new THREE.Vector2(p.x + off * Math.min(1, p.x * 8), p.y * squash + off + (1 - squash) * y0)), 48), color);
const HATS = [
  () => ({}),
  () => { // the company helmet: a glass bowl on a steel ring
    const bowl = [[0.4, 0.9], [0.5, 0.97], [0.535, 1.09], [0.53, 1.22], [0.47, 1.37], [0.36, 1.49], [0.21, 1.565], [0.001, 1.585]], line = new THREE.SplineCurve(bowl.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(40);
    return {
      glass: new THREE.LatheGeometry(line, 56),
      solid: mergeGeometries([
        smooth(new THREE.TorusGeometry(0.4, 0.036, 14, 64), STEEL, [0, 0.895, 0], [Math.PI / 2, 0, 0]), smooth(new THREE.TorusGeometry(0.385, 0.03, 12, 64), RUBBER, [0, 0.85, 0], [Math.PI / 2, 0, 0]),
        ...Array.from({ length: 10 }, (_, i) => { const a = (i + 0.5) * Math.PI / 5; return ball(DULL, [Math.sin(a) * 0.428, 0.9, Math.cos(a) * 0.428], [0.016, 0.016, 0.016]); }),
        can(STEEL, 0.05, 0.07, 0.05, [0, 1.595, 0]), can(LAMP, 0.026, 0.026, 0.04, [0, 1.635, 0]),
        ...[-1, 1].flatMap((s) => [can(RUBBER, 0.07, 0.08, 0.06, [s * 0.52, 1.0, 0.04], [0, 0, -s * 1.45]), can(TAPE, 0.055, 0.055, 0.02, [s * 0.555, 1.005, 0.04], [0, 0, -s * 1.45])]),
      ]),
    };
  },
  () => ({ bald: true, solid: mergeGeometries([cap(0xe9e2c6, 1.29, 0.035), rope(0xe9e2c6, (t) => on(t * Math.PI * 2, 1.29, 0.036).p, 0.015, 60, true), ball(0xe9e2c6, [0, 1.3, -0.27], [0.21, 0.016, 0.15], [0.12, 0, 0]), rope(0xe9e2c6, (t) => new THREE.Vector3(0, 1.3 + Math.sin(t * Math.PI) * 0.18, -Math.cos(t * Math.PI) * 0.3), 0.024, 30), wrap(0xd8a424, -0.35, 0.35, 1.31, 1.36, 0.045, 14, 3)]) }),
  () => ({ bald: true, solid: mergeGeometries([smooth(rounded(0.66, 0.035, 0.66, 0.015), 0xd45a1c, [0, 1.315, 0]), smooth(new THREE.LatheGeometry([[0.27, 1.32], [0.045, 1.86], [0.03, 1.875], [0.001, 1.877]].map(([x, y]) => new THREE.Vector2(x, y)), 40), 0xd45a1c), smooth(new THREE.LatheGeometry([[0.223, 1.435], [0.166, 1.572]].map(([x, y]) => new THREE.Vector2(x, y)), 40), 0xe6e2d4), smooth(new THREE.LatheGeometry([[0.139, 1.645], [0.105, 1.728]].map(([x, y]) => new THREE.Vector2(x, y)), 40), 0xe6e2d4)]) }),
  () => ({ bald: true, solid: mergeGeometries([smooth(new THREE.LatheGeometry([[0.35, 1.27], [0.365, 1.275], [0.355, 1.3], [0.29, 1.62], [0.275, 1.632], [0.001, 1.632]].map(([x, y]) => new THREE.Vector2(x, y)), 48), 0x8d9a98), ...[1.37, 1.54].map((y) => ring(DULL, 0.345 - (y - 1.37) * 0.2, 0.008, [0, y, 0], [Math.PI / 2, 0, 0], 48)), rope(DULL, (t) => new THREE.Vector3(Math.cos(t * Math.PI) * 0.36, 1.31 - Math.sin(t * Math.PI) * 0.3, 0.12 + Math.sin(t * Math.PI) * 0.36), 0.009, 40)]) }),
  () => ({ bald: true, lamp: [0, 1.36, -0.3], solid: mergeGeometries([cap(0x4c4034, 1.28, 0.028), rope(0x3a3028, (t) => on(t * Math.PI * 2, 1.28, 0.03).p, 0.014, 60, true), wrap(RUBBER, -Math.PI, Math.PI, 1.31, 1.34, 0.036, 60, 2), can(STEEL, 0.06, 0.045, 0.07, [0, 1.36, -0.27], [-Math.PI / 2 + 0.1, 0, 0]), ring(LAMP, 0.057, 0.01, [0, 1.363, -0.303], [0.1, 0, 0], 24)]) }),
];

// ---- Limbs ----

function limbs() {
  const mitt = (s) => [
    can(TAPE, 0.053, 0.05, 0.035, [0, 0.03, 0]), can(GLOVE, 0.062, 0.05, 0.07, [0, -0.015, 0]), ball(GLOVE, [0, -0.085, 0], [0.062, 0.066, 0.052]),
    smooth(new THREE.CapsuleGeometry(0.027, 0.045, 6, 14), GLOVE, [0.036, -0.145, -0.012], [0.25, 0, 0.18]), smooth(new THREE.CapsuleGeometry(0.026, 0.055, 6, 14), GLOVE, [0, -0.158, -0.014], [0.25, 0, 0]), smooth(new THREE.CapsuleGeometry(0.027, 0.045, 6, 14), GLOVE, [-0.036, -0.145, -0.012], [0.25, 0, -0.18]),
    smooth(new THREE.CapsuleGeometry(0.023, 0.035, 6, 14), GLOVE, [-s * 0.03, -0.09, -0.052], [0.8, 0, -s * 0.35]),
  ];
  const upper = () => mergeGeometries([ball(SUIT, [0, 0.0, 0], [0.078, 0.075, 0.078]), can(SUIT, 0.062, 0.05, 0.2, [0, -0.1, 0]), rope(SUIT, (t) => new THREE.Vector3(Math.cos(t * 6.283) * 0.056, -0.09 + Math.sin(t * 6.283) * 0.012, Math.sin(t * 6.283) * 0.056), 0.009, 24, true)]);
  const fore = (s) => mergeGeometries([ball(SUIT, [0, 0, 0], [0.052, 0.052, 0.052]), can(SUIT, 0.048, 0.052, 0.17, [0, -0.085, 0]), ...mitt(s).map((g) => g.translate(0, -0.2, 0)),
    ...(s > 0 ? [can(0x3f6a58, 0.032, 0.032, 0.2, [0, -0.3, -0.09], [-Math.PI / 2, 0, 0]), can(LAMP, 0.066, 0.038, 0.07, [0, -0.3, -0.215], [-Math.PI / 2, 0, 0]), ring(RUBBER, 0.063, 0.01, [0, -0.3, -0.25], [0, 0, 0], 24)] : [])]);
  const leg = mergeGeometries([can(SUIT, 0.13, 0.1, 0.14, [0, -0.01, 0]), rope(SUIT, (t) => new THREE.Vector3(Math.cos(t * 6.283) * 0.1, -0.075, Math.sin(t * 6.283) * 0.1), 0.02, 24, true),
    can(BOOT, 0.094, 0.085, 0.12, [0, -0.125, 0]), rope(TAPE, (t) => new THREE.Vector3(Math.cos(t * 6.283) * 0.094, -0.075, Math.sin(t * 6.283) * 0.094), 0.009, 24, true), ball(BOOT, [0, -0.175, -0.06], [0.088, 0.055, 0.15]), smooth(rounded(0.18, 0.026, 0.3, 0.012), 0x20241e, [0, -0.226, -0.05])]);
  return { armR: upper(), armL: upper(), foreR: fore(1), foreL: fore(-1), leg };
}

// ---- Materials ----

function skinMaterial(preset, textures) {
  const m = preset.rich === false ? new THREE.MeshLambertMaterial({ vertexColors: true, map: textures.fabric })
    : new THREE.MeshStandardMaterial({ vertexColors: true, map: textures.fabric, roughness: 0.5, metalness: 0.05 });
  const suit = new THREE.Color();
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { tStrokes: { value: textures.strokes }, uSuit: { value: suit } });
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tStrokes; uniform vec3 uSuit;')
      // Cloth only where the suit is; skin, steel and rubber stay clean and smooth.
      .replace('#include <color_fragment>', `float isSuit = step(0.99, min(vColor.r, min(vColor.g, vColor.b)));
        vec3 weave = mix(vec3(0.62), diffuseColor.rgb, 0.55) * 1.5;
        float grime = smoothstep(0.1, 0.9, texture2D(tStrokes, vMapUv * 0.09).b);
        diffuseColor.rgb = mix(vColor.rgb * mix(0.86, 1.04, grime), uSuit * weave * mix(0.62, 1.05, grime), isSuit) * 0.36; // dark enough that a torch in the face does not burn him white`)
      .replace('#include <opaque_fragment>', `float lum = dot(outgoingLight, vec3(0.3, 0.6, 0.1));
        vec2 strokes = texture2D(tStrokes, vMapUv * 0.45).rg;
        outgoingLight *= mix(1.0, 0.7 + 0.35 * strokes.r, 1.0 - smoothstep(0.02, 0.3, lum));
        #include <opaque_fragment>`);
    if (preset.rich !== false) shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = isSuit > 0.5 ? 0.82 : (dot(vColor.rgb, vec3(0.333)) < 0.03 ? 0.42 : 0.5);`);
  };
  m.customProgramCacheKey = () => `worker-${preset.rich === false}`;
  m.recolor = (c) => suit.set(c);
  return m;
}

let irisMap = null;
function iris() {
  if (irisMap) return irisMap;
  const c = document.createElement('canvas'), S = 128; c.width = c.height = S;
  const g = c.getContext('2d'), h = S / 2;
  g.fillStyle = '#1c2a18'; g.beginPath(); g.arc(h, h, h, 0, 7); g.fill();
  for (let i = 0; i < 160; i++) { const a = i * 2.399, r0 = 26 + (i % 5) * 2, r1 = 50 + (i * 7) % 11; g.strokeStyle = ['#7f9a62', '#4e6a40', '#a8bc80', '#38502e'][i % 4]; g.lineWidth = 2.4; g.beginPath(); g.moveTo(h + Math.cos(a) * r0, h + Math.sin(a) * r0); g.lineTo(h + Math.cos(a + 0.05) * r1, h + Math.sin(a + 0.05) * r1); g.stroke(); }
  g.fillStyle = '#050304'; g.beginPath(); g.arc(h, h, 32, 0, 7); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(h + 17, h - 19, 8, 0, 7); g.fill();
  irisMap = new THREE.CanvasTexture(c); irisMap.colorSpace = THREE.SRGBColorSpace;
  return irisMap;
}

// A name over the head. Hidden by walls like anything else, so it gives nothing away.
function nameTag(name) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 48;
  const g = canvas.getContext('2d');
  g.font = '600 30px ui-monospace, Menlo, monospace';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(190, 255, 140, 0.9)';
  g.fillText(name, 128, 25, 250);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthWrite: false, opacity: 0.8, color: 0xb0b0b0 }));
  tag.scale.set(0.8, 0.15, 1);
  return tag;
}

// A spring that chases a target and overshoots: that is all jiggle is.
class Spring {
  constructor(stiff, damp, most) { this.v = 0; this.x = 0; this.stiff = stiff; this.damp = damp; this.most = most; }
  step(target, dt) {
    this.v += (this.stiff * (target - this.x) - this.damp * this.v) * dt;
    this.x = Math.max(-this.most, Math.min(this.most, this.x + this.v * dt));
    return this.x;
  }
}

let shared = null;
export function createWorker({ name, outfit }, preset) {
  shared ||= { body: bodyParts(), ...limbs(), faces: [], eye: new THREE.SphereGeometry(1, 32, 24), iris: new THREE.SphereGeometry(1, 28, 12, 0, 6.2832, 0, 0.46), lid: smooth(new THREE.SphereGeometry(1, 32, 16, 0, 6.2832, 0, Math.PI / 2), 0xb9685c), hats: [], hair: [] };
  const textures = getTextures(preset), material = skinMaterial(preset, textures);
  const white = new THREE.MeshStandardMaterial({ color: 0x807e76, roughness: 0.25 }), irisMat = new THREE.MeshStandardMaterial({ color: 0x909090, map: iris(), roughness: 0.15, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x4a6a52, transparent: true, opacity: 0.09, roughness: 0.06, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const glow = new THREE.MeshBasicMaterial({ color: 0xfff0c8 });
  const make = (g, mat = material) => { const m = new THREE.Mesh(g, mat); m.castShadow = mat !== glassMat; m.receiveShadow = true; return m; };

  const root = new THREE.Group(), body = new THREE.Group(), torso = new THREE.Group(); // root: place and heading. body: lean, squash.
  torso.add(make(shared.body));
  const armR = make(shared.armR), armL = make(shared.armL), foreR = make(shared.foreR), foreL = make(shared.foreL), legR = make(shared.leg), legL = make(shared.leg);
  foreR.position.y = foreL.position.y = -0.2;
  armR.add(foreR); armL.add(foreL);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.058, 20).rotateY(Math.PI), glow);
  lens.position.set(0, -0.3, -0.255);
  foreR.add(lens);
  legR.position.set(0.17, HIP, 0); legL.position.set(-0.17, HIP, 0);
  body.add(torso, armR, armL, legR, legL);
  root.add(body);
  const tag = name ? nameTag(name) : null;
  if (tag) root.add(tag);

  // The parts you can change.
  let worn = '', face = [], extras = new THREE.Group();
  torso.add(extras);
  function dress(o) {
    const key = JSON.stringify(o);
    if (key === worn) return;
    worn = key;
    material.recolor(COLORS[o.color]);
    extras.clear(); face = [];
    if (!(o.face in shared.faces)) shared.faces[o.face] = FACES[o.face]();
    if (shared.faces[o.face]) extras.add(make(shared.faces[o.face]));
    for (const e of FACE_EYES) {
      const holder = new THREE.Group(), pupil = new THREE.Group(), lidT = make(shared.lid), lidB = make(shared.lid), white_ = make(shared.eye, white), disc = make(shared.iris, irisMat);
      holder.position.set(e.x, EYES, e.z); holder.rotation.y = e.tilt; holder.scale.setScalar(e.r);
      // The cap of a sphere, turned to face forward: its texture is laid on flat below.
      disc.rotation.x = -Math.PI / 2; disc.scale.setScalar(1.012);
      pupil.add(disc);
      lidT.scale.setScalar(1.035); lidB.scale.setScalar(1.035);
      white_.castShadow = disc.castShadow = false;
      holder.add(white_, pupil, lidT, lidB);
      extras.add(holder);
      face.push({ pupil, lidT, lidB });
    }
    const hat = (shared.hats[o.hat] ||= HATS[o.hat]());
    if (hat.solid) extras.add(make(hat.solid));
    if (hat.glass) { const m = make(hat.glass, glassMat); m.renderOrder = 2; extras.add(m); }
    if (hat.lamp) { const l = new THREE.Mesh(lens.geometry, glow); l.position.set(...hat.lamp); l.position.z -= 0.008; l.rotation.x = 0.1; l.scale.setScalar(0.9); extras.add(l); }
    if (!hat.bald) { if (!(o.hair in shared.hair)) shared.hair[o.hair] = HAIR_STYLES[o.hair](); if (shared.hair[o.hair]) extras.add(make(shared.hair[o.hair])); }
  }
  if (!shared.flat) { // iris picture straight on, not wrapped round the pole
    shared.flat = true;
    const p = shared.iris.attributes.position, uv = shared.iris.attributes.uv, r = Math.sin(0.46);
    for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / r / 2, 0.5 + p.getZ(i) / r / 2 * -1);
  }
  dress(outfit || { color: 0, hat: 1, face: 0, hair: 0 });

  const jig = { up: new Spring(240, 7.5, 0.36), fwd: new Spring(170, 6, 0.36), side: new Spring(170, 6, 0.36), flapR: new Spring(110, 7, 1.8), flapL: new Spring(95, 6, 1.8) };
  let heading = null, stride = 0, crouch = 0, slide = 0, climb = 0, air = 0, walk = 0, down = 0, lift = 0, landings = null, last = null, blink = 2, shut = 0, dart = [0, 0], nextDart = 1, scared = 0;

  return {
    root, material, dress,
    // s: what the server says about him. extra: { lifting, look: [yaw, pitch] towards something scary }
    update(s, dt, { lifting = false, scare = 0 } = {}) {
      dt = Math.min(dt, 0.04);
      if (heading === null) { heading = s.yaw; landings = s.landings; last = s; }
      root.visible = !s.hidden;
      let turn = (s.yaw - heading) % (Math.PI * 2);
      if (turn > Math.PI) turn -= Math.PI * 2; else if (turn < -Math.PI) turn += Math.PI * 2;
      heading += turn * (1 - Math.exp(-9 * dt)); // the belly follows the eyes, late
      const cos = Math.cos(heading), sin = Math.sin(heading);
      const speed = Math.hypot(s.vx, s.vz), ahead = -s.vx * sin - s.vz * cos, across = s.vx * cos - s.vz * sin;
      const push = (v) => Math.max(-60, Math.min(60, dt > 0 ? v / dt : 0));
      const ax = push(s.vx - last.vx), ay = push(s.vy - last.vy), az = push(s.vz - last.vz);
      last = s;

      crouch = ease(crouch, s.crouched && s.mode !== 'slide' ? 1 : 0, 12, dt);
      slide = ease(slide, s.mode === 'slide' ? 1 : 0, 11, dt);
      climb = ease(climb, s.mode === 'climb' ? 1 : 0, 16, dt);
      air = ease(air, !s.grounded && s.mode === 'walk' ? 1 : 0, 10, dt);
      walk = ease(walk, s.grounded && s.mode === 'walk' && !s.down ? Math.min(1, speed / 4) : 0, 10, dt);
      down = ease(down, s.down ? 1 : 0, 9, dt);
      lift = ease(lift, lifting ? 1 : 0, 10, dt);
      scared = ease(scared, scare, 6, dt);
      stride += (1.9 + speed * 0.36) * Math.PI * dt * (speed > 0.3 ? 1 : 0);
      if (s.landings !== landings) { landings = s.landings; jig.up.v -= Math.min(5.5, s.landedSpeed * 0.5); }

      const step = Math.sin(stride), bounce = Math.abs(Math.cos(stride));
      if (dt > 0) {
        jig.up.step(-ay * 0.0014 + (bounce - 0.5) * 0.12 * walk, dt);
        jig.fwd.step((ax * sin + az * cos) * 0.004, dt);
        jig.side.step(-(ax * cos - az * sin) * 0.004 + step * 0.06 * walk, dt);
        jig.flapR.step(air * 1.2 + Math.max(0, -s.vy) * 0.05, dt); jig.flapL.step(air * 1.7 + Math.max(0, -s.vy) * 0.07, dt);
      }
      const squash = Math.max(-0.34, Math.min(0.3, jig.up.x)), wide = 1 / Math.sqrt(1 + squash), tall = 1 - 0.46 * crouch;

      root.position.set(s.x, s.y, s.z);
      root.rotation.y = heading;
      body.scale.set((1 + 0.16 * crouch) * wide, tall * (1 + squash), (1 + 0.16 * crouch) * wide);
      // Waddles: the whole pill rocks from foot to foot. Sliding, he goes over on his back.
      body.position.set(-step * 0.03 * walk, bounce * 0.075 * walk + slide * 0.2 + down * 0.42, slide * 0.35);
      body.rotation.set(slide * 1.15 + down * 1.5 - (ahead / PLAYER.maxSpeed) * 0.3 * (1 - slide) + s.pitch * 0.24 * (1 - slide) * (1 - down) - climb * 0.3 + jig.fwd.x * 0.5, 0, step * 0.15 * walk - (across / PLAYER.maxSpeed) * 0.3 + jig.side.x * 0.4 + slide * 0.1);
      torso.rotation.set(jig.fwd.x * 0.35, turn * 0.5 + step * 0.09 * walk, jig.side.x * 0.45);

      // Eyes: look where he looks, dart about, blink, and go wide when it matters.
      blink -= dt; nextDart -= dt;
      if (blink < 0) { blink = 1.6 + Math.random() * 3.5; shut = 1; }
      shut = Math.max(0, shut - dt * 7);
      if (nextDart < 0) { nextDart = 0.5 + Math.random() * 2.2; dart = Math.random() < 0.5 ? [0, 0] : [(Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.35]; }
      const closed = Math.max(s.down ? 0.75 : 0, Math.sin(Math.min(1, shut) * Math.PI)), open = 1.02 + scared * 0.4 - s.pitch * 0.12;
      for (const f of face) {
        f.pupil.rotation.set(Math.max(-0.5, Math.min(0.5, s.pitch * 0.6 + dart[1])), Math.max(-0.55, Math.min(0.55, turn * 1.2 + dart[0])), 0, 'YXZ');
        f.pupil.scale.setScalar(1);
        f.lidT.rotation.x = -(Math.PI / 2) * closed + (1 - closed) * open * 0.55;
        f.lidB.rotation.x = Math.PI + (1 - closed) * -0.72 * (1 + scared * 0.3);
      }

      // Right arm: holds the torch at what he looks at. Left arm: along for the ride.
      const hold = s.light || s.zapping ? 1 : 0.25, free = 1 - Math.max(climb, slide * 0.7, lift);
      const sy = SHOULDER + squash * 0.1;
      armR.position.set(0.385, sy, -0.02); armL.position.set(-0.385, sy, -0.02);
      armR.rotation.set((0.55 + s.pitch * 0.5) * hold * free + climb * 2.6 + lift * 2.9 - slide * 0.5 - step * 0.25 * walk, turn * 0.5 * hold, 0.5 + jig.flapR.x * 0.3 * free + slide * 0.7 - lift * 0.45, 'YXZ');
      foreR.rotation.set((0.85 + s.pitch * 0.35) * hold * free + 0.2, 0, -0.1);
      armL.rotation.set(-step * 1.15 * walk * free + climb * 2.8 + lift * 2.9 + slide * 0.4 + (s.zapping ? 1.2 : 0), 0, -0.52 - Math.abs(jig.flapL.x) * free - slide * 1.0 + lift * 0.45);
      foreL.rotation.set(0.35 + walk * 0.6 * free, 0, 0.12);

      const kick = climb * Math.sin(s.climb * 14) * 0.9, wave = down * Math.sin(stride * 0 + performance.now() * 0.006) * 0.4;
      legR.rotation.set(step * 1.05 * walk + slide * 0.35 + air * 0.7 + kick + down * 0.2 + wave, 0, 0.05 + slide * 0.2);
      legL.rotation.set(-step * 1.05 * walk + slide * 0.05 - air * 0.5 - kick + down * 0.2 - wave, 0, -0.05 - slide * 0.3);
      lens.visible = !!s.light;
      tag?.position.set(0, 1.9 * (tall * (1 - slide * 0.35) * (1 - down * 0.4)) + 0.05, 0);
    },
    dispose() { root.removeFromParent(); for (const m of [material, white, irisMat, glassMat, glow]) m.dispose(); lens.geometry.dispose(); tag?.material.map.dispose(); tag?.material.dispose(); },
  };
}
