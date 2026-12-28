// Multiplayer bench: starts the real server, connects real clients with a slow connection,
// lets bots run about, and measures whether everyone agrees. No browser, about 25 s.
//   node tools/net-bench.mjs [one-way delay in ms, default 60]
import { Monster, fall } from '../shared/sim/monsters.js';
import { startServer } from '../server/index.js';
import { connect } from '../client/src/net/net-session.js';
import { loadPhysics } from '../shared/sim/physics.js';
import { seededRandom } from '../shared/sim/math.js';
import { PROTOCOL } from '../shared/net/protocol.js';
import { io } from 'socket.io-client';
import { newBody } from '../shared/sim/carry.js';
import { cartFits } from '../shared/sim/cart.js';
import { fits } from '../shared/sim/player-move.js';
import { CART, PLAYER } from '../shared/constants/game.js';
import { GOODS } from '../shared/constants/goods.js';
import { masher } from './bots.mjs';

const lag = Number(process.argv[2]) || 60;
const R = await loadPhysics(), server = await startServer({ port: 0, log: () => {} }), url = `http://localhost:${server.port}`;
const results = [], check = (name, ok, value = '') => results.push({ name, ok: !!ok, value: String(value) });
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const refused = async (options) => { try { const s = (await connect(url, options))(R); s.leave(); return 'let in'; } catch (e) { return e.message; } };
const id = (n) => `bench-player-number-${n}`;
const idle = { forward: 0, right: 0, yaw: 0, pitch: 0, jump: false, sprint: false, crouch: false, slot: 0 };

const host = (await connect(url, { name: 'Host <b>', outfit: { color: 1 }, as: id(1), seed: 7, site: 'house', lag }))(R);
check('host gets a 4-letter code', /^[A-Z]{4}$/.test(host.code), host.code);
check('unknown code is refused kindly', /No crew/.test(await refused({ code: 'ZZZZ', as: id(9) })));
const crew = [host];
for (let n = 2; n <= 4; n++) crew.push((await connect(url, { name: `Bot ${n}`, outfit: { color: n }, code: host.code.toLowerCase(), as: id(n), lag }))(R));
check('a fifth player is refused', /full/.test(await refused({ code: host.code, as: id(5) })));
const old = io(url, { transports: ['websocket'] });
check('an old version is told to refresh', /[Rr]efresh/.test((await new Promise((done) => old.emit('host', { protocol: PROTOCOL - 1, token: id(8) }, done))).error));
old.disconnect();
check('everyone has the same building', crew.every((c) => c.sim.level.seed === 7));
check('names are cleaned', host.crew[0].name === 'Host b', host.crew[0].name);

// Everyone plays in real time.
const minds = crew.map((_, i) => masher(seededRandom(100 + i))), cost = [];
let mode = 'play', ticks = 0;
const keys = crew.map(() => ({})); // extra keys held by one player, for the checks on friends
const room = server.rooms.get(host.code), step = room.step.bind(room);
room.job.mood.left = 1e9; room.job.mood.ghosts.next = 1e9; // it comes when we ask for it, further down
room.step = () => { const t = performance.now(); step(); cost.push(performance.now() - t); };
let next = performance.now();
const clock = setInterval(() => {
  while (next <= performance.now()) {
    crew.forEach((c, i) => c.step(mode === 'play' ? minds[i]() : { ...idle, ...keys[i] }));
    ticks++; next += 1000 / 60;
  }
}, 4);
await wait(12000);
const moved = crew.map((c) => { const p = c.sim.players.get('me').pos, s = c.sim.level.spawn; return Math.hypot(p.x - s[0], p.z - s[2]); });
mode = 'rest';
await wait(3500);

