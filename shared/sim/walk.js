// How monsters get about. Every size has a floor of its own (WalkGrid), painted from the same boxes you bump
// into: the Grub fits through the holes you slide through and under tables, the big ones need more room beside a wall.
// `go` is one step: the shortest way that does not scrape along walls, straight across open floor, and never into anything.
import { TICK_DT } from '../constants/game.js';
import { FOAM } from '../constants/weapons.js';
import { pushLeaves } from './doors.js';

const G = 0.3;             // size of a square of floor (m)
const AGAIN = 0.25;        // s between two new routes to something that moves
// wide: m from its middle that must be free. tall: what hangs higher than this it walks under.
const SIZES = { small: { wide: 0.27, tall: 0.8 }, usual: { wide: 0.36, tall: 1.7 }, big: { wide: 0.42, tall: 1.8 } };
export const bodyOf = (is) => (is.tall < 0.9 ? 'small' : is.heavy ? 'big' : 'usual');
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class WalkGrid {
  constructor(level, body = 'usual') {
    const rooms = level.rooms, { wide, tall } = SIZES[body]; this.body = body;
    this.x0 = Math.min(...rooms.map((r) => r.x)); this.z0 = Math.min(...rooms.map((r) => r.z));
    this.w = Math.ceil((Math.max(...rooms.map((r) => r.x + r.w)) - this.x0) / G); this.d = Math.ceil((Math.max(...rooms.map((r) => r.z + r.d)) - this.z0) / G);
    const g = this.g = new Uint8Array(this.w * this.d).fill(1);
    const paint = (x0, x1, z0, z1, v) => {
      for (let j = Math.max(0, Math.ceil((z0 - this.z0) / G - 0.5)); j <= Math.min(this.d - 1, Math.floor((z1 - this.z0) / G - 0.5)); j++)
        for (let i = Math.max(0, Math.ceil((x0 - this.x0) / G - 0.5)); i <= Math.min(this.w - 1, Math.floor((x1 - this.x0) / G - 0.5)); i++) g[j * this.w + i] = v;
    };
    for (const r of rooms) paint(r.x, r.x + r.w, r.z, r.z + r.d, 0);
    this.hills = level.hills || [];
    for (const h of this.hills) { // up the slope, never over the sides
      const long = Math.abs(h.top[0] - h.foot[0]) > Math.abs(h.top[1] - h.foot[1]), w = 0.36, up = long ? h.top[0] > h.foot[0] : h.top[1] > h.foot[1];
      if (long) { paint(h.x0, h.x1, h.z0 - w, h.z0 + w, 1); paint(h.x0, h.x1, h.z1 - w, h.z1 + w, 1); paint(up ? h.x1 - w : h.x0 - w, up ? h.x1 + w : h.x0 + w, h.z0, h.z1, 1); }
      else { paint(h.x0 - w, h.x0 + w, h.z0, h.z1, 1); paint(h.x1 - w, h.x1 + w, h.z0, h.z1, 1); paint(h.x0, h.x1, up ? h.z1 - w : h.z0 - w, up ? h.z1 + w : h.z0 + w, 1); }
    }
    for (const r of level.noGo || []) paint(r.x0 - 0.36, r.x1 + 0.36, r.z0 - 0.36, r.z1 + 0.36, 1);
    for (const b of level.boxes) {
      const lo = b.pos[1] - b.size[1] / 2, hi = b.pos[1] + b.size[1] / 2;
      if (hi < 0.35 || lo > tall || this.hills.some((h) => b.pos[0] > h.x0 && b.pos[0] < h.x1 && b.pos[2] > h.z0 && b.pos[2] < h.z1)) continue;
      paint(b.pos[0] - b.size[0] / 2 - wide, b.pos[0] + b.size[0] / 2 + wide, b.pos[2] - b.size[2] / 2 - wide, b.pos[2] + b.size[2] / 2 + wide, 1);
    }
    // The entrance, the elevator and the locked room. Nothing follows you in.
    this.safe = rooms.filter((r) => ['entrance', 'lift', 'secret'].includes(r.type));
    for (const e of this.safe) paint(e.x, e.x + e.w, e.z, e.z + e.d, 1);
    this.keepLargest();
    // Rooms you can only crawl into: whoever is too big waits outside the nearest hole.
    this.dens = body === 'small' ? [] : rooms.filter((r) => r.den).map((r) => ({ r, out: level.doors.filter((d) => d.a === r.id || d.b === r.id).map((d) => { const s = d.axis === 'x' ? Math.sign(d.pos[0] - r.x - r.w / 2) : Math.sign(d.pos[2] - r.z - r.d / 2); return d.axis === 'x' ? [d.pos[0] + s * 0.9, d.pos[2]] : [d.pos[0], d.pos[2] + s * 0.9]; }) }));
    // Right beside a wall costs more, so nobody takes a corner with its shoulder.
    this.rub = new Uint8Array(g.length);
    for (let c = 0; c < g.length; c++) { if (g[c]) continue; for (const n of [c - 1, c + 1, c - this.w, c + this.w, c - this.w - 1, c - this.w + 1, c + this.w - 1, c + this.w + 1]) if (g[n] !== 0) { this.rub[c] = 7; break; } }
  }
  // Only floor they can really get to counts, so nobody plans a way into a pocket or a den.
  keepLargest() {
    const mark = new Int32Array(this.g.length); let best = 0, most = 0, n = 0;
    for (let c = 0; c < this.g.length; c++) {
      if (this.g[c] || mark[c]) continue;
      const stack = [c]; mark[c] = ++n; let size = 0;
      while (stack.length) { const k = stack.pop(), i = k % this.w; size++; for (const [o, ok] of [[k - 1, i > 0], [k + 1, i < this.w - 1], [k - this.w, true], [k + this.w, true]]) if (ok && o >= 0 && o < this.g.length && !this.g[o] && !mark[o]) { mark[o] = n; stack.push(o); } }
      if (size > most) { most = size; best = n; }
    }
    for (let c = 0; c < this.g.length; c++) if (!this.g[c] && mark[c] !== best) this.g[c] = 1;
  }
  // The den somebody is in, if this one is too big for it.
  den(x, z) { return this.dens.find(({ r }) => x > r.x && x < r.x + r.w && z > r.z && z < r.z + r.d); }
  outside(goal) {
    const d = this.den(...goal); if (!d) return goal;
    return d.out.reduce((a, b) => (Math.hypot(a[0] - goal[0], a[1] - goal[1]) < Math.hypot(b[0] - goal[0], b[1] - goal[1]) ? a : b));
  }
  // How high the ground is: only hills are not flat.
  rise(x, z) {
    for (const h of this.hills) if (x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1) { const dx = h.top[0] - h.foot[0], dz = h.top[1] - h.foot[1]; return Math.max(0, Math.min(1, ((x - h.foot[0]) * dx + (z - h.foot[1]) * dz) / (dx * dx + dz * dz))) * h.rise; }
    return 0;
  }
  // Something soft stands here for a while (foam.js). They can go through it, but walk up to FOAM.round squares further not to.
  // turn: goes up when it changes, so whoever is under way looks for a new route.
  block(id, { x0, x1, z0, z1 }) {
    this.soft ||= new Uint8Array(this.g.length); const cells = [];
    for (let c = 0; c < this.g.length; c++) { const [x, z] = this.at(c); if (x > x0 && x < x1 && z > z0 && z < z1) { this.soft[c]++; cells.push(c); } }
    (this.blocks ||= new Map()).set(id, cells); this.turn = (this.turn || 0) + 1;
  }
  unblock(id) { const cells = this.blocks?.get(id); if (!cells) return; for (const c of cells) this.soft[c]--; this.blocks.delete(id); if (!this.blocks.size) this.soft = null; this.turn++; }
  // Shut for good, or until it is lifted: shutters (cameras.js). boxes: in doorways. rooms: behind them, so whoever wants somebody in there goes and stands outside.
  bar(boxes, rooms) {
    for (const [c, v] of this.barred || []) this.g[c] = v; this.barred = [];
    this.dens = this.dens.filter((d) => !d.barred);
    for (const { pos: [x, , z], axis, width } of boxes) for (let c = 0; c < this.g.length; c++) { const [a, b] = this.at(c), [u, v] = axis === 'x' ? [a - x, b - z] : [b - z, a - x]; if (Math.abs(u) < 0.3 && Math.abs(v) < width / 2 + 0.3 && !this.g[c]) { this.barred.push([c, 0]); this.g[c] = 1; } }
    for (const r of rooms) this.dens.push({ r, barred: true, out: boxes.map((s) => { const k = s.axis === 'x' ? Math.sign(s.pos[0] - r.x - r.w / 2) : Math.sign(s.pos[2] - r.z - r.d / 2), at = s.axis === 'x' ? [s.pos[0] + k * 0.8, s.pos[2]] : [s.pos[0], s.pos[2] + k * 0.8]; return at; }) });
    this.turn = (this.turn || 0) + 1;
  }
  inSafe(x, z) { return this.safe.some((e) => x > e.x && x < e.x + e.w && z > e.z && z < e.z + e.d); }
  cell(x, z) { return Math.min(this.d - 1, Math.max(0, Math.floor((z - this.z0) / G))) * this.w + Math.min(this.w - 1, Math.max(0, Math.floor((x - this.x0) / G))); }
  at(c) { return [this.x0 + ((c % this.w) + 0.5) * G, this.z0 + (Math.floor(c / this.w) + 0.5) * G]; }
  // The nearest open cell, within about 1.5 m (or `rings` squares). -1 if none.
  near(x, z, rings = 6) {
    const c = this.cell(x, z), ci = c % this.w, cj = Math.floor(c / this.w);
    for (let r = 0; r < rings; r++) { let best = -1, least = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r || ci + i < 0 || ci + i >= this.w || cj + j < 0 || cj + j >= this.d) continue;
      const n = (cj + j) * this.w + ci + i, far = i * i + j * j;
      if (!this.g[n] && far < least) { least = far; best = n; }
    } if (best >= 0) return best; }
    return -1;
  }
  // Steps to every cell from one of them.
  field(from, out = new Int32Array(this.g.length)) {
    out.fill(-1);
    if (from < 0) return out;
    const queue = this.queue ||= new Int32Array(this.g.length);
    let head = 0, tail = 0;
    const { g, w } = this, all = g.length, try_ = (n, far) => { if (n >= 0 && n < all && !g[n] && out[n] < 0) { out[n] = far; queue[tail++] = n; } };
    queue[tail++] = from; out[from] = 0;
    while (head < tail) {
      const c = queue[head++], i = c % w, far = out[c] + 1;
      if (i > 0) try_(c - 1, far); if (i < w - 1) try_(c + 1, far); try_(c - w, far); try_(c + w, far);
    }
    return out;
  }
  // The way there, also slantwise and rather in the middle than along the wall: what every square costs from `from`,
  // worked out no further than `to`. 1e9: not worked out, or no way.
  flow(from, to, out = new Int32Array(this.g.length)) {
    out.fill(1e9); if (from < 0) return out;
    const { g, w, rub, soft } = this, buckets = this.buckets ||= Array.from({ length: 512 }, () => []); // more than one step can ever cost
    for (const b of buckets) b.length = 0;
    buckets[0].push(from); out[from] = 0; let waiting = 1;
    for (let cost = 0; waiting; cost++) {
      const b = buckets[cost & 511];
      for (let k = 0; k < b.length; k++) {
        const c = b[k]; waiting--; if (out[c] !== cost) continue; if (c === to) return out;
        const l = !g[c - 1], r = !g[c + 1], u = c >= w && !g[c - w], d = c + w < g.length && !g[c + w];
        const step = (n, far) => { const next = cost + far + rub[n] + (soft && soft[n] && !soft[c] ? FOAM.round * 10 : 0); if (next < out[n]) { out[n] = next; buckets[next & 511].push(n); waiting++; } };
        if (l) step(c - 1, 10); if (r) step(c + 1, 10); if (u) step(c - w, 10); if (d) step(c + w, 10);
        if (l && u && !g[c - w - 1]) step(c - w - 1, 14); if (r && u && !g[c - w + 1]) step(c - w + 1, 14); if (l && d && !g[c + w - 1]) step(c + w - 1, 14); if (r && d && !g[c + w + 1]) step(c + w + 1, 14);
      }
      b.length = 0;
    }
    return out;
  }
  open(ax, az, bx, bz) { // straight walk with nothing in the way
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / (G * 0.5));
    for (let i = 1; i <= n; i++) { const c = this.cell(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n); if (this.g[c] || this.soft?.[c]) return false; }
    return true;
  }
}

