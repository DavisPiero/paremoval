// A film strip of something quick, seen through your own eyes: the game's clock is stopped and
// moved on by hand, so every frame is exact. Headless and muted.
//   node tools/film.mjs mantle|vault|hop|taser|foam|mine|cart|rip|trap|sprung|boo|booyeti|booship|boolord|booman|lamps   -> review/film-<name>.jpg
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const ROOMY = 'const [x, z] = j.cells.map((c) => j.grid.at(c)).find(([a, b]) => !j.grid.inSafe(a, b) && [-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.3].every((d) => [-1, -0.5, 0, 0.5, 1].every((q) => !j.grid.g[j.grid.cell(a + q, b + d)] && j.grid.open(a, b, a + q, b + d)))); j.mood.calm = 0; j.monsters.length = 1; const m = j.monsters[0];';
const ROOM = 'const r = [...g.level.rooms].filter((r) => r.type !== "entrance" && r.type !== "lift").sort((a, b) => b.w * b.d - a.w * a.d)[0], x = r.x + r.w / 2, z = r.z + r.d / 2; j.mood.calm = 0; j.monsters.length = 1; const m = j.monsters[0];';
// address, set up in the page, keys held, [frames before the first picture, frames between, pictures], a key to press n frames in
const FILMS = {
  mantle: ['level=yard', 'g.teleport(3, 0, 9.6); g.look(Math.PI - g.state().yaw, 0.12 - g.state().pitch)', ['KeyW'], [16, 2, 15], [14, 'Space']],
  vault: ['level=yard', 'g.teleport(4, 0, 7.4); g.look(0 - g.state().yaw, -0.1 - g.state().pitch)', ['KeyW', 'ShiftLeft'], [20, 2, 15], [20, 'Space']],
  // Slide, jump, off one wall and off the other, slide: the corridor in the yard.
  hop: ['level=yard', `g.teleport(8.5, 0, 9.6); g.look(-g.state().yaw, -0.06 - g.state().pitch); const step = g.session.step.bind(g.session); let hops = 0, wait = 0; g.session.step = (cmd) => { const p = j.sim.players.get('me'); wait--; if (p.hops > hops) { hops = p.hops; wait = 14; } g.input.yaw = p.pos.z > 4.6 ? 0 : hops ? 0 : 0.36; cmd.yaw = g.input.yaw; cmd.crouch = p.pos.z < 5; cmd.jump = (p.grounded && p.mode === 'slide' && p.pos.z < 2.7 && !hops) || (!p.grounded && wait < 0 && hops < 2 && Math.abs(p.pos.x - 8.7) > 0.68); step(cmd); }`, ['KeyW', 'ShiftLeft'], [58, 5, 15]],
  taser: ['seed=7&site=hospital', `${ROOMY} j.view.crew.me.bag = ['taser', null, null, null, null]; Object.assign(m, { x, z: z - 2.4 }); m.be('gloat'); m.time = -99; g.teleport(x, 0, z + 1.8); g.look(-g.state().yaw, -0.06 - g.state().pitch)`, [], [44, 3, 12], [44, 'Mouse']],
  foam: ['seed=7&site=hospital', `j.monsters.length = 0; j.view.crew.me.bag = ['foam', null, null, null, null]; const d = g.level.doors.find((d) => !d.crawl && !d.secret && d.axis === 'z' && j.grid.open(d.pos[0], d.pos[2], d.pos[0], d.pos[2] + 4)); g.teleport(d.pos[0] + 0.3, 0, d.pos[2] + 3.4); g.look(-g.state().yaw, -0.06 - g.state().pitch)`, [], [44, 4, 12], [44, 'Mouse']],
  mine: ['seed=7&site=hospital', `${ROOMY} j.view.laid = [{ id: 1, x, y: 0, z: z - 1.4, yaw: 0.4, by: 'me' }]; Object.assign(m, { x: x + 0.5, z: z - 1.7 }); m.be('gloat'); m.time = -99; g.teleport(x, 0, z + 3.1); g.look(-g.state().yaw, -0.12 - g.state().pitch)`, [], [44, 4, 15], [44, 'KeyX']],
  cart: ['seed=7&site=house', 'const c = j.view.cart; g.teleport(c.x + Math.sin(c.yaw) * 1.5, 0, c.z + Math.cos(c.yaw) * 1.5); g.look(c.yaw - g.state().yaw, -0.45 - g.state().pitch)', [], [4, 6, 6], [2, 'KeyE']],
  rip: ['seed=7&site=hospital', `${ROOM} Object.assign(m, { x, z: r.z + 1.2, yaw: Math.PI, think: 0 }); g.teleport(x, 0, r.z + 3.4); g.look(-g.state().yaw, 0.02 - g.state().pitch)`, [], [3, 9, 12]],
  // Stunned by the zapper, one trap thrown: it folds up round the thing.
  trap: ['seed=7&site=hospital', `${ROOM} Object.assign(m, { x, z: z - 1.2 }); m.be('dazed'); g.teleport(x, 0, z + 1.9); g.look(-g.state().yaw, -0.12 - g.state().pitch)`, [], [6, 11, 15], [3, 'KeyE']],
  // Not stunned: it walks into one you set earlier.
  sprung: ['seed=7&site=hospital', `${ROOM} Object.assign(m, { x, z: r.z + 0.8 }); g.teleport(x, 0, z + 0.6); g.look(-g.state().yaw, -0.3 - g.state().pitch); setTimeout(() => {}, 0); window.walkIn = () => { const t = j.view.traps[0]; if (t) { m.x = t.x; m.z = t.z - 0.3; m.be('roam'); } }`, [], [8, 10, 12], [3, 'KeyT']],
  // Turning round, and one of them is right there. Then the lamps in this room, one after another.
  ...Object.fromEntries(Object.entries({ boo: 'fair', booyeti: 'snow', booship: 'ship', boolord: 'underworld', booman: 'hospital' }).map(([k, site]) => [k, [`seed=7&site=${site}`, `${ROOM} const [id] = [...j.sim.players.keys()]; const at = j.cells.map((c) => j.grid.at(c)).find(([a, b]) => !j.grid.inSafe(a, b) && [-3, -2, -1, 0, 1, 2].every((d) => [-0.5, 0, 0.5].every((q) => !j.grid.g[j.grid.cell(a + q, b + d)] && j.grid.open(a, b, a + q, b + d)))); g.teleport(at[0], 0, at[1]); g.look(-g.state().yaw, 0.05 - g.state().pitch); j.mood.toy.next = 1e9; Object.assign(m, { x: at[0], z: at[1] + 1.9, y: 0, target: id, called: true }); m.be('boo'); window.walkIn = () => g.look(Math.PI, 0)`, [], [30, 6, 15]]])),
  // Weapons going off at something 3 m away, and the hammer coming down on the floor.
  ...Object.fromEntries(['pistol', 'shotgun', 'deagle', 'sniper', 'staff', 'bone', 'horn'].map((w) => [w, ['seed=7&site=hospital', `${ROOM} j.view.crew.me.bag = ['${w}', null, null, null, null]; Object.assign(m, { x, z: z - 1.2 }); m.be('gloat'); m.time = -99; g.teleport(x, 0, z + ${w === 'horn' || w === 'bone' ? 0.6 : 2}); g.look(-g.state().yaw, -0.12 - g.state().pitch)`, [], w === 'horn' ? [40, 3, 15] : [44, w === 'bone' ? 2 : 1, 12], [w === 'horn' ? 40 : 44, 'Mouse']]])),
  lamps: ['seed=7&site=hospital', `${ROOM} Object.assign(m, { x: x + 60, z: z + 60 }); m.step = () => {}; const [id] = [...j.sim.players.keys()]; g.teleport(x, 0, z + 1); g.look(-g.state().yaw, -g.state().pitch); j.mood.toy.next = 1e9; j.mood.toy.list.find((s) => s.id === "lamps").do(j.mood.toy, id, j.sim.players.get(id))`, [], [2, 22, 15]],
};
const [name = 'mantle', graphics = 'high'] = process.argv.slice(2), [query, code, keys, [first, gap, count], press] = FILMS[name];
const cacheDir = mkdtempSync(join(tmpdir(), 'paremoval-film-'));
const server = await createServer({ configFile: 'vite.config.js', root: 'client', cacheDir, logLevel: 'error', server: { port: +process.env.PORT || 8796, hmr: false, watch: null } }); await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
  page.on('pageerror', (e) => console.log('ERROR', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 500)); });
  await page.addInitScript(() => {
    const real = window.requestAnimationFrame.bind(window), queue = []; let stopped = false, clock = 0;
    window.requestAnimationFrame = (f) => (stopped ? queue.push(f) : real((t) => { clock = t; if (stopped) queue.push(f); else f(t); }));
    window.stopClock = () => { stopped = true; }; window.tick = (n) => { for (; n > 0; n--) { clock += 1000 / 60; for (const f of queue.splice(0)) f(clock); } };
  });
  await page.goto(`${server.resolvedUrls.local[0]}?test&mute&graphics=${graphics}&${query}`);
  await page.waitForFunction(() => window.__game && !window.__game.busy, null, { timeout: 60000 }); await page.waitForTimeout(2500);
  await page.evaluate(() => window.stopClock()); await page.waitForTimeout(100);
  await page.evaluate((c) => new Function('g', 'j', c)(window.__game, window.__game.session.job), code);
  for (const k of keys) await page.keyboard.down(k);
  const frames = []; let at = 0;
  const go = async (to) => { if (press && at < press[0] && to >= press[0]) { await page.evaluate((n) => window.tick(n), press[0] - at); at = press[0]; if (press[1] === 'Mouse') await page.mouse.down(); else await page.keyboard.down(press[1]); } await page.evaluate((n) => window.tick(n), to - at); at = to; };
  for (let i = 0; i < count; i++) { if (i === 2) await page.evaluate(() => window.walkIn?.()); await go(first + i * gap); frames.push((await page.screenshot({ type: 'jpeg', quality: 92 })).toString('base64')); }
  const sheet = await browser.newPage({ viewport: { width: 1938, height: Math.ceil(count / 3) * 366 } });
  await sheet.setContent(`<body style="margin:0;background:#000;display:grid;grid-template-columns:repeat(3,640px);gap:6px">${frames.map((f) => `<img width=640 height=360 src="data:image/jpeg;base64,${f}">`).join('')}`);
  await sheet.screenshot({ path: `review/film-${name}.jpg`, type: 'jpeg', quality: 90 });
  console.log(`saved review/film-${name}.jpg`);
} finally { await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); }
