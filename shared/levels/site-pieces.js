// Furniture for the hospital, building site, tunnels and graveyard. Same rules as
// furniture.js: footprint centred on 0,0, back at -Z, front at +Z. See the notes there.
// `lockers` lists [x, z, height]: places E lets you climb into, facing +Z.
const UNDER = 0.86;
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const legs = (kind, w, d, top, leg = 0.1) => [-1, 1].flatMap((sx) => [-1, 1].map((sz) => {
  const x = sx * (w / 2 - leg / 2), z = sz * (d / 2 - leg / 2);
  return [kind, x - leg / 2, x + leg / 2, 0, top, z - leg / 2, z + leg / 2];
}));

export const SITE_PIECES = {
  // ---- Hospital ----
  gurney(rng) {
    const w = 0.95, d = 2.2, up = 1.0;
    return {
      w, d, access: [rng() < 0.5 ? 'left' : 'right'], hides: [[0, 0]], climbs: [[0, up, 0.1]],
      boxes: [
        ...legs('metal', w, d, 0.82, 0.07), ['metal', -w / 2, w / 2, 0.82, 0.88, -d / 2, d / 2],
        ['sheet', -w / 2 + 0.05, w / 2 - 0.05, 0.88, up, -d / 2 + 0.05, d / 2 - 0.05],
        ['sheet', -0.3, 0.3, up, up + 0.1, -d / 2 + 0.1, -d / 2 + 0.5],
        ['metal', -w / 2, w / 2, 0.88, 1.35, -d / 2 - 0, -d / 2 + 0.04],
      ],
    };
  },
  // Ward bed with a curtain on a rail down one side.
  wardBed(rng) {
    const w = 2.1, d = 2.35, s = rng() < 0.5 ? -1 : 1, x = -s * 0.3, b = 1.1, y = 0.83;
    const c = s * (w / 2 - 0.05);
    return {
      w, d, access: ['front'], hides: [[x, 0]], climbs: [],
      boxes: [
        ...legs('metal', b, d - 0.1, y, 0.07).map(([k, a, e, f, g, h, i]) => [k, a + x, e + x, f, g, h, i]),
        ['metal', x - b / 2, x + b / 2, y, y + 0.05, -d / 2 + 0.05, d / 2 - 0.05],
        ['sheet', x - b / 2 + 0.04, x + b / 2 - 0.04, y + 0.05, 1.02, -d / 2 + 0.1, d / 2 - 0.1],
        ['sheet', x - 0.32, x + 0.32, 1.02, 1.13, -d / 2 + 0.14, -d / 2 + 0.52],
        ['curtain', c - 0.03, c + 0.03, 0.25, 2.1, -d / 2 + 0.1, d / 2 - 0.35],
        ['metal', c - 0.04, c + 0.04, 2.1, 2.16, -d / 2, d / 2 - 0.2], ['metal', c - 0.04, c + 0.04, 0, 2.1, d / 2 - 0.24, d / 2 - 0.16],
      ],
    };
  },
  cabinet(rng) {
    const w = pick(rng, [0.9, 1.3]), d = 0.5, h = 1.95, f = d / 2 - 0.03, boxes = [['enamel', -w / 2, w / 2, 0, h, -d / 2, f]];
    boxes.push(['metal', -w / 2 + 0.05, -0.02, 1, h - 0.08, f, d / 2], ['metal', 0.02, w / 2 - 0.05, 1, h - 0.08, f, d / 2], ['enamel', -w / 2 + 0.05, w / 2 - 0.05, 0.1, 0.92, f, d / 2]);
    return { w, d, access: ['front'], hides: [], climbs: [[0, h, 0]], boxes };
  },
  sink() {
    return {
      w: 1, d: 0.6, access: ['front'], hides: [], climbs: [],
      boxes: [['enamel', -0.5, 0.5, 0.75, 0.95, -0.3, 0.3], ['metal', -0.08, 0.08, 0, 0.75, -0.25, -0.1], ['enamel', -0.4, 0.4, 1.2, 1.9, -0.3, -0.26], ['metal', -0.03, 0.03, 0.95, 1.12, -0.24, -0.1]],
    };
  },
  operating() {
    return {
      w: 2.4, d: 1.5, access: ['front'], hides: [], climbs: [],
      boxes: [
        ['metal', -0.35, 0.35, 0, 0.85, -0.25, 0.25], ['metal', -1.1, 1.1, 0.85, 0.92, -0.42, 0.42], ['sheet', -1.05, 1.05, 0.92, 1, -0.38, 0.38],
        ['metal', 1.1, 1.18, 0, 2.5, -0.7, -0.62], ['metal', 0.1, 1.18, 2.5, 2.58, -0.7, -0.62], ['enamel', -0.4, 0.4, 2.3, 2.5, -0.75, -0.1],
      ],
    };
  },
  reception() {
    const w = 3.2, d = 1.1;
    return {
      w, d, access: ['front', 'back'], hides: [[0.2, -0.1]], climbs: [[0, 1.14, 0]],
      boxes: [['enamel', -w / 2, w / 2, 0, 1.06, d / 2 - 0.12, d / 2], ['wood', -w / 2, w / 2, 1.06, 1.14, -d / 2, d / 2], ['enamel', -w / 2, -w / 2 + 0.12, 0, 1.06, -d / 2, d / 2 - 0.12], ['enamel', w / 2 - 0.12, w / 2, 0, 1.06, -d / 2, d / 2 - 0.12], ['metal', -1.2, -0.7, 1.14, 1.55, -0.2, 0.15]],
    };
  },

  // ---- Building site ----
  // Two decks: one mantle to the first, one more to the second.
  scaffold(rng) {
    const w = pick(rng, [2.6, 3.4]), d = 1.5, a = 1.85, b = 3.2, t = 0.07;
    return {
      w, d, access: ['front'], hides: [], climbs: [[0, a, 0.2]],
      boxes: [
        ...legs('pole', w, d, a - t, t), ['ledge', -w / 2, w / 2, a - t, a, -d / 2, d / 2],
        ['pole', -w / 2, -w / 2 + t, a, b, -d / 2, -d / 2 + t], ['pole', w / 2 - t, w / 2, a, b, -d / 2, -d / 2 + t],
        ['pole', -w / 2 + t, w / 2 - t, a + 0.95, a + 1.02, -d / 2, -d / 2 + t],
        ['crate', w / 2 - 0.85, w / 2 - 0.25, a, a + 0.5, -d / 2 + 0.15, -d / 2 + 0.7],
      ],
    };
  },
  pipeStack(rng) {
    const w = pick(rng, [2.4, 3]), r = 0.32, boxes = [];
    for (const [z, y] of [[-r, 0], [r, 0], [0, 2 * r]]) boxes.push(['concrete', -w / 2, w / 2, y, y + 2 * r - 0.01, z - r + 0.01, z + r - 0.01]);
    return { w, d: 4 * r, access: [], hides: [], climbs: [[0, 4 * r - 0.01, 0]], boxes };
  },
  cement(rng) {
    const boxes = [['wood', -0.6, 0.6, 0, 0.14, -0.5, 0.5]];
    const n = pick(rng, [2, 3, 4]);
    for (let i = 0; i < n; i++) boxes.push(['sack', -0.55 + (i % 2) * 0.04, 0.51 + (i % 2) * 0.04, 0.14 + i * 0.2, 0.14 + i * 0.2 + 0.19, -0.45, 0.45]);
    return { w: 1.24, d: 1, access: [], hides: [], climbs: [[0, 0.33 + (n - 1) * 0.2, 0]], boxes };
  },
  sawTable(rng) {
    const w = pick(rng, [2, 2.4]), d = 1.1;
    return {
      w, d, access: ['front'], hides: [[0, 0]], climbs: [[-0.4, UNDER + 0.07, 0]],
      boxes: [...legs('wood', w - 0.2, d, UNDER, 0.09), ['ledge', -w / 2, w / 2, UNDER, UNDER + 0.07, -d / 2, d / 2], ['metal', 0.4, 0.9, UNDER + 0.07, UNDER + 0.3, -0.2, 0.2]],
    };
  },
  barrier() {
    return { w: 1.9, d: 0.4, access: [], hides: [], climbs: [], boxes: [['pole', -0.85, -0.77, 0, 1.05, -0.14, 0.2], ['pole', 0.77, 0.85, 0, 1.05, -0.14, 0.2], ['hazard', -0.95, 0.95, 0.75, 1, -0.2, -0.14], ['hazard', -0.95, 0.95, 0.35, 0.6, -0.2, -0.14]] };
  },
  drum(rng) {
    const n = pick(rng, [1, 2]), boxes = [];
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.72; boxes.push(['hazard', x - 0.3, x + 0.3, 0, 0.92, -0.22, 0.22], ['hazard', x - 0.22, x + 0.22, 0, 0.92, 0.22, 0.3], ['hazard', x - 0.22, x + 0.22, 0, 0.92, -0.3, -0.22]); }
    return { w: n * 0.72, d: 0.62, access: [], hides: [], climbs: [[(n - 1) * -0.36, 0.92, 0]], boxes };
  },
  mixer() {
    return { w: 1.4, d: 1.2, access: [], hides: [], climbs: [[0, 1.5, 0]], boxes: [['pole', -0.6, -0.5, 0, 0.7, -0.5, 0.5], ['pole', 0.5, 0.6, 0, 0.7, -0.5, 0.5], ['hazard', -0.5, 0.5, 0.5, 1.5, -0.5, 0.45], ['metal', -0.32, 0.32, 0.8, 1.35, 0.45, 0.6]] };
  },

  // ---- Tunnels ----
  pipeRun(rng) {
    const w = pick(rng, [2.6, 3.6]), d = 0.95;
    return {
      w, d, access: ['front'], hides: [[0, 0]], climbs: [],
      boxes: [...legs('concrete', w, d, 0.88, 0.16), ['pipe', -w / 2, w / 2, 0.88, 1.42, -0.4, 0.14], ['pipe', -w / 2, w / 2, 0.88, 1.14, 0.18, 0.44]],
    };
  },
  generator() {
    const w = 2, d = 1;
    return { w, d, access: ['front'], hides: [], climbs: [[-0.2, 1.3, 0]], boxes: [['metal', -w / 2, w / 2, 0, 0.18, -d / 2, d / 2], ['hazard', -0.95, 0.6, 0.18, 1.3, -0.42, 0.42], ['metal', 0.6, 0.95, 0.18, 1, -0.3, 0.3], ['pipe', 0.68, 0.82, 1, 1.9, -0.07, 0.07]] };
  },
  railCart() {
    const w = 1.9, d = 1.2;
    return { w, d, access: [], hides: [], climbs: [[0, 1.02, 0]], boxes: [['pole', -0.7, -0.4, 0, 0.3, -0.55, 0.55], ['pole', 0.4, 0.7, 0, 0.3, -0.55, 0.55], ['metal', -w / 2, w / 2, 0.3, 0.96, -d / 2, d / 2], ['stone', -w / 2 + 0.08, w / 2 - 0.08, 0.96, 1.02, -d / 2 + 0.08, d / 2 - 0.08]] };
  },
  buttress() {
    return { w: 1, d: 0.7, access: [], hides: [], climbs: [], boxes: [['concrete', -0.5, 0.5, 0, 0.9, -0.35, 0.35], ['concrete', -0.35, 0.35, 0.9, 2.4, -0.35, 0.15]] };
  },
  rubble(rng) {
    const boxes = [];
    for (const [x, z, s] of [[-0.35, 0, 0.7], [0.35, 0.05, 0.55]]) { const h = s * (0.7 + rng() * 0.4); boxes.push(['concrete', x - s / 2, x + s / 2, 0, h, z - s / 2, z + s / 2, rng() * 0.2]); }
    return { w: 1.6, d: 1, access: [], hides: [], climbs: [], boxes };
  },

  // ---- Graveyard ----
  headstone(rng) {
    const w = pick(rng, [0.7, 0.85]), h = pick(rng, [0.95, 1.15, 1.3]);
    const boxes = [['stone', -w / 2 - 0.08, w / 2 + 0.08, 0, 0.16, -0.95, -0.6], ['stone', -w / 2, w / 2, 0.16, h, -0.88, -0.68], ['stone', -w / 2 + 0.12, w / 2 - 0.12, h, h + 0.12, -0.88, -0.68], ['earth', -0.4, 0.4, 0, 0.12, -0.55, 0.95]];
    return { w: 1.02, d: 1.92, access: [], hides: [], climbs: [], boxes };
  },
  cross() {
    return { w: 0.95, d: 0.6, access: [], hides: [], climbs: [], boxes: [['stone', -0.4, 0.4, 0, 0.35, -0.28, 0.28], ['stone', -0.11, 0.11, 0.35, 1.95, -0.1, 0.1], ['stone', -0.44, -0.11, 1.25, 1.47, -0.1, 0.1], ['stone', 0.11, 0.44, 1.25, 1.47, -0.1, 0.1]] };
  },
  // A slab on pillars: crawl under it, stand on it.
  tableTomb() {
    const w = 1.3, d = 2.3;
    return { w, d, access: ['left'], hides: [[0, 0]], climbs: [[0, 1.02, 0]], boxes: [...legs('stone', w, d, UNDER, 0.22), ['stone', -w / 2, w / 2, UNDER, 1.02, -d / 2, d / 2]] };
  },
  tomb(rng) {
    const w = 2.6, d = 3, s = rng() < 0.5 ? -1 : 1, x = s * 0.55;
    return { w: w + 1.1, d, access: ['front'], hides: [], climbs: [[-x, 2.05, 0], [s * 1.3, 0.95, 0]], boxes: [['stone', -x - w / 2, -x + w / 2, 0, 1.85, -d / 2, d / 2 - 0.1], ['ledge', -x - w / 2, -x + w / 2, 1.85, 2.05, -d / 2, d / 2], ['ledge', s * 1.3 - 0.5, s * 1.3 + 0.5, 0, 0.95, -0.9, 0.9], ['metal', -x - 0.55, -x + 0.55, 0.05, 1.6, d / 2 - 0.1, d / 2 - 0.03]] };
  },
  angel() {
    return { w: 1.2, d: 1.1, access: [], hides: [], climbs: [], boxes: [['stone', -0.55, 0.55, 0, 0.8, -0.5, 0.5], ['stone', -0.24, 0.24, 0.8, 1.9, -0.18, 0.18], ['stone', -0.14, 0.14, 1.9, 2.22, -0.14, 0.16], ['stone', -0.58, -0.24, 1.2, 2.3, -0.3, -0.2], ['stone', 0.24, 0.58, 1.2, 2.3, -0.3, -0.2], ['stone', -0.2, 0.2, 1.35, 1.55, 0.18, 0.4]] };
  },
  deadTree(rng) {
    const a = 0.4 + rng() * 0.3;
    return { w: 1.9, d: 0.8, access: [], hides: [], climbs: [], boxes: [['bark', -0.24, 0.24, 0, 2.6, -0.24, 0.24], ['bark', -0.14, 0.14, 2.6, 4.2, -0.14, 0.14], ['bark', 0.14, 0.24 + a, 2.75, 2.89, -0.07, 0.07], ['bark', -0.24 - a, -0.14, 3.2, 3.32, -0.06, 0.06], ['bark', 0.12 + a, 0.24 + a, 2.89, 3.7, -0.06, 0.06], ['bark', -0.24 - a, -0.13 - a, 3.32, 4, -0.05, 0.05]] };
  },
  // Upright open coffin: the graveyard's locker.
  coffins(rng) {
    const n = pick(rng, [1, 2]), w = n * 0.95, d = 0.75, boxes = [], lockers = [];
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + 0.475 + i * 0.95;
      boxes.push(['wood', x - 0.42, x + 0.42, 0, 2.05, -d / 2, d / 2 - 0.08], ['door', x - 0.36, x + 0.36, 0.08, 1.95, d / 2 - 0.08, d / 2], ['metal', x - 0.04, x + 0.04, 1.2, 1.65, d / 2, d / 2 + 0.03], ['metal', x - 0.16, x - 0.04, 1.45, 1.53, d / 2, d / 2 + 0.03], ['metal', x + 0.04, x + 0.16, 1.45, 1.53, d / 2, d / 2 + 0.03]);
      lockers.push([x, 0, 2.05]);
    }
    return { w, d: d + 0.06, boxes: boxes.filter(([, a, b]) => b > a), access: ['front'], hides: [], climbs: [], lockers };
  },
};

