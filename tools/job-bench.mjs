// Job bench: plays whole contracts in Node, on every kind of place, and checks the rules.
//   node tools/job-bench.mjs
// Bots cheat at walking (they are placed next to things) so this tests rules, not routes.
import { CHARON_LINES, TALK } from '../shared/constants/charon.js';
import { boatAt, riverAt } from '../shared/sim/rides.js';
import { loadPhysics } from '../shared/sim/physics.js';
import { FILES, Job, PAPERS } from '../shared/sim/job.js';
import { SITE_IDS, SITES, hostOf } from '../shared/levels/sites.js';
import { GOODS, SHOP, MONSTERS, MONSTER_IDS } from '../shared/constants/goods.js';
import { AIM, ARMS, GUNS, RELICS, RELIC_ODDS, pickRelic } from '../shared/constants/weapons.js';
import { ERRANDS, ERRAND_IDS, PASSES, SECRET, STAFF } from '../shared/constants/errands.js';
import { Monster, fall, holds, stun } from '../shared/sim/monsters.js';
import { CAN } from '../shared/constants/horror.js';
import { BUGS } from '../shared/constants/places.js';
import { RANGE } from '../shared/constants/range.js';
import { pushHome } from './bots.mjs';
import { arcadeRules } from './arcade-rules.mjs';
import { EMOTES, WHEEL, afterJob, cleanCareer, isOpen } from '../shared/constants/emotes.js';
import { JOB } from '../shared/constants/game.js';
import { sanitizeInput } from '../shared/schemas/input.js';
import { clearLine, eyeOf, findTarget, haul } from '../shared/sim/interact.js';
import { canTake, cartFits } from '../shared/sim/cart.js';
import { easeLook, facing, gapOf } from '../shared/sim/hideout.js';
import { GAPS } from '../shared/constants/lockers.js';
import { spread } from '../shared/sim/weapons.js';
import { newBody, stepLoose } from '../shared/sim/carry.js';
import { seededRandom } from '../shared/sim/math.js';
import { fits } from '../shared/sim/player-move.js';
import { CART, PLAYER } from '../shared/constants/game.js';

const R = await loadPhysics(), results = [];
const check = (name, ok, value = '') => results.push({ name, ok: !!ok, value: String(value) });
// Emotes you earn: what a finished job counts for, and what a broken or cheating save turns into.
{
  const none = cleanCareer(null), pay = (o) => ({ paid: true, goods: 1900, earned: 1000, caught: 0, ...o }), one = afterJob(none, pay()), lost = afterJob(none, pay({ paid: false, caught: 2 }));
  check('the first finished job opens the bow', one.opened.map((e) => e.id).join() === 'bow' && one.career.wheel.includes('bow') && one.career.earned === 1000, JSON.stringify(one.career));
  check('a lost job pays nothing, but a caught monster counts', lost.career.jobs === 0 && lost.career.earned === 0 && lost.opened.map((e) => e.id).join() === 'error');
  let c = none, all = 0; for (let i = 0; i < 12; i++) { const r = afterJob(c, pay({ caught: i % 2 })); c = r.career; all += r.opened.length; }
  check('a dozen jobs open them all, once each', all === EMOTES.filter((e) => e.need).length && c.wheel.length === WHEEL && EMOTES.every((e) => isOpen(e, c)));
  const bad = cleanCareer({ jobs: 'x', caught: -4, earned: Infinity, wheel: ['payday', 'wave', 'wave', '__proto__', 7] });
  check('nobody dances what they have not earned', bad.wheel.join() === 'wave' && !bad.jobs && !bad.caught && !bad.earned, JSON.stringify(bad));
}
let seq = 0;
const tick = (job, input = {}) => { const p = job.sim.players.get('me'); job.play('me', sanitizeInput({ seq: ++seq, yaw: p.yaw, pitch: p.pitch, ...input })); job.step(); };
const aim = (p, [x, y, z]) => { const e = eyeOf(p); p.yaw = Math.atan2(-(x - e.x), -(z - e.z)); p.pitch = Math.atan2(y - e.y, Math.hypot(x - e.x, z - e.z)); };
// Stands somewhere sensible near a point, looks at it and presses E.
const use = (job, at, done = () => true) => {
  const p = job.sim.players.get('me');
  for (const crouch of [false, true]) for (const r of [0.8, 1.1, 1.4, 1.7]) for (let a = 0; a < 12; a++) for (const y of [0.02, at[1] + 0.02]) {
    const x = at[0] + Math.cos(a / 12 * 6.283) * r, z = at[2] + Math.sin(a / 12 * 6.283) * r;
    if (job.sim.level.pits?.some((o) => o.open && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1)) continue; // nobody stands on the river
    if (!fits(job.sim, x, y, z, crouch ? PLAYER.crouchHalfHeight : PLAYER.halfHeight)) continue;
    p.pos = { x, y, z }; p.vel = { x: 0, y: 0, z: 0 }; p.crouched = crouch; p.mode = 'walk';
    aim(p, at);
    const was = job.changed; tick(job, { use: true, crouch });
    if (job.changed !== was && done()) return true;
    if (p.ride?.kind === 'boat' && job.sim.level.gear.every((g) => g.kind !== 'dock' || g.pos[0] !== at[0])) p.ride = null; // reaching over the river, Charon caught it
    if (p.hide >= 0) job.unhide(p); // got in the locker underneath by mistake
  }
  return false;
};

// The cardboard monsters in the training room: every weapon knocks them over, they rise, and it costs nothing.
{
  const job = new Job(R, { seed: 9, quick: true, saved: { money: 0 } }), v = job.view, p = job.addPlayer('me', {}), cards = job.sim.level.range, stand = [-11.3, 0.02, -1.2];
  const shoot = (n, how = {}) => { const c = cards[n]; for (let i = 0; i < 90 && !v.range[n]; i++) { Object.assign(p.pos, { x: how.x ?? stand[0], y: 0.02, z: how.z ?? c.z }); Object.assign(p.vel, { x: 0, y: 0, z: 0 }); p.battery = 100; aim(p, [c.x, (c.low + c.high) / 2, c.z]); tick(job, { fire: i % 12 < 6 }); } return v.range[n]; };
  check('everybody has a gun to practise with, whatever they own', v.crew.me.bag.includes('pistol'), v.crew.me.bag.join());
  const news = []; const tell = job.arsenal.tell.bind(job.arsenal); job.arsenal.tell = (...a) => { news.push(a); return tell(...a); };
  const fell = shoot(0); check('a hit knocks a cutout over, away from you', fell === -1, fell); check('with one tock, that says which and who', news.filter((e) => e[0] === 'tock').length === 1 && news.find((e) => e[0] === 'tock')[1] === 0 && news.find((e) => e[0] === 'tock')[5] === 'me');
  let secs = 0; while (v.range[0] && secs < 10) { tick(job); secs += 1 / 60; } check('and it stands up again after a few seconds', !v.range[0] && Math.abs(secs - RANGE.lies) < 0.3, `${secs.toFixed(1)} s`);
  for (let i = 0; i < 1500 && v.range.some(Boolean); i++) tick(job);
  const all = cards.map((c, n) => shoot(n, { x: c.x + 3 })); check('every one of them can be hit', all.every((k) => k === -1), all.join()); 
  p.battery = 20; for (let i = 0; i < 60 * 40; i++) tick(job); check('the battery you spend comes back', p.battery > 95, p.battery.toFixed(0)); check('all of them are up again', v.range.every((k) => k === 0));
  Object.assign(p.pos, { x: cards[0].x + 1.4, y: 0.02, z: cards[0].z }); for (let i = 0; i < 40; i++) tick(job, { yaw: Math.PI / 2, pitch: 0, forward: 1, sprint: true }); check('running into one knocks it over too', v.range[0] === -1);
  const b = job.addPlayer('b', {}), was = b.health; const c = cards[1]; for (let i = 0; i < 1500 && v.range.some(Boolean); i++) { Object.assign(p.pos, { x: stand[0], z: stand[2] }); tick(job); }
  for (let i = 0; i < 90; i++) { Object.assign(b.pos, { x: -14, y: 0.02, z: c.z }); Object.assign(p.pos, { x: stand[0], y: 0.02, z: c.z }); aim(p, [-14, 1.1, c.z]); p.battery = 100; tick(job, { fire: i % 12 < 6 }); } check('and nobody in the line of fire is hurt', b.health === was && !(v.crew.b.wound > 0), b.health);
  const { staff } = job.sim.level; check('the two colleagues have no health to lose', !job.monsters.length && Object.keys(staff).length === 2); job.dispose();
}

// Headquarters: take a contract, shop, dress, drive.
{
  const job = new Job(R, { seed: 5, quick: true, saved: { money: 5000, up: { pockets: 1 } } }), v = job.view, p = job.addPlayer('me', {});
  const spot = (id) => job.sim.level.spots.find((s) => s.id === id).pos;
  use(job, spot('van')); check('no contract, no van', v.stage.kind === 'hq');
  check('old pockets became a stronger beam', v.up.beam === 1);
  job.order('me', { do: 'buy', what: 'suit' }); check('shop sells', v.up.suit === 1 && v.money === 4500 && p.health === 125, v.money);
  job.order('me', { do: 'buy', what: 'medkit' }); check('and first aid kits', v.kits === 1);
  for (const bad of [null, 5, {}, { do: 'buy', what: '__proto__' }, { do: 'buy' }, { do: 'contract', n: 9 }, { do: 'dress', outfit: { hat: 1e9 } }]) job.order('me', bad);
  check('nonsense orders do nothing', v.money === 4420 && v.chosen === -1);
  job.order('me', { do: 'dress', outfit: { color: 3, hat: 2 } }); check('the locker changes your look', v.crew.me.outfit.hat === 2 && v.crew.me.outfit.color === 3);
  for (const id of ['open:board', 'open:shop', 'open:locker']) { aim(p, spot(id)); p.pos = { x: spot(id)[0] + (id === 'open:shop' ? 1 : id === 'open:locker' ? -1 : 0), y: 0.02, z: spot(id)[2] + (id === 'open:board' ? 1 : 0) }; aim(p, spot(id)); check(`E finds ${id}`, findTarget(job.sim, v, [], 'me')?.id === id); }
  job.order('me', { do: 'contract', n: 1 }); check('contract taken', v.chosen === 1);
  use(job, spot('van')); check('the van sets off', v.stage.kind === 'van');
  check('special files are only in the cabinet', v.contracts.length === PAPERS + FILES && v.contracts.every((c, i) => !!SITES[c.site].special === i >= PAPERS) && new Set(v.contracts.slice(0, PAPERS).map((c) => c.site)).size === PAPERS);
  for (let i = 0; i < 60; i++) tick(job); check('and arrives at the site', v.stage.kind === 'site' && v.stage.site === v.contracts[1].site);
  check('three traps each', v.crew.me.traps === 3);
  job.dispose();
}

