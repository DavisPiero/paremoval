// Movement bench: runs the shared simulation in Node with scripted input and
// prints the numbers that decide how moving feels. Exits 1 if any check fails.
// Run after changing anything in shared/constants/game.js or shared/sim/.
//   node tools/move-bench.mjs
import { loadPhysics } from '../shared/sim/physics.js';
import { Sim } from '../shared/sim/sim.js';
import { TICK_RATE, PLAYER, DOOR } from '../shared/constants/game.js';
import { TEST_YARD } from '../shared/levels/test-yard.js';
import { generateLevel } from '../shared/levels/generate.js';
import { fits } from '../shared/sim/player-move.js';
import { seededRandom } from '../shared/sim/math.js';
import { masher } from './bots.mjs';

const R = await loadPhysics();
const results = [];

function run(spawn, yaw, script, seconds) {
  const sim = new Sim(R, { ...TEST_YARD, spawn });
  sim.addPlayer('p');
  let maxY = -Infinity, topSpeed = 0;
  const modes = new Set();
  for (let t = 0; t < seconds * TICK_RATE; t++) {
    const now = sim.playerState('p');
    const input = { seq: t, forward: 0, right: 0, yaw, pitch: 0, jump: false, sprint: false, crouch: false, ...script(t / TICK_RATE, now) };
    sim.setInput('p', input);
    sim.step();
    const after = sim.playerState('p');
    maxY = Math.max(maxY, after.y);
    topSpeed = Math.max(topSpeed, Math.hypot(after.vx, after.vz));
    modes.add(after.mode);
  }
  return { ...sim.playerState('p'), maxY, topSpeed, modes };
}

function check(name, value, lo, hi, unit = '') {
  const ok = value >= lo && value <= hi;
  results.push({ name, value: `${value.toFixed(2)}${unit}`, want: `${lo}..${hi}${unit}`, ok });
}

// Yaw 0 looks down -Z. Open floor runs from z = 2 towards +Z (yaw = PI).
const back = Math.PI;

let s = run([0, 0, -10], Math.PI / 2, () => ({ forward: 1 }), 2); // walk towards -X across the back room
check('walk distance in 2 s', Math.abs(s.x), 7.8, 8.5, ' m');
s = run([0, 0, -10], Math.PI / 2, () => ({ forward: 1, sprint: true }), 2);
check('sprint distance in 2 s', Math.abs(s.x), 12.3, 13.3, ' m');
s = run([0, 0, -10], Math.PI / 2, (t) => ({ forward: t < 1 ? 1 : 0 }), 1.5);
check('stopping slide after release', Math.abs(s.x) - 4.2 * (1 - 0.105 / 2), 0, 0.5, ' m');
s = run([0, 0, 2], 0, (t) => ({ jump: t < 0.02 }), 1.5);
check('jump height', s.maxY, 1.0, 1.2, ' m');
check('lands again', s.y, -0.01, 0.05, ' m');
s = run([0, 0, 2], 0, () => ({ forward: 1 }), 4); // walk into the inner wall beside the doorway
check('stopped by wall (z of feet)', s.z, -5.9, -5.3, ' m');
s = run([-1.9, 0, 2], 0, () => ({ forward: 1 }), 3); // straight through the doorway into the back room
check('through the doorway', s.z, -16, -7, ' m');
s = run([0, 0, 5], back, (t, p) => ({ forward: p.z < 8 ? 1 : 0 }), 1.5); // onto the 0.25 m step
check('walks up a 0.25 m step', s.y, 0.2, 0.3, ' m');
s = run([5.2, 0, 1.5], back, () => ({ forward: 1 }), 1.5); // into the 0.6 m crate
check('0.6 m crate blocks walking', s.y, -0.01, 0.05, ' m');
s = run([4, 0, 0], back, (t, p) => ({ forward: p.z < 3 ? 1 : 0, jump: p.z > 1.0 && p.z < 1.1 }), 2); // jump onto the 1 m crate
check('jumps onto a 1 m crate', s.y, 0.95, 1.05, ' m');
s = run([10, 0, 6.5], back, (t, p) => ({ forward: p.z < 11 ? 1 : 0 }), 3); // up the staircase
check('climbs the stairs', s.y, 1.15, 1.25, ' m');
s = run([-10, 0, 6.5], back, (t, p) => ({ forward: p.z < 13 ? 1 : 0 }), 3); // up the ramp
check('climbs the 20 degree ramp', s.y, 1.3, 1.45, ' m');
s = run([3, 0, -10], -Math.PI / 4, () => ({ forward: 1 }), 2); // into the back wall at 45 degrees
check('slides along a wall it hits at 45 deg', s.x, 6, 12, ' m');

