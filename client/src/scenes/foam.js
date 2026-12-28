// Fire-stop foam, as it is on a building site: squirted on, swells into lumps that sag
// into one another, skins over and goes brown. Fills a doorway, lies on the floor, sticks to legs, and comes off in
// lumps. The rules are in shared/sim/foam.js; stage 4 is a whole plug, 1 is nearly gone.
import * as THREE from 'three';
import { lit } from './gi.js';
import { getTextures } from './textures.js';

const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; }
const clamp01 = (v) => Math.max(0, Math.min(1, v)), step = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const PALE = new THREE.Color(0x666052), CRUST = new THREE.Color(0x544932), DEEP = new THREE.Color(0x3a2f1e), DIRT = new THREE.Color(0x443f36), mixed = new THREE.Color();
// It swells in lumps of every size that press into one another: how far out the surface is here
// (0 in a crease, 1 on top of a lump). No rows: rows look like mattresses.
function lumps(x, y, seed, wide = 0.42) {
  const u = (x + 0.16 * (noise(x * 2.3 + seed, y * 2.3) - 0.5)) / wide + seed * 7, v = (y + 0.16 * (noise(x * 2.3 + 9, y * 2.3 + seed) - 0.5)) / wide + seed * 3, i = Math.floor(u), j = Math.floor(v);
  let sum = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const h = hash(i + a, j + b), d = Math.hypot(i + a + 0.1 + 0.8 * h - u, (j + b + 0.1 + 0.8 * hash(j + b, i + a + 5) - v) * 1.15) - 0.45 * h; sum += Math.exp(-7 * d); }
  const near = -Math.log(sum) / 7, dome = 1 - step(-0.35, 0.75, near), melted = step(0.3, 0.7, noise(x * 1.7 + seed * 3, y * 1.4)); // soft where two meet; here and there they have run together
  return [dome + (0.75 - dome) * 0.6 * melted];
}
const paint = (out, x, y, seed, torn = 0) => { mixed.copy(CRUST).lerp(PALE, step(0.3, 0.72, noise(x * 3.1 + seed, y * 4.3)) * 0.85); mixed.lerp(DIRT, step(0.62, 0.86, noise(x * 5 + 9, y * 5 + seed)) * 0.55).lerp(DEEP, (1 - step(0.05, 0.6, out)) * 0.5); return mixed.lerp(PALE, torn * 0.75).multiplyScalar(0.86 + 0.28 * hash(Math.round(x * 31), Math.round(y * 29))); };

