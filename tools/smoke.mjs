// Smoke test: starts the dev server, opens the game in headless Chromium
// (no window, muted), walks, jumps, crouches, slides, climbs a ledge and pushes a door
// in the test yard, then loads a generated building, checks for errors, saves a screenshot.
//   node tools/smoke.mjs            -> review/smoke.png
//   node tools/smoke.mjs https://davispiero.github.io/paremoval/   (checks the live site)
// Exits 1 on any failure. Leaves no server or browser running.
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const fails = [];
const ok = (cond, msg) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${msg}`); if (!cond) fails.push(msg); };

const liveUrl = process.argv[2];
let server = null;
if (!liveUrl) {
  server = await createServer({ server: { port: 8796, strictPort: false }, logLevel: 'error' });
  await server.listen();
}
const url = liveUrl || server.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto(`${url}?test&mute&debug&level=yard`);
  await page.waitForFunction(() => window.__game, null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  const fps = await page.evaluate(() => window.__game.fps());
  ok(fps > 0, `renders frames (${fps.toFixed(0)} fps in software rendering)`);

  const start = await page.evaluate(() => window.__game.state());
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(1000);
  await page.keyboard.up('KeyW');
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => window.__game.state());
  const moved = Math.hypot(after.x - start.x, after.z - start.z);
  ok(moved > 2.5 && after.z < start.z, `W walks forward (${moved.toFixed(1)} m)`);

  await page.evaluate(() => window.__game.look(Math.PI, 0)); // turn round
  await page.keyboard.press('Space');
  await page.waitForTimeout(250);
  const midJump = await page.evaluate(() => window.__game.state());
  ok(midJump.y > 0.5, `Space jumps (${midJump.y.toFixed(2)} m up)`);
  await page.waitForTimeout(1200);
  const landed = await page.evaluate(() => window.__game.state());
  ok(landed.grounded && landed.y < 0.05, 'lands again');

  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(600);
  await page.keyboard.down('KeyC');
  const slid = await page.waitForFunction(() => window.__game.state().mode === 'slide', null, { timeout: 2000 }).then(() => true, () => false);
  ok(slid, 'C while sprinting slides');
  for (const k of ['KeyW', 'ShiftLeft']) await page.keyboard.up(k);
  await page.waitForTimeout(1500);
  ok(await page.evaluate(() => window.__game.state().crouched), 'holding C stays crouched');
  await page.keyboard.up('KeyC');
  await page.waitForTimeout(300);
  ok(!(await page.evaluate(() => window.__game.state().crouched)), 'letting go stands up');

  await page.keyboard.down('KeyC');
  await page.keyboard.up('KeyC');

  // Mantle: the 1.6 m ledge in the yard needs Space twice.
  const climb = async (twice) => {
    await page.evaluate(() => { const g = window.__game; g.teleport(-2, 0, 11.2); g.look(Math.PI - g.state().yaw, 0); });
    await page.waitForTimeout(200);
    await page.keyboard.press('Space');
    if (twice) { await page.waitForTimeout(220); await page.keyboard.press('Space'); }
    await page.waitForTimeout(900);
    return page.evaluate(() => window.__game.state().y);
  };
  const [once, two] = [await climb(false), await climb(true)];
  ok(once < 0.1 && two > 1.5, `Space again at a ledge climbs it (${two.toFixed(2)} m), once does not`);

  // The door in the inner wall.
  await page.evaluate(() => { const g = window.__game; g.teleport(-1.7, 0, -4); g.look(-g.state().yaw, 0); });
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(1300);
  await page.keyboard.up('KeyW');
  const door = await page.evaluate(() => ({ angle: window.__game.doors()[0], z: window.__game.state().z }));
  ok(Math.abs(door.angle) > 0.5 && door.z < -6.3, `walking into a door pushes it open (${Math.abs(door.angle * 57.3).toFixed(0)} degrees)`);

  const panel = await page.locator('#perf').textContent();
  ok(/fps\s+\d+/.test(panel), 'performance panel shows fps');

  await page.goto(`${url}?test&mute&seed=7`);
  await page.waitForFunction(() => window.__game, null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  const b0 = await page.evaluate(() => window.__game.state());
  await page.keyboard.down('KeyW');
  await page.waitForFunction((b) => Math.hypot(window.__game.state().x - b.x, window.__game.state().z - b.z) > 1, b0, { timeout: 8000 }).catch(() => {});
  await page.keyboard.up('KeyW');
  const b1 = await page.evaluate(() => window.__game.state());
  ok(Math.hypot(b1.x - b0.x, b1.z - b0.z) > 1 && Math.abs(b1.y) < 0.1, 'walks inside generated building no. 7');
  const lightBefore = b1.light;
  await page.keyboard.press('KeyF');
  const switched = await page.waitForFunction((was) => window.__game.state().light !== was, lightBefore, { timeout: 5000 }).then(() => true, () => false);
  ok(switched, 'F switches the flashlight');
  await page.keyboard.press('KeyF');
  await page.waitForTimeout(300);

  mkdirSync('review', { recursive: true });
  await page.screenshot({ path: 'review/smoke.png' });
  await page.close(); // software drawing is slow: one game at a time

  // What a new player sees: the menu, then the game after one click.
  const front = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  front.on('pageerror', (e) => errors.push(e.message));
  await front.goto(`${url}?mute&seed=7`);
  await front.screenshot({ path: 'review/menu.png' });
  await front.click('#solo');
  await front.waitForSelector('#pause:not([hidden])', { timeout: 30000 });
  ok(await front.locator('#menu').isHidden(), 'the menu starts a game alone');
  await front.close();
  ok(errors.length === 0, `no errors in the console${errors.length ? ': ' + errors.join(' | ') : ''}`);
} catch (e) {
  ok(false, `test crashed: ${e.message}`);
} finally {
  await browser.close();
  await server?.close();
}
console.log(fails.length ? `\n${fails.length} failed` : '\nsmoke test passed (screenshot: review/smoke.png)');
process.exit(fails.length ? 1 : 0);
