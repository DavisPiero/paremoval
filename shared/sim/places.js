// What is special about each place: things to use that are nowhere else, good and bad.
//   hospital      any wound stays open; only an IV drip closes it     museum   break the glass: bones, and noise
//   arcade        cameras in the security rooms (client only)         fair     the wheel (rides.js)
//   spaceship     vents, sometimes with somebody in them              snow     sleds and snowballs
//   underworld    lava, and a ferry down the river                    house    a board that knows where it is
//   tunnels       a breaker: light                                    theatre  the desk that puts her off the air
//   graveyard     a bell                                              building site: only its second floor
// view.gear[id] is what everybody knows about one of them: { broken, left, by, rest, taken }.
import { TICK_DT } from '../constants/game.js';
import { MONSTERS } from '../constants/goods.js';
import { BELL, BOARD, BREAKER, BUGS, DESK, DRIP, FERRY, LAVA, SNOWBALL, VENT, WATER } from '../constants/places.js';
import { sizeOf } from './carry.js';
import { boatAt, ferryTime, holdAt, lowest } from './rides.js';
import { eyeOf, gazeOf } from './math.js';

const flat = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const within = (r, x, z, more = 0) => x > r.x0 - more && x < r.x1 + more && z > r.z0 - more && z < r.z1 + more;
export const pitAt = (level, x, z, more = 0) => level.pits?.find((p) => within(p, x, z, more));
export const isSnow = (level) => level.site === 'snow';
// The other end of a vent.
export function ventTo(level, id) { const all = level.gear.filter((g) => g.kind === 'vent'), k = all.findIndex((g) => g.id === id); return all[(k + all.length / 2) % all.length]; }
const ROOM = { xPods: 'the sleeping pods', xStore: 'a store', xBridge: 'the bridge', xLabs: 'the laboratory', xNest: 'the nest', xEngine: 'the engines', xHold: 'the cargo hold', xSpine: 'the main passage', kShip: 'the core' };
const nameOf = (level, g) => ROOM[level.rooms.find((r) => r.id === g.room)?.theme] || 'somewhere else';
const WINDS = ['east', 'south east', 'south', 'south west', 'west', 'north west', 'north', 'north east'];

// What E would do here, for findTarget: offer(pos, short, make, reach).
export function offerGear(sim, view, id, p, held, offer) {
  const { level } = sim;
  for (const g of level.gear || []) {
    const s = view.gear?.[g.id] || {}, put = (label, able = true, at = g.pos, reach, short = 0.45) => offer(at, short, () => ({ id: `${g.kind}:${g.id}`, label, able }), reach);
    if (g.kind === 'drip') { if (s.by === id) put('Pull the needle out'); else put(s.left <= 0 ? 'The bag is empty' : s.by ? 'Somebody is on it' : 'Hook up the drip', !(s.left <= 0) && !s.by); }
    else if (g.kind === 'bugs') { if (!s.broken) put('Smash the glass', true, [g.pos[0], 1.15, g.pos[2]], undefined, 0.7); }
    else if (g.kind === 'cams') put('Watch the cameras', true, g.pos, 2.6);
    else if (g.kind === 'vent') { const to = ventTo(level, g.id); put(held ? 'Your hands are full' : `Crawl through to ${nameOf(level, to)}`, !held); }
    else if (g.kind === 'sled') { if (!s.taken) put(p.sled ? 'You have a sled' : 'Take the sled. Run, then hold C', !p.sled, [g.pos[0], g.pos[1] + 0.35, g.pos[2]]); }
    else if (g.kind === 'wheel') { const a = lowest(sim), at = [g.pos[0], 1, g.pos[2]]; if (p.pos.y < 1) offer(at, 1.7, () => ({ id: `wheel:${g.id}`, label: held ? 'Hold on with both hands: put that down' : 'Climb aboard', able: !held, a }), 3.4); }
    else if (g.kind === 'dock' && view.boat) { const here = view.boat.at === g.end; put(view.boat.going ? 'The boat is on the water' : here ? 'Ask Charon for a ride' : 'Ring for the boat', !view.boat.going && !(here && held), [g.pos[0], 1.1, g.pos[2]], 3.1, 1.3); }
    else if (g.kind === 'breaker') put(s.rest ? 'The fuse is cooling down' : 'Throw the breaker', !s.rest);
    else if (g.kind === 'desk') put(s.rest ? 'The transmitter is warming up' : 'Take the station off the air', !s.rest);
    else if (g.kind === 'board') put(s.rest ? 'It does not answer' : 'Ask where it is', !s.rest, g.pos, 3);
    else if (g.kind === 'bell') put(s.rest ? 'Still ringing' : 'Pull the rope', !s.rest);
  }
}
// And while you are on or in one of them, nothing else counts. undefined: you are not.
export function offerRide(sim, p, held) {
  if (p.dig) return p.dig.warn ? { id: 'backout', label: 'Something is in here. Turn back!', able: true } : null;
  if (p.ride?.kind === 'seat') return { id: 'hop', key: 'Space', label: 'Get up', able: true };
  if (p.ride?.kind === 'wheel') return { id: 'hop', key: 'Space', label: p.pos.y > 3.1 ? 'Jump to the second floor' : 'Hop off', able: true };
  if (p.ride && held) return { id: 'boatload', label: 'Put it in the boat', able: true };
  if (p.ride && !p.ride.going) return { id: 'hop', key: 'Space', label: 'Get out', able: true };
  return undefined;
}

