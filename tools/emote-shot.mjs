// The emotes in the running game: the wheel, and yourself doing each one, through the game's own camera. Headless, muted.
//   node tools/emote-shot.mjs [site]   -> review/emotes.jpg
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';
const [site = 'hq'] = process.argv.slice(2), cacheDir = mkdtempSync(join(tmpdir(), 'paremoval-emote-'));
const server = await createServer({ configFile: 'vite.config.js', root: 'client', cacheDir, logLevel: 'error', server: { port: 8801, hmr: false, watch: null } }); await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } }), frames = [], snap = async () => frames.push((await page.screenshot({ type: 'jpeg', quality: 90 })).toString('base64'));
  page.on('pageerror', (e) => console.log('ERROR', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 400)); });
  await page.goto(`${server.resolvedUrls.local[0]}?test&mute&graphics=high${site === 'hq' ? '' : `&seed=7&site=${site}`}`);
  await page.waitForFunction(() => window.__game && !window.__game.busy, null, { timeout: 60000 }); await page.waitForTimeout(800);
  if (site !== 'hq') await page.evaluate(() => { const g = window.__game, r = [...g.level.rooms].filter((o) => !['entrance', 'lift'].includes(o.type)).sort((a, b) => b.w * b.d - a.w * a.d)[0]; g.session.job.monsters.length = 0; g.teleport(r.x + r.w / 2, 0, r.z + r.d / 2); });
  const pick = async (x, y, shot) => { await page.keyboard.down('KeyB'); await page.evaluate(([x, y]) => Object.assign(window.__game.input.wheel, { x, y }), [x, y]); await page.waitForTimeout(150); if (shot) await snap(); await page.keyboard.up('KeyB'); };
  await pick(0, -90, true); await page.waitForTimeout(180); await snap(); await page.waitForTimeout(150); await snap();
  for (let i = 0; i < 6; i++) { await page.waitForTimeout(1650); await snap(); }
  await page.keyboard.down('KeyW'); await page.waitForTimeout(120); await page.keyboard.up('KeyW'); await page.waitForTimeout(700); await snap();
  await pick(80, 50); await page.waitForTimeout(1100); await snap(); await page.waitForTimeout(2300);
  await pick(-80, 50); await page.waitForTimeout(1100); await snap();
  const sheet = await browser.newPage({ viewport: { width: 1938, height: 1470 } });
  await sheet.setContent(`<body style="margin:0;background:#000;display:grid;grid-template-columns:repeat(3,640px);gap:6px">${frames.map((f) => `<img width=640 height=360 src="data:image/jpeg;base64,${f}">`).join('')}`);
  await sheet.screenshot({ path: 'review/emotes.jpg', type: 'jpeg', quality: 88 }); console.log('saved review/emotes.jpg');
} finally { await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); }
