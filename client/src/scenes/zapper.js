// The zapper: a cattle prod built from a hoover. Grip, tank, three brass coils and two prongs.
// It points down -Z, its grip at 0. The same model in your hand and in your friends'.
import * as THREE from 'three';
import { rounded, smooth } from './parts.js';

const TIN = 0x8a9690, BRASS = 0xc09a3c, DARK = 0x22241f, YELLOW = 0xe0b428;
const tube = (r1, r2, len, seg = 20) => new THREE.CylinderGeometry(r1, r2, len, seg), lie = [-Math.PI / 2, 0, 0], ball = (r) => new THREE.SphereGeometry(r, 18, 12);
export const zapperParts = () => [
  smooth(rounded(0.05, 0.06, 0.2, 0.018), YELLOW, [0, 0.005, -0.03]), smooth(rounded(0.044, 0.02, 0.1, 0.008), DARK, [0, 0.04, -0.09]), smooth(tube(0.03, 0.036, 0.15), DARK, [0, 0, -0.17], lie),
  smooth(tube(0.034, 0.034, 0.1), TIN, [0, 0.066, -0.03], lie), smooth(ball(0.034), TIN, [0, 0.066, -0.08]), smooth(ball(0.034), TIN, [0, 0.066, 0.02]), smooth(tube(0.036, 0.036, 0.012), YELLOW, [0, 0.066, -0.03], lie),
  ...[0, 1, 2].map((i) => smooth(new THREE.TorusGeometry(0.036, 0.009, 10, 22), BRASS, [0, 0, -0.13 - i * 0.034])),
  ...[-1, 1].map((k) => smooth(tube(0.005, 0.008, 0.1, 10), BRASS, [0.02 * k, 0, -0.28], [-Math.PI / 2, 0, 0.16 * k])),
  ...[-1, 1].map((k) => smooth(ball(0.012), 0xd8ffd0, [0.028 * k, 0, -0.33])),
];