// Errands and hall passes: the two at headquarters, what they want, and the locked rooms.
{
  const hq = (saved) => { const job = new Job(R, { seed: 9, quick: true, saved }); return { job, v: job.view, p: job.addPlayer('me', {}) }; }, ask = (job, who, act) => job.order('me', { do: 'errand', who, act });
  const stand = (job, p, at, dx, dz, y = 0.02) => { p.pos = { x: at[0] + dx, y, z: at[2] + dz }; p.vel = { x: 0, y: 0, z: 0 }; p.mode = 'walk'; p.crouched = false; aim(p, at); };
  const { job, v, p } = hq({ money: 100 }), { staff, chairs, spots } = job.sim.level, seen = (id) => findTarget(job.sim, v, [], 'me', [])?.id === id;
  check('everybody at headquarters can be talked to', Object.keys(staff).every((who) => { const at = spots.find((s) => s.id === `open:${who}`).pos; return [0, 1, 2, 3].some((k) => { const [dx, dz] = [[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]][k]; stand(job, p, at, dx, dz); return fits(job.sim, p.pos.x, 0.02, p.pos.z, PLAYER.halfHeight) && seen(`open:${who}`); }); }));
  check('an old save has no passes and no errands done', v.passes === 0 && v.questsDone === 0 && Object.keys(STAFF).every((who) => v.errands[who].state === 'offer' && !v.errands[who].met));
  check('what they want is from a place on the board', Object.values(v.errands).every((e) => v.contracts.some((c) => c.site === ERRANDS[e.id].site)));
  const was = JSON.stringify(v.errands); for (const bad of [{}, { who: '__proto__', act: 'take' }, { who: 'hatch' }, { who: 'hatch', act: 'give' }, { who: 'norm', act: 'drop' }, { who: ['hatch', 1], act: 'take' }, { who: 'constructor', act: 'meet' }]) job.order('me', { do: 'errand', ...bad });
  check('nonsense errands do nothing', JSON.stringify(v.errands) === was && v.questsDone === 0 && v.passes === 0);
  ask(job, 'hatch', 'meet'); ask(job, 'hatch', 'meet'); check('Miss Hatch gives you one hall pass, once', v.passes === PASSES.first);
  ask(job, 'hatch', 'take'); ask(job, 'norm', 'take'); check('saying yes', v.errands.hatch.state === 'taken' && v.errands.norm.state === 'taken');
  let away = 0; for (let i = 0; i < 40; i++) { v.day++; job.offerContracts(); if (!Object.values(v.errands).every((e) => v.contracts.some((c) => c.site === ERRANDS[e.id].site))) away++; if (new Set(v.contracts.slice(0, PAPERS).map((c) => c.site)).size < PAPERS) away++; }
  check('and its place stays on the board, day after day', away === 0, away);
  // Every seat: down, look round, and up again onto free floor.
  let sat = 0; for (const [k, c] of chairs.entries()) {
    for (const [dx, dz] of [[c.face[0] * 1.2, c.face[1] * 1.2], [c.face[0] * 1.2 + c.face[1] * 0.5, c.face[1] * 1.2 + c.face[0] * 0.5]]) { stand(job, p, [c.pos[0], c.seat, c.pos[2]], dx, dz); if (seen(`sit:${k}`)) break; }
    tick(job, { use: true }); const down = p.ride?.kind === 'seat'; for (let i = 0; i < 20; i++) tick(job, { forward: 1 }); const stays = !!p.ride; tick(job); tick(job, { yaw: 1 }); const still = !!p.ride; tick(job, { forward: 1 });
    if (down && stays && still && !p.ride && fits(job.sim, p.pos.x, p.pos.y, p.pos.z, PLAYER.halfHeight)) sat++;
  }
  check('you can sit on every chair and get up again', sat === chairs.length, `${sat} of ${chairs.length}`);
  const c = chairs[1]; job.addPlayer('you', {}); Object.assign(job.sim.players.get('you'), { ride: { kind: 'seat', at: 1, free: false } }); job.sim.players.get('you').pos = { x: c.pos[0], y: -0.27, z: c.pos[2] };
  stand(job, p, [c.pos[0], c.seat, c.pos[2]], 1.2, 0); const t = findTarget(job.sim, v, [], 'me', [{ x: c.pos[0], y: -0.27, z: c.pos[2], id: 'you' }]); tick(job, { use: true }); check('one to a chair', !(t?.id === 'sit:1' && t.able) && !p.ride, t?.label); job.dispose();

  // Every errand: found where it should be, brought home, handed over.
  let same = 0, found = 0, home = 0, paid = 0, sums = 0, places = ''; const runs = ERRAND_IDS.length;
  for (const id of ERRAND_IDS) {
    const { who, site, pay } = ERRANDS[id], saved = { money: 0, passes: 2, questsDone: 4, errands: { [who]: { id, state: 'taken', met: true } } }, start = { kind: 'site', site, seed: 77, danger: 1 };
    const at = [0, 1].map(() => { const j = new Job(R, { seed: 9, quick: true, saved, start }), i = j.view.items.find((o) => o.quest); j.dispose(); return JSON.stringify(i); }); if (at[0] && at[0] === at[1]) same++;
    const job = new Job(R, { seed: 9, quick: true, saved, start }), v = job.view, p = job.addPlayer('me', {}), i = v.items.find((o) => o.quest); for (let k = 0; k < 40; k++) tick(job); job.clear();
    if (use(job, [i.x, i.y + 0.15, i.z], () => i.by === 'me')) found++; else places += ` ${id}`;
    const { lift } = job.sim.level; job.letGo('me'); Object.assign(i, { x: lift.spawn[0], y: 0.02, z: lift.spawn[2] }); if (i.value === 0) sums++;
    p.pos = { x: lift.spawn[0], y: 0.02, z: lift.spawn[2] }; job.finish(true); if (v.errands[who].state === 'got') home++;
    for (let k = 0; k < 400 && v.stage.kind !== 'hq'; k++) tick(job); job.order('me', { do: 'errand', who, act: 'give' }); job.order('me', { do: 'errand', who, act: 'give' });
    if (v.questsDone === 5 && v.passes === 2 + (pay.passes || 0) && v.errands[who].state === 'rest' && v.done.includes(id)) paid++; job.dispose();
  }
  check('every errand is in its building, the same for everybody', same === runs, same); check('and can be picked up', found === runs, `${found}${places}`); check('it is not worth money', sums === runs);
  check('in the elevator it comes home', home === runs, home); check('handing it over pays, and counts, exactly once', paid === runs, paid);
  const left = new Job(R, { seed: 9, quick: true, saved: { errands: { hatch: { id: 'xray', state: 'taken' } } }, start: { kind: 'site', site: 'hospital', seed: 77 } }); left.addPlayer('me', {}); left.finish(true); check('left behind, it can be looked for again', left.view.errands.hatch.state === 'taken'); left.dispose();
  // Saved and loaded.
  const a = hq({ passes: 3, questsDone: 7, done: ['duck', 'nope', 'duck'], errands: { norm: { id: 'teeth', state: 'got', met: true }, hatch: { id: 'teeth', state: 'taken' } } }), kept = JSON.parse(JSON.stringify(a.job.save)), b = hq(kept);
  check('passes, errands and the count are saved', b.v.passes === 3 && b.v.questsDone === 7 && b.v.done.join() === 'duck' && b.v.errands.norm.state === 'got' && b.v.errands.norm.id === 'teeth' && b.v.errands.hatch.id !== 'teeth'); a.job.dispose(); b.job.dispose();
  const c2 = hq({ passes: 1e9, questsDone: 'x', done: 5, errands: [1] }); check('and a broken save is mended', c2.v.passes === PASSES.most && c2.v.questsDone === 0 && c2.v.errands.hatch.state === 'offer'); c2.job.dispose();

  // The locked room, in every kind of place.
  let rooms = 0, shut = 0, asks = 0, opens = 0, spent = 0, out = 0, inside = 0, grid = 0, quota = 0, relics = 0, worst = '';
  for (const site of SITE_IDS) for (let seed = 1, n = 0; n < 3 && seed < 60; seed++) {
    const job = new Job(R, { seed, quick: true, saved: { passes: 1 }, start: { kind: 'site', site, seed } }), { level } = job.sim, s = level.secret, v = job.view, p = job.addPlayer('me', {}); if (!s) { job.dispose(); continue; }
    n++; rooms++; for (let k = 0; k < 40; k++) tick(job); job.clear();
    const room = level.rooms[s.room], within = (i) => i.x > room.x && i.x < room.x + room.w && i.z > room.z && i.z < room.z + room.d, good = v.items.filter(within);
    if (good.some((i) => RELICS[i.kind])) relics++;
    if (good.length === SECRET.loot || good.length === SECRET.loot + 1) inside++; if (v.items.filter((i) => !within(i)).reduce((t, i) => t + i.value, 0) >= v.site.quota * 1.3) quota++;
    if (job.cells.every((c) => { const [x, z] = job.grid.at(c); return !within({ x, z }); })) grid++;
    const past = [s.door[0] + s.face[0] * 0.9, 1.1, s.door[2] + s.face[1] * 0.9], before = { x: s.door[0] - s.face[0] * 0.9, y: 1.1, z: s.door[2] - s.face[1] * 0.9 }, to = { x: past[0], y: 1.1, z: past[2] };
    if (v.site.secret === 'shut' && !clearLine(job.sim, before, to, 0)) shut++;
    const face = () => { p.pos = { x: before.x, y: 0.02, z: before.z }; p.vel = { x: 0, y: 0, z: 0 }; p.mode = 'walk'; p.crouched = false; aim(p, s.reader); };
    v.passes = 0; face(); const no = findTarget(job.sim, v, [], 'me', []); tick(job, { use: true }); if (no?.id === 'secret:out' && !no.able && v.site.secret === 'shut') asks++; else worst ||= `${site} ${seed}: ${no?.label}`;
    p.pos = { x: past[0], y: 0.02, z: past[2] }; aim(p, s.inner); const free = findTarget(job.sim, v, [], 'me', []); if (free?.id === 'secret:in' && free.able) out++; else worst ||= `${site} ${seed} inside: ${free?.label}`;
    v.passes = 2; face(); tick(job, { use: true }); if (v.passes === 1) spent++; if (v.site.secret === 'open' && clearLine(job.sim, before, to, 0)) opens++; job.dispose();
  }
  check('locked rooms are locked', shut === rooms, `${shut} of ${rooms}`); check('without a hall pass the door says so', asks === rooms, `${asks} ${worst}`); check('a hall pass opens it', opens === rooms, opens); check('and is spent', spent === rooms, spent);
  check('from inside it opens for nothing', out === rooms, out); check('something good is in there', inside === rooms, `${inside}, an artifact in ${relics}`); check('which the quota does not count on', quota === rooms, quota); check('and nothing that hunts gets in', grid === rooms, grid);
}

for (const site of SITE_IDS) {
  let reached = 0, items = 0, met = 0, hid = 0, chased = 0, caughtYou = 0, cost = 0, steps = 0, outside = 0, runs = 0, quota = 0, total = 0, early = 0, dollars = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const job = new Job(R, { seed, quick: true, start: { kind: 'site', site, seed, danger: 1 } }), v = job.view;
    const p = job.addPlayer('me', {});
    runs++; quota += v.site.quota; dollars += v.site.quota; total += v.items.reduce((n, i) => n + i.value, 0);
    const lift = job.sim.level.lift;
    for (let i = 0; i < 40; i++) tick(job); // the elevator arrives
    // Left alone for a minute, monsters roam without leaving the building or breaking.
    p.hide = -2; p.pos.y = 0;
    const t0 = performance.now();
    for (let t = 0; t < 3600; t++) { tick(job); steps++; for (const m of job.monsters) if (!Number.isFinite(m.x + m.z) || !(job.sim.level.rooms.some((r) => m.x > r.x && m.x < r.x + r.w && m.z > r.z && m.z < r.z + r.d))) outside++; }
    cost += performance.now() - t0;
    p.hide = -1;
    // In the first forty seconds nobody is there at all (how it goes on: brain-bench.mjs).
    const dry = job.cells.filter((c) => { const [x, z] = job.grid.at(c); return !job.sim.level.noGo?.some((o) => x > o.x0 - 3 && x < o.x1 + 3 && z > o.z0 - 3 && z < o.z1 + 3); }), beside = job.grid.at(dry[Math.floor(dry.length / 2)]);
    p.pos = { x: beside[0], y: 0.02, z: beside[1] };
    { const fresh = new Job(R, { seed: seed, quick: true, start: job.start || { kind: 'site', site, seed } }), q = fresh.addPlayer('me', {}); for (let t = 0; t < 39 * 60; t++) { tick(fresh); if (fresh.monsters.length || q.health < 100) { early++; break; } } fresh.dispose(); }
    job.mood.calm = 0;
    // Standing in the open near it: it notices, chases, and gets you.
    const m = job.monsters[0]; m.be('roam'); m.goal = null; m.rest = 5; m.lit = 0; m.aware.clear(); m.target = null;
    const spot = job.grid.at(job.cells.reduce((b, c) => { const [x, z] = job.grid.at(c), d = Math.abs(Math.hypot(x - m.x, z - m.z) - 4) + (job.grid.open(m.x, m.z, x, z) && clearLine(job.sim, { x: m.x, y: 1.2, z: m.z }, { x, y: 1.2, z }) ? 0 : 50) + (job.grid.inSafe(x, z) || job.grid.rise(x, z) > 0.1 ? 90 : 0); return d < b[1] ? [c, d] : b; }, [0, 1e9])[0]);
    p.pos = { x: spot[0], y: 0.02, z: spot[1] };
    m.yaw = Math.atan2(-(p.pos.x - m.x), -(p.pos.z - m.z));
    if (m.is.airs) { const s = (m.is.airs === 'lockers' ? job.sim.level.lockers : job.sim.level.screens.filter((o) => o.set)).find((o) => !job.grid.inSafe(o.front[0], o.front[2])), c = job.grid.at(job.cells.reduce((b, c) => { const [x, z] = job.grid.at(c), d = Math.abs(Math.hypot(x - s.front[0], z - s.front[2]) - 3) + (job.grid.inSafe(x, z) || job.grid.rise(x, z) > 0.1 ? 90 : 0); return d < b[1] ? [c, d] : b; }, [0, 1e9])[0]); p.pos = { x: c[0], y: 0.02, z: c[1] }; m.be('aired'); m.wait = 0; }
    let hunted = false; const full = p.health, home = { ...p.pos };
    for (let t = 0; t < (m.is.airs ? 1500 : 600) && p.health === full; t++) { const [bx] = [Math.sin(t / 8)]; tick(job, { forward: bx > 0 ? 1 : -1, sprint: true, yaw: Math.atan2(m.x - p.pos.x, m.z - p.pos.z) }); /* back turned: the Grub fears the lamp */ if (Math.hypot(p.pos.x - home.x, p.pos.z - home.z) > 4) p.pos = { ...home }; hunted ||= job.monsters.some((o) => o.state === 'hunt'); /* or the other one, while this one waits its turn */ }
    if (process.env.WHY && (!hunted || p.health === full)) console.log('hunt', site, seed, m.kind, m.state, m.x, m.z, p.pos, job.sim.level.rooms.filter((r) => p.pos.x > r.x && p.pos.x < r.x + r.w && p.pos.z > r.z && p.pos.z < r.z + r.d).map((r) => r.type)); if (hunted) chased++; if (p.health < full) caughtYou++;
    // Hiding unseen: it forgets you.
    job.clear();
    const l = job.sim.level.lockers[0];
    if (use(job, [l.pos[0] + l.face[0] * 0.3, 1.3, l.pos[2] + l.face[1] * 0.3]) && p.hide >= 0) { tick(job, { forward: 1 }); tick(job, { use: true }); if (p.hide < 0 && fits(job.sim, p.pos.x, p.pos.y + 0.02, p.pos.z, PLAYER.halfHeight)) hid++; }
    if (process.env.WHY && hid < runs) console.log('locker', site, seed, p.hide, p.pos, l);
    for (let t = 0; t < 400 && p.out > 0; t++) tick(job); // it may have stepped back into the river
    // Every item can be picked up and banked, and home we go.
    { const { cams } = job.places; if (cams) for (const k of cams.eyes.code) cams.press(k, cams.eyes.vault); } // the arcade's vault first
    for (const it of [...v.items]) { items++; if (it.kind === 'medkit' || RELICS[it.kind]) { if (use(job, [it.x, it.y + 0.15, it.z], () => !v.items.includes(it))) reached++; continue; } const grab = () => use(job, [it.x, it.y + 0.15, it.z], () => it.by === 'me'), again = () => { for (let t = 0; t < 900 && p.out > 0; t++) tick(job); return grab(); }; /* fell into the Styx reaching for what floats there */ if (grab() || (p.out > 0 && again())) { reached++; job.stow(it); } else if (process.env.WHY) console.log('missed', it.kind, it.x, it.y, it.z, it.slot, job.bodies.get(it.id)?.drift, p.ride?.kind, p.out); }
    if (process.env.WHY && reached < items) console.log('loot', site, seed, reached, items, p.out, p.health, v.stage.kind, v.site?.strikes, v.note, JSON.stringify(p.ride));
    const sum = haul(v, job.sim.level).aboard, due = JOB.pay[v.stage.danger - 1] + Math.max(0, sum - v.site.quota), purse = v.money;
    use(job, lift.lever);
    for (let i = 0; i < 90 && v.stage.kind !== 'hq'; i++) tick(job);
    if (v.stage.kind === 'hq' && v.last.paid && v.last.goods === sum && v.last.earned === due && v.money === purse + due) met++;
    job.dispose();
  }
  const n = SITES[site].name;
  check(`${n}: loot can be picked up`, reached === items, `${reached} of ${items}`);
  check(`${n}: quota met, drives home paid`, met === runs, `${met} of ${runs}, quota ${Math.round((quota / total) * 100)}% of the loot, about $${Math.round(dollars / runs)}`);
  check(`${n}: nobody there in the first 39 s`, early === 0, early);
  check(`${n}: lockers let you in and out`, hid === runs, `${hid} of ${runs}`);
  check(`${n}: ${SITES[site].monsters.map((k) => MONSTERS[k].name).join(' or ')} hunts and hits`, chased === runs && caughtYou === runs, `${chased}, ${caughtYou} of ${runs}`);
  check(`${n}: monsters stay inside`, outside === 0, outside);
  check(`${n}: a step is cheap`, cost / steps < 1, `${(cost / steps).toFixed(3)} ms`);
}

