// The hats you have earned. Yours for good: kept in this browser beside your outfit, whatever becomes of the
// job, alone or in a crew. A friend's hat is simply shown; nobody checks it.
// store: where it is kept (localStorage). tell(names): said once, when something new is yours.
import { HATS } from '../../../shared/constants/goods.js';
import { SITES } from '../../../shared/levels/sites.js';

const KEY = 'paremoval.earned';
export function createUnlocks(store, tell = () => {}) {
  const got = { homes: [], quests: 0 };
  try { const s = JSON.parse(store.getItem(KEY)) || {}; got.homes = [...new Set((Array.isArray(s.homes) ? s.homes : []).filter((h) => Object.hasOwn(SITES, h)))]; if (Number.isInteger(s.quests) && s.quests > 0) got.quests = s.quests; } catch { /* a broken record starts fresh */ }
  const has = (n) => { const u = HATS[n]?.unlock; return !!HATS[n] && (!u || (u.site ? got.homes.includes(u.site) : got.quests >= u.quests)); };
  let days = null, quests = 0; // where this job stood when we last looked: only what happens from now on counts
  return {
    has,
    get quests() { return got.quests; },
    // How you get it, in a line.
    how(n) { const u = HATS[n]?.unlock; return !u ? '' : u.site ? `Bring the quota home from the ${SITES[u.site].name.toLowerCase()}.` : u.quests === 1 ? 'Finish a quest.' : `Finish ${u.quests} quests. You have done ${got.quests}.`; },
    // Every frame, with what the job shows everybody (null when there is no news yet).
    look(view) {
      if (!view) return;
      const done = view.questsDone || 0, first = days === null, home = !first && view.day > days && view.last?.paid && view.last.site, more = first ? 0 : Math.max(0, done - quests);
      days = view.day; quests = done;
      if (!more && !(home && !got.homes.includes(home))) return;
      const before = HATS.map((_, n) => has(n));
      if (home && !got.homes.includes(home)) got.homes.push(home);
      got.quests += more;
      try { store.setItem(KEY, JSON.stringify(got)); } catch { /* yours until you leave, then */ }
      const fresh = HATS.filter((_, n) => has(n) && !before[n]).map((h) => h.name);
      if (fresh.length) tell(fresh);
    },
  };
}
