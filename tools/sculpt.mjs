// Sculpts the monsters. Each is a list of soft shapes (tools/monster-shapes.mjs, far-monsters.mjs) melted into
// one body, cut, painted, wrinkled, and given a skeleton. Writes client/public/monsters/<name>.bin
// and prints the size.   node tools/sculpt.mjs [names]
import { mkdirSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier } from 'meshoptimizer';
import { FAR_BEASTS } from './far-monsters.mjs';
import { BEASTS } from './monster-shapes.mjs';
await MeshoptSimplifier.ready;

// ---- Noise ----
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 1440662683) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const m = (a, b, t) => a + (b - a) * t;
  return m(m(m(hash(i, j, k), hash(i + 1, j, k), u), m(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), m(m(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), m(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w) - 0.5;
}
const fbm = (x, y, z) => noise(x, y, z) + noise(x * 2.1, y * 2.1, z * 2.1) * 0.5 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.25;
// How each stuff is wrinkled: metres added to the surface.
const SKINS = {
  skin: (x, y, z) => fbm(x * 9, y * 9, z * 9) * 0.007 + Math.abs(noise(x * 40, y * 90, z * 40)) * 0.0035,
  gore: (x, y, z) => fbm(x * 22, y * 14, z * 22) * 0.011 + Math.abs(noise(x * 90, y * 34, z * 90)) * 0.006,
  cloth: (x, y, z) => fbm(x * 5, y * 2.2, z * 5) * 0.03 + noise(x * 26, y * 9, z * 26) * 0.006,
  shroud: (x, y, z) => (1 - Math.abs(noise(x * 13, y * 1.6, z * 13)) * 4) * 0.022 + fbm(x * 6, y * 2, z * 6) * 0.03,
  pleat: (x, y, z) => Math.sin(Math.atan2(x, z) * 17 + noise(x * 3, y * 2, z * 3) * 3) * 0.017 * Math.max(0.15, 1 - y) + fbm(x * 4, y * 2, z * 4) * 0.014,
  stone: (x, y, z) => fbm(x * 7, y * 7, z * 7) * 0.05 + Math.max(0, noise(x * 19, y * 19, z * 19) - 0.16) * -0.07,
  wrap: (x, y, z) => Math.sin(y * 150 + noise(x * 7, y * 7, z * 7) * 9) * 0.0035 + noise(x * 40, y * 40, z * 40) * 0.003,
  hard: () => 0, tooth: (x, y, z) => noise(x * 60, y * 25, z * 60) * 0.002,
};

// ---- Shapes ----
const len = Math.hypot, clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
function turned(rot) { // undoes a turn: x, then y, then z
  if (!rot) return null;
  const [a, b, c] = rot, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  return [cb * cc, ca * sc + sa * sb * cc, sa * sc - ca * sb * cc, -cb * sc, ca * cc - sa * sb * sc, sa * cc + ca * sb * sc, sb, -sa * cb, ca * cb];
}
function compile(s) {
  const R = turned(s.rot);
  const local = (f, p) => (x, y, z) => { x -= p[0]; y -= p[1]; z -= p[2]; return R ? f(R[0] * x + R[1] * y + R[2] * z, R[3] * x + R[4] * y + R[5] * z, R[6] * x + R[7] * y + R[8] * z) : f(x, y, z); };
  if (s.ball) { const [a, b, c] = Array.isArray(s.r) ? s.r : [s.r, s.r, s.r]; s.d = local((x, y, z) => { const k = len(x / a, y / b, z / c), q = len(x / a / a, y / b / b, z / c / c); return q < 1e-9 ? -Math.min(a, b, c) : (k * (k - 1)) / q; }, s.ball); s.mid = s.ball; s.big = Math.max(a, b, c); }
  if (s.from) { const [ax, ay, az] = s.from, [bx, by, bz] = s.to, [r, q] = Array.isArray(s.r) ? s.r : [s.r, s.r], dx = bx - ax, dy = by - ay, dz = bz - az, l = dx * dx + dy * dy + dz * dz || 1e-9; s.d = (x, y, z) => { x -= ax; y -= ay; z -= az; const h = clamp((x * dx + y * dy + z * dz) / l); return len(x - dx * h, y - dy * h, z - dz * h) - (r + (q - r) * h); }; s.mid = [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2]; s.big = Math.sqrt(l) / 2 + Math.max(r, q); }
  if (s.box) { const [w, h, d] = s.size.map((v) => v / 2), e = s.round ?? 0.02; s.d = local((x, y, z) => { const a = Math.abs(x) - w + e, b = Math.abs(y) - h + e, c = Math.abs(z) - d + e; return len(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(0, Math.max(a, b, c)) - e; }, s.box); s.mid = s.box; s.big = len(w, h, d); }
  if (s.hoop) { const [r, t] = s.r, f = s.flat || 1; s.d = local((x, y, z) => len(len(x, z) - r, y / f) * Math.min(1, f) - t, s.hoop); s.mid = s.hoop; s.big = r + t * f; }
  if (s.shell) { const n = compile(s.shell), t = s.thick; s.d = (x, y, z) => Math.abs(n.d(x, y, z)) - t; s.mid = n.mid; s.big = n.big + t; }
  const c = s.color ?? 0xffffff; s.rgb = [(c >> 16) & 255, (c >> 8) & 255, c & 255]; s.k ??= 0.02; s.stuff ??= 'skin'; s.wet ??= { gore: 0.75, tooth: 0.8, hard: 0.35, skin: 0.35, stone: 0.05 }[s.stuff] ?? 0;
  return s;
}

// Arms are sculpted held out from the body so nothing sticks to it, then folded back down.
const isArm = (bone, S) => bone && new RegExp(`^(arm|fore|hand|grip)${S}$`).test(bone);
function hold(s, bones, angle) {
  for (const [S, q] of [['R', 1], ['L', -1]]) if (angle && isArm(s.bone, S)) {
    const [, , sx, sy] = bones.find(([b]) => b === `arm${S}`), c = Math.cos(angle), n = Math.sin(angle) * q, d = s.d, [mx, my, mz] = s.mid;
    s.d = (x, y, z) => { x -= sx; y -= sy; return d(sx + x * c + y * n, sy - x * n + y * c, z); };
    s.mid = [sx + (mx - sx) * c - (my - sy) * n, sy + (mx - sx) * n + (my - sy) * c, mz];
  }
  return s;
}
function letDown(m, bones, angle) {
  const n = m.pos.length / 3, turn = bones.map(([b]) => ['R', 'L'].map((S) => isArm(b, S) && [bones.find(([a]) => a === `arm${S}`), S === 'R' ? 1 : -1]).find(Boolean));
  for (let i = 0; i < n; i++) {
    const x = m.pos[i * 3], y = m.pos[i * 3 + 1], u = m.nor[i * 3], v = m.nor[i * 3 + 1]; let X = 0, Y = 0, U = 0, W = 0;
    for (let a = 0; a < 4; a++) {
      const w = m.skinW[i * 4 + a] / 255, t = turn[m.skinI[i * 4 + a]]; if (!w) continue;
      if (!t) { X += x * w; Y += y * w; U += u * w; W += v * w; continue; }
      const [, , sx, sy] = t[0], c = Math.cos(angle), k = Math.sin(angle) * t[1], dx = x - sx, dy = y - sy;
      X += (sx + dx * c + dy * k) * w; Y += (sy - dx * k + dy * c) * w; U += (u * c + v * k) * w; W += (-u * k + v * c) * w;
    }
    m.pos[i * 3] = X; m.pos[i * 3 + 1] = Y; m.nor[i * 3] = U; m.nor[i * 3 + 1] = W;
  }
  return m;
}

// The melted body at one place. full: also colour and wetness.
const out = { d: 0, c: [0, 0, 0], wet: 0 };
function field(list, x, y, z, full) {
  let d = 9, r = 0, g = 0, b = 0, wet = 0, bump = 0;
  for (const s of list) {
    if (s.paint) continue;
    let e = s.d(x, y, z), h; const { k } = s;
    if (s.cut) { h = clamp(0.5 - (0.5 * (d + e)) / k); if (h <= 0) continue; d = d + (-e - d) * h + k * h * (1 - h); } else { h = clamp(0.5 + (0.5 * (d - e)) / k); if (h <= 0) continue; d = d + (e - d) * h - k * h * (1 - h); }
    const f = h * h * (3 - 2 * h); r += (s.rgb[0] - r) * f; g += (s.rgb[1] - g) * f; b += (s.rgb[2] - b) * f; wet += (s.wet - wet) * f;
    if (Math.abs(d) < 0.09) bump += ((s.fine || SKINS[s.stuff](x, y, z)) * (s.rough ?? 1) - bump) * f; else bump *= 1 - f;
  }
  d -= bump;
  if (!full) return d;
  for (const s of list) if (s.paint) { const h = clamp(0.5 - s.d(x, y, z) / s.k + (s.ragged || 0) * noise(x * 30, y * 30, z * 30) * 2) * s.paint * (s.where ? s.where(x, y, z) : 1); r += (s.rgb[0] - r) * h; g += (s.rgb[1] - g) * h; b += (s.rgb[2] - b) * h; wet += ((s.wet || wet) - wet) * h; }
  out.d = d; out.c[0] = r; out.c[1] = g; out.c[2] = b; out.wet = wet;
  return d;
}

// ---- Surface: one point per grid cell the surface passes through, pulled onto it. ----
function mesh(shapes, regions, bones) {
  const pos = [], nor = [], col = [], skinI = [], skinW = [], index = [];
  for (const { min, max, h } of regions) {
    const mid = min.map((v, i) => (v + max[i]) / 2), half = len(...min.map((v, i) => (max[i] - v) / 2));
    const list = shapes.filter((s) => s.cut || s.paint ? len(s.mid[0] - mid[0], s.mid[1] - mid[1], s.mid[2] - mid[2]) < half + s.big + 0.1 : len(s.mid[0] - mid[0], s.mid[1] - mid[1], s.mid[2] - mid[2]) < half + s.big + 0.12);
    const [nx, ny, nz] = min.map((v, i) => Math.ceil((max[i] - v) / h) + 1), v = new Float32Array(nx * ny * nz), at = (i, j, k) => (k * ny + j) * nx + i, B = 6;
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
      const near = field(list, min[0] + (i + B / 2) * h, min[1] + (j + B / 2) * h, min[2] + (k + B / 2) * h), skip = Math.abs(near) > B * h * 1.25 + 0.03;
      for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) v[at(a, b, c)] = skip ? near : field(list, min[0] + a * h, min[1] + b * h, min[2] + c * h);
    }
    const id = new Int32Array(nx * ny * nz).fill(-1), first = pos.length / 3;
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let n = 0, x = 0, y = 0, z = 0;
      const edge = (a, b, c, d, e, f) => { const p = v[at(i + a, j + b, k + c)], q = v[at(i + d, j + e, k + f)]; if (p < 0 === q < 0) return; const t = p / (p - q); x += a + (d - a) * t; y += b + (e - b) * t; z += c + (f - c) * t; n++; };
      for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 1]]) { edge(0, a, b, 1, a, b); edge(a, 0, b, a, 1, b); edge(a, b, 0, a, b, 1); }
      if (!n) continue;
      id[at(i, j, k)] = pos.length / 3;
      let px = min[0] + (i + x / n) * h, py = min[1] + (j + y / n) * h, pz = min[2] + (k + z / n) * h;
      const e = h * 0.45, g = [field(list, px + e, py, pz) - field(list, px - e, py, pz), field(list, px, py + e, pz) - field(list, px, py - e, pz), field(list, px, py, pz + e) - field(list, px, py, pz - e)], l = len(...g) || 1;
      for (let a = 0; a < 3; a++) g[a] /= l;
      // Light that reaches it: less in creases and under overhangs.
      let open = 0; for (const [s, w] of [[0.012, 0.3], [0.03, 0.3], [0.07, 0.25], [0.14, 0.15]]) open += w * clamp(field(list, px + g[0] * s, py + g[1] * s, pz + g[2] * s) / s + 0.05);
      field(list, px, py, pz, true);
      const shade = 0.22 + 0.78 * open, mottle = 0.9 + fbm(px * 14, py * 14, pz * 14) * 0.32;
      pos.push(px, py, pz); nor.push(...g); col.push(...out.c.map((c) => Math.max(0, Math.min(255, c * shade * mottle))), out.wet * 255);
      // Bones: whichever shapes are nearest, blended over a few centimetres.
      const near = new Map(); for (const s of list) if (!s.cut && !s.paint && s.bone) { const d = s.d(px, py, pz); if (d < (near.get(s.bone) ?? 0.4)) near.set(s.bone, d); }
      const least = Math.min(...near.values()), w = [...near].map(([b, d]) => [bones.findIndex(([m]) => m === b), Math.exp(-(d - least) / 0.022)]).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = w.reduce((a, [, q]) => a + q, 0);
      while (w.length < 4) w.push([0, 0]);
      const q = w.map(([, a]) => Math.round((a / sum) * 255)); q[0] += 255 - q.reduce((a, b) => a + b, 0);
      skinI.push(...w.map(([b]) => b)); skinW.push(...q);
    }
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) index.push(a, c, b, a, d, c); else index.push(a, b, c, a, c, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const p = v[at(i, j, k)] < 0;
      if (p !== v[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !p);
      if (p !== v[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !p);
      if (p !== v[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !p);
    }
    void first;
  }
  return { pos, nor, col, skinI, skinW, index };
}

// Fewer triangles, spent where the shape or the colour changes. Returns a body for close by, and
// a shorter list of triangles over the same points for far away.
const NEAR = { body: 26000, wrap: 7000 }, FAR = { body: 5500, wrap: 1400 };
function slim(m, layer) {
  const n = m.pos.length / 3, pos = Float32Array.from(m.pos), extra = new Float32Array(n * 6), w = [0.35, 0.35, 0.35, 0.7, 0.7, 0.7];
  for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { extra[i * 6 + a] = m.nor[i * 3 + a]; extra[i * 6 + 3 + a] = m.col[i * 4 + a] / 255; }
  const less = (index, want) => MeshoptSimplifier.simplifyWithAttributes(index, pos, 3, extra, 6, w, null, Math.min(index.length, want * 3), 1, ['LockBorder'])[0];
  const near = less(Uint32Array.from(m.index), NEAR[layer]), far = less(near, FAR[layer]), [map, count] = MeshoptSimplifier.compactMesh(near);
  const take = (a, k) => { const o = new Array(count * k); for (let i = 0; i < n; i++) if (map[i] !== 0xffffffff) for (let q = 0; q < k; q++) o[map[i] * k + q] = a[i * k + q]; return o; };
  return { pos: take(m.pos, 3), nor: take(m.nor, 3), col: take(m.col, 4), skinI: take(m.skinI, 4), skinW: take(m.skinW, 4), index: near, far: far.map((i) => map[i]) };
}

// ---- To a file: a line of JSON, then the numbers. ----
mkdirSync('client/public/monsters', { recursive: true });
const only = process.argv.slice(2);
for (const [name, make] of Object.entries({ ...BEASTS, ...FAR_BEASTS })) {
  if (only.length && !only.includes(name)) continue;
  const t = performance.now(), { bones, layers, size: whole = 1 } = make(), chunks = [], head = { bones: bones.map(([n, up, ...at]) => [n, up, ...at.map((v) => +(v * whole).toFixed(4))]), layers: [] }; let at = 0;
  const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - (b.length % 4)) % 4, from = at; chunks.push(b, Buffer.alloc(pad)); at += b.length + pad; return from; };
  for (const [layer, { shapes, regions, spread = 0 }] of Object.entries(layers)) {
    const m = slim(letDown(mesh(shapes.flat(9).map((x) => hold(compile(x), bones, spread)), regions, bones), bones, spread), layer), n = m.pos.length / 3; if (whole !== 1) for (let i = 0; i < m.pos.length; i++) m.pos[i] *= whole;
    const lo = [0, 1, 2].map((a) => { let l = 9; for (let i = a; i < n * 3; i += 3) l = Math.min(l, m.pos[i]); return l; }), size = Math.max(...[0, 1, 2].map((a) => { let l = -9; for (let i = a; i < n * 3; i += 3) l = Math.max(l, m.pos[i]); return l - lo[a]; }));
    const p = new Uint16Array(n * 4), q = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { p[i * 4 + a] = Math.round(((m.pos[i * 3 + a] - lo[a]) / size) * 65535); q[i * 4 + a] = Math.round(m.nor[i * 3 + a] * 127); }
    head.layers.push({ name: layer, count: n, lo, size, pos: put(p), nor: put(q), col: put(Uint8Array.from(m.col)), skinI: put(Uint8Array.from(m.skinI)), skinW: put(Uint8Array.from(m.skinW)), index: put(Uint16Array.from(m.index)), indices: m.index.length, far: put(Uint16Array.from(m.far)), fars: m.far.length });
    if (n > 65535) throw new Error(`${name}: too many points`);
  }
  let json = JSON.stringify(head); while ((Buffer.byteLength(json) + 4) % 4) json += ' ';
  const l = Buffer.alloc(4); l.writeUInt32LE(Buffer.byteLength(json)); writeFileSync(`client/public/monsters/${name}.bin`, Buffer.concat([l, Buffer.from(json), ...chunks]));
  console.log(`${name.padEnd(8)} ${head.layers.map((x) => `${x.name} ${(x.indices / 3000).toFixed(1)}k triangles (far ${(x.fars / 3000).toFixed(1)}k)`).join(', ')}, ${(at / 1e6).toFixed(2)} MB, ${((performance.now() - t) / 1000).toFixed(1)} s`);
}
