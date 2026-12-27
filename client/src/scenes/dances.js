// The dances with a song of their own, move by move. Every move is eight beats of its song: (beat) => pose.
// ORDER says which move goes with which eight beats of the whole song (core/songs.js), so a change in the
// music is a change in the dance. Poses are as in emotes.js, which plays these.
import { clamp, mix, pose, smooth } from './poses.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const hop = (b) => abs(sin(PI * b)), kick = (v) => Math.max(0, v), bump = (t, long) => (t > 0 && t < long ? sin((t / long) * PI) : 0); // up and down again
const HIP_R = { armR: [-0.15, 0, 0.75], foreR: [1.1, 0, -1.0] }, HIP_L = { armL: [-0.15, 0, -0.75], foreL: [1.1, 0, 1.0] }; // a hand on the hip
// Snaps from one pose to the next, one every so many beats, and shivers a little when it gets there.
const snap = (b, every, keys) => { const i = Math.floor(b / every), t = b - i * every, p = mix(keys[(i + keys.length - 1) % keys.length], keys[i % keys.length], smooth(t / 0.17)), ring = Math.exp(-t * 9) * sin(t * 40) * 0.05; return { ...p, roll: p.roll + ring, nod: p.nod + ring }; };

const nightshift = [
  (b) => { // points at the ceiling, then at the floor on the other side. After four, with the other arm
    const left = smooth((b - 3.8) * 4), up = 0.5 + 0.5 * cos(PI * b), k = smooth(up * 1.5 - 0.25), s = sin(PI * b), way = 1 - left * 2;
    const point = [0.25 + (1 - k) * 0.55, 0, -0.35 + k * 2.75], free = [-0.15, 0, 0.75], bent = [1.1, 0, -1.0], other = ([x, y, z]) => [x, y, -z];
    const r = pose({ armR: point, foreR: [0.05, 0, 0], armL: other(free), foreL: other(bent) }), l = pose({ armL: other(point), foreL: [0.05, 0, 0], armR: free, foreR: bent });
    return { ...mix(r, l, left), x: way * (0.5 - k) * 0.16, y: hop(b) * 0.03, roll: way * (k - 0.5) * -0.26, yaw: way * (k - 0.5) * -0.4, tilt: way * (k - 0.5) * -0.3, nod: (k - 0.35) * 0.45, wide: 0.17, stepL: way > 0 ? k * 0.35 : 0, stepR: way < 0 ? k * 0.35 : 0, lean: s * 0.02 };
  },
  (b) => { // two steps to the side and a clap overhead, and back again
    const t = b % 4, go = smooth(t / 1.6) * (1 - smooth((t - 2) / 1.6)), clap = bump(t - 1.2, 1.1) + bump(t - 3.2, 0.9), s = sin(PI * b * 2);
    return pose({ x: go * 0.44 - 0.22, y: hop(b) * 0.06, roll: -s * 0.05 + (go - 0.5) * 0.12, yaw: (go - 0.5) * -0.5, armR: [0.2, 0, 0.5 + clap * 2.35], armL: [0.2, 0, -0.5 - clap * 2.35], foreR: [0.6 * (1 - clap), 0, -0.4 * clap], foreL: [0.6 * (1 - clap), 0, 0.4 * clap], nod: clap * 0.22, stepR: kick(s) * 0.7, stepL: kick(-s) * 0.7 });
  },
  (b) => { // pulls the cord of a machine that will not start; the hips do the rest
    const t = (b % 2) / 2, pull = smooth(t * 4) * (1 - smooth((t - 0.45) * 2.2)), s = sin(PI * b);
    return pose({ ...HIP_L, x: s * 0.08, y: hop(b) * 0.035, roll: -s * 0.16, yaw: 0.25 - pull * 0.5, lean: 0.1 - pull * 0.16, tilt: s * 0.12, armR: [1.3 - pull * 1.5, 0, 0.3 + pull * 0.55], foreR: [0.1 + pull * 1.7, 0, -0.1], wide: 0.2, stepL: pull * 0.3 });
  },
  (b) => { // twice round on one boot, and holds it: a finger in the air, like the statue in front of the bank
    const turn = smooth(b / 3.6), end = smooth((b - 3.7) * 3), out = sin(clamp(b / 3.7) * PI), q = sin(PI * b) * end;
    return pose({ yaw: turn * PI * 4 + end * 0.35, y: out * 0.06 + hop(b) * 0.02 * end, roll: -end * 0.17 + q * 0.03, x: end * 0.06, armR: [0.15, 0, 0.5 + out * 0.9 + end * 1.95], foreR: [0.4 * (1 - end), 0, 0], armL: [0.15 - end * 0.3, 0, -0.5 - out * 0.9 - end * 0.25], foreL: [0.4 + end * 0.7, 0, end], nod: end * 0.28, tilt: end * 0.12, wide: 0.12 + end * 0.12, stepL: out * 0.6 });
  },
  (b) => { // nobody here but you: on tiptoe, half in your helmet, looking over one shoulder and then the other
    const s = sin(PI * b * 0.5), look = sin(PI * b * 0.25), up = abs(s);
    return pose({ suck: 0.28 + 0.1 * cos(PI * b), x: s * 0.07, y: up * 0.05, yaw: look * 0.75, roll: -s * 0.08, tilt: look * 0.18, lean: 0.1, armR: [0.95 + s * 0.2, 0, 0.18], armL: [0.95 - s * 0.2, 0, -0.18], foreR: [0.9, 0, 0.1], foreL: [0.9, 0, -0.1], stepR: kick(s), stepL: kick(-s) });
  },
  (b) => { // it comes up from the boots, shaking harder and harder
    const k = b / 8, a = b * PI * 4, s = sin(a);
    return pose({ x: s * 0.03 * (0.4 + k), y: k * 0.05 + abs(s) * 0.03, roll: s * 0.05 * (0.4 + k), lean: 0.22 - k * 0.32, nod: -0.15 + k * 0.5, armR: [0.8 - k * 0.7, 0, 0.3 + k * 2.4 + s * 0.12], armL: [0.8 - k * 0.7, 0, -0.3 - k * 2.4 + s * 0.12], foreR: [1.1 * (1 - k), 0, 0], foreL: [1.1 * (1 - k), 0, 0], wide: 0.1 + k * 0.2, stepR: kick(s) * 0.35, stepL: kick(-s) * 0.35 });
  },
];

