// Your own hands and the lamp on your suit. What you hold is in your right hand (the models are in
// arms.js). The left steadies the big ones, and does the rest: the cart, ledges, tossing traps.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CART, THROW } from '../../../shared/constants/game.js';
import { ARMS } from '../../../shared/constants/weapons.js';
import { COLORS } from '../../../shared/net/protocol.js';
import { armColor, armMaterials, HOT, makeArm } from './arms.js';
import { createBeam } from './beam.js';
import { lit } from './gi.js';
import { rounded, smooth } from './parts.js';
import { switchParts, switchTop } from './mine.js';
import { getTextures, torchCookie } from './textures.js';

const BEAM = 70;             // brightness of the spotlight
const BOUNCE = 3.2;           // light thrown back off whatever the beam hits, per metre of distance or so
const RANGE = 24;           // light fades to nothing here; useful to about 18 m
const HAND = new THREE.Vector3(0.3, -0.25, -0.46); // from the eye: right, up, forward
const LAG = 13;             // how fast the lamp catches up with the view (higher = tighter)
const MAX_LAG = 0.2;        // radians it may trail behind

// ---- The models ----

const GLOVE = 0x2b2f35, CUFF = 0x15161a, SLEEVE = 0xffffff; // the sleeve is repainted in your suit colour
const tube = (r1, r2, len, seg = 20) => new THREE.CylinderGeometry(r1, r2, len, seg);
const finger = (r, len) => new THREE.CapsuleGeometry(r, len, 5, 12);
const ball = (r) => new THREE.SphereGeometry(r, 18, 12);
const lie = [-Math.PI / 2, 0, 0]; // cylinder lying along the view, its top end forward

// Suit parts take the suit's colour, so they are a mesh of their own.
const sleeve = (side) => [
  smooth(tube(0.058, 0.13, 1.2), SLEEVE, [0.334 * side, -0.248, 0.61], [-1.15, 0, 0.5 * side]),
  smooth(new THREE.TorusGeometry(0.062, 0.011, 8, 20), SLEEVE, [0.075 * side, -0.03, 0.155], [0.42, 0.42 * side, 0]),
];
// How hard each one kicks: back (m), up (radians), and what your head feels of it.
const KICK = { pistol: [0.075, 0.26, 0.012], smg: [0.032, 0.05, 0.006], taser: [0.06, 0.14, 0.012], foam: [0.05, 0.05, 0.008], shotgun: [0.19, 0.5, 0.06], deagle: [0.15, 0.72, 0.046], rifle: [0.045, 0.06, 0.009], sniper: [0.2, 0.4, 0.075], minigun: [0.026, 0.02, 0.0075], staff: [0.1, -0.5, 0.03], nail: [-0.26, -0.35, 0.02], launcher: [0.2, 0.32, 0.06], bone: [0, 0, 0], horn: [0, 0, 0], mask: [0, 0, 0], borer: [0, 0, 0] };
const SWING = { bone: 0.5, horn: 1.15 }; // s a swing takes
const cuff = (side) => smooth(tube(0.058, 0.054, 0.04), CUFF, [0.05 * side, -0.014, 0.115], [-1.15, 0, 0.5 * side]);
// Back of the hand up: a fat mitt over a handle, fingers curling round, thumb along the top.
const fist = (side) => [
  smooth(ball(0.056), GLOVE, [0.022 * side, 0.012, 0.05], [0, 0, -0.35 * side], [1, 0.86, 1.15]),
  smooth(ball(0.03), GLOVE, [0.02 * side, 0.036, 0], [0, 0, 0], [1, 0.8, 1.2]),
  smooth(finger(0.019, 0.05), GLOVE, [0.012 * side, 0.043, -0.03], [Math.PI / 2 + 0.12, 0, 0.12 * side]),
  ...[-0.012, 0.024, 0.06, 0.093].map((z, i) => smooth(finger(0.0205 - i * 0.001, 0.045), GLOVE, [-0.03 * side, 0.004 - i * 0.002, z], [0, 0, -0.5 * side])),
  cuff(side),
];

// The same hand closed round something upright: a pistol grip, a staff, a club.
const clasp = () => [
  smooth(ball(0.052), GLOVE, [0.018, -0.03, 0.036], [0.15, 0, -0.1], [0.92, 1.12, 0.92]), smooth(ball(0.036), GLOVE, [0.028, -0.068, 0.034], [0, 0, 0], [0.95, 1, 1.05]),
  ...[-0.012, -0.0355, -0.059, -0.082].flatMap((y, i) => { const r = 0.0375 - i * 0.0012; return [smooth(new THREE.TorusGeometry(r, 0.0142 - i * 0.0006, 7, 16, 3.5), GLOVE, [0.002, y, 0.004 + i * 0.003], [Math.PI / 2, 0, -3.75]), smooth(ball(0.0148 - i * 0.0006), GLOVE, [0.002 + Math.cos(3.75) * r, y, 0.004 + i * 0.003 - Math.sin(3.75) * -r * -1], [0, 0, 0])]; }),
  smooth(finger(0.0158, 0.04), GLOVE, [-0.031, 0.013, 0.004], [Math.PI / 2 - 0.12, 0, -0.1]), smooth(ball(0.02), GLOVE, [-0.012, 0.006, 0.04], [0, 0, 0], [1.3, 0.9, 1]),
];

