// Your own two hands: the torch on the right (a warm spotlight that trails slightly behind
// the view), the zapper or whatever you carry on the left, and both of them planted on a
// ledge while you climb.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { JOB } from '../../../shared/constants/game.js';
import { GOODS } from '../../../shared/constants/goods.js';
import { COLORS } from '../../../shared/net/protocol.js';
import { boltEnd, createBolt } from './bolt.js';
import { goodsMesh } from './goods.js';
import { rounded, smooth } from './parts.js';
import { getTextures, torchCookie } from './textures.js';

const BEAM = 125;            // brightness of the spotlight
const BOUNCE = 1.5;         // faint light thrown back off whatever the beam hits
const RANGE = 24;           // light fades to nothing here; useful to about 18 m
const HAND = new THREE.Vector3(0.3, -0.25, -0.46); // from the eye: right, up, forward
const LAG = 13;             // how fast the torch catches up with the view (higher = tighter)
const MAX_LAG = 0.2;        // radians it may trail behind

// ---- The models ----

const GLOVE = 0x3f9a5a, CUFF = 0xd8d4c0, SLEEVE = 0xffffff; // the sleeve is repainted in your suit colour
const tube = (r1, r2, len, seg = 20) => new THREE.CylinderGeometry(r1, r2, len, seg);
const finger = (r, len) => new THREE.CapsuleGeometry(r, len, 5, 12);
const ball = (r) => new THREE.SphereGeometry(r, 18, 12);
const lie = [-Math.PI / 2, 0, 0]; // cylinder lying along the view, its top end forward

// Suit parts take the suit's colour, so they are a mesh of their own.
const sleeve = (side) => [
  smooth(tube(0.058, 0.1, 0.6), SLEEVE, [0.19 * side, -0.14, 0.37], [-1.15, 0, 0.5 * side]),
  smooth(new THREE.TorusGeometry(0.062, 0.011, 8, 20), SLEEVE, [0.075 * side, -0.03, 0.155], [0.42, 0.42 * side, 0]),
];
const cuff = (side) => smooth(tube(0.058, 0.054, 0.04), CUFF, [0.05 * side, -0.014, 0.115], [-1.15, 0, 0.5 * side]);
// Back of the hand up: a fat mitt over a handle, fingers curling round, thumb along the top.
const fist = (side) => [
  smooth(ball(0.056), GLOVE, [0.022 * side, 0.012, 0.05], [0, 0, -0.35 * side], [1, 0.86, 1.15]),
  smooth(ball(0.03), GLOVE, [0.02 * side, 0.036, 0], [0, 0, 0], [1, 0.8, 1.2]),
  smooth(finger(0.019, 0.05), GLOVE, [0.012 * side, 0.043, -0.03], [Math.PI / 2 + 0.12, 0, 0.12 * side]),
  ...[-0.012, 0.024, 0.06, 0.093].map((z, i) => smooth(finger(0.0205 - i * 0.001, 0.045), GLOVE, [-0.03 * side, 0.004 - i * 0.002, z], [0, 0, -0.5 * side])),
  cuff(side),
];

function torchModel() {
  const BODY = 0x4d7a70, HEAD = 0xd8862a, DARK = 0x23211f;
  return mergeGeometries([
    smooth(tube(0.036, 0.036, 0.17), BODY, [0, 0, -0.02], lie), smooth(tube(0.041, 0.041, 0.014), DARK, [0, 0, -0.072], lie),
    smooth(tube(0.066, 0.040, 0.055), HEAD, [0, 0, -0.13], lie), smooth(tube(0.070, 0.070, 0.035), HEAD, [0, 0, -0.172], lie),
    smooth(tube(0.074, 0.074, 0.012), DARK, [0, 0, -0.192], lie), smooth(rounded(0.022, 0.014, 0.038, 0.005), 0xe8d060, [0, 0.04, -0.045]),
    ...fist(1),
  ]);
}

