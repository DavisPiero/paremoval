// The monsters. Bodies, skeletons and every movement are made in Blender (art/, monster-files.js
// reads them). This file decides which of its own clips one is in, keeps feet on the ground they
// were put down on, and adds what depends on the moment: its eyes on you, its weight in a turn or
// a stop, what hangs from it, and how it gets through a door. Seen for the first time, the Matron
// tears her bandages off and the Sister her veil.
import * as THREE from 'three';
import { getTextures } from './textures.js';
import { device } from '../core/device.js';
import { shadowed } from '../core/shadowed.js';
import { loadMonster, Mixer, reliefOf } from './monster-files.js';
import { lit } from './gi.js';

export const KINDS = ['lodger', 'matron', 'nun', 'foghorn', 'grub', 'dweller', 'wendigo', 'mascot', 'rerun', 'exhibit', 'clown', 'yeti', 'stowaway', 'landlord'];
const RIP = { grab: 0.32, tear: 0.62, drop: 0.95, gone: 7 }; // s from first seeing you; the sound is timed to grab
const GLOW = { dweller: 0.085, landlord: 0.06 }; // eyes that shine in the dark, and how wide
export const loadMonsters = (kinds = KINDS) => Promise.all(kinds.map(loadMonster));

function hide(preset, kind) {
  getTextures(preset); // the pencil strokes
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: 0xff8a40, emissiveIntensity: 0, normalMap: preset.rich ? reliefOf(kind) : null });
  return lit(m, preset.rich ? 'monster' : 'monster-plain', (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <color_fragment>', `vec2 grimeAt = abs( vRestN.x ) > abs( vRestN.z ) ? vRest.zy : vRest.xy;
        float grime = texture2D( tStrokes, grimeAt * 0.7 ).b, pores = texture2D( tStrokes, grimeAt * 3.1 ).a;
        #ifdef USE_NORMALMAP
          vec3 relief = texture2D( normalMap, vNormalMapUv ).xyz; float deep = smoothstep( 0.12, 0.62, relief.z );
        #else
          float deep = 1.0;
        #endif
        diffuseColor.rgb = pow( clamp( vColor.rgb, 0.0, 1.0 ), vec3( 2.2 ) ) * mix( 0.42, 0.95, smoothstep( 0.1, 0.9, grime ) ) * mix( 0.85, 1.1, pores ) * mix( 0.3, 1.12, deep );`)
      .replace('#include <normal_fragment_maps>', `#ifdef USE_NORMALMAP
          vec3 mapN = vec3( relief.xy * 2.0 - 1.0, 0.0 ); mapN.z = sqrt( max( 0.05, 1.0 - dot( mapN.xy, mapN.xy ) ) ); normal = normalize( tbn * mapN );
        #endif`)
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
const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)), clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v)), glide = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, turnTo = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const V = () => new THREE.Vector3(), a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e1 = new THREE.Euler();
const nudge = (bone, x, y, z) => bone.quaternion.multiply(q1.setFromEuler(e1.set(x, y, z)));

// What it does in each state: [clip, how fast it takes over]. Walking and running come from its speed.
const DOES = { notice: ['notice', 16], gloat: ['gloat', 18], windup: ['windup', 14], reel: ['reel', 20], dazed: ['dazed', 7], reach: ['reach', 9], lurk: ['lurk', 5], trapped: ['caged', 10], snared: ['caged', 12], scare: ['scare', 60], boo: ['loom', 8], taunt: ['taunt', 9], emerge: ['emerge', 60] };
const INSTEAD = { reel: 'dazed', reach: 'lurk', taunt: 'loom', loom: 'idle', emerge: 'idle', creep: 'walk', charge: 'run', caged: 'dazed', lurk: 'idle' };
const AFTER = ['hunt', 'charge', 'return', 'notice', 'windup', 'gloat', 'snared'], LOOKS = ['stalk', 'wait', 'creep', 'emerge', 'reach', 'lurk', 'boo', 'scare', 'taunt', 'reel', 'trapped'];

