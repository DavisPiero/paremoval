// Smoke test: starts the dev server, opens the game in headless Chromium
// (no window, muted), walks, jumps, crouches, slides, climbs a ledge and pushes a door
// in the test yard, loads one of each kind of place, then plays a job from headquarters
// (contract, van, loot, locker, home), checks for errors and saves a screenshot.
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
  await page.evaluate(() => { const g = window.__game; g.teleport(-2, 0, 11.2); g.look(Math.PI - g.state().yaw, 0); });
  await page.keyboard.down('KeyW'); await page.keyboard.down('Space');
  const held = await page.waitForFunction(() => window.__game.state().y > 1.5 && window.__game.state().mode !== 'climb', null, { timeout: 4000 }).then(() => true, () => false);
  await page.keyboard.up('Space'); await page.keyboard.up('KeyW');
  ok(held, 'holding Space and W climbs it in one go');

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

  // Every kind of place loads and draws.
  for (const site of ['hospital', 'construction', 'tunnel', 'graveyard']) {
    const p = await browser.newPage({ viewport: { width: 640, height: 360 } });
    p.on('pageerror', (e) => errors.push(`${site}: ${e.message}`));
    p.on('console', (m) => { if (m.type() === 'error') errors.push(`${site}: ${m.text()}`); });
    await p.goto(`${url}?test&mute&graphics=low&seed=3&site=${site}`);
    const up = await p.waitForFunction(() => window.__game?.draws() > 10 && window.__game.monsters().length > 0, null, { timeout: 30000 }).then(() => true, () => false);
    ok(up, `${site} loads, with a monster in it`);
    await p.close();
  }

  // A whole job, by keyboard: contract, van, loot, locker, van, home.
  const job = await browser.newPage({ viewport: { width: 640, height: 360 } });
  job.on('pageerror', (e) => errors.push(`job: ${e.message}`));
  job.on('console', (m) => { if (m.type() === 'error') errors.push(`job: ${m.text()}`); });
  await job.goto(`${url}?test&mute&graphics=low`);
  await job.waitForFunction(() => window.__game, null, { timeout: 30000 });
  // Stands at `from`, looks at `at`, waits for the prompt and presses E.
  const press = async (from, at, want) => {
    await job.evaluate(([f, a]) => { const g = window.__game; g.teleport(...f); const s = g.state(); g.look(Math.atan2(-(a[0] - f[0]), -(a[2] - f[2])) - s.yaw, Math.atan2(a[1] - f[1] - 1.45, Math.hypot(a[0] - f[0], a[2] - f[2])) - s.pitch); }, [from, at]);
    const seen = await job.waitForFunction((w) => window.__game.target?.id.startsWith(w) && document.getElementById('prompt').textContent.startsWith('[E]'), want, { timeout: 5000 }).then(() => true, () => false);
    await job.keyboard.press('KeyE');
    return seen;
  };
  ok(await press([0, 0, -4], [0, 1.6, -5.28], 'contract'), 'the contract board offers a contract');
  await job.waitForFunction(() => window.__game.view().chosen === 1, null, { timeout: 5000 });
  await press([3.9, 0, 1.4], [3.9, 1.3, 2.84], 'go');
  const drove = await job.waitForFunction(() => window.__game.view().stage.kind === 'site' && !window.__game.busy && window.__game.scene, null, { timeout: 30000 }).then(() => true, () => false);
  ok(drove, 'the van drives to the job');
  const plan = await job.evaluate(() => {
    const g = window.__game, j = g.session.job, l = g.level.lockers[0], it = j.view.items[0];
    j.monsters.length = 0;
    Object.assign(it, { x: l.front[0], y: 0, z: l.front[2], value: 99999 }); j.touch(); // something precious in front of a locker
    const out = (k) => [l.front[0] + l.face[0] * k, 0, l.front[2] + l.face[1] * k];
    return { stand: out(0.35), item: [l.front[0], 0.15, l.front[2]], locker: [l.pos[0] + l.face[0] * 0.3, 1.3, l.pos[2] + l.face[1] * 0.3], van: g.level.van };
  });
  await press([plan.stand[0], 0, plan.stand[2]], plan.item, 'item');
  ok(await job.waitForFunction(() => /CARRYING/.test(document.getElementById('hud-load').textContent), null, { timeout: 5000 }).then(() => true, () => false), 'E picks things up');
  await press(plan.stand, plan.locker, 'hide');
  ok(await job.waitForFunction(() => window.__game.state().hide === 0 && !document.getElementById('slats').hidden, null, { timeout: 5000 }).then(() => true, () => false), 'E hides you in a locker');
  await job.keyboard.press('KeyE');
  await job.waitForFunction(() => window.__game.state().hide < 0, null, { timeout: 5000 });
  const by = (p) => [p[0], 0, p[2] - 1.2];
  await press(by(plan.van.hopper), plan.van.hopper, 'bank');
  await job.waitForFunction(() => window.__game.view().site.banked > 0, null, { timeout: 5000 });
  await press(by(plan.van.lever), plan.van.lever, 'leave');
  const paid = await job.waitForFunction(() => window.__game.view().stage.kind === 'hq' && window.__game.view().money > 0 && !window.__game.busy, null, { timeout: 30000 }).then(() => true, () => false);
  ok(paid, 'loading the van and driving home pays');
  await job.close();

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
