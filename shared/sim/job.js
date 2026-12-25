// The whole job: headquarters, contracts, money, loot, carrying, monsters, going home.
// Owns the simulation of wherever the crew is now. Runs in your browser when you play alone
// and on the server for a crew. `view` is everything the screen needs to know.
import { JOB, PLAYER, TICK_DT } from '../constants/game.js';
import { LOOT, MONSTER_IDS, OUTFIT, SHOP, priceOf } from '../constants/goods.js';
import { generateLevel } from '../levels/generate.js';
import { HQ } from '../levels/hq.js';
import { SITES, SITE_IDS } from '../levels/sites.js';
import { TEST_YARD } from '../levels/test-yard.js';
import { COLORS } from '../net/protocol.js';
import { clearLine, eyeOf, findTarget, gazeOf, loadOf } from './interact.js';
import { seededRandom } from './math.js';
import { Monster, WalkGrid, stepMonster, zap } from './monsters.js';
import { fits } from './player-move.js';
import { Sim } from './sim.js';

// Same stage, same level, on every computer.
export function levelFor(stage) {
  if (stage.kind === 'hq') return HQ;
  if (stage.kind === 'yard') return { lockers: [], ...TEST_YARD };
  return generateLevel(stage.seed, stage.site);
}

const whole = (v, most) => (Number.isInteger(v) && v >= 0 && v < most ? v : 0);
export const cleanOutfit = (o) => ({ color: whole(o?.color, COLORS.length), hat: whole(o?.hat ?? 1, OUTFIT.hat.length), face: whole(o?.face, OUTFIT.face.length), hair: whole(o?.hair, OUTFIT.hair.length) });
const DANGER = [1, 1.4, 1.9];

export class Job {
  // start: { kind: 'hq' | 'site' | 'yard', site, seed, danger }. saved: { money, up, day } from last time.
  constructor(R, { seed = 1, start = { kind: 'hq' }, saved } = {}) {
    this.R = R;
    this.seed = seed;
    this.rng = seededRandom((seed ^ 0x6a0b) >>> 0);
    const n = (v, most) => (Number.isFinite(v) ? Math.max(0, Math.min(most, Math.floor(v))) : 0);
    this.view = {
      no: 0, stage: null, money: n(saved?.money, 1e7), day: Math.max(1, n(saved?.day, 9999)), up: {}, contracts: [], chosen: -1,
      crew: {}, items: [], hiding: [], site: null, note: { n: 0, text: '' }, last: null,
    };
    for (const id of Object.keys(SHOP)) this.view.up[id] = Math.min(SHOP[id].most, n(saved?.up?.[id], 9));
    this.monsters = [];
    this.changed = 1;       // goes up whenever the view changes
    this.onStage = () => {};
    this.offerContracts();
    this.open(start);
  }

  touch() { this.changed++; }
  say(text) { this.view.note = { n: this.view.note.n + 1, text }; this.touch(); }

  // ---- Places ----

  offerContracts() {
    const pool = [...SITE_IDS];
    this.view.contracts = [0, 1, 2].map((i) => {
      const site = pool.splice(Math.floor(this.rng() * pool.length), 1)[0], danger = Math.min(3, i + 1);
      return { site, seed: 1 + Math.floor(this.rng() * 99999), danger, bonus: Math.round((150 * DANGER[danger - 1] ** 2) / 10) * 10 };
    });
    this.view.chosen = -1;
  }

  open(stage) {
    const { view } = this, old = this.sim;
    view.no++;
    view.stage = { kind: stage.kind, site: stage.site, seed: stage.seed, danger: stage.danger || 1 };
    view.items = []; view.hiding = []; view.site = null;
    this.monsters = []; this.grid = null;
    this.sim = new Sim(this.R, levelFor(view.stage));
    if (old) for (const [id, was] of old.players) this.seat(id, was);
    if (stage.kind === 'site') this.stock(view.stage);
    old?.dispose();
    this.touch();
    this.onStage();
  }

