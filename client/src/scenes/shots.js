// Everything a weapon sends into the room: bolts of beam, sparks, purple fire, nails, fired
// traps and holes in the floor. Only pictures. The rules fly their own bolts (shared/sim/weapons.js)
// along the same lines, so what you see is what hits. Company bolts burn orange; artifacts leave
// ink and violet. Drawn in a handful of calls however much is going on, and without lights of its own.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ARMS, GUNS } from '../../../shared/constants/weapons.js';
import { spread } from '../../../shared/sim/weapons.js';
import { armMaterials, HOT, makeArm, VIOLET } from './arms.js';
import { closed } from './trap-parts.js';

const MOST = 160, DOTS = 640, PUFFS = 64, SHELLS = 40, MARKS = 70;
// How a bolt looks: [thick, long, sparks where it lands].
const LOOK = { pistol: [0.034, 2.6, 14], smg: [0.024, 2, 8], shotgun: [0.026, 1.7, 8], deagle: [0.054, 3.6, 30], rifle: [0.028, 3.6, 11], sniper: [0.05, 13, 44], minigun: [0.024, 2.6, 6] };
// What comes out of the side: [size, smoke at the muzzle]. And how big a burn it leaves.
const SPENT = { pistol: [1, 1], smg: [0.8, 1], shotgun: [1.9, 4], deagle: [1.4, 3], rifle: [1.1, 1], sniper: [1.9, 5], minigun: [0.9, 1] }, BURN = { pistol: 0.05, smg: 0.035, shotgun: 0.045, deagle: 0.1, rifle: 0.045, sniper: 0.15, minigun: 0.035 };
const PANE = new THREE.Color(0.2, 0.25, 0.28), VOLT = new THREE.Color(1.5, 1.12, 0.72), WIRES = 6, BITS = 9, CRACKLES = 4 * 9 * 3, // the taser: wires, pieces to a wire, bits of lightning on what it hit
  rnd = (k = 1) => (Math.random() - 0.5) * 2 * k, Z = new THREE.Vector3(0, 0, 1);

const trapShell = () => mergeGeometries(closed().map((g) => { g.setIndex(null); return g; })).translate(0, -0.22, 0);

