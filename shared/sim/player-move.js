// First-person movement for one player, run once per tick: walk, sprint, jump,
// crouch, slide, mantle and wall hop.
// The same code runs on the client (prediction) and the server (authority), so a player
// is plain data: no physics objects inside, and copying one copies everything.
import { PLAYER, THROW, TICK_DT } from '../constants/game.js';
import { AIM, FOAM, canAim } from '../constants/weapons.js';
import { shoveOff, stepPush } from './cart.js';
import { SLED } from '../constants/places.js';
import { pushLeaves } from './doors.js';
import { stepEmote } from './emote.js';
import { foamAt } from './foam.js';
import { clampLook } from './hideout.js';
import { stepRide } from './rides.js';

const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };
const NEVER = 99;

export function createPlayer(spawn, yaw = 0) {
  return {
    pos: { x: spawn[0], y: spawn[1], z: spawn[2] }, // feet
    vel: { x: 0, y: 0, z: 0 },
    mode: 'walk',          // walk | slide | climb
    crouched: false,
    grounded: false,
    sinceGrounded: 0,      // seconds since last on the ground (for coyote time)
    sinceJumpPress: NEVER, // seconds since jump was pressed (so early presses still count)
    sinceSlide: NEVER,     // seconds since the last slide (for its boost)
    run: 0,                // recent top speed, so hitting the wall under a ledge doesn't cost the run
    slideTime: 0,          // seconds into this slide
    sinceLanded: NEVER,
    climb: null,           // the ledge being climbed
    pace: 1,               // speed multiplier: what you carry, what boots you bought
    push: null,            // the cart, while you push it (cart.js)
    shove: null,           // the cart, in the step you let it go with Q (cart.js)
    laden: false,          // something hangs in your beam (job.js)
    aimed: false,          // weapon at your eye
    wind: 0,               // seconds Q has been held
    toss: 0,               // Q let go this step: how long it had been held
    hops: 0,               // wall hops ever; the camera, the sound and friends watch it change
    hopped: 0,             // how many since you last stood on something
    sinceHop: NEVER,
    wall: null,            // [x, z] away from the last wall you hopped off, until you land
    footing: spawn[1],     // height you last stood at
    snow: 0,               // snowballs in your pocket (places.js)
    charge: 0,             // s until the taser has filled up again
    carries: 0,            // the friend in your beam
    carriedBy: 0,          // whose beam you are in
    tow: null,             // the friend in your beam, as a hanging body (carry.js)
    hide: -1,              // which locker you are in
    out: 0,                // seconds left on the floor
    health: 100, battery: 100, zapping: false,
    arm: null,             // what is in your hands (constants/weapons.js); the rest of this is weapons.js
    wait: 0, spin: 0, flat: false, rest: 0, noise: 0, // s until it fires again; minigun, 0 to 1; button must come up first; s until mask or drill work again; m it was heard from
    dragging: 1,           // share of your speed the minigun leaves you
    masked: 0,             // s the mask stays on
    dig: null,             // under the floor with the drill: { x, z, tx, tz, time, long }
    ride: null,            // on the wheel or the ferry (rides.js)
    sled: 0,               // which sled you carry, plus one
    emote: 0, emoteTime: 0, // dancing, waving (emote.js), and for how long
    hitTick: -NEVER * 60,  // when something last hurt you, for the face on your helmet
    yaw, pitch: 0,
    landedSpeed: 0,        // downward speed at the last landing (for camera dip, animation)
    landings: 0,           // how many ever; the camera watches it change
    lastSeq: 0,
  };
}

const halfOf = (p) => (p.crouched ? PLAYER.crouchHalfHeight : PLAYER.halfHeight);

// --- Questions about the level (fixed things only) ---

function ray(sim, from, dir, length) {
  return sim.world.castRayAndGetNormal(new sim.R.Ray(from, dir), length, true, sim.R.QueryFilterFlags.ONLY_FIXED);
}

// Would a capsule fit with its feet here? Slightly shrunk, so touching is fine.
export function fits(sim, x, feet, z, halfHeight) {
  const shape = halfHeight === PLAYER.halfHeight ? sim.standShape : sim.crouchShape;
  const at = { x, y: feet + halfHeight + PLAYER.radius + 0.01, z };
  return !sim.world.intersectionWithShape(at, UPRIGHT, shape, sim.R.QueryFilterFlags.ONLY_FIXED);
}

