// Plays the recordings listed in sounds.js (made by tools/build-sounds.mjs), the theme song and the
// songs people dance to (songs.js).
// Every sound goes through here, so ?mute (or M) silences all of it: muted, the sound engine is
// never even started and nothing is downloaded.
// What belongs to one kind of monster (its voice, roar, steps and lines) only comes along when that kind is in the building: cast().
// Things in the world are placed left, right, near and far; walls muffle them; rooms echo.
import { MONSTER_IDS } from '../../../shared/constants/goods.js';
import { device } from './device.js';
import { createLobby } from './lobby.js';
import { SAID } from './said.js';
import { PAD, SONGS, beatOf, shuffled } from './songs.js';
import { SOUNDS } from './sounds.js';
import { unlocked } from './unlock.js';

const FAR = 26; // m: nothing is heard beyond this
const THEME = 66.7826; // s: see tools/build-theme.mjs
const url = (name) => `${import.meta.env.BASE_URL}sounds/${name in SAID ? 'say/' : ''}${name}.mp3`;
const OWN = new RegExp(`^(${MONSTER_IDS.join('|')})(Call|Talk|Hunt|Roar|Step|Hum|Say)`), whose = (n) => OWN.exec(n)?.[1]; // whose sound it is
// Wanted first: whatever would be missed most if it came a moment late.
const FIRST = ['step', 'stepHard', 'jump', 'thud', 'airHq', 'tick', 'door'];

// The engine is shared by the menu and the game, so the theme plays on from one into the other.
let shared = null;
export const getSound = (muted) => (shared ||= createSound(muted));

