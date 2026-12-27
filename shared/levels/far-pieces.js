// Furniture for the county fair, the snow station, the spaceship and the underworld. Same rules
// as furniture.js and site-pieces.js: footprint centred on 0,0, back at -Z, front at +Z.
const UNDER = 0.86;
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const legs = (kind, w, d, top, leg = 0.1, from = 0) => [-1, 1].flatMap((sx) => [-1, 1].map((sz) => {
  const x = sx * (w / 2 - leg / 2), z = sz * (d / 2 - leg / 2);
  return [kind, x - leg / 2, x + leg / 2, from, top, z - leg / 2, z + leg / 2];
}));

export const FAR_PIECES = {
  // ---- County fair ----
  // Three throws for a dollar. Nobody has ever won the big one.
  stall(rng) {
    const w = pick(rng, [2.4, 3]), d = 1.5, boxes = [['game', -w / 2, w / 2, 0, 0.94, d / 2 - 0.5, d / 2 - 0.04], ['ledge', -w / 2, w / 2, 0.94, 1.02, d / 2 - 0.54, d / 2], ['cabinet', -w / 2, w / 2, 0, 1.2, -d / 2, d / 2 - 0.54]];
    for (const s of [-1, 1]) boxes.push(['frame', s * (w / 2 - 0.05) - 0.05, s * (w / 2 - 0.05) + 0.05, 1.02, 2.35, d / 2 - 0.12, d / 2 - 0.02], ['frame', s * (w / 2 - 0.05) - 0.05, s * (w / 2 - 0.05) + 0.05, 1.2, 2.35, -d / 2, -d / 2 + 0.1]);
    const n = Math.round(w / 0.4); for (let i = 0; i < n; i++) { const x = -w / 2 + (i * w) / n, k = i % 2 ? 'stripe' : 'sheet'; boxes.push([k, x, x + w / n, 2.35, 2.45, -d / 2, d / 2], [k, x, x + w / n, 2.12, 2.35, d / 2 - 0.02, d / 2]); }
    for (let i = 0; i < 5; i++) { const x = -w / 2 + 0.35 + (i * (w - 0.7)) / 4, k = pick(rng, ['stripe', 'game2', 'gilt', 'sack']); boxes.push([k, x - 0.1, x + 0.1, 1.2, 1.42, -0.42, -0.22], [k, x - 0.075, x + 0.075, 1.42, 1.58, -0.4, -0.24]); } // prizes, all watching the counter
    return { w, d, access: ['front'], hides: [], climbs: [], boxes };
  },
  ticketBooth() {
    const w = 1.2, d = 0.95;
    return { w, d, access: ['front'], hides: [], climbs: [], lockers: [[0, 0, 2.05, 'hatch']], boxes: [['game', -w / 2, w / 2, 0, 2.05, -d / 2, d / 2 - 0.1], ['curtain', -0.42, 0.42, 0.08, 1.9, d / 2 - 0.1, d / 2 - 0.04], ['gilt', -w / 2, -0.44, 0, 2.05, d / 2 - 0.1, d / 2 - 0.02], ['gilt', 0.44, w / 2, 0, 2.05, d / 2 - 0.1, d / 2 - 0.02], ['marquee', -w / 2, w / 2, 2.05, 2.32, -0.2, d / 2], ['stripe', -0.4, 0.4, 2.32, 2.5, -0.2, 0.3]] };
  },
  // As tall as you are, with a crank on the side. Something inside is wound up already.
  jackBox() {
    const w = 1.2, d = 0.95, f = d / 2;
    return { w, d, access: ['front'], hides: [], climbs: [], lockers: [[0, 0, 2, 'keyhole']], boxes: [['game2', -0.52, 0.52, 0, 2, -f, f - 0.08], ['gilt', -0.52, 0.52, 0, 0.1, f - 0.08, f], ['gilt', -0.52, 0.52, 1.9, 2, f - 0.08, f], ['gilt', -0.52, -0.42, 0.1, 1.9, f - 0.08, f], ['gilt', 0.42, 0.52, 0.1, 1.9, f - 0.08, f], ['stripe', -0.28, 0.28, 0.55, 1.45, f - 0.08, f - 0.03], ['iron', 0.52, 0.58, 0.95, 1.05, -0.05, 0.05], ['iron', 0.55, 0.6, 1.05, 1.3, -0.04, 0.04]] };
  },
  carousel() {
    const w = 4.4, b = [['ledge', -1.3, 1.3, 0, 0.28, -2.2, 2.2], ['ledge', -2.2, -1.3, 0, 0.28, -1.3, 1.3], ['ledge', 1.3, 2.2, 0, 0.28, -1.3, 1.3], ['game', -0.45, 0.45, 0.28, 2.75, -0.45, 0.45], ['gilt', -0.47, 0.47, 1.3, 1.4, 0.45, 0.47], ['stripe', -1.3, 1.3, 2.75, 3, -2.2, 2.2], ['sheet', -2.2, -1.3, 2.75, 3, -1.3, 1.3], ['sheet', 1.3, 2.2, 2.75, 3, -1.3, 1.3], ['gilt', -0.8, 0.8, 3, 3.25, -0.8, 0.8]];
    for (const [x, z, s, up] of [[1.55, 0, 1, 0], [-1.55, 0, -1, 0.14], [0.3, 1.5, 0, 0.1], [-0.3, -1.5, 0, 0]]) { // the horses. One has lost its head
      const y = 0.9 + up, box = (k, a0, a1, y0, y1, c0, c1) => { const m = s === 0 ? (z > 0 ? 1 : -1) : s; b.push(s === 0 ? [k, x + Math.min(m * a0, m * a1), x + Math.max(m * a0, m * a1), y0, y1, z + c0, z + c1] : [k, x + c0, x + c1, y0, y1, z + Math.min(m * a0, m * a1), z + Math.max(m * a0, m * a1)]); };
      box('frame', -0.03, 0.03, 0.28, y, -0.03, 0.03); box('horse', -0.38, 0.38, y, y + 0.3, -0.13, 0.13); box('frame', -0.03, 0.03, y + 0.36, 2.75, -0.03, 0.03); box('stripe', -0.16, 0.16, y + 0.3, y + 0.36, -0.14, 0.14);
      if (up !== 0.14) { box('horse', 0.26, 0.44, y + 0.3, y + 0.62, -0.075, 0.075); box('horse', 0.3, 0.66, y + 0.62, y + 0.8, -0.075, 0.075); }
      for (const a of [-0.32, 0.26]) box('horse', a, a + 0.09, y - 0.36, y, -0.11, -0.03);
    }
    return { w, d: w, access: ['front'], hides: [], climbs: [], boxes: b };
  },
  strongman() {
    return { w: 1, d: 1, access: ['front'], hides: [], climbs: [], boxes: [['game', -0.5, 0.5, 0, 0.22, -0.5, 0.5], ['iron', -0.16, 0.16, 0.22, 0.32, 0.12, 0.42], ['sheet', -0.17, 0.17, 0.22, 3.2, -0.4, -0.28], ['stripe', -0.23, -0.17, 0.22, 3.2, -0.42, -0.26], ['stripe', 0.17, 0.23, 0.22, 3.2, -0.42, -0.26], ['gilt', -0.2, 0.2, 3.2, 3.5, -0.42, -0.24], ['iron', -0.035, 0.035, 0.22, 3.18, -0.28, -0.24]] };
  },
  popcorn() {
    const w = 1.4, d = 0.85;
    return { w, d, access: ['front'], hides: [], climbs: [], boxes: [...[-0.5, 0.5].map((x) => ['iron', x - 0.2, x + 0.2, 0, 0.48, d / 2 - 0.1, d / 2 - 0.03]), ['iron', -0.6, 0.6, 0, 0.3, -0.3, -0.2], ['game', -w / 2, w / 2, 0.48, 1.02, -d / 2, d / 2 - 0.02], ['sack', -0.55, 0.55, 1.02, 1.22, -0.3, 0.28], ...legs('gilt', w - 0.06, d - 0.08, 1.85, 0.05, 1.02), ['stripe', -w / 2, w / 2, 1.85, 2, -d / 2, d / 2], ['marquee', -0.45, 0.45, 2, 2.22, -0.06, 0.06]] };
  },
  // The menagerie's wagon. The bars are bent outwards. You fit underneath.
  wagon(rng) {
    const w = 3, d = 1.5, b = [...legs('iron', w - 0.3, d, 0.88, 0.16), ['game', -w / 2, w / 2, 0.88, 1.02, -d / 2, d / 2], ['cabinet', -w / 2, w / 2, 1.02, 2.3, -d / 2, -d / 2 + 0.08], ['gilt', -w / 2, w / 2, 2.3, 2.45, -d / 2, d / 2], ['straw', -1, 0.9, 1.02, 1.12, -0.55, 0.45]], gap = 2 + Math.floor(rng() * 4);
    for (let i = 0; i < 9; i++) { const x = -w / 2 + 0.05 + (i * (w - 0.1)) / 8; if (i !== gap && i !== gap + 1) b.push(['iron', x - 0.02, x + 0.02, 1.02, 2.3, d / 2 - 0.08, d / 2 - 0.04]); }
    return { w, d, access: ['front'], hides: [[0, 0]], climbs: [], boxes: b };
  },
  hay(rng) {
    const b = [['straw', -0.75, 0.75, 0, 0.5, -0.5, 0.5], ['straw', -0.62, 0.42, 0.5, 0.98, -0.45, 0.42]]; if (rng() < 0.4) b.push(['straw', 0.46, 0.72, 0.5, 0.66, -0.3, 0.2]);
    return { w: 1.5, d: 1, access: [], hides: [], climbs: [[-0.1, 0.98, 0]], boxes: b };
  },
  drumStand() { // an elephant stood on this
    return { w: 1.3, d: 1.3, access: [], hides: [], climbs: [[0, 0.8, 0]], boxes: [['game2', -0.6, 0.6, 0, 0.7, -0.38, 0.38], ['game2', -0.38, 0.38, 0, 0.7, 0.38, 0.6], ['game2', -0.38, 0.38, 0, 0.7, -0.6, -0.38], ['gilt', -0.64, 0.64, 0.7, 0.8, -0.42, 0.42], ['gilt', -0.42, 0.42, 0.7, 0.8, 0.42, 0.64], ['gilt', -0.42, 0.42, 0.7, 0.8, -0.64, -0.42]] };
  },
  tentPole() { return { w: 0.8, d: 0.8, access: [], hides: [], climbs: [], boxes: [['cabinet', -0.36, 0.36, 0, 0.35, -0.36, 0.36], ['stripe', -0.12, 0.12, 0.35, 1.6, -0.12, 0.12], ['sheet', -0.12, 0.12, 1.6, 2.8, -0.12, 0.12], ['stripe', -0.12, 0.12, 2.8, 4, -0.12, 0.12], ['sheet', -0.12, 0.12, 4, 5.4, -0.12, 0.12]] }; },
  bleachers(rng) {
    const w = pick(rng, [2.8, 3.6]), d = 1.8, b = [];
    for (let i = 0; i < 3; i++) { const z1 = d / 2 - i * 0.6; b.push(['cabinet', -w / 2 + 0.05, w / 2 - 0.05, 0, 0.42 * (i + 1) - 0.06, z1 - 0.6, z1 - 0.05], ['ledge', -w / 2, w / 2, 0.42 * (i + 1) - 0.06, 0.42 * (i + 1), z1 - 0.6, z1]); }
    return { w, d, access: ['front'], hides: [], climbs: [[0, 1.26, -d / 2 + 0.3]], boxes: b };
  },
  mirror() { // it makes you tall, or wide, or absent
    return { w: 1.2, d: 0.5, access: ['front'], hides: [], climbs: [], boxes: [['game3', -0.6, 0.6, 0, 0.2, -0.25, 0.25], ['gilt', -0.55, 0.55, 0.2, 2.3, -0.1, 0], ['glass', -0.44, 0.44, 0.32, 2.16, 0, 0.02], ['gilt', -0.3, 0.3, 2.3, 2.46, -0.1, 0.02]] };
  },

  // ---- Snow station ----
  drift(rng) {
    const w = pick(rng, [1.7, 2.2]), d = 1.5, x = (rng() - 0.5) * 0.3;
    return { w, d, access: [], hides: [], climbs: [[x, 0.92, -0.2]], boxes: [['snow', -w / 2, w / 2, 0, 0.26, -d / 2, d / 2], ['snow', x - w * 0.36, x + w * 0.36, 0.26, 0.6, -d / 2 + 0.05, d / 2 - 0.35], ['snow', x - 0.42, x + 0.42, 0.6, 0.92, -d / 2 + 0.1, 0.24]] };
  },
  iceBlock(rng) {
    const s = pick(rng, [1, 1.2]), h = pick(rng, [0.9, 1.15]);
    return { w: s, d: s, access: [], hides: [], climbs: [[0, h + 0.06, 0]], boxes: [['ice', -s / 2, s / 2, 0, h, -s / 2, s / 2], ['snow', -s / 2, s / 2, h, h + 0.06, -s / 2, s / 2]] };
  },
  iceShelf() { // a slab that fell across two others. You fit under it
    const w = 1.5, d = 2.3;
    return { w, d, access: ['left'], hides: [[0, 0]], climbs: [[0, 1.12, 0]], boxes: [...legs('ice', w, d, UNDER, 0.24), ['ice', -w / 2, w / 2, UNDER, 1.06, -d / 2, d / 2], ['snow', -w / 2, w / 2, 1.06, 1.12, -d / 2, d / 2]] };
  },
  icicles(rng) {
    const b = [['snow', -0.65, 0.65, 0, 0.18, -0.45, 0.45]];
    for (const [x, z, s, h] of [[-0.35, -0.1, 0.42, 2], [0.12, -0.16, 0.36, 2.7], [0.47, 0.12, 0.26, 1.3]]) { const t = h * (0.85 + rng() * 0.3); b.push(['ice', x - s / 2, x + s / 2, 0.18, t * 0.5, z - s / 2, z + s / 2], ['ice', x - s / 3, x + s / 3, t * 0.5, t * 0.8, z - s / 3, z + s / 3], ['ice', x - s / 6, x + s / 6, t * 0.8, t, z - s / 6, z + s / 6]); }
    return { w: 1.3, d: 0.9, access: [], hides: [], climbs: [], boxes: b };
  },
  // The last crew. One is still knocking.
  frozen(rng) {
    const s = rng() < 0.5 ? -1 : 1;
    return { w: 1.1, d: 0.8, access: ['front'], hides: [], climbs: [], boxes: [['ice', -0.5, 0.5, 0, 2.25, -0.4, 0.26], ['snow', -0.5, 0.5, 2.25, 2.34, -0.4, 0.26], ['hazard', -0.2, 0.2, 0.85, 1.45, 0.26, 0.3], ['shoe', -0.19, -0.03, 0.1, 0.85, 0.26, 0.3], ['shoe', 0.03, 0.19, 0.1, 0.85, 0.26, 0.3], ['face', -0.1, 0.1, 1.5, 1.76, 0.26, 0.31], ['hole', -0.05, 0.05, 1.53, 1.61, 0.31, 0.32], ['hazard', s * 0.29 - 0.07, s * 0.29 + 0.07, 1.25, 1.85, 0.26, 0.31], ['face', s * 0.29 - 0.06, s * 0.29 + 0.06, 1.85, 2, 0.26, 0.33], ['ice', -0.46, -0.26, 0, 0.7, 0.26, 0.36], ['ice', 0.24, 0.48, 0, 0.5, 0.26, 0.38]] };
  },
  snowmobile() {
    return { w: 1.15, d: 2.5, access: [], hides: [], climbs: [[0, 0.92, -0.55]], boxes: [['iron', -0.52, -0.38, 0, 0.1, 0.1, 1.24], ['iron', 0.38, 0.52, 0, 0.1, 0.1, 1.24], ['iron', -0.24, 0.24, 0, 0.4, -1.2, 0.05], ['game', -0.42, 0.42, 0.4, 0.72, -1.22, 1], ['game', -0.36, 0.36, 0.72, 1, 0.2, 0.92], ['shoe', -0.22, 0.22, 0.72, 0.92, -1.15, 0.1], ['glass', -0.3, 0.3, 1, 1.32, 0.24, 0.28], ['iron', -0.45, 0.45, 1.02, 1.07, 0.1, 0.15]] };
  },
  sledge(rng) {
    const b = [['wood', -0.42, -0.34, 0, 0.26, -1, 1], ['wood', 0.34, 0.42, 0, 0.26, -1, 1], ['wood', -0.46, 0.46, 0.26, 0.32, -1, 0.95], ['crate', -0.38, 0.38, 0.32, 0.92, -0.9, -0.14]];
    if (rng() < 0.6) b.push(['sack', -0.36, 0.36, 0.32, 0.66, -0.08, 0.6]); else b.push(['sheet', -0.24, 0.24, 0.32, 0.56, -0.1, 0.9], ['shoe', -0.17, -0.03, 0.4, 0.66, 0.9, 0.96], ['shoe', 0.03, 0.17, 0.4, 0.66, 0.9, 0.96]);
    return { w: 0.96, d: 2, access: [], hides: [], climbs: [[0, 0.92, -0.5]], boxes: b };
  },
  fuelTank() {
    const w = 2.5, d = 1.1;
    return { w, d, access: ['front'], hides: [[0, 0]], climbs: [], boxes: [...legs('pole', w - 0.3, d - 0.1, 0.92, 0.1), ['hazard', -w / 2, w / 2, 0.92, 1.8, -0.36, 0.36], ['hazard', -w / 2 + 0.06, w / 2 - 0.06, 1.06, 1.66, 0.36, 0.52], ['hazard', -w / 2 + 0.06, w / 2 - 0.06, 1.06, 1.66, -0.52, -0.36], ['snow', -w / 2 + 0.05, w / 2 - 0.05, 1.8, 1.88, -0.34, 0.34], ['iron', -0.15, 0.15, 1.88, 2, -0.15, 0.15]] };
  },
  mast() {
    const b = [...legs('pole', 0.8, 0.8, 3.6, 0.06), ['iron', -0.06, 0.06, 3.7, 4.5, -0.06, 0.06], ['iron', -0.4, 0.4, 3.6, 3.7, -0.4, 0.4]];
    for (const y of [0.7, 1.7, 2.7]) for (const z of [-0.37, 0.37]) b.push(['pole', -0.34, 0.34, y, y + 0.05, z - 0.025, z + 0.025]);
    return { w: 0.86, d: 0.86, access: [], hides: [], climbs: [], boxes: b };
  },
  bunk() { // nobody sleeps in the lower one, nor under it
    const w = 1.05, d = 2.1;
    return { w, d, access: ['left'], hides: [[0, 0]], climbs: [], boxes: [...legs('metal', w, d, UNDER, 0.07), ...legs('metal', w, d, 1.85, 0.07, 1.05), ['metal', -w / 2, w / 2, UNDER, 0.91, -d / 2, d / 2], ['sheet', -w / 2 + 0.08, w / 2 - 0.08, 0.91, 1.05, -d / 2 + 0.08, d / 2 - 0.08], ['metal', -w / 2, w / 2, 1.85, 1.9, -d / 2, d / 2], ['fabric', -w / 2 + 0.05, w / 2 - 0.05, 1.9, 2.05, -d / 2 + 0.05, d / 2 - 0.05]] };
  },
  stove() { return { w: 0.9, d: 0.8, access: ['front'], hides: [], climbs: [], boxes: [['stone', -0.45, 0.45, 0, 0.1, -0.4, 0.4], ['iron', -0.32, 0.32, 0.1, 0.95, -0.28, 0.26], ['ember', -0.18, 0.18, 0.3, 0.5, 0.26, 0.275], ['iron', -0.08, 0.08, 0.95, 2.75, -0.18, -0.02], ['metal', 0.1, 0.28, 0.95, 1.14, 0, 0.18]] }; },
  freezer(rng) { // steel, upright, and unplugged: why would you plug it in
    const n = pick(rng, [1, 2]), w = n * 1.02, d = 0.85, f = d / 2, boxes = [], lockers = [];
    for (let i = 0; i < n; i++) { const x = -w / 2 + 0.51 + i * 1.02; boxes.push(['enamel', x - 0.48, x + 0.48, 0, 2.08, -f, f - 0.1], ['metal', x - 0.42, x + 0.42, 0.08, 2, f - 0.1, f - 0.03], ['iron', x + 0.28, x + 0.34, 0.95, 1.3, f - 0.03, f], ['snow', x - 0.46, x + 0.46, 2.08, 2.14, -f + 0.05, f - 0.15]); lockers.push([x, 0, 2.05, 'ajar']); }
    return { w, d, access: ['front'], hides: [], climbs: [], lockers, boxes };
  },

  // ---- Spaceship ----
  // Sleep pods. The lids are open, and the straps are cut from the inside.
  pods(rng) {
    const n = pick(rng, [1, 2]), w = n * 1.12, d = 0.95, f = d / 2, boxes = [], lockers = [];
    for (let i = 0; i < n; i++) { const x = -w / 2 + 0.56 + i * 1.12; boxes.push(['hull', x - 0.52, x + 0.52, 0, 2.15, -f, f - 0.16], ['hull2', x - 0.52, x - 0.38, 0, 2.15, f - 0.16, f], ['hull2', x + 0.38, x + 0.52, 0, 2.15, f - 0.16, f], ['hull2', x - 0.38, x + 0.38, 1.98, 2.15, f - 0.16, f], ['glass', x - 0.36, x + 0.36, 0.1, 1.9, f - 0.16, f - 0.12], ['glow', x - 0.36, x + 0.36, 1.9, 1.93, f - 0.16, f - 0.08]); lockers.push([x, 0, 2.05, 'porthole']); }
    return { w, d, access: ['front'], hides: [], climbs: [], lockers, boxes };
  },
  console() {
    const w = 2.4, d = 1, b = [...legs('hull2', w, d, UNDER, 0.14), ['hull', -w / 2, w / 2, UNDER, 1, -d / 2, d / 2], ['hull', -w / 2, w / 2, 1, 1.75, -d / 2, -d / 2 + 0.2], ['hull2', -w / 2, w / 2, 1.75, 1.85, -d / 2, -0.1]];
    for (let i = 0; i < 5; i++) { const x = -1 + i * 0.5; b.push([i % 4 === 1 ? 'glow' : i % 4 === 3 ? 'ember' : 'iron', x - 0.05, x + 0.05, 1, 1.02, 0.12 + (i % 2) * 0.12, 0.2 + (i % 2) * 0.12]); }
    return { w, d, access: ['front'], hides: [[0, 0]], climbs: [], screens: [[-0.62, 1.38, -d / 2 + 0.205, 0.9, 0.58], [0.62, 1.38, -d / 2 + 0.205, 0.9, 0.58]], boxes: b };
  },
  reactor() {
    const b = [['hull2', -0.95, 0.95, 0, 0.7, -0.95, 0.95], ['hull', -0.75, 0.75, 0.7, 0.95, -0.75, 0.75], ['glow', -0.28, 0.28, 0.95, 2.45, -0.28, 0.28], ['hull', -0.75, 0.75, 2.45, 2.75, -0.75, 0.75], ['hull2', -0.4, 0.4, 2.75, 3.3, -0.4, 0.4], ...legs('iron', 1.3, 1.3, 2.45, 0.1, 0.95)];
    for (const y of [1.3, 2.1]) for (const z of [-0.6, 0.6]) b.push(['iron', -0.55, 0.55, y, y + 0.06, z - 0.03, z + 0.03]);
    return { w: 1.9, d: 1.9, access: ['front'], hides: [], climbs: [], boxes: b };
  },
  // Somebody has been laying. Do not count them twice: the number changes.
  eggs(rng) {
    const b = [['resin', -0.85, 0.85, 0, 0.12, -0.6, 0.6]];
    for (const [x, z, s] of [[-0.48, -0.16, 0.46], [0.12, -0.24, 0.52], [0.1, 0.36, 0.34]]) { const h = s * (1.35 + rng() * 0.35), o = s / 2; b.push(['egg', x - o * 0.75, x + o * 0.75, 0.12, 0.12 + h * 0.22, z - o * 0.75, z + o * 0.75], ['egg', x - o, x + o, 0.12 + h * 0.22, 0.12 + h * 0.7, z - o, z + o], ['egg', x - o * 0.68, x + o * 0.68, 0.12 + h * 0.7, 0.12 + h, z - o * 0.68, z + o * 0.68], [rng() < 0.3 ? 'glow' : 'resin', x - o * 0.3, x + o * 0.3, 0.12 + h, 0.16 + h, z - o * 0.3, z + o * 0.3]); }
    return { w: 1.7, d: 1.2, access: [], hides: [], climbs: [], boxes: b };
  },
  specimen(rng) { // the glass went from the inside
    const w = 1.1, d = 1.1, k = pick(rng, ['resin', 'bone']);
    return { w, d, access: ['front'], hides: [], climbs: [], boxes: [['hull', -w / 2, w / 2, 0, 0.8, -d / 2, d / 2], ...legs('hull2', w, d, 2.2, 0.08, 0.8), ['hull', -w / 2, w / 2, 2.2, 2.5, -d / 2, d / 2], ['glow', -0.3, 0.3, 0.8, 0.83, -0.3, 0.3], [k, -0.05, 0.05, 0.83, 1.75, -0.05, 0.05], [k, -0.15, 0.15, 1.75, 1.98, -0.13, 0.17], ...[1.15, 1.42].flatMap((y) => [[k, -0.22, -0.05, y, y + 0.06, -0.06, 0.12], [k, 0.05, 0.22, y, y + 0.06, -0.06, 0.12]])] };
  },
  slabBed() {
    const w = 1.1, d = 2.4;
    return { w, d, access: ['left'], hides: [[0, 0]], climbs: [[0, 1.02, 0.2]], boxes: [...legs('hull2', w, d, UNDER, 0.16), ['hull', -w / 2, w / 2, UNDER, 1.02, -d / 2, d / 2], ['shoe', -w / 2 + 0.05, w / 2 - 0.05, 1.02, 1.06, -0.75, -0.68], ['hull2', -w / 2, w / 2, 1.02, 1.5, -d / 2, -d / 2 + 0.12]] };
  },
  cargo(rng) {
    const w = pick(rng, [1.3, 1.6]), h = pick(rng, [0.95, 1.15]), d = 1.15;
    return { w, d, access: [], hides: [], climbs: [[0, h, 0]], boxes: [['hull2', -w / 2 + 0.05, w / 2 - 0.05, 0, h - 0.1, -d / 2 + 0.05, d / 2 - 0.05], ['ledge', -w / 2, w / 2, h - 0.1, h, -d / 2, d / 2], ['hazard', -w / 2 + 0.05, w / 2 - 0.05, h * 0.45, h * 0.45 + 0.1, d / 2 - 0.05, d / 2 - 0.02]] };
  },
  // Grown over the wall, and over whoever was leaning on it.
  cocoon(rng) {
    const s = rng() < 0.5 ? -1 : 1;
    return { w: 1.3, d: 0.6, access: ['front'], hides: [], climbs: [], boxes: [['resin', -0.62, 0.62, 0, 0.5, -0.3, 0.1], ['resin', -0.5, 0.56, 0.5, 1.5, -0.3, 0], ['resin', -0.6, 0.45, 1.5, 2.4, -0.3, -0.06], ['resin', -0.55, -0.24, 0.5, 1.4, 0, 0.12], ['resin', 0.24, 0.5, 0.5, 1.2, 0, 0.16], ['sheet', -0.2, 0.2, 0.6, 1.4, 0, 0.08], ['resin', -0.22, 0.22, 0.85, 1, 0.08, 0.14], ['face', -0.1, 0.1, 1.52, 1.8, -0.06, 0.06], ['hole', -0.04, 0.04, 1.56, 1.64, 0.06, 0.07], ['face', s * 0.36 - 0.05, s * 0.36 + 0.05, 1.52, 1.95, -0.06, 0.02]] };
  },
  rib() { return { w: 1, d: 0.75, access: [], hides: [], climbs: [], boxes: [['resin', -0.4, 0.4, 0, 0.5, -0.37, 0.37], ['hull2', -0.28, 0.28, 0.5, 1.5, -0.37, 0.22], ['hull2', -0.22, 0.22, 1.5, 2.6, -0.37, 0.05]] }; },

  // ---- Underworld ----
  stalagmite(rng) {
    const b = [], h = 1.7 + rng() * 1; let y = 0;
    for (const [k, s] of [[0.22, 0.95], [0.28, 0.66], [0.28, 0.42], [0.22, 0.2]]) { const o = (rng() - 0.5) * 0.08 * (1 - s); b.push(['basalt', o - s / 2, o + s / 2, y, y + h * k, -s / 2, s / 2]); y += h * k; }
    return { w: 1, d: 1, access: [], hides: [], climbs: [], boxes: b };
  },
  boneHeap(rng) {
    const b = [['bone', -0.75, 0.75, 0, 0.2, -0.5, 0.5], ['bone', -0.55, 0.5, 0.2, 0.42, -0.42, 0.36]];
    for (const [x, z, y] of [[-0.35, 0.05, 0.42], [0.05, -0.2, 0.42], [0.28, 0.12, 0.42], [-0.08, -0.12, 0.66]]) { const w = y > 0.5 ? 0.09 : 0.11; if (y > 0.5) b.push(['bone', x - w, x + w, 0.66, 0.88, z - w, z + w], ['hole', x - 0.07, x - 0.02, 0.76, 0.81, z + w, z + w + 0.01], ['hole', x + 0.02, x + 0.07, 0.76, 0.81, z + w, z + w + 0.01]); else b.push(['bone', x - w, x + w, y, y + 0.22 + (rng() - 0.5) * 0.02 * (x > 0.2), z - w * 0.9, z + w * 0.9]); }
    return { w: 1.5, d: 1.05, access: [], hides: [], climbs: [], boxes: b.map((o) => (o[3] === 0.66 ? [o[0], o[1], o[2], 0.68, 0.9, o[5], o[6]] : o)) };
  },
  brazier() { return { w: 0.9, d: 0.9, access: [], hides: [], climbs: [], boxes: [['iron', -0.3, 0.3, 0, 0.08, -0.3, 0.3], ['iron', -0.08, 0.08, 0.08, 0.8, -0.08, 0.08], ['iron', -0.42, 0.42, 0.8, 1, -0.42, 0.42], ['ember', -0.34, 0.34, 1, 1.12, -0.34, 0.34], ['ember', -0.2, 0.14, 1.12, 1.34, -0.16, 0.16], ['ember', -0.06, 0.08, 1.34, 1.56, -0.07, 0.07]] }; },
  altar() {
    const w = 2.3, d = 1.15;
    return { w, d, access: ['front'], hides: [[0, 0]], climbs: [[0.5, 1.06, 0]], boxes: [...legs('basalt', w, d, UNDER, 0.24), ['basalt', -w / 2, w / 2, UNDER, 1.06, -d / 2, d / 2], ['stripe', -0.3, 0.1, 1.06, 1.075, -d / 2, d / 2], ...[-1.02, -0.82, -0.94].map((x, i) => ['bone', x - 0.04, x + 0.04, 1.06, 1.22 + i * 0.07, -0.4 + i * 0.22, -0.32 + i * 0.22]), ...[-1.02, -0.82, -0.94].map((x, i) => ['ember', x - 0.015, x + 0.015, 1.22 + i * 0.07, 1.28 + i * 0.07, -0.375 + i * 0.22, -0.345 + i * 0.22])] };
  },
  maiden(rng) { // iron, person-shaped, open. A tight fit
    const n = pick(rng, [1, 2]), w = n * 1.1, d = 0.85, f = d / 2, boxes = [], lockers = [];
    for (let i = 0; i < n; i++) { const x = -w / 2 + 0.55 + i * 1.1; boxes.push(['iron', x - 0.48, x + 0.48, 0, 1.75, -f, f - 0.12], ['iron', x - 0.3, x + 0.3, 1.75, 2.15, -f, f - 0.12], ['pole', x - 0.42, x + 0.42, 0.1, 1.65, f - 0.12, f - 0.06], ['pole', x - 0.2, x + 0.2, 1.72, 2.08, f - 0.12, f - 0.04], ['hole', x - 0.12, x - 0.04, 1.86, 1.92, f - 0.04, f - 0.03], ['hole', x + 0.04, x + 0.12, 1.86, 1.92, f - 0.04, f - 0.03], ...[0.5, 0.85, 1.2].map((y, k) => ['iron', x + (k - 1) * 0.2 - 0.03, x + (k - 1) * 0.2 + 0.03, y, y + 0.06, f - 0.06, f])); lockers.push([x, 0, 2.05, 'visor']); }
    return { w, d, access: ['front'], hides: [], climbs: [], lockers, boxes };
  },
  throne() {
    return { w: 2, d: 1.5, access: ['front'], hides: [], climbs: [[0, 0.75, 0.05]], boxes: [['basalt', -1, 1, 0, 0.25, -0.75, 0.75], ['basalt', -0.62, 0.62, 0.25, 0.69, -0.6, 0.45], ['stripe', -0.44, 0.44, 0.69, 0.75, -0.38, 0.42], ['basalt', -0.62, 0.62, 0.69, 2.7, -0.7, -0.6], ['stripe', -0.4, 0.4, 0.95, 2.3, -0.6, -0.56], ...[-1, 1].flatMap((s) => [['bone', s * 0.55 - 0.08, s * 0.55 + 0.08, 0.69, 1.15, -0.5, 0.42], ['bone', s * 0.5 - 0.09, s * 0.5 + 0.09, 2.7, 3.05, -0.72, -0.56], ['bone', s * 0.68 - 0.09, s * 0.68 + 0.09, 3.05, 3.4, -0.72, -0.56]]), ['bone', -0.15, 0.15, 2.7, 3, -0.74, -0.5]] };
  },
  gibbet() { // the cage still swings, though nothing touches it
    const b = [['basalt', -0.55, 0.55, 0, 0.3, -0.55, 0.55], ['iron', -0.42, 0.42, 0.3, 0.36, -0.42, 0.42], ['iron', -0.42, 0.42, 2.3, 2.38, -0.42, 0.42], ['iron', -0.03, 0.03, 2.38, 3.1, -0.03, 0.03], ['bone', -0.05, 0.05, 0.5, 1.4, -0.05, 0.05], ['bone', -0.11, 0.11, 1.4, 1.64, -0.1, 0.13], ['bone', -0.2, 0.2, 0.36, 0.5, -0.14, 0.2], ...[0.8, 1.05].flatMap((y) => [['bone', -0.17, -0.05, y, y + 0.05, -0.05, 0.12], ['bone', 0.05, 0.17, y, y + 0.05, -0.05, 0.12]])];
    for (const a of [-0.38, 0, 0.38]) for (const z of [-0.38, 0.38]) b.push(['iron', a - 0.02, a + 0.02, 0.36, 2.3, z - 0.02, z + 0.02]); for (const z of [0]) for (const x of [-0.38, 0.38]) b.push(['iron', x - 0.02, x + 0.02, 0.36, 2.3, z - 0.02, z + 0.02]);
    return { w: 1.1, d: 1.1, access: ['front'], hides: [], climbs: [], boxes: b };
  },
  crag(rng) { // two steps up, out of reach of most things
    const w = pick(rng, [2.2, 2.7]), d = 1.5;
    return { w, d, access: ['front'], hides: [], climbs: [[w / 4, 0.95, 0], [-w / 4, 1.9, 0]], boxes: [['basalt', 0, w / 2, 0, 0.87, -d / 2, d / 2], ['ledge', 0, w / 2, 0.87, 0.95, -d / 2, d / 2], ['basalt', -w / 2, 0, 0, 1.82, -d / 2, d / 2], ['ledge', -w / 2, 0, 1.82, 1.9, -d / 2, d / 2]] };
  },
  obelisk() { return { w: 0.9, d: 0.9, access: [], hides: [], climbs: [], boxes: [['basalt', -0.44, 0.44, 0, 0.35, -0.44, 0.44], ['basalt', -0.28, 0.28, 0.35, 2.8, -0.28, 0.28], ['basalt', -0.16, 0.16, 2.8, 3.1, -0.16, 0.16], ...[1, 1.6, 2.2].map((y, i) => ['ember', -0.12 + (i % 2) * 0.08, 0.04 + (i % 3) * 0.05, y, y + 0.04, 0.28, 0.29]), ['ember', -0.02, 0.02, 0.9, 2.3, 0.29, 0.3]] }; },
};

