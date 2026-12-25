// Playing with friends. Your own player moves the moment you press a key (prediction);
// the server plays the same inputs and has the last word, and any difference is replayed
// and smoothed away. Friends are drawn a tenth of a second in the past, between updates.
import { io } from 'socket.io-client';
import { Sim } from '../../../shared/sim/sim.js';
import { generateLevel } from '../../../shared/levels/generate.js';
import { TICK_RATE } from '../../../shared/constants/game.js';
import { PROTOCOL, SEND_EVERY, packInput, unpackPlayer } from '../../../shared/net/protocol.js';

const BEHIND = 7;        // steps friends are shown in the past
const PENDING_MOST = 180;
const ME = 'me';

// Stays the same for this tab, so a dropped connection gets its place back.
function token() {
  let t = sessionStorage.getItem('paremoval.token');
  if (!t) { t = crypto.randomUUID(); sessionStorage.setItem('paremoval.token', t); }
  return t;
}

// Connects, then hosts (no code) or joins. onStatus(text) says what is happening.
export function connect(url, { name, color, code, seed, lag = 0, as = token() }, onStatus = () => {}) {
  const hello = { protocol: PROTOCOL, token: as, name, color, code, seed };
  const socket = io(url, { transports: ['websocket'], reconnectionDelayMax: 3000, timeout: 20000 });
  const began = Date.now();
  onStatus('Calling the server…');
  // The free server sleeps when nobody is playing, and takes up to a minute to wake.
  const waking = setInterval(() => {
    const s = Math.round((Date.now() - began) / 1000);
    if (s >= 3) onStatus(`Waking the server. This can take a minute. (${s} s)`);
  }, 1000);
  return new Promise((done, fail) => {
    const stop = (err) => { clearInterval(waking); clearTimeout(limit); socket.disconnect(); fail(err); };
    const limit = setTimeout(() => stop(new Error('The server did not answer. Try again in a minute.')), 100000);
    socket.once('connect', () => {
      socket.emit(code ? 'join' : 'host', hello, (reply) => {
        if (reply.error) return stop(new Error(reply.error));
        clearInterval(waking);
        clearTimeout(limit);
        done((R) => new NetSession(R, socket, hello, reply, lag));
      });
    });
  });
}

class NetSession {
  constructor(R, socket, hello, welcome, lag) {
    this.socket = socket;
    this.hello = hello;
    this.lag = lag; // extra one-way delay in ms, for testing
    this.online = true;
    this.code = welcome.code;
    this.sim = new Sim(R, generateLevel(welcome.seed));
    this.sim.addPlayer(ME);
    this.me = ME;
    this.shift = { x: 0, y: 0, z: 0 }; // correction still being smoothed away
    this.jump = null;                  // correction made since the last step
    this.corrections = { count: 0, worst: 0, replays: 0 };
    this.friends = new Map();
    this.onCrew = () => {};
    this.onLink = () => {};
    this.outbox = [];
    this.enter(welcome);

    const later = (work) => (data) => (this.lag ? setTimeout(() => work(data), this.lag) : work(data));
    socket.on('s', later((s) => this.snapshot(s)));
    socket.on('crew', (crew) => this.setCrew(crew));
    socket.on('disconnect', (why) => { this.online = false; this.onLink(why === 'io server disconnect' ? 'You joined from another tab.' : 'Lost the server. Trying to get back in…'); });
    socket.on('connect', () => {
      socket.emit('join', { ...this.hello, code: this.code }, (reply) => {
        if (reply.error) { this.onLink(reply.error); socket.disconnect(); return; }
        this.enter(reply);
        this.online = true;
        this.onLink('');
      });
    });
  }

  enter(w) {
    this.you = w.you;
    this.pending = [];
    this.auth = w.doors.map((d) => [...d]); // doors as the server last told us
    this.sim.leaves.forEach((l, i) => { [l.angle, l.vel] = w.doors[i]; });
    this.sim.players.set(ME, structuredClone(w.me));
    this.seqBase = w.me.lastSeq;
    this.clock = null;
    this.setCrew(w.crew);
  }

  setCrew(crew) {
    const was = this.crew || [];
    this.crew = crew;
    for (const id of this.friends.keys()) if (!crew.some((c) => c.id === id && c.here)) this.friends.delete(id);
    this.onCrew(crew, was);
  }

