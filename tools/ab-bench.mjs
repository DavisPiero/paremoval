// Speed, old against new, fairly: both open at once, taking turns on the same views, one drawing while
// the other holds still, best of four rounds. Other programs disturb every number; this cancels most of it.
//   node tools/ab-bench.mjs /path/to/old/copy [sites] [qualities]
import { createServer } from 'vite';
import { chromium } from 'playwright';
const [old, sites = 'house', levels = 'low,medium,high,ultra'] = process.argv.slice(2), here = new URL('..', import.meta.url).pathname.replace(/\/$/, ''), servers = [], bad = [];
const HOLD = () => { const raf = window.requestAnimationFrame.bind(window), waiting = []; let hold = false; window.requestAnimationFrame = (f) => (hold ? waiting.push(f) : raf(f)); window.go = (on) => { hold = !on; if (on) for (const f of waiting.splice(0)) raf(f); }; };
for (const [i, root] of [old, here].entries()) { const s = await createServer({ configFile: `${root}/vite.config.js`, root: `${root}/client`, cacheDir: `/tmp/ab-${i}`, logLevel: 'error', server: { port: 8880 + i, hmr: false, watch: null } }); await s.listen(); servers.push(s); }
const stop = async () => { await browser?.close(); for (const s of servers) await s.close(); }; let browser;
const late = setTimeout(async () => { console.error('took too long'); await stop(); process.exit(1); }, 400000);
for (const site of sites.split(',')) for (const level of levels.split(',')) {
  browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
  const pages = [], best = [];
  for (const s of servers) {
    const p = await (await browser.newContext({ viewport: { width: 1920, height: 1080 } })).newPage(); pages.push(p); p.on('pageerror', (e) => bad.push(e.message)); await p.addInitScript(HOLD);
    await p.goto(`${s.resolvedUrls.local[0]}?test&mute&fixedres&seed=7&site=${site}&graphics=${level}`); await p.waitForFunction(() => window.__game && !window.__game.busy, null, { timeout: 60000, polling: 200 }); await p.waitForTimeout(2500); await p.evaluate(() => window.go(false));
  }
  for (let r = 0; r < 4; r++) for (const [i, p] of pages.entries()) {
    const t = await p.evaluate(() => { const g = window.__game, out = []; for (const o of g.level.rooms.filter((_, k) => k % 3 === 1)) for (const [n, x, z] of [[0, 0, -1], [1, 1, 0.2]]) { const c = g.camera; c.position.set(o.x + o.w / 2, 1.6, o.z + o.d / 2); c.lookAt(c.position.x + x, 1.6, c.position.z + z); c.updateMatrixWorld(); g.measure(3); out.push(g.measure(8)); } return out; });
    best[i] = t.map((ms, k) => Math.min(ms, best[i]?.[k] ?? 1e9));
  }
  const say = (t) => `${(t.reduce((a, b) => a + b) / t.length).toFixed(2)} ms, worst ${Math.max(...t).toFixed(2)}`;
  console.log(`${site.padEnd(12)} ${level.padEnd(6)}  old ${say(best[0])}   new ${say(best[1])}`);
  await browser.close();
}
clearTimeout(late); await stop(); if (bad.length) console.error([...new Set(bad)].join('\n')); process.exit(bad.length ? 1 : 0);
