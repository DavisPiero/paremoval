// The whole job: headquarters, contracts, money, loot, carrying, monsters, going home.
// Owns the simulation of wherever the crew is now. Runs in your browser when you play alone
// and on the server for a crew. `view` is everything the screen needs to know.
//
// A trip: headquarters -> van -> building (the elevator goes down, opens, and later goes up
// again) -> van -> headquarters.
import { FERRY, VAULT } from '../constants/places.js';
import { BEAM, CART, HUNT, JOB, MATE, PLAYER, RIDE, THROW, TICK_DT } from '../constants/game.js';
import { GOODS, HATS, LOOT, MONSTERS, MONSTER_IDS, SHOP, SUITS, ownedOf, priceOf } from '../constants/goods.js';
import { CAN, FAKE, HORROR, NOISE } from '../constants/horror.js';
import { ARMS, GUNS, RELICS, RELIC_CHANCE, SLOTS, pickRelic } from '../constants/weapons.js';
import { generateLevel } from '../levels/generate.js';
import { HQ } from '../levels/hq.js';
import { SITES, SITE_IDS, livesIn } from '../levels/sites.js';
import { TEST_YARD } from '../levels/test-yard.js';
import { VAN } from '../levels/van.js';
import { newBody, sizeOf, stepHeld, stepLoose, throwSpeed } from './carry.js';
import { grabCart, overCart, rollCart, slotAt } from './cart.js';
import { Director } from './director.js';
import { Errands, isAboard } from './errands.js';
import { clearLine, eyeOf, findTarget, gazeOf, haul, heldBy, inLift } from './interact.js';
import { seededRandom } from './math.js';
import { Monster, OUT, hear, holds, loose, noiseOf, stepMonster } from './monsters.js';
import { say } from './talk.js';
import { WalkGrid, bodyOf } from './walk.js';
import { Places } from './places.js';
import { fits } from './player-move.js';
import { riverAt } from './rides.js';
import { Range } from './range.js';
import { Sim } from './sim.js';
import { Arsenal, surfaceAt, trigger } from './weapons.js';

// Same stage, same level, on every computer.
export function levelFor(stage) {
  if (stage.kind === 'hq') return HQ;
  if (stage.kind === 'van') return VAN;
  if (stage.kind === 'yard') return { lockers: [], ...TEST_YARD };
  return generateLevel(stage.seed, stage.site);
}

const whole = (v, most) => (Number.isInteger(v) && v >= 0 && v < most ? v : 0);
export const cleanOutfit = (o) => ({ color: whole(o?.color, SUITS.length), hat: whole(o?.hat, HATS.length) });
const DANGER = [1, 1.25, 1.5];
const QUOTA = [900, 1350, 1900]; // dollars, give or take, by danger
export const PAPERS = 4, FILES = 3; // contracts on the board, and special files in the cabinet: view.contracts holds both, in that order
const cash = (n) => `$${n.toLocaleString('en-US')}`;

export class Job {
  // start: { kind: 'hq' | 'site' | 'yard' | 'van', site, seed, danger }. saved: what `save` gave last time.
  // quick: no waiting about in vans and elevators (tests). horror: how much of it, 1 is normal. force: a mood everybody stays in (tests).
  constructor(R, { seed = 1, start = { kind: 'hq' }, saved, quick = false, horror = 1, force = null } = {}) {
    this.R = R;
    this.seed = seed;
    this.quick = quick; this.horror = horror * HORROR.intensity; this.force = force;
    this.rng = seededRandom((seed ^ 0x6a0b) >>> 0);
    const n = (v, most) => (Number.isFinite(v) ? Math.max(0, Math.min(most, Math.floor(v))) : 0);
    this.view = {
      no: 0, stage: null, money: n(saved?.money, 1e7), day: Math.max(1, n(saved?.day, 9999)), up: {}, kits: n(saved?.kits, JOB.kitsMost), contracts: [], chosen: -1,
      crew: {}, items: [], traps: [], cart: null, hiding: [], site: null, ride: null, ancient: '', foam: [], laid: [], mines: n(saved?.mines, SHOP.mine.most), guns: ['pistol', ...Object.keys(GUNS).filter((g) => g !== 'pistol' && Array.isArray(saved?.guns) && saved.guns.includes(g))], note: { n: 0, text: '' }, last: null,
    };
    for (const id of Object.keys(SHOP)) if (!SHOP[id].kit) this.view.up[id] = Math.min(SHOP[id].most, n(saved?.up?.[id] ?? (id === 'beam' ? saved?.up?.pockets : 0), 9)); // the beam used to be deeper pockets
    this.load = this.cleanLoad(saved?.load); // what a newcomer carries
    this.arsenal = new Arsenal(this); this.errands = new Errands(this, saved); this.kitsMost = JOB.kitsMost;
    this.monsters = [];      // the ones that are really here. Who is out of the building: mood.out
    this.ghosts = [];        // seen, and never there (ghosts.js)
    this.bodies = new Map(); // things in the air: item id -> body
    this.changed = 1;        // goes up whenever the view changes
    this.onStage = () => {};
    this.offerContracts();
    this.open(start);
  }

  // Which of the crew's guns somebody takes along: known ones, no doubles, never none.
  cleanLoad(list) {
    const { guns } = this.view, ok = Array.isArray(list) ? [...new Set(list)].filter((g) => guns.includes(g)).slice(0, SLOTS) : [];
    return ok.length ? ok : guns.slice(0, SLOTS);
  }
  touch() { this.changed++; }
  say(text, at) { this.view.note = { n: this.view.note.n + 1, text, ...(at && { at }) }; this.touch(); } // at: [x, z, m]: only who is that near reads it
  time(s) { return this.quick ? Math.min(s, RIDE.quick) : s; }

  // ---- Places ----

  offerContracts() {
    // Four papers on the board, then three special files (places inspired by somebody else's) in
    // the cabinet beside it: every such place at least once, as long as there are three or fewer.
    const pool = SITE_IDS.filter((s) => !SITES[s].special), rare = SITE_IDS.filter((s) => SITES[s].special), files = [], dice = (list) => list.splice(Math.floor(this.rng() * list.length), 1)[0];
    while (files.length < FILES) { const all = [...rare]; while (all.length && files.length < FILES) files.push(dice(all)); }
    const levels = [1, 2, 3], dangers = files.map(() => dice(levels));
    this.view.contracts = [1, 1, 2, 3, ...dangers].map((danger, i) => {
      const site = i < PAPERS ? dice(pool) : files[i - PAPERS];
      const quota = Math.round((QUOTA[danger - 1] * (0.85 + this.rng() * 0.3)) / 10) * 10;
      return { site, quota, seed: 1 + Math.floor(this.rng() * 99999), danger };
    });
    this.view.chosen = -1; this.errands.newDay();
  }