export const FAR_THEMES = {
  // County fair
  fGate: [['popcorn', 'wall', 0, 1], ['hay', 'wall', 0, 1]],
  fMidway: [['stall', 'wall', 0, 1], ['ticketBooth', 'wall', 0, 1], ['popcorn', 'wall', 0, 1], ['hay', 'wall', 0, 2], ['strongman', 'wall', 0, 1]],
  fWagon: [['wagon', 'wall', 1, 1], ['hay', 'wall', 0, 1], ['jackBox', 'wall', 0, 1]],
  fDressing: [['vanity', 'wall', 1, 1], ['costumes', 'wall', 0, 1], ['jackBox', 'wall', 1, 1], ['crate', 'wall', 0, 1]],
  fMirrors: [['mirror', 'wall', 2, 4], ['mirror', 'floor', 0, 2], ['jackBox', 'wall', 0, 1]],
  fStalls: [['stall', 'wall', 2, 3], ['ticketBooth', 'wall', 1, 1], ['popcorn', 'floor', 0, 1], ['hay', 'wall', 1, 2]],
  fRide: [['carousel', 'floor', 1, 1], ['ticketBooth', 'wall', 1, 1], ['strongman', 'wall', 0, 1], ['hay', 'wall', 0, 2]],
  fBeasts: [['wagon', 'wall', 1, 2], ['hay', 'wall', 1, 3], ['drumStand', 'floor', 1, 1], ['jackBox', 'wall', 0, 1]],
  fBigTop: [['tentPole', 'floor', 2, 2], ['drumStand', 'floor', 1, 2], ['bleachers', 'wall', 2, 3], ['wagon', 'wall', 1, 1], ['jackBox', 'wall', 1, 1], ['hay', 'wall', 1, 2]],
  fShow: [['bleachers', 'rows', 2, 4], ['carousel', 'floor', 0, 1], ['wagon', 'wall', 1, 2], ['ticketBooth', 'wall', 1, 1], ['tentPole', 'floor', 1, 2], ['stall', 'wall', 1, 1]],
  // Snow station
  sGate: [['drift', 'wall', 0, 1], ['sledge', 'wall', 0, 1]],
  sTrench: [['drift', 'wall', 0, 2], ['icicles', 'wall', 0, 2], ['iceShelf', 'wall', 0, 1], ['frozen', 'wall', 0, 1], ['freezer', 'wall', 0, 1]],
  sBunks: [['bunk', 'wall', 1, 2], ['stove', 'wall', 1, 1], ['lockers', 'wall', 0, 1]],
  sLab: [['workbench', 'wall', 1, 1], ['freezer', 'wall', 1, 1], ['rack', 'wall', 0, 1]],
  sStore: [['rack', 'wall', 1, 1], ['freezer', 'wall', 1, 1], ['crate', 'wall', 0, 2]],
  sYard: [['snowmobile', 'floor', 1, 1], ['fuelTank', 'wall', 1, 2], ['drift', 'wall', 1, 2], ['mast', 'floor', 0, 1], ['freezer', 'wall', 0, 1]],
  sCave: [['iceShelf', 'wall', 1, 2], ['icicles', 'wall', 2, 3], ['iceBlock', 'floor', 1, 2], ['frozen', 'wall', 1, 2]],
  sField: [['iceBlock', 'floor', 2, 4], ['drift', 'rows', 2, 5], ['mast', 'floor', 1, 1], ['sledge', 'floor', 1, 2], ['iceShelf', 'wall', 1, 2], ['fuelTank', 'wall', 1, 1], ['icicles', 'wall', 1, 3], ['freezer', 'wall', 1, 1]],
  // Spaceship
  xLock: [['cargo', 'wall', 0, 1], ['rib', 'wall', 0, 2]],
  xSpine: [['rib', 'wall', 1, 2], ['pods', 'wall', 0, 1], ['pipeRun', 'wall', 0, 1], ['cocoon', 'wall', 0, 1], ['eggs', 'wall', 0, 1]],
  xPods: [['pods', 'wall', 1, 2], ['slabBed', 'wall', 0, 1], ['cocoon', 'wall', 0, 1]],
  xStore: [['cargo', 'wall', 1, 2], ['rack', 'wall', 1, 1], ['eggs', 'wall', 0, 1]],
  xBridge: [['console', 'wall', 2, 3], ['console', 'floor', 0, 1], ['pods', 'wall', 1, 1], ['rib', 'wall', 0, 2]],
  xLabs: [['specimen', 'wall', 2, 3], ['slabBed', 'floor', 1, 1], ['console', 'wall', 1, 1], ['pods', 'wall', 0, 1]],
  xNest: [['eggs', 'floor', 1, 2], ['eggs', 'wall', 1, 2], ['cocoon', 'wall', 2, 3], ['cargo', 'wall', 1, 2], ['pods', 'wall', 1, 1]],
  xEngine: [['reactor', 'floor', 1, 1], ['cargo', 'floor', 1, 3], ['console', 'wall', 1, 2], ['pipeRun', 'wall', 1, 2], ['rib', 'wall', 2, 4], ['pods', 'wall', 1, 1], ['plinth', 'floor', 0, 1]],
  xHold: [['cargo', 'rows', 3, 6], ['specimen', 'wall', 1, 2], ['eggs', 'wall', 1, 2], ['slabBed', 'wall', 1, 1], ['pods', 'wall', 1, 1], ['plinth', 'floor', 0, 1]],
  // Underworld
  uGate: [['brazier', 'wall', 1, 2]],
  uPath: [['stalagmite', 'wall', 0, 2], ['boneHeap', 'wall', 0, 1], ['maiden', 'wall', 0, 1], ['altar', 'wall', 0, 1], ['gibbet', 'wall', 0, 1]],
  uCell: [['maiden', 'wall', 1, 1], ['gibbet', 'wall', 0, 1], ['boneHeap', 'wall', 0, 1]],
  uOssuary: [['boneHeap', 'wall', 1, 1], ['stalagmite', 'wall', 0, 1], ['altar', 'wall', 1, 1]],
  uChapel: [['altar', 'floor', 1, 1], ['obelisk', 'wall', 1, 2], ['brazier', 'wall', 1, 2], ['maiden', 'wall', 1, 1], ['crag', 'wall', 0, 1]],
  uPit: [['crag', 'wall', 1, 2], ['stalagmite', 'floor', 1, 2], ['altar', 'wall', 1, 1], ['gibbet', 'wall', 0, 1], ['boneHeap', 'wall', 1, 1]],
  uCourt: [['throne', 'wall', 1, 1], ['brazier', 'floor', 2, 2], ['obelisk', 'wall', 1, 2], ['crag', 'floor', 1, 1], ['altar', 'wall', 1, 2], ['maiden', 'wall', 1, 1], ['stalagmite', 'floor', 0, 2]],
  uAbyss: [['stalagmite', 'rows', 2, 5], ['crag', 'wall', 1, 2], ['altar', 'wall', 1, 1], ['brazier', 'floor', 1, 1], ['maiden', 'wall', 1, 1], ['boneHeap', 'wall', 1, 2]],
};