const truth = (c) => room.sim.players.get(c.you).pos, gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
check('bots got about', Math.max(...moved) > 3, moved.map((m) => m.toFixed(0)).join(', ') + ' m from the start');
const own = Math.max(...crew.map((c) => gap(c.sim.players.get('me').pos, truth(c))));
check('your own position matches the server', own < 0.01, `${(own * 100).toFixed(2)} cm`);
const seenBy = Math.max(...crew.flatMap((c) => c.others().map((o) => gap(o.state, room.sim.players.get(o.id).pos))));
check('friends are seen where they are', crew.every((c) => c.others().length === 3) && seenBy < 0.01, `${(seenBy * 100).toFixed(2)} cm`);
// A door still swinging is seen a moment late by everyone, so wait until they hang still.
for (let n = 0; n < 100 && room.sim.leaves.some((l) => l.vel !== 0); n++) await wait(100);
await wait(400);
const doors = Math.max(...crew.flatMap((c) => c.sim.leaves.map((l, i) => Math.abs(l.angle - room.sim.leaves[i].angle))));
check('all doors agree', doors < 0.01, `${doors.toFixed(4)} rad`);
const pushed = room.sim.leaves.filter((l, i) => Math.abs(l.angle - host.sim.level.doors.flatMap((d) => d.leaves)[i].angle) > 0.05).length;
check('doors were pushed', pushed > 0, pushed);
const jolts = crew.reduce((n, c) => n + c.corrections.count, 0) / (4 * 12), worst = Math.max(...crew.map((c) => c.corrections.worst));
check('corrections are rare', jolts < 2, `${jolts.toFixed(2)} a second each, worst ${(worst * 100).toFixed(0)} cm`);
cost.sort((a, b) => a - b);
// The middle one says what the work costs; the slow ones mostly say what else this computer is doing.
check('server step is cheap', cost[Math.floor(cost.length / 2)] < 1.5 && cost[Math.floor(cost.length * 0.95)] < 8, `${cost[Math.floor(cost.length / 2)].toFixed(2)} ms, 95%: ${cost[Math.floor(cost.length * 0.95)].toFixed(2)} ms`);

// Things in the beam and the cart: what you predict must match what the server has.
const carrier = crew[0], hp = room.sim.players.get(carrier.you), rest = async (ms) => { mode = 'rest'; await wait(ms); };
const thing = room.job.view.items.find((i) => i.value && !i.by && i.slot < 0);
Object.assign(thing, { x: hp.pos.x, y: hp.pos.y, z: hp.pos.z, by: carrier.you }); room.job.bodies.set(thing.id, newBody(hp.pos.x, hp.pos.y + 1, hp.pos.z, GOODS[thing.kind].weight)); room.job.touch();
await wait(500); mode = 'play'; await wait(1500); await rest(1500);
crew.forEach((c) => c.refresh());
const mineOf = (c) => c.view.items.find((i) => i.id === thing.id), told = room.job.view.items.find((i) => i.id === thing.id);
if (told.by) check('the beam holds the thing where the server has it', Math.max(...crew.map((c) => Math.hypot(mineOf(c).x - told.x, mineOf(c).z - told.z))) < 0.05, `${(Math.max(...crew.map((c) => Math.hypot(mineOf(c).x - told.x, mineOf(c).z - told.z))) * 100).toFixed(1)} cm`);
else check('everyone agrees where the thing was dropped', crew.every((c) => Math.hypot(mineOf(c).x - told.x, mineOf(c).z - told.z) < 0.05), 'slipped off');
crew[1].order({ do: 'dress', outfit: { color: 5, hat: 3 } }); await wait(400);
check('orders only work at headquarters', room.job.view.crew[crew[1].you].outfit.color !== 5);
check('everyone sees the same cart', crew.every((c) => Math.hypot(c.view.cart.x - room.job.view.cart.x, c.view.cart.z - room.job.view.cart.z) < 0.05));