  open(stage) {
    const { view } = this, old = this.sim;
    view.no++;
    view.stage = { kind: stage.kind, site: stage.site, seed: stage.seed, danger: stage.danger || 1, quota: stage.quota };
    view.items = []; view.traps = []; view.alarm = null; view.ancient = ''; view.hiding = []; view.site = null; view.cart = null;
    view.ride = stage.kind === 'van' ? { left: this.time(stage.home ? RIDE.home : RIDE.van), home: !!stage.home, ready: [] } : null;
    this.next = stage.next; this.wanted = stage.relic; this.arsenal.flying = []; this.arsenal.blows = [];
    view.laid = []; this.roll = null; this.monsters = []; this.ghosts = []; this.kinds = []; this.grids = {}; this.cans = new Map(); this.steps = new Map(); this.flung = new Set(); this.spots = []; this.arsenal.told = false; this.grid = null; this.mood = null; this.warned = false; this.bodies.clear();
    this.sim = new Sim(this.R, levelFor(view.stage)); this.places = new Places(this);
    this.arsenal.foam.clear(); delete view.range; this.range = this.sim.level.range ? new Range(this, this.sim.level.range) : null;
    if (old) for (const [id, was] of old.players) this.seat(id, was);
    if (stage.kind === 'site') this.stock(view.stage);
    old?.dispose();
    this.touch();
    this.onStage();
  }

  // Puts a player at the start of this stage, side by side with the others.
  seat(id, was) {
    const { level } = this.sim, [x, y, z] = level.spawn, k = this.sim.players.size % 4, [u, v] = level.seats?.[k] || [[0, 1, -1, 2][k], 0];
    const p = this.sim.addPlayer(id, [x + u, y, z + v]);
    if (was) { p.lastSeq = was.lastSeq; }
    p.health = this.healthMost(); p.battery = this.batteryMost();
    this.fill(id); // artifacts stay behind
    if (this.view.crew[id]) { this.view.crew[id].traps = JOB.traps + this.view.up.catalyst; this.view.crew[id].wound = 0; delete this.view.crew[id].code; }
    this.pace(id);
    return p;
  }

  // Empties somebody's five slots and puts their guns back in.
  fill(id) { const c = this.view.crew[id]; if (c) c.bag = Array.from({ length: SLOTS }, (_, i) => c.load[i] || null); }

  stock({ site, seed, danger, quota = QUOTA[danger - 1] }) {
    const { level } = this.sim, rng = this.rng = seededRandom((seed ^ 0x10e7) >>> 0), worth = DANGER[danger - 1], { lift } = level;
    this.grid = this.grids.usual = new WalkGrid(level);
    // Loot stands on tables and shelves, and lies under things. Never by the elevator.
    const spots = [...level.climbs.map((c) => c.pos), ...level.hides.map((h) => h.pos)].filter((p, i, all) => {
      const room = i < level.climbs.length ? level.climbs[i].room : level.hides[i - level.climbs.length].room;
      const base = (i < level.climbs.length && level.climbs[i].base) || 0;
      return room !== 0 && p[1] - base < 2.3 && all.findIndex((o) => Math.hypot(o[0] - p[0], o[2] - p[2]) < 1.2) === i && this.reachable(p, base);
    });
    const table = LOOT[site], take = () => spots.splice(Math.floor(rng() * spots.length), 1)[0];
    const add = (pos, kind, value) => this.view.items.push({ id: this.view.items.length + 1, kind, x: pos[0], y: pos[1], z: pos[2], by: 0, slot: -1, value });
    const price = ([, , , least, most], extra = 1) => Math.round(((least + rng() * (most - least)) * worth * extra) / 10) * 10;
    // What is hard to get to is worth more: up on the second floor, and through a hole.
    const above = spots.filter((p) => p[1] > 3), den = (p) => level.rooms.some((r) => r.den && p[0] > r.x && p[0] < r.x + r.w && p[2] > r.z && p[2] < r.z + r.d);
    for (let i = Math.min(above.length, 4); i > 0; i--) { const pos = above.splice(Math.floor(rng() * above.length), 1)[0], t = table[Math.floor(rng() * table.length)]; spots.splice(spots.indexOf(pos), 1); add(pos, t[0], price(t, 1.5)); }
    const kit = !SITES[site].wounds && rng() < JOB.kitChance && spots.length > 14 ? take() : null;
    for (let i = Math.min(spots.length, 21 + danger * 2); i > 0; i--) { const pos = take(), t = table[Math.floor(rng() * table.length)]; add(pos, t[0], price(t, den(pos) ? 1.5 : 1)); }
    // What the river carries.
    if (level.river) for (let i = 0; i < FERRY.floats; i++) { const at = riverAt(level.river, ((i + rng()) / FERRY.floats) * level.river.long), light = table.filter((t) => t[2] < 3), t = light[Math.floor(rng() * light.length)]; add([at.x, -0.3, at.z], t[0], price(t)); this.places.float(this.view.items.at(-1)); }
    // The prize for climbing the shaft.
    for (const r of level.routes) add(r.steps.at(-1), table[3][0], price(table[3], 1.6));
    // The arcade's vault: two prizes, each worth about twice what is usual. They are part of what the building holds, so everything else is worth a little less.
    if (level.eyes) { const { pos: [x, , z], face: [fx, fz] } = level.eyes.vault, rest = this.view.items.reduce((n, i) => n + i.value, 0); [['trophy', 'Grand prize cup', -0.3, 1.02], ['tokens', 'Box of gold tokens', 0.3, 0.12]].forEach(([kind, name, u, y]) => { add([x + fz * u - fx * 0.38, y, z - fx * u - fz * 0.38], kind, (rest * VAULT.share) / (1 - 2 * VAULT.share)); this.view.items.at(-1).name = name; }); }
    // Priced so the quota is more than half of what is there: it takes most of the building, and more than one trip.
    const total = this.view.items.reduce((n, i) => n + i.value, 0), fit = quota / (0.59 + danger * 0.045) / total; // the share it asks: 64 to 73 of every 100 dollars
    for (const i of this.view.items) i.value = Math.max(10, Math.round((i.value * fit) / 10) * 10);
    if (kit) add(kit, 'medkit', 0);
    this.hideRelic(spots, seed, danger); this.spots = spots.filter((p) => p[1] < 3); // free places, for things that move by themselves (scares.js)
    this.view.cart = { x: lift.cart[0], z: lift.cart[1], yaw: 0, by: 0 };
    this.view.site = { quota, strikes: 0, lift: null };
    this.lift('down', RIDE.down);
    // Everywhere they can walk to, nearest to the elevator first.
    const door = level.doors.find((d) => (d.a === 0 || d.b === 0) && d.b !== lift.room);
    const field = this.grid.field(this.grid.near(door.pos[0], door.pos[2] - 1.5));
    this.cells = [];
    for (let c = 0; c < field.length; c++) if (field[c] >= 0) this.cells.push(c);
    this.cells.sort((a, b) => field[a] - field[b]);
    // One in a building (David), except where two belong together: the Grub and the Tunnel Dweller. The place decides
    // who. Nobody is in yet: the director lets them in.
    this.kinds = livesIn(site, seed);
    for (const kind of this.kinds) this.gridOf({ is: MONSTERS[kind] }); // worked out now, not when it walks in
    this.mood = new Director(this, danger, this.kinds.map((kind, i) => new Monster(i + 1, kind, 0, 0, rng)));
    this.errands.stock(this.spots, worth * fit);
  }
  // Now and then something very old is in the building, a long way in. Its own dice, so that the
  // rest of the building doesn't change with it.
  hideRelic(spots, seed, danger) {
    const rng = seededRandom((Math.imul(seed + 1, 0x9e3779b1) ^ 0xa27c) >>> 0), lucky = rng() < RELIC_CHANCE[danger - 1], kind = RELICS[this.wanted] ? this.wanted : pickRelic(rng()), { lift } = this.sim.level;
    if ((!lucky && !RELICS[this.wanted]) || this.wanted === 'none') return;
    const free = spots.length ? spots : this.view.items.map((i) => [i.x, i.y, i.z]), far = [...free].sort((a, b) => Math.hypot(b[0] - lift.spawn[0], b[2] - lift.spawn[2]) - Math.hypot(a[0] - lift.spawn[0], a[2] - lift.spawn[2]));
    this.leave(kind, ...far[Math.floor(rng() * Math.ceil(far.length / 3))]);
    this.view.ancient = 'hidden';
  }
  // An artifact lies here now.
  leave(kind, x, y, z) {
    const item = { id: Math.max(0, ...this.view.items.map((i) => i.id)) + 1, kind, x, y, z, by: 0, slot: -1, value: 0 };
    this.view.items.push(item); this.touch(); return item;
  }
  // Out of somebody's hands. Returns false if they didn't have it.
  spend(id, kind) { const { bag } = this.view.crew[id], k = bag.indexOf(kind); if (k < 0) return false; bag[k] = null; this.touch(); return true; }
  dropRelics(id) {
    const p = this.sim.players.get(id), c = this.view.crew[id];
    if (p && c) for (const kind of c.bag.filter((k) => RELICS[k])) { this.spend(id, kind); this.leave(kind, p.pos.x, Math.max(0, p.pos.y), p.pos.z); }
    if (p) p.masked = 0;
  }
  // Can someone standing or crouching on the floor near here see it and grab it?
  reachable([x, y, z], base = 0) {
    const thing = { x, y: y + 0.15, z };
    for (const crouched of [false, true]) for (const r of [0.9, 1.3, 1.7]) for (let a = 0; a < 12; a++) {
      const pos = { x: x + Math.cos(a * Math.PI / 6) * r, y: base + 0.02, z: z + Math.sin(a * Math.PI / 6) * r }, eye = eyeOf({ pos, crouched });
      if (Math.hypot(eye.x - x, eye.y - thing.y, eye.z - z) > JOB.reach - 0.1) continue;
      if (fits(this.sim, pos.x, pos.y, pos.z, crouched ? PLAYER.crouchHalfHeight : PLAYER.halfHeight) && clearLine(this.sim, eye, thing, 0.3)) return true;
    }
    return false;
  }
  somewhere() { return this.grid.at(this.cells[Math.floor(this.rng() * this.cells.length)]); }
  // The floor as somebody this size can walk on it. this.grid is the usual one.
  gridOf(m) { const b = bodyOf(m.is); if (!this.grids[b]) { this.grids[b] = new WalkGrid(this.sim.level, b); this.arsenal.foam.onto(this.grids[b]); this.places.cams?.onto(this.grids[b]); } return this.grids[b]; }
  roomAt(x, z) { return this.sim.level.rooms?.find((r) => x > r.x && x < r.x + r.w && z > r.z && z < r.z + r.d); }
  // One of them has come in (or all are out again): the building sounds different.
  stir(here) { this.view.site.awake = here; this.touch(); }
  // Nobody lives here after all (tests, pictures).
  clear(keep = 0) { // keep 1: only the first one, and it is here now
    if (keep) { this.mood.calm = 0; this.monsters.length = 1; this.ghosts = []; this.mood.out = []; return; }
    this.monsters = []; this.ghosts = []; if (this.mood) { this.mood.out = []; this.mood.here = false; }
  }
  // Something made a sound that carries this many metres. All of them go through here. by: the player who made it, or 0.
  noise(x, y, z, metres, by = 0) { if (metres > 0) for (const m of this.monsters) if (!OUT.includes(m.state)) hear(m, this, x, z, metres * (Math.abs(y - m.y) > 2.6 && m.y > -5 ? 0.8 : 1), by); }
  // What people do by walking, running, landing, pushing and shooting.
  listen() {
    const { sim } = this;
    for (const [id, p] of sim.players) {
      const n = noiseOf(p), s = this.steps.get(id) || { wait: 0, n: 0 }; this.steps.set(id, s); s.wait -= TICK_DT;
      if (n && (s.wait <= 0 || n > s.n * 1.3)) { this.noise(p.pos.x, p.pos.y, p.pos.z, n, id); s.wait = NOISE.gap; s.n = n; } else if (s.wait <= 0) s.n = 0;
    }
    sim.leaves.forEach((l, i) => { // a door thrown open. Walking through one makes none
      if (Math.abs(l.vel) < 5) { if (Math.abs(l.vel) < 1) this.flung.delete(i); return; } if (this.flung.has(i)) return; this.flung.add(i);
      const [id, p] = [...sim.players].find(([, o]) => Math.hypot(o.pos.x - l.hx, o.pos.z - l.hz) < l.len + 0.9) || []; if (p) this.noise(l.hx, 1, l.hz, NOISE.door, id);
    });
  }

