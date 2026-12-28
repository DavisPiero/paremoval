// Makes a whole one-storey building from a seed: rooms on a 2.4 m grid, doors, walls,
// furniture, hiding places, climbs and lamps. Same seed, same building, everywhere:
// only seededRandom, and no trigonometry (browsers may round it differently).
//
// Steps: 1. corridors  2. rooms packed around them  3. doors  4. shell (floors,
// ceilings, walls)  5. ledges, climbing shafts and furniture  6. lamps.
// If a building misses a minimum (rooms, hides, climbs) the next variation is tried.
import { seededRandom } from '../sim/math.js';
import { DOOR } from '../constants/game.js';
import { PIECES, THEMES } from './furniture.js';
import { KEY_ROOMS, UPSTAIRS } from './key-rooms.js';
import { addCameras } from './cameras.js';
import { addSecret } from './secret.js';
import { SITES } from './sites.js';
import { digArm, digStyx } from './styx.js';

const CELL = 2.4;           // grid size (m)
const T = 0.2;              // wall thickness (m), centred on the grid line
const SLAB = 0.2;           // floor and ceiling thickness (m)
const FRAME = 0.08;         // door frame thickness (m)
const DOOR_H = 2.2;
const HOLE_H = 0.86, HOLE_W = 1.2; // a hole to crawl or slide through. Monsters don't fit
const DOOR_CLEAR = 1.9;     // m kept empty on both sides of a door: room to get round it when it stands open
const ROUTE = 0.5;          // half of the 1 m walking route kept between doors
const ACCESS = 1.1;         // m kept empty in front of furniture
const SHAFT_HEIGHTS = [12, 14, 16]; // the climbing room; it goes up, not out
const HEADROOM = 1.65;      // m needed above a climb to stand on it
const MIN = { rooms: 14, hides: 6, hideRooms: 4, climbs: 6, lockers: 3 };
const MAX_ROOMS = 20;
const ATTEMPTS = 60;

const r2 = (v) => Math.round(v * 100) / 100 + 0; // the edges of holes, so the slabs round them meet exactly
const r4 = (v) => Math.round(v * 1e4) / 1e4 + 0;
const overlaps = (a, b, gap = 0) =>
  a.x0 < b.x1 + gap - 1e-6 && a.x1 > b.x0 - gap + 1e-6 && a.z0 < b.z1 + gap - 1e-6 && a.z1 > b.z0 - gap + 1e-6;

export function generateLevel(seed, site = 'house') {
  for (let i = 0; i < ATTEMPTS; i++) {
    const level = attempt(seed, SITES[site] ? site : 'house', seededRandom((seed ^ Math.imul(i, 0x9e3779b1)) >>> 0));
    if (level) return level;
  }
  throw new Error(`no valid building for seed ${seed}`);
}

function attempt(seed, site, rng) {
  const S = SITES[site];
  const plan = planRooms(rng, S.plan, S.key);
  if (!plan) return null;
  if (plan.rooms.length < MIN.rooms) return null;
  const links = planDoors(plan, rng);
  if (!links) return null;
  const dens = planHoles(plan, links, rng, S.dens ?? 2), up = S.upstairs ? planUpstairs(plan, links, dens) : new Set();
  if (up.size && up.size < 4) return null;

  const out = { boxes: [], hides: [], climbs: [], routes: [], lamps: [], lockers: [], screens: [], figures: [], gear: [], pits: [], noGo: [], ups: [], hills: [], river: null, dug: new Map(), extras: new Map(), spoilt: false };
  const decks = {};
  const rooms = plan.rooms.map((r, id) => describeRoom(r, id, plan, decks, rng, S));
  for (const r of rooms) { r.den = dens.has(r.id); r.up = up.has(r.id) ? UPSTAIRS : 0; if (r.up && r.type !== 'key') r.h = UPSTAIRS + 3; }
  dealGear(rooms, out, rng, S);
  const doors = buildShell(plan, rooms, links, out, rng, S);
  if (S.plan.moat) { digStyx(rooms, doors, out, rng); if (!digArm(rooms, doors, out)) return null; }
  const at = (room) => doors.filter((d) => d.a === room.id || d.b === room.id);
  for (const room of [...rooms].sort((a, b) => (b.type === 'key') - (a.type === 'key'))) furnish(room, at(room), out, rng);
  for (const room of rooms) if (room.up && room.type !== 'key') furnish({ ...room, h: 3, type: 'upstairs', theme: S.upstairs[Math.floor(rng() * S.upstairs.length)] }, at(room).filter((d) => d.up), out, rng, UPSTAIRS);
  cutPits(out);
  if (up.size && !out.climbs.some((c) => c.base && rooms[c.room].type !== 'key')) return null;
  if (out.spoilt || Object.entries(S.gear || {}).some(([kind, [, , least]]) => out.gear.filter((g) => g.kind === kind).length + out.pits.filter((p) => p.piece === kind).length < least)) return null;
  if (S.pairs) { const odd = out.gear.filter((g) => g.kind === S.pairs); if (odd.length % 2) out.gear.splice(out.gear.indexOf(odd.at(-1)), 1); }
  out.gear.forEach((g, id) => { g.id = id; });
  if (out.routes.length !== rooms.filter((r) => r.type === 'shaft').length) return null;
  if (out.hides.length < MIN.hides || out.climbs.length < MIN.climbs || out.lockers.length < MIN.lockers) return null;
  if (new Set(out.hides.map((h) => h.room)).size < MIN.hideRooms) return null;
  placeLamps(rooms, out, rng);
  const lift = addLift(rooms, doors, out), secret = addSecret(seed, rooms, doors, out, lift); // the room behind the locked door, if there is one
  const eyes = S.eyes ? addCameras(seed, rooms, doors, out) : null; if (S.eyes && !eyes) return null;

  return {
    id: `${site}-${seed}`, seed, site, lift, lockers: out.lockers,
    spawn: lift.spawn, seats: [[-1, 0.7], [1, 0.7], [-1, -0.4], [1, -0.4]], spawnYaw: 0,
    boxes: out.boxes,
    rooms: rooms.map(({ id, type, theme, x, z, w, d, h, sky, den, up }) => ({ id, type, theme, x, z, w, d, h, sky, ...(den && { den }), ...(up && { up }) })),
    doors, hides: out.hides, climbs: out.climbs, routes: out.routes, lamps: out.lamps, screens: out.screens, figures: out.figures,
    gear: out.gear, pits: out.pits, noGo: out.noGo, ups: out.ups, hills: out.hills, river: out.river, ...(out.arm && { arm: out.arm }), secret, ...(eyes && { eyes }),
  };
}

// ---------------------------------------------------------------- 1 and 2: rooms

