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
  let maxY = -Infinity;
  for (let t = 0; t < seconds * TICK_RATE; t++) {
    const now = sim.playerState('p');
    const input = { seq: t, forward: 0, right: 0, yaw, pitch: 0, jump: false, sprint: false, ...script(t / TICK_RATE, now) };
    sim.setInput('p', input);
    sim.step();
    maxY = Math.max(maxY, sim.playerState('p').y);
  }
  return { ...sim.playerState('p'), maxY };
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

const w = Math.max(...results.map((r) => r.name.length));
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name.padEnd(w)}  ${r.value.padStart(9)}   want ${r.want}`);
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} check(s) failed` : `\nall ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
