// Headquarters and locked rooms with two real browsers on a real server, headless: sitting next to
// each other, an errand taken at the screen, a hall pass spent. Checks, and pictures of it.
//   node tools/crew-hq.mjs            -> review/crewhq-*.png
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { startServer } from '../server/index.js';
import { generateLevel } from '../shared/levels/generate.js';

const fails = [], ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); if (!c) fails.push(m); };
const game = await startServer({ port: 0, log: () => {} }); process.env.VITE_SERVER_URL = `http://localhost:${game.port}`;
const web = await createServer({ server: { port: Number(process.env.PORT) || 8798, strictPort: false, hmr: false, watch: null }, logLevel: 'error' }); await web.listen();
const url = web.resolvedUrls.local[0], browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }); mkdirSync('review', { recursive: true });
try {
  const errors = [], open = async (name, color, query) => {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.addInitScript(([n, c]) => { localStorage.setItem('paremoval.name', n); localStorage.setItem('paremoval.outfit', JSON.stringify({ color: c, hat: c ? 1 : 0 })); }, [name, color]);
    await page.goto(`${url}?test&mute&${query}`); await page.waitForFunction(() => window.__game && !window.__game.busy, null, { timeout: 90000 }); return page;
  };
  const crew = async (query) => { const a = await open('David', 0, `host&${query}`), code = await a.evaluate(() => window.__game.session.code), b = await open('Arlo', 1, `join=${code}`); await a.waitForFunction(() => window.__game.session.others().length === 1, null, { timeout: 5000 }); return { a, b, job: game.rooms.get(code).job }; };
  // The server's word is law: put somebody down there, and look at a point from here.
  const put = async (job, page, x, z, at) => { const id = await page.evaluate(() => window.__game.session.you), p = job.sim.players.get(id); Object.assign(p.pos, { x, y: 0.02, z }); await page.waitForTimeout(500); await look(page, at); await page.waitForTimeout(250); };
  const look = (page, [x, y, z]) => page.evaluate(([x, y, z]) => { const g = window.__game, s = g.state(), eye = g.camera.position.y; g.look(Math.atan2(-(x - s.x), -(z - s.z)) - s.yaw, Math.atan2(y - eye, Math.hypot(x - s.x, z - s.z)) - s.pitch); }, [x, y, z]);
  const seat = (page) => page.evaluate(() => window.__game.state().ride?.kind === 'seat');
  {
    const { a, b, job } = await crew('level=hq'), [, left, right] = job.sim.level.chairs;
    await put(job, b, -5.95, left.pos[2], [left.pos[0], 0.48, left.pos[2]]); await b.keyboard.press('KeyE'); await b.waitForTimeout(900); ok(await seat(b), 'Arlo sits down');
    ok(await a.evaluate(() => window.__game.session.others()[0].state.seated), 'and David sees him sit');
    await put(job, a, -4.7, 3.0, [left.pos[0], 0.75, left.pos[2]]); await a.screenshot({ path: 'review/crewhq-seated.png' }); await b.screenshot({ path: 'review/crewhq-view.png' });
    await put(job, a, -5.95, left.pos[2] - 0.4, [left.pos[0], 0.48, left.pos[2]]); ok(await a.evaluate(() => !window.__game.target?.id.startsWith('sit:1') || !window.__game.target.able), 'his seat is taken');
    await put(job, a, -5.95, right.pos[2], [right.pos[0], 0.48, right.pos[2]]); await a.keyboard.press('KeyE'); await a.waitForTimeout(900); ok(await seat(a), 'the one beside him is not'); await look(a, [left.pos[0] + 0.5, 0.8, left.pos[2]]); await a.waitForTimeout(400); await a.screenshot({ path: 'review/crewhq-beside.png' });
    await b.keyboard.down('KeyW'); await b.waitForTimeout(400); await b.keyboard.up('KeyW'); ok(!(await seat(b)), 'walking gets him up');
    // The errand, by its buttons.
    await a.keyboard.press('Space'); await a.waitForTimeout(400); await put(job, a, 5.4, -3.6, [6, 1.25, -5]); await a.keyboard.press('KeyE'); await a.waitForTimeout(500);
    for (let i = 0; i < 30 && !(await a.locator('.answer.good').count()); i++) { await a.locator('.talk').click({ position: { x: 60, y: 60 } }); await a.waitForTimeout(120); }
    await a.locator('.talk').click({ position: { x: 60, y: 60 } }); await a.waitForTimeout(500); await a.screenshot({ path: 'review/crewhq-talk.png' }); await a.locator('.answer.good').click(); await a.waitForTimeout(500);
    ok(job.view.passes === 1 && job.view.errands.hatch.state === 'taken', 'clicking through a talk with Miss Hatch: a pass, and an errand'); ok(await b.evaluate(() => { const v = window.__game.view(); return v.passes === 1 && v.errands.hatch.state === 'taken' && v.questsDone === 0; }), 'and Arlo has them too');
    await a.context().close(); await b.context().close();
  }
  {
    let seed = 1; while (!generateLevel(seed, 'hospital').secret) seed++;
    const { a, b, job } = await crew(`seed=${seed}&site=hospital&relic=none`), s = job.sim.level.secret, [x, , z] = s.door, [fx, fz] = s.face; job.monsters.length = 0; await a.waitForFunction(() => window.__game.view().site.lift.phase === 'open', null, { timeout: 20000 });
    ok(await b.evaluate(() => window.__game.session.sim.locked), 'the door is shut for Arlo');
    await put(job, a, x - fx * 1.3, z - fz * 1.3, s.reader); await a.keyboard.press('KeyE'); await a.waitForTimeout(300); ok(job.view.site.secret === 'shut', 'no pass, no entry'); await a.screenshot({ path: 'review/crewhq-locked.png' });
    job.view.passes = 1; job.touch(); await a.waitForTimeout(300); await a.keyboard.press('KeyE'); await a.waitForTimeout(1500); ok(job.view.site.secret === 'open' && job.view.passes === 0, 'a pass opens it'); ok(await b.evaluate(() => !window.__game.session.sim.locked), 'for Arlo too');
    await put(job, b, x - fx * 0.8, z - fz * 0.8, [x + fx * 3, 1.3, z + fz * 3]); await b.keyboard.down('KeyW'); await b.waitForTimeout(700); await b.keyboard.up('KeyW'); await b.waitForTimeout(300);
    ok(await b.evaluate(([x, z, fx, fz]) => { const p = window.__game.state(); return (p.x - x) * fx + (p.z - z) * fz > 0.3; }, [x, z, fx, fz]), 'and he walks in'); await b.screenshot({ path: 'review/crewhq-inside.png' });
  }
  ok(!errors.length, `no errors ${errors.slice(0, 3).join(' | ')}`);
} finally { await browser.close(); await web.close(); await game.close?.(); }
console.log(fails.length ? `${fails.length} failed` : 'all fine'); process.exit(fails.length ? 1 : 0);
