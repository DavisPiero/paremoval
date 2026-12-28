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
  airAccel: 16,          // m/s² of steering in the air
  jumpSpeed: 6.4,        // m/s upwards at take-off (clears a 1 m crate)
  gravity: 19,           // m/s² (stronger than Earth: jumps feel snappy, not floaty)
  maxFall: 30,           // m/s
  coyoteTime: 0.12,      // s after leaving a ledge when a jump still works
  jumpBuffer: 0.15,      // s a jump press is remembered before landing
  stepHeight: 0.3,       // m: walks up steps this tall without jumping
  maxSlope: 45,          // degrees

  // Momentum: going faster than your legs can carry you (after a slide)
  overspeedLoss: 7,      // m/s² of extra speed lost while running on the ground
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
  slideMinTime: 0.35,    // s: a quick tap of the key still gives a real slide
  slideLandGain: 0.35,   // landing in a slide turns this share of a hard fall into speed
  slideLandMax: 2.5,     // m/s: the most that can add

  // Mantle: press jump again near a ledge while in the air
  ledgeMin: 0.05,        // m above the feet
  ledgeReach: 1.5,       // m above the feet (from a jump: about 2.5 m from the floor)
  ledgeDepths: [0.8, 0.65, 1, 0.5, 1.15], // m ahead of your middle to try standing, best first
  mantleBuffer: 0.3,     // s: press this early and you still catch the ledge
  runMemory: 12,         // m/s²: how fast a run stopped by the wall is forgotten before you mantle
  climbTime: 0.13,       // s, plus:
  climbTimePerMetre: 0.17,
  vaultHeight: 1.2,      // m: lower than this is a vault. You go over it at full speed
  vaultReach: 1.5,       // m from your middle at which a running jump becomes a vault
  climbKeep: 0.92,       // share of your run a tall mantle gives back at the top

  // Wall hop: press jump in the air beside a wall. It turns your speed, and buys distance rather than
  // height: hops and all, your hands never reach a ledge a plain jump could not (player-move.js).
  hopReach: 0.45,        // m from your side to the wall
  hopUp: 4.8,            // m/s upwards for the first; each next one before you land gives this share of the last:
  hopFades: 0.75,
  hopAway: 4,            // m/s away from the wall. The rest of your speed goes along it
  hopLate: 0.1,          // s after passing the end of a wall when it still counts
  hopFloor: 0.3,         // m: falling and lower than this, a press waits for the landing instead
  hopDrift: 0.45,        // s after one in which steering is soft, so the push away is felt
  airCrouchEye: 0.98,    // m: eye height while tucked in the air (jumping out of a slide)
};

export const DOOR = {
  thickness: 0.05,       // m
  gap: 0.03,             // m between the hinge side of a leaf and its frame
  density: 16,           // kg per metre of width
  maxAngle: 1.75,        // radians it opens, either way (100 degrees)
  drag: 1.1,             // per second: how fast a swinging door loses speed
  friction: 0.5,         // rad/s²: what finally stops it
  bounce: 0.25,          // speed kept when it hits its stop
  maxSpin: 12,           // rad/s
  playerMass: 90,        // kg: a fat man in a hazmat suit
};

// The job: health, carrying, the zapper, the elevator.
export const JOB = {
  health: 100,
  kitHeals: 50,          // health one first aid kit gives back
  kitChance: 0.5,        // chance that a building has one lying about
  kitsMost: 5,
  loadSlow: [0, 0.04, 0.13, 0.25], // share of your speed lost to what is on the beam, by weight (big things weigh 3)
  reach: 2.4,            // m: how far E works
  outTime: 4,            // s on the floor before the company drags you to the elevator
  pay: [300, 450, 650],  // dollars for a finished job, by danger. On top of it comes only what is above the quota
  outFee: 50,            // dollars each time, and for each person the elevator leaves behind
  strikes: 3,            // this many knock-outs and the contract is lost
  battery: 100,
  zapFill: 9,            // battery a second while not firing
  dazeTime: 9,           // s a monster beaten in a trap lies still, if the trap is gone
  traps: 3,              // each person takes this many on a job
  trapReach: 3.6,        // m: how close to a stunned monster E works
  trapTime: 2.1,         // s from throwing a trap at a stunned monster to the lid slamming shut
  trapReachSet: 1.25,    // m in front of you: where T puts one down
  mines: 3,              // one person can have this many lying about at once
  trapBite: 0.62,        // m from its middle: a monster this close sets it off (big ones a bit more)
};

