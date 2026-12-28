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
// Struck things: how many times a second a clear note jumps up out of nothing and is gone again at once, the way a wooden bar, a bone
// or a bell does and a throat, a scrape or a thud does not. Each knock: [when (s), Hz]. sound-bench.mjs keeps monsters free of it.
const fft = (re, im) => { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let s = 2; s <= n; s *= 2) { const h = s >> 1; for (let k = 0; k < h; k++) { const c = Math.cos((TAU * k) / s), d = -Math.sin((TAU * k) / s); for (let i = k; i < n; i += s) { const a = re[i + h] * c - im[i + h] * d, b = re[i + h] * d + im[i + h] * c; re[i + h] = re[i] - a; im[i + h] = im[i] - b; re[i] += a; im[i] += b; } } } };
export function knocks(x, rate) {
  const N = 512, hop = Math.round(rate * 0.004), wide = Math.round((280 * N) / rate), from = Math.ceil((280 * N) / rate), to = Math.floor((3000 * N) / rate), S = [], found = [];
  for (let a = 0; a + N < x.length; a += hop) { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = x[a + i] * (0.5 - 0.5 * Math.cos((TAU * i) / N)); fft(re, im); S.push(Float32Array.from({ length: to + wide + 2 }, (_, k) => 10 * Math.log10(re[k] ** 2 + im[k] ** 2 + 1e-7))); }
  let top = -99; for (const f of S) for (const v of f) top = Math.max(top, v);
  for (let i = 8; i < S.length - 14; i++) for (let k = from; k < to; k++) {
    const v = S[i][k]; if (v < top - 38 || v < S[i][k - 1] || v < S[i][k + 1] || v < S[i - 1][k] || v < S[i + 1][k]) continue; // a peak, in time and in pitch
    if (v - Math.max(S[i - 7][k], S[i - 8][k]) < 12 || v - Math.max(S[i + 12][k], S[i + 14][k]) < 10) continue; // out of nothing, and gone
    const round = []; for (let d = 3; d <= wide; d++) round.push(S[i][k - d] ?? -70, S[i][k + d]); round.sort((a, b) => a - b); if (v - round[round.length >> 1] < 13) continue; // one note, not a click
    if (!found.some(([t, hz]) => (i * hop) / rate - t < 0.02 && Math.abs(hz / ((k * rate) / N) - 1) < 0.15)) found.push([+((i * hop + N / 2) / rate).toFixed(3), Math.round((k * rate) / N)]);
  }
  return found;
}
// How high a voice is, in half notes (0: no note), every 10 ms.
export function melody(x, rate, low = 65, high = 420) {
  const s = Math.max(1, Math.floor(rate / 8000)), q = rate / s, y = Float32Array.from({ length: Math.floor(x.length / s) }, (_, i) => { let v = 0; for (let k = 0; k < s; k++) v += x[i * s + k]; return v / s; }), n = Math.round(q * 0.04), a = Math.floor(q / high), b = Math.ceil(q / low), out = [], all = rms(y);
  for (let at = 0; at < y.length; at += q * 0.01) { const o = Math.round(at) - (n >> 1); let best = 0, top = 0.55; if (rms(y, Math.max(0, o), Math.max(1, o + n)) > all * 0.2) for (let l = a; l <= b; l++) { let c = 0, e = 1e-9, f = 1e-9; for (let i = 0; i < n; i++) { const u = y[o + i] || 0, v = y[o + i + l] || 0; c += u * v; e += u * u; f += v * v; } c = c / Math.sqrt(e * f) - l * 0.0006; if (c > top) { top = c; best = l; } } out.push(best ? 69 + 12 * Math.log2(q / best / 440) : 0); }
  return out;
}
export const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1] ?? 0;
export const moves = (m) => { const v = m.filter(Boolean), c = middle(v); return Math.sqrt(v.reduce((s, p) => s + Math.min(36, (p - c) ** 2), 0) / Math.max(1, v.length)); };
// Said with more feeling: the voice goes further up and down than it did (move: 0.6 = that much more), and the last word is
// taken slowly (last: 1.3 = so much longer).
export function acted(x, rate, { move = 0.7, last = 1.25 } = {}) {
  const m = melody(x, rate), c = middle(m.filter(Boolean)); let held = 0; const bend = m.map((p) => (held += ((p ? Math.max(-5, Math.min(6, (p - c) * move)) : 0) - held) * 0.22));
  let y = repitch(x, rate, (t) => { const k = t * 100, i = Math.floor(k), a = bend[i] ?? 0, b = bend[i + 1] ?? a; return 2 ** ((a + (b - a) * (k - i)) / 12); });
  const e = outline(y, rate, 0.006), parts = [];
  const tail = y, cut = Math.max(0, tail.length - Math.round(0.55 * rate)); let dip = cut; for (let i = Math.max(0, cut - 0.14 * rate) | 0; i < Math.min(tail.length, cut + 0.14 * rate); i++) if (e[i] < e[dip]) dip = i;
  if (last > 1) { const slow = repitch(tail.slice(dip), rate, 1, last), head = tail.slice(0, dip), k = Math.min(200, head.length, slow.length); for (let i = 0; i < k; i++) { head[head.length - 1 - i] *= 0.5 + (0.5 * i) / k; slow[i] *= 0.5 + (0.5 * i) / k; } parts.push(head, slow); } else parts.push(tail);
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0)); let p = 0; for (const q of parts) { out.set(q, p); p += q.length; } return out;
}
