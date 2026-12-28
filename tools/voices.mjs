// Sounds that are made, not recorded: throats, clicks, joints, bubbles, bells, sirens. build-sounds.mjs
// lays them over recordings of real animals. All of it is our own. Every maker takes (options, seed) and
// gives back samples at 44100 a second; the same seed is always the same sound.
const RATE = 44100, TAU = Math.PI * 2;
const dice = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const run = (list, t) => { if (typeof list === 'number') return list; let k = 1; while (k < list.length - 1 && t > list[k][0]) k++; if (list.length < 2) return list[0][1]; const [a, u] = list[k - 1], [b, v] = list[k]; return u + (v - u) * Math.min(1, Math.max(0, (t - a) / (b - a))); };
// Where a mouth resonates (Hz), by vowel.
const MOUTH = { a: [750, 1200, 2600, 3500], o: [450, 800, 2500, 3400], u: [320, 700, 2300, 3300], i: [290, 2200, 3000, 3600], e: [480, 1850, 2550, 3500], y: [700, 1700, 2500, 3500], r: [450, 1250, 1650, 3300], m: [250, 1050, 2200, 3000] };
const WIDE = [80, 110, 160, 230], LOUD = [1, 0.75, 0.42, 0.25];

// A throat. f: [[s, Hz], ...] how the pitch runs. mouth: vowels it goes through, in order. size: 1 a grown human, 0.7 something
// much bigger, 1.6 much smaller. rough 0..1: the cords no longer close evenly (a growl, a scream that breaks).
// air 0..1: breath in it, 1 is a whisper. loud: [[s, 0..1], ...]. beat: syllables a second. shake: a trembling voice.
export function throat({ len = 2, f = [[0, 120]], mouth = 'a', size = 1, rough = 0.3, air = 0.15, loud, beat = 0, shake = 0.02 }, seed = 1) {
  const r = dice(seed), n = Math.round(len * RATE), out = new Float32Array(n), z = MOUTH.a.map(() => [0, 0]);
  const words = beat ? Array.from({ length: Math.ceil(len * beat) + 2 }, () => ({ v: mouth[Math.floor(r() * mouth.length)], g: r() < 0.14 ? 0 : 0.45 + r() * 0.55, up: 0.88 + r() * 0.26 })) : null, scale = 0.94 + r() * 0.12;
  let phase = 0, cycle = 0, strong = 1, off = 0, wander = 0, grit = 0, slow = 0, a = [], tilt = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE, w = words?.[Math.floor(t * beat)], part = words ? (t * beat) % 1 : 0;
    if (i % 64 === 0) { // the mouth moves slowly: often enough
      wander += (r() - 0.5) * 0.09 - wander * 0.05; grit = 28 + 45 * (0.5 + 0.5 * Math.sin(t * 9 + seed)) + wander * 60;
      let from, to, k;
      if (words) { from = MOUTH[w.v]; to = MOUTH[words[Math.floor(t * beat) + 1].v]; k = Math.max(0, part * 2 - 1); } else { const u = Math.min(0.9999, t / len) * Math.max(1, mouth.length - 1); from = MOUTH[mouth[Math.floor(u)]]; to = MOUTH[mouth[Math.min(mouth.length - 1, Math.floor(u) + 1)]]; k = u % 1; }
      a = from.map((v, j) => { const hz = Math.min(15000, (v + (to[j] - v) * k) * size * scale), q = Math.exp((-Math.PI * WIDE[j] * (1 + air) * Math.sqrt(size)) / RATE); return [2 * q * Math.cos((TAU * hz) / RATE), -q * q, (1 - q) * 2 * LOUD[j]]; });
    }
    const hz = run(f, t) * scale * (w ? w.up * (1.08 - part * 0.2) : 1) * (1 + wander * (0.4 + rough) + shake * Math.sin(t * TAU * 5.6 + seed) + off);
    phase += hz / RATE;
    if (phase >= 1) { phase -= 1; cycle++; off = (r() - 0.5) * 0.12 * rough; strong = (1 - rough * 0.55 * (cycle % 2) - rough * 0.3 * (cycle % 3 === 0)) * (1 - r() * 0.35 * rough); }
    // The cords open slowly and snap shut: the snap is where the edge of a voice comes from.
    const open = 0.62, g = phase < open ? Math.sin((Math.PI * phase) / open / 1.35) ** 2 : 0, d = (g - tilt) * 14; tilt = g;
    const hiss = (r() * 2 - 1) * (0.25 + 0.75 * g);
    let v = (d * (1 - air) + hiss * air * 0.9) * strong;
    slow += (r() - 0.5 - slow) * 0.002; v *= 1 - rough * 0.6 * (0.5 + 0.5 * Math.sin(TAU * grit * t + slow * 40));
    let s = 0; for (let j = 0; j < 4; j++) { const y = v * a[j][2] + a[j][0] * z[j][0] + a[j][1] * z[j][1]; z[j][1] = z[j][0]; z[j][0] = y; s += j % 2 ? -y : y; }
    const env = loud ? run(loud, t) : Math.min(1, t / 0.06) * Math.min(1, (len - t) / Math.min(0.5, len * 0.4));
    out[i] = Math.tanh(s * (1.5 + rough * 4)) * env * (w ? w.g * Math.sin(Math.PI * Math.min(1, part * 1.25)) ** 0.7 : 1);
  }
  return out;
}
// Something struck: tones that ring and die. hz: [[Hz, s to die, how loud], ...].
function strike(out, at, hz, gain) { for (const [f, die, g] of hz) { const n = Math.min(out.length - at, Math.round(die * 5 * RATE)), k = Math.exp(-1 / (die * RATE)); let e = g * gain; const w = (TAU * f) / RATE; for (let i = 0; i < n; i++) { out[at + i] += Math.sin(w * i) * e * Math.min(1, i / 20); e *= k; } } }
const burst = (out, at, n, gain, r, dark = 0.5) => { let l = 0; for (let i = 0; i < n && at + i < out.length; i++) { l += (r() * 2 - 1 - l) * dark; out[at + i] += l * gain * (1 - i / n) ** 2; } };
// The same without a note in it: a grain of noise with the colour of what was hit (hz), wide enough that nobody could sing it.
// Anything of a monster's that knocks, clicks or pops is made with this: tones in a row are a xylophone, however short.
function tick(out, at, hz, die, gain, r) { const f = 2 * Math.sin((Math.PI * Math.min(hz, 7000)) / RATE), n = Math.min(out.length - at, Math.round(die * 6 * RATE)), k = Math.exp(-1 / (die * RATE)); let lo = 0, band = 0, e = gain * 1.1; for (let i = 0; i < n; i++) { const hi = (r() * 2 - 1) * e - lo - 1.5 * band; band += f * hi; lo += f * band; out[at + i] += band * 1.6; e *= k; } }
// Clicks, as a bat finds its way. rate: [[s, clicks a second], ...].
export function clicks({ len = 2, rate = [[0, 6], [2, 40]], hz = 2600, dry = 0.004 }, seed = 1) {
  const r = dice(seed), out = new Float32Array(Math.round(len * RATE));
  for (let t = 0.02; t < len - 0.05;) { const at = Math.round(t * RATE), f = hz * (0.7 + r() * 0.6), g = 0.5 + r() * 0.5; tick(out, at, f, dry * 0.8, g, r); tick(out, at, f * 0.42, dry * 1.2, g * 0.5, r); burst(out, at, 60, 0.6 * g, r, 0.9); t += (1 / run(rate, t)) * (0.8 + r() * 0.4); }
  return out;
}
// Bubbles and slime: each a small gulp that slides up as it bursts. ragged: many of them, and none may be a note.
export function wet({ len = 1.8, many = 40, hz = 420, ragged = false }, seed = 1) {
  const r = dice(seed), out = new Float32Array(Math.round(len * RATE));
  for (let i = 0; i < many; i++) {
    let slip = 0; const at = Math.round(r() ** 0.8 * (len - 0.15) * RATE), f = hz * (0.4 + r() * r() * 3.2), n = Math.round((0.018 + r() * 0.07) * RATE), g = 0.2 + r() * 0.8; let p = 0;
    for (let k = 0; k < n && at + k < out.length; k++) { const u = k / n; if (ragged) slip += (r() - 0.5) * 0.5 - slip * 0.004; p += (TAU * f * (1 + u * u * 1.4)) / RATE + slip * 0.05; out[at + k] += Math.sin(p) * g * Math.sin(Math.PI * u) ** 0.6 * (1 - u * 0.5); }
    burst(out, at, Math.round(n * 0.3), g * 0.35, r, 0.35);
  }
  return out;
}
// Air being dragged through something: in, out, in. how: [[s, 0..1], ...]
export function rasp({ len = 2, how, hz = 900, wide = 0.5, flutter = 22, deep = 0.5 }, seed = 1) {
  const r = dice(seed), out = new Float32Array(Math.round(len * RATE)); let lo = 0, band = 0, f = hz;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE; if (i % 256 === 0) f = hz * (0.75 + 0.5 * run(how, t)) * (0.95 + r() * 0.1);
    const k = 2 * Math.sin((Math.PI * f) / RATE), hi = r() * 2 - 1 - lo - wide * band; band += k * hi; lo += k * band;
    out[i] = band * run(how, t) * (1 - deep * (0.5 + 0.5 * Math.sin(TAU * flutter * t + Math.sin(t * 17) * 2)));
  }
  return out;
}
// A horn the size of a door. f: how the pitch runs.
export function horn({ len = 2.4, f = [[0, 60], [0.2, 74], [2, 72], [2.4, 40]], apart = 1.006 }, seed = 1) {
  const r = dice(seed), out = new Float32Array(Math.round(len * RATE)), p = [0, 0.3, 0.6], tune = [1, apart, 1.498]; let l = 0, b = 0;
  for (let i = 0; i < out.length; i++) { const t = i / RATE, hz = run(f, t); let v = 0; for (let j = 0; j < 3; j++) { p[j] = (p[j] + (hz * tune[j]) / RATE) % 1; v += (p[j] * 2 - 1) * (j === 2 ? 0.5 : 1); } v = Math.tanh(v * 2.2 + (r() - 0.5) * 0.5); l += (v - l) * 0.16; b += (l - b) * 0.004; out[i] = (l - b) * Math.min(1, t / 0.05) * Math.min(1, (len - t) / 0.25); }
  return out;
}
// A siren with a motor in it: a wheel with holes, turning in its own wind. A loop of whole turns, so it has no seam.
export function siren({ len = 6, low = 300, high = 620, waves = 1 }) {
  const n = Math.round(len * RATE), hz = (i) => low + (high - low) * (0.5 - 0.5 * Math.cos((TAU * waves * i) / n)) ** 0.7, out = new Float32Array(n);
  let turns = 0; for (let i = 0; i < n; i++) turns += hz(i) / RATE; const fix = Math.round(turns) / turns; let p = 0;
  for (let i = 0; i < n; i++) { p += (hz(i) * fix) / RATE; let v = 0; for (let h = 1; h < 14; h++) v += (Math.sin(TAU * p * h) + (h % 2 ? 0.5 * Math.sin(TAU * p * h * 2) : 0)) / h ** 1.05; out[i] = Math.tanh(v * 0.9) * (0.75 + 0.25 * ((hz(i) - low) / (high - low))); }
  return out;
}
// Bells, tubes and beeps: hits: [[s, gain], ...], tones as in strike.
export function chime({ len = 2, hits = [[0, 1]], tones = [[880, 0.5, 1]], spread = 0 }, seed = 1) { const r = dice(seed), out = new Float32Array(Math.round(len * RATE)); for (const [t, g] of hits) { const k = 1 + (r() - 0.5) * spread; strike(out, Math.round(t * RATE) + 1, tones.map(([f, d, v]) => [f * k, d, v]), g * 0.6); } return out; }
export function beep({ len = 3, hz = 980 }) { return Float32Array.from({ length: Math.round(len * RATE) }, (_, i) => 0.5 * Math.sin((TAU * hz * i) / RATE) * Math.min(1, i / 400)); }
// Two hands, slowly.
export function clap({ len = 4, times = [0.05, 0.95, 1.8, 2.55, 3.2] }, seed = 1) { const r = dice(seed), out = new Float32Array(Math.round(len * RATE)); for (const t of times) for (const [d, g] of [[0, 1], [0.011, 0.7], [0.019, 0.5]]) { const at = Math.round((t + d) * RATE); burst(out, at, 700, g, r, 0.45); strike(out, at, [[950 + r() * 200, 0.006, 0.5]], g); } return out; }
// Weight going by underneath: a train, or something as big.
export function rumble({ len = 6, hz = 60, how, knocks = 0 }, seed = 1) {
  const r = dice(seed), out = new Float32Array(Math.round(len * RATE)); let a = 0, b = 0; const k = (TAU * hz) / RATE;
  for (let i = 0; i < out.length; i++) { const t = i / RATE; a += (r() * 2 - 1 - a) * k; b += (a - b) * k; const beat = knocks ? 1 + 1.6 * Math.max(0, Math.sin(TAU * knocks * t)) ** 12 + 1.2 * Math.max(0, Math.sin(TAU * knocks * t + 0.9)) ** 12 : 1; out[i] = b * 30 * run(how, t) * beat; }
  return out;
}
// Cuts a sound into a broken tape: pieces of it again and again, and holes.
export function stutter(x, seed = 1, least = 0.03) {
  const r = dice(seed), out = new Float32Array(x.length); let i = 0;
  while (i < x.length) { const n = Math.round((least + r() * 0.13) * RATE), again = r() < 0.45 ? 1 + Math.floor(r() * 3) : 0, hole = r() < 0.16; const from = i; for (let k = 0; k <= again && i < x.length; k++) for (let j = 0; j < n && i < x.length; j++, i++) out[i] = hole ? 0 : x[Math.min(x.length - 1, from + j)] * Math.min(1, j / 60, (n - j) / 60); }
  return out;
}
// A roar: air driven through a windpipe as long as the animal is big. long: cm from the cords to the lips (a man 17, a lion 45).
// f: how the pitch runs, loud: how the strength runs. jaw: [[s, how far open 0..1, where the tongue sits 0..1], ...]. tear 0..1: the cords
// stop agreeing (every other beat fails, two pitches at once). growl: a second pair of cords, lower down, at a part of the pitch: [share of
// the pitch, 0..1]. air: breath. ha: beats a second that it comes in, for one who laughs. sub 0..1: what you feel in the floor.
export function roar({ len = 3, long = 40, f, loud, jaw = [[0, 0.3, 0.5], [0.3, 1, 0.35], [2, 0.8, 0.4], [3, 0.2, 0.6]], tear = 0.6, growl = [0.34, 0.6], air = 0.25, ha = 0, sub = 0.5 }, seed = 1) {
  const r = dice(seed), n = Math.round(len * RATE), out = new Float32Array(n), N = Math.max(8, Math.round((long * (0.96 + r() * 0.08)) / 0.79)), A = new Float64Array(N), k = new Float64Array(N), R = new Float64Array(N + 1), L = new Float64Array(N + 1), pitch = 0.95 + r() * 0.1, soft = 1 - Math.exp((-TAU * Math.min(3200, 950 * Math.sqrt(40 / long))) / RATE);
  const at = (list, t, j) => run(list.map((p) => [p[0], p[j]]), t);
  let p = 0, p2 = 0, q = 0, s = 0, off = 0, even = 0, gain = 1, wander = 0, lipO = 0, dc = 0, dull = 0, choke = Math.round(N * 0.5);
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    if (i % 48 === 0) { // the shape of the tube: narrow at the cords, a tongue somewhere, a jaw at the end
      wander += (r() - 0.5) * 0.12 - wander * 0.04; const open = at(jaw, t, 1) * (1 + 0.15 * wander), tongue = at(jaw, t, 2); let least = 9;
      for (let j = 0; j < N; j++) { const u = j / (N - 1), hump = Math.exp(-(((u - tongue) / 0.13) ** 2)); A[j] = 0.35 + 1.5 * Math.min(1, u * 4) + Math.max(0, u - 0.45) * 7 * open - hump * (1.35 - open * 0.5); A[j] = Math.max(0.14, A[j]); if (u > 0.2 && u < 0.95 && A[j] < least) { least = A[j]; choke = j; } }
      A[N - 1] = Math.max(0.1, A[N - 1] * (0.25 + open)); for (let j = 1; j < N; j++) k[j] = (A[j - 1] - A[j]) / (A[j - 1] + A[j]);
    }
    const beat = ha ? Math.max(0, Math.sin(Math.PI * ((t * ha) % 1) ** 0.7)) ** 0.8 : 1, force = run(loud, t) * beat, hz = run(f, t) * pitch * (1 + wander * 0.35 * (0.3 + tear) + off + (ha ? 0.18 * (beat - 0.5) : 0.02 * Math.sin(t * 33)));
    p += hz / RATE; if (p >= 1) { p -= 1; even ^= 1; off = (r() - 0.5) * 0.16 * tear; gain = (even ? 1 : 1 - tear * 0.65) * (1 - r() * 0.45 * tear); }
    p2 = (p2 + (hz * (1.41 + 0.05 * wander)) / RATE) % 1; q = (q + (hz * growl[0]) / RATE) % 1; s = (s + Math.min(62, Math.max(31, hz * 0.5)) / RATE) % 1;
    const pulse = (x) => (x < 0.55 ? Math.sin((Math.PI * x) / 0.55) ** 2 * (1 - x) : x < 0.6 ? -0.9 * (1 - (x - 0.55) / 0.05) : 0), shut = 1 - growl[1] * (q < 0.5 ? 0.5 - 0.5 * Math.cos(TAU * q * 2) : 0) ** 0.7;
    const flow = (pulse(p) * gain + pulse(p2) * tear * 0.45) * shut * force, noise = (r() * 2 - 1) * air * force * (0.35 + 0.65 * Math.abs(pulse(p))) * shut;
    // One step of the wave up the tube and down again.
    const inn = Math.tanh((flow * (1 - air * 0.5) + noise * 0.6) * 1.6) + L[0] * 0.72; let keep = inn;
    for (let j = 1; j < N; j++) { const a = R[j - 1], b = L[j], w = k[j] * (a + b); L[j - 1] = (b + w) * 0.9985; R[j - 1] = keep; keep = (a - w) * 0.9985; }
    const lip = R[N - 1]; R[N - 1] = keep; L[N - 1] = -lip * 0.82; R[choke] += noise * 0.8;
    const y = lip - lipO * 0.86; lipO = lip; dc += (y - dc) * 0.002; dull += (y - dc - dull) * soft; // flesh swallows the top, the more of it there is
    out[i] = Math.tanh((dull * 3 + (y - dc) * 0.12) * 2.6) + Math.sin(TAU * s) * sub * force * 0.24;
  }
  return out;
}
// Something heavy comes down: the floor gives (hz), then the knock of what it stands on, then grit. drag: s of it being pulled along after.
export function foot({ len = 0.5, hz = 55, weight = 1, knock = 600, hard = 0.4, grit = 0.2, drag = 0 }, seed = 1) {
  const r = dice(seed), out = new Float32Array(Math.round((len + drag) * RATE)), v = 0.9 + r() * 0.2; let p = 0, a = 0, b = 0, c = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE, x = r() * 2 - 1; p += (hz * v * (1 + 1.6 * Math.exp(-t / 0.018))) / RATE; a += (x - a) * 0.05; b += (a - b) * 0.05; c += (x - c) * 0.35;
    out[i] = Math.tanh(Math.sin(TAU * p) * weight * Math.exp(-t / 0.085) * 1.5) + b * 5 * weight * Math.exp(-t / 0.05) + (x - c) * grit * (Math.exp(-t / 0.03) * 0.6 + (r() < 0.004 ? r() * 2 : 0) * Math.exp(-t / 0.16)) + (drag ? c * 0.5 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.09) / drag))) * (0.55 + 0.45 * Math.sin(t * 173 + Math.sin(t * 41) * 3)) : 0);
  }
  tick(out, 8, knock * v, 0.012, hard * 1.4, r); tick(out, 8, knock * 2.31 * v, 0.006, hard, r); return out;
}
// A joint that has been bent the wrong way for years: a run of dry pops, quicker and then slower.
export function joint({ len = 0.4, many = 14, hz = 1100 }, seed = 1) { const r = dice(seed), out = new Float32Array(Math.round(len * RATE)); let t = 0.01; for (let i = 0; i < many && t < len - 0.03; i++) { const at = Math.round(t * RATE), g = 0.35 + r() * 0.65; burst(out, at, 50 + r() * 60, g, r, 0.8); tick(out, at, hz * (0.7 + r() * 0.6), 0.004, g * 0.8, r); tick(out, at, hz * 0.45, 0.006, g * 0.5, r); t += (0.012 + 0.05 * r()) * (len / 0.4); } return out; }
// Sparks.
export function sparks({ len = 1, rate = 90, hum = 100 }, seed = 1) { const r = dice(seed), out = new Float32Array(Math.round(len * RATE)); let e = 0; for (let i = 0; i < out.length; i++) { const t = i / RATE, on = Math.sin(TAU * hum * t) ** 2; if (r() < (rate * (0.2 + 1.6 * on)) / RATE) e = 0.4 + r() * 0.6; out[i] = (r() * 2 - 1) * e + 0.12 * Math.tanh(4 * Math.sin(TAU * hum * t)) * Math.min(1, e * 3); e *= 0.9935; } return out; }

