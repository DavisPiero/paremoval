// Works out how light bounces round a building, off to one side so the game never waits.
// In: boxes (what light hits, and their colour), lamps, and a grid of points ("probes").
// Every probe looks out in all directions, sees which surfaces the lamps light, and keeps how
// much arrives from where. Done twice, so light goes round corners. Pure numbers.
const CELL = 1.2, TAU = Math.PI * 2;

self.onmessage = ({ data }) => self.postMessage(bake(data), []);

export function bake({ boxes, lamps, grid, rooms, sky, fires, rays = 72, reach = 16 }) {
  const { x0, y0, z0, s, nx, ny, nz } = grid, n = boxes.length / 9;
  // Which boxes are in which square metre or so of the plan.
  let bx0 = Infinity, bz0 = Infinity, bx1 = -Infinity, bz1 = -Infinity;
  for (let i = 0; i < n; i++) { bx0 = Math.min(bx0, boxes[i * 9]); bz0 = Math.min(bz0, boxes[i * 9 + 2]); bx1 = Math.max(bx1, boxes[i * 9 + 3]); bz1 = Math.max(bz1, boxes[i * 9 + 5]); }
  const cw = Math.ceil((bx1 - bx0) / CELL) + 1, ch = Math.ceil((bz1 - bz0) / CELL) + 1, cells = Array.from({ length: cw * ch }, () => []);
  for (let i = 0; i < n; i++) for (let c = Math.floor((boxes[i * 9] - bx0) / CELL); c <= Math.floor((boxes[i * 9 + 3] - bx0) / CELL); c++) for (let d = Math.floor((boxes[i * 9 + 2] - bz0) / CELL); d <= Math.floor((boxes[i * 9 + 5] - bz0) / CELL); d++) cells[d * cw + c].push(i);
  const stamp = new Int32Array(n); let mark = 0, hitBox = -1, hitAxis = 0;

  // Distance to the first box along a ray, up to `far`. Sets hitBox and hitAxis.
  function trace(ox, oy, oz, dx, dy, dz, far) {
    mark++; hitBox = -1;
    let c = Math.floor((ox - bx0) / CELL), d = Math.floor((oz - bz0) / CELL), best = far;
    const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
    let tx = (bx0 + (c + (dx > 0 ? 1 : 0)) * CELL - ox) * ix, tz = (bz0 + (d + (dz > 0 ? 1 : 0)) * CELL - oz) * iz;
    const ex = Math.abs(CELL * ix), ez = Math.abs(CELL * iz);
    let t = 0;
    while (c >= 0 && d >= 0 && c < cw && d < ch && t < best) {
      for (const i of cells[d * cw + c]) {
        if (stamp[i] === mark) continue;
        stamp[i] = mark;
        const o = i * 9;
        let a = (boxes[o] - ox) * ix, b = (boxes[o + 3] - ox) * ix, lo = Math.min(a, b), hi = Math.max(a, b), axis = 0;
        a = (boxes[o + 1] - oy) * iy; b = (boxes[o + 4] - oy) * iy;
        let l = Math.min(a, b); if (l > lo) { lo = l; axis = 1; } hi = Math.min(hi, Math.max(a, b));
        a = (boxes[o + 2] - oz) * iz; b = (boxes[o + 5] - oz) * iz;
        l = Math.min(a, b); if (l > lo) { lo = l; axis = 2; } hi = Math.min(hi, Math.max(a, b));
        if (hi < lo || hi < 0 || lo >= best || lo < 1e-4) continue;
        best = lo; hitBox = i; hitAxis = axis;
      }
      if (tx < tz) { t = tx; tx += ex; c += sx; } else { t = tz; tz += ez; d += sz; }
    }
    return best;
  }

  const N = nx * ny * nz, out = new Float32Array(N * 12), good = new Uint8Array(N), dirs = new Float32Array(rays * 3);
  for (let i = 0; i < rays; i++) { const y = 1 - (2 * (i + 0.5)) / rays, r = Math.sqrt(1 - y * y), a = i * 2.39996323; dirs.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); }
  // What every ray hit: place, which way that faces (axis and sign), colour, light thrown back.
  const list = [];
  for (const r of rooms) for (let k = r[1]; k <= r[3]; k++) for (let i = r[0]; i <= r[2]; i++) for (let j = 0; j < ny; j++) if (y0 + j * s < r[4]) list.push([i, j, k]);
  const M = list.length * rays, at = new Float32Array(M * 3), nor = new Int8Array(M), who = new Int32Array(M).fill(-1), glow = new Float32Array(M * 3);
  const inside = (x, y, z) => { const c = Math.floor((x - bx0) / CELL), d = Math.floor((z - bz0) / CELL); return !!cells[d * cw + c]?.some((i) => x > boxes[i * 9] && x < boxes[i * 9 + 3] && y > boxes[i * 9 + 1] && y < boxes[i * 9 + 4] && z > boxes[i * 9 + 2] && z < boxes[i * 9 + 5]); };

  list.forEach(([i, j, k], p) => {
    const x = x0 + i * s, y = y0 + j * s, z = z0 + k * s;
    if (inside(x, y, z)) return;
    good[(j * nz + k) * nx + i] = 1;
    const turn = ((i * 7 + j * 13 + k * 29) % 32) / 32 * TAU, co = Math.cos(turn), si = Math.sin(turn);
    for (let q = 0; q < rays; q++) {
      const ax = dirs[q * 3], dy = dirs[q * 3 + 1], az = dirs[q * 3 + 2], dx = ax * co - az * si, dz = ax * si + az * co, m = p * rays + q;
      const t = trace(x, y, z, dx, dy, dz, reach);
      if (hitBox < 0) { who[m] = -2; continue; }
      const b = hitBox, axis = hitAxis, sign = (axis === 0 ? dx : axis === 1 ? dy : dz) > 0 ? -1 : 1;
      const hx = x + dx * t, hy = y + dy * t, hz = z + dz * t;
      at[m * 3] = hx; at[m * 3 + 1] = hy; at[m * 3 + 2] = hz; nor[m] = (axis + 1) * sign; who[m] = b;
      // The lamps, as three.js lights them.
      const px = hx + (axis === 0 ? sign * 0.01 : 0), py = hy + (axis === 1 ? sign * 0.01 : 0), pz = hz + (axis === 2 ? sign * 0.01 : 0);
      for (const l of lamps) {
        const lx = l.x - px, ly = l.y - py, lz = l.z - pz, d = Math.hypot(lx, ly, lz);
        if (d > l.range) continue;
        const cos = ((axis === 0 ? lx : axis === 1 ? ly : lz) * sign) / d;
        if (cos <= 0) continue;
        let e = l.power * cos * d ** -l.decay * Math.max(0, 1 - (d / l.range) ** 4) ** 2;
        if (l.cone) { const c = -(lx * l.dx + ly * l.dy + lz * l.dz) / d, u = Math.min(1, Math.max(0, (c - l.cone) / (l.soft - l.cone))); e *= u * u * (3 - 2 * u); }
        if (e < 0.002 || trace(px, py, pz, lx / d, ly / d, lz / d, d - 0.2) < d - 0.21) continue;
        glow[m * 3] += e * l.r; glow[m * 3 + 1] += e * l.g; glow[m * 3 + 2] += e * l.b;
      }
    }
  });

  const near = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));
  let before = null;
  for (let pass = 0; pass < 3; pass++) {
    const now = new Float32Array(N * 12), filled = good.slice();
    list.forEach(([i, j, k], p) => {
      const cell = (j * nz + k) * nx + i;
      if (!good[cell]) return;
      const turn = ((i * 7 + j * 13 + k * 29) % 32) / 32 * TAU, co = Math.cos(turn), si = Math.sin(turn), w = (4 * Math.PI) / rays;
      for (let q = 0; q < rays; q++) {
        const m = p * rays + q, b = who[m], ax = dirs[q * 3], dy = dirs[q * 3 + 1], az = dirs[q * 3 + 2], dx = ax * co - az * si, dz = ax * si + az * co;
        for (let c = 0; c < 3; c++) {
          let light;
          if (b === -2) light = dy > 0 ? sky[c] : 0;
          else {
            let e = glow[m * 3 + c];
            if (before) { // what already bounced onto that spot
              const sign = Math.sign(nor[m]), axis = Math.abs(nor[m]) - 1, u = near((at[m * 3] + (axis === 0 ? sign * 0.6 * s : 0) - x0) / s, 0, nx - 1), v = near((at[m * 3 + 1] + (axis === 1 ? sign * 0.6 * s : 0) - y0) / s, 0, ny - 1), o = near((at[m * 3 + 2] + (axis === 2 ? sign * 0.6 * s : 0) - z0) / s, 0, nz - 1), f = ((v * nz + o) * nx + u) * 12 + c * 4;
              e += Math.max(0, before[f] + sign * before[f + 1 + axis]);
            }
            light = (e * boxes[b * 9 + 6 + c]) / Math.PI + (fires?.get(b)?.[c] || 0);
          }
          const f = cell * 12 + c * 4;
          now[f] += light * 0.25 * w; now[f + 1] += light * dx * 0.5 * w; now[f + 2] += light * dy * 0.5 * w; now[f + 3] += light * dz * 0.5 * w;
        }
      }
    });
    // A probe that landed inside a wardrobe borrows from the ones round it in the same room.
    for (const r of rooms) for (let turns = 0; turns < 2; turns++) for (let k = r[1]; k <= r[3]; k++) for (let i = r[0]; i <= r[2]; i++) for (let j = 0; j < ny; j++) {
      const cell = (j * nz + k) * nx + i;
      if (filled[cell]) continue;
      let sum = 0; const mix = new Float32Array(12);
      for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const u = i + a, v = j + b, o = k + c; if (u < r[0] || u > r[2] || o < r[1] || o > r[3] || v < 0 || v >= ny) continue; const g = (v * nz + o) * nx + u; if (!filled[g]) continue; sum++; for (let e = 0; e < 12; e++) mix[e] += now[g * 12 + e]; }
      if (sum) { for (let e = 0; e < 12; e++) now[cell * 12 + e] = mix[e] / sum; filled[cell] = 1; }
    }
    before = now;
  }
  out.set(before);
  return out;
}
