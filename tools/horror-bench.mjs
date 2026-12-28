// Is the fear paced well? A bot explores every kind of place for a whole job the way a person would (walks from
// room to room, stops, looks round, hides or runs when hunted) and this measures what happened to it:
// how often, how far apart, whether anything repeats, how long each mood lasts, whether anything gets stuck.
//   node tools/horror-bench.mjs [site] [--minutes=12] [--runs=3] [--log]
import { loadPhysics } from '../shared/sim/physics.js';
import { Job } from '../shared/sim/job.js';
import { SITES, SITE_IDS } from '../shared/levels/sites.js';
import { MOODS } from '../shared/constants/horror.js';
import { sanitizeInput } from '../shared/schemas/input.js';
import { seededRandom } from '../shared/sim/math.js';
import { inView } from '../shared/sim/scares.js';

const arg = (k, d) => Number(process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d), only = process.argv.slice(2).find((a) => SITES[a]), LOG = process.argv.includes('--log');
const MIN = arg('minutes', 12), RUNS = arg('runs', 3), R = await loadPhysics(), total = {}, moods = {}, gaps = [];
let failed = 0, repeats = 0, popped = 0, frozen = 0, minutes = 0, cost = 0, steps = 0, worst = 0, hunts = 0, hits = 0, outs = 0, glimpses = 0, here = 0, outside = 0, late = 0, quietest = 0;
const check = (what, ok, more = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what.padEnd(58)} ${more}`); };

function run(site, seed, danger) {
  const job = new Job(R, { seed, quick: true, start: { kind: 'site', site, seed, danger, relic: 'none' } }), p = job.addPlayer('me', {}), rng = seededRandom(seed * 77 + danger), { grid } = job, seen = [], still = new Map(), was = new Map(); for (let i = 0; i < 40; i++) { job.play('me', sanitizeInput({ seq: i, forward: 0, right: 0, yaw: 0, pitch: 0 })); job.step(); } { const [x, z] = grid.at(job.cells[20]); p.pos = { x, y: 0.02, z }; } let seq = 99, goal = null, field = null, rest = 0, yaw = 0, look = 0, lastAt = 0, hunted = false, down = false, shy = 0, whom = null, before = new Map();
  const own = { events: {}, hunts: 0 };
  for (let t = 0; t < 60 * 60 * MIN; t++) {
    const chase = job.monsters.some((m) => m.target === 'me' && ['notice', 'hunt', 'charge', 'windup'].includes(m.state));
    if (chase && !hunted) { hunts++; own.hunts++; if (LOG) { const m = job.monsters.find((o) => o.target === 'me'); console.log(`  ${(t / 3600).toFixed(1)} min  chase by ${m.kind}, was ${before.get(m)}, ${Math.hypot(m.x - p.pos.x, m.z - p.pos.z).toFixed(0)} m`); } } if (!chase) before = new Map(job.monsters.map((m) => [m, `${m.state}${m.curious ? ' curious' : ''}`])); hunted = chase;
    // Where to? A room further on. Away from it, when it comes.
    const at = [p.pos.x, p.pos.z]; let input = { yaw, pitch: 0, forward: 0, right: 0 };
    if (t % 20 === 0) { const s = job.monsters.find((o) => o.y > -10 && Math.hypot(o.x - at[0], o.z - at[1]) < 14 && inView(p, o.x, o.z, job.sim, 0.5)); if (s && !shy) { goal = null; rest = Math.min(rest, 50); } if (s) { shy = 240; whom = s; } }
    if (shy > 0) shy--;
    if ((!goal && rest <= 0) || (chase && t % 90 === 0)) {
      let best = null, far = -1e9; // somewhere you reach well before it does
      const m = (chase && job.monsters.find((o) => o.target === 'me')) || (shy > 0 && whom), theirs = m && grid.field(grid.near(m.x, m.z)), mine = m && grid.field(grid.near(...at));
      for (let i = 0; i < (m ? 24 : 1); i++) { const c = job.somewhere(), k = grid.cell(...c), d = m ? Math.min(theirs[k] - mine[k], 40) + Math.min(theirs[k], 90) * 0.3 : 1; if (d > far) { far = d; best = c; } }
      goal = best; field = grid.field(grid.near(...goal));
    }
    if (rest > 0 && !chase) { rest--; if (rest % 50 === 0) look = (rng() - 0.5) * 3; yaw += look / 50; } else if (goal) {
      let c = grid.near(...at); const w = grid.w;
      if (c < 0 || field[c] < 0 || Math.hypot(goal[0] - at[0], goal[1] - at[1]) < 0.8) { goal = null; rest = 60 + rng() * 260; } else {
        for (let i = 0; i < 5; i++) { const n = [c - 1, c + 1, c - w, c + w].find((k) => field[k] >= 0 && field[k] < field[c]); if (n === undefined) break; c = n; }
        const [x, z] = grid.at(c), want = Math.atan2(-(x - at[0]), -(z - at[1])), turn = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)); yaw += turn * 0.16;
        input = { forward: Math.abs(turn) < 1 ? 1 : 0, sprint: chase || (t % 1800 > 1200), jump: t % 97 === 0 && Math.hypot(p.vel.x, p.vel.z) < 0.5 };
      }
    }
    const haunts = new Set(job.ghosts), bound = new Map(job.monsters.map((m) => [m, m.state])), health = p.health, t0 = performance.now();
    job.play('me', sanitizeInput({ seq: ++seq, forward: 0, right: 0, jump: false, sprint: false, crouch: false, pitch: 0, yaw, ...input })); job.step();
    const ms = performance.now() - t0; cost += ms; steps++; if (t > 300) { worst = Math.max(worst, ms); if (ms > 8) late++; }
    if (job.view.stage.kind !== 'site') break;
    if (p.health < health) hits++; if (p.out > 0) { if (!down) { down = true; outs++; } job.view.site.strikes = 0; goal = null; continue; }
    if (down) { down = false; goal = null; rest = 0; const [x, z] = grid.at(job.cells[20]); p.pos = { x, y: 0.02, z }; }
    const { toy } = job.mood, now = job.mood.of('me').now; moods[now] = (moods[now] || 0) + 1;
    if (toy.last && toy.clock !== seen.at(-1)?.[0] && toy.was.get(toy.last) === toy.clock) {
      const e = [toy.clock, toy.last]; if (seen.length) gaps.push(e[0] - seen.at(-1)[0]); if (seen.slice(-3).some(([, k]) => k === e[1])) repeats++;
      seen.push(e); total[e[1]] = (total[e[1]] || 0) + 1; own.events[e[1]] = (own.events[e[1]] || 0) + 1; quietest = Math.max(quietest, e[0] - lastAt); lastAt = e[0];
      if (LOG) console.log(`  ${(e[0] / 60).toFixed(1)} min  ${now.padEnd(8)} ${e[1]}`);
    }
    if (job.monsters.length) here++;
    for (const g of job.ghosts) { const seenNow = inView(p, g.x, g.z, job.sim, 0.6); if (seenNow && !was.get(g)) { was.set(g, 1); glimpses++; own.glimpses = (own.glimpses || 0) + 1; if (LOG) console.log(`  ${(t / 3600).toFixed(1)} min  a glimpse of ${g.kind}`); } if (!haunts.has(g) && seenNow) popped++; }
    for (const g of haunts) if (!job.ghosts.includes(g) && inView(p, g.x, g.z, job.sim, 0.6)) popped++; // nor went out like a light
    for (const m of job.monsters) {
      const from = bound.get(m);
      if ((!bound.has(m) || from === 'gone') && m.y > -10 && inView(p, m.x, m.z, job.sim, 0.6)) popped++; // it came into being right before your eyes
      const s = still.get(m) || { x: m.x, z: m.z, n: 0 }; if (Math.hypot(s.x - m.x, s.z - m.z) > 0.3 || m.is.airs || m.is.still) still.set(m, { x: m.x, z: m.z, n: 0 }); else { s.n++; still.set(m, s); if (s.n === 60 * 60) frozen++; }
      if (m.y > -10 && !job.sim.level.rooms.some((r) => m.x >= r.x - 0.1 && m.x <= r.x + r.w + 0.1 && m.z >= r.z - 0.1 && m.z <= r.z + r.d + 0.1)) outside++;
    }
    job.arsenal.news.length = 0; minutes += 1 / 3600;
  }
  job.dispose(); return own;
}
for (const site of only ? [only] : SITE_IDS) {
  const list = []; for (let k = 1; k <= RUNS; k++) list.push(run(site, k * 13 + 2, ((k - 1) % 3) + 1));
  const all = {}; for (const o of list) for (const [k, n] of Object.entries(o.events)) all[k] = (all[k] || 0) + n;
  console.log(`     ${SITES[site].name.padEnd(14)} ${Object.values(all).reduce((a, b) => a + b, 0)} events, ${list.reduce((n, o) => n + (o.glimpses || 0), 0)} glimpses, ${list.reduce((n, o) => n + o.hunts, 0)} chases: ${Object.entries(all).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')}`);
}
gaps.sort((a, b) => a - b); const at = (q) => gaps[Math.floor(gaps.length * q)] || 0, mean = gaps.reduce((a, b) => a + b, 0) / gaps.length, spread = Math.sqrt(gaps.reduce((a, b) => a + (b - mean) ** 2, 0) / gaps.length) / mean, sum = Object.values(moods).reduce((a, b) => a + b, 0), share = (m) => (moods[m] || 0) / sum;
console.log(`     moods: ${MOODS.map((m) => `${m} ${Math.round(share(m) * 100)}%`).join(', ')}`);
console.log(`     gaps between events: a tenth under ${at(0.1).toFixed(0)} s, half under ${at(0.5).toFixed(0)} s, a tenth over ${at(0.9).toFixed(0)} s, longest quiet ${quietest.toFixed(0)} s`);
console.log(`     ${(hits / minutes * 10).toFixed(1)} hits, ${(outs / minutes * 10).toFixed(1)} knock-outs and ${(hunts / minutes * 10).toFixed(1)} chases every 10 minutes; ${(glimpses / minutes * 10).toFixed(1)} glimpses; one of them is in the building ${Math.round(here / 36 / minutes)}% of the time`);
const often = (gaps.length + glimpses + hunts) / minutes; check('something happens, and not all the time', often > 1 && often < 6 && gaps.length / minutes > 0.12, `${(gaps.length / minutes).toFixed(2)} tricks, ${(glimpses / minutes).toFixed(2)} glimpses and ${(hunts / minutes).toFixed(2)} chases a minute`);
check('nobody can count the seconds', spread > 0.45, `gaps differ by ${Math.round(spread * 100)}% of their mean`);
check('nothing comes twice in quick succession', repeats === 0, repeats);
check('there is rest: at least a third calm or relief', share('calm') + share('relief') > 0.33);
check('and there is tension', share('uneasy') + share('tension') > 0.15);
check('no monster appears in front of your eyes', popped === 0, popped);
check('no monster stands still for a minute', frozen === 0, frozen);
check('no monster leaves the building', outside === 0, outside);
if (!only) check('a good mix of events', Object.keys(total).length > 20, `${Object.keys(total).length} kinds`);
check('a step is cheap', cost / steps < 0.5, `${(cost / steps).toFixed(3)} ms, worst ${worst.toFixed(1)}, over 8 ms: ${late} of ${steps}`);
console.log(failed ? `${failed} check(s) failed` : 'the pacing is fine'); process.exit(failed ? 1 : 0);
