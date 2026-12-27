// The theme at headquarters: it comes out of a loudspeaker under the garage roof, and what you hear is
// mostly the garage. How that room answers is worked out here from its size and what it is made of
// (no recording): the first echoes one by one, off each wall, floor and roof, then the tail, which dies
// away as fast in each band as the room lets it. Pure numbers, so tools/sound-bench.mjs can check them.
import { HQ } from '../../../shared/levels/hq.js';

export const BANDS = [125, 250, 500, 1000, 2000, 4000, 8000]; // Hz
const SOUND = 343, AIR = [0.4, 1, 1.9, 3.7, 9.7, 32.7, 117].map((db) => db / 4343); // m/s; dB a kilometre in air of 20 degrees, half damp, as a share per metre
// How much of a sound each surface swallows, by band (the usual tables).
const EATS = {
  concrete: [0.01, 0.01, 0.015, 0.02, 0.02, 0.02, 0.02], plaster: [0.02, 0.02, 0.03, 0.04, 0.05, 0.05, 0.05],
  steel: [0.16, 0.12, 0.09, 0.08, 0.07, 0.06, 0.06], shutter: [0.3, 0.2, 0.12, 0.1, 0.08, 0.07, 0.07], doorway: [0.5, 0.6, 0.7, 0.75, 0.8, 0.8, 0.8],
};
const THINGS = [9, 13, 18, 22, 24, 24, 24]; // m2 of swallowing by the counter, shelves, rug, armchair, boards and crew
const garage = HQ.rooms.find((r) => r.theme === 'garage');
export const SPEAKER = [garage.x + 4.2, garage.h - 0.9, garage.z + 8.5]; // over the lounge
const FACES = 4;  // how much more it says to where it points than all round
const inside = (x, z) => x > garage.x && x < garage.x + garage.w && z > garage.z && z < garage.z + garage.d;

// What the room does, by band: what it swallows (m2), how long it rings (s, by Eyring), and how loud it
// rings compared with the speaker itself at one metre.
export function acoustics({ w, d, h } = garage) {
  const surfaces = [[w * d, 'concrete'], [w * d, 'steel'], [2 * (w + d) * h - 11.8 - 3.1, 'plaster'], [11.8, 'shutter'], [3.1, 'doorway']], S = surfaces.reduce((n, [m]) => n + m, 0), V = w * d * h;
  return BANDS.map((hz, i) => {
    const mean = (surfaces.reduce((n, [m, of]) => n + m * EATS[of][i], 0) + THINGS[i]) / S, rt = (0.161 * V) / (-S * Math.log(1 - mean) + 4 * AIR[i] * V);
    return { hz, mean, rt, late: (16 * Math.PI) / (FACES * ((S * mean) / (1 - mean) + 4 * AIR[i] * V)) };
  });
}
// Its answer to one clap at the speaker, as two ears in the middle of the floor hear it. The clap itself is left
// out: that part is played separately, nearer or further. Returns [left, right], in the scale where the speaker is 1 at 1 m.
// rest: awaited after every band, so that a slow computer does not stop to work it out.
export async function answer(rate, rest = () => {}, room = garage) {
  const { w, d, h, x = 0, z = 0 } = room, bands = acoustics(room), long = Math.min(3, Math.max(...bands.slice(1).map((b) => b.rt)) * 0.95), n = Math.round(rate * long), out = [new Float32Array(n), new Float32Array(n)];
  const from = [SPEAKER[0] - x, SPEAKER[1], SPEAKER[2] - z], ear = [w / 2 + 1, 1.62, d / 2 - 0.6], straight = Math.hypot(...from.map((v, i) => v - ear[i]));
  let seed = 11; const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741824 - 1; };
  const eats = [['plaster', 'plaster'], ['concrete', 'steel'], ['plaster', 'plaster']], size = [w, h, d], images = [];
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let c = -3; c <= 3; c++) { // the speaker, mirrored in every surface up to three times
    const k = [a, b, c], turns = k.reduce((s, v) => s + Math.abs(v), 0); if (!turns || turns > 3) continue;
    const at = k.map((v, i) => (v % 2 ? v * size[i] + size[i] - from[i] : v * size[i] + from[i])), to = at.map((v, i) => v - ear[i]), far = Math.hypot(...to);
    // Which surfaces it met: going out by the far side first or the near one, by turns.
    images.push({ far, side: to[0] / far, off: k.flatMap((v, i) => Array.from({ length: Math.abs(v) }, (_, j) => eats[i][(j % 2) ^ (v < 0 ? 0 : 1)])) });
  }
  for (const [i, band] of bands.entries()) {
    const raw = [new Float32Array(n), new Float32Array(n)];
    for (const m of images) {
      const g = m.off.reduce((s, of) => s * Math.sqrt(1 - EATS[of][i]) * 0.82, 1) / m.far; // 0.82: beams and boards scatter the rest
      raw.forEach((r, e) => { const t = ((m.far - straight) / SOUND + (e ? -1 : 1) * m.side * 0.00026) * rate, p = Math.floor(t), f = t - p; if (p >= 0 && p + 1 < n) { const v = g * (1 + (e ? 1 : -1) * m.side * 0.25); r[p] += v * (1 - f); r[p + 1] += v * f; } });
    }
    // The tail comes up as the echoes run together, then falls 60 dB in the band's own time.
    const fall = Math.log(1000) / band.rt / rate, up = 0.045 * rate, late = [0, 1].map(() => new Float32Array(n)); let energy = 0;
    for (let k = 0; k < n; k++) { const e = Math.min(1, k / up) ** 2 * Math.exp(-fall * k), both = noise(); for (const l of late) { l[k] = (noise() * 0.75 + both * 0.65) * e; energy += l[k] ** 2 / 2; } }
    const scale = Math.sqrt(band.late / energy); raw.forEach((r, e) => { for (let k = 0; k < n; k++) r[k] += late[e][k] * scale; });
    // Only this band's share of it. Neighbours meet at half, so together they are whole again.
    raw.forEach((r, e) => { let y = r; if (i) y = pass(y, band.hz / Math.SQRT2, rate, true); if (i < bands.length - 1) y = pass(y, band.hz * Math.SQRT2, rate, false); for (let k = 0; k < n; k++) out[e][k] += y[k]; });
    await rest();
  }
  return out;
}
function pass(x, hz, rate, high) { // Butterworth, 12 dB an octave
  const w = Math.tan((Math.PI * Math.min(hz, rate * 0.45)) / rate), q = Math.SQRT2, a = 1 / (1 + q * w + w * w), b0 = high ? a : w * w * a, b1 = high ? -2 * a : 2 * b0, a1 = 2 * (w * w - 1) * a, a2 = (1 - q * w + w * w) * a, y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y;
}

