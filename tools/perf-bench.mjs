// Speed bench: how long one frame takes on this computer's real graphics chip, with the
// screen's 60 fps limit off. Headless Chromium: no window, no sound.
//   node tools/perf-bench.mjs                 medium graphics, three buildings, 1920x1080
//   node tools/perf-bench.mjs high 7 12       other graphics, chosen buildings
// It runs a fixed tour (every room, looking eight ways), so numbers compare between versions.
//   PERF_ROOT=/path/to/another/copy node tools/perf-bench.mjs     measures another version
import { createServer } from 'vite';
import { chromium } from 'playwright';

const [graphics = 'medium', ...seedArgs] = process.argv.slice(2);
const seeds = seedArgs.length ? seedArgs : ['7', '12', '31'];
const server = await createServer({ ...(process.env.PERF_ROOT && { configFile: `${process.env.PERF_ROOT}/vite.config.js`, root: `${process.env.PERF_ROOT}/client` }), server: { port: 8797, strictPort: false, hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--disable-gpu-vsync', '--disable-frame-rate-limit'],
});
let failed = false;
try {
  for (const seed of seeds) {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    page.on('pageerror', (e) => { failed = true; console.error(e.message); });
    await page.goto(`${server.resolvedUrls.local[0]}?test&mute&fixedres&seed=${seed}&graphics=${graphics}`);
    await page.waitForFunction(() => window.__game && !window.__game.busy, null, { timeout: 90000 });
    await page.waitForTimeout(1500);
    const r = await page.evaluate(async () => {
      const g = window.__game, gl = document.createElement('canvas').getContext('webgl2');
      const gpu = gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
      const next = () => new Promise((done) => requestAnimationFrame(done));
      const times = [];
      for (const room of g.level.rooms) {
        // Stand where the room is empty enough to see it, and look eight ways.
        g.teleport(room.x + room.w / 2, 0, room.z + room.d / 2);
        for (let i = 0; i < 4; i++) await next();
        for (let i = 0; i < 8; i++) {
          g.look(Math.PI / 4, 0);
          await next(); await next();
          // The fastest of three, so whatever else the computer is doing doesn't count.
          times.push(Math.min(g.measure(6), g.measure(6), g.measure(6)));
        }
      }
      times.sort((a, b) => a - b);
      const at = (k) => times[Math.floor(times.length * k)];
      return { gpu, avg: times.reduce((a, b) => a + b, 0) / times.length, p95: at(0.95), worst: times.at(-1) };
    });
    if (seed === seeds[0]) console.log(`${r.gpu}\n${graphics}, 1920x1080`);
    console.log(`building ${seed.padStart(5)}   average ${r.avg.toFixed(2)} ms (${(1000 / r.avg).toFixed(0)} fps)   slowest 5% of views: ${r.p95.toFixed(2)}   worst view ${r.worst.toFixed(2)}`);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
process.exit(failed ? 1 : 0);