// Fighting back: zap, daze, trap, haul.
{
  const job = new Job(R, { seed: 3, quick: true, start: { kind: 'site', site: 'house', seed: 3 } }), v = job.view, p = job.addPlayer('me', {});
  for (let i = 0; i < 40; i++) tick(job);
  job.mood.calm = 0; const m = job.monsters[0], c = job.grid.at(job.cells.find((k) => { const [x, z] = job.grid.at(k), d = Math.hypot(x - m.x, z - m.z); return d > 2 && d < 3 && job.grid.open(m.x, m.z, x, z); }));
  const hold = () => { p.health = 100; p.battery = 100; p.pos = { x: c[0], y: 0.02, z: c[1] }; };
  hold();
  let t = 0; const x = m.x, z = m.z;
  for (; t < 60 * 30 && m.state !== 'fake'; t++) { m.x = x; m.z = z; hold(); aim(p, [m.x, m.y + 1.2, m.z]); tick(job, { fire: true }); }
  check('the pistol hardly bothers one on its feet', t / 60 > 12, `${(t / 60).toFixed(1)} s with a battery that never runs out`); check('and beaten on its feet it only pretends', m.state === 'fake'); stun(m);
  p.pos = { x: m.x + 1.2, y: 0.02, z: m.z }; tick(job, { use: true });
  const pulling = m.state === 'trapped' && v.traps.length === 1; for (let i = 0; i < 60 * JOB.trapTime + 2; i++) { tick(job); p.health = 100; }
  const can = v.items.find((i) => i.kind === 'caught');
  check('E traps a stunned monster', pulling && !v.traps.length && can && !job.monsters.length && v.crew.me.traps === 2, can?.value);
  if (can) {
    use(job, [can.x, can.y + 0.15, can.z], () => can.by === 'me'); check('a full one is heavy', can.by === 'me' && p.pace < 0.9, p.pace.toFixed(2));
    const b = job.bodies.get(can.id), room = (y) => { p.yaw = y; return job.sim.lookDistance('me', 9); }, yaw = Array.from({ length: 16 }, (_, i) => i * 0.39).sort((a, c) => Math.min(room(c), room(c + 0.5)) - Math.min(room(a), room(a + 0.5)))[0]; let most = 0;
    for (let i = 0; i < 90; i++) tick(job, { yaw, pitch: 0 });
    for (let i = 0; i < 120; i++) { tick(job, { yaw: yaw + 0.5, pitch: 0 }); most = Math.max(most, Math.atan2(-(b.x - p.pos.x), -(b.z - p.pos.z)) - yaw); }
    check('it lags and swings in the beam', most > 0.52, `overshoots by ${((most - 0.5) * 57.3).toFixed(0)} degrees`);
    tick(job, { fire: true, yaw: p.yaw }); check('you can zap while carrying', p.zapping && can.by === 'me');
    job.stow(can); check('into the cart', can.slot === 0 && haul(v, job.sim.level).all === can.value);
  }
  p.health = 40; v.kits = 1; tick(job, { heal: true }); check('H uses a first aid kit', p.health === 90 && v.kits === 0);
  p.health = 100; job.hit('me', MONSTERS.matron.hit, { x: 0, z: 0, is: MONSTERS.matron }); v.kits = 2; tick(job, { heal: true });
  check('no kit heals what the Matron did', p.health === 100 - MONSTERS.matron.hit && v.kits === 2, p.health);
  p.health = 20; tick(job, { heal: true }); check('but it heals the rest', p.health === 70 && v.kits === 1, p.health); v.kits = 0;
  for (let k = 0; k < JOB.strikes; k++) { job.hit('me', 999, { x: 0, z: 0, is: MONSTERS.lodger }); for (let i = 0; i < 60 * (JOB.outTime + 0.2); i++) tick(job); }
  for (let i = 0; i < 40; i++) tick(job);
  check('three knock-outs lose the contract', v.stage.kind === 'hq' && v.last && !v.last.paid);
  job.dispose();
}

// Traps set by hand: walked into, wasted, baited, and under a monster that is really stunned.
{
  const job = new Job(R, { seed: 3, quick: true, start: { kind: 'site', site: 'house', seed: 3 } }), v = job.view, p = job.addPlayer('me', {});
  for (let i = 0; i < 40; i++) tick(job);
  job.mood.calm = 0; const m = job.monsters[0], c = job.grid.at(job.cells.find((k) => { const [x, z] = job.grid.at(k); return Math.hypot(x - m.x, z - m.z) > 14 && [0, 1, 2, 3].every((q) => job.grid.open(x, z, x + Math.cos(q * 1.57) * 1.6, z + Math.sin(q * 1.57) * 1.6)) && !job.sim.level.boxes.some((b) => b.pos[1] + b.size[1] / 2 > 0.05 && b.pos[1] - b.size[1] / 2 < 0.4 && Math.abs(b.pos[0] - x) < b.size[0] / 2 + 0.3 && Math.abs(b.pos[2] - z + 1.25) < b.size[2] / 2 + 0.3); })); // nothing lying where the trap goes
  p.pos = { x: c[0], y: 0.02, z: c[1] }; tick(job, { yaw: 0 }); tick(job, { yaw: 0, set: true });
  const t = v.traps[0]; check('T sets a trap on the floor', t?.state === 'set' && v.crew.me.traps === 2 && Math.abs(t.y) < 0.1, t && Math.hypot(t.x - c[0], t.z - c[1]).toFixed(2));
  use(job, [t.x, t.y + 0.1, t.z], () => v.traps.length === 0); check('E picks it up again', !v.traps.length && v.crew.me.traps === 3);
  p.pos = { x: c[0], y: 0.02, z: c[1] }; tick(job, { yaw: 0, set: true });
  const u = v.traps[0]; p.pos = { x: c[0], y: 0.02, z: c[1] + 0.6 };
  Object.assign(m, { x: u.x, z: u.z }); tick(job, { yaw: 0 });
  check('a monster on its feet gets stuck, not stunned, and the crew hears', m.state === 'snared' && m.strength === m.most && u.state === 'sprung' && v.alarm?.n === 1 && /stuck in a trap/.test(v.note.text));
  p.pos = { x: u.x, y: 0.02, z: u.z + 3 }; for (let i = 0; i < 60 * (holds(m, job) - 1); i++) tick(job, { yaw: 0 });
  check('it stays stuck and cannot reach you', m.state === 'snared' && p.health === 100 && Math.hypot(m.x - u.x, m.z - u.z) < 0.01);
  m.time = 0; const was = p.health; p.pos = { x: u.x + 1, y: 0.02, z: u.z }; for (let i = 0; i < 60 && p.health === was; i++) tick(job, { yaw: 0 }); check('but too close, it hits', p.health < was);
  p.health = 100; p.pos = { x: u.x, y: 0.02, z: u.z + 3 }; m.time = 0;
  for (let i = 0; i < 60 * 15 && m.state === 'snared'; i++) { p.battery = 100; p.pos = { x: c[0], y: 0.02, z: c[1] + 0.6 }; p.vel = { x: 0, y: 0, z: 0 }; aim(p, [m.x, m.y + 1.2, m.z]); tick(job, { fire: true }); }
  check('stun it in there and the same trap takes it', m.state === 'trapped' && u.state === 'catch' && v.crew.me.traps === 2);
  for (let i = 0; i < 60 * JOB.trapTime + 3; i++) tick(job); check('caught, and the trap is gone', !v.traps.length && v.items.some((i) => i.kind === 'caught'));
  job.dispose();
}
{
  const job = new Job(R, { seed: 4, quick: true, start: { kind: 'site', site: 'house', seed: 4 } }), v = job.view, p = job.addPlayer('me', {}), none = 0;
  for (let i = 0; i < 40; i++) tick(job);
  job.mood.calm = 0; const m = job.monsters[0]; p.hide = -2; void none;
  job.addTrap({ x: m.x, z: m.z, by: 'me', state: 'set' }); tick(job); const held = m.state === 'snared'; for (let i = 0; i < 60 * (holds(m, job) + 0.2); i++) tick(job); check('left alone it tears itself loose, and the trap is spent', held && m.state !== 'snared' && !v.traps.length, m.state);
  m.be('dazed'); job.addTrap({ x: m.x + 0.4, z: m.z, by: 'me', state: 'set' }); tick(job);
  check('a set trap closes by itself on a stunned monster', m.state === 'trapped' && v.traps[0].state === 'catch');
  job.dispose();
  let walked = 0, plain = 0; const RUNS = 8;
  for (const bait of [true, false]) for (let k = 0; k < RUNS; k++) { // a monster left alone with a trap 6 to 18 m away, for two minutes
    const j = new Job(R, { seed: 20 + k, quick: true, start: { kind: 'site', site: 'hospital', seed: 20 + k } }), q = j.addPlayer('me', {});
    for (let i = 0; i < 30; i++) tick(j);
    j.mood.calm = 0; j.mood.hint = j.mood.left = 1e9; q.hide = -2; const n = j.monsters[0]; n.be('roam'); n.goal = null; n.curious = false;
    const cell = j.cells.filter((q) => { const [x, z] = j.grid.at(q), d = Math.hypot(x - n.x, z - n.z); return d > 6 && d < 18; }), [x, z] = j.grid.at(cell[Math.floor(cell.length / 2)]);
    j.addTrap({ x, z, by: 'me', state: 'set' }); if (bait) Object.assign(j.view.items[0], { x: x + 0.8, y: 0, z, value: 50 }); else for (const i of j.view.items) if (Math.hypot(i.x - x, i.z - z) < 3) i.x += 500;
    for (let i = 0; i < 60 * 120 && j.view.traps[0]?.state === 'set'; i++) tick(j);
    if (j.view.alarm) { if (bait) walked++; else plain++; }
    j.dispose();
  }
  check('bait brings them to a trap', walked >= RUNS * 0.6 && walked > plain, `${walked} of ${RUNS} with loot beside it, ${plain} without`);
}

// Throwing. The same thing from the same spot: a tap, half, and all the way. Then into the cart, and at a shut door.
{
  const job = new Job(R, { seed: 7, quick: true, start: { kind: 'yard' } }), v = job.view, p = job.addPlayer('me', {}); p.health = 100;
  const lob = (kind, held, from = [0, 8], yaw = Math.PI, pitch = 0.15) => {
    v.items = [{ id: 1, kind, x: from[0], y: 1, z: from[1], by: 'me', slot: -1, value: 50 }];
    job.bodies.clear(); job.bodies.set(1, newBody(from[0], 1, from[1], GOODS[kind].weight));
    p.pos = { x: from[0], y: 0.02, z: from[1] }; p.vel = { x: 0, y: 0, z: 0 };
    for (let i = 0; i < 50; i++) tick(job, { yaw, pitch });
    for (let i = 0; i < Math.max(1, held * 60); i++) tick(job, { yaw, pitch, throw: true });
    const by = v.items[0].by; tick(job, { yaw, pitch });
    for (let i = 0; i < 240 && job.bodies.size; i++) tick(job, { yaw, pitch });
    const i = v.items[0]; return { far: Math.hypot(i.x - from[0], i.z - from[1]), held: by === 'me', gone: !i.by, x: i.x, z: i.z };
  };
  const light = Object.keys(GOODS).find((k) => GOODS[k].weight === 1), heavy = Object.keys(GOODS).find((k) => GOODS[k].weight === 3), open = [-9, 8, -Math.PI / 2];
  const at = (kind, held) => lob(kind, held, [open[0], open[1]], open[2]), tap = at(light, 0), half = at(light, 0.45), full = at(light, 1), big = at(heavy, 1);
  check('Q throws, further the longer you hold it', full.held && full.gone && tap.far < half.far && half.far < full.far, [tap, half, full].map((t) => t.far.toFixed(1)).join(', ') + ' m');
  check('heavy things fly less far', big.far < full.far, `${big.far.toFixed(1)} m`);
  job.dispose();
}
{
  // Every shut door in ten houses, from both sides.
  let through = 0, thrown = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const job = new Job(R, { seed, quick: true, start: { kind: 'site', site: 'house', seed } }), { sim } = job;
    for (const l of sim.leaves) if (Math.abs(l.angle) < 0.01) for (const side of [-1, 1]) for (const v of [3, 13]) {
      const nx = l.uz * side, nz = -l.ux * side, mx = l.hx + l.ux * l.len / 2, mz = l.hz + l.uz * l.len / 2;
      const b = Object.assign(newBody(mx + nx * 0.8, 1, mz + nz * 0.8, 1), { vx: -nx * v, vz: -nz * v, loose: true }); thrown++;
      for (let i = 0; i < 40; i++) stepLoose(sim, b, 1);
      if ((b.x - mx) * nx + (b.z - mz) * nz < 0) through++;
    }
    job.dispose();
  }
  check('nothing flies through a shut door', thrown > 20 && !through, `${through} of ${thrown}`);
}
// Two people: pick up, carry, wriggle, throw.
{
  const job = new Job(R, { seed: 7, quick: true, start: { kind: 'yard' } }), a = job.addPlayer(1, {}), b = job.addPlayer(2, {}); let n = 0;
  const both = (i = {}, j = {}) => { n++; job.play(1, sanitizeInput({ seq: n, yaw: a.yaw, pitch: a.pitch, ...i })); job.play(2, sanitizeInput({ seq: n, yaw: b.yaw, pitch: b.pitch, ...j })); job.step(); };
  const grab = () => { a.pos = { x: -9, y: 0.02, z: 8 }; b.pos = { x: -7.6, y: 0.02, z: 8 }; a.vel = { x: 0, y: 0, z: 0 }; b.vel = { x: 0, y: 0, z: 0 }; for (let i = 0; i < 20; i++) both(); aim(a, [b.pos.x, b.pos.y + 0.8, b.pos.z]); both({ use: true }); };
  grab(); check('E picks up a friend', a.carries === 2 && b.carriedBy === 1);
  for (let i = 0; i < 60; i++) both({ forward: 1 }, { forward: -1 });
  const near = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z); check('they hang in front of you as you walk', near > 0.7 && near < 2.6 && a.pos.x > -8, `${near.toFixed(1)} m`);
  both({}, { fire: true }); check('they can still shoot', b.zapping);
  both({}, { jump: true }); check('Space wriggles free', !a.carries && !b.carriedBy);
  const fly = (held) => { grab(); a.pitch = 0.1; for (let i = 0; i < 30; i++) both(); for (let i = 0; i < Math.max(1, held * 60); i++) both({ throw: true }); const x = b.pos.x, z = b.pos.z; for (let i = 0; i < 120; i++) both(); return Math.hypot(b.pos.x - x, b.pos.z - z); };
  const soft = fly(0), hard = fly(1), hp = b.health; check('Q throws them, further the longer you hold it', hard > soft + 2 && hard < 14 && hp === 100, `${soft.toFixed(1)}, ${hard.toFixed(1)} m`);
  // Let go anywhere: they always end up somewhere a body fits.
  let bad = 0; const house = new Job(R, { seed: 5, quick: true, start: { kind: 'site', site: 'house', seed: 5 } }), c = house.addPlayer(1, {}), d = house.addPlayer(2, {}), rng = seededRandom(5); for (let i = 0; i < 40; i++) house.step(); house.monsters.length = 0;
  for (let k = 0; k < 150; k++) {
    const [x, z] = house.somewhere(); if (!fits(house.sim, x, 0.02, z, PLAYER.halfHeight)) continue;
    c.pos = { x, y: 0.02, z }; d.pos = { x, y: 0.02, z }; c.carries = 2; d.carriedBy = 1; c.tow = { x, y: 0.7, z, vx: 0, vy: 0, vz: 0, loose: false, still: 0 }; const yaw = rng() * 6.28;
    for (let i = 0; i < 45; i++) { n++; house.play(1, sanitizeInput({ seq: n, yaw: yaw + i * 0.04, forward: 1, throw: i < 44 })); house.play(2, sanitizeInput({ seq: n })); }
    for (let i = 0; i < 60; i++) { n++; house.play(2, sanitizeInput({ seq: n })); }
    if (c.carries || !fits(house.sim, d.pos.x, d.pos.y + 0.02, d.pos.z, d.crouched ? PLAYER.crouchHalfHeight : PLAYER.halfHeight) || d.pos.y < -0.2) bad++;
  }
  check('nobody is ever thrown into a wall', !bad, bad);
  job.removePlayer(1); check('if the carrier leaves you are dropped', !b.carriedBy); job.dispose(); house.dispose();
}
// The one in the tunnels comes when you look at it; the one in the graveyard smells blood.
{
  const tries = { calm: 0, came: 0, clean: 0, smelled: 0 };
  for (const seed of [1, 3, 5, 7]) for (const site of ['tunnel', 'graveyard']) {
    const job = new Job(R, { seed, quick: true, start: { kind: 'site', site, seed, danger: 1 } }), p = job.addPlayer('me', {}); for (let i = 0; i < 40; i++) tick(job);
    job.mood.calm = 0; job.mood.toy.next = 1e9; job.monsters = job.monsters.filter((o) => o.kind !== 'grub'); const m = job.monsters[0], dark = site === 'tunnel', spots = job.cells.map((c) => job.grid.at(c)); let pick = null;
    for (const a of spots.filter((_, i) => i % 23 === 0)) { for (const b of spots.filter((_, i) => i % 17 === 0)) { const d = Math.hypot(a[0] - b[0], a[1] - b[1]), clear = clearLine(job.sim, { x: a[0], y: 1.5, z: a[1] }, { x: b[0], y: 1.2, z: b[1] }) && clearLine(job.sim, { x: a[0], y: 1.5, z: a[1] }, { x: b[0], y: 0.6, z: b[1] }); if (d > 8.5 && d < 12 && clear === dark) { pick = [a, b]; break; } } if (pick) break; }
    const [[x, z], [mx, mz]] = pick, hold = (n, input) => { for (let i = 0; i < n; i++) { if (m.state === 'roam' && !m.curious) { Object.assign(m, { x: mx, z: mz, rest: 9, goal: null }); if (!dark) m.yaw = Math.atan2(x - mx, z - mz); } tick(job, input); if (p.health < 40) p.health = 40; } };
    p.pos = { x, y: 0.02, z }; p.vel = { x: 0, y: 0, z: 0 }; const at = Math.atan2(-(mx - x), -(mz - z));
    if (dark) { hold(100, { yaw: at + Math.PI, pitch: 0 }); if (['roam', 'creep'].includes(m.state)) tries.calm++; hold(150, { yaw: at, pitch: 0 }); if (['notice', 'hunt', 'gloat'].includes(m.state)) tries.came++; }
    else { hold(120, {}); if (m.state === 'roam' && !m.curious) tries.clean++; p.health = 30; hold(60, {}); if (m.curious || m.state !== 'roam') tries.smelled++; }
    job.dispose();
  }
  check('Tunnel Dweller: comes no faster than a creep if you look away', tries.calm === 4, `${tries.calm} of 4`); check('Tunnel Dweller: comes when you look', tries.came === 4, `${tries.came} of 4`);
  check('Wendigo: does not smell you unhurt', tries.clean === 4, `${tries.clean} of 4`); check('Wendigo: smells you hurt, through walls', tries.smelled === 4, `${tries.smelled} of 4`);
}

