// Things that carry you: the wheel at the fair and the ferry on the Styx. While you ride, p.ride
// says where on it you are, and every step moves you along, the same in your browser as on the
// server. Where the thing itself is, for everybody who only looks at it, is worked out here too.
import { PLAYER, TICK_DT } from '../constants/game.js';
import { EYES, FERRY, STYX } from '../constants/places.js';
import { WHEEL } from '../levels/key-rooms.js';
import { fits } from './player-move.js';

const TAU = Math.PI * 2;

// ---- The wheel ---- (clock: steps since this place was opened)
export const wheelOf = (level) => level.gear?.find((g) => g.kind === 'wheel');
export const wheelTurn = (sim) => ((sim.clock ?? sim.tick) * TICK_DT * WHEEL.turn) % TAU;
// The floor of a car hanging at this angle. side: which end of the bench.
export function carAt(g, a, side = 0) { const [fx, fz] = g.face, u = Math.cos(a) * WHEEL.r; return { x: g.pos[0] + fz * u + fx * side, y: g.pos[1] + Math.sin(a) * WHEEL.r - WHEEL.drop, z: g.pos[2] - fx * u + fz * side }; }
// The car nearest the bottom right now: [angle].
export function lowest(sim) { const t = wheelTurn(sim), step = TAU / WHEEL.cars, down = -TAU / 4; return t + Math.round((down - t) / step) * step; }

// ---- The Styx, and the ferry on it ----
// u metres along the river: a rectangle with round corners, clockwise from its north-west bend.
// Returns the middle of the water there and which way it flows; the bank is on the right.
export function riverAt({ x0, x1, z0, z1, r, long }, u) {
  const w = x1 - x0 - 2 * r, h = z1 - z0 - 2 * r, bend = (Math.PI / 2) * r; u = ((u % long) + long) % long;
  for (const [far, x, z, dx, dz] of [[w, x0 + r, z0, 1, 0], [h, x1, z0 + r, 0, 1], [w, x1 - r, z1, -1, 0], [h, x0, z1 - r, 0, -1]]) {
    if (u <= far) return { x: x + dx * u, z: z + dz * u, dx, dz };
    if ((u -= far) <= bend) { const c = Math.cos(u / r), s = Math.sin(u / r); return { x: x + dx * (far + r * s) - dz * r * (1 - c), z: z + dz * (far + r * s) + dx * r * (1 - c), dx: dx * c - dz * s, dz: dz * c + dx * s }; }
    u -= bend;
  }
  return { x: x0 + r, z: z0, dx: 1, dz: 0 };
}
// The nearest place on the river to a point: how far along it.
export function riverNear(river, x, z, step = 1.5) {
  let best = 0, far = Infinity; for (let u = 0; u < river.long; u += step) { const p = riverAt(river, u), d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < far) { far = d; best = u; } }
  return best;
}
export const nextStop = (river, stop) => (stop + 1) % river.stops.length;
export const farTo = (river, from, to) => (((river.stops[to] - river.stops[from]) % river.long) + river.long) % river.long;
export const ferryTime = (far, speed = FERRY.speed) => far / speed + speed / FERRY.push;
// How far along after t seconds: it pulls away slowly and comes in slowly.
export function ferryGone(far, t, speed = FERRY.speed) {
  const long = ferryTime(far, speed), k = speed / FERRY.push, up = (s) => 0.5 * FERRY.push * s * s;
  if (t <= 0) return 0; if (t >= long) return far;
  return t < k ? up(t) : t > long - k ? far - up(long - t) : up(k) + (t - k) * speed;
}
// trip: { from, to, t, quick } (landings; seconds since it left; whether it hurries). Its middle and which way it points.
export function boatAt(river, { from, to = nextStop(river, from), t = 0, quick = false }) {
  const speed = quick ? FERRY.quick : FERRY.speed, far = farTo(river, from, to), u = river.stops[from] + ferryGone(far, t, speed), a = riverAt(river, u - 1.4), b = riverAt(river, u + 1.4), m = riverAt(river, u), dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
  return { x: m.x, y: FERRY.deck, z: m.z, dx: dx / d, dz: dz / d, far, long: ferryTime(far, speed), u };
}
export const seatAt = (b, seat) => { const [u, v] = FERRY.seats[seat % FERRY.seats.length]; return { x: b.x + b.dx * u - b.dz * v, y: b.y, z: b.z + b.dz * u + b.dx * v }; };
export const holdAt = (b, k) => { const u = FERRY.hold + (k % 2) * 0.42, v = (Math.floor(k / 2) - 1) * 0.42; return [b.x + b.dx * u - b.dz * v, b.y + 0.12 + (k > 5 ? 0.3 : 0), b.z + b.dz * u + b.dx * v]; };
// Is this over the boat, or near enough to its side to be hauled in?
export const overBoat = (b, x, z, more = 0.35) => Math.abs((x - b.x) * b.dx + (z - b.z) * b.dz) < FERRY.long / 2 + more && Math.abs((z - b.z) * b.dx - (x - b.x) * b.dz) < FERRY.wide / 2 + more;
// The step ashore at a landing, for whoever sat in this seat.
export const ashore = (river, stop, seat = 0) => { const a = riverAt(river, river.stops[stop]), u = ((seat % 4) - 1.5) * 0.6, v = river.half + STYX.rail + 0.7; return { x: a.x + a.dx * u - a.dz * v, y: 0.02, z: a.z + a.dz * u + a.dx * v }; };

