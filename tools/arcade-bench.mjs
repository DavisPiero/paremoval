// Are the arcade's cameras really worth it? Two bots play the same buildings alone. One sits down at the cameras first,
// learns the vault's code, and comes back for a look now and then. The other never touches a desk.
//   node tools/arcade-bench.mjs [--runs=12] [--minutes=8] [--log]
// Both walk with the real movement and run when he comes. Picking up is made simple: touch a thing and it is banked, after
// a pause as long as carrying it to the cart takes. So the money is good for comparing the two, not for the real game.
import { EYES } from '../shared/constants/places.js';
import { loadPhysics } from '../shared/sim/physics.js';
import { Job } from '../shared/sim/job.js';
import { inView } from '../shared/sim/scares.js';
import { seededRandom } from '../shared/sim/math.js';
import { sanitizeInput } from '../shared/schemas/input.js';

const arg = (k, d) => Number(process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d), RUNS = arg('runs', 12), MIN = arg('minutes', 8), LOG = process.argv.includes('--log'), R = await loadPhysics();
const PAUSE = 9, CHECK = 45; // s for one thing, there and back with it; s between two looks at the cameras

function play(seed, danger, watcher) {
  const job = new Job(R, { seed, quick: true, start: { kind: 'site', site: 'arcade', seed, danger, relic: 'none' } }), p = job.addPlayer('me', {}), rng = seededRandom(seed * 31 + danger), { grid } = job, { cams } = job.places, { eyes } = cams, desk = job.view.desk;
  const own = { money: 0, hits: 0, outs: 0, chases: 0, chased: 0, quota: null, vault: null, looks: 0, sat: 0, black: 0, lures: 0, shut: 0 }; let seq = 0, yaw = 0, goal = null, field = null, wait = 0, hunted = false, down = false, checked = -999, sits = 0, plan = null, health = p.health, cam = 0, asked = 0, stuck = 0, last = [0, 0], skip = new Set(), look = 0, was = '';
  const left = () => job.view.items.filter((i) => i.value > 0 && !skip.has(i.id) && (!i.name || desk.open)), to = (x, z, what) => { const c = grid.near(x, z, 12); goal = grid.at(c < 0 ? grid.near(x, z, 40) : c); field = grid.field(grid.near(...goal, 12), field || undefined); plan = what; };
  const known = () => job.view.crew.me.code?.filter((v) => v !== null).length === 3;
  const out = () => { const [x, z] = grid.at(job.cells[20]); p.pos = { x, y: 0.02, z }; }; for (let i = 0; i < 40; i++) { job.play('me', sanitizeInput({ seq: ++seq })); job.step(); } out(); // through the elevator's door
  for (let t = 0; t < 60 * 60 * MIN; t++) {
    const now = t / 60, at = [p.pos.x, p.pos.z], input = { forward: 0, right: 0, yaw, pitch: 0, jump: false, sprint: false, crouch: false, use: false }, foe = job.monsters.find((m) => m.kind === 'mascot'), chase = foe && foe.target === 'me' && ['notice', 'hunt', 'windup', 'gloat'].includes(foe.state);
    if (LOG && was !== `${job.mood.here}${chase}`) { was = `${job.mood.here}${chase}`; console.log(`  ${now.toFixed(0)} s ${job.mood.here ? 'he is in' : 'he is out'}${chase ? ', after you' : ''}, restless ${desk.rest}, wrath ${cams.wrath.toFixed(0)}, ${foe ? `${foe.state} ${Math.hypot(foe.x - at[0], foe.z - at[1]).toFixed(0)} m, parting ${job.mood.parting}` : ''}`); }
    if (chase && !hunted) own.chases++; hunted = chase; if (chase) own.chased += 1 / 60;
    if (p.out > 0) { if (!down) { down = true; own.outs++; if (LOG) console.log(`  ${now.toFixed(0)} s knocked out`); } job.view.site.strikes = 0; goal = null; sits = 0; } else if (down) { down = false; out(); }
    if (p.health < health) { own.hits++; if (LOG) console.log(`  ${now.toFixed(0)} s hit`); } health = p.health;
    if (desk.out) own.black += 1 / 60;
    if (p.ride) { // at the monitors
      own.sat += 1 / 60; sits++; const him = cams.him(), seen = him && cams.pins(him);
      const safe = desk.shut.length > 0; if (chase && !safe && !p.ride.up && !desk.out) { job.order('me', { do: 'desk', what: 'shut' }); if (desk.shut.length) { own.shut++; asked = now; } else input.use = true; } // he is coming
      else if (safe) { if (now - asked > 9 && !chase && Math.hypot(foe ? foe.x - at[0] : 99, foe ? foe.z - at[1] : 99) > 5 || now - asked > 25) { job.order('me', { do: 'desk', what: 'shut' }); asked = 0; } }
      else if (desk.boot) { /* nothing to do */ } else if (desk.bad.cams || desk.bad.sound) job.order('me', { do: 'desk', what: 'boot' });
      else if (!known()) { if (sits % 95 === 0) job.order('me', { do: 'desk', what: 'cam', n: (cam = (cam + 1) % eyes.cams.length) }); }
      else if (seen && desk.rest > 0.05 && sits < 60 * 40) { /* keep looking */ } else if (!seen && desk.rest > 0.1 && sits < 60 * 40 && (him || job.mood.out.length)) { if (sits % 50 === 0) job.order('me', { do: 'desk', what: 'cam', n: (cam = (cam + 1) % eyes.cams.length) }); }
      else { // calm. He gets sent as far from the next job as he goes, and off we run
        if (asked < now && him && desk.power > 35 && !desk.wait) { const next = desk.open ? at : [eyes.vault.pos[0], eyes.vault.pos[2]]; let far = 0, best = 0; eyes.cams.forEach((c, k) => { const d = Math.hypot(c.pos[0] - next[0], c.pos[2] - next[1]); if (d > far && k !== cams.last) { far = d; best = k; } }); if (p.ride.cam !== best) job.order('me', { do: 'desk', what: 'cam', n: (cam = best) }); else { job.order('me', { do: 'desk', what: 'lure' }); own.lures++; asked = now + 60; } } else { checked = now; if (p.ride.up) input.use = false; else input.use = true; if (LOG && input.use) console.log(`  ${now.toFixed(0)} s gets up, restless ${desk.rest}, he is ${him ? (him.ghost ? 'standing about' : him.state) : 'gone'}`); }
      }
    } else {
      if (t % 20 === 0 && foe && !chase && Math.hypot(foe.x - at[0], foe.z - at[1]) < 14 && inView(p, foe.x, foe.z, job.sim, 0.5)) look = 40;
      if (chase && (t % 90 === 0 || plan !== 'run')) { const theirs = grid.field(grid.near(foe.x, foe.z)), mine = grid.field(grid.near(...at)); let best = null, far = -1e9; for (let i = 0; i < 24; i++) { const c = job.somewhere(), k = grid.cell(...c), d = Math.min(theirs[k] - mine[k], 40) + Math.min(theirs[k], 90) * 0.3; if (d > far) { far = d; best = c; } } to(...best, 'run'); wait = 0; }
      if (!chase && plan === 'run') goal = null;
      if (!goal && !(wait > 0) && !(p.out > 0)) {
        const near = (l, f) => l.sort((a, b) => f(a) - f(b))[0], far = (x, z) => Math.hypot(x - at[0], z - at[1]);
        if (watcher && desk.out) to(eyes.power.pos[0] + eyes.power.face[0] * 0.8, eyes.power.pos[2] + eyes.power.face[1] * 0.8, 'fuse');
        else if (watcher && (!known() || now - checked > CHECK) && job.sim.level.gear) { const d = near([...eyes.desks], (o) => far(...o.seat)); to(d.seat[0] + d.gear.face[0] * 0.6, d.seat[1] + d.gear.face[1] * 0.6, 'desk'); }
        else if (watcher && known() && !desk.open) to(eyes.vault.pos[0] + eyes.vault.face[0] * 0.9, eyes.vault.pos[2] + eyes.vault.face[1] * 0.9, 'vault');
        else { const i = near(left(), (o) => far(o.x, o.z) - (o.name ? 30 : 0)); if (i) { to(i.x, i.z, 'loot'); goal.item = i; } else { const [x, , z] = job.sim.level.spawn; to(x, z, 'home'); } }
        stuck = 0;
      }
      if (wait > 0 && !chase) wait -= 1 / 60;
      else if (goal) {
        let c = grid.near(...at); const w = grid.w; stuck = Math.hypot(last[0] - at[0], last[1] - at[1]) < 0.02 ? stuck + 1 : Math.max(0, stuck - 0.3); last = at;
        if (Math.hypot(goal[0] - at[0], goal[1] - at[1]) < 0.5 || c < 0 || field[c] < 0 || field[c] < 2 || stuck > 90) { // there
          const { item } = goal, ok = stuck <= 90 && c >= 0 && field[c] >= 0; goal = null;
          if (plan === 'loot') { if (ok && !chase) { own.money += item.value; job.view.items = job.view.items.filter((o) => o !== item); wait = PAUSE; if (own.quota === null && own.money >= job.view.site.quota) own.quota = now; } else skip.add(item.id); }
          else if (plan === 'desk' && ok) { const d = eyes.desks.reduce((a, b) => (Math.hypot(a.seat[0] - at[0], a.seat[1] - at[1]) < Math.hypot(b.seat[0] - at[0], b.seat[1] - at[1]) ? a : b)); cams.sit('me', p, d.gear); sits = 0; own.looks++; if (LOG) console.log(`  ${now.toFixed(0)} s sits down at ${Math.hypot(d.seat[0]-at[0],d.seat[1]-at[1]).toFixed(1)} m, restless ${desk.rest}, power ${desk.power}`); }
          else if (plan === 'fuse' && ok) cams.restart(eyes.power); else if (plan === 'vault' && ok) { for (const k of job.view.crew.me.code) cams.press(k, eyes.vault); if (desk.open) own.vault = now; } else if (plan === 'home') wait = 5;
          if (!ok) p.pos = (([x, z]) => ({ x, y: 0.02, z }))(grid.at(grid.near(...at)));
        } else {
          for (let i = 0; i < 5; i++) { const n = [c - 1, c + 1, c - w, c + w].find((k) => field[k] >= 0 && field[k] < field[c]); if (n === undefined) break; c = n; }
          const [x, z] = grid.at(c), want = Math.atan2(-(x - at[0]), -(z - at[1])), turn = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)); yaw += turn * 0.2; Object.assign(input, { yaw, forward: Math.abs(turn) < 1 ? 1 : 0, sprint: true, jump: t % 97 === 0 && Math.hypot(p.vel.x, p.vel.z) < 0.5 });
        }
      } else if (look > 0) look--;
    }
    job.play('me', sanitizeInput({ seq: ++seq, ...input })); job.step(); if (job.view.stage.kind !== 'site') break;
  }
  job.dispose(); return own;
}

