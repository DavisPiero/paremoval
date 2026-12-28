// What the six clever monsters say (shared/constants/voices.js), as recordings: client/public/sounds/say/<name>.mp3,
// and how long each is in client/src/core/said.js.
//   node tools/build-voices.mjs [lodger matronSpot0 clown* ...]     make them (only those)
//   node tools/build-voices.mjs check [second] [names]              have a computer listen to the finished files and write down what it hears
//   node tools/build-voices.mjs fix [names]                         the same, and tries other ways of saying what it got wrong (put what it prints in TAKES)
//   node tools/build-voices.mjs flat                                which lines go up and down the least (candidates for ACTED)
//   node tools/build-voices.mjs reel2                               review/voices-reel-2.mp3: the roar and hums of El Sibone, and the lines in ACTED
//   node tools/build-voices.mjs reel                                review/voices-reel.mp3: a few lines of each, and all the roars
// The words are spoken by Kokoro (kokoro.mjs: how to get it, and why it may go with the game); the throat they come out of is ours
// (shape.mjs). The listeners are Whisper and Moonshine (MIT), only used here. Needs ffmpeg.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { VOICES, voiceFile } from '../shared/constants/voices.js';
import { HOME, R, lib, spoken } from './kokoro.mjs';
import { acted, crush, dice, filter, hiss, melody, mix, mouthOf, moves, outline, repitch, rms, room, same, wobble } from './shape.mjs';

const OUT = 'client/public/sounds/say', TAU = Math.PI * 2;
const args = process.argv.slice(2), job = ['check', 'fix', 'reel', 'reel2', 'flat'].includes(args[0]) ? args.shift() : 'make', second = args[0] === 'second' && !!args.shift();
const fits = (kind, name) => !args.length || args.some((o) => o === kind || o === name || (o.endsWith('*') && name.startsWith(o.slice(0, -1))));
const ffmpeg = (list, input) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...list], { maxBuffer: 1 << 28, ...(input && { input }) });
const floats = (b) => new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3)));
const read = (file, rate = R) => floats(ffmpeg(['-i', file, '-ac', '1', '-ar', String(rate), '-f', 'f32le', '-']));

// ---- The throats: every one of them its own ----
// x: the plain voice. n: a number of its own, for whatever is by chance. w: how wrong it is (1; less for a line nobody would understand).
const breath = (x, n) => mouthOf(x, R, hiss(n));
const level = (x) => same(x, 0.1);
const animals = {}; // a real animal's throat, for one who is half animal
const animal = (id, rate) => { const f = animals[id + rate] ||= filter(floats(ffmpeg(['-i', `.cache/sounds/wild/${id}`, '-ac', '1', '-af', `asetrate=${Math.round(44100 * rate)},aresample=${R}`, '-ar', String(R), '-f', 'f32le', '-'])), R, 'high', 60); return f; };