// Rooms here are whole cells: { x, z, w, d, type }. The grid holds a room id or -1.
function planRooms(rng, { halls: hallRange = [1, 2], mediums: mediumRange = [4, 5], shape = [0, 1], extraCorridors = 0, layout, wide = [13, 18], cells = [205, 235], moat = 0, below = 0 }, key) {
  const int = (a, b) => a + Math.floor(rng() * (b - a + 1));
  // moat: cells kept all round the building for a river. below: rows beside the elevator, inside it.
  const w0 = int(...wide), W = w0 + moat * 2, D = Math.max(11, Math.round(int(...cells) / w0)) + moat * 2 + below;
  const grid = new Int16Array(W * D).fill(-1);
  const rooms = [], most = int(16, MAX_ROOMS);
  const at = (x, z) => (x < 0 || z < 0 || x >= W || z >= D ? -1 : Math.max(-1, grid[z * W + x]));
  const free = (x, z, w, d) => {
    if (x < 0 || z < 0 || x + w > W || z + d > D) return false;
    for (let j = z; j < z + d; j++) for (let i = x; i < x + w; i++) if (grid[j * W + i] !== -1) return false;
    return true;
  };
  const add = (type, x, z, w, d) => {
    if (rooms.length >= most || !free(x, z, w, d)) return false;
    for (let j = z; j < z + d; j++) grid.fill(rooms.length, j * W + x, j * W + x + w);
    rooms.push({ type, x, z, w, d });
    return true;
  };

  // The entrance is on the south edge (high Z), looking north into the building.
  const ew = moat ? 4 : int(3, 5), ed = 3, ex = int(2, W - ew - 2), ez = D - ed - moat - below;
  add('entrance', ex, ez, ew, ed);
  if (below) for (let j = 0; j < below; j++) grid.fill(-2, (ez + ed + j) * W + ex + 1, (ez + ed + j) * W + ex + 3); // where the elevator stands
  if (layout) LAYOUTS[layout]({ rng, int, W, D, ex, ew, ez, add, key });
  else layCorridors(rng, int, { W, D, ex, ew, ez, add, shape: shape[0] + rng() * (shape[1] - shape[0]) });

  if (moat) for (const r of rooms) if (r.type === 'key') r.moat = true;
  // Outside the river there is no room for a locked room (secret.js), so a gap for one is kept free
  // inside: its long side against a corridor.
  if (moat) {
    const gaps = [], street = (i, j) => rooms[at(i, j)]?.type === 'corridor';
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) for (const [w, d] of [[3, 2], [2, 3]]) {
      if (!free(x, z, w, d)) continue;
      const line = (f) => [0, 1, 2].every(f);
      if (w === 3 ? line((i) => street(x + i, z - 1)) || line((i) => street(x + i, z + d)) : line((i) => street(x - 1, z + i)) || line((i) => street(x + w, z + i))) gaps.push([x, z, w, d]);
    }
    if (gaps.length) { const [x, z, w, d] = gaps[Math.floor(rng() * gaps.length)]; for (let j = z; j < z + d; j++) grid.fill(-2, j * W + x, j * W + x + w); }
  }

  // Pack rooms: try every position and keep the one that touches the most.
  const place = (type, w, d) => {
    let best = null, bestScore = -1;
    for (const [rw, rd] of w === d ? [[w, d]] : [[w, d], [d, w]]) {
      for (let z = 0; z + rd <= D; z++) for (let x = 0; x + rw <= W; x++) {
        if (at(x, z) >= 0 || !free(x, z, rw, rd)) continue;
        let touch = 0, edge = 0, corridor = 0, inside = 0;
        const look = (i, j) => {
          if (i < 0 || j < 0 || i >= W || j >= D) { edge++; return; }
          const id = at(i, j);
          if (id < 0) return;
          touch++;
          if (id > 0) inside++;
          if (rooms[id].type === 'corridor') corridor++;
        };
        for (let i = x; i < x + rw; i++) { look(i, z - 1); look(i, z + rd); }
        for (let j = z; j < z + rd; j++) { look(x - 1, j); look(x + rw, j); }
        if (!inside) continue;
        const score = (3 * (touch + edge * 0.8)) / (2 * (rw + rd)) + (corridor ? 1 : 0) + rng() * 0.7;
        if (score > bestScore) { bestScore = score; best = [x, z, rw, rd]; }
      }
    }
    return best ? add(type, ...best) : false;
  };

  // The key room goes first: it is the biggest, and it has to be there.
  for (let i = rooms.filter((r) => r.type === 'key').length; i < (key.count || 1); i++) if (!place('key', ...(i && key.next || key.size))) return null;
  const halls = int(...hallRange);
  for (let i = 0; i < halls; i++) if (!place('hall', int(5, 6), int(4, 5))) place('hall', 5, 4);
  if (!place('shaft', 3, int(3, 4))) place('shaft', 3, 3);
  const target = most - int(0, 1);
  for (let i = 0; i < extraCorridors; i++) if (rooms.length < most - 5) place('corridor', int(4, 7), 1) || place('corridor', 4, 1);
  let mediums = int(...mediumRange);
  while (rooms.length < target) {
    if (mediums > 0 && rng() < 0.6) { mediums--; if (place('medium', int(3, 4), 3)) continue; }
    if (!place('small', 2, int(2, 3)) && !place('small', 2, 2)) break;
  }

  // Leftover strips: let rooms grow into them, then fill what is left.
  let grew = true;
  while (grew) {
    grew = false;
    rooms.forEach((r, id) => {
      if (['corridor', 'entrance', 'shaft', 'key'].includes(r.type)) return;
      const limit = { small: 9, medium: 16, hall: 42 }[r.type], long = { small: 4, medium: 5, hall: 8 }[r.type];
      for (const [x, z, w, d] of [[r.x - 1, r.z, 1, r.d], [r.x + r.w, r.z, 1, r.d], [r.x, r.z - 1, r.w, 1], [r.x, r.z + r.d, r.w, 1]]) {
        const nw = r.w + (d === r.d && w === 1 && z === r.z ? 1 : 0), nd = nw > r.w ? r.d : r.d + 1;
        if (nw * nd > limit || Math.max(nw, nd) > long || !free(x, z, w, d)) continue;
        for (let j = z; j < z + d; j++) grid.fill(id, j * W + x, j * W + x + w);
        r.x = Math.min(r.x, x); r.z = Math.min(r.z, z); r.w = nw; r.d = nd;
        grew = true;
        break;
      }
    });
  }
  while (place('small', 2, 3) || place('small', 2, 2)) { /* fill */ }
  while (place('corridor', 1, 5) || place('corridor', 1, 4) || place('corridor', 1, 3)) { /* narrow passages */ }

  for (const r of rooms) if (r.type === 'small' && Math.min(r.w, r.d) >= 3) r.type = 'medium';
  return { W, D, rooms, at, origin: [-(ex + ew / 2) * CELL, -(ez + ed) * CELL] };
}

// Three corridor shapes, so buildings feel different before any room is placed.
function layCorridors(rng, int, { W, D, ex, ew, ez, add, shape }) {
  const mx = int(ex, ex + ew - 2);
  if (shape < 0.35) {
    // Spine: straight in from the entrance, with branches to the sides.
    const top = int(0, 2);
    add('corridor', mx, top, 2, ez - top);
    let side = rng() < 0.5;
    const z1 = int(top + 2, Math.max(top + 2, ez - 4));
    for (const z of [z1, int(top, ez - 2)]) {
      const len = side ? Math.min(mx, int(4, 7)) : Math.min(W - mx - 2, int(4, 7));
      if (len >= 3) add('corridor', side ? mx - len : mx + 2, z, len, 2);
      side = !side;
    }
  } else if (shape < 0.7) {
    // Cross-corridor just inside, with one or two arms going north.
    const x0 = int(0, Math.min(3, ex)), x1 = int(Math.max(ex + ew, W - 3), W);
    add('corridor', x0, ez - 2, x1 - x0, 2);
    const arms = int(1, 2), a = int(x0, x0 + 3), b = int(x1 - 5, x1 - 2);
    const top = int(0, 3);
    if (arms === 2 || rng() < 0.5) add('corridor', a, top, 2, ez - 2 - top);
    if (arms === 2) add('corridor', b, top, 2, ez - 2 - top);
    else add('corridor', int(ex, ex + ew - 2), top, 2, ez - 2 - top);
  } else {
    // Ring round the middle of the building.
    const x0 = int(1, 3), x1 = W - int(1, 3), top = int(0, 1);
    add('corridor', x0, ez - 2, x1 - x0, 2);
    add('corridor', x0, top + 2, rng() < 0.5 ? 1 : 2, ez - 4 - top);
    add('corridor', x1 - 2, top + 2, 2, ez - 4 - top);
    add('corridor', x0, top, x1 - x0, 2);
  }
}

