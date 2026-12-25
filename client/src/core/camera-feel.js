// Turns the simulation's state into how the camera moves: eye height, landing
// dip, tilt and a widening view at speed. Only looks; never changes the game.
import { PLAYER } from '../../../shared/constants/game.js';

const BASE_FOV = 75;
const ease = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));

export class CameraFeel {
  constructor(state) {
    this.eye = PLAYER.eyeHeight;
    this.fov = BASE_FOV;
    this.roll = 0;
    this.dip = 0;
    this.dipSpeed = 0;
    this.bobPhase = 0;
    this.bob = 0;
    this.landings = state.landings;
    this.wallJumps = state.wallJumps;
  }

  update(s, yaw, dt) {
    dt = Math.min(dt, 0.05);
    const speed = Math.hypot(s.vx, s.vz);
    // Sideways speed as seen by the player: + is to the right.
    const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);

    this.eye = ease(this.eye, s.crouched ? PLAYER.crouchEyeHeight : PLAYER.eyeHeight, 16, dt);

    if (s.landings !== this.landings) {
      this.landings = s.landings;
      this.dipSpeed -= Math.min(1.6, Math.max(0, s.landedSpeed - 2) * 0.22);
    }
    // A damped spring: knees bend, then straighten.
    this.dipSpeed += (-140 * this.dip - 20 * this.dipSpeed) * dt;
    this.dip += this.dipSpeed * dt;

    if (s.wallJumps !== this.wallJumps) {
      this.wallJumps = s.wallJumps;
      this.roll -= (s.wallNX * rightX + s.wallNZ * rightZ) * 0.09;
    }
    const side = (s.vx * rightX + s.vz * rightZ) / PLAYER.sprintSpeed;
    let lean = -side * 0.012;
    if (s.mode === 'slide') lean -= 0.05;
    this.roll = ease(this.roll, lean, 8, dt);

    const fast = Math.max(0, speed - PLAYER.walkSpeed) / (PLAYER.maxSpeed - PLAYER.walkSpeed);
    this.fov = ease(this.fov, BASE_FOV + 12 * Math.min(1, fast), 7, dt);

    const walking = s.grounded && s.mode === 'walk' && speed > 0.5;
    if (walking) this.bobPhase += speed * dt * 1.7;
    this.bob = ease(this.bob, walking ? 0.022 * Math.min(1.4, speed / PLAYER.walkSpeed) : 0, 10, dt);
  }

  apply(camera, x, feetY, z, yaw, pitch) {
    camera.position.set(x, feetY + Math.max(0.25, this.eye + this.dip + Math.sin(this.bobPhase * 2) * this.bob), z);
    camera.rotation.set(pitch, yaw, this.roll);
    if (Math.abs(camera.fov - this.fov) > 0.01) {
      camera.fov = this.fov;
      camera.updateProjectionMatrix();
    }
  }
}