  // One simulation step with your input.
  step(cmd) {
    const { sim } = this;
    cmd.seq = ++this.seqBase;
    sim.setInput(ME, cmd);
    sim.step();
    this.pending.push({ cmd, after: this.brief(), doors: sim.leaves.map((l) => l.angle) });
    if (this.pending.length > PENDING_MOST) this.pending.shift();
    if (this.online) this.outbox.push(packInput(cmd));
    if (this.outbox.length >= SEND_EVERY) {
      const list = this.outbox;
      this.outbox = [];
      if (this.lag) setTimeout(() => this.socket.emit('in', list), this.lag); else this.socket.emit('in', list);
    }
  }

  brief() {
    const p = this.sim.players.get(ME);
    return { x: p.pos.x, y: p.pos.y, z: p.pos.z, vx: p.vel.x, vy: p.vel.y, vz: p.vel.z, mode: p.mode };
  }

  snapshot({ t, me, p, d }) {
    const now = performance.now() / 1000 * TICK_RATE;
    // Where the server's clock is, following the earliest arrivals and drifting slowly.
    const guess = t - now;
    this.clock = this.clock === null || Math.abs(guess - this.clock) > 60 ? guess : this.clock + (guess - this.clock) * (guess > this.clock ? 0.3 : 0.02);
    for (const raw of p) {
      const s = unpackPlayer(raw);
      if (!this.friends.has(s.id)) this.friends.set(s.id, []);
      const list = this.friends.get(s.id);
      list.push({ t, s });
      while (list.length > 30) list.shift();
    }
    for (const [i, angle, vel] of d) this.auth[i] = [angle, vel];

    // Compare with what we predicted for the last input the server has played.
    let was = null;
    while (this.pending.length && this.pending[0].cmd.seq <= me.lastSeq) was = this.pending.shift();
    if (!was || was.cmd.seq !== me.lastSeq) { if (this.pending.length) return; }
    const off = was ? Math.hypot(was.after.x - me.pos.x, was.after.y - me.pos.y, was.after.z - me.pos.z) : 1;
    const wrong = off > 0.002 || was.after.mode !== me.mode || Math.hypot(was.after.vx - me.vel.x, was.after.vy - me.vel.y, was.after.vz - me.vel.z) > 0.02;
    if (!wrong && !this.auth.some((a, i) => Math.abs(a[0] - was.doors[i]) > 0.01)) return;

    // Start again from the server's truth and replay the inputs it hasn't seen.
    const { sim } = this, before = this.brief();
    sim.players.set(ME, me);
    sim.leaves.forEach((l, i) => { [l.angle, l.vel] = this.auth[i]; });
    for (const e of this.pending) {
      sim.setInput(ME, e.cmd);
      sim.step();
      e.after = this.brief();
      e.doors = sim.leaves.map((l) => l.angle);
    }
    const after = this.brief(), jump = { x: after.x - before.x, y: after.y - before.y, z: after.z - before.z };
    const size = Math.hypot(jump.x, jump.y, jump.z);
    this.corrections.replays++;
    if (size > 0.005) { this.corrections.count++; this.corrections.worst = Math.max(this.corrections.worst, size); }
    if (size < 1e-6) return;
    this.jump = this.jump ? { x: this.jump.x + jump.x, y: this.jump.y + jump.y, z: this.jump.z + jump.z } : jump;
    if (size < 2) { this.shift.x -= jump.x; this.shift.y -= jump.y; this.shift.z -= jump.z; }
  }

  // Everyone else, as they were a tenth of a second ago.
  others() {
    const t = performance.now() / 1000 * TICK_RATE + (this.clock ?? 0) - BEHIND, out = [];
    for (const c of this.crew) {
      const list = this.friends.get(c.id);
      if (c.id === this.you || !c.here || !list?.length) continue;
      let i = list.length - 1;
      while (i > 0 && list[i].t > t) i--;
      const a = list[i], b = list[i + 1] || a, k = b === a ? 0 : Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
      const s = { ...a.s };
      if (Math.hypot(b.s.x - a.s.x, b.s.z - a.s.z) < 3) for (const f of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'pitch', 'climb']) s[f] += (b.s[f] - a.s[f]) * k;
      let turn = (b.s.yaw - a.s.yaw) % (Math.PI * 2);
      if (turn > Math.PI) turn -= Math.PI * 2; else if (turn < -Math.PI) turn += Math.PI * 2;
      s.yaw += turn * k;
      out.push({ id: c.id, name: c.name, color: c.color, state: s });
    }
    return out;
  }

  leave() { this.socket.disconnect(); }
}
