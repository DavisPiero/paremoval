// Trapping a monster, start to finish: the catalyst flies out of your hand and lands, the lid
// springs open, the monster is stretched, spun and sucked down into it, the lid slams, and the
// can fights back for a moment. When it settles, goods.js draws the full can in its place.
// The rules (and how long it takes) are in shared/sim/job.js; nothing is decided here.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { JOB } from '../../../shared/constants/game.js';
import { canBody, canLid } from './goods.js';

// Moments, in seconds after E.
export const WHEN = { land: 0.38, open: 0.52, pull: 0.6, shut: JOB.trapTime - 0.42 };
const MOUTH = 0.5, HINGE = 0.15, BITS = 90; // m: how high the opening is, how far out the hinge; sparks
const clamp01 = (v) => Math.max(0, Math.min(1, v)), smooth = (t) => t * t * (3 - 2 * t);

export function createTraps(scene) {
  const now = new Map(), green = new THREE.Color(0x70ff60), glow = new THREE.Vector3();
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15 });
  const cone = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 }, uLevel: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uTime; uniform float uLevel;
      void main() { // ribbons winding down into the can
        float a = fract(vUv.x * 3.0 + vUv.y * 1.6 - uTime * 2.4), b = fract(vUv.x * 5.0 + vUv.y * 2.2 - uTime * 3.4);
        float r = smoothstep(0.32, 0.0, abs(a - 0.5)) * 0.7 + smoothstep(0.14, 0.0, abs(b - 0.5)) * 0.5;
        gl_FragColor = vec4(mix(vec3(0.75, 1.0, 0.5), vec3(0.15, 0.9, 0.35), vUv.y) * (r + 0.12) * pow(1.0 - vUv.y, 1.3) * uLevel, 1.0);
      }`,
  });
  const funnel = new THREE.CylinderGeometry(0.85, 0.1, 1.7, 40, 10, true).translate(0, 0.85, 0);
  const sparkle = new THREE.PointsMaterial({ color: 0xa8ff80, size: 0.045, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const flash = new THREE.MeshBasicMaterial({ color: 0xc8ff9a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });

  function make(t, from) {
    const root = new THREE.Group(), can = new THREE.Group(), hinge = new THREE.Group();
    const mesh = (parts) => { const m = new THREE.Mesh(mergeGeometries(parts.map((g) => { g.setIndex(null); return g; })), paint); m.castShadow = m.receiveShadow = true; return m; };
    const lid = mesh(canLid());
    lid.position.set(0, 0, HINGE); hinge.position.set(0, MOUTH - 0.05, -HINGE); hinge.add(lid); can.add(mesh(canBody(0x2fae48)), hinge); root.add(can);
    const swirl = new THREE.Mesh(funnel, cone); swirl.position.y = MOUTH - 0.05; swirl.visible = false;
    const at = new Float32Array(BITS * 3), seeds = Array.from({ length: BITS }, () => [Math.random() * 6.28, Math.random(), 0.6 + Math.random() * 0.9]);
    const bits = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(at, 3)), sparkle);
    bits.frustumCulled = false; bits.visible = false;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2), flash); ring.position.y = 0.06; ring.visible = false;
    root.add(swirl, bits, ring);
    root.position.set(t.x, 0, t.z);
    scene.add(root);
    return { root, can, hinge, swirl, at, bits, seeds, ring, x: t.x, z: t.z, from: from.clone(), age: 0, done: 0 };
  }
  const drop = (o) => { o.root.removeFromParent(); o.root.traverse((m) => { if (m.geometry && m.geometry !== funnel) m.geometry.dispose(); }); };

  return {
    events: [], // what happened this frame, for foley.js: { what, at }
    // The pull on one monster just now: null, or { x, y, z, k } with k from 0 to 1.
    pull(id) { const o = now.get(id); return o && o.age > WHEN.pull ? { x: o.x, y: MOUTH, z: o.z, k: clamp01((o.age - WHEN.pull) / (WHEN.shut - WHEN.pull)) } : null; },
    // traps: view.traps. hand(id): where somebody's throwing hand is, in the world.
    // light: the one your lamp bounces off the walls, already set for this frame. It is borrowed
    // while a trap glows: a light of our own would cost time in every frame, trap or no trap.
    update(dt, traps, hand, light) {
      this.events.length = 0;
      let bright = 0;
      for (const [id, o] of now) if (!traps.some((t) => t.id === id)) { drop(o); now.delete(id); }
      for (const t of traps) {
        if (!now.has(t.id)) { now.set(t.id, make(t, hand(t.by))); this.events.push({ what: 'throw', at: hand(t.by).toArray() }); }
        const o = now.get(t.id), was = o.age, at = [o.x, 0.4, o.z];
        o.age += dt;
        const past = (when) => was < when && o.age >= when, { age } = o;
        for (const what of ['land', 'open', 'pull', 'shut']) if (past(WHEN[what])) this.events.push({ what, at });

        // Through the air, end over end, and a small hop as it lands.
        const fly = clamp01(age / WHEN.land), hop = clamp01((age - WHEN.land) / 0.14);
        o.can.position.set((o.from.x - o.x) * (1 - fly), (o.from.y - 0.25) * (1 - fly) + Math.sin(fly * Math.PI) * 0.45 + Math.sin(hop * Math.PI) * 0.07, (o.from.z - o.z) * (1 - fly));
        o.can.rotation.set((1 - fly) * -9, 0, Math.sin(hop * Math.PI) * 0.2);

        // The lid: springs open past where it stops, slams.
        const up = clamp01((age - WHEN.open) / 0.16), shut = clamp01((age - WHEN.shut) / 0.07);
        o.hinge.rotation.x = -(up * 1.9 + Math.sin(up * Math.PI) * 0.5) * (1 - shut);

        const pulling = age > WHEN.open && age < WHEN.shut, k = clamp01((age - WHEN.open) / 0.25) * (pulling ? 1 : 0);
        o.swirl.visible = o.bits.visible = pulling;
        if (pulling) {
          cone.uniforms.uTime.value = age; cone.uniforms.uLevel.value = k * 0.8;
          o.swirl.scale.set(k, 0.4 + 0.6 * k, k);
          o.seeds.forEach(([a, t0, wide], i) => { // each spark winds inwards and down
            const p = (t0 + age * 1.5) % 1, r = wide * (1 - p) ** 1.2 * k, turn = a + p * 9;
            o.at[i * 3] = Math.cos(turn) * r; o.at[i * 3 + 1] = MOUTH + (1 - p) * 1.5 * wide; o.at[i * 3 + 2] = Math.sin(turn) * r;
          });
          o.bits.geometry.attributes.position.needsUpdate = true;
          o.can.position.x += (Math.random() - 0.5) * 0.012; o.can.rotation.z += (Math.random() - 0.5) * 0.03; // straining
          bright = Math.max(bright, k * (9 + Math.sin(age * 43) * 3));
          glow.set(o.x, MOUTH + 0.35, o.z);
        }
        // Shut: a ring of light over the floor, and it bangs about from the inside.
        const after = age - WHEN.shut;
        o.ring.visible = after > 0 && after < 0.35;
        if (o.ring.visible) { const w = after / 0.35; o.ring.scale.setScalar(0.2 + smooth(w) * 1.8); flash.opacity = (1 - w) * 0.9; }
        if (after > 0) {
          const fight = Math.max(0, 1 - after / 0.5);
          o.can.position.y = Math.abs(Math.sin(after * 24)) * 0.11 * fight; o.can.rotation.set(Math.sin(after * 31) * 0.16 * fight, after * 1.5 * fight, Math.sin(after * 26 + 1) * 0.2 * fight);
          bright = Math.max(bright, 16 * Math.max(0, 1 - after / 0.25));
          glow.set(o.x, 0.6, o.z);
        }
      }
      if (bright > light.intensity) { light.intensity = bright; light.color.copy(green); light.position.copy(glow); }
    },
  };
}
