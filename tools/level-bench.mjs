// Level bench: builds 500 buildings in Node and measures whether they are playable.
// Exits 1 if any check fails. Run after changing anything in shared/levels/.
//   node tools/level-bench.mjs              all checks
//   node tools/level-bench.mjs 50           fewer seeds
//   node tools/level-bench.mjs --map 12     draws one building as text
// The checks read only the finished boxes, never the generator's own bookkeeping.
import { loadPhysics } from '../shared/sim/physics.js';
import { Sim } from '../shared/sim/sim.js';
import { TICK_RATE, PLAYER, DOOR } from '../shared/constants/game.js';
import { generateLevel } from '../shared/levels/generate.js';
import { ashore, riverAt } from '../shared/sim/rides.js';
import { climbRoute } from './bots.mjs';
import { trainingStep } from './training-bot.mjs';
import { HQ, TRAINING } from '../shared/levels/hq.js';
import { sanitizeInput } from '../shared/schemas/input.js';
import { seededRandom } from '../shared/sim/math.js';
import { CODE, SIZE as MARK, inPicture } from '../shared/levels/cameras.js';
import { WalkGrid } from '../shared/sim/walk.js';
import { fits } from '../shared/sim/player-move.js';

const SHELL = new Set(['floor', 'wall', 'ceiling', 'sky', 'trim']);
const KINDS = new Set([...SHELL, 'wood', 'metal', 'fabric', 'ledge', 'crate', 'sheet', 'curtain', 'enamel', 'pole', 'concrete', 'sack', 'hazard', 'pipe', 'stone', 'earth', 'bark', 'door', 'game', 'game2', 'game3', 'iron', 'marquee', 'hidden', 'stripe', 'horse', 'straw', 'glass', 'snow', 'ice', 'hull', 'hull2', 'glow', 'resin', 'egg', 'basalt', 'ember', 'hole', 'face', 'shoe', 'cabinet', 'frame', 'scenery', 'paper', 'bone', 'gilt', 'gilt2', 'rail', 'bank', 'bulb']);
const UP = 3.8; // the second floor
const SITE = (process.argv.find((a) => a.startsWith('--site=')) || '--site=house').slice(7); // house, hospital, construction, tunnel, arcade, theatre, museum, graveyard, fair, snow, ship, underworld
const STAND = 2 * (PLAYER.halfHeight + PLAYER.radius);
const CROUCH = 0.7;
const REACH = 2.3; // m above your feet that a jump and a mantle reach
const G = 0.1; // flood-fill grid (m)

const lo = (b, i) => b.pos[i] - b.size[i] / 2, hi = (b, i) => b.pos[i] + b.size[i] / 2;
const yawOf = (b) => (b.rot ? b.rot[1] : 0);
const extent = (b) => {
  const c = Math.abs(Math.cos(yawOf(b))), s = Math.abs(Math.sin(yawOf(b)));
  return [(b.size[0] * c + b.size[2] * s) / 2, (b.size[0] * s + b.size[2] * c) / 2];
};
// Distance on the floor plan from a point to a box (0 inside).
function planDistance(b, x, z) {
  let dx = x - b.pos[0], dz = z - b.pos[2];
  const a = yawOf(b);
  if (a) { const c = Math.cos(a), s = Math.sin(a); [dx, dz] = [dx * c - dz * s, dx * s + dz * c]; }
  return Math.hypot(Math.max(0, Math.abs(dx) - b.size[0] / 2), Math.max(0, Math.abs(dz) - b.size[2] / 2));
}

function bounds(level) {
  const f = level.boxes.filter((b) => b.kind === 'floor' || b.kind === 'ember');
  return [Math.min(...f.map((b) => lo(b, 0))) - 1, Math.min(...f.map((b) => lo(b, 2))) - 1, Math.max(...f.map((b) => hi(b, 0))) + 1, Math.max(...f.map((b) => hi(b, 2))) + 1];
}

// Marks every grid point where a body of this radius and height, feet on the floor, is blocked.
// base: the floor they are on. Upstairs that is the second floor and the gallery round the key room.
function blockedGrid(level, radius, height, base = 0) {
  const [x0, z0, x1, z1] = bounds(level);
  const w = Math.round((x1 - x0) / G) + 1, d = Math.round((z1 - z0) / G) + 1, g = new Uint8Array(w * d).fill(1);
  const paint = (b, grow, value) => {
    const [ex, ez] = extent(b);
    const i0 = Math.max(0, Math.ceil((b.pos[0] - ex - grow - x0) / G - 1e-6)), i1 = Math.min(w - 1, Math.floor((b.pos[0] + ex + grow - x0) / G + 1e-6));
    const j0 = Math.max(0, Math.ceil((b.pos[2] - ez - grow - z0) / G - 1e-6)), j1 = Math.min(d - 1, Math.floor((b.pos[2] + ez + grow - z0) / G + 1e-6));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const c = j * w + i;
      if (g[c] !== value && planDistance(b, x0 + i * G, z0 + j * G) <= grow + (value ? -1e-6 : 1e-6)) g[c] = value;
    }
  };
  for (const b of level.boxes) if (Math.abs(hi(b, 1) - base) < 0.01 && (b.kind === 'floor' || (base && b.kind === 'ledge'))) paint(b, 0, 0);
  for (const b of level.boxes) if (hi(b, 1) > base + PLAYER.stepHeight && lo(b, 1) < base + height) paint(b, radius, 1);
  for (const h of level.hills) if (!base) paint({ pos: [(h.x0 + h.x1) / 2, 0, (h.z0 + h.z1) / 2], size: [h.x1 - h.x0, 1, h.z1 - h.z0] }, radius, 1);
  return { g, w, d, x0, z0, cell: (x, z) => Math.round((z - z0) / G) * w + Math.round((x - x0) / G) };
}
function flood(grid, starts) {
  const { g, w } = grid, seen = new Uint8Array(g.length), stack = [];
  const go = (c) => { if (!g[c] && !seen[c]) { seen[c] = 1; stack.push(c); } };
  starts.forEach(go);
  while (stack.length) { const c = stack.pop(); go(c - 1); go(c + 1); go(c - w); go(c + w); }
  return seen;
}
const near = (grid, seen, x, z, r) => {
  const n = Math.ceil(r / G), c = grid.cell(x, z);
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (i * i + j * j <= (r / G) ** 2 && seen[c + j * grid.w + i]) return true;
  return false;
};