// --- Parkour ---
s = run([0, 0, -10], Math.PI / 2, () => ({ forward: 1, crouch: true }), 2);
check('crouch-walk distance in 2 s', Math.abs(s.x), 4, 4.5, ' m');
// Slide: sprint for 1 s, then hold crouch until it runs out.
let slideFrom = null, slideTo = null;
s = run([13, 0, 15], 0, (t, p) => {
  if (p.mode === 'slide') { slideFrom ??= p.z; slideTo = p.z; }
  return { forward: 1, sprint: true, crouch: t > 0.6 && t < 2.6 };
}, 2.6);
check('slide length on the flat', slideFrom - slideTo, 5, 9, ' m');
check('slide top speed', s.topSpeed, 8.5, 9.5, ' m/s');
s = run([13, 0, 9], 0, (t, p) => ({ forward: 1, sprint: true, crouch: p.z < 4.5 && p.z > 0 }), 2.5);
check('slides under a 0.8 m gap and out', s.z, -9, -3, ' m');
s = run([13, 0, 9], 0, () => ({ forward: 1, sprint: true }), 2.5);
check('standing, the same gap blocks you', s.z, 3.2, 4, ' m');
s = run([13, 0, 6], 0, (t, p) => ({ forward: p.z > 2 ? 1 : 0, crouch: t < 2.5, jump: t > 2.6 }), 3.5);
check('stays crouched when let go underneath', s.crouched ? 1 : 0, 1, 1);
check('cannot jump up through the table', s.y, -0.01, 0.05, ' m');
s = run([-10, 1.4, 14], 0, (t, p) => ({ forward: 1, sprint: true, crouch: p.z < 12.2 }), 1.2);
check('downhill slide keeps its speed', Math.hypot(s.vx, s.vz), 6, 11, ' m/s');
s = run([0, 0, -10], Math.PI / 2, (t) => ({ forward: 1, sprint: true, crouch: t > 0.5 && t < 0.65, jump: t > 0.7 && t < 0.72 }), 1.1);
check('jump out of a slide keeps the speed', Math.hypot(s.vx, s.vz), 7.5, 9.5, ' m/s');

s = run([13, 0, 15], 0, (t) => ({ forward: 1, sprint: true, crouch: t > 0.6 && t < 0.63 }), 1.0);
check('a quick tap still slides', s.modes.has('slide') ? 1 : 0, 1, 1);
s = run([0, 0, -10], Math.PI / 2, (t) => ({ forward: 1, sprint: true, crouch: t > 0.4, jump: t > 0.38 && t < 0.4 }), 1.3);
check('crouch in the air slides on landing', s.mode === 'slide' ? 1 : 0, 1, 1);
{ // the same slide after a 3 m drop is faster
  const drop = (y) => run([13, y, 15], 0, () => ({ forward: 1, sprint: true, crouch: true }), 1.6).topSpeed;
  check('landing in a slide from high up adds speed', drop(4) - 6.6, 1.5, 4.5, ' m/s');
}
s = run([14, 0, -9], Math.PI / 2, (t) => ({ forward: 1, sprint: true, yaw: Math.PI / 2 - Math.max(0, Math.min(Math.PI / 2, (t - 0.5) * 6)) }), 0.9);
check('a sharp turn at a sprint keeps the speed', Math.hypot(s.vx, s.vz), 6.4, 6.7, ' m/s');
{ // slide, jump, slide, jump... should be the fastest way across a room, but never silly
  const hop = run([14, 0, -10], Math.PI / 2, (t, p) => ({ forward: 1, sprint: true, crouch: p.y > 0.3 || p.mode === 'slide' ? t % 1.0 > 0.4 : t % 1.0 > 0.6, jump: p.mode === 'slide' && t % 1.0 > 0.9 }), 3.2);
  const jog = run([14, 0, -10], Math.PI / 2, () => ({ forward: 1, sprint: true }), 3.2);
  check('chained slides beat sprinting by', jog.x - hop.x, 0.8, 9, ' m');
  check('chained slides stay under the limit', hop.topSpeed, 8, 11.01, ' m/s');
}

