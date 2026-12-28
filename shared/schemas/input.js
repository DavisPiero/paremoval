// One player's input for one simulation tick. This is the exact shape the
// client sends to the server, so the server can replay it.
import { LOOK } from '../constants/game.js';
import { EMOTES } from '../constants/emotes.js';
import { SLOTS } from '../constants/weapons.js';

export function emptyInput() {
  return { seq: 0, forward: 0, right: 0, yaw: 0, pitch: 0, jump: false, sprint: false, crouch: false,
    hold: false, use: false, throw: false, fire: false, heal: false, set: false, lay: false, blow: false, aim: false, slot: 0, emote: 0 };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

// Never trust input from the network: clamp everything to legal values.
export function sanitizeInput(raw) {
  const r = raw || {};
  let forward = clamp(num(r.forward), -1, 1);
  let right = clamp(num(r.right), -1, 1);
  const len = Math.hypot(forward, right);
  if (len > 1) { forward /= len; right /= len; } // diagonals are not faster
  return {
    seq: Math.max(0, Math.floor(num(r.seq))),
    forward,
    right,
    yaw: num(r.yaw) % (Math.PI * 2),
    pitch: clamp(num(r.pitch), -LOOK.maxPitch, LOOK.maxPitch),
    jump: r.jump === true,
    sprint: r.sprint === true,
    crouch: r.crouch === true,
    hold: r.hold === true,   // jump held down: catch the next ledge
    use: r.use === true,     // pressed this tick: E
    throw: r.throw === true, // Q held down: winds up, and throws when you let go
    fire: r.fire === true,   // left mouse button held
    heal: r.heal === true,   // pressed this tick: H, use a first aid kit
    set: r.set === true,     // pressed this tick: T, set a trap
    lay: r.lay === true,     // pressed this tick: G, lay a mine
    blow: r.blow === true,   // pressed this tick: X, the switch: all your mines
    aim: r.aim === true,     // right mouse button held: aim down the weapon, and walk slower
    slot: clamp(Math.floor(num(r.slot)), 0, SLOTS - 1), // which of your five slots is in your hands
    emote: clamp(Math.floor(num(r.emote)), 0, EMOTES.length), // picked this tick: 1 = the first of EMOTES, 0 = none
  };
}
