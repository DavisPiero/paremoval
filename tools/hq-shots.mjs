// Pictures of headquarters and the van, headless and muted, to review/hq-<name>.png.
//   node tools/hq-shots.mjs [names...] [--tag=before]
// Every picture also prints how many draw calls and triangles it took (the F3 numbers).
// Exits 1 if the page reports an error. Leaves no server or browser running.
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2);
const tag = args.find((a) => a.startsWith('--tag='))?.slice(6), names = args.filter((a) => !a.startsWith('--'));
// name: [where you stand, what you look at, extra query, phone?, seconds, code run first]
const VIEWS = {
  spawn: [[0, 0, 2.6], [0, 1.6, -6]],
  hall: [[-6.5, 0, 4.4], [6, 1.6, -4]],
  east: [[-1.5, 0, 1.5], [8, 1.6, 0.3]],
  posters: [[-1.4, 0, 1.6], [-1.4, 1.65, 6]],
  shop: [[-2.2, 0, 1.2], [-7.8, 1.9, 0]],
  vanback: [[3.9, 0, 2.2], [3.9, 1.5, 7]],
  vanside: [[0.2, 0, 8.0], [3.9, 1.35, 9.6]],
  vanfront: [[7.6, 0, 13.0], [3.9, 1.3, 10.4]],
  vanbay: [[1.5, 0, 3.4], [4.0, 1.4, 7.6]],
  vanin: [[0, 0, 1.9], [0, 1.2, -2.5], 'level=van'],
  vanrear: [[0, 0, -1.4], [0, 1.2, 2.6], 'level=van'],
  gym: [[-8.8, 0, -4.7], [-20, 1.4, -4.2]],
  gymrun: [[-9.4, 0, -9.7], [-20, 1.3, -9.7]],
  gymback: [[-30.5, 1.94, -6.4], [-12, 1.6, -5.6]],
  lane: [[-11.3, 0, -1.2], [-24, 1.1, -1.2]],
  falling: [[-12.0, 0.98, -1.4], [-18.6, 0.9, -1.7], '', false, 0.42, "{ const r = window.__game.session.job.range; r.fell(0, -1, 'me'); setTimeout(() => r.fell(1, -1, 'me'), 170); }"],
  fallen: [[-14.6, 0, -1.4], [-18.4, 0.3, -1.7], '', false, 1.6, "{ const r = window.__game.session.job.range; r.fell(0, -1, 'me'); r.fell(1, -1, 'me'); }"],
  phonelane: [[-11.3, 0, -1.2], [-24, 1.1, -1.2], 'graphics=low', true],
  phonerun: [[-9.4, 0, -9.7], [-20, 1.3, -9.7], 'graphics=low', true],
  signs: [[-5.4, 0, -1.2], [-8, 1.9, -4.6]],
  ...Object.fromEntries(['lodger', 'matron', 'nun', 'foghorn', 'grub', 'mascot', 'rerun', 'exhibit', 'dweller', 'wendigo', 'clown', 'yeti', 'stowaway', 'landlord'].map((kind, i) => [`poster-${kind}`, [[-3.6 + (i % 7) * 0.815, 0, 4.72], [-3.6 + (i % 7) * 0.815, i > 6 ? 1.24 : 2.44, 5.88]]])),
  norm: [[5.5, 0, 2.15], [6.95, 1.35, 2.15]],
  hatch: [[6.0, 0, -3.4], [6.0, 1.05, -5.0]],
  hatchfar: [[4.2, 0, -1.0], [6.0, 1.05, -5.0], '', false, 9],
  normfar: [[3.4, 0, -0.6], [6.95, 1.3, 2.15], '', false, 6],
  phoneboard: [[0, 0, -2.6], [0, 1.9, -5.8], 'graphics=low', true],
  phoneposters: [[-1.4, 0, 2.6], [-1.4, 1.65, 6], 'graphics=low', true],
  phoneshop: [[-3.2, 0, 0.6], [-7.8, 2.2, 0], 'graphics=low', true],
  phonespawn: [[0, 0, 2.6], [0, 1.9, -6], 'graphics=low', true],
  phonevan: [[0.2, 0, 1.0], [1.24, 1.5, 0.3], 'graphics=low&level=van', true],
};

const cacheDir = mkdtempSync(join(tmpdir(), 'paremoval-hq-')); let server, browser, failed = false;
try {
  server = await createServer({ configFile: join(root, 'vite.config.js'), root: join(root, 'client'), cacheDir, logLevel: 'error', server: { port: 0, hmr: false, watch: null } });
  await server.listen(); const url = `http://localhost:${server.httpServer.address().port}/`;
  browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  mkdirSync(join(root, 'review'), { recursive: true });
  const groups = new Map(); // one page per kind of query
  for (const n of names.length ? names : Object.keys(VIEWS)) { if (!VIEWS[n]) { console.error(`no view called ${n}`); failed = true; continue; } const [, , q = '', phone] = VIEWS[n], key = `${q}|${!!phone}`; groups.set(key, [...(groups.get(key) || []), n]); }
  for (const [key, list] of groups) {
    const [q, phone] = key.split('|'), mobile = phone === 'true';
    const page = await browser.newPage(mobile ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true } : { viewport: { width: 1280, height: 720 } }), errors = [];
    page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(`${url}?test&mute&${mobile ? 'play=mobile&' : ''}${q.includes('graphics') ? '' : 'graphics=high&'}${q}${q.includes('van') ? '&slow' : ''}`);
    await page.waitForFunction(() => window.__game && !window.__game.busy, null, { timeout: 90000 });
    for (const n of list) {
      const [from, to, , , wait = 1.4, code] = VIEWS[n];
      await page.evaluate(([f, t]) => { const g = window.__game, d = [t[0] - f[0], t[1] - f[1] - 1.45, t[2] - f[2]]; g.teleport(...f); g.input.yaw = Math.atan2(-d[0], -d[2]); g.input.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2])); }, [from, to]);
      if (code) await page.evaluate(code);
      await page.waitForTimeout(wait * 1000);
      const s = await page.evaluate(() => ({ calls: window.__game.draws(), rooms: window.__game.rooms() }));
      await page.screenshot({ path: join(root, 'review', `hq-${n}${tag ? `-${tag}` : ''}.png`) });
      console.log(`${n.padEnd(14)} ${String(s.calls).padStart(4)} draw calls, ${s.rooms} rooms`);
    }
    if (errors.length) { failed = true; console.error(`page errors: ${errors.join(' | ')}`); }
    await page.close();
  }
} catch (e) { failed = true; console.error(`failed: ${e.message}`); } finally { await browser?.close(); await server?.close(); rmSync(cacheDir, { recursive: true, force: true }); }
process.exit(failed ? 1 : 0);
