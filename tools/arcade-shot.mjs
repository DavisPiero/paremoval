// Pictures of the arcade's camera game, headless and muted: review/arcade-*.png.
//   node tools/arcade-shot.mjs [seed] [names...]     (names: desk barnaby clue lure fault shutters out fuse vault open phone)
// Also measures what a frame costs at the desk and away from it. Exits 1 if the page reports an error.
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer as createSocket } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), [seed = '4', ...only] = process.argv.slice(2), want = (n) => !only.length || only.includes(n);
const port = await new Promise((done, fail) => { const s = createSocket(); s.once('error', fail); s.listen(0, 'localhost', () => { const p = s.address().port; s.close(() => done(p)); }); });
const cacheDir = mkdtempSync(join(tmpdir(), 'paremoval-arcade-')), errors = []; let server, browser;
try {
  server = await createServer({ configFile: join(root, 'vite.config.js'), root: join(root, 'client'), cacheDir, logLevel: 'error', server: { port, strictPort: true, hmr: false, watch: null } }); await server.listen();
  browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }); mkdirSync(join(root, 'review'), { recursive: true });
  const open = async (options, query) => {
    const page = await (await browser.newContext(options)).newPage(); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(`${server.resolvedUrls.local[0]}?test&mute&site=arcade&relic=none&horror=0&seed=${seed}&${query}`); await page.waitForFunction(() => window.__game && !window.__game.busy, null, { timeout: 90000 });
    const run = (f, a) => page.evaluate(f, a), wait = (s) => page.waitForTimeout(s * 1000), shot = async (n) => { await page.screenshot({ path: join(root, 'review', `arcade-${n}.png`) }); console.log(`saved review/arcade-${n}.png`); };
    // Stand in front of something: how far, how far to the side, and look at its height.
    const stand = (what, far, side, high) => run(([w, f, s, h]) => { const g = window.__game, e = g.level.eyes, o = w === 'desk' ? e.desks[0].gear : e[w], [fx, fz] = o.face, x = o.pos[0] + fx * f - fz * s, z = o.pos[2] + fz * f + fx * s; g.teleport(x, 0.02, z); g.input.yaw = Math.atan2(x - o.pos[0], z - o.pos[2]); g.input.pitch = Math.atan2(h - 1.6, Math.hypot(f, s)); }, [what, far, side, high]);
    await run(() => { const g = window.__game; g.j = g.session.job; g.j.places.cams.power = 82; });
    return { page, run, wait, shot, stand };
  };
  const sit = async (p) => { await p.stand('desk', 1.5, 0, 1.3); await p.wait(0.5); await p.page.keyboard.press('KeyE'); await p.page.waitForFunction(() => window.__game.desk.on, null, { timeout: 8000 }); };
  const cam = (p, n) => p.run((k) => window.__game.session.order({ do: 'desk', what: 'cam', n: k }), n);
  const him = (p) => p.run(() => { const g = window.__game, c = g.j.places.cams, m = g.j.ghosts.find((o) => o.posed); return m ? c.eyes.cams.findIndex((o) => o.room === m.room) : -1; });

  if (['desk', 'barnaby', 'clue', 'lure', 'fault', 'shutters', 'out', 'fuse', 'vault', 'open', 'cost'].some(want)) {
    const p = await open({ viewport: { width: 1280, height: 720 } }, 'play=computer'), { run, wait, shot, stand } = p;
    if (want('desk')) { await stand('desk', 2.6, 0.7, 1.25); await wait(2); await shot('desk'); }
    if (want('cost')) { await stand('desk', 2.2, 0.4, 1.2); await wait(1.5); console.log(`one picture, own eyes: ${(await run(() => window.__game.measure(60))).toFixed(2)} ms`); }
    await run(() => { const g = window.__game; g.gaps = []; let was = performance.now(); const f = (t) => { g.gaps.push(t - was); was = t; if (!g.enough) requestAnimationFrame(f); }; requestAnimationFrame(f); }); await sit(p); await wait(1);
    if (want('cost')) { for (let n = 0; n < 4; n++) { await cam(p, n); await wait(0.6); } await p.page.keyboard.press('KeyE'); await wait(1.2); console.log(`sitting down, four cameras, getting up: longest wait between two frames ${(await run(() => { window.__game.enough = true; return Math.max(...window.__game.gaps.slice(1)); })).toFixed(0)} ms`); await sit(p); await wait(0.5); }
    if (want('cost')) console.log(`one picture, a camera: ${(await run(() => window.__game.measure(60))).toFixed(2)} ms, drawn 12 times a second`);
    if (want('clue')) { const k = await run(() => window.__game.level.eyes.marks[0].cam); await cam(p, k); await wait(1.6); await shot('clue'); await wait(1.5); await cam(p, await run(() => window.__game.level.eyes.marks[1].cam)); await wait(2); }
    if (want('barnaby')) { await run(() => { window.__game.j.places.cams.rest = 0.62; }); let k = -1; for (let i = 0; i < 40 && k < 0; i++) { k = await him(p); await wait(0.25); } await cam(p, k); await wait(1); await shot('barnaby'); }
    if (want('lure')) { await run(() => { window.__game.j.places.cams.heat = 0; }); await p.page.keyboard.press('KeyQ'); await wait(0.9); await shot('lure'); }
    if (want('fault')) { await run(() => { const v = window.__game.j.view.desk; v.bad = { cams: true, sound: false }; }); await wait(0.7); await shot('fault'); await p.page.keyboard.press('KeyR'); await wait(1); await shot('reboot'); await wait(8); }
    if (want('shutters')) {
      await run(() => { window.__game.j.places.cams.heat = 0; }); await p.page.keyboard.press('KeyT'); await wait(1.2); await shot('shutters-desk'); await run(() => { const g = window.__game, s = g.level.eyes.shutters.find((o) => o.rooms.includes(g.level.eyes.desks[0].room)), r = g.level.rooms.find((o) => o.id === s.rooms[0]); g.shut = s; g.room = r; });
      await p.page.keyboard.press('KeyE'); await wait(1.2); await run(() => { const g = window.__game, s = g.shut, r = g.room, x = s.axis === 'x', far = 2.6, a = Math.sign((x ? r.x + r.w / 2 : r.z + r.d / 2) - (x ? s.pos[0] : s.pos[2])), px = s.pos[0] + (x ? a * far : 0.5), pz = s.pos[2] + (x ? 0.5 : a * far); g.teleport(px, 0.02, pz); g.input.yaw = Math.atan2(px - s.pos[0], pz - s.pos[2]); g.input.pitch = -0.08; }); await wait(1.5); await shot('shutters'); await sit(p); await p.page.keyboard.press('KeyT'); await wait(1);
    }
    if (want('out')) { await run(() => { window.__game.j.places.cams.power = 0.05; }); await wait(1.5); await shot('out-desk'); await p.page.keyboard.press('KeyE'); await wait(1.2); await run(() => window.__game.j.clear?.()); }
    if (want('fuse')) { if (!want('out')) { await run(() => { window.__game.j.places.cams.power = 0.05; }); await p.page.keyboard.press('KeyE'); await wait(1.2); } await stand('power', 1.7, 0.5, 1.25); await wait(1.5); await shot('out'); await stand('power', 1.2, 0, 1.2); await wait(0.6); await p.page.keyboard.press('KeyE'); await wait(1.5); await shot('fuse'); }
    if (want('vault') || want('open')) {
      if (await run(() => !!window.__game.state().ride)) { await p.page.keyboard.press('KeyE'); await wait(1.2); }
      await stand('vault', 1.9, 0.5, 1.15); await wait(1.5); await shot('vault'); await run(() => { const { cams } = window.__game.j.places; for (const k of cams.eyes.code) cams.press(k, cams.eyes.vault); }); await wait(2.2); await stand('vault', 2, 0.35, 1.1); await wait(0.8); await shot('vault-open');
    }
    await p.page.context().close();
  }
  if (want('phone')) { const p = await open({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, 'play=mobile'); await sit(p); await cam(p, await p.run(() => window.__game.level.eyes.marks[0].cam)); await p.wait(1.6); await p.shot('phone'); }
} catch (e) { errors.push(e.message); } finally { await browser?.close(); await server?.close(); rmSync(cacheDir, { recursive: true, force: true }); }
if (errors.length) { console.error(`errors: ${[...new Set(errors)].join(' | ').slice(0, 1500)}`); process.exit(1); }
process.exit(0);