// What each place does, that no other place does.
{
  const open = (site, seed = 2, more = {}) => { const job = new Job(R, { seed, quick: true, start: { kind: 'site', site, seed, danger: 1, relic: 'none' }, ...more }), p = job.addPlayer('me', {}); for (let i = 0; i < 40; i++) tick(job); job.mood.calm = 0; job.mood.hint = 1e9; return { job, p, v: job.view, level: job.sim.level, of: (k) => job.sim.level.gear.filter((g) => g.kind === k) }; };
  const near = (p, x, z, y = 0.02) => { p.pos = { x, y, z }; p.vel = { x: 0, y: 0, z: 0 }; };
  // The wheel: on at the bottom, off at the top, and you stand on the second floor.
  { let rode = 0, high = 0, up = 0; const N = 8;
    for (let seed = 1; seed <= N; seed++) { const { job, p, of } = open('fair', seed), g = of('wheel')[0]; job.clear();
      const [fx, fz] = g.face; near(p, g.pos[0] + fx * 2.2, g.pos[2] + fz * 2.2); aim(p, [g.pos[0], 1, g.pos[2]]); for (let i = 0; i < 200 && !p.ride; i++) tick(job, { use: i % 2 === 0 });
      if (p.ride) rode++; let top = 0, best = null;
      const pads = job.sim.level.boxes.filter((b) => Math.abs(b.pos[1] + b.size[1] / 2 - 3.8) < 0.05 && b.size[0] > 1 && b.size[2] > 1);
      for (let i = 0; i < 60 * 30 && p.ride; i++) { top = Math.max(top, p.pos.y); const near2 = pads.map((b) => [Math.max(b.pos[0] - b.size[0] / 2, Math.min(b.pos[0] + b.size[0] / 2, p.pos.x)), Math.max(b.pos[2] - b.size[2] / 2, Math.min(b.pos[2] + b.size[2] / 2, p.pos.z))]).sort((a, b) => Math.hypot(a[0] - p.pos.x, a[1] - p.pos.z) - Math.hypot(b[0] - p.pos.x, b[1] - p.pos.z))[0]; const yaw = Math.atan2(-(near2[0] - p.pos.x), -(near2[1] - p.pos.z)); const go = p.pos.y > 3.6 && Math.hypot(near2[0] - p.pos.x, near2[1] - p.pos.z) < 2.2; tick(job, { yaw, jump: go, forward: 1 }); if (go) { best = yaw; } }
      if (top > 3.6) high++; for (let i = 0; i < 70; i++) tick(job, { yaw: best ?? 0, forward: i < 35 ? 1 : 0 }); if (p.pos.y > 3.5) up++; else if (process.env.WHY) console.log('wheel', seed, p.pos, top, best); job.dispose(); }
    check('the wheel takes you up', rode === N && high >= N - 1, `${rode}, ${high} of ${N}`); check('jump off it and you are on the second floor', up === N, `${up} of ${N}`); }
  // Bones behind glass, and who hears it.
  { const { job, p, v, level, of } = open('museum'), g = of('bugs')[0], m = job.monsters[0]; let far = null; for (const c of job.cells) { const [x, z] = job.grid.at(c), d = Math.hypot(x - g.pos[0], z - g.pos[2]); if (d > 14 && d < 25) { far = [x, z]; break; } }
    Object.assign(m, { x: far[0], z: far[1], y: 0 }); m.be('roam'); m.rest = 30; m.goal = null; const n = v.items.length; use(job, [g.pos[0], 1.15, g.pos[2]], () => v.gear[g.id]?.broken); const bone = v.items.find((i) => i.kind === 'beetle');
    check('museum: the glass breaks, and there are bones worth money', v.gear[g.id]?.broken && bone?.value >= BUGS.worth[0] && v.items.length === n + 1, bone?.value); check('museum: and it comes to look', m.curious && Math.hypot(m.goal[0] - g.pos[0], m.goal[1] - g.pos[2]) < 4); near(p, 0, 1.9); job.dispose(); void level; }
  // Only a drip mends what a monster did.
  { const { job, p, v, of } = open('hospital'), g = of('drip')[0]; job.clear(); job.harm('me', 40, 'Test', { mark: { x: 0, z: 0 } }); const low = p.health; for (let i = 0; i < 60 * 30; i++) tick(job); const still = p.health; use(job, g.pos, () => v.gear[g.id].by === 'me'); near(p, g.front[0], g.front[2]); for (let i = 0; i < 60 * 5; i++) tick(job);
    check('hospital: a wound stays', still <= low + 0.5, `${low.toFixed(0)}, later ${still.toFixed(0)}`); check('hospital: the drip closes it', p.health > 95 && v.gear[g.id].left < 110, `${p.health.toFixed(0)}, ${v.gear[g.id].left.toFixed(0)} left`); check('hospital: no first aid lying about', !v.items.some((i) => i.kind === 'medkit')); job.dispose(); }
  arcadeRules({ R, check, tick, aim, use }); // the cameras, the vault, the shutters
  // Vents: through, now and then with company.
  { const { job, p, of } = open('ship'), g = of('vent')[0]; job.monsters.forEach((m) => m.be('roam')); job.mood.calm = 60; use(job, g.pos, () => !!p.dig); const to = p.dig && [p.dig.tx, p.dig.tz]; let n = 0; for (; n < 900 && p.dig; n++) tick(job); check('spaceship: a vent takes you to the other end', to && Math.hypot(p.pos.x - to[0], p.pos.z - to[1]) < 0.5 && fits(job.sim, p.pos.x, p.pos.y + 0.02, p.pos.z, PLAYER.crouchHalfHeight), `${(n / 60).toFixed(1)} s`);
    job.mood.calm = 0; let met = 0, back = 0, bitten = 0; for (let k = 0; k < 60; k++) { for (const m of job.monsters) { m.be('roam'); m.x = -999; m.goal = null; } p.health = 100; p.out = 0; near(p, g.front[0], g.front[2]); for (let i = 0; i < 3; i++) tick(job); job.places.crawl('me', p, g); if (p.dig.foe) met++; const flee = k % 2; for (let i = 0; i < 900 && p.dig; i++) tick(job, { use: flee && p.dig.warn && i % 2 === 0 }); if (p.health < 95) bitten++; else if (Math.hypot(p.pos.x - g.front[0], p.pos.z - g.front[2]) < 0.6) back++; }
    check('spaceship: sometimes something is in there', met > 6 && met < 32, `${met} of 60`); check('spaceship: turn back in time and it has nothing', back > 0 && bitten > 0 && back + bitten === met, `${back} back, ${bitten} bitten`); job.dispose(); }
  // Snow: a sled is quicker than your legs, and a snowball is something.
  { const { job, p, of, level } = open('snow'), g = of('sled')[0], m = job.monsters[0]; job.clear(); use(job, [g.pos[0], g.pos[1] + 0.35, g.pos[2]], () => p.sled > 0); check('snow: the sled is yours', p.sled > 0);
    const h = level.hills[0]; near(p, h.top[0], h.top[1], h.rise + 0.1); const yaw = Math.atan2(-(h.foot[0] - h.top[0]), -(h.foot[1] - h.top[1])); let top = 0; for (let i = 0; i < 200; i++) { tick(job, { yaw, forward: 1, sprint: true, crouch: i > 25, slide: i > 25 }); top = Math.max(top, Math.hypot(p.vel.x, p.vel.z)); } check('snow: down the hill faster than anything runs', top > 10, `${top.toFixed(1)} m/s`);
    job.monsters = [m]; m.be('roam'); const c = job.cells.map((k) => job.grid.at(k)).find(([x, z]) => !job.grid.inSafe(x, z) && job.grid.rise(x, z) === 0 && job.grid.rise(x + 4, z) === 0 && job.grid.open(x, z, x + 4, z) && clearLine(job.sim, { x, y: 1.2, z }, { x: x + 4, y: 1.2, z })); near(p, ...c); Object.assign(m, { x: c[0] + 4, z: c[1], y: 0, rest: 9 }); m.zapped = 0;
    const lob = () => { for (let i = 0; i < 12; i++) { m.x = c[0] + 4; aim(p, [m.x, 1.3, m.z]); tick(job, { throw: true }); } }; p.snow = 0; lob(); tick(job); check('snow: no snow in your pocket, nothing to throw', !job.places.balls.length);
    { const h = of('pile')[0], was = { ...p.pos }; near(p, h.front[0], h.front[2]); for (let k = 0; k < 3; k++) { use(job, [h.pos[0], h.pos[1] + 0.1, h.pos[2]]); if (k === 0) check('snow: a pile gives three', p.snow === 3, p.snow); } check('snow: and you carry five at most', p.snow === 5, p.snow); check('snow: a sensible number of piles', of('pile').length >= 4 && of('pile').length <= 9, of('pile').length); p.pos = was; p.vel = { x: 0, y: 0, z: 0 }; for (let i = 0; i < 40; i++) tick(job); }
    p.snow = 1; lob(); const at = { yaw: p.yaw, pitch: p.pitch }; for (let i = 0; i < 40 && !(m.zapped > 0); i++) tick(job, at); check('snow: a snowball slows it down', m.zapped > 0); job.dispose(); }
  // Lava: for you, for them, for what you drop in it.
  { let burnt = 0, sunk = 0; for (const seed of [1, 2, 3]) { const { job, p, v, level } = open('underworld', seed), pit = level.pits.find((o) => o.kind === 'lava'), x = (pit.x0 + pit.x1) / 2, z = (pit.z0 + pit.z1) / 2, m = job.monsters[0]; job.monsters = [m]; m.be('dazed'); m.x = pit.x0 - 0.45; m.z = z; m.y = 0; m.shoveX = 6; for (let i = 0; i < 30 && job.monsters.length; i++) tick(job); if (!job.monsters.length && v.items.some((i) => i.kind === 'cinder' && i.value > 50)) sunk++; near(p, x, z, 0.1); for (let i = 0; i < 60; i++) tick(job); if (p.out > 0 || p.health <= 0 || v.stage.kind !== 'site') burnt++; job.dispose(); } check('underworld: lava is the end of you', burnt === 3, burnt); check('underworld: and of a monster shoved into it, which pays', sunk === 3, sunk); }
  // The Styx: ask, sit, ride right round it, take what floats by, step out with it at a landing.
  { const { job, p, v, level, of } = open('underworld', 2), { river } = level, dock = (n) => of('dock').find((g) => g.end === n), said = [], sit = () => use(job, [dock(v.boat.at).pos[0], 1.1, dock(v.boat.at).pos[2]], () => !!p.ride); job.clear();
    const speak = job.places.speak.bind(job.places); job.places.speak = (kind, at) => { const was = job.sim.tick, ok = speak(kind, at); if (ok) said.push([kind, was, v.note.text]); return ok; };
    check('underworld: things float down the river', v.items.filter((i) => job.bodies.get(i.id)?.drift).length >= 8); const ok = sit(), stops = [v.boat.at]; let got = 0, sat = 0, off = 0;
    for (let n = 0; n < 60 * 70 && p.ride && stops.length < 6; n++) {
      const i = !v.items.some((o) => o.by === 'me') && v.items.filter((o) => job.bodies.get(o.id)?.drift).sort((a, b) => Math.hypot(a.x - p.pos.x, a.z - p.pos.z) - Math.hypot(b.x - p.pos.x, b.z - p.pos.z))[0]; if (i) aim(p, [i.x, i.y + 0.15, i.z]);
      tick(job, { use: n % 6 === 0 }); got = Math.max(got, v.items.filter((o) => o.aboard !== undefined).length); if (v.boat.at !== stops.at(-1)) stops.push(v.boat.at); sat++; if (!level.pits.some((q) => q.kind === 'styx' && p.pos.x > q.x0 && p.pos.x < q.x1 && p.pos.z > q.z0 && p.pos.z < q.z1)) off++;
    }
    check('underworld: Charon takes you all the way round', ok && stops.join() === '0,1,2,3,0,1' && !off && p.health === 100, `landings ${stops.join()}, ${(sat / 60).toFixed(0)} s, ${river.long.toFixed(0)} m round`);
    const held = v.items.find((i) => i.by === 'me'); if (held) job.letGo('me'); let end; for (let i = 0; i < 240 && p.ride; i++) { end = v.boat.at; tick(job, { jump: i % 20 === 5 }); } for (let i = 0; i < 30; i++) tick(job);
    const at = riverAt(river, river.stops[end]); check('underworld: Space puts you ashore, dry', !p.ride && Math.hypot(p.pos.x - at.x, p.pos.z - at.z) < 3.2 && p.pos.y > -0.1 && p.health === 100); check('underworld: what you put in the boat comes along', got > 0 && v.items.filter((i) => !job.bodies.get(i.id)?.drift && i.y > -0.1 && Math.hypot(i.x - at.x, i.z - at.z) < 4.2).length >= got, got);
    let turns = 0; for (const n of [3, 1, 2, 0]) { const d = dock(n); near(p, d.front[0], d.front[2]); aim(p, [d.pos[0], 1.1, d.pos[2]]); tick(job); tick(job, { use: true }); if (v.boat.going) turns++; for (let i = 0; i < 1200 && v.boat.going; i++) tick(job); if (v.boat.at === n) turns++; } check('underworld: he comes when you ring, wherever you are', turns === 8, turns);
    check('underworld: Charon never talks over himself', said.length > 6 && said.every(([, t], i) => !i || t - said[i - 1][1] >= TALK.gap * 60 - 2) && said.every(([, , t]) => CHARON_LINES.includes(t.slice(1, -1))), `${said.length} lines: ${[...new Set(said.map((s) => s[0]))].join(' ')}`);
    // Pushed over the parapet it is the end of you, as in any other lava; walking and running into it is not.
    const pit = level.pits.find((q) => q.kind === 'styx'), d = dock(0); let fell = 0; for (let k = 0; k < 12; k++) { near(p, d.pos[0] + d.face[0] * 1 + d.face[1] * (k - 6) * 0.5, d.pos[2] + d.face[1] * 1 + d.face[0] * (k - 6) * 0.5); for (let i = 0; i < 50; i++) { tick(job, { yaw: Math.atan2(d.face[0], d.face[1]) + (k - 6) * 0.1, forward: 1, sprint: true, crouch: k % 3 === 2 && i > 20, slide: k % 3 === 2 && i > 20 }); if (p.pos.y < -0.2 || p.out > 0) { fell++; break; } } } check('underworld: nobody runs or slides into the Styx', !fell, fell);
    near(p, (pit.x0 + pit.x1) / 2, (pit.z0 + pit.z1) / 2, 0.1); for (let i = 0; i < 60 && !(p.out > 0); i++) tick(job); check('underworld: the Styx is as hot as it looks', p.out > 0); job.dispose(); }
  { let caught = 0, stayed = 0, under = 0, fell = 0; // jumping at the boat, at a landing and under way, and at the arm through the street
    for (const [seed, going] of [[1, 0], [2, 0], [3, 0], [4, 1], [5, 1]]) { const { job, p, v, level, of } = open('underworld', seed), d = of('dock').find((g) => g.end === v.boat.at), [fx, fz] = d.face;
      if (going) { Object.assign(v.boat, { going: true, t: 1.2, quick: false }); const b = boatAt(level.river, { ...v.boat, t: 1.9 }); near(p, b.x - fx * 0.2, b.z - fz * 0.2, 1.1); for (let i = 0; i < 90 && !p.ride; i++) tick(job); } else { near(p, d.front[0], d.front[2]); const yaw = Math.atan2(fx, fz); for (let i = 0; i < 90 && !p.ride; i++) tick(job, { yaw, forward: 1, sprint: true, jump: i === 2 || i === 45 }); }
      if (p.ride?.kind === 'boat' && p.health === 100) caught++; for (let i = 0; i < 240; i++) tick(job); if (p.ride?.kind === 'boat' && !(p.out > 0)) stayed++; if (going && v.boat.at !== 0) under++; job.dispose(); }
    for (const seed of [1, 2]) { const { job, p, level } = open('underworld', seed), pit = level.pits.find((q) => q.open); near(p, (pit.x0 + pit.x1) / 2, (pit.z0 + pit.z1) / 2, 0.3); for (let i = 0; i < 60 && !(p.out > 0); i++) tick(job); if (p.out > 0) fell++; job.dispose(); }
    check('underworld: jump at the boat and Charon catches you', caught === 5 && stayed === 5, `${caught} caught, ${stayed} still aboard`); check('underworld: the arm in the street has no parapet', fell === 2); }
  // The ones of our own.
  { const { job, v, of } = open('house'), g = of('board')[0]; use(job, g.pos, () => v.gear[g.id]?.rest); check('house: the board knows where it is', /METRES/.test(v.note.text), v.note.text); job.dispose(); }
  { const { job, v, of } = open('tunnel'), g = of('breaker')[0]; use(job, g.pos, () => v.gear[g.id]?.rest); for (let i = 0; i < 20; i++) tick(job); check('tunnels: light, and it runs', job.monsters.every((m) => m.state === 'flee')); job.dispose(); }
  { const { job, v, of } = open('theatre'), g = of('desk')[0]; use(job, g.pos, () => v.gear[g.id]?.rest); check('theatre: the transmitter can be switched off', v.gear[g.id]?.rest); job.dispose(); }
  { const { job, v, of } = open('graveyard'), g = of('bell')[0]; job.monsters.forEach((m) => { m.be('roam'); m.goal = null; }); use(job, g.pos, () => v.gear[g.id]?.rest); check('graveyard: the bell calls them', job.monsters.every((m) => m.curious || m.state !== 'roam')); job.dispose(); }
}

