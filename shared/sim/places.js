// What is special about each place: things to use that are nowhere else, good and bad.
//   hospital      any wound stays open; only an IV drip closes it     museum   break the glass: bones, and noise
//   arcade        cameras, a vault, shutters, power (cameras.js)      fair     the wheel (rides.js)
//   spaceship     vents, sometimes with somebody in them              snow     sleds, and piles to scoop snowballs from
//   underworld    lava, and a ferry right round it                     house    a board that knows where it is
//   tunnels       a breaker: light                                    theatre  the desk that puts her off the air
//   graveyard     a bell                                              building site: only its second floor
// view.gear[id] is what everybody knows about one of them: { broken, left, by, rest, taken }.
import { TICK_DT } from '../constants/game.js';
import { MONSTERS } from '../constants/goods.js';
import { BELL, BOARD, BREAKER, BUGS, DESK, DRIP, FERRY, LAVA, SNOWBALL, VENT } from '../constants/places.js';
import { CHARON, TALK, firstOf } from '../constants/charon.js';
import { sizeOf } from './carry.js';
import { ashore, boatAt, holdAt, lowest, nextStop, overBoat, riverAt, riverNear } from './rides.js';
import { eyeOf, gazeOf } from './math.js';
import { Cameras, offerVault } from './cameras.js';
import { OUT, hear } from './monsters.js';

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
    else if (g.kind === 'cams') { const by = view.desk?.sit[level.eyes.desks.findIndex((d) => d.gear.id === g.id)]; put(by ? 'Somebody is watching' : held ? 'Your hands are full' : 'Sit down at the cameras', !by && !held, g.pos, 2.6); }
    else if (g.kind === 'vault') offerVault(level, view, g, offer);
    else if (g.kind === 'fuse') put(view.desk?.out ? 'Switch the power back on' : 'The fuse box. The power is on', !!view.desk?.out);
    else if (g.kind === 'vent') { const to = ventTo(level, g.id); put(held ? 'Your hands are full' : `Crawl through to ${nameOf(level, to)}`, !held); }
    else if (g.kind === 'sled') { if (!s.taken) put(p.sled ? 'You have a sled' : 'Take the sled. Run, then hold C', !p.sled, [g.pos[0], g.pos[1] + 0.35, g.pos[2]]); }
    else if (g.kind === 'pile') { const n = p.snow || 0; put(n >= SNOWBALL.most ? 'Your pockets are full of snow' : `Scoop snowballs (${n} of ${SNOWBALL.most})`, n < SNOWBALL.most && !held, [g.pos[0], g.pos[1] + 0.1, g.pos[2]], undefined, 0.8); }
    else if (g.kind === 'wheel') { const a = lowest(sim), at = [g.pos[0], 1, g.pos[2]]; if (p.pos.y < 1) offer(at, 1.7, () => ({ id: `wheel:${g.id}`, label: held ? 'Hold on with both hands: put that down' : 'Climb aboard', able: !held, a }), 3.4); }
    else if (g.kind === 'dock' && view.boat) { const here = view.boat.at === g.end; const riders = view.boat.riders > 0, full = riders && view.boat.riders >= FERRY.seats.length; put(view.boat.going ? 'Charon is on the river' : here ? (held ? 'Your hands are full' : full ? 'The boat is full' : 'Ask Charon for a ride') : riders ? 'Charon is coming round' : 'Ring for the boat', !view.boat.going && (here ? !held && !full : !riders), [g.pos[0], 1.1, g.pos[2]], 3.1, 1.3); }
    else if (g.kind === 'breaker') put(s.rest ? 'The fuse is cooling down' : 'Throw the breaker', !s.rest);
    else if (g.kind === 'desk') put(s.rest ? 'The transmitter is warming up' : 'Take the station off the air', !s.rest);
    else if (g.kind === 'board') put(s.rest ? 'It does not answer' : 'Ask where it is', !s.rest, g.pos, 3);
    else if (g.kind === 'bell') put(s.rest ? 'Still ringing' : 'Pull the rope', !s.rest);
  }
}
// And while you are on or in one of them, nothing else counts. undefined: you are not.
export function offerRide(sim, p, held) {
  if (p.dig) return p.dig.warn ? { id: 'backout', label: 'Something is in here. Turn back!', able: true } : null;
  if (p.ride?.kind === 'desk') return { id: 'getup', label: 'Get up', able: true };
  if (p.ride?.kind === 'seat') return { id: 'hop', key: 'Space', label: 'Get up', able: true };
  if (p.ride?.kind === 'wheel') return { id: 'hop', key: 'Space', label: p.pos.y > 3.1 ? 'Jump to the second floor' : 'Hop off', able: true };
  if (p.ride && held) return { id: 'boatload', label: 'Put it in the boat', able: true };
  if (p.ride && !p.ride.going) return { id: 'hop', key: 'Space', label: 'Get out here, or stay for the next landing', able: true };
  return undefined;
}