export const SITE_THEMES = {
  // Hospital
  hWaiting: [['bench', 'wall', 1, 2]],
  hCorridor: [['gurney', 'wall', 1, 2], ['lockers', 'wall', 0, 1], ['bench', 'wall', 0, 2], ['sink', 'wall', 0, 1]],
  hExam: [['gurney', 'wall', 1, 1], ['cabinet', 'wall', 1, 1], ['sink', 'wall', 1, 1]],
  hStore: [['rack', 'wall', 1, 2], ['cabinet', 'wall', 1, 2], ['crate', 'wall', 0, 1]],
  hStaff: [['lockers', 'wall', 1, 2], ['bench', 'wall', 1, 1], ['desk', 'wall', 0, 1]],
  hWard: [['wardBed', 'wall', 3, 5], ['cabinet', 'wall', 1, 1], ['sink', 'wall', 0, 1]],
  hTheatre: [['operating', 'floor', 1, 1], ['cabinet', 'wall', 2, 3], ['gurney', 'wall', 1, 1], ['lockers', 'wall', 1, 1]],
  hOffice: [['reception', 'floor', 0, 1], ['desk', 'wall', 2, 3], ['cabinet', 'wall', 1, 2], ['lockers', 'wall', 1, 1]],
  hBigWard: [['wardBed', 'wall', 5, 9], ['gurney', 'floor', 1, 2], ['plinth', 'floor', 0, 1], ['cabinet', 'wall', 1, 2], ['lockers', 'wall', 1, 1]],
  hCanteen: [['banquet', 'rows', 2, 5], ['cabinet', 'wall', 1, 2], ['plinth', 'floor', 0, 1], ['lockers', 'wall', 1, 1]],
  // Building site
  cGate: [['barrier', 'wall', 1, 2], ['cement', 'wall', 0, 1]],
  cCorridor: [['barrier', 'wall', 0, 1], ['drum', 'wall', 0, 2], ['lockers', 'wall', 0, 1], ['sawTable', 'wall', 0, 1], ['cement', 'wall', 0, 1]],
  cSmall: [['sawTable', 'wall', 1, 1], ['cement', 'wall', 1, 2], ['drum', 'wall', 0, 1]],
  cHut: [['lockers', 'wall', 1, 2], ['desk', 'wall', 1, 1], ['bench', 'wall', 0, 1]],
  cFrame: [['scaffold', 'wall', 1, 2], ['sawTable', 'floor', 1, 1], ['cement', 'wall', 1, 2], ['pipeStack', 'wall', 0, 1]],
  cPour: [['mixer', 'floor', 1, 1], ['cement', 'wall', 2, 3], ['scaffold', 'wall', 1, 1], ['workbench', 'wall', 1, 1], ['lockers', 'wall', 0, 1]],
  cYard: [['scaffold', 'floor', 1, 3], ['pipeStack', 'floor', 1, 3], ['plinth', 'floor', 1, 1], ['crateStack', 'floor', 1, 2], ['sawTable', 'wall', 1, 2], ['cement', 'floor', 1, 2], ['lockers', 'wall', 1, 1]],
  // Tunnels
  tMouth: [['drum', 'wall', 0, 1], ['bench', 'wall', 0, 1]],
  tCorridor: [['pipeRun', 'wall', 1, 2], ['buttress', 'wall', 0, 2], ['drum', 'wall', 0, 1], ['lockers', 'wall', 0, 1], ['rubble', 'wall', 0, 1]],
  tNiche: [['pipeRun', 'wall', 1, 1], ['drum', 'wall', 1, 2], ['crate', 'wall', 0, 1]],
  tCrew: [['lockers', 'wall', 1, 2], ['workbench', 'wall', 1, 1], ['rubble', 'wall', 0, 1]],
  tPump: [['generator', 'floor', 1, 1], ['pipeRun', 'wall', 2, 3], ['drum', 'wall', 1, 2], ['lockers', 'wall', 0, 1]],
  tDepot: [['railCart', 'floor', 1, 2], ['rack', 'wall', 1, 2], ['pipeRun', 'wall', 1, 2], ['buttress', 'wall', 0, 2]],
  tCistern: [['railCart', 'rows', 2, 4], ['plinth', 'floor', 1, 2], ['generator', 'floor', 0, 1], ['pipeRun', 'wall', 2, 4], ['buttress', 'wall', 2, 4], ['lockers', 'wall', 1, 1]],
  // Graveyard
  gGate: [['angel', 'wall', 1, 2], ['bench', 'wall', 0, 1]],
  gPath: [['cross', 'wall', 1, 2], ['bench', 'wall', 0, 1], ['headstone', 'wall', 0, 2], ['coffins', 'wall', 0, 1], ['tableTomb', 'wall', 0, 1]],
  gCrypt: [['tableTomb', 'wall', 1, 1], ['coffins', 'wall', 1, 1], ['cross', 'wall', 0, 1]],
  gToolshed: [['workbench', 'wall', 1, 1], ['coffins', 'wall', 1, 1], ['crate', 'wall', 0, 1]],
  gPlot: [['headstone', 'rows', 3, 7], ['tableTomb', 'wall', 1, 1], ['deadTree', 'wall', 0, 2], ['cross', 'wall', 0, 2]],
  gFamily: [['tomb', 'floor', 1, 1], ['angel', 'wall', 1, 2], ['headstone', 'wall', 1, 3], ['tableTomb', 'wall', 0, 1]],
  gField: [['headstone', 'rows', 7, 16], ['tomb', 'wall', 1, 2], ['deadTree', 'floor', 1, 3], ['angel', 'wall', 1, 2], ['tableTomb', 'wall', 1, 3], ['coffins', 'wall', 1, 1]],
  gBell: [['crate', 'wall', 1, 2], ['cross', 'wall', 0, 1], ['coffins', 'wall', 0, 1]],
};
