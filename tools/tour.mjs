// Photographs the moments that matter, in headless Chromium (no window, muted): headquarters
// and its three stations, the van, the elevator, carrying, the cart, trapping, hiding, being caught.
//   npm run tour                     all of them -> review/tour-*.png
//   npm run tour -- shop reach       only the ones whose name contains one of these words
//   --site=tunnel --seed=3 --size=1280x720 --graphics=high
// Exits 1 if any page reports an error. Leaves no server or browser running.
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateLevel } from '../shared/levels/generate.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), flags = { site: 'house', seed: '7', size: '1280x720', graphics: 'high' }, words = [];
for (const a of process.argv.slice(2)) { const m = a.match(/^--(\w+)=(.*)$/); if (m) flags[m[1]] = m[2]; else words.push(a); }
const [width, height] = flags.size.split('x').map(Number);

// Runs in the page. aim(from, at): stand there, look at that.
const HELP = () => {
  const g = window.__game;
  window.aim = (from, at, eye = 1.6) => { if (from) g.teleport(...from); const s = g.session.sim.players.get(g.session.me).pos, i = g.state(); g.look(Math.atan2(-(at[0] - s.x), -(at[2] - s.z)) - window.yaw(), Math.atan2(at[1] - s.y - eye, Math.hypot(at[0] - s.x, at[2] - s.z)) - i.pitch); };
  window.yaw = () => g.state().yaw;
  // Something to look at in the middle of the biggest room, and a clear spot to look from.
  window.room = () => [...g.level.rooms].filter((r) => r.type !== 'entrance' && r.type !== 'lift').sort((a, b) => b.w * b.d - a.w * a.d)[0];
  window.beast = (x, z, state, extra = {}) => { g.session.job.mood.calm = 0; g.session.job.clear(1); const m = g.session.job.monsters[0]; Object.assign(m, { x, z, ...extra }); m.be(state); window.frozen = m; return m; };
};
const site = (extra = '') => `seed=${flags.seed}&site=${flags.site}${extra}`;
const at = (name, seed = 3) => `seed=${seed}&site=${name}&relic=none`;
// Stands `far` in front of the first thing of that kind (shared/sim/places.js), `side` to the side, and looks at it.
const by = (kind, far, side = 0, high = 1.1, n = 0) => `j.clear(); const o = g.level.gear.filter((e) => e.kind === "${kind}")[${n}], f = o.face; aim([o.pos[0] + f[0] * ${far} + f[1] * ${side}, 0, o.pos[2] + f[1] * ${far} - f[0] * ${side}], [o.pos[0], ${high}, o.pos[2]]);`;
// The first building of that kind with a locked room, and standing in front of its door (far < 0: inside).
const locked = (name) => { let seed = Number(flags.seed); while (!generateLevel(seed, name).secret) seed++; return at(name, seed); };
const pass = (far, side = 0) => `j.clear(); j.view.passes = 2; const s = g.level.secret, f = s.face, d = s.door; aim([d[0] - f[0] * ${far} + f[1] * ${side}, 0, d[2] - f[1] * ${far} + f[0] * ${side}], ${far < 0 ? '[d[0] + f[0] * 4, 1.25, d[2] + f[1] * 4]' : 's.reader'});`;
// The shop turned to one thing: which tab, and the name to stop at.
const ware = (tab, name) => `j.money = j.view.money = 2600; g.stations.open("shop", g.place.hq); setTimeout(() => { document.querySelectorAll("#station .tab")[${tab}].click(); let n = 12; const turn = setInterval(() => { if (!n-- || document.querySelector("#station .ware h3").textContent.startsWith("${name}")) clearInterval(turn); else document.querySelectorAll("#station .arrow")[1].click(); }, 120); }, 500)`;
// A clear stretch of floor at x, z (four metres each way), and a doorway to stop up.
const clear = 'const [x, z] = j.cells.map((c) => j.grid.at(c)).find(([a, b]) => !j.grid.inSafe(a, b) && [-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.3].every((d) => [-1, -0.5, 0, 0.5, 1].every((q) => !j.grid.g[j.grid.cell(a + q, b + d)] && j.grid.open(a, b, a + q, b + d))));';
const plug = (stage, side) => `j.clear(); j.view.crew.me.bag = ["foam", null, null, null, null]; const d = g.level.doors.find((d) => !d.crawl && !d.secret && d.axis === "z" && j.grid.open(d.pos[0], d.pos[2], d.pos[0], d.pos[2] + 4)); j.arsenal.foam.fill([d, 0, d.pos[1]]); j.view.foam[0].stage = ${stage}; j.arsenal.foam.of.get(j.view.foam[0].id).hp = ${stage / 4 - 0.05}; aim([d.pos[0] + ${side}, 0, d.pos[2] + 1.9], [d.pos[0], 1.1, d.pos[2]]);`;
const near = 'const l = g.level.lift, cx = (l.x0 + l.x1) / 2, z = l.z0;';
// name, address, what to do in the page (g = the game, j = the job), seconds to wait, key to press after, seconds
// after that (a list makes several pictures), key to hold from 1 s after to the second picture.
const SHOTS = [
  // Playing dead, a can about to burst, and a glimpse at the far end.
  ['fake', site('&relic=none'), 'const [x, z] = j.cells.map((c) => j.grid.at(c)).filter(([a, b]) => !j.grid.inSafe(a, b)).find(([a, b]) => [-0.7, 0, 0.7].every((q) => j.grid.open(a + q, b, a + q, b + 3) && !g.level.boxes.some((o) => o.pos[1] - o.size[1] / 2 < 1.6 && o.pos[1] + o.size[1] / 2 > 0.06 && Math.abs(o.pos[0] - a - q) < o.size[0] / 2 + 0.3 && Math.abs(o.pos[2] - b - 1.4) < o.size[2] / 2 + 1.4))); const m = beast(x, z, "fake"); m.lies = 1e9; m.unseen = -1e9; aim([x, 0, z + 2.6], [x, 0.4, z])', 1.2],
  ['can', site('&relic=none'), 'j.clear(1); const m = j.monsters[0]; const [x, z] = j.cells.map((c) => j.grid.at(c)).filter(([a, b]) => !j.grid.inSafe(a, b)).find(([a, b]) => [-0.7, 0, 0.7].every((q) => j.grid.open(a + q, b, a + q, b + 3) && !g.level.boxes.some((o) => o.pos[1] - o.size[1] / 2 < 1.6 && o.pos[1] + o.size[1] / 2 > 0.06 && Math.abs(o.pos[0] - a - q) < o.size[0] / 2 + 0.3 && Math.abs(o.pos[2] - b - 1.4) < o.size[2] / 2 + 1.4))); Object.assign(m, { x, z }); j.addTrap({ x, z, by: 0, state: "catch", who: m.id }); j.trapped(m); j.cans.get(j.view.items.at(-1).id).left = 9.4; aim([x, 0, z + 1.5], [x, 0.3, z])', 1],
  ['ghost', site('&relic=none'), 'j.mood.calm = 99; const L = [...j.cells].filter((_, i) => i % 9 === 0); for (let i = 0; i < 400 && !j.ghosts.length; i++) { const [x, z] = j.grid.at(L[(i * 7) % L.length]); g.teleport(x, 0.02, z); const p = j.sim.players.get(g.session.me); p.yaw = (i % 8) * 0.785; if (j.mood.ghosts.show(p)) { const o = j.ghosts[0]; j.mood.ghosts.move = (m) => { m.speed = 0; }; Object.assign(o, { x: o.by[0], z: o.by[2], mode: "stand" }); aim(null, [o.x, 1.3, o.z]); } }', 0.8],
  ['hq', '', '', 1], ['hq-van', '', 'g.teleport(3.9, 0, 0.6); g.look(Math.PI, 0)', 1], ['hq-lockers', '', 'aim([9.6, 0, 1.2], [13, 1.2, -0.4])', 1], ['hq-counter', '', 'aim([-1.6, 0, 1.6], [-6, 1.2, -0.2])', 1],
  ['hq-lounge', '', 'aim([-1.4, 0, 2.6], [-5.6, 0.9, 5.4])', 1],
  // The two at headquarters, talking, and sitting down.
  ['staff-far', '', 'aim([1.6, 0, 0.6], [6.4, 1.1, -2.6])', 1], ['staff-hatch', '', 'aim([5.3, 0, -3.1], [6, 1.1, -5])', 1.5], ['staff-norm', '', 'aim([4.6, 0, 1.4], [6.95, 1.3, 2.15])', 1.5],
  ['talk-hatch', '', 'j.view.day = 3; j.view.last = { paid: true, goods: 470, bonus: 50, left: 0, bill: 0, quota: 430, site: "house" }; j.view.errands.hatch.met = true; g.stations.open("hatch", g.place.hq)', 1.4, 'KeyE', [0.3, 1.4], 'KeyE'], ['talk-norm', '', 'g.stations.open("norm", g.place.hq)', 2],
  ['sit', '', 'aim([-4.6, 0, 3.9], [-4.6, 0.48, 5.12])', 0.6, 'KeyE', 1.4], ['sit-selfie', '', 'aim([-5.9, 0, 4.2], [-7.16, 0.48, 4.2])', 0.6, 'KeyE', 0.8],
  ['secret-door', locked(flags.site), pass(2.3, 0.9), 1], ['secret-open', locked(flags.site), pass(1.3, -0.5), 0.8, 'KeyE', [0.5, 1.6]], ['secret-in', locked(flags.site), `${pass(-0.45)} g.session.job.errands.open(true);`, 1.6],
  ['station-board', '', 'g.stations.open("board", g.place.hq)', 1], ['station-files', '', 'g.stations.open("board", g.place.hq); setTimeout(() => document.querySelector("#station .cabinet").click(), 700)', 2.4], ['station-shop', '', 'j.money = j.view.money = 900; g.stations.open("shop", g.place.hq)', 1], ['station-locker', '', 'g.stations.open("locker", g.place.hq)', 1],
  ['station-hats', '', 'g.stations.open("locker", g.place.hq); setTimeout(() => { document.querySelectorAll(".tab")[1].click(); setTimeout(() => document.querySelectorAll(".tile")[5].click(), 100); }, 600)', 2],
  ['van', 'level=van&slow', '', 2], ['van-back', 'level=van&slow', 'g.look(Math.PI, 0)', 2],
  ['lift-down', `${site()}&slow`, '', 2], ['lift-open', site(), '', 3], ['lift-board', site(), `${near} aim([cx, 0, z + 1.9], [cx, 1.9, z])`, 2], ['lift-outside', site(), `${near} aim([cx, 0, z - 2.6], [cx, 1.3, z + 1])`, 2],
  ['carry', site(), 'const i = j.view.items.find((i) => i.value && !i.by); const r = room(); Object.assign(i, { x: r.x + r.w / 2, y: 0.1, z: r.z + r.d / 2 }); aim([i.x, 0, i.z + 1.2], [i.x, 0.2, i.z])', 0.4, 'KeyE'],
  ['throw', site(), 'const i = j.view.items.find((i) => i.value && !i.by); const r = room(); Object.assign(i, { x: r.x + r.w / 2, y: 0.1, z: r.z + r.d / 2 }); aim([i.x, 0, i.z + 1.2], [i.x, 0.2, i.z]); setTimeout(() => g.look(0, 0.7), 900)', 0.4, 'KeyE', [1.6, 2.2, 2.5], 'KeyQ'],
  ['door', site(), 'const l = g.level.doors.find((d) => d.leaves?.length), r = g.level.rooms[l.a]; aim([l.pos[0] + Math.sign(r.x + r.w / 2 - l.pos[0]) * (l.thin === 0 || l.axis === "x" ? 1.9 : 0.4), 0, l.pos[2] + Math.sign(r.z + r.d / 2 - l.pos[2]) * 1.4], [l.pos[0], 1.1, l.pos[2]])', 1],
  ['wall', site(), 'const r = room(); aim([r.x + 0.75, 0, r.z + r.d / 2], [r.x, 1.4, r.z + r.d / 2])', 1],
  ['cart', site(), `${near} j.view.items.filter((i) => i.value).slice(0, 7).forEach((i, k) => { i.slot = k; }); j.touch(); const c = j.view.cart; aim([c.x + Math.sin(c.yaw) * 1.5, 0, c.z + Math.cos(c.yaw) * 1.5], [c.x, 0.6, c.z])`, 0.5],
  ['cart-push', site(), 'const c = j.view.cart; aim([c.x + Math.sin(c.yaw) * 1.5, 0, c.z + Math.cos(c.yaw) * 1.5], [c.x, 0.8, c.z])', 0.4, 'KeyE'],
  ['monster', site(), 'const r = room(); const m = beast(r.x + r.w / 2, r.z + 1.2, "hunt"); aim([r.x + r.w / 2, 0, r.z + Math.min(r.d - 0.6, 5)], [m.x, 1.3, m.z])', 0.25],
  // Only in the theatre (--site=theatre): she comes out of a television.
  ['emerge', site(), 'const k = g.level.screens.filter((s) => s.set).findIndex((s) => !g.level.boxes.some((b) => b.kind !== "ledge" && b.pos[1] > 0.3 && Math.hypot(b.pos[0] - s.front[0] - s.face[0] * 1.2, b.pos[2] - s.front[2] - s.face[1] * 1.2) < 0.9)), s = g.level.screens.filter((o) => o.set)[Math.max(0, k)]; const m = beast(s.pos[0], s.pos[2], "tune", { set: Math.max(0, k), y: -30, target: g.session.me, yaw: Math.atan2(-s.face[0], -s.face[1]) }); m.rest = 0; aim([s.front[0] + s.face[0] * 2.2, 0, s.front[2] + s.face[1] * 2.2], [s.pos[0], 0.8, s.pos[2]])', 0.8, 'ShiftLeft', [0, 2.2, 3, 3.8, 4.6]],
  // Artifacts: lying there, being picked up, the drill's map and the trip, the mask, a nailed monster, two weapons' damage.
  ['relic', site('&relic=staff'), 'const i = j.view.items.find((i) => i.kind === "staff"); const r = room(); Object.assign(i, { x: r.x + r.w / 2, y: 0.02, z: r.z + r.d / 2 }); aim([i.x, 0, i.z + 1.7], [i.x, 0.6, i.z])', 1.2, 'KeyE', [0.05, 0.9]],
  ['relic-shelf', site('&relic=mask'), 'const i = j.view.items.find((i) => i.kind === "mask"); const r = room(); Object.assign(i, { x: r.x + r.w / 2, y: 0.02, z: r.z + r.d / 2 }); aim([i.x + 0.4, 0, i.z + 1.5], [i.x, 0.5, i.z])', 1.2],
  ['ancient', `${site('&relic=nail')}&slow`, '', 7.2],
  ['drill', site('&relic=none'), 'j.clear(); const r = room(); j.view.crew.me.bag = ["borer", "pistol", null, null, null]; aim([r.x + r.w / 2, 0, r.z + r.d / 2], [r.x, 1, r.z]); setTimeout(() => { g.input.firing = true; }, 500); setTimeout(() => { g.input.cursor.x = -120; g.input.cursor.y = -160; }, 800); setTimeout(() => { g.input.clicked = true; }, 1600)', 1.3, 'KeyF', [0.05, 0.62, 1.3, 2.05, 2.5, 3.1]],
  ['shop-gun', '', 'j.view.money = 2600; g.stations.open("shop", g.place.hq); setTimeout(() => { for (let i = 0; i < 5; i++) document.querySelectorAll(".arrow")[1].click(); }, 500)', 1.6],
  ['station-guns', '', 'j.view.guns = ["pistol", "smg", "shotgun", "deagle", "rifle", "minigun"]; j.view.crew.me.load = ["pistol", "shotgun", "deagle"]; j.touch(); g.stations.open("locker", g.place.hq); setTimeout(() => document.querySelectorAll(".tab")[2].click(), 600)', 1.6],
  ['trap', site(), 'const r = room(); const m = beast(r.x + r.w / 2, r.z + 1.2, "dazed"); aim([r.x + r.w / 2, 0, r.z + 3.3], [m.x, 0.7, m.z])', 0.6],
  ['trapped', site(), 'const r = room(); const m = beast(r.x + r.w / 2, r.z + 1.2, "dazed"); aim([r.x + r.w / 2, 0, r.z + 3], [m.x, 0.7, m.z])', 0.3, 'KeyE', [0.2, 0.6, 1.1, 1.45, 1.75, 2.6]],
  ['locker', site(), 'const k = g.level.lockers[0]; const p = [k.pos[0] + k.face[0] * 1.1, 0, k.pos[2] + k.face[1] * 1.1]; aim(p, [k.pos[0], 1.3, k.pos[2]])', 0.3, 'KeyE', 1.6],
  ['reach', site(), 'const k = g.level.lockers[0]; const p = [k.pos[0] + k.face[0] * 1.1, 0, k.pos[2] + k.face[1] * 1.1]; aim(p, [k.pos[0], 1.3, k.pos[2]]); setTimeout(() => { const m = beast(k.pos[0] + k.face[0] * 0.95, k.pos[2] + k.face[1] * 0.95, "reach", { locker: 0, took: false, target: g.session.me }); }, 1300)', 0.3, 'KeyE', 2.35],
['hit', site(), 'const r = room(); aim([r.x + r.w / 2, 0, r.z + r.d / 2], [r.x, 1, r.z]); beast(r.x + r.w / 2 + 0.9, r.z + r.d / 2 + 0.5, "hunt", { target: g.session.me, sees: true, lost: 0 })', 0.14],
  ['ko', site(), 'const r = room(); aim([r.x + r.w / 2, 0, r.z + r.d / 2], [r.x, 1, r.z]); g.session.job.hit(g.session.me, 500, beast(r.x + r.w / 2 + 0.9, r.z + r.d / 2 + 0.5, "gloat"))', 0.35],
  ['lurk', site(), 'const k = g.level.lockers[0]; const p = [k.pos[0] + k.face[0] * 1.1, 0, k.pos[2] + k.face[1] * 1.1]; aim(p, [k.pos[0], 1.3, k.pos[2]]); setTimeout(() => { beast(k.pos[0] + k.face[0] * 1.1, k.pos[2] + k.face[1] * 1.1, "lurk", { locker: 0, wait: 9 }); }, 1300)', 0.3, 'KeyE', 2.4],
  // Taser, foam and landmines: in the shop, in your hand and at work.
  ['arsenal-shop-taser', '', ware(0, 'Taser'), 3], ['arsenal-shop-foam', '', ware(0, 'Foam'), 3], ['arsenal-shop-mine', '', ware(1, 'Landmine'), 3],
  ['arsenal-foam-door', at('hospital', 7), plug(4, 0.5), 2.5], ['arsenal-foam-torn', at('hospital', 7), plug(2, -0.4), 2.5],
  ['arsenal-foam-stuck', at('hospital', 7), `${clear} const m = beast(x, z - 0.6, "gloat"); m.time = -99; m.foamed = 99; aim([x + 0.3, 0, z + 1.9], [x, 0.8, z - 0.6]);`, 1],
  ['arsenal-mine', at('hospital', 7), `${clear} j.clear(); j.view.mines = 2; j.view.laid = [{ id: 1, x, y: 0, z, yaw: 0.4, by: "me" }]; j.touch(); aim([x + 0.2, 0, z + 1.5], [x, 0.1, z - 0.3]);`, 1.2],
  ['place-pile', at('snow'), `${by('pile', 1.6, 0.3, 0.2)} g.session.sim.players.get(g.session.me).snow = 1;`, 1, 'KeyE', 0.6],
  // What each place has of its own.
  ['place-wheel', at('fair'), by('wheel', 5, 2, 3), 1], ['place-ride', at('fair'), `${by('wheel', 2.2, 0, 1)} const me = g.session.sim.players.get(g.session.me); me.ride = { kind: "wheel", a: -0.6, side: 0.3 }; g.look(0.6, -0.5)`, 3.2], ['place-gallery', at('fair'), `${by('wheel', 5.2, 3, 4.4)} g.teleport(o.pos[0] + f[0] * 5.4 + f[1] * 3, 3.9, o.pos[2] + f[1] * 5.4 - f[0] * 3); g.look(0, -0.4)`, 1],
  ['place-charon', at('underworld'), by('dock', 1.6, 0.5, 1.9), 1], ['place-boat', at('underworld'), by('dock', 0.9, 0, 0.8), 0.6, 'KeyE', [0.8, 3.6, 4.6]], ['place-lava', at('underworld'), 'j.clear(); const p = g.level.pits.find((o) => o.kind === "lava"), z = (p.z0 + p.z1) / 2; aim([p.x1 + 0.9, 0, z], [p.x0, 0, z])', 1],
  ['place-drip', at('hospital'), `${by('drip', 1.4, 0.3, 1.4)} g.session.sim.players.get(g.session.me).health = 40; j.view.crew[g.session.me].wound = 50`, 0.6, 'KeyE', 1.5], ['place-bugs', at('museum'), by('bugs', 1.3, 0, 0.9), 0.8, 'KeyE', [0.1, 1.5]], ['place-glass', at('museum'), by('bugs', 1.5, 0.4, 0.95), 0.8], ['place-desk', at('arcade'), by('cams', 1.7, 0, 1.3), 1], ['place-cams', at('arcade'), `${by('cams', 1.2, 0, 1.3)} const mm = 1;`, 0.6, 'KeyE', 1.4],
  ['place-vent', at('ship'), by('vent', 1.5, 0.3, 0.5), 1, 'KeyE', [0, 0.9]], ['place-hill', at('snow'), 'j.clear(); const h = g.level.hills[0], dx = Math.sign(h.foot[0] - h.top[0]), dz = Math.sign(h.foot[1] - h.top[1]); aim([h.foot[0] + dx * 1.2, 0, h.foot[1] + dz * 1.2], [h.top[0], h.rise, h.top[1]])', 1], ['place-sled', at('snow'), 'j.clear(); const h = g.level.hills[0]; j.places.use(g.session.me, g.session.sim.players.get(g.session.me), "sled", g.level.gear.find((o) => o.kind === "sled").id); aim([h.top[0], h.rise + 0.1, h.top[1]], [h.foot[0], 0.8, h.foot[1]]); g.input.down.add("KeyW"); g.input.down.add("ShiftLeft"); setTimeout(() => g.input.down.add("KeyC"), 350)', 0.9],
  ['place-snowball', at('snow'), 'g.session.sim.players.get(g.session.me).snow = 3; const r = room(), m = beast(r.x + r.w / 2, r.z + 1.5, "roam"); m.rest = 9; aim([r.x + r.w / 2, 0, r.z + 6], [m.x, 1.4, m.z]); setTimeout(() => g.input.down.add("KeyQ"), 100); setTimeout(() => g.input.down.delete("KeyQ"), 600)', 0.85],
  ['place-board', at('house'), `${by('board', 1.3, 0, 1)}`, 0.6, 'KeyE', 1], ['place-breaker', at('tunnel'), by('breaker', 1.2, 0, 1.3), 0.8, 'KeyE', [0, 1.6]], ['place-bell', at('graveyard'), by('bell', 1.3, 0, 2), 0.6, 'KeyE', 1], ['place-transmitter', at('theatre'), by('desk', 1.3, 0, 1.1), 0.8, 'KeyE', [0, 1]], ['place-balls', at('arcade'), by('balls', 0, 2.8, 0.4), 1], ['place-scaffold', at('construction'), 'j.clear(); const r = g.level.rooms.find((o) => o.type === "key"); aim([r.x + 1, 0, r.z + 1], [r.x + r.w / 2, 2.4, r.z + r.d / 2])', 1],
  ['place-hatch', site(), 'j.clear(); const d = g.level.doors.find((o) => o.crawl), x = d.axis === "x" ? 2 : 0; aim([d.pos[0] + x, 0, d.pos[2] + (x ? 0 : 2)], [d.pos[0], 0.6, d.pos[2]])', 1], ...['house', 'hospital', 'construction', 'tunnel', 'arcade', 'theatre', 'museum', 'graveyard', 'fair', 'snow', 'ship', 'underworld'].map((name) => [`key-${name}`, at(name), 'j.clear(); const r = g.level.rooms.find((o) => o.type === "key"); aim([r.x + 1, 0, r.z + 1], [r.x + r.w / 2, 1.6, r.z + r.d / 2])', 1]),
  ['place-core', at('ship'), 'j.clear(); const r = g.level.rooms.find((o) => o.type === "key"); g.teleport(r.x + r.w / 2 - 3.7, 2.5, r.z + r.d / 2); g.look(-1.57, 0)', 1],
  ['place-eyes', at('ship'), `${by('vent', 1.5, 0.3, 0.5)} setTimeout(() => { const d = g.session.sim.players.get(g.session.me).dig; if (d) d.warn = true; }, 700)`, 0.4, 'KeyE', 0.9],
  ...['fair', 'construction'].map((name) => [`up-${name}`, at(name), 'j.clear(); const d = g.level.doors.find((o) => o.up), x = d.axis === "x"; g.teleport(d.pos[0] + (x ? 1.1 : 0), d.up + 0.1, d.pos[2] + (x ? 0 : 1.1)); g.look(x ? 1.9 : 0.6, -0.15);', 1]),
  ['payslip', 'level=van&slow', 'j.view.ride.home = true; j.view.last = { paid: true, goods: 470, bonus: 50, left: 1, bill: 50, quota: 430, site: "house" }; j.touch()', 1.5],
];

