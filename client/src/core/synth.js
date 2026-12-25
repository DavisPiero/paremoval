// Every sound in the game, made from arithmetic: no recordings, ours or anyone's.
// Each recipe fills a mono buffer. Pure numbers, so tools/sound-bench.mjs can check them
// without making a noise. sound.js plays them.
import { seededRandom } from '../../../shared/sim/math.js';

export const RATE = 32000;
const TAU = Math.PI * 2;

// ---- Building blocks: each returns a function of time ----
const env = (t, attack, decay) => (t < attack ? t / attack : Math.exp(-(t - attack) / decay));
const lerp = (a, b, k) => a + (b - a) * k;
const clip = (v) => Math.tanh(v);
function kit(seed) {
  const rnd = seededRandom(seed);
  return {
    rnd, noise: () => rnd() * 2 - 1,
    // One-pole filters with a memory.
    low() { let y = 0; return (x, hz) => (y += (x - y) * Math.min(1, (TAU * hz) / RATE)); },
    high() { let y = 0; return (x, hz) => { y += (x - y) * Math.min(1, (TAU * hz) / RATE); return x - y; }; },
    // Rings at one pitch when hit with anything.
    ring() { let a = 0, b = 0; return (x, hz, q) => { const f = 2 * Math.sin((Math.PI * Math.min(hz, RATE / 5)) / RATE); a += f * b; b += f * (x - a - b / q); return b; }; },
    osc(shape = Math.sin) { let p = 0; return (hz) => { p += hz / RATE; return shape((p % 1) * TAU); }; },
  };
}
const saw = (p) => p / Math.PI - 1, square = (p) => (p < Math.PI ? 1 : -1);

