// What belongs to one kind of place and moves or can be used: the wheel, Charon and his river, the
// drips, the insects behind glass, vents, sleds and snowballs, the breaker, the bell, the board, the
// transmitter, the ball pit and the monitors. The rules are in shared/sim/places.js and rides.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TICK_DT } from '../../../shared/constants/game.js';
import { DRIP, FERRY, SNOWBALL, STYX } from '../../../shared/constants/places.js';
import { shutterBox, vaultDoor } from '../../../shared/levels/cameras.js';
import { WHEEL } from '../../../shared/levels/key-rooms.js';
import { boatAt, holdAt, riverAt, riverNear, wheelTurn } from '../../../shared/sim/rides.js';
import { drawMark } from '../ui/marks.js';
import { createFace } from './face.js';
import { GI, lit } from './gi.js';
import { panel, write } from './panel.js';
import { cut, slab, smooth } from './parts.js';
import { getTextures } from './textures.js';
import { helmet, visor } from './worker.js';

const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
const can = (c, a, b, h, x = 0, y = 0, z = 0, rot, n = 14) => smooth(new THREE.CylinderGeometry(a, b, h, n), c, [x, y, z], rot);
const ball = (c, x, y, z, a, b = a, d = a, rot) => smooth(new THREE.SphereGeometry(1, 14, 10), c, [x, y, z], rot, [a, b, d]);
const rod = (c, pts, r, n = 14, sides = 7) => smooth(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), n, r, sides), c);
const ring = (c, r, t, x, y, z, rot, n = 40) => smooth(new THREE.TorusGeometry(r, t, 6, n), c, [x, y, z], rot);
const turned = (c, pts, n = 22) => smooth(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(24), n), c);
const join = (list) => mergeGeometries(list.map((g) => { g.setIndex(null); return g; }));
const RED = 0x8c2a28, CREAM = 0xb8a88c, BRASS = 0xb88a3c, STEEL = 0x8f9a9c, DARK = 0x1c1a1c, WOOD = 0x6a4a30, OAK = 0x4c3020, BONE = 0xb8ac8c, PLUM = 0x3c2c4c, SUIT = 0xffffff;
const seeded = (n) => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));

// White, in a model of ours, is wherever the paint goes.
const tinted = (g, color) => { const c = g.attributes.color, to = new THREE.Color(color); for (let i = 0; i < c.count; i++) if (c.getX(i) + c.getY(i) + c.getZ(i) > 2.97) c.setXYZ(i, to.r, to.g, to.b); return g; };

// ---- Shapes ----
const rims = () => { // everything on the wheel that turns with it
  const { r, cars } = WHEEL, out = [];
  for (const s of [-1, 1]) {
    out.push(ring(RED, r, 0.05, 0, 0, s * 0.8), ring(CREAM, r * 0.62, 0.03, 0, 0, s * 0.8), can(BRASS, 0.3, 0.3, 0.1, 0, 0, s * 0.82, [PI / 2, 0, 0], 20));
    for (let i = 0; i < cars; i++) { const a = (i / cars) * TAU, b = a + TAU / cars / 2; out.push(slab(i % 2 ? CREAM : RED, r, 0.07, 0.05, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, s * 0.8, [0, 0, a], 0.01), slab(DARK, r * 0.4, 0.035, 0.03, Math.cos(b) * r * 0.81, Math.sin(b) * r * 0.81, s * 0.8, [0, 0, b + 0.35], 0.004)); }
  }
  for (let i = 0; i < cars; i++) { const a = (i / cars) * TAU; out.push(can(DARK, 0.03, 0.03, 1.62, Math.cos(a) * r, Math.sin(a) * r, 0, [PI / 2, 0, 0], 8)); }
  return join(out);
};
const car = () => { // hangs from 0,0,0; its floor is WHEEL.drop below that. White takes the paint of its number
  const y = -WHEEL.drop, w = WHEEL.half, out = [slab(OAK, w * 2, 0.06, 1.2, 0, y - 0.03, 0, undefined, 0.01)];
  for (const s of [-1, 1]) {
    out.push(slab(SUIT, w * 2, 0.4, 0.05, 0, y + 0.2, s * 0.58, undefined, 0.015), slab(BRASS, w * 2 + 0.04, 0.05, 0.08, 0, y + 0.43, s * 0.58, undefined, 0.012), slab(SUIT, 0.05, 0.3, 1.12, s * (w - 0.02), y + 0.15, 0, undefined, 0.012));
    for (const t of [-1, 1]) out.push(rod(BRASS, [[t * w, y + 0.3, s * 0.56], [t * w, 0.4, s * 0.6], [t * w * 0.9, 1.1, s * 0.62]], 0.02, 6, 7)); out.push(slab(CREAM, w * 1.5, 0.12, 0.012, 0, y + 0.22, s * 0.612, undefined, 0.004));
  }
  out.push(smooth(new THREE.ConeGeometry(0.95, 0.42, 8), SUIT, [0, 1.3, 0], [0, PI / 8, 0]), smooth(new THREE.CylinderGeometry(0.96, 0.93, 0.13, 8, 1, true), CREAM, [0, 1.04, 0], [0, PI / 8, 0]), ball(BRASS, 0, 1.54, 0, 0.06));
  return join(out);
};
const PAINT = [0xa03830, 0x2c6474, 0xb08a38, 0x5a3c6c];