// A top in this direction that hands can reach and a body fits on. Tries a few depths,
// so both a thin shelf and a ledge half a step away work. Standing beats crouching.
function ledgeTowards(sim, p, fx, fz) {
  const { x: px, y: feet, z: pz } = p.pos;
  let low = null;
  for (const depth of PLAYER.ledgeDepths) {
    const x = px + fx * depth, z = pz + fz * depth, startY = feet + PLAYER.ledgeReach + 0.05;
    const hit = ray(sim, { x, y: startY, z }, { x: 0, y: -1, z: 0 }, PLAYER.ledgeReach + 0.05 - PLAYER.ledgeMin);
    if (!hit || hit.timeOfImpact < 0.01 || hit.normal.y < 0.7) continue;
    const top = startY - hit.timeOfImpact, y = top + 0.03;
    // Nothing between you and it, so you can't grab a cupboard through a wall.
    if (ray(sim, { x: px, y: top + 0.1, z: pz }, { x: fx, y: 0, z: fz }, depth)) continue;
    for (const crouch of low ? [false] : [false, true]) {
      const half = crouch ? PLAYER.crouchHalfHeight : PLAYER.halfHeight;
      // Room on top, and room to rise straight up to it.
      if (!fits(sim, x, y, z, half) || !fits(sim, px, y, pz, half)) continue;
      if (ray(sim, { x: px, y: feet + 0.3, z: pz }, { x: 0, y: 1, z: 0 }, y - feet + 2 * half)) continue;
      if (!crouch) return { x, y, z, crouch };
      low = { x, y, z, crouch };
      break;
    }
  }
  return low;
}

// Where you look comes first, then a little to each side, then where you are pushing.
function findLedge(sim, p, wishX, wishZ) {
  for (const turn of [0, 0.4, -0.4, 0.85, -0.85]) {
    const ledge = ledgeTowards(sim, p, -Math.sin(p.yaw + turn), -Math.cos(p.yaw + turn));
    if (ledge) return ledge;
  }
  const len = Math.hypot(wishX, wishZ);
  return len > 0.1 ? ledgeTowards(sim, p, wishX / len, wishZ / len) : null;
}

// As high as your hands get from the floor with one jump. After a wall hop you catch nothing above it.
const HANDS = (PLAYER.jumpSpeed * PLAYER.jumpSpeed) / (2 * PLAYER.gravity) + PLAYER.ledgeReach;

// The nearest wall beside you (or beside where you just were), as the direction away from it. Never the
// one you hopped off last, and not one with a ledge on top you are about to catch.
function findWall(sim, p) {
  const mid = Math.min(0.8, halfOf(p) * 2 + 0.4), reach = PLAYER.radius + PLAYER.hopReach; let best = null;
  if (p.vel.y <= 0 && ray(sim, { x: p.pos.x, y: p.pos.y + 0.1, z: p.pos.z }, { x: 0, y: -1, z: 0 }, PLAYER.hopFloor + 0.1)) return null;
  for (const late of [0, PLAYER.hopLate]) {
    const from = { x: p.pos.x - p.vel.x * late, y: p.pos.y + mid, z: p.pos.z - p.vel.z * late };
    for (let i = 0; i < 8; i++) {
      const dir = { x: Math.cos((i * Math.PI) / 4), y: 0, z: Math.sin((i * Math.PI) / 4) }, hit = ray(sim, from, dir, reach * 1.4);
      if (!hit || Math.abs(hit.normal.y) > 0.25) continue;
      const l = Math.hypot(hit.normal.x, hit.normal.z); if (l < 0.5) continue; // started inside it: no side to push off
      const x = hit.normal.x / l, z = hit.normal.z / l, gap = -(dir.x * x + dir.z * z) * hit.timeOfImpact;
      if (gap <= 0 || gap > reach || (best && gap > best.gap) || (p.wall && x * p.wall[0] + z * p.wall[1] > 0.7)) continue;
      const ahead = Math.sin(p.yaw) * x + Math.cos(p.yaw) * z > 0.5; // you are looking at it
      if (ahead && !ray(sim, { x: from.x, y: p.footing + HANDS + 0.1, z: from.z }, { x: -x, y: 0, z: -z }, reach + 0.3)) continue;
      best = { x, z, gap };
    }
    if (best) return best;
  }
  return null;
}
// Off it: what speed you had, turned. Along the wall if you were going along it, and away from it.
function hop(p, w) {
  const into = p.vel.x * w.x + p.vel.z * w.z, tx = p.vel.x - into * w.x, tz = p.vel.z - into * w.z, t = Math.hypot(tx, tz);
  const all = Math.min(PLAYER.maxSpeed, Math.max(p.run, Math.hypot(p.vel.x, p.vel.z), PLAYER.hopAway)), along = t > 0.8 ? Math.sqrt(Math.max(0, all * all - PLAYER.hopAway * PLAYER.hopAway)) : 0;
  p.vel.x = (t > 0.8 ? (tx / t) * along : 0) + w.x * PLAYER.hopAway; p.vel.z = (t > 0.8 ? (tz / t) * along : 0) + w.z * PLAYER.hopAway;
  p.vel.y = Math.max(p.vel.y, PLAYER.hopUp * PLAYER.hopFades ** p.hopped);
  p.wall = [w.x, w.z]; p.hops++; p.hopped++; p.sinceHop = 0; p.sinceJumpPress = NEVER;
}

