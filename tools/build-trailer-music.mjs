// The company song, for the trailer: the same tune, the same band, and an orchestra that has seen things.
// 22 bars of 115 beats a minute (45.9 s) and 2 to ring out. The cuts in trailer-shots.mjs sit on these bars.
//   node tools/build-trailer-music.mjs   -> trailer/music.wav
//   0-3 dread, 4-7 it wakes, 8-10 twelve blows, 11 silence, 12-19 the song, 20 the last chord, 21 the joke
import { mkdirSync } from 'node:fs';
import { BEAT, S16, TAU, clamp, createBand, exp, hz } from './band.mjs';

const B = createBand(24), { play, noise, lowpass, band, osc, saw, rnd } = B;
const { kick, snare, clap, hat, tom, cowbell, crash, bass, brass, clav, lead, ghost, sing } = B;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ---- The orchestra ----
// Many players on one note, each a little out. attack and release in seconds.
const strings = (at, notes, len, { g = 1, attack = 0.5, release = 0.6, bright = 1400, swell = 0, shake = 0, room = 0.6 } = {}) => notes.forEach((n, i) => [-1, 1].forEach((side) => {
  const os = Array.from({ length: 5 }, () => [saw(), 1 + (rnd() - 0.5) * 0.011, rnd() * 6]), f = lowpass(), s = len * S16;
  play(at, s + release * 2.5, (t) => { const e = smooth(t / attack) * (t < s ? 1 : exp(t - s, release * 0.45)) * (1 + swell * clamp(t / s, 0, 1)) * (shake ? 0.6 + 0.4 * Math.sin(TAU * shake * t) : 1); return f(os.reduce((v, [o, d, p]) => v + o(hz(n) * d * (1 + 0.003 * Math.sin(5 * t + p))), 0) / 5, bright * (0.5 + 0.5 * smooth(t / (attack * 2))) * (1 + swell * clamp(t / s, 0, 1)), 0.8) * e; }, { gain: 0.17 * g, pan: side * (0.35 + 0.4 * (i / notes.length)), room });
}));
// Short, dug-in bows: what makes it run.
const dig = (at, notes, g = 1) => notes.forEach((n, i) => { const a = saw(), b = saw(), f = lowpass(), bow = band(); play(at, 0.3, (t) => (f(a(hz(n)) + b(hz(n) * 1.007), 700 + 3200 * exp(t, 0.05), 1.2) * 0.5 + bow(noise(), 3200, 1) * 0.12 * exp(t, 0.02)) * Math.min(1, t * 160) * exp(t, 0.075), { gain: 0.36 * g, pan: i % 2 ? 0.4 : -0.4, room: 0.3 }); });
// The low brass that makes a cinema seat move.
const braam = (at, n, len, g = 1) => { const os = [0.5, 1, 1.003, 1.5, 2, 2.006].map((m) => [saw(), m]), f = lowpass(), s = len * S16, sub = osc(); play(at, s + 1, (t) => { const e = Math.min(1, t / 0.03) * (t < s ? 1 : exp(t - s, 0.28)), open = 180 + 2600 * exp(t, 0.5) * Math.min(1, t / 0.05); return (Math.tanh(f(os.reduce((v, [o, m]) => v + o(hz(n) * m * (1 - 0.012 * exp(t, 0.06))), 0) / 3, open, 1.3) * 2.4) * 0.6 + Math.sin(TAU * sub(hz(n) * 0.5)) * 0.5) * e; }, { gain: 0.5 * g, room: 0.5 }); };
// A drum as big as a door, hit with both hands.
const taiko = (at, g = 1, pan = 0, n = 33) => { const o = osc(), skin = lowpass(), stick = band(); play(at, 1.3, (t) => Math.sin(TAU * o(hz(n) * (1 + 0.9 * exp(t, 0.035)))) * exp(t, 0.26) + skin(noise(), 900) * exp(t, 0.05) * 0.9 + stick(noise(), 2400, 0.9) * exp(t, 0.008) * 0.5, { gain: 0.72 * g, room: 0.55, pan }); };
// Everything stops the air for a moment: the floor drops, the roof comes after.
const impact = (at, g = 1) => { const o = osc(), l = lowpass(), h = band(); play(at, 3, (t) => Math.tanh((Math.sin(TAU * o(28 + 62 * exp(t, 0.12))) * exp(t, 0.6) * 1.3 + l(noise(), 200 + 5200 * exp(t, 0.06)) * exp(t, 0.2)) * 1.3) + h(noise(), 4200, 0.7) * exp(t, 0.5) * 0.1, { gain: 0.72 * g, room: 0.7 }); };
// Air being pulled in: ends exactly at `at`.
const riser = (at, len, g = 1) => { const f = band(), o = osc(), o2 = saw(), l = lowpass(), s = len * S16; play(at - len, s, (t) => { const k = t / s; return (f(noise(), 300 + 5200 * k * k, 1.6) * 0.8 + Math.sin(TAU * o(hz(41 + 24 * k * k))) * 0.12 + l(o2(hz(41 + 24 * k * k)), 400 + 2600 * k) * 0.2) * k ** 2.4 * Math.min(1, (s - t) * 60); }, { gain: 0.6 * g, room: 0.3 }); };
// A lamp dying: a clank, a buzz that gives up.
const lampOut = (at, pan, n, g = 1) => { const a = band(), b = band(), o = osc(); play(at, 1.1, (t) => (a(noise(), 900, 9) * 0.9 + b(noise(), 2350, 14) * 0.6) * exp(t, 0.09) + Math.sin(TAU * o(hz(n) * (1 + 0.8 * exp(t, 0.02)))) * exp(t, 0.2) * 0.9 + (o(100) < 0.2 ? 0.12 : 0) * exp(t, 0.12), { gain: 0.6 * g, pan, room: 0.9 }); };
const choir = (at, notes, len, g = 1, { attack = 0.35, vowel = [730, 1150, 2600] } = {}) => notes.forEach((n, i) => { const os = Array.from({ length: 4 }, () => [saw(), 1 + (rnd() - 0.5) * 0.014, rnd() * 6]), fs = [band(), band(), band()], s = len * S16; play(at, s + 0.9, (t) => { const x = os.reduce((v, [o, d, p]) => v + o(hz(n) * d * (1 + 0.006 * Math.sin(5.4 * t + p))), 0) / 3 + noise() * 0.03; return (fs[0](x, vowel[0], 5) + fs[1](x, vowel[1], 7) * 0.7 + fs[2](x, vowel[2], 8) * 0.4) * smooth(t / attack) * (t < s ? 1 : exp(t - s, 0.3)); }, { gain: 0.17 * g, pan: (i / Math.max(1, notes.length - 1) - 0.5) * 1.3, room: 0.9 }); });
const heart = (at, g = 1) => [[0, 1], [2.2, 0.7]].forEach(([k, v]) => { const o = osc(); play(at + k, 0.5, (t) => Math.sin(TAU * o(40 + 26 * exp(t, 0.03))) * exp(t, 0.09), { gain: 0.8 * g * v, room: 0.15 }); });

