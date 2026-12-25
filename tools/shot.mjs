// Takes one picture of a building in headless Chromium (no window, muted).
//   node tools/shot.mjs <seed> [out.png] [--graphics=low|medium|high] [--size=1280x720] [--turn=90]
// The default picture is review/shot-<seed>.png. --turn looks round by that many degrees.
// Exits 1 if the page reports an error. Leaves no server or browser running.
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer as createSocket } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const flags = {}, args = [];
for (const a of process.argv.slice(2)) {
  const m = a.match(/^--(\w+)=(.*)$/);
  if (m) flags[m[1]] = m[2]; else args.push(a);
}
const [seed, outArg] = args;
if (!seed) {
  console.error('usage: node tools/shot.mjs <seed> [out.png] [--graphics=low|medium|high] [--size=1280x720] [--turn=90]');
  process.exit(1);
}
const out = outArg ? resolve(outArg) : join(root, 'review', `shot-${seed}.png`);
const [width, height] = (flags.size || '1280x720').split('x').map(Number);

const port = await new Promise((done, fail) => {
  const s = createSocket();
  s.once('error', fail);
  s.listen(0, 'localhost', () => { const p = s.address().port; s.close(() => done(p)); });
});

// Its own cache folder, and no live reload: it must not disturb, or be disturbed by, a running game.
const cacheDir = mkdtempSync(join(tmpdir(), 'paremoval-shot-'));
let server, browser, failed = false;
try {
  server = await createServer({
    configFile: join(root, 'vite.config.js'), root: join(root, 'client'), cacheDir, logLevel: 'error',
    server: { port, strictPort: true, hmr: false, watch: null },
  });
  await server.listen();
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  const query = new URLSearchParams({ seed, ...(flags.graphics && { graphics: flags.graphics }) });
  await page.goto(`${server.resolvedUrls.local[0]}?test&mute&${query}`);
  await page.waitForFunction(() => window.__game, null, { timeout: 60000 });
  if (flags.turn) await page.evaluate((a) => window.__game.look(a, 0), (Number(flags.turn) * Math.PI) / 180);
  await page.waitForTimeout(2500); // lamps fade in, the torch settles
  mkdirSync(dirname(out), { recursive: true });
  await page.screenshot({ path: out });
  console.log(`saved ${out}`);
  if (errors.length) { failed = true; console.error(`page errors: ${errors.join(' | ')}`); }
} catch (e) {
  failed = true;
  console.error(`shot failed: ${e.message}`);
} finally {
  await browser?.close();
  await server?.close();
  rmSync(cacheDir, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
