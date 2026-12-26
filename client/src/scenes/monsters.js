// The five monsters. Our own designs, built from smooth solids and moved by a little code:
// each has its own walk, and its own way of holding still.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rounded, smooth } from './parts.js';
import { getTextures } from './textures.js';

const ball = (c, pos, scale, rot) => smooth(new THREE.SphereGeometry(1, 22, 16), c, pos, rot, Array.isArray(scale) ? scale : [scale, scale, scale]);
const can = (c, a, b, h, pos, rot) => smooth(new THREE.CylinderGeometry(a, b, h, 18), c, pos, rot);
const box = (c, w, h, d, pos, rot, r = 0.03) => smooth(rounded(w, h, d, r), c, pos, rot);
const cone = (c, r, h, pos, rot) => smooth(new THREE.ConeGeometry(r, h, 10), c, pos, rot);
const bone = (c, pts, r, sides = 8) => smooth(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 24, r, sides), c);
const lathe = (c, pts, n = 32) => smooth(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(36), n), c);
const join = (...g) => mergeGeometries(g.flat());
// Crumple a surface so cloth hangs unevenly.
const crumple = (g, by, freq = 9, from = -99) => {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = 1 + by * Math.sin(a * freq + y * 3) * (y < from ? 0 : 1); p.setX(i, x * k); p.setZ(i, z * k); }
  g.computeVertexNormals();
  return g;
};

const PALE = 0xb8b29c, BONE = 0xd8d0b0, INK = 0x0a090b, FLESH = 0xa8806c, GUM = 0x5a1c20;
const teeth = (n, r, y, z, size, up) => Array.from({ length: n }, (_, i) => { const a = (i / (n - 1) - 0.5) * 1.5; return box(BONE, size, size * 1.6, size * 0.6, [Math.sin(a) * r, y - (Math.cos(a) - 1) * r * -0.35 * up, z + (1 - Math.cos(a)) * r], [0, a, 0], 0.006); });