// A free arm: palm down, fingers that bend in two places, a wrist, an elbow and a shoulder.
const KNUCKLE = [0, -0.002, -0.046], JOINT = 0.04, ARM = 0.29; // ARM: length of each half
const four = (f) => mergeGeometries([-0.037, -0.0125, 0.0125, 0.036].map((x, i) => f(x, Math.abs(i - 1.5), i)));
const palmPart = (side) => mergeGeometries([
  smooth(ball(0.056), GLOVE, [0, 0, 0], [0, 0, 0], [0.98, 0.52, 1.08]), smooth(ball(0.03), GLOVE, [-0.035 * side, -0.008, 0.02], [0, 0, 0], [1, 0.8, 1.3]),
  smooth(finger(0.0185, 0.034), GLOVE, [-0.057 * side, -0.006, -0.012], [-Math.PI / 2, 0, 0.75 * side]), smooth(finger(0.0165, 0.02), GLOVE, [-0.079 * side, -0.01, -0.042], [-Math.PI / 2, 0, 0.35 * side]),
  smooth(tube(0.05, 0.056, 0.045), CUFF, [0, -0.004, 0.07], lie),
]);
const nearPart = () => four((x, off) => smooth(finger(0.0178, 0.028), GLOVE, [x, 0, -0.02 + off * 0.005], [-Math.PI / 2, 0, -x * 2.4]));
const tipPart = () => four((x, off) => smooth(finger(0.0165, 0.024 - off * 0.003), GLOVE, [x * 1.08, 0, -0.018 + off * 0.005], [-Math.PI / 2, 0, -x * 1.6]));
// One metre of sleeve from the origin along +z, stretched to fit; its far end is the elbow or the shoulder.
const sleeving = (r1, r2) => mergeGeometries([smooth(new THREE.CylinderGeometry(r2, r1, 1, 20), SLEEVE, [0, 0, 0.5], [Math.PI / 2, 0, 0]), smooth(ball(r2), SLEEVE, [0, 0, 1], [0, 0, 0], [1, 1, 1 / ARM * 0.9])]);
const mid = (v, a, b) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- All of it ----