// The loudspeaker, in the sound engine: small, so no bass and no sparkle, and one box, so not wide.
// src: the song as it is playing. It is only connected while you are at headquarters.
export async function createLobby(ctx, src, out) {
  const filter = (type, hz) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; return f; };
  const mono = ctx.createGain(), floor = filter('highpass', 170), body = filter('peaking', 1700), top = filter('lowpass', 7200), wall = filter('lowpass', 16000), near = ctx.createGain(), pan = ctx.createStereoPanner(), far = ctx.createGain(), room = ctx.createConvolver(), level = ctx.createGain();
  mono.channelCount = 1; mono.channelCountMode = 'explicit'; body.gain.value = 3; body.Q.value = 0.8; level.gain.value = 0;
  const [l, r] = await answer(ctx.sampleRate, () => new Promise((k) => setTimeout(k, 30))), b = ctx.createBuffer(2, l.length, ctx.sampleRate); b.copyToChannel(l, 0); b.copyToChannel(r, 1); room.normalize = false; room.buffer = b;
  mono.connect(floor).connect(body).connect(top); top.connect(near).connect(pan).connect(wall); top.connect(room).connect(far).connect(wall); wall.connect(level).connect(out);
  let on = false, idle = 0;
  return {
    // Every frame. want: 0..1, how loud. ear: { x, y, z, yaw }.
    hear(want, ear) {
      const now = ctx.currentTime;
      if (want > 0 && !on) { src.connect(mono); on = true; } idle = want > 0 ? 0 : idle + 1; if (on && idle > 240) { src.disconnect(mono); on = false; }
      if (!on) return;
      const dx = SPEAKER[0] - ear.x, dy = SPEAKER[1] - ear.y, dz = SPEAKER[2] - ear.z, d = Math.hypot(dx, dy, dz), here = inside(ear.x, ear.z);
      near.gain.setTargetAtTime(here ? Math.min(1, 1 / d) : 0.04, now, 0.08); far.gain.setTargetAtTime(here ? 1 : 0.55, now, 0.25); wall.frequency.setTargetAtTime(here ? 16000 : 1100, now, 0.15);
      pan.pan.setTargetAtTime(((dx * Math.cos(ear.yaw) - dz * Math.sin(ear.yaw)) / Math.max(1, d)) * 0.6, now, 0.05); level.gain.setTargetAtTime(want, now, 0.5);
    },
  };
}