// A cattle prod built from a hoover: grip, tank, three brass coils and two prongs.
function zapperModel() {
  const TIN = 0x8a9690, BRASS = 0xc09a3c, DARK = 0x22241f, YELLOW = 0xe0b428;
  return mergeGeometries([
    smooth(rounded(0.05, 0.06, 0.2, 0.018), YELLOW, [0, 0.005, -0.03]), smooth(tube(0.03, 0.036, 0.15), DARK, [0, 0, -0.17], lie),
    smooth(tube(0.034, 0.034, 0.1), TIN, [0, 0.062, -0.05], lie), smooth(ball(0.034), TIN, [0, 0.062, -0.1]), smooth(ball(0.034), TIN, [0, 0.062, 0]),
    ...[0, 1, 2].map((i) => smooth(new THREE.TorusGeometry(0.036, 0.009, 10, 22), BRASS, [0, 0, -0.13 - i * 0.034])),
    ...[-1, 1].map((k) => smooth(tube(0.005, 0.008, 0.1, 10), BRASS, [0.02 * k, 0, -0.28], [-Math.PI / 2, 0, 0.16 * k])),
    ...[-1, 1].map((k) => smooth(ball(0.012), 0xd8ffd0, [0.028 * k, 0, -0.33])),
    ...fist(-1),
  ]);
}

// An open hand, palm down, for ledges and for holding things from below.
const palm = (side) => mergeGeometries([
  smooth(ball(0.056), GLOVE, [0, 0, 0], [0, 0, 0], [1, 0.55, 1.1]),
  ...[-0.036, -0.012, 0.013, 0.036].map((x, i) => smooth(finger(0.0175, 0.05), GLOVE, [x, -0.004 - Math.abs(i - 1.5) * 0.003, -0.078 + Math.abs(i - 1.5) * 0.006], [-Math.PI / 2 - 0.25, 0, -x * 3])),
  smooth(finger(0.018, 0.035), GLOVE, [-0.058 * side, -0.004, -0.012], [-Math.PI / 2, 0, 0.8 * side]),
  smooth(tube(0.05, 0.054, 0.04), CUFF, [0.008 * side, -0.012, 0.075], [-1.3, 0, 0.15 * side]),
]);
const palmSleeve = (side) => mergeGeometries([smooth(tube(0.055, 0.095, 0.5), SLEEVE, [0.05 * side, -0.09, 0.32], [-1.25, 0, 0.16 * side])]);

// ---- The torch ----