// Each builder returns { parts: { name: { geometry, at } }, eyes: [[x, y, z, r], ...] on 'head' }
const BUILD = {
  // A man stretched until he nearly stopped being one, in somebody else's pyjamas.
  lodger: () => ({
    torso: [[0, 1.15, 0], join(lathe(0x5c6a72, [[0.001, 0.75], [0.12, 0.74], [0.2, 0.66], [0.17, 0.4], [0.15, 0.15], [0.21, -0.12], [0.001, -0.16]]), ...[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = (i / 7) * 6.283; return box(0x39434a, 0.022, 0.72, 0.012, [Math.sin(a) * 0.175, 0.3, Math.cos(a) * 0.175], [0, a, 0], 0.004); }), can(PALE, 0.045, 0.055, 0.2, [0, 0.83, 0.01]))],
    head: [[0, 2.06, -0.02], join(ball(PALE, [0, 0.12, 0], [0.135, 0.25, 0.155]), ball(INK, [0.055, 0.2, -0.12], [0.036, 0.055, 0.03]), ball(INK, [-0.06, 0.19, -0.12], [0.032, 0.062, 0.03]), ball(GUM, [0, 0.01, -0.105], [0.098, 0.06, 0.055]), ...teeth(9, 0.1, 0.035, -0.155, 0.019, 1), ...teeth(9, 0.095, -0.015, -0.15, 0.018, -1), ball(PALE, [0, 0.11, -0.155], [0.018, 0.05, 0.02]), ...[-1, 1].map((s) => ball(PALE, [s * 0.135, 0.12, 0.02], [0.02, 0.05, 0.03])), ...Array.from({ length: 9 }, (_, i) => bone(INK, [[(i - 4) * 0.022, 0.35, 0], [(i - 4) * 0.035, 0.36, 0.09], [(i - 4) * 0.04, 0.2, 0.15]], 0.006, 5)))],
    ...arms((s) => join(ball(0x5c6a72, [0, 0, 0], 0.065), can(0x5c6a72, 0.05, 0.042, 0.55, [0, -0.28, 0])), (s) => join(can(0x5c6a72, 0.04, 0.05, 0.25, [0, -0.12, 0]), can(PALE, 0.024, 0.028, 0.42, [0, -0.42, 0]), ball(PALE, [0, -0.66, 0], [0.04, 0.06, 0.03]), ...[-1.5, -0.5, 0.5, 1.5].map((k) => bone(PALE, [[k * 0.018, -0.69, 0], [k * 0.032, -0.82, -0.015], [k * 0.028, -0.96, -0.05]], 0.009, 6))), 0.22, 1.76, 0.56),
    ...legs(() => join(can(0x5c6a72, 0.075, 0.055, 1.02, [0, -0.5, 0]), ball(PALE, [0, -1.05, -0.06], [0.05, 0.04, 0.13])), 0.1, 1.08),
  }),
  // Ward sister. Starch, bandages, and too many syringes.
  matron: () => ({
    torso: [[0, 0, 0], join(crumple(lathe(0xb9c4b4, [[0.44, 0.02], [0.41, 0.25], [0.3, 0.75], [0.17, 1.08], [0.001, 1.1]], 48), 0.035, 11), lathe(0x6e2028, [[0.001, 1.04], [0.19, 1.05], [0.23, 1.35], [0.2, 1.55], [0.08, 1.62], [0.001, 1.63]]), box(0xc8d0bc, 0.27, 0.42, 0.03, [0, 1.32, -0.2], [-0.05, 0, 0]), box(0xb42a2a, 0.09, 0.026, 0.012, [0, 1.4, -0.224]), box(0xb42a2a, 0.026, 0.09, 0.013, [0, 1.4, -0.225]), box(0xc8d0bc, 0.34, 0.6, 0.02, [0, 0.78, -0.27], [-0.32, 0, 0]), can(FLESH, 0.05, 0.06, 0.16, [0, 1.67, 0]))],
    head: [[0, 1.74, 0], join(ball(0xc9c2a6, [0, 0.12, 0], [0.145, 0.19, 0.16]), ...[-0.02, 0.04, 0.1, 0.17, 0.23].map((y, i) => smooth(new THREE.TorusGeometry(0.146 * Math.sqrt(Math.max(0.2, 1 - ((y - 0.12) / 0.2) ** 2)), 0.02, 8, 30), 0xb8ae8c, [0, y, 0], [Math.PI / 2 + (i % 2 ? 0.2 : -0.16), 0, 0], [1, 1.1, 1])), ball(INK, [0, 0.13, -0.155], [0.02, 0.085, 0.02]), box(0xd4dccb, 0.24, 0.1, 0.1, [0, 0.32, 0.01], [0.1, 0, 0], 0.03), box(0xb42a2a, 0.06, 0.018, 0.01, [0, 0.33, -0.045]), box(0xb42a2a, 0.018, 0.06, 0.01, [0, 0.33, -0.046]))],
    ...arms(() => join(ball(0x6e2028, [0, 0, 0], [0.09, 0.09, 0.09]), can(0x6e2028, 0.06, 0.04, 0.3, [0, -0.17, 0])), () => join(can(FLESH, 0.032, 0.028, 0.34, [0, -0.17, 0]), ball(FLESH, [0, -0.36, 0], 0.045), ...[-1, 0, 1].map((k) => join(can(0x9fb4a0, 0.014, 0.014, 0.12, [k * 0.032, -0.46, 0], [0, 0, k * 0.12]), can(0x8a9296, 0.0035, 0.002, 0.17, [k * 0.05, -0.6, 0], [0, 0, k * 0.12])))), 0.24, 1.5, 0.32),
  }),
  // The site poured him by mistake. No eyes; two great horns to hear with.
  foreman: () => ({
    torso: [[0, 0.75, 0], join(ball(0x8a8478, [0, 0.62, 0], [0.55, 0.48, 0.4]), ball(0x8a8478, [0, 0.2, 0], [0.38, 0.36, 0.33]), box(0xc86a1c, 0.72, 0.62, 0.62, [0, 0.52, 0], [0, 0, 0], 0.22), box(0xd8d060, 0.75, 0.07, 0.65, [0, 0.42, 0], [0, 0, 0], 0.03), box(0xd8d060, 0.75, 0.07, 0.65, [0, 0.62, 0], [0, 0, 0], 0.03), ...[[-0.3, 0.8, -0.26], [0.32, 0.72, -0.22], [0.1, 0.12, -0.31]].map((p) => box(0x6f6a60, 0.14, 0.1, 0.1, p, [0.4, 0.3, 0.5], 0.02)), ...[-0.2, 0.24].map((x) => bone(0x7a4a26, [[x, 0.95, 0.1], [x * 1.3, 1.25, 0.16], [x * 1.1, 1.42, 0.3]], 0.018)))],
    head: [[0, 1.78, -0.22], join(box(0x99938a, 0.34, 0.36, 0.32, [0, 0.08, 0], [0, 0, 0.05], 0.05), box(INK, 0.24, 0.07, 0.05, [0, -0.02, -0.15], [0, 0, 0.05], 0.02), ...teeth(5, 0.1, -0.01, -0.175, 0.03, 1), ball(0xd8a424, [0, 0.25, 0], [0.22, 0.14, 0.22]), ball(0xd8a424, [0, 0.22, -0.1], [0.23, 0.02, 0.22]), ...[-1, 1].map((s) => smooth(new THREE.CylinderGeometry(0.17, 0.03, 0.3, 24, 1, true), 0xb08a3a, [s * 0.3, 0.12, -0.03], [0.3, 0, -s * 1.3])), ...[-1, 1].map((s) => ball(INK, [s * 0.4, 0.15, -0.07], [0.05, 0.14, 0.13], [0, 0, -s * 0.25])))],
    ...arms((s) => join(ball(0x8a8478, [0, 0, 0], 0.2), can(0x8a8478, 0.15, 0.12, 0.5, [0, -0.28, 0])), (s) => join(can(0x8a8478, 0.13, 0.17, 0.42, [0, -0.2, 0]), ...(s > 0 ? [box(0x99938a, 0.42, 0.38, 0.4, [0, -0.58, 0], [0, 0.2, 0], 0.05), can(0x7a4a26, 0.02, 0.02, 0.3, [0.12, -0.84, 0.05], [0.3, 0, 0.2])] : [ball(0x8a8478, [0, -0.5, 0], [0.17, 0.17, 0.14]), ...[-1, 0, 1].map((k) => can(0x8a8478, 0.045, 0.04, 0.2, [k * 0.09, -0.68, -0.03], [0.3, 0, k * 0.15]))])), 0.58, 1.55, 0.52),
    ...legs(() => join(can(0x4c5058, 0.16, 0.14, 0.55, [0, -0.25, 0]), box(0x3a2c1e, 0.26, 0.18, 0.4, [0, -0.58, -0.06], [0, 0, 0], 0.07)), 0.2, 0.68),
  }),
  // Pale, wet, lined up like luggage. Hates light because it has never needed it.
  grub: () => {
    const parts = {};
    for (let i = 0; i < 7; i++) {
      const r = [0.3, 0.38, 0.41, 0.4, 0.36, 0.29, 0.2][i], c = i % 2 ? 0xc4b092 : 0xd0bfa0;
      parts[`seg${i}`] = [[0, r * 0.95, (i - 1) * 0.42], join(ball(c, [0, 0, 0], [r, r * 0.94, 0.31]), smooth(new THREE.TorusGeometry(r * 0.9, 0.035, 8, 26), 0x9a7c66, [0, 0, 0.21], [0, 0, 0], [1, 0.94, 1]), ...[-1, 1].flatMap((s) => [can(0xb09478, 0.05, 0.035, r * 0.8, [s * r * 0.8, -r * 0.6, 0], [0, 0, s * 0.5]), ball(0xb09478, [s * r * 1.0, -r * 0.88, -0.04], [0.06, 0.03, 0.09])]), ...[0.4, -0.5].map((a) => ball(0xe4d8b4, [Math.sin(a) * r * 0.75, Math.cos(a) * r * 0.75, -0.05], 0.05)))];
    }
    parts.head = [[0, 0.36, -0.72], join(ball(0xcbb294, [0, 0, 0.05], [0.29, 0.28, 0.25]), ball(GUM, [0, 0, -0.13], [0.2, 0.2, 0.1]), ball(INK, [0, 0, -0.19], [0.13, 0.13, 0.06]), ...Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * 6.283; return cone(BONE, 0.022, 0.11, [Math.cos(a) * 0.165, Math.sin(a) * 0.165, -0.215], [-Math.PI / 2 + Math.sin(a) * 0.6, 0, Math.cos(a) * 0.6]); }), ...[[-0.17, 0.19], [0.19, 0.17], [-0.25, 0.04], [0.25, 0.02]].map(([x, y]) => ball(0x1a0e12, [x, y, -0.1], 0.028)))];
    return parts;
  },
  // Came to a funeral. Stayed.
  mourner: () => ({
    torso: [[0, 0, 0], join(crumple(lathe(0x1c2022, [[0.62, 0.05], [0.5, 0.3], [0.33, 0.8], [0.27, 1.3], [0.29, 1.6], [0.2, 1.75], [0.001, 1.78]], 64), 0.09, 13), crumple(lathe(0x2a3032, [[0.42, 0.35], [0.34, 0.8], [0.3, 1.3], [0.31, 1.62], [0.001, 1.7]], 64), 0.11, 9), ...Array.from({ length: 9 }, (_, i) => { const a = i * 0.7; return bone(0x141718, [[Math.sin(a) * 0.4, 0.45, Math.cos(a) * 0.4], [Math.sin(a) * 0.52, 0.15, Math.cos(a) * 0.52], [Math.sin(a + 0.2) * 0.56, -0.12, Math.cos(a + 0.2) * 0.56]], 0.022, 5); }))],
    head: [[0, 1.72, 0], join(crumple(lathe(0x23282a, [[0.34, -0.35], [0.25, -0.05], [0.21, 0.2], [0.15, 0.36], [0.001, 0.42]], 48), 0.07, 8), ball(INK, [0, 0.12, -0.115], [0.135, 0.2, 0.1]), ball(0xb6b8a6, [0, 0.1, -0.135], [0.095, 0.155, 0.085]), ball(INK, [0.036, 0.135, -0.205], [0.024, 0.036, 0.02]), ball(INK, [-0.036, 0.135, -0.205], [0.024, 0.036, 0.02]), ball(INK, [0, 0.02, -0.205], [0.022, 0.05, 0.018]), ...[-1, 1].map((s) => bone(0x30302e, [[s * 0.038, 0.1, -0.222], [s * 0.044, 0.04, -0.222], [s * 0.04, -0.03, -0.2]], 0.005, 5)))],
    ...arms(() => crumple(can(0x23282a, 0.07, 0.11, 0.55, [0, -0.25, 0]), 0.1, 6), () => join(can(0xb6b8a6, 0.022, 0.026, 0.4, [0, -0.15, 0]), ball(0xb6b8a6, [0, -0.38, 0], [0.036, 0.05, 0.025]), ...[-1.5, -0.5, 0.5, 1.5].map((k) => bone(0xb6b8a6, [[k * 0.016, -0.41, 0], [k * 0.03, -0.54, -0.02], [k * 0.026, -0.66, -0.07]], 0.0075, 6))), 0.27, 1.5, 0.5),
  }),
};
function arms(upper, fore, x, y, len) { return Object.fromEntries([1, -1].flatMap((s) => [[s > 0 ? 'armR' : 'armL', [[s * x, y, 0], upper(s)]], [s > 0 ? 'foreR' : 'foreL', [[0, -len, 0], fore(s), s > 0 ? 'armR' : 'armL']]])); }
function legs(make, x, y) { return { legR: [[x, y, 0], make()], legL: [[-x, y, 0], make()] }; }