export function createMonster(kind, preset) {
  const material = hide(preset, kind), glint = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: !GLOW[kind] }), root = new THREE.Group(), body = new THREE.Group(), j = {}, eyes = [], at = {};
  root.add(body);
  // The girl is drawn only as far as she is out of the television.
  const glass = kind === 'rerun' ? new THREE.Plane(new THREE.Vector3(0, 1, 0), 100) : null; if (glass) material.clippingPlanes = [glass];
  let gone = false, wrap = null, skeleton = null, file = null, how = {}, list = [], mixer = null, hang = [], legs = [], faceAt = null;
  const share = {}, has = (n) => { for (let k = 0; n && k < 4; k++) { if (file.clips[n]) return n; n = INSTEAD[n]; } return 'idle'; };
  const setUp = (f) => {
    if (gone) return;
    file = f; how = f.how || {}; mixer = new Mixer(f);
    for (const [name, , x, y, z] of f.bones) { j[name] = new THREE.Bone(); j[name].name = name; at[name] = new THREE.Vector3(x, y, z); }
    for (const [name, up] of f.bones) { const b = j[name]; b.position.copy(at[name]); if (up) b.position.sub(at[up]); b.userData.at = b.position.clone(); (up ? j[up] : body).add(b); list.push(b); }
    // Where the bones are at rest, whatever the monster is doing by the time this arrives.
    skeleton = new THREE.Skeleton(list, f.bones.map(([n]) => new THREE.Matrix4().makeTranslation(-at[n].x, -at[n].y, -at[n].z)));
    const lod = new THREE.LOD(), [near, mid, far] = f.layers.body;
    for (const [g, from] of preset.rich ? [[near, 0], [mid, 8], [far, 20]] : [[mid, 0], [far, 9]]) {
      const mesh = new THREE.SkinnedMesh(g, material); mesh.bind(skeleton, new THREE.Matrix4()); mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.7);
      mesh.castShadow = mesh.receiveShadow = true; lod.addLevel(shadowed(mesh, { lamps: false }), from, 0.1);
    }
    root.add(lod);
    if (f.layers.wrap) { // hangs on the head until it is torn off
      wrap = new THREE.Group(); const mesh = new THREE.Mesh(f.layers.wrap[preset.rich ? 0 : 1], material); mesh.position.copy(at.head).negate(); mesh.castShadow = true; wrap.add(shadowed(mesh, { lamps: false }));
      if (bareFor > RIP.gone) wrap.visible = false; j.head.add(wrap);
    }
    for (const [x, y, z, r] of f.eyes) { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), glint); e.position.set(x, y, z).sub(at.head); j.head.add(e); eyes.push(e); if (GLOW[kind]) { const g = redGlow(); g.scale.setScalar(GLOW[kind]); g.position.z = -0.016; e.add(g); } }
    faceAt = V(); if (how.face) faceAt.set(...how.face).sub(at.head); else if (f.eyes.length) faceAt.set(0, f.eyes.reduce((n, o) => n + o[1], 0) / f.eyes.length - 0.06, f.eyes[0][2]).sub(at.head); else faceAt.set(0, 0.06, -0.16);
    hang = Object.entries(f.springs).map(([n, [stiff, slow, much]]) => ({ b: j[n], stiff, slow, much, x: 0, z: 0, vx: 0, vz: 0, was: null, v: V() }));
    legs = [...(how.legs || []), ...(how.arms || [])].map((l) => l.map((n) => j[n]));
  };
  let phase = 0, zap = 0, time = Math.random() * 50, yaw = null, stateFor = 0, wasState = '', wasSpeed = 0, sway = 0, brake = 0, still_ = false, lookX = 0, lookY = 0, held_ = 0, duck = 0, side = 0, tick = 0, late = 0, bareFor = -1, idleAt = Math.random();
  const fall = V(), held = V();
  loadMonster(kind).then(setUp).catch((e) => console.warn(`monster ${kind} did not load`, e.message));

  // The bandages: held to her face, dragged down and out by the hand, let go, on the floor.
  function ripping(dt) {
    const t = bareFor;
    if (wrap.parent === j.head && t > RIP.grab) { root.updateMatrixWorld(true); root.attach(wrap); held.copy(wrap.position); fall.set(0.9, 0.5, -1.1); }
    if (wrap.parent !== root) return;
    if (t < RIP.drop) { // follows the hand, stretching off the face
      j.handR.getWorldPosition(a1); root.worldToLocal(a1); a1.y -= 0.02;
      const k = glide(RIP.grab, RIP.tear, t); wrap.position.lerpVectors(held, a1, k);
      wrap.scale.set(1 - k * 0.5, 1 + Math.sin(k * Math.PI) * 0.55 + k * 0.15, 1 - k * 0.45); wrap.rotation.z = -k * 1.5; wrap.rotation.x = k * 0.8;
    } else if (wrap.position.y > 0.05) { fall.y -= 9.8 * dt; wrap.position.addScaledVector(fall, dt); fall.x *= 0.98; wrap.rotation.x += dt * 3; wrap.scale.y = ease(wrap.scale.y, 0.7, 4, dt); if (wrap.position.y <= 0.05) { wrap.position.y = 0.05; wrap.scale.set(1.15, 0.3, 1.1); wrap.rotation.set(0, wrap.rotation.y, 0); } }
    if (t > RIP.gone) wrap.visible = false;
  }
  // The body goes down, folds or turns, and the feet (and hands, for those that walk on them) stay where the clip put them.
  const spots = [V(), V(), V(), V(), V(), V()], turns = Array.from({ length: 6 }, () => new THREE.Quaternion());
  function footing(change) {
    body.updateMatrixWorld(true); legs.forEach(([, , c], i) => { c.getWorldPosition(spots[i]); c.getWorldQuaternion(turns[i]); }); change(); body.updateMatrixWorld(true);
    legs.forEach(([a, b, c], i) => {
      const up = a.parent, to = up.worldToLocal(spots[i]).sub(a.position), A = b.position.length(), B = c.position.length(), d = clamp(to.length(), Math.abs(A - B) + 0.03, (A + B) * 0.998);
      const knee = a2.copy(b.position).applyQuaternion(a.quaternion), dir = to.normalize(), pole = knee.addScaledVector(dir, -knee.dot(dir)); if (pole.lengthSq() < 1e-6) pole.set(0, 0, -1).addScaledVector(dir, dir.z); pole.normalize();
      const along = (A * A - B * B + d * d) / (2 * d), out = Math.sqrt(Math.max(0, A * A - along * along)), mid = a3.copy(dir).multiplyScalar(along).addScaledVector(pole, out), end = a4.copy(dir).multiplyScalar(d).sub(mid);
      q1.setFromUnitVectors(a5.copy(b.position).applyQuaternion(a.quaternion).normalize(), a1.copy(mid).normalize()); a.quaternion.premultiply(q1);
      end.applyQuaternion(q2.copy(a.quaternion).invert()).normalize(); q1.setFromUnitVectors(a5.copy(c.position).applyQuaternion(b.quaternion).normalize(), end); b.quaternion.premultiply(q1);
      a.updateMatrixWorld(true); b.getWorldQuaternion(q2); c.quaternion.copy(q2.invert().multiply(turns[i]));
    });
  }
  // Tails, ears, hair and jaws: each is thrown by how its root moves, and comes back.
  function hanging(dt) {
    root.getWorldQuaternion(q2).invert(); // everything in its own directions
    for (const h of hang) {
      a1.setFromMatrixPosition(h.b.matrixWorld);
      if (!h.was) { h.was = a1.clone(); continue; }
      a2.copy(a1).sub(h.was).divideScalar(Math.max(dt, 0.004)); h.was.copy(a1); if (a2.lengthSq() > 400) a2.setScalar(0);
      a3.copy(a2).sub(h.v).applyQuaternion(q2); h.v.lerp(a2, Math.min(1, dt * 14)); // pushed about, smoothed
      h.vx += (-h.stiff * h.x - h.slow * h.vx + clamp(a3.z, -4, 4) * 14 * h.much) * dt; h.vz += (-h.stiff * h.z - h.slow * h.vz - clamp(a3.x, -4, 4) * 14 * h.much) * dt; h.x = clamp(h.x + h.vx * dt, -0.7, 0.7); h.z = clamp(h.z + h.vz * dt, -0.7, 0.7);
      nudge(h.b, h.x, 0, h.z);
    }
  }

  return {
    root, material,
    rest() { yaw = null; root.visible = false; root.scale.set(1, 1, 1); for (const h of hang) h.was = null; }, // gone for now: the same body comes back later
    get bare() { return bareFor >= 0; },
    // Where its face is right now, in the world. False while it has no body yet.
    face(into) { if (!j.head) return false; j.head.updateWorldMatrix(true, false); return j.head.localToWorld(into.copy(faceAt)); },
    // eye: where you are looking from. doors: how it stands to the nearest one. Returns whether it has a body yet.
    update(m, dt, eye = null, doors = null) {
      dt = Math.min(dt, 0.05); if (m.state === 'fake') m = { ...m, state: 'dazed' }; // it lies there just like the real thing
      const { speed } = m, hunting = ['hunt', 'charge', 'return', 'snared'].includes(m.state), after = AFTER.includes(m.state);
      if (m.y < -10) { root.visible = false; yaw = null; wasState = m.state; stateFor = 0; for (const h of hang) h.was = null; return !!file; } root.visible = true;
      if (yaw === null) { yaw = m.yaw; for (const n in share) delete share[n]; }
      const near = eye ? Math.hypot(eye.x - m.x, eye.z - m.z) : 3;
      // Being looked at. The first moment it takes its pose, and after that nothing moves at all.
      const freeze = m.frozen && !m.zapped && !['dazed', 'trapped', 'snared', 'reel'].includes(m.state);
      if (freeze && still_ && file) { root.position.set(m.x, m.y, m.z); return true; }
      still_ = freeze && !!file; if (freeze) yaw = m.yaw; else time += dt;
      const turn = turnTo(m.yaw - yaw), turned = turn * (1 - Math.exp(-(how.turn || 12) * dt)); yaw += turned;
      if (m.state !== wasState) { if (wrap && bareFor < 0) { if (m.state === 'notice') bareFor = 0; else if (hunting || m.state === 'gloat') bareFor = 99; } wasState = m.state; stateFor = 0; }
      if (!freeze) stateFor += dt; if (bareFor >= 0) bareFor += dt;
      zap = m.zapped ? 0.6 + 0.4 * Math.random() : ease(zap, 0, 14, dt);
      sway = ease(sway, clamp(turned / Math.max(dt, 0.004), -5, 5), 6, dt); brake = ease(brake, clamp((speed - wasSpeed) / Math.max(dt, 0.004), -14, 14), 7, dt); wasSpeed = speed;
      const shake = (zap * 0.12 + (m.state === 'trapped' ? 0.03 : m.state === 'snared' ? 0.022 : 0)) * (Math.random() - 0.5); root.position.set(m.x + shake, m.y, m.z + shake); root.rotation.set(0, yaw, 0);
      material.emissiveIntensity = zap * 0.22 + (m.state === 'dazed' ? 0.03 : 0);
      if (kind === 'dweller') glint.color.setHex(0xff1408); else if (kind === 'landlord') glint.color.setHex(hunting || m.state === 'scare' ? 0xff3a08 : 0xffa018); else glint.color.setHex(['hunt', 'notice', 'scare', 'reach', 'trapped', 'snared', 'windup', 'charge'].includes(m.state) && kind !== 'mascot' ? 0xff5030 : 0xd8ffc0);
      if (!file) return false;
      for (const e of eyes) e.visible = m.state !== 'dazed' && !(wrap && bareFor < RIP.grab && m.state !== 'scare');
      if (GLOW[kind] && eye) { const far = clamp(near * 0.2, 1, 2.6); for (const e of eyes) e.scale.setScalar(far); } // far off they are all you see of it

      // ---- Which clips, and how much of each ----
      const { clips } = file, walk = clips.walk, run = clips[m.state === 'charge' ? has('charge') : 'run'], slow = walk.step / walk.seconds, W = clamp(speed / Math.min(0.5, slow * 0.5)), R = m.state === 'charge' ? 1 : glide(slow * 1.35, Math.max(slow * 2, (how.gallop || 4.2)), speed), want = {};
      const [act, rate] = freeze ? [has(after ? 'loom' : 'wave'), 1e9] : (m.state === 'stalk' || m.state === 'wait') && speed < 0.2 ? [has('loom'), 3] : m.state === 'notice' && wrap && bareFor > 20 ? [has('scream'), 16] : DOES[m.state] ? [has(DOES[m.state][0]), DOES[m.state][1]] : [null, 10];
      const slink = (m.state === 'creep' || (m.state === 'prowl' && speed < slow * 1.6)) && clips.creep;
      if (act) want[act] = 1; else { want.idle = 1 - W; want[slink ? 'creep' : 'walk'] = W * (slink ? 1 : 1 - R); if (!slink) want[run.name] = W * R; }
      let all = 0; for (const n of new Set([...Object.keys(share), ...Object.keys(want)])) { const w = freeze ? want[n] || 0 : ease(share[n] || 0, want[n] || 0, Math.min(rate, 200), dt); if (w < 0.004 && !want[n]) delete share[n]; else share[n] = w; all += share[n] || 0; }
      // One round of steps covers as much floor as it does in the clip, so feet stay where they are put down.
      const stride = slink ? clips.creep.step : walk.step + (run.step - walk.step) * R; if (!freeze) phase += (speed * dt) / Math.max(0.2, stride); idleAt += dt / clips.idle.seconds;
      // Far away it is posed less often. You can't tell, and it costs less.
      tick++; late += dt; const rest = near > 26 ? 4 : near > 15 ? 2 : 1; if (tick % rest && !freeze && rate < 50) return true; dt = Math.min(late, 0.1); late = 0;
      mixer.begin();
      for (const n in share) { const c = clips[n]; if (!c) continue; mixer.add(n, c.step ? phase : n === 'idle' ? idleAt : freeze ? 1 : stateFor / c.seconds, share[n] / (all || 1)); }
      mixer.end();
      const { q, p } = mixer; for (let i = 0; i < list.length; i++) list[i].quaternion.fromArray(q, i * 4);
      file.movers.forEach((b, i) => { const o = list[b]; o.position.copy(o.userData.at); o.position.x += p[i * 3]; o.position.y += p[i * 3 + 1]; o.position.z += p[i * 3 + 2]; });
      body.position.set(0, 0, 0); body.rotation.set(0, 0, 0);

      if (!freeze) {
        // Its eyes stay on you, whatever the rest of it is doing. The turn is shared out along the neck.
        const wants = eye && (after || LOOKS.includes(m.state)) && !(kind === 'stowaway' && !after), spin = wants ? turnTo(Math.atan2(-(eye.x - m.x), -(eye.z - m.z)) - yaw) : 0, sees = wants && Math.abs(spin) < 2 && m.state !== 'gloat' ? 1 : 0;
        const most = how.look || 1.1; lookY = ease(lookY, sees * clamp(spin, -most, most), how.quick || 8, dt); lookX = ease(lookX, sees ? clamp(Math.atan2(eye.y - m.y - at.head.y, Math.max(0.6, near)), -0.6, 0.5) : 0, how.quick || 8, dt); held_ = ease(held_, sees, 6, dt);
        const gz = m.state === 'emerge' ? 0 : 1; for (const [n, k] of how.gaze || [['head', 1]]) nudge(j[n], lookX * k * 0.8 * gz, lookY * k * gz, 0);
        // Weight: into a turn, back in a stop, forward in a start.
        const mass = how.mass ?? 1, spineOf = j.torso || j.seg3 || j.chest; if (spineOf && !DOES[m.state]) nudge(spineOf, clamp(-brake * 0.012 * mass, -0.2, 0.22), sway * 0.035, clamp(sway * speed * 0.012 * mass, -0.22, 0.22));
        // Doors: lower, folded or sideways, before the frame and until it is through.
        const door = how.door, inIt = doors && door && !['trapped', 'snared', 'dazed', 'emerge'].includes(m.state) ? doors(m) : 0; duck = ease(duck, inIt, inIt > duck ? 8 : 4.5, dt);
        if (duck > 0.01) {
          if (door.turn && side === 0) side = Math.sin(phase * 6.283) >= 0 ? 1 : -1; // the shoulder that happens to be in front goes first
          const d = duck, deep = glide(0, 1, d) * (1 - 0.55 * R * (door.low ?? 1));
          footing(() => {
            const h = j.hips || j.seg3; h.position.y -= (door.drop || 0) * deep; if (door.turn) nudge(h, 0, side * door.turn * d, 0);
            if (j.torso) nudge(j.torso, (door.torso || 0) * deep, 0, 0); if (j.chest) nudge(j.chest, (door.chest || 0) * deep, 0, 0); if (j.neck) nudge(j.neck, (door.neck || 0) * deep, 0, 0); nudge(j.head, (door.head || 0) * deep, door.turn ? -side * door.turn * d * 0.8 : 0, (door.tilt || 0) * deep * (side || 1));
            for (const [n, x, y, z] of door.more || []) if (j[n]) nudge(j[n], x * deep, y * deep, z * deep);
          });
        } else side = 0;
      }
      // However it is blended, no sole goes through the floor.
      if (how.feet) { body.updateMatrixWorld(true); let low = 9; for (const n of how.feet) low = Math.min(low, root.worldToLocal(a1.setFromMatrixPosition(j[n].matrixWorld)).y - at[n].y); if (low < 0) body.position.y = -low; }
      if (wrap && bareFor < 0) wrap.visible = m.state !== 'scare'; // no veil: only the face
      // Suddenly it is in front of your face.
      if (m.state === 'scare') { const jump = Math.max(how.nose ? -0.6 : 0.35, (eye ? near : 1.6) - 0.95 - (how.nose || 0)) * glide(0, 0.11, stateFor); body.position.z = -jump; }
      if (glass) {
        if (m.state === 'emerge') { const fx = -Math.sin(m.yaw), fz = -Math.cos(m.yaw); if (stateFor < 0.1 || !glass.at) glass.at = [m.x, m.z]; glass.normal.set(fx, 0, fz); glass.constant = -(fx * glass.at[0] + fz * glass.at[1]) + 0.02; } else { glass.at = null; glass.normal.set(0, 1, 0); glass.constant = 100; }
        if (hunting && !freeze) { const skip = Math.floor(time * 11), odd = Math.sin(skip * 12.9898) * 43758.5; if (odd - Math.floor(odd) > 0.8) { nudge(j.head, 0, 0, 0.7); nudge(j.chest, 0, 0.3, -0.22); } } // like a bad tape
      }
      if (zap > 0.01) for (const b of list) if (b !== j.hips) nudge(b, (Math.random() - 0.5) * 0.09 * zap, 0, (Math.random() - 0.5) * 0.09 * zap);
      if (hang.length && !freeze) { root.updateMatrixWorld(true); hanging(dt); }
      if (wrap && bareFor >= 0 && bareFor < RIP.gone + 1) ripping(dt);
      return true;
    },
    dispose() { gone = true; root.removeFromParent(); material.dispose(); glint.dispose(); skeleton?.dispose(); for (const e of eyes) { e.geometry.dispose(); e.children[0]?.material.dispose(); } },
  };
}