// One step for m towards goal [x, z] at this speed. Sets m.speed to what it really did, so the picture never runs
// on the spot. m.jam: s it has wanted to get on and could not. Returns 'there', 'no' (there is no way), or ''.
export function go(m, grid, goal, speed, sim) {
  const dt = TICK_DT, { g } = grid, heavy = m.is.heavy;
  m.speed += (speed - m.speed) * Math.min(1, dt * (heavy ? 1.6 : 7)); m.route = (m.route || 0) - dt;
  let here = grid.cell(m.x, m.z); const off = !!g[here]; if (off) { here = grid.near(m.x, m.z); if (here < 0) here = grid.near(m.x, m.z, 24); }
  const [gx, gz] = grid.outside(goal), aim = grid.cell(gx, gz);
  if (m.aim !== aim || m.on !== grid) { m.aim = aim; m.on = grid; m.end = g[aim] ? grid.near(gx, gz) : aim; } // the nearest it can stand to where it wants to be
  if (here < 0 || m.end < 0) { m.speed = 0; m.jam = (m.jam || 0) + dt; return 'no'; }
  let [tx, tz] = g[aim] ? grid.at(m.end) : [gx, gz];
  if (off) [tx, tz] = grid.at(here); // shoved against something: first back onto free floor
  else if (!grid.open(m.x, m.z, tx, tz)) {
    if (!m.field || m.field.length !== g.length || m.turn !== grid.turn || (m.led !== m.end && m.route <= 0) || m.field[here] >= 1e9) { m.field = grid.flow(m.end, here, m.field?.length === g.length ? m.field : undefined); m.led = m.end; m.turn = grid.turn; m.route = AGAIN; }
    if (m.field[here] >= 1e9) { m.speed = 0; m.jam = (m.jam || 0) + dt; return 'no'; }
    let c = here; [tx, tz] = grid.at(c);
    for (let i = 0; i < 26; i++) { // as far along the route as it can walk in a straight line
      const { w } = grid; let next = -1, least = m.field[c];
      for (const n of [c - 1, c + 1, c - w, c + w]) if (g[n] === 0 && m.field[n] < least) { least = m.field[n]; next = n; }
      for (const [q, r] of [[-1, -w], [1, -w], [-1, w], [1, w]]) if (g[c + q] === 0 && g[c + r] === 0 && g[c + q + r] === 0 && m.field[c + q + r] < least) { least = m.field[c + q + r]; next = c + q + r; }
      if (next < 0) break;
      c = next; const [nx, nz] = grid.at(c); if (i > 1 && !grid.open(m.x, m.z, nx, nz)) break; tx = nx; tz = nz;
    }
  }
  const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz); if (d < 0.04) { m.speed = 0; m.jam = 0; return 'there'; }
  const ux = dx / d, uz = dz / d, step = Math.min(d, m.speed * dt), fx = m.x, fz = m.z; let hx = ux, hz = uz;
  if (d > 0.7 && !off && m.speed > 0.6 && m.hx !== undefined) { const k = Math.min(1, dt * (heavy ? 9 : 13)); hx = m.hx + (ux - m.hx) * k; hz = m.hz + (uz - m.hz) * k; const l = Math.hypot(hx, hz) || 1; hx /= l; hz /= l; if (hx * ux + hz * uz < 0.2) { hx = ux; hz = uz; } } // round a bend, not on a hinge
  const free = (x, z) => (off || !g[grid.cell(x, z)]) && !grid.inSafe(x, z);
  for (const [x, z] of [[hx, hz], [ux, uz], [Math.sign(ux) * Math.min(1, Math.abs(ux) + 0.3), 0], [0, Math.sign(uz) * Math.min(1, Math.abs(uz) + 0.3)]]) if (free(fx + x * step, fz + z * step)) { m.x = fx + x * step; m.z = fz + z * step; hx = x; hz = z; break; }
  const did = Math.hypot(m.x - fx, m.z - fz); m.hx = hx; m.hz = hz;
  if (did < step * 0.25) { m.jam = (m.jam || 0) + dt; m.speed = 0; } else m.jam = Math.max(0, (m.jam || 0) - dt * 2);
  if (did > 1e-5) m.yaw += wrap(Math.atan2(-hx, -hz) - m.yaw) * Math.min(1, dt * (heavy ? 6 : 11));
  push(m, sim, fx, fz, hx, hz); return '';
}
// Doors never stop it, only slow the reveal.
export function push(m, sim, fx, fz, hx, hz) { const b = m.body; b.pos.x = m.x; b.pos.y = 0; b.pos.z = m.z; b.vel.x = hx * m.speed; b.vel.z = hz * m.speed; pushLeaves(sim.leaves, b, fx, fz, () => {}); }
