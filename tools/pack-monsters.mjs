// The last step of the monster pipeline (art/build.py does the rest, in Blender): two lighter
// versions for further away, small numbers, one file each.
//   node tools/pack-monsters.mjs [names]   .cache/monsters/<name>.raw + .nrm -> client/public/monsters/<name>.bin + .webp
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const FROM = '.cache/monsters', TO = 'client/public/monsters', only = process.argv.slice(2), MID = { body: 5200, wrap: 1100 }, FAR = { body: 1700, wrap: 400 };
mkdirSync(TO, { recursive: true }); let all = 0;
for (const name of readdirSync(FROM).filter((f) => f.endsWith('.raw')).map((f) => f.slice(0, -4))) {
  if (only.length && !only.includes(name)) continue;
  const buf = readFileSync(`${FROM}/${name}.raw`), size = buf.readUInt32LE(0), raw = JSON.parse(buf.subarray(4, 4 + size)), F = ([o, n]) => new Float32Array(buf.buffer.slice(buf.byteOffset + 4 + size + o, buf.byteOffset + 4 + size + o + n * 4)), chunks = []; let at = 0;
  const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - (b.length % 4)) % 4, from = at; chunks.push(b, Buffer.alloc(pad)); at += b.length + pad; return from; };
  const head = { bones: raw.bones, springs: raw.springs, eyes: raw.eyes, how: raw.how, movers: raw.movers, clips: [], layers: [] }, said = [];
  for (const l of raw.layers) {
    let pos = F(l.pos), nor = F(l.nor), uv = F(l.uv), col = F(l.col), skinI = F(l.skinI), skinW = F(l.skinW), index = Uint32Array.from(F(l.index)); const n0 = pos.length / 3;
    // Lighter versions use the same points. What a bone holds and which way it faces both count.
    const extra = new Float32Array(n0 * 6); for (let i = 0; i < n0; i++) for (let a = 0; a < 3; a++) { extra[i * 6 + a] = nor[i * 3 + a]; extra[i * 6 + 3 + a] = col[i * 4 + a]; }
    const less = (ix, want) => MeshoptSimplifier.simplifyWithAttributes(ix, pos, 3, extra, 6, [0.25, 0.25, 0.25, 0.4, 0.4, 0.4], null, Math.min(ix.length, want * 3), 1, ['Permissive', 'Prune'])[0];
    let lods = [index, less(index, MID[l.name]), less(index, FAR[l.name])];
    const [map, n] = MeshoptEncoder.reorderMesh(lods[0], true, true), take = (a, k, T, f) => { const o = new T(n * k); for (let i = 0; i < n0; i++) if (map[i] !== 0xffffffff) for (let q = 0; q < k; q++) o[map[i] * k + q] = f(a[i * k + q], q, i); return o; };
    lods = lods.map((ix, i) => (i ? ix.map((v) => map[v]) : ix)); if (n > 65535) throw new Error(`${name}: too many points`);
    const lo = [0, 1, 2].map((a) => { let m = 9; for (let i = a; i < pos.length; i += 3) m = Math.min(m, pos[i]); return m; }), big = Math.max(...[0, 1, 2].map((a) => { let m = -9; for (let i = a; i < pos.length; i += 3) m = Math.max(m, pos[i]); return m - lo[a]; }));
    const wide = (a) => { const o = new Float32Array(n0 * 4); for (let i = 0; i < n0; i++) for (let q = 0; q < 3; q++) o[i * 4 + q] = a[i * 3 + q]; return o; };
    const w = new Float32Array(n0 * 4); for (let i = 0; i < n0; i++) { let s = 0; for (let q = 1; q < 4; q++) s += w[i * 4 + q] = Math.round(skinW[i * 4 + q] * 255); w[i * 4] = 255 - s; }
    head.layers.push({ name: l.name, count: n, lo, size: big, pos: put(take(wide(pos), 4, Uint16Array, (v, q) => (q < 3 ? Math.round(((v - lo[q]) / big) * 65535) : 0))), nor: put(take(wide(nor), 4, Int8Array, (v) => Math.round(Math.max(-1, Math.min(1, v)) * 127))), uv: put(take(uv, 2, Uint16Array, (v) => Math.round(Math.max(0, Math.min(1, v)) * 65535))),
      col: put(take(col, 4, Uint8Array, (v) => Math.round(Math.max(0, Math.min(1, v)) * 255))), skinI: put(take(skinI, 4, Uint8Array, (v) => v)), skinW: put(take(w, 4, Uint8Array, (v) => v)), lods: lods.map((ix) => [put(Uint16Array.from(ix)), ix.length]) });
    said.push(`${l.name} ${lods.map((x) => (x.length / 3000).toFixed(1)).join('/')}k triangles, ${n} points`);
  }
  let reach = 0;
  for (const c of raw.clips) { // only the bones that a clip really turns
    const q = F(c.q), B = raw.bones.length, used = []; for (let b = 0; b < B; b++) { let m = 0; for (let f = 0; f < c.n; f++) for (let a = 0; a < 3; a++) m = Math.max(m, Math.abs(q[(f * B + b) * 4 + a])); if (m > 0.0015) used.push(b); }
    const o = new Int16Array(c.n * used.length * 4); for (let f = 0; f < c.n; f++) used.forEach((b, i) => { for (let a = 0; a < 4; a++) o[(f * used.length + i) * 4 + a] = Math.round(q[(f * B + b) * 4 + a] * 32767); });
    const p = c.p && F(c.p), P = p && Int16Array.from(p, (v) => Math.round(v * 8000)); if (p) for (const v of p) reach = Math.max(reach, Math.abs(v));
    head.clips.push({ name: c.name, n: c.n, seconds: c.seconds, loop: c.loop, step: c.step, bones: used, q: put(o), p: P ? put(P) : null });
  }
  if (reach > 4) throw new Error(`${name}: moved further than the file can say`);
  let json = JSON.stringify(head); while ((Buffer.byteLength(json) + 4) % 4) json += ' ';
  const l = Buffer.alloc(4); l.writeUInt32LE(Buffer.byteLength(json)); writeFileSync(`${TO}/${name}.bin`, Buffer.concat([l, Buffer.from(json), ...chunks])); let pic = 0;
  if (existsSync(`${FROM}/${name}.nrm`)) { const px = readFileSync(`${FROM}/${name}.nrm`), s = Math.sqrt(px.length / 3); writeFileSync(`${FROM}/${name}.ppm`, Buffer.concat([Buffer.from(`P6\n${s} ${s}\n255\n`), px])); execFileSync('cwebp', ['-quiet', '-q', '80', '-m', '6', `${FROM}/${name}.ppm`, '-o', `${TO}/${name}.webp`]); pic = readFileSync(`${TO}/${name}.webp`).length; }
  all += at + pic; console.log(`${name.padEnd(9)} ${said.join('; ')}; ${raw.bones.length} bones, ${raw.clips.length} clips; ${((at + pic) / 1e6).toFixed(2)} MB (picture ${(pic / 1e6).toFixed(2)})`);
}
console.log(`${(all / 1e6).toFixed(1)} MB`);