// ---- A chair at headquarters ---- level.chairs: { pos, seat (m, how high), face }
// Sitting, your eyes are lower: SUNK. Moving gets you up, once you have let go of the keys you came with.
const SUNK = 0.27;
function stepSeat(sim, p, input, r) {
  const c = sim.level.chairs[r.at], moving = input.forward || input.right || input.crouch;
  Object.assign(p.pos, { x: c.pos[0], y: -SUNK, z: c.pos[2] });
  if (!moving) r.free = true; if (!input.jump && !(moving && r.free)) return;
  p.ride = null; p.sinceJumpPress = 99;
  const [fx, fz] = c.face;
  for (const [far, side] of [[0.75, 0], [0.75, 0.35], [0.75, -0.35], [1, 0], [0.75, 0.7], [0.75, -0.7]]) { Object.assign(p.pos, { x: c.pos[0] + fx * far - fz * side, y: 0.02, z: c.pos[2] + fz * far + fx * side }); if (fits(sim, p.pos.x, 0.02, p.pos.z, PLAYER.halfHeight)) return; }
}

// ---- At the arcade's cameras ---- (cameras.js) r.up: s you have been getting up, r.on: s this camera has been on.
// E, Space or C gets you up, and that takes a moment.
function stepDesk(sim, p, input, r) {
  const { gear: g, seat: [x, z] } = sim.level.eyes.desks[r.at], [fx, fz] = g.face; r.on += TICK_DT; Object.assign(p.pos, { x, y: -SUNK, z });
  if (r.up) r.up += TICK_DT; else if ((input.use || input.jump || input.crouch) && r.on > 0.1) r.up = TICK_DT; if (r.up < EYES.up) return;
  p.ride = null; p.sinceJumpPress = 99;
  for (const [far, side] of [[0.7, 0], [0.7, 0.4], [0.7, -0.4], [0, 0.75], [0, -0.75], [1, 0], [0.7, 0.8], [0.7, -0.8], [0, 1.1], [0, -1.1]]) { Object.assign(p.pos, { x: x + fx * far - fz * side, y: 0.02, z: z + fz * far + fx * side }); if (fits(sim, p.pos.x, 0.02, p.pos.z, PLAYER.halfHeight)) return; }
}

// ---- One step of riding ----
export function stepRide(sim, p, input) {
  const r = p.ride, { level } = sim;
  Object.assign(p, { mode: 'walk', climb: null, crouched: false, grounded: true, sinceGrounded: 0 });
  p.vel.x = p.vel.y = p.vel.z = 0;
  if (r.kind === 'seat') { stepSeat(sim, p, input, r); return; }
  if (r.kind === 'desk') { stepDesk(sim, p, input, r); return; }
  if (r.kind === 'wheel') {
    r.a += WHEEL.turn * TICK_DT;
    Object.assign(p.pos, carAt(wheelOf(level), r.a, r.side));
    if (!input.jump) return;
    p.ride = null; // off, the way you look
    p.vel.x = -Math.sin(p.yaw) * 5.6; p.vel.z = -Math.cos(p.yaw) * 5.6; p.vel.y = 4.6; p.grounded = false; p.sinceGrounded = p.sinceJumpPress = 99;
    return;
  }
  if (r.going) r.t += TICK_DT;
  const b = boatAt(level.river, r), at = seatAt(b, r.seat);
  if (r.going && r.t >= b.long) { p.ride = { kind: 'boat', seat: r.seat, from: r.to ?? nextStop(level.river, r.from), going: false, t: 0 }; return; } // in at a landing: stay, or get out
  if (!r.going && input.jump) { p.pos = ashore(level.river, r.from, r.seat); p.ride = null; return; }
  const v = r.going ? (ferryGone(b.far, r.t) - ferryGone(b.far, r.t - TICK_DT)) / TICK_DT : 0;
  Object.assign(p.pos, at); p.vel.x = b.dx * v; p.vel.z = b.dz * v; // what hangs in your beam comes along
}