// Arms at right angles, like a signpost. u: forearm up (1) or down (-1).
const post = (r, l, more = {}) => pose({ armR: [0, 0, 1.45], armL: [0, 0, -1.45], foreR: [0, 0, r * 1.5], foreL: [0, 0, -l * 1.5], ...more });
const crate = (r, l, more = {}) => pose({ armR: [r, 0, 0.15], armL: [l, 0, -0.15], foreR: [1.55 - r * 0.6, 0, 0], foreL: [1.55 - l * 0.6, 0, 0], ...more });
const error = [
  (b) => snap(b, 1, [post(1, -1, { roll: 0.09, tilt: 0.2 }), post(-1, 1, { roll: -0.09, tilt: -0.2 }), post(1, 1, { yaw: 0.55, y: 0.04 }), post(-1, -1, { yaw: 0.55, nod: -0.25 }), post(-1, 1, { roll: -0.09, tilt: -0.2 }), post(1, -1, { roll: 0.09, tilt: 0.2 }), post(1, 1, { yaw: -0.55, y: 0.04 }), post(-1, -1, { yaw: -0.55, nod: -0.25 })]),
  (b) => snap(b, 0.5, [0, 0.35, 0.7, 0.7, 0.35, 0, -0.35, -0.7].map((yaw, i) => crate(0.55, 0.55, { yaw, nod: [0, 0, 0.2, -0.2, 0, 0, 0, 0.2][i], tilt: yaw * 0.3, stepR: i % 2 ? 0.3 : 0, stepL: i % 2 ? 0 : 0.3 }))),
  (b) => snap(b, 0.5, [crate(1.25, 0.1, { stepL: 0.8, roll: 0.08 }), crate(0.7, 0.7), crate(0.1, 1.25, { stepR: 0.8, roll: -0.08 }), crate(0.7, 0.7), crate(1.25, 0.1, { stepL: 0.8, roll: 0.08, yaw: 0.4 }), crate(1.6, 1.6, { yaw: 0.4, lean: -0.08 }), crate(0.1, 1.25, { stepR: 0.8, roll: -0.08, yaw: -0.4 }), crate(1.6, 1.6, { yaw: -0.4, lean: -0.08 })]),
  (b) => { // a current runs in at one glove and out at the other
    const w = (d) => sin(PI * (b * 0.5 - d)), t = (b % 4) - 3;
    return pose({ armR: [0, 0, 1.4 + w(0.35) * 0.4], foreR: [0, 0, w(0) * 0.95], armL: [0, 0, -1.4 - w(0.95) * 0.4], foreL: [0, 0, -w(1.3) * 0.95], roll: w(0.65) * 0.12, y: 0.02 + kick(w(0.65)) * 0.05, x: w(0.65) * 0.05, tilt: w(0.6) * 0.25, nod: bump(t, 0.6) * 0.3, wide: 0.15 });
  },
  (b) => { // stuck: does the same quarter over and over, sinks to one side, and hangs there
    const stuck = 1 - smooth((b - 3) * 2.5), t = (b * 2) % 1, jerk = smooth(t * 5) * stuck, dead = smooth((b - 3) * 1.6), twitch = (b % 1.5 < 0.22 ? sin(b * 70) : 0) * dead;
    return mix(post(-1 + jerk * 1.3, -1, { yaw: jerk * 0.3, tilt: jerk * 0.3 }), pose({ lean: 0.42, roll: 0.2 + twitch * 0.05, x: 0.08, y: -0.01, nod: -0.55 + twitch * 0.1, tilt: 0.3, armR: [0.55 + sin(b * 3) * 0.1, 0, 0.25 + twitch * 0.4], armL: [0.5 + sin(b * 3 + 1) * 0.1, 0, -0.1], foreR: [0.15, 0, 0], foreL: [0.1, 0, 0], suck: 0.18 }), dead);
  },
  (b) => { // starts itself again: up one notch at a time, then everything at once
    const k = Math.min(1, (Math.floor(b) + smooth((b % 1) * 6)) / 7), pop = bump(b - 6.9, 0.9), n = sin((b % 1) * 45) * Math.exp(-(b % 1) * 8) * 0.05;
    return pose({ suck: 0.85 * (1 - k), lean: 0.3 * (1 - k), nod: -0.3 + k * 0.35 + n, roll: n, y: pop * 0.14, armR: [0.8 * (1 - k), 0, 0.3 + k * 1.15 + pop], armL: [0.8 * (1 - k), 0, -0.3 - k * 1.15 - pop], foreR: [0, 0, 1.5 * k * (1 - pop)], foreL: [0, 0, -1.5 * k * (1 - pop)], wide: 0.1 + pop * 0.3 });
  },
];