  // The elevator: down (arriving) -> open -> leaving (doors about to shut) -> up.
  lift(phase, seconds = 0) {
    this.view.site.lift = { phase, left: this.time(seconds), of: this.time(seconds) };
    this.sim.gate.shut = phase === 'down' || phase === 'up';
    this.touch();
  }

  // ---- Players ----

  healthMost() { return JOB.health + 25 * this.view.up.suit; }
  // What a first aid kit can bring somebody back to: the Matron's wounds stay open for the rest of the job.
  healTo(id) { return Math.max(1, this.healthMost() - (this.view.crew[id]?.wound || 0)); }
  batteryMost() { return JOB.battery * (1 + 0.5 * this.view.up.battery); }
  pace(id) {
    const p = this.sim.players.get(id), held = heldBy(this.view, id), { up, items } = this.view;
    p.pace = (1 + 0.04 * up.boots) * (1 - (held ? JOB.loadSlow[GOODS[held.kind].weight] / (1 + BEAM.upgrade * 2 * up.beam) : p.carries ? MATE.slow : 0));
    p.laden = !!held;
    if (p.push) p.push.load = items.reduce((n, i) => n + (i.slot >= 0 ? GOODS[i.kind].weight : 0), 0);
  }
  paceAll() { for (const id of this.sim.players.keys()) this.pace(id); }
  addPlayer(id, outfit) { this.view.crew[id] = { outfit: cleanOutfit(outfit), traps: 0, load: this.cleanLoad(this.load), bag: [] }; this.touch(); return this.seat(id); }
  removePlayer(id) {
    const p = this.sim.players.get(id);
    if (!p) return;
    if (p.carriedBy) this.letGo(p.carriedBy);
    this.letGo(id);
    this.unhide(p);
    this.dropRelics(id);
    this.sim.removePlayer(id);
    delete this.view.crew[id];
    this.touch();
  }