const THROATS = {
  // El Sibone: an old man with no water in him, talking right beside your ear. Half of it is only air, and the cords creak.
  lodger: { blend: { bm_george: 0.5, bm_lewis: 0.3, am_santa: 0.2 }, pace: 0.86, make(x, n, w) {
    x = level(repitch(x, R, 0.86)); const r = dice(n), dry = level(breath(x, n)), e = outline(x, R, 0.03); let p = 0, k = 1;
    const creak = x.map((v, i) => { p += (31 + 7 * Math.sin(i / R * 3)) / R; if (p >= 1) { p -= 1; k = 0.25 + 0.75 * r(); } return v * (1 - 0.75 * k * p * (1.25 - e[i])); });
    let y = mix([creak, 0.8], [x, 0.7 * (1 - w)], [dry, 0.75 * w]); y = filter(filter(y, R, 'high', 95), R, 'peak', 2900, { gain: 5, q: 0.8 });
    return room(crush(level(y), 3), R, 0.22, 0.12, 0.7);
  } },
  // The Matron: a kind voice, a bit too even. An octave under it something says the same words, and it is not quite with her.
  matron: { blend: { bf_emma: 0.55, bf_isabella: 0.3, af_nicole: 0.15 }, pace: 0.94, make(x, n, w) {
    x = level(repitch(x, R, (t) => 0.97 + 0.012 * Math.sin(t * 9))); const under = level(filter(repitch(x, R, 0.5), R, 'high', 70)), wet = level(breath(repitch(x, R, 0.84), n));
    const late = Math.round(0.035 * R), y = mix([x, 0.9], [crush(under, 4), 0.3 * w, late], [wet, 0.24 * w, late * 2]);
    return room(filter(filter(y, R, 'high', 110), R, 'peak', 3300, { gain: 3 }), R, 0.9, 0.22, 0.7);
  } },
  // Mister Jolly: it goes up and down like a fairground, and then the floor drops out from under it.
  clown: { blend: { am_puck: 0.55, bm_fable: 0.3, am_fenrir: 0.15 }, pace: 0.96, make(x, n, w, k) {
    const long = x.length / R, falls = long * (0.5 + 0.12 * (k % 3)), y = level(repitch(x, R, (t) => { const s = 1.2 * 2 ** (w * (2.8 * Math.sin(t * TAU * 1.45 + k) + 1.2 * Math.sin(t * TAU * 5.5)) / 12); return t < falls ? s : s + (0.62 + 0.3 * (1 - w) - s) * Math.min(1, (t - falls) / 0.3); }));
    const low = level(repitch(y, R, 0.5)), e = (i) => Math.min(1, Math.max(0, (i / R - falls) / 0.25)), rough = y.map((v, i) => v * (1 - 0.55 * w * e(i) * (0.5 + 0.5 * Math.sin((TAU * 37 * i) / R))));
    return room(crush(level(mix([rough, 1], [low.map((v, i) => v * e(i)), 0.55 * w], [breath(y, n), 0.1])), 4), R, 0.7, 0.22, 0.6);
  } },
  // The Landlord: a voice three storeys high that never hurries. The words come through the boards, the rest through your shoes.
  landlord: { blend: { bm_lewis: 0.4, am_onyx: 0.35, bm_daniel: 0.25 }, pace: 0.9, make(x, n, w) {
    const big = level(repitch(x, R, 0.73 + 0.09 * (1 - w), 1.14)), under = level(filter(repitch(big, R, 0.5), R, 'low', 420)), air = level(breath(big, n)), e = outline(big, R, 0.09), r = dice(n); let a = 0, b = 0;
    const floor = big.map((_, i) => { a += (r() * 2 - 1 - a) * 0.014; b += (a - b) * 0.014; return b * 5 * e[i]; });
    let y = mix([crush(big, 4), 0.95], [crush(under, 5), 0.5 * w], [air, 0.3], [floor, 0.6]); y = filter(filter(y, R, 'high', 42), R, 'peak', 2100, { gain: 6, q: 0.7 });
    return room(y, R, 1.9, 0.2 * w, 0.3);
  } },
  // Uncle Barnaby: a tape for children, played ten thousand times, and at the same moment whoever is shut in behind it.
  // Which of the two you hear best depends on whose line it is (INSIDE).
  mascot: { blend: { am_michael: 0.45, am_puck: 0.4, am_adam: 0.15 }, pace: 0.98, async make(x, n, w, k, text, inside, how) {
    let tape = level(repitch(x, R, 1.04)); tape = wobble(tape, R, (inside ? 0.45 : 0.28) * w); tape = filter(filter(tape, R, 'high', 330, { twice: true }), R, 'low', 4600, { twice: true }); tape = crush(level(tape), 4); const r = dice(n); tape = tape.map((v) => v + (r() - 0.5) * 0.02);
    const voice = { blend: { af_sky: 0.4, af_heart: 0.35, af_nicole: 0.25 }, pace: 0.86 }; let kid = how ? await feel(text, { ...how, voice }) : await spoken(text, { ...voice, lead: LEAD(text) }); kid = level(repitch(kid, R, (t) => 1.2 * (1 + 0.015 * Math.sin(t * TAU * 6.3))));
    kid = level(mix([kid, 0.8], [level(breath(kid, n + 1)), (inside ? 0.35 : 0.55) * w])); kid = room(filter(kid, R, 'low', inside ? 7500 : 2100), R, 0.5, inside ? 0.2 : 0.5, 0.35);
    return inside ? mix([level(kid), 1], [tape, 0.13 * w, Math.round(0.1 * R)]) : mix([level(tape), 0.95], [level(kid), 0.24 * w, Math.round(0.16 * R)]);
  } },
  // The Exhibit: the mouth of a man, the throat of a crocodile. The words are forced through it one at a time.
  exhibit: { blend: { am_fenrir: 0.5, am_onyx: 0.3, bm_daniel: 0.2 }, pace: 0.82, make(x, n, w) {
    x = level(repitch(x, R, 0.76, 1.06)); const from = animal('gator.ogg', 0.9), skip = (n * 7919) % (from.length >> 1), r = dice(n); let p = 0, g = 0, hz = 44;
    const throat = level(mouthOf(x, R, (i) => { p += hz / R; if (p >= 1) { p -= 1; hz = 38 + 22 * r(); g = 0.5 + r() * 0.9; } return (p < 0.12 ? g * (1 - p / 0.12) : -0.06) + (from[(skip + i) % from.length] || 0) * 1.5 + (r() - 0.5) * 0.35; }, { clear: 0.9 }));
    const e = outline(x, R, 0.05), y = mix([crush(x, 5), 0.6 + 0.6 * (1 - w)], [crush(throat, 3), 0.85 * w], [animal('gatorHiss.ogg', 0.8).slice(skip % 40000, (skip % 40000) + x.length).map((v, i) => v * e[i] * 0.4), 0.5]);
    return room(filter(filter(y, R, 'high', 60), R, 'peak', 2500, { gain: 5, q: 0.8 }), R, 0.8, 0.2, 0.5);
  } },
};
// The lines of whoever is in there with him.
const INSIDE = ['spot1', 'spot2', 'hunt0', 'hunt2', 'locker1', 'search1', 'search2', 'noise0', 'lost0', 'loose1', 'risen1', 'dark1'];
const LEAD = (text) => (text.replace(/[^a-z ]/gi, '').split(' ').length <= 3 ? 'I am going to say this only once, so listen to me now. ' : '');

