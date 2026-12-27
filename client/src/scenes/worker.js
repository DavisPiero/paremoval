// The company's worker: nobody has ever seen one out of the suit. A round quilted suit with
// black rubber at the joints, two gold air bottles, and a helmet whose front is a pixel display
// (face.js). To crouch it sucks its whole body up into the helmet and scuttles on its boots.
// Suit colour and hat are chosen at the locker. All the wobble is springs driven by how it
// moves. Looks only; it never touches the game.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PLAYER } from '../../../shared/constants/game.js';
import { SUITS } from '../../../shared/constants/goods.js';
import { HQ } from '../../../shared/levels/hq.js';
import { EMOTES } from '../../../shared/constants/emotes.js';
import { FACES, emotePose } from './emotes.js';
import { createFace } from './face.js';
import { rounded, smooth } from './parts.js';
import { getTextures } from './textures.js';
import { armMaterials, makeArm } from './arms.js';

const SUIT = 0xffffff; // takes the player's colour
const RUBBER = 0x17181b, GLOVE = 0x22252a, STEEL = 0x98a2a6, DULL = 0x565f66, GOLD = 0xc9a227, ORANGE = 0xd0772c, PATCH = 0xe8e2c8;
const HIP = 0.36, SHOULDER = 0.98, NECK = 1.13, HEAD = 1.375; // m
const SKULL = [0.325, 0.285, 0.3]; // the head's half sizes
const BEAT = 60 / 115; // s: the theme's
const ease = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));

// ---- Shapes ----

class Path extends THREE.Curve { constructor(f) { super(); this.f = f; } getPoint(t, to = new THREE.Vector3()) { return to.copy(this.f(t)); } }
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rope = (color, f, r, n = 40, closed = false, sides = 8) => smooth(new THREE.TubeGeometry(new Path(f), n, r, sides, closed), color);
const hose = (color, pts, r, n = 40) => smooth(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), n, r, 10), color);
const ball = (color, pos, scale, rot) => smooth(new THREE.SphereGeometry(1, 32, 24), color, pos, rot, Array.isArray(scale) ? scale : [scale, scale, scale]);
const can = (color, a, b, h, pos, rot, n = 24) => smooth(new THREE.CylinderGeometry(a, b, h, n), color, pos, rot);
const ring = (color, r, t, pos, rot = [Math.PI / 2, 0, 0], scale) => smooth(new THREE.TorusGeometry(r, t, 14, 48), color, pos, rot, scale);
const box = (color, w, h, d, pos, rot, r = 0.02) => smooth(rounded(w, h, d, r), color, pos, rot);
const turned = (color, pts, n = 40) => smooth(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n), color);

// The suit's belly: radius at each height, with soft quilted rolls pressed into it.
const BELLY = new THREE.SplineCurve([[0.001, 0.33], [0.2, 0.345], [0.345, 0.45], [0.415, 0.62], [0.41, 0.76], [0.36, 0.92], [0.285, 1.05], [0.235, 1.13], [0.001, 1.15]].map(([x, y]) => new THREE.Vector2(x, y)));
const rolls = (y) => 1 + 0.012 * Math.sin(y * 62);
const wide = (y) => { const p = BELLY.getPoints(120); for (let i = 1; i < p.length; i++) if (p[i].y >= y) return p[i].x; return 0; };

function torsoParts() {
  const line = BELLY.getPoints(110).map((p) => new THREE.Vector2(p.x * (p.x > 0.05 ? rolls(p.y) : 1), p.y));
  const on = (a, y, off = 0) => V(Math.sin(a) * (wide(y) + off), y, -Math.cos(a) * (wide(y) + off) * 0.9);
  return [
    smooth(new THREE.LatheGeometry(line, 64), SUIT, [0, 0, 0], [0, 0, 0], [1, 1, 0.9]),
    // A plain rubber belt.
    rope(RUBBER, (t) => on(t * Math.PI * 2, 0.61, 0.012), 0.034, 72, true, 12),
    // Pack, two gold bottles with valves, and a hose round to the collar.
    box(0x56616a, 0.46, 0.5, 0.2, [0, 0.83, 0.38], undefined, 0.05), box(0x3e474e, 0.4, 0.06, 0.24, [0, 0.62, 0.39], undefined, 0.02),
    ...[-0.12, 0.12].flatMap((x) => [smooth(new THREE.CapsuleGeometry(0.095, 0.32, 12, 28), GOLD, [x, 0.87, 0.53]), can(RUBBER, 0.098, 0.098, 0.03, [x, 0.95, 0.53]), can(RUBBER, 0.098, 0.098, 0.03, [x, 0.77, 0.53]), can(DULL, 0.028, 0.034, 0.07, [x, 1.15, 0.53]), ring(0xb03a2a, 0.034, 0.01, [x, 1.19, 0.53])]),
    hose(RUBBER, [[0.12, 1.17, 0.53], [0.3, 1.24, 0.42], [0.36, 1.18, 0.18], [0.27, 1.12, 0.02]], 0.022),
    // Collar.
    ring(RUBBER, 0.25, 0.048, [0, NECK, 0], [Math.PI / 2, 0, 0], [1, 0.95, 1]), ring(STEEL, 0.262, 0.014, [0, NECK + 0.045, 0], [Math.PI / 2, 0, 0], [1, 0.95, 1]),
  ];
}