// Plans that belong to one kind of place, so you know where you are before you see a wall.
const LAYOUTS = {
  // The key room in the middle and a street all the way round it.
  court({ W, D, ex, ew, ez, add, key }) {
    const [w, d] = key.size, x = Math.floor((W - w) / 2), z = ez - 2 - d;
    add('key', x, z, w, d);
    add('corridor', x - 2, ez - 2, w + 4, 2); add('corridor', x - 2, z - 2, w + 4, 2); add('corridor', x - 2, z, 2, d); add('corridor', x + w, z, 2, d);
  },
  // One long hull: a spine from end to end, ribs across it.
  hull({ rng, int, W, ex, ew, ez, add, key }) {
    const x = Math.floor(W / 2) - 1, [w, d] = key.size, z = int(3, 5);
    add('key', x - Math.floor(w / 2) + 1, z, w, d); add('corridor', x, z + d, 2, ez - z - d); add('corridor', x, 0, 2, z);
    add('corridor', rng() < 0.5 ? 0 : x + 2, int(z + d + 1, ez - 3), x, 1);
  },
  // The Styx all the way round: four sides, joined at the corners, and the building inside them. A
  // street straight through to the far bank with an arm of the river down it, and a passage across it.
  styx({ int, W, D, ex, ew, ez, add }) {
    add('key', 0, 0, W, 2); add('key', W - 2, 2, 2, D - 4); add('key', 0, D - 2, W, 2); add('key', 0, 2, 2, D - 4);
    const mx = int(ex, ex + ew - 3), z = int(5, ez - 4); add('corridor', mx, 2, 3, ez - 2); for (const [x, w] of [[2, mx - 2], [mx + 3, W - mx - 5]]) if (w > 1) add('corridor', x, z, w, 1);
  },
  // Wards off three long corridors, all joined at the front desk.
  comb({ int, W, ex, ew, ez, add }) {
    add('corridor', 0, ez - 2, W, 2); const a = int(1, 2), b = Math.floor(W / 2) - int(0, 1), c = W - int(3, 4);
    add('corridor', a, 1, 1, ez - 3); add('corridor', c, 1, 1, ez - 3);
  },
  // Two bores side by side, and cross passages between them.
  twin({ int, W, ex, ew, ez, add }) {
    const a = int(1, 3), b = W - int(3, 5); add('corridor', 1, ez - 1, W - 2, 1); add('corridor', a, 0, 2, ez - 1); add('corridor', b, 0, 2, ez - 1);
    add('corridor', a + 2, int(1, 3), b - a - 2, 1);
  },
};

// Themes are dealt like cards, so a building uses them all before repeating one.
function describeRoom(r, id, plan, decks, rng, S) {
  const narrow = r.type === 'corridor' && Math.min(r.w, r.d) === 1;
  const deal = () => {
    if (!decks[r.type]?.length) decks[r.type] = [...S.themes[r.type]];
    return decks[r.type].splice(Math.floor(rng() * decks[r.type].length), 1)[0];
  };
  return {
    id, type: r.type,
    theme: narrow ? 'passage' : r.type === 'key' ? S.key.theme : deal(), sky: S.sky.includes(r.type) && !narrow,
    x: r4(r.x * CELL + plan.origin[0]), z: r4(r.z * CELL + plan.origin[1]), w: r4(r.w * CELL), d: r4(r.d * CELL),
    h: r.type === 'key' ? S.key.height : S.heights[r.type] ?? SHAFT_HEIGHTS[Math.floor(rng() * SHAFT_HEIGHTS.length)],
  };
}

// ---------------------------------------------------------------- 3: doors

// Which rooms get a door between them: enough to reach everywhere, then extra ones
// so that a chase rarely ends in a dead end.
function planDoors({ rooms }, rng) {
  const pairs = [];
  for (let a = 0; a < rooms.length; a++) for (let b = a + 1; b < rooms.length; b++) {
    const A = rooms[a], B = rooms[b];
    const ox = [Math.max(A.x, B.x), Math.min(A.x + A.w, B.x + B.w)], oz = [Math.max(A.z, B.z), Math.min(A.z + A.d, B.z + B.d)];
    let axis, line, from, to;
    if (ox[1] > ox[0] && (oz[1] === oz[0])) [axis, line, from, to] = ['z', oz[0], ...ox];
    else if (oz[1] > oz[0] && (ox[1] === ox[0])) [axis, line, from, to] = ['x', ox[0], ...oz];
    else continue;
    const c = (A.type === 'corridor') + (B.type === 'corridor');
    let cost = c === 2 ? 0 : c === 1 ? 1 : 3;
    if (A.type === 'entrance') cost += c ? -1 : 3;
    if (A.type === 'key' || B.type === 'key') cost -= 1;
    const corner = A.type === 'key' && B.type === 'key' && A.moat; // the river goes on round it
    pairs.push({ a, b, axis, line, from, to, cost: corner ? -9 : cost + rng() * 0.9, open: false, corner });
  }
  pairs.sort((p, q) => p.cost - q.cost || p.a - q.a || p.b - q.b);

  const group = rooms.map((_, i) => i), degree = rooms.map(() => 0);
  const find = (i) => { while (group[i] !== i) i = group[i]; return i; };
  const open = (p) => { p.open = true; degree[p.a]++; degree[p.b]++; };
  let joined = 1;
  for (const p of pairs) {
    const a = find(p.a), b = find(p.b);
    if (a !== b) { group[a] = b; joined++; }
    if (a !== b || p.corner) open(p);
  }
  if (joined < rooms.length) return null;

  // Each room wants a second way out (halls a third). A few small rooms stay dead ends.
  rooms.forEach((r, id) => {
    const want = r.moat ? 5 : r.type === 'key' ? 4 : r.type === 'hall' ? 3 : r.type === 'small' && rng() < 0.25 ? 1 : 2;
    const spare = pairs.filter((p) => !p.open && (p.a === id || p.b === id) && (id === 0 || p.a !== 0));
    while (degree[id] < want && spare.length) open(spare.splice(Math.floor(rng() * spare.length), 1)[0]);
  });
  for (const p of pairs) if (!p.open && p.a !== 0 && rng() < 0.06) open(p);

  const links = pairs.filter((p) => p.open);
  for (const p of links) {
    if (p.corner) { Object.assign(p, { width: 1.6, archway: true, at: p.from + 1 }); continue; }
    const run = p.to - p.from;
    p.archway = false;
    const wide = rooms[p.a].type === 'corridor' && rooms[p.b].type === 'corridor';
    p.width = run === 1 ? 1.4 : wide ? 2 : [1.4, 1.6, 1.8][Math.floor(rng() * 3)];
    p.archway = wide && run > 1; // corridor into corridor stays open: long views and long runs
    // Long shared walls: somewhere near the middle. Short ones: the middle.
    const slack = Math.max(0, run - 2);
    p.at = run === 1 ? p.from + 0.5 : p.from + 1 + Math.floor(rng() * (slack + 1));
  }
  return links;
}

// Some small rooms have no doors at all, only holes near the floor: nothing that hunts you fits
// through. And here and there a hole joins two rooms that had nothing to do with each other.
function planHoles({ rooms }, links, rng, most) {
  const dens = new Set(), hole = (l) => { l.crawl = true; l.archway = false; l.width = HOLE_W; };
  const whole = (without) => { // can you still walk everywhere else?
    const seen = new Set([0]);
    for (const id of seen) for (const l of links) if (!l.crawl && (l.a === id || l.b === id)) { const n = l.a === id ? l.b : l.a; if (!without.has(n)) seen.add(n); }
    return seen.size === rooms.length - without.size;
  };
  const small = rooms.map((_, id) => id).filter((id) => rooms[id].type === 'small' && !links.some((l) => (l.a === id && l.b === 0) || (l.a === 0 && l.b === id)));
  while (small.length && dens.size < most) {
    const id = small.splice(Math.floor(rng() * small.length), 1)[0], own = links.filter((l) => l.a === id || l.b === id);
    if (own.some((l) => dens.has(l.a) || dens.has(l.b)) || !whole(new Set([...dens, id]))) continue;
    dens.add(id); own.forEach(hole);
  }
  // Shortcuts: two rooms with plenty of doors keep one hole instead of a third door.
  let cuts = 2;
  for (const l of links) {
    if (!cuts || l.crawl || l.a === 0 || rng() < 0.5 || [l.a, l.b].some((id) => ['corridor', 'key', 'shaft'].includes(rooms[id].type))) continue;
    const { archway, width } = l; hole(l);
    if (whole(dens)) cuts--; else Object.assign(l, { crawl: false, archway, width });
  }
  return dens;
}

