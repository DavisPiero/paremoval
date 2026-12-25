// The hazmat man: fat belly, chubby hooded head, tiny arms, and everything wobbles.
// Built from simple solids. The wobble is a handful of springs driven by how he moves;
// it is for looks only and never touches the game.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PLAYER } from '../../../shared/constants/game.js';
import { COLORS } from '../../../shared/net/protocol.js';
import { part } from './parts.js';
import { getTextures } from './textures.js';

const SUIT = 0xffffff; // takes the player's colour
const RUBBER = 0x24221f, TAPE = 0xc9c4b0, GLASS = 0x10140f, FACE = 0xe8b48c, STEEL = 0x8b9490, LAMP = 0xb8683a;
const HIP = 0.36, NECK = 1.06, SHOULDER = 0.92;
const ease = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
const ball = (detail = 3) => new THREE.IcosahedronGeometry(1, detail);
const tube = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);

// Faces -Z, like the camera. Each piece is made around its own joint.
function pieces() {
  const torso = mergeGeometries([
    part(ball(4), SUIT, [0, 0.27, -0.03], [0, 0, 0], [0.41, 0.38, 0.4]),      // the belly
    part(ball(3), SUIT, [0, 0.52, 0], [0, 0, 0], [0.31, 0.24, 0.27]),         // chest
    part(tube(0.4, 0.41, 0.07, 20), RUBBER, [0, 0.13, -0.02], [0.05, 0, 0]),  // belt, losing the fight
    part(new THREE.BoxGeometry(0.12, 0.09, 0.03), STEEL, [0, 0.13, -0.42]),
    part(new THREE.BoxGeometry(0.03, 0.42, 0.012), TAPE, [0.0, 0.43, -0.36], [0.42, 0, 0]), // zip
    part(new THREE.BoxGeometry(0.19, 0.045, 0.02), TAPE, [0.2, 0.33, -0.365], [0.05, -0.5, 0.7]), // patched with tape
    part(new THREE.BoxGeometry(0.19, 0.045, 0.02), TAPE, [0.2, 0.33, -0.368], [0.05, -0.5, -0.7]),
    part(tube(0.1, 0.1, 0.42), STEEL, [0.11, 0.45, 0.33]),                    // air tanks
    part(tube(0.1, 0.1, 0.42), STEEL, [-0.11, 0.45, 0.33]),
    part(ball(2), STEEL, [0.11, 0.66, 0.33], [0, 0, 0], [0.1, 0.07, 0.1]),
    part(ball(2), STEEL, [-0.11, 0.66, 0.33], [0, 0, 0], [0.1, 0.07, 0.1]),
  ]);
  const head = mergeGeometries([
    part(ball(4), SUIT, [0, 0.24, 0], [0, 0, 0], [0.3, 0.29, 0.29]),          // hood
    part(ball(3), SUIT, [0, 0.05, 0.01], [0, 0, 0], [0.27, 0.13, 0.25]),      // chins
    part(ball(3), RUBBER, [0, 0.27, -0.12], [0, 0, 0], [0.235, 0.185, 0.19]), // visor rim
    part(ball(3), FACE, [0, 0.265, -0.14], [0, 0, 0], [0.205, 0.155, 0.19]),  // the poor man inside
    part(ball(2), GLASS, [0.075, 0.3, -0.322], [0, 0, 0], [0.018, 0.026, 0.012]), // eyes: slightly too far apart
    part(ball(2), GLASS, [-0.08, 0.295, -0.32], [0, 0, 0], [0.018, 0.026, 0.012]),
    part(new THREE.BoxGeometry(0.07, 0.012, 0.012), RUBBER, [0.078, 0.35, -0.31], [0, -0.2, -0.3]), // worried
    part(new THREE.BoxGeometry(0.07, 0.012, 0.012), RUBBER, [-0.083, 0.345, -0.31], [0, 0.2, 0.3]),
    part(tube(0.075, 0.095, 0.1), RUBBER, [0, 0.15, -0.3], [-1.35, 0, 0]),    // respirator
    part(tube(0.055, 0.055, 0.06), TAPE, [0.105, 0.13, -0.28], [-1.3, 0, -0.7]),
    part(tube(0.055, 0.055, 0.06), TAPE, [-0.105, 0.13, -0.28], [-1.3, 0, 0.7]),
  ]);
  const arm = (side) => mergeGeometries([
    part(new THREE.CapsuleGeometry(0.082, 0.13, 4, 10), SUIT, [0, -0.1, 0]),
    part(tube(0.075, 0.07, 0.035), TAPE, [0, -0.2, 0]),
    part(ball(2), RUBBER, [0, -0.265, 0], [0, 0, 0], [0.07, 0.08, 0.075]),
    part(ball(1), RUBBER, [-side * 0.05, -0.25, -0.045], [0, 0, 0], [0.028, 0.045, 0.028]),
    ...(side > 0 ? [
      part(tube(0.032, 0.032, 0.18), RUBBER, [0, -0.29, -0.09], [-Math.PI / 2, 0, 0]),
      part(tube(0.062, 0.036, 0.07), LAMP, [0, -0.29, -0.2], [-Math.PI / 2, 0, 0]),
    ] : []),
  ]);
  const leg = mergeGeometries([
    part(new THREE.CapsuleGeometry(0.135, 0.1, 4, 10), SUIT, [0, -0.1, 0]),
    part(tube(0.12, 0.13, 0.1), RUBBER, [0, -0.25, 0]),
    part(ball(2), RUBBER, [0, -0.3, -0.05], [0, 0, 0], [0.115, 0.075, 0.18]),
  ]);
  return { torso, head, armR: arm(1), armL: arm(-1), leg };
}
let shared = null;