const shuffle = [
  (b) => { // the Charleston: one boot forward, one boot back, and the arms the other way
    const s = sin(PI * b * 0.5), q = hop(b);
    return pose({ y: q * 0.07, x: s * 0.05, yaw: -s * 0.3, roll: s * 0.08, lean: 0.05 - s * 0.06, tilt: -s * 0.14, armR: [-s * 0.95 + 0.15, 0, 0.55], armL: [s * 0.95 + 0.15, 0, -0.55], foreR: [0.9, 0, 0.25], foreL: [0.9, 0, -0.25], stepR: kick(s) * 1.25, stepL: kick(-s) * 1.25, wide: 0.08 + q * 0.12 });
  },
  (b) => { // a scarecrow in the wind: elbows up, everything below them loose
    const s = sin(PI * b), t = sin(PI * b * 0.5);
    return pose({ x: t * 0.1, y: hop(b) * 0.055, roll: -t * 0.13, tilt: t * 0.3, armR: [0, 0, 1.45 + t * 0.12], armL: [0, 0, -1.45 + t * 0.12], foreR: [0, 0, -1.55 + s * 0.6], foreL: [0, 0, 1.55 + s * 0.6], stepR: kick(t) * 0.6, stepL: kick(-t) * 0.6, wide: 0.18 });
  },
  (b) => { // knees in, knees out, hands crossing over them
    const s = 0.5 - 0.5 * cos(PI * b), over = Math.floor(b / 2) % 2 ? 1 : -1;
    return pose({ lean: 0.24, y: s * 0.03, nod: 0.24, roll: over * s * 0.05, armR: [0.62 + over * s * 0.18, 0, 0.42 - s * 0.72], armL: [0.62 - over * s * 0.18, 0, -0.42 + s * 0.72], foreR: [0.35, 0, -0.15], foreL: [0.35, 0, 0.15], wide: 0.34 - s * 0.4, suck: 0.12, tilt: over * s * 0.12 });
  },
  (b) => { // creeps, sinks into the suit, and on the seventh beat: boo
    const s = sin(PI * b * 0.5), down = smooth((b - 3.6) / 1.6) * (1 - smooth((b - 6.85) * 9)), pop = smooth((b - 6.85) * 8), walk = 1 - smooth((b - 3.4) * 2), shiver = down * sin(b * 38) * 0.02;
    return pose({ suck: down, x: s * 0.06 * walk + shiver, y: hop(b) * 0.04 * walk + pop * 0.13, yaw: s * 0.4 * walk, armR: [(1.15 + s * 0.15) * (1 - pop) + 0.35 * pop, 0, 0.3 + pop * 2.0], armL: [(1.15 - s * 0.15) * (1 - pop) + 0.35 * pop, 0, -0.3 - pop * 2.0], foreR: [0.5 - s * 0.2 * walk, 0, pop * 0.3], foreL: [0.5 + s * 0.2 * walk, 0, -pop * 0.3], stepR: kick(s) * walk * 0.9, stepL: kick(-s) * walk * 0.9, wide: 0.1 + pop * 0.35, lean: pop * 0.12 + 0.08 * walk, nod: pop * 0.1 });
  },
  (b) => snap(b, 1, [ // the band stops: hold it, hold it
    pose({ armR: [0, 0, 1.45], armL: [0, 0, -1.45], foreR: [0, 0, 1.5], foreL: [0, 0, 1.5], roll: 0.12, tilt: -0.25, stepL: 0.7 }), pose({ armR: [0, 0, 1.45], armL: [0, 0, -1.45], foreR: [0, 0, 1.5], foreL: [0, 0, 1.5], roll: 0.16, tilt: 0.25, stepL: 0.7 }),
    pose({ armR: [0, 0, 1.45], armL: [0, 0, -1.45], foreR: [0, 0, -1.5], foreL: [0, 0, -1.5], roll: -0.12, tilt: 0.25, stepR: 0.7 }), pose({ armR: [0, 0, 1.45], armL: [0, 0, -1.45], foreR: [0, 0, -1.5], foreL: [0, 0, -1.5], roll: -0.16, tilt: -0.25, stepR: 0.7 }),
    pose({ armR: [0.2, 0, 2.6], armL: [0.2, 0, -2.6], wide: 0.4, nod: 0.3, y: 0.05 }), pose({ armR: [0.2, 0, 2.2], armL: [0.2, 0, -2.2], foreR: [0, 0, 0.6], foreL: [0, 0, -0.6], wide: 0.4, nod: -0.1 }), pose({ suck: 0.8, armR: [0.9, 0, 0.3], armL: [0.9, 0, -0.3] }), pose({ y: 0.12, armR: [0.1, 0, 1.7], armL: [0.1, 0, -1.7], wide: 0.35, nod: 0.2 })]),
  (b) => { // the trumpet's part: leans back and plays one that is not there
    const s = sin(PI * b * 0.25), f = sin(PI * b * 2) * 0.1;
    return pose({ x: s * 0.1, y: hop(b) * 0.025, lean: -0.12 - abs(s) * 0.12, yaw: s * 0.5, roll: -s * 0.12, nod: 0.2 + abs(s) * 0.2, armR: [1.5, 0, 0.12], foreR: [0.75 + f, 0, -0.5], armL: [1.35, 0, -0.1], foreL: [1.0, 0, 0.55], stepR: kick(sin(PI * b)) * 0.3, stepL: kick(-sin(PI * b)) * 0.3, wide: 0.16 });
  },
];