export class Places {
  constructor(job) {
    const { level } = job.sim; this.job = job; this.balls = []; this.n = 0; this.cold = new Map(); this.wet = 0; this.floating = 0;
    const { view } = job; view.gear = {}; view.boat = level.river ? { at: 0, from: 0, going: false, t: 0, wait: 0 } : null;
    for (const g of level.gear || []) if (g.kind === 'drip') view.gear[g.id] = { left: DRIP.holds, by: 0 };
    this.clocks = [];
  }
  gear(id) { return this.job.view.gear[id] ||= {}; }
  of(kind) { return (this.job.sim.level.gear || []).filter((g) => g.kind === kind); }
  after(secs, what) { this.clocks.push({ left: secs, what }); }
  rest(id, secs) { this.gear(id).rest = true; this.after(secs, () => { this.gear(id).rest = false; this.job.touch(); }); }

  // A noise: whoever hears it comes to look.
  lure(x, z, far, off = 1) {
    const { job } = this; let any = false;
    for (const m of job.monsters) if (['roam', 'search', 'stalk'].includes(m.state) && Math.hypot(m.x - x, m.z - z) < far) { m.be('roam'); m.goal = [x + (job.rng() - 0.5) * 2 * off, z + (job.rng() - 0.5) * 2 * off]; m.field = null; m.rest = 0; m.curious = true; any = true; }
    if (any) job.mood?.wake();
  }
  put(kind, value, x, y, z, more) { const i = this.job.leave(kind, x, y, z); return Object.assign(i, { value: Math.max(10, Math.round(value / 10) * 10) }, more); }

