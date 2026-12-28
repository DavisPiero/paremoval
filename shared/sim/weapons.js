// What happens when you pull the trigger. `trigger` is one player's side of it and runs in your
// browser too, so a shot never waits for the server. Arsenal is the rest: things in flight,
// what they hit, and what artifacts do. It belongs to the job.
import { PLAYER, TICK_DT } from '../constants/game.js';
import { ARMS, FOAM, GUNS, PIN, RELICS, TASER, tightOf } from '../constants/weapons.js';
import { rayLeaves } from './doors.js';
import { clearLine } from './interact.js';
import { Foam } from './foam.js';
import { eyeOf, gazeOf, seededRandom } from './math.js';
import { Mines } from './mines.js';
import { fits } from './player-move.js';
import { TOUGH } from '../constants/horror.js';
import { exposed, fall, hurting, stun } from './monsters.js';

export const holding = (bag, slot) => bag?.[slot] || null;

// Where each bolt of a shot goes. aimed: closer together. The same for everyone who knows the shot's number.
export function spread(kind, dir, seed, aimed = false) {
  const { bolts = 1 } = ARMS[kind], wide = (ARMS[kind].wide || 0) * (aimed ? tightOf(kind) : 1);
  if (!wide) return [dir];
  const rng = seededRandom((seed * 7919 + 13) >>> 0), flat = Math.hypot(dir.x, dir.z) || 1e-3, rx = -dir.z / flat, rz = dir.x / flat; // right of the way it goes
  const ux = -rz * dir.y, uy = rz * dir.x - rx * dir.z, uz = rx * dir.y;
  return Array.from({ length: bolts }, (_, i) => {
    // The first bolt of a shotgun goes straight; the rest make a ring that never looks the same.
    const a = rng() * 6.283, r = bolts > 1 ? (i ? wide * (0.35 + 0.65 * Math.sqrt(rng())) : 0) : wide * Math.sqrt(rng());
    const c = Math.cos(a) * r, s = Math.sin(a) * r, v = { x: dir.x + rx * c + ux * s, y: dir.y + uy * s, z: dir.z + rz * c + uz * s }, l = Math.hypot(v.x, v.y, v.z);
    return { x: v.x / l, y: v.y / l, z: v.z / l };
  });
}

// One step of one player's trigger finger. Changes only p, so it can be replayed. Returns the
// kind that went off, or null. most: battery when full. fill: battery a second.
export function trigger(p, input, bag, most, fill, allowed) {
  const dt = TICK_DT, kind = holding(bag, input.slot), arm = ARMS[kind];
  if (kind !== p.arm) { p.arm = kind; p.wait = Math.max(p.wait, 0.18); p.spin = 0; p.flat = false; } // it takes a moment to get it out
  p.wait = Math.max(0, p.wait - dt);
  p.rest = Math.max(0, p.rest - dt); p.charge = Math.max(0, p.charge - dt);
  if (p.masked > 0) { p.masked = Math.max(0, p.masked - dt); if (!p.masked || kind !== 'mask') { p.masked = 0; p.rest = RELICS.mask.rests; } }
  const able = allowed && arm && p.hide < 0 && !(p.out > 0) && !p.dig && p.mode !== 'climb', gun = GUNS[kind], want = able && input.fire && !p.flat;
  if (!input.fire) p.flat = false;
  if (gun?.spin) p.spin = Math.max(0, Math.min(1, p.spin + (want && p.battery > 0 ? dt / gun.spin : -dt / 0.5))); else p.spin = 0;
  p.zapping = !!(want && (gun ? (gun.charge ? !p.charge : p.battery > 0) : kind !== 'mask' && kind !== 'borer'));
  p.dragging = gun?.slow && p.zapping ? gun.slow : 1;
  let fired = null;
  if (want && !p.wait && (!gun?.spin || p.spin >= 1)) {
    if (gun) {
      if (gun.charge) { if (!p.charge) { p.charge = gun.charge; fired = kind; } p.flat = true; } else if (p.battery >= gun.cost) { p.battery -= gun.cost; fired = kind; } else { p.flat = true; p.zapping = false; } // let go of the button before it fires again
    } else if (kind === 'mask') { // on, or off
      if (p.masked) { p.masked = 0; p.rest = RELICS.mask.rests; } else if (!p.rest) p.masked = RELICS.mask.wears;
      p.flat = true; fired = p.masked ? 'mask' : null;
    } else if (kind !== 'borer') fired = kind; // the drill is worked from its map
    if (fired) p.wait = arm.every;
  }
  if (!p.zapping) p.battery = Math.min(most, p.battery + fill * dt);
  if (fired && arm.kick) { // it throws you the other way, once your feet can't stop it
    const g = gazeOf(p);
    if (!p.grounded || g.y < -0.75) {
      p.vel.x -= g.x * arm.kick; p.vel.z -= g.z * arm.kick;
      if (g.y < -0.3) { p.vel.y = Math.max(p.vel.y, 0) - g.y * arm.kick; p.grounded = false; p.sinceGrounded = 99; }
    }
  }
  p.noise = fired ? arm.loud : Math.max(0, (p.noise || 0) - 40 * dt);
  return fired;
}

