// Turns the simulation's state into how the camera moves: footsteps, breathing, landing
// dip, slide tilt, the pull of a mantle and a widening view at speed. Only looks; never
// changes the game.
import { PLAYER } from '../../../shared/constants/game.js';

const BASE_FOV = 75;
const SLIDE_TILT = 0.105;  // radians (6 degrees)
// How far each footstep moves the head, at a walk and at a sprint.
const STEP = { up: [0.034, 0.062], side: [0.02, 0.036], roll: [0.0045, 0.0105], nod: [0.0035, 0.0085] };
const ease = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
const mix = ([a, b], k) => a + (b - a) * k;

export class CameraFeel {
  constructor(state) {
    this.eye = PLAYER.eyeHeight;
    this.fov = BASE_FOV;
    this.lean = 0;         // roll from strafing and sliding
    this.dip = 0;          // knees bending on landing
    this.dipSpeed = 0;
    this.stride = 0;       // radians; one footfall every PI
    this.walk = 0;         // 0 still .. 1 moving: how much of the footstep motion shows
    this.run = 0;          // 0 walk .. 1 sprint
    this.breath = 0;
    this.slideSide = 1;
    this.sliding = false;
    this.climb = 0;
    this.stairs = 0;       // smooths the pop of walking up a step
    this.lastY = null;
    this.landings = state.landings;
  }

  update(s, yaw, dt) {
    dt = Math.min(dt, 0.05);
    const speed = Math.hypot(s.vx, s.vz);
    // Sideways speed as seen by the player: + is to the right.
    const side = (s.vx * Math.cos(yaw) - s.vz * Math.sin(yaw)) / PLAYER.sprintSpeed;
    this.eye = ease(this.eye, s.crouched ? PLAYER.crouchEyeHeight : PLAYER.eyeHeight, s.mode === 'slide' ? 20 : 14, dt);

    if (s.landings !== this.landings) {
      this.landings = s.landings;
      this.dipSpeed -= Math.min(2.6, Math.max(0, s.landedSpeed - 2) * 0.24);
    }
    // A damped spring: knees bend, then straighten.
    this.dipSpeed += (-150 * this.dip - 19 * this.dipSpeed) * dt;
    this.dip = Math.max(-0.4, this.dip + this.dipSpeed * dt);

    // Tilt: into the slide, to whichever side you are drifting, and a little when strafing.
    if (s.mode === 'slide' && !this.sliding) this.slideSide = side < -0.15 ? -1 : 1;
    this.sliding = s.mode === 'slide';
    const lean = -side * 0.016 - (this.sliding ? this.slideSide * SLIDE_TILT : 0);
    this.lean = ease(this.lean, lean, this.sliding ? 11 : 8, dt);

    const fast = Math.max(0, speed - PLAYER.walkSpeed) / (PLAYER.maxSpeed - PLAYER.walkSpeed);
    this.fov = ease(this.fov, BASE_FOV + 12 * Math.min(1, fast), 7, dt);

    // Footsteps follow the ground covered: longer, harder strides at a sprint.
    const walking = s.grounded && s.mode === 'walk' && speed > 0.4;
    this.walk = ease(this.walk, walking ? Math.min(1, speed / 3) : 0, walking ? 9 : 7, dt);
    this.run = ease(this.run, Math.min(1, Math.max(0, (speed - PLAYER.walkSpeed) / (PLAYER.sprintSpeed - PLAYER.walkSpeed))), 6, dt);
    if (walking) this.stride += (1.35 + speed * 0.23) * Math.PI * dt;
    this.breath += dt * (1.3 + this.run * 2.2);
    this.climb = ease(this.climb, s.mode === 'climb' ? Math.sin(Math.min(1, s.climb) * Math.PI) : 0, 16, dt);
    this.stairs = ease(this.stairs, 0, 13, dt);
    this.dt = dt;
    this.grounded = s.grounded;
  }

  apply(camera, x, feetY, z, yaw, pitch) {
    // A stair lifts the body in one step; let the head follow a moment later.
    const rise = this.lastY === null ? 0 : feetY - this.lastY;
    if (this.grounded && Math.abs(rise) > 3.2 * this.dt && Math.abs(rise) < 0.4) this.stairs -= rise;
    this.stairs = Math.max(-0.35, Math.min(0.35, this.stairs));
    this.lastY = feetY;

    const w = this.walk, swing = Math.sin(this.stride), fall = Math.cos(this.stride * 2);
    // Down fast as the foot lands, up slowly as you push off.
    const up = (Math.abs(swing) ** 1.3 - 0.6) * mix(STEP.up, this.run) * w;
    const sway = swing * mix(STEP.side, this.run) * w;
    const breath = Math.sin(this.breath) * 0.0045 * (1 - w * 0.6);
    const eye = this.eye + this.dip + this.stairs + up * (this.eye / PLAYER.eyeHeight) + breath;
    camera.position.set(x + Math.cos(yaw) * sway, feetY + Math.max(0.25, eye), z - Math.sin(yaw) * sway);
    camera.rotation.set(
      pitch + fall * mix(STEP.nod, this.run) * w + this.dip * 0.22 - this.climb * 0.1 + Math.sin(this.breath * 0.5) * 0.0012,
      yaw + swing * 0.0022 * w,
      this.lean - swing * mix(STEP.roll, this.run) * w + this.climb * 0.035,
    );
    if (Math.abs(camera.fov - this.fov) > 0.01) {
      camera.fov = this.fov;
      camera.updateProjectionMatrix();
    }
  }
}
