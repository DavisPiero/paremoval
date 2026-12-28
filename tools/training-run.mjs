// Plays the training room at headquarters in the running game, headless and muted, on the real graphics chip:
// walks in from the garage, runs the whole loop on input commands alone, knocks a cutout over with the mouse
// and waits for it to rise. Then a talk with both colleagues, and the van to a job, seen through to the lift.
//   node tools/training-run.mjs     pictures: review/hq-run-*.png. Exits 1 if anything fails.
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), cacheDir = mkdtempSync(join(tmpdir(), 'paremoval-run-')); let server, browser, failed = 0;
const ok = (good, what) => { console.log(`${good ? 'ok  ' : 'FAIL'} ${what}`); if (!good) failed++; };
try {
  server = await createServer({ configFile: join(root, 'vite.config.js'), root: join(root, 'client'), cacheDir, logLevel: 'error', server: { port: 0, hmr: false, watch: null, fs: { allow: [root] } } }); await server.listen(); mkdirSync(join(root, 'review'), { recursive: true });
  browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const is = (f, arg, timeout = 8000) => page.waitForFunction(f, arg, { timeout }).then(() => true, () => false), shot = (n) => page.screenshot({ path: join(root, 'review', `hq-run-${n}.png`) });
  const press = async (from, at, key) => { await page.waitForTimeout(250); await page.evaluate(([f, a]) => { const g = window.__game; g.teleport(...f); g.input.yaw = Math.atan2(-(a[0] - f[0]), -(a[2] - f[2])); g.input.pitch = Math.atan2(a[1] - f[1] - 1.45, Math.hypot(a[0] - f[0], a[2] - f[2])); }, [from, at]); await page.waitForTimeout(300); if (key) await page.keyboard.press(key); };
  await page.goto(`http://localhost:${server.httpServer.address().port}/?test&mute&slow`); await is(() => window.__game && !window.__game.busy, null, 90000);
  await page.evaluate(async (bot) => {
    const { trainingStep } = await import(bot), g = window.__game, { input } = g, real = input.sample, memory = {}, run = window.__run = { modes: [], leg: '', done: false, t: 0, memory }; g.teleport(-5.4, 0, -4.6);
    input.sample = function (...a) { const cmd = real.apply(this, a), s = g.session.sim.playerState(g.session.me); run.t++; run.at = [s.x, s.y, s.z].map((v) => +v.toFixed(2)); if (!run.modes.includes(s.mode)) run.modes.push(s.mode); if (s.hop) run.hop = true; run.in ||= s.x < -8.3; const c = !run.in ? { yaw: Math.PI / 2, pitch: 0, forward: 1 } : trainingStep(s, memory); if (!c) { run.done = true; input.sample = real; return cmd; } run.leg = memory.leg; this.yaw = c.yaw; this.pitch = -0.08; return Object.assign(cmd, { forward: 0, right: 0, crouch: false, jump: false, sprint: false }, c, { pitch: -0.08 }); };
  }, `/@fs${join(root, 'tools/training-bot.mjs')}`);
  for (const leg of ['over', 'under', 'up', 'first', 'second', 'finish']) if (await is((l) => window.__run.leg === l || window.__run.done, leg, 20000)) { await page.waitForTimeout(leg === 'second' ? 650 : 250); await shot(`loop-${leg}`); }
  const run = (await is(() => window.__run.done, null, 20000), await page.evaluate(() => ({ ...window.__run, s: window.__run.t / 60 })));
  ok(run.done && run.hop && run.modes.includes('slide'), `in by the door and round the whole loop on input commands (${run.s.toFixed(1)} s: ${run.modes.join(', ')}${run.hop ? ', wall hop' : ''}; last leg ${run.leg}, at ${run.at})`);
  await press([-11.3, 0, -0.5], [-17.4, 1.2, -0.5]); const full = await page.evaluate(() => window.__game.state().battery); await page.mouse.down(); ok(await is(() => window.__game.view().range[0] === -1), 'the mouse button knocks a cardboard clown over'); await page.mouse.up(); await page.waitForTimeout(160); await shot('hit');
  await page.waitForTimeout(1200); await shot('down'); ok(await is(() => window.__game.view().range[0] === 0, null, 9000), 'it stands up again'); await page.waitForTimeout(1500); await shot('up'); ok(await is((n) => window.__game.state().battery >= n - 1, full, 30000), 'and the battery it took is back');
  for (const [who, from, at] of [['hatch', [5.4, 0, -3.3], [6, 1.1, -5]], ['norm', [5.2, 0, 2.2], [6.95, 1.3, 2.15]]]) { await press(from, at, 'KeyE'); ok(await is(() => window.__game.station), `E starts a talk with ${who}`); await page.waitForTimeout(1500); await shot(`talk-${who}`); for (let i = 0; i < 60 && await page.evaluate(() => !!window.__game.station); i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(90); } ok(await page.evaluate((w) => !window.__game.station && window.__game.view().errands[w].state === 'taken', who), `and E alone gets you through, with an errand from ${who}`); }
  await press([0.4, 0, -3.6], [0, 1.7, -5.8], 'KeyE'); await is(() => window.__game.station); await page.waitForTimeout(500); await page.keyboard.press('Digit1'); ok(await is(() => window.__game.view().chosen === 0), 'a contract from the new papers'); await page.keyboard.press('KeyE'); await page.waitForTimeout(500);
  await press([3.9, 0, 4.7], [3.9, 1.4, 6.33]); await shot('van'); await page.keyboard.press('KeyE'); ok(await is(() => window.__game.view().stage.kind === 'van' && !window.__game.busy, null, 30000), 'E at the back doors gets you into the van'); await page.waitForTimeout(2500); await shot('ride');
  ok(await is(() => window.__game.view().stage.kind === 'site' && !window.__game.busy, null, 90000), 'and it drives to the job');
  ok(!errors.length, `no errors in the console ${errors.join(' | ')}`); await page.close();
} catch (e) { failed++; console.error(`failed: ${e.message}`); } finally { await browser?.close(); await server?.close(); rmSync(cacheDir, { recursive: true, force: true }); }
process.exit(failed ? 1 : 0);
