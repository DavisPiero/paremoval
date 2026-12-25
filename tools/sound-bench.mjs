// Checks every sound without playing any: not silent, not clipped, no broken numbers, no
// click at the start, end or loop join.   node tools/sound-bench.mjs
import { RATE, RECIPES, render } from '../client/src/core/synth.js';
import { readdirSync, readFileSync, statSync } from 'node:fs';

let failed = 0, slowest = 0, total = 0;
const fail = (m) => { failed++; console.log(`FAIL ${m}`); };
for (const name of Object.keys(RECIPES)) {
  const t = performance.now(), b = render(name), ms = performance.now() - t, { loop } = RECIPES[name][2] || {};
  slowest = Math.max(slowest, ms); total += ms;
  let peak = 0, sum = 0, step = 0;
  for (let i = 0; i < b.length; i++) { if (!Number.isFinite(b[i])) { fail(`${name}: broken number at ${(i / RATE).toFixed(2)} s`); break; } peak = Math.max(peak, Math.abs(b[i])); sum += b[i] * b[i]; if (i) step = Math.max(step, Math.abs(b[i] - b[i - 1])); }
  const loud = Math.sqrt(sum / b.length);
  if (peak > 0.86 || peak < 0.8) fail(`${name}: peak ${peak.toFixed(2)}`);
  if (loud < 0.012) fail(`${name}: hardly a sound, ${loud.toFixed(3)}`);
  if (loop ? Math.abs(b.at(-1) - b[0]) > step * 1.2 + 0.02 : Math.abs(b.at(-1)) > 0.02) fail(`${name}: clicks at the ${loop ? 'join' : 'end'}`);
}
// Every sound asked for anywhere must exist.
const files = (d) => readdirSync(d).flatMap((f) => (statSync(`${d}/${f}`).isDirectory() ? files(`${d}/${f}`) : f.endsWith('.js') ? [`${d}/${f}`] : []));
for (const f of files('client/src')) for (const [, name] of readFileSync(f, 'utf8').matchAll(/(?:sfx|sound)\.(?:play|loop)\('(\w+)'/g)) if (!RECIPES[name]) fail(`${f} asks for "${name}", which is not in synth.js`);
console.log(`${Object.keys(RECIPES).length} sounds, slowest ${slowest.toFixed(0)} ms to make, ${total.toFixed(0)} ms in all`);
console.log(failed ? `${failed} check(s) failed` : 'all sounds are fine');
process.exit(failed ? 1 : 0);
