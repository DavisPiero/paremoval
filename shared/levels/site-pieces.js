// Furniture for the hospital, building site, tunnels and graveyard. Same rules as
// furniture.js: footprint centred on 0,0, back at -Z, front at +Z. See the notes there.
// `lockers` lists [x, z, height, gap]: places E lets you climb into, facing +Z, and what you
// look out through (constants/lockers.js).
import { FAR_PIECES, FAR_THEMES } from './far-pieces.js';
const UNDER = 0.86;
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const legs = (kind, w, d, top, leg = 0.1) => [-1, 1].flatMap((sx) => [-1, 1].map((sz) => {
  const x = sx * (w / 2 - leg / 2), z = sz * (d / 2 - leg / 2);
  return [kind, x - leg / 2, x + leg / 2, 0, top, z - leg / 2, z + leg / 2];
}));

export const SITE_PIECES = {
  ...FAR_PIECES,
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

  // ---- Arcade ----
  // Two or three machines side by side, their pictures still running.
  games(rng) {
    const n = pick(rng, [2, 3]), w = n * 0.82, d = 0.9, boxes = [], screens = [];
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + 0.41 + i * 0.82, kind = ['game', 'game2', 'game3'][Math.floor(rng() * 3)];
      boxes.push([kind, x - 0.39, x + 0.39, 0, 0.95, -d / 2, d / 2 - 0.1], [kind, x - 0.39, x + 0.39, 0.95, 1.95, -d / 2, 0.02], ['iron', x - 0.36, x + 0.36, 0.95, 1.02, 0.02, d / 2 - 0.02], ['marquee', x - 0.37, x + 0.37, 1.7, 1.93, 0.02, 0.2], ['iron', x - 0.02, x + 0.02, 1.02, 1.14, 0.2, 0.24]);
      screens.push([x, 1.36, 0.028, 0.6, 0.5]);
    }
    return { w, d, access: ['front'], hides: [], climbs: [[n === 2 ? 0.41 : 0, 1.95, -0.2]], boxes, screens };
  },
  hockey() { // crawl under it, slide over it
    const w = 2.4, d = 1.25;
    return { w, d, access: ['front'], hides: [[0, 0]], climbs: [[0, UNDER + 0.1, 0]], boxes: [...legs('iron', w, d, UNDER, 0.14), ['game2', -w / 2, w / 2, UNDER, UNDER + 0.07, -d / 2, d / 2], ['enamel', -w / 2 + 0.07, w / 2 - 0.07, UNDER + 0.07, UNDER + 0.1, -d / 2 + 0.07, d / 2 - 0.07]] };
  },
  photoBooth() {
    return { w: 1.1, d: 0.85, access: ['front'], hides: [], climbs: [], lockers: [[0, 0, 2.05, 'curtain']], boxes: [['game', -0.55, 0.55, 0, 2.05, -0.42, 0.34], ['curtain', -0.45, 0.45, 0.1, 1.85, 0.34, 0.42], ['marquee', -0.5, 0.5, 2.05, 2.25, -0.2, 0.42]] };
  },
  prizeCounter() {
    const w = 3, d = 1;
    return { w, d, access: ['front', 'back'], hides: [[0.2, -0.1]], climbs: [[0, 1.08, 0]], boxes: [['game3', -w / 2, w / 2, 0, 1, d / 2 - 0.12, d / 2], ['enamel', -w / 2, w / 2, 1, 1.08, -d / 2, d / 2], ['game3', -w / 2, -w / 2 + 0.12, 0, 1, -d / 2, d / 2 - 0.12], ['game3', w / 2 - 0.12, w / 2, 0, 1, -d / 2, d / 2 - 0.12]] };
  },
  claw() {
    return { w: 1, d: 1, access: ['front'], hides: [], climbs: [], boxes: [['game', -0.5, 0.5, 0, 0.88, -0.5, 0.5], ['iron', -0.5, 0.5, 0.88, 1.9, -0.5, -0.44], ...[-1, 1].map((a) => ['iron', a * 0.47 - 0.03, a * 0.47 + 0.03, 0.88, 1.9, 0.44, 0.5]), ['marquee', -0.5, 0.5, 1.9, 2.15, -0.5, 0.5]] };
  },
  // The band. Most of them really are only machines.
  bandstand() {
    const w = 4.4, d = 2, h = 0.45;
    return { w, d, access: ['front'], hides: [], climbs: [[0.55, h, 0.4]], figures: [[-1.35, h, -0.2], [1.35, h, -0.2]], boxes: [['ledge', -w / 2, w / 2, 0, h, -d / 2, d / 2], ...[-1.35, 1.35].map((x) => ['hidden', x - 0.3, x + 0.3, h, 2.5, -0.45, 0.05]), ['curtain', -w / 2, w / 2, h, 2.9, -d / 2, -d / 2 + 0.08], ['iron', -0.03, 0.03, h, 1.75, 0.1, 0.16]] };
  },
  statueMascot() { return { w: 0.95, d: 0.9, access: ['front'], hides: [], climbs: [], figures: [[0, 0.12, 0]], boxes: [['ledge', -0.47, 0.47, 0, 0.12, -0.45, 0.45], ['hidden', -0.3, 0.3, 0.12, 2.2, -0.25, 0.25]] }; },

  // ---- Theatre ----
  tvSet() {
    const w = 1.05, d = 0.6;
    return { w, d, access: ['front'], hides: [], climbs: [[0.2, 1.12, -0.05]], screens: [[-0.12, 0.72, d / 2 - 0.035, 0.64, 0.5, true]], boxes: [...legs('wood', w - 0.1, d - 0.12, 0.36, 0.06), ['cabinet', -w / 2, w / 2, 0.36, 1.12, -d / 2, d / 2 - 0.06], ['frame', -w / 2, w / 2, 0.36, 0.42, d / 2 - 0.06, d / 2], ['frame', -w / 2, w / 2, 1.04, 1.12, d / 2 - 0.06, d / 2], ['frame', 0.27, w / 2, 0.42, 1.04, d / 2 - 0.06, d / 2], ['frame', -w / 2, -w / 2 + 0.06, 0.42, 1.04, d / 2 - 0.06, d / 2]] };
  },
  tvStack() { // the studio's monitors
    const w = 1.7, d = 0.7;
    return { w, d, access: ['front'], hides: [], climbs: [[0, 1.55, -0.1]], screens: [[-0.42, 0.42, d / 2 - 0.03, 0.62, 0.48, true], [0.42, 0.42, d / 2 - 0.03, 0.62, 0.48], [-0.3, 1.18, 0.2, 0.62, 0.48]], boxes: [['iron', -w / 2, w / 2, 0, 0.08, -d / 2, d / 2], ['cabinet', -w / 2, -0.02, 0.08, 0.78, -d / 2, d / 2 - 0.05], ['cabinet', 0.02, w / 2, 0.08, 0.78, -d / 2, d / 2 - 0.05], ['cabinet', -0.73, 0.13, 0.82, 1.55, -d / 2, 0.18], ['iron', -w / 2, w / 2, 0.78, 0.82, -d / 2, d / 2 - 0.05]] };
  },
  seats(rng) {
    const n = pick(rng, [4, 5]), w = n * 0.62 + 0.1, d = 0.85, boxes = [];
    for (let i = 0; i < n; i++) { const x = -w / 2 + 0.36 + i * 0.62; boxes.push(['fabric', x - 0.25, x + 0.25, 0.34, 0.48, -0.2, 0.32], ['fabric', x - 0.27, x + 0.27, 0.34, 1.05, -0.36, -0.2]); }
    for (let i = 0; i <= n; i++) { const x = -w / 2 + 0.05 + i * 0.62; boxes.push(['wood', x - 0.04, x + 0.04, 0, 0.68, -0.3, 0.3]); }
    return { w, d, access: ['front'], hides: [], climbs: [], boxes };
  },
  stageBlock() {
    const w = 4.2, d = 2.4;
    return { w, d, access: ['front'], hides: [], climbs: [[0, 0.95, 0], [-1.4, 0.95, 0.3]], boxes: [['ledge', -w / 2, w / 2, 0, 0.95, -d / 2, d / 2], ['curtain', -w / 2, -w / 2 + 0.7, 0.95, 3.6, -d / 2, -d / 2 + 0.12], ['curtain', w / 2 - 0.7, w / 2, 0.95, 3.6, -d / 2, -d / 2 + 0.12]] };
  },
  flat(rng) { // painted scenery, propped up from behind
    const w = pick(rng, [1.6, 2]), d = 0.7;
    return { w, d, access: ['front'], hides: [], climbs: [], boxes: [['scenery', -w / 2, w / 2, 0, 2.6, 0.2, 0.28], ['wood', -w / 2 + 0.15, -w / 2 + 0.22, 0, 1.9, -0.3, 0.2], ['wood', w / 2 - 0.22, w / 2 - 0.15, 0, 1.9, -0.3, 0.2], ['sack', -0.25, 0.25, 0, 0.2, -0.33, 0.1]] };
  },
  costumes(rng) { // a rail with somebody's clothes on it
    const w = 2, d = 0.7, boxes = [...legs('metal', w, d, 0.08, 0.06), ['metal', -w / 2, -w / 2 + 0.05, 0.08, 1.8, -0.03, 0.03], ['metal', w / 2 - 0.05, w / 2, 0.08, 1.8, -0.03, 0.03], ['metal', -w / 2, w / 2, 1.8, 1.85, -0.03, 0.03]];
    for (let x = -w / 2 + 0.2; x < w / 2 - 0.2; x += 0.24) { const c = pick(rng, ['curtain', 'fabric', 'sheet', 'sack']); boxes.push([c, x - 0.09, x + 0.09, 0.95 - rng() * 0.25, 1.78, -0.26, 0.26]); }
    return { w, d, access: ['front'], hides: [], climbs: [], boxes };
  },
  vanity() {
    const w = 1.5, d = 0.8;
    return { w, d, access: ['front'], hides: [[0, 0]], climbs: [[0.35, UNDER + 0.06, 0.1]], boxes: [...legs('wood', w, d, UNDER, 0.07), ['wood', -w / 2, w / 2, UNDER, UNDER + 0.06, -d / 2, d / 2], ['frame', -0.6, 0.6, UNDER + 0.06, 1.9, -d / 2, -d / 2 + 0.05], ['enamel', -0.52, 0.52, UNDER + 0.14, 1.82, -d / 2 + 0.05, -d / 2 + 0.06]] };
  },

  // ---- Museum ----
  showcase(rng) { // the glass went long ago
    const w = pick(rng, [1.2, 1.8]), d = 0.8, h = 2;
    return { w, d, access: ['front'], hides: [], climbs: [], boxes: [['cabinet', -w / 2, w / 2, 0, 0.88, -d / 2, d / 2], ...[-1, 1].flatMap((a) => [-1, 1].map((b) => ['frame', a * (w / 2 - 0.025) - 0.025, a * (w / 2 - 0.025) + 0.025, 0.88, h, b * (d / 2 - 0.025) - 0.025, b * (d / 2 - 0.025) + 0.025])), ['cabinet', -w / 2, w / 2, h, h + 0.1, -d / 2, d / 2], ['paper', -0.14, 0.14, 0.6, 0.76, d / 2, d / 2 + 0.01]] };
  },
  // What is left on its stand: legs, a back, ribs, a neck and a skull with teeth.
  skeleton(rng) {
    const w = 5.2, d = 1.9, h = 0.35, s = rng() < 0.5 ? -1 : 1, b = [['ledge', -w / 2, w / 2, 0, h, -d / 2, d / 2]], put = (x0, x1, y0, y1, z0, z1) => b.push(['bone', Math.min(s * x0, s * x1), Math.max(s * x0, s * x1), y0, y1, z0, z1]);
    for (const z of [-0.35, 0.35]) { put(-0.55, -0.35, h, 1.35, z - 0.1, z + 0.1); put(-0.75, -0.55, h, h + 0.12, z - 0.14, z + 0.14); put(-0.5, -0.2, 1.35, 1.75, z - 0.12, z + 0.12); put(0.75, 0.85, 1.1, 1.6, z - 0.05, z + 0.05); }
    for (let i = 0; i < 16; i++) { const x = -2.3 + i * 0.24, y = 1.25 + Math.sin(Math.max(0, i - 3) * 0.17) * 0.75; put(x, x + 0.17, y, y + 0.17, -0.085, 0.085); if (i > 8 && i < 14) for (const z of [-1, 1]) { put(x + 0.03, x + 0.1, y - 0.12, y + 0.03, z > 0 ? 0.085 : -0.45, z > 0 ? 0.45 : -0.085); put(x + 0.03, x + 0.1, y - 0.75, y - 0.12, z * 0.44 - 0.035, z * 0.44 + 0.035); } }
    put(1.5, 1.8, 2.05, 2.35, -0.13, 0.13); put(1.8, 2.5, 2.2, 2.55, -0.2, 0.2); put(1.85, 2.45, 1.95, 2.05, -0.17, 0.17); for (let i = 0; i < 5; i++) put(1.95 + i * 0.11, 1.99 + i * 0.11, 2.08, 2.2, -0.17, 0.17);
    return { w, d, access: ['front'], hides: [], climbs: [[-s * 1.6, h, 0.6]], boxes: [...b, ['iron', -0.03, 0.03, h, 1.85, -0.03, 0.03]] };
  },
  column() { return { w: 0.9, d: 0.9, access: [], hides: [], climbs: [], boxes: [['stone', -0.42, 0.42, 0, 0.3, -0.42, 0.42], ['stone', -0.3, 0.3, 0.3, 3.1, -0.3, 0.3], ['stone', -0.42, 0.42, 3.1, 3.35, -0.42, 0.42]] }; },
  statue(rng) {
    const a = rng() < 0.5 ? -1 : 1;
    return { w: 0.95, d: 0.9, access: [], hides: [], climbs: [], boxes: [['cabinet', -0.45, 0.45, 0, 0.75, -0.42, 0.42], ['stone', -0.14, 0.14, 0.75, 1.35, -0.13, 0.13], ['stone', -0.23, 0.23, 1.35, 1.95, -0.14, 0.14], ['stone', -0.11, 0.11, 2, 2.28, -0.12, 0.14], ['stone', a * 0.295 - 0.06, a * 0.295 + 0.06, 1.4, 1.95, -0.08, 0.08]] };
  },
  rope() { return { w: 2.2, d: 0.4, access: [], hides: [], climbs: [], boxes: [['frame', -1.05, -0.95, 0, 0.95, -0.05, 0.05], ['frame', 0.95, 1.05, 0, 0.95, -0.05, 0.05], ['fabric', -0.95, 0.95, 0.72, 0.79, -0.025, 0.025]] }; },
  // The museum's lockers: painted coffins, standing open for you.
  mummies(rng) {
    const n = pick(rng, [1, 2]), w = n * 1.05, d = 0.8, boxes = [], lockers = [];
    for (let i = 0; i < n; i++) { const x = -w / 2 + 0.525 + i * 1.05; boxes.push(['gilt', x - 0.44, x + 0.44, 0, 2.1, -d / 2, d / 2 - 0.1], ['gilt2', x - 0.36, x + 0.36, 0.08, 1.5, d / 2 - 0.1, d / 2 - 0.02], ['gilt', x - 0.24, x + 0.24, 1.5, 2, d / 2 - 0.1, d / 2], ['iron', x - 0.13, x - 0.05, 1.74, 1.79, d / 2, d / 2 + 0.02], ['iron', x + 0.05, x + 0.13, 1.74, 1.79, d / 2, d / 2 + 0.02]); lockers.push([x, 0, 2.05, 'eyes']); }
    return { w, d: d + 0.04, access: ['front'], hides: [], climbs: [], lockers, boxes };
  },
  tableCase() { // flat, with drawers of beetles; you fit underneath
    const w = 1.9, d = 0.95;
    return { w, d, access: ['front'], hides: [[0, 0]], climbs: [[0, 1.02, 0]], boxes: [...legs('cabinet', w, d, UNDER, 0.09), ['cabinet', -w / 2, w / 2, UNDER, 1.02, -d / 2, d / 2]] };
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
      lockers.push([x, 0, 2.05, 'plank']);
    }
    return { w, d: d + 0.06, boxes: boxes.filter(([, a, b]) => b > a), access: ['front'], hides: [], climbs: [], lockers };
  },
};

