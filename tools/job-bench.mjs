// Job bench: plays whole contracts in Node, on every kind of place, and checks the rules.
//   node tools/job-bench.mjs
// Bots cheat at walking (they are placed next to things) so this tests rules, not routes.
import { loadPhysics } from '../shared/sim/physics.js';
import { Job } from '../shared/sim/job.js';
import { SITE_IDS, SITES } from '../shared/levels/sites.js';
import { MONSTERS } from '../shared/constants/goods.js';
import { JOB } from '../shared/constants/game.js';
import { sanitizeInput } from '../shared/schemas/input.js';
import { eyeOf } from '../shared/sim/interact.js';
import { fits } from '../shared/sim/player-move.js';
import { PLAYER } from '../shared/constants/game.js';

const R = await loadPhysics(), results = [];
const check = (name, ok, value = '') => results.push({ name, ok: !!ok, value: String(value) });
let seq = 0;
const tick = (job, input = {}) => { const p = job.sim.players.get('me'); job.play('me', sanitizeInput({ seq: ++seq, yaw: p.yaw, pitch: p.pitch, ...input })); job.step(); };
const aim = (p, [x, y, z]) => { const e = eyeOf(p); p.yaw = Math.atan2(-(x - e.x), -(z - e.z)); p.pitch = Math.atan2(y - e.y, Math.hypot(x - e.x, z - e.z)); };
// Stands somewhere sensible near a point, looks at it and presses E.
const use = (job, at, done = () => true) => {
  const p = job.sim.players.get('me');
  for (const crouch of [false, true]) for (const r of [0.8, 1.1, 1.4, 1.7]) for (let a = 0; a < 12; a++) for (const y of [0.02, at[1] + 0.02]) {
    const x = at[0] + Math.cos(a / 12 * 6.283) * r, z = at[2] + Math.sin(a / 12 * 6.283) * r;
    if (!fits(job.sim, x, y, z, crouch ? PLAYER.crouchHalfHeight : PLAYER.halfHeight)) continue;
    p.pos = { x, y, z }; p.vel = { x: 0, y: 0, z: 0 }; p.crouched = crouch; p.mode = 'walk';
    aim(p, at);
    const was = job.changed; tick(job, { use: true, crouch });
    if (job.changed !== was && done()) return true;
    if (p.hide >= 0) job.unhide(p); // got in the locker underneath by mistake
  }
  return false;
};

// Headquarters: take a contract, shop, dress, drive.
{
  const job = new Job(R, { seed: 5, saved: { money: 5000 } });
  job.addPlayer('me', {});
  const spot = (id) => job.sim.level.spots.find((s) => s.id === id).pos;
  use(job, spot('van')); check('no contract, no van', job.view.stage.kind === 'hq');
  use(job, spot('shop:pockets')); check('shop sells', job.view.up.pockets === 1 && job.view.money === 4300, job.view.money);
  const hat = job.view.crew.me.outfit.hat; use(job, spot('dress:hat')); check('lockers change your hat', job.view.crew.me.outfit.hat !== hat);
  use(job, spot('contract:1')); check('contract taken', job.view.chosen === 1);
  use(job, spot('van')); check('van drives to the site', job.view.stage.kind === 'site' && job.view.stage.site === job.view.contracts[1].site);
  job.dispose();
}

