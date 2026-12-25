// First-person movement for one player, run once per tick: walk, sprint, jump,
// crouch, slide, wall jump and ledge grab.
// The same code will run on the client (prediction) and the server (authority).
import { PLAYER, TICK_DT } from '../constants/game.js';

const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };

export function createPlayerBody(R, world, spawn) {
  const centerY = spawn[1] + PLAYER.halfHeight + PLAYER.radius;
  const body = world.createRigidBody(
    R.RigidBodyDesc.kinematicPositionBased().setTranslation(spawn[0], centerY, spawn[2]),
  );
  const collider = world.createCollider(R.ColliderDesc.capsule(PLAYER.halfHeight, PLAYER.radius), body);
  return {
    body,
    collider,
    halfHeight: PLAYER.halfHeight, // of the capsule right now (smaller when crouched)
    vel: { x: 0, y: 0, z: 0 },
    mode: 'walk',        // walk | slide | climb
    crouched: false,
    grounded: false,
    sinceGrounded: 0,    // seconds since last on the ground (for coyote time)
    sinceJumpPress: 99,  // seconds since jump was pressed (for jump buffering)
    sinceSlide: 99,      // seconds since the last slide (for its boost)
    wallN: null,         // direction away from the last wall jumped off, until landing
    wallJumps: 0,        // how many ever; the camera watches it change
    climb: null,         // the ledge being climbed
    light: true,         // flashlight
    yaw: 0,
    pitch: 0,
    landedSpeed: 0,      // downward speed at the last landing (for camera dip, animation)
    landings: 0,         // how many ever; the camera watches it change
    lastSeq: 0,
  };
}

export function feetY(p) {
  return p.body.translation().y - p.halfHeight - PLAYER.radius;
}

// --- Questions about the level (fixed things only, never other players) ---

function ray(sim, from, dir, length) {
  return sim.world.castRayAndGetNormal(new sim.R.Ray(from, dir), length, true, sim.R.QueryFilterFlags.ONLY_FIXED);
}

// Would a capsule fit with its feet here? Slightly shrunk, so touching is fine.
function fits(sim, x, feet, z, halfHeight) {
  const shape = new sim.R.Capsule(halfHeight, PLAYER.radius - 0.03);
  const at = { x, y: feet + halfHeight + PLAYER.radius + 0.01, z };
  return !sim.world.intersectionWithShape(at, UPRIGHT, shape, sim.R.QueryFilterFlags.ONLY_FIXED);
}

// The nearest wall within reach, as the direction pointing away from it.
function findWall(sim, p) {
  const t = p.body.translation();
  const from = { x: t.x, y: feetY(p) + 0.8, z: t.z };
  const reach = PLAYER.radius + PLAYER.wallReach;
  let best = null;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const dir = { x: Math.cos(a), y: 0, z: Math.sin(a) };
    const hit = ray(sim, from, dir, reach * 1.45);
    if (!hit || Math.abs(hit.normal.y) > 0.3) continue;
    const len = Math.hypot(hit.normal.x, hit.normal.z);
    const n = { x: hit.normal.x / len, z: hit.normal.z / len };
    const dist = -(dir.x * n.x + dir.z * n.z) * hit.timeOfImpact; // straight-line gap, not along the ray
    if (dist <= 0 || dist > reach) continue;
    // The same wall twice in a row doesn't count: you zigzag, you don't climb one wall forever.
    if (p.wallN && n.x * p.wallN.x + n.z * p.wallN.z > 0.7) continue;
    if (!best || dist < best.dist) best = { dist, x: n.x, z: n.z };
  }
  return best;
}