const W = 1.8, H = 2.2, NX = 30, NY = 46; // the doorway it is modelled in; others are stretched to
function plug(stage) {
  const at = [], col = [], uv = [], index = [], bite = [9, 1.02, 0.66, 0.34, 0][stage], left = (x, y) => Math.hypot(x * 0.95, (y - 0.95) * 0.72) + 0.3 * (noise(x * 3.4, y * 3.4) - 0.5) + 0.1 * (noise(x * 11, y * 11) - 0.5) - bite, thick = (x, y) => { // half as thick as this, here
    const u = x / (W / 2 + 0.17), v = y / (H + 0.13), edge = Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 7)) * Math.sqrt(Math.max(0, 1 - v ** 9)); let t = (0.15 + 0.2 * Math.max(0, 1 - v) ** 2.4 + 0.1 * noise(x * 2 + 5, y * 1.6)) * edge;
    if (bite) t *= step(-0.02, 0.2, left(x, y));
    return t;
  };
  const keep = [];
  for (const side of [1, -1]) for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    let x = (i / NX - 0.5) * (W + 0.34), y = (j / NY) * (H + 0.13); const whole = !bite || left(x, y) > 0;
    if (!whole) { const l = Math.hypot(x, y - 0.95) || 1, dx = x / l, dy = (y - 0.95) / l; for (let k = 0; k < 60 && left(x, y) < 0; k++) { x += dx * 0.02; y = Math.max(0, Math.min(H + 0.13, y + dy * 0.02)); } } // the rim of the hole, not its steps
    const seed = side > 0 ? 0.3 : 4.6, t = thick(x, y), sag = y + 0.24 * (1 - (x / 1.05) ** 2), [out] = lumps(x, sag, seed);
    const fat = 0.2, lump = 0.13 * (noise(x * 1.9 + seed, sag * 1.7) - 0.4) + 0.05 * (noise(x * 6 + seed, sag * 6) - 0.5), z = side * Math.max(0, t + Math.min(1, t * 6) * (out * fat + lump + 0.03 * noise(x * 13, y * 13)));
    const torn = bite ? 1 - step(0.02, 0.17, t) : 0, c = paint(out, x, sag, seed, torn); at.push(x + 0.02 * (noise(y * 5, side + 3) - 0.5), y, z); col.push(c.r, c.g, c.b); uv.push(x * 1.4, y * 1.4); keep.push(whole);
  }
  const row = NX + 1, half = row * (NY + 1);
  for (let s = 0; s < 2; s++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = s * half + j * row + i, b = a + 1, c = a + row, d = c + 1; if (![a, b, c, d].some((k) => keep[k])) continue; index.push(...(s ? [a, c, b, b, c, d] : [a, b, c, b, d, c])); }
  return shape(at, col, uv, index);
}
function shape(at, col, uv, index) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g; }
// On the floor, 0.7 m round: a flat spill, not a bun.
function spill() {
  const at = [], col = [], uv = [], index = [], R = 9, A = 26;
  for (let r = 0; r <= R; r++) for (let a = 0; a < A; a++) { const k = r / R, w = (a / A) * 6.283, wide = 0.7 * (0.72 + 0.42 * noise(Math.cos(w) * 1.6 + 5, Math.sin(w) * 1.6 + 5)), x = Math.cos(w) * k * wide, z = Math.sin(w) * k * wide, [out] = lumps(x, z, 1.7, 0.26), y = (1 - k ** 3) * (0.11 + 0.08 * noise(x * 4, z * 4) + 0.06 * out); const c = paint(out, x, z, 2, 0); at.push(x, y, z); col.push(c.r, c.g, c.b); uv.push(x * 1.4, z * 1.4); }
  for (let r = 0; r < R; r++) for (let a = 0; a < A; a++) { const b = (a + 1) % A, p = r * A + a, q = r * A + b, s = p + A, t = q + A; index.push(p, q, s, q, t, s); }
  return shape(at, col, uv, index);
}
// A torn-off piece.
function chunk() { const g = new THREE.IcosahedronGeometry(1, 1).toNonIndexed(), p = g.attributes.position, col = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.68 + 0.5 * noise(x * 2.4 + 7, y * 2.4 + z * 1.9 + 7), [out] = lumps(x, y, 0.4, 0.8), c = paint(out, x, y + z, 3, 0); p.setXYZ(i, x * k, y * k * 0.78, z * k); col.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; }

