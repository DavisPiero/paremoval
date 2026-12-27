// What a building sounds like when nobody is there. Everything here has a place: a noise comes out of a
// real room near you, through its walls, and something that walks, walks from one spot to another.
// How often and how close depends on your mood (shared/sim/mood.js), which you are never told. When little
// has happened there is next to nothing to hear. Before something happens there is nothing at all.
// Most of it means nothing. shared/sim/scares.js decides what happens to you; this only makes it heard.
import { HORROR, MOODS } from '../../../shared/constants/horror.js';

// What each place does by itself. Now and then, anywhere: something is still broadcasting.
const AMBIENT = { house: ['groan', 'creak', 'knock', 'overhead'], hospital: ['drip', 'clang', 'groan', 'rattle'], construction: ['clang', 'groan', 'scrape', 'hook'], tunnel: ['drip', 'drip', 'groan', 'rail'], graveyard: ['whisper', 'owl', 'crow', 'creak'], arcade: ['jingle', 'broadcast', 'clang', 'rattle'], theatre: ['oldTape', 'creak', 'overhead', 'broadcast'], museum: ['bell', 'groan', 'knock', 'rattle'], fair: ['jingle', 'creak', 'rattle', 'groan'], snow: ['gust', 'gust', 'groan', 'crack'], ship: ['clang', 'groan', 'drip', 'hull'], underworld: ['choir', 'groan', 'chains', 'whisper'] };
const STRAY = ['broadcast', 'farSiren', 'oldTape'];
// By mood: s between two noises, m away, chance that it comes from behind you, how loud the drone underneath is, how loud the air.
const LEVEL = {
  calm: { gap: [20, 48], far: [13, 30], behind: 0.5, drone: 0, air: 1 },
  uneasy: { gap: [12, 30], far: [8, 20], behind: 0.7, drone: 0.05, air: 0.7 },
  tension: { gap: [7, 19], far: [5, 13], behind: 0.85, drone: 0.12, air: 0.4 },
  danger: { gap: [30, 60], far: [10, 20], behind: 0.5, drone: 0, air: 1 }, // it speaks for itself
  relief: { gap: [40, 80], far: [16, 30], behind: 0.5, drone: 0, air: 0.8 },
};
// Sounds of the list in scares.js that are simply one sound in one place: name, loudness, how far it carries (m), rate, behind a wall.
const ONE = {
  drop: ['fallen', 1, 34, 1, 0.45], hook: ['hook', 1, 30, 1, 0.3], ring: ['phone', 0.9, 40, 1, 0.5], flatline: ['flatline', 0.5, 26, 1, 0.5], brown: ['brown', 0.9, 40, 1, 0],
  clap: ['clap', 0.9, 45, 1, 0.3], rattle: ['rattle', 1, 26, 1, 0.3], case: ['glass', 1, 45, 1, 0.5], toll: ['bigBell', 1.4, 110, 0.9, 0.3], digging: ['digging', 1, 26, 1, 0.35], organ: ['jingle', 1.2, 60, 0.72, 0.4],
  laugh: ['giggle', 0.9, 30, 0.9, 0.5], mayday: ['mayday', 0.8, 34, 1, 0.4], hymn: ['choir', 1.1, 45, 1, 0.45], knock: ['threeKnocks', 1, 22, 1, 0], handle: ['locker', 0.8, 14, 0.75, 0],
};
const any = (list) => list[Math.floor(Math.random() * list.length)], vary = (r = 0.08) => 1 + (Math.random() - 0.5) * 2 * r, between = ([a, b]) => a + Math.random() * (b - a);

