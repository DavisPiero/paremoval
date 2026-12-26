// The company song: our own tune, in the manner of a 1984 film about pest control for ghosts.
// F minor, 115 beats a minute, 32 bars, played by instruments made here.
//   node tools/build-theme.mjs    -> client/public/sounds/theme.mp3
// Prints how long the song is; core/sound.js needs that number to loop it (THEME).
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const RATE = 44100, BPM = 115, BEAT = 60 / BPM, S16 = BEAT / 4, BARS = 32, LEN = BARS * 4 * BEAT, N = Math.round(LEN * RATE), TAU = Math.PI * 2;
let seed = 1984; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, noise = () => rnd() * 2 - 1;
const hz = (n) => 440 * 2 ** ((n - 69) / 12), exp = (t, d) => Math.exp(-t / d), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const track = () => [new Float32Array(N), new Float32Array(N)];
const dry = track(), verb = track(), echo = track(), pumped = track(); // pumped: ducks under the kick

// Puts f(t) into the mix at a time (in sixteenths). Tails run round to the start, so the loop has no seam.
function play(at16, seconds, f, { pan = 0, gain = 1, room = 0, slap = 0, bus = dry } = {}) {
  const from = Math.round(at16 * S16 * RATE), n = Math.round(seconds * RATE), l = Math.cos(((pan + 1) * Math.PI) / 4) * 1.41, r = Math.sin(((pan + 1) * Math.PI) / 4) * 1.41;
  for (let i = 0; i < n; i++) {
    const v = f(i / RATE) * gain, k = (from + i) % N;
    bus[0][k] += v * l; bus[1][k] += v * r;
    if (room) { verb[0][k] += v * l * room; verb[1][k] += v * r * room; }
    if (slap) { echo[0][k] += v * l * slap; echo[1][k] += v * r * slap; }
  }
}
const lowpass = () => { let a = 0, b = 0; return (x, f, q = 0.7) => { const c = 2 * Math.sin((Math.PI * Math.min(f, RATE / 6)) / RATE); a += c * b; const h = x - a - b / q; b += c * h; return a; }; };
const band = () => { let a = 0, b = 0; return (x, f, q) => { const c = 2 * Math.sin((Math.PI * Math.min(f, RATE / 6)) / RATE); a += c * b; const h = x - a - b / q; b += c * h; return b; }; };
const osc = () => { let p = rnd(); return (f) => { p = (p + f / RATE) % 1; return p; }; };
// A saw without the harshness: the corner is rounded.
const saw = () => { let p = rnd(); return (f) => { const d = f / RATE; p += d; if (p >= 1) p -= 1; let v = 2 * p - 1; if (p < d) { const t = p / d; v -= t + t - t * t - 1; } else if (p > 1 - d) { const t = (p - 1) / d; v -= t * t + t + t + 1; } return v; }; };

