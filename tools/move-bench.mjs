// Movement bench: runs the shared simulation in Node with scripted input and
// prints the numbers that decide how moving feels. Exits 1 if any check fails.
// Run after changing anything in shared/constants/game.js or shared/sim/.
//   node tools/move-bench.mjs
import { loadPhysics } from '../shared/sim/physics.js';
import { Sim } from '../shared/sim/sim.js';
import { TICK_RATE, PLAYER } from '../shared/constants/game.js';
import { TEST_YARD } from '../shared/levels/test-yard.js';

const R = await loadPhysics();
const results = [];

function run(spawn, yaw, script, seconds) {
  const sim = new Sim(R, { ...TEST_YARD, spawn });
  sim.addPlayer('p');
  let maxY = -Infinity, topSpeed = 0;
  const modes = new Set();
  for (let t = 0; t < seconds * TICK_RATE; t++) {
    const now = sim.playerState('p');
    const input = { seq: t, forward: 0, right: 0, yaw, pitch: 0, jump: false, sprint: false, crouch: false, light: false, ...script(t / TICK_RATE, now) };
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

// Wall jumps: a bot in the shaft that presses jump whenever it is beside a wall.
const zigzag = (jumpEvery) => {
  let last = -1;
  return (t, p) => {
    const dir = p.wallNX || -1; // away from the last wall, first towards -X
    const near = dir < 0 ? p.x < -13.85 : p.x > -12.35;
    const jump = t < 0.02 || (near && !p.grounded && t - last > jumpEvery);
    if (jump) last = t;
    return { right: dir, jump }; // yaw 0: right is +X
  };
};
s = run([-13.1, 0, 2.5], 0, zigzag(0.15), 3);
check('zigzag wall jumps climb the shaft', s.maxY, 3.6, 7, ' m');
s = run([15.5, 0, -10], Math.PI / 2, (t) => ({ // a wall with nothing opposite
  jump: Math.floor(t * 60) % 6 === 0 }), 1.0);
check('hammering jump on one wall: one wall jump', s.wallJumps, 1, 1);
check('one wall is not a ladder', s.maxY, 1, 2.2, ' m');

// Ledges
s = run([-2, 0, 9], back, (t, p) => ({ forward: p.z < 13 ? 1 : 0, jump: p.z > 11 && p.z < 11.08 }), 2.5);
check('grabs a 1.6 m ledge', s.y, 1.58, 1.66, ' m');
s = run([3, 0, 9], back, (t, p) => ({ forward: p.z < 13 ? 1 : 0, jump: p.z > 11.2 && p.z < 11.28 }), 2.5);
check('grabs a 2.1 m ledge', s.y, 2.08, 2.16, ' m');
s = run([5, 0, 0], 0, (t, p) => ({ forward: 1, jump: Math.floor(t * 60) % 40 === 0 }), 4);
check('cannot climb a 3 m wall', s.maxY, 0.9, 2.6, ' m');

const w = Math.max(...results.map((r) => r.name.length));
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name.padEnd(w)}  ${r.value.padStart(9)}   want ${r.want}`);
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} check(s) failed` : `\nall ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
