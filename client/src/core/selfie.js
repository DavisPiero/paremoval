// While you do an emote the camera swings out of your helmet and round to the front, so you can
// see yourself. The mouse goes round you; your body stays put. Anything else you do brings you back.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (t) => t * t * (3 - 2 * t), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const FAR = 2.7, HIGH = 1.0, IN = 0.55, OUT = 0.35; // m away, m up (what it looks at), s out, s back
// Where it would like to stand, best first: a little to the side of straight in front.
const SIDES = [2.8, -2.8, 2.2, -2.2, 1.5, -1.5, 0.6, -0.6];

export function createSelfie() {
  const dirOf = (yaw, pitch) => { const c = Math.cos(pitch); return { x: Math.sin(yaw) * c, y: -Math.sin(pitch), z: Math.cos(yaw) * c }; }; // from what it looks at, back to the camera
  let t = 0, side = 0, far = 0;
  return {
    on: false, yaw: 0, pitch: 0,
    get k() { return t; },
    get far() { return far; }, // m the camera is from you now
    reset() { this.on = false; t = far = 0; },
    start(sim, s, input) {
      this.on = true; this.yaw = input.yaw; this.pitch = input.pitch;
      const from = { x: s.x, y: s.y + HIGH, z: s.z }, room = SIDES.map((a) => sim.ray(from, dirOf(this.yaw + a, -0.1), FAR + 0.3));
      const good = room.findIndex((d) => d > 2.4); side = SIDES[good >= 0 ? good : room.indexOf(Math.max(...room))];
    },
    stop(input) { this.on = false; side += wrap(input.yaw - this.yaw); input.yaw = this.yaw; input.pitch = this.pitch; },
    // Once a frame, after the camera has been put at your eyes. feet: where you stand.
    apply(dt, camera, sim, feet, input) {
      t = clamp(t + (this.on ? dt / IN : -dt / OUT), 0, 1);
      if (!t) { far = 0; return; }
      const k = smooth(t), { position: p, rotation: a } = camera, yaw = (this.on ? this.yaw + (side + wrap(input.yaw - this.yaw)) * k : a.y + wrap(side) * k), pitch = (this.on ? this.pitch : a.x) * (1 - k) + clamp(-0.1 + (this.on ? input.pitch - this.pitch : 0), -1.1, 0.5) * k;
      const x = p.x + (feet.x - p.x) * k, y = p.y + (feet.y + HIGH - p.y) * k, z = p.z + (feet.z - p.z) * k, d = dirOf(yaw, pitch), want = FAR * k;
      const free = Math.max(0.05, sim.ray({ x, y, z }, d, want + 0.3) - 0.25), now = Math.min(want, free);
      far = now < far || t < 1 ? now : far + (now - far) * (1 - Math.exp(-6 * dt)); // in at once, out gently
      p.set(x + d.x * far, y + d.y * far, z + d.z * far); a.set(pitch, yaw, a.z * (1 - k));
      camera.fov += (58 - camera.fov) * k; camera.updateProjectionMatrix();
    },
  };
}
