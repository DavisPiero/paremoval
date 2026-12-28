// Keyboard and mouse become one input command per simulation tick
// (shared/schemas/input.js). Nothing else in the game reads the keyboard. On a phone the thumbs
// fill in `pad` (touch.js), and `engaged` stands for having the mouse.
import { LOOK } from '../../../shared/constants/game.js';
import { easeLook } from '../../../shared/sim/hideout.js';
import { SLOTS } from '../../../shared/constants/weapons.js';

const ONCE = ['jump', 'use', 'throw', 'heal', 'set', 'lay', 'blow', 'boot']; // count once per press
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
  lay: ['KeyG'],
  blow: ['KeyX'],
  emote: ['KeyB'],
  boot: ['KeyR'],        // only at the arcade's monitors (ui/desk.js): it is no part of a command
};

export class Input {
  constructor(canvas, { sensitivity = 0.0022, requireLock = true } = {}) {
    this.canvas = canvas;
    this.sensitivity = sensitivity;
    this.requireLock = requireLock;
    this.down = new Set();
    this.pad = null;       // { forward, right, sprint, jump, crouch, throw } on a phone
    this.engaged = false;  // on a phone: playing, not paused
    this.forget();
    this.firing = false;   // left mouse button: what is in your hand
    this.aiming = false;   // right mouse button: the weapon to your eye, or put the map away
    this.slot = 0;         // which of your five, 0 to 4
    this.bag = [];         // what is in them, so the wheel can skip the empty ones
    this.cursor = null;    // { x, y } while the drill's map is open: the mouse moves this instead of your head
    this.clicked = false;
    this.wheel = null;     // { x, y, pick } while B is held: the mouse points at an emote (ui/emotes.js sets pick)
    this.limit = null;     // the hiding place you are in: you can only turn so far
    this.zoom = 1;         // a scope slows the mouse down
    this.still = false;    // true while the screen is covered: keys do nothing
    this.yaw = 0;
    this.pitch = 0;
    this.seq = 0;

    addEventListener('keydown', (e) => {
      if (!this.active || (e.code === 'KeyR' && (e.metaKey || e.ctrlKey))) return; // loading the page again stays possible
      if (!e.repeat) for (const once of ONCE) if (BINDS[once].includes(e.code)) this.queued[once] = true;
      const n = /^Digit([1-9])$/.exec(e.code); if (n && n[1] <= SLOTS) this.slot = n[1] - 1;
      this.down.add(e.code);
      if (!e.repeat && BINDS.emote.includes(e.code) && !this.cursor) this.wheel = { x: 0, y: 0, pick: 0 };
      if (Object.values(BINDS).flat().includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', (e) => { this.down.delete(e.code); if (this.wheel && BINDS.emote.includes(e.code)) this.choose(); });
    addEventListener('blur', () => { this.down.clear(); this.firing = this.aiming = false; this.wheel = null; });
    addEventListener('wheel', (e) => { if (this.active && Date.now() - (this.rolled || 0) > 70 && e.deltaY) { this.rolled = Date.now(); this.roll(Math.sign(e.deltaY)); } }, { passive: true });
    addEventListener('contextmenu', (e) => { if (this.active) e.preventDefault(); });
    // The click that takes the mouse is not a shot: it lands before the mouse is ours.
    addEventListener('mousedown', (e) => { if (!this.active || this.pad) return; if (e.button === 2) this.aiming = true; if (e.button === 0) { if (this.wheel) this.choose(); else if (this.cursor) this.clicked = true; else this.firing = true; } });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.firing = false; if (e.button === 2) this.aiming = false; });
    addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      if (this.wheel) { this.wheel.x += e.movementX; this.wheel.y += e.movementY; return; }
      if (this.cursor) { this.cursor.x += e.movementX; this.cursor.y += e.movementY; return; }
      this.look(-e.movementX * this.sensitivity, -e.movementY * this.sensitivity);
    });
  }

  forget() { this.queued = {}; }
  choose() { if (this.active && this.wheel.pick) this.queued.emote = this.wheel.pick; this.wheel = null; }
  get locked() { return document.pointerLockElement === this.canvas; }
  get active() { return (this.pad ? this.engaged : this.locked || !this.requireLock) && !this.still; }

  roll(by) { for (let i = 1; i < SLOTS; i++) { const n = (this.slot + by * i + SLOTS * i) % SLOTS; if (this.bag[n]) { this.slot = n; return; } } }

  look(dYaw, dPitch) {
    dYaw /= this.zoom; dPitch /= this.zoom;
    if (this.limit) return easeLook(this.limit, this, dYaw, dPitch);
    this.yaw = (this.yaw + dYaw) % (Math.PI * 2);
    this.pitch = Math.min(LOOK.maxPitch, Math.max(-LOOK.maxPitch, this.pitch + dPitch));
  }

  held(action) { return this.active && (this.pad?.[action] === true || BINDS[action].some((c) => this.down.has(c))); }
  axis(name, more, less) { const v = (this.held(more) ? 1 : 0) - (this.held(less) ? 1 : 0) + (this.active && this.pad ? this.pad[name] : 0); return Math.max(-1, Math.min(1, v)); }

  // Called once per simulation tick.
  sample() {
    const cmd = {
      seq: ++this.seq,
      forward: this.axis('forward', 'forward', 'back'),
      right: this.axis('right', 'right', 'left'),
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
      lay: !!this.queued.lay,
      blow: !!this.queued.blow,
      fire: this.active && (this.firing || !!this.queued.fire) && !this.cursor,
      aim: this.active && this.aiming && !this.cursor,
      slot: this.slot,
      emote: this.queued.emote || 0,
    };
    this.forget();
    return cmd;
  }
}
