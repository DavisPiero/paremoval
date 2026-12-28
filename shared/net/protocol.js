// What the client and the server say to each other, and how it is packed small.
// Change anything here and raise PROTOCOL, so an old cached page is told to refresh.
import { SUITS } from '../constants/goods.js';
import { ARM_IDS } from '../constants/weapons.js';
import { sanitizeInput } from '../schemas/input.js';
import { isRude } from '../schemas/manners.js';

export const PROTOCOL = 15;
export const MAX_PLAYERS = 4;
export const SNAP_EVERY = 3;       // simulation steps between updates (3 = 20 a second)
export const SEND_EVERY = 2;       // steps of input per message to the server
export const NAME_LENGTH = 14;
export const CODE_LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ'; // no I, O or Q: easy to read out loud
export const CODE_LENGTH = 4;

// Suit colours.
export const COLORS = SUITS.map(([, c]) => c);

const tidy = (v) => String(v ?? '').replace(/[^\p{L}\p{N} '._-]/gu, '').trim().slice(0, NAME_LENGTH);
export const cleanName = (v) => { const name = tidy(v); return !name || isRude(name) ? 'Employee' : name; };
export const cleanColor = (v) => (Number.isInteger(v) && v >= 0 && v < COLORS.length ? v : 0);
export const cleanCode = (v) => String(v ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, CODE_LENGTH);

export const packInput = (c) => [c.seq, c.forward, c.right, c.yaw, c.pitch, (c.jump ? 1 : 0) | (c.sprint ? 2 : 0) | (c.crouch ? 4 : 0) | (c.aim ? 8 : 0) | (c.hold ? 16 : 0) | (c.use ? 32 : 0) | (c.throw ? 64 : 0) | (c.fire ? 128 : 0) | (c.heal ? 512 : 0) | (c.set ? 256 : 0) | ((c.slot || 0) << 10) | ((c.emote || 0) << 13) | (c.lay ? 1 << 17 : 0) | (c.blow ? 1 << 18 : 0)];
export function unpackInput(a) {
  if (!Array.isArray(a)) return null;
  const bits = a[5] | 0;
  return sanitizeInput({ seq: a[0], forward: a[1], right: a[2], yaw: a[3], pitch: a[4], jump: !!(bits & 1), sprint: !!(bits & 2), crouch: !!(bits & 4), aim: !!(bits & 8), hold: !!(bits & 16), use: !!(bits & 32), throw: !!(bits & 64), fire: !!(bits & 128), heal: !!(bits & 512), set: !!(bits & 256), slot: (bits >> 10) & 7, emote: (bits >> 13) & 15, lay: !!(bits & (1 << 17)), blow: !!(bits & (1 << 18)) });
}

// What friends see of a player.
const MODES = ['walk', 'slide', 'climb'];
const r3 = (v) => Math.round(v * 1000) / 1000;
export function packPlayer(id, s) {
  const bits = MODES.indexOf(s.mode) | (s.crouched ? 4 : 0) | (s.grounded ? 8 : 0) | (s.hurt ? 16 : 0) | (s.zapping ? 32 : 0) | (s.hide >= 0 ? 64 : 0) | (s.out > 0 ? 128 : 0) | (s.vault ? 256 : 0) | (s.pushing ? 512 : 0) | (s.weak ? 1024 : 0) | (s.carried ? 2048 : 0) | (s.carrying ? 4096 : 0) | (s.masked > 0 ? 8192 : 0) | (s.dig ? 16384 : 0) | ((ARM_IDS.indexOf(s.arm) + 1) << 15) | (s.sled ? 1 << 20 : 0) | (s.ride ? 1 << 21 : 0) | ((s.emote || 0) << 22) | (s.aimed ? 1 << 26 : 0) | (s.ride && ['seat', 'desk'].includes(s.ride.kind) ? 1 << 27 : 0) | (s.hop ? 1 << 28 : 0);
  return [id, r3(s.x), r3(s.y), r3(s.z), r3(s.vx), r3(s.vy), r3(s.vz), r3(s.yaw), r3(s.pitch), bits, r3(s.climb), s.landings, r3(s.landedSpeed)];
}
export function unpackPlayer([id, x, y, z, vx, vy, vz, yaw, pitch, bits, climb, landings, landedSpeed]) {
  return { id, x, y, z, vx, vy, vz, yaw, pitch, mode: MODES[bits & 3] || 'walk', crouched: !!(bits & 4), grounded: !!(bits & 8), hurt: !!(bits & 16), zapping: !!(bits & 32), hidden: !!(bits & 64), down: !!(bits & 128), vault: !!(bits & 256), pushing: !!(bits & 512), weak: !!(bits & 1024), carried: !!(bits & 2048), carrying: !!(bits & 4096), masked: !!(bits & 8192), dig: !!(bits & 16384), arm: ARM_IDS[((bits >> 15) & 31) - 1] || null, climb, sled: !!(bits & (1 << 20)), riding: !!(bits & (1 << 21)), emote: (bits >> 22) & 15, aimed: !!(bits & (1 << 26)), seated: !!(bits & (1 << 27)), hop: !!(bits & (1 << 28)), landings, landedSpeed };
}
