// The same game under two thumbs: opens it in headless Chromium that pretends to be a phone (no window,
// muted) and plays with real touch events, several fingers at once. The question, the menu, walking +
// looking + jumping, sliding, the shop, a job, throwing, firing, pause, sideways, and a lost picture.
//   npm run smoke:mobile               -> review/mobile-*.png
//   node tools/mobile-smoke.mjs https://davispiero.github.io/paremoval/   (checks the live site)
// It is not a phone: heat, memory, Safari and how it feels in the hand it cannot tell.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { generateLevel } from '../shared/levels/generate.js';

const fails = [], errors = [], live = process.argv[2]; let server = null;
const ok = (cond, msg) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${msg}`); if (!cond) fails.push(msg); };
if (!live) { server = await createServer({ server: { port: 8811, strictPort: false }, logLevel: 'error' }); await server.listen(); }
const url = live || server.resolvedUrls.local[0]; mkdirSync('review', { recursive: true });
const browser = await chromium.launch({ args: [process.platform === 'darwin' ? '--use-angle=metal' : '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
const PHONE = [844, 390], SMALL = [640, 360], TABLET = [1180, 820];

// A page on something with a touch screen. hands: fingers by name, each down, moved and up on its own.
async function phone([width, height], query, dpr = 2) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true }), page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${url}?mute&${query}`);
  const cdp = await context.newCDPSession(page), now = new Map(); let n = 0;
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...now.values()] });
  const middle = async (css) => { const one = page.locator(css).first(); await one.waitFor({ timeout: 8000 }).catch(() => {}); let b = null; for (let i = 0; i < 10 && !(b = await one.boundingBox()); i++) await page.waitForTimeout(100); /* a panel that has just been drawn again */ if (!b) throw new Error(`${css} is not on the screen`); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const hands = {
    async down(name, at) { const [x, y] = typeof at === 'string' ? await middle(at) : at; now.set(name, { id: n++, x, y }); await send('touchStart'); },
    async move(name, x, y, steps = 8) { const f = now.get(name), { x: a, y: b } = f; for (let i = 1; i <= steps; i++) { f.x = a + ((x - a) * i) / steps; f.y = b + ((y - b) * i) / steps; await send('touchMove'); await page.waitForTimeout(12); } },
    async up(name) { now.delete(name); await send(now.size ? 'touchMove' : 'touchEnd'); },
    async cancel() { now.clear(); await send('touchCancel'); },
    async tap(at, ms = 60) { await hands.down('tap', at); await page.waitForTimeout(ms); await hands.up('tap'); },
  };
  const is = (fn, arg, ms = 8000) => page.waitForFunction(fn, arg, { timeout: ms }).then(() => true, () => false);
  return { page, hands, is, state: () => page.evaluate(() => window.__game.state()), up: () => is(() => window.__game && !window.__game.busy && !document.getElementById('touch')?.hidden, null, 90000), shot: (name) => page.screenshot({ path: `review/mobile-${name}.png` }) };
}