// Every gun and every artifact, on a monster that stands still.
{
  const setup = (relic = 'none', kind = 'lodger') => {
    const job = new Job(R, { seed: 3, quick: true, start: { kind: 'site', site: 'house', seed: 3, relic }, saved: { guns: Object.keys(GUNS) } }), p = job.addPlayer('me', {}), v = job.view;
    for (let i = 0; i < 40; i++) tick(job);
    job.mood.calm = 0; job.mood.hint = 1e9;
    // A straight open stretch of floor, about 5 m.
    let at = null; for (const k of job.cells) { const [x, z] = job.grid.at(k); if ([1, 2, 3, 4, 5, 6].every((q) => job.grid.open(x, z, x + q, z)) && job.grid.open(x + 5, z, x + 7.5, z) && clearLine(job.sim, { x, y: 1.2, z }, { x: x + 7, y: 1.2, z }) && fits(job.sim, x, 0.02, z, PLAYER.halfHeight)) { at = [x, z]; break; } }
    job.monsters = [new Monster(1, kind, at[0] + 5, at[1], job.rng)]; const m = job.monsters[0]; m.yaw = Math.PI / 2;
    const stand = (x = at[0]) => { p.pos = { x, y: 0.02, z: at[1] }; p.vel = { x: 0, y: 0, z: 0 }; aim(p, [m.x, m.y + 1.2, m.z]); };
    const give = (a) => { v.crew.me.bag = [a, null, null, null, null]; };
    stand(); return { job, p, v, m, at, stand, give };
  };
  const times = [];
  for (const g of Object.keys(GUNS).filter((g) => !GUNS[g].bars)) {
    const { job, p, m, at, stand, give } = setup(); give(g); let t = 0, shots = 0, was = 100;
    // On its feet, a whole battery is not enough. Stuck in a trap, every gun does it before it tears loose.
    for (; t < 60 * 20 && m.state !== 'fake' && !p.flat; t++) { m.be('hunt'); m.target = 'me'; m.angry = false; m.took = 0; m.x = at[0] + 5; m.z = at[1]; m.y = 0; p.health = 100; stand(); tick(job, { fire: true }); if (p.battery < was - 0.5) shots++; was = p.battery; }
    const tough = m.state !== 'fake', left = m.strength / m.most;
    p.battery = 100; p.flat = false; m.strength = m.most; job.addTrap({ x: m.x, z: m.z, by: 'me', state: 'set' }); m.be('roam'); m.x = at[0] + 5; m.z = at[1]; tick(job); const held = m.state === 'snared'; t = 0;
    for (; t < 60 * 20 && m.state === 'snared'; t++) { p.health = 100; stand(); tick(job, { fire: !p.flat && (p.battery > 40 || t % 240 > 40) }); }
    times.push(`${g} ${(t / 60).toFixed(1)}`); check(`${GUNS[g].name}: not enough on its feet, enough in a trap`, tough && held && m.state === 'trapped', `one battery leaves ${Math.round(left * 100)}% of it, ${(t / 60).toFixed(1)} s in a trap, ${m.state}`); job.dispose();
  }
  { const { job, p, m, stand, give } = setup(); give('shotgun'); stand(); const x = m.x; m.be('dazed'); for (let i = 0; i < 40; i++) tick(job, { fire: i < 20 }); check('the shotgun shoves it back', m.x > x + 0.5, `${(m.x - x).toFixed(1)} m`);
    p.pos.y = 0.02; p.wait = 0; p.battery = 100; let top = 0; for (let i = 0; i < 40; i++) { tick(job, { fire: i < 3, pitch: -1.5 }); top = Math.max(top, p.pos.y); } check('and at the floor it launches you', top > 0.9, `${top.toFixed(1)} m`); job.dispose(); }
  { const { job, p, m, at, stand, give } = setup(); m.x = at[0] + 5; give('pistol'); stand(); p.pitch = 0; const wall = job.sim.lookDistance('me', 60); m.x = at[0] - 40; let end = null; job.arsenal.news.length = 0; for (let i = 0; i < 60; i++) tick(job, { fire: i < 14, pitch: 0 }); end = job.arsenal.flying.length; check('bolts stop at walls', !end && wall < 60, `wall at ${wall.toFixed(1)} m`); job.dispose(); }
  { const { job, m, stand, give } = setup(); give('staff'); stand(); let n = 0; for (; n < 900 && m.state !== 'fake'; n++) { m.x = job.sim.players.get('me').pos.x + 5; stand(); tick(job, { fire: true }); } check('the staff burns one down', m.state === 'fake', `${(n / 60).toFixed(1)} s`);
    const p = job.sim.players.get('me'); for (let i = 0; i < 90; i++) tick(job, {}); let top = 0; for (let i = 0; i < 60; i++) { tick(job, { fire: i < 3, pitch: -1.5 }); top = Math.max(top, p.pos.y); } check('its blast throws you up, unhurt', top > 1.2 && p.health > 0, `${top.toFixed(1)} m`); job.dispose(); }
  { const { job, v, m, stand, give, at } = setup(); give('nail'); stand(); for (let i = 0; i < 60; i++) tick(job, { fire: i < 14 }); const held = m.state === 'dazed' && m.pin > 0; for (let i = 0; i < 60 * 15; i++) tick(job); const still = m.pin > 0; for (let i = 0; i < 40; i++) tick(job, { yaw: 0, pitch: 1 });
    check('the nail holds it as long as you look', held && still); check('look away and it comes, and the nail is yours to fetch', m.state === 'notice' || m.state === 'hunt', m.state); check('the nail lies there', v.items.some((i) => i.kind === 'nail') && !v.crew.me.bag.includes('nail')); job.dispose(); }
  { const { job, p, v, m, stand, give, at } = setup(); give('mask'); stand(); tick(job); for (let i = 0; i < 14; i++) tick(job, { fire: false }); tick(job, { fire: true }); const on = p.masked > 0; for (let i = 0; i < 60 * 8; i++) tick(job, { forward: i % 240 < 120 ? 1 : -1 }); const d = Math.hypot(m.x - p.pos.x, m.z - p.pos.z);
    check('in the mask it follows you and does nothing', on && m.state === 'follow' && p.health === 100 && d < 3.2, `${m.state}, ${d.toFixed(1)} m behind`); for (let i = 0; i < 60 * 14 && p.masked; i++) tick(job); for (let i = 0; i < 90; i++) tick(job); check('and then it comes off', !p.masked && (['notice', 'hunt', 'gloat'].includes(m.state)), m.state); job.dispose(); }
  { const { job, p, m, stand, give } = setup(); give('horn'); stand(m.x - 1.6); for (let i = 0; i < 14; i++) tick(job); const x = m.x; tick(job, { fire: true }); const early = m.deaf; for (let i = 0; i < 24; i++) tick(job); check('the hammer comes down a moment after the click', !early); check('the hammer deafens what it hits', m.deaf > 10 && m.state === 'reel'); for (let i = 0; i < 30; i++) tick(job); check('and sends it flying', m.x > x + 0.6, `${(m.x - x).toFixed(1)} m`); job.dispose(); }
  { const { job, p, v, m, stand, give } = setup(); give('bone'); stand(m.x - 1.6); for (let i = 0; i < 14; i++) tick(job); tick(job, { fire: true }); for (let i = 0; i < 9; i++) tick(job); check('the bone hits', m.strength < m.most, m.strength.toFixed(0)); m.strength = m.most; m.be('roam'); m.shoveX = m.shoveZ = 0; m.x = p.pos.x + 4; for (let i = 0; i < 50; i++) { m.x = p.pos.x + 4; stand(p.pos.x); tick(job, { throw: true, pitch: 0.05 }); } tick(job, { pitch: 0.05 }); let low = m.strength; for (let i = 0; i < 60; i++) { tick(job); low = Math.min(low, m.strength); } check('thrown, it hits harder', low < m.most - 25 && v.items.some((i) => i.kind === 'bone'), low.toFixed(0)); job.dispose(); }
  { const { job, v, m, at, stand, give } = setup(); give('launcher'); stand(); for (let i = 0; i < 40; i++) { m.x = at[0] + 5; tick(job, { fire: i < 15 }); } const first = m.state === 'snared'; job.arsenal.hurt(m, 999, 'me'); const shut = m.state === 'trapped'; job.monsters = [m]; v.traps = []; m.be('dazed'); for (let i = 0; i < 80; i++) { m.time = 0; tick(job); } stand(); for (let i = 0; i < 60; i++) tick(job, { fire: i < 3 }); check('the launcher: it sticks on its feet, and is canned when stunned', first && shut && m.state === 'trapped' && v.crew.me.traps === 1, `${m.state}, ${v.crew.me.traps} traps left`);
    for (let i = 0; i < 60 * JOB.trapTime; i++) tick(job); check('and the trap is there to carry', v.items.some((i) => i.kind === 'caught')); job.dispose(); }
  let came = 0, digs = 0, bad = 0;
  for (const site of SITE_IDS) { const job = new Job(R, { seed: 9, quick: true, start: { kind: 'site', site, seed: 9, relic: 'borer' } }), p = job.addPlayer('me', {}); for (let i = 0; i < 40; i++) tick(job); job.clear(); job.view.crew.me.bag[1] = 'borer';
    for (const r of job.sim.level.rooms) { if (r.type === 'lift') continue; p.rest = 0; p.out = 0; p.pos = { x: job.sim.level.spawn[0], y: 0.02, z: job.sim.level.spawn[2] }; for (let i = 0; i < 20; i++) tick(job, { slot: 1 }); digs++; job.order('me', { do: 'drill', x: r.x + r.w / 2, z: r.z + r.d / 2 }); const was = !!p.dig; for (let i = 0; i < 60 * 9 && p.dig; i++) tick(job, { slot: 1 }); if (was && Math.hypot(p.pos.x - r.x - r.w / 2, p.pos.z - r.z - r.d / 2) < 5) came++; else if (process.env.WHY) console.log('drill', site, r.type, was, p.pos, r); for (let i = 0; i < 40; i++) tick(job, { slot: 1 }); if (!fits(job.sim, p.pos.x, p.pos.y + 0.02, p.pos.z, PLAYER.halfHeight) || p.pos.y < -0.1) bad++; }
    job.order('me', { do: 'drill', x: NaN, z: 'x' }); job.order('me', { do: 'drill', x: 1e9, z: 0 }); if (p.dig) bad++; job.dispose(); }
  check('the drill comes up in any room', came === digs && !bad, `${came} of ${digs}, ${bad} bad`);
  { const n = {}; for (let i = 0; i < 1000; i++) { const id = pickRelic((i + 0.5) / 1000); n[id] = (n[id] || 0) + 1; } check('some artifacts are rarer than others, and every one can turn up', Object.keys(RELICS).every((id) => Math.abs(n[id] / 10 - RELIC_ODDS[id]) < 0.5), JSON.stringify(n)); }
  check('four contracts on the board', PAPERS === 4);
  // Rarity, and that one can be reached, picked up, and is gone afterwards.
  let had = 0, seen = new Set(), got = 0; const N = 60;
  for (let seed = 1; seed <= N; seed++) { const job = new Job(R, { seed, quick: true, start: { kind: 'site', site: SITE_IDS[seed % 5], seed } }), p = job.addPlayer('me', {}), away = job.sim.level.rooms.find((r) => r.type === 'secret'), i = job.view.items.find((o) => RELICS[o.kind] && !(away && o.x > away.x && o.x < away.x + away.w && o.z > away.z && o.z < away.z + away.d)); for (let k = 0; k < 40; k++) tick(job); if (i) { had++; seen.add(i.kind); const told = /Ancient energy/.test(job.view.note.text); job.clear(); if (use(job, [i.x, i.y + 0.15, i.z], () => job.view.crew.me.bag.includes(i.kind)) && told && job.view.ancient === 'found') got++; job.finish(true); if (job.view.crew.me.bag.some((b) => RELICS[b])) got--; } job.dispose(); }
  check('most quiet buildings have no artifact', had > N * 0.15 && had < N * 0.45, `${had} of ${N}, ${seen.size} kinds`); check('the ones that do say so, let you take it, and keep it', got === had, `${got} of ${had}`);
}
// Taser, foam and mines: they buy time. None of them ends anything.
{
  const setup = (kind = 'lodger') => { const job = new Job(R, { seed: 3, quick: true, start: { kind: 'site', site: 'house', seed: 3, relic: 'none' }, saved: { guns: Object.keys(GUNS), mines: 6 } }), p = job.addPlayer('me', {}), v = job.view; for (let i = 0; i < 40; i++) tick(job); job.mood.calm = 0; job.mood.hint = 1e9; job.monsters = [new Monster(1, kind, 0, 0, job.rng)]; return { job, p, v, m: job.monsters[0] }; };
  // A doorway with 4 m of clear floor on both sides of it: [door, unit x, unit z].
  const doorOf = (job) => { for (const d of job.sim.level.doors) { if (d.crawl || d.secret || d.up) continue; const [ux, uz] = d.axis === 'z' ? [0, 1] : [1, 0], [x, , z] = d.pos; if (job.grid.open(x - ux * 4, z - uz * 4, x + ux * 4, z + uz * 4) && [-4, 4].every((k) => fits(job.sim, x + ux * k, 0.02, z + uz * k, PLAYER.halfHeight))) return [d, ux, uz]; } };
  const put = (p, x, z) => { p.pos = { x, y: 0.02, z }; p.vel = { x: 0, y: 0, z: 0 }; p.run = 0; }, heard = (job, what) => job.arsenal.news.filter((e) => e[0] === what).length;
  const wide = (job) => { for (const d of job.sim.leaves) { d.angle = 1.7; d.vel = 0; } };
  { const { job, p, v, m } = setup(), [d, ux, uz] = doorOf(job); wide(job); put(p, d.pos[0] - ux * 2.5, d.pos[2] - uz * 2.5); v.crew.me.bag = ['taser', null, null, null, null];
    Object.assign(m, { x: d.pos[0] + ux * 2, z: d.pos[2] + uz * 2 }); m.be('hunt'); m.target = 'me'; let hits = 0, held = 0, moved = 0, back = 0; const full = m.strength;
    for (let i = 0; i < 60 * 14; i++) { if (i < 25) { m.x = d.pos[0] + ux * 2; m.z = d.pos[2] + uz * 2; } aim(p, [m.x, m.y + 1.1, m.z]); const x = m.x, z = m.z; tick(job, { fire: i % 20 < 10 }); p.health = 100; if (m.volts > 0) { if (!held) { hits++; job.monsters.length && (m.angry = false); } held++; moved = Math.max(moved, Math.hypot(m.x - x, m.z - z)); } if (held && !m.volts && !back) { back = i; job.monsters = []; } }
    check('taser: rigid for about 2.5 s', held > 140 && held < 160 && moved < 0.02, `${(held / 60).toFixed(1)} s`); check('taser: it has forgotten you, and is not hurt', hits === 1 && m.strength > full * 0.97, m.strength.toFixed(0)); check('taser: one shot in 13 s', job.arsenal.next === 2 && heard(job, 'taserHit') >= 1, job.arsenal.next); job.dispose(); }
  { const { job, p, v, m } = setup(), [d, ux, uz] = doorOf(job), [x, , z] = d.pos, far = { x: x + ux * 3, y: 1.2, z: z + uz * 3 }, near = { x: x - ux * 3, y: 1.2, z: z - uz * 3 }; job.monsters = []; wide(job); put(p, near.x, near.z); v.crew.me.bag = ['foam', null, null, null, null]; aim(p, [x, 1.2, z]);
    const clear = clearLine(job.sim, near, far), cell = job.grid.near(far.x, far.z), to = job.grid.near(near.x, near.z), steps = job.grid.flow(to, cell)[cell]; for (let i = 0; i < 40; i++) tick(job, { fire: i < 14 });
    check('foam: one shot fills the doorway', v.foam.length === 1 && !v.foam[0].low && v.foam[0].stage === 4, JSON.stringify(v.foam[0])); check('foam: nobody sees through it', clear && !clearLine(job.sim, near, far)); const round = job.grid.flow(to, cell)[cell]; check('foam: going round looks better to them, up to a point', round > steps && round <= steps + 400, `${steps}, now ${round}`);
    const yaw = Math.atan2(-ux, -uz); let t = 0; for (; t < 600 && (p.pos.x - x) * ux + (p.pos.z - z) * uz < 0.8; t++) tick(job, { yaw, pitch: 0, forward: 1, sprint: true }); check('foam: you push through, slowly', t > 60 && t < 200, `${(t / 60).toFixed(1)} s for 3.8 m`);
    v.crew.me.bag[0] = 'pistol'; put(p, near.x, near.z); aim(p, [x, 1.2, z]); let shots = 0; for (let i = 0; i < 600 && v.foam.length; i++) { const b = p.battery; tick(job, { fire: true }); if (p.battery < b - 1) shots++; } check('foam: or shoot it away', !v.foam.length && shots >= 10 && shots < 24, `${shots} pistol shots`); check('foam: and the way is as it was', job.grid.flow(to, cell)[cell] === steps && !job.grid.soft);
    v.crew.me.bag[0] = 'foam'; p.battery = 100; for (let i = 0; i < 60; i++) tick(job, { fire: i < 14 }); let s = 0; for (; s < 60 * 20 && v.foam.length; s++) tick(job); check('foam: gone by itself after a while', s > 60 * 12 && s < 60 * 17, `${(s / 60).toFixed(0)} s`); job.dispose(); }
  { const times = {}; for (const kind of MONSTER_IDS) { const { job, v, m } = setup(kind), [d] = doorOf(job); job.arsenal.foam.fill([d, 0, 0]); let t = 0; for (; t < 60 * 15 && v.foam.length; t++) { job.arsenal.foam.hold(Object.assign(m, { x: d.pos[0], y: 0, z: d.pos[2], state: 'hunt' }), d.pos[0], d.pos[2]); } times[kind] = [t / 60, m.is.heavy || m.is.charges, m.is.tall]; job.dispose(); }
    const all = Object.values(times), big = all.filter((a) => a[1]).map((a) => a[0]), small = all.filter((a) => !a[1] && a[2] < 1.65).map((a) => a[0]); check('foam: heavy ones tear through quickest, small ones slowest', big.every((t) => t < 2.6) && small.every((t) => t > 6) && all.every((a) => a[0] < 7), `heavy ${Math.max(...big).toFixed(1)} s, small ${small.length ? Math.min(...small).toFixed(1) : '-'} s`); }
  { // the real thing: it hunts you through a foamed door
    const { job, p, v, m } = setup(), [d, ux, uz] = doorOf(job), [x, , z] = d.pos; wide(job); put(p, x - ux * 3.5, z - uz * 3.5); Object.assign(m, { x: x + ux * 1.6, z: z + uz * 1.6 }); job.arsenal.foam.fill([d, 0, 0]); m.be('hunt'); m.target = 'me'; m.lastSeen = [p.pos.x, p.pos.z]; let stuck = 0, t = 0; for (; t < 60 * 20; t++) { p.health = 100; put(p, x - ux * 3.5, z - uz * 3.5); if (!['hunt', 'search', 'notice'].includes(m.state)) { m.be('hunt'); m.target = 'me'; } tick(job); if (!v.foam.length) stuck ||= t; if (Math.hypot(m.x - p.pos.x, m.z - p.pos.z) < 1.3) break; } check('foam: it buys you seconds, not safety', t > 60 * 2.5 && t < 60 * 17, `${(t / 60).toFixed(1)} s to reach you 5 m away`); job.dispose(); }
  { const { job, p, v, m } = setup(), [d, ux, uz] = doorOf(job), [x, , z] = d.pos; wide(job); put(p, x - ux * 3, z - uz * 3); aim(p, [x, 0.02, z]); for (let i = 0; i < 5; i++) tick(job, { lay: i === 0 }); check('mine: laid in front of you', v.laid.length === 1 && v.mines === 5 && v.laid[0].by === 'me', v.laid.length); const at = v.laid[0];
    tick(job, { lay: true }); tick(job, { yaw: p.yaw + 0.8 }); tick(job, { lay: true }); tick(job, { yaw: p.yaw + 0.8 }); tick(job, { lay: true }); tick(job, { yaw: p.yaw + 0.8 }); tick(job, { lay: true }); check('mine: three down at most', v.laid.length === 3 && v.mines === 3, `${v.laid.length} laid, ${v.mines} left`); v.laid = [at];
    job.arsenal.foam.fill([d, 0, 0]); put(p, x - ux * 3.9, z - uz * 3.9); Object.assign(m, { x: at.x + ux * 0.8, z: at.z + uz * 0.8, y: 0 }); m.be('hunt'); m.target = 'me'; const full = m.strength, from = [m.x, m.z]; p.health = 100; job.arsenal.news.length = 0; tick(job, { blow: true }); const still = v.laid.length; let away = 0; for (let i = 0; i < 70; i++) { tick(job); away = Math.max(away, Math.hypot(m.x - from[0], m.z - from[1])); }
    check('mine: the switch, a moment, the bang', still === 1 && !v.laid.length && heard(job, 'mineClick') === 1 && heard(job, 'mineBang') === 1); check('mine: hurts it badly, does not end it', m.strength < full * 0.65 && m.strength > full * 0.1 && !['dazed', 'trapped'].includes(m.state), `${Math.round((m.strength / full) * 100)}% left, ${m.state}`); check('mine: and throws it', away > 0.8, `${away.toFixed(1)} m`); check('mine: takes the foam with it', !v.foam.length); check('mine: you too, if you stand there', p.health < 100 && p.health > 30, p.health.toFixed(0));
    job.monsters = []; v.mines = 2; put(p, x - ux * 3, z - uz * 3); aim(p, [x, 0.02, z]); tick(job, { lay: true }); tick(job); const mine = v.laid[0]; use(job, [mine.x, mine.y + 0.1, mine.z], () => !v.laid.length); check('mine: can be picked up again', !v.laid.length && v.mines === 2); check('mine: kept for the next job', job.save.mines === 2);
    for (let i = 0; i < 20; i++) { m.strength = 5; v.laid.push({ id: 90 + i, x, y: 0, z, by: 'me' }); Object.assign(m, { x, z, y: 0, state: 'hunt' }); job.monsters = [m]; job.arsenal.mines.bang(v.laid.at(-1)); } check('mine: twenty of them still do not end it', m.strength > 0 && m.state !== 'dazed', m.strength.toFixed(0)); job.dispose(); }
  { // what a load costs your legs, and what the beam upgrade is worth
    const { job, p, v } = setup(); job.monsters = []; const paces = [], better = []; for (const up of [0, 1]) for (const w of [1, 2, 3]) { v.up.beam = up * SHOP.beam.most; const i = v.items.find((o) => GOODS[o.kind].weight === w) || Object.assign(v.items[0], { kind: Object.keys(GOODS).find((k) => GOODS[k].weight === w) }); i.by = 'me'; job.pace('me'); (up ? better : paces).push(1 - p.pace); i.by = 0; } check('weight slows you: barely, some, clearly', Math.abs(paces[0] - 0.04) < 0.01 && Math.abs(paces[1] - 0.13) < 0.01 && Math.abs(paces[2] - 0.25) < 0.01, paces.map((k) => `${Math.round(k * 100)}%`).join(', ')); check('the beam upgrade helps', better.every((k, i) => k < paces[i] * 0.85), better.map((k) => `${Math.round(k * 100)}%`).join(', ')); job.dispose(); }
}
// Buying and packing guns.
{
  const job = new Job(R, { seed: 5, quick: true, saved: { money: 19000, guns: ['smg', 'nonsense'] } }), v = job.view; job.addPlayer('me', {});
  check('guns you own are remembered, nonsense is not', v.guns.join() === 'pistol,smg');
  for (const g of Object.keys(GUNS)) job.order('me', { do: 'buy', what: g });
  check('the shop sells every gun once', v.guns.length === 9 && v.money === 19000 - Object.entries(GUNS).filter(([g]) => g !== 'smg').reduce((n, [, g]) => n + g.price, 0), v.money);
  check('five slots, no more', v.crew.me.bag.length === 5 && v.crew.me.load.length === 5, v.crew.me.bag.join());
  job.order('me', { do: 'pack', what: 'minigun' }); const full = v.crew.me.load.length === 5; job.order('me', { do: 'pack', what: 'smg' }); job.order('me', { do: 'pack', what: 'minigun' });
  check('the locker decides what you take', full && v.crew.me.bag.includes('minigun') && !v.crew.me.bag.includes('smg')); check('and it is kept', job.save.load.includes('minigun') && job.save.guns.length === 9); job.dispose();
}