// Picking up a friend and throwing them: both must see what the server sees, without jerks.
{
  const [a, b] = crew, A = hp, B = room.sim.players.get(b.you), jobs = room.job, ahead = () => Math.hypot(B.pos.x - A.pos.x, B.pos.z - A.pos.z);
  jobs.letGo(a.you); jobs.letGo(b.you); jobs.view.cart.x += 40; for (const i of jobs.view.items) if (Math.hypot(i.x, i.z) < 6) i.x += 40; jobs.touch(); // loose things too: E takes what you look at, and that must be the friend
  for (const [n, c] of crew.entries()) if (n > 1) { const p = room.sim.players.get(c.you); Object.assign(p.pos, { x: 0.9 - 1.8 * (n - 2), z: 1.2 }); }
  Object.assign(A.pos, { x: 0, y: 0, z: 0.2 }); Object.assign(B.pos, { x: 0, y: 0, z: -1.2 }); Object.assign(A.vel, { x: 0, y: 0, z: 0 }); Object.assign(B.vel, { x: 0, y: 0, z: 0 });
  keys[0] = { pitch: -0.35 }; await wait(900);
  keys[0] = { pitch: -0.35, use: true }; await wait(150); keys[0] = {}; await wait(700);
  check('E picks up a friend online', A.carries === b.you && B.carriedBy === a.you && a.sim.players.get('me').carries === b.you && !!b.sim.players.get('me').carriedBy, `${ahead().toFixed(2)} m in front${A.carries ? '' : `, holds ${jobs.view.items.find((i) => i.by === a.you)?.kind}`}`);
  // Swing them about: what the friend sees of themselves must stay smooth and close.
  let jerk = 0, out = 0, last = null; const until = performance.now() + 1600, mine = b.sim.players.get('me').pos;
  while (performance.now() < until) { keys[0] = { yaw: Math.sin((until - performance.now()) / 250) * 0.5 }; await wait(16); if (last) jerk = Math.max(jerk, Math.hypot(mine.x - last.x, mine.z - last.z)); last = { ...mine }; out = Math.max(out, gap(mine, B.pos)); }
  check('being carried is smooth for them', jerk < 0.35 && out < 1.2, `biggest step ${(jerk * 100).toFixed(0)} cm, at most ${(out * 100).toFixed(0)} cm behind`);
  keys[0] = {}; await wait(500);
  const start = { ...B.pos }, well = B.health; keys[0] = { throw: true, pitch: 0.15 }; await wait(1000); keys[0] = { pitch: 0.15 }; await wait(2200);
  check('Q throws them', !A.carries && !B.carriedBy && !b.sim.players.get('me').carriedBy && gap(B.pos, start) > 1.5, `${gap(B.pos, start).toFixed(1)} m`);
  const agree = Math.max(gap(b.sim.players.get('me').pos, B.pos), gap(a.others().find((o) => o.id === b.you).state, B.pos));
  check('everyone agrees where they landed', agree < 0.05, `${(agree * 100).toFixed(1)} cm`);
  check('landing does not hurt', B.health === well, `${B.health} health`);
  jobs.view.cart.x -= 40; jobs.touch(); keys[0] = {}; await wait(200);
}

// Shoving the cart off: at once for whoever does it, in the same place for everybody. And aiming.
{
  const [a, b] = crew, A = hp, jobs = room.job, cart = jobs.view.cart, r = [...room.sim.level.rooms].filter((o) => o.type !== 'lift' && o.type !== 'entrance').sort((x, y) => y.w * y.d - x.w * x.d)[0];
  let at = null; for (let x = r.x + 0.8; x < r.x + r.w - 0.8 && !at; x += 0.2) { const z = r.z + r.d - 2.2; if ([0, 0.5, 1, 1.5, 2, 2.5].every((k) => cartFits(room.sim, x, z - k, 0)) && fits(room.sim, x, 0.02, z + CART.hold, PLAYER.halfHeight)) at = [x, z]; }
  Object.assign(cart, { x: at[0], z: at[1], yaw: 0, by: a.you }); Object.assign(A, { pos: { x: at[0], y: 0.02, z: at[1] + CART.hold }, push: { x: at[0], z: at[1], yaw: 0, load: 0, spin: 0 }, carries: 0 }); Object.assign(A.vel, { x: 0, y: 0, z: 0 }); jobs.touch();
  keys[0] = { yaw: 0 }; await wait(500); a.refresh(); const z0 = a.view.cart.z, before = a.corrections.count;
  keys[0] = { yaw: 0, throw: true }; await wait(1000); keys[0] = { yaw: 0 };
  let first = 0, jump = 0, was = null; const began = performance.now();
  while (performance.now() - began < 1500) { await wait(16); a.refresh(); const { x, z } = a.view.cart; if (!first && z < z0 - 0.1) first = performance.now() - began; if (was) { jump = Math.max(jump, Math.hypot(x - was.x, z - was.z)); } was = { x, z }; }
  check('the cart leaves your hands at once', first && first < 150, `${first.toFixed(0)} ms`); check('and rolls smoothly on your screen', jump < 0.7, `biggest step ${(jump * 100).toFixed(0)} cm`);
  await wait(4500); crew.forEach((c) => c.refresh());
  const off = Math.max(...crew.map((c) => Math.hypot(c.view.cart.x - cart.x, c.view.cart.z - cart.z))); check('everybody finds it in the same place', !cart.roll && !cart.by && off < 0.02 && crew.every((c) => !c.view.cart.by), `${(off * 100).toFixed(1)} cm, ${Math.abs(cart.z - at[1]).toFixed(1)} m away`);
  keys[0] = { yaw: 0, aim: true, forward: 1 }; await wait(500); const v = Math.hypot(A.vel.x, A.vel.z), sees = b.others().find((o) => o.id === a.you).state.aimed; keys[0] = { yaw: 0 }; await wait(400);
  check('friends see you aim', sees && A.arm, `${v.toFixed(1)} m/s`); check('and nothing was corrected', a.corrections.count - before <= 1, a.corrections.count - before);
}

