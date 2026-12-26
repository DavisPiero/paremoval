// Keyboard and mouse become one input command per simulation tick
// (shared/schemas/input.js). Nothing else in the game reads the keyboard.
import { LOOK } from '../../../shared/constants/game.js';

const ONCE = ['jump', 'use', 'throw', 'heal', 'set']; // count once per press
const BINDS = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  jump: ['Space'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  crouch: ['KeyC'], // not Ctrl: Ctrl+W would close the browser tab
  use: ['KeyE'],
  throw: ['KeyQ'],
  heal: ['KeyH'],
  set: ['KeyT'],
};

export class Input {
  constructor(canvas, { sensitivity = 0.0022, requireLock = true } = {}) {
    this.canvas = canvas;
    this.sensitivity = sensitivity;
    this.requireLock = requireLock;
    this.down = new Set();
    this.forget();
    this.firing = false;   // left mouse button: the zapper
    this.still = false;    // true while the screen is covered: keys do nothing
    this.yaw = 0;
    this.pitch = 0;
    this.seq = 0;

    addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (!e.repeat) for (const once of ONCE) if (BINDS[once].includes(e.code)) this.queued[once] = true;
      this.down.add(e.code);
      if (Object.values(BINDS).flat().includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => { this.down.clear(); this.firing = false; });
    // The click that takes the mouse is not a shot: it lands before the mouse is ours.
    addEventListener('mousedown', (e) => { if (e.button === 0 && this.active) this.firing = true; });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.firing = false; });
    addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      this.look(-e.movementX * this.sensitivity, -e.movementY * this.sensitivity);
    });
  }

  forget() { this.queued = {}; }
  get locked() { return document.pointerLockElement === this.canvas; }
  get active() { return (this.locked || !this.requireLock) && !this.still; }

  look(dYaw, dPitch) {
    this.yaw = (this.yaw + dYaw) % (Math.PI * 2);
    this.pitch = Math.min(LOOK.maxPitch, Math.max(-LOOK.maxPitch, this.pitch + dPitch));
  }

  held(action) { return this.active && BINDS[action].some((c) => this.down.has(c)); }

  // Called once per simulation tick.
  sample() {
    const cmd = {
      seq: ++this.seq,
      forward: (this.held('forward') ? 1 : 0) - (this.held('back') ? 1 : 0),
      right: (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0),
      yaw: this.yaw,
      pitch: this.pitch,
      jump: !!this.queued.jump,
      sprint: this.held('sprint'),
      crouch: this.held('crouch'),
      hold: this.held('jump'),
      use: !!this.queued.use,
      throw: !!this.queued.throw || this.held('throw'), // a quick tap still counts as one step
      heal: !!this.queued.heal,
      set: !!this.queued.set,
      fire: this.active && this.firing,
    };
    this.forget();
    return cmd;
  }
}
