// One crew in one building. Runs the real simulation; clients only send key presses.
// Knows nothing about sockets: each member has a `send(event, data)` function.
import { Sim } from '../shared/sim/sim.js';
import { generateLevel } from '../shared/levels/generate.js';
import { MAX_PLAYERS, SNAP_EVERY, cleanColor, cleanName, packPlayer, unpackInput } from '../shared/net/protocol.js';

const QUEUE_MOST = 40;     // inputs waiting; more than this is a broken or cheating client
const QUEUE_CALM = 4;      // above this the server catches up, two inputs a step
const SILENT = 30;         // steps without input before a player just stands there
const KEEP_SEAT = 60 * 60; // steps a dropped player can come back to their place (one minute)

export class Room {
  constructor(R, code, seed) {
    this.code = code;
    this.seed = seed;
    this.sim = new Sim(R, generateLevel(seed));
    this.members = new Map();
    this.nextId = 1;
    this.emptyFor = 0;
    this.sentDoors = this.sim.leaves.map((l) => [l.angle, l.vel]);
  }

  // Returns the member, or null if the room is full. A known token gets its old place back.
  join({ token, name, color }, send) {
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
    m = { id, token, name: cleanName(name), color: cleanColor(color), send, here: true, goneFor: 0, queue: [], budget: 0, silent: 0 };
    // Side by side in the entrance, facing in.
    const [x, y, z] = this.sim.level.spawn, taken = new Set([...this.members.values()].map((o) => o.seat));
    m.seat = [0, 1, 2, 3].find((s) => !taken.has(s));
    this.sim.addPlayer(id, [x + [0, 1, -1, 2][m.seat], y, z]);
    this.members.set(id, m);
    return { member: m, replaced: null };
  }

  welcome(m) {
    return { code: this.code, seed: this.seed, you: m.id, tick: this.sim.tick, me: this.sim.players.get(m.id), doors: this.sim.leaves.map((l) => [l.angle, l.vel]), crew: this.crew() };
  }
  crew() { return [...this.members.values()].map(({ id, name, color, here }) => ({ id, name, color, here })); }
  tell(event, data) { for (const m of this.members.values()) if (m.here) m.send(event, data); }

  input(m, list) {
    if (!Array.isArray(list)) return;
    for (const raw of list.slice(0, 12)) {
      const cmd = unpackInput(raw);
      if (cmd && cmd.seq > (m.queue.at(-1)?.seq ?? this.sim.players.get(m.id).lastSeq) && m.queue.length < QUEUE_MOST) m.queue.push(cmd);
    }
  }

  drop(m) { m.here = false; m.queue = []; }
  remove(id) { this.members.delete(id); this.sim.removePlayer(id); this.tell('crew', this.crew()); }

  step() {
    for (const m of [...this.members.values()]) {
      if (!m.here && ++m.goneFor > KEEP_SEAT) { this.remove(m.id); continue; }
      // Each input is played exactly once, so the client's prediction comes out the same.
      // The budget stops anyone playing faster than real time.
      m.budget = Math.min(QUEUE_MOST, m.budget + 1);
      for (let n = m.queue.length > QUEUE_CALM ? 2 : 1; n > 0 && m.queue.length && m.budget >= 1; n--) {
        this.sim.stepOne(m.id, m.queue.shift());
        m.budget--;
        m.silent = 0;
      }
      if (++m.silent > SILENT) {
        const p = this.sim.players.get(m.id);
        this.sim.stepOne(m.id, { seq: p.lastSeq, forward: 0, right: 0, yaw: p.yaw, pitch: p.pitch });
      }
    }
    this.sim.stepDoors();
    if (this.sim.tick % SNAP_EVERY === 0) this.snapshot();
    this.emptyFor = [...this.members.values()].some((m) => m.here) ? 0 : this.emptyFor + 1;
  }

  snapshot() {
    const doors = [];
    this.sim.leaves.forEach((l, i) => {
      const was = this.sentDoors[i];
      if (was[0] === l.angle && was[1] === l.vel) return;
      this.sentDoors[i] = [l.angle, l.vel];
      doors.push([i, l.angle, l.vel]);
    });
    const crew = [...this.members.values()].filter((m) => m.here).map((m) => packPlayer(m.id, this.sim.playerState(m.id)));
    for (const m of this.members.values()) {
      if (m.here) m.send('s', { t: this.sim.tick, me: this.sim.players.get(m.id), p: crew.filter((c) => c[0] !== m.id), d: doors });
    }
  }

  dispose() { this.sim.dispose(); }
}