// name: [seconds, make(kit) -> (t) => sample, { loop }]
export const RECIPES = {
  // Your own boots, and theirs.
  step: [0.16, (k) => { const l = k.low(), o = k.osc(); return (t) => l(k.noise(), 900) * env(t, 0.003, 0.028) * 1.6 + o(lerp(120, 60, t / 0.1)) * env(t, 0.002, 0.03) * 0.6; }],
  stepHard: [0.2, (k) => { const l = k.low(), o = k.osc(); return (t) => l(k.noise(), 1600) * env(t, 0.002, 0.035) * 1.5 + o(lerp(130, 50, t / 0.1)) * env(t, 0.002, 0.045) * 0.9; }],
  thud: [0.4, (k) => { const l = k.low(), o = k.osc(); return (t) => l(k.noise(), 500) * env(t, 0.003, 0.07) * 2 + o(lerp(95, 38, t / 0.2)) * env(t, 0.003, 0.1); }],
  jump: [0.25, (k) => { const l = k.low(), h = k.high(); return (t) => h(l(k.noise(), 1400), 300) * env(t, 0.05, 0.06); }],
  slide: [1.2, (k) => { const l = k.low(), h = k.high(); return (t) => h(l(k.noise(), 1100 + 200 * Math.sin(t * 31)), 160) * 0.8; }, { loop: true }],
  bare: [0.3, (k) => { const l = k.low(); return (t) => l(k.noise(), 700) * (env(t, 0.004, 0.03) + 0.7 * env(Math.max(0, t - 0.07), 0.01, 0.05) * (t > 0.07)); }], // the Lodger: a slap and a drag
  heel: [0.2, (k) => { const r = k.ring(), l = k.low(); return (t) => r(k.noise() * env(t, 0.001, 0.004) * 3, 1150, 9) * 0.7 + l(k.noise(), 600) * env(t, 0.002, 0.02); }], // the Matron
  slab: [0.7, (k) => { const l = k.low(), o = k.osc(), g = k.low(); return (t) => clip(o(lerp(70, 28, t / 0.25)) * env(t, 0.004, 0.16) * 1.6 + l(k.noise(), 380) * env(t, 0.004, 0.12) * 2.4 + g(k.noise(), 2400) * env(Math.max(0, t - 0.06), 0.02, 0.09) * 0.4); }], // the Foreman
  squelch: [0.35, (k) => { const r = k.ring(), l = k.low(); return (t) => r(l(k.noise(), 2600) * env(t, 0.03, 0.07), 340 + 900 * t + 160 * Math.sin(t * 90), 5) * 1.8; }], // the Grub
  sob: [1.7, (k) => { const o = k.osc(), v = k.osc(), l = k.low(); return (t) => { const a = Math.max(0, Math.sin(t * 5.6)) * Math.sin((Math.PI * t) / 1.7); return (o(430 - 70 * t + 14 * v(6)) * 0.4 + l(k.noise(), 1500) * 0.7) * a * 0.7; }; }], // the Mourner

  // Doors, metal, machinery.
  creak: [1.1, (k) => { const r = k.ring(), r2 = k.ring(); let next = 0; return (t) => { const hz = 34 + 26 * Math.sin(t * 5.2) + 20 * t; let x = 0; if (t >= next) { next = t + 1 / hz; x = 5; } return clip((r(x, 720 + 260 * Math.sin(t * 3), 14) + r2(x, 1650, 18) * 0.5) * Math.sin((Math.PI * t) / 1.1)); }; }],
  clang: [0.9, (k) => { const rs = [210, 517, 873, 1430, 2210].map((hz, i) => [k.ring(), hz, 60 - i * 8]); return (t) => { const x = k.noise() * env(t, 0.001, 0.006) * 3; return clip(rs.reduce((n, [r, hz, q], i) => n + r(x, hz, q) / (1 + i * 0.5), 0) * 1.1); }; }],
  knock: [0.5, (k) => { const r = k.ring(), l = k.low(); return (t) => { const u = t % 0.17; return (r(k.noise() * env(u, 0.001, 0.005) * 3, 260, 12) + l(k.noise(), 400) * env(u, 0.002, 0.02)) * (t < 0.5); }; }],
  scrape: [0.8, (k) => { const r = k.ring(), h = k.high(); return (t) => r(h(k.noise(), 500), 1900 + 500 * Math.sin(t * 11), 6) * Math.sin((Math.PI * t) / 0.8) * 0.5; }], // nails on a locker door
  lift: [2, (k) => { const l = k.low(), o = k.osc(saw), o2 = k.osc(), l2 = k.low(); return (t) => l(k.noise(), 200) * 2.2 + l2(o(55), 260) * 0.35 + o2(110) * 0.14 + (Math.sin(t * TAU * 6) > 0.9 ? l(k.noise(), 900) * 0.5 : 0); }, { loop: true }],
  gate: [1.1, (k) => { const rs = [1300, 2100, 3100].map((hz) => [k.ring(), hz]); let next = 0; return (t) => { let x = 0; if (t >= next && t < 0.9) { next = t + 0.045 + 0.03 * k.rnd(); x = 2 + 2 * k.rnd(); } return clip(rs.reduce((n, [r, hz]) => n + r(x, hz, 16), 0) * 0.5); }; }],
  ding: [1.4, (k) => { const a = k.osc(), b = k.osc(); return (t) => (a(880) * 0.5 + b(1762) * 0.22) * env(t, 0.002, 0.35); }],
  buzzer: [0.8, (k) => { const o = k.osc(square), l = k.low(); return (t) => l(o(196), 1100) * 0.7 * Math.min(1, (0.8 - t) * 30, t * 60); }],
  engine: [2, (k) => { const o = k.osc(saw), o2 = k.osc(saw), l = k.low(), n = k.low(); return (t) => l(o(41) * 0.7 + o2(61.5) * 0.4, 230 + 60 * Math.sin(t * TAU * 2)) * 1.3 + n(k.noise(), 420) * 0.9; }, { loop: true }],
  bump: [0.5, (k) => { const l = k.low(), r = k.ring(); return (t) => l(k.noise(), 260) * env(t, 0.004, 0.08) * 4 + r(k.noise() * env(t, 0.002, 0.03), 640, 14) * 0.6; }],
  cart: [1, (k) => { const r = k.ring(), l = k.low(), o = k.osc(); return (t) => { const c = t % 0.25; return l(k.noise(), 380) * 0.9 + r(k.noise() * env(c, 0.001, 0.006) * 1.6, 1500, 18) * 0.4 + o(1240 + 90 * Math.sin(t * TAU * 2)) * 0.05 * Math.max(0, Math.sin(t * TAU * 2)); }; }, { loop: true }],

  // The zapper and its beam.
  zap: [0.6, (k) => { const o = k.osc(saw), h = k.high(); let g = 0; return (t) => { if (k.rnd() < 0.004) g = 1; g *= 0.996; return clip((o(118 + 4 * k.noise()) * 0.5 + h(k.noise(), 2600) * (0.25 + g)) * 0.9); }; }, { loop: true }],
  beam: [1, (k) => { const a = k.osc(), b = k.osc(), c = k.osc(); return (t) => (a(186) * 0.4 + b(279) * 0.22 + c(93) * 0.35) * (0.8 + 0.2 * Math.sin(t * TAU * 6)); }, { loop: true }],
  grab: [0.3, (k) => { const o = k.osc(); return (t) => o(lerp(160, 520, t / 0.25)) * env(t, 0.01, 0.1) * 0.6; }],
  drop: [0.3, (k) => { const o = k.osc(); return (t) => o(lerp(420, 130, t / 0.25)) * env(t, 0.004, 0.09) * 0.6; }],
  stow: [0.45, (k) => { const rs = [640, 1180, 1900].map((hz) => [k.ring(), hz]); const l = k.low(); return (t) => clip(rs.reduce((n, [r, hz]) => n + r(k.noise() * env(t, 0.001, 0.005) * 2, hz, 15), 0) * 0.6 + l(k.noise(), 350) * env(t, 0.003, 0.05) * 2); }],
  trap: [1.3, (k) => { const o = k.osc(saw), o2 = k.osc(), l = k.low(), r = k.ring(); return (t) => clip(t < 0.8 ? l(o(lerp(900, 90, (t / 0.8) ** 0.5)) + k.noise() * 0.7, 1800) * (t / 0.8) * 1.2 : r(k.noise() * env(t - 0.8, 0.001, 0.01) * 5, 420, 25) + o2(60) * env(t - 0.8, 0.002, 0.12)); }],

  // Your body.
  breath: [2.6, (k) => { const l = k.low(), h = k.high(); return (t) => { const a = t < 1.1 ? Math.max(0, Math.sin((Math.PI * t) / 1.1)) ** 1.5 : t > 1.25 ? Math.max(0, Math.sin((Math.PI * (t - 1.25)) / 1.35)) ** 1.5 * 0.8 : 0; return h(l(k.noise(), t < 1.1 ? 1900 : 1100), 350) * a * 0.9; }; }, { loop: true }],
  heart: [0.42, (k) => { const o = k.osc(); return (t) => { const b = t > 0.17 ? 1 : 0, u = b ? t - 0.17 : t; return o(lerp(62, 40, u / 0.15)) * env(u, 0.006, 0.05) * (b ? 0.7 : 1); }; }],
  hurt: [0.5, (k) => { const l = k.low(), o = k.osc(saw), l2 = k.low(); return (t) => clip(l(k.noise(), 900) * env(t, 0.002, 0.06) * 3 + l2(o(lerp(170, 95, t / 0.4)), 700) * env(t, 0.02, 0.12)); }],
  heal: [0.7, (k) => { const h = k.high(), o = k.osc(); return (t) => h(k.noise(), 2500) * env(t, 0.02, 0.09) * 0.5 + o(t < 0.35 ? 440 : 587) * env(t % 0.35, 0.005, 0.12) * 0.35; }],

  // The things you should be afraid of.
  howl: [3.4, (k) => { const a = k.osc(saw), b = k.osc(saw), v = k.osc(), l = k.low(), r = k.ring(); return (t) => { const f = 150 + 170 * Math.sin(Math.min(1, t / 1.5) * 1.57) - 80 * Math.max(0, t - 1.9), w = 5 * v(5.5); return clip(r(l(a(f + w) + b(f * 1.012 - w) + k.noise() * 0.35, 1500), 640 + f, 3) * 0.9 * Math.min(1, t * 2.4) * Math.min(1, (3.4 - t) * 0.9)); }; }],
  scream: [1.5, (k) => { const a = k.osc(saw), b = k.osc(saw), l = k.low(), h = k.high(); return (t) => { const f = 620 + 520 * Math.min(1, t * 5) - 260 * t + 60 * k.noise(); return clip((h(l(a(f) + b(f * 1.37) * 0.8, 4200), 380) + h(k.noise(), 1500) * 0.6) * 1.4) * env(t, 0.02, 0.55) * 0.95; }; }],
  growl: [1.6, (k) => { const a = k.osc(saw), l = k.low(), r = k.ring(); return (t) => clip(r(l(a(52 + 12 * Math.sin(t * 9) + 8 * k.noise()), 900) + k.noise() * 0.2, 330 + 90 * Math.sin(t * 4), 3) * 1.5) * Math.sin((Math.PI * t) / 1.6); }],
  whisper: [2.2, (k) => { const r = k.ring(), r2 = k.ring(), h = k.high(); return (t) => { const s = Math.max(0, Math.sin(t * 17 + 3 * Math.sin(t * 5))), x = h(k.noise(), 900); return (r(x, 1500 + 500 * Math.sin(t * 13), 4) + r2(x, 2900 + 600 * Math.sin(t * 9), 5) * 0.5) * s * Math.sin((Math.PI * t) / 2.2) * 0.8; }; }],
  sting: [2, (k) => { const os = [196, 207.6, 293.7, 311.1, 440, 466].map((hz) => [k.osc(saw), hz]), l = k.low(), n = k.low(); return (t) => clip(l(os.reduce((s, [o, hz]) => s + o(hz * (1 - 0.03 * t)), 0) * 0.5, 3200 - 1200 * t) * env(t, 0.004, 0.5) + n(k.noise(), 500) * env(t, 0.002, 0.08) * 3); }],
  drone: [8, (k) => { const a = k.osc(), b = k.osc(), c = k.osc(), l = k.low(), l2 = k.low(); return (t) => a(48) * 0.4 + b(72.125) * 0.16 * (1 + Math.sin(t * TAU * 0.25)) + c(50.875) * 0.3 + l2(l(k.noise(), 160), 240) * 2.4 * (0.7 + 0.3 * Math.sin(t * TAU * 0.125)); }, { loop: true }],
  drip: [0.5, (k) => { const o = k.osc(); return (t) => o(900 + 1400 * Math.min(1, t * 12)) * env(t, 0.002, 0.03) * 0.6 + (t > 0.16 ? o(1500) * env(t - 0.16, 0.002, 0.03) * 0.2 : 0); }],
  groan: [2.4, (k) => { const r = k.ring(), r2 = k.ring(), l = k.low(); return (t) => { const x = l(k.noise(), 300); return clip((r(x, 92 + 18 * Math.sin(t * 2.1), 24) + r2(x, 176 + 30 * Math.sin(t * 1.4), 20) * 0.6) * 1.6) * Math.sin((Math.PI * t) / 2.4); }; }], // the building itself

  // Screens and money.
  tick: [0.05, (k) => { const o = k.osc(); return (t) => o(1500) * env(t, 0.001, 0.008) * 0.5; }],
  paper: [0.35, (k) => { const h = k.high(), l = k.low(); return (t) => h(l(k.noise(), 5200), 1300) * (env(t, 0.02, 0.05) + env(Math.max(0, t - 0.13), 0.02, 0.05) * (t > 0.13)) * 0.8; }],
  buy: [0.8, (k) => { const rs = [2093, 2637, 3136].map((hz) => k.osc()); return (t) => rs.reduce((n, o, i) => n + (t > i * 0.07 ? o([2093, 2637, 3136][i]) * env(t - i * 0.07, 0.002, 0.13) : 0), 0) * 0.28; }],
  no: [0.25, (k) => { const o = k.osc(square), l = k.low(); return (t) => l(o(130), 700) * env(t, 0.004, 0.09) * 0.7; }],
  zip: [0.4, (k) => { const h = k.high(); let next = 0, e = 0; return (t) => { if (t >= next) { next = t + 0.006 - t * 0.006; e = 1; } e *= 0.985; return h(k.noise(), 1800) * e * 0.8 * Math.min(1, (0.4 - t) * 12); }; }],
};

export function render(name) {
  const [seconds, make, { loop = false } = {}] = RECIPES[name];
  let seed = 7; for (const c of name) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  const n = Math.round(seconds * RATE), join = loop ? Math.round(0.12 * RATE) : 0, f = make(kit(seed)), raw = new Float32Array(n + join);
  for (let i = 0; i < raw.length; i++) raw[i] = f(i / RATE);
  const out = raw.slice(0, n);
  // A loop's end is faded into what would have come after it, so the join can't be heard.
  for (let i = 0; i < join; i++) { const k = i / join; out[i] = raw[i] * Math.sqrt(k) + raw[n + i] * Math.sqrt(1 - k); }
  if (!loop) { const tail = Math.min(n, Math.round(0.012 * RATE)); for (let i = 0; i < tail; i++) out[n - 1 - i] *= i / tail; }
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  const k = peak > 0 ? 0.85 / peak : 0;
  for (let i = 0; i < n; i++) out[i] *= k;
  return out;
}
