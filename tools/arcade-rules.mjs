// The arcade's own rules (shared/sim/cameras.js), checked one by one. Part of the job bench; alone: node tools/arcade-rules.mjs
import { EYES, VAULT } from '../shared/constants/places.js';
import { PLAYER } from '../shared/constants/game.js';
import { MARKS, vaultButtons } from '../shared/levels/cameras.js';
import { Job } from '../shared/sim/job.js';
import { eyeOf, findTarget } from '../shared/sim/interact.js';
import { loadPhysics } from '../shared/sim/physics.js';
import { fits } from '../shared/sim/player-move.js';
import { sanitizeInput } from '../shared/schemas/input.js';

export function arcadeRules({ R, check, use }) {
  let seq = 0;
  const open = (seed = 2, danger = 1, crew = 1) => {
    const job = new Job(R, { seed, quick: true, start: { kind: 'site', site: 'arcade', seed, danger, relic: 'none' } }), ids = Array.from({ length: crew }, (_, i) => (i ? `b${i}` : 'me')); for (const id of ids) job.addPlayer(id, {});
    const inputs = {}, go = (n = 1) => { for (let i = 0; i < n; i++) { seq++; for (const id of ids) { const q = job.sim.players.get(id); job.play(id, sanitizeInput({ seq, yaw: q.yaw, pitch: q.pitch, ...inputs[id] })); } for (const id of ids) if (inputs[id]) inputs[id].use = false; job.step(); } };
    go(40); const { cams } = job.places, { eyes } = cams;
    const sit = (id, k) => { const q = job.sim.players.get(id), g = eyes.desks[k].gear; cams.sit(id, q, g); go(20); return q.ride?.kind === 'desk'; };
    return { job, p: job.sim.players.get('me'), v: job.view, d: job.view.desk, cams, eyes, go, sit, inputs, order: (id, what, n) => job.order(id, { do: 'desk', what, n }), him: () => job.monsters.find((m) => m.kind === 'mascot') };
  };
  // Lets him in now, far from anybody, and he is not after you.
  const calmIn = (o) => { o.job.mood.calm = 0; o.job.mood.hint = 1e9; o.job.mood.left = 1e6; o.cams.wrath = 0; o.cams.rest = 0.5; const m = o.him(), c = o.eyes.cams.map((c, k) => k).filter((k) => o.cams.places(k).length); m.be('roam'); m.rest = 1e6; m.goal = null; m.aware.clear(); return { m, rooms: c }; };

  // The desk.
  { const o = open(), g = o.eyes.desks[0].gear, sat = use(o.job, g.pos, () => o.p.ride?.kind === 'desk');
    check('arcade: E sits you down at the cameras', sat && o.eyes.desks.length >= 2 && o.d.sit[0] === 'me', JSON.stringify(o.p.ride)); o.go(20);
    o.order('me', 'cam', 2); check('arcade: you go from camera to camera', o.p.ride.cam === 2);
    for (const n of [-1, 99, 1.5, '1', null, undefined, {}]) o.order('me', 'cam', n); o.job.order('me', { do: 'desk', what: 'constructor' }); o.job.order('me', { do: 'desk' }); check('arcade: nonsense from the network changes nothing', o.p.ride.cam === 2 && o.d.power > 95);
    o.go(20); o.inputs.me = { use: true }; o.go(1); const at = o.p.ride?.up > 0; let n = 0; while (o.p.ride && n < 200) { o.go(1); n++; } o.go(5);
    check('arcade: getting up takes a moment, and you stand free', at && Math.abs(n / 60 - EYES.up) < 0.1 && fits(o.job.sim, o.p.pos.x, o.p.pos.y + 0.02, o.p.pos.z, PLAYER.halfHeight) && o.d.sit[0] === 0, `${(n / 60).toFixed(2)} s`);
    o.order('me', 'lure'); o.order('me', 'shut'); check('arcade: standing up you can do nothing at the desk', !o.d.wait && !o.d.shut.length); 
    o.sit('me', 0); const { m } = calmIn(o); o.job.hit('me', 10, m); check('arcade: a blow throws you off the chair', !o.p.ride); o.job.dispose(); }

  // The vault: its code is on the walls, seen by a camera, and worth the trouble.
  { let right = 0, worth = [], brute = 0, taken = 0, share = []; const N = 8;
    for (let s = 1; s <= N; s++) {
      const o = open(s, 1 + (s % 3)), prize = o.v.items.filter((i) => i.name), all = o.v.items.reduce((n, i) => n + i.value, 0), rest = o.v.items.filter((i) => !i.name && i.value > 0); o.job.clear();
      worth.push(prize.reduce((n, i) => n + i.value, 0) / all); share.push(prize[0].value / (rest.reduce((n, i) => n + i.value, 0) / rest.length));
      if (prize.some((i) => use(o.job, [i.x, i.y + 0.15, i.z], () => i.by === 'me'))) brute++;
      const [k0, k1, k2] = o.eyes.code, wrong = [(k0 + 1) % 6, k1, k2], press = (k) => { const at = vaultButtons(o.eyes.vault)[k], n = o.d.typed.length, was = o.d.lock; return use(o.job, at, () => o.d.typed.length > n || o.d.open || o.d.lock !== was); };
      wrong.forEach(press); const shut = !o.d.open && o.d.lock; o.cams.press(0, o.eyes.vault); const dead = !o.d.typed.length; o.go(VAULT.lock * 60 + 30); o.eyes.code.forEach(press); if (shut && dead && o.d.open) right++;
      if (prize.every((i) => { const ok = use(o.job, [i.x, i.y + 0.15, i.z], () => i.by === 'me'); o.job.letGo('me'); return ok; })) taken++; o.job.dispose();
    }
    check('arcade: only the right code opens the vault', right === N, `${right} of ${N}`); check('arcade: nothing can be taken through its door', !brute, brute); check('arcade: and open, both prizes can be taken', taken === N, `${taken} of ${N}`);
    check('arcade: a prize is worth clearly more than anything usual', Math.min(...share) > 1.8 && Math.max(...worth) < 0.2, `${Math.min(...share).toFixed(1)} to ${Math.max(...share).toFixed(1)} times; the vault is ${(Math.max(...worth) * 100).toFixed(0)}% of the building`); }
  { let ok = 0, least = 9, codes = new Set(); for (let s = 1; s <= 40; s++) { const o = open(s, 1 + (s % 3)), without = o.v.items.filter((i) => !i.name).reduce((n, i) => n + i.value, 0) / o.v.stage.quota || 0, quota = o.v.site.quota, k = o.v.items.filter((i) => !i.name).reduce((n, i) => n + i.value, 0) / quota; void without; least = Math.min(least, k); if (k > 1.1) ok++; codes.add(o.eyes.code.join()); o.job.dispose(); }
    check('arcade: the quota is there without the vault too', ok === 40, `never less than ${(least * 100).toFixed(0)}% of it`); check('arcade: every building has a code of its own', codes.size > 30, `${codes.size} of 40`); }
  { const o = open(3), mark = o.eyes.marks[0]; o.job.clear(); o.sit('me', 0); o.order('me', 'cam', mark.cam); o.go(20); const early = o.v.crew.me.code; o.go(60); const c = o.v.crew.me.code;
    check('arcade: a mark is read in the picture, not at a glance', !early && c?.[mark.no] === mark.what, MARKS[mark.what]); check('arcade: one camera gives one mark', c.filter((v) => v !== null).length === o.eyes.marks.filter((m) => m.cam === mark.cam).length); o.job.dispose(); }

  // Restless.
  { const o = open(4); o.job.mood.toy = { step() {}, tell() {}, was: new Map() }; const him = () => o.job.ghosts.find((m) => m.posed); o.go(400); const there = !!him(); o.sit('me', 0); let seen = 0; for (let i = 0; i < 20 && !seen; i++) { const h = him(); if (h) { const k = o.eyes.cams.findIndex((c, n) => o.cams.shows(n, h.x, 1.7, h.z)); o.order('me', 'cam', k); o.go(30); if (o.cams.pins(h)) seen = 1; } else o.go(30); }
    const was = o.cams.rest = 0.6; o.cams.heat = 0; o.go(60); check('arcade: he stands somewhere a camera shows him', there && seen); check('arcade: seeing him calms him', o.cams.rest < was - 0.15, `${was} to ${o.cams.rest.toFixed(2)} in a second`); o.job.dispose(); }
  { let sum = 0; const said = []; for (const s of [5, 6, 7]) { const o = open(s); let t = 0; o.p.hide = 0; for (; t < 60 * 200 && !o.job.monsters.length; t++) { o.go(1); o.job.mood.left = 99; for (const e of o.job.arsenal.news) if (e[0] === 'say' && e[2] === 'mascot') said.push(e[3]); } sum += t / 60 / 3; if (t < 60 * EYES.first) sum = -1e9; const m = o.him(); if (!m || o.cams.rest > EYES.after + 0.05) sum = -1e9; o.job.dispose(); }
    check('arcade: nobody looks, and he comes, whatever the rhythm says', sum > 55 && sum < 95 && said.includes('dark'), `after ${sum.toFixed(0)} s, saying ${[...new Set(said)].join()}`); }

  // The loudspeaker.
  { let came = 0, stayed = 0, ghost = 0, learnt = 0; const N = 6; for (let s = 1; s <= N; s++) {
      const o = open(s), { m, rooms } = calmIn(o); o.sit('me', 0); const seat = o.eyes.desks[0].seat, far = rooms.map((k) => ({ k, c: o.eyes.cams[k] })).sort((a, b) => Math.hypot(b.c.pos[0] - seat[0], b.c.pos[2] - seat[1]) - Math.hypot(a.c.pos[0] - seat[0], a.c.pos[2] - seat[1])), to = far[0].k, from = far[1].k, [x, z] = o.cams.places(from)[0]; Object.assign(m, { x, z }); o.cams.rest = 0.5;
      const inRoom = (k) => o.job.roomAt(m.x, m.z)?.id === o.eyes.cams[k].room; o.order('me', 'cam', to); o.go(5); const before = o.cams.power; o.order('me', 'lure'); if (before - o.cams.power < EYES.sound - 0.5) came = -99; let t = 0; for (; t < 900 && !inRoom(to); t++) { o.p.ride = null; o.p.hide = 0; o.go(1); } if (inRoom(to)) came++; else if (process.env.WHY) console.log('lure', s, m.state, m.time, m.jam, o.cams.pins(m), m.x, m.z, m.post, o.p.ride); let n = 0; for (; n < 1200 && inRoom(to); n++) o.go(1); if (n > 300) stayed++;
      o.job.mood.nudge = () => {}; m.be('roam'); m.rest = 1e6; m.aware.clear(); Object.assign(m, { x, z }); o.cams.again = 0; o.cams.rest = 0.5; o.p.hide = -1; o.sit('me', 0); o.order('me', 'cam', to); o.go(5); o.order('me', 'lure'); if (m.state === 'wait' && Math.hypot(m.post[0] - seat[0], m.post[1] - seat[1]) < 1 && o.cams.rest > 0.55) learnt++; o.job.dispose();
      const g = open(s); g.sit('me', 0); g.go(300); const k = g.eyes.cams.findIndex((c, i) => g.cams.places(i).length > 8 && c.room !== g.job.ghosts.find((h) => h.posed)?.room); g.order('me', 'cam', k); g.go(5); g.order('me', 'lure'); g.go(200); if (g.job.ghosts.some((h) => h.posed && h.room === g.eyes.cams[k].room)) ghost++; g.job.dispose(); }
    check('arcade: the loudspeaker calls him to that room', came === N, `${came} of ${N}`); check('arcade: and he stays there a while', stayed === N, `${stayed} of ${N}`); check('arcade: also while he only stands about', ghost >= N - 1, `${ghost} of ${N}`); check('arcade: the same room twice, and he comes to the desk instead', learnt === N, `${learnt} of ${N}`); }
  { const o = open(2); o.sit('me', 0); let n = 0; for (; n < 12 && !o.d.bad.sound; n++) { o.order('me', 'cam', n % o.eyes.cams.length); o.order('me', 'lure'); const twice = o.cams.power; o.order('me', 'lure'); if (o.cams.power !== twice) n = 99; o.go(60 * EYES.again + 5); }
    const p = o.cams.power; o.order('me', 'lure'); check('arcade: too much of it, and the sound breaks down', n >= 2 && n <= 4 && o.d.bad.sound && o.cams.power === p, `after ${n}`);
    o.order('me', 'boot'); o.go(30); const dark = !o.cams.watchers().length; let t = 30; for (; t < 900 && o.d.boot; t++) o.go(1); check('arcade: a reboot mends it, and you see nothing meanwhile', dark && !o.d.bad.sound && t / 60 > 6 && t / 60 < 8.2, `${(t / 60).toFixed(1)} s`); o.job.dispose(); }
  { const o = open(2); o.job.clear(); o.sit('me', 0); let t = 0; for (; t < 60 * 90 && !o.d.bad.cams; t++) { o.go(1); if (t % 180 === 0) o.order('me', 'cam', (t / 180) % 4); } check('arcade: watching without a break wears the cameras out', o.d.bad.cams && t / 60 > 12 && t / 60 < 45 && !o.cams.watchers().length, `${(t / 60).toFixed(0)} s`);
    o.order('me', 'boot'); o.go(60); o.inputs.me = { use: true }; o.go(90); check('arcade: get up during a reboot, and it has not happened', !o.d.boot && o.d.bad.cams); o.job.dispose();
    const q = open(2); q.job.clear(); let bad = 0; for (let i = 0; i < 6; i++) { q.sit('me', 0); for (let k = 0; k < 4; k++) { q.order('me', 'cam', k); q.go(60); } q.inputs.me = { use: true }; q.go(60 * 20); if (q.d.bad.cams) bad++; } check('arcade: a short look now and then never does', !bad && q.d.power > 60, `${q.d.power}% left after 6 rounds`); q.job.dispose(); }

  { let gone = 0; const N = 6; for (let s = 1; s <= N; s++) { const o = open(s), { m, rooms } = calmIn(o), [x, z] = o.cams.places(rooms[0])[0]; Object.assign(m, { x, z }); o.cams.rest = 0.6; o.sit('me', 0); o.order('me', 'cam', rooms[0]); let t = 0; for (; t < 900 && o.cams.rest > 0.08; t++) o.go(1); m.rest = 0; o.p.ride = null; o.p.hide = 0; o.go(500); if (!o.job.mood.here && !o.job.monsters.length) gone++; else if (process.env.WHY) console.log('calm', s, t, m.state, o.job.mood.parting, m.curious, m.target, o.cams.rest, o.cams.pins(m), Math.hypot(m.x - o.p.pos.x, m.z - o.p.pos.z)); o.job.dispose(); }
    check('arcade: watch him on a camera until he is calm, and he goes', gone >= N - 1, `${gone} of ${N}`); }

  // Shutters.
  { let held = 0, calm = 0, open_ = 0, out = 0, drained = 0; const N = 6; for (let s = 1; s <= N; s++) {
      const o = open(s, 2), { m } = calmIn(o); o.sit('me', 0); const desk = o.eyes.desks[0], room = o.job.sim.level.rooms.find((r) => r.id === desk.room), mine = o.eyes.shutters.filter((c) => c.rooms.includes(desk.room)); const before = o.cams.power, h = mine[0], k = h.axis === 'x' ? Math.sign(h.pos[0] - room.x - room.w / 2) : Math.sign(h.pos[2] - room.z - room.d / 2), at = o.job.grid.near(h.pos[0] + (h.axis === 'x' ? k * 3 : 0), h.pos[2] + (h.axis === 'z' ? k * 3 : 0), 12); [m.x, m.z] = o.job.grid.at(at); o.order('me', 'shut'); if (o.d.shut.includes(desk.room)) held++; o.cams.rest = 1; let inside = 0, t = 0; const hp = o.p.health;
      for (; t < 60 * 60 && !o.d.out; t++) { o.go(1); if (!o.d.out && o.job.roomAt(m.x, m.z)?.id === desk.room) inside++; } if (!inside && o.p.health === hp) open_++; if (o.d.out && !o.d.shut.length && before > 90) out++; drained += t / 60 / N; let u = 0; for (; u < 60 * 25 && o.p.health === hp; u++) o.go(1); if (o.p.health === hp) { calm++; if (process.env.WHY) console.log('safe', s, m.state, m.time, m.x, m.z, o.p.pos, o.cams.wrath, m.target, m.goal, o.p.hide); } o.job.dispose(); }
    check('arcade: the shutters come down', held === N, `${held} of ${N}`); check('arcade: he does not get past one', open_ === N, `${open_} of ${N}`); check('arcade: nobody sits safe behind one for long', out === N && drained < 50 && calm < 2, `the power lasts ${drained.toFixed(0)} s, then they go up; ${calm} of ${N} not hit within 25 s after that`); }
  { const o = open(2, 1, 2), b = o.job.sim.players.get('b1'), s = o.eyes.shutters.find((c) => c.rooms.includes(o.eyes.desks[0].room)); o.job.clear(); o.sit('me', 0); b.pos = { x: s.pos[0], y: 0.02, z: s.pos[2] }; o.go(2); o.order('me', 'shut'); const kind = !o.d.shut.length; b.pos = { x: o.eyes.desks[1].seat[0], y: 0.02, z: o.eyes.desks[1].seat[1] }; o.go(2); o.order('me', 'shut'); const down = o.d.shut.length === 1; const { m } = { m: null }; void m; o.job.mood.out = []; 
    check('arcade: a shutter never comes down on somebody', kind && down); const free = !fits(o.job.sim, s.pos[0], 0.02, s.pos[2], PLAYER.halfHeight); check('arcade: and it is solid', free);
    const [lx, ly, lz] = o.job.sim.level.spawn; o.p.ride = null; o.p.pos = { x: lx, y: ly, z: lz }; o.go(5); check('arcade: with nobody left inside it goes up again', !o.d.shut.length); o.job.dispose(); }
  { const o = open(2, 1), { m } = calmIn(o); o.sit('me', 0); const d = o.eyes.desks[0], c = o.job.grid.near(d.seat[0], d.seat[1], 20); [m.x, m.z] = o.job.grid.at(c); m.rest = 9; o.order('me', 'shut'); check('arcade: nor with him inside', !o.d.shut.length); o.job.dispose(); }

  // Two at two desks.
  { const o = open(3, 1, 3); o.job.clear(); const a = o.sit('me', 0), b = o.sit('b1', 1), c = o.sit('b2', 0); o.order('me', 'cam', 1); o.order('b1', 'cam', 3); o.go(30); const looks = o.cams.watchers().map((w) => w[2]); const was = o.cams.power; o.go(300); const two = was - o.cams.power; o.inputs.b1 = { use: true }; o.go(60); const w1 = o.cams.power; o.go(300);
    check('arcade: two people, two desks, two pictures', a && b && !c && looks.join() === '1,3', looks.join()); check('arcade: and twice the power', Math.abs(two / (w1 - o.cams.power) - 2) < 0.05); 
    o.order('b1', 'cam', 2); o.sit('b1', 1); o.order('b1', 'shut'); check('arcade: each has shutters of its own', o.d.shut.join() === String(o.eyes.desks[1].room)); o.order('me', 'boot'); o.go(30); check('arcade: a reboot is for both', !o.cams.watchers().length);
    o.job.removePlayer('b1'); o.job.sim.players.has('b1'); o.job.step(); check('arcade: somebody who leaves the game frees the chair', !o.d.sit[1] && !o.d.shut.length); o.job.dispose(); }

  // Out of power, and back.
  { let hit = 0, back = 0; const N = 5; for (let s = 1; s <= N; s++) { const o = open(s); o.job.mood.time = 60; o.sit('me', 0); o.cams.power = 0.1; o.go(30); const dark = o.d.out && !o.cams.watchers().length && /fuse box/.test(o.v.note.text) && !!o.him(); if (dark) hit++; o.order('me', 'shut'); o.order('me', 'lure'); const none = !o.d.shut.length && !o.d.wait; o.p.ride = null; o.job.clear(); const got = use(o.job, o.eyes.power.pos, () => !o.d.out); if (got && none && o.cams.power > 60) back++; o.cams.power = 0.1; o.sit('me', 0); o.go(30); o.cams.restart(o.eyes.power); if (o.cams.power !== EYES.back[1]) back--; o.job.dispose(); }
    check('arcade: no power: dark, open, and he is in', hit === N, `${hit} of ${N}`); check('arcade: the fuse box brings it back, less every time', back === N, `${back} of ${N}, ${EYES.back.join()}`); }
  { const o = open(2), t = (() => { for (let i = 0; i < 1; i++) { const g = o.eyes.power, q = o.p; q.pos = { x: g.front ? g.front[0] : g.pos[0] + g.face[0], y: 0.02, z: g.front ? g.front[2] : g.pos[2] + g.face[1] }; const e = eyeOf(q); q.yaw = Math.atan2(-(g.pos[0] - e.x), -(g.pos[2] - e.z)); q.pitch = Math.atan2(g.pos[1] - e.y, Math.hypot(g.pos[0] - e.x, g.pos[2] - e.z)); } return findTarget(o.job.sim, o.v, [], 'me'); })(); check('arcade: with the power on there is nothing to switch', t && !t.able, t?.label); o.job.dispose(); }
}

