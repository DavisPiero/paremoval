// What pressing E would do right now. The game rules use it to act, and the screen uses it
// for the prompt, so the words always match what happens.
import { JOB, PLAYER } from '../constants/game.js';
import { GOODS, MONSTERS, OUTFIT, SHOP, priceOf } from '../constants/goods.js';
import { SITES } from '../levels/sites.js';
import { rayLeaves } from './doors.js';

export const eyeOf = (p) => ({ x: p.pos.x, y: p.pos.y + (p.crouched ? PLAYER.crouchEyeHeight : PLAYER.eyeHeight), z: p.pos.z });
export const gazeOf = (p) => { const c = Math.cos(p.pitch); return { x: -Math.sin(p.yaw) * c, y: Math.sin(p.pitch), z: -Math.cos(p.yaw) * c }; };

// Nothing solid between two points (door leaves count). short: stop this far before the end.
export function clearLine(sim, a, b, short = 0) {
  const d = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, len = Math.hypot(d.x, d.y, d.z);
  if (len <= short + 0.01) return true;
  d.x /= len; d.y /= len; d.z /= len;
  const far = len - short;
  if (sim.world.castRay(new sim.R.Ray(a, d), far, true, sim.R.QueryFilterFlags.ONLY_FIXED)) return false;
  return rayLeaves(sim.leaves, a, d, far) >= far;
}

const money = (n) => `$${n.toLocaleString('en-US')}`;
export const loadOf = (view, id) => view.items.reduce((n, i) => n + (i.by === id ? GOODS[i.kind].weight : 0), 0);
export const pocketsOf = (view) => JOB.pockets + (view.up.pockets || 0);

// view: the job as everyone sees it. monsters: the live list. Returns { id, label, able } or null.
export function findTarget(sim, view, monsters, id) {
  const p = sim.players.get(id), { level } = sim;
  if (!p || p.out > 0) return null;
  if (p.hide >= 0) return { id: 'unhide', label: 'Climb out', able: true };
  const eye = eyeOf(p), dir = gazeOf(p), load = loadOf(view, id), room = pocketsOf(view) - load;
  let best = null, bestScore = 0.8;
  // Close to where you look wins; near things are forgiving about aim.
  const offer = (pos, short, make, reach = JOB.reach) => {
    const x = pos[0] - eye.x, y = pos[1] - eye.y, z = pos[2] - eye.z, d = Math.hypot(x, y, z) || 1e-3;
    if (d > reach) return;
    const score = (x * dir.x + y * dir.y + z * dir.z) / d + 0.12 * (1 - d / reach);
    if (score <= bestScore || !clearLine(sim, eye, { x: pos[0], y: pos[1], z: pos[2] }, short)) return;
    bestScore = score; best = make();
  };

  for (const m of monsters) if (m.state === 'dazed') offer([m.x, m.y + 0.5, m.z], 0.3, () => {
    const has = view.items.some((i) => i.by === id && i.kind === 'catalyst');
    return { id: `trap:${m.id}`, label: has ? `Trap ${MONSTERS[m.kind].name}` : 'You need an empty catalyst', able: has };
  }, 3);
  for (const i of view.items) if (!i.by && !i.gone) offer([i.x, i.y + 0.15, i.z], 0.35, () => {
    const g = GOODS[i.kind], fits = g.weight <= room;
    return { id: `item:${i.id}`, label: fits ? `Pick up ${i.name || g.name}${i.value ? ` ${money(i.value)}` : ''}` : `${i.name || g.name}: hands full`, able: fits };
  });
  level.lockers.forEach((l, k) => offer([l.pos[0] + l.face[0] * 0.3, 1.3, l.pos[2] + l.face[1] * 0.3], 0.45, () => {
    const taken = view.hiding.includes(k);
    return { id: `hide:${k}`, label: taken ? 'Somebody is in there' : 'Hide inside', able: !taken };
  }, 2));

  if (level.van) {
    const s = view.site, v = level.van, goods = view.items.filter((i) => i.by === id && i.value);
    offer(v.hopper, 0.6, () => ({ id: 'bank', label: goods.length ? `Load the van ${money(goods.reduce((n, i) => n + i.value, 0))}` : 'The van: bring goods here', able: goods.length > 0 }));
    offer(v.catalyst, 0.4, () => ({ id: 'catalyst', label: s.catalysts < 1 ? 'No catalysts left' : room < 1 ? 'Hands full' : `Take an empty catalyst (${s.catalysts} left)`, able: s.catalysts > 0 && room >= 1 }));
    offer(v.aid, 0.4, () => ({ id: 'aid', label: s.aid > 0 ? `Patch yourself up (${s.aid} left)` : 'First aid box is empty', able: s.aid > 0 }));
    offer(v.lever, 0.4, () => ({
      id: 'leave', able: true,
      label: s.banked >= s.quota ? `Drive home with ${money(s.banked)}` : s.sure > 0 ? 'Sure? Quota not met: you get nothing' : `Leave early (quota ${money(s.banked)} of ${money(s.quota)})`,
    }));
  }
  for (const spot of level.spots || []) offer(spot.pos, 0.5, () => {
    const [what, arg] = spot.id.split(':');
    if (what === 'contract') { const c = view.contracts[arg]; return { id: spot.id, label: view.chosen === Number(arg) ? `${SITES[c.site].name}: taken` : `Take contract: ${SITES[c.site].name}`, able: view.chosen !== Number(arg) }; }
    if (what === 'van') return { id: 'go', label: view.chosen < 0 ? 'Pick a contract on the board first' : `Drive to: ${SITES[view.contracts[view.chosen].site].name}`, able: view.chosen >= 0 };
    if (what === 'shop') {
      const owned = view.up[arg] || 0, g = SHOP[arg], price = priceOf(arg, owned);
      return owned >= g.most ? { id: spot.id, label: `${g.name}: you have the best`, able: false }
        : { id: spot.id, label: `${view.money < price ? 'Too dear' : 'Buy'}: ${g.name} (${g.what}) ${money(price)}`, able: view.money >= price };
    }
    const o = view.crew[id]?.outfit;
    return { id: spot.id, label: `Change ${arg === 'color' ? 'suit colour' : `${arg}${OUTFIT[arg] && o ? `: ${OUTFIT[arg][o[arg]]}` : ''}`}`, able: true };
  });
  return best;
}