// ---- 0-3: something is in the building ----
strings(0, [29, 41], 62, { g: 1.1, attack: 3, bright: 320, release: 0.5, room: 0.4 });
strings(16, [65, 66], 44, { g: 0.2, attack: 3, bright: 2200, shake: 6.5 });
for (const b of [0, 1, 2]) heart(b * 16, 0.9);
// The question from the song, whistled slowly by nobody.
ghost(4, [[72, 6], [75, 2], [77, 8], [75, 4], [72, 12]], 1.5);
ghost(38, [[74, 4], [77, 2], [80, 6], [77, 4]], 1.2);
[[48, -0.7, 41], [52, 0.6, 40], [56, -0.3, 39], [60, 0.1, 36]].forEach(([k, p, n], i) => lampOut(k, p, n, 0.8 + i * 0.12));

// ---- 4-7: somebody has to get rid of it ----
const LOW = [['Fm', 29, [53, 56, 60]], ['Db', 25, [53, 56, 61]], ['Bb', 34, [53, 58, 62]], ['C', 24, [52, 55, 60]]];
impact(64, 0.7);
LOW.forEach(([, root, notes], i) => {
  const at = 64 + i * 16; braam(at, root + 12, 7, 0.55 + i * 0.1); taiko(at, 0.9); taiko(at + 6, 0.45, -0.3, 36); taiko(at + 10, 0.7, 0.3); if (i > 1) { taiko(at + 13, 0.5, -0.4, 38); taiko(at + 14, 0.6, 0.4, 38); }
  strings(at, notes, 15, { g: 0.55 + i * 0.12, attack: 0.5, bright: 1100 + i * 350, swell: 0.4 }); choir(at + 8, notes.map((n) => n + 12), 7, 0.3 + i * 0.16);
  for (let k = 0; k < 16; k += 2) dig(at + k, [root + 24 + [0, 0, 7, 0, 3, 0, 7, 5][k / 2]], 0.3 + i * 0.1 + (k % 8 === 0 ? 0.15 : 0));
});
// The question again, in low brass, at half the speed: grand, and a bit sorry for itself.
for (const [k, n, l] of [[64, 60, 3], [68, 63, 2], [70, 65, 6], [78, 63, 2], [80, 60, 9], [96, 62, 3], [100, 65, 2], [102, 68, 6], [110, 65, 2], [112, 64, 12]]) brass(k, [n - 12, n], l, 0.85, 0.7);
riser(128, 14, 0.7);

