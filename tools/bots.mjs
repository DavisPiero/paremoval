// Bots that play like a person pressing keys. Used by the benches.
import { PLAYER } from '../shared/constants/game.js';
import { fits } from '../shared/sim/player-move.js';

const idle = { forward: 0, right: 0, pitch: 0, jump: false, sprint: false, crouch: false, light: false };

// Climbs from the floor up a list of tops [[x, y, z], ...]: face the next one, run,
// jump, then press jump a second time in the air. Returns { ok, step, of, seconds }.
export function climbRoute(sim, steps, { secondPress = 0.25, sprint = false } = {}) {
  const [x0, , z0] = steps[0], room = sim.level.rooms?.find((r) => x0 > r.x && x0 < r.x + r.w && z0 > r.z && z0 < r.z + r.d);
  const mid = room ? [room.x + room.w / 2, room.z + room.d / 2] : [x0, z0 + 3];
  const a0 = Math.atan2(mid[1] - z0, mid[0] - x0);
  const spots = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6].flatMap((t) => [1.5, 1.2].map((r) => [x0 + Math.cos(a0 + t) * r, 0.02, z0 + Math.sin(a0 + t) * r]));
  const p = sim.addPlayer('climber', spots.find(([x, y, z]) => fits(sim, x, y, z, PLAYER.halfHeight)) || spots[0]);
  let seq = 0, air = 0, tick = 0;
  const go = (input) => { sim.stepOne('climber', { ...idle, yaw: p.yaw, seq: ++seq, ...input }); sim.stepDoors(); tick++; };
  for (let i = 0; i < 20; i++) go({});
  for (let i = 0; i < steps.length; i++) {
    const [x, y, z] = steps[i], startY = p.pos.y;
    let done = false;
    air = 0;
    for (let t = 0; t < 240 && !done; t++) {
      const dx = x - p.pos.x, dz = z - p.pos.z, d = Math.hypot(dx, dz), yaw = Math.atan2(-dx, -dz);
      const speed = Math.hypot(p.vel.x, p.vel.z), up = Math.abs(p.pos.y - y) < 0.1;
      if (up && p.grounded && d < 0.25 && speed < 1) { done = true; break; }
      if (up || p.mode === 'climb') { go({ yaw, forward: d > 0.25 ? 0.5 : 0 }); continue; } // on top: settle in the middle
      if (p.grounded) {
        // Jump when close, or when the shelf you are on is about to end.
        const ahead = 0.25, gx = p.pos.x + (dx / d) * ahead, gz = p.pos.z + (dz / d) * ahead;
        const floor = sim.world.castRay(new sim.R.Ray({ x: gx, y: p.pos.y + 0.2, z: gz }, { x: 0, y: -1, z: 0 }), 0.5, true, sim.R.QueryFilterFlags.ONLY_FIXED);
        air = 0;
        go({ yaw, forward: 1, sprint, jump: d < 1.7 || !floor });
      } else {
        air += 1 / 60;
        go({ yaw, forward: 1, sprint, jump: Math.abs(air - secondPress) < 1 / 120 });
      }
      if (p.pos.y < startY - 0.6) break;
    }
    if (!done) { sim.removePlayer('climber'); return { ok: false, step: i, of: steps.length, at: { ...p.pos }, seconds: tick / 60 }; }
  }
  sim.removePlayer('climber');
  return { ok: true, step: steps.length, of: steps.length, seconds: tick / 60 };
}

// Mashes keys at random, the way a panicking player does. `random` is a seeded generator.
export function masher(random) {
  let cmd = { ...idle, yaw: 0 }, left = 0, turn = 0;
  return () => {
    if (--left <= 0) {
      left = 5 + Math.floor(random() * 50);
      turn = (random() - 0.5) * 0.14;
      cmd = { ...cmd, forward: random() < 0.8 ? 1 : -1, right: Math.floor(random() * 3) - 1, sprint: random() < 0.75, crouch: random() < 0.35 };
    }
    cmd = { ...cmd, yaw: cmd.yaw + turn, jump: random() < 0.06 };
    return cmd;
  };
}