// How far along a to b (m) something this close to a monster's middle line touches it. Infinity: it doesn't.
function meets(m, a, d, far, fat) {
  const r = (m.is.heavy ? 0.62 : 0.45) + fat, x = m.x - a.x, z = m.z - a.z, flat2 = d.x * d.x + d.z * d.z;
  const t = Math.max(0, Math.min(far, flat2 > 1e-6 ? (x * d.x + z * d.z) / flat2 : 0)), y = a.y + d.y * t;
  if (Math.hypot(x - d.x * t, z - d.z * t) > r || y < m.y - fat || y > m.y + m.is.tall + fat) return Infinity;
  return Math.max(0, t - r * 0.7);
}

export class Arsenal {
  constructor(job) { this.job = job; this.flying = []; this.blows = []; this.next = 0; this.news = []; this.foam = new Foam(job); this.mines = new Mines(job); }
  // What the picture and the sound need to hear about: [what, ...]. Emptied by whoever passes it on.
  tell(...e) { this.news.push(e); if (this.news.length > 200) this.news.shift(); }

  // Something the building hears. (job.noise, or a plain lure where there is none.)
  loud(x, y, z, far, by) { const { job } = this; if (job.noise) job.noise(x, y, z, far, by); else job.places?.lure(x, z, far, 2); }

  fire(id, p, kind) {
    const { job } = this, g = gazeOf(p), eye = eyeOf(p), n = ++this.next, arm = ARMS[kind];
    if (kind === 'mask') return this.tell('mask', id);
    if (kind === 'launcher') {
      const me = job.view.crew[id];
      if (!me.traps) { job.say('No traps left to fire. Pick one up.'); return; }
      me.traps--; job.touch();
    }
    if (arm.reach) { this.tell('swing', id, kind); this.blows.push({ id, kind, left: arm.lands }); return; } // it comes down a moment later, wherever you look by then
    this.tell('shot', id, kind, n, eye, g, p.aimed ? 1 : 0);
    if (kind === 'nail') job.spend(id, 'nail');
    spread(kind, g, n, p.aimed).forEach((d) => this.flying.push({ n, kind, by: id, x: eye.x, y: eye.y, z: eye.z, dx: d.x, dy: d.y, dz: d.z, gone: 0 }));
  }