function createSound(muted) {
  let ctx = null, master = null, clean = null, world = null, still = 0, room = null, volume = 0.8, off = muted || localStorage.getItem('paremoval.quiet') === '1', wet = 0, hushed = false;
  const buffers = {}, loops = new Map(), ear = { x: 0, y: 0, z: 0, yaw: 0 }, last = {}, song = { want: 0, music: 1, muffle: 0, lobby: null, room: 0 };
  const mouths = new Map(); // who is saying something
  let voices = 0;

  // The files come at once; they are unpacked as soon as the browser allows a sound engine.
  const files = {}, names = [...FIRST, ...Object.keys(SOUNDS).filter((n) => !FIRST.includes(n) && !whose(n))]; let unpacked = 0;
  // Unpacked, all of them are 240 MB: a phone closes the page over that. There only the short ones are ready
  // beforehand; a long one is fetched when it is first asked for, and the longest unused makes room.
  const length = (n) => Math.max(...SOUNDS[n].at.map(([from, len]) => from + len)), lazy = device.mobile, KEEP = 240; // s of sound kept unpacked
  const wanted = lazy ? names.filter((n) => FIRST.includes(n) || length(n) < 3) : names, coming = {}, used = {}; let kept = 0, held = [];
  function need(n) {
    used[n] = performance.now(); if (!ctx || (!lazy && !whose(n))) return null;
    return (coming[n] ||= fetch(url(n)).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); }).then((f) => ctx.decodeAudioData(f)).then((b) => {
      if (!whose(n)) for (kept += length(n); kept > KEEP;) { const old = Object.keys(buffers).filter((k) => !wanted.includes(k) && !held.includes(k) && !whose(k)).sort((a, z) => used[a] - used[z])[0]; if (!old) break; kept -= length(old); delete buffers[old]; delete coming[old]; }
      buffers[n] = b;
    }).catch(() => { setTimeout(() => { delete coming[n]; }, 5000); })); // no connection: asked again in a while
  }
  // The monsters of this building. Their noises come before the doors open, what they say a little later; whoever was in the last building is forgotten.
  let crowd = [], due = 0, come = 0;
  function cast(kinds, more = false) {
    const list = [...new Set(more ? [...crowd, ...kinds] : kinds)].filter((k) => MONSTER_IDS.includes(k)); if (list.join() === crowd.join() && due) return; crowd = list; due = come = 0; if (!ctx) return;
    for (const n of Object.keys(coming)) if (whose(n) && !crowd.includes(whose(n))) { delete buffers[n]; delete coming[n]; }
    const now = Object.keys(SOUNDS).filter((n) => crowd.includes(whose(n))), later = Object.keys(SAID).filter((n) => crowd.includes(whose(n))); due = now.length;
    const mine = crowd; Promise.all(now.map((n) => need(n).then(() => { if (mine === crowd) come++; }))).then(async () => { for (const n of later) { if (mine !== crowd) return; await need(n); } });
  }
  // Into the browser's own store, so a first scream is never late. Not over a phone bill.
  let stocked = false;
  async function stock() { if (stocked || !lazy || navigator.connection?.saveData || navigator.connection?.type === 'cellular') return; stocked = true; for (const n of names) if (!wanted.includes(n)) { try { await (await fetch(url(n), { priority: 'low' })).arrayBuffer(); } catch { /* when it is needed, then */ } await new Promise((k) => setTimeout(k, 150)); } }
  if (!muted) (async () => { const list = [...wanted], next = async () => { for (let n = list.shift(); n; n = list.shift()) await (files[n] ||= fetch(url(n)).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); })).catch(() => {}); }; await Promise.all([next(), next(), next(), next(), next()]); })();

  // Browsers only allow sound after a click or a key.
  function start() {
    if (ctx || muted) return;
    ctx = unlocked() || new AudioContext();
    const squash = ctx.createDynamicsCompressor();
    squash.threshold.value = -12; squash.ratio.value = 5; squash.attack.value = 0.004; squash.release.value = 0.2;
    master = ctx.createGain();
    clean = ctx.createGain(); clean.connect(ctx.destination); // the song on its own: nothing squeezes it, so full volume is the recording as it is
    master.gain.value = clean.gain.value = off || hushed ? 0 : volume;
    // Nothing gets past this, however loud: a siren is a shock, never a danger to ears.
    const cap = ctx.createDynamicsCompressor();
    cap.threshold.value = -7; cap.knee.value = 0; cap.ratio.value = 20; cap.attack.value = 0.001; cap.release.value = 0.12;
    master.connect(squash).connect(cap).connect(ctx.destination);
    // Everything but the shocks goes through here, so the whole world can fall silent (hush).
    world = ctx.createGain(); world.connect(master);
    // The echo of the place: noise that dies away, a little darker as it goes.
    room = ctx.createConvolver();
    const n = Math.round(ctx.sampleRate * 1.5), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const t = i / n; l += (Math.random() * 2 - 1 - l) * (0.6 - 0.45 * t); d[i] = l * (1 - t) ** 3.2; } }
    room.buffer = b;
    room.connect(world);
    fetchAll();
    tune();
    if (crowd.length) { const list = crowd; crowd = []; cast(list); }
  }
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, start, { once: true });
  if (unlocked()) queueMicrotask(start); // the tap on the first screen was enough
  // A phone call, a lock screen or another app stops the engine; the next look or touch starts it again.
  const wake = () => { if (ctx && ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); };
  for (const e of ['pointerup', 'touchend', 'keydown', 'pageshow']) addEventListener(e, wake, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); else if (lazy) ctx?.suspend().catch(() => {}); });

  async function fetchAll() {
    const list = [...wanted], next = async () => {
      for (let n = list.shift(); n; n = list.shift()) {
        try { buffers[n] = await ctx.decodeAudioData(await (files[n] ||= fetch(url(n)).then((r) => r.arrayBuffer()))); } catch (e) { console.warn(`sound ${n} did not load`, e.message); }
        delete files[n]; unpacked++;
      }
    };
    await Promise.all([next(), next(), next(), next()]);
  }

  // ---- The theme ----
  async function tune() {
    try {
      const buffer = await ctx.decodeAudioData(await (await fetch(url('theme'))).arrayBuffer());
      const src = ctx.createBufferSource(), wall = ctx.createBiquadFilter(), gain = ctx.createGain();
      // The file has a little silence either side; the song itself is a whole number of bars.
      src.buffer = buffer; src.loop = true; src.loopStart = PAD; src.loopEnd = PAD + THEME;
      wall.type = 'lowpass'; wall.frequency.value = 18000; gain.gain.value = 0;
      src.connect(wall).connect(gain).connect(clean);
      src.start(0, PAD);
      Object.assign(song, { wall, gain, buffer });
      music(song.want, song.muffle);
      song.lobby = await createLobby(ctx, jukebox.out = ctx.createGain(), master);
    } catch (e) { console.warn('the theme did not load', e.message); }
  }
  // level 0 to 1. muffle 0 to 1: as heard from another room, or out of a small radio.
  function music(level, muffle = 0) {
    song.want = level; song.muffle = muffle;
    if (!song.gain) return;
    song.gain.gain.setTargetAtTime(jive.src ? 0 : level * song.music, ctx.currentTime, jive.src ? 0.1 : 0.5);
    song.wall.frequency.setTargetAtTime(18000 * (1 - muffle) + 700 * muffle, ctx.currentTime, 0.4);
  }

  // At headquarters a loudspeaker plays the company's records instead (lobby.js), all of them in an order that is different every time
  // (songs.js), with the needle going up and down in between. Everybody in a crew has their own. Ask every frame while you are there.
  const jukebox = { out: null, next: shuffled(undefined, 'theme'), src: null, id: '', busy: false, idle: 0, box: null };
  const record = (id) => fetch(url(id)).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); });
  function lobby(level) { song.room = level; }
  function needle() { // a scratch, a crackle, and the hand of whoever is changing it
    const n = Math.round(ctx.sampleRate * 1.7), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let hiss = 0, tick = 0;
    for (let i = 0; i < n; i++) { const t = i / ctx.sampleRate, x = Math.random() * 2 - 1; hiss += (x - hiss) * 0.3; if (Math.random() < 14 / ctx.sampleRate) tick = 0.3 + Math.random() * 0.4; d[i] = hiss * 0.03 * Math.min(1, (1.7 - t) * 4) + x * tick + (t < 0.16 ? hiss * 0.5 * Math.sin(Math.PI * (t / 0.16)) : 0) + (Math.sin(t * 380) * Math.exp(-Math.abs(t - 1.15) * 60)) * 0.5; tick *= 0.9; }
    return b;
  }
  function put(buffer, done) {
    const s = ctx.createBufferSource(), hand = ctx.createGain(), long = buffer.duration, whole = long > 5; s.buffer = buffer; s.connect(hand).connect(jukebox.out);
    if (whole) { hand.gain.setValueAtTime(1, ctx.currentTime + long - 2.2); hand.gain.linearRampToValueAtTime(0, ctx.currentTime + long - PAD * 2); } // most of them never meant to end
    s.start(0, whole ? PAD : 0); s.onended = () => { hand.disconnect(); if (jukebox.src === s) { jukebox.src = null; done?.(); } }; jukebox.src = s;
  }
  function spin() { // every frame: something is on, or it is being changed
    const j = jukebox; if (!j.out) return;
    if (song.room <= 0) { if (j.src && ++j.idle > 240) { const s = j.src; j.src = null; s.stop(); } return; } // you have left: next time, another
    j.idle = 0; if (j.src || j.busy || ctx.state !== 'running') return;
    j.busy = true; const id = j.id = j.next();
    // Each one is fetched while the needle is between them, and unpacked one at a time: a song is 25 MB.
    (id === 'theme' ? Promise.resolve(song.buffer) : record(id).then((f) => ctx.decodeAudioData(f))).then((b) => new Promise((k) => setTimeout(() => k(b), 700))).then((b) => { j.busy = false; put(b, () => put(j.box ||= needle())); }).catch((e) => { console.warn(`the record ${id} did not load`, e.message); setTimeout(() => { j.busy = false; }, 4000); });
  }
  function loud() { for (const g of [master, clean]) g?.gain.setTargetAtTime(off || hushed ? 0 : volume, ctx.currentTime, 0.03); }

  // The songs of the emotes. They come when somebody wants them; the two latest stay unpacked (one is 25 MB).
  const tapes = new Map();
  function tape(id) {
    let t = tapes.get(id);
    if (!t) { tapes.set(id, t = { buffer: null, busy: false, retry: 0, raw: fetch(url(SONGS[id].file)).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); }) }); t.raw.catch(() => {}); }
    return t;
  }
  // Get one ready to play. Safe to ask every frame.
  async function cue(id) {
    if (!ctx || !SONGS[id] || id === 'dance') return;
    const old = tapes.get(id); if (old?.buffer || old?.busy || old?.retry > performance.now()) return;
    if (old?.retry) tapes.delete(id);
    const t = tape(id); t.busy = true;
    try {
      t.buffer = await ctx.decodeAudioData((await t.raw).slice(0)); // (unpacking eats what it is given)
      tapes.delete(id); tapes.set(id, t); // the latest is last
      const full = [...tapes].filter(([k, o]) => o.buffer && k !== id && !(jive.src && jive.id === k)); for (const [, o] of full.slice(0, -1)) o.buffer = null;
    } catch (e) { console.warn(`the song ${id} did not load`, e.message); t.retry = performance.now() + 8000; }
    t.busy = false;
  }

  // Somebody is dancing: their song, round and round, out of where they stand (null: in your head).
  const jive = { id: null, src: null, gain: null, pan: null, began: 0, asked: 0 };
  function stopDance() { const { src, gain, pan } = jive; gain.gain.setTargetAtTime(0, ctx.currentTime, 0.08); src.stop(ctx.currentTime + 0.5); src.onended = () => pan.disconnect(); jive.src = null; }
  function dance(at, id) {
    if (!ctx || ctx.state !== 'running') return null;
    if (jive.src && jive.id !== id) stopDance();
    const buffer = id === 'dance' ? song.buffer : tapes.get(id)?.buffer; if (!buffer && !jive.src) { cue(id); return null; }
    const p = place(at, 24), now = ctx.currentTime, { from, bars } = SONGS[id], bar = beatOf(id) * 4;
    if (!jive.src) {
      Object.assign(jive, { id, src: ctx.createBufferSource(), gain: ctx.createGain(), pan: ctx.createStereoPanner(), began: now });
      const start = PAD + bar * from; Object.assign(jive.src, { buffer, loop: true, loopStart: start, loopEnd: start + bar * bars });
      jive.gain.gain.value = 0; jive.src.connect(jive.gain).connect(jive.pan).connect(world); jive.src.start(0, start);
    }
    jive.asked = 2; jive.gain.gain.setTargetAtTime(0.6 * p.gain * song.music, now, 0.04); jive.pan.pan.setTargetAtTime(p.pan, now, 0.05);
    return now - jive.began - (ctx.outputLatency || 0);
  }

  // Volume and side for something at [x, y, z]. null = in your head.
  function place(at, reach) {
    if (!at) return { gain: 1, pan: 0 };
    const x = at[0] - ear.x, y = at[1] - ear.y, z = at[2] - ear.z, d = Math.hypot(x, y, z), k = Math.max(0, 1 - d / reach);
    return { gain: k * k, pan: d < 0.3 ? 0 : ((x * Math.cos(ear.yaw) - z * Math.sin(ear.yaw)) / d) * 0.85 };
  }
  function chain(name, loop, over, take) {
    const src = ctx.createBufferSource(), wall = ctx.createBiquadFilter(), gain = ctx.createGain(), pan = ctx.createStereoPanner();
    // One of its takes, never the same twice running.
    const { at } = SOUNDS[name] || { at: [[0, buffers[name].duration]] }; let k = Math.floor(Math.random() * at.length); if (at.length > 1 && k === last[name]) k = (k + 1) % at.length; if (take >= 0) k = take % at.length; last[name] = k;
    const [from, len] = at[k];
    src.buffer = buffers[name]; src.loop = loop;
    if (loop) { src.loopStart = from; src.loopEnd = from + len; }
    wall.type = 'lowpass'; wall.frequency.value = 16000;
    src.connect(wall).connect(gain).connect(pan).connect(over ? master : world);
    const send = ctx.createGain(); send.gain.value = wet; pan.connect(send).connect(room);
    return { src, wall, gain, pan, send, from, len };
  }

  return {
    get off() { return off; },
    // How many are ready to play, 0..1. Without an engine (muted) there is nothing to wait for.
    loaded: () => (ctx ? (unpacked + come) / (wanted.length + due) : 1),
    async ready(most) { for (const end = performance.now() + most; ctx && (unpacked < wanted.length || come < due) && performance.now() < end;) await new Promise((k) => setTimeout(k, 50)); stock(); },
    // Long ones this place cannot do without: fetched now, and kept until the next place.
    hold(list) { held = list; if (ctx) for (const n of list) if (!buffers[n]) need(n); },
    // Which kinds of monster are in this building. more: and these too.
    cast,
    // 0 to 1, from the settings screen.
    set volume(v) { volume = v; if (ctx) loud(); },
    // How big and hard the place is, 0 to 1.
    set echo(v) { wet = v; },
    // Ask every frame while anybody dances: dance(where, which). Says how many seconds into it the song is, or null if it can't be heard.
    dance, cue,
    // Songs somebody is likely to want: fetched now, unpacked when they are.
    stock(ids) { if (ctx && unpacked >= names.length) for (const id of ids) if (SONGS[id] && id !== 'dance') tape(id); },
    get song() { return jive.src && jive.id; },
    lobby, music, set musicVolume(v) { song.music = v; music(song.want, song.muffle); },
    toggle() { off = !off; localStorage.setItem('paremoval.quiet', off ? '1' : '0'); if (ctx) loud(); return off; },
    // Everything quiet for as long as something else is playing: the trailer.
    silence(on) { hushed = on; if (ctx) loud(); },
    // Once a frame, with the camera.
    listen(camera, yaw) {
      Object.assign(ear, { x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw });
      if (!ctx) return;
      if (jive.src && --jive.asked < 0) stopDance();
      spin(); song.lobby?.hear(jive.src ? 0 : song.room * song.music, ear); song.room = 0;
      for (const [id, m] of mouths) if (m.done) mouths.delete(id);
      world.gain.setTargetAtTime(1 - still, ctx.currentTime, still ? 0.12 : 0.5); still = 0;
      for (const l of loops.values()) {
        l.level += (l.want - l.level) * 0.18;
        l.gain.gain.value = l.level; l.pan.pan.value += (l.side - l.pan.pan.value) * 0.3;
        l.src.playbackRate.value += (l.rate - l.src.playbackRate.value) * 0.15;
        l.want = 0; // asked for again every frame, or it fades away
        if (l.level < 0.001 && ++l.idle > 60) { l.src.stop(); l.pan.disconnect(); l.send.disconnect(); loops.delete(l.key); } else if (l.level >= 0.001) l.idle = 0;
      }
    },
    // The world falls silent, to 'floor' of itself, for as long as you keep asking.
    hush(floor) { still = Math.max(still, 1 - floor); },
    // over: heard over everything, even a hush.
    // One sound. take: which of its takes (otherwise any). at: where. wall: 0 clear .. 1 behind walls. reach: how far it carries (m).
    play(name, { at = null, gain = 1, rate = 1, wall = 0, reach = FAR, over = false, take } = {}) {
      if (!ctx || off || ctx.state !== 'running' || (voices > 32 && !over)) return;
      if (!buffers[name]) { const asked = performance.now(); need(name)?.then(() => { if (buffers[name] && performance.now() - asked < 700) this.play(name, { at, gain, rate, wall, reach, over, take }); }); return; }
      used[name] = performance.now();
      const p = place(at, reach);
      if (gain * p.gain < 0.004) return;
      const c = chain(name, false, over, take);
      c.src.playbackRate.value = rate; c.gain.gain.value = gain * p.gain * (1 - wall * 0.35); c.pan.pan.value = p.pan;
      if (wall) c.wall.frequency.value = 16000 * (1 - wall) + 520 * wall;
      voices++;
      c.src.onended = () => { voices--; c.done = true; c.pan.disconnect(); c.send.disconnect(); };
      c.src.start(0, c.from, c.len);
      return c;
    },
    // Out of somebody's mouth: one thing at a time each (id), and it goes where they go: tell where they are every frame with mouth().
    // die: whatever it was saying is left to die away by itself, not broken off.
    speak(id, name, { at, gain = 1, rate = 1, wall = 0, reach = FAR, over = true, die = false, take } = {}) {
      if (die) mouths.delete(id); else this.shut(id);
      const c = this.play(name, { at, gain, rate, wall, reach, over, take }); if (c) mouths.set(id, Object.assign(c, { loud: gain, reach, name })); return !!c;
    },
    shut(id) { const c = mouths.get(id); if (!c) return; mouths.delete(id); if (c.done) return; c.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.03); c.src.stop(ctx.currentTime + 0.15); },
    // Is anything coming out of it? Says how loud that is to you, 0..1.
    mouth(id, at, wall = 0) {
      const c = mouths.get(id); if (!c || c.done) return 0;
      const p = place(at, c.reach), now = ctx.currentTime; c.gain.gain.setTargetAtTime(c.loud * p.gain * (1 - wall * 0.35), now, 0.05); c.pan.pan.setTargetAtTime(p.pan, now, 0.05); c.wall.frequency.setTargetAtTime(wall ? 16000 * (1 - wall) + 520 * wall : 16000, now, 0.08);
      return Math.min(1, c.loud * p.gain);
    },
    // A sound that goes on for as long as you keep asking for it.
    loop(name, gain, { at = null, rate = 1, reach = FAR, key = name, over = false } = {}) {
      if (!ctx || off || gain <= 0) return;
      if (!buffers[name]) { need(name); return; }
      used[name] = performance.now();
      let l = loops.get(key);
      if (!l) { l = Object.assign(chain(name, true, over), { key, level: 0, want: 0, side: 0, idle: 0, rate }); l.gain.gain.value = 0; l.src.playbackRate.value = rate; l.src.start(0, l.from + Math.random() * l.len); loops.set(key, l); }
      const p = place(at, reach);
      l.want = Math.max(l.want, gain * p.gain); l.side = p.pan; l.rate = rate;
    },
  };
}
