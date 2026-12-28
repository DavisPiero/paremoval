// Numbers for what is special about each place. The rules are in shared/sim/places.js.
export const DRIP = { holds: 110, rate: 14, reach: 2 };          // health in a bag; per second; m the tube is long
export const BUGS = { loud: 30, worth: [115, 200] };             // m the breaking glass is heard; dollars, before danger
export const VENT = { speed: 9, least: 1.4, chance: 0.28, warn: 1.1, hit: 26 }; // m/s; s; that something is in there; s to turn back
export const SLED = { friction: 0.7, most: 15, start: 3, push: 3.2, steer: 5, loud: 14 };
export const SNOWBALL = { scoop: 3, most: 5, speed: 17, fall: 13, slows: 1.6, shove: 1.1, every: 0.45 };
export const LAVA = { left: 0.6 };                               // share of a monster's price that can be fished out
export const FERRY = { speed: 7, push: 3.2, quick: 12, long: 4.2, wide: 1.5, deck: -0.34, seats: [[0.1, 0], [0.85, 0.28], [0.85, -0.28], [-0.55, 0]], hold: 1.35, keeps: 8, waits: 2.6, stays: 5, floats: 12, drift: 0.55 }; // quick: m/s, empty, on his way to you. waits, stays: s before he pushes off; at a landing with you aboard
// The river: half its width, how high it stands, how wide its bends are; the parapet, and the gap in it at a landing.
export const STYX = { half: 1.35, y: -0.4, bend: 2.5, rail: 0.26, high: 0.78, sill: 0.5, gate: 1.7 };
export const BREAKER = { on: 11, rests: 75 };                    // s every lamp blazes and they all run; s it needs after
export const DESK = { off: 45, rests: 90 };                      // s the broadcast stays down
export const BOARD = { rests: 40, off: 12 };                     // m: how wrong what it tells the other side is
export const BELL = { rests: 25 };
// The arcade's cameras (shared/sim/cameras.js). One battery feeds everything at the desks.
export const EYES = {
  sit: 0.85, down: 1.2, sound: 6, bang: 4,         // power (of 100): per s watching, per s for a room with its shutters down, for one lure, for every blow on a shutter
  back: [70, 55, 45],                            // what the fuse box gives back, the first time, the second, and after that
  restless: [95, 85, 75], hurry: 0.07, calms: 5, // s nobody has seen him until he comes, by danger; how much quicker with every minute; s of seeing him to calm him down
  after: 0.55, wrath: 9, first: 40,              // how restless he still is when he has come; s he walks straight at you; never before so many s
  haste: [0.4, 1.8], calm: 0.1,                  // below this he stays where he is; how fast the quiet time runs out when he is as restless as can be; and so calm he goes home
  up: 0.7, boot: 7, settle: 0.15,                // s to get up; s a reboot takes; s a camera needs to come on
  warms: 3.2, click: 4, cools: 3.4,              // heat of the cameras: per s of watching, per switch, and what they lose per s
  blares: 40, hushes: 2.1, breaks: [72, 112],    // heat of the loudspeakers: per lure, lost per s; where either one breaks down
  again: 5, stays: [9, 13], moves: [9, 20],      // s between lures; s he stays with one; s he stands still in a room while nobody looks
  reads: 0.8, bangs: 2.4, loud: 15,              // s to read a mark; s between his blows; m a shutter is heard
};
export const VAULT = { share: 0.08, lock: 11, loud: 40, angers: 0.15 }; // of the building's worth, each of its two prizes; s it stays shut after a wrong code; m the alarm carries
