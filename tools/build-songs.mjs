// The songs of the emotes that have one of their own. All four are our own tunes, played by the
// same band as the theme (tools/band.mjs), each in a style of its own.
//   node tools/build-songs.mjs [nightshift error shuffle payday]    -> client/public/sounds/song-*.mp3
// Tempo and length must be the same as in client/src/core/songs.js (sound-bench.mjs checks).
import { createBand } from './band.mjs';

const want = process.argv.slice(2);
const song = (name, bars, how, write) => { if (want.length && !want.includes(name)) return; const B = createBand(bars, how); write(B); process.stdout.write(`${name}: `); B.mixdown(`client/public/sounds/song-${name}.mp3`); };
// A tune: [sixteenth, note, length, slide from], from the start of a bar.
const tune = (f, bar, notes, more = {}) => { for (const [k, n, l, from] of notes) f(bar * 16 + k, n, l, { ...more, from: from ?? n }); };
const up = (notes, by) => notes.map((n) => n + by);

// ---- Night Shift: disco, A minor, 120 a minute, 32 bars ----
// Hook, verse, bigger hook, then the floor empties and fills again.
song('nightshift', 32, { bpm: 120 }, (B) => {
  const { kick, snare, clap, hat, tom, crash, cowbell, bass, clav, brass, lead, ghost, organ, sing, strings } = B;
  const C = { Am: [57, 60, 64, 67], D: [57, 60, 62, 66], F: [57, 60, 64, 65], G: [55, 59, 62, 67], E: [56, 59, 62, 64] }, ROOT = { Am: 33, D: 38, F: 29, G: 31, E: 28 };
  const HOOK = ['Am', 'D', 'F', 'G', 'Am', 'D', 'F', 'E'], GROOVE = ['Am', 'D', 'Am', 'D', 'Am', 'D', 'F', 'E'], PLAN = [...HOOK, ...GROOVE, ...HOOK, ...HOOK];
  PLAN.forEach((c, b) => {
    const at = b * 16, root = ROOT[c], next = ROOT[PLAN[(b + 1) % 32]], hook = b < 8 || (b >= 16 && b < 24), empty = b >= 24 && b < 28, build = b >= 28;
    for (const k of [0, 4, 8, 12]) if (!(b === 31 && k > 7)) kick(at + k, empty ? 0.85 : 1);
    for (const k of [4, 12]) { clap(at + k, empty ? 1 : 0.8); if (!empty && !build) snare(at + k, 0.8); }
    if (!empty) for (let k = 0; k < 16; k++) { if (k % 4 === 2) hat(at + k, true, 0.95); else if (k % 4 !== 1 || b % 2) hat(at + k, false, k % 4 ? 0.4 : 0.6); }
    if (hook && b >= 16) for (const k of [0, 3, 6, 10, 12]) cowbell(at + k, 0.45);
    if (b % 8 === 0 && !empty) crash(at);
    // Bass: octaves that never sit down, and a crawl into the next chord.
    const last = root + (next > root ? 2 : -2);
    for (const [k, n, l, s = 0] of [[0, root, 1.5], [2, root + 12, 0.9, 1], [4, root, 1.2], [6, root + 12, 0.9, 1], [7, root + 12, 0.7], [8, root, 1.5], [10, root + 12, 0.9, 1], [11, root + 7, 0.8], [12, root, 1.2], [14, b % 2 ? next + 1 : last, 0.9], [15, b % 2 ? next + 1 : root + 12, 0.7]]) if (!build || k < 12) bass(at + k, n, l, 0.95, s);
    if (!empty) for (const [k, g] of [[0, 0.4], [2, 1], [3, 0.6], [5, 0.5], [6, 1], [9, 0.8], [10, 0.9], [13, 0.6], [14, 1]]) clav(at + k, up(C[c].slice(1), 12), g * (hook ? 0.8 : 1));
    if (hook) strings(at, up(C[c].slice(0, 3), 12), 15, 0.5, { attack: 0.18 });
    if (b % 8 === 7 && !build) [[10, 52, -0.4], [11, 52, -0.4], [12, 47, 0], [13, 47, 0], [14, 43, 0.4], [15, 40, 0.4]].forEach(([k, n, p]) => tom(at + k, n, 0.85, p));
    if (empty) organ(at, up(C[c].slice(0, 3), 12), 15, 0.8);
    if (hook && b >= 16) { brass(at + 6, up(C[c], 12), 0.8, 0.8); if (b % 2) { brass(at + 9, up(C[c], 12), 0.8, 0.7); brass(at + 12, up(C[c], 12), 2.6, 0.9); } }
  });
  // Its name, every other bar; the strings answer.
  const ANSWER = { 1: [[0, 81, 2], [2, 78, 1.8], [4, 76, 1.8], [6, 74, 1.8], [8, 76, 6]], 3: [[0, 79, 2], [2, 76, 1.8], [4, 74, 1.8], [6, 71, 1.8], [8, 74, 6]], 5: [[0, 78, 2], [2, 81, 1.8], [4, 83, 1.8], [6, 84, 1.8], [8, 86, 6]], 7: [[0, 88, 2], [2, 86, 1.8], [4, 83, 1.8], [6, 80, 1.8], [8, 83, 3.6], [12, 80, 3.4]] };
  for (const base of [0, 16]) {
    [[60, 64, 69, 72], [60, 65, 69, 72], [60, 64, 69, 76], [60, 64, 69, 79]].forEach((v, i) => { const at = (base + i * 2) * 16; sing(at, v, 2.8, ['n', 'a', 'i', 't'], 1.15); sing(at + 4, i === 3 ? v : [57, 60, 64, v[3]], 5, ['S', 'i', null, 't'], 1.15); });
    for (const [bar, notes] of Object.entries(ANSWER)) for (const [k, n, l] of notes) { strings((base + +bar) * 16 + k, [n], l, 1.15); strings((base + +bar) * 16 + k, [n - 12], l, 0.7); }
  }
  // The verse: somebody humming on the way to work.
  const A = [[2, 69, 0.9], [3, 72, 0.9], [5, 74, 1.7, 72], [8, 72, 0.9], [10, 69, 3.4]], D = [[2, 67, 0.9], [3, 69, 3], [8, 64, 1.7], [11, 67, 0.9], [12, 69, 3.4]], E = [[2, 69, 0.9], [3, 72, 0.9], [5, 74, 1.7], [7, 76, 2.4, 74], [10, 79, 1.7], [12, 76, 3.4]], F = [[0, 74, 1.7], [2, 72, 0.9], [4, 69, 2.6], [8, 66, 0.9], [10, 69, 5]];
  [A, D, E, F, A, D, [[0, 77, 1.7], [2, 76, 0.9], [4, 72, 2.6], [8, 69, 1.7], [10, 72, 1.7], [12, 77, 3.4, 76]], [[0, 76, 1.7], [2, 74, 0.9], [4, 71, 2.6], [8, 68, 1.7], [10, 71, 1.7], [12, 76, 3.6, 74]]].forEach((n, i) => { tune(lead, 8 + i, n); if (i > 3) tune(lead, 8 + i, n.map(([k, m, l]) => [k, m - 12, l]), { g: 0.5, pan: 0.4 }); });
  for (const b of [9, 11, 13]) { brass(b * 16 + 6, up(C.D, 12), 0.8, 0.8); brass(b * 16 + 7, up(C.D, 12), 1.6, 0.9); }
  // Nobody left but the cleaner and whatever lives in the lift.
  ghost(24 * 16, [[76, 12], [74, 4], [69, 10], [72, 6], [76, 8], [81, 8], [79, 12], [74, 4]], 1);
  for (let i = 0; i < 32; i++) strings((28 + (i >> 3)) * 16 + (i % 8) * 2, [[69, 74, 77, 80][i >> 3], [72, 78, 81, 83][i >> 3]], 1, 0.4 + i * 0.022, { attack: 0.01 });
  for (let i = 0; i < 48; i++) if (i < 32 ? i % 2 === 0 : true) snare(29 * 16 + i, 0.12 + (i / 48) * 0.7);
  sing(30 * 16, [57, 60, 65, 69], 14, ['', 'a', 'o'], 0.8); sing(31 * 16, [56, 59, 64, 68], 13, ['', 'o', 'a'], 1);
});

