// Runs the real sound engine in a headless browser whose output is switched off, and measures what would have come out of it:
// the loudest roar, whether anything passes the cap, whether a line goes with the monster that says it, and what headquarters plays.
//   node tools/sound-live.mjs [kind] [site] [seed]        about a minute; nothing is heard
import { createServer } from 'vite';
import { chromium } from 'playwright';
const [kind = 'landlord', site = 'underworld', seed = '1'] = process.argv.slice(2), fails = [], ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); if (!c) fails.push(m); };
const server = await createServer({ server: { port: 8798, strictPort: false }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } }), errors = [], asked = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && /sound|record|song|theme|decode|audio/i.test(m.text())) errors.push(m.text()); });
  page.on('request', (r) => { const n = /sounds\/(.+)\.mp3/.exec(r.url()); if (n) asked.push(n[1]); });
  await page.addInitScript(() => { // everything on its way to the speakers also goes past a meter
    const join = AudioNode.prototype.connect; window.meter = { peak: 0, sum: 0, n: 0, reset() { this.peak = this.sum = this.n = 0; } };
    AudioNode.prototype.connect = function (to, ...r) { if (to instanceof AudioDestinationNode) { const c = this.context; if (!c.meter) { c.meter = c.createAnalyser(); c.meter.fftSize = 4096; const d = new Float32Array(4096); setInterval(() => { c.meter.getFloatTimeDomainData(d); for (const v of d) { meter.peak = Math.max(meter.peak, Math.abs(v)); meter.sum += v * v; } meter.n += d.length; }, 60); } join.call(this, c.meter); } return join.call(this, to, ...r); };
  });
  const open = async (q) => { await page.goto(`${server.resolvedUrls.local[0]}?test&${q}`); await page.waitForFunction(() => window.__game, null, { timeout: 90000 }); await page.mouse.click(300, 180); await page.waitForFunction(() => !window.__game.busy, null, { timeout: 120000 }); };
  await open(`site=${site}&seed=${seed}&graphics=low`);
  const own = new RegExp(`^(say/)?${kind}`), strangers = asked.filter((n) => /(Roar|Step|Call|Talk|Hunt)$/.test(n) && !/^(hatch|norm)/.test(n) && !own.test(n)); ok(asked.includes(`${kind}Roar`), `${kind}'s own sounds came with the building (${asked.filter((n) => own.test(n)).length})`); ok(!strangers.length || site === 'museum', `nobody else's did ${strangers.slice(0, 3)}`);
  const loud = await page.evaluate(async (k) => {
    const { getSound } = await import('/src/core/sound.js'), s = getSound(false), wait = (ms) => new Promise((r) => setTimeout(r, ms)), out = {}, db = () => 20 * Math.log10(Math.sqrt(meter.sum / meter.n) + 1e-9); s.volume = 1;
    await wait(1500); meter.reset(); await wait(1500); out.quiet = db(); const at = [0, 1.6, 0], ear = { position: { x: 0, y: 1.6, z: 4 } }, keep = setInterval(() => s.listen(ear, 0), 16);
    meter.reset(); s.play('sting', { gain: 1.15, over: true }); s.speak('t', `${k}Roar`, { at, gain: 1.9, reach: 64 }); await wait(2200); out.roar = db(); out.peak = meter.peak; out.near = s.mouth('t', at); out.far = s.mouth('t', [0, 1.6, -40]); s.shut('t'); out.shut = s.mouth('t', at);
    const { SAID } = await import('/src/core/said.js'), line = Object.keys(SAID).find((n) => n.startsWith(k)); if (line) { await wait(4000); meter.reset(); out.line = s.speak('t', line, { at, gain: 1.7, reach: 34 }); await wait(1500); out.said = db(); } clearInterval(keep); return out;
  }, kind);
  console.log(`building ${loud.quiet.toFixed(0)} dB, roar at 4 m ${loud.roar.toFixed(0)} dB, peak ${loud.peak.toFixed(2)}${loud.line === undefined ? '' : `, a line ${loud.said.toFixed(0)} dB`}`);
  ok(loud.peak < 1, 'nothing gets past the cap'); ok(loud.roar > loud.quiet + 8, 'a roar is a roar'); ok(loud.near > 0.8 && loud.far < loud.near * 0.4 && !loud.shut, 'it goes where the monster goes, and stops when told'); if (loud.line !== undefined) ok(loud.line && loud.said > -40, 'a line is said');
  asked.length = 0; await open('graphics=low'); await page.waitForTimeout(6000);
  const first = asked.filter((n) => /^song-|^theme$/.test(n)); const heard = await page.evaluate(async () => { meter.reset(); await new Promise((r) => setTimeout(r, 1500)); return 20 * Math.log10(Math.sqrt(meter.sum / meter.n) + 1e-9); });
  ok(first.some((n) => n !== 'theme'), `headquarters puts a record on that is not the menu's: ${first.filter((n) => n !== 'theme')}`); ok(heard > -60, `and it can be heard (${heard.toFixed(0)} dB)`);
  ok(!errors.length, `no complaints ${errors.slice(0, 3)}`);
} finally { await browser.close(); await server.close(); }
process.exit(fails.length ? 1 : 0);