  // One player, one input: moving, then hands.
  play(id, input) {
    const { sim, view } = this, p = sim.players.get(id);
    const under = p.dig;
    const hops = p.hops; sim.stepOne(id, input);
    if (p.hops !== hops) { this.arsenal.tell('wallkick', 'wall', p.pos.x, p.pos.y + 0.6, p.pos.z, id); this.arsenal.loud(p.pos.x, p.pos.y, p.pos.z, 8, id); }
    const { bag } = view.crew[id], shot = trigger(p, input, bag, this.batteryMost(), JOB.zapFill, view.stage.kind !== 'van');
    if (shot) { this.arsenal.fire(id, p, shot); if (ARMS[shot].loud > 8) this.mood?.wake(); } // heard as well: p.noise, see listen()
    if (under && !p.dig && !under.vent) this.surface(id, p);
    if (p.push && view.cart) { view.cart.x = p.push.x; view.cart.z = p.push.z; view.cart.yaw = p.push.yaw; }
    if (p.shove && view.cart) { this.roll = { ...p.shove, by: id, hit: new Set(), told: 0 }; Object.assign(view.cart, { by: 0, roll: 1 }); this.arsenal.tell('gear', 'shove', p.shove.x, 0.5, p.shove.z); this.touch(); }
    const held = heldBy(view, id);
    if (held && !stepHeld(sim, p, this.bodies.get(held.id), GOODS[held.kind].weight, view.up.beam)) this.letGo(id);
    if (p.carries) {
      const f = sim.players.get(p.carries);
      if (stepHeld(sim, p, p.tow, MATE.weight, view.up.beam, MATE.middle + 0.04)) f.pos = { x: p.tow.x, y: p.tow.y - MATE.middle, z: p.tow.z }; else this.letGo(id);
    }
    if (p.carriedBy && input.jump) this.letGo(p.carriedBy);
    if (p.out > 0) return;
    if (input.heal && view.kits > 0 && p.health < this.healTo(id) && view.stage.kind === 'site') { view.kits--; p.health = Math.min(this.healTo(id), p.health + JOB.kitHeals); this.touch(); }
    if (p.toss && (held || p.carries)) this.letGo(id, p.toss); else if (p.toss && p.hide < 0 && !p.push && !p.dig && !p.carriedBy) { if (RELICS[bag[input.slot]]) this.throwRelic(id, p, bag[input.slot]); else if (p.snow > 0) { this.places.throwBall(id, p); p.toss = 0; } }
    if (p.dig) { if (input.use && p.dig.warn) this.places.use(id, p, 'backout'); return; }
    if (input.set) this.set(id, p);
    if (input.lay) this.arsenal.mines.lay(id, p);
    if (input.blow) this.arsenal.mines.blow(id, p);
    if (input.use) this.use(id, p);
  }

  // Things only headquarters does, asked for by the station screens. Never trust what comes in.
  order(id, o) {
    const { view, sim } = this;
    if (o?.do === 'drill') return this.dig(id, o);
    if (o?.do === 'desk') return this.places.cams?.order(id, o); // at the arcade's cameras
    if (view.stage.kind !== 'hq' || !view.crew[id] || !o || typeof o !== 'object') return;
    if (o.do === 'errand') return this.errands.order(o);
    if (o.do === 'contract' && Number.isInteger(o.n) && view.contracts[o.n]) { view.chosen = view.chosen === o.n ? -1 : o.n; this.touch(); } else if (o.do === 'dress') { view.crew[id].outfit = cleanOutfit(o.outfit); this.touch(); } else if (o.do === 'buy' && Object.hasOwn(GUNS, o.what)) {
      const { price } = GUNS[o.what];
      if (view.guns.includes(o.what) || view.money < price) return;
      view.money -= price; view.guns.push(o.what);
      for (const k of Object.keys(view.crew)) { const { load } = view.crew[k]; if (load.length < SLOTS) load.push(o.what); this.fill(k); } // one each
      this.load = [...view.crew[id].load];
      this.touch();
    } else if (o.do === 'pack' && view.guns.includes(o.what)) { // take it along, or leave it here
      const c = view.crew[id], has = c.load.includes(o.what);
      if (has ? c.load.length < 2 : c.load.length >= SLOTS) return;
      c.load = has ? c.load.filter((g) => g !== o.what) : [...c.load, o.what]; this.load = [...c.load]; this.fill(id);
      this.touch();
    } else if (o.do === 'buy' && Object.hasOwn(SHOP, o.what)) {
      const g = SHOP[o.what], owned = ownedOf(view, o.what), price = priceOf(o.what, owned);
      if (owned >= g.most || view.money < price) return;
      view.money -= price;
      if (g.kit) view[g.kit]++; else view.up[o.what]++;
      this.paceAll();
      for (const p of sim.players.values()) { p.health = this.healthMost(); p.battery = this.batteryMost(); }
      this.touch();
    }
  }

  use(id, p) {
    const { view, sim } = this, t = findTarget(sim, view, this.monsters, id, this.mates(id));
    if (!t || !t.able) return;
    const [what, arg] = t.id.split(':');
    if (['open', 'wriggle', 'hop', 'getup'].includes(what) || this.places.use(id, p, what, arg, t)) return; // screens do that; Space does that
    if (what === 'trap') return this.trap(id, p, Number(arg));
    if (what === 'secret') return this.errands.open(arg === 'in');
    if (what === 'unlay') { view.laid = view.laid.filter((o) => o.id !== Number(arg)); view.mines++; return this.touch(); }
    if (what === 'sit') { this.letGo(id); p.ride = { kind: 'seat', at: Number(arg), free: false }; p.emote = 0; return this.touch(); }
    if (what === 'lift') { view.traps = view.traps.filter((o) => o.id !== Number(arg)); view.crew[id].traps++; return this.touch(); }
    if (what === 'ready') { view.ride.ready.push(id); return this.touch(); }
    if (what === 'unhide') {
      // Bursting out while something is reaching for you knocks it over backwards.
      for (const m of this.monsters) if (m.state === 'reach' && m.locker === p.hide) { m.be('reel'); m.target = id; m.reelFor = 0; }
      this.unhide(p);
    } else if (what === 'hide') {
      this.letGo(id);
      const l = sim.level.lockers[arg];
      p.hide = Number(arg); p.hidAt = sim.tick; p.crouched = false;
      p.pos = { x: l.pos[0], y: 0, z: l.pos[2] };
      p.vel.x = p.vel.y = p.vel.z = 0;
      view.hiding.push(p.hide); this.noise(p.pos.x, 0, p.pos.z, NOISE.locker, id);
    } else if (what === 'item') {
      const i = view.items.find((o) => o.id === Number(arg)), at = i.slot >= 0 ? slotAt(view.cart, i.slot) : [i.x, i.y, i.z];
      this.noise(p.pos.x, p.pos.y, p.pos.z, NOISE.take[GOODS[i.kind] ? GOODS[i.kind].weight - 1 : 0], id);
      if (i.kind === 'medkit') {
        if (view.kits >= JOB.kitsMost) return this.say('The bag is full of first aid kits.');
        view.items.splice(view.items.indexOf(i), 1); view.kits++;
        return this.say('First aid kit. Press H to use it.');
      }
      if (RELICS[i.kind]) { // into the first empty slot, or in place of what is in your hands
        const { bag } = view.crew[id], k = bag.includes(null) ? bag.indexOf(null) : Math.max(0, bag.indexOf(p.arm)), was = bag[k];
        if (RELICS[was]) this.leave(was, i.x, i.y, i.z);
        bag[k] = i.kind; view.items.splice(view.items.indexOf(i), 1); this.bodies.delete(i.id); view.crew[id].got = { slot: k, n: (view.crew[id].got?.n || 0) + 1 };
        if (view.ancient === 'hidden') view.ancient = 'found';
        return this.touch(); // its name and what it does come up with it in your hand
      }
      Object.assign(i, { by: id, slot: -1 }); p.wind = 0;
      this.bodies.set(i.id, newBody(...at, GOODS[i.kind].weight));
      this.paceAll();
    } else if (what === 'mate') {
      const [mid, f] = [...sim.players].find(([k]) => String(k) === arg);
      this.letGo(mid);
      p.carries = mid; f.carriedBy = id; p.wind = 0;
      p.tow = { x: f.pos.x, y: f.pos.y + MATE.middle, z: f.pos.z, vx: 0, vy: 0, vz: 0, loose: false, still: 0 };
      this.pace(id);
    } else if (what === 'load') { this.stow(heldBy(view, id)); this.noise(p.pos.x, p.pos.y, p.pos.z, NOISE.stow, id); }
    else if (what === 'letgo' || what === 'leavecart') this.letGo(id);
    else if (what === 'cart') {
      const push = grabCart(p, view.cart, (x, z) => fits(sim, x, 0.02, z, PLAYER.halfHeight));
      if (!push) return this.say('No room to stand behind it.');
      p.push = push; view.cart.by = id; this.stopCart();
      this.pace(id);
    } else if (what === 'leave') { this.lift('leaving', RIDE.leaving); this.loud = 0; this.say('Going up. Get in!'); } else if (what === 'go') this.open({ kind: 'van', next: { kind: 'site', ...view.contracts[view.chosen] } });
    this.touch();
  }

