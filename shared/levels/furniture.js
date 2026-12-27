// Furniture as data. Each piece is a small function that returns boxes in its own
// space: the footprint is centred on 0,0, the back is at -Z and the front faces +Z.
// generate.js turns a piece in quarter turns and puts it in a room.
//
// A piece is { w, d, boxes, access, hides, climbs }:
//   w, d     footprint the generator keeps free of everything else
//   boxes    [kind, x0, x1, y0, y1, z0, z1, yaw?]   min and max on each axis
//   access   sides that must stay open to walk up to: front | back | left | right
//   hides    [x, z] floor points where a crouched player fits underneath
//   climbs   [x, y, z] tops you can stand on
// Sizes are slightly oversized on purpose. Anything you can hide under has at least
// 0.8 m of height below it and an opening at least 0.9 m wide.

import { SITE_PIECES, SITE_THEMES } from './site-pieces.js';
import { GEAR_PIECES, GEAR_THEMES } from './gear-pieces.js';

const UNDER = 0.86; // clear height under tables, desks and stands
const LEG = 0.1;

function legs(kind, w, d, top, leg = LEG) {
  const out = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (w / 2 - leg / 2), z = sz * (d / 2 - leg / 2);
    out.push([kind, x - leg / 2, x + leg / 2, 0, top, z - leg / 2, z + leg / 2]);
  }
  return out;
}

// A chair whose back is on the side `back` (+1 or -1 along Z).
function chair(x, z, back) {
  const s = 0.25;
  const zb = back > 0 ? [z + s - 0.07, z + s] : [z - s, z - s + 0.07];
  return [
    ['wood', x - s, x - s + 0.07, 0, 0.44, z - s, z + s],
    ['wood', x + s - 0.07, x + s, 0, 0.44, z - s, z + s],
    ['wood', x - s, x + s, 0.44, 0.52, z - s, z + s],
    ['wood', x - s, x + s, 0.52, 1.1, ...zb],
  ];
}

const pick = (rng, list) => list[Math.floor(rng() * list.length)];

