// The arcade's game with the cameras. Whoever sits at one of the two desks sees through one camera at a time, and:
//   reads the three marks only a camera can see: the code of the prize vault
//   keeps an eye on Uncle Barnaby. Nobody has seen him for a while: he gets restless, and then he comes
//   calls him to another room with a loudspeaker, or drops the shutters of this one
// All of it runs on one battery. Empty: dark, shutters up, and he comes. The fuse box is somewhere else.
// view.desk is what everybody knows: { power, rest, out, bad: { cams, sound }, boot, sit, shut, lure, wait, open, typed, lock }.
// He is always somewhere: while the real one is not in the building (director.js) a sighting of him (ghosts.js) stands
// in a room with a camera, and in another one a little later (m.posed).
import { TICK_DT } from '../constants/game.js';
import { EYES, VAULT } from '../constants/places.js';
import { CODE, MARKS, inPicture, nameOfRoom, vaultButtons } from '../levels/cameras.js';
import { clearLine } from './interact.js';
import { Monster, OUT, post } from './monsters.js';
import { inView } from './scares.js';
import { say } from './talk.js';

const HE = 'mascot', between = (rng, [a, b]) => a + rng() * (b - a), flat = (m, p) => Math.hypot(m.x - p.pos.x, m.z - p.pos.z);
const LOOSE = ['roam', 'search', 'wait']; // can be sent somewhere
export const newDesk = (eyes) => ({ power: 100, rest: 0, out: false, bad: { cams: false, sound: false }, boot: 0, sit: eyes.desks.map(() => 0), shut: [], lure: -1, wait: false, open: false, typed: [], lock: false });

// What the vault offers under E (interact.js).
export function offerVault(level, view, g, offer) {
  const d = view.desk; if (!d || d.open) return;
  vaultButtons(g).forEach((at, k) => offer(at, 0.03, () => ({ id: `vault:${g.id}`, k, label: d.lock ? 'Wrong. The buttons are dead for a moment' : `Press the ${MARKS[k]} (${d.typed.length + 1} of ${CODE})`, able: !d.lock })));
}

export class Cameras {
  constructor(job) {
    const { eyes } = job.sim.level; Object.assign(this, { job, eyes, power: 100, rest: 0, heat: 0, blare: 0, time: 0, restarts: 0, last: -1, again: 0, playing: 0, stay: 0, next: 4, wrath: 0, steer: 0, owed: '', lock: 0, bang: 0, read: new Map(), pinned: new Set(), spots: [] });
    this.view = job.view.desk = newDesk(eyes); this.limits();
  }
  limits() { const { rng } = this.job; this.hot = between(rng, EYES.breaks); this.loud = between(rng, EYES.breaks); this.heat = this.blare = 0; }
  tell(what, at) { this.job.arsenal.tell('gear', what, ...at); }
  deskOf(p) { return p.ride?.kind === 'desk' ? this.eyes.desks[p.ride.at] : null; }
  // Everybody who is looking at a working camera now: [id, player, camera].
  watchers() { const v = this.view; return v.out || v.boot || v.bad.cams ? [] : [...this.job.sim.players].filter(([, p]) => p.ride?.kind === 'desk' && !p.ride.up && p.ride.on > EYES.settle).map(([id, p]) => [id, p, p.ride.cam]); }
  shows(k, x, y, z) { const c = this.eyes.cams[k], [cx, cy, cz] = c.pos; return !!inPicture(c, x, y, z, 0.96) && clearLine(this.job.sim, { x: cx + c.to[0] * 0.2, y: cy + c.to[1] * 0.2, z: cz + c.to[2] * 0.2 }, { x, y, z }); }
  // Does a camera somebody is looking at hold this one? He does not move while it does.
  pins(m) { return this.pinned.has(m); }
  sealed(p) { return this.view.shut.length > 0 && this.view.shut.includes(this.job.roomAt(p.pos.x, p.pos.z)?.id); }
  get haste() { const [from, most] = EYES.haste; return (Math.max(0, this.rest - from) / (1 - from)) * most; }
  // Him, whichever he is now: here for real, or only standing there.
  him() { return this.job.monsters.find((m) => m.kind === HE && m.y > -10) || this.job.ghosts.find((m) => m.kind === HE); }
  waiting() { const { mood } = this.job; return !mood.here && mood.out.some((m) => m.kind === HE); }

