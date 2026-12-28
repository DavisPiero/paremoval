// The game simulation: level colliders, doors and players.
// No Three.js, no DOM, no network. The client runs it for single-player and
// prediction; the server runs the same code as the authority.
import { PLAYER } from '../constants/game.js';
import { sanitizeInput, emptyInput } from '../schemas/input.js';
import { eulerToQuat } from './math.js';
import { createLeaves, rayLeaves, stepLeaves } from './doors.js';
import { foamRay } from './foam.js';
import { shutterBox, vaultDoor } from '../levels/cameras.js';
import { createPlayer, stepPlayer } from './player-move.js';

export class Sim {
  constructor(R, level) {
    this.R = R;
    this.level = level;
    this.tick = 0;
    this.world = new R.World({ x: 0, y: 0, z: 0 }); // players do their own gravity
    this.players = new Map();
    this.inputs = new Map();
    this.leaves = createLeaves(level); // swinging doors
    this.foam = []; // plugs in doorways, the same list as the view's (foam.js)
    this.gate = level.lift ? { x: level.lift.spawn[0], z: level.lift.z0, shut: false } : null; // the elevator's

    for (const box of level.boxes) {
      const [w, h, d] = box.size;
      const q = eulerToQuat(...(box.rot || [0, 0, 0]));
      this.world.createCollider(R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(...box.pos).setRotation(q));
    }

    this.controller = this.world.createCharacterController(0.02);
    this.controller.enableAutostep(PLAYER.stepHeight, 0.2, false);
    this.controller.enableSnapToGround(0.3);
    this.controller.setMaxSlopeClimbAngle((PLAYER.maxSlope * Math.PI) / 180);
    this.controller.setSlideEnabled(true);

    // One capsule does the measuring for every player in turn. Players pass through
    // each other, so it never needs to know where the others are.
    this.probe = this.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -50, 0));
    this.probeCollider = this.world.createCollider(R.ColliderDesc.capsule(PLAYER.halfHeight, PLAYER.radius), this.probe);
    this.standShape = new R.Capsule(PLAYER.halfHeight, PLAYER.radius - 0.03);
    this.crouchShape = new R.Capsule(PLAYER.crouchHalfHeight, PLAYER.radius - 0.03);
    if (level.secret) this.locks = this.world.createCollider(R.ColliderDesc.cuboid(...level.secret.solid.size.map((v) => v / 2)).setTranslation(...level.secret.solid.pos)); // the locked room's door
    if (level.eyes) { // the arcade's shutters (up) and the door of its vault (shut): cameras.js
      const box = ({ pos, size }) => this.world.createCollider(R.ColliderDesc.cuboid(...size.map((v) => v / 2)).setTranslation(...pos));
      this.blinds = level.eyes.shutters.map((s) => { const c = box(shutterBox(s)); c.setEnabled(false); return { c, rooms: s.rooms }; }); this.vault = box(vaultDoor(level.eyes.vault));
    }
    this.world.step(); // the level never moves, so its search tree is built once, here
  }

  // The locked room (levels/secret.js): shut until somebody opens it, and then open for good.
  get locked() { return !!this.locks?.isEnabled(); }
  lock() { if (this.locks && !this.locked) { this.locks.setEnabled(true); this.world.step(); } }
  unlock() { if (this.locked) { this.locks.setEnabled(false); this.world.step(); } }

  // The arcade: the shutters of these rooms are down, all others up. And the vault, once it is open.
  shutters(rooms) { let news = false; for (const { c, rooms: r } of this.blinds || []) { const down = r.some((id) => rooms.includes(id)); if (c.isEnabled() !== down) { c.setEnabled(down); news = true; } } if (news) this.world.step(); }
  openVault() { if (this.vault?.isEnabled()) { this.vault.setEnabled(false); this.world.step(); } }

  addPlayer(id, spawn = this.level.spawn) {
    const p = createPlayer(spawn, this.level.spawnYaw);
    this.players.set(id, p);
    this.inputs.set(id, emptyInput());
    return p;
  }

  removePlayer(id) {
    this.players.delete(id);
    this.inputs.delete(id);
  }

  setInput(id, raw) {
    if (this.players.has(id)) this.inputs.set(id, sanitizeInput(raw));
  }

  // How much of a move the walls and floors allow for this player's body.
  sweep(p, move) {
    const half = p.crouched ? PLAYER.crouchHalfHeight : PLAYER.halfHeight;
    if (this.probeHalf !== half) { this.probeCollider.setHalfHeight(half); this.probeHalf = half; }
    this.probe.setTranslation({ x: p.pos.x, y: p.pos.y + half + PLAYER.radius, z: p.pos.z }, false);
    this.world.propagateModifiedBodyPositionsToColliders();
    this.controller.computeColliderMovement(this.probeCollider, move, this.R.QueryFilterFlags.ONLY_FIXED);
    return this.controller.computedMovement();
  }

  // One player, one input. The server calls this once per input it receives.
  stepOne(id, input) { stepPlayer(this, this.players.get(id), input); }

  stepDoors() { stepLeaves(this.leaves); this.tick++; }

  step() {
    for (const id of this.players.keys()) this.stepOne(id, this.inputs.get(id));
    this.stepDoors();
  }

  // Metres to the surface or door this player is looking at (at most `max`).
  lookDistance(id, max) {
    const p = this.players.get(id);
    return this.reach({ ...p.pos, yaw: p.yaw, pitch: p.pitch, crouched: p.crouched }, max);
  }
  reach(p, max) {
    const c = Math.cos(p.pitch);
    const eye = { x: p.x, y: p.y + (p.crouched ? PLAYER.crouchEyeHeight : PLAYER.eyeHeight), z: p.z };
    const dir = { x: -Math.sin(p.yaw) * c, y: Math.sin(p.pitch), z: -Math.cos(p.yaw) * c };
    return this.ray(eye, dir, max);
  }
  // Metres from a point, along a direction, to the first wall or door.
  ray(from, dir, max) {
    const hit = this.world.castRay(new this.R.Ray(from, dir), max, true, this.R.QueryFilterFlags.ONLY_FIXED);
    return foamRay(this.foam, from, dir, rayLeaves(this.leaves, from, dir, hit ? hit.timeOfImpact : max));
  }

  // What others need to see of a player, and what the camera needs of your own.
  playerState(id) {
    const p = this.players.get(id);
    return {
      x: p.pos.x, y: p.pos.y, z: p.pos.z,
      vx: p.vel.x, vy: p.vel.y, vz: p.vel.z,
      yaw: p.yaw, pitch: p.pitch,
      grounded: p.grounded, landedSpeed: p.landedSpeed, landings: p.landings,
      mode: p.mode, crouched: p.crouched,
      climb: p.climb ? p.climb.time / p.climb.duration : 0,
      hide: p.hide, out: p.out, zapping: p.zapping, health: p.health, hurt: this.tick - p.hitTick < 55, weak: p.health < 35, battery: p.battery, pushing: !!p.push, aimed: p.aimed, carried: !!p.carriedBy, carrying: !!p.carries, wind: p.wind, push: p.push, arm: p.arm, wait: p.wait, spin: p.spin, flat: p.flat, masked: p.masked, rest: p.rest, dig: p.dig, ride: p.ride, sled: p.sled, snow: p.snow, charge: p.charge, hops: p.hops, hop: p.sinceHop < 0.3 ? p.wall : null, emote: p.emote, vault: !!p.climb?.vault, rise: p.climb?.rise || 0,
      seq: p.lastSeq,
    };
  }

  dispose() { this.world.free(); }
}