if (process.argv[1].endsWith('arcade-rules.mjs')) {
  const R = await loadPhysics(); let bad = 0, n = 0; const check = (name, ok, more = '') => { n++; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(74)} ${more}`); };
  let seq = 0; const tick = (job, input = {}) => { const p = job.sim.players.get('me'); job.play('me', sanitizeInput({ seq: ++seq, yaw: p.yaw, pitch: p.pitch, ...input })); job.step(); };
  const use = (job, at, done = () => true) => { const p = job.sim.players.get('me'); for (const crouch of [false, true]) for (const r of [0.8, 1.1, 1.4, 1.7]) for (let a = 0; a < 12; a++) { const x = at[0] + Math.cos(a / 12 * 6.283) * r, z = at[2] + Math.sin(a / 12 * 6.283) * r; if (!fits(job.sim, x, 0.02, z, crouch ? PLAYER.crouchHalfHeight : PLAYER.halfHeight)) continue; p.pos = { x, y: 0.02, z }; p.vel = { x: 0, y: 0, z: 0 }; p.crouched = crouch; p.mode = 'walk'; const e = eyeOf(p); p.yaw = Math.atan2(-(at[0] - e.x), -(at[2] - e.z)); p.pitch = Math.atan2(at[1] - e.y, Math.hypot(at[0] - e.x, at[2] - e.z)); const was = job.changed; tick(job, { use: true, crouch }); if (job.changed !== was && done()) return true; } return false; };
  arcadeRules({ R, check, use }); console.log(bad ? `\n${bad} of ${n} failed` : `\nall ${n} checks passed`); process.exit(bad ? 1 : 0);
}