  // Puts a player at the start of this stage, side by side with the others.
  seat(id, was) {
    const [x, y, z] = this.sim.level.spawn, k = this.sim.players.size;
    const p = this.sim.addPlayer(id, [x + [0, 1, -1, 2][k % 4], y, z]);
    if (was) { p.lastSeq = was.lastSeq; p.light = was.light; }
    p.health = this.healthMost(); p.battery = this.batteryMost();
    this.pace(id);
    return p;
  }

  stock({ site, seed, danger }) {
    const { level } = this.sim, rng = this.rng = seededRandom((seed ^ 0x10e7) >>> 0), worth = DANGER[danger - 1];
    this.grid = new WalkGrid(level);
    // Loot stands on tables and shelves, and lies under things. Never by the van.
    const spots = [...level.climbs.map((c) => c.pos), ...level.hides.map((h) => h.pos)].filter((p, i, all) => {
      const room = i < level.climbs.length ? level.climbs[i].room : level.hides[i - level.climbs.length].room;
      return room !== 0 && p[1] < 2.3 && all.findIndex((o) => Math.hypot(o[0] - p[0], o[2] - p[2]) < 1.2) === i && this.reachable(p);
    });
    const table = LOOT[site], count = Math.min(spots.length, 13 + danger * 2);
    const add = (pos, [kind, , , least, most], extra = 1) => this.view.items.push({
      id: this.view.items.length + 1, kind, x: pos[0], y: pos[1], z: pos[2], by: 0, value: Math.round(((least + rng() * (most - least)) * worth * extra) / 10) * 10,
    });
    for (let i = 0; i < count; i++) add(spots.splice(Math.floor(rng() * spots.length), 1)[0], table[Math.floor(rng() * table.length)]);
    // The prize for climbing the shaft.
    for (const r of level.routes) add(r.steps.at(-1), table[3], 1.6);
    const total = this.view.items.reduce((n, i) => n + i.value, 0);
    this.view.site = {
      quota: Math.round((total * (0.34 + danger * 0.04)) / 50) * 50, banked: 0, strikes: 0,
      catalysts: JOB.catalysts + this.view.up.catalyst, aid: JOB.aid, sure: 0,
    };
    // Monsters start as far from the van as they can. The place decides the first one.
    const door = level.doors.find((d) => d.a === 0 || d.b === 0);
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

  // ---- Players ----

  healthMost() { return JOB.health + 25 * this.view.up.suit; }
  batteryMost() { return JOB.battery * (1 + 0.5 * this.view.up.battery); }
  pace(id) {
    const p = this.sim.players.get(id);
    p.pace = (1 + 0.04 * this.view.up.boots) * (1 - JOB.loadSlow * loadOf(this.view, id));
  }
  addPlayer(id, outfit) { this.view.crew[id] = { outfit: cleanOutfit(outfit) }; this.touch(); return this.seat(id); }
  removePlayer(id) {
    const p = this.sim.players.get(id);
    if (!p) return;
    while (this.drop(id));
    this.unhide(p);
    this.sim.removePlayer(id);
    delete this.view.crew[id];
    this.touch();
  }

  // One player, one input: moving, then hands.
  play(id, input) {
    const { sim } = this, p = sim.players.get(id);
    sim.stepOne(id, input);
    p.zapping = !!input.fire && p.battery > 0 && p.hide < 0 && p.out <= 0 && p.mode !== 'climb' && !p.flat;
    if (p.zapping) {
      p.battery = Math.max(0, p.battery - JOB.zapDrain * TICK_DT);
      if (!p.battery) p.flat = true; // let go of the button before it fires again
      zap(p, this.monsters, sim);
    } else {
      if (!input.fire) p.flat = false;
      p.battery = Math.min(this.batteryMost(), p.battery + JOB.zapFill * TICK_DT);
    }
    if (input.drop && p.out <= 0 && p.hide < 0) this.drop(id);
    if (input.use) {
      const stage = this.view.no;
      this.use(id, p);
      if (this.view.no !== stage) return; // somewhere else now
    }
  }

  use(id, p) {
    const { view, sim } = this, t = findTarget(sim, view, this.monsters, id);
    if (!t) return;
    const [what, arg] = t.id.split(':'), s = view.site;
    if (!t.able) return this.touch();
    if (what === 'unhide') this.unhide(p);
    else if (what === 'hide') {
      const l = sim.level.lockers[arg];
      p.hide = Number(arg); p.hidAt = sim.tick; p.light = false; p.crouched = false;
      p.pos = { x: l.pos[0], y: 0, z: l.pos[2] };
      p.vel.x = p.vel.y = p.vel.z = 0;
      view.hiding.push(p.hide);
    } else if (what === 'item') { view.items.find((i) => i.id === Number(arg)).by = id; this.pace(id); }
    else if (what === 'trap') {
      const m = this.monsters.find((o) => o.id === Number(arg)), can = view.items.find((i) => i.by === id && i.kind === 'catalyst');
      this.monsters.splice(this.monsters.indexOf(m), 1);
      Object.assign(can, { kind: 'caught', by: 0, name: `${m.is.name} (trapped)`, value: Math.round((m.is.value * DANGER[view.stage.danger - 1]) / 10) * 10, x: m.x, y: 0, z: m.z });
      this.pace(id);
      this.say(`${m.is.name} is in the can. Get it to the van!`);
    } else if (what === 'bank') {
      const goods = view.items.filter((i) => i.by === id && i.value), sum = goods.reduce((n, i) => n + i.value, 0), before = s.banked;
      view.items = view.items.filter((i) => !goods.includes(i));
      s.banked += sum;
      this.pace(id);
      this.say(before < s.quota && s.banked >= s.quota ? 'Quota met. Leave now, or get greedy.' : `Loaded $${sum.toLocaleString('en-US')}`);
    } else if (what === 'catalyst') { s.catalysts--; this.give(id, 'catalyst'); }
    else if (what === 'aid') { if (p.health >= this.healthMost()) return this.say('You are fine. Get back in there.'); s.aid--; p.health = this.healthMost(); }
    else if (what === 'leave') {
      if (s.banked >= s.quota) return this.finish(true);
      if (s.sure > 0) return this.finish(false, 'You left with the quota unmet. The company keeps it all.');
      s.sure = 4;
    } else if (what === 'contract') { view.chosen = Number(arg); this.say(`${SITES[view.contracts[arg].site].name} it is. Get in the van.`); }
    else if (what === 'go') return this.open({ kind: 'site', ...view.contracts[view.chosen] });
    else if (what === 'shop') {
      view.money -= priceOf(arg, view.up[arg]);
      view.up[arg]++;
      for (const [other, o] of sim.players) { this.pace(other); o.health = this.healthMost(); o.battery = this.batteryMost(); }
      this.say(`Bought: ${SHOP[arg].name}`);
    } else if (what === 'dress') {
      const o = view.crew[id].outfit;
      o[arg] = (o[arg] + 1) % (arg === 'color' ? COLORS.length : OUTFIT[arg].length);
    }
    this.touch();
  }

  give(id, kind) { this.view.items.push({ id: Math.max(0, ...this.view.items.map((i) => i.id)) + 1, kind, x: 0, y: 0, z: 0, by: id, value: 0 }); this.pace(id); }

  // Puts down the last thing picked up, on whatever is in front of you.
  drop(id) {
    const { sim, view } = this, p = sim.players.get(id), item = view.items.findLast((i) => i.by === id);
    if (!item) return false;
    const eye = eyeOf(p), g = gazeOf(p), len = Math.hypot(g.x, g.z) || 1, { R } = sim;
    let far = 1;
    const to = { x: eye.x + (g.x / len) * (far + 0.25), y: eye.y, z: eye.z + (g.z / len) * (far + 0.25) };
    if (!clearLine(sim, eye, to)) far = 0;
    const x = eye.x + (g.x / len) * far, z = eye.z + (g.z / len) * far;
    const hit = sim.world.castRay(new R.Ray({ x, y: eye.y, z }, { x: 0, y: -1, z: 0 }), 40, true, R.QueryFilterFlags.ONLY_FIXED);
    Object.assign(item, { by: 0, x, y: hit ? eye.y - hit.timeOfImpact : p.pos.y, z });
    view.items.splice(view.items.indexOf(item), 1); view.items.push(item);
    this.pace(id);
    this.touch();
    return true;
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
    p.health -= damage;
    const dx = p.pos.x - m.x, dz = p.pos.z - m.z, d = Math.hypot(dx, dz) || 1;
    p.vel.x = (dx / d) * 6; p.vel.z = (dz / d) * 6; p.vel.y = 3.5;
    p.mode = 'walk'; p.climb = null; p.grounded = false; p.sinceGrounded = 99;
    this.drop(id);
    if (p.health > 0) return this.touch();
    while (this.drop(id));
    p.health = 0; p.out = JOB.outTime; p.crouched = false;
    const s = this.view.site;
    s.strikes++;
    this.view.money = Math.max(0, this.view.money - JOB.outFee);
    this.say(s.strikes >= JOB.strikes ? `${m.is.name} finished the crew off.` : `${m.is.name} got someone. Medical bill: $${JOB.outFee}. ${JOB.strikes - s.strikes} left.`);
  }

  // Back to headquarters, paid or not.
  finish(paid, why = '') {
    const { view } = this, s = view.site, bonus = view.contracts[view.chosen]?.bonus || 0, sum = paid ? s.banked + bonus : 0;
    view.money += sum;
    view.day++;
    view.last = { paid, sum, banked: s.banked, quota: s.quota, site: view.stage.site };
    this.rng = seededRandom((this.seed + view.day * 7919) >>> 0);
    this.offerContracts();
    this.open({ kind: 'hq' });
    this.say(paid ? `Paid $${sum.toLocaleString('en-US')}. New contracts are up.` : why);
  }

  // Everything that isn't a player's own move. Call once per tick, after the inputs.
  step() {
    const { sim, view } = this;
    sim.stepDoors();
    for (const [id, p] of sim.players) {
      if (p.out <= 0) continue;
      p.out -= TICK_DT;
      if (p.out > 0) continue;
      if (view.site?.strikes >= JOB.strikes) return this.finish(false, 'Contract lost. The company is disappointed.');
      const [x, y, z] = sim.level.spawn;
      p.out = 0; p.health = this.healthMost(); p.pos = { x, y, z }; p.yaw = 0;
      this.pace(id);
      this.touch();
    }
    if (view.site?.sure > 0 && (view.site.sure -= TICK_DT) <= 0) { view.site.sure = 0; this.touch(); }
    for (const m of this.monsters) stepMonster(m, this);
  }

  // What to keep for next time.
  get save() { const { money, up, day } = this.view; return { money, up, day }; }
  dispose() { this.sim.dispose(); }
}

const STATES = ['roam', 'notice', 'hunt', 'gloat', 'flee', 'dazed'];
const r2 = (v) => Math.round(v * 100) / 100;
export const packMonster = (m) => [m.id, MONSTER_IDS.indexOf(m.kind), r2(m.x), r2(m.y), r2(m.z), r2(m.yaw), STATES.indexOf(m.state), r2(m.strength / m.most), m.zapped > 0 ? 1 : 0, r2(m.speed)];
export const unpackMonster = ([id, kind, x, y, z, yaw, state, left, zapped, speed]) => ({ id, kind: MONSTER_IDS[kind], x, y, z, yaw, state: STATES[state], left, zapped: !!zapped, speed });