  // ---- What is asked for ----
  sit(id, p, g) {
    const at = this.eyes.desks.findIndex((d) => d.gear.id === g.id); if (at < 0 || this.view.sit[at]) return;
    this.job.letGo(id); this.view.sit[at] = id; p.emote = 0; p.crouched = false;
    const was = this.eyes.cams[p.eye] ? p.eye : 0; p.ride = { kind: 'desk', at, cam: was, up: 0, on: 0 }; p.vel.x = p.vel.y = p.vel.z = 0; this.tell('sit', g.pos);
  }
  order(id, o) {
    const { job, view, eyes } = this, p = job.sim.players.get(id), desk = p && this.deskOf(p); if (!desk || p.ride.up || p.out > 0) return;
    if (o.what === 'cam') { if (Number.isInteger(o.n) && eyes.cams[o.n] && o.n !== p.ride.cam) { p.ride = { ...p.ride, cam: o.n, on: 0 }; p.eye = o.n; if (!view.out) this.heat += EYES.click; } }
    else if (o.what === 'lure') this.lure(p);
    else if (o.what === 'shut') { if (view.shut.includes(desk.room)) this.raise(desk.room); else this.drop(desk); }
    else if (o.what === 'boot' && !view.out && !view.boot) { view.boot = EYES.boot; this.booting = id; this.left = EYES.boot; this.tell('boot', desk.gear.pos); job.touch(); }
  }
  lure(p) {
    const { job, view, eyes } = this, k = p.ride.cam, c = eyes.cams[k]; if (view.out || view.boot || view.bad.sound || this.again > 0) return;
    this.power -= EYES.sound; this.blare += EYES.blares; this.again = EYES.again; view.wait = true; view.lure = k; this.playing = 3; this.tell('lure', c.pos); job.touch();
    if (this.blare > this.loud) { view.bad.sound = true; this.tell('fault', this.deskOf(p).gear.pos); }
    const m = this.him(), twice = this.last === k; this.last = k; if (!m) return;
    const desk = this.deskOf(p); if (twice) this.rest = Math.min(1, this.rest + 0.12); // he knows now where that sound comes from
    const r = job.sim.level.rooms.find((o) => o.id === (twice ? desk.room : c.room)), at = twice ? desk.seat : [r.x + r.w / 2, r.z + r.d / 2], long = between(job.rng, EYES.stays);
    if (m.ghost) { if (!twice) { this.stay = long; this.want = k; this.next = this.pins(m) ? 0.6 : 1.2; } return; }
    if (!(LOOSE.includes(m.state) || (m.state === 'hunt' && !m.sees && m.lost > 1))) return; // he sees somebody. That is better than any tune
    const grid = job.gridOf(m), cell = grid.near(...at, 20); if (cell < 0) return;
    m.target = null; m.curious = m.rush = false; this.wrath = 0; post(m, twice ? at : grid.at(cell), [c.pos[0], c.pos[2]], long); m.called = true;
  }
  drop(desk) {
    const { job, view } = this, { sim } = job; if (view.out || this.power < 5) return;
    const mine = this.eyes.shutters.filter((s) => s.rooms.includes(desk.room)), room = sim.level.rooms.find((r) => r.id === desk.room);
    const under = (x, z, more = 0) => mine.some((s) => { const [a, b] = s.axis === 'x' ? [x - s.pos[0], z - s.pos[2]] : [z - s.pos[2], x - s.pos[0]]; return Math.abs(a) < 0.45 + more && Math.abs(b) < s.width / 2 + 0.35; });
    const near = (m) => m.y > -10 && !m.ghost && (under(m.x, m.z, 0.15) || (m.x > room.x && m.x < room.x + room.w && m.z > room.z && m.z < room.z + room.d));
    if ([...sim.players.values()].some((p) => under(p.pos.x, p.pos.z)) || (view.cart && under(view.cart.x, view.cart.z, 0.35))) { this.tell('no', desk.gear.pos); return job.say('Something is under a shutter.', [...desk.seat, 6]); }
    if (job.monsters.some(near)) { this.tell('no', desk.gear.pos); return job.say('The shutters stay up. He is in here with you.', [...desk.seat, 6]); }
    view.shut = [...view.shut, desk.room]; this.apply(); for (const s of mine) { this.tell('shutter', s.pos); job.noise(s.pos[0], 1, s.pos[2], EYES.loud); } job.touch();
  }
  raise(room) { const { view, job } = this; if (!view.shut.includes(room)) return; view.shut = view.shut.filter((r) => r !== room); this.apply(); for (const s of this.eyes.shutters) if (s.rooms.includes(room)) this.tell('unshut', s.pos); job.touch(); }
  // The colliders, and the floor as he can walk on it.
  apply() { this.job.sim.shutters(this.view.shut); for (const grid of Object.values(this.job.grids)) this.onto(grid); }
  onto(grid) { grid.bar(this.eyes.shutters.filter((s) => s.rooms.some((r) => this.view.shut.includes(r))), this.view.shut.map((id) => this.job.sim.level.rooms.find((r) => r.id === id))); }

