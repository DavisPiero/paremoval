// Finds the freezes a player feels: plays the moments that used to stutter, on this computer's real
// graphics chip and with nothing loaded beforehand, and lists every frame that came late and why.
//   node tools/hitch-bench.mjs [site] [graphics] [danger] [--why]      headless, no sound comes out
//   HITCH_ROOT=/path/to/another/copy node tools/hitch-bench.mjs    measures another version
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const why = process.argv.includes('--why'), [site = 'hospital', graphics = 'medium', danger = '2'] = process.argv.slice(2).filter((a) => !a.startsWith('--')), root = process.env.HITCH_ROOT || '.';
const cacheDir = mkdtempSync(join(tmpdir(), 'paremoval-hitch-'));
const server = await createServer({ configFile: `${root}/vite.config.js`, root: `${root}/client`, cacheDir, logLevel: 'error', server: { port: 8795, hmr: false, watch: null } }); await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
let bad = 0;
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } }), cdp = await page.context().newCDPSession(page);
  page.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); });
  await page.addInitScript(() => { window.frames = []; window.phase = 'load'; let last = 0; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => raf((t) => { const a = performance.now(); if (last) window.frames.push([window.phase, last, a - last]); last = a; f(t); }); });
  if (why) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); }
  await page.goto(`${server.resolvedUrls.local[0]}?test&slow&seed=7&site=${site}&graphics=${graphics}&danger=${danger}&fixedres`);
  if (why) await cdp.send('Profiler.start');
  const zero = await page.evaluate(() => performance.now()); await page.mouse.click(800, 450);
  await page.waitForFunction(() => window.__game && !window.__game.busy, null, { timeout: 90000 });
  const phase = (p) => page.evaluate((n) => { window.phase = n; }, p);
  await phase('elevator'); await page.waitForFunction(() => window.__game.view().site.lift.phase === 'open', null, { timeout: 60000 }); await page.waitForTimeout(1200);
  // Through eight doors at a run.
  await page.evaluate(() => { const g = window.__game, j = g.session.job; j.mood.calm = 0; j.mood.left = 1e9; for (const m of j.monsters) { m.be('dazed'); m.pin = 0; m.time = -1e4; } }); await phase('doors');
  const doors = await page.evaluate(() => window.__game.level.doors.map((d, i) => [i, d.leaves?.length]).filter(([i, n]) => n).map(([i]) => i).filter((_, k, a) => k % Math.max(1, Math.floor(a.length / 8)) === 0).slice(0, 8));
  for (const lap of ['doors', 'doors 2']) for (const i of doors) {
    await phase('-'); await page.evaluate((k) => { const g = window.__game, d = g.level.doors[k], x = d.axis === 'x'; g.teleport(d.pos[0] - (x ? 1.9 : 0), 0, d.pos[2] - (x ? 0 : 1.9)); const want = x ? -Math.PI / 2 : Math.PI; g.look(want - g.state().yaw, -g.state().pitch); }, i);
    await page.waitForTimeout(500); await phase('still'); await page.waitForTimeout(300); await phase(lap); await page.keyboard.down('ShiftLeft'); await page.keyboard.down('KeyW'); await page.waitForTimeout(750); await page.keyboard.up('KeyW'); await page.keyboard.up('ShiftLeft'); await page.waitForTimeout(350);
  }
  // Seen, chased and hit, by every monster in the building, one after the other.
  const n = await page.evaluate(() => window.__game.session.job.monsters.length);
  for (let i = 0; i < n; i++) {
    await phase('-'); await page.evaluate((k) => { const g = window.__game, j = g.session.job, r = [...g.level.rooms].filter((o) => o.type !== 'entrance' && o.type !== 'lift').sort((a, b) => b.w * b.d - a.w * a.d)[0], x = r.x + r.w / 2, z = r.z + r.d / 2; g.teleport(x, 0, z); g.session.sim.players.get('me').health = 1e4; j.mood.calm = 0; g.look(-g.state().yaw, -g.state().pitch); }, i);
    await page.waitForTimeout(500); await phase('noticed'); await page.evaluate((k) => { const g = window.__game, j = g.session.job, m = j.monsters[k], p = g.state(), c = j.grid.at(j.grid.near(p.x, p.z - 5)); Object.assign(m, { x: c[0], z: c[1], y: 0 }); m.be('notice'); m.target = 'me'; m.sees = true; m.sawAt = j.sim.tick; m.time = 0; }, i);
    await page.waitForTimeout(1700); await phase('chased'); await page.keyboard.down('KeyS'); await page.waitForTimeout(1600); await page.keyboard.up('KeyS'); await page.waitForTimeout(500); await phase('hit');
    await page.evaluate((k) => { const g = window.__game, j = g.session.job, m = j.monsters[k]; j.hit('me', 20, m); m.be('gloat'); }, i); await page.waitForTimeout(1300); await phase('-');
    await page.evaluate((k) => { const m = window.__game.session.job.monsters[k]; m.be('dazed'); m.time = -1e4; }, i);
  }
  const profile = why && (await cdp.send('Profiler.stop')).profile, frames = await page.evaluate(() => window.frames);
  console.log(`${site}, ${graphics}, danger ${danger}`);
  for (const p of ['elevator', 'doors', 'doors 2', 'still', 'noticed', 'chased', 'hit']) {
    const t = frames.filter((f) => f[0] === p).map((f) => f[2]); if (!t.length) continue;
    console.log(`${p.padEnd(9)} ${String(t.length).padStart(4)} frames   usual ${[...t].sort((a, b) => a - b)[t.length >> 1].toFixed(0).padStart(3)} ms   worst ${Math.max(...t).toFixed(0).padStart(4)} ms   late (over 25 ms) ${String(t.filter((v) => v > 25).length).padStart(3)}   frozen (over 50 ms) ${String(t.filter((v) => v > 50).length).padStart(2)}   lost ${t.reduce((n, v) => n + Math.max(0, v - 17), 0).toFixed(0)} ms`);
    if (!why) continue;
    // Which functions were running in the late frames.
    const by = new Map(), node = new Map(profile.nodes.map((o) => [o.id, o])), up = new Map(); for (const o of profile.nodes) for (const c of o.children || []) up.set(c, o.id);
    let at = profile.startTime; const late = frames.filter((f) => f[0] === p && f[2] > 25).map((f) => [profile.startTime + (f[1] - zero) * 1000, profile.startTime + (f[1] - zero + f[2]) * 1000]);
    profile.samples.forEach((id, i) => { const d = profile.timeDeltas[i]; at += d; if (!late.some(([a, b]) => at > a && at < b)) return; const line = []; for (let o = id; o && line.length < 5; o = up.get(o)) { const c = node.get(o).callFrame; if (c.functionName !== '(root)') line.push(`${c.functionName || '(anon)'}:${c.url.split('/').pop().split('?')[0]}:${c.lineNumber + 1}`); } const k = line.join(' < '); by.set(k, (by.get(k) || 0) + d / 1000); });
    for (const [k, ms] of [...by].filter(([k]) => !k.startsWith('(idle)')).sort((a, b) => b[1] - a[1]).slice(0, 9)) console.log(`      ${ms.toFixed(0).padStart(5)} ms  ${k}`);
  }
} finally { await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); }
process.exit(bad ? 1 : 0);
