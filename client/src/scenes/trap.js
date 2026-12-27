// Traps at work (the pieces are in trap-parts.js). Tossed down, a trap opens on the floor and
// waits, its eye blinking. A monster that walks in on its feet springs it: the petals grab hold
// and spark. Round a stunned one it changes: the petals stand up, slide out into a cage taller
// than the thing inside, the teeth close overhead, and all of it is hauled down into a catalyst,
// which fights back for a moment. The rules are in shared/sim/job.js; nothing is decided here.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { JOB } from '../../../shared/constants/game.js';
import { shadowed } from '../core/shadowed.js';
import { lit } from './gi.js';
import { BASE, PETALS, PLATE, PLATES, base, hinge, plate, tooth } from './trap-parts.js';

// Moments in seconds after it starts to close: petals up, teeth shut, hauled in, slammed.
export const WHEN = { rise: 0.38, close: 0.78, pull: 0.98, shut: JOB.trapTime - 0.36 };
const FLIGHT = 0.36, BITS = 90, R = 0.155;
const clamp01 = (v) => Math.max(0, Math.min(1, v)), ease = (t) => t * t * (3 - 2 * t), over = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, span = (t, a, b) => clamp01((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;

export function createTraps(scene) {
  const now = new Map(), ember = new THREE.Color(0xff9a58), glow = new THREE.Vector3(), M = new THREE.Matrix4(), H = new THREE.Matrix4(), S = new THREE.Matrix4(), X = new THREE.Matrix4();
  const merge = (parts) => mergeGeometries(parts.map((g) => { g.setIndex(null); return g; }));
  const shapes = { base: merge(base()), plate: merge(plate()), tooth: merge(tooth()) };
  const [steel, rows] = [0, 1].map(() => lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.45 }))); // rows: for the repeated pieces, see shadowed.js
  const eyeShape = new THREE.SphereGeometry(0.042, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 1), core = new THREE.CylinderGeometry(0.11, 0.11, 1, 20, 1, true).translate(0, 0.5, 0);
  const arcs = new THREE.LineBasicMaterial({ color: new THREE.Color(2.6, 2.1, 1.7), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const cone = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 }, uLevel: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uTime; uniform float uLevel;
      void main() { // ribbons winding down into the can
        float a = fract(vUv.x * 3.0 + vUv.y * 1.6 - uTime * 2.4), b = fract(vUv.x * 5.0 + vUv.y * 2.2 - uTime * 3.4);
        float r = smoothstep(0.32, 0.0, abs(a - 0.5)) * 0.7 + smoothstep(0.14, 0.0, abs(b - 0.5)) * 0.5;
        gl_FragColor = vec4(mix(vec3(1.0, 0.62, 0.3), vec3(0.75, 0.16, 0.04), vUv.y) * (r + 0.12) * pow(max(0.0, 1.0 - vUv.y), 0.7) * uLevel, 1.0);
      }`,
  });
  const funnel = new THREE.CylinderGeometry(1, 0.35, 1, 36, 8, true).translate(0, 0.5, 0);
  const sparkle = new THREE.PointsMaterial({ color: 0xffc890, size: 0.035, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const flash = new THREE.MeshBasicMaterial({ color: 0xffb070, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true });
  const shared = new Set([...Object.values(shapes), eyeShape, core, funnel]);

  function make(t, from) {
    const root = new THREE.Group(), body = new THREE.Group(), solid = (m) => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; if (m.isInstancedMesh) shadowed(m); body.add(m); return m; };
    solid(new THREE.Mesh(shapes.base, steel));
    const plates = solid(new THREE.InstancedMesh(shapes.plate, rows, PETALS * PLATES)), teeth = solid(new THREE.InstancedMesh(shapes.tooth, rows, PETALS));
    const eye = new THREE.Mesh(eyeShape, new THREE.MeshBasicMaterial()), heart = new THREE.Mesh(core, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85 }));
    eye.position.y = 0.08; heart.position.y = BASE; body.add(eye, heart);
    const swirl = new THREE.Mesh(funnel, cone); swirl.position.y = BASE;
    const at = new Float32Array(BITS * 3), seeds = Array.from({ length: BITS }, () => [Math.random() * 6.28, Math.random(), 0.6 + Math.random() * 0.4]);
    const bits = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(at, 3)), sparkle);
    const bolts = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(PETALS * 8 * 6), 3)), arcs);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2), flash); ring.position.y = 0.06;
    for (const m of [bits, bolts, swirl]) m.frustumCulled = false;
    root.add(body, swirl, bits, bolts, ring);
    root.position.set(t.x, t.y || 0, t.z); root.rotation.y = t.yaw || 0;
    scene.add(root);
    return { root, body, plates, teeth, eye, heart, swirl, at, bits, seeds, bolts, ring, by: t.by, x: t.x, y: t.y || 0, z: t.z, from: from && root.worldToLocal(from.clone()), age: from ? 0 : 9, since: 0, state: t.state === 'catch' ? 'catch' : 'set' };
  }
  const drop = (o) => { o.root.removeFromParent(); o.plates.dispose(); o.teeth.dispose(); o.eye.material.dispose(); o.heart.material.dispose(); o.root.traverse((m) => { if (m.geometry && !shared.has(m.geometry)) m.geometry.dispose(); }); };

  // Puts every piece in its place. fold: 0 flat .. 1 upright. out: hinge from the middle (m).
  // slide: 0 plates in one another .. 1 all the way out. bite: 0 teeth straight on .. 1 folded over.
  function pose(o, fold, out, slide, bite) {
    const long = slide * PLATE * 0.86;
    for (let i = 0; i < PETALS; i++) {
      hinge(i, fold, out, H);
      for (let n = 0; n < PLATES; n++) o.plates.setMatrixAt(i * PLATES + n, M.copy(H).multiply(X.makeTranslation(0, n * long, -n * 0.004)).multiply(S.makeScale(1 + (out - R) * 0.55 - n * 0.02, 1, 1)));
      o.teeth.setMatrixAt(i, M.copy(H).multiply(X.makeTranslation(0, PLATE + (PLATES - 1) * long, -0.012)).multiply(X.makeRotationX(-bite * 1.25)).multiply(S.makeScale(1 + (out - R) * 0.55, Math.max(1, (out / R) * 0.9 * bite), 1)));
    }
    o.plates.instanceMatrix.needsUpdate = o.teeth.instanceMatrix.needsUpdate = true;
  }
  // Lightning from the petals' ends to whatever stands in the middle.
  function spark(o, high) {
    const p = o.bolts.geometry.attributes.position; let k = 0;
    for (let i = 0; i < PETALS; i++) {
      const a = (i * Math.PI) / 3, live = Math.random() > 0.35; let x = Math.sin(a) * 0.42, y = 0.32, z = Math.cos(a) * 0.42;
      const top = high * (0.3 + Math.random() * 0.7);
      for (let n = 1; n <= 8; n++) { const u = n / 8, r = 0.42 - 0.34 * u, nx = Math.sin(a + (Math.random() - 0.5) * 0.7) * r, ny = 0.32 + (top - 0.32) * u + (Math.random() - 0.5) * 0.12, nz = Math.cos(a + (Math.random() - 0.5) * 0.7) * r; if (live) { p.setXYZ(k, x, y, z); p.setXYZ(k + 1, nx, ny, nz); } else { p.setXYZ(k, 0, -9, 0); p.setXYZ(k + 1, 0, -9, 0); } k += 2; x = nx; y = ny; z = nz; }
    }
    p.needsUpdate = true;
  }

  let first = true;
  return {
    events: [], // what happened this frame, for foley.js: { what, at }
    // 0 to 1 while a trap is leaving your hand, otherwise 1.
    lob(me) { let k = 1; for (const o of now.values()) if (o.by === me && o.age < 0.42) k = Math.min(k, o.age / 0.42); return k; },
    // The pull on one monster just now: null, or { x, y, z, k } with k from 0 to 1.
    pull(id) { for (const o of now.values()) if (o.who === id && o.state === 'catch') return o.since > WHEN.pull ? { x: o.x, y: o.y + 0.3, z: o.z, k: ease(span(o.since, WHEN.pull, WHEN.shut)) } : null; return null; },
    // traps: view.traps. hand(id): where somebody's throwing hand is, in the world.
    // light: the one your lamp bounces off the walls, already set for this frame. It is borrowed
    // while a trap glows: a light of our own would cost time in every frame, trap or no trap.
    update(dt, traps, hand, light) {
      this.events.length = 0;
      let bright = 0;
      for (const [id, o] of now) if (!traps.some((t) => t.id === id)) { drop(o); now.delete(id); }
      for (const t of traps) {
        const say = (what) => this.events.push({ what, at: [t.x, (t.y || 0) + 0.4, t.z] });
        if (!now.has(t.id)) { const from = first || t.shot ? null : hand(t.by); now.set(t.id, make(t, from)); if (from) this.events.push({ what: 'throw', at: from.toArray() }); }
        const o = now.get(t.id), was = o.age; o.who = t.who; o.age += dt;
        if (t.state !== o.state) { o.state = t.state; o.since = 0; if (t.state === 'sprung') say('snap'); }
        const before = o.since; o.since += dt;
        const { age, since } = o, past = (when) => before < when && since >= when;

        // Through the air, end over end, and a small hop as it lands; then it opens like a flower.
        const fly = clamp01(age / FLIGHT), hop = clamp01((age - FLIGHT) / 0.14), f = o.from || glow.set(0, 0, 0);
        o.body.position.set(f.x * (1 - fly), f.y * (1 - fly) + Math.sin(fly * Math.PI) * 0.35 + Math.sin(hop * Math.PI) * 0.05, f.z * (1 - fly));
        o.body.rotation.set((1 - fly) * -6.28, 0, Math.sin(hop * Math.PI) * 0.12); o.body.scale.setScalar(1);
        if (was < FLIGHT && age >= FLIGHT) say('land');

        const open = over(clamp01((age - FLIGHT) / 0.24)); // petals drop open; they start upright
        let fold = 1 - open * 0.98, out = R, slide = 0, bite = 1 - clamp01((age - FLIGHT) / 0.12), tall = 0, eye = 0;
        o.swirl.visible = o.bits.visible = o.bolts.visible = o.ring.visible = false;
        if (o.state === 'set') eye = age % 1.6 < 0.14 || age < 0.7 ? 5 : 0.7;
        else if (o.state === 'sprung') { // holds on by the ankles
          const k = over(clamp01(since / 0.09)); fold = 0.02 + 0.68 * k; out = R + 0.1 * k; bite = 0.55 * k + Math.random() * 0.03; eye = 3 + Math.random() * 4;
          o.bolts.visible = true; spark(o, 1.5);
          bright = Math.max(bright, 1 + Math.random() * 1.6); glow.set(o.x, o.y + 0.35, o.z);
        } else {
          for (const [what, when] of [['morph', WHEN.rise], ['close', WHEN.close], ['pull', WHEN.pull], ['shut', WHEN.shut]]) if (past(when)) say(what);
          const up = over(span(since, WHEN.rise, WHEN.rise + 0.22)), long = ease(span(since, WHEN.rise + 0.12, WHEN.close + 0.05)), lid = ease(span(since, WHEN.close, WHEN.pull)), haul = ease(span(since, WHEN.pull + 0.1, WHEN.shut)), after = since - WHEN.shut;
          fold = mix(fold, 1, up); out = R + 0.33 * ease(span(since, WHEN.rise, WHEN.close)) * (1 - haul); slide = long * (1 - haul); bite = Math.max(bite * (1 - up), lid); eye = 6;
          tall = (PLATE + (PLATES - 1) * slide * PLATE * 0.86) * Math.max(up, 0.001);
          const inside = since > WHEN.rise + 0.1 && after < 0, k = span(since, WHEN.rise + 0.1, WHEN.close) * (inside ? 1 : 0);
          if (inside) {
            cone.uniforms.uTime.value = since; cone.uniforms.uLevel.value = k * 0.6;
            o.swirl.visible = o.bits.visible = true; o.swirl.scale.set(out * 0.92, tall, out * 0.92);
            o.seeds.forEach(([a, t0, wide], i) => { const p = (t0 + since * 1.5) % 1, r = wide * out * (1 - p * 0.5), turn = a + p * 9; o.at[i * 3] = Math.cos(turn) * r; o.at[i * 3 + 1] = BASE + (1 - p) * tall; o.at[i * 3 + 2] = Math.sin(turn) * r; });
            o.bits.geometry.attributes.position.needsUpdate = true;
            if (haul > 0) { o.body.position.x += (Math.random() - 0.5) * 0.02; o.body.rotation.z += (Math.random() - 0.5) * 0.03; } // straining
            bright = Math.max(bright, k * (2.6 + Math.sin(since * 43) * 0.8)); glow.set(o.x, o.y + tall * 0.5, o.z);
          }
          if (after > 0) { // shut: a ring of light over the floor, and it bangs about from the inside
            const fight = Math.max(0, 1 - after / 0.36), w = after / 0.3;
            if (w < 1) { o.ring.visible = true; o.ring.scale.setScalar(0.2 + ease(w) * 1.6); flash.opacity = (1 - w) * 0.9; }
            o.body.position.y += Math.abs(Math.sin(after * 24)) * 0.11 * fight; o.body.rotation.set(Math.sin(after * 31) * 0.16 * fight, after * 1.5 * fight, Math.sin(after * 26 + 1) * 0.2 * fight);
            bright = Math.max(bright, 5 * Math.max(0, 1 - after / 0.25)); glow.set(o.x, o.y + 0.6, o.z);
          }
        }
        pose(o, fold, out, slide, bite);
        o.eye.material.color.setRGB(1, 0.07, 0.03).multiplyScalar(0.25 + eye * 0.8);
        o.heart.visible = tall > 0.05; o.heart.scale.y = Math.max(0.01, Math.min(tall, PLATE) - 0.02); o.heart.material.color.setRGB(1, 0.24, 0.05).multiplyScalar(0.9 + Math.random() * 0.4);
      }
      first = false;
      if (bright > light.intensity) { light.intensity = bright; light.color.copy(ember); light.position.copy(glow); }
    },
  };
}