// Air inside must not reach the outside. Cuts space along every shell face, so it is
// exact: a gap of any width between walls, floors and ceilings shows up.
function leaks(level) {
  const shell = level.boxes.filter((b) => SHELL.has(b.kind) || hi(b, 1) < 0); // and what lines a pit
  const cuts = [0, 1, 2].map((a) => {
    const v = [...new Set(shell.flatMap((b) => [lo(b, a), hi(b, a)].map((n) => Math.round(n * 1e4))))].sort((p, q) => p - q);
    return [v[0] - 1e4, ...v, v[v.length - 1] + 1e4];
  });
  const [X, Y, Z] = cuts, nx = X.length - 1, ny = Y.length - 1, nz = Z.length - 1;
  const index = cuts.map((c) => new Map(c.map((v, i) => [v, i])));
  const s = new Uint8Array(nx * ny * nz);
  for (const b of shell) {
    const [a, e] = [lo, hi].map((f) => [0, 1, 2].map((k) => index[k].get(Math.round(f(b, k) * 1e4))));
    for (let j = a[1]; j < e[1]; j++) for (let k = a[2]; k < e[2]; k++) s.fill(1, (j * nz + k) * nx + a[0], (j * nz + k) * nx + e[0]);
  }
  const slot = (c, v) => { let i = 0; while (c[i + 1] <= v * 1e4) i++; return i; };
  const stack = [(slot(Y, 1) * nz + slot(Z, level.spawn[2])) * nx + slot(X, level.spawn[0])];
  s[stack[0]] = 2;
  while (stack.length) {
    const c = stack.pop(), i = c % nx, k = Math.floor(c / nx) % nz, j = Math.floor(c / nx / nz);
    if (!i || !j || !k || i === nx - 1 || j === ny - 1 || k === nz - 1) return true;
    for (const n of [c - 1, c + 1, c - nx, c + nx, c - nx * nz, c + nx * nz]) if (!s[n]) { s[n] = 2; stack.push(n); }
  }
  return false;
}

// Do two boxes share volume? Works for yawed boxes (separating axis test on the plan).
function intersect(a, b) {
  const e = 0.001;
  if (lo(a, 1) > hi(b, 1) - e || lo(b, 1) > hi(a, 1) - e) return false;
  const [ax, az] = extent(a), [bx, bz] = extent(b), dx = b.pos[0] - a.pos[0], dz = b.pos[2] - a.pos[2];
  if (Math.abs(dx) > ax + bx - e || Math.abs(dz) > az + bz - e) return false;
  if (!a.rot && !b.rot) return true;
  const axes = [a, b].map((o) => { const c = Math.cos(yawOf(o)), s = Math.sin(yawOf(o)); return [[c, -s], [s, c]]; });
  for (const [ux, uz] of axes.flat()) {
    const size = (o, [p, q]) => (Math.abs(p[0] * ux + p[1] * uz) * o.size[0] + Math.abs(q[0] * ux + q[1] * uz) * o.size[2]) / 2;
    if (Math.abs(dx * ux + dz * uz) > size(a, axes[0]) + size(b, axes[1]) - e) return false;
  }
  return true;
}

// The Styx: nowhere can you step out over it, and it has no beginning and no end. Followed along its
// middle, every half metre is over fire, and every room but its own four sides is inside the bend.
function styxRound({ river, rooms, pits }) {
  const on = (x, z) => pits.some((p) => p.kind === 'styx' && x > p.x0 - 1e-6 && x < p.x1 + 1e-6 && z > p.z0 - 1e-6 && z < p.z1 + 1e-6), start = riverAt(river, 0), end = riverAt(river, river.long - 1e-6);
  if (Math.hypot(start.x - end.x, start.z - end.z) > 0.01) return false;
  let prev = end; for (let u = 0; u < river.long; u += 0.5) { const p = riverAt(river, u); if (Math.hypot(p.x - prev.x, p.z - prev.z) > 0.6 || ![-1.2, 0, 0.7].every((v) => on(p.x - p.dz * v, p.z + p.dx * v))) return false; prev = p; }
  return rooms.every((r) => river.rooms.includes(r.id) || (r.x > river.x0 + river.half && r.x + r.w < river.x1 - river.half && r.z > river.z0 + river.half && r.z + r.d < river.z1 - river.half));
}

