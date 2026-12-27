// How each emote looks on the character (worker.js blends these over whatever else it does).
// Angles in radians, distances in metres. Arms hang down at 0: x lifts one forward, z out to the side
// (+ for the right arm, - for the left), and 3.1 is straight up. The dance is counted in beats of the theme.
const PI = Math.PI, sin = Math.sin, cos = Math.cos, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const rest = () => ({ x: 0, y: 0, yaw: 0, roll: 0, lean: 0, suck: 0, nod: 0, tilt: 0, armR: [0.1, 0, 0.42], armL: [0.1, 0, -0.42], foreR: [0.5, 0, -0.18], foreL: [0.5, 0, 0.18], stepR: 0, stepL: 0, wide: 0.1 });
const pose = (o) => Object.assign(rest(), o);

// Four moves of eight beats, then round again: it lands on the company's name in the song.
const MOVES = [
  (b) => { // fists in the air, one after the other, rocking from boot to boot
    const s = sin(PI * b), up = Math.abs(s), r = smooth(0.5 + s), l = smooth(0.5 - s);
    return pose({ x: s * 0.1, y: up * 0.07, roll: -s * 0.17, yaw: s * 0.18, tilt: s * 0.2, nod: 0.1 - up * 0.2, armR: [0.35, 0, 0.75 + r * 1.95], armL: [0.35, 0, -0.75 - l * 1.95], foreR: [0.9 - r * 0.7, 0, 0], foreL: [0.9 - l * 0.7, 0, 0], stepR: l * 0.7, stepL: r * 0.7 });
  },
  (b) => { // both arms swing one way, the belly goes the other. The last two beats: up on your toes, point at the ceiling
    const end = smooth((b - 5.75) * 3), s = sin(PI * b * 1), a = s * (1 - end), quick = Math.abs(sin(PI * b));
    return pose({ x: -a * 0.12, y: quick * 0.045 * (1 - end) + end * 0.06, roll: a * 0.13 - end * 0.12, yaw: -a * 0.38 + end * 0.25, tilt: -a * 0.12 + end * 0.12, nod: end * 0.35, armR: [0.55 * (1 - end) + end * 0.1, 0, 0.45 + a * 0.85 + end * 2.2], armL: [0.55 * (1 - end), 0, -0.45 + a * 0.85 - end * 0.45], foreR: [0.35 * (1 - end), 0, 0], foreL: [0.35 + end * 1.2, 0, end * 1.2], wide: 0.16 });
  },
  (b) => { // in and out of the helmet, twice; then once round with the arms out
    const k = (b % 2) / 2, inside = b < 4 ? smooth(k * 3.4) * (1 - smooth((k - 0.5) * 7)) : 0, pop = b < 4 ? sin(clamp((k - 0.52) / 0.42) * PI) : 0, turn = smooth((b - 4.2) / 2.6), out = b >= 4 ? smooth((b - 4) * 2) * (1 - smooth((b - 7.2) * 2)) : 0;
    return pose({ suck: inside, y: pop * 0.2 + sin(turn * PI) * 0.05, yaw: turn * PI * 2, roll: out * sin(b * PI * 2) * 0.05, armR: [0.1, 0, 0.42 + pop * 2 + out * 1.15], armL: [0.1, 0, -0.42 - pop * 2 - out * 1.15], foreR: [0.4 * (1 - out), 0, 0], foreL: [0.4 * (1 - out), 0, 0], stepR: out * clamp(sin(b * PI * 2)) * 0.5, stepL: out * clamp(-sin(b * PI * 2)) * 0.5, wide: 0.1 + pop * 0.35, nod: pop * 0.15 });
  },
  (b) => { // rolling the arms round each other, leaning back and forth; ends with both in the air
    const end = smooth((b - 5.8) * 3), a = b * PI * 3, s = sin(PI * b * 0.5), up = Math.abs(sin(PI * b));
    return pose({ y: up * 0.06 + end * 0.03, lean: (s * 0.17) * (1 - end), x: s * 0.05, yaw: s * 0.3 * (1 - end), nod: -s * 0.12 + end * 0.3, armR: [(0.95 + sin(a) * 0.28) * (1 - end), 0, 0.12 + end * 2.4], armL: [(0.95 - sin(a) * 0.28) * (1 - end), 0, -0.12 - end * 2.4], foreR: [(1.0 + cos(a) * 0.35) * (1 - end), 0, -0.75 * (1 - end)], foreL: [(1.0 - cos(a) * 0.35) * (1 - end), 0, 0.75 * (1 - end)], stepR: clamp(sin(PI * b)) * 0.45, stepL: clamp(-sin(PI * b)) * 0.45, wide: 0.1 + end * 0.2 });
  },
];
export const DANCE_BEATS = MOVES.length * 8;

export function mix(a, b, k) {
  if (k <= 0) return a; if (k >= 1) return b;
  const o = {}; for (const n of Object.keys(a)) o[n] = Array.isArray(a[n]) ? a[n].map((v, i) => v + (b[n][i] - v) * k) : a[n] + (b[n] - a[n]) * k;
  return o;
}

const POSES = {
  dance(t, beat) {
    const b = ((beat % DANCE_BEATS) + DANCE_BEATS) % DANCE_BEATS, n = Math.floor(b / 8), at = b - n * 8, now = MOVES[n](at), was = at < 0.6 ? MOVES[(n + 3) % 4](7.99) : null;
    if (was) was.yaw -= Math.round(was.yaw / (PI * 2)) * PI * 2; // a whole turn is no turn
    return was ? mix(was, now, smooth(at / 0.6)) : now;
  },
  // Right arm high, the whole suit leaning into it.
  wave: (t) => { const s = sin(t * 11); return pose({ x: 0.03, roll: 0.07 + s * 0.025, tilt: -0.12 + s * 0.04, y: Math.abs(sin(t * 5.5)) * 0.02, armR: [0.15, 0, 2.3 + s * 0.12], foreR: [0.1, 0, 0.15 + s * 0.5], armL: [0, 0, -0.5] }); },
  // Winds up, then plants it, and stays there with a nod.
  thumbs: (t) => { const k = smooth(t / 0.16), hit = Math.exp(-Math.max(0, t - 0.16) * 7) * sin(Math.max(0, t - 0.16) * 26) * 0.22, nod = t > 0.75 && t < 1.55 ? sin(((t - 0.75) / 0.4) * PI * 2) * 0.13 : 0; return pose({ lean: -0.05 - hit * 0.3, yaw: 0.22, tilt: 0.1, nod, armR: [0.2 + k * 0.95 + hit, 0, 0.42 + k * 0.45], foreR: [0.25 + k * 0.15, 0, -0.1], armL: [-0.15, 0, -0.75], foreL: [1.1, 0, 1.0] }); },
};
export const FACES = { dance: 'happy', wave: 'happy', thumbs: 'happy' };
export const emotePose = (id, time, beat) => POSES[id](time, beat);
