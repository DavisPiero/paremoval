// First-person movement for one player, run once per tick.
// The same code will run on the client (prediction) and the server (authority).
import { PLAYER, TICK_DT } from '../constants/game.js';

export function createPlayerBody(R, world, spawn) {
  const centerY = spawn[1] + PLAYER.halfHeight + PLAYER.radius;
  const body = world.createRigidBody(
    R.RigidBodyDesc.kinematicPositionBased().setTranslation(spawn[0], centerY, spawn[2]),
  );
  const collider = world.createCollider(R.ColliderDesc.capsule(PLAYER.halfHeight, PLAYER.radius), body);
  return {
    body,
    collider,
    vel: { x: 0, y: 0, z: 0 },
    grounded: false,
    sinceGrounded: 0,   // seconds since last on the ground (for coyote time)
    sinceJumpPress: 99, // seconds since jump was pressed (for jump buffering)
    yaw: 0,
    pitch: 0,
    landedSpeed: 0,     // downward speed at the last landing (for camera dip, animation)
    lastSeq: 0,
  };
}

function approach(current, target, maxDelta) {
  if (current < target) return Math.min(current + maxDelta, target);
  return Math.max(current - maxDelta, target);
}

export function stepPlayer(controller, p, input) {
  const dt = TICK_DT;
  p.yaw = input.yaw;
  p.pitch = input.pitch;
  p.lastSeq = input.seq;

  // Wanted horizontal velocity from input, turned by where the player looks.
  // Yaw 0 looks down -Z (Three.js convention).
  const sin = Math.sin(p.yaw), cos = Math.cos(p.yaw);
  const wishX = -sin * input.forward + cos * input.right;
  const wishZ = -cos * input.forward - sin * input.right;
  const speed = input.sprint && input.forward > 0 ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  const tx = wishX * speed, tz = wishZ * speed;
  const hasInput = input.forward !== 0 || input.right !== 0;

  if (p.grounded) {
    const a = (hasInput ? PLAYER.groundAccel : PLAYER.groundFriction) * dt;
    p.vel.x = approach(p.vel.x, tx, a);
    p.vel.z = approach(p.vel.z, tz, a);
  } else if (hasInput) {
    const a = PLAYER.airAccel * dt;
    p.vel.x = approach(p.vel.x, tx, a);
    p.vel.z = approach(p.vel.z, tz, a);
  }

  // Jumping, with a little forgiveness either side of the ledge.
  p.sinceJumpPress = input.jump ? 0 : p.sinceJumpPress + dt;
  const canJump = p.sinceGrounded <= PLAYER.coyoteTime;
  let jumped = false;
  if (canJump && p.sinceJumpPress <= PLAYER.jumpBuffer) {
    p.vel.y = PLAYER.jumpSpeed;
    p.sinceJumpPress = 99;
    p.sinceGrounded = 99;
    jumped = true;
  }

  p.vel.y = Math.max(p.vel.y - PLAYER.gravity * dt, -PLAYER.maxFall);

  const desired = { x: p.vel.x * dt, y: p.vel.y * dt, z: p.vel.z * dt };
  controller.computeColliderMovement(p.collider, desired);
  const moved = controller.computedMovement();
  const wasGrounded = p.grounded;
  p.grounded = !jumped && controller.computedGrounded();

  if (p.grounded) {
    if (!wasGrounded) p.landedSpeed = -p.vel.y;
    p.vel.y = 0;
    p.sinceGrounded = 0;
  } else {
    p.sinceGrounded += dt;
  }

  // Take away only the part of the velocity that pushes into what we hit, so
  // walls make you slide along them and ceilings stop a jump. Floors (normals
  // pointing up) never slow you down. Skipped when the move went through
  // anyway (walking up a step reports the step's side as a hit).
  const wantH = Math.hypot(desired.x, desired.z);
  const gotH = Math.hypot(moved.x, moved.z);
  const blocked = wantH > 1e-5 && gotH < wantH * 0.9;
  const feetY = p.body.translation().y - PLAYER.halfHeight - PLAYER.radius;
  for (let i = 0, n = blocked ? controller.numComputedCollisions() : 0; i < n; i++) {
    const hit = controller.computedCollision(i);
    if (!hit) continue;
    // A touch lower than step height is a step to walk up, not a wall: keep the speed.
    if (hit.witness1.y < feetY + PLAYER.stepHeight + 0.05 && p.grounded) continue;
    const nx = hit.normal1.x, ny = hit.normal1.y, nz = hit.normal1.z;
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