const boat = () => { // long and narrow, the bow curled up; its deck is y = 0
  const L = FERRY.long / 2, out = [], N = 9, wide = (t) => 0.78 * Math.sqrt(Math.max(0.02, 1 - Math.abs(t * 2 - 1) ** 2.6));
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) {
    const a = i / N, b = (i + 1) / N, x = (-1 + a + b) * L, z = (wide(a) + wide(b)) / 2, turn = Math.atan2(wide(b) - wide(a), 2 * L / N), lift = Math.abs(a + b - 1) ** 3 * 0.35;
    for (const [y, k, c] of [[-0.12, 0.82, OAK], [0.1, 0.95, WOOD], [0.3, 1.04, OAK]]) out.push(slab(i % (N - 1) ? c : 0x2a1a10, 2 * L / N + 0.05, 0.24, 0.05, x, y + lift, s * z * k, [s * 0.22, -s * turn, 0], 0.012));
    out.push(slab(0x7c6448, 2 * L / N + 0.06, 0.05, 0.1, x, 0.44 + lift, s * z * 1.05, [0, -s * turn, 0], 0.012));
  }
  for (let i = 0; i < 11; i++) { const t = (i + 0.5) / 11; out.push(slab(i % 3 ? WOOD : 0x5a3e28, 0.35, 0.03, wide(t) * 1.86, (t * 2 - 1) * L, -0.02, 0, undefined, 0.006)); }
  for (const x of [-0.1, 0.62]) out.push(slab(OAK, 0.26, 0.05, 1.42, x - 0.2, 0.3, 0, undefined, 0.01));
  out.push(rod(OAK, [[L - 0.15, 0.1, 0], [L + 0.18, 0.6, 0], [L + 0.2, 1.15, 0], [L - 0.06, 1.42, 0], [L - 0.2, 1.24, 0]], 0.06, 20, 8), rod(OAK, [[-L + 0.15, 0, 0], [-L - 0.05, 0.4, 0], [-L - 0.02, 0.8, 0]], 0.06, 10, 8), ball(OAK, -L - 0.02, 0.84, 0, 0.09)); // low where you get in
  return join(out);
};
const lantern = () => join([ring(DARK, 0.07, 0.012, 0, 0.16, 0, [PI / 2, 0, 0], 16), can(DARK, 0.1, 0.12, 0.03, 0, 0.12, 0), can(DARK, 0.12, 0.1, 0.03, 0, -0.14, 0), ...[0, 1, 2, 3].map((i) => can(DARK, 0.008, 0.008, 0.26, Math.cos(i * PI / 2) * 0.09, 0, Math.sin(i * PI / 2) * 0.09, undefined, 6))]);
// Charon: one of us, more or less, who has been at it longer. Tall, thin, and pleased to see you.
const robe = () => join([
  turned(PLUM, [[0.34, 0], [0.33, 0.06], [0.25, 0.4], [0.19, 0.9], [0.17, 1.25], [0.2, 1.55], [0.15, 1.72], [0.06, 1.8]]), ring(0x2a1f38, 0.335, 0.02, 0, 0.03, 0, [PI / 2, 0, 0]),
  ring(BRASS, 0.185, 0.014, 0, 1.12, 0, [PI / 2, 0.1, 0]), rod(BRASS, [[0.1, 1.12, -0.15], [0.12, 0.9, -0.2], [0.1, 0.7, -0.24]], 0.012), ball(BRASS, 0.1, 0.66, -0.25, 0.03),
  ...[0, 1, 2, 3, 4].map((i) => rod(0x2a1f38, [[Math.sin(i * 1.26) * 0.17, 1.3, Math.cos(i * 1.26) * 0.17], [Math.sin(i * 1.26) * 0.215, 0.8, Math.cos(i * 1.26) * 0.215], [Math.sin(i * 1.26) * 0.33, 0.04, Math.cos(i * 1.26) * 0.33]], 0.012, 8, 5)),
  rod(PLUM, [[0, 1.7, 0], [0, 1.85, 0.03], [0, 1.95, 0]], 0.06, 8, 8),
]);
const hood = () => { // round the helmet, open at the front, with a point that has given up
  const g = new THREE.SphereGeometry(1, 26, 14, -PI * 0.2, PI * 1.4, 0, PI * 0.78), out = [smooth(g, PLUM, [0, 0.0, 0.03], undefined, [0.395, 0.375, 0.39])];
  out.push(rod(PLUM, [[0, 0.33, 0.1], [0, 0.42, 0.28], [0.03, 0.32, 0.46], [0.05, 0.14, 0.52]], 0.075, 14, 9), ball(BRASS, 0.055, 0.08, 0.52, 0.035), ring(PLUM, 0.25, 0.07, 0, -0.32, 0, [PI / 2, 0, 0], 26));
  return join(out);
};
const sleeve = () => join([rod(PLUM, [[0, 0, 0], [0, -0.3, 0.02], [0, -0.52, 0]], 0.05, 10, 8), smooth(new THREE.CylinderGeometry(0.05, 0.13, 0.32, 14, 1, true), PLUM, [0, -0.62, 0]), rod(DARK, [[0, -0.6, 0], [0, -0.88, 0]], 0.022, 6, 7), ball(DARK, 0, -0.92, 0, 0.045, 0.055, 0.04), ...[-1, 0, 1].map((i) => rod(DARK, [[i * 0.022, -0.94, 0], [i * 0.036, -1.01, -0.01], [i * 0.036, -1.07, -0.03]], 0.011, 6, 5))]);
const beetle = () => join([
  ball(0x24483c, 0, 0.09, 0.03, 0.11, 0.06, 0.16), ball(0x3c2c4c, 0, 0.09, -0.14, 0.085, 0.05, 0.06), ball(DARK, 0, 0.08, -0.21, 0.05, 0.035, 0.04), slab(DARK, 0.008, 0.01, 0.3, 0, 0.148, 0.03, undefined, 0.002),
  ...[-1, 1].flatMap((s) => [rod(BONE, [[s * 0.03, 0.08, -0.23], [s * 0.1, 0.1, -0.31], [s * 0.07, 0.11, -0.4], [s * 0.02, 0.1, -0.42]], 0.013), ...[-0.12, 0.02, 0.14].map((z, i) => rod(DARK, [[s * 0.08, 0.08, z], [s * 0.17, 0.11, z + (i - 1) * 0.05], [s * 0.23, 0.02, z + (i - 1) * 0.12]], 0.009, 8, 5))]),
  can(STEEL, 0.004, 0.004, 0.2, 0, 0.2, 0.03, undefined, 5), ball(BRASS, 0, 0.3, 0.03, 0.012),
]);
const sled = () => join([ // you on top, runners towards -z
  ...[-0.2, -0.07, 0.07, 0.2].map((x) => slab(0x9a6a3c, 0.11, 0.025, 1.15, x, 0.2, 0.05, undefined, 0.006)), ...[-0.36, 0.05, 0.46].map((z) => slab(RED, 0.5, 0.03, 0.06, 0, 0.175, z, undefined, 0.006)),
  ...[-1, 1].flatMap((s) => [rod(STEEL, [[s * 0.23, 0.02, 0.62], [s * 0.23, 0.015, 0], [s * 0.23, 0.02, -0.55], [s * 0.23, 0.12, -0.78], [s * 0.23, 0.3, -0.84], [s * 0.23, 0.36, -0.72]], 0.016, 26, 6), ...[-0.36, 0.05, 0.46].map((z) => slab(RED, 0.03, 0.15, 0.04, s * 0.23, 0.09, z, undefined, 0.006))]),
  rod(RED, [[-0.23, 0.36, -0.72], [0, 0.38, -0.7], [0.23, 0.36, -0.72]], 0.018, 8, 6), rod(CREAM, [[-0.2, 0.36, -0.7], [-0.12, 0.27, -0.3], [0, 0.24, -0.1], [0.12, 0.27, -0.3], [0.2, 0.36, -0.7]], 0.009, 18, 5),
]);
const grille = () => join([...Array.from({ length: 7 }, (_, i) => slab(STEEL, 0.96, 0.07, 0.03, 0, -0.38 + i * 0.125, 0, [0.7, 0, 0], 0.005)), ...[-1, 1].flatMap((s) => [slab(DARK, 0.04, 0.94, 0.05, s * 0.48, 0, 0, undefined, 0.006), ...[-1, 1].map((t) => can(BRASS, 0.018, 0.018, 0.02, s * 0.48, t * 0.42, 0.03, [PI / 2, 0, 0], 6))])]);
const hand = () => join([rod(BONE, [[0, -0.5, 0], [0.02, -0.2, 0], [0, 0.05, 0]], 0.034, 10, 7), ball(BONE, 0, 0.09, 0, 0.045, 0.055, 0.025), ...[-1.5, -0.5, 0.5, 1.5].map((i) => rod(BONE, [[i * 0.02, 0.12, 0], [i * 0.036, 0.19, -0.015], [i * 0.04, 0.24, -0.06]], 0.0095, 6, 5)), rod(BONE, [[0.04, 0.07, 0], [0.085, 0.12, -0.02], [0.09, 0.16, -0.05]], 0.0105, 6, 5)]);
const bigBell = () => join([turned(BRASS, [[0.001, 0.78], [0.12, 0.77], [0.2, 0.66], [0.25, 0.36], [0.34, 0.1], [0.44, 0], [0.4, 0.01]]), ball(DARK, 0, 0.02, 0, 0.09), can(DARK, 0.02, 0.02, 0.4, 0, 0.2, 0, undefined, 6), slab(OAK, 1.6, 0.16, 0.18, 0, 0.88, 0, undefined, 0.02)]);

