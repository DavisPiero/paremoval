// Bots that play like a person pressing keys. Used by the benches.
import { PLAYER } from '../shared/constants/game.js';
import { cartFits } from '../shared/sim/cart.js';
import { fits } from '../shared/sim/player-move.js';

const idle = { forward: 0, right: 0, pitch: 0, jump: false, sprint: false, crouch: false };

// Climbs from the floor up a list of tops [[x, y, z], ...]: face the next one, run,
// jump, then press jump a second time in the air. Returns { ok, step, of, seconds }.
export function climbRoute(sim, steps, { secondPress = 0.25, sprint = false } = {}) {
  const [x0, , z0] = steps[0], room = sim.level.rooms?.find((r) => x0 > r.x && x0 < r.x + r.w && z0 > r.z && z0 < r.z + r.d);
  const mid = room ? [room.x + room.w / 2, room.z + room.d / 2] : [x0, z0 + 3];
  const a0 = Math.atan2(mid[1] - z0, mid[0] - x0);
  const spots = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6].flatMap((t) => [1.5, 1.2].map((r) => [x0 + Math.cos(a0 + t) * r, 0.02, z0 + Math.sin(a0 + t) * r]));
  const p = sim.addPlayer('climber', spots.find(([x, y, z]) => fits(sim, x, y, z, PLAYER.halfHeight) && fits(sim, x, y + 1.3, z, PLAYER.halfHeight)) || spots.find(([x, y, z]) => fits(sim, x, y, z, PLAYER.halfHeight)) || spots[0]);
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