// Something low straight ahead, close enough to vault at this speed.
function findVault(sim, p) {
  const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), going = p.vel.x * fx + p.vel.z * fz;
  if (going < PLAYER.walkSpeed * 0.8) return null;
  const wall = ray(sim, { x: p.pos.x, y: p.pos.y + PLAYER.stepHeight + 0.12, z: p.pos.z }, { x: fx, y: 0, z: fz }, PLAYER.vaultReach);
  if (!wall || Math.abs(wall.normal.y) > 0.3) return null;
  for (const past of [0.4, 0.55, 0.28]) {
    const depth = wall.timeOfImpact + past, x = p.pos.x + fx * depth, z = p.pos.z + fz * depth, start = p.pos.y + PLAYER.vaultHeight + 0.02;
    const top = ray(sim, { x, y: start, z }, { x: 0, y: -1, z: 0 }, PLAYER.vaultHeight - PLAYER.stepHeight);
    if (!top || top.timeOfImpact < 0.01 || top.normal.y < 0.7) continue;
    const y = start - top.timeOfImpact + 0.03;
    // Clear air all the way over, body and head.
    if (ray(sim, { x: p.pos.x, y: y + 0.1, z: p.pos.z }, { x: fx, y: 0, z: fz }, depth)) continue;
    if (fits(sim, x, y, z, PLAYER.halfHeight) && fits(sim, p.pos.x, y, p.pos.z, PLAYER.halfHeight)) return { x, y, z, crouch: false };
  }
  return null;
}

const canStand = (sim, p) => !p.crouched || fits(sim, p.pos.x, p.pos.y, p.pos.z, PLAYER.halfHeight);

// --- Mantling: one curve from the speed you arrive with to the speed you leave with. ---
// Nothing else happens meanwhile. The curve never stops: you are pulled up early and carried
// forward late, so the body rounds the edge instead of going up, stopping, and going along.

function startClimb(p, ledge, pushing) {
  if (ledge.crouch) p.crouched = true;
  const from = { ...p.pos };
  const dx = ledge.x - from.x, dz = ledge.z - from.z, along = Math.hypot(dx, dz) || 1, rise = Math.max(0, ledge.y - from.y);
  const vault = rise < PLAYER.vaultHeight;
  const leave = !pushing ? 0.5 : Math.min(PLAYER.maxSpeed, Math.max(PLAYER.walkSpeed * p.pace, p.run * (vault ? 1 : PLAYER.climbKeep)));
  const duration = Math.max(PLAYER.climbTime + PLAYER.climbTimePerMetre * rise, along / Math.max(4, leave));
  p.mode = 'climb';
  p.climb = {
    from, to: { x: ledge.x, y: ledge.y, z: ledge.z }, time: 0, duration, vault, rise,
    // Slopes of the curve at each end, capped so it can never overshoot or go backwards.
    in: Math.min(vault ? 2 : 0.4, Math.max(0, ((p.vel.x * dx + p.vel.z * dz) / along) * duration / along)),
    out: Math.min(3, (leave * duration) / along),
    up: Math.min(3, Math.max(vault ? 1.5 : 2, (Math.max(0, p.vel.y) * duration) / Math.max(0.05, rise))),
    speed: leave,
  };
  p.vel.x = p.vel.y = p.vel.z = 0;
}

