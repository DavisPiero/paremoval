// Things held in the zapper's beam, and things falling after you let go. A held thing hangs
// on a spring in front of you, so it lags, swings and bumps into walls. body is plain data:
// { x, y, z, vx, vy, vz, loose } with x, y, z its middle.
import { BEAM, PLAYER, THROW, TICK_DT } from '../constants/game.js';
import { rayLeaves } from './doors.js';
import { eyeOf, gazeOf } from './math.js';

const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };
export const sizeOf = (weight) => BEAM.size[weight - 1];

export const newBody = (x, y, z, weight) => ({ x, y: y + sizeOf(weight), z, vx: 0, vy: 0, vz: 0, loose: false, still: 0 });

function hits(sim, x, y, z, r) {
  sim.balls ||= new Map();
  if (!sim.balls.has(r)) sim.balls.set(r, new sim.R.Ball(r));
  return !!sim.world.intersectionWithShape({ x, y, z }, UPRIGHT, sim.balls.get(r), sim.R.QueryFilterFlags.ONLY_FIXED);
}

// How fast something leaves the beam. held: seconds Q was down. [slow, fast]: from THROW.
export function throwSpeed(p, held, [slow, fast], weight) {
  const g = gazeOf(p), v = (slow + (fast - slow) * Math.min(1, held / THROW.full)) * THROW.byWeight[weight - 1];
  return { x: g.x * v + p.vel.x * 0.6, y: (g.y + THROW.up) * v, z: g.z * v + p.vel.z * 0.6 };
}

// Shut doors stop things, and so do the elevator's.
function doors(sim, b, r) {
  const v = Math.hypot(b.vx, b.vz), far = v * TICK_DT + r, back = b.loose ? -0.3 : 0;
  if (v < 0.01) return;
  if (rayLeaves(sim.leaves, b, { x: b.vx / v, y: 0, z: b.vz / v }, far) < far) { b.vx *= back; b.vz *= back; }
  const { gate } = sim, off = gate ? b.z - gate.z : 0;
  if (gate?.shut && Math.abs(b.x - gate.x) < 1.5 && Math.abs(off) < far && off * b.vz < 0) b.vz *= back;
}

// Moves along each axis in turn; whatever is in the way takes that part of the speed.
function move(sim, b, r) {
  doors(sim, b, r);
  const free = hits(sim, b.x, b.y, b.z, r); // lifted off a shelf it still touches: let it out
  let floor = false;
  for (const [at, v] of [['x', 'vx'], ['z', 'vz'], ['y', 'vy']]) {
    const was = b[at];
    b[at] += b[v] * TICK_DT;
    if (free || !hits(sim, b.x, b.y, b.z, r)) continue;
    b[at] = was;
    if (at === 'y' && b.vy < 0) floor = true;
    b[v] *= -0.18;
  }
  return floor;
}

// One step in the beam. Returns false when it has slipped off.
// low: how far its middle must stay above your feet.
export function stepHeld(sim, p, b, weight, upgrade = 0, low = sizeOf(weight) + 0.05) {
  const eye = eyeOf(p), g = gazeOf(p), dt = TICK_DT, far = BEAM.far + weight * 0.14;
  const tx = eye.x + g.x * far, ty = Math.max(p.pos.y + low, eye.y + g.y * far - BEAM.drop), tz = eye.z + g.z * far;
  const w = BEAM.pull[weight - 1] * (1 + BEAM.upgrade * upgrade), stiff = w * w, damp = 2 * BEAM.damp * w;
  b.vx += (stiff * (tx - b.x) - damp * (b.vx - p.vel.x * 0.5)) * dt;
  b.vy += (stiff * (ty - b.y) - damp * b.vy) * dt;
  b.vz += (stiff * (tz - b.z) - damp * (b.vz - p.vel.z * 0.5)) * dt;
  const speed = Math.hypot(b.vx, b.vy, b.vz), most = Math.max(BEAM.maxSpeed, PLAYER.maxSpeed + 1);
  if (speed > most) { const k = most / speed; b.vx *= k; b.vy *= k; b.vz *= k; }
  move(sim, b, sizeOf(weight));
  return Math.hypot(b.x - eye.x, b.y - eye.y, b.z - eye.z) < BEAM.snap;
}

// One step of falling. Returns true once it lies still.
export function stepLoose(sim, b, weight) {
  const r = sizeOf(weight);
  b.vy = Math.max(-14, b.vy - PLAYER.gravity * TICK_DT);
  const floor = move(sim, b, r);
  if (floor) { b.vx *= 0.82; b.vz *= 0.82; if (Math.abs(b.vy) < 0.6) b.vy = 0; }
  b.still = floor && Math.hypot(b.vx, b.vz) < 0.15 ? b.still + 1 : 0;
  return b.still > 6 || b.y < -3;
}
