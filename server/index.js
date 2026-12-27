// PAREMOVAL multiplayer server: rooms, codes and the simulation clock.
//   npm run server          -> http://localhost:8790
// PORT and ALLOWED_ORIGINS (comma separated) come from the host's settings.
import { createServer } from 'node:http';
import { randomInt } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import { loadPhysics } from '../shared/sim/physics.js';
import { TICK_RATE } from '../shared/constants/game.js';
import { CODE_LENGTH, CODE_LETTERS, PROTOCOL, cleanCode } from '../shared/net/protocol.js';
import { isRude } from '../shared/schemas/manners.js';
import { SITE_IDS } from '../shared/levels/sites.js';
import { Room } from './room.js';

const MAX_ROOMS = 40;
const EMPTY_ROOM = 60 * TICK_RATE; // an empty building is kept this long
const TRIES_PER_MINUTE = 20;       // joins and hosts per connection
const ORDERS_PER_SECOND = 12;      // shopping and dressing, per connection
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

export async function startServer({ port = 8790, origins = ['https://davispiero.github.io'], log = console.log } = {}) {
  const R = await loadPhysics();
  const rooms = new Map();
  const http = createServer((req, res) => { // the host's health check, and a way to see it is awake
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ game: 'paremoval', protocol: PROTOCOL, rooms: rooms.size }));
  });
  const io = new Server(http, {
    cors: { origin: (origin, done) => done(null, !origin || LOCAL.test(origin) || origins.includes(origin)) },
    maxHttpBufferSize: 20000, serveClient: false, perMessageDeflate: false,
  });

  const newCode = () => {
    let code;
    do code = Array.from({ length: CODE_LENGTH }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join(''); while (rooms.has(code) || isRude(code));
    return code;
  };

  io.on('connection', (socket) => {
    let room = null, member = null, tries = 0, orders = 0;
    const calm = setInterval(() => { tries = 0; }, 60000), calmer = setInterval(() => { orders = 0; }, 1000);
    const leave = (forGood) => {
      if (!member || member.socket !== socket) return;
      if (forGood) room.remove(member.id); else { room.drop(member); room.tell('crew', room.crew()); }
      room = member = null;
    };
    const enter = (target, hello, reply) => {
      const got = target.join(hello, (event, data) => socket.emit(event, data));
      if (!got) return reply({ error: 'That crew is full. Four is the limit.' });
      const old = got.member.socket;
      room = target; member = got.member; member.socket = socket;
      if (old && old !== socket) old.disconnect(true); // the same player in a second tab, or back after a drop
      reply(room.welcome(member));
      room.tell('crew', room.crew());
    };
    const guard = (work) => (hello, reply) => {
      if (typeof reply !== 'function') return;
      if (++tries > TRIES_PER_MINUTE) return reply({ error: 'Too many tries. Wait a minute.' });
      if (!hello || hello.protocol !== PROTOCOL) return reply({ error: 'Your game is out of date. Refresh the page.' });
      if (typeof hello.token !== 'string' || hello.token.length < 16 || hello.token.length > 64) return reply({ error: 'Could not join. Refresh the page.' });
      leave(true);
      work(hello, reply);
    };

    socket.on('host', guard((hello, reply) => {
      if (rooms.size >= MAX_ROOMS) return reply({ error: 'The server is full. Try again in a few minutes.' });
      const seed = Number.isInteger(hello.seed) && hello.seed > 0 && hello.seed < 1e9 ? hello.seed : randomInt(1, 100000);
      // Tests can ask to start inside a building instead of at headquarters.
      const start = SITE_IDS.includes(hello.site) ? { kind: 'site', site: hello.site, seed } : { kind: 'hq' };
      const made = new Room(R, newCode(), seed, start, start.kind === 'site');
      rooms.set(made.code, made);
      enter(made, hello, reply);
    }));
    socket.on('join', guard((hello, reply) => {
      const found = rooms.get(cleanCode(hello.code));
      if (!found) return reply({ error: 'No crew with that code. Check the letters.' });
      enter(found, hello, reply);
    }));
    socket.on('in', (list) => { if (member) room.input(member, list); });
    socket.on('do', (o) => { if (member && ++orders <= ORDERS_PER_SECOND) room.order(member, o); });
    // Hanging up on purpose gives up your place. A dropped line or closed tab keeps it a minute.
    socket.on('disconnect', (why) => { clearInterval(calm); clearInterval(calmer); leave(why === 'client namespace disconnect'); });
  });

  // The clock. Late timers are made up for, but never more than a quarter of a second.
  let next = performance.now(), stopped = false, timer;
  const beat = () => {
    if (stopped) return;
    const now = performance.now();
    if (now - next > 250) next = now;
    while (next <= now) {
      for (const room of rooms.values()) {
        room.step();
        if (room.emptyFor > EMPTY_ROOM) { room.dispose(); rooms.delete(room.code); }
      }
      next += 1000 / TICK_RATE;
    }
    timer = setTimeout(beat, Math.max(1, next - performance.now()));
  };
  await new Promise((done, fail) => { http.once('error', fail); http.listen(port, done); });
  beat();
  log(`PAREMOVAL server on port ${http.address().port}`);
  return {
    port: http.address().port, rooms,
    async close() { stopped = true; clearTimeout(timer); await io.close(); },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const origins = process.env.ALLOWED_ORIGINS?.split(',').map((s) => s.trim()).filter(Boolean);
  await startServer({ port: Number(process.env.PORT) || 8790, ...(origins && { origins }) });
}