// --- Mantling: a wide sweep, in a bare room with one ledge ---
const FLOOR = { kind: 'floor', pos: [0, -0.5, 0], size: [60, 1, 60] };
function arena(boxes, script, { spawn = [0, 0, 0], yaw = 0, seconds = 3 } = {}) {
  const sim = new Sim(R, { spawn, spawnYaw: yaw, boxes: [FLOOR, ...boxes] }), p = sim.addPlayer('p');
  let climbs = 0, was = 'walk', slowest = Infinity;
  for (let t = 0; t < seconds * TICK_RATE; t++) {
    sim.setInput('p', { seq: t, forward: 0, right: 0, yaw, pitch: 0, jump: false, sprint: false, crouch: false, ...script(t / TICK_RATE, p) });
    sim.step();
    if (p.mode === 'climb' && was !== 'climb') climbs++;
    if (was === 'climb' && p.mode !== 'climb') slowest = Math.min(slowest, Math.hypot(p.vel.x, p.vel.z));
    was = p.mode;
  }
  sim.dispose();
  return { ...p.pos, climbs, exit: slowest, crouched: p.crouched };
}
// Presses jump at jumpAt metres from the ledge face, then again `second` seconds later.
const twoPresses = (face, jumpAt, second, extra = {}) => {
  let off = null;
  return (t, p) => {
    let jump = false;
    if (off === null && Math.abs(face - p.pos.z) <= jumpAt && t > 0.1) { off = t; jump = true; }
    else if (off !== null && second !== null && Math.abs(t - off - second) < 1 / 120) jump = true;
    return { forward: p.pos.z < face - 1 && p.pos.y > 0.5 && p.grounded ? 0 : 1, jump, ...extra };
  };
};
let tries = 0, caught = 0;
const missed = [];
for (const height of [1.3, 1.6, 1.9, 2.1, 2.3]) for (const sprint of [false, true]) for (const jumpAt of [0.6, 1, 1.4])
  for (const second of [0.15, 0.2, 0.3, 0.4]) for (const angle of [0, 0.35, -0.6]) {
    const face = -4, r = arena([{ kind: 'step', pos: [0, height / 2, face - 3], size: [20, height, 6] }],
      twoPresses(face, jumpAt, second, { sprint }), { yaw: angle, seconds: 2.6 });
    tries++;
    if (r.climbs <= 1 && r.y > height - 0.05) caught++; else missed.push(`${height} m sprint ${sprint} from ${jumpAt} press ${second} angle ${angle}`);
  }
