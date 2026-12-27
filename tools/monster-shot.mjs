// Pictures of a monster, headless.   node tools/monster-shot.mjs wendigo turn|clips|walk|run|black [d=6] [a=1.5]   -> review/m-<name>-<sheet>.png
//   turn: all round and its face. clips: everything it does. walk, run: sixteen moments. black: only the outline (all: everybody).
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from 'playwright';
const [kind, sheets = 'turn', ...more] = process.argv.slice(2), web = await createServer({ configFile: false, root: '.', publicDir: 'client/public', server: { port: 8700 + Math.floor(Math.random() * 80), hmr: false, watch: null }, logLevel: 'error' });
await web.listen(); mkdirSync('review', { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  for (const sheet of sheets.split(',')) {
    const page = await browser.newPage({ viewport: { width: 1800, height: sheet === 'black' ? (kind === 'all' ? 1300 : 640) : 960 } });
    page.on('pageerror', (e) => console.log('ERROR', e.message)); page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(0, 500)); });
    await page.goto(`${web.resolvedUrls.local[0]}tools/monster-view.html?kind=${kind}&sheet=${sheet}&${more.join('&')}`); await page.waitForFunction(() => document.title === 'ready', null, { timeout: 90000 });
    await page.screenshot({ path: `review/m-${kind}-${sheet}.png` }); await page.close();
  }
} finally { await browser.close(); await web.close(); }
