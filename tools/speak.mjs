// Charon's voice: eSpeak NG reads a line (shared/constants/charon.js), and the rest is ours: a small
// robot with a loudspeaker for a mouth. eSpeak NG is free software (GPL-3); what it says is not covered
// by its licence, so the recordings may go with the game. It is only used here, never shipped.
// Once: npm install --prefix .cache/espeak --ignore-scripts espeak-ng
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const RATE = 44100, TAU = Math.PI * 2;

export async function speak(text, { voice = 'en-gb', pace = 158, pitch = 58, range = 62 } = {}) {
  const start = (await import(pathToFileURL(resolve('.cache/espeak/node_modules/espeak-ng/dist/espeak-ng.js')))).default;
  const e = await start({ arguments: ['-w', 'line.wav', '-v', voice, '-s', String(pace), '-p', String(pitch), '-P', String(range), '-a', '120', '-g', '1', text] }), b = Buffer.from(e.FS.readFile('line.wav'));
  let at = 12; while (b.toString('latin1', at, at + 4) !== 'data') at += 8 + b.readUInt32LE(at + 4);
  const rate = b.readUInt32LE(24), n = Math.floor((b.length - at - 8) / 2), raw = Float32Array.from({ length: n }, (_, i) => b.readInt16LE(at + 8 + i * 2) / 32768);
  let a = 0, z = n - 1; while (a < n && Math.abs(raw[a]) < 0.01) a++; while (z > a && Math.abs(raw[z]) < 0.01) z--;
  const size = Math.round(((z - a) * RATE) / rate); // to 44100 a second
  return robot(Float32Array.from({ length: size }, (_, i) => { const p = a + (i * rate) / RATE, k = Math.floor(p); return raw[k] + ((raw[k + 1] || 0) - raw[k]) * (p - k); }));
}

// Two little notes as he switches his speaker on, then the voice in a tin can: a short echo inside the
// helmet that gives it a ring of its own, a slow buzz, no bass, and an edge where the words are.
function robot(x) {
  const lead = Math.round(0.2 * RATE), tail = Math.round(0.12 * RATE), out = new Float32Array(lead + x.length + tail), can = [[241, 0.34], [389, 0.22]].map(([d, g]) => ({ buf: new Float32Array(d), g, p: 0 }));
  let low = 0, low2 = 0, top = 0, dc = 0;
  for (const [t, hz, len] of [[0, 740, 0.07], [0.085, 1108, 0.08]]) for (let i = 0; i < len * RATE; i++) { const u = i / RATE, v = Math.sin(TAU * hz * u) + 0.25 * Math.sin(TAU * hz * 3 * u); out[Math.round(t * RATE) + i] += v * 0.075 * Math.min(1, u / 0.006) * Math.min(1, (len - u) / 0.025); }
  for (let i = 0; i < x.length + tail; i++) {
    const v = x[i] || 0, t = i / RATE; let wet = 0;
    for (const c of can) { const y = c.buf[c.p]; c.buf[c.p] = v + y * 0.42; c.p = (c.p + 1) % c.buf.length; wet += y * c.g; }
    let s = (v + wet * 0.8) * (0.86 + 0.14 * Math.sin(TAU * 62 * t));
    dc += (s - dc) * 0.032; s -= dc; low += (s - low) * 0.18; low2 += (s - low2) * 0.62; // under 220 Hz goes, over 1300 comes forward
    s = low2 + (low2 - low) * 1.1; top += (s - top) * 0.75;
    out[lead + i] += Math.tanh(top * 2.4) * 0.42;
  }
  return out;
}
