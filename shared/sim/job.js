// The whole job: headquarters, contracts, money, loot, carrying, monsters, going home.
// Owns the simulation of wherever the crew is now. Runs in your browser when you play alone
// and on the server for a crew. `view` is everything the screen needs to know.
//
// A trip: headquarters -> van -> building (the elevator goes down, opens, and later goes up
// again) -> van -> headquarters.
import { BEAM, CART, HUNT, JOB, MATE, PLAYER, RIDE, THROW, TICK_DT } from '../constants/game.js';
import { GOODS, HATS, LOOT, MONSTER_IDS, SHOP, SUITS, ownedOf, priceOf } from '../constants/goods.js';
import { generateLevel } from '../levels/generate.js';
import { HQ } from '../levels/hq.js';
import { SITES, SITE_IDS } from '../levels/sites.js';
import { TEST_YARD } from '../levels/test-yard.js';
import { VAN } from '../levels/van.js';
import { newBody, sizeOf, stepHeld, stepLoose, throwSpeed } from './carry.js';
import { grabCart, overCart, slotAt } from './cart.js';
import { Director } from './director.js';
import { clearLine, eyeOf, findTarget, gazeOf, haul, heldBy, inLift } from './interact.js';
import { seededRandom } from './math.js';
import { Monster, WalkGrid, stepMonster, stun, zap } from './monsters.js';
import { fits } from './player-move.js';
import { Sim } from './sim.js';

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
const QUOTA = [430, 580, 760]; // dollars, give or take, by danger
const cash = (n) => `$${n.toLocaleString('en-US')}`;

export class Job {
  // start: { kind: 'hq' | 'site' | 'yard' | 'van', site, seed, danger }. saved: what `save` gave last time.
  // quick: no waiting about in vans and elevators (tests).
  constructor(R, { seed = 1, start = { kind: 'hq' }, saved, quick = false } = {}) {
    this.R = R;
    this.seed = seed;
    this.quick = quick;
    this.rng = seededRandom((seed ^ 0x6a0b) >>> 0);
    const n = (v, most) => (Number.isFinite(v) ? Math.max(0, Math.min(most, Math.floor(v))) : 0);
    this.view = {
      no: 0, stage: null, money: n(saved?.money, 1e7), day: Math.max(1, n(saved?.day, 9999)), up: {}, kits: n(saved?.kits, JOB.kitsMost), contracts: [], chosen: -1,
      crew: {}, items: [], traps: [], cart: null, hiding: [], site: null, ride: null, note: { n: 0, text: '' }, last: null,
    };
    for (const id of Object.keys(SHOP)) if (!SHOP[id].kit) this.view.up[id] = Math.min(SHOP[id].most, n(saved?.up?.[id] ?? (id === 'beam' ? saved?.up?.pockets : 0), 9)); // the beam used to be deeper pockets
    this.monsters = [];
    this.bodies = new Map(); // things in the air: item id -> body
    this.changed = 1;        // goes up whenever the view changes
    this.onStage = () => {};
    this.offerContracts();
    this.open(start);
  }

  touch() { this.changed++; }
  say(text) { this.view.note = { n: this.view.note.n + 1, text }; this.touch(); }
  time(s) { return this.quick ? Math.min(s, RIDE.quick) : s; }

  // ---- Places ----

  offerContracts() {
    const pool = [...SITE_IDS];
    this.view.contracts = [0, 1, 2].map((i) => {
      const site = pool.splice(Math.floor(this.rng() * pool.length), 1)[0], danger = Math.min(3, i + 1);
      const quota = Math.round((QUOTA[danger - 1] * (0.85 + this.rng() * 0.3)) / 10) * 10;
      return { site, quota, seed: 1 + Math.floor(this.rng() * 99999), danger, bonus: Math.round((50 * DANGER[danger - 1] ** 2) / 10) * 10 };
    });
    this.view.chosen = -1;
  }