function stepClimb(p) {
  const c = p.climb;
  c.time += TICK_DT;
  const k = Math.min(1, c.time / c.duration);
  // Cubic curves from 0 to 1 with a chosen slope at each end. Up finishes first.
  const curve = (t, s0, s1) => ((s0 + s1 - 2) * t + (3 - 2 * s0 - s1)) * t * t + s0 * t;
  const up = curve(Math.min(1, k / 0.8), c.up, 0), along = curve(k, c.in, c.out);
  p.pos.x = c.from.x + (c.to.x - c.from.x) * along;
  p.pos.y = c.from.y + (c.to.y - c.from.y) * up;
  p.pos.z = c.from.z + (c.to.z - c.from.z) * along;
  if (k < 1) return;
  const dx = c.to.x - c.from.x, dz = c.to.z - c.from.z, len = Math.hypot(dx, dz) || 1;
  p.vel.x = (dx / len) * c.speed;
  p.vel.z = (dz / len) * c.speed;
  p.mode = 'walk';
  p.climb = null;
  p.sinceGrounded = 0; // you may jump straight off the top
}

// --- Horizontal speed ---

// Move the horizontal velocity towards a target by at most `most`. Turning bends your
// path without costing speed, as long as you keep heading roughly the same way.
function steerTo(vel, x, z, most) {
  const before = Math.hypot(vel.x, vel.z), want = Math.hypot(x, z);
  const agree = before > 0.5 && want > 0.5 ? (vel.x * x + vel.z * z) / (before * want) : 0;
  const dx = x - vel.x, dz = z - vel.z, d = Math.hypot(dx, dz);
  const k = d <= most ? 1 : most / d;
  vel.x += dx * k;
  vel.z += dz * k;
  const after = Math.hypot(vel.x, vel.z), keep = Math.min(before, want);
  if (agree > 0.2 && after > 0.1 && after < keep) { vel.x *= keep / after; vel.z *= keep / after; }
}

// Your head clips the edge of something on the way up: slip round it and keep rising,
// instead of the jump dying there. Returns true if there was a way round.
function slipRound(sim, p) {
  const half = halfOf(p), { x, y, z } = p.pos;
  for (const far of [0.12, 0.24, 0.36, 0.48]) for (let i = 0; i < 8; i++) {
    const dx = SLIP[i][0], dz = SLIP[i][1];
    if (!fits(sim, x + dx * far, y + 0.3, z + dz * far, half)) continue;
    const got = sim.sweep(p, { x: dx * Math.min(far, 0.12), y: 0, z: dz * Math.min(far, 0.12) });
    p.pos.x += got.x; p.pos.z += got.z;
    // Stop pushing back underneath.
    const into = p.vel.x * dx + p.vel.z * dz;
    if (into < 0) { p.vel.x -= into * dx; p.vel.z -= into * dz; }
    return true;
  }
  return false;
}
const D = Math.SQRT1_2, SLIP = [[1, 0], [-1, 0], [0, 1], [0, -1], [D, D], [D, -D], [-D, D], [-D, -D]];

function startSlide(p, speed) {
  let boost = p.sinceSlide > PLAYER.slideBoostWait ? (p.sled ? SLED.push : PLAYER.slideBoost) : 0;
  // Dropping into a slide turns the fall into speed.
  if (p.sinceLanded < 0.1) boost += Math.min(PLAYER.slideLandMax, Math.max(0, p.landedSpeed - PLAYER.jumpSpeed) * PLAYER.slideLandGain);
  const k = Math.max(speed, Math.min(p.sled ? SLED.most : PLAYER.maxSpeed, speed + boost)) / speed;
  p.mode = 'slide';
  p.slideTime = 0;
  p.vel.x *= k;
  p.vel.z *= k;
}

