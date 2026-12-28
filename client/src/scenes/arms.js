// Every weapon and artifact you can hold, as models: in your hands, in your friends' hands, on
// the shop wall and on the floor. They point down -Z, barrel a little above the hand, which
// closes round the origin. Company guns are yellow, steel and tape, and burn orange. Artifacts
// are black, bone white and purple, and nothing else in the game is.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ARMS, RELICS } from '../../../shared/constants/weapons.js';
import { lit } from './gi.js';
import { profile, rounded, smooth, wear } from './parts.js';
import { getTextures } from './textures.js';

const YELLOW = 0xd8a024, STEEL = 0x8c9494, DARK = 0x24262a, BLACK = 0x121114, WOOD = 0x6e4428, TAPE = 0xa8a294, RED = 0xa83424, BRASS = 0xb48a3a, CHROME = 0xc8ccd0;
const BONE = 0xe6e0d2, INK = 0x17141c, ASH = 0x2c2734; // artifacts
export const HOT = new THREE.Color(4.2, 1.5, 0.28), VIOLET = new THREE.Color(2.3, 0.55, 4.6);
const FIRE = 0xff8a30, SPELL = 0xa050ff;

const FWD = [-Math.PI / 2, 0, 0], UP = [0, 0, 0], SIDE = [0, 0, Math.PI / 2];
const tube = (c, a, b, len, x = 0, y = 0, z = 0, rot = FWD, n = 18) => smooth(new THREE.CylinderGeometry(a, b, len, n), c, [x, y, z], rot);
const pipe = (c, r, len, x, y, z, rot = FWD, n = 18) => smooth(new THREE.LatheGeometry([[r * 0.68, -len / 2], [r, -len / 2], [r, len / 2], [r * 0.68, len / 2], [r * 0.68, -len / 2]].map(([a, b]) => new THREE.Vector2(a, b)), n), c, [x, y, z], rot);
const box = (c, w, h, d, x = 0, y = 0, z = 0, rot = UP, r = 0.008) => wear(smooth(rounded(w, h, d, r), c, [x, y, z], rot), 0.3);
const ball = (c, r, x, y, z, s = [1, 1, 1]) => smooth(new THREE.SphereGeometry(r, 18, 12), c, [x, y, z], UP, s);
const ring = (c, r, t, x, y, z, rot = UP) => smooth(new THREE.TorusGeometry(r, t, 8, 22), c, [x, y, z], rot);
const turned = (c, pts, pos = [0, 0, 0], rot = UP, n = 24) => smooth(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([a, b]) => new THREE.Vector2(a, b))).getPoints(22), n), c, pos, rot);
const along = (c, pts, r, n = 24, sides = 8) => smooth(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, sides), c);
const spike = (c, r, len, x, y, z, rot, n = 8) => smooth(new THREE.ConeGeometry(r, len, n), c, [x, y, z], rot);
// The handle under a gun: leans back, fits the fist.
const grip = (c, w = 0.036) => profile(c, [[0.026, 0.02], [0.02, -0.05], [0.004, -0.112], [-0.046, -0.104], [-0.03, -0.04], [-0.028, 0.02]], w, { bevel: 0.009, worn: 0.15 });
const guard = (f = 0.03) => along(DARK, [[0, 0.004, -f + 0.01], [0, -0.034, -f - 0.004], [0, -0.038, -f - 0.034], [0, 0.004, -f - 0.05]], 0.0045, 14, 6);
const trigger = (f = 0.036) => profile(STEEL, [[f, 0.004], [f + 0.007, 0.004], [f + 0.013, -0.024], [f + 0.006, -0.024]], 0.008, { bevel: 0.002 });
const coils = (r, from, n, gap, y, t = 0.007) => Array.from({ length: n }, (_, i) => ring(BRASS, r, t, 0, y, -from - i * gap));

