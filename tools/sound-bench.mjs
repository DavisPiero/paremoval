// Checks the sounds without playing any: every file is there, every take lies inside its file,
// is loud enough and does not clip, and everything the game asks for exists. Needs ffmpeg.
//   node tools/sound-bench.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { SOUNDS } from '../client/src/core/sounds.js';
import { MONSTER_IDS } from '../shared/constants/goods.js';

const DIR = 'client/public/sounds', RATE = 22050;
let failed = 0, bytes = 0;
const fail = (m) => { failed++; console.log(`FAIL ${m}`); };
const read = (name) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-i', `${DIR}/${name}.mp3`, '-ac', '1', '-ar', RATE, '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
for (const [name, { at }] of Object.entries(SOUNDS)) {
  if (!existsSync(`${DIR}/${name}.mp3`)) { fail(`${name}: no file`); continue; }
  bytes += statSync(`${DIR}/${name}.mp3`).size;
  const wave = read(name);
  at.forEach(([from, len], i) => {
    if ((from + len) * RATE > wave.length + RATE * 0.06) fail(`${name} take ${i}: runs past the end of its file`);
    let peak = 0; for (let k = Math.floor(from * RATE); k < Math.min(wave.length, (from + len) * RATE); k++) peak = Math.max(peak, Math.abs(wave[k]));
    if (peak < 0.03) fail(`${name} take ${i}: hardly a sound, ${peak.toFixed(3)}`);
    // An mp3 comes back a little louder than it went in; everything is played quieter than that.
    if (peak > 1.4) fail(`${name} take ${i}: clips, ${peak.toFixed(2)}`);
  });
}
if (!existsSync(`${DIR}/theme.mp3`)) fail('no theme'); else bytes += statSync(`${DIR}/theme.mp3`).size;
const files = (d) => readdirSync(d).flatMap((f) => (statSync(`${d}/${f}`).isDirectory() ? files(`${d}/${f}`) : f.endsWith('.js') ? [`${d}/${f}`] : []));
const used = new Set();
for (const f of files('client/src')) if (!f.endsWith('/sounds.js')) { const text = readFileSync(f, 'utf8'); for (const [, name] of text.matchAll(/(?:sfx|sound)\.(?:play|loop)\('(\w+)'/g)) { used.add(name); if (!SOUNDS[name]) fail(`${f} asks for "${name}", which does not exist`); } for (const name of Object.keys(SOUNDS)) if (new RegExp(`['"]${name}['"]`).test(text)) used.add(name); }
for (const kind of MONSTER_IDS) for (const what of ['Call', 'Talk']) { used.add(kind + what); if (!SOUNDS[kind + what]) fail(`no ${kind}${what}`); }
const idle = Object.keys(SOUNDS).filter((n) => !used.has(n));
if (idle.length) console.log(`never used: ${idle.join(', ')}`);
console.log(`${Object.keys(SOUNDS).length} sounds, ${(bytes / 1e6).toFixed(1)} MB with the theme`);
console.log(failed ? `${failed} check(s) failed` : 'all sounds are fine');
process.exit(failed ? 1 : 0);