  // The others, as somebody who might pick one up sees them.
  mates(id) {
    return [...this.sim.players].filter(([k]) => k !== id).map(([k, p]) => ({ id: k, ...p.pos, free: p.hide < 0 && !p.dig && !p.ride && !(p.out > 0) && !p.push && !p.carries && !p.carriedBy && p.mode !== 'climb' }));
  }

  // ---- Traps: view.traps, [{ id, x, y, z, yaw, by, state, who }] ----
  //   set     lies open on the floor, waiting. E picks it up again.
  //   sprung  a monster still on its feet walked in: it is stuck, at full strength, for a while.
  //           Stun it before it tears loose and this same trap closes on it
  //   catch   closing on a stunned monster (who): it folds up into a catalyst with the thing inside

  addTrap(t) { this.traps = (this.traps || 0) + 1; this.view.traps.push({ id: this.traps, y: 0, yaw: 0, who: 0, ...t }); this.touch(); }
  // Q with an artifact in your hands and nothing in the beam. The bone hurts what it hits.
  throwRelic(id, p, kind) {
    const eye = eyeOf(p), g = gazeOf(p), v = throwSpeed(p, p.toss, THROW.loot, 1);
    this.spend(id, kind); p.toss = 0; p.masked = 0;
    const item = this.leave(kind, eye.x + g.x * 0.3, eye.y - 0.25, eye.z + g.z * 0.3), b = newBody(item.x, item.y, item.z, 1), much = kind === 'bone' ? 1.35 : 0.8;
    Object.assign(b, { vx: v.x * much, vy: v.y * much, vz: v.z * much, loose: true, hits: kind === 'bone' ? id : 0 });
    this.bodies.set(item.id, b);
  }
  // The drill: down here, up there. Asked for from its map.
  dig(id, { x, z }) {
    const { view, sim } = this, p = sim.players.get(id);
    if (view.stage.kind !== 'site' || !p || p.arm !== 'borer' || p.rest > 0 || p.dig || p.hide >= 0 || p.out > 0 || p.carriedBy || !p.grounded || p.pos.y > 0.4 || p.ride) return;
    const at = surfaceAt(sim, x, z);
    if (!at) return this.say('No floor to come up through there.');
    this.letGo(id);
    const far = Math.hypot(at[0] - p.pos.x, at[1] - p.pos.z);
    p.dig = { x: p.pos.x, z: p.pos.z, tx: at[0], tz: at[1], time: 0, long: Math.max(RELICS.borer.least, far / RELICS.borer.speed) };
    p.rest = RELICS.borer.rests + p.dig.long;
    this.arsenal.tell('dig', id, p.pos.x, 0, p.pos.z);
  }
  surface(id, p) { // anything standing there goes over backwards
    this.arsenal.tell('rise', id, p.pos.x, 0, p.pos.z); this.noise(p.pos.x, 0, p.pos.z, 16, id);
    for (const m of this.monsters) if (!OUT.includes(m.state) && Math.hypot(m.x - p.pos.x, m.z - p.pos.z) < 2) { m.be('reel'); m.target = id; m.reelFor = 0; }
  }