// Every rule for one building. Returns the names of the rules it breaks, with a detail.
function inspect(level) {
  const bad = [], fail = (rule, detail = '') => bad.push([rule, detail]);
  const { rooms, doors, boxes, hides, climbs } = level, car = rooms.find((r) => r.type === 'lift'), { secret } = level, locked = secret && rooms.at(-1), many = rooms.length - (secret ? 2 : 1);
  const room = (id) => rooms.find((r) => r.id === id);

  const next = rooms.map(() => []);
  for (const d of doors) { next[d.a].push(d.b); next[d.b].push(d.a); }
  const met = new Set([0]);
  for (const id of met) for (const n of next[id]) met.add(n);
  if (met.size !== rooms.length) fail('all rooms connected');
  if (doors.length < rooms.length + 2) fail('at least 3 loops', `${doors.length - rooms.length + 1}`);
  if (many < 14 || many > 20 || !car) fail('14 to 20 rooms', `${many}`); // and the elevator
  if (boxes.length > 960) fail('at most 960 boxes', `${boxes.length}`);
  if (boxes.some((b) => !KINDS.has(b.kind) || !room(b.room) || b.size.some((v) => !(v > 0)) || b.pos.some((v) => !Number.isFinite(v)))) fail('boxes well formed');
  if (leaks(level)) fail('sealed');

  // The entrance: on the outer edge, spawn inside it, uncluttered.
  const e = rooms[0], south = car.z;
  if (e.type !== 'entrance' || Math.abs(e.z + e.d - south) > 1e-6 || (level.river ? !styxRound(level) : Math.max(...rooms.filter((r) => r !== car).map((r) => r.z + r.d)) > south + 1e-6) || level.spawn[0] < car.x || level.spawn[0] > car.x + car.w || level.spawn[2] < car.z || level.spawn[2] > car.z + car.d) fail('entrance on the edge');

  // Nothing overlaps anything (ceilings and floors are meant to run into the walls).
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (a.ramp || b.ramp) continue; // a slope, and the steps that fill it
    if (['floor', 'ceiling', 'sky'].includes(a.kind) && b.kind === 'wall') continue;
    if (['floor', 'ceiling', 'sky'].includes(b.kind) && a.kind === 'wall') continue;
    if (intersect(a, b)) { fail('no overlapping boxes', `${a.kind} and ${b.kind} in room ${a.room}`); i = boxes.length; break; }
  }

  for (const d of doors) {
    if (d.crawl ? d.width < 1 || d.height < 0.8 || d.leaves.length : d.width < 1.4 || d.width > 2 || d.height !== 2.2) fail('doors 1.4 to 2 m wide');
    const half = d.width / 2 - 0.01, zone = d.axis === 'x' ? [2.6, 2 * half] : [2 * half, 2.6];
    const air = { pos: [d.pos[0], d.height / 2, d.pos[2]], size: [zone[0], d.height - 0.02, zone[1]] };
    const hit = boxes.find((b) => intersect(b, air) || (d.up && intersect(b, { ...air, pos: [d.pos[0], d.up + 1.1, d.pos[2]] })));
    if (hit) fail('doors clear 1.2 m both sides', `${hit.kind} at ${d.a}-${d.b}`);
  }

  // Walking, standing up: a 1 m wide body reaches every door and every room.
  const wide = blockedGrid(level, 0.48, STAND), wideSeen = flood(wide, [wide.cell(level.spawn[0], level.spawn[2])]);
  if (doors.some((d) => !d.crawl && !near(wide, wideSeen, d.pos[0], d.pos[2], 0.1))) fail('1 m route to every door');
  const stand = blockedGrid(level, PLAYER.radius, STAND), low = blockedGrid(level, PLAYER.radius, 0.8);
  let seen = flood(stand, [stand.cell(level.spawn[0], level.spawn[2])]);
  if (rooms.some((r) => r.den && [0, 1].every(() => seen[stand.cell(r.x + r.w / 2, r.z + r.d / 2)]))) fail('dens only by crawling');
  { // then through the holes
    const under = []; for (let c = 0; c < seen.length; c++) if (seen[c] && !low.g[c]) under.push(c);
    const through = flood(low, under), more = []; for (let c = 0; c < seen.length; c++) if (seen[c] || (through[c] && !stand.g[c])) more.push(c);
    seen = flood(stand, more);
  }
  if (rooms.filter((r) => r.type === 'key').length < 1) fail('a key room');
  if (rooms.some((r) => r.up)) { // walk the whole second floor from the gallery
    const k = rooms.find((r) => r.type === 'key'), top = blockedGrid(level, 0.4, STAND, UP), all = flood(top, [top.cell(k.x + k.w / 2, k.z + 1.1)]);
    if (doors.some((d) => d.up && !near(top, all, d.pos[0], d.pos[2], 0.15))) fail('second floor all joined up');
    if (rooms.filter((r) => r.up).length < 4 || !climbs.some((c) => c.base && room(c.room).type !== 'key')) fail('second floor all joined up', 'too small');
  }
  const area = rooms.map(() => 0);
  let open = 0, reached = 0;
  for (let c = 0; c < seen.length; c++) { if (!stand.g[c]) open++; if (seen[c]) reached++; }
  for (const r of rooms) {
    for (let z = r.z + 0.5; z < r.z + r.d; z += 0.5) for (let x = r.x + 0.5; x < r.x + r.w; x += 0.5) if (seen[stand.cell(x, z)]) area[r.id] += 0.25;
    if (area[r.id] < 1.5) fail('room floor reachable', `room ${r.id} ${r.theme}`);
  }

  // Hides: covered, too low to stand in, room to crouch, and a way in 0.8 m high and ~0.9 m wide.
  const crawl = blockedGrid(level, 0.43, 0.8);
  const starts = [];
  for (let c = 0; c < seen.length; c++) if (seen[c] && !crawl.g[c]) starts.push(c);
  const crawled = flood(crawl, starts);
  for (const h of hides) {
    if (h.pos[1] > 1) continue; // upstairs
    const [x, , z] = h.pos;
    const roof = boxes.filter((b) => lo(b, 1) > 0.1 && lo(b, 1) < STAND && planDistance(b, x, z) === 0);
    if (!roof.length || Math.min(...roof.map((b) => lo(b, 1))) < 0.8) fail('hides covered, 0.8 m high', `room ${h.room}`);
    if (boxes.some((b) => b.kind !== 'floor' && lo(b, 1) < CROUCH && planDistance(b, x, z) < PLAYER.radius)) fail('hides fit a crouched player', `room ${h.room}`);
    if (!near(crawl, crawled, x, z, 0.25)) fail('hides can be reached', `room ${h.room} ${room(h.room)?.theme}`);
  }
  if (hides.length < 6 || new Set(hides.map((h) => h.room)).size < 4) fail('6 hides in 4 rooms');

  // Climbs: a real top, headroom, and something within reach below it.
  for (const c of climbs) {
    const [x, y, z] = c.pos;
    if (!boxes.some((b) => Math.abs(hi(b, 1) - y) < 0.002 && planDistance(b, x, z) === 0)) fail('climbs have a top', `room ${c.room}`);
    if (boxes.some((b) => hi(b, 1) > y + 0.01 && lo(b, 1) < y + STAND && planDistance(b, x, z) < 0.2)) fail('climbs have headroom', `room ${c.room} y ${y}`);
    if (y > REACH && !['shaft', 'key'].includes(room(c.room).type) && !c.base) {
      const top = boxes.find((b) => Math.abs(hi(b, 1) - y) < 0.002 && planDistance(b, x, z) === 0);
      const step = top && boxes.some((b) => b.room === c.room && !SHELL.has(b.kind) && hi(b, 1) < y - 0.3 && y - hi(b, 1) <= REACH
        && Math.min(b.size[0], b.size[2]) >= 0.7 && Math.abs(b.pos[0] - top.pos[0]) < extent(b)[0] + extent(top)[0] + 0.3 && Math.abs(b.pos[2] - top.pos[2]) < extent(b)[1] + extent(top)[1] + 0.3);
      if (!step) fail('high ledges have a way up', `room ${c.room} y ${y}`);
    }
  }
  if (climbs.length < 6) fail('6 climbs');

  // Every building has a climbing shaft, each shelf one jump and one mantle from the last.
  if (level.routes.length !== 1) fail('one climbing shaft', `${level.routes.length}`);
  for (const { room: id, steps } of level.routes) {
    if (room(id).h - steps.at(-1)[1] > 4.2) fail('shaft climbs to the top', `room ${id}`);
    for (let i = 1; i < steps.length; i++) if (steps[i][1] - steps[i - 1][1] > REACH) fail('shaft shelves within reach', `room ${id} shelf ${i}`);
  }

  if (level.river) {
    if (!styxRound(level)) fail('the Styx runs right round');
    const docks = level.gear.filter((g) => g.kind === 'dock');
    if (docks.length !== 4 || new Set(docks.map((g) => g.room)).size !== 4 || docks.some((g) => { const a = riverAt(level.river, level.river.stops[g.end]); return Math.hypot(a.x - g.pos[0], a.z - g.pos[2]) > 1.7 || [0, 1, 2, 3].some((k) => { const o = ashore(level.river, g.end, k); return !near(wide, wideSeen, o.x, o.z, 0.15); }); })) fail('every landing can be reached');
    // Nobody who is only walking ends up in it: the parapet has no gap.
    const arm = level.pits.filter((p) => p.open); if (!level.arm || arm.length < 2 || arm.some((p) => p.room !== level.arm.room || Math.max(p.x1 - p.x0, p.z1 - p.z0) > 8.1)) fail('an arm of it runs through the street, with places to cross');
    if (level.pits.some((p) => { if (p.kind !== 'styx' || p.open) return false; for (let x = p.x0; x <= p.x1; x += 0.2) for (let z = p.z0; z <= p.z1; z += 0.2) if (seen[stand.cell(x, z)]) return true; return false; })) fail('the parapet is whole');
  }

  // Things to use: somebody can stand in front of them.
  for (const g of level.gear) if (!['balls', 'sled', 'wheel'].includes(g.kind) && !near(stand, seen, g.front[0], g.front[2], 0.45)) fail('gear can be reached', `${g.kind} in room ${g.room} ${room(g.room).theme}`);

  // Doors: every leaf fits its frame, and no furniture stands where it swings.
  for (const d of doors) for (const l of d.leaves) {
    const [hx, hz] = l.hinge;
    for (let a = -DOOR.maxAngle; a <= DOOR.maxAngle; a += DOOR.maxAngle / 8) for (const k of [0.5, 0.8, 1]) {
      const c = Math.cos(a), s = Math.sin(a), x = hx + (l.along[0] * c + l.along[1] * s) * l.length * k, z = hz + (l.along[1] * c - l.along[0] * s) * l.length * k;
      if (boxes.some((b) => b.kind !== 'floor' && b.kind !== 'trim' && lo(b, 1) < d.height && planDistance(b, x, z) < 0.02)) fail('doors swing freely', `door ${d.a}-${d.b}`);
    }
  }

  // The locked room: shut, everything else can still be reached; you can stand at its door; and what is
  // in there stands on something, in reach.
  if (secret) {
    const shut = { ...level, boxes: [...boxes, { kind: 'metal', room: secret.host, ...secret.solid }] }, g = blockedGrid(shut, PLAYER.radius, STAND), out = flood(g, [g.cell(level.spawn[0], level.spawn[2])]), all = flood(stand, [stand.cell(level.spawn[0], level.spawn[2])]), mid = [locked.x + locked.w / 2, locked.z + locked.d / 2];
    if (locked.type !== 'secret' || next[secret.room].length !== 1 || near(g, out, ...mid, 1.5)) fail('locked room shuts', `room ${secret.host}`);
    let lost = 0; for (let c = 0; c < all.length; c++) if (all[c] && !out[c]) { const x = g.x0 + (c % g.w) * G, z = g.z0 + Math.floor(c / g.w) * G; if (!(x > locked.x - 0.4 && x < locked.x + locked.w + 0.4 && z > locked.z - 0.4 && z < locked.z + locked.d + 0.4)) lost++; }
    if (lost) fail('nothing else is behind it', `${lost} cells`);
    if (!near(g, out, secret.reader[0], secret.reader[2], 0.7)) fail('its door can be reached');
    if (secret.loot.length < 5 || secret.loot.some(([x, y, z]) => !boxes.some((b) => b.room === secret.room && Math.abs(hi(b, 1) - y) < 0.002 && planDistance(b, x, z) === 0) || !near(stand, seen, x, z, 1.2))) fail('its loot can be reached');
  }

  const on = level.lamps.filter((l) => l.on).length;
  if (on < 2 || on / level.lamps.length > 0.3) fail('about 1 in 8 lamps on', `${on}/${level.lamps.length}`);
  return { bad, reach: reached / open, deadEnds: next.filter((n) => n.length === 1).length };
}