  press(k, g) {
    const { job, view, eyes } = this; if (view.open || view.lock || !(k >= 0 && k < MARKS.length)) return;
    view.typed = [...view.typed, k]; this.tell('key', g.pos); if (view.typed.length < CODE) return;
    if (view.typed.every((n, i) => n === eyes.code[i])) { view.open = true; job.sim.openVault(); this.tell('vault', g.pos); job.say('The vault is open.'); return; }
    view.typed = []; view.lock = true; this.lock = VAULT.lock; this.rest = Math.min(1, this.rest + VAULT.angers); this.tell('wrong', g.pos); job.noise(g.pos[0], 1, g.pos[2], VAULT.loud); job.say('Wrong code. The whole arcade heard that.');
  }
  restart(g) {
    const { job, view } = this; if (!view.out) return;
    this.power = EYES.back[Math.min(this.restarts++, EYES.back.length - 1)]; view.out = false; view.bad = { cams: false, sound: false }; this.limits(); this.tell('fuse', g.pos); job.noise(g.pos[0], 1, g.pos[2], EYES.loud); job.say('The power is back. Not as much as there was.');
  }
  blackout() {
    const { job, view, eyes } = this; this.power = 0; view.out = true; view.boot = 0; for (const r of [...view.shut]) this.raise(r);
    for (const d of eyes.desks) this.tell('dead', d.gear.pos);
    job.say(`The power is out. The fuse box is in: ${nameOfRoom(job.sim.level, eyes.power.room)}.`); this.owed = 'dark';
  }