// The same pencil strokes as the walls, thicker where it is dark.
function suitMaterial(color, textures) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, map: textures.fabric });
  const suit = new THREE.Color(color);
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { tStrokes: { value: textures.strokes }, uSuit: { value: suit } });
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tStrokes; uniform vec3 uSuit;')
      .replace('#include <color_fragment>', `float isSuit = step(0.99, min(vColor.r, min(vColor.g, vColor.b)));
        diffuseColor.rgb = mix(vec3(0.5), diffuseColor.rgb, 0.3) * mix(vColor.rgb, uSuit, isSuit) * 0.62; // the cloth's stains, only faintly
        diffuseColor.rgb *= mix(0.72, 1.08, smoothstep(0.1, 0.9, texture2D(tStrokes, vMapUv * 0.09).b));`)
      .replace('#include <opaque_fragment>', `float lum = dot(outgoingLight, vec3(0.3, 0.6, 0.1));
        vec2 strokes = texture2D(tStrokes, vMapUv * 0.45).rg;
        outgoingLight *= mix(1.0, 0.45 + 0.65 * strokes.r, 1.0 - smoothstep(0.02, 0.42, lum));
        outgoingLight *= mix(1.0, 0.45 + 0.65 * strokes.g, 1.0 - smoothstep(0.0, 0.10, lum));
        outgoingLight *= mix(0.74, 1.06, texture2D(tStrokes, vMapUv * 0.3).r); // hatched even in full light
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'hazmat';
  m.recolor = (c) => suit.set(c);
  return m;
}

// A name over the head. Hidden by walls like anything else, so it gives nothing away.
function nameTag(name) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 48;
  const g = canvas.getContext('2d');
  g.font = '600 30px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(232, 224, 200, 0.85)';
  g.fillText(name, 128, 25, 250);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthWrite: false, opacity: 0.8, color: 0xb0b0b0 }));
  tag.scale.set(0.8, 0.15, 1);
  return tag;
}

// A spring that chases a target and overshoots: that is all jiggle is.
class Spring {
  constructor(stiff, damp, most) { this.v = 0; this.x = 0; this.stiff = stiff; this.damp = damp; this.most = most; }
  step(target, dt) {
    this.v += (this.stiff * (target - this.x) - this.damp * this.v) * dt;
    this.x = Math.max(-this.most, Math.min(this.most, this.x + this.v * dt));
    return this.x;
  }
}

export function createHazmat({ name, color }, preset) {
  shared ||= pieces();
  const material = suitMaterial(COLORS[color], getTextures(preset));
  const make = (g) => { const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; return m; };
  const root = new THREE.Group(), body = new THREE.Group(); // root: place and heading. body: lean, squash.
  const torso = make(shared.torso), head = make(shared.head), armR = make(shared.armR), armL = make(shared.armL), legR = make(shared.leg), legL = make(shared.leg);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.056, 16).rotateY(Math.PI).translate(0, 0, 0), new THREE.MeshBasicMaterial({ color: 0xfff0c8 }));
  lens.position.set(0, -0.29, -0.238);
  armR.add(lens);
  torso.position.y = HIP;
  legR.position.set(0.17, HIP, 0); legL.position.set(-0.17, HIP, 0);
  body.add(torso, head, armR, armL, legR, legL);
  root.add(body);
  const tag = nameTag(name);
  root.add(tag);

  const jig = { up: new Spring(260, 9, 0.3), fwd: new Spring(190, 7, 0.3), side: new Spring(190, 7, 0.3), nodF: new Spring(150, 9, 0.5), nodS: new Spring(150, 9, 0.5), flap: new Spring(110, 8, 1.8) };
  let heading = null, stride = 0, crouch = 0, slide = 0, climb = 0, air = 0, walk = 0, landings = null, last = null;

  return {
    root, material,
    // s: what the server says about him. dt in seconds.
    update(s, dt) {
      dt = Math.min(dt, 0.04);
      if (heading === null) { heading = s.yaw; landings = s.landings; last = s; }
      let turn = (s.yaw - heading) % (Math.PI * 2);
      if (turn > Math.PI) turn -= Math.PI * 2; else if (turn < -Math.PI) turn += Math.PI * 2;
      heading += turn * (1 - Math.exp(-9 * dt)); // the belly follows the eyes, late
      const cos = Math.cos(heading), sin = Math.sin(heading);
      const speed = Math.hypot(s.vx, s.vz), ahead = -s.vx * sin - s.vz * cos, across = s.vx * cos - s.vz * sin;
      // How hard he is being shoved about, in his own directions.
      const ax = (s.vx - last.vx) / dt, ay = (s.vy - last.vy) / dt, az = (s.vz - last.vz) / dt;
      const push = (v) => Math.max(-60, Math.min(60, v));
      last = s;

      crouch = ease(crouch, s.crouched && s.mode !== 'slide' ? 1 : 0, 14, dt);
      slide = ease(slide, s.mode === 'slide' ? 1 : 0, 13, dt);
      climb = ease(climb, s.mode === 'climb' ? 1 : 0, 16, dt);
      air = ease(air, !s.grounded && s.mode === 'walk' ? 1 : 0, 10, dt);
      walk = ease(walk, s.grounded && s.mode === 'walk' ? Math.min(1, speed / 4) : 0, 10, dt);
      stride += (1.5 + speed * 0.3) * Math.PI * dt * (speed > 0.3 ? 1 : 0);
      if (s.landings !== landings) { landings = s.landings; jig.up.v -= Math.min(4.5, s.landedSpeed * 0.42); }

      const step = Math.sin(stride), bounce = Math.abs(Math.cos(stride));
      if (dt > 0) {
        jig.up.step(-push(ay) * 0.0012 + (bounce - 0.5) * 0.09 * walk, dt);
        jig.fwd.step(push(ax * sin + az * cos) * 0.004, dt);
        jig.side.step(-push(ax * cos - az * sin) * 0.004 + step * 0.07 * walk, dt);
        jig.nodF.step(-push(ax * sin + az * cos) * 0.008 + bounce * 0.08 * walk, dt);
        jig.nodS.step(turn * 0.35 - step * 0.1 * walk, dt);
        jig.flap.step(air * 1.5 + Math.max(0, -s.vy) * 0.05, dt);
      }
      const squash = Math.max(-0.35, Math.min(0.3, jig.up.x)), wide = 1 / Math.sqrt(1 + squash);

      root.position.set(s.x, s.y, s.z);
      root.rotation.y = heading;
      const tall = 1 - 0.5 * crouch;
      body.scale.set((1 + 0.14 * crouch) * wide, tall * (1 + squash * 0.7), (1 + 0.14 * crouch) * wide);
      body.position.set(0, bounce * 0.05 * walk + slide * 0.02, slide * 0.32);
      body.rotation.set(slide * 1.2 - (ahead / PLAYER.maxSpeed) * 0.22 * (1 - slide) - climb * 0.25, 0, step * 0.075 * walk - (across / PLAYER.maxSpeed) * 0.25);

      torso.position.set(jig.side.x * 0.25, HIP, jig.fwd.x * 0.25);
      torso.scale.set(1 - squash * 0.35 + Math.abs(jig.side.x) * 0.3, 1 + squash * 0.5, 1 - squash * 0.5 + jig.fwd.x * -0.5);
      torso.rotation.set(jig.fwd.x * 0.5, 0, jig.side.x * 0.7);

      head.position.set(jig.side.x * 0.5, NECK + squash * 0.22, jig.fwd.x * 0.4);
      head.rotation.set(s.pitch * 0.75 * (1 - slide * 0.4) + jig.nodF.x - slide * 0.85, turn * 0.8, jig.nodS.x, 'YXZ');

      // Right arm: holds the torch at what he looks at. Left arm: along for the ride.
      const reach = s.light ? 1 : 0.35;
      armR.position.set(0.33 + jig.side.x * 0.2, SHOULDER + squash * 0.15, -0.06);
      armR.rotation.set((s.pitch * 0.9 + 0.12 * step * walk) * reach + climb * 1.4 - slide * 1.0 * reach, turn * 0.7 * reach, 0.16 + jig.flap.x * 0.25, 'YXZ');
      armL.position.set(-0.34 + jig.side.x * 0.2, SHOULDER + squash * 0.15, 0);
      armL.rotation.set(-step * 0.95 * walk + climb * 2.6 + slide * 0.7 + jig.nodF.x, 0, -0.35 - Math.abs(jig.flap.x) - slide * 0.9 + climb * 0.4);

      const kick = climb * Math.sin(s.climb * 18) * 0.7;
      legR.rotation.set(step * 0.85 * walk + slide * 0.35 + air * 0.45 + kick, 0, 0.05 + slide * 0.18);
      legL.rotation.set(-step * 0.85 * walk + slide * 0.1 - air * 0.35 - kick, 0, -0.05 - slide * 0.25);
      lens.visible = s.light;
      tag.position.set(0, (1.62 + 0.2) * (tall * (1 - slide * 0.35)) + 0.05, 0);
    },
    dispose() { root.removeFromParent(); material.dispose(); lens.geometry.dispose(); lens.material.dispose(); tag.material.map.dispose(); tag.material.dispose(); },
  };
}
