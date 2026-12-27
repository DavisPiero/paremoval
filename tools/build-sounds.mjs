// Makes the game's sounds out of real recordings (only El Sibone's whistle is made here), all of them CC0 (free for any use) from
// bigsoundbank.com, by Joseph Sardin. Downloads, cuts, layers, levels, and packs one file per
// sound into client/public/sounds/, with a list of what is where in client/src/core/sounds.js.
//   node tools/build-sounds.mjs [name clown* ...]     only those; the rest stay as they are
// Charon's words are spoken by speak.mjs.
// Animals come from Wikimedia Commons (WILD, below: public domain or CC0), and whatever no animal can do is made in voices.mjs.
// Bigsoundbank asks programs not to fetch its files any more (seen 2026-12-27): download a missing one by hand, from its own page.
// Needs ffmpeg. Downloads are kept in .cache/sounds, so a second run is quick.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { CHARON_LINES } from '../shared/constants/charon.js';
import { speak } from './speak.mjs';
import * as MADE from './voices.mjs';

const RATE = 44100, CACHE = '.cache/sounds', OUT = 'client/public/sounds', LIST = 'client/src/core/sounds.js';
const only = process.argv.slice(2), fits = (name) => !only.length || only.some((o) => (o.endsWith('*') ? name.startsWith(o.slice(0, -1)) : o === name)); // 'clown*': all of his

