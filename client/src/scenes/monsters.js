// The monsters. Their bodies are sculpted by tools/sculpt.mjs and loaded from public/monsters;
// here they get skin, a skeleton, and a way of moving: each has its own walk, and its own way of
// holding still. Seen for the first time, the Matron tears her bandages off and the Sister her
// veil. They keep their eyes on you: the head follows wherever you go (gaze).
import * as THREE from 'three';
import { getTextures } from './textures.js';
import { shadowed } from '../core/shadowed.js';
import { lit } from './gi.js';

export const KINDS = ['lodger', 'matron', 'nun', 'foghorn', 'grub', 'dweller', 'wendigo', 'mascot', 'rerun', 'exhibit', 'clown', 'yeti', 'stowaway', 'landlord'];
// Little lights in the dark, on the head: x, y, z where it stands, size.
const EYES = {
  lodger: [[0.046, 2.156, -0.1235, 0.0052], [-0.046, 2.156, -0.1235, 0.0052]], matron: [[0.043, 1.849, -0.128, 0.0055]], nun: [[0.036, 1.883, -0.1235, 0.004], [-0.036, 1.883, -0.1235, 0.004]], foghorn: [[0.006, 2.168, -0.113, 0.006]], rerun: [[0.031, 1.653, -0.1235, 0.0032]], exhibit: [[0.058, 1.95, -0.648, 0.0045], [-0.058, 1.95, -0.648, 0.0045]],
  grub: [[-0.0989, 0.4644, -0.6209, 0.006], [0.1032, 0.4558, -0.6209, 0.0069], [-0.1591, 0.4076, -0.6321, 0.0043], [0.1677, 0.3956, -0.6381, 0.0043]], mascot: [[0.071, 2.212, -0.1805, 0.0028], [-0.072, 2.206, -0.1805, 0.0028]], dweller: [[0.046, 1.91, -0.112, 0.0155], [-0.046, 1.91, -0.112, 0.0155]], wendigo: [[0.085, 2.131, -0.556, 0.0085], [-0.085, 2.131, -0.556, 0.0085]],
  clown: [[0.0425, 1.9155, -0.1185, 0.0026], [-0.0415, 1.9155, -0.1185, 0.0026]], yeti: [[0.0495, 2.148, -0.3335, 0.0032], [-0.0465, 2.148, -0.3335, 0.0032]], stowaway: [], landlord: [[0.0635, 2.158, -0.2045, 0.0085], [-0.0635, 2.158, -0.2045, 0.0085]],
};
const RIP = { grab: 0.32, tear: 0.62, drop: 0.95, gone: 7 }; // s from first seeing you; the sound is timed to grab

// ---- Loading ----
const files = {};
function load(kind) {
  return (files[kind] ||= fetch(`${import.meta.env?.BASE_URL ?? '/client/public/'}monsters/${kind}.bin`).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); }).then((buf) => {
    const size = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, size))), from = 4 + size, layers = {};
    for (const l of head.layers) {
      const q = new Uint16Array(buf, from + l.pos, l.count * 4), p = new Float32Array(l.count * 3);
      for (let i = 0; i < l.count; i++) for (let a = 0; a < 3; a++) p[i * 3 + a] = l.lo[a] + (q[i * 4 + a] / 65535) * l.size;
      const near = new THREE.BufferGeometry(), far = new THREE.BufferGeometry(), shared = {
        position: new THREE.BufferAttribute(p, 3), normal: new THREE.BufferAttribute(new Int8Array(buf, from + l.nor, l.count * 4), 4, true), color: new THREE.BufferAttribute(new Uint8Array(buf, from + l.col, l.count * 4), 4, true),
        skinIndex: new THREE.BufferAttribute(new Uint8Array(buf, from + l.skinI, l.count * 4), 4), skinWeight: new THREE.BufferAttribute(new Uint8Array(buf, from + l.skinW, l.count * 4), 4, true),
      };
      for (const g of [near, far]) for (const [n, a] of Object.entries(shared)) g.setAttribute(n, a);
      near.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, from + l.index, l.indices), 1)); far.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, from + l.far, l.fars), 1));
      layers[l.name] = { near, far };
    }
    return { bones: head.bones, layers };
  }).catch((e) => { delete files[kind]; throw e; }));
}
export const loadMonsters = () => Promise.all(KINDS.map(load));