export function createFoam(scene, preset) {
  const t = getTextures(preset), material = lit(new THREE.MeshStandardMaterial({ vertexColors: true, normalMap: t.bumps('plaster'), normalScale: new THREE.Vector2(1.1, 1.1), roughness: 1, metalness: 0, side: THREE.DoubleSide }));
  const plugs = [1, 2, 3, 4].map(plug), flat = spill(), bit = chunk(), now = new Map(), N = 110, BITS = 70; // the rest of them sit on monsters
  const bits = new THREE.InstancedMesh(bit, material, N); bits.instanceMatrix.setUsage(THREE.DynamicDrawUsage); bits.frustumCulled = false; bits.count = 0; scene.add(bits);
  const loose = Array.from({ length: BITS }, () => ({ left: 0 })), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(); let next = 0, first = true;
  const rnd = (k) => (Math.random() - 0.5) * 2 * k, spare = [new THREE.Mesh(plugs[3], material), new THREE.Mesh(flat, material)]; for (const m of spare) { m.visible = false; m.castShadow = m.receiveShadow = true; scene.add(m); }
  const drop = (n, x, y, z, w, h, fast = 1.2, big = 1) => { for (let i = 0; i < n; i++) Object.assign(loose[next = (next + 1) % BITS], { x: x + rnd(w / 2), y: y + rnd(h / 2), z: z + rnd(w / 2), vx: rnd(fast), vy: Math.random() * fast, vz: rnd(fast), r: big * (0.025 + Math.random() ** 2 * 0.1), turn: Math.random() * 6, spin: rnd(6), left: 1.6 + Math.random() * 1.4, floor: 0 }); };
  return {
    material, bit, drop,
    warm() { const at = scene.children.length; for (const m of spare) m.visible = true; bits.count = 1; bits.setMatrixAt(0, M.makeScale(0.001, 0.001, 0.001)); return () => { for (const m of spare) m.visible = false; bits.count = 0; return at; }; },
    // list: view.foam. monsters: as drawn; those with foam on them have it round the legs.
    update(dt, list, monsters) {
      for (const [id, o] of now) if (!list.some((f) => f.id === id)) { drop(o.f.low ? 8 : 30, o.f.x, o.f.y + o.f.h * 0.45, o.f.z, o.f.low ? 0.9 : 1.2, o.f.h * 0.8); o.mesh.removeFromParent(); now.delete(id); }
      for (const f of list) {
        let o = now.get(f.id); if (!o) { const mesh = new THREE.Mesh(f.low ? flat : plugs[f.stage - 1], material); mesh.castShadow = mesh.receiveShadow = true; mesh.position.set(f.x, f.y, f.z); mesh.rotation.y = (f.axis === 'x' ? Math.PI / 2 : 0) + (f.id % 2) * Math.PI; scene.add(mesh); now.set(f.id, o = { mesh, f, age: first ? 9 : 0, stage: f.stage }); }
        o.age += dt; o.f = f; if (f.stage !== o.stage) { drop(f.stage < o.stage ? 12 : 0, f.x, f.y + 1, f.z, 1, 1); o.stage = f.stage; o.jolt = 0.25; }
        // It creeps in from the frame, closes in the middle, and goes on swelling out of both sides.
        if (!f.low) { const shape = plugs[Math.min(f.stage, 1 + Math.floor(o.age / 0.085)) - 1]; if (o.mesh.geometry !== shape) o.mesh.geometry = shape; }
        o.jolt = Math.max(0, (o.jolt || 0) - dt); const k = clamp01(o.age / 0.34), up = 1 - (1 - k) ** 2, out = 0.25 + 0.75 * step(0.05, 0.75, o.age), shiver = Math.sin(o.age * 60) * o.jolt * 0.05;
        if (f.low) o.mesh.scale.set(out, up, out); else o.mesh.scale.set(f.w / W, f.h / H, out + shiver);
      }
      first = false; let n = 0;
      for (const b of loose) { if (b.left <= 0) continue; b.left -= dt; b.vy -= 10 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.turn += b.spin * dt; if (b.y < b.r * 0.6) { b.y = b.r * 0.6; b.vy *= -0.15; b.vx *= 0.6; b.vz *= 0.6; b.spin *= 0.4; } bits.setMatrixAt(n++, M.compose(P.set(b.x, b.y, b.z), Q.setFromEuler(E.set(b.turn, b.turn * 0.7, 0)), S.setScalar(b.r * Math.min(1, b.left * 3)))); }
      for (const m of monsters) if (m.foamed) { const legs = m.kind === 'grub' ? 0.5 : 1; for (let i = 0; i < 12 && n < N; i++) { const a = hash(i, 3) * 6.283 + m.yaw, h = 0.05 + 0.62 * legs * hash(i, 5) ** 1.4, r = 0.36 - h * 0.2; bits.setMatrixAt(n++, M.compose(P.set(m.x + Math.cos(a) * r, m.y + h, m.z - Math.sin(a) * r), Q.setFromEuler(E.set(i, a, i * 2)), S.set(0.12 + 0.08 * hash(i, 9), 0.15 + 0.12 * hash(i, 8), 0.12 + 0.07 * hash(i, 7)))); } if (Math.random() < 0.05 && m.speed > 0.5) drop(1, m.x, m.y + 0.3, m.z, 0.4, 0.3, 0.5, 0.6); }
      bits.count = n; if (n) bits.instanceMatrix.needsUpdate = true;
    },
  };
}
