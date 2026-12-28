// The line under the money: what the crew has promised to fetch, and how many hall passes it has.
import { ERRANDS, STAFF, STAFF_IDS } from '../../../shared/constants/errands.js';
import { MARKS } from '../../../shared/levels/cameras.js';
import { SITES } from '../../../shared/levels/sites.js';

const NOTHING = { errands: null };
export function errandLines(view) {
  const { errands, stage, items, site } = view || NOTHING, out = []; if (!errands || !['hq', 'site'].includes(stage.kind)) return out;
  for (const who of STAFF_IDS) {
    const e = errands[who], q = ERRANDS[e.id], here = stage.kind === 'site' && items.find((i) => i.quest === who); if (!q) continue;
    if (e.state === 'got') { if (stage.kind === 'hq') out.push(`${q.name}: give it to ${STAFF[who].name}`); } else if (e.state === 'taken' && (stage.kind === 'hq' || q.site === stage.site)) out.push(stage.kind === 'hq' ? `${q.name}: ${SITES[q.site].name}` : here?.slot >= 0 ? `${q.name}: in the cart` : `Find: ${q.name}`);
  }
  if (view.passes && (stage.kind === 'hq' || site?.secret === 'shut')) out.push(`${view.passes} hall pass${view.passes > 1 ? 'es' : ''}`);
  return out;
}
// In the arcade: what you have read of the vault's code so far, until it is open.
export const vaultLine = (view, me) => { const code = view.crew[me]?.code; return !code || !view.desk || view.desk.open || code.every((c) => c === null) ? [] : [`Vault: ${code.map((c) => (c === null ? '?' : MARKS[c])).join(', ')}`]; };