// Pushes the cart home the way a person would: from the farthest rooms, following a route wide
// enough for it, backing off when it catches. Returns { ok, seconds, room }.
export function pushHome(job, p, tick, rooms = 3) {
  const { sim } = job, { level } = sim, { lift } = level, G = 0.15;
  const x0 = Math.min(...level.rooms.map((r) => r.x)), z0 = Math.min(...level.rooms.map((r) => r.z)), w = Math.ceil((Math.max(...level.rooms.map((r) => r.x + r.w)) - x0) / G) + 1, d = Math.ceil((lift.z1 - z0) / G) + 1;
  // How much room there is round every spot, then the shortest way that prefers room.
  const gap = new Float32Array(w * d).fill(9), at = (x, z) => Math.round((z - z0) / G) * w + Math.round((x - x0) / G);
  for (const b of level.boxes) {
    if (b.pos[1] + b.size[1] / 2 < 0.36 || b.pos[1] - b.size[1] / 2 > 1.5) continue;
    for (let j = Math.max(0, Math.floor((b.pos[2] - b.size[2] / 2 - 1 - z0) / G)); j <= Math.min(d - 1, Math.ceil((b.pos[2] + b.size[2] / 2 + 1 - z0) / G)); j++) for (let i = Math.max(0, Math.floor((b.pos[0] - b.size[0] / 2 - 1 - x0) / G)); i <= Math.min(w - 1, Math.ceil((b.pos[0] + b.size[0] / 2 + 1 - x0) / G)); i++) {
      const dx = Math.max(0, Math.abs(x0 + i * G - b.pos[0]) - b.size[0] / 2), dz = Math.max(0, Math.abs(z0 + j * G - b.pos[2]) - b.size[2] / 2), c = j * w + i;
      gap[c] = Math.min(gap[c], Math.hypot(dx, dz));
    }
  }
  const goal = at((lift.x0 + lift.x1) / 2, lift.z0 + 1.1);
  const plan = (shut) => { // shut: spots an open door stands on
  const cost = new Float32Array(w * d).fill(1e9), buckets = [[goal]];
  cost[goal] = 0;
  for (let k = 0; k < buckets.length; k++) for (const c of buckets[k] || []) {
    if (Math.floor(cost[c]) !== k) continue;
    for (const n of [c - 1, c + 1, c - w, c + w]) {
      if (n < 0 || n >= gap.length || gap[n] < 0.42 || shut?.has(n)) continue;
      const next = cost[c] + 1 + Math.max(0, 0.85 - gap[n]) * 9;
      if (next < cost[n] - 1e-3) { cost[n] = next; (buckets[Math.floor(next)] ||= []).push(n); }
    }
  }
  return cost;
  };
  const doorsNow = () => { // spots within a cart's half width of a door that stands open at its stop
    const out = new Set();
    for (const l of sim.leaves) if (Math.abs(l.angle) > 1.2) for (let k = 0.2; k <= l.len; k += 0.1) {
      const c = Math.cos(l.angle), q = Math.sin(l.angle), x = l.hx + (l.ux * c + l.uz * q) * k, z = l.hz + (-l.ux * q + l.uz * c) * k;
      for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (Math.hypot(i, j) * G < 0.45) out.add(at(x, z) + j * w + i);
    }
    return out;
  };
  let cost = plan();
  const far = level.rooms.slice(1, -1).filter((r) => r.type !== 'shaft').map((r) => { let best = -1; for (let z = r.z + 0.6; z < r.z + r.d - 0.5; z += 0.3) for (let x = r.x + 0.6; x < r.x + r.w - 0.5; x += 0.3) { const c = at(x, z); if (cost[c] < 1e8 && (best < 0 || gap[c] > gap[best])) best = c; } return { r, best }; }).filter((o) => o.best >= 0).sort((a, b) => cost[b.best] - cost[a.best]).slice(0, rooms);
  let worst = 0;
  for (const { r, best } of far) {
    const x = x0 + (best % w) * G, z = z0 + Math.floor(best / w) * G;
    p.push = null; job.view.cart.by = 0;
    let set = null;
    for (let a = 0; a < 16 && !set; a++) { const yaw = (a / 16) * 6.283; if (cartFits(sim, x, z, yaw) && fits(sim, x + Math.sin(yaw) * 0.98, 0.02, z + Math.cos(yaw) * 0.98, PLAYER.halfHeight)) set = yaw; }
    if (set === null) continue;
    p.pos = { x: x + Math.sin(set) * 0.98, y: 0.02, z: z + Math.cos(set) * 0.98 }; p.push = { x, z, yaw: set, load: 12, spin: 0 };
    cost = plan();
    let t = 0, wasX = 0, wasZ = 0, back = 0, side = 1;
    const inside = () => p.push.x > lift.x0 && p.push.x < lift.x1 && p.push.z > lift.z0 + 0.4;
    for (; t < 60 * 90 && !inside(); t++) {
      let c = at(p.push.x, p.push.z);
      if (cost[c] > 1e8) for (let q = 1; q < 7 && cost[c] > 1e8; q++) for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { const n = at(p.push.x, p.push.z) + j * w + i; if (cost[n] < cost[c]) c = n; }
      for (let k = 0; k < 7; k++) for (const n of [c - 1, c + 1, c - w, c + w]) if (cost[n] < cost[c]) c = n;
      const yaw = Math.atan2(-(x0 + (c % w) * G - p.pos.x), -(z0 + Math.floor(c / w) * G - p.pos.z));
      if (t % 50 === 0) { if (t && Math.hypot(p.pos.x - wasX, p.pos.z - wasZ) < 0.25) { back = 45; side = -side; const round = plan(doorsNow()); cost = round[at(p.push.x, p.push.z)] < 1e8 ? round : plan(); } wasX = p.pos.x; wasZ = p.pos.z; }
      let turn = (yaw - p.push.yaw) % 6.2832; if (turn > Math.PI) turn -= 6.2832; if (turn < -Math.PI) turn += 6.2832;
      tick(job, back-- > 0 ? { yaw, forward: -1, right: side * 0.6 } : { yaw, forward: Math.abs(turn) > 0.6 ? 0 : 1 });
    }
    if (!inside()) return { ok: false, room: `${r.id} ${r.theme}, at ${p.push.x.toFixed(1)}, ${p.push.z.toFixed(1)}`, seconds: t / 60 };
    worst = Math.max(worst, t / 60);
  }
  return { ok: true, seconds: worst };
}