  // Bone and hammer: whatever is in front of you and close.
  swing(id, p, kind, eye, g) {
    const { job } = this, { sim } = job, arm = RELICS[kind]; let hit = null;
    this.foam.shot(eye.x + g.x, eye.y + g.y, eye.z + g.z, 40);
    const inFront = (x, y, z) => { const d = Math.hypot(x - eye.x, y - eye.y, z - eye.z) || 1e-3; return d < arm.reach + 0.4 && ((x - eye.x) * g.x + (y - eye.y) * g.y + (z - eye.z) * g.z) / d > 0.6 && clearLine(sim, eye, { x, y, z }, 0.3); };
    for (const m of job.monsters) {
      const y = Math.max(m.y + 0.3, Math.min(m.y + m.is.tall * 0.9, eye.y + g.y * 1.4));
      if (!inFront(m.x, y, m.z)) continue;
      hit = [m.x, y, m.z];
      this.hurt(m, arm.hurt, id, g.x * arm.shove, g.z * arm.shove);
      if (arm.deaf && m.state !== 'trapped') { m.deaf = arm.deaf; if (!['dazed', 'fake', 'snared'].includes(m.state)) { m.be('reel'); m.target = id; m.reelFor = 2.6; } }
    }
    for (const [k, f] of sim.players) if (k !== id && inFront(f.pos.x, f.pos.y + 0.8, f.pos.z)) { this.fling(f, g.x * arm.shove * 1.3, 3.4, g.z * arm.shove * 1.3); hit ||= [f.pos.x, f.pos.y + 1, f.pos.z]; }
    if (!hit) { // nothing alive: the wall, the floor, the furniture
      const far = sim.ray(eye, g, arm.reach); if (far < arm.reach - 0.01) hit = [eye.x + g.x * far, eye.y + g.y * far, eye.z + g.z * far];
    }
    if (!hit) return;
    this.tell('thump', kind, ...hit); job.places.struck(...hit);
    if (arm.wave) this.wave(id, arm, ...hit);
  }
  // The blast of the hammer rolls out over the floor.
  wave(id, arm, x, y, z) {
    const { job } = this;
    for (const m of job.monsters) {
      const dx = m.x - x, dz = m.z - z, d = Math.hypot(dx, dz) || 1e-3; if (d > arm.wave || Math.abs(m.y - y) > 2.5 || m.deaf > arm.deaf - 0.1 || !clearLine(job.sim, { x, y: y + 0.4, z }, { x: m.x, y: m.y + 0.9, z: m.z }, 0.3)) continue;
      const k = 1 - d / arm.wave; this.hurt(m, arm.hurt * 0.3 * k, id, (dx / d) * 5 * k, (dz / d) * 5 * k);
      if (['roam', 'search', 'notice', 'hunt', 'creep', 'prowl', 'windup', 'charge'].includes(m.state)) { m.be('reel'); m.target = id; m.reelFor = 0.9; }
    }
    for (const [k, f] of job.sim.players) if (k !== id) { const dx = f.pos.x - x, dz = f.pos.z - z, d = Math.hypot(dx, dz) || 1e-3; if (d < arm.wave) this.fling(f, (dx / d) * 3, 3.2 * (1 - d / arm.wave) + 1, (dz / d) * 3); }
  }

  // Friends are never hurt, only moved.
  fling(f, x, y, z) {
    if (f.hide >= 0 || f.out > 0 || f.carriedBy || f.dig || f.push || f.ride) return;
    f.vel.x += x; f.vel.z += z; f.vel.y = Math.max(f.vel.y, y); f.mode = 'walk'; f.climb = null; f.grounded = false; f.sinceGrounded = 99;
  }
  hurt(m, much, id, sx = 0, sz = 0, share = TOUGH.relic) {
    if (m.state === 'trapped' || m.ghost) return;
    this.job.mood?.wake();
    const k = m.is.heavy ? 0.5 : 1; if (m.state !== 'snared') { m.shoveX = (m.shoveX || 0) + sx * k; m.shoveZ = (m.shoveZ || 0) + sz * k; }
    if (m.state === 'dazed' || m.state === 'fake') return;
    const through = exposed(m) && !m.volts; if (!through) much *= share;
    m.strength -= much; m.zapped = 0.25; hurting(m, much);
    if (m.strength <= 0) { m.strength = 0; const held = m.state === 'snared'; (held ? stun : fall)(m); if (held) this.job.contain(m); }
  }

  // The taser: rigid and twitching, and whatever it was up to is gone from its head. No help in killing it.
  shock(m, by, x, y, z) {
    this.job.mood?.wake(); this.tell('taserHit', 'taser', x, y, z, m.id, by);
    if (['trapped', 'snared', 'dazed', 'fake', 'aired', 'tune', 'emerge', 'gone', 'boo'].includes(m.state)) return;
    m.be('reel'); m.volts = m.reelFor = TASER.holds; m.target = null; m.sees = m.curious = false; m.goal = m.field = m.leader = null; m.speed = m.lunge = 0;
  }

  boom(b, x, y, z) {
    const { job } = this, arm = RELICS.staff;
    this.tell('boom', b.n, x, y, z); this.foam.burst(x, y, z, arm.blast);
    for (const m of job.monsters) {
      const dx = m.x - x, dz = m.z - z, d = Math.hypot(dx, dz) || 1e-3, k = 1 - Math.max(0, d - 0.6) / arm.blast;
      if (k <= 0 || y > m.y + m.is.tall + 1 || y < m.y - 1) continue;
      this.hurt(m, arm.hurt * (0.4 + 0.6 * k), b.by, (dx / d) * arm.shove * k, (dz / d) * arm.shove * k);
    }
    for (const p of job.sim.players.values()) {
      const dx = p.pos.x - x, dy = p.pos.y + 0.7 - y, dz = p.pos.z - z, d = Math.hypot(dx, dy, dz) || 1e-3, k = 1 - d / (arm.blast + 0.6);
      if (k > 0) this.fling(p, (dx / d) * arm.throwYou * k * 0.8, arm.throwYou * (0.35 + 0.65 * k) * 0.9, (dz / d) * arm.throwYou * k * 0.8);
    }
  }

