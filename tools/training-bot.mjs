// Runs the loop in the training room at headquarters with nothing but keys and a turning head: the same
// inputs a player gives. Used by tools/level-bench.mjs, and in the browser by tools/smoke.mjs.
import { TRAINING } from '../shared/levels/hq.js';

// One step of it. s: the state of the player, as playerState gives it. m: what the bot remembers ({} at first).
// Returns the input for this step, or null once it stands past the finish.
export function trainingStep(s, m) {
  const { start, over, under, up, corner, first, second, finish } = TRAINING, go = (x, z, more = {}) => ({ yaw: Math.atan2(-(x - s.x), -(z - s.z)), pitch: 0, forward: 1, sprint: true, ...more }), near = ([x, z], r) => Math.hypot(s.x - x, s.z - z) < r;
  m.leg ??= 'start'; m.t = (m.t || 0) + 1; m.jumps ??= 0;
  const tap = (when) => { const press = when && !m.held; m.held = when; return press; }; // a key goes down once
  switch (m.leg) {
    case 'start': if (near(start, 0.4)) m.leg = 'over'; return go(...start, { sprint: false });
    case 'over': if (s.x < over[0] - 1) m.leg = 'under'; return go(over[0] - 3, over[1], { jump: tap(s.x < over[0] + 1.7 && s.x > over[0]) });
    case 'under': if (s.x < under[0] - 1.4) m.leg = 'up'; return go(under[0] - 3, under[1], { crouch: s.x < under[0] + 2.6 });
    case 'up': if (s.y > TRAINING.floor - 0.1 && s.grounded) m.leg = 'corner'; return go(up[0] - 1, up[1], { jump: tap(s.x < -25.2 && (s.grounded || s.vy < 1.5)) });
    case 'corner': if (near(corner, 0.5)) m.leg = 'back'; return go(...corner, { sprint: false });
    case 'back': if (near([-31.2, first[1]], 0.5)) m.leg = 'first'; return go(-31.2, first[1], { sprint: false });
    case 'first': if (s.grounded && s.x > first[0] - 1.4 && s.y > 1.4 && s.y < 1.7) m.leg = 'side'; return go(first[0] + 2, first[1], { crouch: s.x > -29.6 && s.grounded, jump: tap(s.x > -27.9 && s.y > 1.8 && s.grounded || !s.grounded && s.x > -24 && s.vy < -2) });
    case 'side': if (near([-21.8, -7.2], 0.35)) m.leg = 'second'; return go(-21.8, -7.2, { sprint: false });
    case 'second': if (s.x > second[0] - 0.4 && s.grounded && s.y > 1) m.leg = 'finish'; { const hopped = m.hopped ||= s.hop; return go(s.x + 4, hopped ? second[1] : s.grounded ? -8.0 : -7.9, { jump: tap(s.x > -19.6 && s.grounded || !s.grounded && !hopped && s.vy < -1.5 || hopped && s.vy < -2 && s.x > -14.5) }); }
    case 'finish': if (s.x > finish[0] - 0.3) return null; return go(...finish);
  }
  return null;
}
