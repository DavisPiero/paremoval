// The company's worker: nobody has ever seen one out of the suit. A round quilted suit with a
// glass visor, two pale eyes behind it, black rubber at the joints and two gold air bottles.
// Suit colour and hat are chosen at the locker. All the wobble is springs driven by how it
// moves. Looks only; it never touches the game.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PLAYER } from '../../../shared/constants/game.js';
import { SUITS } from '../../../shared/constants/goods.js';
import { rounded, smooth } from './parts.js';
import { getTextures } from './textures.js';
import { zapperParts } from './zapper.js';

const SUIT = 0xffffff; // takes the player's colour
const RUBBER = 0x17181b, GLOVE = 0x22252a, STEEL = 0x98a2a6, DULL = 0x565f66, GOLD = 0xc9a227, LAMP = 0xd0772c, PATCH = 0xe8e2c8;
const HIP = 0.36, SHOULDER = 0.98, NECK = 1.13, HEAD = 1.375; // m
const SKULL = [0.325, 0.285, 0.3]; // the head's half sizes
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
    // Zip under a flap, off centre because it was sewn in a hurry.
    rope(DULL, (t) => on(0.05, 0.66 + t * 0.44, 0.004), 0.008, 24), rope(SUIT, (t) => on(0.12, 0.66 + t * 0.44, 0.002), 0.017, 24), ball(STEEL, on(0.05, 1.0, 0.02).toArray(), [0.012, 0.022, 0.01]),
    // Belt, buckle, two pouches, a loop of cable.
    rope(RUBBER, (t) => on(t * Math.PI * 2, 0.61, 0.012), 0.034, 72, true, 12), box(STEEL, 0.13, 0.085, 0.03, on(0, 0.61, 0.045).toArray(), undefined, 0.012), box(GOLD, 0.07, 0.04, 0.02, on(0, 0.61, 0.062).toArray(), undefined, 0.008),
    ...[-0.85, 0.8].flatMap((a) => { const p = on(a, 0.59, 0.05).toArray(); return [box(0x3a3f45, 0.13, 0.13, 0.075, p, [0, -a, 0], 0.025), box(0x4a5158, 0.136, 0.05, 0.085, [p[0], p[1] + 0.045, p[2]], [0, -a, 0], 0.018)]; }),
    // Chest patch: the company's P.
    ...(() => { const p = on(-0.5, 0.88, 0.004), r = [-0.22, 0.5, 0]; const at = (u, v, w) => { const q = V(u, v, -w).applyEuler(new THREE.Euler(...r)); return [p.x + q.x, p.y + q.y, p.z + q.z]; }; return [box(PATCH, 0.12, 0.12, 0.016, at(0, 0, 0), r, 0.008), box(0x2f7a4a, 0.02, 0.08, 0.02, at(0.02, 0, 0.002), r, 0.004), box(0x2f7a4a, 0.045, 0.018, 0.02, at(-0.002, 0.031, 0.002), r, 0.004), box(0x2f7a4a, 0.045, 0.018, 0.02, at(-0.002, -0.004, 0.002), r, 0.004), box(0x2f7a4a, 0.018, 0.05, 0.02, at(-0.02, 0.014, 0.002), r, 0.004)]; })(),
    // The lamp on its right breast, on a black clip.
    box(RUBBER, 0.09, 0.09, 0.05, on(0.52, 0.93, 0.012).toArray(), [-0.25, -0.5, 0], 0.02), can(LAMP, 0.05, 0.036, 0.055, on(0.52, 0.93, 0.055).toArray(), [-Math.PI / 2, 0, -0.5]),
    // Harness, pack, two gold bottles with valves, and a hose round to the collar.
    ...[-1, 1].map((s) => hose(RUBBER, [[s * 0.17, 1.09, 0.17], [s * 0.21, 1.1, -0.02], [s * 0.225, 1.0, -0.2], [s * 0.26, 0.8, -0.3], [s * 0.3, 0.64, -0.26]], 0.02, 30)),
    box(0x56616a, 0.46, 0.5, 0.2, [0, 0.83, 0.38], undefined, 0.05), box(0x3e474e, 0.4, 0.06, 0.24, [0, 0.62, 0.39], undefined, 0.02),
    ...[-0.12, 0.12].flatMap((x) => [smooth(new THREE.CapsuleGeometry(0.095, 0.32, 12, 28), GOLD, [x, 0.87, 0.53]), can(RUBBER, 0.098, 0.098, 0.03, [x, 0.95, 0.53]), can(RUBBER, 0.098, 0.098, 0.03, [x, 0.77, 0.53]), can(DULL, 0.028, 0.034, 0.07, [x, 1.15, 0.53]), ring(0xb03a2a, 0.034, 0.01, [x, 1.19, 0.53])]),
    hose(RUBBER, [[0.12, 1.17, 0.53], [0.3, 1.24, 0.42], [0.36, 1.18, 0.18], [0.27, 1.12, 0.02]], 0.022), hose(RUBBER, [[-0.12, 1.17, 0.53], [-0.26, 1.2, 0.4], [-0.27, 1.13, 0.16]], 0.016),
    // Collar.
    ring(RUBBER, 0.25, 0.048, [0, NECK, 0], [Math.PI / 2, 0, 0], [1, 0.95, 1]), ring(STEEL, 0.262, 0.014, [0, NECK + 0.045, 0], [Math.PI / 2, 0, 0], [1, 0.95, 1]),
  ];
}