function map(level) {
  const [x0, z0, x1, z1] = bounds(level), cx = 0.25, cz = 0.5, rows = [];
  for (let z = z0 + 0.75; z < z1 - 0.5; z += cz) {
    let line = '';
    for (let x = x0 + 0.75; x < x1 - 0.5; x += cx) {
      const hit = (kinds, y0, y1) => level.boxes.some((b) => kinds.includes(b.kind) && lo(b, 1) < y1 && hi(b, 1) > y0
        && planDistance({ ...b, size: [b.size[0] + (kinds[0] === 'wall' ? cx * 0.6 : 0), 1, b.size[2] + (kinds[0] === 'wall' ? cz * 0.7 : 0)] }, x, z) === 0);
      const at = (list) => list.some((p) => Math.abs(p.pos[0] - x) <= cx / 2 && Math.abs(p.pos[2] - z) <= cz / 2);
      if (Math.abs(level.spawn[0] - x) <= cx / 2 && Math.abs(level.spawn[2] - z) <= cz / 2) line += '@';
      else if (hit(['wall', 'trim'], 0.5, 2)) line += '#';
      else if (at(level.hides)) line += 'h';
      else if (hit(['crate'], 0, 1.5)) line += 'c';
      else if (hit(['ledge'], 0, 2)) line += 'L';
      else if (hit(['fabric'], 0, 1.5)) line += 's';
      else if (hit(['wood', 'metal'], 1.3, 2)) line += 'M';
      else if (hit(['wood', 'metal'], 0, 1.3)) line += 'o';
      else if (hit(['ledge'], 2, 5)) line += '"';
      else line += hit(['floor'], -1, 1) ? '.' : ' ';
    }
    rows.push(line);
  }
  for (const r of level.rooms) {
    const row = Math.round((r.z + 0.7 - z0 - 0.75) / cz), col = Math.round((r.x + 0.5 - x0 - 0.75) / cx);
    rows[row] = rows[row].slice(0, col) + String(r.id) + rows[row].slice(col + String(r.id).length);
  }
  console.log(rows.join('\n'));
  console.log(`\n${level.id}: ${level.rooms.map((r) => `${r.id} ${r.theme} ${r.w}x${r.d}`).join(', ')}`);
  console.log(`${level.boxes.length} boxes, ${level.doors.length} doors, ${level.hides.length} hides, ${level.climbs.length} climbs, ${level.lamps.filter((l) => l.on).length}/${level.lamps.length} lamps on`);
  console.log('# wall  @ spawn  h hide  o low furniture  M tall furniture  s bed or sofa  c crate  L block  " ledge overhead');
}

