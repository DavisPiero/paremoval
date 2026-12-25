// Keyboard and mouse become one input command per simulation tick
// (shared/schemas/input.js). Nothing else in the game reads the keyboard.
import { LOOK } from '../../../shared/constants/game.js';

const BINDS = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  jump: ['Space'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  crouch: ['KeyC'], // not Ctrl: Ctrl+W would close the browser tab
  light: ['KeyF'],
};

export class Input {
  constructor(canvas, { sensitivity = 0.0022, requireLock = true } = {}) {
    this.canvas = canvas;
    this.sensitivity = sensitivity;
    this.requireLock = requireLock;
    this.down = new Set();
    this.jumpQueued = false;
    this.lightQueued = false;
    this.yaw = 0;
    this.pitch = 0;
    this.seq = 0;

    addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (e.code === 'Space' && !e.repeat) this.jumpQueued = true;
      if (BINDS.light.includes(e.code) && !e.repeat) this.lightQueued = true;
      this.down.add(e.code);
      if (Object.values(BINDS).flat().includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => this.down.clear());
    addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      this.look(-e.movementX * this.sensitivity, -e.movementY * this.sensitivity);
    });
  }

  get locked() { return document.pointerLockElement === this.canvas; }
  get active() { return this.locked || !this.requireLock; }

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
      jump: this.jumpQueued,
      sprint: this.held('sprint'),
      crouch: this.held('crouch'),
      light: this.lightQueued,
    };
    this.jumpQueued = false;
    this.lightQueued = false;
    return cmd;
  }
}