  // E. Returns true if it was one of ours.
  use(id, p, what, arg, t) {
    const { job } = this, { view, sim } = job, { level } = sim, g = level.gear?.[Number(arg)], s = g && this.gear(g.id), tell = (...e) => job.arsenal.tell(...e);
    if (what === 'backout') { const d = p.dig; p.dig = { ...d, x: d.tx, z: d.tz, tx: d.x, tz: d.z, time: d.long - d.time, warn: false, foe: 0, face: d.home, home: d.face }; tell('gear', 'ventback', p.pos.x, 0.5, p.pos.z); return true; }
    if (what === 'boatload') { const item = view.items.find((i) => i.by === id), used = view.items.map((i) => i.aboard); let k = 0; while (used.includes(k)) k++; if (k >= FERRY.keeps) { job.say('The boat is full.'); return true; } job.letGo(id); item.aboard = k; job.touch(); return true; }
    if (!g || g.kind !== what) return false;
    if (what === 'drip') s.by = s.by === id ? 0 : id;
    else if (what === 'bugs') this.smash(g);
    else if (what === 'vent') this.crawl(id, p, g);
    else if (what === 'sled') { s.taken = true; p.sled = g.id + 1; } else if (what === 'wheel') {
      const others = [...sim.players.values()].filter((o) => o !== p && o.ride?.kind === 'wheel' && Math.abs(Math.cos(o.ride.a - t.a) - 1) < 0.01).length;
      p.ride = { kind: 'wheel', a: t.a, side: others ? 0.3 : -0.3 }; job.letGo(id); tell('gear', 'wheel', ...g.pos);
    } else if (what === 'dock') this.hail(id, p, g);
    else if (what === 'breaker') {
      this.rest(g.id, BREAKER.rests); tell('gear', 'breaker', ...g.pos); job.say('Every lamp in the tunnels comes on.'); job.mood?.wake();
      this.blaze = BREAKER.on;
    } else if (what === 'desk') {
      this.rest(g.id, DESK.rests); tell('gear', 'desk', ...g.pos); job.say('Off the air. She has nowhere to come out.');
      for (const m of job.monsters) if (m.is.airs === true) { if (['aired', 'tune'].includes(m.state)) { m.be('aired'); m.wait = DESK.off; } else if (!['trapped', 'dazed', 'snared'].includes(m.state)) { m.be('flee'); m.goal = null; m.target = null; } }
    } else if (what === 'board') this.ask(g, p);
    else if (what === 'bell') { this.rest(g.id, BELL.rests); tell('gear', 'bell', ...g.pos); this.lure(...[g.front[0], g.front[2]], 999, 2); job.say('Everything out there heard that.'); }
    job.touch(); return true;
  }

  smash(g) {
    const s = this.gear(g.id), { job } = this; if (s.broken) return;
    s.broken = true; const [a, b] = BUGS.worth, k = 1 + 0.25 * (job.view.stage.danger - 1);
    this.put('beetle', (a + job.rng() * (b - a)) * k, g.pos[0] + g.face[0] * 0.75, 0.02, g.pos[2] + g.face[1] * 0.75);
    job.arsenal.tell('gear', 'glass', ...g.pos); this.lure(g.pos[0], g.pos[2], BUGS.loud); job.touch();
  }
  // A shot or a blow landed here.
  struck(x, y, z) { for (const g of this.of('bugs')) if (Math.hypot(g.pos[0] - x, g.pos[2] - z) < 0.85 && Math.abs(y - 1) < 0.5) this.smash(g); }

  crawl(id, p, g) {
    const { job } = this, to = ventTo(job.sim.level, g.id), far = Math.hypot(to.front[0] - p.pos.x, to.front[2] - p.pos.z), long = Math.max(VENT.least, far / VENT.speed) + 0.6;
    p.dig = { x: p.pos.x, z: p.pos.z, tx: to.front[0], tz: to.front[2], time: 0, long, vent: true, warn: false, foe: 0, face: [...to.face], home: [...g.face] };
    const m = job.monsters.find((o) => o.kind === 'stowaway' && ['roam', 'search', 'hunt', 'prowl', 'creep'].includes(o.state));
    if (m && !(job.mood?.calm > 0) && job.rng() < VENT.chance) p.dig.foe = Math.min(long * 0.75, Math.max(0.5 + VENT.warn, long * 0.6));
    job.arsenal.tell('gear', 'vent', ...g.pos);
  }
  inVent(id, p) {
    const { job } = this, d = p.dig; if (!d.foe) return;
    if (!d.warn && d.time > d.foe - VENT.warn) { d.warn = true; job.arsenal.tell('gear', 'skitter', p.pos.x, 0.5, p.pos.z); }
    if (d.time < d.foe) return;
    d.foe = 0; d.warn = false;
    const m = job.monsters.find((o) => o.kind === 'stowaway'); if (!m || ['trapped', 'dazed', 'snared'].includes(m.state)) return;
    const c = job.grid.near(d.tx, d.tz); if (c >= 0) [m.x, m.z] = job.grid.at(c);
    m.be('gloat'); m.target = id; m.field = null; job.harm(id, VENT.hit, m.is.name, { mark: m });
  }

