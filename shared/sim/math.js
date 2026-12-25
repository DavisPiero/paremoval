// Tiny maths helpers so the simulation never needs Three.js.
import { PLAYER } from '../constants/game.js';

// Euler angles in radians, applied in X, then Y, then Z order (same as Three's 'XYZ').
export function eulerToQuat(x = 0, y = 0, z = 0) {
  const c1 = Math.cos(x / 2), c2 = Math.cos(y / 2), c3 = Math.cos(z / 2);
  const s1 = Math.sin(x / 2), s2 = Math.sin(y / 2), s3 = Math.sin(z / 2);
  return {
    x: s1 * c2 * c3 + c1 * s2 * s3,
    y: c1 * s2 * c3 - s1 * c2 * s3,
    z: c1 * c2 * s3 + s1 * s2 * c3,
    w: c1 * c2 * c3 - s1 * s2 * s3,
  };
}

// Seeded random numbers (mulberry32). Use this, never Math.random, for anything
// every player must see the same (room layouts, loot, creature spawns).
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A player's eye, and the direction they look in.
export const eyeOf = (p) => ({ x: p.pos.x, y: p.pos.y + (p.crouched ? PLAYER.crouchEyeHeight : PLAYER.eyeHeight), z: p.pos.z });
export const gazeOf = (p) => { const c = Math.cos(p.pitch); return { x: -Math.sin(p.yaw) * c, y: Math.sin(p.pitch), z: -Math.cos(p.yaw) * c }; };