// feet: what every monster walks on (foley.js).
export function createUnease(sfx, feet) {
  let mood = 'calm', ambient = 9, silence = 0, shadow = 0, echo = [], strolling = false, moving = [], drone = 0, air = 1, clock = 0;
  const self = {
    shake: 0, // something very heavy goes by: 0..1
    info: { mood, pressure: 0, last: '' }, // for the F3 panel
    get mute() { return silence > 0; }, // in a silence you still hear yourself, and only yourself
    reset() { mood = 'calm'; ambient = 9; silence = shadow = drone = 0; air = 1; echo = []; moving = []; self.shake = 0; },
    // What just happened. Returns true for a real fright, so that the rest of the game holds its breath.
    hear(news, { sim, me, cur, yaw }) {
      let shock = false; const loud = HORROR.sound;
      for (const [what, who, trick, x, y, z, more] of news) {
        if (what !== 'trick') continue;
        const own = who === me, at = [x, y, z], behind = (far) => [cur.x + Math.sin(yaw) * far, 0.1, cur.z + Math.cos(yaw) * far];
        if (trick === 'dark') { const r = sim.level.rooms.find((o) => o.id === more[0]); if (r && !more[2]) sfx.play('lampOut', { at: [r.x + r.w / 2, 2.4, r.z + r.d / 2], gain: 0.8, reach: 24, over: true }); } // both of them hear the rest of these too
        else if (trick === 'knock') sfx.play('threeKnocks', { at, gain: loud, reach: 22, over: own });
        else if (trick === 'howl') sfx.play('howl', { gain: 1.1, over: true });
        else if (trick === 'spared') { sfx.play(more === 'clown' ? 'giggle' : `${more}Talk`, { at, gain: 1.4, rate: 0.82, reach: 26, over: own }); if (own) silence = 2.2; }
        else if (trick === 'boo') { sfx.play('shriek', { at: own ? null : at, gain: own ? 1.5 : 1, reach: 40, over: true }); if (own) { silence = 0; shock = true; sfx.play('sting', { gain: 1.2, over: true }); } }
        else if (!own) continue;
        else if (trick === 'mood') { [mood, self.info.pressure, self.info.last] = [MOODS[more[0]] || 'calm', more[1], more[2]]; self.info.mood = mood; }
        else if (trick === 'ear') sfx.play('ear', { at: behind(0.45), gain: 1, over: true });
        else if (trick === 'steps') shadow = more;
        else if (trick === 'hush') silence = more;
        else if (trick === 'cry') sfx.play(`${more}${Math.random() < 0.5 ? 'Call' : 'Talk'}`, { at, gain: 1.1 * loud, rate: 0.86, wall: 0.8, reach: 70 });
        else if (trick === 'lungs') sfx.play('lungs', { at, gain: 0.9 * loud, wall: 0.25, reach: 13 });
        else if (trick === 'handle') { sfx.play('locker', { at, gain: 0.8, rate: 0.75, reach: 14, over: true }); setTimeout(() => sfx.play('rattle', { at, gain: 0.6, rate: 0.8, reach: 14 }), 260); }
        else if (trick === 'game') sfx.play('jingle', { at, gain: 0.9 * loud, reach: 24 });
        else if (trick === 'set') { sfx.play('sweep', { at, gain: 0.7 * loud, reach: 22 }); sfx.play('oldTape', { at, gain: 0.8 * loud, reach: 20 }); }
        else if (trick === 'pace') { const [sound, metres, gain] = feet[more[2]] || ['step', 0.8, 0.6]; if (sound) moving.push({ from: at, to: [more[0], y, more[1]], speed: 1.5, every: metres, left: 0, sound, gain: gain * 1.2 * loud, wall: 0.4, reach: 24, gone: 0 }); }
        else if (trick === 'overhead') moving.push({ from: at, to: [more[0], y, more[1]], speed: 1.15, every: 0.85, left: 0, sound: 'overhead', gain: 1.1 * loud, wall: 0.2, reach: 16, gone: 0 });
        else if (trick === 'vents') { sfx.play('duct', { at, gain: 0.8, reach: 18 }); moving.push({ from: at, to: [more[0], y, more[1]], speed: 3.4, every: 0.42, left: 0, sound: 'skitter', gain: 0.9 * loud, wall: 0.3, reach: 18, gone: 0 }); }
        else if (trick === 'chains') moving.push({ from: at, to: [more[0], y, more[1]], speed: 1.1, every: 1.5, left: 0, sound: 'chains', gain: 0.8 * loud, wall: 0.35, reach: 24, gone: 0 });
        else if (trick === 'drag') { sfx.play('dragged', { at, gain: loud, wall: 0.35, reach: 26 }); setTimeout(() => sfx.play('dragged', { at: [more[0], y, more[1]], gain: 0.9 * loud, wall: 0.45, reach: 26, rate: 0.92 }), 3600); }
        else if (trick === 'rail') { sfx.play('rail', { at, gain: 0.9 * loud, reach: 32, rate: vary() }); setTimeout(() => sfx.play('rail', { at: [more[0], y, more[1]], gain: 0.6 * loud, reach: 32, rate: 0.94 }), 1500); }
        else if (trick === 'train') { sfx.play('train', { at, gain: 1.3 * loud, wall: 0.3, reach: 60 }); moving.push({ quake: 8, gone: 0 }); }
        else if (ONE[trick]) { const [name, gain, reach, rate, wall] = ONE[trick]; sfx.play(name, { at, gain: gain * loud, reach, rate: vary(0.04) * rate, wall }); }
      }
      return shock;
    },
    // Your foot came down.
    stepped() { if (shadow > 0) echo.push(0.17); },
    // Once a frame, before anything else is played. step: what your own feet sound like here.
    update(dt, { sim, cur, yaw, site, walking, hunted, calm, fear, step, airs }) {
      clock += dt; silence -= dt; shadow -= dt; self.shake = 0;
      if (cur.out > 0) { silence = shadow = 0; moving = []; }
      if (silence > 0) sfx.hush(0.03);
      // Somebody walks when you walk. When you stop, they take one step more.
      if (shadow > 0 && strolling && !walking) echo.push(0.42);
      strolling = walking;
      const mute = silence > 0;
      echo = echo.map((t) => t - dt).filter((t) => { if (t <= 0) sfx.play(step, { at: [cur.x + Math.sin(yaw) * 2.3, 0.1, cur.z + Math.cos(yaw) * 2.3], gain: 0.75, rate: vary(0.06) * 0.86, reach: 14, over: mute }); return t > 0; });
      // Whatever is on its way from one spot to another.
      moving = moving.filter((m) => {
        m.gone += dt;
        if (m.quake) { self.shake = Math.max(self.shake, Math.sin(Math.PI * Math.min(1, m.gone / m.quake)) ** 2); return m.gone < m.quake; }
        const long = Math.hypot(m.to[0] - m.from[0], m.to[2] - m.from[2]), done = m.gone * m.speed, k = long ? done / long : 1;
        if ((m.left -= dt * m.speed) <= 0) { m.left = m.every * vary(0.12); sfx.play(m.sound, { at: [m.from[0] + (m.to[0] - m.from[0]) * k, m.from[1], m.from[2] + (m.to[2] - m.from[2]) * k], gain: m.gain, rate: vary(0.08), wall: m.wall, reach: m.reach }); }
        return k < 1;
      });
      if (!site) return;
      const now = LEVEL[mood]; drone += (now.drone * HORROR.sound - drone) * Math.min(1, dt * 0.15); air += (now.air - air) * Math.min(1, dt * 0.2);
      if (drone > 0.004 && !mute && !hunted) sfx.loop('dread', drone, { key: 'drone', rate: 0.6 });
      // The air itself comes and goes. For long stretches there is next to nothing, and you listen harder.
      const swell = 0.18 + 0.82 * Math.min(1, Math.max(0, 0.5 + 0.75 * (Math.sin(clock * 0.071) + Math.sin(clock * 0.043 + 2))));
      sfx.loop(airs, ((calm ? 0.2 : 0.3) * air + fear * 0.12) * Math.max(swell, hunted ? 0.8 : 0), { rate: 1 - fear * 0.08 });
      if (mute || (ambient -= dt) > 0) return;
      ambient = between(now.gap) / Math.max(0.2, HORROR.sound);
      // Out of a real room, if there is one at the right distance; behind you, more often than not.
      const rooms = sim.level.rooms || [], fits = [];
      for (const r of rooms) {
        if (cur.x > r.x && cur.x < r.x + r.w && cur.z > r.z && cur.z < r.z + r.d) continue;
        const x = r.x + r.w * (0.25 + Math.random() * 0.5), z = r.z + r.d * (0.25 + Math.random() * 0.5), d = Math.hypot(x - cur.x, z - cur.z);
        if (d > now.far[0] && d < now.far[1]) fits.push([x, z, (x - cur.x) * -Math.sin(yaw) + (z - cur.z) * -Math.cos(yaw) < 0]);
      }
      const back = Math.random() < now.behind, list = fits.filter((f) => f[2] === back), spot = any(list.length ? list : fits); if (!spot) return;
      const name = Math.random() < 0.08 ? any(STRAY) : any(AMBIENT[site]);
      sfx.play(name, { at: [spot[0], name === 'overhead' ? 3.2 : 1.4, spot[1]], gain: 0.8 * HORROR.sound, rate: vary(0.2), wall: 0.5, reach: 34 });
    },
  };
  return self;
}
