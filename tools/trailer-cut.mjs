// The edit of the trailer: puts the filmed shots in a row on the beat, lays titles over them and mixes the game's own
// sounds with the music. Called by `node tools/trailer.mjs cut`. Every time in here is in beats (0.52 s).
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { chromium } from 'playwright';
import { FPS, BEAT, SHOTS } from './trailer-shots.mjs';

const BLACK = 89.5, END = 93.5, frame = (beat) => Math.round(beat * BEAT * FPS), FRAMES = frame(END);
const PLACES = ['THE HOUSE', 'THE HOSPITAL', 'THE BUILDING SITE', 'THE TUNNELS', 'THE ARCADE', 'THE THEATRE', 'THE MUSEUM', 'THE GRAVEYARD', 'THE MOUNTAIN', 'THE FAIR', 'THE SHIP', 'THE UNDERWORLD'];
// from, to, words, kind: quiet (typed), slam (hits the screen), place, line (stays while the places fly by), logo
const TITLES = [
  [8.5, 12, 'SOMETHING IS IN THE BUILDING.', 'quiet'],
  [17, 20, 'SOMEBODY HAS TO GET RID OF IT.', 'quiet'],
  [28.75, 32, 'UNFORTUNATELY, IT’S YOU.', 'quiet'],
  [32, 44, '12 PLACES. NEVER THE SAME TWICE.', 'line'],
  ...PLACES.map((p, i) => [32 + i, 33 + i, p, 'place']),
  [52, 54, 'GRAB IT.', 'slam'], [54, 56, 'RUN.', 'slam'], [58, 60, 'FIGHT BACK.', 'slam'],
  [76, 78, 'TRAP IT.', 'slam'], [78, 80, 'GET PAID.', 'slam'],
  [80, 85, 'PAREMOVAL', 'logo'],
];
// A white blink on a cut, how strong. The picture goes black where `dark` says so.
const FLASH = { 32: 0.45, 48: 0.55, 58: 0.25, 64: 0.45, 76: 0.3, 78: 0.25, 80: 0.55 };
// beat, sound, loudness (dB), seconds into the recording, seconds long, speed
const SOUNDS = [
  [0, 'lift', -9, 0, 4], [3.5, 'gate', -9], [8, 'dread', -13], [8.5, 'whisper', -14], [11.9, 'lampOut', -6], [13, 'lampOut', -7], [14, 'lampOut', -5], [15, 'lampOut', -3], [15, 'matronCall', -12, 0, 1.2],
  [16, 'heart', -8], [18, 'heart', -8], [20, 'door', -12], [24, 'engine', -11, 0, 2], [28, 'step', -10, 0, 2], [30, 'door', -9],
  [44, 'step', -16, 0, 1], [45, 'heart', -4], [46, 'heart', -1], [46.9, 'sting', -1], [47, 'shriek', -3], [47, 'lodgerHunt', -3, 0, 0.6],
  [48, 'slide', -7, 0, 1], [50, 'jump', -8], [51.2, 'thud', -8], [52, 'grab', -5], [54, 'cart', -7, 0, 1], [54.4, 'exhibitHunt', -8, 0, 1], [56.3, 'launch', -6], [57.4, 'bump', -7],
  [58.23, 'gunShotgun', -4], [59.19, 'gunShotgun', -4], [60, 'gunMinigun', -7, 0, 0.52], [61.11, 'gunDeagle', -3], [61.7, 'hornSwing', -8], [62.1, 'hornHit', -3, 0, 2],
  ...SHOTS.filter((s) => s.id[0] === 'f').map((s) => [s.at, `${s.who}Hunt`, s.beats < 1 ? -9 : -7, 0, s.beats * BEAT + 0.08]), [75, 'dwellerHunt', -5, 0, 0.55],
  [76, 'trapSnap', -4], [76.4, 'trapMorph', -7, 0, 1], [77.5, 'trapShut', -3], [78, 'buy', -5], [80, 'yetiStep', -4],
  [87, 'matronTalk', -13, 0, 1.2], [88.4, 'grubStep', -5, 0, 0.6],
];

