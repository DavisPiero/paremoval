// What monsters cost to draw and move: the same view with none and with four of a kind 3 to 6 m away, in this copy and in an old one.
//   node tools/monster-cost.mjs [/path/to/old/copy] [low|medium|high]
import { createServer } from 'vite';
import { chromium } from 'playwright';
const [old, level = 'medium'] = process.argv.slice(2), here = new URL('..', import.meta.url).pathname.replace(/\/$/, ''), rows = {};
for (const [i, root] of [here, old].entries()) {
  if (!root) continue;
  const s = await createServer({ configFile: `${root}/vite.config.js`, root: `${root}/client`, cacheDir: `/tmp/mc-${i}`, logLevel: 'error', server: { port: 8780 + i, hmr: false, watch: null } }); await s.listen();
  const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
  try {
    for (const [site, kind] of [['house', 'lodger'], ['hospital', 'matron'], ['snow', 'yeti'], ['ship', 'stowaway'], ['underworld', 'landlord']]) {
      const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); await p.goto(`${s.resolvedUrls.local[0]}?test&mute&fixedres&relic=none&seed=7&site=${site}&graphics=${level}`); await p.waitForFunction(() => window.__game && !window.__game.busy, null, { timeout: 60000 }); await p.waitForTimeout(2500);
      const r = await p.evaluate((kind) => { window.kind = kind;
        const g = window.__game, j = g.session.job, r = [...g.level.rooms].sort((a, b) => b.w * b.d - a.w * a.d)[0], c = g.camera, x = r.x + r.w / 2, z = r.z + r.d / 2 + 3, best = [1e9, 1e9, 1e9, 1e9]; j.monsters.length = 0;
        c.position.set(x, 1.6, z); c.lookAt(x, 1.3, z - 5); c.updateMatrixWorld(); const four = [0, 1, 2, 3].map((k) => ({ id: 900 + k, kind: window.kind, x: x - 1.5 + k, y: 0, z: z - 3 - k, yaw: Math.PI, state: 'hunt', speed: 5, frozen: false, zapped: 0 }));
        const eye = c.position; for (let n = 0; n < 6; n++) for (const k of [0, 1]) { const list = k ? four : []; for (let q = 0; q < 6; q++) g.place.monsters.update(1 / 60, list, () => null, eye); g.measure(3); best[k] = Math.min(best[k], g.measure(12)); const t = performance.now(); for (let q = 0; q < 200; q++) g.place.monsters.update(1 / 60, list, () => null, eye); best[2 + k] = Math.min(best[2 + k], (performance.now() - t) / 200); }
        return best;
      }, kind).catch((e) => e.message); await p.close(); (rows[kind] ||= [])[i] = r;
    }
  } finally { await b.close(); await s.close(); }
}
for (const [k, v] of Object.entries(rows)) v.forEach((r, i) => console.log(k.padEnd(10), i ? 'old' : 'new', typeof r === 'string' ? r.slice(0, 200) : `four of them: drawing +${(r[1] - r[0]).toFixed(2)} ms (view ${r[0].toFixed(2)}), moving ${r[3].toFixed(2)} ms`));
process.exit(0);