// Built round the middle of the head. The eyes are separate: they blink.
const visor = () => { // a sheet of glass lying on the front of the head, bulging a little
  const rings = new THREE.RingGeometry(0.0001, 1, 48, 14), p = rings.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i), x = u * 0.264, y = v * 0.154 + 0.005; p.setXYZ(i, x, y, -SKULL[2] * Math.sqrt(Math.max(0.05, 1 - (x / SKULL[0]) ** 2 - (y / SKULL[1]) ** 2)) - 0.004 - 0.02 * (1 - u * u - v * v)); }
  rings.computeVertexNormals();
  return rings;
};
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
  () => [turned(0x5a4a3a, [[0.332, 0.06], [0.325, 0.16], [0.26, 0.27], [0.14, 0.325], [0.001, 0.34]]), band(RUBBER, 0.11, 0.333, 0.018), can(STEEL, 0.075, 0.055, 0.08, [0, 0.2, -0.31], [-Math.PI / 2 + 0.05, 0, 0]), ring(LAMP, 0.073, 0.012, [0, 0.202, -0.35], [0.05, 0, 0]), hose(RUBBER, [[0, 0.24, -0.27], [0.02, 0.35, -0.1], [0, 0.33, 0.12], [0, 0.12, 0.31]], 0.011)],
  () => [...[0xd83a3a, 0x3a7ad8, 0xe8c832, 0x3aa85a, 0xd83a3a, 0x3a7ad8, 0xe8c832, 0x3aa85a].map((c, i) => smooth(new THREE.SphereGeometry(1, 10, 12, (i * Math.PI) / 4, Math.PI / 4 + 0.01, 0, 1.25), c, [0, 0.02, 0], [0, 0, 0], [0.345, 0.32, 0.325])), can(STEEL, 0.012, 0.012, 0.1, [0, 0.38, 0])],
  () => [brim(0x1b1a20, 0.2, 0.36, 0.022), rope(0x1b1a20, (t) => V(Math.cos(t * 6.283) * 0.36, 0.2 + Math.abs(Math.cos(t * 6.283)) * 0.025, Math.sin(t * 6.283) * 0.36), 0.014, 60, true), turned(0x232128, [[0.232, 0.2], [0.222, 0.36], [0.24, 0.6], [0.23, 0.612], [0.001, 0.612]]), turned(0x9a2436, [[0.236, 0.215], [0.231, 0.285]])],
  () => [turned(GOLD, [[0.262, 0.17], [0.285, 0.17], [0.29, 0.27], [0.27, 0.27], [0.262, 0.17]]), ...Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return [smooth(new THREE.ConeGeometry(0.07, 0.15, 4), GOLD, [Math.sin(a) * 0.28, 0.335, -Math.cos(a) * 0.28], [0, -a, 0], [1, 1, 0.3]), ball([0xc03048, 0x3a9a5a, 0x3a6ac8][i % 3], [Math.sin(a) * 0.29, 0.225, -Math.cos(a) * 0.29], 0.022), ball(PATCH, [Math.sin(a) * 0.28, 0.415, -Math.cos(a) * 0.28], 0.018)]; }).flat()],
];