// The second floor: over the rooms round the key room, with a doorway above every doorway.
function planUpstairs({ rooms }, links, dens) {
  const key = rooms.findIndex((r) => r.type === 'key'), up = new Set([key]), far = new Map([[key, 0]]);
  for (const id of up) for (const l of links) {
    if (l.crawl || (l.a !== id && l.b !== id) || far.get(id) > 1) continue;
    const n = l.a === id ? l.b : l.a;
    if (up.has(n) || up.size > 6 || dens.has(n) || !['corridor', 'small', 'medium'].includes(rooms[n].type)) continue;
    up.add(n); far.set(n, far.get(id) + 1);
  }
  for (const l of links) l.up = !l.crawl && up.has(l.a) && up.has(l.b);
  return up;
}

// Which rooms get the things you can use here, spread over the building.
function dealGear(rooms, out, rng, S) {
  const pick = (types) => { const list = rooms.filter((r) => types.includes(r.type) && r.theme !== 'passage' && !out.extras.has(r.id)); return list[Math.floor(rng() * list.length)]; };
  for (const theme of S.must || []) { const small = rooms.filter((r) => r.type === 'small' && !r.den && !(S.must.includes(r.theme) && r.forced)), r = small[Math.floor(rng() * small.length)]; if (r) { r.theme = theme; r.forced = true; } }
  for (const [name, [piece, count, , types, where = 'wall']] of Object.entries(S.gear || {})) for (let i = 0; i < count; i++) {
    const r = pick(types); if (r) out.extras.set(r.id, [...(out.extras.get(r.id) || []), [piece, where, 1, 1]]);
  }
}

// Holes in the floor: the slab is cut round them, and there is something at the bottom.
function cutPits(out) {
  for (const p of out.pits) {
    if (p.kind === 'styx') continue; // dug already
    const deep = p.kind === 'lava' ? 0.95 : 0.55, y0 = -deep - 0.3, box = (kind, x0, x1, a, b, z0, z1) => out.boxes.push({ kind, pos: [r4((x0 + x1) / 2), r4((a + b) / 2), r4((z0 + z1) / 2)], size: [r4(x1 - x0), r4(b - a), r4(z1 - z0)], room: p.room });
    const i = out.boxes.findIndex((b) => b.kind === 'floor' && b.room === p.room && b.pos[1] < 0 && b.pos[1] > -0.2 && Math.abs(b.pos[0] - (p.x0 + p.x1) / 2) < b.size[0] / 2 && Math.abs(b.pos[2] - (p.z0 + p.z1) / 2) < b.size[2] / 2);
    const [f] = out.boxes.splice(i, 1), x0 = f.pos[0] - f.size[0] / 2, x1 = f.pos[0] + f.size[0] / 2, z0 = f.pos[2] - f.size[2] / 2, z1 = f.pos[2] + f.size[2] / 2;
    box('floor', x0, x1, -SLAB, 0, z0, p.z0); box('floor', x0, x1, -SLAB, 0, p.z1, z1); box('floor', x0, p.x0, -SLAB, 0, p.z0, p.z1); box('floor', p.x1, x1, -SLAB, 0, p.z0, p.z1);
    box('bank', p.x0 - 0.2, p.x1 + 0.2, y0, -SLAB, p.z0 - 0.2, p.z0); box('bank', p.x0 - 0.2, p.x1 + 0.2, y0, -SLAB, p.z1, p.z1 + 0.2); box('bank', p.x0 - 0.2, p.x0, y0, -SLAB, p.z0, p.z1); box('bank', p.x1, p.x1 + 0.2, y0, -SLAB, p.z0, p.z1);
    box(p.kind === 'lava' ? 'ember' : 'bank', p.x0, p.x1, y0, -deep, p.z0, p.z1);
    p.y = -deep;
  }
}

// ---------------------------------------------------------------- 4: shell