export class Places {
  constructor(job) {
    const { level } = job.sim; this.job = job; this.balls = []; this.n = 0; this.cold = new Map(); 
    const { view } = job; view.gear = {}; view.boat = level.river ? { at: 0, from: 0, to: 1, going: false, quick: false, t: 0, wait: 0, riders: 0 } : null; this.talk = { rest: 0, again: {}, last: {}, idle: 20, ride: 4 };
    for (const g of level.gear || []) if (g.kind === 'drip') view.gear[g.id] = { left: DRIP.holds, by: 0 };
    this.clocks = []; delete view.desk; this.cams = level.eyes ? new Cameras(job) : null;
  }
  gear(id) { return this.job.view.gear[id] ||= {}; }
  of(kind) { return (this.job.sim.level.gear || []).filter((g) => g.kind === kind); }
  after(secs, what) { this.clocks.push({ left: secs, what }); }
  rest(id, secs) { this.gear(id).rest = true; this.after(secs, () => { this.gear(id).rest = false; this.job.touch(); }); }

  // A noise from something of the place's own.
  lure(x, z, far, by = 0) { this.job.noise(x, 0.6, z, far, by); }
  put(kind, value, x, y, z, more) { const i = this.job.leave(kind, x, y, z); return Object.assign(i, { value: Math.max(10, Math.round(value / 10) * 10) }, more); }

  // E. Returns true if it was one of ours.
  use(id, p, what, arg, t) {
    const { job } = this, { view, sim } = job, { level } = sim, g = level.gear?.[Number(arg)], s = g && this.gear(g.id), tell = (...e) => job.arsenal.tell(...e);
    if (what === 'backout') { const d = p.dig; p.dig = { ...d, x: d.tx, z: d.tz, tx: d.x, tz: d.z, time: d.long - d.time, warn: false, foe: 0, face: d.home, home: d.face }; tell('gear', 'ventback', p.pos.x, 0.5, p.pos.z); return true; }
    if (what === 'boatload') { const item = view.items.find((i) => i.by === id), used = view.items.map((i) => i.aboard); let k = 0; while (used.includes(k)) k++; if (k >= FERRY.keeps) { job.say('The boat is full.'); return true; } job.letGo(id); item.aboard = k; job.touch(); return true; }
    if (!g || g.kind !== what) return false;
    if (['cams', 'vault', 'fuse'].includes(what)) { if (what === 'cams') this.cams.sit(id, p, g); else if (what === 'vault') this.cams.press(t.k, g); else this.cams.restart(g); job.touch(); return true; }
    if (what === 'drip') s.by = s.by === id ? 0 : id;
    else if (what === 'bugs') this.smash(g);
    else if (what === 'vent') this.crawl(id, p, g);
    else if (what === 'pile') { p.snow = Math.min(SNOWBALL.most, p.snow + SNOWBALL.scoop); tell('scoop', 'snow', ...g.pos, id); job.arsenal.loud(...g.pos, 4, id); }
    else if (what === 'sled') { s.taken = true; p.sled = g.id + 1; } else if (what === 'wheel') {
      const others = [...sim.players.values()].filter((o) => o !== p && o.ride?.kind === 'wheel' && Math.abs(Math.cos(o.ride.a - t.a) - 1) < 0.01).length;
      p.ride = { kind: 'wheel', a: t.a, side: others ? 0.3 : -0.3 }; job.letGo(id); tell('gear', 'wheel', ...g.pos);
    } else if (what === 'dock') this.hail(id, p, g);
    else if (what === 'breaker') {
      this.rest(g.id, BREAKER.rests); tell('gear', 'breaker', ...g.pos); job.say('Every lamp in the tunnels comes on.'); job.mood?.wake();
      this.blaze = BREAKER.on;
    } else if (what === 'desk') {
      this.rest(g.id, DESK.rests); tell('gear', 'desk', ...g.pos); job.say('Off the air. She has nowhere to come out.');
      for (const m of job.monsters) if (m.is.airs === true) { if (['aired', 'tune'].includes(m.state)) { m.be('aired'); m.wait = DESK.off; } else if (!OUT.includes(m.state)) { m.be('flee'); m.goal = null; m.target = null; } }
    } else if (what === 'board') this.ask(g, p);
    else if (what === 'bell') { this.rest(g.id, BELL.rests); tell('gear', 'bell', ...g.pos); job.mood?.wake(); this.lure(g.front[0], g.front[2], 999); job.say('Everything out there heard that.'); }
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
    if (m && job.rng() < VENT.chance) p.dig.foe = Math.min(long * 0.75, Math.max(0.5 + VENT.warn, long * 0.6));
    job.arsenal.tell('gear', 'vent', ...g.pos); this.lure(g.pos[0], g.pos[2], 8, id);
  }
  inVent(id, p) {
    const { job } = this, d = p.dig; if (!d.foe) return;
    if (!d.warn && d.time > d.foe - VENT.warn) { d.warn = true; job.arsenal.tell('gear', 'skitter', p.pos.x, 0.5, p.pos.z); }
    if (d.time < d.foe) return;
    d.foe = 0; d.warn = false;
    const m = job.monsters.find((o) => o.kind === 'stowaway'); if (!m || OUT.includes(m.state)) return;
    const c = job.grid.near(d.tx, d.tz); if (c >= 0) [m.x, m.z] = job.grid.at(c);
    m.be('gloat'); m.target = id; job.harm(id, VENT.hit, m.is.name, { mark: m });
  }

