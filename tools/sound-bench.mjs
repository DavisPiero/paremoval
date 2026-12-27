// Checks the sounds without playing any: every file is there, every take lies inside its file,
// is loud enough and does not clip, and everything the game asks for exists. Needs ffmpeg.
//   node tools/sound-bench.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { SOUNDS } from '../client/src/core/sounds.js';
import { PAD, SONGS, beatOf } from '../client/src/core/songs.js';
import { EMOTES } from '../shared/constants/emotes.js';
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
// The songs of the emotes: there, long enough for their bars, as loud as the theme, and every dance has one.
{
  const rms = (w) => Math.sqrt(w.reduce((s, v) => s + v * v, 0) / w.length), theme = rms(read('theme'));
  for (const { id, long } of EMOTES) if (!long && !SONGS[id]) fail(`${id} is danced to nothing`);
  for (const [id, { file, from, bars }] of Object.entries(SONGS)) {
    if (!existsSync(`${DIR}/${file}.mp3`)) { fail(`${id}: no song`); continue; }
    const w = read(file), long = w.length / RATE, needs = PAD + (from + bars) * 4 * beatOf(id), loud = 20 * Math.log10(rms(w) / theme); if (file !== 'theme') bytes += statSync(`${DIR}/${file}.mp3`).size;
    if (long < needs || (file !== 'theme' && long > needs + 0.4)) fail(`${id}: the song is ${long.toFixed(2)} s, its bars take ${needs.toFixed(2)}`);
    if (Math.abs(loud) > 2) fail(`${id}: ${loud.toFixed(1)} dB from the theme`);
  }
}
const files = (d) => readdirSync(d).flatMap((f) => (statSync(`${d}/${f}`).isDirectory() ? files(`${d}/${f}`) : f.endsWith('.js') ? [`${d}/${f}`] : []));
const used = new Set();
for (const f of files('client/src')) if (!f.endsWith('/sounds.js')) { const text = readFileSync(f, 'utf8'); for (const [, name] of text.matchAll(/(?:sfx|sound)\.(?:play|loop)\('(\w+)'/g)) { used.add(name); if (!SOUNDS[name]) fail(`${f} asks for "${name}", which does not exist`); } for (const name of Object.keys(SOUNDS)) if (new RegExp(`['"]${name}['"]`).test(text)) used.add(name); }
for (const kind of MONSTER_IDS) for (const what of ['Call', 'Talk', 'Hunt']) { used.add(kind + what); if (!SOUNDS[kind + what]) fail(`no ${kind}${what}`); }
// Everything the building can do to you makes a sound that exists, in a mood that exists (core/unease.js).
{
  const { createUnease } = await import('../client/src/core/unease.js'), { SCARES } = await import('../shared/sim/scares.js'), { MOODS } = await import('../shared/constants/horror.js'), { SITE_IDS } = await import('../shared/levels/sites.js');
  let made = 0; const ask = (name) => { made++; used.add(name); if (!SOUNDS[name]) fail(`unease asks for "${name}", which does not exist`); };
  const unease = createUnease({ play: ask, loop: ask, hush() {} }, { lodger: ['bare', 0.85, 0.8] }), sim = { level: { rooms: [[0, 0], [10, 0], [0, 12], [-12, 0], [0, -22], [24, 0]].map(([x, z], id) => ({ id, x, z, w: 8, d: 8 })) } }, cur = { x: 4, z: 4, out: 0 }, now = { sim, me: 'me', cur, yaw: 0 };
  const more = { cry: 'lodger', spared: 'lodger', pace: [5, 1, 'lodger'], drag: [5, 1], overhead: [5, 1], vents: [5, 1], chains: [5, 1], rail: [5, 1], train: [5, 1], steps: 4, hush: 3, game: [0, 5], set: [0, 5], prints: [5, 1] }, quiet = ['ajar', 'moved', 'prints', 'door', 'lamps', 'watch', 'cross', 'hush']; // seen, not heard (or heard elsewhere)
  for (const { id } of [...SCARES, ...['howl', 'boo', 'spared', 'ear', 'handle'].map((id) => ({ id }))]) {
    unease.reset(); made = 0; unease.hear([['trick', id === 'howl' ? 0 : 'me', id, 1, 1, 1, more[id] ?? 0]], now);
    for (let i = 0; i < 60; i++) { if (i % 20 === 0) unease.stepped(); unease.update(0.1, { ...now, site: null, walking: i < 30, fear: 0, step: 'step' }); }
    if (!made && !quiet.includes(id)) fail(`"${id}" happens and nobody hears it`);
  }
  for (const site of SITE_IDS) for (const mood of MOODS) { unease.reset(); unease.hear([['trick', 'me', 'mood', 0, 0, 0, [MOODS.indexOf(mood), 50, '']]], now); for (let i = 0; i < 6000; i++) unease.update(0.1, { ...now, site, walking: false, fear: 0, step: 'step', airs: 'airHouse' }); }
}
// The garage at headquarters rings the way a room that size does, and nobody pants any more (core/lobby.js).
{
  const { answer, acoustics, SPEAKER } = await import('../client/src/core/lobby.js'), { HQ } = await import('../shared/levels/hq.js'), rate = 24000, [l, r] = await answer(rate), g = HQ.rooms.find((o) => o.theme === 'garage'), bands = acoustics();
  if (!(SPEAKER[0] > g.x && SPEAKER[0] < g.x + g.w && SPEAKER[2] > g.z && SPEAKER[2] < g.z + g.d && SPEAKER[1] < g.h)) fail('the loudspeaker hangs outside the garage');
  if (l.some((v) => !Number.isFinite(v)) || r.some((v) => !Number.isFinite(v))) fail('the garage answers with nonsense');
  // Its measured ring (Schroeder: what is left after each moment, from 5 to 35 dB down) against the one worked out from its walls.
  const left = new Float64Array(l.length + 1); for (let i = l.length - 1; i >= 0; i--) left[i] = left[i + 1] + l[i] ** 2;
  const at = (db) => left.findIndex((v) => v < left[0] * 10 ** (-db / 10)) / rate, rings = (at(35) - at(5)) * 2, mid = bands.find((b) => b.hz === 1000).rt;
  if (Math.abs(rings / mid - 1) > 0.3) fail(`the garage rings ${rings.toFixed(2)} s, its walls say ${mid.toFixed(2)} s`);
  if (bands.at(-1).rt > mid * 0.6) fail('the garage does not swallow the highest notes');
  const small = acoustics({ w: 6, d: 6, h: 3 }).find((b) => b.hz === 1000).rt; if (small >= mid) fail('a small room rings longer than the garage');
  if (SOUNDS.breath) fail('the player breathes again');
  console.log(`headquarters rings for ${rings.toFixed(2)} s`);
}
const idle = Object.keys(SOUNDS).filter((n) => !used.has(n));
if (idle.length) console.log(`never used: ${idle.join(', ')}`);
console.log(`${Object.keys(SOUNDS).length} sounds, ${(bytes / 1e6).toFixed(1)} MB with the songs`);
console.log(failed ? `${failed} check(s) failed` : 'all sounds are fine');
process.exit(failed ? 1 : 0);
