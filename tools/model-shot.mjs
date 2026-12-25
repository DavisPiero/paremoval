// Pictures of the models on a plain floor, headless.
//   node tools/model-shot.mjs worker|monster|goods [close]   -> review/model-*.png
import { createServer } from 'vite';
import { chromium } from 'playwright';
const [what = 'worker', close] = process.argv.slice(2);
const web = await createServer({ configFile: false, root: '.', server: { port: 8799, hmr: false, watch: null }, logLevel: 'error' });
await web.listen();
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 1500, height: 800 } });
  page.on('pageerror', (e) => console.log('ERROR', e.message)); page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.text().slice(0, 600)); });
  await page.goto(`${web.resolvedUrls.local[0]}tools/model.html?what=${what}${close ? '&close' : ''}`);
  await page.waitForFunction(() => document.title === 'ready', null, { timeout: 30000 });
  await page.screenshot({ path: `review/model-${what}${close ? '-close' : ''}.png` });
} finally { await browser.close(); await web.close(); }