// Emotes: friends see them, and moving ends them for everybody.
{
  const [a, b] = crew, sees = () => b.others().find((o) => o.id === a.you).state.emote, before = a.corrections.count;
  keys[0] = { emote: 1 }; await wait(120); keys[0] = {}; await wait(500);
  check('friends see you dance', sees() === 1 && a.sim.players.get('me').emote === 1, `${sees()}`);
  keys[0] = { forward: 1 }; await wait(200); keys[0] = {}; await wait(500);
  check('walking ends the dance for everybody', sees() === 0 && a.sim.players.get('me').emote === 0 && a.corrections.count === before, `${sees()}, ${a.corrections.count - before} corrections`);
}

// Monsters: nobody there at first, then the same one for everybody, lying there as if it were dead, and what it says.
{
  const jobs = room.job, [a, b] = crew, before = crew.every((c) => !c.monsters.length), near = (c, m) => c.monsters.some((o) => o.id === m.id && o.kind === m.kind && o.state === m.state && Math.hypot(o.x - m.x, o.z - m.z) < 0.3);
  a.news(); b.news(); jobs.mood.calm = 0; const m = jobs.monsters[0]; check('nobody has a monster until it comes', before && !!m);
  for (const p of room.sim.players.values()) p.hide = -2; m.bored = null; fall(m); m.lies = 1e9; const heard = [0, 0], count = () => [a, b].forEach((c, i) => { heard[i] += c.news().filter((e) => e[0] === 'say' && e[2] === m.kind && e[3] === 'risen' && Number.isInteger(e[4]) || (e[0] === 'roar' && e[2] === m.kind)).length; });
  await wait(700); check('everybody sees it play dead', m.state === 'fake' && crew.every((c) => near(c, m)), crew.map((c) => c.monsters[0]?.state).join(', '));
  m.unseen = 9; m.time = 9; for (let t = 0; t < 8; t++) { await wait(100); count(); } check('and hears it get up', heard[0] >= 2 && heard[0] === heard[1], heard.join(', '));
  jobs.mood.calm = 1e9; const g = Object.assign(new Monster(50, m.kind, m.x, m.z, () => 0.5), { ghost: true, state: 'stalk', mode: 'stand', seen: 0, bold: 1e9, age: 0, look: 1e9, looked: true, exit: [m.x, m.z], by: [m.x, 0, m.z] }); jobs.ghosts = [g]; await wait(600);
  check('a glimpse is one for everybody, and marked as one', crew.every((c) => c.monsters.length === 1 && c.monsters[0].ghost), crew.map((c) => c.monsters.length).join(', ')); jobs.clear(); for (const p of room.sim.players.values()) p.hide = -1; await wait(500);
}

// Weapons: what you fire is what the server fires, and everybody hears of it.
{
  const [a, b] = crew, A = hp, jobs = room.job;
  a.news(); b.news();
  for (const [kind, ms] of [['pistol', 900], ['smg', 700], ['shotgun', 1100], ['minigun', 1500], ['staff', 1100]]) {
    A.battery = 100; jobs.view.crew[a.you].bag = [kind, null, null, null, null]; jobs.touch(); await wait(700); a.news(); b.news();
    const before = a.corrections.count, seen = { a: 0, b: 0 }, count = () => { seen.a += a.news().filter((e) => e[0] === 'shot' && e[2] === kind).length; seen.b += b.news().filter((e) => e[0] === 'shot' && e[2] === kind).length; };
    keys[0] = { fire: true, slot: 0, pitch: 0.1 }; for (let t = 0; t < ms; t += 100) { await wait(100); count(); }
    keys[0] = { slot: 0, pitch: 0.1 }; await wait(600); count();
    check(`${kind}: shooter and friends see the same shots`, seen.a > 0 && seen.a === seen.b, `${seen.a} and ${seen.b}`);
    // It refills while the news travels, so yours is always a moment ahead.
    check(`${kind}: battery agrees and nothing jerks`, Math.abs(a.sim.players.get('me').battery - A.battery) < 0.8 + lag * 0.02 && a.corrections.count - before <= 2, `${a.sim.players.get('me').battery.toFixed(1)} and ${A.battery.toFixed(1)}, ${a.corrections.count - before} corrections`);
  }
  keys[0] = {};
}

