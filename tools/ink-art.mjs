// Draws our own monsters in ink, from the models in the game, for the wall posters and the cardboard
// cutouts at headquarters.   node tools/ink-art.mjs [clown nun ...]  -> client/public/ink/<kind>.webp, and review/ink.png
// --pose=state,speed,steps,turn,eye,side tries another pose (then only review/ is written). Headless; needs cwebp.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { MONSTER_IDS } from '../shared/constants/goods.js';

const args = process.argv.slice(2), pose = args.find((a) => a.startsWith('--pose='))?.slice(7) || '', named = args.filter((a) => !a.startsWith('--')), kinds = named.length ? named : MONSTER_IDS, tmp = mkdtempSync(join(tmpdir(), 'ink-'));
const web = await createServer({ configFile: false, root: '.', publicDir: 'client/public', cacheDir: join(tmp, 'vite'), server: { port: 0, hmr: false, watch: null }, logLevel: 'error' }); await web.listen();
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), arts = [];
try {
  mkdirSync('review', { recursive: true }); mkdirSync('client/public/ink', { recursive: true });
  for (const kind of kinds) {
    const page = await browser.newPage(); page.on('pageerror', (e) => console.log('ERROR', kind, e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 400)); });
    await page.goto(`http://localhost:${web.httpServer.address().port}/tools/ink-art.html?kind=${kind}&pose=${pose}`); await page.waitForFunction(() => document.title === 'ready', null, { timeout: 120000 });
    const url = await page.evaluate(() => window.art), size = await page.evaluate(() => window.size.join('x')); arts.push([kind, url]); await page.close(); if (pose) continue;
    const png = join(tmp, `${kind}.png`), out = `client/public/ink/${kind}.webp`; writeFileSync(png, Buffer.from(url.split(',')[1], 'base64')); execFileSync('cwebp', ['-quiet', '-q', '62', '-alpha_q', '80', '-m', '6', png, '-o', out]); console.log(kind, size, `${Math.round(statSync(out).size / 1024)} KB`);
  }
  const page = await browser.newPage({ viewport: { width: Math.min(7, arts.length) * 270, height: Math.ceil(arts.length / 7) * 380 } }); await page.setContent(`<body style="margin:0;background:#c8a860;display:flex;flex-wrap:wrap">${arts.map(([, u]) => `<img src="${u}" style="width:270px;height:378px;object-fit:contain">`).join('')}`); await page.waitForTimeout(300); await page.screenshot({ path: 'review/ink.png' });
} finally { await browser.close(); await web.close(); rmSync(tmp, { recursive: true, force: true }); }