function hide(preset) {
  getTextures(preset); // the pencil strokes
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: 0xff8a40, emissiveIntensity: 0 });
  return lit(m, 'monster', (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <color_fragment>', `vec2 grimeAt = abs( vRestN.x ) > abs( vRestN.z ) ? vRest.zy : vRest.xy;
        float grime = texture2D( tStrokes, grimeAt * 0.7 ).b, pores = texture2D( tStrokes, grimeAt * 3.1 ).a;
        diffuseColor.rgb = pow( clamp( vColor.rgb, 0.0, 1.0 ), vec3( 2.2 ) ) * mix( 0.36, 0.8, smoothstep( 0.1, 0.9, grime ) ) * mix( 0.8, 1.12, pores );`)
      // Alpha is how wet it is.
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( 0.95, 0.2, clamp( vColor.a, 0.0, 1.0 ) * mix( 0.7, 1.0, pores ) );');
  }, { rest: true });
}

// The glow round two red eyes. Not a light: it only lies over the picture.
let glowMap = null;
function redGlow() {
  if (!glowMap) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,60,30,0.9)'); q.addColorStop(0.25, 'rgba(255,20,8,0.4)'); q.addColorStop(1, 'rgba(255,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); glowMap = new THREE.CanvasTexture(c); glowMap.colorSpace = THREE.SRGBColorSpace; }
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true }));
}
const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)), clamp = (v) => Math.max(0, Math.min(1, v)), glide = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const V = () => new THREE.Vector3(), a1 = V(), a2 = V(), a3 = V(), a4 = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
// Puts a hand on a place (in the chest's own space), the elbow out to the side. by: 0..1 how much.
function place(arm, fore, hand, to, side, by) {
  const A = a1.copy(fore.position).length(), palm = 0.07, B = hand.position.length() + palm, d = a2.copy(to).sub(arm.position), far = Math.min(d.length(), (A + B) * 0.995); d.normalize();
  const along = (A * A - B * B + far * far) / (2 * far), out = Math.sqrt(Math.max(0, A * A - along * along));
  a3.set(side * 0.9, -0.55, 0.1); a3.addScaledVector(d, -a3.dot(d)).normalize();
  const elbow = a4.copy(d).multiplyScalar(along).addScaledVector(a3, out), rest = a3.copy(fore.position).normalize();
  q1.setFromUnitVectors(rest, a1.copy(elbow).normalize());
  a2.copy(d).multiplyScalar(far).sub(elbow).applyQuaternion(q2.copy(q1).invert()).normalize();
  q2.setFromUnitVectors(a3.copy(hand.position).normalize(), a2);
  arm.quaternion.slerp(q1, by); fore.quaternion.slerp(q2, by);
}

export function createMonster(kind, preset) {
  const material = hide(preset), glint = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: kind !== 'dweller' && kind !== 'landlord' }), root = new THREE.Group(), body = new THREE.Group(), j = {}, eyes = [];
  root.add(body);
  // The girl is drawn only as far as she is out of the television.
  const glass = kind === 'rerun' ? new THREE.Plane(new THREE.Vector3(0, 1, 0), 100) : null; if (glass) material.clippingPlanes = [glass];
  let gone = false, wrap = null, at = {}, skeleton = null;
  const setUp = ({ bones, layers }) => {
    if (gone) return;
    for (const [name, , x, y, z] of bones) { j[name] = new THREE.Bone(); j[name].name = name; at[name] = new THREE.Vector3(x, y, z); }
    for (const [name, up] of bones) { const b = j[name]; b.position.copy(at[name]); if (up) b.position.sub(at[up]); b.userData.at = b.position.clone(); (up ? j[up] : body).add(b); }
    // Where the bones are at rest, whatever the monster is doing by the time this arrives.
    skeleton = new THREE.Skeleton(bones.map(([n]) => j[n]), bones.map(([n]) => new THREE.Matrix4().makeTranslation(-at[n].x, -at[n].y, -at[n].z)));
    const lod = new THREE.LOD();
    for (const [size, from] of preset.rich ? [['near', 0], ['far', 11]] : [['near', 0], ['far', 4]]) {
      const mesh = new THREE.SkinnedMesh(layers.body[size], material); mesh.bind(skeleton, new THREE.Matrix4()); mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, kind === 'grub' ? 0.7 : 0), 2.4);
      mesh.castShadow = mesh.receiveShadow = true; lod.addLevel(shadowed(mesh, { lamps: false }), from, 0.1);
    }
    root.add(lod);
    if (layers.wrap) { // hangs on the head until it is torn off
      wrap = new THREE.Group(); const mesh = new THREE.Mesh(layers.wrap[preset.rich ? 'near' : 'far'], material); mesh.position.copy(at.head).negate(); mesh.castShadow = true; wrap.add(shadowed(mesh, { lamps: false }));
      if (bareFor > RIP.gone) wrap.visible = false; j.head.add(wrap);
    }
    for (const [x, y, z, r] of EYES[kind]) { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), glint); e.position.set(x, y, z).sub(at.head); j.head.add(e); eyes.push(e); if (kind === 'dweller' || kind === 'landlord') { const g = redGlow(); g.scale.setScalar(kind === 'dweller' ? 0.085 : 0.06); g.position.z = -0.035; e.add(g); } }
  };
  let bend = 0, stride = 0, chase = 0, dazed = 0, scream = 0, caged = 0, zap = 0, time = Math.random() * 50, yaw = null, gloat = 0, reachIn = 0, lurk = 0, watch = 0, reel = 0, stateFor = 0, wasState = '', sway = 0, lean = 0, go = 0, creep = 0, wind = 0, rush = 0, greet = 0, loom = 0, crawl = 0, still_ = false, lookX = 0, lookY = 0, held_ = 0, long = 0, bounce = 0, spread = 0;
  let bareFor = -1; const fall = V(), held = V();
  load(kind).then(setUp).catch((e) => console.warn(`monster ${kind} did not load`, e.message));

  // The bandages: held to her face, dragged down and out by the hand, let go, on the floor.
  function ripping(dt) {
    const t = bareFor;
    if (wrap.parent === j.head && t > RIP.grab) {
      root.updateMatrixWorld(true); root.attach(wrap); held.copy(wrap.position); fall.set(0.9, 0.5, -1.1);
    }
    if (wrap.parent !== root) return;
    if (t < RIP.drop) { // follows the hand, stretching off the face
      j.handR.getWorldPosition(a1); root.worldToLocal(a1); a1.y -= 0.02;
      const k = glide(RIP.grab, RIP.tear, t); wrap.position.lerpVectors(held, a1, k);
      wrap.scale.set(1 - k * 0.5, 1 + Math.sin(k * Math.PI) * 0.55 + k * 0.15, 1 - k * 0.45); wrap.rotation.z = -k * 1.5; wrap.rotation.x = k * 0.8;
    } else if (wrap.position.y > 0.05) { fall.y -= 9.8 * dt; wrap.position.addScaledVector(fall, dt); fall.x *= 0.98; wrap.rotation.x += dt * 3; wrap.scale.y = ease(wrap.scale.y, 0.7, 4, dt); if (wrap.position.y <= 0.05) { wrap.position.y = 0.05; wrap.scale.set(1.15, 0.3, 1.1); wrap.rotation.set(0, wrap.rotation.y, 0); } }
    if (t > RIP.gone) wrap.visible = false;
  }

  return {
    root, material,
    get bare() { return bareFor >= 0; },
    // Where its face is right now, in the world. False while it has no body yet.
    face(into) { if (!j.head) return false; const e = EYES[kind]; j.head.updateWorldMatrix(true, false); if (e.length) into.set(0, e.reduce((n, o) => n + o[1], 0) / e.length - 0.06, e[0][2]).sub(at.head); else into.set(0, 0.06, -0.16); return j.head.localToWorld(into); },
    // eye: where you are looking from. Returns whether it has a body yet.
    update(m, dt, eye = null) {
      dt = Math.min(dt, 0.05);
      const { speed } = m, hunting = ['hunt', 'charge', 'return', 'snared'].includes(m.state), after = hunting || ['notice', 'windup', 'gloat'].includes(m.state);
      if (m.y < -10) { root.visible = false; yaw = null; wasState = m.state; stateFor = 0; return !!j.head; } root.visible = true;
      // Being looked at. The first moment it takes its pose, and after that nothing moves at all.
      const freeze = m.frozen && !m.zapped && !['dazed', 'trapped', 'reel'].includes(m.state);
      if (freeze && still_ && j.head) { root.position.set(m.x, m.y, m.z); return true; }
      if (freeze) { const near = eye ? Math.hypot(eye.x - m.x, eye.z - m.z) : 9; yaw = m.yaw; go = lean = 0; chase = loom = after ? 1 : 0; greet = after ? 0 : 1; if (after && near < 5) stride = 0.9; dt = 1; }
      still_ = freeze && !!j.head;
      time += freeze ? 0 : dt;
      if (!freeze) { loom = ease(loom, m.state === 'boo' || m.state === 'taunt' ? 1 : 0, m.state === 'boo' ? 2 : 6, dt); greet = ease(greet, 0, 9, dt); }
      if (yaw === null) yaw = m.yaw;
      let turn = (m.yaw - yaw) % (Math.PI * 2); if (turn > Math.PI) turn -= Math.PI * 2; else if (turn < -Math.PI) turn += Math.PI * 2;
      yaw += turn * (1 - Math.exp(-12 * dt));
      if (m.state !== wasState) { if ((kind === 'matron' || kind === 'nun') && bareFor < 0) { if (m.state === 'notice') bareFor = 0; else if (hunting || m.state === 'gloat') bareFor = 99; } wasState = m.state; stateFor = 0; }
      if (!freeze) stateFor += dt; if (bareFor >= 0) bareFor += dt;
      chase = ease(chase, hunting ? 1 : 0, 5, dt); dazed = ease(dazed, m.state === 'dazed' ? 1 : 0, 6, dt);
      scream = ease(scream, m.state === 'notice' || m.state === 'trapped' || m.state === 'scare' ? 1 : m.state === 'snared' ? Math.max(0, Math.sin(time * 2.1)) : 0, m.state === 'scare' ? 26 : 12, dt); gloat = ease(gloat, m.state === 'gloat' ? 1 : 0, 9, dt);
      reachIn = ease(reachIn, m.state === 'reach' ? 1 : 0, 7, dt); lurk = ease(lurk, m.state === 'lurk' ? 1 : 0, 4, dt); reel = ease(reel, m.state === 'reel' ? 1 : 0, 12, dt);
      caged = ease(caged, m.state === 'trapped' ? 1 : 0, 9, dt);
      watch = ease(watch, (m.state === 'stalk' && speed < 0.2) || m.state === 'boo' || m.state === 'taunt' ? 1 : 0, 3, dt);
      zap = m.zapped ? 0.6 + 0.4 * Math.random() : ease(zap, 0, 14, dt);
      creep = ease(creep, m.state === 'creep' ? 1 : m.state === 'prowl' ? 0.45 : 0, 5, dt); wind = ease(wind, m.state === 'windup' ? 1 : 0, 11, dt); rush = ease(rush, m.state === 'charge' ? 1 : 0, 9, dt);
      const horn = kind === 'foghorn', bear = kind === 'mascot', girl = kind === 'rerun', dino = kind === 'exhibit', jolly = kind === 'clown', ape = kind === 'yeti', alien = kind === 'stowaway', lord = kind === 'landlord', heavy = horn || bear || ape, dark = kind === 'dweller', creeps = dark || alien, stag = kind === 'wendigo', skirt = kind === 'matron' || kind === 'nun' || kind === 'rerun', tall = kind === 'lodger';
      // How far the legs swing, and from that how often, so the feet stay where they are put down.
      const hurry = clamp((speed - 2.5) / 4.5), reachOf = 0.4 + 0.32 * hurry; long ||= j.legR ? at.legR.y - at.footR.y : 0;
      if (!freeze) stride += speed * dt * (long ? (Math.PI / (2 * long * Math.sin(reachOf))) * 0.94 : kind === 'grub' ? 3.4 : 2.4); go = freeze ? (after ? 0.8 : 0) : ease(go, Math.min(1, speed / 1.4), 10, dt); sway = ease(sway, turn / Math.max(dt, 0.004), 5, dt); lean = ease(lean, speed, 4, dt);
      // The one in the tunnels goes on all fours, and stands up when it has you.
      if (creeps) crawl = ease(crawl, ['notice', 'boo', 'scare', 'taunt', 'trapped', 'reach', 'lurk', 'reel', 'gloat'].includes(m.state) ? 0 : 1, m.state === 'notice' ? 5 : 7, dt);
      const s = Math.sin(stride), c = Math.cos(stride), idle = Math.sin(time * 1.3), jolt = () => Math.random() - 0.5, shake = zap * jolt() * 0.12 + scream * jolt() * 0.04 + (m.state === 'snared' ? Math.sin(time * 9) * 0.05 : 0);
      // Its eyes stay on you, whatever the rest of it is doing.
      const wants = eye && (after || creep > 0.2 || ['stalk', 'emerge', 'reach', 'lurk', 'boo', 'scare', 'taunt'].includes(m.state) || (freeze && after)), spin = wants ? Math.atan2(-(eye.x - m.x), -(eye.z - m.z)) - yaw : 0, gazeTo = Math.atan2(Math.sin(spin), Math.cos(spin)), seenBy = wants && Math.abs(gazeTo) < 2 ? 1 : 0;
      lookY = ease(lookY, seenBy * Math.max(-1.15, Math.min(1.15, gazeTo)), 9, dt); lookX = ease(lookX, seenBy && at.head ? Math.max(-0.6, Math.min(0.5, Math.atan2(eye.y - m.y - at.head.y, Math.max(0.6, Math.hypot(eye.x - m.x, eye.z - m.z))))) : 0, 9, dt); held_ = ease(held_, seenBy, 6, dt);
      root.position.set(m.x + shake, m.y, m.z + shake); root.rotation.set(0, yaw, 0);
      material.emissiveIntensity = zap * 0.22 + dazed * 0.03;
      glint.color.setHex(['hunt', 'notice', 'scare', 'reach', 'trapped', 'windup', 'charge'].includes(m.state) && !bear ? 0xff5030 : 0xd8ffc0); if (dark) glint.color.setHex(0xff1408); if (lord) glint.color.setHex(hunting || m.state === 'scare' ? 0xff3a08 : 0xffa018);
      if (!j.head) return false;
      for (const e of eyes) e.visible = m.state !== 'dazed';
      // Far off they are all you see of it.
      if ((dark || lord) && eye) { const far = Math.max(1, Math.min(2.6, Math.hypot(eye.x - m.x, eye.z - m.z) * 0.2)); for (const e of eyes) e.scale.setScalar(far); }

      if (kind === 'grub') {
        for (let i = 0; i < 7; i++) {
          const seg = j[`seg${i}`], home = seg.userData.at, wave = Math.sin(stride * 1.6 - i * 0.9), up = Math.max(0, wave) * 0.1 * go, breath = Math.sin(time * 2 - i * 0.8) * 0.02;
          seg.position.set(Math.sin(stride * 0.5 - i * 0.55) * 0.13 * go, home.y * (1 - dazed * 0.3) + up, home.z * (1 + 0.06 * wave * go));
          seg.rotation.set(Math.cos(stride * 1.6 - i * 0.9) * 0.1 * go - (i < 2 ? scream * 0.35 : 0), Math.cos(stride * 0.5 - i * 0.55) * 0.12 * go, jolt() * zap * 0.2);
          seg.scale.set(1 + dazed * 0.22 + breath, 1 - dazed * 0.25 + breath + up * 0.6, 1);
          for (const [side, S] of [[1, 'R'], [-1, 'L']]) { const f = j[`foot${S}${i}`]; if (!f) continue; const p = stride * 1.6 - i * 0.9 + (side > 0 ? 0 : 2.6); f.rotation.set(Math.sin(p) * 0.55 * go, 0, side * (Math.max(0, Math.cos(p)) * 0.4 * go + dazed * 0.7 + scream * (0.3 + Math.sin(time * 30 + i) * 0.1))); }
        }
        const h = j.head.userData.at;
        j.head.position.set(Math.sin(stride * 0.5 + 0.8) * 0.13 * go, h.y + scream * 0.36 + chase * 0.08 - dazed * 0.16 + Math.max(0, s) * 0.08 * go + lurk * (0.25 + Math.sin(time * 1.7) * 0.1) + reel * 0.2 + watch * 0.22, h.z - scream * 0.05);
        j.head.rotation.set(scream * 0.4 - chase * 0.05 + lurk * 0.35, Math.sin(time * 0.9) * 0.3 * (1 - chase), Math.sin(time * 7) * 0.06 * chase);
        j.head.scale.setScalar(1 + scream * 0.22 + gloat * 0.15 * Math.abs(Math.sin(time * 8)));
        j.jaw.position.y = j.jaw.userData.at.y - scream * 0.05 - chase * (0.02 + Math.abs(Math.sin(time * 9)) * 0.03);
        return true;
      }

      // ---- Those on two legs, or none ----
      const { hips, torso, chest, neck, head, jaw, armR, armL, foreR, foreL, handR, handL, gripR, gripL } = j, still = 1 - chase, off = go * (1 - chase * 0.5);
      body.position.set(0, 0, 0);
      // At a locker: bent over, face to the slats, down and back a little so its chest is not in the door.
      const door = Math.max(lurk, reachIn), low = door * Math.max(0, at.head.y - 1.46), stoop = reachIn * (heavy ? 0.1 : 0.34) + lurk * 0.26 + Math.sin(time * 3.4) * 0.03 * lurk;
      body.position.z = door * 0.42; bend = low;
      const drop = low + crawl * 0.4 + creep * (1 - crawl) * (tall ? 0.34 : 0.2) + hurry * go * (heavy ? 0.05 : 0.09) + wind * 0.2 + dazed * (heavy ? 0.3 : tall ? 0.42 : 0.12) + scream * (tall || heavy ? 0.06 : 0);
      // Weight goes down on each step and rolls over the leg it is on; the back turns against the hips.
      const bob = (j.legR ? (Math.abs(c) - 0.5) * (heavy ? 0.075 : 0.05) * go : 0);
      hips.position.copy(hips.userData.at); hips.position.y += bob - drop; hips.position.x = c * (heavy ? 0.06 : 0.025) * go;
      hips.rotation.set(0, -s * 0.12 * off, c * (heavy ? 0.07 : 0.035) * go);
      const fold = -0.1 * chase * (heavy ? 2 : 1) - lean * 0.026 - creep * 0.34 - wind * (dino ? 0.3 : 0.2) - rush * 0.22 - loom * 0.24 + greet * 0.05 - dazed * 0.42 * (1 - crawl) - crawl * 0.66 + scream * 0.13 - stoop * 0.55 + reel * 0.28;
      torso.rotation.set(fold, s * 0.12 * off + sway * -0.02, -c * 0.04 * go + (skirt ? Math.sin(time * 0.7) * 0.03 : 0) + dazed * Math.sin(time * 1.1) * 0.06);
      chest.rotation.set(fold * 0.8 + idle * 0.012, s * 0.12 * off, (tall ? Math.sin(time * 0.33) * 0.07 * still : 0) - c * 0.03 * go);
      const breath = 1 + idle * 0.012 + scream * 0.04; chest.scale.set(breath, 1, breath);
      if (neck) neck.rotation.set(-fold * 0.5 - chase * 0.12, 0, 0);
      const tick = tall ? Math.max(0, Math.sin(time * 0.9) - 0.93) * 7 : 0; // now and then its head goes over with a snap
      head.rotation.set(-fold * (dino ? 1.2 : 1.7) * (1 - held_ * 0.1) + lookX * held_ - wind * 0.3 - greet * 0.12 + scream * (creeps || m.state === 'scare' ? 0 : 0.3) - dazed * 0.9 + reel * 0.5 + stoop * 0.35 + (chase + scream) * jolt() * 0.03 * (freeze ? 0 : 1), lookY * (dino ? 0.6 : 1) + Math.sin(time * 0.5) * 0.5 * still * (1 - Math.max(watch, reachIn, lurk, held_, greet)), (tall ? Math.sin(time * 0.33) * 0.3 * still + tick * 0.5 + chase * 0.2 : Math.sin(time * 0.6) * 0.12 * still) + lurk * Math.sin(time * 0.9) * 0.5 + watch * Math.min(0.85, stateFor * 0.16) + reachIn * 0.45 + loom * 0.34 + greet * 0.16 + creep * 0.2 * Math.sin(time * 0.8) + (chase + scream) * jolt() * 0.05 * (freeze ? 0 : 1));
      const open = stag ? 0.36 : jolly ? 0.62 : tall || dino || creeps || ape ? 0.42 : bear ? 0.46 : skirt ? 0.5 : 0.3, chew = chase * (0.35 + 0.3 * Math.sin(time * 11)) + gloat * (0.5 + 0.5 * Math.sin(time * 16));
      jaw.rotation.x = -(loom * 0.2 + rush * open + scream * open + open * chew * 0.7 + dazed * 0.25 + lurk * 0.12 + (tall ? 0.03 + Math.sin(time * 1.9) * 0.03 : 0)); jaw.rotation.z = Math.sin(time * 2.3) * 0.04 + dazed * 0.15;

      const reach = chase * (tall || jolly ? 1.35 : stag || lord ? 1.15 : ape ? 1.0 : skirt ? 1.4 : bear ? 1.25 : dino ? 0.7 : 0.55) * (1 - rush * 1.5) - wind * 0.7 + creep * 0.75 + scream * (horn ? 0.35 : bear ? 1.5 : 0.75) + gloat * 0.9 * (1 + Math.sin(time * 9) * 0.3), swing = s * 0.5 * go * (1 - chase * 0.6), wide = scream * (horn ? 0.95 : 0.55) + loom * 0.5 + wind * 0.45 + (heavy ? 0.06 : 0) + reel * 1.2 + lurk * 0.2;
      // Each arm on its own time, so nothing about it is a march.
      armR.rotation.set(reach * (1 + Math.sin(time * 2.1) * 0.05 * chase) - swing + dazed * 0.35 - fold * 0.8, 0, 0.05 + idle * 0.03 + wide);
      armL.rotation.set(reach * (0.9 + Math.sin(time * 2.7 + 1) * 0.07 * chase) + swing + dazed * 0.25 - fold * 0.8, 0, -0.05 - idle * 0.03 - wide);
      foreR.rotation.set(0.16 + chase * 0.3 + Math.max(0, -s) * 0.3 * off + Math.sin(time * 3.1) * 0.06 + scream * 0.7, 0, 0); foreL.rotation.set(0.16 + chase * 0.2 + Math.max(0, s) * 0.3 * off + Math.cos(time * 2.7) * 0.06 + scream * 0.6, 0, 0);
      const flat = clamp(reach) * 1.35, claw = zap * jolt() * 0.8 - scream * 0.35 - chase * 0.12;
      handR.rotation.set(chase * 0.45 - dazed * 0.2, flat, Math.sin(time * 1.7) * 0.08); handL.rotation.set(chase * 0.5 - dazed * 0.2, -flat, Math.sin(time * 1.5 + 2) * 0.08);
      if (gripR) gripR.rotation.z = -(0.22 + claw + gloat * 0.7 + Math.max(0, Math.sin(time * 4.3)) * 0.2 * (1 - scream)); if (gripL) gripL.rotation.z = 0.22 + claw + gloat * 0.7 + Math.max(0, Math.sin(time * 3.7 + 1)) * 0.2 * (1 - scream);
      // In a cage there is no room: hands up against the bars, hammering.
      if (caged > 0.01) for (const [arm, fore, q] of [[armR, foreR, 1], [armL, foreL, -1]]) { arm.rotation.x += (0.75 + Math.sin(time * 26 + q) * 0.12 - arm.rotation.x) * caged; arm.rotation.z += (q * -0.06 - arm.rotation.z) * caged; fore.rotation.x += (1.55 + Math.sin(time * 26 + q) * 0.25 - fore.rotation.x) * caged; }
      if (reachIn > 0.01) { armR.rotation.x += reachIn * (1.25 + Math.sin(stateFor * 7) * 0.08); foreR.rotation.x += reachIn * (0.5 - Math.min(1, stateFor) * 0.65); armL.rotation.x += reachIn * 2.0; armL.rotation.z -= reachIn * 0.35; }

      if (j.legR) for (const [S, side] of [['R', 1], ['L', -1]]) {
        const p = side * s, lift = Math.max(0, side * c), leg = j[`leg${S}`], shin = j[`shin${S}`], foot = j[`foot${S}`];
        // Sinking: thigh forward, shin back, sole flat.
        const sink = Math.acos(clamp(1 - Math.max(0, drop - bob * 0.5) / long)), step = p * reachOf * go, knee = lift * (heavy ? 0.7 : 0.85 + 0.7 * hurry) * go;
        leg.rotation.set(sink + step + knee * 0.45, side * 0.05, side * (dazed * 0.12 + scream * 0.05) - hips.rotation.z); shin.rotation.set(-sink * 2 - knee, 0, 0); foot.rotation.set(sink - step + knee * 0.55 - Math.max(0, -p) * 0.2 * go, 0, 0);
      }
      // However deep it bends, its soles stay on the floor.
      if (jolly || ape || alien || lord) { hips.updateMatrix(); let low_ = 9; for (const S of ['R', 'L']) { const leg = j[`leg${S}`], shin = j[`shin${S}`], foot = j[`foot${S}`]; for (const b of [leg, shin]) b.updateMatrix(); low_ = Math.min(low_, a1.copy(foot.position).applyMatrix4(shin.matrix).applyMatrix4(leg.matrix).applyMatrix4(hips.matrix).y); } body.position.y = Math.max(-0.5, Math.min(0.2, at.footR.y - low_)); }
      if (j.skirt) { j.skirt.rotation.set(-lean * 0.045 - torso.rotation.x * 0.2 + Math.sin(time * 1.2) * 0.02, -sway * 0.05 + s * 0.1 * go, s * 0.05 * go); j.hem.rotation.set(-lean * 0.06 + Math.sin(time * 1.2 - 0.9) * 0.025, -sway * 0.07, Math.sin(stride - 0.9) * 0.07 * go); }
      // Hands on the ground, one after the other, elbows higher than its back.
      if (crawl > 0.01) {
        root.updateMatrixWorld(true);
        for (const [arm, fore, hand_, q, p] of [[armR, foreR, handR, 1, stride], [armL, foreL, handL, -1, stride + Math.PI]]) {
          target.set(q * (0.36 - 0.06 * go), 0.09 + Math.max(0, Math.cos(p)) * 0.17 * go, -0.62 - Math.sin(p) * 0.34 * go); root.localToWorld(target); chest.worldToLocal(target);
          place(arm, fore, hand_, target, q, crawl); hand_.rotation.set(-0.5 * crawl, 0, 0);
        }
      }
      // Suddenly it is in front of your face.
      if (wrap && bareFor < 0) wrap.visible = m.state !== 'scare'; // no veil: only the face
      if (m.state === 'scare') body.position.z = -Math.max(0.35, (eye ? Math.hypot(eye.x - m.x, eye.z - m.z) : 1.6) - 0.95) * glide(0, 0.11, stateFor);
      if (jolly) { // everything above the ruff is on a spring
        const pop = m.state === 'emerge' ? 1 : m.state === 'scare' || m.state === 'notice' ? 0.8 : 0, ring = pop * Math.exp(-stateFor * 2.6) * Math.cos(stateFor * 23);
        bounce = ease(bounce, (pop ? 0.35 : 0) + chase * 0.25 + caged * -0.3, 8, dt); const long_ = 1 + bounce + ring * 0.9 + Math.abs(c) * go * 0.1 + Math.sin(time * 2.2) * 0.02;
        neck.scale.y = Math.max(0.55, long_); head.scale.y = 1 / neck.scale.y; head.rotation.z += Math.sin(stride - 0.8) * 0.16 * go + ring * 0.25; neck.rotation.z = Math.sin(stride - 0.4) * 0.12 * go;
        if (m.state === 'emerge') { const k = 1 - glide(0, 0.35, stateFor); body.scale.set(1 - k * 0.35, 1 - k * 0.5, 1 - k * 0.35); armR.rotation.z += 1.3 * (1 - k); armL.rotation.z -= 1.3 * (1 - k); } else body.scale.setScalar(1);
      }
      if (alien) { // the face opens down the middle
        const gape = clamp(scream * 1.05 + chase * (0.35 + 0.25 * Math.sin(time * 9)) + gloat * (0.6 + 0.4 * Math.sin(time * 15)) + loom * 0.35 + reachIn * 0.7 + lurk * 0.3 + 0.05 + 0.05 * Math.sin(time * 1.7)) * 0.95;
        j.flapR.rotation.y = -gape; j.flapL.rotation.y = gape; head.rotation.z += Math.max(0, Math.sin(time * 0.8) - 0.8) * 2.2 * still; // listening
        for (let i = 0; i < 3; i++) j[`tail${i}`].rotation.set(-(i ? 0.1 : 0.2) * chase - crawl * (i ? 0.08 : 0.1) + Math.sin(stride - i * 0.8) * 0.06 * go, Math.sin(time * 1.6 - i * 0.9) * (0.16 + scream * 0.2) - s * 0.1 * go, 0);
      }
      if (lord) { // folded like a coat, until he wants to look bigger
        spread = ease(spread, m.state === 'trapped' ? 0 : ['notice', 'scare', 'windup', 'gloat'].includes(m.state) ? 1 : hunting ? 0.45 : ['boo', 'taunt'].includes(m.state) ? 0.7 : 0, m.state === 'scare' ? 18 : 5, dt);
        for (const [w, q] of [[j.wingR, 1], [j.wingL, -1]]) w.rotation.set(-fold * 0.5 - Math.sin(time * 1.1) * 0.02, q * (-0.75 + spread * 0.95 + Math.sin(time * (hunting ? 6 : 1.3)) * (0.03 + 0.07 * chase)), q * (spread * 0.28 - 0.12));
      }
      // He waves. He always has.
      if (greet > 0.01) { armR.rotation.x += (2.35 - armR.rotation.x) * greet; armR.rotation.z += (0.5 - armR.rotation.z) * greet; foreR.rotation.x += (0.5 - foreR.rotation.x) * greet; handR.rotation.y += (0.1 - handR.rotation.y) * greet; armL.rotation.x += (0.5 - armL.rotation.x) * greet; foreL.rotation.x += (1.3 - foreL.rotation.x) * greet; }
      if (dino) { // the tail balances what the head does
        for (let i = 0; i < 3; i++) j[`tail${i}`].rotation.set((i ? 0.06 : 0.1) * chase + rush * 0.12 + wind * 0.2 - fold * (i ? 0 : 0.9) + Math.sin(stride * 2 - i * 0.8) * 0.05 * go, sway * 0.05 + Math.sin(time * 1.4 - i * 0.7) * (0.1 + wind * 0.25) - s * 0.12 * go - lookY * 0.12, 0);
        if (wind > 0.01) { const scrape = Math.sin(stateFor * 17); j.legR.rotation.x += wind * (0.25 + scrape * 0.3); j.shinR.rotation.x -= wind * (0.3 + Math.max(0, scrape) * 0.5); }
      }
      if (girl) {
        // Out of the glass on her hands, down onto the floor, and up again the wrong way: the head last.
        const out = m.state === 'emerge' ? clamp(stateFor / 2.1) : 1, flatness = 1 - glide(0.55, 0.98, out), hop = Math.round(stateFor * 7) / 7;
        if (flatness > 0) {
          const pull = Math.sin(hop * 5.2), drop_ = glide(0.12, 0.45, out);
          body.rotation.x = -1.45 * flatness; body.position.y = (0.78 - drop_ * 0.6) * flatness; body.position.z = 1.55 * (1 - glide(0, 0.62, out)) + 0.3 * flatness;
          armR.rotation.set((2.75 + pull * 0.45) * flatness, 0, 0.35 * flatness); armL.rotation.set((2.75 - pull * 0.45) * flatness, 0, -0.35 * flatness); foreR.rotation.x = 0.35 - pull * 0.3; foreL.rotation.x = 0.35 + pull * 0.3;
          head.rotation.set(0.95 * flatness * glide(0.2, 0.4, out) - 0.7 * (1 - flatness) * (1 - glide(0.9, 1, out)), 0, Math.sin(hop * 9) * 0.35); chest.rotation.y = pull * 0.25; torso.rotation.y = -pull * 0.2;
        } else { body.rotation.x = 0; // and then in pieces of a second, like a bad tape
          const skip = Math.floor(time * 11), odd = Math.sin(skip * 12.9898) * 43758.5; if ((odd - Math.floor(odd)) > 0.78 && chase > 0.3) { head.rotation.z += 0.7; chest.rotation.z -= 0.22; armL.rotation.x += 0.6; }
        }
        if (m.state === 'emerge') { const fx = -Math.sin(m.yaw), fz = -Math.cos(m.yaw); if (stateFor < 0.1 || !glass.at) glass.at = [m.x, m.z]; glass.normal.set(fx, 0, fz); glass.constant = -(fx * glass.at[0] + fz * glass.at[1]) + 0.02; } else { glass.at = null; glass.normal.set(0, 1, 0); glass.constant = 100; }
      }
      if (wrap && bareFor >= 0 && bareFor < RIP.gone + 1) {
        const t = bareFor, up = glide(0, RIP.grab, t) * (1 - glide(RIP.drop, RIP.drop + 0.3, t));
        if (up > 0) { // both hands go to the face; the right one does the tearing
          const pull = glide(RIP.grab, RIP.tear, t); head.rotation.x += Math.sin(clamp((t - RIP.grab) / 0.45) * Math.PI) * -0.35 + pull * 0.35; head.rotation.y = pull * (1 - glide(RIP.tear, RIP.drop, t)) * 0.5; jaw.rotation.x *= pull; chest.rotation.y += -pull * 0.35 * up;
          a4.set(0.05 + pull * 0.5, 1.86 - pull * 0.42, -0.17 - Math.sin(pull * Math.PI) * 0.28 - pull * 0.12).sub(at.chest); place(armR, foreR, handR, target.copy(a4), 1, up);
          target.set(-0.07 - pull * 0.35, 1.84 - pull * 0.1, -0.17 - pull * 0.2).sub(at.chest); place(armL, foreL, handL, target, -1, up * (1 - pull * 0.4));
          gripR.rotation.z = -1.1 * up; gripL.rotation.z = (0.7 - pull) * up; handR.rotation.set(0, 0.9 * up, 0);
        }
        ripping(dt);
      }
      return true;
    },
    dispose() { gone = true; root.removeFromParent(); material.dispose(); glint.dispose(); skeleton?.dispose(); for (const e of eyes) { e.geometry.dispose(); e.children[0]?.material.dispose(); } },
  };
}
const target = V();

// Keeps one model per monster in play.
// kinds: the ones expected here. They are put together beforehand and wait, unseen.
export function createMonsters(scene, preset, kinds = []) {
  const now = new Map(), spare = kinds.map((kind) => { const m = createMonster(kind, preset); m.kind = kind; m.root.visible = false; scene.add(m.root); return m; });
  loadMonsters().catch(() => {}); // ready before the first one walks in
  return {
    now,
    face: (id, into) => now.get(id)?.face(into),
    // Shows the waiting ones for one picture (core/ready.js). Returns how to hide them again.
    warm() { for (const m of spare) m.root.visible = true; return () => { for (const m of spare) m.root.visible = false; }; },
    // pull(id): how far one has been sucked into a catalyst (trap.js), or null.
    update(dt, list, pull = () => null, eye = null) {
      for (const [id, m] of now) if (!list.some((o) => o.id === id)) { m.dispose(); now.delete(id); }
      for (const m of list) {
        if (!now.has(m.id)) { const k = spare.findIndex((o) => o.kind === m.kind), one = k < 0 ? createMonster(m.kind, preset) : spare.splice(k, 1)[0]; one.root.visible = true; now.set(m.id, one); scene.add(one.root); }
        now.get(m.id).update(m, dt, eye);
        const p = m.state === 'trapped' && pull(m.id);
        if (p) { // crushed down inside the cage as it folds, spun, and down the hole
          const { root } = now.get(m.id), { k } = p, go = k ** 2.2, thin = (1 - go) ** 1.3 * (1 - 0.35 * Math.sin(k * Math.PI)), shake = Math.sin(k * 90) * 0.05 * (1 - k);
          root.position.set(m.x + (p.x - m.x) * go + shake, m.y + (p.y - m.y) * go, m.z + (p.z - m.z) * go);
          root.scale.set(Math.max(0.02, thin), Math.max(0.02, 0.94 * (1 - k * k * (3 - 2 * k))), Math.max(0.02, thin));
          root.rotation.y += k * k * 19;
        }
      }
    },
  };
}