// solid: painted. glow: burns. spin: turns about its own middle line at height `axis`. tip: where
// shots come out. left: where the other hand goes. gauge: the battery strip, [x, y, z, width].
// eye: the line along the sights, [x, y], and how far from your eye the hand is while you aim [, a tilt].
const notch = (y, z, x = 0.012, h = 0.016, c = DARK) => [-1, 1].map((s) => box(c, 0.0065, h, 0.008, s * x, y - h / 2 + 0.003, z, UP, 0.0015)); // two posts to look between
const BUILD = {
  pistol: () => ({
    solid: [
      profile(YELLOW, [[-0.045, 0.024], [-0.055, 0.074], [0.15, 0.074], [0.16, 0.062], [0.16, 0.036], [0.12, 0.024]], 0.046, { bevel: 0.007 }),
      profile(DARK, [[0.03, 0.074], [0.04, 0.086], [0.13, 0.086], [0.14, 0.074]], 0.02, { bevel: 0.004 }), profile(DARK, [[-0.03, 0.03], [0.14, 0.03], [0.135, 0.004], [0.03, 0.004], [-0.02, 0.012]], 0.038),
      ...[-0.03, -0.018, -0.006].map((f) => box(DARK, 0.05, 0.036, 0.005, 0, 0.052, -f, [0.2, 0, 0], 0.002)),
      pipe(STEEL, 0.02, 0.05, 0, 0.052, -0.18), ...coils(0.021, 0.166, 2, 0.02, 0.052, 0.005), grip(DARK), guard(), trigger(),
      box(TAPE, 0.049, 0.03, 0.026, 0, 0.05, -0.1, [0, 0, 0.03], 0.003), // held together with tape
      ...notch(0.1, 0.046), box(TAPE, 0.005, 0.016, 0.008, 0, 0.092, -0.135, UP, 0.0015), // sights: a notch, and a post with a bit of white tape
      along(STEEL, [[0.016, -0.104, 0.03], [0.02, -0.128, 0.034], [0.017, -0.144, 0.03]], 0.0024, 8, 5), box(RED, 0.004, 0.034, 0.022, 0.018, -0.158, 0.03, [0, 0, 0.1], 0.002), // still has its price tag
    ],
    glow: [tube(FIRE, 0.012, 0.012, 0.01, 0, 0.052, -0.2)], tip: [0, 0.052, -0.22], eye: [0, 0.1, -0.44], gauge: [0, 0.052, 0.054, 0.03],
  }),
  smg: () => ({
    solid: [
      profile(DARK, [[-0.06, 0.014], [-0.06, 0.082], [0.2, 0.082], [0.23, 0.066], [0.23, 0.026], [0.1, 0.014]], 0.05, { bevel: 0.008 }), profile(YELLOW, [[0.05, 0.088], [0.2, 0.088], [0.215, 0.07], [0.215, 0.05], [0.05, 0.05]], 0.056, { bevel: 0.006 }),
      ...[0.075, 0.1, 0.125, 0.15].map((f) => tube(BLACK, 0.008, 0.008, 0.06, 0, 0.068, -f, SIDE, 10)),
      profile(YELLOW, [[0.075, 0.016], [0.12, 0.016], [0.142, -0.13], [0.1, -0.138]], 0.032, { bevel: 0.005 }), box(TAPE, 0.036, 0.03, 0.048, 0, -0.06, -0.11, [-0.14, 0, 0], 0.004), // two magazines and a lot of tape
      profile(STEEL, [[0.12, 0.0], [0.155, 0.0], [0.176, -0.112], [0.144, -0.118]], 0.026, { bevel: 0.004 }),
      pipe(STEEL, 0.017, 0.07, 0, 0.05, -0.262), ring(DARK, 0.018, 0.006, 0, 0.05, -0.29),
      along(STEEL, [[0.02, 0.06, 0.055], [0.022, 0.058, 0.16], [0.02, 0.02, 0.175], [0.02, -0.03, 0.172], [0, -0.036, 0.172], [-0.02, -0.03, 0.172], [-0.02, 0.02, 0.175], [-0.022, 0.058, 0.16], [-0.02, 0.06, 0.055]], 0.005, 40, 6),
      box(TAPE, 0.006, 0.022, 0.012, 0, 0.098, -0.2, UP, 0.002), ...notch(0.109, 0.04, 0.013, 0.03), grip(BLACK), guard(), trigger(),
    ],
    glow: [tube(FIRE, 0.01, 0.01, 0.01, 0, 0.05, -0.29)], tip: [0, 0.05, -0.31], eye: [0, 0.109, -0.37], left: [-0.004, -0.045, -0.118, 'side'], gauge: [0, 0.05, 0.062, 0.034],
  }),
  shotgun: () => ({
    solid: [
      profile(WOOD, [[-0.27, 0.02], [-0.27, -0.1], [-0.2, -0.08], [-0.06, -0.012], [0.02, -0.004], [0.02, 0.05], [-0.06, 0.056]], 0.044, { bevel: 0.011, worn: 0.15 }), box(RED, 0.048, 0.124, 0.02, 0, -0.04, 0.275, [0.02, 0, 0], 0.006),
      profile(STEEL, [[-0.05, 0.002], [-0.05, 0.074], [0.02, 0.086], [0.12, 0.086], [0.12, 0.002]], 0.062, { bevel: 0.008 }),
      ...[-1, 1].flatMap((s) => [pipe(DARK, 0.026, 0.42, s * 0.026, 0.056, -0.32), ring(BRASS, 0.027, 0.006, s * 0.026, 0.056, -0.51), profile(BRASS, [[-0.066, 0.078], [-0.052, 0.076], [-0.05, 0.104], [-0.072, 0.11]], 0.012, { x: s * 0.018, bevel: 0.003 })]),
      profile(WOOD, [[0.18, 0.026], [0.17, -0.006], [0.2, -0.028], [0.34, -0.022], [0.37, 0.008], [0.36, 0.03]], 0.07, { bevel: 0.014, worn: 0.2 }), ...[0.21, 0.24, 0.27, 0.3, 0.33].map((f) => box(BLACK, 0.074, 0.024, 0.006, 0, -0.004, -f, UP, 0.002)),
      ball(BRASS, 0.0065, 0, 0.0965, -0.49), box(BRASS, 0.004, 0.02, 0.006, 0, 0.085, -0.49, UP, 0.001), // a bead to aim with, between the hammers
      box(TAPE, 0.112, 0.012, 0.04, 0, 0.082, -0.45, UP, 0.004), // the barrels are two table legs, and this is why they stay
      box(TAPE, 0.112, 0.012, 0.04, 0, 0.03, -0.45, UP, 0.004), guard(0.02), trigger(0.028),
      ...[0, 1, 2].map((i) => tube(RED, 0.009, 0.009, 0.044, 0.042, 0.032, 0.02 - i * 0.026, UP, 10)), ...[0, 1, 2].map((i) => tube(BRASS, 0.01, 0.01, 0.012, 0.042, 0.006, 0.02 - i * 0.026, UP, 10)),
    ],
    glow: [-1, 1].map((s) => tube(FIRE, 0.017, 0.017, 0.01, s * 0.026, 0.056, -0.5)), tip: [0, 0.056, -0.55], eye: [0, 0.101, -0.33], left: [0, -0.03, -0.27, 'under'], gauge: [0, 0.052, 0.054, 0.04],
  }),
  deagle: () => ({
    solid: [
      profile(CHROME, [[-0.06, 0.028], [-0.066, 0.09], [-0.02, 0.1], [0.27, 0.1], [0.285, 0.084], [0.285, 0.05], [0.25, 0.028]], 0.056, { bevel: 0.014, worn: 0.5 }), profile(DARK, [[-0.04, 0.034], [0.23, 0.034], [0.22, 0.004], [0.04, 0.0], [-0.03, 0.01]], 0.044),
      ...[-0.045, -0.032, -0.019, -0.006].map((f) => box(STEEL, 0.06, 0.048, 0.005, 0, 0.064, -f, [0.15, 0, 0], 0.002)), box(BRASS, 0.026, 0.01, 0.2, 0, 0.102, -0.13, UP, 0.003), ...[0.09, 0.13, 0.17].map((f) => box(BLACK, 0.06, 0.01, 0.022, 0, 0.078, -f, UP, 0.004)),
      pipe(DARK, 0.022, 0.03, 0, 0.066, -0.288), box(RED, 0.01, 0.016, 0.014, 0, 0.112, -0.25, UP, 0.003), ...notch(0.12, 0.046, 0.0145, 0.022),
      grip(BONE, 0.044), ...[-1, 1].map((s) => tube(BRASS, 0.011, 0.011, 0.004, s * 0.023, -0.042, 0.006, SIDE, 14)), guard(), smooth(new THREE.TorusGeometry(0.014, 0.004, 6, 14, 2.6), BRASS, [0, -0.012, -0.05], [0, Math.PI / 2, 0]),
      along(BRASS, [[0, -0.104, 0.036], [0.004, -0.13, 0.044], [0, -0.15, 0.04]], 0.002, 8, 5), ball(YELLOW, 0.014, 0, -0.164, 0.04, [1, 0.85, 1.25]), ball(YELLOW, 0.0095, 0, -0.147, 0.03), spike(RED, 0.004, 0.01, 0, -0.147, 0.018, FWD, 6), // a lucky duck
    ],
    glow: [tube(FIRE, 0.014, 0.014, 0.01, 0, 0.066, -0.29)], tip: [0, 0.066, -0.32], eye: [0, 0.12, -0.45], gauge: [0, 0.062, 0.066, 0.036],
  }),
  rifle: () => ({
    solid: [
      profile(YELLOW, [[-0.075, 0.012], [-0.075, 0.08], [0.21, 0.08], [0.21, 0.012]], 0.054, { bevel: 0.008 }), profile(DARK, [[-0.285, 0.076], [-0.075, 0.07], [-0.075, 0.022], [-0.2, 0.006], [-0.285, -0.058]], 0.04, { bevel: 0.009 }), box(BLACK, 0.046, 0.14, 0.018, 0, 0.01, 0.29, UP, 0.006),
      profile(DARK, [[0.21, 0.076], [0.44, 0.07], [0.46, 0.05], [0.44, 0.018], [0.21, 0.01]], 0.052, { bevel: 0.011 }), ...[0.25, 0.29, 0.33, 0.37, 0.41].map((f) => box(BLACK, 0.056, 0.018, 0.024, 0, 0.046, -f, [0.35, 0, 0], 0.004)),
      profile(DARK, [[-0.05, 0.08], [-0.035, 0.12], [0.1, 0.124], [0.135, 0.08], [0.115, 0.08], [0.09, 0.108], [-0.022, 0.106], [-0.034, 0.08]], 0.02, { bevel: 0.004 }), // a handle, because it came off a toolbox
      profile(STEEL, [[0.062, 0.014], [0.12, 0.014], [0.15, -0.07], [0.196, -0.142], [0.142, -0.166], [0.09, -0.09]], 0.034, { bevel: 0.006 }), ...[0.03, 0.06, 0.09].map((k) => box(DARK, 0.038, 0.006, 0.05, 0, -0.03 - k, -0.1 - k * 0.45, [-0.35, 0, 0], 0.002)),
      pipe(STEEL, 0.013, 0.13, 0, 0.046, -0.51), pipe(DARK, 0.02, 0.05, 0, 0.046, -0.575), ...coils(0.0165, 0.475, 3, 0.02, 0.046, 0.005), box(DARK, 0.008, 0.06, 0.014, 0, 0.096, -0.44, UP, 0.003), box(TAPE, 0.005, 0.022, 0.008, 0, 0.133, -0.44, UP, 0.0015), ...notch(0.143, 0.01, 0.0125, 0.024),
      ...[0, 1, 2, 3].map((i) => box(BLACK, 0.002, 0.024, 0.003, -0.028, 0.047, -0.03 - i * 0.009, UP, 0.001)), box(BLACK, 0.002, 0.004, 0.044, -0.0285, 0.047, -0.043, [0.5, 0, 0], 0.001), // somebody has been counting
      grip(BLACK), guard(0.022), trigger(0.03),
    ],
    glow: [tube(FIRE, 0.012, 0.012, 0.01, 0, 0.046, -0.592)], tip: [0, 0.046, -0.62], eye: [0, 0.143, -0.34], left: [0, -0.006, -0.32, 'under'], gauge: [0, 0.098, 0.03, 0.02],
  }),
  sniper: () => ({
    solid: [
      profile(WOOD, [[-0.33, 0.06], [-0.33, -0.07], [-0.24, -0.05], [-0.1, -0.05], [-0.05, 0.0], [0.24, -0.006], [0.3, 0.014], [0.3, 0.04], [-0.1, 0.05], [-0.14, 0.07]], 0.046, { bevel: 0.011, worn: 0.15, holes: [[[-0.2, 0.012], [-0.11, 0.012], [-0.1, -0.026], [-0.18, -0.026]]] }), box(BLACK, 0.05, 0.136, 0.018, 0, -0.005, 0.336, UP, 0.006),
      profile(STEEL, [[-0.09, 0.036], [-0.09, 0.078], [0.2, 0.078], [0.24, 0.036]], 0.044, { bevel: 0.01 }), pipe(DARK, 0.0165, 0.62, 0, 0.056, -0.5), profile(DARK, [[0.77, 0.03], [0.77, 0.082], [0.85, 0.082], [0.85, 0.03]], 0.046, { bevel: 0.009 }), ...[0.79, 0.81, 0.83].map((f) => box(BLACK, 0.05, 0.034, 0.007, 0, 0.056, -f, UP, 0.002)),
      tube(DARK, 0.022, 0.022, 0.15, 0, 0.128, -0.05), turned(DARK, [[0.022, 0], [0.026, 0.02], [0.044, 0.06], [0.044, 0.1]], [0, 0.128, -0.12], FWD), turned(DARK, [[0.022, 0], [0.032, 0.03], [0.032, 0.06]], [0, 0.128, 0.02], [Math.PI / 2, 0, 0]), ring(BRASS, 0.044, 0.005, 0, 0.128, -0.22), // the scope is a telescope from the lost and found
      ...[-0.1, 0.0].map((z) => box(STEEL, 0.02, 0.04, 0.02, 0, 0.096, z, UP, 0.004)), tube(BRASS, 0.011, 0.011, 0.02, 0, 0.156, -0.05, UP, 12),
      tube(STEEL, 0.006, 0.006, 0.05, 0.044, 0.05, 0.03, SIDE, 8), ball(BLACK, 0.012, 0.072, 0.046, 0.03),
      ...[-1, 1].map((s) => tube(STEEL, 0.006, 0.008, 0.2, s * 0.03, 0.01, -0.5, [-Math.PI / 2 - 0.12, 0, s * 0.03], 8)), ...[0.33, 0.36, 0.39, 0.42].map((f, i) => ring(TAPE, 0.019, 0.008, 0, 0.056, -f, [0.2 - i * 0.1, 0.1, 0])),
      grip(WOOD, 0.034), guard(0.022), trigger(0.03),
    ],
    glow: [tube(FIRE, 0.013, 0.013, 0.01, 0, 0.056, -0.85), smooth(new THREE.CircleGeometry(0.038, 20), 0x7a3a18, [0, 0.128, -0.219], [0, Math.PI, 0])], tip: [0, 0.056, -0.88], eye: [0, 0.128, -0.26], left: [0, -0.012, -0.22, 'under'], gauge: [0, 0.066, 0.094, 0.026],
  }),
  minigun: () => ({
    solid: [
      turned(YELLOW, [[0.001, 0], [0.06, 0.004], [0.084, 0.03], [0.084, 0.14], [0.07, 0.19], [0.05, 0.2]], [0, 0.0, 0.06], FWD), ring(DARK, 0.085, 0.01, 0, 0, -0.0), ring(DARK, 0.085, 0.01, 0, 0, -0.08), ...[0, 1, 2, 3, 4, 5].map((i) => box(BLACK, 0.014, 0.012, 0.04, Math.cos(i * 1.047) * 0.083, Math.sin(i * 1.047) * 0.083, -0.04, [0, 0, i * 1.047], 0.003)), // the motor of a washing machine
      profile(DARK, [[-0.04, 0.08], [-0.03, 0.15], [0.1, 0.15], [0.13, 0.08], [0.105, 0.08], [0.085, 0.13], [-0.012, 0.13], [-0.02, 0.08]], 0.024, { bevel: 0.005 }),
      tube(DARK, 0.075, 0.075, 0.1, 0.02, -0.13, -0.05, SIDE, 24), ring(STEEL, 0.075, 0.006, 0.072, -0.13, -0.05, [0, Math.PI / 2, 0]), ring(STEEL, 0.075, 0.006, -0.032, -0.13, -0.05, [0, Math.PI / 2, 0]), box(YELLOW, 0.108, 0.04, 0.05, 0.02, -0.13, -0.05, UP, 0.006),
      along(BLACK, [[0.06, -0.09, 0], [0.12, -0.04, 0.03], [0.11, 0.03, 0.03], [0.07, 0.04, 0.01]], 0.011, 20, 8), along(RED, [[-0.03, -0.09, 0.02], [-0.1, -0.05, 0.05], [-0.09, 0.02, 0.04], [-0.06, 0.03, 0.02]], 0.006, 20, 6),
      profile(DARK, [[-0.1, 0.02], [-0.06, 0.03], [-0.06, -0.02], [-0.09, -0.12], [-0.13, -0.11]], 0.034, { bevel: 0.008 }), ring(STEEL, 0.062, 0.009, 0, 0, -0.42),
      ring(STEEL, 0.021, 0.0035, 0, 0.176, -0.03), box(STEEL, 0.005, 0.012, 0.005, 0, 0.153, -0.03, UP, 0.001), tube(STEEL, 0.0026, 0.0026, 0.115, 0, 0.12, -0.42, UP, 6), ball(RED, 0.006, 0, 0.176, -0.42), // sights: a key ring, and a berry on a wire
    ],
    spin: [...[0, 1, 2, 3, 4, 5].flatMap((i) => [pipe(STEEL, 0.0165, 0.4, Math.cos(i * 1.047) * 0.042, Math.sin(i * 1.047) * 0.042, -0.32, FWD, 10), pipe(DARK, 0.02, 0.03, Math.cos(i * 1.047) * 0.042, Math.sin(i * 1.047) * 0.042, -0.51, FWD, 10)]), tube(DARK, 0.018, 0.018, 0.36, 0, 0, -0.32), ...[0.22, 0.46].map((f) => tube(DARK, 0.062, 0.062, 0.014, 0, 0, -f))], axis: 0.0,
    glow: [ring(FIRE, 0.05, 0.006, 0, 0, -0.15)], tip: [0, 0.04, -0.55], eye: [0, 0.176, -0.36], at: [0.02, -0.05, 0.1], hand: [0, -0.02, 0.11], gauge: [0, 0.05, 0.075, 0.05],
  }),

  // A doorbell transformer, a roll of bell wire and somebody's two best forks.
  taser: () => ({
    solid: [
      profile(YELLOW, [[-0.05, 0.016], [-0.062, 0.05], [-0.05, 0.088], [0.1, 0.092], [0.138, 0.076], [0.138, 0.022], [0.1, 0.01]], 0.062, { bevel: 0.011, worn: 0.45 }), profile(BLACK, [[0.11, 0.084], [0.176, 0.074], [0.176, 0.026], [0.11, 0.014]], 0.07, { bevel: 0.009 }),
      ...[0.012, 0.03, 0.048].map((f) => box(BLACK, 0.0655, 0.016, 0.009, 0, 0.055, -f, [0.6, 0, 0], 0.002)), // a warning, painted on
      ...[-1, 1].flatMap((s) => [box(STEEL, 0.009, 0.004, 0.062, s * 0.019, 0.05, -0.2, UP, 0.0015), box(STEEL, 0.024, 0.0035, 0.018, s * 0.019, 0.05, -0.236, UP, 0.0015), ...[-1, 0, 1].map((k) => along(STEEL, [[s * 0.019 + k * 0.009, 0.05, -0.242], [s * 0.019 + k * 0.0095, 0.047, -0.262], [s * 0.019 + k * 0.009, 0.05, -0.288]], 0.0017, 6, 4)), box(TAPE, 0.03, 0.012, 0.016, s * 0.019, 0.05, -0.18, [0, 0, s * 0.06], 0.003)]),
      tube(WOOD, 0.021, 0.021, 0.05, 0.05, 0.05, -0.05, SIDE, 16), ...[0, 1, 2, 3, 4].map((i) => ring(BRASS, 0.0245, 0.0042, 0.034 + i * 0.0075, 0.05, -0.05, [0, Math.PI / 2, 0.05 * (i % 2)])), ring(WOOD, 0.029, 0.004, 0.073, 0.05, -0.05, [0, Math.PI / 2, 0]), // the wire it throws
      along(BRASS, [[0.06, 0.074, -0.05], [0.05, 0.1, -0.09], [0.03, 0.09, -0.14], [0.02, 0.06, -0.18]], 0.0022, 14, 5), along(RED, [[-0.034, 0.03, 0.03], [-0.052, 0.05, -0.02], [-0.044, 0.084, -0.08], [-0.02, 0.062, -0.176]], 0.0034, 16, 5),
      tube(DARK, 0.013, 0.013, 0.05, -0.012, 0.106, -0.03, FWD, 12), tube(TAPE, 0.0136, 0.0136, 0.012, -0.012, 0.106, -0.03, FWD, 12), tube(DARK, 0.013, 0.013, 0.05, 0.016, 0.106, -0.03, FWD, 12), // two fat capacitors on its back
      grip(DARK, 0.038), guard(0.026), trigger(0.032), box(RED, 0.004, 0.03, 0.02, 0.021, -0.06, 0.024, [0, 0, 0.05], 0.002),
    ],
    glow: [tube(FIRE, 0.0045, 0.0045, 0.026, 0, 0.05, -0.19, SIDE, 8), box(FIRE, 0.012, 0.007, 0.003, 0.0, 0.074, 0.056, UP, 0.001)], tip: [0, 0.05, -0.3],
  }),
  // A fire extinguisher, emptied and filled again with what the builders left behind.
  foam: () => ({
    solid: [
      turned(RED, [[0.001, -0.17], [0.05, -0.165], [0.058, -0.14], [0.058, 0.1], [0.05, 0.135], [0.026, 0.155], [0.022, 0.17]], [0, -0.03, -0.09], FWD, 20), ring(DARK, 0.059, 0.006, 0, -0.03, -0.02), ring(DARK, 0.059, 0.006, 0, -0.03, -0.17), box(TAPE, 0.075, 0.004, 0.09, 0, 0.0275, -0.095, UP, 0.001), ...[0, 1, 2].map((i) => box(DARK, 0.05 - i * 0.012, 0.0035, 0.005, 0, 0.03, -0.07 - i * 0.018, UP, 0.001)), // a label nobody read
      profile(STEEL, [[-0.03, 0.03], [-0.04, 0.066], [-0.02, 0.088], [0.12, 0.088], [0.15, 0.07], [0.15, 0.036]], 0.036, { bevel: 0.007, worn: 0.4 }), tube(STEEL, 0.014, 0.014, 0.06, 0, 0.05, -0.27, [0, 0, 0], 10),
      pipe(STEEL, 0.0165, 0.24, 0, 0.066, -0.26), pipe(DARK, 0.023, 0.03, 0, 0.066, -0.165), turned(DARK, [[0.017, 0], [0.024, 0.02], [0.03, 0.07], [0.028, 0.076]], [0, 0.066, -0.37], FWD, 16),
      tube(BRASS, 0.024, 0.024, 0.016, -0.006, 0.112, -0.03, [Math.PI / 2 - 0.35, 0, 0], 18), tube(BONE, 0.019, 0.019, 0.004, -0.006, 0.1155, -0.0215, [Math.PI / 2 - 0.35, 0, 0], 18), box(RED, 0.0025, 0.016, 0.002, -0.009, 0.12, -0.0185, [-0.35, 0, 0.6], 0.0005), // it says there is pressure
      along(BLACK, [[0.02, -0.03, -0.26], [0.052, 0.0, -0.3], [0.05, 0.05, -0.28], [0.014, 0.064, -0.24]], 0.0085, 18, 7), box(TAPE, 0.044, 0.02, 0.03, 0, 0.066, -0.22, [0, 0, 0.05], 0.004),
      // What dried on it last time: crust in rolls, hanging off the horn.
      ...[[0.012, 0.05, -0.452, 0.026, 0.016, 0.02], [-0.014, 0.046, -0.446, 0.022, 0.019, 0.017], [0.0, 0.036, -0.44, 0.02, 0.024, 0.014], [0.024, 0.072, -0.434, 0.012, 0.015, 0.02], [-0.004, 0.02, -0.438, 0.011, 0.018, 0.01]].map(([x, y, z, a, b, c], i) => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let n = 0; n < p.count; n++) { const k = 0.86 + 0.24 * Math.abs(Math.sin(p.getX(n) * 7 + p.getY(n) * 11 + i)); p.setXYZ(n, p.getX(n) * k, p.getY(n) * k, p.getZ(n) * k); } return smooth(g, [0xa08a5c, 0xb8a888, 0x8c7446][i % 3], [x, y, z], [i, i * 2, 0], [a, b, c]); }),
      grip(BLACK), guard(0.022), trigger(0.03),
    ],
    glow: [box(FIRE, 0.01, 0.006, 0.003, 0.012, 0.092, 0.036, UP, 0.001)], tip: [0, 0.066, -0.46], left: [0, -0.092, -0.12, 'under'], gauge: [0, 0.058, 0.044, 0.026], at: [0.0, 0.03, 0.02],
  }),

  staff: () => ({
    solid: [
      along(INK, [[0.01, -0.62, 0.04], [-0.008, -0.4, 0.02], [0.012, -0.2, 0.004], [0, 0, 0], [-0.012, 0.16, -0.004], [0.012, 0.3, 0.006], [0, 0.4, 0]], 0.019, 44, 7), ball(INK, 0.027, 0.01, 0.17, 0, [1, 1.4, 1]), ball(INK, 0.025, -0.006, -0.22, 0.004, [1, 1.3, 1]), spike(INK, 0.012, 0.09, 0.036, 0.23, 0, [0, 0, -0.9], 6),
      ...[0.075, 0.095, 0.115].map((y) => ring(BONE, 0.02, 0.006, -0.005, y, 0, [Math.PI / 2 + 0.1, 0, 0])), ball(INK, 0.034, 0, 0.4, 0, [1, 0.8, 1]),
      // Roots that closed round the fire and never let go.
      ...[0, 1, 2, 3, 4].map((i) => { const a = i * 1.257, c = Math.cos(a), s = Math.sin(a); return along(i % 2 ? ASH : INK, [[c * 0.015, 0.4, s * 0.015], [c * 0.07, 0.44, s * 0.07], [c * 0.078, 0.52, s * 0.078], [c * 0.03, 0.585 + (i % 2) * 0.03, s * 0.03]], 0.0095 - (i % 2) * 0.0015, 14, 6); }),
      ...[0, 1, 2].map((i) => { const a = i * 2.1 + 0.6; return spike(BONE, 0.008, 0.05, Math.cos(a) * 0.055, 0.6, Math.sin(a) * 0.055, [Math.sin(a) * -0.7, 0, Math.cos(a) * 0.7], 6); }),
      along(BONE, [[0.02, 0.36, 0.02], [0.05, 0.32, 0.03], [0.045, 0.26, 0.035]], 0.002, 8, 4), ball(BONE, 0.011, 0.045, 0.247, 0.035, [1, 1.2, 1]), // somebody's tooth
    ],
    glow: [ball(SPELL, 0.043, 0, 0.5, 0), ball(0xe0c0ff, 0.022, 0, 0.5, 0)], tip: [0, 0.5, -0.06], eye: [-0.1, 0.17, -0.34, [-1.3, 0.16, 0]], at: [0.02, -0.03, -0.12], tilt: [-0.42, 0, -0.06],
  }),
  bone: () => ({
    solid: [
      turned(BONE, [[0.001, -0.13], [0.026, -0.125], [0.028, -0.1], [0.019, -0.07], [0.017, 0.1], [0.02, 0.26], [0.034, 0.34], [0.04, 0.38]], [0, 0, 0], UP, 14), ball(BONE, 0.043, -0.033, 0.4, 0, [1, 1.05, 1.1]), ball(BONE, 0.046, 0.034, 0.405, 0, [1, 1.1, 1.05]), ball(BONE, 0.026, 0.04, 0.35, 0.012, [1, 1.4, 1]), ball(BONE, 0.024, -0.02, -0.125, 0), ball(BONE, 0.024, 0.02, -0.128, 0),
      ...[-0.07, -0.045, -0.02, 0.005, 0.03, 0.055].map((y, i) => ring(INK, 0.021, 0.0095, 0, y, 0, [Math.PI / 2 + (i % 2 ? 0.16 : -0.12), 0, 0])), along(INK, [[0.018, 0.06, 0], [0.04, 0.04, 0.02], [0.045, -0.02, 0.03], [0.036, -0.06, 0.03]], 0.0055, 12, 5),
      ...[0, 1, 2].map((i) => spike(INK, 0.007, 0.055, [0.06, -0.06, 0.01][i], [0.44, 0.43, 0.46][i], [-0.02, -0.01, 0.02][i], [[-0.5, 0, -0.9], [-0.4, 0, 0.9], [0.2, 0, -0.1]][i], 5)), // nails, hammered in by someone before you
    ],
    glow: [0.12, 0.16, 0.2, 0.24, 0.28].map((y, i) => box(SPELL, 0.004, i % 2 ? 0.02 : 0.026, 0.005, (i % 2 ? 1 : -1) * 0.004, y, 0.0185 + (y > 0.22 ? 0.002 : 0), [0, 0, i % 2 ? 0.6 : -0.5], 0.001)), tip: [0, 0.4, 0], tilt: [-0.5, 0, 0.12],
  }),
  nail: () => ({
    solid: [
      wear(smooth(new THREE.CylinderGeometry(0.02, 0.012, 0.5, 4), INK, [0, 0, -0.2], FWD), 0.25), wear(smooth(new THREE.ConeGeometry(0.0145, 0.2, 4), ASH, [0, 0, -0.54], FWD), 0.4), profile(INK, [[-0.05, 0.05], [-0.075, 0.046], [-0.085, 0], [-0.07, -0.05], [-0.045, -0.046]], 0.09, { bevel: 0.012, worn: 0.35 }),
      ...[-0.1, -0.114, -0.128, -0.142].map((z, i) => ring(BONE, 0.0225, 0.0055, 0, 0, z, [i % 2 ? 0.2 : -0.12, 0, 0])), along(BONE, [[0.02, 0, -0.14], [0.034, -0.03, -0.12], [0.03, -0.07, -0.125]], 0.002, 8, 4), box(BONE, 0.002, 0.045, 0.026, 0.03, -0.09, -0.125, [0.1, 0, 0.08], 0.001),
    ],
    glow: [smooth(new THREE.ConeGeometry(0.008, 0.11, 4), SPELL, [0, 0, -0.6], FWD), ...[0.24, 0.3, 0.36].map((f, i) => box(SPELL, 0.005, 0.004, 0.036, 0.001, 0.0132 - i * 0.0008, -f, [0, i % 2 ? 0.5 : -0.5, 0], 0.001))], tip: [0, 0, -0.66], eye: [-0.12, 0.15, -0.4, [0.17, 0.14, 0]], hold: 'bar', at: [-0.02, 0.05, 0.02],
  }),
  mask: () => {
    // A long pale face, hollow behind, held up on a stick like something from a very bad party.
    const face = new THREE.SphereGeometry(0.1, 26, 20, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 1.5, 0.7), p = face.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setX(i, x * (1 - Math.max(0, -y) * 2.6)); const eye = Math.exp(-(((Math.abs(x) - 0.04) / 0.02) ** 2 + ((y - 0.03) / 0.03) ** 2)); p.setZ(i, p.getZ(i) + eye * 0.018 - Math.exp(-((x / 0.013) ** 2 + ((y + 0.012) / 0.045) ** 2)) * 0.02); }
    face.computeVertexNormals();
    const Y = 0.2, hole = (s) => smooth(new THREE.SphereGeometry(0.02, 14, 10), BLACK, [s * 0.04, Y + 0.026, -0.05], [0, 0, s * 0.22], [0.95, 2.1, 0.5]), inside = face.clone().scale(0.96, 0.96, 0.9); inside.index.array.reverse(); inside.computeVertexNormals();
    return {
      solid: [smooth(face, BONE, [0, Y, 0]), smooth(inside, BLACK, [0, Y, 0]), hole(1), hole(-1), ...[-1, 1].map((s) => along(BLACK, [[s * 0.04, Y - 0.02, -0.061], [s * 0.042, Y - 0.06, -0.052], [s * 0.036, Y - 0.095, -0.036]], 0.0034, 10, 5)), // it has been crying
        profile(BLACK, [[0.03, Y - 0.075], [0.058, Y - 0.07], [0.05, Y - 0.1], [0.02, Y - 0.095]], 0.058, { bevel: 0.004, worn: 0 }), ...[-0.02, -0.007, 0.007, 0.02].map((x, i) => box(BONE, 0.0095, i % 3 ? 0.02 : 0.014, 0.006, x, Y - 0.079, -0.06, [0, 0, x * 4], 0.002)),
        tube(INK, 0.011, 0.015, 0.22, 0, 0.0, 0.0, UP, 10), ball(INK, 0.018, 0, -0.11, 0), ...[0.05, 0.065].map((y) => ring(BONE, 0.014, 0.004, 0, y, 0, [Math.PI / 2, 0, 0])),
        ...[-1, 1].map((s) => along(INK, [[s * 0.088, Y + 0.03, 0.005], [s * 0.13, Y - 0.02, 0.02], [s * 0.115, Y - 0.1, 0.025], [s * 0.14, Y - 0.16, 0.03]], 0.0042, 16, 4)), ...[-1, 1].flatMap((s) => [spike(INK, 0.012, 0.08, s * 0.045, Y + 0.165, -0.004, [0, 0, -s * 0.35], 6)])],
      glow: [ball(SPELL, 0.006, 0.041, Y + 0.022, -0.062), ball(SPELL, 0.006, -0.041, Y + 0.022, -0.062), along(SPELL, [[0.016, Y + 0.14, -0.022], [0.004, Y + 0.11, -0.05], [0.018, Y + 0.086, -0.06], [0.006, Y + 0.06, -0.07]], 0.0022, 14, 4)], tip: [0, Y, -0.06], at: [-0.02, -0.03, -0.04], tilt: [0.05, 2.7, 0.08], // it looks at you until you put it on
    };
  },
  launcher: () => ({
    solid: [
      pipe(INK, 0.09, 0.62, 0.02, 0.1, -0.12, FWD, 24), turned(ASH, [[0.088, 0], [0.1, 0.02], [0.125, 0.1], [0.12, 0.12], [0.1, 0.11]], [0.02, 0.1, -0.4], FWD), turned(ASH, [[0.088, 0], [0.098, 0.03], [0.14, 0.12], [0.12, 0.125]], [0.02, 0.1, 0.17], [Math.PI / 2, 0, 0]),
      ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => { const a = i * 0.628; return spike(BONE, 0.0145, 0.075, 0.02 + Math.cos(a) * 0.108, 0.1 + Math.sin(a) * 0.108, -0.545, [-Math.PI / 2 - Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35, 'XYZ'], 6); }), // it bites
      ...[0.1, -0.06, -0.24].map((z) => ring(BONE, 0.092, 0.011, 0.02, 0.1, z)), profile(ASH, [[-0.02, 0.19], [0.0, 0.225], [0.16, 0.225], [0.19, 0.19]], 0.03, { x: 0.02, bevel: 0.006 }), ring(BONE, 0.026, 0.005, -0.07, 0.255, -0.12), tube(INK, 0.006, 0.01, 0.1, -0.07, 0.18, -0.12, UP, 8),
      tube(0x8b9698, 0.066, 0.066, 0.06, 0.02, 0.1, -0.46, FWD, 6), ...[0, 1, 2, 3, 4, 5].map((i) => box(0xc88a20, 0.03, 0.014, 0.05, 0.02 + Math.cos(i * 1.047) * 0.055, 0.1 + Math.sin(i * 1.047) * 0.055, -0.49, [0, 0, i * 1.047 + 1.57], 0.004)), // one of ours, loaded
      grip(INK), guard(0.022), trigger(0.03), profile(INK, [[0.2, 0.03], [0.24, 0.03], [0.25, -0.07], [0.21, -0.08]], 0.034, { bevel: 0.008 }), profile(ASH, [[-0.03, 0.03], [0.1, 0.03], [0.09, 0.0], [-0.02, 0.005]], 0.04),
    ],
    glow: [tube(0xff4030, 0.016, 0.016, 0.01, 0.02, 0.1, -0.5, FWD, 12), ...[-0.19, -0.02, 0.04].map((z) => ring(SPELL, 0.0905, 0.0045, 0.02, 0.1, z)), ball(SPELL, 0.0045, -0.07, 0.255, -0.12)], tip: [0.02, 0.1, -0.62], eye: [-0.07, 0.255, -0.54], left: [0, -0.03, -0.225, 'side'], at: [0.05, -0.1, 0.14],
  }),
  horn: () => ({
    solid: [
      tube(INK, 0.017, 0.02, 0.62, 0, 0.12, 0, UP, 10), ...[-0.1, -0.075, -0.05, -0.025, 0, 0.025, 0.05].map((y, i) => ring(BONE, 0.0195, 0.007, 0, y, 0, [Math.PI / 2 + (i % 2 ? 0.14 : -0.14), 0, 0])), ball(INK, 0.03, 0, -0.19, 0, [1, 0.8, 1]),
      // The head is a ship's fog horn: a drum behind, the bell in front.
      turned(BONE, [[0.034, 0], [0.036, 0.05], [0.05, 0.12], [0.085, 0.18], [0.14, 0.215], [0.138, 0.224], [0.08, 0.19], [0.04, 0.12]], [0, 0.44, -0.05], FWD, 28), ring(INK, 0.139, 0.009, 0, 0.44, -0.268),
      wear(tube(INK, 0.078, 0.078, 0.13, 0, 0.44, 0.03, FWD, 20), 0.3), ring(ASH, 0.079, 0.01, 0, 0.44, -0.03), ring(ASH, 0.079, 0.01, 0, 0.44, 0.09), tube(BONE, 0.05, 0.062, 0.03, 0, 0.44, 0.11, [Math.PI / 2, 0, 0], 8), ...[0, 1, 2, 3, 4, 5].map((i) => ball(BONE, 0.008, Math.cos(i * 1.047) * 0.064, 0.44 + Math.sin(i * 1.047) * 0.064, 0.096)),
      along(INK, [[0.05, 0.5, 0.03], [0.09, 0.56, 0], [0.05, 0.6, -0.04], [0, 0.55, -0.08], [0, 0.49, -0.09]], 0.011, 24, 8), box(ASH, 0.05, 0.05, 0.07, 0, 0.36, 0.02, UP, 0.01),
    ],
    glow: [tube(SPELL, 0.034, 0.034, 0.01, 0, 0.44, -0.16), ...[-0.4, 0.4].map((a) => box(SPELL, 0.006, 0.05, 0.004, a * 0.1, 0.52, 0.03, [0, 0, a], 0.001))], tip: [0, 0.44, -0.28], tilt: [-0.42, 0, 0.02], at: [0.07, -0.09, -0.04],
  }),
  borer: () => ({
    solid: [
      profile(INK, [[-0.12, 0.0], [-0.14, 0.08], [-0.1, 0.14], [0.1, 0.15], [0.2, 0.12], [0.22, 0.06], [0.2, 0.0], [0.12, -0.03]], 0.15, { bevel: 0.034, worn: 0.25 }), ...[-0.07, -0.02, 0.03].map((f) => box(ASH, 0.158, 0.09, 0.02, 0, 0.07, -f, UP, 0.006)), turned(ASH, [[0.085, 0], [0.095, 0.03], [0.08, 0.08], [0.05, 0.11]], [0, 0.062, -0.2], FWD), ring(BONE, 0.092, 0.012, 0, 0.062, -0.22),
      along(INK, [[0.05, 0.13, 0.08], [0.05, 0.21, 0.06], [0.0, 0.22, -0.02], [-0.05, 0.21, -0.08], [-0.05, 0.14, -0.1]], 0.013, 24, 8), along(BONE, [[-0.07, 0.05, 0.09], [-0.12, 0.06, 0.03], [-0.11, 0.1, -0.08], [-0.06, 0.11, -0.16]], 0.009, 20, 7), along(BONE, [[-0.07, 0.03, 0.09], [-0.135, 0.03, 0.02], [-0.12, 0.05, -0.1], [-0.06, 0.06, -0.19]], 0.007, 20, 7), // veins
      ...[0, 1, 2, 3, 4, 5].map((i) => spike(BONE, 0.014, 0.05, Math.cos(i * 1.047 + 0.5) * 0.085, 0.062 + Math.sin(i * 1.047 + 0.5) * 0.085, -0.25, [-Math.PI / 2, 0, 0], 6)), grip(INK), guard(0.022),
    ],
    // Not a machine's bit: a horn, wound round itself.
    spin: [smooth(new THREE.ConeGeometry(0.056, 0.42, 14), ASH, [0, 0, -0.5], FWD), ...[0, 1].map((k) => along(BONE, Array.from({ length: 34 }, (_, i) => { const t = i / 33, a = t * 15 + k * Math.PI, r = 0.07 * (1 - t) + 0.004; return [Math.cos(a) * r, Math.sin(a) * r, -0.3 - t * 0.41]; }), 0.0105, 90, 6))], axis: 0.062,
    glow: [ring(SPELL, 0.066, 0.008, 0, 0.062, -0.285), ...[-0.045, 0.005].map((f) => box(SPELL, 0.16, 0.05, 0.005, 0, 0.07, -f, UP, 0.001))], tip: [0, 0.062, -0.72], at: [-0.01, 0.0, 0.0],
  }),
};