// ---- Error: electro, E minor, 108 a minute, 32 bars ----
// A machine that is very sure that something is wrong.
song('error', 32, { bpm: 108 }, (B) => {
  const { boom, snare, clap, hat, tom, crash, cowbell, bass, brass, chip, zap, sing, strings, noise, lowpass, play } = B;
  const C = { Em: [52, 55, 59, 64], C: [52, 55, 60, 64], D: [54, 57, 62, 66], Bm: [54, 59, 62, 66], F: [53, 57, 60, 65], B: [54, 57, 59, 63] }, ROOT = { Em: 28, C: 36, D: 38, Bm: 35, F: 29, B: 35 };
  const HOOK = ['Em', 'Em', 'C', 'D', 'Em', 'Em', 'F', 'B'], PLAN = [...HOOK, 'Em', 'D', 'C', 'Bm', 'Em', 'D', 'F', 'B', ...HOOK, 'Em', 'Em', 'Em', 'Em', 'C', 'D', 'F', 'B'];
  PLAN.forEach((c, b) => {
    const at = b * 16, root = ROOT[c], hook = b < 8 || (b >= 16 && b < 24), broken = b >= 24 && b < 28, boot = b >= 28;
    if (!broken) { for (const k of b % 2 ? [0, 3, 6, 10, 13] : [0, 6, 10]) boom(at + k, k ? 0.85 : 1, k ? 0.22 : 0.34); for (const k of [4, 12]) { snare(at + k, 0.85); clap(at + k, 0.8); } if (b % 4 === 3) snare(at + 15, 0.5); }
    for (let k = 0; k < 16; k++) if (!broken || k % 4 === 0) hat(at + k, !broken && k === 14, [1, 0.35, 0.65, 0.35][k % 4]);
    if (!broken) for (const k of [2, 5, 8, 11, 14]) if (b >= 16 || b % 2) cowbell(at + k, 0.5);
    if (b % 8 === 0) crash(at, broken ? 0.7 : 1);
    if (!broken) for (const [k, n, l, s = 0] of b % 2 ? [[0, 0, 1.6], [3, 0, 0.8], [6, 12, 0.8, 1], [7, 10, 0.8], [8, 7, 1.6], [10, 0, 0.8], [11, 3, 0.8], [13, 5, 0.8], [14, 6, 1.6]] : [[0, 0, 1.6], [3, 0, 0.8], [4, 12, 0.8, 1], [6, 0, 1.4], [8, 0, 0.8], [10, 12, 0.8, 1], [11, 10, 0.8], [13, 7, 0.8], [14, 3, 1.4]]) { const m = { 3: C[c].some((x) => (x - root) % 12 === 4) ? 4 : 3, 10: 10 }[n] ?? n; bass(at + k, root + m, l, 1, s); }
    // Relays, clicking away in the background.
    const run = [0, 1, 2, 3, 2, 1, 3, 2, 0, 2, 1, 3, 2, 3, 1, 2];
    if (!broken) for (let k = 0; k < 16; k++) chip(at + k, C[c][run[k]] + 24, 0.6, (hook ? 0.4 : 0.32) * (k % 4 ? 0.8 : 1.15), { pan: k % 2 ? 0.6 : -0.6, slap: 0.45 });
    if (hook && b >= 16) { brass(at, up(C[c], 12), 1.2, 0.9); brass(at + 3, up(C[c], 12), 0.8, 0.7); if (b % 2) brass(at + 10, up(C[c], 12), 3, 0.85); }
    if (boot) strings(at, up(C[c].slice(0, 3), 12), 15, 0.35 + (b - 28) * 0.12, { attack: 0.3 });
  });
  // What it says. Every time a little less sure of itself.
  const V = [[52, 59, 64, 67], [52, 59, 64, 71], [52, 60, 64, 67], [54, 57, 62, 69]];
  for (const base of [0, 16]) [[0, 0], [1, 1], [2, 2], [3, 3], [4, 0], [5, 1]].forEach(([bar, v]) => {
    const at = (base + bar) * 16; sing(at, V[v], 2.7, ['', 'e', 'r'], 1.15); sing(at + 3, V[v], 4.6, ['r', 'o', 'r'], 1.15);
    if (bar % 2) { zap(at + 10, 2400, 180, 0.22, 1, 0.5); zap(at + 13, 1500, 90, 0.26, 1, -0.5); } else for (let i = 0; i < 4; i++) chip(at + 10 + i, [88, 83, 88, 91][i], 0.7, 1.1, { duty: 0.5 });
  });
  for (const base of [0, 16]) { for (const k of [0, 2, 4, 6]) sing((base + 6) * 16 + k, [53, 60, 65, 69], 1.2, ['', 'e'], 1); sing((base + 6) * 16 + 8, [53, 60, 65, 69], 6, ['', 'e', 'r'], 1.1); sing((base + 7) * 16, [54, 59, 63, 69], 7, ['r', 'o', 'r'], 1.2); [[8, 57, -0.4], [10, 57, -0.4], [11, 52, 0], [12, 52, 0], [14, 47, 0.4], [15, 47, 0.4]].forEach(([k, n, p]) => tom((base + 7) * 16 + k, n, 0.9, p)); }
  // The tune: a small speaker, very proud.
  const lead = (at, n, l, { g = 1.9, from = n, pan = 0 } = {}) => { chip(at, n, l, g, { duty: 0.5, pan, bend: from - n }); chip(at, n + 0.07, l, g * 0.7, { duty: 0.3, pan: -pan }); };
  const T = [[[0, 76, 1.6], [3, 76, 0.8], [4, 79, 1.6], [6, 78, 0.8], [7, 76, 1.6], [10, 71, 3]], [[0, 74, 1.6], [3, 74, 0.8], [4, 78, 1.6], [6, 76, 0.8], [7, 74, 1.6], [10, 69, 3]], [[0, 72, 1.6], [3, 72, 0.8], [4, 76, 1.6], [6, 74, 0.8], [7, 72, 1.6], [10, 79, 3]], [[0, 78, 2.6], [4, 74, 1.6], [6, 71, 1.6], [8, 74, 1.6], [10, 78, 1.6], [12, 83, 3.4]]];
  [0, 1, 2, 3, 0, 1].forEach((n, i) => tune(lead, 8 + i, T[n]));
  tune(lead, 14, [[0, 77, 1.6], [2, 81, 1.6], [4, 84, 1.6], [6, 81, 1.6], [8, 77, 1.6], [10, 81, 1.6], [12, 84, 3]]); tune(lead, 15, [[0, 83, 1.6], [2, 81, 1.6], [4, 78, 1.6], [6, 75, 1.6], [8, 71, 6]]);
  for (const [b, notes] of [[12, [[0, 71, 1.6], [3, 71, 0.8], [4, 76, 1.6], [6, 74, 0.8], [7, 71, 1.6], [10, 67, 3]]], [13, [[0, 69, 1.6], [3, 69, 0.8], [4, 74, 1.6], [6, 72, 0.8], [7, 69, 1.6], [10, 66, 3]]]]) tune(lead, b, notes, { g: 1, pan: 0.5 });
  // It breaks down: the needle sticks, the hum drops, somebody hits it.
  for (const [k, l, v] of [[0, 1, 0], [2, 1, 0], [4, 1, 0], [6, 0.6, 0], [7, 0.6, 0], [8, 0.6, 1], [9, 0.6, 1], [10, 5, 1]]) { sing(24 * 16 + k, V[v], l, ['', 'e'], 1.1); sing(26 * 16 + k, up(V[v], -2), l * 1.1, ['', 'e'], 1.05); }
  sing(25 * 16, V[0], 12, ['r', 'o', 'u'], 1); sing(27 * 16, up(V[0], -5), 9, ['r', 'o', 'u'], 1);
  for (const [b, k] of [[24, 4], [24, 12], [25, 4], [26, 4], [26, 10], [27, 4]]) { clap(b * 16 + k, 0.9); boom(b * 16 + k - 4, 0.9, 0.5); }
  for (const [b, h, l] of [[25, 900, 40], [27, 1300, 30]]) zap(b * 16 + 4, h, l, 1.3, 1.1, 0.3);
  { const f = lowpass(); play(24 * 16, 60 / 108 * 16, (t) => f(noise(), 500 + 300 * Math.sin(t * 3), 2) * 0.25 + (((t * 82.4) % 1) < 0.5 ? 0.08 : -0.08), { gain: 0.35, room: 0.2 }); }
  tom(27 * 16 + 12, 45, 1.2); tom(27 * 16 + 14, 40, 1.3); for (let i = 0; i < 16; i++) chip(27 * 16 + i, 52 + i * 2, 0.5, 0.35 + i * 0.05, { duty: 0.5 });
  for (let i = 0; i < 32; i++) snare(30 * 16 + i, 0.1 + (i / 32) * 0.65);
  for (const [b, v] of [[28, ['', 'e', 'r']], [29, ['r', 'o', 'r']], [30, ['', 'e', 'r']], [31, ['r', 'o', 'r']]]) sing(b * 16, { 28: [55, 60, 64, 67], 29: [54, 57, 62, 69], 30: [53, 60, 65, 69], 31: [54, 59, 63, 71] }[b], 12, v, 0.8);
});