export const PIECES = {
  ...SITE_PIECES,

  // Desk with a chair pulled out to one side, so the other half is a way in underneath.
  desk(rng) {
    const w = 2, dd = 0.95, chairSpace = 0.55, d = dd + chairSpace;
    const back = -d / 2, front = back + dd, s = rng() < 0.5 ? -1 : 1;
    const boxes = [
      ['wood', -w / 2, -w / 2 + 0.08, 0, UNDER, back, front],
      ['wood', w / 2 - 0.08, w / 2, 0, UNDER, back, front],
      ['wood', -w / 2 + 0.08, w / 2 - 0.08, 0.3, UNDER, back, back + 0.05],
      ['wood', -w / 2, w / 2, UNDER, UNDER + 0.08, back, front],
      ...chair(s * 0.62, front + 0.28, 1),
    ];
    const m = s * 0.55;
    if (rng() < 0.7) boxes.push(['metal', m - 0.3, m + 0.3, UNDER + 0.08, UNDER + 0.5, back + 0.12, back + 0.4]);
    return { w, d, boxes, access: ['front'], hides: [[-s * 0.4, back + 0.52]], climbs: [[-s * 0.55, UNDER + 0.08, back + 0.5]] };
  },

  // Plain table: open all round.
  table(rng) {
    const w = pick(rng, [1.5, 1.8, 2]), d = 1.2;
    return {
      w, d, access: ['front'], hides: [[0, 0]], climbs: [[0, UNDER + 0.08, 0]],
      boxes: [...legs('wood', w, d, UNDER), ['wood', -w / 2, w / 2, UNDER, UNDER + 0.08, -d / 2, d / 2]],
    };
  },

  // Dining table with chairs along the back and one at the front.
  dining(rng) {
    const w = pick(rng, [2.2, 2.8]), td = 1.2, c = 0.55, d = td + 2 * c;
    const boxes = [...legs('wood', w, td, UNDER), ['wood', -w / 2, w / 2, UNDER, UNDER + 0.09, -td / 2, td / 2]];
    const n = w > 2.5 ? 3 : 2;
    for (let i = 0; i < n; i++) boxes.push(...chair(-w / 2 + (w * (i + 0.5)) / n, -td / 2 - 0.29, -1));
    const s = rng() < 0.5 ? -1 : 1;
    boxes.push(...chair(s * (w / 2 - 0.4), td / 2 + 0.29, 1));
    return { w, d, boxes, access: ['front'], hides: [[-s * w * 0.18, 0]], climbs: [[0, UNDER + 0.09, 0]] };
  },

  // Long hall table with a bench on the back side.
  banquet() {
    const w = 3.6, td = 1.2, d = td + 0.55, z = d / 2 - td / 2, zb = -d / 2;
    return {
      w, d, access: ['front'], hides: [[-0.9, z], [0.9, z]], climbs: [[0, UNDER + 0.09, z]],
      boxes: [
        ...legs('wood', w, td, UNDER, 0.12).map(([k, a, b, c, e, f, g]) => [k, a, b, c, e, f + z, g + z]),
        ['wood', -w / 2, w / 2, UNDER, UNDER + 0.09, z - td / 2, z + td / 2],
        ['wood', -1.5, -1.4, 0, 0.42, zb, zb + 0.4], ['wood', 1.4, 1.5, 0, 0.42, zb, zb + 0.4],
        ['wood', -1.6, 1.6, 0.42, 0.5, zb, zb + 0.4],
      ],
    };
  },

  // Metal workbench, with a vice block on top.
  workbench(rng) {
    const w = pick(rng, [2, 2.4]), d = 0.95, t = UNDER + 0.1, s = rng() < 0.5 ? -1 : 1;
    return {
      w, d, access: ['front'], hides: [[0, 0]], climbs: [[-s * 0.3, t, 0]],
      boxes: [
        ...legs('metal', w, d, UNDER), ['wood', -w / 2, w / 2, UNDER, t, -d / 2, d / 2],
        ['metal', s * (w / 2 - 0.25) - 0.13, s * (w / 2 - 0.25) + 0.13, t, t + 0.26, 0.05, 0.4],
      ],
    };
  },

  // High iron bed, head against the wall. One long side is kept open.
  bed(rng) {
    const w = 1.35, d = 2.25;
    return {
      w, d, access: [rng() < 0.5 ? 'left' : 'right'], hides: [[0, 0.1]], climbs: [[0, 1.02, 0.2]],
      boxes: [
        ...legs('metal', w, d - 0.08, 0.82, 0.08).map(([k, a, b, c, e, f, g]) => [k, a, b, c, e, f + 0.04, g + 0.04]),
        ['wood', -w / 2, w / 2, 0, 1.45, -d / 2, -d / 2 + 0.08],
        ['metal', -w / 2, w / 2, 0.82, 0.88, -d / 2 + 0.08, d / 2],
        ['fabric', -w / 2 + 0.04, w / 2 - 0.04, 0.88, 1.02, -d / 2 + 0.1, d / 2 - 0.04],
        ['fabric', -0.4, 0.4, 1.02, 1.12, -d / 2 + 0.14, -d / 2 + 0.55],
      ],
    };
  },

  // Bookcase: too shallow to hide in, a climb when the ceiling allows it.
  bookcase(rng) {
    const w = pick(rng, [1.4, 1.8]), d = 0.5, h = 2.05, t = 0.06, boxes = [
      ['wood', -w / 2, -w / 2 + t, 0, h - t, -d / 2, d / 2], ['wood', w / 2 - t, w / 2, 0, h - t, -d / 2, d / 2],
      ['wood', -w / 2, w / 2, h - t, h, -d / 2, d / 2],
      ['wood', -w / 2 + t, w / 2 - t, 0, h - t, -d / 2, -d / 2 + 0.04],
    ];
    for (const y of [0.1, 0.6, 1.1, 1.55]) boxes.push(['wood', -w / 2 + t, w / 2 - t, y, y + 0.05, -d / 2 + 0.04, d / 2 - 0.01]);
    return { w, d, boxes, access: ['front'], hides: [], climbs: [[0, h, 0]] };
  },

  // Storage rack whose lowest shelf is high enough to crawl under.
  rack(rng) {
    const w = pick(rng, [2, 2.4]), d = 0.95, h = 2.05;
    const boxes = [...legs('metal', w, d, h - 0.06, 0.08)];
    const inner = d / 2 - 0.08;
    boxes.push(['metal', -w / 2, w / 2, h - 0.06, h, -d / 2, d / 2]);
    boxes.push(['metal', -w / 2 + 0.08, w / 2 - 0.08, 0.9, 0.96, -d / 2, d / 2]);
    boxes.push(['metal', -w / 2 + 0.08, w / 2 - 0.08, 1.45, 1.5, -d / 2, d / 2]);
    if (rng() < 0.7) { const x = (rng() - 0.5) * (w - 1); boxes.push(['crate', x - 0.25, x + 0.25, 0.96, 1.36, -inner, inner]); }
    return { w, d, boxes, access: ['front'], hides: [[0, 0]], climbs: [[0, h, 0]] };
  },

  // Tall console stand for corridors and lounges: a slim table you can get under.
  stand() {
    const w = 1.5, d = 0.85;
    return {
      w, d, access: ['front'], hides: [[0, 0]], climbs: [[0, UNDER + 0.08, 0]],
      boxes: [...legs('wood', w, d, UNDER, 0.08), ['wood', -w / 2, w / 2, UNDER, UNDER + 0.08, -d / 2, d / 2]],
    };
  },

  wardrobe() {
    const w = 1.3, d = 0.7, h = 2.05, f = d / 2 - 0.04;
    return {
      w, d, access: ['front'], hides: [], climbs: [[0, h, 0]],
      boxes: [
        ['wood', -w / 2, w / 2, 0, h, -d / 2, f],
        ['wood', -w / 2 + 0.05, -0.02, 0.12, h - 0.08, f, d / 2], ['wood', 0.02, w / 2 - 0.05, 0.12, h - 0.08, f, d / 2],
      ],
    };
  },

  lockers(rng) {
    const n = pick(rng, [2, 3]), w = n * 0.6, d = 0.6, h = 1.95, f = d / 2 - 0.03;
    const boxes = [['metal', -w / 2, w / 2, 0, h, -d / 2, f]];
    for (let i = 0; i < n; i++) boxes.push(['metal', -w / 2 + i * 0.6 + 0.03, -w / 2 + i * 0.6 + 0.57, 0.1, h - 0.05, f, d / 2]);
    // E lets you climb inside any of them.
    const lockers = Array.from({ length: n }, (_, i) => [-w / 2 + i * 0.6 + 0.3, 0, h, i % 2 ? 'punched' : 'slats']);
    return { w, d, boxes, access: ['front'], hides: [], climbs: [[0, h, 0]], lockers };
  },

  sideboard(rng) {
    const w = pick(rng, [1.4, 1.8]), d = 0.6, f = d / 2 - 0.04;
    return {
      w, d, access: ['front'], hides: [], climbs: [[0, 0.95, 0]],
      boxes: [
        ['wood', -w / 2, w / 2, 0, 0.95, -d / 2, f],
        ['wood', -w / 2 + 0.05, -0.02, 0.1, 0.87, f, d / 2], ['wood', 0.02, w / 2 - 0.05, 0.1, 0.87, f, d / 2],
      ],
    };
  },

  bedside() {
    return { w: 0.6, d: 0.55, access: [], hides: [], climbs: [], boxes: [['wood', -0.3, 0.3, 0, 0.65, -0.275, 0.275]] };
  },

  sofa(rng) {
    const w = pick(rng, [1.2, 2.1]), d = 1;
    return {
      w, d, access: ['front'], hides: [], climbs: [[0, 0.48, 0.12]],
      boxes: [
        ['fabric', -w / 2, w / 2, 0, 1, -d / 2, -d / 2 + 0.26],
        ['fabric', -w / 2, -w / 2 + 0.22, 0, 0.7, -d / 2 + 0.26, d / 2], ['fabric', w / 2 - 0.22, w / 2, 0, 0.7, -d / 2 + 0.26, d / 2],
        ['fabric', -w / 2 + 0.22, w / 2 - 0.22, 0, 0.48, -d / 2 + 0.26, d / 2 - 0.02],
      ],
    };
  },

  bench() {
    const w = 1.8, d = 0.45;
    return {
      w, d, access: ['front'], hides: [], climbs: [],
      boxes: [
        ['metal', -0.8, -0.7, 0, 0.42, -d / 2, d / 2], ['metal', 0.7, 0.8, 0, 0.42, -d / 2, d / 2],
        ['wood', -w / 2, w / 2, 0.42, 0.5, -d / 2, d / 2],
      ],
    };
  },

  // Crates get a small random yaw. The footprint allows for the turned corners.
  crate(rng) {
    const s = pick(rng, [0.8, 1, 1.1]), h = Math.min(s, 1), yaw = (rng() - 0.5) * 0.5;
    const f = s * (1 + Math.abs(yaw));
    return { w: f, d: f, access: [], hides: [], climbs: [[0, h, 0]], boxes: [['crate', -s / 2, s / 2, 0, h, -s / 2, s / 2, yaw]] };
  },

  crateStack(rng) {
    const s = 1.1, t = 0.8, yaw = (rng() - 0.5) * 0.3, f = s * (1 + Math.abs(yaw));
    return {
      w: f, d: f, access: [], hides: [], climbs: [[0, 1.8, 0]],
      boxes: [['crate', -s / 2, s / 2, 0, 1, -s / 2, s / 2, yaw], ['crate', -t / 2, t / 2, 1, 1.8, -t / 2, t / 2, (rng() - 0.5) * 0.6]],
    };
  },

  // Concrete block with a step beside it: an island to climb and to break up a hall.
  plinth(rng) {
    const s = rng() < 0.5 ? -1 : 1, w = 3, d = 1.8;
    const a = s > 0 ? [-w / 2, 0.3] : [-0.3, w / 2], b = s > 0 ? [0.3, w / 2] : [-w / 2, -0.3];
    return {
      w, d, access: [], hides: [], climbs: [[(a[0] + a[1]) / 2, 1.95, 0], [(b[0] + b[1]) / 2, 0.95, 0]],
      boxes: [['ledge', ...a, 0, 1.95, -d / 2, d / 2], ['ledge', ...b, 0, 0.95, -d / 2 + 0.2, d / 2 - 0.2]],
    };
  },
};