  // The needle on the board slides. Whoever is on the other side now knows a little about you, too.
  ask(g, p) {
    const { job } = this; this.rest(g.id, BOARD.rests); job.arsenal.tell('gear', 'board', ...g.pos);
    const m = job.monsters.filter((o) => o.state !== 'trapped').sort((a, b) => Math.hypot(a.x - p.pos.x, a.z - p.pos.z) - Math.hypot(b.x - p.pos.x, b.z - p.pos.z))[0];
    if (!m) return job.say('The pointer slides to GOODBYE.');
    const dx = m.x - p.pos.x, dz = m.z - p.pos.z, d = Math.hypot(dx, dz);
    job.say(`The pointer spells it out: ${WINDS[(Math.round(Math.atan2(dz, dx) / (Math.PI / 4)) + 8) % 8].toUpperCase()}, ${Math.round(d)} METRES. IT ASKED ABOUT YOU.`);
    if (job.mood?.calm <= 0 && ['roam', 'search'].includes(m.state)) { m.be('roam'); m.goal = job.mood.around(p.pos.x, p.pos.z, 4, BOARD.off); m.field = null; m.rest = 0; m.curious = true; }
  }

  // ---- The ferry ----
  hail(id, p, g) {
    const { job } = this, { view, sim } = job, b = view.boat;
    if (b.at !== g.end) { Object.assign(b, { from: b.at, going: true, t: 0 }); job.arsenal.tell('gear', 'ferrybell', ...g.pos); return; }
    const taken = [...sim.players.values()].filter((o) => o.ride?.kind === 'boat').map((o) => o.ride.seat); let seat = 0; while (taken.includes(seat)) seat++;
    p.ride = { kind: 'boat', seat, from: b.at, going: false, t: 0 }; Object.assign(b, { from: b.at, wait: FERRY.waits });
    job.arsenal.tell('gear', 'charon', ...g.pos); job.say(['“Sit down, sit down. No charge today.”', '“Mind the hands. They only want to say hello.”', '“If you see something you like, just take it.”', '“You are early. Most people are.”'][Math.floor(job.rng() * 4)]);
  }
  ferry(dt) {
    const { job } = this, { view, sim } = job, b = view.boat, { river } = sim.level, riders = [...sim.players.values()].filter((p) => p.ride?.kind === 'boat');
    if (!b.going && b.wait > 0 && (b.wait -= dt) <= 0 && riders.length) { Object.assign(b, { from: b.at, going: true, t: 0 }); for (const p of riders) p.ride.going = true; job.arsenal.tell('gear', 'ferrybell', ...river.from.slice(0, 1), 0, river.from[1]); job.touch(); }
    if (b.going) {
      b.t += dt;
      if (b.t >= ferryTime(boatAt(river, b.from, 0).far) + 0.05) { // everything ashore
        Object.assign(b, { at: 1 - b.from, from: 1 - b.from, going: false, t: 0, wait: 0 });
        const end = b.at ? river.to : river.from, back = b.at ? river.from : river.to, len = flat(end, back), dx = (end[0] - back[0]) / len, dz = (end[1] - back[1]) / len;
        for (const i of view.items) if (i.aboard !== undefined) { const k = i.aboard, u = 0.75 + Math.floor(k / 4) * 0.5, v = ((k % 4) - 1.5) * 0.55; Object.assign(i, { x: end[0] + dx * u - dz * v, y: 0, z: end[1] + dz * u + dx * v }); delete i.aboard; job.bodies.delete(i.id); }
        job.touch();
      }
    }
    const at = boatAt(river, b.from, b.t);
    for (const i of view.items) if (i.aboard !== undefined) { if (i.by) { delete i.aboard; continue; } [i.x, i.y, i.z] = holdAt(at, i.aboard); const o = job.bodies.get(i.id); if (o) { o.x = i.x; o.y = i.y + sizeOf(1); o.z = i.z; o.kept = true; } }
  }
  // Something the river carries off: round and round, until somebody takes it.
  float(i) { const w = this.job.sim.level.river; if (w) this.job.bodies.set(i.id, { x: i.x, y: -0.3, z: i.z, vx: 0, vy: 0, vz: 0, loose: true, still: 0, drift: true, way: Math.max(-1, Math.min(1, 0.72 * (i.id % 2 ? 1 : -1))) }); }
  drift(i, b) { // one step on the water. far: along it, side: across
    const { from, to } = this.job.sim.level.river, len = flat(from, to), dx = (to[0] - from[0]) / len, dz = (to[1] - from[1]) / len;
    let u = (b.x - from[0]) * dx + (b.z - from[1]) * dz + FERRY.drift * TICK_DT, v = (b.x - from[0]) * -dz + (b.z - from[1]) * dx; if (u > len - 0.3) u = 0.3;
    v += (b.way * 1.05 + Math.sin(u * 0.8 + i.id) * 0.16 - v) * 0.02;
    i.x = b.x = from[0] + dx * u - dz * v; i.z = b.z = from[1] + dz * u + dx * v; b.y = i.y = -0.34 + Math.sin(this.job.sim.tick * 0.05 + i.id) * 0.03;
  }