const args = process.argv.slice(2).filter((a) => !a.startsWith('--site='));
if (args[0] === '--map') {
  const level = generateLevel(Number(args[1] || 1), SITE);
  map(level);
  const { bad } = inspect(level);
  for (const [rule, detail] of bad) console.log(`FAIL ${rule} ${detail}`);
  process.exit(bad.length ? 1 : 0);
}

const COUNT = Number(args[0]) || 500;
const RULES = ['same seed, same building', 'boxes well formed', 'sealed', 'all rooms connected', 'at least 3 loops', '14 to 20 rooms', 'entrance on the edge',
  'at most 960 boxes', 'no overlapping boxes', 'doors 1.4 to 2 m wide', 'doors clear 1.2 m both sides', '1 m route to every door', 'room floor reachable',
  'hides covered, 0.8 m high', 'hides fit a crouched player', 'hides can be reached', '6 hides in 4 rooms',
  'a key room', 'dens only by crawling', 'second floor all joined up', 'gear can be reached', 'climbs have a top', 'climbs have headroom', 'high ledges have a way up', '6 climbs',
  ...(SITE === 'underworld' ? ['the Styx runs right round', 'every landing can be reached', 'the parapet is whole'] : []), 'one climbing shaft', 'shaft climbs to the top', 'shaft shelves within reach', 'doors swing freely', 'about 1 in 8 lamps on',
  'locked room shuts', 'nothing else is behind it', 'its door can be reached', 'its loot can be reached'];
const broken = new Map(RULES.map((r) => [r, []]));
const stats = { 'build time (ms)': [], boxes: [], rooms: [], doors: [], 'dead-end rooms': [], hides: [], climbs: [], 'floor reachable (%)': [] };
const layouts = new Set(), types = {}; let secrets = 0;
generateLevel(999999, SITE); // let Node warm up before timing
for (let seed = 1; seed <= COUNT; seed++) {
  const t = performance.now(), level = generateLevel(seed, SITE);
  stats['build time (ms)'].push(performance.now() - t);
  const { bad, reach, deadEnds } = inspect(level); if (level.secret) secrets++;
  if (JSON.stringify(level) !== JSON.stringify(generateLevel(seed, SITE))) bad.push(['same seed, same building', '']);
  for (const [rule, detail] of bad) broken.get(rule).push(`seed ${seed} ${detail}`);
  layouts.add(JSON.stringify(level.rooms.map((r) => [r.x, r.z, r.w, r.d])));
  for (const r of level.rooms) types[r.theme] = (types[r.theme] || 0) + 1;
  for (const [k, v] of [['boxes', level.boxes.length], ['rooms', level.rooms.length], ['doors', level.doors.length], ['dead-end rooms', deadEnds], ['hides', level.hides.length], ['climbs', level.climbs.length], ['floor reachable (%)', reach * 100]]) stats[k].push(v);
}

