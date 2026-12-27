// Everything you can hold: the company's guns and the artifacts. The rules that use these
// numbers are in shared/sim/weapons.js, the models in client/src/scenes/arms.js.

export const SLOTS = 5; // what one person can carry, keys 1 to 5

// Guns fire bolts of beam and share one battery (JOB.battery, 100). Held down, all of them keep firing.
//   every: s between shots. cost: battery a shot. hurt: monster strength a bolt takes. bolts: per shot.
//   wide: spread (radians). speed: m/s. far: m. shove: m/s a hit pushes a monster (and nudges friends).
//   kick: m/s it throws you back; only matters in the air or aimed at the floor. loud: m it is heard from.
//   spin: s before the first shot. slow: share of your speed while firing.
export const GUNS = {
  pistol: { name: 'Pistol', what: 'Company issue. Light, honest, always there.', price: 0, every: 0.24, cost: 5, hurt: 6, bolts: 1, wide: 0.006, speed: 46, far: 22, shove: 0.3, kick: 0, loud: 13 },
  smg: { name: 'SMG', what: 'A lot of small bolts, roughly where you point it.', price: 450, every: 0.08, cost: 1.9, hurt: 2.4, bolts: 1, wide: 0.045, speed: 46, far: 18, shove: 0.15, kick: 0, loud: 14 },
  shotgun: { name: 'Shotgun', what: 'Eight bolts at once. Shoves monsters back. Shoot the floor to jump higher.', price: 700, every: 0.95, cost: 22, hurt: 4.2, bolts: 8, wide: 0.085, speed: 42, far: 11, shove: 1.1, kick: 6.5, loud: 20 },
  deagle: { name: 'Deagle', what: 'Six shots to a battery. Each one matters.', price: 900, every: 0.6, cost: 16, hurt: 24, bolts: 1, wide: 0.004, speed: 60, far: 30, shove: 2.6, kick: 1.5, loud: 20 },
  rifle: { name: 'Assault rifle', what: 'Quick, straight, reaches down a corridor.', price: 1100, every: 0.125, cost: 3.2, hurt: 4.7, bolts: 1, wide: 0.014, speed: 58, far: 34, shove: 0.35, kick: 0, loud: 17 },
  sniper: { name: 'Sniper rifle', what: 'Three hits put down whatever is stuck in a trap. Right mouse looks through the scope.', price: 1500, every: 1.35, cost: 34, hurt: 62, bolts: 1, wide: 0, speed: 130, far: 70, shove: 3.4, kick: 2, loud: 26, zoom: 3.6 },
  minigun: { name: 'Minigun', what: 'Takes a moment to spin up. After that, nothing else does.', price: 2400, every: 0.045, cost: 1.5, hurt: 2.7, bolts: 1, wide: 0.05, speed: 50, far: 24, shove: 0.22, kick: 0, loud: 24, spin: 0.75, slow: 0.55 },
};

// Artifacts are found, one in a building at most, and are gone when you leave it. No battery.
//   lands: s from the click to the blow. wave: m around the blow in which everything staggers.
export const RELICS = {
  staff: { name: 'The Staff', what: 'Throws purple fire. The blast throws you too.', every: 0.95, hurt: 30, speed: 15, far: 40, loud: 15, blast: 2.7, shove: 5, throwYou: 9.5 },
  bone: { name: 'The Bone', what: 'Hit things with it. Hold Q to throw it.', every: 0.55, lands: 0.13, hurt: 19, reach: 2.3, shove: 4.2, thrown: 45, loud: 7 },
  nail: { name: 'The Long Nail', what: 'Pins a monster for as long as somebody looks at it.', every: 0.8, speed: 30, far: 40, loud: 8 },
  mask: { name: 'The Mask', what: 'Wear it and they take you for one of them. They will follow.', every: 0.6, loud: 0, wears: 20, rests: 14 },
  launcher: { name: 'The Trap Launcher', what: 'Fires your traps. On its feet, a monster only gets stuck. Stunned, it goes in the can.', every: 1.1, speed: 21, far: 45, loud: 22, kick: 3 },
  horn: { name: 'The Horn Hammer', what: 'What it hits goes deaf, what is near falls over. Everything hears it.', every: 1.3, lands: 0.36, hurt: 42, reach: 2.7, shove: 8.5, loud: 34, deaf: 14, wave: 3.4 },
  borer: { name: 'The Drill', what: 'Pick a spot on the map. Come up there.', every: 0.4, loud: 9, speed: 15, least: 1.3, rests: 9 },
};
export const RELIC_CHANCE = [0.22, 0.3, 0.38]; // that a building has one at all, by danger
export const PIN = { grace: 0.35, see: 26, cos: 0.8 }; // s nobody may look away from a nailed monster, m, how near the middle of the view

// Right mouse: the weapon comes up to your eye. slow: share of your walk left, and no sprinting. zoom: how
// much nearer everything looks. tight: share of the spread left. Not for things you swing or wear.
export const AIM = { slow: 0.75, zoom: 1.28, tight: { shotgun: 0.7, minigun: 0.6 }, tighter: 0.45, not: ['bone', 'mask', 'horn', 'borer'] };
export const canAim = (kind) => !!kind && !AIM.not.includes(kind);
export const tightOf = (kind) => AIM.tight[kind] ?? AIM.tighter;

export const ARMS = { ...GUNS, ...RELICS };
export const ARM_IDS = Object.keys(ARMS);
