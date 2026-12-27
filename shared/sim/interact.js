// What pressing E would do right now. The game rules use it to act, and the screen uses it
// for the prompt, so the words always match what happens.
import { CART, JOB, MATE } from '../constants/game.js';
import { GOODS } from '../constants/goods.js';
import { SITES } from '../levels/sites.js';
import { slotAt } from './cart.js';
import { rayLeaves } from './doors.js';
import { eyeOf, gazeOf } from './math.js';
import { offerGear, offerRide } from './places.js';

export { eyeOf, gazeOf };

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
export const heldBy = (view, id) => view.items.find((i) => i.by === id);
export const inLift = (lift, x, z) => !!lift && x > lift.x0 && x < lift.x1 && z > lift.z0 && z < lift.z1;

// What the crew has gathered: aboard counts towards leaving, all is what the screen shows.
// Things in somebody's beam count for neither, until they are put down.
export function haul(view, level) {
  let aboard = 0, all = 0;
  const cartIn = view.cart && inLift(level.lift, view.cart.x, view.cart.z);
  for (const i of view.items) {
    if (i.by || !i.value) continue;
    const there = i.slot >= 0 ? cartIn : inLift(level.lift, i.x, i.z);
    if (there) aboard += i.value;
    if (there || i.slot >= 0) all += i.value;
  }
  return { aboard, all };
}

const STATIONS = { board: 'Look at the contracts', shop: 'Shop', locker: 'Open your locker' };

// view: the job as everyone sees it. monsters: the live list. mates: the others,
// [{ id, name, x, y, z, free }]. Returns { id, key, label, able } or null.
export function findTarget(sim, view, monsters, id, mates = []) {
  const p = sim.players.get(id), { level } = sim, site = view.site;
  if (!p || p.out > 0) return null;
  if (view.ride) return { id: 'ready', label: view.ride.ready.includes(id) ? 'Waiting for the others' : 'Skip the drive', able: !view.ride.ready.includes(id) };
  if (p.hide >= 0) return { id: 'unhide', label: 'Climb out', able: true };
  if (p.carriedBy) return { id: 'wriggle', key: 'Space', label: 'Wriggle free', able: true };
  // A stunned monster close by comes before anything else: there isn't long.
  const down = monsters.find((m) => m.state === 'dazed' && Math.hypot(m.x - p.pos.x, m.z - p.pos.z) < JOB.trapReach);
  if (down && view.crew[id]?.traps) return { id: `trap:${down.id}`, label: 'Trap it!', able: true };
  { const on = offerRide(sim, p, heldBy(view, id)); if (p.dig || on?.id === 'boatload') return on; }
  if (p.push) return { id: 'leavecart', label: 'Let go of the cart', able: true };
  const eye = eyeOf(p), dir = gazeOf(p), held = heldBy(view, id) || p.carries;
  let best = null, bestScore = 0.8;
  // Close to where you look wins; near things are forgiving about aim.
  const offer = (pos, short, make, reach = JOB.reach) => {
    const x = pos[0] - eye.x, y = pos[1] - eye.y, z = pos[2] - eye.z, d = Math.hypot(x, y, z) || 1e-3;
    if (d > reach) return;
    const score = (x * dir.x + y * dir.y + z * dir.z) / d + 0.12 * (1 - d / reach);
    if (score <= bestScore || !clearLine(sim, eye, { x: pos[0], y: pos[1], z: pos[2] }, short)) return;
    bestScore = score; best = make();
  };

  const cart = view.cart, room = cart && view.items.filter((i) => i.slot >= 0).length < CART.slots;
  if (!held) {
    for (const i of view.items) {
      if (i.by) continue;
      const at = i.slot >= 0 ? slotAt(cart, i.slot) : [i.x, i.y, i.z];
      offer([at[0], at[1] + 0.15, at[2]], 0.35, () => ({ id: `item:${i.id}`, label: `${i.name || GOODS[i.kind].name}${i.value ? ` ${money(i.value)}` : ''}`, able: true, name: i.name || GOODS[i.kind].name, value: i.value, weight: GOODS[i.kind].weight, kind: i.kind }));
    }
    for (const t of view.traps) if (t.state === 'set') offer([t.x, t.y + 0.1, t.z], 0.3, () => ({ id: `lift:${t.id}`, label: 'Pick up the trap', able: true }));
    for (const m of mates) if (m.free) offer([m.x, m.y + 0.8, m.z], 0.3, () => ({ id: `mate:${m.id}`, label: `Pick up ${m.name || 'your friend'}`, able: true }), MATE.reach);
    if (cart && !cart.by) for (const k of [-1, 1]) offer([cart.x + Math.sin(cart.yaw) * k * 0.45, 0.95, cart.z + Math.cos(cart.yaw) * k * 0.45], 0.2, () => ({ id: 'cart', label: 'Push the cart', able: true }));
  } else if (cart && !p.carries) offer([cart.x, 0.7, cart.z], 0.2, () => (room ? { id: 'load', label: 'Put it in the cart', able: true } : { id: 'load', label: 'The cart is full', able: false }), 2.9);
  level.lockers.forEach((l, k) => offer([l.pos[0] + l.face[0] * 0.3, 1.3, l.pos[2] + l.face[1] * 0.3], 0.45, () => {
    const taken = view.hiding.includes(k);
    return { id: `hide:${k}`, label: taken ? 'Somebody is in there' : 'Hide inside', able: !taken };
  }, 2));

  if (site) offerGear(sim, view, id, p, held, offer);

  if (level.lift && site) offer(level.lift.lever, 0.3, () => {
    const { aboard } = haul(view, level), ok = aboard >= site.quota;
    if (site.lift.phase !== 'open') return { id: 'leave', label: 'Going up. Get in!', able: false };
    return { id: 'leave', able: ok, label: ok ? `Go up with ${money(aboard)}` : `Quota not aboard yet: ${money(aboard)} of ${money(site.quota)}` };
  });
  for (const spot of level.spots || []) offer(spot.pos, 0.5, () => {
    const [what, arg] = spot.id.split(':');
    if (what === 'open') return { id: spot.id, label: STATIONS[arg], able: true };
    return { id: 'go', label: view.chosen < 0 ? 'Pick a contract on the board first' : `Drive to: ${SITES[view.contracts[view.chosen].site].name}`, able: view.chosen >= 0 };
  }, 2.7);
  if (p.ride) return best && (best.id.startsWith('item:') || best.id.startsWith('drip')) ? best : offerRide(sim, p, null) || best;
  return best || (held ? { id: 'letgo', label: '', able: true } : down ? { id: 'notraps', label: 'No traps left. Pick one up', able: false } : null);
}