// What lava looks like, in a pit and in the Styx: black skin that cracks and closes, and what is
// under it. river: how long it is, once round (m); its pattern then runs along it, in metres (uv).
const molten = (flow, river = 0) => new THREE.ShaderMaterial({ uniforms: { uFlow: flow, tStrokes: GI.tStrokes, uFog: { value: new THREE.Color(0x120302) } },
  vertexShader: `varying vec3 vAt; varying vec2 vOn; varying float vFar; void main() { vec4 w = modelMatrix * vec4( position, 1.0 ); vAt = w.xyz; vOn = ${river ? 'uv' : 'w.xz'}; vec4 e = viewMatrix * w; vFar = length( e.xyz ); gl_Position = projectionMatrix * e; }`,
  fragmentShader: `uniform float uFlow; uniform sampler2D tStrokes; uniform vec3 uFog; varying vec3 vAt; varying vec2 vOn; varying float vFar;
    vec2 hash( vec2 p ) { ${river ? `p.x = mod( p.x, ${Math.round(river * 1.9)}.0 );` : ''} return fract( sin( vec2( dot( p, vec2( 127.1, 311.7 ) ), dot( p, vec2( 269.5, 183.3 ) ) ) ) * 43758.5453 ); }
    void main() { vec2 p = ${river ? `vec2( vOn.x * ${(Math.round(river * 1.9) / river).toFixed(6)} - uFlow * 1.05, vOn.y * 1.9 )` : 'vOn * 1.9'}, c = floor( p ), f = fract( p ); float a = 9.0, b = 9.0;
      for ( int j = -1; j <= 1; j++ ) for ( int i = -1; i <= 1; i++ ) { vec2 g = vec2( float( i ), float( j ) ), h = hash( c + g ); float d = length( g + 0.5 + 0.42 * sin( uFlow * 0.5 + 6.283 * h ) - f ); if ( d < a ) { b = a; a = d; } else b = min( b, d ); }
      float crack = 1.0 - smoothstep( 0.02, 0.22 + 0.08 * sin( uFlow + ${river ? 'hash( c ).x * 6.0' : 'c.x * 1.7 + c.y'} ), b - a ), grit = texture2D( tStrokes, vAt.xz * 0.4 ).b;
      ${river ? 'crack = mix( crack, 0.42, smoothstep( 9.0, 26.0, vFar ) );' : ''}
      gl_FragColor = vec4( mix( vec3( 0.07, 0.009, 0.003 ) * ( 0.6 + grit ), vec3( ${river ? '1.3, 0.31, 0.035' : '1.5, 0.36, 0.04'} ), crack * crack ), 1.0 );
      ${river ? 'gl_FragColor.rgb = mix( uFog, gl_FragColor.rgb, exp( -vFar * vFar * 0.0011 ) );' : ''}
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });

export function createGear(level, scene, preset) {
  const gear = level.gear || [], of = (kind) => gear.filter((g) => g.kind === kind), snow = level.site === 'snow';
  if (!gear.length && !snow) return null;
  const textures = getTextures(preset), solid = lit(new THREE.MeshStandardMaterial({ vertexColors: true, map: textures.metal, roughness: 0.55, metalness: 0.08 }));
  const plain = (color, more) => new THREE.MeshBasicMaterial({ color, ...more }), glow = plain(0xffc070), up = V(0, 1, 0);
  const put = (g, parent = scene, mat = solid) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = mat === solid; parent.add(m); return m; };
  const many = (g, n, mat = solid) => { const m = new THREE.InstancedMesh(g, mat, n); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = mat === solid; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(0, 0, 0), S = V(1, 1, 1), C = new THREE.Color();
  const spin = (g) => Math.atan2(g.face[0], g.face[1]), set = (mesh, i, x, y, z, yaw = 0, k = 1) => mesh.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(up, yaw), S.setScalar(k)));
  const works = Object.assign([], { warm: [] }), heard = []; // works: what to do each frame. heard: loops, for foley.js
  const own = (room, ...list) => { for (const o of list) o.userData.at = room; };
  let time = 0, afloat = null;

  // ---- The wheel ----
  for (const g of of('wheel')) {
    const all = new THREE.Group(), turning = new THREE.Group(); all.position.set(...g.pos); all.rotation.y = spin(g); all.add(turning); scene.add(all); put(rims(), turning);
    const lamps = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.045, 0), glow, 48); for (let i = 0; i < 48; i++) { const a = (i / 24) * TAU; lamps.setMatrixAt(i, M.makeTranslation(Math.cos(a) * WHEEL.r, Math.sin(a) * WHEEL.r, i < 24 ? 0.86 : -0.86)); } turning.add(lamps);
    const cars = new THREE.InstancedMesh(car(), solid, WHEEL.cars); cars.castShadow = cars.receiveShadow = true; cars.frustumCulled = false; for (let i = 0; i < WHEEL.cars; i++) cars.setColorAt(i, C.set(PAINT[i % 4])); all.add(cars);
    own(g.room, all); heard.push({ name: 'wheelTurn', at: g.pos, gain: 0.55, reach: 30 });
    works.push((dt, { sim, alpha, cur, seen }) => {
      if (seen && !seen.has(g.room)) return;
      // On it yourself, the wheel is where your seat is; from the ground it is where the clock says.
      const a = (cur.ride?.kind === 'wheel' ? cur.ride.a : wheelTurn(sim)) - (1 - alpha) * WHEEL.turn * TICK_DT;
      turning.rotation.z = a; for (let i = 0; i < WHEEL.cars; i++) { const b = a + (i / WHEEL.cars) * TAU; cars.setMatrixAt(i, M.makeTranslation(Math.cos(b) * WHEEL.r, Math.sin(b) * WHEEL.r, 0)); } cars.instanceMatrix.needsUpdate = true;
    });
  }

  // ---- The Styx, the boat and its ferryman ----
  if (level.river) {
    const { river } = level, flow = { value: 0 }, fire = molten(flow, river.long), roomAt = (x, z) => level.rooms.find((o) => river.rooms.includes(o.id) && x >= o.x && x <= o.x + o.w && z >= o.z && z <= o.z + o.d)?.id;
    // A ribbon along its middle, cut by room. It runs on under the banks, so that the bends are filled.
    const n = Math.round(river.long), ribbons = new Map();
    for (let i = 0; i < n; i++) {
      const [u0, u1] = [i, i + 1].map((k) => (k / n) * river.long), a = riverAt(river, u0), b = riverAt(river, u1 - 1e-6), id = roomAt((a.x + b.x) / 2, (a.z + b.z) / 2), g = ribbons.get(id) || { at: [], uv: [], index: [] }, k = g.at.length / 3; ribbons.set(id, g);
      for (const [p, u] of [[a, u0], [b, u1]]) for (const v of [-3, river.half + 0.05]) { g.at.push(p.x - p.dz * v, river.y, p.z + p.dx * v); g.uv.push(u, v); }
      g.index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
    for (const [id, { at, uv, index }] of ribbons) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); fire.side = THREE.DoubleSide; own(id, put(g, scene, fire)); }
    // A flame on each post of a landing: that is how you find one from the far end of a side.
    const wickAt = (s) => turned(0xffffff, [[0.001, 0], [0.06, 0.03], [0.085, 0.09], [0.05, 0.19], [0.022, 0.29], [0.001, 0.36]], 9).translate(s * (STYX.gate / 2 + 0.12), 1.79, 0), wick = join([wickAt(-1), wickAt(1)]), torch = plain(0xff9a48), torches = [];
    for (const g of of('dock')) { const m = put(wick, scene, torch); m.position.set(g.pos[0], 0, g.pos[2]); m.rotation.y = spin(g); own(g.room, m); torches.push(m); }
    // Hands and bubbles: only the ones near you exist, and each always comes up in the same place.
    const HANDS = 12, POPS = 26, hands = many(hand(), HANDS), pops = many(new THREE.IcosahedronGeometry(1, 1), POPS, plain(0xd85a18)), turnOf = (k, m) => ((k % m) + m) % m;
    const ferry = new THREE.Group(), man = new THREE.Group(), head = new THREE.Group(), arms = [1, -1].map((s) => { const a = new THREE.Group(); a.position.set(s * 0.17, 1.58, 0); put(sleeve(), a); man.add(a); return a; }), face = createFace(), oar = put(join([can(OAK, 0.022, 0.028, 3.1, 0, 0, 0, undefined, 8), slab(OAK, 0.17, 0.6, 0.03, 0, -1.7, 0, undefined, 0.012)]), man), light = put(lantern(), ferry), flame = put(new THREE.IcosahedronGeometry(0.05, 1), ferry, glow);
    put(boat(), ferry); put(robe(), man); head.position.y = 2.12; head.add(new THREE.Mesh(tinted(helmet(), 0x74687c), solid), new THREE.Mesh(visor(), face.material)); put(hood(), head); man.add(head); man.position.set(-1.35, 0, 0); ferry.add(man); light.position.set(FERRY.long / 2 - 0.2, 1.06, 0); flame.position.copy(light.position); scene.add(ferry);
    own(river.rooms, hands, pops); let here = 0; heard.push({ name: 'lava', gain: 0.55, reach: 15, near: () => { const p = riverAt(river, here); return [p.x, -0.3, p.z]; } });
    let wave = 0, talk = 0, was = false, stroke = 0;
    works.push((dt, { view, alpha, cur, seen, events }) => {
      const b = view.boat; if (!b) return; flow.value = (flow.value + dt) % 2000; here = riverNear(river, cur.x, cur.z);
      const mine = cur.ride?.kind === 'boat' ? cur.ride : null, trip = mine ? { from: mine.from, to: mine.to, t: mine.t, quick: mine.quick } : b, going = (mine || b).going, at = boatAt(river, { ...trip, t: Math.max(0, trip.t - (going ? (1 - alpha) * TICK_DT : 0)) }); afloat = at;
      if (events.some((e) => e[1] === 'charon')) { talk = 2.6; if (!going) wave = 2.4; }
      const home = roomAt(at.x, at.z); ferry.visible = !seen || seen.has(home) || !!mine;
      if (seen && !river.rooms.some((id) => seen.has(id))) return;
      const bob = Math.sin(time * 1.3) * 0.012; ferry.position.set(at.x, at.y + bob, at.z); ferry.rotation.set(Math.sin(time * 0.9) * 0.012, Math.atan2(-at.dz, at.dx), 0);
      wave = Math.max(0, wave - dt); talk = Math.max(0, talk - dt); if (going && !was) wave = 0; was = going;
      const dx = cur.x - at.x, dz = cur.z - at.z, near = Math.hypot(dx, dz) < 7;
      // Looks where he is going when he rows, and at you when he does not. (The model faces -z.)
      const lx = dx * at.dx + dz * at.dz + 1.35, lz = -dx * at.dz + dz * at.dx, to = going || !near ? -PI / 2 : Math.atan2(-lx, -lz); man.rotation.y += Math.atan2(Math.sin(to - man.rotation.y), Math.cos(to - man.rotation.y)) * (1 - Math.exp(-3 * dt));
      stroke = going ? stroke + dt * 2.1 : ease(stroke, Math.round(stroke / TAU) * TAU, 2, dt); const s = Math.sin(stroke), c = Math.cos(stroke);
      man.position.y = Math.sin(time * 1.6) * 0.012 + Math.max(0, Math.sin(wave * 9)) * 0.03 * (wave > 0 ? 1 : 0); man.rotation.x = going ? s * 0.07 : 0;
      oar.position.set(0.52, 1.0 + c * 0.06, -0.12 - s * 0.16); oar.rotation.set(0.12 + s * 0.22, 0, 0.1);
      arms[0].rotation.set(0.95 + s * 0.2, 0, 0.32); arms[1].rotation.set(wave > 0 ? 2.7 : going ? 1.05 + s * 0.25 : 0.12, 0, wave > 0 ? -0.5 + Math.sin(time * 9) * 0.35 : going ? 0.5 : -0.12);
      head.rotation.set(Math.sin(time * 0.8) * 0.05 + (talk > 0 ? Math.sin(time * 11) * 0.045 : 0), 0, Math.sin(time * 0.6) * 0.07); face.update(dt, {}, talk > 0 || (near && !going) ? 'happy' : 'smile');
      flame.scale.setScalar(0.9 + Math.sin(time * 13) * 0.12);
      const many_ = Math.round(river.long / 3.4), first = Math.round((here / river.long) * many_) - HANDS / 2; // one every 3.4 m
      for (let i = 0; i < HANDS; i++) { const k = turnOf(first + i, many_), p = riverAt(river, ((k + seeded(k) * 0.6) / many_) * river.long), v = (seeded(k + 20) - 0.6) * 1.9, o = seeded(k + 40) * 20, up_ = Math.max(0, Math.sin(time * 0.35 + o)); set(hands, i, p.x - p.dz * v, -0.66 + up_ * 0.66, p.z + p.dx * v, o + Math.sin(time + o) * 0.3, 0.8 + seeded(k + 60) * 0.5); }
      const all = Math.round(river.long / 1.1), start = Math.round((here / river.long) * all) - POPS / 2;
      for (let i = 0; i < POPS; i++) { const k = turnOf(start + i, all), t = time * (0.35 + seeded(k) * 0.3) + seeded(k + 9) * 7, turn = Math.floor(t), p = riverAt(river, ((k + seeded(k * 7 + turn)) / all) * river.long), v = (seeded(k * 11 + turn * 3) - 0.5) * 2.3; set(pops, i, p.x - p.dz * v, river.y - 0.02, p.z + p.dx * v, 0, Math.max(0.001, Math.sin((t - turn) * PI) * (0.05 + seeded(k + 3) * 0.1))); }
      torches.forEach((m, i) => { m.scale.y = 1 + Math.sin(time * 9 + i) * 0.03; });
      hands.instanceMatrix.needsUpdate = pops.instanceMatrix.needsUpdate = true;
    });
    works.dispose = () => face.dispose();
  }
  const lavas = [...(level.pits || []).filter((p) => p.kind === 'lava'), ...(level.arm ? [level.arm] : [])]; // the arm of the Styx through the street looks the same
  if (lavas.length) {
    const flow = { value: 0 }, hot = molten(flow);
    for (const p of lavas) { const m = put(new THREE.PlaneGeometry(p.x1 - p.x0, p.z1 - p.z0).rotateX(-PI / 2), scene, hot); m.position.set((p.x0 + p.x1) / 2, p.y + 0.012, (p.z0 + p.z1) / 2); own(p.room, m); } works.push((dt) => { flow.value += dt; });
    const n = lavas.length * 7, pops = many(new THREE.IcosahedronGeometry(1, 1), n, plain(0xd85a18)); for (const p of lavas) heard.push({ name: 'lava', at: [(p.x0 + p.x1) / 2, -0.5, (p.z0 + p.z1) / 2], gain: 0.5, reach: 11 });
    works.push(() => { for (let i = 0; i < n; i++) { const p = lavas[Math.floor(i / 7)], t = time * (0.35 + seeded(i) * 0.3) + seeded(i + 9) * 7, turn = Math.floor(t), k = t - turn, a = seeded(i * 7 + turn), b = seeded(i * 11 + turn * 3); set(pops, i, p.x0 + 0.2 + a * (p.x1 - p.x0 - 0.4), p.y - 0.02, p.z0 + 0.2 + b * (p.z1 - p.z0 - 0.4), 0, Math.max(0.001, Math.sin(k * PI) * (0.05 + seeded(i + 3) * 0.1))); } pops.instanceMatrix.needsUpdate = true; });
  }

  // Worn stones along the arm of the Styx, and across the ends of every crossing. Drawn only: nothing to trip over.
  if (level.arm) {
    const { room, x0, x1, ends, spans } = level.arm, out = [], wide = spans.flat().concat(ends).sort((a, b) => a - b), stone = (along, x, z, long, k) => { const c = [0x4a3a38, 0x3c302e, 0x564440][Math.floor(seeded(k) * 3)], up = 0.035 + seeded(k + 5) * 0.05, fat = 0.2 + seeded(k + 2) * 0.1; out.push(slab(c, along ? fat : long - 0.025, up * 2, along ? long - 0.025 : fat, x, 0, z, [0, (seeded(k + 8) - 0.5) * 0.09, 0], 0.02)); };
    let k = 1; for (let i = 0; i + 1 < wide.length; i += 2) { const a = wide[i], b = wide[i + 1], n = Math.max(1, Math.round((b - a) / 0.62)); for (let j = 0; j < n; j++) for (const x of [x0 - 0.09, x1 + 0.09]) stone(true, x, a + ((b - a) * (j + 0.5)) / n, (b - a) / n, k++); for (const z of [a - 0.09, b + 0.09]) for (let j = 0; j < 4; j++) stone(false, x0 + ((x1 - x0) * (j + 0.5)) / 4, z, (x1 - x0) / 4, k++); }
    own(room, put(join(out)));
  }

  // ---- Drips: the bag empties, and the tube runs to whoever is on it ----
  const drips = of('drip'); if (drips.length) {
    const skin = lit(new THREE.MeshStandardMaterial({ color: 0x8c9c98, roughness: 0.3, transparent: true, opacity: 0.4, depthWrite: false })), full = plain(0x3c8c4c);
    put(join(drips.map((g) => can(STEEL, 0.02, 0.02, 0.06, g.pos[0], g.pos[1] + 0.2, g.pos[2])).concat(drips.map((g) => rod(STEEL, [[g.pos[0], g.pos[1] - 0.17, g.pos[2]], [g.pos[0], g.pos[1] - 0.6, g.pos[2] + 0.04], [g.pos[0] + 0.03, g.pos[1] - 0.5, g.pos[2] + 0.06]], 0.006, 12, 5)))));
    const shape = new THREE.CapsuleGeometry(0.085, 0.16, 3, 10).scale(1, 1, 0.5), bags = many(shape, drips.length, skin), fill = many(new THREE.CylinderGeometry(0.066, 0.066, 1, 10).translate(0, 0.5, 0).scale(1, 1, 0.5), drips.length, full), tubes = many(new THREE.CylinderGeometry(0.005, 0.005, 1, 5), drips.length, plain(0x2c5438));
    const a = V(), b = V(), d = V();
    works.push((dt, { view, me, cur, others }) => { drips.forEach((g, i) => {
      const s = view.gear?.[g.id] || { left: DRIP.holds }, yaw = spin(g); set(bags, i, g.pos[0], g.pos[1], g.pos[2], yaw); fill.setMatrixAt(i, M.compose(P.set(g.pos[0], g.pos[1] - 0.14, g.pos[2]), Q.setFromAxisAngle(up, yaw), S.set(1, Math.max(0.001, 0.26 * (s.left / DRIP.holds)), 1)));
      const who = s.by && (s.by === me ? cur : others.find((o) => o.id === s.by)?.state); if (!who) return set(tubes, i, 0, -50, 0);
      a.set(g.pos[0], g.pos[1] - 0.17, g.pos[2]); b.set(who.x, who.y + 0.95, who.z); d.subVectors(b, a); const long = d.length(); tubes.setMatrixAt(i, M.compose(a.add(b).multiplyScalar(0.5), Q.setFromUnitVectors(up, d.normalize()), S.set(1, long, 1)));
    }); for (const m of [bags, fill, tubes]) m.instanceMatrix.needsUpdate = true; });
  }

  // ---- Behind glass ----
  const bugs = of('bugs'); if (bugs.length) {
    const pane = many(new THREE.BoxGeometry(1.16, 0.38, 0.56), bugs.length, lit(new THREE.MeshStandardMaterial({ color: 0x4c6068, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false }))), frames = many(join([...[-1, 1].flatMap((s) => [...[-1, 1].map((t) => slab(BRASS, 0.025, 0.4, 0.025, s * 0.585, 0.2, t * 0.285, undefined, 0.004)), slab(BRASS, 1.19, 0.022, 0.025, 0, 0.395, s * 0.285, undefined, 0.004), slab(BRASS, 0.025, 0.022, 0.57, s * 0.585, 0.395, 0, undefined, 0.004)]), slab(0xa89878, 1.14, 0.02, 0.54, 0, 0.01, 0, undefined, 0.003)]), bugs.length);
    const pinned = many(beetle(), bugs.length * 2), bits = many(join(Array.from({ length: 26 }, (_, i) => { const a = seeded(i) * TAU, r = 0.1 + seeded(i + 30) * 0.75, k = 0.03 + seeded(i + 60) * 0.06; return smooth(new THREE.CircleGeometry(k, 3), 0x9cb0b4, [Math.cos(a) * r, 0.012 + (i % 4) * 0.004 - (Math.abs(Math.cos(a) * r) < 0.5 && Math.abs(Math.sin(a) * r) < 0.24 ? 0 : 0.84), Math.sin(a) * r], [-PI / 2 + (seeded(i + 90) - 0.5) * 0.5, 0, a]); })), bugs.length);
    let was = ''; works.push((dt, { view }) => { const key = bugs.map((g) => (view.gear?.[g.id]?.broken ? 1 : 0)).join(''); if (key === was) return; was = key; bugs.forEach((g, i) => { const broken = key[i] === '1', yaw = spin(g), [x, y, z] = g.pos; set(pane, i, x, y + 0.2, z, yaw, broken ? 0 : 1); set(frames, i, x, y, z, yaw); set(bits, i, x, y + 0.012, z, yaw, broken ? 1 : 0); for (const s of [0, 1]) set(pinned, i * 2 + s, x + Math.cos(yaw) * (s - 0.5) * 0.56, y + 0.02, z - Math.sin(yaw) * (s - 0.5) * 0.56, yaw + PI + (seeded(i * 2 + s) - 0.5) * 0.5, broken ? 0 : 0.78 + seeded(i + s * 5) * 0.25); }); for (const m of [pane, frames, bits, pinned]) m.instanceMatrix.needsUpdate = true; });
  }

  // ---- Vents, sleds ----
  const vents = of('vent'); if (vents.length) {
    const dark = many(new THREE.PlaneGeometry(0.98, 0.98), vents.length, plain(0x020304)), front = many(grille(), vents.length); let loose = new Map();
    works.push((dt, { events }) => { for (const e of events) if (e[1] === 'vent' || e[1] === 'ventback') { const n = vents.findIndex((g) => Math.hypot(g.pos[0] - e[2], g.pos[2] - e[4]) < 2.5); if (n >= 0) loose.set(n, 1.2); } vents.forEach((g, i) => { const k = loose.get(i) || 0; if (k > 0) loose.set(i, k - dt); const yaw = spin(g); set(dark, i, g.pos[0] - g.face[0] * 0.06, 0.49, g.pos[2] - g.face[1] * 0.06, yaw); front.setMatrixAt(i, M.compose(P.set(g.pos[0] + g.face[0] * 0.03, 0.5, g.pos[2] + g.face[1] * 0.03), Q.setFromEuler(new THREE.Euler(k > 0 ? Math.sin(k * 26) * 0.12 * k : 0, yaw, 0, 'YXZ')), S.setScalar(1))); }); if (loose.size || !front.userData.once) { front.userData.once = true; front.instanceMatrix.needsUpdate = dark.instanceMatrix.needsUpdate = true; } });
  }
  const sleds = of('sled'); if (sleds.length) {
    const all = many(sled(), sleds.length + 4); all.castShadow = true;
    works.push((dt, { view, cur, others, yaw }) => {
      sleds.forEach((g, i) => { const gone = view.gear?.[g.id]?.taken; set(all, i, g.pos[0], g.pos[1] + 0.02, g.pos[2], spin(g) + 0.2, gone ? 0 : 1); });
      const on = [cur.sled && !(cur.out > 0) ? { ...cur, yaw, own: true } : null, ...others.map((o) => (o.state.sled ? o.state : null))]; // under you, or on your back
      for (let i = 0; i < 4; i++) { const s = on[i], sliding = s?.mode === 'slide', fast = s && Math.hypot(s.vx, s.vz) > 1, way = sliding && fast ? Math.atan2(-s.vx, -s.vz) : s?.yaw || 0; if (!s || (s.own && !sliding)) { set(all, sleds.length + i, 0, -50, 0); continue; } if (sliding) set(all, sleds.length + i, s.x - Math.sin(way) * 0.25, s.y + 0.01, s.z - Math.cos(way) * 0.25, way); else all.setMatrixAt(sleds.length + i, M.compose(P.set(s.x + Math.sin(way) * 0.42, s.y + 0.62, s.z + Math.cos(way) * 0.42), Q.setFromEuler(new THREE.Euler(PI / 2, way, 0, 'YXZ')), S.setScalar(0.75))); }
      all.instanceMatrix.needsUpdate = true;
    });
  }

  // ---- The piles to scoop from: a low, slumped heap with a scoop taken out of it ----
  const heaps = of('pile'); if (heaps.length) {
    const g = new THREE.CircleGeometry(1, 30, 0, TAU), at = [], col = [], uv = [], index = [], R = 11, A = 30, tone = new THREE.Color(); g.dispose();
    const wob = (x, z) => Math.sin(x * 5.1 + z * 2.3) * 0.5 + Math.sin(z * 7.7 - x * 3.1 + 1) * 0.3 + Math.sin(x * 13 + z * 11) * 0.2;
    for (let r = 0; r <= R; r++) for (let a = 0; a < A; a++) {
      const k = r / R, w = (a / A) * TAU, wide = 1 + 0.1 * Math.sin(w * 3 + 1) + 0.06 * Math.sin(w * 7), x = Math.cos(w) * k * 0.86 * wide, z = Math.sin(w) * k * 0.68 * wide - 0.03 * (1 - k), dent = Math.exp(-(((x - 0.24) / 0.17) ** 2 + ((z - 0.3) / 0.15) ** 2));
      const y = 0.545 * Math.max(0, 1 - k ** 1.75) ** 1.08 * (1 + 0.1 * wob(x, z)) + 0.018 * wob(x * 2, z * 2) * (1 - k) - dent * 0.13; tone.set(0x6a7682).lerp(tone.clone().set(0x46525e), Math.min(1, k ** 5 * 0.8 + dent * 0.5 + Math.max(0, -wob(x * 1.4, z * 1.4)) * 0.3)); at.push(x, Math.max(0.004, y), z); col.push(tone.r, tone.g, tone.b); uv.push(x, z);
    }
    for (let r = 0; r < R; r++) for (let a = 0; a < A; a++) { const b = (a + 1) % A, p = r * A + a, q = r * A + b, s = p + A, t = q + A; index.push(p, q, s, q, t, s); }
    const heap = new THREE.BufferGeometry(); heap.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); heap.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); heap.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); heap.setIndex(index); heap.computeVertexNormals();
    const all = many(heap, heaps.length, lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }))); all.castShadow = all.receiveShadow = true;
    heaps.forEach((h, i) => set(all, i, h.pos[0] + 0.06 * h.face[0], h.pos[1] - 0.46, h.pos[2] + 0.06 * h.face[1], spin(h))); all.instanceMatrix.needsUpdate = true;
  }

  // ---- Snowballs, and what they leave ----
  if (snow) {
    const N = 14, F = 90, balls = many(new THREE.IcosahedronGeometry(0.075, 1), N, lit(new THREE.MeshStandardMaterial({ color: 0x9aa8b4, roughness: 1 }))), flakes = many(new THREE.IcosahedronGeometry(1, 0), F, balls.material), flying = [], bits = Array.from({ length: F }, () => ({ left: 0 })); let next = 0;
    works.push((dt, { events }) => {
      for (const [, what, ...e] of events) {
        if (what === 'ball' && flying.length < N) flying.push({ x: e[0], y: e[1], z: e[2], vx: e[3], vy: e[4], vz: e[5], age: 0 });
        if (what === 'splat') { const b = flying.reduce((a, o) => (!a || Math.hypot(o.x - e[0], o.y - e[1], o.z - e[2]) < Math.hypot(a.x - e[0], a.y - e[1], a.z - e[2]) ? o : a), null); if (b) flying.splice(flying.indexOf(b), 1); for (let i = 0; i < 22; i++) Object.assign(bits[next = (next + 1) % F], { x: e[0], y: e[1], z: e[2], vx: (Math.random() - 0.5) * 4, vy: Math.random() * 2.6, vz: (Math.random() - 0.5) * 4, r: 0.008 + Math.random() * 0.018, left: 0.5 + Math.random() * 0.5 }); }
      }
      for (const b of flying) { b.age += dt; b.vy -= SNOWBALL.fall * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; } while (flying[0]?.age > 4) flying.shift();
      for (let i = 0; i < N; i++) { const b = flying[i]; if (b) set(balls, i, b.x, b.y, b.z, b.age * 9); else set(balls, i, 0, -50, 0); }
      bits.forEach((b, i) => { if (b.left > 0) { b.left -= dt; b.vy -= 9 * dt; b.x += b.vx * dt; b.y = Math.max(0.01, b.y + b.vy * dt); b.z += b.vz * dt; } set(flakes, i, b.x || 0, b.left > 0 ? b.y : -50, b.z || 0, i, b.left > 0 ? b.r * Math.min(1, b.left * 3) : 0.001); });
      balls.instanceMatrix.needsUpdate = flakes.instanceMatrix.needsUpdate = true;
    });
  }

  // ---- One of each: the breaker, the bell, the board, the transmitter ----
  const at = (g, parent = scene) => { const o = new THREE.Group(); o.position.set(...g.pos); o.rotation.y = spin(g); parent.add(o); own(g.room, o); return o; };
  for (const g of of('breaker')) {
    const o = at(g), lever = new THREE.Group(), lamp = put(new THREE.SphereGeometry(0.035, 10, 8), o, plain(0xffb050)); put(join([slab(DARK, 0.46, 0.76, 0.05, 0, 0, 0.01, undefined, 0.01), slab(STEEL, 0.12, 0.42, 0.05, 0, 0.02, 0.05, undefined, 0.01), slab(0xc89a30, 0.4, 0.1, 0.012, 0, -0.3, 0.04, undefined, 0.003), ...[-1, 1].map((s) => can(BRASS, 0.03, 0.03, 0.06, s * 0.14, 0.12, 0.05, [PI / 2, 0, 0], 10))]), o);
    lever.position.set(0, 0.02, 0.08); put(join([can(STEEL, 0.02, 0.02, 0.34, 0, 0.17, 0.02, undefined, 8), can(0xa03828, 0.032, 0.032, 0.18, 0, 0.36, 0.02, [0, 0, PI / 2], 12)]), lever); o.add(lever); lamp.position.set(0.15, 0.28, 0.05);
    works.push((dt, { view }) => { const rest = !!view.gear?.[g.id]?.rest; lever.rotation.x = ease(lever.rotation.x, rest ? 2.3 : 0.5, 14, dt); lamp.material.color.setHex(rest ? 0x301808 : Math.sin(time * 5) > 0 ? 0xffb050 : 0x8c5a20); });
  }
  for (const g of of('bell')) {
    const o = at(g), high = (g.high || 5) - 1.1 - g.pos[1], swing = new THREE.Group(), rope = new THREE.Group(); swing.position.y = high + 0.85; const b = put(bigBell(), swing); b.position.y = -0.85; o.add(swing, rope); rope.position.y = high; put(join([can(CREAM, 0.018, 0.018, high + 0.1, 0, -high / 2 + 0.05, 0, undefined, 7), ...[0, 0.35].map((y) => ball(CREAM, 0, -high - 0.05 + y, 0, 0.04)), can(RED, 0.034, 0.034, 0.5, 0, -high + 0.18, 0, undefined, 10)]), rope);
    let k = 0; works.push((dt, { events }) => { if (events.some((e) => e[1] === 'bell')) k = 7; k = Math.max(0, k - dt); const s = Math.sin((7 - k) * 3.6) * Math.min(1, k / 4); swing.rotation.x = s * 0.75; rope.position.y = high - Math.max(0, s) * 0.35 - (k > 6.6 ? (k - 6.6) * 1.2 : 0); rope.rotation.z = s * 0.04; });
  }
  for (const g of of('board')) {
    const o = at(g), board = panel(0.86, 0.56, 380, (c, w, h) => { c.fillStyle = '#4a3420'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1c120a'; c.lineWidth = 7; c.strokeRect(12, 12, w - 24, h - 24); const ink = '#d0b888'; [...'ABCDEFGHIJKLM'].forEach((l, i) => { const a = (i - 6) / 6; write(c, l, w / 2 + a * w * 0.4, h * 0.36 + a * a * 26, 36, ink); }); [...'NOPQRSTUVWXYZ'].forEach((l, i) => { const a = (i - 6) / 6; write(c, l, w / 2 + a * w * 0.38, h * 0.55 + a * a * 26, 36, ink); }); write(c, 'YES', w * 0.14, h * 0.14, 34, ink); write(c, 'NO', w * 0.86, h * 0.14, 34, ink); write(c, 'GOODBYE', w / 2, h * 0.88, 34, ink); }, { lit: false });
    board.mesh.rotation.x = -PI / 2; o.add(board.mesh); board.mesh.position.y = 0.004; board.mesh.receiveShadow = true;
    const pointer = put(join([cut(0x7c5a30, [[0, 0.085], [0.06, -0.01], [0.05, -0.06], [-0.05, -0.06], [-0.06, -0.01]], 0.014, [0, 0.03, 0], { rot: [-PI / 2, 0, 0], bevel: 0.003 }), ring(BRASS, 0.022, 0.004, 0, 0.04, 0.005, [PI / 2, 0, 0], 18), ...[[0, -0.06], [0.04, 0.04], [-0.04, 0.04]].map(([x, z]) => ball(BONE, x, 0.012, z, 0.01))]), o);
    let k = 0, tx = 0, tz = 0.02, hop = 0; works.push((dt, { events }) => { if (events.some((e) => e[1] === 'board')) k = 5; k = Math.max(0, k - dt); if ((hop -= dt) < 0) { hop = k ? 0.45 : 6 + Math.random() * 14; tx = (Math.random() - 0.5) * 0.6; tz = (Math.random() - 0.5) * 0.28; } pointer.position.x = ease(pointer.position.x, tx, k ? 9 : 0.8, dt); pointer.position.z = ease(pointer.position.z, tz, k ? 9 : 0.8, dt); pointer.rotation.y = Math.sin(time * 0.7) * 0.2 + pointer.position.x; });
  }
  for (const g of of('desk')) {
    const o = at(g), sign = panel(0.5, 0.17, 300, (c, w, h, on) => { c.fillStyle = on ? '#8c1c14' : '#1c1010'; c.fillRect(0, 0, w, h); write(c, 'ON AIR', w / 2, h / 2 + 3, 46, on ? '#ffd8a0' : '#54302c'); });
    put(join([slab(DARK, 0.8, 0.05, 0.5, 0, -0.07, 0, [0.12, 0, 0], 0.01), slab(DARK, 0.54, 0.21, 0.06, 0, 0.42, -0.24, undefined, 0.012), ...[-1, 1].map((s) => can(DARK, 0.012, 0.012, 0.4, s * 0.2, 0.15, -0.24, undefined, 6)), ...Array.from({ length: 12 }, (_, i) => can(i % 5 ? STEEL : RED, 0.018, 0.02, 0.035, -0.33 + (i % 6) * 0.075, -0.03, i < 6 ? -0.1 : 0.02, [0.12, 0, 0], 9)), slab(0xa03828, 0.12, 0.05, 0.12, 0.28, -0.02, -0.03, [0.12, 0, 0], 0.012)]), o); sign.at(0, 0.42, -0.2); o.add(sign.mesh);
    works.push((dt, { view }) => { sign.set(!view.gear?.[g.id]?.rest); });
  }

  // ---- The ball pit: they roll out of your way ----
  for (const g of of('balls')) {
    const n = Math.min(preset.rich === false ? 150 : 260, Math.round(g.w * g.d * 34)), all = many(new THREE.IcosahedronGeometry(0.1, 1), n), long = g.face[1] ? [1, 0] : [0, 1], hues = [0x9c3040, 0x34588c, 0xb08430, 0x68407c, 0x9c5c2c], white = new Float32Array(all.geometry.attributes.position.count * 3).fill(1); all.geometry.setAttribute('color', new THREE.BufferAttribute(white, 3));
    const list = Array.from({ length: n }, (_, i) => { const u = (seeded(i) - 0.5) * (g.w - 0.2), v = (seeded(i + 500) - 0.5) * (g.d - 0.2), y = 0.1 + seeded(i + 900) * 0.24; all.setColorAt(i, C.setHex(hues[i % 5])); return { x: g.pos[0] + long[0] * u - long[1] * v, y, z: g.pos[2] + long[1] * u + long[0] * v, hx: 0, hz: 0, hy: y }; }); for (const b of list) { b.hx = b.x; b.hz = b.z; }
    list.forEach((b, i) => set(all, i, b.x, b.y, b.z, i)); let stirred = 0;
    works.push((dt, { cur, others }) => {
      const in_ = [cur, ...others.map((o) => o.state)].filter((s) => Math.abs(s.x - g.pos[0]) < 3 && Math.abs(s.z - g.pos[2]) < 3 && s.y < 0.6); if (in_.length) stirred = 2; if ((stirred -= dt) < 0) return;
      list.forEach((b, i) => { for (const s of in_) { const dx = b.x - s.x, dz = b.z - s.z, d = Math.hypot(dx, dz) || 0.01; if (d < 0.45) { const k = (0.45 - d) / d * Math.min(1, dt * 14); b.x += dx * k; b.z += dz * k; b.y = Math.min(0.5, b.y + (0.45 - d) * dt * 6 * (0.5 + seeded(i))); } } b.x = ease(b.x, b.hx, 0.9, dt); b.z = ease(b.z, b.hz, 0.9, dt); b.y = ease(b.y, b.hy, 5, dt); set(all, i, b.x, b.y, b.z, i + b.x * 9); }); all.instanceMatrix.needsUpdate = true;
    });
  }

  // ---- The arcade's cameras (shared/sim/cameras.js): monitors, shutters, the vault, the fuse box, and the marks ----
  let inks = null; const { eyes } = level; if (eyes) {
    const x0 = Math.min(...level.rooms.map((r) => r.x)), z0 = Math.min(...level.rooms.map((r) => r.z)), w0 = Math.max(...level.rooms.map((r) => r.x + r.w)) - x0, d0 = Math.max(...level.rooms.map((r) => r.z + r.d)) - z0;
    eyes.desks.forEach(({ gear: g }, n) => {
      const o = at(g), light = put(new THREE.SphereGeometry(0.022, 10, 8), o, plain(0x70c060)), screen = panel(2.06, 0.98, 260, (c, w, h, [out, lost, busy]) => {
        c.fillStyle = '#04070a'; c.fillRect(0, 0, w, h); if (out) return;
        const mid = w * 0.6; c.strokeStyle = '#3c5478'; c.lineWidth = 3; c.strokeRect(6, 6, mid - 10, h - 12);
        const k = Math.min((mid - 40) / w0, (h - 40) / d0), ox = 6 + (mid - 10 - w0 * k) / 2, oz = (h - d0 * k) / 2; c.strokeStyle = '#54749c'; c.lineWidth = 2; for (const r of level.rooms) c.strokeRect(ox + (r.x - x0) * k, oz + (r.z - z0) * k, r.w * k, r.d * k);
        eyes.cams.forEach((e, i) => { const r = level.rooms.find((q) => q.id === e.room), x = ox + (r.x + r.w / 2 - x0) * k, y = oz + (r.z + r.d / 2 - z0) * k; c.fillStyle = '#c87838'; c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill(); write(c, String(i + 1), x, y + 1, 24, '#0a0c10'); });
        for (const [i, y] of [[0, 6], [1, h / 2 + 4]]) { c.strokeStyle = '#3c5478'; c.lineWidth = 3; c.strokeRect(mid + 4, y, w - mid - 10, h / 2 - 10); for (let q = 0; q < 26; q++) { c.fillStyle = `rgba(150, 170, 180, ${seeded(q + i * 40 + (lost ? 9 : 0)) * (lost ? 0.5 : 0.13)})`; c.fillRect(mid + 8, y + 4 + q * (h / 2 - 18) / 26, w - mid - 18, 3); } }
        write(c, lost ? 'NO PICTURE' : 'CAMERAS', mid + (w - mid) / 2, h * 0.25, 40, lost ? '#c85838' : '#8ca4c0'); write(c, busy ? 'IN USE' : 'SIT DOWN', mid + (w - mid) / 2, h * 0.75, 40, busy ? '#c87838' : '#90b080');
      });
      screen.at(0, 0.05, 0.012); screen.mesh.material.color.setScalar(0.75); o.add(screen.mesh); light.position.set(1.03, -0.43, 0.03);
      works.push((dt, { view, seen }) => { const d = view.desk; if (!d || (seen && !seen.has(g.room))) return; screen.set([d.out, d.bad.cams || !!d.boot, !!d.sit[n]]); light.material.color.setHex(d.out ? 0x180806 : d.bad.cams || d.bad.sound ? (Math.sin(time * 9) > 0 ? 0xd04020 : 0x301008) : 0x70c060); });
    });

    // Each shutter rolls down out of a box over its doorway.
    for (const s of eyes.shutters) {
      const { size } = shutterBox(s), w = Math.max(size[0], size[2]), h = s.height, all = new THREE.Group(), N = Math.ceil(h / 0.17), slats = new THREE.Group(); all.position.set(s.pos[0], 0, s.pos[2]); all.rotation.y = s.axis === 'x' ? PI / 2 : 0; scene.add(all); const [one, two] = level.doors.filter((d) => d.pos[0] === s.pos[0] && d.pos[2] === s.pos[2]).flatMap((d) => [d.a, d.b]); own([one, two], all);
      put(join([slab(0x565d59, w + 0.16, 0.2, 0.3, 0, h - 0.02, 0, undefined, 0.02), slab(0xb08a30, w + 0.1, 0.05, 0.31, 0, h - 0.1, 0, undefined, 0.006)]), all); all.add(slats);
      put(join([...Array.from({ length: N }, (_, i) => slab(i % 2 ? 0x474d4a : 0x565d59, w, h / N - 0.012, 0.05, 0, (i + 0.5) * h / N, 0, [i % 2 ? 0.14 : -0.14, 0, 0], 0.012)), slab(DARK, w, 0.09, 0.09, 0, 0.045, 0, undefined, 0.01), ...Array.from({ length: Math.round(w / 0.24) }, (_, i) => slab(i % 2 ? DARK : 0xb08a30, 0.24, 0.1, 0.015, -w / 2 + 0.12 + i * 0.24, 0.15, 0.045, [0, 0, 0.4], 0.003))]), slats);
      let k = 0; slats.position.y = h; slats.visible = false; works.push((dt, { view }) => { const to = s.rooms.some((r) => view.desk?.shut.includes(r)) ? 1 : 0; if (k === to) return; k = to ? Math.min(1, k + dt * 3.4) : Math.max(0, k - dt * 1.8); slats.visible = k > 0; slats.scale.y = Math.max(0.02, k); slats.position.y = h * (1 - k); });
      works.warm.push(() => { slats.visible = true; });
    }

    // The vault: a door with six buttons. A wheel turns, and it swings open.
    {
      const g = eyes.vault, o = at(g), { size } = vaultDoor(g), w = Math.max(size[0], size[2]), h = size[1], hinge = new THREE.Group(), door = new THREE.Group(), wheel = new THREE.Group(); hinge.position.set(-w / 2, 0, 0.03); door.position.set(w / 2, 1.01, -0.05); hinge.add(door); o.add(hinge);
      const PAINT = 0x3c4a48; put(join([slab(PAINT, w - 0.02, h - 0.02, 0.07, 0, 0, 0, undefined, 0.02), slab(DARK, w - 0.2, h - 0.18, 0.014, 0, 0, 0.034, undefined, 0.004), slab(PAINT, w - 0.24, h - 0.22, 0.02, 0, 0, 0.04, undefined, 0.006), slab(BRASS, 1.14, 0.78, 0.016, 0, 0.33, 0.052, undefined, 0.008), slab(DARK, 1.08, 0.72, 0.016, 0, 0.33, 0.058, undefined, 0.006),
        ...[-1, 1].flatMap((x) => [-0.8, -0.3, 0.75].map((y) => can(BRASS, 0.022, 0.026, 0.02, x * (w / 2 - 0.07), y, 0.045, [PI / 2, 0, 0], 10))), ...[-0.62, 0.62].map((y) => can(STEEL, 0.045, 0.045, 0.2, -w / 2 + 0.03, y, 0.045, undefined, 12))]), door);
      put(join([ring(BRASS, 0.19, 0.02, 0, 0, 0.09, undefined, 30), ...[0, 1, 2].map((i) => slab(BRASS, 0.38, 0.026, 0.024, 0, 0, 0.08, [0, 0, i * PI / 3], 0.006)), can(BRASS, 0.055, 0.06, 0.1, 0, 0, 0.04, [PI / 2, 0, 0], 16)]), wheel); wheel.position.set(0, -0.36, 0.03); door.add(wheel);
      const keys = panel(1.02, 0.66, 300, (c, W, H, [typed, lock]) => { c.fillStyle = '#17140f'; c.fillRect(0, 0, W, H); for (let k = 0; k < 6; k++) { const x = W / 2 + ((k % 3) - 1) * 96, y = H / 2 + (k < 3 ? -48 : 48), hot = typed.includes(k); c.fillStyle = lock ? '#46201a' : hot ? '#a8843a' : '#6a5a40'; c.beginPath(); c.roundRect(x - 41, y - 41, 82, 82, 12); c.fill(); c.strokeStyle = '#0c0a08'; c.lineWidth = 5; c.stroke(); drawMark(c, k, x, y, 56, lock ? '#8c4030' : '#14100c', lock ? '#46201a' : hot ? '#a8843a' : '#6a5a40'); } });
      keys.at(0, 0.33, 0.071); door.add(keys.mesh); keys.set([[], false]); const bulbs = [0, 1, 2].map((i) => { const b = put(new THREE.SphereGeometry(0.02, 10, 8), door, plain(0x201408)); b.position.set((i - 1) * 0.12, 0.775, 0.06); return b; });
      put(slab(0x5c2430, 1.5, 0.02, 0.6, 0, 1.012, -0.55, undefined, 0.006), o); const glowing = put(new THREE.PlaneGeometry(1.4, 0.03), o, plain(0xc88a40)); glowing.position.set(0, 1.9, -0.12); // red cloth on the shelf, a lamp over it
      let turn = 0; works.push((dt, { view, seen }) => {
        const d = view.desk; if (!d) return; turn = d.open ? Math.min(1, turn + dt / 1.3) : 0; const k = Math.max(0, (turn - 0.3) / 0.7); wheel.rotation.z = -Math.min(1, turn / 0.35) * 4; hinge.rotation.y = -2 * k * k * (3 - 2 * k); glowing.visible = d.open;
        if (seen && !seen.has(g.room)) return; keys.set([d.typed, d.lock]); bulbs.forEach((b, i) => b.material.color.setHex(d.open ? 0x70c060 : d.lock ? (Math.sin(time * 12) > 0 ? 0xd04020 : 0x401008) : i < d.typed.length ? 0xffb050 : 0x201408));
      });
    }

    // The fuse box: its lever drops when the power goes, and it calls for you with a lamp.
    {
      const g = eyes.power, o = at(g), lever = new THREE.Group(), lamp = put(new THREE.SphereGeometry(0.045, 12, 10), o, plain(0x70c060)), sign = panel(0.5, 0.13, 320, (c, w, h) => { c.fillStyle = '#a8862c'; c.fillRect(0, 0, w, h); write(c, 'CAMERA POWER', w / 2, h / 2 + 1, 30, '#14100a'); });
      put(join([slab(0x4a5450, 0.7, 0.86, 0.04, 0, 0.03, -0.01, undefined, 0.012), slab(DARK, 0.16, 0.46, 0.04, 0.12, 0.02, 0.02, undefined, 0.01), ...[0, 1, 2, 3].map((i) => can(BONE, 0.028, 0.028, 0.11, -0.19, 0.18 - i * 0.12, 0.035, [0, 0, PI / 2], 10)), ...[0, 1, 2, 3].flatMap((i) => [-1, 1].map((s) => can(BRASS, 0.031, 0.031, 0.022, -0.19 + s * 0.055, 0.18 - i * 0.12, 0.035, [0, 0, PI / 2], 10)))]), o);
      sign.at(0, 0.38, 0.016); sign.mesh.material.color.setScalar(0.7); o.add(sign.mesh); lamp.position.set(-0.2, -0.33, 0.03); lever.position.set(0.12, 0.02, 0.04); put(join([can(STEEL, 0.018, 0.018, 0.28, 0, 0.14, 0.02, undefined, 8), can(0xa03828, 0.03, 0.03, 0.16, 0, 0.29, 0.02, [0, 0, PI / 2], 12)]), lever); o.add(lever);
      works.push((dt, { view }) => { const d = view.desk; if (!d) return; lever.rotation.x = ease(lever.rotation.x, d.out ? 2.3 : 0.5, 14, dt); lamp.material.color.setHex(d.out ? (Math.sin(time * 7) > 0 ? 0xff5028 : 0x501408) : 0x508048); });
    }

    // Paint only a camera can see: these are there while a camera's picture is drawn, and never for your own eyes.
    inks = new THREE.Group(); inks.visible = false; scene.add(inks);
    for (const m of eyes.marks) {
      const p = panel(m.size, m.size, 260, (c, w, h) => { c.fillStyle = 'rgba(0, 0, 0, 0.9)'; c.beginPath(); for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU, q = 0.47 + 0.02 * Math.sin(i * 2.9 + m.no) + 0.01 * Math.sin(i * 7.1); c.lineTo(w / 2 + Math.cos(a) * w * q, h / 2 + Math.sin(a) * h * q); } c.fill(); /* a blot of ink, so that no poster shows through */ drawMark(c, m.what, w / 2, h * 0.42, w * 0.6, '#ffffff', '#000000'); c.fillStyle = '#ffffff'; for (let i = 0; i <= m.no; i++) { c.beginPath(); c.arc(w / 2 + (i - m.no / 2) * w * 0.13, h * 0.82, w * 0.04, 0, 7); c.fill(); } });
      Object.assign(p.mesh.material, { transparent: true, depthWrite: false }); p.mesh.material.color.setRGB(1.9, 1.6, 0.7); p.mesh.position.set(m.pos[0] + m.face[0] * 0.05, m.pos[1], m.pos[2] + m.face[1] * 0.05); p.mesh.rotation.y = Math.atan2(...m.face); inks.add(p.mesh);
    }
  }

  const placed = scene.children.filter((o) => o.userData.at !== undefined);
  return {
    heard,
    get boat() { return afloat; },
    // Where something in the boat is drawn: with the boat, not a moment behind it.
    aboard: (k) => (afloat ? holdAt(afloat, k) : null),
    // Draw what only a camera sees, or not.
    eyes(on) { if (inks) inks.visible = on; },
    warm() { for (const o of placed) o.visible = true; for (const f of works.warm) f(); if (!inks) return null; inks.visible = true; return () => { inks.visible = false; }; },
    // s: { sim, view, me, cur, others, alpha, yaw, seen, news }
    update(dt, s) {
      time += dt;
      const events = s.news.filter((e) => e[0] === 'gear'); for (const o of placed) { const { at } = o.userData; o.visible = !s.seen || (Array.isArray(at) ? at.some((id) => s.seen.has(id)) : s.seen.has(at)); }
      for (const work of works) work(dt, { ...s, events });
    },
    dispose() { works.dispose?.(); },
  };
}