check(`mantle sweep: caught, out of ${tries}`, (caught / tries) * 100, 97, 100, ' %');
if (missed.length) console.log(`missed mantles: ${missed.slice(0, 6).join('; ')}`);
s = arena([{ kind: 'step', pos: [0, 1, -7], size: [20, 2, 6] }], twoPresses(-4, 1, null));
check('no second press, no mantle', s.climbs, 0, 0);
s = arena([{ kind: 'step', pos: [0, 0.95, -7], size: [20, 1.9, 6] }], twoPresses(-4, 1.2, 0.2, { sprint: true }), { seconds: 1.6 });
check('leaves the top still running', s.exit, 5.5, 7.7, ' m/s');
{ // running at a 1 m crate and pressing Space once: over it, without losing the run
  let slow = 99, y = 0;
  s = arena([{ kind: 'crate', pos: [0, 0.5, -5], size: [4, 1, 1] }], (t, p) => { if (t > 0.3 && p.pos.z < -3 && p.pos.z > -6) { slow = Math.min(slow, p.climb ? 99 : Math.hypot(p.vel.x, p.vel.z)); y = Math.max(y, p.pos.y); } return { forward: 1, sprint: true, jump: p.pos.z < -3 && p.pos.z > -3.12 }; }, { seconds: 1.4 });
  check('vaults a 1 m crate at a run', s.climbs, 1, 1);
  check('and keeps the run', slow, 6, 8, ' m/s');
}
s = arena([{ kind: 'step', pos: [0, 1, -7], size: [20, 2, 6] }], (t) => ({ forward: 1, sprint: true, jump: Math.abs(t - 0.35) < 1 / 120, hold: t > 0.35 }), { seconds: 1.8 });
check('holding Space catches a 2 m ledge', s.y, 1.98, 2.06, ' m');
{ // jumping out of a slide with C held: tucked all the way, lands sliding
  let popped = 0;
  const hop = run([13, 0, 15], 0, (t, p) => { if (t > 0.9 && t < 1.4 && !p.crouched) popped++; return { forward: 1, sprint: true, crouch: t > 0.6, jump: t > 0.88 && t < 0.9 }; }, 1.75);
  check('slide jump: never pops upright', popped, 0, 0);
  check('slide jump: lands back in the slide', hop.mode === 'slide' ? 1 : 0, 1, 1);
}
s = arena([{ kind: 'wall', pos: [0, 2, -4.1], size: [20, 4, 0.2] }], (t) => ({ forward: 1, jump: Math.floor(t * 60) % 9 === 0 }), { seconds: 6 });
check('hammering jump on a bare 4 m wall: no climb', s.climbs, 0, 0);
s = arena([{ kind: 'wall', pos: [0, 2, -4.1], size: [20, 4, 0.2] }, { kind: 'step', pos: [0, 0.95, -5.2], size: [20, 1.9, 2] }], (t) => ({ forward: 1, jump: Math.floor(t * 60) % 9 === 0 }), { seconds: 5 });
check('cannot mantle something through a wall', s.climbs, 0, 0);
s = arena([{ kind: 'step', pos: [0, 0.95, -4.45], size: [20, 1.9, 0.5] }, { kind: 'wall', pos: [0, 3, -4.8], size: [20, 6, 0.2] }], twoPresses(-4.2, 0.9, 0.25));
check('mantles a shelf only 0.5 m deep', s.y, 1.88, 1.96, ' m');
s = arena([{ kind: 'step', pos: [0, 0.9, -7], size: [20, 1.8, 6] }, { kind: 'ceiling', pos: [0, 2.75, -7], size: [20, 0.1, 6] }], twoPresses(-4, 0.9, 0.25));
check('mantles into a crawl space, crouched', s.crouched && s.y > 1.75 ? 1 : 0, 1, 1);
s = arena([{ kind: 'step', pos: [0, 0.9, -7], size: [20, 1.8, 6] }, { kind: 'ceiling', pos: [0, 4.25, -7], size: [20, 4, 6] }], (t) => ({ forward: 1, jump: Math.floor(t * 60) % 9 === 0 }));
check('will not squeeze into 0.45 m', s.climbs, 0, 0);
s = arena([{ kind: 'step', pos: [0, 2.35, -3.4], size: [4, 0.3, 4] }], (t) => ({ forward: t > 0.9 ? 1 : 0, jump: t < 0.02 || (t > 0.2 && t < 0.22) }), { spawn: [0, 0, -1.2], seconds: 1.2 });
check('head clips a shelf edge: slips round it, catches it', s.y, 2.45, 2.56, ' m');
{ // up a stack of ledges without stopping
  const stack = Array.from({ length: 6 }, (_, i) => ({ kind: 'step', pos: [0, (i + 1) * 0.95, -4.75 - i * 1.5], size: [6, (i + 1) * 1.9, 1.5] }));
  const r = arena(stack, (t, p) => ({ forward: p.pos.z > -12.2 ? 1 : 0, sprint: false, jump: p.pos.y < 11.3 && Math.floor(t * 60) % 14 === 0 }), { seconds: 9 });
  check('climbs six 1.9 m ledges in a row', r.y, 11.35, 11.5, ' m');
}
s = run([5, 0, 0], 0, (t, p) => ({ forward: 1, jump: Math.floor(t * 60) % 40 === 0 }), 4);
check('cannot climb a 3 m wall', s.maxY, 0.9, 2.6, ' m');