const cacheDir = mkdtempSync(join(tmpdir(), 'paremoval-tour-'));
let server, browser; const bad = [];
try {
  server = await createServer({ configFile: join(root, 'vite.config.js'), root: join(root, 'client'), cacheDir, logLevel: 'error', server: { port: Number(process.env.PORT) || 8797, hmr: false, watch: null } });
  await server.listen();
  browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  mkdirSync(join(root, 'review'), { recursive: true });
  for (const [name, query, code, wait, key, after = 0.7, hold] of SHOTS) {
    if (words.length && !words.some((w) => name.includes(w))) continue;
    const page = await browser.newPage({ viewport: { width, height } });
    page.on('pageerror', (e) => bad.push(`${name}: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') bad.push(`${name}: ${m.text()}`); });
    await page.goto(`${server.resolvedUrls.local[0]}?test&mute&graphics=${flags.graphics}&${query}`);
    await page.waitForFunction(() => window.__game && !window.__game.busy, null, { timeout: 60000 }).catch(() => bad.push(`${name}: did not start`));
    await page.waitForTimeout(query.includes('slow') ? 300 : 1200);
    await page.evaluate(HELP);
    await page.evaluate((c) => new Function('g', 'j', c)(window.__game, window.__game.session.job), code).catch((e) => bad.push(`${name}: ${e.message.split('\n')[0]}`));
    await page.waitForTimeout(wait * 1000);
    if (key) await page.keyboard.press(key);
    const began = Date.now(), times = [after].flat(), until = (s) => page.waitForTimeout(Math.max(0, began + s * 1000 - Date.now()));
    if (hold) { await until(1); await page.keyboard.down(hold); }
    for (const [n, when] of times.entries()) {
      if (key) await until(when);
      if (hold && n === 1) await page.keyboard.up(hold);
      const file = `review/tour-${name}${times.length > 1 ? `-${n + 1}` : ''}.png`;
      await page.screenshot({ path: join(root, file) });
      console.log(`saved ${file}`);
    }
    await page.close();
  }
} catch (e) { bad.push(e.message); } finally { await browser?.close(); await server?.close(); rmSync(cacheDir, { recursive: true, force: true }); }
if (bad.length) console.error(`\nproblems:\n${[...new Set(bad)].join('\n')}`);
process.exit(bad.length ? 1 : 0);