  // The needle on the board slides. Whoever is on the other side now knows a little about you, too.
  ask(g, p) {
    const { job } = this; this.rest(g.id, BOARD.rests); job.arsenal.tell('gear', 'board', ...g.pos);
    const m = job.monsters.filter((o) => o.state !== 'trapped').sort((a, b) => Math.hypot(a.x - p.pos.x, a.z - p.pos.z) - Math.hypot(b.x - p.pos.x, b.z - p.pos.z))[0];
    if (!m) return job.say('The pointer slides to GOODBYE.');
    const dx = m.x - p.pos.x, dz = m.z - p.pos.z, d = Math.hypot(dx, dz);
    job.say(`The pointer spells it out: ${WINDS[(Math.round(Math.atan2(dz, dx) / (Math.PI / 4)) + 8) % 8].toUpperCase()}, ${Math.round(d)} METRES. IT ASKED ABOUT YOU.`);
    if (['roam', 'search'].includes(m.state)) { m.be('roam'); m.goal = job.mood.around(p.pos.x, p.pos.z, 4, BOARD.off); m.rest = 0; m.curious = true; }
  }

  // ---- The ferry ----
  // Round the building and never back: at every landing he waits a moment, and whoever is aboard
  // gets out or stays for the next one. With nobody aboard he waits where he is until somebody rings.
  hail(id, p, g) {
    const { job } = this, { view } = job, b = view.boat; if (b.going) return;
    if (b.at !== g.end) { if (this.aboard().length) return; Object.assign(b, { from: b.at, to: g.end, going: true, quick: true, t: 0 }); job.arsenal.tell('gear', 'ferrybell', ...g.pos); this.speak('coming', g.pos); return; }
    this.board(p);
  }
  // In you go: from the landing, or by jumping (stepPits), and then he may be on his way already.
  board(p) {
    const { job } = this, b = job.view.boat, taken = this.aboard().map((o) => o.ride.seat); let seat = 0; while (taken.includes(seat)) seat++;
    if (seat >= FERRY.seats.length) return false;
    if (!taken.length && !b.going) Object.assign(b, { from: b.at, to: nextStop(job.sim.level.river, b.at), quick: false, t: 0 });
    p.ride = b.going ? { kind: 'boat', seat, from: b.from, to: b.to, quick: b.quick, going: true, t: b.t } : { kind: 'boat', seat, from: b.at, going: false, t: 0 };
    b.wait = Math.max(b.wait, FERRY.waits); b.riders = taken.length + 1; job.touch(); this.speak('greet'); return true;
  }
  aboard() { return [...this.job.sim.players.values()].filter((p) => p.ride?.kind === 'boat'); }
  ferry(dt) {
    const { job } = this, { view, sim } = job, b = view.boat, { river } = sim.level, riders = this.aboard();
    if (riders.length !== b.riders) { if (riders.length < b.riders && !b.going) { this.speak('leave'); if (!riders.length) this.unload(b.at); } b.riders = riders.length; job.touch(); }
    if (!b.going && riders.length && (b.wait -= dt) <= 0) { // off again
      Object.assign(b, { from: b.at, to: nextStop(river, b.at), going: true, quick: false, t: 0 }); for (const p of riders) p.ride = { ...p.ride, from: b.at, going: true, t: 0 };
      const bow = riverAt(river, river.stops[b.at]); job.arsenal.tell('gear', 'ferrybell', bow.x, 0, bow.z); this.talk.ride = this.speak('depart') ? 60 : 2; this.talk.hands = 3; job.touch();
    }
    if (b.going) {
      b.t += dt;
      if (b.t >= boatAt(river, b).long + 0.05) {
        Object.assign(b, { at: b.to, from: b.to, to: nextStop(river, b.to), going: false, quick: false, t: 0, wait: FERRY.stays });
        if (riders.length) this.speak('arrive'); else this.unload(b.at);
        job.touch();
      }
    }
    const at = boatAt(river, b);
    for (const i of view.items) if (i.aboard !== undefined) { if (i.by) { delete i.aboard; continue; } [i.x, i.y, i.z] = holdAt(at, i.aboard); const o = job.bodies.get(i.id); if (o) { o.x = i.x; o.y = i.y + sizeOf(1); o.z = i.z; o.kept = true; } }
    if (b.going && riders.length && (this.talk.hands -= dt) < 0) { this.talk.hands = 3.5 + job.rng() * 4; job.arsenal.tell('gear', 'hands', at.x - at.dz * 1.1, -0.3, at.z + at.dx * 1.1); } // one of them had hold of the side
    this.chat(dt, at, riders);
  }
  // What was in the boat goes ashore where its last passenger got out.
  unload(stop) {
    const { job } = this, { river } = job.sim.level;
    for (const i of job.view.items) if (i.aboard !== undefined) { const k = i.aboard, o = ashore(river, stop, k % 4); Object.assign(i, { x: o.x + (o.x - riverAt(river, river.stops[stop]).x) * 0.12 * Math.floor(k / 4), y: 0, z: o.z + (o.z - riverAt(river, river.stops[stop]).z) * 0.12 * Math.floor(k / 4) }); delete i.aboard; job.bodies.delete(i.id); }
  }
  // Charon says something of this kind, if he has not just spoken. at: who for, when that is not whoever is by the boat.
  speak(kind, at) {
    const { job, talk } = this, { view } = job, b = view.boat, list = CHARON[kind]; if (!b || talk.rest > 0 || talk.again[kind] > 0) return false;
    let k = Math.floor(job.rng() * list.length); if (list.length > 1 && k === talk.last[kind]) k = (k + 1) % list.length; talk.last[kind] = k;
    const c = boatAt(job.sim.level.river, b), from = at || [c.x, 1.6, c.z]; talk.rest = TALK.gap; talk.again[kind] = TALK.again[kind]; talk.idle = TALK.again.idle * (0.8 + job.rng() * 0.6);
    job.arsenal.tell('gear', 'charon', from[0], 1.6, from[2], firstOf(kind) + k); job.say(`“${list[k]}”`, [from[0], from[2], TALK.near]);
    return true;
  }
  // What he remarks on by himself: whoever is near, whatever is behind them.
  chat(dt, at, riders) {
    const { job, talk } = this, { sim } = job; talk.rest -= dt; for (const k in talk.again) talk.again[k] -= dt;
    if (talk.rest > 0) return;
    const there = [...sim.players.values()].filter((p) => !(p.out > 0) && p.hide < 0 && Math.hypot(p.pos.x - at.x, p.pos.z - at.z) < TALK.close); if (!there.length) return;
    if (!riders.length && !job.view.boat.going && job.monsters.some((m) => ['hunt', 'charge'].includes(m.state) && there.some((p) => Math.hypot(p.pos.x - m.x, p.pos.z - m.z) < 12))) { this.speak('monster'); return; }
    if (job.view.boat.going && riders.length) { if ((talk.ride -= dt) < 0) { talk.ride = 60; this.speak('ride'); } } else if (!riders.length && (talk.idle -= dt) < 0) this.speak('idle');
  }
  // Something the river carries off: round and round, until somebody takes it.
  float(i) { const w = this.job.sim.level.river; if (w) this.job.bodies.set(i.id, { x: i.x, y: -0.3, z: i.z, vx: 0, vy: 0, vz: 0, loose: true, still: 0, drift: true, way: 0.62 * (i.id % 2 ? 1 : -1) }); }
  drift(i, b) { // one step on the river. u: along it, v: across
    const { river } = this.job.sim.level; b.u = (b.u ?? riverNear(river, b.x, b.z)) + FERRY.drift * TICK_DT;
    const c = riverAt(river, b.u), now = (b.x - c.x) * -c.dz + (b.z - c.z) * c.dx; b.v = b.v ?? now;
    b.v += (b.way + Math.sin(b.u * 0.8 + i.id) * 0.16 - b.v) * 0.02;
    i.x = b.x = c.x - c.dz * b.v; i.z = b.z = c.z + c.dx * b.v; b.y = i.y = -0.34 + Math.sin(this.job.sim.tick * 0.05 + i.id) * 0.03;
  }