// Even, loud enough, and never past the edge: the loudest tenth of a second of every line is as loud as that of any other sound.
function finish(x) {
  let y = floats(ffmpeg(['-f', 'f32le', '-ar', String(R), '-ac', '1', '-i', '-', '-af', 'acompressor=threshold=-24dB:ratio=3:attack=4:release=120:makeup=2', '-f', 'f32le', '-'], Buffer.from(Float32Array.from(x).buffer)));
  const w = Math.round(R * 0.1); let top = 0; for (let a = 0; a < Math.max(1, y.length - w / 2); a += w / 2) top = Math.max(top, rms(y, a, Math.min(y.length, a + w)));
  y = y.map((v) => Math.tanh((v * 0.3) / top)); let z = y.length - 1; while (z > 0 && Math.abs(y[z]) < 0.004) z--; y = y.slice(0, Math.min(y.length, z + 400));
  const a = 0.004 * R, b = Math.min(0.12 * R, y.length / 4); for (let i = 0; i < a; i++) y[i] *= i / a; for (let i = 0; i < b; i++) y[y.length - 1 - i] *= i / b; return y;
}
const every = Object.entries(VOICES).flatMap(([kind, moments]) => Object.entries(moments).flatMap(([moment, lines]) => lines.map((text, k) => ({ kind, moment, k, text, name: voiceFile(kind, moment, k) }))));
// Lines that needed another go: [pace, how wrong, said as if it were written like this].
const TAKES = {
  landlordSayHunt0: [1, 0.4],
  mascotSayHunt0: [0.94, 0.6],
  mascotSayRisen1: [0.94, 0.6],
  lodgerSayHit1: [1, 0.6],
  matronSaySpot2: [0.9, 0.6, 'Oh! You are bleeding. Good.'],
  matronSayLocker2: [1, 0.6],
  matronSaySearch0: [0.9, 0.4],
  matronSayLost1: [1, 0.6],
  matronSayLoose1: [0.92, 1],
  matronSayHit1: [1.08, 1],
  matronSayDark0: [0.92, 1],
  clownSayLocker0: [0.88, 0.6],
  clownSayLocker1: [1, 0.6],
  clownSaySearch2: [1.08, 1],
  clownSayLost0: [0.92, 1],
  clownSayLoose1: [0.9, 0.6],
  clownSayRisen1: [0.85, 0.4, 'I died! Did you clap?'],
  clownSayHit1: [0.92, 1],
  clownSayDark0: [0.86, 0.3],
  landlordSaySpot1: [0.9, 0.2, 'Thief!'],
  landlordSayHunt1: [0.92, 1],
  landlordSayHunt2: [1, 0.6],
  landlordSayLocker0: [0.92, 1],
  landlordSayHit0: [1, 0.6],
  mascotSaySpot2: [0.92, 1],
  mascotSayLocker1: [0.88, 0.6],
  mascotSayLocker2: [0.95, 0.5],
  mascotSayLost0: [0.92, 1],
  mascotSayHit0: [0.92, 1],
  exhibitSayLocker2: [0.88, 0.6],
  exhibitSayNoise1: [0.88, 0.6],
  exhibitSayLoose1: [0.92, 1],
  clownSayRisen0: [0.8, 0.5, 'Got you! Ohh. Your face!'],
  landlordSayDark1: [0.95, 0.4],
  lodgerSayRisen1: [0.84, 0.4, 'You should have checked!'],
};
// Lines that came out flat: said with more up and down, a rest between the sentences, and the last word slowly (feel).
const ACTED = {
  matronSaySpot0: {},
  matronSaySpot2: {},
  matronSayHit0: {},
  matronSaySearch0: {},
  matronSaySearch1: {},
  matronSayLoose0: {},
  matronSayLocker1: {},
  matronSayLocker2: {},
  matronSayLost1: {},
  matronSayRisen0: {},
  matronSayHunt0: {},
  matronSayHunt1: { move: 0.35 },
  mascotSayRisen0: {},
  mascotSayRisen1: { move: 0.4, rest: 0.5 },
  mascotSaySpot2: {},
  mascotSaySearch2: {},
  mascotSayNoise0: {},
  mascotSayHunt0: { move: 0.4, rest: 0.55 },
  landlordSayLost1: {},
  landlordSayLocker0: {},
  landlordSaySpot2: {},
  landlordSayHunt0: { move: 0.3, rest: 0.6 },
  clownSayLocker0: {},
  exhibitSaySearch2: {},
  lodgerSayHit0: {},
  lodgerSayLocker0: {},
};
// Sentence by sentence, with a rest between them (s): run together, they sound read out.
async function feel(text, how, { rest = 0.42 } = how) {
  const parts = []; for (const [i, bit] of text.split(/(?<=[.?!]) /).entries()) { if (i) parts.push(new Float32Array(Math.round(rest * R))); const x = await spoken(bit, { ...how.voice, lead: LEAD(bit) }); parts.push(acted(x, R, i === text.split(/(?<=[.?!]) /).length - 1 ? how : { ...how, last: 1 })); }
  const y = new Float32Array(parts.reduce((n, p) => n + p.length, 0)); let p = 0; for (const q of parts) { y.set(q, p); p += q.length; } return y;
}
async function line({ kind, moment, k, text, name }, [faster = 1, wrong = 1, as = text] = TAKES[name] || []) {
  const { blend, pace, make } = THROATS[kind], n = [...name].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 99991, 7);
  const voice = { blend, pace: +(pace * faster).toFixed(3) }, x = ACTED[name] ? await feel(as, { ...ACTED[name], voice }) : await spoken(as, { ...voice, lead: LEAD(text) });
  return finish(await make(x, n, wrong, k, as, INSIDE.includes(`${moment}${k}`), ACTED[name]));
}

