// The cart. While somebody pushes it, it is part of that player (p.push = { x, z, yaw, load }),
// so pushing is predicted and replayed exactly like walking. Left alone it just stands there.
// It never leaves the ground floor. People walk through it, as they do through each other.
import { CART, DOOR, TICK_DT } from '../constants/game.js';
import { pushLeaves } from './doors.js';

const wrap = (a) => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };

export function cartFits(sim, x, z, yaw) {
  sim.cartShape ||= new sim.R.Cuboid(CART.width / 2, (CART.high - CART.low) / 2, CART.length / 2);
  const gate = sim.gate;
  if (gate?.shut) { const reach = CART.length / 2 + 0.05; if (Math.abs(x - gate.x) < 2 && Math.abs(z - gate.z) < reach) return false; }
  return !sim.world.intersectionWithShape({ x, y: (CART.low + CART.high) / 2, z }, { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, sim.cartShape, sim.R.QueryFilterFlags.ONLY_FIXED);
}

// Where slot k is, for a cart standing at c. Six to a layer.
export function slotAt(c, k) {
  const u = ((k % 2) - 0.5) * 0.32, v = ((Math.floor(k / 2) % 3) - 1) * 0.28, y = CART.bed + Math.floor(k / 6) * 0.24, cos = Math.cos(c.yaw), sin = Math.sin(c.yaw);
  return [c.x + u * cos + v * sin, y, c.z - u * sin + v * cos];
}
// Is this point over the cart's bed?
export function overCart(c, x, z) {
  const dx = x - c.x, dz = z - c.z, cos = Math.cos(c.yaw), sin = Math.sin(c.yaw);
  return Math.abs(dx * cos - dz * sin) < CART.width / 2 && Math.abs(dx * sin + dz * cos) < CART.length / 2;
}

// Takes the handle at whichever end you are nearer. Returns p.push, or null if you can't stand there.
export function grabCart(p, cart, fits) {
  const ends = [cart.yaw, wrap(cart.yaw + Math.PI)].map((yaw) => ({ yaw, x: cart.x + Math.sin(yaw) * CART.hold, z: cart.z + Math.cos(yaw) * CART.hold }));
  ends.sort((a, b) => Math.hypot(a.x - p.pos.x, a.z - p.pos.z) - Math.hypot(b.x - p.pos.x, b.z - p.pos.z));
  const end = ends.find((e) => fits(e.x, e.z));
  if (!end) return null;
  p.pos.x = end.x; p.pos.z = end.z;
  return { x: cart.x, z: cart.z, yaw: end.yaw, load: 0, spin: 0 };
}

// Walking with the cart: it swings round to where you look, and you both stop at walls.
export function stepPush(sim, p, input) {
  const dt = TICK_DT, c = p.push, heavy = 1 / (1 + c.load * CART.drag);
  p.crouched = false; p.mode = 'walk'; p.grounded = true; p.sinceGrounded = 0; p.climb = null;
  const both = (dx, dz, yaw) => { // everything moves together, or nothing does
    const { x: ox, y: oy, z: oz } = p.pos;
    p.pos.y += sim.sweep(p, { x: 0, y: STEP, z: 0 }).y; // lift your feet over kerbs and grave mounds
    const got = sim.sweep(p, { x: dx, y: 0, z: dz }), px = ox + got.x, pz = oz + got.z;
    p.pos.x = px; p.pos.z = pz;
    const py = Math.max(0.01, p.pos.y + sim.sweep(p, { x: 0, y: oy - p.pos.y - STEP, z: 0 }).y);
    p.pos.x = ox; p.pos.y = oy; p.pos.z = oz;
    const x = px - Math.sin(yaw) * CART.hold, z = pz - Math.cos(yaw) * CART.hold;
    if (!cartFits(sim, x, z, yaw)) return false;
    p.pos.x = px; p.pos.y = py; p.pos.z = pz; c.x = x; c.z = z; c.yaw = yaw;
    return true;
  };
  // The swing starts gently and eases off as it catches up with your eyes.
  const most = CART.turn * heavy, want = Math.max(-most, Math.min(most, wrap(p.yaw - c.yaw) * CART.follow)), gain = CART.swing * heavy * dt;
  c.spin += Math.max(-gain, Math.min(gain, want - c.spin));
  const turn = c.spin * dt;
  if (Math.abs(turn) > 1e-5) {
    const yaw = wrap(c.yaw + turn);
    // Near a wall, step aside a little to make room for the swing.
    if (!both(0, 0, yaw) && !NUDGE.some(([x, z]) => both(x * 0.035, z * 0.035, yaw))) c.spin = 0;
  }
  const speed = (input.sprint && input.forward > 0 ? CART.fast : CART.walk) * heavy * p.pace, sin = Math.sin(p.yaw), cos = Math.cos(p.yaw);
  const wx = (-sin * input.forward + cos * input.right) * speed, wz = (-cos * input.forward - sin * input.right) * speed, k = Math.min(1, dt * 7 * heavy);
  p.vel.x += (wx - p.vel.x) * k; p.vel.z += (wz - p.vel.z) * k; p.vel.y = 0;
  const fx = c.x, fz = c.z, px = p.pos.x, pz = p.pos.z, dx = p.vel.x * dt, dz = p.vel.z * dt;
  if (!both(dx, dz, c.yaw)) {
    if (both(dx, 0, c.yaw)) p.vel.z *= 0.5; else if (both(0, dz, c.yaw)) p.vel.x *= 0.5; else { p.vel.x *= 0.3; p.vel.z *= 0.3; }
  }
  // Its nose and its tail push doors open, then you do. A door already against its stop is
  // scraped past: otherwise the cart can wedge in a small room with no way out.
  const shove = (x, z, l) => { if (Math.abs(l.angle) < DOOR.maxAngle - 0.02) both(x, z, c.yaw); };
  for (const v of [-0.13, 0.13]) {
    const ox = Math.sin(c.yaw) * v, oz = Math.cos(c.yaw) * v, body = { pos: { x: c.x + ox, y: 0, z: c.z + oz }, vel: { x: p.vel.x, y: 0, z: p.vel.z } };
    pushLeaves(sim.leaves, body, fx + ox, fz + oz, shove);
  }
  pushLeaves(sim.leaves, { pos: p.pos, vel: { x: p.vel.x, y: 0, z: p.vel.z } }, px, pz, shove);
}
const STEP = 0.25; // m: a bit less than the cart's own clearance
const D = Math.SQRT1_2, NUDGE = [[1, 0], [-1, 0], [0, 1], [0, -1], [D, D], [D, -D], [-D, D], [-D, -D]];