// Lockers: everyone else gives up, the Lodger reaches in, and bursting out saves you.
for (const kind of MONSTER_IDS) {
  const run = (burst) => {
    const job = new Job(R, { seed: 2, quick: true, start: { kind: 'site', site: 'house', seed: 2 } }), p = job.addPlayer('me', {});
    for (let i = 0; i < 40; i++) tick(job);
    job.mood.calm = 0; job.monsters = [new Monster(1, kind, 0, 0, job.rng)];
    const m = job.monsters[0], k = 0, l = job.sim.level.lockers[k], [x, z] = job.mood.around(l.front[0], l.front[2], 3, 5);
    Object.assign(m, { x, z }); m.be('hunt'); m.target = 'me'; m.sees = true; m.sawAt = job.sim.tick; m.last = [l.front[0], l.front[2]]; m.lost = 0;
    p.hide = k; p.hidAt = job.sim.tick; p.pos = { x: l.pos[0], y: 0, z: l.pos[2] }; job.view.hiding.push(k);
    let state = '';
    for (let t = 0; t < 60 * 14 && p.health === 100; t++) {
      const out = burst && m.state === 'reach' && m.time > 0.6;
      tick(job, { use: out }); state += state.endsWith(m.state) ? '' : ` ${m.state}`;
      if (out) break;
    }
    const got = { health: p.health, state, now: m.state }; job.dispose(); return got;
  };
  const a = run(false), name = MONSTERS[kind].name;
  if (MONSTERS[kind].reaches) { check(`${name} reaches into your locker`, a.health < 100, a.state); const b = run(true); check('unless you burst out', b.health === 100 && b.now === 'reel', b.state); } else check(`${name} can't get you in a locker`, a.health === 100, a.state);
}

