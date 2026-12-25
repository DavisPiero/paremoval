// Multiplayer bench: starts the real server, connects real clients with a slow connection,
// lets bots run about, and measures whether everyone agrees. No browser, about 25 s.
//   node tools/net-bench.mjs [one-way delay in ms, default 60]
import { startServer } from '../server/index.js';
import { connect } from '../client/src/net/net-session.js';
import { loadPhysics } from '../shared/sim/physics.js';
import { seededRandom } from '../shared/sim/math.js';
import { PROTOCOL } from '../shared/net/protocol.js';
import { io } from 'socket.io-client';
import { masher } from './bots.mjs';

const lag = Number(process.argv[2]) || 60;
const R = await loadPhysics(), server = await startServer({ port: 0, log: () => {} }), url = `http://localhost:${server.port}`;
const results = [], check = (name, ok, value = '') => results.push({ name, ok: !!ok, value: String(value) });
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const refused = async (options) => { try { const s = (await connect(url, options))(R); s.leave(); return 'let in'; } catch (e) { return e.message; } };
const id = (n) => `bench-player-number-${n}`;
const idle = { forward: 0, right: 0, yaw: 0, pitch: 0, jump: false, sprint: false, crouch: false, light: false };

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
const room = server.rooms.get(host.code), step = room.step.bind(room);
room.step = () => { const t = performance.now(); step(); cost.push(performance.now() - t); };
let next = performance.now();
const clock = setInterval(() => {
  while (next <= performance.now()) {
    crew.forEach((c, i) => c.step(mode === 'play' ? minds[i]() : { ...idle }));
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
const doors = Math.max(...crew.flatMap((c) => c.sim.leaves.map((l, i) => Math.abs(l.angle - room.sim.leaves[i].angle))));
check('all doors agree', doors < 0.01, `${doors.toFixed(4)} rad`);
const pushed = room.sim.leaves.filter((l, i) => Math.abs(l.angle - host.sim.level.doors.flatMap((d) => d.leaves)[i].angle) > 0.05).length;
check('doors were pushed', pushed > 0, pushed);
const jolts = crew.reduce((n, c) => n + c.corrections.count, 0) / (4 * 12), worst = Math.max(...crew.map((c) => c.corrections.worst));
check('corrections are rare', jolts < 2, `${jolts.toFixed(2)} a second each, worst ${(worst * 100).toFixed(0)} cm`);
cost.sort((a, b) => a - b);
check('server step is cheap', cost[Math.floor(cost.length * 0.95)] < 2, `${cost[Math.floor(cost.length / 2)].toFixed(2)} ms, 95%: ${cost[Math.floor(cost.length * 0.95)].toFixed(2)} ms`);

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

clearInterval(clock);
crew.forEach((c) => c.leave());
await server.close();
const w = Math.max(...results.map((r) => r.name.length));
console.log(`4 players, ${lag} ms each way\n`);
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name.padEnd(w)}  ${r.value}`);
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} check(s) failed` : `\nall ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