export function createFlashlight(scene, camera, preset) {
  const group = new THREE.Group();
  group.name = 'flashlight';

  let glare = 1;
  const spot = new THREE.SpotLight(0xffdca6, BEAM, RANGE, 0.62, 0.35, 1.1);
  spot.map = torchCookie();
  spot.shadow.focus = 1.12; // the beam picture reaches past the cone, or its edges leak slivers of light up close
  if (preset.shadows) {
    spot.castShadow = true;
    spot.shadow.mapSize.set(preset.shadowSize, preset.shadowSize);
    spot.shadow.camera.near = 0.12;
    spot.shadow.bias = -0.0006;
    spot.shadow.normalBias = 0.008;
    spot.shadow.radius = 2.5;
  }
  const bounce = new THREE.PointLight(0xe8c898, BOUNCE, 8, 1.1);
  scene.add(spot, spot.target, bounce);

  const material = new THREE.MeshLambertMaterial({ color: 0xe8e8e8, vertexColors: true, map: getTextures(preset).plaster });
  // The beam starts at the player's side, behind the torch model, so the model has to
  // ignore spotlights or it would be lit by its own beam.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>',
      THREE.ShaderChunk.lights_fragment_begin.replace('NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )', 'NUM_SPOT_LIGHTS > 0 ) && 0'));
  };
  const suit = material.clone();
  suit.onBeforeCompile = material.onBeforeCompile;
  // Drawn into the nearest sliver of the depth range, so it is always in front of the
  // world and never pokes into a wall, without a second scene or camera.
  const near = (mesh) => {
    mesh.castShadow = mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    mesh.onBeforeRender = (r) => r.getContext().depthRange(0, 0.02);
    mesh.onAfterRender = (r) => r.getContext().depthRange(0, 1);
    return mesh;
  };
  const arm = (model, cloth) => { const g = new THREE.Group(); g.add(near(new THREE.Mesh(model, material)), near(new THREE.Mesh(cloth, suit))); return g; };
  const hand = arm(torchModel(), mergeGeometries(sleeve(1))), gun = arm(zapperModel(), mergeGeometries(sleeve(-1)));
  const palmR = arm(palm(1), palmSleeve(1)), palmL = arm(palm(-1), palmSleeve(-1)), carry = arm(palm(-1), palmSleeve(-1));
  const load = new THREE.Group(); // the thing in your left hand
  carry.add(load);
  group.add(hand, gun, carry);
  scene.add(group, palmR, palmL);
  const bolt = createBolt(scene);

  let on = true, level = 1, ready = false, gunUp = 0, carryUp = 0, held = '', color = -1, ledge = null, kick = 0;
  const lagged = new THREE.Quaternion(), aim = new THREE.Quaternion();
  const v = new THREE.Vector3(), dir = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3(), flat = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  const amber = new THREE.Color(0xe8c898), green = new THREE.Color(0x70ff50);

  return {
    group,
    // Which suit you wear, and what is in your left hand (a goods kind, or null).
    dress(c) { if (c !== color) { color = c; suit.color.setHex(COLORS[c]); } },
    carry(kind) {
      if ((kind || '') === held) return;
      held = kind || '';
      if (!kind) return; // keeps the old model while the hand drops out of sight
      load.clear();
      const mesh = near(goodsMesh(kind, preset)), big = GOODS[kind].weight;
      mesh.scale.setScalar(big === 3 ? 0.32 : big === 2 ? 0.42 : 0.55);
      mesh.position.set(0, 0.03, -0.03); mesh.rotation.y = 0.5;
      load.add(mesh);
      carryUp = 0;
    },
    get on() { return on; },
    hide(yes) { group.visible = !yes; },
    toggle() { on = !on; return on; },
    // Call after the camera has moved. feel = the camera's CameraFeel: hand and head walk in step.
    // `ahead`: metres to whatever you're looking at. Close up the beam dims, the way
    // an eye adjusts, so a wall in your face isn't a white blob.
    // s: your player state. monsters: so the bolt can end on the one it bites.
    // wall: metres to the first solid thing, whoever stands in front of it.
    update(dt, cam, feel, ahead = RANGE, s = {}, monsters = [], wall = ahead) {
      glare += (Math.min(1, Math.max(0.12, ahead / 2.6)) - glare) * (1 - Math.exp(-14 * dt));
      const eye = cam.position, view = cam.quaternion;
      if (!ready) { lagged.copy(view); ready = true; }
      lagged.slerp(view, 1 - Math.exp(-LAG * dt));
      const behind = lagged.angleTo(view);
      if (behind > MAX_LAG) lagged.slerp(view, 1 - MAX_LAG / behind);

      // The arm swings with the stride, sinks on landing and drops away while you mantle.
      const w = feel.walk * (1 + feel.run * 0.9), swing = Math.sin(feel.stride), breath = Math.sin(feel.breath);
      const sx = swing * 0.011 * w, sy = -Math.abs(Math.cos(feel.stride)) * 0.014 * w + breath * 0.0022 + feel.dip * 0.16 - feel.climb * 0.45 + feel.fall * 0.35;

      // The hand stays nearer the view than the beam does.
      aim.copy(view).slerp(lagged, 0.45);
      group.position.copy(eye);
      group.quaternion.copy(aim);
      const firing = !!s.zapping;
      hand.position.set(HAND.x + sx + feel.slide * 0.03, HAND.y + sy, HAND.z);
      hand.rotation.set(0.13 + sy * 1.5, 0.2 + sx * 1.5, 0.04 + feel.lean * 0.6);

      // Left hand: the zapper comes up to fire and rests low otherwise; anything you carry
      // sits on your palm instead.
      gunUp += ((firing ? 1 : held ? -0.9 : 0) - gunUp) * (1 - Math.exp(-(firing ? 22 : 9) * dt));
      carryUp += ((held && !firing ? 1 : -0.4) - carryUp) * (1 - Math.exp(-10 * dt));
      kick = firing ? Math.random() * 0.012 : 0;
      gun.position.set(-HAND.x + sx * 0.8 + 0.06 * Math.max(0, gunUp), HAND.y - 0.05 + 0.09 * gunUp - Math.abs(Math.sin(feel.stride)) * 0.014 * w + sy * 0.5 + (gunUp < 0 ? gunUp * 0.25 : 0) - feel.climb * 0.3, HAND.z + kick);
      gun.rotation.set(0.28 - 0.2 * Math.max(0, gunUp), -0.2 + sx * 1.5, -0.1);
      gun.visible = gunUp > -0.8;
      carry.position.set(-0.27 + sx, -0.24 + sy * 0.8 - (1 - carryUp) * 0.3, -0.52);
      carry.rotation.set(0.12, 0, 0.1);
      carry.visible = carryUp > -0.3;

      // Climbing: both hands go to the ledge and stay on it while you come up and over.
      // On a vault only the leading hand goes down.
      if (s.mode === 'climb' && !ledge) ledge = { y: s.y + s.rise * (1 - s.climb), age: 0 };
      if (s.mode !== 'climb' && ledge) ledge.age += dt;
      if (ledge && ledge.age > 0.12) ledge = null;
      palmR.visible = palmL.visible = false;
      if (ledge) {
        const t = s.mode === 'climb' ? s.climb : 1, yaw = Math.atan2(-v.set(0, 0, -1).applyQuaternion(view).x, -v.z);
        flat.setFromAxisAngle(UP, yaw);
        for (const [m, side] of [[palmR, 1], [palmL, -1]]) {
          if (s.vault && side !== feel.side) continue;
          const far = 0.62 - 0.3 * t;
          m.visible = true;
          m.quaternion.copy(flat);
          m.position.set(side * (s.vault ? 0.24 : 0.27), 0, -far).applyQuaternion(flat).add(eye);
          m.position.y = Math.max(ledge.y + 0.03, eye.y - far * (0.62 + t * t * 1.3)) - Math.max(0, 0.18 - t) * 1.2 - ledge.age * 2.5;
        }
      }

      // The beam starts beside the eye, inside the player's own body width, so it
      // can't start inside a wall, and crosses the middle of the view a few metres out.
      spot.position.set(0.16, -0.14, 0).applyQuaternion(view).add(eye);
      v.set(sx * 3.5, -0.1 + sy * 2, -7).applyQuaternion(lagged).add(eye);
      spot.target.position.copy(v);
      spot.target.updateMatrixWorld();
      // Behind the head, so it lights the hand softly instead of burning it out.
      bounce.position.set(-0.7, 0.8, 1.1).applyQuaternion(view).add(eye);

      // Only the brightness changes, never the number of lights: no stutter.
      level += ((on ? 1 : 0) - level) * (1 - Math.exp(-(on ? 40 : 28) * dt));
      if (level < 0.002) level = 0;
      spot.intensity = BEAM * level * glare;
      bounce.intensity = firing ? 3.2 * (0.5 + Math.random()) : BOUNCE * level;
      bounce.color.copy(firing ? green : amber);
      if (firing) {
        dir.set(0, 0, -1).applyQuaternion(view);
        from.set(-0.2, -0.17, -0.75).applyQuaternion(view).add(eye);
        bolt.show(from, boltEnd(to, from, dir, monsters, Math.max(0.3, wall - 0.7), JOB.zapRange), cam);
      } else bolt.hide();
      if (preset.shadows) spot.shadow.autoUpdate = level > 0;
    },
  };
}