// Losing them: run out of sight and it goes where you were, not where you are.
{
  let fooled = 0, tries = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const job = new Job(R, { seed, quick: true, start: { kind: 'site', site: 'house', seed } }), p = job.addPlayer('me', {});
    for (let i = 0; i < 40; i++) tick(job);
    job.mood.calm = 0; job.mood.hint = 99; const m = job.monsters[0];
    const last = job.mood.around(m.x, m.z, 5, 8);
    let away; do away = job.mood.around(last[0], last[1], 16, 25); while (Math.hypot(away[0] - m.x, away[1] - m.z) < 14 || job.grid.open(...away, ...last) || job.grid.open(...away, m.x, m.z)); // really gone, not standing behind it nor in plain view of that spot
    m.be('hunt'); m.target = 'me'; m.sees = true; m.last = last; m.lost = 1; m.sawAt = job.sim.tick;
    p.pos = { x: away[0], y: 0.02, z: away[1] };
    let near = 1e9, again = false; for (let t = 0; t < 480 && !again; t++) { m.sees = t === 0; if (t === 1) m.last = last; tick(job); again = t > 1 && m.sees && near >= 2; near = Math.min(near, Math.hypot(m.x - last[0], m.z - last[1])); }
    if (!again) tries++; if (!again && near < 2 && p.health === 100) fooled++;
    job.dispose();
  }
  check('out of sight, it goes to where it last saw you', fooled >= tries - 1 && tries > 7, `${fooled} of ${tries}`);
}

// The four from the far places, and what each of them minds.
{
  const start = (site, kind, seed = 4) => { const job = new Job(R, { seed, quick: true, start: { kind: 'site', site, seed } }), p = job.addPlayer('me', {}); for (let i = 0; i < 40; i++) tick(job); job.mood.calm = 0; job.mood.toy.next = 1e9; job.mood.hint = 1e9; job.force = 'danger'; job.monsters = [new Monster(1, kind, 0, 0, job.rng)]; return { job, p, m: job.monsters[0], v: job.view }; };
  const cellNear = (job, x, z, from, to, open = true) => job.cells.map((c) => job.grid.at(c)).find(([a, b]) => { const d = Math.hypot(a - x, b - z); return d > from && d < to && (!open || job.grid.open(x, z, a, b)); });
  { // Mister Jolly: hear the tune and walk away, and nothing comes out.
    let left = 0, stayed = 0, sprung = 0; const n = 6;
    for (let seed = 1; seed <= n; seed++) for (const go of [true, false]) {
      const { job, p, m } = start('fair', 'clown', seed), l = job.sim.level.lockers.find((o) => !job.grid.inSafe(o.front[0], o.front[2])), at = cellNear(job, l.front[0], l.front[2], 2.2, 4.5);
      const put = ([x, z]) => { p.pos = { x, y: 0.02, z }; p.vel = { x: 0, y: 0, z: 0 }; };
      put(at); tick(job); m.wait = 0; tick(job); tick(job); if (m.state !== 'tune') { job.dispose(); continue; }
      const s = job.sim.level.lockers[m.set], far = job.cells.map((c) => job.grid.at(c)).find(([a, b]) => Math.hypot(a - s.pos[0], b - s.pos[2]) > 16);
      let out = false; for (let t = 0; t < 60 * 6; t++) { put(go && t > 60 ? far : at); tick(job); out ||= m.state === 'emerge'; }
      if (go) { if (!out) left++; } else { stayed++; if (out) sprung++; } job.dispose();
    }
    check('Mister Jolly: walk away from the tune and the locker stays shut', left >= n - 1, `${left} of ${n}`); check('stay, and he springs out', sprung === stayed && stayed > 3, `${sprung} of ${stayed}`);
  }
  { // The Yeti reads the snow. Nothing is written up on a table.
    const { job, p, m } = start('snow', 'yeti'), [x, z] = job.grid.at(job.cells[Math.floor(job.cells.length / 2)]), room = job.cells.map((c) => job.grid.at(c)).filter(([a, b]) => Math.hypot(a - x, b - z) < 5 && job.grid.open(x, z, a, b));
    const far = job.cells.map((c) => job.grid.at(c)).find(([a, b]) => Math.hypot(a - x, b - z) > 18); Object.assign(m, { x: far[0], z: far[1] });
    for (let i = 0; i < 12; i++) { const [a, b] = room[(i * 7) % room.length]; p.pos = { x: a, y: 0.02, z: b }; p.vel = { x: 0, y: 0, z: 0 }; tick(job); tick(job); }
    const down = m.trail.get('me').length; for (let i = 0; i < 12; i++) { const [a, b] = room[(i * 5) % room.length]; p.pos = { x: a, y: 1.1, z: b }; p.vel = { x: 0, y: 0, z: 0 }; tick(job); }
    check('the Yeti: you leave prints, but not up on things', down > 4 && m.trail.get('me').length === down, `${down} prints`); job.dispose();
  }
  { // The Stowaway is blind. Standing still in front of it is safe; running is not.
    const seen = {}; for (const [how, input] of [['still', {}], ['crouched', { forward: 1, crouch: true }], ['running', { forward: 1, sprint: true }]]) {
      const { job, p, m } = start('ship', 'stowaway'), at = job.cells.map((c) => job.grid.at(c)).find(([a, b]) => cellNear(job, a, b, 4.5, 5.5)), b = cellNear(job, at[0], at[1], 4.5, 5.5); seen[how] = false;
      for (let t = 0; t < 180; t++) { Object.assign(m, { x: at[0], z: at[1] }); m.yaw = Math.atan2(-(b[0] - at[0]), -(b[1] - at[1])); if (t % 12 === 0) { p.pos = { x: b[0], y: 0.02, z: b[1] }; } tick(job, input); seen[how] ||= ['notice', 'hunt'].includes(m.state); } job.dispose();
    }
    check('the Stowaway: blind to who keeps still or creeps', !seen.still && !seen.crouched); check('but it hears you run', seen.running);
  }
  { // The Landlord: the fuller the cart, the faster.
    const pace = (full) => { const { job, p, m, v } = start('underworld', 'landlord'); if (full) v.items.slice(0, 8).forEach((i, k) => { i.slot = k; }); let best = 0; const from = job.cells.map((c) => job.grid.at(c)).find(([a, b]) => cellNear(job, a, b, 7, 9)), to = cellNear(job, from[0], from[1], 7, 9); Object.assign(m, { x: from[0], z: from[1] }); m.be('hunt'); m.target = 'me'; m.sees = true; m.sawAt = job.sim.tick; m.last = to; for (let t = 0; t < 60; t++) { p.pos = { x: to[0], y: 0.02, z: to[1] }; p.health = 100; tick(job); best = Math.max(best, m.speed); } job.dispose(); return best; };
    const empty = pace(false), full = pace(true); check('the Landlord: the fuller the cart, the faster he comes', full > empty * 1.15, `${empty.toFixed(1)}, ${full.toFixed(1)} m/s`);
  }
}

// They play with you. It must happen, never hurt, never be seen to arrive, and always end.
{
  const count = {}; let hurt = 0, stuck = 0, popped = 0, boos = 0, minutes = 0;
  for (const [n, site] of ['house', 'hospital', 'tunnel', 'snow', 'ship', 'underworld'].entries()) {
    const job = new Job(R, { seed: 20 + n, quick: true, start: { kind: 'site', site, seed: 20 + n } }), p = job.addPlayer('me', {}), was = new Map(), since = new Map(); for (let i = 0; i < 40; i++) tick(job); job.mood.calm = 0;
    const open = job.cells.map((c) => job.grid.at(c)).find(([a, b]) => !job.grid.inSafe(a, b) && [2, 3].every((d) => job.grid.open(a, b, a + d, b) && job.grid.open(a, b, a - d, b) && !job.grid.g[job.grid.cell(a + d, b)] && !job.grid.g[job.grid.cell(a - d, b)])) || job.grid.at(job.cells[0]);
    let yaw = 0, turn = 0;
    for (let t = 0; t < 60 * 240; t++) {
      if (t % 500 === 0) yaw += 1.9; if (turn > 0 && --turn < 20) yaw += Math.PI / 20;
      // Stands about, turning now and then, and round when something breathes in its ear. Real hunts are sent away: only the playing is measured.
      p.pos = { x: open[0], y: 0.02, z: open[1] }; p.vel = { x: 0, y: 0, z: 0 }; const before = p.health; tick(job, { yaw });
      for (const [what, , trick] of job.arsenal.news) if (what === 'trick' && trick !== 'mood') { count[trick] = (count[trick] || 0) + 1; if (trick === 'ear') turn = 40; } job.arsenal.news.length = 0;
      for (const m of job.monsters) {
        const play = ['boo', 'scare', 'gone', 'taunt', 'stalk'].includes(m.state); if (play && p.health < before) hurt++;
        if (m.state === 'boo' && was.get(m) === 'gone') { boos++; const dx = m.x - p.pos.x, dz = m.z - p.pos.z; if ((dx * -Math.sin(p.yaw) + dz * -Math.cos(p.yaw)) / Math.hypot(dx, dz) > 0.35) popped++; }
        since.set(m, play ? (since.get(m) || 0) + 1 : 0); if (since.get(m) > 60 * 32) { stuck++; since.set(m, 0); }
        was.set(m, m.state); if (['notice', 'hunt', 'creep', 'windup', 'charge', 'gloat', 'reach'].includes(m.state)) { m.be('roam'); m.target = null; m.sees = false; m.goal = null; [m.x, m.z] = job.somewhere(); }
      }
      p.health = 100; const { toy } = job.mood; job.mood.left = 1e9; job.mood.chased = 0; toy.next = Math.min(toy.next, 5); toy.faces = 9; toy.was.clear(); toy.lately.length = 0; job.mood.of('me').go(t % 7200 < 3600 ? 'tension' : 'uneasy'); if (t % 1500 === 0 && !toy.hush && !toy.busy) toy.silence('me');
    }
    minutes += 4; job.dispose();
  }
  check('they play tricks on you', Object.keys(count).length >= 6 && count.hush > 3, Object.entries(count).map(([k, c]) => `${k} ${c}`).join(', '));
  check('now and then one stands behind you', boos >= 3 && count.boo >= 2, `${boos} times in ${minutes} minutes`); check('nobody ever sees it arrive', popped === 0, popped); check('and it never hurts, and always ends', !hurt && !stuck, `${hurt}, ${stuck}`);
}

// Beaten is not caught. On its feet it plays dead; a trap at once takes it; a trap too late has to be earned; and a can only keeps in the elevator.
{
  const setup = (kind) => { const job = new Job(R, { seed: 3, quick: true, start: { kind: 'site', site: 'house', seed: 3, relic: 'none' } }), p = job.addPlayer('me', {}); for (let i = 0; i < 40; i++) tick(job); job.mood.calm = 0; job.mood.left = job.mood.hint = job.mood.toy.next = 1e9; const c = job.grid.at(job.cells.find((k) => { const [x, z] = job.grid.at(k); return job.grid.open(x, z, x + 3, z) && clearLine(job.sim, { x, y: 1.4, z }, { x: x + 3, y: 1.4, z }); })), m = new Monster(1, kind, c[0] + 1.3, c[1], job.rng); job.monsters = [m]; const stand = () => { p.pos = { x: c[0], y: 0.02, z: c[1] }; p.vel = { x: 0, y: 0, z: 0 }; p.health = 100; aim(p, [m.x, 0.4, m.z]); }; stand(); return { job, p, m, stand, v: job.view, c }; };
  let up = 0, least = 99, most = 0, angry = 0, told = 0; for (const kind of MONSTER_IDS) { const { job, p, m, stand } = setup(kind); fall(m); let t = 0, said = false; for (; t < 60 * 20 && m.state === 'fake'; t++) { stand(); job.play('me', sanitizeInput({ seq: ++seq, yaw: p.yaw, pitch: p.pitch })); job.step(); for (const e of job.arsenal.news) said ||= e[0] === 'roar'; job.arsenal.news.length = 0; } if (m.state !== 'fake') up++; if (said) told++; if (m.fury > 8) angry++; least = Math.min(least, t / 60); most = Math.max(most, t / 60); job.dispose(); }
  check('looked at, one that plays dead gets up in 7 to 14 s, roaring and angrier', up === MONSTER_IDS.length && angry === up && told === up && least > 6.9 && most < 14.1, `${up}, ${least.toFixed(1)} to ${most.toFixed(1)} s`);
  { const { job, p, m, stand } = setup('nun'); fall(m); let t = 0; for (; t < 60 * 20 && m.state === 'fake'; t++) { stand(); tick(job, { yaw: p.yaw + Math.PI, pitch: 0 }); } check('turn your back and it is up sooner', t / 60 < 5.5, `${(t / 60).toFixed(1)} s`); job.dispose(); }
  { const { job, m, stand, v } = setup('nun'); fall(m); for (let i = 0; i < 60; i++) { stand(); tick(job); } stand(); tick(job, { use: true }); check('a trap at once takes it', m.state === 'trapped', m.state); for (let i = 0; i < 60 * JOB.trapTime + 3; i++) tick(job);
    const can = v.items.find((i) => i.kind === 'caught'); check('the can says how long it holds, and we are told', can?.left === CAN.holds && /elevator/.test(v.note.text), can?.left); let t = 0, held = 0; job.sim.players.get('me').hide = -2; for (; t < 60 * 100 && v.items.includes(can); t++) { tick(job); if (can.left <= 10) held++; }
    check('outside the elevator it bursts', Math.abs(t / 60 - CAN.holds) < 2 && held > 500 && job.monsters.includes(m) && m.state !== 'trapped' && !v.site.caught, `${(t / 60).toFixed(0)} s, ${m.state}`); job.dispose(); }
  { const { job, m, stand, v } = setup('nun'); fall(m); m.time = 1; stand(); tick(job, { use: true }); for (let i = 0; i < 60 * JOB.trapTime + 3; i++) tick(job); const can = v.items.find((i) => i.kind === 'caught'), { lift } = job.sim.level; job.bodies.delete(can.id); Object.assign(can, { x: (lift.x0 + lift.x1) / 2, y: 0.3, z: (lift.z0 + lift.z1) / 2 }); job.sim.players.get('me').hide = -2; for (let i = 0; i < 60 * 100; i++) tick(job); check('in the elevator it never does', v.items.includes(can) && can.left === undefined && !job.monsters.includes(m)); job.dispose(); }
  { const { job, m, stand, v } = setup('nun'); fall(m); for (let i = 0; i < 60 * 5; i++) { stand(); tick(job); } stand(); tick(job, { use: true }); const weak = m.state === 'snared' && m.strength < m.most * 0.35 && v.traps[0]?.holds > 0; job.arsenal.hurt(m, m.most, 'me'); check('a trap too late: it struggles, weak, and has to be stunned again', weak && m.state === 'trapped', m.state); job.dispose(); }
}