// Built round the middle of the head.
export const visor = () => { // a sheet of glass lying on the front of the head, bulging a little
  const rings = new THREE.RingGeometry(0.0001, 1, 48, 14), p = rings.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i), x = u * 0.264, y = v * 0.154 + 0.005; p.setXYZ(i, x, y, -SKULL[2] * Math.sqrt(Math.max(0.05, 1 - (x / SKULL[0]) ** 2 - (y / SKULL[1]) ** 2)) - 0.004 - 0.02 * (1 - u * u - v * v)); }
  rings.computeVertexNormals();
  const uv = rings.attributes.uv; for (let i = 0; i < p.count; i++) uv.setX(i, 1 - uv.getX(i)); // seen from the front, left is left
  return rings;
};
export const helmet = () => mergeGeometries(headParts()); // the head alone, for somebody who is not on the payroll
function headParts() {
  return [
    ball(SUIT, [0, 0, 0], SKULL), rope(SUIT, (t) => { const a = t * Math.PI * 0.66; return V(0, Math.sin(a) * (SKULL[1] + 0.003), -Math.cos(a) * -(SKULL[2] + 0.003)); }, 0.011, 40),
    // Rubber round the visor, drawn a little proud of the glass.
    rope(RUBBER, (t) => { const a = t * Math.PI * 2, x = Math.cos(a) * 0.262, y = Math.sin(a) * 0.152 + 0.005; return V(x, y, -SKULL[2] * Math.sqrt(Math.max(0.05, 1 - (x / SKULL[0]) ** 2 - (y / SKULL[1]) ** 2)) - 0.004); }, 0.021, 64, true, 10),
    ...[-1, 1].flatMap((s) => [can(RUBBER, 0.07, 0.08, 0.05, [s * 0.318, -0.01, 0.04], [0, 0, -s * Math.PI / 2]), can(DULL, 0.045, 0.045, 0.06, [s * 0.325, -0.01, 0.04], [0, 0, -s * Math.PI / 2])]),
  ];
}

// Hats sit on the head: 0 is its middle, SKULL[1] its top.
const band = (color, y, r, t) => ring(color, r, t, [0, y, 0], [Math.PI / 2, 0, 0], [1, 0.93, 1]);
const brim = (color, y, r, h = 0.02) => can(color, r, r, h, [0, y, 0], undefined, 48);
const HAT_PARTS = [
  null, // the antenna, which is a part of its own because it bobs
  () => [turned(0xe6c01c, [[0.335, 0.09], [0.33, 0.17], [0.27, 0.29], [0.15, 0.36], [0.001, 0.38]]), rope(0xe6c01c, (t) => V(0, 0.115 + Math.sin(t * Math.PI) * 0.285, Math.cos(t * Math.PI) * 0.31), 0.026, 36), brim(0xe6c01c, 0.09, 0.355), ball(0xe6c01c, [0, 0.09, -0.27], [0.24, 0.016, 0.17]), box(PATCH, 0.12, 0.07, 0.02, [0, 0.19, -0.305], [-0.35, 0, 0], 0.01)],
  () => [box(0xd45a1c, 0.56, 0.03, 0.56, [0, 0.19, 0], undefined, 0.014), turned(0xd45a1c, [[0.235, 0.2], [0.05, 0.68], [0.03, 0.695], [0.001, 0.695]]), turned(0xeae6da, [[0.197, 0.312], [0.144, 0.446]]), turned(0xeae6da, [[0.118, 0.515], [0.083, 0.605]])],
  () => [turned(0x8d9a98, [[0.35, 0.03], [0.365, 0.035], [0.35, 0.06], [0.28, 0.4], [0.265, 0.412], [0.001, 0.412]]), band(DULL, 0.13, 0.338, 0.008), band(DULL, 0.32, 0.3, 0.008), rope(DULL, (t) => V(Math.cos(t * Math.PI) * 0.355, 0.07 - Math.sin(t * Math.PI) * 0.06, 0.05 + Math.sin(t * Math.PI) * 0.36), 0.009, 40)],
  () => [turned(0x5a4a3a, [[0.332, 0.06], [0.325, 0.16], [0.26, 0.27], [0.14, 0.325], [0.001, 0.34]]), band(RUBBER, 0.11, 0.333, 0.018), can(STEEL, 0.075, 0.055, 0.08, [0, 0.2, -0.31], [-Math.PI / 2 + 0.05, 0, 0]), ring(ORANGE, 0.073, 0.012, [0, 0.202, -0.35], [0.05, 0, 0]), hose(RUBBER, [[0, 0.24, -0.27], [0.02, 0.35, -0.1], [0, 0.33, 0.12], [0, 0.12, 0.31]], 0.011)],
  () => [...[0xd83a3a, 0x3a7ad8, 0xe8c832, 0x3aa85a, 0xd83a3a, 0x3a7ad8, 0xe8c832, 0x3aa85a].map((c, i) => smooth(new THREE.SphereGeometry(1, 10, 12, (i * Math.PI) / 4, Math.PI / 4 + 0.01, 0, 1.25), c, [0, 0.02, 0], [0, 0, 0], [0.345, 0.32, 0.325])), can(STEEL, 0.012, 0.012, 0.1, [0, 0.38, 0])],
  () => [brim(0x1b1a20, 0.2, 0.36, 0.022), rope(0x1b1a20, (t) => V(Math.cos(t * 6.283) * 0.36, 0.2 + Math.abs(Math.cos(t * 6.283)) * 0.025, Math.sin(t * 6.283) * 0.36), 0.014, 60, true), turned(0x232128, [[0.232, 0.2], [0.222, 0.36], [0.24, 0.6], [0.23, 0.612], [0.001, 0.612]]), turned(0x9a2436, [[0.236, 0.215], [0.231, 0.285]])],
  () => [turned(GOLD, [[0.262, 0.17], [0.285, 0.17], [0.29, 0.27], [0.27, 0.27], [0.262, 0.17]]), ...Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return [smooth(new THREE.ConeGeometry(0.07, 0.15, 4), GOLD, [Math.sin(a) * 0.28, 0.335, -Math.cos(a) * 0.28], [0, -a, 0], [1, 1, 0.3]), ball([0xc03048, 0x3a9a5a, 0x3a6ac8][i % 3], [Math.sin(a) * 0.29, 0.225, -Math.cos(a) * 0.29], 0.022), ball(PATCH, [Math.sin(a) * 0.28, 0.415, -Math.cos(a) * 0.28], 0.018)]; }).flat()],
];