for (const site of SITE_IDS) {
  let reached = 0, items = 0, met = 0, hid = 0, chased = 0, caughtYou = 0, cost = 0, steps = 0, outside = 0, runs = 0, quota = 0, total = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const job = new Job(R, { seed, start: { kind: 'site', site, seed, danger: 1 } }), v = job.view;
    const p = job.addPlayer('me', {});
    runs++; quota += v.site.quota; total += v.items.reduce((n, i) => n + i.value, 0);
    // Left alone for a minute, monsters roam without leaving the building or breaking.
    p.hide = -2; p.pos.y = 0;
    const t0 = performance.now();
    for (let t = 0; t < 3600; t++) { tick(job); steps++; for (const m of job.monsters) if (!Number.isFinite(m.x + m.z) || !(m.is.ghost ? Math.abs(m.x) < 60 && Math.abs(m.z) < 60 : job.sim.level.rooms.some((r) => m.x > r.x && m.x < r.x + r.w && m.z > r.z && m.z < r.z + r.d))) outside++; /* walls do not stop a ghost */ }
    cost += performance.now() - t0;
    p.hide = -1;
    // Standing in the open near it: it notices, chases, and gets you.
    const m = job.monsters[0]; m.be('roam'); m.goal = null; m.rest = 5;
    const spot = job.grid.at(job.cells.reduce((b, c) => { const [x, z] = job.grid.at(c), d = Math.abs(Math.hypot(x - m.x, z - m.z) - 4) + (job.grid.open(m.x, m.z, x, z) ? 0 : 50); return d < b[1] ? [c, d] : b; }, [0, 1e9])[0]);
    p.pos = { x: spot[0], y: 0.02, z: spot[1] }; p.light = false;
    m.yaw = Math.atan2(-(p.pos.x - m.x), -(p.pos.z - m.z));
    let hunted = false; const full = p.health;
    for (let t = 0; t < 600 && p.health === full; t++) { const [bx] = [Math.sin(t / 8)]; tick(job, { forward: bx > 0 ? 1 : -1, sprint: true, yaw: p.yaw }); hunted ||= m.state === 'hunt'; }
    if (hunted) chased++; if (p.health < full) caughtYou++;
    // Hiding unseen: it forgets you.
    job.monsters.length = 0;
    const l = job.sim.level.lockers[0];
    if (use(job, [l.pos[0] + l.face[0] * 0.3, 1.3, l.pos[2] + l.face[1] * 0.3]) && p.hide >= 0) { tick(job, { forward: 1 }); tick(job, { use: true }); if (p.hide < 0 && fits(job.sim, p.pos.x, p.pos.y + 0.02, p.pos.z, PLAYER.halfHeight)) hid++; }
    // Every item can be picked up and banked, and home we go.
    for (const it of [...v.items]) { items++; if (use(job, [it.x, it.y + 0.15, it.z], () => it.by === 'me')) { reached++; use(job, job.sim.level.van.hopper); } }
    if (v.site.banked >= v.site.quota) met++;
    use(job, job.sim.level.van.lever);
    if (v.stage.kind !== 'hq' || v.money <= 0) met--;
    job.dispose();
  }
  const n = SITES[site].name;
  check(`${n}: loot can be picked up`, reached === items, `${reached} of ${items}`);
  check(`${n}: quota met, drives home paid`, met === runs, `${met} of ${runs}, quota ${Math.round((quota / total) * 100)}% of the loot`);
  check(`${n}: lockers let you in and out`, hid === runs, `${hid} of ${runs}`);
  check(`${n}: ${MONSTERS[SITES[site].monster].name} hunts and hits`, chased === runs && caughtYou === runs, `${chased}, ${caughtYou} of ${runs}`);
  check(`${n}: monsters stay inside`, outside === 0, outside);
  check(`${n}: a step is cheap`, cost / steps < 1, `${(cost / steps).toFixed(3)} ms`);
}

// Fighting back: zap, daze, trap, haul.
{
  const job = new Job(R, { seed: 3, start: { kind: 'site', site: 'house', seed: 3 } }), v = job.view, p = job.addPlayer('me', {});
  use(job, job.sim.level.van.catalyst); check('takes a catalyst', v.items.some((i) => i.by === 'me' && i.kind === 'catalyst'));
  const m = job.monsters[0], c = job.grid.at(job.cells.find((k) => { const [x, z] = job.grid.at(k), d = Math.hypot(x - m.x, z - m.z); return d > 2 && d < 3 && job.grid.open(m.x, m.z, x, z); }));
  p.pos = { x: c[0], y: 0.02, z: c[1] };
  let t = 0; const x = m.x, z = m.z;
  for (; t < 60 * 30 && m.state !== 'dazed'; t++) { m.x = x; m.z = z; p.health = 100; p.battery = 100; p.pos = { x: c[0], y: 0.02, z: c[1] }; aim(p, [m.x, m.y + 1.2, m.z]); tick(job, { fire: true }); }
  check('the zapper wears a monster down', m.state === 'dazed', `${(t / 60).toFixed(1)} s of zapping`);
  use(job, [m.x, 0.5, m.z]); const can = v.items.find((i) => i.kind === 'caught');
  check('a dazed monster goes in the catalyst', can && !job.monsters.length, can?.value);
  if (can) { use(job, [can.x, can.y + 0.15, can.z]); check('a full one is heavy', can.by === 'me' && p.pace < 0.9, p.pace.toFixed(2)); use(job, job.sim.level.van.hopper); check('and pays', v.site.banked >= 2000, v.site.banked); }
  for (let k = 0; k < JOB.strikes; k++) { job.hit('me', 999, { x: 0, z: 0, is: MONSTERS.lodger }); for (let i = 0; i < 60 * (JOB.outTime + 0.2); i++) tick(job); }
  check('three knock-outs lose the contract', v.stage.kind === 'hq' && v.last && !v.last.paid);
  job.dispose();
}
const w = Math.max(...results.map((r) => r.name.length));
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name.padEnd(w)}  ${r.value}`);
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} check(s) failed` : `\nall ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
