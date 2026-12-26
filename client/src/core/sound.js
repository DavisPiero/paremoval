// Plays the sounds in synth.js. Every sound goes through here, so ?mute (or M) silences
// all of it: muted, the sound engine is never even started.
// Things in the world are placed left, right, near and far; walls muffle them.
import { RATE, RECIPES, render } from './synth.js';

const FAR = 26; // m: nothing is heard beyond this

export function createSound(muted) {
  let ctx = null, master = null, volume = 0.8, off = muted || localStorage.getItem('paremoval.quiet') === '1';
  const buffers = {}, loops = new Map(), ear = { x: 0, y: 0, z: 0, yaw: 0 };
  let queue = Object.keys(RECIPES), voices = 0;

  // Browsers only allow sound after a click or a key.
  function start() {
    if (ctx || muted) return;
    ctx = new AudioContext();
    const squash = ctx.createDynamicsCompressor();
    squash.threshold.value = -14; squash.ratio.value = 6; squash.attack.value = 0.003; squash.release.value = 0.2;
    master = ctx.createGain();
    master.gain.value = off ? 0 : volume;
    master.connect(squash).connect(ctx.destination);
  }
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, start, { once: true });

  function buffer(name) {
    if (buffers[name]) return buffers[name];
    const data = render(name), b = ctx.createBuffer(1, data.length, RATE);
    b.copyToChannel(data, 0);
    queue = queue.filter((n) => n !== name);
    return (buffers[name] = b);
  }
  // Volume and side for something at [x, y, z]. null = in your head.
  function place(at, reach) {
    if (!at) return { gain: 1, pan: 0 };
    const x = at[0] - ear.x, y = at[1] - ear.y, z = at[2] - ear.z, d = Math.hypot(x, y, z), k = Math.max(0, 1 - d / reach);
    return { gain: k * k, pan: d < 0.3 ? 0 : ((x * Math.cos(ear.yaw) - z * Math.sin(ear.yaw)) / d) * 0.85 };
  }
  function chain(name, loop) {
    const src = ctx.createBufferSource(), wall = ctx.createBiquadFilter(), gain = ctx.createGain(), pan = ctx.createStereoPanner();
    src.buffer = buffer(name); src.loop = loop;
    wall.type = 'lowpass'; wall.frequency.value = 16000;
    src.connect(wall).connect(gain).connect(pan).connect(master);
    return { src, wall, gain, pan };
  }

  return {
    get off() { return off; },
    // 0 to 1, from the settings screen.
    set volume(v) { volume = v; if (master && !off) master.gain.setTargetAtTime(v, ctx.currentTime, 0.03); },
    toggle() { off = !off; localStorage.setItem('paremoval.quiet', off ? '1' : '0'); if (master) master.gain.setTargetAtTime(off ? 0 : volume, ctx.currentTime, 0.03); return off; },
    // Once a frame, with the camera. Also prepares one more sound, so nothing stutters later.
    listen(camera, yaw) {
      Object.assign(ear, { x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw });
      if (!ctx) return;
      if (queue.length) buffer(queue[0]);
      for (const l of loops.values()) {
        l.level += (l.want - l.level) * 0.18;
        l.gain.gain.value = l.level; l.pan.pan.value += (l.side - l.pan.pan.value) * 0.3;
        l.src.playbackRate.value += (l.rate - l.src.playbackRate.value) * 0.15;
        l.want = 0; // asked for again every frame, or it fades away
        if (l.level < 0.001 && ++l.idle > 60) { l.src.stop(); loops.delete(l.key); } else if (l.level >= 0.001) l.idle = 0;
      }
    },
    // One sound. at: where. wall: 0 clear .. 1 behind walls. reach: how far it carries (m).
    play(name, { at = null, gain = 1, rate = 1, wall = 0, reach = FAR } = {}) {
      if (!ctx || off || ctx.state !== 'running' || voices > 28) return;
      const p = place(at, reach);
      if (gain * p.gain < 0.004) return;
      const c = chain(name, false);
      c.src.playbackRate.value = rate; c.gain.gain.value = gain * p.gain * (1 - wall * 0.35); c.pan.pan.value = p.pan;
      if (wall) c.wall.frequency.value = 16000 * (1 - wall) + 520 * wall;
      voices++;
      c.src.onended = () => { voices--; c.pan.disconnect(); };
      c.src.start();
    },
    // A sound that goes on for as long as you keep asking for it.
    loop(name, gain, { at = null, rate = 1, reach = FAR, key = name } = {}) {
      if (!ctx || off || gain <= 0) return;
      let l = loops.get(key);
      if (!l) { l = Object.assign(chain(name, true), { key, level: 0, want: 0, side: 0, idle: 0, rate }); l.gain.gain.value = 0; l.src.playbackRate.value = rate; l.src.start(0, Math.random() * l.src.buffer.duration); loops.set(key, l); }
      const p = place(at, reach);
      l.want = Math.max(l.want, gain * p.gain); l.side = p.pan; l.rate = rate;
    },
  };
}