function limbs() {
  const mitt = (s) => [can(RUBBER, 0.078, 0.07, 0.05, [0, -0.175, 0]), ball(GLOVE, [0, -0.255, 0], [0.078, 0.08, 0.072]),
    ...[-0.04, 0, 0.04].map((z) => smooth(new THREE.CapsuleGeometry(0.03, 0.04, 6, 14), GLOVE, [-s * 0.012, -0.325, z], [0, 0, s * 0.2])), smooth(new THREE.CapsuleGeometry(0.026, 0.035, 6, 14), GLOVE, [-s * 0.04, -0.27, -0.06], [0.9, 0, 0])];
  const upper = () => mergeGeometries([ball(SUIT, [0, 0, 0], [0.108, 0.1, 0.108]), can(SUIT, 0.098, 0.082, 0.2, [0, -0.1, 0]), ring(SUIT, 0.082, 0.016, [0, -0.13, 0])]);
  const fore = (s) => mergeGeometries([ball(SUIT, [0, 0, 0], 0.084), can(SUIT, 0.082, 0.074, 0.16, [0, -0.085, 0]), ...mitt(s)]);
  const thigh = mergeGeometries([ball(SUIT, [0, 0.02, 0], [0.145, 0.11, 0.14]), can(SUIT, 0.13, 0.112, 0.17, [0, -0.07, 0]), ring(SUIT, 0.113, 0.02, [0, -0.13, 0])]);
  const boot = mergeGeometries([can(RUBBER, 0.118, 0.11, 0.05, [0, -0.17, 0]), can(GLOVE, 0.108, 0.115, 0.08, [0, -0.225, 0]), ball(GLOVE, [0, -0.275, -0.055], [0.122, 0.07, 0.185]), ball(RUBBER, [0, -0.338, -0.052], [0.128, 0.022, 0.195]), can(RUBBER, 0.11, 0.11, 0.03, [0, -0.343, 0.01])]);
  // The right hand once more, shut, with its thumb out.
  const fist = mergeGeometries([ball(SUIT, [0, 0, 0], 0.084), can(SUIT, 0.082, 0.074, 0.16, [0, -0.085, 0]), can(RUBBER, 0.078, 0.07, 0.05, [0, -0.175, 0]), ball(GLOVE, [0, -0.265, 0], [0.084, 0.085, 0.09]),
    ...[-0.045, 0, 0.045].map((z) => smooth(new THREE.CapsuleGeometry(0.03, 0.05, 6, 14), GLOVE, [-0.04, -0.325, z], [0, 0, 1.45])), smooth(new THREE.CapsuleGeometry(0.036, 0.11, 6, 14), GLOVE, [0.01, -0.262, -0.125], [Math.PI / 2 - 0.15, 0, 0])]);
  return { armR: upper(), armL: upper(), foreR: fore(1), foreL: fore(-1), fist, thigh, boot };
}