// How long the trips take (s). quick: for tests.
export const RIDE = { van: 26, home: 10, down: 7, leaving: 10, up: 4, quick: 0.3 };

// The beam that holds things in front of you: a spring, so they lag and swing.
export const BEAM = {
  far: 1.45,             // m from your eye
  drop: 0.3,             // m below where you look, so you can see past it
  pull: [10.5, 7.6, 5],  // how briskly it follows, by weight 1, 2, 3
  damp: 0.36,            // 1 would not swing at all
  upgrade: 0.22,         // each stronger beam adds this share
  size: [0.15, 0.2, 0.26], // m: radius of what bumps into things, by weight
  maxSpeed: 9,           // m/s
  snap: 3.6,             // m: further from you than this and it slips off
};

// Q throws whatever hangs in the beam. Hold it to throw harder.
export const THROW = {
  full: 0.9,             // s of holding for a full throw
  loot: [2.5, 13],       // m/s, from a tap to a full throw
  friend: [3, 11],
  byWeight: [1, 0.82, 0.64], // heavy things fly less far
  up: 0.24,              // how much of the throw goes upwards on top of where you look
};
// A friend in the beam.
export const MATE = { weight: 3, middle: 0.68, reach: 2.3, slow: 0.18 }; // middle: m from their feet to what the beam holds

export const CART = {
  width: 0.7, length: 0.95, low: 0.35, high: 0.95, // m
  hold: 0.98,            // m from your middle to the cart's
  bed: 0.5,              // m: height things stand at
  slots: 18,
  walk: 3.9, fast: 5.6,  // m/s empty
  drag: 0.028,           // share of speed lost per unit of weight in it
  turn: 3.4,             // radians a second it can swing round, empty
  swing: 26,             // radians a second, each second: how gently that starts
  follow: 11,            // how closely it follows your eyes; it eases off as it catches up
  // Shoved off with Q (THROW.full: how long you wind up).
  shove: [2.2, 9.5],     // m/s, from a tap to a full shove, empty
  most: 10.5,            // m/s
  rolls: 1.9, air: 0.16, // m/s² it loses, and more the faster it goes
  bounce: 0.27,          // speed it comes back off a wall with
  hits: 2.4,             // m/s: slower than this it bothers no monster
  daze: 1.5,             // s a monster staggers after a full hit
  spills: 5.4,           // m/s into a wall: the top thing jumps out (two, if much harder)
  loud: 9,               // m it is heard from while it rolls; a crash carries further
};

// How monsters behave as a whole. See shared/sim/director.js. How clever, how tough and how often: horror.js.
export const HUNT = {
  reach: 2,              // s from El Sibone saying so at your locker to its hand closing
  baitNear: 2.4,         // m: loot this close to a set trap is bait
  baitSmell: 24,         // m from which bait draws a wandering monster; an empty trap only gets a sniff
  baitEvery: 0.55,       // chance that its next walk goes to bait in range
  turn: 11,              // s one of two hunts you before the other takes over
  apart: [8.5, 13.5],    // m the one that waits its turn keeps from you
  creep: 0.35,           // chance that one you have not seen, far off, follows you quietly first
  patience: 6.5,         // s you can stare at the mascot before he comes anyway
  stared: 1.3,           // s of being looked at before the Dweller comes
  smell: 26,             // m from which the Wendigo smells somebody who is nearly dead
  prints: 14,            // s your footprints last, for the Yeti
  greed: 0.32,           // how much faster a full cart makes the Landlord
  out: 22,               // s she can stand being outside
  reel: 1.8,             // s it staggers if you burst out in its face
  gloat: 2.8,            // s it stands over you after a hit
  holds: [7, 12],        // s it stands at a hole or a doorway it cannot follow you through
  bored: 14,             // s it then leaves you be up there, unless you come down
};

export const LOOK = {
  maxPitch: Math.PI / 2 - 0.05,
};