// ---- 8-10: twelve places, a blow each ----
const UP = [[41, 53], [41, 56], [41, 58], [41, 59], [42, 60], [42, 61], [42, 63], [42, 65], [43, 67], [44, 68], [46, 70], [48, 72]];
UP.forEach(([root, top], i) => {
  const at = 128 + i * 4, k = i / 11; impact(at, 0.42 + k * 0.3); taiko(at, 0.8 + k * 0.3, i % 2 ? 0.3 : -0.3); taiko(at + 2, 0.3 + k * 0.5, i % 2 ? -0.4 : 0.4, 38); if (i > 7) { taiko(at + 1, 0.4, 0.2, 40); taiko(at + 3, 0.5, -0.2, 40); }
  brass(at, [root, root + 12, top, top + 3], 1.1, 0.55 + k * 0.5, 0.5); for (let j = 0; j < 4; j++) dig(at + j, [root + 12 + [0, 7, 3, 7][j], root + 24 + [0, 7, 3, 7][j]], 0.45 + k * 0.45);
  if (i > 3) snare(at, 0.3 + k * 0.4);
});
for (let i = 0; i < 16; i++) snare(160 + i, 0.12 + (i / 15) * 0.7);
strings(144, [77, 80, 84], 31, { g: 0.5, attack: 1.8, release: 0.03, bright: 3400, swell: 1, shake: 11 }); choir(144, [65, 68, 72], 31, 0.7, { attack: 1.6 });
riser(176, 40, 1.1);

// ---- 11: nothing. (The scare on its last beat is in the edit.) ----
ghost(182, [[78, 5]], 0.35);

