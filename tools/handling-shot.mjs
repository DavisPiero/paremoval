// Pictures of what your hands and eyes do: every shape of the mark in the middle, the throw ring, the view
// out of every hiding place, the cart being shoved off. Headless and muted.
//   node tools/handling-shot.mjs [marks] [ring] [gaps] [grab] [cart] [--phone]   -> review/hand-*.png
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), small = process.argv.includes('--phone'), want = process.argv.slice(2).filter((a) => a[0] !== '-'), all = !want.length, on = (k) => all || want.includes(k);
const HOLES = { slats: 'hospital', punched: 'hospital', curtain: 'arcade', eyes: 'museum', plank: 'graveyard', hatch: 'fair', keyhole: 'fair', ajar: 'snow', porthole: 'ship', visor: 'underworld' };
const cacheDir = mkdtempSync(join(tmpdir(), 'paremoval-hand-')); let server, browser, bad = 0;
try {
  server = await createServer({ configFile: join(root, 'vite.config.js'), root: join(root, 'client'), cacheDir, logLevel: 'error', server: { port: +process.env.PORT || 8894, hmr: false, watch: null } });
  await server.listen(); mkdirSync(join(root, 'review'), { recursive: true });
  browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const page = await browser.newPage(small ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => { bad++; console.log('ERROR', e.stack?.slice(0, 400)); }); page.on('console', (m) => { if (m.type() === 'error') { bad++; console.log(m.text().slice(0, 400)); } });
  const open = async (site, seed = 7) => {
    await page.goto(`${server.resolvedUrls.local[0]}?mute&test${small ? '&play=mobile' : ''}&fixedres&graphics=high&relic=bone&site=${site}&seed=${seed}`); await page.waitForFunction(() => window.__game && !window.__game.busy, null, { timeout: 60000 }); await page.waitForTimeout(2500);
    await page.evaluate(() => {
      const g = window.__game, j = g.session.job, r = [...g.level.rooms].filter((o) => !['entrance', 'lift'].includes(o.type)).sort((a, b) => b.w * b.d - a.w * a.d)[0]; j.mood.calm = 1e9; j.mood.toy.next = 1e9; window.kept = j.monsters[0]; j.monsters.length = 0;
      window.g = g; window.j = j; window.r = r; window.p = () => j.sim.players.get('me'); window.spot = [r.x + r.w / 2, r.z + r.d / 2];
      window.look = (x, y, z) => { const e = p().pos; g.input.yaw = Math.atan2(-(x - e.x), -(z - e.z)); g.input.pitch = Math.atan2(y - e.y - 1.45, Math.hypot(x - e.x, z - e.z)); };
    });
  };
  const snap = (name) => page.screenshot({ path: join(root, 'review', `hand-${small ? 'phone-' : ''}${name}.png`) }), wait = (ms) => page.waitForTimeout(ms);
  if (on('marks') || on('ring') || on('cart')) {
    await open('hospital');
    const at = (code) => page.evaluate((c) => new Function(c)(), code);
    await at('const [x, z] = spot; g.teleport(x, 0.02, z + 1.4); j.view.items = j.view.items.slice(0, 3); j.view.items.forEach((i) => { i.x += 90; }); j.touch(); look(x, 0.8, z)');
    if (on('marks')) {
      await wait(500); await snap('mark-none');
      await at('const [x, z] = spot, i = j.view.items[0]; Object.assign(i, { x, y: 0.02, z }); j.touch(); look(x, 0.15, z)'); await wait(600); await snap('mark-take');
      await at('const [x, z] = spot, i = j.view.items[0]; i.x += 90; j.view.items.push({ id: 900, kind: "bone", x, y: 0.02, z, by: 0, slot: -1, value: 0 }); j.touch()'); await wait(600); await snap('mark-old');
      await at('const [x, z] = spot; j.view.items.pop(); Object.assign(kept, { x, z: z + 0.1, y: 0 }); j.monsters.push(kept); kept.be("dazed"); j.touch(); look(x, 0.4, z)'); await wait(600); await snap('mark-trap');
      await at('j.monsters.length = 0; const l = g.level.lockers[0]; g.teleport(l.front[0], 0.02, l.front[2]); look(l.pos[0], 1.3, l.pos[2])'); await wait(600); await snap('mark-locker');
      await at('const c = j.view.cart; Object.assign(c, { x: spot[0], z: spot[1], yaw: 0 }); j.touch(); g.teleport(spot[0], 0.02, spot[1] + 1.3); look(spot[0], 0.9, spot[1])'); await wait(600); await snap('mark-cart');
      await at('j.view.cart.x += 90; const l = j.sim.leaves[0]; l.angle = l.vel = 0; const x = l.hx + l.ux * l.len / 2, z = l.hz + l.uz * l.len / 2; g.teleport(x + l.uz * 1.1, 0.02, z - l.ux * 1.1); look(x, 1.45, z)'); await wait(600); await snap('mark-door');
      await at('const s = j.sim.level.lift.lever; g.teleport(s[0] - 1, 0.02, s[2] + 0.1); look(s[0], s[1], s[2])'); await wait(600); await snap('mark-no');
    }
    if (on('ring')) {
      await at('const [x, z] = spot, i = j.view.items[1]; Object.assign(i, { x, y: 0.02, z }); j.touch(); g.teleport(x, 0.02, z + 1.4); look(x, 0.15, z)'); await wait(300); await page.keyboard.press('KeyE'); await wait(200); await at('g.input.pitch = 0'); await wait(900); await snap('ring-0');
      await page.keyboard.down('KeyQ'); for (const k of [25, 50, 100]) { await page.waitForFunction((n) => g.state().wind >= 0.9 * n / 100 - 0.001, k); if (k === 100) await wait(450); else await page.evaluate(() => 0); await snap(`ring-${k}`); } await page.keyboard.up('KeyQ'); await wait(300); await snap('ring-gone');
    }
    if (on('cart')) {
      await at('const c = j.view.cart; Object.assign(c, { x: spot[0], z: r.z + r.d - 2.4, yaw: 0 }); j.view.items.slice(0, 3).forEach((i, k) => Object.assign(i, { slot: k, by: 0 })); j.touch(); g.teleport(c.x, 0.02, c.z + 1.2); look(c.x, 0.8, c.z)'); await wait(400); await page.keyboard.press('KeyE'); await at('g.input.yaw = 0; g.input.pitch = -0.35'); await wait(600); await snap('cart-0');
      await page.keyboard.down('KeyQ'); await wait(1300); await snap('cart-1'); await page.keyboard.up('KeyQ'); await wait(60); await snap('cart-2'); await wait(120); await snap('cart-3'); await wait(500); await snap('cart-4'); await wait(2500); await snap('cart-5');
    }
  }
  if (on('gaps') || on('grab')) for (const [gap, site] of Object.entries(HOLES)) {
    let k = -1; for (let seed = 7; seed < 30 && k < 0; seed++) { if (seed > 7 || !page.url().includes(`site=${site}&`)) await open(site, seed); k = await page.evaluate((n) => g.level.lockers.findIndex((l) => l.gap === n), gap); }
    await page.evaluate((n) => { const p_ = p(), l = g.level.lockers[n]; if (p_.hide >= 0) j.unhide(p_); p_.hide = n; p_.pos = { x: l.pos[0], y: 0, z: l.pos[2] }; j.view.hiding = [n]; j.touch(); Object.assign(kept, { x: l.pos[0] + l.face[0] * 2.3, z: l.pos[2] + l.face[1] * 2.3, y: 0, yaw: Math.atan2(l.face[0], l.face[1]) }); j.monsters = [kept]; clearInterval(window.pin); window.pin = setInterval(() => { if (kept.state !== 'reach') kept.be('gloat'); }, 200); kept.be('gloat'); }, k); await wait(2600);
    if (on('gaps')) { await snap(`gap-${gap}`); await page.evaluate(() => { for (let i = 0; i < 60; i++) g.input.look(0.03, -0.02); }); await wait(250); await snap(`gap-${gap}-side`); await page.evaluate(() => { for (let i = 0; i < 60; i++) g.input.look(-0.012, 0.012); g.input.pitch = 0; }); }
    if (on('grab')) { await page.evaluate(() => { const l = g.level.lockers[p().hide]; g.input.yaw = Math.atan2(-l.face[0], -l.face[1]); g.input.pitch = 0; kept.locker = p().hide; Object.assign(kept, { x: l.front[0], z: l.front[2] }); kept.be('reach'); kept.be = () => {}; clearInterval(window.pin); window.pin = setInterval(() => { kept.state = 'reach'; kept.time = Math.min(kept.time, 1.2); Object.assign(kept, { locker: p().hide, x: l.front[0], y: 0, z: l.front[2] }); }, 8); }); await wait(1350); await snap(`grab-${gap}`); await page.evaluate(() => { clearInterval(window.pin); delete kept.be; kept.be('gloat'); }); }
  }
} finally { await browser?.close(); await server?.close(); rmSync(cacheDir, { recursive: true, force: true }); }
process.exit(bad ? 1 : 0);
