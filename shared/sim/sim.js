// The game simulation: physics world, level colliders and players.
// No Three.js, no DOM, no network. The client runs it for single-player and
// prediction; the server will run the same code as the authority.
import { PLAYER } from '../constants/game.js';
import { sanitizeInput, emptyInput } from '../schemas/input.js';
import { eulerToQuat } from './math.js';
import { createPlayerBody, stepPlayer, feetY } from './player-move.js';

export class Sim {
  constructor(R, level) {
    this.R = R;
    this.level = level;
    this.tick = 0;
    this.world = new R.World({ x: 0, y: 0, z: 0 }); // players do their own gravity
    this.world.timestep = 1 / 60;
    this.players = new Map();
    this.inputs = new Map();

    for (const box of level.boxes) {
      const [w, h, d] = box.size;
      const q = eulerToQuat(...(box.rot || [0, 0, 0]));
      const desc = R.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
        .setTranslation(...box.pos)
        .setRotation(q);
      this.world.createCollider(desc);
    }

    this.controller = this.world.createCharacterController(0.02);
    this.controller.enableAutostep(PLAYER.stepHeight, 0.2, false);
    this.controller.enableSnapToGround(0.3);
    this.controller.setMaxSlopeClimbAngle((PLAYER.maxSlope * Math.PI) / 180);
    this.controller.setSlideEnabled(true);
  }

  addPlayer(id, spawn = this.level.spawn) {
    const p = createPlayerBody(this.R, this.world, spawn);
    this.players.set(id, p);
    this.inputs.set(id, emptyInput());
    this.world.step(); // place the new body before its first move
    return p;
  }

  removePlayer(id) {
    const p = this.players.get(id);
    if (!p) return;
    this.world.removeRigidBody(p.body);
    this.players.delete(id);
    this.inputs.delete(id);
  }

  setInput(id, raw) {
    if (this.players.has(id)) this.inputs.set(id, sanitizeInput(raw));
  }

  step() {
    for (const [id, p] of this.players) stepPlayer(this, p, this.inputs.get(id));
    this.world.step();
    this.tick++;
  }

  // Metres to the level surface this player is looking at (at most `max`).
  lookDistance(id, max) {
    const p = this.players.get(id), t = p.body.translation(), c = Math.cos(p.pitch);
    const eye = { x: t.x, y: feetY(p) + (p.crouched ? PLAYER.crouchEyeHeight : PLAYER.eyeHeight), z: t.z };
    const dir = { x: -Math.sin(p.yaw) * c, y: Math.sin(p.pitch), z: -Math.cos(p.yaw) * c };
    const hit = this.world.castRay(new this.R.Ray(eye, dir), max, true, this.R.QueryFilterFlags.ONLY_FIXED);
    return hit ? hit.timeOfImpact : max;
  }

  // Feet position, which is what gets sent over the network later.
  playerState(id) {
    const p = this.players.get(id);
    const t = p.body.translation();
    return {
      x: t.x, y: feetY(p), z: t.z,
      vx: p.vel.x, vy: p.vel.y, vz: p.vel.z,
      yaw: p.yaw, pitch: p.pitch,
      grounded: p.grounded, landedSpeed: p.landedSpeed, landings: p.landings,
      mode: p.mode, crouched: p.crouched, light: p.light,
      wallJumps: p.wallJumps, wallNX: p.wallN ? p.wallN.x : 0, wallNZ: p.wallN ? p.wallN.z : 0,
      seq: p.lastSeq,
    };
  }
}