// Speeding: five times the inputs must not move anyone five times as fast.
const cheat = crew[3], from = { ...truth(cheat) }, base = cheat.seqBase;
for (let i = 1; i <= 300; i++) { cheat.socket.emit('in', [[base + i, 1, 0, 0, 0, 2]]); if (i % 60 === 0) await wait(200); }
const far = gap(truth(cheat), from);
check('sending extra inputs is no speed hack', far < 13, `${far.toFixed(1)} m in 1 s`);

// Dropping out and coming back within a minute keeps your place.
const place = { ...truth(crew[1]) }, you = crew[1].you;
crew[1].socket.io.engine.close();
await wait(300);
const gone = host.crew.find((c) => c.id === you)?.here === false;
await wait(3500);
check('a dropped player gets their place back', gone && crew[1].online && crew[1].you === you && gap(truth(crew[1]), place) < 0.05, gone ? `back as ${crew[1].you}` : 'drop not noticed');
crew[2].leave();
await wait(300);
check('leaving frees the place', host.crew.length === 3 && !host.others().some((o) => o.id === crew[2].you), JSON.stringify(host.crew.map((c) => [c.id, c.here])));

// The arcade's cameras: a second crew of two. What one does at the desk is true for both, and only from the desk.
{
  mode = 'rest'; const a = (await connect(url, { name: 'Eye', outfit: { color: 1 }, as: id(11), seed: 4, site: 'arcade', lag }))(R), b = (await connect(url, { name: 'Legs', outfit: { color: 2 }, code: a.code, as: id(12), lag }))(R);
  const { job, sim } = server.rooms.get(a.code), { cams } = job.places, { eyes } = cams, keysOf = {}; job.mood.left = 1e9; cams.stepHim = () => {}; const beat = setInterval(() => { for (const [k, c] of [['a', a], ['b', b]]) c.step({ ...idle, ...keysOf[k] }); }, 1000 / 60); await wait(1500);
  check('both have the same marks and code', a.sim.level.eyes.code.join() === eyes.code.join() && b.sim.level.eyes.marks.map((m) => m.pos).join() === eyes.marks.map((m) => m.pos).join());
  const desk = eyes.desks[0]; Object.assign(sim.players.get(a.you).pos, { x: desk.seat[0], y: 0.02, z: desk.seat[1] }); cams.sit(a.you, sim.players.get(a.you), desk.gear); await wait(900);
  a.order({ do: 'desk', what: 'cam', n: 2 }); await wait(700); check('the picture you choose is the one you see', a.sim.playerState('me').ride?.cam === 2 && b.view.desk.sit[0] === a.you, JSON.stringify(a.sim.playerState('me').ride));
  b.order({ do: 'desk', what: 'shut' }); await wait(500); const cheeky = cams.view.shut.length; a.order({ do: 'desk', what: 'shut' }); await wait(700); check('only the one in the chair drops the shutters, and they are down for both', !cheeky && a.view.desk.shut.join() === String(desk.room) && b.view.desk.shut.join() === String(desk.room));
  a.order({ do: 'desk', what: 'cam', n: 'x' }); a.order({ do: 'desk', what: 'cam', n: 99 }); a.order({ do: 'desk', what: '__proto__' }); a.order({ do: 'desk' }); await wait(500); check('nonsense from the desk does nothing', sim.players.get(a.you).ride?.cam === 2);
  const fixes = a.corrections.count; keysOf.a = { use: true }; await wait(100); keysOf.a = {}; await wait(1600); check('getting up agrees with the server', !a.sim.playerState('me').ride && !sim.players.get(a.you).ride && gap(a.sim.players.get('me').pos, sim.players.get(a.you).pos) < 0.05, `${a.corrections.count - fixes} corrections`);
  for (const k of eyes.code) cams.press(k, eyes.vault); await wait(500); check('the vault is open for both', a.view.desk.open && b.view.desk.open); clearInterval(beat); a.leave(); b.leave();
}

clearInterval(clock);
crew.forEach((c) => c.leave());
await server.close();
const w = Math.max(...results.map((r) => r.name.length));
console.log(`4 players, ${lag} ms each way\n`);
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name.padEnd(w)}  ${r.value}`);
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} check(s) failed` : `\nall ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
