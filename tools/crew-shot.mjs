// Two real browsers in one crew, headless: checks that they see each other, and takes
// pictures of Podge in several poses. Starts its own server and closes everything.
//   node tools/crew-shot.mjs            -> review/crew-*.png
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { startServer } from '../server/index.js';

const fails = [], ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); if (!c) fails.push(m); };
const game = await startServer({ port: 0, log: () => {} });
process.env.VITE_SERVER_URL = `http://localhost:${game.port}`;
const web = await createServer({ server: { port: 8798, strictPort: false, hmr: false, watch: null }, logLevel: 'error' });
await web.listen();
const url = web.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
mkdirSync('review', { recursive: true });
try {
  const errors = [], open = async (name, color, query) => {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.addInitScript(([n, c]) => { localStorage.setItem('paremoval.name', n); localStorage.setItem('paremoval.outfit', JSON.stringify({ color: c, hat: c ? 1 : 2, face: c ? 0 : 1, hair: 0 })); }, [name, color]);
    await page.goto(`${url}?test&mute&${query}`);
    await page.waitForFunction(() => window.__game, null, { timeout: 30000 });
    return page;
  };
  const a = await open('David', 0, 'host&seed=7&site=house'), code = await a.evaluate(() => window.__game.session.code);
  const b = await open('Arlo', 1, `join=${code}`);
  await a.waitForFunction(() => window.__game.session.others().length === 1, null, { timeout: 5000 });
  await b.waitForFunction(() => window.__game.session.others().length === 1, null, { timeout: 5000 });
  ok(true, `both joined crew ${code} and see each other`);

  // David steps back and looks at Arlo, who walks out in front and turns round.
  const press = async (page, keys, ms) => { for (const k of keys) await page.keyboard.down(k); await page.waitForTimeout(ms); for (const k of [...keys].reverse()) await page.keyboard.up(k); };
  const face = (page) => page.evaluate(() => { // look straight at the other one
    const g = window.__game, o = g.session.others()[0].state, s = g.state();
    const yaw = Math.atan2(-(o.x - s.x), -(o.z - s.z)), up = Math.atan2(o.y + 0.75 - s.y - 1.45, Math.hypot(o.x - s.x, o.z - s.z));
    g.look(yaw - s.yaw, up - s.pitch);
  });
  const shot = async (name) => { await face(a); await a.waitForTimeout(140); await a.screenshot({ path: `review/crew-${name}.png` }); };
  await press(b, ['KeyW'], 620);
  await face(b); await b.waitForTimeout(400);
  await b.evaluate(() => window.__game.look(0.35, 0.1)); // torch just past David, so he isn't blinded
  await b.waitForTimeout(500);
  await shot('stand');
  await b.keyboard.down('KeyC'); await b.waitForTimeout(500); await shot('crouch'); await b.keyboard.up('KeyC'); await b.waitForTimeout(400);
  await b.keyboard.press('Space'); await b.waitForTimeout(330); await a.screenshot({ path: 'review/crew-jump.png' }); await b.waitForTimeout(700);
  await b.evaluate(() => { const g = window.__game; g.look(Math.PI / 2 - g.state().yaw, 0); });
  await press(b, ['KeyW'], 500); await b.evaluate(() => { const g = window.__game; g.look(-Math.PI / 2 - g.state().yaw, 0); });
  await b.keyboard.down('ShiftLeft'); await b.keyboard.down('KeyW'); await b.waitForTimeout(420);
  await shot('run');
  await b.keyboard.down('KeyC'); await b.waitForTimeout(160); await shot('slide');
  for (const k of ['KeyC', 'KeyW', 'ShiftLeft']) await b.keyboard.up(k);
  await b.waitForTimeout(900);
  await a.keyboard.press('KeyF'); await shot('their-light'); await a.keyboard.press('KeyF');

  await b.mouse.down(); await b.waitForTimeout(300); await shot('zap');
  ok(await a.waitForFunction(() => window.__game.session.others()[0].state.zapping, null, { timeout: 3000 }).then(() => true, () => false), 'David sees Arlo fire the zapper');
  await b.mouse.up();
  ok(await a.evaluate(() => window.__game.view().crew[window.__game.session.others()[0].id].outfit.hat === 1), 'David sees what Arlo wears');

  const [sa, sb] = [await a.evaluate(() => window.__game.state()), await b.evaluate(() => window.__game.session.others()[0].state)];
  ok(Math.hypot(sa.x - sb.x, sa.z - sb.z) < 0.1, 'Arlo sees David where David is');
  await b.close();
  await a.waitForFunction(() => window.__game.session.others().length === 0, null, { timeout: 5000 });
  ok(true, 'a closed tab disappears');
  ok(!errors.length, `no errors in the console${errors.length ? ': ' + [...new Set(errors)].slice(0, 3).join(' | ') : ''}`);
} catch (e) { ok(false, `crashed: ${e.message}`); } finally {
  await browser.close(); await web.close(); await game.close();
}
process.exit(fails.length ? 1 : 0);