// axis is the way you walk through. How much one is in a doorway: 1 in the frame, 0 from about a metre away.
function doorways(list) {
  const all = list.map((d) => ({ x: d.pos[0], z: d.pos[2], along: d.axis === 'z', half: d.width / 2 + 0.35 }));
  return (m) => { let most = 0; for (const d of all) { const a = Math.abs(d.along ? m.x - d.x : m.z - d.z), b = Math.abs(d.along ? m.z - d.z : m.x - d.x); if (b < 1.5 && a < 1.5) most = Math.max(most, Math.min(1 - glide(0.45, 1.25, b), 1 - glide(d.half, d.half + 0.4, a))); } return most; };
}

// Keeps one model per monster in play.
// kinds: the ones expected here. They are put together beforehand and wait, unseen. doors: of this place.
export function createMonsters(scene, preset, kinds = [], doors = []) {
  const now = new Map(), at = doors.length ? doorways(doors) : null, spare = kinds.map((kind) => { const m = createMonster(kind, preset); m.kind = kind; m.root.visible = false; scene.add(m.root); return m; });
  const files = loadMonsters(device.mobile ? kinds : KINDS).catch(() => {}); // ready before the first one walks in; a phone only gets who is here
  return {
    now, files,
    face: (id, into) => now.get(id)?.face(into),
    // Shows the waiting ones for one picture (core/ready.js). Returns how to hide them again.
    warm() { for (const m of spare) m.root.visible = true; return () => { for (const m of spare) m.root.visible = false; }; },
    // pull(id): how far one has been sucked into a catalyst (trap.js), or null.
    update(dt, list, pull = () => null, eye = null) {
      for (const [id, m] of now) if (!list.some((o) => o.id === id)) { now.delete(id); if (m.kind && !spare.some((o) => o.kind === m.kind)) { m.rest(); spare.push(m); } else m.dispose(); } // kept: the next one, or the next glimpse, must not cost a late picture
      for (const m of list) {
        if (!now.has(m.id)) { const k = spare.findIndex((o) => o.kind === m.kind), one = k < 0 ? createMonster(m.kind, preset) : spare.splice(k, 1)[0]; one.kind = m.kind; one.root.visible = true; now.set(m.id, one); scene.add(one.root); }
        now.get(m.id).update(m, dt, eye, at);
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