  // ---- Snowballs ----
  throwBall(id, p) {
    if (this.cold.get(id) > this.job.sim.tick) return;
    this.cold.set(id, this.job.sim.tick + SNOWBALL.every * 60);
    const e = eyeOf(p), g = gazeOf(p), v = SNOWBALL.speed * (0.6 + 0.4 * Math.min(1, p.toss / 0.5)), b = { n: ++this.n, by: id, x: e.x + g.x * 0.4, y: e.y - 0.12, z: e.z + g.z * 0.4, vx: g.x * v + p.vel.x * 0.5, vy: g.y * v + 1.6, vz: g.z * v + p.vel.z * 0.5, age: 0 };
    this.balls.push(b); this.job.arsenal.tell('gear', 'ball', b.x, b.y, b.z, b.vx, b.vy, b.vz, id);
  }
  stepBalls(dt) {
    const { job } = this, { sim } = job;
    for (const b of this.balls) {
      const v = Math.hypot(b.vx, b.vy, b.vz), dir = { x: b.vx / v, y: b.vy / v, z: b.vz / v }, far = v * dt; b.age += dt;
      const near = (x, y, z, tall, fat) => Math.hypot(b.x - x, b.z - z) < fat && b.y > y - 0.1 && b.y < y + tall + 0.1;
      const m = job.monsters.find((o) => o.state !== 'trapped' && near(o.x, o.y, o.z, o.is.tall, 0.7)), f = !m && [...sim.players].find(([k, q]) => k !== b.by && q.hide < 0 && !q.dig && near(q.pos.x, q.pos.y, q.pos.z, 1.6, 0.5));
      if (m) { if (!['dazed', 'snared'].includes(m.state)) { m.zapped = Math.max(m.zapped, SNOWBALL.slows); m.shoveX = (m.shoveX || 0) + dir.x * 2; m.shoveZ = (m.shoveZ || 0) + dir.z * 2; } job.mood?.wake(); if (['roam', 'search'].includes(m.state)) { const p = sim.players.get(b.by); if (p) { m.goal = [p.pos.x, p.pos.z]; m.field = null; m.rest = 0; m.curious = true; } } }
      if (f) job.arsenal.fling(f[1], dir.x * SNOWBALL.shove * 2, 1.2, dir.z * SNOWBALL.shove * 2);
      b.done = !!m || !!f || b.age > 4 || sim.ray(b, dir, far + 0.06) < far + 0.05;
      if (b.done) { job.arsenal.tell('gear', 'splat', b.x, b.y, b.z, m ? 1 : f ? 2 : 0); continue; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vy -= SNOWBALL.fall * dt;
    }
    if (this.balls.some((b) => b.done)) this.balls = this.balls.filter((b) => !b.done);
  }

  // ---- Lava ----
  // Pushed over the edge, or led there at a run: nothing comes back out of that.
  burn(m, pit) {
    const { job } = this, { view } = job; job.monsters = job.monsters.filter((o) => o !== m);
    if (m.pin) job.leave('nail', m.x, 0.02, m.z);
    view.traps = view.traps.filter((t) => t.who !== m.id);
    const c = job.grid.near(m.x, m.z), [x, z] = c >= 0 ? job.grid.at(c) : [m.x, m.z];
    this.put('cinder', MONSTERS[m.kind].value * [1, 1.25, 1.5][view.stage.danger - 1] * LAVA.left, x, 0.02, z);
    job.arsenal.tell('gear', 'burn', (pit.x0 + pit.x1) / 2, 0, (pit.z0 + pit.z1) / 2); job.mood?.wake();
    job.say(`${m.is.name} went into the lava. Something of it floated back up.`);
  }

  step() {
    const { job } = this, { view, sim } = job, { level } = sim, dt = TICK_DT;
    for (const c of this.clocks) if ((c.left -= dt) <= 0) c.what();
    if (this.clocks.some((c) => c.left <= 0)) this.clocks = this.clocks.filter((c) => c.left > 0);
    for (const g of level.gear || []) {
      if (g.kind !== 'drip') continue;
      const s = view.gear[g.id], p = s.by && sim.players.get(s.by); if (!s.by) continue;
      const crew = view.crew[s.by], most = job.healthMost();
      if (!p || p.out > 0 || p.hide >= 0 || Math.hypot(p.pos.x - g.pos[0], p.pos.z - g.pos[2]) > DRIP.reach + 0.6 || s.left <= 0 || p.health >= most) { s.by = 0; s.left = Math.max(0, s.left); job.touch(); continue; }
      const n = Math.min(DRIP.rate * dt, s.left, most - p.health); s.left -= n; p.health += n; if (crew) crew.wound = Math.max(0, (crew.wound || 0) - n);
    }
    if (this.balls.length) this.stepBalls(dt);
    if (this.blaze > 0) { this.blaze -= dt; for (const m of job.monsters) if (!['trapped', 'dazed', 'snared', 'flee', 'reach'].includes(m.state)) { m.be('flee'); m.goal = null; m.target = null; m.sees = false; m.bare = true; } }
    if (level.pits?.length) this.stepPits(dt);
    if (view.boat) this.ferry(dt);
    for (const [id, p] of sim.players) {
      if (p.dig?.vent) this.inVent(id, p);
      if (p.sled && (p.out > 0 || p.hitTick === sim.tick)) this.loseSled(p); // knocked off it
    }
  }
  loseSled(p) { this.gear(p.sled - 1).taken = false; p.sled = 0; this.job.touch(); }
  stepPits(dt) {
    const { job } = this, { sim } = job, { level } = sim;
    for (const m of [...job.monsters]) {
      if (m.state === 'trapped' || m.y < -5) continue;
      const vx = (m.shoveX || 0) - (m.state === 'charge' ? Math.sin(m.dir) * m.speed : 0), vz = (m.shoveZ || 0) - (m.state === 'charge' ? Math.cos(m.dir) * m.speed : 0); if (Math.hypot(vx, vz) < 2.5) continue;
      const v = Math.hypot(vx, vz), pit = pitAt(level, m.x + (vx / v) * 0.5, m.z + (vz / v) * 0.5, 0.12); if (pit?.kind === 'lava') this.burn(m, pit);
    }
    this.wet -= dt; const bite = this.wet <= 0; if (bite) this.wet = WATER.every;
    for (const [id, p] of sim.players) {
      if (p.out > 0 || p.ride || p.dig || p.pos.y > -0.2) continue;
      const pit = pitAt(level, p.pos.x, p.pos.z, 0.05); if (!pit) continue;
      if (pit.kind === 'lava') { job.arsenal.tell('gear', 'burn', p.pos.x, 0, p.pos.z); job.harm(id, 9999, 'The lava'); } else if (bite) { job.harm(id, WATER.hurts, 'The river'); job.arsenal.tell('gear', 'hands', p.pos.x, 0, p.pos.z); }
    }
  }
  // Where a thing that fell ended up, if that was a hole. True if it is gone or afloat.
  sunk(i, b) {
    const pit = b.y < -0.12 && pitAt(this.job.sim.level, b.x, b.z); if (!pit) return false;
    if (pit.kind === 'water') { this.float(i); this.job.touch(); return true; }
    this.job.arsenal.tell('gear', 'burn', b.x, 0, b.z); this.job.bodies.delete(i.id);
    if (i.value) { this.job.view.items = this.job.view.items.filter((o) => o !== i); this.job.say('That was worth something.'); } else { const [x, y, z] = this.job.sim.level.spawn; Object.assign(i, { x, y, z }); } // an artifact always comes back
    this.job.touch(); return true;
  }
}