  // Lands where there is floor for it: just before what it hit, then straight down.
  ground(b, x, y, z) {
    const { sim, grid } = this.job, { R } = sim, px = x - b.dx * 0.35, pz = z - b.dz * 0.35;
    const hit = sim.world.castRay(new R.Ray({ x: px, y: Math.max(0.1, y), z: pz }, { x: 0, y: -1, z: 0 }), 20, true, R.QueryFilterFlags.ONLY_FIXED);
    if (hit) return [px, Math.max(0, Math.max(0.1, y) - hit.timeOfImpact), pz];
    const c = grid ? grid.near(px, pz) : -1; return c < 0 ? [px, 0, pz] : [grid.at(c)[0], 0, grid.at(c)[1]];
  }

  step() {
    const { job } = this, { sim } = job, { R } = sim, dt = TICK_DT;
    if (this.foam.list.length) this.foam.step();
    for (const b of this.blows) {
      if ((b.left -= dt) > 0) continue;
      const p = sim.players.get(b.id); b.done = true;
      if (p && p.arm === b.kind && p.hide < 0 && !(p.out > 0) && !p.dig) this.swing(b.id, p, b.kind, eyeOf(p), gazeOf(p));
    }
    if (this.blows.some((b) => b.done)) this.blows = this.blows.filter((b) => !b.done);
    for (const b of this.flying) {
      const arm = ARMS[b.kind], far = Math.min(arm.speed * dt, arm.far - b.gone), dir = { x: b.dx, y: b.dy, z: b.dz };
      if (b.kind === 'foam') b.dy -= 0.35 * dt; else if (b.kind !== 'nail' && !GUNS[b.kind]) b.dy -= (b.kind === 'launcher' ? 0.12 : 0.05) * dt;
      const hit = sim.world.castRay(new R.Ray(b, dir), far, true, R.QueryFilterFlags.ONLY_FIXED);
      let to = rayLeaves(sim.leaves, b, dir, hit ? hit.timeOfImpact : far); const wall = to < far - 1e-6;
      const { gate } = sim; // the elevator's doors
      if (gate?.shut && Math.abs(b.x - gate.x) < 1.5 && Math.abs(dir.z) > 1e-3) { const t = (gate.z - b.z) / dir.z; if (t >= 0 && t < to) to = t; }
      const plug = b.kind !== 'foam' && this.foam.list.length && sim.ray(b, dir, to); if (plug && plug < to - 1e-6) to = plug;
      let who = null, mate = null;
      for (const m of job.monsters) {
        if (m.state === 'trapped' || m.ghost || (m.pin && b.kind === 'nail')) continue;
        const t = meets(m, b, dir, to, GUNS[b.kind] ? 0.12 : 0.22); if (t < to) { to = t; who = m; mate = null; }
      }
      if (arm.shove && b.gone > 0.5) for (const [k, f] of sim.players) if (k !== b.by && f.hide < 0 && !f.dig) {
        const t = meets({ x: f.pos.x, y: f.pos.y, z: f.pos.z, is: { tall: f.crouched ? 0.8 : 1.6 } }, b, dir, to, -0.05); if (t < to) { to = t; who = null; mate = f; }
      }
      const card = job.range?.meets(b, dir, to); if (card) { to = card.t; who = mate = null; } // a cardboard monster (range.js)
      const door = b.kind === 'foam' && !card && b.gone + to > 0.8 && !who && this.foam.doorway(b, dir, to);
      const x = b.x += dir.x * to, y = b.y += dir.y * to, z = b.z += dir.z * to;
      b.gone += to;
      const stopped = card || door || who || mate || wall || to < far - 1e-6 || b.gone >= arm.far - 1e-6;
      if (!stopped) continue;
      b.done = true; if (card) { job.range.fell(card.n, dir.x, b.by); if (b.kind === 'taser') this.tell('taserHit', 'taser', x, y, z, 0, b.by); else if (b.kind === 'foam') this.tell('foamSet', 'foam', x, y, z); continue; }
      if (!who && !mate) job.places.struck(x, y, z);
      if (b.kind === 'taser') { if (who) this.shock(who, b.by, x, y, z); else this.tell('taserHit', 'taser', x, y, z, 0, b.by); } else if (b.kind === 'foam') {
        if (door) this.foam.fill(door); else if (who) { who.foamed = FOAM.sticks; this.hurt(who, 0, b.by); this.tell('foamSet', 'foam', x, y, z); } else this.foam.lump(...this.ground(b, x, y, z));
      } else if (GUNS[b.kind]) {
        if (!who && !mate && this.foam.list.length) this.foam.shot(x + dir.x * 0.1, y, z + dir.z * 0.1, arm.hurt);
        if (who) { this.hurt(who, arm.hurt, b.by, dir.x * arm.shove, dir.z * arm.shove, TOUGH.hide); this.tell('hit', b.kind, x, y, z); }
        if (mate) { this.fling(mate, dir.x * arm.shove, arm.shove > 0.5 ? 1.2 : 0, dir.z * arm.shove); this.tell('hit', b.kind, x, y, z); }
      } else if (b.kind === 'staff') this.boom(b, x, y, z);
      else if (b.kind === 'nail') {
        this.tell('nail', b.n, x, y, z, who ? 1 : 0);
        if (who) { const held = who.state === 'snared'; stun(who); who.pin = PIN.grace + 0.4; job.mood?.wake(); if (held) job.contain(who); } else job.leave('nail', ...this.ground(b, x, y, z));
      } else if (b.kind === 'launcher') {
        this.tell('land', b.n, x, y, z);
        if (who?.state === 'dazed') { const cell = job.grid.near(who.x, who.z), [tx, tz] = cell < 0 ? [who.x, who.z] : job.grid.at(cell); job.addTrap({ x: tx, z: tz, by: b.by, state: 'catch', who: who.id, shot: true }); job.seize(who); } else if (who) { const cell = job.grid ? job.grid.near(who.x, who.z) : -1, [tx, tz] = cell < 0 ? [who.x, who.z] : job.grid.at(cell); who.x = tx; who.z = tz; job.addTrap({ x: tx, z: tz, by: b.by, state: 'set', shot: true }); } else { const [gx, gy, gz] = this.ground(b, x, y, z); job.addTrap({ x: gx, y: gy, z: gz, by: b.by, state: 'set', shot: true }); }
      }
    }
    if (this.flying.some((b) => b.done)) this.flying = this.flying.filter((b) => !b.done);
  }
}

