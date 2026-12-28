// Turns the simulation's state into how the camera moves: footsteps, breathing, take-off
// and landing, slide tilt and rattle, the pull of a mantle, the swing of a vault, and a
// widening view at speed. Only looks; never changes the game.
import { PLAYER } from '../../../shared/constants/game.js';

const SLIDE_TILT = 0.17;   // radians (10 degrees)
// How far each footstep moves the head, at a walk and at a sprint.
const STEP = { up: [0.04, 0.095], side: [0.024, 0.062], roll: [0.006, 0.021], nod: [0.004, 0.015] };
const ease = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
const mix = ([a, b], k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Gets knocked and swings back to rest.
class Kick {
  constructor(stiff, damp) { this.stiff = stiff; this.damp = damp; this.x = 0; this.v = 0; }
  step(dt) { this.v += (-this.stiff * this.x - this.damp * this.v) * dt; this.x += this.v * dt; }
}

export class CameraFeel {
  constructor(state) {
    this.eye = PLAYER.eyeHeight;
    this.wide = 75;        // degrees seen when standing still, and how much footsteps move the head (0 to 1): the player's own choice
    this.sway = 1;
    this.held = 0;         // 1: somebody is holding this camera (the camcorder mod)
    this.fov = this.wide;
    this.lean = 0;         // roll from strafing and sliding
    this.knees = new Kick(150, 17);  // bending on landing
    this.nod = new Kick(120, 13);    // pitch: + tips the head back
    this.roll = new Kick(110, 11);
    this.quake = 0;        // 0..1 how hard the world shakes: blows, blasts, big guns
    this.punch = new Kick(260, 22);  // view width: a shot knocks it wider for a moment
    this.stride = 0;       // radians; one footfall every PI
    this.walk = 0;         // 0 still .. 1 moving: how much of the footstep motion shows
    this.run = 0;          // 0 walk .. 1 sprint
    this.breath = 0;
    this.time = 0;
    this.slideSide = 1;
    this.slide = 0;        // 0..1, lingers through a slide jump so the two are one move
    this.fall = 0;
    this.climb = 0;
    this.vault = 0;
    this.side = 1;         // which shoulder leads over a ledge
    this.stairs = 0;       // smooths the pop of walking up a step
    this.out = 0;          // flat on the floor
    this.lastY = null;
    this.landings = state.landings; this.hops = state.hops;
    this.was = state;
  }
  // Something went off. much: 0 to 1; it adds up, and is gone in half a second.
  shake(much, wide = 0) { this.quake = Math.min(1, this.quake + much); this.punch.v += wide; }
  get dip() { return this.knees.x; }

  update(s, yaw, dt) {
    dt = Math.min(dt, 0.05);
    this.time += dt;
    const { was } = this, speed = Math.hypot(s.vx, s.vz), sliding = s.mode === 'slide', climbing = s.mode === 'climb';
    // Sideways speed as seen by the player: + is to the right.
    const side = (s.vx * Math.cos(yaw) - s.vz * Math.sin(yaw)) / PLAYER.sprintSpeed;
    const tucked = s.crouched && !s.grounded && !sliding && !climbing;
    const eye = tucked ? PLAYER.airCrouchEye : s.crouched ? PLAYER.crouchEyeHeight : PLAYER.eyeHeight;
    this.eye = ease(this.eye, eye, sliding ? 17 : tucked ? 7 : 12, dt);

    if (s.landings !== this.landings) {
      this.landings = s.landings;
      const hard = Math.min(1, Math.max(0, s.landedSpeed - 2) / 11);
      this.knees.v -= hard * 3.9;
      this.nod.v -= hard * 1.5;
      this.roll.v += hard * 0.55 * (Math.random() < 0.5 ? -1 : 1);
    }
    if (was.grounded && !s.grounded && s.vy > 3) { // take-off: the body goes first, the head is left behind
      const soft = this.slide > 0.4 ? 0.4 : 1; // out of a slide it is one long movement
      this.knees.v -= 0.75 * soft;
      this.nod.v += 0.95 * soft;
    }
    if (s.hops !== this.hops) { // off a wall: the shoulder that took it dips, the head follows the push
      this.hops = s.hops; const away = s.hop ? s.hop[0] * Math.cos(yaw) - s.hop[1] * Math.sin(yaw) : 0;
      this.roll.v -= away * 1.5; this.nod.v += 0.55; this.knees.v -= 0.6; this.punch.v += 26;
    }
    if (sliding && was.mode !== 'slide') {
      if (this.slide < 0.3) this.slideSide = side < -0.15 ? -1 : 1;
      this.nod.v += 0.7 * (1 - this.slide);
    }
    if (climbing && was.mode !== 'climb') {
      this.side = side < -0.05 ? -1 : side > 0.05 ? 1 : -this.side;
      this.nod.v += s.vault ? -0.5 : 0.9;       // a pull looks up at the ledge, a vault looks over it
    }
    if (!climbing && was.mode === 'climb') this.nod.v -= 0.55;
    for (const k of [this.knees, this.nod, this.roll, this.punch]) k.step(dt);
    this.quake = Math.max(0, this.quake - dt * (1.1 + this.quake * 1.6));
    this.knees.x = clamp(this.knees.x, -0.5, 0.25);

    // The tilt fades slowly in the air, so slide, jump, slide is one curve.
    this.slide = ease(this.slide, sliding ? 1 : tucked ? 0.45 : 0, sliding ? 10 : tucked ? 2.5 : 7, dt);
    const lean = -side * (s.grounded ? 0.03 : 0.045);
    this.lean = ease(this.lean, lean, 8, dt);

    const fast = Math.max(0, speed - PLAYER.walkSpeed) / (PLAYER.maxSpeed - PLAYER.walkSpeed);
    this.fov = ease(this.fov, this.wide + 19 * Math.min(1, fast) + 5 * this.slide, speed > 5 ? 6 : 4.5, dt);

    // Footsteps follow the ground covered: longer, harder strides at a sprint.
    const walking = s.grounded && s.mode === 'walk' && speed > 0.4 && !(s.out > 0);
    this.walk = ease(this.walk, walking ? Math.min(1, speed / 3) : 0, walking ? 9 : 6, dt);
    this.run = ease(this.run, clamp((speed - PLAYER.walkSpeed) / (PLAYER.sprintSpeed - PLAYER.walkSpeed), 0, 1), 6, dt);
    if (walking) this.stride += (1.35 + speed * 0.23) * Math.PI * dt;
    this.breath += dt * (1.3 + this.run * 2.2);
    // Looks a little up while rising, and down at where you will land.
    this.fall = ease(this.fall, s.grounded || climbing ? 0 : clamp(s.vy * 0.0085, -0.13, 0.05), 6, dt);
    const arc = climbing ? Math.sin(Math.min(1, s.climb) * Math.PI) : 0;
    this.climb = ease(this.climb, arc, 18, dt);
    this.vault = ease(this.vault, s.vault ? arc : 0, 18, dt);
    this.out = ease(this.out, s.out > 0 ? 1 : 0, s.out > 0 ? 7 : 12, dt);
    this.stairs = ease(this.stairs, 0, 13, dt);
    this.speed = speed;
    this.dt = dt;
    this.grounded = s.grounded;
    this.was = s;
  }

  apply(camera, x, feetY, z, yaw, pitch) {
    // A stair lifts the body in one step; let the head follow a moment later.
    const rise = this.lastY === null ? 0 : feetY - this.lastY;
    if (this.grounded && Math.abs(rise) > 3.2 * this.dt && Math.abs(rise) < 0.4) this.stairs -= rise;
    this.stairs = clamp(this.stairs, -0.35, 0.35);
    this.lastY = feetY;

    const w = this.walk * this.sway, swing = Math.sin(this.stride), fall = Math.cos(this.stride * 2), { slide, climb, vault, side, time } = this;
    // Down fast as the foot lands, up slowly as you push off.
    const up = (Math.abs(swing) ** 1.3 - 0.6) * mix(STEP.up, this.run) * w;
    // The floor rattling past under you.
    const rattle = this.grounded ? slide * Math.min(1, this.speed / 9) : 0;
    const buzz = (Math.sin(time * 71) + Math.sin(time * 113 + 1)) * 0.5 * rattle;
    const sway = swing * mix(STEP.side, this.run) * w + vault * side * 0.09;
    const breath = Math.sin(this.breath) * 0.005 * (1 - w * 0.6);
    const eye = this.eye + this.knees.x + this.stairs + up * (this.eye / PLAYER.eyeHeight) + breath + buzz * 0.007 - vault * 0.2 - climb * (1 - vault) * 0.1;
    camera.position.set(x + Math.cos(yaw) * sway, feetY + Math.max(0.25, eye * (1 - this.out) + 0.28 * this.out), z - Math.sin(yaw) * sway);
    camera.rotation.set(
      pitch + fall * mix(STEP.nod, this.run) * w + this.nod.x + this.knees.x * 0.2 + this.fall - climb * 0.12 + slide * 0.035 + buzz * 0.0035 + Math.sin(this.breath * 0.5) * 0.0015 + this.out * 0.25,
      yaw + swing * 0.005 * w * (1 + this.run),
      this.lean + this.roll.x - this.slideSide * SLIDE_TILT * slide - swing * mix(STEP.roll, this.run) * w - side * (climb * 0.055 + vault * 0.12) + this.out * 1.25,
    );
    if (this.quake > 0.01) { // three slow waves that never line up, not noise: it reads as weight, and you can still aim
      const k = this.quake ** 1.6;
      camera.position.x += Math.sin(time * 53) * 0.035 * k; camera.position.y += Math.sin(time * 61 + 1) * 0.05 * k;
      camera.rotation.x += Math.sin(time * 47 + 2) * 0.028 * k; camera.rotation.y += Math.sin(time * 39) * 0.02 * k; camera.rotation.z += Math.sin(time * 43 + 4) * 0.045 * k;
    }
    if (this.held) { // a hand that is never still: slow drift, a small tremble, and more of both the faster you go. Mostly a tilt, so aiming stays honest.
      const k = this.held * this.sway * (1 + this.walk * 0.9 + this.run * 1.3), slow = (a, b, c) => Math.sin(time * a + c) * 0.6 + Math.sin(time * b + c * 2.3) * 0.4, fine = (a, c) => Math.sin(time * a + c) * Math.sin(time * a * 0.37 + c);
      camera.rotation.x += (slow(1.1, 2.7, 0) * 0.0055 + fine(17, 1) * 0.0022) * k; camera.rotation.y += (slow(0.8, 2.1, 2) * 0.006 + fine(14, 3) * 0.0022) * k; camera.rotation.z += (slow(0.7, 1.9, 4) * 0.013 + fine(12, 5) * 0.003) * k;
      camera.position.y += slow(1.6, 3.7, 1) * 0.008 * k;
    }
    const wide = this.fov + clamp(this.punch.x, -6, 9);
    if (Math.abs(camera.fov - wide) > 0.01) {
      camera.fov = wide;
      camera.updateProjectionMatrix();
    }
  }
}
