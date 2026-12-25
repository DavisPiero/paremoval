// Phase 1 test space: a walled yard with things to walk into, onto and up.
// Every box is both a collider (shared sim) and a mesh (client), so what you
// see is always what you collide with. Units are metres; y is up.
// kind: floor | wall | crate | step | ramp  (the client picks a material per kind)

const boxes = [
  { kind: 'floor', pos: [0, -0.5, 0], size: [32, 1, 32] },
  // Outer walls, 4 m tall
  { kind: 'wall', pos: [0, 2, -16.25], size: [33, 4, 0.5] },
  { kind: 'wall', pos: [0, 2, 16.25], size: [33, 4, 0.5] },
  { kind: 'wall', pos: [-16.25, 2, 0], size: [0.5, 4, 32] },
  { kind: 'wall', pos: [16.25, 2, 0], size: [0.5, 4, 32] },
  // Inner wall with a 1.4 m doorway, to feel how a room and a door read
  { kind: 'wall', pos: [-9.3, 1.5, -6], size: [13.4, 3, 0.3] },
  { kind: 'wall', pos: [5.2, 1.5, -6], size: [12.6, 3, 0.3] },
  { kind: 'wall', pos: [-1.9, 2.6, -6], size: [1.4, 0.8, 0.3] }, // lintel: doorway is 2.2 m high
  // Crates: 1 m (jump onto), 0.6 m (blocks walking), stacked pair
  { kind: 'crate', pos: [4, 0.5, 3], size: [1, 1, 1] },
  { kind: 'crate', pos: [5.2, 0.3, 3.2], size: [0.6, 0.6, 0.6], rot: [0, 0.4, 0] },
  { kind: 'crate', pos: [-5, 0.5, 4], size: [1, 1, 1], rot: [0, 0.2, 0] },
  { kind: 'crate', pos: [-5, 1.5, 4], size: [1, 1, 1], rot: [0, -0.3, 0] },
  // A single 0.25 m step: you walk up it without jumping
  { kind: 'step', pos: [0, 0.125, 8], size: [3, 0.25, 1.5] },
  // A 20 degree ramp (high end towards +Z) up to a 1.37 m ledge
  { kind: 'ramp', pos: [-10, 0.52, 10], size: [3, 0.3, 4], rot: [-0.349, 0, 0] },
  { kind: 'step', pos: [-10, 0.685, 13.38], size: [3, 1.37, 3] },
];

// A staircase of six 0.2 m steps, each a solid block from the floor, then a landing.
for (let i = 0; i < 6; i++) {
  const top = 0.2 * (i + 1);
  boxes.push({ kind: 'step', pos: [10, top / 2, 8 + 0.35 * i], size: [2, top, 0.35] });
}
boxes.push({ kind: 'step', pos: [10, 0.6, 11.425], size: [2, 1.2, 3] });

// Parkour corner. Slide lane: a 0.8 m gap to slide under along x = 13.
boxes.push({ kind: 'crate', pos: [13, 0.95, 2], size: [3.4, 0.3, 2.5] });
boxes.push({ kind: 'crate', pos: [11.4, 0.4, 2], size: [0.2, 0.8, 2.5] });
boxes.push({ kind: 'crate', pos: [14.6, 0.4, 2], size: [0.2, 0.8, 2.5] });
// Wall-jump shaft: two tall walls 2.6 m apart with a 3.6 m ledge at the end.
boxes.push({ kind: 'wall', pos: [-14.6, 2.75, 1], size: [0.4, 5.5, 7] });
boxes.push({ kind: 'wall', pos: [-11.6, 2.75, 1], size: [0.4, 5.5, 7] });
boxes.push({ kind: 'step', pos: [-13.1, 1.8, -1.5], size: [2.6, 3.6, 2] });
// Ledges to pull yourself onto: 1.6 m and 2.1 m.
boxes.push({ kind: 'step', pos: [-2, 0.8, 13.5], size: [3, 1.6, 3] });
boxes.push({ kind: 'step', pos: [3, 1.05, 13.5], size: [3, 2.1, 3] });

export const TEST_YARD = {
  id: 'test-yard',
  spawn: [0, 0, 2],          // feet position
  spawnYaw: 0,               // looking towards the inner wall (-Z)
  boxes,
};