// Is anybody looking at a nailed monster? Wide enough to be fair, and walls count.
export function watched(m, sim) {
  const mid = { x: m.x, y: m.y + m.is.tall * 0.5, z: m.z };
  for (const p of sim.players.values()) {
    if (p.hide >= 0 || p.out > 0 || p.dig) continue;
    const eye = eyeOf(p), g = gazeOf(p), x = mid.x - eye.x, y = mid.y - eye.y, z = mid.z - eye.z, d = Math.hypot(x, y, z) || 1e-3;
    if (d < PIN.see && (x * g.x + y * g.y + z * g.z) / d > PIN.cos && clearLine(sim, eye, mid, 0.3)) return true;
  }
  return false;
}

// The nearest place to a point on the map where somebody can come up out of the floor, or null.
export function surfaceAt(sim, x, z) {
  const { rooms } = sim.level;
  if (!rooms || !Number.isFinite(x + z)) return null;
  for (let r = 0; r <= 4.8; r += 0.3) for (let a = 0, n = r ? 12 : 1; a < n; a++) {
    const px = x + Math.cos((a / n) * 6.283) * r, pz = z + Math.sin((a / n) * 6.283) * r, room = rooms.find((o) => px > o.x + 0.4 && px < o.x + o.w - 0.4 && pz > o.z + 0.4 && pz < o.z + o.d - 0.4);
    if (room && !sim.level.noGo?.some((r) => px > r.x0 - 0.4 && px < r.x1 + 0.4 && pz > r.z0 - 0.4 && pz < r.z1 + 0.4) && (room.type !== 'lift' || !sim.gate?.shut) && (room.type !== 'secret' || !sim.locked) && fits(sim, px, 0.02, pz, PLAYER.halfHeight)) return [px, pz];
  }
  return null;
}