  open(stage) {
    const { view } = this, old = this.sim;
    view.no++;
    view.stage = { kind: stage.kind, site: stage.site, seed: stage.seed, danger: stage.danger || 1, quota: stage.quota };
    view.items = []; view.traps = []; view.alarm = null; view.hiding = []; view.site = null; view.cart = null;
    view.ride = stage.kind === 'van' ? { left: this.time(stage.home ? RIDE.home : RIDE.van), home: !!stage.home, ready: [] } : null;
    this.next = stage.next;
    this.monsters = []; this.grid = null; this.mood = null; this.bodies.clear();
    this.sim = new Sim(this.R, levelFor(view.stage));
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
    if (this.view.crew[id]) { this.view.crew[id].traps = JOB.traps + this.view.up.catalyst; this.view.crew[id].wound = 0; }
    this.pace(id);
    return p;
  }

  stock({ site, seed, danger, quota = QUOTA[danger - 1] }) {
    const { level } = this.sim, rng = this.rng = seededRandom((seed ^ 0x10e7) >>> 0), worth = DANGER[danger - 1], { lift } = level;
    this.grid = new WalkGrid(level);
    this.mood = new Director(this, danger);
    // Loot stands on tables and shelves, and lies under things. Never by the elevator.
    const spots = [...level.climbs.map((c) => c.pos), ...level.hides.map((h) => h.pos)].filter((p, i, all) => {
      const room = i < level.climbs.length ? level.climbs[i].room : level.hides[i - level.climbs.length].room;
      return room !== 0 && p[1] < 2.3 && all.findIndex((o) => Math.hypot(o[0] - p[0], o[2] - p[2]) < 1.2) === i && this.reachable(p);
    });
    const table = LOOT[site], take = () => spots.splice(Math.floor(rng() * spots.length), 1)[0];
    const add = (pos, kind, value) => this.view.items.push({ id: this.view.items.length + 1, kind, x: pos[0], y: pos[1], z: pos[2], by: 0, slot: -1, value });
    const price = ([, , , least, most], extra = 1) => Math.round(((least + rng() * (most - least)) * worth * extra) / 10) * 10;
    const kit = rng() < JOB.kitChance && spots.length > 14 ? take() : null;
    for (let i = Math.min(spots.length, 13 + danger * 2); i > 0; i--) { const pos = take(), t = table[Math.floor(rng() * table.length)]; add(pos, t[0], price(t)); }
    // The prize for climbing the shaft.
    for (const r of level.routes) add(r.steps.at(-1), table[3][0], price(table[3], 1.6));
    // Priced so the quota is a bit over a third of what is there.
    const total = this.view.items.reduce((n, i) => n + i.value, 0), fit = quota / (0.34 + danger * 0.03) / total;
    for (const i of this.view.items) i.value = Math.max(10, Math.round((i.value * fit) / 10) * 10);
    if (kit) add(kit, 'medkit', 0);
    this.view.cart = { x: lift.cart[0], z: lift.cart[1], yaw: 0, by: 0 };
    this.view.site = { quota, strikes: 0, lift: null };
    this.lift('down', RIDE.down);
    // Monsters start as far from the elevator as they can. The place decides the first one.
    const door = level.doors.find((d) => (d.a === 0 || d.b === 0) && d.b !== lift.room);
    const field = this.grid.field(this.grid.near(door.pos[0], door.pos[2] - 1.5));
    this.cells = [];
    for (let c = 0; c < field.length; c++) if (field[c] >= 0) this.cells.push(c);
    this.cells.sort((a, b) => field[a] - field[b]);
    const kinds = [SITES[site].monster];
    if (danger >= 2) kinds.push(danger === 2 ? kinds[0] : MONSTER_IDS[Math.floor(rng() * MONSTER_IDS.length)]);
    if (danger >= 3) kinds.push(SITES[site].monster);
    kinds.forEach((kind, i) => {
      const [x, z] = this.grid.at(this.cells[Math.floor(this.cells.length * (0.62 + 0.36 * rng()))]);
      this.monsters.push(new Monster(i + 1, kind, x, z, rng));
    });
  }
  // Can someone standing or crouching on the floor near here see it and grab it?
  reachable([x, y, z]) {
    const thing = { x, y: y + 0.15, z };
    for (const crouched of [false, true]) for (const r of [0.9, 1.3, 1.7]) for (let a = 0; a < 12; a++) {
      const pos = { x: x + Math.cos(a * Math.PI / 6) * r, y: 0.02, z: z + Math.sin(a * Math.PI / 6) * r }, eye = eyeOf({ pos, crouched });
      if (Math.hypot(eye.x - x, eye.y - thing.y, eye.z - z) > JOB.reach - 0.1) continue;
      if (fits(this.sim, pos.x, pos.y, pos.z, crouched ? PLAYER.crouchHalfHeight : PLAYER.halfHeight) && clearLine(this.sim, eye, thing, 0.3)) return true;
    }
    return false;
  }
  somewhere() { return this.grid.at(this.cells[Math.floor(this.rng() * this.cells.length)]); }
  woke() { this.view.site.awake = true; this.touch(); }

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
    p.pace = (1 + 0.04 * up.boots) * (1 - (held ? (JOB.loadSlow * GOODS[held.kind].weight) / (1 + BEAM.upgrade * 2 * up.beam) : p.carries ? MATE.slow : 0));
    if (p.push) p.push.load = items.reduce((n, i) => n + (i.slot >= 0 ? GOODS[i.kind].weight : 0), 0);
  }
  paceAll() { for (const id of this.sim.players.keys()) this.pace(id); }
  addPlayer(id, outfit) { this.view.crew[id] = { outfit: cleanOutfit(outfit), traps: 0 }; this.touch(); return this.seat(id); }
  removePlayer(id) {
    const p = this.sim.players.get(id);
    if (!p) return;
    if (p.carriedBy) this.letGo(p.carriedBy);
    this.letGo(id);
    this.unhide(p);
    this.sim.removePlayer(id);
    delete this.view.crew[id];
    this.touch();
  }

  // One player, one input: moving, then hands.
  play(id, input) {
    const { sim, view } = this, p = sim.players.get(id);
    sim.stepOne(id, input);
    p.zapping = !!input.fire && p.battery > 0 && p.hide < 0 && p.out <= 0 && p.mode !== 'climb' && !p.flat && view.stage.kind !== 'van';
    if (p.zapping) {
      p.battery = Math.max(0, p.battery - JOB.zapDrain * TICK_DT);
      if (!p.battery) p.flat = true; // let go of the button before it fires again
      zap(p, this.monsters, sim);
    } else {
      if (!input.fire) p.flat = false;
      p.battery = Math.min(this.batteryMost(), p.battery + JOB.zapFill * TICK_DT);
    }
    if (p.push && view.cart) { view.cart.x = p.push.x; view.cart.z = p.push.z; view.cart.yaw = p.push.yaw; }
    const held = heldBy(view, id);
    if (held && !stepHeld(sim, p, this.bodies.get(held.id), GOODS[held.kind].weight, view.up.beam)) this.letGo(id);
    if (p.carries) {
      const f = sim.players.get(p.carries);
      if (stepHeld(sim, p, p.tow, MATE.weight, view.up.beam, MATE.middle + 0.04)) f.pos = { x: p.tow.x, y: p.tow.y - MATE.middle, z: p.tow.z }; else this.letGo(id);
    }
    if (p.carriedBy && input.jump) this.letGo(p.carriedBy);
    if (p.out > 0) return;
    if (input.heal && view.kits > 0 && p.health < this.healTo(id) && view.stage.kind === 'site') { view.kits--; p.health = Math.min(this.healTo(id), p.health + JOB.kitHeals); this.touch(); }
    if (p.toss && (held || p.carries)) this.letGo(id, p.toss);
    if (input.set) this.set(id, p);
    if (input.use) this.use(id, p);
  }

  // Things only headquarters does, asked for by the station screens. Never trust what comes in.
  order(id, o) {
    const { view, sim } = this;
    if (view.stage.kind !== 'hq' || !view.crew[id] || !o || typeof o !== 'object') return;
    if (o.do === 'contract' && Number.isInteger(o.n) && view.contracts[o.n]) { view.chosen = view.chosen === o.n ? -1 : o.n; this.touch(); } else if (o.do === 'dress') { view.crew[id].outfit = cleanOutfit(o.outfit); this.touch(); } else if (o.do === 'buy' && Object.hasOwn(SHOP, o.what)) {
      const g = SHOP[o.what], owned = ownedOf(view, o.what), price = priceOf(o.what, owned);
      if (owned >= g.most || view.money < price) return;
      view.money -= price;
      if (g.kit) view.kits++; else view.up[o.what]++;
      this.paceAll();
      for (const p of sim.players.values()) { p.health = this.healthMost(); p.battery = this.batteryMost(); }
      this.touch();
    }
  }

  use(id, p) {
    const { view, sim } = this, t = findTarget(sim, view, this.monsters, id, this.mates(id));
    if (!t || !t.able) return;
    const [what, arg] = t.id.split(':');
    if (what === 'open' || what === 'wriggle') return; // screens do that; Space does that
    if (what === 'trap') return this.trap(id, p, Number(arg));
    if (what === 'lift') { view.traps = view.traps.filter((o) => o.id !== Number(arg)); view.crew[id].traps++; return this.touch(); }
    if (what === 'ready') { view.ride.ready.push(id); return this.touch(); }
    if (what === 'unhide') {
      // Bursting out while something is reaching for you knocks it over backwards.
      for (const m of this.monsters) if (m.state === 'reach' && m.locker === p.hide) { m.be('reel'); m.target = id; }
      this.unhide(p);
    } else if (what === 'hide') {
      this.letGo(id);
      const l = sim.level.lockers[arg];
      p.hide = Number(arg); p.hidAt = sim.tick; p.crouched = false;
      p.pos = { x: l.pos[0], y: 0, z: l.pos[2] };
      p.vel.x = p.vel.y = p.vel.z = 0;
      view.hiding.push(p.hide);
    } else if (what === 'item') {
      const i = view.items.find((o) => o.id === Number(arg)), at = i.slot >= 0 ? slotAt(view.cart, i.slot) : [i.x, i.y, i.z];
      if (i.kind === 'medkit') {
        if (view.kits >= JOB.kitsMost) return this.say('The bag is full of first aid kits.');
        view.items.splice(view.items.indexOf(i), 1); view.kits++;
        return this.say('First aid kit. Press H to use it.');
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
    } else if (what === 'load') this.stow(heldBy(view, id));
    else if (what === 'letgo' || what === 'leavecart') this.letGo(id);
    else if (what === 'cart') {
      const push = grabCart(p, view.cart, (x, z) => fits(sim, x, 0.02, z, PLAYER.halfHeight));
      if (!push) return this.say('No room to stand behind it.');
      p.push = push; view.cart.by = id;
      this.pace(id);
    } else if (what === 'leave') { this.lift('leaving', RIDE.leaving); this.loud = 0; this.say('Going up. Get in!'); } else if (what === 'go') this.open({ kind: 'van', next: { kind: 'site', ...view.contracts[view.chosen] } });
    this.touch();
  }

  // The others, as somebody who might pick one up sees them.
  mates(id) {
    return [...this.sim.players].filter(([k]) => k !== id).map(([k, p]) => ({ id: k, ...p.pos, free: p.hide < 0 && !(p.out > 0) && !p.push && !p.carries && !p.carriedBy && p.mode !== 'climb' }));
  }

  // ---- Traps: view.traps, [{ id, x, y, z, yaw, by, state, who }] ----
  //   set     lies open on the floor, waiting. E picks it up again.
  //   sprung  a monster that was still on its feet walked in: it is stunned, and this trap is spent
  //   catch   closing on a stunned monster (who): it folds up into a catalyst with the thing inside

  addTrap(t) { this.traps = (this.traps || 0) + 1; this.view.traps.push({ id: this.traps, y: 0, yaw: 0, who: 0, ...t }); this.touch(); }
  // T: one of yours goes down on whatever is in front of you.
  set(id, p) {
    const { view, sim } = this, me = view.crew[id], { R } = sim;
    if (view.stage.kind !== 'site' || p.hide >= 0 || p.carriedBy || p.mode === 'climb') return;
    const down = this.monsters.find((m) => m.state === 'dazed' && Math.hypot(m.x - p.pos.x, m.z - p.pos.z) < JOB.trapReach);
    if (!me.traps) return this.say('No traps left. Pick one up.');
    if (down) return this.trap(id, p, down.id);
    const eye = eyeOf(p), dx = -Math.sin(p.yaw), dz = -Math.cos(p.yaw);
    for (let far = JOB.trapReachSet; far > 0.2; far -= 0.2) { // nearer, if something is in the way
      const x = p.pos.x + dx * far, z = p.pos.z + dz * far, hit = sim.world.castRay(new R.Ray({ x, y: eye.y, z }, { x: 0, y: -1, z: 0 }), 4, true, R.QueryFilterFlags.ONLY_FIXED);
      if (!hit || !hit.timeOfImpact) continue;
      const y = eye.y - hit.timeOfImpact;
      if (y > p.pos.y + 0.6 || !clearLine(sim, eye, { x, y: y + 0.12, z }) || view.traps.some((t) => Math.hypot(t.x - x, t.z - z) < 0.5)) continue;
      me.traps--;
      return this.addTrap({ x, y, z, yaw: p.yaw, by: id, state: 'set' });
    }
    this.say('No room for a trap here.');
  }
  // Is there loot lying by it?
  baited(t) { return this.view.items.some((i) => !i.by && i.slot < 0 && i.value > 0 && Math.hypot(i.x - t.x, i.z - t.z) < HUNT.baitNear); }
  // E at a stunned monster: one of your traps lands beside it and starts to pull.
  trap(id, p, which) {
    const { view } = this, m = this.monsters.find((o) => o.id === which);
    view.crew[id].traps--;
    const cell = this.grid.near(m.x, m.z), [x, z] = cell < 0 ? [p.pos.x, p.pos.z] : this.grid.at(cell); // a ghost may lie in a wall
    this.addTrap({ x, z, by: id, state: 'catch', who: m.id });
    m.be('trapped');
  }
  // Does a set trap have something in it?
  stepTraps() {
    const { view } = this;
    for (const t of view.traps) {
      if (t.state === 'sprung' && !this.monsters.some((m) => m.id === t.who && m.snared && m.state === 'dazed')) { view.traps = view.traps.filter((o) => o !== t); this.touch(); continue; }
      if (t.state !== 'set') continue;
      const m = this.monsters.find((o) => o.state !== 'trapped' && !o.snared && Math.abs(o.y - t.y) < 1 && Math.hypot(o.x - t.x, o.z - t.z) < JOB.trapBite + (o.is.heavy || o.is.shy ? 0.2 : 0));
      if (!m) continue;
      t.who = m.id;
      if (m.state === 'dazed') { t.state = 'catch'; m.be('trapped'); } else { // on its feet: stunned, and everybody hears about it
        t.state = 'sprung'; stun(m, true); m.x = t.x; m.z = t.z;
        view.alarm = { n: (view.alarm?.n || 0) + 1, x: t.x, y: t.y, z: t.z, who: m.id };
        this.say(`Trap sprung! ${m.is.name} is stunned. Get another trap on it.`);
      }
      this.touch();
    }
  }
  // The lid slams: now it is something to carry.
  trapped(m) {
    const { view } = this, { x, y, z } = view.traps.find((t) => t.who === m.id && t.state === 'catch');
    view.traps = view.traps.filter((t) => t.who !== m.id);
    this.monsters = this.monsters.filter((o) => o !== m);
    view.items.push({ id: Math.max(0, ...view.items.map((i) => i.id)) + 1, kind: 'caught', name: `${m.is.name}, trapped`, x, y, z, by: 0, slot: -1, value: Math.round((m.is.value * DANGER[view.stage.danger - 1]) / 10) * 10 });
    this.say(`Got it. ${m.is.name} is in the trap. Get it to the elevator.`);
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
    b.loose = true; b.still = 0;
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
      const weight = GOODS[item.kind].weight, r = sizeOf(weight);
      if (b.loose) {
        const still = stepLoose(sim, b, weight);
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
    if (!fits(this.sim, p.pos.x, p.pos.y, p.pos.z, PLAYER.halfHeight)) p.crouched = true;
    this.touch();
  }
  eject(id) { this.unhide(this.sim.players.get(id)); }

  hit(id, damage, m) {
    const p = this.sim.players.get(id);
    if (!p || p.out > 0) return;
    if (m.is.wounds && this.view.crew[id]) this.view.crew[id].wound = (this.view.crew[id].wound || 0) + damage;
    p.health -= damage; p.hitBy = m.id; p.hitTick = this.sim.tick;
    const dx = p.pos.x - m.x, dz = p.pos.z - m.z, d = Math.hypot(dx, dz) || 1;
    if (p.carriedBy) this.letGo(p.carriedBy);
    this.letGo(id);
    p.vel.x = (dx / d) * 6; p.vel.z = (dz / d) * 6; p.vel.y = 3.5;
    p.mode = 'walk'; p.climb = null; p.grounded = false; p.sinceGrounded = 99;
    if (p.health > 0) return this.touch();
    p.health = 0; p.out = JOB.outTime; p.crouched = false;
    const s = this.view.site;
    s.strikes++;
    this.view.money = Math.max(0, this.view.money - JOB.outFee);
    this.say(s.strikes >= JOB.strikes ? `${m.is.name} finished the crew off.` : `${m.is.name} got someone. Medical bill: ${cash(JOB.outFee)}.`);
  }

  // Into the van home, paid or not.
  finish(paid) {
    const { view } = this, s = view.site, bonus = view.contracts[view.chosen]?.bonus || 0;
    let sum = 0, left = 0;
    if (paid) {
      // Things still in somebody's beam count if they are inside.
      sum = haul(view, this.sim.level).aboard + view.items.reduce((n, i) => n + (i.by && inLift(this.sim.level.lift, i.x, i.z) ? i.value : 0), 0);
      for (const p of this.sim.players.values()) if (!inLift(this.sim.level.lift, p.pos.x, p.pos.z)) left++;
    }
    view.money = Math.max(0, view.money + (paid ? sum + bonus - left * JOB.outFee : 0));
    view.day++;
    view.last = { paid, goods: sum, bonus: paid ? bonus : 0, left, bill: left * JOB.outFee, quota: s.quota, site: view.stage.site };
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
      p.out = 0; if (view.crew[id]) view.crew[id].wound = 0; p.health = this.healthMost(); p.pos = { x, y, z }; p.yaw = 0;
      this.pace(id);
      this.touch();
    }
    if (this.bodies.size) this.fall();
    if (view.site) this.stepLift();
    if (view.no !== no || !this.mood) return;
    if (view.site.lift.phase !== 'down') this.mood.step();
    if (view.traps.length) this.stepTraps();
    for (const m of [...this.monsters]) { stepMonster(m, this); if (m.state === 'trapped' && m.time > JOB.trapTime) this.trapped(m); }
  }

  stepLift() {
    const { lift, quota } = this.view.site;
    if (lift.phase === 'open') return;
    lift.left -= TICK_DT;
    if (lift.phase === 'leaving' && (this.loud -= TICK_DT) <= 0) { // the whole building hears it
      this.loud = 3;
      const door = this.sim.level.doors.find((d) => d.a === 0), [x, z] = [door.pos[0], door.pos[2] - 1.5];
      this.mood.wake();
      for (const m of this.monsters) if (m.state === 'roam' || m.state === 'search') { m.be('roam'); m.goal = [x, z]; m.field = null; m.rest = 0; m.curious = true; }
    }
    if (lift.left > 0) return;
    if (lift.phase === 'down') this.lift('open');
    else if (lift.phase === 'up') this.finish(true);
    else if (haul(this.view, this.sim.level).aboard < quota) { this.lift('open'); this.say('The doors stay open: the quota is not aboard.'); } else this.lift('up', RIDE.up);
  }

  // What to keep for next time.
  get save() { const { money, up, day, kits } = this.view; return { money, up, day, kits }; }
  dispose() { this.sim.dispose(); }
}

const STATES = ['roam', 'notice', 'hunt', 'gloat', 'flee', 'dazed', 'search', 'lurk', 'reach', 'stalk', 'reel', 'trapped'];
const r2 = (v) => Math.round(v * 100) / 100;
export const packMonster = (m) => [m.id, MONSTER_IDS.indexOf(m.kind), r2(m.x), r2(m.y), r2(m.z), r2(m.yaw), STATES.indexOf(m.state), r2(m.strength / m.most), m.zapped > 0 ? 1 : 0, r2(m.speed)];
export const unpackMonster = ([id, kind, x, y, z, yaw, state, left, zapped, speed]) => ({ id, kind: MONSTER_IDS[kind], x, y, z, yaw, state: STATES[state], left, zapped: !!zapped, speed });