// ---- 12-19: the song, as loud as it always sounded in their heads ----
const chord = { Fm: [53, 56, 60, 63], Db: [53, 56, 61, 65], Eb: [55, 58, 63, 67], C7: [52, 58, 60, 64] }, ROOT = { Fm: 29, Db: 25, Eb: 27, C7: 24 }, PLAN = ['Db', 'Eb', 'Fm', 'Fm', 'Db', 'Eb', 'C7', 'C7'];
PLAN.forEach((c, i) => {
  const at = 192 + i * 16, notes = chord[c], root = ROOT[c], late = i >= 4;
  for (const k of [0, 3, 8, 10]) kick(at + k, k === 3 || k === 10 ? 0.85 : 1.1); for (const k of [4, 12]) { snare(at + k, 1.1); clap(at + k); }
  for (let k = 0; k < 16; k++) if (k % 2 === 0 || late) hat(at + k + (k % 2 ? 0.1 : 0), k === 14 && i % 2 === 1, k % 4 === 2 ? 1 : 0.5); if (!late) for (const k of [2, 6, 7, 11, 14]) cowbell(at + k, 0.5);
  if (i % 2 === 0) crash(at, 1.2); if (i % 4 === 0) impact(at, 1); taiko(at, 0.9); taiko(at + 8, 0.6, 0.3); if (late) { taiko(at + 6, 0.5, -0.3, 38); taiko(at + 11, 0.5, 0.3, 38); taiko(at + 14, 0.6, -0.2, 36); }
  for (const [k, n, l, s = 0] of i % 2 === 0 ? [[0, 0, 1.6], [3, 0, 0.8], [4, 12, 0.8, 1], [6, 10, 1.4], [8, 0, 1.2], [10, 12, 0.7, 1], [11, 0, 0.8], [13, 3, 0.8], [14, 5, 0.8], [15, 6, 0.7]] : [[0, 7, 1.6], [3, 5, 0.8], [4, 12, 0.7, 1], [6, 3, 1.4], [8, 0, 1.8], [11, 12, 0.7, 1], [12, 10, 1], [14, 7, 0.8], [15, -1, 0.8]]) bass(at + k, root + 12 + n - (root > 26 ? 12 : 0) * 0, l, 1, s);
  for (const [k, g] of [[1, 0.5], [2, 1], [5, 0.7], [7, 0.9], [9, 0.5], [10, 1], [13, 0.8], [15, 0.6]]) clav(at + k, notes.slice(1).map((n) => n + 12), g * 0.7);
  brass(at, notes.map((n) => n + 12), 1.4, 1.1, 0.5); brass(at + 3, notes.map((n) => n + 12), 0.9, 0.85, 0.5); if (i % 2) brass(at + 10, notes.map((n) => n + 12), 3.4, 1, 0.5); braam(at, root + 12, late ? 6 : 3, late ? 0.42 : 0.3);
  strings(at, notes.map((n) => n + 12), 15, { g: 0.42 + (late ? 0.2 : 0), attack: 0.06, bright: 2600, release: 0.15 }); for (let k = 0; k < 16; k += late ? 1 : 2) dig(at + k, [notes[[0, 2, 1, 2][k % 4]] + 12], late ? 0.5 : 0.4);
  if (late) choir(at, notes.map((n) => n + 12), 15, 0.75, { attack: 0.08 });
});
for (const bar of [12, 16]) { // the name
  const at = bar * 16, up = [[53, 60, 65, 68], [53, 61, 65, 70], [55, 63, 67, 72], [53, 60, 65, 68]];
  [[2, 1.6, ['p', 'a']], [4, 1.6, ['r', 'e']], [6, 2.6, ['m', 'u']], [10, 4.5, ['v', 'a', 'l']]].forEach(([k, l, w], i) => sing(at + k, up[i], l, w, 1.5));
}
for (const [k, n, l, f] of [[32, 77, 1.6], [34, 75, 0.8], [35, 77, 1.6], [38, 80, 2.6, 77], [42, 77, 0.8], [43, 75, 0.8], [44, 72, 3.4], [50, 72, 0.8], [51, 75, 0.8], [52, 77, 3, 75], [56, 82, 1.6, 80], [58, 80, 1.6], [60, 77, 3.4]]) for (const [o, g, p] of [[0, 1.15, 0], [-5, 0.6, -0.4], [-12, 0.5, 0.4]]) lead(192 + k, n + o, l, { from: (f ?? n) + o, g, pan: p });
for (const [k, n, l] of [[80, 79, 3], [84, 82, 3], [88, 87, 6], [96, 84, 3], [100, 88, 3], [104, 91, 5]]) for (const o of [0, -12]) lead(192 + k, n + o, l, { g: o ? 0.5 : 0.85, from: n + o - 2 });
[0, 3, 6, 8].forEach((k, i) => brass(19 * 16 + k, chord.C7.map((n) => n + 12 + (i > 2 ? 1 : 0)), 1.2, 1.15, 0.5));
[[8, 53, -0.4], [9, 53, 0.4], [10, 48, -0.2], [11, 43, 0.2]].forEach(([k, n, p]) => tom(19 * 16 + k, n, 1.1, p));
riser(20 * 16, 14, 0.8);

// ---- 20: the logo. 21: the joke ----
impact(320, 1.25); taiko(320, 1.2); kick(320, 1.2); crash(320, 1.5); braam(320, 41, 12, 0.9);
brass(320, [53, 60, 65, 68, 72], 9, 1.2, 0.8); strings(320, [53, 60, 65, 68, 77], 12, { g: 0.8, attack: 0.04, bright: 2800, release: 0.9 }); choir(320, [53, 60, 65, 68, 72], 11, 1, { attack: 0.05 }); bass(320, 29, 10, 1.1);
ghost(342, [[72, 3], [75, 1], [77, 4], [72, 5]], 1); cowbell(358, 1.6); clav(358, [65, 72], 1.2);

// The silence is a real one; after it the song comes in louder than everything before it.
const RIDE = [[0, 1.05], [4, 1], [8, 0.8], [10.95, 0.85], [11.02, 0.4], [11.25, 0.05], [11.98, 0.05], [12, 1.5], [13, 1.75], [16, 1.4], [17, 1.6], [19.9, 1.6], [20, 1.25], [21, 1.6], [24, 1.6]];
const ride = (t) => { const b = t / (BEAT * 4), i = Math.max(1, RIDE.findIndex(([at]) => at > b)), [a, x] = RIDE[i - 1], [z, y] = RIDE[i]; return x + (y - x) * clamp((b - a) / (z - a), 0, 1); };
mkdirSync('trailer', { recursive: true });
B.mixdown('trailer/music.wav', { level: 0.2, ride, how: ['-af', 'atrim=start=0.05,asetpts=N/SR/TB', '-c:a', 'pcm_s16le'] });
console.log(`a bar is ${(BEAT * 4).toFixed(4)} s`);