function buildShell({ W, D, rooms: cells, at, origin }, rooms, links, out, rng, S) {
  const [ox, oz] = origin;
  const box = (kind, x0, x1, y0, y1, z0, z1, room) => {
    if (x1 - x0 < 1e-6 || y1 - y0 < 1e-6 || z1 - z0 < 1e-6) return;
    out.boxes.push({
      kind, pos: [r4((x0 + x1) / 2), r4((y0 + y1) / 2), r4((z0 + z1) / 2)],
      size: [r4(x1 - x0), r4(y1 - y0), r4(z1 - z0)], room,
    });
  };
  for (const r of rooms) {
    // Slabs reach the middle of the walls, so there is no seam to see through.
    box('floor', r.x, r.x + r.w, -SLAB, 0, r.z, r.z + r.d, r.id);
    box(r.sky ? 'sky' : 'ceiling', r.x, r.x + r.w, r.h, r.h + SLAB, r.z, r.z + r.d, r.id);
    if (r.up && r.type !== 'key') { box('ceiling', r.x, r.x + r.w, r.up - 0.2, r.up - 0.1, r.z, r.z + r.d, r.id); box('floor', r.x, r.x + r.w, r.up - 0.1, r.up, r.z, r.z + r.d, r.id); }
  }

  // Wall height on each cell edge (0 = no wall). ew = walls running along X (line z = j),
  // ns = walls running along Z (line x = i). A wall is as tall as its taller room.
  const tall = (a, b) => (a === b ? 0 : Math.max(a < 0 ? 0 : rooms[a].h, b < 0 ? 0 : rooms[b].h));
  const alongX = (i, j) => tall(at(i, j - 1), at(i, j));
  const alongZ = (i, j) => tall(at(i - 1, j), at(i, j));

  // How far a wall end reaches past (+) or stops short of (-) a grid corner. Exactly one
  // wall fills each corner post, so walls never overlap and never leave a gap.
  // own = this wall, on = the wall carrying straight on, side = the tallest crossing wall.
  const reach = (own, on, side, isX) => {
    const line = Math.max(own, on);
    if (side > line || (side === line && !isX)) return -T / 2;
    return own === on ? 0 : own > on ? T / 2 : -T / 2;
  };

  const doors = [];
  const run = (isX, line, from, to, a, b) => {
    const h = tall(a, b), get = isX ? (i, j) => alongX(i, j) : (i, j) => alongZ(j, i);
    const cross = isX ? (i, j) => alongZ(i, j) : (i, j) => alongX(j, i);
    const s = from * CELL - reach(h, get(from - 1, line), Math.max(cross(from, line - 1), cross(from, line)), isX);
    const e = to * CELL + reach(h, get(to, line), Math.max(cross(to, line - 1), cross(to, line)), isX);
    const top = h + SLAB / 2, room = a < 0 ? b : b < 0 ? a : rooms[a].h >= rooms[b].h ? a : b;
    const c = line * CELL;
    // u runs along the wall, t is its half thickness
    const put = (kind, u0, u1, y0, y1, t) => (isX
      ? box(kind, u0 + ox, u1 + ox, y0, y1, c - t + oz, c + t + oz, room)
      : box(kind, c - t + ox, c + t + ox, y0, y1, u0 + oz, u1 + oz, room));
    const door = links.find((l) => l.a === Math.min(a, b) && l.b === Math.max(a, b));
    if (!door) { put('wall', s, e, -SLAB / 2, top, T / 2); return; }
    if (door.corner) { // a stone arch over the river; you walk along the bank
      const u = line * CELL, high = 3.5, l = Math.max(s, from * CELL + T / 2), r = Math.min(e, to * CELL - T / 2);
      put('wall', s, l, -SLAB / 2, top, T / 2); put('wall', r, e, -SLAB / 2, top, T / 2); put('wall', l, r, high, top, T / 2); doors.push({ a: door.a, b: door.b, pos: isX ? [0, 0, r4(u + oz)] : [r4(u + ox), 0, 0], axis: isX ? 'z' : 'x', width: 1.6, height: DOOR_H, leaves: [], see: [r4((l + r) / 2 + (isX ? ox : oz)), r4(r - l), high] });
      return;
    }
    const m = door.at * CELL, l = m - door.width / 2, r = m + door.width / 2, f = T / 2 + 0.03, H = door.crawl ? HOLE_H : DOOR_H;
    put('wall', s, l - FRAME, -SLAB / 2, top, T / 2);
    put('wall', r + FRAME, e, -SLAB / 2, top, T / 2);
    const frame = (y, high) => { put('trim', l - FRAME, l, y, y + high, f); put('trim', r, r + FRAME, y, y + high, f); put('trim', l - FRAME, r + FRAME, y + high, y + high + FRAME, f); };
    frame(0, H);
    if (door.up) { put('wall', l - FRAME, r + FRAME, H + FRAME, UPSTAIRS, T / 2); frame(UPSTAIRS, DOOR_H); put('wall', l - FRAME, r + FRAME, UPSTAIRS + DOOR_H + FRAME, top, T / 2); }
    else put('wall', l - FRAME, r + FRAME, H + FRAME, top, T / 2);
    // Leaves hang in the middle of the wall and swing both ways. Wide doors are a pair. A room with shutters has none.
    const leaves = [];
    if (!door.archway && !(S.eyes && [door.a, door.b].some((id) => rooms[id].theme === 'aSecurity')) && !door.crawl && !cells[door.a].moat && !cells[door.b].moat && (S.leaves >= 1 || rng() < S.leaves)) {
      const pair = door.width >= 1.6, g = DOOR.gap, length = r4(pair ? door.width / 2 - g * 1.5 : door.width - g * 2);
      const flip = rng() < 0.5, ajar = rng() < 0.3 ? (rng() < 0.5 ? -1 : 1) * (0.2 + rng() * 0.9) : 0;
      for (const side of pair ? [1, -1] : [flip ? -1 : 1]) {
        const u = side > 0 ? l + g : r - g;
        leaves.push({
          hinge: isX ? [r4(u + ox), r4(c + oz)] : [r4(c + ox), r4(u + oz)], along: isX ? [side, 0] : [0, side],
          length, angle: r4(pair && side < 0 ? 0 : ajar),
        });
      }
    }
    doors.push({
      a: door.a, b: door.b, pos: isX ? [r4(m + ox), 0, r4(c + oz)] : [r4(c + ox), 0, r4(m + oz)],
      axis: isX ? 'z' : 'x', width: door.width, height: H, leaves, ...(door.crawl && { crawl: true }), ...(door.up && { up: UPSTAIRS }),
    });
  };
  const sweep = (isX, lines, length, sides) => {
    for (let line = 0; line <= lines; line++) {
      let from = 0;
      for (let i = 1; i <= length; i++) {
        const [a, b] = sides(i - 1, line), next = i < length ? sides(i, line) : null;
        if (next && next[0] === a && next[1] === b) continue;
        if (a !== b) run(isX, line, from, i, a, b);
        from = i;
      }
    }
  };
  sweep(true, D, W, (i, j) => [at(i, j - 1), at(i, j)]);
  sweep(false, W, D, (j, i) => [at(i - 1, j), at(i, j)]);
  return doors;
}

// ---------------------------------------------------------------- 5: ledges and furniture

// Quarter turns: 0 keeps the front facing +Z, 1 faces +X, 2 faces -Z, 3 faces -X.
const turn = (q, u, v) => (q === 0 ? [u, v] : q === 1 ? [v, -u] : q === 2 ? [-u, -v] : [-v, u]);