// ---- The Graveyard Shuffle: hot jazz, D minor, 168 a minute, 48 bars ----
// A small band that has been dead since 1928 and has not noticed.
song('shuffle', 48, { bpm: 168, swing: 1 / 3 }, (B) => {
  const { kick, snare, hat, tom, crash, brass, sing, upright, piano, xylo, clarinet, growl, ride, clave } = B;
  const C = { Dm: [57, 62, 65, 69], Gm: [58, 62, 67, 70], A: [57, 61, 64, 67], Bb: [58, 62, 65, 68], E: [56, 59, 62, 64] };
  const WALK = { Dm: [[38, 41, 45, 41], [38, 40, 41, 45]], Gm: [[31, 34, 38, 34], [43, 41, 38, 34]], A: [[33, 37, 40, 43], [45, 43, 40, 37]], Bb: [[34, 38, 41, 44], [46, 44, 41, 38]], E: [[28, 32, 35, 38], [40, 38, 35, 32]] };
  const A = ['Dm', 'Dm', 'Gm', 'A', 'Dm', 'Bb', 'A', 'Dm'], PLAN = [...A, ...A, 'Gm', 'Gm', 'Dm', 'Dm', 'E', 'E', 'A', 'A', ...A, ...A, ...A];
  PLAN.forEach((c, b) => {
    const at = b * 16, stop = b >= 32 && b < 38, big = (b >= 24 && b < 32) || b >= 40;
    if (stop) { if (b % 2 === 0) { brass(at, up(C[c], 12), 1.2, 1); piano(at, [...up(C[c], -12), ...C[c]], 1.4, 1); upright(at, WALK[c][0][0], 2, 1.1); kick(at, 0.9); snare(at, 0.7); } else { clave(at + 4, 1.2); clave(at + 12, 1.2); } return; }
    // The rhythm section. The bass walks, the left hand jumps, the cymbal talks.
    WALK[c][b % 2].forEach((n, i) => upright(at + i * 4, n, 3.6, i ? 0.95 : 1.1));
    for (const [k, g] of [[0, 0.9], [4, 1.1], [6, 0.7], [8, 0.9], [12, 1.1], [14, 0.7]]) ride(at + k, g * (big ? 0.8 : 0.62));
    hat(at + 4, false, 1); hat(at + 12, false, 1); for (const k of [0, 8]) kick(at + k, big ? 0.6 : 0.42); if (big || b % 2) { snare(at + 4, big ? 0.6 : 0.32); snare(at + 12, big ? 0.7 : 0.35); } if (b % 4 === 3) { snare(at + 10, 0.3); snare(at + 14, 0.45); }
    for (const k of [0, 8]) piano(at + k, [WALK[c][0][0] + 12, WALK[c][0][0]], 2, 0.8); for (const k of [4, 12]) piano(at + k, C[c], 1.4, 0.95); if (b % 2) piano(at + 14, C[c], 1, 0.6);
    if (b % 8 === 0) crash(at, 0.7);
    if (big) { brass(at + 6, up(C[c], 12), 0.9, 0.7); if (b % 2) { brass(at + 10, up(C[c], 12), 0.9, 0.75); brass(at + 14, up(C[c], 12), 1.6, 0.85); } }
    if (b % 8 === 7) [[8, 55, -0.4], [10, 55, -0.4], [12, 50, 0], [14, 45, 0.4]].forEach(([k, n, p]) => tom(at + k, n, 0.75, p));
  });
  // The tune, on somebody's ribs.
  const TUNE = [[[0, 74, 1.8], [2, 77, 1.8], [4, 81, 3.6], [8, 80, 1.8], [10, 81, 1.8], [12, 77, 3.6]], [[0, 74, 1.8], [2, 77, 1.8], [4, 81, 5], [10, 82, 1.8], [12, 81, 3.6]], [[0, 79, 1.8], [2, 82, 1.8], [4, 86, 3.6], [8, 85, 1.8], [10, 86, 1.8], [12, 82, 3.6]], [[0, 81, 1.8], [2, 79, 1.8], [4, 76, 1.8], [6, 73, 1.8], [8, 69, 6]],
    [[0, 74, 1.8], [2, 77, 1.8], [4, 81, 3.6], [8, 80, 1.8], [10, 81, 1.8], [12, 77, 3.6]], [[0, 82, 1.8], [2, 80, 1.8], [4, 77, 1.8], [6, 74, 1.8], [8, 70, 6]], [[0, 69, 1.8], [2, 73, 1.8], [4, 76, 1.8], [6, 79, 1.8], [8, 76, 1.8], [10, 73, 1.8], [12, 76, 3.4]], [[0, 74, 3.6], [6, 81, 1.6], [8, 74, 3.6]]];
  const rattle = (bar, notes, g = 1) => notes.forEach(([k, n, l]) => { xylo(bar * 16 + k, n, g); if (l > 3) for (let i = 1; i < l; i++) xylo(bar * 16 + k + i, n, g * 0.4); });
  for (const base of [0, 8, 24, 40]) TUNE.forEach((n, i) => rattle(base + i, n, base === 0 ? 1.2 : 1));
  // From below: the choir under the floor. "Boo", and a long "ooh" up the stairs.
  for (const base of [0, 8, 24, 40]) { for (const bar of [1, 3, 5]) sing((base + bar) * 16 + 14, C[PLAN[base + bar + 1]], 2.6, ['b', 'u'], base ? 0.8 : 1); sing((base + 7) * 16 + 12, C.Dm, 3.4, ['b', 'u'], 1.25); }
  // The clarinet comes in a third above, then does as it likes.
  const THIRD = { 69: 73, 70: 74, 73: 76, 74: 77, 76: 79, 77: 81, 79: 82, 80: 83, 81: 86, 82: 86, 85: 88, 86: 89 };
  TUNE.forEach((n, i) => { for (const b of [8, 24]) tune(clarinet, b + i, n.map(([k, m, l]) => [k, i === 2 || i === 5 ? m - 12 : THIRD[m] ?? m, l, m - 1]), { g: 0.75 }); });
  [[[0, 86, 15, 81]], [[0, 89, 6, 86], [6, 88, 1.8], [8, 86, 1.8], [10, 84, 1.8], [12, 81, 3.6]], [[0, 82, 1.8], [2, 86, 1.8], [4, 91, 10, 86]], [[0, 88, 3.6], [4, 85, 3.6], [8, 81, 1.8], [10, 82, 1.8], [12, 85, 3.6]], [[0, 86, 6], [6, 89, 1.8], [8, 93, 7, 89]], [[0, 92, 3.6], [4, 89, 3.6], [8, 86, 3.6], [12, 82, 3.6]], [[0, 85, 1.8], [2, 88, 1.8], [4, 91, 3.6], [8, 88, 1.8], [10, 85, 1.8], [12, 81, 3.6]], [[0, 86, 5], [6, 81, 1.6], [8, 86, 3.6, 81]]].forEach((n, i) => tune(clarinet, 40 + i, n, { g: 0.95 }));
  // The middle: a trumpet with something in its throat.
  [[[0, 70, 5.4, 67], [6, 74, 1.8], [8, 79, 7.4, 74]], [[2, 77, 1.8], [4, 74, 3.6], [8, 70, 6]], [[0, 69, 5.4, 65], [6, 74, 1.8], [8, 77, 7.4, 74]], [[2, 76, 1.8], [4, 74, 3.6], [8, 69, 6]], [[0, 71, 5.4, 68], [6, 74, 1.8], [8, 80, 7.4, 76]], [[2, 76, 1.8], [4, 74, 3.6], [8, 71, 6]], [[0, 73, 3.6], [4, 76, 3.6], [8, 79, 3.6], [12, 82, 3.6]], [[0, 81, 10, 79], [12, 76, 3.4]]].forEach((n, i) => { tune(growl, 16 + i, n, { g: 1.35 }); if (i % 2) for (const [k, m] of [[10, 0], [12, 1], [14, 2]]) clarinet((16 + i) * 16 + k, C[PLAN[16 + i]][m] + 12, 1.6, { g: 0.6 }); });
  for (const b of [16, 18, 20, 22]) sing(b * 16, C[PLAN[b]], 14, ['', 'u'], 0.5);
  // Everybody stops, and the bones carry on.
  [[[4, 74], [6, 77], [8, 81], [9, 80], [10, 81], [12, 86]], [[0, 86], [2, 84], [4, 81], [6, 77], [8, 81], [10, 77], [12, 74]], [[4, 79], [6, 82], [8, 86], [9, 85], [10, 86], [12, 91]], [[0, 88], [2, 85], [4, 81], [6, 79], [8, 76], [10, 73], [12, 69]], [[4, 74], [5, 75], [6, 76], [7, 77], [8, 81], [10, 86], [12, 89]], [[0, 86], [2, 82], [4, 80], [6, 77], [8, 74], [10, 77], [12, 70]]].forEach((n, i) => rattle(32 + i, n.map(([k, m]) => [k, m, 1]), 1.35));
  for (let i = 0; i < 16; i++) xylo(38 * 16 + i, [73, 76, 79, 82, 85, 82, 79, 76][i % 8] + (i > 7 ? 12 : 0), 0.9); sing(39 * 16, C.Dm, 3, ['b', 'u'], 1.2); sing(39 * 16 + 6, C.Dm, 1.6, ['b', 'u'], 1); sing(39 * 16 + 12, [57, 62, 65, 74], 3.4, ['b', 'u'], 1.3);
});

