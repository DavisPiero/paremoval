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
};

export const LOOK = {
  maxPitch: Math.PI / 2 - 0.05,
};