  // T: one of yours goes down on whatever is in front of you.
  set(id, p) {
    const { view } = this, me = view.crew[id];
    if (view.stage.kind !== 'site' || p.hide >= 0 || p.carriedBy || p.mode === 'climb') return;
    const down = this.monsters.find((m) => ['dazed', 'fake'].includes(m.state) && Math.hypot(m.x - p.pos.x, m.z - p.pos.z) < JOB.trapReach);
    if (!me.traps) return this.say('No traps left. Pick one up.');
    if (down) return this.trap(id, p, down.id);
    const at = this.spotAhead(p); if (!at) return this.say('No room for a trap here.');
    me.traps--; this.noise(at.x, at.y, at.z, NOISE.trap, id); this.addTrap({ ...at, yaw: p.yaw, by: id, state: 'set' });
  }
  // Free floor in front of you, for a trap or a mine: { x, y, z } or null.
  spotAhead(p) {
    const { view, sim } = this, { R } = sim, eye = eyeOf(p), dx = -Math.sin(p.yaw), dz = -Math.cos(p.yaw);
    for (let far = JOB.trapReachSet; far > 0.2; far -= 0.2) { // nearer, if something is in the way
      const x = p.pos.x + dx * far, z = p.pos.z + dz * far, hit = sim.world.castRay(new R.Ray({ x, y: eye.y, z }, { x: 0, y: -1, z: 0 }), 4, true, R.QueryFilterFlags.ONLY_FIXED);
      if (!hit || !hit.timeOfImpact) continue;
      const y = eye.y - hit.timeOfImpact;
      if (y > p.pos.y + 0.6 || !clearLine(sim, eye, { x, y: y + 0.12, z }) || [...view.traps, ...view.laid].some((t) => Math.hypot(t.x - x, t.z - z) < 0.5)) continue;
      return { x, y, z };
    }
    return null;
  }
  // Is there loot lying by it?
  baited(t) { return this.view.items.some((i) => !i.by && i.slot < 0 && i.value > 0 && Math.hypot(i.x - t.x, i.z - t.z) < HUNT.baitNear); }
  // E at a stunned monster: one of your traps lands beside it and starts to pull.
  trap(id, p, which) {
    const { view } = this, m = this.monsters.find((o) => o.id === which);
    view.crew[id].traps--;
    const cell = this.grid.near(m.x, m.z), [x, z] = cell < 0 ? [p.pos.x, p.pos.z] : this.grid.at(cell);
    this.shut({ x, z, by: id }, m);
  }
  // A trap closes on one that is lying there. Beaten, or only just down: it is caught. One that has been playing dead for a
  // while wakes up in it, weak: stun it once more before it tears loose.
  shut(t, m) {
    if (m.state !== 'fake' || m.time < FAKE.sure) { if (t.id) Object.assign(t, { state: 'catch', who: m.id }); else this.addTrap({ ...t, state: 'catch', who: m.id }); return this.seize(m); }
    m.strength = m.most * FAKE.weak; if (!t.id) { this.addTrap(t); t = this.view.traps.at(-1); } this.snap(t, m); this.say(`${m.is.name} was only playing dead! It is in the trap, and weak. Shoot it!`);
  }
  // On its feet: stuck, and everybody hears about it.
  snap(t, m) {
    const { view } = this; Object.assign(t, { state: 'sprung', who: m.id, holds: holds(m, this) }); m.be('snared'); m.x = t.x; m.z = t.z; m.speed = 0; m.swipe = 0.8; m.target = null; m.sees = false; m.frozen = false;
    view.alarm = { n: (view.alarm?.n || 0) + 1, x: t.x, y: t.y, z: t.z, who: m.id }; this.noise(t.x, t.y, t.z, NOISE.snap); this.touch();
  }
  // It is in the trap. A nail that held it falls out.
  seize(m) { m.be('trapped'); if (m.pin) { m.pin = 0; this.leave('nail', m.x + 0.6, 0.02, m.z); } }
  // Stunned while stuck: now the trap it stands in can do its work.
  contain(m) { const t = this.view.traps.find((o) => o.who === m.id && o.state === 'sprung'); if (t) { t.state = 'catch'; this.seize(m); this.touch(); } }
  // Does a set trap have something in it?
  stepTraps() {
    const { view } = this;
    for (const t of view.traps) {
      if (t.state === 'sprung' && !this.monsters.some((m) => m.id === t.who && m.state === 'snared')) { view.traps = view.traps.filter((o) => o !== t); this.touch(); continue; }
      if (t.state === 'sprung') { const m = this.monsters.find((o) => o.id === t.who), left = Math.max(0, Math.ceil(t.holds - m.time)); if (left !== t.left) { t.left = left; this.touch(); } } // for the countdown on the screen
      if (t.state !== 'set') continue;
      const m = this.monsters.find((o) => !o.ghost && !['trapped', 'snared', 'aired', 'tune', 'emerge', 'gone'].includes(o.state) && Math.abs(o.y - t.y) < 1 && Math.hypot(o.x - t.x, o.z - t.z) < JOB.trapBite + (o.is.heavy || o.is.shy ? 0.2 : 0));
      if (!m) continue;
      if (['dazed', 'fake'].includes(m.state)) this.shut(t, m); else { this.snap(t, m); this.say(`${m.is.name} is stuck in a trap! Stun it before it tears loose. You have ${t.holds} seconds.`); }
      this.touch();
    }
  }
  // The lid slams: now it is something to carry.
  trapped(m) {
    const { view } = this, { x, y, z } = view.traps.find((t) => t.who === m.id && t.state === 'catch');
    view.traps = view.traps.filter((t) => t.who !== m.id);
    this.monsters = this.monsters.filter((o) => o !== m);
    const i = { id: Math.max(0, ...view.items.map((i) => i.id)) + 1, kind: 'caught', who: m.kind, name: `${m.is.name}, trapped`, x, y, z, by: 0, slot: -1, value: Math.round((m.is.value * DANGER[view.stage.danger - 1]) / 10) * 10, left: CAN.holds };
    view.items.push(i); this.cans.set(i.id, { m, left: CAN.holds });
    view.site.caught = (view.site.caught || 0) + 1;
    this.say(`Got ${m.is.name}. The can only holds for ${CAN.holds} seconds. Get it into the elevator: there it is safe.`);
  }
  // Cans that are not in the elevator give way. What everybody can see of it: item.left, the seconds it still holds
  // (told every five, and every one of the last ten). No left: it is safe.
  stepCans() {
    const { view, sim } = this, { lift } = sim.level;
    for (const [id, c] of this.cans) {
      const i = view.items.find((o) => o.id === id); if (!i) { this.cans.delete(id); continue; }
      const at = i.slot >= 0 ? [view.cart.x, 0.8, view.cart.z] : [i.x, i.y, i.z]; if (inLift(lift, at[0], at[2])) { if (i.left !== undefined) { delete i.left; this.touch(); } continue; }
      const was = c.left; c.left -= TICK_DT; const told = c.left > 10 ? Math.ceil(c.left / 5) * 5 : Math.max(1, Math.ceil(c.left)); if (told !== i.left) { i.left = told; this.touch(); }
      if (was > CAN.show[2] && c.left <= CAN.show[2]) this.say(`The can is giving way! ${CAN.show[2]} seconds.`);
      if (CAN.show.some((s) => was > s && c.left <= s)) this.noise(at[0], at[1], at[2], NOISE.trap);
      if (c.left > 0) continue;
      if (i.by) this.letGo(i.by); this.cans.delete(id); this.bodies.delete(id); view.items.splice(view.items.indexOf(i), 1); view.site.caught--; this.paceAll();
      const { m } = c, grid = this.gridOf(m), cell = grid.near(at[0], at[2], 16), [x, z] = cell < 0 ? this.somewhere() : grid.at(cell);
      Object.assign(m, { x, z, y: 0, strength: m.most * FAKE.back, set: undefined, field: null }); m.aware.clear(); if (m.is.airs) m.set = 0; this.monsters.push(m); this.mood.here = true; this.mood.left = Math.max(this.mood.left < 1e6 ? this.mood.left : 0, 60); this.mood.parting = false; this.stir(true);
      this.arsenal.tell('gear', 'burst', at[0], at[1], at[2]); loose(m, this, 'loose'); this.say(`The can burst. ${m.is.name} is loose again!`);
    }
  }

  // Into the first free place in the cart.
  stow(item) {
    const taken = new Set(this.view.items.map((i) => i.slot));
    let k = 0; while (taken.has(k)) k++;
    Object.assign(item, { by: 0, slot: k });
    this.bodies.delete(item.id);
    this.paceAll();
    this.touch();
  }

  // ---- The cart, shoved off and rolling by itself (cart.js) ----
  stopCart() { this.roll = null; this.view.cart.roll = 0; this.touch(); }
  stepCart() {
    const { roll: c, sim, view, arsenal } = this, still = rollCart(sim, c), v = Math.hypot(c.vx, c.vz);
    Object.assign(view.cart, { x: c.x, z: c.z, yaw: c.yaw });
    if (still) return this.stopCart();
    if (c.bump > 1.6) {
      arsenal.tell('gear', c.bump > 4.2 ? 'crash' : 'bonk', c.x, 0.5, c.z);
      this.noise(c.x, 0.5, c.z, CART.loud + c.bump * 1.8, c.by);
      if (c.bump > CART.spills) this.spill(c, c.bump > CART.spills * 1.45 ? 2 : 1);
    } else if ((c.told -= TICK_DT) < 0 && v > 1) { c.told = 0.8; this.noise(c.x, 0.5, c.z, CART.loud, c.by); }
    if (v < CART.hits) return;
    const sin = Math.sin(c.yaw), cos = Math.cos(c.yaw);
    for (const m of this.monsters) { // over it goes, for a moment. No harm done
      const x = m.x - c.x, z = m.z - c.z; if (c.hit.has(m.id) || m.ghost || m.y > 0.9 || m.y < -1 || Math.abs(x * cos - z * sin) > CART.width / 2 + 0.38 || Math.abs(x * sin + z * cos) > CART.length / 2 + 0.38) continue;
      if ([...OUT, 'aired', 'tune', 'emerge', 'gone', 'reel'].includes(m.state)) continue;
      c.hit.add(m.id); const k = Math.min(1, v / 7);
      arsenal.hurt(m, 0, c.by, c.vx * 0.55, c.vz * 0.55); m.be('reel'); m.target = c.by; m.reelFor = 0.5 + (CART.daze - 0.5) * k;
      c.vx *= m.is.heavy ? 0.12 : 0.35; c.vz *= m.is.heavy ? 0.12 : 0.35; arsenal.tell('gear', 'ram', c.x, 0.6, c.z);
    }
  }
  // A hard knock: what lies on top hops out, and lies about nearby.
  spill(c, n) {
    for (const i of this.view.items.filter((o) => o.slot >= 0).sort((a, b) => b.slot - a.slot).slice(0, n)) {
      const [x, y, z] = slotAt(c, i.slot), b = newBody(x, y + 0.3, z, GOODS[i.kind].weight);
      Object.assign(i, { x, y: y + 0.3, z, slot: -1, by: 0 }); Object.assign(b, { vx: c.vx * 1.4 + (this.rng() - 0.5) * 1.6, vy: 3.4, vz: c.vz * 1.4 + (this.rng() - 0.5) * 1.6, loose: true });
      this.bodies.set(i.id, b);
    }
    this.touch();
  }

