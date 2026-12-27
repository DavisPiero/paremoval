// Every monster in the running game, in the place it lives and in the game's own light: watching you, seeing you,
// coming, going through a doorway, held, in a trap, stunned, and in your face. Headless and muted.
//   node tools/monster-game.mjs [clown yeti ...] [--graphics=high]   -> review/game-<kind>.jpg
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { SITES } from '../shared/levels/sites.js';
import { MONSTER_IDS } from '../shared/constants/goods.js';

const args = process.argv.slice(2), graphics = args.find((a) => a.startsWith('--graphics='))?.slice(11) || 'high', named = args.filter((a) => !a.startsWith('--')), kinds = named.length ? named : MONSTER_IDS;
// name, what to do in the page (g game, j job, m it, h helpers), then steps to run before each picture
const SCENES = [
  ['watching', 'h.room(3.4); h.hold("stalk")', [50]],
  ['sees you', 'h.room(3.4); m.be("notice")', [18, 26]],
  ['comes', 'h.room(5.2); m.be("hunt"); m.target = h.id; m.sees = true', [14, 10, 10]],
  ['doorway', 'h.door()', [16, 9, 9, 9]],
  ['stuck in a trap', 'h.room(2.6); h.hold("snared")', [45]],
  ['stunned', 'h.room(2.6); h.hold("dazed")', [60]],
  ['in your face', 'h.room(0.95); h.hold("scare"); j.mood.toy.tell(h.id, "boo", m.x, 1.6, m.z, m.id)', [6, 12, 16]],
];
const HELP = () => {
  const g = window.__game, j = g.session.job, id = [...j.sim.players.keys()][0], h = { id };
  h.look = (x, y, z) => { const s = j.sim.players.get(id).pos, i = g.state(); g.look(Math.atan2(-(x - s.x), -(z - s.z)) - i.yaw, Math.atan2(y - s.y - 1.6, Math.hypot(x - s.x, z - s.z)) - i.pitch); };
  h.reset = () => { j.monsters.length = 1; const m = j.monsters[0]; h.keep = null; Object.assign(m, { frozen: false, zapped: 0, speed: 0, y: 0, sees: false, target: null, goal: null }); j.mood.calm = 0; const v = j.view.crew[id]; if (v) { v.health = 100; v.state = 'ok'; } j.sim.players.get(id).health = 100; return m; };
  h.free = (x, z) => !j.grid.g[j.grid.cell(x, z)];
  h.room = (far) => { // the longest clear line in the building
    const m = h.reset(); let best = null;
    for (const c of j.cells) { const [x, z] = j.grid.at(c); if (j.grid.inSafe(x, z)) continue; for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { let n = 0; while (n < 24 && [-0.7, 0, 0.7].every((q) => h.free(x + dx * n * 0.3 + dz * q, z + dz * n * 0.3 + dx * q))) n++; if (!best || n > best.n) best = { n, x, z, dx, dz }; } }
    const b = best, a = 0.5; g.teleport(b.x + b.dx * a, 0.02, b.z + b.dz * a); Object.assign(m, { x: b.x + b.dx * (a + far), z: b.z + b.dz * (a + far), yaw: Math.atan2(b.dx, b.dz) }); m.time = -99; h.look(m.x, far < 1.5 ? 1.55 : Math.min(1.35, m.is.tall * 0.55), m.z); h.m = m;
  };
  h.hold = (state) => { h.m.be(state); const { x, z, yaw } = h.m; h.keep = { state, x, z, yaw, speed: 0, goal: [x, z], seen: 0 }; };
  h.door = () => {
    const m = h.reset(), ok = g.level.doors.filter((d) => !d.up && !d.crawl && !d.lift && Math.abs(d.pos[1]) < 1.6), lots = ok.map((d) => { const x = d.axis === 'x' ? 1 : 0, z = 1 - x; let k = 0; for (let n = 1; n < 12; n++) for (const s of [-1, 1]) if (h.free(d.pos[0] + x * n * s * 0.3, d.pos[2] + z * n * s * 0.3)) k++; return { d, x, z, k }; }).sort((a, b) => b.k - a.k)[0];
    if (!lots) return; const { d, x, z } = lots; g.teleport(d.pos[0] - x * 3.2, 0.02, d.pos[2] - z * 3.2); Object.assign(m, { x: d.pos[0] + x * 1.8, z: d.pos[2] + z * 1.8, yaw: Math.atan2(x, z) }); h.look(d.pos[0], 1.2, d.pos[2]); m.be('hunt'); m.target = id; m.sees = true; m.think = 0;
    for (const o of j.sim.doors?.list || []) if (Math.hypot(o.x - d.pos[0], o.z - d.pos[2]) < 1.5) o.angle = o.open || 1.5;
  };
  window.help = h; window.act = (code) => new Function('g', 'j', 'h', `let m = j.monsters[0]; ${code}`)(g, j, h);
};
const cacheDir = mkdtempSync(join(tmpdir(), 'paremoval-mg-')), server = await createServer({ configFile: 'vite.config.js', root: 'client', cacheDir, logLevel: 'error', server: { port: 8740 + Math.floor(Math.random() * 40), hmr: false, watch: null } }); await server.listen(); mkdirSync('review', { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
let bad = 0;
try {
  for (const kind of kinds) {
    const site = Object.keys(SITES).find((s) => SITES[s].monsters?.includes(kind)); if (!site) { console.log(`${kind}: lives nowhere`); bad++; continue; }
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    page.on('pageerror', (e) => { bad++; console.log(kind, 'ERROR', e.message); }); page.on('console', (m) => { if (m.type() === 'error') { bad++; console.log(kind, m.text().slice(0, 400)); } });
    await page.addInitScript(() => { const real = window.requestAnimationFrame.bind(window), queue = []; let stopped = false, clock = 0; window.requestAnimationFrame = (f) => (stopped ? queue.push(f) : real((t) => { clock = t; if (stopped) queue.push(f); else f(t); })); window.stopClock = () => { stopped = true; }; window.tick = (n) => { for (; n > 0; n--) { clock += 1000 / 60; const h = window.help; if (h?.keep) Object.assign(h.m, h.keep); for (const f of queue.splice(0)) f(clock); } }; });
    let there = false; for (let seed = 7; seed < 27 && !there; seed++) { await page.goto(`${server.resolvedUrls.local[0]}?test&mute&relic=none&graphics=${graphics}&seed=${seed}&site=${site}`); await page.waitForFunction(() => window.__game && !window.__game.busy, null, { timeout: 60000 }); there = await page.evaluate((k) => window.__game.session.job.monsters[0]?.kind === k, kind); }
    if (!there) { console.log(`${kind}: not found in ${site}`); bad++; await page.close(); continue; }
    await page.waitForTimeout(2500); await page.evaluate(() => window.stopClock()); await page.waitForTimeout(100); await page.evaluate(HELP);
    const frames = [];
    for (const [name, code, steps] of SCENES) { await page.evaluate((c) => window.act(c), code); for (const [i, n] of steps.entries()) { await page.evaluate((k) => window.tick(k), n); const state = await page.evaluate(() => window.__game.session.job.monsters[0]?.state); frames.push([`${name}${i ? ` ${i + 1}` : ''} (${state})`, (await page.screenshot({ type: 'jpeg', quality: 90 })).toString('base64')]); } }
    const sheet = await browser.newPage({ viewport: { width: 1920, height: Math.ceil(frames.length / 4) * 270 } });
    await sheet.setContent(`<body style="margin:0;background:#000;display:grid;grid-template-columns:repeat(4,480px);font:14px sans-serif;color:#fff">${frames.map(([n, f]) => `<div style="position:relative;height:270px"><img width=480 height=270 src="data:image/jpeg;base64,${f}"><b style="position:absolute;left:6px;top:4px">${n}</b></div>`).join('')}`);
    await sheet.screenshot({ path: `review/game-${kind}.jpg`, type: 'jpeg', quality: 88 }); await sheet.close(); await page.close(); console.log(`saved review/game-${kind}.jpg`);
  }
} finally { await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); }
process.exit(bad ? 1 : 0);