export function createHands(scene, camera, preset) {
  const group = new THREE.Group();
  group.name = 'hands';

  let watching = false, glare = 1, dead = 0; // dead: seconds until the lamp is itself again
  const spot = new THREE.SpotLight(0xffe8c6, BEAM, RANGE, 0.62, 0.35, 1.1);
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
  const bounce = new THREE.PointLight(0xe8c898, 0, 14, 1.7);
  scene.add(spot, spot.target, bounce);

  const fill = { value: 0 }; // what spills from your own lamp onto your sleeves
  const own = (shader) => {
    shader.uniforms.uFill = fill;
    // The beam starts at the player's side, behind what you hold, so it has to
    // ignore spotlights or it would be lit by its own beam.
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>',
      `${THREE.ShaderChunk.lights_fragment_begin.replace('NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )', 'NUM_SPOT_LIGHTS > 0 ) && 0')}
      irradiance += vec3( 1.0, 0.88, 0.72 ) * uFill * ( 0.25 + max( 0.0, dot( geometryNormal, normalize( vec3( -0.5, 0.75, 0.6 ) ) ) ) );`)
      .replace('#include <common>', '#include <common>\nuniform float uFill;');
  };
  const make = () => lit(new THREE.MeshStandardMaterial({ color: 0xe8e8e8, vertexColors: true, map: getTextures(preset).leather, normalMap: getTextures(preset).bumps('leather'), normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.62, metalness: 0.05 }), 'hands', own);
  const material = make(), suit = make();
  // Drawn into the nearest sliver of the depth range, so it is always in front of the
  // world and never pokes into a wall, without a second scene or camera.
  const near = (mesh) => {
    mesh.castShadow = mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    mesh.onBeforeRender = (r) => r.getContext().depthRange(0, 0.02);
    mesh.onAfterRender = (r) => r.getContext().depthRange(0, 1);
    return mesh;
  };
  // gun: the whole right arm. posed: what tilts with the thing in your hand. body: that thing.
  const gun = new THREE.Group(), posed = new THREE.Group(), body = new THREE.Group(), cloth = near(new THREE.Mesh(mergeGeometries(sleeve(1)), suit));
  const fists = { bar: near(new THREE.Mesh(mergeGeometries(fist(1)), material)), grip: near(new THREE.Mesh(mergeGeometries([...clasp(), cuff(1).translate(-0.012, -0.045, -0.012)]), material)) };
  posed.add(fists.bar, fists.grip, body); gun.add(posed, cloth);
  // The other hand, round the switch of your landmines.
  const mirror = (g) => { g.scale(-1, 1, 1); for (const a of Object.values(g.attributes)) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) { const j = i * a.itemSize + k, o = j + a.itemSize; [a.array[j], a.array[o]] = [a.array[o], a.array[j]]; } return g; };
  const switched = new THREE.Group(), thumb = new THREE.Group(); let fused = 0, pressed = 9;
  const lampM = new THREE.MeshBasicMaterial({ color: 0xff3018 }), mats = armMaterials(preset, own); switched.add(near(new THREE.Mesh(mirror(mergeGeometries([...clasp(), cuff(1).translate(-0.012, -0.045, -0.012)])), material)), near(new THREE.Mesh(mirror(mergeGeometries(sleeve(1)).translate(0, -0.045, 0)), suit)), near(new THREE.Mesh(mergeGeometries(switchParts()), mats.solid)), thumb);
  thumb.add(near(new THREE.Mesh(mergeGeometries(switchTop()), mats.solid))); const lampBit = near(new THREE.Mesh(new THREE.SphereGeometry(0.0065, 10, 8), lampM)); lampBit.position.set(0.017, 0.078, 0.03); switched.add(lampBit); switched.visible = false; group.add(switched);
  const armory = {}, NONE = { at: [0, 0, 0], tilt: [0, 0, 0], hand: [0, 0, 0], tip: new THREE.Vector3(0, 0, -0.06), hold: 'bar', update() {} };
  // Bright spikes at the muzzle for a frame or two. And the battery, on the back of every gun.
  const ray = (a, b, c) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3));
  const star = near(new THREE.Mesh(mergeGeometries([0, 1, 2, 3, 4, 5, 6].map((i) => { const a = i * 0.898, r = i % 2 ? 0.1 : 0.19, w = 0.017; return ray([Math.sin(a) * w, -Math.cos(a) * w, 0], [-Math.sin(a) * w, Math.cos(a) * w, 0], [Math.cos(a) * r, Math.sin(a) * r, -0.03]); }).concat([ray([0.022, 0, 0], [-0.022, 0, 0], [0, 0, -0.32]), ray([0, 0.022, 0], [0, -0.022, 0], [0, 0, -0.32])])), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true })));
  const strip = near(new THREE.Mesh(new THREE.BoxGeometry(1, 0.012, 0.004), new THREE.MeshBasicMaterial())); body.add(star, strip); star.visible = strip.visible = false;
  function take(kind) {
    if (held_ === kind) return; held_ = kind; for (const a of Object.values(armory)) a.root.visible = false;
    now = kind ? (armory[kind] ||= makeArm(kind, mats, near)) : NONE; if (now.root) { body.add(now.root); now.root.visible = true; }
    fists.bar.visible = now.hold === 'bar'; fists.grip.visible = !fists.bar.visible; for (const f of Object.values(fists)) f.position.set(...now.hand);
    cloth.position.set(now.hand[0], now.hand[1] - (fists.grip.visible ? 0.045 : 0), now.hand[2]); posed.rotation.set(...now.tilt); star.position.copy(now.tip);
    if (now.gauge) strip.position.set(now.gauge[0], now.gauge[1], now.gauge[2]); strip.visible = !!now.gauge;
  }
  let held_ = '', now = NONE, wish = '', draw = 0, flash = 0, back = 0, rise = 0, swing_ = 9, side_ = 1, worn = 0, held_up = 0, sight = 0, pushed = 9, had = 0, shown = 0;
  const nearGeo = nearPart(), tipGeo = tipPart(), foreGeo = sleeving(0.053, 0.07), upperGeo = sleeving(0.07, 0.092);
  const freeArm = (side) => {
    const root = new THREE.Group(), hand = new THREE.Group(), knuckles = new THREE.Group(), joints = new THREE.Group(), fore = near(new THREE.Mesh(foreGeo, suit)), upper = near(new THREE.Mesh(upperGeo, suit));
    knuckles.position.set(...KNUCKLE); joints.position.z = -JOINT; joints.add(near(new THREE.Mesh(tipGeo, material))); knuckles.add(near(new THREE.Mesh(nearGeo, material)), joints);
    hand.add(near(new THREE.Mesh(palmPart(side), material)), knuckles); root.add(hand, fore, upper); root.visible = false;
    const wrist = new THREE.Vector3(), shoulder = new THREE.Vector3(), elbow = new THREE.Vector3(), line = new THREE.Vector3(), pole = new THREE.Vector3(), turn = new THREE.Quaternion();
    return {
      side, root, hand,
      // Hand is where you put it. curl: 0 flat, 1 a fist. high: elbow down (0) or up and out (1).
      bend(cam, curl, high = 0, under = 0) {
        root.visible = true;
        knuckles.rotation.x = -curl * 1.15; joints.rotation.x = -curl * 1.35;
        turn.setFromAxisAngle(UP, Math.atan2(-line.set(0, 0, -1).applyQuaternion(cam.quaternion).x, -line.z));
        wrist.set(0, -0.004, 0.075).applyQuaternion(hand.quaternion).add(hand.position);
        shoulder.set(side * 0.21, -0.27, 0.1).applyQuaternion(turn).add(cam.position);
        line.copy(shoulder).sub(wrist); const d = line.length(), half = Math.max(ARM, d / 1.98); line.divideScalar(d);
        pole.set(side * (0.75 + high * 0.5 - under * 0.35), -0.75 + high * 1.15 - under * 0.7, 0.25).applyQuaternion(turn); pole.addScaledVector(line, -pole.dot(line)).normalize();
        elbow.copy(wrist).addScaledVector(line, d / 2).addScaledVector(pole, Math.sqrt(Math.max(0, half * half - (d * d) / 4)));
        fore.position.copy(wrist); fore.lookAt(elbow); fore.scale.set(1, 1, half); upper.position.copy(elbow); upper.lookAt(shoulder); upper.scale.set(1, 1, half);
      },
    };
  };
  const UP = new THREE.Vector3(0, 1, 0), right = freeArm(1), left = freeArm(-1), palmR = right.root, palmL = left.root;
  group.add(gun);
  scene.add(group, palmR, palmL);
  const rope = createBeam(scene), muzzle = new THREE.Vector3(); take(null);

  let on = true, level = 1, ready = false, up = 0, gone = 0, color = -1, ledge = null, wound = 0, fling = 0, time = 0, grip = 0;
  const lagged = new THREE.Quaternion(), aim = new THREE.Quaternion();
  const v = new THREE.Vector3(), dir = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3(), flat = new THREE.Quaternion(), tilt = new THREE.Quaternion(), turnBy = new THREE.Euler();
  let reachOut = 2; const tone = new THREE.Color(), warm = new THREE.Color(0xe8d0b0), seen = new THREE.Color(0xe8d0b0);
  const amber = new THREE.Color(0xffe8c6), flare = new THREE.Color();

  return {
    group, bounce, muzzle, jolt: 0, // muzzle: where your shots leave, in the world. jolt: what a shot does to your head
    get kind() { return held_; },
    // You fired. The gun answers at once.
    warm() { star.visible = true; star.scale.setScalar(0.001); star.frustumCulled = false; }, // see shots.warm
    fired(kind) { const k = KICK[kind] || KICK.pistol; back = Math.min(0.2, Math.max(-0.26, back + k[0])); rise += k[1]; this.jolt = Math.min(0.12, this.jolt + k[2]); if (SWING[kind]) { swing_ = 0; held_up = 0; side_ = -side_; } else if (!['nail', 'mask', 'foam'].includes(kind)) flash = 1; },
    // The blow lands: the thing stops dead in your hands for a moment before it goes on.
    struck(kind) { held_up = kind === 'horn' ? 0.13 : 0.06; back = kind === 'horn' ? 0.1 : 0.04; },
    // How far back a swing is drawn (0 to 1) and how far it has come down, for the camera.
    get heave() { const s = SWING[held_]; if (!s || swing_ >= 1) return 0; const at = ARMS[held_].lands / s; return (mid(swing_, 0, at * 0.75) * (1 - mid(swing_, at * 0.8, at)) - mid(swing_, at * 0.85, at) * (1 - mid(swing_, at, 1))) * (held_ === 'horn' ? 1 : 0.25); },
    dress(c) { if (c !== color) { color = c; suit.color.setHex(COLORS[c]); } }, // which suit you wear
    get on() { return on; },
    press() { pressed = 0; }, // you threw the switch
    hide(yes) { group.visible = !yes; if (yes) { rope.hide(); palmR.visible = palmL.visible = false; } this.hidden = yes; },
    toggle() { on = !on; return on; },
    falter(secs) { dead = Math.max(dead, secs); }, // something has got at your lamp: out, then it stutters back
    // Call after the camera has moved. feel = the camera's CameraFeel: hand and head walk in step.
    // ahead: metres to whatever you're looking at. Close up the lamp dims, the way an eye
    // adjusts, so a wall in your face isn't a white blob.
    // s: your player state. arm: what is in your hand. full: battery, 0 to 1. work: the drill is busy, 0 to 1.
    // wall: metres to the first solid thing. held: { x, y, z } of what hangs in the beam. cart: its place while you push it.
    // lob: 0 to 1 through tossing a trap with the left hand.
    update(dt, cam, feel, { ahead = RANGE, s = {}, wall = ahead, held = null, cart = null, lob = 1, paint = null, arm: kind = null, full = 1, work = 0, laid = 0, lens = false } = {}) {
      time += dt;
      glare += (Math.min(1, Math.max(0.1, (ahead / 2.2) ** 1.25)) - glare) * (1 - Math.exp(-14 * dt));
      dead = Math.max(0, dead - dt); const alive = dead > 0.45 ? 0.012 : dead > 0 ? (Math.sin(time * 61) > 0.2 ? 0.7 : 0.05) : 1;
      const eye = cam.position, view = cam.quaternion;
      if (!ready) { lagged.copy(view); ready = true; }
      lagged.slerp(view, 1 - Math.exp(-LAG * dt));
      const behind = lagged.angleTo(view);
      if (behind > MAX_LAG) lagged.slerp(view, 1 - MAX_LAG / behind);

      // The arm swings with the stride, sinks on landing and drops away while you mantle.
      const w = feel.walk * (1 + feel.run * 0.9), swing = Math.sin(feel.stride), breath = Math.sin(feel.breath), firing = !!s.zapping, busy = firing || flash > 0.05;
      const sx = swing * 0.011 * w, sy = -Math.abs(Math.cos(feel.stride)) * 0.014 * w + breath * 0.0022 + feel.dip * 0.16 + feel.fall * 0.35;

      // The hand stays nearer the view than the lamp does.
      sight += ((s.aimed && now.eye && wish === held_ && !work ? 1 : 0) - sight) * (1 - Math.exp(-(s.aimed ? 15 : 12) * dt)); if (sight < 0.002) sight = 0; // up to your eye
      const steady = 1 - sight; aim.copy(view).slerp(lagged, 0.45 * (1 - sight * 0.93));
      group.position.copy(eye);
      group.quaternion.copy(aim);
      // Up and forward while it works. Out of sight while both hands are on the cart or a ledge.
      up += ((busy || held ? 1 : 0) - up) * (1 - Math.exp(-(busy ? 22 : 5) * dt));
      // Changing weapons: down with the one, up with the other.
      if (kind !== wish) wish = kind; draw += ((wish === held_ ? 0 : 1) - draw) * (1 - Math.exp(-(wish === held_ ? 13 : 30) * dt)); if (wish !== held_ && draw > 0.86) take(wish);
      const oneHand = s.mode === 'climb' && s.vault && feel.side < 0; // a vault on the left hand: the zapper only dips
      gone += ((oneHand ? 0.3 : s.mode === 'climb' || (cart && !busy) ? 1 : 0) - gone) * (1 - Math.exp(-(s.mode === 'climb' ? 28 : 14) * dt));
      gun.position.set(HAND.x + sx - 0.05 * up + feel.slide * 0.03, HAND.y - 0.03 + sy + 0.05 * up - gone * 0.4, HAND.z - 0.04 * up);
      gun.rotation.set(0.24 - 0.14 * up + sy * 1.5 + (held ? Math.sin(time * 9) * 0.006 : 0), 0.2 - 0.06 * up + sx * 1.5, 0.05 + feel.lean * 0.6);
      if (sight && now.eye) { // the line along its sights goes through the middle of the picture, whatever else moves
        const [ex, ey, ez, lean = now.tilt] = now.eye, calm = 0.12, w = sight * sight * (3 - 2 * sight);
        gun.position.lerp(v.set(-ex + sx * calm, -ey + sy * calm, ez), w); gun.rotation.set(gun.rotation.x * (1 - w), gun.rotation.y * (1 - w), gun.rotation.z * (1 - w));
        if (now.eye[3]) posed.rotation.set(...now.tilt.map((t, i) => t + (lean[i] - t) * w));
      } else if (now.eye?.[3]) posed.rotation.set(...now.tilt);
      // Winding up a throw it pulls back and trembles; letting go kicks it forward.
      const wind = held ? (s.wind || 0) / THROW.full : 0;
      if (wound > 0.05 && !wind && !held) fling = 0.35 + wound; wound = wind; fling = Math.max(0, fling - dt * 5);
      gun.position.z += wind * 0.07 - fling * 0.13; gun.position.y += fling * 0.03; gun.rotation.x += wind * 0.16 - fling * 0.3;
      if (wind) { gun.position.x += Math.sin(time * 47) * 0.0025 * wind; gun.position.y += Math.sin(time * 39) * 0.0025 * wind; }
      // The kick, the swing, the mask going up to your face, the shake of a motor.
      back *= Math.exp(-13 * dt); rise *= Math.exp(-(rise > 0.2 ? 9 : 12) * dt); flash = Math.max(0, flash - dt * (held_ === 'minigun' ? 9 : 14)); this.jolt *= Math.exp(-14 * dt);
      const [ax, ay, az] = now.at, spin = s.spin || 0, hum = spin * 0.0022 + work * 0.004;
      gun.position.x += ax * steady + (hum ? (Math.random() - 0.5) * hum : 0); gun.position.y += ay * steady - draw * 0.34 + rise * 0.02 * steady + (hum ? (Math.random() - 0.5) * hum : 0); gun.position.z += az * steady + back * (1 - sight * 0.45);
      gun.rotation.x += rise * (1 - sight * 0.78) - draw * 0.9; gun.rotation.z += rise * 0.12 * steady;
      if (work) { gun.rotation.x -= work * 0.85; gun.position.y += work * 0.05; }
      if (SWING[held_] && (swing_ += held_up > 0 ? 0 : dt / SWING[held_]) < 1) { // back over the shoulder, across, and through; it lands when the rules say so
        const t = swing_, at = ARMS[held_].lands / SWING[held_], heavy = held_ === 'horn' ? 1 : 0, go = at * (heavy ? 0.72 : 0.5), fall = mid(t, go, at + 0.02), wind = mid(t, 0, go) - fall, hit = fall * (1 - mid(t, at + 0.2, 1)), buzz = held_up > 0 ? (Math.random() - 0.5) * (heavy ? 0.09 : 0.03) : 0;
        gun.rotation.x += wind * (0.8 + heavy * 0.75) - hit * (1.2 + heavy * 0.35) + buzz; gun.rotation.y += -wind * (0.5 - heavy * 0.15) + hit * (0.95 - heavy * 0.6); gun.rotation.z += (-wind * 0.6 + hit) * (heavy ? 0.45 : 1) + buzz;
        gun.position.x += wind * (0.08 - heavy * 0.16) - hit * (0.24 - heavy * 0.02); gun.position.y += wind * (0.14 + heavy * 0.14) - hit * (0.03 - heavy * 0.05); gun.position.z += wind * (0.1 + heavy * 0.06) - hit * (0.22 + heavy * 0.1);
      }
      held_up = Math.max(0, held_up - dt);
      worn += ((s.masked > 0 && held_ === 'mask' ? 1 : 0) - worn) * (1 - Math.exp(-9 * dt));
      if (worn > 0.01) { gun.position.lerp(v.set(0, -0.215, -0.1), worn); gun.rotation.x *= 1 - worn; gun.rotation.y *= 1 - worn; gun.rotation.z *= 1 - worn; posed.rotation.set(now.tilt[0] * (1 - worn), now.tilt[1] * (1 - worn), now.tilt[2] * (1 - worn)); }
      gun.visible = gone < 0.95 && worn < 0.86;
      now.update(dt, Math.max(spin, work), held_ === 'staff' ? 1.1 + Math.sin(time * 5) * 0.15 + flash * 3 + (held ? 0.5 : 0) : 1.15 + flash * 3 + spin * 1.5 + (held ? 0.6 : 0));
      star.visible = flash > 0.35; if (star.visible) { star.material.color.copy(armColor(held_)).multiplyScalar(0.5 + flash * 0.8); star.rotation.z = Math.random() * 6.28; star.scale.setScalar((SWING[held_] ? 0 : { shotgun: 2.9, sniper: 3, deagle: 2.6, launcher: 2.5, pistol: 1.6, taser: 0.7, smg: 1.2, rifle: 1.4, minigun: 1.5 }[held_] || 1) * (0.7 + Math.random() * 0.4)); }
      if (strip.visible) { strip.scale.x = Math.max(0.001, now.gauge[3] * full); strip.material.color.copy(HOT).multiplyScalar(full < 0.2 ? 0.2 + (Math.sin(time * 14) > 0 ? 0.5 : 0) : 0.55); }

      // Climbing: the leading hand slaps down on the ledge, the other just after it. They stay
      // where they landed while you come up past them, elbows rising, and push off one by one.
      // On a vault only the leading hand goes down.
      if (s.mode === 'climb' && (!ledge || ledge.age > 0)) {
        flat.setFromAxisAngle(UP, Math.atan2(-v.set(0, 0, -1).applyQuaternion(view).x, -v.z));
        ledge = { y: s.y + s.rise * (1 - s.climb), age: 0, clock: 0, lead: feel.side || 1, vault: !!s.vault, turn: flat.clone(), at: new THREE.Vector3(0, 0, s.vault ? -0.66 : -0.5).applyQuaternion(flat).add(eye) };
      }
      if (ledge) { ledge.clock += dt; if (s.mode !== 'climb') ledge.age += dt; if (ledge.age > 0.24) ledge = null; }
      if (cart) pushed = 0; else pushed += dt; // just shoved off: the arms follow through
      grip += ((cart ? 1 : 0) - grip) * (1 - Math.exp(-14 * dt));
      palmR.visible = palmL.visible = false;
      if (!this.hidden && ledge) {
        const t = s.mode === 'climb' ? s.climb : 1;
        for (const m of [right, left]) {
          const lead = m.side === ledge.lead, { side } = m; if (ledge.vault && !lead) continue;
          const late = lead ? 0 : 0.06, come = mid(ledge.clock, late, late + 0.1), press = mid(t, 0.3, 0.85), go = Math.max(mid(t, lead ? 0.84 : 0.74, lead ? 1.15 : 1.0), mid(ledge.age, lead ? 0.03 : 0, lead ? 0.2 : 0.16));
          const hit = Math.max(0, 1 - Math.abs(ledge.clock - late - 0.12) / 0.07); // the slap: it gives a little
          to.set(side * (ledge.vault ? 0.2 : lead ? 0.2 : 0.27), 0, lead ? -0.05 : 0.03).applyQuaternion(ledge.turn).add(ledge.at); to.y = ledge.y + 0.034 - hit * 0.012;
          // Kept in the bottom of the picture while it is doing the work, however low the ledge is.
          v.set(side * 0.25, (ledge.vault ? -0.2 : -0.14) - press * 0.1, -0.48 + press * 0.07).applyQuaternion(flat.setFromAxisAngle(UP, Math.atan2(-dir.set(0, 0, -1).applyQuaternion(view).x, -dir.z))).add(eye);
          const show = Math.max(0, v.y - to.y); to.lerp(v, show > 0 ? 0.9 * (1 - mid(t, 0.72, 1.05)) : 0);
          v.set(side * 0.3, -0.62, -0.16).applyQuaternion(flat).add(eye); // where it comes from, and goes back to
          m.hand.position.lerpVectors(v, to, come); m.hand.position.y += Math.sin(come * Math.PI) * 0.13;
          v.y -= 0.12; m.hand.position.lerp(v, go);
          // Reaching with the fingers up, flat as it lands, then the wrist rolls over the top.
          turnBy.set((1 - come) * 0.95 - press * 0.42 - go * 0.5 + hit * 0.08, side * (0.12 + press * 0.38), side * (-0.1 - (1 - come) * 0.5 + press * 0.12), 'YXZ');
          m.hand.quaternion.copy(ledge.turn).multiply(tilt.setFromEuler(turnBy));
          m.bend(cam, (1 - come) * 0.12 + come * (0.5 - press * 0.38) + go * 0.45 - hit * 0.15, press * come * (1 - go));
        }
      } else if (!this.hidden && cart) { // on the handle at your end
        flat.setFromAxisAngle(UP, cart.yaw);
        for (const m of [right, left]) {
          const { side } = m; if (side > 0 && gone < 0.6) continue; // that one is busy firing
          m.hand.quaternion.copy(flat).multiply(tilt.setFromEuler(turnBy.set(0.25, side * 0.15, side * -0.1, 'YXZ')));
          m.hand.position.set(side * 0.2, CART.high + 0.105 - (1 - grip) * 0.3, CART.length / 2 + 0.11 - (s.wind || 0) / THROW.full * 0.02).applyQuaternion(flat);
          if (s.wind) { const k = s.wind / THROW.full; m.hand.position.y += Math.sin(time * 41 + side) * 0.0035 * k; m.hand.position.x += Math.sin(time * 47) * 0.003 * k; }
          m.hand.position.x += cart.x; m.hand.position.z += cart.z;
          m.bend(cam, 0.75 * grip);
        }
      }

      if (!this.hidden && !cart && !ledge && pushed < 0.3 && s.shoved) for (const m of [right, left]) { // out flat, and down again
        const t = pushed / 0.3, out = Math.sin(Math.min(1, t * 1.7) * Math.PI * 0.62), drop = mid(t, 0.45, 1);
        m.hand.quaternion.copy(view); m.hand.position.set(m.side * 0.2, -0.24 - drop * 0.4, -0.42 - out * 0.2 + drop * 0.14).applyQuaternion(view).add(eye); m.hand.rotateX(0.75 - drop * 0.9); m.bend(cam, 0.08 + drop * 0.4);
      }

      if (lob < 1 && !palmL.visible && !this.hidden) { // underarm: up from below, out, and away
        const t = Math.sin(Math.min(1, lob * 1.15) * Math.PI);
        left.hand.quaternion.copy(view);
        left.hand.position.set(-0.24 + lob * 0.06, -0.52 + t * 0.34, -0.34 - t * 0.26).applyQuaternion(view).add(eye);
        left.hand.rotateX(1.2 - lob * 1.5); left.hand.rotateZ(Math.PI * 0.85); left.bend(cam, lob < 0.5 ? 0.6 : 0.1);
      }

      // The switch: out as soon as a mine lies there. With a two-handed gun only just after laying, and while you press.
      if (laid !== had) { if (laid > had) shown = 2.6; had = laid; } shown = Math.max(0, shown - dt); pressed += dt;
      const free = lob >= 1 && !palmL.visible && !cart && !held && s.mode !== 'climb' && !work, wants = free && (pressed < 0.55 || (laid > 0 && (!now.left || shown > 0)));
      fused += ((wants ? 1 : 0) - fused) * (1 - Math.exp(-(wants ? 11 : 16) * dt)); switched.visible = fused > 0.03 && !this.hidden;
      if (switched.visible) { const push = Math.max(0, 1 - Math.abs(pressed - 0.07) / 0.08); switched.position.set(-0.3 + sx, -0.215 + sy - (1 - fused) * 0.3 - push * 0.012, -0.5); switched.rotation.set(0.32 + sy * 1.5 - push * 0.12, 0.34 + sx * 1.5, 0.1 + feel.lean * 0.6); thumb.position.y = -push * 0.009; lampM.color.setRGB(1, 0.1, 0.04).multiplyScalar(pressed < 0.4 ? 4 : time % 0.9 < 0.45 ? 2.2 : 0.35); }

      // The big ones take two hands.
      if (now.left && !palmL.visible && !switched.visible && !this.hidden && gone < 0.5 && gun.visible) {
        const [lx, ly, lz, how] = now.left, over = how === 'over', { hand } = left;
        tilt.setFromEuler(gun.rotation); hand.quaternion.copy(aim).multiply(tilt).multiply(flat.setFromEuler(turnBy.set(...(over ? [0.1, -1.25, 0] : how === 'side' ? [0.5, -0.7, -1.75] : [0.15, -0.55, Math.PI - 0.35]), 'YXZ')));
        hand.position.set(lx + (over ? 0 : how === 'side' ? -0.03 : -0.012), ly + (over ? 0.026 : how === 'side' ? 0 : -0.028), lz).applyQuaternion(tilt).add(gun.position).applyQuaternion(aim).add(eye);
        left.bend(cam, over ? 0.95 : 0.72, 0, 1);
      }

      // Where shots leave, and the rope of what you carry.
      dir.set(0, 0, -1).applyQuaternion(view);
      from.copy(now.tip).applyEuler(posed.rotation).applyEuler(gun.rotation).add(gun.position).applyQuaternion(aim).add(eye); muzzle.copy(from);
      if (held && !this.hidden) rope.show(from, dir, to.set(held.x, held.y, held.z), cam, time); else rope.hide();

      // The beam starts beside the eye, inside the player's own body width, so it
      // can't start inside a wall, and crosses the middle of the view a few metres out.
      spot.position.set(0.16, -0.14, 0).applyQuaternion(view).add(eye);
      v.set(sx * 3.5, -0.1 + sy * 2, -7).applyQuaternion(lagged).add(eye);
      spot.target.position.copy(v);
      spot.target.updateMatrixWorld();
      // The light your beam throws back: from in front of whatever it hits, in that thing's colour,
      // stronger the more of the room the beam covers. The flash of a shot lights things instead.
      const far = Math.min(wall, 9);
      const lights = flash > 0.12 && !SWING[held_];
      if (lights) bounce.position.set(0.1, 0.25, -0.9).applyQuaternion(view).add(eye);
      else {
        // Never further out than what it hits: light sweeping past close to a wall would flash on it.
        reachOut = far < reachOut ? far : reachOut + (far - reachOut) * (1 - Math.exp(-12 * dt));
        bounce.position.copy(eye).addScaledVector(dir, reachOut * 0.6);
        if (paint) { v.copy(eye).addScaledVector(dir, far); paint(v.x, v.z, v.y < 0.25 || v.y > 2.6, tone); warm.copy(amber).multiply(tone).multiplyScalar(1.25 / Math.max(0.15, warm.r, warm.g, warm.b)); }
        seen.lerp(warm, 1 - Math.exp(-8 * dt));
      }

      // Only the brightness changes, never the number of lights: no stutter.
      level += ((on ? 1 : 0) - level) * (1 - Math.exp(-(on ? 40 : 28) * dt));
      if (level < 0.002) level = 0;
      spot.intensity = BEAM * level * glare * alive;
      bounce.intensity = lights ? (held_ === 'smg' || held_ === 'minigun' || held_ === 'rifle' ? 7 : 14) * flash : BOUNCE * level * glare * alive * Math.min(1.5, 0.35 + Math.min(wall, 9) * 0.28) + (held ? 0.5 : 0);
      bounce.color.copy(lights || (held && !level) ? flare.copy(armColor(held_)).multiplyScalar(1 / 4.4) : seen);
      if (lens !== watching) { watching = lens; spot.angle = lens ? 1.02 : 0.62; } // lens: you look through a security camera, and the light is the small lamp beside it
      if (lens) { spot.position.copy(cam.position); spot.target.position.copy(cam.position).addScaledVector(dir.set(0, 0, -1).applyQuaternion(cam.quaternion), 4); spot.target.updateMatrixWorld(); bounce.position.copy(cam.position).addScaledVector(dir, 2.6); spot.intensity = BEAM * 1.5; bounce.intensity = BOUNCE * 2.2; bounce.color.setHex(0xe8c898); level = 1; }
      fill.value = 1.1 * level + 0.12;
      if (preset.shadows) spot.shadow.autoUpdate = level > 0;
    },
  };
}