function stepSlide(sim, p, wishX, wishZ) {
  const dt = TICK_DT;
  const ground = ray(sim, { x: p.pos.x, y: p.pos.y + 0.3, z: p.pos.z }, { x: 0, y: -1, z: 0 }, 0.8);
  if (ground && ground.normal.y > 0.5) { // downhill speeds you up, uphill slows you
    p.vel.x += PLAYER.gravity * ground.normal.x * ground.normal.y * dt;
    p.vel.z += PLAYER.gravity * ground.normal.z * ground.normal.y * dt;
  }
  const speed = Math.hypot(p.vel.x, p.vel.z);
  if (speed < 1e-3) return;
  const dx = p.vel.x / speed, dz = p.vel.z / speed, steer = p.sled ? SLED.steer : PLAYER.slideSteer;
  // Steering bends the slide but never pushes it along.
  const forward = wishX * dx + wishZ * dz;
  const nx = p.vel.x + (wishX - forward * dx) * steer * dt;
  const nz = p.vel.z + (wishZ - forward * dz) * steer * dt;
  const after = Math.min(p.sled ? SLED.most : PLAYER.maxSpeed, Math.max(0, speed - (p.sled ? SLED.friction : PLAYER.slideFriction) * dt));
  const len = Math.hypot(nx, nz) || 1;
  p.vel.x = (nx / len) * after;
  p.vel.z = (nz / len) * after;
}

// Foam in the way: you get through it, slowly, and not on your knees.
const wade = (sim, p) => { const slow = foamAt(sim.foam, p.pos.x, p.pos.y, p.pos.z, PLAYER.radius * 0.6); if (!slow) return; const v = Math.hypot(p.vel.x, p.vel.z), most = slow.low ? FOAM.wadeLow : FOAM.wade; if (v > most) { p.vel.x *= most / v; p.vel.z *= most / v; } p.run = Math.min(p.run, most); if (p.mode === 'slide') p.mode = 'walk'; };

// Under the floor, in a straight line, and up out of it.
function stepDig(p) {
  const d = p.dig, k = Math.min(1, (d.time += TICK_DT) / d.long);
  p.vel.x = p.vel.y = p.vel.z = 0; p.mode = 'walk'; p.climb = null; p.crouched = false; p.grounded = true;
  p.pos.x = d.x + (d.tx - d.x) * k; p.pos.z = d.z + (d.tz - d.z) * k; p.pos.y = 0;
  if (k < 1) return;
  p.dig = null;
  if (d.vent) { p.yaw = Math.atan2(-d.face[0], -d.face[1]); return; } // out on hands and knees
  p.vel.y = 5.2; p.grounded = false; p.sinceGrounded = p.sinceJumpPress = NEVER;
}