Object.assign(PIECES, GEAR_PIECES);

// What goes in each kind of room, in the order it is placed: [piece, where, least, most].
// where: wall (back to a wall), floor (open space), rows (lined up across the room).
export const THEMES = {
  ...SITE_THEMES, ...GEAR_THEMES,
  entrance: [['sideboard', 'wall', 0, 1], ['bench', 'wall', 1, 2]],
  passage: [],
  corridor: [['stand', 'wall', 0, 1], ['lockers', 'wall', 0, 1], ['bench', 'wall', 0, 1], ['sideboard', 'wall', 0, 1], ['crate', 'wall', 0, 1]],

  study: [['desk', 'wall', 1, 1], ['bookcase', 'wall', 1, 2], ['sofa', 'wall', 0, 1]],
  store: [['rack', 'wall', 1, 2], ['lockers', 'wall', 0, 1], ['crateStack', 'wall', 0, 1], ['crate', 'wall', 1, 2]],
  bedroom: [['bed', 'wall', 1, 1], ['wardrobe', 'wall', 1, 1], ['bedside', 'wall', 1, 1]],
  snug: [['sofa', 'wall', 1, 1], ['stand', 'wall', 1, 1], ['bookcase', 'wall', 0, 1]],

  office: [['desk', 'wall', 2, 4], ['lockers', 'wall', 1, 1], ['bookcase', 'wall', 1, 2], ['table', 'floor', 0, 1]],
  dining: [['dining', 'floor', 1, 1], ['sideboard', 'wall', 1, 2], ['stand', 'wall', 0, 1], ['bookcase', 'wall', 0, 1]],
  workshop: [['workbench', 'wall', 2, 3], ['lockers', 'wall', 1, 1], ['table', 'floor', 1, 1], ['rack', 'wall', 1, 1], ['crate', 'wall', 1, 2], ['crateStack', 'wall', 0, 1]],
  dormitory: [['bed', 'wall', 3, 5], ['wardrobe', 'wall', 1, 2], ['bedside', 'wall', 1, 3]],
  lounge: [['sofa', 'wall', 2, 3], ['table', 'floor', 1, 1], ['bookcase', 'wall', 1, 2], ['stand', 'wall', 0, 1]],

  shaft: [['crate', 'wall', 1, 3], ['rack', 'wall', 0, 1], ['crateStack', 'wall', 0, 1]],

  warehouse: [['rack', 'rows', 3, 6], ['plinth', 'floor', 1, 1], ['crateStack', 'floor', 1, 2], ['crate', 'floor', 1, 3], ['workbench', 'wall', 1, 2]],
  refectory: [['banquet', 'rows', 2, 5], ['lockers', 'wall', 1, 1], ['plinth', 'floor', 0, 1], ['sideboard', 'wall', 1, 3], ['crate', 'wall', 0, 2]],
  library: [['bookcase', 'rows', 4, 8], ['table', 'floor', 1, 2], ['desk', 'wall', 1, 2], ['bookcase', 'wall', 2, 4], ['sofa', 'wall', 0, 1]],
};

export const THEMES_FOR = {
  small: ['study', 'store', 'bedroom', 'snug'],
  medium: ['office', 'dining', 'workshop', 'dormitory', 'lounge'],
  hall: ['warehouse', 'refectory', 'library'],
  shaft: ['shaft'],
};
