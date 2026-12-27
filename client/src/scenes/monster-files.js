// Reads what the monster pipeline makes (art/build.py, tools/pack-monsters.mjs): bodies in three
// weights that share their points, a skeleton, and each monster's own clips.
import * as THREE from 'three';

const files = {}, pictures = {}, base = () => `${import.meta.env?.BASE_URL ?? '/client/public/'}monsters/`;
export function loadMonster(kind) {
  return (files[kind] ||= fetch(`${base()}${kind}.bin`).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); }).then((buf) => {
    const size = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, size))), from = 4 + size, layers = {}, clips = {};
    for (const l of head.layers) {
      const q = new Uint16Array(buf, from + l.pos, l.count * 4), p = new Float32Array(l.count * 3);
      for (let i = 0; i < l.count; i++) for (let a = 0; a < 3; a++) p[i * 3 + a] = l.lo[a] + (q[i * 4 + a] / 65535) * l.size;
      const shared = {
        position: new THREE.BufferAttribute(p, 3), normal: new THREE.BufferAttribute(new Int8Array(buf, from + l.nor, l.count * 4), 4, true), color: new THREE.BufferAttribute(new Uint8Array(buf, from + l.col, l.count * 4), 4, true), uv: new THREE.BufferAttribute(new Uint16Array(buf, from + l.uv, l.count * 2), 2, true),
        skinIndex: new THREE.BufferAttribute(new Uint8Array(buf, from + l.skinI, l.count * 4), 4), skinWeight: new THREE.BufferAttribute(new Uint8Array(buf, from + l.skinW, l.count * 4), 4, true),
      };
      layers[l.name] = l.lods.map(([at, n]) => { const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(shared)) g.setAttribute(k, a); g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, from + at, n), 1)); return g; });
    }
    for (const c of head.clips) clips[c.name] = { ...c, q: new Int16Array(buf, from + c.q, c.n * c.bones.length * 4), p: c.p === null ? null : new Int16Array(buf, from + c.p, c.n * head.movers.length * 3) };
    return { ...head, clips, layers };
  }).catch((e) => { delete files[kind]; throw e; }));
}
// The relief baked from the sculpture: which way it faces in red and green, how deep it lies in blue.
export function reliefOf(kind) {
  if (!pictures[kind]) { const t = pictures[kind] = new THREE.TextureLoader().load(`${base()}${kind}.webp`); t.colorSpace = THREE.NoColorSpace; t.flipY = true; t.anisotropy = 2; }
  return pictures[kind];
}

// Several clips at once, each with its own share, into one pose: q (4 for each bone), p (3 for each bone that moves).
export class Mixer {
  constructor(file) { this.file = file; this.n = file.bones.length; this.q = new Float32Array(this.n * 4); this.p = new Float32Array(file.movers.length * 3); this.sum = new Float32Array(this.n); }
  begin() { this.q.fill(0); this.p.fill(0); this.sum.fill(0); this.all = 0; }
  // at: 0..1 through the clip
  add(name, at, share) {
    const c = this.file.clips[name]; if (!c || share < 0.004) return; const { q, sum } = this, last = c.n - 1, f = c.loop ? (((at % 1) + 1) % 1) * c.n : Math.max(0, Math.min(1, at)) * last, a = Math.min(last, Math.floor(f)), b = c.loop ? (a + 1) % c.n : Math.min(last, a + 1), t = f - a, B = c.bones.length, k = share / 32767; this.all += share;
    for (let i = 0; i < B; i++) {
      const o = c.bones[i] * 4, A = (a * B + i) * 4, Z = (b * B + i) * 4; let x = (c.q[A] + (c.q[Z] - c.q[A]) * t) * k, y = (c.q[A + 1] + (c.q[Z + 1] - c.q[A + 1]) * t) * k, z = (c.q[A + 2] + (c.q[Z + 2] - c.q[A + 2]) * t) * k, w = (c.q[A + 3] + (c.q[Z + 3] - c.q[A + 3]) * t) * k;
      if (q[o] * x + q[o + 1] * y + q[o + 2] * z + q[o + 3] * w < 0) { x = -x; y = -y; z = -z; w = -w; } q[o] += x; q[o + 1] += y; q[o + 2] += z; q[o + 3] += w; sum[c.bones[i]] += share;
    }
    if (c.p) { const M = this.p.length; for (let i = 0; i < M; i++) this.p[i] += ((c.p[a * M + i] + (c.p[b * M + i] - c.p[a * M + i]) * t) / 8000) * share; }
  }
  end() {
    const { q, p, sum, all } = this; if (!all) return;
    for (let b = 0; b < this.n; b++) { const o = b * 4, rest = all - sum[b]; if (rest > 0) q[o + 3] += q[o + 3] < 0 ? -rest : rest; const l = Math.hypot(q[o], q[o + 1], q[o + 2], q[o + 3]) || 1; for (let a = 0; a < 4; a++) q[o + a] /= l; }
    for (let i = 0; i < p.length; i++) p[i] /= all;
  }
}
