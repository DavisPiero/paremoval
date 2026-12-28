// The Styx: a river of fire all the way round the underworld, with the building inside it. Four long
// rooms (the four sides, joined at the corners) each get a bank along the building, a parapet you
// cannot fall over by accident, and a landing where Charon stops. Which way it flows, where the boat
// is and where you step ashore: shared/sim/rides.js. An arm of it runs under the banks and straight
// through the middle of the building (digArm), and that one has nothing round it.
import { STYX } from '../constants/places.js';

const T = 0.2, SLAB = 0.2, SIDE = 4.8; // m: walls, floors, and how wide a side is
const r4 = (v) => Math.round(v * 1e4) / 1e4 + 0;

export function digStyx(rooms, doors, out, rng) {
  const sides = rooms.filter((r) => r.type === 'key'), [north, east, south, west] = sides, { half, rail, high, sill } = STYX;
  const X0 = north.x, X1 = r4(north.x + north.w), Z0 = north.z, Z1 = r4(south.z + south.d), edge = T / 2 + half * 2; // where the water ends and the bank begins
  const box = (kind, room, x0, x1, y0, y1, z0, z1) => { if (x1 - x0 > 1e-4 && z1 - z0 > 1e-4) out.boxes.push({ kind, pos: [r4((x0 + x1) / 2), r4((y0 + y1) / 2), r4((z0 + z1) / 2)], size: [r4(x1 - x0), r4(y1 - y0), r4(z1 - z0)], room: room.id }); };
  for (const r of sides) { out.dug.set(r.id, []); out.boxes.splice(out.boxes.findIndex((b) => b.kind === 'floor' && b.room === r.id), 1); }
  // Every side the same way: u runs along it, v from the outer wall inwards. ends: how far each room
  // reaches beyond the corner (the north and south ones hold the corners).
  const at = { // [u from, u to, turned?, outer line, which way is in]
    [north.id]: [X0, X1, false, Z0, 1], [south.id]: [X0, X1, false, Z1, -1], [east.id]: [Z0, Z1, true, X1, -1], [west.id]: [Z0, Z1, true, X0, 1],
  };
  const put = (kind, side, room, u0, u1, y0, y1, v0, v1) => { const [, , turned, line, s] = at[side.id], a = r4(Math.min(line + s * v0, line + s * v1)), b = r4(Math.max(line + s * v0, line + s * v1)); if (turned) box(kind, room, a, b, y0, y1, u0, u1); else box(kind, room, u0, u1, y0, y1, a, b); };
  const area = (side, u0, u1, v0, v1) => { const [, , turned, line, s] = at[side.id], a = r4(Math.min(line + s * v0, line + s * v1)), b = r4(Math.max(line + s * v0, line + s * v1)); return turned ? { x0: a, x1: b, z0: r4(u0), z1: r4(u1) } : { x0: r4(u0), x1: r4(u1), z0: a, z1: b }; };
  const deep = -STYX.y + 0.15, y0 = r4(-deep - 0.3);
  const wet = (side, room, u0, u1) => { // fire, what is under it, and the wall behind it
    const p = area(side, u0, u1, T / 2, edge); out.pits.push({ kind: 'styx', room: room.id, ...p, y: STYX.y }); out.noGo.push(p);
    const n = Math.max(1, Math.round((u1 - u0) / 6)), cut = (i) => (i === n ? u1 : Math.round((u0 + ((u1 - u0) * i) / n) * 5) / 5); for (let i = 0; i < n; i++) put('ember', side, room, i ? cut(i) : u0, cut(i + 1), y0, -deep, T / 2, edge);
  };
  const stops = [];
  for (const side of sides) {
    const [u0, u1, turned] = at[side.id], own = rooms.find((r) => r === side), a = u0 + edge, b = u1 - edge;
    // Which room each stretch belongs to: at the corners, the north and south sides.
    const [first, last] = turned ? [north, south] : [side, side], parts = turned ? [[u0, u0 + SIDE, first], [u0 + SIDE, u1 - SIDE, own], [u1 - SIDE, u1, last]] : [[u0, u1, side]];
    for (const [p, q, room] of parts) {
      const from = Math.max(p, turned ? u0 + T / 2 : u0 - T / 2), to = Math.min(q, turned ? u1 - T / 2 : u1 + T / 2);
      put('bank', side, room, from, to, y0, -SLAB / 2, -T / 2, T / 2); // below the outer wall
      const c = Math.max(p, turned ? a + T : a), d = Math.min(q, turned ? b - T : b); put('bank', side, room, c, d, y0, -SLAB, edge, edge + T); // the side of the bank
      wet(side, room, Math.max(p, turned && room !== own ? (p === u0 ? a : p) : u0 + T / 2), Math.min(q, turned && room !== own ? (q === u1 ? b : q) : u1 - T / 2));
      if (room === own) put('floor', side, room, turned ? p : a, turned ? q : b, -SLAB, 0, edge, SIDE); // the bank itself
    }
    // The landing: somewhere about the middle, not opposite a door.
    const mid = (u0 + u1) / 2, room = (u1 - u0) / 2 - SIDE - 2.2, near = doors.filter((d) => !d.see && (d.a === side.id || d.b === side.id)).map((d) => d.pos[turned ? 2 : 0]);
    let stop = mid, best = -1; for (let i = 0; i < 9; i++) { const u = mid + (rng() * 2 - 1) * Math.min(room, 7), far = Math.min(4, ...near.map((n) => Math.abs(n - u))); if (far > best) { best = far; stop = u; } }
    stop = r4(stop); const gap = STYX.gate / 2, solid = (c, d, v0, v1) => { for (const [p, q, r] of parts) if (Math.min(d, q) - Math.max(c, p) > 0.01) out.dug.get(r.id).push(area(side, Math.max(c, p), Math.min(d, q), v0, v1)); };
    // The parapet, thick enough to stop anybody who is only running, and lower where the boat stops.
    const wall = (c, d, y, kind = 'basalt') => { for (const [p, q, r] of parts) put(kind, side, r, Math.max(c, p), Math.min(d, q), 0, y, edge, edge + rail); };
    const c = turned ? a + rail : a, d = turned ? b - rail : b, post = 0.24;
    wall(c, stop - gap - post, high); wall(stop + gap + post, d, high); wall(stop - gap, stop + gap, sill); solid(u0, u1, 0, edge + rail);
    for (const s of [-1, 1]) { const u = stop + s * (gap + post / 2); put('basalt', side, own, u - post / 2, u + post / 2, 0, 1.55, edge, edge + rail); put('bulb', side, own, u - 0.085, u + 0.085, 1.55, 1.8, edge + 0.045, edge + 0.215); }
    const n = Math.round((d - c) / 5.5); for (let i = 1; i < n; i++) { const u = c + ((d - c) * i) / n, r = parts.find(([p, q]) => u > p + 0.3 && u < q - 0.3); if (r && Math.abs(u - stop) > gap + 0.6) put('basalt', side, r[2], u - 0.21, u + 0.21, high, high + 0.2, edge + 0.01, edge + rail - 0.01); }
    stops.push([side, stop]);
  }
  // Where you walk from side to side: on the bank, under the arch.
  for (const d of doors) if (d.see) { const k = edge + rail + (SIDE - T / 2 - edge - rail) / 2, along = d.axis === 'z' ? 0 : 2; d.pos[along] = r4(d.see[0] < (along ? (Z0 + Z1) / 2 : (X0 + X1) / 2) ? (along ? Z0 : X0) + k : (along ? Z1 : X1) - k); }
  // The middle of the river, clockwise from the north side. Charon waits on the side you come in on.
  const in_ = T / 2 + half, river = { rooms: sides.map((r) => r.id), x0: r4(X0 + in_), x1: r4(X1 - in_), z0: r4(Z0 + in_), z1: r4(Z1 - in_), r: STYX.bend, half, y: STYX.y, stops: [] };
  const w = river.x1 - river.x0 - 2 * river.r, h = river.z1 - river.z0 - 2 * river.r, bend = 1.5707963267948966 * river.r;
  const along = { [north.id]: (u) => u - river.x0 - river.r, [east.id]: (u) => w + bend + u - river.z0 - river.r, [south.id]: (u) => w + h + 2 * bend + river.x1 - river.r - u, [west.id]: (u) => 2 * w + h + 3 * bend + river.z1 - river.r - u };
  river.long = r4(2 * w + 2 * h + 4 * bend);
  for (const [end, side] of [south, west, north, east].entries()) {
    const u = stops.find((s) => s[0] === side)[1]; river.stops.push(r4(along[side.id](u)));
    const [, , turned, line, s] = at[side.id], v = line + s * (edge + rail / 2), f = line + s * (edge + rail + 0.7);
    out.gear.push({ kind: 'dock', pos: turned ? [r4(v), 0.9, u] : [u, 0.9, r4(v)], face: turned ? [s, 0] : [0, s], front: turned ? [r4(f), 0, u] : [u, 0, r4(f)], room: side.id, end });
  }
  out.river = river;
}