export const SITE_THEMES = {
  ...FAR_THEMES,
  // Arcade
  aFoyer: [['claw', 'wall', 0, 1], ['bench', 'wall', 0, 1]],
  aCorridor: [['games', 'wall', 0, 2], ['photoBooth', 'wall', 0, 1], ['claw', 'wall', 0, 1], ['hockey', 'wall', 0, 1]],
  aStaff: [['lockers', 'wall', 1, 2], ['desk', 'wall', 1, 1], ['bench', 'wall', 0, 1]],
  aPrizes: [['rack', 'wall', 1, 2], ['crate', 'wall', 1, 2], ['claw', 'wall', 0, 1]],
  aRepair: [['workbench', 'wall', 1, 1], ['games', 'wall', 1, 1], ['statueMascot', 'wall', 0, 1]],
  aGames: [['games', 'wall', 2, 4], ['hockey', 'floor', 1, 1], ['claw', 'wall', 1, 1], ['photoBooth', 'wall', 1, 1], ['statueMascot', 'wall', 0, 1]],
  aParty: [['banquet', 'floor', 1, 2], ['statueMascot', 'wall', 1, 1], ['games', 'wall', 1, 2], ['photoBooth', 'wall', 0, 1]],
  aFloor: [['games', 'rows', 3, 6], ['hockey', 'floor', 1, 2], ['prizeCounter', 'wall', 1, 1], ['games', 'wall', 1, 2], ['photoBooth', 'wall', 1, 1]],
  aShow: [['bandstand', 'wall', 1, 1], ['banquet', 'rows', 2, 4], ['games', 'wall', 1, 2], ['plinth', 'floor', 0, 1], ['photoBooth', 'wall', 1, 1]],
  // Theatre
  pFoyer: [['bench', 'wall', 1, 2]],
  pCorridor: [['tvSet', 'wall', 0, 1], ['lockers', 'wall', 0, 1], ['stand', 'wall', 0, 1], ['costumes', 'wall', 0, 1], ['bench', 'wall', 0, 1]],
  pDressing: [['vanity', 'wall', 1, 2], ['tvSet', 'wall', 1, 1], ['costumes', 'wall', 0, 1], ['wardrobe', 'wall', 0, 1]],
  pProps: [['rack', 'wall', 1, 1], ['crate', 'wall', 1, 2], ['tvSet', 'wall', 1, 1], ['flat', 'wall', 0, 1]],
  pStudio: [['tvStack', 'wall', 1, 1], ['desk', 'wall', 1, 2], ['tvSet', 'floor', 1, 1], ['flat', 'wall', 1, 2], ['lockers', 'wall', 1, 1]],
  pWardrobe: [['costumes', 'wall', 2, 3], ['vanity', 'wall', 1, 2], ['lockers', 'wall', 1, 1], ['tvSet', 'wall', 1, 1]],
  pBar: [['reception', 'floor', 1, 1], ['sofa', 'wall', 1, 2], ['tvSet', 'wall', 1, 1], ['stand', 'wall', 0, 1]],
  pStalls: [['stageBlock', 'wall', 1, 1], ['seats', 'rows', 6, 12], ['tvSet', 'wall', 1, 1], ['lockers', 'wall', 1, 1]],
  pStage: [['flat', 'floor', 2, 3], ['tvStack', 'wall', 1, 1], ['stageBlock', 'floor', 0, 1], ['crateStack', 'floor', 1, 2], ['costumes', 'wall', 1, 1], ['tvSet', 'floor', 1, 1], ['lockers', 'wall', 1, 1]],
  // Museum
  mFoyer: [['statue', 'wall', 1, 2], ['bench', 'wall', 0, 1]],
  mCorridor: [['statue', 'wall', 0, 1], ['showcase', 'wall', 0, 2], ['bench', 'wall', 0, 1], ['mummies', 'wall', 0, 1], ['tableCase', 'wall', 0, 1]],
  mArchive: [['rack', 'wall', 1, 2], ['tableCase', 'wall', 1, 1], ['crate', 'wall', 0, 2]],
  mGuard: [['lockers', 'wall', 1, 2], ['desk', 'wall', 1, 1], ['bench', 'wall', 0, 1]],
  mGallery: [['showcase', 'wall', 2, 3], ['tableCase', 'floor', 1, 2], ['statue', 'wall', 1, 2], ['rope', 'floor', 0, 1], ['mummies', 'wall', 0, 1]],
  mEgypt: [['mummies', 'wall', 2, 3], ['tableCase', 'floor', 1, 1], ['tableTomb', 'wall', 0, 1], ['showcase', 'wall', 1, 2], ['column', 'wall', 1, 2]],
  mBones: [['skeleton', 'floor', 1, 1], ['showcase', 'wall', 1, 2], ['column', 'floor', 1, 2], ['plinth', 'floor', 0, 1], ['mummies', 'wall', 1, 1], ['tableCase', 'wall', 1, 1]],
  mStatues: [['statue', 'rows', 3, 5], ['skeleton', 'floor', 1, 1], ['column', 'wall', 2, 4], ['tableCase', 'wall', 1, 2], ['mummies', 'wall', 1, 1]],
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
