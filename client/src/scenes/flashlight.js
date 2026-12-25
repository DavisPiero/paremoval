// The player's torch: a warm spotlight that trails slightly behind the view, and the
// chunky torch and gloved hand that hold it, bottom right.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getTextures, torchCookie } from './textures.js';

const BEAM = 125;            // brightness of the spotlight
const BOUNCE = 2.2;         // faint light thrown back off whatever the beam hits
const RANGE = 24;           // light fades to nothing here; useful to about 18 m
const HAND = new THREE.Vector3(0.3, -0.25, -0.46); // from the eye: right, up, forward
const LAG = 13;             // how fast the torch catches up with the view (higher = tighter)
const MAX_LAG = 0.2;        // radians it may trail behind

// ---- The model: simple solids merged into one mesh with painted-on colours ----

function part(geometry, color, pos, rot = [0, 0, 0], scale = [1, 1, 1]) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.applyMatrix4(new THREE.Matrix4().compose(
    new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)));
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, c = new THREE.Color(color);
  const col = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    c.toArray(col, i * 3);
    // Texture laid on along whichever way the surface faces. 25 cm per repeat.
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const u = ax > ay && ax > az ? p.getZ(i) : p.getX(i), v = ay > ax && ay > az ? p.getZ(i) : p.getY(i);
    uv[i * 2] = u * 4; uv[i * 2 + 1] = v * 4;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

function handModel() {
  const BODY = 0x4d7a70, HEAD = 0xb8683a, DARK = 0x23211f, GLOVE = 0xc4a13a, CUFF = 0xb8b4a4, SUIT = 0xa89a5c;
  const tube = (r1, r2, len, seg = 10) => new THREE.CylinderGeometry(r1, r2, len, seg);
  const lie = [-Math.PI / 2, 0, 0]; // cylinder lying along the view, its top end forward
  const finger = (r, len) => new THREE.CapsuleGeometry(r, len, 2, 7);
  const parts = [
    // Torch, pointing along -Z
    part(tube(0.036, 0.036, 0.17), BODY, [0, 0, -0.02], lie),
    part(tube(0.041, 0.041, 0.014), DARK, [0, 0, -0.072], lie),
    part(tube(0.066, 0.040, 0.055), HEAD, [0, 0, -0.13], lie),
    part(tube(0.070, 0.070, 0.035), HEAD, [0, 0, -0.172], lie),
    part(tube(0.074, 0.074, 0.012), DARK, [0, 0, -0.192], lie),
    part(new THREE.BoxGeometry(0.02, 0.012, 0.036), HEAD, [0, 0.04, -0.045]),
    // Glove, back of the hand up: a fat mitt over the handle, fingers curling down the
    // near side, thumb lying forward along the top
    part(new THREE.IcosahedronGeometry(0.056, 2), GLOVE, [0.022, 0.012, 0.05], [0, 0, -0.35], [1, 0.86, 1.15]),
    part(new THREE.IcosahedronGeometry(0.03, 1), GLOVE, [0.02, 0.036, 0.0], [0, 0, 0], [1, 0.8, 1.2]),
    part(finger(0.019, 0.05), GLOVE, [0.012, 0.043, -0.03], [Math.PI / 2 + 0.12, 0, 0.12]),
    ...[-0.012, 0.024, 0.06, 0.093].map((z, i) => part(finger(0.0205 - i * 0.001, 0.045), GLOVE, [-0.03, 0.004 - i * 0.002, z], [0, 0, -0.5])),
    // Taped cuff and a baggy sleeve running out of the bottom corner of the picture
    part(tube(0.056, 0.052, 0.035, 12), CUFF, [0.05, -0.014, 0.115], [-1.15, 0, 0.5]),
    part(tube(0.056, 0.1, 0.6, 12), SUIT, [0.19, -0.14, 0.37], [-1.15, 0, 0.5]),
  ];
  return mergeGeometries(parts);
}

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

  const material = new THREE.MeshLambertMaterial({ color: 0xe8e8e8, vertexColors: true, flatShading: true, map: getTextures(preset).plaster });
  // The beam starts at the player's side, behind the torch model, so the model has to
  // ignore spotlights or it would be lit by its own beam.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>',
      THREE.ShaderChunk.lights_fragment_begin.replace('NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )', 'NUM_SPOT_LIGHTS > 0 ) && 0'));
  };
  const hand = new THREE.Mesh(handModel(), material);
  hand.castShadow = hand.receiveShadow = false;
  hand.frustumCulled = false;
  // Drawn into the nearest sliver of the depth range, so it is always in front of the
  // world and never pokes into a wall, without a second scene or camera.
  hand.onBeforeRender = (r) => r.getContext().depthRange(0, 0.02);
  hand.onAfterRender = (r) => r.getContext().depthRange(0, 1);
  group.add(hand);
  scene.add(group);

  let on = true, level = 1, stride = 0, sway = 0, ready = false;
  const lagged = new THREE.Quaternion(), aim = new THREE.Quaternion();
  const v = new THREE.Vector3();

  return {
    group,
    get on() { return on; },
    toggle() { on = !on; return on; },
    // Call after the camera has moved. speed = player's ground speed in m/s.
    // `ahead`: metres to whatever you're looking at. Close up the beam dims, the way
    // an eye adjusts, so a wall in your face isn't a white blob.
    update(dt, cam = camera, speed = 0, ahead = RANGE) {
      glare += (Math.min(1, Math.max(0.12, ahead / 2.6)) - glare) * (1 - Math.exp(-14 * dt));
      const eye = cam.position, view = cam.quaternion;
      if (!ready) { lagged.copy(view); ready = true; }
      lagged.slerp(view, 1 - Math.exp(-LAG * dt));
      const behind = lagged.angleTo(view);
      if (behind > MAX_LAG) lagged.slerp(view, 1 - MAX_LAG / behind);

      // A small walking sway, and slow breathing when still.
      sway += (Math.min(1, speed / 5) - sway) * (1 - Math.exp(-8 * dt));
      stride += dt * (1.6 + speed * 1.55);
      const sx = Math.sin(stride) * (0.0015 + 0.011 * sway), sy = -Math.abs(Math.cos(stride)) * 0.013 * sway + Math.sin(stride * 0.5) * 0.002;

      // The hand stays nearer the view than the beam does.
      aim.copy(view).slerp(lagged, 0.45);
      group.position.copy(HAND);
      group.position.x += sx; group.position.y += sy;
      group.position.applyQuaternion(aim).add(eye);
      group.quaternion.copy(aim);
      hand.rotation.set(0.13 + sy * 1.5, 0.2 + sx * 1.5, 0.04);

      // The beam starts beside the eye, inside the player's own body width, so it
      // can't start inside a wall, and crosses the middle of the view a few metres out.
      spot.position.set(0.16, -0.14, 0).applyQuaternion(view).add(eye);
      v.set(sx * 3, -0.1 + sy * 3, -7).applyQuaternion(lagged).add(eye);
      spot.target.position.copy(v);
      spot.target.updateMatrixWorld();
      // Behind the head, so it lights the hand softly instead of burning it out.
      bounce.position.set(-0.7, 0.8, 1.1).applyQuaternion(view).add(eye);

      // Only the brightness changes, never the number of lights: no stutter.
      level += ((on ? 1 : 0) - level) * (1 - Math.exp(-(on ? 40 : 28) * dt));
      if (level < 0.002) level = 0;
      spot.intensity = BEAM * level * glare;
      bounce.intensity = BOUNCE * level;
      if (preset.shadows) spot.shadow.autoUpdate = level > 0;
    },
  };
}
