// Are the monsters clever enough to be afraid of? Measures how they walk (do they push against walls?) and proves,
// over many buildings, what they must always do: see you in the same room, find you in a locker, come for a noise,
// crawl after you, and stay away in the first seconds. And that somebody careful still lives.
//   node tools/brain-bench.mjs [--move] [--runs=4]   --move: only the walking, --lives: only the survival (both also run on versions from before this bench)
import { loadPhysics } from '../shared/sim/physics.js';
import { Job } from '../shared/sim/job.js';
import { Monster } from '../shared/sim/monsters.js';
import { MONSTERS } from '../shared/constants/goods.js';
import { SITE_IDS } from '../shared/levels/sites.js';
import { sanitizeInput } from '../shared/schemas/input.js';
import { clearLine } from '../shared/sim/interact.js';
import { eyeOf, seededRandom } from '../shared/sim/math.js';

const RUNS = Number(process.argv.find((a) => a.startsWith('--runs='))?.split('=')[1] ?? 4), R = await loadPhysics(), KINDS = Object.keys(MONSTERS), DT = 1 / 60; let failed = 0;
const check = (what, ok, more = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what.padEnd(62)} ${more}`); };
const pc = (a, b) => `${((100 * a) / Math.max(1, b)).toFixed(1)}%`;
let seq = 0; const tick = (job, input = {}) => { const p = job.sim.players.get('me'); job.play('me', sanitizeInput({ seq: ++seq, forward: 0, right: 0, yaw: p.yaw, pitch: 0, ...input })); job.step(); job.arsenal.news.length = 0; };
const open = (site, seed, danger = 1) => { const job = new Job(R, { seed, quick: true, start: { kind: 'site', site, seed, danger, relic: 'none' } }), p = job.addPlayer('me', {}); for (let i = 0; i < 40; i++) tick(job); return { job, p }; };
// This one, here and awake, and nobody else. No tricks in between.
const only = (job, kind, x, z) => { const m = new Monster(1, kind, x, z, job.rng); job.mood.calm = 0; job.monsters = [m]; job.mood.hint = 1e9; job.mood.left = 1e9; job.mood.chased = -1e9; job.mood.toy.next = 1e9; job.mood.toy.step = () => {}; m.rest = 0; return m; };
const put = (p, x, z) => { p.pos = { x, y: 0.02, z }; p.vel = { x: 0, y: 0, z: 0 }; };

// A whole job of six minutes, by somebody careful: walks, looks where it is safe, runs in time and well, hides in a locker
// when nobody sees it (never from El Sibone). No gun, no trap, no friends. How often do they get through it?
const lives = () => {
  let n = 0, lost = 0, downs = 0, hits = 0, chases = 0, clean = 0, lockers = 0; const by = [0, 0, 0], of = [0, 0, 0], kinds = {};
  for (const site of SITE_IDS) for (let k = 0; k < RUNS * 3; k++) {
    const { job, p } = open(site, 100 + k, (k % 3) + 1), rng = seededRandom(k * 31 + 7), { grid } = job, L = job.sim.level.lockers; let goal = null, field = null, rest = 60, yaw = 0, down = false, mine = 0, hid = 0, hunted = false, gone = 9, hits0 = hits; put(p, ...grid.at(job.cells[20])); n++; of[k % 3]++;
    const flow = (x, z) => grid.field(grid.near(x, z));
    for (let t = 0; t < 60 * 360 && mine < 3; t++) {
      const m = job.monsters.find((o) => o.target === 'me' && o.y > -10 && ['notice', 'hunt', 'charge', 'windup', 'gloat'].includes(o.state)) || job.monsters.filter((o) => o.y > -10 && !['trapped', 'aired'].includes(o.state) && Math.hypot(o.x - p.pos.x, o.z - p.pos.z) < 12 && clearLine(job.sim, eyeOf(p), { x: o.x, y: o.is.tall * 0.8, z: o.z }))[0];
      const chase = !!m && m.target === 'me' && m.state !== 'gloat'; if (chase && !hunted) { chases++; kinds[m.kind] = kinds[m.kind] || [0, 0]; kinds[m.kind][0]++; } hunted = chase; if (m) gone = 0; else gone += DT;
      let input = { yaw };
      if (p.hide >= 0) { hid -= DT; const near = job.monsters.some((o) => o.y > -10 && Math.hypot(o.x - p.pos.x, o.z - p.pos.z) < 6); if ((hid <= 0 && !near) || hid < -25 || job.monsters.some((o) => o.kind === 'lodger' && o.state === 'reach')) { job.use('me', p); goal = null; rest = 0; } } else {
        const sees = m && clearLine(job.sim, eyeOf(p), { x: m.x, y: m.is.tall * 0.8, z: m.z }), l = (chase || gone < 4) && !sees && !job.kinds?.includes('lodger') && !job.monsters.some((o) => o.kind === 'lodger') ? L.findIndex((o, q) => Math.hypot(o.front[0] - p.pos.x, o.front[2] - p.pos.z) < 1.1 && !job.view.hiding.includes(q)) : -1;
        if (l >= 0) { p.hide = l; p.hidAt = job.sim.tick; job.view.hiding.push(l); hid = 9 + rng() * 7; lockers++; }
        if (m && (t % 45 === 0 || !goal || (goal.calm))) { const a = flow(m.x, m.z), b = flow(p.pos.x, p.pos.z); let far = -1e9, best = null; for (let i = 0; i < 30; i++) { const lk = i > 22 && L.length ? L[Math.floor(rng() * L.length)] : null, c = lk ? [lk.front[0], lk.front[2]] : job.somewhere(), q = grid.near(...c); if (q < 0 || b[q] < 0) continue; const d = Math.min(a[q] - b[q], 45) + Math.min(a[q], 110) * 0.35 + (lk && !sees ? 12 : 0); if (d > far) { far = d; best = c; } } if (best) { goal = best; field = flow(...goal); } }
        else if (!m && !goal && (rest -= 1) <= 0) { goal = job.somewhere(); goal.calm = true; field = flow(...goal); }
        if (goal) { let c = grid.near(p.pos.x, p.pos.z); const w = grid.w; if (c < 0 || field[c] < 0 || Math.hypot(goal[0] - p.pos.x, goal[1] - p.pos.z) < 0.8) { goal = null; rest = 40 + rng() * 200; if (c < 0) put(p, ...grid.at(job.cells[20])); } else { for (let i = 0; i < 5; i++) { const q = [c - 1, c + 1, c - w, c + w].find((e) => field[e] >= 0 && field[e] < field[c]); if (q === undefined) break; c = q; } const [x, z] = grid.at(c), want = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)), turn = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)); yaw += turn * 0.22; input = { yaw, forward: Math.abs(turn) < 1.1 ? 1 : 0, sprint: !!m || gone < 2 }; } }
      }
      const h = p.health; tick(job, input); if (job.view.stage.kind !== 'site') break; if (p.health < h && h - p.health > 5) { hits++; if (m) (kinds[m.kind] ||= [0, 0])[1]++; } if (p.out > 0) { if (!down) { down = true; mine++; downs++; } job.view.site.strikes = 0; goal = null; } else if (down) { down = false; put(p, ...grid.at(job.cells[20])); }
    }
    if (mine >= 3) lost++; else by[k % 3]++; if (hits === hits0) clean++; job.dispose();
  }
  console.log(`     a careful player, six minutes: ${(chases / n).toFixed(1)} chases, ${(hits / n).toFixed(1)} hits, ${(downs / n).toFixed(2)} knock-outs a job, ${lockers} times into a locker; ${pc(clean, n)} never touched`);
  console.log(`     gets through: ${by.map((b, i) => `danger ${i + 1} ${pc(b, of[i])}`).join(', ')}. Hits per chase: ${Object.entries(kinds).map(([k, [a, b]]) => `${k} ${b}/${a}`).join(', ')}`);
  check('somebody careful still gets through, but not always', 1 - lost / n > 0.55 && downs > 0, `${pc(n - lost, n)} of ${n} jobs`);
};
if (process.argv.includes('--lives')) { lives(); process.exit(failed ? 1 : 0); }

// Walking. Somebody who cannot die walks about, now running, now standing, and the monster does what it does.
{
  const by = {}; let turns = 0, moving = 0;
  for (const site of SITE_IDS) for (let k = 0; k < RUNS; k++) {
    const kind = KINDS.filter((n) => !MONSTERS[n].airs && !MONSTERS[n].still)[(SITE_IDS.indexOf(site) * RUNS + k) % KINDS.filter((n) => !MONSTERS[n].airs && !MONSTERS[n].still).length];
    const { job, p } = open(site, 30 + k, (k % 3) + 1), rng = seededRandom(k * 7 + 3), m = only(job, kind, ...job.grid.at(job.cells[Math.floor(job.cells.length * 0.7)])), { boxes, rooms } = job.sim.level, o = by[kind] ||= { want: 0, stuck: 0, pressed: 0, long: 0, steps: 0, rooms: 0, all: 0 };
    let goal = null, field = null, rest = 0, jam = 0, still = 0, been = new Set(), head = null; put(p, ...job.grid.at(job.cells[30])); p.health = 1e6;
    for (let t = 0; t < 60 * 150; t++) {
      if (!goal && rest-- <= 0) { goal = job.somewhere(); field = job.grid.field(job.grid.near(...goal)); }
      let input = {}; if (goal) { let c = job.grid.near(p.pos.x, p.pos.z); if (c < 0 || field[c] < 0 || Math.hypot(goal[0] - p.pos.x, goal[1] - p.pos.z) < 0.8) { goal = null; rest = 60 + rng() * 300; if (c < 0) put(p, ...job.somewhere()); } else { for (let i = 0; i < 5; i++) { const n = [c - 1, c + 1, c - job.grid.w, c + job.grid.w].find((q) => field[q] >= 0 && field[q] < field[c]); if (n === undefined) break; c = n; } const [x, z] = job.grid.at(c); input = { forward: 1, sprint: t % 1500 > 700, yaw: Math.atan2(-(x - p.pos.x), -(z - p.pos.z)) }; } }
      const fx = m.x, fz = m.z, was = m.state, j0 = m.jam || 0; p.health = 1e6; tick(job, input); if (job.view.stage.kind !== 'site') break;
      const did = Math.hypot(m.x - fx, m.z - fz), wants = m.speed > 0.5 || (m.jam || 0) > j0; o.steps++;
      if (wants && was === m.state) { o.want++; if (did < 0.25 * Math.max(0.5, m.speed) * DT) { o.stuck++; still += DT; } else still = 0; } else still = 0; o.long = Math.max(o.long, still);
      if (did > 0.004 && did < 0.4) { const h = Math.atan2(m.x - fx, m.z - fz); if (head !== null) { moving++; if (Math.abs(Math.atan2(Math.sin(h - head), Math.cos(h - head))) > 0.6) turns++; } head = h; }
      const r = Math.min(0.3, m.is.wide || 0.3), tall = m.is.tall < 0.9 ? 0.75 : 1.7; if (did > 0.004 && boxes.some((b) => b.pos[1] + b.size[1] / 2 > 0.35 && b.pos[1] - b.size[1] / 2 < tall && Math.abs(b.pos[0] - m.x) < b.size[0] / 2 + r - 0.05 && Math.abs(b.pos[2] - m.z) < b.size[2] / 2 + r - 0.05 && !(job.sim.level.hills || []).length)) o.pressed++;
      if (t % 10 === 0) { const q = rooms.findIndex((n) => m.x > n.x && m.x < n.x + n.w && m.z > n.z && m.z < n.z + n.d); if (q >= 0) been.add(q); }
    }
    o.rooms += been.size; o.all += rooms.length; job.dispose();
  }
  const sum = (k) => Object.values(by).reduce((a, o) => a + o[k], 0), want = sum('want');
  for (const [k, o] of Object.entries(by)) console.log(`     ${k.padEnd(9)} pushes in vain ${pc(o.stuck, o.want).padStart(6)} of its steps, longest ${o.long.toFixed(1)} s, shoulder in a wall ${pc(o.pressed, o.want)}, rooms ${o.rooms} of ${o.all}`);
  check('nobody walks on the spot against a wall', sum('stuck') / want < 0.005, `${pc(sum('stuck'), want)} of the steps, longest ${Math.max(...Object.values(by).map((o) => o.long)).toFixed(1)} s`);
  check('nor with a shoulder in it', sum('pressed') / want < 0.02, pc(sum('pressed'), want));
  check('and it does not jerk about', turns / moving < 0.01, `${((turns / moving) * 60).toFixed(2)} sharp turns a second`);
}
if (process.argv.includes('--move')) process.exit(0);

const after = (m) => m.target === 'me' && ['notice', 'hunt', 'creep', 'windup', 'charge', 'gloat'].includes(m.state);
// In the open, in the same room, whichever way it faces: seen. Every kind, every place.
for (const crouch of [false, true]) {
  let n = 0, late = 0, slow = 0; const who = {};
  for (const site of SITE_IDS) for (const kind of KINDS.filter((k) => !MONSTERS[k].airs && MONSTERS[k].see)) for (let k = 0; k < Math.min(3, RUNS); k++) {
    const { job, p } = open(site, 40 + k), cells = job.cells, rng = seededRandom(n + 5); let spot = null;
    for (let i = 0; i < 400 && !spot; i++) { const a = job.grid.at(cells[Math.floor(rng() * cells.length)]), b = job.grid.at(cells[Math.floor(rng() * cells.length)]), room = job.roomAt(...a), d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (room && room === job.roomAt(...b) && d > 2 && d < 14) { put(p, ...a); if ([0.45, 0.75, 1.1, 1.5].every((y) => clearLine(job.sim, { x: b[0], y: MONSTERS[kind].tall * 0.85, z: b[1] }, { x: a[0], y, z: a[1] }))) spot = [a, b, d]; } }
    if (!spot) { job.dispose(); continue; }
    const [a, b] = spot, m = only(job, kind, ...b); m.rest = 9; m.yaw = Math.atan2(-(a[0] - b[0]), -(a[1] - b[1])) + (k % 3 === 0 ? Math.PI : k * 1.6); p.yaw = Math.atan2(-(a[0] - b[0]), -(a[1] - b[1])); // turned away from each other
    let t = 0; for (; t < 60 * 6 && !after(m); t++) tick(job, { crouch }); n++; slow = Math.max(slow, t / 60); if (t / 60 > (crouch ? 2.6 : 1.7)) { late++; who[kind] = (who[kind] || 0) + 1; } job.dispose();
  }
  check(crouch ? 'crouched in the open: a second more, no longer' : 'standing in the same room: always noticed', !late, `${n - late} of ${n}, slowest ${slow.toFixed(2)} s ${Object.keys(who).join(' ')}`);
}
// The blind one: walk past it.
{ let n = 0, ok = 0; for (const site of SITE_IDS) for (const kind of KINDS.filter((k) => !MONSTERS[k].see)) { const { job, p } = open(site, 44), at = job.cells.map((c) => job.grid.at(c)).find(([x, z]) => job.roomAt(x, z)?.w > 4 && job.grid.open(x, z, x + 3, z) && [0, 1, 2, 3, 4, 5].every((q) => job.grid.open(x, z, x + Math.cos(q) * 1.4, z + Math.sin(q) * 1.4)) && clearLine(job.sim, { x, y: 1.2, z }, { x: x + 3, y: 1.2, z })); if (!at) continue; put(p, ...at); const m = only(job, kind, at[0] + 3, at[1]); m.rest = 9; let t = 0, loud = 0; for (; t < 180 && !after(m); t++) { tick(job, { forward: t % 60 < 30 ? 1 : -1 }); if (Math.hypot(p.vel.x, p.vel.z) > 2 && !p.crouched) loud++; } if (loud < 30 && !after(m)) { job.dispose(); continue; } n++; if (after(m)) ok++; job.dispose(); } check('the blind hear you walk in the same room', ok === n, `${ok} of ${n}`); }

// El Sibone and lockers, wherever he is.
{ let n = 0, found = 0, longest = 0, line = 0, away = 0;
  for (const site of SITE_IDS) for (let k = 0; k < RUNS; k++) {
    const { job, p } = open(site, 50 + k), l = job.sim.level.lockers; if (!l?.length) { job.dispose(); continue; } const rng = seededRandom(k + 9);
    const m = only(job, 'lodger', ...job.grid.at(job.cells[Math.floor(rng() * job.cells.length)])), i = Math.floor(rng() * l.length); if (job.grid.inSafe(l[i].front[0], l[i].front[2])) { job.dispose(); continue; }
    put(p, l[i].front[0], l[i].front[2]); p.hide = i; p.hidAt = job.sim.tick; job.view.hiding.push(i); n++; let t = 0, said = -1, met = -1;
    for (; t < 60 * 90; t++) { job.play('me', sanitizeInput({ seq: ++seq, forward: 0, right: 0, yaw: p.yaw, pitch: 0 })); job.step(); for (const e of job.arsenal.news) if (e[0] === 'say' && e[3] === 'locker') said = t; job.arsenal.news.length = 0; if (m.state === 'reach' && met < 0) met = t; if (p.hide < 0) break; }
    if (p.hide < 0) { found++; longest = Math.max(longest, t / 60); if (said >= 0 && t - said > 90) line++; } job.dispose();
    // The same again, and out just after he has spoken.
    const two = open(site, 50 + k), q = two.p, o = only(two.job, 'lodger', m.x, m.z); put(q, l[i].front[0], l[i].front[2]); q.hide = i; q.hidAt = two.job.sim.tick; two.job.view.hiding.push(i); let u = 0; for (; u < 5400 && o.state !== 'reach'; u++) tick(two.job); for (let w = 0; w < 50; w++) tick(two.job); const hp = q.health; two.job.use('me', q); tick(two.job); for (let w = 0; w < 60; w++) tick(two.job); if (q.hide < 0 && q.health === hp) away++; two.job.dispose();
  }
  check('El Sibone finds whoever is in a locker', found === n, `${found} of ${n}, at most ${longest.toFixed(0)} s`); check('he says so, and there is time (over 1.5 s)', line === n, `${line} of ${n}`); check('burst out in time and he misses', away === n, `${away} of ${n}`); }

// The first forty seconds, and the glimpses in them.
{ let early = 0, n = 0, seen = 0, popped = 0, shown = 0, latest = 0, hurt = 0, restless = 0; const { inView } = await import('../shared/sim/scares.js');
  for (const site of SITE_IDS) for (let k = 0; k < RUNS * 2; k++) {
    const { job, p } = open(site, 60 + k, (k % 3) + 1), rng = seededRandom(k + 1); let goal = null, field = null, rest = 90, ids = new Set(), saw = new Set(), was = new Map(), came = 0; put(p, ...job.grid.at(job.cells[25])); n++;
    for (let t = 0; t < 60 * (site === 'arcade' ? 240 : 53) && !came; t++) {
      let input = {}; if (!goal && rest-- <= 0) { goal = job.somewhere(); field = job.grid.field(job.grid.near(...goal)); }
      if (goal) { let c = job.grid.near(p.pos.x, p.pos.z); if (c < 0 || field[c] < 0 || Math.hypot(goal[0] - p.pos.x, goal[1] - p.pos.z) < 0.8) { goal = null; rest = 60 + rng() * 120; } else { for (let i = 0; i < 5; i++) { const q = [c - 1, c + 1, c - job.grid.w, c + job.grid.w].find((e) => field[e] >= 0 && field[e] < field[c]); if (q === undefined) break; c = q; } const [x, z] = job.grid.at(c), want = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)), turn = Math.atan2(Math.sin(want - p.yaw), Math.cos(want - p.yaw)); input = { forward: Math.abs(turn) < 1 ? 1 : 0, yaw: p.yaw + turn * 0.16 }; } }
      const before = [...job.ghosts]; tick(job, input); if (p.health < 100) hurt++;
      for (const g of job.ghosts) { ids.add(g.id); const v = inView(p, g.x, g.z, job.sim, 0.6); if (v) saw.add(g.id); if (!before.includes(g) && v) popped++; was.set(g, v); } for (const g of before) if (!job.ghosts.includes(g) && inView(p, g.x, g.z, job.sim, 0.6)) popped++;
      if (job.monsters.length) { came = (t + 40) / 60; if (came < 40) early++; if (site === 'arcade') restless = Math.max(restless, came); else latest = Math.max(latest, came); }
    }
    if (!came) latest = 99; if (saw.size) seen++; shown += ids.size; job.dispose();
  }
  check('nobody is in the building for the first 40 s', !early, `${n} buildings, the last one came at ${latest.toFixed(0)} s`); check('and then it comes', latest < 54); check('in the arcade once he is restless enough, whoever never looks', restless > 40, `at the latest after ${restless.toFixed(0)} s`); check('a glimpse is seen in most of them', seen / n > 0.5, `${seen} of ${n}, ${shown} glimpses`); check('never appears or vanishes in front of you, never hurts', !popped && !hurt, `${popped}, ${hurt}`); }

// Picking something up is heard.
{ let n = 0, came = 0; for (const site of SITE_IDS) for (let k = 0; k < RUNS * 4; k++) {
  const { job, p } = open(site, 70 + k), i = job.view.items.find((o) => o.slot < 0 && !o.by && o.value > 0 && job.grid.near(o.x, o.z) >= 0); if (!i) { job.dispose(); continue; }
  const [x, z] = job.grid.at(job.grid.near(i.x, i.z)), spot = job.cells.map((c) => job.grid.at(c)).find(([a, b]) => { const d = Math.hypot(a - x, b - z); return d > 5.5 && d < 8 && job.roomAt(a, b) !== job.roomAt(x, z) && !clearLine(job.sim, { x: a, y: 1.4, z: b }, { x, y: 1.4, z }); }); if (!spot) { job.dispose(); continue; }
  put(p, x, z); const m = only(job, 'landlord', ...spot); m.rest = 30; for (let t = 0; t < 20; t++) tick(job, { crouch: true }); if (m.state !== 'roam' || m.curious) { job.dispose(); continue; }
  const e = eyeOf(p); p.yaw = Math.atan2(-(i.x - e.x), -(i.z - e.z)); p.pitch = Math.atan2(i.y - e.y, Math.hypot(i.x - e.x, i.z - e.z)); const pitch = p.pitch; n++; job.play('me', sanitizeInput({ seq: ++seq, forward: 0, right: 0, yaw: p.yaw, pitch, crouch: true })); job.use('me', p); if (!p.carries && !i.by && job.view.items.includes(i)) { n--; job.dispose(); continue; }
  let near = 99; for (let t = 0; t < 60 * 9; t++) { tick(job, { crouch: true }); near = Math.min(near, Math.hypot(m.x - p.pos.x, m.z - p.pos.z)); if (after(m)) break; } if (near < 3.5 || after(m)) came++; job.dispose(); }
  check('picking something up brings it, within 9 s', n > 10 && came / n > 0.9, `${came} of ${n}`); }

// Into the crawl holes after you. The big ones stay outside.
{ let n = 0, bit = 0, big = 0, inside = 0; for (const site of SITE_IDS) for (let k = 0; k < RUNS * 2; k++) { const at = open(site, 80 + k), den = at.job.sim.level.rooms.find((r) => r.den); at.job.dispose(); if (!den) continue;
  for (const kind of ['grub', 'landlord']) { const { job, p } = open(site, 80 + k), hole = job.sim.level.doors.find((d) => d.a === den.id || d.b === den.id), out = job.grid.outside([den.x + den.w / 2, den.z + den.d / 2]), c = job.grid.near(...out, 10); if (c < 0) { job.dispose(); continue; }
    put(p, ...job.grid.at(c)); const m = only(job, kind, ...job.mood.around(...out, 4, 7)); put(p, den.x + den.w / 2, den.z + den.d / 2); const free = job.gridOf({ is: MONSTERS.grub }).near(p.pos.x, p.pos.z); if (free >= 0) put(p, ...job.gridOf({ is: MONSTERS.grub }).at(free)); m.target = 'me'; m.be('hunt'); m.sees = true; m.sawAt = job.sim.tick; m.last = [p.pos.x, p.pos.z]; if (kind === 'grub') n++; let got = false, went = false;
    for (let t = 0; t < 60 * 12 && !got; t++) { tick(job, { forward: t % 40 < 20 ? 1 : -1 }); if (p.health < 100) got = true; if (m.x > den.x && m.x < den.x + den.w && m.z > den.z && m.z < den.z + den.d) went = true; } if (kind === 'grub') { if (went || got) bit++; } else { big++; if (went) inside++; } void hole; job.dispose(); } }
  check('the Grub crawls in after you', n > 5 && bit / n > 0.9, `${bit} of ${n}`); check('the big ones do not', big > 5 && !inside, `${inside} of ${big}`); }

lives();
console.log(failed ? `${failed} check(s) failed` : 'they are clever enough'); process.exit(failed ? 1 : 0);