// A ledge ahead that hands can reach and a body fits on.
function findLedge(sim, p, fx, fz) {
  const t = p.body.translation();
  const feet = feetY(p);
  const x = t.x + fx * PLAYER.ledgeDepth, z = t.z + fz * PLAYER.ledgeDepth;
  const startY = feet + PLAYER.ledgeReach + 0.05;
  const hit = ray(sim, { x, y: startY, z }, { x: 0, y: -1, z: 0 }, PLAYER.ledgeReach + 0.05 - PLAYER.ledgeMin);
  if (!hit || hit.timeOfImpact < 0.01 || hit.normal.y < 0.7) return null;
  const top = startY - hit.timeOfImpact;
  // Nothing between you and it, so you can't grab a cupboard through a wall.
  if (ray(sim, { x: t.x, y: top + 0.1, z: t.z }, { x: fx, y: 0, z: fz }, PLAYER.ledgeDepth)) return null;
  const stand = fits(sim, x, top + 0.03, z, PLAYER.halfHeight) && fits(sim, t.x, top + 0.03, t.z, PLAYER.halfHeight);
  if (!stand && !(fits(sim, x, top + 0.03, z, PLAYER.crouchHalfHeight)
    && fits(sim, t.x, top + 0.03, t.z, PLAYER.crouchHalfHeight))) return null;
  return { x, y: top + 0.03, z, crouch: !stand };
}

// --- Changing shape ---

function setCrouched(sim, p, crouched) {
  if (p.crouched === crouched) return;
  const t = p.body.translation();
  const feet = feetY(p);
  p.crouched = crouched;
  p.halfHeight = crouched ? PLAYER.crouchHalfHeight : PLAYER.halfHeight;
  p.collider.setHalfHeight(p.halfHeight);
  p.body.setTranslation({ x: t.x, y: feet + p.halfHeight + PLAYER.radius, z: t.z }, true);
  sim.world.propagateModifiedBodyPositionsToColliders();
}

function canStand(sim, p) {
  if (!p.crouched) return true;
  const t = p.body.translation();
  return fits(sim, t.x, feetY(p), t.z, PLAYER.halfHeight);
}

// --- Climbing a ledge: up, then forward. Nothing else happens meanwhile. ---

function startClimb(sim, p, ledge) {
  if (ledge.crouch) setCrouched(sim, p, true);
  const t = p.body.translation();
  const from = { x: t.x, y: feetY(p), z: t.z };
  p.mode = 'climb';
  p.climb = {
    from, to: ledge, time: 0,
    duration: PLAYER.climbTime + PLAYER.climbTimePerMetre * (ledge.y - from.y),
    speed: Math.min(PLAYER.sprintSpeed, Math.max(PLAYER.walkSpeed, Math.hypot(p.vel.x, p.vel.z))),
  };
  p.vel.x = p.vel.y = p.vel.z = 0;
}

function stepClimb(p) {
  const c = p.climb;
  c.time += TICK_DT;
  const k = Math.min(1, c.time / c.duration);
  const up = Math.min(1, k / 0.6), along = Math.max(0, (k - 0.6) / 0.4);
  p.body.setNextKinematicTranslation({
    x: c.from.x + (c.to.x - c.from.x) * along,
    y: c.from.y + (c.to.y - c.from.y) * up + p.halfHeight + PLAYER.radius,
    z: c.from.z + (c.to.z - c.from.z) * along,
  });
  if (k < 1) return;
  // Come off the top still moving, so climbing doesn't kill a run.
  const dx = c.to.x - c.from.x, dz = c.to.z - c.from.z, len = Math.hypot(dx, dz) || 1;
  p.vel.x = (dx / len) * c.speed;
  p.vel.z = (dz / len) * c.speed;
  p.mode = 'walk';
  p.climb = null;
  p.wallN = null;
  p.sinceGrounded = 0; // you may jump straight off the top
}

// --- Horizontal speed ---

// Move the horizontal velocity towards a target by at most `most`.
function steerTo(vel, x, z, most) {
  const dx = x - vel.x, dz = z - vel.z, d = Math.hypot(dx, dz);
  const k = d <= most ? 1 : most / d;
  vel.x += dx * k;
  vel.z += dz * k;
}

