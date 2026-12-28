// One crew in one building. Runs the real simulation; clients only send key presses.
// Knows nothing about sockets: each member has a `send(event, data)` function.
import { Job, packMonster } from '../shared/sim/job.js';
import { MAX_PLAYERS, SNAP_EVERY, cleanName, packPlayer, unpackInput } from '../shared/net/protocol.js';

const QUEUE_MOST = 40;     // inputs waiting; more than this is a broken or cheating client
const QUEUE_CALM = 4;      // above this the server catches up, two inputs a step
const SILENT = 30;         // steps without input before a player just stands there
const KEEP_SEAT = 60 * 60; // steps a dropped player can come back to their place (one minute)

export class Room {
  // start: where the crew begins. Headquarters, unless a test asks for a building.
  constructor(R, code, seed, start, quick = false) {
    this.code = code;
    this.seed = seed;
    this.job = new Job(R, { seed, start, quick });
    this.job.onStage = () => { this.moved = true; };
    this.sentView = 0;
    this.members = new Map();
    this.nextId = 1;
    this.emptyFor = 0;
    this.sentDoors = this.sim.leaves.map((l) => [l.angle, l.vel]);
  }
  get sim() { return this.job.sim; }

  // Returns the member, or null if the room is full. A known token gets its old place back.
  join({ token, name, outfit }, send) {
    let m = [...this.members.values()].find((o) => o.token === token);
    if (m) {
      const old = m.send;
      m.send = send; m.here = true; m.queue = []; m.goneFor = 0;
      return { member: m, replaced: old };
    }
    if (this.members.size >= MAX_PLAYERS) {
      const gone = [...this.members.values()].find((o) => !o.here);
      if (!gone) return null;
      this.remove(gone.id);
    }
    const id = this.nextId++;
    m = { id, token, name: cleanName(name), send, here: true, goneFor: 0, queue: [], budget: 0, silent: 0 };
    this.job.addPlayer(id, outfit);
    this.members.set(id, m);
    return { member: m, replaced: null };
  }

  welcome(m) {
    return { code: this.code, view: this.job.view, you: m.id, tick: this.sim.tick, me: this.sim.players.get(m.id), doors: this.sim.leaves.map((l) => [l.angle, l.vel]), crew: this.crew() };
  }
  crew() { return [...this.members.values()].map(({ id, name, here }) => ({ id, name, here })); }
  tell(event, data) { for (const m of this.members.values()) if (m.here) m.send(event, data); }

  input(m, list) {
    if (!Array.isArray(list)) return;
    for (const raw of list.slice(0, 12)) {
      const cmd = unpackInput(raw);
      if (cmd && cmd.seq > (m.queue.at(-1)?.seq ?? this.sim.players.get(m.id).lastSeq) && m.queue.length < QUEUE_MOST) m.queue.push(cmd);
    }
  }

  // A station screen at headquarters asked for something. The job checks it.
  order(m, o) { this.job.order(m.id, o); }

  drop(m) { m.here = false; m.queue = []; }
  remove(id) { this.members.delete(id); this.job.removePlayer(id); this.tell('crew', this.crew()); }

  step() {
    for (const m of [...this.members.values()]) {
      if (!m.here && ++m.goneFor > KEEP_SEAT) { this.remove(m.id); continue; }
      // Each input is played exactly once, so the client's prediction comes out the same.
      // The budget stops anyone playing faster than real time.
      m.budget = Math.min(QUEUE_MOST, m.budget + 1);
      for (let n = m.queue.length > QUEUE_CALM ? 2 : 1; n > 0 && m.queue.length && m.budget >= 1; n--) {
        this.job.play(m.id, m.queue.shift());
        m.budget--;
        m.silent = 0;
      }
      if (++m.silent > SILENT) {
        const p = this.sim.players.get(m.id);
        this.job.play(m.id, { seq: p.lastSeq, forward: 0, right: 0, yaw: p.yaw, pitch: p.pitch });
      }
    }
    this.job.step();
    if (this.moved) this.moveOut();
    if (this.sim.tick % SNAP_EVERY === 0) this.snapshot();
    this.emptyFor = [...this.members.values()].some((m) => m.here) ? 0 : this.emptyFor + 1;
  }

  // The crew drove somewhere: everyone gets the new place before anything about it.
  moveOut() {
    this.moved = false;
    this.sentDoors = this.sim.leaves.map((l) => [l.angle, l.vel]);
    for (const m of this.members.values()) { m.queue = []; if (m.here) m.send('stage', this.welcome(m)); }
    this.sentView = this.job.changed;
  }

  snapshot() {
    if (this.sentView !== this.job.changed) { this.sentView = this.job.changed; this.tell('job', this.job.view); }
    const monsters = [...this.job.monsters, ...this.job.ghosts].map(packMonster);
    const doors = [];
    this.sim.leaves.forEach((l, i) => {
      const was = this.sentDoors[i];
      if (was[0] === l.angle && was[1] === l.vel) return;
      this.sentDoors[i] = [l.angle, l.vel];
      doors.push([i, l.angle, l.vel]);
    });
    const news = this.job.arsenal.news; this.job.arsenal.news = [];
    const things = this.job.moving(), cart = this.job.view.cart?.by || this.job.view.cart?.roll ? [this.job.view.cart.x, this.job.view.cart.z, this.job.view.cart.yaw] : 0;
    const crew = [...this.members.values()].filter((m) => m.here).map((m) => packPlayer(m.id, this.sim.playerState(m.id)));
    for (const m of this.members.values()) {
      if (m.here) m.send('s', { n: this.job.view.no, t: this.sim.tick, m: monsters, me: this.sim.players.get(m.id), p: crew.filter((c) => c[0] !== m.id), d: doors, i: things, c: cart, w: news.length ? news : undefined });
    }
  }

  dispose() { this.job.dispose(); }
}