// The cart: a bot pushes it from the far side of the building to the elevator.
for (const site of SITE_IDS) {
  let home = 0, slow = 0, stuck = '';
  const runs = 8;
  for (let seed = 1; seed <= runs; seed++) {
    const job = new Job(R, { seed, quick: true, start: { kind: 'site', site, seed } }), p = job.addPlayer('me', {}), { level } = job.sim, { lift } = level;
    for (let i = 0; i < 40; i++) tick(job);
    job.clear();
    const got = pushHome(job, p, tick);
    if (got.ok) { home++; slow = Math.max(slow, got.seconds); } else stuck ||= `seed ${seed} from room ${got.room}`;
    job.dispose();
  }
  check(`${SITES[site].name}: the cart gets home from the far rooms`, home === runs, `${home} of ${runs}, slowest ${slow.toFixed(0)} s ${stuck}`);
}
// Shoving the cart off with Q: from all over every kind of building, in every direction, as hard as it goes.
{
  let throws = 0, out = 0, jumps = 0, long = 0, never = 0, wedged = 0, far = 0, spilled = 0, lost = 0, blind = 0;
  for (const site of SITE_IDS) for (let seed = 1; seed <= 5; seed++) {
    const job = new Job(R, { seed, quick: true, start: { kind: 'site', site, seed } }), p = job.addPlayer('me', {}), { level } = job.sim, rng = seededRandom(seed * 77), v = job.view;
    for (let i = 0; i < 40; i++) tick(job); job.clear();
    v.items.filter((i) => i.value).slice(0, 5).forEach((i, k) => { i.slot = k; }); let burnt = 0; const sunk = job.places.sunk; job.places.sunk = function (i, b) { const gone = sunk.call(this, i, b); if (gone && !v.items.includes(i)) burnt += i.value; return gone; }; // what rolls into the lava is gone, and should be
    const worth = v.items.reduce((n, i) => n + i.value, 0), rooms = level.rooms.filter((r) => !['shaft', 'lift', 'entrance'].includes(r.type));
    for (let n = 0; n < 6; n++) {
      let at = null;
      for (let t = 0; t < 60 && !at; t++) { const r = rooms[Math.floor(rng() * rooms.length)], x = r.x + 0.6 + rng() * (r.w - 1.2), z = r.z + 0.6 + rng() * (r.d - 1.2), yaw = rng() * 6.28; if (cartFits(job.sim, x, z, yaw) && fits(job.sim, x + Math.sin(yaw) * CART.hold, 0.02, z + Math.cos(yaw) * CART.hold, PLAYER.halfHeight) && !level.pits?.some((o) => x > o.x0 - 0.6 && x < o.x1 + 0.6 && z > o.z0 - 0.6 && z < o.z1 + 0.6)) at = { x, z, yaw }; }
      if (!at) continue; throws++;
      job.stopCart(); Object.assign(v.cart, at, { by: 'me' }); p.pos = { x: at.x + Math.sin(at.yaw) * CART.hold, y: 0.02, z: at.z + Math.cos(at.yaw) * CART.hold }; p.vel = { x: 0, y: 0, z: 0 }; p.health = 100; p.push = { x: at.x, z: at.z, yaw: at.yaw, load: n % 2 ? 10 : 0, spin: 0 };
      for (let t = 0; t < 58; t++) tick(job, { throw: true, yaw: at.yaw }); tick(job, { yaw: at.yaw });
      if (!v.cart.roll || p.push) never++;
      let t = 0, was = { ...v.cart }, start = was; for (; t < 60 * 25 && v.cart.roll; t++) {
        tick(job); const c = v.cart; if (Math.hypot(c.x - was.x, c.z - was.z) > 0.25) jumps++;
        if (!level.rooms.some((r) => c.x > r.x - 0.3 && c.x < r.x + r.w + 0.3 && c.z > r.z - 0.3 && c.z < r.z + r.d + 0.3)) out++;
        was = { ...c };
      }
      if (v.cart.roll) never++; long = Math.max(long, t / 60); far = Math.max(far, Math.hypot(was.x - start.x, was.z - start.z)); if (!cartFits(job.sim, v.cart.x, v.cart.z, v.cart.yaw)) blind++;
      if (!canTake(job.sim, v.cart)) wedged++;
      if (n % 3 === 0) { p.pos = { x: v.cart.x + 1.2, y: 0.02, z: v.cart.z }; }
    }
    for (let i = 0; i < 200; i++) tick(job); spilled += v.items.filter((i) => i.slot < 0 && i.value).length; if (v.items.reduce((n, i) => n + i.value, 0) + burnt < worth) lost++;
    job.dispose();
  }
  check('a shoved cart never leaves the building', throws > 200 && !out && !jumps && !blind, `${throws} shoves, ${out} out, ${jumps} jumps, ${blind} in a wall`);
  check('it always comes to rest where you can take it again', !never && !wedged && long < 14, `${never} never, ${wedged} wedged, longest ${long.toFixed(1)} s, farthest ${far.toFixed(1)} m`);
  check('a crash loses nothing for good', lost === 0, lost);

  // One tidy example in a long corridor of our own choosing: a tap, a full shove, and a monster in the way.
  const roll = (hold, load, foe) => {
    const job = new Job(R, { seed: 7, quick: true, start: { kind: 'site', site: 'hospital', seed: 7 } }), p = job.addPlayer('me', {}), { level } = job.sim, r = [...level.rooms].sort((a, b) => b.w * b.d - a.w * a.d)[0]; for (let i = 0; i < 40; i++) tick(job);
    let best = null; for (let x = r.x + 0.6; x < r.x + r.w - 0.6; x += 0.2) for (const yaw of [0, Math.PI]) { let z = yaw ? r.z + 1.8 : r.z + r.d - 1.8, n = 0; const z0 = z; while (cartFits(job.sim, x, z, yaw) && n < 100) { z += yaw ? 0.1 : -0.1; n++; } if ((!best || n > best.n) && fits(job.sim, x, 0.02, z0 + Math.cos(yaw) * CART.hold, PLAYER.halfHeight)) best = { x, z: z0, yaw, n }; }
    job.mood.calm = 0; const m = job.monsters[0]; job.clear();
    Object.assign(job.view.cart, { x: best.x, z: best.z, yaw: best.yaw, by: 'me' }); p.pos = { x: best.x, y: 0.02, z: best.z + Math.cos(best.yaw) * CART.hold }; p.push = { x: best.x, z: best.z, yaw: best.yaw, load, spin: 0 };
    for (let i = 0; i < hold; i++) tick(job, { throw: true, yaw: best.yaw }); if (foe) { job.monsters.push(m); Object.assign(m, { x: best.x, y: 0, z: best.z - Math.cos(best.yaw) * 2 }); m.be('gloat'); } tick(job, { yaw: best.yaw }); const c = job.roll, v = Math.hypot(c.vx, c.vz); let reeled = false;
    for (let i = 0; i < 40; i++) { tick(job); if (foe && m.state === 'reel') reeled = true; } const health = m.strength / m.most; job.dispose(); return { v, reeled, health };
  };
  const [tap, full, heavy, foe] = [roll(3, 0), roll(60, 0), roll(60, 30), roll(60, 0, true)];
  check('Q on the cart: a tap nudges it, holding sends it off, a full one goes slower', tap.v < 3.2 && full.v > 8.5 && heavy.v < full.v * 0.8, [tap, full, heavy].map((o) => o.v.toFixed(1)).join(', '));
  check('it bowls a monster over and does it no harm', foe.reeled && foe.health > 0.99, `${foe.reeled}, ${foe.health}`);
}

// Looking out of hiding places: every gap is known, and nothing turns your head past it.
{
  const seen = new Map(); let past = 0;
  for (const site of SITE_IDS) for (let seed = 1; seed <= 3; seed++) {
    const job = new Job(R, { seed, quick: true, start: { kind: 'site', site, seed } }), p = job.addPlayer('me', {}), { lockers } = job.sim.level;
    for (const [k, l] of lockers.entries()) {
      if (seen.has(l.gap)) continue; seen.set(l.gap, site); const g = gapOf(l), out = facing(l);
      p.hide = k; for (const yaw of [out + 3, out - 3, out + 6.2, out - 0.1 - Math.PI * 4]) for (const pitch of [1.5, -1.5]) { tick(job, { yaw, pitch }); const off = Math.atan2(Math.sin(p.yaw - out), Math.cos(p.yaw - out)); if (Math.abs(off) > g.side + 1e-6 || p.pitch > g.up + 1e-6 || p.pitch < -g.down - 1e-6) past++; }
      const o = { yaw: out, pitch: 0 }; for (let i = 0; i < 400; i++) easeLook(l, o, 0.02, 0.02); const edge = Math.atan2(Math.sin(o.yaw - out), Math.cos(o.yaw - out)), copy = { ...o }; tick(job, copy); if (Math.abs(p.yaw - o.yaw) > 1e-6 || edge < g.side * 0.93 || edge > g.side + 1e-6) past++; // what your mouse does is what the rules allow
      easeLook(l, o, -0.02, 0); if (Math.abs(Math.atan2(Math.sin(o.yaw - out), Math.cos(o.yaw - out)) - (edge - 0.02)) > 1e-6) past++; // and coming back never sticks
      p.hide = -1; tick(job, { yaw: out + 2 }); if (Math.abs(p.yaw - out - 2) > 1e-6 && Math.abs(Math.sin((p.yaw - out - 2) / 2)) > 1e-6) past++;
    }
    job.dispose();
  }
  check('every hiding place has its own gap', seen.size === Object.keys(GAPS).length && !seen.has(undefined), [...seen.keys()].join(', ')); check('and you can only turn as far as it lets you see', past === 0, past);
}

// Aiming: slower, no sprint, tighter. Not with empty hands, not with something in the beam.
{
  const job = new Job(R, { seed: 1, quick: true, start: { kind: 'yard' } }), p = job.addPlayer('me', {}), bag = job.view.crew.me.bag;
  const speed = (input, arm = 'pistol') => { bag[0] = arm; p.pos = { x: 0, y: 0.02, z: 0 }; p.vel = { x: 0, y: 0, z: 0 }; for (let i = 0; i < 25; i++) tick(job, { yaw: 0, forward: 1, slot: 0, ...input }); return Math.hypot(p.vel.x, p.vel.z); };
  const walk = speed({}), aimed = speed({ aim: true }), rush = speed({ aim: true, sprint: true }), empty = speed({ aim: true }, null), club = speed({ aim: true }, 'bone'); p.laden = true; const laden = speed({ aim: true }); p.laden = false;
  check('aiming slows your walk by the number in the constants', Math.abs(aimed / walk - AIM.slow) < 0.01 && Math.abs(rush - aimed) < 0.05, `${walk.toFixed(2)} to ${aimed.toFixed(2)} m/s`); check('but not empty hands, a club, or something in the beam', [empty, club, laden].every((n) => Math.abs(n - walk) < 0.05));
  const wide = (a) => Math.max(...Array.from({ length: 200 }, (_, i) => { const [d] = spread('smg', { x: 0, y: 0, z: -1 }, i, a); return Math.hypot(d.x, d.y); })); check('and shots stay closer together', wide(true) < wide(false) * 0.6, `${wide(false).toFixed(3)} to ${wide(true).toFixed(3)}`); job.dispose();
}
const w = Math.max(...results.map((r) => r.name.length));
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name.padEnd(w)}  ${r.value}`);
const failed = results.filter((r) => !r.ok).length;
// ---- Hats that are earned (client/src/core/unlocks.js): by place, by quests, and never twice ----
{
  const { createUnlocks } = await import('../client/src/core/unlocks.js'), { HATS } = await import('../shared/constants/goods.js'), kept = {}, store = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } }, n = (name) => HATS.findIndex((h) => h.name === name), said = [];
  const open = () => createUnlocks(store, (names) => said.push(...names)), view = (o) => ({ day: 1, last: null, ...o });
  check('every hat has a way to it', HATS.every(({ unlock: u }) => !u || (u.site ? Object.hasOwn(SITES, u.site) : u.quests > 0)) && HATS.slice(0, 8).every((h) => !h.unlock));
  let me = open(); check('the old hats are everybody\'s, the earned ones are not', HATS.slice(0, 8).every((_, i) => me.has(i)) && HATS.every((h, i) => me.has(i) === !h.unlock) && !me.has(999));
  me.look(null); me.look(view({ day: 5, last: { paid: true, site: 'hospital' }, questsDone: 4 })); check('what a crew did before you came does not count', !me.has(n('Nurse\'s cap')) && !me.has(n('Rubber duck')));
  const job = new Job(R, { seed: 3, quick: true, start: { kind: 'site', site: 'snow', seed: 3, danger: 1 } }); job.addPlayer('me'); me = open(); me.look(job.view); job.finish(false); me.look(job.view); const lost = me.has(n('Fur hat')); job.dispose();
  const paid = new Job(R, { seed: 3, quick: true, start: { kind: 'site', site: 'snow', seed: 3, danger: 1 } }); paid.addPlayer('me'); me = open(); me.look(paid.view); paid.finish(true); me.look(paid.view); me.look(paid.view); paid.dispose();
  check('home with the quota earns that place\'s hat, thrown out does not', !lost && me.has(n('Fur hat')) && !me.has(n('Halo')) && said.join() === 'Fur hat', said.join());
  me = open(); check('and it is still yours tomorrow', me.has(n('Fur hat')));
  me.look(view({ questsDone: 0 })); me.look(view({ questsDone: 1 })); me.look(view({ questsDone: 1 })); check('a quest earns one too', me.has(n('Rubber duck')) && me.quests === 1);
  me = open(); me.look(view({ questsDone: 1 })); me.look(view({ questsDone: 2 })); check('coming back counts nothing twice', me.quests === 2 && !me.has(n('Lampshade')), me.quests);
  me = open(); me.look(view({})); me.look(view({ questsDone: 1 })); check('quests add up over jobs', me.quests === 3 && me.has(n('Lampshade')));
  kept['paremoval.earned'] = '{"homes":["nowhere",5],"quests":"many"}'; me = open(); check('a broken record starts fresh', !me.has(n('Halo')) && me.quests === 0 && me.has(0));
}

console.log(failed ? `\n${failed} check(s) failed` : `\nall ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
