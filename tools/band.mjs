// The band that plays the company song: every instrument is made here, out of sines, saws and noise.
// Used by build-theme.mjs (the song) and build-trailer-music.mjs (its big version).
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

export const RATE = 44100, BPM = 115, BEAT = 60 / BPM, S16 = BEAT / 4, TAU = Math.PI * 2;
export const hz = (n) => 440 * 2 ** ((n - 69) / 12), exp = (t, d) => Math.exp(-t / d), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// A song of so many bars, played round and round: what rings on past the end comes in at the start.
export function createBand(bars) {
  const LEN = bars * 4 * BEAT, N = Math.round(LEN * RATE);
  let seed = 1984; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, noise = () => rnd() * 2 - 1;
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

  // level: how loud on the whole. ride: a hand on the fader, by the second. how: what ffmpeg makes of it.
  function mixdown(file, { level = 0.24, ride = () => 1, how = ['-c:a', 'libmp3lame', '-b:a', '160k'] } = {}) {
    const raw = `.cache/${Date.now()}.raw`;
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
    const gain = level / Math.sqrt(sum / N / 2), PAD = Math.round(0.05 * RATE), out = new Float32Array((N + PAD * 4) * 2);
    for (let i = 0; i < N + PAD * 4; i++) for (let c = 0; c < 2; c++) out[i * 2 + c] = Math.tanh(mix[c][(i - PAD + N) % N] * gain * 1.15 * ride(i / RATE - 0.05)) * 0.92;
    mkdirSync('.cache', { recursive: true });
    writeFileSync(raw, Buffer.from(out.buffer));
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(RATE), '-ac', '2', '-i', raw, ...how, file]);
    rmSync(raw);
    console.log(`${LEN.toFixed(4)} s, ${bars} bars, peak ${out.reduce((m, v) => Math.max(m, Math.abs(v)), 0).toFixed(2)}, loudness before ${Math.sqrt(sum / N / 2).toFixed(3)}`);
  }
  return { LEN, N, dry, verb, echo, pumped, rnd, noise, play, lowpass, band, osc, saw, kick, snare, clap, hat, tom, cowbell, crash, bass, brass, clav, lead, ghost, organ, sing, mixdown };
}