  // ---- Snowballs ----
  throwBall(id, p) {
    if (this.cold.get(id) > this.job.sim.tick) return;
    this.cold.set(id, this.job.sim.tick + SNOWBALL.every * 60); p.snow--;
    const e = eyeOf(p), g = gazeOf(p), v = SNOWBALL.speed * (0.6 + 0.4 * Math.min(1, p.toss / 0.5)), b = { n: ++this.n, by: id, x: e.x + g.x * 0.4, y: e.y - 0.12, z: e.z + g.z * 0.4, vx: g.x * v + p.vel.x * 0.5, vy: g.y * v + 1.6, vz: g.z * v + p.vel.z * 0.5, age: 0 };
    this.balls.push(b); this.job.arsenal.tell('gear', 'ball', b.x, b.y, b.z, b.vx, b.vy, b.vz, id);
  }
  stepBalls(dt) {
    const { job } = this, { sim } = job;
    for (const b of this.balls) {
      const v = Math.hypot(b.vx, b.vy, b.vz), dir = { x: b.vx / v, y: b.vy / v, z: b.vz / v }, far = v * dt; b.age += dt;
      const near = (x, y, z, tall, fat) => Math.hypot(b.x - x, b.z - z) < fat && b.y > y - 0.1 && b.y < y + tall + 0.1;
      const m = job.monsters.find((o) => o.state !== 'trapped' && !o.ghost && near(o.x, o.y, o.z, o.is.tall, 0.7)), f = !m && [...sim.players].find(([k, q]) => k !== b.by && q.hide < 0 && !q.dig && near(q.pos.x, q.pos.y, q.pos.z, 1.6, 0.5));
      if (m) { if (!OUT.includes(m.state)) { m.zapped = Math.max(m.zapped, SNOWBALL.slows); m.shoveX = (m.shoveX || 0) + dir.x * 2; m.shoveZ = (m.shoveZ || 0) + dir.z * 2; } job.mood?.wake(); const p = sim.players.get(b.by); if (p) hear(m, job, p.pos.x, p.pos.z, 99, b.by); }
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
    this.cams?.step();
    if (this.balls.length) this.stepBalls(dt);
    if (this.blaze > 0) { this.blaze -= dt; for (const m of job.monsters) if (![...OUT, 'flee', 'reach'].includes(m.state)) { m.be('flee'); m.goal = null; m.target = null; m.sees = false; m.bare = true; } }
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
      const v = Math.hypot(vx, vz), pit = pitAt(level, m.x + (vx / v) * 0.5, m.z + (vz / v) * 0.5, 0.12); if (pit?.kind === 'lava' || pit?.open) this.burn(m, pit);
    }
    const boat = job.view.boat && boatAt(level.river, job.view.boat);
    for (const [id, p] of sim.players) {
      if (p.out > 0 || p.ride || p.dig) continue;
      if (boat && p.pos.y < 0.3 && p.vel.y <= 0 && !p.grounded && overBoat(boat, p.pos.x, p.pos.z) && pitAt(level, p.pos.x, p.pos.z, 0.05) && this.board(p)) continue; // you jumped, and he caught you
      if (p.pos.y > -0.2) continue;
      const pit = pitAt(level, p.pos.x, p.pos.z, 0.05); if (!pit) continue;
      // The Styx looks like lava, so it is lava: the same end, whichever you fall into.
      job.arsenal.tell('gear', 'burn', p.pos.x, 0, p.pos.z); job.harm(id, 9999, pit.kind === 'styx' ? 'The Styx' : 'The lava'); if (pit.kind === 'styx') { const at = [p.pos.x, 0, p.pos.z]; this.after(Math.max(2.6, this.talk.rest + 0.1), () => this.speak('fallen', at)); } // when the bill has been read
    }
  }
  // Where a thing that fell ended up, if that was a hole. True if it is gone or afloat.
  sunk(i, b) {
    const pit = b.y < -0.12 && pitAt(this.job.sim.level, b.x, b.z); if (!pit) return false;
    if (pit.kind === 'styx') { this.float(i); this.job.touch(); return true; }
    this.job.arsenal.tell('gear', 'burn', b.x, 0, b.z); this.job.bodies.delete(i.id);
    if (i.value) { this.job.view.items = this.job.view.items.filter((o) => o !== i); this.job.say('That was worth something.'); } else { const [x, y, z] = this.job.sim.level.spawn; Object.assign(i, { x, y, z }); } // an artifact always comes back
    this.job.touch(); return true;
  }
}