// ---- Payday: mambo, G major, 124 a minute, 32 bars ----
// The only two words everybody in the company knows by heart.
song('payday', 32, { bpm: 124 }, (B) => {
  const { kick, snare, tom, cowbell, crash, brass, sing, upright, bass, piano, growl, shaker, conga, clave, till, strings } = B;
  const C = { G: [55, 59, 62, 67], E: [56, 59, 62, 64], Am: [57, 60, 64, 69], D: [54, 57, 60, 62], C: [55, 60, 64, 67], Cm: [55, 60, 63, 67] }, ROOT = { G: 31, E: 28, Am: 33, D: 38, C: 36, Cm: 36 };
  const HOOK = ['G', 'E', 'Am', 'D', 'G', 'E', 'Am', 'D'], PLAN = [...HOOK, 'G', 'E', 'Am', 'D', 'C', 'Cm', 'Am', 'D', ...HOOK, ...HOOK];
  PLAN.forEach((c, b) => {
    const at = b * 16, root = ROOT[c], next = ROOT[PLAN[(b + 1) % 32]], hook = b < 8 || b >= 24, bare = b >= 16 && b < 20, climb = b >= 20 && b < 24;
    // Everything you can hit with a hand or a stick.
    for (const k of [0, 3, 6, 10, 12]) clave(at + k, bare ? 1.2 : 0.85);
    for (let k = 0; k < 16; k++) shaker(at + k, [1, 0.45, 0.7, 0.45][k % 4]);
    for (const [k, n, g, s] of [[0, 58, 0.5], [2, 58, 0.45], [4, 62, 1, true], [6, 58, 0.5], [8, 58, 0.5], [10, 62, 0.8, true], [12, 57, 1.05], [14, 57, 1.1], [15, 52, b % 2 ? 1 : 0]]) if (g) conga(at + k, n, g * (bare ? 1.25 : 1), s);
    if (!bare) { for (const [k, g] of [[0, 1], [4, 0.9], [6, 0.5], [8, 1], [10, 0.5], [12, 0.9], [14, 0.6]]) cowbell(at + k, g * (hook ? 0.8 : 0.5)); for (const k of [0, 6, 8, 14]) kick(at + k, k % 8 ? 0.55 : 0.8); if (hook) for (const k of [4, 12]) snare(at + k, 0.45); }
    if (b % 8 === 0) crash(at, 0.8);
    // Bass: always early, like the last day of the month.
    if (!b) bass(0, root, 5, 0.9); bass(at + 6, root + 7 - (root > 34 ? 12 : 0), 5, 0.85); bass(at + 12, next, 5, 0.95); upright(at + 6, root + 7, 4, 0.5); upright(at + 12, next + 12, 4, 0.5);
    // The right hand goes round and round.
    const [lo, a, d, hi] = [C[c][0], C[c][1], C[c][2], C[c][3]].map((n) => n + 12);
    for (const [k, n, g] of [[0, [lo, lo + 12], 1], [2, [a, d], 0.8], [3, [hi], 0.9], [5, [a, d], 0.8], [6, [lo, lo + 12], 1], [8, [a, d], 0.7], [9, [hi, hi - 12], 1], [11, [a, d], 0.8], [12, [lo, lo + 12], 1], [14, [a, d], 0.8], [15, [hi], 0.9]]) piano(at + k, n, 1.5, g * (bare ? 1.25 : 1));
    if (hook) { const n = up(C[c], 12); brass(at + 10, n, 0.8, 0.75); if (b % 2) { brass(at, n, 0.8, 0.85); brass(at + 3, n, 0.8, 0.85); brass(at + 6, n, 1.4, 0.9); brass(at + 13, n, 1.8, 0.9); } }
    if (climb) { const n = up(C[c], 12); for (const k of [0, 3, 6, 10, 12]) brass(at + k, n, k === 12 ? 3 : 1, 0.4 + (b - 20) * 0.17); strings(at, n.slice(0, 3), 15, 0.5, { attack: 0.2 }); }
    if (b % 8 === 7) [[8, 64, 0.3], [9, 64, 0.3], [10, 64, 0.3], [11, 59, 0.1], [12, 59, 0.1], [13, 59, -0.1], [14, 54, -0.3], [15, 54, -0.3]].forEach(([k, n, p]) => tom(at + k, n, 0.7, p));
  });
  // Pay day. The till agrees.
  const PAY = [[55, 62, 67, 71], [56, 62, 64, 71], [57, 64, 69, 72], [57, 62, 66, 74]];
  for (const base of [0, 24]) for (let i = 0; i < 4; i++) { const at = (base + i * 2) * 16, v = PAY[i % 2 ? 2 : 0], last = i === 3; sing(at, v, 2.8, ['p', 'e', 'i'], 1.2); sing(at + 4, i % 2 ? PAY[2] : [55, 62, 67, 74], 4.6, ['d', 'e', 'i'], 1.2); till(at + 11, 1); if (last) sing(at + 24, PAY[3], 6, ['d', 'e', 'i'], 1); }
  // The verse: a trumpet player who has already spent it.
  const V = [[[2, 74, 0.9], [3, 79, 2.4, 77], [6, 78, 0.9], [7, 79, 0.9], [8, 83, 3.4, 81], [12, 79, 2.6]], [[2, 76, 0.9], [3, 80, 2.4, 78], [6, 78, 0.9], [7, 80, 0.9], [8, 83, 3.4], [12, 80, 2.6]], [[2, 76, 0.9], [3, 81, 2.4, 79], [6, 80, 0.9], [7, 81, 0.9], [8, 84, 3.4, 83], [12, 81, 2.6]], [[0, 86, 2.4, 84], [3, 84, 0.9], [4, 81, 1.8], [7, 78, 0.9], [8, 74, 5]], [[0, 84, 2.4], [3, 83, 0.9], [4, 84, 1.8], [7, 88, 0.9], [8, 84, 5, 86]], [[0, 87, 2.4, 86], [3, 86, 0.9], [4, 84, 1.8], [7, 79, 0.9], [8, 75, 5]], [[0, 76, 1.6], [2, 81, 0.9], [4, 84, 1.8], [6, 83, 0.9], [8, 81, 1.8], [10, 79, 0.9], [12, 76, 3]], [[0, 78, 1.6], [2, 81, 0.9], [4, 84, 1.8], [7, 86, 6, 84], [14, 74, 1.6]]];
  V.forEach((n, i) => { tune(growl, 8 + i, n, { g: 1.35, rough: 0.12, pan: 0.15 }); if (i > 3) brass((8 + i) * 16 + 12, up(C[PLAN[8 + i]], 12), 2.6, 0.6); });
  V.slice(0, 4).forEach((n, i) => { for (const b of [24, 28]) tune(growl, b + i, n.filter(([k]) => k > (i % 2 ? -1 : 7)), { g: 0.95, rough: 0.12, pan: -0.25 }); });
  // The middle: hands only, and a whisper going round the canteen.
  for (let b = 16; b < 20; b++) for (const k of [0, 4, 8]) sing(b * 16 + k, [43, 50, 55], k === 8 ? 3 : 1.6, [k === 8 ? 'd' : 'p', 'e', 'i'], 0.65);
  for (const b of [17, 19]) till(b * 16 + 13, 0.8);
  for (let b = 20; b < 24; b++) sing(b * 16, C[PLAN[b]].map((n, i) => n + (b > 21 && !i ? 12 : 0)), 13, ['', 'a', 'e'], 0.5 + (b - 20) * 0.12);
  for (let i = 0; i < 16; i++) snare(23 * 16 + i, 0.12 + (i / 16) * 0.5);
});
