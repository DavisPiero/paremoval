// Photographs weapons and artifacts in your hands in the running game, headless and muted.
//   node tools/arms-shot.mjs [pistol,staff,...] [--site=hospital] [--seed=7] [--size=1280x720] [--graphics=high] [--idle] [--aim] -> review/arm-*.png
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARM_IDS, RELICS, canAim } from '../shared/constants/weapons.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), flags = { site: 'hospital', seed: '7', size: '1280x720', graphics: 'high' }; let want = ARM_IDS;
for (const a of process.argv.slice(2)) { const m = a.match(/^--(\w+)(?:=(.*))?$/); if (m) flags[m[1]] = m[2] ?? true; else want = a.split(','); }
const [width, height] = flags.size.split('x').map(Number), cacheDir = mkdtempSync(join(tmpdir(), 'paremoval-arms-'));
let server, browser, bad = 0;
try {
  server = await createServer({ configFile: join(root, 'vite.config.js'), root: join(root, 'client'), cacheDir, logLevel: 'error', server: { port: +process.env.PORT || 8894, hmr: false, watch: null } });
  await server.listen(); mkdirSync(join(root, 'review'), { recursive: true });
  browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => { bad++; console.log('ERROR', e.stack?.slice(0, 400)); }); page.on('console', (m) => { if (m.type() === 'error') { bad++; console.log(m.text().slice(0, 500)); } });
  await page.goto(`${server.resolvedUrls.local[0]}?mute&test&fixedres&graphics=${flags.graphics}&site=${flags.site}&seed=${flags.seed}&relic=none`);
  await page.waitForFunction(() => window.__game && !window.__game.busy, null, { timeout: 60000 }); await page.waitForTimeout(3500);
  const snap = (name) => page.screenshot({ path: join(root, 'review', `arm-${name}.png`) });
  await page.evaluate(() => {
    const g = window.__game, j = g.session.job, r = [...g.level.rooms].filter((o) => o.type !== 'entrance' && o.type !== 'lift').sort((a, b) => b.w * b.d - a.w * a.d)[0];
    window.scene = (kind, monster = true) => {
      const p = j.sim.players.get('me'); Object.assign(p, { battery: 100, health: 100, wait: 0, rest: 0, masked: 0, out: 0 }); j.view.crew.me.bag = [kind, 'pistol', null, null, null]; j.view.crew.me.traps = 5; j.touch(); g.input.slot = 0; g.input.firing = g.input.aiming = false; g.input.cursor = null;
      g.teleport(r.x + r.w / 2, 0.02, r.z + r.d - 1.1); g.input.yaw = 0; g.input.pitch = -0.04; j.mood.calm = 0; j.monsters.length = 1; clearInterval(window.pin);
      const m = j.monsters[0]; Object.assign(m, { strength: m.most, pin: 0, deaf: 0, shoveX: 0, shoveZ: 0 }); const put = () => { Object.assign(m, { x: r.x + r.w / 2 + 0.25, y: 0, z: r.z + (monster === true ? Math.max(0.8, r.d - 5) : monster || -40) }); }; put(); m.be('notice'); window.pin = setInterval(() => { put(); if (['hunt', 'roam', 'search'].includes(m.state)) m.be('notice'); }, 16); window.m = m;
    };
  });
  for (const kind of want) {
    await page.evaluate((k) => window.scene(k), kind); await page.waitForTimeout(700); await snap(`${kind}-hold`);
    if (flags.aim) { // down the sights
      if (!canAim(kind)) continue; await page.evaluate(() => { window.__game.input.aiming = true; }); await page.waitForTimeout(700); await snap(`${kind}-aim`); await page.evaluate(() => { window.__game.input.aiming = false; }); continue;
    }
    if (flags.idle) continue;
    await page.evaluate(() => { window.__game.input.firing = true; });
    await page.waitForTimeout({ minigun: 1100, bone: 150, horn: 230, staff: 140, sniper: 40, launcher: 60 }[kind] ?? 60); await snap(`${kind}-fire`);
    if (kind === 'sniper') { await page.evaluate(() => { window.__game.input.firing = false; window.__game.input.aiming = true; }); await page.waitForTimeout(500); await snap('sniper-scope'); }
    if (RELICS[kind]) { await page.waitForTimeout(kind === 'borer' ? 500 : 250); await snap(`${kind}-after`); }
    await page.evaluate(() => { window.__game.input.firing = window.__game.input.aiming = false; });
  }
} finally { await browser?.close(); await server?.close(); rmSync(cacheDir, { recursive: true, force: true }); }
process.exit(bad ? 1 : 0);
