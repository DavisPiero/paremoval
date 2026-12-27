// Things that carry you: the wheel at the fair and the ferry on the Styx. While you ride, p.ride
// says where on it you are, and every step moves you along, the same in your browser as on the
// server. Where the thing itself is, for everybody who only looks at it, is worked out here too.
import { PLAYER, TICK_DT } from '../constants/game.js';
import { FERRY } from '../constants/places.js';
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

// ---- The ferry ----
export const ferryTime = (far) => far / FERRY.speed + FERRY.speed / FERRY.push;
// How far along after t seconds: it pulls away slowly and comes in slowly.
export function ferryGone(far, t) {
  const long = ferryTime(far), k = FERRY.speed / FERRY.push, up = (s) => 0.5 * FERRY.push * s * s;
  if (t <= 0) return 0; if (t >= long) return far;
  return t < k ? up(t) : t > long - k ? far - up(long - t) : up(k) + (t - k) * FERRY.speed;
}
// from: the end it left (0 or 1). Returns its middle and which way it points.
export function boatAt(river, from, t) {
  const a = from ? river.to : river.from, b = from ? river.from : river.to, dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), far = len - FERRY.long, s = FERRY.long / 2 + ferryGone(far, t);
  return { x: a[0] + (dx / len) * s, y: FERRY.deck, z: a[1] + (dz / len) * s, dx: dx / len, dz: dz / len, far };
}
export const seatAt = (b, seat) => { const [u, v] = FERRY.seats[seat % FERRY.seats.length]; return { x: b.x + b.dx * u - b.dz * v, y: b.y, z: b.z + b.dz * u + b.dx * v }; };
export const holdAt = (b, k) => { const u = FERRY.hold + (k % 2) * 0.42, v = (Math.floor(k / 2) - 1) * 0.42; return [b.x + b.dx * u - b.dz * v, b.y + 0.12 + (k > 5 ? 0.3 : 0), b.z + b.dz * u + b.dx * v]; };
// The step ashore at an end, for whoever sat in this seat.
export const ashore = (river, end, seat = 0) => { const a = end ? river.from : river.to, b = end ? river.to : river.from, len = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len, v = ((seat % 4) - 1.5) * 0.7; return { x: b[0] + dx * 1.1 - dz * v, y: 0.02, z: b[1] + dz * 1.1 + dx * v }; };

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

// ---- One step of riding ----
export function stepRide(sim, p, input) {
  const r = p.ride, { level } = sim;
  Object.assign(p, { mode: 'walk', climb: null, crouched: false, grounded: true, sinceGrounded: 0 });
  p.vel.x = p.vel.y = p.vel.z = 0;
  if (r.kind === 'seat') { stepSeat(sim, p, input, r); return; }
  if (r.kind === 'wheel') {
    r.a += WHEEL.turn * TICK_DT;
    Object.assign(p.pos, carAt(wheelOf(level), r.a, r.side));
    if (!input.jump) return;
    p.ride = null; // off, the way you look
    p.vel.x = -Math.sin(p.yaw) * 5.6; p.vel.z = -Math.cos(p.yaw) * 5.6; p.vel.y = 4.6; p.grounded = false; p.sinceGrounded = p.sinceJumpPress = 99;
    return;
  }
  if (r.going) r.t += TICK_DT;
  const b = boatAt(level.river, r.from, r.t), at = seatAt(b, r.seat);
  if (r.going && r.t >= ferryTime(b.far)) { p.pos = ashore(level.river, 1 - r.from, r.seat); p.ride = null; return; }
  if (!r.going && input.jump) { p.pos = ashore(level.river, r.from, r.seat); p.ride = null; return; } // changed your mind
  const v = r.going ? (ferryGone(b.far, r.t) - ferryGone(b.far, r.t - TICK_DT)) / TICK_DT : 0;
  Object.assign(p.pos, at); p.vel.x = b.dx * v; p.vel.z = b.dz * v; // what hangs in your beam comes along
}
