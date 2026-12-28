// The cart. While somebody pushes it, it is part of that player (p.push = { x, z, yaw, load }),
// so pushing is predicted and replayed exactly like walking. Shoved off with Q it rolls by itself
// (rollCart, run by the job and, for the one who shoved it, by their screen). Left alone it stands there.
// It never leaves the ground floor. People walk through it, as they do through each other.
import { CART, DOOR, PLAYER, THROW, TICK_DT } from '../constants/game.js';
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
  const speed = (input.sprint && input.forward > 0 ? CART.fast : CART.walk) * heavy * p.pace * (sim.foam?.length && foamAt(sim.foam, p.pos.x, p.pos.y, p.pos.z, 0.9) ? 0.3 : 1), sin = Math.sin(p.yaw), cos = Math.cos(p.yaw);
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

// ---- Rolling by itself ----
// Q let go: off it goes, the way it points. What you hold becomes p.shove for this one step.
export function shoveOff(p) {
  const c = p.push, sin = Math.sin(c.yaw), cos = Math.cos(c.yaw), [slow, fast] = CART.shove, along = Math.max(0, -p.vel.x * sin - p.vel.z * cos);
  const v = Math.min(CART.most, (slow + (fast - slow) * Math.min(1, p.toss / THROW.full)) * (1 + c.load * CART.drag) ** -0.7 + along * 0.4);
  p.shove = { x: c.x, z: c.z, yaw: c.yaw, vx: -sin * v, vz: -cos * v, spin: 0, load: c.load, age: 0 };
  p.push = null; p.toss = 0; p.vel.x *= 0.4; p.vel.z *= 0.4;
}
const inPit = (sim, x, z, more) => !!sim.level.pits?.some((r) => x > r.x0 - more && x < r.x1 + more && z > r.z0 - more && z < r.z1 + more);
// Could somebody stand at one of its handles? Otherwise nobody would ever get it moving again.
export function canTake(sim, c) {
  return [1, -1].some((s) => { const x = c.x + Math.sin(c.yaw) * CART.hold * s, z = c.z + Math.cos(c.yaw) * CART.hold * s;
    return !inPit(sim, x, z, 0.1) && !sim.world.intersectionWithShape({ x, y: 0.03 + PLAYER.halfHeight + PLAYER.radius, z }, { x: 0, y: 0, z: 0, w: 1 }, sim.standShape, sim.R.QueryFilterFlags.ONLY_FIXED); });
}

// One step. c: { x, z, yaw, vx, vz, spin, age }. Moves only to places where it fits, in steps of a few
// centimetres, so it can't go through anything. c.bump: how hard it hit something, m/s. True once it lies still.
export function rollCart(sim, c, leaves = sim.leaves) {
  const dt = TICK_DT, fx = c.x, fz = c.z, v = Math.hypot(c.vx, c.vz), keep = v ? Math.max(0, v - (CART.rolls + v * CART.air) * dt) / v : 0;
  c.age += dt; c.bump = 0; c.vx *= keep; c.vz *= keep;
  const edge = inPit(sim, c.x, c.z, 0.5) ? 0.12 : 0.5, free = (x, z, yaw = c.yaw) => cartFits(sim, x, z, yaw) && !inPit(sim, x, z, edge);
  if (!c.good || canTake(sim, c)) c.good = { x: c.x, z: c.z, yaw: c.yaw };
  if (v * keep < 0.3) { // still. Wedged where nobody can get at a handle: it rolls back a little
    c.vx = c.vz = c.spin = 0; const g = c.good, dx = g.x - c.x, dz = g.z - c.z, turn = wrap(g.yaw - c.yaw);
    if (Math.hypot(dx, dz) < 0.02 && Math.abs(turn) < 0.02) { Object.assign(c, g); return true; }
    const k = Math.min(1, dt * 5); c.x += dx * k; c.z += dz * k; c.yaw = wrap(c.yaw + turn * k); return false;
  }
  for (let n = Math.ceil((v * dt) / 0.05), i = 0; i < n; i++) {
    const x = c.x + (c.vx * dt) / n, z = c.z + (c.vz * dt) / n;
    if (free(x, z)) { c.x = x; c.z = z; continue; }
    const alongX = free(x, c.z), alongZ = free(c.x, z), stopX = !alongX || (alongZ && Math.abs(c.vx) > Math.abs(c.vz)), stopZ = !alongZ || (alongX && !stopX); // which part of it hit
    c.bump = Math.max(c.bump, Math.hypot(stopX ? c.vx : 0, stopZ ? c.vz : 0));
    c.vx *= stopX ? -CART.bounce : 0.86; c.vz *= stopZ ? -CART.bounce : 0.86;
    if (stopX !== stopZ) { // a glancing blow swings it round to go along the wall, nose or tail first
      let turn = wrap(Math.atan2(-c.vx, -c.vz) - c.yaw); if (Math.abs(turn) > Math.PI / 2) turn -= Math.sign(turn) * Math.PI;
      c.spin += Math.max(-3, Math.min(3, turn * 4));
    }
  }
  if (Math.abs(c.spin) > 0.01) {
    const yaw = wrap(c.yaw + c.spin * dt), at = [[0, 0], ...NUDGE].find(([x, z]) => free(c.x + x * 0.03, c.z + z * 0.03, yaw));
    if (at) { c.x += at[0] * 0.03; c.z += at[1] * 0.03; c.yaw = yaw; } else c.spin = 0;
    c.spin *= 1 - 3.5 * dt;
  }
  for (const o of [-0.13, 0.13]) { // doors: it throws them open, and they slow it down
    const ox = Math.sin(c.yaw) * o, oz = Math.cos(c.yaw) * o, body = { pos: { x: c.x + ox, y: 0, z: c.z + oz }, vel: { x: c.vx, y: 0, z: c.vz } };
    pushLeaves(leaves, body, fx + ox, fz + oz, (x, z, l) => { if (Math.abs(l.angle) < DOOR.maxAngle - 0.02 && free(c.x + x, c.z + z)) { c.x += x; c.z += z; } });
    c.bump = Math.max(c.bump, Math.hypot(c.vx - body.vel.x, c.vz - body.vel.z) * 0.6); c.vx = body.vel.x; c.vz = body.vel.z;
  }
  return false;
}

const STEP = 0.25; // m: a bit less than the cart's own clearance
const D = Math.SQRT1_2, NUDGE = [[1, 0], [-1, 0], [0, 1], [0, -1], [D, D], [D, -D], [-D, D], [-D, -D]];