const run = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: ['ignore', 'pipe', 'inherit'] });
const PAGE = `<style>
  html, body { margin: 0; background: transparent; overflow: hidden; width: 1920px; height: 1080px; }
  div { position: absolute; white-space: nowrap; } #bars { inset: 0; } #bars i { position: absolute; left: 0; right: 0; height: 138px; background: #000; }
  #flash { inset: 0; background: #fff6dc; } #dark { inset: 0; background: #000; }
  .t { left: 960px; font-family: 'Jersey 10'; color: #ffe14a; line-height: 0.8; text-align: center; }
  .quiet { top: 1008px; font: 72px VT323; color: #f2ffe6; letter-spacing: 3px; text-shadow: 0 0 22px #000, 4px 4px 0 #000; }
  .slam { top: 880px; font-size: 300px; text-shadow: 12px 12px 0 #2c2203, 0 0 70px #000c; }
  .place { top: 838px; font-size: 210px; text-shadow: 8px 8px 0 #2c2203, 0 0 50px #000; }
  .line { top: 92px; font: 66px VT323; color: #f2ffe6; letter-spacing: 3px; text-shadow: 0 0 20px #000, 4px 4px 0 #000; }
  .logo { top: 780px; font-size: 400px; text-shadow: 14px 14px 0 #4a3a04, 0 0 90px #000; } .tag { top: 1000px; font: 86px VT323; color: #f2ffe6; letter-spacing: 3px; text-shadow: 0 0 22px #000, 5px 5px 0 #000; }
</style><div id="bars"><i id="top"></i><i id="low"></i></div><div id="words"></div><div id="flash"></div><div id="dark"></div>`;

// Draws one frame of everything that lies over the picture. Returns a word that is the same for frames that look the same.
function paint({ beat, titles, flash, dark, bars }) {
  const $ = (id) => document.getElementById(id), out = (k) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3, html = [];
  for (const [from, to, words, kind] of titles) {
    if (beat < from || beat >= to) continue;
    const u = beat - from, left = to - beat, wrap = (cls, scale, shake, text, alpha = 1) => html.push(`<div class="t ${cls}" style="opacity:${alpha};transform:translate(-50%,-50%) translate(${shake * Math.sin(beat * 71)}px,${shake * Math.cos(beat * 53)}px) scale(${scale})">${text}</div>`);
    if (kind === 'quiet') { const n = Math.floor(u * 22); wrap('quiet', 1, 0, `${words.slice(0, n)}<span style="opacity:0">${words.slice(n)}</span>`, Math.min(1, left * 4)); }
    if (kind === 'slam') wrap('slam', 1 + 1.3 * (1 - out(u * 5)) + u * 0.03, 16 * Math.max(0, 1 - u * 2.2), words, Math.min(1, u * 8 + 0.3));
    if (kind === 'place') wrap('place', 1 + 0.35 * (1 - out(u * 6)), 8 * Math.max(0, 1 - u * 3.5), words);
    if (kind === 'line') wrap('line', 1, 0, words, Math.min(1, u * 4));
    if (kind === 'logo') { wrap('logo', 1 + 1.8 * (1 - out(u * 3.5)) + u * 0.012, 22 * Math.max(0, 1 - u * 1.3), words, Math.min(1, u * 8 + 0.3)); if (u > 1) { const text = 'We get rid of it. Mostly.', n = Math.floor((u - 1) * 20); wrap('tag', 1, 0, `${text.slice(0, n)}<span style="opacity:0">${text.slice(n)}</span>`); } }
  }
  const now = html.join('') + [bars, flash, dark].map((v) => v.toFixed(3)).join();
  if (window.was !== now) { window.was = now; $('words').innerHTML = html.join(''); $('top').style.cssText = `top:${-138 * (1 - bars)}px`; $('low').style.cssText = `bottom:${-138 * (1 - bars)}px`; $('flash').style.opacity = flash; $('dark').style.opacity = dark; }
  return now;
}

