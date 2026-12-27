// The trailer: films every shot in tools/trailer-shots.mjs in the running game, one frame at a time, headless and muted,
// then titles, sound and music go on top. Everything lands in trailer/ (kept out of git); the small copy for the game in client/public/.
//   node tools/build-trailer-music.mjs       first, once
//   node tools/trailer.mjs draft [shots]     a picture sheet of each shot -> trailer/draft-*.jpg
//   node tools/trailer.mjs film [shots]      the real frames, 1920 x 1080, 60 a second -> trailer/shots/*.mp4
//   node tools/trailer.mjs cut               puts it together -> trailer/paremoval-trailer.mp4 and client/public/trailer.mp4
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { FPS, BEAT, HELP, SHOTS } from './trailer-shots.mjs';

const [mode = 'draft', ...words] = process.argv.slice(2), draft = mode === 'draft';
if (mode === 'cut') { const { cut } = await import('./trailer-cut.mjs'); await cut(); process.exit(0); }
const list = SHOTS.filter((s) => !words.length || words.some((w) => (w.startsWith('=') ? s.id === w.slice(1) : s.id.startsWith(w))));
mkdirSync('trailer/shots', { recursive: true });
const cacheDir = mkdtempSync(join(tmpdir(), 'paremoval-trailer-')), server = await createServer({ configFile: 'vite.config.js', root: 'client', cacheDir, logLevel: 'error', server: { port: 8820 + Math.floor(Math.random() * 60), hmr: false, watch: null } }); await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const CLOCK = () => { // the game's clock, moved on by hand
  const real = window.requestAnimationFrame.bind(window), queue = []; let stopped = false, clock = 0;
  window.requestAnimationFrame = (f) => (stopped ? queue.push(f) : real((t) => { clock = t; if (stopped) queue.push(f); else f(t); }));
  window.stopClock = () => { stopped = true; };
  window.tick = (n, dt = 1 / 60) => { for (; n > 0; n--) { clock += dt * 1000; window.S?.before(dt); for (const f of queue.splice(0)) f(clock); } };
};
let bad = 0;
try {
  for (const shot of list) {
    const began = Date.now(), W = draft ? 960 : 1920, H = draft ? 540 : 1080, page = await browser.newPage({ viewport: { width: W, height: H } });
    const oops = (m) => { bad++; console.log(`${shot.id}: ${m.slice(0, 500)}`); };
    page.on('pageerror', (e) => oops(e.message)); page.on('console', (m) => { if (m.type() === 'error') oops(m.text()); });
    await page.addInitScript(CLOCK); if (shot.live) await page.addInitScript(() => { window.live = true; });
    let there = false;
    for (let n = 0; n < 24 && !there; n++) { // a building with the right monster in it
      await page.goto(`${server.resolvedUrls.local[0]}?test&mute&graphics=${draft ? 'high' : 'ultra'}&relic=${shot.relic || 'none'}&${shot.q.replace('SEED', (shot.seed || 7) + n)}`);
      await page.waitForFunction(() => window.__game && !window.__game.busy, null, { timeout: 90000 });
      const who = await page.evaluate(() => window.__game.session.job.monsters?.map((m) => m.kind).join()); there = !shot.who || !!who?.split(',').includes(shot.who); if (!there && n > 21) console.log(shot.id, 'has', who);
    }
    if (!there) { oops(`no ${shot.who} found`); await page.close(); continue; }
    if (!shot.live) await page.waitForTimeout(1200);
    await page.evaluate(() => window.stopClock()); await page.waitForTimeout(80);
    await page.addStyleTag({ content: `body > :not(#view)${shot.show ? `:not(${shot.show})` : ''} { visibility: hidden !important; }` });
    await page.evaluate(`(${HELP.toString()})()`);
    await page.evaluate(([code, args, who]) => window.S.begin(new Function(`return (${code})`)(), args, who), [shot.play.toString(), shot.args || {}, shot.who]);
    const frames = Math.round(shot.beats * BEAT * FPS) + (shot.extra || 0); await page.evaluate((n) => window.S.warm(n), shot.warm ?? 40);
    if (draft) {
      const many = shot.beats <= 1 ? 2 : shot.beats <= 3 ? 4 : 8, pics = []; let at = 0;
      for (let i = 0; i < many; i++) { const to = Math.round(((i + 0.5) / many) * frames); await page.evaluate((n) => window.S.run(n), to - at); at = to; pics.push((await page.screenshot({ type: 'jpeg', quality: 88 })).toString('base64')); }
      const sheet = await browser.newPage({ viewport: { width: 1920, height: Math.ceil(many / 4) * 270 } });
      await sheet.setContent(`<body style="margin:0;background:#000;display:grid;grid-template-columns:repeat(4,480px)">${pics.map((p) => `<img width=480 height=270 src="data:image/jpeg;base64,${p}">`).join('')}`);
      await sheet.screenshot({ path: `trailer/draft-${shot.id}.jpg`, type: 'jpeg', quality: 86 }); await sheet.close();
    } else {
      const file = `trailer/shots/${shot.id}.mp4`, ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '12', '-pix_fmt', 'yuv420p', file], { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let i = 0; i < frames; i++) { await page.evaluate(() => window.S.run(1)); const jpg = await page.screenshot({ type: 'jpeg', quality: 97 }); if (!ff.stdin.write(jpg)) await new Promise((k) => ff.stdin.once('drain', k)); }
      ff.stdin.end(); await new Promise((k) => ff.on('close', k)); if (!existsSync(file)) oops('no film');
    }
    await page.close(); console.log(`${shot.id}: ${frames} frames, ${((Date.now() - began) / 1000).toFixed(0)} s`);
  }
} finally { await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); }
process.exit(bad ? 1 : 0);