function furnish(room, doors, out, rng, base = 0) {
  const recipe = [...(base ? [] : out.extras.get(room.id) || []), ...THEMES[room.theme]];
  const inner = { x0: room.x + T / 2, x1: room.x + room.w - T / 2, z0: room.z + T / 2, z1: room.z + room.d - T / 2 };
  const cx = (inner.x0 + inner.x1) / 2, cz = (inner.z0 + inner.z1) / 2;
  const iw = inner.x1 - inner.x0, id = inner.z1 - inner.z0;
  const solid = [];   // footprints of what is placed
  const clear = [];   // doorways and the space in front of furniture
  const goals = [];   // points that must all be joined by a 1 m wide route
  const overhead = []; // ledges people may walk under: { rect, y } so climbs below keep headroom
  if (room.id === 0) clear.push({ x0: cx - 1.7, x1: cx + 1.7, z0: inner.z1 - 3, z1: inner.z1 }); // room to turn a cart out of the elevator
  const inside = (r) => r.x0 >= inner.x0 - 1e-6 && r.x1 <= inner.x1 + 1e-6 && r.z0 >= inner.z0 - 1e-6 && r.z1 <= inner.z1 + 1e-6;

  for (const door of doors) {
    const half = Math.max(1.4, door.width) / 2 + 0.3, reach = DOOR_CLEAR + T / 2, [x, , z] = door.pos;
    clear.push(door.axis === 'x' ? { x0: x - reach, x1: x + reach, z0: z - half, z1: z + half } : { x0: x - half, x1: x + half, z0: z - reach, z1: z + reach });
    if (door.axis === 'x') goals.push([x < cx ? inner.x0 + ROUTE + 0.15 : inner.x1 - ROUTE - 0.15, z]);
    else goals.push([x, z < cz ? inner.z0 + ROUTE + 0.15 : inner.z1 - ROUTE - 0.15]);
  }

  const S = 0.2, gw = Math.round(iw / S), gd = Math.round(id / S), pad = ROUTE - 0.01;
  const routeOpen = (rects, points) => {
    const g = new Uint8Array(gw * gd);
    const block = (r) => {
      const i0 = Math.max(0, Math.ceil((r.x0 - pad - inner.x0) / S - 0.5)), i1 = Math.min(gw - 1, Math.floor((r.x1 + pad - inner.x0) / S - 0.5));
      const j0 = Math.max(0, Math.ceil((r.z0 - pad - inner.z0) / S - 0.5)), j1 = Math.min(gd - 1, Math.floor((r.z1 + pad - inner.z0) / S - 0.5));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) g[j * gw + i] = 1;
    };
    const { x0, x1, z0, z1 } = inner;
    for (const r of [{ x0: x0 - 1, x1: x0, z0, z1 }, { x0: x1, x1: x1 + 1, z0, z1 }, { x0, x1, z0: z0 - 1, z1: z0 }, { x0, x1, z0: z1, z1: z1 + 1 }, ...rects]) block(r);
    const cell = ([x, z]) => Math.min(gd - 1, Math.floor((z - z0) / S)) * gw + Math.min(gw - 1, Math.floor((x - x0) / S));
    if (!points.length) return true;
    const stack = [cell(points[0])];
    if (g[stack[0]]) return false;
    g[stack[0]] = 2;
    while (stack.length) {
      const c = stack.pop(), i = c % gw;
      if (i > 0 && !g[c - 1]) { g[c - 1] = 2; stack.push(c - 1); }
      if (i < gw - 1 && !g[c + 1]) { g[c + 1] = 2; stack.push(c + 1); }
      if (c >= gw && !g[c - gw]) { g[c - gw] = 2; stack.push(c - gw); }
      if (c < gw * (gd - 1) && !g[c + gw]) { g[c + gw] = 2; stack.push(c + gw); }
    }
    return points.every((p) => g[cell(p)] === 2);
  };

  // Puts a piece with its centre at x, z if every rule allows it.
  const tryPut = (piece, q, x, z, gap) => {
    const rect = (u0, u1, v0, v1) => {
      const [ax, az] = turn(q, u0, v0), [bx, bz] = turn(q, u1, v1);
      return { x0: x + Math.min(ax, bx), x1: x + Math.max(ax, bx), z0: z + Math.min(az, bz), z1: z + Math.max(az, bz) };
    };
    // A building that is nearly full takes only what somebody can use.
    if (out.boxes.length + piece.boxes.length > (piece.hides.length || piece.lockers || piece.climbs.length ? 885 : 820)) return false;
    const w = piece.w / 2, d = piece.d / 2, foot = rect(-w, w, -d, d);
    if (!inside(foot) || clear.some((r) => overlaps(foot, r)) || solid.some((r) => overlaps(foot, r, gap))) return false;
    const tall = Math.max(0, ...piece.boxes.map((b) => b[4]));
    if (base && (piece.lockers || tall > room.h - 0.2 || out.boxes.length > 930)) return false;
    if (overhead.some((o) => tall > o.y - 0.01 && overlaps(foot, o))) return false; // would poke through a walkway
    const front = [], points = [];
    for (const side of piece.access) {
      const [strip, u, v] = side === 'front' ? [rect(-w, w, d, d + ACCESS), 0, d + ACCESS * 0.6]
        : side === 'back' ? [rect(-w, w, -d - ACCESS, -d), 0, -d - ACCESS * 0.6]
          : side === 'left' ? [rect(-w - ACCESS, -w, -d, d), -w - ACCESS * 0.6, 0] : [rect(w, w + ACCESS, -d, d), w + ACCESS * 0.6, 0];
      if (!inside(strip) || solid.some((r) => overlaps(strip, r))) return false;
      const [px, pz] = turn(q, u, v);
      front.push(strip); points.push([x + px, z + pz]);
    }
    if (!routeOpen([...solid, foot], [...goals, ...points])) return false;

    solid.push(foot); clear.push(...front); goals.push(...points);
    for (const [kind, x0, x1, y0, y1, z0, z1, yaw] of piece.boxes) {
      const [px, pz] = turn(q, (x0 + x1) / 2, (z0 + z1) / 2), swap = q % 2 === 1;
      const b = {
        kind, pos: [r4(x + px), r4((y0 + y1) / 2 + base), r4(z + pz)],
        size: [r4(swap ? z1 - z0 : x1 - x0), r4(y1 - y0), r4(swap ? x1 - x0 : z1 - z0)],
      };
      if (yaw) b.rot = [0, r4(yaw), 0];
      b.room = room.id;
      out.boxes.push(b);
    }
    for (const [u, v, h, gap] of piece.lockers || []) {
      const [px, pz] = turn(q, u, v), [fx, fz] = turn(q, 0, 1), away = piece.d / 2 - v + 0.55;
      out.lockers.push({ pos: [r4(x + px), 0, r4(z + pz)], face: [fx + 0, fz + 0], front: [r4(x + px + fx * away), 0, r4(z + pz + fz * away)], h, gap, room: room.id });
    }
    // Glass that shows something. set: a television, which somebody can climb out of.
    for (const [u, y, v, wide, high, set] of piece.screens || []) {
      const [px, pz] = turn(q, u, v), [fx, fz] = turn(q, 0, 1), away = piece.d / 2 - v + 0.6;
      out.screens.push({ pos: [r4(x + px), y + base, r4(z + pz)], face: [fx + 0, fz + 0], front: [r4(x + px + fx * away), 0, r4(z + pz + fz * away)], wide, high, set: !!set && !base, room: room.id });
    }
    for (const [kind, u, y, v, more] of piece.gear || []) {
      const [px, pz] = turn(q, u, v), [fx, fz] = turn(q, 0, 1), away = piece.d / 2 - v + 0.55;
      out.gear.push({ kind, pos: [r4(x + px), r4(y + base), r4(z + pz)], face: [fx + 0, fz + 0], front: [r4(x + px + fx * away), base, r4(z + pz + fz * away)], room: room.id, ...more });
    }
    if (piece.pit) { const [kind, ...r] = piece.pit, p = rect(...r); for (const k in p) p[k] = r2(p[k]); out.pits.push({ kind, piece: kind, room: room.id, ...p }); out.noGo.push(p); }
    for (const [u, y, v] of piece.figures || []) { const [px, pz] = turn(q, u, v), [fx, fz] = turn(q, 0, 1); out.figures.push({ pos: [r4(x + px), y + base, r4(z + pz)], yaw: Math.atan2(-fx, -fz), room: room.id }); }
    for (const [u, v] of piece.hides) { const [px, pz] = turn(q, u, v); out.hides.push({ pos: [r4(x + px), base, r4(z + pz)], room: room.id }); }
    for (const [u, y, v] of piece.climbs) { const [px, pz] = turn(q, u, v); addClimb(x + px, y, z + pz); }
    return true;
  };
  const addClimb = (x, y, z) => {
    let top = room.h;
    for (const o of overhead) if (o.y > y && overlaps({ x0: x - 0.35, x1: x + 0.35, z0: z - 0.35, z1: z + 0.35 }, o)) top = Math.min(top, o.y);
    if (top - y >= HEADROOM) out.climbs.push({ pos: [r4(x), r4(y + base), r4(z)], room: room.id, ...(base && { base }) });
  };
  if (out.dug.has(room.id)) { solid.push(...out.dug.get(room.id)); clear.push(...(out.spans?.get(room.id) || [])); if (!routeOpen(solid, goals)) out.spoilt = true; } else if (room.type === 'key') { buildKey(); if (!routeOpen(solid, goals)) out.spoilt = true; }

  // Hands the builder in key-rooms.js a room that always runs along u.
  function buildKey() {
    const q = iw >= id ? 0 : 1, flip = rng() < 0.5 ? 2 : 0, way = (q + flip) % 4, L = Math.max(iw, id), W = Math.min(iw, id);
    const at = (u, v) => { const [x, z] = turn(way, u, v); return [cx + x, cz + z]; };
    const rect = (u0, u1, v0, v1) => { const [ax, az] = at(u0, v0), [bx, bz] = at(u1, v1); return { x0: r4(Math.min(ax, bx)), x1: r4(Math.max(ax, bx)), z0: r4(Math.min(az, bz)), z1: r4(Math.max(az, bz)) }; };
    const b = (kind, u0, u1, y0, y1, v0, v1, rot) => {
      const r = rect(u0, u1, v0, v1), box = { kind, pos: [r4((r.x0 + r.x1) / 2), r4((y0 + y1) / 2), r4((r.z0 + r.z1) / 2)], size: [r4(r.x1 - r.x0), r4(y1 - y0), r4(r.z1 - r.z0)] };
      if (rot) box.rot = rot;
      box.room = room.id; out.boxes.push(box); return box;
    };
    const k = {
      L, S: W, h: room.h, rng, b,
      solid: (...r) => solid.push(rect(...r)), over: (u0, u1, v0, v1, y) => overhead.push({ ...rect(u0, u1, v0, v1), y }), noGo: (...r) => out.noGo.push(rect(...r)),
      climb(u, y, v, up = 0) { const [x, z] = at(u, v); if (up) out.climbs.push({ pos: [r4(x), r4(y), r4(z)], room: room.id, base: up }); else addClimb(x, y, z); },
      hide(u, v) { const [x, z] = at(u, v); out.hides.push({ pos: [r4(x), 0, r4(z)], room: room.id }); },
      gear(kind, [u, y, v], [fu, fv], more) { const [x, z] = at(u, v), [fx, fz] = turn(way, fu, fv); out.gear.push({ kind, pos: [r4(x), r4(y), r4(z)], face: [fx + 0, fz + 0], front: [r4(x + fx * (more?.away || 1.1)), 0, r4(z + fz * (more?.away || 1.1))], room: room.id, ...more }); },
      pit(kind, ...r) { const p = rect(...r); for (const o in p) p[o] = r2(p[o]); out.pits.push({ kind, room: room.id, ...p }); out.noGo.push(p); },
      steps(list) { out.ups.push({ room: room.id, steps: list.map(([u, y, v]) => { const [x, z] = at(u, v); return [r4(x), y, r4(z)]; }) }); },
      // A ramp of 24 degrees (sine and cosine written out, so it is the same in every browser).
      slope(kind, u, height, v0, v1, thick) {
        const SIN = 0.4067366, COS = 0.9135455, A = 0.418879, down = height < 0, rise = Math.abs(height), far = (rise * COS) / SIN, long = rise / SIN, dir = down ? -1 : 1, u1 = u + far;
        const my = rise / 2 - (thick / 2) * COS, mu = (u + u1) / 2 + dir * (thick / 2) * SIN, up = way % 2 ? 'z' : 'x', [sx, sz] = turn(way, dir, 0), s = up === 'x' ? sx : -sz;
        const box = b(kind, mu - long / 2, mu + long / 2, my - thick / 2, my + thick / 2, v0, v1, up === 'x' ? [0, 0, s * A] : [s * A, 0, 0]); box.ramp = true;
        return u1;
      },
      hill(u0, u1, back, v0, v1, rise) {
        const n = 8; for (let i = 1; i < n; i++) { const a = u0 + ((u1 - u0) * i) / n; b('snow', a, a + (u1 - u0) / n, 0, (rise * i) / n - 0.12, v0 + 0.02, v1 - 0.02).ramp = true; }
        const foot = at(u0, 0), top = at(u1, 0); out.hills.push({ ...rect(u0, back, v0, v1), foot: foot.map(r4), top: top.map(r4), rise });
      },
    };
    const site = Object.keys(SITES).find((s) => SITES[s].key.theme === room.theme);
    if (KEY_ROOMS[site](k) === false) out.spoilt = true;
  }

  if (room.type === 'hall') addLedges({ room, inner, iw, id, cx, cz, solid, clear, overhead, out, rng, addClimb, tryPut });
  if (room.type === 'shaft') addShaft({ room, inner, iw, id, cx, cz, overhead, out, rng, addClimb, tryPut });

  const wallSides = room.type === 'entrance' ? [1, 3] : [0, 1, 2, 3]; // the elevator side stays bare
  const againstWall = (make) => {
    for (let n = 0; n < 24; n++) {
      const piece = make(rng), q = wallSides[Math.floor(rng() * wallSides.length)];
      const length = q % 2 ? id : iw, slack = length / 2 - piece.w / 2 - 0.03, spot = rng();
      if (slack < 0) continue;
      const u = spot < 0.25 ? -slack : spot < 0.5 ? slack : spot < 0.6 ? 0 : (rng() * 2 - 1) * slack;
      const [px, pz] = turn(q, u, -(q % 2 ? iw : id) / 2 + piece.d / 2 + 0.02);
      if (tryPut(piece, q, cx + px, cz + pz, 0.06)) return true;
    }
    return false;
  };
  const openFloor = (make) => {
    for (let n = 0; n < 24; n++) {
      const piece = make(rng), q = Math.floor(rng() * 4), spread = n < 4 ? 0.1 : 1;
      const w = q % 2 ? piece.d : piece.w, d = q % 2 ? piece.w : piece.d;
      const sx = iw / 2 - w / 2 - 1, sz = id / 2 - d / 2 - 1;
      if (sx < 0 || sz < 0) continue;
      if (tryPut(piece, q, cx + (rng() * 2 - 1) * sx * spread, cz + (rng() * 2 - 1) * sz * spread, 1.05)) return true;
    }
    return false;
  };
  // Lined-up rows, all the same way round, with aisles to run down.
  const inRows = (make, most) => {
    const piece = make(rng), q = iw >= id ? 1 : 0;
    const w = q ? piece.d : piece.w, d = q ? piece.w : piece.d;
    const stepX = w + (q ? 1.7 : 1.3), stepZ = d + (q ? 1.3 : 1.7);
    const nx = Math.floor((iw - 2.4 + stepX - w) / stepX), nz = Math.floor((id - 2.4 + stepZ - d) / stepZ);
    let count = 0;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx && count < most; i++) {
      if (tryPut(piece, q, cx + (i - (nx - 1) / 2) * stepX, cz + (j - (nz - 1) / 2) * stepZ, 0.9)) count++;
    }
    if (!count) openFloor(make); // odd-shaped hall: at least one, wherever it fits
  };

  const cells = (room.w * room.d) / (CELL * CELL);
  for (const [name, where, least, most] of recipe) {
    const extra = { small: cells > 4 ? 1 : 0, medium: cells > 9 ? 1 : 0.5, hall: 1, corridor: 1, entrance: 1, shaft: 1, key: 1, upstairs: 1 }[room.type];
    const n = least + Math.round(rng() * (most - least) * extra);
    if (where === 'rows') { inRows(PIECES[name], n); continue; }
    for (let i = 0; i < n; i++) (where === 'wall' ? againstWall : openFloor)(PIECES[name]);
  }
}