function stepSlide(sim, p, wishX, wishZ) {
  const dt = TICK_DT;
  const t = p.body.translation();
  const ground = ray(sim, { x: t.x, y: feetY(p) + 0.3, z: t.z }, { x: 0, y: -1, z: 0 }, 0.8);
  if (ground && ground.normal.y > 0.5) { // downhill speeds you up, uphill slows you
    p.vel.x += PLAYER.gravity * ground.normal.x * ground.normal.y * dt;
    p.vel.z += PLAYER.gravity * ground.normal.z * ground.normal.y * dt;
  }
  const speed = Math.hypot(p.vel.x, p.vel.z);
  if (speed < 1e-3) return;
  const dx = p.vel.x / speed, dz = p.vel.z / speed;
  // Steering bends the slide but never pushes it along.
  const forward = wishX * dx + wishZ * dz;
  const nx = p.vel.x + (wishX - forward * dx) * PLAYER.slideSteer * dt;
  const nz = p.vel.z + (wishZ - forward * dz) * PLAYER.slideSteer * dt;
  const after = Math.min(PLAYER.maxSpeed, Math.max(0, speed - PLAYER.slideFriction * dt));
  const len = Math.hypot(nx, nz) || 1;
  p.vel.x = (nx / len) * after;
  p.vel.z = (nz / len) * after;
}