// The arm through the street: a channel down its middle, open on both sides, with a slab of floor to
// cross on at every door and never far from the last one. It comes out from under the floor at one end
// and goes back under it at the other.
const ARM = { half: 1.05, end: 2.3, span: 1.5, most: 8, under: 0.7 }; // m: half its width; floor at both ends; how wide a crossing is; the longest stretch without one; how far you see it run on under the floor
export function digArm(rooms, doors, out) {
  const street = rooms.filter((r) => r.type === 'corridor' && r.w > 6.5).sort((a, b) => b.d - a.d)[0]; if (!street || street.d < 14) return false;
  const mid = street.x + street.w / 2, x0 = r4(mid - ARM.half), x1 = r4(mid + ARM.half), a = r4(street.z + ARM.end), b = r4(street.z + street.d - ARM.end), h = ARM.span / 2, spans = [];
  const beside = doors.filter((d) => (d.a === street.id || d.b === street.id) && d.axis === 'x').map((d) => d.pos[2]).filter((z) => z > a + h && z < b - h).sort((p, q) => p - q);
  for (const z of beside) if (!spans.length || z - spans.at(-1) > ARM.span + 2) spans.push(z); // two doors nearly opposite share one
  for (let i = 0, from = a; i <= spans.length; i++) { // and one wherever it would be a long way round
    const to = spans[i] ?? b, gap = to - from, n = Math.floor(gap / ARM.most); for (let k = 1; k <= n; k++) spans.splice(i++, 0, from + (gap * k) / (n + 1)); from = to;
  }
  const at = out.boxes.findIndex((o) => o.kind === 'floor' && o.room === street.id && Math.abs(o.pos[1] + SLAB / 2) < 0.01), [f] = out.boxes.splice(at, 1), X0 = f.pos[0] - f.size[0] / 2, X1 = f.pos[0] + f.size[0] / 2, Z0 = f.pos[2] - f.size[2] / 2, Z1 = f.pos[2] + f.size[2] / 2;
  const box = (kind, p0, p1, y0, y1, q0, q1) => { if (q1 - q0 > 1e-3) out.boxes.push({ kind, pos: [r4((p0 + p1) / 2), r4((y0 + y1) / 2), r4((q0 + q1) / 2)], size: [r4(p1 - p0), r4(y1 - y0), r4(q1 - q0)], room: street.id }); };
  const deep = -STYX.y + 0.15, low = r4(-deep - 0.3), u0 = a - ARM.under, u1 = b + ARM.under, dug = [], clear = [];
  box('floor', X0, x0, -SLAB, 0, Z0, Z1); box('floor', x1, X1, -SLAB, 0, Z0, Z1); box('floor', x0, x1, -SLAB, 0, Z0, a); box('floor', x0, x1, -SLAB, 0, b, Z1);
  for (const z of spans) { box('floor', x0, x1, -SLAB, 0, r4(z - h), r4(z + h)); clear.push({ x0, x1, z0: z - h, z1: z + h }); }
  const n = Math.round((u1 - u0) / 1.6); const cut = (i) => (i === 0 ? u0 : i === n ? u1 : Math.round((u0 + ((u1 - u0) * i) / n) * 5) / 5); for (let i = 0; i < n; i++) box('ember', x0, x1, low, -deep, cut(i), cut(i + 1)); // in pieces: each lights what is round it
  box('bank', x0 - T, x0, low, -SLAB, u0, u1); box('bank', x1, x1 + T, low, -SLAB, u0, u1); box('bank', x0 - T, x1 + T, low, -SLAB, u0 - T, u0); box('bank', x0 - T, x1 + T, low, -SLAB, u1, u1 + T);
  const edges = [a, ...spans.flatMap((z) => [r4(z - h), r4(z + h)]), b];
  for (let i = 0; i < edges.length; i += 2) if (edges[i + 1] - edges[i] > 0.4) { const p = { x0, x1, z0: edges[i], z1: edges[i + 1] }; out.pits.push({ kind: 'styx', open: true, room: street.id, ...p, y: STYX.y }); out.noGo.push(p); dug.push(p); }
  out.dug.set(street.id, dug); (out.spans ||= new Map()).set(street.id, clear); out.arm = { room: street.id, x0, x1, z0: r4(u0), z1: r4(u1), y: STYX.y, spans: spans.map((z) => [r4(z - h), r4(z + h)]), ends: [a, b] };
  return true;
}