const results = RULES.map((name) => {
  const list = broken.get(name);
  return { name, ok: !list.length, value: list.length ? `${new Set(list.map((l) => l.split(' ')[1])).size} seeds, first: ${list[0]}` : '' };
});
const sorted = [...stats['build time (ms)']].sort((a, b) => a - b), p95 = sorted[Math.floor(sorted.length * 0.95)];
results.push({ name: 'builds in under 50 ms (95 in 100)', ok: p95 < 50, value: `${p95.toFixed(1)} ms` });
results.push({ name: 'a locked room in about half of them', ok: secrets > COUNT * 0.35 && secrets < COUNT * 0.7, value: `${secrets} of ${COUNT}` });
results.push({ name: 'layouts all different', ok: layouts.size >= COUNT * 0.99, value: `${layouts.size} of ${COUNT}` });

// Real physics: stand in the entrance, then walk a real route through every door of the building.
const R = await loadPhysics();
let stood = 0, walked = 0, toured = 0;
const PHYSICS = [1, 2, 3, 4, 5, 6, 7, 8], stuck = [];
for (const seed of PHYSICS) {
  const level = generateLevel(seed, SITE), sim = new Sim(R, level);
  sim.addPlayer('p');
  let seq = 0;
  const go = (yaw, forward) => {
    sim.setInput('p', { seq: seq++, forward, right: 0, yaw, pitch: 0, jump: false, sprint: false });
    sim.step();
    return sim.playerState('p');
  };
  let s;
  for (let t = 0; t < TICK_RATE / 2; t++) s = go(level.spawnYaw, 0);
  if (s.grounded && Math.abs(s.y) < 0.05) stood++;
  const z = s.z;
  for (let t = 0; t < TICK_RATE / 2; t++) s = go(level.spawnYaw, 1);
  if (z - s.z > 1.5 && Math.abs(s.y) < 0.05) walked++;

  // Follow the flood-fill grid from door to door.
  const grid = blockedGrid(level, 0.45, STAND);
  // People push doors away from the hinge, so the route keeps off the hinge side.
  for (const l of level.doors.flatMap((d) => d.leaves)) for (let k = 0; k <= 0.6; k += G / 2) grid.g[grid.cell(l.hinge[0] + l.along[0] * k, l.hinge[1] + l.along[1] * k)] = 1;
  let ok = true; sim.unlock(); // the locked room too: that it is shut until then is job-bench's business
  for (const d of level.doors.filter((o) => !o.crawl)) {
    const target = grid.cell(d.pos[0], d.pos[2]), dist = new Int32Array(grid.g.length).fill(-1), queue = [target];
    dist[target] = 0;
    for (let q = 0; q < queue.length; q++) for (const n of [1, -1, grid.w, -grid.w]) {
      const c = queue[q] + n;
      if (!grid.g[c] && dist[c] < 0) { dist[c] = dist[queue[q]] + 1; queue.push(c); }
    }
    const far = () => Math.hypot(s.x - d.pos[0], s.z - d.pos[2]);
    let was = [0, 0], dodge = 0, side = 1, tries = 0;
    for (let t = 0; t < 40 * TICK_RATE && far() > 0.3; t++) {
      let c = grid.cell(s.x, s.z);
      if (dist[c] < 0) for (let r = 1; r < 5 && dist[c] < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const n = grid.cell(s.x, s.z) + j * grid.w + i; if (dist[c] < 0 && dist[n] >= 0) c = n; }
      for (let k = 0; k < 4; k++) for (const n of [1, -1, grid.w, -grid.w]) if (dist[c + n] >= 0 && dist[c + n] < dist[c]) { c += n; break; }
      const tx = grid.x0 + (c % grid.w) * G - s.x, tz = grid.z0 + Math.floor(c / grid.w) * G - s.z;
      // Caught on a door that is already open to its stop: step round it, as anyone would.
      if (t % 45 === 0) { if (t && Math.hypot(s.x - was[0], s.z - was[1]) < 0.4) dodge = 40; was = [s.x, s.z]; if (dodge === 40) { side = -side; dodge += 20 * (tries++ % 4); } }
      s = go(Math.atan2(-tx, -tz) + (dodge-- > 0 ? side * 1.7 : 0), 1);
    }
    if (far() > 0.3 || Math.abs(s.y) > 0.05) { ok = false; stuck.push(`seed ${seed} door ${d.a}-${d.b}, stopped at ${s.x.toFixed(1)}, ${s.y.toFixed(1)}, ${s.z.toFixed(1)}`); break; }
  }
  if (ok) toured++;
  sim.dispose();
}
// A bot climbs every shaft: run, jump, press jump again at the ledge.
let climbed = 0, fell = '';
const SHAFTS = Math.min(COUNT, 120);
for (let seed = 1; seed <= SHAFTS; seed++) {
  const level = generateLevel(seed, SITE), sim = new Sim(R, level);
  let r;
  for (const secondPress of [0.25, 0.2, 0.3]) { r = climbRoute(sim, level.routes[0].steps, { secondPress }); if (r.ok) break; } // a person would try again
  if (r.ok) climbed++; else fell ||= `seed ${seed} fell at shelf ${r.step} of ${r.of}`;
  sim.dispose();
}
results.push({ name: 'physics: a bot climbs every shaft', ok: climbed === SHAFTS, value: `${climbed} of ${SHAFTS} ${fell}` });
// Through every hole, crouched; up everything in the key rooms that is meant to be climbed; and
// up and down every hill.
let holes = 0, ways = 0, tops = 0, all = [0, 0, 0], where = ['', '', ''];
for (let seed = 1; seed <= Math.min(COUNT, 40); seed++) {
  const level = generateLevel(seed, SITE), sim = new Sim(R, level), p = sim.addPlayer('p');
  const run = (from, to, cmd, time) => { Object.assign(p.pos, from); Object.assign(p.vel, { x: 0, y: 0, z: 0 }); p.crouched = !!cmd.crouch; p.mode = 'walk'; p.climb = null; for (let t = 0; t < time * TICK_RATE; t++) { const dx = to[0] - p.pos.x, dz = to[2] - p.pos.z; if (Math.hypot(dx, dz) < 0.3) return true; sim.setInput('p', { seq: t, forward: 1, yaw: Math.atan2(-dx, -dz), ...cmd }); sim.step(); } return false; };
  for (const d of level.doors) if (d.crawl) { all[0]++; const [u, v] = d.axis === 'x' ? [1.2, 0] : [0, 1.2]; if (run({ x: d.pos[0] - u, y: 0.02, z: d.pos[2] - v }, [d.pos[0] + u, 0, d.pos[2] + v], { crouch: true }, 5)) holes++; else where[0] ||= `seed ${seed} ${d.a}-${d.b}`; }
  for (const h of level.hills) { all[2]++; const [fx, fz] = h.foot, [tx, tz] = h.top, d = Math.hypot(tx - fx, tz - fz); run({ x: fx - ((tx - fx) / d) * 0.6, y: 0.02, z: fz - ((tz - fz) / d) * 0.6 }, [tx, 0, tz], {}, 9); if (Math.abs(p.pos.y - h.rise) < 0.3) tops++; else where[2] ||= `seed ${seed} got to ${p.pos.y.toFixed(1)} of ${h.rise}`; }
  sim.removePlayer('p');
  for (const { steps } of level.ups) { all[1]++; let r; for (const secondPress of [0.25, 0.2, 0.3, 0.15, 0.35]) { r = climbRoute(sim, steps, { secondPress }); if (r.ok) break; } if (r.ok) ways++; else where[1] ||= `seed ${seed} fell at ${r.step} of ${r.of}`; }
  sim.dispose();
}
['crawls through every hole', 'climbs to the top of the key room', 'walks up every hill'].forEach((name, i) => results.push({ name: `physics: ${name}`, ok: [holes, ways, tops][i] === all[i], value: `${[holes, ways, tops][i]} of ${all[i]} ${where[i]}` }));
const n = PHYSICS.length;
results.push({ name: 'physics: stands at the spawn', ok: stood === n, value: `${stood} of ${n}` });
results.push({ name: 'physics: walks forward', ok: walked === n, value: `${walked} of ${n}` });
results.push({ name: 'physics: walks to every door', ok: toured === n, value: `${toured} of ${n} ${stuck[0] || ''}` });