const cache = {}, flat = (list) => mergeGeometries(list.map((g) => { const f = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(f.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(n)) f.deleteAttribute(n); return f; }));
// The shapes of one, made once and shared by everybody. Never dispose them.
export function armShapes(kind) {
  if (cache[kind]) return cache[kind];
  const b = BUILD[kind](), out = { ...b, solid: flat(b.solid), glow: flat(b.glow), spin: b.spin ? flat(b.spin) : null };
  for (const g of [out.solid, out.glow, out.spin]) if (g) g.userData.keep = true;
  return (cache[kind] = out);
}
export const isRelic = (kind) => !!RELICS[kind];

// Materials for the place that is being built. preset: textures. more: another change to the shader.
export function armMaterials(preset, dress = null) {
  const t = getTextures(preset), solid = lit(new THREE.MeshStandardMaterial({ vertexColors: true, map: t.metal, roughness: 0.44, metalness: 0.22 }), dress ? 'arm-near' : 'arm', dress);
  return { solid, glow: new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffffff }) };
}
// One weapon. near: called with each mesh, for the ones drawn in front of everything.
export function makeArm(kind, mats, near = (m) => { m.castShadow = true; return m; }) {
  const s = armShapes(kind), root = new THREE.Group(), glow = near(new THREE.Mesh(s.glow, mats.glow.clone()));
  root.add(near(new THREE.Mesh(s.solid, mats.solid)), glow); glow.castShadow = false;
  let spin = null, turn = 0, speed = 0;
  if (s.spin) { spin = near(new THREE.Mesh(s.spin, mats.solid)); spin.position.y = s.axis; root.add(spin); }
  return {
    kind, root, tip: new THREE.Vector3(...s.tip), left: s.left, hold: s.hold || 'grip', at: s.at || [0, 0, 0], tilt: s.tilt || [0, 0, 0], hand: s.hand || [0, 0, 0], eye: s.eye, gauge: s.gauge,
    // fast: how hard it turns, 0 to 1. bright: how hot it burns, 1 at rest.
    update(dt, fast = 0, bright = 1) {
      if (spin) { speed += (fast - speed) * (1 - Math.exp(-(fast > speed ? 5 : 2.2) * dt)); turn = (turn + speed * dt * 34) % 6.283; spin.rotation.z = turn; }
      glow.material.color.setScalar(bright);
    },
  };
}
export const armColor = (kind) => (RELICS[kind] ? VIOLET : HOT);
export const ARM_NAMES = Object.fromEntries(Object.entries(ARMS).map(([k, a]) => [k, a.name]));