// ---- Materials ----

// Crouching: every point of the body slides up through the collar and stops there, pinched to
// fit through it, bulging just below like something swallowed. Done on the graphics chip.
const SLURP = NECK - 0.3; // m it travels
const slurping = (shader, suck) => {
  shader.uniforms.uSuck = suck;
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uSuck;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      if (uSuck > 0.001 && !(transformed.y > ${(NECK - 0.055).toFixed(3)} && length(transformed.xz) < 0.33)) { // all but the collar
        float top = ${(NECK - 0.02).toFixed(3)}, y = min(top, transformed.y + uSuck * ${SLURP.toFixed(3)}), under = top - y;
        float reach = length(transformed.xz), most = 0.17 + 1.5 * under, bulge = 1.0 + 0.3 * uSuck * exp(-pow((under - 0.22) / 0.1, 2.0));
        transformed.xz *= min(bulge, mix(bulge, most / max(reach, 0.001), smoothstep(0.0, 0.12, uSuck)));
        if (transformed.y < top) transformed.y = y;
      }`);
};

export function skinMaterial(preset, textures) {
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
        diffuseColor.rgb = mix(vColor.rgb * mix(0.86, 1.04, grime), uSuit * weave * mix(0.62, 1.05, grime), isSuit) * 0.55; // dark enough that a lamp in the face does not burn it white`)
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
// The torso's own copy of that, which can be slurped, with shadows to match.
function bodyMaterials(preset, textures, suck) {
  const m = skinMaterial(preset, textures), paint = m.onBeforeCompile;
  m.onBeforeCompile = (shader) => { paint(shader); slurping(shader, suck); };
  m.customProgramCacheKey = () => `worker-body-${preset.rich === false}`;
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), distance = new THREE.MeshDistanceMaterial();
  for (const d of [depth, distance]) { d.onBeforeCompile = (shader) => slurping(shader, suck); d.customProgramCacheKey = () => 'worker-slurp'; }
  return { m, depth, distance };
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
  shared ||= { torso: mergeGeometries(torsoParts()), head: mergeGeometries(headParts()), ...limbs(), hats: [], stalk: rope(RUBBER, (t) => V(t * t * 0.03, t * 0.26, 0), 0.011, 12), blades: mergeGeometries([box(0xd83a3a, 0.24, 0.012, 0.05, [0.12, 0.44, 0], [0.35, 0, 0], 0.006), box(0xe8c832, 0.24, 0.012, 0.05, [-0.12, 0.44, 0], [-0.35, 0, 0], 0.006), ball(STEEL, [0, 0.44, 0], 0.02)]), bulb: new THREE.SphereGeometry(1, 20, 14), visor: visor() };
  const textures = getTextures(preset), material = skinMaterial(preset, textures), suck = { value: 0 }, body3 = bodyMaterials(preset, textures, suck), face = createFace();
  const pink = new THREE.MeshStandardMaterial({ color: 0xff7f9a, roughness: 0.35, emissive: 0xff4a70, emissiveIntensity: 0.55 });
  const glow = new THREE.MeshBasicMaterial({ color: 0xfff0c8 });
  const make = (g, mat = material) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; };

  const root = new THREE.Group(), body = new THREE.Group(), torso = new THREE.Group(), head = new THREE.Group(); // root: place and heading. body: lean, squash.
  const armR = make(shared.armR), armL = make(shared.armL), foreR = make(shared.foreR), foreL = make(shared.foreL);
  foreR.position.y = foreL.position.y = -0.19;
  armR.add(foreR); armL.add(foreL);
  const gun = new THREE.Group(), mats = armMaterials(preset), armory = {}; let armed = null, arm = null; // its barrel points down the forearm, away from the elbow
  gun.position.set(0, -0.3, -0.02); gun.rotation.x = -Math.PI / 2; gun.scale.setScalar(1.15);
  const take = (kind) => { if (kind === armed) return; armed = kind; if (arm) arm.root.visible = false; arm = kind ? (armory[kind] ||= makeArm(kind, mats)) : null; if (arm) { arm.root.visible = true; gun.add(arm.root); } };
  foreR.add(gun);
  const belly = make(shared.torso, body3.m);
  belly.customDepthMaterial = body3.depth; belly.customDistanceMaterial = body3.distance;
  torso.add(belly, head);
  const display = new THREE.Mesh(shared.visor, face.material);
  head.add(make(shared.head), display);
  const antenna = new THREE.Group(), bulb = make(shared.bulb, pink);
  bulb.scale.setScalar(0.052); bulb.position.set(0.03, 0.295, 0);
  antenna.add(make(shared.stalk), bulb); antenna.position.set(0.1, 0.262, 0);
  head.add(antenna);
  const legs = [1, -1].map((side) => { const g = new THREE.Group(), thigh = make(shared.thigh), boot = make(shared.boot); g.add(thigh, boot); return { g, thigh, boot, side }; });
  body.add(torso, armR, armL, legs[0].g, legs[1].g);
  root.add(body);
  const tag = name ? nameTag(name) : null;
  if (tag) root.add(tag);

  let worn = '', blades = null;
  const extras = new THREE.Group();
  head.add(extras);
  function dress(o) {
    const key = `${o.color}.${o.hat}`;
    if (key === worn) return;
    if (worn) pleased = 1.6;
    worn = key;
    for (const m of [material, body3.m]) m.recolor((SUITS[o.color] || SUITS[0])[1]);
    extras.clear(); blades = null;
    antenna.visible = !HAT_PARTS[o.hat];
    if (!HAT_PARTS[o.hat]) return;
    shared.hats[o.hat] ||= mergeGeometries(HAT_PARTS[o.hat]());
    extras.add(make(shared.hats[o.hat]));
    if (o.hat === 4) { const l = new THREE.Mesh(shared.bulb, glow); l.scale.set(0.058, 0.058, 0.01); l.position.set(0, 0.202, -0.35); extras.add(l); }
    if (o.hat === 5) { blades = make(shared.blades); extras.add(blades); }
  }

  const jig = { up: new Spring(240, 7.5, 0.3), fwd: new Spring(170, 9, 0.36), side: new Spring(170, 9, 0.36), nod: new Spring(120, 8, 0.4), bob: new Spring(190, 4.5, 0.9), sway: new Spring(170, 4, 0.9), flap: new Spring(110, 7, 1.6), gulp: new Spring(260, 11, 0.35) };
  const go = { crouch: 0, slide: 0, climb: 0, vault: 0, air: 0, fall: 0, walk: 0, run: 0, down: 0, hold: 0, carry: 0, push: 0, scare: 0, sit: 0 }; // each pose, 0 to 1
  let heading = null, stride = 0, landings = null, last = null, time = Math.random() * 9, spin = 0, ax = 0, ay = 0, az = 0;
  let flung = false, pleased = 0, dizzy = 0, idle = 0, wasLow = false, straining = 0, flop = 0, fx = 0, fz = -1, headHigh = HEAD;
  dress(outfit || { color: 0, hat: 0 });

  let swung = 9, act = null, acting = 0, since = 0;
  return {
    root, material, dress, face,
    reset() { heading = null; }, // it was not looked after for a while: take the next state as it comes
    get eyeHeight() { return headHigh; }, // m above its feet: where the helmet is now
    tip: new THREE.Vector3(), // where the muzzle of what it holds is, in the world
    swing() { swung = 0; }, // a club comes down
    // s: what the server says. extra: { beam: holding something, scare: something is close, bare: empty-handed, mood: force a face, beat: where the song is, for dancing }
    update(s, dt, { beam = false, scare = 0, bare = false, mood = null, beat = null } = {}) {
      dt = Math.min(dt, 0.04); time += dt;
      if (heading === null) { heading = s.yaw; landings = s.landings; last = s; }
      root.visible = !s.hidden;
      let turn = (s.yaw - heading) % (Math.PI * 2);
      if (turn > Math.PI) turn -= Math.PI * 2; else if (turn < -Math.PI) turn += Math.PI * 2;
      const seated = s.seated || s.ride?.kind === 'seat', chair = seated && HQ.chairs.find((c) => Math.hypot(c.pos[0] - s.x, c.pos[2] - s.z) < 0.5), aside = chair ? Math.atan2(-chair.face[0], -chair.face[1]) - heading : 0;
      heading += (chair ? Math.atan2(Math.sin(aside), Math.cos(aside)) : turn) * (1 - Math.exp(-9 * dt)); // the belly follows the eyes, late. In a chair it stays put
      const cos = Math.cos(heading), sin = Math.sin(heading);
      const speed = Math.hypot(s.vx, s.vz), ahead = -s.vx * sin - s.vz * cos, across = s.vx * cos - s.vz * sin;
      // How it is being thrown about, smoothed: over the network speed arrives in steps.
      const jolt = (v) => Math.max(-60, Math.min(60, dt > 0 ? v / dt : 0));
      ax = ease(ax, jolt(s.vx - last.vx), 22, dt); ay = ease(ay, jolt(s.vy - last.vy), 22, dt); az = ease(az, jolt(s.vz - last.vz), 22, dt);
      const fwd = ax * sin + az * cos, sideways = ax * cos - az * sin;
      last = s;

      const onFoot = s.mode === 'walk' && !s.down, low = s.crouched && s.mode !== 'slide' && !s.down;
      if (low !== wasLow) { // in: a gulp. Out: it pops back and overshoots.
        wasLow = low; straining = 0.32;
        jig.gulp.v += low ? 4.2 : 1.5; if (!low) jig.up.v += 3.4;
      }
      const to = (k, on, rate) => { go[k] = ease(go[k], on, rate, dt); };
      to('crouch', low ? 1 : 0, low ? 8.5 : 13); to('slide', s.mode === 'slide' ? 1 : 0, 12); to('climb', s.mode === 'climb' ? 1 : 0, 16);
      to('vault', s.mode === 'climb' && s.vault ? 1 : 0, 16); to('air', !s.grounded && onFoot ? 1 : 0, 11); to('fall', !s.grounded && onFoot && (s.vy < -3 || s.carried) ? 1 : 0, 6);
      to('walk', s.grounded && onFoot ? Math.min(1, speed / 3) : 0, 11); to('run', s.grounded && onFoot && !low ? Math.max(0, Math.min(1, (speed - 4.4) / 1.8)) : 0, 8);
      to('down', s.down ? 1 : 0, 7); to('hold', s.zapping || s.aimed ? 1 : beam ? 0.85 : 0, 14); to('carry', beam ? 1 : 0, 8); to('push', s.pushing ? 1 : 0, 10); to('scare', scare, 6); to('sit', seated ? 1 : 0, 9);
      const { slide, climb, vault, air, fall, walk, run, down, hold, carry, push } = go;
      const doing = EMOTES[(s.emote || 0) - 1]?.id || null;
      if (doing && doing !== act) { act = doing; since = 0; }
      since += dt; acting = ease(acting, doing ? 1 : 0, doing ? 14 : 11, dt); if (!doing && acting < 0.01) { acting = 0; act = null; }
      const e = act && emotePose(act, since, beat ?? since / BEAT), mixed = (from, to) => from + (to - from) * acting;
      const crouch = e ? Math.max(go.crouch, e.suck * acting) : go.crouch;
      if (doing) mood ||= FACES[doing];
      if (speed > 0.4) { fx = ease(fx, across / speed, 12, dt); fz = ease(fz, ahead / speed, 12, dt); } // which way the feet go
      // Quick little steps, quicker when tucked in. Turning on the spot shuffles.
      const shuffle = speed < 0.4 && s.grounded && !seated ? Math.min(1, Math.abs(turn) * 1.6) : 0;
      stride = (stride + (speed > 0.3 ? 2.1 + speed * (0.46 + crouch * 1.1) : shuffle * 3.4) * Math.PI * dt) % (Math.PI * 200);
      const pace = Math.max(walk, shuffle * 0.35);

      if (s.landings !== landings) {
        landings = s.landings; jig.up.v -= Math.min(6.5, s.landedSpeed * 0.62); jig.nod.v += Math.min(4, s.landedSpeed * 0.3);
        if (s.landedSpeed > 9.5) dizzy = 1.6;
      }
      if (s.down && flop === 0) { flop = 1; jig.up.v -= 3; } else if (!s.down) flop = 0;
      idle = speed > 0.3 || Math.abs(turn) > 0.03 || low || beam || scare || !s.grounded ? 0 : idle + dt;
      pleased = Math.max(0, pleased - dt); dizzy = Math.max(0, dizzy - dt); straining = Math.max(0, straining - dt);
      face.update(dt, { down: s.down, hurt: s.hurt, dizzy: dizzy > 0, sucking: straining > 0, zapping: s.zapping, scared: scare > 0.5, sliding: s.mode === 'slide' || s.carried || flung, climbing: s.mode === 'climb', pushing: s.pushing, holding: beam, weak: s.weak, pleased: pleased > 0, crouched: low, idle }, mood);

      if (s.carried) flung = true; else if (s.grounded) flung = false; // in a beam, then through the air: arms and legs everywhere
      const step = Math.sin(stride), swing = Math.cos(stride), bounce = Math.abs(swing), breath = Math.sin(time * (2.2 + go.scare * 3));
      if (dt > 0) {
        jig.up.step(-ay * 0.0014 + (bounce - 0.5) * (0.1 + 0.06 * run) * walk * (1 - crouch) + breath * 0.012, dt);
        jig.fwd.step(fwd * 0.004, dt); jig.side.step(-sideways * 0.004 + step * 0.06 * walk, dt);
        jig.nod.step(fwd * 0.004 + (bounce - 0.5) * 0.08 * walk, dt);
        jig.bob.step(fwd * 0.012 + (bounce - 0.5) * 0.5 * walk, dt); jig.sway.step(-sideways * 0.012 + step * 0.25 * walk + turn * 0.4, dt);
        jig.flap.step(air * 1.3 + Math.max(0, -s.vy) * 0.05, dt); jig.gulp.step(0, dt);
      }
      const squash = Math.max(-0.3, Math.min(0.26, jig.up.x)), fat = 1 / Math.sqrt(1 + squash * (1 - crouch));

      root.position.set(s.x, s.y, s.z);
      root.rotation.y = heading;
      body.scale.set(fat, 1 + squash * (1 - crouch * 0.6), fat);
      // Waddles: the whole suit rocks from foot to foot. Sliding, it goes over on its back.
      const lying = Math.min(1, down * 1.15), lean = (ahead / PLAYER.maxSpeed) * (0.2 + 0.16 * run) * (1 - slide) * (1 - crouch * 0.6);
      body.position.set(-step * 0.035 * pace * fz, bounce * (0.05 + 0.05 * run) * walk * (1 - crouch * 0.7) + slide * 0.24 + lying * 0.5 + Math.abs(Math.sin(lying * Math.PI)) * 0.12, slide * 0.1 - lying * 0.7);
      body.rotation.set(
        slide * 1.12 + lying * 1.5 - lean - push * 0.2 - climb * (0.25 + 0.5 * Math.sin(Math.min(1, s.climb) * Math.PI)) * (1 - vault * 0.4) + carry * 0.1 * (1 - crouch) + jig.fwd.x * 0.5,
        slide * 0.12 * Math.sin(time * 7),
        step * (0.11 + 0.04 * run) * pace * (1 - crouch * 0.4) - (across / PLAYER.maxSpeed) * 0.26 + jig.side.x * 0.4 + slide * 0.12 + vault * 0.35 + lying * 0.12);

      if (e) { // the emote's own version of all that, blended in
        const way = Math.atan2(Math.sin(e.yaw), Math.cos(e.yaw));
        body.position.set(mixed(body.position.x, e.x), mixed(body.position.y, e.y), mixed(body.position.z, 0));
        body.rotation.set(mixed(body.rotation.x, jig.fwd.x * 0.5 - e.lean), acting > 0.98 ? e.yaw : mixed(body.rotation.y, way), mixed(body.rotation.z, e.roll));
      }

      const { sit } = go; if (sit > 0.01) { body.position.y += sit * 0.41; body.position.z += sit * 0.06; body.rotation.x += sit * (0.1 + breath * 0.012); } // in a chair: up on the seat, leaning back

      // The slurp. A hard landing pushes it in a little too.
      suck.value = Math.min(1, crouch + Math.max(0, -squash - 0.06) * 1.1 + climb * 0.12);
      const drop = 0.955 * suck.value;
      torso.position.set(0, -drop + crouch * bounce * 0.025 * walk, 0);
      torso.rotation.set(jig.fwd.x * 0.3 * (1 - crouch), step * 0.12 * pace * fz * (1 - crouch * 0.5), jig.side.x * 0.4);
      const puff = 1 + Math.max(-0.12, jig.gulp.x);
      head.position.set(0, HEAD + breath * 0.006 - Math.abs(jig.nod.x) * 0.03, 0);
      head.scale.set(puff, 1 / Math.sqrt(puff), puff);
      const glance = idle > 3 && idle < 25 ? Math.sin(time * 0.55) * Math.max(0, Math.sin(time * 0.21)) * 0.6 : 0, doze = idle > 25 ? 0.32 + breath * 0.05 : 0;
      head.rotation.set(s.pitch * (0.55 - crouch * 0.25) * (1 - down) + jig.nod.x * 0.5 - slide * 0.75 - doze + lean * 0.6 - lying * 0.55, Math.max(-0.9, Math.min(0.9, turn)) + glance + dizzy * 0.2 * Math.sin(time * 9), Math.sin(time * 1.3) * 0.04 - jig.side.x * 0.5 - step * 0.07 * pace + dizzy * 0.14 * Math.cos(time * 9) + lying * 0.3, 'YXZ');
      if (e) { head.rotation.x += e.nod * acting; head.rotation.z += e.tilt * acting; }
      antenna.rotation.set(jig.bob.x, 0, jig.sway.x + Math.sin(time * 5) * 0.05);
      if (blades) { spin = (spin + dt * (4 + speed * 5 + air * 25)) % (Math.PI * 200); blades.rotation.y = spin; }

      // Right arm: the weapon, low by default, up when it works. Left arm: along for the ride.
      // Tucked in, only the hands stick out from under the helmet.
      const free = (1 - Math.max(climb, slide * 0.7, push, down)) * (1 - crouch), sy = SHOULDER + squash * 0.1 - (SHOULDER - 0.3) * crouch, sx = 0.35 - 0.07 * crouch;
      const pull = climb * (1 - vault), reach = 2.7 - 2.3 * Math.min(1, s.climb * 1.25), wind = Math.sin(time * 17) * fall;
      armR.position.set(sx, sy, -0.02 - crouch * 0.1); armL.position.set(-sx, sy, -0.02 - crouch * 0.1);
      const tuck = 1 - 0.42 * crouch; armR.scale.setScalar(tuck); armL.scale.setScalar(tuck);
      armR.rotation.set((0.2 + hold * (0.4 + s.pitch * 0.6)) * free - step * 0.4 * walk * fz * (1 - hold) * free - run * 0.5 * free * (1 - hold) + pull * reach + vault * 0.6 + push * 1.15 + slide * 0.7 + crouch * (0.95 + step * 0.25 * walk) + lying * 0.5 + wind * 0.8, 0,
        0.42 - hold * 0.12 + jig.flap.x * (0.5 + fall * 0.9) * free + slide * 1.3 - push * 0.3 + crouch * 0.25 + lying * 1.1 - pull * 0.35, 'YXZ');
      foreR.rotation.set((0.7 + hold * (0.17 + s.pitch * 0.4)) * (1 - climb) * (1 - lying) + 0.1 - push * 0.4 - crouch * 0.1, 0, -0.18 - hold * 0.1);
      armL.rotation.set(step * 1.0 * walk * fz * free - run * 0.5 * free + pull * reach + vault * 0.35 + push * 1.15 + slide * 0.7 + carry * 1.05 * free + crouch * (0.95 - step * 0.25 * walk) + lying * 0.2 - wind * 0.8, 0,
        -0.42 - Math.abs(jig.flap.x) * (0.9 + fall * 0.5) * free - slide * 1.3 + push * 0.3 - crouch * 0.25 - vault * 0.35 - lying * 1.3 + pull * 0.35 + carry * 0.3 * free, 'YXZ');
      foreL.rotation.set((0.3 + walk * 0.6 + run * 0.4) * free + push * 0.1 + carry * 0.35 * free + crouch * 0.4, 0, 0.18);
      if (e) for (const [part, to] of [[armR, e.armR], [armL, e.armL], [foreR, e.foreR], [foreL, e.foreL]]) part.rotation.set(mixed(part.rotation.x, to[0]), mixed(part.rotation.y, to[1]), mixed(part.rotation.z, to[2]), part.rotation.order);
      if (sit > 0.01) { armR.rotation.x += sit * 0.45; armL.rotation.x += sit * 0.55; foreL.rotation.x += sit * 0.35; }
      foreR.geometry = act === 'thumbs' && acting > 0.3 ? shared.fist : shared.foreR;
      gun.visible = !bare && push < 0.5 && climb < 0.5 && sit < 0.5 && !(act && acting > 0.2); take(bare ? null : s.arm || null);
      if ((swung += dt) < 0.45) { const k = Math.sin(Math.min(1, swung / 0.45) * Math.PI); armR.rotation.x += 2.2 * k * (swung < 0.12 ? 1 : 0.75) - swung * 2; armR.rotation.z -= 0.5 * k; }
      arm?.update(dt, s.spin || (s.zapping && s.arm === 'minigun' ? 1 : 0), s.zapping ? 2.4 : 1.15);

      // Feet: swing the way it is going, lift on the way forward, stay flat on the way back.
      for (const { g, thigh, side } of legs) {
        const phase = side * step, up = Math.max(0, side * swing) * pace, amp = (0.8 + 0.3 * run) * (1 - crouch * 0.35) * pace;
        const kick = climb * Math.sin(s.climb * 15 + side) * 0.8 * (1 - vault);
        g.position.set(side * (0.165 - crouch * 0.01), HIP + up * (0.07 + 0.05 * run) * (1 - crouch * 0.4) + air * 0.1 - lying * 0.02, -crouch * 0.03);
        g.rotation.set(phase * amp * fz + slide * (side > 0 ? 0.4 : 0.1) + air * (side > 0 ? 0.8 : -0.35) * (1 - fall * 0.5) + kick + vault * 0.9 + lying * (side > 0 ? 0.35 : 0.1) + wind * side * 0.3, -side * 0.12, phase * amp * 0.7 * -fx * side * side + side * (0.05 + slide * 0.25 + lying * 0.3) + vault * 0.5);
        if (e) { const lift = side > 0 ? e.stepR : e.stepL; g.position.y += lift * 0.09 * acting; g.rotation.x += lift * 0.55 * acting; g.rotation.z += side * e.wide * acting; }
        if (sit > 0.01) { g.rotation.x += sit * (1.32 + 0.12 * Math.sin(time * 2.1 + side * 1.4)); g.position.z -= sit * 0.1; g.rotation.z += side * sit * 0.12; } // legs straight out: the seat is too high for them, so they dangle
        thigh.scale.setScalar(Math.max(0.01, 1 - suck.value * 1.05));
      }
      headHigh = (HEAD - drop) * (1 - slide * 0.5) * (1 - down * 0.7);
      tag?.position.set(0, headHigh + 0.62 + down * 0.45, 0);
      root.updateMatrixWorld();
      gun.localToWorld(arm ? this.tip.copy(arm.tip) : this.tip.set(0, 0, -0.1));
    },
    dispose() { root.removeFromParent(); face.dispose(); for (const a of Object.values(armory)) a.root.traverse((o) => { if (o.material && o.material !== mats.solid) o.material.dispose(); }); for (const m of [mats.solid, mats.glow, material, body3.m, body3.depth, body3.distance, pink, glow]) m.dispose(); tag?.material.map.dispose(); tag?.material.dispose(); },
  };
}