// --- Wall hops: a push off, never a ladder ---
{
  const walls = (gap, tall = 12) => [-1, 1].map((k) => ({ kind: 'wall', pos: [k * (gap / 2 + 0.1), tall / 2, 0], size: [0.2, tall, 58] }));
  // Runs down a corridor of this width and hops from side to side for as long as it goes.
  const zigzag = (boxes, script, { spawn = [0, 0, 27], seconds = 4 } = {}) => {
    const sim = new Sim(R, { spawn, spawnYaw: 0, boxes: [FLOOR, ...boxes] }), p = sim.addPlayer('p'), out = { top: 0, speeds: [], rises: [], hops: 0, modes: [], climbs: 0 }; let was = 0, mode = 'walk';
    for (let t = 0; t < seconds * TICK_RATE; t++) {
      const before = Math.hypot(p.vel.x, p.vel.z); sim.setInput('p', { seq: t, forward: 1, right: 0, yaw: 0, pitch: 0, sprint: true, ...script(t / TICK_RATE, p, t) }); sim.step();
      if (p.hops !== was) { was = p.hops; out.speeds.push(Math.hypot(p.vel.x, p.vel.z) - before); out.rises.push(p.vel.y); }
      if (p.mode !== mode) { mode = p.mode; out.modes.push(mode); if (mode === 'climb') out.climbs++; }
      out.top = Math.max(out.top, p.pos.y);
    }
    sim.dispose(); return Object.assign(out, { p, hops: p.hops, speed: Math.hypot(p.vel.x, p.vel.z) });
  };
  // slide, jump, hop, hop, slide: C held but for the start, jump whenever a wall is near
  const combo = zigzag(walls(2.4), (t, p) => ({ yaw: p.grounded ? 0.3 : 0, crouch: t > 0.7, jump: (t > 1 && p.grounded && p.mode === 'slide' && p.hops < 1) || (!p.grounded && p.sinceHop > 0.2 && Math.abs(p.pos.x) > 0.75 && p.hops < 2) }), { seconds: 2.3 });
  check('combo: slide, jump, hop, hop', combo.hops, 2, 2); check('combo: and into the next slide', combo.modes.filter((m) => m === 'slide').length, 2, 9);
  check('combo: a hop loses no speed', Math.min(...combo.speeds), -0.05, 9, ' m/s'); check('combo: speed at the end', combo.speed, 7, 11.01, ' m/s');
  check('hops rise less each time', combo.rises[1] / combo.rises[0], 0.5, 0.85, 'x');
  const late = zigzag([walls(2.4)[1]], (t, p) => ({ yaw: t < 0.4 ? -0.6 : 0.6, jump: (t > 0.34 && t < 0.36) || Math.abs(t - 0.62) < 0.009 }), { seconds: 0.8 }); check('just past the wall still counts', late.hops, 1, 1);
  const one = zigzag([walls(2.4)[1]], (t, p, n) => ({ yaw: -1.2, jump: n % 7 === 0 }), { seconds: 6 }); check('one wall: height by hammering jump', one.top, 0.9, 1.75, ' m');
  // Never the same wall twice before you land.
  let twice = 0, last = 0, air = 0; zigzag([walls(2.4)[1]], (t, p, n) => { if (p.grounded) air = 0; else if (p.hops !== last) { air++; if (air > 1) twice++; } last = p.hops; return { yaw: -1.2, jump: n % 7 === 0 }; }, { seconds: 6 }); check('one wall: hops before landing, over one', twice, 0, 0);
  // Every width of corridor, every way of pressing: how high can feet get? A jump and a mantle reach 2.58 m.
  let top = 0, best = ''; for (const gap of [1, 1.3, 1.6, 2, 2.5, 3.2]) for (const every of [3, 7, 11, 16]) for (const mode of ['across', 'along', 'steer']) {
    const r = zigzag(walls(gap), (t, p, n) => ({ jump: n % every === 0, crouch: false, yaw: mode === 'across' ? (p.wall ? Math.atan2(-p.wall[0], -p.wall[1]) : Math.PI / 2) : mode === 'along' ? 0 : (p.wall ? Math.atan2(-p.wall[0], -0.6) : 0.8) }), { seconds: 5 }); if (r.top > top) { top = r.top; best = `${gap} m, every ${every}, ${mode}`; }
  }
  check('corridor zigzag: highest feet get', top, 1.2, 2.5, ' m'); console.log(`highest zigzag: ${best}`);
  // A ledge you could catch wins over the wall; one a jump can't reach stays out of reach after a hop.
  const ledge = (tall) => zigzag([{ kind: 'step', pos: [0, tall / 2, -7], size: [20, tall, 6] }], twoPresses(-4, 0.9, 0.25), { spawn: [0, 0, 0], seconds: 2 }); const easy = ledge(1.9); check('a ledge in reach is climbed, not hopped off', easy.climbs === 1 && !easy.hops ? 1 : 0, 1, 1);
  let sneaked = 0; for (const tall of [2.7, 2.9, 3.2]) for (const every of [5, 8, 12]) for (const gap of [1.3, 1.8, 2.4]) { const r = zigzag([{ kind: 'step', pos: [-gap / 2 - 2, tall / 2, 0], size: [4, tall, 58] }, walls(gap)[1]], (t, p, n) => ({ jump: n % every === 0, yaw: p.wall ? Math.atan2(-p.wall[0], -p.wall[1]) : -Math.PI / 2 }), { seconds: 5 }); if (r.climbs || r.top > tall - 0.05) sneaked++; }
  check('ledges above 2.6 m stay closed, also by hopping', sneaked, 0, 0);
  // Flying away from a thick wall, where you were a moment ago can be inside it. A press then must not break you.
  { let broken = 0; for (let gap = 0.31; gap < 0.8; gap += 0.04) for (const speed of [3, 5, 7, 9]) {
    const sim = new Sim(R, { spawn: [0, 0, 0], spawnYaw: 0, boxes: [FLOOR, { kind: 'wall', pos: [-2, 3, 0], size: [4, 6, 20] }] }), p = sim.addPlayer('p');
    Object.assign(p.pos, { x: gap, y: 1.5 }); Object.assign(p.vel, { x: speed, y: 2 }); p.grounded = false; p.sinceGrounded = 1; p.wall = [1, 0]; p.hopped = 1;
    for (let n = 0; n < 20; n++) { sim.setInput('p', { forward: 0, right: 0, yaw: 0, pitch: 0, seq: n + 1, jump: n === 1 }); sim.step(); }
    if (![p.pos.x, p.pos.z, p.vel.x, p.vel.z].every(Number.isFinite)) broken++; sim.dispose();
  } check('jump again just off a wall: never freezes', broken, 0, 0); }
  const inYard = run([8.7, 0, 5.5], 0, (t, p) => ({ forward: 1, sprint: true, yaw: t < 0.5 ? 0.25 : 0, jump: Math.floor(t * 60) % 12 === 0 }), 2); check('the test yard has a corridor for it', inYard.hops, 1, 20);
}