export function createShots(scene, preset, foam = null) {
  const many = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
  const add = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false };
  const rod = new THREE.CapsuleGeometry(0.5, 1, 3, 7).rotateX(Math.PI / 2).scale(1, 1, 0.5); // 1 thick, 1 long
  const cores = many(rod, new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.4, 1.7), ...add }), MOST), halos = many(rod, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.42, 0.07), opacity: 0.5, ...add }), MOST);
  const cells = many(new THREE.CylinderGeometry(0.0085, 0.0085, 0.032, 8), new THREE.MeshBasicMaterial({ color: 0xb8823a }), SHELLS), spent = Array.from({ length: SHELLS }, () => ({ left: 0 }));
  const marks = many(new THREE.CircleGeometry(1, 9), new THREE.MeshBasicMaterial({ color: 0x070504, transparent: true, opacity: 0.82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), MARKS);
  const ragged = new THREE.IcosahedronGeometry(1, 2); { const a = ragged.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = 0.78 + 0.26 * Math.sin(x * 5 + 1) * Math.sin(y * 6 + 2) + 0.24 * Math.sin(z * 7 + x * 4); a.setXYZ(i, x * k, y * k * 0.85, z * k); } }
  const puffs = many(ragged, new THREE.MeshBasicMaterial({ color: 0x0c0812 }), PUFFS);
  const at = new Float32Array(DOTS * 3).fill(-99), col = new Float32Array(DOTS * 3), dots = Array.from({ length: DOTS }, () => ({ left: 0 }));
  const cloud = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(at, 3)).setAttribute('color', new THREE.BufferAttribute(col, 3)), new THREE.PointsMaterial({ size: 0.045, vertexColors: true, ...add }));
  cloud.frustumCulled = false; scene.add(cloud);
  const ball = new THREE.IcosahedronGeometry(1, 3), blasts = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(ball, new THREE.ShaderMaterial({
      ...add, uniforms: { uFade: { value: 0 }, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() } },
      vertexShader: 'varying vec3 vN; varying vec3 vE; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vE = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
      fragmentShader: 'varying vec3 vN; varying vec3 vE; uniform float uFade; uniform vec3 uA; uniform vec3 uB; void main() { float d = abs(dot(vN, vE)), rim = pow(1.0 - d, 1.8) * smoothstep(0.0, 0.42, d) * 2.0; gl_FragColor = vec4((uA * (rim * 1.5 + 0.05) + uB * rim * pow(uFade, 5.0)) * uFade, 1.0); }',
    }));
    m.visible = false; m.age = 9; scene.add(m); return m;
  });
  const mats = armMaterials(preset), orb = new THREE.SphereGeometry(0.1, 16, 12), hot = new THREE.MeshBasicMaterial({ color: VIOLET }), pale = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 4), ...add });
  // Who gets a blast, how big, in which colour: violet for artifacts, fire for a landmine.
  const blast = (p, age = 0, fire = false) => { const m = blasts.reduce((a, b) => (a.age > b.age ? a : b)); m.age = age; m.fire = fire; m.position.copy(p); m.visible = true; m.material.uniforms.uA.value.set(...(fire ? [1.5, 0.42, 0.06] : [0.5, 0.1, 1])); m.material.uniforms.uB.value.set(...(fire ? [1.6, 1, 0.5] : [0.8, 0.5, 1])); };
  const cable = many(new THREE.CylinderGeometry(1, 1, 1, 4, 1, true).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x4a3218 }), WIRES * BITS), wires = [];
  const arcs = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(CRACKLES * 6), 3)), new THREE.LineBasicMaterial({ color: VOLT, ...add })); arcs.frustumCulled = false; arcs.visible = false; scene.add(arcs);
  let shell = null; // a trap in flight
  const flying = [], stuck = [], holes = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), size = new THREE.Vector3(), glow = new THREE.Vector3();
  let nextCell = 0, nextMark = 0, marked = 0, tapped = 0; const N = new THREE.Vector3();
  // The burn a bolt leaves in a wall. Doors swing, so they keep none.
  function burn(b, sim) {
    const hit = sim.world.castRayAndGetNormal(new sim.R.Ray(b.eye, b.dir), b.far + 0.05, true, sim.R.QueryFilterFlags.ONLY_FIXED); if (!hit || Math.abs(hit.timeOfImpact - b.far) > 0.04) return;
    N.set(hit.normal.x, hit.normal.y, hit.normal.z); const r = BURN[b.kind] * (0.8 + Math.random() * 0.5); q.setFromUnitVectors(Z, N);
    marks.setMatrixAt(nextMark, M.compose(v.copy(b.eye).addScaledVector(b.dir, hit.timeOfImpact).addScaledVector(N, 0.006), q, size.set(r, r * (0.75 + Math.random() * 0.5), 1))); nextMark = (nextMark + 1) % MARKS; marked = Math.min(MARKS, marked + 1); marks.count = marked; marks.instanceMatrix.needsUpdate = true;
  }
  let nextDot = 0, nextPuff = 0, bright = 0, tint = HOT; const smoke = Array.from({ length: PUFFS }, () => ({ left: 0 }));
  const light = (much, p, c) => { if (much > bright) { bright = much; glow.copy(p); tint = c; } };

  function sparks(p, n, c, { fast = 3, up = 1, long = 0.35, drop = 9, back = null } = {}) {
    for (let i = 0; i < n; i++) { const d = dots[nextDot = (nextDot + 1) % DOTS]; Object.assign(d, { x: p.x, y: p.y, z: p.z, vx: rnd(fast) - (back ? back.x * fast * 0.7 : 0), vy: rnd(fast) + up - (back ? back.y * fast * 0.7 : 0), vz: rnd(fast) - (back ? back.z * fast * 0.7 : 0), left: long * (0.5 + Math.random()), long, drop, c }); }
  }
  function puff(p, n, wide, long = 0.7, up = 0.6) {
    for (let i = 0; i < n; i++) Object.assign(smoke[nextPuff = (nextPuff + 1) % PUFFS], { x: p.x + rnd(wide * 0.4), y: p.y + rnd(wide * 0.3), z: p.z + rnd(wide * 0.4), vx: rnd(wide), vy: up + rnd(0.4), vz: rnd(wide), r: wide * (0.12 + Math.random() * 0.14), left: long * (0.6 + Math.random() * 0.5), long, turn: Math.random() * 6 });
  }
  function hole(x, z, wide) {
    const g = new THREE.Group(), dark = new THREE.Mesh(new THREE.CircleGeometry(wide, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x050308, transparent: true, polygonOffset: true, polygonOffsetFactor: -3 })), rim = new THREE.Mesh(new THREE.RingGeometry(wide * 0.9, wide * 1.12, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 0.3, 2.2), ...add, polygonOffset: true, polygonOffsetFactor: -4 }));
    const p = dark.geometry.attributes.position; for (let i = 1; i < p.count; i++) { const k = 0.8 + ((i * 7) % 5) * 0.09; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    g.add(dark, rim); g.position.set(x, 0.02, z); scene.add(g); holes.push({ g, dark, rim, age: 0 });
  }
  // It leaves the barrel, and is on the line of your eye a few metres out.
  const along = (b, gone, out) => out.copy(b.eye).addScaledVector(b.dir, gone).addScaledVector(b.off, Math.max(0, 1 - gone / Math.min(7, Math.max(1, b.far))) ** 1.5);
  const tail = new THREE.Vector3();
  const end = (b) => { b.mesh?.removeFromParent(); b.over = true; };

  return {
    heard: [], // what landed this frame, for foley.js: [sound, how loud, where]
    hits: 0, // counts up when a bolt of yours lands on a monster, for the crosshair
    get flying() { return flying; },
    // Draws one of everything, too small to see, so that the graphics chip has met it all before
    // the first shot: otherwise that shot stops the game for half a second. Returns how to undo it.
    warm(camera) {
      const all = new THREE.Group(), some = [cores, halos, puffs, cells, marks, cable], done = foam?.warm(); arcs.visible = true; shell ||= trapShell();
      all.add(new THREE.Mesh(orb, hot), new THREE.Mesh(orb, pale), new THREE.Mesh(shell, mats.solid), makeArm('nail', mats).root, makeArm('staff', mats).root);
      hole(0, 0, 0.6); all.add(holes.pop().g);
      all.position.set(0, 0, -1).applyQuaternion(camera.quaternion).add(camera.position); all.scale.setScalar(0.002); scene.add(all);
      all.traverse((o) => { o.frustumCulled = false; });
      for (const m of some) { m.count = 1; m.setMatrixAt(0, M.makeScale(0.001, 0.001, 0.001).setPosition(all.position)); m.instanceMatrix.needsUpdate = true; }
      cloud.visible = true;
      for (const b of blasts) { b.visible = true; b.frustumCulled = false; b.scale.setScalar(0.001); b.position.copy(all.position); }
      return () => { all.removeFromParent(); done?.(); arcs.visible = false; for (const m of some) m.count = 0; for (const b of blasts) { b.visible = false; b.frustumCulled = true; } };
    },
    // A shot leaves. eye, gaze: where the rules fly it from. muzzle: where it seems to come from.
    fire(kind, n, eye, gaze, muzzle, mine, sim, aimed = false) {
      const from = new THREE.Vector3(eye.x, eye.y, eye.z), arm = ARMS[kind], out = SPENT[kind];
      if (muzzle && kind === 'foam') foam?.drop(3, muzzle.x, muzzle.y, muzzle.z, 0.08, 0.05, 0.9, 0.35); else if (muzzle && kind === 'taser') { sparks(muzzle, 7, VOLT, { fast: 2.6, up: 0.4, long: 0.12, back: { x: -gaze.x, y: -gaze.y, z: -gaze.z } }); light(4, muzzle, VOLT); } else if (muzzle) { // smoke at the end of it, sparks out of it, and the empty cell out of its side
        puff(muzzle, out ? out[1] : 3, out ? 0.16 + out[1] * 0.05 : 0.5, 0.55, 0.35); sparks(muzzle, out ? 3 + out[1] * 3 : 12, out ? HOT : VIOLET, { fast: 2.4, up: 0.4, long: 0.2, back: { x: -gaze.x, y: -gaze.y, z: -gaze.z } });
        if (out) { const l = Math.hypot(gaze.x, gaze.z) || 1, rx = -gaze.z / l, rz = gaze.x / l, k = 1.7 + Math.random() * 0.8; Object.assign(spent[nextCell = (nextCell + 1) % SHELLS], { x: muzzle.x - gaze.x * 0.3, y: muzzle.y + 0.02, z: muzzle.z - gaze.z * 0.3, vx: rx * k - gaze.x * 0.5, vy: 1.9 + Math.random() * 0.8, vz: rz * k - gaze.z * 0.5, turn: Math.random() * 6, spin: 14 + Math.random() * 12, floor: eye.y - 1.6, left: 2.4, fat: out[0], rang: false }); }
      }
      for (const d of spread(kind, gaze, n, aimed)) {
        const dir = new THREE.Vector3(d.x, d.y, d.z), b = { kind, n, mine, dir, eye: from, off: muzzle ? muzzle.clone().sub(from) : new THREE.Vector3(), gone: 0, far: Math.min(arm.far, sim.ray(from, dir, arm.far)), pos: new THREE.Vector3() };
        b.wall = b.far < arm.far - 0.01; b.sim = sim;
        if (kind === 'staff') { b.mesh = new THREE.Group(); b.mesh.add(new THREE.Mesh(orb, hot), new THREE.Mesh(orb, pale)); b.mesh.children[1].scale.setScalar(0.55); }
        if (kind === 'nail') b.mesh = makeArm('nail', mats).root;
        if (kind === 'launcher') { shell ||= trapShell(); b.mesh = new THREE.Mesh(shell, mats.solid); }
        if (kind === 'foam') { b.mesh = new THREE.Group(); for (let i = 0; i < 8; i++) { const c = new THREE.Mesh(foam?.bit || orb, foam?.material || hot); c.position.copy(dir).multiplyScalar(-i * 0.13).add(v.set(rnd(0.012 * i), rnd(0.012 * i), rnd(0.012 * i))); c.scale.setScalar(0.085 - i * 0.0085 + Math.random() * 0.012); c.rotation.set(i, i * 2, 0); b.mesh.add(c); } }
        if (kind === 'taser') wires.push({ b, from: muzzle || from, age: 0, left: 0.9, x: 0, y: 0, z: 0 });
        if (b.mesh) { b.mesh.position.copy(muzzle || from); scene.add(b.mesh); }
        if (flying.length < MOST) flying.push(b);
      }
    },
    // Glass on the floor; something going into the lava.
    spray(x, y, z, what) { const p = new THREE.Vector3(x, y, z); if (what === 'glass') { sparks(p, 46, PANE, { fast: 3, up: 1.6, long: 0.9, drop: 9 }); } else { sparks(p, 80, HOT, { fast: 3.4, up: 5, long: 1.1, drop: 8 }); puff(p, 12, 1.2, 1.2, 1.6); } },
    // The other things the rules report. See Arsenal.news.
    event([what, ...e], monsters) {
      const near = (x, y, z) => v.set(x, y, z).clone();
      if (what === 'boom') {
        const p = near(e[1], e[2], e[3]); blast(p);
        for (const b of flying) if (b.kind === 'staff' && (b.n === e[0] || b.pos.distanceTo(p) < 3)) end(b);
        sparks(p, 90, VIOLET, { fast: 9, up: 3, long: 0.8, drop: 6 }); puff(p, 20, 1.8, 1.1, 1.2);
      } else if (what === 'nail') {
        const p = near(e[1], e[2], e[3]); let dir = null;
        for (const b of flying) if (b.kind === 'nail') { dir = b.dir; end(b); }
        sparks(p, 22, VIOLET, { fast: 3 });
        const m = e[4] && monsters.reduce((a, o) => (!a || Math.hypot(o.x - p.x, o.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? o : a), null);
        if (m) { const { root } = makeArm('nail', mats); if (dir) root.quaternion.setFromUnitVectors(v.set(0, 0, -1), dir); root.scale.setScalar(1.3); scene.add(root); stuck.push({ root, id: m.id, x: (p.x - m.x) * 0.3, y: Math.min(p.y - m.y, 1.5), z: (p.z - m.z) * 0.3, age: 0 }); puff(p, 4, 0.5); }
      } else if (what === 'taserHit') {
        const p = near(e[1], e[2], e[3]), w = wires.find((o) => !o.id && o.b); if (w) { w.b.over = true; w.b = null; w.x = p.x; w.y = p.y; w.z = p.z; const m = e[4] && monsters.find((o) => o.id === e[4]); if (m) { w.id = m.id; w.left = 2.5; w.x = (p.x - m.x) * 0.5; w.y = Math.min(1.05, p.y - m.y); w.z = (p.z - m.z) * 0.5; } else w.left = 0.5; }
        sparks(p, 18, VOLT, { fast: 2.4, up: 0.8, long: 0.25 }); light(5, p, VOLT);
      } else if (what === 'foamSet') { for (const b of flying) if (b.kind === 'foam' && Math.hypot(b.pos.x - e[1], b.pos.z - e[3]) < 2.5) end(b);
      } else if (what === 'mineBang') { // the loudest thing the company makes
        const p = near(e[1], e[2] + 0.35, e[3]); blast(p, 0.1, true); sparks(p, 170, HOT, { fast: 10, up: 5.5, long: 0.95, drop: 11 }); puff(p, 9, 1.9, 1.1, 2); puff(p, 17, 1.1, 0.9, 3); light(16, p, HOT);
        for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283; puff(v.set(p.x + Math.cos(a) * 0.6, e[2] + 0.18, p.z + Math.sin(a) * 0.6), 1, 0.9, 1.1, 0.35); const s = smoke[nextPuff]; s.vx = Math.cos(a) * 8; s.vz = Math.sin(a) * 8; }
        q.setFromUnitVectors(Z, N.set(0, 1, 0)); for (const r of [0.75, 0.5]) { marks.setMatrixAt(nextMark, M.compose(v.set(p.x + rnd(0.15), e[2] + 0.008 + r * 0.004, p.z + rnd(0.15)), q, size.set(r, r * 0.86, 1))); nextMark = (nextMark + 1) % MARKS; marked = Math.min(MARKS, marked + 1); } marks.count = marked; marks.instanceMatrix.needsUpdate = true;
      } else if (what === 'slam') { const p = near(e[1], e[2], e[3]); sparks(p, 18, HOT, { fast: 4 }); puff(p, 16, 1.5, 1.1, 1.4);
      } else if (what === 'land') { const p = near(e[1], e[2], e[3]); for (const b of flying) if (b.kind === 'launcher') end(b); sparks(p, 14, HOT, { fast: 3 }); puff(p, 4, 0.7); } else if (what === 'thump') {
        const p = near(e[1], e[2], e[3]); const horn = e[0] === 'horn'; sparks(p, horn ? 120 : 34, VIOLET, { fast: horn ? 9 : 4.5, up: horn ? 2.5 : 1, long: horn ? 0.7 : 0.4 }); if (horn) { blast(p, 0.1); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; puff(v.set(p.x + Math.cos(a) * 0.5, Math.max(0.12, p.y - 0.5), p.z + Math.sin(a) * 0.5), 1, 0.7, 0.8, 0.5); const s = smoke[nextPuff]; s.vx = Math.cos(a) * 6; s.vz = Math.sin(a) * 6; } } else puff(p, 4, 0.6, 0.5);
      } else if (what === 'dig' || what === 'rise') { const p = near(e[1], 0.15, e[3]); hole(e[1], e[3], what === 'dig' ? 0.62 : 0.7); sparks(p, 40, VIOLET, { fast: 3.4, up: 4, long: 0.7 }); puff(p, 14, 1.3, 1, 1.7); }
    },
    // monsters: as they are drawn, so a bolt ends on the thing you see. borrow: the lamp's bounce light.
    update(dt, monsters, borrow) {
      bright = 0; this.heard.length = 0; tapped -= dt;
      let n = 0;
      for (const b of flying) {
        if (b.over) continue;
        const arm = ARMS[b.kind], gun = GUNS[b.kind], was = b.gone;
        b.gone = Math.min(b.far, b.gone + arm.speed * dt);
        let hit = null;
        for (const m of monsters) {
          if (m.state === 'trapped') continue;
          const x = m.x - b.eye.x, z = m.z - b.eye.z, flat = b.dir.x ** 2 + b.dir.z ** 2 || 1e-6, t = Math.max(was, Math.min(b.gone, (x * b.dir.x + z * b.dir.z) / flat)), y = b.eye.y + b.dir.y * t - m.y;
          if (Math.hypot(x - b.dir.x * t, z - b.dir.z * t) < 0.5 && y > -0.1 && y < (m.kind === 'grub' ? 0.9 : 2.2)) { hit = m; b.gone = Math.min(b.gone, Math.max(0.2, t - 0.3)); break; }
        }
        along(b, b.gone, b.pos);
        if (b.kind === 'taser') { if (hit) b.gone = b.far; if (b.gone >= b.far) b.over = true; continue; } // only its wires show
        if (b.kind === 'foam') { b.pos.y -= 0.175 * (b.gone / arm.speed) ** 2 * arm.speed; b.mesh.position.copy(b.pos); b.mesh.scale.setScalar(Math.min(1, 0.35 + b.gone)); if (Math.random() < 0.8) foam?.drop(1, b.pos.x, b.pos.y, b.pos.z, 0.1, 0.1, 0.5, 0.4); if (hit || b.gone >= b.far) { b.mesh.visible = false; if ((b.late = (b.late || 0) + dt) > 0.4) end(b); } continue; }
        if (!gun) b.pos.y -= (b.kind === 'nail' ? 0 : b.kind === 'staff' ? 0.025 : 0.06) * (b.gone / arm.speed) ** 2 * arm.speed;
        if (gun) {
          const [thin, long, bits] = LOOK[b.kind], thick = thin * (1 + b.gone * 0.07); // a streak from where it was, not thinner for being far away
          if (n < MOST) {
            along(b, Math.max(0, b.gone - long), tail); const l = Math.max(0.05, tail.distanceTo(b.pos));
            q.setFromUnitVectors(Z, v.copy(b.pos).sub(tail).normalize()); v.addVectors(b.pos, tail).multiplyScalar(0.5);
            cores.setMatrixAt(n, M.compose(v, q, size.set(thick, thick, l))); halos.setMatrixAt(n, M.compose(v, q, size.set(thick * 3.6, thick * 3.6, l * 1.05))); n++;
          }
          if (hit || b.gone >= b.far) {
            b.over = true;
            if (hit || b.wall) { sparks(b.pos, hit ? bits * 1.6 : bits, HOT, { fast: hit ? 3.4 : 2.6, back: b.dir }); if (bits > 8) light(bits > 25 ? 7 : 4, b.pos, HOT); if (hit) puff(b.pos, 1, 0.4, 0.35, 0.3); else { burn(b, b.sim); puff(b.pos, bits > 25 ? 4 : 1, bits > 25 ? 0.6 : 0.28, 0.5, 0.3); if (tapped <= 0) { tapped = 0.035; this.heard.push(['boltWall', bits > 25 ? 1 : 0.55, [b.pos.x, b.pos.y, b.pos.z]]); } } }
            if (hit && b.mine) this.hits++;
          }
        } else {
          b.mesh.position.copy(b.pos);
          if (b.kind === 'nail') b.mesh.quaternion.setFromUnitVectors(v.set(0, 0, -1), b.dir).multiply(q.setFromAxisAngle(Z, b.gone * 1.5));
          if (b.kind === 'launcher') { b.mesh.rotation.x -= dt * 13; b.mesh.rotation.y += dt * 4; if (Math.random() < 0.6) puff(b.pos, 1, 0.35, 0.4, 0.2); light(2.5, b.pos, VIOLET); }
          if (b.kind === 'staff') { b.mesh.scale.setScalar(0.9 + Math.random() * 0.35); sparks(b.pos, 3, VIOLET, { fast: 0.9, up: 0.4, long: 0.45, drop: -1 }); if (Math.random() < 0.55) puff(b.pos, 1, 0.45, 0.5, 0.4); light(7, b.pos, VIOLET); }
          if (hit || b.gone >= b.far) { b.mesh.visible = false; if ((b.late = (b.late || 0) + dt) > 0.6) end(b); }
        }
      }
      if (flying.some((b) => b.over)) flying.splice(0, flying.length, ...flying.filter((b) => !b.over));
      cores.count = halos.count = n; if (n) cores.instanceMatrix.needsUpdate = halos.instanceMatrix.needsUpdate = true;

      // The taser's wires hang from the barrel to whatever they are in, two by two, until they let go.
      let bitsOf = 0, crawl = 0; const ends = arcs.geometry.attributes.position;
      for (const w of wires) {
        w.age += dt; if (!w.b) w.left -= dt; const m = w.id && monsters.find((o) => o.id === w.id), to = w.b ? tail.copy(w.b.pos) : tail.set(w.x + (m ? m.x : 0), w.y + (m ? m.y : 0), w.z + (m ? m.z : 0)), far = to.distanceTo(w.from); if (w.id && !m) w.left = 0; if (far > 9 || w.age > 4) w.left = 0; if (w.left <= 0) continue;
        const loose = Math.max(0, 1 - w.left * 4), slack = Math.min(0.4, 0.05 + w.age * 0.12) + loose * 1.2;
        for (let s = 0; s < 2; s++) { let px = 0, py = 0, pz = 0; for (let i = 0; i <= BITS; i++) { const t = i / BITS, hum = w.id ? Math.sin(w.age * 90 + i * 2 + s) * 0.008 : 0, side = (s ? 1 : -1) * (0.019 + 0.05 * t), x = w.from.x + (to.x - w.from.x) * t + side * (to.z - w.from.z) / (far || 1), y = w.from.y + (to.y - w.from.y) * t - Math.sin(t * Math.PI) * slack * (0.8 + s * 0.35) + hum, z = w.from.z + (to.z - w.from.z) * t - side * (to.x - w.from.x) / (far || 1);
          if (i && bitsOf < WIRES * BITS) { v.set(x - px, y - py, z - pz); const l = v.length() || 1e-3; q.setFromUnitVectors(Z, v.divideScalar(l)); cable.setMatrixAt(bitsOf++, M.compose(v.set((x + px) / 2, (y + py) / 2, (z + pz) / 2), q, size.set(0.0042, 0.0042, l * 1.02))); } px = x; py = y; pz = z; } }
      }
      if (wires.some((w) => w.left <= 0)) wires.splice(0, wires.length, ...wires.filter((w) => w.left > 0)); cable.count = bitsOf; if (bitsOf) cable.instanceMatrix.needsUpdate = true;
      for (const m of monsters) if (m.volts) { const tall = m.kind === 'grub' ? 0.8 : 1.5; for (let k = 0; k < 4 && crawl < CRACKLES - 9; k++) { let a = Math.random() * 6.283, y = tall * (0.15 + Math.random() * 0.7), px, py, pz; if (Math.random() < 0.25) continue; for (let i = 0; i <= 9; i++) { a += rnd(0.55); y += rnd(0.12) + 0.02; const r = 0.27 + rnd(0.07), x = m.x + Math.cos(a) * r, z = m.z + Math.sin(a) * r, h = m.y + Math.max(0.05, y); if (i) { ends.setXYZ(crawl * 2, px, py, pz); ends.setXYZ(crawl * 2 + 1, x, h, z); crawl++; } px = x; py = h; pz = z; } } if (Math.random() < 0.18) sparks(v.set(m.x + rnd(0.25), m.y + tall * Math.random(), m.z + rnd(0.25)), 2, VOLT, { fast: 1.6, long: 0.2 }); light(1.6 + Math.random() * 2.4, v.set(m.x, m.y + 1.1, m.z), VOLT); }
      arcs.visible = crawl > 0; if (crawl) { arcs.geometry.setDrawRange(0, crawl * 2); ends.needsUpdate = true; }

      let live = false;
      for (let i = 0; i < DOTS; i++) {
        const d = dots[i]; if (d.left <= 0) { if (at[i * 3 + 1] !== -99) { at[i * 3 + 1] = -99; live = true; } continue; }
        live = true; d.left -= dt; d.vy -= d.drop * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < 0.02 && d.vy < 0) { d.y = 0.02; d.vy *= -0.35; d.vx *= 0.6; d.vz *= 0.6; }
        const k = Math.max(0, d.left / d.long) ** 0.8; at[i * 3] = d.x; at[i * 3 + 1] = d.y; at[i * 3 + 2] = d.z; col[i * 3] = d.c.r * k; col[i * 3 + 1] = d.c.g * k; col[i * 3 + 2] = d.c.b * k;
      }
      cloud.visible = live; if (live) cloud.geometry.attributes.position.needsUpdate = cloud.geometry.attributes.color.needsUpdate = true;
      let c = 0;
      for (const s of spent) {
        if (s.left <= 0) continue; s.left -= dt; s.vy -= 11 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.turn += s.spin * dt;
        if (s.y < s.floor && s.vy < 0) { if (!s.rang) { s.rang = true; this.heard.push(['casing', 0.3, [s.x, s.y, s.z]]); } s.y = s.floor; s.vy *= -0.38; s.vx *= 0.55; s.vz *= 0.55; s.spin *= 0.5; }
        cells.setMatrixAt(c++, M.compose(v.set(s.x, s.y, s.z), q.setFromAxisAngle(size.set(0.8, 0.2, 0.56).normalize(), s.turn), size.setScalar(s.fat * Math.min(1, s.left * 4))));
      }
      cells.count = c; if (c) cells.instanceMatrix.needsUpdate = true; c = 0;
      for (const s of smoke) { if (s.left <= 0) continue; s.left -= dt; s.vx *= 1 - 2.5 * dt; s.vz *= 1 - 2.5 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.turn += dt * 2; const t = 1 - s.left / s.long, k = Math.max(0, s.r * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI)); q.setFromAxisAngle(size.set(0.6, 0.7, 0.4).normalize(), s.turn); puffs.setMatrixAt(c++, M.compose(v.set(s.x, s.y, s.z), q, size.set(k, k, k))); }
      puffs.count = c; if (c) puffs.instanceMatrix.needsUpdate = true;
      for (const m of blasts) { if (m.age > 0.5) { m.visible = false; continue; } m.age += dt; const t = Math.min(1, m.age / 0.5); m.scale.setScalar((m.fire ? 1.45 : 1) * (0.3 + 2.5 * (1 - (1 - t) ** 3))); m.material.uniforms.uFade.value = (1 - t) ** 1.4; light((m.fire ? 15 : 9) * (1 - t) ** 2, m.position, m.fire ? HOT : VIOLET); }
      for (const s of stuck) { s.age += dt; const m = monsters.find((o) => o.id === s.id); if (!m || (!m.pin && s.age > 0.6)) { s.root.removeFromParent(); s.over = true; if (m) sparks(s.root.position, 16, VIOLET); continue; } s.root.position.set(m.x + s.x, m.y + s.y, m.z + s.z); if (Math.random() < 0.3) sparks(s.root.position, 1, VIOLET, { fast: 0.6 }); }
      if (stuck.some((s) => s.over)) stuck.splice(0, stuck.length, ...stuck.filter((s) => !s.over));
      for (const h of holes) { h.age += dt; const k = Math.max(0, Math.min(1, (7 - h.age) / 1.5)); h.g.scale.setScalar(Math.min(1, h.age * 9)); h.dark.material.opacity = k; h.rim.material.opacity = k * (0.55 + 0.45 * Math.sin(h.age * 7)); if (h.age < 0.5) light(8 * (1 - h.age * 2), v.copy(h.g.position).setY(0.5), VIOLET); if (h.age > 7) { h.g.removeFromParent(); h.g.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); h.over = true; } }
      if (holes.some((h) => h.over)) holes.splice(0, holes.length, ...holes.filter((h) => !h.over));
      if (bright > borrow.intensity) { borrow.intensity = bright; borrow.color.copy(tint).multiplyScalar(1 / Math.max(tint.r, tint.g, tint.b)); borrow.position.copy(glow); }
    },
  };
}
