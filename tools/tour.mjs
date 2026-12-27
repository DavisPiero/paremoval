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
  window.beast = (x, z, state, extra = {}) => { g.session.job.mood.calm = 0; g.session.job.monsters.length = 1; const m = g.session.job.monsters[0]; Object.assign(m, { x, z, ...extra }); m.be(state); window.frozen = m; return m; };
};
const site = (extra = '') => `seed=${flags.seed}&site=${flags.site}${extra}`;
const near = 'const l = g.level.lift, cx = (l.x0 + l.x1) / 2, z = l.z0;';
// name, address, what to do in the page (g = the game, j = the job), seconds to wait, key to press after, seconds
// after that (a list makes several pictures), key to hold from 1 s after to the second picture.
const SHOTS = [
  ['hq', '', '', 1], ['hq-van', '', 'g.teleport(3.9, 0, 0.6); g.look(Math.PI, 0)', 1], ['hq-lockers', '', 'aim([9.6, 0, 1.2], [13, 1.2, -0.4])', 1], ['hq-counter', '', 'aim([-1.6, 0, 1.6], [-6, 1.2, -0.2])', 1],
  ['hq-lounge', '', 'aim([-1.4, 0, 2.6], [-5.6, 0.9, 5.4])', 1],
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
  ['drill', site('&relic=none'), 'j.monsters.length = 0; const r = room(); j.view.crew.me.bag = ["borer", "pistol", null, null, null]; aim([r.x + r.w / 2, 0, r.z + r.d / 2], [r.x, 1, r.z]); setTimeout(() => { g.input.firing = true; }, 500); setTimeout(() => { g.input.cursor.x = -120; g.input.cursor.y = -160; }, 800); setTimeout(() => { g.input.clicked = true; }, 1600)', 1.3, 'KeyF', [0.05, 0.62, 1.3, 2.05, 2.5, 3.1]],
  ['shop-gun', '', 'j.view.money = 2600; g.stations.open("shop", g.place.hq); setTimeout(() => { for (let i = 0; i < 5; i++) document.querySelectorAll(".arrow")[1].click(); }, 500)', 1.6],
  ['station-guns', '', 'j.view.guns = ["pistol", "smg", "shotgun", "deagle", "rifle", "minigun"]; j.view.crew.me.load = ["pistol", "shotgun", "deagle"]; j.touch(); g.stations.open("locker", g.place.hq); setTimeout(() => document.querySelectorAll(".tab")[2].click(), 600)', 1.6],
  ['trap', site(), 'const r = room(); const m = beast(r.x + r.w / 2, r.z + 1.2, "dazed"); aim([r.x + r.w / 2, 0, r.z + 3.3], [m.x, 0.7, m.z])', 0.6],
  ['trapped', site(), 'const r = room(); const m = beast(r.x + r.w / 2, r.z + 1.2, "dazed"); aim([r.x + r.w / 2, 0, r.z + 3], [m.x, 0.7, m.z])', 0.3, 'KeyE', [0.2, 0.6, 1.1, 1.45, 1.75, 2.6]],
  ['locker', site(), 'const k = g.level.lockers[0]; const p = [k.pos[0] + k.face[0] * 1.1, 0, k.pos[2] + k.face[1] * 1.1]; aim(p, [k.pos[0], 1.3, k.pos[2]])', 0.3, 'KeyE', 1.6],
  ['reach', site(), 'const k = g.level.lockers[0]; const p = [k.pos[0] + k.face[0] * 1.1, 0, k.pos[2] + k.face[1] * 1.1]; aim(p, [k.pos[0], 1.3, k.pos[2]]); setTimeout(() => { const m = beast(k.pos[0] + k.face[0] * 0.95, k.pos[2] + k.face[1] * 0.95, "reach", { locker: 0, took: false, target: g.session.me }); }, 1300)', 0.3, 'KeyE', 2.35],
['hit', site(), 'const r = room(); aim([r.x + r.w / 2, 0, r.z + r.d / 2], [r.x, 1, r.z]); beast(r.x + r.w / 2 + 0.9, r.z + r.d / 2 + 0.5, "hunt", { target: g.session.me, sees: true, lost: 0 })', 0.14],
  ['ko', site(), 'const r = room(); aim([r.x + r.w / 2, 0, r.z + r.d / 2], [r.x, 1, r.z]); g.session.job.hit(g.session.me, 500, beast(r.x + r.w / 2 + 0.9, r.z + r.d / 2 + 0.5, "gloat"))', 0.35],
  ['lurk', site(), 'const k = g.level.lockers[0]; const p = [k.pos[0] + k.face[0] * 1.1, 0, k.pos[2] + k.face[1] * 1.1]; aim(p, [k.pos[0], 1.3, k.pos[2]]); setTimeout(() => { beast(k.pos[0] + k.face[0] * 1.1, k.pos[2] + k.face[1] * 1.1, "lurk", { locker: 0, wait: 9 }); }, 1300)', 0.3, 'KeyE', 2.4],
  ['payslip', 'level=van&slow', 'j.view.ride.home = true; j.view.last = { paid: true, goods: 470, bonus: 50, left: 1, bill: 50, quota: 430, site: "house" }; j.touch()', 1.5],
];

const cacheDir = mkdtempSync(join(tmpdir(), 'paremoval-tour-'));
let server, browser; const bad = [];
try {
  server = await createServer({ configFile: join(root, 'vite.config.js'), root: join(root, 'client'), cacheDir, logLevel: 'error', server: { port: 8797, hmr: false, watch: null } });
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
