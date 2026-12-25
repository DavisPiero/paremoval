// One player's input for one simulation tick. This is the exact shape the
// client sends to the server, so the server can replay it.
import { LOOK } from '../constants/game.js';

export function emptyInput() {
  return { seq: 0, forward: 0, right: 0, yaw: 0, pitch: 0, jump: false, sprint: false, crouch: false, light: false,
    hold: false, use: false, drop: false, fire: false, trap: false, heal: false };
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
    light: r.light === true, // pressed this tick: flip the flashlight
    hold: r.hold === true,   // jump held down: catch the next ledge
    use: r.use === true,     // pressed this tick: E
    drop: r.drop === true,   // pressed this tick: G
    fire: r.fire === true,   // left mouse button held
    trap: r.trap === true,   // pressed this tick: Q, put a stunned monster in a catalyst
    heal: r.heal === true,   // pressed this tick: H, use a first aid kit
  };
}
