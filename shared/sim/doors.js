// Swinging doors. A leaf hangs on a hinge and has one number that matters, its angle,
// so it is cheap to simulate, to send over the network and to predict. Players push it
// the way real bodies do: near the hinge it is heavy, at the far edge it is light, and
// hitting it at a sprint throws it open.
import { DOOR, PLAYER, TICK_DT } from '../constants/game.js';

// One entry per leaf. (ux, uz) points along the closed leaf, from the hinge.
export function createLeaves(level) {
  const out = [];
  (level.doors || []).forEach((door, id) => (door.leaves || []).forEach((l) => out.push({
    door: id, hx: l.hinge[0], hz: l.hinge[1], ux: l.along[0], uz: l.along[1],
    len: l.length, height: door.height, inertia: (DOOR.density * l.length ** 3) / 3,
    angle: l.angle || 0, vel: 0,
  })));
  return out;
}

// Which way the leaf points now. Same turning direction as Three.js rotation.y.
function heading(l) {
  const c = Math.cos(l.angle), s = Math.sin(l.angle);
  return [l.ux * c + l.uz * s, -l.ux * s + l.uz * c];
}

export function stepLeaves(leaves) {
  const dt = TICK_DT;
  for (const l of leaves) {
    if (l.vel === 0) continue;
    l.vel = Math.max(-DOOR.maxSpin, Math.min(DOOR.maxSpin, l.vel));
    l.angle += l.vel * dt;
    if (Math.abs(l.angle) > DOOR.maxAngle) {
      l.angle = Math.sign(l.angle) * DOOR.maxAngle;
      if (l.vel * l.angle > 0) l.vel *= -DOOR.bounce;
    }
    l.vel *= 1 - DOOR.drag * dt;
    const slower = Math.abs(l.vel) - DOOR.friction * dt;
    l.vel = slower <= 0 ? 0 : Math.sign(l.vel) * slower;
    if (Math.abs(l.angle) < 0.04 && Math.abs(l.vel) < 0.5) { l.angle = 0; l.vel = 0; } // the latch catches
  }
}

// Player against every leaf in reach, after the player has moved. fromX, fromZ is where
// they were before the move, which tells us which side of the door they are on.
// movePlayer(dx, dz, leaf) shifts the player as far as the walls allow.
export function pushLeaves(leaves, p, fromX, fromZ, movePlayer) {
  const reach = PLAYER.radius + DOOR.thickness / 2;
  for (const l of leaves) {
    const rx = p.pos.x - l.hx, rz = p.pos.z - l.hz, far = l.len + reach;
    if (rx * rx + rz * rz > far * far || p.pos.y > l.height) continue;
    const [dx, dz] = heading(l);
    const along = rx * dx + rz * dz, off = rx * dz - rz * dx; // off: distance to one side
    let s, nx, nz, deep;
    if (along > 0 && along < l.len) {
      const before = (fromX - l.hx) * dz - (fromZ - l.hz) * dx;
      const side = Math.sign(Math.abs(before) > 0.02 ? before : off) || 1;
      s = along; nx = dz * side; nz = -dx * side; deep = reach - off * side;
    } else { // round the tip or the hinge
      s = along <= 0 ? 0 : l.len;
      const cx = rx - dx * s, cz = rz - dz * s, d = Math.hypot(cx, cz);
      if (d < 1e-4) continue;
      nx = cx / d; nz = cz / d; deep = reach - d;
    }
    if (deep <= 0) continue;

    // How far this point of the door moves along n for each radian it turns.
    const lever = s * (dz * nx - dx * nz);
    const yields = Math.abs(lever) > 0.05 && !(Math.abs(l.angle) >= DOOR.maxAngle - 1e-6 && l.angle * lever < 0);
    const closing = p.vel.x * nx + p.vel.z * nz - l.vel * lever;
    if (closing < 0) {
      const hit = -closing / (1 / DOOR.playerMass + (yields ? (lever * lever) / l.inertia : 0));
      p.vel.x += (nx * hit) / DOOR.playerMass;
      p.vel.z += (nz * hit) / DOOR.playerMass;
      if (yields) l.vel -= (hit * lever) / l.inertia;
    }
    if (yields) {
      const want = l.angle - deep / lever * Math.min(1, Math.abs(lever) / 0.25);
      const got = Math.max(-DOOR.maxAngle, Math.min(DOOR.maxAngle, want));
      deep -= Math.abs((got - l.angle) * lever);
      l.angle = got;
      if (l.vel === 0) l.vel = -Math.sign(lever) * 1e-3; // awake
    }
    if (deep > 1e-4) movePlayer(nx * deep, nz * deep, l);
  }
}

// Metres along a ray to the nearest leaf, or max.
export function rayLeaves(leaves, from, dir, max) {
  let best = max;
  for (const l of leaves) {
    const rx = l.hx - from.x, rz = l.hz - from.z;
    if (rx * rx + rz * rz > (max + l.len) ** 2) continue;
    const [dx, dz] = heading(l), cross = dir.x * dz - dir.z * dx;
    if (Math.abs(cross) < 1e-6) continue;
    const t = (rx * dz - rz * dx) / cross, s = (rx * dir.z - rz * dir.x) / cross;
    const y = from.y + dir.y * t;
    if (t > 0 && t < best && s >= 0 && s <= l.len && y > 0 && y < l.height) best = t;
  }
  return best;
}