async function overlay() { // the words, on nothing
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const face = (name, file) => `@font-face { font-family: '${name}'; src: url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/${file}`).toString('base64')}); }`;
  await page.setContent(`<style>${face('Jersey 10', 'jersey-10/files/jersey-10-latin-400-normal.woff2')}${face('VT323', 'vt323/files/vt323-latin-400-normal.woff2')}</style>${PAGE}`);
  await page.evaluate(() => Promise.all(['40px "Jersey 10"', '40px VT323'].map((f) => document.fonts.load(f))));
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-', '-vf', 'format=rgba', '-c:v', 'qtrle', '-pix_fmt', 'argb', 'trailer/words.mov'], { stdio: ['pipe', 'inherit', 'inherit'] });
  // Never quite solid: a picture without any see-through part is saved without the channel for it.
  const clamp = (v) => Math.min(1, Math.max(0, v)); let was = null, png = null;
  for (let i = 0; i < FRAMES; i++) {
    const beat = (i + 0.5) / FPS / BEAT; let flash = 0;
    for (const [at, much] of Object.entries(FLASH)) if (beat >= at - 0.001 && beat < Number(at) + 0.6) flash = much * (1 - (beat - at) / 0.6) ** 2;
    const dark = 0.997 * (beat >= BLACK - 0.001 ? 1 : clamp(1 - beat / 1.5)), bars = beat < 32 ? 1 : beat < 44 ? clamp(1 - (beat - 32) * 4) : beat < 47 ? clamp((beat - 44) * 1.5) : 0;
    const now = await page.evaluate(`(${paint})(${JSON.stringify({ beat, titles: TITLES, flash, dark, bars })})`);
    if (now !== was) { png = await page.screenshot({ omitBackground: true }); was = now; }
    if (!ff.stdin.write(png)) await new Promise((k) => ff.stdin.once('drain', k));
  }
  ff.stdin.end(); await new Promise((k) => ff.on('close', k)); await browser.close();
}

export async function cut() {
  mkdirSync('trailer', { recursive: true });
  const shots = [...SHOTS].sort((a, b) => a.at - b.at);
  // Picture: each shot exactly as long as its place on the beat (a missing last frame is held).
  const inputs = shots.flatMap((s) => ['-i', `trailer/shots/${s.id}.mp4`]), last = shots.length;
  const trims = shots.map((s, i) => { const n = frame(shots[i + 1]?.at ?? BLACK) - frame(s.at); return `[${i}:v]tpad=stop_mode=clone:stop=${n},trim=end_frame=${n},setpts=PTS-STARTPTS,setsar=1,fps=${FPS}[v${i}]`; });
  await overlay();
  console.log('words: done');
  // Sound: the music, with the game's own sounds on top.
  const heard = SOUNDS.map(([, name]) => ['-i', `client/public/sounds/${name}.mp3`]).flat();
  const mix = SOUNDS.map(([at, , db, skip = 0, long = 6], i) => `[${i + 1}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=${skip}:${skip + long},asetpts=PTS-STARTPTS,afade=t=out:st=${Math.max(0, long - 0.12)}:d=0.12,volume=${db}dB,adelay=${Math.round(at * BEAT * 1000)}:all=1[s${i}]`);
  const seconds = FRAMES / FPS;
  run(['-i', 'trailer/music.wav', ...heard, '-filter_complex', [...mix, `[0:a]aformat=sample_rates=48000:channel_layouts=stereo[m]`, `[m]${SOUNDS.map((_, i) => `[s${i}]`).join('')}amix=inputs=${SOUNDS.length + 1}:normalize=0:duration=first,volume=-1.5dB,alimiter=limit=0.76:level=0,atrim=0:${seconds},afade=t=out:st=${seconds - 0.8}:d=0.8[a]`].join(';'), '-map', '[a]', 'trailer/sound.wav']);
  console.log('sound: done');
  run([...inputs, '-i', 'trailer/words.mov', '-i', 'trailer/sound.wav', '-filter_complex', [...trims, `${shots.map((_, i) => `[v${i}]`).join('')}concat=n=${last}:v=1:a=0,tpad=stop_mode=add:stop=${FRAMES}:color=black[film]`, `[film][${last}:v]overlay=shortest=1:format=auto,format=yuv420p[v]`].join(';'),
    '-map', '[v]', '-map', `${last + 1}:a`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-maxrate', '20M', '-bufsize', '30M', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', 'trailer/paremoval-trailer.mp4']);
  // The small copy, for the settings screen.
  run(['-i', 'trailer/paremoval-trailer.mp4', '-vf', 'scale=1280:720:flags=lanczos,fps=30', '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '27', '-maxrate', '2200k', '-bufsize', '4400k', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', 'client/public/trailer.mp4']);
  for (const f of ['trailer/paremoval-trailer.mp4', 'client/public/trailer.mp4']) console.log(f, `${(statSync(f).size / 1e6).toFixed(1)} MB`);
}