// ---- The band ----
const kicks = [];
const kick = (at, g = 1) => { const o = osc(); let c = lowpass(); kicks.push(at); play(at, 0.42, (t) => Math.sin(TAU * o(48 + 130 * exp(t, 0.022))) * exp(t, 0.13) * 1.1 + c(noise(), 4200) * exp(t, 0.004) * 0.6, { gain: 0.95 * g }); };
const snare = (at, g = 1) => { const o = osc(), o2 = osc(), h = band(), l = lowpass(); play(at, 0.42, (t) => { const gate = t < 0.2 ? 1 : exp(t - 0.2, 0.018); return ((Math.sin(TAU * o(186 + 60 * exp(t, 0.01))) * 0.6 + Math.sin(TAU * o2(331)) * 0.3) * exp(t, 0.06) + h(noise(), 2300, 0.8) * exp(t, 0.09) * 0.9 + l(noise(), 5200) * (0.35 * exp(t, 0.03) + 0.16 * gate)); }, { gain: 0.62 * g, room: 0.45 }); };
const clap = (at, g = 1) => { const h = band(); play(at, 0.3, (t) => h(noise(), 1500, 1.4) * ([0, 0.011, 0.023].reduce((s, a) => s + (t > a ? exp(t - a, 0.006) : 0), 0) + (t > 0.03 ? exp(t - 0.03, 0.07) : 0)), { gain: 0.5 * g, room: 0.5, pan: 0.15 }); };
const hat = (at, open = false, g = 1) => { const a = band(), b = band(); play(at, open ? 0.3 : 0.07, (t) => { const x = noise(); return (a(x, 7000, 1.4) + b(x, 7300, 3) * 0.6) * exp(t, open ? 0.1 : 0.018); }, { gain: 0.24 * g, pan: 0.3 }); };
const tom = (at, n, g = 1, pan = 0) => { const o = osc(); play(at, 0.5, (t) => Math.sin(TAU * o(hz(n) * (1 + 0.7 * exp(t, 0.04)))) * exp(t, 0.16) + noise() * exp(t, 0.01) * 0.3, { gain: 0.6 * g, room: 0.35, pan }); };
const cowbell = (at, g = 1) => { const a = osc(), b = osc(), f = band(); play(at, 0.25, (t) => f((a(562) < 0.5 ? 1 : -1) + (b(845) < 0.5 ? 1 : -1), 1200, 2) * exp(t, 0.05), { gain: 0.16 * g, pan: -0.45, room: 0.2 }); };
const crash = (at, g = 1) => { const a = band(), b = band(); play(at, 2.4, (t) => { const x = noise(); return (a(x, 5200, 0.8) + b(x, 7200, 2)) * exp(t, 0.6); }, { gain: 0.2 * g, room: 0.4, pan: -0.2 }); };
const bass = (at, n, len, g = 1, snap = 0) => { const a = saw(), b = osc(), f = lowpass(), s = len * S16; play(at, s + 0.06, (t) => { const e = Math.min(1, t * 400) * (t < s ? 1 : exp(t - s, 0.012)); return Math.tanh((f(a(hz(n)) * 0.7 + (b(hz(n)) < 0.42 ? 0.5 : -0.5), 170 + (1500 + snap * 2600) * exp(t, 0.07 + snap * 0.03) * g, 2.6) + Math.sin(TAU * hz(n) * t) * 0.45) * 1.3) * e; }, { gain: 0.42 * g, bus: pumped }); };
const brass = (at, notes, len, g = 1, room = 0.35) => notes.forEach((n, i) => { const os = [saw(), saw(), saw()], f = lowpass(), s = len * S16; play(at, s + 0.14, (t) => { const e = Math.min(1, t / 0.012) * (t < s ? 0.72 + 0.28 * exp(t, 0.1) : exp(t - s, 0.035)), bend = 1 - 0.03 * exp(t, 0.02); return f(os.reduce((v, o, k) => v + o(hz(n) * bend * (1 + (k - 1) * 0.0045)), 0) / 3, 500 + 4200 * Math.min(1, t / 0.03) * (0.45 + 0.55 * exp(t, 0.16)), 1.1) * e; }, { gain: 0.24 * g, pan: (i / (notes.length - 1 || 1) - 0.5) * 0.9, room, slap: 0.12, bus: pumped }); });
const clav = (at, notes, g = 1) => notes.forEach((n) => { const o = saw(), f = band(), l = lowpass(); play(at, 0.16, (t) => (f(o(hz(n)), 1500 + 1600 * exp(t, 0.03), 1.3) * 0.8 + l(o(hz(n)), 900) * 0.15) * Math.min(1, t * 900) * exp(t, 0.045), { gain: 0.2 * g, pan: -0.5, room: 0.12, slap: 0.1 }); });
const lead = (at, n, len, { g = 1, from = n, wobble = 0.006, pan = 0 } = {}) => { const a = saw(), b = saw(), f = lowpass(), s = len * S16; play(at, s + 0.2, (t) => { const v = 1 + wobble * Math.sin(TAU * 5.8 * t) * clamp((t - 0.12) * 5, 0, 1), p = hz(from + (n - from) * clamp(t / 0.07, 0, 1)) * v, e = Math.min(1, t / 0.01) * (t < s ? 1 : exp(t - s, 0.05)); return Math.tanh(f(a(p) + b(p * 1.004) * 0.7, 1100 + 2600 * exp(t, 0.2), 1.8) * 1.2) * e; }, { gain: 0.24 * g, room: 0.4, slap: 0.35, pan }); };
// The ghost: a sine that slides everywhere and never quite sits still.
const ghost = (at, notes, g = 1) => { const total = notes.reduce((s, [, l]) => s + l, 0) * S16; let p = 0, cur = notes[0][0]; play(at, total + 0.5, (t) => { let left = t / S16, n = notes.at(-1)[0]; for (const [m, l] of notes) { if (left < l) { n = m; break; } left -= l; } cur += (n - cur) * 0.00022; p += (hz(cur) * (1 + 0.014 * Math.sin(TAU * 6.1 * t))) / RATE; return (Math.sin(TAU * p) + 0.16 * Math.sin(TAU * 2 * p) + 0.05 * Math.sin(TAU * 3 * p)) * Math.min(1, t * 6) * (t < total ? 1 : exp(t - total, 0.12)); }, { gain: 0.115 * g, room: 0.8, slap: 0.4, pan: 0.25 }); };
const organ = (at, notes, len, g = 1) => notes.forEach((n, i) => { const s = len * S16, os = [0.5, 1, 1.5, 2, 3, 4].map(() => osc()); play(at, s + 0.1, (t) => os.reduce((v, o, k) => v + Math.sin(TAU * o(hz(n) * [0.5, 1, 1.5, 2, 3, 4][k])) * [0.5, 0.6, 0.35, 0.35, 0.2, 0.15][k], 0) * (0.85 + 0.15 * Math.sin(TAU * 6.6 * t)) * Math.min(1, t * 60) * (t < s ? 1 : exp(t - s, 0.03)), { gain: 0.075 * g, room: 0.6, pan: (i - 1) * 0.3 }); });
// The robot choir. A buzz shaped by three moving mouth resonances.
const MOUTH = { a: [760, 1180, 2550], e: [480, 1900, 2560], u: [330, 820, 2300], m: [250, 1000, 2100], l: [380, 1050, 2500] };
const sing = (at, notes, len, [first, vowel, end], g = 1) => notes.forEach((n, i) => {
  const o = saw(), o2 = saw(), fs = [band(), band(), band()], hiss = band(), s = len * S16, start = first === 'p' ? 0.028 : 0;
  play(at, s + 0.08, (t) => {
    const into = first === 'r' ? [330, 1100, 1500] : first === 'm' ? MOUTH.m : first === 'v' ? [280, 1000, 2200] : MOUTH[vowel], a = clamp(t / (first === 'p' ? 0.03 : 0.085), 0, 1), z = end ? clamp((t - s * 0.6) / (s * 0.4), 0, 1) : 0;
    const x = (o(hz(n)) + o2(hz(n) * 1.006)) * (t < start ? 0 : 1) + noise() * 0.06;
    let v = 0; for (let k = 0; k < 3; k++) { const f = (into[k] + (MOUTH[vowel][k] - into[k]) * a) * (1 - z) + (end ? MOUTH[end][k] : 0) * z; v += fs[k](x, f, [6, 9, 10][k]) * [1, 0.75, 0.45][k]; }
    const soft = first === 'm' || first === 'v' ? 0.45 + 0.55 * a : 1;
    return Math.tanh(v * 0.8) * soft * (t < s ? 1 : exp(t - s, 0.02)) * (1 - z * 0.45) + (first === 'p' && t < 0.03 ? hiss(noise(), 1400, 1) * exp(t, 0.008) * 1.4 : 0) + (first === 'v' && t < 0.06 ? hiss(noise(), 3000, 1) * 0.25 : 0);
  }, { gain: 0.2 * g, pan: (i / Math.max(1, notes.length - 1) - 0.5) * 0.8, room: 0.35, slap: 0.2 });
});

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

