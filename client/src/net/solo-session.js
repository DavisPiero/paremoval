// Playing alone: the whole job runs right here, with no server at all. Money and upgrades
// are kept in this browser.
import { Job, packMonster, unpackMonster } from '../../../shared/sim/job.js';
import { sanitizeInput } from '../../../shared/schemas/input.js';

const SAVE = 'paremoval.job';

export function soloSession(R, { seed, start, outfit, keep, quick, horror, mood }) {
  let saved = null;
  try { saved = keep ? JSON.parse(localStorage.getItem(SAVE)) : null; } catch { /* a broken save starts fresh */ }
  const job = new Job(R, { seed, start, saved, quick, horror, force: mood });
  job.addPlayer('me', outfit);
  let kept = '';
  const session = {
    me: 'me', code: null, crew: [], shift: { x: 0, y: 0, z: 0 }, jump: null, onStage: () => {}, job,
    get sim() { return job.sim; },
    get view() { return job.view; },
    get monsters() { return job.monsters.map((m) => unpackMonster(packMonster(m))).map((m, i) => Object.assign(m, { x: job.monsters[i].x, y: job.monsters[i].y, z: job.monsters[i].z, yaw: job.monsters[i].yaw })); },
    step(cmd) {
      job.play('me', sanitizeInput(cmd));
      job.step();
      if (!keep) return;
      const now = JSON.stringify(job.save);
      if (now !== kept) { kept = now; localStorage.setItem(SAVE, now); }
    },
    order: (o) => job.order('me', o),
    news() { const n = job.arsenal.news; job.arsenal.news = []; return n; }, // see Arsenal.news
    refresh() {},
    others: () => [],
  };
  job.onStage = () => session.onStage();
  return session;
}
