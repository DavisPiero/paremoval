// The company song: our own tune, in the manner of a 1984 film about pest control for ghosts.
// F minor, 115 beats a minute, 32 bars, played by instruments made here.
//   node tools/build-theme.mjs    -> client/public/sounds/theme.mp3
// Prints how long the song is; core/sound.js needs that number to loop it (THEME).
import { createBand } from './band.mjs';

const BARS = 32, { kick, snare, clap, hat, tom, cowbell, crash, bass, brass, clav, lead, ghost, organ, sing, mixdown } = createBand(BARS);

// ---- The tune ----
const F1 = 29, chord = { Fm: [53, 56, 60, 63], Bb: [53, 58, 62, 65], Db: [53, 56, 61, 65], Eb: [55, 58, 63, 67], C7: [52, 58, 60, 64], Gb: [54, 58, 61, 66] };
const ROOT = { Fm: 0, Bb: 5, Db: -4, Eb: -2, C7: -5, Gb: 1 };
const PLAN = ['Fm', 'Fm', 'Bb', 'Fm', 'Fm', 'Fm', 'Bb', 'Eb', 'Db', 'Eb', 'Fm', 'Fm', 'Db', 'Eb', 'C7', 'C7', 'Fm', 'Fm', 'Gb', 'Gb', 'Fm', 'Fm', 'Gb', 'C7', 'Db', 'Eb', 'Fm', 'Fm', 'Db', 'Eb', 'C7', 'C7'];
const quiet = (b) => b >= 16 && b < 22;
PLAN.forEach((c, b) => {
  const at = b * 16, root = F1 + ROOT[c], hook = (b >= 8 && b < 16) || b >= 24;
  // Drums: a kick that trips over itself, snare on two and four.
  for (const k of quiet(b) ? [0, 10] : [0, 3, 8, 10]) kick(at + k, k === 3 || k === 10 ? 0.8 : 1);
  if (!quiet(b)) for (const k of [4, 12]) { snare(at + k); if (hook) clap(at + k); } else clap(at + 12, 0.7);
  for (let k = 0; k < 16; k += quiet(b) ? 4 : 1) if (k % 2 === 0 || k % 8 === 3 || k % 8 === 7) hat(at + k + (k % 2 ? 0.12 : 0), k === 14 && b % 2 === 1, k % 4 === 2 ? 1 : 0.55);
  if (b < 8 || hook) for (const k of [2, 6, 7, 11, 14]) cowbell(at + k, b < 4 ? 0.9 : 0.55);
  if (b % 8 === 0) crash(at);
  if (b % 8 === 7) [[11, 53, -0.4], [12, 53, -0.4], [13, 48, 0], [14, 48, 0], [15, 43, 0.4]].forEach(([k, n, p]) => tom(at + k, n, 0.9, p));
  // Bass: root, a dead stop, the octave, and a crawl up from below.
  const riff = quiet(b) ? [[0, 0, 5], [6, 0, 1], [8, -2, 3], [12, 3, 1.5], [14, 1, 1.5]] : b % 2 === 0 ? [[0, 0, 1.6], [3, 0, 0.8], [4, 12, 0.8, 1], [6, 10, 1.4], [8, 0, 1.2], [10, 12, 0.7, 1], [11, 0, 0.8], [13, 3, 0.8], [14, 5, 0.8], [15, 6, 0.7]] : [[0, 7, 1.6], [3, 5, 0.8], [4, 12, 0.7, 1], [6, 3, 1.4], [8, 0, 1.8], [11, 12, 0.7, 1], [12, 10, 1], [14, 7, 0.8], [15, -1, 0.8]];
  for (const [k, n, l, s = 0] of riff) bass(at + k, root + n + (root < 27 ? 12 : 0), l, 1, s);
  // Clavinet scratches, from the second four bars on.
  if (b >= 4 && !quiet(b)) for (const [k, g] of [[1, 0.5], [2, 1], [5, 0.7], [7, 0.9], [9, 0.5], [10, 1], [13, 0.8], [15, 0.6]]) clav(at + k, chord[c].slice(1).map((n) => n + 12), g);
  // Brass answers.
  if (b >= 4 && b < 8) { if (b % 2) brass(at + 6, chord[c].map((n) => n + 12), 0.9), brass(at + 9, chord[c].map((n) => n + 12), 2.4, 1.1); else brass(at + 14, chord[c].map((n) => n + 12), 0.8, 0.8); }
  if (hook) { brass(at, chord[c].map((n) => n + 12), 1.2, 0.95); brass(at + 3, chord[c].map((n) => n + 12), 0.8, 0.7); if (b % 2) brass(at + 10, chord[c].map((n) => n + 12), 3.2, 0.9); }
  if (b % 16 === 15) [0, 3, 6, 8, 10, 12].forEach((k, i) => brass(at + k, chord.C7.map((n) => n + 12 + (i > 2 ? 1 : 0) - (i === 5 ? 1 : 0)), i === 5 ? 3 : 1.2, 1.05));
  if (quiet(b)) organ(at, [chord[c][0], chord[c][1], chord[c][2]].map((n) => n + 12), 14);
});
// The question, whistled on a cheap synthesizer. [bar, sixteenth, note, length, slide from]
for (const [b, k, n, l, f] of [[4, 0, 72, 1.6], [4, 3, 75, 0.8], [4, 4, 77, 2.6, 75], [4, 8, 75, 0.8], [4, 10, 72, 2.8], [6, 0, 74, 1.6], [6, 3, 77, 0.8], [6, 4, 80, 2.6, 77], [6, 8, 77, 1.6], [6, 11, 75, 0.8], [6, 12, 72, 3]]) lead(b * 16 + k, n, l, { from: f ?? n });
// The answer, twice: the company's name, then the tune running up the stairs after it.
for (const base of [8, 24]) {
  const last = base === 24;
  for (const [bar, top] of [[0, 0], [4, 0]]) {
    const at = (base + bar) * 16, up = [[53, 60, 65, 68], [53, 61, 65, 70], [55, 63, 67, 72], [53, 60, 65, 68]];
    [[2, 1.6, ['p', 'a']], [4, 1.6, ['r', 'e']], [6, 2.6, ['m', 'u']], [10, 4.5, ['v', 'a', 'l']]].forEach(([k, l, w], i) => sing(at + k, up[i].map((n) => n + top), l, w, 1.15));
    if (bar === 0) for (const [k, n, l, f] of [[32, 77, 1.6], [34, 75, 0.8], [35, 77, 1.6], [38, 80, 2.6, 77], [42, 77, 0.8], [43, 75, 0.8], [44, 72, 3.4], [50, 72, 0.8], [51, 75, 0.8], [52, 77, 3, 75], [56, 82, 1.6, 80], [58, 80, 1.6], [60, 77, 3.4]]) { lead(at + k, n, l, { from: f ?? n }); if (last) lead(at + k, n - 5, l, { from: (f ?? n) - 5, g: 0.55, pan: -0.4 }); }
  }
  if (last) ghost(base * 16 + 64, [[84, 6], [87, 6], [89, 4], [87, 6], [84, 6], [82, 4], [80, 8], [79, 8]], 0.8);
}
// The quiet part: something is in the building.
ghost(16 * 16, [[72, 8], [77, 6], [75, 2], [72, 8], [70, 8], [73, 10], [70, 6], [66, 16]], 1.1);
ghost(20 * 16, [[77, 8], [80, 6], [79, 2], [77, 8], [75, 8], [78, 10], [82, 6], [79, 14]], 1.1);
for (let i = 0; i < 32; i++) if (i > 15) snare(22 * 16 + i, 0.15 + ((i - 16) / 16) * 0.75);

mixdown('client/public/sounds/theme.mp3');
