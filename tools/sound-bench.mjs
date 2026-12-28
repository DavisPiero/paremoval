// Checks the sounds without playing any: every file is there, every take lies inside its file,
// is loud enough and does not clip, and everything the game asks for exists. Needs ffmpeg.
//   node tools/sound-bench.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { SOUNDS } from '../client/src/core/sounds.js';
import { SAID } from '../client/src/core/said.js';
import { PAD, PLAYLIST, SONGS, beatOf, shuffled } from '../client/src/core/songs.js';
import { EMOTES } from '../shared/constants/emotes.js';
import { MONSTER_IDS } from '../shared/constants/goods.js';
import { VOICES, voiceFile } from '../shared/constants/voices.js';
import { HUMS } from './hums.mjs';
import { filter, knocks, melody, middle, rms } from './shape.mjs';
import * as MADE from './voices.mjs';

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
for (const kind of MONSTER_IDS) for (const what of ['Call', 'Talk', 'Hunt', 'Roar', 'Step']) { used.add(kind + what); if (!SOUNDS[kind + what]) fail(`no ${kind}${what}`); }
// Everything the building can do to you makes a sound that exists, in a mood that exists (core/unease.js).
{
  const { createUnease } = await import('../client/src/core/unease.js'), { SCARES } = await import('../shared/sim/scares.js'), { MOODS } = await import('../shared/constants/horror.js'), { SITE_IDS } = await import('../shared/levels/sites.js');
  let made = 0; const ask = (name) => { made++; used.add(name); if (!SOUNDS[name]) fail(`unease asks for "${name}", which does not exist`); };
  const unease = createUnease({ play: ask, loop: ask, hush() {} }, { lodger: ['lodgerStep', 0.85, 0.8] }), sim = { level: { rooms: [[0, 0], [10, 0], [0, 12], [-12, 0], [0, -22], [24, 0]].map(([x, z], id) => ({ id, x, z, w: 8, d: 8 })) } }, cur = { x: 4, z: 4, out: 0 }, now = { sim, me: 'me', cur, yaw: 0 };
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
// ---- What each monster has of its own: a roar, its steps, and what it says ----
const db = (v) => 20 * Math.log10(v + 1e-9), size = (f) => (existsSync(f) ? statSync(f).size : 0), take = (w, name, k) => { const [a, l] = SOUNDS[name].at[k]; return w.slice(Math.round(a * RATE), Math.round((a + l) * RATE)); };
const BANDS = [60, 120, 200, 320, 500, 750, 1100, 1600, 2300, 3300, 4700, 6800];
// What a sound is like: how strong it is in each band, moment by moment (dB under the whole of it).
const likeness = (x, parts = 6) => { const all = rms(x), n = Math.floor(x.length / parts); return BANDS.flatMap((hz) => { const y = filter(filter(x, RATE, 'high', hz / 1.25), RATE, 'low', hz * 1.25); return Array.from({ length: parts }, (_, i) => Math.max(-45, db(rms(y, i * n, (i + 1) * n) / all))); }); };
const apart = (a, b) => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length);
{
  for (const [what, least] of [['Roar', 4], ['Step', 3]]) { // no two alike: at least so many dB apart, on the average of every band and moment
    const own = MONSTER_IDS.filter((k) => SOUNDS[k + what]).map((k) => [k, likeness(take(read(k + what), k + what, 0).slice(0, what === 'Roar' ? 2.4 * RATE : undefined))]); let near = [Infinity];
    own.forEach(([a, x], i) => own.slice(i + 1).forEach(([b, y]) => { const d = apart(x, y); if (d < near[0]) near = [d, a, b]; if (d < least) fail(`the ${what.toLowerCase()}s of ${a} and ${b} are too much alike (${d.toFixed(1)} dB)`); }));
    console.log(`${what.toLowerCase()}s: the two most alike are ${near[1]} and ${near[2]}, ${near[0].toFixed(1)} dB apart`);
  }
  for (const k of MONSTER_IDS) {
    const w = read(`${k}Roar`), x = take(w, `${k}Roar`, 0), loud = db(rms(x, 0, 2 * RATE)), low = db(rms(filter(x, RATE, 'low', 250, { twice: true })) / rms(x)), high = db(rms(filter(x, RATE, 'high', 300, { twice: true })) / rms(x));
    if (loud < -20) fail(`${k} roars at ${loud.toFixed(0)} dB: that is not a roar`); if (high < -9) fail(`${k}'s roar has nothing in it that a laptop can play`); if (low < -26) fail(`${k}'s roar weighs nothing`);
    const s = SOUNDS[`${k}Step`].at.length; if (s < 10 || s % 2) fail(`${k} has ${s} steps, not five of each foot`);
    else { const f = read(`${k}Step`), a = likeness(take(f, `${k}Step`, 0), 3), b = likeness(take(f, `${k}Step`, 1), 3); if (apart(a, b) < 2) fail(`${k}'s left foot sounds like its right`); }
  }
}
// No xylophones: nothing of a monster's is a row of short struck notes (El Sibone's roar once had 90 of them, a sack of bones: 7 a second here).
{
  const most = { Roar: 3.5, Call: 4, Hunt: 8, Talk: 1.6, Step: 9 }, but = { rerunCall: 10 }, worst = {}; // (a radio that loses its station, over a torn tape)
  for (const kind of MONSTER_IDS) for (const what of Object.keys(most)) {
    const name = kind + what, w = read(name); let n = 0, long = 0; for (const [a, l] of SOUNDS[name].at) { n += knocks(w.slice(Math.round(a * RATE), Math.round((a + l) * RATE) + 3000), RATE).length; long += l; }
    const each = n / long; if (each > (but[name] || most[what])) fail(`${name}: ${each.toFixed(1)} struck notes a second, like a xylophone`); if (!but[name] && each > (worst[what]?.[0] || 0)) worst[what] = [each, kind];
  }
  const half = (x) => Float32Array.from({ length: x.length >> 1 }, (_, i) => (x[2 * i] + x[2 * i + 1]) / 2);
  for (const [name, how] of [['clicks', { len: 2 }], ['joint', { len: 1, many: 30 }], ['foot', { len: 0.5, hard: 0.8 }]]) if (knocks(half(MADE[name](how, 3)), RATE).length > 2) fail(`voices.mjs: ${name} rings`);
  if (knocks(half(MADE.chime({ len: 2, hits: Array.from({ length: 14 }, (_, i) => [0.05 + i * 0.13, 0.5]), tones: [[700, 0.012, 1], [1932, 0.007, 0.6]], spread: 0.8 }, 5)), RATE).length < 10) fail('this check no longer hears a xylophone'); // so that it cannot go deaf
  console.log(`struck notes a second, the most: ${Object.entries(worst).map(([w, [n, k]]) => `${k}${w} ${n.toFixed(1)}`).join(', ')}`);
}
// El Sibone hums our own songs: the tune is there, a little flat, and every song has one, near and far.
{
  const say = []; for (const song of ['theme', 'nightshift', 'error', 'shuffle', 'payday']) if (!HUMS.some((h) => h.song === song)) fail(`nobody hums ${song}`);
  for (const [name, much] of [['lodgerHum', 0.8], ['lodgerHumFar', 0.6]]) {
    const w = read(name); if (SOUNDS[name].at.length !== HUMS.length) fail(`${name}: ${SOUNDS[name].at.length} hums, not ${HUMS.length}`);
    HUMS.forEach(({ song, notes, down, slow }, k) => {
      const m = melody(take(w, name, k), RATE), beside = notes.map(([q, n, l]) => { const a = Math.round((0.45 + (q + l * 0.35) * slow) * 100), b = Math.max(a + 5, Math.round((0.45 + (q + l * 0.85) * slow) * 100)), here = m.slice(a, b).filter(Boolean); return here.length ? middle(here) - (n - down) : 99; });
      const right = beside.filter((v) => Math.abs(v) < 1.6).length / notes.length, flat = middle(beside); if (right < much) fail(`${name} ${k} (${song}): only ${Math.round(right * 100)}% of the notes are of the tune`);
      if (name === 'lodgerHum') { say.push(`${song} ${flat.toFixed(2)}`); if (!beside.some((v) => Math.abs(v) > 0.25)) fail(`hum ${k} is in tune`); }
    });
  }
  console.log(`hums, how far beside the note (half notes): ${say.join(', ')}`);
}
// The sting is short, and nothing in it goes on ringing: at its end it is far down, and no single note stands out of the rest.
{
  const w = read('sting'); SOUNDS.sting.at.forEach(([, long], k) => {
    const x = take(w, 'sting', k), tail = x.slice(Math.floor(x.length * 0.55)), all = rms(tail); if (long > 0.7) fail(`the sting takes ${long} s`);
    let tone = 0; for (let hz = 180; hz < 6000; hz *= 1.03) tone = Math.max(tone, rms(filter(tail, RATE, 'band', hz, { q: 25 })) / all); // one note, in a tail that is mostly noise, is a small part of it
    if (tone > 0.5) fail(`the sting rings: one note is ${Math.round(tone * 100)}% of its end`); const left = db(rms(x, Math.floor(x.length * 0.88)) / rms(x)); if (left > -10) fail(`the sting does not stop (${left.toFixed(0)} dB)`);
    if (!k) console.log(`the sting: ${long} s, its strongest single note is ${Math.round(tone * 100)}% of its end`);
  });
  if (SOUNDS.alert) fail('the alarm that went off when you were seen is back');
}
// Every line has its recording, as long as the list says, loud enough and not clipping.
{
  let lines = 0, heavy = 0; const most = {};
  for (const [kind, moments] of Object.entries(VOICES)) for (const [moment, list] of Object.entries(moments)) list.forEach((text, n) => {
    const name = voiceFile(kind, moment, n), file = `${DIR}/say/${name}.mp3`; lines++; if (!existsSync(file) || !SAID[name]) { fail(`"${text}" (${name}) was never recorded: node tools/build-voices.mjs ${name}`); return; }
    const w = read(`say/${name}`), peak = w.reduce((m, v) => Math.max(m, Math.abs(v)), 0), loud = db(rms(w)); heavy += size(file); most[kind] = (most[kind] || 0) + size(file);
    if (Math.abs(w.length / RATE - SAID[name]) > 0.2) fail(`${name} is ${(w.length / RATE).toFixed(2)} s, the list says ${SAID[name]}`); if (peak > 1.3) fail(`${name} clips, ${peak.toFixed(2)}`); if (loud < -24 || loud > -9) fail(`${name} is ${loud.toFixed(0)} dB`);
    if (SAID[name] < 0.25 + 0.17 * text.split(' ').length) fail(`${name} is too short to hold "${text}"`);
  });
  for (const n of Object.keys(SAID)) if (!Object.entries(VOICES).some(([k, m]) => Object.entries(m).some(([o, l]) => l.some((_, i) => voiceFile(k, o, i) === n)))) fail(`${n} is recorded but nobody says it`);
  bytes += heavy; const first = Object.keys(SOUNDS).filter((n) => !MONSTER_IDS.some((k) => new RegExp(`^${k}(Call|Talk|Hunt|Roar|Step|Hum|HumFar)$`).test(n))).reduce((s, n) => s + size(`${DIR}/${n}.mp3`), 0), own = Math.max(...MONSTER_IDS.map((k) => ['Call', 'Talk', 'Hunt', 'Roar', 'Step', 'Hum', 'HumFar'].reduce((s, w) => s + size(`${DIR}/${k}${w}.mp3`), 0)));
  console.log(`${lines} spoken lines, ${(heavy / 1e6).toFixed(1)} MB; the loading screen waits for ${(first / 1e6).toFixed(1)} MB and at most ${(own / 1e6).toFixed(1)} MB for each monster in the building; ${(Math.max(...Object.values(most)) / 1e3).toFixed(0)} kB of talk comes after it`);
}
// The loudspeaker at headquarters: every record is there and about as loud as the theme, the quiet ones last a minute, and the order is never the same.
{
  const theme = rms(read('theme'));
  for (const id of PLAYLIST) { if (!existsSync(`${DIR}/${id}.mp3`)) { fail(`no record ${id}`); continue; } const w = read(id), loud = db(rms(w) / theme); if (Math.abs(loud) > 3.5) fail(`${id}: ${loud.toFixed(1)} dB from the theme`); if (w.length / RATE < 58) fail(`${id} lasts only ${(w.length / RATE).toFixed(0)} s`); if (!Object.values(SONGS).some((o) => o.file === id)) bytes += size(`${DIR}/${id}.mp3`); }
  const orders = new Set(); for (let i = 0; i < 40; i++) { const next = shuffled(PLAYLIST, 'theme'), heard = Array.from({ length: PLAYLIST.length * 5 }, next); if (heard[0] === 'theme') fail('headquarters starts with the song of the menu again'); if (heard.some((v, k) => v === heard[k - 1])) fail('the same record twice running'); if (new Set(heard.slice(0, PLAYLIST.length)).size !== PLAYLIST.length) fail('a record is left out'); orders.add(heard.slice(0, 9).join()); }
  if (orders.size < 39) fail('the order of the records repeats itself');
}
// It plays right: the foley, given a monster and the news, with an ear that only writes down what it was asked.
{
  const { createFoley } = await import('../client/src/core/foley.js'); const log = []; let mouth = 0;
  const sfx = new Proxy({ play: (n, o) => log.push([n, o]), speak: (id, n, o) => { log.push([n, o]); mouth = 1; }, shut: () => { log.push(['(shut)']); mouth = 0; }, mouth: () => mouth, loop: (n) => log.push([n]) }, { get: (t, k) => t[k] || (() => {}), set: () => true }), foley = createFoley(sfx);
  const cur = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, hide: -1, grounded: true, mode: 'walk', health: 100, out: 0, landings: 0 }, view = { stage: { kind: 'hq' }, items: [], traps: [], cart: null }, sim = { level: { rooms: [] }, leaves: [], world: { castRay: () => null }, R: { Ray: class {}, QueryFilterFlags: {} } };
  const go = (m, news = [], n = 1, items = []) => { for (let i = 0; i < n; i++) foley.update(1 / 60, { sim, view, me: 'me', cur, feel: { stride: 0 }, camera: { position: { x: 0, y: 1.6, z: 0 } }, yaw: 0, monsters: m ? [m] : [], others: [], cartSpeed: 0, items, news: i ? [] : news }); }, names = () => log.map(([n]) => n), later = () => new Promise((k) => setTimeout(k, 140));
  for (const kind of MONSTER_IDS) {
    foley.reset(); log.length = 0; mouth = 0; const m = { id: 7, kind, x: 0, y: 0, z: -8, yaw: 0, speed: 2, state: 'roam' }; go(m, [], 5); m.state = 'notice'; go(m, [['roar', 7, kind, 0, 0, -8]], 3); await later();
    if (names().filter((n) => n === `${kind}Roar`).length !== 1) fail(`${kind} sees you and roars ${names().filter((n) => n === `${kind}Roar`).length} times`); if (!names().includes('sting')) fail(`${kind} sees you and there is no sting`);
    m.state = 'hunt'; m.speed = 6; log.length = 0; go(m, [], 300); const steps = log.filter(([n]) => n === `${kind}Step`).map(([, o]) => o.take); if (steps.length < 10) fail(`${kind} hunts and takes ${steps.length} steps in 5 s`); steps.forEach((t, i) => { if (i && t % 2 === steps[i - 1] % 2) fail(`${kind} hops on one leg`); if (i > 1 && t === steps[i - 2]) fail(`${kind}: the same step twice`); });
    m.state = 'fake'; m.speed = 0; log.length = 0; go(m, [], 600); const said = names().filter((n) => !['airHq', '(shut)'].includes(n)); if (said.join() !== 'collapse') fail(`${kind} plays dead and you hear ${said.join(', ') || 'nothing at all'}`);
    foley.reset(); mouth = 0; log.length = 0; const g = { ...m, ghost: true, state: 'roam', speed: 2 }; go(g, [['roar', 7, kind, 0, 0, -8]], 600); await later(); if (names().some((n) => ![`${kind}Step`, 'airHq'].includes(n))) fail(`a sighting of ${kind} makes other sounds than steps: ${[...new Set(names())]}`);
  }
  foley.reset(); mouth = 0; log.length = 0; const m = { id: 7, kind: 'lodger', x: 0, y: 0, z: -8, yaw: 0, speed: 0, state: 'search' }; go(m, [], 5); go(m, [['say', 7, 'lodger', 'search', 1, 0, 1, -8]], 60); if (names().filter((n) => n === 'lodgerSaySearch1').length !== 1) fail('El Sibone was told to speak and did not'); if (names().some((n) => /Talk|Hum/.test(n))) fail('it mutters through its own words');
  { // El Sibone hums: near when he is far, far when he is near, never the same tune twice running, never over his own words.
    foley.reset(); mouth = 0; log.length = 0; const h = { ...m, id: 9, state: 'roam', speed: 0, z: -20 }; for (let i = 0; i < 9; i++) { mouth = 0; go(h, [], 1300); } const hums = log.filter(([n]) => /Hum/.test(n)); if (hums.length < 6) fail(`El Sibone hums ${hums.length} times in three minutes`);
    if (hums.some(([n]) => n !== 'lodgerHum')) fail('El Sibone is far and sounds far'); hums.forEach(([, o], i) => { if (i && o.take === hums[i - 1][1].take) fail('the same hum twice running'); });
    h.z = -5; log.length = 0; for (let i = 0; i < 3; i++) { mouth = 0; go(h, [], 1300); } if (!log.some(([n]) => n === 'lodgerHumFar') || log.some(([n]) => n === 'lodgerHum')) fail('El Sibone is near and sounds near');
  }
  log.length = 0; go(null, [], 120, [{ id: 3, x: 1, y: 0, z: 0, slot: -1, burst: 30 }]); const slow = names().filter((n) => n === 'canRattle').length; foley.reset(); log.length = 0; go(null, [], 120, [{ id: 3, x: 1, y: 0, z: 0, slot: -1, burst: 2 }]); if (names().filter((n) => n === 'canRattle').length <= slow + 3) fail(`a can about to burst does not rattle faster (${slow}, ${names().filter((n) => n === 'canRattle').length})`);
  for (const what of ['taserHit', 'foamSet', 'mineSet', 'mineClick', 'mineBang', 'lure', 'scoop', 'wallkick', 'tock']) { log.length = 0; go(null, [[what, 'x', 1, 0, 1, 'me']]); if (!names().includes(what)) fail(`${what} is not heard`); } for (const [gun, name] of [['taser', 'gunTaser'], ['foam', 'gunFoam']]) { log.length = 0; go(null, [['shot', 'me', gun, 1, { x: 0, y: 0, z: 0 }]]); if (!names().includes(name)) fail(`${name} is not heard`); }
}
const idle = Object.keys(SOUNDS).filter((n) => !used.has(n));
if (idle.length) console.log(`never used: ${idle.join(', ')}`);
console.log(`${Object.keys(SOUNDS).length} sounds, ${(bytes / 1e6).toFixed(1)} MB with the songs`);
console.log(failed ? `${failed} check(s) failed` : 'all sounds are fine');
process.exit(failed ? 1 : 0);