  // ---- Barnaby ----
  // Nobody looked at him for too long, or the power is gone: he comes, wherever he was, and straight at you.
  come() {
    const { job } = this, { mood } = job; if (!mood.here && (!mood.out.some((m) => m.kind === HE) || (mood.opening && mood.time < EYES.first))) return;
    this.owed = ''; const was = mood.here; if (!was) mood.come();
    const m = job.monsters.find((o) => o.kind === HE); this.rest = EYES.after; if (!m) return;
    mood.parting = false; mood.left = Math.max(mood.left, was ? 20 : 60); this.wrath = EYES.wrath; this.steer = 0; say(m, job, 'dark');
  }
  // Where he starts from when he comes in: from where he stood, if nobody can see that and it is not on top of you.
  enter() {
    const { job } = this, g = job.ghosts.find((m) => m.posed); if (!g) return null; job.ghosts = job.ghosts.filter((m) => m !== g);
    return [...job.sim.players.values()].every((p) => p.out > 0 || flat(g, p) > 9) && job.mood.ghosts.hidden(g.x, g.z) ? [g.x, g.z] : null;
  }
  // Places in a camera's picture where he can stand.
  places(k) {
    if (this.spots[k]) return this.spots[k];
    const { job, eyes } = this, r = job.sim.level.rooms.find((o) => o.id === eyes.cams[k].room), grid = job.gridOf({ is: { tall: 2 } }), list = [];
    for (let x = r.x + 0.8; x < r.x + r.w - 0.6; x += 0.7) for (let z = r.z + 0.8; z < r.z + r.d - 0.6; z += 0.7) if (!grid.g[grid.cell(x, z)] && this.shows(k, x, 1.9, z) && this.shows(k, x, 0.9, z)) list.push([x, z]);
    return (this.spots[k] = list);
  }
  // He stands somewhere else now. Nobody saw him go.
  pose() {
    const { job, eyes } = this, { rng, mood } = job, was = job.ghosts.find((m) => m.posed), all = [...job.sim.players.values()].filter((p) => !(p.out > 0));
    let order = eyes.cams.map((c, k) => ({ k, d: Math.min(99, ...all.map((p) => Math.hypot(c.pos[0] - p.pos.x, c.pos[2] - p.pos.z))) * (this.rest > 0.55 ? 0.12 : 0) + rng() * 4 + (c.room === was?.room ? 5 : 0) })).sort((a, b) => a.d - b.d).map((o) => o.k);
    if (this.want >= 0) order = [this.want, ...order]; const wanted = this.want; this.want = -1; const seen = this.watchers().map(([, , k]) => k);
    for (const k of order) {
      if (seen.includes(k) && k !== wanted) continue; // never out of thin air in front of you
      const spots = this.places(k).filter(([x, z]) => all.every((p) => Math.hypot(p.pos.x - x, p.pos.z - z) > 6)); if (!spots.length) continue;
      for (let i = 0; i < 4; i++) {
        const [x, z] = spots[Math.floor(rng() * spots.length)]; if (!mood.ghosts.hidden(x, z)) continue;
        const c = eyes.cams[k], m = was || new Monster(49, HE, x, z, rng); // when he is restless he looks into the lens
        Object.assign(m, { x, z, y: 0, ghost: true, posed: true, room: c.room, state: 'stalk', speed: 0, yaw: this.rest > 0.4 || k === wanted ? Math.atan2(-(c.pos[0] - x), -(c.pos[2] - z)) : rng() * 6.28 });
        if (!was) job.ghosts.push(m); return true;
      }
    }
    return false;
  }
  stepHim(dt) {
    const { job } = this, { mood, sim } = job, players = [...sim.players.values()].filter((p) => !(p.out > 0));
    if (sim.tick % 3 === 0) { // who has him in view: a camera, or somebody's own eyes
      this.pinned.clear(); this.seen = false; const looks = this.watchers();
      for (const m of [...job.monsters, ...job.ghosts]) {
        if (m.kind !== HE || m.y < -10) continue;
        if (looks.some(([, , k]) => this.shows(k, m.x, 1.7, m.z) || this.shows(k, m.x, 0.9, m.z))) this.pinned.add(m);
        const near = players.some((p) => p.hide < 0 && p.ride?.kind !== 'desk' && inView(p, m.x, m.z, sim, 0.55)); if (near || this.pins(m)) this.seen = true;
        // Somebody is there in person: from now on he behaves like any sighting, and is gone when they look away.
        if (m.posed && (near || players.some((p) => flat(m, p) < 5 && !mood.ghosts.hidden(m.x, m.z)))) Object.assign(m, { posed: false, mode: 'stand', seen: 0, bold: 1, age: 0, look: 0, by: [m.x, 0, m.z], exit: [m.x, m.z], pace: 3, hurry: false, over: false });
      }
    }
    const there = mood.here || this.waiting(), { danger } = mood; if (!there) { this.rest = 0; job.ghosts = job.ghosts.filter((m) => !m.posed); return; }
    if (this.seen) this.rest = Math.max(0, this.rest - dt / EYES.calms); else this.rest = Math.min(1, this.rest + (dt * (mood.here ? 0.4 : 1) * (1 + (EYES.hurry * this.time) / 60)) / EYES.restless[danger - 1]);
    if (this.rest >= 1) this.owed ||= 'full'; if (this.owed) this.come();
    if (this.waiting()) {
      const posed = job.ghosts.find((m) => m.posed), other = job.ghosts.some((m) => m.kind === HE && !m.posed); if (other && posed) job.ghosts = job.ghosts.filter((m) => m !== posed); if (other) return;
      this.stay = Math.max(0, this.stay - dt); this.next = posed ? this.next - dt : Math.min(this.next - dt, 1.5);
      if (this.next <= 0 && (!posed || this.want >= 0 || (!this.pins(posed) && !this.stay))) this.next = this.pose() ? between(job.rng, EYES.moves) : 1;
      return;
    }
    const m = job.monsters.find((o) => o.kind === HE); if (!m) return;
    if (this.pins(m) && LOOSE.includes(m.state) && this.rest <= EYES.calm) { mood.parting = true; this.wrath = 0; } // held in a camera's picture until he is calm: he goes home as soon as nobody looks
    if (m.state !== 'wait') m.called = false;
    if (this.wrath > 0 && (this.wrath -= dt) > 0 && (this.steer -= dt) <= 0 && LOOSE.includes(m.state)) {
      this.steer = 1.5; const [p] = players.filter((o) => !job.grid.inSafe(o.pos.x, o.pos.z)).sort((a, b) => flat(m, a) - flat(m, b)); if (p) { m.be('roam'); m.goal = [p.pos.x, p.pos.z]; m.rest = 0; m.curious = m.rush = true; m.target = null; }
    }
    // Outside a shutter, with somebody behind it.
    this.bang -= dt; if (!this.view.shut.length || this.pins(m) || OUT.includes(m.state)) return;
    const s = this.eyes.shutters.find((o) => o.rooms.some((r) => this.view.shut.includes(r)) && Math.hypot(o.pos[0] - m.x, o.pos[2] - m.z) < 1.5); if (!s) return;
    const inside = [...sim.players].find(([, p]) => !(p.out > 0) && this.sealed(p)); if (!inside || m.called) return;
    if (m.state !== 'wait' && !(m.state === 'hunt' && m.sees)) post(m, [m.x, m.z], [s.pos[0], s.pos[2]], 10, inside[0]);
    if (m.state === 'wait' && this.bang <= 0) { this.bang = EYES.bangs; this.power -= EYES.bang; this.tell('bang', [s.pos[0], 1.3, s.pos[2]]); }
  }

