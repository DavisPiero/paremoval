// What they say out loud, and roar. The clever six have words (constants/voices.js); everybody has a roar. The whole
// crew hears the same line: ['say', id, kind, moment, n, x, y, z], n counted from 0 as in the list, and ['roar', id, kind, x, y, z].
import { TALKS } from '../constants/horror.js';
import { VOICES } from '../constants/voices.js';

const NEWS = ['spot', 'hit'], MUST = ['locker', 'loose', 'risen']; // MUST: you need to hear these, whatever it was saying

// Says something that suits the moment, unless it has only just spoken. Every line of a list comes round before one is heard twice.
export function say(m, job, moment) {
  const lines = VOICES[m.kind]?.[moment], t = job.mood?.talk, now = job.sim.tick / 60; if (!lines || !t) return false;
  if (!MUST.includes(moment) && now - t.at < (NEWS.includes(moment) ? TALKS.news : TALKS.chat)) return false;
  const key = `${m.kind} ${moment}`, bag = t.bags[key]?.length ? t.bags[key] : (t.bags[key] = lines.map((_, i) => i));
  let k = Math.floor(job.rng() * bag.length); if (bag.length > 1 && bag[k] === t.last[key]) k = (k + 1) % bag.length;
  const [n] = bag.splice(k, 1); t.last[key] = n; t.at = now;
  job.arsenal.tell('say', m.id, m.kind, moment, n, m.x, m.y + m.is.tall * 0.85, m.z); return true;
}
export const roar = (m, job) => job.arsenal.tell('roar', m.id, m.kind, m.x, m.y + m.is.tall * 0.8, m.z);
