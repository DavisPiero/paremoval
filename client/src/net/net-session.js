// Playing with friends. Your own player moves the moment you press a key (prediction);
// the server plays the same inputs and has the last word, and any difference is replayed
// and smoothed away. Friends are drawn a tenth of a second in the past, between updates.
import { io } from 'socket.io-client';
import { Sim } from '../../../shared/sim/sim.js';
import { levelFor, unpackMonster } from '../../../shared/sim/job.js';
import { newBody, sizeOf, stepHeld, stepLoose, throwSpeed } from '../../../shared/sim/carry.js';
import { rollCart } from '../../../shared/sim/cart.js';
import { trigger } from '../../../shared/sim/weapons.js';
import { eyeOf, gazeOf } from '../../../shared/sim/math.js';
import { RELICS } from '../../../shared/constants/weapons.js';
import { heldBy } from '../../../shared/sim/interact.js';
import { GOODS } from '../../../shared/constants/goods.js';
import { emptyInput } from '../../../shared/schemas/input.js';
import { JOB, MATE, THROW, TICK_DT, TICK_RATE } from '../../../shared/constants/game.js';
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
export function connect(url, { name, outfit, code, seed, site, lag = 0, as = token() }, onStatus = () => {}) {
  const hello = { protocol: PROTOCOL, token: as, name, outfit, code, seed, site };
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

// Being under the floor, on the ferry, on a sled: what the server decides and you go along with.
const tag = (p) => `${p.dig ? (p.dig.warn ? 2 : 1) : 0}${p.ride ? p.ride.kind + (p.ride.going || p.ride.up ? 1 : 0) + (p.ride.cam ?? '') : ''}${p.sled}`;

class NetSession {
  constructor(R, socket, hello, welcome, lag) {
    this.socket = socket;
    this.hello = hello;
    this.lag = lag; // extra one-way delay in ms, for testing
    this.online = true;
    this.code = welcome.code;
    this.R = R;
    this.me = ME;
    this.seqBase = 0;
    this.shift = { x: 0, y: 0, z: 0 }; // correction still being smoothed away
    this.jump = null;                  // correction made since the last step
    this.corrections = { count: 0, worst: 0, replays: 0 };
    this.friends = new Map();
    this.onCrew = () => {};
    this.onLink = () => {};
    this.onStage = () => {};
    this.outbox = [];
    this.heard = []; this.shots = 0;
    this.enter(welcome);

    const later = (work) => (data) => (this.lag ? setTimeout(() => work(data), this.lag) : work(data));
    socket.on('s', later((s) => this.snapshot(s)));
    socket.on('stage', later((w) => { this.enter(w); this.onStage(); }));
    socket.on('job', later((view) => { if (view.no === this.view.no) { this.view = this.mine(view); this.gate(); } }));
    socket.on('crew', (crew) => this.setCrew(crew));
    socket.on('disconnect', (why) => { this.online = false; this.onLink(why === 'io server disconnect' ? 'You joined from another tab.' : 'Lost the server. Trying to get back in…'); });
    socket.on('connect', () => {
      socket.emit('join', { ...this.hello, code: this.code }, (reply) => {
        if (reply.error) { this.onLink(reply.error); socket.disconnect(); return; }
        const no = this.view.no;
        this.enter(reply);
        if (this.view.no !== no) this.onStage();
        this.online = true;
        this.onLink('');
      });
    });
  }

  enter(w) {
    this.you = w.you;
    if (!this.sim || w.view.no !== this.view.no) { // a new place
      this.sim?.dispose();
      this.sim = new Sim(this.R, levelFor(w.view.stage));
      this.friends.clear();
      this.monsterLog = [];
      this.thingLog = [];
      this.body = this.flying = this.tow = this.flung = this.rolling = null; // see carry()
      this.meLog = [];
      this.shift.x = this.shift.y = this.shift.z = 0;
    }
    this.view = this.mine(w.view);
    this.gate();
    this.pending = [];
    this.heard = [];
    this.auth = w.doors.map((d) => [...d]); // doors as the server last told us
    this.sim.leaves.forEach((l, i) => { [l.angle, l.vel] = w.doors[i]; });
    this.sim.players.set(ME, structuredClone(w.me));
    this.sim.inputs.set(ME, emptyInput());
    this.seqBase = Math.max(this.seqBase, w.me.lastSeq);
    this.clock = null;
    this.setCrew(w.crew);
  }

  // The server calls you by a number; the rest of the game calls you 'me'.
  mine(view) {
    for (const i of view.items) if (i.by === this.you) i.by = this.flying?.id === i.id && this.flying.age < 0.6 ? 0 : ME; // already thrown, the server just hasn't heard
    for (const t of [...view.traps, ...view.laid]) if (t.by === this.you) t.by = ME;
    if (view.cart?.by === this.you) Object.assign(view.cart, this.rolling?.age < 0.6 ? { by: 0, roll: 1 } : { by: ME }); // the same
    if (view.ride) view.ride.ready = view.ride.ready.map((id) => (id === this.you ? ME : id));
    view.crew[ME] = view.crew[this.you]; this.sim.foam = view.foam;
    return view;
  }

  gate() { if (this.sim.gate) this.sim.gate.shut = ['down', 'up'].includes(this.view.site?.lift?.phase); if (this.view.site?.secret === 'open') this.sim.unlock(); if (this.view.desk) { this.sim.shutters(this.view.desk.shut); if (this.view.desk.open) this.sim.openVault(); } }
  order(o) { this.socket.emit('do', o); }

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
    if (this.clock !== null) sim.clock = performance.now() / 1000 * TICK_RATE + this.clock; // where the server's wheel is
    const { hops } = sim.players.get(ME); sim.step(); { const { hops: now, pos } = sim.players.get(ME); if (now !== hops) this.heard.push(['wallkick', 'wall', pos.x, pos.y + 0.6, pos.z, ME]); }
    this.pull(cmd, (kind) => { // your own shots never wait for the server
      const p = sim.players.get(ME);
      if (kind === 'launcher' && !this.view.crew[ME].traps) return;
      this.heard.push([kind === 'mask' ? 'mask' : RELICS[kind]?.reach ? 'swing' : 'shot', ME, kind, ++this.shots, eyeOf(p), gazeOf(p), p.aimed ? 1 : 0]);
    });
    this.carry();
    for (const clock of [this.view.ride, this.view.site?.lift]) if (clock?.left > 0) clock.left -= TICK_DT;
    if (this.view.boat?.going) this.view.boat.t += TICK_DT;
    this.pending.push({ cmd, after: this.brief(), doors: sim.leaves.map((l) => l.angle) });
    if (this.pending.length > PENDING_MOST) this.pending.shift();
    if (this.online) this.outbox.push(packInput(cmd));
    if (this.outbox.length >= SEND_EVERY) {
      const list = this.outbox;
      this.outbox = [];
      if (this.lag) setTimeout(() => this.socket.emit('in', list), this.lag); else this.socket.emit('in', list);
    }
  }

  // The trigger, exactly as the server will play it.
  pull(cmd, fired = () => {}) {
    const { view } = this, p = this.sim.players.get(ME), kind = trigger(p, cmd, view.crew[ME]?.bag, JOB.battery * (1 + 0.5 * view.up.battery), JOB.zapFill, view.stage.kind !== 'van');
    if (kind) fired(kind);
  }
  // What weapons did since the last picture. Yours come from here, everybody else's from the server.
  news() { const n = this.heard; this.heard = []; return n; }

  // What you hold is simulated here too, so it answers your mouse at once. So is what you
  // throw, until it lands: the server's news of it is a tenth of a second old.
  carry() {
    const p = this.sim.players.get(ME), { flying, flung } = this;
    if (p.carriedBy && this.meLog.length) { // in a friend's beam: go where the server says, smoothly
      const { a, b, k } = this.between(this.meLog);
      for (const f of ['x', 'y', 'z']) p.pos[f] += (a[f] + (b[f] - a[f]) * k - p.pos[f]) * 0.4;
    }
    if (p.toss && this.body) {
      const item = heldBy(this.view, ME), { weight } = GOODS[item.kind], v = throwSpeed(p, p.toss, THROW.loot, weight);
      this.flying = Object.assign(this.body, { vx: v.x, vy: v.y, vz: v.z, loose: true, still: 0, weight, age: 0 });
      item.by = 0; this.body = null;
    }
    if (p.toss && p.carries && this.tow) {
      const v = throwSpeed(p, p.toss, THROW.friend, 1);
      this.flung = Object.assign(this.tow, { vx: v.x, vy: v.y, vz: v.z, loose: true, id: p.carries, age: 0 });
      p.carries = 0; p.tow = this.tow = null;
    }
    if (p.shove && this.view.cart) { this.rolling = { ...p.shove, leaves: this.sim.leaves.map((l) => ({ ...l })) }; Object.assign(this.view.cart, { by: 0, roll: 1 }); } // its own doors: the real ones are the server's
    if (this.rolling && (rollCart(this.sim, this.rolling, this.rolling.leaves), this.rolling.age > 0.9)) this.rolling = null;
    if (flying && ((flying.age += TICK_DT) > 3 || stepLoose(this.sim, flying, flying.weight))) this.flying = null;
    if (flung && ((flung.age += TICK_DT) > 0.5 || stepLoose(this.sim, flung, MATE.weight))) this.flung = null;
    if (p.carries) { this.tow ||= { ...p.tow }; stepHeld(this.sim, p, this.tow, MATE.weight, this.view.up.beam, MATE.middle + 0.04); } else this.tow = null;
    const held = heldBy(this.view, ME);
    if (!held) { this.body = null; return; }
    const { weight } = GOODS[held.kind];
    if (this.body?.id !== held.id) this.body = Object.assign(newBody(held.x, held.y, held.z, weight), { id: held.id });
    stepHeld(this.sim, this.sim.players.get(ME), this.body, weight, this.view.up.beam);
  }

  // Before each picture: where the cart and everything in the air are now.
  refresh() {
    const { view, thingLog: log } = this, held = this.body && view.items.find((i) => i.id === this.body.id);
    if (log.length) {
      const { a, b, k } = this.between(log);
      for (const [id, x, y, z] of a.list) {
        const i = view.items.find((o) => o.id === id), n = b.list.find((o) => o[0] === id) || [id, x, y, z];
        if (i && i !== held && i.slot < 0) { i.x = x + (n[1] - x) * k; i.y = y + (n[2] - y) * k; i.z = z + (n[3] - z) * k; }
      }
      if (a.cart && (view.cart?.by || view.cart?.roll) && view.cart.by !== ME) {
        const [x, z, yaw] = a.cart, n = b.cart || a.cart, turn = Math.atan2(Math.sin(n[2] - yaw), Math.cos(n[2] - yaw));
        view.cart.x = x + (n[0] - x) * k; view.cart.z = z + (n[1] - z) * k; view.cart.yaw = yaw + turn * k;
      }
    }
    if (held) { held.x = this.body.x; held.y = this.body.y - sizeOf(GOODS[held.kind].weight); held.z = this.body.z; }
    const f = this.flying && view.items.find((i) => i.id === this.flying.id);
    if (f && !f.by && f.slot < 0) { f.x = this.flying.x; f.y = this.flying.y - sizeOf(this.flying.weight); f.z = this.flying.z; }
    if (this.rolling && view.cart) { // you shoved it: at once here, then over to the server's story of it
      const r = this.rolling, c = view.cart, near = 1 - Math.max(0, (r.age - 0.4) / 0.5);
      c.x += (r.x - c.x) * near; c.z += (r.z - c.z) * near; c.yaw += Math.atan2(Math.sin(r.yaw - c.yaw), Math.cos(r.yaw - c.yaw)) * near;
    }
    const push = this.sim.players.get(ME).push;
    if (push && view.cart) { view.cart.x = push.x; view.cart.z = push.z; view.cart.yaw = push.yaw; }
  }
  // The two updates either side of the moment being shown.
  between(log) {
    const t = performance.now() / 1000 * TICK_RATE + (this.clock ?? 0) - BEHIND;
    let i = log.length - 1;
    while (i > 0 && log[i].t > t) i--;
    const a = log[i], b = log[i + 1] || a;
    return { a, b, k: b === a ? 0 : Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) };
  }

  brief() {
    const p = this.sim.players.get(ME);
    return { x: p.pos.x, y: p.pos.y, z: p.pos.z, vx: p.vel.x, vy: p.vel.y, vz: p.vel.z, mode: p.mode, hide: p.hide, pace: p.pace, out: p.out, push: p.push ? p.push.yaw + p.push.load : null, mate: p.carries || p.carriedBy, battery: p.battery, masked: p.masked > 0, dig: tag(p), emote: p.emote };
  }

  snapshot({ n, t, me, p, d, m, i, c, w = [] }) {
    if (n !== this.view.no) return; // about somewhere we have left
    for (const e of w) if (e[0] === 'wallkick' && e[5] === this.you) continue; else if (e[1] !== this.you || !['shot', 'swing', 'mask'].includes(e[0])) this.heard.push(['dig', 'rise', 'trick'].includes(e[0]) && e[1] === this.you ? [e[0], ME, ...e.slice(2)] : e);
    this.monsterLog.push({ t, list: m.map(unpackMonster) });
    while (this.monsterLog.length > 30) this.monsterLog.shift();
    this.thingLog.push({ t, list: i, cart: c });
    while (this.thingLog.length > 30) this.thingLog.shift();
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

    if (me.carriedBy) { // nothing of yours to predict
      const q = this.sim.players.get(ME);
      if (!q.carriedBy) this.meLog = [];
      this.meLog.push({ t, ...me.pos });
      while (this.meLog.length > 30) this.meLog.shift();
      while (this.pending.length && this.pending[0].cmd.seq <= me.lastSeq) this.pending.shift();
      Object.assign(me, { pos: q.pos, yaw: q.yaw, pitch: q.pitch, wind: q.wind, arm: q.arm, wait: q.wait, spin: q.spin, flat: q.flat, rest: q.rest, charge: q.charge, battery: q.battery, zapping: q.zapping, masked: q.masked });
      this.sim.players.set(ME, me);
      return;
    }

    // Compare with what we predicted for the last input the server has played.
    let was = null;
    while (this.pending.length && this.pending[0].cmd.seq <= me.lastSeq) was = this.pending.shift();
    if (!was || was.cmd.seq !== me.lastSeq) { if (this.pending.length) return; }
    const off = was ? Math.hypot(was.after.x - me.pos.x, was.after.y - me.pos.y, was.after.z - me.pos.z) : 1;
    const wrong = off > 0.002 || was.after.mode !== me.mode || was.after.hide !== me.hide || was.after.mate !== (me.carries || me.carriedBy) || was.after.pace !== me.pace || Math.abs(was.after.battery - me.battery) > 0.6 || was.after.masked !== me.masked > 0 || was.after.dig !== tag(me) || was.after.emote !== me.emote || (was.after.out > 0) !== (me.out > 0) || (was.after.push === null) !== !me.push || (me.push && Math.abs(was.after.push - me.push.yaw - me.push.load) > 0.002) || Math.hypot(was.after.vx - me.vel.x, was.after.vy - me.vel.y, was.after.vz - me.vel.z) > 0.02;
    const now_ = this.sim.players.get(ME);
    now_.health = me.health; now_.out = me.out; now_.snow = me.snow;
    if (!wrong && !this.auth.some((a, i) => Math.abs(a[0] - was.doors[i]) > 0.01)) return;

    // Start again from the server's truth and replay the inputs it hasn't seen.
    const { sim } = this, before = this.brief();
    sim.players.set(ME, me);
    sim.leaves.forEach((l, i) => { [l.angle, l.vel] = this.auth[i]; });
    for (const e of this.pending) {
      sim.setInput(ME, e.cmd);
      sim.step();
      this.pull(e.cmd);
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

  get monsters() {
    if (!this.monsterLog.length) return [];
    const { a, b, k } = this.between(this.monsterLog);
    return a.list.map((m) => {
      const n = b.list.find((o) => o.id === m.id) || m;
      let turn = (n.yaw - m.yaw) % (Math.PI * 2);
      if (turn > Math.PI) turn -= Math.PI * 2; else if (turn < -Math.PI) turn += Math.PI * 2;
      return { ...m, x: m.x + (n.x - m.x) * k, y: m.y + (n.y - m.y) * k, z: m.z + (n.z - m.z) * k, yaw: m.yaw + turn * k };
    });
  }

  // Everyone else, as they were a tenth of a second ago.
  others() {
    const out = [];
    for (const c of this.crew) {
      const list = this.friends.get(c.id);
      if (c.id === this.you || !c.here || !list?.length) continue;
      const { a, b, k } = this.between(list);
      const s = { ...a.s };
      if (Math.hypot(b.s.x - a.s.x, b.s.z - a.s.z) < 3) for (const f of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'pitch', 'climb']) s[f] += (b.s[f] - a.s[f]) * k;
      let turn = (b.s.yaw - a.s.yaw) % (Math.PI * 2);
      if (turn > Math.PI) turn -= Math.PI * 2; else if (turn < -Math.PI) turn += Math.PI * 2;
      s.yaw += turn * k;
      const beam = this.tow && this.sim.players.get(ME).carries === c.id ? this.tow : this.flung?.id === c.id ? this.flung : null;
      if (beam) { // the one you hold or have just thrown answers at once; then back to the server's story
        const near = this.flung ? 1 - Math.max(0, (this.flung.age - 0.25) / 0.25) : 1;
        s.x += (beam.x - s.x) * near; s.y += (beam.y - MATE.middle - s.y) * near; s.z += (beam.z - s.z) * near;
        s.carried = true; s.grounded = false;
      }
      out.push({ id: c.id, name: c.name, outfit: this.view.crew[c.id]?.outfit, state: s });
    }
    return out;
  }

  leave() { this.socket.disconnect(); }
}