try {
  // The question comes first, before the game is downloaded; and it is asked once: the answer is remembered.
  let p = await phone(PHONE, ''); const { page } = p, asked = []; page.on('request', (r) => asked.push(r.url()));
  await page.waitForSelector('#ask:not([hidden]) [data-play=mobile]');
  ok(await page.evaluate(() => !performance.getEntriesByType('resource').some((r) => /game\.js|textures|monsters|three/.test(r.name))), 'asks what you play on before it downloads the game');
  ok(await page.locator('[data-play=mobile].on').count() === 1, 'and guesses a phone when it is one'); await p.shot('ask');
  await p.hands.tap('[data-play=mobile]');
  ok(await p.is(() => !document.getElementById('ask') && !document.getElementById('menu').hidden && document.body.classList.contains('mobile'), null, 60000), 'a tap goes on to the menu');
  await page.reload(); ok(await p.is(() => !document.getElementById('ask') && !document.getElementById('menu').hidden && !document.getElementById('menu').inert && document.body.classList.contains('mobile'), null, 60000), 'the next visit remembers the answer and goes straight to the menu'); await page.waitForTimeout(3500); await p.shot('menu');
  ok(await page.evaluate(() => [...document.querySelectorAll('#menu nav > button')].every((b) => { const r = b.getBoundingClientRect(); return !r.width || (r.top >= 0 && r.bottom <= innerHeight); })), 'every line of the menu is on the screen');
  await p.hands.tap('#menu-index'); const cards = []; for (const t of ['weapons', 'monsters', 'valuables']) { await p.hands.tap(`#index-tabs [data-tab=${t}]`); cards.push(await page.locator('#index .card').count()); } ok(cards.every((n) => n > 9), `the index lists weapons, monsters and valuables (${cards.join(', ')})`); await p.hands.tap('#index-back');
  if (await page.locator('#join-open').isDisabled()) console.log('--   no server in this build: the crew code is not tried'); else { await p.hands.tap('#join-open'); await p.is(() => document.activeElement.id === 'code'); await page.keyboard.type('ab3d'); const typed = await page.locator('#code').boundingBox(); await p.shot('code');
  ok(await page.locator('#code').inputValue() !== '' && typed.y < 60, 'the crew code is typed at the top, clear of the keyboard'); await page.evaluate(() => document.activeElement.blur()); }
  await p.hands.tap('#menu-settings'); await p.hands.tap('[data-tab=controls]'); ok(await page.locator('.keys').textContent().then((t) => /thumb/.test(t) && !/Mouse|Esc/.test(t)), 'the settings explain thumbs, not keys'); await p.shot('settings');
  await p.hands.tap('#play-on'); ok(await p.is(() => document.body && !document.body.classList.contains('mobile') && document.getElementById('settings')?.hidden && !document.getElementById('menu').hidden && !document.getElementById('ask'), null, 60000) && await page.evaluate(() => localStorage.getItem('paremoval.play') === 'computer'), 'and can turn it back into the computer version, without asking again');
  await page.context().close();

  // Thumbs, in the test yard.
  p = await phone(PHONE, 'test&play=mobile&level=yard'); ok(await p.up(), 'the yard loads with the buttons on it'); await p.page.waitForTimeout(500);
  const a = await p.state();
  await p.hands.down('left', [150, 270]); await p.hands.move('left', 150, 235); await p.page.waitForTimeout(500);
  const slow = await p.page.evaluate(() => { const s = window.__game.state(); return Math.hypot(s.vx, s.vz); });
  await p.hands.move('left', 150, 170); await p.page.waitForTimeout(500);
  const fast = await p.page.evaluate(() => { const s = window.__game.state(); return Math.hypot(s.vx, s.vz); });
  ok(slow > 0.8 && fast > slow * 1.5 && fast > 5.2, `half a push walks (${slow.toFixed(1)} m/s), the rim sprints (${fast.toFixed(1)} m/s)`);
  await p.page.evaluate((s) => window.__game.teleport(s.x, s.y, s.z), a); await p.hands.down('right', [560, 120]); await p.hands.move('right', 480, 130); const turned = await p.state();
  await p.hands.down('jump', '.tb.jump'); await p.page.waitForTimeout(220); const both = await p.state();
  ok(Math.abs(turned.yaw - a.yaw) > 0.2 && both.y > 0.3 && Math.hypot(both.vx, both.vz) > 4, `three fingers at once: running, looking (${(turned.yaw - a.yaw).toFixed(2)} rad) and in the air (${both.y.toFixed(2)} m, ${Math.hypot(both.vx, both.vz).toFixed(1)} m/s)`);
  await p.hands.up('jump'); await p.hands.up('right'); await p.page.waitForTimeout(900);
  await p.page.evaluate((s) => window.__game.teleport(s.x, s.y, s.z), a); await p.page.waitForTimeout(600);
  await p.hands.tap('.tb.crouch'); ok(await p.is(() => window.__game.state().mode === 'slide', null, 2000), 'a tap on crouch at a run slides');
  await p.hands.up('left'); await p.page.waitForTimeout(1600); const stood = await p.state(); ok(!stood.crouched && Math.hypot(stood.vx, stood.vz) < 0.2, 'letting go stops, and he is on his feet again');
  await p.hands.tap('.tb.crouch'); await p.page.waitForTimeout(500); const low = (await p.state()).crouched; await p.hands.tap('.tb.crouch'); await p.page.waitForTimeout(500); ok(low && !(await p.state()).crouched, 'standing still, a tap crouches and a tap stands up');
  await p.hands.down('left', [150, 270]); await p.hands.move('left', 150, 180); await p.hands.cancel(); await p.page.waitForTimeout(700); const lost = await p.state(); ok(Math.hypot(lost.vx, lost.vz) < 0.2, 'fingers the phone takes away let go of the stick');
  await p.page.evaluate(() => { const g = window.__game; g.teleport(-2, 0, 11.2); g.look(Math.PI - g.state().yaw, 0); }); await p.page.waitForTimeout(300);
  await p.hands.down('left', [150, 270]); await p.hands.move('left', 150, 200, 4); await p.hands.down('jump', '.tb.jump'); const high = await p.is(() => window.__game.state().y > 1.45 && window.__game.state().grounded, null, 3000); await p.hands.up('jump'); await p.hands.up('left'); ok(high, 'pushing on and holding jump climbs the 1.6 m ledge');
  const yaw = (await p.state()).yaw; await p.hands.down('fire', '.tb.fire'); const bat = (await p.state()).battery; await p.page.waitForTimeout(300); await p.hands.move('fire', 640, 150); await p.hands.up('fire'); const shot = await p.state();
  ok(shot.battery < bat && Math.abs(shot.yaw - yaw) > 0.15, 'the fire button shoots, and dragging it aims');
  await p.hands.tap('.tb.pause'); ok(await p.is(() => !document.getElementById('pause').hidden && document.getElementById('touch').hidden), 'the pause button pauses');
  await p.shot('pause'); await p.hands.tap('#continue'); ok(await p.is(() => document.getElementById('pause').hidden && !document.getElementById('touch').hidden), 'and Continue goes on');
  await p.page.goBack(); ok(await p.is(() => !document.getElementById('pause').hidden), 'the back button pauses instead of leaving'); await p.hands.tap('#continue'); await p.page.waitForTimeout(200);
  await p.hands.tap('.tb.emote'); await p.page.waitForTimeout(150); await p.shot('wheel'); await p.hands.tap([422, 100]); ok(await p.is(() => window.__game.state().emote === 1), 'the face opens the wheel, a tap on it dances');
  await p.page.setViewportSize({ width: 390, height: 844 }); ok(await p.page.locator('#turn').isVisible(), 'upright, it asks to be turned'); await p.shot('turn'); await p.page.setViewportSize({ width: 844, height: 390 });
  const fine = errors.length; await p.page.evaluate(() => document.getElementById('view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()); ok(await p.is(() => document.getElementById('lost')), 'when the phone takes the graphics away it says so'); await p.shot('lost'); errors.length = fine; // the frame that was being drawn complains, rightly
  await p.page.context().close();

  // Headquarters and a job.
  p = await phone(SMALL, 'test&play=mobile'); ok(await p.up(), 'headquarters on a small phone');
  // Stands at `from`, looks at `at`, waits until the green button offers that, and taps it.
  const press = async (from, at, want, tap = true) => {
    await p.page.waitForTimeout(250);
    await p.page.evaluate(([f, a]) => { const g = window.__game; g.teleport(...f); const s = g.state(); g.look(Math.atan2(-(a[0] - f[0]), -(a[2] - f[2])) - s.yaw, Math.atan2(a[1] - f[1] - 1.45, Math.hypot(a[0] - f[0], a[2] - f[2])) - s.pitch); }, [from, at]);
    const seen = await p.is((w) => window.__game.target?.id.startsWith(w) && !document.querySelector('.tb.use').hidden, want); if (tap) await p.hands.tap('.tb.use'); return seen;
  };
  await press([0, 0, -4], [0, 1.75, -5.8], 'open:board'); await p.page.waitForTimeout(1200); await p.hands.tap([320, 105]);
  ok(await p.is(() => /Take this job/.test(document.querySelector('#station .buy')?.textContent)), 'touching a paper reads it'); await p.shot('board'); const chosen = await p.page.evaluate(() => window.__game.view().chosen);
  await p.hands.tap('#station .buy'); ok(chosen < 0 && await p.is(() => window.__game.view().chosen >= 0), 'and the button takes the job'); await p.hands.tap('.back');
  await p.is(() => !window.__game.station); await p.page.evaluate(() => { const j = window.__game.session.job; j.money = j.view.money = 2000; j.touch(); });
  await press([-4.2, 0, -0.2], [-5.6, 1.2, -0.2], 'open:shop'); await p.page.waitForTimeout(900); await p.shot('shop'); await p.hands.tap('#station .buy');
  ok(await p.is(() => window.__game.view().guns.includes('smg') && window.__game.view().money === 1100), 'the shop sells an SMG to a thumb'); await p.hands.tap('.back'); await p.is(() => !window.__game.station);
  await press([11.8, 0, 0], [13.28, 1.3, 0], 'open:locker'); await p.page.waitForTimeout(600); await p.hands.tap('#station .tile:nth-child(4)'); ok(await p.is(() => window.__game.view().crew.me.outfit.color === 3), 'the locker changes your suit'); await p.shot('locker'); await p.page.locator('.tab', { hasText: 'Emotes' }).tap(); await p.page.waitForTimeout(900); await p.shot('emotes'); ok(!/Hold B/.test(await p.page.locator('#station').textContent()), 'the emotes page names no keys');
  // Hats: the list goes under a finger, a locked one says how, and an earned one goes on.
  await p.hands.tap('#station .tab:nth-child(2)'); await p.is(() => document.querySelector('.hats'));
  for (const [size, name] of [[PHONE, 'hats'], [SMALL, 'hats-small']]) {
    await p.page.setViewportSize({ width: size[0], height: size[1] }); await p.page.waitForTimeout(500); await p.page.evaluate(() => document.querySelector('.grid').scrollTo(0, 0));
    const at = await p.page.locator('#station .tile:nth-child(6)').boundingBox(); await p.shot(name);
    for (let i = 0; i < 6; i++) { await p.hands.down('drag', [at.x + 20, size[1] * 0.6]); await p.hands.move('drag', at.x + 20, size[1] * 0.25); await p.hands.up('drag'); await p.page.waitForTimeout(150); }
    await p.page.waitForTimeout(400); const seen = await p.page.evaluate(() => { const g = document.querySelector('.grid'), t = g.lastElementChild.getBoundingClientRect(), b = g.getBoundingClientRect(), all = document.querySelector('.side').getBoundingClientRect(); return { hat: window.__game.view().crew.me.outfit.hat, end: t.bottom <= b.bottom + 2, fits: all.top >= 0 && all.bottom <= innerHeight, tall: b.height, scroll: g.scrollTop }; });
    await p.hands.tap('#station .tile:last-child'); const told = await p.is(() => /Finish 6 quests/.test(document.querySelector('.how').textContent)); await p.shot(`${name}-end`);
    ok(seen.end && seen.hat === 0 && seen.fits && told, `${size.join('x')}: the hats scroll under a finger, and a locked one says how (${JSON.stringify(seen)})`);
  }
  await p.page.evaluate(() => { window.__game.view().questsDone = 1; }); await p.page.waitForTimeout(500); await p.shot('hats-new'); await p.hands.tap('#station .tile:nth-child(20)'); ok(await p.is(() => window.__game.view().crew.me.outfit.hat === 19), 'an earned one goes on with a tap');
  await p.hands.tap('#station .tab:nth-child(3)'); await p.page.waitForTimeout(300); if (!await p.page.evaluate(() => window.__game.view().crew.me.load.includes('smg'))) await p.hands.tap('#station .tile:nth-child(2)'); await p.page.waitForTimeout(200); await p.hands.tap('.back'); await p.is(() => !window.__game.station);
  await press([3.9, 0, 4.7], [3.9, 1.4, 6.33], 'go'); ok(await p.is(() => window.__game.view().stage.kind === 'site' && !window.__game.busy, null, 60000), 'the van drives to the job'); await p.is(() => window.__game.view().site.lift.phase === 'open');
  const plan = await p.page.evaluate(() => { const g = window.__game, j = g.session.job, l = g.level.lockers[0], it = j.view.items.find((i) => i.value); j.clear(1); Object.assign(it, { x: l.front[0], y: 0, z: l.front[2] }); j.touch(); const k = 0.35; return { stand: [l.front[0] + l.face[0] * k, 0, l.front[2] + l.face[1] * k], item: [l.front[0], 0.15, l.front[2]], locker: [l.pos[0] + l.face[0] * 0.3, 1.3, l.pos[2] + l.face[1] * 0.3] }; });
  await press(plan.stand, plan.item, 'item', false); await p.shot('use'); ok(await p.page.evaluate(() => !/\bE\b/.test(document.querySelector('.tb.use').textContent) && getComputedStyle(document.getElementById('prompt')).display === 'none'), 'the button says what it picks up, and nothing says E');
  await p.hands.tap('.tb.use'); ok(await p.is(() => /\$/.test(document.getElementById('hud-load').textContent)), 'it picks it up');
  await p.hands.down('left', [130, 250]); await p.hands.move('left', 150, 250, 3); await p.hands.down('throw', '.tb.throw'); await p.page.waitForTimeout(500); ok(await p.page.evaluate(() => { const r = document.querySelector('#throw svg').getBoundingClientRect(); return Math.abs(r.x + r.width / 2 - innerWidth / 2) < 2 && r.width > 60; }), 'the ring round the crosshair fills'); await p.shot('throw'); await p.hands.up('throw'); await p.hands.up('left');
  ok(await p.is(() => document.getElementById('hud-load').textContent === ''), 'holding throw winds up while you walk, letting go throws');
  await press(plan.stand, plan.locker, 'hide'); ok(await p.is(() => window.__game.state().hide === 0), 'it hides in a locker'); await p.page.waitForTimeout(700); await p.shot('hide'); { const before = (await p.state()).yaw; await p.hands.down('right', [600, 150]); await p.hands.move('right', 330, 150, 12); await p.hands.move('right', 60, 150, 12); await p.hands.up('right'); const far = Math.abs((await p.state()).yaw - before); ok(far > 0.1 && far < 1.2, `a finger turns him only so far in there (${far.toFixed(2)} rad)`); } await p.hands.tap('.tb.use'); ok(await p.is(() => window.__game.state().hide < 0), 'and climbs out');
  await p.page.waitForTimeout(700); await p.hands.tap('#arm-1'); ok(await p.is(() => window.__game.state().arm === 'smg'), 'a tap on a slot takes it in hand'); await p.hands.tap('.tb.aim'); const aims = await p.is(() => window.__game.state().aimed); await p.page.waitForTimeout(400); await p.shot('aim'); await p.hands.tap('.tb.aim'); ok(aims && await p.is(() => !window.__game.state().aimed), 'a tap on the eye aims, another lowers it');
  const traps = await p.page.evaluate(() => window.__game.view().crew.me.traps); await p.hands.tap('#slot-can'); ok(await p.is((n) => window.__game.view().crew.me.traps === n - 1, traps), 'a tap on the trap sets one'); await p.shot('job');
  await p.page.evaluate(() => { const j = window.__game.session.job; j.view.mines = 2; j.touch(); }); await p.page.waitForTimeout(300); await p.hands.tap('#slot-mine'); ok(await p.is(() => window.__game.view().laid.length === 1 && !document.querySelector('.tb.blow').hidden), 'a tap on the mine lays one, and the switch appears'); await p.page.waitForTimeout(500); await p.shot('mine');
  { const at = await p.page.evaluate(() => { const g = window.__game, q = g.session.sim.players.get('me').pos, was = [q.x, q.y, q.z], far = g.level.rooms.find((r) => r.type === 'entrance'); g.teleport(far.x + far.w / 2, 0, far.z + far.d / 2); return was; }); await p.page.waitForTimeout(200); await p.hands.tap('.tb.blow'); ok(await p.is(() => !window.__game.view().laid.length && document.querySelector('.tb.blow').hidden), 'and a tap on the switch sets it off'); await p.page.evaluate((w) => window.__game.teleport(...w), at); await p.page.waitForTimeout(300); }
  await p.page.evaluate(() => { const g = window.__game, j = g.session.job; j.view.kits = 1; g.session.sim.players.get('me').health = 40; j.touch(); }); ok(await p.is(() => getComputedStyle(document.getElementById('slot-kit')).display !== 'none'), 'the first aid kit shows up when you are hurt'); await p.hands.tap('#slot-kit'); ok(await p.is(() => window.__game.state().health > 45), 'and a tap uses it');
  // The drill's map: touch it, move the cross, come up there.
  await p.page.evaluate(() => { const g = window.__game, j = g.session.job; j.view.crew.me.bag[2] = 'borer'; j.touch(); }); await p.page.waitForTimeout(300); await p.hands.tap('#arm-2'); await p.page.waitForTimeout(600); await p.hands.tap('.tb.fire');
  const spot = await p.is(() => !document.getElementById('map').hidden && window.__game.input.cursor); await p.hands.tap([330, 200]); await p.page.waitForTimeout(200); await p.shot('map');
  ok(spot && await p.page.evaluate(() => Math.abs(window.__game.input.cursor.x - 10) < 2), 'the drill opens its map and the cross follows a finger'); await p.hands.tap('.tb.away'); ok(await p.is(() => document.getElementById('map').hidden && !window.__game.input.aiming), 'and it is put away again');
  await p.page.context().close();

  // The two at headquarters, the sofa, and a locked room's door.
  const aim = async (from, at) => { await p.page.waitForTimeout(250); await p.page.evaluate(([f, a]) => { const g = window.__game; g.teleport(...f); const s = g.state(); g.look(Math.atan2(-(a[0] - f[0]), -(a[2] - f[2])) - s.yaw, Math.atan2(a[1] - f[1] - 1.45, Math.hypot(a[0] - f[0], a[2] - f[2])) - s.pitch); }, [from, at]); };
  const offers = (id, say) => p.is(([w, t]) => window.__game.target?.id.startsWith(w) && !document.querySelector('.tb.use').hidden && document.querySelector('.tb.use').textContent.includes(t), [id, say]);
  const sizes = async (name) => { for (const [width, height] of [SMALL, PHONE]) { await p.page.setViewportSize({ width, height }); await p.page.waitForTimeout(500); await p.shot(`${name}-${width}`); } };
  // Everything that is written in the panel is on the screen, and every answer is big enough for a thumb.
  const fits = () => p.page.evaluate(() => [document.querySelector('.talk'), ...document.querySelectorAll('.answer')].every((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && (e.className === 'plate talk' || r.height >= 40) && e.scrollWidth <= e.clientWidth + 1; }));
  const apart = (a, b) => p.page.evaluate(([x, y]) => { const r = document.querySelector(x).getBoundingClientRect(); return [...document.querySelectorAll(y)].filter((e) => e.offsetParent && !e.hidden).every((e) => { const q = e.getBoundingClientRect(); return !q.width || r.right <= q.left || q.right <= r.left || r.bottom <= q.top || q.bottom <= r.top; }); }, [a, b]);
  p = await phone(PHONE, 'test&play=mobile'); ok(await p.up(), 'headquarters again, to talk');
  await aim([5.3, 0, -3.1], [6, 1.1, -5]); await offers('open:hatch', ''); await p.hands.tap('.tb.use'); await p.is(() => window.__game.station); await p.page.waitForTimeout(600);
  for (let i = 0; i < 30 && await p.page.locator('.answer').count() < 2; i++) { await p.hands.tap('.talk .words'); await p.page.waitForTimeout(90); }
  await p.is(() => !document.querySelector('.talk.waiting')) || await p.hands.tap('.talk .words'); await sizes('talk'); let fit = await fits(); await p.page.setViewportSize({ width: SMALL[0], height: SMALL[1] }); fit &&= await fits();
  ok(await p.page.locator('.answer').count() > 2 && fit && await p.page.evaluate(() => [...document.querySelectorAll('.talk i')].every((e) => !e.offsetParent)), 'Miss Hatch talks to taps, her answers fit a small phone and name no keys');
  await p.hands.tap('.answer.good'); await p.is(() => window.__game.view().errands.hatch.state === 'taken'); for (let i = 0; i < 4 && await p.page.evaluate(() => window.__game.station); i++) { await p.hands.tap('.answer'); await p.page.waitForTimeout(150); }
  ok(await p.is(() => window.__game.view().errands.hatch.state === 'taken' && !window.__game.station), 'a tap takes her errand and the talk ends'); await p.page.evaluate(() => { const j = window.__game.session.job; j.order('me', { do: 'errand', who: 'norm', act: 'meet' }); j.order('me', { do: 'errand', who: 'norm', act: 'take' }); j.view.money = 12480; j.touch(); });
  await aim([-4.6, 0, 3.9], [-4.6, 0.48, 5.12]); const sofa = await offers('sit', 'Sit down'); await p.page.waitForTimeout(300); await sizes('errand');
  ok(await apart('#hud-errand', '.tb, #slots, #hud-money, #hud-goal, #hud-body') && await p.page.evaluate(() => document.getElementById('hud-errand').textContent.length > 10), 'the errand line is clear of the buttons and the money');
  await p.hands.tap('.tb.use'); ok(sofa && await p.is(() => window.__game.state().ride?.kind === 'seat') && await offers('hop', 'Get up'), 'the green button sits you down and offers to get up'); await p.page.waitForTimeout(900); await sizes('sit');
  await p.hands.tap('.tb.use'); ok(await p.is(() => !window.__game.state().ride), 'and gets you up'); await aim([-4.6, 0, 3.9], [-4.6, 0.48, 5.12]); await offers('sit', 'Sit down'); await p.hands.tap('.tb.use'); await p.is(() => window.__game.state().ride); await p.page.waitForTimeout(800);
  await p.hands.down('left', [130, 270]); await p.hands.move('left', 130, 200); ok(await p.is(() => !window.__game.state().ride), 'so does the stick'); await p.hands.up('left'); await p.page.context().close();
  let seed = 1; while (!generateLevel(seed, 'hospital').secret) seed++;
  p = await phone(PHONE, `test&play=mobile&site=hospital&seed=${seed}`); ok(await p.up(), 'a building with a locked room');
  const door = await p.page.evaluate(() => { const g = window.__game, j = g.session.job, s = g.level.secret, f = s.face, d = s.door; j.clear(); j.view.passes = 0; j.touch(); return { from: [d[0] - f[0] * 1.3 - f[1] * 0.5, 0, d[2] - f[1] * 1.3 - f[0] * 0.5], at: s.reader }; });
  await aim(door.from, door.at); const no = await p.is(() => { const e = document.getElementById('prompt'); return e.classList.contains('no') && /hall pass/i.test(e.textContent) && document.querySelector('.tb.use').hidden; }); await p.shot('pass-none');
  await p.page.evaluate(() => { const j = window.__game.session.job; j.view.passes = 2; j.touch(); }); const yes = await offers('', 'pass'); await p.page.waitForTimeout(300); await sizes('pass'); await p.hands.tap('.tb.use');
  ok(no && yes && await p.is(() => window.__game.view().passes === 1 && window.__game.view().site.secret === 'open'), 'the locked door says what it needs, and the green button spends a hall pass'); await p.page.context().close();

  // A tablet, and the watchman's cameras.
  p = await phone(TABLET, 'test&play=mobile&seed=3&site=arcade'); ok(await p.up(), 'a tablet, in the arcade');
  const desk = await p.page.evaluate(() => { const g = window.__game, o = g.level.gear?.find((x) => x.kind === 'cams'); return o ? { pos: o.pos, face: o.face } : null; });
  if (desk) { const [fx, fz] = desk.face || [0, 1]; await press([desk.pos[0] + fx * 1.1, 0, desk.pos[2] + fz * 1.1], [desk.pos[0], desk.pos[1] || 1, desk.pos[2]], 'cams'); const on = await p.is(() => window.__game.desk.on), was = await p.page.evaluate(() => window.__game.desk.cam); await p.hands.tap('#desk b[data-do=next]'); ok(on && await p.page.waitForFunction((k) => window.__game.desk.cam !== k, was, { timeout: 4000 }).then(() => true, () => false), 'the cameras go from one to the next'); ok(await p.page.evaluate(() => [...document.querySelectorAll('#desk [data-do]')].every((b) => { const r = b.getBoundingClientRect(); return r.width >= 44 && r.height >= 44 && r.right <= innerWidth && r.bottom <= innerHeight; })), 'every button of the desk is on the screen and as big as a thumb'); await p.hands.tap('#desk button[data-do=shut]'); ok(await p.is(() => window.__game.view().desk.shut.length > 0), 'the shutters drop from the desk'); await p.hands.tap('#desk button[data-do=shut]'); await p.page.waitForTimeout(400); await p.shot('cams'); await p.hands.tap('#desk button[data-do=leave]'); ok(await p.is(() => !window.__game.desk.on && !window.__game.state().ride), 'and Leave leaves'); }
  await p.shot('tablet'); await p.page.context().close();
  ok(errors.length === 0, `no errors in the console${errors.length ? `: ${errors.slice(0, 5).join(' | ')}` : ''}`);
} catch (e) { ok(false, `test crashed: ${e.message}`); } finally { await browser.close(); await server?.close(); }
console.log(fails.length ? `\n${fails.length} failed` : '\nmobile check passed (pictures: review/mobile-*.png)');
process.exit(fails.length ? 1 : 0);
