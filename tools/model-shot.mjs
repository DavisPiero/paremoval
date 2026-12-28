// Pictures of the models on a plain floor, headless.
//   node tools/model-shot.mjs worker|faces|hats|moves|monster|goods|arms|items [close | which ones]   -> review/model-*.png
//   node tools/model-shot.mjs monster mascot act   eight moments of what one does
//   node tools/model-shot.mjs loot    the same for the pictures in the index (client/public/icons/goods/), after changing a valuable
//   node tools/model-shot.mjs icons   makes the pictures in the slots again (client/public/icons/), after changing a weapon
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from 'playwright';
const [what = 'worker', close, act] = process.argv.slice(2);
const web = await createServer({ configFile: false, root: '.', publicDir: 'client/public', server: { port: 8799, hmr: false, watch: null }, logLevel: 'error' });
await web.listen();
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 } });
  page.on('pageerror', (e) => console.log('ERROR', e.message)); page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.text().slice(0, 600)); });
  if (what === 'moves') await page.setViewportSize({ width: 1440, height: (close || ' '.repeat(14).replaceAll(' ', ',')).split(',').length * 190 });
  await page.goto(`${web.resolvedUrls.local[0]}tools/model.html?what=${what === 'icons' ? 'arms&icons' : what === 'loot' ? 'items&loot' : what}${close ? `&close&only=${close}` : ''}${act ? '&act=1' : ''}`);
  await page.waitForFunction(() => document.title === 'ready', null, { timeout: 30000 });
  const into = { icons: 'client/public/icons', loot: 'client/public/icons/goods' }[what]; if (into) { mkdirSync(into, { recursive: true }); for (const [id, url] of Object.entries(await page.evaluate(() => window.icons))) writeFileSync(`${into}/${id}.webp`, Buffer.from(url.split(',')[1], 'base64')); } else await page.screenshot({ path: `review/model-${what}${close && what !== 'moves' ? `-${close}` : ''}.png` });
} finally { await browser.close(); await web.close(); }