const mean = (l, f) => l.reduce((n, o) => n + f(o), 0) / l.length, row = (name, a, b, d = 1) => console.log(`${name.padEnd(46)} ${a.toFixed(d).padStart(9)} ${b.toFixed(d).padStart(9)}`), all = { with: [], without: [] };
for (let s = 1; s <= RUNS; s++) for (const danger of [1, 2, 3]) for (const watcher of [true, false]) { if (LOG) console.log(`building ${s}, danger ${danger}, ${watcher ? 'with' : 'without'} cameras`); const o = play(s, danger, watcher); all[watcher ? 'with' : 'without'].push(o); if (LOG) console.log(' ', JSON.stringify(o)); }
const { with: A, without: B } = all, quota = (l) => mean(l, (o) => (o.quota !== null ? 1 : 0)) * 100, k = 10 / MIN;
console.log(`${RUNS * 3} jobs of ${MIN} minutes each, alone                cameras   without`);
row('banked ($)', mean(A, (o) => o.money), mean(B, (o) => o.money), 0); row('quota made (% of jobs)', quota(A), quota(B), 0); row('  after (s)', mean(A.filter((o) => o.quota), (o) => o.quota), mean(B.filter((o) => o.quota), (o) => o.quota), 0);
row('chases per 10 min', mean(A, (o) => o.chases) * k, mean(B, (o) => o.chases) * k); row('hits per 10 min', mean(A, (o) => o.hits) * k, mean(B, (o) => o.hits) * k); row('knock-outs per 10 min', mean(A, (o) => o.outs) * k, mean(B, (o) => o.outs) * k);
row('time spent being chased (%)', (mean(A, (o) => o.chased) / MIN / 60) * 100, (mean(B, (o) => o.chased) / MIN / 60) * 100); row('vault opened (% of jobs)', mean(A, (o) => (o.vault ? 100 : 0)), mean(B, (o) => (o.vault ? 100 : 0)), 0); row('  after (s)', mean(A.filter((o) => o.vault), (o) => o.vault), 0, 0);
row('time at a desk (%)', (mean(A, (o) => o.sat) / MIN / 60) * 100, 0); row('visits', mean(A, (o) => o.looks), 0); row('time without power (s)', mean(A, (o) => o.black), 0); row('lures', mean(A, (o) => o.lures), 0); row('shutters dropped', mean(A, (o) => o.shut), 0); void EYES;