// Little lights in the dark: where the eyes are, on the head. The Foreman has none.
const EYES = { lodger: [[0.055, 0.2, -0.148, 0.008], [-0.06, 0.19, -0.148, 0.008]], matron: [[0, 0.15, -0.175, 0.011]], foreman: [], grub: [[-0.17, 0.19, -0.125, 0.009], [0.19, 0.17, -0.125, 0.009], [-0.25, 0.04, -0.125, 0.008], [0.25, 0.02, -0.125, 0.008]], mourner: [[0.036, 0.135, -0.224, 0.008], [-0.036, 0.135, -0.224, 0.008]] };
const built = {};

function hide(preset, textures) {
  const m = new THREE.MeshStandardMaterial({ color: 0x8c8c8c, vertexColors: true, map: textures.fabric, roughness: 0.62, emissive: 0x7affb0, emissiveIntensity: 0 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.tStrokes = { value: textures.strokes };
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tStrokes;')
      .replace('#include <color_fragment>', `vec3 cloth = mix(vec3(0.62), diffuseColor.rgb, 0.7) * 1.5;
        diffuseColor.rgb = vColor.rgb * cloth * mix(0.45, 1.1, smoothstep(0.1, 0.9, texture2D(tStrokes, vMapUv * 0.12).b));`)
      .replace('#include <opaque_fragment>', `vec2 strokes = texture2D(tStrokes, vMapUv * 0.5).rg; float lum = dot(outgoingLight, vec3(0.3, 0.6, 0.1));
        outgoingLight *= mix(1.0, 0.45 + 0.65 * strokes.r, 1.0 - smoothstep(0.02, 0.42, lum));
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'monster';
  return m;
}

const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));

export function createMonster(kind, preset) {
  const spec = (built[kind] ||= BUILD[kind]()), material = hide(preset, getTextures(preset)), glint = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const root = new THREE.Group(), body = new THREE.Group(), j = {};
  root.add(body);
  for (const [name, [at, geometry, parent]] of Object.entries(spec)) {
    const mesh = j[name] = new THREE.Mesh(geometry, material);
    mesh.position.set(...at); mesh.userData.at = at;
    mesh.castShadow = mesh.receiveShadow = true;
    (parent ? j[parent] : body).add(mesh);
  }
  const eyes = EYES[kind].map(([x, y, z, r]) => { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), glint); e.position.set(x, y, z); j.head.add(e); return e; });
  let bend = 0, stride = 0, chase = 0, dazed = 0, scream = 0, zap = 0, time = Math.random() * 50, yaw = null, gloat = 0, reachIn = 0, lurk = 0, watch = 0, reel = 0, stateFor = 0, wasState = '';

  return {
    root, material,
    update(m, dt) {
      dt = Math.min(dt, 0.05);
      const speed = m.speed;
      // Under the torch the Matron does not so much as breathe.
      const frozen = kind === 'matron' && speed < 0.05 && m.state === 'hunt';
      if (!frozen) time += dt;
      if (yaw === null) yaw = m.yaw;
      let turn = (m.yaw - yaw) % (Math.PI * 2); if (turn > Math.PI) turn -= Math.PI * 2; else if (turn < -Math.PI) turn += Math.PI * 2;
      yaw += turn * (1 - Math.exp(-12 * dt));
      chase = ease(chase, m.state === 'hunt' ? 1 : 0, 5, dt); dazed = ease(dazed, m.state === 'dazed' ? 1 : 0, 6, dt);
      scream = ease(scream, m.state === 'notice' || m.state === 'trapped' ? 1 : 0, 12, dt); gloat = ease(gloat, m.state === 'gloat' ? 1 : 0, 9, dt);
      if (m.state !== wasState) { wasState = m.state; stateFor = 0; }
      stateFor += dt;
      reachIn = ease(reachIn, m.state === 'reach' ? 1 : 0, 7, dt); lurk = ease(lurk, m.state === 'lurk' ? 1 : 0, 4, dt); reel = ease(reel, m.state === 'reel' ? 1 : 0, 12, dt);
      watch = ease(watch, m.state === 'stalk' && speed < 0.2 ? 1 : 0, 3, dt);
      zap = m.zapped ? 0.6 + 0.4 * Math.random() : ease(zap, 0, 14, dt);
      if (!frozen) stride += speed * dt * ({ foreman: 2.1, grub: 3.4, lodger: 2.0 }[kind] || 2.4);
      const s = Math.sin(stride), c = Math.cos(stride), go = Math.min(1, speed / 2), idle = Math.sin(time * 1.3), shake = zap * (Math.random() - 0.5) * 0.12 + scream * (Math.random() - 0.5) * 0.05;
      root.position.set(m.x + shake, m.y, m.z + shake);
      root.rotation.y = yaw;
      material.emissiveIntensity = zap * 0.35 + dazed * 0.05;
      for (const e of eyes) e.visible = m.state !== 'dazed';
      glint.color.setHex(['hunt', 'notice', 'reach', 'trapped'].includes(m.state) ? 0xff5030 : 0xd8ffc0);

      if (kind === 'grub') {
        for (let i = 0; i < 7; i++) {
          const seg = j[`seg${i}`], at = seg.userData.at, wave = Math.sin(stride * 1.6 - i * 0.9), up = Math.max(0, wave) * 0.13 * go;
          seg.position.set(Math.sin(stride * 0.5 - i * 0.55) * 0.13 * go, at[1] * (1 - dazed * 0.35) + up + Math.sin(time * 2 - i) * 0.008, at[2] * (1 + 0.06 * wave * go));
          seg.scale.set(1 + dazed * 0.25, 1 - dazed * 0.3 + up, 1);
        }
        j.head.position.set(Math.sin(stride * 0.5 + 0.8) * 0.13 * go, 0.36 + scream * 0.45 + chase * 0.1 - dazed * 0.16 + Math.max(0, s) * 0.08 * go, -0.72);
        j.head.position.y += lurk * (0.25 + Math.sin(time * 1.7) * 0.1) + reel * 0.2 + watch * 0.22;
        j.head.rotation.set(scream * 0.5 - chase * 0.05 + lurk * 0.35, Math.sin(time * 0.9) * 0.3 * (1 - chase), Math.sin(time * 7) * 0.06 * chase);
        j.head.scale.setScalar(1 + scream * 0.25 + gloat * 0.15 * Math.abs(Math.sin(time * 8)));
        return;
      }
      const heavy = kind === 'foreman', ghost = kind === 'mourner', skirt = kind === 'matron';
      body.position.y = ghost ? 0.22 + Math.sin(time * 1.1) * 0.08 : skirt ? 0 : Math.abs(c) * (heavy ? 0.09 : 0.05) * go;
      body.rotation.set(-0.16 * chase * (heavy ? 1.6 : 1) + dazed * (heavy ? 1.1 : 0.9) - scream * -0.12, 0, s * (heavy ? 0.13 : 0.05) * go + (skirt ? Math.sin(time * 0.7) * 0.03 : 0));
      body.position.y -= dazed * (ghost ? 0.2 : 0.1);
      j.head.rotation.set(-0.1 + scream * 0.35 - dazed * 0.4 + chase * 0.1, Math.sin(time * 0.5) * 0.5 * (1 - chase), (kind === 'lodger' ? Math.sin(time * 0.33) * 0.35 + chase * 0.25 : Math.sin(time * 0.6) * 0.12) + (chase + scream) * (Math.random() - 0.5) * 0.07 * (frozen ? 0 : 1));
      const reach = chase * (kind === 'lodger' ? 1.35 : ghost ? 1.3 : skirt ? 1.45 : 0.4) + scream * (heavy ? 2.4 : 1.2) + gloat * 0.9 * (1 + Math.sin(time * 9) * 0.3);
      j.armR.rotation.set(reach - s * 0.55 * go * (1 - chase * 0.6) + dazed * 0.8, 0, 0.12 + idle * 0.03 + scream * 0.5 + (heavy ? 0.14 : 0));
      j.armL.rotation.set(reach * 0.92 + s * 0.55 * go * (1 - chase * 0.6) + dazed * 0.6, 0, -0.12 - idle * 0.03 - scream * 0.5 - (heavy ? 0.14 : 0));
      j.foreR.rotation.x = 0.25 + chase * 0.3 + Math.sin(time * 3.1) * 0.05; j.foreL.rotation.x = 0.25 + chase * 0.25 + Math.cos(time * 2.7) * 0.05;
      // At a locker: bent over, face to the slats. Watching: dead still, head slowly going over.
      // Knocked back: arms wide.
      if (reachIn + lurk + watch + reel > 0.01) {
        const sniff = Math.sin(time * 3.4) * 0.03 * lurk, stoop = reachIn * (heavy ? 0.1 : 0.34) + lurk * 0.26;
        body.rotation.x += -stoop + reel * 0.5 + sniff; body.position.y -= stoop * 0.35;
        // Down and back a little, so its face, not its chest, is at the slats.
        const door = Math.max(lurk, reachIn), low = door * Math.max(0, j.head.userData.at[1] - 1.46);
        body.position.y -= low; body.position.z = door * 0.42;
        bend = low;
        if (reachIn > 0.01) { j.armR.rotation.x += reachIn * (1.25 + Math.sin(stateFor * 7) * 0.08); j.foreR.rotation.x += reachIn * (0.55 - Math.min(1, stateFor) * 0.7); j.armL.rotation.set(j.armL.rotation.x + reachIn * 2.1, 0, j.armL.rotation.z - reachIn * 0.35); }
        j.head.rotation.x += stoop * 0.8 + reel * 0.6; j.head.rotation.z += lurk * Math.sin(time * 0.9) * 0.5 + watch * Math.min(0.85, stateFor * 0.16) + reachIn * 0.45;
        j.head.rotation.y *= 1 - Math.max(watch, reachIn, lurk);
        j.armR.rotation.z += reel * 1.3 + lurk * 0.25; j.armL.rotation.z -= reel * 1.3 + lurk * 0.25;
      }
      if (reachIn + lurk < 0.01) { body.position.z = 0; bend = 0; }
      if (j.legR) { const big = heavy ? 0.6 : 0.75; j.legR.rotation.x = s * big * go + bend * 1.6; j.legL.rotation.x = -s * big * go + bend * 1.2; }
      if (ghost) j.torso.rotation.y = Math.sin(time * 0.4) * 0.3;
    },
    dispose() { root.removeFromParent(); material.dispose(); glint.dispose(); for (const e of eyes) e.geometry.dispose(); },
  };
}

// Keeps one model per monster in play.
export function createMonsters(scene, preset) {
  const now = new Map();
  return {
    now,
    // pull(id): how far one has been sucked into a catalyst (trap.js), or null.
    update(dt, list, pull = () => null) {
      for (const [id, m] of now) if (!list.some((o) => o.id === id)) { m.dispose(); now.delete(id); }
      for (const m of list) {
        if (!now.has(m.id)) { now.set(m.id, createMonster(m.kind, preset)); scene.add(now.get(m.id).root); }
        now.get(m.id).update(m, dt);
        const p = m.state === 'trapped' && pull(m.id);
        if (p) { // drawn out long and thin, spun, and down the hole
          const { root } = now.get(m.id), { k } = p, go = k ** 2.2, thin = (1 - go) ** 1.3 * (1 - 0.35 * Math.sin(k * Math.PI)), shake = Math.sin(k * 90) * 0.05 * (1 - k);
          root.position.set(m.x + (p.x - m.x) * go + shake, m.y + Math.sin(Math.min(1, k * 1.5) * Math.PI) * 0.35 + (p.y - m.y) * go, m.z + (p.z - m.z) * go);
          root.scale.set(Math.max(0.02, thin), Math.max(0.02, (1 - go) * (1 + 0.55 * Math.sin(k * Math.PI))), Math.max(0.02, thin));
          root.rotation.y += k * k * 19;
        }
      }
    },
  };
}