// The arcade: everything its game with the cameras needs is there, and can be reached and seen (shared/levels/cameras.js).
if (SITE === 'arcade') {
  let there = 0, marks = 0, seats = 0, shut = 0, least = 99, far = 99, why = '', codes = new Set(); const small = [];
  for (let seed = 1; seed <= COUNT; seed++) {
    const level = generateLevel(seed, SITE), { eyes } = level, sim = new Sim(R, level), grid = new WalkGrid(level), out = level.doors.find((d) => (d.a === 0 || d.b === 0) && d.b !== level.lift.room), from = grid.field(grid.near(out.pos[0], out.pos[2] - 1.5)), walk = ([x, , z]) => { const c = grid.near(x, z, 3); return c >= 0 && from[c] >= 0; }, look = ([x, y, z], [a, b, c]) => { const d = { x: a - x, y: b - y, z: c - z }, l = Math.hypot(d.x, d.y, d.z); return sim.ray({ x: x + d.x / l * 0.3, y: y + d.y / l * 0.3, z: z + d.z / l * 0.3 }, { x: d.x / l, y: d.y / l, z: d.z / l }, l - 0.35) >= l - 0.36; };
    if (eyes.desks.length >= 2 && [...eyes.desks.map((d) => d.gear), eyes.vault, eyes.power].every((g) => walk(g.front)) && eyes.cams.length >= 3) there++; else why ||= `seed ${seed}`;
    const h = MARK / 2; if (eyes.marks.length === CODE && new Set(eyes.marks.map((m) => m.cam)).size === CODE && eyes.marks.every((m, i) => { const c = eyes.cams[m.cam], side = m.face[0] ? [0, 1] : [1, 0]; small.push(1 / Math.hypot(...c.pos.map((v, k) => v - m.pos[k]))); return m.what === eyes.code[i] && [[0, 0], [-h, -h], [h, h], [-h, h], [h, -h]].every(([u, v]) => { const p = [m.pos[0] + side[0] * u, m.pos[1] + v, m.pos[2] + side[1] * u]; return inPicture(c, ...p, 0.95) && look(c.pos, p); }); })) marks++; else why += ` seed ${seed}`;
    if (eyes.desks.every((d) => fits(sim, d.seat[0] + d.gear.face[0] * 0.7, 0.02, d.seat[1] + d.gear.face[1] * 0.7, 0.45))) seats++; if (eyes.desks.every((d) => eyes.shutters.some((s) => s.rooms.includes(d.room)))) shut++;
    least = Math.min(least, eyes.cams.length); far = Math.min(far, ...eyes.desks.map((d) => Math.hypot(d.gear.pos[0] - eyes.power.pos[0], d.gear.pos[2] - eyes.power.pos[2]))); codes.add(eyes.code.join()); sim.dispose();
  }
  results.push({ name: 'arcade: two desks, a vault and a fuse box, all reachable', ok: there === COUNT, value: `${there} of ${COUNT}, at least ${least} cameras ${why}` }, { name: 'arcade: all three marks can be read through a camera', ok: marks === COUNT, value: `${marks} of ${COUNT}, the farthest ${(1 / Math.min(...small)).toFixed(1)} m from its camera` }, { name: 'arcade: room to get up from every desk', ok: seats === COUNT, value: `${seats} of ${COUNT}` }, { name: 'arcade: every security room has shutters', ok: shut === COUNT, value: `${shut} of ${COUNT}` }, { name: 'arcade: the fuse box is a run away', ok: far >= 9, value: `at least ${far.toFixed(0)} m` }, { name: 'arcade: codes differ', ok: codes.size > Math.min(COUNT * 0.3, 100), value: `${codes.size} of 216` });
}