// --- Doors: one 1.34 m leaf in a wall ---
const doorway = (angle = 0) => ({
  boxes: [FLOOR, { kind: 'wall', pos: [-10.7, 1.5, 0], size: [20, 3, 0.2] }, { kind: 'wall', pos: [10.7, 1.5, 0], size: [20, 3, 0.2] }],
  doors: [{ height: 2.2, leaves: [{ hinge: [-0.67, 0], along: [1, 0], length: 1.34, angle }] }],
});
function door(script, { spawn = [0, 0, 3], angle = 0, seconds = 2 } = {}) {
  const sim = new Sim(R, { ...doorway(angle), spawn, spawnYaw: 0 }), p = sim.addPlayer('p'), leaf = sim.leaves[0];
  let fastest = 0, slowest = Infinity, widest = 0;
  for (let t = 0; t < seconds * TICK_RATE; t++) {
    sim.setInput('p', { seq: t, yaw: 0, pitch: 0, ...script(t / TICK_RATE, p) });
    sim.step();
    fastest = Math.max(fastest, Math.abs(leaf.vel)); widest = Math.max(widest, Math.abs(leaf.angle));
    if (Math.abs(p.pos.z) < 0.5) slowest = Math.min(slowest, Math.hypot(p.vel.x, p.vel.z));
  }
  sim.dispose();
  return { p, leaf, fastest, slowest, widest };
}
const strolled = door(() => ({ forward: 1 })), ran = door(() => ({ forward: 1, sprint: true }));
check('walking pushes a door open and gets through', strolled.p.pos.z, -7, -2, ' m');
check('door stays open behind you', Math.abs(strolled.leaf.angle), 0.6, 1.76, ' rad');
check('sprinting throws it open faster, by', ran.fastest / strolled.fastest, 1.3, 2.5, 'x');
check('a door costs a sprinter some speed, not all', ran.slowest, 3.5, 6.2, ' m/s');
check('opens the other way from the other side', Math.sign(door(() => ({ forward: -1 }), { spawn: [0, 0, -3] }).leaf.angle) * Math.sign(strolled.leaf.angle), -1, -1);
check('pushing near the hinge slows you more', door(() => ({ forward: 1 }), { spawn: [0.28, 0, 1], seconds: 0.5 }).slowest - door(() => ({ forward: 1 }), { spawn: [-0.28, 0, 1], seconds: 0.5 }).slowest, 0.1, 3, ' m/s');
check('a door left alone does not move', Math.abs(door(() => ({}), { angle: 0.7 }).leaf.angle), 0.69, 0.71, ' rad');
check('sliding through works too', door((t) => ({ forward: 1, sprint: true, crouch: t > 0.25 }), { spawn: [0, 0, 4] }).p.pos.z, -9, -1.5, ' m');