// An old man humming with his mouth shut. notes: [[sixteenth, note, length], ...], see hums.mjs. He slides into every note, sinks as he
// goes, shakes, hits some of them beside where they are, and breathes through his nose. The times are exact, so that it can be checked.
export function hum({ notes, down = 24, slow = 0.19, off = {}, held = {}, stop = false, laugh = false }, seed = 1) {
  const r = dice(seed), LEADS = 0.45, end = notes.at(-1), sung = LEADS + (end[0] + end[2] * (held[notes.length - 1] || 1)) * slow, ha = sung + (stop ? 0.5 : 0.35), len = ha + (laugh ? 1.15 : 0.15), n = Math.round(len * RATE), out = new Float32Array(n);
  const list = notes.map(([k, m, l], i) => ({ at: LEADS + k * slow, end: LEADS + (k + l * (held[i] || 1)) * slow, m: m - down + (off[i] || 0) + (r() - 0.62) * 0.5, g: 0.75 + r() * 0.25 }));
  // Breath: in before he starts, and wherever the tune leaves him a hole.
  const sips = [[0.02, 0.36, 0.5]]; list.forEach((o, i) => { const next = list[i + 1]; if (next && next.at - o.end > 0.12) sips.push([o.end + 0.02, Math.min(0.42, next.at - o.end + 0.03), 0.42]); }); if (stop) sips.push([sung + 0.03, 0.34, 0.65]);
  const laughs = laugh ? [0, 0.21, 0.4, 0.66].map((t, i) => [ha + t, 0.13 + i * 0.012, 46 - i * 1.4 + r()]) : [];
  // What a closed mouth and a nose let through.
  const TONES = [[235, 70, 1], [520, 160, 0.34], [1050, 240, 0.17], [2250, 380, 0.085]].map(([hz, w, g]) => { const q = Math.exp((-Math.PI * w) / RATE); return [2 * q * Math.cos((TAU * hz) / RATE), -q * q, (1 - q) * 2 * g * (hz / 235) ** 0.5]; }), z = TONES.map(() => [0, 0]);
  let i0 = 0, m = list[0].m - 2.2, wander = 0, slowly = 0, p = 0, jit = 0, amp = 1, even = 0, tilt = 0, voice = 0, na = 0, nb = 0, nlo = 0, nband = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE; while (i0 < list.length - 1 && t >= list[i0 + 1].at - 0.05) i0++; const o = list[i0], u = t - o.at, giggle = laughs.find(([a, l]) => t >= a && t < a + l);
    if (i % 64 === 0) { wander += (r() - 0.5) * 0.11 - wander * 0.02; slowly += (r() - 0.5) * 0.05 - slowly * 0.004; }
    m += (o.m - m) * (1 - Math.exp(-1 / (0.062 * RATE))); // slid into, never struck
    const shake = Math.min(1, Math.max(0, u - 0.15) * 2.2), note = giggle ? giggle[2] - 5 * (t - giggle[0]) / giggle[1] : m - 0.075 * t - (i0 === list.length - 1 ? 0.35 * Math.max(0, u - 0.4) : 0) + slowly * 0.5 + wander * 0.35 + shake * 0.24 * Math.sin(TAU * (4.7 * t + 0.4 * Math.sin(t * 1.3)));
    p += (440 * 2 ** ((note - 69) / 12) * (1 + jit)) / RATE; if (p >= 1) { p -= 1; even ^= 1; jit = (r() - 0.5) * 0.022; amp = (0.86 + r() * 0.14) * (even ? 1 : 0.9); }
    const on = giggle ? Math.sin((Math.PI * (t - giggle[0])) / giggle[1]) ** 0.7 * 0.75 : t >= o.at - 0.05 && t < o.end ? o.g * Math.min(1, 0.55 + 0.45 * Math.max(0, u + 0.05) / 0.12) * (1 - 0.16 * shake * (0.5 + 0.5 * Math.sin(TAU * 4.7 * t + 1))) : 0;
    voice += (on - voice) * (1 - Math.exp(-1 / ((stop && t >= sung ? 0.012 : on > voice ? 0.045 : 0.07) * RATE)));
    const open = 0.68, g = p < open ? Math.sin((Math.PI * p) / open / 1.3) ** 2 : 0, d = (g - tilt) * 16; tilt = g; const x = r() * 2 - 1;
    let s = 0; TONES.forEach(([a, b, k], j) => { const y = (d * amp + x * 0.05 * (0.3 + g)) * k + a * z[j][0] + b * z[j][1]; z[j][1] = z[j][0]; z[j][0] = y; s += j % 2 ? -y : y; });
    // The nose: air all through it, more where he draws breath.
    let sip = 0; for (const [a, l, k] of sips) if (t > a && t < a + l) sip = k * Math.sin((Math.PI * (t - a)) / l) ** 1.4; na += (sip - na) * 0.002;
    const f = 2 * Math.sin((Math.PI * (sip ? 1500 + 900 * na : 1250)) / RATE), hi = x - nlo - 0.9 * nband; nband += f * hi; nlo += f * nband;
    out[i] = Math.tanh(s * voice * 3.2) * 0.8 + nband * (na * 0.42 + voice * 0.035 * (0.4 + g));
  }
  return out;
}