  // Lets go of whatever you hold: the thing in the beam flies on, or the cart stays put.
  // toss: seconds Q was held, if it is being thrown.
  letGo(id, toss = 0) {
    const { sim, view } = this, p = sim.players.get(id), item = heldBy(view, id);
    if (p.push) { Object.assign(view.cart, { x: p.push.x, z: p.push.z, yaw: p.push.yaw, by: 0 }); p.push = null; this.touch(); }
    if (p.carries) {
      const f = sim.players.get(p.carries), b = p.tow, v = toss ? throwSpeed(p, toss, THROW.friend, 1) : { x: b.vx * 0.5, y: 0, z: b.vz * 0.5 };
      p.carries = 0; p.tow = null; p.toss = 0;
      f.carriedBy = 0; f.vel = v; f.grounded = false; f.sinceGrounded = 99;
      // A body needs more room than the beam does: tucked in, or back where you stand.
      f.pos.y = Math.max(f.pos.y, p.pos.y - 0.3);
      if (!fits(sim, f.pos.x, f.pos.y, f.pos.z, PLAYER.halfHeight)) {
        if (fits(sim, f.pos.x, f.pos.y, f.pos.z, PLAYER.crouchHalfHeight)) f.crouched = true; else { f.pos = { ...p.pos }; f.crouched = p.crouched; }
      }
      this.pace(id); this.touch();
      return true;
    }
    if (!item) return false;
    const b = this.bodies.get(item.id), r = sizeOf(GOODS[item.kind].weight);
    Object.assign(item, { by: 0, x: b.x, y: b.y - r, z: b.z });
    b.loose = true; b.still = 0; b.from = id;
    if (toss) { const v = throwSpeed(p, toss, THROW.loot, GOODS[item.kind].weight); b.vx = v.x; b.vy = v.y; b.vz = v.z; p.toss = 0; }
    this.pace(id);
    this.touch();
    return true;
  }

  // Where things in the air are, for the network: [id, x, y, z].
  moving() { const r = (v) => Math.round(v * 1000) / 1000; return this.view.items.filter((i) => this.bodies.has(i.id)).map((i) => [i.id, r(i.x), r(i.y), r(i.z)]); }

  // Things in the air. What lands in the cart stays in it.
  fall() {
    const { sim, view } = this, { R } = sim;
    for (const [id, b] of this.bodies) {
      const item = view.items.find((i) => i.id === id);
      if (!item) { this.bodies.delete(id); continue; }
      if (b.kept) { b.kept = false; continue; } // in the boat (places.js)
      if (b.drift) { this.places.drift(item, b); continue; }
      const weight = GOODS[item.kind].weight, r = sizeOf(weight);
      if (b.loose && this.places.sunk(item, b)) continue;
      if (b.loose) {
        const m = b.hits && Math.hypot(b.vx, b.vy, b.vz) > 4 && this.monsters.find((o) => o.state !== 'trapped' && !o.ghost && Math.hypot(o.x - b.x, o.z - b.z) < 0.75 && b.y > o.y - 0.1 && b.y < o.y + o.is.tall + 0.15);
        if (m) {
          const v = Math.hypot(b.vx, b.vz) || 1;
          this.arsenal.hurt(m, RELICS.bone.thrown, b.hits, (b.vx / v) * 4, (b.vz / v) * 4); this.arsenal.tell('thump', 'bone', b.x, b.y, b.z);
          if (!OUT.includes(m.state)) { m.be('reel'); m.target = b.hits; m.reelFor = 1.3; }
          b.vx *= -0.3; b.vz *= -0.3; b.vy = 2.5; b.hits = 0;
        }
        const fast = Math.hypot(b.vx, b.vy, b.vz), still = stepLoose(sim, b, weight), knock = fast - Math.hypot(b.vx, b.vy, b.vz); b.hush = (b.hush || 0) - TICK_DT;
        if (knock > 1.4 && b.hush <= 0) { b.hush = 0.4; this.noise(b.x, b.y, b.z, Math.min(NOISE.most, NOISE.lands[0] + fast * NOISE.lands[1]) * (0.8 + weight * 0.1), b.from || 0); } // it hits something
        if (view.cart && b.vy <= 0 && b.y - r < 0.95 && b.y > 0.4 && overCart(view.cart, b.x, b.z) && view.items.filter((i) => i.slot >= 0).length < CART.slots) { this.stow(item); continue; }
        if (still) {
          if (b.y < -1) { [b.x, , b.z] = sim.level.spawn; b.y = r; } // should never happen: back to the elevator
          const hit = sim.world.castRay(new R.Ray({ x: b.x, y: b.y, z: b.z }, { x: 0, y: -1, z: 0 }), 4, true, R.QueryFilterFlags.ONLY_FIXED);
          b.y = (hit ? b.y - hit.timeOfImpact : b.y - r) + r;
          this.bodies.delete(id);
          this.touch();
        }
      }
      item.x = b.x; item.y = b.y - r; item.z = b.z;
    }
  }

  unhide(p) {
    if (p.hide < 0) return;
    const l = this.sim.level.lockers[p.hide];
    this.view.hiding = this.view.hiding.filter((k) => k !== p.hide);
    p.hide = -1;
    p.pos = { x: l.front[0], y: 0.01, z: l.front[2] };
    // A locker right beside a doorway: step sideways, clear of the frame.
    const side = [0, 0.25, -0.25, 0.45, -0.45].find((s) => fits(this.sim, l.front[0] + l.face[1] * s, 0.02, l.front[2] + l.face[0] * s, PLAYER.halfHeight));
    if (side === undefined) p.crouched = true; else { p.pos.x += l.face[1] * side; p.pos.z += l.face[0] * side; }
    this.touch();
  }
  eject(id) { this.unhide(this.sim.players.get(id)); }