// ---- The mixing desk ----
const duck = new Float32Array(N).fill(1);
for (const k of kicks) { const a = Math.round(k * S16 * RATE); for (let i = 0; i < 0.16 * RATE; i++) duck[(a + i) % N] = Math.min(duck[(a + i) % N], 0.45 + 0.55 * (i / RATE / 0.16)); }
function plate(x, side) { // runs twice round the loop, so its tail is already there when the song starts
  const out = new Float32Array(N), combs = [1557, 1617, 1491, 1422, 1277, 1356].map((d) => ({ b: new Float32Array(d + side * 23), p: 0, l: 0 })), alls = [225, 556, 441].map((d) => ({ b: new Float32Array(d + side * 11), p: 0 }));
  for (let i = 0; i < N * 2; i++) { const s = x[i % N]; let v = 0; for (const c of combs) { const o = c.b[c.p]; c.l += (o - c.l) * 0.6; c.b[c.p] = s + c.l * 0.83; c.p = (c.p + 1) % c.b.length; v += o; } v /= 6; for (const a of alls) { const o = a.b[a.p], y = o - v * 0.5; a.b[a.p] = v + o * 0.5; a.p = (a.p + 1) % a.b.length; v = y; } out[i % N] = v; }
  return out;
}
const wet = [plate(verb[0], 0), plate(verb[1], 1)], d = Math.round(3 * S16 * RATE), mix = track();
for (let i = 0; i < N; i++) for (let c = 0; c < 2; c++) {
  const bounce = [1, 2, 3].reduce((s, k) => s + echo[(c + k) % 2][(i - d * k + N * 4) % N] * 0.42 ** k, 0);
  mix[c][i] = dry[c][i] + pumped[c][i] * duck[i] + wet[c][i] * 0.62 + bounce;
}
let sum = 0; for (let i = 0; i < N; i++) sum += mix[0][i] ** 2 + mix[1][i] ** 2;
const gain = 0.24 / Math.sqrt(sum / N / 2), PAD = Math.round(0.05 * RATE), out = new Float32Array((N + PAD * 4) * 2);
for (let i = 0; i < N + PAD * 4; i++) for (let c = 0; c < 2; c++) out[i * 2 + c] = Math.tanh(mix[c][(i - PAD + N) % N] * gain * 1.15) * 0.92;
mkdirSync('.cache', { recursive: true });
writeFileSync('.cache/theme.raw', Buffer.from(out.buffer));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(RATE), '-ac', '2', '-i', '.cache/theme.raw', '-c:a', 'libmp3lame', '-b:a', '160k', 'client/public/sounds/theme.mp3']);
rmSync('.cache/theme.raw');
console.log(`${LEN.toFixed(4)} s, ${BARS} bars, peak ${out.reduce((m, v) => Math.max(m, Math.abs(v)), 0).toFixed(2)}, loudness before ${Math.sqrt(sum / N / 2).toFixed(3)}`);