// A layer: { from: [recordings], ... }
//   hits: cut out single events (so many from each recording); otherwise take the best stretch.
//   len: s kept. loop: joined end to start without a seam. rate: 0.5 is an octave down, and slower.
//   low, high: filters (Hz). hall: s of echo. gain. at: s after the start of the first layer.
//   back: played backwards. drive: crushed. wow: an old tape's wobble (0.02 is a tired machine).
//   whistle: [[[Hz, s], ...], ...] made, not recorded: lips whistling these notes, one tune a take.
//   bend: [[s, speed], ...] how the speed runs, for a siren winding up. cut: stops dead, no fade.
// A sound: one layer or a list of them, laid over each other. Take k uses each layer's k-th cut.
const hits = (from, len, more) => ({ from, len, hits: 3, ...more }), one = (from, len, more) => ({ from, len, ...more }), loop = (from, len, more) => ({ from, len, loop: true, ...more });
// wild: the best stretches of an animal: best: how many, skip: leave out the first so many (another monster has those).
// made: a sound from voices.mjs: with: its options, takes: how many different ones. broken: cut up like a bad tape.
const wild = (from, len, more) => ({ from: [from], len, best: 3, ...more }), made = (what, options, more) => ({ from: [], made: what, with: options, takes: 3, ...more }), voice = (options, more) => made('throat', options, more);
const WILD = {
  tiger: '2/29/439280_schots_angry-tiger.wav', growls: '7/71/Monster_growls.ogg', growls2: '3/36/Monster_growls_2.ogg', beast: '5/56/Beast_laughter.ogg',
  bear: '4/41/Yellowstone_sound_library_-_Grizzly_Bear_vocalizations_-_001.mp3', bearRoar: 'e/ef/Yellowstone_sound_library_-_Grizzly_Bears_Roar_-_001.mp3', bearEat: 'e/ea/Yellowstone_sound_library_-_Grizzly_Bear_Eating_-_002.mp3',
  gator: '1/1a/Alligatorbellow1.ogg', gator2: 'b/bf/27alligator2bellow.ogg', gatorHiss: '5/5c/Alligatorhiss.ogg', elk: '8/88/American_Elk_Bugling.ogg', wolf: '8/87/Wolf_howls.ogg',
  raven: '9/91/Yellowstone_sound_library_-_Common_Raven_-_001.mp3', cat: '5/56/Cat_hissing_-_Zabuhailo.wav', demon: 'e/e6/Nick121087_-_Demonic_Woman_Scream_%28cc0%29_%28freesound%29.mp3', ahhh: '3/32/UncleSigmund_-_ahhh_%28cc0%29_%28freesound%29.mp3',
};
const HALL = 1.6;
// Not quite in tune, and the last note sinks.
const TUNES = [
  [[831, 0.42], [928, 0.34], [1040, 0.34], [1108, 0.5], [1244, 0.34], [1391, 0.36], [1540, 1.1]],
  [[831, 0.5], [928, 0.4], [1040, 0.4], [1108, 1.2]],
  [[831, 0.36], [928, 0.3], [1040, 0.3], [1108, 0.4], [1244, 0.3], [1391, 0.7], [1318, 1.2]],
];
const deep = (gain, rate) => hits([2452, 2453, 2454, 2455, 2456], 0.45, { hits: 1, rate: rate * 0.7, low: 190, drive: 3, gain }); // the part of a bang you feel in your chest
const SOUNDS = {
  // Boots, by floor.
  step: hits([514], 0.34, { hits: 8 }), stepHard: hits([1318, 1319], 0.3, { hits: 5 }),
  stepWood: hits([1515, 1516, 1517], 0.36, { hits: 3 }), stepGravel: hits([510, 3202], 0.34, { hits: 5 }), stepGrass: hits([854, 855], 0.36, { hits: 5 }),
  thud: [one([2452, 2453, 2454, 2455, 2456], 0.7), hits([1318], 0.25, { hits: 5, rate: 0.6, gain: 0.6 })],
  jump: hits([13], 0.4, { hits: 5, high: 250 }),
  slide: loop([756], 2.4, { low: 3500 }),
  // Theirs.
  bare: hits([181], 0.42, { hits: 7, rate: 0.82 }), heel: hits([166, 2627], 0.4, { hits: 4, rate: 0.9, hall: 0.7 }),
  slab: [hits([1108], 0.9, { hits: 4, rate: 0.5, hall: 0.8 }), one([2452, 2453, 2454, 2455], 0.7, { rate: 0.55, low: 500, gain: 1.2 })],
  squelch: hits([495], 0.5, { hits: 8, rate: 0.7 }), rustle: hits([13], 1.1, { hits: 4, rate: 0.55, hall: 1 }),
  // Doors and metal.
  creak: one([302, 305, 3205, 3206, 3207, 3208, 3209], 2, {}), door: one([2428, 2429, 2430], 1.1), doorSlam: one([103, 223, 1339], 1.2),
  clang: hits([1771, 1772, 1773, 234, 1266], 1.3, { hits: 1 }), knock: one([95, 374, 401], 1.6, { rate: 0.85, hall: 0.8 }),
  scrape: one([2355, 2356, 2358, 303], 2, { rate: 0.8, hall: 0.8 }), locker: hits([1527, 1528, 773], 0.8, { hits: 2 }),
  lift: loop([1711], 4), gate: one([2469, 2472], 1.8), ding: one([2530, 2531], 1.6), buzzer: one([1583, 1585], 1.1),
  engine: loop([896], 4, { low: 1800 }), bump: [one([2453, 2454, 2455], 0.6, { rate: 0.7 }), hits([796], 0.6, { hits: 3, gain: 0.5 })],
  // The cart: hard rubber wheels on concrete, a loose basket, and one wheel that wants oil.
  cart: loop([1316, 1317], 5, { hits: 1, low: 5200 }), basket: loop([1287], 3, { high: 300 }), wheel: hits([2516, 2517, 343], 0.7, { hits: 2 }),
  stow: hits([792, 793, 796], 0.7, { hits: 2 }),
  // The company's guns: a real shot with its low end pushed (deep), a crack on top, and the room
  // answering after it. The beam is only a sizzle underneath.
  gunPistol: [hits([1997, 1998, 1999], 0.55, { hits: 1, rate: 0.98, drive: 3, hall: 0.35 }), deep(0.9, 0.8), hits([134], 0.2, { hits: 3, rate: 1.5, gain: 0.3 })],
  gunSmg: [hits([437], 0.3, { hits: 6, rate: 1.05, drive: 3, hall: 0.2 }), deep(0.6, 1), hits([134], 0.1, { hits: 3, rate: 1.8, gain: 0.2 })],
  gunRifle: [hits([2853, 2854], 0.45, { hits: 2, rate: 1, drive: 3, hall: 0.35 }), deep(0.8, 0.85), hits([134], 0.14, { hits: 3, rate: 1.3, gain: 0.2 })],
  gunMinigun: [hits([437], 0.22, { hits: 6, rate: 0.8, drive: 4, hall: 0.2 }), deep(0.8, 0.8), hits([134], 0.08, { hits: 3, rate: 1.2, gain: 0.2 })],
  gunShotgun: [hits([532], 1.2, { hits: 3, rate: 0.72, drive: 4, hall: 0.8 }), one([397], 1, { rate: 0.95, gain: 0.7, drive: 2 }), deep(1.3, 0.55), hits([1984, 1985], 0.35, { hits: 2, at: 0.5, gain: 0.35, rate: 0.8 })],
  gunDeagle: [hits([438], 1.1, { hits: 2, rate: 0.72, drive: 4, hall: 0.7 }), one([397], 0.9, { rate: 1.15, gain: 0.6, drive: 2 }), deep(1.2, 0.6)],
  gunSniper: [one([397], 2.2, { rate: 0.7, hall: 1.6, drive: 4 }), hits([532], 0.8, { hits: 3, rate: 0.6, gain: 0.7, drive: 3 }), deep(1.4, 0.45), hits([1984], 0.35, { hits: 2, at: 0.75, gain: 0.3, rate: 0.7 })],
  // Where they land: in it, and in the wall behind it.
  boltHit: [hits([529], 0.25, { hits: 5, rate: 0.9, drive: 2 }), hits([495], 0.3, { hits: 5, rate: 0.9, gain: 0.7 }), deep(0.8, 0.9)], boltWall: [hits([1771, 1266, 234], 0.35, { hits: 2, rate: 1.5, gain: 0.5 }), hits([596, 1408], 0.3, { hits: 2, rate: 1.1 })],
  casing: hits([1742], 0.16, { hits: 3, rate: 1.9, high: 900 }),
  gunEmpty: hits([1994, 1984], 0.25, { hits: 1 }), gunDraw: hits([1984, 1985], 0.4, { hits: 2 }), spin: loop([791], 2, { rate: 1.3 }),
  // Artifacts.
  staffShot: [hits([1340, 1341], 1.1, { hits: 1, rate: 0.55, drive: 3 }), one([1482], 1, { back: true, gain: 0.5 }), deep(1, 0.6)], staffBoom: [one([1807, 1808], 2.6, { rate: 0.55, hall: 1.6, drive: 4 }), hits([1340], 1.4, { hits: 1, rate: 0.4, gain: 0.8, drive: 2 }), deep(1.5, 0.4)],
  nailShot: [hits([528], 0.5, { hits: 3, rate: 0.5, drive: 3 }), hits([1771], 0.8, { hits: 1, rate: 1.3, gain: 0.6, hall: 0.6 }), deep(0.9, 0.8)], nailIn: [hits([1266], 1.2, { hits: 2, rate: 0.55, drive: 3, hall: 0.8 }), hits([495], 0.5, { hits: 3, rate: 0.6, gain: 0.7 }), one([1482], 1.4, { gain: 0.35 }), deep(1.1, 0.6)],
  boneHit: [hits([596, 1408, 1409], 0.5, { hits: 2, rate: 0.6, drive: 3 }), one([2459, 2460, 2461], 0.5, { rate: 0.55, drive: 2 }), deep(1.2, 0.6)], swing: hits([13], 0.35, { hits: 5, rate: 1.4, high: 500 }),
  // The hammer: a long tearing swing, and then a ship's horn going off in your hands.
  hornSwing: [hits([13], 0.7, { hits: 4, rate: 0.6, high: 120 }), one([659], 0.7, { rate: 1.7, gain: 0.5 })],
  hornHit: [one([1048, 1049], 3, { bend: [[0, 0.62], [0.25, 0.5], [2, 0.46], [3, 0.3]], drive: 5, hall: 2.2 }), one([261, 262], 2.6, { rate: 0.5, gain: 0.8, drive: 3, hall: 2 }), hits([1108], 1, { hits: 2, rate: 0.4, gain: 1.2, drive: 3 }), deep(1.6, 0.4)],
  drill: loop([184], 3, { rate: 0.7 }), launch: [hits([528], 0.7, { hits: 3, rate: 0.32, drive: 3 }), one([1808], 1.2, { rate: 0.85, gain: 0.8, drive: 2 }), deep(1.3, 0.5)],
  maskOn: one([3255, 3256], 1.8, { rate: 0.6, back: true, hall: 1.2 }), ancient: [one([1482], 4, { rate: 0.5, hall: 2 }), one([1484], 3, { rate: 0.6, back: true, gain: 0.5 })],
  // Electricity in a sprung trap, and the beam that carries things.
  zap: [loop([950], 2.2), loop([134], 2.2, { gain: 0.5 })], beam: loop([2118], 3), hum: loop([64], 3, { low: 900 }),
  grab: hits([3061, 3062], 0.35, { hits: 2 }), drop: hits([3063, 3062], 0.4, { hits: 2 }),
  // The traps.
  trapSet: [hits([795], 0.8, { hits: 2 }), hits([3442, 3443], 0.4, { hits: 1, at: 0.55 })], trapSnap: [hits([53, 1266], 0.9, { hits: 1 }), hits([134], 0.8, { hits: 2, gain: 0.9 })],
  trapAlarm: one([2249], 3), trapMorph: [one([1572, 1573], 1), hits([795], 0.9, { hits: 2 })], trapSuck: [one([890], 2, { rate: 1.1 }), one([147], 2, { gain: 0.7 })],
  trapShut: [one([971, 1276], 0.9), hits([1771, 1772], 1.2, { hits: 1, rate: 0.7 })],
  // Your body.
  heart: one([243], 0.9, { rate: 0.9, low: 400 }),
  hurt: [hits([2459, 2460, 2461], 0.5, { hits: 1 }), hits([2465, 2466, 2467], 0.4, { hits: 1, rate: 0.7 })], heal: one([43], 0.8),
  // The things you should be afraid of: a call when it sees you, and what it mutters.
  lodgerCall: [voice({ len: 2.4, f: [[0, 62], [0.3, 170], [1.3, 215], [2.4, 74]], mouth: 'uoaao', size: 0.82, rough: 0.8, air: 0.2 }, { hall: HALL }), wild('growls', 2.2, { rate: 0.72, drive: 2, gain: 0.75, hall: HALL }), made('bones', { len: 1.8, many: 22 }, { gain: 0.35 })],
  // The two at headquarters talk through a small loudspeaker: she in quick sharp syllables, he in slow low ones.
  hatchTalk: [voice({ len: 0.95, f: [[0, 330], [0.12, 390], [0.3, 310], [0.5, 420], [0.7, 300], [0.95, 270]], mouth: 'aieoiae', beat: 9, size: 1.3, rough: 0.1, air: 0.12, shake: 0.01 }, { high: 420, low: 3000, drive: 2.5 })],
  normTalk: [voice({ len: 1.15, f: [[0, 112], [0.3, 124], [0.6, 104], [1.15, 82]], mouth: 'uoaomu', beat: 5, size: 0.9, rough: 0.2, air: 0.2, shake: 0.02 }, { high: 160, low: 2200, drive: 2 })],
  lodgerTalk: [voice({ len: 2.6, f: [[0, 34], [1.4, 27], [2.6, 21]], mouth: 'uou', size: 0.85, rough: 0.5, air: 0.25 }, { hall: 0.8 }), made('bones', { len: 2.4, many: 9, hz: 760 }, { gain: 0.35, hall: 0.6 })],
  lodgerHunt: [voice({ len: 1.1, f: [[0, 90], [0.3, 135], [1.1, 70]], mouth: 'oa', size: 0.82, rough: 0.9, air: 0.4 }, { hall: 0.5 }), made('bones', { len: 1, many: 14 }, { gain: 0.5 })],
  // El Sibone: seven notes, up the scale. The first is at your ear, the second a street away.
  whistle: { from: [], whistle: TUNES, hall: 0.25 }, whistleFar: { from: [], whistle: TUNES, low: 1500, hall: 3 },
  matronCall: [wild('demon', 2.3, { best: 1, rate: 0.72, drive: 2, hall: HALL }), voice({ len: 2.5, f: [[0, 260], [0.35, 590], [1.4, 640], [2.5, 300]], mouth: 'eaya', size: 1.12, rough: 0.65, air: 0.2 }, { takes: 2, hall: HALL }), made('wet', { len: 2.2, many: 34 }, { gain: 0.35 })],
  matronTalk: [voice({ len: 3.4, f: [[0, 220], [0.6, 222], [0.65, 262], [1.2, 260], [1.25, 247], [1.8, 246], [1.9, 196], [3.4, 185]], mouth: 'mmumm', size: 1.1, rough: 0.12, air: 0.25, shake: 0.03, loud: [[0, 0], [0.15, 0.8], [0.55, 0.5], [0.7, 0.9], [1.15, 0.5], [1.3, 0.9], [2, 0.8], [3.4, 0]] }, { wow: 0.012, hall: 1.4 }), made('rasp', { len: 3.4, hz: 1300, flutter: 31, how: [[0, 0], [2.1, 0], [2.6, 0.9], [3.4, 0]] }, { gain: 0.5 })],
  matronHunt: [made('rasp', { len: 1.2, hz: 1500, flutter: 27, how: [[0, 0], [0.35, 1], [0.5, 0], [0.7, 0.9], [1.2, 0]] }, {}), voice({ len: 1.1, f: [[0, 330], [0.25, 520], [1.1, 260]], mouth: 'ya', size: 1.12, rough: 0.8, air: 0.45 }, { gain: 0.8, hall: 0.5 })],
  rip: [one([671], 1.1), hits([13], 1, { hits: 1, rate: 0.7 })],
  grubCall: [wild('gator2', 1.8, { rate: 1.45, drive: 2, hall: 0.9 }), voice({ len: 1.7, f: [[0, 420], [0.2, 980], [0.8, 760], [1.7, 240]], mouth: 'iyea', size: 1.5, rough: 1, air: 0.25 }, { gain: 0.9, hall: 0.9 }), made('wet', { len: 1.8, many: 70 }, { gain: 0.6 })],
  grubTalk: [made('wet', { len: 2, many: 46, hz: 300 }, { hall: 0.5 }), made('clicks', { len: 1.8, rate: [[0, 24], [1, 9], [1.8, 30]], hz: 1500 }, { gain: 0.4 }), voice({ len: 1.9, f: [[0, 70], [1.9, 46]], mouth: 'umo', size: 1.45, rough: 0.9, air: 0.3 }, { gain: 0.5 })],
  grubHunt: [voice({ len: 0.9, f: [[0, 640], [0.12, 1080], [0.9, 420]], mouth: 'iya', size: 1.6, rough: 1, air: 0.3 }), made('wet', { len: 0.9, many: 40 }, { gain: 0.8 })],
  dwellerCall: [wild('gatorHiss', 2.4, { best: 2, rate: 0.8, drive: 2, hall: 1.8 }), voice({ len: 2.5, f: [[0, 26], [0.9, 38], [1.2, 420], [2.5, 180]], mouth: 'oaya', size: 0.95, rough: 1, air: 0.2, loud: [[0, 0.4], [0.9, 0.6], [1.2, 1], [2.5, 0]] }, { takes: 2, hall: 2.2 }), wild('growls2', 2.2, { rate: 0.68, drive: 2, gain: 0.7, hall: 2 })],
  dwellerTalk: [voice({ len: 2.6, f: [[0, 24], [1.3, 17], [2.6, 12]], mouth: 'aoa', size: 1.05, rough: 0.35, air: 0.06 }, { hall: 2 }), wild('gatorHiss', 2.2, { rate: 0.55, gain: 0.3, low: 3000, skip: 1, hall: 2 })],
  dwellerHunt: [voice({ len: 1.1, f: [[0, 40], [0.4, 70], [1.1, 32]], mouth: 'ay', size: 1, rough: 1, air: 0.3 }, { hall: 1.2 }), wild('gatorHiss', 1, { rate: 1, gain: 0.6, skip: 2 })],
  crawl: [hits([181], 0.3, { hits: 6, rate: 0.7 }), hits([13], 0.4, { hits: 4, rate: 0.6, gain: 0.35 })],
  wendigoCall: [wild('elk', 3, { best: 1, rate: 0.52, drive: 2, hall: 2.6 }), voice({ len: 2.9, f: [[0, 210], [0.7, 560], [1.8, 610], [2.9, 150]], mouth: 'uaya', size: 0.9, rough: 0.75, air: 0.2 }, { takes: 2, hall: 2.6 }), wild('growls', 2.6, { best: 2, skip: 3, rate: 0.5, gain: 0.6, drive: 2, hall: 2 })],
  wendigoTalk: [wild('raven', 2.2, { rate: 0.4, drive: 2, hall: 1.4 }), voice({ len: 2.4, f: [[0, 44], [2.4, 30]], mouth: 'uo', size: 0.75, rough: 0.8, air: 0.35 }, { gain: 0.8, hall: 1.4 }), made('rasp', { len: 2.4, hz: 700, flutter: 12, how: [[0, 0], [0.9, 1], [1.2, 0], [2, 0.6], [2.4, 0]] }, { gain: 0.4, hall: 1 })],
  wendigoHunt: [wild('elk', 1.2, { best: 2, rate: 0.8, drive: 2, hall: 1 }), voice({ len: 1.2, f: [[0, 120], [0.4, 260], [1.2, 90]], mouth: 'oa', size: 0.8, rough: 1, air: 0.35 }, { gain: 0.9, hall: 0.8 })],
  hoof: [hits([498, 496], 0.45, { hits: 4, rate: 0.55 }), hits([1108], 0.4, { hits: 2, rate: 0.6, gain: 0.5 })],
  // Sirens and broken broadcasts. The siren is meant to be a shock; sound.js keeps it from hurting.
  siren: [one([2249], 5, { bend: [[0, 0.62], [0.35, 0.95], [2.6, 0.9], [5, 0.3]], drive: 3, hall: 1.8 }), one([261, 262], 4.4, { rate: 0.55, drive: 2, gain: 0.8, hall: 1.8 }), one([2490], 0.9, { rate: 0.5, gain: 0.5 })],
  farSiren: one([2249], 7, { bend: [[0, 0.25], [2.4, 0.7], [4.4, 0.66], [7, 0.2]], low: 1100, wow: 0.012, hall: 3 }),
  alert: [one([3257], 3.4, { rate: 0.62, wow: 0.03, high: 250, low: 2600, drive: 3, cut: true }), one([2620], 3, { rate: 0.7, gain: 0.35, cut: true })],
  broadcast: [one([1918], 3.2, { rate: 0.42, wow: 0.05, high: 300, low: 1800, hall: 2 }), one([2510, 2512, 313], 3.4, { rate: 0.7, gain: 0.7, hall: 1.4 })],
  sweep: one([2617, 2620, 2623], 2, { rate: 0.8, high: 200, cut: true }), static: [loop([1037], 4, { high: 500, low: 7000 }), loop([2625], 4, { rate: 0.7, gain: 0.5 })],
  tape: loop([1037], 5, { rate: 0.6, high: 250, low: 2400 }), dread: [loop([3545], 7, { rate: 0.5, low: 420, wow: 0.02 }), loop([593], 7, { rate: 0.35, low: 160, gain: 0.35 })],
  foghornCall: [made('horn', { len: 2.8, f: [[0, 40], [0.25, 82], [2, 79], [2.8, 34]] }, { takes: 2, drive: 3, hall: HALL }), one([1048, 1049], 2.6, { bend: [[0, 0.5], [0.3, 0.62], [2, 0.6], [2.6, 0.4]], drive: 4, gain: 0.8, hall: HALL }), wild('tiger', 2.4, { best: 2, rate: 0.45, drive: 3, gain: 0.6, hall: 1 })],
  foghornTalk: [made('rasp', { len: 2.6, hz: 420, wide: 0.3, flutter: 15, how: [[0, 0], [0.5, 1], [1.1, 0], [1.5, 0], [2, 0.8], [2.6, 0]] }, { drive: 2, hall: 1 }), made('horn', { len: 2.4, f: [[0, 36], [2.4, 31]], apart: 1.03 }, { low: 500, gain: 0.5, hall: 1 }), one([313, 2510, 2512], 2.2, { rate: 0.55, drive: 3, low: 2200, gain: 0.35 })],
  foghornHunt: [made('horn', { len: 0.9, f: [[0, 60], [0.1, 96], [0.9, 70]] }, { drive: 4, hall: 0.8 }), wild('tiger', 1, { rate: 0.5, drive: 3, gain: 0.7 })],
  nunCall: [voice({ len: 2.8, f: [[0, 392], [1.2, 420], [1.5, 830], [2.8, 790]], mouth: 'uoia', size: 1.15, rough: 0.35, air: 0.15, loud: [[0, 0], [1.2, 0.35], [1.5, 1], [2.3, 1], [2.8, 0]] }, { takes: 2, hall: 2.4 }), voice({ len: 2.8, f: [[0, 370], [1.2, 398], [1.5, 880], [2.8, 740]], mouth: 'uoaa', size: 1.1, rough: 0.7, air: 0.1, loud: [[0, 0], [1.2, 0.3], [1.5, 1], [2.8, 0]] }, { takes: 2, gain: 0.8, hall: 2.4 }), wild('ahhh', 2, { best: 1, rate: 0.6, at: 1.3, drive: 2, hall: 2 })],
  nunTalk: [voice({ len: 4, f: [[0, 147], [2.6, 147], [2.7, 139], [4, 131]], mouth: 'oumue', beat: 3.1, size: 1.02, rough: 0.1, air: 0.35 }, { hall: 2.4, low: 3200 }), voice({ len: 4, f: [[0, 220], [2.6, 220], [2.7, 196], [4, 185]], mouth: 'oumie', beat: 3.1, size: 1.12, rough: 0.05, air: 0.5 }, { gain: 0.6, hall: 2.4, low: 3200 })],
  nunHunt: voice({ len: 1.5, f: [[0, 240], [1.5, 300]], mouth: 'eiouia', beat: 7.5, size: 1.15, rough: 0.3, air: 0.85 }, { hall: 0.7 }),
  mascotCall: [wild('bearRoar', 2.6, { best: 2, rate: 0.7, drive: 3, hall: 1.2 }), one([475], 3, { bend: [[0, 0.75], [1.2, 0.6], [3, 0.32]], wow: 0.03, drive: 3, gain: 0.7, hall: 1.2 })],
  mascotTalk: [one([416, 195], 4.5, { bend: [[0, 0.7], [2.5, 0.6], [4.5, 0.3]], wow: 0.04, high: 250, low: 4000, hall: 1.4 }), wild('bear', 2.4, { best: 2, rate: 0.7, gain: 0.7, at: 1.6 })],
  mascotHunt: [wild('bear', 1.2, { best: 3, rate: 0.75, drive: 3, hall: 0.6 }), hits([2911, 2921], 0.5, { hits: 1, rate: 0.7, gain: 0.35, at: 0.2 })],
  rerunCall: [wild('demon', 1.9, { best: 1, rate: 1.05, high: 250, low: 5200, drive: 3, broken: true, cut: true }), voice({ len: 2.2, f: [[0, 510], [0.8, 760], [2.2, 420]], mouth: 'ieya', size: 1.15, rough: 0.6, air: 0.2 }, { takes: 2, high: 300, low: 4800, drive: 3, wow: 0.05, broken: true, cut: true }), one([2620, 2617], 2.2, { rate: 1.1, drive: 2, gain: 0.5, cut: true })],
  rerunTalk: [voice({ len: 3, f: [[0, 215], [3, 190]], mouth: 'aeiou', beat: 4.4, size: 1.14, rough: 0.15, air: 0.4 }, { high: 420, low: 2900, drive: 3, wow: 0.05, broken: true, hall: 0.6 }), one([1639], 3, { rate: 0.5, drive: 3, high: 150, low: 3200, wow: 0.05, gain: 0.35 })],
  rerunHunt: voice({ len: 1.2, f: [[0, 400], [0.5, 640], [1.2, 380]], mouth: 'eya', size: 1.15, rough: 0.7, air: 0.3 }, { high: 350, low: 4200, drive: 4, broken: true, cut: true }),
  emerge: [one([1783], 0.2), one([2623], 2.6, { rate: 0.6, gain: 0.7 }), hits([495], 0.6, { hits: 3, rate: 0.5, at: 0.5 })],
  exhibitCall: [wild('tiger', 2.6, { rate: 0.6, drive: 3, hall: HALL }), wild('bearRoar', 2.4, { best: 2, rate: 0.5, drive: 2, gain: 0.8, hall: HALL }), hits([1108], 0.5, { hits: 3, rate: 0.5, gain: 0.5 })],
  exhibitTalk: [wild('gator', 2.4, { rate: 0.8, drive: 2, hall: 0.8 }), made('rasp', { len: 1.6, hz: 520, flutter: 26, how: [[0, 0], [0.12, 1], [0.8, 0.3], [1.6, 0]] }, { gain: 0.6 })],
  exhibitHunt: wild('tiger', 1.2, { best: 4, skip: 3, rate: 0.7, drive: 3, hall: 0.6 }),
  claw: [hits([496], 0.4, { hits: 5, rate: 0.7 }), hits([1108], 0.5, { hits: 2, rate: 0.7, gain: 0.7 })], plod: [hits([1108], 0.6, { hits: 3, rate: 0.75, low: 1500 }), hits([2911, 2921], 0.5, { hits: 1, rate: 0.8, gain: 0.5, at: 0.05 })],
  slam: [hits([1108], 1.2, { hits: 2, rate: 0.4, hall: 1.4 }), one([1022], 1.8, { rate: 0.7, gain: 0.6, at: 0.1 })],
  howl: [one([2249], 6, { bend: [[0, 0.2], [2, 0.6], [4, 0.58], [6, 0.18]], low: 1600, drive: 2, hall: 2.8 }), one([1484], 4, { rate: 0.6, gain: 0.5, hall: 2 })], whisper: one([3255, 3256], 3, { rate: 0.85, hall: 1.8 }),
  sting: [one([1485], 2.4, { rate: 0.6, drive: 2 }), one([3150, 3156], 1.8, { rate: 0.5, gain: 0.7, hall: 1.4 }), one([2490], 0.9, { rate: 0.7, gain: 0.7 }), one([303], 1.2, { rate: 1.2, gain: 0.5, hall: 1.4 })],
  // The fair, the ice, the ship, the underworld.
  clownCall: [voice({ len: 2.6, f: [[0, 250], [0.5, 430], [1.5, 560], [2.6, 260]], mouth: 'ayaa', beat: 6.2, size: 1, rough: 0.55, air: 0.2 }, { takes: 2, drive: 2, hall: 1.4 }), one([475], 2.6, { bend: [[0, 1.05], [0.9, 0.85], [2.6, 0.5]], drive: 3, gain: 0.8, hall: 1.4 }), wild('tiger', 2.2, { best: 2, skip: 7, rate: 0.7, drive: 2, gain: 0.5 })],
  clownTalk: [voice({ len: 2.8, f: [[0, 175], [1.2, 150], [2.8, 96]], mouth: 'uuoo', beat: 2.9, size: 0.95, rough: 0.2, air: 0.3, shake: 0.05 }, { wow: 0.02, hall: 1.6 }), one([1553, 475], 2.6, { rate: 0.58, wow: 0.03, low: 3600, gain: 0.45, hall: 1.6 })],
  clownHunt: voice({ len: 1.3, f: [[0, 300], [0.7, 480], [1.3, 380]], mouth: 'aye', beat: 8, size: 1.05, rough: 0.6, air: 0.25 }, { takes: 4, drive: 2, hall: 0.7 }),
  giggle: one([1553], 2, { rate: 0.8, wow: 0.03, low: 2600, hall: 2.6 }),
  flop: [hits([2911, 2921], 0.35, { hits: 2, rate: 1.1, gain: 0.45 }), hits([181], 0.4, { hits: 6, rate: 0.6 })], windup: [one([416, 195], 2.7, { bend: [[0, 0.9], [1.6, 0.72], [2.7, 0.42]], wow: 0.05, high: 350, hall: 0.8 }), hits([1742], 0.12, { hits: 2, gain: 0.4 })], spring: [one([1771, 1772], 1, { rate: 1.5 }), one([1339, 223], 0.9), one([475], 1.8, { rate: 1.1, gain: 0.7, drive: 3, hall: 1 })],
  yetiCall: [wild('bearRoar', 2.8, { best: 2, rate: 0.55, drive: 3, hall: 2.2 }), wild('tiger', 2.8, { best: 2, skip: 5, rate: 0.45, drive: 2, gain: 0.8, hall: 2 }), voice({ len: 2.6, f: [[0, 60], [0.5, 110], [2.6, 48]], mouth: 'oao', size: 0.6, rough: 0.9, air: 0.2 }, { takes: 2, gain: 0.7, hall: 2 })],
  yetiTalk: [wild('bear', 2.2, { best: 3, skip: 2, rate: 0.55, drive: 2, hall: 1 }), made('rasp', { len: 2.2, hz: 380, wide: 0.7, flutter: 9, how: [[0, 0], [0.4, 1], [1, 0.1], [1.4, 0.8], [2.2, 0]] }, { gain: 0.7, hall: 0.8 })],
  yetiHunt: [wild('growls2', 1.1, { best: 3, rate: 0.68, drive: 3, hall: 0.8 }), wild('bear', 1, { best: 3, rate: 0.7, gain: 0.9 })],
  stomp: [hits([854, 855], 0.5, { hits: 4, rate: 0.5 }), hits([1108], 0.6, { hits: 2, rate: 0.5, low: 500 })],
  stepSnow: hits([854, 855], 0.4, { hits: 5, rate: 0.72, high: 200 }), gust: one([659], 4.5, { rate: 1.35, high: 250, hall: 1.6 }), crack: [hits([1266, 53], 0.9, { hits: 1, rate: 0.6, hall: 2.4 })],
  stowawayCall: [voice({ len: 1.9, f: [[0, 700], [0.25, 1500], [0.9, 1250], [1.9, 480]], mouth: 'iyie', size: 1.9, rough: 0.85, air: 0.2 }, { hall: 1.8 }), wild('raven', 1.6, { rate: 1.5, drive: 3, gain: 0.7, hall: 1.4 }), made('clicks', { len: 1.6, rate: [[0, 70], [1.6, 18]], hz: 3000 }, { gain: 0.5 })],
  stowawayTalk: [made('clicks', { len: 2.2, rate: [[0, 4], [1.2, 9], [2.2, 46]] }, { hall: 1.2 }), voice({ len: 2, f: [[0, 31], [2, 52]], mouth: 'ei', size: 1.9, rough: 0.6, air: 0.15 }, { gain: 0.4, hall: 1.4 })],
  stowawayHunt: [made('clicks', { len: 1, rate: [[0, 30], [1, 90]], hz: 3100 }, { hall: 0.5 }), voice({ len: 1, f: [[0, 900], [0.3, 1300], [1, 700]], mouth: 'iy', size: 1.9, rough: 1, air: 0.35 }, { gain: 0.7, hall: 0.6 })],
  skitter: hits([496], 0.24, { hits: 6, rate: 1.25 }), hull: one([616, 1051], 3.6, { rate: 0.34, low: 1200, hall: 2.8 }),
  landlordCall: [voice({ len: 3.2, f: [[0, 48], [0.9, 92], [2, 88], [3.2, 41]], mouth: 'uoaao', size: 0.68, rough: 0.7, air: 0.1 }, { takes: 2, drive: 2, hall: 2.8 }), wild('gator', 3, { best: 2, rate: 0.5, drive: 2, hall: 2.4 }), wild('tiger', 2.8, { best: 2, skip: 9, rate: 0.42, drive: 3, gain: 0.7, hall: 2.4 })],
  landlordTalk: [voice({ len: 3, f: [[0, 58], [1.6, 52], [3, 39]], mouth: 'oauer', beat: 3.4, size: 0.72, rough: 0.35, air: 0.12 }, { hall: 2 }), voice({ len: 3, f: [[0, 60], [3, 41]], mouth: 'eouai', beat: 5.2, size: 0.9, air: 1 }, { gain: 0.35, back: true, hall: 1.6 })],
  landlordHunt: [wild('beast', 1.4, { best: 3, rate: 0.62, drive: 2, hall: 1 }), voice({ len: 1.2, f: [[0, 70], [1.2, 46]], mouth: 'oa', size: 0.68, rough: 0.9, air: 0.1 }, { gain: 0.8, hall: 1 })],
  chains: hits([2469, 1287], 1.6, { hits: 2, rate: 0.6, hall: 2 }), choir: one([2790, 2791], 5, { rate: 0.42, back: true, low: 1400, wow: 0.02, hall: 3 }),
  // What you hear when there is nothing to see (shared/sim/scares.js, core/unease.js).
  fallen: [one([2452, 2453, 2454], 0.6, { rate: 0.85, hall: 1 }), hits([1771, 792, 2911], 0.8, { hits: 1, rate: 0.8, gain: 0.7, at: 0.12, hall: 1 })], dragged: [one([2355, 2356, 2358], 3.2, { rate: 0.55, low: 2600, hall: 1 }), made('rumble', { len: 3.2, hz: 90, how: [[0, 0], [0.4, 1], [1.5, 0.5], [2, 1], [3.2, 0]] }, { gain: 0.6 })],
  lungs: made('rasp', { len: 4.2, hz: 700, wide: 0.8, flutter: 17, deep: 0.35, how: [[0, 0], [0.9, 0.9], [1.5, 0.05], [1.8, 0], [2.6, 1], [3.6, 0.1], [4.2, 0]] }, { high: 180 }),
  phone: made('chime', { len: 3.6, spread: 0.004, hits: Array.from({ length: 36 }, (_, i) => [i * 0.045 + (i > 17 ? 1.1 : 0), i % 2 ? 0.8 : 1]), tones: [[1180, 0.35, 1], [1482, 0.3, 0.8], [3260, 0.12, 0.4]] }, { takes: 1, low: 5000, hall: 0.8 }),
  overhead: [hits([1108, 2452], 0.5, { hits: 3, rate: 0.55, low: 420 }), hits([302, 305, 3205], 0.7, { hits: 1, rate: 0.8, low: 1500, gain: 0.35, at: 0.15 })],
  flatline: made('beep', { len: 5, hz: 990 }, { takes: 1, low: 4000, hall: 1 }),
  hook: [hits([2469, 1287], 1.4, { hits: 1, rate: 0.55, hall: 1.2 }), one([3206, 3207], 1.8, { rate: 0.55, gain: 0.7, hall: 1.2 })],
  brown: [one([64], 1.8, { bend: [[0, 1], [0.5, 0.5], [1.2, 0.7], [1.8, 1]], drive: 2 }), hits([134], 0.4, { hits: 2, rate: 0.7, gain: 0.5 })],
  train: [made('rumble', { len: 8, hz: 75, knocks: 1.6, how: [[0, 0], [3.2, 0.8], [4.6, 1], [8, 0]] }, { takes: 1, drive: 2 }), one([1711], 7.5, { rate: 0.55, gain: 0.35, hall: 1.6 })],
  rail: made('chime', { len: 3, spread: 0.3, hits: [[0, 1], [0.09, 0.4], [0.7, 0.5], [0.78, 0.25]], tones: [[620, 0.7, 0.6], [1710, 0.5, 0.7], [3340, 0.3, 0.4], [5100, 0.15, 0.25]] }, { hall: 2.4 }),
  clap: made('clap', {}, { takes: 1, hall: 1.8 }),
  rattle: [hits([1287, 2469], 1.2, { hits: 2, rate: 0.9, hall: 0.8 }), made('chime', { len: 1.2, spread: 0.5, hits: Array.from({ length: 14 }, (_, i) => [i * 0.07 + 0.02 * (i % 3), 0.3 + 0.2 * (i % 4)]), tones: [[2100, 0.05, 1], [3900, 0.03, 0.6]] }, { gain: 0.6, hall: 0.8 })],
  digging: [hits([510, 3202], 0.7, { hits: 2, rate: 0.6, hall: 0.4 }), hits([510], 0.7, { hits: 3, rate: 0.7, at: 1.1, hall: 0.4 }), one([2355], 0.7, { rate: 1.2, gain: 0.3 })],
  mayday: [voice({ len: 4.2, f: [[0, 128], [4.2, 116]], mouth: 'aeiouy', beat: 4.2, size: 1, rough: 0.15, air: 0.2 }, { takes: 2, high: 600, low: 2300, drive: 5, broken: true }), one([1037], 4.2, { rate: 1.1, high: 700, low: 4000, gain: 0.45, cut: true })],
  // The lever: iron, a chain taking the weight, something enormous letting go. Then the siren (a loop: its speed is how fast it turns).
  lever: [hits([1108], 1, { hits: 3, rate: 0.45, drive: 4, hall: 1.2 }), one([1339, 223], 1, { rate: 0.6, drive: 3 }), hits([1266, 1771], 1.2, { hits: 1, rate: 0.6, at: 0.09, gain: 0.8, drive: 2, hall: 1.4 }), hits([2469], 1.4, { hits: 2, rate: 0.6, at: 0.35, gain: 0.6, hall: 1 }), deep(1.6, 0.45)],
  liftSiren: made('siren', { len: 5.6, low: 330, high: 640, waves: 1 }, { loop: true, low: 5200 }),
  // Being toyed with: at your ear, at the wall, in the wall, and right in your face.
  ear: one([3255, 3256], 1.6, { rate: 1, high: 300 }), threeKnocks: [hits([401, 374, 95], 0.4, { hits: 1, rate: 0.9, hall: 0.6 }), hits([401, 374, 95], 0.4, { hits: 1, rate: 0.88, hall: 0.6, at: 0.62 }), hits([401, 374, 95], 0.5, { hits: 1, rate: 0.8, hall: 0.9, at: 1.3 })],
  shriek: [one([1664], 1.7, { rate: 1.05, drive: 5, high: 200, cut: true }), one([1662, 1663], 1.7, { rate: 1.3, drive: 4, cut: true }), one([1485], 1.7, { rate: 0.8, drive: 3 }), one([2490], 0.9, { rate: 0.8 })], lampOut: [hits([134], 0.3, { hits: 2, rate: 0.9 }), hits([1984], 0.25, { hits: 1, rate: 0.6 })],
  // Places: one bed each, and things far away.
  airHouse: loop([1714], 8), airHospital: loop([1471], 8, { low: 2500 }), airConstruction: loop([146], 8), airTunnel: loop([2135], 8), airGraveyard: loop([659], 8), airArcade: [loop([64], 8, { rate: 0.8, low: 1400, wow: 0.015 }), loop([1471], 8, { rate: 0.7, low: 900, gain: 0.6 })], airTheatre: loop([2826], 8, { rate: 0.7, low: 1500 }), airMuseum: loop([1716], 8, { rate: 0.65, low: 1400 }), airHq: loop([79], 6, { low: 1600 }),
  airFair: [loop([659], 8, { rate: 0.7, low: 1200 }), loop([64], 8, { rate: 0.6, low: 700, gain: 0.4, wow: 0.02 })], airSnow: [loop([659], 8, { rate: 1.1, high: 150 }), loop([146], 8, { rate: 0.6, low: 700, gain: 0.5 })], airShip: [loop([64], 8, { rate: 0.5, low: 600 }), loop([1471], 8, { rate: 0.5, low: 1200, gain: 0.7 })], airUnderworld: [loop([593], 8, { rate: 0.3, low: 260 }), loop([146], 8, { rate: 0.35, low: 800, gain: 0.7 })],
  jingle: one([195, 416], 3.6, { rate: 0.5, wow: 0.05, low: 2400, hall: 2 }), oldTape: one([2154, 2160], 3.4, { rate: 0.6, wow: 0.05, high: 300, low: 2400, hall: 1.8, cut: true }), bell: one([135], 4, { rate: 0.5, low: 1500, hall: 2.4 }),
  drip: hits([1384, 1385, 1383], 0.8, { hits: 2, hall: 1.8 }), groan: one([616, 1051, 683], 2.8, { rate: 0.55, hall: 2 }), owl: one([1400, 936], 2.6, { hall: 1.4 }), crow: one([2764, 2765], 1.6, { hall: 1.2 }),
  // What each place has of its own: glass, lava, the river, the wheel, the bell.
  glass: [one([771, 387, 148], 2, { rate: 0.92, drive: 2, hall: 1.4 }), deep(0.8, 0.9)], splat: [hits([854, 855], 0.35, { hits: 3, rate: 1.15 }), hits([181], 0.25, { hits: 3, rate: 1.2, gain: 0.5 })],
  burn: [one([987, 988], 2.6, { rate: 0.6, drive: 3, hall: 1.2 }), one([1519, 1520], 1.6, { rate: 0.5, drive: 2 }), deep(1.2, 0.5)], lava: loop([491], 5, { rate: 0.5, low: 1100 }),
  hands: hits([1529, 1530, 1531], 0.8, { hits: 1, rate: 0.7, hall: 0.8 }), oar: hits([1514], 1.1, { hits: 3, rate: 0.9 }),
  wheelTurn: [loop([2674], 7, { rate: 0.62, wow: 0.03, low: 2600 }), loop([1711], 7, { rate: 0.5, gain: 0.5 })], bigBell: one([830, 135], 6, { rate: 0.7, hall: 2.6 }), breaker: [hits([1984], 0.4, { hits: 2, rate: 0.6, drive: 2 }), one([134], 1.2, { rate: 0.7, drive: 2, hall: 1.4 }), deep(1, 0.6)],
  charon: { from: [], said: CHARON_LINES }, duct: hits([1108, 773], 0.4, { hits: 3, rate: 1.1, hall: 0.5 }),
  // Screens and money.
  drawer: [one([2355, 2356], 0.9, { rate: 1.35, gain: 0.8 }), hits([792, 793], 0.5, { hits: 2, at: 0.45, gain: 0.7 })],
  tick: hits([1742], 0.12, { hits: 2 }), paper: one([669, 362], 0.7), buy: [one([1417], 0.9, { gain: 0.6 }), one([193], 0.9)], no: one([593], 0.3), zip: one([3325, 3327, 270], 0.7),
};