// The elevator: a steel car behind the entrance's south wall. You arrive in it and leave in
// it. Its doors are only a line nobody can cross while they are shut (sim.gate).
function addLift(rooms, doors, out) {
  const e = rooms[0], cx = r4(e.x + e.w / 2), z0 = r4(e.z + e.d), id = rooms.length, W = 3.2, H = 2.7, half = 1, h = T / 2;
  const box = (kind, x0, x1, y0, y1, a, b) => out.boxes.push({ kind, pos: [r4(cx + (x0 + x1) / 2), r4((y0 + y1) / 2), r4(z0 + (a + b) / 2)], size: [r4(x1 - x0), r4(y1 - y0), r4(b - a)], room: id });
  // Cut the doorway out of the wall that is there.
  const at = out.boxes.findIndex((b) => b.kind === 'wall' && Math.abs(b.pos[2] - z0) < 0.01 && Math.abs(b.pos[0] - cx) < b.size[0] / 2 - 1 && b.size[0] > b.size[2]);
  const [wall] = out.boxes.splice(at, 1), l = wall.pos[0] - wall.size[0] / 2 - cx, r = wall.pos[0] + wall.size[0] / 2 - cx, top = wall.pos[1] + wall.size[1] / 2;
  box('wall', l, -half - FRAME, -h, top, -h, h); box('wall', half + FRAME, r, -h, top, -h, h);
  box('wall', -half - FRAME, half + FRAME, DOOR_H + FRAME, top, -h, h);
  for (const b of out.boxes.slice(-3)) b.room = e.id;
  const f = h + 0.03;
  box('trim', -half - FRAME, -half, 0, DOOR_H, -f, f); box('trim', half, half + FRAME, 0, DOOR_H, -f, f);
  box('trim', -half - FRAME, half + FRAME, DOOR_H, DOOR_H + FRAME, -f, f);
  box('floor', -W / 2, W / 2, -SLAB, 0, 0, W); box('ceiling', -W / 2, W / 2, H, H + SLAB, 0, W);
  for (const k of [-1, 1]) {
    box('wall', k * W / 2 - h, k * W / 2 + h, -h, H + h, h, W - h);
    const side = k * (W / 2 - h - 0.02);
    box('metal', side - 0.02, side + 0.02, 0.1, H - 0.05, h + 0.06, W - h - 0.05);
  }
  box('wall', -W / 2 - h, W / 2 + h, -h, H + h, W - h, W + h);
  box('metal', -W / 2 + h + 0.05, W / 2 - h - 0.05, 0.1, H - 0.05, W - h - 0.04, W - h);
  rooms.push({ id, type: 'lift', theme: 'lift', x: r4(cx - W / 2), z: z0, w: W, d: W, h: H });
  doors.push({ a: 0, b: id, pos: [cx, 0, z0], axis: 'z', width: half * 2, height: DOOR_H, leaves: [] });
  out.lamps.push({ pos: [cx, r4(H - 0.06), r4(z0 + W / 2)], room: id, on: true });
  return {
    room: id, spawn: [cx, 0, r4(z0 + 1.9)], cart: [cx, r4(z0 + 1.1)], lever: [r4(cx + W / 2 - 0.25), 1.3, r4(z0 + 0.75)],
    x0: r4(cx - W / 2), x1: r4(cx + W / 2), z0, z1: r4(z0 + W),
  };
}