// --- Panic: bots mashing keys in real buildings. Nothing may break. ---
let inside = 0, escaped = 0, tooFast = 0, broken = 0, ticks = 0;
const t0 = performance.now(), BUILDINGS = 40;
let where = '';
for (let seed = 1; seed <= BUILDINGS; seed++) {
  const level = generateLevel(seed), sim = new Sim(R, level), random = seededRandom(seed * 7919);
  const bots = [0, 1, 2, 3].map((i) => {
    const open = level.rooms.filter((r) => r.type !== 'secret'), room = open[Math.floor(random() * open.length)], id = `b${i}`; // nobody starts in a locked door
    const at = i ? level.doors.find((d) => !d.secret && (d.a === room.id || d.b === room.id)).pos : level.spawn;
    const p = sim.addPlayer(id, at); if (level.doors.some((d) => d.pos === at && d.crawl)) p.crouched = true; // in a hatch you are down already
    return { id, p, next: masher(random) };
  });
  for (let t = 0; t < 40 * TICK_RATE; t++) {
    for (const { id, next } of bots) sim.setInput(id, next());
    sim.step();
    ticks += bots.length;
    if (t % 5) continue;
    for (const { p } of bots) {
      if (![p.pos.x, p.pos.y, p.pos.z, p.vel.x, p.vel.y, p.vel.z].every(Number.isFinite)) broken++;
      if (Math.hypot(p.vel.x, p.vel.z) > PLAYER.maxSpeed + 0.05) tooFast++;
      if (p.pos.y < -0.1 || !level.rooms.some((r) => p.pos.x >= r.x && p.pos.x <= r.x + r.w && p.pos.z >= r.z && p.pos.z <= r.z + r.d && p.pos.y < r.h)) escaped++;
      if (p.mode !== 'climb' && !fits(sim, p.pos.x, p.pos.y, p.pos.z, p.crouched ? PLAYER.crouchHalfHeight : PLAYER.halfHeight)) { inside++; where ||= `building ${seed}: ${p.pos.x.toFixed(2)}, ${p.pos.y.toFixed(2)}, ${p.pos.z.toFixed(2)} ${p.mode}`; }
    }
  }
  if (sim.leaves.some((l) => !Number.isFinite(l.angle) || Math.abs(l.angle) > DOOR.maxAngle + 1e-9)) broken++;
  sim.dispose();
}
check('panic: times stuck inside something', inside, 0, 0);
if (where) console.log(`first stuck at ${where}`);
check('panic: times outside the building', escaped, 0, 0);
check('panic: times over the speed limit', tooFast, 0, 0);
check('panic: broken numbers', broken, 0, 0);
check('cost of one player for one step', ((performance.now() - t0) / ticks) * 1000, 0, 120, ' µs');

const w = Math.max(...results.map((r) => r.name.length));
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name.padEnd(w)}  ${r.value.padStart(9)}   want ${r.want}`);
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} check(s) failed` : `\nall ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