  hit(id, damage, m) {
    const p = this.sim.players.get(id), { site } = this.view.stage;
    if (!p || p.out > 0) return;
    if ((m.is.wounds || SITES[site]?.wounds) && this.view.crew[id]) {
      if (SITES[site]?.wounds && !this.warned) { this.warned = true; if (damage < p.health) this.say('Wounds stay open in here. Only an IV drip closes them.'); }
      this.view.crew[id].wound = (this.view.crew[id].wound || 0) + damage;
    }
    if (p.ride?.kind !== 'boat') p.ride = null; // knocked out of the boat would be into the fire
    p.health -= damage; p.hitBy = m.id; p.hitTick = this.sim.tick; p.emote = 0;
    const dx = p.pos.x - m.x, dz = p.pos.z - m.z, d = Math.hypot(dx, dz) || 1;
    if (p.carriedBy) this.letGo(p.carriedBy);
    this.letGo(id);
    p.vel.x = (dx / d) * 6; p.vel.z = (dz / d) * 6; p.vel.y = 3.5;
    p.mode = 'walk'; p.climb = null; p.grounded = false; p.sinceGrounded = 99;
    if (m.kind) say(m, this, 'hit');
    if (p.health > 0) return this.touch();
    this.floor(id, p, m.is.name);
  }
  // Hurt by the place itself: lava, the river, whatever sits in the vents. mark: a monster to blame.
  harm(id, damage, name, { mark } = {}) {
    const p = this.sim.players.get(id);
    if (!p || p.out > 0) return;
    if (mark && SITES[this.view.stage.site]?.wounds && this.view.crew[id]) this.view.crew[id].wound = (this.view.crew[id].wound || 0) + damage;
    p.health -= damage; p.hitTick = this.sim.tick; p.emote = 0; if (mark) p.hitBy = mark.id;
    if (p.health > 0) return this.touch();
    if (p.carriedBy) this.letGo(p.carriedBy);
    this.letGo(id); this.floor(id, p, name);
  }
  floor(id, p, name) {
    p.health = 0; p.out = JOB.outTime; p.crouched = false; p.ride = p.dig = null; this.dropRelics(id);
    const s = this.view.site;
    s.strikes++;
    this.view.money = Math.max(0, this.view.money - JOB.outFee);
    this.say(s.strikes >= JOB.strikes ? `${name} finished the crew off.` : `${name} got someone. Medical bill: ${cash(JOB.outFee)}.`);
  }

  // Into the van home, paid or not.
  finish(paid) {
    const { view } = this, s = view.site, pay = paid ? JOB.pay[(view.stage.danger || 1) - 1] : 0;
    let sum = 0, left = 0;
    if (paid) {
      this.errands.home((i) => isAboard(view, this.sim.level, i));
      // Things still in somebody's beam count if they are inside.
      sum = haul(view, this.sim.level).aboard + view.items.reduce((n, i) => n + (i.by && inLift(this.sim.level.lift, i.x, i.z) ? i.value : 0), 0);
      for (const p of this.sim.players.values()) if (!inLift(this.sim.level.lift, p.pos.x, p.pos.z)) left++;
    }
    // The company keeps the quota. Yours: the set pay, and whatever you brought above it.
    const extra = paid ? Math.max(0, sum - s.quota) : 0, bill = left * JOB.outFee, earned = Math.max(0, pay + extra - bill); view.money += earned;
    view.day++;
    view.last = { paid, goods: sum, pay, extra, earned, left, bill, quota: s.quota, site: view.stage.site, caught: s.caught || 0, day: view.day }; // (caught and day: for the emotes you earn)
    this.rng = seededRandom((this.seed + view.day * 7919) >>> 0);
    this.offerContracts();
    this.open({ kind: 'van', home: true, next: { kind: 'hq' } });
  }

  // Everything that isn't a player's own move. Call once per tick, after the inputs.
  step() {
    const { sim, view } = this, no = view.no;
    sim.stepDoors();
    if (view.ride) {
      view.ride.left -= TICK_DT;
      if (view.ride.left <= 0 || [...sim.players.keys()].every((id) => view.ride.ready.includes(id))) if (sim.players.size) this.open(this.next);
      return;
    }
    for (const [id, p] of sim.players) {
      if (p.out <= 0) continue;
      p.out -= TICK_DT;
      if (p.out > 0) continue;
      if (view.site?.strikes >= JOB.strikes) return this.finish(false);
      const [x, y, z] = sim.level.spawn;
      p.out = 0; if (view.crew[id]) view.crew[id].wound = 0; p.health = this.healthMost(); p.pos = { x, y, z }; p.yaw = 0; p.ride = p.dig = null;
      this.pace(id);
      this.touch();
    }
    if (this.roll) this.stepCart();
    if (this.bodies.size) this.fall();
    if (view.site) this.stepLift();
    if (view.no !== no) return;
    if (!this.mood) { this.range?.step(); return this.arsenal.step(); }
    if (view.site.lift.phase !== 'down') this.mood.step();
    this.arsenal.step();
    if (view.traps.length) this.stepTraps();
    this.places.step(); this.listen(); if (this.cans.size) this.stepCans();
    for (const m of [...this.monsters]) { const { x, z } = m; stepMonster(m, this); this.arsenal.foam.hold(m, x, z); if (m.volts) m.volts = Math.max(0, m.volts - TICK_DT); if (this.grid.hills.length && m.y > -5) m.y = this.grid.rise(m.x, m.z); if (m.state === 'trapped' && m.time > JOB.trapTime) this.trapped(m); }
  }

  stepLift() {
    const { lift, quota } = this.view.site;
    if (lift.phase === 'open') return;
    lift.left -= TICK_DT;
    if (lift.phase === 'leaving' && (this.loud -= TICK_DT) <= 0) { // the whole building hears it
      this.loud = 3;
      const door = this.sim.level.doors.find((d) => d.a === 0), [x, z] = [door.pos[0], door.pos[2] - 1.5];
      this.mood.wake(); this.noise(x, 1, z, 400);
    }
    if (lift.left > 0) return;
    if (lift.phase === 'down') { this.lift('open'); const door = this.view.site.secret && this.view.passes > 0, cams = this.places.cams ? ' Find a security room and sit down at the cameras. They show Barnaby, and the code of the prize vault.' : ''; if (this.view.ancient === 'hidden' ) this.say(`Ancient energy detected.${door ? ' And a door for your hall pass.' : ''}${cams}`); else if (door || cams) this.say(`${door ? 'There is a door in here that takes a hall pass.' : ''}${cams}`.trim()); }
    else if (lift.phase === 'up') this.finish(true);
    else if (haul(this.view, this.sim.level).aboard < quota) { this.lift('open'); this.say('The doors stay open: the quota is not aboard.'); } else this.lift('up', RIDE.up);
  }

  // What to keep for next time.
  get save() { const { money, up, day, kits, mines, guns } = this.view; return { money, up, day, kits, mines, guns, load: this.load, ...this.errands.save }; }
  dispose() { this.sim.dispose(); }
}

const STATES = ['roam', 'notice', 'hunt', 'gloat', 'flee', 'dazed', 'search', 'lurk', 'reach', 'stalk', 'reel', 'trapped', 'follow', 'creep', 'prowl', 'windup', 'charge', 'aired', 'tune', 'emerge', 'return', 'boo', 'scare', 'gone', 'taunt', 'snared', 'fake', 'wait']; // new ones at the end
const r2 = (v) => Math.round(v * 100) / 100;
export const packMonster = (m) => [m.id, MONSTER_IDS.indexOf(m.kind), r2(m.x), r2(m.y), r2(m.z), r2(m.yaw), STATES.indexOf(m.state), r2(m.strength / m.most), (m.zapped > 0 ? 1 : 0) | (m.pin > 0 ? 2 : 0) | (m.deaf > 0 ? 4 : 0) | (m.frozen ? 8 : 0) | (m.ghost ? 16 : 0) | (m.fury > 0 ? 32 : 0) | (m.volts > 0 ? 64 : 0) | (m.foamed > 0 ? 128 : 0), r2(m.speed)];
export const unpackMonster = ([id, kind, x, y, z, yaw, state, left, zapped, speed]) => ({ id, kind: MONSTER_IDS[kind], x, y, z, yaw, state: STATES[state], left, zapped: !!(zapped & 1), pin: !!(zapped & 2), deaf: !!(zapped & 4), frozen: !!(zapped & 8), ghost: !!(zapped & 16), fury: !!(zapped & 32), volts: !!(zapped & 64), foamed: !!(zapped & 128), speed });