export function stepPlayer(sim, p, input) {
  const { controller } = sim;
  const dt = TICK_DT;
  p.yaw = input.yaw;
  p.pitch = input.pitch;
  p.lastSeq = input.seq;
  if (input.light) p.light = !p.light;
  p.sinceJumpPress = input.jump ? 0 : p.sinceJumpPress + dt;
  p.sinceSlide = p.mode === 'slide' ? 0 : p.sinceSlide + dt;

  if (p.mode === 'climb') { stepClimb(p); return; }

  // Wanted horizontal direction from input, turned by where the player looks.
  // Yaw 0 looks down -Z (Three.js convention).
  const sin = Math.sin(p.yaw), cos = Math.cos(p.yaw);
  const wishX = -sin * input.forward + cos * input.right;
  const wishZ = -cos * input.forward - sin * input.right;
  const hasInput = input.forward !== 0 || input.right !== 0;
  let hSpeed = Math.hypot(p.vel.x, p.vel.z);

  // Crouch, slide, stand back up (only if there is room).
  if (input.crouch) {
    setCrouched(sim, p, true);
    if (p.mode === 'walk' && p.grounded && hSpeed >= PLAYER.slideMinStart) {
      p.mode = 'slide';
      if (p.sinceSlide > PLAYER.slideBoostWait) {
        const k = Math.max(hSpeed, Math.min(PLAYER.maxSpeed, hSpeed + PLAYER.slideBoost)) / hSpeed;
        p.vel.x *= k;
        p.vel.z *= k;
        hSpeed *= k;
      }
    }
  } else if (p.crouched && canStand(sim, p)) {
    setCrouched(sim, p, false);
    p.mode = 'walk';
  }
  // Let go under a table: the slide carries on until it runs out.
  if (p.mode === 'slide' && (hSpeed < PLAYER.slideEnd || p.sinceGrounded > PLAYER.coyoteTime)) p.mode = 'walk';

  if (p.mode === 'slide') {
    stepSlide(sim, p, wishX, wishZ);
  } else if (p.grounded) {
    let speed = PLAYER.walkSpeed;
    if (p.crouched) speed = PLAYER.crouchSpeed;
    else if (input.sprint && input.forward > 0) {
      // Extra speed from a slide or wall jump wears off instead of vanishing.
      speed = Math.max(PLAYER.sprintSpeed, hSpeed - PLAYER.overspeedLoss * dt);
    }
    steerTo(p.vel, wishX * speed, wishZ * speed, (hasInput ? PLAYER.groundAccel : PLAYER.groundFriction) * dt);
  } else if (hasInput) {
    // In the air you can steer but you keep the speed you left the ground with.
    const speed = Math.max(input.sprint && input.forward > 0 ? PLAYER.sprintSpeed : PLAYER.walkSpeed, hSpeed);
    steerTo(p.vel, wishX * speed, wishZ * speed, PLAYER.airAccel * dt);
  }

  // Jumping, with a little forgiveness either side of the ledge.
  let jumped = false;
  if (p.sinceJumpPress <= PLAYER.jumpBuffer) {
    if (p.sinceGrounded <= PLAYER.coyoteTime) {
      if (canStand(sim, p)) { // no jumping while squeezed under something
        setCrouched(sim, p, false);
        p.mode = 'walk';
        p.vel.y = PLAYER.jumpSpeed;
        jumped = true;
      }
    } else if (!p.grounded) {
      const t = p.body.translation();
      const nearFloor = ray(sim, { x: t.x, y: feetY(p) + 0.1, z: t.z }, { x: 0, y: -1, z: 0 }, PLAYER.wallJumpMinAir + 0.1);
      const wall = nearFloor && p.vel.y <= 0 ? null : findWall(sim, p);
      if (wall) {
        const into = Math.min(0, p.vel.x * wall.x + p.vel.z * wall.z);
        p.vel.x += wall.x * (PLAYER.wallJumpAway - into);
        p.vel.z += wall.z * (PLAYER.wallJumpAway - into);
        const s = Math.hypot(p.vel.x, p.vel.z);
        if (s > PLAYER.maxSpeed) { p.vel.x *= PLAYER.maxSpeed / s; p.vel.z *= PLAYER.maxSpeed / s; }
        p.vel.y = PLAYER.wallJumpUp;
        p.wallN = { x: wall.x, z: wall.z };
        p.wallJumps++;
        jumped = true;
      }
    }
    if (jumped) {
      p.sinceJumpPress = 99;
      p.sinceGrounded = 99;
    }
  }

  // Ledge grab: hold forward into it. Waits until the jump is nearly spent, so
  // you never get yanked onto something you were about to clear.
  if (!p.grounded && !jumped && input.forward > 0 && !input.crouch && p.vel.y < 2) {
    const ledge = findLedge(sim, p, -sin, -cos);
    if (ledge) { startClimb(sim, p, ledge); return; }
  }

  p.vel.y = Math.max(p.vel.y - PLAYER.gravity * dt, -PLAYER.maxFall);

  const desired = { x: p.vel.x * dt, y: p.vel.y * dt, z: p.vel.z * dt };
  controller.computeColliderMovement(p.collider, desired);
  const moved = controller.computedMovement();
  const wasGrounded = p.grounded;
  p.grounded = !jumped && controller.computedGrounded();

  if (p.grounded) {
    if (!wasGrounded) { p.landedSpeed = -p.vel.y; p.landings++; }
    p.vel.y = 0;
    p.sinceGrounded = 0;
    p.wallN = null;
  } else {
    p.sinceGrounded += dt;
  }

  // Take away only the part of the velocity that pushes into what we hit, so
  // walls make you slide along them and ceilings stop a jump. Floors (normals
  // pointing up) never slow you down. Skipped when the move went through
  // anyway (walking up a step reports the step's side as a hit).
  const wantH = Math.hypot(desired.x, desired.z);
  const gotH = Math.hypot(moved.x, moved.z);
  const blocked = (wantH > 1e-5 && gotH < wantH * 0.9) || (desired.y > 0 && moved.y < desired.y * 0.9);
  // A touch lower than this is a step to walk up, not a wall. When crouched the
  // body is a ball that touches walls at its middle, so the line sits lower.
  const stepLine = feetY(p) + Math.min(PLAYER.stepHeight + 0.05, p.halfHeight + PLAYER.radius - 0.04);
  for (let i = 0, n = blocked ? controller.numComputedCollisions() : 0; i < n; i++) {
    const hit = controller.computedCollision(i);
    if (!hit) continue;
    const nx = hit.normal1.x, ny = hit.normal1.y, nz = hit.normal1.z;
    if (hit.witness1.y < stepLine && p.grounded) continue;
    if (ny < -0.5 && p.vel.y > 0) p.vel.y = 0; // ceiling
    if (ny < 0.7) {
      const hl = Math.hypot(nx, nz);
      if (hl > 1e-4) {
        const hx = nx / hl, hz = nz / hl;
        const into = p.vel.x * hx + p.vel.z * hz;
        if (into < 0) { p.vel.x -= into * hx; p.vel.z -= into * hz; }
      }
    }
  }

  const t = p.body.translation();
  p.body.setNextKinematicTranslation({ x: t.x + moved.x, y: t.y + moved.y, z: t.z + moved.z });
}
