// Two real browsers in one crew, headless: checks that they see each other, and takes
// pictures of the crew in several poses. Starts its own server and closes everything.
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
    await page.addInitScript(([n, c]) => { localStorage.setItem('paremoval.name', n); localStorage.setItem('paremoval.outfit', JSON.stringify({ color: c, hat: c ? 1 : 0 })); }, [name, color]);
    await page.goto(`${url}?test&mute&${query}`);
    await page.waitForFunction(() => window.__game && !window.__game.busy, null, { timeout: 90000 });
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
  const early = game.rooms.get(code).job, trolley = early.view.cart; early.view.cart = null; early.touch(); // out of the picture for now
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

  await b.mouse.down(); await b.waitForTimeout(300); await shot('zap');
  ok(await a.waitForFunction(() => window.__game.session.others()[0].state.zapping, null, { timeout: 3000 }).then(() => true, () => false), 'David sees Arlo fire');
  await b.mouse.up();
  // Every kind of weapon in Arlo's hands, at work.
  { const { job } = game.rooms.get(code), who = [...job.sim.players.keys()][1], hold = async (kind) => { job.sim.players.get(who).battery = 100; job.sim.players.get(who).rest = 0; job.view.crew[who].bag = [kind, null, null, null, null]; job.touch(); Object.assign(job.sim.players.get(who).pos, { x: 0.2, y: 0, z: -1.7 }); await b.waitForTimeout(300); await face(b); await b.evaluate(() => { const g = window.__game; g.look(-1.15, -g.state().pitch); }); await b.waitForTimeout(500); };
    for (const kind of (process.env.ARMS || 'smg,rifle,shotgun,deagle,sniper,minigun,staff,bone,nail,launcher,horn,borer').split(',')) {
      await hold(kind); await shot(`arm-${kind}`);
      if (['minigun', 'staff', 'horn'].includes(kind)) { await b.mouse.down(); await b.waitForTimeout(kind === 'minigun' ? 1100 : 60); await a.waitForTimeout(90); await a.screenshot({ path: `review/crew-fire-${kind}.png` }); await b.mouse.up(); }
    }
    await hold('mask'); await b.mouse.down(); await b.waitForTimeout(200); await b.mouse.up(); await b.waitForTimeout(500); await shot('masked'); await b.screenshot({ path: 'review/crew-masked-own.png' });
    await b.mouse.down(); await b.waitForTimeout(200); await b.mouse.up(); await hold('pistol');
  }
  ok(await a.evaluate(() => window.__game.view().crew[window.__game.session.others()[0].id].outfit.hat === 1), 'David sees what Arlo wears');

  // Arlo holds something, then pushes the cart. David sees both. (The test reaches into the server to lay it at Arlo's feet.)
  const { job } = game.rooms.get(code), arlo = [...job.sim.players.keys()][1], p = job.sim.players.get(arlo), it = job.view.items.find((i) => i.value && !i.by);
  const lookAt = (x, y, z) => b.evaluate(([x, y, z]) => { const s = window.__game.state(); window.__game.look(Math.atan2(-(x - s.x), -(z - s.z)) - s.yaw, Math.atan2(y - s.y - 1.45, Math.hypot(x - s.x, z - s.z)) - s.pitch); }, [x, y, z]);
  Object.assign(p.pos, { x: 0.3, y: 0, z: -1.6 }); Object.assign(it, { x: 0.3, y: 0, z: -2.5 }); Object.assign([...job.sim.players.values()][0].pos, { x: 0, y: 0, z: 0.1 }); job.touch();
  await b.waitForTimeout(500); await lookAt(0.3, 0.15, -2.5); await b.waitForTimeout(400);
  await b.keyboard.press('KeyE'); await b.waitForTimeout(300);
  await b.evaluate(() => { const g = window.__game, o = g.session.others()[0].state, s = g.state(); g.look(Math.atan2(-(o.x - s.x), -(o.z - s.z)) - s.yaw + 0.6, -0.05 - s.pitch); }); await b.waitForTimeout(700); await shot('carry');
  ok(await a.waitForFunction((id) => window.__game.view().items.find((i) => i.id === id).by, it.id, { timeout: 3000 }).then(() => true, () => false), 'David sees what Arlo holds');
  await b.keyboard.press('KeyQ'); early.view.cart = trolley; early.touch(); await b.waitForTimeout(200);
  const c = job.view.cart; Object.assign(p.pos, { x: c.x + Math.sin(c.yaw) * 1.2, y: 0, z: c.z + Math.cos(c.yaw) * 1.2 });
  await b.waitForTimeout(500); await lookAt(c.x, 0.8, c.z); await b.waitForTimeout(200); await b.keyboard.press('KeyE'); await b.waitForTimeout(400);
  await press(b, ['KeyW'], 900); await shot('cart'); await a.waitForTimeout(600); // until it stops rolling
  const seen = await a.evaluate(() => { const c = window.__game.view().cart; return [c.x, c.z, c.by]; });
  ok(seen[2] === arlo && Math.hypot(seen[0] - c.x, seen[1] - c.z) < 0.1, `David sees Arlo push the cart (${Math.hypot(seen[0] - c.x, seen[1] - c.z).toFixed(2)} m out)`);
  await b.keyboard.press('KeyE'); await b.waitForTimeout(300);

  // David picks Arlo up and throws them.
  const david = [...job.sim.players.keys()][0], d = job.sim.players.get(david); early.view.cart = null; early.touch();
  Object.assign(d.pos, { x: 0, y: 0, z: 0.1 }); Object.assign(p.pos, { x: 0, y: 0, z: -1.5 }); await a.waitForTimeout(600); await face(a); await a.waitForTimeout(300);
  await a.screenshot({ path: 'review/crew-lift-0.png' });
  await a.keyboard.press('KeyE'); await a.waitForTimeout(700);
  ok(d.carries === arlo, 'E picks a friend up');
  await a.evaluate(() => window.__game.look(0, -window.__game.state().pitch - 0.05)); await b.evaluate(() => window.__game.look(Math.PI - window.__game.state().yaw, 0)); await a.waitForTimeout(500);
  await a.screenshot({ path: 'review/crew-lift-1.png' }); await b.screenshot({ path: 'review/crew-lift-2.png' });
  await a.keyboard.down('KeyQ'); await a.waitForTimeout(900); await a.screenshot({ path: 'review/crew-lift-3.png' }); await a.keyboard.up('KeyQ'); await a.waitForTimeout(180);
  await a.screenshot({ path: 'review/crew-lift-4.png' }); await a.waitForTimeout(1500); await a.screenshot({ path: 'review/crew-lift-5.png' });
  ok(!d.carries && Math.hypot(p.pos.x - d.pos.x, p.pos.z - d.pos.z) > 2.5, `and Q throws them (${Math.hypot(p.pos.x - d.pos.x, p.pos.z - d.pos.z).toFixed(1)} m away)`);
  early.view.cart = trolley; early.touch(); await face(a); await a.waitForTimeout(300);

  // Smooth to look at: film Arlo running, tucking in and standing up, frame by frame, on David's screen.
  Object.assign(p.pos, { x: 0.3, y: 0, z: -1.6 }); await b.waitForTimeout(500);
  await b.evaluate(() => { const g = window.__game; g.look(Math.PI / 2 - g.state().yaw, -g.state().pitch); });
  const film = a.evaluate((id) => new Promise((done) => { const man = window.__game.crew.men.get(id), log = [], end = performance.now() + 2600; const tick = () => { log.push([performance.now(), man.eyeHeight, man.root.position.x, man.root.position.z]); if (performance.now() < end) requestAnimationFrame(tick); else done(log); }; tick(); }), arlo);
  await b.keyboard.down('KeyA'); await b.waitForTimeout(350); await b.keyboard.up('KeyA'); await b.keyboard.down('KeyD'); await b.keyboard.down('KeyC'); await b.waitForTimeout(800); await b.keyboard.up('KeyC'); await b.keyboard.up('KeyD');
  const frames = await film; let jump = 0, drop = 0;
  for (let i = 1; i < frames.length; i++) { const dt = Math.max(1 / 120, (frames[i][0] - frames[i - 1][0]) / 1000); jump = Math.max(jump, Math.hypot(frames[i][2] - frames[i - 1][2], frames[i][3] - frames[i - 1][3]) / dt); drop = Math.max(drop, Math.abs(frames[i][1] - frames[i - 1][1]) / dt); }
  const tall = Math.max(...frames.map((f) => f[1])), small = Math.min(...frames.map((f) => f[1]));
  ok(small < 0.5 && tall > 1.3, `Arlo tucks right in (helmet from ${tall.toFixed(2)} to ${small.toFixed(2)} m)`);
  ok(jump < 13 && drop < 18, `and moves without jumps (fastest ${jump.toFixed(1)} m/s along, ${drop.toFixed(1)} m/s down, ${frames.length} frames)`);

  // Hurt, then knocked out.
  job.mood.calm = 0; const beast = job.monsters[0]; Object.assign(p.pos, { x: 0.3, y: 0, z: -2.2 }); Object.assign(beast, { x: 0.3, z: -3.4 }); await b.waitForTimeout(400); await face(b);
  job.hit(arlo, 10, beast); await a.waitForTimeout(260); await shot('hurt');
  ok(await a.evaluate((id) => window.__game.crew.men.get(id).face.mood === 'hurt', arlo), 'the face shows it when Arlo is hit');
  job.hit(arlo, 500, beast); await a.waitForTimeout(1100); await shot('out'); await a.screenshot({ path: 'review/crew-out-close.png', clip: { x: 480, y: 180, width: 420, height: 260 } });
  ok(await a.evaluate((id) => window.__game.crew.men.get(id).face.mood === 'out', arlo), 'and when knocked out');
  await b.waitForTimeout(3500);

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