if (job === 'make') {
  mkdirSync(OUT, { recursive: true }); const LIST = 'client/src/core/said.js', said = existsSync(LIST) ? { ...(await import(`../${LIST}`)).SAID } : {}; let bytes = 0;
  for (const l of every) {
    if (!fits(l.kind, l.name)) continue;
    const y = await line(l), file = `${OUT}/${l.name}.mp3`; ffmpeg(['-f', 'f32le', '-ar', String(R), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '48k', file], Buffer.from(y.buffer));
    said[l.name] = +(y.length / R).toFixed(2); bytes += readFileSync(file).length; console.log(l.name.padEnd(18), `${said[l.name].toFixed(2)} s  ${l.text}`);
  }
  const list = every.filter(({ name }) => said[name]).map(({ name }) => `  ${name}: ${said[name]},`);
  writeFileSync(LIST, `// Made by tools/build-voices.mjs: every line the monsters say (client/public/sounds/say/<name>.mp3), and how long it takes (s).\nexport const SAID = {\n${list.join('\n')}\n};\n`);
  console.log(`${(bytes / 1e6).toFixed(2)} MB`);
}

// ---- What a stranger understands ----
// (Two spellings of what sounds the same are the same.)
const plain = (s) => s.toLowerCase().replace(/[’']/g, '').replace(/\[.*?\]|\(.*?\)/g, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\bcannot\b/g, 'can not').replace(/\b(\d+)\b/g, (d) => ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][d] || d).replace(/\btada\b/g, 'ta da').replace(/\bpeek a boo\b/g, 'peekaboo').replace(/\bfavorite\b/g, 'favourite').replace(/\bsome time\b/g, 'sometime').replace(/\bmeet\b/g, 'meat').split(' ').filter(Boolean);
export function wrong(a, b) { let row = b.map((_, i) => i + 1); row.unshift(0); for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length]; }
if (job === 'check' || job === 'fix') {
  const { env, pipeline } = await lib('@huggingface/transformers/dist/transformers.node.mjs'); env.cacheDir = resolve(`${HOME}/models`);
  // Takes are chosen by the first listener, so a second one, who had no say in it, is the fairer test: check second
  const listen = await pipeline('automatic-speech-recognition', second ? 'onnx-community/moonshine-base-ONNX' : 'onnx-community/whisper-small.en', { dtype: second ? 'fp32' : 'q8' }), sum = {};
  const hear = async (x) => { const padded = new Float32Array(x.length + 16000); padded.set(x, 8000); return (await listen(padded, second ? { max_new_tokens: 40 } : {})).text.trim(); };
  for (const l of every) {
    const { kind, text, name } = l; if (!fits(kind, name)) continue;
    const heard = await hear(read(`${OUT}/${name}.mp3`, 16000)), a = plain(text), off = wrong(a, plain(heard)), s = sum[kind] ||= { lines: 0, right: 0, words: 0, missed: 0 };
    s.lines++; s.right += off === 0; s.words += a.length; s.missed += Math.min(off, a.length); if (!off) continue;
    if (job === 'check') { console.log(`${name.padEnd(18)} "${text}"  heard "${heard.slice(0, 90)}"`); continue; }
    let best = [off]; for (const take of [[0.92, 1], [1.08, 1], [1, 0.6], [0.88, 0.6], [1.08, 0.6], [1, 0.3], [0.88, 0.3]]) {
      const y = await line(l, take), b = Buffer.from(y.buffer), at16 = floats(ffmpeg(['-f', 'f32le', '-ar', String(R), '-ac', '1', '-i', '-', '-ar', '16000', '-f', 'f32le', '-'], b)), now = wrong(a, plain(await hear(at16)));
      if (now < best[0]) best = [now, take]; if (!now) break;
    }
    console.log(best[1] ? `  ${name}: [${best[1].join(', ')}],${best[0] ? ` // still ${best[0]} wrong` : ''}` : `  // ${name}: nothing helped ("${heard}")`);
  }
  const all = Object.values(sum).reduce((t, s) => ({ lines: t.lines + s.lines, right: t.right + s.right, words: t.words + s.words, missed: t.missed + s.missed }));
  for (const [k, s] of [...Object.entries(sum), ['all', all]]) console.log(k.padEnd(9), `${s.right} of ${s.lines} lines word for word, ${Math.round(100 * (1 - s.missed / s.words))}% of the words`);
}

// ---- For David: what there is to hear, one after another with a rest between them. Nothing is played. ----
if (job.startsWith('reel')) {
  const { MONSTER_IDS } = await import('../shared/constants/goods.js'), { SOUNDS } = await import('../client/src/core/sounds.js'), S = 44100, all = [], order = [];
  const add = (x) => all.push(x), rest = (s) => all.push(new Float32Array(Math.round(s * S))), cut = (name, k = 0) => { const [a, l] = SOUNDS[name].at[k]; add(read(`client/public/sounds/${name}.mp3`, S).slice(a * S, (a + l) * S)); };
  const note = (what) => { const s = all.reduce((n, x) => n + x.length, 0) / S; order.push(`${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')} ${what}`); }, file = job === 'reel' ? 'voices-reel' : 'voices-reel-2';
  if (job === 'reel') {
    for (const kind of Object.keys(VOICES)) { note(kind); for (const [moment, k] of [['spot', 0], ['locker', 0], ['hunt', 1], ['lost', 0], ['risen', 0]]) { add(read(`${OUT}/${voiceFile(kind, moment, k)}.mp3`, S)); rest(0.7); } rest(1.5); }
    note('the sting, then the roars'); cut('sting'); rest(1.5); for (const kind of MONSTER_IDS) { note(kind); cut(`${kind}Roar`); rest(0.9); }
  } else {
    const { HUMS } = await import('./hums.mjs');
    for (const n of ['Roar', 'Call', 'Hunt']) { note(`lodger${n}`); cut(`lodger${n}`); rest(1.2); } rest(1);
    HUMS.forEach((h, k) => { note(`hum ${k + 1}, ${h.song}: near`); cut('lodgerHum', k); rest(1); }); for (const k of [0, 5]) { note(`hum ${k + 1}, ${HUMS[k].song}: far`); cut('lodgerHumFar', k); rest(1); } rest(1);
    for (const { name, text } of every) if (ACTED[name]) { note(`${name}: ${text}`); add(read(`${OUT}/${name}.mp3`, S)); rest(0.9); }
  }
  const n = all.reduce((s, x) => s + x.length, 0), y = new Float32Array(n); let p = 0; for (const x of all) { y.set(x, p); p += x.length; }
  mkdirSync('review', { recursive: true }); ffmpeg(['-f', 'f32le', '-ar', String(S), '-ac', '1', '-i', '-', '-af', 'volume=1.3,alimiter=limit=0.85', '-c:a', 'libmp3lame', '-b:a', '96k', `review/${file}.mp3`], Buffer.from(y.buffer)); console.log(order.join('\n'));
}

if (job === 'flat') {
  const list = []; for (const l of every) if (fits(l.kind, l.name) && l.text.split(' ').length > 3) { const [faster = 1, , as = l.text] = TAKES[l.name] || [], { blend, pace } = THROATS[l.kind], x = await spoken(as, { blend, pace: +(pace * faster).toFixed(3), lead: LEAD(l.text) }); list.push([moves(melody(x, R)), moves(melody(acted(x, R), R)), (acted(x, R).length - x.length) / R, l]); }
  for (const [a, b, more, l] of list.sort((p, q) => p[0] - q[0])) console.log(a.toFixed(2), '->', b.toFixed(2), `+${more.toFixed(2)} s`, l.name, l.text);
}