// Halls get a walkway on posts along one wall, a crate to climb up from, and a higher
// ledge round the corner that you can only reach from the walkway.
function addLedges({ inner, iw, id, cx, cz, solid, clear, overhead, out, rng, addClimb, tryPut, room }) {
  const TOP = 2.7, THICK = 0.25, DEEP = 2, HIGH = 4.2, HIGH_DEEP = 1.3;
  const q = Math.floor(rng() * 4), length = q % 2 ? id : iw, across = q % 2 ? iw : id;
  // u runs along the wall, v is the distance from it into the room
  const rect = (u0, u1, v0, v1) => {
    const [ax, az] = turn(q, u0, v0 - across / 2), [bx, bz] = turn(q, u1, v1 - across / 2);
    return { x0: cx + Math.min(ax, bx), x1: cx + Math.max(ax, bx), z0: cz + Math.min(az, bz), z1: cz + Math.max(az, bz) };
  };
  const slab = (kind, r, y0, y1) => out.boxes.push({
    kind, pos: [r4((r.x0 + r.x1) / 2), r4((y0 + y1) / 2), r4((r.z0 + r.z1) / 2)],
    size: [r4(r.x1 - r.x0), r4(y1 - y0), r4(r.z1 - r.z0)], room: room.id,
  });
  const mid = (r, y) => addClimb((r.x0 + r.x1) / 2, y, (r.z0 + r.z1) / 2);

  const walk = rect(-length / 2, length / 2, 0, DEEP);
  slab('ledge', walk, TOP - THICK, TOP);
  overhead.push({ ...walk, y: TOP - THICK });
  const posts = Math.max(2, Math.round(length / 4) + 1);
  for (let i = 0; i < posts; i++) {
    const u = -length / 2 + 0.6 + ((length - 1.2) * i) / (posts - 1);
    const p = rect(u - 0.11, u + 0.11, DEEP - 0.3, DEEP - 0.08);
    if (clear.some((r) => overlaps(p, r))) continue;
    solid.push(p);
    slab('metal', p, 0, TOP - THICK);
  }

  const side = rng() < 0.5 ? -1 : 1, far = Math.min(across, DEEP + 3 + rng() * 4);
  const u = side * (length / 2 - HIGH_DEEP / 2);
  const high = rect(u - HIGH_DEEP / 2, u + HIGH_DEEP / 2, DEEP, far);
  slab('ledge', high, HIGH - THICK, HIGH);
  overhead.push({ ...high, y: HIGH - THICK });
  mid(walk, TOP);
  mid(high, HIGH);

  // The way up: a 1 m crate against the front edge of the walkway.
  const s = 1.2, step = { w: s, d: s, access: [], hides: [], climbs: [[0, 1, 0]], boxes: [['crate', -s / 2, s / 2, 0, 1, -s / 2, s / 2]] };
  for (let n = 0; n < 30; n++) {
    const c = rect(0, 0, DEEP + 0.05 + s / 2, DEEP + 0.05 + s / 2), along = (rng() * 2 - 1) * (length / 2 - 1.8);
    const [dx, dz] = turn(q, along, 0);
    if (tryPut(step, q, c.x0 + dx, c.z0 + dz, 0.02)) break;
  }
}

// The climbing room: a crate, then shelves winding up the walls to the ceiling. Each is
// one jump and one mantle above the last. out.routes lists the tops in climbing order.
function addShaft({ room, iw, id, cx, cz, overhead, out, rng, addClimb, tryPut }) {
  const THICK = 0.25, DEEP = 1.35, LONG = 1.7, FIRST = 2.75; // the first shelf clears the doors
  const way = rng() < 0.5 ? 1 : -1, slots = [];
  for (let i = 0; i < 4; i++) {
    const q = way > 0 ? i : 3 - i, length = q % 2 ? id : iw, n = length > 8.5 ? 3 : 2;
    // Going round this way, u runs from + to -; the other way, from - to +.
    for (let k = 0; k < n; k++) slots.push({ q, u: way * ((n - 1) / 2 - k) * (n === 3 ? 2.45 : 2.5) }); // corners never overlap: no bumped heads
  }
  const spot = ({ q, u }, v) => { const [x, z] = turn(q, u, v - (q % 2 ? iw : id) / 2); return [cx + x, cz + z]; };
  const s = 1.2, crate = { w: s, d: s, access: [], hides: [], climbs: [[0, 1, 0]], boxes: [['crate', -s / 2, s / 2, 0, 1, -s / 2, s / 2]] };

  let start = Math.floor(rng() * slots.length), at = null;
  for (let n = 0; n < slots.length * 3 && !at; n++) {
    start = (start + 1) % slots.length;
    const slot = slots[start], [x, z] = spot({ q: slot.q, u: slot.u + (rng() - 0.5) * 0.8 }, DEEP + 0.05 + s / 2);
    if (tryPut(crate, slot.q, x, z, 0.02)) at = [r4(x), 1, r4(z)];
  }
  if (!at) return; // no way up: this building is thrown away and the next variation tried

  const steps = [at];
  for (let y = FIRST, i = start; y < room.h - 1.9; y += 1.9 + rng() * 0.25, i++) {
    const slot = slots[i % slots.length], [x, z] = spot(slot, DEEP / 2), side = slot.q % 2 === 1;
    const w = side ? DEEP : LONG, d = side ? LONG : DEEP;
    out.boxes.push({ kind: 'ledge', pos: [r4(x), r4(y - THICK / 2), r4(z)], size: [w, THICK, d], room: room.id });
    overhead.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y: y - THICK });
    addClimb(x, y, z);
    steps.push([r4(x), r4(y), r4(z)]);
  }
  out.routes.push({ room: room.id, steps });
}

// ---------------------------------------------------------------- 6: lamps

// Ceiling fixtures about every 6 m. One in eight works. The entrance
// always has light, and so does the top of a shaft, to pull you up.
function placeLamps(rooms, out, rng) {
  for (const r of rooms) {
    if (r.up && r.type !== 'key') out.lamps.push({ pos: [r4(r.x + r.w / 2), r4(r.up - 0.26), r4(r.z + r.d / 2)], room: r.id, on: false });
    if (r.sky) { // no ceiling to hang from: a lantern on the wall, above door height
      out.lamps.push({ pos: [r4(r.x + r.w / 2), 2.9, r4(r.z + 0.3)], room: r.id, on: false });
      if (r.w * r.d > 80) out.lamps.push({ pos: [r4(r.x + r.w / 2), 2.9, r4(r.z + r.d - 0.3)], room: r.id, on: false });
      continue;
    }
    const nx = Math.max(1, Math.round(r.w / 6)), nz = Math.max(1, Math.round(r.d / 6));
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      out.lamps.push({ pos: [r4(r.x + (r.w * (i + 0.5)) / nx), r4(r.h - 0.06), r4(r.z + (r.d * (j + 0.5)) / nz)], room: r.id, on: false });
    }
  }
  let on = 0;
  for (const type of ['entrance', 'shaft', 'key']) {
    const lamp = out.lamps.find((l) => rooms[l.room].type === type);
    if (lamp) { lamp.on = true; on++; }
  }
  const want = Math.max(2, Math.round(out.lamps.length / 8));
  while (on < want) {
    const lamp = out.lamps[Math.floor(rng() * out.lamps.length)];
    if (!lamp.on) { lamp.on = true; on++; }
  }
}
