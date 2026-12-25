// Numbers shared by the client, the server and the benches.
// Change movement feel here, then run `npm run bench`.

export const TICK_RATE = 60;            // simulation steps per second
export const TICK_DT = 1 / TICK_RATE;   // seconds per step

export const PLAYER = {
  radius: 0.35,          // capsule radius (m)
  halfHeight: 0.45,      // half the straight part of the capsule (m)
  // Total height = 2 * (halfHeight + radius) = 1.6 m. Eye sits near the top.
  eyeHeight: 1.45,       // from the feet (m)
  walkSpeed: 4.2,        // m/s
  sprintSpeed: 6.6,      // m/s
  groundAccel: 40,       // m/s² towards the wanted speed on the ground
  groundFriction: 30,    // m/s² slowing down with no input
  airAccel: 10,          // m/s² of steering in the air
  jumpSpeed: 6.4,        // m/s upwards at take-off (clears a 1 m crate)
  gravity: 19,           // m/s² (stronger than Earth: jumps feel snappy, not floaty)
  maxFall: 30,           // m/s
  coyoteTime: 0.1,       // s after leaving a ledge when a jump still works
  jumpBuffer: 0.12,      // s a jump press is remembered before landing
  stepHeight: 0.3,       // m: walks up steps this tall without jumping
  maxSlope: 45,          // degrees

  // Momentum: going faster than your legs can carry you (after a slide or wall jump)
  overspeedLoss: 9,      // m/s² of extra speed lost while running on the ground
  maxSpeed: 11,          // m/s: nothing you do yourself goes faster than this

  // Crouch (total height 0.72 m, so a 0.8 m gap is enough to hide in)
  crouchHalfHeight: 0.01,
  crouchEyeHeight: 0.58,
  crouchSpeed: 2.2,      // m/s

  // Slide: crouch while moving fast
  slideMinStart: 5,      // m/s needed to start one (so: sprinting)
  slideBoost: 2.4,       // m/s added at the start
  slideBoostWait: 1,     // s after a slide ends before the next one gets the boost
  slideFriction: 4.5,    // m/s² lost on flat ground
  slideSteer: 7,         // m/s² of sideways steering
  slideEnd: 3,           // m/s: below this it becomes a crouch

  // Wall jump: press jump in the air next to a wall
  wallReach: 0.3,        // m from your side to the wall
  wallJumpUp: 6.2,       // m/s upwards
  wallJumpAway: 5.2,     // m/s away from the wall
  wallJumpMinAir: 0.35,  // m off the ground; lower than this, a jump waits for the landing

  // Ledge grab: hold forward into a ledge while in the air
  ledgeMin: 0.35,        // m above the feet
  ledgeReach: 1.3,       // m above the feet (from a jump: about 2.3 m from the floor)
  ledgeDepth: 0.65,      // m ahead of your middle where you end up standing
  climbTime: 0.2,        // s, plus:
  climbTimePerMetre: 0.16,
};

export const LOOK = {
  maxPitch: Math.PI / 2 - 0.05,
};