// The training room at headquarters: the loop can be run, its last gap needs the wall, and nothing gets out but by the door.
{
  const sim = new Sim(R, HQ), gym = HQ.rooms.find((r) => r.theme === 'training'), way = HQ.doors.find((d) => d.b === gym.id), inside = (p) => p.x > gym.x && p.x < gym.x + gym.w && p.z > gym.z && p.z < gym.z + gym.d;
  const run = (from, brain, secs) => { const p = sim.addPlayer('me', from); let t = 0; for (; t < secs * TICK_RATE; t++) { const c = brain(sim.playerState('me'), t); if (!c) break; sim.stepOne('me', sanitizeInput({ seq: t, ...c })); sim.stepDoors(); } const s = sim.playerState('me'); sim.removePlayer('me'); return { s, secs: t / TICK_RATE, p }; };
  const memory = {}, seen = new Set(), loop = run([-9, 0, -4.6], (s) => { seen.add(s.mode); if (s.hop) seen.add('hop'); return trainingStep(s, memory); }, 40);
  results.push({ name: 'training: the loop can be run', ok: memory.leg === 'finish' && loop.secs < 20 && ['slide', 'hop'].every((m) => seen.has(m)), value: `${loop.secs.toFixed(1)} s, ${[...seen].join(' ')}` });
  let far = -99, reach = -99; for (const z of [-7.2, -6.4, -5.6]) for (let k = 0; k < 12; k++) for (const slide of [0, 1]) { let gone = false, end = null; run([-22, 1.62, z], (s) => { if (s.y > 1.2) reach = Math.max(reach, s.x); if (gone && s.grounded) { end = s; return null; } if (!s.grounded && s.x > -19.4) gone = true; return { yaw: -Math.PI / 2, pitch: 0, forward: 1, sprint: true, crouch: slide && s.x > -20.6 && s.grounded, jump: s.x > -19.75 + k * 0.05 && s.grounded }; }, 4); if (end && end.y > 0.9) far = Math.max(far, end.x); }
  results.push({ name: 'training: no way over the last gap without the wall', ok: far === -99 && reach > -17.5, value: far > -99 ? `landed at ${far.toFixed(1)}` : `still ${(-12.1 - reach).toFixed(1)} m short at its height` });
  let leaks = 0, where = ''; for (let x = gym.x + 0.6; x < gym.x + gym.w; x += 1.7) for (let z = gym.z + 0.6; z < gym.z + gym.d; z += 1.5) for (const y of [0.5, 2.1, 4.2]) for (let a = 0; a < 48; a++) for (const up of [-0.4, 0, 0.5]) { const d = { x: Math.cos(a / 48 * 6.283) * Math.cos(up), y: Math.sin(up), z: Math.sin(a / 48 * 6.283) * Math.cos(up) }, t = sim.ray({ x, y, z }, d, 60), q = { x: x + d.x * t, y: y + d.y * t, z: z + d.z * t }; if (!inside(q) && t > 0.01 && (t >= 60 || q.x < gym.x - 0.3 || q.z < gym.z - 0.3 || q.z > gym.z + gym.d + 0.3 && q.x < -8.2 || q.y > gym.h + 0.1 || q.y < -0.05)) { leaks++; where ||= `from ${x.toFixed(1)} ${y} ${z.toFixed(1)}`; } }
  results.push({ name: 'training: sealed, but for the door', ok: !leaks, value: `${leaks} gaps ${where}` });
  let lost = 0; const rnd = seededRandom(5); for (let i = 0; i < 60; i++) { const yaw0 = rnd() * 6.283; let yaw = yaw0; const out = run([-13 - rnd() * 12, 0.02, -3.6 + rnd() * 3], (s, t) => { if (t % 50 === 0) yaw = rnd() * 6.283; return { yaw, pitch: 0, forward: 1, sprint: true, jump: t % 20 < 3, crouch: t % 170 > 140 }; }, 9).s; if (!inside(out) && !(out.x > -8.3 && out.x < 14 && out.z < 13.6 && out.z > -6) || out.y < -0.1 || out.y > 5) lost++; }
  results.push({ name: 'training: 60 people throwing themselves about stay in', ok: !lost, value: `${lost} out` });
  results.push({ name: 'training: the door is wide and every cutout has its place', ok: way.width > 1.4 && way.height > 2.2 && HQ.range.length >= 5 && HQ.range.every((c) => c.x > gym.x + 1 && c.x < -13 && c.z > -4.6 && c.z < gym.z + gym.d - 0.5 && !HQ.boxes.some((b) => b.kind !== 'floor' && b.size[1] > 0.02 && Math.abs(b.pos[0] - c.x) < b.size[0] / 2 + 0.3 && Math.abs(b.pos[2] - c.z) < b.size[2] / 2 + 0.3 && b.pos[1] < 3)), value: `${HQ.range.length} cutouts` });
  sim.dispose?.();
}

const width = Math.max(...results.map((r) => r.name.length));
console.log(`${COUNT} buildings\n`);
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name.padEnd(width)}  ${r.value}`);
console.log(`\n${''.padEnd(22)}${'least'.padStart(8)}${'average'.padStart(9)}${'most'.padStart(8)}`);
for (const [name, v] of Object.entries(stats)) {
  console.log(name.padEnd(22) + [Math.min(...v), v.reduce((a, b) => a + b, 0) / v.length, Math.max(...v)].map((x, i) => x.toFixed(name.includes('(') || i === 1 ? 1 : 0).padStart(i === 1 ? 9 : 8)).join(''));
}
console.log(`\nrooms by theme: ${Object.entries(types).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} check(s) failed` : `\nall ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
