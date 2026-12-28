// What turns one voice into another: used by build-voices.mjs. Pure numbers in, pure numbers out.
const TAU = Math.PI * 2;
export const dice = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const rms = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += (x[i] || 0) ** 2; return Math.sqrt(s / Math.max(1, b - a)); };

// Filters: low, high, band, peak (gain in dB). Twice: steeper.
export function filter(x, rate, type, hz, { q = 0.707, gain = 0, twice = false } = {}) {
  const w = (TAU * Math.min(hz, rate * 0.47)) / rate, c = Math.cos(w), al = Math.sin(w) / 2 / q, A = 10 ** (gain / 40);
  const [b0, b1, b2, a0, a1, a2] = type === 'low' ? [(1 - c) / 2, 1 - c, (1 - c) / 2, 1 + al, -2 * c, 1 - al] : type === 'high' ? [(1 + c) / 2, -1 - c, (1 + c) / 2, 1 + al, -2 * c, 1 - al] : type === 'band' ? [al, 0, -al, 1 + al, -2 * c, 1 - al] : [1 + al * A, -2 * c, 1 - al * A, 1 + al / A, -2 * c, 1 - al / A];
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return twice ? filter(y, rate, type, hz, { q, gain }) : y;
}
// Higher or lower, and with it a smaller or bigger head, while the words keep their time. up: 1 = as it is, 0.5 = twice the
// size; or a function of the time. slow: 1.2 = a fifth longer.
export function repitch(x, rate, up, slow = 1) {
  const p = typeof up === 'function' ? up : () => up, where = new Float64Array(x.length + 1); // where each moment of the original lands once read at that speed
  const y = []; for (let s = 0, k = 0; s < x.length - 1;) { const n = Math.floor(s); y.push(x[n] + (x[n + 1] - x[n]) * (s - n)); const next = s + p(s / rate); for (; k <= next && k <= x.length; k++) where[k] = y.length; s = next; }
  const src = Float32Array.from(y), hop = Math.round(rate * 0.018), size = hop * 2, seek = Math.round(rate * 0.009), n = Math.round(x.length * slow), out = new Float32Array(n + size);
  let last = 0;
  for (let o = 0; o < n; o += hop) {
    const want = where[Math.min(x.length, Math.round(o / slow))]; let best = want, top = -Infinity;
    if (o) for (let d = -seek; d <= seek; d += 2) { const a = want + d; if (a < 0) continue; let c = 0, e = 1e-6; for (let i = 0; i < hop; i += 3) { const v = src[a + i] || 0; c += v * (src[last + hop + i] || 0); e += v * v; } c /= Math.sqrt(e); if (c > top) { top = c; best = a; } }
    for (let i = 0; i < size; i++) out[o + i] += (src[best + i] || 0) * (0.5 - 0.5 * Math.cos((TAU * i) / size));
    last = best;
  }
  return out.slice(0, n);
}
// The same mouth, other cords: what the lips and tongue do is taken off the voice, and something else is sent through it.
// through(i): the sample that goes in instead (noise: a whisper; a growl: a throat that was never made for words).
export function mouthOf(x, rate, through, { order = 22, clear = 0.94 } = {}) {
  const size = Math.round(rate * 0.026), hop = size >> 1, out = new Float32Array(x.length + size), pre = new Float32Array(x.length); for (let i = 0; i < x.length; i++) pre[i] = x[i] - clear * (x[i - 1] || 0);
  const go = new Float32Array(x.length + size); for (let i = 0; i < go.length; i++) go[i] = through(i);
  for (let at = 0; at < x.length; at += hop) {
    const f = new Float64Array(size); for (let i = 0; i < size; i++) f[i] = (pre[at + i] || 0) * (0.5 - 0.5 * Math.cos((TAU * i) / size));
    const r = new Float64Array(order + 1); for (let k = 0; k <= order; k++) for (let i = k; i < size; i++) r[k] += f[i] * f[i - k];
    if (r[0] < 1e-7) continue; r[0] *= 1.0005;
    const a = new Float64Array(order + 1); a[0] = 1; let e = r[0];
    for (let m = 1; m <= order; m++) { let k = r[m]; for (let j = 1; j < m; j++) k += a[j] * r[m - j]; k = -k / e; const b = a.slice(); for (let j = 1; j < m; j++) a[j] = b[j] + k * b[m - j]; a[m] = k; e *= 1 - k * k; }
    const loud = Math.sqrt(e / size) * 1.63, z = new Float64Array(order), y = new Float64Array(size); let s = 0; for (let i = 0; i < size; i++) s += go[at + i] ** 2; const g = loud / (Math.sqrt(s / size) + 1e-5);
    for (let i = 0; i < size; i++) { let v = go[at + i] * g; for (let j = 1; j <= order; j++) if (i >= j) v -= a[j] * y[i - j]; y[i] = v; }
    for (let i = 0; i < size; i++) out[at + i] += y[i] * (0.5 - 0.5 * Math.cos((TAU * i) / size));
  }
  let d = 0; for (let i = 0; i < x.length; i++) { d = out[i] + clear * d; out[i] = d; } // and the lips' own share back
  return out.slice(0, x.length);
}
export const hiss = (seed) => { const r = dice(seed); return () => r() * 2 - 1; };
// A room: seconds it rings, how much of it, how bright. Longer than what went in.
export function room(x, rate, seconds, wet = 0.5, bright = 0.45) {
  const out = new Float32Array(x.length + Math.round(seconds * rate)), tail = new Float32Array(out.length), k_ = rate / 44100;
  for (const at of [1557, 1617, 1491, 1422, 1277, 1356]) { const d = Math.round(at * k_), b = new Float32Array(d), k = 10 ** ((-3 * d) / rate / seconds); let p = 0, l = 0; for (let i = 0; i < out.length; i++) { const v = b[p]; l += (v - l) * bright; b[p] = (x[i] || 0) + l * k; p = (p + 1) % d; tail[i] += v / 6; } }
  for (const at of [225, 556]) { const d = Math.round(at * k_), b = new Float32Array(d); let p = 0; for (let i = 0; i < tail.length; i++) { const v = b[p], y = v - tail[i] * 0.5; b[p] = tail[i] + v * 0.5; tail[i] = y; p = (p + 1) % d; } }
  for (let i = 0; i < out.length; i++) out[i] = (x[i] || 0) + tail[i] * wet;
  return out;
}
// How loud it is from moment to moment (0..1 of its loudest).
export function outline(x, rate, seconds = 0.02) { const k = 1 - Math.exp(-1 / (seconds * rate)), y = new Float32Array(x.length); let e = 0, top = 1e-9; for (let i = 0; i < x.length; i++) { e += (Math.abs(x[i]) - e) * k; y[i] = e; top = Math.max(top, e); } return y.map((v) => v / top); }
export const mix = (...parts) => { const n = Math.max(...parts.map(([x, , at = 0]) => x.length + at)), y = new Float32Array(n); for (const [x, g, at = 0] of parts) for (let i = 0; i < x.length; i++) y[i + at] += x[i] * g; return y; };
export const same = (x, to) => { const k = to / (rms(x) + 1e-9); return x.map((v) => v * k); };
export const crush = (x, drive) => x.map((v) => Math.tanh(v * drive) / Math.tanh(Math.max(1, drive * 0.5)));
export const wobble = (x, rate, much) => { const y = new Float32Array(x.length); for (let i = 0; i < y.length; i++) { const t = i / rate, p = Math.max(0, i + much * rate * (0.05 * Math.sin(t * 5.1) + 0.012 * Math.sin(t * 19) + 0.004 * Math.sin(t * 57))), n = Math.floor(p); y[i] = (x[n] || 0) + ((x[n + 1] || 0) - (x[n] || 0)) * (p - n); } return y; };
