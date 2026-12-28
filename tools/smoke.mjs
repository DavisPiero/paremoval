// Smoke test: starts the dev server, opens the game in headless Chromium
// (no window, muted), walks, jumps, crouches, slides, climbs a ledge and pushes a door
// in the test yard, loads one of each kind of place, then plays a job from headquarters
// (three stations, van, elevator, beam, locker, trap, cart, lever, home), checks for errors and saves a screenshot.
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
  await page.waitForFunction(() => window.__game && !window.__game.busy, null, { timeout: 90000 });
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

  // Emotes: B opens the wheel, letting go does it, the camera goes outside, walking ends it and gives your view back.
  await page.waitForTimeout(500);
  const facing = await page.evaluate(() => window.__game.state().yaw);
  await page.keyboard.down('KeyB'); const soon = (f) => page.waitForFunction(f, null, { timeout: 8000 }).then(() => true, () => false); // however slow the pictures come
  const wheel = await soon(() => !document.getElementById('emotes').hidden); await page.evaluate(() => { window.__game.input.wheel.y = -60; }); await page.waitForTimeout(250); await page.keyboard.up('KeyB');
  const dances = await soon(() => window.__game.state().emote === 1 && window.__game.selfie.far > 1 && window.__game.place.double.man.root.visible);
  ok(wheel && dances, `B opens the wheel, and you see yourself dance (${wheel}, ${await page.evaluate(() => JSON.stringify([window.__game.state().emote, window.__game.selfie.far, window.__game.place.double.man.root.visible]))})`);
  await page.evaluate(() => window.__game.look(1, 0)); await page.waitForTimeout(100);
  await page.keyboard.down('KeyW'); await page.waitForFunction(() => !window.__game.state().emote, null, { timeout: 3000 }).catch(() => {}); await page.keyboard.up('KeyW');
  await page.waitForFunction(() => !window.__game.state().emote && !window.__game.selfie.k, null, { timeout: 3000 }).catch(() => {}); // however slow the pictures come
  const ended = await page.evaluate(() => { const g = window.__game, s = g.state(); return { emote: s.emote, out: g.selfie.k, seen: g.place.double.man.root.visible, yaw: s.yaw }; });
  ok(!ended.emote && !ended.out && !ended.seen && Math.abs(ended.yaw - facing) < 0.01, `walking ends it, and you look where you looked before (${JSON.stringify(ended)}, before ${facing.toFixed(2)})`);

  await page.keyboard.down('KeyC');
  await page.keyboard.up('KeyC');

  // Mantle: the 1.6 m ledge in the yard needs Space twice.
  const climb = async (twice) => {
    await page.evaluate(() => { const g = window.__game; g.teleport(-2, 0, 11.2); g.look(Math.PI - g.state().yaw, 0); });
    await page.waitForTimeout(200);
    await page.keyboard.press('Space');
    if (twice) { await page.waitForTimeout(220); await page.keyboard.press('Space'); }
    await page.waitForTimeout(900); await page.waitForFunction(() => { const s = window.__game.session; return s.sim.players.get(s.me).grounded; }, null, { timeout: 5000 }).catch(() => {}); // a busy computer is still in the air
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
  await page.waitForFunction(() => window.__game && !window.__game.busy, null, { timeout: 90000 });
  await page.waitForTimeout(1500);
  const b0 = await page.evaluate(() => window.__game.state());
  await page.keyboard.down('KeyW');
  await page.waitForFunction((b) => Math.hypot(window.__game.state().x - b.x, window.__game.state().z - b.z) > 1, b0, { timeout: 8000 }).catch(() => {});
  await page.keyboard.up('KeyW');
  const b1 = await page.evaluate(() => window.__game.state());
  ok(Math.hypot(b1.x - b0.x, b1.z - b0.z) > 1 && Math.abs(b1.y) < 0.1, 'walks inside generated building no. 7');
  // The suit lamp can never be off out in the open, and comes back after a locker.
  const lamp = () => page.evaluate(() => window.__game.place.hands.on);
  const aside = await page.evaluate(() => { const g = window.__game, s = g.state(), k = g.level.lockers[0]; g.teleport(k.pos[0] + k.face[0] * 1.1, 0, k.pos[2] + k.face[1] * 1.1); const p = g.session.sim.players.get(g.session.me).pos; g.look(Math.atan2(-(k.pos[0] - p.x), -(k.pos[2] - p.z)) - s.yaw, -0.1 - s.pitch); return [s.x, s.y, s.z, s.yaw]; });
  await page.waitForTimeout(500);
  const lit = await lamp();
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__game.state().hide >= 0 && !window.__game.place.hands.on, null, { timeout: 5000 }).catch(() => {});
  const inside = await page.evaluate(() => window.__game.state().hide >= 0);
  await page.waitForTimeout(1500);
  await page.keyboard.press('KeyE');
  const back = await page.waitForFunction(() => window.__game.state().hide < 0 && window.__game.place.hands.on, null, { timeout: 5000 }).then(() => true, () => false);
  ok(lit && inside && back, 'the suit lamp is on, and on again after a locker');
  await page.evaluate(([x, y, z, yaw]) => { const g = window.__game; g.teleport(x, y, z); g.look(yaw - g.state().yaw, 0); }, aside);
  await page.waitForTimeout(300);

  mkdirSync('review', { recursive: true });
  await page.screenshot({ path: 'review/smoke.png' });
  await page.close(); // software drawing is slow: one game at a time

  // Every kind of place loads and draws.
  for (const site of ['hospital', 'construction', 'tunnel', 'arcade', 'theatre', 'museum', 'graveyard', 'fair', 'snow', 'ship', 'underworld']) {
    const p = await browser.newPage({ viewport: { width: 640, height: 360 } });
    p.on('pageerror', (e) => errors.push(`${site}: ${e.message}`));
    p.on('console', (m) => { if (m.type() === 'error') errors.push(`${site}: ${m.text()}`); });
    await p.goto(`${url}?test&mute&graphics=low&seed=3&site=${site}`);
    const up = await p.waitForFunction(() => window.__game && !window.__game.busy && window.__game.draws() > 10 && window.__game.monsters().length > 0, null, { timeout: 90000 }).then(() => true, () => false);
    ok(up, `${site} loads, with a monster in it`);
    await p.close();
  }

  // A whole job, by keyboard: the stations, the van, the elevator, and everything down there.
  const job = await browser.newPage({ viewport: { width: 640, height: 360 } });
  job.on('pageerror', (e) => errors.push(`job: ${e.message}`));
  job.on('console', (m) => { if (m.type() === 'error') errors.push(`job: ${m.text()}`); });
  await job.goto(`${url}?test&mute&graphics=low`);
  await job.waitForFunction(() => window.__game && !window.__game.busy, null, { timeout: 90000 });
  // Stands at `from`, looks at `at`, waits for that prompt, and presses E.
  const is = (fn, arg, ms = 6000) => job.waitForFunction(fn, arg, { timeout: ms }).then(() => true, () => false);
  const press = async (from, at, want, key = 'KeyE') => {
    await job.waitForTimeout(250); // the last look has to have been played first
    await job.evaluate(([f, a]) => { const g = window.__game; g.teleport(...f); const s = g.state(); g.look(Math.atan2(-(a[0] - f[0]), -(a[2] - f[2])) - s.yaw, Math.atan2(a[1] - f[1] - 1.45, Math.hypot(a[0] - f[0], a[2] - f[2])) - s.pitch); }, [from, at]);
    await job.waitForTimeout(150);
    const seen = await is((w) => window.__game.target?.id.startsWith(w) && window.__game.target.able, want);
    await job.keyboard.press(key);
    return seen;
  };
  const closed = () => is(() => !window.__game.station && document.getElementById('station').hidden);
  await press([0, 0, -4], [0, 1.75, -5.8], 'open:board');
  ok(await is(() => window.__game.station === 'board' && document.querySelector('#station .back')), 'E at the board opens the contracts');
  await job.keyboard.press('Digit2');
  ok(await is(() => window.__game.view().chosen === 1), '2 takes the second contract');
  await job.keyboard.press('KeyE');
  ok(await closed(), 'E closes it again');
  await job.evaluate(() => { const j = window.__game.session.job; j.money = j.view.money = 2000; j.touch(); });
  await press([-4.2, 0, -0.2], [-5.6, 1.2, -0.2], 'open:shop');
  await is(() => window.__game.station === 'shop' && document.querySelector('#station .buy'));
  await job.locator('#station .buy').click();
  ok(await is(() => window.__game.view().guns.includes('smg') && window.__game.view().money === 1100), 'the shop sells an SMG');
  await job.locator('#station .tab').nth(1).click();
  await is(() => /[Bb]attery/.test(document.querySelector('#station .plate:not(.tab)')?.textContent || document.querySelector('#station').textContent));
  await job.locator('#station .buy').click();
  ok(await is(() => window.__game.view().up.battery === 1 && window.__game.view().money < 1100), 'and a battery');
  await job.keyboard.press('KeyE'); await closed();
  await press([11.8, 0, 0], [13.28, 1.3, 0], 'open:locker');
  await is(() => window.__game.station === 'locker' && document.querySelectorAll('#station .tile').length === 8);
  await job.locator('#station .tile').nth(3).click();
  await job.locator('#station .tab').nth(1).click();
  await is(() => /Antenna/.test(document.querySelector('#station .tile').textContent));
  await job.locator('#station .tile').nth(5).click();
  ok(await is(() => { const o = window.__game.view().crew.me.outfit; return o.color === 3 && o.hat === 5; }), 'the locker changes suit and hat');
  const duck = job.locator('#station .tile', { hasText: 'Rubber duck' }); await duck.click();
  ok(await is(() => /Finish a quest/.test(document.querySelector('#station .how').textContent)) && await job.evaluate(() => window.__game.view().crew.me.outfit.hat === 5), 'a hat that is not earned says how, and stays there');
  await job.evaluate(() => { window.__game.view().questsDone = (window.__game.view().questsDone || 0) + 1; }); await is(() => !/locked/.test([...document.querySelectorAll('#station .tile')].find((t) => /Rubber duck/.test(t.textContent)).className)); await duck.click();
  ok(await is(() => window.__game.view().crew.me.outfit.hat === 19 && /Rubber duck/.test(document.querySelector('#toast').textContent)), 'a quest earns the duck');
  const packed = () => job.evaluate(() => (window.__game.view().crew.me.load || []).includes('smg'));
  await job.locator('#station .tab').nth(2).click(); await job.waitForTimeout(300);
  const was = await packed(); await job.locator('#station .tile', { hasText: 'SMG' }).click(); await job.waitForTimeout(300);
  ok(was !== await packed(), 'and packs or leaves a weapon');
  if (!await packed()) { await job.locator('#station .tile', { hasText: 'SMG' }).click(); await job.waitForTimeout(300); }
  await job.locator('#station .tab', { hasText: 'Emotes' }).click(); await is(() => document.querySelectorAll('#station .tile.shut').length === 4);
  await job.locator('#station .tile', { hasText: 'Wave' }).click(); await job.locator('#station .tile', { hasText: 'Payday' }).click();
  ok(await is(() => window.__game.place.hq.emote === 9 && !JSON.parse(localStorage.getItem('paremoval.career')).wheel.includes('wave') && !JSON.parse(localStorage.getItem('paremoval.career')).wheel.includes('payday')), 'and takes an emote off the wheel; one you have not earned is only shown');
  await job.locator('#station .back').click();
  ok(await closed(), 'the back button closes it');
  await press([4.9, 0, 2.15], [6.95, 1.25, 2.15], 'open:norm'); await is(() => window.__game.station);
  for (let i = 0; i < 40 && await job.evaluate(() => !!window.__game.station); i++) { await job.keyboard.press('KeyE'); await job.waitForTimeout(80); }
  ok(await is(() => window.__game.view().errands.norm.state === 'taken' && !window.__game.station && document.getElementById('hud-errand').textContent), 'E alone gets you through a talk with Norm, and an errand');
  await press([-4.6, 0, 3.95], [-4.6, 0.48, 5.12], 'sit');
  ok(await is(() => window.__game.state().ride?.kind === 'seat'), 'E sits you down'); await job.keyboard.press('Space');
  ok(await is(() => !window.__game.state().ride), 'and Space gets you up');

  // The training room: through the door, round the loop on nothing but input commands, then the cardboard.
  ok(await job.evaluate(async (bot) => {
    const { trainingStep } = await import(bot), g = window.__game, { input } = g, real = input.sample, memory = {}, seen = new Set(); g.teleport(-6.6, 0, -4.6); let end;
    const done = new Promise((k) => { end = k; }); setTimeout(() => end(false), 90000); let press = false;
    input.sample = function (...a) { const cmd = real.apply(this, a), s = g.session.sim.playerState(g.session.me); seen.add(s.mode); if (s.hop) seen.add('hop'); const c = s.x > -8.6 && !memory.leg ? { yaw: Math.PI / 2, pitch: 0, forward: 1 } : trainingStep(s, memory); if (!c) { end(true); return cmd; } this.yaw = c.yaw; this.pitch = 0; return Object.assign(cmd, { forward: 0, crouch: false, jump: false, sprint: false }, c); };
    const got = await done; input.sample = real; return got && memory.leg === 'finish' && seen.has('slide') && seen.has('hop');
  }, `/@fs${new URL('./training-bot.mjs', import.meta.url).pathname}`), 'the loop in the training room can be run with real inputs, a wall hop included');
  await job.keyboard.press('Digit1'); await job.waitForTimeout(300);
  await press([-11.3, 0, -0.5], [-17.4, 1.2, -0.5], '', 'KeyZ'); await job.mouse.down(); ok(await is(() => window.__game.view().range[0] === -1), 'a shot knocks a cardboard monster over'); await job.mouse.up();
  ok(await is(() => window.__game.view().range[0] === 0, null, 15000), 'and it stands up again');

  await press([3.9, 0, 4.7], [3.9, 1.4, 6.33], 'go');
  ok(await is(() => window.__game.view().stage.kind === 'site' && !window.__game.busy, null, 30000), 'the van drives to the job');
  ok(await is(() => window.__game.view().site.lift.phase === 'open'), 'the elevator comes down and opens');
  ok(await is(() => window.__game.view().crew.me.bag.includes('smg')), 'the SMG came along');
  await job.keyboard.press('Digit2'); await job.waitForTimeout(500); await job.mouse.down();
  ok(await is(() => window.__game.state().arm === 'smg' && window.__game.state().battery < 147), 'and 2 takes it in hand, and it fires');
  await job.mouse.up(); await job.mouse.down({ button: 'right' });
  ok(await is(() => window.__game.state().aimed && document.getElementById('crosshair').classList.contains('aim')), 'the right mouse button aims');
  await job.mouse.up({ button: 'right' }); ok(await is(() => !window.__game.state().aimed), 'and letting go lowers it');
  const plan = await job.evaluate(() => {
    const g = window.__game, j = g.session.job, l = g.level.lockers[0], [it, two] = j.view.items.filter((i) => i.value);
    j.monsters.length = 1;
    Object.assign(it, { x: l.front[0], y: 0, z: l.front[2] }); // something in front of a locker
    const c = j.view.cart, s = g.level.spawn;
    Object.assign(two, { x: s[0], y: 0, z: s[2], value: 99999 }); j.touch(); // and something precious by the cart
    const out = (k) => [l.front[0] + l.face[0] * k, 0, l.front[2] + l.face[1] * k];
    return { stand: out(0.35), item: [l.front[0], 0.15, l.front[2]], locker: [l.pos[0] + l.face[0] * 0.3, 1.3, l.pos[2] + l.face[1] * 0.3], cart: [c.x, 0.7, c.z], two: two.id, spawn: s, lever: g.level.lift.lever };
  });
  await press([plan.stand[0], 0, plan.stand[2]], plan.item, 'item');
  ok(await is(() => /\$/.test(document.getElementById('hud-load').textContent)), 'E picks things up in the beam');
  await job.keyboard.down('KeyQ'); const bar = await is(() => !document.getElementById('throw').hidden); await job.waitForTimeout(500); await job.keyboard.up('KeyQ');
  ok(bar && await is(() => document.getElementById('hud-load').textContent === ''), 'holding Q winds up, letting go throws');
  await press(plan.stand, plan.locker, 'hide');
  ok(await is(() => window.__game.state().hide === 0 && !document.getElementById('slats').hidden), 'E hides you in a locker');
  await job.waitForTimeout(500);
  await job.keyboard.press('KeyE');
  ok(await is(() => window.__game.state().hide < 0), 'E climbs out');
  // A stunned monster and a catalyst.
  await job.evaluate(([x, , z]) => { const j = window.__game.session.job, m = j.monsters[0]; Object.assign(m, { x: x + 0.5, y: 0, z: z + 0.5 }); m.be('dazed'); }, plan.stand);
  await press(plan.stand, [plan.stand[0] + 0.5, 0.6, plan.stand[2] + 0.5], 'trap');
  ok(await is(() => window.__game.view().items.some((i) => i.kind === 'caught') && window.__game.monsters().length === 0), 'E traps a stunned monster');
  // The precious thing goes in the cart, and the lever takes it up.
  await press(plan.spawn, [plan.spawn[0], 0.15, plan.spawn[2] - 0.05], 'item');
  await press(plan.spawn, plan.cart, 'load');
  ok(await is((id) => window.__game.view().items.find((i) => i.id === id).slot >= 0, plan.two), 'E puts it in the cart');
  await press([plan.lever[0] - 1.1, 0, plan.lever[2]], plan.lever, 'leave');
  ok(await is(() => window.__game.view().stage.kind === 'hq' && window.__game.view().money > 90000 && !window.__game.busy, null, 30000), 'the lever takes the elevator up, and the job pays');
  await job.close();

  // What a new player sees: the menu, then the game after one click.
  const front = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  front.on('pageerror', (e) => errors.push(e.message));
  await front.goto(`${url}?mute&play=computer&seed=7`);
  await front.screenshot({ path: 'review/menu.png' });
  await front.click('#solo');
  ok(await front.waitForFunction(() => document.getElementById('menu').hidden && !document.getElementById('hud').hidden, null, { timeout: 60000 }).then(() => true, () => false), 'the menu starts a game alone');
  await front.evaluate(() => document.exitPointerLock());
  await front.waitForSelector('#pause:not([hidden])', { timeout: 10000 });
  await front.click('#pause-settings');
  for (const [tab, find] of [['Sound', 'input[type=range]'], ['Controls', '.keys dt'], ['Gameplay', '.watch'], ['Mods', '.toggle'], ['Graphics', '.level']]) { await front.click(`#settings-tabs button:text("${tab}")`); await front.waitForSelector(`#settings-page ${find}`, { timeout: 5000 }); }
  // Every switch, one after the other, while the game runs behind it.
  await front.click('.level:text("low")'); await front.click('.toggle:has-text("Smooth edges")'); await front.click('.pick:has-text("Shadows") button:text-is("medium")'); await front.waitForTimeout(1500);
  ok(await front.evaluate(() => { const s = JSON.parse(localStorage.getItem('paremoval.settings')); return s.quality === 'low' && s.features.smooth === false && s.tune.shadows === 'medium'; }), 'quality and its switches change in the middle of a game, and are kept');
  await front.click('#settings-tabs button:text("Gameplay")'); await front.click('.watch');
  // This test browser cannot play mp4 (real ones all can), so it only checks that the player opens, quiet, on a film that is really there.
  ok(await front.evaluate(async () => { const v = document.querySelector('#trailer video'), r = v && await fetch(v.src, { method: 'HEAD' }); return !!v && v.muted && r.ok && r.headers.get('content-type') === 'video/mp4'; }), 'the trailer opens from the Gameplay tab, silent when the sound is off');
  await front.keyboard.press('Escape'); ok(await front.locator('#trailer').count() === 0 && await front.locator('#settings').isVisible(), 'Esc closes the trailer, not the settings');
  await front.click('#settings-tabs button:text("Mods")'); await front.click('.toggle:has-text("Old film")'); await front.keyboard.press('Escape');
  ok(await front.locator('#settings').isHidden() && await front.locator('#pause').isVisible(), 'Esc goes back to pause');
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