export function stepPlayer(sim, p, input) {
  const dt = TICK_DT;
  p.yaw = input.yaw;
  p.pitch = input.pitch;
  p.lastSeq = input.seq;
  if (p.hide >= 0) clampLook(sim.level.lockers[p.hide], p);
  p.sinceJumpPress = input.jump ? 0 : Math.min(NEVER, p.sinceJumpPress + dt);
  p.sinceSlide = p.mode === 'slide' ? 0 : Math.min(NEVER, p.sinceSlide + dt);
  p.sinceLanded = Math.min(NEVER, p.sinceLanded + dt); p.sinceHop = Math.min(NEVER, p.sinceHop + dt);
  if (p.grounded || p.mode === 'climb') { p.wall = null; p.hopped = 0; p.footing = p.pos.y; }

  stepEmote(p, input);
  if (input.throw) { p.wind = Math.min(THROW.full, p.wind + dt); p.toss = 0; } else { p.toss = p.wind; p.wind = 0; }

  p.shove = null;
  p.aimed = !!input.aim && canAim(p.arm) && !p.laden && !p.carries && !p.push && !p.dig && p.hide < 0 && !(p.out > 0) && p.mode !== 'climb';

  // Hanging in a friend's beam: they move you (job.js). You can look and shoot.
  if (p.carriedBy) { p.vel.x = p.vel.y = p.vel.z = 0; p.mode = 'walk'; p.climb = null; p.crouched = false; p.grounded = false; p.sinceGrounded = p.sinceJumpPress = NEVER; return; }
  if (p.dig) { stepDig(p); return; }
  if (p.ride) { stepRide(sim, p, input); return; }
  // In a locker or on the floor you can only look.
  if (p.hide >= 0 || p.out > 0) { p.vel.x = p.vel.y = p.vel.z = 0; p.mode = 'walk'; p.climb = null; p.grounded = true; return; }
  if (p.push) { stepPush(sim, p, input); if (p.toss) shoveOff(p); return; }
  if (p.mode === 'climb') { stepClimb(p); return; }

  // Wanted horizontal direction from input, turned by where the player looks.
  // Yaw 0 looks down -Z (Three.js convention).
  const sin = Math.sin(p.yaw), cos = Math.cos(p.yaw);
  const wishX = -sin * input.forward + cos * input.right;
  const wishZ = -cos * input.forward - sin * input.right;
  const hasInput = input.forward !== 0 || input.right !== 0;
  let hSpeed = Math.hypot(p.vel.x, p.vel.z);
  p.run = Math.max(hSpeed, p.run - PLAYER.runMemory * dt);

  // Crouch, slide, stand back up (only if there is room).
  if (p.mode === 'slide') p.slideTime += dt;
  const tapped = p.mode === 'slide' && p.slideTime < PLAYER.slideMinTime;
  if (input.crouch) {
    p.crouched = true;
    if (p.mode === 'walk' && p.grounded && hSpeed >= (p.sled ? SLED.start : PLAYER.slideMinStart)) {
      startSlide(p, hSpeed);
      hSpeed = Math.hypot(p.vel.x, p.vel.z);
    }
  } else if (p.crouched && !tapped && canStand(sim, p)) {
    p.crouched = false;
    p.mode = 'walk';
  }
  // Let go under a table: the slide carries on until it runs out.
  if (p.mode === 'slide' && (hSpeed < PLAYER.slideEnd || p.sinceGrounded > PLAYER.coyoteTime)) p.mode = 'walk';

  if (p.mode === 'slide') {
    stepSlide(sim, p, wishX, wishZ);
  } else if (p.grounded) {
    let speed = PLAYER.walkSpeed * p.pace * p.dragging;
    if (p.crouched) speed = PLAYER.crouchSpeed * p.pace;
    else if (p.aimed) speed *= AIM.slow;
    else if (input.sprint && input.forward > 0) {
      // Extra speed from a slide wears off instead of vanishing.
      speed = Math.max(PLAYER.sprintSpeed * p.pace * p.dragging, hSpeed - PLAYER.overspeedLoss * dt);
    }
    steerTo(p.vel, wishX * speed, wishZ * speed, (hasInput ? PLAYER.groundAccel : PLAYER.groundFriction) * dt);
  } else if (hasInput) {
    // In the air you can steer but you keep the speed you left the ground with.
    const speed = Math.max((input.sprint && !p.aimed && input.forward > 0 ? PLAYER.sprintSpeed : PLAYER.walkSpeed) * p.pace, hSpeed);
    steerTo(p.vel, wishX * speed, wishZ * speed, PLAYER.airAccel * (p.sinceHop < PLAYER.hopDrift ? 0.2 : 1) * dt);
  }

  // Space: jump from the ground (with a little forgiveness either side), or catch a
  // ledge in the air. A press just too early for either is remembered.
  let jumped = false;
  // Running at something low: Space goes straight over it, with no jump first.
  if (input.jump && p.grounded && input.forward > 0 && hSpeed > PLAYER.walkSpeed * 0.9 && !p.crouched) {
    const low = findVault(sim, p);
    if (low) { p.sinceJumpPress = NEVER; startClimb(p, low, true); return; }
  }
  // Holding Space while pushing forward catches whatever ledge comes within reach.
  const catching = p.sinceJumpPress <= PLAYER.mantleBuffer || (input.hold && input.forward > 0 && p.sinceGrounded > 0.1);
  if (p.sinceJumpPress <= PLAYER.jumpBuffer && p.sinceGrounded <= PLAYER.coyoteTime) {
    if (canStand(sim, p)) { // no jumping while squeezed under something
      // Out of a slide you stay tucked while C is held, so nothing pops: you rise out of the
      // slide, and drop straight back into it on landing.
      if (!(p.mode === 'slide' && input.crouch)) p.crouched = false;
      p.mode = 'walk';
      p.vel.y = PLAYER.jumpSpeed;
      jumped = true;
      p.sinceJumpPress = NEVER;
      p.sinceGrounded = NEVER;
    }
  } else if (!p.grounded && catching) {
    const ledge = findLedge(sim, p, wishX, wishZ);
    if (ledge && (!p.hopped || ledge.y < p.footing + HANDS)) {
      p.sinceJumpPress = NEVER;
      startClimb(p, ledge, hasInput);
      return;
    }
    const wall = p.sinceJumpPress <= PLAYER.jumpBuffer && findWall(sim, p);
    if (wall) hop(p, wall);
  }
  if (sim.foam?.length) wade(sim, p);

  p.vel.y = Math.max(p.vel.y - PLAYER.gravity * dt, -PLAYER.maxFall);

  const { controller } = sim;
  const desired = { x: p.vel.x * dt, y: p.vel.y * dt, z: p.vel.z * dt };
  const moved = sim.sweep(p, desired);
  const wasGrounded = p.grounded;
  p.grounded = !jumped && controller.computedGrounded();

  if (p.grounded) {
    if (!wasGrounded) { p.landedSpeed = -p.vel.y; p.landings++; p.sinceLanded = 0; }
    p.vel.y = 0;
    p.sinceGrounded = 0;
  } else {
    p.sinceGrounded = Math.min(NEVER, p.sinceGrounded + dt);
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
  let bumped = false;
  const stepLine = p.pos.y + Math.min(PLAYER.stepHeight + 0.05, halfOf(p) + PLAYER.radius - 0.04);
  for (let i = 0, n = blocked ? controller.numComputedCollisions() : 0; i < n; i++) {
    const hit = controller.computedCollision(i);
    if (!hit) continue;
    const nx = hit.normal1.x, ny = hit.normal1.y, nz = hit.normal1.z;
    if (hit.witness1.y < stepLine && p.grounded) continue;
    if (ny < -0.1 && p.vel.y > 0) bumped = true; // ceiling, or the edge of one
    if (ny < 0.7) {
      const hl = Math.hypot(nx, nz);
      if (hl > 1e-4) {
        const hx = nx / hl, hz = nz / hl;
        const into = p.vel.x * hx + p.vel.z * hz;
        if (into < 0) { p.vel.x -= into * hx; p.vel.z -= into * hz; }
      }
    }
  }

  const fromX = p.pos.x, fromZ = p.pos.z;
  // Rapier's snap-to-ground can, very rarely, pull you a few cm into the floor.
  const drop = moved.y < desired.y - 0.01 && !fits(sim, p.pos.x + moved.x, p.pos.y + moved.y, p.pos.z + moved.z, halfOf(p)) ? Math.max(moved.y, desired.y, -0.01) : moved.y;
  p.pos.x += moved.x; p.pos.y += drop; p.pos.z += moved.z;
  // Nor may starting a slide along a wall sink you a few cm into it.
  if (!fits(sim, p.pos.x, p.pos.y, p.pos.z, halfOf(p))) {
    if (fits(sim, fromX, p.pos.y, p.pos.z, halfOf(p))) p.pos.x = fromX; else if (fits(sim, p.pos.x, p.pos.y, fromZ, halfOf(p))) p.pos.z = fromZ;
  }
  if (bumped && !slipRound(sim, p)) p.vel.y = 0;
  pushLeaves(sim.leaves, p, fromX, fromZ, (x, z) => {
    const got = sim.sweep(p, { x, y: 0, z });
    p.pos.x += got.x; p.pos.z += got.z;
  });
  // The elevator's doors, while they are shut: you stay on the side you were on.
  const gate = sim.gate;
  if (gate?.shut && Math.abs(p.pos.x - gate.x) < 1.3 && Math.abs(p.pos.z - gate.z) < PLAYER.radius + 0.1) {
    p.pos.z = gate.z + (fromZ > gate.z ? 1 : -1) * (PLAYER.radius + 0.1); p.vel.z = 0;
  }
}
