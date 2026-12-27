// The loudspeaker under the garage roof: what the theme comes out of at headquarters (core/lobby.js says
// where it hangs). An old public address cabinet on two chains, tipped down at the lounge.
import * as THREE from 'three';
import { slab, smooth } from './parts.js';

const tin = (c, a, b, h, y, z, n = 20) => smooth(new THREE.CylinderGeometry(a, b, h, n), c, [0, y, z], [Math.PI / 2, 0, 0]);
// Parts for one mesh, round the middle of its front. up: metres from there to the roof.
export function speakerParts(up) {
  const cabinet = [
    slab(0x4a3626, 0.56, 0.72, 0.34, 0, 0, 0, undefined, 0.03, 0.5), slab(0x17181b, 0.48, 0.64, 0.03, 0, 0, 0.175, undefined, 0.012, 0.1),
    tin(0x24262a, 0.2, 0.2, 0.03, -0.1, 0.195, 24), tin(0x0c0d0f, 0.165, 0.09, 0.05, -0.1, 0.2, 24), tin(0x565f66, 0.045, 0.06, 0.03, -0.1, 0.215, 14), // the cone
    ...[-1, 0, 1].map((k) => slab(0x2f3338, 0.4, 0.014, 0.014, 0, 0.17 + k * 0.045, 0.2, undefined, 0.004, 0.2)), // the horn's grille
    slab(0xc9a227, 0.16, 0.035, 0.012, 0.13, -0.33, 0.195, undefined, 0.004, 0.2),
  ];
  const tip = new THREE.Matrix4().makeRotationX(0.42); for (const g of cabinet) g.applyMatrix4(tip);
  const chain = [-0.24, 0.24].flatMap((x) => { const from = 0.32, links = Math.max(1, Math.round((up - from) / 0.075)); return Array.from({ length: links }, (_, i) => smooth(new THREE.TorusGeometry(0.026, 0.007, 5, 10), 0x7a8286, [x, from + ((i + 0.5) * (up - from)) / links, 0], [0, i % 2 ? Math.PI / 2 : 0, 0], [0.75, 1.7, 1])); });
  return [...cabinet, ...chain, slab(0x3a3f45, 0.7, 0.05, 0.09, 0, up - 0.025, 0, undefined, 0.01, 0.2)];
}