  step() {
    const { job, view, eyes } = this, { sim } = job, dt = TICK_DT, phase = job.view.site?.lift?.phase; if (!phase || phase === 'down' || !job.mood) return;
    this.time += dt; const was = JSON.stringify(view);
    eyes.desks.forEach((_, k) => { const id = view.sit[k], p = id && sim.players.get(id); if (id && !(p?.ride?.kind === 'desk' && p.ride.at === k)) view.sit[k] = 0; }); // got up, or was knocked off the chair
    const looks = this.watchers(), sitting = view.sit.filter(Boolean).length;
    if (view.boot) { // it needs somebody in the chair
      if (!view.sit.includes(this.booting)) { view.boot = 0; this.tell('no', eyes.desks[0].gear.pos); } else if ((this.left -= dt) <= 0) { view.boot = 0; view.bad = { cams: false, sound: false }; this.limits(); } else view.boot = Math.ceil(this.left);
    }
    if (!view.out) {
      this.power -= dt * (EYES.sit * (view.boot ? 0 : sitting) + EYES.down * view.shut.length);
      if (looks.length) this.heat += dt * EYES.warms * looks.length; else this.heat = Math.max(0, this.heat - dt * EYES.cools);
      if (this.heat > this.hot && !view.bad.cams && looks.length) { view.bad.cams = true; for (const [, p] of looks) this.tell('fault', this.deskOf(p).gear.pos); }
      for (const r of view.shut) if (![...sim.players.values()].some((p) => !(p.out > 0) && job.roomAt(p.pos.x, p.pos.z)?.id === r)) this.raise(r); // nobody left in there
      if (this.power <= 0) this.blackout();
    }
    this.blare = Math.max(0, this.blare - dt * EYES.hushes);
    if (this.again > 0 && (this.again -= dt) <= 0) view.wait = false;
    if (this.playing > 0 && (this.playing -= dt) <= 0) view.lure = -1;
    if (this.lock > 0 && (this.lock -= dt) <= 0) view.lock = false;
    for (const [id, , k] of looks) for (const m of eyes.marks) { // whoever looked long enough knows it
      if (m.cam !== k) continue; const crew = job.view.crew[id], key = `${id} ${m.no}`; if (!crew || crew.code?.[m.no] !== undefined && crew.code[m.no] !== null) continue;
      const t = (this.read.get(key) || 0) + dt; this.read.set(key, t); if (t < EYES.reads) continue;
      crew.code = Array.from({ length: CODE }, (_, i) => crew.code?.[i] ?? null); crew.code[m.no] = m.what; this.tell('read', this.deskOf(sim.players.get(id)).gear.pos); job.touch();
    }
    this.stepHim(dt);
    view.power = Math.max(0, Math.ceil(this.power)); view.rest = Math.round(this.rest * 20) / 20;
    if (was !== JSON.stringify(view)) job.touch();
  }
}