const page = {}; // recording -> its page, for the credits
async function recording(id) {
  if (WILD[id]) {
    const file = `${CACHE}/wild/${id}.${WILD[id].split('.').pop()}`; mkdirSync(`${CACHE}/wild`, { recursive: true });
    if (!existsSync(file)) { const r = await fetch(`https://upload.wikimedia.org/wikipedia/commons/${WILD[id]}`, { headers: { 'User-Agent': 'game-sound-builder/1.0 (generic client)' } }); if (!r.ok) throw new Error(`recording ${id}: ${r.status}`); writeFileSync(file, Buffer.from(await r.arrayBuffer())); await new Promise((k) => setTimeout(k, 5000)); }
    return file;
  }
  const n = String(id).padStart(4, '0'), file = `${CACHE}/${n}.ogg`;
  if (!existsSync(file)) throw new Error(`recording ${n} is missing: get https://bigsoundbank.com/sound-s${n}.html by hand and save it as ${file}`);
  page[n] = true;
  return file;
}
function decode(file, { rate = 1, low, high, drive, edge } = {}) {
  const af = [`aresample=${RATE}`, rate !== 1 && `asetrate=${Math.round(RATE * rate)},aresample=${RATE}`, high && `highpass=f=${high}`, low && `lowpass=f=${low}`, edge && `treble=g=${edge}:f=1900:w=0.6`, drive && `volume=${drive * 3}dB,asoftclip=type=tanh`].filter(Boolean).join(',');
  const raw = typeof file !== 'string', b = execFileSync('ffmpeg', ['-v', 'error', ...(raw ? ['-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-'] : ['-i', file]), '-ac', '1', '-af', af, '-f', 'f32le', '-ar', String(RATE), '-'], { maxBuffer: 1 << 30, ...(raw && { input: Buffer.from(file.buffer) }) });
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3)));
}
const level = (x, a, b) => { let s = 0; for (let i = Math.max(0, a); i < Math.min(x.length, b); i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, b - a)); };
const peakOf = (x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
// Read back at a changing speed: a bend, a tape's wobble, or both.
function warp(x, { bend, wow = 0 }) {
  const out = [], at = (t) => { if (!bend) return 1; let k = 1; while (k < bend.length - 1 && t > bend[k][0]) k++; const [a, u] = bend[k - 1], [b, v] = bend[k]; return u + (v - u) * Math.min(1, Math.max(0, (t - a) / (b - a))); };
  for (let p = 0, i = 0; p < x.length - 1; i++) { const t = i / RATE, n = Math.floor(p); out.push(x[n] + (x[n + 1] - x[n]) * (p - n)); p += at(t) * (1 + wow * (Math.sin(t * 5.1) + 0.5 * Math.sin(t * 13.7) + 0.25 * Math.sin(t * 41))); }
  return Float32Array.from(out);
}
// The same wobble for a loop: whole turns only, so the end still meets the beginning.
function sway(x, wow) {
  const n = x.length, w = (Math.PI * 2) / n, a = (wow * n) / (Math.PI * 2 * 3);
  return x.map((_, i) => { const p = (i + a * Math.sin(3 * w * i) + a * 0.3 * Math.sin(8 * w * i) + n) % n, k = Math.floor(p); return x[k] + (x[(k + 1) % n] - x[k]) * (p - k); });
}
// Levelled by how loud its loudest tenth of a second is, tall spikes rounded off, so every sound arrives equally strong.
function normal(x, to = 0.26) {
  const w = Math.round(RATE * 0.1); let r = 0;
  for (let a = 0; a < Math.max(1, x.length - w / 2); a += w / 2) r = Math.max(r, level(x, a, a + w));
  if (r > 0) for (let i = 0; i < x.length; i++) x[i] = Math.tanh((x[i] * to) / r);
  return x;
}
function fade(x, inn, out) { const a = Math.round(inn * RATE), b = Math.round(out * RATE); for (let i = 0; i < a && i < x.length; i++) x[i] *= i / a; for (let i = 0; i < b && i < x.length; i++) x[x.length - 1 - i] *= i / b; return x; }

// The clearest separate events in a recording, in order of how well they stand out.
function events(x, len, most) {
  const hop = Math.round(RATE * 0.005), n = Math.floor(x.length / hop), e = Float32Array.from({ length: n }, (_, i) => level(x, i * hop, i * hop + hop * 2));
  const found = [];
  for (let i = 2; i < n - 4; i++) {
    const before = Math.max(1e-4, Math.min(...e.slice(Math.max(0, i - 12), i))), now = Math.max(e[i], e[i + 1], e[i + 2]);
    if (now > before * 2.5) found.push({ i, power: now * Math.min(12, now / before) });
  }
  found.sort((a, b) => b.power - a.power);
  const picked = [], gap = Math.round((len * 0.8 * RATE) / hop);
  for (const f of found) if (picked.length < most && picked.every((p) => Math.abs(p.i - f.i) > gap) && f.i * hop + len * RATE * 0.6 < x.length) picked.push(f);
  return (picked.length ? picked : [{ i: e.indexOf(Math.max(...e)) }]).map((f) => Math.max(0, f.i * hop - Math.round(RATE * 0.006)));
}
function hall(x, seconds) { // a dark room: noise that dies away, smeared over the sound
  const tail = Math.round(seconds * RATE), out = new Float32Array(x.length + tail);
  out.set(x);
  const combs = [1557, 1617, 1491, 1422, 1277, 1356], wet = new Float32Array(out.length);
  for (const d of combs) { const buf = new Float32Array(d), k = 10 ** ((-3 * d) / RATE / seconds); let p = 0, l = 0; for (let i = 0; i < out.length; i++) { const v = buf[p]; l += (v - l) * 0.45; buf[p] = (x[i] || 0) + l * k; p = (p + 1) % d; wet[i] += v / combs.length; } }
  for (const d of [225, 556]) { const buf = new Float32Array(d); let p = 0; for (let i = 0; i < wet.length; i++) { const v = buf[p], y = v - wet[i] * 0.5; buf[p] = wet[i] + v * 0.5; wet[i] = y; p = (p + 1) % d; } }
  for (let i = 0; i < out.length; i++) out[i] = out[i] * 0.75 + wet[i] * 0.9;
  return out;
}
// The strongest stretches of a recording, each from the quiet before it.
function stretches(x, len, most, skip) {
  const hop = Math.round(RATE * 0.05), n = Math.floor(x.length / hop), e = Float32Array.from({ length: n }, (_, i) => level(x, i * hop, (i + 1) * hop) ** 2), w = Math.round(len / 0.05), sums = [];
  for (let i = 0; i + w * 0.7 < n; i++) { let v = 0; for (let k = i; k < Math.min(n, i + w); k++) v += e[k]; sums.push({ i, v: v * (1 + (i ? Math.min(3, (e[i + 1] + 1e-9) / (e[i - 1] + 1e-9)) * 0.25 : 0)) }); }
  sums.sort((a, b) => b.v - a.v); const picked = []; for (const s of sums) if (picked.length < most + skip && picked.every((p) => Math.abs(p.i - s.i) > w * 0.75)) picked.push(s);
  const good = picked.slice(skip); return (good.length ? good : picked).map((p) => Math.max(0, p.i * hop - 200));
}
function whistled(notes, low = 9000) {
  const T = notes.reduce((n, [, s]) => n + s, 0) + 0.1, x = new Float32Array(Math.round(T * RATE));
  let k = 0, from = 0, f = notes[0][0] * 0.94, phase = 0, breath = 0, dark = 0, seed = 7;
  for (let i = 0; i < x.length; i++) {
    const t = i / RATE; while (k < notes.length - 1 && t > from + notes[k][1]) from += notes[k++][1];
    const u = t - from, left = notes[k][1] - u, last = k === notes.length - 1;
    f += (notes[k][0] * (last ? 1 - 0.05 * Math.max(0, u - 0.4) : 1) - f) * 0.0011; // the lips slide to the next note
    phase += (Math.PI * 2 * f * (1 + 0.006 * Math.min(1, u * 3) * Math.sin(t * 33))) / RATE;
    seed = (seed * 16807) % 2147483647; breath += (seed / 1073741824 - 1 - breath) * 0.25;
    const loud = Math.min(1, u / 0.05 + (k ? 0.45 : 0)) * Math.min(1, Math.max(0, left) / (last ? 0.5 : 0.04) + (last ? 0 : 0.45));
    const v = loud * (Math.sin(phase) + 0.06 * Math.sin(phase * 2) + breath * 0.16);
    dark += (v - dark) * Math.min(1, (Math.PI * 2 * low) / RATE); x[i] = dark;
  }
  return x;
}
async function cuts(layer, name = '') {
  const all = (layer.whistle || []).map((n) => fade(normal(whistled(n, layer.low)), 0.01, 0.1));
  for (const line of layer.said || []) all.push(fade(normal(await speak(line)), 0.003, 0.03)); // take k is line k
  if (layer.made) for (let k = 0; k < (layer.loop ? 1 : layer.takes); k++) {
    let x = MADE[layer.made](layer.with, [...name].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % 9973 + k * 101 + 1);
    if (layer.low || layer.high || layer.drive || (layer.rate || 1) !== 1) x = decode(x, layer);
    if (layer.bend || layer.wow) x = warp(x, layer);
    if (layer.broken) x = MADE.stutter(x, k + 3);
    if (layer.loop) { const r = level(x, 0, x.length); for (let i = 0; i < x.length; i++) x[i] = Math.tanh((x[i] / r) * 0.2); all.push(x); } else all.push(fade(normal(x), 0.003, layer.cut ? 0.012 : 0.06));
  }
  for (const id of layer.from) {
    const x = decode(await recording(id), layer), n = Math.round(layer.len * RATE);
    if (layer.loop) { // the steadiest stretch, its end blended into its beginning
      const join = Math.min(Math.round(0.35 * RATE), Math.floor(x.length / 4)), want = Math.min(n, x.length - join), step = Math.round(RATE * 0.25), cell = Math.round(RATE * 0.1);
      const loud = level(x, 0, x.length); let best = 0, least = Infinity;
      for (let a = 0; a + want + join <= x.length; a += step) { const l = []; for (let c = a; c < a + want; c += cell) l.push(level(x, c, c + cell)); const m = l.reduce((s, v) => s + v, 0) / l.length, dev = Math.sqrt(l.reduce((s, v) => s + (v - m) ** 2, 0) / l.length) / (m + 1e-6) + (m < loud * 0.6 ? 2 : 0); if (dev < least) { least = dev; best = a; } }
      const out = x.slice(best, best + want);
      for (let i = 0; i < join; i++) { const k = i / join; out[i] = out[i] * Math.sqrt(k) + x[best + want + i] * Math.sqrt(1 - k); }
      const r = level(out, 0, out.length); for (let i = 0; i < out.length; i++) out[i] = Math.tanh((out[i] / r) * 0.2); // by loudness, not by its one tallest spike
      all.push(layer.wow ? sway(out, layer.wow) : out);
    } else if (layer.best) for (const a of stretches(x, layer.len, layer.best, layer.skip || 0)) { let y = x.slice(a, a + n * 2); if (layer.bend || layer.wow) y = warp(y, layer); if (layer.broken) y = MADE.stutter(y.slice(0, n), a % 97); all.push(fade(normal(y.slice(0, n)), 0.02, layer.cut ? 0.012 : Math.min(0.5, layer.len * 0.3))); }
    else if (layer.hits) for (const a of events(x, layer.len, layer.hits)) all.push(fade(normal(x.slice(a, a + n)), 0.002, layer.len * 0.35));
    else { // from its first real sound on
      const top = peakOf(x); let a = 0; while (a < x.length && Math.abs(x[a]) < top * 0.06) a++;
      const bent = layer.bend || layer.wow ? warp(x.slice(Math.max(0, a - 300), a + n * 2), layer).slice(0, n) : x.slice(Math.max(0, a - 300), a + n);
      all.push(fade(normal(bent), 0.004, layer.cut ? 0.012 : Math.min(0.5, layer.len * 0.3)));
    }
  }
  return all.map((c) => { if (layer.back) c.reverse(); return layer.hall ? fade(normal(hall(c, layer.hall)), 0, 0.3) : c; });
}

mkdirSync(OUT, { recursive: true }); mkdirSync(CACHE, { recursive: true });
const list = existsSync(LIST) ? (await import(`../${LIST}`)).SOUNDS : {};
for (const [name, spec] of Object.entries(SOUNDS)) {
  if (!fits(name)) continue;
  const layers = [].concat(spec), cut = [];
  for (const l of layers) cut.push(await cuts(l, `${name}${cut.length}`));
  const looped = !!layers[0].loop, mixed = layers.some((l) => l.made || l.best), said = layers.some((l) => l.said), takes = looped ? 1 : said ? cut[0].length : Math.min(8, mixed ? Math.max(...cut.map((c) => c.length)) : cut[0].length), out = [];
  for (let k = 0; k < takes; k++) {
    if (looped && layers.length === 1) { out.push(cut[0].length > 1 ? cut[0][k] : cut[0][0]); continue; }
    const parts = layers.map((l, i) => ({ x: cut[i][k % cut[i].length], g: l.gain ?? 1, at: Math.round((l.at || 0) * RATE) })), size = looped ? parts[0].x.length : Math.max(...parts.map((p) => p.x.length + p.at)), y = new Float32Array(size);
    for (const { x, g, at } of parts) for (let i = 0; i < size; i++) { const j = i - at; if (j >= 0 && (looped || j < x.length)) y[i] += x[j % x.length] * g; }
    // Throats: nothing under what a speaker can say, and an edge on top, so they cut through a wall of rain on small speakers too.
    out.push(looped ? y : normal(/(Call|Talk|Hunt)$/.test(name) ? decode(y, { high: 48, edge: name.endsWith('Talk') ? 7 : 10 }) : y));
  }
  const gap = Math.round(0.08 * RATE), whole = new Float32Array(out.reduce((n, x) => n + x.length + gap, gap)), at = [];
  let p = gap;
  // A loop is wrapped a little at both ends, because the packing blurs the very edges.
  for (const x of out) { whole.set(x, p); if (looped) for (let i = 0; i < gap; i++) { whole[p - 1 - i] = x[x.length - 1 - i]; whole[p + x.length + i] = x[i]; } at.push([+(p / RATE).toFixed(5), +(x.length / RATE).toFixed(5)]); p += x.length + gap; }
  writeFileSync(`${CACHE}/tmp.raw`, Buffer.from(whole.buffer));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', `${CACHE}/tmp.raw`, '-c:a', 'libmp3lame', '-b:a', said || /(Call|Talk|Hunt)$/.test(name) ? '64k' : looped ? '80k' : '96k', `${OUT}/${name}.mp3`]);
  list[name] = { at, ...(looped && { loop: true }), from: [...new Set(layers.flatMap((l) => (l.said ? ['espeak'] : l.made ? ['made'] : l.from)))] };
  console.log(name.padEnd(14), `${out.length} x ${(out[0].length / RATE).toFixed(2)} s`, 'loudness', out.slice(0, 4).map((x) => level(x, 0, x.length).toFixed(3)).join(' '));
}
rmSync(`${CACHE}/tmp.raw`, { force: true });
for (const n of Object.keys(list)) if (!SOUNDS[n]) delete list[n];
writeFileSync(LIST, `// Made by tools/build-sounds.mjs. Every sound: where each take starts and how long it is (s) in
// client/public/sounds/<name>.mp3, and what it was cut from. A number is a recording of bigsoundbank.com (Joseph
// Sardin, CC0), a name one of Wikimedia Commons (public domain or CC0), 'made' our own (tools/voices.mjs), 'espeak'
// spoken by eSpeak NG and turned into a robot by us (tools/speak.mjs).
export const SOUNDS = {
${Object.entries(list).map(([n, s]) => `  ${n}: ${JSON.stringify(s)},`).join('\n')}
};
`);