// "Pay" on the first beat, "day" on the second, and the lever of the till on the third.
const till = (b) => { const pay = smooth(b * 5) * (1 - smooth((b - 2.6) * 5)), day = smooth((b - 0.95) * 5) * (1 - smooth((b - 2.6) * 5)), pull = bump(b - 2.6, 1.3); return { pay, day, pull }; };
const cheer = (b, rest) => {
  const { pay, day, pull } = till(b), done = smooth((b - 3.7) * 2.5);
  const shout = pose({ x: (pay - day) * 0.04, y: (bump(b, 0.8) + bump(b - 1, 0.8)) * 0.12, roll: (day - pay) * 0.1, nod: (pay + day) * 0.14 - pull * 0.3, lean: pull * 0.2, armR: [0.3 + pull * 0.9, 0, 0.42 + pay * 2.25], armL: [0.3 + pull * 0.9, 0, -0.42 - day * 2.25], foreR: [0.35 + pull * 1.1, 0, 0], foreL: [0.35 + pull * 1.1, 0, 0], stepL: bump(b, 0.8) * 0.5, stepR: bump(b - 1, 0.8) * 0.5, wide: 0.14 + pull * 0.15 });
  return done ? mix(shout, rest, done) : shout;
};
const hips = (b, more = {}) => { const s = sin(PI * b), q = sin(PI * b * 2); return pose({ x: s * 0.09, y: abs(q) * 0.03, roll: -s * 0.2, yaw: s * 0.22, tilt: s * 0.16, armR: [0.75 + q * 0.18, 0, 0.32], armL: [0.75 - q * 0.18, 0, -0.32], foreR: [1.05, 0, -0.1], foreL: [1.05, 0, 0.1], stepR: kick(-s) * 0.5, stepL: kick(s) * 0.5, wide: 0.16, ...more }); };
const payday = [
  (b) => cheer(b, hips(b)),
  (b) => { const turn = smooth((b - 4) / 3); return cheer(b, hips(b, { yaw: turn * PI * 2, armR: [0.1, 0, 1.5], armL: [0.1, 0, -1.5], foreR: [0, 0, 0.5], foreL: [0, 0, -0.5] })); },
  (b) => { // a fat stack in the left hand, and the right deals it out over everybody's heads
    const t = (b * 2) % 1, flick = smooth(t * 4) * (1 - smooth((t - 0.45) * 2.5)), s = sin(PI * b * 0.5);
    return pose({ x: s * 0.08, y: hop(b) * 0.035, roll: -s * 0.1, yaw: s * 0.5, lean: -0.08, nod: 0.12, tilt: s * 0.1, armL: [1.25, 0, -0.05], foreL: [0.55, 0, 0.35], armR: [1.35 - flick * 0.1, 0, 0.08 + flick * 0.45], foreR: [0.75 - flick * 0.55, 0, -0.5 + flick * 0.75], stepR: kick(s) * 0.35, stepL: kick(-s) * 0.35, wide: 0.16 });
  },
  (b) => { // cha-cha-cha: over to one side in three quick ones, and back
    const t = b % 4, go = smooth(t / 1.8) * (1 - smooth((t - 2) / 1.8)), quick = (t % 2) > 0.9 ? sin(PI * b * 4) : sin(PI * b * 2) * 0.6;
    return hips(b, { x: go * 0.4 - 0.2, yaw: (go - 0.5) * 0.7, stepR: kick(quick) * 0.55, stepL: kick(-quick) * 0.55, y: abs(quick) * 0.03 });
  },
  (b) => { // counts it, bent over it, so that nobody sees how much it is
    const c = sin(PI * b * 2), look = smooth((b - 5.6) * 4) * (1 - smooth((b - 7.3) * 4));
    return pose({ suck: 0.2, lean: 0.24 - look * 0.2, nod: -0.28 + look * 0.35, yaw: look * 0.8 * (b < 6.5 ? 1 : 1 - smooth((b - 6.5) * 3) * 2), roll: sin(PI * b) * 0.05, armR: [1.0, 0, 0.08], foreR: [0.95 + c * 0.22, 0, -0.45], armL: [1.0, 0, -0.08], foreL: [0.85, 0, 0.45], x: sin(PI * b) * 0.03 });
  },
  (b) => { const k = b / 8, s = sin(PI * b); return hips(b, { roll: -s * (0.1 + k * 0.15), armR: [0.75 * (1 - k), 0, 0.32 + k * 2.2 + s * 0.1], armL: [0.75 * (1 - k), 0, -0.32 - k * 2.2 + s * 0.1], foreR: [1.05 * (1 - k), 0, 0], foreL: [1.05 * (1 - k), 0, 0], y: k * 0.04 + hop(b) * 0.05, nod: k * 0.25 }); },
];

export const DANCES = {
  nightshift: [nightshift, [0, 1, 0, 3, 2, 1, 2, 3, 0, 1, 0, 3, 4, 4, 5, 5]],
  error: [error, [0, 2, 0, 1, 3, 1, 3, 2, 0, 2, 0, 1, 4, 4, 5, 3]],
  shuffle: [shuffle, [0, 1, 0, 3, 2, 1, 2, 3, 5, 2, 5, 1, 0, 1, 0, 3, 4, 4, 4, 3, 0, 2, 1, 3]],
  payday: [payday, [0, 1, 0, 1, 2, 3, 2, 3, 4, 4, 5, 5, 0, 1, 0, 1]],
};