function limbs() {
  const mitt = (s) => [can(RUBBER, 0.078, 0.07, 0.05, [0, -0.175, 0]), ball(GLOVE, [0, -0.255, 0], [0.078, 0.08, 0.072]),
    ...[-0.04, 0, 0.04].map((z) => smooth(new THREE.CapsuleGeometry(0.03, 0.04, 6, 14), GLOVE, [-s * 0.012, -0.325, z], [0, 0, s * 0.2])), smooth(new THREE.CapsuleGeometry(0.026, 0.035, 6, 14), GLOVE, [-s * 0.04, -0.27, -0.06], [0.9, 0, 0])];
  const upper = () => mergeGeometries([ball(SUIT, [0, 0, 0], [0.108, 0.1, 0.108]), can(SUIT, 0.098, 0.082, 0.2, [0, -0.1, 0]), ring(SUIT, 0.082, 0.016, [0, -0.13, 0])]);
  const fore = (s) => mergeGeometries([ball(SUIT, [0, 0, 0], 0.084), can(SUIT, 0.082, 0.074, 0.16, [0, -0.085, 0]), ...mitt(s)]);
  const leg = mergeGeometries([ball(SUIT, [0, 0.02, 0], [0.145, 0.11, 0.14]), can(SUIT, 0.13, 0.112, 0.17, [0, -0.07, 0]), ring(SUIT, 0.113, 0.02, [0, -0.13, 0]), can(RUBBER, 0.118, 0.11, 0.05, [0, -0.17, 0]), can(GLOVE, 0.108, 0.115, 0.08, [0, -0.225, 0]), ball(GLOVE, [0, -0.275, -0.055], [0.122, 0.07, 0.185]), ball(RUBBER, [0, -0.338, -0.052], [0.128, 0.022, 0.195]), can(RUBBER, 0.11, 0.11, 0.03, [0, -0.343, 0.01])]);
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
  shared ||= { torso: mergeGeometries(torsoParts()), head: mergeGeometries(headParts()), ...limbs(), zapper: mergeGeometries(zapperParts()), hats: [], stalk: rope(RUBBER, (t) => V(t * t * 0.03, t * 0.26, 0), 0.011, 12), blades: mergeGeometries([box(0xd83a3a, 0.24, 0.012, 0.05, [0.12, 0.44, 0], [0.35, 0, 0], 0.006), box(0xe8c832, 0.24, 0.012, 0.05, [-0.12, 0.44, 0], [-0.35, 0, 0], 0.006), ball(STEEL, [0, 0.44, 0], 0.02)]), eye: new THREE.SphereGeometry(1, 20, 14), visor: visor() };
  const textures = getTextures(preset), material = skinMaterial(preset, textures);
  const glass = new THREE.MeshStandardMaterial({ color: 0x050d0a, roughness: 0.08, metalness: 0.35, emissive: 0x04140c, side: THREE.DoubleSide });
  const pale = new THREE.MeshBasicMaterial({ color: 0xe8fff2 }), pink = new THREE.MeshStandardMaterial({ color: 0xff7f9a, roughness: 0.35, emissive: 0xff4a70, emissiveIntensity: 0.55 });
  const glow = new THREE.MeshBasicMaterial({ color: 0xfff0c8 });
  const make = (g, mat = material) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; };

  const root = new THREE.Group(), body = new THREE.Group(), torso = new THREE.Group(), head = new THREE.Group(); // root: place and heading. body: lean, squash.
  const armR = make(shared.armR), armL = make(shared.armL), foreR = make(shared.foreR), foreL = make(shared.foreL), legR = make(shared.leg), legL = make(shared.leg);
  foreR.position.y = foreL.position.y = -0.19;
  armR.add(foreR); armL.add(foreL);
  const gun = make(shared.zapper); // its barrel points down the forearm, away from the elbow
  gun.position.set(0, -0.28, -0.02); gun.rotation.x = -Math.PI / 2; gun.scale.setScalar(1.15);
  foreR.add(gun);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.043, 20), glow);
  { const a = 0.52, y = 0.93, r = wide(y) + 0.092; lens.position.set(Math.sin(a) * r, y, -Math.cos(a) * r * 0.9); lens.rotation.set(0, Math.PI - a, 0); }
  torso.add(make(shared.torso), lens, head);
  head.add(make(shared.head));
  const eyes = [-1, 1].map((s) => { const e = new THREE.Mesh(shared.eye, pale); e.position.set(s * 0.088, 0.015, -0.305); e.rotation.y = -s * 0.3; head.add(e); return e; });
  head.add(make(shared.visor, glass));
  const antenna = new THREE.Group(), bulb = make(shared.eye, pink);
  bulb.scale.setScalar(0.052); bulb.position.set(0.03, 0.295, 0);
  antenna.add(make(shared.stalk), bulb); antenna.position.set(0.1, 0.262, 0);
  head.add(antenna);
  legR.position.set(0.165, HIP, 0); legL.position.set(-0.165, HIP, 0);
  body.add(torso, armR, armL, legR, legL);
  root.add(body);
  const tag = name ? nameTag(name) : null;
  if (tag) root.add(tag);

  let worn = '', blades = null;
  const extras = new THREE.Group();
  head.add(extras);
  function dress(o) {
    const key = `${o.color}.${o.hat}`;
    if (key === worn) return;
    worn = key;
    material.recolor((SUITS[o.color] || SUITS[0])[1]);
    extras.clear(); blades = null;
    antenna.visible = !HAT_PARTS[o.hat];
    if (!HAT_PARTS[o.hat]) return;
    shared.hats[o.hat] ||= mergeGeometries(HAT_PARTS[o.hat]());
    extras.add(make(shared.hats[o.hat]));
    if (o.hat === 4) { const l = new THREE.Mesh(shared.eye, glow); l.scale.set(0.058, 0.058, 0.01); l.position.set(0, 0.202, -0.35); extras.add(l); }
    if (o.hat === 5) { blades = make(shared.blades); extras.add(blades); }
  }
  dress(outfit || { color: 0, hat: 0 });

  const jig = { up: new Spring(240, 7.5, 0.3), fwd: new Spring(170, 6, 0.36), side: new Spring(170, 6, 0.36), nod: new Spring(120, 6, 0.4), bob: new Spring(190, 4.5, 0.9), sway: new Spring(170, 4, 0.9), flap: new Spring(110, 7, 1.6) };
  let heading = null, stride = 0, crouch = 0, slide = 0, climb = 0, air = 0, walk = 0, down = 0, hold = 0, push = 0, landings = null, last = null, blink = 2, shut = 0, dart = [0, 0], nextDart = 1, scared = 0, time = Math.random() * 9, spin = 0;

  return {
    root, material, dress,
    tip: new THREE.Vector3(), // where the zapper's prongs are, in the world
    // s: what the server says. extra: { beam: holding something, scare: something is close, bare: no zapper }
    update(s, dt, { beam = false, scare = 0, bare = false } = {}) {
      dt = Math.min(dt, 0.04); time += dt;
      if (heading === null) { heading = s.yaw; landings = s.landings; last = s; }
      root.visible = !s.hidden;
      let turn = (s.yaw - heading) % (Math.PI * 2);
      if (turn > Math.PI) turn -= Math.PI * 2; else if (turn < -Math.PI) turn += Math.PI * 2;
      heading += turn * (1 - Math.exp(-9 * dt)); // the belly follows the eyes, late
      const cos = Math.cos(heading), sin = Math.sin(heading);
      const speed = Math.hypot(s.vx, s.vz), ahead = -s.vx * sin - s.vz * cos, across = s.vx * cos - s.vz * sin;
      const jolt = (v) => Math.max(-60, Math.min(60, dt > 0 ? v / dt : 0));
      const ax = jolt(s.vx - last.vx), ay = jolt(s.vy - last.vy), az = jolt(s.vz - last.vz), fwd = ax * sin + az * cos, sideways = ax * cos - az * sin;
      last = s;

      crouch = ease(crouch, s.crouched && s.mode !== 'slide' ? 1 : 0, 12, dt);
      slide = ease(slide, s.mode === 'slide' ? 1 : 0, 11, dt);
      climb = ease(climb, s.mode === 'climb' ? 1 : 0, 16, dt);
      air = ease(air, !s.grounded && s.mode === 'walk' ? 1 : 0, 10, dt);
      walk = ease(walk, s.grounded && s.mode === 'walk' && !s.down ? Math.min(1, speed / 4) : 0, 10, dt);
      down = ease(down, s.down ? 1 : 0, 9, dt);
      hold = ease(hold, s.zapping ? 1 : beam ? 0.85 : 0, 14, dt);
      push = ease(push, s.pushing ? 1 : 0, 10, dt);
      scared = ease(scared, scare, 6, dt);
      stride += (1.9 + speed * 0.36) * Math.PI * dt * (speed > 0.3 ? 1 : 0);
      if (s.landings !== landings) { landings = s.landings; jig.up.v -= Math.min(5.5, s.landedSpeed * 0.5); jig.nod.v += Math.min(4, s.landedSpeed * 0.3); }

      const step = Math.sin(stride), bounce = Math.abs(Math.cos(stride)), breath = Math.sin(time * (2.2 + scared * 3));
      if (dt > 0) {
        jig.up.step(-ay * 0.0014 + (bounce - 0.5) * 0.12 * walk + breath * 0.012, dt);
        jig.fwd.step(fwd * 0.004, dt); jig.side.step(-sideways * 0.004 + step * 0.06 * walk, dt);
        jig.nod.step(fwd * 0.004 + (bounce - 0.5) * 0.08 * walk, dt);
        jig.bob.step(fwd * 0.012 + (bounce - 0.5) * 0.5 * walk, dt); jig.sway.step(-sideways * 0.012 + step * 0.25 * walk + turn * 0.4, dt);
        jig.flap.step(air * 1.3 + Math.max(0, -s.vy) * 0.05, dt);
      }
      const squash = Math.max(-0.3, Math.min(0.26, jig.up.x)), fat = 1 / Math.sqrt(1 + squash), tall = 1 - 0.42 * crouch;

      root.position.set(s.x, s.y, s.z);
      root.rotation.y = heading;
      body.scale.set((1 + 0.12 * crouch) * fat, tall * (1 + squash), (1 + 0.12 * crouch) * fat);
      // Waddles: the whole suit rocks from foot to foot. Sliding, it goes over on its back.
      body.position.set(-step * 0.03 * walk, bounce * 0.06 * walk + slide * 0.2 + down * 0.42, slide * 0.35);
      body.rotation.set(slide * 1.1 + down * 1.5 - (ahead / PLAYER.maxSpeed) * 0.28 * (1 - slide) - push * 0.16 - climb * 0.3 + jig.fwd.x * 0.5, 0, step * 0.12 * walk - (across / PLAYER.maxSpeed) * 0.3 + jig.side.x * 0.4 + slide * 0.1);
      torso.rotation.set(jig.fwd.x * 0.3, step * 0.09 * walk, jig.side.x * 0.4);
      head.position.set(0, HEAD + breath * 0.006 - Math.abs(jig.nod.x) * 0.03, 0);
      head.rotation.set(s.pitch * 0.55 * (1 - down) + jig.nod.x * 0.5 - slide * 0.7, Math.max(-0.9, Math.min(0.9, turn)) + dart[0] * 0.15, Math.sin(time * 1.3) * 0.04 - jig.side.x * 0.5 - step * 0.06 * walk, 'YXZ');
      antenna.rotation.set(jig.bob.x, 0, jig.sway.x + Math.sin(time * 5) * 0.05);
      if (blades) { spin += dt * (4 + speed * 5 + air * 25); blades.rotation.y = spin; }

      // Eyes: dart about, blink, go wide when it matters, and turn into two lines when out cold.
      blink -= dt; nextDart -= dt;
      if (blink < 0) { blink = 1.6 + Math.random() * 3.5; shut = 1; }
      shut = Math.max(0, shut - dt * 7);
      if (nextDart < 0) { nextDart = 0.5 + Math.random() * 2.2; dart = Math.random() < 0.5 ? [0, 0] : [(Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2]; }
      const open = Math.max(0.07, 1 - Math.max(s.down ? 0.95 : 0, Math.sin(Math.min(1, shut) * Math.PI))) * (1 + scared * 0.35);
      eyes.forEach((e, i) => { e.position.x = (i ? 1 : -1) * 0.088 + dart[0] * 0.014; e.position.y = 0.012 + dart[1] * 0.008; e.scale.set(0.031 * (1 + scared * 0.15), 0.036 * open, 0.03); });

      // Right arm: the zapper, low by default, up when it works. Left arm: along for the ride.
      const free = 1 - Math.max(climb, slide * 0.7, push), sy = SHOULDER + squash * 0.1;
      armR.position.set(0.35, sy, -0.02); armL.position.set(-0.35, sy, -0.02);
      armR.rotation.set((0.2 + hold * (0.4 + s.pitch * 0.6)) * free + climb * 2.6 + push * 1.15 - slide * 0.4 - step * 0.35 * walk * (1 - hold), 0, 0.42 - hold * 0.12 + jig.flap.x * 0.35 * free + slide * 0.6 - push * 0.3, 'YXZ');
      foreR.rotation.set((0.7 + hold * (0.17 + s.pitch * 0.4)) * (1 - climb) + 0.1 - push * 0.4, 0, -0.18 - hold * 0.1);
      armL.rotation.set(-step * 1.05 * walk * free + climb * 2.8 + push * 1.15 + slide * 0.4 + beam * 0.25, 0, -0.42 - Math.abs(jig.flap.x) * 0.9 * free - slide * 0.9 + push * 0.3);
      foreL.rotation.set(0.3 + walk * 0.55 * free + push * 0.1, 0, 0.18);
      gun.visible = !bare && push < 0.5 && climb < 0.5;

      const kick = climb * Math.sin(s.climb * 14) * 0.9;
      legR.rotation.set(step * 1.0 * walk + slide * 0.35 + air * 0.7 + kick + down * 0.25, 0, 0.05 + slide * 0.2);
      legL.rotation.set(-step * 1.0 * walk + slide * 0.05 - air * 0.5 - kick + down * 0.15, 0, -0.05 - slide * 0.3);
      lens.visible = !!s.light;
      tag?.position.set(0, 2.02 * (tall * (1 - slide * 0.35) * (1 - down * 0.4)) + 0.05, 0);
      root.updateMatrixWorld();
      gun.localToWorld(this.tip.set(0, 0, -0.33));
    },
    dispose() { root.removeFromParent(); for (const m of [material, glass, pale, pink, glow]) m.dispose(); lens.geometry.dispose(); tag?.material.map.dispose(); tag?.material.dispose(); },
  };
}
